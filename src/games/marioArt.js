// Dibujos de las dos primeras partes de «Cosas de Mario»: el despacho a oscuras con el cuaderno, el Santuario,
// los candidatos y el Tinotaki. La tropa y el cuartel están en cuartelArt.js.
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
  g.drawImage(pina, -25, -36, 50, 62); g.restore()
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
// Candidatos inventados. c = { piel, pelo, corte, barba, ropa, gafas, sonrisa, pajarita, sombrero, rosa }
const PIEL = ['#f8d3b2', '#eab98f', '#c98e62', '#8f5d3c', '#f3c5a0'], PELO = ['#2a1710', '#5a3420', '#b57a3a', '#8a8f9c', '#1a1620', '#a8431f'], ROPA = ['#2f6fb0', '#2f8a5a', '#8a3a7a', '#c25a2c', '#33415e', '#b3172e']
export const nuevaCara = (r) => ({ piel: r.pick(PIEL), pelo: r.pick(PELO), corte: r.int(0, 5), barba: r.next() < 0.22, ropa: r.pick(ROPA), pend: r.next() < 0.4 })
export function drawCara(g, c, x, y, s, t, { mood = '', casco = false } = {}) { // (x, y) = barbilla; ~120 de alto
  g.save(); g.translate(x, y); g.scale(s, s); const P = c.rosa ? '#ff6fb8' : c.pelo, sh = 'rgba(80,30,20,.16)'
  if (c.corte === 1 || c.corte === 4) { g.fillStyle = P; g.beginPath(); g.moveTo(-36, -52); g.quadraticCurveTo(-48, 8, -34, 26); g.lineTo(34, 26); g.quadraticCurveTo(48, 8, 36, -52); g.fill() }
  if (c.corte === 2) for (const [a, b, q] of [[-34, -50, 15], [34, -50, 15], [-38, -28, 13], [38, -28, 13], [-34, -8, 11], [34, -8, 11]]) circ(g, a, b, q, P)
  if (c.corte === 3) circ(g, 0, -92, 14, P)
  g.fillStyle = c.ropa; g.beginPath(); g.moveTo(-56, 62); g.quadraticCurveTo(-54, 20, -18, 14); g.lineTo(18, 14); g.quadraticCurveTo(54, 20, 56, 62); g.fill(); g.fillStyle = c.piel; g.fillRect(-11, -8, 22, 26); g.fillStyle = sh; g.fillRect(-11, 2, 22, 7); poly(g, [[-18, 13], [0, 34], [18, 13], [11, 8], [0, 20], [-11, 8]], '#fff')
  if (c.pajarita) { poly(g, [[0, 21], [-19, 10], [-19, 32]], '#e0283f'); poly(g, [[0, 21], [19, 10], [19, 32]], '#e0283f'); circ(g, 0, 21, 5, '#a5122c') }
  for (const d of [-1, 1]) { ell(g, d * 32, -36, 6, 9, c.piel); if (c.pend) circ(g, d * 33, -25, 3, '#ffd23f') }
  ell(g, 0, -38, 32, 36, c.piel); if (c.barba) { g.fillStyle = P; g.beginPath(); g.moveTo(-31, -34); g.quadraticCurveTo(-30, 4, 0, 5); g.quadraticCurveTo(30, 4, 31, -34); g.quadraticCurveTo(18, -14, 0, -18); g.quadraticCurveTo(-18, -14, -31, -34); g.fill() }
  g.globalAlpha = 0.35; ell(g, -19, -24, 6, 4, '#ff7a7a'); ell(g, 19, -24, 6, 4, '#ff7a7a'); g.globalAlpha = 1
  // pelo de delante
  g.fillStyle = P; g.beginPath(); if (c.corte === 0) { g.moveTo(-33, -42); g.quadraticCurveTo(-36, -80, 2, -80); g.quadraticCurveTo(38, -78, 33, -42); g.quadraticCurveTo(26, -62, 8, -60); g.quadraticCurveTo(-14, -56, -33, -42) } else if (c.corte === 1 || c.corte === 3) { g.moveTo(-34, -38); g.quadraticCurveTo(-38, -80, 0, -80); g.quadraticCurveTo(38, -80, 34, -38); g.quadraticCurveTo(28, -56, 0, -57); g.quadraticCurveTo(-28, -56, -34, -38) } else if (c.corte === 2) { for (const [a, b] of [[-26, -66], [-10, -75], [9, -76], [26, -66]]) { g.moveTo(a + 14, b); g.arc(a, b, 14, 0, TAU) } } else if (c.corte === 4) { g.moveTo(-34, -34); g.quadraticCurveTo(-40, -82, 4, -80); g.quadraticCurveTo(40, -78, 34, -34); g.quadraticCurveTo(26, -62, -6, -64); g.quadraticCurveTo(-26, -56, -34, -34) } else { g.moveTo(-32, -50); g.quadraticCurveTo(-32, -80, 0, -78); g.quadraticCurveTo(32, -80, 32, -50); g.quadraticCurveTo(16, -66, 0, -64); g.quadraticCurveTo(-16, -66, -32, -50) } g.fill()
  // cara
  if (c.gafas) { for (const d of [-14, 14]) { box(g, d - 12.5, -49, 25, 17, 7, '#15131d'); line(g, d - 7, -45, d - 2, -45, 'rgba(255,255,255,.75)', 2.6) } line(g, -3, -43, 3, -43, '#15131d', 3.4) } else for (const d of [-13, 13]) { if (mood === 'triste') { line(g, d * 1.6, -47, d * 0.6, -51, INK, 2.2) } else line(g, d - 6, -53, d + 6, -53, P, 2.6); const bl = (t * 0.4 + 0.13) % 1 > 0.965; if (bl) line(g, d - 4, -41, d + 4, -41, INK, 2.6); else { ell(g, d, -41, 4.2, 5.4, INK); circ(g, d + 1.5, -43, 1.6, '#fff') } }
  line(g, 0, -34, -2, -28, 'rgba(120,60,40,.45)', 2.2)
  if (c.sonrisa && mood !== 'triste') { g.fillStyle = '#fff'; g.strokeStyle = '#7a2e2e'; g.lineWidth = 2; g.beginPath(); g.moveTo(-15, -21); g.quadraticCurveTo(0, -17, 15, -21); g.quadraticCurveTo(12, -6, 0, -6); g.quadraticCurveTo(-12, -6, -15, -21); g.fill(); g.stroke(); g.lineWidth = 0.8; for (const a of [-7, 0, 7]) { g.beginPath(); g.moveTo(a, -19); g.lineTo(a, -7.5); g.stroke() } const q = (t * 0.9) % 1; if (q < 0.5) { const z = Math.sin(q * 2 * Math.PI) * 11; g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, w = i % 2 ? z * 0.2 : z; g.lineTo(13 + Math.cos(a) * w, -19 + Math.sin(a) * w) } g.fill() } } else { g.strokeStyle = '#8a3a3a'; g.lineWidth = 2.6; g.lineCap = 'round'; g.beginPath(); if (mood === 'triste') g.arc(0, -9, 6, Math.PI * 1.15, Math.PI * 1.85); else { g.moveTo(-6, -15); g.lineTo(6, -15) } g.stroke() }
  if (c.sombrero) { ell(g, 0, -66, 46, 9, '#3a2430'); g.fillStyle = '#5a3646'; g.beginPath(); g.moveTo(-29, -67); g.quadraticCurveTo(-27, -102, -8, -98); g.quadraticCurveTo(0, -93, 8, -98); g.quadraticCurveTo(27, -102, 29, -67); g.fill(); g.fillStyle = '#ffd23f'; g.fillRect(-29, -75, 58, 7) }
  if (casco) { g.strokeStyle = '#e7edf6'; g.lineWidth = 7; g.beginPath(); g.arc(0, -42, 49, 0, TAU); g.stroke(); g.globalAlpha = 0.18; circ(g, 0, -42, 46, '#9fdcff'); g.globalAlpha = 1; g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 4; g.beginPath(); g.arc(0, -42, 38, 3.5, 4.4); g.stroke(); box(g, -22, 14, 44, 12, 5, '#c5d0e2'); word(g, 'NASA', 0, 40, 13, '#1d4fa8') }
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
