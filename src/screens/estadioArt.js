import { faceKey } from '../caras'
import { azar } from '../carrerasPista'
import { cartel, eqDe, rolDe } from '../futbol'
import { DURA, ESPERA, LARGO, LARGUERO, PARTE, PAUSA, PENAL, POSTES } from '../futbolPartido'
import { mix } from '../games/miguelArt'
import { lookDe } from '../looks'
import { capas } from '../muneco'
import { gorroSrc } from '../tiendaArt'
import { estrella, focos } from './copaArt'
import { reno } from './hipodromoArt'

// Dibujo del partido en un lienzo de 360 x 400, visto desde la grada: el campo en perspectiva y los muñecos de cada uno, con sus piezas, de futbolistas.
export const W = 360, H = 400
const { sin, cos, max, min, abs, floor, PI } = Math, TINTA = '#2a1a10', TAU = PI * 2
const entre = (x, a, b) => max(a, min(b, x)), suave = (x) => { const k = entre(x, 0, 1); return k * k * (3 - 2 * k) }

const AMB = {
  noche: { cielo: ['#0a1030', '#1d2c63'], cesped: ['#1f8a45', '#26994f'], luz: 1, gente: 0.72, copos: 26, velo: null },
  nevada: { cielo: ['#2a3557', '#5a6c98'], cesped: ['#3b9a68', '#4aa977'], luz: 0.7, gente: 0.82, copos: 120, nieve: 1, velo: 'rgba(215,228,248,.1)' },
  dia: { cielo: ['#4aa3ea', '#b9e2fb'], cesped: ['#3aa84c', '#48b85a'], luz: 0, gente: 1, copos: 0, velo: null },
  tarde: { cielo: ['#5b2f7e', '#ff9a63'], cesped: ['#3f9447', '#4ca354'], luz: 0.5, gente: 0.88, copos: 0, velo: 'rgba(255,140,60,.12)' },
  copa: { cielo: ['#080430', '#4a1fa0'], cesped: ['#0d5f63', '#127376'], luz: 1, gente: 0.6, copos: 0, velo: null, copa: 1 },
}
const VALLAS = [['CASINO PIÑITA', '#8d0d20', '#ffd45a'], ['TURRÓN DEL DURO', '#5a3317', '#ffe9c4'], ['GAMBAS EL CUÑADO', '#e8553f', '#fff'], ['TEAM PIÑITA', '#14532d', '#ffd45a'], ['POLVORONES LA ABUELA', '#f4ead2', '#8a3b1c'], ['REBUJITO COLA', '#c8102e', '#fff'], ['RENOS RODOLFO S.L.', '#1f3f86', '#fff'], ['MESA JAMÓN', '#2a1a10', '#ffb0a0']]
const VALLAS_COPA = [['LA PIÑAMPIONS', '#1a0f56', '#e6ecff'], ['★ ★ ★ ★ ★', '#5b2fd6', '#fff'], ['PIÑA DE PLATA', '#dfe6fb', '#2a1273'], ['CASINO PIÑITA', '#1a0f56', '#ffd45a']]

// ---------- perspectiva ----------
const esc = (y) => 0.8 + 0.0017 * y, sueloY = (y) => 122 + y * (0.95 + 0.0011 * y)

// ---------- las cabezas ----------
// Se pintan una vez en un lienzo pequeño y luego solo se copian. mood 'detras': el pelo largo, que va por detrás del cuerpo. Lienzo del muñeco: de -15,-45 a 135,110; la cara cae en 60,40
const CAJA = [-15, -45, 150, 155], CAB = 116
const hechas = new Map()
function cabeza(name, mood) {
  const look = lookDe(name) || {}, key = `${name}|${mood}|${JSON.stringify(look)}`; let c = hechas.get(key); if (c) return c
  if (hechas.size > 160) hechas.clear()
  c = document.createElement('canvas'); c.width = CAB; c.height = (CAB * CAJA[3]) / CAJA[2]; hechas.set(key, c)
  const k = faceKey(name); if (!k) return c
  const m = capas(k, mood === 'detras' ? 'idle' : mood, look), svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${CAB * 2}" height="${c.height * 2}" viewBox="${CAJA.join(' ')}">${m.defs}${mood === 'detras' ? m.detras : m.cabeza}</svg>`
  const i = new Image(), g = c.getContext('2d'); c.piel = m.piel
  i.onload = () => { g.drawImage(i, 0, 0, c.width, c.height); c.lista = true; const src = mood !== 'detras' && gorroSrc(look.gorro); if (src) { const q = new Image(), e = CAB / CAJA[2]; q.onload = () => g.drawImage(q, (-10 - CAJA[0]) * e, (-32 - CAJA[1]) * e, 140 * e, 142 * e); q.src = src } }
  i.src = `data:image/svg+xml,${encodeURIComponent(svg)}`
  return c
}

// ---------- un futbolista ----------
const trazo = (g, pts, w, color) => { g.strokeStyle = color; g.lineWidth = w; g.beginPath(); g.moveTo(pts[0], pts[1]); if (pts.length > 4) g.quadraticCurveTo(pts[2], pts[3], pts[4], pts[5]); else g.lineTo(pts[2], pts[3]); g.stroke() }
function pierna(g, x, y, a, rod, u) { // a: ángulo del muslo; rod: cuánto dobla la rodilla
  const kx = x + sin(a) * 8.5, ky = y + cos(a) * 8.5, b = a - rod, fx = kx + sin(b) * 9, fy = ky + cos(b) * 9
  trazo(g, [x, y, kx, ky], 7.6, TINTA); trazo(g, [kx, ky, fx, fy], 7, TINTA)
  trazo(g, [x, y, kx, ky], 5, u.piel); trazo(g, [kx, ky, fx, fy], 4.6, u.c)
  g.save(); g.translate(fx, fy); g.rotate(-b * 0.8); g.fillStyle = '#1a1c26'; g.strokeStyle = TINTA; g.lineWidth = 1; g.beginPath(); g.roundRect(-3.4, -2.2, 9.6, 4.8, 2.2); g.fill(); g.stroke(); g.restore()
}
function brazo(g, x, y, a, b, u) {
  const ex = x + sin(a) * 7, ey = y + cos(a) * 7, hx = ex + sin(b) * 7.5, hy = ey + cos(b) * 7.5
  trazo(g, [x, y, ex, ey], 6.8, TINTA); trazo(g, [ex, ey, hx, hy], 5.6, TINTA); trazo(g, [x, y, ex, ey], 4.6, u.c); trazo(g, [ex, ey, hx, hy], 3.6, u.portero ? u.c : u.piel)
  g.fillStyle = u.portero ? '#fff' : u.piel; g.strokeStyle = TINTA; g.lineWidth = 1; g.beginPath(); g.arc(hx, hy, u.portero ? 3.7 : 2.6, 0, TAU); g.fill(); g.stroke()
}
function camiseta(g, u) {
  g.beginPath(); g.moveTo(-9.5, -33); g.quadraticCurveTo(0, -37, 9.5, -33); g.lineTo(8.6, -17); g.quadraticCurveTo(0, -14.6, -8.6, -17); g.closePath()
  g.fillStyle = u.c; g.fill(); g.save(); g.clip(); g.fillStyle = u.c2
  if (u.dibujo === 'rayas') for (const x of [-7.6, -1.6, 4.4]) g.fillRect(x, -38, 3.2, 26)
  if (u.dibujo === 'aros') for (const y of [-32, -26, -20]) g.fillRect(-12, y, 24, 3)
  if (u.dibujo === 'mitad') g.fillRect(0, -38, 14, 26)
  if (u.dibujo === 'banda') { g.beginPath(); g.moveTo(-11, -36); g.lineTo(-4, -37); g.lineTo(11, -17); g.lineTo(4, -13); g.fill() }
  g.fillStyle = 'rgba(0,0,0,.14)'; g.fillRect(-12, -20, 24, 8); g.restore(); g.strokeStyle = TINTA; g.lineWidth = 1.5; g.stroke()
}
// Con los pies en 0,0. p: la postura; f: la fase de la carrera; v: lo rápido que va (0 a 1); d: hacia dónde mira; reloj: para lo que se mueve solo
export function futbolista(g, u, { p = null, k = 0, f = 0, v = 0, d = 1, reloj = 0, mood = 'idle' } = {}) {
  g.lineCap = g.lineJoin = 'round'; g.save(); g.scale(d, 1)
  let giro = v * 0.13, sube = v ? abs(sin(f)) * 2.4 * v : 0, A = [sin(f) * 0.95 * v, max(0, cos(f)) * 1.25 * v + 0.05], B = [-sin(f) * 0.95 * v, max(0, -cos(f)) * 1.25 * v + 0.05], M = [-sin(f) * 0.9 * v - 0.25, -sin(f) * 0.9 * v + 0.55 * v], N = [sin(f) * 0.9 * v + 0.25, sin(f) * 0.9 * v + 0.75 * v + 0.15], cy = 0, atras = 0
  if (!v) { sube = abs(sin(reloj * 2.6 + u.n)) * 0.5; A = [-0.12, 0.04]; B = [0.14, 0.04] }
  if (p === 'tira') { const w = k < 0.3 ? k / 0.3 : 1 - (k - 0.3) / 0.7; giro = -0.16 * w; B = [k < 0.3 ? -0.9 + k * 7 : 1.25 * w, k < 0.2 ? 0.9 : 0.05]; A = [-0.1, 0.15]; M = [1.1, 1.3]; N = [-1.2, -1.4] }
  if (p === 'cabeza') { sube = sin(k * PI) * 23; giro = (k < 0.5 ? -0.35 : 0.4) * sin(k * PI); A = [-0.5, 0.9]; B = [0.2, 0.9]; M = [-1.2, -0.6]; N = [1.2, 0.8] }
  if (p === 'vuela') { const w = suave(min(1, k * 2.4)); sube = sin(min(1, k * 1.25) * PI) * 21 + (k > 0.8 ? 0 : 2); giro = 1.15 * w * (k > 0.86 ? 1 - (k - 0.86) * 3 : 1); A = [-0.25, 0.3]; B = [0.35, 0.8]; M = [PI - 0.35, PI - 0.15]; N = [PI + 0.2, PI + 0.05] }
  if (p === 'entrada') { const w = min(1, k * 4) * min(1, (1 - k) * 4); giro = -1.02 * w; cy = 4 * w; B = [1.5 * w, 0.1]; A = [0.7 * w, 1.1 * w]; M = [-1.4, -1.2]; N = [0.9, 1.4] }
  if (p === 'cae') { const w = suave(min(1, k * 5)) * suave(min(1, (1 - k) * 6)); giro = 1.5 * w; cy = 4 * w; sube = sin(min(1, k * 4) * PI) * 8; A = [0.4, 0.9]; B = [-0.3, 0.6 + sin(reloj * 9) * 0.3]; M = [2.4, 2.8]; N = [1.8, 2.2] }
  if (p === 'tropieza') { const w = sin(k * PI); giro = 0.55 * w; M = [-2, -2.4]; N = [2, 2.4] }
  if (p === 'fiesta') { const s = abs(sin(reloj * 6.5 + u.n)); sube = max(sube, s * 11); A = v ? A : [-0.25, 0.5 * s]; B = v ? B : [0.25, 0.5 * s]; const q = sin(reloj * 13 + u.n) * 0.25; M = [-2.5 + q, -2.8 + q]; N = [2.5 + q, 2.8 + q] }
  if (p === 'lamenta') { giro = 0.1; M = [-1.9, 2.7]; N = [1.9, -2.7] }
  if (p === 'atrapa') { M = [0.9, 1.5]; N = [1, 1.6] }
  if (p === 'posa') { M = [-0.7, 0.9]; N = [0.7, -0.9] }
  g.translate(0, -sube + cy); g.translate(0, -17); g.rotate(giro); g.translate(0, 17)
  // la cabeza no se da la vuelta: siempre de frente, un poco ladeada
  const pon = (que) => { const c = cabeza(u.name, que), e = 0.47; g.save(); g.translate(1, -34); g.rotate(-giro * 0.55); g.scale(d, 1); if (c.lista) g.drawImage(c, (CAJA[0] - 60) * e, (CAJA[1] - 75) * e, CAJA[2] * e, CAJA[3] * e); else if (que !== 'detras') { g.fillStyle = u.piel; g.beginPath(); g.arc(0, -15, 12, 0, TAU); g.fill() } g.restore() }
  pon('detras'); if (p !== 'copa') brazo(g, -8, -31, M[0], M[1], u); pierna(g, -3.6, -17, A[0], A[1], u)
  pierna(g, 3.6, -17, B[0], B[1], u)
  g.fillStyle = u.p; g.strokeStyle = TINTA; g.lineWidth = 1.4; g.beginPath(); g.moveTo(-8.4, -20); g.lineTo(8.4, -20); g.lineTo(9, -11.5); g.lineTo(1, -11); g.lineTo(0, -14); g.lineTo(-1, -11); g.lineTo(-9, -11.5); g.closePath(); g.fill(); g.stroke()
  camiseta(g, u)
  pon(mood)
  if (p === 'copa') for (const q of [-1, 1]) for (const [w, c] of [[6.8, TINTA], [4.4, u.piel]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(q * 9, -31); g.bezierCurveTo(q * 25, -40, q * 24, -66, q * 9, -74); g.stroke() } // en alto, por fuera de la cabeza
  else brazo(g, 8, -31, N[0], N[1], u)
  if (u.brazalete) trazo(g, [8 + sin(N[0]) * 2.4, -31 + cos(N[0]) * 2.4, 8 + sin(N[0]) * 5, -31 + cos(N[0]) * 5], 6.4, '#ffd45a') // quien capitanea
  g.restore()
}

// ---------- el estadio ----------
// La grada, pintada una vez y con dos posturas de la gente: sentada y saltando
function grada(amb, k, salta, E, r) {
  const T = AMB[amb], GW = 760, c = document.createElement('canvas'); c.width = GW * E; c.height = 112 * E; const g = c.getContext('2d'); g.scale(E, E)
  const l = g.createLinearGradient(0, 0, 0, 40); T.cielo.forEach((x, i) => l.addColorStop(i, x)); g.fillStyle = l; g.fillRect(0, 0, GW, 60)
  if (T.luz === 1) for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(255,255,255,${0.2 + r() * 0.6})`; g.fillRect(r() * GW, r() * 16, 1, 1) }
  g.fillStyle = mix('#8a93ab', '#0c1230', 1 - T.gente); g.beginPath(); g.moveTo(0, 14); g.lineTo(GW, 14); g.lineTo(GW, 112); g.lineTo(0, 112); g.fill()
  g.fillStyle = mix('#c9d2e6', '#0c1230', 1 - T.gente); g.fillRect(0, 10, GW, 6); if (T.nieve || T.luz === 1) { g.fillStyle = '#eef5ff'; for (let x = 0; x < GW; x += 9) { g.beginPath(); g.ellipse(x, 10.5, 7, 2.6 + r() * 1.6, 0, 0, TAU); g.fill() } }
  const cols = [k.eq[1].c, k.eq[1].dibujo === 'liso' ? k.eq[1].c : k.eq[1].c2, k.eq[2].c, k.eq[2].dibujo === 'liso' ? k.eq[2].c : k.eq[2].c2]
  for (let f = 0; f < 8; f++) {
    const y = 26 + f * 10.6, t = 2.7 + f * 0.16; g.fillStyle = `rgba(0,0,0,${0.24 - f * 0.012})`; g.fillRect(0, y + 5, GW, 3)
    for (let x = 3 + (f % 2) * 4; x < GW; x += 8.2) {
      if (r() < 0.05 || abs(x % 190) < 6) continue
      const lado = x < GW / 2 ? 0 : 2, col = r() < 0.72 ? cols[lado + floor(r() * 2)] : ['#ffd45a', '#fff', '#7fd3ff', '#ff9ad5'][floor(r() * 4)], h = salta ? r() * 4.6 : r() * 1.2, piel = mix(['#f3c9a5', '#e0a878', '#8d5836'][floor(r() * 2.4)], '#0c1230', (1 - T.gente) * 0.8)
      if (salta && r() < 0.6) { g.strokeStyle = piel; g.lineWidth = 1.3; g.beginPath(); g.moveTo(x - 2, y - h); g.lineTo(x - 4, y - 7 - h); g.moveTo(x + 2, y - h); g.lineTo(x + 4, y - 7 - h); g.stroke() }
      g.fillStyle = mix(col, '#0c1230', (1 - T.gente) * 0.9); g.beginPath(); g.ellipse(x, y + 2 - h, t + 0.5, t + 1.4, 0, 0, TAU); g.fill(); g.fillStyle = piel; g.beginPath(); g.arc(x, y - 3.4 - h, t * 0.86, 0, TAU); g.fill()
      const p = r(); if (p < 0.3) { g.fillStyle = p < 0.16 ? '#e0243a' : mix(col, '#0c1230', 0.15); g.beginPath(); g.arc(x, y - 4.4 - h, t * 0.9, PI, TAU); g.fill(); if (p < 0.16) { g.fillStyle = '#fff'; g.beginPath(); g.arc(x + 1.6, y - 7 - h, 1, 0, TAU); g.fill() } }
    }
  }
  // pancartas de cada afición
  ;[['¡AÚPA ' + k.eq[1].abr + '!', 1, 0.18], ['MI CUÑADO JUEGA', 1, 0.36], [k.eq[2].abr + ' O NADA', 2, 0.64], ['HOY NO CENO', 2, 0.83]].forEach(([txt, e, x], i) => { const q = k.eq[e]; g.save(); g.translate(GW * x, 60 + (i % 2) * 14 - (salta ? 3 : 0)); g.rotate((i % 2 ? 1 : -1) * 0.03); g.font = "400 11px 'Lilita', system-ui"; const w = g.measureText(txt).width + 12; g.fillStyle = '#fff'; g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 1; g.fillRect(-w / 2, -9, w, 16); g.strokeRect(-w / 2, -9, w, 16); g.fillStyle = mix(q.c, '#101010', ['#f7f3ea', '#ffcf33', '#8fe04a', '#7cc4f2'].includes(q.c) ? 0.55 : 0.1); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 0, -0.4); g.restore() })
  return c
}

export function estadio({ slot, k = cartel(slot), escala, juegan, quien, publico }) {
  const T = AMB[k.amb], ANUNCIOS = T.copa ? VALLAS_COPA : VALLAS, r = azar(slot * 17 + 5), E = min(3, escala), semillaGrada = slot * 31 + 7
  const gente = [grada(k.amb, k, false, E, azar(semillaGrada)), grada(k.amb, k, true, E, azar(semillaGrada))]
  const U = [null, ...juegan.map((q) => { const e = eqDe(q.n), eq = k.eq[e], por = rolDe(q.n) === 0, g = k.guantes[e], name = quien(q.quien).name; return { n: q.n, name, corto: name.split(' ')[0], portero: por, c: por ? g[0] : eq.c, c2: por ? g[1] : eq.c2, dibujo: por ? 'liso' : eq.dibujo, brazalete: k.comp && rolDe(q.n) === 4, p: por ? g[1] : eq.p, piel: cabeza(name, 'idle').piel || '#f6cfac' } })]
  for (const u of U.slice(1)) for (const m of ['happy', 'rabia', 'ay', 'detras']) cabeza(u.name, m)
  const copos = Array.from({ length: T.copos }, () => [r() * W, r() * H, 0.6 + r() * 1.3, r() * 6]), manchas = Array.from({ length: T.nieve ? 46 : 0 }, () => [r() * LARGO, r() * 200, 6 + r() * 16]), papel = []
  let cam = LARGO / 2, zoom = 1, foco = 0, antes = null, ultimoGol = null
  const SX = (x, y) => W / 2 + (x - cam) * esc(y), poli = (g, pts) => { g.beginPath(); for (const [x, y] of pts) g.lineTo(SX(x, y), sueloY(y)); g.closePath() }
  const linea = (g, x1, y1, x2, y2, w = 2.2) => { const n = 6; g.lineWidth = w; g.beginPath(); for (let i = 0; i <= n; i++) { const y = y1 + ((y2 - y1) * i) / n; g.lineTo(SX(x1 + ((x2 - x1) * i) / n, y), sueloY(y)) } g.stroke() }
  const arco = (g, x, y, q, a, b, w = 2.2) => { g.lineWidth = w; g.beginPath(); for (let i = 0; i <= 28; i++) { const t = a + ((b - a) * i) / 28, yy = y + sin(t) * q; g.lineTo(SX(x + cos(t) * q, yy), sueloY(yy)) } g.stroke() }

  function campo(g, reloj, fiesta) {
    // grada, con menos recorrido que el campo porque queda más lejos
    const b = gente[fiesta && floor(reloj * 5) % 2 ? 1 : 0], GW = 760, ox = W / 2 - GW / 2 - (cam - LARGO / 2) * 0.66; g.drawImage(b, ox, 0, GW, 112)
    if (T.luz) for (const x of [90, 300, 510]) { const fx = W / 2 + (x - cam) * 0.66, l = g.createRadialGradient(fx, 8, 0, fx, 8, 46); l.addColorStop(0, `rgba(255,250,220,${0.85 * T.luz})`); l.addColorStop(0.3, `rgba(255,244,190,${0.25 * T.luz})`); l.addColorStop(1, 'rgba(255,244,190,0)'); g.fillStyle = l; g.fillRect(fx - 46, 0, 92, 54); g.fillStyle = '#fff'; for (let i = 0; i < 4; i++) g.fillRect(fx - 11 + i * 6, 5, 4, 5) }
    if (T.copa) focos(g, reloj, { y0: 4, largo: 120, n: 7, fuerza: 0.34 })
    // césped a franjas
    g.fillStyle = T.nieve ? '#dfeaf7' : mix(T.cesped[0], '#000000', 0.2); g.fillRect(0, 100, W, 300)
    for (let i = -1; i < 13; i++) { g.fillStyle = T.cesped[i & 1]; poli(g, [[i * 50, -6], [i * 50 + 50.5, -6], [i * 50 + 50.5, 206], [i * 50, 206]]); g.fill() }
    if (T.nieve) { g.fillStyle = 'rgba(240,247,255,.42)'; for (const [x, y, q] of manchas) { const p = esc(y); g.beginPath(); g.ellipse(SX(x, y), sueloY(y), q * p, q * p * 0.42, 0, 0, TAU); g.fill() } }
    if (T.luz) { const l = g.createRadialGradient(W / 2, 250, 30, W / 2, 250, 260); l.addColorStop(0, 'rgba(255,255,220,.13)'); l.addColorStop(1, 'rgba(0,0,30,.26)'); g.fillStyle = l; g.fillRect(0, 110, W, 290) }
    // vallas de publicidad
    const an = 104, desde = floor((cam - 260) / an); for (let i = desde; i < desde + 7; i++) { const [txt, f, c] = ANUNCIOS[((i % ANUNCIOS.length) + ANUNCIOS.length) % ANUNCIOS.length], x = SX(i * an, -12), w = an * esc(-12); g.fillStyle = f; g.fillRect(x, 97, w - 1.5, 17); g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(x, 97, w - 1.5, 3); g.fillStyle = c; g.font = "400 10px 'Lilita', system-ui"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, x + w / 2, 106.5, w - 8) }
    // líneas
    g.strokeStyle = T.nieve ? 'rgba(255,120,60,.85)' : 'rgba(255,255,255,.88)'; g.lineCap = 'round'
    linea(g, 0, 0, LARGO, 0); linea(g, 0, 200, LARGO, 200, 3); linea(g, 0, 0, 0, 200); linea(g, LARGO, 0, LARGO, 200); linea(g, 300, 0, 300, 200); arco(g, 300, 100, 34, 0, TAU)
    for (const s of [0, 1]) { const x = (u) => (s ? LARGO - u : u); linea(g, 0 + x(0), 42, x(88), 42); linea(g, x(88), 42, x(88), 158); linea(g, x(88), 158, x(0), 158); linea(g, x(0), 70, x(32), 70); linea(g, x(32), 70, x(32), 130); linea(g, x(32), 130, x(0), 130); arco(g, x(66), 100, 34, s ? PI - 0.86 : -0.86, s ? PI + 0.86 : 0.86); g.fillStyle = g.strokeStyle; for (const px of [x(78)]) { g.beginPath(); g.ellipse(SX(px, 100), sueloY(100), 2.6, 1.6, 0, 0, TAU); g.fill() } }
    g.fillStyle = g.strokeStyle; g.beginPath(); g.ellipse(SX(300, 100), sueloY(100), 3, 1.8, 0, 0, TAU); g.fill()
  }
  // La portería: la red va por detrás de todos y el poste de cerca, en su sitio de la cola. hin: cuánto la hincha un gol y por dónde
  function porteria(g, x, hin) {
    const D = x ? 1 : -1, [y0, y1] = POSTES, z = LARGUERO, P = (y, h, f = 0) => [SX(x + D * f, y), sueloY(y) - h * esc(y)], F = 26
    const q = (y, h) => { const e = hin ? hin.f * max(0, 1 - (abs(y - hin.y) + abs(h - hin.z) * 0.8) / 34) : 0; return P(y, h, F * (h > z - 1 ? 0.55 : 1) + e * 15) }
    g.fillStyle = 'rgba(235,242,255,.13)'; g.beginPath(); for (const p of [P(y0, z), q(y0, z), q(y0, 0), P(y0, 0)]) g.lineTo(...p); g.fill(); g.beginPath(); for (const p of [q(y0, z), q(y1, z), q(y1, 0), q(y0, 0)]) g.lineTo(...p); g.fill()
    g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 0.8; g.beginPath()
    for (let i = 0; i <= 9; i++) { const y = y0 + ((y1 - y0) * i) / 9; g.moveTo(...P(y, z)); g.lineTo(...q(y, z)); for (let h = z; h >= 0; h -= 7) g.lineTo(...q(y, h)) }
    for (let i = 0; i <= 6; i++) { const h = (z * i) / 6; g.moveTo(...P(y0, h)); g.lineTo(...q(y0, h)); for (let y = y0; y <= y1; y += 6) g.lineTo(...q(y, h)); g.moveTo(...P(y1, h)); g.lineTo(...q(y1, h)) }
    g.stroke()
    const palo = (a, b) => { g.lineCap = 'round'; g.strokeStyle = '#6f7a90'; g.lineWidth = 5.4; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 3.6; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke() }
    palo(P(y0, 0), P(y0, z)); return () => { palo(P(y1, 0), P(y1, z)); palo(P(y0, z), P(y1, z)) }
  }
  function balon(g, b, reloj, tiro) {
    const p = esc(b.y), x = SX(b.x, b.y), y = sueloY(b.y), q = 5.2 * p, yy = y - b.z * p - q * 0.8
    if (!b.mano) { g.fillStyle = 'rgba(5,20,20,.34)'; const e = max(0.45, 1 - b.z / 130); g.beginPath(); g.ellipse(x, y, q * 1.15 * e, q * 0.5 * e, 0, 0, TAU); g.fill() }
    if (tiro) for (let i = 6; i > 0; i--) { const a = tiro(i * 0.028); if (!a) continue; const pa = esc(a.y); g.globalAlpha = 0.1 + 0.07 * (6 - i); g.fillStyle = i > 3 ? '#ff8a2e' : '#ffe27a'; g.beginPath(); g.arc(SX(a.x, a.y), sueloY(a.y) - a.z * pa - q * 0.8, q * (1.1 - i * 0.1), 0, TAU); g.fill() } g.globalAlpha = 1
    g.fillStyle = T.nieve ? '#ff9a3c' : '#fff'; g.strokeStyle = TINTA; g.lineWidth = 1.3; g.beginPath(); g.arc(x, yy, q, 0, TAU); g.fill(); g.save(); g.clip(); g.fillStyle = T.copa ? '#5b2fd6' : '#23263a'; const a = b.x * 0.16; for (let i = 0; i < 5; i++) { const t = a + (i * TAU) / 5; g.beginPath(); g.arc(x + cos(t) * q * 0.82, yy + sin(t) * q * 0.82, q * 0.32, 0, TAU); g.fill() } g.beginPath(); g.arc(x, yy, q * 0.3, 0, TAU); g.fill(); g.restore(); g.beginPath(); g.arc(x, yy, q, 0, TAU); g.stroke()
  }
  const nombre = (g, txt, x, y, col) => { g.font = "400 11px 'Lilita', system-ui"; g.textAlign = 'center'; g.textBaseline = 'middle'; const w = g.measureText(txt).width + 10; g.fillStyle = 'rgba(10,16,44,.82)'; g.beginPath(); g.roundRect(x - w / 2, y - 7, w, 14, 5); g.fill(); g.fillStyle = col; g.fillRect(x - w / 2 + 3, y + 5, w - 6, 1.6); g.fillStyle = '#fff'; g.fillText(txt, x, y - 0.6) }

  // Los que están en el campo en el segundo t del partido m, de atrás adelante
  function escena(g, m, t, reloj, { nombres = true } = {}) {
    const s = m.segDe(t), b = m.pelota(t), D = s.e === 1 ? 1 : -1, gol = s.k === 'gol' ? s : null, cola = []
    const hin = gol && t - gol.t < 1.2 ? { y: gol.tiro.y2, z: gol.tiro.z2, f: min(1, (t - gol.t) / 0.07) * (1 - (t - gol.t) / 1.2) * (0.75 + 0.25 * cos((t - gol.t) * 22)) } : null
    for (const x of [0, LARGO]) { const cerca = porteria(g, x, hin && (x ? 1 : -1) === D ? hin : null); cola.push([POSTES[1] + 0.5, cerca]) }
    const lleva = ['lleva', 'quieto', 'tiro', 'gol', 'repe', 'vale', 'falta', 'robo', 'pase', 'sale'].includes(s.k) ? s.p : s.k === 'atrapa' || s.k === 'rebote' ? s.q : null
    for (let n = 1; n <= 10; n++) {
      const q = m.donde(n, t); if (q.y > 214) continue
      const G = m.gesto(n, t), v = Math.sqrt(q.vx * q.vx + q.vy * q.vy), p = esc(q.y), x = SX(q.x, q.y), y = sueloY(q.y); if (x < -40 || x > W + 40) continue
      const corre = v > 9 ? min(1, 0.35 + v / 95) : 0, haciaPelota = b.x > q.x ? 1 : -1, d = G && G.k !== 'fiesta' && G.k !== 'lamenta' && G.k !== 'vuela' ? G.s : abs(q.vx) > 14 ? (q.vx > 0 ? 1 : -1) : haciaPelota
      const pose = b.mano === n ? 'atrapa' : G?.k, mood = G?.k === 'fiesta' ? 'happy' : G?.k === 'lamenta' || G?.k === 'cae' || G?.k === 'tropieza' ? 'ay' : (n === lleva && s.k !== 'quieto') || G?.k === 'entrada' || G?.k === 'vuela' ? 'rabia' : 'idle'
      cola.push([q.y, () => {
        g.fillStyle = 'rgba(5,20,20,.3)'; g.beginPath(); g.ellipse(x, y, 11 * p, 4 * p, 0, 0, TAU); g.fill()
        if (n === lleva && nombres && !gol) { g.strokeStyle = '#ffd45a'; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y, 14 * p, 5.4 * p, 0, 0, TAU); g.stroke() }
        g.save(); g.translate(x, y); g.scale(p * 1.06, p * 1.06); if (G?.k === 'vuela' && G.s < 0) g.translate(0, -5)
        futbolista(g, U[n], { p: pose, k: G ? (t - G.t) / (G.f - G.t) : 0, f: q.paso / 7.4, v: corre, d, reloj, mood }); g.restore()
      }])
      if (n === lleva && nombres && (s.k !== 'gol' || t - s.t > 0.6)) cola.push([400, () => nombre(g, U[n].corto, entre(x, 28, W - 28), min(y + 11, 388), k.eq[eqDe(n)].c)])
    }
    if (m.reno && t > m.reno.t && t < m.reno.t + m.reno.d) { const w = (t - m.reno.t) / m.reno.d, R = m.reno, rx = cam + R.dir * (-250 + 500 * w), y = R.y; cola.push([y, () => { g.save(); g.translate(SX(rx, y), sueloY(y)); g.scale(R.dir * 0.82, 0.82); reno(g, R.id, 7, reloj * 13, 1, null, 0, true); g.restore() }]) }
    const tiro = s.k === 'tiro' && s.tipo !== 'penalti' ? (dt) => (t - dt > s.t ? m.pelota(t - dt) : null) : null
    cola.push([b.red ? 74 : b.mano ? m.donde(b.mano, t).y + 0.6 : b.y + 0.2, () => balon(g, b, reloj, tiro)])
    cola.sort((x, y) => x[0] - y[0]).forEach((x) => x[1]())
  }
  function clima(g, reloj, dt) {
    if (T.velo) { g.fillStyle = T.velo; g.fillRect(0, 0, W, H) }
    if (copos.length) { g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); for (const c of copos) { c[1] += (24 + c[2] * 22) * dt; c[0] += (sin(reloj + c[3]) * 9 + (T.nieve ? 26 : 0)) * dt; if (c[1] > H) { c[1] = -4; c[0] = Math.random() * W } if (c[0] > W + 4) c[0] = -4; g.moveTo(c[0] + c[2], c[1]); g.arc(c[0], c[1], c[2], 0, TAU) } g.fill() }
    for (let i = papel.length - 1; i >= 0; i--) { const p = papel[i]; p.vy += 90 * dt; p.vx *= 0.985; p.vy *= 0.985; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.w * dt; if (p.y > H + 10) { papel.splice(i, 1); continue } g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.scale(1, cos(p.a * 2.3)); g.fillStyle = p.c; g.fillRect(-3, -2, 6, 4); g.restore() }
  }
  // El público de cerca: los del grupo que hoy no juegan, animando abajo
  function banda(g, reloj, fiesta) {
    g.fillStyle = T.nieve || T.luz === 1 ? '#eef4fc' : '#2b3350'; g.beginPath(); g.moveTo(0, H); g.lineTo(0, 384); for (let x = 0; x <= W; x += 20) g.lineTo(x, 383 + sin(x * 0.07) * 2.4); g.lineTo(W, H); g.fill()
    publico.forEach((p, i) => { const x = [26, 72, W - 72, W - 26][i % 4] + floor(i / 4) * 20, h = fiesta ? abs(sin(reloj * 7 + i)) * 12 : abs(sin(reloj * 2 + i * 1.7)) * 2, c = cabeza(p.name, fiesta ? 'happy' : 'idle'), dt = cabeza(p.name, 'detras'), pon = (q) => g.drawImage(q, (CAJA[0] - 60) * 0.5, (CAJA[1] - 75) * 0.5, CAJA[2] * 0.5, CAJA[3] * 0.5), e = k.eq[i % 4 < 2 ? 1 : 2]; if (!c.lista) return; g.save(); g.translate(x, 398 - h); pon(dt); g.fillStyle = e.c; g.strokeStyle = TINTA; g.lineWidth = 1.6; g.beginPath(); g.ellipse(0, 9, 19, 15, 0, 0, TAU); g.fill(); g.stroke(); pon(c); g.fillStyle = e.c2; g.beginPath(); g.roundRect(-14, -5, 28, 6.5, 3); g.fill(); g.stroke(); g.restore() })
  }
  // Dónde está cada uno, en pequeño
  function radar(g, m, t) {
    const w = 92, h = 32, x0 = W / 2 - w / 2, y0 = H - h - 5, x = (q) => x0 + (q / LARGO) * w, y = (q) => y0 + (q / 200) * h, b = m.pelota(t)
    g.fillStyle = 'rgba(10,30,24,.78)'; g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 1; g.beginPath(); g.roundRect(x0 - 3, y0 - 3, w + 6, h + 6, 5); g.fill(); g.strokeRect(x0, y0, w, h); g.beginPath(); g.moveTo(W / 2, y0); g.lineTo(W / 2, y0 + h); g.stroke()
    for (let n = 1; n <= 10; n++) { const q = m.donde(n, t); if (q.y > 200) continue; g.fillStyle = k.eq[eqDe(n)].c; g.strokeStyle = '#000'; g.lineWidth = 0.7; g.beginPath(); g.arc(x(q.x), y(q.y), 2.7, 0, TAU); g.fill(); g.stroke() }
    g.fillStyle = '#ffe94a'; g.beginPath(); g.arc(x(entre(b.x, 0, LARGO)), y(b.y), 2.1, 0, TAU); g.fill(); g.stroke()
  }
  const cartelon = (g, txt, y, q, relleno, borde, w = 1, tope = 340) => { g.save(); g.translate(W / 2, y); g.scale(w, w); g.font = `400 ${q}px 'Lilita', system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = q * 0.24; g.strokeStyle = borde; g.strokeText(txt, 0, 0, tope); g.fillStyle = relleno; g.fillText(txt, 0, 0, tope); g.restore() }

  // Un fotograma. t: segundos desde el saque (negativo antes); m: el partido, si ya se sabe
  return function pinta(g, t, m, reloj, quieto) {
    const dt = antes == null ? 0.016 : entre(reloj - antes, 0, 0.05); antes = reloj
    if (!m || t < 0) return previa(g, t, reloj, dt, quieto)
    if (m.tanda && t > DURA + ESPERA - 1.2) return penaltis(g, m, t, reloj, quieto)
    const s = m.segDe(t), i = m.segs.indexOf(s), fiesta = ['gol', 'repe', 'vale'].includes(s.k) || (s.k === 'fin' && m.gana)
    // cámara: sigue a la pelota; se acerca en los tiros y en los goles
    let T0 = t, z = 1, bx = m.pelota(t).x, fy = 250; const D = s.e === 1 ? 1 : -1, repe = s.k === 'repe' || (s.k === 'var' && t - s.t > 0.5) ? s : null
    if (repe) { const w = (t - repe.t) / repe.d, tg = repe.tiro.f; T0 = min(tg + 0.75, tg - repe.tiro.d - 0.75 + w * (repe.tiro.d + 1.5) * 1.12); bx = m.pelota(T0).x }
    if (s.k === 'tiro' || (s.k === 'quieto' && s.penalti && t > s.t + 1)) z = 1.22
    if (s.k === 'gol') { const q = m.donde(s.p, t); if (t - s.t > 0.55) { bx = q.x; z = 1.5; fy = sueloY(q.y) - 34 } else { z = 1.3; bx = s.tiro.x2 } }
    if (s.k === 'quieto' && s.carta && t > s.t + 0.5) z = 1.2
    if (repe) { z = repe.tiro.tipo === 'porteria' ? 1.1 : 1.62; fy = 226 } if (s.k === 'fin') { bx = 300 + (m.gana ? (m.gana === 1 ? 30 : -30) : 0); z = 1.12 }
    if (s.k === 'pase' || s.k === 'lleva') bx += D * 26
    const salto = repe && foco !== repe ? 1 : 0; if (repe) { if (foco !== repe) { foco = repe; papel.length = 0 } } else if (foco) { foco = 0; cam = bx; zoom = 1 }
    const c1 = 150 / zoom + (zoom > 1.1 ? 10 : 0), kc = quieto ? 1 : salto ? 1 : min(1, dt * (s.k === 'tiro' ? 7 : 3.6)); cam += (entre(bx, c1, LARGO - c1) - cam) * kc; zoom += (z - zoom) * (salto ? 1 : min(1, dt * 4)); cam = entre(cam, 128 / zoom + 14, LARGO - 128 / zoom - 14)
    const gy = entre(fy, (H / 2) / zoom, H - (H / 2) / zoom)
    g.save(); g.translate(W / 2, H / 2); if (!quieto && s.k === 'gol' && t - s.t < 0.45) g.translate(sin(reloj * 80) * 3, cos(reloj * 70) * 3); g.scale(zoom, zoom); g.translate(-W / 2, -gy)
    campo(g, reloj, fiesta); escena(g, m, T0, repe ? T0 * 1.6 : reloj, { nombres: !repe }); if (!repe) banda(g, reloj, fiesta); g.restore()
    if (s.k === 'gol' && ultimoGol !== s) { ultimoGol = s; if (!quieto) for (let j = 0; j < 90; j++) papel.push({ x: j % 2 ? -4 : W + 4, y: 190 + Math.random() * 60, vx: (j % 2 ? 1 : -1) * (60 + Math.random() * 230), vy: -90 - Math.random() * 190, a: Math.random() * 6, w: (Math.random() - 0.5) * 12, c: [k.eq[s.e].c, k.eq[s.e].c2, '#ffd45a', '#fff'][j % 4] }) }
    clima(g, reloj, dt)
    if (!repe && s.k !== 'fin' && s.k !== 'descanso' && s.k !== 'gol') radar(g, m, t)
    // rótulos
    if (s.k === 'gol' && t - s.t > 0.3) { const w = t - s.t - 0.3, e = k.eq[s.e], pop = w < 0.25 ? 0.4 + (w / 0.25) * 0.8 : w < 0.4 ? 1.2 - ((w - 0.25) / 0.15) * 0.2 : 1 + sin(reloj * 9) * 0.025; cartelon(g, w < 0.9 ? '¡GOOOL!' : '¡GOOOOOOL!', 92, 62, '#ffd45a', '#5c1a00', pop); if (w > 0.5) { const q = suave((w - 0.5) / 0.3), y = 356, an = 264; g.save(); g.translate((1 - q) * -W, 0); g.fillStyle = 'rgba(10,16,44,.94)'; g.beginPath(); g.roundRect(W / 2 - an / 2, y - 25, an, 50, 12); g.fill(); g.fillStyle = e.c; g.beginPath(); g.roundRect(W / 2 - an / 2, y - 25, 8, 50, [12, 0, 0, 12]); g.fill(); for (const q of ['detras', 'happy']) { const c = cabeza(U[s.p].name, q); if (c.lista) g.drawImage(c, W / 2 - an / 2 - 4, y - 66, 94, 97) } g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.font = "400 25px 'Lilita', system-ui"; g.fillText(U[s.p].corto, W / 2 - an / 2 + 82, y - 8, 170); g.fillStyle = '#c8d6f5'; g.font = '800 13px system-ui'; g.fillText(`${m.minuto(s.t)}' · ${e.name}`, W / 2 - an / 2 + 82, y + 13, 172); g.restore() } }
    if (repe) {
      const w = t - repe.t, esVar = s.k === 'var'; g.fillStyle = '#080c1c'; g.fillRect(0, 0, W, 26); g.fillRect(0, H - 34, W, 34)
      if (esVar) { const v = floor(reloj * 3) % 2; g.strokeStyle = v ? '#36c8ff' : '#ffffff'; g.lineWidth = 3; for (const [x, y, a, b2] of [[14, 40, 1, 1], [W - 14, 40, -1, 1], [14, H - 48, 1, -1], [W - 14, H - 48, -1, -1]]) { g.beginPath(); g.moveTo(x + 26 * a, y); g.lineTo(x, y); g.lineTo(x, y + 26 * b2); g.stroke() } cartelon(g, w > repe.d - 0.75 ? (s.vale ? '¡GOL VÁLIDO!' : 'GOL ANULADO') : `VAR · REVISANDO${'.'.repeat(1 + (floor(reloj * 3) % 3))}`, 72, w > repe.d - 0.75 ? 42 : 27, w > repe.d - 0.75 ? (s.vale ? '#7dffb0' : '#ff8a8a') : '#fff', '#080c1c', 1) }
      g.font = "400 15px 'Lilita', system-ui"; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = floor(reloj * 2) % 2 ? '#ff4a5e' : '#7a1c2a'; g.beginPath(); g.arc(20, H - 17, 5, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.fillText(esVar ? 'SALA VAR (LA COCINA)' : 'REPETICIÓN', 32, H - 16.5)
      if (w < 0.4 || (!esVar && w > repe.d - 0.3)) { const q = w < 0.4 ? (w / 0.4) * 2 : 1 + (1 - (repe.d - w) / 0.3); g.fillStyle = k.eq[s.e].c; g.beginPath(); const x = -W * 1.3 + q * W * 1.3; g.moveTo(x - 40, 0); g.lineTo(x + W + 40, 0); g.lineTo(x + W - 20, H); g.lineTo(x - 100, H); if (w < 0.4) g.fill() }
    }
    const tj = m.tarjetas.find((q) => t >= q.t && t < q.t + 1.7); if (tj) { const w = t - tj.t, q = w < 0.2 ? w / 0.2 : 1; g.save(); g.translate(W / 2 + 104, 150); g.rotate(0.14 + (1 - q) * 1.4); g.scale(q, q); g.fillStyle = tj.k === 'roja' ? '#e8243c' : '#ffd21f'; g.strokeStyle = '#fff'; g.lineWidth = 3; g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 12; g.beginPath(); g.roundRect(-26, -36, 52, 72, 7); g.fill(); g.shadowBlur = 0; g.stroke(); for (const q of ['detras', 'ay']) { const c = cabeza(U[tj.n].name, q); if (c.lista) g.drawImage(c, -45, -60, 90, 93) } g.restore() }
    if (s.k === 'fin' && t - s.t < 2.4) cartelon(g, '¡FINAL!', 110, 58, '#ffd45a', '#5c1a00', min(1, (t - s.t) / 0.25))
    if (s.k === 'descanso') cartelon(g, 'DESCANSO', 96, 46, '#fff', '#16245a', min(1, (t - s.t) / 0.25))
    if (t < 1 || (t >= PARTE + PAUSA && t < PARTE + PAUSA + 1)) cartelon(g, t < 1 ? '¡A JUGAR!' : '2.ª PARTE', 100, 46, '#ffd45a', '#5c1a00', min(1, (t < 1 ? t : t - PARTE - PAUSA) / 0.18))
  }
  // La lona de la copa, extendida en el centro del campo mientras suena el himno
  function lona(g, reloj) {
    const p = esc(100), x = SX(300, 100), y = sueloY(100); g.save(); g.translate(x, y); g.scale(1, 0.5); g.fillStyle = '#e8edff'; g.strokeStyle = '#8fa8ff'; g.lineWidth = 3; g.beginPath(); for (let i = 0; i <= 40; i++) { const a = (i / 40) * TAU, q = 58 * p + sin(a * 6 + reloj * 5) * 1.6; g.lineTo(cos(a) * q, sin(a) * q) } g.fill(); g.stroke()
    g.fillStyle = '#5b2fd6'; for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU - PI / 2; estrella(g, cos(a) * 38 * p, sin(a) * 38 * p, 15 * p, a + PI / 2); g.fill() } g.fillStyle = '#2a1273'; estrella(g, 0, 0, 19 * p, reloj * 0.3); g.fill(); g.restore()
  }
  // Los penaltis: siempre en la misma portería, con el resto mirando desde el fondo y las bolitas de cada equipo arriba
  function penaltis(g, m, t, reloj, quieto) {
    const Q = m.tanda, i = entre(floor((t - DURA - ESPERA) / PENAL), 0, Q.tiros.length - 1), s = Q.tiros[i], w = t - s.t, fin = t >= Q.fin - 0.6, falta = w < 0
    cam = 520; zoom = quieto ? 1.12 : 1.12 + 0.14 * suave((w - 0.2) / 0.6) - 0.14 * suave((w - 1.5) / 0.6); g.save(); g.translate(W / 2, H / 2); g.scale(zoom, zoom); g.translate(-W / 2, -232)
    const dentro = s.ok && w > 1.12, celebra = fin || (dentro && w > 1.2); campo(g, reloj, celebra); const hin = dentro ? { y: s.y, z: s.z, f: min(1, (w - 1.12) / 0.07) * max(0, 1 - (w - 1.12) / 1.1) } : null, cola = [[POSTES[1] + 0.5, porteria(g, LARGO, hin)]]
    const pon = (n, x, y, op) => cola.push([y, () => { const p = esc(y), X = SX(x, y), Y = sueloY(y); g.fillStyle = 'rgba(5,20,20,.3)'; g.beginPath(); g.ellipse(X, Y, 11 * p, 4 * p, 0, 0, TAU); g.fill(); g.save(); g.translate(X, Y); g.scale(p * 1.06, p * 1.06); if (op.p === 'vuela' && op.d < 0) g.translate(0, -5); futbolista(g, U[n], { reloj, ...op }); g.restore() }])
    // quien tira coge carrerilla
    const corre = entre(w / 0.72, 0, 1), xt = 478 + 38 * suave(corre), ganan = fin ? m.pasa : 0
    pon(s.n, falta ? 478 : xt + (w > 1.3 && s.ok ? min(14, (w - 1.3) * 30) : 0), 104, w > 0.66 && w < 1.12 ? { p: 'tira', k: (w - 0.66) / 0.46, d: 1, mood: 'rabia' } : w >= 1.2 ? (s.ok ? { p: 'fiesta', d: 1, mood: 'happy' } : { p: 'lamenta', d: 1, mood: 'ay' }) : { f: corre * 9, v: corre > 0 && corre < 1 ? 0.8 : 0, d: 1, mood: 'rabia' })
    // quien para
    const v = entre((w - 0.86) / 0.5, 0, 1), yp = 100 + s.vuela * 21 * suave(v) + (w < 0.8 && !quieto ? sin(reloj * 5) * 4 : 0), para = s.res === 'parada'
    pon(s.por, 586, yp, v > 0 && w < 1.75 ? { p: 'vuela', k: min(0.8, v * 0.8 + (w > 1.36 ? 0.1 : 0)), d: s.vuela, mood: 'rabia' } : w >= 1.75 ? (s.ok ? { p: 'lamenta', d: -1, mood: 'ay' } : { p: 'fiesta', d: -1, mood: 'happy' }) : { p: 'atrapa', d: -1, mood: 'rabia' })
    // los demás, abrazados por equipos al fondo
    for (const e of [1, 2]) { let j = 0; for (let n = (e - 1) * 5 + 2; n <= e * 5; n++) { if (n === s.n) continue; const feliz = ganan ? ganan === e : w > 1.2 && (s.ok ? s.e === e : s.e !== e), triste = ganan ? ganan !== e : w > 1.2 && !feliz; pon(n, 418 + (j % 4) * 15 + (e - 1) * 6, (e === 1 ? 74 : 156) + (j % 2) * 7, { p: feliz ? 'fiesta' : triste ? 'lamenta' : null, d: 1, mood: feliz ? 'happy' : triste ? 'ay' : 'idle' }); j++ } }
    // la pelota
    const va = entre((w - 0.8) / 0.34, 0, 1), B = w < 0.8 ? { x: 522, y: 100, z: 0 } : para && w >= 1.14 ? { x: 584 - (w - 1.14) * 46, y: s.y + s.vuela * (w - 1.14) * 34, z: max(0, s.z + 26 * (w - 1.14) - 90 * (w - 1.14) ** 2) } : s.res === 'palo' && w >= 1.14 ? { x: 600 - (w - 1.14) * 80, y: s.y + (100 - s.y) * 0.5 * (w - 1.14), z: max(0, s.z + 20 * (w - 1.14) - 90 * (w - 1.14) ** 2) } : { x: 522 + 78 * va + (w > 1.14 ? min(s.ok ? 16 : 60, (w - 1.14) * 150) : 0), y: 100 + (s.y - 100) * va, z: s.ok && w > 1.14 ? max(0, s.z - 90 * (w - 1.14) ** 2) : s.z * va }
    cola.push([s.ok && w > 1.14 ? 74 : B.y + 0.3, () => balon(g, B, reloj, null)]); cola.sort((a, b) => a[0] - b[0]).forEach((x) => x[1]()); g.restore(); clima(g, reloj, 0.016)
    if (falta) { cartelon(g, 'PENALTIS', 196, 60, '#fff', '#2a1273', min(1, (t - DURA - ESPERA + 1.2) / 0.25)) } else if (!fin) nombre(g, `Tira ${U[s.n].corto}`, W / 2, 372, va ? '#fff' : '#ffd45a')
    if (w > 1.2 && w < PENAL && !fin) cartelon(g, s.ok ? '¡GOL!' : { parada: '¡PARADÓN!', fuera: '¡FUERA!', palo: '¡AL PALO!' }[s.res], 318, 44, s.ok ? '#ffd45a' : '#ff9ad5', '#2a1273', min(1, (w - 1.2) / 0.14)); if (fin) cartelon(g, k.comp === 'final' ? '¡CAMPEÓN!' : `¡PASA ${k.eq[m.pasa].abr}!`, 318, 46, '#ffd45a', '#2a1273', min(1, (t - Q.fin + 0.6) / 0.2))
    // marcador de la tanda
    g.fillStyle = 'rgba(12,6,58,.88)'; g.strokeStyle = '#8fa8ff'; g.lineWidth = 1.6; g.beginPath(); g.roundRect(70, 10, 220, 58, 13); g.fill(); g.stroke()
    for (const e of [1, 2]) { const y = 26 + (e - 1) * 26, l = Q.tiros.filter((q) => q.e === e); g.font = "400 16px 'Lilita', system-ui"; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText(k.eq[e].abr, 84, y + 1); for (let j = 0; j < 5; j++) { const q = l[j], ya = q && t > q.t + 1.16; g.fillStyle = ya ? (q.ok ? '#3ddc7a' : '#ff4a5e') : 'rgba(255,255,255,.16)'; g.strokeStyle = q && q === s && !ya ? '#ffd45a' : 'rgba(255,255,255,.5)'; g.lineWidth = q === s && !ya ? 2.6 : 1.2; g.beginPath(); g.arc(140 + j * 25, y, 8.4, 0, TAU); g.fill(); g.stroke(); if (ya) { g.strokeStyle = '#fff'; g.lineWidth = 2.2; g.beginPath(); if (q.ok) { g.moveTo(136 + j * 25, y); g.lineTo(139 + j * 25, y + 3.4); g.lineTo(144.5 + j * 25, y - 3.6) } else { g.moveTo(136.6 + j * 25, y - 3.4); g.lineTo(143.4 + j * 25, y + 3.4); g.moveTo(143.4 + j * 25, y - 3.4); g.lineTo(136.6 + j * 25, y + 3.4) } g.stroke() } } g.font = "400 21px 'Lilita', system-ui"; g.fillStyle = '#ffd45a'; g.textAlign = 'right'; g.fillText(String(l.filter((q) => q.ok && t > q.t + 1.16).length), 280, y + 1) }
  }
  // Mientras se apuesta: los diez posan en el campo y la cámara se los va enseñando. Justo antes del saque, cada equipo a su sitio
  function previa(g, t, reloj, dt, quieto) {
    const w = quieto ? 0.5 : (reloj % 24) / 24, va = t > -5; cam = va ? 300 : 300 + sin(w * TAU) * 112; const z = va ? 1.12 : 1.42; zoom += (z - zoom) * min(1, dt * 3); if (quieto) zoom = 1
    g.save(); g.translate(W / 2, 262); g.scale(zoom, zoom); g.translate(-W / 2, -250); campo(g, reloj, va && floor(reloj) % 3 === 0)
    if (T.copa && !va) lona(g, reloj)
    const cerca = [0, LARGO].map((x) => porteria(g, x))
    const orden = [3, 1, 4, 2, 5].map((x) => x - 1); for (const e of [2, 1]) orden.forEach((rol, i) => {
      const n = (e - 1) * 5 + rol + 1, x = 300 + (e === 1 ? -1 : 1) * (26 + (4 - i) * 33), y = i % 2 ? 78 : 112, p = esc(y), X = SX(x, y), Y = sueloY(y); if (X < -40 || X > W + 40) return
      g.fillStyle = 'rgba(5,20,20,.3)'; g.beginPath(); g.ellipse(X, Y, 11 * p, 4 * p, 0, 0, TAU); g.fill(); const turno = (reloj * 0.7 + n * 0.37) % 5; g.save(); g.translate(X, Y); g.scale(p * 1.06, p * 1.06); futbolista(g, U[n], { p: turno < 1 ? 'fiesta' : i % 2 ? 'posa' : null, k: 0, d: e === 1 ? 1 : -1, reloj, mood: turno < 1 ? 'happy' : 'idle' }); g.restore()
      g.font = "400 9px 'Lilita', system-ui"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 2.6; g.strokeStyle = 'rgba(10,30,20,.9)'; g.lineJoin = 'round'; g.strokeText(U[n].corto, X, Y + 9); g.fillStyle = '#fff'; g.fillText(U[n].corto, X, Y + 9)
    })
    cerca.forEach((f) => f()); banda(g, reloj, false); g.restore(); clima(g, reloj, dt)
  }
}
export { DURA }
