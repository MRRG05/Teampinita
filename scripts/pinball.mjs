// Juega partidas de Piñaball sin pantalla, con manos de distinto nivel, para saber cuánto duran y cuántos puntos se hacen:
// node scripts/pinball.mjs [partidas]. Con eso se eligen los escalones de premio de src/pinball/premios.js.
import { Mesa } from '../src/pinball/mesa.js'
import { ESCALONES, veces } from '../src/pinball/premios.js'

// tino: segundos de error al darle; falla: veces que ni llega
export const MANOS = { novato: { tino: 0.05, falla: 0.22 }, normal: { tino: 0.03, falla: 0.1 }, bueno: { tino: 0.016, falla: 0.04 } }
const gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(6.283 * Math.random())
export function robot(mesa, mano) {
  const plan = [null, null]
  return () => {
    const m = mesa, b0 = m.enMuelle
    if (b0 && !b0.auto) { if (!m.cargando) { m.meta = 0.25 + Math.random() * 0.75; m.carga(true) } else if (m.tirador >= m.meta) m.carga(false) }
    for (const i of [0, 1]) {
      const q = plan[i]
      if (q) { if (m.t >= q[0] && !q[2]) { m.pala(i, true); q[2] = 1 } if (m.t >= q[1]) { m.pala(i, false); plan[i] = null } continue }
      for (const p of [m.palas[i], m.palas[i + 2]]) for (const b of m.bolas) {
        if (plan[i] || b.muelle || b.rail != null || b.hoyo != null || b.noria || b.golpe != null || b.vy < -20 || b.y < p.y - 60 || b.y > p.y + 40) continue
        const d = (b.x - p.x) * p.lado, vd = b.vx * p.lado
        if (d < -6 || d > p.l + 14) continue
        const ty = p.y + Math.sin(p.a) * d - 17, falta = Math.max(0, (ty - b.y) / Math.max(60, b.vy)), dd = d + vd * falta
        if (falta > 0.12 || dd < 14) continue
        if (Math.random() < mano.falla) { plan[i] = [m.t + 9, m.t + 0.3, 0]; continue }
        const punto = 20 + Math.random() * 40, tarda = vd > 20 ? Math.min(0.25, Math.max(0, (punto - dd) / vd)) : 0
        const t = m.t + Math.max(0, falta + tarda - 0.012 + gauss() * mano.tino); plan[i] = [t, t + 0.16, 0]
      }
    }
  }
}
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
