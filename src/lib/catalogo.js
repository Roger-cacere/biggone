import { conectarMongoDB } from './mongodb.mjs'

export async function listarProductos() {
  const mongo = await conectarMongoDB()

  return mongo.connection.db
    .collection('productos')
    .find({}, { projection: { _id: 0 } })
    .sort({ nombre: 1 })
    .toArray()
}

export async function buscarProducto(id) {
  const mongo = await conectarMongoDB()

  return mongo.connection.db
    .collection('productos')
    .findOne({ _id: id }, { projection: { _id: 0 } })
}