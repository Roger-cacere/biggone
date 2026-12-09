import { conectarMongoDB } from '@/lib/mongodb.mjs'
import { obtenerClienteAutenticado } from '@/lib/cliente-autenticado'

export const runtime = 'nodejs'

export async function POST(request) {
  const datos = await request.json().catch(() => null)

  if (typeof datos?.pedidoId !== 'string' || datos.pedidoId.length > 64) {
    return Response.json({ error: 'El número de pedido no es válido.' }, { status: 400 })
  }

  try {
    const mongo = await conectarMongoDB()
    const db = mongo.connection.db
    const token = request.cookies.get('biggone_sesion')?.value
    const cliente = await obtenerClienteAutenticado(db, token)

    if (!cliente) {
      return Response.json({ error: 'Iniciá sesión para verificar el pago.' }, { status: 401 })
    }

    const pedidos = db.collection('pedidos')
    const filtro = { _id: datos.pedidoId, clienteId: cliente._id }
    const pedido = await pedidos.findOne(filtro)

    if (!pedido) {
      return Response.json({ error: 'No encontramos ese pedido en tu cuenta.' }, { status: 404 })
    }

    const ordenId = pedido.mercadoPagoOrdenId
    if (typeof ordenId !== 'string' || !ordenId.startsWith('ORDTST')) {
      return Response.json({ error: 'Este pedido todavía no tiene una orden de prueba.' }, { status: 409 })
    }

    const accessToken = process.env.MERCADO_PAGO_ACCESS_TOKEN
    if (!accessToken) {
      return Response.json({ error: 'Falta configurar Mercado Pago.' }, { status: 503 })
    }

    const respuesta = await fetch(
      `https://api.mercadopago.com/v1/orders/${encodeURIComponent(ordenId)}`,
      {
        headers: { Authorization: `Bearer ${accessToken}` },
        cache: 'no-store',
        signal: AbortSignal.timeout(15000),
      },
    )

    if (!respuesta.ok) {
      return Response.json({ error: 'Mercado Pago no pudo verificar la orden.' }, { status: 502 })
    }

    const orden = await respuesta.json()

    if (
      orden.id !== ordenId ||
      orden.external_reference !== pedido._id ||
      orden.currency !== pedido.moneda ||
      Number(orden.total_amount) !== pedido.total
    ) {
      return Response.json({ error: 'La orden de Mercado Pago no coincide con el pedido.' }, { status: 502 })
    }

    if (
      orden.status !== 'processed' ||
      orden.status_detail !== 'accredited' ||
      Number(orden.total_paid_amount) !== pedido.total
    ) {
      return Response.json({ mensaje: 'Mercado Pago todavía no confirma el pago completo.' })
    }

    await pedidos.updateOne(
      { ...filtro, estado: 'pendiente_pago', mercadoPagoOrdenId: ordenId },
      { $set: { estado: 'pagado_prueba', pagadoEn: new Date() } },
    )

    return Response.json({ mensaje: 'Mercado Pago confirmó el pago de prueba.' })
  } catch {
    return Response.json({ error: 'No pudimos verificar el pago. Intentá de nuevo.' }, { status: 503 })
  }
}