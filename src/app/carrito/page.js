import { VistaCarrito } from '../../components/Carrito'

export const metadata = {
  title: 'Carrito',
}

export default function Carrito() {
  return (
    <main className="seccion detalle">
      <div className="encabezado-seccion">
        <h1>Carrito</h1>
      </div>
      <VistaCarrito />
    </main>
  )
}