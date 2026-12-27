// Comprueba los casos del Murdokupiña: que cada uno tenga una sola solución y que se pueda sacar razonando, sin probar a ver qué pasa.
//   node scripts/murdoku.mjs casos.json
import { readFileSync } from 'node:fs'
import { aSolas, cumple, esChica, plano } from '../src/murdoku.js'

const f = (i, n) => (i / n) | 0
const SUELTAS = new Set(['en', 'junto', 'lejos', 'zona', 'fuera', 'fila', 'col']) // solo dependen de dónde está uno mismo
const DOS = new Set(['arriba', 'abajo', 'izq', 'der', 'con'])

const inicio = (c, m) => Object.fromEntries(c.gente.map((g) => [g.p, m.zona.map((_, i) => i).filter((i) => m.libre[i] && g.r.every((r) => !SUELTAS.has(r[0]) || cumple({ ...m, gente: [g.p] }, { [g.p]: i }, g.p, r)))]))

// Todas las soluciones (para al llegar a max)
export function soluciones(c, max = 2) {
  const m = plano(c), cand = inicio(c, m), orden = [...c.gente].sort((a, b) => cand[a.p].length - cand[b.p].length), pos = {}, out = []
  const fila = new Set(), col = new Set()
  const va = (k) => {
    if (out.length >= max) return
    if (k === orden.length) { if (c.gente.every((g) => g.r.every((r) => cumple(m, pos, g.p, r))) && aSolas(m, pos, c.v)) out.push({ ...pos }); return }
    const g = orden[k]
    for (const i of cand[g.p]) {
      const y = f(i, m.n), x = i % m.n
      if (fila.has(y) || col.has(x)) continue
      pos[g.p] = i
      const mal = orden.slice(0, k + 1).some((o) => o.r.some((r) => DOS.has(r[0]) && pos[r[1]] != null && !cumple(m, pos, o.p, r)))
      if (!mal) { fila.add(y); col.add(x); va(k + 1); fila.delete(y); col.delete(x) }
      delete pos[g.p]
    }
  }
  va(0)
  return out
}

// Resuelve como lo haría una persona: tacha casillas imposibles hasta que no queda ninguna duda.
// Devuelve { ok, nivel, vueltas }: nivel 1 = pistas y filas; 2 = relaciones entre dos; 3 = quién puede estar con quién; 4 = grupos de filas o columnas
export function razona(c) {
  const m = plano(c), { n, zona } = m, C = inicio(c, m), P = m.gente
  let nivel = 1, vueltas = 0
  const quita = (p, si) => { const a = C[p].length; C[p] = C[p].filter(si); return C[p].length < a }
  const uno = () => {
    let h = false
    for (const p of P) if (C[p].length === 1) { const i = C[p][0]; for (const q of P) if (q !== p) h = quita(q, (j) => f(j, n) !== f(i, n) && j % n !== i % n) || h }
    for (const eje of [(i) => f(i, n), (i) => i % n]) for (let k = 0; k < n; k++) { const ps = P.filter((p) => C[p].some((i) => eje(i) === k)); if (ps.length === 1) h = quita(ps[0], (i) => eje(i) === k) || h }
    return h
  }
  const dos = () => {
    let h = false
    for (const g of c.gente) for (const r of g.r) if (DOS.has(r[0])) {
      const vale = (i, j) => f(i, n) !== f(j, n) && i % n !== j % n && cumple({ ...m, gente: [g.p, r[1]] }, { [g.p]: i, [r[1]]: j }, g.p, r)
      h = quita(g.p, (i) => C[r[1]].some((j) => vale(i, j))) || h
      h = quita(r[1], (j) => C[g.p].some((i) => vale(i, j))) || h
    }
    return h
  }
  // Pistas sobre la compañía: por cada sala posible, quién está seguro dentro y quién podría estar
  const cabe = (p, tipo, a) => (z) => {
    const otros = P.filter((q) => q !== p), dentro = otros.filter((q) => C[q].every((i) => zona[i] === z)), puede = otros.filter((q) => C[q].some((i) => zona[i] === z))
    if (tipo === 'solo') return dentro.length === 0
    if (tipo === 'gente') return dentro.length <= a - 1 && puede.length >= a - 1
    if (tipo === 'chicos') return !dentro.some(esChica) && puede.some((q) => !esChica(q))
    return dentro.every(esChica) && puede.some(esChica)
  }
  const tres = () => {
    let h = false
    const reglas = c.gente.flatMap((g) => g.r.filter((r) => ['solo', 'gente', 'chicos', 'chicas'].includes(r[0])).map((r) => [g.p, r[0], r[1]]))
    for (const [p, t, a] of [...reglas, [c.v, 'gente', 2]]) {
      const ok = cabe(p, t, a)
      h = quita(p, (i) => ok(zona[i])) || h
      const zs = new Set(C[p].map((i) => zona[i]))
      if (zs.size !== 1) continue
      const z = [...zs][0], otros = P.filter((q) => q !== p), esta = (q) => C[q].every((i) => zona[i] === z)
      if (t === 'solo') for (const q of otros) h = quita(q, (i) => zona[i] !== z) || h
      if (t === 'chicos') for (const q of otros.filter(esChica)) h = quita(q, (i) => zona[i] !== z) || h
      if (t === 'chicas') for (const q of otros.filter((q) => !esChica(q))) h = quita(q, (i) => zona[i] !== z) || h
      if (t === 'gente') {
        const d = otros.filter(esta), pu = otros.filter((q) => C[q].some((i) => zona[i] === z))
        if (d.length === a - 1) for (const q of otros) if (!d.includes(q)) h = quita(q, (i) => zona[i] !== z) || h
        if (pu.length === a - 1) for (const q of pu) h = quita(q, (i) => zona[i] === z) || h
      }
    }
    return h
  }
  // Si dos (o tres) personas se reparten dos (o tres) filas, ahí no cabe nadie más
  const cuatro = (max) => {
    let h = false
    for (const eje of [(i) => f(i, n), (i) => i % n]) {
      const E = P.map((p) => new Set(C[p].map(eje)))
      const va = (k, s, u) => { if (s.length >= 2 && u.size === s.length) for (let q = 0; q < P.length; q++) if (!s.includes(q)) h = quita(P[q], (i) => !u.has(eje(i))) || h
        if (s.length === max) return
        for (let q = k; q < P.length; q++) { const w = new Set([...u, ...E[q]]); if (w.size <= max) va(q + 1, [...s, q], w) } }
      va(0, [], new Set())
    }
    return h
  }
  for (;;) {
    vueltas++
    if (P.some((p) => !C[p].length)) return { ok: false, roto: true, nivel, vueltas }
    if (uno()) continue
    if (P.every((p) => C[p].length === 1)) return { ok: true, nivel, vueltas, pos: Object.fromEntries(P.map((p) => [p, C[p][0]])) }
    if (dos()) { nivel = Math.max(nivel, 2); continue }
    if (tres()) { nivel = Math.max(nivel, 3); continue }
    if (cuatro(2)) { nivel = Math.max(nivel, 4); continue }
    if (cuatro(3)) { nivel = Math.max(nivel, 5); continue }
    return { ok: false, nivel, vueltas, quedan: P.reduce((a, p) => a + C[p].length, 0) }
  }
}

if (process.argv[1]?.endsWith('scripts/murdoku.mjs') && process.argv[2]) {
  let mal = 0
  for (const c of JSON.parse(readFileSync(process.argv[2], 'utf8'))) {
    const s = soluciones(c), r = razona(c), m = plano(c), malo = s[0] && aSolas(m, s[0], c.v)
    const ok = s.length === 1 && r.ok && (!c.sol || c.gente.every((g) => c.sol[g.p] === s[0][g.p])) && (!c.q || c.q === malo)
    if (!ok) mal++
    console.log(ok ? '✓' : '✗', c.k, c.lugar, `${c.n}x${c.n}`, `soluciones: ${s.length}${s.length > 1 ? ' o más' : ''}`, r.ok ? `razonable (nivel ${r.nivel}, ${r.vueltas} vueltas)` : 'NO sale razonando', `malo: ${malo}`)
  }
  process.exit(mal ? 1 : 0)
}
