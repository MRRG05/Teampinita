// Reglas de la conquista: funciones puras, sin pantalla ni base de datos, para poder usarlas igual en el móvil, en el servidor y en el simulador.
// S = partida. Todo lo que cambia la partida pasa por lanza(), que comprueba el plan antes de tirar.
export const RECURSOS = ['comida', 'alcohol', 'energia', 'material', 'transporte']
export const APOYOS = ['comida', 'alcohol', 'energia'] // los que se gastan en un ataque
export const TOPE = 4 // de cada recurso
export const CAPTURA = 3 // puntos por quitar una zona
export const CABEN = 3 // personas de un equipo en una misma zona; en casa caben todas
export const MURO = 2
export const PODER = {
  carga: 'Suma 1 a su dado cuando ataca',
  escudo: 'Suma 1 a su dado cuando defiende',
  repite: 'Si saca un 1, vuelve a tirar',
  desempate: 'Si ataca y hay empate, ganáis',
  salta: 'Se mueve hasta dos zonas de golpe',
  cosecha: 'Su zona da un recurso más',
  cura: 'Si su grupo pierde, no vuelve a casa',
  minimo: 'Su dado nunca baja de 3',
}
const REFUERZOS = [['Muñeco de nieve', 'muneco'], ['Reno', 'reno'], ['Elfo', 'elfo'], ['Pingüino', 'pinguino']]
const otro = (e) => 1 - e
const copia = (S) => structuredClone(S)

// Al equipo pequeño se le suman refuerzos hasta igualar, con las ventajas que le falten
export function reparte(gente) {
  const J = gente.map(([name, eq, pod], id) => ({ id, name, eq, pod })), n = [0, 1].map((e) => J.filter((j) => j.eq === e))
  const e = n[0].length < n[1].length ? 0 : 1, tiene = n[e].map((j) => j.pod), faltan = n[otro(e)].map((j) => j.pod).filter((p) => !tiene.includes(p))
  for (let k = 0; n[e].length + k < n[otro(e)].length; k++) J.push({ id: J.length, name: REFUERZOS[k % 4][0], extra: REFUERZOS[k % 4][1], eq: e, pod: faltan[k] })
  return J
}

export function nueva(M, gente, { empieza = 0 } = {}) {
  const J = reparte(gente), uno = () => Object.fromEntries(RECURSOS.map((r) => [r, 1]))
  const S = { turno: 1, eq: empieza, J, pos: J.map((j) => M.base[j.eq]), o: M.zonas.map((z) => z.base ?? z.de ?? null), muro: M.zonas.map(() => 0), pts: [0, 0], cap: [0, 0], rec: [uno(), uno()], manda: [0, 0], cobro: null }
  // Salir primero es una ventaja pequeña: el otro equipo empieza con un punto y una muralla más
  S.pts[otro(empieza)] = 1; S.rec[otro(empieza)].material = 2
  return S
}
export const suyos = (S, e) => S.J.filter((j) => j.eq === e)
export const personas = (S, e) => suyos(S, e).filter((j) => !j.extra)
export const en = (S, z, e = null) => S.J.filter((j) => S.pos[j.id] === z && (e == null || j.eq === e))
export const lider = (S, e = S.eq) => { const p = personas(S, e); return p[S.manda[e] % p.length] }

// A dónde puede ir alguien: { zona: 'pie' | 'bus' }. La casa del otro equipo no se pisa.
export function destinos(S, M, j) {
  const p = S.J[j], a = S.pos[j], prohibida = M.base[otro(p.eq)], D = { [a]: 'pie' }
  let borde = [a]
  for (let k = 0; k < (p.pod === 'salta' ? 2 : 1); k++) borde = borde.flatMap((z) => M.vec[z]).filter((z) => z !== prohibida && !D[z] && (D[z] = 'pie'))
  M.zonas.forEach((_, z) => { if (z !== prohibida && !D[z]) D[z] = 'bus' })
  return D
}
export const enBus = (S, M, ord) => Object.entries(ord).filter(([j, z]) => destinos(S, M, +j)[z] === 'bus').length
export const planVacio = () => ({ ord: {}, ap: {}, muros: [] })
export const destino = (S, plan, j) => plan.ord[j] ?? S.pos[j]
// Quién ataca cada zona con este plan
export function ataques(S, plan) {
  const A = {}
  for (const j of suyos(S, S.eq)) { const z = destino(S, plan, j.id); if (S.o[z] !== S.eq) (A[z] ||= []).push(j.id) }
  return A
}
export function gasto(S, M, plan) {
  const g = Object.fromEntries(RECURSOS.map((r) => [r, 0]))
  g.transporte = enBus(S, M, plan.ord); g.material = plan.muros.length
  for (const x of Object.values(plan.ap)) for (const r of APOYOS) if (x[r]) g[r]++
  return g
}
// Devuelve el motivo si el plan no vale
export function pega(S, M, plan) {
  for (const [j, z] of Object.entries(plan.ord)) {
    if (S.J[j]?.eq !== S.eq) return 'Esa persona no es de tu equipo'
    if (!destinos(S, M, +j)[z]) return 'Ahí no se puede ir'
  }
  if (M.zonas.some((z, i) => z.base == null && suyos(S, S.eq).filter((j) => destino(S, plan, j.id) === i).length > CABEN)) return `En cada zona caben ${CABEN} como mucho`
  const A = ataques(S, plan), g = gasto(S, M, plan)
  if (Object.keys(plan.ap).some((z) => !A[z])) return 'Hay recursos puestos donde no atacas'
  if (new Set(plan.muros).size !== plan.muros.length || plan.muros.some((z) => S.o[z] !== S.eq || S.muro[z] || z === M.base[S.eq])) return 'Ahí no se puede poner una muralla'
  const r = RECURSOS.find((k) => g[k] > S.rec[S.eq][k])
  return r ? `No os queda tanto de ${r}` : null
}

const d6 = (rnd) => 1 + Math.floor(rnd() * 6)
// Un dado por persona, más el de la gente del barrio, que siempre defiende su zona
export function pelea(S, z, at, ap, rnd) {
  const tira = (j, ataca) => {
    const p = S.J[j].pod, t = { j, d: d6(rnd), mas: p === (ataca ? 'carga' : 'escudo') ? 1 : 0 }
    if (p === 'repite' && t.d === 1) { t.antes = 1; t.d = d6(rnd) }
    if (p === 'minimo' && t.d < 3) { t.antes = t.d; t.d = 3 }
    return t
  }
  const A = at.map((j) => tira(j, true)), df = S.o[z] == null ? [] : en(S, z, S.o[z]).map((j) => j.id), D = [{ barrio: 1, d: d6(rnd), mas: 0 }, ...df.map((j) => tira(j, false))]
  if (ap.energia) { const t = A.reduce((a, b) => (b.d < a.d ? b : a)), n = d6(rnd); t.energia = t.d; t.d = Math.max(t.d, n) }
  if (ap.alcohol) {
    const c = { copa: 1, d: d6(rnd), mas: 0 }
    if (c.d === 1) A.reduce((a, b) => (b.d + b.mas > a.d + a.mas ? b : a)).pedo = 1
    A.push(c)
  }
  if (ap.comida) A.forEach((t) => { if (!t.copa) t.mas++ })
  const suma = (l) => l.reduce((n, t) => n + (t.pedo ? 0 : t.d + t.mas), 0)
  const ta = suma(A), td = suma(D) + S.muro[z], des = (l) => l.some((j) => S.J[j].pod === 'desempate')
  return { z, eq: S.eq, dueno: S.o[z], ap, A, D, muro: S.muro[z], ta, td, gana: ta > td || (ta === td && des(at) && !des(df)) }
}
// Probabilidad de ganar, tirando muchas veces con las mismas reglas
export function opciones(S, z, at, ap = {}, n = 400, rnd = Math.random) { let g = 0; for (let i = 0; i < n; i++) g += pelea(S, z, at, ap, rnd).gana; return g / n }

export function cobra(S, M) {
  const e = S.eq, c = { pts: 0, zonas: 0, rec: {} }
  M.zonas.forEach((z, i) => {
    if (S.o[i] !== e || z.base != null) return
    c.pts += z.v; c.zonas++
    const n = 1 + (en(S, i, e).some((j) => j.pod === 'cosecha') ? 1 : 0)
    const cabe = Math.min(n, TOPE - S.rec[e][z.t]); S.rec[e][z.t] += cabe; if (cabe) c.rec[z.t] = (c.rec[z.t] || 0) + cabe
  })
  S.pts[e] += c.pts; S.cobro = c
}

// Cierra el turno: mueve, pelea zona a zona, reparte y pasa el turno al otro equipo, que cobra lo que haya aguantado
export function lanza(S0, M, plan, rnd = Math.random) {
  const mal = pega(S0, M, plan); if (mal) throw new Error(mal)
  const S = copia(S0), e = S.eq, A = ataques(S, plan), g = gasto(S, M, plan), sale = [...S.pos], batallas = []
  RECURSOS.forEach((r) => { S.rec[e][r] -= g[r] })
  plan.muros.forEach((z) => { S.muro[z] = MURO })
  for (const j of suyos(S, e)) S.pos[j.id] = destino(S, plan, j.id)
  for (const z of Object.keys(A).map(Number)) {
    const b = pelea(S, z, A[z], plan.ap[z] || {}, rnd), cura = (l) => l.some((j) => S.J[j].pod === 'cura')
    if (b.gana) {
      const df = b.dueno == null ? [] : en(S, z, b.dueno).map((j) => j.id)
      const refugio = cura(df) ? M.vec[z].find((v) => S.o[v] === b.dueno && v !== M.base[b.dueno] && en(S, v, b.dueno).length + df.length <= CABEN) : null
      df.forEach((j) => { S.pos[j] = refugio ?? M.base[b.dueno] })
      S.o[z] = e; S.muro[z] = 0; S.pts[e] += CAPTURA; S.cap[e]++; b.refugio = refugio ?? null
    } else {
      b.vuelven = cura(A[z]); A[z].forEach((j) => { S.pos[j] = M.base[e] })
      // vuelven a donde estaban si la zona sigue siendo suya y queda sitio
      if (b.vuelven) A[z].forEach((j) => { if (S.o[sale[j]] === e && en(S, sale[j], e).length < CABEN) S.pos[j] = sale[j] })
      S.muro[z] = 0 // aguantar el golpe también tira la muralla
    }
    batallas.push(b)
  }
  // Quien volvía a una zona que ya no es suya, a casa
  suyos(S, e).forEach((j) => { if (S.o[S.pos[j.id]] !== e) S.pos[j.id] = M.base[e] })
  S.manda[e]++; S.eq = otro(e); S.turno++
  cobra(S, M)
  return { S, batallas }
}

// ---------- lo que juega solo (ensayo y simulador) ----------
const dist = [[1]]
for (let n = 1; n <= 10; n++) { dist[n] = Array(n * 6 + 1).fill(0); dist[n - 1].forEach((p, s) => { for (let d = 1; d <= 6; d++) dist[n][s + d] += p / 6 }) }
const memo = {}
const gana = (a, d, mas) => { const k = `${a}|${d}|${mas}`; if (memo[k] == null) { let p = 0; dist[a].forEach((x, i) => dist[d].forEach((y, k2) => { if (i + mas > k2) p += x * y })); memo[k] = p } return memo[k] }

export function piensa(S, M, rnd = Math.random, { arrojo = 1 } = {}) {
  const e = S.eq, yo = suyos(S, e), ellos = suyos(S, otro(e)), base = M.base[e], buses = S.rec[e].transporte
  const vale = (z) => CAPTURA + M.zonas[z].v * 2 + 0.8
  const cerca = M.zonas.map((_, z) => ellos.filter((j) => destinos(S, M, j.id)[z] === 'pie').length)
  const D = yo.map((j) => destinos(S, M, j.id)), pos = yo.map((j) => S.pos[j.id])
  const nota = () => {
    const n = M.zonas.map(() => 0); let v = 0, b = 0
    pos.forEach((z, i) => { n[z]++; if (D[i][z] === 'bus') { b++; v -= 0.8 } if (z === base) v -= 0.5 })
    if (b > buses || n.some((k, i) => k > CABEN && i !== base)) return -99
    M.zonas.forEach((z, i) => {
      if (z.base != null) return
      const amenaza = Math.min(cerca[i], 3)
      if (S.o[i] === e) { if (amenaza) v -= gana(amenaza, 1 + n[i], -S.muro[i]) * vale(i) * 0.4 }
      else if (n[i]) { const p = gana(n[i], 1 + (S.o[i] == null ? 0 : en(S, i, S.o[i]).length), -S.muro[i]); v += arrojo * p * vale(i) - (1 - p) * 0.5 * n[i] - (amenaza ? p * gana(amenaza, 1 + n[i], 0) * 1.2 : 0) }
    })
    return v
  }
  let mejor = nota()
  for (let vuelta = 0; vuelta < 4; vuelta++) {
    let cambia = false
    for (const i of yo.map((_, k) => k).sort(() => rnd() - 0.5)) for (const z of Object.keys(D[i]).map(Number)) {
      const antes = pos[i]; if (z === antes) continue
      pos[i] = z; const v = nota()
      if (v > mejor + 1e-9) { mejor = v; cambia = true } else pos[i] = antes
    }
    // y en grupo: de dos o tres en dos o tres sobre la misma zona, que solo nadie se atreve
    for (let k = 0; k < 220; k++) {
      const z = Math.floor(rnd() * M.zonas.length), l = yo.map((_, i) => i).filter((i) => D[i][z] && pos[i] !== z).sort(() => rnd() - 0.5).slice(0, 2 + (k % 2))
      if (l.length < 2) continue
      const antes = l.map((i) => pos[i]); l.forEach((i) => { pos[i] = z }); const v = nota()
      if (v > mejor + 1e-9) { mejor = v; cambia = true } else l.forEach((i, q) => { pos[i] = antes[q] })
    }
    if (!cambia) break
  }
  const plan = planVacio()
  yo.forEach((j, i) => { if (pos[i] !== S.pos[j.id]) plan.ord[j.id] = pos[i] })
  // Recursos: cada uno, donde más sube las opciones
  const A = ataques(S, plan), quedan = { ...S.rec[e] }
  const p = (z, x) => { const n = A[z].length, d = 1 + (S.o[z] == null ? 0 : en(S, +z, S.o[z]).length); return gana(n + (x.alcohol ? 1 : 0), d, (x.comida ? n : 0) + (x.energia ? 1 : 0) - S.muro[z]) }
  for (const r of ['comida', 'alcohol', 'energia']) while (quedan[r] > 0) {
    const c = Object.keys(A).filter((z) => !plan.ap[z]?.[r]).map((z) => { const x = plan.ap[z] || {}; return [z, (p(z, { ...x, [r]: 1 }) - p(z, x)) * vale(z)] }).sort((a, b) => b[1] - a[1])[0]
    if (!c || c[1] < 0.35) break
    ;(plan.ap[c[0]] ||= {})[r] = 1; quedan[r]--
  }
  const n = (z) => yo.filter((j, i) => pos[i] === z).length
  M.zonas.map((_, z) => z).filter((z) => S.o[z] === e && z !== base && !S.muro[z] && cerca[z]).sort((a, b) => vale(b) + n(b) - vale(a) - n(a)).slice(0, quedan.material).forEach((z) => plan.muros.push(z))
  return plan
}
