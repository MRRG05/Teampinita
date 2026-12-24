// El mapa sale solo de los datos: cada zona es un punto con nombre, tipo y valor, y aquí se reparte el terreno entre ellas.
// Dos zonas son vecinas si se tocan. Cambiar o añadir zonas es editar la lista, sin dibujar nada.
export const W = 360, H = 420
const BORDE = [[14, 26], [90, 8], [182, 12], [276, 7], [348, 24], [353, 130], [347, 212], [354, 300], [346, 396], [270, 412], [178, 408], [84, 413], [12, 394], [7, 290], [13, 208], [6, 120]]

// Se queda con la parte del polígono que está más cerca de a que de b
function corta(pol, a, b) {
  const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, nx = b.x - a.x, ny = b.y - a.y
  const lado = (p) => (p[0] - mx) * nx + (p[1] - my) * ny, out = []
  pol.forEach((p, i) => {
    const q = pol[(i + 1) % pol.length], lp = lado(p), lq = lado(q)
    if (lp <= 0) out.push(p)
    if ((lp < 0 && lq > 0) || (lp > 0 && lq < 0)) { const t = lp / (lp - lq); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]) }
  })
  return out
}
const clave = (p) => `${Math.round(p[0])},${Math.round(p[1])}`
const azar = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ (h >>> 15), 2246822519); h ^= h >>> 13; return ((h >>> 0) % 10000) / 10000 } }

// Frontera irregular: el mismo par de esquinas da siempre la misma línea, así que las dos zonas encajan
function quiebra(p, q) {
  const del = clave(p) < clave(q), [a, b] = del ? [p, q] : [q, p], r = azar(clave(a) + clave(b))
  let l = [a, b]
  for (let k = 0; k < 3; k++) {
    l = l.flatMap((u, i) => {
      if (i === l.length - 1) return [u]
      const v = l[i + 1], dx = v[0] - u[0], dy = v[1] - u[1], d = (r() - 0.5) * 0.3
      return [u, [(u[0] + v[0]) / 2 - dy * d, (u[1] + v[1]) / 2 + dx * d]]
    })
  }
  return del ? l : l.reverse()
}

export function creaMapa(zonas) {
  const pol = zonas.map((a) => zonas.reduce((p, b) => (a === b ? p : corta(p, a, b)), BORDE))
  const vec = zonas.map(() => [])
  pol.forEach((p, i) => p.forEach((u, k) => {
    const v = p[(k + 1) % p.length], mx = (u[0] + v[0]) / 2, my = (u[1] + v[1]) / 2
    if (Math.hypot(u[0] - v[0], u[1] - v[1]) < 9) return // un roce de esquina no cuenta
    const di = Math.hypot(mx - zonas[i].x, my - zonas[i].y)
    const j = zonas.findIndex((z, n) => n !== i && Math.abs(Math.hypot(mx - z.x, my - z.y) - di) < 0.01)
    if (j >= 0 && !vec[i].includes(j)) vec[i].push(j)
  }))
  const d = pol.map((p) => `M${p.flatMap((u, k) => quiebra(u, p[(k + 1) % p.length]).slice(0, -1)).map((u) => `${u[0].toFixed(1)} ${u[1].toFixed(1)}`).join('L')}Z`)
  return { zonas, vec, d, base: [0, 1].map((e) => zonas.findIndex((z) => z.base === e)) }
}
