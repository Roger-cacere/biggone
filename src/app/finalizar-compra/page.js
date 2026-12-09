import Link from 'next/link'
import { ResumenCompra } from '../../components/Carrito'

export const metadata = {
  title: 'Finalizar compra',
}

export default function FinalizarCompra() {
  return (
    <main className="seccion detalle">
      <Link className="detalle-volver" href="/carrito">← Volver al carrito</Link>

      <div className="encabezado-seccion">
        <h1>Finalizar compra</h1>
      </div>

      <ResumenCompra />
    </main>
  )
}