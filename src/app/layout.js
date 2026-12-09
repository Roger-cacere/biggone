import Link from 'next/link'
import Tema from '../components/Tema'
import './globals.css'

export const metadata = {
  title: {
    default: 'BIGGONE | Ropa urbana',
    template: '%s | BIGGONE',
  },
  description: 'Tienda ficticia de ropa urbana de Buenos Aires.',
}

export default function RootLayout({ children }) {
  return (
    <html lang="es-AR">
      <body>
        <header className="barra">
          <Link className="marca" href="/" aria-label="BIGGONE, inicio">
            BIGGONE
          </Link>

          <nav aria-label="Navegación principal">
            <Link href="/tienda">Tienda</Link>
            <Link href="/sobre-nosotros">Sobre nosotros</Link>
            <Link href="/carrito">Carrito</Link>
            <Link href="/mis-pedidos">Mis pedidos</Link>
            <Link href="/iniciar-sesion">Mi cuenta</Link>
          </nav>

          <Tema />
        </header>

        {children}

        <footer className="pie">
          <span className="marca">BIGGONE</span>
        </footer>
      </body>
    </html>
  )
}