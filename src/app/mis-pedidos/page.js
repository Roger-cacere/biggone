import Link from 'next/link'
import { cookies } from 'next/headers'
import BotonPagar from '@/components/BotonPagar'
import BotonVerificarPago from '@/components/BotonVerificarPago'
import { formatearPrecio } from '@/data/productos'
import { conectarMongoDB } from '@/lib/mongodb.mjs'
import { obtenerClienteAutenticado } from '@/lib/cliente-autenticado'

export const metadata = {
  title: 'Mis pedidos',
}

const formatoFecha = new Intl.DateTimeFormat('es-AR', {
  dateStyle: 'medium',
  timeZone: 'America/Argentina/Buenos_Aires',
})

const nombresEstado = {
  pendiente_pago: 'Pendiente de pago',
  pagado_prueba: 'Pagado (prueba)',
  preparado: 'Preparado',
  entregado: 'Entregado',
  retirado: 'Retirado',
  cancelado: 'Cancelado',
}

export default async function PaginaMisPedidos() {
  const token = (await cookies()).get('biggone_sesion')?.value

  let cliente = null
  let pedidos = []
  let error = false

  if (token) {
    try {
      const mongo = await conectarMongoDB()
      const db = mongo.connection.db
      cliente = await obtenerClienteAutenticado(db, token)

      if (cliente) {
        pedidos = await db.collection('pedidos')
          .find({ clienteId: cliente._id })
          .sort({ creadoEn: -1 })
          .toArray()
      }
    } catch {
      error = true
    }
  }

  return (
    <main className="seccion detalle">
      <div className="encabezado-seccion">
        <h1>Mis pedidos</h1>
      </div>

      {error ? (
        <p role="alert">No pudimos cargar tus pedidos. Intentá recargar la página.</p>
      ) : !cliente ? (
        <>
          <p>Iniciá sesión para ver los pedidos de tu cuenta.</p>
          <Link className="detalle-volver" href="/iniciar-sesion">Iniciar sesión</Link>
        </>
      ) : pedidos.length === 0 ? (
        <>
          <p>Todavía no tenés pedidos en esta cuenta.</p>
          <Link className="detalle-volver" href="/tienda">Ir a la tienda</Link>
        </>
      ) : (
        <ul className="carrito-lista">
          {pedidos.map((pedido) => {
            const recibido = ['entregado', 'retirado'].includes(pedido.estado)
            const prendas = recibido
              ? [...new Map(pedido.items.map((item) => [item.id, item])).values()]
              : []

            return (
              <li className="carrito-fila" key={pedido._id}>
                <div>
                  <strong>Pedido {pedido._id.slice(0, 8).toUpperCase()}</strong>
                  <p>{formatoFecha.format(pedido.creadoEn)}</p>
                  <p>{pedido.entrega === 'envio' ? 'Envío a domicilio' : 'Retiro en el local'}</p>
                  <p>{nombresEstado[pedido.estado] ?? pedido.estado}</p>

                  {prendas.length > 0 && (
                    <ul>
                      {prendas.map((item) => (
                        <li key={item.id}>
                          {item.nombre}{' · '}
                          <Link
                            className="detalle-volver"
                            href={`/producto/${item.id}#resenas`}
                          >
                            Dejar reseña
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div>
                  <strong>{formatearPrecio(pedido.total)}</strong>

                  {pedido.estado === 'pendiente_pago' && (
                    <>
                      <BotonPagar pedidoId={pedido._id} />
                      {pedido.mercadoPagoOrdenId && (
                        <BotonVerificarPago pedidoId={pedido._id} />
                      )}
                    </>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </main>
  )
}