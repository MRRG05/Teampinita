// Juega Piñatazo solo, para medir la dificultad: node scripts/pinatazo.mjs [partidas] [mapa] [dificultad] [listo|normal|torpe] [tope de oleadas] [sin: sin jefes]. EXTRA=1: con más caramelos
import { createServer } from 'vite'
const srv = await createServer({ server: { middlewareMode: true, hmr: false, ws: false, watch: null }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } })
const { Partida } = await srv.ssrLoadModule('/src/pinatazo/motor.js'), { camino, aire } = await srv.ssrLoadModule('/src/pinatazo/camino.js')
const { juega } = await srv.ssrLoadModule('/src/pinatazo/bot.js')
const [n = 3, mapa = 'pinos', dif = 'normal', nivel = 'normal', tope = 40, sin] = process.argv.slice(2)
console.log('camino', camino(mapa).map((v) => v.largo), 'aire', aire(mapa).map((v) => v.largo))
const por = {} // la curva: por oleada, regalos que se pierden de media, hasta dónde llega la que más se acerca (100 = al árbol) y caramelos sin gastar
for (let i = 0; i < +n; i++) {
  const t0 = Date.now(), p = new Partida({ mapa, dif, semilla: i + 1, jefes: sin !== 'sin' }), r = juega(p, { nivel, tope: +tope, extra: +process.env.EXTRA || 0 })
  console.log(`${mapa} ${dif} ${nivel} #${i + 1}: oleada ${p.ola} ${p.atasco ? 'ATASCO' : p.fin || 'viva'} · regalos ${p.vidas} · caramelos ${p.$} · ${Math.round(p.t / 60)} min a x1 · ${Date.now() - t0} ms`); for (const o of r.olas) (por[o.n] ||= []).push(o)
  if (+n < 3) { console.log(r.olas.map((o) => `${o.n}:${o.vidas}${o.pierde ? `(-${o.pierde})` : ''} $${o.$} ${o.s}s`).join('  ')); console.log(p.equipo.map((c) => `${c.k} ${c.a}-${c.b}${c.cafes ? `+${c.cafes}c` : ''} capas ${Math.round(c.rotas)}`).join(' | ')) }
}
const media = (l, f) => Math.round(l.reduce((a, o) => a + (f(o) || 0), 0) / l.length)
console.log('\ncurva:', Object.entries(por).map(([k, l]) => `${k}: llegan al ${media(l, (o) => o.lejos)} %${media(l, (o) => o.pierde) ? `, pierde ${media(l, (o) => o.pierde)}` : ''}, sobran ${media(l, (o) => o.$)}`).join(' | '))
console.log('\njuntas en el mapa, como mucho:', Object.entries(por).filter(([k]) => k % 5 === 0 || k > 40).map(([k, l]) => `${k}: ${Math.max(...l.map((o) => o.juntas || 0))} en ${media(l, (o) => o.s)} s`).join(' | '))
// hasta dónde llega cada jefe antes de caer, en cada partida. ¡!: ha llegado al árbol
console.log('\njefes:', Object.entries(por).filter(([, l]) => l.some((o) => Object.keys(o.jefes || {}).length)).map(([k, l]) => `${k}: ${[...new Set(l.flatMap((o) => Object.keys(o.jefes)))].map((j) => `${j} ${l.map((o) => (o.jefes[j] === 999 ? '¡!' : o.jefes[j])).join(' ')}`).join(' · ')}`).join('\n       '))
await Promise.race([srv.close(), new Promise((r) => setTimeout(r, 400))]); process.exit(0)
