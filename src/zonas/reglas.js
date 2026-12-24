// Motor de QuintoWar: funciones puras, sin pantalla ni base de datos, para usarlas igual en el móvil, en el servidor y en el simulador.
// S = partida. Los dos equipos planean a la vez y en secreto; resuelve() comprueba los dos planes y los descubre juntos.
// Las cifras están en config.js y las pruebas en reglas.test.js (npm run test:zonas).
import { CIFRAS as C } from './config.js'

export const RECURSOS = ['comida', 'alcohol', 'energia', 'transporte']
export const APOYOS = ['comida', 'alcohol', 'energia'] // los que se gastan en una batalla
export const PODER = {
  carga: 'Suma 1 a su dado cuando ataca',
  escudo: 'Suma 1 a su dado cuando defiende',
  repite: 'Si saca un 1, vuelve a tirar',
  desempate: 'Si ataca, el empate es vuestro. Y si gana por 0 o 1, roba un recurso',
  salta: 'Puede moverse dos zonas',
  cosecha: 'Si no se mueve, su zona da un recurso más',
  cura: 'Si pierde, se va a una zona vuestra de al lado y no a la base',
  minimo: 'Su dado nunca baja de 3',
}
export const ASES = { doble: ['Doble o nada', 'Su dado cuenta doble este turno'], humano: ['Escudo humano', 'Si su grupo pierde, nadie vuelve a la base'] }
const REFUERZOS = [['Muñeco de nieve', 'muneco'], ['Reno', 'reno'], ['Elfo', 'elfo'], ['Pingüino', 'pinguino']]
export const otro = (e) => 1 - e

// Al equipo pequeño se le suman refuerzos hasta igualar, con las ventajas que le falten
export function reparte(gente) {
  const J = gente.map(([name, eq, pod], id) => ({ id, name, eq, pod })), n = [0, 1].map((e) => J.filter((j) => j.eq === e))
  const e = n[0].length < n[1].length ? 0 : 1, tiene = n[e].map((j) => j.pod), faltan = n[otro(e)].map((j) => j.pod).filter((p) => !tiene.includes(p)).sort((a, b) => (a === 'cura') - (b === 'cura'))
  for (let k = 0; n[e].length + k < n[otro(e)].length; k++) J.push({ id: J.length, name: REFUERZOS[k % 4][0], extra: REFUERZOS[k % 4][1], eq: e, pod: faltan[k] })
  return J
}
// as: turno desde el que cada persona puede usar su as
export function nueva(M, gente) {
  const J = reparte(gente), uno = () => Object.fromEntries(RECURSOS.map((r) => [r, C.salida]))
  return { turno: 1, J, pos: J.map((j) => M.base[j.eq]), o: M.zonas.map((z) => z.base ?? null), pts: [0, 0], rec: [uno(), uno()], manda: [0, 0], as: J.map(() => 1) }
}
export const suyos = (S, e) => S.J.filter((j) => j.eq === e)
export const personas = (S, e) => suyos(S, e).filter((j) => !j.extra) // los refuerzos no mandan ni votan
export const en = (S, z, e = null) => S.J.filter((j) => S.pos[j.id] === z && (e == null || j.eq === e))
export const lider = (S, e) => { const p = personas(S, e); return p[S.manda[e] % p.length] }
export const distrito = (M, di) => M.zonas.map((_, z) => z).filter((z) => M.zonas[z].di === di)
export const completo = (S, M, di, e) => distrito(M, di).every((z) => S.o[z] === e)
export const tieneAs = (S, j) => !S.J[j].extra && S.turno >= S.as[j]

// ---------- plan ----------
// ord: { persona: { k: 'mover', z } | { k: 'apoyar', z } | { k: 'exprimir' } }. Sin orden, vigila su zona. ap: { zona: { comida: 1, … } }. as: { persona: 'doble' | 'humano' }. fijo: quien vigila porque así se ha decidido
export const planVacio = () => ({ ord: {}, ap: {}, as: {}, fijo: {} })
export const orden = (plan, j) => plan.ord[j] || { k: 'vigilar' }
export const destino = (S, plan, j) => (plan.ord[j]?.k === 'mover' ? plan.ord[j].z : S.pos[j])
// A dónde puede moverse alguien: { zona: 'pie' | 'bus' }. La base del otro equipo no se pisa, y en transporte solo se va a zonas
export function destinos(S, M, j) {
  const p = S.J[j], a = S.pos[j], no = M.base[otro(p.eq)], D = { [a]: 'pie' }
  for (let k = 0; k < (p.pod === 'salta' ? 2 : 1); k++) for (const y of Object.keys(D)) for (const z of M.vec[y]) if (z !== no) D[z] = 'pie'
  M.zonas.forEach((q, z) => { if (q.base == null && !D[z]) D[z] = 'bus' })
  delete D[a]; return D
}
export const apoyables = (S, M, j) => (M.zonas[S.pos[j]].base != null && !C.apoyoBase ? [] : M.vec[S.pos[j]].filter((z) => M.zonas[z].base == null))
export const puedeExprimir = (S, M, j) => M.zonas[S.pos[j]].base == null && S.o[S.pos[j]] === S.J[j].eq
export const enBus = (S, M, plan) => Object.entries(plan.ord).filter(([j, o]) => o.k === 'mover' && destinos(S, M, +j)[o.z] === 'bus').length
export function gasto(S, M, plan) {
  const g = { comida: 0, alcohol: 0, energia: 0, transporte: enBus(S, M, plan) }
  for (const x of Object.values(plan.ap)) for (const r of APOYOS) if (x[r]) g[r]++
  return g
}
// Zonas de otro (o de nadie) a las que va gente: { zona: [personas] }
export function ataques(S, plan, e) {
  const A = {}
  for (const j of suyos(S, e)) { const z = destino(S, plan, j.id); if (S.o[z] !== e) (A[z] ||= []).push(j.id) }
  return A
}
// Devuelve el motivo si el plan no vale
export function pega(S, M, plan, e) {
  const esZona = (z) => M.zonas[z] && M.zonas[z].base == null
  for (const [j, o] of Object.entries(plan.ord)) {
    if (S.J[j]?.eq !== e) return 'Esa persona no es de tu equipo'
    if (o.k === 'mover' ? !destinos(S, M, +j)[o.z] : o.k === 'apoyar' ? !apoyables(S, M, +j).includes(o.z) : o.k !== 'exprimir') return o.k === 'apoyar' ? 'Solo se apoya a una zona de al lado' : 'Ahí no se puede ir'
    if (o.k === 'exprimir' && !puedeExprimir(S, M, +j)) return 'Solo se exprime en una zona vuestra'
  }
  if (M.zonas.some((q, z) => q.base == null && suyos(S, e).filter((j) => destino(S, plan, j.id) === z).length > C.aforo)) return `En cada zona caben ${C.aforo} como mucho`
  if (Object.entries(plan.ap).some(([z, x]) => !esZona(z) || Object.entries(x).some(([r, n]) => !APOYOS.includes(r) || (n && n !== 1)))) return 'Esos recursos no se pueden poner ahí'
  if (Object.entries(plan.as).some(([j, k]) => S.J[j]?.eq !== e || !ASES[k] || !tieneAs(S, +j))) return 'Ese as no se puede usar'
  const g = gasto(S, M, plan), r = RECURSOS.find((k) => g[k] > S.rec[e][k])
  return r ? `No os queda tanto: ${r}` : null
}

// ---------- combate ----------
const d6 = (rnd) => 1 + Math.floor(rnd() * 6)
export const vale = (t) => (t.pedo ? 0 : t.d * (t.doble ? 2 : 1) + t.mas)
const suma = (l) => l.reduce((n, t) => n + vale(t), 0)
// Los dados de un grupo. tropa: [{ j, apoya, exprime, doble }]. Orden: habilidades, energía (repite el peor y se queda con lo nuevo), alcohol y comida
function tirada(S, tropa, ap, ataca, rnd) {
  const una = (t) => { t.d = d6(rnd); const p = S.J[t.j].pod; if (p === 'repite' && t.d === 1) { t.antes = 1; t.d = d6(rnd) } if (p === 'minimo' && t.d < 3) { t.antes = t.d; t.d = 3 } return t }
  const T = tropa.map((x) => una({ ...x, mas: (S.J[x.j].pod === 'carga' && ataca && !x.apoya ? 1 : 0) + (S.J[x.j].pod === 'escudo' && !ataca ? 1 : 0) - (x.exprime ? C.penaExprimir : 0) }))
  if (ap.energia && T.length) { const t = T.reduce((a, b) => (vale(b) < vale(a) ? b : a)), era = t.d; delete t.antes; una(t); t.energia = era }
  if (ap.alcohol && T.length) {
    const c = { copa: 1, d: d6(rnd), mas: 0 }
    if (c.d === 1) T.reduce((a, b) => (vale(b) > vale(a) ? b : a)).pedo = 1
    T.push(c)
  }
  if (ap.comida) T.forEach((t) => { t.mas++ })
  return T
}
// ata y def: grupos de tropa con sus apoyos. choque: los dos entran a la vez en una zona sin nadie; no hay ventaja y el empate es de nadie
export function pelea(S, { z, eq, dueno, choque, ata, def, ap = {}, apD = {} }, rnd) {
  const barrio = dueno != null && !choque, des = (l) => l.some((t) => !t.apoya && S.J[t.j].pod === 'desempate'), A = tirada(S, ata, ap, true, rnd), D = tirada(S, def, apD, !!choque, rnd)
  if (barrio) for (let k = 0; k < C.dadosBarrio; k++) D.unshift({ barrio: 1, d: d6(rnd), mas: 0 })
  const bono = barrio && def.some((t) => !t.apoya) ? C.bonoDefensa : 0, ta = suma(A), td = suma(D) + bono, dif = ta - td || (choque ? des(ata) - des(def) : des(ata) ? 1 : -1)
  return { z, eq, dueno, choque: !!choque, ap, apD, A, D, bono, ta, td, gana: dif > 0, empate: dif === 0 }
}

// ---------- turno ----------
// Descubre los dos planes a la vez, en el orden de la especificación: gasto, cortes de apoyo, movimientos, combates, retiradas, producción y puntos
export function resuelve(S0, M, planes, rnd = Math.random) {
  planes.forEach((p, e) => { const mal = pega(S0, M, p, e); if (mal) throw new Error(mal) })
  const S = structuredClone(S0), batallas = [], libres = [], robos = []
  planes.forEach((p, e) => { const g = gasto(S0, M, p); RECURSOS.forEach((r) => { S.rec[e][r] -= g[r] }); for (const j in p.as) S.as[j] = S0.turno + C.recargaAs })
  const P = (j) => planes[S.J[j].eq], mueve = (j) => orden(P(j), j).k === 'mover'
  S.J.forEach((j) => { S.pos[j.id] = destino(S0, P(j.id), j.id) })
  const atacada = M.zonas.map((q, z) => q.base == null && [0, 1].map((e) => S.J.some((j) => j.eq === e && mueve(j.id) && S.pos[j.id] === z)))
  // Apoyos: se cortan si el rival entra en la zona desde la que se apoya
  const apoyos = S.J.filter((j) => orden(P(j.id), j.id).k === 'apoyar').map((j) => ({ j: j.id, z: P(j.id).ord[j.id].z, cortado: !!(atacada[S0.pos[j.id]] && atacada[S0.pos[j.id]][otro(j.eq)]) }))
  const llegan = M.zonas.map(() => [[], []])
  for (const a of apoyos) if (!a.cortado) { const l = llegan[a.z][S.J[a.j].eq]; if (l.length < C.topeApoyo) l.push(a.j); else a.sobra = true }
  const vuelven = [], toma = (z, e) => { S.o[z] = e }
  M.zonas.forEach((q, z) => {
    if (q.base != null) return
    const G = [0, 1].map((e) => en(S, z, e).map((j) => j.id)), d = S0.o[z]
    if (d == null ? !G[0].length && !G[1].length : !G[otro(d)].length) return
    const guardia = d != null && G[d].some((j) => !mueve(j)), dos = G[0].length && G[1].length, choque = !guardia && dos && !C.dadosBarrio ? true : d == null && !!dos, e = d != null ? otro(d) : G[0].length ? 0 : 1
    if (!dos && (d == null || !C.dadosBarrio)) { toma(z, e); return libres.push({ z, eq: e, dueno: d }) }
    const tropa = (e) => [...G[e].map((j) => ({ j, ...(orden(P(j), j).k === 'exprimir' ? { exprime: 1 } : {}) })), ...llegan[z][e].map((j) => ({ j, apoya: 1 }))].map((t) => (P(t.j).as[t.j] === 'doble' ? { ...t, doble: 1 } : t))
    const b = pelea(S, { z, eq: e, dueno: d, choque, ata: tropa(e), def: tropa(otro(e)), ap: planes[e].ap[z], apD: planes[otro(e)].ap[z] }, rnd)
    batallas.push(b)
    const fuera = (j, como) => vuelven.push({ j, z, como })
    if (b.empate) { S.o[z] = null; G.flat().forEach((j) => fuera(j, mueve(j) ? 'origen' : 'casa')); return }
    const gana = b.gana ? e : otro(e), pierde = otro(gana), escudo = G[pierde].some((j) => P(j).as[j] === 'humano')
    if (gana !== d) toma(z, gana)
    b.humano = escudo
    G[pierde].forEach((j) => fuera(j, escudo ? (mueve(j) ? 'origen' : 'lado') : S.J[j].pod === 'cura' ? 'lado' : 'casa'))
    if (b.eq === gana || choque) { const l = G[gana], dif = Math.abs(b.ta - b.td); if (dif <= 1 && l.some((j) => S.J[j].pod === 'desempate' && mueve(j))) robos.push({ z, eq: gana }) }
  })
  // Los robos, después de todas las batallas
  for (const r of robos) { const l = RECURSOS.filter((k) => S.rec[otro(r.eq)][k] > 0); if (!l.length) continue; r.que = l[Math.floor(rnd() * l.length)]; S.rec[otro(r.eq)][r.que]--; if (S.rec[r.eq][r.que] < C.tope) S.rec[r.eq][r.que]++; batallas.find((b) => b.z === r.z).robo = r.que }
  // Retiradas: a donde estaban, a una zona suya de al lado o a casa. Si ya no es suya o no caben, a casa
  const cabe = (z, e) => S.o[z] === e && (z === M.base[e] || en(S, z, e).length < C.aforo)
  vuelven.forEach((v) => { S.pos[v.j] = -1 })
  for (const v of vuelven) {
    const e = S.J[v.j].eq, lado = () => M.vec[v.z].filter((k) => k !== M.base[e] && cabe(k, e)).sort((a, b) => M.zonas[b].v - M.zonas[a].v)[0]
    const a = v.como === 'origen' && cabe(S0.pos[v.j], e) ? S0.pos[v.j] : v.como !== 'casa' ? lado() : null
    S.pos[v.j] = v.a = a ?? M.base[e]
  }
  // Producción y puntos
  const cobro = [0, 1].map((e) => {
    const c = { zonas: 0, mantener: 0, distritos: [], robadas: 0, rec: {} }, da = (r, n) => { const q = Math.min(n, C.tope - S.rec[e][r]); if (q > 0) { S.rec[e][r] += q; c.rec[r] = (c.rec[r] || 0) + q } }
    M.zonas.forEach((q, z) => {
      if (S.o[z] !== e || q.base != null) return
      c.zonas++; c.mantener += q.v; if (S0.o[z] === otro(e)) c.robadas++
      const quietos = suyos(S0, e).filter((j) => S0.pos[j.id] === z && !mueve(j.id)), ex = quietos.some((j) => orden(planes[e], j.id).k === 'exprimir'), at = atacada[z][otro(e)]
      if (ex && at) return
      da(q.t, (ex ? C.exprimir : 1) + (quietos.some((j) => j.pod === 'cosecha' && S.pos[j.id] === z) ? 1 : 0))
    })
    for (const di of new Set(M.zonas.filter((q) => q.di != null).map((q) => q.di))) if (completo(S, M, di, e)) c.distritos.push(di)
    c.pts = c.mantener + c.distritos.length * C.puntoDistrito + c.robadas * C.puntoRobo; S.pts[e] += c.pts; return c
  })
  S.turno++; S.manda = S.manda.map((n) => n + 1)
  return { S, batallas, libres, apoyos, cobro }
}
// Probabilidad de ganar si el rival no mueve a nadie ni apoya: tira muchas veces con las mismas reglas
export function opciones(S, M, plan, e, z, n = 400, rnd = Math.random) {
  const d = S.o[z], def = d === otro(e) ? en(S, z, d) : [], van = suyos(S, e).filter((j) => destino(S, plan, j.id) === z)
  if (!van.length) return 0
  if (!def.length && (d == null || !C.dadosBarrio)) return 1
  const doble = (t) => (plan.as[t.j] === 'doble' ? { ...t, doble: 1 } : t), ata = [...van.map((j) => ({ j: j.id })), ...suyos(S, e).filter((j) => plan.ord[j.id]?.k === 'apoyar' && plan.ord[j.id].z === z).slice(0, C.topeApoyo).map((j) => ({ j: j.id, apoya: 1 }))].map(doble)
  let g = 0; for (let i = 0; i < n; i++) g += pelea(S, { z, eq: e, dueno: d, ata, def: def.map((j) => ({ j: j.id })), ap: plan.ap[z] }, rnd).gana
  return g / n
}

// ---------- sugerencias ----------
// ideas: { persona: [{ z, k: 'ataca' | 'defiende' | 'exprime' }] }. Se juntan las iguales, de más a menos votos
export function agrupa(ideas) {
  const G = {}
  for (const [j, l] of Object.entries(ideas)) for (const { z, k } of l) (G[`${k}-${z}`] ||= { z, k, quien: [] }).quien.push(+j)
  return Object.values(G).sort((a, b) => b.quien.length - a.quien.length || (a.k === 'ataca' ? -1 : 1))
}
export const libre = (S, plan, j) => !plan.ord[j] && !plan.fijo[j]
// Manda a una persona más a esa zona: antes quien lo propone, luego quien está en casa, y al final quien deja menos hueco. null si no hay nadie
export function manda1(S, M, plan, e, z, quien = []) {
  if (M.zonas[z].base == null && suyos(S, e).filter((j) => destino(S, plan, j.id) === z).length >= C.aforo) return null
  const l = suyos(S, e).filter((j) => libre(S, plan, j.id) && S.pos[j.id] !== z && destinos(S, M, j.id)[z] === 'pie')
  const peso = (j) => (quien.includes(j.id) ? 0 : 4) + (S.pos[j.id] === M.base[e] ? 0 : 1 + (en(S, S.pos[j.id], e).length === 1 ? M.zonas[S.pos[j.id]].v : 0))
  const j = l.sort((a, b) => peso(a) - peso(b))[0]
  return j ? { ...plan, ord: { ...plan.ord, [j.id]: { k: 'mover', z } } } : null
}
// Aceptar una sugerencia: van los que hagan falta para tener buenas opciones
export function acepta(S, M, plan, e, { z, k, quien }) {
  let p = plan
  if (k === 'ataca') for (;;) {
    if (opciones(S, M, p, e, z, 200) > 0.7) return p
    const n = manda1(S, M, p, e, z, quien); if (!n) return p
    p = n
  }
  const ya = suyos(S, e).filter((j) => S.pos[j.id] === z && !p.ord[j.id]).sort((a, b) => quien.includes(b.id) - quien.includes(a.id))
  if (k === 'exprime' && ya.length && puedeExprimir(S, M, ya[0].id)) return { ...p, ord: { ...p.ord, [ya[0].id]: { k: 'exprimir' } } }
  if (ya.length) p = { ...p, fijo: { ...p.fijo, ...Object.fromEntries(ya.map((j) => [j.id, 1])) } }
  return (ya.length < 2 && manda1(S, M, p, e, z, quien)) || p
}
