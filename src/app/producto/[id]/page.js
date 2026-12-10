import Link from 'next/link'
import { notFound } from 'next/navigation'
import { AgregarAlCarrito } from '@/components/Carrito'
import GaleriaProducto from '@/components/GaleriaProducto'
import ResenasProducto from '@/components/ResenasProducto'
import { formatearPrecio } from '@/data/productos'
import { buscarProducto } from '@/lib/catalogo'

export const dynamic = 'force-dynamic'

export default async function DetalleProducto({ params, searchParams }) {
  const { id } = await params
  const { resena } = await searchParams
  const producto = await buscarProducto(id)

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

      <ResenasProducto productoId={producto.id} aviso={resena} />
    </main>
  )
}