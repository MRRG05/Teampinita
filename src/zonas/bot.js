// Lo que juega solo: el rival y los compañeros del ensayo, y los dos equipos del simulador.
// Busca un buen plan contra varios planes posibles del rival, que a su vez se buscan contra los suyos, y elige uno entre los mejores para no ser adivinable.
import { CIFRAS as C } from './config.js'
import { APOYOS, acepta, agrupa, apoyables, ataques, destino, destinos, libre, lider, orden, otro, personas, planVacio, puedeExprimir, suyos, tieneAs } from './reglas.js'

// Opciones de que a dados sumen más que d dados, con m puntos de diferencia
const f = [[1]]; for (let n = 1; n <= 20; n++) { f[n] = Array(n * 6 + 1).fill(0); f[n - 1].forEach((p, k) => { for (let d = 1; d < 7; d++) f[n][k + d] += p / 6 }) }
const memo = new Map()
const entera = (a, d, m) => { const k = a * 1e5 + d * 1e3 + m + 60; let v = memo.get(k); if (v === undefined) { v = 0; f[a].forEach((p, i) => { if (p) f[d].forEach((q, j) => { if (i + m > j) v += p * q }) }); memo.set(k, v) } return v }
const gana = (a, d, m) => { const l = Math.floor(m), q = m - l; return q ? entera(a, d, l) * (1 - q) + entera(a, d, l + 1) * q : entera(a, d, l) }
const extra = (pod, ataca) => (pod === (ataca ? 'carga' : 'escudo') ? 1 : pod === 'repite' ? 0.4 : pod === 'minimo' ? 0.5 : 0)

// o: { k: 0 mover o quedarse, 1 apoyar, 2 exprimir; z; bus }
function mesa(S, M, gusto) {
  const Q = [0, 1].map((e) => suyos(S, e)), pos = Q.map((l) => l.map((j) => S.pos[j.id])), base = (z) => M.zonas[z].base != null, dis = [...new Set(M.zonas.filter((q) => q.di != null).map((q) => q.di))].map((di) => M.zonas.map((_, z) => z).filter((z) => M.zonas[z].di === di))
  const ops = Q.map((l, e) => l.map((j) => {
    const p = S.pos[j.id], D = destinos(S, M, j.id), L = [{ k: 0, z: p }]
    for (const z of Object.keys(D).map(Number)) if (D[z] === 'pie') L.push({ k: 0, z }); else if (S.rec[e].transporte > 0) L.push({ k: 0, z, bus: 1 })
    for (const z of apoyables(S, M, j.id)) L.push({ k: 1, z })
    if (puedeExprimir(S, M, j.id)) L.push({ k: 2, z: p })
    return L
  }))
  const va = (pl, e, z) => pl[e].some((o, i) => o.k === 0 && o.z === z && pos[e][i] !== z)
  const cabe = (q, e) => { const n = {}; let b = 0; q.forEach((o, i) => { const z = o.k === 0 ? o.z : pos[e][i]; n[z] = (n[z] || 0) + 1; if (o.bus) b++ }); return b <= S.rec[e].transporte && Object.keys(n).every((z) => base(z) || n[z] <= C.aforo) }
  // Lo que vale para el equipo «yo» que se jueguen estos dos planes
  const N = M.zonas.length
  function nota(pl, yo) {
    const R = [0, 1].map(() => ({ n: new Int8Array(N), g: new Int8Array(N), at: new Float64Array(N), de: new Float64Array(N), ap: new Int8Array(N), x: new Float64Array(N) }))
    for (const e of [0, 1]) pl[e].forEach((o, i) => {
      const p = pos[e][i], z = o.k === 0 ? o.z : p, r = R[e], pod = Q[e][i].pod
      r.n[z]++; if (z === p) r.g[z]++; r.at[z] += extra(pod, true); r.de[z] += extra(pod, false) - (o.k === 2 ? C.penaExprimir : 0)
      if (o.k === 1 && r.ap[o.z] < C.topeApoyo && (base(p) || !va(pl, 1 - e, p))) { r.ap[o.z]++; r.x[o.z] += extra(pod, false) * 0.5 }
    })
    const A = R[yo], B = R[1 - yo], pz = new Float64Array(N); let v = 0
    // opciones de que X, que ataca, se quede con la zona de Y
    const asalta = (X, Y, z) => (!Y.n[z] && !C.dadosBarrio ? 1 : gana(X.n[z] + X.ap[z], Y.n[z] + Y.ap[z] + C.dadosBarrio, X.at[z] + X.x[z] - Y.de[z] - Y.x[z] - (Y.n[z] ? C.bonoDefensa : 0)))
    for (let z = 0; z < N; z++) {
      if (base(z)) continue
      const a = A.n[z], b = B.n[z], o = S.o[z]; let p, q
      if (a && b && (o == null || (!C.dadosBarrio && !R[o].g[z]))) { const na = a + A.ap[z], nb = b + B.ap[z], m = A.at[z] + A.x[z] - B.at[z] - B.x[z]; p = gana(na, nb, m); q = gana(nb, na, -m) }
      else if (o === yo) { q = b ? asalta(B, A, z) : 0; p = 1 - q } else if (o === 1 - yo) { p = a ? asalta(A, B, z) : 0; q = 1 - p } else { p = a ? 1 : 0; q = b ? 1 : 0 }
      pz[z] = p - q; v += (p - q) * (M.zonas[z].v * 2.2 + 0.5) * gusto[z]
      if (o === 1 - yo) v += p * C.puntoRobo; if (o === yo) v -= q * C.puntoRobo
      if (a && b) v -= 0.45 * (a * (1 - p) - b * (1 - q))
    }
    for (const d of dis) { let g = 1, h = 1; for (const z of d) { g *= Math.max(0, (1 + pz[z]) / 2); h *= Math.max(0, (1 - pz[z]) / 2) } v += 1.7 * C.puntoDistrito * (g - h) }
    pl[yo].forEach((o, i) => { const p = pos[yo][i], z = o.k === 0 ? o.z : p; if (base(z)) v -= 0.35; if (o.bus) v -= 0.8; if (o.k === 2 && !va(pl, 1 - yo, p)) v += 0.45 * (C.exprimir - 1); else if (o.k === 0 && z === p && !base(z)) v += Q[yo][i].pod === 'cosecha' ? 0.4 : -0.02 })
    return v
  }
  return { Q, pos, ops, cabe, nota }
}
const baraja = (l, rnd) => { const a = l.slice(); for (let i = a.length - 1; i > 0; i--) { const k = Math.floor(rnd() * (i + 1)); [a[i], a[k]] = [a[k], a[i]] } return a }
function mejora(X, e, rivales, q0, mueve, M, rnd) {
  const val = (x) => rivales.reduce((s, r) => s + X.nota(e ? [r, x] : [x, r], e), 0) / rivales.length
  let q = q0, b = val(q)
  for (let v = 0; v < 3; v++) {
    let c = false
    for (const i of baraja(mueve, rnd)) for (const o of baraja(X.ops[e][i], rnd)) { const y = q.slice(); y[i] = o; if (!X.cabe(y, e)) continue; const n = val(y); if (n > b + 1e-9) { b = n; q = y; c = true } }
    // y en grupo, que solo nadie se atreve
    for (let k = 0; k < 25; k++) {
      const z = Math.floor(rnd() * M.zonas.length), y = q.slice(); let n = 0
      for (const i of baraja(mueve, rnd)) { if (n >= 2 + (k % 2)) break; const l = X.ops[e][i].filter((o) => o.z === z && !o.bus && o.k < 2); if (l.length) { y[i] = l[Math.floor(rnd() * l.length)]; n++ } }
      if (n < 2 || !X.cabe(y, e)) continue
      const s = val(y); if (s > b + 1e-9) { b = s; q = y; c = true }
    }
    if (!c) break
  }
  return q
}
// plan: lo que ya está decidido y no se toca. ruido: cuánto se equivoca al valorar cada zona
export function piensa(S, M, e, rnd = Math.random, { ruido = 0, plan: P, vueltas = 4 } = {}) {
  const gusto = M.zonas.map(() => 1 + (rnd() - 0.5) * 2 * ruido), X = mesa(S, M, gusto), todos = X.Q[0].map((_, i) => i), mueve = P ? todos.filter((i) => libre(S, P, X.Q[e][i].id)) : todos
  const fija = (o, j) => (o.k === 'mover' ? { k: 0, z: o.z, ...(destinos(S, M, j)[o.z] === 'bus' ? { bus: 1 } : {}) } : o.k === 'apoyar' ? { k: 1, z: o.z } : { k: o.k === 'exprimir' ? 2 : 0, z: S.pos[j] })
  const quieto = (k) => X.Q[k].map((j) => (P && k === e ? fija(orden(P, j.id), j.id) : { k: 0, z: S.pos[j.id] }))
  const azar = (k) => { let q = quieto(k); for (const i of k === e ? mueve : todos) { const l = X.ops[k][i].filter((o) => !o.bus), y = q.slice(); y[i] = l[Math.floor(rnd() * l.length)]; if (X.cabe(y, k)) q = y } return q }
  const bolsa = [0, 1].map((k) => [quieto(k), azar(k)])
  for (let r = 0; r < vueltas; r++) [0, 1].map((k) => mejora(X, k, bolsa[otro(k)].slice(-3), azar(k), k === e ? mueve : todos, M, rnd)).forEach((q, k) => bolsa[k].push(q))
  const q = bolsa[e].slice(-3)[Math.floor(rnd() * 3)], plan = { ...planVacio(), ...(P ? { fijo: P.fijo, as: P.as, ap: P.ap } : {}) }
  q.forEach((o, i) => { const j = X.Q[e][i].id; if (o.k === 1) plan.ord[j] = { k: 'apoyar', z: o.z }; else if (o.k === 2) plan.ord[j] = { k: 'exprimir' }; else if (o.z !== S.pos[j]) plan.ord[j] = { k: 'mover', z: o.z } })
  if (P) return plan
  return gasta(S, M, plan, e, rnd, bolsa[otro(e)].slice(-3).map((r) => r.map((o, i) => (o.k === 0 ? o.z : X.pos[otro(e)][i]))))
}
// Pone recursos y ases donde espera pelea. rivales: a dónde podrían ir
export function gasta(S, M, plan0, e, rnd = Math.random, rivales = null) {
  const plan = { ...plan0, ap: { ...plan0.ap }, as: { ...plan0.as } }, R = rivales || [suyos(S, otro(e)).map((j) => S.pos[j.id])], quedan = { ...S.rec[e] }
  quedan.transporte = 0; for (const x of Object.values(plan.ap)) for (const r of APOYOS) if (x[r]) quedan[r]--
  const L = M.zonas.map((q, z) => ({ z, van: suyos(S, e).filter((j) => destino(S, plan, j.id) === z).map((j) => j.id), p: R.filter((l) => l.includes(z)).length / R.length, v: q.v })).filter((x) => M.zonas[x.z].base == null && x.van.length && x.p > 0).map((x) => ({ ...x, peso: x.p * (x.v + 1) * (S.o[x.z] === e ? 0.8 : 1) + rnd() * 0.4 })).sort((a, b) => b.peso - a.peso)
  L.slice(0, 3).forEach((x, i) => { for (const r of baraja(APOYOS, rnd)) if (quedan[r] > (i ? 1 : 0) && !plan.ap[x.z]?.[r] && rnd() < 0.7) { plan.ap[x.z] = { ...plan.ap[x.z], [r]: 1 }; quedan[r]-- } })
  L.slice(0, 2).forEach((x) => { const j = x.van.find((j) => tieneAs(S, j) && !plan.as[j]); if (j != null && rnd() < 0.5) plan.as[j] = rnd() < 0.75 ? 'doble' : 'humano' })
  return plan
}
// Las sugerencias por orden de votos. A quien quede libre se le busca sitio donde más falta haga
export const masVotado = (S, M, e, ideas, rnd) => piensa(S, M, e, rnd, { plan: agrupa(ideas).reduce((p, g) => acepta(S, M, p, e, g), planVacio()), vueltas: 3 })
// Lo que sugeriría cada sargento: unos se apuntan a la misma idea y otros van a la suya
export function sugieren(S, M, e, rnd = Math.random) {
  const P = [0.1, 0.4, 0.8].map((ruido) => piensa(S, M, e, rnd, { ruido, vueltas: 2 })), jefe = lider(S, e).id, I = {}
  for (const j of personas(S, e)) {
    if (j.id === jefe) continue
    const r = rnd(), pl = P[r < 0.6 ? 0 : r < 0.85 ? 1 : 2], At = Object.keys(ataques(S, pl, e)).map(Number).sort((a, b) => M.zonas[b].v - M.zonas[a].v), z = destino(S, pl, j.id), l = []
    const pon = (z, k) => { if (l.length < C.ideas && !l.some((x) => x.z === z)) l.push({ z, k }) }
    if (At.length) pon(At[Math.floor(rnd() * Math.min(2, At.length))], 'ataca')
    if (S.o[z] !== e) pon(z, 'ataca'); else if (M.zonas[z].base == null) pon(z, pl.ord[j.id]?.k === 'exprimir' ? 'exprime' : 'defiende')
    I[j.id] = l
  }
  return I
}
