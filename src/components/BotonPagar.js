'use client'

import { useState } from 'react'

export default function BotonPagar({ pedidoId }) {
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState('')

  async function pagar() {
    if (cargando) return

    setCargando(true)
    setError('')

    try {
      const respuesta = await fetch('/api/pagos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pedidoId }),
      })

      const datos = await respuesta.json().catch(() => null)

      if (!respuesta.ok || !datos?.checkoutUrl) {
        throw new Error(datos?.error ?? 'No pudimos abrir Mercado Pago.')
      }

      window.location.assign(datos.checkoutUrl)
    } catch (error) {
      setError(error.message)
      setCargando(false)
    }
  }

  return (
    <div>
      <button className="boton-compra" type="button" disabled={cargando} onClick={pagar}>
        {cargando ? 'Abriendo Mercado Pago…' : 'Pagar en modo de prueba'}
      </button>
      {error && <p role="alert">{error}</p>}
    </div>
  )
}