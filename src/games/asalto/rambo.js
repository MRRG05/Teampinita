// El momento Rambo: Mario coge la ametralladora y, antes de seguir, se ata la cinta de un regalo, se cuelga la canana de uvas y se pinta la cara con chocolate.
// Las láminas se dibujan una sola vez, al cargar; durante la escena solo se mueven.
import { ell, circ, poly, rr } from '../cuartelArt'
import { azar, clamp, lerp } from './piezas'

const TAU = Math.PI * 2, F = 'Lilita, system-ui', TINTA = '#2a1018', PIEL = '#f6cfac', PIEL2 = '#dd9f78', ROJO = '#e0283f', ROJO2 = '#a0122c', CHOCO = '#4a2210'
const sale = (q) => (q <= 0 ? 0 : q >= 1 ? 1 : 1 - (1 - q) ** 4), golpe = (q) => (q <= 0 ? 0 : q >= 1 ? 1 : 1 + 2.2 * (q - 1) ** 3 + 1.2 * (q - 1) ** 2)
const forma = (g, d, c, w = 5, o = TINTA) => { const p = new Path2D(d); if (c) { g.fillStyle = c; g.fill(p) } if (w) { g.lineJoin = g.lineCap = 'round'; g.lineWidth = w; g.strokeStyle = o; g.stroke(p) } return p }
const trazo = (g, d, c, w) => forma(g, d, null, w, c)
const dentro = (g, p, f) => { g.save(); g.clip(p); f(); g.restore() }
const miembro = (g, d, w, c = PIEL, b = 10) => { trazo(g, d, TINTA, w + b); trazo(g, d, c, w) }

// ---------- la cara, en una caja de 100 x 100 con el centro en (50, 50) ----------
const RAYAS = [['M26.5 57.6 L38.6 61.6', 'M27.6 63.4 L38 66.6'], ['M73.5 57.6 L61.4 61.6', 'M72.4 63.4 L62 66.6']]
function rayas(g, lado, q = 1) { for (const [i, d] of RAYAS[lado].entries()) { const a = clamp(q * 2 - i, 0, 1); if (!a) continue; const [x0, y0, x1, y1] = d.match(/[\d.]+/g).map(Number); trazo(g, `M${x0} ${y0} L${lerp(x0, x1, a)} ${lerp(y0, y1, a)}`, CHOCO, 3.5); if (a > 0.3) trazo(g, `M${x0 + (lado ? -1 : 1)} ${y0 - 0.5} L${lerp(x0, x1, a * 0.7)} ${lerp(y0, y1, a * 0.7) - 0.7}`, '#8a4a26', 0.9) } }
function cinta(g) { const p = forma(g, 'M20.4 34.4 Q50 24.4 79.6 34.4 L80.2 43 Q50 33.4 19.8 43Z', ROJO, 1.7); dentro(g, p, () => { trazo(g, 'M19 43.4 Q50 34 81 43.4', ROJO2, 4); trazo(g, 'M22 36.6 Q50 27 78 36.6', '#ff7a86', 1.5); trazo(g, 'M60 27 L58.6 38 M41 27 L42 38', 'rgba(110,8,28,.4)', 0.9) }) }
function cabeza(g, x, y, s, { pinta = 1, atada = true, churro = true } = {}) {
  g.save(); g.translate(x, y); g.scale(s, s); g.translate(-50, -50)
  for (const d of [-1, 1]) { const ex = 50 + d * 29.6; forma(g, `M${ex} 45 q${d * 7} -1 ${d * 6} 7.4 q${-d * 1} 7.6 ${-d * 7} 7.2Z`, PIEL2, 1.9); trazo(g, `M${ex + d * 1.6} 48.6 q${d * 3} 0 ${d * 2} 5`, '#a8653f', 1.2) }
  const c = forma(g, 'M21.4 45 Q21 21.4 50 21 Q79 21.4 78.6 45 Q79 60.4 71.6 69.4 Q62.6 80.4 50 80.4 Q37.4 80.4 28.4 69.4 Q21 60.4 21.4 45Z', PIEL, 2.1)
  dentro(g, c, () => { forma(g, 'M80 40 L80 84 L46 84 Q70 78 72.4 58 Q73 48 70 40Z', 'rgba(214,142,104,.5)', 0); ell(g, 33, 72, 6, 3.4, 'rgba(255,255,255,.18)', -0.5); forma(g, 'M20 44 Q21 19 50 18.4 Q79 19 80 44 Q70 34 50 34 Q30 34 20 44Z', '#4a3220', 0); for (let i = 0; i < 46; i++) { const a = azar(i) * TAU, r = 6 + azar(i + 40) * 23; ell(g, 50 + Math.cos(a) * r, 27 + Math.sin(a) * r * 0.32, 0.45, 1, i % 2 ? '#6b4a30' : '#33200f', a) } }) // pelo al dos
  for (const d of [-1, 1]) { // ojos de pocas bromas
    const p = new Path2D(`M${50 + d * 4.6} 54.4 Q${50 + d * 11} 47.6 ${50 + d * 18.6} 50.2 Q${50 + d * 18} 59.8 ${50 + d * 10.8} 59.4 Q${50 + d * 5.4} 58.8 ${50 + d * 4.6} 54.4Z`); g.fillStyle = '#fff'; g.fill(p); dentro(g, p, () => { circ(g, 50 + d * 10.4, 54, 3.9, '#3a2014'); circ(g, 50 + d * 10.4, 54, 2, '#140a08'); circ(g, 50 + d * 10.4 + 1.5, 52.6, 1.3, '#fff'); forma(g, `M${50 + d * 3} 53 L${50 + d * 20} 47.6 L${50 + d * 20} 50.8 L${50 + d * 4} 56Z`, 'rgba(42,16,24,.28)', 0) }); g.lineWidth = 1.5; g.strokeStyle = TINTA; g.stroke(p)
    forma(g, `M${50 + d * 3.4} 52.2 L${50 + d * 5} 47.6 Q${50 + d * 13} 41.6 ${50 + d * 21} 44.2 L${50 + d * 20.4} 46.6 Q${50 + d * 12} 45.8 ${50 + d * 3.4} 52.2Z`, '#3a2414', 1)
  }
  trazo(g, 'M47.6 45.4 L48.6 49.4 M52.6 45.4 L51.6 49.4', '#a8653f', 1.2); trazo(g, 'M46.6 62 Q50 65.2 53.6 61.8', '#a8653f', 1.7) // ceño y nariz
  if (pinta) { rayas(g, 0, pinta); rayas(g, 1, pinta) }
  const b = forma(g, 'M40.6 70.4 Q50 66.6 60.6 69 Q61.6 72.4 59 74.4 Q50 77.4 42.4 75 Q39.6 73 40.6 70.4Z', '#fff', 1.7); dentro(g, b, () => { trazo(g, 'M39 72.6 Q50 70.4 62 72', TINTA, 0.9); for (const v of [44.4, 48, 51.6, 55.2]) trazo(g, `M${v} 66 V78`, TINTA, 0.8) }) // dientes apretados
  if (churro) { g.save(); g.translate(58.6, 71.4); g.rotate(0.42); forma(g, 'M-2 -3.1 H20 Q23 -3.1 23 0 Q23 3.1 20 3.1 H-2Z', '#e8a94e', 1.7); for (let i = 0; i < 5; i++) trazo(g, `M${i * 4.2 + 1.6} -2.6 l1.8 5.2`, '#b9762a', 1); for (let i = 0; i < 12; i++) circ(g, azar(i) * 20, (azar(i + 9) - 0.5) * 4.6, 0.5, '#fff'); g.restore(); trazo(g, 'M58.4 69.2 Q60.4 71.6 59.2 74', TINTA, 1.5) } // un churro por puro
  if (atada) cinta(g)
  g.restore()
}
function lazo(g, x, y, s, t) { // las puntas de la cinta, al viento: van detrás de la cabeza y se mueven
  g.save(); g.translate(x, y); g.scale(s, s); for (const [l, a0, w, f, c] of [[62, -0.62, 7.5, 0, ROJO2], [70, -0.2, 8, 1.3, ROJO]]) { const A = [], B = []; for (let i = 0; i <= 12; i++) { const q = i / 12, o = Math.sin(t * 9 - q * 5 + f) * q * 7, u = q * l, px = Math.cos(a0) * u - Math.sin(a0) * o, py = Math.sin(a0) * u + Math.cos(a0) * o + q * q * 10, e = (w * (0.7 + q * 0.6)) / 2; A.push([px, py - e]); B.unshift([px + (i === 12 ? 3.5 : 0), py + e]) } const p = [...A, ...B]; g.beginPath(); p.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); g.closePath(); g.fillStyle = c; g.fill(); g.lineJoin = 'round'; g.lineWidth = 2; g.strokeStyle = TINTA; g.stroke() }
  g.restore()
}

// ---------- la canana de uvas ----------
function canana(g, x0, y0, x1, y1, an, n) { // correa con racimos en lugar de balas
  const l = Math.hypot(x1 - x0, y1 - y0); g.save(); g.translate(x0, y0); g.rotate(Math.atan2(y1 - y0, x1 - x0)); const h = an / 2; g.fillStyle = TINTA; g.fillRect(-5, -h - 5, l + 10, an + 10); g.fillStyle = '#8a5228'; g.fillRect(0, -h, l, an); g.fillStyle = '#6a3a18'; g.fillRect(0, h * 0.5, l, h * 0.5); g.fillStyle = '#b87840'; g.fillRect(0, -h, l, an * 0.12); g.setLineDash([an * 0.16, an * 0.12]); g.lineWidth = an * 0.05; g.strokeStyle = '#e8c08c'; for (const d of [-0.36, 0.36]) { g.beginPath(); g.moveTo(0, d * an); g.lineTo(l, d * an); g.stroke() } g.setLineDash([])
  for (let i = 0; i < n; i++) { const x = ((i + 0.5) / n) * l, r = Math.min(an * 0.27, (l / n) * 0.36); for (const [a, b] of [[0, -1.55], [0, 0.02], [0, 1.55]]) { circ(g, x + a, b * r, r + an * 0.045, TINTA); circ(g, x + a, b * r, r, '#8cc63e'); ell(g, x + a + r * 0.12, b * r + r * 0.24, r * 0.72, r * 0.62, '#a8dc5c'); ell(g, x + a - r * 0.34, b * r - r * 0.36, r * 0.26, r * 0.18, 'rgba(255,255,255,.9)', -0.6) } rr(g, x - r * 0.62, -r * 0.62 + r * 0.02, r * 1.24, r * 0.5, 2); g.fillStyle = TINTA; g.fill(); rr(g, x - r * 0.52, -r * 0.54, r * 1.04, r * 0.34, 1.5); g.fillStyle = '#ffd23f'; g.fill() }
  g.restore()
}
function puno(g, x, y, s, gi = 0, d = 1) { // un puño cerrado; d: hacia qué lado queda el pulgar
  g.save(); g.translate(x, y); g.rotate(gi); g.scale(s * d, s); forma(g, 'M-30 -22 Q-34 -40 -14 -40 L14 -38 Q34 -38 34 -16 L34 14 Q34 34 12 34 L-16 34 Q-34 32 -33 10Z', PIEL, 6); forma(g, 'M34 -10 L34 14 Q34 34 12 34 L-16 34 Q14 28 34 -10Z', 'rgba(214,142,104,.55)', 0); for (const v of [-18, 0, 17]) trazo(g, `M-31 ${v} Q-10 ${v - 4} 2 ${v}`, TINTA, 4); forma(g, 'M-6 -36 Q22 -46 30 -26 Q34 -8 12 -6 Q-2 -8 -4 -22Z', PIEL, 5); trazo(g, 'M4 -30 Q14 -34 20 -28', '#fff', 3); g.restore()
}

// ---------- Mario, de medio cuerpo, con la ametralladora cruzada delante (640 x 780) ----------
const BOCA = [128, 196] // la punta del cañón, para el fogonazo
function heroe(g) {
  miembro(g, 'M494 426 Q580 480 562 566 Q540 636 410 622', 80); trazo(g, 'M536 466 Q572 510 556 566', PIEL2, 16); trazo(g, 'M468 470 Q506 500 558 474', '#b87850', 6); trazo(g, 'M486 574 Q512 560 528 584', '#b87850', 6); trazo(g, 'M500 520 q10 14 2 26', '#d59a72', 5) // el brazo de atrás
  forma(g, 'M272 270 L368 270 L396 350 L244 350Z', PIEL2, 6)
  forma(g, 'M120 452 Q112 352 262 322 Q320 344 378 322 Q528 352 520 452 L474 500 L166 500Z', PIEL, 7)
  forma(g, 'M176 660 H464 L486 800 H154Z', '#6d5a34', 7)
  const t = forma(g, 'M210 341 Q236 330 264 324 Q276 388 320 392 Q364 388 376 324 Q404 330 430 341 Q414 426 452 480 L464 672 L176 672 L188 480 Q226 426 210 341Z', '#64883f', 7)
  dentro(g, t, () => { forma(g, 'M360 380 Q420 420 452 480 L470 690 L330 690 Q400 520 360 380Z', '#476329', 0); for (const [x, y, a, b, c] of [[232, 470, 34, 20, '#476329'], [280, 560, 42, 22, '#7ea052'], [220, 610, 40, 20, '#3b5222'], [396, 600, 44, 24, '#3b5222'], [300, 430, 26, 14, '#7ea052'], [420, 520, 24, 14, '#7ea052']]) ell(g, x, y, a, b, c, 0.3); trazo(g, 'M264 324 Q276 388 320 392 Q364 388 376 324', '#38501f', 12); trazo(g, 'M214 470 Q262 500 316 476 Q372 500 424 470', 'rgba(30,44,14,.55)', 6); trazo(g, 'M317 480 V640', 'rgba(30,44,14,.4)', 5) })
  rr(g, 170, 652, 300, 40, 8); g.fillStyle = '#4a2a14'; g.fill(); g.lineWidth = 7; g.strokeStyle = TINTA; g.stroke(); rr(g, 288, 644, 64, 56, 8); g.fillStyle = '#ffcf3a'; g.fill(); g.stroke()
  trazo(g, 'M200 372 Q178 392 180 424 M440 372 Q462 392 460 424', PIEL2, 7); trazo(g, 'M282 336 Q318 356 356 336', '#c98a62', 5) // hombros y clavícula
  canana(g, 418, 324, 168, 650, 60, 9)
  trazo(g, 'M286 300 Q318 372 330 380 Q344 366 358 300', '#c8d0e6', 5); circ(g, 330, 388, 17, TINTA); circ(g, 330, 388, 13, '#ff9a2c'); ell(g, 326, 383, 4, 3, '#ffe0a8'); ell(g, 336, 373, 7, 3.4, '#3f8a3a', -0.4) // chapa con su mandarina
  cabeza(g, 320, 186, 3.86)
  { g.save(); g.translate(436, 142); forma(g, 'M-2 0 Q26 -36 40 -16 Q44 6 -2 6Z', ROJO, 6); forma(g, 'M-2 4 Q30 14 32 34 Q14 44 -6 10Z', ROJO2, 6); circ(g, -4, 3, 15, TINTA); circ(g, -4, 3, 11, ROJO); g.translate(8, 14); g.rotate(0.5); forma(g, 'M0 0 L12 -11 H66 V13 H12Z', '#fff3d6', 4.5); circ(g, 12, 1, 3, TINTA); g.font = `900 13px ${F}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#b3172e'; g.fillText('PAULA', 40, 2); g.restore() } // el nudo, con la etiqueta del regalo

  // la ametralladora: aquí mira hacia la izquierda y luego se cruza en diagonal
  g.save(); g.translate(345, 500); g.rotate(0.95)
  const cano = (y, h, c, c2) => { g.fillStyle = TINTA; g.fillRect(-352, y - h / 2 - 4, 270, h + 8); g.fillStyle = c; g.fillRect(-348, y - h / 2, 266, h); g.fillStyle = c2; g.fillRect(-348, y - h / 2, 266, h * 0.36) }; for (const [y, h, c, c2] of [[-30, 13, '#7c86a6', '#a8b2d0'], [30, 13, '#4a5272', '#6b7596'], [-15, 16, '#a2acc8', '#d6def2'], [16, 16, '#6b7596', '#98a2c0'], [0, 19, '#b8c2de', '#eef2ff']]) cano(y, h, c, c2)
  for (const x of [-330, -200]) { rr(g, x, -46, 26, 92, 8); g.fillStyle = '#3a3448'; g.fill(); g.lineWidth = 5; g.strokeStyle = TINTA; g.stroke(); g.fillStyle = '#6a6284'; g.fillRect(x + 5, -40, 6, 78) }
  forma(g, 'M78 -46 H142 Q158 -46 158 -28 V34 Q158 48 142 48 H78Z', '#3a3448', 7); forma(g, 'M84 -40 H142 Q150 -40 150 -30 V-22 H84Z', '#5b5474', 0); for (const y of [2, 16, 30]) trazo(g, `M96 ${y} H142`, '#1c1626', 5)
  { const b = forma(g, 'M-34 -60 V-132 Q-34 -150 -16 -150 H52 Q70 -150 70 -132 V-60Z', 'rgba(226,246,205,.95)', 6); dentro(g, b, () => { for (let i = 0; i < 22; i++) { const x = -30 + azar(i) * 96, y = -62 - azar(i + 30) * 74; circ(g, x, y, 15.5, TINTA); circ(g, x, y, 12.5, i % 3 ? '#8cc63e' : '#a8dc5c'); ell(g, x - 4, y - 4, 3.6, 2.6, 'rgba(255,255,255,.9)', -0.6) } forma(g, 'M-28 -60 V-140 H-16 V-60Z', 'rgba(255,255,255,.5)', 0) }); g.lineWidth = 6; g.strokeStyle = TINTA; g.stroke(b); rr(g, -40, -166, 116, 24, 8); g.fillStyle = '#ffcf3a'; g.fill(); g.stroke(); g.fillStyle = '#fff0b0'; g.fillRect(-32, -161, 100, 5) } // el bote de uvas
  const cu = forma(g, 'M-92 -52 H78 V54 H-92 Q-106 0 -92 -52Z', '#7d4fa0', 7); dentro(g, cu, () => { g.fillStyle = '#5b3578'; g.fillRect(-110, 14, 200, 60); g.fillStyle = '#a57ac6'; g.fillRect(-110, -44, 200, 13) }); for (const x of [-100, 58]) { rr(g, x, -62, 26, 126, 7); g.fillStyle = '#ffcf3a'; g.fill(); g.lineWidth = 6; g.strokeStyle = TINTA; g.stroke(); g.fillStyle = '#fff0b0'; g.fillRect(x + 5, -54, 6, 106); g.fillStyle = '#c98a10'; g.fillRect(x + 17, -54, 6, 106) }
  g.font = `900 27px ${F}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 6; g.strokeStyle = '#3a1a52'; g.strokeText('NOCHEVIEJA', -8, 4, 134); g.fillStyle = '#ffe066'; g.fillText('NOCHEVIEJA', -8, 4, 134)
  { g.save(); g.translate(-252, 0); g.rotate(-0.95); forma(g, 'M-6 4 L-40 58 L-22 54 L-14 70 L4 8Z', ROJO2, 5); forma(g, 'M4 4 L14 72 L24 56 L42 62 L12 4Z', ROJO2, 5); forma(g, 'M0 0 Q-46 -48 -60 -14 Q-58 16 0 6Z', ROJO, 6); forma(g, 'M0 0 Q42 -52 58 -18 Q60 14 0 6Z', ROJO, 6); trazo(g, 'M-46 -14 Q-30 -26 -14 -8 M44 -18 Q30 -28 14 -10', '#ff8a96', 5); circ(g, 0, 2, 17, TINTA); circ(g, 0, 2, 12.5, '#ff5468'); g.restore() } // sigue siendo un regalo
  g.restore()
  // el brazo de delante, que sujeta el cañón por debajo
  miembro(g, 'M148 426 Q58 486 70 566 Q92 612 190 470', 80); trazo(g, 'M106 462 Q76 502 80 548', '#fff0dc', 9); trazo(g, 'M96 584 Q126 574 176 502', PIEL2, 13); trazo(g, 'M160 394 Q196 422 184 464', PIEL2, 7); trazo(g, 'M84 482 Q124 512 170 470', '#b87850', 6); trazo(g, 'M146 556 Q126 540 108 556', '#b87850', 6)
  trazo(g, 'M138 478 L198 520', TINTA, 32); trazo(g, 'M138 478 L198 520', ROJO, 20); trazo(g, 'M142 476 L196 513', '#ff7a86', 4) // cinta en la muñeca
  puno(g, 212, 428, 1.12, 0.62, -1); puno(g, 398, 620, 1.12, -0.35, 1)
}

export function creaRambo(K, k) {
  const { ctx, W, H } = K, top = K.top, A = H - top, ancho = W > A * 1.15, q = Math.min(2, K.dpr || 1), lam = (w, h, f) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * q)); c.height = Math.max(1, Math.round(h * q)); const g = c.getContext('2d'); g.scale(q, q); f(g, w, h); return { c, w, h } }
  const txt = (s, x, y, z, c, o = TINTA, lw = 8) => { ctx.font = `900 ${z}px ${F}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; if (lw) { ctx.lineWidth = lw; ctx.strokeStyle = o; ctx.strokeText(s, x, y) } ctx.fillStyle = c; ctx.fillText(s, x, y) }, cabe = (s, z, w) => { ctx.font = `900 ${z}px ${F}`; const m = ctx.measureText(s).width; return m > w ? (z * w) / m : z }
  // ---------- las tres viñetas: de lado a lado en vertical, en columnas si la pantalla es ancha ----------
  const n = 3, G = 7 * k, T = [0.12, 0.62, 1.12], CART = 1.78, FIN = 4.15, inc = (ancho ? 26 : 20) * k, V = [0, 1, 2].map((i) => { // cada una, con el borde inclinado
    if (ancho) { const w = W / n, a = i * w, b = a + w, s = inc; return { x: a - s, y: top, w: w + s * 2, h: A, p: [[i ? a + s + G / 2 : 0, top], [i < 2 ? b + s - G / 2 : W, top], [i < 2 ? b - s - G / 2 : W, H], [i ? a - s + G / 2 : 0, H]], cx: (a + b) / 2, cy: top + A / 2 } }
    const h = A / n, a = top + i * h, b = a + h, s = inc * (i % 2 ? -1 : 1); return { x: 0, y: a - inc, w: W, h: h + inc * 2, p: [[0, i ? a - s + G / 2 : top], [W, i ? a + s + G / 2 : top], [W, i < 2 ? b - s - G / 2 : H], [0, i < 2 ? b + s - G / 2 : H]], cx: W / 2, cy: (a + b) / 2 }
  })
  let L = null
  function prepara() { // dibuja las láminas
    if (L) return; const fondo = (c1, c2, ray) => (g, w, h) => { const o = g.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, Math.hypot(w, h) * 0.55); o.addColorStop(0, c1); o.addColorStop(1, c2); g.fillStyle = o; g.fillRect(0, 0, w, h); g.fillStyle = ray; const R = Math.hypot(w, h); for (let i = 0; i < 34; i++) { const a = (i / 34) * TAU + azar(i) * 0.12, d = R * (0.3 + azar(i + 7) * 0.16), e = 0.012 + azar(i + 3) * 0.03; g.beginPath(); g.moveTo(w / 2 + Math.cos(a) * d, h / 2 + Math.sin(a) * d); g.lineTo(w / 2 + Math.cos(a - e) * R, h / 2 + Math.sin(a - e) * R); g.lineTo(w / 2 + Math.cos(a + e) * R, h / 2 + Math.sin(a + e) * R); g.fill() } } // rayas de velocidad
    const w0 = V[0].w, h0 = V[0].h, e = Math.min(w0 / (ancho ? 104 : 78), h0 / (ancho ? 78 : 44)) // tamaño de la cara en las viñetas
    const D = Math.min(A * (ancho ? 1.4 : 0.98), W * (ancho ? 0.62 : 1.12)), sol = lam(W / 2, H / 2, (g, w, h) => { const cx = ancho ? w * 0.34 : w * 0.5, cy = h * 0.55, o = g.createRadialGradient(cx, cy, 6, cx, cy, Math.hypot(w, h) * 0.62); o.addColorStop(0, '#fff2a8'); o.addColorStop(0.2, '#ffc23c'); o.addColorStop(0.5, '#ff6a2c'); o.addColorStop(0.78, '#b81e3a'); o.addColorStop(1, '#4a0f38'); g.fillStyle = o; g.fillRect(0, 0, w, h) })
    const humo = lam(W, A * 0.5, (g, w, h) => { const cap = (c, y, r0, s) => { g.fillStyle = c; for (let i = 0; i <= 11; i++) { const r = r0 * (0.72 + azar(i + s) * 0.5); g.beginPath(); g.arc((i / 11) * w, y + azar(i * 3 + s) * h * 0.08, r, 0, TAU); g.fill() } g.fillRect(0, y, w, h) }, z = Math.min(h * 0.28, w * 0.075 + 12); for (let i = 0; i < 9; i++) { const x = (i + 0.3 + azar(i) * 0.4) * (w / 9), a = 24 + azar(i + 5) * 20, y = h * 0.5 + azar(i + 8) * 10; for (let j = 0; j < 3; j++) poly(g, [[x - a * (0.52 - j * 0.12), y - j * a * 0.5], [x, y - a * 0.95 - j * a * 0.5], [x + a * (0.52 - j * 0.12), y - j * a * 0.5]], 'rgba(74,14,46,.9)') } cap('#a82038', h * 0.52, z, 2); cap('#e0452c', h * 0.64, z, 21); cap('#ff8a2c', h * 0.76, z, 44); cap('#ffcf4a', h * 0.9, z, 60) })
    L = {
      cara: lam(w0, h0, (g, w, h) => { fondo('#ffb43c', '#c22a34', 'rgba(255,240,180,.5)')(g, w, h); cabeza(g, w / 2, h / 2 + e * (ancho ? 6 : 8), e, { pinta: 0, churro: false }) }), caraE: e, mano: lam(100, 100, (g) => puno(g, 50, 51, 1.05, 0, 1)),
      pecho: lam(w0, h0, (g, w, h) => { fondo('#8fd44a', '#2a5a2c', 'rgba(230,255,190,.45)')(g, w, h); const s = Math.max(w / 330, h / 260); g.save(); g.translate(w / 2, h / 2); g.scale(s, s); g.translate(-320, -462); forma(g, 'M90 470 Q96 352 262 322 Q320 344 378 322 Q544 352 550 470 L550 640 L90 640Z', PIEL, 7); const t = forma(g, 'M204 338 Q236 330 264 324 Q276 388 320 392 Q364 388 376 324 Q404 330 436 338 Q420 426 470 480 L480 700 L160 700 L170 480 Q220 426 204 338Z', '#64883f', 7); dentro(g, t, () => { trazo(g, 'M264 324 Q276 388 320 392 Q364 388 376 324', '#38501f', 12); for (const [x, y, a, b, c] of [[232, 470, 40, 22, '#476329'], [400, 450, 38, 20, '#476329'], [300, 560, 46, 24, '#3b5222'], [420, 570, 40, 20, '#7ea052']]) ell(g, x, y, a, b, c, 0.3) }); g.restore() }), correa: lam(w0 * 1.25, Math.min(h0, w0) * 0.5, (g, w, h) => canana(g, 6, h / 2, w - 6, h / 2, h * 0.72, ancho ? 6 : 8)),
      ojos: lam(w0, h0, (g, w, h) => { fondo('#ff7a5a', '#4a1038', 'rgba(255,200,170,.4)')(g, w, h); cabeza(g, w / 2, h / 2 - e * 1.55 * 8, e * 1.55, { pinta: 0, churro: false }) }), ojosE: e * 1.55,
      sol, humo, D, heroe: lam(D, (D * 780) / 640, (g) => { g.scale(D / 640, D / 640); heroe(g) }),
    }
  }

  let t0 = -99, on = false, sonido = 0
  const forma4 = (p) => { ctx.beginPath(); p.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath() }
  function vineta(i, a) { // entra de golpe por un lado y se queda
    const v = V[i], u = a - T[i]; if (u < 0) return; const d = (1 - sale(u / 0.2)) * (i % 2 ? 1 : -1), tb = u < 0.34 ? Math.sin(u * 90) * (1 - u / 0.34) * 5 * k : 0, z = 1 + sale(u / 1.6) * 0.07; ctx.save(); ctx.translate(ancho ? 0 : d * W * 1.05, (ancho ? d * A * 1.05 : 0) + tb); forma4(v.p); ctx.save(); ctx.clip(); const pega = (l, x, y, s = 1, g = 0, f = 1) => { ctx.save(); ctx.translate(x, y); ctx.rotate(g); ctx.scale(s * f, s); ctx.drawImage(l.c, -l.w / 2, -l.h / 2, l.w, l.h); ctx.restore() }, cx = v.x + v.w / 2, cy = v.y + v.h / 2
    if (i === 0) { pega(L.cara, cx, cy, z); const E = L.caraE * z, ti = sale((u - 0.1) / 0.16), s = E / 3.5, dx = (36 + ti * 7) * E, y = cy + (ancho ? 6 : 8) * E - 11.6 * E, y2 = y - (3 + ti * 2) * E; for (const d of [1, -1]) { for (const [c, w, o] of [[TINTA, 9.6, 0], [ROJO, 6.6, 0], ['#ff7a86', 1.4, -1.6]]) { ctx.lineCap = 'round'; ctx.lineWidth = w * E; ctx.strokeStyle = c; ctx.beginPath(); ctx.moveTo(cx + d * 28.6 * E, y + o * E); ctx.lineTo(cx + d * dx, y2 + o * E); ctx.stroke() } pega(L.mano, cx + d * dx, y2, s, d * 0.08, d) } } else if (i === 1) { pega(L.pecho, cx, cy, z); const q = golpe((u - 0.06) / 0.2); if (u > 0.06) pega(L.correa, cx + (1 - q) * v.w * 0.6, cy - (1 - q) * v.h * 0.6, 1, ancho ? -0.9 : -0.36) } else { pega(L.ojos, cx, cy, z); ctx.save(); ctx.translate(cx, cy); ctx.scale(z, z); ctx.translate(0, -L.ojosE * 8); ctx.scale(L.ojosE, L.ojosE); ctx.translate(-50, -50); rayas(ctx, 0, clamp((u - 0.12) / 0.16, 0, 1)); rayas(ctx, 1, clamp((u - 0.3) / 0.16, 0, 1)); ctx.restore() }
    ctx.restore(); ctx.lineWidth = G; ctx.strokeStyle = '#fff'; ctx.lineJoin = 'miter'; forma4(v.p); ctx.stroke(); ctx.lineWidth = 2.4 * k; ctx.strokeStyle = TINTA; ctx.stroke()
    const r = golpe((u - 0.1) / 0.18); if (r > 0) { const s = ['¡ZAS!', '¡CLAC!', '¡RAS!'][i], x = ancho ? v.cx + v.w * [0, 0.13, 0][i] : W * [0.83, 0.8, 0.5][i], y = ancho ? top + A * [0.13, 0.87, 0.9][i] : v.cy + v.h * [0.21, 0.2, 0.235][i]; ctx.save(); ctx.translate(x, y); ctx.rotate(i % 2 ? 0.14 : -0.14); ctx.scale(r, r); txt(s, 0, 0, 33 * k, ['#ffe066', '#d8ff8a', '#ffb0a0'][i], '#2a0a1c', 9 * k); ctx.restore() } ctx.restore()
  }
  function cartel(a, t) { // el póster de la película
    const u = a - CART, cx = ancho ? W * 0.34 : W * 0.5, cy = top + A * 0.5, z = 1.16 - 0.16 * sale(u / 0.5) + u * 0.012, tb = u < 0.3 ? (1 - u / 0.3) * 9 * k : 0; ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip(); ctx.translate(Math.sin(u * 91) * tb, Math.cos(u * 77) * tb); ctx.drawImage(L.sol.c, -12, -12, W + 24, H + 24)
    ctx.fillStyle = 'rgba(255,244,170,.26)'; const R = Math.hypot(W, H); for (let i = 0; i < 12; i++) { const g = (i / 12) * TAU + t * 0.16; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(g) * R, cy + Math.sin(g) * R); ctx.lineTo(cx + Math.cos(g + 0.2) * R, cy + Math.sin(g + 0.2) * R); ctx.fill() }
    ctx.drawImage(L.humo.c, -8, H - L.humo.h + 10 * k - u * 4, W + 16, L.humo.h); const D = L.D * z, s = D / 640, x0 = cx - D / 2, y0 = (ancho ? top - 52 * s : top + 16 * k) - (z - 1) * L.D * 0.4 + D * 0.006 * Math.sin(t * 2.2); lazo(ctx, x0 + 446 * s, y0 + 146 * s, 3.1 * s, t)
    const f = 0.9 + Math.abs(Math.sin(t * 17)) * 0.16; ctx.save(); ctx.translate(x0 + BOCA[0] * s, y0 + BOCA[1] * s); ctx.rotate(0.95); for (const [r, c] of [[112, '#ff7a1c'], [86, '#ffcf3a'], [56, '#fffbe0']]) { ctx.fillStyle = c; ctx.beginPath(); for (let i = 0; i < 18; i++) { const g = (i / 18) * TAU, l = (i % 2 ? 0.5 : 1) * r * s * f * (i % 4 ? 1 : 1.22); ctx.lineTo(Math.cos(g) * l * 1.16 - 14 * s, Math.sin(g) * l) } ctx.fill() } ctx.restore() // el fogonazo, por detrás del cañón
    ctx.drawImage(L.heroe.c, x0, y0, D, (D * 780) / 640)
    for (let i = 0; i < 16; i++) { const v = (azar(i) + t * (0.12 + azar(i + 3) * 0.2)) % 1, x = (azar(i + 11) * W + Math.sin(t * 2 + i) * 12) % W; ctx.globalAlpha = 1 - v; circ(ctx, x, H - v * A * 1.05, (1.4 + azar(i + 6) * 2.6) * k, i % 2 ? '#ffe066' : '#ff9a3c') } ctx.globalAlpha = 1; ctx.restore()
    const m = golpe((u - 0.2) / 0.22), S1 = ancho ? W * 0.44 : W * 0.94, tx = ancho ? W * 0.755 : W * 0.5, ty = ancho ? top + A * 0.5 : H - 74 * k, z1 = cabe('MODO RAMBO', 92 * k, S1); if (u > 0.2) { ctx.save(); ctx.translate(tx, ty); ctx.scale(1 + (1 - m) * 1.6, 1 + (1 - m) * 1.6); ctx.globalAlpha = clamp((u - 0.2) * 9, 0, 1); ctx.transform(1, -0.05, -0.12, 1, 0, 0); txt('MODO RAMBO', 0, 4 * k, z1, '#5a0a1c', '#5a0a1c', z1 * 0.27); txt('MODO RAMBO', 0, 0, z1, '#ff3a3a', '#fff6d8', z1 * 0.14); const g = ctx.createLinearGradient(0, -z1 * 0.42, 0, z1 * 0.42); g.addColorStop(0, '#fff09a'); g.addColorStop(0.5, '#ffb52c'); g.addColorStop(0.52, '#ff6a24'); g.addColorStop(1, '#e01f3a'); ctx.fillStyle = g; ctx.fillText('MODO RAMBO', 0, 0); ctx.restore() }
    if (u > 0.55) { const o = sale((u - 0.55) / 0.25), zz = cabe('Acorralado… por elfos', 23 * k, S1 * 0.94); ctx.globalAlpha = o; txt('Acorralado… por elfos', tx + (1 - o) * 40, ty + z1 * 0.62 + 12 * k, zz, '#fff', '#3a0a20', 7 * k); ctx.globalAlpha = 1 }
    if (u > 0.3) { const o = golpe((u - 0.3) / 0.22), l = ancho ? ['¡Os habéis metido con', 'el prim equivocado!'] : ['¡Os habéis metido con el', 'prim equivocado!'], zz = 15.5 * k, bw = Math.min(W * 0.9, 226 * k), bh = 50 * k, bx = ancho ? W * 0.74 : W * 0.63, by = ancho ? top + A * 0.16 : top + 32 * k; ctx.save(); ctx.translate(bx, by); ctx.scale(o, o); ctx.rotate(-0.02); ctx.lineWidth = 3.4 * k; ctx.strokeStyle = TINTA; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo((ancho ? -70 : -40) * k, bh / 2 - 3); ctx.lineTo((ancho ? -122 : -50) * k, bh / 2 + 18 * k); ctx.lineTo((ancho ? -40 : -14) * k, bh / 2 - 3); ctx.stroke(); rr(ctx, -bw / 2, -bh / 2, bw, bh, 16 * k); ctx.stroke(); ctx.fill(); ctx.beginPath(); ctx.moveTo((ancho ? -70 : -40) * k, bh / 2 - 3); ctx.lineTo((ancho ? -122 : -50) * k, bh / 2 + 18 * k); ctx.lineTo((ancho ? -40 : -14) * k, bh / 2 - 3); ctx.fill(); ctx.font = `900 ${zz}px ${F}`; ctx.fillStyle = '#2a1018'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; l.forEach((s, i) => ctx.fillText(s, 0, (i - 0.5) * 18.5 * k + 1, bw - 16 * k)); ctx.restore() }
  }
  return {
    prepara, get on() { return on }, T, CART, FIN,
    get t0() { return t0 }, empieza(t) { prepara(); t0 = t; on = true; sonido = 0 }, acaba() { on = false },
    toca(t) { const a = t - t0; if (a > 0.9 && a < CART) { t0 = t - CART; sonido = 3 } else if (a > CART + 0.9 && a < FIN - 0.2) t0 = t - FIN + 0.16 }, // un toque salta las viñetas y otro, el póster
    pinta(t, suena) { // devuelve cuánto lleva
      const a = t - t0; if (!on) return a; for (const [i, s] of [...T, CART].entries()) if (sonido === i && a >= s) { sonido++; suena?.(i) }
      if (a < CART) { ctx.fillStyle = '#1a0612'; ctx.globalAlpha = clamp(a / 0.1, 0, 1); ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; for (let i = 0; i < 3; i++) vineta(i, a) } else cartel(a, t)
      const f = Math.max(1 - a / 0.12, a > CART ? 1 - (a - CART) / 0.22 : 0, a > FIN - 0.16 ? (a - FIN + 0.16) / 0.16 : 0); if (f > 0) { ctx.globalAlpha = Math.min(1, f); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1 } return a
    },
  }
}
