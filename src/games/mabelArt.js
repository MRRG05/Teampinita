// Dibujos de «Que no se despierte Mabel»: el cortijo de noche, los muñecos de cuerpo entero, el picoteo y la bata de Mabel.
import { headSrc, maneSrc, shirtOf } from './paulaArt'
import { pinaSVG } from './jefeArt'
import { makeRng } from './rng'

const TAU = Math.PI * 2, SKIN = '#f6cfac', INK = '#2a1a24'
export const GROUP = ['antonio', 'pablo', 'michel', 'mario', 'alvarito', 'miguel', 'esther', 'claudia', 'cristina', 'andrea', 'carmen', 'camille', 'paula']
export const NAMES = { antonio: 'Antonio', pablo: 'Pablo', michel: 'Michel', mario: 'Mario', alvarito: 'Alvarito', miguel: 'Miguel', esther: 'Esther', claudia: 'Claudia', cristina: 'Cristina', andrea: 'Andrea', carmen: 'Carmen', camille: 'Camille', paula: 'Paula', pina: 'Piñita', mabel: 'Mabel' }
// nombre de la cuenta («Andrea Zapico», «Cristi»…) → muñeco
export function whoIs(name) {
  const n = String(name || '').trim().toLowerCase().split(/\s+/)[0]
  return n ? GROUP.find((k) => k === n) || (n.length > 3 && GROUP.find((k) => k.startsWith(n) || n.startsWith(k))) || null : null
}

export function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath() }
const circ = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill() }
const ell = (g, x, y, a, b, c, rot = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, a, b, rot, 0, TAU); g.fill() }
const poly = (g, pts, c) => { g.fillStyle = c; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill() }
const line = (g, x1, y1, x2, y2, c, w) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke() }
const vert = (g, y0, y1, st) => { const l = g.createLinearGradient(0, y0, 0, y1); st.forEach(([o, c]) => l.addColorStop(o, c)); return l }

// ---------- el cortijo ----------
export const WIN = { w: 92, h: 74, y: 98 } // ventana de Mabel, en unidades de la casa (y = altura del centro sobre el suelo)
function olivo(g, x, y, s, lit) {
  g.save(); g.translate(x, y); g.scale(s, s)
  ell(g, 0, 2, 34, 6, 'rgba(0,0,0,.28)')
  g.fillStyle = '#4a3a34'; g.beginPath(); g.moveTo(-9, 2); g.quadraticCurveTo(-4, -18, -14, -36); g.lineTo(-6, -36); g.lineTo(0, -24); g.lineTo(8, -38); g.lineTo(15, -36); g.quadraticCurveTo(5, -18, 10, 2); g.fill()
  const c = lit ? ['#3f6a4c', '#5a8a60', '#7aa877'] : ['#1f4038', '#2b5446', '#3a6a56']
  for (const [a, b, r] of [[-22, -46, 19], [20, -48, 20], [0, -62, 23], [-8, -42, 17], [12, -40, 15]]) circ(g, a, b, r, c[0])
  for (const [a, b, r] of [[-24, -51, 13], [18, -54, 14], [-2, -68, 16]]) circ(g, a, b, r, c[1])
  for (let i = 0; i < 16; i++) ell(g, -30 + ((i * 37) % 60), -76 + ((i * 23) % 42), 4, 1.7, c[2], i)
  g.restore()
}
function paca(g, x, y, s, lit) {
  g.save(); g.translate(x, y); g.scale(s, s); ell(g, 2, 1, 26, 6, 'rgba(0,0,0,.28)')
  g.fillStyle = lit ? '#e8bd5c' : '#a88746'; rr(g, -22, -28, 44, 29, 13); g.fill()
  circ(g, 12, -14, 13.5, lit ? '#f6d684' : '#c3a25c'); g.strokeStyle = 'rgba(90,60,20,.5)'; g.lineWidth = 1.6; for (const r of [10, 6.4, 3]) { g.beginPath(); g.arc(12, -14, r, 0.4, 5.9); g.stroke() }
  for (const k of [-15, -7]) line(g, k, -26, k, -2, 'rgba(90,60,20,.4)', 1.5)
  g.restore()
}
function tienda(g, x, y, s, c1, c2, lit) {
  g.save(); g.translate(x, y); g.scale(s, s); ell(g, 0, 2, 44, 7, 'rgba(0,0,0,.28)')
  poly(g, [[-40, 2], [-4, -46], [8, -46], [44, 0]], c2); poly(g, [[-40, 2], [-4, -46], [30, 2]], c1); poly(g, [[-18, 2], [-4, -40], [10, 2]], lit ? '#5a3a2a' : '#1a1430'); poly(g, [[-4, -40], [10, 2], [16, 2]], '#fff4d6')
  g.restore()
}
export function casa(g, cx, base, S, lit) {
  g.save(); g.translate(cx, base); g.scale(S, S)
  const wall = lit ? ['#fffaf0', '#f3dfc0'] : ['#b9c3e4', '#8b97c4'], teja = lit ? '#d2703f' : '#8a4a4c', teja2 = lit ? '#a94f2c' : '#643540'
  ell(g, 0, 3, 190, 9, 'rgba(0,0,0,.3)')
  const tejas = (x, y, w, h) => { poly(g, [[x - 8, y], [x + 6, y - h], [x + w - 6, y - h], [x + w + 8, y]], teja); g.strokeStyle = teja2; g.lineWidth = 2; for (let i = 0; i <= w; i += 9) { g.beginPath(); g.moveTo(x + i, y - h + 2); g.lineTo(x + (i - w / 2) * 1.06 + w / 2, y); g.stroke() } for (let i = -4; i < w + 6; i += 9) { circ(g, x + i + 2, y, 4.4, teja2); circ(g, x + i + 2, y - 1.4, 3.4, teja) } }
  // alas
  for (const s of [-1, 1]) {
    const x = s < 0 ? -168 : 58
    g.fillStyle = vert(g, -64, 0, [[0, wall[0]], [1, wall[1]]]); g.fillRect(x, -62, 110, 62); g.fillStyle = lit ? '#e2a53a' : '#6a6a9c'; g.fillRect(x, -9, 110, 9)
    tejas(x, -60, 110, 20)
    const wx = x + (s < 0 ? 30 : 48); g.fillStyle = '#6b3f2a'; rr(g, wx - 3, -47, 36, 30, 3); g.fill(); g.fillStyle = lit ? '#ffd77a' : '#28305f'; g.fillRect(wx, -44, 30, 24); line(g, wx + 15, -44, wx + 15, -20, '#6b3f2a', 2.4); line(g, wx, -32, wx + 30, -32, '#6b3f2a', 2.4)
    g.fillStyle = '#7a4a2c'; g.fillRect(wx - 4, -18, 38, 5); for (let i = 0; i < 5; i++) { circ(g, wx + 1 + i * 7, -20, 4, '#2f7a4a'); circ(g, wx + 1 + i * 7, -23, 2.4, ['#ff5a7a', '#ffd45a', '#fff'][i % 3]) }
  }
  // cuerpo central
  g.fillStyle = vert(g, -146, 0, [[0, wall[0]], [1, wall[1]]]); g.fillRect(-68, -146, 136, 146); g.fillStyle = lit ? '#e2a53a' : '#6a6a9c'; g.fillRect(-68, -9, 136, 9)
  tejas(-68, -144, 136, 22)
  // buganvilla
  const r = makeRng(5); for (let i = 0; i < 70; i++) { const a = r.next(), y = -8 - a * 128, w = 7 + 9 * Math.sin(a * 5 + 1); circ(g, -66 + (r.next() - 0.35) * w * 1.6, y, 3 + r.next() * 3, i % 4 === 0 ? (lit ? '#3f9a5a' : '#28604a') : ['#d43f9a', '#b02a86', '#f07ac0'][i % 3]) }
  // puerta
  g.fillStyle = lit ? '#e2a53a' : '#7a78a8'; rr(g, -25, -54, 50, 58, 20); g.fill(); g.fillStyle = '#5e3420'; g.beginPath(); g.moveTo(-19, 0); g.lineTo(-19, -32); g.arc(0, -32, 19, Math.PI, 0); g.lineTo(19, 0); g.fill(); line(g, 0, -50, 0, 0, '#3f2013', 2); circ(g, 5, -20, 2, '#ffd45a')
  g.strokeStyle = '#2f8a4e'; g.lineWidth = 5; g.beginPath(); g.arc(0, -34, 8.5, 0, TAU); g.stroke(); for (let i = 0; i < 6; i++) circ(g, Math.cos(i * 1.05) * 8.5, -34 + Math.sin(i * 1.05) * 8.5, 1.7, i % 2 ? '#ffd45a' : '#ff4a5a'); poly(g, [[0, -27], [-6, -30], [-6, -23]], '#ff4a5a'); poly(g, [[0, -27], [6, -30], [6, -23]], '#ff4a5a')
  for (const s of [-1, 1]) { g.fillStyle = '#b4623a'; poly(g, [[s * 40 - 9, -13], [s * 40 + 9, -13], [s * 40 + 6, 1], [s * 40 - 6, 1]], lit ? '#c8703f' : '#84504a'); for (const [a, b] of [[-5, -19], [4, -20], [0, -26]]) circ(g, s * 40 + a, b, 6, lit ? '#3f9a5a' : '#28604a'); circ(g, s * 40 - 3, -23, 2.4, '#ff4a5a'); circ(g, s * 40 + 4, -26, 2.4, '#ff4a5a') }
  // marco de la ventana de Mabel
  g.fillStyle = '#5e3420'; rr(g, -WIN.w / 2 - 6, -WIN.y - WIN.h / 2 - 6, WIN.w + 12, WIN.h + 12, 7); g.fill()
  // luces de Navidad por el alero
  const L = ['#ff5a6e', '#ffe066', '#7dffb0', '#7fd3ff']; const cable = (x0, x1, y, sag, n) => { g.strokeStyle = '#1d2a3a'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x0, y); g.quadraticCurveTo((x0 + x1) / 2, y + sag * 2, x1, y); g.stroke(); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, x = x0 + (x1 - x0) * t, yy = y + sag * 4 * t * (1 - t); g.globalAlpha = 0.3; circ(g, x, yy + 3, 6, L[i % 4]); g.globalAlpha = 1; circ(g, x, yy + 3, 2.8, L[i % 4]) } }
  cable(-172, -68, -57, 7, 8); cable(68, 172, -57, 7, 8); cable(-72, 72, -141, 5, 10)
  g.restore()
}

// m = { W, H, hb (suelo de la casa), S (escala), fire: [x, y], K }
export function paintCampo(g, m, lit) {
  const { W, H, hb, S, K } = m, r = makeRng(77)
  g.fillStyle = vert(g, 0, hb, [[0, '#0a0f36'], [0.6, '#26286a'], [1, '#6a4a8c']]); g.fillRect(0, 0, W, hb + 4)
  g.save(); g.translate(W * 0.5, hb * 0.4); g.rotate(-0.5); for (let i = 0; i < 150; i++) { const a = (r.next() - 0.5) * W * 1.5, b = (r.next() + r.next() - 1) * 46; g.globalAlpha = 0.16 + r.next() * 0.4; circ(g, a, b, 0.5 + r.next() * 0.9, '#d8d4ff') } g.restore(); g.globalAlpha = 1
  for (let i = 0; i < 70; i++) { g.globalAlpha = 0.4 + r.next() * 0.6; circ(g, r.next() * W, r.next() * hb * 0.8, 0.6 + r.next() * 1.1, '#fff') } g.globalAlpha = 1
  const mx = W * 0.87, my = hb * 0.5; for (const [k, a] of [[34, 0.1], [25, 0.16]]) { g.globalAlpha = a; circ(g, mx, my, k, '#fff3c4') } g.globalAlpha = 1; circ(g, mx, my, 17, '#fff3c4'); circ(g, mx - 5, my - 4, 3.2, '#e6d49a'); circ(g, mx + 5, my + 5, 2.4, '#e6d49a')
  g.fillStyle = '#2b2a62'; g.beginPath(); g.moveTo(0, hb); g.lineTo(0, hb - 44); g.quadraticCurveTo(W * 0.16, hb - 84, W * 0.34, hb - 46); g.quadraticCurveTo(W * 0.6, hb - 80, W * 0.8, hb - 44); g.quadraticCurveTo(W * 0.92, hb - 62, W, hb - 40); g.lineTo(W, hb); g.fill()
  // campo
  g.fillStyle = vert(g, hb - 10, H, lit ? [[0, '#7d9a58'], [0.5, '#5f8550'], [1, '#3f6a48']] : [[0, '#33564e'], [0.45, '#264a44'], [1, '#1d3a36']]); g.fillRect(0, hb - 8, W, H)
  olivo(g, W * 0.02, hb + 8, 0.95 * S, lit); olivo(g, W * 0.985, hb + 10, 1.05 * S, lit)
  // camino de la puerta a la hoguera
  const [fx, fy] = m.fire; g.fillStyle = lit ? '#e6cf96' : '#6f7468'; g.beginPath(); g.moveTo(W / 2 - 20 * S, hb); g.bezierCurveTo(W * 0.42, hb + (fy - hb) * 0.35, W * 0.62, hb + (fy - hb) * 0.55, fx - 64 * K, fy); g.lineTo(fx + 64 * K, fy); g.bezierCurveTo(W * 0.78, hb + (fy - hb) * 0.5, W * 0.54, hb + (fy - hb) * 0.35, W / 2 + 20 * S, hb); g.fill(); g.beginPath(); g.ellipse(fx, fy, 104 * K, 34 * K, 0, 0, TAU); g.fill()
  for (let i = 0; i < 44; i++) { const t = r.next(), y = hb + 8 + t * (fy - hb - 20), c = W / 2 + Math.sin(t * 3.1) * W * 0.09; ell(g, c + (r.next() - 0.5) * (30 + 70 * t), y, 2.4 + r.next() * 3.6, 1.6 + r.next() * 1.4, lit ? 'rgba(150,120,70,.45)' : 'rgba(30,45,50,.4)') }
  // hierba y florecillas
  for (let i = 0; i < 190; i++) { const x = r.next() * W, y = hb + 12 + r.next() * (H - hb - 10), s = 0.6 + ((y - hb) / (H - hb)) * 0.8, c = lit ? ['#8fb868', '#4d7a48', '#a7c878'][i % 3] : ['#3f6c5c', '#17302e', '#4a7a66'][i % 3]; for (const k of [-1, 0, 1]) line(g, x + k * 2.4 * s, y, x + k * 4.6 * s, y - (7 - Math.abs(k) * 2) * s, c, 1.3); if (i % 13 === 0) circ(g, x, y - 8 * s, 2 * s, ['#ff9ec0', '#ffe066', '#fff'][i % 3]) }
  // muro de piedra a los lados
  for (const s of [0, 1]) for (let i = 0; i < 9; i++) { const y = hb + 34 + i * ((H - hb) / 9), k = 0.7 + i * 0.06, x = s ? W + 2 - (i % 2) * 4 : -2 + (i % 2) * 4; ell(g, x, y + 4, 15 * k, 10 * k, 'rgba(0,0,0,.22)'); ell(g, x, y, 14 * k, 10 * k, lit ? '#cfc4ae' : '#626a86'); ell(g, x + (s ? -3 : 3), y - 3, 8 * k, 4 * k, lit ? '#e9e0cc' : '#7e88a8') }
  paca(g, W * 0.1, hb + (H - hb) * 0.2, 0.85 * K, lit); paca(g, W * 0.92, hb + (H - hb) * 0.5, 1 * K, lit)
  tienda(g, W * 0.14, H - 24 * K, 1.12 * K, lit ? '#ff8a3c' : '#c65f3c', lit ? '#c65a24' : '#8a3f34', lit); tienda(g, W * 0.87, H - 20 * K, 1.12 * K, lit ? '#3fa7d6' : '#2f78a8', lit ? '#2a7aa3' : '#1f5278', lit)
  casa(g, W / 2, hb, S, lit)
  // resplandor de la hoguera
  const q = g.createRadialGradient(fx, fy, 8, fx, fy, 150 * K); q.addColorStop(0, 'rgba(255,176,70,.55)'); q.addColorStop(0.45, 'rgba(255,130,50,.2)'); q.addColorStop(1, 'rgba(255,110,40,0)'); g.fillStyle = q; g.fillRect(0, fy - 160 * K, W, 330 * K)
  for (let i = 0; i < 11; i++) { const a = (i / 11) * TAU; ell(g, fx + Math.cos(a) * 27 * K, fy + 3 + Math.sin(a) * 9 * K, 6.5 * K, 4.6 * K, i % 2 ? '#8b8794' : '#6d6a78') }
  g.save(); g.translate(fx, fy); g.scale(K, K); line(g, -17, 4, 15, -4, '#5a3420', 7); line(g, 17, 4, -15, -4, '#6f4528', 7); g.restore()
  if (lit) { // el foco: toda la luz sale de la ventana
    const wy = hb - WIN.y * S, l = g.createLinearGradient(0, wy, 0, H); l.addColorStop(0, 'rgba(255,240,170,.5)'); l.addColorStop(0.5, 'rgba(255,232,150,.2)'); l.addColorStop(1, 'rgba(255,225,140,.08)')
    g.fillStyle = l; g.beginPath(); g.moveTo(W / 2 - 40 * S, wy + 30 * S); g.lineTo(W / 2 + 40 * S, wy + 30 * S); g.lineTo(W * 1.25, H); g.lineTo(-W * 0.25, H); g.fill()
  }
}

// ---------- picoteo ----------
export const FOOD = ['pizza', 'lata', 'queso', 'turron', 'jamon', 'patatas']
export function drawFood(g, k, x, y, s = 1) {
  g.save(); g.translate(x, y); g.scale(s, s); g.lineJoin = 'round'
  if (k === 'pizza') { poly(g, [[-13, -9], [13, -9], [0, 14]], '#ffd05a'); g.strokeStyle = '#c9822f'; g.lineWidth = 5.5; g.lineCap = 'round'; g.beginPath(); g.moveTo(-13, -9); g.quadraticCurveTo(0, -14, 13, -9); g.stroke(); circ(g, -4, -3, 3, '#d8402f'); circ(g, 5, -2, 2.8, '#d8402f'); circ(g, 0, 5, 2.4, '#d8402f') }
  if (k === 'lata') { g.fillStyle = '#e0283f'; rr(g, -8, -13, 16, 26, 4); g.fill(); g.fillStyle = '#fff'; g.fillRect(-8, -3, 16, 6); g.fillStyle = '#d5dce6'; rr(g, -7, -15, 14, 4, 2); g.fill(); g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(-5, -10, 3, 20) }
  if (k === 'queso') { poly(g, [[-14, 4], [10, -10], [14, 4]], '#ffe27a'); poly(g, [[-14, 4], [14, 4], [14, 12], [-14, 12]], '#f5b82e'); circ(g, -4, 8, 2.4, '#d8921a'); circ(g, 6, 7, 2, '#d8921a'); circ(g, 6, -1, 2.2, '#e8b83c') }
  if (k === 'turron') { g.fillStyle = '#6b3a22'; rr(g, -14, -8, 28, 17, 3); g.fill(); g.fillStyle = '#8a4e30'; for (let i = 0; i < 3; i++) { rr(g, -12 + i * 8.4, -6, 7, 13, 2); g.fill() } for (const [a, b] of [[-9, -2], [0, 3], [8, -1], [-6, 4], [9, 4]]) ell(g, a, b, 2, 1.4, '#f3dcae', a) }
  if (k === 'jamon') { g.rotate(-0.6); ell(g, 0, 0, 15, 10, '#b5482e'); ell(g, 3, -1, 9, 6, '#e87a6a'); ell(g, 4, -1, 3, 2, '#fff0dc'); line(g, -13, 0, -21, 0, '#fff4e2', 4.5); circ(g, -22, 0, 3, '#fff4e2') }
  if (k === 'patatas') { g.fillStyle = '#ffd23f'; g.beginPath(); g.moveTo(-11, -13); g.lineTo(11, -13); g.lineTo(9, 0); g.lineTo(12, 14); g.lineTo(-12, 14); g.lineTo(-9, 0); g.fill(); g.fillStyle = '#e0283f'; g.fillRect(-10, -4, 20, 10); circ(g, 0, 1, 4.4, '#ffe9a8'); line(g, -11, -11, 11, -11, '#c98f12', 2) }
  if (k === 'valeriana') { g.fillStyle = '#eaf7ff'; rr(g, -9, -8, 18, 22, 4); g.fill(); g.fillStyle = '#7fd38f'; g.fillRect(-7, 0, 14, 12); g.fillStyle = '#b98443'; rr(g, -8, -13, 16, 6, 2); g.fill(); g.fillStyle = '#fff'; rr(g, -7, 0, 14, 9, 1); g.fill(); line(g, 0, 1.6, 0, 7.4, '#1d9a5b', 2.4); line(g, -3, 4.5, 3, 4.5, '#1d9a5b', 2.4); ell(g, -8, -17, 5, 2.6, '#4fc46f', 0.6); ell(g, 6, -18, 5, 2.6, '#6fe08a', -0.6); circ(g, 0, -20, 3, '#ffb3dc') }
  g.restore()
}
export function drawTwig(g, x, y, s, broken) {
  g.save(); g.translate(x, y); g.scale(s, s); ell(g, 0, 3, 15, 3.4, 'rgba(0,0,0,.25)')
  const c = broken ? '#5a4a40' : '#c79a62', d = '#7a5532'
  if (broken) { line(g, -14, 2, -4, 4, c, 3); line(g, 4, 0, 14, 4, c, 3) } else { line(g, -14, 3, 14, -3, d, 5.4); line(g, -14, 2.4, 14, -3.6, c, 3.2); line(g, -3, 0, -8, -9, c, 2.6); line(g, 5, -2, 11, 5, c, 2.6) }
  g.restore()
}
export function drawDog(g, x, y, s, t, awake) {
  g.save(); g.translate(x, y); g.scale(s, s); ell(g, 0, 2, 25, 5, 'rgba(0,0,0,.28)')
  const b = awake ? 0 : Math.sin(t * 2) * 1.2; ell(g, 3, -8 - b / 2, 20, 10 + b, '#b9773f'); ell(g, 6, -5, 13, 6, '#e9c08a')
  g.strokeStyle = '#b9773f'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(21, -8); g.quadraticCurveTo(30, awake ? -24 : -4, awake ? 26 + Math.sin(t * 20) * 5 : 14, awake ? -26 : 0); g.stroke()
  const hy = awake ? -22 : -7; circ(g, -17, hy, 10, '#c98850'); ell(g, -24, hy + 3, 6, 4.6, '#f0d0a0'); circ(g, -29, hy + 1, 2.2, INK); ell(g, -11, hy + (awake ? -7 : 2), 4, 8, '#7d4a24', awake ? 0.9 : 0.2)
  if (awake) { circ(g, -20, hy - 3, 1.8, INK); ell(g, -25, hy + 7, 4, 3, '#7a1f2a') } else line(g, -22, hy - 2, -18, hy - 1, INK, 1.8)
  g.restore()
}

// ---------- muñecos ----------
const loadImg = (cache, src) => { if (!cache[src]) { cache[src] = new Image(); cache[src].src = src } return cache[src] }
const imgs = {}
const pinaSrc = () => (imgs.pina ||= 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(pinaSVG()))
export function preload(moods = ['happy', 'oops']) {
  for (const k of GROUP) { for (const m of moods) loadImg(imgs, headSrc(k, m)); if (maneSrc(k)) loadImg(imgs, maneSrc(k)) }
  for (const m of ['sleep', 'stir', 'angry', 'shout', 'happy', 'oops']) loadImg(imgs, headSrc('mabel', m)); loadImg(imgs, maneSrc('mabel')); loadImg(imgs, pinaSrc())
}
const ok = (im) => im.complete && im.naturalWidth > 0
const PANTS = { antonio: '#26324a', mario: '#3f5a2a', esther: '#1c2c5a', cristina: '#8a5a9a', paula: '#3a5a9a', carmen: '#7a3b4a', camille: '#2a3050', claudia: '#2f3a5c', andrea: '#2a8a80' }

function rama(g, x, y, a) { g.save(); g.translate(x, y); g.rotate(a); line(g, 0, 6, 0, -22, '#6b4528', 3); for (const [p, q, r] of [[-6, -8, -0.7], [6, -11, 0.7], [-6, -17, -0.6], [6, -20, 0.6], [0, -27, 0]]) { ell(g, p, q, 4.4, 8.4, '#2f8a4e', r); ell(g, p - 0.8, q - 1.4, 2.2, 5.2, '#5cc074', r) } g.restore() }
// pose: idle | w0 | w1 (de puntillas) | r0 | r1 (corriendo) | up (brazos arriba) | d0 | d1 (bailando) | estatua | sit
function cuerpo(g, who, pose) {
  const mabel = who === 'mabel', c = mabel ? '#ff9ec4' : shirtOf(who), pants = mabel ? '#ffe3ef' : PANTS[who] || '#2f3a5c', shoe = mabel ? '#1d1a22' : '#241a1e'
  const run = pose[0] === 'r', walk = pose[0] === 'w', alt = pose[1] === '1', dance = pose[0] === 'd'
  const leg = (s, lift, out = 0) => { line(g, s * 5, -14, s * (6 + out), -4 - lift, pants, 7); ell(g, s * (7 + out), -2 - lift, 6, 3.6, shoe); if (mabel) { circ(g, s * (7 + out) - 4, -6 - lift, 2.6, shoe); circ(g, s * (7 + out) + 4, -6 - lift, 2.6, shoe); circ(g, s * (7 + out), -2.4 - lift, 1.6, '#ff4a5a') } }
  if (pose === 'sit') { line(g, -5, -10, -14, -4, pants, 7); line(g, 5, -10, 14, -4, pants, 7); ell(g, -17, -3, 4, 5, shoe); ell(g, 17, -3, 4, 5, shoe) } else { const h = run ? 9 : walk ? 6 : dance ? 6 : 0; leg(-1, alt ? h : 0, dance && alt ? 4 : 0); leg(1, h && !alt ? h : 0, dance && !alt ? 4 : 0) }
  const arm = (x, y, x2, y2) => { line(g, x, y, (x + x2) / 2, (y + y2) / 2, c, 7); line(g, (x + x2) / 2, (y + y2) / 2, x2, y2, who === 'antonio' ? SKIN : c, who === 'antonio' ? 8 : 6.4); circ(g, x2, y2, 3.8, SKIN) }
  if (mabel) { g.fillStyle = c; g.beginPath(); g.moveTo(-10, -34); g.quadraticCurveTo(0, -38, 10, -34); g.lineTo(16, -7); g.quadraticCurveTo(0, -2, -16, -7); g.fill(); line(g, 0, -34, 0, -6, '#fff', 3); line(g, -12, -20, 12, -20, '#ff5a96', 3.4); for (const [a, b] of [[-7, -28], [7, -27], [-9, -12], [8, -13]]) { circ(g, a, b, 1.8, '#fff'); circ(g, a - 1.6, b - 1.7, 1, '#fff'); circ(g, a + 1.6, b - 1.7, 1, '#fff') } } else {
    g.fillStyle = c; rr(g, -12, -34, 24, 24, 8); g.fill()
    if (who === 'paula') { ell(g, 1, -17, 14, 10.5, c); ell(g, 4, -20, 5, 3, 'rgba(255,255,255,.3)') }
    if (who === 'camille') for (const y of [-29, -24, -19, -14]) line(g, -10, y, 10, y, '#fff', 1.8)
    if (who === 'mario') for (const [a, b, r] of [[-6, -27, 3.6], [5, -22, 4], [-4, -16, 3]]) circ(g, a, b, r, '#33491f')
    if (who === 'antonio') { line(g, -11, -20, 11, -20, '#ffe066', 3); line(g, -11, -17, 11, -17, '#dfe6ee', 1.6) }
    if (who === 'michel') { poly(g, [[-4, -34], [0, -25], [4, -34]], '#fff'); poly(g, [[-1.4, -31], [0, -20], [1.4, -31]], '#1d1a22') }
    if (who === 'alvarito') { g.strokeStyle = '#ffd45a'; g.lineWidth = 1.6; g.beginPath(); g.arc(0, -32, 7, 0.4, 2.7); g.stroke(); circ(g, 0, -24, 2, '#ffd45a') }
    if (who === 'miguel') { g.fillStyle = '#ffe066'; g.font = '900 6px system-ui'; g.textAlign = 'center'; g.fillText('PROFE', 0, -20) }
    if (who === 'pablo') { g.fillStyle = '#d7f5dd'; g.font = '900 8px monospace'; g.textAlign = 'center'; g.fillText('</>', 0, -20) }
    if (who === 'andrea') { line(g, -4, -33, 0, -26, '#fff', 2); line(g, 4, -33, 0, -26, '#fff', 2) }
    if (who === 'cristina') { circ(g, -1.6, -22, 2.4, '#ff5a8a'); circ(g, 1.6, -22, 2.4, '#ff5a8a'); poly(g, [[-3.8, -21.4], [3.8, -21.4], [0, -16.6]], '#ff5a8a') }
    if (who === 'esther') { circ(g, 6, -27, 2, '#ffd45a'); line(g, 1, -27, 10, -27, '#ffd45a', 1.4) }
    if (who === 'carmen') for (const [a, b] of [[-6, -28], [3, -25], [-3, -18], [7, -16]]) circ(g, a, b, 1.7, '#fff')
  }
  if (pose === 'up' || pose === 'estatua') { arm(-11, -29, -20, -50); arm(11, -29, 20, -50) } else if (dance) { arm(-11, -29, alt ? -22 : -19, alt ? -48 : -22); arm(11, -29, alt ? 19 : 22, alt ? -22 : -48) } else if (walk) { arm(-11, -29, -15, alt ? -27 : -24); arm(11, -29, 15, alt ? -24 : -27) } else if (run) { arm(-11, -29, alt ? -19 : -16, alt ? -17 : -32); arm(11, -29, alt ? 16 : 19, alt ? -32 : -17) } else if (pose === 'jarras') { line(g, -11, -29, -20, -23, c, 7); line(g, -20, -23, -11, -18, c, 6.4); line(g, 11, -29, 20, -23, c, 7); line(g, 20, -23, 11, -18, c, 6.4) } else { arm(-11, -29, -15, -15); arm(11, -29, 15, -15) }
}
// Muñecos ya pintados en canvas (uno por persona, pose y cara): en cada fotograma solo se copian
export function makeCast(dpr, big = 1.2) {
  const done = new Map(), BW = 92, BH = 112, OX = 46, OY = 104, z = dpr * big
  const make = (who, pose, mood) => {
    const c = document.createElement('canvas'); c.width = Math.ceil(BW * z); c.height = Math.ceil(BH * z); const g = c.getContext('2d'); g.scale(z, z); g.translate(OX, OY)
    if (who === 'pina') {
      const im = loadImg(imgs, pinaSrc()); if (!ok(im)) return null
      const a = pose[1] === '1' ? 1 : -1, mv = /^[rwd]/.test(pose); g.rotate(mv ? a * 0.13 : 0); const h = 66, w = h * im.naturalWidth / im.naturalHeight; g.drawImage(im, -w / 2, -h + 2 - (mv ? 3 : 0), w, h)
      if (pose === 'estatua') { rama(g, -21, -26, -0.25); rama(g, 21, -26, 0.25) }
      return c
    }
    const hd = loadImg(imgs, headSrc(who, mood)), ms = maneSrc(who), mn = ms && loadImg(imgs, ms); if (!ok(hd) || (mn && !ok(mn))) return null
    const dy = pose === 'sit' ? 6 : /^[rwd]/.test(pose) ? -2 : 0, tilt = pose[0] === 'd' ? (pose[1] === '1' ? 0.14 : -0.14) : 0
    g.translate(0, dy)
    const head = (im) => { g.save(); g.translate(0, -48); g.rotate(tilt); g.drawImage(im, -43, -36, 86, 86); g.restore() }
    if (mn) head(mn)
    cuerpo(g, who, pose); head(hd)
    if (pose === 'estatua') { rama(g, -20, -50, -0.3); rama(g, 20, -50, 0.3) }
    return c
  }
  return (ctx, who, pose, mood, x, y, s, { rot = 0, sx = 1, sy = 1, a = 1 } = {}) => {
    const id = `${who}|${pose}|${who === 'pina' ? '' : mood}`; let c = done.get(id); if (!c) { c = make(who, pose, mood); if (!c) return false; done.set(id, c) }
    if (rot || sx !== 1 || sy !== 1 || a !== 1) { ctx.save(); ctx.globalAlpha = Math.max(0, a); ctx.translate(x, y); ctx.rotate(rot); ctx.drawImage(c, -OX * s * sx, -OY * s * sy, BW * s * sx, BH * s * sy); ctx.restore() } else ctx.drawImage(c, x - OX * s, y - OY * s, BW * s, BH * s)
    return true
  }
}

// ---------- Mabel en su ventana ----------
// up: 0 dormida en la almohada → 1 asomada; mood: sleep | stir | angry | shout | happy
export function makeMabel(dpr, S) {
  const cache = {}, D = 104
  const get = (src) => { if (cache[src]) return cache[src]; const im = loadImg(imgs, src); if (!ok(im)) return null; const c = document.createElement('canvas'); c.width = c.height = Math.ceil(D * S * dpr); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); return (cache[src] = c) }
  return (ctx, x, y, up, mood, t, { light = 0, torch = null, shake = 0, empty = false } = {}) => {
    const w = WIN.w, h = WIN.h
    ctx.save(); ctx.translate(x, y); ctx.scale(S, S)
    // marco encendido según cómo duerma (Mabel se asoma por delante)
    ctx.strokeStyle = light > 0.5 ? '#ff4a3c' : light > 0.1 ? '#ffb52e' : '#4fd08a'; ctx.lineWidth = 4.5; rr(ctx, -w / 2 - 4, -h / 2 - 4, w + 8, h + 8, 6); ctx.stroke()
    ctx.save(); ctx.beginPath(); ctx.rect(-w / 2, -h / 2 - (up > 0.7 ? 14 : 0), w, h + (up > 0.7 ? 14 : 0)); ctx.clip()
    ctx.fillStyle = light > 0.5 ? '#ffd36b' : light > 0.1 ? '#8a6a5c' : '#232a5e'; ctx.fillRect(-w / 2, -h / 2, w, h)
    ctx.fillStyle = light > 0.5 ? '#ffe9a8' : light > 0.1 ? '#a88468' : '#2f3873'; for (let i = 0; i < 4; i++) ctx.fillRect(-w / 2 + 6 + i * 24, -h / 2, 10, h)
    // cabecero y almohada
    const bed = (1 - up) * 1, by = h / 2 - 24 + up * 30
    ctx.fillStyle = '#7a4a2c'; rr(ctx, -w / 2 + 4, by - 22, w - 8, 50, 10); ctx.fill()
    ell(ctx, -6, by + 4, 34, 15, light > 0.1 ? '#fff' : '#c9d2f2'); ell(ctx, -6, by, 26, 9, light > 0.1 ? '#fff' : '#dbe2fa')
    const mane = get(maneSrc('mabel')), head = get(headSrc('mabel', mood)); const br = Math.sin(t * 2.1) * (1 - up)
    const cx = -4 + up * 4 + shake, cy = by - 6 - up * 34 + br, ang = -1.15 * bed
    if (!empty) {
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(ang)
    if (mane) ctx.drawImage(mane, -D / 2, -D * 0.4167, D, D)
    if (up > 0.35) { ctx.fillStyle = '#ff9ec4'; rr(ctx, -23, 26, 46, 40, 12); ctx.fill(); for (const [a, b] of [[-14, 36], [12, 38], [-2, 44]]) { circ(ctx, a, b, 2.4, '#fff'); circ(ctx, a - 2, b - 2.2, 1.4, '#fff'); circ(ctx, a + 2, b - 2.2, 1.4, '#fff') } }
    if (head) ctx.drawImage(head, -D / 2, -D * 0.4167, D, D)
    ctx.restore()
    }
    // colcha con ratones
    if (up < 0.6) { const cyy = h / 2 - 15 + up * 60 - br * 0.6; ctx.fillStyle = '#d6335a'; ctx.beginPath(); ctx.moveTo(-w / 2, cyy + 6); ctx.quadraticCurveTo(10, cyy - 10, w / 2, cyy - 2); ctx.lineTo(w / 2, h); ctx.lineTo(-w / 2, h); ctx.fill(); for (let i = 0; i < 5; i++) { const a = -34 + i * 18, b = cyy + 9 - (i % 2) * 4; circ(ctx, a, b, 3, '#ffd3de'); circ(ctx, a - 2.6, b - 2.8, 1.8, '#ffd3de'); circ(ctx, a + 2.6, b - 2.8, 1.8, '#ffd3de') } }
    ctx.restore()
    // alféizar, manos y linterna
    ctx.fillStyle = '#7a4a2c'; rr(ctx, -w / 2 - 9, h / 2 - 1, w + 18, 8, 3); ctx.fill()
    if (up > 0.7) { for (const s of torch == null ? [-1, 1] : [-1]) { line(ctx, s * 20, 22, s * 27, h / 2 - 3, '#ff9ec4', 11); ell(ctx, s * 28, h / 2 - 2, 8, 5.6, SKIN) }
      if (torch != null) { ctx.save(); ctx.translate(20, h / 2 - 8); line(ctx, -2, -10, 4, 0, '#ff9ec4', 11); ctx.rotate(torch - Math.PI / 2); ctx.fillStyle = '#39405e'; rr(ctx, -5, -6, 10, 18, 3); ctx.fill(); poly(ctx, [[-9, 20], [9, 20], [6, 11], [-6, 11]], '#565f86'); ell(ctx, 0, 20, 9, 2.8, '#fff9d0'); ctx.restore(); ell(ctx, 20, h / 2 - 6, 7, 6, SKIN) } }
    ctx.restore()
  }
}
