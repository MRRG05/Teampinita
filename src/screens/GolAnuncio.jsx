import { useEffect, useRef } from 'react'
import { jugar } from '../futbolPartido'
import { campoSon } from '../futbolSon'
import { estadio } from './estadioArt'
import './futbol.css'

// El anuncio del fútbol: una jugada de verdad, en bucle, en la que el gol lo mete quien está mirando. Los compañeros van cambiando de una persona a otra
const SLOT = 17, SEMILLA = 71, DESDE = 11.2, GOL = 14.4, HASTA = 17.1
export default function GolAnuncio({ d, me }) {
  const ref = useRef(null)
  useEffect(() => {
    const cv = ref.current, E = Math.min(2.6, Math.max(1.5, (cv.clientWidth / 360) * (devicePixelRatio || 1))), g = cv.getContext('2d'), sin = matchMedia('(prefers-reduced-motion: reduce)').matches
    cv.width = 360 * E; cv.height = 400 * E
    const i = d.gente.findIndex((p) => p.id === me.id), resto = [...d.gente.slice(i + 1), ...d.gente.slice(0, Math.max(0, i))], once = [...resto.slice(0, 4), d.gente[i] || me, ...resto.slice(4, 9)], quien = (id) => once.find((p) => p.id === id)
    const monta = () => estadio({ slot: SLOT, escala: E, juegan: once.map((p, n) => ({ n: n + 1, quien: p.id })), quien, publico: resto.slice(9) }), m = jugar({ a: [5], b: [], semilla: SEMILLA, nombre: (n) => once[n - 1].name.split(' ')[0] })
    let pinta = monta(), raf = 0, t0 = performance.now(), chut = false, gol = false, vuelta = 0
    const loop = () => {
      raf = requestAnimationFrame(loop); if (document.visibilityState !== 'visible') return
      const ya = performance.now(); let t = DESDE + (ya - t0) / 1000
      if (sin) t = GOL + 1.6; else if (t > HASTA) { t0 = ya; t = DESDE; vuelta++; pinta = monta() }
      g.setTransform(E, 0, 0, E, 0, 0); pinta(g, t, m, ya / 1000, sin)
      if (!vuelta && !sin) { if (!chut && m.segDe(t).k === 'tiro') { chut = true; campoSon.chut(true) } if (!gol && t >= GOL) { gol = true; campoSon.gol() } }
    }
    loop(); return () => cancelAnimationFrame(raf)
  }, [])
  return <div className="fb-anuncio"><canvas ref={ref} role="img" aria-label={`${me.name.split(' ')[0]} marca un gol en el estadio`} /></div>
}
