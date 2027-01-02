// Lo que hace el servidor con una mesa de Piñapoly: empezarla y aplicar cada jugada, con su reloj. Sin red ni base de datos: eso está en
// supabase/functions/pinapoly (motor.js sale de aquí con «npm run motor:pinapoly»).
import { acabaTiempo, espera, jugar, nueva, orden, piensa, vivos } from './reglas.js'

// Segundos para cada cosa. Con «turnos con calma», el doble. En las subastas pujan todos a la vez: cada puja deja PUJA segundos para subirla
export const PLAZO = { tirar: 40, comprar: 30, fin: 45, deuda: 90, subasta: 12 }, PUJA = 7
const DORMIDA = 180000 // si nadie mira en este rato después de cumplirse un plazo, la partida se para sola
// Quién juega en automático: 1 = solo lo que se espera ahora, 2 = lleva dos turnos sin aparecer, 3 = se ha ido
const no = (t) => { throw new Error(t) }

// Lo que hace el móvil por quien no está: lo justo. No construye, no puja y no cambia nada
function prudente(S, j, k) {
  if (k === 'tirar') return { k: 'tirar' }
  if (k === 'fin') return { k: 'terminar' }
  return piensa(S, j) // comprar o juntar para una deuda
}
const publica = ({ pilas, mazos, ...S }) => S
const plazoDe = (k, op, ahora, pasos) => ahora + (PLAZO[k] || 40) * 1000 * (op.calma ? 2 : 1) + 2500 + Math.min(20000, pasos * 450)
const paso = (m, S, ev, meta, mazos) => {
  const fin = S.gana != null, { mazos: _, ...s } = S
  return { estado: fin ? 'fin' : 'viva', s, pub: publica(S), ev, meta: fin ? { ...meta, plazo: null, pausa: null } : meta, ganan: fin ? orden(S).map((j) => S.J[j].id) : null }
}

export function estrena(m, pid, mazos, ahora, rnd = Math.random) {
  if (m.estado !== 'sala') no('Esa partida ya ha empezado')
  if (m.host !== pid) no('La empieza quien abrió la mesa')
  if (m.gente.length < 2) no('Hacen falta dos personas')
  const S = nueva({ gente: m.gente, mazos, op: { bote: !!m.op.bote, libre: 1 } }, rnd)
  return paso(m, S, [{ k: 'empieza', j: 0 }, { k: 'turno', j: 0 }], { plazo: plazoDe('tirar', m.op, ahora, 10), pausa: null, acaba: m.op.min ? ahora + m.op.min * 60000 : null, auto: {}, faltas: {} })
}

// m: la mesa como la da mn_carga. Devuelve lo que hay que guardar, o null si no hay nada que hacer
export function resuelve(m, pid, a, mazos, ahora, rnd = Math.random) {
  if (m.estado !== 'viva') no('Esa partida no ha empezado')
  let S = { ...m.s, mazos }, ev = [], { plazo, pausa, acaba } = m.meta
  const auto = { ...m.meta.auto }, faltas = structuredClone(m.meta.faltas || {}), yo = S.J.findIndex((p) => p.id === pid), antes = espera(S), antesSub = S.sub?.c, ident = (j) => S.J[j].id
  if (yo < 0) no('No juegas en esta mesa')
  const corre = (j, x) => {
    const ronda = S.ronda, r = jugar(S, j, x, rnd); S = r.S; ev.push(...r.ev)
    if (acaba && S.gana == null && S.ronda > ronda && ahora >= acaba) { const f = acabaTiempo(S); S = f.S; ev.push(...f.ev) }
  }
  const despierta = () => { if (pausa) { if (acaba) acaba += ahora - pausa; pausa = null } }
  const martillo = () => corre(vivos(S)[0], { k: 'martillo' })
  let nuevo = false // ¿empieza a contar otra vez el reloj?
  if (a.k === 'reloj') {
    if (pausa || ahora < plazo - 400) return null
    if (ahora - plazo > DORMIDA) { pausa = plazo; ev.push({ k: 'pausa', j: yo, solo: true }) }
    else if (antes.k === 'subasta') martillo()
    else {
      const id = ident(antes.j), f = faltas[id] || { n: 0 }
      if (f.r !== S.ronda) faltas[id] = { n: f.n + 1, r: S.ronda }
      auto[id] = Math.max(auto[id] || 0, (faltas[id] || f).n >= 2 ? 2 : 1); ev.push({ k: 'tarda', j: antes.j, n: auto[id] })
    }
  } else if (a.k === 'pausa') { if (pausa) return null; pausa = ahora; ev.push({ k: 'pausa', j: yo }) }
  else if (a.k === 'sigue') { if (!pausa) return null; despierta(); nuevo = true; for (const id in auto) if (auto[id] < 3 || +id === pid) { delete auto[id]; delete faltas[id] } ev.push({ k: 'sigue', j: yo }) }
  else if (a.k === 'vuelvo') { if (!auto[pid]) return null; delete auto[pid]; delete faltas[pid]; if (pausa) { despierta(); nuevo = true } ev.push({ k: 'vuelve', j: yo }) }
  else if (a.k === 'deja') { auto[pid] = 3; ev.push({ k: 'seva', j: yo }) }
  else {
    if (pausa) no('La partida está en pausa')
    if (a.k === 'martillo') no('Eso no se puede hacer')
    if (a.k === 'puja' && antes.k === 'subasta' && ahora > plazo + 600) martillo() // ha llegado tarde
    else { const { d: _, ...x } = a; corre(yo, x) } // los dados los tira el servidor
    delete auto[pid]; delete faltas[pid]
    nuevo = antes.j === yo || ev.some((e) => (e.k === 'trato' || e.k === 'rechaza') && (e.f.j === antes.j || e.f.a === antes.j))
  }
  // Los que no están juegan seguidos, hasta que le toque a alguien que sí esté
  if (!pausa) for (let n = 0; n < 90 && S.gana == null; n++) {
    const v = vivos(S)
    if (v.every((j) => auto[ident(j)] === 3)) { const f = acabaTiempo(S); S = f.S; ev.push(...f.ev); break } // se han ido todos
    if (v.every((j) => (auto[ident(j)] || 0) >= 2)) { pausa = ahora; ev.push({ k: 'pausa', j: yo, solo: true }); break }
    if (S.sub) { const q = S.sub.l.find((j) => (auto[ident(j)] || 0) >= 2 && j !== S.sub.de); if (q == null) break; corre(q, { k: 'fuera' }); continue } // quien no está, no puja
    const o = v.find((j) => auto[ident(j)] === 3 && S.of.some((f) => f.a === j)), e = o != null ? { j: o, k: 'oferta' } : espera(S), id = ident(e.j), q = auto[id]
    if (!q) break
    let x = q === 3 ? piensa(S, e.j, rnd) : prudente(S, e.j, e.k)
    if (!x || x.k === 'oferta') x = { k: e.k === 'tirar' ? 'tirar' : 'terminar' }
    corre(e.j, x)
    if (q === 1 && espera(S).j !== e.j) delete auto[id]
  }
  const e = espera(S)
  if (!pausa && S.gana == null) {
    if (a.k === 'puja' && S.sub && S.sub.c === antesSub) plazo = ahora + PUJA * 1000 * (m.op.calma ? 1.7 : 1) + 500
    else if (nuevo || e.j !== antes.j || e.k !== antes.k || S.sub?.c !== antesSub || a.k === 'reloj') plazo = plazoDe(e.k, m.op, ahora, ev.length)
  }
  return paso(m, S, ev, { plazo, pausa, acaba, auto, faltas })
}
