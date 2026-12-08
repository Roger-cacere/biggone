import Image from 'next/image'
import Link from 'next/link'
import { formatearPrecio } from '../data/productos'

export default function GrillaProductos({ productos }) {
  return (
    <ul className="productos-grilla">
      {productos.map((producto) => (
        <li className="producto" key={producto.id}>
          <Link
            className="producto-enlace"
            href={`/producto/${producto.id}`}
            aria-label={`Ver ${producto.nombre}`}
          >
            <div className="producto-foto">
              <Image
                src={producto.imagen}
                alt=""
                fill
                sizes="(max-width: 800px) 50vw, 280px"
              />
            </div>

            <div className="producto-info">
              <p className="producto-categoria">{producto.categoria}</p>
              <h2>{producto.nombre}</h2>
              <p className="producto-precio">
                {formatearPrecio(producto.precio)}
              </p>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  )
}