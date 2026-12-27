// Lo que hace el servidor con la partida de verdad: estrenarla y resolver cada turno. Sin red ni base de datos: eso está en
// supabase/functions/quintowar. El mapa es el de la muestra: los nombres de verdad cambian, pero no la forma ni lo que da cada zona.
import { gasta, piensa } from './bot.js'
import demo from './contenidoDemo.js'
import { creaMapa } from './mapa.js'
import { junta, lider, loQueVe, nueva, paraVer, pega, resuelve } from './reglas.js'

export const MAPA = creaMapa(demo.zonas)
const lideres = (S) => [0, 1].map((e) => lider(S, e).id)

// jugadores: [{ id, name }] de la app. Quien no esté se queda sin dueño y su ficha se mueve sola
export function estrena(jugadores, rnd = Math.random) {
  const S = nueva(MAPA, demo.gente, rnd); S.manda = [0, 1].map(() => Math.floor(rnd() * 24)) // quién empieza liderando, a suertes
  return { s: S, vistas: [0, 1].map((e) => ({ S: paraVer(S, e), hist: [] })), gente: S.J.map((j) => (j.extra ? null : jugadores.find((p) => p.name === j.name)?.id ?? null)), lideres: lideres(S) }
}
// ordenes: [{ j, o }], primero las que ha dado cada persona a su ficha. ap: los recursos de cada equipo, o null si nadie los puso
export function juega(S, ordenes, ap, vistas, rnd = Math.random) {
  const planes = [0, 1].map((e) => {
    const p = junta(S, MAPA, e, ordenes, ap[e]); let x = piensa(S, MAPA, e, rnd, { plan: p, vueltas: 2 })
    if (!ap[e]) x = gasta(S, MAPA, x, e, rnd)
    return pega(S, MAPA, x, e) ? p : x
  }), r = resuelve(S, MAPA, planes, rnd)
  return { s: r.S, planes, r: { batallas: r.batallas, libres: r.libres, apoyos: r.apoyos, cobro: r.cobro }, vistas: [0, 1].map((e) => ({ S: paraVer(r.S, e), hist: [...(vistas?.[e]?.hist || []), loQueVe(S, planes, r, e)].slice(-2) })), lideres: lideres(r.S) }
}
