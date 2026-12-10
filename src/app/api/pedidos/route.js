import { cotizarCarrito } from '@/lib/cotizar-carrito'
import { conectarMongoDB } from '@/lib/mongodb.mjs'
import { obtenerClienteAutenticado } from '@/lib/cliente-autenticado'

export const runtime = 'nodejs'

const formatoUUID = /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i

class StockNoDisponible extends Error {}

function responderPedido(pedido, status) {
  return Response.json(
    { id: pedido._id, estado: pedido.estado, total: pedido.total },
    { status },
  )
}

function coincideSolicitud(pedido, datos, clienteId) {
  return (
    pedido.clienteId === clienteId &&
    pedido.entrega === datos.entrega &&
    Array.isArray(datos.items) &&
    pedido.items.length === datos.items.length &&
    pedido.items.every((item, indice) => {
      const solicitado = datos.items[indice]
      return item.id === solicitado?.id &&
        item.talle === solicitado?.talle &&
        item.cantidad === solicitado?.cantidad
    })
  )
}

export async function POST(request) {
  const datos = await request.json().catch(() => null)

  if (typeof datos?.idSolicitud !== 'string' || !formatoUUID.test(datos.idSolicitud)) {
    return Response.json(
      { error: 'Falta un identificador de solicitud válido.' },
      { status: 400 },
    )
  }

  try {
    const mongo = await conectarMongoDB()
    const db = mongo.connection.db
    const token = request.cookies.get('biggone_sesion')?.value
    const cliente = await obtenerClienteAutenticado(db, token)

    if (!cliente) {
      return Response.json(
        { error: 'Iniciá sesión en Mi cuenta para confirmar el pedido.' },
        { status: 401 },
      )
    }

    const pedidoId = datos.idSolicitud.toLowerCase()
    const pedidos = db.collection('pedidos')
    const catalogo = db.collection('productos')

    const resultado = await mongo.connection.getClient().withSession((session) =>
      session.withTransaction(async () => {
        const anterior = await pedidos.findOne({ _id: pedidoId }, { session })

        if (anterior) {
          return coincideSolicitud(anterior, datos, cliente._id)
            ? { pedido: anterior, status: 200 }
            : { error: 'Esa solicitud ya se usó para otro pedido.', status: 409 }
        }

        const cotizacion = await cotizarCarrito(datos)

        if (cotizacion.error) {
          return { error: cotizacion.error, status: 400 }
        }

        for (const item of cotizacion.items) {
          const campoStock = `stockPorTalle.${item.talle}`

          const resultadoStock = await catalogo.updateOne(
            {
              _id: item.id,
              precio: item.precioUnitario,
              [campoStock]: { $gte: item.cantidad },
            },
            { $inc: { [campoStock]: -item.cantidad } },
            { session },
          )

          if (resultadoStock.modifiedCount !== 1) {
            throw new StockNoDisponible(
              `No pudimos reservar ${item.nombre}, talle ${item.talle}. Revisá el stock y el precio en el carrito.`,
            )
          }
        }

        const pedido = {
          _id: pedidoId,
          clienteId: cliente._id,
          entrega: datos.entrega,
          moneda: 'ARS',
          estado: 'pendiente_pago',
          stockReservado: true,
          creadoEn: new Date(),
          ...cotizacion,
        }

        await pedidos.insertOne(pedido, { session })
        return { pedido, status: 201 }
      }),
    )

    if (resultado.error) {
      return Response.json({ error: resultado.error }, { status: resultado.status })
    }

    return responderPedido(resultado.pedido, resultado.status)
  } catch (error) {
    if (error instanceof StockNoDisponible) {
      return Response.json({ error: error.message }, { status: 409 })
    }

    return Response.json(
      { error: 'No pudimos guardar el pedido. Intentá de nuevo.' },
      { status: 503 },
    )
  }
}