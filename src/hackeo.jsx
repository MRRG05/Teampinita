import { Component, Suspense, lazy, useEffect, useState } from 'react'
import { hayAlgoAbierto } from './ui'

// EL MALO HACKEA LA APP. Se programa por día en la base de datos, sin publicar nada:
//   days.theme.hack = { "desde": "2026-12-28T17:00:00+01:00", "pista": "…" }   (pista es opcional)
// Sale una vez por móvil, a partir de esa hora, cuando la persona lleva unos segundos sin hacer nada delicado.
// Es solo una capa de dibujo: no llama al servidor ni toca partidas, puntos, ranking o mensajes.
const VISTO = 'tp_hack_seen'
const CALMA = 7 // segundos seguidos sin partida, portada, gala, preguntas ni teclado
const importar = () => import('./screens/Hackeo')
const Escena = lazy(importar)

export const hackVisto = (day) => !!day && localStorage.getItem(VISTO) === day
const ventana = () => !!document.querySelector('[aria-modal="true"], .modal-bg') // cualquier otra ventana a pantalla completa
const escribiendo = () => /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || '')

// ¿Se puede interrumpir ahora mismo? Ni antes de la hora, ni en los 5 minutos previos a los resultados.
export function buenMomento(hoy, now = Date.now()) {
  const desde = Date.parse(hoy?.theme?.hack?.desde), fin = Date.parse(hoy?.reveal_at)
  return now >= desde && now < fin - 5 * 60000 && document.visibilityState === 'visible' && !escribiendo() && !ventana() && !hayAlgoAbierto()
}

export function useHackeo(hoy, libre) {
  const [hack, setHack] = useState(null)
  const { desde, pista } = hoy?.theme?.hack || {}
  useEffect(() => {
    if (!desde || !libre || hack || hackVisto(hoy.day)) return
    let calma = 0, lista = false
    const t = setInterval(() => {
      if (!buenMomento(hoy)) { calma = 0; return }
      // se descarga antes de empezar: si no hay conexión, simplemente no sale
      if (++calma === 1) importar().then((m) => m.precargar()).then(() => { lista = true }).catch(() => {})
      if (calma < CALMA || !lista) return
      localStorage.setItem(VISTO, hoy.day)
      setHack({ day: hoy.day, pista })
    }, 1000)
    return () => clearInterval(t)
  }, [hoy?.day, hoy?.reveal_at, desde, pista, libre, hack])
  return [hack, setHack]
}

// Si algo fallara dentro de la escena, se cierra sola y la app sigue como si nada
export class Red extends Component {
  state = { roto: false }
  static getDerivedStateFromError() { return { roto: true } }
  componentDidCatch() { this.props.onClose() }
  render() { return this.state.roto ? null : this.props.children }
}
export function Hackeo(p) {
  return <Red onClose={p.onClose}><Suspense fallback={null}><Escena {...p} /></Suspense></Red>
}

// Lo que queda en "Hoy" el resto del día, por si alguien se lo ha saltado o quiere releer la pista
export function RastroDelMalo({ hoy, onVer }) {
  const h = hoy?.theme?.hack
  if (!h || !(h.ensayo || hackVisto(hoy.day))) return null
  return (
    <div className="panel" style={{ background: '#0a0a14', color: '#fff8ea', border: '2px solid #ff3b3b', display: 'flex', alignItems: 'center', gap: 12 }}>
      <span style={{ fontSize: 30 }}>📺</span>
      <div style={{ flex: 1 }}><b>Alguien se ha colado en la app</b><p className="hint" style={{ margin: '2px 0 0', color: '#c9c3d6' }}>Y se le ha escapado una pista.</p></div>
      <button className="btn small" onClick={() => onVer({ day: hoy.day, pista: h.pista })}>Volver a verlo</button>
    </div>
  )
}
