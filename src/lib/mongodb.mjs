import mongoose from 'mongoose'

let conexionPendiente

export function conectarMongoDB() {
  const uri = process.env.MONGODB_URI

  if (!uri) {
    throw new Error('Falta configurar MONGODB_URI en .env.local')
  }

  if (!conexionPendiente) {
    conexionPendiente = mongoose.connect(uri, {
      dbName: 'biggone',
      serverSelectionTimeoutMS: 8000,
    }).catch((error) => {
      conexionPendiente = undefined
      throw error
    })
  }

  return conexionPendiente
}