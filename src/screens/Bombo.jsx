import { useEffect, useRef, useState } from 'react'
import { COLOR, decena } from '../bingo'
import { quieto } from './Fuego'

// El bombo. En 3D de verdad (bombo3d.js, que se carga aparte porque pesa) y, si el móvil no puede con ello, dibujado en 2D.
// fuera: las bolas que ya no están. sale: la que está saliendo, y hace: hace cuántos ms que empezó. ritmo: 0 parado, 1 normal, 2 a tope.
// TARDA: lo que tarda la bola en verse en grande, en ms. Deja en --hx y --hy del padre el sitio del mote, debajo de la bola.
export const TARDA = 1500
const sitio = (el, p) => { if (p) { el.parentElement?.style.setProperty('--hx', `${Math.round(p.x)}px`); el.parentElement?.style.setProperty('--hy', `${Math.round(p.y)}px`) } }

export default function Bombo(P) {
  const [plano, setPlano] = useState(false)
  return plano ? <Plano {...P} /> : <Tres {...P} falla={() => setPlano(true)} />
}

function Tres({ fuera = [], sale = null, hace = 1e6, ritmo = 1, solo = false, falla }) {
  const ref = useRef(null), S = useRef(null), D = useRef({})
  D.current = { fuera, sale, hace, ritmo }
  const pon = () => { const b = S.current, x = D.current; if (!b) return; b.fuera(new Set([...x.fuera, ...(x.sale ? [x.sale] : [])])); b.saca(x.sale, quieto() ? 1e6 : x.hace, TARDA); if (quieto()) b.pinta() }
  useEffect(() => {
    const caja = ref.current; let vivo = true, id = 0, b = null, ro = null
    Promise.all([import('../bombo3d'), document.fonts?.load('40px Lilita').catch(() => {})]).then(([m]) => {
      if (!vivo) return
      const cv = document.createElement('canvas'); caja.append(cv); cv.addEventListener('webglcontextlost', () => vivo && falla()); b = m.creaBombo(cv, { solo }); S.current = b
      let dpr = Math.min(2, devicePixelRatio || 1), antes = 0, media = 16, cuenta = 0, mitad = false, turno = false
      const mide = () => { const r = caja.getBoundingClientRect(); sitio(caja, b.mide(r.width, r.height, dpr)) }
      mide(); ro = new ResizeObserver(mide); ro.observe(caja)
      for (let i = 0; i < 40; i++) b.paso(0.03, TARDA) // que no se vean caer al abrir
      pon()
      const vuelta = (now) => {
        id = requestAnimationFrame(vuelta)
        const dt = now - antes; if (mitad && (turno = !turno)) return
        antes = now; media += (Math.min(100, dt) - media) * 0.05
        // si el móvil no llega, primero menos nitidez y luego la mitad de fotogramas
        if (++cuenta > 50 && media > 27 && !mitad) { cuenta = 0; media = 16; if (dpr > 1.1) { dpr = Math.max(1, dpr * 0.7); mide() } else mitad = true }
        b.ritmo(D.current.ritmo)
        let f = Math.min(400, dt) / 1000; const total = f; while (f > 0) { const p = Math.min(0.03, f); b.paso(p, TARDA); f -= p } if (total && b.pintada()) b.pinta()
      }
      if (quieto()) { b.ritmo(0); const t = setInterval(() => b.pinta(), 300); b.pinta(); id = t } else id = requestAnimationFrame(vuelta)
    }).catch(() => vivo && falla())
    return () => { vivo = false; cancelAnimationFrame(id); clearInterval(id); ro?.disconnect(); S.current = null; b?.destruye(); caja.replaceChildren() }
  }, [solo])
  useEffect(pon, [fuera.length, sale])
  return <div ref={ref} className="bg-bombo" aria-hidden="true" />
}

// El de reserva, en 2D
const dibujos = new Map()
function dibujo(n, d) { // una bola con su número, ya pintada
  const k = `${n}-${d}`
  if (dibujos.has(k)) return dibujos.get(k)
  const c = document.createElement('canvas'); c.width = c.height = d
  const g = c.getContext('2d'), r = d / 2, [a, b, o] = COLOR[decena(n)], q = g.createRadialGradient(r * 0.7, r * 0.55, r * 0.05, r, r, r)
  q.addColorStop(0, a); q.addColorStop(0.45, b); q.addColorStop(1, o)
  g.fillStyle = q; g.beginPath(); g.arc(r, r, r - 0.5, 0, 7); g.fill()
  g.fillStyle = '#fffdf6'; g.beginPath(); g.arc(r, r, r * 0.6, 0, 7); g.fill()
  g.fillStyle = '#2a1520'; g.font = `400 ${r * 0.84}px Lilita, system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, r, r * 1.05)
  g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.ellipse(r * 0.68, r * 0.36, r * 0.26, r * 0.13, -0.6, 0, 7); g.fill()
  dibujos.set(k, c); return c
}

function Plano({ fuera = [], sale = null, hace = 1e6, ritmo = 1, solo = false }) {
  const ref = useRef(null), P = useRef(ritmo), S = useRef(null)
  P.current = ritmo
  useEffect(() => {
    const cv = ref.current, x = cv.getContext('2d'); if (!x) return
    let W = 0, H = 0, R = 0, cx = 0, cy = 0, rb = 0, dpr = 1, id = 0, antes = 0, giro = 0, vel = 0, lento = 0, saltar = false
    const B = Array.from({ length: 90 }, (_, i) => { const a = Math.random() * 6.28, h = Math.random() * 0.75; return { n: i + 1, x: Math.cos(a) * h, y: 0.75 - Math.random() * 0.9, z: Math.sin(a) * h * 0.6, vx: 0, vy: 0, vz: 0, r: Math.random() * 6.28 } })
    const T = 0.118 // radio de cada bola con el bombo de radio 1; la y crece hacia abajo
    let salida = null // { n, t, x, y } la que está bajando y luego se queda en grande
    S.current = (set, n, hace) => { B.forEach((b) => { b.no = set.has(b.n) }); if (salida?.n !== n) salida = n ? { n, t: performance.now() - hace, x: B[n - 1].x, y: B[n - 1].y } : null }
    const mide = () => {
      const r = cv.getBoundingClientRect(); if (!r.width) return
      dpr = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr)
      R = Math.min(H * 0.4, W * (solo ? 0.4 : 0.255)); cx = solo ? W / 2 : Math.max(R * 1.2 + 6, W * 0.3); cy = H * 0.455; rb = Math.max(8, Math.round(R * T * 2 * dpr)); sitio(cv, { x: W * 0.77, y: H * 0.42 + Math.min(W * 0.17, H * 0.25) + 6 })
    }
    mide(); const ro = new ResizeObserver(mide); ro.observe(cv)
    document.fonts?.ready.then(() => dibujos.clear())

    function mueve(dt) {
      const w = vel * 2.6, g = 5.2
      for (const b of B) {
        if (b.no) continue
        b.vy += g * dt
        // el aire del fondo y las palas de la jaula las levantan
        if (vel > 0.15 && b.y > 0.45 && Math.random() < dt * 5 * vel) { b.vy -= 2.1 + Math.random() * 2.4 * vel; b.vx += (Math.random() - 0.5) * 2.6; b.vz += (Math.random() - 0.5) * 2 }
        const f = 1 - 0.55 * dt; b.vx *= f; b.vy *= f; b.vz *= f
        b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt
        const d = Math.hypot(b.x, b.y, b.z), m = 0.97 - T
        if (d > m) {
          const nx = b.x / d, ny = b.y / d, nz = b.z / d, v = b.vx * nx + b.vy * ny + b.vz * nz
          b.x = nx * m; b.y = ny * m; b.z = nz * m
          if (v > 0) { b.vx -= 1.45 * v * nx; b.vy -= 1.45 * v * ny; b.vz -= 1.45 * v * nz }
          b.vy += (-b.z * w - b.vy) * 0.12; b.vz += (b.y * w - b.vz) * 0.12 // la pared arrastra
        }
        b.r += (b.vx * 1.6 + b.vz * 0.4) * dt * 2
      }
      for (let i = 0; i < 90; i++) {
        const a = B[i]; if (a.no) continue
        for (let j = i + 1; j < 90; j++) {
          const b = B[j]; if (b.no) continue
          const dx = b.x - a.x; if (dx > 2 * T || dx < -2 * T) continue
          const dy = b.y - a.y, dz = b.z - a.z, q = dx * dx + dy * dy + dz * dz
          if (q >= 4 * T * T || q < 1e-9) continue
          const d = Math.sqrt(q), nx = dx / d, ny = dy / d, nz = dz / d, s = (2 * T - d) * 0.48
          a.x -= nx * s; a.y -= ny * s; a.z -= nz * s; b.x += nx * s; b.y += ny * s; b.z += nz * s
          const v = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny + (b.vz - a.vz) * nz
          if (v < 0) { const k = v * 0.82; a.vx += k * nx; a.vy += k * ny; a.vz += k * nz; b.vx -= k * nx; b.vy -= k * ny; b.vz -= k * nz }
        }
      }
    }
    const oro = (x0, y0, x1, y1) => { const g = x.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, '#fff0b0'); g.addColorStop(0.35, '#eeb02c'); g.addColorStop(0.65, '#a5670c'); g.addColorStop(1, '#ffd766'); return g }
    function jaula(frente) { // meridianos que giran sobre el eje horizontal
      x.lineWidth = Math.max(1.3, R * 0.02)
      for (let i = 0; i < 12; i++) {
        const a = giro + (i * Math.PI) / 6, s = Math.sin(a), c = Math.cos(a)
        if (c > 0 !== frente) continue
        x.globalAlpha = frente ? 0.5 + 0.5 * c : 0.32; x.strokeStyle = frente ? '#ffd45a' : '#9a6a1c'
        x.beginPath(); x.ellipse(cx, cy, R, R * Math.abs(s), 0, s > 0 ? 0 : Math.PI, s > 0 ? Math.PI : 2 * Math.PI); x.stroke()
      }
      for (const u of [-0.62, 0, 0.62]) { // aros
        const h = Math.sqrt(1 - u * u) * R; x.globalAlpha = frente ? 0.9 : 0.35; x.lineWidth = Math.max(1.5, R * (u ? 0.022 : 0.04)); x.strokeStyle = frente ? '#f2b83a' : '#8a5c14'
        x.beginPath(); x.ellipse(cx + u * R, cy, h * 0.16, h, 0, frente ? Math.PI / 2 : -Math.PI / 2, frente ? (3 * Math.PI) / 2 : Math.PI / 2); x.stroke()
      }
      x.globalAlpha = 1
    }
    const boca = () => [cx, cy + R * 1.06], hueco = () => [solo ? cx : W * 0.6, cy + R * 1.13]
    function pinta() {
      x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, H)
      const luz = x.createRadialGradient(cx, cy, R * 0.2, cx, cy, R * 1.5); luz.addColorStop(0, 'rgba(255,214,110,.42)'); luz.addColorStop(1, 'rgba(255,190,70,0)'); x.fillStyle = luz; x.fillRect(0, 0, W, H)
      // patas y eje
      x.lineCap = 'round'; x.strokeStyle = oro(cx - R, cy, cx + R, H); x.lineWidth = Math.max(4, R * 0.07)
      const suelo = Math.min(H - 5, cy + R * 1.34)
      for (const k of [-1, 1]) { x.beginPath(); x.moveTo(cx + k * R * 1.07, cy); x.lineTo(cx + k * R * 0.84, suelo); x.stroke() }
      x.lineWidth = Math.max(5, R * 0.09); x.beginPath(); x.moveTo(cx - R * 1.05, suelo); x.lineTo(cx + R * 1.05, suelo); x.stroke()
      jaula(false)
      const v = B.filter((b) => !b.no).sort((a, b) => a.z - b.z)
      for (const b of v) {
        const k = 1 + b.z * 0.16, d = 2 * T * R * k, im = dibujo(b.n, rb)
        x.save(); x.translate(cx + b.x * R * (0.94 + b.z * 0.06), cy + b.y * R * (0.94 + b.z * 0.06)); x.rotate(Math.sin(b.r) * 1.1); x.globalAlpha = 1
        x.drawImage(im, -d / 2, -d / 2, d, d)
        if (b.z < 0.1) { x.globalAlpha = Math.min(0.5, (0.1 - b.z) * 0.55); x.fillStyle = '#2a0610'; x.beginPath(); x.arc(0, 0, d / 2, 0, 7); x.fill() }
        x.restore()
      }
      jaula(true)
      // brillo del cristal
      const br = x.createRadialGradient(cx - R * 0.4, cy - R * 0.5, 0, cx - R * 0.4, cy - R * 0.5, R * 0.75); br.addColorStop(0, 'rgba(255,255,255,.3)'); br.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = br; x.beginPath(); x.arc(cx, cy, R, 0, 7); x.fill()
      // ejes y manivela
      for (const k of [-1, 1]) { x.fillStyle = oro(cx, cy - 9, cx, cy + 9); x.beginPath(); x.arc(cx + k * R * 1.05, cy, R * 0.085, 0, 7); x.fill() }
      const mx = cx - R * 1.09, my = cy + Math.sin(giro) * R * 0.3; x.strokeStyle = '#ffd45a'; x.lineWidth = Math.max(3, R * 0.045); x.beginPath(); x.moveTo(mx, cy); x.lineTo(mx - R * 0.05, my); x.stroke(); x.fillStyle = '#d0203a'; x.beginPath(); x.arc(mx - R * 0.06, my, R * 0.07, 0, 7); x.fill()
      // boca y canal por el que rueda la bola
      const [bx, by] = boca(), [hx, hy] = hueco()
      if (!solo) { x.strokeStyle = oro(bx, by, hx, by); x.lineWidth = Math.max(3, R * 0.045); x.beginPath(); x.moveTo(bx - R * 0.2, by + R * 0.13); x.quadraticCurveTo(bx + R * 0.1, by + R * 0.26, hx, hy + R * 0.13); x.stroke() }
      x.fillStyle = oro(bx - R * 0.2, by, bx + R * 0.2, by); x.beginPath(); x.moveTo(bx - R * 0.24, by - R * 0.12); x.lineTo(bx + R * 0.24, by - R * 0.12); x.lineTo(bx + R * 0.15, by + R * 0.06); x.lineTo(bx - R * 0.15, by + R * 0.06); x.fill()
      if (salida) {
        const t = (performance.now() - salida.t) / TARDA
        if (t >= 1) { const d = Math.min(W * 0.34, H * 0.5) * (1 - Math.exp(-(t - 1) * 9)); x.save(); x.shadowColor = '#ffe27a'; x.shadowBlur = 26; x.drawImage(dibujo(salida.n, 380), W * 0.77 - d / 2, H * 0.42 - d / 2, d, d); x.restore() } else {
          let px, py, d = 2 * T * R, giraB = 0
          if (t < 0.42) { const e = (t / 0.42) ** 2; px = cx + salida.x * R * (1 - e); py = cy + (salida.y + (1.02 - salida.y) * e) * R }
          else { const e = (t - 0.42) / 0.58, q = e * e * (3 - 2 * e); px = bx + (hx - bx) * q; py = by + (hy - by) * q + Math.sin(q * Math.PI) * R * 0.1; d *= 1 + q * 0.55; giraB = q * 9 }
          x.save(); x.translate(px, py); x.rotate(giraB); x.shadowColor = '#ffe27a'; x.shadowBlur = 16; x.drawImage(dibujo(salida.n, rb * 2), -d / 2, -d / 2, d, d); x.restore()
        }
      }
    }
    function vuelta(now) {
      id = requestAnimationFrame(vuelta)
      if (!W) return mide()
      const dt = Math.min(0.033, (now - antes) / 1000 || 0.016); lento = lento * 0.95 + (now - antes > 34 ? 0.05 : 0); antes = now
      if (lento > 0.7 && !(salida && performance.now() - salida.t < TARDA)) { saltar = !saltar; if (saltar) return } // móvil justo: la mitad de fotogramas
      vel += ([0.05, 0.75, 1.7][P.current] - vel) * dt * 2.2; giro += vel * 2.6 * dt
      mueve(dt); pinta()
    }
    if (quieto()) { for (let i = 0; i < 90; i++) mueve(0.03); const t = setInterval(pinta, 250); pinta(); return () => { clearInterval(t); ro.disconnect() } }
    id = requestAnimationFrame(vuelta)
    return () => { cancelAnimationFrame(id); ro.disconnect() }
  }, [solo])
  useEffect(() => { S.current?.(new Set([...fuera, ...(sale ? [sale] : [])]), sale, quieto() ? 1e6 : hace) }, [fuera.length, sale])
  return <canvas ref={ref} className="bg-bombo" aria-hidden="true" />
}
