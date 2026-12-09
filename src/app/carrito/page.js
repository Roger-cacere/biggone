import { VistaCarrito } from '../../components/Carrito'
import { listarProductos } from '@/lib/catalogo'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Carrito',
}

export default async function Carrito() {
  const productos = await listarProductos()

  return (
    <main className="seccion detalle">
      <div className="encabezado-seccion">
        <h1>Carrito</h1>
      </div>
      <VistaCarrito productos={productos} />
    </main>
  )
}