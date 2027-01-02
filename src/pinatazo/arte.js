// Los dibujos de Piñatazo: piñatas, secuaces, proyectiles, aliados, lo que se pone en el camino y el árbol.
// Todo se dibuja mirando a la derecha y con el centro en 0,0; pinta.js pide cada uno a su tamaño y lo guarda ya pintado.
import { JEFES, PINATAS } from './datos'

const { PI, sin, cos, max } = Math, TAU = PI * 2, INK = '#2a1420'
const el = (c, x, y, rx, ry = rx, g = 0) => { c.beginPath(); c.ellipse(x, y, rx, ry, g, 0, TAU) }
const ll = (c, f, s, w = 2) => { if (f) { c.fillStyle = f; c.fill() } if (s) { c.strokeStyle = s; c.lineWidth = w; c.stroke() } }
const P = (d) => new Path2D(d)
const tr = (c, d, f, s, w = 2) => { const p = typeof d === 'string' ? P(d) : d; if (f) { c.fillStyle = f; c.fill(p) } if (s) { c.strokeStyle = s; c.lineWidth = w; c.stroke(p) } return p }
const cad = (c) => { c.lineCap = c.lineJoin = 'round' }

// Papel de seda: tiras con flecos, de abajo arriba, metidas en la silueta; luego el volumen y el contorno
function papel(c, d, cols, [x0, y0, x1, y1], alto = 6, borde = 2.4) {
  const p = typeof d === 'string' ? P(d) : d, pico = alto * 0.85
  c.save(); c.clip(p); c.fillStyle = cols[0]; c.fillRect(x0, y0, x1 - x0, y1 - y0)
  for (let y = y1 + alto, i = Math.ceil((y1 - y0) / alto) + 1; y > y0 - alto; y -= alto, i--) {
    for (const [dy, f] of [[1.6, 'rgba(40,0,30,.2)'], [0, cols[((i % cols.length) + cols.length) % cols.length]]]) {
      c.beginPath(); c.moveTo(x0, y - alto + dy); c.lineTo(x1, y - alto + dy); c.lineTo(x1, y + dy)
      for (let x = x1, k = 0; x > x0; x -= pico, k++) c.quadraticCurveTo(x - pico * 0.12, y + pico * (k % 2 ? 0.75 : 1) + dy, x - pico, y + dy)
      c.closePath(); c.fillStyle = f; c.fill()
    }
  }
  const w = x1 - x0, h = y1 - y0, g = c.createRadialGradient(x0 + w * 0.34, y0 + h * 0.24, 0, x0 + w * 0.5, y0 + h * 0.5, max(w, h) * 0.66)
  g.addColorStop(0, 'rgba(255,255,255,.5)'); g.addColorStop(0.42, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(50,0,50,.42)'); c.fillStyle = g; c.fillRect(x0, y0, w, h)
  c.restore(); cad(c); c.strokeStyle = INK; c.lineWidth = borde; c.stroke(p)
}
// Ojos de mala uva y boca torcida
function cara(c, x, y, k = 1, boca = true) {
  c.save(); c.translate(x, y); c.scale(k, k); cad(c)
  for (const s of [-1, 1]) { el(c, s * 5, 0, 4.4, 5); ll(c, '#fff', INK, 1.5); el(c, s * 5 + 1.4, 0.8, 2, 2.5); ll(c, INK); el(c, s * 5 + 2, -0.4, 0.8); ll(c, '#fff') }
  tr(c, 'M-10.500 -7.500L-1.500 -3.500M10.500 -7.500L1.500 -3.500', null, INK, 2.5)
  if (boca) { tr(c, 'M-5 7.500Q1 5 7 7Q5 12.500 0 12Q-4 11.500 -5 7.500z', '#6d0f2c', INK, 1.5); tr(c, 'M-3 7.700L-1 9.600L1 7.100L3 9.200L5 7.100', '#fff') }
  c.restore()
}
// Zapatillas que corren. f: 0 a 3
function pies(c, xs, y, f, k = 1, col = '#fff') {
  xs.forEach((x, i) => { const a = (f / 4) * TAU + i * PI + (i >> 1) * 0.6, dx = cos(a) * 5 * k, up = max(0, sin(a)) * 5 * k; cad(c); c.beginPath(); c.moveTo(x, y - 7 * k); c.lineTo(x + dx, y - up); c.strokeStyle = INK; c.lineWidth = 5.4 * k; c.stroke(); c.strokeStyle = '#f2c9a0'; c.lineWidth = 2.6 * k; c.stroke(); c.save(); c.translate(x + dx, y - up); c.rotate(up > 1 ? 0.35 : 0); tr(c, `M${-4 * k} ${-3 * k}Q${3 * k} ${-5 * k} ${7 * k} ${0}Q${7 * k} ${3 * k} ${4 * k} ${3 * k}H${-3 * k}Q${-5 * k} ${2 * k} ${-4 * k} ${-3 * k}z`, col, INK, 1.7 * k); c.restore() })
}
const borla = (c, x, y, a, cols, k = 1) => { c.save(); c.translate(x, y); c.rotate(a); cad(c); for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(i * 1.2 * k, 5 * k, i * 2.3 * k, 10 * k); c.strokeStyle = cols[(i + 2) % cols.length]; c.lineWidth = 2 * k; c.stroke() } el(c, 0, 0, 2.3 * k); ll(c, cols[0], INK, 1.2); c.restore() }
const caja = (c, x, y, w, h, a, b) => { c.beginPath(); c.roundRect(x, y, w, h, 2); ll(c, a, INK, 1.8); c.fillStyle = b; c.fillRect(x + w * 0.4, y + 1, w * 0.2, h - 2); c.fillRect(x + 1, y + h * 0.3, w - 2, h * 0.16) }

const estrella = (n, R, r, g = -PI / 2) => { const p = new Path2D(); for (let i = 0; i < n * 2; i++) { const a = g + (i * PI) / n, q = i % 2 ? r : R; p[i ? 'lineTo' : 'moveTo'](cos(a) * q, sin(a) * q) } p.closePath(); return p }

// Un elfo de ???. s: { ropa, gorro, cargado }
function elfo(c, f, ropa, gorro, trasto, bueno) {
  trasto?.(c); pies(c, [-4, 5], 21, f, 0.95, ropa)
  papel(c, 'M-10 2Q0 -3 10 2L12 15Q0 19 -12 15z', [ropa, ropa], [-13, -3, 13, 19], 30, 2.2); tr(c, 'M-11.500 11Q0 14.500 11.500 11', null, '#3a2010', 3.4); el(c, 1, 12.600, 2.300); ll(c, '#ffd23f', INK, 1)
  const b = sin((f / 4) * TAU) * 4; cad(c); for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 9, 4); c.quadraticCurveTo(s * 15, 6, s * 14 + 2, 9 + b * s); c.strokeStyle = INK; c.lineWidth = 7; c.stroke(); c.strokeStyle = ropa; c.lineWidth = 4; c.stroke(); el(c, s * 14 + 2, 9 + b * s, 3); ll(c, '#ffcfa6', INK, 1.4) }
  tr(c, 'M-12 -9L-22 -15L-13 -3zM12 -9L22 -15L13 -3z', '#f2b98d', INK, 1.8); el(c, 0, -8, 13.500, 12); ll(c, '#ffcfa6', INK, 2.2)
  el(c, -8, -2.500, 2.800, 1.800); ll(c, '#ff8f7c'); el(c, 9, -2.500, 2.800, 1.800); ll(c, '#ff8f7c')
  if (bueno) { for (const s of [-1, 1]) { el(c, s * 5 + 1, -7, 2.100, 2.800); ll(c, INK) } tr(c, 'M-4 -1.500Q1 4.500 7 -1.500z', '#8c1f38', INK, 1.400) } else cara(c, 1, -7, 0.78, true)
  tr(c, 'M-14.500 -13Q-11 -31 -17 -35Q4 -36 14.500 -13z', gorro, INK, 2.200); el(c, -18, -34, 3.800); ll(c, bueno ? '#fff' : '#ffd45a', INK, 1.500); c.beginPath(); c.roundRect(-16, -16.500, 32, 6, 3); ll(c, '#fff', INK, 1.700)
}

const DIBUJO = {
  bola(c, f, K) {
    pies(c, [-6, 6], 21, f); borla(c, -13, 9, 0.5, K.papel); borla(c, 13, 9, -0.5, K.papel); tr(c, 'M-3 -19Q0 -27 3 -19', null, INK, 2.400)
    papel(c, 'M0 -19A17 17 0 1 1 -.01 -19z', K.papel, [-18, -20, 18, 17], 6.500); cara(c, 2, -5)
  },
  pez(c, f, K) {
    pies(c, [-3, 8], 21, f); c.save(); c.translate(-15, -2); c.rotate(sin((f / 4) * TAU) * 0.28); papel(c, 'M2 0L-13 -13Q-9 0 -13 13z', [K.papel[2], K.papel[0]], [-14, -14, 4, 14], 5, 2.200); c.restore()
    papel(c, 'M-2 -15L8 -24L13 -11z', [K.papel[2]], [-3, -25, 14, -10], 5, 2); papel(c, 'M-18 -2Q-8 -18 8 -16Q23 -12 23 0Q22 13 6 15Q-9 15 -18 -2z', K.papel, [-19, -18, 24, 16], 6); cara(c, 10, -4, 0.95)
  },
  cactus(c, f, K) {
    pies(c, [-5, 6], 22, f); papel(c, 'M-9 4H-15Q-20 4 -20 -2V-7A3.800 3.800 0 0 1 -12.500 -7V-3H-9zM9 0H13V-9A3.800 3.800 0 0 1 20.500 -9V0Q20 7 14 7H9z', K.papel, [-21, -14, 21, 8], 5, 2.200)
    papel(c, 'M-11 16V-12A11 12 0 0 1 11 -12V16Q0 20 -11 16z', K.papel, [-12, -25, 12, 20], 6.500); c.save(); c.translate(3, -25); for (let i = 0; i < 5; i++) { c.rotate(TAU / 5); el(c, 0, -4, 2.700, 3.600); ll(c, '#ff5fa2', INK, 1.200) } el(c, 0, 0, 2.400); ll(c, '#ffd23f', INK, 1); c.restore(); cara(c, 1, -7, 0.88)
  },
  estrella(c, f, K) {
    pies(c, [-7, 7], 22, f, 1, '#ff5f4a'); const p = estrella(5, 25, 13); for (let i = 1; i < 5; i++) { const a = -PI / 2 + (i * TAU) / 5; if (i !== 2 && i !== 3) borla(c, cos(a) * 24, sin(a) * 24, a - PI / 2, ['#ff4f97', '#fff', '#3f9bff'], 0.9) }
    c.save(); c.translate(0, -2); papel(c, p, K.papel, [-25, -26, 25, 22], 6.500); c.restore(); cara(c, 1, -4)
  },
  burro(c, f, K) { cuadrupedo(c, f, K.papel, 1, false) },
  turron(c, f, K, reves) {
    pies(c, [-11, 11], 24, f, 1.1); c.save(); c.rotate(-0.07); c.beginPath(); c.roundRect(-24, -19, 48, 36, 5); const g = c.createLinearGradient(0, -19, 0, 17); g.addColorStop(0, '#e6b878'); g.addColorStop(1, '#a96a30'); ll(c, g, INK, 2.600)
    for (const [x, y, a] of [[-17, -12, 0.4], [-6, -14, -0.5], [6, -11, 0.9], [17, -13, 0.1], [-16, 2, -0.7], [17, 1, 0.6], [-14, 12, 0.2], [0, 12, -0.3], [14, 12, 0.8], [-4, 3, 1.1]]) { el(c, x, y, 4.800, 3, a); ll(c, '#fff0d2', '#7a4a1c', 1.200); el(c, x - 1, y - 0.800, 1.700, 0.900, a); ll(c, '#fff') }
    c.fillStyle = '#fff6e2'; for (const y of [-20.500, 14.500]) { c.beginPath(); c.roundRect(-25.500, y, 51, 5, 2); ll(c, '#fff6e2', INK, 1.800) } c.restore(); cara(c, 1, -5, 1.25)
    c.save(); c.translate(-15, -25); c.rotate(-0.2); c.beginPath(); c.roundRect(-11, -6, 24, 11, 3); ll(c, '#d3283f', INK, 1.700); c.fillStyle = '#fff'; c.font = '900 8.500px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.translate(1, 0); if (reves) c.scale(-1, 1); c.fillText('DURO', 0, 0); c.restore()
  },
  globo(c, f, K) { // cuelga de tres globos y va pataleando
    const a = sin((f / 4) * TAU); cad(c); for (const [x, y] of [[-15, -37], [15, -38], [0, -46]]) tr(c, `M0 -9Q${x * 0.3} -20 ${x} ${y + 12}`, null, INK, 1.700)
    for (const [x, y, q] of [[-15, -38, '#3f9bff'], [15, -39, '#ffc21a'], [0, -48, '#ff4f97']]) { el(c, x + a * 1.500, y, 11.500, 13.500); ll(c, q, INK, 2.200); tr(c, `M${x + a * 1.500 - 3} ${y + 13}H${x + a * 1.500 + 3}L${x + a * 1.500} ${y + 17}z`, q, INK, 1.500); el(c, x + a * 1.500 - 4, y - 5, 3, 4.500, 0.4); ll(c, 'rgba(255,255,255,.75)') }
    for (const s of [-1, 1]) { c.save(); c.translate(s * 7, 15); c.rotate(a * 0.45 * s + 0.2); tr(c, 'M0 0V9', null, INK, 6); tr(c, 'M0 0V9', null, '#f2c9a0', 3); tr(c, 'M-4 8Q3 6 7 11Q6 14 -3 13z', '#fff', INK, 1.600); c.restore() }
    borla(c, -16, 4, 0.5, K.papel); borla(c, 16, 4, -0.5, K.papel); papel(c, 'M0 -11Q17 -10 17 3Q16 18 0 18Q-16 18 -17 3Q-17 -10 0 -11z', K.papel, [-18, -12, 18, 19], 6); cara(c, 2, 1)
  },
  zambomba(c, f, K) { // tinaja con su piel y su caña
    pies(c, [-7, 8], 22, f, 1.05, '#2f9a55'); const a = sin((f / 4) * TAU) * 5; cad(c); tr(c, `M0 -20V${-40 + a}`, null, INK, 6); tr(c, `M0 -20V${-40 + a}`, null, '#e8c27a', 3.200); el(c, 0, -41 + a, 3.400); ll(c, '#d3283f', INK, 1.500)
    papel(c, 'M-15 -14Q-25 4 -14 17Q0 22 14 17Q25 4 15 -14z', [K.papel[0], '#e38c4f'], [-25, -15, 25, 21], 9); tr(c, 'M-19 -5L-12 -1L-6 -5L0 -1L6 -5L12 -1L19 -5', null, K.papel[2], 3); el(c, 0, -15, 17, 6.500); ll(c, '#fff0cc', INK, 2.200); tr(c, 'M-17 -13Q0 -4 17 -13', null, '#d3283f', 3.200); cara(c, 2, 5, 0.95)
  },
  elfo(c, f) { elfo(c, f, '#2f9a55', '#d3283f', (q) => { tr(q, 'M-8 6Q-26 -6 -25 8Q-24 20 -10 16z', '#8a5a2b', INK, 2); tr(q, 'M-13 2Q-16 -4 -20 -3', null, '#ffe27a', 2.200) }) },
  celo(c, f) { elfo(c, f, '#7a4bd0', '#5a2fb0', (q) => { el(q, -15, 2, 13.500); ll(q, '#f6d98a', INK, 2.200); el(q, -15, 2, 9); ll(q, null, 'rgba(160,110,30,.5)', 1.400); el(q, -15, 2, 5.600); ll(q, '#fff', INK, 2) }) },
  carbon(c, f, K) { // un terrón de carbón dulce
    pies(c, [-6, 7], 21, f, 1, '#ff5f4a'); for (const s of [-1, 1]) borla(c, s * 16, 7, -0.5 * s, ['#ff4f97', '#ffe27a', '#58d0ff'], 0.95)
    papel(c, 'M-17 8L-20 -6L-11 -17L2 -21L15 -15L21 -2L16 11L3 17L-9 16z', K.papel, [-21, -22, 22, 18], 6.500); tr(c, 'M-11 -17L-5 -9L-20 -6M-5 -9L2 -21M15 -15L9 7L21 -2M9 7L3 17M9 7L-9 16', null, 'rgba(255,255,255,.3)', 1.500)
    for (const [x, y] of [[-13, 2], [-8, -14], [12, -12], [15, 4], [-3, 13]]) { el(c, x, y, 1.500); ll(c, '#fff') } cara(c, 2, -5)
  },
  topo(c, f, K) { // con casco de minero
    pies(c, [-7, 7], 22, f, 1, '#3a4a6a'); const a = sin((f / 4) * TAU) * 2
    papel(c, 'M-17 15V-3A17 17 0 0 1 17 -3V15Q0 21 -17 15z', K.papel, [-18, -21, 18, 20], 6.500); el(c, 1, 9, 10, 7); ll(c, '#e9cdb6')
    for (const s of [-1, 1]) { c.save(); c.translate(s * 17, 4 + a * s); c.rotate(s * 0.35); el(c, 0, 0, 6, 5); ll(c, '#ffb3a6', INK, 1.700); tr(c, 'M-3 4V7.500M0 5V8.500M3 4V7.500', null, INK, 1.700); c.restore() }
    cara(c, 2, -3, 0.9); el(c, 3.500, 3.500, 4.600, 3.600); ll(c, '#ff7f8c', INK, 1.500); el(c, 2, 2.300, 1.400, 0.900); ll(c, '#fff')
    tr(c, 'M-18 -9Q-17 -25 0 -25Q17 -25 18 -9Q0 -14 -18 -9z', '#ffc93a', INK, 2.200); tr(c, 'M-21 -8.500Q0 -14.500 21 -8.500', null, INK, 4.400); tr(c, 'M-21 -8.500Q0 -14.500 21 -8.500', null, '#ffe27a', 2); el(c, 5, -18, 5); ll(c, '#fff7d0', INK, 1.900); el(c, 4, -19.500, 1.700); ll(c, '#fff')
  },
  espejo(c, f, K) { // bola de discoteca
    pies(c, [-6, 7], 23, f, 1, '#a45cf0'); tr(c, 'M0 -21V-29', null, INK, 5); tr(c, 'M0 -21V-29', null, '#ffe27a', 2.400); const p = P('M0 -21A20 20 0 1 1 -.01 -21z'); c.save(); c.clip(p); const g = c.createRadialGradient(-7, -9, 1, 0, -1, 23); g.addColorStop(0, '#fff'); g.addColorStop(0.45, K.papel[1]); g.addColorStop(1, K.papel[2]); c.fillStyle = g; c.fillRect(-22, -23, 44, 44)
    const q = ['#ff8fd0', '#8fe3ff', '#ffe27a', '#b79bff', '#ffffff']; for (let i = 0; i < 17; i++) { const a = (i * 2.399), r = 5 + ((i * 7) % 14), x = Math.round((cos(a) * r) / 7) * 7, y = Math.round((sin(a) * r) / 7) * 7 - 1; c.fillStyle = q[(i + f) % 5]; c.globalAlpha = 0.75; c.fillRect(x - 3, y - 3, 6, 6) } c.globalAlpha = 1
    c.strokeStyle = 'rgba(50,60,110,.55)'; c.lineWidth = 1.100; for (let y = -18; y <= 18; y += 7) { c.beginPath(); c.moveTo(-22, y); c.quadraticCurveTo(0, y + 4, 22, y); c.stroke() } for (const k of [-17, -10, -3.500, 3.500, 10, 17]) { c.beginPath(); c.moveTo(k * 0.35, -22); c.quadraticCurveTo(k * 1.35, 0, k * 0.35, 22); c.stroke() } c.restore(); cad(c); c.strokeStyle = INK; c.lineWidth = 2.400; c.stroke(p)
    for (const [x, y, k] of [[-15, -17, 1], [18, -9, 0.7], [-19, 7, 0.6]]) { const z = k * (0.7 + 0.5 * ((f + x) % 2 === 0 ? 1 : 0)); c.save(); c.translate(x, y); c.scale(z, z); tr(c, 'M0 -8L1.800 -1.800L8 0L1.800 1.800L0 8L-1.800 1.800L-8 0L-1.800 -1.800z', '#fff', 'rgba(60,70,130,.6)', 1); c.restore() } cara(c, 2, -1)
  },
  saco(c, f, K) { // un saco tan lleno que se le salen las bolas
    pies(c, [-9, 9], 24, f, 1.1, '#7a4bd0'); for (const [x, y, q] of [[-8, -27, '#ff4f97'], [7, -28, '#1fb6d9'], [0, -33, '#ffc21a']]) { el(c, x, y, 7.500); ll(c, q, INK, 2); el(c, x - 2.500, y - 2.500, 2); ll(c, 'rgba(255,255,255,.8)') }
    papel(c, 'M-10 -20Q-28 -6 -25 9Q-22 20 0 20Q22 20 25 9Q28 -6 10 -20z', K.papel, [-28, -22, 28, 21], 8); tr(c, 'M-15 -24Q0 -17 15 -24Q12 -17 10 -16Q0 -11 -10 -16Q-12 -17 -15 -24z', K.papel[1], INK, 2); tr(c, 'M-11 -16Q0 -11 11 -16', null, '#d3283f', 3.400)
    c.save(); c.translate(-15, 9); c.rotate(-0.25); c.beginPath(); c.roundRect(-6, -5, 12, 10, 1.500); ll(c, '#a45cf0', INK, 1.400); tr(c, 'M-6 -5L-9 -7M6 -5L8 -8M6 5L9 7', null, INK, 1.300); c.restore(); cara(c, 4, 0, 1.1)
  },
  hucha(c, f, K) { // cerdito con su ranura y la moneda a medio entrar
    pies(c, [-11, 11], 19, f, 1, '#e8699b'); const a = sin((f / 4) * TAU); tr(c, `M-20 0Q-28 ${-3 + a} -25 -8Q-21 -10 -22 -5`, null, INK, 4.200); tr(c, `M-20 0Q-28 ${-3 + a} -25 -8Q-21 -10 -22 -5`, null, K.papel[0], 2)
    el(c, 0, -19, 7.500); ll(c, '#ffd23f', INK, 2); el(c, 0, -19, 4); ll(c, null, '#b97a06', 1.300); tr(c, 'M6 -12L10 -23L17 -9zM-12 -13L-8 -22L-2 -14z', K.papel[2], INK, 2)
    papel(c, 'M0 -16Q23 -16 23 1Q23 17 0 17Q-22 17 -22 1Q-22 -16 0 -16z', K.papel, [-23, -17, 24, 18], 6.500); tr(c, 'M-8 -12.500H8', null, INK, 3.600); cara(c, 8, -4, 0.85, false); el(c, 18, 4, 7, 5.600); ll(c, '#ff7fae', INK, 1.900); for (const x of [16, 20]) { el(c, x, 4, 1.300, 2); ll(c, INK) } tr(c, 'M8 10.500Q12 13 16 11.500', null, INK, 1.800)
  },
  camello(c, f, K, reves, v) { // v: con corona, el jefe
    c.save(); c.scale(1.85, 1.85); const a = (f / 4) * TAU, pata = (x, g, q) => { c.save(); c.translate(x, 9); c.rotate(sin(a + g) * 0.34); papel(c, 'M-3.500 -3H3.500L2.800 17H-2.800z', q, [-4, -4, 4, 18], 5, 1.700); el(c, 0.800, 17.500, 4.800, 2.600); ll(c, '#8a5a2b', INK, 1.300); c.restore() }, os = [K.papel[2], K.papel[0]]
    pata(-10, 0, os); pata(9, PI, os); tr(c, `M-20 -4Q-27 ${1 + sin(a) * 2} -25 8`, null, INK, 3.400); tr(c, `M-20 -4Q-27 ${1 + sin(a) * 2} -25 8`, null, K.papel[0], 1.500)
    papel(c, 'M-21 4Q-23 -8 -17 -10Q-13 -24 -7 -12Q-3 -9 0 -12Q6 -25 12 -11Q17 -9 17 -4Q20 -10 21 -20L28 -19Q29 0 17 8Q0 14 -15 11Q-20 10 -21 4z', K.papel, [-23, -25, 29, 15], 6, 1.800); pata(-14, PI, K.papel); pata(13, 0, K.papel)
    tr(c, 'M-15 -12Q-2 -6 11 -13L13 3Q-1 9 -16 4z', '#a4243f', INK, 1.600); tr(c, 'M-15.500 0Q-1 5 12.500 -1', null, '#ffd23f', 2.200); for (const x of [-10, -2, 6]) { c.save(); c.translate(x, -4.500); c.scale(0.33, 0.33); tr(c, 'M-10 6L-12 -7L-5 -1L0 -10L5 -1L12 -7L10 6z', '#ffd23f', INK, 2.400); c.restore() }
    papel(c, 'M19 -21Q19 -30 27 -30Q34 -30 38 -25Q42 -21 38 -18Q33 -15 27 -16Q19 -15 19 -21z', K.papel, [18, -31, 42, -14], 5, 1.800); tr(c, 'M21 -28Q17 -34 20 -36Q24 -34 24 -29z', K.papel[2], INK, 1.400); cara(c, 28, -24, 0.62, false); tr(c, 'M33 -19.500Q36 -18 39 -20.500', null, INK, 1.500); el(c, 38, -22.500, 0.900); ll(c, INK); tr(c, 'M20 -14Q24 -11 28 -13', null, '#d3283f', 2.200); el(c, 24, -11.300, 1.800); ll(c, '#ffd23f', INK, 0.900)
    if (v) { c.translate(28, -34); c.rotate(0.12); tr(c, 'M-8 5L-9.500 -6L-4 -1L0 -8.500L4 -1L9.500 -6L8 5z', '#ffd23f', INK, 1.600); for (const [x, y] of [[-9.5, -6.5], [0, -9], [9.5, -6.5]]) { el(c, x, y, 1.700); ll(c, '#d3283f', INK, 1) } }
    c.restore()
  },
  trineo(c, f, K) {
    cad(c); tr(c, 'M-46 30H34Q52 30 48 12', null, INK, 8); tr(c, 'M-46 30H34Q52 30 48 12', null, '#ffc93a', 4.200); for (const x of [-26, 18]) { tr(c, `M${x} 30V16`, null, INK, 7); tr(c, `M${x} 30V16`, null, '#ffc93a', 3.400) }
    caja(c, -34, -36, 24, 24, '#3f9bff', '#fff'); caja(c, -6, -42, 22, 30, '#37b24d', '#ffe27a'); caja(c, -20, -50, 18, 20, '#ff8a2b', '#fff'); caja(c, 14, -28, 16, 18, '#a45cf0', '#ffe27a')
    papel(c, 'M-50 -28Q-40 -34 -37 -16H22Q38 -16 46 -4Q46 20 24 21H-36Q-52 18 -50 -28z', K.papel, [-54, -34, 48, 22], 9, 3); cara(c, 24, -1, 1.5)
  },
  reno(c, f, K, reves, v) { cuadrupedo(c, f, ['#a8642c', '#ffd9a0', '#c77f3c', '#8a4a1c'], 2.1, true, v) },
  roscon(c, f) { // rueda: pinta.js lo gira; la cara va aparte
    const g = c.createRadialGradient(0, 0, 22, 0, 0, 64); g.addColorStop(0, '#9c5212'); g.addColorStop(0.3, '#e59a3e'); g.addColorStop(0.62, '#ffcb78'); g.addColorStop(1, '#b0621a')
    c.beginPath(); for (let i = 0; i <= 72; i++) { const a = (i / 72) * TAU, r = 63 + sin(a * 9) * 2.400; c[i ? 'lineTo' : 'moveTo'](cos(a) * r, sin(a) * r) } c.closePath(); c.moveTo(25, 0); c.arc(0, 0, 25, 0, TAU, true); c.fillStyle = g; c.fill('evenodd'); c.strokeStyle = INK; c.lineWidth = 3.400; c.stroke()
    for (let i = 0; i < 26; i++) { const a = i * 2.399, r = 34 + ((i * 17) % 23); el(c, cos(a) * r, sin(a) * r, 2.600, 1.800, a); ll(c, '#fff', 'rgba(120,70,20,.4)', 0.800) }
    const fr = ['#d3283f', '#2f9a55', '#ffb02e', '#d3283f', '#7fd08a', '#ff8a2b', '#d3283f', '#2f9a55']; fr.forEach((q, i) => { c.save(); c.rotate((i / 8) * TAU); c.beginPath(); c.roundRect(34, -6.500, 22, 13, 6); ll(c, q, INK, 2); c.beginPath(); c.roundRect(38, -3.800, 11, 3.400, 2); ll(c, 'rgba(255,255,255,.55)'); c.restore() })
  },
  malo(c, f, K, reves, v) { // v: cuando vuelve, con el saco a cuestas
    if (v) { const b = sin((f / 4) * TAU) * 2; papel(c, `M-46 -44Q-92 ${-34 + b} -92 ${14 + b}Q-88 52 -50 50Q-22 48 -24 10z`, ['#b5834a', '#d8ac70', '#96692f'], [-94, -46, -20, 54], 10, 3.4); tr(c, `M-82 ${20 + b}L-68 ${10 + b}L-58 ${24 + b}L-72 ${34 + b}z`, '#a45cf0', INK, 2.2); tr(c, 'M-50 -46Q-36 -58 -22 -40', null, INK, 9); tr(c, 'M-50 -46Q-36 -58 -22 -40', null, '#d3283f', 5) }
    pies(c, [-26, 26], 62, f, 2.2, '#7a1020')
    const or = v ? ['#e0303f', '#ffe27a', '#a3182c'] : ['#ffc93a', '#fff3b0', '#e59a1a']; papel(c, estrella(8, 66, 46, PI / 8), or, [-66, -66, 66, 66], 12, 3.400)
    for (let i = 0; i < 8; i++) { const a = PI / 8 - 0 + (i * TAU) / 8; el(c, cos(a) * 63, sin(a) * 63, 5); ll(c, i % 2 ? '#d3283f' : '#7a4bd0', INK, 2) }
    // encapuchado: nunca se le ve la cara
    c.save(); c.translate(0, -18); tr(c, 'M-40 52Q-44 0 -24 -26Q0 -52 24 -26Q44 0 40 52Q0 66 -40 52z', '#35184f', INK, 3.400); tr(c, 'M-27 50Q-30 8 -17 -16M27 50Q30 8 17 -16M-9 55Q-12 24 -8 12M10 55Q13 24 9 12', null, 'rgba(255,255,255,.13)', 2.600)
    tr(c, 'M-25 6Q-31 -32 0 -50Q31 -32 25 6Q0 24 -25 6z', '#4b2470', INK, 3); tr(c, 'M-17 1Q-20 -23 0 -34Q20 -23 17 1Q0 13 -17 1z', '#0c0514', '#1d0b2c', 2)
    c.fillStyle = '#ffe27a'; c.font = '400 20px Lilita, system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; if (reves) { c.save(); c.scale(-1, 1); c.fillText('???', 0, -10); c.restore() } else c.fillText('???', 0, -10)
    tr(c, 'M-15 12Q0 20 15 12', null, '#ffc93a', 3.400); el(c, 0, 17, 4.600); ll(c, '#ffc93a', INK, 1.800)
    for (const s of [-1, 1]) { tr(c, `M${s * 34} 16Q${s * 52} 20 ${s * 50} 38`, null, INK, 15); tr(c, `M${s * 34} 16Q${s * 52} 20 ${s * 50} 38`, null, '#4b2470', 10); el(c, s * 50, 40, 6.500); ll(c, '#1b1020', INK, 2) }
    el(c, 52, 52, 12); ll(c, '#f6d98a', INK, 2.200); el(c, 52, 52, 5); ll(c, '#fff', INK, 1.800); c.restore()
  },
}
const BOLAS = ['#ff4f97', '#3f9bff', '#3fbf6a', '#ffb02e', '#a45cf0', '#fff3da']
// Un cartelito escrito. g: inclinación
function letrero(c, t, x, y, w, h, k, reves, g = -0.16, fondo = '#d3283f') { c.save(); c.translate(x, y); c.rotate(g); c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, h * 0.28); ll(c, fondo, INK, 2.2); c.fillStyle = '#fff'; c.font = `900 ${k}px system-ui`; c.textAlign = 'center'; c.textBaseline = 'middle'; if (reves) c.scale(-1, 1); c.fillText(t, 0, k * 0.06); c.restore() }
// ---------- los que solo salen como jefes ----------
Object.assign(DIBUJO, {
  bombo(c, f, K, reves) { // el bombo de la lotería: jaula dorada con las bolas dando vueltas, y su manivela
    const a = (f / 4) * TAU; pies(c, [-18, 18], 54, f, 1.8, '#d3283f'); cad(c)
    tr(c, `M40 -4H56V${-4 + sin(a) * 15}`, null, INK, 8); tr(c, `M40 -4H56V${-4 + sin(a) * 15}`, null, '#ffc93a', 4); el(c, 56, -4 + sin(a) * 15, 6); ll(c, '#d3283f', INK, 2.2)
    papel(c, 'M-47 0Q-47 46 0 48Q47 46 47 0L37 4Q34 35 0 36Q-34 35 -37 4z', ['#d3283f', '#ffe9c0'], [-48, -2, 48, 50], 8, 3)
    el(c, 0, -7, 41); const g = c.createRadialGradient(-12, -22, 4, 0, -7, 44); g.addColorStop(0, '#8a4a7a'); g.addColorStop(1, '#32102c'); ll(c, g, INK, 3.4)
    c.save(); el(c, 0, -7, 39.5); c.clip(); for (let i = 0; i < 17; i++) { const q = i * 2.399 + a * 0.5, r = 12 + ((i * 11) % 25), x = cos(q) * r, y = sin(q) * r - 7; el(c, x, y, 8.6); ll(c, BOLAS[i % 6], INK, 1.7); el(c, x - 1, y - 1, 4); ll(c, '#fff'); el(c, x - 3.4, y - 4.2, 1.7); ll(c, 'rgba(255,255,255,.85)') } c.restore()
    for (const [w, q] of [[5.4, INK], [2.8, '#ffd23f']]) { for (const k of [-78, -42, 0, 42, 78]) tr(c, `M0 -48Q${k} -7 0 34`, null, q, w); tr(c, 'M-32 -31Q0 -23 32 -31', null, q, w); el(c, 0, -7, 41); ll(c, null, q, w + 0.6) }
    papel(c, 'M-42 -17Q0 -9 42 -17L42 11Q0 24 -42 11z', ['#ffc93a', '#fff3b0', '#ffb02e'], [-43, -18, 43, 20], 7, 3); cara(c, 5, -3, 1.55)
    el(c, 0, -49, 6.5); ll(c, '#ffc93a', INK, 2.4); letrero(c, 'GORDO', -4, -62, 46, 17, 12, reves, -0.1)
  },
  pavo(c, f, K, reves, v) { // v: furioso, rojo y con la cola de punta
    const a = (f / 4) * TAU, pl = v ? ['#ff5d3a', '#ffd23f', '#d3283f'] : ['#d3283f', '#ffb02e', '#2f9a55', '#1fb6d9', '#a45cf0'], cu = v ? ['#d3283f', '#ff7a4a', '#a3182c'] : K.papel
    pies(c, [-9, 13], 53, f, 1.6, '#ffb02e')
    for (const i of [0, 8, 1, 7, 2, 6, 3, 5, 4]) { c.save(); c.translate(-6, 12); c.rotate(-0.32 + (i - 4) * (v ? 0.42 : 0.35) + sin(a + i) * 0.035); papel(c, 'M0 0Q-17 -32 -11 -55Q0 -72 11 -55Q17 -32 0 0z', [pl[i % pl.length], '#fff3b0', pl[i % pl.length]], [-16, -70, 16, 2], 9, 2.5); el(c, 0, -52, 5.4); ll(c, '#fff3b0', INK, 1.8); el(c, 0, -52, 2.4); ll(c, INK); c.restore() }
    papel(c, 'M2 -20Q35 -16 33 14Q29 43 0 43Q-33 43 -35 12Q-33 -18 2 -20z', cu, [-37, -22, 37, 45], 8, 3.2); el(c, 12, 20, 15, 17); ll(c, 'rgba(255,240,200,.28)')
    c.save(); c.translate(-8, 8); c.rotate(-0.15 + sin(a) * (v ? 0.6 : 0.22)); papel(c, 'M0 -8Q-26 -11 -31 12Q-17 25 4 15Q13 2 0 -8z', [cu[2], cu[0]], [-33, -13, 13, 26], 7, 2.6); c.restore()
    papel(c, 'M7 -10Q2 -34 13 -45Q24 -56 37 -48Q46 -39 38 -27Q32 -15 31 -2z', v ? ['#ff7f8c', '#e0303f'] : ['#8cc4ec', '#ff8f9d', '#6aa9d8'], [0, -56, 48, 0], 7, 3)
    tr(c, `M31 -25Q43 -15 ${35 + sin(a) * 3} -2Q25 -8 26 -23z`, '#e0303f', INK, 2.3); tr(c, 'M39 -40L66 -32L40 -24z', '#ffb02e', INK, 2.8); tr(c, 'M41 -32H59', null, INK, 1.8); tr(c, `M38 -43Q50 -45 50 -33Q${49 + sin(a) * 2} -20 45 -25Q45 -35 37 -37z`, '#e0303f', INK, 2); cara(c, 23, -40, 1.12, false)
    if (v) for (const [x, y, r] of [[18, -66, 6], [29, -74, 8], [41, -66, 5]]) { el(c, x + sin(a) * 2, y - (f % 2) * 3, r); ll(c, 'rgba(255,255,255,.85)', 'rgba(60,20,40,.5)', 1.6) }
  },
  cunado(c, f, K) { // camisa de cuadros a punto de reventar, corbata en la frente y la jarra en la mano
    const a = (f / 4) * TAU, b = sin(a) * 2.6; pies(c, [-13, 14], 57, f, 1.75, '#8a5a2b')
    papel(c, 'M-27 18H27L25 46H4L0 36L-4 46H-25z', ['#35639f', '#274d80'], [-28, 17, 28, 47], 9, 2.8); cad(c)
    for (const [w, q] of [[13, INK], [8.5, K.papel[0]]]) tr(c, `M-27 -4Q-46 4 -42 ${18 - b}`, null, q, w); el(c, -42, 20 - b, 6); ll(c, '#ffcfa6', INK, 2)
    c.save(); c.translate(-48, 13 - b); c.rotate(-0.5); tr(c, 'M0 9Q-9 2 -6 -9Q-1 -19 11 -14', null, INK, 9); tr(c, 'M0 9Q-9 2 -6 -9Q-1 -19 11 -14', null, '#ff8a6a', 5.6); tr(c, 'M11 -14L19 -19L18 -10z', '#ff6a4a', INK, 1.6); c.restore() // un langostino
    papel(c, 'M-20 -15Q-41 4 -33 25Q0 38 33 25Q41 4 20 -15Q0 -23 -20 -15z', [K.papel[0], '#6fb6ff'], [-38, -21, 38, 35], 7, 3.2)
    c.save(); c.clip(P('M-20 -15Q-41 4 -33 25Q0 38 33 25Q41 4 20 -15Q0 -23 -20 -15z')); for (const x of [-26, -13, 13, 26]) tr(c, `M${x * 0.7} -22Q${x * 1.35} 6 ${x} 36`, null, 'rgba(255,255,255,.7)', 3.4); for (const y of [-8, 5, 18]) tr(c, `M-42 ${y}Q0 ${y + 9} 42 ${y}`, null, 'rgba(20,50,110,.4)', 3); c.restore()
    tr(c, 'M0 -19V12', null, INK, 1.8); for (const y of [-12, -2, 8]) { el(c, 0, y, 2); ll(c, '#fff', INK, 1.2) } tr(c, 'M-6 13Q0 7 7 13L8 28Q0 31 -7 28z', '#ffcfa6', INK, 1.8); el(c, 1, 21, 1.7, 2.2); ll(c, '#b86a4a'); tr(c, 'M-32 25Q0 38 32 25', null, INK, 7); tr(c, 'M-32 25Q0 38 32 25', null, '#5a3418', 4); c.beginPath(); c.roundRect(-5, 28, 11, 8, 2); ll(c, '#ffd23f', INK, 1.6)
    for (const s of [-1, 1]) { el(c, 2 + s * 20, -35, 4.6, 6); ll(c, '#f2b98d', INK, 2) } el(c, 2, -37, 20, 19); ll(c, '#ffcfa6', INK, 3); tr(c, 'M-18 -40Q-19 -28 -15 -24Q-12 -32 -14 -42zM22 -40Q23 -28 19 -24Q16 -32 18 -42z', '#4a3020', INK, 1.8); tr(c, 'M-6 -55Q4 -61 12 -54', null, '#4a3020', 3)
    tr(c, `M-15 -45L-33 ${-41 + b}L-35 ${-25 + b}L-25 ${-31 + b}z`, '#d3283f', INK, 2.2); tr(c, 'M-18 -48Q2 -56 22 -48L21 -41Q2 -48 -17 -41z', '#d3283f', INK, 2.4); for (const x of [-9, 3, 14]) tr(c, `M${x} -51L${x - 3} -45`, null, '#ffe27a', 2.4)
    for (const s of [-1, 1]) { el(c, 3 + s * 7.5, -36, 5.2, 5.6); ll(c, '#fff', INK, 1.7); el(c, 5 + s * 7.5, -35, 2.3, 2.8); ll(c, INK); tr(c, `M${-2.5 + s * 7.5} -36.500A5.300 5.700 0 0 1 ${8.5 + s * 7.5} -36.500z`, '#f2b98d', INK, 1.5) } tr(c, 'M-10 -43L-1 -42M7 -46L16 -43', null, '#4a3020', 3)
    for (const x of [-10, 16]) { el(c, x, -27, 4, 2.8); ll(c, 'rgba(255,90,80,.55)') } tr(c, 'M-5 -21Q5 -11 14 -22Q4 -17 -5 -21z', '#6d0f2c', INK, 1.7); tr(c, 'M4 -27Q-9 -32 -13 -22Q-4 -19 4 -23Q12 -19 21 -22Q17 -32 4 -27z', '#4a3020', INK, 1.9); el(c, 5, -30, 4, 3.3); ll(c, '#f29a7c', INK, 1.6)
    for (const [w, q] of [[13, INK], [8.5, K.papel[0]]]) tr(c, `M27 -4Q45 4 45 ${-8 + b}`, null, q, w)
    c.save(); c.translate(49, -23 + b); c.rotate(0.12); tr(c, 'M9 -5Q18 -5 17 3Q16 9 9 8', null, INK, 5.4); tr(c, 'M9 -5Q18 -5 17 3Q16 9 9 8', null, '#eaf4ff', 2.6); c.beginPath(); c.roundRect(-9, -12, 18, 25, 3); ll(c, '#ffb92e', INK, 2.2); c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(-5, -7, 3, 17); for (const [x, y, r] of [[-7, -13, 5], [0, -16, 6], [7, -13, 5]]) { el(c, x, y, r); ll(c, '#fff', INK, 1.8) } c.fillStyle = '#fff'; c.fillRect(-8, -14, 16, 4); c.restore(); el(c, 45, -11 + b, 6); ll(c, '#ffcfa6', INK, 2)
  },
  zepelin(c, f, K, reves) {
    const a = (f / 4) * TAU; cad(c); for (const x of [-32, 32]) tr(c, `M${x} 18L${x * 0.86} 60`, null, INK, 2.4)
    c.save(); c.translate(5, 52); c.scale(0.8, 0.8); elfo(c, f, '#2f9a55', '#d3283f'); c.restore(); caja(c, -25, 47, 15, 14, '#3f9bff', '#fff'); papel(c, 'M-29 58H29L23 79H-23z', ['#c39155', '#e3bd85', '#a8773d'], [-30, 57, 30, 80], 7, 2.8)
    papel(c, 'M-60 -30L-98 -54L-88 -16L-98 24L-60 0z', ['#d3283f', '#ffd23f'], [-100, -56, -58, 26], 9, 3); c.save(); c.translate(-92, -15); c.scale(0.5, 1); c.rotate(a * 0.5 + 0.4); tr(c, 'M0 0Q-8 -14 0 -27Q8 -14 0 0Q8 14 0 27Q-8 14 0 0z', '#fff3b0', INK, 2); c.restore(); el(c, -92, -15, 4); ll(c, '#ffc93a', INK, 1.8)
    papel(c, 'M-84 -15Q-74 -56 2 -58Q72 -56 92 -15Q72 26 2 28Q-74 26 -84 -15z', K.papel, [-86, -60, 94, 30], 11, 3.6); tr(c, 'M-58 -46Q-68 -15 -58 16M-28 -56Q-36 -15 -28 26M36 -52Q46 -15 36 22', null, 'rgba(40,10,70,.3)', 2.6)
    c.save(); c.translate(-8, -16); if (reves) c.scale(-1, 1); c.font = '400 36px Lilita, system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 7; c.strokeStyle = INK; c.strokeText('???', 0, 0); c.fillStyle = '#ffe27a'; c.fillText('???', 0, 0); c.restore(); cara(c, 60, -20, 1.75)
  },
  nieve(c, f, K) { // rueda, como el roscón: la cara va aparte. Lleva pegado lo que ha pillado por el camino
    papel(c, 'M0 -58A58 58 0 1 1 -.01 -58z', K.papel, [-59, -59, 59, 59], 13, 3.8); for (const [x, y, r, g] of [[-22, 26, 13, 0.4], [30, -22, 11, -0.5], [-34, -14, 9, 1], [14, 40, 9, 0.1]]) { el(c, x, y, r, r * 0.6, g); ll(c, 'rgba(120,170,220,.28)') }
    cad(c); for (const [w, q] of [[6.4, INK], [3.4, '#8a5a2b']]) tr(c, 'M-34 -36L-56 -60M-47 -50L-62 -48M-45 -48L-45 -62', null, q, w); caja(c, 14, -56, 20, 18, '#d3283f', '#ffe27a'); tr(c, 'M36 30L62 46L31 41z', '#ff8a2b', INK, 2.4)
    for (const [g, q] of [[2.5, '#1f8a4c'], [2.75, '#2fae63'], [3, '#187040']]) { c.save(); c.rotate(g); tr(c, 'M44 0Q56 -7 68 0Q56 7 44 0z', q, INK, 1.8); c.restore() } c.save(); c.translate(-14, 50); c.rotate(0.4); tr(c, 'M-10 -8Q-12 6 0 8Q12 8 11 -4Q16 -10 9 -12Q6 -8 7 -10L-10 -10z', '#3f9bff', INK, 2.2); c.restore(); el(c, 50, -12, 6); ll(c, '#ffd23f', INK, 2); el(c, -52, 14, 5); ll(c, '#ff4f97', INK, 2)
  },
  turronazo(c, f, K, reves) {
    pies(c, [-44, -16, 16, 44], 56, f, 1.8); c.save(); c.rotate(-0.03); c.beginPath(); c.roundRect(-64, -40, 128, 80, 9); const g = c.createLinearGradient(0, -40, 0, 40); g.addColorStop(0, '#edc488'); g.addColorStop(1, '#a3642b'); ll(c, g, INK, 3.8)
    for (const [x, y, a] of [[-50, -22, 0.4], [-30, -27, -0.5], [-9, -24, 0.9], [14, -28, 0.1], [35, -24, -0.6], [53, -21, 0.7], [-53, 2, -0.7], [-34, -3, 0.3], [52, 3, 0.6], [-50, 23, 0.2], [-30, 20, -0.9], [-10, 25, -0.3], [12, 24, 0.8], [33, 21, 0.2], [53, 24, -0.5], [37, -2, 1.1]]) { el(c, x, y, 9, 5.6, a); ll(c, '#fff0d2', '#7a4a1c', 1.9); el(c, x - 2, y - 1.6, 3.2, 1.6, a); ll(c, '#fff') }
    for (const y of [-46, 34]) { c.beginPath(); c.roundRect(-68, y, 136, 12, 4); ll(c, '#fff6e2', INK, 2.8); c.fillStyle = 'rgba(200,160,110,.35)'; for (let x = -58; x < 62; x += 15) c.fillRect(x, y + 4, 8, 3) } c.restore()
    cara(c, 4, -12, 2.3); letrero(c, 'SUPREMO', -28, -57, 90, 23, 15, reves, -0.1)
  },
})
function cuadrupedo(c, f, cols, k, reno, jefe) {
  c.save(); c.scale(k, k); const a = (f / 4) * TAU; cad(c)
  const pata = (x, g, q) => { c.save(); c.translate(x, 8); c.rotate(sin(a + g) * 0.42); papel(c, 'M-4 -2H4V15H-4z', q, [-5, -3, 5, 16], 5, 2); c.beginPath(); c.roundRect(-4.600, 12.500, 9.200, 4.500, 2); ll(c, '#3a2010', INK, 1.200); c.restore() }
  const os = cols.map((_, i) => cols[(i + 1) % cols.length]); pata(-9, 0, os); pata(9, PI, os)
  if (!reno) { c.save(); c.translate(-17, -3); c.rotate(0.5 + sin(a) * 0.3); borla(c, 0, 0, 0.9, cols, 1.25); c.restore() } else { el(c, -18, -5, 4.400, 3.400); ll(c, '#fff', INK, 1.800) }
  papel(c, 'M-18 -2Q-18 -10 -9 -10H6Q9 -24 15 -25L21 -14Q17 -4 17 6Q12 12 0 12Q-17 12 -18 -2z', cols, [-20, -27, 22, 14], 6, 2.400 / Math.sqrt(k)); pata(-12, PI, cols); pata(12, 0, cols)
  if (reno) for (const s of [0, 1]) { c.save(); c.translate(13 + s * 7, -29); c.scale(s ? 1 : -1, 1); for (const [w, q] of [[4, INK], [2, '#f3dcb4']]) tr(c, 'M0 3Q1 -8 8 -14M2.500 -4Q8 -4 10 -7.500M5 -10Q4 -15 5 -18', null, q, w); c.restore() }
  else { papel(c, 'M12 -27L9 -41Q16 -40 18 -27z', [cols[1], cols[0]], [8, -42, 19, -26], 5, 2); papel(c, 'M18 -27L20 -40Q26 -37 23 -25z', [cols[2], cols[3] || cols[0]], [17, -41, 27, -24], 5, 2) }
  papel(c, 'M9 -26Q14 -33 22 -29Q31 -25 31 -19Q31 -12 24 -12Q11 -11 9 -17z', cols, [8, -33, 32, -11], 6, 2.400 / Math.sqrt(k)); cara(c, 17, -22, 0.72, false)
  if (reno) { el(c, 30.500, -20, 4); ll(c, '#ff3b3b', INK, 1.400); el(c, 29.300, -21.300, 1.300); ll(c, '#fff') } else { tr(c, 'M26 -14.500Q29 -13.500 31 -16', null, INK, 1.800); el(c, 28.500, -20.500, 1); ll(c, INK) }
  if (!reno) tr(c, 'M8 -13Q14 -9 20 -11', null, '#d3283f', 2.600); else { tr(c, 'M6 -12Q14 -7 20 -10', null, '#d3283f', 3.400); el(c, 14, -7.500, 2.800); ll(c, '#ffd23f', INK, 1) }
  if (jefe) { // manta de gala y luces en los cuernos
    papel(c, 'M-13 -11Q-3 -8 7 -11L8.500 3Q-3 8.500 -14.500 3z', ['#d3283f', '#a3182c'], [-15, -12, 9, 9], 5, 1.5); tr(c, 'M-14 0.500Q-3 5.500 8 0.500', null, '#ffd23f', 1.8); c.save(); c.translate(-3, -4); c.scale(0.42, 0.42); tr(c, estrella(5, 9, 4), '#ffd23f', INK, 2.4); c.restore()
    ;[[5, -43.500, '#ff4f6a'], [3.500, -37, '#ffd23f'], [9.500, -47, '#58c9ff'], [28, -43.500, '#5dff9a'], [29.500, -37, '#ff8fd0'], [24, -47, '#ffd23f']].forEach(([x, y, q], i) => { el(c, x, y, 2.300); ll(c, q, INK, 1); if (i % 2 === f % 2) { el(c, x, y, 4); ll(c, `${q}55`) } })
  }
  c.restore()
}
const gafas = (c, x, y, k) => { c.save(); c.translate(x, y); c.scale(k, k); cad(c); tr(c, 'M-4 4Q0 -5 4 4Q0 8 -4 4z', '#f2b98d', INK, 1.500); tr(c, 'M0 7Q-8 4 -11 11Q-4 14 0 9.500Q4 14 11 11Q8 4 0 7z', '#2b1608', INK, 1); for (const s of [-1, 1]) { el(c, s * 6.500, -1, 5.600); ll(c, 'rgba(255,255,255,.55)', '#111', 2.600) } tr(c, 'M-1.500 -2H1.500M-12 -2L-16 -4M12 -2L16 -4', null, '#111', 2.400); c.restore() }
const DONDE = { bola: [2, -5, 1], pez: [10, -4, 1], cactus: [1, -7, 0.95], estrella: [1, -4, 1.05], burro: [17, -21, 0.9], turron: [1, -5, 1.3], globo: [2, 1, 1], zambomba: [2, 5, 1], carbon: [2, -5, 1], topo: [2, -3, 0.95], espejo: [2, -1, 1], saco: [4, 0, 1.15], hucha: [8, -4, 0.9], camello: [52, -44, 1.2], elfo: [1, -7, 0.9], celo: [1, -7, 0.9], trineo: [24, 0, 1.6], reno: [36, -46, 1.7], roscon: [0, 0, 1.6], malo: [0, 0, 0] }
// Rotos de las grandes: agujeros con caramelos dentro
function rotos(c, n, R) { let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < n * 3; i++) { const a = r() * TAU, d = R * (0.25 + r() * 0.45), x = cos(a) * d, y = sin(a) * d * 0.7, q = R * (0.1 + r() * 0.1); c.save(); c.translate(x, y); c.rotate(a); c.scale(q / 10, q / 10); tr(c, 'M-10 -2L-5 -8L-1 -5L5 -10L10 -2L7 3L9 8L1 6L-4 10L-8 4z', '#2b0c1c', INK, 2); ['#ff5fa2', '#ffe27a', '#58d0ff'].forEach((k, j) => { el(c, j * 4 - 4, j % 2 ? 2 : -1, 2.400); ll(c, k) }); tr(c, 'M-10 -2L-5 -8L-1 -5L5 -10L10 -2', null, '#fff', 1.600); c.restore() } }

export const MARCO = { bola: 30, pez: 32, cactus: 32, estrella: 36, burro: 46, turron: 36, globo: 66, zambomba: 50, carbon: 32, topo: 36, espejo: 36, saco: 46, hucha: 36, camello: 86, elfo: 38, celo: 38, trineo: 62, reno: 108, roscon: 70, malo: 98, bombo: 74, pavo: 84, cunado: 74, zepelin: 106, nieve: 72, turronazo: 84 } // medio lado del recuadro
// reves: el dibujo se va a estampar en espejo (camina hacia la izquierda), así que lo escrito va al revés para que se lea
// v: otra versión del mismo (el pavo furioso, ??? con su saco)
export function pinata(c, k, f, inc, roto, reves, v) {
  if (inc) c.globalAlpha = 0.72
  DIBUJO[k](c, f, PINATAS[k], reves, v); if (roto) rotos(c, roto, PINATAS[k].r)
  c.globalAlpha = 1; if (inc) { const [x, y, s] = DONDE[k]; if (s && k !== 'roscon') gafas(c, x, y, s) }
}
export const caraNieve = (c) => cara(c, 4, -4, 2.3)
// Los que de jefes van vestidos de otra manera
export const DE_GALA = ['revancha', 'camello', 'reno']
// Un jefe suelto, para su cartel, su barra y su ficha. j: su clave en JEFES
export function retrato(c, j, reves) { const k = JEFES[j].k || j; pinata(c, k, 1, false, 0, reves, DE_GALA.includes(j) ? 1 : 0); if (k === 'roscon') caraRoscon(c); if (k === 'nieve') caraNieve(c) }
export function caraRoscon(c, inc) { el(c, 0, 0, 24); ll(c, '#2a0d16', INK, 3); cara(c, 0, -3, 1.7); if (inc) gafas(c, 0, 0, 1.5) }

// ---------- lo que se lanza y lo que anda por el camino ----------
export const COSA = {
  tiza: [14, (c) => { c.beginPath(); c.roundRect(-9, -3, 18, 6, 2.500); ll(c, '#fff', INK, 1.800); c.fillStyle = '#bfe3ff'; c.fillRect(-7, 0.500, 13, 1.500) }],
  gamba: [16, (c) => { cad(c); tr(c, 'M-8 7Q-13 -4 -2 -9Q9 -10 11 0', null, INK, 9); tr(c, 'M-8 7Q-13 -4 -2 -9Q9 -10 11 0', null, '#ff8a6a', 5.800); tr(c, 'M-10 -1L-5 -3M-6 -7L-3 -3M2 -9L1 -5', null, '#ffd9c8', 1.500); tr(c, 'M-8 7L-13 11L-5 12z', '#ff6a4a', INK, 1.300); tr(c, 'M11 0Q14 5 12 9M10 1Q11 6 8 9', null, INK, 1.100); el(c, 9, -2, 1.200); ll(c, INK) }],
  langosta: [22, (c) => { c.scale(1.35, 1.35); cad(c); for (const s of [-1, 1]) { tr(c, `M4 ${s * 3}Q10 ${s * 11} 14 ${s * 7}`, null, INK, 4); el(c, 14, s * 7, 3.600, 2.800, s * 0.5); ll(c, '#e0303f', INK, 1.300) } tr(c, 'M-11 0Q-2 -7 8 -3Q11 0 8 3Q-2 7 -11 0z', '#ff4b3a', INK, 1.700); tr(c, 'M-10 0L-15 -5V5z', '#ff6a4a', INK, 1.300); tr(c, 'M-5 -3.500V3.500M0 -5V5M4 -4V4', null, 'rgba(90,0,0,.45)', 1.200); el(c, 7, -2, 1); ll(c, INK); el(c, 7, 2, 1); ll(c, INK) }],
  libro: [22, (c) => { c.beginPath(); c.roundRect(-13, -16, 26, 32, 2.500); ll(c, '#8a3b3b', INK, 2.400); c.fillStyle = '#fff3da'; c.fillRect(8, -13.500, 3.400, 27); c.fillStyle = '#ffd45a'; c.fillRect(-8, -10, 13, 2.600); c.fillRect(-8, -5, 13, 2.600); el(c, -1.500, 6, 4.400); ll(c, '#ffd45a', '#6b2020', 1.400) }],
  baguette: [24, (c) => { c.rotate(-0.5); c.beginPath(); c.roundRect(-20, -5.500, 40, 11, 5.500); const g = c.createLinearGradient(0, -5, 0, 6); g.addColorStop(0, '#ffcf7d'); g.addColorStop(1, '#b46a22'); ll(c, g, INK, 2); cad(c); for (const x of [-12, -4, 4, 12]) tr(c, `M${x - 2.500} -3L${x + 2.500} 2.500`, null, '#fff0c9', 2) }],
  agua: [11, (c) => { tr(c, 'M9 0Q2 -7 -5 -4.500Q-10 0 -5 4.500Q2 7 9 0z', '#58c9ff', '#1479b8', 1.500); el(c, -2, -1.500, 2.200, 1.300); ll(c, '#fff') }],
  acido: [11, (c) => { tr(c, 'M9 0Q2 -7 -5 -4.500Q-10 0 -5 4.500Q2 7 9 0z', '#b6ee2c', '#527a00', 1.500); el(c, -2, -1.500, 2.200, 1.300); ll(c, '#fff') }],
  jeringa: [17, (c) => { cad(c); tr(c, 'M8 0H16', null, '#8fa3b5', 1.700); c.beginPath(); c.roundRect(-8, -4, 16, 8, 2); ll(c, '#eafcff', INK, 1.700); c.fillStyle = '#35d0c0'; c.fillRect(-3, -2.700, 10, 5.400); tr(c, 'M-8 0H-13M-13 -4V4', null, INK, 2.200) }],
  jarabe: [17, (c) => { c.beginPath(); c.roundRect(-8, -7, 16, 19, 4); ll(c, '#b3344c', INK, 2); c.fillStyle = '#fff'; c.fillRect(-6.500, -1, 13, 7.500); c.fillStyle = '#e63946'; c.fillRect(-1.300, 0, 2.600, 5.500); c.fillRect(-4, 1.500, 8, 2.500); c.beginPath(); c.roundRect(-5, -13.500, 10, 7, 2); ll(c, '#fff3da', INK, 1.800) }],
  voz: [34, (c) => { cad(c); for (const [r, a] of [[10, 0.95], [18, 0.75], [26, 0.5]]) { c.beginPath(); c.arc(-8, 0, r, -0.85, 0.85); c.strokeStyle = `rgba(122,80,0,${a})`; c.lineWidth = 7; c.stroke(); c.strokeStyle = `rgba(255,226,90,${a})`; c.lineWidth = 4; c.stroke() } }],
  espeto: [26, (c) => { cad(c); tr(c, 'M-22 0H23', null, INK, 3.400); tr(c, 'M-22 0H23', null, '#d9b27a', 1.600); for (const x of [-12, -2, 8]) { tr(c, `M${x - 4} 0Q${x} -9 ${x + 5} 0Q${x} 9 ${x - 4} 0z`, '#9fb7c9', INK, 1.500); el(c, x + 2, -1.600, 0.900); ll(c, INK) } }],
  bomba: [18, (c) => { el(c, 0, 1, 11); const g = c.createRadialGradient(-4, -3, 0, 0, 1, 12); g.addColorStop(0, '#7b8a5c'); g.addColorStop(1, '#2f3b1c'); ll(c, g, INK, 2); c.beginPath(); c.roundRect(-4, -14, 8, 5, 1.500); ll(c, '#9aa67e', INK, 1.600); cad(c); tr(c, 'M0 -14Q3 -19 8 -17', null, '#d9b27a', 2); el(c, 9, -17, 2.800); ll(c, '#ffb02e') }],
  avion: [19, (c) => { tr(c, 'M16 0L-13 -12L-7 0L-13 12z', '#fff', INK, 1.900); tr(c, 'M16 0L-7 0L-13 5z', '#c5d4ee', INK, 1.200) }],
  sello: [22, (c) => { c.beginPath(); c.roundRect(-7, -17, 14, 17, 5); ll(c, '#8a5a2b', INK, 2); c.beginPath(); c.roundRect(-14, -2, 28, 10, 3); ll(c, '#d3283f', INK, 2) }],
  empuja: [1, () => {}], rayo: [1, () => {}], risa: [1, () => {}],
  elfo: [38, (c, f = 0) => elfo(c, f, '#ff8a2b', '#ffcf33', null, true)],
  bebe: [26, (c, f = 0) => { const s = sin((f / 4) * TAU) * 3; cad(c); for (const [x, q] of [[-8, s], [7, -s]]) { el(c, x + q, 13, 4.500, 3.500); ll(c, '#ffd9ba', INK, 1.600) } c.beginPath(); c.roundRect(-14, -3, 22, 16, 8); ll(c, '#fff', INK, 2); tr(c, 'M-14 5H8', null, '#8fd0ff', 2.400); el(c, 8, -5, 11, 10.500); ll(c, '#ffd9ba', INK, 2); tr(c, 'M5 -15Q9 -20 12 -15', null, '#7a4a28', 2.600); for (const x of [6, 14]) { el(c, x, -6, 1.700, 2.200); ll(c, INK) } el(c, 11, -0.500, 3.600); ll(c, '#ff8fb5', INK, 1.300); el(c, 11, -0.500, 1.300); ll(c, '#fff') }],
  carrito: [32, (c, f = 0) => { c.beginPath(); c.roundRect(-18, -22, 36, 38, 4); ll(c, '#c9d3df', INK, 2.400); c.fillStyle = '#20366e'; c.fillRect(-16, -8, 32, 6); for (const y of [0, 7]) { c.fillStyle = '#eef3f8'; c.fillRect(-14, y, 28, 5) } for (const [x, q, h] of [[-12, '#d3283f', 12], [-4, '#2f9a55', 15], [5, '#ffb02e', 11], [12, '#58c9ff', 13]]) { c.beginPath(); c.roundRect(x - 3, -22 - h, 6, h, 2); ll(c, q, INK, 1.500) } for (const x of [-12, 12]) { el(c, x, 19, 5); ll(c, '#2b2430', INK, 1.500); tr(c, `M${x + cos(f * 1.570) * 4} ${19 + sin(f * 1.570) * 4}L${x - cos(f * 1.570) * 4} ${19 - sin(f * 1.570) * 4}`, null, '#fff', 1.400) } }],
  paso: [58, (c, f = 0) => { // un paso de costaleros, sin imagen: candelería, flores y un farol
    const b = sin((f / 4) * TAU) * 1.500; for (let i = -3; i <= 3; i++) { el(c, i * 11 + (f % 2 ? 2 : -2), 34, 4.600, 3.400); ll(c, '#fff', INK, 1.500) } c.translate(0, b)
    papel(c, 'M-44 2H44L41 30H-41z', ['#6b1f5a', '#8c2f78'], [-45, 1, 45, 31], 30, 2.800); c.fillStyle = '#ffc93a'; for (let x = -40; x < 42; x += 8) { el(c, x, 29, 2.400); c.fill() } c.beginPath(); c.roundRect(-47, -7, 94, 12, 4); ll(c, '#ffc93a', INK, 2.600); tr(c, 'M-40 -1H40', null, '#b97a06', 2)
    for (let x = -36; x <= 36; x += 9) { el(c, x, -11, 6); ll(c, (x / 9) % 2 ? '#d3283f' : '#ff7f9f', INK, 1.400) } for (const x of [-38, -26, 26, 38]) { c.beginPath(); c.roundRect(x - 2.500, -38, 5, 26, 2); ll(c, '#fffbe8', INK, 1.600); tr(c, `M${x} -47Q${x + 4} -41 ${x} -38Q${x - 4} -41 ${x} -47z`, '#ffb02e', '#d3602e', 1) }
    c.beginPath(); c.roundRect(-10, -48, 20, 32, 5); ll(c, '#ffe9a0', INK, 2.400); tr(c, 'M-12 -48L0 -58L12 -48z', '#ffc93a', INK, 2.400); tr(c, 'M0 -45V-18M-9 -32H9', null, 'rgba(120,80,0,.5)', 1.800) }],
  petardos: [30, (c) => { cad(c); tr(c, 'M-24 8Q-10 -8 2 4Q14 14 25 -6', null, '#d9b27a', 2.400); for (const [x, y, a] of [[-19, 2, 0.3], [-9, -3, -0.4], [1, 4, 0.5], [11, 6, -0.3], [20, 0, 0.6]]) { c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.roundRect(-4, -8.500, 8, 17, 2); ll(c, '#e0303f', INK, 1.700); c.fillStyle = '#ffd23f'; c.fillRect(-4, -3, 8, 3); c.restore() } }],
  polvoron: [66, (c) => { const g = c.createRadialGradient(0, 0, 8, 0, 0, 62); g.addColorStop(0, 'rgba(255,248,226,.95)'); g.addColorStop(0.7, 'rgba(255,240,205,.72)'); g.addColorStop(1, 'rgba(255,240,205,0)'); el(c, 0, 0, 62, 52); ll(c, g); for (const [x, y, q] of [[-24, 4, '#ff8fb5'], [14, -14, '#8fd0ff'], [6, 16, '#b6ee8c'], [30, 10, '#ffe27a'], [-8, -18, '#ffc29a']]) { c.save(); c.translate(x, y); tr(c, 'M-15 -5L-9 0L-15 5zM15 -5L9 0L15 5z', q, INK, 1.500); c.beginPath(); c.roundRect(-10, -7, 20, 14, 5); ll(c, '#fffaf0', INK, 1.700); el(c, 0, 0, 4); ll(c, q); c.restore() } }],
}
// El árbol con los regalos del grupo: se va quedando pelado. n: 0 (sin regalos) a 4
export function arbol(c, n) {
  el(c, 0, 26, 66, 20); ll(c, 'rgba(20,10,30,.28)'); c.beginPath(); c.roundRect(-8, 6, 16, 20, 3); ll(c, '#7a4a24', INK, 2.400)
  for (const [y, w, h] of [[14, 48, 46], [-12, 39, 42], [-36, 28, 38]]) { const d = `M0 ${y - h}Q${w * 0.35} ${y - h * 0.45} ${w} ${y}Q${w * 0.66} ${y + 8} ${w * 0.4} ${y + 2}Q${w * 0.18} ${y + 10} 0 ${y + 3}Q${-w * 0.18} ${y + 10} ${-w * 0.4} ${y + 2}Q${-w * 0.66} ${y + 8} ${-w} ${y}Q${-w * 0.35} ${y - h * 0.45} 0 ${y - h}z`; papel(c, d, ['#1f8a4c', '#2fae63', '#187040'], [-w - 2, y - h, w + 2, y + 12], 9, 2.800) }
  ;[[-24, 8, '#ff4f6a'], [6, 11, '#ffd23f'], [28, 7, '#58c9ff'], [-12, -10, '#ffd23f'], [16, -15, '#ff4f6a'], [-16, -34, '#58c9ff'], [4, -32, '#ff8fd0'], [10, -48, '#ffd23f']].forEach(([x, y, q]) => { el(c, x, y, 4.600); ll(c, q, INK, 1.500); el(c, x - 1.400, y - 1.500, 1.300); ll(c, '#fff') })
  c.save(); c.translate(0, -76); tr(c, estrella(5, 14, 6.500), '#ffd23f', INK, 2.200); c.restore()
  const G = [[-48, 12, 24, 22, '#d3283f', '#ffe27a'], [26, 14, 26, 20, '#3f9bff', '#fff'], [-20, 20, 22, 18, '#ffb02e', '#d3283f'], [4, 22, 20, 16, '#a45cf0', '#ffe27a'], [-62, 22, 18, 15, '#37b24d', '#fff'], [48, 24, 17, 14, '#ff6fae', '#fff'], [-40, -4, 17, 16, '#58c9ff', '#d3283f'], [32, -1, 17, 15, '#ffd23f', '#2f9a55']]
  for (const [x, y, w, h, a, b] of G.slice(0, n * 2)) { caja(c, x, y, w, h, a, b); cad(c); tr(c, `M${x + w / 2} ${y}Q${x + w / 2 - 8} ${y - 8} ${x + w / 2 - 2} ${y - 1}M${x + w / 2} ${y}Q${x + w / 2 + 8} ${y - 8} ${x + w / 2 + 2} ${y - 1}`, null, b, 2.600) }
}
export { INK, caja, cad, el, estrella, ll, papel, tr }
