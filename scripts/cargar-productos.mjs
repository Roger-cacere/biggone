import { productos } from '../src/data/productos.js'
import { conectarMongoDB } from '../src/lib/mongodb.mjs'

const mongo = await conectarMongoDB()

try {
  const catalogo = mongo.connection.db.collection('productos')

  const resultado = await catalogo.bulkWrite(
    productos.map((producto) => ({
      updateOne: {
        filter: { _id: producto.id },
        update: { $setOnInsert: producto },
        upsert: true,
      },
    })),
  )

  console.log(`Productos nuevos: ${resultado.upsertedCount}`)
} finally {
  await mongo.disconnect()
}