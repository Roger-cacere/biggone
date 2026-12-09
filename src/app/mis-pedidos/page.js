import MisPedidos from '../../components/MisPedidos'

export const metadata = {
  title: 'Mis pedidos',
}

export default function PaginaMisPedidos() {
  return (
    <main className="seccion detalle">
      <div className="encabezado-seccion">
        <h1>Mis pedidos</h1>
      </div>
      <MisPedidos />
    </main>
  )
}