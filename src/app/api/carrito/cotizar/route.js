import { cotizarCarrito } from '@/lib/cotizar-carrito'

export async function POST(request) {
  const datos = await request.json().catch(() => null)

  try {
    const cotizacion = await cotizarCarrito(datos)

    if (cotizacion.error) {
      return Response.json(cotizacion, { status: 400 })
    }

    return Response.json(cotizacion)
  } catch {
    return Response.json(
      { error: 'No pudimos consultar el catálogo. Intentá de nuevo.' },
      { status: 503 },
    )
  }
}