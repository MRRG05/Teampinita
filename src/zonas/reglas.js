// Reglas de la conquista: funciones puras, sin pantalla ni base de datos, para poder usarlas igual en el móvil, en el servidor y en el simulador.
// S = partida. Los dos equipos planean a la vez y en secreto; resuelve() comprueba los dos planes y los descubre juntos.
export const RECURSOS = ['comida', 'alcohol', 'energia', 'transporte', 'acero']
export const APOYOS = ['comida', 'alcohol', 'energia'] // los que se gastan en una batalla
export const TOPE = 3 // de cada recurso
export const CAPTURA = 3 // puntos por ganar una zona en batalla
export const LIBRE = 1 // puntos por quedarse una zona sin pelea
export const ACERO = 3 // lo que suma al defender
export const CABEN = 3 // personas de un equipo en una misma zona; en casa caben todas
export const BARRIO = 2 // dados que tira el barrio a favor de quien tiene la zona, haya gente o no
export const IDEAS = 3 // sugerencias por sargento
export const PODER = {
  carga: 'Suma 1 a su dado cuando ataca',
  escudo: 'Suma 1 a su dado cuando defiende',
  repite: 'Si saca un 1, vuelve a tirar',
  desempate: 'Con su equipo atacando, el empate es vuestro',
  salta: 'Llega una zona más lejos que los demás',
  cosecha: 'La zona donde está da un recurso más',
  cura: 'Si su grupo pierde, no vuelve a casa',
  minimo: 'Su dado nunca baja de 3',
}
const REFUERZOS = [['Muñeco de nieve', 'muneco'], ['Reno', 'reno'], ['Elfo', 'elfo'], ['Pingüino', 'pinguino']]
export const otro = (e) => 1 - e

// Al equipo pequeño se le suman refuerzos hasta igualar, con las ventajas que le falten
export function reparte(gente) {
  const J = gente.map(([name, eq, pod], id) => ({ id, name, eq, pod })), n = [0, 1].map((e) => J.filter((j) => j.eq === e))
  const e = n[0].length < n[1].length ? 0 : 1, tiene = n[e].map((j) => j.pod), faltan = n[otro(e)].map((j) => j.pod).filter((p) => !tiene.includes(p))
  for (let k = 0; n[e].length + k < n[otro(e)].length; k++) J.push({ id: J.length, name: REFUERZOS[k % 4][0], extra: REFUERZOS[k % 4][1], eq: e, pod: faltan[k] })
  return J
}

export function nueva(M, gente) {
  const J = reparte(gente), uno = () => Object.fromEntries(RECURSOS.map((r) => [r, 1]))
  return { turno: 1, J, pos: J.map((j) => M.base[j.eq]), o: M.zonas.map((z) => z.base ?? z.de ?? null), pts: [0, 0], cap: [0, 0], rec: [uno(), uno()], manda: [0, 0] }
}
export const suyos = (S, e) => S.J.filter((j) => j.eq === e)
export const personas = (S, e) => suyos(S, e).filter((j) => !j.extra)
export const en = (S, z, e = null) => S.J.filter((j) => S.pos[j.id] === z && (e == null || j.eq === e))
export const lider = (S, e) => { const p = personas(S, e); return p[S.manda[e] % p.length] }

// A dónde puede ir alguien: { zona: 'pie' | 'bus' }. A pie, a las zonas que tocan la suya. La casa del otro equipo no se pisa.
export function destinos(S, M, j) {
  const p = S.J[j], a = S.pos[j], no = M.base[otro(p.eq)], D = { [a]: 'pie' }
  for (let k = 0; k < (p.pod === 'salta' ? 2 : 1); k++) for (const y of Object.keys(D)) for (const z of M.vec[y]) if (z !== no) D[z] = 'pie'
  M.zonas.forEach((_, z) => { if (z !== no && !D[z]) D[z] = 'bus' })
  return D
}
export const enBus = (S, M, ord) => Object.entries(ord).filter(([j, z]) => destinos(S, M, +j)[z] === 'bus').length
// ord: a dónde va cada uno; ap: recursos por zona; acero: zonas reforzadas; fijo: quien se queda porque así se ha decidido
export const planVacio = () => ({ ord: {}, ap: {}, acero: [], fijo: {} })
export const destino = (S, plan, j) => plan.ord[j] ?? S.pos[j]
export function ataques(S, plan, e) {
  const A = {}
  for (const j of suyos(S, e)) { const z = destino(S, plan, j.id); if (S.o[z] !== e) (A[z] ||= []).push(j.id) }
  return A
}
export function gasto(S, M, plan) {
  const g = Object.fromEntries(RECURSOS.map((r) => [r, 0]))
  g.transporte = enBus(S, M, plan.ord); g.acero = plan.acero.length
  for (const x of Object.values(plan.ap)) for (const r of APOYOS) if (x[r]) g[r]++
  return g
}
// Devuelve el motivo si el plan no vale
export function pega(S, M, plan, e) {
  for (const [j, z] of Object.entries(plan.ord)) {
    if (S.J[j]?.eq !== e) return 'Esa persona no es de tu equipo'
    if (!destinos(S, M, +j)[z]) return 'Ahí no se puede ir'
  }
  if (M.zonas.some((z, i) => z.base == null && suyos(S, e).filter((j) => destino(S, plan, j.id) === i).length > CABEN)) return `En cada zona caben ${CABEN} como mucho`
  const A = ataques(S, plan, e), g = gasto(S, M, plan)
  if (Object.keys(plan.ap).some((z) => !A[z])) return 'Hay recursos puestos donde no atacas'
  if (Object.values(plan.ap).some((x) => APOYOS.filter((r) => x[r]).length > 1)) return 'En cada batalla solo cabe un recurso'
  if (new Set(plan.acero).size !== plan.acero.length || plan.acero.some((z) => S.o[z] !== e || z === M.base[e])) return 'Ahí no se puede poner acero'
  const r = RECURSOS.find((k) => g[k] > S.rec[e][k])
  return r ? `No os queda tanto: ${r}` : null
}

const d6 = (rnd) => 1 + Math.floor(rnd() * 6)
const suma = (l) => l.reduce((n, t) => n + (t.pedo ? 0 : t.d + t.mas), 0)
// Los dados de un grupo, con sus ventajas y sus recursos
function tirada(S, l, ap, ataca, rnd) {
  const T = l.map((j) => {
    const p = S.J[j].pod, t = { j, d: d6(rnd), mas: p === (ataca ? 'carga' : 'escudo') ? 1 : 0 }
    if (p === 'repite' && t.d === 1) { t.antes = 1; t.d = d6(rnd) }
    if (p === 'minimo' && t.d < 3) { t.antes = t.d; t.d = 3 }
    return t
  })
  if (ap.energia) { const t = T.reduce((a, b) => (b.d < a.d ? b : a)), n = d6(rnd); t.energia = t.d; t.d = Math.max(t.d, n) }
  if (ap.alcohol) {
    const c = { copa: 1, d: d6(rnd), mas: 0 }
    if (c.d === 1) T.reduce((a, b) => (b.d + b.mas > a.d + a.mas ? b : a)).pedo = 1
    T.push(c)
  }
  if (ap.comida) T.forEach((t) => { if (!t.copa) t.mas++ })
  return T
}
// ata, def: listas de personas. Zona con dueño: tira también el barrio, a favor de la defensa, y el empate es suyo. Zona de nadie: los dos atacan.
export function pelea(S, { z, eq, dueno, ata, def, ap = {}, apD = {}, acero = 0 }, rnd) {
  const des = (l) => l.some((j) => S.J[j].pod === 'desempate'), A = tirada(S, ata, ap, true, rnd), D = tirada(S, def, apD, dueno == null, rnd)
  if (dueno != null) for (let k = 0; k < BARRIO; k++) D.unshift({ barrio: 1, d: d6(rnd), mas: 0 })
  const ta = suma(A), td = suma(D) + acero, dif = ta - td || (dueno == null ? des(ata) - des(def) : des(ata) && !des(def) ? 1 : -1)
  return { z, eq, dueno, ap, apD, A, D, acero, ta, td, gana: dif > 0, empate: dif === 0 }
}
// Probabilidad de ganar si quien está ahora mismo en la zona se queda: tira muchas veces con las mismas reglas
export function opciones(S, M, z, ata, ap = {}, n = 400, rnd = Math.random) {
  const eq = S.J[ata[0]].eq, dueno = S.o[z], def = dueno == null ? [] : en(S, z, dueno).map((j) => j.id)
  if (dueno == null) return 1
  let g = 0; for (let i = 0; i < n; i++) g += pelea(S, { z, eq, dueno, ata, def, ap }, rnd).gana
  return g / n
}

// Descubre los dos planes a la vez, pelea zona a zona, reparte y cobran los dos equipos
export function resuelve(S0, M, planes, rnd = Math.random) {
  planes.forEach((p, e) => { const mal = pega(S0, M, p, e); if (mal) throw new Error(mal) })
  const S = structuredClone(S0), sale = [...S.pos], batallas = [], libres = []
  planes.forEach((p, e) => { const g = gasto(S0, M, p); RECURSOS.forEach((r) => { S.rec[e][r] -= g[r] }) })
  for (const j of S.J) S.pos[j.id] = destino(S0, planes[j.eq], j.id)
  const cura = (l) => l.some((j) => S.J[j].pod === 'cura'), vuelven = [], huyen = []
  const toma = (z, e, n) => { S.o[z] = e; S.pts[e] += n; S.cap[e]++ }
  M.zonas.forEach((zona, z) => {
    if (zona.base != null) return
    const G = [0, 1].map((e) => en(S, z, e).map((j) => j.id)), d = S0.o[z], acero = d != null && planes[d].acero.includes(z) ? ACERO : 0, e = d == null ? (G[0].length ? 0 : 1) : otro(d)
    if (!G[e].length) return
    // Zona de nadie y nadie enfrente: es suya sin tirar. Si tiene dueño, aunque esté vacía la defiende el barrio.
    if (!G[otro(e)].length && d == null) { toma(z, e, LIBRE); return libres.push({ z, eq: e, dueno: d }) }
    const b = pelea(S, { z, eq: e, dueno: d, ata: G[e], def: G[otro(e)], ap: planes[e].ap[z], apD: d == null ? planes[otro(e)].ap[z] : {}, acero }, rnd)
    batallas.push(b)
    if (b.empate) return vuelven.push(...G[0], ...G[1])
    const gana = b.gana ? e : otro(e), l = G[otro(gana)]
    if (gana !== d) toma(z, gana, CAPTURA)
    if (l.length) { b.salva = cura(l); (b.salva ? (S.J[l[0]].eq === d ? huyen : vuelven) : []).push(...l); if (!b.salva) l.forEach((j) => { S.pos[j] = M.base[otro(gana)] }) }
  })
  // Quien se salva vuelve a donde estaba (o a una zona suya de al lado, si defendía); si ya no es suya o no cabe, a casa
  const cabe = (z, e) => z != null && S.o[z] === e && (z === M.base[e] || en(S, z, e).length < CABEN), todos = [...vuelven, ...huyen], de = todos.map((j) => S.pos[j])
  todos.forEach((j) => { S.pos[j] = -1 })
  todos.forEach((j, k) => { const e = S.J[j].eq, a = huyen.includes(j) ? M.vec[de[k]].find((v) => v !== M.base[e] && cabe(v, e)) : sale[j]; S.pos[j] = cabe(a, e) ? a : M.base[e] })
  const cobro = [0, 1].map((e) => {
    const c = { pts: 0, zonas: 0, rec: {} }, da = (r, n) => { const q = Math.min(n, TOPE - S.rec[e][r]); S.rec[e][r] += q; if (q) c.rec[r] = (c.rec[r] || 0) + q }
    da('acero', 1)
    M.zonas.forEach((z, i) => {
      if (S.o[i] !== e || z.base != null) return
      if (S0.o[i] === e) { c.pts += z.v; c.zonas++ }
      da(z.t, 1 + (en(S, i, e).some((j) => j.pod === 'cosecha') ? 1 : 0))
    })
    S.pts[e] += c.pts; return c
  })
  S.turno++; S.manda = S.manda.map((n) => n + 1)
  return { S, batallas, libres, cobro }
}

// ---------- sugerencias ----------
// ideas: { persona: [{ z, k: 'ataca' | 'defiende' }] }. Se juntan las iguales, de más a menos votos.
export function agrupa(ideas) {
  const G = {}
  for (const [j, l] of Object.entries(ideas)) for (const { z, k } of l) (G[`${k}-${z}`] ||= { z, k, quien: [] }).quien.push(+j)
  return Object.values(G).sort((a, b) => b.quien.length - a.quien.length || (a.k === 'ataca' ? -1 : 1))
}
export const libre = (S, plan, j) => plan.ord[j] == null && !plan.fijo[j]
// Manda a una persona más a esa zona: antes quien lo propone, luego quien está en casa, y al final quien deja menos hueco. null si no hay nadie
export function manda1(S, M, plan, e, z, quien = []) {
  const va = suyos(S, e).filter((j) => destino(S, plan, j.id) === z).length
  if (M.zonas[z].base == null && va >= CABEN) return null
  const l = suyos(S, e).filter((j) => libre(S, plan, j.id) && S.pos[j.id] !== z && destinos(S, M, j.id)[z] === 'pie')
  const peso = (j) => (quien.includes(j.id) ? 0 : 4) + (S.pos[j.id] === M.base[e] ? 0 : 1 + (en(S, S.pos[j.id], e).length === 1 ? M.zonas[S.pos[j.id]].v : 0))
  const j = l.sort((a, b) => peso(a) - peso(b))[0]
  return j ? { ...plan, ord: { ...plan.ord, [j.id]: z } } : null
}
// Aceptar una sugerencia: van los que hagan falta para tener buenas opciones
export function acepta(S, M, plan, e, { z, k, quien }) {
  let p = plan
  if (k === 'defiende') {
    const ya = suyos(S, e).filter((j) => S.pos[j.id] === z && p.ord[j.id] == null)
    if (ya.length) p = { ...p, fijo: { ...p.fijo, ...Object.fromEntries(ya.map((j) => [j.id, 1])) } }
    return (ya.length < 2 && manda1(S, M, p, e, z, quien)) || p
  }
  for (;;) {
    const l = suyos(S, e).filter((j) => destino(S, p, j.id) === z).map((j) => j.id)
    if (l.length && opciones(S, M, z, l, p.ap[z] || {}, 200) > 0.7) return p
    const n = manda1(S, M, p, e, z, quien); if (!n) return p
    p = n
  }
}
// Las sugerencias por orden de votos. A quien quede libre se le busca sitio donde más falta haga
export const masVotado = (S, M, e, ideas, rnd) => piensa(S, M, e, rnd, { plan: agrupa(ideas).reduce((p, g) => acepta(S, M, p, e, g), planVacio()) })

// ---------- lo que juega solo (ensayo y simulador) ----------
const dist = [[1]]
for (let n = 1; n <= 10; n++) { dist[n] = Array(n * 6 + 1).fill(0); dist[n - 1].forEach((p, s) => { for (let d = 1; d <= 6; d++) dist[n][s + d] += p / 6 }) }
const memo = {}
const gana = (a, d, mas) => { const k = a * 10000 + d * 100 + mas + 50; if (memo[k] == null) { let p = 0; dist[a].forEach((x, i) => dist[d].forEach((y, k2) => { if (i + mas > k2) p += x * y })); memo[k] = p } return memo[k] }

export function piensa(S, M, e, rnd = Math.random, { arrojo = 1, ruido = 0, plan: P } = {}) {
  const yo = suyos(S, e), mueve = yo.map((_, i) => i).filter((i) => !P || libre(S, P, yo[i].id)), base = M.base[e], gusto = M.zonas.map(() => 1 + (rnd() - 0.5) * 2 * ruido)
  const vale = M.zonas.map((z, i) => (z.base != null ? 0 : (CAPTURA + z.v * 2 + 0.8) * gusto[i])), hay = M.zonas.map((_, i) => en(S, i, otro(e)).length)
  const cerca = M.zonas.map(() => 0); for (const j of suyos(S, otro(e))) { const d = destinos(S, M, j.id); for (const z in d) if (d[z] === 'pie') cerca[z]++ }
  const D = yo.map((j) => destinos(S, M, j.id)), pos = yo.map((j) => (P ? destino(S, P, j.id) : S.pos[j.id]))
  const nota = () => {
    const n = M.zonas.map(() => 0); let v = 0, b = 0
    for (let i = 0; i < pos.length; i++) { const z = pos[i]; n[z]++; if (D[i][z] === 'bus') { b++; v -= 0.8 } if (z === base) v -= 0.7 }
    if (b > S.rec[e].transporte) return -99
    for (let i = 0; i < n.length; i++) {
      if (n[i] > CABEN && i !== base) return -99
      if (!vale[i]) continue
      const am = Math.min(cerca[i], 3)
      if (S.o[i] === e) { if (am) v -= gana(am, BARRIO + n[i], 0) * 0.4 * vale[i] }
      else if (n[i]) { const p = S.o[i] != null ? gana(n[i], BARRIO + hay[i], 0) * 0.85 + 0.12 * gana(n[i], BARRIO, 0) : S.o[i] == null && am ? 0.55 + 0.4 * gana(n[i], 1, 0) : 0.93; v += arrojo * p * (vale[i] - (S.o[i] != null ? 0 : 2)) - (1 - p) * 0.5 * n[i] }
    }
    return v
  }
  let mejor = nota()
  for (let vuelta = 0; vuelta < 3; vuelta++) {
    let cambia = false
    for (const i of mueve.sort(() => rnd() - 0.5)) for (const z of Object.keys(D[i]).map(Number)) {
      const antes = pos[i]; if (z === antes) continue
      pos[i] = z; const v = nota()
      if (v > mejor + 1e-9) { mejor = v; cambia = true } else pos[i] = antes
    }
    // y en grupo: de dos en dos o de tres en tres sobre la misma zona, que solo nadie se atreve
    for (let k = 0; k < 160; k++) {
      const z = Math.floor(rnd() * M.zonas.length), l = mueve.filter((i) => D[i][z] && pos[i] !== z).sort(() => rnd() - 0.5).slice(0, 2 + (k % 2))
      if (l.length < 2) continue
      const antes = l.map((i) => pos[i]); l.forEach((i) => { pos[i] = z }); const v = nota()
      if (v > mejor + 1e-9) { mejor = v; cambia = true } else l.forEach((i, q) => { pos[i] = antes[q] })
    }
    if (!cambia) break
  }
  const plan = planVacio(); yo.forEach((j, i) => { if (pos[i] !== S.pos[j.id]) plan.ord[j.id] = pos[i] })
  return P ? { ...P, ord: plan.ord } : gasta(S, M, plan, e, rnd)
}
// Reparte los recursos donde más suben las opciones
export function gasta(S, M, plan0, e, rnd = Math.random) {
  const plan = { ...plan0, ap: {}, acero: [] }, A = ataques(S, plan, e), quedan = { ...S.rec[e] }, hay = (z) => en(S, z, otro(e)).length
  const cara = M.zonas.map(() => rnd() * 5), p = (z, x) => { const n = A[z].length; return gana(n + (x.alcohol ? 1 : 0), BARRIO + hay(z), (x.comida ? n : 0) + (x.energia ? 1 : 0)) }
  for (const r of APOYOS) while (quedan[r] > 0) {
    const c = Object.keys(A).filter((z) => S.o[z] != null && !plan.ap[z]).map((z) => { const x = plan.ap[z] || {}; return [z, p(z, { ...x, [r]: 1 }) - p(z, x)] }).sort((a, b) => b[1] - a[1])[0]
    if (!c || c[1] < 0.07) break
    ;(plan.ap[c[0]] ||= {})[r] = 1; quedan[r]--
  }
  const cerca = (z) => suyos(S, otro(e)).filter((j) => destinos(S, M, j.id)[z] === 'pie').length
  plan.acero = M.zonas.map((_, z) => z).filter((z) => S.o[z] === e && M.zonas[z].base == null && cerca(z)).sort((a, b) => M.zonas[b].v * 10 + cerca(b) + cara[b] - M.zonas[a].v * 10 - cerca(a) - cara[a]).slice(0, quedan.acero)
  return plan
}
// Lo que sugeriría cada sargento: unos se apuntan a la misma idea y otros van a la suya
export function sugieren(S, M, e, rnd = Math.random) {
  const P = [0.15, 0.5, 0.9].map((ruido) => piensa(S, M, e, rnd, { ruido, arrojo: 1.2 })), jefe = lider(S, e).id, I = {}
  for (const j of personas(S, e)) {
    if (j.id === jefe) continue
    const r = rnd(), pl = P[r < 0.6 ? 0 : r < 0.85 ? 1 : 2], At = Object.keys(ataques(S, pl, e)).map(Number).sort((a, b) => M.zonas[b].v - M.zonas[a].v), z = destino(S, pl, j.id), l = []
    const pon = (z, k) => { if (l.length < IDEAS && !l.some((x) => x.z === z)) l.push({ z, k }) }
    if (At.length) pon(At[Math.floor(rnd() * Math.min(2, At.length))], 'ataca')
    if (S.o[z] !== e) pon(z, 'ataca'); else if (M.zonas[z].base == null) pon(z, 'defiende')
    I[j.id] = l
  }
  return I
}
