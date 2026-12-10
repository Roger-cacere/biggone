import Link from 'next/link'
import { cookies } from 'next/headers'
import { notFound, redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { conectarMongoDB } from '@/lib/mongodb.mjs'
import { obtenerClienteAutenticado } from '@/lib/cliente-autenticado'

export const metadata = {
  title: 'Administrar stock',
}

const avisos = {
  guardado: 'Stock actualizado.',
  cambio: 'El stock cambió mientras editabas. Revisá la cantidad actual y volvé a intentar.',
  invalido: 'Ingresá una cantidad entera entre 0 y 9999.',
}

async function obtenerCatalogoAdmin() {
  const token = (await cookies()).get('biggone_sesion')?.value
  if (!token) return null

  const mongo = await conectarMongoDB()
  const db = mongo.connection.db
  const cliente = await obtenerClienteAutenticado(db, token)
  if (!cliente) return null

  const correoAdmin = process.env.BIGGONE_ADMIN_EMAIL?.trim().toLowerCase()
  if (!correoAdmin || cliente._id !== correoAdmin) notFound()

  return db.collection('productos')
}

async function actualizarStock(formulario) {
  'use server'

  const catalogo = await obtenerCatalogoAdmin()
  if (!catalogo) redirect('/iniciar-sesion')

  const id = formulario.get('productoId')
  const talle = formulario.get('talle')
  const anterior = formulario.get('cantidadAnterior')
  const nueva = formulario.get('cantidadNueva')

  if (
    typeof id !== 'string' ||
    typeof talle !== 'string' ||
    !/^[a-zA-Z0-9-]{1,12}$/.test(talle) ||
    typeof anterior !== 'string' ||
    !/^\d{1,4}$/.test(anterior) ||
    typeof nueva !== 'string' ||
    !/^\d{1,4}$/.test(nueva)
  ) {
    redirect('/admin/stock?aviso=invalido')
  }

  const campo = `stockPorTalle.${talle}`
  const resultado = await catalogo.updateOne(
    { _id: id, talles: talle, [campo]: Number(anterior) },
    { $set: { [campo]: Number(nueva) } },
  )

  if (resultado.matchedCount === 0) {
    redirect('/admin/stock?aviso=cambio')
  }

  revalidatePath('/admin/stock')
  revalidatePath('/tienda')
  revalidatePath(`/producto/${id}`)
  redirect('/admin/stock?aviso=guardado')
}

export default async function StockAdmin({ searchParams }) {
  const catalogo = await obtenerCatalogoAdmin()
  if (!catalogo) redirect('/iniciar-sesion')

  const { aviso } = await searchParams
  const productos = await catalogo.find().sort({ nombre: 1 }).toArray()
  const mensaje = typeof aviso === 'string' && Object.hasOwn(avisos, aviso)
    ? avisos[aviso]
    : null

  return (
    <main className="seccion detalle">
      <Link className="detalle-volver" href="/admin/pedidos">
        ← Administrar pedidos
      </Link>

      <h1>Administrar stock</h1>
      {mensaje && <p role="status">{mensaje}</p>}

      {productos.map((producto) => (
        <section key={producto._id}>
          <h2>{producto.nombre}</h2>
          {producto.color && <p>Color: {producto.color}</p>}

          <ul className="carrito-lista">
            {producto.talles.map((talle) => {
              const cantidad = producto.stockPorTalle?.[talle]

              return (
                <li className="carrito-fila" key={talle}>
                  {Number.isInteger(cantidad) ? (
                    <form
                      key={cantidad}
                      action={actualizarStock}
                      className="carrito-controles"
                    >
                      <input type="hidden" name="productoId" value={producto._id} />
                      <input type="hidden" name="talle" value={talle} />
                      <input type="hidden" name="cantidadAnterior" value={cantidad} />

                      <label>
                        Talle {talle} · Unidades
                        <input
                          name="cantidadNueva"
                          type="number"
                          min="0"
                          max="9999"
                          step="1"
                          defaultValue={cantidad}
                          required
                        />
                      </label>

                      <button className="boton-compra" type="submit">Guardar</button>
                    </form>
                  ) : (
                    <span>Talle {talle} · Stock sin inicializar</span>
                  )}
                </li>
              )
            })}
          </ul>
        </section>
      ))}
    </main>
  )
}