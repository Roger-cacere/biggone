'use client'

import Link from 'next/link'
import { useSyncExternalStore } from 'react'
import { formatearPrecio } from '../data/productos'

const clavePedidos = 'biggone-mis-pedidos'
const eventoPedidos = 'biggone:mis-pedidos'

function leerHistorial() {
  return localStorage.getItem(clavePedidos) ?? '[]'
}

function interpretarHistorial(valor) {
  try {
    const pedidos = JSON.parse(valor)
    return Array.isArray(pedidos) ? pedidos : []
  } catch {
    return []
  }
}

function suscribirHistorial(actualizar) {
  window.addEventListener(eventoPedidos, actualizar)
  window.addEventListener('storage', actualizar)

  return () => {
    window.removeEventListener(eventoPedidos, actualizar)
    window.removeEventListener('storage', actualizar)
  }
}

export function guardarPedidoEnHistorial(pedido, entrega) {
  const historial = interpretarHistorial(leerHistorial())

  if (historial.some((anterior) => anterior.id === pedido.id)) return

  localStorage.setItem(
    clavePedidos,
    JSON.stringify([{ ...pedido, entrega }, ...historial]),
  )
  window.dispatchEvent(new Event(eventoPedidos))
}

export default function MisPedidos() {
  const valor = useSyncExternalStore(suscribirHistorial, leerHistorial, () => null)

  if (valor === null) return <p role="status">Cargando pedidos…</p>

  const pedidos = interpretarHistorial(valor)

  if (pedidos.length === 0) {
    return (
      <>
        <p>Todavía no hay pedidos guardados en este navegador.</p>
        <Link className="detalle-volver" href="/tienda">Ir a la tienda</Link>
      </>
    )
  }

  return (
    <ul className="carrito-lista">
      {pedidos.map((pedido) => (
        <li className="carrito-fila" key={pedido.id}>
          <div>
            <strong>Pedido {pedido.id.slice(0, 8).toUpperCase()}</strong>
            <p>{pedido.entrega === 'envio' ? 'Envío a domicilio' : 'Retiro en el local'}</p>
            <p>
              Estado al confirmar:{' '}
              {pedido.estado === 'pendiente_pago' ? 'Pendiente de pago' : pedido.estado}
            </p>
          </div>
          <strong>{formatearPrecio(pedido.total)}</strong>
        </li>
      ))}
    </ul>
  )
}