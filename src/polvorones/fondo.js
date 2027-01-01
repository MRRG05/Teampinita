// Lo que no se mueve: el cielo y las capas de detrás de cada mapa, y el suelo, que se pinta una vez y luego se va agujereando.
import { H, W } from './datos'
import { azar } from './mapas'
import { COSA, INK, TAU, caja, el, en, estrella, letras, redondo, tr } from './arte'

const { PI, sin, cos, max, min, floor, ceil, abs, hypot } = Math
export const TS = 1.5 // píxeles del suelo por unidad
const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = ceil(w); c.height = ceil(h); return c }
const luz = (c, x, y, r, col, a = 1, ry = r) => { c.save(); c.translate(x, y); c.scale(1, ry / r); const g = c.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, col); g.addColorStop(1, `${col.slice(0, 7)}00`); c.globalAlpha = a; c.fillStyle = g; c.fillRect(-r, -r, r * 2, r * 2); c.restore() }
const grad = (c, y0, y1, ...q) => { const g = c.createLinearGradient(0, y0, 0, y1); q.forEach((x, i) => g.addColorStop(i / (q.length - 1), x)); return g }

// ---------- cosas que se ponen en el suelo ----------
function pino(c, k = 1, nieve = true) {
  c.save(); c.scale(k, k); redondo(c); caja(c, -6, -14, 12, 20, 2, '#6b4224', INK, 2.400)
  for (const [y, w, h, q] of [[-10, 38, 42, '#1a5f45'], [-34, 31, 40, '#217a58'], [-58, 23, 40, '#2c9468']]) {
    const d = new Path2D(`M0 ${y - h}L${w} ${y}Q${w * 0.72} ${y + 7} ${w * 0.45} ${y + 1}Q${w * 0.2} ${y + 9} 0 ${y + 2}Q${-w * 0.2} ${y + 9} ${-w * 0.45} ${y + 1}Q${-w * 0.72} ${y + 7} ${-w} ${y}z`); tr(c, d, q, INK, 2.400); c.save(); c.clip(d); c.fillStyle = 'rgba(0,15,50,.22)'; c.fillRect(5, y - h, w, h + 14); c.restore()
    if (nieve) tr(c, new Path2D(`M0 ${y - h + 1}L${w * 0.56} ${y - h * 0.45}Q${w * 0.36} ${y - h * 0.3} ${w * 0.24} ${y - h * 0.47}Q${w * 0.06} ${y - h * 0.22} ${-w * 0.12} ${y - h * 0.45}Q${-w * 0.34} ${y - h * 0.26} ${-w * 0.56} ${y - h * 0.45}z`), '#fff', null)
  }
  c.restore()
}
const farola = (c) => { luz(c, 0, -84, 74, '#ffe08a', 0.55); redondo(c); tr(c, 'M0 2V-66', null, INK, 8); tr(c, 'M0 2V-66', null, '#4a566e', 4.400); caja(c, -9, 0, 18, 6, 2, '#4a566e', INK, 2); tr(c, 'M-10 -68H10L8 -92H-8z', '#ffeaa8', INK, 2.400); tr(c, 'M-13 -92L0 -104L13 -92z', '#4a566e', INK, 2.200); tr(c, 'M-12 -94Q0 -108 12 -94Q0 -99 -12 -94z', '#fff', null) }
const banco = (c) => { for (const s of [-24, 24]) caja(c, s - 3, -14, 6, 18, 1, '#3c4658', INK, 1.800); for (const [y, q] of [[-34, '#c98a4b'], [-25, '#b87838'], [-15, '#d9a066']]) caja(c, -32, y, 64, 7, 2, q, INK, 1.900); tr(c, 'M-31 -35Q-10 -41 31 -35', '#fff', '#fff', 3) }
const nieves = (c) => { redondo(c); el(c, 0, -18, 24, 21, '#fff', INK, 2.400); el(c, 0, -50, 17, 16, '#fff', INK, 2.400); luz(c, 11, -14, 18, '#a9c3ea', 0.6); tr(c, 'M-21 -28L-36 -42M21 -28L37 -36', null, '#6b4224', 3); tr(c, 'M-15 -41Q0 -33 15 -41L13 -35Q0 -28 -13 -35zM8 -36L14 -18L6 -19L3 -34z', '#d3283f', INK, 1.700); for (const s of [-1, 1]) el(c, s * 6, -54, 2.200, 2.600, INK, null); tr(c, 'M0 -50L15 -46L0 -45z', '#ff8a2b', INK, 1.400); caja(c, -19, -68, 38, 5, 2, '#2a2436', INK, 1.700); caja(c, -12, -88, 24, 21, 2, '#2a2436', INK, 1.900); c.fillStyle = '#d3283f'; c.fillRect(-11, -73, 22, 4.500); for (const y of [-22, -12]) el(c, 0, y, 2.200, 2.200, INK, null) }
const cartel = (c, t, q = '#c98a4b', f = '#fff6df') => { redondo(c); tr(c, 'M0 4V-44', null, INK, 8); tr(c, 'M0 4V-44', null, '#8a5a2b', 4.400); c.font = '400 15px Lilita, system-ui'; const l = t.split('|'), w = max(...l.map((x) => c.measureText(x).width)) + 24, h = l.length * 17 + 12; en(c, 0, -52, -0.03, 1, () => { caja(c, -w / 2, -h, w, h, 5, q, INK, 2.400); l.forEach((x, i) => letras(c, x, 0, -h + 15 + i * 17, 15, f, 'rgba(60,20,10,.55)', 2.500)) }) }
const vela = (c, h = 90, q = '#fff3da') => { luz(c, 0, -h - 20, 90, '#ffc860', 0.6); caja(c, -11, -h, 22, h + 6, 4, q, INK, 2.400); c.fillStyle = 'rgba(190,120,60,.22)'; c.fillRect(3, -h + 3, 7, h); tr(c, new Path2D(`M-11 ${-h + 2}V${-h + 22}q3 6 5 0V${-h + 12}q3 -4 5 0V${-h + 30}q3 6 5 0V${-h + 10}q3 -4 7 -2V${-h}z`), '#fffdf2', null); tr(c, new Path2D(`M0 ${-h}V${-h - 9}`), null, INK, 2); tr(c, new Path2D(`M0 ${-h - 34}Q12 ${-h - 16} 0 ${-h - 7}Q-12 ${-h - 16} 0 ${-h - 34}z`), '#ffb02e', '#e8650e', 1.600); tr(c, new Path2D(`M0 ${-h - 22}Q5 ${-h - 13} 0 ${-h - 8}Q-5 ${-h - 13} 0 ${-h - 22}z`), '#fff6c8', null) }
const copa = (c) => { redondo(c); tr(c, 'M-14 3Q0 -3 14 3z', '#e9f6ff', INK, 2); tr(c, 'M0 1V-40', null, INK, 5); tr(c, 'M0 1V-40', null, '#e9f6ff', 2.400); tr(c, 'M-12 -104Q-16 -52 0 -40Q16 -52 12 -104z', 'rgba(233,246,255,.75)', INK, 2.200); tr(c, 'M-13 -88Q-14 -52 0 -43Q14 -52 13 -88z', '#ffe08a', null); for (const [x, y] of [[-4, -54], [3, -62], [-2, -72], [5, -79], [-6, -82]]) el(c, x, y, 1.700, 1.700, '#fff', null); tr(c, 'M-8 -98Q-10 -72 -6 -58', null, 'rgba(255,255,255,.9)', 2.400); en(c, 9, -105, 0, 0.8, COSA.mandarina) }
const baston = (c) => { redondo(c); const d = 'M0 4V-58Q0 -78 17 -78Q32 -78 32 -62'; tr(c, d, null, INK, 15); tr(c, d, null, '#fff', 11); c.setLineDash([9, 11]); c.lineCap = 'butt'; tr(c, d, null, '#e0303f', 11); c.setLineDash([]) }
const galleta = (c) => { redondo(c); const d = new Path2D('M0 -6Q-7 2 -16 3Q-21 -4 -13 -12L-12 -28Q-24 -24 -29 -31Q-28 -41 -14 -40Q-20 -62 0 -64Q20 -62 14 -40Q28 -41 29 -31Q24 -24 12 -28L13 -12Q21 -4 16 3Q7 2 0 -6z'); tr(c, d, '#b9692c', INK, 2.400); tr(c, 'M-9 -58Q0 -62 9 -58M-25 -33L-20 -36M25 -33L20 -36M-14 -1L-10 -5M14 -1L10 -5', null, '#fff', 2.200); for (const s of [-1, 1]) el(c, s * 6, -50, 2.200, 2.600, INK, null); tr(c, 'M-6 -43Q0 -38 6 -43', null, INK, 2); el(c, 0, -30, 2.600, 2.600, '#e0303f', INK, 1); el(c, 0, -20, 2.600, 2.600, '#37b24d', INK, 1) }
const sombrilla = (c, a = '#ff5d5d', b = '#fff') => { redondo(c); c.rotate(0.12); tr(c, 'M0 6V-92', null, INK, 7); tr(c, 'M0 6V-92', null, '#fff3da', 3.600); const d = new Path2D('M-52 -72Q-44 -116 0 -118Q44 -116 52 -72Q39 -82 26 -72Q13 -82 0 -72Q-13 -82 -26 -72Q-39 -82 -52 -72z'); tr(c, d, a, INK, 2.600); tr(c, 'M-26 -72Q-22 -106 0 -118Q-4 -98 0 -72Q-13 -82 -26 -72zM26 -72Q24 -106 0 -118Q30 -112 52 -72Q39 -82 26 -72z', b, null); tr(c, d, null, INK, 2.600); el(c, 0, -119, 3.600, 3.600, '#ffc93a', INK, 1.700) }
const tumbona = (c) => { redondo(c); for (const d of ['M-26 2L-10 -18L24 -18M14 -18L26 2M-22 -18L-34 -44']) { tr(c, d, null, INK, 7); tr(c, d, null, '#fff3da', 3.400) } tr(c, 'M-36 -47L-22 -20L26 -20L26 -25L-18 -25L-31 -50z', '#3f9bff', INK, 2) }
const castillo = (c) => { for (const [x, h] of [[-24, 34], [24, 34], [0, 50]]) { caja(c, x - 13, -h, 26, h + 6, 2, '#eec07a', INK, 2.200); for (const q of [-9, 0, 9]) caja(c, x + q - 3, -h - 6, 6, 8, 1, '#eec07a', INK, 1.700) } caja(c, -7, -16, 14, 22, [7, 7, 0, 0], '#8a5a30', INK, 1.900); tr(c, 'M0 -56V-76L17 -70L0 -64', '#d3283f', INK, 1.900) }
const palmera = (c) => { redondo(c); tr(c, 'M0 6Q-9 -46 7 -98', null, INK, 15); tr(c, 'M0 6Q-9 -46 7 -98', null, '#a9713a', 10); tr(c, 'M-7 -10L5 -13M-8 -28L4 -31M-7 -46L5 -48M-4 -64L7 -65M0 -82L11 -82', null, '#6b3f1c', 2); for (const [a, l] of [[-2.9, 54], [-2.3, 52], [-0.9, 52], [-0.25, 56], [0.35, 44], [2.75, 44]]) en(c, 7, -99, a, 1, () => { tr(c, new Path2D(`M0 0Q${l * 0.5} -18 ${l} 6Q${l * 0.82} 3 ${l * 0.74} 9Q${l * 0.6} 0 ${l * 0.5} 8Q${l * 0.36} -2 ${l * 0.26} 6Q${l * 0.14} 0 0 0z`), '#37a24d', INK, 2) }); for (const [x, y] of [[2, -93], [12, -92]]) el(c, x, y, 4.600, 4.600, '#8a5a2b', INK, 1.600) }
const ADORNOS = {
  pinos: [[pino, 1, 7], [(c) => pino(c, 1.25), 1, 4], [(c) => pino(c, 0.75), 1, 4], [farola, 1, 2], [banco, 1, 1], [nieves, 1, 2], [(c) => cartel(c, 'Parque de|los Pinos'), 1, 1]],
  mesa: [[(c) => vela(c, 92), 1, 2], [(c) => vela(c, 62, '#ffd0d8'), 1, 2], [copa, 1, 3], [baston, 1, 3], [galleta, 1, 3], [(c) => { en(c, -13, -15, 0, 1.25, COSA.mandarina); en(c, 15, -15, 0, 1.25, COSA.mandarina); en(c, 1, -37, 0, 1.25, COSA.mandarina) }, 1, 2], [(c) => cartel(c, 'Reservado|Team Piñita', '#a01526'), 1, 1]],
  playa: [[sombrilla, 1, 2], [(c) => sombrilla(c, '#3f9bff'), 1, 1], [(c) => sombrilla(c, '#ffc93a', '#37a24d'), 1, 1], [tumbona, 1, 2], [castillo, 1, 2], [palmera, 1, 3], [(c) => cartel(c, 'Matalascañas', '#3a86b8'), 1, 1]],
}

// ---------- el suelo ----------
// Las líneas de arriba del suelo, seguidas, para poner la nieve, el glaseado o la arena clara
function crestas(m) {
  const abiertas = [], todas = []
  for (let x = 0; x < W; x++) {
    const ys = []; for (let y = 1; y < H; y++) if (m[y * W + x] && !m[(y - 1) * W + x]) { let aire = 0; while (aire < 12 && y - 1 - aire >= 0 && !m[(y - 1 - aire) * W + x]) aire++; if (aire >= 12) ys.push(y) }
    for (const l of [...abiertas]) { const u = l[l.length - 1], i = ys.findIndex((y) => abs(y - u[1]) < 9); if (i >= 0) { l.push([x, ys[i]]); ys.splice(i, 1) } else { abiertas.splice(abiertas.indexOf(l), 1) } }
    for (const y of ys) { const l = [[x, y]]; abiertas.push(l); todas.push(l) }
  }
  return todas.filter((l) => l.length > 14)
}
const trazo = (c, l, dy = 0) => { c.beginPath(); l.forEach(([x, y], i) => { if (i % 3 === 0 || i === l.length - 1) c[i ? 'lineTo' : 'moveTo'](x, y + dy) }) }
const RELLENO = {
  pinos(c, r, M, L) {
    c.fillStyle = grad(c, 320, H, '#8a5f3c', '#6d452b', '#452a22'); c.fillRect(0, 0, W, H)
    for (let i = 0; i < 90; i++) { const x = r() * W, y = 380 + r() * 620; luz(c, x, y, 50 + r() * 90, r() < 0.5 ? '#b07a4c' : '#3a2018', 0.3, 24 + r() * 30) }
    for (let i = 0; i < 230; i++) { const x = r() * W, y = 360 + r() * 620, k = 3 + r() * 9; el(c, x, y, k * 1.25, k * 0.85, ['#a99a92', '#8d7f7c', '#c4b5a6'][floor(r() * 3)], 'rgba(40,20,20,.65)', 1.800, r() * 3); el(c, x - k * 0.3, y - k * 0.3, k * 0.4, k * 0.2, 'rgba(255,255,255,.4)', null) }
    redondo(c); for (let i = 0; i < 46; i++) { const x = r() * W, y = 420 + r() * 480; tr(c, new Path2D(`M${x} ${y}q${10 + r() * 20} ${r() * 24 - 8} ${30 + r() * 26} ${r() * 20 - 10}t${20 + r() * 20} ${r() * 20 - 10}`), null, 'rgba(50,26,16,.45)', 3) }
    for (let i = 0; i < 20; i++) en(c, 80 + r() * (W - 160), 520 + r() * 330, r() * 6, 0.8, (q) => { q.globalAlpha = 0.85; [COSA.regalo, COSA.mina, COSA.camille, COSA.turron][i % 4](q, i) })
    redondo(c)
    for (const l of L) { trazo(c, l, 12); c.strokeStyle = 'rgba(40,20,50,.28)'; c.lineWidth = 34; c.stroke(); trazo(c, l, 3); c.strokeStyle = '#b8d2f0'; c.lineWidth = 30; c.stroke(); for (let i = 6; i < l.length - 6; i += 12 + floor(r() * 10)) { const [x, y] = l[i]; el(c, x, y + 12, 8 + r() * 7, 7 + r() * 9, '#b8d2f0', null) } trazo(c, l, 0); c.strokeStyle = '#ffffff'; c.lineWidth = 24; c.stroke(); for (let i = 3; i < l.length - 3; i += 12 + floor(r() * 10)) { const [x, y] = l[i]; el(c, x, y + 8, 7 + r() * 6, 5 + r() * 7, '#fff', null) } }
  },
  mesa(c, r, M, L) {
    const T = [['#f0c27a', '#fff3da', '#d99a4e'], ['#6b3a22', '#ffe0c2', '#4f2817'], ['#c0303f', '#fff6ea', '#96202f'], ['#e9a9bb', '#fff', '#cf8099']]
    c.fillStyle = '#6b3a22'; c.fillRect(0, 0, W, H)
    for (const b of M.bloques) {
      const [a, n, o] = T[b.t]; c.save(); c.beginPath(); c.rect(b.x, 0, b.w + 1, H); c.clip(); c.fillStyle = a; c.fillRect(b.x, b.y - 10, b.w + 1, H)
      for (let i = 0; i < b.w * 1.5; i++) { const k = 1 + r() * 2.800; el(c, b.x + r() * b.w, b.y + r() * (H - b.y), k * 1.200, k, r() < 0.65 ? o : 'rgba(255,255,255,.28)', null) }
      for (let y = b.y + 62; y < H; y += 64) { c.beginPath(); c.moveTo(b.x - 5, y); for (let x = b.x - 5; x <= b.x + b.w + 12; x += 12) c.lineTo(x, y + sin(x / 19 + b.t) * 3); c.strokeStyle = o; c.lineWidth = 17; c.stroke(); c.strokeStyle = n; c.lineWidth = 13; c.stroke(); if (b.t !== 1) { c.strokeStyle = '#d3283f'; c.lineWidth = 3.500; c.stroke() } }
      c.fillStyle = grad(c, b.y, H, 'rgba(60,10,20,0)', 'rgba(60,10,20,.45)'); c.fillRect(b.x, b.y, b.w, H); c.fillStyle = 'rgba(60,10,20,.24)'; c.fillRect(b.x + b.w - 9, b.y, 10, H); c.fillStyle = 'rgba(255,255,255,.22)'; c.fillRect(b.x, b.y, 7, H); c.restore()
    }
    redondo(c)
    for (const l of L) { // glaseado que chorrea, con fideos de colores
      const b = M.bloques.find((q) => l[l.length >> 1][0] >= q.x && l[l.length >> 1][0] < q.x + q.w), q = ['#fff', '#5a2a16', '#fff6ea', '#ff8fb0'][b?.t ?? 0], s = ['#d9c9e0', '#3a180c', '#e0c9c0', '#d9608a'][b?.t ?? 0]
      const g = []; for (let i = 5; i < l.length - 5; i += 15 + floor(r() * 15)) g.push([l[i], 11 + r() * 30, 5 + r() * 3.500])
      for (const [dy, col] of [[4, s], [0, q]]) { trazo(c, l, dy + 1); c.strokeStyle = col; c.lineWidth = 25; c.stroke(); for (const [[x, y], h, w] of g) caja(c, x - w, y, w * 2, h + 9 + dy, w, col, null) } trazo(c, l, 5); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 3.500; c.stroke()
      for (let i = 2; i < l.length - 2; i += 6 + floor(r() * 7)) { const [x, y] = l[i]; en(c, x, y + 4 + r() * 10, r() * 3, 1, () => caja(c, -3.500, -1.300, 7, 2.600, 1.300, ['#ff5d7a', '#3f9bff', '#ffc93a', '#37b24d', '#a45cf0'][floor(r() * 5)], null)) }
    }
  },
  playa(c, r, M, L) {
    c.fillStyle = grad(c, 560, H, '#f6cf87', '#e5ad62', '#b87840'); c.fillRect(0, 0, W, H)
    for (let y = 620; y < H; y += 34) { c.beginPath(); for (let x = 0; x <= W; x += 20) c[x ? 'lineTo' : 'moveTo'](x, y + 13 * sin(x / 130 + y) + 6 * sin(x / 47)); c.strokeStyle = y % 68 ? 'rgba(255,236,190,.35)' : 'rgba(140,80,30,.2)'; c.lineWidth = 8; c.stroke() }
    for (let i = 0; i < 1100; i++) el(c, r() * W, 560 + r() * 440, 1 + r() * 1.700, 1 + r(), r() < 0.5 ? 'rgba(130,76,30,.4)' : 'rgba(255,246,214,.6)', null)
    for (let i = 0; i < 34; i++) en(c, r() * W, 690 + r() * 250, r() * 6, 0.8 + r() * 0.5, () => { if (i % 3) { tr(c, 'M0 8Q-13 3 -10 -6Q0 -14 10 -6Q13 3 0 8z', ['#ffd9c8', '#fff3da', '#ffb3a0'][i % 3], INK, 1.700); tr(c, 'M0 7L-6 -7M0 7V-9M0 7L6 -7', null, 'rgba(150,70,50,.6)', 1.300) } else tr(c, estrella(5, 11, 5), '#ff8a5a', INK, 1.700) })
    const R = M.roca; c.save(); c.beginPath(); c.rect(R.x - 170, 300, 350, 400); c.clip(); c.fillStyle = grad(c, 330, 800, '#dba878', '#b07a50', '#8a5636'); c.fillRect(R.x - 170, 300, 350, 420)
    for (let y = 350, f = 0; y < 720; y += 27, f++) for (let x = R.x - 170 + (f % 2) * 26; x < R.x + 180; x += 52) { caja(c, x + r() * 4, y + r() * 4, 46 + r() * 4, 22, 5, r() < 0.5 ? 'rgba(255,226,180,.2)' : 'rgba(90,46,24,.16)', 'rgba(74,38,20,.55)', 2) } c.restore(); luz(c, R.x, 712, 150, '#e5ad62', 1, 34)
    redondo(c)
    for (const l of L) { trazo(c, l, 7); c.strokeStyle = 'rgba(150,86,34,.35)'; c.lineWidth = 24; c.stroke(); trazo(c, l, 1); c.strokeStyle = '#ffe9b8'; c.lineWidth = 19; c.stroke(); trazo(c, l, 4); c.strokeStyle = '#fff6d8'; c.lineWidth = 5; c.stroke() }
  },
}
const TABLA = {
  bandeja(c, t) { c.fillStyle = grad(c, t.y - 9, t.y + 9, '#ffffff', '#c3cedd', '#8796ad'); c.fillRect(t.x - t.w / 2, t.y - 10, t.w, 20); c.fillStyle = 'rgba(255,255,255,.9)'; c.fillRect(t.x - t.w / 2, t.y - 7, t.w, 2.500); for (let x = -t.w / 2 + 9; x < t.w / 2; x += 16) el(c, t.x + x, t.y + 3, 3, 2, 'rgba(255,255,255,.7)', null) },
  tabla(c, t) { c.fillStyle = '#c98a4b'; c.fillRect(t.x - t.w / 2, t.y - 9, t.w, 19); c.fillStyle = '#e3b47c'; c.fillRect(t.x - t.w / 2, t.y - 9, t.w, 5); for (let x = t.x - t.w / 2; x < t.x + t.w / 2; x += 26) { c.fillStyle = 'rgba(74,38,20,.7)'; c.fillRect(x, t.y - 9, 2.500, 19); el(c, x + 8, t.y + 1, 1.500, 1.500, '#5a3418', null) } },
}
export function pintaTabla(l, x, y, w, h) { const c = l.getContext('2d'); c.save(); c.scale(TS, TS); caja(c, x - w / 2, y - h / 2, w, h, 3, '#7a4220', INK, 2.400); const n = floor(w / 21); for (let i = 0; i < n; i++) { const q = x - w / 2 + 3 + i * ((w - 4) / n); caja(c, q, y - h / 2 + 3, (w - 4) / n - 3, h - 6, 2, '#96562c', '#4f260f', 1.200); el(c, q + 8.500, y, 3, 2, '#ffe0a8', null) } c.restore() }
export function pintaSuelo(M, semilla) {
  const r = azar(semilla + 77), l = lienzo(W * TS, H * TS), c = l.getContext('2d'), k = lienzo(W, H), q = k.getContext('2d')
  const d = q.createImageData(W, H); for (let i = 0; i < M.m.length; i++) if (M.m[i]) d.data[i * 4 + 3] = 255; q.putImageData(d, 0, 0)
  c.imageSmoothingQuality = 'high'; c.scale(TS, TS); c.drawImage(k, 0, 0); c.globalCompositeOperation = 'source-atop'
  const L = crestas(M.m), libres = L.filter((z) => !(M.tablas || []).some((t) => abs(z[z.length >> 1][0] - t.x) < t.w / 2 + 4 && abs(z[z.length >> 1][1] - t.y) < 14)); RELLENO[M.k](c, r, M, libres); for (const t of M.tablas || []) TABLA[t.t](c, t)
  // contorno y, detrás, los adornos y los postes de las tablas: no estorban, pero también saltan por los aires
  q.globalCompositeOperation = 'source-in'; q.fillStyle = INK; q.fillRect(0, 0, W, H); c.globalCompositeOperation = 'destination-over'; for (let i = 0; i < 12; i++) c.drawImage(k, cos((i / 12) * TAU) * 2.600, sin((i / 12) * TAU) * 2.600); k.width = 1
  const A = lienzo(W * TS, H * TS), a = A.getContext('2d'); a.scale(TS, TS)
  for (const t of M.tablas || []) if (t.t === 'tabla') for (const s of [-0.36, 0.36]) { const x = t.x + t.w * s; caja(a, x - 4, t.y, 8, t.suelo + 50 - t.y, 1, '#a9713a', INK, 2.200) } else for (const s of [-0.42, 0.42]) { a.beginPath(); a.moveTo(t.x + t.w * s, t.y); a.lineTo(t.x + t.w * s * 0.3, -60); a.strokeStyle = INK; a.lineWidth = 5; a.stroke(); a.strokeStyle = '#ffc93a'; a.lineWidth = 2.200; a.stroke() }
  const puestos = []; for (const [f, , n] of ADORNOS[M.k]) for (let i = 0; i < n; i++) for (let v = 0; v < 30; v++) { const p = M.pies[floor(r() * M.pies.length)]; if (puestos.some((z) => hypot(z[0] - p[0], z[1] - p[1]) < 62)) continue; puestos.push(p); a.save(); a.translate(p[0], p[1] + 5); if (r() < 0.5 && f.length < 2 && !/cartel/.test(f.toString())) a.scale(-1, 1); f(a); a.restore(); break }
  c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(A, 0, 0); A.width = 1; c.globalCompositeOperation = 'source-over'; return l
}
// Un hoyo: primero el borde quemado y luego el hueco
export function pintaHoyo(l, x, y, r) { const c = l.getContext('2d'); c.save(); c.scale(TS, TS); c.globalCompositeOperation = 'source-atop'; for (const [w, q] of [[22, 'rgba(50,14,20,.28)'], [10, 'rgba(50,14,20,.35)'], [5.500, INK]]) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.strokeStyle = q; c.lineWidth = w; c.stroke() } c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.restore() }

// ---------- detrás ----------
// Cada capa mide AN × AL y se pinta a media resolución. p: cuánto se mueve con la cámara
export const AN = 4200, AL = 1500, OY = 500 // OY: lo que queda por encima del 0 del mapa
const QS = 0.5
const capa = (p, f, r) => { const l = lienzo(AN * QS, AL * QS), c = l.getContext('2d'); c.scale(QS, QS); c.translate(AN / 2, OY); redondo(c); f(c, r); return { p, l } }
const silueta = (c, y, amp, q, r, paso = 60) => { c.beginPath(); c.moveTo(-AN / 2, 1100); for (let x = -AN / 2; x <= AN / 2; x += paso) c.lineTo(x, y + sin(x / 310 + y) * amp + sin(x / 127) * amp * 0.5 + r() * amp * 0.2); c.lineTo(AN / 2, 1100); c.closePath(); c.fillStyle = q; c.fill() }
const ventanas = (c, x, y, w, h, r, col = '#ffd67a') => { for (let a = x + 9; a < x + w - 10; a += 20) for (let b = y + 12; b < y + h - 12; b += 24) if (r() < 0.42) { c.fillStyle = col; c.globalAlpha = 0.5 + r() * 0.5; c.fillRect(a, b, 9, 12); c.globalAlpha = 1 } }
function giralda(c, x, y, k, q, luzc) { c.save(); c.translate(x, y); c.scale(k, k); luz(c, 0, -190, 190, '#ffcf7a', 0.38); c.fillStyle = q; c.fillRect(-34, -250, 68, 260); c.fillRect(-39, -258, 78, 10); c.fillRect(-26, -300, 52, 44); c.fillRect(-18, -332, 36, 34); c.fillRect(-11, -356, 22, 26); c.beginPath(); c.arc(0, -356, 11, PI, 0); c.fill(); c.fillRect(-1.500, -392, 3, 30); c.beginPath(); c.arc(0, -384, 5, 0, TAU); c.fill(); c.fillStyle = luzc; for (const yy of [-226, -176, -126, -76]) for (const xx of [-21, 0, 21]) { c.beginPath(); c.roundRect(xx - 5, yy, 10, 24, [5, 5, 0, 0]); c.fill() } for (const xx of [-15, 0, 15]) { c.beginPath(); c.roundRect(xx - 4, -292, 8, 24, [4, 4, 0, 0]); c.fill() } c.restore() }
const FONDO = {
  pinos: {
    cielo: ['#141a4a', '#33358a', '#7a4fa0', '#f08a8a', '#ffc79a'], agua: ['#5fc4ea', '#1d6fae', '#123f78'], brillo: '#e6f8ff', nieva: true,
    capas: (r) => [
      capa(0.08, (c) => { for (let i = 0; i < 260; i++) { const y = -OY + r() * 700; el(c, (r() - 0.5) * AN, y, 1.500 + r() * 2.500, 1.500 + r() * 2.500, '#fff', null) } luz(c, 420, -40, 330, '#fff3c8', 0.55); el(c, 420, -40, 78, 78, '#fff6d8', null); for (const [x, y, q] of [[-20, -18, 15], [22, 12, 20], [-8, 32, 9], [30, -30, 8]]) el(c, 420 + x, -40 + y, q, q, 'rgba(226,190,130,.45)', null); silueta(c, 470, 60, '#6a4a96', r, 90) }, r),
      capa(0.2, (c) => { for (let x = -AN / 2; x < AN / 2;) { const w = 50 + r() * 80, h = 60 + r() * 150, y = 640 - h; c.fillStyle = '#4a3a80'; c.fillRect(x, y, w, h + 400); c.fillStyle = '#e9e6ff'; c.fillRect(x - 3, y - 5, w + 6, 8); ventanas(c, x, y, w, h, r); x += w + r() * 12 } giralda(c, -330, 620, 1.25, '#5a3f88', '#ffd67a'); giralda(c, 1480, 620, 1, '#5a3f88', '#ffd67a') }, r),
      capa(0.42, (c) => { silueta(c, 640, 46, '#9db6e6', r, 40); for (let i = 0; i < 62; i++) { const x = (r() - 0.5) * AN, k = 0.9 + r() * 1.3; en(c, x, 660 + r() * 120 + 14 * sin(x / 127), 0, 1, () => pino(c, k)) } const p = new Path2D(); p.rect(-AN / 2, -OY, AN, AL); c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(70,70,160,.5)'; c.fill(p); c.globalCompositeOperation = 'source-over' }, r)],
  },
  mesa: {
    cielo: ['#4a1020', '#7a1a30', '#a52a3c', '#c94a44', '#e8834e'], agua: ['#8a4a26', '#5f2c14', '#3a180a'], brillo: '#ffd9a8',
    capas: (r) => [
      capa(0.1, (c) => {
        c.fillStyle = 'rgba(255,214,140,.07)'; for (let x = -AN / 2; x < AN / 2; x += 90) c.fillRect(x, -OY, 42, AL); for (let x = -AN / 2 + 66; x < AN / 2; x += 180) for (let y = -OY + 40; y < 560; y += 150) en(c, x, y + ((x / 180) % 2 ? 75 : 0), 0, 1.1, () => { c.globalAlpha = 0.2; tr(c, estrella(8, 17, 6), '#ffd98a', null) })
        for (const x0 of [-1250, 30, 1300]) { c.save(); c.translate(x0, 0); luz(c, 0, 130, 420, '#9fc4ff', 0.22); caja(c, -170, -130, 340, 430, 10, '#6b3a1c', INK, 6); caja(c, -150, -110, 300, 390, 4, grad(c, -110, 280, '#141a4a', '#4a4aa0'), INK, 4); for (let i = 0; i < 40; i++) el(c, -145 + r() * 290, -105 + r() * 380, 1.500 + r() * 4, 1.500 + r() * 4, '#fff', null); el(c, 80, -40, 30, 30, '#fff3c8', null); c.fillStyle = '#6b3a1c'; c.fillRect(-7, -110, 14, 390); c.fillRect(-150, 70, 300, 14); tr(c, 'M-170 300H170V318H-170z', '#8a5028', INK, 4); tr(c, 'M-150 280Q-90 240 -40 272Q30 240 80 270Q120 250 150 280z', '#fff', null); for (const s of [-1, 1]) { c.save(); c.scale(s, 1); tr(c, 'M-230 -160H-60Q-80 40 -190 190Q-170 260 -180 340H-240z', '#2f7d4a', INK, 5); tr(c, 'M-205 -150Q-200 60 -222 330M-160 -150Q-160 20 -205 180M-110 -150Q-120 -10 -170 110', null, 'rgba(0,30,10,.35)', 6); tr(c, 'M-196 182L-236 196', null, '#ffc93a', 10); c.restore() } caja(c, -250, -180, 500, 22, 11, '#ffc93a', INK, 4); c.restore() }
        for (const [x, t] of [[-620, 0], [660, 1], [-1880, 1], [1900, 0]]) { c.save(); c.translate(x, 30); caja(c, -95, -110, 190, 220, 6, '#ffc93a', INK, 5); caja(c, -76, -91, 152, 182, 3, t ? '#9fd6e8' : '#ffe0c2', INK, 3); en(c, 0, 22, 0, t ? 3.300 : 3.500, t ? COSA.pavo : (q) => { el(q, 0, 0, 13, 17, '#ffc93a', INK, 1.300); tr(q, 'M-9 -9L9 9M-12 0L4 15M9 -9L-9 9M12 0L-4 15', null, '#c07a10', 1.200); for (const a of [-0.8, -0.4, 0, 0.4, 0.8]) en(q, 0, -15, a, 1, () => tr(q, 'M-3.500 0Q0 -22 3.500 0z', '#37a24d', INK, 1.200)) }); c.restore() }
      }, r),
      capa(0.28, (c) => { // un árbol a cada lado y las luces
        for (const x0 of [-720, 820, -2000, 2050]) en(c, x0, 690, 0, 6.2, () => { pino(c, 1, false); const q = ['#ff5d7a', '#ffd23f', '#58c9ff', '#ff8a2b', '#d38bff']; for (let i = 0; i < 26; i++) { const t = r(), y = -14 - t * 74, w = 32 * (1 - t) * 0.85, x = (r() - 0.5) * 2 * w; luz(c, x, y, 7, q[i % 5], 0.75); el(c, x, y, 1.900, 1.900, q[i % 5], null) } tr(c, 'M0 -110L3 -102L11 -101.500L5 -96.500L7 -89L0 -93L-7 -89L-5 -96.500L-11 -101.500L-3 -102z', '#ffe27a', INK, 1.200); luz(c, 0, -99, 24, '#ffe27a', 0.7) })
        c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(110,20,45,.42)'; c.fillRect(-AN / 2, -OY, AN, AL); c.globalCompositeOperation = 'source-over'
        for (let x = -AN / 2; x < AN / 2; x += 420) { const p = new Path2D(`M${x} -330Q${x + 210} -130 ${x + 420} -330`); tr(c, p, null, '#1d5a38', 20); tr(c, p, null, '#2f8a52', 10); for (let i = 0; i <= 8; i++) { const t = i / 8, xx = x + 420 * t, yy = -330 + 200 * 2 * t * (1 - t); luz(c, xx, yy + 12, 32, ['#ffd23f', '#ff5d7a', '#58c9ff'][i % 3], 0.8); el(c, xx, yy + 12, 8, 9, ['#ffd23f', '#ff5d7a', '#58c9ff'][i % 3], INK, 2) } }
      }, r),
      capa(0.5, (c) => { // lo que hay en la mesa
        c.fillStyle = grad(c, 660, 1000, '#f6e6d8', '#c99a8a'); c.fillRect(-AN / 2, 690, AN, 400); c.fillStyle = 'rgba(190,40,60,.3)'; for (let x = -AN / 2; x < AN / 2; x += 90) c.fillRect(x, 690, 38, 400); c.fillRect(-AN / 2, 720, AN, 20); tr(c, `M${-AN / 2} 690H${AN / 2}`, null, '#fff', 7)
        for (let x = -AN / 2 + 90, i = 0; x < AN / 2; x += 250 + r() * 130, i++) en(c, x, 712 + r() * 20, 0, 1, [() => { c.scale(2.3, 2.3); vela(c, 84, '#e0303f') }, () => { c.scale(2.4, 2.4); copa(c) }, () => { // jamón en su tabla
          c.scale(1.9, 1.9); caja(c, -90, -12, 180, 14, 4, '#8a5028', INK, 3); tr(c, 'M-62 -10V-46M58 -10V-74', null, INK, 9); tr(c, 'M-62 -10V-46M58 -10V-74', null, '#a9713a', 5); tr(c, 'M-84 -40Q-88 -86 -34 -88Q16 -86 62 -76L96 -84Q104 -78 96 -70L64 -64Q20 -34 -30 -28Q-76 -24 -84 -40z', '#a8442c', INK, 3.200); tr(c, 'M-76 -48Q-74 -78 -36 -80Q-4 -78 14 -66Q-10 -44 -40 -38Q-70 -34 -76 -48z', '#e0705a', null); tr(c, 'M-62 -52Q-44 -70 -14 -66M-52 -44Q-34 -54 -10 -54', null, '#ffd0b8', 3); tr(c, 'M92 -84Q104 -86 104 -76Q104 -68 94 -70z', '#2b2430', INK, 2)
        }, () => { c.scale(2.2, 2.2); tr(c, 'M-60 -34Q-50 2 0 2Q50 2 60 -34z', '#3f7fd0', INK, 3); for (const [x2, y2] of [[-34, -40], [-10, -44], [16, -43], [38, -38], [-22, -60], [4, -64], [25, -58]]) en(c, x2, y2, 0, 1.15, COSA.mandarina); tr(c, 'M-60 -34Q0 -22 60 -34', null, '#fff', 4) }, () => { c.scale(1.7, 1.7); caja(c, -24, -118, 48, 122, 14, '#1f6b3c', INK, 3.400); tr(c, 'M-24 -106Q-22 -140 -10 -152H10Q22 -140 24 -106z', '#1f6b3c', INK, 3.400); caja(c, -12, -186, 24, 42, 5, '#ffc93a', INK, 3); caja(c, -24, -84, 48, 48, 2, '#fff3da', INK, 2.400); letras(c, 'CAVA', 0, -66, 15, '#a01526'); en(c, 0, -48, 0, 0.5, COSA.mandarina); tr(c, 'M-15 -104V-4', null, 'rgba(255,255,255,.35)', 5) }][i % 5])
        c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(140,40,55,.44)'; c.fillRect(-AN / 2, -OY, AN, AL); c.globalCompositeOperation = 'source-over'
      }, r)],
  },
  playa: {
    cielo: ['#2a5aa8', '#6a9ad0', '#ffb98a', '#ff8f6a', '#ffd98a'], agua: ['#5fdbd6', '#1f9ccb', '#0e5f9a'], brillo: '#ffffff',
    capas: (r) => [
      capa(0.08, (c) => {
        luz(c, 340, 400, 560, '#fff0b0', 0.85); el(c, 340, 400, 84, 84, '#fff6cc', null)
        for (let i = 0; i < 26; i++) { const x = (r() - 0.5) * AN, y = -200 + r() * 480, k = 0.8 + r() * 1.6; for (const [a, b, q] of [[0, 0, 56], [46, 8, 40], [-46, 10, 38], [20, -16, 36], [-20, -10, 34]]) el(c, x + a * k, y + b * k, q * k, q * k * 0.42, y < 80 ? 'rgba(255,255,255,.55)' : 'rgba(255,232,214,.62)', null) }
        c.fillStyle = grad(c, 470, 800, '#ffb36a', '#5fb0c8', '#2a86b8'); c.fillRect(-AN / 2, 470, AN, 700); c.fillStyle = 'rgba(255,246,200,.75)'; for (let y = 476; y < 720; y += 11) { const w = 40 + (y - 470) * 0.9 * r() + 26; c.fillRect(340 - w, y, w * 2, 3.500) }
        for (const [x, k] of [[-420, 1], [940, 0.8], [-1300, 0.9]]) en(c, x, 520, 0, k, () => { tr(c, 'M-44 0H44L32 20H-32z', '#8a3b3b', INK, 3); tr(c, 'M0 0V-92', null, INK, 4); tr(c, 'M4 -90Q48 -50 42 -8H4z', '#fff', INK, 3); tr(c, 'M-4 -76Q-34 -40 -32 -8H-4z', '#ffd9c8', INK, 3) })
      }, r),
      capa(0.24, (c) => { // los bloques del paseo
        silueta(c, 640, 20, '#d9a870', r, 60); for (let x = -AN / 2; x < AN / 2;) { const w = 90 + r() * 90, h = 90 + r() * 150, y = 650 - h; if (r() < 0.55) { c.fillStyle = ['#e8c9b4', '#f0dcc4', '#d9b4a8'][floor(r() * 3)]; c.fillRect(x, y, w, h); c.fillStyle = 'rgba(90,50,80,.28)'; c.fillRect(x + w * 0.66, y, w * 0.34, h); for (let b = y + 14; b < 636; b += 27) { c.fillStyle = 'rgba(90,60,90,.55)'; c.fillRect(x + 7, b, w - 14, 11); c.fillStyle = '#fff'; c.fillRect(x + 4, b + 11, w - 8, 3.500) } } x += w + 20 + r() * 90 }
        for (let i = 0; i < 22; i++) en(c, (r() - 0.5) * AN, 668 + r() * 16, 0, 0.9 + r() * 0.4, () => palmera(c)); c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(255,170,110,.25)'; c.fillRect(-AN / 2, -OY, AN, AL); c.globalCompositeOperation = 'source-over'
      }, r),
      capa(0.46, (c) => {
        silueta(c, 712, 26, '#efc07c', r, 40); for (let x = -AN / 2 + 120, i = 0; x < AN / 2; x += 200 + r() * 190, i++) en(c, x, 722 + 20 * sin(x / 127), 0, 1.15, [() => sombrilla(c, '#ff5d5d'), () => tumbona(c), () => sombrilla(c, '#3f9bff'), () => palmera(c), () => { // chiringuito
          caja(c, -80, -62, 160, 66, 3, '#c98a4b', INK, 3.200); caja(c, -66, -52, 132, 26, 2, '#ffe9a8', INK, 2.400); for (const x2 of [-44, -14, 16, 46]) en(c, x2, -36, 0, 0.55, COSA.cava); tr(c, 'M-98 -58L-72 -104H72L98 -58Q82 -48 66 -58Q50 -48 34 -58Q17 -48 0 -58Q-17 -48 -34 -58Q-50 -48 -66 -58Q-82 -48 -98 -58z', '#e0b060', INK, 3.200); caja(c, -58, -96, 116, 24, 5, '#d3283f', INK, 2.400); letras(c, 'Chiringuito', 0, -83.500, 17, '#fff')
        }, () => sombrilla(c, '#ffc93a', '#37a24d')][i % 6]); c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(255,190,130,.34)'; c.fillRect(-AN / 2, -OY, AN, AL); c.globalCompositeOperation = 'source-over'
      }, r)],
  },
}
export const colores = (k) => FONDO[k]
const hechas = {}
export const capas = (k) => (hechas[k] ||= FONDO[k].capas(azar(k.length * 991 + 5)))
export const suelta = () => { for (const k in hechas) { for (const q of hechas[k]) q.l.width = 1; delete hechas[k] } }
