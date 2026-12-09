'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'

async function consultarSesion(opciones) {
  const respuesta = await fetch('/api/sesion', opciones)
  const datos = await respuesta.json().catch(() => null)

  if (!respuesta.ok || !datos) {
    throw new Error(datos?.error ?? 'No pudimos completar la operación.')
  }

  return datos
}

export default function IniciarSesion() {
  const [cliente, setCliente] = useState(null)
  const [cargando, setCargando] = useState(true)
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()

    consultarSesion({ signal: controller.signal })
      .then((datos) => setCliente(datos.cliente))
      .catch((error) => {
        if (!controller.signal.aborted) setError(error.message)
      })
      .finally(() => {
        if (!controller.signal.aborted) setCargando(false)
      })

    return () => controller.abort()
  }, [])

  async function actualizarSesion(opciones, clienteDeRespuesta) {
    if (ocupado) return

    setOcupado(true)
    setError('')

    try {
      const datos = await consultarSesion(opciones)
      setCliente(clienteDeRespuesta(datos))
    } catch (error) {
      setError(error.message)
    } finally {
      setOcupado(false)
    }
  }

  function ingresar(evento) {
    evento.preventDefault()
    const campos = new FormData(evento.currentTarget)

    void actualizarSesion({
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(Object.fromEntries(campos)),
    }, (datos) => datos)
  }

  return (
    <main className="seccion detalle">
      <h1>{cliente ? `Hola, ${cliente.nombre}` : 'Mi cuenta'}</h1>

      {cargando ? (
        <p role="status">Cargando…</p>
      ) : cliente ? (
        <>
          <p><Link className="detalle-volver" href="/mis-pedidos">Ver mis pedidos</Link></p>
          <button
            className="boton-compra"
            type="button"
            disabled={ocupado}
            onClick={() => void actualizarSesion({ method: 'DELETE' }, () => null)}
          >
            Cerrar sesión
          </button>
        </>
      ) : (
        <form className="compra-producto" onSubmit={ingresar}>
          <label>
            Correo
            <input name="email" type="email" autoComplete="username" required />
          </label>

          <label>
            Contraseña
            <input
              name="clave"
              type="password"
              autoComplete="current-password"
              maxLength={128}
              required
            />
          </label>

          <button className="boton-compra" type="submit" disabled={ocupado}>
            {ocupado ? 'Ingresando…' : 'Iniciar sesión'}
          </button>
          <Link className="detalle-volver" href="/mi-cuenta">Crear cuenta</Link>
        </form>
      )}

      {error && <p role="alert">{error}</p>}
    </main>
  )
}