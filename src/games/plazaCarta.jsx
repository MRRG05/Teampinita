import { useEffect, useRef } from 'react'
import { rr, drawBecario } from './plazaArt'
import { sfx, synth } from './sfx'
import { musica } from './musica'

// Prólogo de «Persigue la plaza»: el jefe supremo, PDR Sánchez (personaje de broma, sin cara: solo silueta y su logo de un perro),
// le firma una carta al malo: que nadie del Team Piñita se saque la plaza. El nombre del malo sale tachado porque no se descubre hasta el 6-ene.
// Se pasa tocando; el botón lo salta entero.
const TAU = Math.PI * 2
const C = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill() }
const R = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h) }
const T = (g, s, x, y, f, c, al = 'center') => { g.font = f; g.fillStyle = c; g.textAlign = al; g.textBaseline = 'middle'; g.fillText(s, x, y) }

// Logo: cabeza de perro de perfil, en un círculo
export function logoPerro(g, x, y, r, { fondo = '#6d1220', tinta = '#e8c15a', aro = tinta } = {}) {
  g.save(); g.translate(x, y); g.scale(r / 50, r / 50)
  if (fondo) C(g, 0, 0, 50, fondo)
  g.strokeStyle = aro; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 45, 0, TAU); g.stroke(); g.lineWidth = 1.2; g.beginPath(); g.arc(0, 0, 40, 0, TAU); g.stroke()
  g.fillStyle = tinta; g.beginPath() // hocico a la izquierda, oreja tiesa y cuello
  g.moveTo(-33, 4); g.quadraticCurveTo(-35, -4, -27, -6); g.lineTo(-13, -11); g.quadraticCurveTo(-8, -21, 1, -22); g.lineTo(6, -35); g.quadraticCurveTo(17, -28, 17, -14); g.quadraticCurveTo(27, 2, 25, 30); g.quadraticCurveTo(10, 40, -8, 33); g.quadraticCurveTo(-4, 22, -9, 15); g.lineTo(-25, 14); g.quadraticCurveTo(-32, 12, -33, 4); g.fill()
  g.fillStyle = fondo || '#fff'; g.beginPath(); g.moveTo(9, -20); g.quadraticCurveTo(24, -10, 17, 8); g.quadraticCurveTo(8, 2, 9, -20); g.fill() // oreja caída
  C(g, -5, -9, 2.4, fondo || '#fff'); C(g, -31, -2, 3.2, fondo || '#fff'); g.strokeStyle = fondo || '#fff'; g.lineWidth = 2; g.beginPath(); g.moveTo(-28, 8); g.quadraticCurveTo(-18, 9, -13, 5); g.stroke()
  g.lineWidth = 4; g.beginPath(); g.moveTo(-8, 24); g.quadraticCurveTo(8, 30, 25, 19); g.stroke(); C(g, 5, 30, 3.6, tinta); g.restore()
}
const huella = (g, x, y, s, c) => { g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = c; g.beginPath(); g.ellipse(0, 5, 9, 7.5, 0, 0, TAU); g.fill(); for (const [u, v] of [[-10, -4], [-4, -10], [4, -10], [10, -4]]) { g.beginPath(); g.ellipse(u, v, 3.4, 4.6, u * 0.04, 0, TAU); g.fill() } g.restore() }

const LINEAS = [ // lo que dice, por escenas: [segundo, quién, texto]
  [0.5, '', 'Muy por encima de «???», en un despacho sin nombre…'],
  [3.2, 'PDR SÁNCHEZ', 'Me dicen que en Team Piñita hay dos opositando.'],
  [6.2, 'PDR SÁNCHEZ', 'Eso no puede ser. Tráiganme papel… y mi sello.'],
]
const ESC = [9, 22.5, 28] // final de cada escena
const CARTA = ['Bajo NINGÚN concepto puede nadie', 'del Team Piñita sacarse la plaza.', 'NINGUNO. Ni una. Ni media.', '', 'Haga usted lo que haga falta:', 'sellos, chuletas, becarios… TODO.', '', 'Si alguno aprueba, le quito', 'los regalos y el sillón.']

export default function PlazaCarta({ onEnd }) {
  const ref = useRef(null), t0 = useRef(0), fin = useRef(false)
  const acaba = () => { if (!fin.current) { fin.current = true; onEnd() } }
  useEffect(() => {
    const cv = ref.current, g = cv.getContext('2d', { alpha: false }); let raf, W, H, dpr, sala = null
    const fit = () => { dpr = Math.min(2, window.devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; sala = null }
    fit(); window.addEventListener('resize', fit); musica.play('misterio', 1.3); t0.current = performance.now()
    const son = new Set(), una = (k, fn) => { if (!son.has(k)) { son.add(k); fn() } }
    const caja = (quien, txt, a) => { // diálogo abajo, como en los vídeos
      const w = Math.min(W - 24, 440), x = (W - w) / 2, y = H - 128; g.globalAlpha = Math.min(1, a * 4)
      g.fillStyle = 'rgba(8,6,16,.88)'; rr(g, x, y, w, 84, 14); g.fill(); g.strokeStyle = '#e8c15a'; g.lineWidth = 2; g.stroke()
      if (quien) { if (quien === 'PDR SÁNCHEZ') logoPerro(g, x + 26, y + 2, 17); T(g, quien, x + (quien === 'PDR SÁNCHEZ' ? 50 : 16), y + 16, '900 13px system-ui', quien === 'PDR SÁNCHEZ' ? '#e8c15a' : '#7dffb0', 'left') }
      g.font = '700 16px system-ui'; const pal = txt.slice(0, Math.floor(a * 42)).split(' '), l = ['']; for (const p of pal) { if (g.measureText(l.at(-1) + p).width > w - 34) l.push(''); l[l.length - 1] += p + ' ' }
      l.forEach((q, i) => T(g, q, x + 16, y + (quien ? 40 : 30) + i * 21, '700 16px system-ui', '#fff', 'left')); g.globalAlpha = 1
    }
    const pintaSala = () => { // despacho: una sola vez en su canvas
      const c = document.createElement('canvas'); c.width = W * dpr; c.height = H * dpr; const k = c.getContext('2d'); k.scale(dpr, dpr)
      const q = k.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#1b0d16'); q.addColorStop(0.6, '#3a1420'); q.addColorStop(1, '#12070d'); k.fillStyle = q; k.fillRect(0, 0, W, H)
      for (let x = 0; x < W; x += 46) R(k, x, 0, 2, H * 0.74, 'rgba(255,200,120,.06)')
      const cx = W / 2, cy = H * 0.3, r = Math.min(W * 0.34, H * 0.2), h = k.createRadialGradient(cx, cy, r * 0.4, cx, cy, r * 2.3); h.addColorStop(0, 'rgba(255,190,90,.5)'); h.addColorStop(1, 'rgba(255,190,90,0)'); k.fillStyle = h; k.fillRect(0, 0, W, H)
      logoPerro(k, cx, cy, r)
      for (const s of [-1, 1]) { const x = cx + s * W * 0.42; k.fillStyle = '#5c0f1c'; k.beginPath(); k.moveTo(x - 34, 0); k.lineTo(x + 34, 0); k.quadraticCurveTo(x + 22, H * 0.4, x + 34, H * 0.74); k.lineTo(x - 34, H * 0.74); k.quadraticCurveTo(x - 22, H * 0.4, x - 34, 0); k.fill(); for (const u of [-18, 0, 18]) R(k, x + u, 0, 3, H * 0.74, 'rgba(0,0,0,.25)') }
      R(k, 0, H * 0.74, W, H * 0.26, '#1a0a10')
      return c
    }
    function despacho(t) {
      sala ||= pintaSala(); const z = 1 + t * 0.012, cx = W / 2, my = H * 0.7, s = Math.min(1.25, W / 330)
      g.save(); g.translate(cx, H * 0.4); g.scale(z, z); g.translate(-cx, -H * 0.4); g.drawImage(sala, 0, 0, W, H)
      // sillón y silueta a contraluz: ni ojos ni cara
      g.save(); g.translate(cx, my); g.scale(s, s); const b = Math.sin(t * 1.6) * 1.5
      g.fillStyle = '#0c0509'; rr(g, -62, -138, 124, 150, 26); g.fill(); g.strokeStyle = '#e8a04a'; g.lineWidth = 2; g.stroke()
      g.fillStyle = '#050206'; g.beginPath(); g.moveTo(-58, 12); g.quadraticCurveTo(-56, -50 + b, -20, -58 + b); g.lineTo(20, -58 + b); g.quadraticCurveTo(56, -50 + b, 58, 12); g.fill()
      g.beginPath(); g.ellipse(0, -84 + b, 23, 29, 0, 0, TAU); g.fill(); g.strokeStyle = 'rgba(255,190,100,.55)'; g.lineWidth = 1.6; g.beginPath(); g.ellipse(0, -84 + b, 23, 29, 0, Math.PI * 1.1, Math.PI * 1.9); g.stroke()
      R(g, -3, -50 + b, 6, 40, '#6d1220') // la corbata, lo único que se ve
      g.restore()
      // mesa, flexo, papel y pluma
      R(g, 0, my, W, 14, '#7a4a2a'); R(g, 0, my + 12, W, H, '#3a1f14'); R(g, 0, my, W, 3, '#c98a4e')
      R(g, cx - W * 0.36, my - 40, 3, 40, '#c9952e'); g.fillStyle = '#1f6b3a'; g.beginPath(); g.moveTo(cx - W * 0.36 - 22, my - 36); g.lineTo(cx - W * 0.36 + 24, my - 36); g.lineTo(cx - W * 0.36 + 14, my - 54); g.lineTo(cx - W * 0.36 - 12, my - 54); g.fill()
      g.fillStyle = 'rgba(255,230,150,.14)'; g.beginPath(); g.moveTo(cx - W * 0.36 - 20, my - 36); g.lineTo(cx - W * 0.36 + 22, my - 36); g.lineTo(cx - W * 0.36 + 80, my); g.lineTo(cx - W * 0.36 - 70, my); g.fill()
      g.fillStyle = '#6d1220'; rr(g, cx + W * 0.17, my + 22, 128, 26, 4); g.fill(); g.restore()
      g.fillStyle = '#e8c15a'; const pw = Math.min(210, W * 0.56); rr(g, cx - pw / 2, my + 26, pw, 32, 5); g.fill(); T(g, 'PDR SÁNCHEZ', cx, my + 38, '900 14px system-ui', '#3a0d1a'); T(g, 'JEFE SUPREMO', cx, my + 51, '800 8px system-ui', '#6d1220')
      const l = LINEAS.filter((q) => t >= q[0]).pop(); if (l) { una('v' + l[0], () => l[1] && synth.tone(95, 0.35, 'sawtooth', 0.05, 70)); caja(l[1], l[2], t - l[0]) }
    }
    function carta(t) {
      R(g, 0, 0, W, H, '#1a0a10'); const w = Math.min(W - 34, 400), k = w / 356, h = 470 * k, e = Math.min(1, t / 0.5), x = (W - w) / 2, y = Math.max(16, (H - h) / 2 - 24) + (1 - e) ** 2 * H
      g.save(); g.translate(x + w / 2, y + h / 2); g.rotate(-0.025 + (1 - e) * 0.3); g.scale(k, k); g.translate(-178, -235)
      R(g, 6, 8, 356, 470, 'rgba(0,0,0,.45)'); R(g, 0, 0, 356, 470, '#fbf3dc'); g.strokeStyle = '#6d1220'; g.lineWidth = 2; g.strokeRect(9, 9, 338, 452); R(g, 0, 156, 356, 1.5, 'rgba(120,90,50,.18)'); R(g, 0, 312, 356, 1.5, 'rgba(120,90,50,.18)')
      g.globalAlpha = 0.08; logoPerro(g, 178, 262, 122, { fondo: null, tinta: '#6d1220' }); g.globalAlpha = 1
      logoPerro(g, 50, 50, 28); T(g, 'DESPACHO DEL JEFE SUPREMO', 90, 42, '900 14px Georgia, serif', '#6d1220', 'left'); T(g, 'Muy confidencial · Leer y comerse', 90, 60, 'italic 12px Georgia, serif', '#8a6a4a', 'left'); R(g, 24, 86, 308, 1.5, '#6d1220')
      T(g, 'Estimado', 28, 112, '16px Georgia, serif', '#2a1a10', 'left'); R(g, 98, 102, 104, 19, '#140a08'); R(g, 94, 106, 112, 10, '#140a08'); T(g, '(alias «???»):', 212, 112, '16px Georgia, serif', '#2a1a10', 'left') // nombre tachado: no se descubre todavía
      let n = Math.floor(Math.max(0, t - 0.8) * 34), yy = 146
      for (const q of CARTA) { if (n <= 0) break; const f = q.startsWith('NINGUNO') ? '900 17px Georgia, serif' : '16px Georgia, serif'; T(g, q.slice(0, n), 28, yy, f, q.startsWith('NINGUNO') ? '#c81d2e' : '#2a1a10', 'left'); n -= q.length; yy += q ? 23 : 11 }
      if (t > 0.8 && t < 7.3) una('p' + Math.floor(t * 7), () => synth.tone(1400 + Math.random() * 500, 0.02, 'square', 0.012))
      const f = Math.max(0, Math.min(1, (t - 7.6) / 1.3)) // la firma se dibuja a mano
      if (f > 0) {
        T(g, 'Firmado:', 28, 372, 'italic 14px Georgia, serif', '#6a5040', 'left'); g.save(); g.beginPath(); g.rect(24, 376, 236 * f, 70); g.clip()
        g.translate(34, 412); g.rotate(-0.06); g.font = 'italic 700 31px "Snell Roundhand", "Segoe Script", "Dancing Script", Georgia, cursive'; g.fillStyle = '#14308a'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('PDR Sánchez', 0, 0); g.strokeStyle = '#14308a'; g.lineWidth = 2.4; g.lineCap = 'round'; g.beginPath(); g.moveTo(-4, 22); g.bezierCurveTo(70, 8, 130, 34, 214, 12); g.bezierCurveTo(170, 24, 120, 26, 90, 32); g.stroke(); g.restore()
        una('firma', () => synth.noise(0.9, 0.05, 5000, 2500))
      }
      const s = t - 9.6; if (s > 0) { una('sello', () => { sfx.boom(); musica.play('destino', 1.2) }); const q = s < 0.16 ? 3 - s * 12.5 : 1; g.save(); g.globalAlpha = Math.min(0.92, s * 8); g.translate(290, 402); g.rotate(0.22); g.scale(q, q); g.strokeStyle = '#c81d2e'; g.lineWidth = 3.5; g.beginPath(); g.arc(0, 0, 38, 0, TAU); g.stroke(); huella(g, 0, -3, 1.5, '#c81d2e'); T(g, 'ORDENADO', 0, 24, '900 9px system-ui', '#c81d2e'); g.restore() }
      g.restore()
    }
    function becario(t) {
      const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#0c1236'); q.addColorStop(1, '#2a2f68'); g.fillStyle = q; g.fillRect(0, 0, W, H); R(g, 0, H * 0.68, W, H, '#e9f0ff')
      const s = Math.min(3, H / 230), bx = W * 0.5, by = H * 0.71; g.save(); g.translate(bx, by); g.scale(s, s); drawBecario(g, 0, 0, t, { face: -1, mood: t > 2.4 ? 'cry' : 'smug' })
      g.save(); g.translate(24, -40 + Math.sin(t * 3)); g.rotate(0.1); R(g, -11, -15, 22, 29, '#fbf3dc'); logoPerro(g, 0, -7, 5); for (let k = 0; k < 4; k++) R(g, -7, 1 + k * 3, 14 - (k % 2) * 4, 1, '#8a6a4a'); g.restore(); g.restore()
      if (t < 2.4) caja('EL BECARIO', 'Jefe… ha llegado carta. Que no apruebe nadie.', t); else { una('y', () => sfx.flip()); caja('EL BECARIO', '¿Y yo? Es que yo también me presento…', t - 2.4) }
    }
    const loop = () => {
      const t = (performance.now() - t0.current) / 1000; g.setTransform(dpr, 0, 0, dpr, 0, 0)
      if (t >= ESC[2]) { acaba(); return }
      if (t < ESC[0]) despacho(t); else if (t < ESC[1]) carta(t - ESC[0]); else becario(t - ESC[1])
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', fit) }
  }, [])
  // tocar: pasa a la escena siguiente (en la carta, primero la termina de escribir)
  const pasa = () => {
    const t = (performance.now() - t0.current) / 1000, ir = (s) => { t0.current = performance.now() - s * 1000 }
    if (t < 0.6) return
    if (t < ESC[0]) ir(ESC[0]); else if (t < ESC[0] + 9.6) ir(ESC[0] + 9.6); else if (t < ESC[1]) ir(ESC[1]); else acaba()
  }
  return (
    <div className="pz-wrap pz-carta" onPointerDown={pasa}>
      <canvas ref={ref} className="pz-canvas" />
      <button className="pz-saltar" onPointerDown={(e) => e.stopPropagation()} onClick={acaba}>Saltar ▸▸</button>
      <span className="pz-toca">Toca para seguir</span>
    </div>
  )
}
