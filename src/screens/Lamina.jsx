import { useEffect, useRef } from 'react'
import { Avatar } from '../caras'
import { lookDe } from '../looks'
import { sfx, synth } from '../games/sfx'
import { PINITA, monedaSrc } from '../tiendaArt'

// La moneda con la que rasca cada uno (tienda, sección Monedas); sin comprar nada, la piñita de siempre
export const monedaDe = (name) => lookDe(name)?.moneda
export const Moneda = ({ k, name, emoji }) => <span className="mo"><img src={k ? monedaSrc(k) : PINITA} alt="" draggable={false} />{k === 'moneda-careto' && <Avatar name={name} emoji={emoji} size={100} mood="happy" look={{}} />}</span>
// De qué color son las virutas de cada una, además de las de la bola
const VIRUTA = { 'moneda-choco': '#6b3a1c', 'moneda-jengibre': '#c98046', 'moneda-jamon': '#e2566a', 'moneda-copo': '#dff4ff', 'moneda-pirata': '#2b2630', 'moneda-diamante': '#8fe9ff' }
const BOLAS = [['#fff0a8', '#eeb02a', '#96600a'], ['#ff9aa6', '#d9213b', '#7a0d20'], ['#a5ecc0', '#1f9a55', '#0c4d28']]
const G = 7 // cada bola se mide con una cuadrícula de 7 x 7

// Casillas tapadas con bolas de Navidad que se rascan con el dedo. Los hijos son las casillas (con clase rc-c); avisa con onAbre(i) cuando una queda destapada.
export default function Lamina({ children, fin = false, moneda, me, onAbre, onToca }) {
  const cv = useRef(null), pv = useRef(null), mo = useRef(null), R = useRef(null)
  useEffect(() => {
    const c = cv.current, k = Math.min(2, devicePixelRatio || 1), w = c.clientWidth, h = c.clientHeight, g = c.getContext('2d'), p = pv.current
    for (const x of [c, p]) { x.width = w * k; x.height = h * k } p.getContext('2d').scale(k, k); g.scale(k, k)
    const celdas = [...c.parentNode.querySelectorAll('.rc-c')].map((e, i) => {
      const x = e.offsetLeft + e.offsetWidth / 2, y = e.offsetTop + e.offsetHeight / 2, r = Math.min(e.offsetWidth, e.offsetHeight) / 2 + 1, T = BOLAS[(i + (i > 2)) % 3], hechas = new Set(), todas = []
      for (let a = 0; a < G * G; a++) { const u = ((a % G) + 0.5) / G * 2 - 1, v = (Math.floor(a / G) + 0.5) / G * 2 - 1; if (u * u + v * v < 0.85) todas.push([a, x + u * r, y + v * r]) }
      bola(g, x, y, r, T, i)
      return { x, y, r, T, hechas, todas, abierta: false }
    })
    R.current = { celdas, last: null, vir: [], raf: 0, w, h, son: 0 }
    return () => cancelAnimationFrame(R.current.raf)
  }, [])

  function virutas(x, y, T, n) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const S = R.current, col = [T[0], T[1], VIRUTA[moneda] || T[1]]
    for (let i = 0; i < n; i++) S.vir.push({ x, y, u: (Math.random() - 0.5) * 3.4, v: -Math.random() * 2.6, a: Math.random() * 6, s: 2 + Math.random() * 4, c: col[Math.floor(Math.random() * 3)], t: 0 })
    if (S.vir.length > 140) S.vir.splice(0, S.vir.length - 140)
    if (S.raf) return
    const g = pv.current.getContext('2d')
    const paso = () => {
      g.clearRect(0, 0, S.w, S.h); S.vir = S.vir.filter((q) => ++q.t < 42)
      for (const q of S.vir) { q.x += q.u; q.y += q.v; q.v += 0.24; q.a += 0.2; g.save(); g.globalAlpha = 1 - q.t / 42; g.translate(q.x, q.y); g.rotate(q.a); g.fillStyle = q.c; g.fillRect(-q.s / 2, -q.s / 4, q.s, q.s / 2); g.restore() }
      S.raf = S.vir.length ? requestAnimationFrame(paso) : 0
    }
    S.raf = requestAnimationFrame(paso)
  }
  function rasca(e) {
    const S = R.current
    if (fin || !S || (e.type === 'pointermove' && !S.last)) return
    const c = cv.current, b = c.getBoundingClientRect(), g = c.getContext('2d'), x = ((e.clientX - b.left) * S.w) / b.width, y = ((e.clientY - b.top) * S.h) / b.height, p = S.last || [x, y], R0 = S.celdas[0].r, L = R0 * 0.62
    if (e.type === 'pointerdown') { c.setPointerCapture?.(e.pointerId); onToca?.() }
    mo.current.classList.add('ya'); mo.current.style.transform = `translate(${x}px, ${y}px) rotate(${(x - y) * 1.5}deg)`
    // el borde de lo rascado, irregular: un trazo gordo y dos finos que se salen
    g.globalCompositeOperation = 'destination-out'; g.lineCap = 'round'
    for (const [d, l] of [[0, L], [(Math.random() - 0.5) * L * 1.1, L * 0.3], [(Math.random() - 0.5) * L * 1.1, L * 0.22]]) { g.lineWidth = l; g.beginPath(); g.moveTo(p[0] + d, p[1] - d); g.lineTo(x + d + 0.1, y - d); g.stroke() }
    S.last = [x, y]
    const n = Math.max(1, Math.ceil(Math.hypot(x - p[0], y - p[1]) / 8))
    S.celdas.forEach((q, i) => {
      if (q.abierta) return
      const antes = q.hechas.size
      for (let j = 0; j <= n; j++) { const u = p[0] + ((x - p[0]) * j) / n, v = p[1] + ((y - p[1]) * j) / n; if (Math.hypot(u - q.x, v - q.y) < q.r + L / 2) for (const [a, m, o] of q.todas) if (Math.hypot(u - m, v - o) < L * 0.52) q.hechas.add(a) }
      if (q.hechas.size === antes) return
      virutas(x, y, q.T, 3)
      if (performance.now() - S.son > 70) { S.son = performance.now(); synth.noise(0.07, 0.09, 5200, 2400) }
      if (q.hechas.size < q.todas.length * 0.62) return
      q.abierta = true; g.beginPath(); g.arc(q.x, q.y, q.r + 3, 0, 7); g.fill(); virutas(q.x, q.y, q.T, 16); sfx.flip(); onAbre?.(i)
    })
  }
  const suelta = () => { if (R.current) R.current.last = null }
  return (
    <div className={`rc-zona ${fin ? 'fin' : ''}`}>
      {children}
      <canvas ref={cv} className="rc-lam" onPointerDown={rasca} onPointerMove={rasca} onPointerUp={suelta} onPointerCancel={suelta} />
      <canvas ref={pv} className="rc-vir" />
      <div ref={mo} className="rc-mano" aria-hidden="true"><Moneda k={moneda} name={me.name} emoji={me.emoji} /></div>
    </div>
  )
}

// Una bola metálica con su brillo, purpurina y un copo grabado
function bola(g, x, y, r, [a, b, c], n) {
  g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip()
  const f = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.08, x, y, r * 1.08); f.addColorStop(0, a); f.addColorStop(0.5, b); f.addColorStop(1, c); g.fillStyle = f; g.fillRect(x - r, y - r, 2 * r, 2 * r)
  for (let i = 0; i < 46; i++) { const t = i * 2.4 + n, d = r * Math.sqrt((i + 0.5) / 46); g.fillStyle = i % 3 ? 'rgba(255,255,255,.22)' : 'rgba(60,20,0,.16)'; g.fillRect(x + d * Math.cos(t), y + d * Math.sin(t), 1.6, 1.6) }
  g.lineCap = 'round'
  for (const [col, o] of [['rgba(50,10,0,.3)', 1.4], ['rgba(255,255,255,.82)', 0]]) {
    g.strokeStyle = col; g.lineWidth = r * 0.075; g.beginPath()
    for (let i = 0; i < 6; i++) { const t = (i * Math.PI) / 3 + n * 0.26, u = Math.cos(t), v = Math.sin(t), P = (d, s) => [x + o + r * (d * u - s * v), y + o + r * (d * v + s * u)]; g.moveTo(x + o, y + o); g.lineTo(...P(0.56, 0)); g.moveTo(...P(0.5, 0.15)); g.lineTo(...P(0.34, 0)); g.lineTo(...P(0.5, -0.15)) }
    g.stroke()
  }
  g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.ellipse(x - r * 0.46, y - r * 0.56, r * 0.24, r * 0.11, -0.7, 0, 7); g.fill()
  g.strokeStyle = c; g.lineWidth = 3; g.beginPath(); g.arc(x, y, r - 1.2, 0, 7); g.stroke(); g.restore()
}
