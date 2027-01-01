// Piñatazo: las reglas, sin pantalla ni sonido. Avanza a pasos fijos (PASO) y deja en `ev` lo que ha pasado, para quien lo pinte.
// Con la misma semilla y las mismas órdenes da siempre la misma partida; scripts/pinatazo.mjs la juega sola para medir la dificultad.
import { ACTIVAS, CAFE, CERCA, COSAS, DIFICULTAD, EQUIPO, FINAL, MAPAS, OLEADAS, PAREJAS, PINATAS, QUIEN, RACHA, TODOS, capasDe } from './datos'

export const PASO = 1 / 60, ANCHO = 720, ALTO = 1000, CAMINO = 33, CUERPO = 27 // medio ancho del camino y radio que ocupa cada compañero
const { min, max, hypot, atan2, cos, sin, PI, floor, ceil, round } = Math
const azar = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }

// ---------- el camino ----------
// Los puntos del mapa, unidos en curva y medidos: x, y y dirección cada 4 unidades
const caminos = new Map()
export function camino(mapa) {
  if (caminos.has(mapa)) return caminos.get(mapa)
  const r = MAPAS[mapa].vias.map((p) => {
    const q = [p[0], ...p, p[p.length - 1]], fino = []
    for (let i = 1; i < q.length - 2; i++) for (let j = 0; j < 24; j++) {
      const t = j / 24, [a, b, c, d] = [q[i - 1], q[i], q[i + 1], q[i + 2]]
      fino.push([0, 1].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t)))
    }
    fino.push(p[p.length - 1])
    const xs = [], ys = []; let falta = 0
    for (let i = 1; i < fino.length; i++) { const [x0, y0] = fino[i - 1], [x1, y1] = fino[i], l = hypot(x1 - x0, y1 - y0); while (falta <= l) { xs.push(x0 + ((x1 - x0) * falta) / l); ys.push(y0 + ((y1 - y0) * falta) / l); falta += 4 } falta -= l }
    const as = xs.map((_, i) => atan2(ys[min(i + 2, ys.length - 1)] - ys[max(i - 2, 0)], xs[min(i + 2, xs.length - 1)] - xs[max(i - 2, 0)]))
    return { xs, ys, as, largo: (xs.length - 1) * 4 }
  })
  caminos.set(mapa, r)
  return r
}
export function punto(via, d, o = {}) {
  const i = min(max(d / 4, 0), via.xs.length - 1), j = floor(i), k = min(j + 1, via.xs.length - 1), t = i - j
  o.x = via.xs[j] + (via.xs[k] - via.xs[j]) * t; o.y = via.ys[j] + (via.ys[k] - via.ys[j]) * t; o.a = via.as[j]
  return o
}
// Distancia de un sitio al camino, y por dónde cae
export function alCamino(mapa, x, y) {
  let m = { l: 1e9 }
  camino(mapa).forEach((v, via) => { for (let i = 0; i < v.xs.length; i += 2) { const l = hypot(v.xs[i] - x, v.ys[i] - y); if (l < m.l) m = { l, via, d: i * 4 } } })
  return m
}

// ---------- oleadas ----------
const lee = (s) => s.split(' ').map((g) => { const [, inc, k, n, cada, en] = g.match(/^(~?)(\w+)\*(\d+)\/([\d.]+)(?:@([\d.]+))?$/); return { k, n: +n, cada: +cada, en: +(en || 0), inc: !!inc } })
// Pasada la última, se las inventa: más y más duras
export function oleada(n) {
  if (n <= OLEADAS.length) return lee(OLEADAS[n - 1])
  const e = n - OLEADAS.length, r = azar(n * 7919), g = [], mas = 1 + e * 0.12
  const pon = (k, c, cada, en, inc) => g.push({ k, n: ceil(c * mas), cada: max(0.08, cada / mas), en, inc })
  if (e % 10 === 0) pon('malo', 1, 6, 1)
  if (e % 3 === 0) pon('roscon', 1 + e / 12, 5, 2); else pon('reno', 3 + e / 5, 3, 1)
  pon(r() < 0.5 ? 'trineo' : 'turron', r() < 0.5 ? 10 : 16, 0.9, 4, r() < 0.3)
  pon(r() < 0.5 ? 'burro' : 'estrella', 40, 0.2, 6, r() < 0.5)
  if (r() < 0.5) pon('elfo', 12, 0.4, 5); else pon('celo', 5, 1.5, 3)
  return g
}
export const durezaDe = (n) => (n <= FINAL ? 1 : 1.09 ** (n - FINAL))

// ---------- la partida ----------
export class Partida {
  constructor({ mapa = 'pinos', dif = 'normal', semilla = 1, guardada } = {}) {
    const g = guardada || {}
    this.mapa = g.mapa || mapa; this.dif = g.dif || dif; this.D = DIFICULTAD[this.dif]; this.vias = camino(this.mapa)
    this.semilla = g.semilla ?? semilla; this.rnd = azar(this.semilla + (g.ola || 0) * 101)
    this.t = 0; this.id = 1; this.ola = g.ola || 0; this.viva = false; this.fin = null
    this.vidas = g.vidas ?? this.D.vidas; this.$ = g.$ ?? this.D.$; this.rotas = g.rotas || 0; this.racha = g.racha || 0; this.carga = g.carga || 0; this.repes = g.repes || 0
    this.equipo = []; this.pinatas = []; this.balas = []; this.cosas = []; this.aliados = []; this.charcos = []; this.cola = []; this.ev = []; this.ohlala = 0; this.centimos = 0
    for (const c of g.equipo || []) this.equipo.push(this.nuevo(c.k, c.x, c.y, c))
    for (const c of g.cosas || []) this.cosas.push({ ...c, id: this.id++ })
    this.cuentas(); this.ev = []
  }
  // Lo justo para seguir otro día. Se guarda entre oleadas
  guarda() {
    return { v: 1, mapa: this.mapa, dif: this.dif, semilla: this.semilla, ola: this.ola, vidas: this.vidas, $: this.$, rotas: this.rotas, racha: this.racha, carga: this.carga, repes: this.repes,
      equipo: this.equipo.map(({ k, x, y, a, b, cafes, foco, puesto, rotas, carg }) => ({ k, x: round(x), y: round(y), a, b, cafes, foco, puesto, rotas, carg })), cosas: this.cosas.map(({ k, x, y, perf, t, via, d }) => ({ k, x, y, perf, t, via, d })) }
  }
  avisa(k, o) { if (this.ev.length < 900) this.ev.push({ k, ...o }) }

  // ---------- comprar ----------
  precio(n) { return 5 * ceil((n * this.D.precio * (1 - this.rebaja)) / 5) }
  precioDe(k) { return this.precio(EQUIPO[k] ? EQUIPO[k].$ : COSAS[k].$) }
  esta(k) { return this.equipo.find((c) => c.k === k) }
  cabe(k, x, y) {
    if (COSAS[k]) { const c = alCamino(this.mapa, x, y); return c.l < CAMINO + 14 && c.d > 60 && c.d < this.vias[c.via].largo - 40 }
    if (x < 30 || x > ANCHO - 30 || y < 62 || y > ALTO - 14) return false
    const M = MAPAS[this.mapa]
    return alCamino(this.mapa, x, y).l > CAMINO + CUERPO - 7 && M.estorbo.every(([a, b, r]) => hypot(a - x, b - y) > r + CUERPO - 9) && hypot(M.arbol[0] - x, M.arbol[1] - y) > 78 && this.equipo.every((c) => hypot(c.x - x, c.y - y) > CUERPO * 1.85)
  }
  nuevo(k, x, y, o = {}) { return { k, x, y, a: 0, b: 0, cafes: 0, foco: 'primera', puesto: 0, rotas: 0, carg: 0, ...o, id: this.id++, cd: 0.3, cdC: 1, cdD: 2, gira: 1, tira: -9, apunta: 0 } }
  pon(k, x, y) {
    const $ = this.precioDe(k)
    if (this.fin || this.$ < $ || !this.cabe(k, x, y) || (EQUIPO[k] && this.esta(k))) return null
    this.$ -= $
    if (COSAS[k]) { const c = alCamino(this.mapa, x, y), p = punto(this.vias[c.via], c.d), o = { k, x: p.x, y: p.y, via: c.via, d: c.d, perf: COSAS[k].perf || 0, t: COSAS[k].dura, id: this.id++ }; this.cosas.push(o); this.avisa('pon', { c: o }); return o }
    const c = this.nuevo(k, x, y, { puesto: $ }); this.equipo.push(c); this.cuentas(); this.avisa('pon', { c }); return c
  }
  // La mejora que toca en una rama, o por qué no se puede
  mejora(c, rama) {
    const n = c[rama], otra = c[rama === 'a' ? 'b' : 'a'], m = EQUIPO[c.k][rama][n]
    if (!m) return { hecha: true }
    return { m, $: this.precio(m.$), cerrada: n === 2 && otra === 3, puede: !(n === 2 && otra === 3) && this.$ >= this.precio(m.$) }
  }
  sube(c, rama) {
    const q = this.mejora(c, rama); if (!q.puede || this.fin) return false
    this.$ -= q.$; c.puesto += q.$; c[rama]++; this.cuentas(); this.avisa('mejora', { c, m: q.m, tope: c[rama] === 3 }); return true
  }
  precioCafe(c) { return this.precio(CAFE.$ * CAFE.sube ** c.cafes) }
  cafe(c) { const $ = this.precioCafe(c); if (this.$ < $ || (c.a < 3 && c.b < 3) || this.fin) return false; this.$ -= $; c.puesto += $; c.cafes++; this.cuentas(); this.avisa('cafe', { c }); return true }
  vale(c) { return floor(c.puesto * 0.75) }
  vende(c) { this.$ += this.vale(c); this.equipo = this.equipo.filter((x) => x !== c); this.cuentas(); this.avisa('vende', { c }) }

  // Números de cada uno con sus mejoras, los cafés, las parejas y quien le anime
  cuentas() {
    for (const c of this.equipo) {
      const E = EQUIPO[c.k], s = { tipo: E.tipo, bala: E.bala, ...E.s }
      for (const r of ['a', 'b']) for (let i = 0; i < c[r]; i++) E[r][i].f(s)
      if (c.cafes) { s.cad *= 0.95 ** c.cafes; for (const k of ['dano', 'caza', 'dot', 'paga']) if (s[k]) s[k] *= 1 + 0.15 * c.cafes; if (s.carro) s.carro = { ...s.carro, dano: s.carro.dano * (1 + 0.15 * c.cafes) } }
      c.s = s; c.ritmo = 1; c.pareja = null; c.animado = 0; c.chivado = false
    }
    this.rebaja = max(0, ...this.equipo.map((c) => c.s.rebaja || 0))
    for (const c of this.equipo) for (const o of this.equipo) if (o !== c && hypot(o.x - c.x, o.y - c.y) < c.s.rango + 10) { if (c.s.anima) o.animado = max(o.animado, c.s.anima); if (c.s.chiva) o.chivado = true }
    for (const p of PAREJAS) { const [a, b] = p.q.map((k) => this.esta(k)); if (a && b && hypot(a.x - b.x, a.y - b.y) < CERCA) { a.pareja = b.k; b.pareja = a.k } }
    for (const c of this.equipo) { c.ritmo = 1 + c.animado + (c.pareja ? 0.2 : 0); if (c.chivado) c.s.ve = 1 }
    this.sueno = max(0, ...this.equipo.map((c) => c.s.sueno || 0))
    this.hayRacha = RACHA.q.every((k) => this.esta(k)); this.todos = QUIEN.every((k) => this.esta(k))
  }

  // ---------- oleadas ----------
  empieza() {
    if (this.viva || this.fin) return false
    this.ola++; this.viva = true; this.tOla = 0; this.limpia = true; this.cola = []
    let alt = 0
    for (const g of oleada(this.ola)) for (let i = 0; i < g.n; i++) this.cola.push({ t: g.en + i * g.cada, k: g.k, inc: g.inc, via: this.vias.length > 1 ? alt++ % this.vias.length : 0 })
    this.cola.sort((a, b) => a.t - b.t)
    this.avisa('ola', { n: this.ola }); return true
  }
  acaba() {
    this.viva = false; this.aliados = []
    let gana = 90 + 13 * min(this.ola, 60), paga = 0, cura = 0
    for (const c of this.equipo) { if (c.s.paga) { paga += round(c.s.paga); this.avisa('paga', { c, n: round(c.s.paga) }) } if (c.s.cura) cura += c.s.cura }
    this.racha = this.limpia ? this.racha + 1 : 0
    const racha = this.hayRacha && this.limpia ? min(RACHA.tope, this.racha * RACHA.por) : 0
    cura = min(cura, max(0, this.D.vidas - this.vidas)); this.vidas += cura; this.$ += gana + paga + racha
    if (this.todos && this.carga < TODOS.oleadas) { this.carga++; if (this.carga === TODOS.oleadas) this.avisa('foto') }
    if (this.ola === FINAL) this.ganada = true
    this.avisa('fin-ola', { n: this.ola, gana, paga, racha, cura, final: this.ola === FINAL })
  }

  // ---------- piñatas ----------
  suelta(k, via, d, o = {}) {
    const K = PINATAS[k], M = MAPAS[this.mapa], dureza = this.D.vida * M.vida * durezaDe(this.ola), vida = K.vida > 3 ? max(1, round(K.vida * (K.grande ? dureza : 1 + (dureza - 1) / 2))) : K.vida
    const e = { id: this.id++, k, K, via, d, vida, tope: vida, v: K.v * this.D.v * M.v * (this.ola > FINAL ? min(1.6, 1 + (this.ola - FINAL) * 0.012) : 1), lado: o.lado ?? (this.rnd() - 0.5) * 22, inc: !!o.inc, lento: 0, lentoT: 0, para: 0, atras: 0, marca: 0, marcaT: 0, dot: null, celo: 0, tC: 2, nace: this.t, x: 0, y: 0, a: 0, golpe: -9 }
    if (o.de) { const p = o.de; Object.assign(e, { lento: p.lento, lentoT: p.lentoT, marca: p.marca, marcaT: p.marcaT, dot: p.dot && { ...p.dot }, para: K.grande ? 0 : p.para * 0.5, atras: p.atras }) }
    this.coloca(e); this.pinatas.push(e); return e
  }
  coloca(e) { punto(this.vias[e.via], e.d, e); e.x -= sin(e.a) * e.lado; e.y += cos(e.a) * e.lado }
  // Un golpe. Lo que sobra al romperse pasa a lo que lleva dentro. g: { fuerte, caza }. vis: las que esa bala ya ha tocado. Devuelve si le ha hecho algo
  pega(e, n, g, quien, vis) {
    if (e.muerta) return false
    if (e.K.duro && !g.fuerte) { if (this.t - e.golpe > 0.12) { e.golpe = this.t; this.avisa('clonc', { x: e.x, y: e.y }) } return false }
    n += e.marcaT > 0 ? e.marca : 0; if (e.para > 0 && !e.K.grande) n += this.sueno; if (g.caza && e.K.grande) n += g.caza
    if (n <= 0) return true
    e.golpe = this.t
    if (e.celo > 0) { const q = min(e.celo, n); e.celo -= q; n -= q; if (e.celo <= 0) this.avisa('despega', { x: e.x, y: e.y }); if (n <= 0) return true }
    if (quien) quien.rotas += min(n, e.vida)
    if (n < e.vida) { e.vida -= n; if (e.K.grande || e.K.elfo || e.K.duro) this.avisa('toca', { e, n }); return true }
    this.rompe(e, n - e.vida, g, quien, vis); return true
  }
  rompe(e, sobra, g, quien, vis) {
    e.muerta = true; this.rotas++
    this.cobra((e.K.paga || 1) * (e.K.grande ? 12 : 1)); this.avisa('rompe', { e, x: e.x, y: e.y })
    if (quien?.s?.cambia && !e.K.grande && this.rnd() < quien.s.cambia) this.aliado({ k: 'elfo', perf: quien.s.topes || 12, dano: quien.s.dano, v: 92, r: 24, fuerte: !!quien.s.topes }, e.via, e.d, quien)
    const hijos = []; for (const [k, c] of e.K.dentro) for (let i = 0; i < c; i++) hijos.push(k)
    const sep = e.K.grande ? 34 : 17
    hijos.forEach((k, i) => {
      const h = this.suelta(k, e.via, max(0, e.d - (i - (hijos.length - 1) / 2) * sep), { de: e, inc: e.inc, lado: hijos.length > 1 ? undefined : e.lado }); if (vis) vis.add(h.id)
      if (sobra > 0 && !(h.K.duro && !g.fuerte)) { if (quien) quien.rotas += min(sobra, h.vida); if (sobra < h.vida) h.vida -= sobra; else this.rompe(h, sobra - h.vida, g, quien, vis) }
    })
  }
  // Más allá de la 30 cada capa da menos: si no, sobra el dinero
  cobra(n) { this.centimos += n * (this.ola > 30 ? 0.7 : 1); const q = floor(this.centimos); if (q) { this.$ += q; this.centimos -= q } }
  echa(e, quien) { // expulsada entera, con lo que lleve dentro
    e.muerta = true; const c = capasDe(e.k); this.rotas += c; quien.rotas += c; this.cobra(min(c, 20)); this.avisa('echa', { e, x: e.x, y: e.y, q: quien })
  }
  duerme(e, s) { if (s <= 0) return; if (e.K.grande) s *= 0.12; if (e.ya > 9) s *= (9 / e.ya) ** 2; if (s > e.para) { e.ya = (e.ya || 0) + s - Math.max(0, e.para); e.para = s } } // se va acostumbrando
  frena(e, k, s) { if (e.K.grande) k *= 0.4; if (k >= e.lento || e.lentoT <= 0) { e.lento = k; e.lentoT = max(s, e.lentoT) } }
  atras(e, n, mueve) { if (e.K.grande) { if (!mueve) return; n *= 0.3 } else if (e.K.duro || e.K.elfo) n *= 0.6; e.cansa = (e.cansa || 0) + n; if (e.cansa > 260) n *= (260 / e.cansa) ** 3; e.d = max(0, e.d - n); this.coloca(e) } // a la misma no se la puede estar empujando siempre
  // Lo que deja cada ataque además del golpe
  efectos(e, s, quien) {
    if (s.para) this.duerme(e, s.para)
    if (s.lento) this.frena(e, s.lento, s.lentoT)
    if (s.epidural && e.K.grande) { e.lento = max(e.lento, s.epidural); e.lentoT = max(e.lentoT, 2) }
    if (s.empuja) this.atras(e, s.empuja, s.mueve)
    if (s.marca && (!e.K.grande || s.marca > 4) && s.marca >= e.marca) { e.marca = s.marca; e.marcaT = s.marcaT }
    if (s.dot && (!e.dot || s.dot / s.dotC >= e.dot.n / e.dot.c)) e.dot = { n: s.dot, c: s.dotC, t: s.dotT, p: e.dot?.p ?? s.dotC, duro: !!s.dotDuro, q: quien.id }
  }
  pegaYdeja(e, s, quien, vis) { const ok = this.pega(e, s.dano, s, quien, vis); if (!e.muerta && (ok || s.dotDuro)) this.efectos(e, s, quien); return ok }

  // ---------- un paso ----------
  paso(dt = PASO) {
    if (this.fin) return
    this.t += dt; if (this.ohlala > 0) this.ohlala -= dt
    if (this.viva) { this.tOla += dt; while (this.cola.length && this.cola[0].t <= this.tOla) { const q = this.cola.shift(); this.suelta(q.k, q.via, 0, q) } }
    this.mueve(dt); this.ataca(dt); this.vuela(dt); this.camina(dt)
    if (this.pinatas.some((e) => e.muerta)) this.pinatas = this.pinatas.filter((e) => !e.muerta)
    if (this.viva && !this.cola.length && !this.pinatas.length && !this.fin) this.acaba()
  }
  mueve(dt) {
    const charlas = this.equipo.filter((c) => c.s.charla), pol = this.cosas.filter((c) => c.k === 'polvoron')
    for (const c of this.cosas) if (c.k === 'polvoron' && this.viva) c.t -= dt
    for (const e of this.pinatas.slice()) {
      if (e.muerta) continue
      if (e.marcaT > 0) e.marcaT -= dt
      if (e.lentoT > 0) e.lentoT -= dt; else e.lento = 0
      if (e.dot) {
        e.dot.t -= dt; e.dot.p -= dt
        if (e.dot.p <= 0) { const d = e.dot; d.p += d.c; if (!e.K.duro || d.duro) this.pega(e, e.K.grande && !d.duro ? d.n * 0.6 : d.n, { fuerte: d.duro }, this.equipo.find((c) => c.id === d.q)); if (e.muerta) continue }
        if (e.dot.t <= 0) e.dot = null
      }
      let k = 1 - e.lento, tedio = null
      for (const c of charlas) if (hypot(c.x - e.x, c.y - e.y) < c.s.rango) { k = min(k, 1 - c.s.charla * (e.K.grande ? 0.5 : 1)); if (c.s.tedio) tedio = c }
      for (const c of pol) if (c.t > 0 && hypot(c.x - e.x, c.y - e.y) < COSAS.polvoron.r) k = min(k, 1 - COSAS.polvoron.lento * (e.K.grande ? 0.5 : 1))
      if (tedio) { e.ted = (e.ted || 0) + dt; if (e.ted > 0.9) { e.ted = 0; this.pega(e, tedio.s.tedio * (1 + 0.15 * tedio.cafes), { fuerte: 1 }, tedio); if (e.muerta) continue } }
      if (e.k === 'celo') { // remienda a las de alrededor
        e.tC -= dt; if (e.tC <= 0 && !(e.para > 0)) { e.tC = 2.6; let n = 0; for (const o of this.pinatas) if (o !== e && !o.muerta && !o.K.grande && n < 8 && hypot(o.x - e.x, o.y - e.y) < 120) { o.celo = min(4, o.celo + 2); n++ } if (n) this.avisa('celo', { e }) }
      }
      if (e.k === 'malo') this.maldad(e, dt)
      if (e.para > 0) { e.para -= dt; if (!e.K.grande) continue; k *= 0.35 }
      if (e.atras > 0) { e.atras -= dt; e.d = max(0, e.d - e.v * k * 0.9 * dt) } else e.d += e.v * k * dt
      this.coloca(e)
      if (e.d >= this.vias[e.via].largo - 6) this.escapa(e)
    }
    this.cosas = this.cosas.filter((c) => c.t > 0 && (c.k !== 'petardos' || c.perf > 0))
  }
  // ??? les pega las manos con celo a los dos compañeros que tenga más cerca
  maldad(e, dt) {
    e.tM = (e.tM ?? 6) - dt; if (e.tM > 0) return
    e.tM = 9; const l = this.equipo.filter((c) => hypot(c.x - e.x, c.y - e.y) < 260).sort((a, b) => hypot(a.x - e.x, a.y - e.y) - hypot(b.x - e.x, b.y - e.y)).slice(0, 2)
    for (const c of l) c.pegado = 4
    if (l.length) this.avisa('maldad', { e, l })
  }
  escapa(e) {
    e.muerta = true; this.limpia = false; const n = min(this.vidas, e.K.roba)
    this.vidas -= n; if (e.K.roba$) { const q = min(this.$, e.K.roba$); this.$ -= q }
    this.avisa('escapa', { e, n, x: e.x, y: e.y })
    if (this.vidas <= 0) { this.fin = 'perdida'; this.avisa('perdida') }
  }

  // ---------- ataques ----------
  ve(c, e) { return !e.inc || c.s.ve }
  elige(c, x, y, rango, vis) {
    let m = null, mv = -1e9; const r2 = rango * rango
    for (const e of this.pinatas) {
      if (e.muerta || (vis && vis.has(e.id)) || !this.ve(c, e)) continue
      const dx = e.x - x, dy = e.y - y, l = dx * dx + dy * dy, r = e.K.r * 0.6; if (l > r2 + 2 * rango * r + r * r) continue
      const falta = this.vias[e.via].largo - e.d, v = (e.K.duro && !c.s.fuerte && !c.s.dotDuro ? -1e6 : 0) + (c.foco === 'ultima' ? falta : c.foco === 'dura' ? e.K.peso * 1e5 - falta : c.foco === 'cerca' ? -l : -falta)
      if (v > mv) { mv = v; m = e }
    }
    return m
  }
  cerca(c, x, y, r, tope) { const l = []; for (const e of this.pinatas) { if (e.muerta || !this.ve(c, e)) continue; if (hypot(e.x - x, e.y - y) < r + e.K.r * 0.6) { l.push(e); if (l.length >= tope) break } } return l }
  ataca(dt) {
    for (const c of this.equipo) {
      if (c.carg > 0) c.carg -= dt
      if (c.pegado > 0) { c.pegado -= dt; continue }
      const s = c.s, v = c.ritmo * (this.ohlala > 0 ? 2 : 1)
      if (!this.viva) continue
      if (s.carro) { c.cdC -= dt * v; if (c.cdC <= 0 && this.pinatas.length) { c.cdC = s.carro.cada; const q = alCamino(this.mapa, c.x, c.y); for (let i = 0; i < s.carro.n; i++) this.aliado(s.carro, q.via, q.d - i * 34, c); this.tira(c, null) } }
      if (s.duda) { c.cdD -= dt * v; if (c.cdD <= 0) { const l = this.cerca(c, c.x, c.y, s.rango, 40).filter((e) => !e.K.grande || s.dudaG); if (l.length) { c.cdD = s.dudaC; for (const e of l) { e.dudas = (e.dudas || 0) + 1; e.atras = max(e.atras, s.duda * (e.K.grande ? 0.5 : 1) * 0.75 ** (e.dudas - 1)) } this.avisa('duda', { c, l }) } } }
      c.cd -= dt * v; if (c.cd > 0) continue
      if (s.tipo === 'caja') { if (c.cd < -60) c.cd = 0; continue }
      const e = this.elige(c, c.x, c.y, s.rango); if (!e) { c.cd = 0; continue }
      c.cd += s.cad; if (c.cd < -0.2) c.cd = 0
      this[s.tipo](c, e, s)
    }
  }
  tira(c, e) { c.tira = this.t; if (e) { c.apunta = atan2(e.y - c.y, e.x - c.x); if (Math.abs(e.x - c.x) > 6) c.gira = e.x < c.x ? -1 : 1 } }
  bala(c, o) { const b = { id: this.id++, c, s: c.s, k: c.s.bala, x: c.x, y: c.y - 22, perf: c.s.perf, r: c.s.gordo || 9, t: 0, vis: new Set(), a: 0, ...o }; this.balas.push(b); return b }
  // Hacia dónde estará cuando llegue la bala
  adelanta(c, e, vel) { const l = hypot(e.x - c.x, e.y - c.y) / vel, v = e.para > 0 ? 0 : e.v * (1 - e.lento) * (e.atras > 0 ? -1 : 1); const p = punto(this.vias[e.via], e.d + v * l); return { x: p.x - sin(p.a) * e.lado, y: p.y + cos(p.a) * e.lado } }
  tiro(c, e, s) {
    this.tira(c, e); const q = this.adelanta(c, e, s.vel), a = atan2(q.y - (c.y - 22), q.x - c.x)
    for (let i = 0; i < s.n; i++) { const g = a + (s.n > 1 ? (i / (s.n - 1) - 0.5) * (s.abre || 0.16) : s.abre ? (this.rnd() - 0.5) * s.abre : 0); this.bala(c, { vx: cos(g) * s.vel, vy: sin(g) * s.vel, a: g, vida: (s.rango * 1.25) / s.vel }) }
    this.avisa('tiro', { c, b: s.bala })
  }
  vuelta(c, e, s) {
    this.tira(c, e); const a = atan2(e.y - c.y, e.x - c.x)
    for (let i = 0; i < s.n; i++) this.bala(c, { vuelta: 1, a0: a + (i >> 1) * PI, lado: i % 2 ? -1 : 1, largo: max(90, min(s.rango, hypot(e.x - c.x, e.y - c.y) + 26)), dura: (s.rango * 2.5) / s.vel })
    this.avisa('tiro', { c, b: s.bala })
  }
  busca(c, e, s) { this.tira(c, e); const a = atan2(e.y - c.y, e.x - c.x); for (let i = 0; i < s.n; i++) { const g = a + (s.n > 1 ? (i - (s.n - 1) / 2) * 0.7 : (this.rnd() - 0.5) * 0.6); this.bala(c, { busca: e, vx: cos(g) * s.vel, vy: sin(g) * s.vel, a: g, vida: 3.2 }) } this.avisa('tiro', { c, b: s.bala }) }
  obus(c, e, s) { this.tira(c, e); const q = this.adelanta(c, e, s.vel), l = hypot(q.x - c.x, q.y - c.y); this.bala(c, { obus: 1, x0: c.x, y0: c.y - 30, x1: q.x, y1: q.y, dura: max(0.28, l / s.vel), alto: 40 + l * 0.25 }); this.avisa('tiro', { c, b: s.bala }) }
  pulso(c, e, s) { this.tira(c, e); this.avisa('pulso', { c, r: s.rango, b: s.bala }); for (const o of this.cerca(c, c.x, c.y, s.rango, s.perf)) this.pegaYdeja(o, s, c) }
  rayo(c, e, s) {
    this.tira(c, e); const l = [[c.x, c.y - 46]], vis = new Set()
    for (let i = 0, x = e.x, y = e.y, o = e; o && i < s.perf; i++) { vis.add(o.id); x = o.x; y = o.y; l.push([x, y]); this.pegaYdeja(o, s, c, vis); let m = null, d = s.salto; for (const q of this.pinatas) if (!q.muerta && !vis.has(q.id) && this.ve(c, q)) { const k = hypot(q.x - x, q.y - y); if (k < d) { d = k; m = q } } o = m }
    this.avisa('rayo', { c, l })
  }
  expulsa(c, e, s) {
    const f = c.foco; if (f === 'primera') c.foco = 'dura' // por su cuenta, va a por la más dura
    const vis = new Set(); let o = this.elige(c, c.x, c.y, s.rango); this.tira(c, o)
    for (let i = 0; i < s.n && o; i++) { vis.add(o.id); this.avisa('sello', { c, x: o.x, y: o.y, grande: o.K.grande }); if (o.K.grande) this.pega(o, s.dano, s, c); else this.echa(o, c); o = this.elige(c, c.x, c.y, s.rango, vis) }
    c.foco = f
  }

  // ---------- lo que vuela y lo que anda ----------
  choca(b, x, y, r) {
    for (const e of this.pinatas) {
      if (e.muerta || b.vis.has(e.id) || !this.ve(b.c, e)) continue
      const q = r + e.K.r * 0.82, dx = e.x - x, dy = e.y - y; if (dx * dx + dy * dy > q * q) continue
      b.vis.add(e.id)
      if (b.s.nube) { this.avisa('nube', { x: e.x, y: e.y, r: b.s.nube }); for (const o of this.cerca(b.c, e.x, e.y, b.s.nube, 40)) this.duerme(o, b.s.para) }
      const ok = this.pegaYdeja(e, b.s, b.c, b.vis); if (!ok && !b.s.marca) { b.perf = 0; return }
      if (--b.perf <= 0) return
    }
  }
  vuela(dt) {
    for (const b of this.balas) {
      b.t += dt
      if (b.obus) {
        const k = min(1, b.t / b.dura); b.x = b.x0 + (b.x1 - b.x0) * k; b.y = b.y0 + (b.y1 - b.y0) * k - sin(k * PI) * b.alto; b.a += dt * 9
        if (k >= 1) { b.fin = 1; this.avisa(b.k === 'bomba' ? 'bum' : 'charco', { x: b.x1, y: b.y1, r: b.s.radio, c: b.c }); for (const e of this.cerca(b.c, b.x1, b.y1, b.s.radio, b.s.perf)) this.pegaYdeja(e, b.s, b.c) }
        continue
      }
      if (b.vuelta) {
        const k = b.t / b.dura, a = b.a0, l = sin(min(1, k) * PI) * b.largo, w = sin(min(1, k) * PI * 2) * b.largo * 0.34 * b.lado
        b.x = b.c.x + cos(a) * l - sin(a) * w; b.y = b.c.y - 16 + sin(a) * l + cos(a) * w; b.a += dt * 17
        if (k > 0.5 && !b.media) { b.media = 1; b.vis.clear(); b.perf = max(b.perf, ceil(b.s.perf / 2)) }
        if (b.perf > 0) this.choca(b, b.x, b.y, b.r); if (k >= 1) b.fin = 1
        continue
      }
      if (b.busca) {
        if (b.busca.muerta || b.vis.has(b.busca.id)) { const c = b.c, f = c.foco; c.foco = 'cerca'; b.busca = this.elige(c, b.x, b.y, 300, b.vis) || { muerta: 1 }; c.foco = f }
        if (!b.busca.muerta) { const a = atan2(b.busca.y - b.y, b.busca.x - b.x); let q = a - b.a; q = atan2(sin(q), cos(q)); b.a += max(-7.5 * dt, min(7.5 * dt, q)); b.vx = cos(b.a) * b.s.vel; b.vy = sin(b.a) * b.s.vel }
      }
      b.x += b.vx * dt; b.y += b.vy * dt; this.choca(b, b.x, b.y, b.r)
      if (b.perf <= 0 || b.t > b.vida) b.fin = 1
    }
    if (this.balas.some((b) => b.fin)) this.balas = this.balas.filter((b) => !b.fin)
  }
  aliado(q, via, d, c) { this.aliados.push({ id: this.id++, k: q.k, via, d, perf: q.perf, v: q.v, r: q.r || 24, t: 0, vis: new Set(), c, s: { dano: q.dano, fuerte: q.fuerte }, x: 0, y: 0, a: 0 }); this.avisa('aliado', { q: q.k, c }) }
  camina(dt) {
    for (const a of this.aliados) { a.t += dt; a.d -= a.v * dt; punto(this.vias[a.via], a.d, a); this.choca(a, a.x, a.y, a.r); if (a.k === 'paso' && a.perf > 0 && a.t % 1.2 < dt) a.vis.clear() }
    if (this.aliados.some((a) => a.d < 0 || a.perf <= 0)) { for (const a of this.aliados) if (a.perf <= 0) this.avisa('gasta', { x: a.x, y: a.y }); this.aliados = this.aliados.filter((a) => a.d >= 0 && a.perf > 0) }
    for (const c of this.cosas) if (c.k === 'petardos') for (const e of this.pinatas) { if (c.perf <= 0) break; if (!e.muerta && hypot(e.x - c.x, e.y - c.y) < COSAS.petardos.r + e.K.r * 0.5) { let n = e.K.grande ? 5 : 1; n = min(n, c.perf); c.perf -= n; this.pega(e, n, { fuerte: 1 }, null); this.avisa('petardo', { x: e.x, y: e.y }) } }
  }

  // ---------- botones ----------
  activas() { return this.equipo.filter((c) => c.s.activa) }
  activa(c) {
    const k = c.s.activa; if (!k || c.carg > 0 || !this.viva || this.fin) return false
    c.carg = ACTIVAS[k].cada; this.tira(c, null); const fuerza = 1 + 0.15 * c.cafes, todas = this.pinatas.slice()
    this.avisa('activa', { c, q: k })
    if (k === 'ctrlz') for (const e of todas) { e.d = max(0, e.d - (e.K.grande ? 110 : 330)); this.coloca(e) }
    if (k === 'ohlala') this.ohlala = 10
    if (k === 'general') for (const e of todas) { e.para = max(e.para, e.K.grande ? 2.5 : 6) }
    if (k === 'cinturones') for (const e of todas) { e.para = max(e.para, e.K.grande ? 2 : 4); this.pega(e, 15 * fuerza, { fuerte: 1 }, c) }
    if (k === 'alumbrado') for (const e of todas) this.pega(e, 30 * fuerza, { fuerte: 1 }, c)
    if (k === 'aereo') for (const e of todas) this.pega(e, 40 * fuerza, { fuerte: 1 }, c)
    return true
  }
  foto() { // el ataque de los catorce
    if (this.carga < TODOS.oleadas || !this.todos || !this.viva || this.fin) return false
    this.carga = 0; this.avisa('todos')
    for (const e of this.pinatas.slice()) { e.para = max(e.para, TODOS.quieta); this.pega(e, TODOS.dano * (1 + 0.1 * max(0, this.ola - FINAL)), { fuerte: 1 }, null) }
    return true
  }
}
