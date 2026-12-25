// Simula partidas enteras de QuintoWar con el motor de verdad, para reequilibrar las cifras.
// node scripts/simula-zonas.mjs [--partidas 60] [--turnos 50] [--semilla 1] [--contenido x.json] [cifra=valor ...]   (p. ej. dadosBarrio=1 bonoDefensa=0 topeApoyo=2)
import fs from 'node:fs'
import { piensa } from '../src/zonas/bot.js'
import { CIFRAS } from '../src/zonas/config.js'
import demo from '../src/zonas/contenidoDemo.js'
import { creaMapa } from '../src/zonas/mapa.js'
import { nueva, orden, resuelve } from '../src/zonas/reglas.js'
const A = process.argv.slice(2), op = (n, d) => { const i = A.indexOf('--' + n); return i < 0 ? d : A[i + 1] }, n = +op('partidas', 60), turnos = +op('turnos', 50), cambios = A.filter((x) => x.includes('='))
for (const x of cambios) { const [k, v] = x.split('='); if (!(k in CIFRAS)) throw new Error(`No existe la cifra ${k}`); CIFRAS[k] = v === 'true' ? true : v === 'false' ? false : +v }
const T = op('contenido') ? JSON.parse(fs.readFileSync(op('contenido'), 'utf8')) : demo, M = creaMapa(T.zonas)
let s = +op('semilla', 1) * 7919
const rnd = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
const x = { tur: 0, bat: 0, asalto: 0, asaltoGana: 0, sinDados: 0, cambian: 0, choque: 0, g: [0, 0], cuarto: [0, 0], mitad: [0, 0], vuelcos: 0, dif: 0, pts: 0, hunde: 0, vuelve: 0, ord: { mover: 0, vigilar: 0, apoyar: 0, exprimir: 0, atacar: 0 }, cortados: 0, deBase: 0, dis: 0, dados: 0, vip: 0 }
for (let p = 0; p < n; p++) {
  let S = nueva(M, T.gente), antes = 0, h = null; const lid = {}
  for (let t = 1; t <= turnos; t++) {
    const planes = [0, 1].map((e) => piensa(S, M, e, rnd, { ruido: 0.2, vueltas: 3 })), r = resuelve(S, M, planes, rnd), N = r.S
    x.tur++; x.bat += r.batallas.length
    for (const j of S.J) x.ord[orden(planes[j.eq], j.id).k]++
    for (const a of r.apoyos) { x.cortados += a.cortado; x.deBase += M.zonas[S.pos[a.j]].base != null }
    for (const b of r.batallas) { x.dados = Math.max(x.dados, b.A.length, b.D.length); if (b.choque) x.choque++; else { x.asalto++; x.asaltoGana += b.gana } }
    x.sinDados += r.libres.filter((l) => l.dueno != null).length; x.cambian += M.zonas.filter((_, z) => S.o[z] != null && N.o[z] !== S.o[z]).length; x.dis += r.cobro[0].distritos.length + r.cobro[1].distritos.length
    const Z = N.o.filter((o) => o === 0).length - N.o.filter((o) => o === 1).length, d = Math.sign(N.pts[0] - N.pts[1])
    if (d && antes && d !== antes) x.vuelcos++; if (d) antes = d
    if (t === turnos >> 2) lid.cuarto = d; if (t === turnos >> 1) lid.mitad = d
    if (!h && Math.abs(Z) >= 6 && t <= turnos - 10) h = { t, e: Math.sign(Z) }; else if (h && !h.ya && t <= h.t + 10 && Math.sign(Z) === -h.e) h.ya = 1
    S = N
  }
  const d = Math.sign(S.pts[0] - S.pts[1]); if (d) x.g[d > 0 ? 0 : 1]++
  for (const k of ['cuarto', 'mitad']) if (lid[k] && d) { x[k][1]++; x[k][0] += lid[k] === d }
  x.dif += Math.abs(S.pts[0] - S.pts[1]); x.pts += (S.pts[0] + S.pts[1]) / 2; if (h) { x.hunde++; x.vuelve += !!h.ya }
}
const pc = (a, b = 1) => `${b ? Math.round((100 * a) / b) : 0} %`, k = (a) => (a / x.tur).toFixed(1), o = Object.values(x.ord).reduce((a, b) => a + b)
console.log(`${cambios.join(' ') || 'cifras de config.js'} · ${n} partidas de ${turnos} turnos
  por turno: ${k(x.bat)} batallas (${k(x.choque)} choques en zona vacía), ${k(x.sinDados)} zonas del rival tomadas sin dados, ${k(x.cambian)} zonas que cambian de dueño, ${k(x.dis)} distritos completos
  con dados, gana quien ataca ${pc(x.asaltoGana, x.asalto)}; dados en un bando, ${x.dados} como mucho
  ganan ellas ${x.g[0]}, ellos ${x.g[1]}; puntos ${(x.pts / n).toFixed(0)}, diferencia ${(x.dif / n).toFixed(0)}; cambia el primero ${(x.vuelcos / n).toFixed(1)} veces
  quien va primero gana al final: a un cuarto ${pc(...x.cuarto)} (67 % sería azar), a mitad ${pc(...x.mitad)} (75 %); con 6 zonas menos se pone por delante en 10 turnos ${x.vuelve} de ${x.hunde}
  órdenes: ${Object.entries(x.ord).map(([a, b]) => `${a} ${pc(b, o)}`).join(', ')}; apoyos cortados ${pc(x.cortados, x.ord.apoyar)}, desde la base ${pc(x.deBase, x.ord.apoyar)}`)
