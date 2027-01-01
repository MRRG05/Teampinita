// Juega partidas de Piñaball sin pantalla, con manos de distinto nivel, para saber cuánto duran y cuántos puntos se hacen:
// node scripts/pinball.mjs [partidas]. Con eso se eligen los escalones de premio de src/pinball/premios.js.
import { MANOS, robot } from '../src/pinball/bot.js'
import { Mesa } from '../src/pinball/mesa.js'
import { ESCALONES, veces } from '../src/pinball/premios.js'

export function partida(mano, avisa) {
  const cuenta = {}, m = new Mesa((q, d) => { cuenta[q] = (cuenta[q] || 0) + 1; avisa?.(q, d, m) }), r = robot(m, mano)
  while (!m.fin && m.t < 900) { r(); m.avanza(0.008) }
  return { p: m.puntos, t: m.t, cuenta, fin: m.fin }
}
if (process.argv[1]?.endsWith('scripts/pinball.mjs')) {
  const n = +process.argv[2] || 40
  for (const [k, mano] of Object.entries(MANOS)) {
    const l = Array.from({ length: n }, () => partida(mano)), p = l.map((x) => x.p).sort((a, b) => a - b), q = (f) => p[Math.min(n - 1, Math.floor(f * n))], tot = {}
    l.forEach((x) => Object.entries(x.cuenta).forEach(([a, c]) => { tot[a] = (tot[a] || 0) + c / n }))
    console.log(k, 'puntos', [0.1, 0.25, 0.5, 0.75, 0.9, 0.99].map(q).join(' '), '| segundos', Math.round(l.reduce((a, x) => a + x.t, 0) / n), '| sin acabar', l.filter((x) => !x.fin).length, '| vuelve', Math.round((100 * p.reduce((a, x) => a + veces(x), 0)) / n) + '%', ESCALONES.map((e) => Math.round((100 * p.filter((x) => x >= e.p).length) / n) + '%').join(' '))
    if (process.argv[3]) console.log(Object.entries(tot).map(([a, c]) => `${a}:${c.toFixed(1)}`).join(' '))
  }
}
