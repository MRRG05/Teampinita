// El mapa sale solo de los datos: cada zona es un punto con nombre, tipo y valor, y aquí se reparte el terreno entre ellas.
// Dos zonas son vecinas si se tocan. Las calles son el hueco que queda entre zona y zona.
// x/y son las del dibujo: lo que se ve en el móvil y lo que usa scripts/tablero para pintar la maqueta.
export const W = 620, H = 400, CALLE = 5.5

// Se queda con la parte del polígono que está más cerca de a que de b, dejando un margen m
function corta(pol, a, b, m = 0) {
  const dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy), mx = (a.x + b.x) / 2 - (dx / l) * m, my = (a.y + b.y) / 2 - (dy / l) * m
  const lado = (p) => (p[0] - mx) * dx + (p[1] - my) * dy, out = []
  pol.forEach((p, i) => {
    const q = pol[(i + 1) % pol.length], lp = lado(p), lq = lado(q)
    if (lp <= 0) out.push(p)
    if ((lp < 0 && lq > 0) || (lp > 0 && lq < 0)) { const t = lp / (lp - lq); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]) }
  })
  return out
}
const marco = (m) => [[m, m], [W - m, m], [W - m, H - m], [m, H - m]]

// Esquinas redondeadas: lista de puntos lista para dibujar o para levantar en 3D
export function redondea(pol, r = 15, n = 6) {
  const q = pol.filter((p, i) => { const a = pol[(i + pol.length - 1) % pol.length]; return Math.hypot(p[0] - a[0], p[1] - a[1]) > 2 })
  return q.flatMap((p, i) => {
    const a = q[(i + q.length - 1) % q.length], b = q[(i + 1) % q.length], la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]), ra = Math.min(r, la * 0.45), rb = Math.min(r, lb * 0.45)
    const u = [p[0] + ((a[0] - p[0]) / la) * ra, p[1] + ((a[1] - p[1]) / la) * ra], v = [p[0] + ((b[0] - p[0]) / lb) * rb, p[1] + ((b[1] - p[1]) / lb) * rb]
    return Array.from({ length: n + 1 }, (_, k) => { const t = k / n, s = 1 - t; return [s * s * u[0] + 2 * s * t * p[0] + t * t * v[0], s * s * u[1] + 2 * s * t * p[1] + t * t * v[1]] })
  })
}
const traza = (l) => `M${l.map((u) => `${u[0].toFixed(1)} ${u[1].toFixed(1)}`).join('L')}Z`

export function creaMapa(zonas) {
  const pol = zonas.map((a) => zonas.reduce((p, b) => (a === b ? p : corta(p, a, b)), marco(0)))
  const vec = zonas.map(() => []), cruces = []
  pol.forEach((p, i) => p.forEach((u, k) => {
    const v = p[(k + 1) % p.length], mx = (u[0] + v[0]) / 2, my = (u[1] + v[1]) / 2
    if (u[0] > 6 && u[0] < W - 6 && u[1] > 6 && u[1] < H - 6 && !cruces.some((c) => Math.hypot(c[0] - u[0], c[1] - u[1]) < 9)) cruces.push(u)
    if (Math.hypot(u[0] - v[0], u[1] - v[1]) < 12) return // un roce de esquina no cuenta
    const di = Math.hypot(mx - zonas[i].x, my - zonas[i].y)
    const j = zonas.findIndex((z, n) => n !== i && Math.abs(Math.hypot(mx - z.x, my - z.y) - di) < 0.01)
    if (j >= 0 && !vec[i].includes(j)) vec[i].push(j)
  }))
  const borde = zonas.map((a) => redondea(zonas.reduce((p, b) => (a === b ? p : corta(p, a, b, CALLE)), marco(CALLE))))
  return { zonas, vec, borde, cruces, d: borde.map(traza), base: [0, 1].map((e) => zonas.findIndex((z) => z.base === e)) }
}
// Lo que abarca la imagen del tablero, con el marco. El mapa va tumbado: ellas a la izquierda y ellos a la derecha
export const VISTA = { x: -16, y: -16, w: W + 32, h: H + 32 }
// El nombre con su artículo, si lo lleva: «el Metro»
export const la = (z) => (z.a ? `${z.a} ${z.n}` : z.n)
