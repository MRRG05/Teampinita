// Reglas de Sudokupiña que usan la pantalla, el ensayo y la fábrica de sudokus. Un tablero son 81 números seguidos, por filas; 0 = vacía.
export const TODAS = Array.from({ length: 81 }, (_, i) => i)
export const FILA = (i) => (i / 9) | 0, COL = (i) => i % 9, CUADRO = (i) => ((i / 27) | 0) * 3 + (((i % 9) / 3) | 0)
export const GRUPOS = [CUADRO, FILA, COL].flatMap((f) => Array.from({ length: 9 }, (_, n) => TODAS.filter((i) => f(i) === n)))
export const VECINAS = TODAS.map((i) => TODAS.filter((j) => j !== i && (FILA(i) === FILA(j) || COL(i) === COL(j) || CUADRO(i) === CUADRO(j))))

export const leer = (s) => Array.from(s, Number)
// Casillas con un número repetido en su fila, su columna o su cuadro
export const repetidas = (g) => new Set(TODAS.filter((i) => g[i] && VECINAS[i].some((j) => g[j] === g[i])))
// Con todo lleno y nada repetido está bien resuelto: solo tiene una solución
export const resuelto = (g) => !g.includes(0) && !repetidas(g).size
// Filas, columnas y cuadros que se acaban de completar al rellenar la casilla i
export const cerrados = (g, i) => GRUPOS.filter((u) => u.includes(i) && new Set(u.map((j) => g[j])).size === 9 && u.every((j) => g[j]))

export const tiempo = (s) => { const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = String(s % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${x}` : `${m}:${x}` }

// Lo que llevo relleno se guarda en el móvil, por si se cierra la app a medias. notas: un número por casilla, con un bit por cada posible
const clave = (id) => `tp_sudoku_${id}`
export function guardado(id, day, pistas) {
  try {
    const x = JSON.parse(localStorage.getItem(clave(id)))
    if (x.day === day && x.pistas === pistas && x.g.length === 81 && x.notas.length === 81) return { g: x.g, notas: x.notas }
  } catch {}
  return { g: leer(pistas), notas: Array(81).fill(0) }
}
export const guarda = (id, day, pistas, t) => { try { localStorage.setItem(clave(id), JSON.stringify({ day, pistas, ...t })) } catch {} }
