// El puesto de cada uno: lo que tiene en el suelo, detrás y delante. Así se distinguen de un vistazo, aunque lleven el mismo gorro.
// Los pies están en 0,0 y la coronilla a unos 84 por encima. n: 0 recién llegado, 1 con dos mejoras, 2 con la tercera (en dorado)
import { INK, el, estrella, ll, tr } from './arte'

const { PI, sin, cos } = Math, TAU = PI * 2, ORO = '#ffc93a'
const caja = (c, x, y, w, h, r, f, s = INK, g = 2) => { c.beginPath(); c.roundRect(x, y, w, h, r); ll(c, f, s, g) }
const palo = (c, d, col, w = 4) => { tr(c, d, null, INK, w + 3); tr(c, d, null, col, w) }
const letras = (c, t, x, y, k, col = '#fff') => { c.fillStyle = col; c.font = `400 ${k}px Lilita, system-ui`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, x, y) }
const alfombra = (c, a, b, n, rx = 33, ry = 17) => { el(c, 3, 8, rx + 2, ry + 1); c.fillStyle = 'rgba(20,10,40,.26)'; c.fill(); el(c, 0, 4, rx, ry); ll(c, b, INK, 2.200); el(c, 0, 1, rx, ry); ll(c, n === 2 ? ORO : n ? '#eef3fa' : b, INK, 2.200); el(c, 0, 1, rx - 5, ry - 3.500); ll(c, a, 'rgba(255,255,255,.35)', 1.600) }
const libros = (c, x, y, n, s = 1) => { const q = ['#8a3b3b', '#2f6fb0', '#2f9a55', '#c98a2b', '#6b4bb0', '#d3283f']; for (let i = 0; i < n; i++) { const w = 22 - (i % 3) * 2, o = ((i * 7) % 5) - 2; caja(c, x - w / 2 + o, y - 7 - i * 7, w, 7, 1.500, q[(i + (s > 0 ? 0 : 3)) % 6], INK, 1.700); c.fillStyle = '#fff3da'; c.fillRect(x + o + (s > 0 ? w / 2 - 4 : -w / 2 + 1), y - 5.500 - i * 7, 3, 4); c.fillStyle = 'rgba(255,226,122,.9)'; c.fillRect(x + o - 4, y - 5 - i * 7, 7, 1.500) } }
const pan = (c, x, y, a, k = 1) => { c.save(); c.translate(x, y); c.rotate(a); c.scale(k, k); caja(c, -4, -17, 8, 34, 4, '#e59a45', INK, 1.700); tr(c, 'M-2.500 -9L2.500 -6M-2.500 -1L2.500 2M-2.500 7L2.500 10', null, '#fff0c9', 1.700); c.restore() }
const altavoz = (c, x, y, n) => { caja(c, x - 12, y - 46, 24, 46, 4, n === 2 ? '#5a3a00' : '#33303f', INK, 2.200); for (const [yy, r] of [[-33, 6], [-14, 9.500]]) { el(c, x, y + yy, r); ll(c, n === 2 ? ORO : '#8d8aa0', INK, 1.700); el(c, x, y + yy, r * 0.62); ll(c, '#1d1b26', null); el(c, x - r * 0.15, y + yy - r * 0.15, r * 0.26); ll(c, '#f4c430') } }
const poste = (c, x, y, h = 30) => { el(c, x, y, 6.500, 3); ll(c, ORO, INK, 1.600); palo(c, `M${x} ${y}V${y - h}`, ORO, 3); el(c, x, y - h - 2, 4); ll(c, '#ffe27a', INK, 1.600) }

export const PUESTO = {
  miguel: {
    suelo(c, n) { tr(c, 'M-34 -6H34L40 14H-40z', 'rgba(20,10,40,.24)'); tr(c, 'M-33 -9H33L38 10H-38z', n === 2 ? ORO : '#c98a4b', INK, 2.200); tr(c, 'M-38 10H38V15H-38z', '#8a5a2b', INK, 2.200); tr(c, 'M-35 -3H35M-36.500 3.500H36.500', null, 'rgba(90,50,20,.5)', 1.400) },
    detras(c, n) { palo(c, 'M-27 2L-31 -22M27 2L31 -22', '#a9713a', 3); caja(c, -42, -72, 84, 52, 3, n === 2 ? ORO : '#b9783f', INK, 2.400); caja(c, -38, -68, 76, 44, 2, '#1f6b4c', 'rgba(0,0,0,.35)', 1.400); c.globalAlpha = 0.92; letras(c, '</>', -29, -58, 12); letras(c, 'x²', 29, -58, 13); letras(c, n ? '10' : '2+2', -29, -36, 12, '#ffe27a'); letras(c, n ? '¡A+!' : '=5?', 29, -36, 11, '#ffb3c7'); c.globalAlpha = 1 },
    delante(c) { caja(c, 23, -1, 15, 9, 1.500, '#fff3da', INK, 1.700); c.fillStyle = '#58b8e0'; c.fillRect(24, 3, 13, 2.500); for (const x of [26, 30.500, 35]) caja(c, x - 1.600, -6, 3.200, 7, 1, '#fff', INK, 1.200) },
  },
  carmen: {
    suelo(c, n) { alfombra(c, '#8fd6ea', '#f4a259', n, 37, 17) },
    detras(c, n) { palo(c, 'M-34 6V-46M34 6V-46', '#fff3da', 3); if (n) { tr(c, 'M-42 -46L-34 -62H34L42 -46z', '#fff', INK, 2.200); c.save(); c.clip(new Path2D('M-42 -46L-34 -62H34L42 -46z')); c.fillStyle = n === 2 ? '#e0a000' : '#ff8a3c'; for (let x = -42; x < 42; x += 16) c.fillRect(x, -63, 8, 20); c.restore(); tr(c, 'M-42 -46L-34 -62H34L42 -46z', null, INK, 2.200) } },
    delante(c, n) { caja(c, -37, -13, 74, 25, 3, '#fff3da', INK, 2.200); c.save(); c.beginPath(); c.rect(-36, -4, 72, 15); c.clip(); c.fillStyle = n === 2 ? ORO : '#f4a259'; for (let x = -36; x < 36; x += 14) c.fillRect(x, -5, 7, 18); c.restore(); tr(c, 'M-37 -4H37', null, INK, 1.600); caja(c, -33, -19, 66, 10, 3, '#dff4ff', INK, 1.800); for (const [x, a] of [[-24, 0.2], [-13, -0.3], [-2, 0.3], [9, -0.1], [21, 0.25]]) { c.save(); c.translate(x, -18); c.rotate(a); tr(c, 'M-5 3Q-6 -5 1 -5Q6 -4 5 1', null, INK, 5.400); tr(c, 'M-5 3Q-6 -5 1 -5Q6 -4 5 1', null, '#ff8a6a', 3); c.restore() } },
  },
  michel: {
    suelo(c, n) { alfombra(c, '#a8484c', '#6b2024', n, 36, 18); for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU; tr(c, `M${cos(a) * 35} ${1 + sin(a) * 17}L${cos(a) * 39} ${1 + sin(a) * 19.500}`, null, '#ffe0a3', 1.600) } },
    detras(c, n) { libros(c, -29, 3, 5 + n * 2, -1); libros(c, 29, 3, 4 + n * 2, 1) },
    delante(c, n) { libros(c, -25, 12, 2, 1); if (n === 2) { tr(c, 'M16 8Q23 3 30 8Q37 3 44 8V-3Q37 -8 30 -3Q23 -8 16 -3z', '#fff8e6', INK, 1.800); tr(c, 'M30 -3V8M19 0Q23 -2 27 0M33 0Q37 -2 41 0', null, 'rgba(90,50,30,.6)', 1.200) } },
  },
  camille: {
    suelo(c, n) { const d = 'M-33 -8H33L40 15H-40z'; tr(c, 'M-31 -4H36L43 19H-37z', 'rgba(20,10,40,.22)'); tr(c, d, '#fff', INK, 2.200); c.save(); c.clip(new Path2D(d)); c.fillStyle = n === 2 ? 'rgba(255,190,40,.85)' : 'rgba(58,90,190,.55)'; for (let x = -42; x < 42; x += 12) c.fillRect(x, -9, 6, 26); for (let y = -8; y < 16; y += 8) c.fillRect(-42, y, 84, 4); c.restore(); tr(c, d, null, INK, 2.200) },
    detras(c, n) { if (n === 2) { palo(c, 'M-34 4L-29 -40L-24 4M-32 -12H-26', ORO, 2.400); tr(c, 'M-29 -40V-50', null, INK, 3) } for (const [x, a] of [[22, -0.25], [28, 0], [34, 0.28]]) pan(c, x, -25, a, 1.050) },
    delante(c, n) { pan(c, 23, -9, -0.2, 0.9); pan(c, 31, -9, 0.2, 0.9); tr(c, 'M14 -7H42L38 12H18z', '#c98a4b', INK, 2.200); tr(c, 'M16 -1H40M17 5H39M21 -7L23 12M28 -7V12M35 -7L33 12', null, 'rgba(90,50,20,.6)', 1.500); if (n) { el(c, -28, 4, 11, 8); ll(c, '#ffd45a', INK, 1.900); tr(c, 'M-28 4L-17 2L-20 10z', '#fff3da', INK, 1.500); el(c, -32, 3, 1.700); ll(c, '#d99a1f') } },
  },
  cristina: {
    suelo(c, n) { alfombra(c, '#ffc9d8', '#ff8fb0', n); tr(c, 'M0 12Q-16 3 -11 -4Q-6 -9 0 -3Q6 -9 11 -4Q16 3 0 12z', '#ff6f9c') },
    detras(c, n) { c.save(); c.translate(-31, 2); palo(c, 'M-3 0V-22M4 0V-22', '#ff9a4a', 1.800); tr(c, 'M-13 -24Q-8 -40 6 -36Q13 -32 9 -22Q-2 -14 -13 -24z', '#fff', INK, 2); tr(c, 'M-13 -25L-20 -21L-9 -20z', '#2b2430', INK, 1.400); tr(c, 'M5 -33Q5 -48 1 -54', null, INK, 7); tr(c, 'M5 -33Q5 -48 1 -54', null, '#fff', 4); el(c, 1, -57, 6); ll(c, '#fff', INK, 1.800); tr(c, 'M-4 -58L-19 -52L-4 -54z', '#ff9a4a', INK, 1.500); el(c, 0, -58.500, 1.300); ll(c, INK); tr(c, 'M-18 -52V-46', null, INK, 1.400); tr(c, 'M-25 -46Q-18 -50 -11 -46Q-12 -34 -18 -33Q-24 -34 -25 -46z', n === 2 ? '#ffe27a' : '#fff', INK, 1.700); c.restore() },
    delante(c, n) { c.save(); c.translate(27, 4); tr(c, 'M-15 8Q0 15 15 8', null, INK, 5); tr(c, 'M-15 8Q0 15 15 8', null, '#c98a4b', 2.400); caja(c, -14, -8, 28, 16, 3, n === 2 ? ORO : '#fff', INK, 2); for (const x of [-8, -2, 4, 10]) tr(c, `M${x} -6V6`, null, 'rgba(200,110,140,.7)', 1.500); el(c, -5, -10, 6.500); ll(c, '#ffd9ba', INK, 1.700); for (const x of [-7, -3]) { el(c, x, -10, 0.900); ll(c, INK) } caja(c, -2, -11, 15, 7, 3, '#ff9fc0', INK, 1.600); c.restore() },
  },
  antonio: {
    suelo(c, n) { el(c, 2, 9, 40, 18); c.fillStyle = 'rgba(70,170,230,.45)'; c.fill(); el(c, -8, 11, 20, 6); c.fillStyle = 'rgba(255,255,255,.4)'; c.fill(); tr(c, 'M-26 -9H26L32 9H-32z', n === 2 ? ORO : '#9aa6b5', INK, 2.200); tr(c, 'M-20 -5L-14 5M-9 -5L-3 5M3 -5L9 5M14 -5L20 5', null, 'rgba(40,50,70,.45)', 2) },
    detras(c, n) { if (!n) return; for (const s of [-1, 1]) { palo(c, `M${s * 31} 4V-34`, '#d6283b', 4); caja(c, s * 31 - 8, -46, 16, 13, 4, n === 2 ? '#ffe27a' : '#3f9bff', INK, 1.900); el(c, s * 31 - 2, -41, 2.200); ll(c, '#fff') } },
    delante(c) { c.save(); c.translate(-28, 8); caja(c, -9, -4, 18, 6, 2, '#a01526', INK, 1.900); caja(c, -6.500, -24, 13, 21, 3, '#e0303f', INK, 2); tr(c, 'M-7 -24Q0 -35 7 -24z', '#e0303f', INK, 1.900); caja(c, -11, -18, 22, 7, 2, '#c01f31', INK, 1.800); el(c, 0, -14.500, 3.400); ll(c, ORO, INK, 1.500); c.restore(); c.save(); c.translate(24, 7); for (const r of [11, 7, 3]) { el(c, 0, 0, r, r * 0.55); ll(c, null, INK, 5); el(c, 0, 0, r, r * 0.55); ll(c, null, '#f3d9a0', 2.600) } c.restore() },
  },
  andrea: {
    suelo(c, n) { alfombra(c, '#d6f6f1', '#35b0a3', n); tr(c, 'M-18 1H-7L-3 -6L3 8L7 1H18', null, '#35b0a3', 2.400) },
    detras(c, n) { palo(c, 'M-31 6V-78M-31 -78H-22', '#c9d3df', 2.600); el(c, -31, 7, 10, 4); ll(c, '#8fa3b5', INK, 1.700); caja(c, -30, -76, 15, 22, 4, '#e9fffc', INK, 1.900); c.fillStyle = n === 2 ? ORO : '#35d0c0'; c.fillRect(-28.500, -66, 12, 10.500); tr(c, 'M-22.500 -54Q-24 -34 -14 -30', null, '#35b0a3', 1.800) },
    delante(c, n) { c.save(); c.translate(28, 6); palo(c, 'M-8 6L0 -8L8 6', '#8fa3b5', 2); caja(c, -14, -30, 28, 21, 4, n === 2 ? ORO : '#eef3fa', INK, 2); caja(c, -11, -27, 22, 15, 2, '#10303a', INK, 1.200); tr(c, 'M-9 -19H-4L-2 -25L2 -14L4 -19H9', null, '#5dffc0', 1.900); c.restore() },
  },
  mabel: {
    suelo(c, n) { alfombra(c, '#fff', '#2fae63', n); for (const [x, y, w, h] of [[-3.500, -7, 7, 16], [-10, -2.500, 20, 6.500]]) { c.fillStyle = '#2fae63'; c.fillRect(x, y, w, h) } },
    detras(c, n) { palo(c, 'M31 6V-50', '#e9eef5', 3); const g = c.createRadialGradient(31, -66, 2, 31, -66, 32); g.addColorStop(0, 'rgba(90,255,150,.65)'); g.addColorStop(1, 'rgba(90,255,150,0)'); c.fillStyle = g; c.fillRect(-2, -99, 66, 66); tr(c, 'M25 -84H37V-72H49V-60H37V-48H25V-60H13V-72H25z', n === 2 ? '#1c8a4c' : '#14713c', INK, 2.400); tr(c, 'M27.500 -81H34.500V-69.500H46V-62.500H34.500V-51H27.500V-62.500H16V-69.500H27.500z', n === 2 ? '#ffe27a' : '#5dff9a') },
    delante(c, n) { caja(c, -42, -9, 30, 20, 3, '#fff', INK, 2); c.fillStyle = '#2fae63'; c.fillRect(-41, 1, 28, 4); for (const [x, q, h] of [[-36, '#e63946', 13], [-28, '#58c9ff', 10], [-20, n === 2 ? ORO : '#a45cf0', 15]]) { caja(c, x - 3.500, -9 - h, 7, h, 2, q, INK, 1.500); caja(c, x - 2, -12 - h, 4, 4, 1, '#fff3da', INK, 1.200) } },
  },
  paula: {
    suelo(c, n) { alfombra(c, '#ffe79a', '#e0a000', n); c.save(); c.translate(0, 1); c.scale(1, 0.55); tr(c, estrella(5, 20, 9), '#ff8a2b'); c.restore() },
    detras(c, n) { for (const s of [-1, 1]) { altavoz(c, s * 30, 4, n); if (n) { caja(c, s * 30 - 9, -58, 18, 15, 3, n === 2 ? '#5a3a00' : '#33303f', INK, 1.900); el(c, s * 30, -50.500, 5); ll(c, n === 2 ? ORO : '#8d8aa0', INK, 1.400) } } },
    delante(c) { palo(c, 'M17 11V-17', '#c9d3df', 1.800); el(c, 17, 11, 6, 2.400); ll(c, '#33303f', INK, 1.400); el(c, 16, -20, 4, 5, -0.3); ll(c, '#33303f', INK, 1.700); tr(c, 'M13.500 -21L19 -19', null, '#c9d3df', 1.300) },
  },
  mario: {
    suelo(c, n) { el(c, 2, 8, 39, 18); c.fillStyle = 'rgba(20,10,40,.26)'; c.fill(); el(c, 0, 3, 38, 17); ll(c, n === 2 ? ORO : '#7d8a52', INK, 2.200); for (const [x, y, a, b] of [[-20, -2, 10, 5], [14, -5, 12, 4], [6, 10, 13, 4], [-10, 11, 7, 3]]) { el(c, x, y, a, b); ll(c, '#4f6b34') } },
    detras(c, n) { c.save(); c.translate(30, 2); palo(c, 'M-9 4L3 -22M9 4L3 -22', '#6b7a4a', 3); c.rotate(0.42); caja(c, -8, -50, 16, 48, 4, n === 2 ? '#d99a1f' : '#55663a', INK, 2.400); caja(c, -10, -54, 20, 8, 3, n === 2 ? ORO : '#7f9458', INK, 2); c.restore(); if (n) { c.save(); c.translate(-32, 2); palo(c, 'M0 4V-58', '#8a5a2b', 2.600); tr(c, 'M1 -58Q12 -63 22 -56V-40Q12 -46 1 -41z', '#d3283f', INK, 1.800); c.fillStyle = ORO; c.fillRect(2.500, -53.500, 18, 7); c.restore() } },
    delante(c) { const saco = (x, y, a) => { c.save(); c.translate(x, y); c.rotate(a); el(c, 0, 0, 12.500, 6.500); ll(c, '#d8b981', INK, 1.900); tr(c, 'M-7 -2Q0 -5 7 -2M10 -2L13 -4', null, 'rgba(110,76,30,.55)', 1.400); c.restore() }; saco(-29, 5, 0.25); saco(29, 7, -0.25); saco(-11, 12, 0.05); saco(12, 13, -0.06); saco(-21, -2, 0.1); saco(0, 5, 0) },
  },
  esther: {
    suelo(c, n) { el(c, 3, 9, 40, 20); c.fillStyle = 'rgba(20,10,40,.26)'; c.fill(); el(c, 0, 3, 39, 19); ll(c, n === 2 ? ORO : '#ffe27a', INK, 2.200); el(c, 0, 3, 34, 15.500); ll(c, '#4a5876'); tr(c, 'M-24 3H-15M-7 3H2M10 3H19', null, '#fff', 2.600) },
    detras(c, n) { palo(c, 'M-32 6V-56', '#e9eef5', 2.600); const q = ['#ff8a2b', '#fff', '#ff8a2b', '#fff']; q.forEach((k, i) => { const x = -32 - i * 7, a = 7 - i * 1.300, b = 7 - (i + 1) * 1.300; tr(c, `M${x} ${-52 - a}L${x - 7} ${-50 - b}V${-50 + b}L${x} ${-52 + a}z`, k, INK, 1.500) }); if (n === 2) { c.save(); c.translate(32, -2); palo(c, 'M0 6V-40', '#c9d3df', 4); caja(c, -11, -58, 22, 18, 3, '#bfe8ff', INK, 2); tr(c, 'M-14 -58H14L8 -66H-8z', '#20366e', INK, 1.900); c.restore() } },
    delante(c) { c.save(); c.translate(28, 9); palo(c, 'M-5 -24V-33H5V-24', '#8fa3b5', 1.800); caja(c, -10, -26, 20, 26, 4, '#d3283f', INK, 2); tr(c, 'M-4 -22V-4M4 -22V-4', null, 'rgba(255,255,255,.5)', 1.700); caja(c, -6, -17, 12, 7, 1.500, '#fff', INK, 1.200); for (const x of [-6, 6]) { el(c, x, 1, 2.400); ll(c, INK) } c.restore() },
  },
  alvarito: {
    suelo(c, n) { el(c, 3, 9, 37, 18); c.fillStyle = 'rgba(20,10,40,.26)'; c.fill(); el(c, 0, 5, 36, 17); ll(c, '#8a5a2b', INK, 2.200); el(c, 0, 1, 36, 17); ll(c, n === 2 ? ORO : '#c98a4b', INK, 2.200); for (const r of [28, 23, 18]) { el(c, 0, 1, r, r * 0.47); ll(c, null, '#2b2430', 3.200); el(c, 0, 1, r, r * 0.47); ll(c, null, n === 2 ? '#ffe27a' : '#a45cf0', 1.200) } },
    detras(c, n) { for (const s of [-1, 1]) palo(c, `M${s * 33} 5V-62`, '#8a5a2b', 3); tr(c, 'M-33 -60Q0 -96 33 -60', null, '#3a2010', 1.600); const q = ['#ff5d5d', '#ffe27a', '#5dff9a', '#58c9ff', '#ff86c0']; for (let i = 0; i < (n ? 9 : 5); i++) { const t = (i + 0.5) / (n ? 9 : 5), x = -33 + 66 * t, y = -60 - 72 * t * (1 - t) + 7; el(c, x, y, 7.500); c.fillStyle = 'rgba(255,230,150,.3)'; c.fill(); el(c, x, y, 4.600); ll(c, n === 2 ? '#ffe27a' : q[i % 5], INK, 1.500) } },
    delante(c) { c.save(); c.translate(-28, 9); caja(c, -13, -15, 26, 16, 3, '#ffc93a', INK, 2); tr(c, 'M1 -14L-5 -6H0L-3 1L6 -8H1L4 -14z', '#2b2430'); tr(c, 'M-6 -15Q0 -23 6 -15', null, INK, 3); c.restore(); tr(c, 'M-15 7Q2 20 20 10T36 12', null, INK, 4); tr(c, 'M-15 7Q2 20 20 10T36 12', null, '#a45cf0', 1.800) },
  },
  claudia: {
    suelo(c, n) { alfombra(c, '#ffd0e2', '#ff6fa5', n); for (const [x, y] of [[-18, 0], [18, 1], [0, 9], [0, -7]]) { c.save(); c.translate(x, y); c.scale(0.8, 0.5); tr(c, estrella(4, 7, 2.400), '#fff'); c.restore() } },
    detras(c, n) { palo(c, 'M0 4V-26', '#c9d3df', 3); el(c, 0, -58, 41, 41); ll(c, null, INK, 12); el(c, 0, -58, 41, 41); ll(c, null, n === 2 ? ORO : '#fff', 8); el(c, 0, -58, 41, 41); ll(c, null, n === 2 ? '#fff6c8' : '#ffe3ef', 3.600) },
    delante(c, n) { c.save(); c.translate(-29, 9); palo(c, 'M-9 2L0 -15L9 2M0 -15V2', '#33303f', 1.800); caja(c, -8, -42, 16, 27, 3, '#1d1b26', INK, 1.900); caja(c, -6, -39.500, 12, 21, 1.500, '#ff8fb5'); tr(c, 'M0 -24Q-6 -29 -4 -32.500Q-2 -35 0 -32Q2 -35 4 -32.500Q6 -29 0 -24z', '#fff'); c.restore(); if (n) { caja(c, 15, -8, 29, 13, 6, '#fff', INK, 1.700); tr(c, 'M21 5L19 10L27 5z', '#fff', INK, 1.400); letras(c, n === 2 ? '1 M' : '14 K', 32, -1, 9, '#d3283f'); tr(c, 'M21.500 2Q18 -1 19.500 -3Q21 -4.500 21.500 -2.700Q22 -4.500 23.500 -3Q25 -1 21.500 2z', '#ff4f97') } },
  },
  pablo: {
    suelo(c, n) { tr(c, 'M-26 -8H28L36 18H-32z', 'rgba(20,10,40,.24)'); tr(c, 'M-27 -11H27L34 15H-34z', n === 2 ? ORO : '#7a1020', INK, 2.200); tr(c, 'M-23 -9H23L29 13H-29z', '#d3283f'); tr(c, 'M-20 -7H20M-26 10H26', null, 'rgba(255,226,122,.85)', 1.700) },
    detras(c, n) { palo(c, 'M31 4V-44', '#8a5a2b', 2.600); caja(c, 14, -66, 36, 25, 3, '#1d2a44', INK, 2); letras(c, 'SOLO', 32, -58.500, 9); letras(c, 'ADMIN', 32, -48.500, 9.500, '#ffe27a'); if (n) { caja(c, -43, -62, 20, 15, 3, '#33303f', INK, 1.900); el(c, -33, -54.500, 5); ll(c, '#bfe8ff', INK, 1.400); el(c, -33, -54.500, 2); ll(c, '#d3283f'); palo(c, 'M-33 -47V4', '#8fa3b5', 2.400) } },
    delante(c) { tr(c, 'M-33 -13Q0 10 33 -13', null, INK, 7.500); tr(c, 'M-33 -13Q0 10 33 -13', null, '#b3172e', 4.600); poste(c, -33, 11); poste(c, 33, 11) },
  },
}
