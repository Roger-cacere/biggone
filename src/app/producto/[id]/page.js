import Link from 'next/link'
import { notFound } from 'next/navigation'
import { AgregarAlCarrito } from '../../../components/Carrito'
import GaleriaProducto from '../../../components/GaleriaProducto'
import { formatearPrecio, productos } from '../../../data/productos'

export default async function DetalleProducto({ params }) {
  const { id } = await params
  const producto = productos.find((prenda) => prenda.id === id)

  if (!producto) notFound()

  const fotos = [
    { src: producto.imagen, vista: 'Frente' },
    { src: producto.imagenEspalda, vista: 'Espalda' },
  ]

  return (
    <main className="seccion detalle">
      <Link className="detalle-volver" href="/tienda">← Volver a tienda</Link>

      <div className="detalle-contenido">
        <GaleriaProducto nombre={producto.nombre} fotos={fotos} />

        <div className="detalle-info">
          <p className="producto-categoria">{producto.categoria}</p>
          <h1>{producto.nombre}</h1>
          <p className="producto-precio">{formatearPrecio(producto.precio)}</p>
          <p>{producto.descripcion}</p>
          <AgregarAlCarrito producto={producto} />
        </div>
      </div>
    </main>
  )
}