import { cotizarCarrito } from '@/lib/cotizar-carrito'
import { conectarMongoDB } from '@/lib/mongodb.mjs'
import { obtenerClienteAutenticado } from '@/lib/cliente-autenticado'

export const runtime = 'nodejs'

const formatoUUID = /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i

function respuestaPedido(pedido, status) {
  return Response.json(
    { id: pedido._id, estado: pedido.estado, total: pedido.total },
    { status },
  )
}

export async function POST(request) {
  const datos = await request.json().catch(() => null)

  if (typeof datos?.idSolicitud !== 'string' || !formatoUUID.test(datos.idSolicitud)) {
    return Response.json({ error: 'Falta un identificador de solicitud válido.' }, { status: 400 })
  }

  const cotizacion = cotizarCarrito(datos)
  if (cotizacion.error) {
    return Response.json(cotizacion, { status: 400 })
  }

  try {
    const mongo = await conectarMongoDB()
    const db = mongo.connection.db
    const token = request.cookies.get('biggone_sesion')?.value
    const cliente = await obtenerClienteAutenticado(db, token)

    if (!cliente) {
      return Response.json({ error: 'Iniciá sesión en Mi cuenta para confirmar el pedido.' }, { status: 401 })
    }

    const cotizacion = await cotizarCarrito(datos)
      if (cotizacion.error) {
        return Response.json(cotizacion, { status: 400 })
      }

    const pedido = {
      _id: datos.idSolicitud.toLowerCase(),
      clienteId: cliente._id,
      entrega: datos.entrega,
      moneda: 'ARS',
      estado: 'pendiente_pago',
      creadoEn: new Date(),
      ...cotizacion,
    }

    const pedidos = db.collection('pedidos')

    try {
      await pedidos.insertOne(pedido)
      return respuestaPedido(pedido, 201)
    } catch (error) {
      if (error.code !== 11000) throw error

      const anterior = await pedidos.findOne({
        _id: pedido._id,
        clienteId: cliente._id,
      })

      if (
        !anterior ||
        anterior.entrega !== pedido.entrega ||
        JSON.stringify(anterior.items) !== JSON.stringify(pedido.items)
      ) {
        return Response.json(
          { error: 'Esa solicitud ya se usó. Revisá el carrito antes de confirmar.' },
          { status: 409 },
        )
      }

      return respuestaPedido(anterior, 200)
    }
  } catch {
    return Response.json({ error: 'No pudimos guardar el pedido. Intentá de nuevo.' }, { status: 503 })
  }
}