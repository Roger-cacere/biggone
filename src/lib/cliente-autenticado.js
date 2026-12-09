import { createHash } from 'node:crypto'

export async function obtenerClienteAutenticado(db, token) {
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null

  const sesion = await db.collection('sesiones').findOne({
    _id: createHash('sha256').update(token).digest('hex'),
    venceEn: { $gt: new Date() },
  })

  if (!sesion) return null

  return db.collection('clientes').findOne(
    { _id: sesion.clienteId },
    { projection: { nombre: 1 } },
  )
}