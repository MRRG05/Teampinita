import { useEffect, useRef } from 'react'
import { correr } from '../carreras'
import { faceSrc } from '../caras'
import { circuitoDe } from '../carrerasPista'
import { circuito } from './circuitoArt'
import './futbol.css'

// El anuncio del Gran Premio: los últimos segundos de una final de verdad, en bucle, en la que gana quien está mirando
const K = 4, SEMILLA = 1207, DESDE = -13, HASTA = 3.4 // segundos antes y después de que cruce la meta
export default function GpAnuncio({ d, me }) {
  const ref = useRef(null)
  useEffect(() => {
    const cv = ref.current, E = Math.min(2.6, Math.max(1.5, (cv.clientWidth / 360) * (devicePixelRatio || 1))), g = cv.getContext('2d'), sin = matchMedia('(prefers-reduced-motion: reduce)').matches, { v } = circuitoDe(K)
    cv.width = 360 * E; cv.height = 400 * E
    const i = Math.max(0, d.gente.findIndex((p) => p.id === me.id)), ocho = Array.from({ length: 8 }, (_, k) => d.gente[(i + k) % d.gente.length]), corren = ocho.map((p, k) => ({ n: k + 1, quien: p.id }))
    const caras = Object.fromEntries(ocho.map((p, k) => { const y = new Image(), src = faceSrc(p.name, 'happy'); if (src) y.src = src; return [k + 1, y] }))
    const pinta = circuito({ v, escala: E, corren, caras }), c = correr({ tipo: 'coches', orden: [1, 5, 3, 7, 2, 8, 4, 6], semilla: SEMILLA, nombre: (n) => ocho[n - 1].name.split(' ')[0], v }), t0 = performance.now(); let raf = 0
    const loop = () => {
      raf = requestAnimationFrame(loop); if (document.visibilityState !== 'visible') return
      const ya = performance.now(), t = c.gana + (sin ? 1 : DESDE + (((ya - t0) / 1000) % (HASTA - DESDE)))
      g.setTransform(E, 0, 0, E, 0, 0); pinta(g, t, c, ya / 1000, sin)
    }
    loop(); return () => cancelAnimationFrame(raf)
  }, [])
  return <div className="fb-anuncio"><canvas ref={ref} role="img" aria-label={`${me.name.split(' ')[0]} gana el Gran Premio`} /></div>
}
