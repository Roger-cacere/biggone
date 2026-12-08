'use client'

import { useEffect } from 'react'

const claveTema = 'biggone-tema'

export default function Tema() {
  useEffect(() => {
    const guardado = localStorage.getItem(claveTema)
    const prefiereOscuro = window.matchMedia('(prefers-color-scheme: dark)').matches

    document.documentElement.dataset.tema =
      guardado === 'claro' || guardado === 'oscuro'
        ? guardado
        : prefiereOscuro ? 'oscuro' : 'claro'
  }, [])

  function cambiarTema() {
    const raiz = document.documentElement
    const nuevoTema = raiz.dataset.tema === 'oscuro' ? 'claro' : 'oscuro'

    raiz.dataset.tema = nuevoTema
    localStorage.setItem(claveTema, nuevoTema)
  }

  return (
    <button type="button" className="boton-tema" onClick={cambiarTema}>
      <span className="activar-oscuro">Modo oscuro</span>
      <span className="activar-claro">Modo claro</span>
    </button>
  )
}