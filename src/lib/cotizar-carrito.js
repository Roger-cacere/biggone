import { listarProductos } from './catalogo'

const costoEnvioDemo = 4500

export async function cotizarCarrito(datos) {
  if (
    !Array.isArray(datos?.items) ||
    datos.items.length === 0 ||
    datos.items.length > 100 ||
    !['retiro', 'envio'].includes(datos.entrega)
  ) {
    return { error: 'Revisá el carrito y la forma de entrega.' }
  }

  const productos = await listarProductos()
  const items = []
  const variantes = new Set()

  for (const item of datos.items) {
    const producto = productos.find((prenda) => prenda.id === item?.id)

    if (
      !producto ||
      !producto.talles.includes(item.talle) ||
      !Number.isInteger(item.cantidad) ||
      item.cantidad < 1 ||
      item.cantidad > 20
    ) {
      return {
        error: 'Hay una prenda, talle o cantidad inválida. El máximo es 20 por talle.',
      }
    }

    const variante = `${producto.id}:${item.talle}`

    if (variantes.has(variante)) {
      return { error: 'Hay prendas duplicadas en el carrito.' }
    }

    variantes.add(variante)

    items.push({
      id: producto.id,
      nombre: producto.nombre,
      talle: item.talle,
      cantidad: item.cantidad,
      precioUnitario: producto.precio,
      importe: producto.precio * item.cantidad,
    })
  }

  const subtotal = items.reduce((suma, item) => suma + item.importe, 0)
  const envio = datos.entrega === 'envio' ? costoEnvioDemo : 0

  return { items, subtotal, envio, total: subtotal + envio }
}