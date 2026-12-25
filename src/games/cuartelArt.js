// Dibujos de «Operación Resaca», el juego del capitán Mario: el cuartel al amanecer, la pista americana, el campo de
// batalla, la casa de Mario, la tropa de cuerpo entero con lo que le queda de Nochevieja y el tanque de cartón del becario.
import { headSrc, maneSrc, shirtOf } from './paulaArt'
import { BABY, CRIB } from './leoArt'
import { makeRng } from './rng'

const TAU = Math.PI * 2, SKIN = '#f6cfac', INK = '#2a1a24'
export const TROPA = ['antonio', 'pablo', 'michel', 'alvarito', 'miguel', 'esther', 'claudia', 'mabel', 'cristina', 'andrea', 'carmen', 'camille']
export const NOMBRE = { antonio: 'Antonio', pablo: 'Pablo', michel: 'Michel', alvarito: 'Alvarito', miguel: 'Miguel', esther: 'Esther', claudia: 'Claudia', mabel: 'Mabel', cristina: 'Cristina', andrea: 'Andrea', carmen: 'Carmen', camille: 'Camille' }

// ---------- pinceles ----------
export function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath() }
export const circ = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill() }
export const ell = (g, x, y, a, b, c, rot = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, a, b, rot, 0, TAU); g.fill() }
export const poly = (g, pts, c) => { g.fillStyle = c; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill() }
export const line = (g, x1, y1, x2, y2, c, w) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke() }
const box = (g, x, y, w, h, r, c) => { g.fillStyle = c; rr(g, x, y, w, h, r); g.fill() }
const vert = (g, y0, y1, st) => { const l = g.createLinearGradient(0, y0, 0, y1); st.forEach(([o, c]) => l.addColorStop(o, c)); return l }
const word = (g, t, x, y, s, c, font = 'Lilita, system-ui') => { g.font = `900 ${s}px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = c; g.fillText(t, x, y) }
function star(g, x, y, r, c, n = 5, k = 0.45, rot = -Math.PI / 2) { g.fillStyle = c; g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = rot + (i * Math.PI) / n, q = i % 2 ? r * k : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q) } g.closePath(); g.fill() }

// Bandera de España ondeando: (x, y) = esquina de arriba junto al mástil; t = segundos (0 = quieta)
export function bandera(g, x, y, w, h, t) {
  const n = 14, wave = (i) => Math.sin(t * 5 - i * 0.62) * h * 0.075 * (i / n)
  const band = (a, b, c) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i <= n; i++) g.lineTo(x + (w * i) / n, y + h * a + wave(i)); for (let i = n; i >= 0; i--) g.lineTo(x + (w * i) / n, y + h * b + wave(i)); g.closePath(); g.fill() }
  band(0, 0.26, '#c60b1e'); band(0.25, 0.755, '#ffc400'); band(0.75, 1, '#c60b1e')
  const i = n * 0.32, ex = x + w * 0.32, ey = y + h * 0.5 + wave(i), s = h * 0.17 // escudo, muy simplificado
  box(g, ex - s * 0.8, ey - s * 0.75, s * 1.6, s * 1.9, s * 0.5, '#ad1519'); g.fillStyle = '#f7d774'; g.fillRect(ex, ey - s * 0.75, s * 0.8, s * 0.9); g.fillStyle = '#e8eef5'; g.fillRect(ex - s * 0.8, ey + s * 0.1, s * 0.8, s * 0.7)
  for (const d of [-1, 1]) box(g, ex + d * s * 1.35 - s * 0.16, ey - s * 0.8, s * 0.32, s * 2, 1, '#dfe6ee'); poly(g, [[ex - s * 0.7, ey - s * 0.85], [ex - s * 0.8, ey - s * 1.4], [ex - s * 0.3, ey - s * 1.1], [ex, ey - s * 1.55], [ex + s * 0.3, ey - s * 1.1], [ex + s * 0.8, ey - s * 1.4], [ex + s * 0.7, ey - s * 0.85]], '#d99a1c')
  g.globalAlpha = 0.13; for (let k = 1; k < n; k++) { const v = Math.cos(t * 5 - k * 0.62); g.fillStyle = v > 0 ? '#fff' : '#000'; g.globalAlpha = Math.abs(v) * 0.13; g.beginPath(); g.moveTo(x + (w * k) / n, y + wave(k)); g.lineTo(x + (w * (k + 1)) / n, y + wave(k + 1)); g.lineTo(x + (w * (k + 1)) / n, y + h + wave(k + 1)); g.lineTo(x + (w * k) / n, y + h + wave(k)); g.fill() } g.globalAlpha = 1
}
function pino(g, x, y, s, nieve = true, c = ['#1f5a44', '#2a7355', '#358a66']) {
  g.save(); g.translate(x, y); g.scale(s, s); ell(g, 0, 1, 20, 4, 'rgba(20,30,50,.22)'); g.fillStyle = '#5a3a28'; g.fillRect(-4, -12, 8, 13)
  for (let i = 0; i < 3; i++) { const b = -8 - i * 18, w = 25 - i * 6; poly(g, [[-w, b], [0, b - 32], [w, b]], c[i]); if (nieve) { g.fillStyle = '#f4f9ff'; g.beginPath(); g.moveTo(-w * 0.52, b - 15); g.lineTo(0, b - 32); g.lineTo(w * 0.52, b - 15); g.quadraticCurveTo(w * 0.28, b - 9, w * 0.14, b - 16); g.quadraticCurveTo(0, b - 8, -w * 0.18, b - 16); g.quadraticCurveTo(-w * 0.32, b - 9, -w * 0.52, b - 15); g.fill() } }
  g.restore()
}
const montes = (g, W, y, h, c, seed) => { const r = makeRng(seed); g.fillStyle = c; g.beginPath(); g.moveTo(0, y + 2); let x = 0; g.lineTo(0, y - h * 0.5); while (x < W) { const w = W * (0.13 + r.next() * 0.12), k = h * (0.55 + r.next() * 0.45); g.quadraticCurveTo(x + w * 0.5, y - k * 1.35, x + w, y - k * 0.42); x += w } g.lineTo(W + 20, y + 2); g.fill() }
function caseta(g, x, y, s) { // garita de guardia
  g.save(); g.translate(x, y); g.scale(s, s); ell(g, 0, 1, 30, 5, 'rgba(20,30,50,.25)'); for (const k of [-17, 17]) line(g, k, 0, k * 0.72, -66, '#7a5236', 5); line(g, -16, -8, 13, -58, '#8d6242', 3); line(g, 16, -8, -13, -58, '#8d6242', 3)
  box(g, -21, -98, 42, 34, 3, '#9a6d48'); box(g, -15, -93, 30, 15, 2, '#33456a'); g.fillStyle = '#b98658'; for (let i = 0; i < 3; i++) g.fillRect(-21, -76 + i * 5, 42, 2); poly(g, [[-27, -96], [0, -120], [27, -96]], '#7b3f34'); poly(g, [[-20, -102], [0, -120], [20, -102], [10, -99], [0, -103], [-9, -99]], '#f6fbff'); g.restore()
}

// ---------- el cuartel (fase 1 y bandera) ----------
// m = { W, H, hy (suelo del edificio), pole: [x, y0, y1] }
export function paintCuartel(g, m, { mastil = true } = {}) {
  const { W, H, hy } = m, r = makeRng(31), S = Math.min(1.35, W / 375)
  g.fillStyle = vert(g, 0, hy, [[0, '#3f4f94'], [0.4, '#a56fa6'], [0.72, '#ff9d78'], [1, '#ffdf9a']]); g.fillRect(0, 0, W, hy + 2)
  for (let i = 0; i < 26; i++) { g.globalAlpha = 0.25 + r.next() * 0.5; circ(g, r.next() * W, r.next() * hy * 0.38, 0.6 + r.next(), '#fff') } g.globalAlpha = 1
  const sx = W * 0.17, sy = hy - 34 * S, q = g.createRadialGradient(sx, sy, 6, sx, sy, 130 * S); q.addColorStop(0, 'rgba(255,246,200,.95)'); q.addColorStop(0.18, 'rgba(255,226,140,.6)'); q.addColorStop(1, 'rgba(255,190,120,0)'); g.fillStyle = q; g.fillRect(0, 0, W, hy); circ(g, sx, sy, 19 * S, '#fff6cf')
  for (const [a, b, w] of [[0.38, 0.22, 60], [0.05, 0.36, 46], [0.82, 0.14, 54]]) { g.globalAlpha = 0.5; const x = W * a, y = hy * b; ell(g, x, y, w * S, 7 * S, '#ffd3c4'); ell(g, x + 16 * S, y - 6 * S, w * 0.5 * S, 7 * S, '#ffe3d2') } g.globalAlpha = 1
  montes(g, W, hy, 62 * S, '#8b78ae', 3); montes(g, W, hy, 38 * S, '#6b6a9e', 9)
  for (let i = 0; i < 13; i++) pino(g, W * (i / 12), hy + 2, (0.42 + r.next() * 0.22) * S, false, ['#3c5a72', '#47687e', '#52768a'])
  // edificio
  g.save(); g.translate(W * 0.5, hy); g.scale(S, S)
  box(g, -128, -64, 256, 66, 2, '#f0d9b4'); g.fillStyle = 'rgba(160,90,60,.16)'; g.fillRect(-128, -20, 256, 20); g.fillStyle = '#c98f5e'; g.fillRect(-128, -6, 256, 8)
  poly(g, [[-138, -62], [-126, -82], [126, -82], [138, -62]], '#b5523c'); g.strokeStyle = '#8e3c2b'; g.lineWidth = 2; for (let i = -12; i <= 12; i++) line(g, i * 10.2, -80, i * 11.1, -63, '#9b4431', 2)
  g.fillStyle = '#f6fbff'; g.beginPath(); g.moveTo(-128, -80); g.lineTo(-122, -87); g.lineTo(122, -87); g.lineTo(128, -80); for (let i = 12; i >= -12; i--) g.quadraticCurveTo(i * 10.4 + 5, -70 - (i % 3) * 3, i * 10.4, -78); g.fill()
  for (const k of [-104, -72, 72, 104]) { box(g, k - 12, -48, 24, 26, 3, '#7a4a34'); box(g, k - 9.5, -45.5, 19, 21, 2, k === -72 ? '#ffe28a' : '#5b7096'); line(g, k, -45, k, -25, '#7a4a34', 2); line(g, k - 9, -35, k + 9, -35, '#7a4a34', 2); box(g, k - 14, -23, 28, 4, 1, '#fff') }
  // pabellón de la entrada con el letrero
  box(g, -45, -92, 90, 94, 2, '#f7e6c6'); poly(g, [[-52, -90], [0, -120], [52, -90]], '#b5523c'); poly(g, [[-46, -95], [0, -122], [46, -95], [34, -93], [22, -97], [8, -94], [-6, -98], [-20, -94], [-34, -96]], '#f6fbff')
  box(g, -40, -84, 80, 25, 4, '#8a1c2a'); word(g, 'TODO POR', 0, -78.5, 7, '#ffe9a8'); word(g, 'LA PIÑITA', 0, -65.5, 11.5, '#ffd23f')
  g.fillStyle = '#6b3a26'; g.beginPath(); g.moveTo(-21, 2); g.lineTo(-21, -32); g.arc(0, -32, 21, Math.PI, 0); g.lineTo(21, 2); g.fill(); g.fillStyle = '#3c4d70'; g.beginPath(); g.moveTo(-17, 2); g.lineTo(-17, -31); g.arc(0, -31, 17, Math.PI, 0); g.lineTo(17, 2); g.fill(); g.fillStyle = '#ffcf7a'; g.globalAlpha = 0.5; g.fillRect(-17, -14, 34, 16); g.globalAlpha = 1
  // pancarta de Nochevieja medio caída
  g.save(); g.translate(-124, -60); g.rotate(0.2); box(g, 0, 0, 76, 17, 2, '#fff'); word(g, 'FELIZ 2027', 38, 9, 11.5, '#d6283b'); for (let i = 0; i < 5; i++) star(g, 8 + i * 15, 15, 2.4, ['#ffd23f', '#3fa7d6', '#ff70a6'][i % 3]); g.restore(); line(g, -124, -60, -120, -52, '#8a5a3c', 1.5)
  const L = ['#ff5a6e', '#ffe066', '#7dffb0', '#7fd3ff']; g.strokeStyle = '#3d3450'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(48, -64); g.quadraticCurveTo(88, -48, 128, -62); g.stroke(); for (let i = 0; i < 8; i++) { const t = (i + 0.5) / 8; circ(g, 48 + 80 * t, -64 + 2 * t + 24 * t * (1 - t) + 3, 2.6, L[i % 4]) }
  g.restore()
  caseta(g, W * 0.93, hy + 8, 0.8 * S)
  // patio
  g.fillStyle = vert(g, hy, H, [[0, '#dcb597'], [0.25, '#c9a893'], [1, '#a48c8e']]); g.fillRect(0, hy, W, H - hy)
  g.fillStyle = 'rgba(255,224,170,.35)'; poly(g, [[0, hy], [W * 0.5, hy], [W * 0.95, H], [0, H]], 'rgba(255,226,170,.2)')
  g.strokeStyle = 'rgba(90,60,70,.16)'; g.lineWidth = 1.4; for (let i = 1; i < 7; i++) { const y = hy + (H - hy) * (i / 7) ** 1.5; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke() } for (let i = -7; i <= 7; i++) { g.beginPath(); g.moveTo(W / 2 + i * 26 * S, hy); g.lineTo(W / 2 + i * 92 * S, H); g.stroke() }
  for (const s of [-1, 1]) poly(g, [[W / 2 + s * W * 0.36, hy + 14], [W / 2 + s * W * 0.375, hy + 14], [W / 2 + s * W * 0.52, H], [W / 2 + s * W * 0.485, H]], 'rgba(255,235,150,.75)')
  // nieve arrinconada y restos de la fiesta
  for (const [x, y, w] of [[0, hy + 6, 58], [W, hy + 10, 70], [0, H * 0.86, 30], [W, H * 0.8, 26]]) { ell(g, x, y + 3, w * S, 11 * S, 'rgba(90,80,130,.25)'); ell(g, x, y, w * S, 10 * S, '#f4f8ff') }
  for (let i = 0; i < 90; i++) { const x = r.next() * W, y = hy + 12 + r.next() * (H - hy - 14), k = 0.6 + (y - hy) / (H - hy); g.save(); g.translate(x, y); g.rotate(r.next() * 6); g.globalAlpha = 0.8; g.fillStyle = ['#ff5a6e', '#ffe066', '#7fd3ff', '#7dffb0', '#fff', '#ff9adf'][i % 6]; g.fillRect(-2 * k, -1.2 * k, 4 * k, 2.4 * k); g.restore() } g.globalAlpha = 1
  for (const [a, b, c] of [[0.05, 0.42, '#ff70a6'], [0.95, 0.56, '#3fa7d6'], [0.03, 0.93, '#7dffb0'], [0.96, 0.95, '#ffd23f']]) { const x = W * a, y = hy + (H - hy) * b; g.strokeStyle = c; g.lineWidth = 2.6; g.beginPath(); for (let i = 0; i < 26; i++) g.lineTo(x + (i - 13) * 1.7, y + Math.sin(i * 1.1) * 4); g.stroke() }
  if (mastil && m.pole) paintMastil(g, m.pole)
}
export function paintMastil(g, [x, y0, y1]) { ell(g, x, y1 + 2, 17, 5, 'rgba(40,30,60,.3)'); box(g, x - 12, y1 - 7, 24, 9, 2, '#d8cfc6'); box(g, x - 8, y1 - 13, 16, 8, 2, '#efe8e0'); line(g, x, y1 - 10, x, y0, '#eef2f7', 4.4); line(g, x + 1.2, y1 - 10, x + 1.2, y0, '#aab4c4', 1.4); circ(g, x, y0 - 3, 4.6, '#ffd23f') }

// ---------- la pista americana (fase 2) ----------
export function paintMonte(g, W, H) { // telón de fondo
  g.fillStyle = vert(g, 0, H, [[0, '#6f9fe0'], [0.6, '#ffd6ad'], [1, '#fff1cc']]); g.fillRect(0, 0, W, H); const S = Math.min(1.35, W / 375)
  circ(g, W * 0.8, H * 0.36, 15 * S, '#fff8d8'); g.globalAlpha = 0.28; circ(g, W * 0.8, H * 0.36, 27 * S, '#fff8d8'); g.globalAlpha = 1
  montes(g, W, H, H * 0.62, '#a5a9d2', 5); montes(g, W, H, H * 0.4, '#8398b8', 14); const r = makeRng(8)
  for (let i = 0; i < 16; i++) pino(g, (W * i) / 15, H + 2, (0.5 + r.next() * 0.35) * S, true)
  // tiendas de campaña y pancarta de la salida
  for (const [a, c1, c2] of [[0.3, '#7d9150', '#5e7038'], [0.47, '#8d9a58', '#6a7a40']]) { const x = W * a; poly(g, [[x - 30 * S, H], [x - 2 * S, H - 32 * S], [x + 8 * S, H - 32 * S], [x + 36 * S, H]], c2); poly(g, [[x - 30 * S, H], [x - 2 * S, H - 32 * S], [x + 22 * S, H]], c1); poly(g, [[x - 11 * S, H], [x - 2 * S, H - 28 * S], [x + 6 * S, H]], '#3a3f28') }
}
export function paintCalle(w, h, dpr, i) { // una calle: trozo que se repite
  const c = document.createElement('canvas'); c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); const g = c.getContext('2d', { alpha: false }); g.scale(dpr, dpr); const r = makeRng(60 + i), top = h * 0.5
  g.fillStyle = vert(g, 0, top, [[0, '#7fae6c'], [1, '#8fbc72']]); g.fillRect(0, 0, w, top + 1); g.fillStyle = vert(g, top, h, [[0, '#d9a86e'], [0.2, '#c48f58'], [1, '#a87446']]); g.fillRect(0, top, w, h - top)
  const put = (f) => (x) => { f(x); f(x - w); f(x + w) } // sin costura al repetir
  for (let k = 0; k < 9; k++) { const x = (w * (k + r.next() * 0.6)) / 9; const y = 4 + r.next() * top * 0.4, a = 18 + r.next() * 22, b = 4 + r.next() * 4; put((q) => ell(g, q, y, a, b, 'rgba(255,255,255,.72)'))(x) }
  for (let k = 0; k < 34; k++) { const x = r.next() * w, y = 5 + r.next() * (top - 8); put((q) => { for (const d of [-1, 0, 1]) line(g, q + d * 2.4, y, q + d * 4.4, y - 7 + Math.abs(d) * 2, ['#5f9455', '#a8cf84', '#6fa35c'][k % 3], 1.5) })(x) }
  g.fillStyle = '#8d5f38'; g.beginPath(); g.moveTo(0, top); for (let k = 0; k <= 24; k++) g.lineTo((w * k) / 24, top + (k % 24 ? Math.sin(k * 2.3) * 1.6 : 0)); g.lineTo(w, top + 4); g.lineTo(0, top + 4); g.fill()
  for (let k = 0; k < 26; k++) { const x = r.next() * w, y = top + 9 + r.next() * (h - top - 14), a = 2 + r.next() * 5; put((q) => ell(g, q, y, a, a * 0.5, k % 3 ? 'rgba(110,70,40,.4)' : 'rgba(255,226,180,.45)'))(x) }
  for (let k = 0; k < 5; k++) { const x = r.next() * w, y = h - 10 - r.next() * (h - top - 26); put((q) => { ell(g, q, y, 5, 2.4, 'rgba(90,55,30,.35)'); ell(g, q + 13, y + 5, 5, 2.4, 'rgba(90,55,30,.35)') })(x) }
  box(g, -4, h - 5, w + 8, 6, 0, '#7a4f30'); for (let k = 0; k < 6; k++) { const x = (w * (k + 0.5)) / 6; line(g, x, h - 1, x, h - 11, '#f3ead6', 4); line(g, x, h - 8, x, h - 10, '#d6283b', 4) }
  g.strokeStyle = '#f3ead6'; g.lineWidth = 1.4; for (let k = 0; k < 6; k++) { const x0 = (w * (k - 0.5)) / 6; g.beginPath(); g.moveTo(x0, h - 9); g.quadraticCurveTo(x0 + w / 12, h - 4, x0 + w / 6, h - 9); g.stroke() }
  return c
}
// Obstáculos: (x, y) = centro en el suelo. Se saltan todos menos la alambrada, que se pasa por debajo.
export const OBST = { valla: { w: 26, h: 27 }, tronco: { w: 34, h: 22 }, charco: { w: 52, h: 5 }, ruedas: { w: 34, h: 25 }, cotillon: { w: 40, h: 20 }, alambre: { w: 86, h: 0 } }
export function drawObst(g, k, x, y, s, t = 0) {
  g.save(); g.translate(x, y); g.scale(s, s)
  if (k !== 'charco') ell(g, 0, 1, OBST[k].w * 0.62, 5, 'rgba(50,30,20,.3)')
  if (k === 'valla') { for (const d of [-9, 9]) box(g, d - 3, -29, 6, 31, 1.5, '#8a5a36'); for (const b of [-26, -14]) { box(g, -15, b, 30, 9, 2, '#fff'); g.save(); rr(g, -15, b, 30, 9, 2); g.clip(); for (let i = -2; i < 4; i++) poly(g, [[i * 11, b], [i * 11 + 6, b], [i * 11 + 1, b + 9], [i * 11 - 5, b + 9]], '#d6283b'); g.restore() } }
  if (k === 'tronco') { box(g, -20, -22, 36, 21, 10, '#7a4c2e'); box(g, -18, -20, 32, 6, 3, '#96643f'); for (const a of [-12, -2, 6]) line(g, a, -9, a + 6, -9, '#5a3520', 1.8); ell(g, 14, -11, 8, 11, '#e0b27c'); g.strokeStyle = '#a8743f'; g.lineWidth = 1.4; for (const q of [0.72, 0.44, 0.18]) { g.beginPath(); g.ellipse(14, -11, 8 * q, 11 * q, 0, 0, TAU); g.stroke() } ell(g, -8, -21, 9, 3.4, '#fff') }
  if (k === 'charco') { ell(g, 0, 3, 32, 8.5, '#6d4527'); ell(g, 0, 2, 28, 6.5, '#8a5a34'); ell(g, -5, 1, 17, 3, '#a97548'); const q = (Math.max(0, t) * 0.8) % 1; g.strokeStyle = `rgba(255,232,196,${0.7 * (1 - q)})`; g.lineWidth = 1.4; g.beginPath(); g.ellipse(7, 2, 3 + q * 13, 1 + q * 3, 0, 0, TAU); g.stroke() }
  if (k === 'ruedas') { for (const [a, b] of [[-9, -8], [9, -8], [0, -20]]) { ell(g, a, b, 12.5, 8.5, '#2a2a33'); ell(g, a, b - 1.5, 7, 4, '#5a5a68'); ell(g, a, b - 0.5, 5, 2.6, '#15151b') } ell(g, 0, -27, 8, 2.4, '#fff') }
  if (k === 'cotillon') { ell(g, 0, -6, 23, 9, '#d6283b'); ell(g, -9, -11, 10, 8, '#ffd23f'); ell(g, 10, -10, 11, 8, '#3fa7d6'); poly(g, [[-7, -9], [4, -27], [11, -8]], '#ff70a6'); circ(g, 4, -27, 3.4, '#fff'); line(g, -18, -10, -25, -22, '#7dffb0', 3.4); circ(g, -25, -23, 3, '#ffe066'); g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); for (let i = 0; i < 13; i++) g.lineTo(-14 + i * 2.6, -4 + Math.sin(i * 1.3) * 3); g.stroke() }
  if (k === 'alambre') { for (const d of [-40, 0, 40]) { line(g, d, 1, d, -42, '#6a452b', 5); line(g, d - 1, 0, d - 1, -41, '#8f6340', 2) } for (const b of [-40, -32]) { line(g, -42, b, 42, b, '#5c6676', 2); for (let i = -4; i <= 4; i++) { line(g, i * 10 - 3, b - 3.6, i * 10 + 3, b + 3.6, '#8792a6', 1.6); line(g, i * 10 + 3, b - 3.6, i * 10 - 3, b + 3.6, '#8792a6', 1.6) } } box(g, -15, -57, 30, 14, 3, '#ffd23f'); poly(g, [[-5, -53], [5, -53], [0, -46]], INK) }
  g.restore()
}
export function drawChurro(g, x, y, s, t) { g.save(); g.translate(x, y); g.scale(s, s); g.globalAlpha = 0.3; circ(g, 0, 0, 17 + Math.sin(t * 6) * 1.5, '#fff3b0'); g.globalAlpha = 1; g.rotate(Math.sin(t * 3) * 0.18); g.strokeStyle = '#a8641f'; g.lineWidth = 7.4; g.lineCap = 'round'; const p = () => { g.beginPath(); g.moveTo(-5, 11); g.bezierCurveTo(-15, -8, -4, -15, 0, -12); g.bezierCurveTo(13, -8, 6, 6, -5, 2); g.stroke() }; p(); g.strokeStyle = '#e8a44c'; g.lineWidth = 4.6; p(); g.strokeStyle = '#ffd592'; g.lineWidth = 1.2; p(); for (const [a, b] of [[-8, -3], [0, -12], [7, -4], [-4, 7]]) circ(g, a, b, 0.9, '#fff'); g.restore() }

// ---------- el campo de batalla (fase 3) ----------
export function paintBatalla(g, m) { // m = { W, H, hz (horizonte), tr (borde de la trinchera) }
  const { W, H, hz, tr } = m, S = Math.min(1.35, W / 375), r = makeRng(12)
  g.fillStyle = vert(g, 0, hz, [[0, '#4d8fe0'], [0.65, '#a9d8ff'], [1, '#eef8ff']]); g.fillRect(0, 0, W, hz + 8)
  for (const [a, b, w] of [[0.16, 0.25, 40], [0.62, 0.16, 50], [0.92, 0.42, 34]]) { const x = W * a, y = hz * b; for (const [p, q, z] of [[0, 0, 1], [-0.6, 4, 0.7], [0.62, 4, 0.75], [0.15, -8, 0.7]]) ell(g, x + p * w * S, y + q * S, w * 0.6 * z * S, 11 * z * S, '#fff') }
  montes(g, W, hz, 58 * S, '#a9bfe2', 21); montes(g, W, hz, 34 * S, '#8fa9d2', 6)
  for (let i = 0; i < 15; i++) pino(g, (W * i) / 14, hz + 4, (0.44 + r.next() * 0.26) * S)
  // fuerte de cajas de cartón
  g.save(); g.translate(W / 2, hz + 10); g.scale(S, S); const caja = (x, y, w, h, c = '#d3a066', t) => { box(g, x, y - h, w, h, 2, c); g.fillStyle = 'rgba(90,50,20,.18)'; g.fillRect(x + w * 0.78, y - h, w * 0.22, h); g.fillStyle = 'rgba(255,240,200,.75)'; g.fillRect(x + w * 0.42, y - h, w * 0.15, h); line(g, x + 1, y - h + 1, x + w - 1, y - h + 1, '#f0c890', 2); if (t) word(g, t, x + w / 2, y - h / 2, Math.min(8, w / t.length * 1.5), '#7a4a22', 'system-ui') }
  caja(-150, 0, 46, 34); caja(-106, 0, 40, 40, '#c8935a', 'FRÁGIL'); caja(-138, -34, 40, 30, '#dcac74'); caja(104, 0, 46, 36, '#c8935a'); caja(66, 0, 40, 32, '#d3a066', '↑ ARRIBA'); caja(92, -34, 42, 28, '#dcac74', 'TURRÓN'); caja(-66, 0, 30, 24, '#dcac74'); caja(38, 0, 30, 26, '#dcac74')
  for (const [x, c] of [[-118, '#8a1c2a'], [114, '#8a1c2a']]) { line(g, x, -62, x, -92, '#6a452b', 3); poly(g, [[x, -92], [x + 30, -84], [x, -76]], c); word(g, '½', x + 10, -84, 10, '#ffe9a8') }
  g.restore()
  // nieve
  g.fillStyle = vert(g, hz, H, [[0, '#dfeaf8'], [0.35, '#f6faff'], [1, '#cfdcf0']]); g.fillRect(0, hz + 6, W, H)
  for (let i = 0; i < 24; i++) { const y = hz + 16 + (tr - hz - 26) * r.next(), k = 0.4 + (y - hz) / (tr - hz); ell(g, r.next() * W, y, (26 + r.next() * 44) * k * S, (4 + r.next() * 4) * k, i % 2 ? 'rgba(150,175,215,.3)' : 'rgba(255,255,255,.9)') }
  for (let i = 0; i < 7; i++) { const y = hz + 34 + (tr - hz - 74) * r.next(), k = 0.5 + 0.7 * (y - hz) / (tr - hz), x = r.next() * W; ell(g, x, y, 20 * k * S, 7 * k * S, '#a9bcdc'); ell(g, x, y + 2 * k, 15 * k * S, 4.4 * k * S, '#8a9fc6'); ell(g, x, y - 5 * k * S, 22 * k * S, 3 * k * S, '#fff') }
  g.strokeStyle = 'rgba(120,145,190,.35)'; g.lineWidth = 5; for (const d of [-7, 7]) { g.beginPath(); g.moveTo(0, m.ty + d * 0.5); g.quadraticCurveTo(W / 2, m.ty + 8 + d * 0.5, W, m.ty + d * 0.5); g.stroke() } // rodadas del tanque
}
export function sacos(g, W, y, H, S) { // parapeto: va por delante de la tropa
  g.fillStyle = vert(g, y, H, [[0, '#8f7552'], [1, '#5f4a34']]); g.fillRect(0, y + 8, W, H - y); const w = 46 * S, h = 17 * S
  for (let f = 0; y + f * h * 0.86 < H + h; f++) for (let i = -1; i < W / w + 1; i++) { const x = i * w + (f % 2) * w * 0.5 + w / 2, yy = y + f * h * 0.86 + 5; ell(g, x, yy + 3, w * 0.52, h * 0.56, 'rgba(50,34,20,.55)'); ell(g, x, yy, w * 0.51, h * 0.52, ['#c9ab7a', '#bb9c6b', '#d3b685'][(i + f * 2 + 30) % 3]); ell(g, x - w * 0.1, yy - h * 0.16, w * 0.3, h * 0.18, 'rgba(255,244,214,.4)'); line(g, x + w * 0.4, yy - 2, x + w * 0.46, yy + 2, '#7d623f', 2) }
  for (let i = 0; i < W / w + 1; i++) ell(g, i * w, y - 1.5, w * 0.38, 3.6 * S, '#fff')
}
// Cañón de la compañía, visto desde atrás y un poco de lado. a = ángulo; k = retroceso 0..1
export function drawCanon(g, x, y, s, a, k, roscon) {
  g.save(); g.translate(x, y); g.scale(s, s); ell(g, 0, 8, 40, 9, 'rgba(30,20,10,.4)')
  g.save(); g.translate(0, -12); g.rotate(a); g.translate(0, k * 13)
  g.fillStyle = '#33482a'; g.beginPath(); g.moveTo(-14, 12); g.lineTo(-11, -48); g.lineTo(11, -48); g.lineTo(14, 12); g.fill(); g.fillStyle = '#5d7a44'; g.beginPath(); g.moveTo(-9, 12); g.lineTo(-7, -46); g.lineTo(-1, -46); g.lineTo(-1, 12); g.fill()
  for (const b of [-34, -12]) { box(g, -13.5, b, 27, 5, 2, '#c60b1e'); g.fillStyle = '#ffc400'; g.fillRect(-13.5, b + 1.5, 27, 2) }
  box(g, -14.5, -54, 29, 9, 4, '#7c9a5c'); ell(g, 0, -53, 10.5, 3.6, '#141a10'); if (roscon) { ell(g, 0, -56, 10, 5, '#e09a3c'); ell(g, 0, -57, 4, 2, '#7a4a1c'); circ(g, -6, -57, 1.6, '#e0283f'); circ(g, 6, -56, 1.6, '#4fd08a') }
  g.restore()
  for (const d of [-1, 1]) { g.save(); g.translate(d * 25, -3); circ(g, 0, 0, 16.5, '#3a2718'); circ(g, 0, 0, 13, '#a87a4a'); circ(g, 0, 0, 9.5, '#6a4a2c'); for (let i = 0; i < 4; i++) { const q = (i * Math.PI) / 4; line(g, Math.cos(q) * 11, Math.sin(q) * 11, -Math.cos(q) * 11, -Math.sin(q) * 11, '#a87a4a', 2.6) } circ(g, 0, 0, 3.6, '#ffd23f'); g.restore() }
  box(g, -14, -10, 28, 17, 5, '#4d6a38'); star(g, 0, -1.5, 6, '#ffd23f'); g.restore()
}
export function drawPolvoron(g, x, y, r, rot, roscon) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(r / 10, r / 10)
  if (roscon) { g.strokeStyle = '#9a5a1c'; g.lineWidth = 9; g.beginPath(); g.ellipse(0, 0, 11, 9, 0, 0, TAU); g.stroke(); g.strokeStyle = '#eeb052'; g.lineWidth = 6.5; g.beginPath(); g.ellipse(0, -0.8, 11, 9, 0, 0, TAU); g.stroke(); for (let i = 0; i < 8; i++) { const a = i * 0.785; circ(g, Math.cos(a) * 11, Math.sin(a) * 9 - 1, 2, ['#e0283f', '#4fd08a', '#fff', '#ff9a2b'][i % 4]) } } else { box(g, -7, -5, 14, 10, 3, '#fff'); for (const d of [-1, 1]) { poly(g, [[d * 6, 0], [d * 13, -5], [d * 12, 0], [d * 13, 5]], '#e7edf6'); g.fillStyle = '#d6283b'; g.fillRect(d * 5 - 1, -5, 2, 10) } word(g, 'P', 0, 0.5, 8, '#d6283b') }
  g.restore()
}
// Elfo de refuerzo que asoma detrás de su montón de nieve. up 0..1; cinta = viene a arreglar el tanque
export function drawElfo(g, x, y, s, up, t, { cinta, mal, i = 0 } = {}) {
  g.save(); g.translate(x, y); g.scale(s, s); g.save(); g.beginPath(); g.rect(-40, -90, 80, 91); g.clip(); g.translate(Math.sin(t * 5 + i) * 1.5 * up, (1 - up) * 58); if (mal) g.rotate(0.35)
  const c = ['#2f8a4e', '#2a7a8a', '#8a3a7a'][i % 3]; box(g, -13, -28, 26, 32, 8, c); g.fillStyle = '#ffd23f'; g.fillRect(-13, -12, 26, 4)
  for (const d of [-1, 1]) poly(g, [[d * 13, -42], [d * 26, -50], [d * 13, -34]], '#f0c09a'); circ(g, 0, -40, 15, '#f6cfac'); poly(g, [[-16, -44], [2, -76], [16, -44]], c); circ(g, 2, -76, 4.5, '#fff'); box(g, -17, -49, 34, 7, 3.5, '#fff')
  if (mal) { for (const d of [-6, 6]) { line(g, d - 3, -41, d + 3, -35, INK, 2); line(g, d + 3, -41, d - 3, -35, INK, 2) } } else { circ(g, -5.5, -38, 2.4, INK); circ(g, 5.5, -38, 2.4, INK); line(g, -9, -43.5, -3, -41.5, INK, 1.8); line(g, 9, -43.5, 3, -41.5, INK, 1.8) } g.strokeStyle = '#7a2e1e'; g.lineWidth = 2; g.beginPath(); g.arc(0, mal ? -26 : -32, 4, mal ? Math.PI * 1.15 : 0.2, mal ? Math.PI * 1.85 : 2.9); g.stroke()
  if (cinta) { line(g, 12, -22, 21, -46, c, 6); circ(g, 22, -52, 10.5, '#c98a3c'); circ(g, 22, -52, 7.5, '#e8b468'); circ(g, 22, -52, 4, '#fff') } else { line(g, 12, -22, 21, -40, c, 6); circ(g, 22, -45, 8, '#fff'); circ(g, 20, -47, 3, '#e6f0fb') }
  g.restore(); ell(g, 0, 1, 30, 10, '#c4d3ea'); ell(g, 0, -3, 28, 10, '#fff'); ell(g, -8, -6, 12, 5, '#f3f8ff'); g.restore()
}
export function drawBola(g, x, y, r, t) { ell(g, x, y, r, r, '#b4c8e6'); circ(g, x - r * 0.08, y - r * 0.08, r * 0.92, '#fff'); circ(g, x - r * 0.3, y - r * 0.32, r * 0.34, '#f0f7ff'); g.save(); g.translate(x, y); g.rotate(t * 5); for (const [a, b, q] of [[0.4, 0.2, 0.12], [-0.3, 0.4, 0.1], [0.1, -0.5, 0.09]]) circ(g, a * r, b * r, q * r, '#c6d6ee'); g.restore() }

// El becario: elfo verde de media jornada. mood: risa | furia | mareo | llanto
export function drawBecario(g, x, y, s, t, mood = 'risa', { calzon = false } = {}) {
  g.save(); g.translate(x, y); g.scale(s, s); const dz = mood === 'mareo', sad = mood === 'llanto'
  g.fillStyle = '#12283a'; g.beginPath(); g.moveTo(-15, -30); g.quadraticCurveTo(-22, -12, -20, 2); g.lineTo(20, 2); g.quadraticCurveTo(22, -12, 15, -30); g.fill(); line(g, -7, -30, -2, -17, '#c81d2e', 1.5); line(g, 7, -30, 2, -17, '#c81d2e', 1.5); box(g, -9.5, -18, 19, 12, 2, '#fff'); word(g, 'BECARIO', 0, -14.5, 4, '#123', 'system-ui'); word(g, '½ JORNADA', 0, -9.5, 3.1, '#c81d2e', 'system-ui')
  const w = Math.sin(t * (mood === 'furia' ? 16 : 6)) * 5
  if (calzon) { line(g, 13, -26, 24, -50, '#12283a', 6); circ(g, 25, -52, 3.6, '#4f8a68'); line(g, 25, -44, 28, -92, '#8a5a36', 3); g.save(); g.translate(28, -90); g.rotate(Math.sin(t * 7) * 0.12); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, 0); g.lineTo(36, 1); g.lineTo(38, 24); g.lineTo(23, 24); g.lineTo(18, 14); g.lineTo(13, 24); g.lineTo(-1, 23); g.fill(); g.strokeStyle = '#c4cfe0'; g.lineWidth = 1.3; g.stroke(); for (const [a, b] of [[8, 9], [28, 9], [6, 18], [31, 18]]) { circ(g, a, b, 2, '#ff5a6e'); circ(g, a - 1.4, b - 1.4, 1.2, '#ff5a6e'); circ(g, a + 1.4, b - 1.4, 1.2, '#ff5a6e') } g.restore() } else { line(g, 14, -26, 25, -36 + w, '#12283a', 6); circ(g, 26, -39 + w, 3.8, '#4f8a68') }
  line(g, -14, -26, -25, (mood === 'furia' ? -40 : -20) - w, '#12283a', 6); circ(g, -26, (mood === 'furia' ? -43 : -18) - w, 3.8, '#4f8a68')
  const h = -46 + Math.sin(t * 2.3); g.fillStyle = '#3d7558'; for (const d of [-1, 1]) { g.beginPath(); g.moveTo(d * 15, h - 4); g.quadraticCurveTo(d * 27, h - 15, d * 33, h - 12 + (dz || sad ? 7 : 0)); g.quadraticCurveTo(d * 27, h + 1, d * 15, h + 5); g.fill() }
  ell(g, 0, h, 19, 17, '#4f8a68'); ell(g, -5, h - 6, 9, 6, 'rgba(255,255,255,.12)')
  const p = Math.sin(t * 2.3) * 2; g.fillStyle = '#b3263a'; g.beginPath(); g.moveTo(-20, h - 8); g.quadraticCurveTo(-14, h - 34, 4, h - 40); g.quadraticCurveTo(19, h - 41, 26, h - 26 + p); g.quadraticCurveTo(16, h - 31, 12, h - 26); g.quadraticCurveTo(19, h - 17, 20, h - 8); g.fill(); box(g, -22, h - 13, 44, 8, 4, '#7f8fb8'); circ(g, 27, h - 24 + p, 3.6, '#c9952e')
  if (mood !== 'llanto') { g.save(); g.translate(0, h - 14); g.rotate(-0.06); box(g, -17, -7, 34, 9, 3, '#5a4a2c'); ell(g, 0, -7, 15, 8, '#d3a066'); line(g, 0, -15, 0, -7, '#f0d9a8', 5); g.restore() } // casco de caja
  if (dz) { for (const d of [-7, 7]) { g.strokeStyle = '#0a0a12'; g.lineWidth = 1.5; g.beginPath(); for (let a = 0; a < 12; a += 0.5) g.lineTo(d + Math.cos(a + t * 8) * a * 0.45, h + 1 + Math.sin(a + t * 8) * a * 0.45); g.stroke() } } else for (const d of [-7, 7]) { ell(g, d, h + 1, 5, 6, '#fffdf2'); circ(g, d, h + 2, 2.4, '#0a0a12'); circ(g, d + 0.9, h + 1, 0.8, '#fff'); if (mood === 'furia') line(g, d * 1.75, h - 8, d * 0.4, h - 4.5, '#12271f', 2.2); if (sad) { line(g, d * 1.75, h - 5, d * 0.45, h - 8, '#12271f', 2); const k = (t * 1.5 + d) % 1; ell(g, d * 1.3, h + 7 + Math.abs(k) * 10, 1.8, 2.8, '#8fd3ff') } }
  ell(g, 0, h + 5, 3, 2.4, '#5f9a78'); g.strokeStyle = '#0a1410'; g.lineWidth = 1.8
  if (mood === 'risa') { g.fillStyle = '#0a1410'; g.beginPath(); g.arc(0, h + 8.5, 6, 0, Math.PI); g.fill(); g.fillStyle = '#fff'; g.fillRect(-4.5, h + 8.5, 9, 1.8) } else if (mood === 'furia') { ell(g, 0, h + 11, 5.5, 3.6, '#0a1410'); g.fillStyle = '#fff'; g.fillRect(-4, h + 8.2, 8, 1.8) } else { g.beginPath(); g.arc(0, h + 14, 4.5, Math.PI * 1.15, Math.PI * 1.85); g.stroke() }
  g.restore()
}

// Tanque de cartón: (x, y) = suelo. daño 0..3 (piezas que ya ha perdido); a = giro del tubo; carga 0..1
export const PIEZAS = [[-52, -34], [52, -34], [0, -74], [-24, -26], [26, -28]] // sitios de la diana, en unidades del tanque
function hull(g, d) {
  const C = '#d3a066', D = '#b98449', L = '#ecc48e'
  // ruedas: latas de polvorones
  for (const a of [-58, -29, 0, 29, 58]) { circ(g, a, -11, 13.5, '#3a2718'); circ(g, a, -11, 11, a % 58 ? '#c8d2de' : '#d6283b'); circ(g, a, -11, 7, a % 58 ? '#eef3f8' : '#ffd23f'); circ(g, a, -11, 2.4, '#3a2718') }
  g.strokeStyle = '#4a3424'; g.lineWidth = 5; rr(g, -74, -27, 148, 29, 14); g.stroke(); g.fillStyle = '#4a3424'; for (let i = -7; i <= 7; i++) g.fillRect(i * 9.5 - 2, 0, 4, 4)
  // caja grande
  poly(g, [[-76, -26], [-66, -56], [66, -56], [76, -26]], C); poly(g, [[40, -26], [38, -56], [66, -56], [76, -26]], D); line(g, -66, -56, 66, -56, L, 3); g.fillStyle = 'rgba(255,244,214,.8)'; g.fillRect(-7, -56, 13, 30)
  word(g, 'MUY FRÁGIL', -36, -40, 9.5, '#8a1c2a'); g.save(); g.translate(28, -40); for (const k of [-6, 6]) { poly(g, [[k - 5, -1], [k, -9], [k + 5, -1]], '#7a4a22'); g.fillStyle = '#7a4a22'; g.fillRect(k - 1.5, -2, 3, 8) } g.fillRect(-12, 8, 24, 2); g.restore()
  if (d < 1) { poly(g, [[-88, -28], [-84, -46], [-68, -48], [-72, -26]], L); poly(g, [[88, -28], [84, -46], [68, -48], [72, -26]], D) } else { g.fillStyle = '#4a3020'; g.beginPath(); g.moveTo(-70, -44); g.lineTo(-62, -53); g.lineTo(-56, -44); g.lineTo(-49, -50); g.lineTo(-52, -34); g.lineTo(-60, -30); g.fill(); for (const [a, b] of [[62, -42], [-22, -31]]) { g.save(); g.translate(a, b); g.rotate(0.6); box(g, -11, -3, 22, 6, 1, 'rgba(255,250,225,.9)'); g.rotate(1.5); box(g, -11, -3, 22, 6, 1, 'rgba(255,250,225,.9)'); g.restore() } }
  if (d > 1) { g.fillStyle = '#4a3020'; g.beginPath(); g.moveTo(44, -54); g.lineTo(38, -42); g.lineTo(46, -40); g.lineTo(42, -30); g.lineTo(58, -36); g.lineTo(56, -46); g.lineTo(62, -54); g.fill() }
  g.save(); g.translate(-70, -57); for (let i = 0; i < 9; i++) circ(g, i * 17, 2 + (i % 2) * 2, 2.8, ['#ff5a6e', '#ffe066', '#7dffb0', '#7fd3ff'][i % 4]); g.restore()
}
function torre(g, d) { // caja de arriba, sin tubo
  const C = '#dcac74'; box(g, -33, -86, 66, 31, 3, C); g.fillStyle = 'rgba(90,50,20,.2)'; g.fillRect(20, -86, 13, 31); g.fillStyle = 'rgba(255,244,214,.8)'; g.fillRect(-5, -86, 10, 31); line(g, -32, -85, 32, -85, '#f4d3a2', 2.6)
  if (d < 2) { poly(g, [[-33, -85], [-46, -96], [-20, -96], [-8, -85]], '#ecc48e'); poly(g, [[33, -85], [46, -96], [20, -96], [8, -85]], '#c8935a') } else { g.fillStyle = '#4a3020'; g.beginPath(); g.moveTo(-31, -84); g.lineTo(-20, -80); g.lineTo(-26, -72); g.lineTo(-14, -70); g.lineTo(-29, -62); g.fill(); g.save(); g.translate(14, -70); g.rotate(-0.5); box(g, -12, -3, 24, 6, 1, 'rgba(255,250,225,.9)'); g.restore() }
  word(g, 'REGALOS', -18, -71, 6.5, '#7a4a22', 'system-ui')
}
export function makeTanque(dpr, S) {
  const cache = {}, W = 200, H = 116, z = dpr * S
  const part = (id, f, d) => (cache[id + d] ||= (() => { const c = document.createElement('canvas'); c.width = Math.ceil(W * z); c.height = Math.ceil(H * z); const g = c.getContext('2d'); g.scale(z, z); g.translate(W / 2, H - 8); f(g, d); return c })())
  return (g, x, y, s, t, { d = 0, tubo = 0, carga = 0, mood = 'risa', retro = 0, golpe = 0, conBecario = true } = {}) => {
    g.save(); g.translate(x, y); g.scale(s, s); ell(g, 0, 3, 88, 10, 'rgba(60,85,130,.35)'); g.translate(Math.sin(t * 34) * golpe * 3, Math.sin(t * 21) * 0.7)
    if (conBecario) drawBecario(g, 0, -82, 0.92, t, mood)
    const put = (c) => g.drawImage(c, -W / 2, -H + 8, W, H); put(part('h', hull, d)); put(part('t', torre, d))
    // tubo: rollo de papel de regalo que apunta hacia nosotros
    g.save(); g.translate(0, -68); g.rotate(tubo); const l = 30 - retro * 10; box(g, -9, 0, 18, l, 4, '#d6283b'); g.save(); rr(g, -9, 0, 18, l, 4); g.clip(); for (let i = -1; i < 5; i++) poly(g, [[-9, i * 10], [9, i * 10 - 7], [9, i * 10 - 2], [-9, i * 10 + 5]], '#fff'); g.restore(); ell(g, 0, l, 11, 7, '#a51d2e'); ell(g, 0, l, 7.5, 4.6, carga > 0 ? '#eaf6ff' : '#2a1016'); if (carga > 0) { g.globalAlpha = 0.5 * carga; circ(g, 0, l, 9 + 9 * carga, '#dff2ff'); g.globalAlpha = 1 } g.restore()
    if (d > 2) for (let i = 0; i < 3; i++) { const q = (t * 0.7 + i / 3) % 1; g.globalAlpha = 0.5 * (1 - q); circ(g, -44 + Math.sin(i * 4 + t) * 6, -60 - q * 50, 5 + q * 12, '#7a7480') } g.globalAlpha = 1
    g.restore()
  }
}
export function drawDiana(g, x, y, s, t) { const q = 1 + Math.sin(t * 9) * 0.12; g.save(); g.translate(x, y); g.scale(s * q, s * q); circ(g, 0, 0, 14, '#fff'); circ(g, 0, 0, 11.5, '#e0283f'); circ(g, 0, 0, 7.5, '#fff'); circ(g, 0, 0, 3.8, '#e0283f'); g.strokeStyle = 'rgba(255,224,102,.9)'; g.lineWidth = 2.4; g.beginPath(); g.arc(0, 0, 18, t * 3, t * 3 + 1.7); g.stroke(); g.beginPath(); g.arc(0, 0, 18, t * 3 + 3.1, t * 3 + 4.8); g.stroke(); g.restore() }

// ---------- la casa de Mario (final) ----------
export function paintCasa(g, W, H, fy) { // fy = suelo
  const S = Math.min(1.3, W / 375); g.fillStyle = vert(g, 0, fy, [[0, '#7fb6c9'], [1, '#a9d3dc']]); g.fillRect(0, 0, W, fy); g.fillStyle = 'rgba(255,255,255,.16)'; for (let x = 0; x < W; x += 34) g.fillRect(x, 0, 15, fy)
  g.fillStyle = vert(g, fy, H, [[0, '#c98f5e'], [1, '#9a6640']]); g.fillRect(0, fy, W, H - fy); g.strokeStyle = 'rgba(80,45,25,.3)'; g.lineWidth = 2; for (let i = 0; i < 6; i++) { const y = fy + 12 + i * i * 7 + i * 12; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke() } box(g, 0, fy - 9, W, 11, 0, '#fff')
  // ventana con sol de mediodía
  g.save(); g.translate(W * 0.5, fy - 176 * S); g.scale(S, S); box(g, -52, -48, 104, 92, 6, '#fff'); g.fillStyle = vert(g, -42, 38, [[0, '#6fb4f2'], [1, '#d8f0ff']]); g.fillRect(-46, -42, 92, 80); circ(g, 24, -20, 10, '#fff3a8'); g.fillStyle = '#f4d9b0'; g.fillRect(-40, 4, 24, 34); g.fillRect(-12, 14, 26, 24); g.fillRect(18, 8, 22, 30); poly(g, [[-43, 4], [-28, -8], [-13, 4]], '#c65f3c'); poly(g, [[15, 8], [29, -3], [43, 8]], '#c65f3c'); for (const [a, b] of [[-32, 14], [-6, 22], [26, 18]]) { g.fillStyle = '#5b7096'; g.fillRect(a, b, 6, 8) } line(g, 0, -42, 0, 38, '#fff', 4); line(g, -46, 0, 46, 0, '#fff', 4); for (const d of [-1, 1]) { g.fillStyle = '#e8506a'; g.beginPath(); g.moveTo(d * 60, -54); g.lineTo(d * 26, -54); g.quadraticCurveTo(d * 34, -4, d * 58, 46); g.fill() } g.restore()
  // foto de la compañía y diploma
  g.save(); g.translate(W * 0.15, fy - 192 * S); g.scale(S, S); g.rotate(-0.03); box(g, -26, -20, 52, 40, 3, '#8a5a36'); box(g, -22, -16, 44, 32, 1, '#fff6df'); word(g, '1 DE ENERO', 0, -7, 6.5, '#8a1c2a'); word(g, 'APTOS', 0, 3, 11, '#33482a'); star(g, 0, 11.5, 4, '#ffc400'); g.restore()
  // árbol
  g.save(); g.translate(W * 0.89, fy + 8); g.scale(1.5 * S, 1.5 * S); pino(g, 0, 0, 1.15, false); const L = ['#ff5a6e', '#ffe066', '#7fd3ff', '#fff']; for (const [a, b, i] of [[-17, -14, 0], [4, -18, 1], [17, -12, 2], [-10, -32, 3], [9, -36, 0], [-2, -50, 2], [5, -58, 1]]) circ(g, a, b, 3.2, L[i]); star(g, 0, -86, 8, '#ffd23f'); box(g, -24, -11, 17, 13, 2, '#d6283b'); g.fillStyle = '#ffd23f'; g.fillRect(-17, -11, 3, 13); box(g, -6, -9, 13, 11, 2, '#3fa7d6'); g.fillStyle = '#fff'; g.fillRect(-1, -9, 3, 11); g.restore()
  ell(g, W * 0.52, fy + (H - fy) * 0.42, W * 0.42, (H - fy) * 0.27, '#b3263a'); ell(g, W * 0.52, fy + (H - fy) * 0.42, W * 0.37, (H - fy) * 0.225, '#d8485c')
}

// ---------- la tropa ----------
const imgs = {}
const load = (src) => { if (!imgs[src]) { imgs[src] = new Image(); imgs[src].src = src } return imgs[src] }
const ok = (im) => im.complete && im.naturalWidth > 0
export function preload() {
  for (const k of [...TROPA, 'mario', 'paula']) { for (const m of ['idle', 'happy', 'oops', 'sleep', 'dizzy', 'angry', 'shout']) load(headSrc(k, m)); if (maneSrc(k)) load(maneSrc(k)) }
  for (const m of ['sleep', 'calm', 'happy']) load(BABY[m]); load(CRIB)
}
export const listo = (k, m) => ok(load(headSrc(k, m))) && (!maneSrc(k) || ok(load(maneSrc(k))))
export function drawLeo(g, x, y, s, mood, saluda) { // Leo en su cuna: (x, y) = suelo
  const b = load(BABY[mood]), c = load(CRIB); g.save(); g.translate(x, y); g.scale(s, s); ell(g, 0, 0, 74, 9, 'rgba(60,30,20,.3)'); for (const d of [-60, 60]) line(g, d, -12, d, 0, '#b87840', 9)
  if (ok(b)) g.drawImage(b, -36, -118, 72, 84)
  if (mood !== 'sleep') { ell(g, 0, -108, 19, 8, '#3f5a2a', -0.12); ell(g, 0, -103, 20, 5, '#2f451f', -0.05); star(g, 0, -108, 4, '#ffd23f') } // su boina
  if (saluda > 0) { const a = Math.min(1, saluda); line(g, 24, -58, 30, -58 - 20 * a, '#7cc8f2', 9); line(g, 30, -58 - 20 * a, 30 - 13 * a, -62 - 28 * a, '#7cc8f2', 8); circ(g, 30 - 14 * a, -62 - 29 * a, 6.5, '#ffdcc2') }
  if (ok(c)) g.drawImage(c, -72, -72, 144, 66); g.restore()
}

// Lo que cada uno se ha traído puesto de Nochevieja (en unidades de la cabeza, centrada en 50,50)
const RESTOS = {
  cono: (g, c) => { g.save(); g.translate(62, 22); g.rotate(0.35); poly(g, [[-13, 0], [0, -34], [13, 0]], c); g.save(); g.beginPath(); g.moveTo(-13, 0); g.lineTo(0, -34); g.lineTo(13, 0); g.clip(); for (const [a, b] of [[-5, -4], [5, -9], [-1, -17], [2, -26]]) circ(g, a, b, 2.4, '#fff'); g.restore(); star(g, 0, -35, 6.5, '#ffe066'); g.restore() },
  corbata: (g, c) => { g.strokeStyle = c; g.lineWidth = 7; g.beginPath(); g.moveTo(22, 36); g.quadraticCurveTo(50, 28, 78, 36); g.stroke(); poly(g, [[74, 32], [84, 40], [96, 66], [86, 70], [74, 44]], c); circ(g, 78, 37, 5.5, c); line(g, 82, 46, 88, 44, '#fff', 2); line(g, 85, 54, 92, 52, '#fff', 2) },
  gafas: (g) => { g.save(); g.translate(50, 30); g.rotate(-0.08); box(g, -30, -9, 60, 17, 7, '#ffd23f'); word(g, '2027', 0, 0, 17, '#c2262e'); for (const d of [-26, 26]) star(g, d, -9, 5, '#ff5a8a'); g.restore() },
  mata: (g, c) => { g.save(); g.translate(56, 66); g.rotate(0.12); line(g, 0, 0, 12, 1, '#ffe066', 5); g.strokeStyle = c; g.lineWidth = 5.5; g.beginPath(); g.moveTo(12, 1); g.lineTo(30, 3); g.arc(30, -3, 6, 1.5, -1.5, true); g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 1.6; g.setLineDash([3, 4]); g.beginPath(); g.moveTo(13, 1); g.lineTo(30, 3); g.stroke(); g.setLineDash([]); g.restore() },
  antifaz: (g, c) => { g.save(); g.translate(50, 33); g.rotate(0.06); box(g, -27, -8, 54, 17, 8, c); for (const d of [-12, 12]) { g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.arc(d, -2, 6, 0.4, 2.7); g.stroke() } g.restore() },
}
const LLEVA = { antonio: [null, '#ffd23f'], pablo: ['cono', '#7a4fd0'], michel: ['corbata', '#b3172e'], alvarito: ['mata', '#ff5a6e'], miguel: ['cono', '#e0283f'], esther: ['antifaz', '#ff5a9a'], claudia: ['gafas'], mabel: ['mata', '#7dffb0'], cristina: [null, '#ff8fc4'], andrea: [null, '#c8f04a'], carmen: ['mata', '#3fa7d6'], camille: ['mata', '#ffd23f'] }
const ESPUMILLON = { antonio: '#ffd23f', cristina: '#ff5a9a', andrea: '#c8d8f0', miguel: '#4fd08a' }

// pose: firmes | saludo | arriba | dcha | izda | tierra | r0 r1 (corre) | salto | repta | caida | jarras | idle | grito
function cuerpo(g, who, pose) {
  const cap = who === 'mario', paula = who === 'paula', base = paula ? '#c8283b' : cap ? '#5c7a3e' : '#7f9857', m1 = paula ? '#a81f30' : cap ? '#40582a' : '#5d7740', m2 = cap ? '#7c9450' : '#a59a62', pants = paula ? '#3a4a7a' : cap ? '#4a6432' : '#6d8649', boot = paula ? '#fff' : '#241c18'
  const run = pose[0] === 'r' && pose.length === 2, alt = pose[1] === '1'
  const leg = (x1, y1, x2, y2) => { line(g, x1, y1, x2, y2, pants, 8); ell(g, x2 + (run ? 2 : x2 > 0 ? 1 : -1), y2 + 2, 6.5, 4, boot) }
  if (pose === 'tierra') { ell(g, -12, -4, 10, 6, pants); ell(g, 12, -4, 10, 6, pants) } else if (run) { leg(-3, -14, alt ? -14 : 9, alt ? -8 : -2); leg(4, -14, alt ? 13 : -9, alt ? -3 : -10) } else if (pose === 'salto') { leg(-4, -14, -13, -9); leg(4, -14, 14, -12) } else if (pose === 'dcha' || pose === 'izda') { const d = pose === 'dcha' ? 1 : -1; leg(-5, -14, -7 + d * 2, -3); leg(5, -14, 7 + d * 5, -3 - (d > 0 ? 3 : 0)) } else { leg(-5, -14, pose === 'jarras' || pose === 'grito' ? -10 : -5, -3); leg(5, -14, pose === 'jarras' || pose === 'grito' ? 10 : 5, -3) }
  const arm = (x, y, mx, my, x2, y2) => { line(g, x, y, mx, my, base, 7.5); line(g, mx, my, x2, y2, who === 'antonio' ? SKIN : base, who === 'antonio' ? 8.5 : 7); circ(g, x2, y2, 4.2, SKIN) }
  // tronco
  g.save(); if (pose === 'tierra') g.translate(0, 7); if (pose === 'dcha') g.rotate(0.08); if (pose === 'izda') g.rotate(-0.08)
  g.fillStyle = base; rr(g, -13, -35, 26, 25, 8); g.fill(); g.save(); rr(g, -13, -35, 26, 25, 8); g.clip()
  if (!paula) { for (const [a, b, x, y, c] of [[-8, -30, 6, 4, m1], [6, -25, 7, 4.5, m1], [-5, -17, 6, 4, m1], [9, -14, 5, 3, m1], [-1, -33, 4, 2.6, m2], [-11, -22, 4, 3, m2], [4, -18, 4, 2.4, m2]]) ell(g, a, b, x, y, c, a) } else { g.strokeStyle = '#fff'; g.lineWidth = 2; for (const y of [-26, -18]) { g.beginPath(); for (let i = -7; i <= 7; i++) g.lineTo(i * 2, y + (i % 2 ? 2 : -2)); g.stroke() } }
  g.restore()
  if (!paula) { g.fillStyle = '#2f2a1e'; g.fillRect(-13, -15, 26, 4.5); box(g, -4, -16, 8, 6.5, 1.5, '#ffd23f') }
  if (cap) { // galones: tres estrellas de seis puntas de capitán, bandera y silbato
    box(g, -11, -31, 12, 6, 1.5, '#26361a'); for (const d of [-8.5, -5, -1.5]) star(g, d, -28, 2, '#ffd23f', 6, 0.55); g.fillStyle = '#c60b1e'; g.fillRect(4, -31, 7.5, 5.5); g.fillStyle = '#ffc400'; g.fillRect(4, -29.7, 7.5, 2.8); g.strokeStyle = '#ffd23f'; g.lineWidth = 1.2; g.beginPath(); g.arc(4, -29, 7, 0.4, 1.9); g.stroke(); circ(g, 3, -21, 2.2, '#e8eef5')
  } else if (!paula) { poly(g, [[-7, -36], [7, -36], [0, -27]], shirtOf(who)); circ(g, 0, -34, 2.4, shirtOf(who)) } // pañuelo de su color
  const es = ESPUMILLON[who]; if (es) { g.strokeStyle = es; g.lineWidth = 4.5; g.setLineDash([2, 3]); g.lineCap = 'butt'; g.beginPath(); g.arc(0, -35, 11, 0.15, 3); g.stroke(); g.setLineDash([]) }
  // brazos
  if (pose === 'saludo') { arm(-12, -30, -15, -22, -14, -13); arm(12, -30, 25, -35, 17, -53) } else if (pose === 'arriba') { arm(-12, -30, -22, -42, -22, -60); arm(12, -30, 22, -42, 22, -60) } else if (pose === 'dcha') { arm(-12, -30, -4, -24, 9, -24); arm(12, -30, 22, -30, 35, -31) } else if (pose === 'izda') { arm(12, -30, 4, -24, -9, -24); arm(-12, -30, -22, -30, -35, -31) } else if (pose === 'tierra') { arm(-12, -28, -20, -20, -16, -9); arm(12, -28, 20, -20, 16, -9) } else if (run) { arm(-10, -30, alt ? -18 : -14, -22, alt ? -11 : -22, alt ? -14 : -28); arm(10, -30, alt ? 14 : 18, -22, alt ? 23 : 12, alt ? -29 : -15) } else if (pose === 'salto') { arm(-11, -30, -22, -36, -27, -48); arm(11, -30, 22, -36, 28, -47) } else if (pose === 'jarras') { arm(-12, -30, -23, -24, -12, -16); arm(12, -30, 23, -24, 12, -16) } else if (pose === 'grito') { arm(-12, -30, -23, -24, -12, -16); arm(12, -30, 25, -34, 33, -48) } else if (pose === 'idle') { arm(-12, -30, -18, -22, -17, -13); arm(12, -30, 18, -22, 17, -13) } else { arm(-12, -30, -14, -22, -13, -12.5); arm(12, -30, 14, -22, 13, -12.5) }
  g.restore()
}
// Muñecos ya pintados en canvas (uno por persona, pose y cara): en cada fotograma solo se copian
export function makeTropa(dpr, big = 1.2) {
  const done = new Map(), BW = 118, BH = 122, OX = 59, OY = 112, z = dpr * big
  const make = (who, pose, mood) => {
    const hd = load(headSrc(who, mood)), ms = maneSrc(who), mn = ms && load(ms); if (!ok(hd) || (mn && !ok(mn))) return null
    const c = document.createElement('canvas'); c.width = Math.ceil(BW * z); c.height = Math.ceil(BH * z); const g = c.getContext('2d'); g.scale(z, z); g.translate(OX, OY)
    if (pose === 'repta' || pose === 'caida') { // tumbado: cuerpo en horizontal y la cabeza delante
      const d = pose === 'caida'; const base = '#7f9857'; line(g, -40, -8, -22, -9, '#6d8649', 9); line(g, -38, -4, -20, -6, '#6d8649', 9); ell(g, -43, -7, 5, 6.5, '#241c18'); g.save(); g.translate(-8, -11); rr(g, -17, -10, 34, 19, 9); g.fillStyle = base; g.fill(); g.clip(); for (const [a, b] of [[-9, -5], [2, 3], [10, -4]]) ell(g, a, b, 6, 4, '#5d7740'); g.restore()
      if (d) { line(g, -2, -14, -8, -32, base, 7); circ(g, -8, -34, 4, SKIN) } else { line(g, 4, -8, 16, -3, base, 7); circ(g, 18, -3, 4, SKIN) }
      const h = (im) => { g.save(); g.translate(20, d ? -20 : -23); g.rotate(d ? 0.9 : 0.1); g.drawImage(im, -36, -30, 72, 72); g.restore() }; if (mn) h(mn); h(hd); resto(g, who, 20, d ? -20 : -23, d ? 0.9 : 0.1, 0.516); return c
    }
    const dy = pose === 'tierra' ? 12 : /^(r.|salto)$/.test(pose) ? -3 : 0, tilt = pose === 'dcha' ? 0.1 : pose === 'izda' ? -0.1 : /^r.$/.test(pose) ? 0.06 : 0
    g.translate(0, dy); const head = (im) => { g.save(); g.translate(0, -50); g.rotate(tilt); g.drawImage(im, -43, -36, 86, 86); g.restore() }
    if (mn) head(mn); g.save(); g.translate(0, -dy); cuerpo(g, who, pose); g.restore(); head(hd); resto(g, who, 0, -50, tilt, 0.616)
    if (pose === 'saludo') { g.translate(0, -dy); line(g, 19, -50, 13, -57, SKIN, 5.5); circ(g, 18, -51, 4.2, SKIN) } // la mano, por delante de la cara
    if (pose === 'grito') { g.translate(0, -dy); g.save(); g.translate(31, -50); g.rotate(-0.35); poly(g, [[-15, -4], [6, -12], [6, 12], [-15, 4]], '#ffd23f'); ell(g, 6, 0, 4, 12, '#c98f12'); box(g, -19, -4, 6, 8, 2, '#d6283b'); g.restore() } // megáfono
    return c
  }
  const resto = (g, who, x, y, rot, k) => { const L = LLEVA[who]; if (!L || !L[0]) return; g.save(); g.translate(x, y); g.rotate(rot); g.scale(k, k); g.translate(-50, -50); g.lineCap = 'round'; RESTOS[L[0]](g, L[1]); g.restore() }
  const out = (ctx, who, pose, mood, x, y, s, { rot = 0, sx = 1, sy = 1, a = 1 } = {}) => {
    const id = `${who}|${pose}|${mood}`; let c = done.get(id); if (!c) { c = make(who, pose, mood); if (!c) return false; done.set(id, c) }
    if (rot || sx !== 1 || sy !== 1 || a !== 1) { ctx.save(); ctx.globalAlpha = Math.max(0, a); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(sx, sy); ctx.drawImage(c, -OX * s, -OY * s, BW * s, BH * s); ctx.restore() } else ctx.drawImage(c, x - OX * s, y - OY * s, BW * s, BH * s)
    return true
  }
  return out
}
