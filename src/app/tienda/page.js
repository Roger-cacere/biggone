import Link from 'next/link'
import GrillaProductos from '../../components/GrillaProductos'
import { listarProductos } from '@/lib/catalogo'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Tienda',
}

function normalizar(texto) {
  return texto
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLocaleLowerCase('es-AR')
}

function Filtro({ nombre, etiqueta, opciones, valor }) {
  return (
    <label>
      {etiqueta}
      <select name={nombre} defaultValue={valor}>
        <option value="">Cualquiera</option>
        {opciones.map((opcion) => (
          <option key={opcion} value={opcion}>{opcion}</option>
        ))}
      </select>
    </label>
  )
}

export default async function Tienda({ searchParams }) {
  const productos = await listarProductos()
  const categorias = [...new Set(productos.map((producto) => producto.categoria))]
  const colores = [...new Set(productos.map((producto) => producto.color))]
  const talles = [...new Set(productos.flatMap((producto) => producto.talles))]
  
  const params = await searchParams
  const busqueda = typeof params.q === 'string' ? params.q.trim().slice(0, 80) : ''
  const categoria = categorias.includes(params.categoria) ? params.categoria : ''
  const color = colores.includes(params.color) ? params.color : ''
  const talle = talles.includes(params.talle) ? params.talle : ''
  const precioMax = typeof params.precioMax === 'string' && /^\d{1,9}$/.test(params.precioMax)
    ? params.precioMax
    : ''
  const termino = normalizar(busqueda)
  const hayFiltros = Boolean(busqueda || categoria || color || talle || precioMax)

  const resultados = productos.filter((producto) =>
    normalizar(producto.nombre).includes(termino) &&
    (!categoria || producto.categoria === categoria) &&
    (!color || producto.color === color) &&
    (!talle || producto.talles.includes(talle)) &&
    (!precioMax || producto.precio <= Number(precioMax)),
  )

  return (
    <main className="seccion">
      <div className="encabezado-seccion">
        <h1>Tienda</h1>
        <span>{resultados.length} {resultados.length === 1 ? 'producto' : 'productos'}</span>
      </div>

      <form action="/tienda" method="get" className="compra-producto filtros-tienda">
        <label>
          Buscar por nombre
          <input name="q" type="search" defaultValue={busqueda} maxLength={80} />
        </label>

        <Filtro nombre="categoria" etiqueta="Categoría" opciones={categorias} valor={categoria} />
        <Filtro nombre="color" etiqueta="Color" opciones={colores} valor={color} />
        <Filtro nombre="talle" etiqueta="Talle" opciones={talles} valor={talle} />

        <label>
          Precio máximo (ARS)
          <input
            name="precioMax"
            type="number"
            min="0"
            max="999999999"
            step="1"
            defaultValue={precioMax}
          />
        </label>

        <button className="boton-compra" type="submit">Ver resultados</button>
        {hayFiltros && <Link href="/tienda">Limpiar filtros</Link>}
      </form>

      {resultados.length > 0 ? (
        <GrillaProductos productos={resultados} />
      ) : (
        <p>No encontramos prendas con esos filtros.</p>
      )}
    </main>
  )
}