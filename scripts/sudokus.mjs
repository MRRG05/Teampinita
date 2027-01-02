// Saca el SQL con los sudokus de Sudokupiña: node scripts/sudokus.mjs 2026-12-28 40 > /tmp/sudokus.sql
// Son al azar cada vez. El repositorio es público: el resultado NO se sube, se carga a mano en la tabla sudokus.
import { normal } from '../src/sudokuFabrica.js'

const [desde, n = 30] = process.argv.slice(2), dia = new Date(`${desde}T12:00:00Z`)
if (isNaN(dia)) { console.error('Uso: node scripts/sudokus.mjs <primer día, 2026-12-28> [cuántos]'); process.exit(1) }
const filas = Array.from({ length: +n }, (_, k) => { const s = normal(); return `  ('${new Date(+dia + k * 864e5).toISOString().slice(0, 10)}', '${s.pistas}', '${s.sol}')` })
console.log(`insert into sudokus(day, pistas, sol) values\n${filas.join(',\n')}\non conflict (day) do nothing;`)
