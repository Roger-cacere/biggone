import Link from 'next/link'
import { cookies } from 'next/headers'
import { notFound, redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { formatearPrecio } from '@/data/productos'
import { obtenerClienteAutenticado } from '@/lib/cliente-autenticado'
import { conectarMongoDB } from '@/lib/mongodb.mjs'

export const metadata = {
  title: 'Administrar pedidos',
}

const estados = {
  pendiente_pago: 'Pendiente de pago',
  pagado_prueba: 'Pagado (prueba)',
  preparado: 'Preparado',
  entregado: 'Entregado',
  retirado: 'Retirado',
  cancelado: 'Cancelado',
}

const avisos = {
  cancelado: 'Pedido cancelado. Las unidades volvieron al stock.',
  no_disponible: 'El pedido ya no está disponible para cancelar.',
  error: 'No se pudo cancelar el pedido. El stock quedó como estaba.',
}

const fechaArgentina = new Intl.DateTimeFormat('es-AR', {
  dateStyle: 'medium',
  timeZone: 'America/Argentina/Buenos_Aires',
})

function siguienteEstado(pedido) {
  if (pedido.estado === 'pagado_prueba') {
    return { estado: 'preparado', texto: 'Marcar como preparado' }
  }

  if (pedido.estado === 'preparado') {
    return pedido.entrega === 'retiro'
      ? { estado: 'retirado', texto: 'Marcar como retirado' }
      : { estado: 'entregado', texto: 'Marcar como entregado' }
  }

  return null
}

function puedeCancelar(pedido) {
  return pedido.estado === 'pendiente_pago' &&
    pedido.stockReservado === true &&
    pedido.pagoIniciado !== true &&
    !pedido.mercadoPagoOrdenId
}

async function obtenerAcceso() {
  const token = (await cookies()).get('biggone_sesion')?.value
  if (!token) return { tipo: 'sin_sesion' }

  const mongo = await conectarMongoDB()
  const db = mongo.connection.db
  const cliente = await obtenerClienteAutenticado(db, token)

  if (!cliente) return { tipo: 'sin_sesion' }

  const correoAdmin = process.env.BIGGONE_ADMIN_EMAIL?.trim().toLowerCase()
  if (!correoAdmin || cliente._id !== correoAdmin) return { tipo: 'sin_permiso' }

  return {
    tipo: 'admin',
    client: mongo.connection.getClient(),
    pedidos: db.collection('pedidos'),
    catalogo: db.collection('productos'),
  }
}

async function avanzarPedido(formulario) {
  'use server'

  const acceso = await obtenerAcceso()
  if (acceso.tipo !== 'admin') notFound()

  const id = formulario.get('pedidoId')
  const estadoEsperado = formulario.get('estadoActual')
  if (typeof id !== 'string') return

  const pedido = await acceso.pedidos.findOne({ _id: id })
  if (!pedido || pedido.estado !== estadoEsperado) return

  const siguiente = siguienteEstado(pedido)
  if (!siguiente) return

  await acceso.pedidos.updateOne(
    { _id: id, estado: pedido.estado },
    { $set: { estado: siguiente.estado, actualizadoEn: new Date() } },
  )

  revalidatePath('/admin/pedidos')
  revalidatePath('/mis-pedidos')
}

async function cancelarPedido(formulario) {
  'use server'

  const acceso = await obtenerAcceso()
  if (acceso.tipo !== 'admin') notFound()

  const id = formulario.get('pedidoId')
  if (typeof id !== 'string') return

  let aviso

  try {
    const cancelado = await acceso.client.withSession((session) =>
      session.withTransaction(async () => {
        const pedido = await acceso.pedidos.findOne({ _id: id }, { session })
        if (!pedido || !puedeCancelar(pedido)) return false

        const cambio = await acceso.pedidos.updateOne(
          {
            _id: id,
            estado: 'pendiente_pago',
            stockReservado: true,
            pagoIniciado: { $ne: true },
            mercadoPagoOrdenId: { $exists: false },
          },
          {
            $set: {
              estado: 'cancelado',
              stockReservado: false,
              actualizadoEn: new Date(),
            },
          },
          { session },
        )

        if (cambio.modifiedCount !== 1) return false

        for (const item of pedido.items) {
          const campoStock = `stockPorTalle.${item.talle}`

          const reposicion = await acceso.catalogo.updateOne(
            { _id: item.id, talles: item.talle, [campoStock]: { $exists: true } },
            { $inc: { [campoStock]: item.cantidad } },
            { session },
          )

          if (reposicion.modifiedCount !== 1) {
            throw new Error('No se encontró el talle reservado.')
          }
        }

        return true
      }),
    )

    aviso = cancelado ? 'cancelado' : 'no_disponible'
  } catch {
    aviso = 'error'
  }

  revalidatePath('/admin/pedidos')
  revalidatePath('/admin/stock')
  revalidatePath('/mis-pedidos')
  revalidatePath('/producto/[id]', 'page')
  redirect(`/admin/pedidos?aviso=${aviso}`)
}

export default async function PedidosAdmin({ searchParams }) {
  const acceso = await obtenerAcceso()

  if (acceso.tipo === 'sin_sesion') {
    return (
      <main className="seccion detalle">
        <h1>Administrar pedidos</h1>
        <Link className="detalle-volver" href="/iniciar-sesion">
          Iniciar sesión
        </Link>
      </main>
    )
  }

  if (acceso.tipo !== 'admin') notFound()

  const { aviso } = await searchParams
  const mensaje = typeof aviso === 'string' && Object.hasOwn(avisos, aviso)
    ? avisos[aviso]
    : null

  const pedidos = await acceso.pedidos
    .find({ clienteId: { $type: 'string' } })
    .sort({ creadoEn: -1 })
    .toArray()

  return (
    <main className="seccion detalle">
      <Link className="detalle-volver" href="/admin/stock">Administrar stock</Link>
      <h1>Administrar pedidos</h1>

      {mensaje && <p role="status">{mensaje}</p>}
      {pedidos.length === 0 && <p>Todavía no hay pedidos de clientes.</p>}

      <ul className="carrito-lista">
        {pedidos.map((pedido) => {
          const siguiente = siguienteEstado(pedido)

          return (
            <li key={pedido._id} className="carrito-fila">
              <div>
                <strong>Pedido {pedido._id.slice(0, 8).toUpperCase()}</strong>
                <p>{fechaArgentina.format(pedido.creadoEn)} · {pedido.clienteId}</p>
                <p>{pedido.entrega === 'retiro' ? 'Retiro en el local' : 'Envío'}</p>
                <p>{estados[pedido.estado] ?? pedido.estado}</p>

                <ul>
                  {pedido.items.map((item) => (
                    <li key={`${item.id}-${item.talle}`}>
                      {item.nombre} · Talle {item.talle} × {item.cantidad}
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <strong>{formatearPrecio(pedido.total)}</strong>

                {siguiente && (
                  <form action={avanzarPedido}>
                    <input type="hidden" name="pedidoId" value={pedido._id} />
                    <input type="hidden" name="estadoActual" value={pedido.estado} />
                    <button className="boton-compra" type="submit">{siguiente.texto}</button>
                  </form>
                )}

                {puedeCancelar(pedido) && (
                  <form action={cancelarPedido}>
                    <input type="hidden" name="pedidoId" value={pedido._id} />
                    <button className="boton-compra" type="submit">
                      Cancelar y devolver stock
                    </button>
                  </form>
                )}
              </div>
            </li>
          )
        })}
      </ul>
    </main>
  )
}