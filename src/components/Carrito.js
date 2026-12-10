'use client'

import Link from 'next/link'
import { useState, useSyncExternalStore } from 'react'
import { formatearPrecio} from '../data/productos'

const clave = 'biggone-carrito'
const eventoCarrito = 'biggone:carrito'

function leerCarrito() {
  return localStorage.getItem(clave) ?? '[]'
}

function suscribirCarrito(actualizar) {
  window.addEventListener(eventoCarrito, actualizar)
  window.addEventListener('storage', actualizar)

  return () => {
    window.removeEventListener(eventoCarrito, actualizar)
    window.removeEventListener('storage', actualizar)
  }
}

function interpretarCarrito(valor) {
  try {
    const filas = JSON.parse(valor)

    if (Array.isArray(filas)) {
      return filas.filter((fila) =>
        fila &&
        typeof fila.id === 'string' &&
        typeof fila.talle === 'string' &&
        Number.isSafeInteger(fila.cantidad) &&
        fila.cantidad > 0,
      )
    }
  } catch {
    return []
  }

  return []
}

function cambiarCantidad(id, talle, diferencia) {
  const carrito = interpretarCarrito(leerCarrito())
  const existente = carrito.find((fila) => fila.id === id && fila.talle === talle)

  if (existente) {
    existente.cantidad += diferencia
  } else if (diferencia > 0) {
    carrito.push({ id, talle, cantidad: diferencia })
  }

  localStorage.setItem(
    clave,
    JSON.stringify(carrito.filter((fila) => fila.cantidad > 0)),
  )
  window.dispatchEvent(new Event(eventoCarrito))
}

export function AgregarAlCarrito({ producto }) {
  const [talle, setTalle] = useState('')
  const [mensaje, setMensaje] = useState('')

  function agregar(evento) {
    evento.preventDefault()
    if (!producto.talles.includes(talle)) return

    const disponibles = producto.stockPorTalle?.[talle] ?? 0
    const carrito = interpretarCarrito(leerCarrito())
    const cantidad = carrito.find(
      (fila) => fila.id === producto.id && fila.talle === talle,
    )?.cantidad ?? 0

    if (cantidad >= disponibles) {
      setMensaje(`Solo hay ${disponibles} unidades disponibles en talle ${talle}.`)
      return
    }

    cambiarCantidad(producto.id, talle, 1)
    setMensaje(`Agregaste ${producto.nombre}, talle ${talle}.`)
  }

  return (
    <form className="compra-producto" onSubmit={agregar}>
      <label>
        Talle
        <select
          value={talle}
          onChange={(evento) => {
            setTalle(evento.target.value)
            setMensaje('')
          }}
          required
        >
          <option value="">Elegí un talle</option>
          {producto.talles.map((opcion) => {
            const agotado = (producto.stockPorTalle?.[opcion] ?? 0) < 1

            return (
              <option key={opcion} value={opcion} disabled={agotado}>
                {opcion}{agotado ? ' · Agotado' : ''}
              </option>
            )
          })}
        </select>
      </label>

      <button className="boton-compra" type="submit" disabled={!talle}>
        Agregar al carrito
      </button>
      <p role="status">{mensaje}</p>
    </form>
  )
}

export function VistaCarrito({ productos }) {
  const valor = useSyncExternalStore(suscribirCarrito, leerCarrito, () => null)

  if (valor === null) return <p role="status">Cargando carrito…</p>

  const filas = interpretarCarrito(valor)
    .map((fila) => ({
      ...fila,
      producto: productos.find((producto) => producto.id === fila.id),
    }))
    .filter((fila) => fila.producto?.talles.includes(fila.talle))

  if (filas.length === 0) {
    return (
      <>
        <p>Tu carrito está vacío.</p>
        <Link href="/tienda">Ir a la tienda</Link>
      </>
    )
  }

  const subtotal = filas.reduce(
    (total, fila) => total + fila.producto.precio * fila.cantidad,
    0,
  )

  return (
    <>
      <ul className="carrito-lista">
        {filas.map(({ id, talle, cantidad, producto }) => (
          <li key={`${id}-${talle}`} className="carrito-fila">
            <div>
              <Link href={`/producto/${id}`}><strong>{producto.nombre}</strong></Link>
              <p>Talle {talle} · {formatearPrecio(producto.precio)} por unidad</p>
            </div>

            <div className="carrito-controles">
              <button
                type="button"
                aria-label={`Restar una unidad de ${producto.nombre}, talle ${talle}`}
                onClick={() => cambiarCantidad(id, talle, -1)}
              >
                −
              </button>
              <span>{cantidad}</span>
              <button
                type="button"
                aria-label={`Sumar una unidad de ${producto.nombre}, talle ${talle}`}
                onClick={() => cambiarCantidad(id, talle, 1)}
              >
                +
              </button>
              <button
                type="button"
                aria-label={`Quitar ${producto.nombre}, talle ${talle}`}
                onClick={() => cambiarCantidad(id, talle, -cantidad)}
              >
                Quitar
              </button>
            </div>
          </li>
        ))}
      </ul>

      <p aria-live="polite"><strong>Subtotal {formatearPrecio(subtotal)}</strong></p>
      <Link href="/tienda">Seguir comprando</Link>
      {' · '}
      <Link href="/finalizar-compra">Finalizar compra</Link>
    </>
  )
}

export function ResumenCompra() {
  const valor = useSyncExternalStore(suscribirCarrito, leerCarrito, () => null)
  const [entrega, setEntrega] = useState('retiro')
  const [cotizacion, setCotizacion] = useState(null)
  const [pedido, setPedido] = useState(null)
  const [error, setError] = useState('')
  const [operacion, setOperacion] = useState('')

  const items = valor === null ? [] : interpretarCarrito(valor)
  const resumen = cotizacion?.valor === valor && cotizacion?.entrega === entrega
    ? cotizacion.datos
    : null

  async function enviar(ruta, cuerpo) {
    const respuesta = await fetch(ruta, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(cuerpo),
    })

    const datos = await respuesta.json().catch(() => null)

    if (!respuesta.ok || !datos) {
      throw new Error(datos?.error ?? 'No pudimos completar la operación.')
    }

    return datos
  }

  async function calcular(evento) {
    evento.preventDefault()
    if (operacion) return

    setOperacion('cotizando')
    setCotizacion(null)
    setError('')

    try {
      const datos = await enviar('/api/carrito/cotizar', { items, entrega })
      setCotizacion({ datos, valor, entrega })
    } catch (error) {
      setError(error.message)
    } finally {
      setOperacion('')
    }
  }

  async function confirmarPedido() {
    if (!resumen || operacion) return

    setOperacion('confirmando')
    setError('')

    try {
      const claveSolicitud = 'biggone-pedido-en-curso'
      const compra = JSON.stringify({ items, entrega })
      const solicitudAnterior = JSON.parse(
        localStorage.getItem(claveSolicitud) ?? 'null',
      )

      const idSolicitud = solicitudAnterior?.compra === compra
        ? solicitudAnterior.id
        : crypto.randomUUID()

      localStorage.setItem(
        claveSolicitud,
        JSON.stringify({ compra, id: idSolicitud }),
      )

      const confirmado = await enviar('/api/pedidos', {
        idSolicitud,
        items,
        entrega,
      })

      setPedido(confirmado)

      // Si el carrito cambió mientras se enviaba el pedido, conservá esos cambios.
      if (leerCarrito() === valor) {
        localStorage.removeItem(clave)
        window.dispatchEvent(new Event(eventoCarrito))
      }

      localStorage.removeItem(claveSolicitud)
    } catch (error) {
      setError(error.message)
    } finally {
      setOperacion('')
    }
  }

  if (pedido) {
    return (
      <section aria-labelledby="titulo-pedido">
        <h2 id="titulo-pedido">Pedido guardado</h2>
        <p>Número de pedido: {pedido.id}</p>
        <p><strong>Total {formatearPrecio(pedido.total)}</strong></p>
        <p>Estado: pendiente de pago.</p>
        <Link className="detalle-volver" href="/mis-pedidos">Ver mis pedidos</Link>
      </section>
    )
  }

  if (valor === null) return <p role="status">Cargando carrito…</p>

  if (items.length === 0) {
    return <p>Tu carrito está vacío. <Link href="/tienda">Ir a la tienda</Link></p>
  }

  return (
    <>
      <form className="compra-producto" onSubmit={calcular}>
        <label>
          Forma de entrega
          <select
            value={entrega}
            disabled={Boolean(operacion)}
            onChange={(evento) => {
              setEntrega(evento.target.value)
              setCotizacion(null)
              setError('')
            }}
          >
            <option value="retiro">Retiro en el local</option>
            <option value="envio">Envío a domicilio</option>
          </select>
        </label>

        <button className="boton-compra" type="submit" disabled={Boolean(operacion)}>
          {operacion === 'cotizando' ? 'Calculando…' : 'Calcular total'}
        </button>
      </form>

      {error && <p role="alert">{error}</p>}

      {resumen && (
        <section aria-labelledby="titulo-resumen-compra">
          <h2 id="titulo-resumen-compra">Resumen de compra</h2>

          <ul className="carrito-lista">
            {resumen.items.map((item) => (
              <li className="carrito-fila" key={`${item.id}-${item.talle}`}>
                <span>{item.nombre} · Talle {item.talle} × {item.cantidad}</span>
                <strong>{formatearPrecio(item.importe)}</strong>
              </li>
            ))}
          </ul>

          <p>Subtotal {formatearPrecio(resumen.subtotal)}</p>
          <p>
            {entrega === 'envio' ? 'Envío de prueba' : 'Retiro en el local'}{' '}
            {formatearPrecio(resumen.envio)}
          </p>
          <p><strong>Total {formatearPrecio(resumen.total)}</strong></p>

          <button
            className="boton-compra"
            type="button"
            disabled={Boolean(operacion)}
            onClick={confirmarPedido}
          >
            {operacion === 'confirmando' ? 'Guardando…' : 'Confirmar pedido'}
          </button>
        </section>
      )}
    </>
  )
}