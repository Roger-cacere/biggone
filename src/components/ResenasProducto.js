import { cookies } from 'next/headers'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { conectarMongoDB } from '@/lib/mongodb.mjs'
import { obtenerClienteAutenticado } from '@/lib/cliente-autenticado'

const estadosRecibidos = ['entregado', 'retirado']

const formatoPromedio = new Intl.NumberFormat('es-AR', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
})

export function textoCalificacion(calificacion) {
  if (!calificacion) return 'Sin reseñas'

  const { promedio, cantidad } = calificacion
  return `★ ${formatoPromedio.format(promedio)} · ${cantidad} ${cantidad === 1 ? 'reseña' : 'reseñas'}`
}

export async function listarCalificaciones(productoIds) {
  if (productoIds.length === 0) return new Map()

  const mongo = await conectarMongoDB()
  const filas = await mongo.connection.db.collection('resenas').aggregate([
    { $match: { productoId: { $in: productoIds } } },
    {
      $group: {
        _id: '$productoId',
        promedio: { $avg: '$estrellas' },
        cantidad: { $sum: 1 },
      },
    },
  ]).toArray()

  return new Map(filas.map((fila) => [fila._id, fila]))
}

function filtroCompra(productoId, clienteId) {
  return {
    clienteId,
    estado: { $in: estadosRecibidos },
    'items.id': productoId,
  }
}

async function guardarResena(productoId, formulario) {
  'use server'

  const ruta = `/producto/${encodeURIComponent(productoId)}`
  const token = (await cookies()).get('biggone_sesion')?.value
  if (!token) redirect('/iniciar-sesion')

  const mongo = await conectarMongoDB()
  const db = mongo.connection.db
  const cliente = await obtenerClienteAutenticado(db, token)
  if (!cliente) redirect('/iniciar-sesion')

  const estrellas = formulario.get('estrellas')
  const texto = formulario.get('comentario')

  if (
    typeof estrellas !== 'string' ||
    !/^[1-5]$/.test(estrellas) ||
    typeof texto !== 'string' ||
    texto.trim().length > 500
  ) {
    redirect(`${ruta}?resena=invalida#resenas`)
  }

  const compra = await db.collection('pedidos').findOne(
    filtroCompra(productoId, cliente._id),
    { projection: { _id: 1 } },
  )

  if (!compra) redirect(`${ruta}?resena=no-habilitada#resenas`)

  const ahora = new Date()

  await db.collection('resenas').updateOne(
    { _id: `${productoId}:${cliente._id}` },
    {
      $set: {
        productoId,
        estrellas: Number(estrellas),
        comentario: texto.trim(),
        actualizadoEn: ahora,
      },
      $setOnInsert: { creadoEn: ahora },
    },
    { upsert: true },
  )

  revalidatePath(ruta)
  revalidatePath('/')
  revalidatePath('/tienda')
  redirect(`${ruta}?resena=guardada#resenas`)
}

export default async function ResenasProducto({ productoId, aviso }) {
  const mongo = await conectarMongoDB()
  const db = mongo.connection.db
  const resenas = db.collection('resenas')
  const token = (await cookies()).get('biggone_sesion')?.value

  const [calificaciones, opiniones, cliente] = await Promise.all([
    listarCalificaciones([productoId]),
    resenas.find(
      { productoId },
      { projection: { _id: 0, estrellas: 1, comentario: 1 } },
    ).sort({ actualizadoEn: -1 }).limit(20).toArray(),
    obtenerClienteAutenticado(db, token),
  ])

  const compra = cliente
    ? await db.collection('pedidos').findOne(
        filtroCompra(productoId, cliente._id),
        { projection: { _id: 1 } },
      )
    : null

  const propia = compra
    ? await resenas.findOne({ _id: `${productoId}:${cliente._id}` })
    : null

  return (
    <section id="resenas" aria-labelledby="titulo-resenas">
      <h2 id="titulo-resenas">Reseñas</h2>
      <p>{textoCalificacion(calificaciones.get(productoId))}</p>

      {aviso === 'guardada' && <p role="status">Tu reseña se guardó.</p>}
      {aviso === 'invalida' && <p role="alert">Revisá la calificación y el comentario.</p>}
      {aviso === 'no-habilitada' && (
        <p role="alert">Podés calificar esta prenda después de recibirla.</p>
      )}

      {compra && (
        <form className="compra-producto" action={guardarResena.bind(null, productoId)}>
          <label>
            Calificación
            <select name="estrellas" defaultValue={propia?.estrellas ?? ''} required>
              <option value="">Elegí cuántas estrellas dar</option>
              {[5, 4, 3, 2, 1].map((valor) => (
                <option key={valor} value={valor}>
                  {valor} {valor === 1 ? 'estrella' : 'estrellas'}
                </option>
              ))}
            </select>
          </label>

          <label>
            Comentario (opcional)
            <textarea
              name="comentario"
              rows={3}
              maxLength={500}
              defaultValue={propia?.comentario ?? ''}
            />
          </label>

          <button className="boton-compra" type="submit">
            {propia ? 'Actualizar reseña' : 'Publicar reseña'}
          </button>
        </form>
      )}

      {opiniones.length > 0 && (
        <ul className="carrito-lista">
          {opiniones.map((opinion, indice) => (
            <li key={indice} className="carrito-fila">
              <div>
                <strong>{opinion.estrellas} de 5 estrellas</strong>
                <p>Compra verificada</p>
                {opinion.comentario && <p>{opinion.comentario}</p>}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}