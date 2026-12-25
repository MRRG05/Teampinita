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
const REFUERZOS = [['Muñeco de nieve', 'muneco'], ['Reno', 'reno'], ['Elfo', 'elfo'], ['Pingüino', 'pinguino']]
export const otro = (e) => 1 - e

// Al equipo pequeño se le suman refuerzos hasta igualar, con las ventajas que le falten
export function reparte(gente) {
  const J = gente.map(([name, eq, pod], id) => ({ id, name, eq, pod })), n = [0, 1].map((e) => J.filter((j) => j.eq === e))
  const e = n[0].length < n[1].length ? 0 : 1, tiene = n[e].map((j) => j.pod), faltan = n[otro(e)].map((j) => j.pod).filter((p) => !tiene.includes(p)).sort((a, b) => (a === 'cura') - (b === 'cura'))
  for (let k = 0; n[e].length + k < n[otro(e)].length; k++) J.push({ id: J.length, name: REFUERZOS[k % 4][0], extra: REFUERZOS[k % 4][1], eq: e, pod: faltan[k] })
  return J
}
// pic: el pícaro de cada equipo. quien, la persona; visto, si el rival sabe dónde está; bolsa, quienes aún no lo han sido. rem: el equipo que va tan atrás que tira un dado más al atacar
export function nueva(M, gente, rnd = Math.random) {
  const J = reparte(gente), uno = () => Object.fromEntries(RECURSOS.map((r) => [r, C.salida]))
  const S = { turno: 1, J, pos: J.map((j) => M.base[j.eq]), o: M.zonas.map((z) => z.base ?? null), pts: [0, 0], rec: [uno(), uno()], manda: [0, 0], rem: null, pic: { quien: [null, null], visto: [false, false], bolsa: [[], []] } }
  if (C.picaro) for (const e of [0, 1]) sortea(S, e, rnd)
  return S
}
// El siguiente pícaro sale por sorteo, y nadie repite hasta que lo hayan sido todos. Los refuerzos no lo son
function sortea(S, e, rnd) {
  const P = S.pic, antes = P.quien[e]
  if (!P.bolsa[e].length) P.bolsa[e] = personas(S, e).map((j) => j.id)
  const l = P.bolsa[e].filter((j) => j !== antes), j = l[Math.floor(rnd() * l.length)]
  P.bolsa[e] = P.bolsa[e].filter((k) => k !== j); P.quien[e] = j; P.visto[e] = false
}
export const suyos = (S, e) => S.J.filter((j) => j.eq === e)
export const personas = (S, e) => suyos(S, e).filter((j) => !j.extra) // los refuerzos no mandan ni votan
export const esPicaro = (S, j) => S.pic.quien[S.J[j].eq] === j
export const tropa = (S, e) => suyos(S, e).filter((j) => !esPicaro(S, j.id)) // las fichas que ve todo el mundo
export const en = (S, z, e = null) => S.J.filter((j) => S.pos[j.id] === z && (e == null || j.eq === e) && !esPicaro(S, j.id))
export const lider = (S, e) => { const p = personas(S, e); return p[S.manda[e] % p.length] }
export const distrito = (M, di) => M.zonas.map((_, z) => z).filter((z) => M.zonas[z].di === di)
export const completo = (S, M, di, e) => distrito(M, di).every((z) => S.o[z] === e)

// ---------- plan ----------
// ord: { persona: { k: 'mover', z } | { k: 'apoyar', z } | { k: 'exprimir' } }. Sin orden, vigila su zona. ap: { zona: { comida: 1, … } }. fijo: quien vigila porque así lo ha elegido.
// El pícaro se mueve sin pelear, también por zonas del rival, y tiene una orden más: { k: 'atacar', z }. Solo se le ve el turno que ataca o apoya
export const planVacio = () => ({ ord: {}, ap: {}, fijo: {} })
export const orden = (plan, j) => plan.ord[j] || { k: 'vigilar' }
export const destino = (S, plan, j) => (plan.ord[j]?.k === 'mover' ? plan.ord[j].z : S.pos[j])
// Quienes pelearán en una zona, sin contar los apoyos: los que estarán allí y el pícaro si la ataca
export const van = (S, plan, e, z) => suyos(S, e).filter((j) => (esPicaro(S, j.id) ? plan.ord[j.id]?.k === 'atacar' && plan.ord[j.id].z === z : destino(S, plan, j.id) === z))
// A dónde puede moverse alguien: { zona: 'pie' | 'bus' }. La base del otro equipo no se pisa, y en transporte solo se va a zonas
export function destinos(S, M, j) {
  const p = S.J[j], a = S.pos[j], no = M.base[otro(p.eq)], D = { [a]: 'pie' }
  for (let k = 0; k < (p.pod === 'salta' ? 2 : 1); k++) for (const y of Object.keys(D)) for (const z of M.vec[y]) if (z !== no) D[z] = 'pie'
  if (!esPicaro(S, j)) M.zonas.forEach((q, z) => { if (q.base == null && !D[z]) D[z] = 'bus' })
  delete D[a]; return D
}
const alLado = (S, M, j) => M.vec[S.pos[j]].filter((z) => M.zonas[z].base == null)
const conLaSuya = (S, M, j) => [...(M.zonas[S.pos[j]].base == null ? [S.pos[j]] : []), ...alLado(S, M, j)]
// Tras dejarse ver, el pícaro tiene que pasar un turno escondido
export const quemado = (S, j) => esPicaro(S, j) && C.descansoPicaro && S.pic.visto[S.J[j].eq]
export const apoyables = (S, M, j) => (quemado(S, j) ? [] : M.zonas[S.pos[j]].base != null && !C.apoyoBase ? [] : esPicaro(S, j) ? conLaSuya(S, M, j) : alLado(S, M, j))
export const atacables = (S, M, j) => (esPicaro(S, j) && !quemado(S, j) ? conLaSuya(S, M, j).filter((z) => S.o[z] !== S.J[j].eq) : [])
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
  S.o.forEach((o, z) => { if (o === e) return; const l = van(S, plan, e, z); if (l.length) A[z] = l.map((j) => j.id) })
  return A
}
// Devuelve el motivo si el plan no vale
export function pega(S, M, plan, e) {
  const esZona = (z) => M.zonas[z] && M.zonas[z].base == null
  for (const [j, o] of Object.entries(plan.ord)) {
    if (S.J[j]?.eq !== e) return 'Esa persona no es de tu equipo'
    if (o.k === 'mover' ? !destinos(S, M, +j)[o.z] : o.k === 'apoyar' ? !apoyables(S, M, +j).includes(o.z) : o.k === 'atacar' ? !atacables(S, M, +j).includes(o.z) : o.k !== 'exprimir') return o.k === 'apoyar' ? 'Solo se apoya a una zona de al lado' : 'Ahí no se puede ir'
    if (o.k === 'exprimir' && !puedeExprimir(S, M, +j)) return 'Solo se exprime en una zona vuestra'
  }
  if (M.zonas.some((q, z) => q.base == null && tropa(S, e).filter((j) => destino(S, plan, j.id) === z).length > C.aforo)) return `En cada zona caben ${C.aforo} como mucho`
  if (Object.entries(plan.ap).some(([z, x]) => !esZona(z) || Object.entries(x).some(([r, n]) => !APOYOS.includes(r) || (n && n !== 1)))) return 'Esos recursos no se pueden poner ahí'
  if (Object.values(plan.ap).some((x) => APOYOS.filter((r) => x[r]).length > C.porBatalla)) return `En cada zona, ${C.porBatalla} recurso como mucho`
  const g = gasto(S, M, plan), r = RECURSOS.find((k) => g[k] > S.rec[e][k])
  return r ? `No os queda tanto: ${r}` : null
}

// ---------- combate ----------
const d6 = (rnd) => 1 + Math.floor(rnd() * 6)
export const vale = (t) => (t.pedo ? 0 : t.d + t.mas)
const suma = (l) => l.reduce((n, t) => n + vale(t), 0)
// Los dados de un grupo: [{ j, apoya, exprime }]. Orden: habilidades, energía (repite el peor y se queda con lo nuevo), alcohol y comida
function tirada(S, grupo, ap, ataca, rnd) {
  const una = (t) => { t.d = d6(rnd); const p = S.J[t.j].pod; if (p === 'repite' && t.d === 1) { t.antes = 1; t.d = d6(rnd) } if (p === 'minimo' && t.d < 3) { t.antes = t.d; t.d = 3 } return t }
  const T = grupo.map((x) => una({ ...x, mas: (S.J[x.j].pod === 'carga' && ataca && !x.apoya ? 1 : 0) + (S.J[x.j].pod === 'escudo' && !ataca ? 1 : 0) - (x.exprime ? C.penaExprimir : 0) - (esPicaro(S, x.j) ? C.penaPicaro : 0) }))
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
  if (S.rem === eq && !choque) A.push({ remonta: 1, d: d6(rnd), mas: 0 })
  if (barrio) for (let k = 0; k < C.dadosBarrio; k++) D.unshift({ barrio: 1, d: d6(rnd), mas: 0 })
  const bono = barrio && def.some((t) => !t.apoya) ? C.bonoDefensa : 0, ta = suma(A), td = suma(D) + bono, dif = ta - td || (choque ? des(ata) - des(def) : des(ata) ? 1 : -1)
  return { z, eq, dueno, choque: !!choque, ap, apD, A, D, bono, ta, td, gana: dif > 0, empate: dif === 0 }
}

// ---------- turno ----------
// Descubre los dos planes a la vez, en el orden de la especificación: gasto, cortes de apoyo, movimientos, combates, retiradas, producción y puntos
export function resuelve(S0, M, planes, rnd = Math.random) {
  planes.forEach((p, e) => { const mal = pega(S0, M, p, e); if (mal) throw new Error(mal) })
  const S = structuredClone(S0), batallas = [], libres = [], robos = []
  planes.forEach((p, e) => { const g = gasto(S0, M, p); RECURSOS.forEach((r) => { S.rec[e][r] -= g[r] }) })
  // mueve: quien llega a una zona a la vista de todos. El pícaro solo cuenta si ataca; si no, nadie se entera de lo que hace
  const P = (j) => planes[S.J[j].eq], ordenDe = (j) => orden(P(j), j), pica = (j) => esPicaro(S0, j), mueve = (j) => ordenDe(j).k === (pica(j) ? 'atacar' : 'mover')
  S.J.forEach((j) => { S.pos[j.id] = pica(j.id) && mueve(j.id) ? ordenDe(j.id).z : destino(S0, P(j.id), j.id) })
  const atacada = M.zonas.map((q, z) => q.base == null && [0, 1].map((e) => S.J.some((j) => j.eq === e && mueve(j.id) && S.pos[j.id] === z)))
  // Apoyos: se cortan si el rival entra en la zona desde la que se apoya
  const apoyos = S.J.filter((j) => orden(P(j.id), j.id).k === 'apoyar').map((j) => ({ j: j.id, z: P(j.id).ord[j.id].z, cortado: !pica(j.id) && !!(atacada[S0.pos[j.id]] && atacada[S0.pos[j.id]][otro(j.eq)]) }))
  const llegan = M.zonas.map(() => [[], []])
  for (const a of apoyos) if (!a.cortado) { const l = llegan[a.z][S.J[a.j].eq]; if (l.length < C.topeApoyo) l.push(a.j); else a.sobra = true }
  const vuelven = [], toma = (z, e) => { S.o[z] = e }
  M.zonas.forEach((q, z) => {
    if (q.base != null) return
    const G = [0, 1].map((e) => van(S0, planes[e], e, z).map((j) => j.id)), d = S0.o[z]
    if (d == null ? !G[0].length && !G[1].length : !G[otro(d)].length) return
    const guardia = d != null && G[d].some((j) => !mueve(j)), dos = G[0].length && G[1].length, choque = !guardia && dos && !C.dadosBarrio ? true : d == null && !!dos, e = d != null ? otro(d) : G[0].length ? 0 : 1
    if (!dos && (d == null || !C.dadosBarrio)) { toma(z, e); return libres.push({ z, eq: e, dueno: d }) }
    const grupo = (e) => [...G[e].map((j) => ({ j, ...(orden(P(j), j).k === 'exprimir' ? { exprime: 1 } : {}) })), ...llegan[z][e].map((j) => ({ j, apoya: 1 }))]
    const b = pelea(S, { z, eq: e, dueno: d, choque, ata: grupo(e), def: grupo(otro(e)), ap: planes[e].ap[z], apD: planes[otro(e)].ap[z] }, rnd)
    batallas.push(b)
    const fuera = (j, como) => vuelven.push({ j, z, como })
    if (b.empate) { S.o[z] = null; G.flat().forEach((j) => fuera(j, mueve(j) ? 'origen' : 'casa')); return }
    const gana = b.gana ? e : otro(e), pierde = otro(gana)
    if (gana !== d) toma(z, gana)
    G[pierde].forEach((j) => fuera(j, S.J[j].pod === 'cura' ? 'lado' : 'casa'))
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
    const c = { zonas: 0, mantener: 0, exprimidas: 0, distritos: [], robadas: 0, rec: {}, de: {} }, da = (r, n, z) => { const q = Math.min(n, C.tope - S.rec[e][r]); if (q > 0) { S.rec[e][r] += q; c.rec[r] = (c.rec[r] || 0) + q; (c.de[r] ||= []).push(z) } }
    M.zonas.forEach((q, z) => {
      if (S.o[z] !== e || q.base != null) return
      c.zonas++; c.mantener += q.v; if (S0.o[z] === otro(e)) c.robadas++
      const quietos = suyos(S0, e).filter((j) => S0.pos[j.id] === z && !mueve(j.id)), ex = quietos.some((j) => orden(planes[e], j.id).k === 'exprimir'), at = atacada[z][otro(e)]
      if (ex && at) return
      // El pícaro solo exprime recursos: unos puntos de más le delatarían
      if (quietos.some((j) => orden(planes[e], j.id).k === 'exprimir' && !pica(j.id))) c.exprimidas += q.v * C.puntosExprimir
      da(q.t, (ex ? C.exprimir : 1) + (quietos.some((j) => j.pod === 'cosecha' && S.pos[j.id] === z) ? 1 : 0), z)
    })
    for (const di of new Set(M.zonas.filter((q) => q.di != null).map((q) => q.di))) if (completo(S, M, di, e)) c.distritos.push(di)
    c.pts = c.mantener + c.exprimidas + c.distritos.length * C.puntoDistrito + c.robadas * C.puntoRobo; S.pts[e] += c.pts; return c
  })
  // El pícaro que ataca o apoya queda a la vista. Con el cambio de pícaro, el de antes reaparece en su base
  for (const e of [0, 1]) {
    const j = S.pic.quien[e]; if (j == null) continue
    S.pic.visto[e] = ['atacar', 'apoyar'].includes(ordenDe(j).k)
    if (S0.turno % C.turnosPicaro === 0) { S.pos[j] = M.base[e]; sortea(S, e, rnd) }
  }
  const lejos = S.pts[0] - S.pts[1]; S.rem = C.remontada && Math.abs(lejos) >= C.remontada ? (lejos < 0 ? 0 : 1) : null
  S.turno++; S.manda = S.manda.map((n) => n + 1)
  return { S, batallas, libres, apoyos, cobro }
}
// Probabilidad de ganar si el rival no mueve a nadie ni apoya: tira muchas veces con las mismas reglas
export function opciones(S, M, plan, e, z, n = 400, rnd = Math.random) {
  const d = S.o[z], def = d === otro(e) ? en(S, z, d) : [], ata = [...van(S, plan, e, z).map((j) => ({ j: j.id })), ...suyos(S, e).filter((j) => plan.ord[j.id]?.k === 'apoyar' && plan.ord[j.id].z === z).slice(0, C.topeApoyo).map((j) => ({ j: j.id, apoya: 1 }))]
  if (!ata.some((t) => !t.apoya)) return 0
  if (!def.length && (d == null || !C.dadosBarrio)) return 1
  let g = 0; for (let i = 0; i < n; i++) g += pelea(S, { z, eq: e, dueno: d, ata, def: def.map((j) => ({ j: j.id })), ap: plan.ap[z] }, rnd).gana
  return g / n
}

export const libre = (S, plan, j) => !plan.ord[j] && !plan.fijo[j]

// Reúne las jugadas sueltas de un equipo en un plan que vale. ordenes: [{ j, o }], por orden de preferencia: la que no se pueda hacer
// (no cabe, no quedan recursos) se descarta y esa ficha queda libre. o.k 'vigilar' es quedarse a propósito
export function junta(S, M, e, ordenes, ap) {
  const plan = planVacio()
  for (const { j, o } of ordenes) {
    if (S.J[j]?.eq !== e || !libre(S, plan, j)) continue
    if (o.k === 'vigilar') { plan.fijo[j] = 1; continue }
    plan.ord[j] = o; if (pega(S, M, plan, e)) delete plan.ord[j]
  }
  for (const [z, x] of Object.entries(ap || {})) { plan.ap[z] = x; if (!x || typeof x !== 'object' || pega(S, M, plan, e)) delete plan.ap[z] }
  return plan
}

// La partida como la ve un equipo: sin el pícaro del rival, si no se ha dejado ver, ni sus recursos ni a quién le tocará
export function paraVer(S, e) {
  const d = otro(e), Y = structuredClone(S)
  if (!S.pic.visto[d] && S.pic.quien[d] != null) Y.pos[S.pic.quien[d]] = null
  Y.pic.bolsa[d] = []; Y.rec[d] = null; return Y
}
// Lo que un equipo puede saber de un turno ya jugado: nada del pícaro del rival, salvo que atacara o apoyara (eso sale en las batallas), ni de sus recursos.
// r: lo que devuelve resuelve(). El servidor tiene que mandar esto, no la partida entera
export function loQueVe(S, planes, r, e) {
  const d = otro(e), j = S.pic.quien[d]
  const suyo = { ...planVacio(), ord: Object.fromEntries(Object.entries(planes[d].ord).filter(([k]) => +k !== j)) }
  return { S: paraVer(S, e), fin: paraVer(r.S, e), planes: [0, 1].map((k) => (k === e ? planes[e] : suyo)), batallas: r.batallas, libres: r.libres, cobro: r.cobro.map((c, k) => (k === e ? c : { ...c, rec: null, de: null })) }
}
