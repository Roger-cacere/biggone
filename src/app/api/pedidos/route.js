import { cotizarCarrito } from '@/lib/cotizar-carrito'
import { conectarMongoDB } from '@/lib/mongodb.mjs'

const formatoUUID = /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i

function respuestaPedido(pedido, status) {
  return Response.json(
    {
      id: pedido._id,
      estado: pedido.estado,
      total: pedido.total,
    },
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

  const pedido = {
    _id: datos.idSolicitud.toLowerCase(),
    entrega: datos.entrega,
    moneda: 'ARS',
    estado: 'pendiente_pago',
    creadoEn: new Date(),
    ...cotizacion,
  }

  try {
    const mongo = await conectarMongoDB()
    const pedidos = mongo.connection.db.collection('pedidos')

    try {
      await pedidos.insertOne(pedido)
      return respuestaPedido(pedido, 201)
    } catch (error) {
      if (error.code !== 11000) throw error

      const anterior = await pedidos.findOne({ _id: pedido._id })
      if (!anterior) throw error

      if (
        anterior.entrega !== pedido.entrega ||
        JSON.stringify(anterior.items) !== JSON.stringify(pedido.items)
      ) {
        return Response.json(
          { error: 'Ese identificador ya se usó para otro pedido.' },
          { status: 409 },
        )
      }

      return respuestaPedido(anterior, 200)
    }
  } catch {
    return Response.json({ error: 'No pudimos guardar el pedido. Intentá de nuevo.' }, { status: 503 })
  }
}