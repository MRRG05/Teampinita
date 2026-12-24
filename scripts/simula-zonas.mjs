// Simula partidas de la conquista para ver si los dos equipos están igualados.
// node scripts/simula-zonas.mjs [contenido.json] [partidas] [turnos] [semilla]
import fs from 'node:fs'
import demo from '../src/zonas/contenidoDemo.js'
import { creaMapa } from '../src/zonas/mapa.js'
import { nueva, piensa, resuelve } from '../src/zonas/reglas.js'
const [archivo, n = 200, turnos = 15, azar = 7] = process.argv.slice(2)
const T = archivo && archivo !== '-' ? JSON.parse(fs.readFileSync(archivo, 'utf8')) : demo, M = creaMapa(T.zonas)
let s = +azar
const rnd = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
const g = [0, 0, 0], pts = [0, 0]; let bat = 0, exito = 0, lib = 0, choque = 0, vuelcos = 0, remonta = 0, dif = 0, tur = 0, sin = 0, mant = 0, nad = 0, dz = 0, sigue = 0, medio = 0
for (let p = 0; p < n; p++) {
  let S = nueva(M, T.gente), antes = 0, mitad = 0
  for (let t = 0; t < turnos; t++) {
    const r = resuelve(S, M, [piensa(S, M, 0, rnd, { ruido: 0.25 }), piensa(S, M, 1, rnd, { ruido: 0.25 })], rnd); S = r.S; tur++
    bat += r.batallas.length; lib += r.libres.length; if (!r.batallas.length) sin++; mant += r.cobro[0].pts + r.cobro[1].pts; nad += S.o.filter((o) => o == null).length
    for (const b of r.batallas) if (b.dueno == null) choque++; else exito += b.gana
    const Z = S.o.filter((o) => o === 0).length - S.o.filter((o) => o === 1).length; dz += Math.abs(Z); if (t === (turnos >> 1)) medio = Math.sign(Z); if (t === turnos - 1) sigue += medio * Math.sign(Z)
    const d = Math.sign(S.pts[0] - S.pts[1]); if (d && antes && d !== antes) vuelcos++; if (d) antes = d
    if (t === turnos >> 1) mitad = d
  }
  const d = Math.sign(S.pts[0] - S.pts[1]); g[d > 0 ? 0 : d < 0 ? 1 : 2]++; if (mitad && d && mitad !== d) remonta++
  dif += Math.abs(S.pts[0] - S.pts[1]); pts[0] += S.pts[0]; pts[1] += S.pts[1]
}
const pc = (x) => `${(100 * x).toFixed(1)} %`
console.log(`ganan ellas ${pc(g[0] / n)}, ellos ${pc(g[1] / n)}, empate ${pc(g[2] / n)}; puntos ${pts.map((x) => (x / n).toFixed(1)).join(' - ')}, diferencia media ${(dif / n).toFixed(1)}`)
console.log(`por turno: ${(bat / tur).toFixed(2)} batallas (${pc(choque / bat)} en zona de nadie), ${(lib / tur).toFixed(2)} capturas sin pelea, ${(mant / tur / 2).toFixed(1)} puntos por mantener; gana quien ataca ${pc(exito / (bat - choque))}; turnos sin batalla ${pc(sin / tur)}`)
console.log(`cambios de líder ${(vuelcos / n).toFixed(1)}, remontadas ${pc(remonta / n)}, zonas de nadie ${(nad / tur).toFixed(1)}`)
console.log(`diferencia media de zonas ${(dz / tur).toFixed(1)}; quien manda a mitad sigue mandando al final: ${pc(0.5 + sigue / n / 2)}`)
