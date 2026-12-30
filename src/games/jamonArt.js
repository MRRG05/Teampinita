// Dibujos de «Loncha a loncha» (el juego de cortar jamón). Todo en canvas y pintado una sola vez: en cada fotograma solo se copian imágenes.
// El jamón va en una caja de 380 × 215: la maza a la izquierda, la pezuña arriba a la derecha y la cara de corte mirando hacia quien juega.
import { makeRng } from './rng'

export const BOX = { w: 380, h: 215 }
export const X0 = 74, X1 = 250 // de dónde a dónde va cada corte
const u01 = (x) => (x - X0) / (X1 - X0)
export const eje = (x) => { const u = u01(x); return 121 - 6 * u - 24 * u * u } // línea central de la cara de corte

const TAU = Math.PI * 2
export function lienzo(w, h, z, fn) {
  const c = document.createElement('canvas'); c.width = Math.ceil(w * z); c.height = Math.ceil(h * z)
  const g = c.getContext('2d'); g.scale(z, z); fn(g); c.w = w; c.h = h
  return c
}
const lin = (g, x0, y0, x1, y1, st) => { const a = g.createLinearGradient(x0, y0, x1, y1); st.forEach(([o, c]) => a.addColorStop(o, c)); return a }
const rad = (g, x, y, r0, r1, st) => { const a = g.createRadialGradient(x, y, r0, x, y, r1); st.forEach(([o, c]) => a.addColorStop(o, c)); return a }

// ---------- pared del bar, con azulejos de Triana, y la mesa ----------
function azulejo(g, x, y, s) {
  g.save(); g.translate(x, y)
  g.fillStyle = '#f7f1df'; g.fillRect(0, 0, s, s)
  g.strokeStyle = '#1f5fa8'; g.lineWidth = s * 0.05; g.strokeRect(s * 0.06, s * 0.06, s * 0.88, s * 0.88)
  g.fillStyle = '#e3a321'; g.beginPath(); g.moveTo(s / 2, s * 0.16); g.lineTo(s * 0.84, s / 2); g.lineTo(s / 2, s * 0.84); g.lineTo(s * 0.16, s / 2); g.fill()
  g.fillStyle = '#1f5fa8'; for (let k = 0; k < 4; k++) { g.save(); g.translate(s / 2, s / 2); g.rotate(k * Math.PI / 2); g.beginPath(); g.ellipse(0, -s * 0.17, s * 0.075, s * 0.15, 0, 0, TAU); g.fill(); g.restore() }
  g.fillStyle = '#2c8a5a'; for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { g.beginPath(); g.moveTo(a * s, b * s); g.arc(a * s, b * s, s * 0.2, 0, TAU); g.fill() }
  g.fillStyle = '#f7f1df'; g.beginPath(); g.arc(s / 2, s / 2, s * 0.06, 0, TAU); g.fill()
  g.strokeStyle = 'rgba(70,50,30,.35)'; g.lineWidth = 1; g.strokeRect(0, 0, s, s)
  g.restore()
}
function colgado(g, x, y, s, giro) { // jamón colgado del techo, con su cazoleta
  g.save(); g.translate(x, y); g.strokeStyle = '#3a2417'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -90); g.lineTo(0, 0); g.stroke()
  g.rotate(giro); g.scale(s, s)
  g.fillStyle = '#2a1a14'; g.beginPath(); g.ellipse(0, 5, 6, 9, 0, 0, TAU); g.fill()
  g.fillStyle = lin(g, -26, 0, 26, 0, [[0, '#8e4a22'], [0.45, '#c9803e'], [1, '#6e3416']])
  g.beginPath(); g.moveTo(-5, 10); g.bezierCurveTo(-6, 30, -28, 44, -26, 74); g.bezierCurveTo(-24, 100, 22, 102, 26, 74); g.bezierCurveTo(28, 46, 6, 30, 5, 10); g.fill()
  g.fillStyle = 'rgba(255,226,160,.35)'; g.beginPath(); g.ellipse(-9, 66, 5, 19, 0.2, 0, TAU); g.fill()
  g.fillStyle = '#f2ede2'; g.beginPath(); g.moveTo(-9, 97); g.lineTo(9, 97); g.lineTo(0, 111); g.fill()
  g.restore()
}
export function pintaBar(g, W, H, mesa) {
  g.fillStyle = lin(g, 0, 0, 0, mesa, [[0, '#5a1f1a'], [0.5, '#96412a'], [1, '#c4703a']]); g.fillRect(0, 0, W, mesa)
  g.fillStyle = rad(g, W * 0.5, mesa * 0.42, 10, W * 0.75, [[0, 'rgba(255,214,130,.55)'], [1, 'rgba(255,214,130,0)']]); g.fillRect(0, 0, W, mesa)
  const s = W / Math.round(W / 42), y0 = mesa - s * 1.9
  for (let x = 0; x < W - 1; x += s) for (const j of [0, 1]) azulejo(g, x, y0 + j * s, s)
  g.fillStyle = '#1f5fa8'; g.fillRect(0, y0 - 7, W, 7); g.fillStyle = '#e3a321'; g.fillRect(0, y0 - 4.5, W, 2)
  colgado(g, W * 0.6, 34, 0.62, 0.05); colgado(g, W * 0.77, 26, 0.72, -0.05); colgado(g, W * 0.94, 38, 0.6, 0.07)
  // guirnalda
  g.strokeStyle = '#1d4a30'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, 8); for (let k = 0; k < 3; k++) g.quadraticCurveTo(W * (k + 0.5) / 3, 50, W * (k + 1) / 3, 8); g.stroke()
  for (let k = 0; k < 15; k++) {
    const u = (k + 0.5) / 15, v = (u * 3) % 1, x = u * W, y = 8 + 84 * v * (1 - v), c = ['#ffd45a', '#ff5a5a', '#7dffb0', '#7fd3ff'][k % 4]
    g.fillStyle = rad(g, x, y + 5, 1, 15, [[0, c], [1, c + '00']]); g.fillRect(x - 15, y - 10, 30, 30)
    g.fillStyle = c; g.beginPath(); g.ellipse(x, y + 5, 3.2, 4.4, 0, 0, TAU); g.fill()
  }
  // mesa
  g.fillStyle = lin(g, 0, mesa, 0, H, [[0, '#b9743c'], [0.08, '#a56230'], [1, '#6e3a1a']]); g.fillRect(0, mesa, W, H - mesa)
  const r = makeRng(7)
  g.strokeStyle = 'rgba(60,28,10,.28)'; g.lineWidth = 1.4
  for (let i = 0; i < 26; i++) { const y = mesa + 12 + r.next() * (H - mesa), x = r.next() * W - 40, l = 60 + r.next() * 150; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + l / 3, y - 3, x + l / 1.5, y + 4, x + l, y); g.stroke() }
  g.fillStyle = 'rgba(255,220,160,.5)'; g.fillRect(0, mesa, W, 3); g.fillStyle = 'rgba(40,16,6,.35)'; g.fillRect(0, mesa + 3, W, 3)
  // picos y aceitunas de adorno, en las esquinas de abajo
  g.save(); g.translate(W - 34, H - 26); g.fillStyle = '#f3ead6'; g.beginPath(); g.ellipse(0, 4, 27, 15, 0, 0, TAU); g.fill(); g.fillStyle = '#d9c9a4'; g.beginPath(); g.ellipse(0, 2, 22, 11, 0, 0, TAU); g.fill()
  for (const [x, y] of [[-11, 1], [-2, -3], [8, 0], [-6, 6], [4, 6], [13, 5]]) { g.fillStyle = '#7f9a35'; g.beginPath(); g.ellipse(x, y, 6, 5, 0.4, 0, TAU); g.fill(); g.fillStyle = '#c8372d'; g.beginPath(); g.arc(x + 3, y, 1.7, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.arc(x - 2, y - 2, 1.3, 0, TAU); g.fill() }
  g.restore()
}

// ---------- jamón en su jamonero ----------
const contorno = (g) => { g.beginPath(); g.moveTo(30, 126); g.bezierCurveTo(26, 74, 82, 40, 150, 46); g.bezierCurveTo(206, 51, 250, 60, 290, 47); g.lineTo(334, 22); g.lineTo(349, 43); g.lineTo(306, 80); g.bezierCurveTo(268, 106, 238, 160, 176, 182); g.bezierCurveTo(108, 203, 36, 186, 30, 126); g.closePath() }
const cara = (g, m = 0) => { g.beginPath(); g.moveTo(54 + m, 124); g.bezierCurveTo(52 + m, 82 + m, 102, 60 + m, 152, 65 + m); g.bezierCurveTo(202, 70 + m, 238, 78 + m, 277 - m, 70 + m); g.bezierCurveTo(250 - m, 104, 220, 146 - m, 168, 160 - m); g.bezierCurveTo(108, 175 - m, 56 + m, 164 - m, 54 + m, 124); g.closePath() }
function vetas(g, r, n, dentro) { // grasa infiltrada: hilos finos que siguen la pieza
  g.save(); dentro(g); g.clip(); g.lineCap = 'round'
  for (let i = 0; i < n; i++) {
    const x = 50 + r.next() * 200, y = 64 + r.next() * 100, l = 14 + r.next() * 46, a = -0.25 + (r.next() - 0.5) * 0.9
    g.strokeStyle = `rgba(255,226,214,${0.25 + r.next() * 0.5})`; g.lineWidth = 0.7 + r.next() * 1.8
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + (r.next() - 0.5) * 14, y + Math.sin(a) * l * 0.5 + (r.next() - 0.5) * 14, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke()
  }
  g.restore()
}
export function pintaJamon(g, v = 0) {
  // jamonero
  g.fillStyle = 'rgba(30,10,4,.35)'; g.beginPath(); g.ellipse(186, 210, 172, 8, 0, 0, TAU); g.fill()
  g.fillStyle = lin(g, 0, 190, 0, 210, [[0, '#8a5228'], [1, '#50290f']]); g.beginPath(); g.roundRect(18, 192, 340, 17, 7); g.fill()
  g.fillStyle = 'rgba(255,215,150,.4)'; g.fillRect(24, 193.5, 328, 2)
  g.fillStyle = lin(g, 306, 0, 326, 0, [[0, '#a8683a'], [1, '#5e3315']]); g.beginPath(); g.roundRect(307, 60, 17, 136, 5); g.fill()
  g.fillStyle = '#6b3a1a'; g.beginPath(); g.moveTo(74, 194); g.lineTo(88, 168); g.lineTo(134, 168); g.lineTo(148, 194); g.fill()
  // pieza
  contorno(g); g.fillStyle = lin(g, 40, 40, 200, 200, [[0, '#d99a4e'], [0.4, '#b56a2c'], [1, '#6a3212']]); g.fill()
  g.lineWidth = 2.4; g.strokeStyle = '#4a2410'; g.stroke()
  g.save(); contorno(g); g.clip()
  const r = makeRng(31 + v)
  g.fillStyle = 'rgba(70,96,60,.22)'; for (let i = 0; i < 16; i++) { g.beginPath(); g.ellipse(30 + r.next() * 260, 150 + r.next() * 50, 4 + r.next() * 12, 3 + r.next() * 5, r.next(), 0, TAU); g.fill() }
  g.strokeStyle = 'rgba(255,220,150,.4)'; g.lineWidth = 5; g.beginPath(); g.moveTo(286, 60); g.lineTo(334, 32); g.stroke()
  g.restore()
  // grasa y magro
  cara(g, -6); g.fillStyle = '#a65a22'; g.fill()
  cara(g); g.fillStyle = lin(g, 60, 60, 200, 175, [[0, '#fff3d2'], [1, '#f0cf96']]); g.fill()
  cara(g, 9); g.fillStyle = lin(g, 70, 70, 210, 160, [[0, '#c93a3a'], [0.55, '#a82330'], [1, '#7c1420']]); g.fill()
  vetas(g, r, 44, (q) => cara(q, 9))
  g.save(); cara(g, 9); g.clip(); g.strokeStyle = 'rgba(255,236,214,.75)'; g.lineWidth = 3.4; g.beginPath(); g.moveTo(66, 146 + v * 2); g.bezierCurveTo(110, 132 + v * 3, 160, 150 - v * 3, 214, 116); g.stroke()
  g.fillStyle = 'rgba(255,190,170,.16)'; g.beginPath(); g.ellipse(132, 92, 62, 14, -0.05, 0, TAU); g.fill(); g.restore()
  // pezuña y abrazadera
  g.fillStyle = lin(g, 330, 10, 362, 46, [[0, '#4a4038'], [1, '#15100d']]); g.beginPath(); g.moveTo(331, 21); g.lineTo(352, 6); g.quadraticCurveTo(371, 9, 368, 25); g.lineTo(350, 45); g.closePath(); g.fill()
  g.strokeStyle = 'rgba(255,255,255,.3)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(340, 20); g.lineTo(355, 11); g.stroke()
  g.strokeStyle = '#8f98a3'; g.lineWidth = 7; g.beginPath(); g.moveTo(303, 41); g.lineTo(319, 70); g.stroke(); g.strokeStyle = '#dfe6ee'; g.lineWidth = 2; g.stroke()
  g.fillStyle = '#c2c9d2'; g.beginPath(); g.arc(301, 37, 6, 0, TAU); g.fill(); g.strokeStyle = '#6a737e'; g.lineWidth = 1.5; g.stroke()
  // lazo, que es Navidad
  g.fillStyle = '#c81e35'; for (const k of [-1, 1]) { g.beginPath(); g.moveTo(288, 62); g.quadraticCurveTo(288 + k * 22, 44, 288 + k * 20, 62); g.quadraticCurveTo(288 + k * 20, 78, 288, 62); g.fill() }
  g.fillStyle = '#ff5a6e'; g.beginPath(); g.arc(288, 62, 5, 0, TAU); g.fill()
}
export function pintaHueso(g, x, y, r) {
  g.fillStyle = 'rgba(60,6,10,.5)'; g.beginPath(); g.ellipse(x, y + 2, r + 4, r + 3, 0, 0, TAU); g.fill()
  g.fillStyle = rad(g, x - r * 0.3, y - r * 0.4, 1, r * 1.3, [[0, '#fffdf4'], [0.6, '#f1e2c0'], [1, '#c8a874']]); g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill()
  g.strokeStyle = '#8f6a3e'; g.lineWidth = 1.6; g.stroke()
  g.fillStyle = '#d9b98a'; g.beginPath(); g.ellipse(x + 1, y + 1, r * 0.42, r * 0.36, 0.4, 0, TAU); g.fill()
}

// ---------- cuchillo: la punta que corta está en (0,0) y el mango cae hacia el dedo, en (6, 92) ----------
export function pintaCuchillo(g) {
  g.save(); g.rotate(-0.06)
  g.fillStyle = 'rgba(30,6,6,.28)'; g.beginPath(); g.moveTo(8, 62); g.lineTo(3, -34); g.lineTo(12, 62); g.fill()
  g.fillStyle = lin(g, -6, 0, 6, 0, [[0, '#8d99a8'], [0.4, '#f7fbff'], [0.6, '#cdd7e2'], [1, '#8893a2']])
  g.beginPath(); g.moveTo(-5, 62); g.lineTo(-5, -26); g.quadraticCurveTo(-4, -38, 2, -40); g.lineTo(5, 62); g.closePath(); g.fill(); g.strokeStyle = '#5d6876'; g.lineWidth = 1; g.stroke()
  g.fillStyle = '#c9a24a'; g.fillRect(-7, 60, 14, 6)
  g.fillStyle = lin(g, -8, 0, 8, 0, [[0, '#17110f'], [0.4, '#54443c'], [1, '#17110f']]); g.beginPath(); g.roundRect(-8, 65, 16, 54, 7); g.fill()
  g.fillStyle = '#d8c08a'; for (const y of [78, 92, 106]) { g.beginPath(); g.arc(0, y, 2.2, 0, TAU); g.fill() }
  g.restore()
}

// ---------- lonchas: 4 formas × 4 grosores (0 transparente, 1 fina, 2 gruesa, 3 rota) ----------
export const LON = { l: 86, a: 42 } // largo y ancho en la caja de 100 de radio del plato
function bordeLoncha(g, r, roto) {
  const n = 22, p = []
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU, c = Math.cos(a), s = Math.sin(a)
    const k = 1 + (r.next() - 0.5) * (roto ? 0.34 : 0.1)
    p.push([c * LON.a * 0.5 * k * (1 - 0.18 * s), s * LON.l * 0.5 * (1 + (r.next() - 0.5) * (roto ? 0.2 : 0.05))])
  }
  return () => { g.beginPath(); for (let i = 0; i <= n; i++) { const [x, y] = p[i % n], [x2, y2] = p[(i + 1) % n]; if (!i) g.moveTo((x + x2) / 2, (y + y2) / 2); else g.quadraticCurveTo(x, y, (x + x2) / 2, (y + y2) / 2) } g.closePath() }
}
export function pintaLoncha(g, v, tier) {
  const r = makeRng(101 + v * 17 + tier * 5), borde = bordeLoncha(g, r, tier === 3)
  if (tier === 2) { g.save(); g.translate(2.5, 6); borde(); g.fillStyle = '#5c0e18'; g.fill(); g.restore() }
  g.save(); g.globalAlpha = [0.66, 0.9, 1, 0.95][tier]
  borde(); g.fillStyle = lin(g, -20, 0, 22, 0, tier === 0 ? [[0, '#ffe9d2'], [0.17, '#ffd9c4'], [0.24, '#ee5a58'], [1, '#d23a46']] : [[0, '#fff0d4'], [0.18, '#f8d2ae'], [0.25, tier === 2 ? '#a51f2c' : '#cf3a42'], [1, tier === 2 ? '#7c1420' : '#b3242f']]); g.fill()
  g.clip()
  for (let i = 0; i < 15; i++) { const x = -10 + r.next() * 30, y = -44 + r.next() * 84, l = 8 + r.next() * 24; g.strokeStyle = `rgba(255,234,222,${0.3 + r.next() * 0.5})`; g.lineWidth = 0.6 + r.next() * 1.5; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + (r.next() - 0.5) * 12, y + l / 2, x + (r.next() - 0.5) * 9, y + l); g.stroke() }
  g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(13, -28); g.quadraticCurveTo(18, 0, 10, 26); g.stroke()
  g.restore()
  if (tier === 3) { g.globalCompositeOperation = 'destination-out'; for (const [x, y, q] of [[2, -14, 5], [-6, 14, 6.5], [10, 6, 4]]) { g.beginPath(); g.ellipse(x + r.next() * 5, y, q, q * 0.7, r.next() * 3, 0, TAU); g.fill() } g.globalCompositeOperation = 'source-over' }
  borde(); g.strokeStyle = tier === 0 ? 'rgba(150,20,34,.5)' : 'rgba(80,8,18,.65)'; g.lineWidth = 1.1; g.stroke()
}

// ---------- platos: radio 100, centro (0,0). La piña del fondo se ve a través de las lonchas bien cortadas ----------
const VAJILLA = [['#1f5fa8', '#e3a321'], ['#c2262e', '#2c8a5a'], ['#6a2aa8', '#e3a321'], ['#14794a', '#e8763a']]
function pina(g, c1, c2) {
  g.save(); g.scale(0.92, 0.92)
  g.fillStyle = c1; for (const a of [-0.75, -0.38, 0, 0.38, 0.75]) { g.save(); g.translate(0, -14); g.rotate(a); g.beginPath(); g.moveTo(-5, 0); g.quadraticCurveTo(-7, -16, 0, -30); g.quadraticCurveTo(7, -16, 5, 0); g.fill(); g.restore() }
  g.fillStyle = c2; g.beginPath(); g.ellipse(0, 10, 19, 25, 0, 0, TAU); g.fill()
  g.save(); g.clip(); g.strokeStyle = '#fbf8ef'; g.lineWidth = 2; for (let k = -6; k < 7; k++) { g.beginPath(); g.moveTo(k * 10 - 40, -30); g.lineTo(k * 10 + 40, 50); g.moveTo(k * 10 + 40, -30); g.lineTo(k * 10 - 40, 50); g.stroke() } g.restore()
  g.restore()
}
export function pintaPlato(g, v) {
  const [c1, c2] = VAJILLA[v % VAJILLA.length]
  g.fillStyle = 'rgba(40,14,4,.4)'; g.beginPath(); g.ellipse(3, 8, 101, 99, 0, 0, TAU); g.fill()
  g.fillStyle = rad(g, -30, -40, 10, 150, [[0, '#ffffff'], [0.7, '#f4f0e4'], [1, '#d3ccb8']]); g.beginPath(); g.arc(0, 0, 100, 0, TAU); g.fill()
  g.strokeStyle = c1; g.lineWidth = 3.4; g.beginPath(); g.arc(0, 0, 96, 0, TAU); g.stroke()
  g.lineWidth = 1.5; g.beginPath(); g.arc(0, 0, 80, 0, TAU); g.stroke()
  for (let k = 0; k < 24; k++) { g.save(); g.rotate(k * TAU / 24); g.translate(0, -88); g.fillStyle = k % 2 ? c1 : c2; g.beginPath(); if (k % 2) g.ellipse(0, 0, 3.4, 6, 0, 0, TAU); else { g.moveTo(0, -6); g.lineTo(6, 0); g.lineTo(0, 6); g.lineTo(-6, 0) } g.fill(); g.restore() }
  g.fillStyle = rad(g, 0, 0, 50, 79, [[0, 'rgba(120,100,70,0)'], [1, 'rgba(120,100,70,.16)']]); g.beginPath(); g.arc(0, 0, 79, 0, TAU); g.fill()
  pina(g, c1, c2)
}

// Dónde va cada loncha: [x, y, giro] en el plato de radio 100
const giro = (n, r, a0 = 0, tilt = 0.5) => Array.from({ length: n }, (_, k) => { const a = a0 + k * TAU / n; return [Math.sin(a) * r, -Math.cos(a) * r, a + tilt] })
export const PLATOS = {
  corona: { name: 'Corona', s: giro(6, 46) },
  flor: { name: 'Flor', s: [...giro(6, 51, 0.52, 0), [0, 0, 1.57]] },
  arbol: { name: 'Árbol de Navidad', s: [[0, -54, 0], [-20, -20, 0.45], [20, -20, -0.45], [-40, 20, 0.66], [0, 16, 0], [40, 20, -0.66], [0, 64, 1.57]] },
  estrella: { name: 'Estrella de Oriente', s: giro(5, 48, 0, 0).concat([[0, 0, 0.8]]) },
  gran: { name: 'Gran corona', s: giro(8, 52, 0, 0.42) },
}
