import { randomBytes, scrypt } from 'node:crypto'
import { promisify } from 'node:util'
import { conectarMongoDB } from '@/lib/mongodb.mjs'

export const runtime = 'nodejs'

const derivarClave = promisify(scrypt)

export async function POST(request) {
  const datos = await request.json().catch(() => null)
  const nombre = typeof datos?.nombre === 'string' ? datos.nombre.trim() : ''
  const email = typeof datos?.email === 'string' ? datos.email.trim().toLowerCase() : ''
  const clave = datos?.clave

  if (
    !nombre ||
    nombre.length > 100 ||
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    typeof clave !== 'string' ||
    clave.length < 12 ||
    clave.length > 128
  ) {
    return Response.json(
      { error: 'Ingresá un nombre, un correo válido y una contraseña de 12 a 128 caracteres.' },
      { status: 400 },
    )
  }

  try {
    const mongo = await conectarMongoDB()
    const clientes = mongo.connection.db.collection('clientes')
    const sal = randomBytes(16).toString('hex')
    const hash = await derivarClave(clave, sal, 64, {
      N: 32768,
      r: 8,
      p: 3,
      maxmem: 64 * 1024 * 1024,
    })

    await clientes.insertOne({
      _id: email,
      nombre,
      sal,
      claveHash: hash.toString('hex'),
      creadoEn: new Date(),
    })

    return Response.json({ nombre, email }, { status: 201 })
  } catch (error) {
    if (error.code === 11000) {
      return Response.json({ error: 'Ya existe una cuenta con ese correo.' }, { status: 409 })
    }

    return Response.json({ error: 'No pudimos crear la cuenta. Intentá de nuevo.' }, { status: 503 })
  }
}