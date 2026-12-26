// Todo lo que sale en las escenas de combate y de recogida, dibujado a mano sobre un canvas. Cada función pinta una cosa en su sitio y no guarda nada.
export const TINTA = '#33241c'
export const EQ = [{ c: '#e0446f', o: '#8f1f42', l: '#ffc9d8' }, { c: '#2f7dd6', o: '#174a87', l: '#c4dfff' }]
const tau = Math.PI * 2, { sin, cos, min, max, abs, floor, hypot, PI } = Math
export const tramo = (t, a, d) => min(1, max(0, (t - a) / d))
export const suave = (x) => x * x * (3 - 2 * x)
export const frena = (x) => 1 - (1 - x) ** 3
export const rebota = (x) => { const n = 7.5625, d = 2.75; if (x < 1 / d) return n * x * x; if (x < 2 / d) return n * (x -= 1.5 / d) * x + 0.75; if (x < 2.5 / d) return n * (x -= 2.25 / d) * x + 0.9375; return n * (x -= 2.625 / d) * x + 0.984375 }
export const pum = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 + 2.2 * (x - 1) ** 3 + 1.2 * (x - 1) ** 2)
export const azar = (n) => { const x = sin(n * 127.1 + 311.7) * 43758.5453; return x - floor(x) } // siempre el mismo para el mismo número
export const mezcla = (a, b, k) => a + (b - a) * k

const memo = new Map()
const P = (d) => { let p = memo.get(d); if (!p) memo.set(d, p = new Path2D(d)); return p }
export function traza(c, d, f, s = TINTA, l = 2) { const p = P(d); if (f) { c.fillStyle = f; c.fill(p) } if (s) { c.strokeStyle = s; c.lineWidth = l; c.lineJoin = c.lineCap = 'round'; c.stroke(p) } }
export function bola(c, x, y, r, f, s = TINTA, l = 2) { c.beginPath(); c.arc(x, y, max(0, r), 0, tau); if (f) { c.fillStyle = f; c.fill() } if (s) { c.strokeStyle = s; c.lineWidth = l; c.stroke() } }
export function ovalo(c, x, y, a, b, f, s, l = 2, g = 0) { c.beginPath(); c.ellipse(x, y, max(0, a), max(0, b), g, 0, tau); if (f) { c.fillStyle = f; c.fill() } if (s) { c.strokeStyle = s; c.lineWidth = l; c.stroke() } }
export function en(c, x, y, s, g, f) { c.save(); c.translate(x, y); if (g) c.rotate(g); if (Array.isArray(s)) c.scale(...s); else if (s !== 1) c.scale(s, s); f(); c.restore() }
export function letra(c, t, x, y, px, f = '#fff', s = TINTA, l = px * 0.24, fam = "'Vollkorn SC', Georgia, serif", w = 900) { c.font = `${w} ${px}px ${fam}`; c.textAlign = 'center'; c.textBaseline = 'middle'; if (s) { c.strokeStyle = s; c.lineWidth = l; c.lineJoin = 'round'; c.strokeText(t, x, y) } c.fillStyle = f; c.fillText(t, x, y) }
export const sombra = (c, x, y, a, k = 0.26) => ovalo(c, x, y, a, a * 0.27, `rgba(40,30,60,${k})`)

// ---------- figuras ----------
// Dónde tiene la mano en las poses en las que lleva algo, con los pies en 0,0 y mirando a la derecha
const MANO = { usa: [39, -49], quieto: [-6, -42] }
const poseDe = (o) => (o.paso != null ? (sin(o.paso) > 0 ? 'corre' : 'corre2') : o.algo ? 'usa' : 'quieto')
// F: { hoja, marcos }. o: { x, y (pies), s, dir, pose, paso, alto, gira, algo, mareo, aplasta, t }. Las hojas las hace figuras.js: miran a la derecha y se les da la vuelta
const PIXELES = 2.5 // por unidad, en las hojas de figuras.js
export function persona(c, F, o) {
  const { x, y, s = 1, dir = 1, paso = null, alto = 0, gira = 0, algo, mareo = 0, aplasta = 0, t = 0 } = o, pose = o.pose || poseDe(o), m = F.marcos?.[pose] || F.marcos?.quieto
  if (!o.sinSombra) sombra(c, x, y, 29 * s * (1 - min(0.5, alto / 160)), 0.3 * (1 - min(0.7, alto / 160)))
  const vive = pose === 'quieto' || pose === 'usa' ? sin(t * 2.6) * 0.012 : 0, b = paso == null ? 0 : abs(cos(paso)) * 6
  c.save(); c.translate(x, y - alto - b * s); c.scale(s * (1 + aplasta * 0.2 - vive), s * (1 - aplasta * 0.2 + vive)); if (gira) { c.translate(0, -48); c.rotate(gira); c.translate(0, 48) }
  if (F.hoja && m) { c.save(); c.scale(dir, 1); c.drawImage(F.hoja, m[0], m[1], m[2], m[3], -m[4] / PIXELES, -m[5] / PIXELES, m[2] / PIXELES, m[3] / PIXELES); c.restore() }
  if (algo) { const [hx, hy] = MANO[pose] || MANO.usa; c.save(); c.translate(dir * hx, hy); algo(); c.restore() }
  if (mareo) for (let i = 0; i < 4; i++) { const g = t * 4 + i * 1.57; estrella(c, cos(g) * 34, -122 + sin(g) * 8, 6.5, '#ffe25a') }
  c.restore()
}
export function zapatilla(c) {
  traza(c, 'M-27 7Q-29 12 -23 12H24Q30 11 28 5z', '#8a5a34', TINTA, 2.500)
  traza(c, 'M-27 7Q-29 -6 -16 -7Q-6 -6 0 -9Q16 -13 25 -4Q30 1 28 6z', '#c23a4a', TINTA, 2.500)
  traza(c, 'M4 -9L10 6M14 -9L20 6M0 -3L27 0', null, '#f3d9a0', 1.800); traza(c, 'M-26 -2Q-18 3 -9 1Q-3 -1 -1 -8', null, '#fff5e6', 6)
}
export function estrella(c, x, y, r, f = '#ffd84a', g = 0) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = g - PI / 2 + (i * PI) / 5, q = i % 2 ? r * 0.45 : r; c.lineTo(x + cos(a) * q, y + sin(a) * q) } c.closePath(); c.fillStyle = f; c.fill(); c.strokeStyle = '#8a5a12'; c.lineWidth = 1.300; c.stroke() }

// ---------- dado ----------
// Cubo de verdad: cada cara es una transformación del canvas, así que gira entero sin librerías
const CARAS = [[0, 0, 1], [0, 0, -1], [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0]], EJES = [[[1, 0, 0], [0, 1, 0]], [[-1, 0, 0], [0, 1, 0]], [[0, 0, -1], [0, 1, 0]], [[0, 0, 1], [0, 1, 0]], [[1, 0, 0], [0, 0, -1]], [[1, 0, 0], [0, 0, 1]]]
const PINTAS = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, 1], [-1, 1], [1, -1]], 5: [[-1, -1], [1, 1], [-1, 1], [1, -1], [0, 0]], 6: [[-1, -1], [1, 1], [-1, 1], [1, -1], [-1, 0], [1, 0]] }
const GUSTO = { 0: ['#ea4f7b', '#fff', '#7c1a39'], 1: ['#3a88e0', '#fff', '#123c70'], barrio: ['#e0b070', '#3a2210', '#5a3818'], copa: ['#f7b733', '#5a2f08', '#8a5208'], nieve: ['#f4faff', '#2f6fae', '#5b86ad'], picaro: ['#5a3f94', '#ffe066', '#1f1633'] }
const claro = (h, k) => { const n = parseInt(h.slice(1), 16), f = (v) => max(0, min(255, Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k)))); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})` }
export function dado(c, x, y, l, v, gx, gy, gz, tipo, alfa = 1) {
  const [f, p, s] = GUSTO[tipo], h = l / 2, cx = cos(gx), sx = sin(gx), cy = cos(gy), sy = sin(gy), cz = cos(gz), sz = sin(gz)
  const R = ([a, b, d]) => { let X = a * cy + d * sy, Z = -a * sy + d * cy, Y = b * cx - Z * sx; Z = b * sx + Z * cx; return [X * cz - Y * sz, X * sz + Y * cz, Z] }
  const lados = [1, 2, 3, 4, 5, 6].filter((n) => n !== v && n !== 7 - v), num = [v, 7 - v, lados[0], 7 - lados[0], lados.find((n) => n !== lados[0] && n !== 7 - lados[0])]; num.push(7 - num[4])
  c.save(); c.globalAlpha *= alfa
  CARAS.forEach((n, i) => {
    const N = R(n); if (N[2] <= 0.02) return
    const U = R(EJES[i][0]), V = R(EJES[i][1]), luz = N[2] * 0.55 - N[1] * 0.5 - N[0] * 0.2
    c.save(); c.transform(U[0] * h, U[1] * h, V[0] * h, V[1] * h, x + N[0] * h, y + N[1] * h)
    c.beginPath(); c.roundRect(-1, -1, 2, 2, 0.34); c.fillStyle = claro(f, luz > 0.55 ? (luz - 0.55) * 0.5 : (luz - 0.55) * 0.75); c.fill(); c.lineWidth = 0.13; c.strokeStyle = s; c.stroke()
    c.fillStyle = p; for (const [a, b] of PINTAS[num[i]]) { c.beginPath(); c.arc(a * 0.52, b * 0.52, num[i] === 1 ? 0.27 : 0.2, 0, tau); c.fill() }
    c.restore()
  })
  c.restore()
}

// ---------- nieve, humo, chispas ----------
export function nieve(c, x, y, r, g = 0) {
  bola(c, x, y, r, '#fbfdff', '#6d8bab', max(1.500, r * 0.07)); c.save(); c.beginPath(); c.arc(x, y, r * 0.95, 0, tau); c.clip(); bola(c, x + r * 0.3, y + r * 0.35, r * 0.95, null, 'rgba(150,185,220,.5)', r * 0.35)
  for (let i = 0; i < (r > 24 ? 9 : 4); i++) { const a = g + azar(i + 3) * tau, q = r * (0.2 + 0.65 * azar(i + 20)); ovalo(c, x + cos(a) * q, y + sin(a) * q, r * 0.13, r * 0.07, 'rgba(120,160,200,.42)', null, 0, a) }
  c.restore(); ovalo(c, x - r * 0.35, y - r * 0.42, r * 0.22, r * 0.13, '#fff', null, 0, -0.6)
}
export function salpica(c, x, y, k, r = 26, n = 11, f = '#fff', s = '#8fb0d0') { if (k <= 0 || k >= 1) return; c.globalAlpha = 1 - k * k; for (let i = 0; i < n; i++) { const a = azar(i + x) * tau, q = frena(k) * r * (0.5 + azar(i * 3 + y)); bola(c, x + cos(a) * q, y + sin(a) * q * 0.8 + k * k * 16, (1 - k * 0.7) * r * (0.1 + 0.13 * azar(i + 9)), f, s, 1.200) } c.globalAlpha = 1 }
export function humo(c, x, y, k, r = 46, f = ['#6b4fa3', '#8e74c4', '#c5b3e8']) { if (k <= 0 || k >= 1) return; c.globalAlpha = min(1, (1 - k) * 1.800); for (let i = 0; i < 13; i++) { const a = azar(i) * tau, q = frena(k) * r * (0.3 + 0.8 * azar(i + 40)); bola(c, x + cos(a) * q, y + sin(a) * q * 0.9 - k * 22, r * (0.24 + 0.2 * azar(i + 7)) * (0.6 + k * 0.6), f[i % 3], '#2c1f4a', 1.600) } c.globalAlpha = 1 }
export function rayo(c, x, y, k, alto = 230) {
  if (k <= 0 || k >= 1) return
  const f = 1 - k * k; c.globalAlpha = f; c.beginPath(); let a = [], b = []; for (let i = 0; i <= 6; i++) { const q = (i / 6) * alto, w = (1 - i / 7) * 13 + 2, d = i === 0 || i === 6 ? 0 : (azar(i + floor(k * 9)) - 0.5) * 38; a.push([x + d - w / 2, y - alto + q]); b.unshift([x + d + w / 2, y - alto + q]) }
  for (const p of a.concat(b)) c.lineTo(...p); c.closePath(); c.lineJoin = 'round'; c.strokeStyle = 'rgba(255,214,60,.55)'; c.lineWidth = 20; c.stroke(); c.strokeStyle = '#b97a06'; c.lineWidth = 5; c.stroke(); c.fillStyle = '#fff6b8'; c.fill()
  for (let i = 0; i < 8; i++) { const g = (i / 8) * tau, q = frena(k) * 40; c.beginPath(); c.moveTo(x + cos(g) * q, y + sin(g) * q * 0.6); c.lineTo(x + cos(g) * (q + 11), y + sin(g) * (q + 11) * 0.6); c.strokeStyle = '#ffd21f'; c.lineWidth = 4; c.stroke() } c.globalAlpha = 1
}
export function confeti(c, k, w, h, cols, n = 90) { if (k <= 0) return; for (let i = 0; i < n; i++) { const v = 0.5 + azar(i) * 0.8, y = -20 + (k * v * h * 0.7) % (h + 60), x = (200 + (azar(i + 80) - 0.5) * w + sin(k * 3 + i) * 14); en(c, x, y, [1, cos(k * 9 * v + i)], i + k * 4, () => { c.fillStyle = cols[i % cols.length]; c.fillRect(-3.500, -5.500, 7, 11) }) } }
export function copos(c, t, w, h, n = 48) { c.fillStyle = 'rgba(255,255,255,.9)'; c.beginPath(); for (let i = 0; i < n; i++) { const x = 200 + (azar(i) - 0.5) * w + sin(t + i) * 12, y = (azar(i + 50) * h + t * (26 + 30 * azar(i + 9))) % h, r = 1.300 + azar(i + 5) * 2; c.moveTo(x + r, y); c.arc(x, y, r, 0, tau) } c.fill() }

// ---------- cosas ----------
export function rollito(c, muerde = 0) { // el kebab enrollado en su papel
  if (muerde < 1) { const y = -26 + muerde * 20; traza(c, `M-9 ${y + 7}Q-13 ${y - 3} -5 ${y - 3}Q-1 ${y - 9} 4 ${y - 3}Q13 ${y - 4} 9 ${y + 7}z`, '#e9c07e'); bola(c, -4, y + 1, 3.200, '#8a4a25', null); bola(c, 3, y, 3.200, '#74b54c', null); bola(c, 0, y + 3, 2.600, '#e2463c', null) }
  traza(c, 'M-10 -14L10 -14L6 14Q0 17 -6 14z', '#f7f3ea'); traza(c, 'M-9 -7L9 -3M-8 1L8 5', null, '#d3433f', 2.600)
}
export function jarra(c, lleno = 1, t = 0) {
  traza(c, 'M15 -18H24Q31 -18 31 -10V4Q31 12 22 12H14', null, TINTA, 9); traza(c, 'M15 -18H24Q31 -18 31 -10V4Q31 12 22 12H14', null, '#dcecf2', 5)
  traza(c, 'M-17 -27H17L15 24Q0 28 -15 24z', '#e9f5f9cc'); if (lleno > 0) { const y = 22 - 46 * lleno; c.save(); c.clip(P('M-17 -27H17L15 24Q0 28 -15 24z')); c.fillStyle = '#f6a81c'; c.fillRect(-20, y, 40, 60); c.fillStyle = '#ffc94d'; c.fillRect(-13, y, 7, 60); for (let i = 0; i < 6; i++) bola(c, -10 + i * 4, 24 - ((t * 30 + i * 13) % max(1, 46 * lleno)), 1.300, '#fff4', null); c.restore(); const e = min(1, lleno * 1.200); for (const [a, r] of [[-12, 6], [-4, 8], [5, 7.500], [13, 6]]) bola(c, a, y - 1, r * e, '#fffdf4', '#cbb98a', 1.500); c.fillStyle = '#fffdf4'; c.fillRect(-15, y - 1, 30, 6 * e) }
  traza(c, 'M-17 -27H17L15 24Q0 28 -15 24z', null, TINTA, 2.500); traza(c, 'M-6 -14V16M5 -14V16', null, '#ffffff88', 3)
}
export function barril(c, g = 0) { // tumbado sobre sus tacos, visto de frente
  traza(c, 'M-30 24L-18 12H18L30 24z', '#6b4226'); bola(c, 0, -10, 33, '#b8743d', TINTA, 3); c.save(); c.beginPath(); c.arc(0, -10, 28, 0, tau); c.clip(); c.translate(0, -10); c.rotate(g); for (let i = -3; i < 4; i++) { c.fillStyle = i % 2 ? '#d89a5b' : '#c98a4a'; c.fillRect(i * 9 - 4.500, -30, 9, 60) } c.strokeStyle = '#8a5530'; c.lineWidth = 1.500; for (let i = -3; i < 4; i++) { c.beginPath(); c.moveTo(i * 9 - 4.500, -30); c.lineTo(i * 9 - 4.500, 30); c.stroke() } c.restore(); bola(c, 0, -10, 28.500, null, '#6f7b85', 5); bola(c, 0, -10, 31, null, TINTA, 1.500); bola(c, 0, -10, 26, null, TINTA, 1.200)
}
export const grifo = (c, abre = 0) => { traza(c, 'M-5 -3H5V9H-5z', '#e3b04b'); traza(c, 'M-3 9H3V15H-3z', '#e3b04b'); en(c, 0, -4, 1, abre * 1.300, () => traza(c, 'M-3 0V-13Q0 -17 3 -13V0z', '#b01f34')) }
export function canon(c, g, retro = 0) { // cañón de nieve de la remontada
  sombra(c, 0, 1, 30); en(c, -retro * 9, 0, 1, 0, () => { en(c, 0, -22, 1, g, () => { traza(c, 'M-20 -14Q-26 0 -20 14L30 11V-11z', '#5aa7d8'); traza(c, 'M26 -13h9v26h-9z', '#f4faff'); traza(c, 'M-4 -13.500V13.500M10 -12.500V12.500', null, '#f4faff', 3.500); traza(c, 'M3 -5v10M-2 -2.500l10 5M-2 2.500l10 -5', null, '#fff', 2) }); for (const r of [13, 9]) bola(c, -4, -11, r, r > 10 ? '#8a5530' : '#d89a5b', TINTA, 2.500); for (let i = 0; i < 4; i++) en(c, -4, -11, 1, i * 0.785 + retro, () => traza(c, 'M-12 0H12', null, TINTA, 2)); bola(c, -4, -11, 3, '#e3b04b') })
}
export function bandera(c, x, y, h, e, t, k = 1) {
  sombra(c, x, y, 16); en(c, x, y, [1, k], 0, () => {
    ovalo(c, 0, 0, 17, 7, '#fbfdff', '#8fb0d0', 2); traza(c, `M-3 0V${-h}H3V0z`, '#8a5a34'); bola(c, 0, -h - 4, 6, '#f6c544')
    if (e == null) return
    c.beginPath(); const n = 10, w = 74, a = 44; for (let i = 0; i <= n; i++) c.lineTo(3 + (i / n) * w, -h + 4 + sin(t * 5 - i * 0.7) * i * 0.7); for (let i = n; i >= 0; i--) c.lineTo(3 + (i / n) * w * (i === n ? 1 : 1) - (i === n ? 0 : 0), -h + 4 + a + sin(t * 5 - i * 0.7) * i * 0.7); c.closePath(); c.fillStyle = EQ[e].c; c.fill(); c.strokeStyle = TINTA; c.lineWidth = 2.500; c.stroke()
    const yy = -h + 26 + sin(t * 5 - 3.500) * 3.500; bola(c, 40, yy, 15, '#fff', EQ[e].o, 2); estrella(c, 40, yy, 10.500, EQ[e].c)
  })
}
export function asador(c, t, queda = 1) { // el pincho de kebab dando vueltas delante de su parrilla
  sombra(c, 0, 0, 46); traza(c, 'M-34 0V-10H34V0z', '#8d979e'); traza(c, 'M24 -10V-150H36V-10z', '#aab4ba'); for (let i = 0; i < 5; i++) { traza(c, `M25 ${-140 + i * 25}h10v18h-10z`, `rgb(255,${Math.round(110 + 60 * sin(t * 6 + i))},40)`, '#7a2a10', 1.500) }
  traza(c, 'M-3 -10H3V-158H-3z', '#c9d2d6'); ovalo(c, -2, -12, 32, 7, '#c9d2d6', TINTA, 2)
  const w = (i) => (12 + i * 2.7) * queda + 5; for (let i = 0; i < 10; i++) { const y = -22 - i * 12.5; ovalo(c, -2, y, w(i), 8.500, i % 2 ? '#a55a2a' : '#8a4520', TINTA, 1.800); for (let k = 0; k < 4; k++) { const g = (t * 2.2 + i * 0.7 + k * 1.57) % tau; if (cos(g) > 0) ovalo(c, -2 + sin(g) * w(i) * 0.86, y + 1, 3.600 * cos(g) + 0.5, 4, i % 2 ? '#d08a4c' : '#c47a3e', null) } }
  bola(c, -2, -151, 9, '#d8392f'); traza(c, 'M-2 -160Q2 -168 8 -167', null, '#4c8a34', 3)
}
export const cuchillo = (c) => { traza(c, 'M-3 -2Q-6 -34 2 -46Q6 -30 4 -2z', '#e8eef2'); traza(c, 'M-4 -3h9v14h-9z', '#5a3a24') }
export const porcion = (c) => { traza(c, 'M-20 -10Q0 -20 20 -10L2 24Q0 27 -2 24z', '#ffd65a'); traza(c, 'M-21 -9Q0 -20 21 -9Q23 -17 18 -18Q0 -27 -18 -18Q-23 -17 -21 -9z', '#d8913f'); for (const [x, y] of [[-6, -5], [7, -3], [0, 8]]) bola(c, x, y, 4.500, '#d23b2c', '#8a1d14', 1.200) }
export const espagueti = (c) => { ovalo(c, 0, 10, 28, 10, '#fff', TINTA, 2); for (let i = 0; i < 5; i++) ovalo(c, (i - 2) * 1.500, 3 - i * 4, 20 - i * 3.600, 7 - i * 0.6, null, i % 2 ? '#e9b44a' : '#f6d071', 4.500); bola(c, -5, -14, 6, '#8a4520'); bola(c, 6, -12, 5.500, '#a55a2a'); traza(c, 'M-10 -8Q0 -3 11 -8', null, '#d23b2c', 5) }
export function olla(c, t) { sombra(c, 0, 0, 44); traza(c, 'M-38 -10H38V0H-38z', '#4a5058'); for (let i = 0; i < 6; i++) traza(c, `M${-27 + i * 11} -10q-5 ${-7 - 3 * sin(t * 9 + i)} 0 -13q5 6 0 13z`, '#4aa3ff', '#ff9d2e', 1.500); traza(c, 'M-36 -64H36V-30Q36 -20 24 -20H-24Q-36 -20 -36 -30z', '#c23a3a'); traza(c, 'M-36 -54H-46V-44H-36M36 -54H46V-44H36', null, TINTA, 5); ovalo(c, 0, -64, 36, 9, '#f6d071', TINTA, 2.500); for (let i = 0; i < 6; i++) ovalo(c, -20 + i * 8, -64 + sin(t * 6 + i) * 2, 7, 3, null, '#dfa63e', 2); c.globalAlpha = 0.6; for (let i = 0; i < 4; i++) { const u = (t * 0.5 + i / 4) % 1; bola(c, -16 + i * 11 + sin(u * 6 + i) * 5, -74 - u * 52, 6 + u * 8, `rgba(255,255,255,${0.7 * (1 - u)})`, null) } c.globalAlpha = 1 }
export function tablon(c, corte) { ovalo(c, 3, 3, 94, 9, 'rgba(40,30,60,.28)'); for (const k of [-1, 1]) traza(c, `M${k * 66 - 4} -22h8v24h-8z`, '#8a5530'); traza(c, 'M-86 -30H92V-20H-86z', '#b8743d'); traza(c, 'M-80 -30Q-82 -41 -74 -41H74Q82 -41 80 -30z', '#d8913f'); traza(c, 'M-72 -41Q0 -49 72 -41Q74 -34 70 -34H-70Q-74 -34 -72 -41z', '#ffd65a', '#d8913f', 1.500); for (let i = 0; i < 9; i++) ovalo(c, -60 + i * 15, -40.500 + (i % 2) * 2.500, 5, 2.600, '#d23b2c', '#8a1d14', 1); c.save(); c.beginPath(); c.rect(-90, -60, 90 + corte, 60); c.clip(); traza(c, 'M-42 -46V-31M-4 -47V-31M34 -46V-31', null, TINTA, 2.500); c.restore() }
export const rueda = (c, g) => { traza(c, 'M-2 -8L14 -34L20 -30L4 -4z', '#5a3a24'); bola(c, 0, 0, 12, '#e8eef2', TINTA, 2.500); en(c, 0, 0, 1, g, () => traza(c, 'M-8 0H8M0 -8V8', null, '#9fb0ba', 2)) }
export function pila(c, k = 1) { traza(c, 'M-5 -29h10v6h-10z', '#c9d2d6'); traza(c, 'M-14 -24h28q3 0 3 3v44q0 3 -3 3h-28q-3 0 -3 -3v-44q0 -3 3 -3z', '#2b3440'); if (k > 0) { c.fillStyle = k < 0.4 ? '#f0803a' : k < 0.8 ? '#ffd21f' : '#5fd068'; c.beginPath(); c.roundRect(-13, 22 - 42 * k, 26, 42 * k, 2); c.fill() } traza(c, 'M4 -15L-9 3H-1L-4 17L10 -3H2z', '#fff6b8', '#8a5a12', 1.600) }
export function cinta(c, t, gira) { sombra(c, 0, 4, 60); traza(c, 'M-58 -10H52Q60 -10 60 -3Q60 4 52 4H-58Q-66 4 -66 -3Q-66 -10 -58 -10z', '#39424c'); for (let i = 0; i < 9; i++) { const x = -56 + ((i * 13 + 130 - ((t * 90 * gira) % 13)) % 113); traza(c, `M${x} -9v3`, null, '#8b98a3', 2) } traza(c, 'M50 -8L58 -84H42', null, TINTA, 9); traza(c, 'M50 -8L58 -84H42', null, '#c9d2d6', 5); traza(c, 'M44 -98h28v18h-28z', '#1d2b22'); traza(c, `M48 -89l4 0l3 ${-6 * abs(sin(t * 8))}l4 ${9 * abs(sin(t * 8))}l3 -3h6`, null, '#5fe07a', 2) }
export const billete = (c) => { traza(c, 'M-24 -13H24V-4A4 4 0 0 0 24 4V13H-24V4A4 4 0 0 0 -24 -4z', '#ffe9b0'); traza(c, 'M10 -12V12', null, '#b98a45', 1.500); en(c, -7, 0, 0.62, 0, () => { traza(c, 'M-17 -10h34v17h-34z', '#d8392f'); traza(c, 'M-13 -7h8v6h-8zM-2 -7h8v6h-8z', '#d7f2ff', TINTA, 1.500); bola(c, -9, 8, 4, '#222'); bola(c, 9, 8, 4, '#222') }); letra(c, '1', 17, 1, 13, '#8f1f42', null, 0) }
// gente: las figuras de quienes van en el autobús
export function autobus(c, t, anda, puerta, gente, cartel) {
  ovalo(c, 0, 3, 134, 11, 'rgba(40,30,60,.28)'); c.save(); c.translate(0, sin(t * 26) * (anda ? 1.1 : 0.4))
  traza(c, 'M-122 -118Q-124 -128 -112 -128H104Q122 -128 124 -104L128 -46V-18Q128 -12 120 -12H-114Q-122 -12 -122 -18z', '#e2463c', TINTA, 3); traza(c, 'M-122 -48H128V-36H-122z', '#fff3dc', null); traza(c, 'M-122 -48H128M-122 -36H128', null, TINTA, 1.500)
  traza(c, 'M-60 -146H60V-128H-60z', '#1d2b22'); letra(c, cartel, 0, -136, 12.5, '#ffd84a', null, 0, "'Alegreya Sans', sans-serif", 800)
  for (let i = 0; i < 4; i++) { const x = -92 + i * 46; if (i === 3) continue; c.save(); c.beginPath(); c.roundRect(x - 19, -114, 38, 54, 5); c.fillStyle = '#d7f2ff'; c.fill(); c.clip(); const f = gente[i]; if (f) persona(c, f, { t, x: x - 1, y: -31 + abs(sin(t * 6 + i)) * 3, s: 0.62, pose: 'quieto', sinSombra: 1 }); c.restore(); c.beginPath(); c.roundRect(x - 19, -114, 38, 54, 5); c.strokeStyle = TINTA; c.lineWidth = 2.500; c.stroke() }
  c.fillStyle = '#3a2418'; c.fillRect(28, -116, 40, 100); for (const k of [0, 1]) { const w = 20 * (1 - puerta * 0.75), x = k ? 68 - w : 28; traza(c, `M${x} -116h${w}v100h${-w}z`, '#bfe3f2') } traza(c, 'M78 -114H102Q110 -114 112 -102L117 -62H78z', '#d7f2ff', TINTA, 2.500)
  bola(c, 122, -28, 6, '#fff3a8'); traza(c, 'M-122 -124Q-80 -106 -40 -124Q0 -106 40 -124Q80 -106 116 -122', null, '#2c7a3f', 5); for (let i = 0; i < 12; i++) bola(c, -112 + i * 20, -116 - 6 * cos((i * 20 / 80) * tau), 3.600, ['#ffd84a', '#ff8fb0', '#8fd0ff'][(i + floor(t * 4)) % 3], '#0004', 1); c.restore()
  for (const x of [-74, 90]) { bola(c, x, -12, 17, '#2a2a2a', TINTA, 2.500); bola(c, x, -12, 8.500, '#c9d2d6'); en(c, x, -12, 1, anda ? t * 14 : 0, () => traza(c, 'M-7 0H7M0 -7V7', null, '#7f919e', 2)) }
}
