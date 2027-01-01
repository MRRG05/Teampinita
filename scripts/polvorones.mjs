// Juega partidas de Pólvora y polvorones sin pantalla, máquina contra máquina, para medir: node scripts/polvorones.mjs [partidas] [mapa|todos] [nivel A] [nivel B] [cuántos por equipo]
import { createServer } from 'vite'
const srv = await createServer({ server: { middlewareMode: true, hmr: false, ws: false, watch: null }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } })
const { Partida, DT } = await srv.ssrLoadModule('/src/polvorones/motor.js'), { Robot } = await srv.ssrLoadModule('/src/polvorones/ia.js'), { TODOS } = await srv.ssrLoadModule('/src/polvorones/datos.js')
const [n = 6, mapa = 'todos', a = 'normal', b = 'normal', por = 3] = process.argv.slice(2), tot = { gana: [0, 0, 0], agua: 0, turnos: 0, tiempo: 0, armas: {}, pasmados: 0 }
for (let i = 0; i < +n; i++) {
  const t0 = Date.now(), g = [...TODOS].map((k) => [(Math.sin((i + 1) * 99 + TODOS.indexOf(k) * 13.7) * 1e4) % 1, k]).sort((x, y) => x[0] - y[0]).map((x) => x[1])
  const j = new Partida({ mapa: mapa === 'todos' ? ['pinos', 'mesa', 'playa'][i % 3] : mapa, semilla: 1000 + i, equipos: [{ gente: g.slice(0, +por), robot: a }, { gente: g.slice(7, 7 + +por), robot: b }] })
  const R = [new Robot(j, a), new Robot(j, b)], u = {}; R.forEach((q) => { q.deUnTiron = 1 }); let muertos = 0, dano = 0, tiros = 0, secos = 0
  while (j.fase !== 'fin' && j.t < 3000) { R[j.turno]?.tick(DT); j.tick(); for (const e of j.ev) { if (e.t === 'agua') muertos++; if (e.t === 'pupa') dano += e.n; if (e.t === 'tira') { u[e.k] = (u[e.k] || 0) + 1; tiros++ } } j.ev.length = 0; for (const c of j.gente) if (!Number.isFinite(c.x + c.y + c.vida)) throw Error('número roto ' + c.k) }
  tot.gana[j.gana ?? 2]++; tot.agua += muertos; tot.turnos += j.n; tot.tiempo += j.t; if (j.t >= 3000) tot.pasmados++; for (const k in u) tot.armas[k] = (tot.armas[k] || 0) + u[k]
  console.log(`${j.k} #${i}: gana ${j.gana} · ronda ${j.ronda} · ${(j.t / 60).toFixed(1)} min · ${tiros} tiros, ${dano} de daño, ${muertos} al agua · ${Date.now() - t0} ms${j.t >= 3000 ? ' · NO ACABA fase ' + j.fase : ''}`)
}
console.log(JSON.stringify(tot))
await Promise.race([srv.close(), new Promise((r) => setTimeout(r, 400))]); process.exit(0)
