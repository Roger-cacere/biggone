import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import { NextResponse } from 'next/server'
import { conectarMongoDB } from '@/lib/mongodb.mjs'

export const runtime = 'nodejs'

const derivarClave = promisify(scrypt)
const nombreCookie = 'biggone_sesion'
const duracion = 7 * 24 * 60 * 60
const opcionesCookie = {
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production',
  path: '/',
}

function hashToken(token) {
  return createHash('sha256').update(token).digest('hex')
}

async function obtenerBase() {
  const mongo = await conectarMongoDB()
  return mongo.connection.db
}

function credencialesIncorrectas() {
  return NextResponse.json(
    { error: 'Correo o contraseña incorrectos.' },
    { status: 401 },
  )
}

export async function POST(request) {
  const datos = await request.json().catch(() => null)
  const email = typeof datos?.email === 'string' ? datos.email.trim().toLowerCase() : ''
  const clave = datos?.clave

  if (!email || email.length > 254 || typeof clave !== 'string' || !clave || clave.length > 128) {
    return credencialesIncorrectas()
  }

  try {
    const db = await obtenerBase()
    const cliente = await db.collection('clientes').findOne({ _id: email })

    const derivada = await derivarClave(clave, cliente?.sal ?? '0'.repeat(32), 64, {
      N: 32768,
      r: 8,
      p: 3,
      maxmem: 64 * 1024 * 1024,
    })

    const esperada = Buffer.from(cliente?.claveHash ?? '0'.repeat(128), 'hex')
    if (!timingSafeEqual(derivada, esperada) || !cliente) {
      return credencialesIncorrectas()
    }

    const token = randomBytes(32).toString('hex')
    await db.collection('sesiones').insertOne({
      _id: hashToken(token),
      clienteId: cliente._id,
      venceEn: new Date(Date.now() + duracion * 1000),
    })

    const respuesta = NextResponse.json({ nombre: cliente.nombre })
    respuesta.cookies.set(nombreCookie, token, { ...opcionesCookie, maxAge: duracion })
    return respuesta
  } catch {
    return NextResponse.json({ error: 'No pudimos iniciar sesión. Intentá de nuevo.' }, { status: 503 })
  }
}

export async function GET(request) {
  const token = request.cookies.get(nombreCookie)?.value
  if (!token) return NextResponse.json({ cliente: null })

  try {
    const db = await obtenerBase()
    const sesion = await db.collection('sesiones').findOne({
      _id: hashToken(token),
      venceEn: { $gt: new Date() },
    })

    const cliente = sesion
      ? await db.collection('clientes').findOne({ _id: sesion.clienteId })
      : null

    return NextResponse.json({ cliente: cliente ? { nombre: cliente.nombre } : null })
  } catch {
    return NextResponse.json({ error: 'No pudimos consultar tu sesión.' }, { status: 503 })
  }
}

export async function DELETE(request) {
  const token = request.cookies.get(nombreCookie)?.value

  try {
    if (token) {
      const db = await obtenerBase()
      await db.collection('sesiones').deleteOne({ _id: hashToken(token) })
    }

    const respuesta = NextResponse.json({ ok: true })
    respuesta.cookies.set(nombreCookie, '', { ...opcionesCookie, maxAge: 0 })
    return respuesta
  } catch {
    return NextResponse.json({ error: 'No pudimos cerrar sesión. Intentá de nuevo.' }, { status: 503 })
  }
}