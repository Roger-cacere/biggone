import Image from 'next/image'
import Link from 'next/link'
import GrillaProductos from '../components/GrillaProductos'
import { productos } from '../data/productos'

export default function Inicio() {
  const destacados = productos.filter((producto) => producto.destacado)

  return (
    <main>
      <section className="portada" aria-labelledby="titulo-portada">
        <Image
          src="/portada-biggone.png"
          alt="Dos modelos con ropa urbana en Buenos Aires"
          fill
          sizes="100vw"
          className="portada-imagen"
        />

        <div className="portada-contenido">
          <h1 id="titulo-portada">BIGGONE</h1>
          <p>Ropa urbana de Buenos Aires.</p>
          <Link className="boton" href="/tienda">Ver colección</Link>
        </div>
      </section>

      <section className="seccion" aria-labelledby="titulo-destacados">
        <div className="encabezado-seccion">
          <h2 id="titulo-destacados">Productos destacados</h2>
          <Link href="/tienda">Ver toda la tienda</Link>
        </div>

        <GrillaProductos productos={destacados} />
      </section>
    </main>
  )
}