// Por dónde ataca cada uno. Una zona es una lista de trozos del mapa y una piñata está dentro si toca alguno:
// la zona que se dibuja es exactamente la que pega. Salen de s.forma, s.rango, s.ancho, s.abre, s.largo y s.brazos (giros de cada trozo).
import { CAMINO, alCamino, camino } from './camino'

const { PI, cos, sin, hypot, atan2, abs, min, max, asin, round } = Math, TAU = PI * 2
export const ALZA = 12 // los ataques salen un poco por encima de los pies
// gira: se puede orientar. n: cómo se cuenta en la ficha
export const FORMAS = {
  linea: { n: 'En línea recta', gira: 1 }, pasillo: { n: 'En línea recta hasta el final del mapa', gira: 1 }, abanico: { n: 'En abanico', gira: 1 }, lazo: { n: 'En lazo, ida y vuelta', gira: 1 },
  circulo: { n: 'En círculo' }, barrido: { n: 'Barriendo media vuelta', gira: 1 }, tramo: { n: 'Un tramo del camino' }, cruz: { n: 'En cruz', gira: 1 }, pajarita: { n: 'Hacia los dos lados', gira: 1 },
  anillo: { n: 'En anillo: de cerca no llega' }, todo: { n: 'En todo el mapa' }, aspa: { n: 'En aspa', gira: 1 }, corazon: { n: 'En corazón' }, puerta: { n: 'En su puerta del camino' }, nada: { n: 'No ataca' },
}
const trozo = (t, x, y, g, o) => ({ t, x, y, g, c: cos(g), s: sin(g), ...o })

export function zona(mapa, s, x, y0, dir = 0) {
  const y = y0 - ALZA, brazos = (f) => (s.brazos || [0]).map((q) => f(dir + q))
  switch (s.forma) {
    case 'linea': case 'pasillo': case 'cruz': case 'aspa': return brazos((g) => trozo('franja', x, y, g, { a: s.rango, w: s.ancho }))
    case 'abanico': case 'barrido': case 'pajarita': return brazos((g) => trozo('cono', x, y, g, { ap: s.abre, de: 0, a: s.rango }))
    case 'circulo': case 'anillo': return [trozo('cono', x, y, 0, { ap: PI, de: s.hueco || 0, a: s.rango })]
    case 'lazo': return brazos((g) => trozo('ovalo', x + (cos(g) * s.rango) / 2, y + (sin(g) * s.rango) / 2, g, { a: s.rango / 2, b: s.ancho }))
    case 'corazon': return [trozo('corazon', x, y + 6, 0, { a: s.rango / 1.14 })]
    case 'tramo': case 'puerta': { // el trozo de camino que tiene más a mano
      const q = alCamino(mapa, x, y0); if (q.l > PEGADO) return []
      const v = camino(mapa)[q.via], ps = []; for (let i = round(max(0, q.d - s.largo) / 4), j = round(min(v.largo, q.d + s.largo) / 4); ; i = min(j, i + 3)) { ps.push([v.xs[i], v.ys[i]]); if (i === j) break }
      return [{ t: 'tramo', ps, w: CAMINO + 2, x, y, via: q.via, d: q.d }]
    }
    case 'todo': return [{ t: 'todo', x, y }]
    default: return []
  }
}
export const PEGADO = 105 // quien trabaja en el camino tiene que estar al lado

export function dentro(z, x, y, r = 0) {
  for (const p of z) {
    if (p.t === 'todo') return true
    if (p.t === 'tramo') { const q = (p.w + r) ** 2; for (const [a, b] of p.ps) if ((a - x) ** 2 + (b - y) ** 2 < q) return true; continue }
    const dx = x - p.x, dy = y - p.y, u = dx * p.c + dy * p.s, v = dy * p.c - dx * p.s
    if (p.t === 'franja') { if (u > -r && u < p.a + r && abs(v) < p.w + r) return true } else if (p.t === 'ovalo') { if ((u / (p.a + r)) ** 2 + (v / (p.b + r)) ** 2 < 1) return true } else if (p.t === 'corazon') { const k = p.a + r * 0.9, X = dx / k, Y = -dy / k, q = X * X + Y * Y - 1; if (q * q * q - X * X * Y * Y * Y < 0) return true } else {
      const l = hypot(u, v); if (l > p.a + r || l < p.de - r) continue
      if (p.ap >= PI || l <= r || abs(atan2(v, u)) < p.ap + asin(min(1, r / l))) return true
    }
  }
  return false
}

// Puntos del camino, para saber cuánto cubre una zona
const mapas = new Map()
export function muestras(mapa) { if (!mapas.has(mapa)) mapas.set(mapa, camino(mapa).flatMap((v) => { const l = []; for (let i = 15; i < v.xs.length - 4; i += 4) l.push([v.xs[i], v.ys[i]]); return l })); return mapas.get(mapa) }
export const cubre = (mapa, z) => { let n = 0; for (const [x, y] of muestras(mapa)) if (dentro(z, x, y, 8)) n++; return n }
// Hacia dónde le conviene mirar: donde más camino pille
export function mejorDir(mapa, s, x, y) {
  if (!FORMAS[s.forma]?.gira) return 0
  let m = 0, mv = -1
  for (let i = 0; i < 24; i++) { const g = ((i - 11) * PI) / 12, n = cubre(mapa, zona(mapa, s, x, y, g)); if (n > mv) { mv = n; m = g } }
  for (const q of [-1, 1]) { const g = m + (q * PI) / 24, n = cubre(mapa, zona(mapa, s, x, y, g)); if (n > mv) { mv = n; m = g } }
  return m
}
export const norma = (a) => { a %= TAU; return a > PI ? a - TAU : a < -PI ? a + TAU : a }

// ---------- dibujarla ----------
// Los trozos en un Path2D; los tramos de camino van aparte, porque son un trazo gordo
function silueta(z) {
  const p = new Path2D()
  for (const q of z) {
    if (q.t === 'franja') { const nx = -q.s * q.w, ny = q.c * q.w, fx = q.x + q.c * (q.a - q.w * 0.6), fy = q.y + q.s * (q.a - q.w * 0.6); p.moveTo(q.x + nx, q.y + ny); p.lineTo(fx + nx, fy + ny); p.quadraticCurveTo(q.x + q.c * (q.a + q.w * 0.5), q.y + q.s * (q.a + q.w * 0.5), fx - nx, fy - ny); p.lineTo(q.x - nx, q.y - ny); p.closePath() }
    else if (q.t === 'cono') { if (q.ap >= PI) { p.moveTo(q.x + q.a, q.y); p.arc(q.x, q.y, q.a, 0, TAU); p.closePath(); if (q.de) { p.moveTo(q.x + q.de, q.y); p.arc(q.x, q.y, q.de, 0, TAU, true); p.closePath() } } else { p.moveTo(q.x, q.y); p.arc(q.x, q.y, q.a, q.g - q.ap, q.g + q.ap); p.closePath() } }
    else if (q.t === 'ovalo') { p.moveTo(q.x + q.c * q.a, q.y + q.s * q.a); p.ellipse(q.x, q.y, q.a, q.b, q.g, 0, TAU); p.closePath() }
    else if (q.t === 'corazon') p.addPath(corazon(q.x, q.y, q.a))
  }
  return p
}
// El contorno sale de la misma cuenta que usa dentro()
const LATE = Array.from({ length: 64 }, (_, i) => { const g = (i / 64) * TAU, X = cos(g), Y = -sin(g); let a = 0.3, b = 1.7; for (let k = 0; k < 22; k++) { const r = (a + b) / 2, q = r * r - 1; if (q * q * q - r ** 5 * X * X * Y * Y * Y < 0) a = r; else b = r } return [X * a, -Y * a] })
export function corazon(x, y, a) { const p = new Path2D(); LATE.forEach(([X, Y], i) => p[i ? 'lineTo' : 'moveTo'](x + X * a, y + Y * a)); p.closePath(); return p }
// Borde limpio alrededor de toda la zona y relleno claro. c: un lienzo vacío, ya a escala del mapa
export function pintaZona(c, z, borde, fuerza = 0.2) {
  const sil = silueta(z), tr = z.filter((q) => q.t === 'tramo').map((q) => { const p = new Path2D(); q.ps.forEach(([x, y], i) => p[i ? 'lineTo' : 'moveTo'](x, y)); return [p, q.w] })
  c.lineJoin = 'round'; c.lineCap = 'butt'; c.strokeStyle = c.fillStyle = borde
  c.lineWidth = 6; c.stroke(sil); c.fill(sil); for (const [p, w] of tr) { c.lineWidth = w * 2 + 6; c.stroke(p) }
  c.globalCompositeOperation = 'destination-out'; c.globalAlpha = 1 - fuerza; c.fill(sil); for (const [p, w] of tr) { c.lineWidth = w * 2; c.stroke(p) }
  c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; return sil
}
// El dibujito de cada forma, para las cartas: 24 × 24, con el compañero en el punto
export function icono(c, forma, col = '#ffc21a') {
  const S = { linea: { rango: 19, ancho: 2.6 }, pasillo: { rango: 40, ancho: 4 }, abanico: { rango: 18, abre: 0.62 }, lazo: { rango: 18, ancho: 5.500 }, circulo: { rango: 9.500 }, barrido: { rango: 13, abre: 1.400 }, cruz: { rango: 10.500, ancho: 3.200, brazos: [0, PI / 2, PI, -PI / 2] }, pajarita: { rango: 11, abre: 0.5, brazos: [0, PI] }, anillo: { rango: 11, hueco: 5.500 }, aspa: { rango: 13.500, ancho: 1.700, brazos: [0.78, 2.36, -0.78, -2.36] }, corazon: { rango: 10 } }[forma]
  const centro = { linea: [-9, 0], pasillo: [-12, 0], abanico: [-9, 0], lazo: [-9, 0], barrido: [0, 6] }[forma] || [0, 0]
  c.lineJoin = c.lineCap = 'round'
  if (S) { const z = zona(null, { forma, ...S }, centro[0], centro[1] + ALZA, forma === 'barrido' ? -PI / 2 : 0); if (forma === 'corazon') z[0].y -= 5; c.fillStyle = col; c.save(); c.beginPath(); c.rect(-12, -12, 24, 24); c.clip(); c.fill(silueta(z)); c.restore() }
  if (forma === 'tramo' || forma === 'puerta') { c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 6; c.beginPath(); c.moveTo(-11, -4); c.quadraticCurveTo(0, -9, 11, -4); c.stroke(); c.strokeStyle = col; c.beginPath(); if (forma === 'tramo') { c.moveTo(-6, -6); c.quadraticCurveTo(0, -8, 6, -6) } else { c.moveTo(-1.500, -6.800); c.lineTo(1.500, -6.800) } c.stroke() }
  if (forma === 'todo') { c.fillStyle = col; c.beginPath(); c.roundRect(-10, -10, 20, 20, 4); c.fill() }
  const [x, y] = forma === 'tramo' || forma === 'puerta' ? [0, 6] : centro; c.beginPath(); c.arc(max(-8.500, x), y, 3.400, 0, TAU); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = '#2a1420'; c.lineWidth = 1.800; c.stroke()
}
