export const productos = [
  {
    id: 'remera-oversize-carbon',
    nombre: 'Remera Oversize Carbón',
    categoria: 'Remeras',
    color: 'Carbón',
    descripcion: 'Remera gris carbón con calce amplio y acabado lavado.',
    precio: 28900,
    imagen: '/productos/remera-carbon.png',
    imagenEspalda: '/productos/remera-carbon-espalda.png',
    destacado: true,
    talles:['S', 'M', 'L', 'XL'],
  },
  {
    id: 'buzo-hoodie-hueso',
    nombre: 'Buzo Hoodie Hueso',
    categoria: 'Buzos',
    color: 'Hueso',
    descripcion: 'Buzo color hueso de calce relajado, con capucha y bolsillo frontal.',
    precio: 58900,
    imagen: '/productos/buzo-hueso.png',
    imagenEspalda: '/productos/buzo-hueso-espalda.png',
    destacado: true,
    talles:['S', 'M', 'L', 'XL'],
  },
  {
    id: 'jean-wide-leg-azul',
    nombre: 'Jean Wide Leg Azul',
    categoria: 'Denim',
    color: 'Azul claro',
    descripcion: 'Jean de pierna ancha en denim azul claro con acabado desgastado.',
    precio: 64900,
    imagen: '/productos/jean-azul.png',
    imagenEspalda: '/productos/jean-azul-espalda.png',
    destacado: true,
    talles:['36', '38', '40', '42'],
  },
]

const formatoPrecio = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  maximumFractionDigits: 0,
})

export function formatearPrecio(precio) {
  return formatoPrecio.format(precio)
}