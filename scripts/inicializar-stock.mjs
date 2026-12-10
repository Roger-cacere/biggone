import { conectarMongoDB } from '../src/lib/mongodb.mjs'

const mongo = await conectarMongoDB()

try {
  const catalogo = mongo.connection.db.collection('productos')
  const prendas = await catalogo.find({
    stockPorTalle: { $exists: false },
  }).toArray()

  for (const prenda of prendas) {
    const stockPorTalle = Object.fromEntries(
      prenda.talles.map((talle) => [
        talle,
        prenda._id === 'remera-oversize-carbon' && talle === 'M' ? 1 : 5,
      ]),
    )

    await catalogo.updateOne(
      { _id: prenda._id, stockPorTalle: { $exists: false } },
      { $set: { stockPorTalle } },
    )
  }

  console.log(`Productos con stock inicializado: ${prendas.length}`)
} finally {
  await mongo.disconnect()
}