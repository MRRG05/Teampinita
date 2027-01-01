// Piñaball: la mesa, la bola y las reglas. Sin pantalla ni sonido: avisa de lo que pasa con mesa.avisa(qué, datos).
// La misma mesa la juegan la pantalla (screens/Pinball.jsx) y el probador de premios (scripts/pinball.mjs).
// Dos pisos: abajo, Triana (y de 0 a 760); arriba, la Feria (y de -560 a 0), con sus palas. Lo que se cuela arriba cae abajo.
export const W = 420, H = 760, ALTO = 560, R = 8.5, CX = 196
const G = 620, PASO = 1 / 1000, TOPE = 1600
const rad = (g) => (g * Math.PI) / 180, esp = (x) => 2 * CX - x // esp: el mismo sitio al otro lado
const rnd = (a, b) => a + Math.random() * (b - a)

export const ARCO = { x: 210, y: 205 - ALTO, r: 196 }, BOVEDA = { x: CX, y: 205, r: 182, hueco: 26 } // el techo de cada piso; el de abajo tiene un hueco en medio
export const PIVOTE = 655, PIVOTE2 = 505 - ALTO, LARGO = 62, REPOSO = rad(28), ARRIBA = rad(-30)
export const TOPES = [[158, 186], [250, 186], [204, 248]].map(([x, y]) => ({ x, y, r: 24 })) // los tres con caras
export const CARRILES = [154, 182, 210, 238].map((x) => ({ x, y: 96 })), CIFRAS = ['2', '0', '2', '7']
export const LETRAS = ['P', 'I', 'Ñ', 'A', 'S'].map((l, i) => ({ l, x: 152 + i * 22, y: 345 }))
export const JEFE = { x: CX, y: 306, r: 26, vidas: 4 }
export const TORRE = { x: 91, y: 318 }, TRAGA = { x: esp(91), y: 318 }
export const DIANAS = [{ x: 40, y: 432 }, { x: esp(40), y: 432 }]
export const GOMAS = [[[72, 534], [72, 588], [103, 612]], [[esp(72), 534], [esp(72), 588], [esp(103), 612]]]
export const MOLINO = { x: 30, y: 275 }
export const BARCO = { y: 430, de: 74, a: 318, v: 21, largo: 20, golpes: 3 } // cruza el río de lado a lado
// La Feria
export const OLE = [154, 182, 210, 238].map((x) => ({ x, y: 96 - ALTO })), GRITO = ['O', 'L', 'É', '!']
export const COCHES = [{ y: 150, a: 62, v: 1.1, f: 0 }, { y: 201, a: 54, v: 1.5, f: 2.1 }, { y: 252, a: 46, v: 1.2, f: 4.2 }].map((c) => ({ ...c, y: c.y - ALTO, r: 19 })) // van y vienen, cada uno a su aire
export const NORIA = { x: CX, y: 340 - ALTO, r: 43, cabinas: 8 }
export const CASETA = { x: 74, y: 262 - ALTO }, MARTILLO = { x: esp(74), y: 262 - ALTO, largo: 138 }
export const FAROLES = [['F', 31, 314], ['E', 122, 296], ['R', 196, 428], ['I', 270, 296], ['A', 361, 314]].map(([l, x, y]) => ({ l, x, y: y - ALTO }))
export const MISIONES = [ // qué hay que hacer, cuántas veces y cómo se pide
  { k: 'tope', n: 15, t: 'Dale a las caras' }, { k: 'noria', n: 2, t: 'Móntate en la noria' }, { k: 'torre', n: 1, t: 'Sube a la Giralda' }, { k: 'coche', n: 12, t: 'Choca con los coches' },
  { k: 'vencido', n: 1, t: 'Echa a «???»' }, { k: 'campana', n: 1, t: 'Toca la campana' }, { k: 'tragaperras', n: 1, t: 'Juega a la tragaperras' }, { k: 'feria', n: 1, t: 'Enciende los farolillos' }, { k: 'barcofin', n: 1, t: 'Hunde el barco' },
]
export const BOLAS = 3, AMIGOS = 14, GOLPES = 6

// Paredes fijas: [x1, y1, x2, y2, rebote, grosor]
export const PAREDES = []
const par = (pts, e = 0.35, g = 2, doble = false) => {
  for (let i = 1; i < pts.length; i++) { PAREDES.push({ a: pts[i - 1], b: pts[i], e, g }); if (doble) PAREDES.push({ a: [esp(pts[i - 1][0]), pts[i - 1][1]], b: [esp(pts[i][0]), pts[i][1]], e, g }) }
}
par([[14, 205], [14, 372], [38, 408], [38, 456], [14, 496], [14, H + 20]], 0.35, 2)
par([[14, 205 - ALTO], [14, 205]], 0.35, 2)
par([[378, 213 - ALTO], [378, 372], [354, 408], [354, 456], [378, 496], [378, H + 20]], 0.35, 2)
par([[406, 205 - ALTO], [406, H]], 0.2, 2) // el carril del muelle
par([[46, 205], [46, 330], [68, 330], [68, 326]], 0.35, 3, true) // guías de los dos carriles largos
par([[42, 548], [42, 612], [111, 646]], 0.25, 2.5, true) // pasillos hacia las palas
par([[46, 205], [114, 232], [114, 326]], 0.4, 3, true) // la Giralda y la tragaperras, con el tejado en cuesta para que nada se quede encima
for (const x of [140, 168, 196, 224, 252]) for (const y of [82, 82 - ALTO]) par([[x, y], [x, y + 28]], 0.4, 3)
// arriba: el embudo hacia las palas, el desagüe hacia Triana y las dos casetas de los lados
par([[14, 430 - ALTO], [111, 496 - ALTO]], 0.25, 2.5, true)
par([[118, 520 - ALTO], [150, 548 - ALTO], [170, 25]], 0.3, 2, true)
par([[48, 280 - ALTO], [48, 188 - ALTO], [101, 212 - ALTO], [101, 276 - ALTO]], 0.4, 3, true)
par([[48, 280 - ALTO], [52, 280 - ALTO]], 0.4, 3, true)
for (const [a, b, c] of GOMAS) { par([[b[0], b[1]], c], 0.3, 3); par([a, b], 0.3, 3) }
const TAPA = { a: [170, 27], b: [222, 27], e: 0.3, g: 1, sola: [0, 1] } // se cae por aquí, pero no se sube
const TOPE_A = { a: [138, 8 - ALTO], b: [138, 62 - ALTO], e: 0.25, g: 2 } // solo para la bola que acaba de salir: la deja caer en los carriles
const PUERTA = { a: [378, 211 - ALTO], b: [394, 137 - ALTO], e: 0.3, g: 2, sola: [-0.98, -0.2] } // deja salir del carril, pero no volver a entrar

// Raíles por los que la bola va sola: [x, y, recorrido]
const curva = (p) => {
  const out = [], q = (i) => p[Math.max(0, Math.min(p.length - 1, i))]
  for (let i = 0; i < p.length - 1; i++) for (let k = 0; k < 14; k++) {
    const t = k / 14, [a, b, c, d] = [q(i - 1), q(i), q(i + 1), q(i + 2)]
    out.push([0, 1].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3)))
  }
  out.push(p[p.length - 1])
  let s = 0
  return out.map((v, i) => { if (i) s += Math.hypot(v[0] - out[i - 1][0], v[1] - out[i - 1][1]); return [v[0], v[1], s] })
}
export const RAILES = {
  torre: curva([[91, 336], [91, 240], [90, 178], [83, 140], [71, 124], [60, 138], [57, 190], [57, 300], [57, 420], [57, 532]]), // la Giralda y su bajada
  petardo: curva([[30, 222], [28, 120], [28, 20], [28, -90], [32, -178], [48, -204], [64, -190], [68, -160]]), // de Triana a la Feria
}
export const largo = (k) => RAILES[k][RAILES[k].length - 1][2]
export function enRail(k, s) {
  const l = RAILES[k]; let i = 1
  while (i < l.length - 1 && l[i][2] < s) i++
  const a = l[i - 1], b = l[i], t = Math.max(0, Math.min(1, (s - a[2]) / (b[2] - a[2])))
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
}

export const PUNTOS = { tope: 100, goma: 20, molino: 60, carril: 500, cifras: 3000, punteria: 5000, letra: 500, piñas: 3000, malo: 3000, malote: 20000, torre: 2000, orbita: 1000, diana: 300, amigo: 4000, foto: 40000, gordo: 5000,
  petardo: 1500, coche: 150, noria: 2500, martillo: 400, campana: 5000, caseta: 2500, farol: 400, feria: 6000, mision: 12000, todas: 100000, barco: 1000, hundido: 15000, regalo: 1500, pleno: 10000 }
export const PREMIOS = ['mil', 'diezmil', 'multi', 'doble', 'salva', 'amigo', 'video']
export const VIDEO = { intro: 1.7, dura: 10, cae: 1.5, fin: 1.9 } // el minijuego del marcador, en segundos

const quieta = (b) => b.muelle || b.hoyo != null || b.rail != null || b.golpe != null || b.noria // la que no se toca: va por su cuenta

export class Mesa {
  constructor(avisa = () => {}, orden = null) {
    this.avisa = avisa
    this.t = 0; this.resto = 0; this.puntos = 0; this.bola = 0; this.fin = false
    this.palas = [[PIVOTE, 15.5, LARGO], [PIVOTE2, 13.5, LARGO - 9]].flatMap(([y, f, l]) => [{ x: 118, y, f, l, lado: 1 }, { x: esp(118), y, f, l, lado: -1 }]).map((p) => ({ ...p, a: REPOSO, w: 0, pulsada: false }))
    this.bolas = []
    this.cola = orden || [...Array(AMIGOS).keys()].sort(() => Math.random() - 0.5) // en qué orden van saliendo los amigos
    this.topes = TOPES.map((t, i) => ({ ...t, amigo: this.cola[i], golpes: 0, luz: 0 })); this.sig = 3
    this.juntos = []; this.fotos = 0
    this.letras = LETRAS.map(() => true) // true: levantada
    this.malo = null
    this.cifras = [false, false, false, false]; this.mult = 1
    this.dianas = [0, 0]; this.gomas = [0, 0]; this.molino = { a: 0, w: 0 }
    this.doble = 0; this.salva = 0; this.combo = 0; this.torres = 0
    this.tirador = 0; this.cargando = false; this.pendientes = 0; this.lanza = 0
    this.espera = 0; this.premio = null; this.quieta = 0; this.empieza = false
    this.ole = [false, false, false, false]; this.coches = COCHES.map((c, i) => ({ ...c, x: CX, amigo: this.cola[AMIGOS - 1 - i], luz: 0 }))
    this.noria = { a: 0, w: 0.5 }; this.enCaseta = 0; this.faroles = FAROLES.map(() => false); this.feria = 0; this.marca = 0
    this.misiones = MISIONES.map((_, i) => i).sort(() => Math.random() - 0.5); this.hechas = 0; this.van = 0; this.extra = 0
    this.video = null; this.falta = false; this.meneo = 0; this.barco = null; this.sigBarco = rnd(22, 34); this.maxCombo = 0
    this.nueva()
  }
  get mision() { return MISIONES[this.misiones[this.hechas % MISIONES.length]] }
  apunta(k) { // la misión en marcha: de una en una, sin prisa
    const m = this.mision
    if (m.k !== k || ++this.van < m.n) return
    this.van = 0; this.hechas++; const n = this.suma(PUNTOS.mision); this.avisa('mision', { n, van: this.hechas })
    if (this.hechas === 3) { this.extra++; this.avisa('extra') }
    if (this.hechas % MISIONES.length === 0) { const p = this.suma(PUNTOS.todas); this.avisa('todas', { n: p }); this.masBolas(2) }
  }
  get multi() { return this.bolas.length + this.pendientes > 1 }
  get enMuelle() { return this.bolas.find((b) => b.muelle) }
  get por() { return this.mult * (1 + (this.doble > 0) + (this.feria > 0)) }
  suma(n) { if (this.falta) return 0; n = Math.round(n * this.por); this.puntos += n; return n }

  nueva() { // otra bola al muelle
    this.bola++; this.mult = 1; this.combo = 0; this.red = false; this.empieza = true; this.cuenta = { amigos: this.juntos.length }
    this.salva = 0; this.doble = 0; this.dianas = [0, 0]
    this.feria = 0; this.falta = false; this.meneo = 0; this.objetivo = Math.floor(Math.random() * 4); this.ponMuelle(); this.avisa('bola', { n: this.bola })
  }
  ponMuelle(auto = false) { this.bolas.push({ x: 392, y: 690, vx: 0, vy: 0, giro: 0, muelle: true, auto, id: Math.random() }) }
  masBolas(n) { // tres a la vez como mucho, y la red de seguridad solo al empezar: si no, no se acabaría nunca
    const ya = this.multi; n = Math.min(n, 3 - this.bolas.length - this.pendientes)
    if (n < 1) return
    this.pendientes += n; this.lanza = Math.max(this.lanza, 0.5); if (!ya) this.salva = Math.max(this.salva, 8); this.avisa('multi', { n })
  }

  pala(i, si) {
    const v = this.video
    if (v && si) { if (!v.fin && v.t > 1) { v.don = Math.max(0, Math.min(4, v.don + (i ? 1 : -1))); this.avisa('mueve') } return } // en el minijuego, las palas mueven a Don Piña
    if (si && this.espera > 0.4 && this.t - this.cayo > 1.1) this.espera = 0.3 // con prisa no hace falta esperar al recuento
    if (this.palas[i].pulsada === si || (si && this.falta)) return
    this.palas[i].pulsada = this.palas[i + 2].pulsada = si // las de los dos pisos van a la vez
    if (si) for (const k of ['cifras', 'ole']) this[k] = i ? [this[k][3], ...this[k].slice(0, 3)] : [...this[k].slice(1), this[k][0]]
    this.avisa(si ? 'pala' : 'suelta', { i })
  }
  carga(si) { // mantener y soltar
    const b = this.enMuelle
    if (si) { this.cargando = !!b && !b.auto; return }
    if (this.cargando && b) this.dispara(b, this.tirador)
    this.cargando = false
  }
  dispara(b, f) { b.muelle = false; b.vy = -Math.sqrt((800 + 330 * f) ** 2 + 2 * G * ALTO); b.vx = 0; b.sale = true; if (this.empieza) { this.salva = 9; this.empieza = false } this.avisa('lanza', { f }); this.tirador = 0 }

  // Un empujón a la máquina, de -1 a 1. Salva bolas, pero a la cuarta seguida es falta: se apaga todo hasta que caiga la bola
  empuja(dx, dy) {
    if (this.fin || this.falta || this.video || this.t - (this.empujo ?? -9) < 0.3 || !this.bolas.some((b) => !b.muelle)) return
    this.empujo = this.t; this.meneo++; this.avisa('empuja', { x: dx, y: dy })
    for (const b of this.bolas) if (!quieta(b)) { b.vx += dx * 150; b.vy += dy * 150 - Math.abs(dx) * 40 }
    if (this.meneo > 3.2) { this.falta = true; this.salva = 0; this.doble = 0; this.feria = 0; this.pendientes = 0; this.palas.forEach((p) => { p.pulsada = false }); this.avisa('falta') } else if (this.meneo > 2.2) this.avisa('aviso')
  }

  avanza(dt) {
    if (this.fin) return
    this.resto += Math.min(dt, 0.05)
    while (this.resto >= PASO && !this.fin) { this.resto -= PASO; this.paso(PASO) }
  }
  paso(h) {
    this.t += h
    if (this.cargando) this.tirador = Math.min(1, this.tirador + h * 1.1)
    if (this.doble > 0) { this.doble -= h; if (this.doble <= 0) this.avisa('findoble') }
    if (this.salva > 0 && !this.enMuelle?.auto) this.salva -= h
    this.topes.forEach((t) => { if (t.luz > 0) t.luz -= h * 5 })
    for (const k of ['gomas', 'dianas']) if (k === 'gomas') this.gomas = this.gomas.map((g) => Math.max(0, g - h * 6))
    const mo = this.molino; mo.a += mo.w * h; mo.w *= 1 - 0.9 * h
    if (Math.abs(mo.w) > 2) { const v = Math.floor(mo.a / Math.PI); if (v !== mo.v) { mo.v = v; this.suma(PUNTOS.molino); this.avisa('molino') } }
    if (this.malo) { this.malo.t += h; this.malo.x = JEFE.x + Math.sin(this.malo.t * 1.3) * 26; if (this.malo.daño > 0) this.malo.daño -= h * 4 }
    if (this.feria > 0 && (this.feria -= h) <= 0) this.avisa('finferia')
    this.meneo = Math.max(0, this.meneo - h * 0.28); if (this.video) this.pasoVideo(this.video, h); this.pasoBarco(h)
    this.noria.a += this.noria.w * h; this.noria.w += ((this.bolas.some((b) => b.noria) ? 3.2 : 0.5) - this.noria.w) * Math.min(1, h * 5)
    for (const c of this.coches) { const x = CX + Math.sin(this.t * c.v * (this.feria > 0 ? 1.6 : 1) + c.f) * c.a; c.vx = (x - c.x) / h; c.x = x; if (c.luz > 0) c.luz -= h * 5 }
    for (const p of this.palas) {
      const meta = p.pulsada ? ARRIBA : REPOSO, v = p.pulsada ? -p.f : 11, antes = p.a
      p.a = p.pulsada ? Math.max(meta, p.a + v * h) : Math.min(meta, p.a + v * h)
      p.w = (p.a - antes) / h
    }
    if (this.pendientes && (this.lanza -= h) <= 0 && !this.enMuelle) { this.pendientes--; this.lanza = 0.9; this.ponMuelle(true) }
    for (const b of this.bolas) {
      if (b.muelle) { if (b.auto) { b.espera = (b.espera || 0) + h; if (b.espera > 0.35) this.dispara(b, rnd(0.75, 1)) } continue }
      if (b.hoyo != null) { this.enHoyo(b, h); continue }
      if (b.noria) { this.enNoria(b, h); continue }
      if (b.golpe != null) { this.enMartillo(b, h); continue }
      if (b.rail != null) { this.porRail(b, h); continue }
      this.mueve(b, h)
    }
    for (let i = 0; i < this.bolas.length; i++) for (let j = i + 1; j < this.bolas.length; j++) this.chocan(this.bolas[i], this.bolas[j])
    const caidas = this.bolas.filter((b) => b.y > H - 14)
    if (caidas.length) this.caen(caidas)
    if (this.espera > 0 && (this.espera -= h) <= 0) { if (this.extra) { this.extra--; this.bola--; this.nueva() } else if (this.bola >= BOLAS) { this.fin = true; this.avisa('fin') } else this.nueva() }
  }
  caen(l) {
    this.bolas = this.bolas.filter((b) => !l.includes(b))
    for (const b of l) {
      if (this.salva > 0) { this.pendientes++; this.lanza = Math.max(this.lanza, 0.25); this.avisa('salvada', { x: b.x }); if (!this.multi) this.salva = 0 } else this.avisa('cae', { x: b.x })
    }
    if (!this.bolas.length && !this.pendientes) {
      const amigos = this.juntos.length, torres = this.torres, por = this.mult, bonus = this.falta ? 0 : amigos * 300 * por + torres * 200; this.puntos += bonus; this.torres = 0; this.malo && (this.malo.daño = 0)
      this.salva = 0; this.doble = 0; this.feria = 0; this.espera = bonus ? 2.8 : 2; this.cayo = this.t; this.avisa('pierde', { bonus, amigos, torres, por, quedan: BOLAS - this.bola + this.extra })
    }
  }

  mueve(b, h) {
    b.vy += G * h; const f = 1 - 0.06 * h; b.vx *= f; b.vy *= f
    const v = Math.hypot(b.vx, b.vy); if (v > TOPE) { b.vx *= TOPE / v; b.vy *= TOPE / v }
    const ay = b.y; b.x += b.vx * h; b.y += b.vy * h; b.giro += (b.vx * h) / R
    // el muelle flojo: la bola vuelve a bajar por el carril
    if (b.x > 378 && b.y > 690 && b.vy > 0) { if (b.auto) { b.muelle = true; b.espera = 0 } else { b.muelle = true; this.avisa('flojo') } b.x = 392; b.y = 690; b.vx = b.vy = 0; return }
    // los dos techos
    if (b.y < ARCO.y + 4) { const dx = b.x - ARCO.x, dy = b.y - ARCO.y, d = Math.hypot(dx, dy); if (d > ARCO.r - R - 2 && dy < 4) this.rebota(b, -dx / d, -dy / d, d - (ARCO.r - R - 2), 0.12) }
    if (b.y > 20 && b.y < BOVEDA.y && b.x < 376) { const dx = b.x - BOVEDA.x, dy = b.y - BOVEDA.y, d = Math.hypot(dx, dy); if (d > BOVEDA.r - R - 2 && (Math.abs(dx) > BOVEDA.hueco || d < BOVEDA.r - 4)) { if (Math.abs(dx) > BOVEDA.hueco) this.rebota(b, -dx / d, -dy / d, d - (BOVEDA.r - R - 2), 0.12) } }
    for (const s of PAREDES) this.contra(b, s)
    this.contra(b, PUERTA); this.contra(b, TAPA)
    if (b.sale) this.contra(b, TOPE_A)
    this.reglas(b, ay)
    if (b.rail != null || b.hoyo != null || b.noria || b.golpe != null) return
    if (b.y < 0) for (const c of this.coches) if (this.redondo(b, c, 0.5, 340)) { b.vx += c.vx * 0.5; c.luz = 1; const n = this.suma(PUNTOS.coche); this.avisa('coche', { n, x: b.x, y: b.y, amigo: c.amigo }); this.apunta('coche') }
    for (let i = 0; i < 3; i++) { const t = this.topes[i]; if (this.redondo(b, t, 0.5, 430)) { t.luz = 1; this.golpeTope(i, b) } }
    const ba = this.barco; if (ba && !ba.hundido && ba.t > 0.6 && !(b.barco > this.t) && this.contra(b, { a: [ba.x - BARCO.largo, BARCO.y], b: [ba.x + BARCO.largo, BARCO.y], e: 0.55, g: 7 }, 60, 90)) { b.barco = this.t + 0.25; this.golpeBarco(b) }
    if (this.malo && this.malo.vidas > 0 && this.redondo(b, { x: this.malo.x, y: JEFE.y, r: JEFE.r }, 0.6, 260)) this.golpeMalo(b)
    if (!this.malo) LETRAS.forEach((l, i) => { if (this.letras[i] && this.contra(b, { a: [l.x - 10, l.y], b: [l.x + 10, l.y], e: 0.45, g: 3 }, 60)) this.tira(i) })
    GOMAS.forEach(([a, , c], i) => { if (this.contra(b, { a, b: c, e: 0.5, g: 3 }, 90, 330)) { this.gomas[i] = 1; this.suma(PUNTOS.goma); this.avisa('goma', { i, x: b.x, y: b.y }) } })
    DIANAS.forEach((d, i) => { const l = i ? -1 : 1; if (Math.abs(b.x - d.x) < 20 && (b.x - d.x) * l < R + 4 && Math.abs(b.y - d.y) < 20 && !(b.diana > this.t)) { b.diana = this.t + 0.4; this.diana(i) } })
    for (const p of this.palas) this.conPala(b, p)
    // por si se queda quieta en algún rincón
    if (Math.hypot(b.x - (b.qx ?? 0), b.y - (b.qy ?? 0)) > 5) { b.qx = b.x; b.qy = b.y; b.qt = this.t } else if (this.t - b.qt > (this.palas.some((p) => p.pulsada && Math.abs(b.y - p.y) < 50) ? 12 : 2.5)) { b.vx += rnd(-160, 160); b.vy -= 260; b.qt = this.t; this.avisa('empujon') }
  }
  rebota(b, nx, ny, hondo, e, wx = 0, wy = 0) { // devuelve con cuánta fuerza ha pegado
    b.x += nx * hondo; b.y += ny * hondo
    const rx = b.vx - wx, ry = b.vy - wy, vn = rx * nx + ry * ny
    if (vn >= 0) return 0
    const j = -(1 + (vn > -45 ? 0 : e)) * vn, tx = -ny, ty = nx, vt = rx * tx + ry * ty, roce = Math.sign(vt) * Math.min(Math.abs(vt) * 0.3, 0.04 * j)
    b.vx += nx * j - tx * roce; b.vy += ny * j - ty * roce
    return -vn
  }
  contra(b, s, minimo = 0, patada = 0) { // contra un tramo recto; true si ha pegado con ganas
    const [ax, ay] = s.a, [bx, by] = s.b, ux = bx - ax, uy = by - ay, m = R + s.g
    if (b.x < Math.min(ax, bx) - m || b.x > Math.max(ax, bx) + m || b.y < Math.min(ay, by) - m || b.y > Math.max(ay, by) + m) return false
    const t = Math.max(0, Math.min(1, ((b.x - ax) * ux + (b.y - ay) * uy) / (ux * ux + uy * uy))), dx = b.x - ax - ux * t, dy = b.y - ay - uy * t, d = Math.hypot(dx, dy) || 0.001
    if (d >= m) return false
    if (s.sola && !(dx * s.sola[0] + dy * s.sola[1] > 0 && b.vx * s.sola[0] + b.vy * s.sola[1] < 0)) return false
    const f = this.rebota(b, dx / d, dy / d, m - d, s.e)
    if (f > 260) this.avisa('pared', { f, x: b.x, y: b.y })
    if (f > minimo && patada) { b.vx += (dx / d) * patada; b.vy += (dy / d) * patada }
    return f > minimo && f > 0
  }
  redondo(b, c, e, patada) {
    const dx = b.x - c.x, dy = b.y - c.y, d = Math.hypot(dx, dy) || 0.001, m = c.r + R
    if (d >= m) return false
    const f = this.rebota(b, dx / d, dy / d, m - d, e), v = b.vx * dx / d + b.vy * dy / d
    if (v < patada) { b.vx += (dx / d) * (patada - v); b.vy += (dy / d) * (patada - v) }
    return f >= 0
  }
  conPala(b, p) {
    const c = Math.cos(p.a) * p.lado, s = Math.sin(p.a), dx = b.x - p.x, dy = b.y - p.y, t = Math.max(0, Math.min(1, (dx * c + dy * s) / p.l)), px = p.x + c * p.l * t, py = p.y + s * p.l * t
    const nx = b.x - px, ny = b.y - py, d = Math.hypot(nx, ny) || 0.001, m = R + 9 - 3 * t
    if (d >= m) return
    const w = p.w * p.lado, f = this.rebota(b, nx / d, ny / d, m - d, 0.22, -w * (py - p.y), w * (px - p.x))
    if (f > 200) this.avisa('palazo', { f, x: b.x, y: b.y })
  }
  chocan(a, b) {
    if (quieta(a) || quieta(b)) return
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 0.001
    if (d >= 2 * R) return
    const nx = dx / d, ny = dy / d, k = (2 * R - d) / 2; a.x -= nx * k; a.y -= ny * k; b.x += nx * k; b.y += ny * k
    const v = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny
    if (v < 0) { const j = v * 0.95; a.vx += nx * j; a.vy += ny * j; b.vx -= nx * j; b.vy -= ny * j; if (v < -120) this.avisa('pared', { f: -v, x: a.x, y: a.y }) }
  }

  reglas(b, ay) { // lo que se cruza sin chocar
    const sube = b.vy < 0, boca = (c) => (ay > c.y + 18) !== (b.y > c.y + 18) && sube && Math.abs(b.x - c.x) < 23, cruza = (y) => (ay > y) !== (b.y > y)
    if (b.y < 0) return this.reglasFeria(b, ay, boca, cruza)
    if (boca(TORRE)) { b.via = 'torre'; b.rail = 2; b.u = Math.hypot(b.vx, b.vy) * 0.95; return }
    if (boca(TRAGA)) { b.hoyo = this.premio || this.multi ? 0.5 : 2.3; b.x = TRAGA.x; b.y = TRAGA.y - 26; b.vx = b.vy = 0; b.gira = b.hoyo > 1; if (b.gira) this.empiezaTraga(); else { const n = this.suma(this.multi ? PUNTOS.gordo * 1.5 : PUNTOS.orbita); this.avisa('gordo', { n, x: TRAGA.x, y: 300 }) } return }
    if (cruza(96)) CARRILES.forEach((c, i) => {
      if (Math.abs(b.x - c.x) > 13) return
      if (!this.cifras[i]) { this.cifras[i] = true; const n = this.suma(PUNTOS.carril); this.avisa('carril', { i, n, x: c.x, y: c.y }) }
      if (this.cifras.every(Boolean)) { this.cifras = [false, false, false, false]; this.sube('2027') }
    })
    if (cruza(222) && sube && b.x < 46 && b.vy < -140) { b.via = 'petardo'; b.rail = 1; b.u = 760; b.orbita = null; const n = this.suma(PUNTOS.petardo); this.avisa('petardo', { n, x: 60, y: 230 }); return }
    if (b.x < 370) b.sale = false
    if (cruza(MOLINO.y)) {
      if (b.x < 46) { this.molino.w = Math.max(-46, Math.min(46, -b.vy / 16));  }
      if (b.x > 346 && b.x < 378 && sube) b.orbita = [1, this.t]
      if (b.orbita && !sube && (b.x < 46 || (b.x > 346 && b.x < 378))) { const otro = b.x < 46 ? 0 : 1; if (b.orbita[0] !== otro && this.t - b.orbita[1] < 3) { const n = this.suma(PUNTOS.orbita * this.encadena()); this.avisa('orbita', { n, x: b.x, y: 260 }) } b.orbita = null }
    }
  }
  sube(que) { const n = this.suma(PUNTOS.cifras); this.mult = Math.min(3, this.mult + 1); this.avisa('mult', { n, m: this.mult, que }) }
  reglasFeria(b, ay, boca, cruza) {
    if (boca(MARTILLO)) { b.golpe = 0; b.u = Math.min(1150, Math.hypot(b.vx, b.vy)); b.tope = 0; b.x = MARTILLO.x; return }
    if (boca(CASETA)) {
      b.hoyo = 0.8; b.donde = CASETA; b.x = CASETA.x; b.y = CASETA.y - 10; b.vx = b.vy = 0
      const n = this.suma(this.multi ? PUNTOS.gordo : PUNTOS.caseta)
      if (this.multi) return this.avisa('gordo', { n, x: CASETA.x, y: CASETA.y - 20 })
      if (this.enCaseta < 2) { this.enCaseta++; this.avisa('caseta', { n, van: this.enCaseta, x: CASETA.x, y: CASETA.y - 20 }); return }
      this.enCaseta = 0; this.avisa('rebujito', { n, x: CASETA.x, y: CASETA.y - 20 }); this.masBolas(2); return
    }
    const fondo = NORIA.y + NORIA.r + 4
    if (ay > fondo && b.y <= fondo && b.vy < 0 && Math.abs(b.x - NORIA.x) < 14 && !this.bolas.some((o) => o.noria)) { b.noria = { a: 0, fin: Math.PI * 2 * (this.multi ? 0.5 : 1) + Math.PI / 2, s: b.vx < 0 ? -1 : 1 }; const n = this.suma(PUNTOS.noria * this.encadena()); this.avisa('noria', { n, x: NORIA.x, y: NORIA.y }); this.apunta('noria'); return }
    if (cruza(OLE[0].y)) OLE.forEach((c, i) => {
      if (Math.abs(b.x - c.x) > 13) return
      const diana = b.sale && i === this.objetivo && !this.multi; b.sale = false
      if (diana) { const n = this.suma(PUNTOS.punteria); this.avisa('punteria', { n, x: c.x, y: c.y }) }
      if (!this.ole[i]) { this.ole[i] = true; const n = this.suma(PUNTOS.carril); this.avisa('carril', { i, n, x: c.x, y: c.y }) }
      if (this.ole.every(Boolean)) { this.ole = [false, false, false, false]; this.sube('¡OLÉ!') }
    })
    if (b.y > 140 - ALTO && b.x < 370) b.sale = false
    FAROLES.forEach((f, i) => {
      if (this.feria > 0 || this.faroles[i] || Math.hypot(b.x - f.x, b.y - f.y) > 19) return
      this.faroles[i] = true; const n = this.suma(PUNTOS.farol); this.avisa('farol', { i, n, x: f.x, y: f.y })
      if (!this.faroles.every(Boolean)) return
      this.faroles = FAROLES.map(() => false); const p = this.suma(PUNTOS.feria); this.feria = 25; this.avisa('feria', { n: p }); this.apunta('feria')
    })
  }
  enNoria(b, h) { // da la vuelta en su cabina y baja por un lado
    const q = b.noria; q.a += this.noria.w * h; b.x = NORIA.x + Math.sin(q.a) * NORIA.r * q.s; b.y = NORIA.y + Math.cos(q.a) * NORIA.r
    if (q.a >= q.fin) { b.noria = null; b.vx = q.s * 40; b.vy = 40 }
  }
  enMartillo(b, h) { // cuanto más fuerte entra, más arriba llega; de vuelta cae por donde vino
    b.u -= (b.u > 0 ? 1500 : 700) * h; b.golpe += b.u * h; b.y = MARTILLO.y - 4 - b.golpe
    if (b.u > 0) { b.tope = b.golpe / MARTILLO.largo; this.marca = Math.max(this.marca, b.tope) }
    if (b.golpe >= MARTILLO.largo) { b.golpe = MARTILLO.largo; b.u = -40; const n = this.suma(PUNTOS.campana); this.avisa('campana', { n, x: MARTILLO.x, y: MARTILLO.y - 150 }); this.apunta('campana'); b.son = true } else if (b.u <= 0 && !b.son) { b.son = true; const k = Math.ceil(b.tope * 5), n = this.suma(PUNTOS.martillo * k); this.avisa('martillo', { n, k, x: MARTILLO.x, y: b.y }) }
    if (b.golpe <= 0 && b.u < 0) { b.golpe = null; b.son = false; b.x = MARTILLO.x; b.y = MARTILLO.y + 22; b.vx = -rnd(20, 60); b.vy = 120; this.marca = 0 }
  }
  encadena() { this.combo = this.t - (this.ult ?? -99) < 9 ? Math.min(5, this.combo + 1) : 1; this.ult = this.t; this.maxCombo = Math.max(this.maxCombo, this.combo); if (this.combo > 1) this.avisa('combo', { k: this.combo }); return this.combo }
  porRail(b, h) {
    const k = b.via, l = largo(k), [, y0] = enRail(k, b.rail), [, y1] = enRail(k, b.rail + 2)
    if (k === 'petardo') b.u = b.rail > l - 60 ? 260 : 760
    else { b.u += (G * (y1 - y0) / 2 - (b.rail < 110 ? 260 : 0)) * h; if (b.u > 460 && b.rail > 220) b.u = 460 }
    b.rail += b.u * h; [b.x, b.y] = enRail(k, b.rail)
    if (k === 'torre' && b.rail > 214 && !b.subio) {
      b.subio = true; this.torres++; const c = this.encadena()
      if (this.multi) { const n = this.suma(PUNTOS.gordo); this.avisa('gordo', { n, x: 91, y: 190, torre: true }) } else { const n = this.suma(PUNTOS.torre * c); this.avisa('torre', { n, k: c, x: 91, y: 190 }) }
      this.apunta('torre')
    }
    if (b.rail < 1) { b.rail = null; b.vy = 90; b.vx = 20; b.y = TORRE.y + 21; b.subio = false } else if (b.rail >= l) { b.rail = null; b.via = null; b.subio = false; b.vx = 0; b.vy = 180 }
  }
  empiezaTraga() {
    const l = ['mil', 'diezmil', 'multi', 'doble', 'salva', 'video', ...(this.juntos.length < AMIGOS ? ['amigo'] : ['diezmil'])]
    this.premio = l[Math.floor(Math.random() * l.length)]; this.avisa('tragaperras', { k: this.premio }); this.apunta('tragaperras')
  }
  enHoyo(b, h) {
    if (this.video) return // espera dentro a que acabe el minijuego
    b.hoyo -= h
    if (b.gira && b.hoyo < 0.5) { b.gira = false; this.da(this.premio); this.premio = null }
    if (b.hoyo > 0) return
    b.hoyo = null
    if (b.donde) { b.donde = null; b.x = CASETA.x; b.y = CASETA.y + 22; b.vx = rnd(20, 60); b.vy = 120; return }
    b.x = TRAGA.x; b.y = TRAGA.y + 21; b.vx = -rnd(228, 262); b.vy = 200; this.avisa('escupe', { x: b.x, y: b.y })
  }
  da(k) {
    const en = { x: TRAGA.x, y: 280 }
    if (k === 'mil') return this.avisa('premio', { k, n: this.suma(5000), ...en })
    if (k === 'diezmil') return this.avisa('premio', { k, n: this.suma(10000), ...en })
    if (k === 'doble') this.doble = 20
    if (k === 'salva') this.salva = Math.max(this.salva, 15)
    this.avisa('premio', { k, ...en })
    if (k === 'multi') this.masBolas(1)
    if (k === 'video') { this.video = { t: 0, dura: VIDEO.dura, don: 2, va: 2, malo: 64, caen: [], sig: 0.1, n: 0, cogidos: 0, perdidos: 0, total: 0, susto: 0, fin: 0 }; this.avisa('video') }
    if (k === 'amigo') this.junta(this.topes.reduce((a, t, i) => (t.amigo != null && (a < 0 || t.golpes > this.topes[a].golpes) ? i : a), -1))
  }
  // ??? va de lado a lado soltando regalos y carbón por cinco calles, y abajo Don Piña los coge. v.caen: [{ c: calle, y: de 0 a 1, k: 1 regalo o 0 carbón }]
  pasoVideo(v, h) {
    v.t += h; v.va += (v.don - v.va) * Math.min(1, h * 20); v.susto = Math.max(0, v.susto - h); if (v.t < VIDEO.intro) return
    if (v.fin) { v.fin += h; if (v.fin > VIDEO.fin) { this.video = null; this.ult = -99 } return }
    const u = (v.t - VIDEO.intro) / v.dura; v.malo = 64 + Math.sin(v.t * (1.5 + u)) * 36
    if (u < 1 && (v.sig -= h) <= 0) { v.sig = rnd(0.72, 0.95) - u * 0.24; v.caen.push({ c: Math.max(0, Math.min(4, Math.round((v.malo - 30) / 17))), y: 0, k: v.n < 2 || Math.random() < 0.7 ? 1 : 0, id: v.n++ }) }
    for (const o of v.caen) {
      o.y += h / (VIDEO.cae - u * 0.35); if (o.y < 1) continue
      o.fuera = true; const coge = Math.round(v.va) === o.c
      if (o.k && coge) { const n = this.suma(PUNTOS.regalo); v.cogidos++; v.total += n; this.avisa('coge', { k: v.cogidos, n }) } else if (o.k) v.perdidos++; else if (coge) { v.susto = 0.7; v.quema = true; this.avisa('carbon') }
    }
    v.caen = v.caen.filter((o) => !o.fuera)
    if (u >= 1 && !v.caen.length) { const pleno = !v.perdidos && !v.quema; if (pleno) v.total += this.suma(PUNTOS.pleno); v.fin = h; this.avisa('videofin', { pleno, n: v.total, cogidos: v.cogidos }) }
  }
  pasoBarco(h) { // solo sale con la bola en Triana y sin «???» delante
    const ba = this.barco
    if (ba) { ba.t += h; if (ba.hundido) { ba.hundido += h; if (ba.hundido > 2.2) this.barco = null; return } ba.x += ba.s * BARCO.v * h; if (ba.toque > 0) ba.toque -= h * 3; if ((ba.s > 0 ? ba.x > BARCO.a : ba.x < BARCO.de)) { this.barco = null; this.avisa('barcova') } return }
    if (this.malo || this.video || !this.bolas.some((b) => b.y > 20 && b.x < 376 && !b.muelle)) return
    this.sigBarco -= h * (this.mision.k === 'barcofin' ? 5 : 1)
    if (this.sigBarco <= 0) { const s = Math.random() < 0.5 ? 1 : -1; this.sigBarco = rnd(38, 55); this.barco = { s, x: s > 0 ? BARCO.de : BARCO.a, t: 0, vidas: BARCO.golpes, toque: 0, hundido: 0 }; this.avisa('barco', { x: this.barco.x, y: BARCO.y }) }
  }
  golpeBarco(b) {
    const ba = this.barco; ba.vidas--; ba.toque = 1
    if (ba.vidas > 0) return this.avisa('barcotoca', { n: this.suma(PUNTOS.barco), quedan: ba.vidas, x: b.x, y: BARCO.y })
    ba.hundido = 0.001; this.avisa('barcofin', { n: this.suma(PUNTOS.hundido), x: ba.x, y: BARCO.y }); this.apunta('barcofin')
  }
  golpeTope(i, b) {
    const t = this.topes[i], n = this.suma(PUNTOS.tope)
    if (t.amigo != null) t.golpes++
    this.avisa('tope', { i, n, x: b.x, y: b.y, amigo: t.amigo }); this.apunta('tope')
    if (t.golpes >= GOLPES) this.junta(i)
  }
  junta(i) { // un amigo más para la foto; en su sitio sale el siguiente
    if (i < 0) return
    const t = this.topes[i], quien = t.amigo
    if (quien == null) return
    this.juntos.push(quien); t.golpes = 0; t.amigo = this.sig < AMIGOS ? this.cola[this.sig++] : null
    const n = this.suma(PUNTOS.amigo); this.avisa('amigo', { quien, n, van: this.juntos.length, x: t.x, y: t.y })
    if (this.juntos.length < AMIGOS) return
    this.fotos++; const p = this.suma(PUNTOS.foto); this.avisa('foto', { n: p }); this.masBolas(2)
    this.juntos = []; this.sig = 3; this.topes.forEach((x, j) => { x.amigo = this.cola[j]; x.golpes = 0 })
  }
  tira(i) {
    this.letras[i] = false; const n = this.suma(PUNTOS.letra); this.avisa('letra', { i, n, x: LETRAS[i].x, y: LETRAS[i].y })
    if (this.letras.some(Boolean)) return
    const p = this.suma(PUNTOS.piñas); this.malo = { vidas: JEFE.vidas, t: 0, x: JEFE.x, daño: 0 }; this.avisa('malo', { n: p })
  }
  golpeMalo(b) {
    const m = this.malo
    if (m.daño > 0) return
    m.vidas--; m.daño = 1
    if (m.vidas > 0) return this.avisa('daño', { n: this.suma(PUNTOS.malo), quedan: m.vidas, x: b.x, y: b.y })
    this.avisa('vencido', { n: this.suma(PUNTOS.malote), x: m.x, y: JEFE.y }); this.malo = null; this.letras = LETRAS.map(() => true); this.apunta('vencido')
    for (const o of this.bolas) if (!quieta(o) && Math.abs(o.y - 345) < 14 && o.x > 130 && o.x < 262) o.y = 362 // que ninguna quede pillada al levantarse las letras
    this.masBolas(1)
  }
  diana(i) {
    this.suma(PUNTOS.diana); this.dianas[i] = 1; this.avisa('diana', { i, x: DIANAS[i].x, y: DIANAS[i].y })
    if (this.dianas.every(Boolean)) { this.dianas = [0, 0]; if (this.red || this.multi) return; this.red = true; this.salva = Math.max(this.salva, 12); this.avisa('salvabolas') }
  }
}
