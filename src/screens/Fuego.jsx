import { useEffect, useRef } from 'react'
import { RUEDA, colorDe } from '../casino'
import { PINITA } from '../tiendaArt'

export const quieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches
// Llamas y brasas en un lienzo pequeño que se estira: sale barato y difuminado, que es lo que queremos.
// nivel 0-4: cuánto arde. fuerza: ref que lo aviva mientras gira. aro: la rueda también echa fuego.
let motas = null
const mota = (r, g, b) => { const c = document.createElement('canvas'); c.width = c.height = 48; const x = c.getContext('2d'), k = x.createRadialGradient(24, 24, 0, 24, 24, 24); k.addColorStop(0, `rgba(${r},${g},${b},1)`); k.addColorStop(0.45, `rgba(${r},${g},${b},.42)`); k.addColorStop(1, `rgba(${r},${g},${b},0)`); x.fillStyle = k; x.fillRect(0, 0, 48, 48); return c }
export function Fuego({ nivel, fuerza, aro, className = '' }) {
  const ref = useRef(null), nv = useRef(nivel)
  nv.current = nivel
  useEffect(() => {
    const cv = ref.current, x = cv.getContext('2d'); if (!x || quieto()) return
    motas ||= [mota(255, 176, 56), mota(255, 92, 14), mota(196, 26, 8), mota(255, 240, 190)]
    const E = 0.4, P = []; let W = 0, H = 0, R = null, id, antes = 0, lento = 0, mitad = 1
    const mide = () => {
      const r = cv.getBoundingClientRect(); if (!r.width) return
      W = cv.width = Math.round(r.width * E); H = cv.height = Math.round(r.height * E)
      const a = aro?.current?.getBoundingClientRect(); R = a && { x: (a.left - r.left + a.width / 2) * E, y: (a.top - r.top + a.height / 2) * E, r: (a.width / 2) * E }
    }
    mide(); const ro = new ResizeObserver(mide); ro.observe(cv)
    let fuera = false; const io = window.IntersectionObserver && new IntersectionObserver((es) => { fuera = !es.at(-1).isIntersecting }); io?.observe(cv) // sin nadie mirando no se pinta
    const nace = (px, py, t, v = 1) => P.push({ x: px, y: py, vx: (Math.random() - 0.5) * 9 * E, vy: -(38 + Math.random() * 62) * E * v, r: t * (0.5 + Math.random() * 0.75) * E, l: 1, d: 1 + Math.random() * 1.5, f: Math.random() * 6 })
    const chispa = () => P.push({ s: 1, x: Math.random() * W, y: H * (0.6 + Math.random() * 0.4), vx: (Math.random() - 0.5) * 34 * E, vy: -(70 + Math.random() * 120) * E, r: (1.3 + Math.random() * 1.7) * E, l: 1, d: 0.35 + Math.random() * 0.4, f: Math.random() * 6 })
    const pinta = (now) => {
      id = requestAnimationFrame(pinta)
      if (fuera || now - antes < 30) return // 30 fotogramas por segundo: borroso como es, no se nota, y gasta la mitad
      if (!W) return mide()
      const dt = Math.min(0.05, (now - antes) / 1000 || 0.016); antes = now
      lento = lento * 0.95 + (dt > 0.045 ? 0.05 : 0); if (lento > 0.6) { mitad = Math.max(0.35, mitad * 0.7); lento = 0 } // móvil justo: menos llamas
      const f = fuerza?.current ?? 1, n = nv.current, calor = [0.3, 0.75, 1, 1.25, 1.55][n] * f * mitad
      const alto = Math.min(1.5, H / (150 * E)), t = (17 + 5 * n) * Math.min(1.3, 0.5 + alto * 0.55)
      for (let k = Math.min(1.7, calor) * dt * W * 0.62; k > Math.random(); k--) { const px = Math.random() * W; nace(px, H + t * 0.5 * E, t, (0.5 + alto * 0.95) * (0.55 + 0.75 * Math.abs(Math.sin(px / W * 9 + now / 900)))) }
      if (R) for (let k = calor * dt * 130; k > Math.random(); k--) { const a = Math.random() * Math.PI * 2; nace(R.x + Math.cos(a) * R.r * 0.97, R.y + Math.sin(a) * R.r * 0.97, 14 + 4 * n, 0.95) }
      for (let k = calor * dt * 9; k > Math.random(); k--) chispa()
      x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, W, H); x.globalCompositeOperation = 'lighter'
      for (let i = P.length - 1; i >= 0; i--) {
        const p = P[i]; p.l -= p.d * dt; if (p.l <= 0) { P[i] = P[P.length - 1]; P.pop(); continue }
        p.x += (p.vx + Math.sin(now / 170 + p.f) * 13 * E) * dt; p.y += p.vy * dt
        const r = p.s ? p.r : p.r * (0.35 + p.l * 0.75), g = p.s ? 3 : p.l > 0.8 ? 0 : p.l > 0.45 ? 1 : 2
        x.globalAlpha = p.s ? p.l : Math.min(0.42, p.l * 0.6); x.drawImage(motas[g], p.x - r * 0.8, p.y - r * 1.5, r * 1.6, r * 3)
      }
      x.globalAlpha = 1
    }
    id = requestAnimationFrame(pinta)
    return () => { cancelAnimationFrame(id); ro.disconnect(); io?.disconnect() }
  }, [])
  return <canvas ref={ref} className={`fuego ${className}`} aria-hidden="true" />
}

const STEP = 360 / 37, pt = (r, deg) => { const a = ((deg - 90) * Math.PI) / 180; return `${(100 + r * Math.cos(a)).toFixed(2)} ${(100 + r * Math.sin(a)).toFixed(2)}` }
// grietas de lava del cono: siempre las mismas, sin dibujos sueltos que se repitan
const GRIETAS = Array.from({ length: 12 }, (_, i) => { const a = i * 30 + ((i * 47) % 17), q = (r, d) => pt(r, a + d); return `M${q(17, 0)} L${q(22, ((i * 31) % 19) - 9)} L${q(28, ((i * 53) % 17) - 8)} L${q(33, ((i * 29) % 23) - 11)} L${q(40, ((i * 37) % 21) - 10)}${i % 2 ? `M${q(28, ((i * 53) % 17) - 8)} L${q(34, 13)} L${q(38, 9)}` : ''}` }).join('')
// La rueda de la Ruleta calentita: obsidiana, oro y lava. Mismos números, mismo orden y mismos colores que la de siempre
export const RuedaFuego = ({ nivel }) => (
  <svg viewBox="0 0 200 200" aria-hidden="true">
    <defs>
      <radialGradient id="rfR" gradientUnits="userSpaceOnUse" cx="100" cy="100" r="80"><stop offset=".5" stopColor="#7d0a10" /><stop offset=".8" stopColor="#d81f1c" /><stop offset="1" stopColor="#ff5a26" /></radialGradient>
      <radialGradient id="rfN" gradientUnits="userSpaceOnUse" cx="100" cy="100" r="80"><stop offset=".5" stopColor="#050304" /><stop offset=".82" stopColor="#1d1416" /><stop offset="1" stopColor="#3a2422" /></radialGradient>
      <radialGradient id="rfV" gradientUnits="userSpaceOnUse" cx="100" cy="100" r="80"><stop offset=".5" stopColor="#06522c" /><stop offset="1" stopColor="#2fe08a" /></radialGradient>
      <linearGradient id="rfO" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff1b0" /><stop offset=".3" stopColor="#f0b030" /><stop offset=".55" stopColor="#8a4a08" /><stop offset=".8" stopColor="#ffd766" /><stop offset="1" stopColor="#a8640e" /></linearGradient>
      <radialGradient id="rfC"><stop offset="0" stopColor="#4a1a10" /><stop offset=".7" stopColor="#1c0a0a" /><stop offset="1" stopColor="#0c0405" /></radialGradient>
      <filter id="rfB" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="1.7" /></filter>
    </defs>
    <circle cx="100" cy="100" r="99" fill="#150809" /><circle cx="100" cy="100" r="96.500" fill="none" stroke="url(#rfO)" strokeWidth="4.500" />
    <circle cx="100" cy="100" r="88" fill="none" stroke="#2a0f0c" strokeWidth="13" />
    {Array.from({ length: 24 }, (_, i) => <circle key={i} cx="100" cy="3.500" r={i % 2 ? 1.1 : 1.9} fill={i % 2 ? '#fff3c0' : '#ff2f1f'} stroke="#5a1c04" strokeWidth=".4" transform={`rotate(${i * 15} 100 100)`} />)}
    <g opacity={[0.45, 0.8, 0.9, 1, 1][nivel]}><circle cx="100" cy="100" r="82.500" fill="none" stroke="#ff6a14" strokeWidth="4" filter="url(#rfB)" /><circle cx="100" cy="100" r="82" fill="none" stroke="#ffd36a" strokeWidth="1.2" /></g>
    {RUEDA.map((n, i) => (
      <g key={n}>
        <path d={`M${pt(80, (i - 0.5) * STEP)} A80 80 0 0 1 ${pt(80, (i + 0.5) * STEP)} L${pt(42, (i + 0.5) * STEP)} A42 42 0 0 0 ${pt(42, (i - 0.5) * STEP)}Z`} fill={`url(#${{ rojo: 'rfR', negro: 'rfN', verde: 'rfV' }[colorDe(n)]})`} stroke="#ffb545" strokeWidth=".8" />
        <text transform={`rotate(${i * STEP} 100 100)`} x="100" y="30.500" textAnchor="middle" fontSize={n ? 10 : 9} fill="#fff6dc" fontFamily="Lilita,system-ui,sans-serif">{n || '🍍'}</text>
      </g>
    ))}
    <circle cx="100" cy="100" r="54" fill="none" stroke="rgba(0,0,0,.35)" strokeWidth="1" />
    <circle cx="100" cy="100" r="42" fill="url(#rfC)" stroke="url(#rfO)" strokeWidth="2.200" />
    <g opacity={[0.4, 0.8, 0.95, 1, 1][nivel]} fill="none" strokeLinejoin="round" strokeLinecap="round"><path d={GRIETAS} stroke="#ff5a10" strokeWidth="3" filter="url(#rfB)" /><path d={GRIETAS} stroke="#ffc04a" strokeWidth=".9" /></g>
    {[0, 1, 2, 3].map((i) => <g key={i} transform={`rotate(${i * 90 + 45} 100 100)`}><path d="M96.500 88 L98 66 L102 66 L103.500 88Z" fill="url(#rfO)" stroke="#4a2204" strokeWidth=".5" /><path d="M100 57c1.500 3.500 4.500 4.500 4.500 8a4.500 4.500 0 0 1-9 0c0-2 1-2.500 1.500-4 .7.900 1.200 1.200 1.700 1.200-.4-2 .3-3.700 1.300-5.200Z" fill="#ffcf4a" stroke="#c2410c" strokeWidth=".7" /></g>)}
    <circle cx="100" cy="100" r="16" fill="#ff7a1f" filter="url(#rfB)" opacity=".8" /><circle cx="100" cy="100" r="14.500" fill="#3a0f0a" stroke="url(#rfO)" strokeWidth="2.200" /><image href={PINITA} x="87.500" y="87.500" width="25" height="25" />
  </svg>
)
