// Por dónde van las piñatas. Los puntos de cada mapa (datos.js), unidos en curva y medidos: x, y y dirección cada 4 unidades.
import { MAPAS } from './datos'

export const ANCHO = 720, ALTO = 1000, CAMINO = 33, CUERPO = 27 // medio ancho del camino y radio que ocupa cada compañero
const { min, max, hypot, atan2, floor } = Math

function mide(p) {
  const q = [p[0], ...p, p[p.length - 1]], fino = []
  for (let i = 1; i < q.length - 2; i++) for (let j = 0; j < 24; j++) {
    const t = j / 24, [a, b, c, d] = [q[i - 1], q[i], q[i + 1], q[i + 2]]
    fino.push([0, 1].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t)))
  }
  fino.push(p[p.length - 1])
  const xs = [], ys = []; let falta = 0
  for (let i = 1; i < fino.length; i++) { const [x0, y0] = fino[i - 1], [x1, y1] = fino[i], l = hypot(x1 - x0, y1 - y0); while (falta <= l) { xs.push(x0 + ((x1 - x0) * falta) / l); ys.push(y0 + ((y1 - y0) * falta) / l); falta += 4 } falta -= l }
  const as = xs.map((_, i) => atan2(ys[min(i + 2, ys.length - 1)] - ys[max(i - 2, 0)], xs[min(i + 2, xs.length - 1)] - xs[max(i - 2, 0)]))
  return { xs, ys, as, largo: (xs.length - 1) * 4 }
}
const hechos = new Map(), una = (k, f) => { if (!hechos.has(k)) hechos.set(k, f()); return hechos.get(k) }
export const camino = (mapa) => una(mapa, () => MAPAS[mapa].vias.map(mide))
// La ruta de las que vuelan: derechas al árbol, sin pisar el camino
export const aire = (mapa) => una(`${mapa}~`, () => MAPAS[mapa].aire.map(mide))
export function punto(via, d, o = {}) {
  const i = min(max(d / 4, 0), via.xs.length - 1), j = floor(i), k = min(j + 1, via.xs.length - 1), t = i - j
  o.x = via.xs[j] + (via.xs[k] - via.xs[j]) * t; o.y = via.ys[j] + (via.ys[k] - via.ys[j]) * t; o.a = via.as[j]
  return o
}
// Distancia de un sitio al camino, y por dónde cae
export function alCamino(mapa, x, y) {
  let m = { l: 1e9 }
  camino(mapa).forEach((v, via) => { for (let i = 0; i < v.xs.length; i += 2) { const l = hypot(v.xs[i] - x, v.ys[i] - y); if (l < m.l) m = { l, via, d: i * 4 } } })
  return m
}
