'use client'

import Link from 'next/link'
import { useState } from 'react'

export default function MiCuenta() {
  const [creando, setCreando] = useState(false)
  const [cliente, setCliente] = useState(null)
  const [error, setError] = useState('')

  async function registrar(evento) {
    evento.preventDefault()
    if (creando) return

    const campos = new FormData(evento.currentTarget)
    setCreando(true)
    setError('')

    try {
      const respuesta = await fetch('/api/clientes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(Object.fromEntries(campos)),
      })

      const datos = await respuesta.json().catch(() => null)

      if (!respuesta.ok || !datos) {
        throw new Error(datos?.error ?? 'No pudimos crear la cuenta.')
      }

      setCliente(datos)
    } catch (error) {
      setError(error.message)
    } finally {
      setCreando(false)
    }
  }

  return (
    <main className="seccion detalle">
      <h1>{cliente ? 'Cuenta creada' : 'Crear cuenta'}</h1>

      {cliente ? (
        <>
          <p>Tu cuenta está registrada, {cliente.nombre}.</p>
          <Link className="detalle-volver" href="/iniciar-sesion">Iniciar sesión</Link>
        </>
      ) : (
        <form className="compra-producto" onSubmit={registrar}>
          <label>
            Nombre
            <input name="nombre" autoComplete="name" maxLength={100} required />
          </label>

          <label>
            Correo
            <input name="email" type="email" autoComplete="email" maxLength={254} required />
          </label>

          <label>
            Contraseña
            <input name="clave" type="password" autoComplete="new-password" minLength={12} maxLength={128} required />
          </label>

          <p>Usá al menos 12 caracteres.</p>

          <button className="boton-compra" type="submit" disabled={creando}>
            {creando ? 'Creando cuenta…' : 'Crear cuenta'}
          </button>

          {error && <p role="alert">{error}</p>}
        </form>
      )}
    </main>
  )
}