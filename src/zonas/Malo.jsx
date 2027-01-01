import { useEffect, useRef, useState } from 'react'
import { sfx, synth } from '../games/sfx'
import { crearEscena } from '../screens/hackeoArt'
import '../screens/hackeo.css'
import { bola, en, ovalo, traza } from './escena/dibujos'

const { sin, min } = Math
// Lo que hay debajo de la lona: crece con las etapas y nunca se ve qué es
function lona(c, x, y, t, e, k) {
  const h = 74 + e * 26, w = 62 + e * 13, tira = e > 2 ? sin(t * 7) * 3 : 0
  en(c, x, y, [k, k], 0, () => {
    ovalo(c, 0, 2, w * 1.15, 13, 'rgba(0,0,0,.55)')
    for (const [a, b, f, l] of [[-w - 8, 0, '#b02a54', '#ffd84a'], [w + 6, 2, '#1f5da6', '#fff'], [w - 12, 8, '#2c7a3f', '#ff8fb0']]) { traza(c, `M${a - 14} ${b - 25}h28v25h-28z`, f); traza(c, `M${a} ${b - 25}v25M${a - 14} ${b - 13}h28`, null, l, 4); traza(c, `M${a} ${b - 26}q-13 -13 -13 -2q0 4 13 2q13 2 13 -2q0 -11 -13 2z`, l) }
    traza(c, `M${-w} 0Q${-w - 5} ${-h * 0.5} ${-w * 0.62} ${-h * 0.8 + tira}Q${-w * 0.4} ${-h - 6} ${-w * 0.05} ${-h * 0.93}Q${w * 0.3} ${-h - 12 - tira} ${w * 0.6} ${-h * 0.74}Q${w + 6} ${-h * 0.45} ${w} 0Q${w * 0.8} 7 ${w * 0.6} 0Q${w * 0.35} 7 ${w * 0.15} 0Q${-w * 0.1} 8 ${-w * 0.35} 0Q${-w * 0.65} 8 ${-w} 0z`, '#6d2436', '#160509', 3)
    traza(c, `M${-w * 0.6} ${-h * 0.76}Q${-w * 0.5} ${-h * 0.4} ${-w * 0.35} -4M${-w * 0.05} ${-h * 0.9}Q${w * 0.1} ${-h * 0.4} ${w * 0.15} -4M${w * 0.58} ${-h * 0.7}Q${w * 0.62} ${-h * 0.3} ${w * 0.6} -4`, null, '#43121f', 3.500); traza(c, `M${-w * 0.86} ${-h * 0.4}Q${-w * 0.2} ${-h * 0.3} ${w * 0.9} ${-h * 0.42}`, null, '#d8b06a', 3)
    if (e > 0) for (let i = 0; i < min(4, e + 1); i++) { const a = -w * 0.45 + i * w * 0.32, on = e > 2 ? sin(t * 6 + i * 2) > 0 : sin(t * 2 + i) > 0.6; if (on) { bola(c, a, -h * 0.56 + (i % 2) * 16, 11, 'rgba(255,190,70,.22)', null); bola(c, a, -h * 0.56 + (i % 2) * 16, 4, '#ffd98a', null) } }
  })
}

// El malo en la sombra, su becario y lo que tramen. frases: [{ q, t, obra }]. Un toque adelanta; «Saltar» cierra
export default function Malo({ frases, etapa = 0, fin = 'A jugar', onFin }) {
  const [n, setN] = useState(0), [letras, setLetras] = useState(0), tele = useRef(null), obra = useRef(null), est = useRef({}), l = frases[n]
  est.current = { q: letras < l.t.length ? l.q : null, b: l.q === 'b', obra: !!l.obra }
  useEffect(() => {
    let raf, t0 = null, k = 0; const pinta = crearEscena(tele.current), q = matchMedia('(prefers-reduced-motion: reduce)').matches
    const f = (ahora) => {
      raf = requestAnimationFrame(f); const o = obra.current, a = tele.current; if (!a.clientWidth) return
      t0 ??= ahora; const t = (ahora - t0) / 1000, e = est.current, caja = a.parentNode.querySelector('.hk-caja').offsetTop, d = min(2, devicePixelRatio || 1), s = a.clientWidth / 400
      pinta(t, { quien: e.q, becario: e.b, quieto: q, abre: min(1, t * 2), caja: a.clientHeight - caja })
      if (o.width !== Math.round(a.clientWidth * d)) { o.width = Math.round(a.clientWidth * d); o.height = Math.round(a.clientHeight * d) }
      const c = o.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, o.width, o.height); c.setTransform(s * d, 0, 0, s * d, 0, 0); k += ((e.obra ? 1 : 0) - k) * 0.12; if (k > 0.02) lona(c, 104, caja / s - 26, t, etapa, k)
    }
    raf = requestAnimationFrame(f); synth.tone(55, 2.2, 'sawtooth', 0.05, 41); synth.tone(110, 1.8, 'sine', 0.12, 52)
    return () => cancelAnimationFrame(raf)
  }, [])
  useEffect(() => { setLetras(0); let i = 0; const p = setInterval(() => { i++; setLetras(i); if (i % 3 === 0) synth.tone(l.q === 'm' ? 92 : 330, 0.03, 'triangle', 0.03); if (i >= l.t.length) clearInterval(p) }, 32); return () => clearInterval(p) }, [n])
  const toca = () => { sfx.tap(); if (letras < l.t.length - 2) setLetras(l.t.length); else if (n + 1 < frases.length) setN(n + 1); else onFin() }
  const atras = (e) => { e.stopPropagation(); sfx.tap(); setN(n - 1) }
  return (
    <div className="zo-velo malo" role="dialog" aria-modal="true" aria-label="El plan del malo" onClick={toca}>
      <div className="hk-tele"><canvas ref={tele} /><canvas ref={obra} /><div className={`hk-caja ${l.q}`} key={n}><b>{l.q === 'm' ? '???' : 'El becario'}</b><p aria-label={l.t}>{l.t.slice(0, letras)}<span aria-hidden="true">{l.t.slice(letras)}</span></p></div>
        <div className="zo-pie">{n > 0 && <button className="zo-btn papel" onClick={atras}>Atrás</button>}<button className="zo-btn papel" onClick={(e) => { e.stopPropagation(); onFin() }}>{n + 1 < frases.length ? 'Saltar' : fin}</button></div></div>
    </div>
  )
}
// Su cara para el repaso: dos ojos en la oscuridad
export const Ojos = ({ s = 54 }) => <svg className="zo-ojos" viewBox="0 0 60 60" width={s} height={s} aria-hidden="true"><circle cx="30" cy="30" r="28" fill="#07060f" stroke="#ff3b3b" strokeWidth="2.500" /><path d="M9 25L27 31Q24 40 16 38Q9 35 9 25zM51 25L33 31Q36 40 44 38Q51 35 51 25z" fill="#ff3b3b" /><circle cx="20" cy="33" r="2.600" fill="#07060f" /><circle cx="40" cy="33" r="2.600" fill="#07060f" /></svg>
