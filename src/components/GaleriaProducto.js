'use client'

import Image from 'next/image'
import { useRef, useState } from 'react'

export default function GaleriaProducto({ nombre, fotos }) {
  const [indice, setIndice] = useState(0)
  const inicioGesto = useRef(null)
  const foto = fotos[indice]

  function mover(paso) {
    setIndice((actual) => (actual + paso + fotos.length) % fotos.length)
  }

  function terminarGesto(evento) {
    const inicio = inicioGesto.current
    inicioGesto.current = null
    const toque = evento.changedTouches[0]

    if (!inicio || !toque) return

    const distanciaX = toque.clientX - inicio.x
    const distanciaY = toque.clientY - inicio.y

    if (Math.abs(distanciaX) > 45 && Math.abs(distanciaX) > Math.abs(distanciaY)) {
      mover(distanciaX < 0 ? 1 : -1)
    }
  }

  return (
    <section className="galeria" aria-label={`Fotos de ${nombre}`}>
      <div
        className="galeria-foto"
        onTouchStart={(evento) => {
          const toque = evento.touches[0]
          inicioGesto.current = { x: toque.clientX, y: toque.clientY }
        }}
        onTouchEnd={terminarGesto}
        onTouchCancel={() => { inicioGesto.current = null }}
      >
        <Image
          src={foto.src}
          alt={`${nombre}, vista de ${foto.vista.toLowerCase()}`}
          fill
          sizes="(max-width: 700px) 100vw, 480px"
        />
      </div>

      <div className="galeria-controles">
        <button type="button" aria-label="Foto anterior" onClick={() => mover(-1)}>
          ‹
        </button>
        <span aria-live="polite">{foto.vista} · {indice + 1} de {fotos.length}</span>
        <button type="button" aria-label="Foto siguiente" onClick={() => mover(1)}>
          ›
        </button>
      </div>

      <div className="galeria-miniaturas">
        {fotos.map((opcion, posicion) => (
          <button
            key={opcion.src}
            type="button"
            aria-label={`Ver ${opcion.vista.toLowerCase()}`}
            aria-pressed={posicion === indice}
            onClick={() => setIndice(posicion)}
          >
            <Image src={opcion.src} alt="" width={56} height={70} />
          </button>
        ))}
      </div>
    </section>
  )
}