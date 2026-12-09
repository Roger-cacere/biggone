'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'

export default function BotonVerificarPago({ pedidoId }) {
  const router = useRouter()
  const [consultando, setConsultando] = useState(false)
  const [mensaje, setMensaje] = useState('')
  const [error, setError] = useState('')

  async function verificar() {
    if (consultando) return

    setConsultando(true)
    setMensaje('')
    setError('')

    try {
      const respuesta = await fetch('/api/pagos/verificar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pedidoId }),
      })

      const datos = await respuesta.json()

      if (!respuesta.ok) {
        throw new Error(datos.error ?? 'No pudimos verificar el pago.')
      }

      setMensaje(datos.mensaje)
      router.refresh()
    } catch (error) {
      setError(error.message)
    } finally {
      setConsultando(false)
    }
  }

  return (
    <div>
      <button className="boton-compra" type="button" onClick={verificar} disabled={consultando}>
        {consultando ? 'Verificando…' : 'Verificar pago'}
      </button>
      {mensaje && <p role="status">{mensaje}</p>}
      {error && <p role="alert">{error}</p>}
    </div>
  )
}