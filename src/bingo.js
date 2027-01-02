import { MOTES } from './bingoMotes'

// Bingo en directo. El servidor decide el orden de las bolas, comprueba los cartones y paga; con las bolas y la hora, cada móvil saca aquí lo demás.
export const mote = (n) => MOTES[n]
// Cuántas bolas han salido en el momento t (ms). La misma cuenta que bg_van en la base de datos: han salido `base`, la siguiente sale en t0
// y, si alguien ha cantado, el bombo se para en para_at
export function van(j, t) {
  const x = j.para_at ? Math.min(t, +new Date(j.para_at)) : t, t0 = +new Date(j.t0)
  return x < t0 ? j.base : Math.min(90, j.base + 1 + Math.floor((x - t0) / 1000 / j.secs))
}
export const saleA = (j, i) => +new Date(j.t0) + (i - j.base - 1) * j.secs * 1000 // cuándo sale la bola i, si aún no había salido al empezar el tramo
export const PENA = 5 // bolas sin poder cantar por una falsa alarma
// Colores de las bolas, por decenas: [claro, color, oscuro]
export const COLOR = [['#fff3b0', '#ffc62e', '#b57600'], ['#ff9aa5', '#e3273f', '#860b1f'], ['#9fd0ff', '#2f7fe0', '#123f86'], ['#a5f0c0', '#22a862', '#0a5a30'], ['#dcb8ff', '#8a44d8', '#451a80'], ['#ffc99a', '#f5781f', '#954008'], ['#a6f3f0', '#14a7a5', '#065757'], ['#ffb3dc', '#e8408f', '#861649'], ['#d9dde8', '#6b7690', '#2f3850']]
export const decena = (n) => Math.min(8, Math.floor(n / 10))
export const filas = (nums) => [0, 1, 2].map((f) => nums.slice(f * 9, f * 9 + 9))

// Con qué bola completa cada cartón su línea y su bingo (99 = con las que han salido, todavía no)
export function repaso(cartas, bolas) {
  const pos = {}
  bolas.forEach((x, i) => { pos[x] = i + 1 })
  return cartas.map((x) => { const fs = filas(x.nums).map((ns) => Math.max(...ns.filter(Boolean).map((n) => pos[n] || 99))); return { ...x, linea: Math.min(...fs), bingo: Math.max(...fs) } })
}
// El resumen del final, cuando ya se saben todos los cartones: quién ganó, cuánto tardó en verlo y quién lo tenía y no se dio cuenta
export function resumen(j) {
  const voces = j.cantos.flatMap((c) => c.voces || []), deQue = (que) => voces.filter((v) => v.que === que && v.gana).map((v) => v.p)
  const bingo = deQue('bingo'), linea = j.dada ? deQue('linea') : bingo, cs = repaso(j.cartas, j.bolas), tenia = (p, k) => Math.min(...cs.filter((c) => c.p === p).map((c) => c[k]))
  const mira = (que, ganan, bola) => j.gente.map((g) => ({ p: g.id, que, tenia: tenia(g.id, que), bola, gana: ganan.includes(g.id), tarde: voces.some((v) => v.p === g.id && v.que === que && v.ok && !v.gana) })).filter((x) => x.tenia <= (bola || 90) && !(x.gana && x.tenia >= bola)).sort((a, b) => a.tenia - b.tenia)
  return { bingo, linea, falsas: voces.filter((v) => v.ok === false).map((v) => v.p), despistes: [...mira('bingo', bingo, j.cantado), ...mira('linea', linea, j.dada || j.cantado)] }
}
export const sinRepetir = (xs) => [...new Set(xs)]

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
