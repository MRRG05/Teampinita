// Piñaball: la mesa, la bola y las reglas. Sin pantalla ni sonido: avisa de lo que pasa con mesa.avisa(qué, datos).
// La misma mesa la juegan la pantalla (screens/Pinball.jsx) y el probador de premios (scripts/pinball.mjs).
export const W = 420, H = 760, R = 8.5, CX = 196
const G = 620, PASO = 1 / 1000, TOPE = 1450
const rad = (g) => (g * Math.PI) / 180, esp = (x) => 2 * CX - x // esp: el mismo sitio al otro lado
const rnd = (a, b) => a + Math.random() * (b - a)

export const ARCO = { x: 210, y: 205, r: 196 }
export const PIVOTE = 655, LARGO = 62, REPOSO = rad(28), ARRIBA = rad(-30)
export const TOPES = [[158, 186], [250, 186], [204, 248]].map(([x, y]) => ({ x, y, r: 24 })) // los tres con caras
export const CARRILES = [154, 182, 210, 238].map((x) => ({ x, y: 96 })), CIFRAS = ['2', '0', '2', '7']
export const LETRAS = ['P', 'I', 'Ñ', 'A', 'S'].map((l, i) => ({ l, x: 152 + i * 22, y: 345 }))
export const JEFE = { x: CX, y: 306, r: 26, vidas: 4 }
export const TORRE = { x: 91, y: 318 }, TRAGA = { x: esp(91), y: 318 }
export const DIANAS = [{ x: 40, y: 432 }, { x: esp(40), y: 432 }]
export const GOMAS = [[[72, 534], [72, 588], [103, 612]], [[esp(72), 534], [esp(72), 588], [esp(103), 612]]]
export const MOLINO = { x: 30, y: 275 }
export const BOLAS = 3, AMIGOS = 14, GOLPES = 6

// Paredes fijas: [x1, y1, x2, y2, rebote, grosor]
export const PAREDES = []
const par = (pts, e = 0.35, g = 2, doble = false) => {
  for (let i = 1; i < pts.length; i++) { PAREDES.push({ a: pts[i - 1], b: pts[i], e, g }); if (doble) PAREDES.push({ a: [esp(pts[i - 1][0]), pts[i - 1][1]], b: [esp(pts[i][0]), pts[i][1]], e, g }) }
}
par([[14, 205], [14, 372], [38, 408], [38, 456], [14, 496], [14, H + 20]], 0.35, 2)
par([[378, 215], [378, 372], [354, 408], [354, 456], [378, 496], [378, H + 20]], 0.35, 2)
par([[406, 205], [406, H]], 0.2, 2) // el carril del muelle
par([[46, 205], [46, 330], [68, 330], [68, 326]], 0.35, 3, true) // guías de los dos carriles largos
par([[42, 548], [42, 612], [111, 646]], 0.25, 2.5, true) // pasillos hacia las palas
par([[46, 205], [114, 232], [114, 326]], 0.4, 3, true) // la Giralda y la tragaperras, con el tejado en cuesta para que nada se quede encima
for (const x of [140, 168, 196, 224, 252]) par([[x, 82], [x, 110]], 0.4, 3)
for (const [a, b, c] of GOMAS) { par([[b[0], b[1]], c], 0.3, 3); par([a, b], 0.3, 3) }
const TOPE_A = { a: [138, 8], b: [138, 62], e: 0.25, g: 2 } // solo para la bola que acaba de salir: la deja caer en los carriles
const PUERTA = { a: [378, 213], b: [394, 137], e: 0.3, g: 2, sola: true } // deja salir del carril, pero no volver a entrar

// Por dónde baja la bola después de subir la Giralda
const RUTA = (() => {
  const p = [[91, 336], [91, 240], [90, 178], [83, 140], [71, 124], [60, 138], [57, 190], [57, 300], [57, 420], [57, 532]], out = []
  const q = (i) => p[Math.max(0, Math.min(p.length - 1, i))]
  for (let i = 0; i < p.length - 1; i++) for (let k = 0; k < 14; k++) {
    const t = k / 14, [a, b, c, d] = [q(i - 1), q(i), q(i + 1), q(i + 2)]
    out.push([0, 1].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3)))
  }
  out.push(p[p.length - 1])
  let s = 0
  return out.map((v, i) => { if (i) s += Math.hypot(v[0] - out[i - 1][0], v[1] - out[i - 1][1]); return [v[0], v[1], s] })
})()
export const RAIL = RUTA, RAIL_L = RUTA[RUTA.length - 1][2]
export function enRail(s) {
  let i = 1
  while (i < RUTA.length - 1 && RUTA[i][2] < s) i++
  const a = RUTA[i - 1], b = RUTA[i], t = Math.max(0, Math.min(1, (s - a[2]) / (b[2] - a[2])))
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
}

export const PUNTOS = { tope: 100, goma: 20, molino: 60, carril: 500, cifras: 3000, punteria: 5000, letra: 500, piñas: 3000, malo: 3000, malote: 20000, torre: 2000, orbita: 1000, diana: 300, amigo: 4000, foto: 40000, gordo: 10000 }
export const PREMIOS = ['mil', 'diezmil', 'multi', 'doble', 'salva', 'amigo']

export class Mesa {
  constructor(avisa = () => {}, orden = null) {
    this.avisa = avisa
    this.t = 0; this.resto = 0; this.puntos = 0; this.bola = 0; this.fin = false
    this.palas = [{ x: 118, y: PIVOTE, lado: 1 }, { x: esp(118), y: PIVOTE, lado: -1 }].map((p) => ({ ...p, a: REPOSO, w: 0, pulsada: false }))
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
    this.nueva()
  }
  get multi() { return this.bolas.length + this.pendientes > 1 }
  get enMuelle() { return this.bolas.find((b) => b.muelle) }
  suma(n) { this.puntos += Math.round(n * this.mult * (this.doble > 0 ? 2 : 1)); return Math.round(n * this.mult * (this.doble > 0 ? 2 : 1)) }

  nueva() { // otra bola al muelle
    this.bola++; this.mult = 1; this.combo = 0; this.red = false; this.empieza = true; this.cuenta = { amigos: this.juntos.length }
    this.salva = 0; this.doble = 0; this.dianas = [0, 0]
    this.objetivo = Math.floor(Math.random() * 4); this.ponMuelle(); this.avisa('bola', { n: this.bola })
  }
  ponMuelle(auto = false) { this.bolas.push({ x: 392, y: 690, vx: 0, vy: 0, giro: 0, muelle: true, auto, id: Math.random() }) }
  masBolas(n) { // tres a la vez como mucho, y la red de seguridad solo al empezar: si no, no se acabaría nunca
    const ya = this.multi; n = Math.min(n, 3 - this.bolas.length - this.pendientes)
    if (n < 1) return
    this.pendientes += n; this.lanza = Math.max(this.lanza, 0.5); if (!ya) this.salva = Math.max(this.salva, 8); this.avisa('multi', { n })
  }

  pala(i, si) {
    if (this.palas[i].pulsada === si) return
    this.palas[i].pulsada = si
    if (si) { this.cifras = i ? [this.cifras[3], ...this.cifras.slice(0, 3)] : [...this.cifras.slice(1), this.cifras[0]] }
    this.avisa(si ? 'pala' : 'suelta', { i })
  }
  carga(si) { // mantener y soltar
    const b = this.enMuelle
    if (si) { this.cargando = !!b && !b.auto; return }
    if (this.cargando && b) this.dispara(b, this.tirador)
    this.cargando = false
  }
  dispara(b, f) { b.muelle = false; b.vy = -(800 + 330 * f); b.vx = 0; b.sale = true; if (this.empieza) { this.salva = 9; this.empieza = false } this.avisa('lanza', { f }); this.tirador = 0 }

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
    for (const p of this.palas) {
      const meta = p.pulsada ? ARRIBA : REPOSO, v = p.pulsada ? -15.5 : 11, antes = p.a
      p.a = p.pulsada ? Math.max(meta, p.a + v * h) : Math.min(meta, p.a + v * h)
      p.w = (p.a - antes) / h
    }
    if (this.pendientes && (this.lanza -= h) <= 0 && !this.enMuelle) { this.pendientes--; this.lanza = 0.9; this.ponMuelle(true) }
    for (const b of this.bolas) {
      if (b.muelle) { if (b.auto) { b.espera = (b.espera || 0) + h; if (b.espera > 0.35) this.dispara(b, rnd(0.75, 1)) } continue }
      if (b.hoyo != null) { this.enHoyo(b, h); continue }
      if (b.rail != null) { this.porRail(b, h); continue }
      this.mueve(b, h)
    }
    for (let i = 0; i < this.bolas.length; i++) for (let j = i + 1; j < this.bolas.length; j++) this.chocan(this.bolas[i], this.bolas[j])
    const caidas = this.bolas.filter((b) => b.y > H - 14)
    if (caidas.length) this.caen(caidas)
    if (this.espera > 0 && (this.espera -= h) <= 0) { if (this.bola >= BOLAS) { this.fin = true; this.avisa('fin') } else this.nueva() }
  }
  caen(l) {
    this.bolas = this.bolas.filter((b) => !l.includes(b))
    for (const b of l) {
      if (this.salva > 0) { this.pendientes++; this.lanza = Math.max(this.lanza, 0.25); this.avisa('salvada', { x: b.x }); if (!this.multi) this.salva = 0 } else this.avisa('cae', { x: b.x })
    }
    if (!this.bolas.length && !this.pendientes) {
      const bonus = this.juntos.length * 300 * this.mult + this.torres * 200; this.puntos += bonus; this.torres = 0; this.malo && (this.malo.daño = 0)
      this.salva = 0; this.doble = 0; this.espera = 1.9; this.avisa('pierde', { bonus, quedan: BOLAS - this.bola })
    }
  }

  mueve(b, h) {
    b.vy += G * h; const f = 1 - 0.06 * h; b.vx *= f; b.vy *= f
    const v = Math.hypot(b.vx, b.vy); if (v > TOPE) { b.vx *= TOPE / v; b.vy *= TOPE / v }
    const ay = b.y; b.x += b.vx * h; b.y += b.vy * h; b.giro += (b.vx * h) / R
    // el muelle flojo: la bola vuelve a bajar por el carril
    if (b.x > 378 && b.y > 690 && b.vy > 0) { if (b.auto) { b.muelle = true; b.espera = 0 } else { b.muelle = true; this.avisa('flojo') } b.x = 392; b.y = 690; b.vx = b.vy = 0; return }
    // arco de arriba
    if (b.y < ARCO.y + 4) { const dx = b.x - ARCO.x, dy = b.y - ARCO.y, d = Math.hypot(dx, dy); if (d > ARCO.r - R - 2 && dy < 4) this.rebota(b, -dx / d, -dy / d, d - (ARCO.r - R - 2), 0.12) }
    for (const s of PAREDES) this.contra(b, s)
    this.contra(b, PUERTA)
    if (b.sale) this.contra(b, TOPE_A)
    this.reglas(b, ay)
    if (b.rail != null || b.hoyo != null) return
    for (let i = 0; i < 3; i++) { const t = this.topes[i]; if (this.redondo(b, t, 0.5, 430)) { t.luz = 1; this.golpeTope(i, b) } }
    if (this.malo && this.malo.vidas > 0 && this.redondo(b, { x: this.malo.x, y: JEFE.y, r: JEFE.r }, 0.6, 260)) this.golpeMalo(b)
    if (!this.malo) LETRAS.forEach((l, i) => { if (this.letras[i] && this.contra(b, { a: [l.x - 10, l.y], b: [l.x + 10, l.y], e: 0.45, g: 3 }, 60)) this.tira(i) })
    GOMAS.forEach(([a, , c], i) => { if (this.contra(b, { a, b: c, e: 0.5, g: 3 }, 90, 330)) { this.gomas[i] = 1; this.suma(PUNTOS.goma); this.avisa('goma', { i, x: b.x, y: b.y }) } })
    DIANAS.forEach((d, i) => { const l = i ? -1 : 1; if (Math.abs(b.x - d.x) < 20 && (b.x - d.x) * l < R + 4 && Math.abs(b.y - d.y) < 20 && !(b.diana > this.t)) { b.diana = this.t + 0.4; this.diana(i) } })
    for (const p of this.palas) this.conPala(b, p)
    // por si se queda quieta en algún rincón
    if (Math.hypot(b.x - (b.qx ?? 0), b.y - (b.qy ?? 0)) > 5) { b.qx = b.x; b.qy = b.y; b.qt = this.t } else if (this.t - b.qt > (this.palas.some((p) => p.pulsada) && b.y > 600 ? 12 : 2.5)) { b.vx += rnd(-160, 160); b.vy -= 260; b.qt = this.t; this.avisa('empujon') }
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
    if (s.sola && !(dx * -0.98 + dy * -0.2 > 0 && b.vx > 0)) return false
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
    const c = Math.cos(p.a) * p.lado, s = Math.sin(p.a), dx = b.x - p.x, dy = b.y - p.y, t = Math.max(0, Math.min(1, (dx * c + dy * s) / LARGO)), px = p.x + c * LARGO * t, py = p.y + s * LARGO * t
    const nx = b.x - px, ny = b.y - py, d = Math.hypot(nx, ny) || 0.001, m = R + 9 - 3 * t
    if (d >= m) return
    const w = p.w * p.lado, f = this.rebota(b, nx / d, ny / d, m - d, 0.22, -w * (py - p.y), w * (px - p.x))
    if (f > 200) this.avisa('palazo', { f, x: b.x, y: b.y })
  }
  chocan(a, b) {
    if (a.muelle || b.muelle || a.hoyo != null || b.hoyo != null || a.rail != null || b.rail != null) return
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 0.001
    if (d >= 2 * R) return
    const nx = dx / d, ny = dy / d, k = (2 * R - d) / 2; a.x -= nx * k; a.y -= ny * k; b.x += nx * k; b.y += ny * k
    const v = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny
    if (v < 0) { const j = v * 0.95; a.vx += nx * j; a.vy += ny * j; b.vx -= nx * j; b.vy -= ny * j; if (v < -120) this.avisa('pared', { f: -v, x: a.x, y: a.y }) }
  }

  reglas(b, ay) { // lo que se cruza sin chocar
    const sube = b.vy < 0, boca = (c) => (ay > c.y + 18) !== (b.y > c.y + 18) && sube && Math.abs(b.x - c.x) < 23, cruza = (y) => (ay > y) !== (b.y > y)
    if (boca(TORRE)) { b.rail = 2; b.u = Math.hypot(b.vx, b.vy) * 0.95; return }
    if (boca(TRAGA)) { b.hoyo = this.premio || this.multi ? 0.5 : 2.3; b.x = TRAGA.x; b.y = TRAGA.y - 26; b.vx = b.vy = 0; b.gira = b.hoyo > 1; if (b.gira) this.empiezaTraga(); else { const n = this.suma(this.multi ? PUNTOS.gordo * 1.5 : PUNTOS.orbita); this.avisa('gordo', { n, x: TRAGA.x, y: 300 }) } return }
    if (cruza(96)) CARRILES.forEach((c, i) => {
      if (Math.abs(b.x - c.x) > 13) return
      const diana = b.sale && i === this.objetivo && !this.multi; b.sale = false
      if (diana) { const n = this.suma(PUNTOS.punteria); this.avisa('punteria', { n, x: c.x, y: c.y }) }
      if (!this.cifras[i]) { this.cifras[i] = true; const n = this.suma(PUNTOS.carril); this.avisa('carril', { i, n, x: c.x, y: c.y }) }
      if (this.cifras.every(Boolean)) { this.cifras = [false, false, false, false]; const n = this.suma(PUNTOS.cifras); this.mult = Math.min(3, this.mult + 1); this.avisa('mult', { n, m: this.mult }) }
    })
    if (b.y > 330 && b.x < 378) b.sale = false
    if (cruza(MOLINO.y)) {
      if (b.x < 46) { this.molino.w = Math.max(-46, Math.min(46, -b.vy / 16)); if (sube) b.orbita = [0, this.t] }
      if (b.x > 346 && b.x < 378 && sube) b.orbita = [1, this.t]
      if (b.orbita && !sube && (b.x < 46 || (b.x > 346 && b.x < 378))) { const otro = b.x < 46 ? 0 : 1; if (b.orbita[0] !== otro && this.t - b.orbita[1] < 3) { const n = this.suma(PUNTOS.orbita * this.encadena()); this.avisa('orbita', { n, x: b.x, y: 260 }) } b.orbita = null }
    }
  }
  encadena() { this.combo = this.t - (this.ult ?? -99) < 9 ? Math.min(5, this.combo + 1) : 1; this.ult = this.t; return this.combo }
  porRail(b, h) {
    const [, y0] = enRail(b.rail), [, y1] = enRail(b.rail + 2)
    b.u += (G * (y1 - y0) / 2 - (b.rail < 110 ? 260 : 0)) * h
    if (b.u > 460 && b.rail > 220) b.u = 460
    b.rail += b.u * h; [b.x, b.y] = enRail(b.rail)
    if (b.rail > 214 && !b.subio) {
      b.subio = true; this.torres++; const k = this.encadena()
      if (this.multi) { const n = this.suma(PUNTOS.gordo); this.avisa('gordo', { n, x: 91, y: 190, torre: true }) } else { const n = this.suma(PUNTOS.torre * k); this.avisa('torre', { n, k, x: 91, y: 190 }) }
    }
    if (b.rail < 1) { b.rail = null; b.vy = 90; b.vx = 20; b.y = TORRE.y + 21; b.subio = false } else if (b.rail >= RAIL_L) { b.rail = null; b.subio = false; b.vx = 0; b.vy = 180 }
  }
  empiezaTraga() {
    const l = ['mil', 'diezmil', 'multi', 'doble', 'salva', ...(this.juntos.length < AMIGOS ? ['amigo'] : ['diezmil'])]
    this.premio = l[Math.floor(Math.random() * l.length)]; this.avisa('tragaperras', { k: this.premio })
  }
  enHoyo(b, h) {
    b.hoyo -= h
    if (b.gira && b.hoyo < 0.5) { b.gira = false; this.da(this.premio); this.premio = null }
    if (b.hoyo > 0) return
    b.hoyo = null; b.x = TRAGA.x; b.y = TRAGA.y + 21; b.vx = -rnd(228, 262); b.vy = 200; this.avisa('escupe', { x: b.x, y: b.y })
  }
  da(k) {
    const en = { x: TRAGA.x, y: 280 }
    if (k === 'mil') return this.avisa('premio', { k, n: this.suma(5000), ...en })
    if (k === 'diezmil') return this.avisa('premio', { k, n: this.suma(10000), ...en })
    if (k === 'doble') this.doble = 20
    if (k === 'salva') this.salva = Math.max(this.salva, 15)
    this.avisa('premio', { k, ...en })
    if (k === 'multi') this.masBolas(1)
    if (k === 'amigo') this.junta(this.topes.reduce((a, t, i) => (t.amigo != null && (a < 0 || t.golpes > this.topes[a].golpes) ? i : a), -1))
  }
  golpeTope(i, b) {
    const t = this.topes[i], n = this.suma(PUNTOS.tope)
    if (t.amigo != null) t.golpes++
    this.avisa('tope', { i, n, x: b.x, y: b.y, amigo: t.amigo })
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
    this.avisa('vencido', { n: this.suma(PUNTOS.malote), x: m.x, y: JEFE.y }); this.malo = null; this.letras = LETRAS.map(() => true)
    for (const o of this.bolas) if (!o.muelle && o.rail == null && o.hoyo == null && Math.abs(o.y - 345) < 14 && o.x > 130 && o.x < 262) o.y = 362 // que ninguna quede pillada al levantarse las letras
    this.masBolas(1)
  }
  diana(i) {
    this.suma(PUNTOS.diana); this.dianas[i] = 1; this.avisa('diana', { i, x: DIANAS[i].x, y: DIANAS[i].y })
    if (this.dianas.every(Boolean)) { this.dianas = [0, 0]; if (this.red || this.multi) return; this.red = true; this.salva = Math.max(this.salva, 12); this.avisa('salvabolas') }
  }
}
