import { MOTES } from './bingoMotes'

// Bingo en directo. El servidor decide el orden de las bolas y paga; con las bolas, los cartones y la hora, cada móvil saca aquí lo demás.
export const PAUSA = 12 // segundos de fiesta tras la línea
export const ARRANQUE = 4 // de starts_at a la primera bola
export const mote = (n) => MOTES[n]
// Segundos desde starts_at hasta que sale la bola i (la primera es la 1). La misma cuenta que bg_t en la base de datos
export const cuando = (i, secs, linea) => ARRANQUE + (i - 1) * secs + (linea && i > linea ? PAUSA : 0)
// Colores de las bolas, por decenas: [claro, color, oscuro]
export const COLOR = [['#fff3b0', '#ffc62e', '#b57600'], ['#ff9aa5', '#e3273f', '#860b1f'], ['#9fd0ff', '#2f7fe0', '#123f86'], ['#a5f0c0', '#22a862', '#0a5a30'], ['#dcb8ff', '#8a44d8', '#451a80'], ['#ffc99a', '#f5781f', '#954008'], ['#a6f3f0', '#14a7a5', '#065757'], ['#ffb3dc', '#e8408f', '#861649'], ['#d9dde8', '#6b7690', '#2f3850']]
export const decena = (n) => Math.min(8, Math.floor(n / 10))
export const filas = (nums) => [0, 1, 2].map((f) => nums.slice(f * 9, f * 9 + 9))

// Con qué bola completa cada cartón su línea y su bingo (99 = con las que se saben, todavía no)
export function repaso(cartas, bolas) {
  const pos = {}
  bolas.forEach((x, i) => { pos[x] = i + 1 })
  const ult = (ns) => Math.max(...ns.filter(Boolean).map((x) => pos[x] || 99))
  const c = cartas.map((x) => { const fs = filas(x.nums).map(ult); return { ...x, fs, linea: Math.min(...fs), bingo: Math.max(...fs) } })
  const min = (k) => { const m = Math.min(...c.map((x) => x[k])); return m < 99 ? m : null }
  const linea = min('linea'), bingo = min('bingo')
  return { cartas: c, linea, bingo, deLinea: linea ? c.filter((x) => x.linea === linea) : [], deBingo: bingo ? c.filter((x) => x.bingo === bingo) : [] }
}
// Cuántos le faltan a un cartón, para la línea (su mejor fila) o para el bingo
export function faltan(nums, fuera, paraBingo) {
  const f = filas(nums).map((r) => r.filter((x) => x && !fuera.has(x)).length)
  return paraBingo ? f[0] + f[1] + f[2] : Math.min(...f)
}
export const sinRepetir = (cs) => [...new Set(cs.map((x) => x.p))]

// Un cartón de los de siempre, para el ensayo (los de verdad los hace bg_carton en la base de datos)
export function nuevoCarton() {
  const saca = (a, n) => a.map((x) => [Math.random(), x]).sort((x, y) => x[0] - y[0]).slice(0, n).map((x) => x[1])
  let f
  do { f = [0, 1, 2].map(() => saca([0, 1, 2, 3, 4, 5, 6, 7, 8], 5)) } while (new Set(f.flat()).size < 9)
  const r = Array(27).fill(0)
  for (let c = 0; c < 9; c++) {
    const hs = [0, 1, 2].filter((i) => f[i].includes(c)), de = c ? c * 10 : 1, a = c === 8 ? 90 : c * 10 + 9
    saca(Array.from({ length: a - de + 1 }, (_, i) => de + i), hs.length).sort((x, y) => x - y).forEach((x, i) => { r[hs[i] * 9 + c] = x })
  }
  return r
}
