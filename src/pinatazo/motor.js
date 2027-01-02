// Piñatazo: las reglas, sin pantalla ni sonido. Avanza a pasos fijos (PASO) y deja en `ev` lo que ha pasado, para quien lo pinte.
// Con la misma semilla y las mismas órdenes da siempre la misma partida; scripts/pinatazo.mjs la juega sola para medir la dificultad.
import { ALTO, ANCHO, CAMINO, CUERPO, aire, alCamino, camino, punto } from './camino'
import { ACTIVAS, CAFE, CERCA, CON_JEFE, COSAS, DIFICULTAD, EQUIPO, EVENTOS, EVENTOS_EN, FINAL, JEFES, JEFES_DESDE, MAPAS, MUDANZA, OLEADAS, PAREJAS, PINATAS, PREMIO_JEFE, QUIEN, RACHA, TEMAS, TODOS, ULTIMO, capasDe, escoltaDe, jefesDe, temaDe, vidaJefe } from './datos'
import { ALZA, FORMAS, PEGADO, dentro, mejorDir, norma, zona } from './formas'

export const PASO = 1 / 60
const { min, max, abs, hypot, atan2, cos, sin, PI, floor, ceil, round } = Math
const azar = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }

// ---------- oleadas ----------
const lee = (s) => s.split(' ').map((g) => { const [, inc, k, n, cada, en] = g.match(/^(~?)(\w+)\*(\d+)\/([\d.]+)(?:@([\d.]+))?$/); return { k, n: +n, cada: +cada, en: +(en || 0), inc: !!inc } })
// La ficha de cada jefe: la de su piñata con lo suyo encima. fichaDe vale para cualquier cosa de una oleada
export const JEFE = Object.fromEntries(Object.entries(JEFES).map(([j, q]) => [j, { ...PINATAS[q.k || j], ...q, k: q.k || j, jefe: 1 }]))
export const fichaDe = (g) => (g.jefe ? JEFE : PINATAS)[g.k]
// Pasada la última, se las inventa: más y más duras
export function oleada(n, jefes) {
  const J = jefes ? jefesDe(n).map((k, i) => ({ k, jefe: 1, n: 1, cada: 1, en: 1 + i * 9 })) : []
  if (n <= OLEADAS.length) return [...J, ...lee((jefes && CON_JEFE[n]) || OLEADAS[n - 1])]
  const e = n - OLEADAS.length, r = azar(n * 7919), g = [], mas = jefes ? min(2, 1 + e * 0.05) * (e > 5 && e % 5 === 1 ? 0.8 : 1) : 1 + e * 0.12 // después de un jefe, un respiro
  if (jefes) return [...J, ...lee(J.length ? escoltaDe(n) : TEMAS[temaDe(n)][1]).map((q) => ({ ...q, n: ceil(q.n * mas), cada: q.cada / mas }))]
  const pon = (k, c, cada, en, inc) => g.push({ k, n: ceil(c * mas), cada: max(0.08, cada / mas), en, inc })
  if (e % 10 === 0) pon('malo', 1, 6, 1)
  if (e % 3 === 0) pon('roscon', 1 + e / 12, 5, 2); else pon('reno', 3 + e / 5, 3, 1)
  pon(r() < 0.5 ? 'trineo' : 'turron', r() < 0.5 ? 10 : 16, 0.9, 4, r() < 0.3)
  pon(r() < 0.5 ? 'burro' : 'estrella', 40, 0.2, 6, r() < 0.5)
  if (r() < 0.5) pon('elfo', 12, 0.4, 5); else pon('celo', 5, 1.5, 3)
  pon(['topo', 'espejo', 'saco', 'carbon'][e % 4], [30, 24, 12, 50][e % 4], 0.4, 7); if (e % 4 === 1) pon('camello', 2, 5, 3)
  return g
}
// Lo que pasa en esa oleada, si pasa algo. Con jefe no pasa nada más: hasta la 40, lo que tocara se deja para la siguiente
export const eventoDe = (mapa, n, jefes) => (!jefes ? toca(mapa, n) : jefesDe(n).length ? null : toca(mapa, n) || (n <= FINAL && jefesDe(n - 1).length ? toca(mapa, n - 1) : null))
const toca = (mapa, n) => (n <= FINAL ? EVENTOS_EN[mapa][n] : n % 3 === 0 ? ['apagon', 'hucha', 'estampida', 'guardia', 'frio', 'lluvia'][(n / 3) % 6] : null) || null
const PRISA = 125, TARDE = [['turron', 5], ['trineo', 3]] // hasta dónde se oye una zambomba, y lo que llevan dentro los jefes que vuelven
export const prisaDe = (n) => min(1.9, 1 + 0.3 * (1 - Math.exp(-n / 13)) + max(0, n - 40) * 0.009) // cada vez corren más: se nota pronto y luego casi no sube
const dura = (n) => 1 + max(0, min(n, 22) - 8) * 0.026 + max(0, n - 22) * 0.077
export const durezaDe = (n, jefes) => dura(min(n, FINAL)) * (jefes ? 1.125 : 1.09) ** max(0, n - FINAL)

// ---------- la partida ----------
export class Partida {
  constructor({ mapa = 'pinos', dif = 'normal', semilla = 1, guardada, jefes = Date.now() >= JEFES_DESDE } = {}) {
    const g = guardada || {}; this.jefes = jefes
    this.suceso = null; this.rebaja = 0; this.viva = false
    this.g = g.g || Date.now() // el número de la partida: la hora a la que empezó
    this.mapa = g.mapa || mapa; this.dif = g.dif || dif; this.D = DIFICULTAD[this.dif]; this.suelo = camino(this.mapa).length; this.vias = [...camino(this.mapa), ...aire(this.mapa)] // primero las de tierra
    this.semilla = g.semilla ?? semilla; this.rnd = azar(this.semilla + (g.ola || 0) * 101)
    this.t = 0; this.id = 1; this.ola = g.ola || 0; this.viva = false; this.fin = null
    this.vidas = g.vidas ?? this.D.vidas; this.$ = g.$ ?? this.D.$; this.rotas = g.rotas || 0; this.racha = g.racha || 0; this.carga = g.carga || 0; this.repes = g.repes || 0
    this.equipo = []; this.pinatas = []; this.balas = []; this.cosas = []; this.aliados = []; this.charcos = []; this.cola = []; this.caen = []; this.ev = []; this.ohlala = 0; this.centimos = 0
    for (const c of g.equipo || []) this.equipo.push(this.nuevo(c.k, c.x, c.y, c))
    for (const c of g.cosas || []) this.cosas.push({ ...c, id: this.id++ })
    this.cuentas(); this.ev = []
  }
  // Lo justo para seguir otro día. Se guarda entre oleadas
  guarda() {
    return { v: 1, g: this.g, mapa: this.mapa, dif: this.dif, semilla: this.semilla, ola: this.ola, vidas: this.vidas, $: this.$, rotas: this.rotas, racha: this.racha, carga: this.carga, repes: this.repes,
      equipo: this.equipo.map(({ k, x, y, dir, a, b, cafes, foco, puesto, rotas, rotas0, dado, dado0, carg, mudado }) => ({ k, x: round(x), y: round(y), dir: round(dir * 1000) / 1000, a, b, cafes, foco, puesto, rotas, rotas0, dado, dado0, carg, mudado })), cosas: this.cosas.map(({ k, x, y, perf, t, via, d }) => ({ k, x, y, perf, t, via, d })) }
  }
  oleada(n) { return oleada(n, this.jefes) }
  evento(n) { return eventoDe(this.mapa, n, this.jefes) }
  avisa(k, o) { if (this.ev.length < 900) this.ev.push({ k, ...o }) }

  // ---------- comprar ----------
  precio(n) { return 5 * ceil((n * this.D.precio * (1 - this.rebaja) * (1 - (!this.viva && EVENTOS[this.evento(this.ola + 1)]?.rebaja || 0))) / 5) }
  precioDe(k) { return this.precio(EQUIPO[k] ? EQUIPO[k].$ : COSAS[k].$) }
  esta(k) { return this.equipo.find((c) => c.k === k) }
  cabe(k, x, y, yo) { return !this.porque(k, x, y, yo) }
  // Por qué no se puede poner ahí, o null si se puede. yo: el que se está cambiando de sitio
  porque(k, x, y, yo) {
    if (COSAS[k]) { const c = alCamino(this.mapa, x, y); return c.l < CAMINO + 14 && c.d > 60 && c.d < this.vias[c.via].largo - 40 ? null : 'Va en el camino' }
    if (x < 30 || x > ANCHO - 30 || y < 62 || y > ALTO - 14) return 'Fuera del mapa'
    const M = MAPAS[this.mapa], l = alCamino(this.mapa, x, y).l
    if (l <= CAMINO + CUERPO - 7) return 'Pisa el camino'
    const o = this.equipo.find((c) => c !== yo && hypot(c.x - x, c.y - y) <= CUERPO * 2.15); if (o) return `Muy pegado a ${EQUIPO[o.k].name}`
    if (M.estorbo.some(([a, b, r]) => hypot(a - x, b - y) <= r + CUERPO - 9)) return 'Ahí hay algo'
    if (hypot(M.arbol[0] - x, M.arbol[1] - y) <= 78) return 'Pisa los regalos'
    return this.pegado(k) && l >= PEGADO ? 'Tiene que ir al lado del camino' : null
  }
  pegado(k) { return ['tramo', 'puerta'].includes(EQUIPO[k]?.s.forma) } // los que trabajan en el camino, a su lado
  nuevo(k, x, y, o = {}) { const dir = o.dir ?? mejorDir(this.mapa, EQUIPO[k].s, x, y); return { k, x, y, a: 0, b: 0, cafes: 0, foco: 'primera', puesto: 0, rotas: 0, rotas0: o.rotas || 0, dado: 0, dado0: o.dado || 0, carg: 0, ...o, dir, id: this.id++, cd: 0.3, cdC: 1, cdD: 2, gira: cos(dir) < -0.1 ? -1 : 1, tira: -9, ang: dir, moja: 0 } }
  // Cambiar hacia dónde mira
  orienta(c, dir) { if (!FORMAS[c.s.forma].gira) return; c.dir = norma(dir); c.gira = cos(c.dir) < -0.1 ? -1 : 1; if (!this.viva) c.ang = c.dir; c.z = zona(this.mapa, c.s, c.x, c.y, c.dir) }
  pon(k, x, y, dir) {
    const $ = this.precioDe(k)
    if (this.fin || this.$ < $ || !this.cabe(k, x, y) || (EQUIPO[k] && this.esta(k))) return null
    this.$ -= $
    if (COSAS[k]) { const c = alCamino(this.mapa, x, y), p = punto(this.vias[c.via], c.d), o = { k, x: p.x, y: p.y, via: c.via, d: c.d, perf: COSAS[k].perf || 0, t: COSAS[k].dura, id: this.id++ }; this.cosas.push(o); this.avisa('pon', { c: o }); return o }
    const c = this.nuevo(k, x, y, { puesto: $, dir }); this.equipo.push(c); this.cuentas(); this.avisa('pon', { c }); return c
  }
  // Cambiarlo de sitio: una vez cada uno
  precioMuda(c) { return this.precio(max(MUDANZA.min, min(MUDANZA.max, c.puesto * MUDANZA.parte))) }
  muda(c, x, y, dir) {
    const $ = this.precioMuda(c); if (this.fin || c.mudado || this.$ < $ || !this.cabe(c.k, x, y, c)) return false
    this.$ -= $; c.x = x; c.y = y; c.mudado = 1; c.dir = dir ?? mejorDir(this.mapa, c.s, x, y); c.ang = c.dir; c.gira = cos(c.dir) < -0.1 ? -1 : 1; c.moja = 0; this.cuentas(); this.avisa('muda', { c }); return true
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
  paga(c) { return round((c.s.paga || 0) * (this.equipo.length - 1)) } // Claudia: tanto por cada compañero que haya en el mapa
  vende(c) { this.$ += this.vale(c); this.equipo = this.equipo.filter((x) => x !== c); this.cuentas(); this.avisa('vende', { c }) }

  // Números de cada uno con sus mejoras, los cafés, las parejas y quien le anime
  cuentas() {
    for (const c of this.equipo) {
      const E = EQUIPO[c.k], s = { tipo: E.tipo, bala: E.bala, ...E.s }
      for (const r of ['a', 'b']) for (let i = 0; i < c[r]; i++) E[r][i].f(s)
      if (c.cafes) { s.cad *= 0.95 ** c.cafes; for (const k of ['dano', 'caza', 'dot', 'paga']) if (s[k]) s[k] *= 1 + 0.15 * c.cafes; if (s.carro) s.carro = { ...s.carro, dano: s.carro.dano * (1 + 0.15 * c.cafes) } }
      const q = EVENTOS[this.suceso]?.alcance; if (q) { if (s.rango) s.rango *= q; if (s.largo) s.largo *= q }
      c.s = s; c.z = zona(this.mapa, s, c.x, c.y, c.dir); c.ritmo = 1; c.pareja = null; c.animado = 0; c.chivado = false
    }
    this.rebaja = max(0, ...this.equipo.map((c) => c.s.rebaja || 0))
    for (const c of this.equipo) for (const o of this.equipo) if (o !== c && hypot(o.x - c.x, o.y - c.y) < CERCA) { if (c.s.anima) o.animado = max(o.animado, c.s.anima); if (c.s.chiva) o.chivado = true }
    for (const p of PAREJAS) { const [a, b] = p.q.map((k) => this.esta(k)); if (a && b && hypot(a.x - b.x, a.y - b.y) < CERCA) { a.pareja = b.k; b.pareja = a.k } }
    for (const c of this.equipo) { c.ritmo = (1 + c.animado + (c.pareja ? 0.2 : 0)) * (EVENTOS[this.suceso]?.ritmo || 1); if (c.chivado) c.s.ve = 1 }
    this.sueno = max(0, ...this.equipo.map((c) => c.s.sueno || 0)); this.nana = this.sueno ? this.equipo.find((c) => c.s.sueno === this.sueno) : null
    this.hayRacha = RACHA.q.every((k) => this.esta(k)); this.todos = QUIEN.every((k) => this.esta(k))
  }

  // ---------- oleadas ----------
  empieza() {
    if (this.viva || this.fin) return false
    for (const c of this.equipo) { c.rotas0 = c.rotas; c.dado0 = c.dado } // para saber lo que hace cada uno en esta oleada
    this.ola++; this.viva = true; this.tOla = 0; this.limpia = true; this.cola = []
    this.suceso = this.evento(this.ola); const E = EVENTOS[this.suceso]
    let alt = 0
    for (const g of this.oleada(this.ola)) for (let i = 0; i < g.n; i++) this.cola.push({ t: g.en + i * g.cada * (E?.junta || 1), k: g.k, inc: g.inc, jefe: g.jefe, via: alt++ % this.suelo })
    if (this.suceso === 'hucha') for (let i = 0; i < (this.ola > 20 ? 2 : 1); i++) this.cola.push({ t: 5 + i * 5, k: 'hucha', via: i % this.suelo })
    const f = this.falta(this.ola); if (f) f.fuera = true
    if (this.suceso) this.cuentas()
    this.cola.sort((a, b) => a.t - b.t); this.nOla = this.cola.length
    this.avisa('ola', { n: this.ola, jefes: this.jefes ? jefesDe(this.ola) : [] }); return true
  }
  // A quién le toca faltar en la oleada n, si es de esas
  falta(n) { return this.evento(n) === 'guardia' && this.equipo.length > 3 ? this.equipo[(this.semilla * 31 + n * 7) % this.equipo.length] : null }
  acaba() {
    this.viva = false; this.jefes ||= Date.now() >= JEFES_DESDE; this.libera(); if (this.suceso) { this.suceso = null; for (const c of this.equipo) c.fuera = false; this.cuentas() } this.aliados = []; this.charcos = []
    let gana = 90 + 12 * min(this.ola, 60), paga = 0, cura = 0
    for (const c of this.equipo) { const n = this.paga(c); if (n) { paga += n; c.dado += n; this.avisa('paga', { c, n }) } if (c.s.cura) cura += c.s.cura }
    this.racha = this.limpia ? this.racha + 1 : 0
    const racha = this.hayRacha && this.limpia ? min(RACHA.tope, this.racha * RACHA.por) : 0
    cura = min(cura, max(0, this.D.vidas - this.vidas)); this.vidas += cura; this.$ += gana + paga + racha
    if (this.todos && this.carga < TODOS.oleadas) { this.carga++; if (this.carga === TODOS.oleadas) this.avisa('foto') }
    if (this.ola === FINAL) this.ganada = true
    this.avisa('fin-ola', { n: this.ola, gana, paga, racha, cura, final: this.ola === FINAL || (this.jefes && this.ola === ULTIMO) })
  }

  // ---------- piñatas ----------
  suelta(k, via, d, o = {}) {
    const j = o.jefe ? k : null; let K = j ? JEFE[j] : PINATAS[k]; if (j) { k = K.k; if (K.crece || this.ola > ULTIMO) K = { ...K, dentro: this.ola > ULTIMO ? TARDE : K.dentro } }
    if (K.vuela && via < this.suelo) via = this.suelo + (via % (this.vias.length - this.suelo))
    const M = MAPAS[this.mapa], dureza = this.D.vida * M.vida * durezaDe(this.ola, this.jefes), vida = j ? round(vidaJefe(this.ola) * K.x * this.D.vida * M.vida * (K.vuela ? 1 : min(1, this.vias[via].largo / 3000) ** 0.5) * (this.ola > FINAL && M.tarde || 1)) : K.vida > 3 ? max(1, round(K.vida * dureza)) : K.vida
    const e = { id: this.id++, k, j, K, via, d, vida, tope: vida, v: K.v * this.D.v * M.v * prisaDe(this.ola) * (EVENTOS[this.suceso]?.v || 1), lado: o.lado ?? (j ? 0 : (this.rnd() - 0.5) * 22), inc: !!o.inc, lento: 0, lentoT: 0, para: 0, atras: 0, marca: 0, marcaT: 0, dot: null, celo: 0, tC: 2, nace: this.t, x: 0, y: 0, a: 0, golpe: -9 }
    if (o.de) { const p = o.de; Object.assign(e, { lento: p.lento, lentoT: p.lentoT, marca: p.marca, marcaT: p.marcaT, marcaQ: p.marcaQ, dot: p.dot && { ...p.dot }, para: K.grande ? 0 : p.para * 0.5, atras: p.atras }) }
    this.coloca(e); this.pinatas.push(e); return e
  }
  coloca(e) { punto(this.vias[e.via], e.d, e); e.x -= sin(e.a) * e.lado; e.y += cos(e.a) * e.lado }
  // Un golpe. Lo que sobra al romperse pasa a lo que lleva dentro. g: { fuerte, caza }. vis: las que esa bala ya ha tocado. Devuelve si le ha hecho algo
  pega(e, n, g, quien, vis) {
    if (e.muerta) return false
    if (e.K.duro && !g.fuerte) { if (this.t - e.golpe > 0.12) { e.golpe = this.t; this.avisa('clonc', { x: e.x, y: e.y }) } return false }
    const marca = e.marcaT > 0 ? e.marca : 0, sueno = e.para > 0 && !e.K.grande ? this.sueno : 0; n += marca + sueno; if (g.caza && e.K.grande) n += g.caza
    if (n <= 0) return true
    e.golpe = this.t; const n0 = n, r0 = quien?.rotas
    if (e.celo > 0) { const q = min(e.celo, n); e.celo -= q; n -= q; if (e.celo <= 0) this.avisa('despega', { x: e.x, y: e.y }); if (n <= 0) return true }
    if (quien) quien.rotas += min(n, e.vida)
    if (n < e.vida) { e.vida -= n; if (e.K.grande || e.K.elfo || e.K.duro) this.avisa('toca', { e, n }) } else this.rompe(e, n - e.vida, g, quien, vis)
    if (quien && marca + sueno) { const h = (quien.rotas - r0) / n0; for (const [o, k] of [[e.marcaQ, marca], [this.nana, sueno]]) if (o && o !== quien && k) { o.rotas += h * k; quien.rotas -= h * k } } // lo que da de más una marca cuenta para quien la puso
    return true
  }
  rompe(e, sobra, g, quien, vis) {
    e.muerta = true; this.rotas++
    if (e.K.tizna) this.tizna(e)
    if (e.j) this.premia(e, quien)
    if (e.K.premio) { const n = 150 + 12 * this.ola; this.$ += n; this.avisa('premio', { x: e.x, y: e.y, n }) }
    this.cobra((e.K.paga || 1) * (e.K.grande ? 12 : 1)); this.avisa('rompe', { e, x: e.x, y: e.y })
    if (quien?.s?.cambia && !e.K.grande && !e.K.vuela && this.rnd() < quien.s.cambia) this.aliado({ k: 'elfo', perf: quien.s.topes || 12, dano: quien.s.dano, v: 92, r: 24, fuerte: !!quien.s.topes }, e.via, e.d, quien)
    const hijos = []; for (const [k, c] of e.K.dentro) for (let i = 0; i < c; i++) hijos.push(k)
    const sep = e.K.grande ? 34 : 17, q = e.K.vuela && alCamino(this.mapa, e.x, e.y), via = q ? q.via : e.via, d = q ? q.d : e.d // lo de dentro de las que vuelan cae al camino
    hijos.forEach((k, i) => {
      const aire = q && PINATAS[k].vuela, h = this.suelta(k, aire ? e.via : via, max(0, (aire ? e.d : d) - (i - (hijos.length - 1) / 2) * sep), { de: e, inc: e.inc, lado: hijos.length > 1 ? undefined : e.lado }); if (vis) vis.add(h.id)
      if (sobra > 0 && !(h.K.duro && !g.fuerte)) { if (quien) quien.rotas += min(sobra, h.vida); if (sobra < h.vida) h.vida -= sobra; else this.rompe(h, sobra - h.vida, g, quien, vis) }
    })
  }
  // Deja tosiendo al que tenga más cerca. Al mismo, no más de una vez cada seis segundos
  tizna(e) { let m = null, d = 170; for (const c of this.equipo) { const l = hypot(c.x - e.x, c.y - e.y); if (l < d && !(this.t < c.tos)) { d = l; m = c } } if (m) { m.tos = this.t + 6; this.pringa(m, 2, 'hollin'); this.avisa('tizna', { e, c: m, x: e.x, y: e.y }) } }
  pringa(c, s, como) { if (s > (c.pegado || 0)) { c.pegado = s; c.como = como } }
  // Cada capa da menos según avanza la partida: si no, sobra el dinero
  cobra(n) { this.centimos += (n * (EVENTOS[this.suceso]?.x || 1)) * 0.94 / (1 + max(0, this.ola - 11) * 0.054); const q = floor(this.centimos); if (q) { this.$ += q; this.centimos -= q } }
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
    if (s.marca && (!e.K.grande || s.marca > 4) && s.marca >= e.marca) { e.marca = s.marca; e.marcaT = s.marcaT; e.marcaQ = quien }
    if (s.dot && (!e.dot || s.dot / s.dotC >= e.dot.n / e.dot.c)) e.dot = { n: s.dot, c: s.dotC, t: s.dotT, p: e.dot?.p ?? s.dotC, duro: !!s.dotDuro, q: quien.id }
  }
  pegaYdeja(e, s, quien, vis) { const ok = this.pega(e, s.dano, s, quien, vis); if (!e.muerta && (ok || s.dotDuro)) this.efectos(e, s, quien); return ok }

  // ---------- un paso ----------
  paso(dt = PASO) {
    if (this.fin) return
    this.t += dt; this.turno = (this.turno + 1) % 3 || 0; if (this.ohlala > 0) this.ohlala -= dt
    if (this.viva) { this.tOla += dt; while (this.cola.length && this.cola[0].t <= this.tOla) { const q = this.cola.shift(); this.suelta(q.k, q.via, 0, q) } }
    if (this.caen.length) { for (const q of this.caen) if ((q.t -= dt) <= 0) for (let i = 0; i < q.n; i++) this.suelta(q.k, q.via, max(0, q.d - i * 17)); this.caen = this.caen.filter((q) => q.t > 0) }
    this.mueve(dt); this.ataca(dt); this.vuela(dt); this.camina(dt)
    if (this.pinatas.some((e) => e.muerta)) this.pinatas = this.pinatas.filter((e) => !e.muerta)
    if (this.viva && !this.cola.length && !this.caen.length && !this.pinatas.length && !this.fin) this.acaba()
  }
  mueve(dt) {
    const charlas = this.equipo.filter((c) => c.s.charla && !c.fuera && !c.preso), pol = this.cosas.filter((c) => c.k === 'polvoron'), zam = this.pinatas.filter((e) => e.K.prisa && !e.muerta && !(e.para > 0))
    for (const c of this.cosas) if (c.k === 'polvoron' && this.viva) c.t -= dt
    for (const c of this.charcos) { c.t -= dt; c.p -= dt; if (c.p <= 0) { c.p = 0.2; for (const e of this.cerca(c.c, c.x, c.y, c.r, 60)) if (!c.vis.has(e.id) && !e.K.vuela && (!e.K.duro || c.s.dotDuro) && c.n > 0) { c.vis.add(e.id); c.n--; this.efectos(e, c.s, c.c) } if (c.n <= 0) c.t = min(c.t, 0.25) } }
    if (this.charcos.some((c) => c.t <= 0)) this.charcos = this.charcos.filter((c) => c.t > 0)
    for (const e of this.pinatas.slice()) {
      if (e.muerta) continue
      if (e.marcaT > 0) e.marcaT -= dt
      if (e.lentoT > 0) e.lentoT -= dt; else e.lento = 0
      if (e.dot) {
        e.dot.t -= dt; e.dot.p -= dt
        if (e.dot.p <= 0) { const d = e.dot; d.p += d.c; if (!e.K.duro || d.duro) this.pega(e, e.K.grande && !d.duro ? d.n * 0.6 : d.n, { fuerte: d.duro }, this.equipo.find((c) => c.id === d.q)); if (e.muerta) continue }
        if (e.dot.t <= 0) e.dot = null
      }
      if (!e.oye || e.id % 3 === this.turno) { e.oye = 1; e.aburre = null; for (const c of charlas) if (dentro(c.z, e.x, e.y, e.K.r * 0.5)) { e.oye = min(e.oye, 1 - c.s.charla * (e.K.grande ? 0.5 : 1)); if (c.s.tedio) e.aburre = c } } // se mira uno de cada tres pasos, que no se nota
      let k = min(1 - e.lento, e.oye); const tedio = e.aburre
      if (!e.K.vuela) for (const c of pol) if (c.t > 0 && hypot(c.x - e.x, c.y - e.y) < COSAS.polvoron.r) k = min(k, 1 - COSAS.polvoron.lento * (e.K.grande ? 0.5 : 1))
      for (const z of zam) if (z !== e && !e.K.grande && !e.K.prisa && hypot(z.x - e.x, z.y - e.y) < PRISA) { k *= 1 + z.K.prisa; break }
      if (tedio) { e.ted = (e.ted || 0) + dt; if (e.ted > 0.9) { e.ted = 0; this.pega(e, tedio.s.tedio * (1 + 0.15 * tedio.cafes), { fuerte: 1 }, tedio); if (e.muerta) continue } }
      if (e.k === 'celo') { // remienda a las de alrededor
        e.tC -= dt; if (e.tC <= 0 && !(e.para > 0)) { e.tC = 2.6; let n = 0; for (const o of this.pinatas) if (o !== e && !o.muerta && !o.K.grande && n < 8 && hypot(o.x - e.x, o.y - e.y) < 120) { o.celo = min(4, o.celo + 2); n++ } if (n) this.avisa('celo', { e }) }
      }
      if (e.k === 'malo' && e.j !== 'revancha' && !e.bajo) this.maldad(e, dt)
      if (e.k === 'camello') this.escupe(e, dt)
      if (e.j) k = this.jefe(e, dt, k)
      if (e.K.cava && !(e.para > 0)) { e.tB = (e.tB ?? 1.6) - dt; if (e.tB <= 0) { e.bajo = !e.bajo; e.tB = e.bajo ? 1.5 : 2.1; this.avisa('cava', { x: e.x, y: e.y }) } }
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
    for (const c of l) this.pringa(c, 4, 'celo')
    if (l.length) this.avisa('maldad', { e, l })
  }
  cercanos(e, r) { const l = (c) => hypot(c.x - e.x, c.y - e.y); return this.equipo.filter((c) => l(c) < r && !(c.pegado > 0) && !c.fuera && !c.preso).sort((a, b) => l(a) - l(b)) }
  escupe(e, dt) {
    e.tM = (e.tM ?? 3) - dt; if (e.tM > 0) return
    const l = this.cercanos(e, 270).slice(0, e.j ? 2 : 1); e.tM = l.length ? 4.5 : 0.5
    for (const c of l) { this.pringa(c, 3, 'baba'); this.avisa('escupe', { e, c }) }
  }

  // ---------- jefes ----------
  // Lo que hace cada uno además de andar. k: a cuánto iría con lo que le están haciendo; devuelve a cuánto va
  jefe(e, dt, k) {
    const despierto = !(e.para > 0), largo = this.vias[e.via].largo, perdida = 1 - e.vida / e.tope
    const cada = (s, antes = s * 0.6) => { e.tJ = (e.tJ ?? antes) - dt; if (e.tJ > 0 || !despierto) return false; e.tJ = s; return true } // cada s segundos, si no lo tienen dormido
    const parte = (n) => { if (perdida * n < (e.partes || 0) + 1) return false; e.partes = (e.partes || 0) + 1; return true } // al perder cada parte de su vida
    const suelta = (q, n, d) => { for (let i = 0; i < n; i++) this.suelta(q, e.via, max(0, min(largo - 120, e.d + d + (i - (n - 1) / 2) * 19))) }
    const gente = (...l) => l[this.ola < 30 ? 0 : this.ola <= ULTIMO ? 1 : 2] // según lo avanzada que vaya la partida
    switch (e.j) {
      case 'bombo': if (cada(3.2)) { suelta(gente('bola', 'estrella', 'turron'), 3, 46); this.avisa('reparte', { e }) } return k
      case 'pavo': if (!e.fase && perdida > 0.5) { e.fase = 1; e.libre = this.t + 3; e.para = 0; this.avisa('enfada', { e }) } return e.fase ? (this.t < e.libre ? 1 : k) * 1.9 : k
      case 'cunado': for (const c of this.equipo) if (hypot(c.x - e.x, c.y - e.y) < e.K.r + 130) c.rollo = this.t + 0.3; if (cada(4.2, 1.5)) { e.frase = (e.frase ?? this.semilla + this.ola) + 1; this.avisa('rollo', { e, n: e.frase }) } return k
      case 'camello': if (parte(3)) { suelta('saco', gente(1, 2, 3), -40); this.avisa('reparte', { e }) } return k
      case 'reno': // anda, escarba y embiste. Dormido, se le olvida
        if (!e.fase) { if (cada(5.5) && e.d < largo - 420) { e.fase = 1; e.tJ = 1.3; this.avisa('escarba', { e }) } return k }
        e.tJ -= dt; if (e.fase === 1) { if (!despierto) { e.fase = 0; e.tJ = 5.5; this.avisa('olvida', { e }); return k } if (e.tJ <= 0) { e.fase = 2; e.tJ = 1.3; this.avisa('embiste', { e }) } return 0 }
        if (e.tJ <= 0) { e.fase = 0; e.tJ = 5.5 } return 4.6
      case 'roscon': e.carrera = max(1, min(2.6, (e.carrera || 1) + (k < 0.99 || !despierto || e.atras > 0 ? -1.1 : 0.08) * dt)); return k * e.carrera
      case 'malo': // bomba de humo: desaparece y sale más adelante, con ayuda
        if (e.bajo) { e.tJ -= dt; if (e.tJ > 0) return 0; e.bajo = false; e.d = max(e.d, min(largo - 320, e.d + 130)); this.coloca(e); suelta('elfo', 4, 0); suelta('celo', 1, -50); this.avisa('reaparece', { e }); return 0 }
        if (parte(3)) { e.bajo = true; e.tJ = 1.4; this.avisa('esfuma', { e }) } return k
      case 'zepelin': if (cada(3.2)) { const q = alCamino(this.mapa, e.x, e.y), p = this.vias[q.via], d = min(q.d, p.largo * 0.72); this.caen.push({ t: 0.75, k: gente('burro', 'burro', 'turron'), n: 3, via: q.via, d }); this.avisa('paquete', { e, x: e.x, y: e.y, a: punto(p, d) }) } return k
      case 'nieve': { const q = 0.6 + 0.8 * min(1, e.d / (largo * 0.6)), z = (e.tam ||= 0.6); if (q > z + 0.012) { const f = (q / z) ** 1.5; e.vida *= f; e.tope *= f; e.tam = q } e.K.r = JEFE.nieve.r * e.tam; return k }
      case 'turronazo': if (parte(5)) { suelta('turron', gente(2, 2, 3), -30); this.avisa('trozo', { e }) } return k
      case 'revancha': if (parte(8)) this.libera(e); if (cada(9, 4)) { const c = this.equipo.filter((q) => q.preso === e.id).length < 2 && this.cercanos(e, 260)[0]; if (c) { c.preso = e.id; this.avisa('rapta', { e, c }) } else e.tJ = 1 } return k
      default: return k
    }
  }
  libera(e) { for (const c of this.equipo) if (c.preso && (!e || c.preso === e.id)) { c.preso = 0; if (e) this.avisa('libre', { c, e }) } }
  // Lo que deja un jefe al caer
  premia(e, quien) {
    this.libera(e); const n = PREMIO_JEFE.base + PREMIO_JEFE.ola * this.ola, cura = min(PREMIO_JEFE.cura, max(0, this.D.vidas - this.vidas)); this.$ += n; this.vidas += cura
    this.avisa('cae', { e, n, cura, q: quien?.k || this.equipo[0]?.k, x: e.x, y: e.y })
  }
  escapa(e) {
    e.muerta = true; if (!e.K.roba) { this.avisa('huye', { x: e.x, y: e.y }); return }
    this.limpia = false; const n = min(this.vidas, e.K.roba)
    this.vidas -= n; if (e.K.roba$) { const q = min(this.$, e.K.roba$); this.$ -= q }
    this.avisa('escapa', { e, n, x: e.x, y: e.y })
    if (this.vidas <= 0) { this.fin = 'perdida'; this.avisa('perdida') }
  }

  // ---------- ataques ----------
  ve(c, e) { return !e.bajo && (!e.inc || c.s.ve) } // bajo tierra no le da nadie
  // La que toca de las que hay en su zona (o en z), según a quién prefiera
  elige(c, z = c.z, vis) {
    let m = null, mv = -1e9
    for (const e of this.pinatas) {
      if (e.muerta || (vis && vis.has(e.id)) || !this.ve(c, e) || !dentro(z, e.x, e.y, e.K.r * 0.6)) continue
      const falta = this.vias[e.via].largo - e.d, v = (e.K.duro && !c.s.fuerte && !c.s.dotDuro ? -1e6 : 0) + (c.foco === 'ultima' ? falta : c.foco === 'dura' ? e.K.peso * 1e5 - falta : c.foco === 'cerca' ? -hypot(e.x - c.x, e.y - c.y) : -falta)
      if (v > mv) { mv = v; m = e }
    }
    return m
  }
  enZona(c, z = c.z) { return this.pinatas.filter((e) => !e.muerta && this.ve(c, e) && dentro(z, e.x, e.y, e.K.r * 0.6)) }
  cerca(c, x, y, r, tope) { const l = []; for (const e of this.pinatas) { if (e.muerta || !this.ve(c, e)) continue; if (hypot(e.x - x, e.y - y) < r + e.K.r * 0.6) { l.push(e); if (l.length >= tope) break } } return l }
  ataca(dt) {
    for (const c of this.equipo) {
      if (c.carg > 0) c.carg -= dt
      if (c.moja > 0) c.moja = max(0, c.moja - dt * 5)
      if (c.fuera || c.preso) continue
      if (c.pegado > 0) { c.pegado -= dt; continue }
      const s = c.s, v = c.ritmo * (this.ohlala > 0 ? 2 : 1) * (c.rollo > this.t ? 0.5 : 1) // el cuñado distrae
      if (!this.viva) continue
      if (s.carro) { c.cdC -= dt * v; if (c.cdC <= 0 && this.pinatas.length) { c.cdC = s.carro.cada; const q = alCamino(this.mapa, c.x, c.y); for (let i = 0; i < s.carro.n; i++) this.aliado(s.carro, q.via, q.d - i * 34, c); this.tira(c) } }
      if (s.duda) { c.cdD -= dt * v; if (c.cdD <= 0) { const l = this.enZona(c).filter((e) => (!e.K.grande || s.dudaG) && !e.K.vuela).slice(0, 40); if (l.length) { c.cdD = s.dudaC; for (const e of l) { e.dudas = (e.dudas || 0) + 1; e.atras = max(e.atras, s.duda * (e.K.grande ? 0.5 : 1) * 0.75 ** (e.dudas - 1)) } this.avisa('duda', { c, l }) } } }
      c.cd -= dt * v
      if (s.tipo === 'chorro') { this.chorro(c, s, dt * v); continue }
      if (c.cd > 0) continue
      if (s.tipo === 'caja') { if (c.cd < -60) c.cd = 0; continue }
      const e = this.elige(c); if (!e) { c.cd = 0.05; continue } // sin nadie a tiro, no hace falta mirar en cada paso
      c.cd += s.cad; if (c.cd < -0.2) c.cd = 0
      this[s.tipo](c, e, s)
    }
  }
  tira(c, a) { c.tira = this.t; if (a != null) { c.ang = a; if (abs(cos(a)) > 0.12) c.gira = cos(a) < 0 ? -1 : 1 } }
  bala(c, o) { const b = { id: this.id++, c, s: c.s, k: c.s.bala, x: c.x, y: c.y - ALZA, perf: c.s.perf, r: c.s.gordo || 9, t: 0, vis: new Set(), a: 0, ...o }; this.balas.push(b); return b }
  hacia(c, q) { return atan2(q.y - (c.y - ALZA), q.x - c.x) }
  // Hacia dónde estará cuando llegue la bala
  adelanta(c, e, vel) { const l = hypot(e.x - c.x, e.y - c.y) / vel, v = e.para > 0 ? 0 : e.v * (1 - e.lento) * (e.atras > 0 ? -1 : 1); const p = punto(this.vias[e.via], e.d + v * l); return { x: p.x - sin(p.a) * e.lado, y: p.y + cos(p.a) * e.lado } }

  // En línea recta, hacia donde mira: por cada brazo, una fila o varias
  recta(c, e, s) {
    this.tira(c, c.dir); const n = s.filas || 1, r = s.ancho / n
    for (const q of s.brazos || [0]) for (let i = 0; i < n; i++) { const a = c.dir + q, o = (i - (n - 1) / 2) * r * 2; this.bala(c, { x: c.x - sin(a) * o, y: c.y - ALZA + cos(a) * o, vx: cos(a) * s.vel, vy: sin(a) * s.vel, a, r: n > 1 ? r : max(9, r), vida: s.rango / s.vel, ancho: s.ancho }) }
    this.avisa('tiro', { c, b: s.bala })
  }
  abanico(c, e, s) {
    const q = this.hacia(c, this.adelanta(c, e, s.vel)), libre = s.abre - s.reparte / 2, a = s.abre >= PI ? q : c.dir + max(-libre, min(libre, norma(q - c.dir))); this.tira(c, a)
    for (let i = 0; i < s.n; i++) { const g = a + (s.abre >= PI ? i / s.n : i / (s.n - 1) - 0.5) * s.reparte; this.bala(c, { vx: cos(g) * s.vel, vy: sin(g) * s.vel, a: g, vida: s.rango / s.vel }) }
    this.avisa('tiro', { c, b: s.bala })
  }
  // La baguette recorre el borde de su lazo
  vuelta(c, e, s) { this.tira(c, c.dir); (s.brazos || [0]).forEach((q, i) => this.bala(c, { vuelta: 1, a0: c.dir + q, lado: i % 2 ? -1 : 1, dura: (s.rango * 2.35) / s.vel })); this.avisa('tiro', { c, b: s.bala }) }
  // A todas las de su zona a la vez, hasta perf
  pulso(c, e, s) { this.tira(c, s.forma === 'pajarita' ? c.dir : null); this.avisa('pulso', { c, r: s.rango, b: s.bala }); for (const o of this.enZona(c).slice(0, s.perf)) this.pegaYdeja(o, s, c) }
  gas(c, e, s) { const l = this.enZona(c).sort((a, b) => (a.para > 0) - (b.para > 0) || (b.K.peso - a.K.peso)).slice(0, s.perf); this.tira(c, this.hacia(c, l[0])); this.avisa('gas', { c, l: l.slice(0, 12) }); for (const o of l) this.pegaYdeja(o, s, c) }
  // La manguera gira hacia la que toca y moja todo lo que pilla el chorro
  chorro(c, s, dt) {
    c.tE = (c.tE || 0) - dt; if (!(c.tE > 0) || c.riega?.muerta) { c.tE = 0.05; c.riega = this.elige(c) }
    const e = c.riega; if (!e) { if (c.cd < 0) c.cd = 0; return }
    const q = norma(this.hacia(c, e) - c.ang), g = s.giro * dt; c.ang = norma(c.ang + max(-g, min(g, q))); c.moja = min(1, c.moja + dt * 11); this.tira(c, c.ang)
    if (c.cd > 0) return
    c.cd += s.cad; if (c.cd < -0.2) c.cd = 0
    const ox = c.x, oy = c.y - ALZA; c.largos = []
    for (const b of s.brazos || [0]) {
      const a = c.ang + b, cx = cos(a), sy = sin(a), l = []
      for (const o of this.pinatas) { if (o.muerta || !this.ve(c, o)) continue; const dx = o.x - ox, dy = o.y - oy, u = dx * cx + dy * sy; if (u > 0 && u < s.rango + o.K.r * 0.6 && abs(dy * cx - dx * sy) < s.ancho + o.K.r * 0.8) l.push([u, o]) }
      l.sort((x, y) => x[0] - y[0]); let fin = s.rango
      for (let i = 0; i < l.length; i++) { const ok = this.pegaYdeja(l[i][1], s, c); if (i + 1 >= s.perf || !ok) { fin = min(fin, l[i][0]); break } }
      c.largos.push(fin)
    }
    this.avisa('tiro', { c, b: s.bala })
  }
  busca(c, e, s) { const a = this.hacia(c, e); this.tira(c, a); for (let i = 0; i < s.n; i++) { const g = a + (s.n > 1 ? (i - (s.n - 1) / 2) * 0.7 : (this.rnd() - 0.5) * 0.6); this.bala(c, { busca: e, vx: cos(g) * s.vel, vy: sin(g) * s.vel, a: g, vida: 1.2 + 900 / s.vel }) } this.avisa('tiro', { c, b: s.bala }) }
  lanza(c, e, s) { const q = this.adelanta(c, e, s.vel), l = hypot(q.x - c.x, q.y - c.y); this.bala(c, { obus: 1, x0: c.x, y0: c.y - 30, x1: q.x, y1: q.y, dura: max(0.28, l / s.vel), alto: 40 + l * 0.25 }); return q }
  obus(c, e, s) { this.tira(c, this.hacia(c, this.lanza(c, e, s))); this.avisa('tiro', { c, b: s.bala }) }
  // Un frasco a cada brazo donde haya alguna
  frascos(c, e, s) { this.tira(c, this.hacia(c, e)); for (const p of c.z) { const o = this.elige(c, [p]); if (o) this.lanza(c, o, s) } this.avisa('tiro', { c, b: s.bala }) }
  rayo(c, e, s) {
    this.tira(c, this.hacia(c, e)); const l = [[c.x, c.y - 46]], vis = new Set()
    for (let i = 0, x = e.x, y = e.y, o = e; o && i < s.perf; i++) { vis.add(o.id); x = o.x; y = o.y; l.push([x, y]); this.pegaYdeja(o, s, c, vis); let m = null, d = s.salto; for (const q of this.pinatas) if (!q.muerta && !vis.has(q.id) && this.ve(c, q)) { const k = hypot(q.x - x, q.y - y); if (k < d) { d = k; m = q } } o = m }
    this.avisa('rayo', { c, l })
  }
  expulsa(c, e, s) {
    const f = c.foco; if (f === 'primera') c.foco = 'dura' // por su cuenta, va a por la más dura
    const vis = new Set(); let o = this.elige(c); this.tira(c, this.hacia(c, o))
    for (let i = 0; i < s.n && o; i++) { vis.add(o.id); this.avisa('sello', { c, x: o.x, y: o.y, grande: o.K.grande }); if (o.K.grande) this.pega(o, s.dano, s, c); else this.echa(o, c); o = this.elige(c, c.z, vis) }
    c.foco = f
  }

  // ---------- lo que vuela y lo que anda ----------
  choca(b, x, y, r) {
    for (const e of this.pinatas) {
      if (e.muerta || b.vis.has(e.id) || (b.tierra && e.K.vuela) || !this.ve(b.c, e)) continue
      const q = r + e.K.r * 0.82, dx = e.x - x, dy = e.y - y; if (dx * dx + dy * dy > q * q) continue
      b.vis.add(e.id)
      if (e.K.espejo && !b.tierra) { if (this.t - e.golpe > 0.12) { e.golpe = this.t; this.avisa('clonc', { x: e.x, y: e.y }) } b.perf = 0; return }
      const ok = this.pegaYdeja(e, b.s, b.c, b.vis); if (!ok && !b.s.marca) { b.perf = 0; return }
      if (--b.perf <= 0) return
    }
  }
  vuela(dt) {
    for (const b of this.balas) {
      b.t += dt
      if (b.obus) {
        const k = min(1, b.t / b.dura); b.x = b.x0 + (b.x1 - b.x0) * k; b.y = b.y0 + (b.y1 - b.y0) * k - sin(k * PI) * b.alto; b.a += dt * 9
        if (k >= 1) { b.fin = 1; this.avisa(b.k === 'bomba' ? 'bum' : 'charco', { x: b.x1, y: b.y1, r: b.s.radio, c: b.c }); const l = this.cerca(b.c, b.x1, b.y1, b.s.radio, b.s.perf); for (const e of l) this.pegaYdeja(e, b.s, b.c); if (b.s.charco && this.viva) this.charcos.push({ id: b.id, x: b.x1, y: b.y1, r: b.s.radio, t: b.s.charco, dura: b.s.charco, p: 0.2, c: b.c, s: b.s, n: b.s.perf - l.length, vis: new Set(l.map((e) => e.id)) }) }
        continue
      }
      if (b.vuelta) {
        const k = min(1, b.t / b.dura), g = PI - k * 2 * PI, a = b.a0, u = (b.s.rango / 2) * (1 + cos(g)), w = sin(g) * (b.s.ancho - 8) * b.lado
        b.x = b.c.x + cos(a) * u - sin(a) * w; b.y = b.c.y - ALZA + sin(a) * u + cos(a) * w; b.a += dt * 17
        if (k > 0.5 && !b.media) { b.media = 1; b.vis.clear(); b.perf = max(b.perf, ceil(b.s.perf / 2)) }
        if (b.perf > 0) this.choca(b, b.x, b.y, b.r); if (k >= 1) b.fin = 1
        continue
      }
      if (b.busca) {
        if (b.busca.muerta || b.vis.has(b.busca.id)) { let m = null, d = 300; for (const e of this.pinatas) if (!e.muerta && !b.vis.has(e.id) && this.ve(b.c, e)) { const l = hypot(e.x - b.x, e.y - b.y); if (l < d) { d = l; m = e } } b.busca = m || { muerta: 1 } }
        if (!b.busca.muerta) { const a = atan2(b.busca.y - b.y, b.busca.x - b.x); let q = a - b.a; q = atan2(sin(q), cos(q)); b.a += max(-7.5 * dt, min(7.5 * dt, q)); b.vx = cos(b.a) * b.s.vel; b.vy = sin(b.a) * b.s.vel }
      }
      b.x += b.vx * dt; b.y += b.vy * dt; this.choca(b, b.x, b.y, b.r)
      if (b.perf <= 0 || b.t > b.vida || b.x < -70 || b.x > ANCHO + 70 || b.y < -70 || b.y > ALTO + 70) b.fin = 1
    }
    if (this.balas.some((b) => b.fin)) this.balas = this.balas.filter((b) => !b.fin)
  }
  aliado(q, via, d, c) { this.aliados.push({ id: this.id++, k: q.k, via, d, perf: q.perf, v: q.v, r: q.r || 24, t: 0, tierra: 1, vis: new Set(), c, s: { dano: q.dano, fuerte: q.fuerte }, x: 0, y: 0, a: 0 }); this.avisa('aliado', { q: q.k, c }) }
  camina(dt) {
    for (const a of this.aliados) { a.t += dt; a.d -= a.v * dt; punto(this.vias[a.via], a.d, a); this.choca(a, a.x, a.y, a.r); if (a.k === 'paso' && a.perf > 0 && a.t % 1.2 < dt) a.vis.clear() }
    if (this.aliados.some((a) => a.d < 0 || a.perf <= 0)) { for (const a of this.aliados) if (a.perf <= 0) this.avisa('gasta', { x: a.x, y: a.y }); this.aliados = this.aliados.filter((a) => a.d >= 0 && a.perf > 0) }
    for (const c of this.cosas) if (c.k === 'petardos') for (const e of this.pinatas) { if (c.perf <= 0) break; if (!e.muerta && !e.bajo && !e.K.vuela && hypot(e.x - c.x, e.y - c.y) < COSAS.petardos.r + e.K.r * 0.5) { let n = e.K.grande ? 5 : 1; n = min(n, c.perf); c.perf -= n; this.pega(e, n, { fuerte: 1 }, null); this.avisa('petardo', { x: e.x, y: e.y }) } }
  }

  // ---------- botones ----------
  activas() { return this.equipo.filter((c) => c.s.activa) }
  activa(c) {
    const k = c.s.activa; if (!k || c.carg > 0 || !this.viva || this.fin) return false
    c.carg = ACTIVAS[k].cada; this.tira(c); const fuerza = 1 + 0.15 * c.cafes, todas = this.pinatas.slice()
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
    for (const e of this.pinatas.slice()) { e.para = max(e.para, TODOS.quieta); this.pega(e, min(TODOS.dano * (1 + 0.1 * max(0, this.ola - FINAL)), e.j ? e.tope * 0.3 : 1e9), { fuerte: 1 }, null) }
    return true
  }
}
