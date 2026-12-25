// Dibujos de las dos primeras partes de «Cosas de Mario»: el despacho a oscuras con el cuaderno, el Santuario,
// las candidatas y el Tinotaki. La tropa y el cuartel están en cuartelArt.js.
import { rr, circ, ell, poly, line } from './cuartelArt'
import { pinaSVG } from './jefeArt'
import { makeRng } from './rng'

const TAU = Math.PI * 2, INK = '#2a1a24'
const box = (g, x, y, w, h, r, c) => { g.fillStyle = c; rr(g, x, y, w, h, r); g.fill() }
const vert = (g, y0, y1, st) => { const l = g.createLinearGradient(0, y0, 0, y1); st.forEach(([o, c]) => l.addColorStop(o, c)); return l }
const word = (g, t, x, y, s, c, font = 'Lilita, system-ui') => { g.font = `900 ${s}px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = c; g.fillText(t, x, y) }

// ---------- parte 1: el despacho ----------
// m = { W, H, dy (borde de la mesa), K }
export function paintDespacho(g, m, rojo = false) {
  const { W, H, dy, K } = m, r = makeRng(9)
  g.fillStyle = vert(g, 0, dy, rojo ? [[0, '#3a0612'], [1, '#a3122c']] : [[0, '#0b0a1e'], [1, '#241a44']]); g.fillRect(0, 0, W, dy)
  g.fillStyle = rojo ? 'rgba(0,0,0,.2)' : 'rgba(255,255,255,.025)'; for (let x = 0; x < W; x += 40) g.fillRect(x, 0, 20, dy)
  // ventanal con la luna llena
  const wx = W * 0.5, wy = dy * 0.4, ww = Math.min(W * 0.78, 330 * K), wh = dy * 0.74; box(g, wx - ww / 2 - 7, wy - wh / 2 - 7, ww + 14, wh + 14, 5, rojo ? '#24040b' : '#15102c')
  g.save(); g.beginPath(); g.rect(wx - ww / 2, wy - wh / 2, ww, wh); g.clip(); g.fillStyle = vert(g, wy - wh / 2, wy + wh / 2, rojo ? [[0, '#6a0a1e'], [1, '#f0523a']] : [[0, '#131a4e'], [1, '#4a4fa0']]); g.fillRect(wx - ww / 2, wy - wh / 2, ww, wh)
  const lx = wx + ww * 0.29, ly = wy - wh * 0.2; for (const [q, a] of [[58, 0.1], [44, 0.16]]) { g.globalAlpha = a; circ(g, lx, ly, q * K, '#fff') } g.globalAlpha = 1; circ(g, lx, ly, 31 * K, rojo ? '#ffd2a8' : '#f4f1ff'); for (const [a, b, q] of [[-9, -6, 6], [8, 7, 8], [-4, 13, 4]]) circ(g, lx + a * K, ly + b * K, q * K, rojo ? '#f0a67a' : '#d3cfee')
  for (let i = 0; i < 40; i++) { g.globalAlpha = 0.3 + r.next() * 0.7; circ(g, wx - ww / 2 + r.next() * ww, wy - wh / 2 + r.next() * wh * 0.7, 0.6 + r.next(), '#fff') } g.globalAlpha = 1
  g.fillStyle = rojo ? '#2a0710' : '#171540'; const by = wy + wh / 2; let x = wx - ww / 2; while (x < wx + ww / 2) { const w = (16 + r.next() * 24) * K, h = (18 + r.next() * 42) * K; g.fillRect(x, by - h, w - 2, h); g.fillStyle = '#ffdf8a'; for (let i = 0; i < 4; i++) if (r.next() > 0.45) g.fillRect(x + 4 + (i % 2) * 8, by - h + 6 + Math.floor(i / 2) * 11, 4, 5); g.fillStyle = rojo ? '#2a0710' : '#171540'; x += w } g.restore()
  g.strokeStyle = rojo ? '#24040b' : '#15102c'; g.lineWidth = 6 * K; for (const k of [-0.17, 0.17]) { g.beginPath(); g.moveTo(wx + ww * k, wy - wh / 2); g.lineTo(wx + ww * k, wy + wh / 2); g.stroke() } g.beginPath(); g.moveTo(wx - ww / 2, wy + wh * 0.12); g.lineTo(wx + ww / 2, wy + wh * 0.12); g.stroke()
  for (const s of [-1, 1]) { g.fillStyle = rojo ? '#4a0714' : '#2c1a4e'; g.beginPath(); g.moveTo(wx + s * (ww / 2 + 30 * K), 0); g.lineTo(wx + s * ww * 0.4, 0); g.quadraticCurveTo(wx + s * ww * 0.47, dy * 0.5, wx + s * ww * 0.41, dy); g.lineTo(wx + s * (W / 2 + 40), dy); g.lineTo(wx + s * (W / 2 + 40), 0); g.fill(); g.strokeStyle = 'rgba(0,0,0,.28)'; g.lineWidth = 3; for (let i = 0; i < 3; i++) { const q = wx + s * (ww * 0.45 + i * 13 * K); g.beginPath(); g.moveTo(q, 0); g.quadraticCurveTo(q + s * 5, dy * 0.5, q - s * 2, dy); g.stroke() } }
  // sillón
  g.fillStyle = '#120a16'; rr(g, W / 2 - 60 * K, dy - 150 * K, 120 * K, 170 * K, 30 * K); g.fill(); g.strokeStyle = '#3a2440'; g.lineWidth = 3; g.stroke(); for (const [a, b] of [[-32, -122], [32, -122], [-38, -84], [38, -84]]) circ(g, W / 2 + a * K, dy + b * K, 3 * K, '#ffd23f')
}
export function paintMesa(g, m, rojo = false) { // la mesa va por delante de Mario
  const { W, H, dy, K } = m; g.fillStyle = vert(g, dy, H, rojo ? [[0, '#5e1420'], [0.2, '#3c0a16'], [1, '#160408']] : [[0, '#50301f'], [0.16, '#33203a'], [1, '#110d24']]); g.fillRect(0, dy, W, H - dy)
  g.fillStyle = 'rgba(255,220,150,.3)'; g.fillRect(0, dy, W, 2.5)
  const l = g.createRadialGradient(W / 2, dy + 14 * K, 10, W / 2, dy + 14 * K, W * 0.62); l.addColorStop(0, 'rgba(255,224,150,.5)'); l.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = l; g.fillRect(0, dy, W, H - dy)
  // cuaderno abierto
  g.save(); g.translate(W / 2, dy + 15 * K); g.scale(K, K); poly(g, [[-66, 14], [-54, -13], [54, -13], [66, 14]], '#17131f'); poly(g, [[-61, 11], [-51, -12], [0, -9], [0, 13]], '#fffaf0'); poly(g, [[61, 11], [51, -12], [0, -9], [0, 13]], '#efe6d4'); line(g, 0, -9, 0, 13, '#c9bda4', 1.6); g.globalAlpha = 0.5; for (let i = 0; i < 4; i++) { line(g, -47 - i * 2.4, -7 + i * 5, -7, -5 + i * 5, '#8a93b8', 1); line(g, 47 + i * 2.4, -7 + i * 5, 7, -5 + i * 5, '#8a93b8', 1) } g.globalAlpha = 1; g.restore()
  // plato de polvorones y flexo
  g.save(); g.translate(W * 0.17, dy + 15 * K); g.scale(K, K); ell(g, 0, 4, 28, 8, 'rgba(0,0,0,.35)'); ell(g, 0, 0, 27, 8, '#e7edf6'); ell(g, 0, -1, 20, 5, '#c5d0e2'); for (const [a, b, q] of [[-10, -6, -0.2], [9, -6, 0.2], [0, -13, 0.05]]) { g.save(); g.translate(a, b); g.rotate(q); poly(g, [[-15, -5], [-7, 0], [-15, 5]], '#f3f6fb'); poly(g, [[15, -5], [7, 0], [15, 5]], '#f3f6fb'); box(g, -8, -5, 16, 10, 3, '#fff'); g.fillStyle = '#d6283b'; g.fillRect(-8, -1.5, 16, 3); g.restore() } g.restore()
  g.save(); g.translate(W * 0.86, dy + 12 * K); g.scale(K, K); ell(g, 0, 4, 20, 6, 'rgba(0,0,0,.4)'); ell(g, 0, 0, 18, 6, '#2f8a4e'); line(g, 0, -1, 8, -46, '#d5a63a', 4); line(g, 8, -46, -16, -74, '#d5a63a', 4); g.save(); g.translate(-18, -75); g.rotate(0.5); poly(g, [[-9, -7], [9, -7], [18, 13], [-18, 13]], '#2f8a4e'); ell(g, 0, 13, 18, 4, '#fff3b8'); g.restore(); g.restore()
}
let pina
export function drawPinaca(g, x, y, s, t) { // el espíritu del cuaderno: Piñita con alas
  if (!pina) { pina = new Image(); pina.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(pinaSVG()) }
  if (!pina.complete || !pina.naturalWidth) return
  g.save(); g.translate(x, y + Math.sin(t * 1.8) * 6); g.scale(s, s); const a = Math.sin(t * 6) * 0.22; for (const d of [-1, 1]) { g.save(); g.translate(d * 14, -4); g.scale(d, 1); g.rotate(-0.25 + a); g.fillStyle = '#1b1230'; g.beginPath(); g.moveTo(0, 6); g.quadraticCurveTo(16, -30, 46, -30); g.quadraticCurveTo(38, -18, 43, -9); g.quadraticCurveTo(32, -8, 32, 4); g.quadraticCurveTo(20, -1, 16, 10); g.fill(); g.strokeStyle = '#6a4a9e'; g.lineWidth = 1.6; g.stroke(); g.restore() }
  g.drawImage(pina, -25, -36, 50, 62)
  line(g, 27, 2, 31, 22, '#d9b98a', 3); circ(g, 26, -5, 10, '#d3122a'); circ(g, 22.5, -8.5, 3, 'rgba(255,255,255,.75)'); circ(g, 34, -9, 4.4, '#fff3e0') // su manzana de caramelo, mordida
  g.restore()
}
export const GOTICA = 'Gotica, serif'
export function drawPluma(g, x, y, s, rot) { g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s); g.fillStyle = '#0c0914'; g.beginPath(); g.moveTo(0, -20); g.quadraticCurveTo(11, -6, 3, 14); g.lineTo(0, 24); g.lineTo(-2, 14); g.quadraticCurveTo(-10, -4, 0, -20); g.fill(); line(g, 0, -16, 0, 22, '#4a4260', 1.2); g.restore() }
export function drawCuaderno(g, x, y, s, rot = 0) { // el cuaderno negro, cerrado. x, y = centro; 150x204
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s); box(g, -70, -96, 150, 204, 6, 'rgba(0,0,0,.45)'); box(g, -70, -98, 146, 200, 5, '#e9e1cf'); for (let i = 0; i < 4; i++) line(g, 73 - i * 1.4, -94, 73 - i * 1.4, 98, '#b9ae97', 0.7); box(g, -75, -102, 146, 204, 5, '#111016'); g.strokeStyle = '#34313f'; g.lineWidth = 1.6; rr(g, -67, -94, 130, 188, 3); g.stroke(); g.fillStyle = '#1e1c26'; g.fillRect(-75, -102, 11, 204)
  g.fillStyle = '#f4f1ea'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 33px ${GOTICA}`; g.fillText('Cuaderno', 1, -50); g.font = `700 19px ${GOTICA}`; g.fillText('de', 1, -22); g.font = `700 33px ${GOTICA}`; g.fillText('Muletillas', 1, 6)
  ell(g, 0, 58, 10, 13, '#f4f1ea'); for (const a of [-0.6, 0, 0.6]) { g.save(); g.translate(0, 46); g.rotate(a); poly(g, [[-3.4, 0], [0, -17], [3.4, 0]], '#f4f1ea'); g.restore() } g.strokeStyle = '#111016'; g.lineWidth = 1.2; for (let i = -1; i < 2; i++) { g.beginPath(); g.moveTo(-9, 58 + i * 7 - 4); g.lineTo(9, 58 + i * 7 + 4); g.moveTo(9, 58 + i * 7 - 4); g.lineTo(-9, 58 + i * 7 + 4); g.stroke() }
  g.restore()
}
export function drawPapel(g, x, y, s, t, rot, estado = '') { // trocito de papel con una sílaba. x, y = centro
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s); g.font = '900 25px Lilita, system-ui'; const w = Math.max(56, g.measureText(t).width + 26) / 2, c = estado === 'mal' ? '#ffb3b8' : estado === 'bien' ? '#c9ffd9' : '#fffaf0'
  const p = (o) => { g.beginPath(); g.moveTo(-w, -20 + o); for (let i = 1; i <= 8; i++) g.lineTo(-w + (w * 2 * i) / 8, -21 + (i % 2) * 3 + o); g.lineTo(w - 2, 20 + o); for (let i = 7; i >= 0; i--) g.lineTo(-w + (w * 2 * i) / 8, 21 - (i % 2) * 3 + o); g.closePath() }
  g.fillStyle = 'rgba(0,0,0,.4)'; p(4); g.fill(); g.fillStyle = c; p(0); g.fill(); g.strokeStyle = 'rgba(110,130,190,.35)'; g.lineWidth = 1; for (const b of [-10, 0, 10]) { g.beginPath(); g.moveTo(-w + 3, b); g.lineTo(w - 3, b); g.stroke() } word(g, t, 0, 1.5, 25, estado === 'mal' ? '#a5122c' : '#1b1638'); g.restore()
  return w * s
}
export function rayos(g, x, y, R, t, c, n = 26) { // líneas de velocidad
  g.save(); g.translate(x, y); g.fillStyle = c; const r = makeRng(1 + Math.floor(t * 16)); for (let i = 0; i < n; i++) { const a = r.next() * TAU, q = R * (0.32 + r.next() * 0.25), w = 0.012 + r.next() * 0.03; g.beginPath(); g.moveTo(Math.cos(a) * q, Math.sin(a) * q); g.lineTo(Math.cos(a - w) * R * 1.6, Math.sin(a - w) * R * 1.6); g.lineTo(Math.cos(a + w) * R * 1.6, Math.sin(a + w) * R * 1.6); g.fill() } g.restore()
}

// ---------- parte 2: el Santuario ----------
export function paintPub(g, m) { // m = { W, H, by (altura de la barra), K }
  const { W, H, by, K } = m, r = makeRng(4)
  g.fillStyle = vert(g, 0, by, [[0, '#1a1036'], [1, '#54225c']]); g.fillRect(0, 0, W, by); g.strokeStyle = 'rgba(0,0,0,.22)'; g.lineWidth = 2; for (let y = 0, f = 0; y < by; y += 15 * K, f++) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); for (let x = (f % 2) * 17 * K; x < W; x += 34 * K) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 15 * K); g.stroke() } }
  for (const [a, c] of [[0.12, 'rgba(255,70,170,.38)'], [0.88, 'rgba(70,190,255,.34)'], [0.5, 'rgba(255,200,80,.26)']]) { const q = g.createRadialGradient(W * a, by * 0.5, 4, W * a, by * 0.5, W * 0.45); q.addColorStop(0, c); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, W, by) }
  // estanterías con botellas a los lados
  for (const s of [0, 1]) for (let f = 0; f < 3; f++) { const y = by * (0.5 + f * 0.19), x0 = s ? W - 74 * K : 0; box(g, x0, y, 74 * K, 5 * K, 1, '#8a5a36'); for (let i = 0; i < 5; i++) { const x = x0 + (9 + i * 14) * K, h = (18 + r.next() * 11) * K, c = ['#3fae6a', '#d69a2c', '#c2305a', '#5a8ae0', '#e8d9b0'][Math.floor(r.next() * 5)]; box(g, x - 4.5 * K, y - h * 0.72, 9 * K, h * 0.72, 2, c); g.fillStyle = c; g.fillRect(x - 1.8 * K, y - h, 3.6 * K, h * 0.3); g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(x - 3.4 * K, y - h * 0.62, 7 * K, h * 0.2) } }
  // bola de espejos
  // barra
  g.fillStyle = vert(g, by, H, [[0, '#7a4526'], [0.3, '#57301f'], [1, '#2c1720']]); g.fillRect(0, by, W, H - by); box(g, -4, by - 7 * K, W + 8, 14 * K, 4, '#c98a4c'); g.fillStyle = 'rgba(255,236,190,.6)'; g.fillRect(0, by - 6 * K, W, 2.4 * K); g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 2; for (let x = 0; x < W; x += 44 * K) { rr(g, x + 5, by + 16 * K, 34 * K, H - by, 4); g.stroke() }
}
export function drawNeon(g, x, y, s, t) { // el rótulo
  g.save(); g.translate(x, y); g.scale(s, s); box(g, -92, -21, 184, 45, 12, 'rgba(16,6,34,.85)'); g.lineWidth = 2.6; g.strokeStyle = '#ff5ab4'; rr(g, -92, -21, 184, 45, 12); g.stroke()
  g.font = '900 29px Lilita, system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.globalAlpha = 0.35; g.lineWidth = 8; g.strokeStyle = '#ffd23f'; g.lineJoin = 'round'; g.strokeText('SANTUARIO', 0, -3); g.globalAlpha = 1; g.fillStyle = '#fff3b0'; g.fillText('SANTUARIO', 0, -3); word(g, 'ANTES DR DANIELS', 0, 15.5, 8.5, '#9fe3ff', 'system-ui'); g.restore()
}
// Las guapas (inventadas y adultas). c = { piel, pelo, corte, ropa, labio, ojo, aro, extra, rulos }. Quien lleva barra: nuevaBarra().
const PIEL = ['#f8d3b2', '#eab98f', '#c98e62', '#8f5d3c', '#f3c5a0'], PELO = ['#2a1710', '#5a3420', '#e2b04e', '#1a1620', '#b5482a', '#8a5a34'], ROPA = ['#2f6fb0', '#2f8a5a', '#8a3a7a', '#e0567c', '#33415e', '#b3172e'], LABIO = ['#d6283b', '#e0567c', '#b3203f'], OJO = ['#5a3a22', '#2f7a5a', '#3a6fc0', '#3a2618']
export const nuevaCara = (r) => ({ piel: r.pick(PIEL), pelo: r.pick(PELO), corte: r.int(0, 5), ropa: r.pick(ROPA), labio: r.pick(LABIO), ojo: r.pick(OJO), aro: r.next() < 0.6, extra: r.int(0, 4) })
const brillo = (g, x, y, z, c = '#fff') => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4, w = i % 2 ? z * 0.2 : z; g.lineTo(x + Math.cos(a) * w, y + Math.sin(a) * w) } g.fill() }
export function drawCara(g, c, x, y, s, t, { mood = '', quieta = false } = {}) { // (x, y) = barbilla; ~120 de alto
  if (c.barra) return drawBarra(g, c, x, y, s, t, mood)
  g.save(); g.translate(x, y); g.scale(s, s); const P = c.pelo, luz = 'rgba(255,255,255,.2)'
  const mecha = (x1, y1, cx, cy, x2, y2, w = 3) => { g.strokeStyle = luz; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x1, y1); g.quadraticCurveTo(cx, cy, x2, y2); g.stroke() }
  // melena por detrás
  g.fillStyle = P
  if (c.corte === 0) { g.beginPath(); g.moveTo(-33, -56); g.quadraticCurveTo(-46, -8, -41, 44); g.quadraticCurveTo(-30, 50, -20, 42); g.lineTo(20, 42); g.quadraticCurveTo(30, 50, 41, 44); g.quadraticCurveTo(46, -8, 33, -56); g.fill(); for (const d of [-1, 1]) mecha(d * 36, -30, d * 40, 4, d * 35, 36) }
  if (c.corte === 1) { g.beginPath(); g.moveTo(-32, -58); g.bezierCurveTo(-54, -36, -38, -18, -48, 2); g.bezierCurveTo(-56, 18, -40, 26, -44, 44); g.quadraticCurveTo(-28, 50, -18, 34); g.lineTo(18, 34); g.quadraticCurveTo(28, 50, 44, 44); g.bezierCurveTo(40, 26, 56, 18, 48, 2); g.bezierCurveTo(38, -18, 54, -36, 32, -58); g.fill(); for (const d of [-1, 1]) mecha(d * 41, -12, d * 49, 12, d * 39, 34) }
  if (c.corte === 2) for (const [a, b, q] of [[-33, -58, 17], [33, -58, 17], [-41, -34, 17], [41, -34, 17], [-42, -8, 16], [42, -8, 16], [-37, 14, 14], [37, 14, 14]]) circ(g, a, b, q, P)
  if (c.corte === 3) { circ(g, 0, -90, 15, P); mecha(-7, -96, 0, -103, 8, -96); line(g, -11, -79, 11, -79, c.labio, 4) }
  if (c.corte === 4) { g.beginPath(); g.moveTo(10, -78); g.bezierCurveTo(52, -98, 62, -44, 48, 6); g.quadraticCurveTo(46, 20, 34, 24); g.bezierCurveTo(42, -10, 34, -46, 12, -66); g.fill(); mecha(36, -72, 52, -48, 44, -4); circ(g, 18, -76, 6, c.labio) }
  if (c.corte === 5) { g.beginPath(); g.moveTo(-32, -60); g.quadraticCurveTo(-48, -20, -38, 0); g.quadraticCurveTo(-24, 4, -20, -8); g.lineTo(20, -8); g.quadraticCurveTo(24, 4, 38, 0); g.quadraticCurveTo(48, -20, 32, -60); g.fill() }
  // blusa, cuello y cara
  g.fillStyle = c.ropa; g.beginPath(); g.moveTo(-52, 62); g.quadraticCurveTo(-50, 22, -17, 15); g.lineTo(17, 15); g.quadraticCurveTo(50, 22, 52, 62); g.fill(); g.fillStyle = c.piel; g.fillRect(-9, -8, 18, 26); g.fillStyle = 'rgba(80,30,20,.16)'; g.fillRect(-9, 1, 18, 7); g.fillStyle = c.piel; g.beginPath(); g.moveTo(-14, 14); g.quadraticCurveTo(0, 31, 14, 14); g.fill(); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(-16, 15); g.quadraticCurveTo(0, 35, 16, 15); g.stroke()
  if (c.extra === 1) { g.strokeStyle = '#ffd23f'; g.lineWidth = 1.6; g.beginPath(); g.arc(0, 8, 13, 0.4, 2.74); g.stroke(); circ(g, 0, 22, 2.8, '#ffd23f') }
  for (const d of [-1, 1]) { ell(g, d * 30, -35, 5, 8, c.piel); if (c.aro) { g.strokeStyle = '#ffd23f'; g.lineWidth = 2.4; g.beginPath(); g.arc(d * 32, -19, 7, 0, TAU); g.stroke() } else { circ(g, d * 31, -25, 2.8, '#fff'); circ(g, d * 31, -19, 2, '#ffd23f') } }
  g.fillStyle = c.piel; g.beginPath(); g.moveTo(-31, -44); g.bezierCurveTo(-31, -84, 31, -84, 31, -44); g.bezierCurveTo(31, -18, 14, -2, 0, -2); g.bezierCurveTo(-14, -2, -31, -18, -31, -44); g.fill()
  g.globalAlpha = 0.4; ell(g, -19, -25, 7, 4, '#ff6f86'); ell(g, 19, -25, 7, 4, '#ff6f86'); g.globalAlpha = 1
  // pelo de delante
  g.fillStyle = P; g.beginPath()
  if (c.corte === 2) for (const [a, b] of [[-26, -68], [-10, -78], [9, -79], [26, -68]]) { g.moveTo(a + 15, b); g.arc(a, b, 15, 0, TAU) } else if (c.corte === 3 || c.corte === 5) { g.moveTo(-34, -40); g.quadraticCurveTo(-38, -84, 0, -83); g.quadraticCurveTo(38, -84, 34, -40); g.quadraticCurveTo(30, -57, 0, -58); g.quadraticCurveTo(-30, -57, -34, -40) } else { g.moveTo(-34, -30); g.quadraticCurveTo(-41, -84, 3, -83); g.quadraticCurveTo(41, -82, 34, -30); g.quadraticCurveTo(31, -58, -8, -70); g.quadraticCurveTo(-29, -60, -34, -30) }
  g.fill(); if (c.corte !== 2) mecha(-18, -74, 0, -81, 19, -73)
  if (c.extra === 2) { for (let i = 0; i < 5; i++) circ(g, -26 + Math.cos(i * 1.257) * 6, -64 + Math.sin(i * 1.257) * 6, 5, '#ff5a7a'); circ(g, -26, -64, 3.6, '#ffe066') }
  if (c.extra === 3) { box(g, -27, -80, 20, 10, 5, '#15131d'); box(g, 6, -80, 20, 10, 5, '#15131d'); line(g, -8, -76, 8, -76, '#15131d', 3); line(g, -22, -77, -15, -77, 'rgba(255,255,255,.7)', 2) } // gafas de sol en el pelo
  // ojos con pestañas
  const bl = (t * 0.4 + 0.13) % 1 > 0.965
  for (const d of [-13.5, 13.5]) { const q = Math.sign(d); g.strokeStyle = 'rgba(60,30,20,.85)'; g.lineWidth = 2.2; g.lineCap = 'round'; g.beginPath(); if (mood === 'triste') { g.moveTo(d * 1.6, -51); g.lineTo(d * 0.6, -56) } else { g.moveTo(d - q * 7, -54); g.quadraticCurveTo(d, -60, d + q * 8, -55) } g.stroke()
    if (bl) { g.strokeStyle = INK; g.lineWidth = 2.6; g.beginPath(); g.arc(d, -43, 6, 0.3, 2.84); g.stroke() } else { ell(g, d, -41, 7.6, 7, '#fff'); circ(g, d, -40.6, 5.2, c.ojo); circ(g, d, -40.6, 2.8, '#160c10'); circ(g, d + 1.8, -43, 1.9, '#fff'); g.strokeStyle = INK; g.lineWidth = 2.8; g.beginPath(); g.moveTo(d - q * 8, -41); g.quadraticCurveTo(d - q, -51, d + q * 9, -43); g.stroke(); for (const [a, b] of [[9, 3.4], [6.4, 6], [3, 7]]) line(g, d + q * a, -44 - (9 - a) * 0.6, d + q * (a + 3), -45 - b - (9 - a) * 0.3, INK, 1.6) } }
  line(g, 0.6, -32, -1, -28, 'rgba(120,60,40,.4)', 1.9); if (c.extra === 4) circ(g, 11, -19, 1.4, '#3a2018')
  g.fillStyle = c.labio; g.beginPath(); if (mood === 'triste') { g.moveTo(-7, -12); g.quadraticCurveTo(0, -21, 7, -12); g.quadraticCurveTo(0, -14, -7, -12); g.fill() } else { g.moveTo(-12, -20); g.quadraticCurveTo(-4, -22.5, 0, -20.5); g.quadraticCurveTo(4, -22.5, 12, -20); g.quadraticCurveTo(0, -5, -12, -20); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-8.6, -18.6); g.quadraticCurveTo(0, -17, 8.6, -18.6); g.quadraticCurveTo(0, -12, -8.6, -18.6); g.fill() }
  if (c.rulos) for (const [a, b, q] of [[-27, -66, -0.7], [-15, -80, -0.3], [2, -85, 0], [18, -80, 0.3], [29, -65, 0.7]]) { g.save(); g.translate(a, b); g.rotate(q); box(g, -8, -7, 16, 14, 5, '#ff8fc0'); for (const d of [-4, 0, 4]) line(g, d, -5, d, 5, '#ffd0e4', 1.4); g.restore() } // recién levantada, pero guapa
  if (!quieta && mood !== 'triste') for (let i = 0; i < 3; i++) { const q = (t * 0.55 + i / 3) % 1; brillo(g, [-52, 50, 38][i], [-62, -30, -92][i], Math.sin(q * Math.PI) * [9, 7, 8][i], '#fff3b0') }
  g.restore()
}
// Gente de barra, con 20 años de oficio: delantal, trapo al hombro y ojeras de cerrar tarde. c = { barra: 'el' | 'ella', … , careta }
const TINTE = ['#2a1710', '#5a3420', '#1a1620', '#7a5a3c']
export const nuevaBarra = (r, sexo) => ({ barra: sexo, piel: r.pick(PIEL), pelo: r.pick(TINTE), corte: r.int(0, 3), ropa: r.pick(['#f4f1ea', '#cfd8e6', '#7d8aa5', '#e9dcc0']), bigote: r.int(0, 3), gafas: r.next() < 0.45, palillo: r.next() < 0.35, careta: null })
function drawBarra(g, c, x, y, s, t, mood) {
  g.save(); g.translate(x, y); g.scale(s, s); const P = c.pelo, el = c.barra === 'el', triste = mood === 'triste', bajo = 'rgba(90,40,50,.28)'
  if (!el) { if (c.corte === 0) { circ(g, 5, -88, 12, P); for (const [a, b, q] of [[-4, -98, -0.6], [10, -101, 0.4], [18, -92, 1]]) line(g, 5, -88, a, b, P, 3.4 + q) } if (c.corte === 1) for (const [a, b, q] of [[-31, -60, 13], [31, -60, 13], [-36, -42, 11], [36, -42, 11]]) circ(g, a, b, q, P); if (c.corte === 2) { g.fillStyle = P; g.beginPath(); g.moveTo(-34, -58); g.quadraticCurveTo(-44, -20, -34, -8); g.lineTo(34, -8); g.quadraticCurveTo(44, -20, 34, -58); g.fill() } }
  // camisa remangada, delantal y trapo
  g.fillStyle = c.ropa; g.beginPath(); g.moveTo(-59, 62); g.quadraticCurveTo(-57, 20, -19, 13); g.lineTo(19, 13); g.quadraticCurveTo(57, 20, 59, 62); g.fill(); g.fillStyle = c.piel; g.fillRect(-12, -10, 24, 27); g.fillStyle = 'rgba(80,30,20,.16)'; g.fillRect(-12, 1, 24, 7); poly(g, [[-19, 12], [0, 30], [19, 12], [12, 7], [0, 18], [-12, 7]], 'rgba(255,255,255,.95)')
  box(g, -27, 30, 54, 40, 4, '#2b2a33'); line(g, -25, 32, -17, 14, '#2b2a33', 5); line(g, 25, 32, 17, 14, '#2b2a33', 5); box(g, 5, 38, 14, 9, 2, '#fff'); line(g, 8, 42.5, 16, 42.5, '#8a93a8', 1.6); g.save(); g.translate(-37, 27); g.rotate(-0.25); box(g, -9, -7, 18, 36, 4, '#fff'); for (const q of [2, 9, 16]) { g.fillStyle = '#d6283b'; g.fillRect(-9, q, 18, 2.4) } g.restore()
  for (const d of [-1, 1]) ell(g, d * 33, -35, 6.5, 9.5, c.piel)
  g.fillStyle = c.piel; g.beginPath(); g.moveTo(-33, -46); g.bezierCurveTo(-33, -82, 33, -82, 33, -46); g.bezierCurveTo(35, -12, 20, 1, 0, 1); g.bezierCurveTo(-20, 1, -35, -12, -33, -46); g.fill(); g.globalAlpha = 0.3; ell(g, -20, -22, 7, 5, '#ff7a6a'); ell(g, 20, -22, 7, 5, '#ff7a6a'); g.globalAlpha = 1
  // pelo
  g.fillStyle = P; g.beginPath(); if (el && c.corte === 0) { for (const d of [-1, 1]) { g.moveTo(d * 34, -34); g.quadraticCurveTo(d * 39, -58, d * 27, -66); g.quadraticCurveTo(d * 27, -48, d * 34, -34) } g.fill(); line(g, -14, -76, 12, -77, P, 1.8); line(g, -12, -73, 15, -74, P, 1.8) } else if (el && c.corte === 1) { g.moveTo(-34, -42); g.quadraticCurveTo(-37, -80, 2, -80); g.quadraticCurveTo(38, -78, 34, -42); g.quadraticCurveTo(28, -62, 12, -62); g.quadraticCurveTo(-4, -72, -22, -60); g.quadraticCurveTo(-30, -56, -34, -42); g.fill() } else if (el) { g.moveTo(-34, -44); g.quadraticCurveTo(-34, -80, 0, -79); g.quadraticCurveTo(34, -80, 34, -44); g.quadraticCurveTo(24, -66, 0, -64); g.quadraticCurveTo(-24, -66, -34, -44); g.fill() } else { if (c.corte === 1) for (const [a, b] of [[-23, -70], [-8, -77], [9, -77], [24, -69]]) { g.moveTo(a + 13, b); g.arc(a, b, 13, 0, TAU) } else { g.moveTo(-35, -40); g.quadraticCurveTo(-37, -82, 0, -81); g.quadraticCurveTo(37, -82, 35, -40); g.quadraticCurveTo(28, -62, 4, -64); g.quadraticCurveTo(-24, -62, -35, -40) } g.fill(); if (c.corte === 3) { for (const d of [-20, -4, 13]) line(g, d, -68, d + 5, -57, P, 5) } line(g, -25, -80, -13, -66, '#2f6fb0', 3.4); circ(g, -25.6, -80.8, 2, '#ffd23f') } // el boli en el pelo
  // ojos con ojeras, cejas de haber visto de todo
  for (const d of [-13, 13]) { const q = Math.sign(d); g.strokeStyle = bajo; g.lineWidth = 2.6; g.lineCap = 'round'; g.beginPath(); g.arc(d, -39, 8, 0.5, 2.64); g.stroke(); const bl = (t * 0.4 + 0.4) % 1 > 0.965; if (bl) line(g, d - 4, -41, d + 4, -41, INK, 2.6); else { ell(g, d, -41, 4, 4.8, INK); circ(g, d + 1.4, -42.8, 1.4, '#fff'); line(g, d - 6.5, -45, d + 6.5, -45.4, c.piel, 3); line(g, d - 6.5, -45, d + 6.5, -45.4, 'rgba(90,40,30,.5)', 1.5) } line(g, d - 7, triste ? -52 + q * 2 : -53, d + 7, triste ? -52 - q * 2 : -53, P, el ? 4.4 : 3.2) }
  if (c.gafas) { g.strokeStyle = '#3a3a4a'; g.lineWidth = 2.4; for (const d of [-13, 13]) { rr(g, d - 10.5, -49, 21, 16, 5); g.stroke() } line(g, -2.5, -42, 2.5, -42, '#3a3a4a', 2.4) }
  g.fillStyle = 'rgba(150,80,50,.35)'; g.beginPath(); g.ellipse(0, -28, el ? 6.5 : 5, el ? 5 : 4, 0, 0, TAU); g.fill()
  if (el && c.bigote === 1) { g.fillStyle = P; g.beginPath(); g.moveTo(-17, -15); g.quadraticCurveTo(-8, -26, 0, -21); g.quadraticCurveTo(8, -26, 17, -15); g.quadraticCurveTo(6, -14, 0, -17); g.quadraticCurveTo(-6, -14, -17, -15); g.fill() }
  if (el && c.bigote === 2) { g.globalAlpha = 0.28; g.fillStyle = P; g.beginPath(); g.moveTo(-32, -30); g.quadraticCurveTo(-28, 2, 0, 1); g.quadraticCurveTo(28, 2, 32, -30); g.quadraticCurveTo(18, -20, 0, -21); g.quadraticCurveTo(-18, -20, -32, -30); g.fill(); g.globalAlpha = 1 }
  g.strokeStyle = '#8a3a3a'; g.lineWidth = 2.8; g.lineCap = 'round'; g.beginPath(); if (triste) g.arc(0, -4, 8, Math.PI * 1.2, Math.PI * 1.8); else g.arc(0, -19, 9, 0.45, 2.69); g.stroke(); if (c.palillo && !triste) line(g, 6, -11, 19, -15, '#e8c98a', 2.2)
  if (c.careta) { // la foto de una guapa, recortada de una revista
    const m = Math.sin(t * 3) * 0.04; for (const d of [-1, 1]) line(g, d * 24, -44, d * 35, -40, '#fff', 1.6); g.save(); g.translate(0, -36); g.rotate(0.09 + m); g.scale(0.86, 0.86); g.translate(0, 38); const borde = () => { g.beginPath(); for (let i = 0; i < 18; i++) { const a = (i * TAU) / 18, q = i % 2 ? 1 : 0.94; g.lineTo(Math.cos(a) * 47 * q, -40 + Math.sin(a) * 51 * q) } g.closePath() }; g.fillStyle = 'rgba(0,0,0,.3)'; g.save(); g.translate(2, 4); borde(); g.fill(); g.restore(); g.fillStyle = '#fff'; borde(); g.fill(); g.save(); g.beginPath(); g.ellipse(0, -40, 41, 45, 0, 0, TAU); g.clip(); g.fillStyle = '#ffd6e6'; g.fillRect(-60, -100, 120, 120); drawCara(g, c.careta, 0, 0, 1, 0, { quieta: true }); g.globalAlpha = 0.16; for (let i = -9; i < 4; i++) line(g, -50, i * 11, 50, i * 11 - 8, '#fff', 3); g.globalAlpha = 1; g.restore(); g.restore()
    for (const d of [-1, 1]) for (let i = 0; i < 3; i++) box(g, d * 39 - 6, -30 + i * 7, 12, 6.4, 3.2, c.piel); // y las manos que la sujetan
  }
  g.restore()
}
export function drawCana(g, x, y, s, esp = 0.25, rot = 0) { // caña de cerveza; esp = parte de espuma
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s); poly(g, [[-9, -34], [9, -34], [7, 0], [-7, 0]], 'rgba(230,240,255,.55)'); const h = 30 * (1 - esp); poly(g, [[-7.4 - h * 0.03, -h - 1], [7.4 + h * 0.03, -h - 1], [6.4, -1], [-6.4, -1]], '#f5b52e'); g.fillStyle = '#fffdf4'; for (const a of [-6, 0, 6]) { g.beginPath(); g.arc(a, -34, 5 + esp * 3, 0, TAU); g.fill() } g.fillRect(-8.6, -34, 17.2, 33 - h); line(g, -5, -28, -4.4, -6, 'rgba(255,255,255,.6)', 1.8); g.restore()
}

// ---------- el Tinotaki: alguien muy random. No se explica. ----------
export function drawTinotaki(g, x, y, s, t) { // (x, y) = pies
  g.save(); g.translate(x, y); g.scale(s, s); const b = Math.sin(t * 9) * 2; ell(g, 0, 0, 24, 5, 'rgba(0,0,0,.28)'); g.translate(0, b * 0.5)
  // una bota de agua y una zapatilla de unicornio
  line(g, -8, -22, -9, -7, '#f6cfac', 7); box(g, -16, -13, 13, 12, 3, '#ffd23f'); ell(g, -11, -2, 9, 4, '#e0a91c'); line(g, 8, -22, 9, -6, '#f6cfac', 7); ell(g, 11, -4, 11, 6.5, '#ff9ed0'); poly(g, [[17, -9], [21, -20], [22, -8]], '#ffd23f'); circ(g, 17, -5, 1.4, INK)
  // bata de lunares
  g.fillStyle = '#4a63d8'; g.beginPath(); g.moveTo(-13, -56); g.quadraticCurveTo(-23, -34, -19, -17); g.lineTo(19, -17); g.quadraticCurveTo(23, -34, 13, -56); g.fill(); for (const [a, c] of [[-10, -45], [6, -48], [-13, -28], [1, -34], [12, -29], [-3, -22]]) circ(g, a, c, 2.8, '#fff'); line(g, -18, -35, 18, -35, '#ffe066', 4)
  // en una mano, un besugo; en la otra, un paraguas
  line(g, -13, -50, -28, -44 + b, '#4a63d8', 7); g.save(); g.translate(-34, -50 + b); g.rotate(-1.1); ell(g, 0, 0, 14, 7, '#ff8a5c'); poly(g, [[-12, 0], [-22, -7], [-22, 7]], '#e8683c'); circ(g, 8, -2, 2.4, '#fff'); circ(g, 8.6, -2, 1.2, INK); g.restore(); circ(g, -28, -43 + b, 4, '#f6cfac')
  line(g, 13, -50, 28, -58, '#4a63d8', 7); line(g, 29, -54, 29, -112, '#6a452b', 2.6); for (let i = 0; i < 4; i++) { g.fillStyle = ['#e0283f', '#fff', '#3fae6a', '#ffd23f'][i]; g.beginPath(); g.moveTo(29, -122); g.quadraticCurveTo(29 - 34 + i * 17, -120, 29 - 34 + i * 17, -98); g.quadraticCurveTo(29 - 25.5 + i * 17, -104, 29 - 17 + i * 17, -98); g.quadraticCurveTo(29 - 17 + i * 17, -118, 29, -122); g.fill() } circ(g, 29, -57, 4, '#f6cfac')
  // cabeza con gafas de bucear, tubo y un cono de tráfico
  circ(g, 0, -72, 18, '#f6cfac'); poly(g, [[-13, -84], [-3, -114], [3, -114], [13, -84]], '#ff7a2b'); poly(g, [[-9.4, -95], [-6, -105], [6, -105], [9.4, -95]], '#fff'); box(g, -17, -87, 34, 5, 2, '#e0601a')
  box(g, -15, -80, 30, 14, 7, '#22b5a8'); box(g, -12, -77.5, 24, 9, 4.5, '#d6f7ff'); circ(g, -5, -73, 2.4, INK); circ(g, 6, -73, 2.4, INK); g.strokeStyle = '#ff5a8a'; g.lineWidth = 4; g.beginPath(); g.moveTo(8, -61); g.quadraticCurveTo(25, -58, 23, -92); g.stroke(); g.strokeStyle = '#7a2e1e'; g.lineWidth = 2.2; g.beginPath(); g.arc(0, -64, 5, 0.2, 2.9); g.stroke(); g.restore()
}
