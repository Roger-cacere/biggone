import GrillaProductos from '../../components/GrillaProductos'
import { productos } from '../../data/productos'

export const metadata = {
  title: 'Tienda',
}

export default function Tienda() {
  return (
    <main className="seccion">
      <div className="encabezado-seccion">
        <h1>Tienda</h1>
        <span>{productos.length} productos</span>
      </div>

      <GrillaProductos productos={productos} />
    </main>
  )
}