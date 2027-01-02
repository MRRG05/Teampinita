// Lo que juega solo: el rival y los compañeros del ensayo, y los dos equipos del simulador.
// Busca un buen plan contra varios planes posibles del rival, que a su vez se buscan contra los suyos, y elige uno entre los mejores para no ser adivinable.
import { CIFRAS as C } from './config.js'
import { APOYOS, apoyables, atacables, destinos, libre, orden, otro, planVacio, puedeExprimir, tropa, van } from './reglas.js'

// Opciones de que a dados sumen más que d dados, con m puntos de diferencia
const f = [[1]]; for (let n = 1; n <= 20; n++) { f[n] = Array(n * 6 + 1).fill(0); f[n - 1].forEach((p, k) => { for (let d = 1; d < 7; d++) f[n][k + d] += p / 6 }) }
const memo = new Map()
const entera = (a, d, m) => { const k = a * 1e5 + d * 1e3 + m + 60; let v = memo.get(k); if (v === undefined) { v = 0; f[a].forEach((p, i) => { if (p) f[d].forEach((q, j) => { if (i + m > j) v += p * q }) }); memo.set(k, v) } return v }
const gana = (a, d, m) => { const l = Math.floor(m), q = m - l; return q ? entera(a, d, l) * (1 - q) + entera(a, d, l + 1) * q : entera(a, d, l) }
const extra = (pod, ataca) => (pod === (ataca ? 'carga' : 'escudo') ? 1 : pod === 'repite' ? 0.4 : pod === 'minimo' ? 0.5 : 0)

// o: { k: 0 mover o quedarse, 1 apoyar, 2 exprimir; z; bus }
function mesa(S, M, gusto) {
  const Q = [0, 1].map((e) => tropa(S, e)), pos = Q.map((l) => l.map((j) => S.pos[j.id])), base = (z) => M.zonas[z].base != null, dis = [...new Set(M.zonas.filter((q) => q.di != null).map((q) => q.di))].map((di) => M.zonas.map((_, z) => z).filter((z) => M.zonas[z].di === di))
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
  // Del pícaro del rival no se sabe nada, así que solo se cuenta con el propio: pic = { k, z } con lo que hará
  const N = M.zonas.length
  function nota(pl, yo, pic) {
    const R = [0, 1].map(() => ({ n: new Int8Array(N), g: new Int8Array(N), at: new Float64Array(N), de: new Float64Array(N), ap: new Int8Array(N), x: new Float64Array(N) }))
    for (const e of [0, 1]) pl[e].forEach((o, i) => {
      const p = pos[e][i], z = o.k === 0 ? o.z : p, r = R[e], pod = Q[e][i].pod
      r.n[z]++; if (z === p) r.g[z]++; r.at[z] += extra(pod, true); r.de[z] += extra(pod, false) - (o.k === 2 ? C.penaExprimir : 0)
      if (o.k === 1 && r.ap[o.z] < C.topeApoyo && (base(p) || !va(pl, 1 - e, p))) { r.ap[o.z]++; r.x[o.z] += extra(pod, false) * 0.5 }
    })
    if (pic?.k === 'atacar') { const r = R[yo], x = extra(S.J[S.pic.quien[yo]].pod, true) - C.penaPicaro; r.n[pic.z]++; r.at[pic.z] += x }
    if (pic?.k === 'apoyar') { R[yo].ap[pic.z]++; R[yo].x[pic.z] -= C.penaPicaro }
    const A = R[yo], B = R[1 - yo], pz = new Float64Array(N); let v = 0
    // opciones de que X, que ataca, se quede con la zona de Y
    const asalta = (X, Y, z) => (!Y.n[z] && !C.dadosBarrio ? 1 : gana(X.n[z] + X.ap[z] + (S.rem != null && X === R[S.rem] ? 1 : 0), Y.n[z] + Y.ap[z] + C.dadosBarrio, X.at[z] + X.x[z] - Y.de[z] - Y.x[z] - (Y.n[z] ? C.bonoDefensa : 0)))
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
    pl[yo].forEach((o, i) => { const p = pos[yo][i], z = o.k === 0 ? o.z : p; if (base(z)) v -= 0.35; if (o.bus) v -= 0.8; if (o.k === 2) { if (!va(pl, 1 - yo, p) && !pl[yo].some((x, k) => k < i && x.k === 2 && pos[yo][k] === p)) v += 0.45 * (C.exprimir - 1) + M.zonas[p].v * C.puntosExprimir } else if (o.k === 0 && z === p && !base(z)) v += Q[yo][i].pod === 'cosecha' ? 0.4 : -0.02 })
    return v
  }
  return { Q, pos, ops, cabe, nota }
}
const baraja = (l, rnd) => { const a = l.slice(); for (let i = a.length - 1; i > 0; i--) { const k = Math.floor(rnd() * (i + 1)); [a[i], a[k]] = [a[k], a[i]] } return a }
function mejora(X, e, rivales, q0, mueve, M, rnd, pic) {
  const val = (x) => rivales.reduce((s, r) => s + X.nota(e ? [r, x] : [x, r], e, pic), 0) / rivales.length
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
// Qué hace el pícaro propio, sabiendo lo que hace el resto: lo mejora todo ahora o se acerca a donde podrá hacer daño
function picaro(X, S, M, e, q, rivales, rnd, ruido) {
  const j = S.pic.quien[e], p = S.pos[j], v0 = rivales.reduce((s, r) => s + X.nota(e ? [r, q] : [q, r], e), 0) / rivales.length
  const vale = (pic) => rivales.reduce((s, r) => s + X.nota(e ? [r, q] : [q, r], e, pic), 0) / rivales.length - v0
  const guardia = (z) => (S.o[z] === otro(e) ? tropa(S, otro(e)).filter((k) => S.pos[k.id] === z).length + C.dadosBarrio : 0)
  const promete = (a) => Math.max(0, ...[a, ...M.vec[a]].filter((z) => M.zonas[z].base == null && S.o[z] === otro(e)).map((z) => (M.zonas[z].v * 2.2 + 1) / (1 + guardia(z)))) * 0.55
  const l = [{ o: null, n: promete(p) * 0.9 }]
  for (const z of Object.keys(destinos(S, M, j)).map(Number)) l.push({ o: { k: 'mover', z }, n: promete(z) })
  for (const z of atacables(S, M, j)) l.push({ o: { k: 'atacar', z }, n: vale({ k: 'atacar', z }) })
  for (const z of apoyables(S, M, j)) l.push({ o: { k: 'apoyar', z }, n: vale({ k: 'apoyar', z }) + promete(p) * 0.5 })
  if (puedeExprimir(S, M, j)) l.push({ o: { k: 'exprimir' }, n: 0.4 + promete(p) * 0.5 })
  return l.map((x) => ({ ...x, n: x.n + (rnd() - 0.5) * (0.4 + ruido) })).sort((a, b) => b.n - a.n)[0].o
}
// plan: lo que ya está decidido y no se toca. ruido: cuánto se equivoca al valorar cada zona
export function piensa(S, M, e, rnd = Math.random, { ruido = 0, plan: P, vueltas = 4 } = {}) {
  const gusto = M.zonas.map(() => 1 + (rnd() - 0.5) * 2 * ruido), X = mesa(S, M, gusto), todos = X.Q.map((l) => l.map((_, i) => i)), mueve = P ? todos[e].filter((i) => libre(S, P, X.Q[e][i].id)) : todos[e]
  const fija = (o, j) => (o.k === 'mover' ? { k: 0, z: o.z, ...(destinos(S, M, j)[o.z] === 'bus' ? { bus: 1 } : {}) } : o.k === 'apoyar' ? { k: 1, z: o.z } : { k: o.k === 'exprimir' ? 2 : 0, z: S.pos[j] })
  const quieto = (k) => X.Q[k].map((j) => (P && k === e ? fija(orden(P, j.id), j.id) : { k: 0, z: S.pos[j.id] }))
  const azar = (k) => { let q = quieto(k); for (const i of k === e ? mueve : todos[k]) { const l = X.ops[k][i].filter((o) => !o.bus), y = q.slice(); y[i] = l[Math.floor(rnd() * l.length)]; if (X.cabe(y, k)) q = y } return q }
  const bolsa = [0, 1].map((k) => [quieto(k), azar(k)])
  for (let r = 0; r < vueltas; r++) [0, 1].map((k) => mejora(X, k, bolsa[otro(k)].slice(-3), azar(k), k === e ? mueve : todos[k], M, rnd)).forEach((q, k) => bolsa[k].push(q))
  let q = bolsa[e].slice(-3)[Math.floor(rnd() * 3)]
  const j = S.pic.quien[e], otros = bolsa[otro(e)].slice(-3), pic = j == null ? null : P && !libre(S, P, j) ? P.ord[j] : picaro(X, S, M, e, q, otros, rnd, ruido)
  if (pic?.k === 'atacar' || pic?.k === 'apoyar') q = mejora(X, e, otros, q, mueve, M, rnd, pic)
  const plan = { ...planVacio(), ...(P ? { fijo: P.fijo, ap: P.ap } : {}) }
  q.forEach((o, i) => { const j = X.Q[e][i].id; if (o.k === 1) plan.ord[j] = { k: 'apoyar', z: o.z }; else if (o.k === 2) plan.ord[j] = { k: 'exprimir' }; else if (o.z !== S.pos[j]) plan.ord[j] = { k: 'mover', z: o.z } })
  if (pic) plan.ord[j] = pic
  if (P) return plan
  return gasta(S, M, plan, e, rnd, bolsa[otro(e)].slice(-3).map((r) => r.map((o, i) => (o.k === 0 ? o.z : X.pos[otro(e)][i]))))
}
// Pone recursos donde espera pelea. rivales: a dónde podrían ir
export function gasta(S, M, plan0, e, rnd = Math.random, rivales = null) {
  const plan = { ...plan0, ap: { ...plan0.ap } }, R = rivales || [tropa(S, otro(e)).map((j) => S.pos[j.id])], quedan = { ...S.rec[e] }
  quedan.transporte = 0; for (const x of Object.values(plan.ap)) for (const r of APOYOS) if (x[r]) quedan[r]--
  const L = M.zonas.map((q, z) => ({ z, van: van(S, plan, e, z), p: R.filter((l) => l.includes(z)).length / R.length, v: q.v })).filter((x) => M.zonas[x.z].base == null && x.van.length && x.p > 0).map((x) => ({ ...x, peso: x.p * (x.v + 1) * (S.o[x.z] === e ? 0.8 : 1) + rnd() * 0.4 })).sort((a, b) => b.peso - a.peso)
  L.slice(0, 3).forEach((x, i) => { for (const r of baraja(APOYOS, rnd)) if (quedan[r] > (i ? 1 : 0) && Object.keys(plan.ap[x.z] || {}).length < C.porBatalla && !plan.ap[x.z]?.[r] && rnd() < 0.7) { plan.ap[x.z] = { ...plan.ap[x.z], [r]: 1 }; quedan[r]-- } })
  return plan
}
