// Simula partidas de la conquista para ver si los dos equipos están igualados.
// node scripts/simula-zonas.mjs [contenido.json] [partidas] [turnos por equipo] [semilla]
import fs from 'node:fs'
import demo from '../src/zonas/contenidoDemo.js'
import { creaMapa } from '../src/zonas/mapa.js'
import { lanza, nueva, piensa } from '../src/zonas/reglas.js'
const [archivo, n = 1000, rondas = 15, azar = 7] = process.argv.slice(2)
const T = archivo && archivo !== '-' ? JSON.parse(fs.readFileSync(archivo, 'utf8')) : demo, M = creaMapa(T.zonas)
let semilla = +azar
const rnd = () => { semilla = (semilla + 0x6d2b79f5) | 0; let t = Math.imul(semilla ^ (semilla >>> 15), 1 | semilla); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
M.zonas.forEach((z, i) => console.log(z.n.padEnd(18), M.vec[i].map((v) => M.zonas[v].n).join(', ')))

for (const empieza of [0, 1]) {
  const g = [0, 0, 0], pts = [0, 0], zon = [0, 0]; let bat = 0, exito = 0, cap = 0, vuelcos = 0, dif = 0, cuesta = 0, guarda = 0, tur = 0, quieto = 0
  for (let p = 0; p < n; p++) {
    let S = nueva(M, T.gente, { empieza }), antes = 0, mitad = 0
    for (let t = 0; t < rondas * 2; t++) {
      const r = lanza(S, M, piensa(S, M, rnd), rnd); S = r.S; tur++
      bat += r.batallas.length; if (!r.batallas.length) quieto++
      for (const b of r.batallas) { if (b.gana) exito++; if (b.dueno != null) { guarda++; if (b.gana) cap++ } }
      const s = Math.sign(S.pts[0] - S.pts[1]); if (s && antes && s !== antes) vuelcos++; if (s) antes = s
      if (t === rondas - 1) mitad = s
    }
    const s = Math.sign(S.pts[0] - S.pts[1]); g[s > 0 ? 0 : s < 0 ? 1 : 2]++
    if (mitad && s && mitad !== s) cuesta++
    dif += Math.abs(S.pts[0] - S.pts[1]); for (const e of [0, 1]) { pts[e] += S.pts[e]; zon[e] += S.o.filter((o, i) => o === e && M.zonas[i].base == null).length }
  }
  const pc = (x) => `${(100 * x).toFixed(1)} %`
  console.log(`\nEmpiezan ${T.equipos[empieza]}: ganan ${T.equipos[0]} ${pc(g[0] / n)}, ${T.equipos[1]} ${pc(g[1] / n)}, empate ${pc(g[2] / n)}`)
  console.log(`  puntos medios ${pts.map((x) => (x / n).toFixed(1)).join(' - ')}, diferencia media ${(dif / n).toFixed(1)}, zonas al final ${zon.map((x) => (x / n).toFixed(1)).join(' - ')}`)
  console.log(`  batallas por turno ${(bat / tur).toFixed(2)}, gana quien ataca ${pc(exito / bat)} (contra el rival ${pc(cap / guarda)}), turnos sin batalla ${pc(quieto / tur)}`)
  console.log(`  cambios de líder por partida ${(vuelcos / n).toFixed(1)}, remontadas desde la mitad ${pc(cuesta / n)}`)
}
