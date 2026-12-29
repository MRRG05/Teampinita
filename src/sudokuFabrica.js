import { GRUPOS, TODAS, VECINAS } from './sudoku.js'

// Fabrica sudokus al azar: los de cada día (scripts/sudokus.mjs) y los del ensayo.
// Dificultad normal, igual todos los días: siempre hay una casilla que sale por lógica directa (es el único número que cabe en ella, o la única
// casilla donde cabe ese número), sin técnicas de experto ni probar a ciegas, pero no basta con mirar los cuadros de 3x3.
const mezcla = (a) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]] } return b }
const caben = (g, i) => { const v = new Set(VECINAS[i].map((j) => g[j])); return [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((n) => !v.has(n)) }

// Cuántas soluciones tiene (para de contar en `tope`). Con `azar`, prueba los números en desorden: así sale un tablero lleno al azar.
export function soluciones(g, tope = 2, azar = false) {
  const t = [...g]; let n = 0, sol = null
  const sigue = () => {
    let mejor = null, i = -1
    for (const k of TODAS) if (!t[k]) { const c = caben(t, k); if (!mejor || c.length < mejor.length) { mejor = c; i = k; if (c.length < 2) break } }
    if (!mejor) { n++; sol ||= [...t]; return n >= tope }
    for (const v of azar ? mezcla(mejor) : mejor) { t[i] = v; if (sigue()) return true }
    t[i] = 0
    return false
  }
  sigue()
  return { n, sol }
}

// Lo resuelve como una persona, por tandas: en cada una, todas las casillas que se ven sin más. `solo` limita a los cuadros de 3x3.
export function tandas(g, solo = false) {
  const t = [...g], r = []
  while (t.includes(0)) {
    const c = t.map((v, i) => (v ? [] : caben(t, i))), pon = new Map()
    if (!solo) c.forEach((x, i) => { if (x.length === 1) pon.set(i, x[0]) })
    for (const u of solo ? GRUPOS.slice(0, 9) : GRUPOS) for (let n = 1; n <= 9; n++) { const d = u.filter((i) => c[i].includes(n)); if (d.length === 1) pon.set(d[0], n) }
    if (!pon.size) return null
    pon.forEach((n, i) => { t[i] = n }); r.push(pon.size)
  }
  return r
}

export function normal() {
  for (;;) {
    const { sol } = soluciones(Array(81).fill(0), 1, true), g = [...sol]
    let pistas = 81
    for (const i of mezcla(TODAS.slice(0, 41))) { // de dos en dos, para que el dibujo salga simétrico
      const j = 80 - i, a = g[i], b = g[j]
      if (pistas <= 31) break
      g[i] = g[j] = 0
      if (tandas(g)) pistas -= i === j ? 1 : 2; else { g[i] = a; g[j] = b }
    }
    const t = pistas <= 32 && tandas(g)
    if (t && t.length >= 7 && t.length <= 9 && Math.min(...t.slice(0, -2)) >= 3 && !tandas(g, true) && soluciones(g).n === 1) return { pistas: g.join(''), sol: sol.join('') }
  }
}
