import { cotizarCarrito } from '@/lib/cotizar-carrito'

export async function POST(request) {
  const datos = await request.json().catch(() => null)
  const cotizacion = cotizarCarrito(datos)

  if (cotizacion.error) {
    return Response.json(cotizacion, { status: 400 })
  }

  return Response.json(cotizacion)
}