// El motor del ajedrez: reglas completas (con los modos de juego) y una máquina que piensa. Sin nada de fuera, para poder ir en un Web Worker.
// En la app de verdad quien manda en las reglas es el servidor (supabase/115_ajedrez.sql): aquí se decide qué mueve la máquina y se juega el ensayo.
// La fuerza se mide en posiciones miradas, no en segundos: juega igual en un móvil viejo que en uno nuevo.

// Tablero 0x88: fila * 16 + columna, con la fila 0 en la octava. Piezas: 1 peón, 2 caballo, 3 alfil, 4 torre, 5 dama, 6 rey; las negras, +8
const LETRA = '.PNBRQK..pnbrqk', a88 = (s) => (s >> 3) * 16 + (s & 7), a64 = (q) => (q >> 4) * 8 + (q & 7)
const nom = (q) => String.fromCharCode(97 + (q & 7)) + (8 - (q >> 4)), sq = (c) => (8 - +c[1]) * 16 + c.charCodeAt(0) - 97
const RECTAS = [-16, 16, -1, 1], DIAG = [-17, -15, 15, 17], TODAS = [...RECTAS, ...DIAG], SALTOS = [-33, -31, -18, -14, 14, 18, 31, 33]
const VA = [0, 0, SALTOS, DIAG, RECTAS, TODAS, TODAS]
const CENTRO = new Set(['d4', 'e4', 'd5', 'e5'].map(sq))
const MATE = 30000

// Cuánto vale cada pieza y cada casilla, al principio y al final de la partida. Vistas desde las blancas, de a8 a h1
const VALE = [[82, 337, 365, 477, 1025, 0], [94, 281, 297, 512, 936, 0]], FASE = [0, 0, 1, 1, 2, 4, 0]
const CASAS = [[
  [0, 0, 0, 0, 0, 0, 0, 0, 98, 134, 61, 95, 68, 126, 34, -11, -6, 7, 26, 31, 65, 56, 25, -20, -14, 13, 6, 21, 23, 12, 17, -23, -27, -2, -5, 12, 17, 6, 10, -25, -26, -4, -4, -10, 3, 3, 33, -12, -35, -1, -20, -23, -15, 24, 38, -22, 0, 0, 0, 0, 0, 0, 0, 0],
  [-167, -89, -34, -49, 61, -97, -15, -107, -73, -41, 72, 36, 23, 62, 7, -17, -47, 60, 37, 65, 84, 129, 73, 44, -9, 17, 19, 53, 37, 69, 18, 22, -13, 4, 16, 13, 28, 19, 21, -8, -23, -9, 12, 10, 19, 17, 25, -16, -29, -53, -12, -3, -1, 18, -14, -19, -105, -21, -58, -33, -17, -28, -19, -23],
  [-29, 4, -82, -37, -25, -42, 7, -8, -26, 16, -18, -13, 30, 59, 18, -47, -16, 37, 43, 40, 35, 50, 37, -2, -4, 5, 19, 50, 37, 37, 7, -2, -6, 13, 13, 26, 34, 12, 10, 4, 0, 15, 15, 15, 14, 27, 18, 10, 4, 15, 16, 0, 7, 21, 33, 1, -33, -3, -14, -21, -13, -12, -39, -21],
  [32, 42, 32, 51, 63, 9, 31, 43, 27, 32, 58, 62, 80, 67, 26, 44, -5, 19, 26, 36, 17, 45, 61, 16, -24, -11, 7, 26, 24, 35, -8, -20, -36, -26, -12, -1, 9, -7, 6, -23, -45, -25, -16, -17, 3, 0, -5, -33, -44, -16, -20, -9, -1, 11, -6, -71, -19, -13, 1, 17, 16, 7, -37, -26],
  [-28, 0, 29, 12, 59, 44, 43, 45, -24, -39, -5, 1, -16, 57, 28, 54, -13, -17, 7, 8, 29, 56, 47, 57, -27, -27, -16, -16, -1, 17, -2, 1, -9, -26, -9, -10, -2, -4, 3, -3, -14, 2, -11, -2, -5, 2, 14, 5, -35, -8, 11, 2, 8, 15, -3, 1, -1, -18, -9, 10, -15, -25, -31, -50],
  [-65, 23, 16, -15, -56, -34, 2, 13, 29, -1, -20, -7, -8, -4, -38, -29, -9, 24, 2, -16, -20, 6, 22, -22, -17, -20, -12, -27, -30, -25, -14, -36, -49, -1, -27, -39, -46, -44, -33, -51, -14, -14, -22, -46, -44, -30, -15, -27, 1, 7, -8, -64, -43, -16, 9, 8, -15, 36, 12, -54, 8, -28, 24, 14],
], [
  [0, 0, 0, 0, 0, 0, 0, 0, 178, 173, 158, 134, 147, 132, 165, 187, 94, 100, 85, 67, 56, 53, 82, 84, 32, 24, 13, 5, -2, 4, 17, 17, 13, 9, -3, -7, -7, -8, 3, -1, 4, 7, -6, 1, 0, -5, -1, -8, 13, 8, 8, 10, 13, 0, 2, -7, 0, 0, 0, 0, 0, 0, 0, 0],
  [-58, -38, -13, -28, -31, -27, -63, -99, -25, -8, -25, -2, -9, -25, -24, -52, -24, -20, 10, 9, -1, -9, -19, -41, -17, 3, 22, 22, 22, 11, 8, -18, -18, -6, 16, 25, 16, 17, 4, -18, -23, -3, -1, 15, 10, -3, -20, -22, -42, -20, -10, -5, -2, -20, -23, -44, -29, -51, -23, -15, -22, -18, -50, -64],
  [-14, -21, -11, -8, -7, -9, -17, -24, -8, -4, 7, -12, -3, -13, -4, -14, 2, -8, 0, -1, -2, 6, 0, 4, -3, 9, 12, 9, 14, 10, 3, 2, -6, 3, 13, 19, 7, 10, -3, -9, -12, -3, 8, 10, 13, 3, -7, -15, -14, -18, -7, -1, 4, -9, -15, -27, -23, -9, -23, -5, -9, -16, -5, -17],
  [13, 10, 18, 15, 12, 12, 8, 5, 11, 13, 13, 11, -3, 3, 8, 3, 7, 7, 7, 5, 4, -3, -5, -3, 4, 3, 13, 1, 2, 1, -1, 2, 3, 5, 8, 4, -5, -6, -8, -11, -4, 0, -5, -1, -7, -12, -8, -16, -6, -6, 0, 2, -9, -9, -11, -3, -9, 2, 3, -1, -5, -13, 4, -20],
  [-9, 22, 22, 27, 27, 19, 10, 20, -17, 20, 32, 41, 58, 25, 30, 0, -20, 6, 9, 49, 47, 35, 19, 9, 3, 22, 24, 45, 57, 40, 57, 36, -18, 28, 19, 47, 31, 34, 39, 23, -16, -27, 15, 6, 9, 17, 10, 5, -22, -23, -30, -16, -16, -23, -36, -32, -33, -28, -22, -43, -5, -32, -20, -41],
  [-74, -35, -18, -18, -11, 15, 4, -17, -12, 17, 14, 17, 17, 38, 23, 11, 10, 17, 23, 15, 20, 45, 44, 13, -8, 22, 24, 27, 26, 33, 26, 3, -18, -4, 21, 24, 27, 23, 9, -11, -19, -3, 11, 21, 23, 16, 7, -9, -27, -11, 4, 13, 14, 4, -5, -17, -53, -34, -21, -11, -28, -14, -24, -43],
]]
const PUNTOS = [0, 1].map((f) => Array.from({ length: 16 }, (_, p) => Int16Array.from({ length: 128 }, (_, q) => { const t = p & 7; return !t || t > 6 || q & 0x88 ? 0 : VALE[f][t - 1] + CASAS[f][t - 1][a64(q) ^ (p & 8 ? 56 : 0)] })))

export const azar = (semilla) => { let a = semilla | 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
// Números al azar (siempre los mismos) para reconocer posiciones repetidas
const Z = (() => { const r = azar(724), n = () => (r() * 4294967296) | 0; return [0, 1].map(() => Int32Array.from({ length: 16 * 128 + 200 }, n)) })()
const Z_TURNO = 16 * 128, Z_ENR = Z_TURNO + 1, Z_PASO = Z_ENR + 16, Z_JAQUES = Z_PASO + 128

// Una jugada es un número: desde | hasta << 7 | en qué corona << 14
export class Pos {
  constructor(inicio, modo = 'clasico') {
    this.b = new Uint8Array(128); this.modo = modo; this.t = 0; this.enr = ['loca', 'peones'].includes(modo) ? 0 : 15; this.ep = -1; this.cinc = 0; this.jaques = [0, 0]; this.rey = [0, 0]
    this.mg = 0; this.eg = 0; this.fase = 0; this.h1 = 0; this.h2 = 0; this.pila = []; this.nodos = 0
    ;[...inicio].forEach((c, s) => { if (c !== '.') this.pon(a88(s), LETRA.indexOf(c)) })
  }
  get turno() { return this.t ? 'b' : 'w' }
  get tablero() { let x = ''; for (let s = 0; s < 64; s++) { const p = this.b[a88(s)]; x += p ? LETRA[p] : '.' } return x }
  pon(q, p) { const s = p & 8 ? -1 : 1; this.b[q] = p; this.mg += s * PUNTOS[0][p][q]; this.eg += s * PUNTOS[1][p][q]; this.fase += FASE[p & 7]; this.h1 ^= Z[0][p * 128 + q]; this.h2 ^= Z[1][p * 128 + q]; if ((p & 7) === 6) this.rey[p >> 3] = q }
  quita(q) { const p = this.b[q], s = p & 8 ? -1 : 1; this.b[q] = 0; this.mg -= s * PUNTOS[0][p][q]; this.eg -= s * PUNTOS[1][p][q]; this.fase -= FASE[p & 7]; this.h1 ^= Z[0][p * 128 + q]; this.h2 ^= Z[1][p * 128 + q]; return p }
  // La posición con todo lo que cuenta (a quién le toca, enroques, al paso y jaques dados)
  clave(k) { const z = Z[k]; return (k ? this.h2 : this.h1) ^ (this.t ? z[Z_TURNO] : 0) ^ z[Z_ENR + this.enr] ^ (this.ep < 0 ? 0 : z[Z_PASO + this.ep]) ^ (this.modo === 'jaques' ? z[Z_JAQUES + this.jaques[0]] ^ z[Z_JAQUES + 4 + this.jaques[1]] : 0) }

  // ¿Ataca el lado c la casilla q?
  atacada(q, c) {
    const b = this.b, n = c * 8, d = c ? -16 : 16
    let x = q + d - 1; if (!(x & 0x88) && b[x] === n + 1) return true
    x = q + d + 1; if (!(x & 0x88) && b[x] === n + 1) return true
    for (let i = 0; i < 8; i++) {
      x = q + SALTOS[i]; if (!(x & 0x88) && b[x] === n + 2) return true
      const v = TODAS[i]; x = q + v
      if (x & 0x88) continue
      if (b[x] === n + 6) return true
      while (!(x & 0x88)) { const p = b[x]; if (p) { if (p === n + 5 || p === n + (i < 4 ? 4 : 3)) return true; break } x += v }
    }
    return false
  }
  jaque() { return this.atacada(this.rey[this.t], this.t ^ 1) }

  // Jugadas sin mirar si dejan al rey en jaque; con come, solo las que comen o coronan
  genera(come) {
    const { b, t } = this, L = [], mio = t * 8
    const peon = (f, h) => { if (h >> 4 === (t ? 7 : 0)) { L.push(f | (h << 7) | (5 << 14)); if (!come) L.push(f | (h << 7) | (4 << 14), f | (h << 7) | (3 << 14), f | (h << 7) | (2 << 14)) } else L.push(f | (h << 7)) }
    for (let f = 0; f < 128; f++) {
      if (f & 0x88) { f += 7; continue }
      const p = b[f]; if (!p || (p & 8) !== mio) continue
      const k = p & 7
      if (k === 1) {
        const d = t ? 16 : -16, h = f + d
        if (!b[h] && (!come || h >> 4 === (t ? 7 : 0))) { peon(f, h); if (!come && f >> 4 === (t ? 1 : 6) && !b[h + d]) L.push(f | ((h + d) << 7)) }
        for (let l = -1; l < 2; l += 2) { const x = h + l; if (!(x & 0x88) && (x === this.ep || (b[x] && (b[x] & 8) !== mio))) peon(f, x) }
        continue
      }
      const v = VA[k]
      for (let i = 0; i < v.length; i++) for (let x = f + v[i]; !(x & 0x88); x += v[i]) { const o = b[x]; if (o) { if ((o & 8) !== mio) L.push(f | (x << 7)); break } if (!come) L.push(f | (x << 7)); if (k === 2 || k === 6) break }
      if (k === 6 && !come && this.enr & (t ? 12 : 3) && !this.atacada(f, t ^ 1)) {
        if (this.enr & (t ? 4 : 1) && !b[f + 1] && !b[f + 2] && !this.atacada(f + 1, t ^ 1)) L.push(f | ((f + 2) << 7))
        if (this.enr & (t ? 8 : 2) && !b[f - 1] && !b[f - 2] && !b[f - 3] && !this.atacada(f - 1, t ^ 1)) L.push(f | ((f - 2) << 7))
      }
    }
    return L
  }
  // Hace la jugada; si deja al propio rey en jaque, la deshace y devuelve false
  haz(m) {
    const f = m & 127, h = (m >> 7) & 127, cor = m >> 14, { t } = this, p = this.b[f]
    const u = { m, h1: this.clave(0), h2: this.clave(1), enr: this.enr, ep: this.ep, cinc: this.cinc, come: 0, en: h, da: false, j: this.jaques[t] }
    this.pila.push(u)
    this.quita(f)
    if ((p & 7) === 1 && h === this.ep) u.en = h + (t ? -16 : 16)
    if (this.b[u.en]) u.come = this.quita(u.en)
    this.pon(h, cor ? cor | (t * 8) : p)
    if ((p & 7) === 6 && Math.abs(f - h) === 2) this.pon((f + h) >> 1, this.quita(h > f ? f + 3 : f - 4))
    this.ep = -1
    if ((p & 7) === 1 && Math.abs(f - h) === 32) { const r = 1 | ((t ^ 1) * 8); if ((!((h - 1) & 0x88) && this.b[h - 1] === r) || (!((h + 1) & 0x88) && this.b[h + 1] === r)) this.ep = (f + h) >> 1 }
    if (this.enr) for (const q of [f, h]) this.enr &= q === 116 ? 12 : q === 4 ? 3 : q === 119 ? 14 : q === 112 ? 13 : q === 7 ? 11 : q === 0 ? 7 : 15
    this.cinc = (p & 7) === 1 || u.come ? 0 : this.cinc + 1
    this.t = t ^ 1
    if (this.atacada(this.rey[t], t ^ 1)) { this.deshaz(); return false }
    u.da = this.jaque()
    if (u.da && this.modo === 'jaques') this.jaques[t]++
    return true
  }
  deshaz() {
    const u = this.pila.pop(), f = u.m & 127, h = (u.m >> 7) & 127
    this.t ^= 1
    const { t } = this, p = this.quita(h), era = u.m >> 14 ? 1 | (t * 8) : p
    if ((era & 7) === 6 && Math.abs(f - h) === 2) this.pon(h > f ? f + 3 : f - 4, this.quita((f + h) >> 1))
    this.pon(f, era)
    if (u.come) this.pon(u.en, u.come)
    this.enr = u.enr; this.ep = u.ep; this.cinc = u.cinc; this.jaques[t] = u.j
  }
  // ¿Gana quien acaba de mover por la regla de su modo?
  corona() { const o = this.t ^ 1; return this.modo === 'colina' ? CENTRO.has(this.rey[o]) : this.modo === 'jaques' && this.jaques[o] > 2 }
  veces() { const a = this.clave(0), b = this.clave(1); let n = 1; for (let i = this.pila.length - 2, tope = this.pila.length - this.cinc; i >= tope && i >= 0; i -= 2) if (this.pila[i].h1 === a && this.pila[i].h2 === b) n++; return n }

  // ---- Para jugar: jugadas escritas como «e2e4» o «e7e8q» ----
  validas() { return this.genera().filter((m) => this.haz(m) && (this.deshaz(), true)) }
  escribe(m) { return nom(m & 127) + nom((m >> 7) & 127) + (m >> 14 ? 'nbrq'[(m >> 14) - 2] : '') }
  legales() { return this.validas().map((m) => this.escribe(m)) }
  juega(x) { return this.haz(sq(x) | (sq(x.slice(2)) << 7) | ((x[4] ? 'nbrq'.indexOf(x[4]) + 2 : 0) << 14)) }
  // ¿Le quedan piezas para ganar al lado c?
  puede(c) { const x = [...this.b].filter((p) => p && p >> 3 === c && (p & 7) < 6).map((p) => p & 7); return this.modo === 'colina' || (this.modo === 'jaques' ? x.length > 0 : x.length > 1 || x.some((k) => k === 1 || k > 3)) }
  // null si sigue; si no, quién gana ('w', 'b' o null) y por qué
  fin() {
    const yo = this.t ? 'w' : 'b'
    if (this.corona()) return { gana: yo, motivo: this.modo }
    if (!this.validas().length) return this.jaque() ? { gana: yo, motivo: 'mate' } : { gana: null, motivo: 'ahogado' }
    const x = []; this.b.forEach((p, q) => { if (p && (p & 7) < 6) x.push([p & 7, (q + (q >> 4)) & 1]) })
    if (this.modo !== 'colina' && (!x.length || (this.modo !== 'jaques' && x.every(([k]) => k < 4 && k > 1) && (x.length === 1 || x.every(([k, c]) => k === 3 && c === x[0][1]))))) return { gana: null, motivo: 'material' }
    if (this.veces() > 2) return { gana: null, motivo: 'repite' }
    return this.cinc > 99 ? { gana: null, motivo: 'cincuenta' } : null
  }

  // ---- Para pensar ----
  valora() {
    const f = Math.min(24, this.fase)
    let v = ((this.mg * f + this.eg * (24 - f)) / 24) | 0
    const lejos = (q) => Math.max(Math.abs((q >> 4) - 3.5), Math.abs((q & 7) - 3.5)) - 0.5
    if (this.modo === 'colina') v += 45 * (lejos(this.rey[1]) - lejos(this.rey[0])) + 0
    if (this.modo === 'jaques') v += [0, 90, 260, 0][this.jaques[0]] - [0, 90, 260, 0][this.jaques[1]]
    // con el final ganado, a arrinconar al rey
    if (f < 9 && Math.abs(this.eg) > 350) { const s = this.eg > 0 ? 1 : -1, r = this.rey[s > 0 ? 1 : 0], m = this.rey[s > 0 ? 0 : 1]; v += s * (12 * lejos(r) + 5 * (14 - Math.abs((r >> 4) - (m >> 4)) - Math.abs((r & 7) - (m & 7)))) }
    return (this.t ? -v : v) + 10
  }
}

class Alto extends Error {}
class Cabeza {
  constructor(pos, tope) { this.p = pos; this.tope = tope; this.n = 0; const N = 1 << 16; this.N = N - 1; this.tk = new Int32Array(N); this.tm = new Int32Array(N); this.tv = new Int16Array(N); this.td = new Int8Array(N); this.tf = new Uint8Array(N); this.mata = []; this.fue = new Int32Array(16 * 128) }
  ordena(L, buena, ply) {
    const { b } = this.p, k = this.mata[ply] || [], v = new Map()
    for (const m of L) { const h = (m >> 7) & 127, c = b[h] & 7; v.set(m, m === buena ? 1e9 : c || m >> 14 ? 1e7 + (c + (m >> 14)) * 100 - (b[m & 127] & 7) : m === k[0] ? 9e6 : m === k[1] ? 8e6 : this.fue[(b[m & 127] << 7) | h]) }
    return L.sort((x, y) => v.get(y) - v.get(x))
  }
  quieta(a, be, ply) {
    if (++this.n > this.tope) throw new Alto()
    const p = this.p, v = p.valora()
    if (v >= be || ply > 40) return v
    if (v > a) a = v
    for (const m of this.ordena(p.genera(true), 0, ply)) {
      const c = p.b[(m >> 7) & 127] & 7
      if (!(m >> 14) && v + (c ? VALE[1][c - 1] : 94) + 180 < a) continue
      if (!p.haz(m)) continue
      const x = p.corona() ? MATE - ply : -this.quieta(-be, -a, ply + 1)
      p.deshaz()
      if (x >= be) return x
      if (x > a) a = x
    }
    return a
  }
  // Lo de siempre: alfa-beta con tabla de posiciones, jugada nula y menos profundidad para las que parecen malas
  mira(d, a, be, ply, nula = true) {
    const p = this.p
    if (ply && (p.cinc > 99 || p.veces() > 1)) return 0
    const jaque = p.pila.length ? p.pila.at(-1).da : p.jaque()
    if (jaque) d++
    if (d <= 0) return this.quieta(a, be, ply)
    if (++this.n > this.tope) throw new Alto()
    const h = p.clave(0), i = h & this.N, k = p.clave(1), hay = this.tk[i] === k, a0 = a
    if (hay && ply && this.td[i] >= d) { const v = this.tv[i], f = this.tf[i]; if (f === 0 || (f === 1 && v >= be) || (f === 2 && v <= a)) return v }
    if (nula && !jaque && d > 2 && ply && be < MATE - 200 && p.fase > 4 && p.modo !== 'colina' && p.valora() >= be) {
      const u = { m: 0, h1: p.clave(0), h2: p.clave(1), da: false }, { ep, cinc } = p
      p.pila.push(u); p.t ^= 1; p.ep = -1; p.cinc = 0
      let v; try { v = -this.mira(d - 3, -be, -be + 1, ply + 1, false) } finally { while (p.pila.at(-1) !== u) p.deshaz(); p.pila.pop(); p.t ^= 1; p.ep = ep; p.cinc = cinc }
      if (v >= be) return be
    }
    let mejor = 0, top = -MATE * 2, n = 0
    for (const m of this.ordena(p.genera(), hay ? this.tm[i] : 0, ply)) {
      const calla = !p.b[(m >> 7) & 127] && !(m >> 14), pz = p.b[m & 127]
      if (!p.haz(m)) continue
      n++
      let v
      try {
        if (p.corona()) v = MATE - ply
        else if (n === 1) v = -this.mira(d - 1, -be, -a, ply + 1)
        else {
          v = -this.mira(d - 1 - (d > 2 && n > 4 && calla && !jaque && !p.pila.at(-1).da ? (n > 12 ? 2 : 1) : 0), -a - 1, -a, ply + 1)
          if (v > a) v = -this.mira(d - 1, -be, -a, ply + 1)
        }
      } finally { p.deshaz() }
      if (v > top) { top = v; mejor = m }
      if (v > a) a = v
      if (a >= be) { if (calla) { const k = (this.mata[ply] ||= []); if (k[0] !== m) { k[1] = k[0]; k[0] = m } this.fue[(pz << 7) | ((m >> 7) & 127)] += d * d } break }
    }
    if (!n) return jaque ? -MATE + ply : 0
    if (Math.abs(top) < MATE - 200) { this.tk[i] = k; this.tm[i] = mejor; this.tv[i] = top; this.td[i] = d; this.tf[i] = top >= be ? 1 : top > a0 ? 0 : 2 }
    return top
  }
}

// Lo que cree que vale una jugada ya hecha quien no se fija en todo: no cuenta con las respuestas de las piezas del otro que no ha visto
function sinVer(c, prof, tapadas) {
  const p = c.p, jaque = p.pila.at(-1).da, calla = prof < 2 && !jaque // sin mirar más allá, solo le preocupa que le coman algo
  let v = calla ? p.valora() : -MATE * 2, hay = false
  for (const x of c.ordena(p.genera(calla), 0, 1)) {
    if (tapadas.has(x & 127) || !p.haz(x)) continue
    hay = true
    const w = p.corona() ? MATE : -c.mira(prof - 2, -MATE * 2, -v, 2)
    p.deshaz()
    if (w > v) v = w
  }
  return hay || calla ? -v : p.validas().length ? -p.valora() : jaque ? MATE : 0
}

// Qué mueve la máquina. nivel: { nodos, prof, ruido, despiste, ciego }. La semilla hace que, ante la misma partida, conteste siempre lo mismo.
// ciego: probabilidad de no ver cada pieza del otro en esta jugada (ni lo que amenaza ni que se la puede comer), que es como falla quien empieza
export function elige(pos, { nodos = 1e9, prof = 40, ruido = 0, despiste = 0, ciego = 0 }, semilla = 1) {
  const L = pos.validas(), r = azar(semilla), n = pos.pila.length
  if (L.length < 2) return L.length ? pos.escribe(L[0]) : null
  for (const m of L) { pos.haz(m); const ya = pos.corona(); pos.deshaz(); if (ya) return pos.escribe(m) }
  if (r() < despiste) return pos.escribe(L[Math.floor(r() * L.length)])
  // Las flojas puntúan mal a ojo. Las fuertes solo dudan un poco al abrir, para no jugar siempre lo mismo
  const abre = !ruido && !ciego && n < 8, cam = abre ? 22 : ruido
  if (cam || ciego) {
    const c = new Cabeza(pos, ciego ? 3e4 : 4e5), dep = abre ? Math.min(prof, 3) : prof, campana = () => (r() + r() + r() + r() - 2) * 1.73
    let top = -1e9, mejor = L[0]
    const tapadas = new Set()
    if (ciego) for (let q = 0; q < 128; q++) if (!(q & 0x88) && pos.b[q] && pos.b[q] >> 3 !== pos.t && r() < ciego) tapadas.add(q)
    for (const m of L) {
      if (tapadas.has((m >> 7) & 127)) continue
      pos.haz(m); let v; const nn = pos.pila.length
      if (ciego) c.n = 0
      try { v = ciego ? sinVer(c, prof, tapadas) : -c.mira(dep - 1, -MATE * 2, MATE * 2, 1) } catch (e) { if (!(e instanceof Alto)) throw e; while (pos.pila.length > nn) pos.deshaz(); v = -pos.valora() }
      pos.deshaz(); v += campana() * cam
      if (v > top) { top = v; mejor = m }
    }
    return pos.escribe(mejor)
  }
  const c = new Cabeza(pos, nodos)
  let mejor = L[0], alfa = L
  for (let d = 1; d <= prof; d++) {
    let a = -MATE * 2, esta = null
    try {
      for (const [i, m] of alfa.entries()) {
        pos.haz(m)
        let v = i ? -c.mira(d - 1, -a - 1, -a, 1) : -c.mira(d - 1, -MATE * 2, -a, 1)
        if (i && v > a) v = -c.mira(d - 1, -MATE * 2, -a, 1)
        pos.deshaz()
        if (v > a) { a = v; esta = m; mejor = m }
      }
    } catch (e) { if (!(e instanceof Alto)) throw e; while (pos.pila.length > n) pos.deshaz(); break }
    alfa = [esta, ...alfa.filter((m) => m !== esta)]
    if (Math.abs(a) > MATE - 200) break
  }
  return pos.escribe(mejor)
}
// Coloca una partida entera: tablero de salida, modo y jugadas
export const coloca = (inicio, modo, jugadas) => { const p = new Pos(inicio, modo); jugadas.forEach((m) => p.juega(m)); return p }
