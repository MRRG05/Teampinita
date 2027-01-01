import { useEffect, useState } from 'react'
import { Titulo } from '../games/portada'
import { nieve } from '../games/portadaArt'
import { faceKey, faceSrc, honorees } from '../caras'
import { fmtDay } from '../util'
import Confeti from '../confeti'
import { fanfarria } from '../fanfarria'
import './portadaDia.css'

// Portada del día: «Hoy es el día de…» con el escenario y los personajes de su juego (scripts/portadas.cjs).
// Los juegos que no tengan portada dibujada salen con un pueblo nevado y los muñecos de los homenajeados.
const ART = import.meta.glob('../assets/portadas/*.webp', { eager: true, query: '?url', import: 'default' })
export const art = (k) => ART[`../assets/portadas/${k}.webp`]
const TINT = {
  amor: ['#ffd0dc', '#b3204a'], arbol: ['#ffe27a', '#1d7a48'], bombero: ['#ffd45a', '#c2262e'], cabalgata: ['#ffe066', '#6a2a8a'], dosis: ['#a8f0e4', '#127a80'], embolio: ['#ffd45a', '#a5122c'],
  equipaje: ['#ffd45a', '#1f4fa8'], malo: ['#c9b8ff', '#3a1a5a'], jamon: ['#ffd98a', '#a81f30'], jefe: ['#ffd45a', '#7a1f2e'], leo: ['#ffe9a0', '#5a3fa0'], mabel: ['#ffe27a', '#6a3a9a'], mario: ['#ffe066', '#3f5a2a'], memoria: ['#ffe27a', '#1d8a52'], paritorio: ['#ffd9ea', '#c23a7c'],
  laberinto: ['#ffd98a', '#a83a5c'], paula: ['#ffe27a', '#1f7fb0'], plaza: ['#ffe27a', '#b3541e'], portero: ['#ffd98a', '#8a2440'], psico: ['#9ff2d8', '#23558f'], racha: ['#ffd45a', '#c23a5e'], uvas: ['#ffd9f4', '#6a2aa8'],
}
export const bgOf = (k) => art(k) || nieve('rojo')
export const tintOf = (k) => TINT[k] || ['#ffe066', '#b3172e']

export function DayCover({ today: t, me, G, full = false, dark = false, children }) {
  const who = honorees(t.honoree)
  const mine = who.some((n) => faceKey(n) && faceKey(n) === faceKey(me?.name))
  const [t1, t2] = tintOf(t.game_key)
  const cast = art(`${t.game_key}-gente`)
  const faces = who.map((n) => faceSrc(n, 'happy')).filter(Boolean)
  const game = t.title || G?.name
  return (
    <div className={`dc ${full ? 'full' : 'dc-card'} ${dark ? 'dark' : ''}`} style={{ '--t1': t1, '--t2': t2 }}>
      <img className="dc-bg" src={bgOf(t.game_key)} alt="" draggable={false} />
      <div className="sc-snow" /><div className="sc-snow s2" /><div className="dc-shade" />
      <div className="dc-head">
        <span className="dc-date">{fmtDay(t.day)}{!t.counts && ' · 🧪 no puntúa'}</span>
        <span className="dc-kick">{!who.length ? 'Hoy toca' : mine ? '¡Hoy es tu día!' : 'Hoy es el día de'}</span>
        <Titulo text={who.length ? t.honoree : game || 'Juego sorpresa'} />
      </div>
      <div className="dc-stage">
        <div className="cv-rays" />
        {cast ? <img className="dc-cast" src={cast} alt="" draggable={false} />
          : faces.length ? <div className="dc-faces">{faces.map((s, i) => <img key={i} src={s} alt="" draggable={false} />)}</div>
            : <div className="dc-icon">{G?.icon || '🎁'}</div>}
      </div>
      <div className="dc-foot">
        {who.length > 0 && <div className="dc-game"><span>{G?.icon}</span><div><small>Su juego</small><b>{game}</b></div></div>}
        {children}
      </div>
    </div>
  )
}

// A pantalla completa, la primera vez que se abre "Hoy" cada día
const SEEN = 'tp_cover_seen'
export function useDayCover(day, gameKey, ready) {
  const [show, setShow] = useState(false)
  useEffect(() => {
    if (!day || !ready || localStorage.getItem(SEEN) === day) return
    let alive = true
    // sale cuando los dibujos ya están descargados; si tardan demasiado, ese día se queda solo la de dentro
    const imgs = [bgOf(gameKey), art(`${gameKey}-gente`)].filter(Boolean).map((src) => { const i = new Image(); i.src = src; return i.decode() })
    const late = new Promise((_, no) => setTimeout(no, 5000))
    Promise.race([Promise.all(imgs), late]).then(() => { if (alive) { localStorage.setItem(SEEN, day); setShow(true) } }).catch(() => {})
    return () => { alive = false }
  }, [day, ready])
  return [show, () => setShow(false)]
}
// Primero solo la silueta y un redoble; luego se enciende todo. Un toque adelanta la sorpresa y el botón entra en la app.
export function DayCoverFull({ onClose, ...p }) {
  const [dark, setDark] = useState(true)
  const [out, setOut] = useState(false)
  useEffect(() => {
    if (!dark) { fanfarria.tachan(); return }
    fanfarria.redoble(1.9)
    const t = setTimeout(() => setDark(false), 2100)
    return () => clearTimeout(t)
  }, [dark])
  const close = (e) => { e.stopPropagation(); if (!out) { setOut(true); setTimeout(onClose, 330) } }
  return (
    <div className={`dc-wrap ${out ? 'out' : ''}`} role="dialog" aria-modal="true" onClick={() => setDark(false)}>
      <DayCover {...p} full dark={dark}><button className="r2-play cv-play" disabled={dark} onClick={close}><span className="r2-shine" />¡Vamos allá!</button></DayCover>
      {!dark && <><div className="fc-white" /><Confeti rain={2.5} /></>}
    </div>
  )
}
