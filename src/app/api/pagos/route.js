import { conectarMongoDB } from '@/lib/mongodb.mjs'
import { obtenerClienteAutenticado } from '@/lib/cliente-autenticado'

export const runtime = 'nodejs'

const formatoUUID = /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i

export async function POST(request) {
  const datos = await request.json().catch(() => null)
  const pedidoId = datos?.pedidoId

  if (typeof pedidoId !== 'string' || !formatoUUID.test(pedidoId)) {
    return Response.json({ error: 'El número de pedido no es válido.' }, { status: 400 })
  }

  const accessToken = process.env.MERCADO_PAGO_ACCESS_TOKEN
  if (!accessToken) {
    return Response.json({ error: 'Falta configurar Mercado Pago.' }, { status: 503 })
  }

  try {
    const mongo = await conectarMongoDB()
    const db = mongo.connection.db
    const token = request.cookies.get('biggone_sesion')?.value
    const cliente = await obtenerClienteAutenticado(db, token)

    if (!cliente) {
      return Response.json({ error: 'Iniciá sesión para pagar.' }, { status: 401 })
    }

    const pedidos = db.collection('pedidos')
    const filtro = { _id: pedidoId.toLowerCase(), clienteId: cliente._id }
    const pedido = await pedidos.findOne(filtro)

    if (!pedido) {
      return Response.json({ error: 'No encontramos ese pedido en tu cuenta.' }, { status: 404 })
    }

    const inicio = await pedidos.updateOne(
      { ...filtro, estado: 'pendiente_pago' },
      { $set: { pagoIniciado: true } },
    )

    if (inicio.matchedCount !== 1) {
      return Response.json({ error: 'Este pedido no está pendiente de pago.' }, { status: 409 })
    }

    const items = pedido.items.map((item) => ({
      title: `${item.nombre} · Talle ${item.talle}`,
      unit_price: item.precioUnitario.toFixed(2),
      quantity: item.cantidad,
    }))

    if (pedido.envio > 0) {
      items.push({
        title: 'Envío a domicilio',
        unit_price: pedido.envio.toFixed(2),
        quantity: 1,
      })
    }

    const respuesta = await fetch('https://api.mercadopago.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
        'X-Idempotency-Key': pedido._id,
      },
      body: JSON.stringify({
        type: 'online',
        processing_mode: 'manual',
        external_reference: pedido._id,
        total_amount: pedido.total.toFixed(2),
        payer: { email: cliente._id },
        items,
      }),
      signal: AbortSignal.timeout(15000),
    })

    const orden = await respuesta.json().catch(() => null)

    if (!respuesta.ok) {
      return Response.json(
        { error: 'Mercado Pago no pudo preparar el checkout.' },
        { status: 502 },
      )
    }

    if (
      typeof orden?.id !== 'string' ||
      !orden.id.startsWith('ORDTST') ||
      typeof orden.checkout_url !== 'string'
    ) {
      return Response.json(
        { error: 'Revisá que estés usando las credenciales de prueba.' },
        { status: 502 },
      )
    }

    const checkout = new URL(orden.checkout_url)

    if (checkout.origin !== 'https://www.mercadopago.com.ar') {
      return Response.json(
        { error: 'Mercado Pago devolvió un enlace inesperado.' },
        { status: 502 },
      )
    }

    await pedidos.updateOne(filtro, {
      $set: { mercadoPagoOrdenId: orden.id },
    })

    return Response.json({ checkoutUrl: checkout.href })
  } catch {
    return Response.json(
      { error: 'No pudimos iniciar el pago. Intentá de nuevo.' },
      { status: 503 },
    )
  }
}