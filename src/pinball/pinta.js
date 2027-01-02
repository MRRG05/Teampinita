// La mesa del Piñaball en 2D, en un canvas. No decide nada: mira la mesa (mesa.js) y pone luces, chispas y movimiento con lo que esta avisa.
// Se usa en la partida en 2D, con sus carteles encima (carteles.js), y de reserva para los aparatos que no pueden con la de 3D (tres/escena.js), que lo cuentan todo en el marcador (dmd.js).
// Nada parpadea más de tres veces por segundo y no hay fogonazos: las luces corren y respiran.
import { ALTO, ARCO, AMIGOS, BARCO, BOVEDA, CARRILES, CASETA, CIFRAS, COCHES, DIANAS, FAROLES, GOLPES, GOMAS, GRITO, H, JEFE, LETRAS, MARTILLO, MOLINO, NORIA, OLE, PAREDES, R, RAILES, TOPES, TORRE, TRAGA, W } from './mesa.js'
import { BARCO_SVG, CASETA_SVG, FAROLAS, FAROLILLOS, FERIA, FLOTADOR, FONDO, GIRALDA, LUCES_PORTADA, MAQUINA, MARTILLO_SVG, RODILLOS, VENTANAS } from './arte.js'
import { MALO, PINITA, simboloSrc } from '../tiendaArt'
import { Rodante, TIPOS } from './bolas.js'
import { Carteles } from './carteles.js'
import { BICHO } from './dmdLetras.js'

const TAU = Math.PI * 2, LETRA = "'Lilita', system-ui, sans-serif", PAR = Array.from({ length: 24 }, (_, i) => { const x = Math.sin(i * 91.7 + 3.1) * 43758.5; return x - Math.floor(x) })
const foto = (src) => { const i = new Image(); i.src = src; return i }
const lista = (i) => i && i.complete && i.naturalWidth > 0
const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c }
const miles = (n) => n.toLocaleString('es-ES'), suave = (u) => { const t = Math.max(0, Math.min(1, u)); return t * t * (3 - 2 * t) }, mezcla = (a, b, u) => a + (b - a) * u
const ICONO = { mil: 'pina', diezmil: 'estrella', multi: 'campana', doble: 'regalo', salva: 'bonus', amigo: null, video: null }, TIRA = Object.keys(ICONO)
// El óvalo con los 14 del grupo: se encienden según se van juntando
const SITIOS = Array.from({ length: AMIGOS }, (_, i) => { const a = -Math.PI / 2 + (i / AMIGOS) * TAU; return [196 + Math.cos(a) * 88, 470 + Math.sin(a) * 58] })
const FLECHAS = [[30, 352, 0, '#ff8a3c'], [103, 376, -0.32, '#ffc93a', 'torre'], [289, 376, 0.32, '#ff6f91', 'tragaperras'], [362, 352, 0, '#5ad1ff']]
const FLECHAS_F = [[74, 306 - ALTO, 0, '#3fe0a8', 'caseta'], [196, 402 - ALTO, 0, '#ffd45a', 'noria'], [318, 306 - ALTO, 0, '#5ad1ff', 'campana']]
const enArco = (n, c, r) => Array.from({ length: n }, (_, i) => { const a = Math.PI + (i / (n - 1)) * Math.PI; return [c.x + Math.cos(a) * r, c.y + Math.sin(a) * r] })
const BOMBILLAS = [enArco(34, ARCO, 203), enArco(30, BOVEDA, 190).filter(([x]) => Math.abs(x - BOVEDA.x) > 44 && x < 374)]
const CARROS = ['#e02345', '#1d7fd0', '#f0a21a'], CABINAS = ['#ff4d6d', '#5ad1ff', '#ffd45a', '#3fc1a0'], FAROL = ['#ff4d6d', '#ffd45a', '#3fc1a0', '#ff9a3c', '#5ad1ff'], NEON = ['#ff6f91', '#5ad1ff', '#ffc93a'], TAPA = ['#d3163c', '#1673b8', '#e08a10']
const ARRIBA = -ALTO, VISTO = 680 // lo mínimo de mesa que se ve de una vez, de los 1.320 que mide
const LUZ = 5, LEJOS = 3000 // el mapa de luces va cinco veces más pequeño; LEJOS saca del lienzo lo que solo tiene que dar sombra
const claro = (c, u) => { const v = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)); return `rgb(${v.map((x) => Math.round(u > 0 ? x + (255 - x) * u : x * (1 + u))).join()})` }

// Cuánto se afina el dibujo: si el móvil va justo, se baja un punto y se recuerda unos días
const AFINA = [1, 0.8, 0.64, 0.5], CLAVE = 'tp_pb2n', leeNivel = () => { try { const [n, t] = localStorage.getItem(CLAVE).split('|').map(Number); return Date.now() - t < 2592e5 ? n : 0 } catch { return 0 } }

export class Pintor {
  constructor(canvas, caras, quieto = false) { // caras: [{ idle, happy }] de los 14, en orden
    this.c = canvas; this.g = canvas.getContext('2d', { alpha: false }); this.quieto = quieto
    this.caras = caras.map((x) => ({ idle: foto(x.idle), happy: foto(x.happy || x.idle) }))
    this.im = { fondo: foto(FONDO), torre: foto(GIRALDA), maquina: foto(MAQUINA), feria: foto(FERIA), caseta: foto(CASETA_SVG), martillo: foto(MARTILLO_SVG), barco: foto(BARCO_SVG), flota: foto(FLOTADOR), malo: foto(MALO), pinita: foto(PINITA) }
    for (const k of new Set(Object.values(ICONO).filter(Boolean))) this.im[k] = foto(simboloSrc(k))
    this.memo = {}; this.brillos = {}; this.tipo = TIPOS[0]; this.carteles = null; this.nivel = leeNivel(); this.tiempos = []; this.calma = 1500; this.mal = 0
    this.lz = lienzo(1, 1); this.lg = this.lz.getContext('2d'); this.limpia()
  }
  limpia() {
    this.t = 0; this.chispas = []; this.textos = []; this.ondas = []; this.monedas = []; this.papeles = []; this.cohetes = []; this.cielo = []; this.sigFuego = 3; this.bolas = new Map(); this.focos = []
    this.sx = this.sy = this.svx = this.svy = 0; this.sale = 0; this.cae = LETRAS.map(() => 1); this.salto = SITIOS.map(() => 0); this.gira = null; this.reposo = ['mil', 'multi', 'diezmil']; this.toque = 0; this.cam = ARRIBA; this.piso = 1; this.asoma = 0
    this.tono = null; this.penumbra = 0; this.fiesta = 0; this.topeL = [0, 0, 0]; this.cocheX = COCHES.map(() => null); this.alegre = 0; this.carteles?.limpia()
  }
  listo() { return Promise.all([document.fonts?.load(`20px ${LETRA}`).catch(() => {}), this.carteles?.listo(), ...[...Object.values(this.im), ...this.caras.flatMap((x) => [x.idle, x.happy])].map((i) => (i.decode ? i.decode().catch(() => {}) : null))]).then(() => { this.memo = {}; this.fijo = null }) }
  conCarteles() { this.carteles ||= new Carteles(this); return this.carteles.listo() }
  medida(w, h, dpr, minimo = VISTO) { // a lo ancho; si la pantalla es baja, más pequeña para que se vea lo bastante. El resto lo enseña la cámara
    this.pide = [w, h, dpr, minimo]; const e = Math.min(w / W, minimo ? h / minimo : 9), k = Math.max(0.5, Math.min(3, e * dpr) * AFINA[this.nivel]); this.e = e; this.va = Math.min(h / e, H + ALTO)
    this.c.style.width = `${W * e}px`; this.c.style.height = `${this.va * e}px`; this.c.width = Math.round(W * k); this.c.height = Math.round(this.va * k)
    if (k !== this.k) { this.memo = {}; this.fijo = null; this.carteles?.olvida() }
    this.k = k; this.lz.width = Math.ceil(W / LUZ); this.lz.height = Math.ceil(this.va / LUZ)
  }
  ritmo(ms) { // milisegundos que tarda cada imagen: se mira la mediana de un rato
    if (!this.pide || this.sujeto) return
    if (this.calma > 0) { this.calma -= ms; return }
    this.tiempos.push(ms); if (this.tiempos.length < 45) return
    const m = (this.ms = this.tiempos.sort((a, b) => a - b)[22]), p = this.antes; this.tiempos = []; this.antes = 0
    if (p && m > p * 0.87) { this.sujeto = true; this.afina(-1) } // bajar no ha servido de nada: el aparato va a ese paso
    else if (m < 21) this.mal = 0
    else if (++this.mal > 1 && this.nivel < AFINA.length - 1) { this.mal = 0; this.antes = m; this.afina(1) }
  }
  afina(d) { this.nivel += d; this.calma = 700; try { localStorage.setItem(CLAVE, `${this.nivel}|${Date.now()}`) } catch { /* sin almacenamiento */ } this.medida(...this.pide) }
  enfoca(m, dt) { // en qué piso está lo que se puede perder: manda la bola de más abajo
    if (this.quieta) return
    if (this.sigue) { const b = m.enMuelle || m.bolas.reduce((a, x) => (!a || x.y > a.y ? x : a), null), y = b ? Math.max(ARRIBA, Math.min(H - this.va, b.y - this.va * 0.4)) : this.cam; this.cam += (y - this.cam) * (1 - Math.exp(-dt * 3.2)); this.piso = this.cam < -150 ? 1 : 0; return } // en la portada
    this.asoma = Math.max(0, this.asoma - dt)
    const vivas = m.bolas.filter((b) => !b.muelle), jugando = vivas.filter((b) => b.x < 377)
    if (!vivas.length) this.piso = this.asoma > 0 ? 1 : 0
    else if (jugando.length) this.piso = jugando.some((b) => b.y > (this.piso ? 40 : -30) && !(b.rail != null && b.via === 'petardo')) ? 0 : 1
    else this.piso = vivas.some((b) => b.y < 330 && (b.vy < 0 || b.y < 0)) ? 1 : 0
    const meta = this.piso ? ARRIBA : H - this.va; this.cam += (meta - this.cam) * (this.quieto ? 1 : 1 - Math.exp(-dt * 7))
  }

  // ——— una vez y se guarda: lo que no se mueve ———
  da(g, f, dx, dy, borroso, a) { const k = this.k; g.save(); g.shadowColor = `rgba(4,2,16,${a})`; g.shadowBlur = borroso * k; g.shadowOffsetX = (LEJOS + dx) * k; g.shadowOffsetY = dy * k; g.translate(-LEJOS, 0); g.fillStyle = g.strokeStyle = '#000'; f(g); g.restore() } // solo la sombra de lo que pinte f
  cose() {
    const k = this.k, T = H + ALTO, c = lienzo(W * k, T * k), g = c.getContext('2d'); g.scale(k, k); g.translate(0, ALTO); g.lineJoin = 'round'
    if (lista(this.im.feria)) g.drawImage(this.im.feria, 0, ARRIBA, W, ALTO)
    if (lista(this.im.fondo)) g.drawImage(this.im.fondo, 0, 0, W, H)
    for (const [s, x, r] of [['PIÑA', 62, 0.06], ['BALL', 330, -0.06]]) { g.save(); g.translate(x, 742); g.rotate(r); this.texto(s, 0, 0, 20, '#ffd45a', '#4a0614', g); g.restore() }
    // por donde van y vienen los coches: tres raíles con sus topes
    g.lineCap = 'round'; COCHES.forEach((q, i) => { const a = 196 - q.a - 16, b = 196 + q.a + 16, y = q.y + 12; for (const [w, col] of [[9, 'rgba(10,4,26,.55)'], [3.4, '#8a7fb0'], [1.3, '#efeaff']]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(a, y); g.lineTo(b, y); g.stroke() } for (const x of [a, b]) { g.fillStyle = '#2a0d1a'; g.beginPath(); g.arc(x, y, 5, 0, TAU); g.fill(); g.fillStyle = CARROS[i]; g.beginPath(); g.arc(x, y - 1, 3.6, 0, TAU); g.fill() } })
    // las patas de la noria
    this.da(g, (q) => { q.lineWidth = 7; q.beginPath(); q.arc(NORIA.x, NORIA.y, NORIA.r, 0, TAU); q.stroke() }, 7, 11, 7, 0.5)
    for (const [w, col, d] of [[8.500, '#2a0d12', 0], [5, '#c9a777', 0], [2, '#fff4d8', -1]]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(NORIA.x - 30 + d, NORIA.y + 60); g.lineTo(NORIA.x + d, NORIA.y); g.lineTo(NORIA.x + 30 + d, NORIA.y + 60); g.stroke() }
    // los huecos de las letras tumbadas
    for (const l of LETRAS) { g.fillStyle = 'rgba(4,2,20,.75)'; g.beginPath(); g.roundRect(l.x - 11, l.y - 3.5, 22, 8, 3); g.fill(); g.strokeStyle = 'rgba(255,212,90,.35)'; g.lineWidth = 1; g.stroke() }
    // sombras: primero una ancha y suave, luego la de contacto
    const caja = (x, y, w, h, r) => (q) => { q.beginPath(); q.roundRect(x, y, w, h, r); q.fill() }, raya = (w) => (q) => { q.lineWidth = w; q.lineCap = 'round'; this.trazos(q) }
    for (const [d, b, a] of [[1.6, 16, 0.42], [0.8, 5, 0.5]]) {
      this.da(g, raya(7), 5 * d, 8 * d, b, a); this.da(g, caja(TORRE.x - 24, 190, 48, 140, 4), 9 * d, 10 * d, b, a); this.da(g, caja(TRAGA.x - 27, 197, 54, 132, 20), 9 * d, 10 * d, b, a)
      this.da(g, caja(CASETA.x - 30, CASETA.y - 50, 54, 66, 6), 8 * d, 9 * d, b, a); this.da(g, caja(MARTILLO.x - 15, MARTILLO.y - 145, 30, 165, 6), 9 * d, 10 * d, b, a)
      this.da(g, (q) => GOMAS.forEach(([u, v, w]) => { q.beginPath(); q.moveTo(...u); q.lineTo(...v); q.lineTo(...w); q.fill() }), 4 * d, 7 * d, b, a); this.da(g, (q) => TOPES.forEach((p) => { q.beginPath(); q.arc(p.x, p.y, 26, 0, TAU); q.fill() }), 5 * d, 9 * d, b, a)
    }
    for (const [s, x, d] of [['FERIA', 82, -1], ['TRIANA', 312, 1]]) { // los rótulos entre los dos pisos, de azulejo, como los de las calles
      this.da(g, caja(x - 41, 1, 82, 27, 3), 3, 5, 5, 0.6); g.fillStyle = '#7f93ae'; g.beginPath(); g.roundRect(x - 41.5, 0.5, 83, 28, 3); g.fill(); g.fillStyle = '#fbf5e2'; g.beginPath(); g.roundRect(x - 40, 2, 80, 25, 2); g.fill()
      g.strokeStyle = '#1d4f9e'; g.lineWidth = 2; g.strokeRect(x - 37, 5, 74, 19); g.strokeStyle = '#f0a92a'; g.lineWidth = 1; g.strokeRect(x - 34.5, 7.5, 69, 14); this.texto(s, x + 7, 15.2, 14.5, '#173f86', null, g)
      g.fillStyle = '#c81d38'; g.beginPath(); g.moveTo(x - 26, 14.500 + d * 5.5); g.lineTo(x - 31.5, 14.500 - d * 3.5); g.lineTo(x - 20.5, 14.500 - d * 3.5); g.fill()
    }
    this.fijo = c
    // y lo que va por encima de la bola: los raíles dorados, el arco y los triángulos de goma
    const d = lienzo(W * k, T * k), q = d.getContext('2d'); q.scale(k, k); q.translate(0, ALTO); q.lineCap = 'round'; q.lineJoin = 'round'
    const METAL = [[2.6, '#2a1404', 9.4], [2.2, '#8a5608', 7.6], [0, '#e5a11f', 7], [-0.7, '#ffd254', 4.6], [-1.5, '#fff8dc', 1.5]]
    for (const [dy, color, w] of METAL) { q.save(); q.translate(0, dy); q.strokeStyle = color; q.lineWidth = w; this.trazos(q); q.restore() }
    for (const [dy, color, w] of METAL) { q.strokeStyle = color; q.lineWidth = w + 0.6; for (const [x, y, z, a, b] of [[ARCO.x, ARCO.y, ARCO.r, 1, 2], [BOVEDA.x, BOVEDA.y, BOVEDA.r, 1, 1.4543], [BOVEDA.x, BOVEDA.y, BOVEDA.r, 1.5457, 2]]) { q.beginPath(); q.arc(x, y, z + 1.5 - dy * 0.6, a * Math.PI, b * Math.PI); q.stroke() } }
    for (const x of [140, 168, 196, 224, 252]) for (const y of [82, 82 - ALTO]) for (const e of [0, 28]) this.remache(q, x, y + e, 5)
    for (const [a, b, e] of GOMAS) {
      const cx = (a[0] + b[0] + e[0]) / 3, cy = (a[1] + b[1] + e[1]) / 3, tri = (m, dy = 0) => { q.beginPath(); [a, b, e].forEach(([x, y], i) => q[i ? 'lineTo' : 'moveTo'](cx + (x - cx) * m, cy + (y - cy) * m + dy)); q.closePath() }
      q.strokeStyle = '#3a0410'; q.fillStyle = '#3a0410'; q.lineWidth = 7; tri(1, 4); q.fill(); q.stroke(); const de = q.createLinearGradient(0, a[1], 0, e[1]); de.addColorStop(0, '#ff5a78'); de.addColorStop(0.5, '#d3163c'); de.addColorStop(1, '#7a0720'); q.fillStyle = de; tri(1); q.fill()
      q.strokeStyle = '#b8a890'; q.lineWidth = 6; tri(1, 1); q.stroke(); q.strokeStyle = '#fffaf0'; q.lineWidth = 4.4; tri(1); q.stroke(); q.fillStyle = 'rgba(255,255,255,.2)'; tri(0.5, -3); q.fill(); for (const p of [a, b, e]) this.remache(q, ...p, 4.2)
    }
    this.sobre = d
  }
  remache(g, x, y, r) { g.fillStyle = '#2a1404'; g.beginPath(); g.arc(x, y + 1.6, r + 0.8, 0, TAU); g.fill(); g.fillStyle = '#e5a11f'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.fillStyle = '#fff3b8'; g.beginPath(); g.arc(x - r * 0.28, y - r * 0.32, r * 0.42, 0, TAU); g.fill() }
  trazos(g) { g.beginPath(); for (const s of PAREDES) { if (s.oculta) continue; const [x, y] = s.a, [u, v] = s.b; if (x === 406) continue; g.moveTo(x, y); g.lineTo(u, v) } g.stroke() }
  hecho(id, w, h, f) { return (this.memo[id] ||= (() => { const c = lienzo(w * this.k, h * this.k), g = c.getContext('2d'); g.scale(this.k, this.k); g.lineJoin = 'round'; f(g); return Object.assign(c, { w, h }) })()) } // dibujos pequeños ya cocinados al tamaño del móvil
  pon(s, x, y, e = 1, f = e) { this.g.drawImage(s, x - (s.w * e) / 2, y - (s.h * f) / 2, s.w * e, s.h * f) }
  halo(color) { return (this.brillos[color] ||= (() => { const c = lienzo(96, 96), g = c.getContext('2d'), d = g.createRadialGradient(48, 48, 0, 48, 48, 48); d.addColorStop(0, color); d.addColorStop(0.3, `${color}90`); d.addColorStop(0.62, `${color}2c`); d.addColorStop(1, `${color}00`); g.fillStyle = d; g.fillRect(0, 0, 96, 96); return c })()) }
  brillo(x, y, r, color, a = 1) { if (a <= 0.02) return; const g = this.g; g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.min(1, a); g.drawImage(this.halo(color), x - r, y - r, r * 2, r * 2); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over' }
  ve(a, b) { return b > this.vista && a < this.hasta } // si se ve algo de esa franja de la mesa
  cara(q, d, mood, apagada) { // en redondo, como los avatares de la app
    const i = this.caras[q]?.[mood]
    return this.hecho(`c${q}${d}${mood}${apagada ? 1 : 0}${lista(i) ? 1 : 0}`, d, d, (g) => {
      const r = d / 2; g.beginPath(); g.arc(r, r, r - 0.5, 0, TAU); const f = g.createRadialGradient(r, r * 0.7, 0, r, r, r); f.addColorStop(0, apagada ? '#33427a' : '#fff3d6'); f.addColorStop(1, apagada ? '#1a2450' : '#ffcf8a'); g.fillStyle = f; g.fill(); g.save(); g.clip()
      if (lista(i)) { if (apagada) g.globalAlpha = 0.34; g.drawImage(i, -d * 0.14, -d * 0.07, d * 1.28, d * 1.28) }
      g.restore(); g.lineWidth = d > 30 ? 2.4 : 1.7; g.strokeStyle = apagada ? 'rgba(160,180,255,.5)' : '#ffd45a'; g.stroke()
    })
  }

  // ——— lo que pasa en la mesa ———
  evento(q, d, m) {
    const dicho = this.carteles?.evento(q, d, m), punto = (n, x, y, grande, c) => { if (n && !dicho && this.textos.length < 14) this.textos.push({ s: miles(n), x: Math.max(44, Math.min(348, x)), y, t: 0, g: grande, c }) }
    const lluvia = (x, y, n, v, colores, o = {}) => this.lluvia(x, y, n, v, colores, o), onda = (x, y, r, c, a = 1) => this.ondas.length < 14 && this.ondas.push({ x, y, r, c, a, t: 0 })
    const golpe = (x, y) => { if (!this.quieto) { this.svx += x; this.svy += y } }, oro = ['#ffd45a', '#fff6c8', '#ff9a3c'], varia = Math.random() - 0.5, alegra = (u) => { this.alegre = Math.max(this.alegre, u) }
    if (q === 'tope') { const p = TOPES[d.i]; this.topeL[d.i] = 1; onda(p.x, p.y, 27, NEON[d.i]); golpe((p.x - d.x) * 1.2, (p.y - d.y) * 1.2); lluvia(d.x, d.y, 6, 150, [NEON[d.i], '#fff']); if (m.por > 1 || Math.random() < 0.34) punto(d.n, d.x, d.y - 14) }
    else if (q === 'coche') { onda(d.x, d.y, 18, '#7fe0ff', 0.8); golpe(varia * 30, 18); lluvia(d.x, d.y, 7, 160, ['#7fe0ff', '#fff', '#ffd45a']); if (m.por > 1 || Math.random() < 0.34) punto(d.n, d.x, d.y - 14) }
    else if (q === 'goma') { golpe(d.i ? -22 : 22, 0); lluvia(d.x, d.y, 5, 120, ['#ff8fa8', '#fff']) }
    else if (q === 'pared') { if (d.f > 420) lluvia(d.x, d.y, 2, 80, ['#ffe9b0'], { d: 0.25 }) }
    else if (q === 'letra') { onda(d.x, d.y, 10, '#ffd45a', 0.8); punto(d.n, d.x, d.y + 24); lluvia(d.x, d.y, 9, 140, oro) }
    else if (q === 'malo') { this.sale = 0; golpe(0, 60); lluvia(JEFE.x, JEFE.y + 20, 22, 190, ['#ff3a26', '#7a5cff', '#3a1a5a']) }
    else if (q === 'daño') { onda(d.x, d.y, 24, '#ff5a3a'); punto(d.n, d.x, d.y - 10, true, '#ffb3a0'); golpe(varia * 80, 50); lluvia(d.x, d.y, 16, 210, ['#ff4a3a', '#ffd45a', '#fff']) }
    else if (q === 'vencido') { onda(d.x, d.y, 30, '#ffd45a'); onda(d.x, d.y, 10, '#ff5a3a'); punto(d.n, d.x, d.y - 24, true); golpe(0, 110); lluvia(d.x, d.y, 46, 300, ['#ffd45a', '#ff4a3a', '#fff', '#5ad1ff'], { d: 0.9 }); this.tira(d.x, d.y, 18); alegra(4) }
    else if (q === 'multi') { alegra(6); this.cohete(2) }
    else if (q === 'amigo') { this.salto[d.quien] = 1; onda(d.x, d.y, 28, '#8affc8'); punto(d.n, d.x, d.y - 28, true, '#d8ffe8'); lluvia(d.x, d.y, 24, 220, oro); this.tira(d.x, d.y, 5); const [x, y] = SITIOS[d.quien] || []; if (x) lluvia(x, y, 12, 110, oro) }
    else if (q === 'foto') { SITIOS.forEach((_, i) => { this.salto[i] = 1 + i * 0.05 }); golpe(0, 90); this.tira(196, 470, 26); this.papel(70); alegra(6); this.cohete(4) }
    else if (q === 'torre') { punto(d.n, d.x, 176, true); lluvia(d.x, 130, 18, 170, oro); this.repica = 1 }
    else if (q === 'gordo') { onda(d.x, d.y, 24, '#ff9ad8'); punto(d.n, d.x, d.y, true); golpe(0, 70); this.tira(d.x, d.y, 14); alegra(3) }
    else if (q === 'tragaperras') { this.gira = { k: d.k, t: 0 } }
    else if (q === 'premio') { punto(d.n, d.x, d.y, true); lluvia(d.x, d.y, 20, 190, oro); if (d.n) this.tira(TRAGA.x, 300, 12) }
    else if (q === 'carril') { punto(d.n, d.x, d.y + 28); lluvia(d.x, d.y, 6, 110, oro) }
    else if (q === 'punteria') { onda(d.x, d.y, 14, '#8affc8'); punto(d.n, d.x, d.y, true, '#d8ffe8'); lluvia(d.x, d.y, 16, 170, ['#8affc8', '#fff']) }
    else if (q === 'orbita') punto(d.n, d.x < 200 ? 60 : 330, d.y, true)
    else if (q === 'diana') { onda(d.x, d.y, 12, '#8affc8', 0.8); lluvia(d.x, d.y, 8, 130, ['#8affc8', '#fff']) }
    else if (q === 'salvada') { onda(d.x, 736, 16, '#8affc8'); lluvia(d.x, 740, 18, 220, ['#8affc8', '#dff6ff']) }
    else if (q === 'cae') { onda(d.x, 750, 12, '#bfe9ff'); onda(d.x, 750, 4, '#bfe9ff', 0.7); lluvia(d.x, 752, 30, 230, ['#bfe9ff', '#7fd6ff', '#fff'], { d: 0.8 }) }
    else if (q === 'bola') { this.bolas.clear(); this.asoma = 1.3 }
    else if (q === 'farol') { onda(d.x, d.y, 16, FAROL[d.i]); punto(d.n, d.x, d.y - 20); lluvia(d.x, d.y, 10, 110, FAROL) }
    else if (q === 'feria') { for (const f of FAROLES) lluvia(f.x, f.y, 10, 190, FAROL); this.papel(60); alegra(25); this.cohete(5) }
    else if (q === 'noria') { punto(d.n, d.x, d.y, true); lluvia(d.x, d.y + NORIA.r, 12, 130, FAROL) }
    else if (q === 'martillo') punto(d.n, d.x - 22, d.y - 14, d.k > 3)
    else if (q === 'campana') { onda(d.x, d.y, 18, '#ffd45a'); punto(d.n, d.x - 10, d.y - 14, true); golpe(20, 40); lluvia(d.x, d.y, 26, 230, oro); this.tira(d.x, d.y, 7); this.toque = 1; alegra(3) }
    else if (q === 'caseta') { punto(d.n, d.x, d.y, true); lluvia(d.x, d.y, 10, 130, ['#8affc8', '#fff', '#ffd45a']) }
    else if (q === 'rebujito') { golpe(0, 60); this.tira(d.x, d.y, 10); this.papel(50); alegra(6); this.cohete(3) }
    else if (q === 'petardo') { punto(d.n, d.x, d.y, true); golpe(0, 70); lluvia(30, 222, 28, 240, ['#ff9a3c', '#ffd45a', '#fff']) }
    else if (q === 'mision') { this.tira(196, this.cam + this.va * 0.5, 10); alegra(4); this.cohete(2) }
    else if (q === 'extra') this.cohete(3)
    else if (q === 'todas') { golpe(0, 110); this.tira(196, this.cam + this.va * 0.5, 28); this.papel(90); alegra(8); this.cohete(7) }
    else if (q === 'escupe') lluvia(d.x, d.y, 9, 140, oro)
    else if (q === 'lanza') { golpe(0, 16 + 30 * (d.f || 0)) }
    else if (q === 'barco') lluvia(d.x, d.y, 16, 120, ['#bfe9ff', '#fff'])
    else if (q === 'barcotoca') { onda(d.x, d.y, 20, '#bfe9ff'); punto(d.n, d.x, d.y - 26, true); golpe(varia * 50, 30); lluvia(d.x, d.y, 16, 190, ['#fff', '#7fd6ff', '#ffd45a']) }
    else if (q === 'barcofin') { onda(d.x, d.y, 26, '#bfe9ff'); onda(d.x, d.y, 8, '#fff'); punto(d.n, d.x, d.y - 26, true, '#d8ffe8'); golpe(0, 80); lluvia(d.x, d.y, 40, 270, ['#bfe9ff', '#fff', '#ffd45a'], { d: 0.9 }); this.tira(d.x, d.y, 14); alegra(4) }
    else if (q === 'empuja') golpe(d.x * 170, d.y * 170)
    else if (q === 'falta') golpe(170, 60)
  }
  lluvia(x, y, n, v, colores, { d = 0.5, g = 420 } = {}) { if (this.quieto) n = Math.ceil(n / 4); for (let i = 0; i < n && this.chispas.length < 200; i++) { const a = Math.random() * TAU, u = v * (0.3 + Math.random()); this.chispas.push({ x, y, vx: Math.cos(a) * u, vy: Math.sin(a) * u - v * 0.3, t: 0, d: d * (0.65 + Math.random() * 0.7), c: colores[i % colores.length], r: 1.1 + Math.random() * 1.8, g }) } }
  tira(x, y, n) { if (!this.quieto) for (let i = 0; i < n && this.monedas.length < 40; i++) this.monedas.push({ x, y, vx: (Math.random() - 0.5) * 320, vy: -160 - Math.random() * 260, t: 0, a: Math.random() * 6 }) }
  papel(n) { if (!this.quieto) for (let i = 0; i < n && this.papeles.length < 90; i++) this.papeles.push({ x: 16 + Math.random() * 360, y: this.cam - 20 - Math.random() * 260, v: 70 + Math.random() * 60, a: Math.random() * 6, w: 3 + Math.random() * 4, c: FAROL[i % 5], t: 0 }) }
  cohete(n = 1) { if (!this.quieto) for (let i = 0; i < n; i++) this.cohetes.push({ en: 0.05 + i * 0.5, arriba: this.piso }) } // un cohete en el cielo del piso que se ve
  revienta(arriba) { const x = 50 + Math.random() * 290, y = arriba ? ARRIBA + 46 + Math.random() * 110 : 50 + Math.random() * 120, c = FAROL[Math.floor(Math.random() * 5)], n = 26; for (let i = 0; i < n && this.cielo.length < 180; i++) { const a = (i / n) * TAU, v = (i % 2 ? 62 : 92) * (0.9 + Math.random() * 0.2); this.cielo.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, d: 1.1 + Math.random() * 0.5, c: i % 3 ? c : '#fff6d8' }) } }

  // ——— cada imagen ———
  pinta(m, dt) {
    const g = this.g, k = this.k
    if (!k) return
    if (!this.fijo) this.cose()
    this.t += dt; const t = this.t, late = (v = 5, f = 0) => 0.5 + 0.5 * Math.sin(t * v + f), fiesta = m.multi && !m.enMuelle ? 1 : 0, feria = m.feria > 0 ? 1 : 0, fino = this.nivel < 3
    this.alegre = Math.max(0, this.alegre - dt); this.fiesta += ((fiesta || feria || this.alegre > 0 ? 1 : 0) - this.fiesta) * Math.min(1, dt * 3); this.vel = (this.vel || 0) + dt * (2.4 + this.fiesta * 4) // las bombillas corren más en las fiestas, sin pasar de dos vueltas por segundo
    for (let r = Math.min(dt, 0.1); r > 0; r -= 0.016) { const h = Math.min(r, 0.016); this.svx += (-this.sx * 420 - this.svx * 21) * h; this.svy += (-this.sy * 420 - this.svy * 21) * h; this.sx += this.svx * h; this.sy += this.svy * h } // los golpes mueven la mesa como un muelle
    this.enfoca(m, dt); const cam = Math.max(ARRIBA, Math.min(H - this.va, this.cam)), T = H + ALTO, fondo = cam + this.va, veAbajo = fondo > 20, veArriba = cam < -108; this.vista = cam; this.hasta = fondo
    const ox = Math.max(-6, Math.min(6, this.sx)), oy = Math.max(-6, Math.min(6, this.sy)); g.setTransform(k, 0, 0, k, Math.round(ox * k), Math.round((oy - cam) * k)); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.lineJoin = 'round'
    g.drawImage(this.fijo, 0, ARRIBA, W, T)
    if (fino) { if (veArriba) this.vidaFeria(m, t, dt, late); if (veAbajo) this.vidaTriana(m, t, dt, late); this.cohetes = this.cohetes.filter((c) => (c.en -= dt) > 0 || this.revienta(c.arriba)); this.fuegos(dt) }
    this.alumbra(m, cam, dt, late, fiesta, feria)

    if (veArriba) this.sueloFeria(m, t, late)
    if (veAbajo) this.sueloTriana(m, t, dt, late, fiesta)
    for (const b of m.bolas) if (b.hoyo == null && b.golpe == null) { const e = b.rail != null || b.noria ? 9 : 4; this.pon(this.hecho('sombraBola', 34, 30, (h) => { const s = h.createRadialGradient(17, 15, 2, 17, 15, 14); s.addColorStop(0, 'rgba(0,0,0,.62)'); s.addColorStop(0.5, 'rgba(0,0,0,.4)'); s.addColorStop(1, 'rgba(0,0,0,0)'); h.fillStyle = s; h.fillRect(0, 0, 34, 30) }), b.x + e, b.y + e + 3, b.rail != null ? 1.15 : 1) }
    if (veAbajo) this.piezasTriana(m, t, dt, late)
    if (veArriba) this.coches(m, dt)
    for (const b of m.bolas) if (b.rail == null && b.hoyo == null && b.golpe == null && !b.noria) this.bola(b, dt)
    g.drawImage(this.sobre, 0, ARRIBA, W, T)
    GOMAS.forEach(([a, , c], i) => { if (m.gomas[i] > 0) { const u = m.gomas[i]; this.brillo((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, 62, '#ff8fa8', u); g.lineCap = 'round'; g.strokeStyle = '#fffaf0'; g.lineWidth = 5; g.beginPath(); g.moveTo(...a); g.quadraticCurveTo((a[0] + c[0]) / 2 + (i ? -1 : 1) * 9 * u, (a[1] + c[1]) / 2, ...c); g.stroke() } })
    if (veAbajo) this.dianas(m)
    for (const p of m.palas) this.pala(p)
    { const c = m.bolas.some((b) => Math.abs(b.x - 196) < 26 && Math.abs(b.y - 27) < 22) ? 1 : 0; this.trampa = mezcla(this.trampa || 0, c, Math.min(1, dt * 20)); g.lineCap = 'round'; for (const [w, col] of [[5, '#5a0a14'], [3, '#ff6a5a']]) { g.strokeStyle = col; g.lineWidth = w; for (const l of [-1, 1]) { g.beginPath(); g.moveTo(196 + l * 25, 25); g.lineTo(196 + l * mezcla(3, 21, this.trampa), 25 + mezcla(3, 20, this.trampa)); g.stroke() } } }
    this.muelle(m, t)

    // las rampas de alambre (la bajada de la Giralda y la del petardo), con la bola encima
    this.rampa(RAILES.torre, 29); this.rampa(RAILES.petardo, 0, 'rgba(255,170,90,.2)')
    for (const b of m.bolas) if (b.rail != null && (b.via === 'petardo' || b.rail > 175)) { if (b.via === 'petardo' && !this.quieto && this.chispas.length < 180) for (let i = 0; i < 2; i++) this.chispas.push({ x: b.x, y: b.y + 8, vx: (Math.random() - 0.5) * 110, vy: 90 + Math.random() * 60, t: 0, d: 0.5, c: ['#ff9a3c', '#ffd45a', '#fff'][Math.floor(Math.random() * 3)], r: 2.4, g: 300 }); this.bola(b, dt) }
    if (veArriba) this.techoFeria(m, dt, t, late)
    if (veAbajo) this.techoTriana(m, dt, t, late, fiesta)
    this.bombillas(cam < 0, veAbajo); this.suelto(dt)
    g.setTransform(k, 0, 0, k, 0, -cam * k)
    // si hay una bola donde no se ve, una flecha en el borde
    for (const b of m.bolas) if (!b.muelle && b.hoyo == null) { const l = b.y < cam - 6 ? 1 : b.y > cam + this.va + 6 ? -1 : 0, y = l > 0 ? cam + 18 : cam + this.va - 18; if (l) { g.fillStyle = '#0a1236e0'; g.strokeStyle = '#ffd45a'; g.lineWidth = 1.6; g.beginPath(); g.arc(b.x, y, 13, 0, TAU); g.fill(); g.stroke(); g.fillStyle = '#ffe27a'; g.beginPath(); g.moveTo(b.x, y - 7 * l); g.lineTo(b.x - 6.5, y + 4.5 * l); g.lineTo(b.x + 6.5, y + 4.5 * l); g.fill() } }
    this.penumbra += ((m.falta ? 0.62 : m.video ? 0.55 : 0) - this.penumbra) * Math.min(1, dt * 5); if (this.penumbra > 0.02) { g.fillStyle = `rgba(4,2,12,${this.penumbra.toFixed(3)})`; g.fillRect(0, cam, W, this.va) } // con falta o con el minijuego, se apagan las luces
    this.carteles?.pinta(m, dt, cam)
  }

  // El mapa de luces: la mesa está en penumbra y cada cosa alumbra lo suyo. Se multiplica sobre el suelo, sin tocar las piezas ni la bola
  alumbra(m, cam, dt, late, fiesta, feria) {
    const quiere = m.falta ? [64, 56, 92] : m.malo ? [132, 88, 124] : feria ? [232, 206, 222] : fiesta ? [226, 218, 244] : [212, 206, 234], f = (this.tono ||= quiere.slice()); quiere.forEach((v, i) => { f[i] += (v - f[i]) * Math.min(1, dt * 4) })
    if (this.nivel > 2) { const g = this.g; if (m.malo || m.falta) { g.fillStyle = `rgba(20,4,30,${m.falta ? 0.5 : 0.32})`; g.fillRect(0, cam, W, this.va) } this.focos = []; return }
    const L = this.focos, y0 = ARRIBA, pulso = 0.9 + 0.1 * late(1.3)
    L.push([196, y0 + 300, 175, '#ffb878', 0.62 * pulso], [196, y0 + 470, 135, '#ffdca8', 0.6], [74, y0 + 262, 74, '#ffcf8a', 0.5], [318, y0 + 190, 90, '#8ac4ff', 0.42], [318, y0 + 96, 60, '#ffd45a', 0.3 + this.toque], [196, y0 + 96, 86, '#ffe0a8', 0.42], [196, 96, 90, '#a8bcff', 0.42], [91, 250, 86, '#ffc87a', 0.6], [301, 255, 80, '#ff9ab4', 0.58], [196, 470, 140, '#9fd0ff', 0.55], [196, 640, 150, '#cfe6ff', 0.68], [316, 130, 80, '#cfdcff', 0.34], [196, 392, 170, '#ffb880', 0.36], [60, 590, 70, '#ffd0c0', 0.3], [332, 590, 70, '#ffd0c0', 0.3])
    TOPES.forEach((p, i) => L.push([p.x, p.y, 62 + this.topeL[i] * 34, NEON[i], 0.42 + this.topeL[i] * 0.5])); m.coches.forEach((c, i) => L.push([c.x, c.y, 46, CARROS[i], 0.35 + Math.max(0, c.luz) * 0.6]))
    for (const b of m.bolas) if (b.hoyo == null) L.push([b.x, b.y, 44, this.tipo.luz, 0.5])
    const q = this.lg, Y = this.lz.height; q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'source-over'; q.globalAlpha = 1; q.fillStyle = `rgb(${f.map(Math.round).join()})`; q.fillRect(0, 0, this.lz.width, Y); q.globalCompositeOperation = 'lighter'; const apaga = m.falta ? 0.25 : m.malo ? 0.55 : 1
    for (const [x, y, r, c, a, fijo] of L) { const v = (y - cam) / LUZ, s = r / LUZ; if (v < -s || v > Y + s) continue; q.globalAlpha = Math.min(1, a * (fijo ? 1 : apaga)); q.drawImage(this.halo(c), x / LUZ - s, v - s, s * 2, s * 2) }
    const g = this.g; g.globalCompositeOperation = 'multiply'; g.imageSmoothingQuality = 'low'; g.drawImage(this.lz, 0, 0, this.lz.width, Y, 0, cam, this.lz.width * LUZ, Y * LUZ); g.globalCompositeOperation = 'source-over'; this.focos = []
  }

  // ——— la vida de detrás ———
  vidaFeria(m, t, dt, late) {
    const v = this.vel; for (let i = 0; i < 9; i++) this.brillo(30 + PAR[i] * 330, ARRIBA + 24 + PAR[i + 9] * 120, 5, '#e6ecff', 0.25 + 0.55 * late(0.9 + PAR[i], i * 2))
    LUCES_PORTADA.forEach(([x, y], i) => { const u = ((i - v * 0.8) % 4 + 4) % 4, a = Math.max(0, 1 - Math.abs(u - 1)); this.brillo(x, y - ALTO, 8, '#ffe08a', 0.42 + 0.58 * a) })
    const aire = Math.sin(t * 0.5) * 0.05, g = this.g; FAROLILLOS.forEach(([x, y, c, e], i) => {
      const a = Math.sin(t * 1.7 + x * 0.03) * 0.13 + aire; this.brillo(x, y - ALTO + 9, 21 * e, FAROL[c], 0.5 + 0.16 * late(1.1, i) + this.fiesta * 0.14); const s = this.hecho(`fl${c}${e}`, 20 * e, 24 * e, (h) => { h.scale(e, e); const d = h.createRadialGradient(10, 12, 1, 10, 13, 9); d.addColorStop(0, '#fffbe0'); d.addColorStop(0.45, FAROL[c]); d.addColorStop(1, claro(FAROL[c], -0.25)); h.fillStyle = d; h.beginPath(); h.ellipse(10, 13, 7.5, 7.8, 0, 0, TAU); h.fill(); h.strokeStyle = 'rgba(255,255,255,.5)'; h.lineWidth = 0.8; for (const q of [9, 13, 17]) { h.beginPath(); h.moveTo(10 - (q === 13 ? 7.4 : 6.2), q); h.lineTo(10 + (q === 13 ? 7.4 : 6.2), q); h.stroke() } h.fillStyle = '#ffe2a0'; h.fillRect(6.5, 4, 7, 2); h.fillRect(6.5, 20, 7, 2); h.strokeStyle = '#ffe2a0'; h.beginPath(); h.moveTo(10, 4); h.lineTo(10, 0); h.moveTo(10, 22); h.lineTo(10, 24); h.stroke() })
      g.save(); g.translate(x, y - ALTO - 1); g.rotate(a); g.drawImage(s, -s.w / 2, 0, s.w, s.h); g.restore()
    })
  }
  vidaTriana(m, t, dt, late) {
    const g = this.g; for (let i = 0; i < 9; i++) this.brillo(34 + PAR[i + 5] * 320, 40 + PAR[i + 12] * 250, 5, '#e6ecff', 0.2 + 0.6 * late(0.8 + PAR[i], i * 2.3))
    if (this.ve(430, 530)) for (const [x, y] of FAROLAS) { this.brillo(x, y, 17, '#ffd98a', 0.75); this.brillo(x, y + 62, 13, '#ffc56a', 0.2 + 0.1 * late(1.4, x)) }
    if (!this.ve(418, 750)) return; g.lineCap = 'round'; g.lineWidth = 1.5; for (const [j, c] of ['#ffe2a0', '#9fd8ff', '#ffb37a'].entries()) { g.strokeStyle = c; g.globalAlpha = 0.34; g.beginPath(); for (let i = j; i < 24; i += 3) { const y = 418 + PAR[i] * 320, w = (5 + (y - 400) * 0.075) * (0.35 + 0.65 * late(1 + PAR[i] * 0.8, i)), x = 24 + ((PAR[(i + 7) % 24] * 340 + t * (3 + PAR[i] * 5)) % 344); g.moveTo(x - w, y); g.lineTo(x + w, y) } g.stroke() } g.globalAlpha = 1
  }
  barco(ba, t, late) { // cruza el río de lado a lado; a la tercera se hunde
    const g = this.g, u = ba.hundido || 0, a = Math.max(0, Math.min(1, ba.t / 0.7, (ba.s > 0 ? BARCO.a - ba.x : ba.x - BARCO.de) / 12)) * (1 - u), to = Math.max(0, ba.toque || 0), y = BARCO.y + Math.sin(t * 2.2) * 1.2 + u * 10
    g.globalAlpha = a * 0.5; g.strokeStyle = '#dff4ff'; g.lineWidth = 1.6; g.beginPath(); for (let i = 0; i < 3; i++) { const q = (t * 0.7 + i / 3) % 1; g.moveTo(ba.x - ba.s * (26 + q * 16), BARCO.y + 11 + q * 5); g.lineTo(ba.x - ba.s * (34 + q * 24), BARCO.y + 12 + q * 6) } g.stroke(); g.globalAlpha = a
    if (lista(this.im.barco)) { g.save(); g.translate(ba.x + Math.sin(t * 50) * 3 * to, y); g.scale(ba.s > 0 ? 1 : -1, 1); g.rotate(Math.sin(t * 1.6) * 0.045 - u * 0.55); g.drawImage(this.im.barco, -34, -32, 68, 46); g.restore() } g.globalAlpha = 1
    if (!u) { this.brillo(ba.x, y - 6, 34, '#ffe08a', 0.4 * a); for (let i = 0; i < 3; i++) { g.fillStyle = i < ba.vidas ? '#8affc8' : '#20404a'; g.strokeStyle = '#06202c'; g.lineWidth = 1; g.beginPath(); g.arc(ba.x - 9 + i * 9, BARCO.y + 20, 3, 0, TAU); g.fill(); g.stroke() } if (Math.random() < 0.12 && this.chispas.length < 160) this.chispas.push({ x: ba.x - ba.s * 3, y: y - 30, vx: -ba.s * 8, vy: -14, t: 0, d: 1.1, c: '#c9d4ea', r: 2.6, g: -6, humo: 1 }) }
  }
  fuegos(dt) { // los cohetes del cielo, de fondo
    if (this.fiesta > 0.5 && !this.quieto && (this.sigFuego -= dt) < 0) { this.sigFuego = 1.1 + Math.random() * 0.8; this.revienta(this.piso) }
    if (!this.cielo.length) return; const g = this.g, f = Math.exp(-dt * 2.1); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'
    this.cielo = this.cielo.filter((p) => (p.t += dt) < p.d); for (const p of this.cielo) { p.vx *= f; p.vy = p.vy * f + 26 * dt; p.x += p.vx * dt; p.y += p.vy * dt; g.globalAlpha = 0.75 * (1 - p.t / p.d); g.strokeStyle = p.c; g.lineWidth = 1.7; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * 0.09, p.y - p.vy * 0.09); g.stroke() } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'
  }

  // ——— luces metidas en el suelo ———
  redonda(x, y, s, a, c = '#ffe27a', r = 10.5) { // luz redonda con su letra
    const g = this.g, hace = (on) => this.hecho(`r${s}${c}${on}`, r * 2 + 6, r * 2 + 6, (h) => {
      const q = r + 3; h.fillStyle = '#060a24'; h.beginPath(); h.arc(q, q + 0.8, r + 1.6, 0, TAU); h.fill(); const d = h.createRadialGradient(q - 2, q - 3, 0, q, q, r); d.addColorStop(0, on ? '#fffdf0' : '#4a5aa4'); d.addColorStop(on ? 0.75 : 1, on ? c : '#1c2658'); if (on) d.addColorStop(1, claro(c, -0.2)); h.fillStyle = d; h.beginPath(); h.arc(q, q, r, 0, TAU); h.fill(); h.strokeStyle = on ? '#fffbe0' : 'rgba(160,178,255,.6)'; h.lineWidth = 1.2; h.stroke()
      this.texto(s, q, q + 0.6, 14.5, on ? '#4a2607' : '#aebcf5', null, h)
    })
    this.brillo(x, y + 1, r * 2.6, c, a * 0.75); this.pon(hace(0), x, y); if (a > 0.02) { g.globalAlpha = Math.min(1, a); this.pon(hace(1), x, y); g.globalAlpha = 1 }
  }
  flecha(x, y, giro, c, a) {
    const g = this.g, hace = (on) => this.hecho(`f${c}${on}`, 28, 32, (h) => { h.translate(14, 16); const p = (e) => { h.beginPath(); h.moveTo(0, -13 * e); h.lineTo(11 * e, 1.5 * e); h.lineTo(4.6 * e, 1.5 * e); h.lineTo(4.6 * e, 11 * e); h.lineTo(-4.6 * e, 11 * e); h.lineTo(-4.6 * e, 1.5 * e); h.lineTo(-11 * e, 1.5 * e); h.closePath() }; p(1); h.strokeStyle = '#060a24'; h.lineWidth = 4; h.stroke(); const d = h.createLinearGradient(0, -13, 0, 11); d.addColorStop(0, on ? '#fffdf0' : claro(c, -0.45)); d.addColorStop(1, on ? c : claro(c, -0.68)); h.fillStyle = d; h.fill(); h.strokeStyle = on ? '#fffbe0' : claro(c, -0.15); h.lineWidth = 1.1; h.stroke() })
    this.brillo(x, y, 27, c, a * 0.7); g.save(); g.translate(x, y); g.rotate(giro); this.pon(hace(0), 0, 0); g.globalAlpha = Math.max(0, Math.min(1, a)); this.pon(hace(1), 0, 0); g.restore()
  }
  flechas(l, m, fiesta, t, late) { const pide = m.mision?.k; l.forEach(([x, y, a, c, k], i) => { const es = k && pide === k, g = fiesta && (k === 'torre' || k === 'tragaperras'); this.flecha(x, y, a, es ? '#7dffc0' : c, es ? 0.25 + 0.75 * late(8) : g ? late(8, i) : 0.16 + 0.4 * late(2.6, i)) }) }
  sueloTriana(m, t, dt, late, fiesta) {
    const g = this.g; CARRILES.forEach((c, i) => this.redonda(c.x, c.y + 30, CIFRAS[i], m.cifras[i] ? 1 : 0, '#ffe27a')); this.flechas(FLECHAS, m, fiesta, t, late)
    // el molinillo del carril izquierdo
    { const c = Math.cos(m.molino.a), a = Math.abs(c); g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(18, MOLINO.y + 7, 26, 4); const h = Math.max(2.4, a * 24); g.fillStyle = '#3a0610'; g.fillRect(16, MOLINO.y - h / 2 - 1, 28, h + 2); g.fillStyle = c > 0 ? claro('#ff4d6d', 0.25 - a * 0.25) : claro('#ffd45a', 0.3 - a * 0.3); g.fillRect(17, MOLINO.y - h / 2, 26, h); g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(17, MOLINO.y - h / 2, 26, Math.min(2.4, h / 4)); g.strokeStyle = '#e6edf8'; g.lineWidth = 2.2; g.lineCap = 'round'; g.beginPath(); g.moveTo(14, MOLINO.y); g.lineTo(46, MOLINO.y); g.stroke(); if (Math.abs(m.molino.w) > 3) this.brillo(30, MOLINO.y, 28, '#ff6f91', 0.55) }
    if (!this.ve(390, 760)) return; const juntos = new Set(m.juntos), dentro = new Set(m.topes.map((x) => x.amigo))
    SITIOS.forEach(([x, y], i) => { const on = juntos.has(i), s = (this.salto[i] = Math.max(0, this.salto[i] - dt * 1.4)), u = s > 0 && s <= 1 ? Math.sin(s * Math.PI) : 0; if (on) this.brillo(x, y, 24, '#ffc93a', 0.55 + u * 0.4); else if (dentro.has(i)) this.brillo(x, y, 20, '#5ad1ff', 0.25 + 0.4 * late(3.2, i)); this.pon(this.cara(i, 27, on ? 'happy' : 'idle', !on), x, y - u * 16, 1 + u * 0.35) })
    // el centro: por cuánto se multiplica y cuántos van
    const mu = m.por, e = this.latido = Math.max(0, (this.latido || 0) - dt * 3); if (mu !== this.mu) { this.mu = mu; this.latido = 1 }
    if (mu > 1) { const c = m.doble > 0 ? '#ff6f91' : '#8affc8'; this.brillo(196, 466, 62, c, 0.3 + 0.3 * late(5)); this.texto(`x${mu}`, 196, 464, 44 * (1 + e * 0.3), m.doble > 0 ? '#ffc4d0' : '#c9ffe6', '#0a1236'); if (m.doble > 0) this.texto(`${Math.ceil(m.doble)} s`, 196, 494, 16, '#fff', '#0a1236') } else { this.brillo(196, 466, 44, '#ffc93a', 0.3); if (lista(this.im.pinita)) g.drawImage(this.im.pinita, 171, 440, 50, 50); this.texto(`${m.juntos.length} de ${AMIGOS}`, 196, 501, 15, '#ffe9a8', '#0a1236') }
    if (m.salva > 0 && !m.enMuelle) { const a = m.salva < 2.5 ? late(11) : 1; this.brillo(196, 724, 58, '#8affc8', a * 0.5); if (lista(this.im.flota)) { g.globalAlpha = 0.25 + 0.75 * a; g.save(); g.translate(196, 722 + Math.sin(t * 2.4) * 2); g.rotate(Math.sin(t * 1.3) * 0.12); g.drawImage(this.im.flota, -23, -23, 46, 46); g.restore() } this.texto('A SALVO', 196, 723, 14, '#c9ffe6', '#0a1236'); g.globalAlpha = 1 }
  }
  sueloFeria(m, t, late) {
    const saca = m.bolas.some((b) => (b.muelle && !b.auto) || b.sale) && !m.multi
    OLE.forEach((c, i) => { const busca = saca && m.objetivo === i; this.redonda(c.x, c.y, GRITO[i], m.ole[i] ? 1 : busca ? late(7) : 0, busca ? '#8affc8' : '#ffe27a'); if (busca) this.flecha(c.x, c.y + 34, 0, '#7dffc0', 0.3 + 0.7 * late(7)) }); this.flechas(FLECHAS_F, m, 0, t, late)
    FAROLES.forEach((f, i) => {
      const on = m.faroles[i] || m.feria > 0 ? 1 : 0, c = FAROL[i], g = this.g, hace = (v) => this.hecho(`farol${i}${v}`, 36, 42, (h) => { h.fillStyle = 'rgba(0,0,0,.4)'; h.beginPath(); h.ellipse(21, 25, 14, 15, 0, 0, TAU); h.fill(); const d = h.createRadialGradient(16, 17, 1, 18, 21, 15); d.addColorStop(0, v ? '#fffbe0' : '#6a5080'); d.addColorStop(0.5, v ? c : '#45305a'); d.addColorStop(1, v ? claro(c, -0.2) : '#2a1a3c'); h.fillStyle = d; h.beginPath(); h.ellipse(18, 21, 14, 15, 0, 0, TAU); h.fill(); h.strokeStyle = '#2a0d1a'; h.lineWidth = 1.4; h.stroke(); h.strokeStyle = v ? 'rgba(255,255,255,.6)' : 'rgba(255,255,255,.2)'; h.lineWidth = 1; for (const y of [13, 21, 29]) { h.beginPath(); h.ellipse(18, y - 1, y === 21 ? 14 : 11.5, 2.2, 0, 0, Math.PI); h.stroke() } h.fillStyle = v ? '#ffe9a0' : '#a08a5a'; h.beginPath(); h.roundRect(11.500, 3.500, 13, 4, 1.5); h.roundRect(11.500, 34.500, 13, 4, 1.5); h.fill() })
      if (on) this.brillo(f.x, f.y, 38, c, 0.62 + 0.24 * late(m.feria > 0 ? 6 : 1.5, i * 1.3)); this.pon(hace(on), f.x, f.y); this.texto(f.l, f.x, f.y + 0.500, 18, on ? '#fff' : '#d8c4e4', '#2a0d12'); void g
    })
    if (this.carteles?.tapa) return
    if (m.feria > 0) { this.brillo(196, 470 - ALTO, 56, '#ff6f91', 0.25 + 0.25 * late(5)); this.texto(`FERIA x2: ${Math.ceil(m.feria)} s`, 196, 468 - ALTO, 20, '#ffe27a', '#4a1238') } else if (m.por > 1) this.texto(`x${m.por}`, 196, 470 - ALTO, 32, '#c9ffe6', '#0a1236')
  }

  // ——— Triana: dianas, letras, ??? y las caras ———
  piezasTriana(m, t, dt, late) {
    const g = this.g; if (m.barco) this.barco(m.barco, t, late)
    if (m.malo) { // ??? sale de detrás de las letras, con un foco encima
      this.sale = Math.min(1, this.sale + dt * 2.6); const s = this.sale, sube = s < 1 ? 1 - (1 - s) ** 3 + Math.sin(s * Math.PI) * 0.18 : 1, d = Math.max(0, m.malo.daño), x = m.malo.x + (d ? Math.sin(t * 60) * 4 * d : 0), y = JEFE.y
      g.globalCompositeOperation = 'lighter'; const c = g.createLinearGradient(0, 120, 0, y + 30); c.addColorStop(0, 'rgba(255,60,40,0)'); c.addColorStop(1, `rgba(255,70,50,${0.2 * s})`); g.fillStyle = c; g.beginPath(); g.moveTo(x - 8, 110); g.lineTo(x + 8, 110); g.lineTo(x + 50, y + 30); g.lineTo(x - 50, y + 30); g.fill(); g.globalCompositeOperation = 'source-over'
      this.brillo(x, y, 78, '#ff3a2a', 0.3 + 0.18 * late(3) + d * 0.4); g.fillStyle = 'rgba(0,0,0,.55)'; g.beginPath(); g.ellipse(x + 4, y + 28, 32, 9, 0, 0, TAU); g.fill()
      if (lista(this.im.malo)) { g.save(); g.translate(x, y + 31); g.scale(0.94, 0.94); g.rotate(Math.sin(t * 2.3) * 0.05); g.scale((1 + d * 0.14) * (1 + 0.02 * Math.sin(t * 3)), sube * (1 - d * 0.16)); g.drawImage(this.im.malo, -42, -75, 84, 77); if (d > 0.3) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = d * 0.5; g.drawImage(this.im.malo, -42, -75, 84, 77) } g.restore() }
      for (let i = 0; i < JEFE.vidas; i++) { const on = i < m.malo.vidas; g.fillStyle = '#1a0410'; g.beginPath(); g.arc(x - 21 + i * 14, y + 40, 6, 0, TAU); g.fill(); g.fillStyle = on ? '#ff4a3a' : '#4a1a28'; g.beginPath(); g.arc(x - 21 + i * 14, y + 40, 4.4, 0, TAU); g.fill(); if (on) { g.fillStyle = '#ffd0c8'; g.beginPath(); g.arc(x - 22.4 + i * 14, y + 38.5, 1.5, 0, TAU); g.fill() } }
    }
    if (this.ve(310, 380)) LETRAS.forEach((l, i) => { // las letras suben y bajan por su ranura
      const u = (this.cae[i] += ((m.letras[i] ? 1 : 0) - this.cae[i]) * Math.min(1, dt * 17)); if (u < 0.5) this.brillo(l.x, l.y + 18, 18, '#ffc93a', 0.55 * (1 - u))
      if (u > 0.03) { const s = this.hecho(`letra${i}`, 24, 32, (h) => { h.fillStyle = '#5a3203'; h.beginPath(); h.roundRect(1, 4, 22, 28, 3); h.fill(); const d = h.createLinearGradient(0, 0, 0, 27); d.addColorStop(0, '#fff6c0'); d.addColorStop(0.35, '#ffd254'); d.addColorStop(1, '#d98c14'); h.fillStyle = d; h.beginPath(); h.roundRect(1, 1, 22, 26, 3); h.fill(); h.strokeStyle = '#7a4a05'; h.lineWidth = 1.2; h.stroke(); h.fillStyle = 'rgba(255,255,255,.75)'; h.fillRect(3.5, 2.6, 17, 1.8); this.texto(l.l, 12, 14.8, 19, '#a5122c', null, h) }), v = 32 * Math.min(1, u); g.drawImage(s, 0, 0, s.width, (s.height * v) / 32, l.x - 12, l.y + 4 - v, 24, v) }
      this.texto(l.l, l.x, l.y + 18, 15, u > 0.5 ? '#9fb0f0' : '#ffe27a', '#0a1236')
    })
    m.topes.forEach((p, i) => { // los topes, con la cara de alguien del grupo
      const { x, y } = TOPES[i], l = (this.topeL[i] = Math.max(0, this.topeL[i] - dt * 4.2)), q = p.amigo, e = 1 + Math.sin(l * Math.PI) * 0.16; this.brillo(x, y, 50 + l * 26, NEON[i], 0.34 + l * 0.6)
      this.pon(this.hecho(`tope${i}`, 70, 74, (h) => {
        const cx = 35, c = TAPA[i], aro = (r, dy, f) => { h.fillStyle = f; h.beginPath(); h.arc(cx, 34 + dy, r, 0, TAU); h.fill() }, v = (a, b, r) => { const d = h.createLinearGradient(0, 34 - r, 0, 34 + r); d.addColorStop(0, a); d.addColorStop(1, b); return d }
        aro(29, 5, '#2a1404'); aro(29, 2, v('#ffe9a0', '#9a6208', 29)); aro(26.5, 0, v('#fffdf4', '#d8c8a8', 26)); for (let j = 0; j < 12; j++) { const a = ((j + 0.5) / 12) * TAU; h.fillStyle = c; h.beginPath(); h.arc(cx + Math.cos(a) * 24.3, 34 + Math.sin(a) * 24.3, 1.9, 0, TAU); h.fill() } aro(22, 0, v(claro(c, 0.25), claro(c, -0.45), 22))
      }), x, y + 1, 1 + l * 0.05)
      if (q != null) this.pon(this.cara(q, 41, l > 0.05 ? 'happy' : 'idle'), x, y - 2, e); else if (lista(this.im.pinita)) g.drawImage(this.im.pinita, x - 20 * e, y - 22 * e, 40 * e, 40 * e)
      if (q != null) { g.lineCap = 'butt'; for (let j = 0; j < GOLPES; j++) { const a = -Math.PI / 2 + (j / GOLPES) * TAU, on = j < p.golpes; g.lineWidth = on ? 4 : 3; g.strokeStyle = on ? '#7dffc0' : 'rgba(10,18,54,.6)'; g.beginPath(); g.arc(x, y, 24.3, a + 0.09, a + TAU / GOLPES - 0.09); g.stroke() } g.lineCap = 'round' }
    })
  }
  dianas(m) { // las dos dianas de los lados, que ponen la red
    DIANAS.forEach((d, i) => { const on = m.dianas[i] || m.red ? 1 : 0, l = i ? -1 : 1; if (on) this.brillo(d.x, d.y, 30, '#8affc8', 0.7); this.pon(this.hecho(`diana${i}${on}`, 18, 48, (h) => { h.translate(9, 24); h.fillStyle = '#04251a'; h.beginPath(); h.roundRect(-4 - 2 * l, -18, 9, 40, 3); h.fill(); const d = h.createLinearGradient(-4, 0, 5, 0); d.addColorStop(0, on ? '#effff6' : '#35c98c'); d.addColorStop(1, on ? '#8affc8' : '#0f7a50'); h.fillStyle = d; h.beginPath(); h.roundRect(-4, -20, 8, 38, 3); h.fill(); h.fillStyle = '#fff'; for (const y of [-9, 8]) { h.beginPath(); h.arc(0, y, 1.7, 0, TAU); h.fill() } }), d.x + 3.5 * l, d.y) })
  }
  coches(m, dt) { // coches de choque, cada uno con alguien al volante
    const g = this.g
    m.coches.forEach((c, i) => {
      const l = Math.max(0, c.luz), e = 1 + Math.sin(Math.min(1, l) * Math.PI) * 0.14, v = this.cocheX[i] == null || !dt ? 0 : (c.x - this.cocheX[i]) / dt; this.cocheX[i] = c.x; const a = Math.max(-0.14, Math.min(0.14, v * 0.0016)); this.brillo(c.x, c.y, 38 + l * 24, CARROS[i], 0.2 + l * 0.7)
      g.save(); g.translate(c.x, c.y); g.rotate(a); g.strokeStyle = '#3a2a4a'; g.lineWidth = 3.2; g.beginPath(); g.moveTo(12, -4); g.lineTo(15, -25); g.stroke(); g.strokeStyle = '#eef2fa'; g.lineWidth = 1.5; g.stroke()
      this.pon(this.hecho(`coche${i}`, 56, 54, (h) => { const q = CARROS[i], s = h.createRadialGradient(32, 37, 4, 32, 37, 24); s.addColorStop(0, 'rgba(0,0,0,.6)'); s.addColorStop(1, 'rgba(0,0,0,0)'); h.fillStyle = s; h.fillRect(6, 12, 50, 42); h.fillStyle = '#120c18'; h.beginPath(); h.arc(28, 27, 20.5, 0, TAU); h.fill(); h.strokeStyle = 'rgba(255,255,255,.35)'; h.lineWidth = 1.4; h.beginPath(); h.arc(28, 27, 19, 3.6, 5.6); h.stroke(); const d = h.createLinearGradient(0, 9, 0, 44); d.addColorStop(0, claro(q, 0.45)); d.addColorStop(0.45, q); d.addColorStop(1, claro(q, -0.45)); h.fillStyle = d; h.beginPath(); h.arc(28, 26, 17, 0, TAU); h.fill(); h.fillStyle = 'rgba(255,255,255,.5)'; h.beginPath(); h.ellipse(28, 13.5, 9, 2.6, 0, 0, TAU); h.fill() }), 0, 0, e)
      this.pon(this.cara(c.amigo, 26, l > 0.05 ? 'happy' : 'idle'), 0, -3, e)
      this.pon(this.hecho(`morro${i}`, 46, 20, (h) => { const q = CARROS[i], d = h.createLinearGradient(0, 2, 0, 15); d.addColorStop(0, claro(q, 0.5)); d.addColorStop(0.5, q); d.addColorStop(1, claro(q, -0.4)); h.fillStyle = d; h.strokeStyle = '#1a1020'; h.lineWidth = 1.5; h.beginPath(); h.roundRect(4, 2, 38, 13, 6.5); h.fill(); h.stroke(); for (const x of [10.5, 35.5]) { h.fillStyle = '#fffbe0'; h.beginPath(); h.arc(x, 8.5, 3.2, 0, TAU); h.fill(); h.strokeStyle = '#7a5a10'; h.lineWidth = 0.8; h.stroke() } h.fillStyle = '#1a1020'; h.beginPath(); h.roundRect(17, 7, 12, 4, 2); h.fill() }), 0, 14, e)
      g.restore(); this.brillo(c.x + 15, c.y - 26, 8 + l * 12, '#ffe9a0', 0.8)
    })
  }

  // ——— lo que va por encima de la bola ———
  techoFeria(m, dt, t, late) {
    const g = this.g, { x, y, r, cabinas } = NORIA, a0 = m.noria.a, dentro = m.bolas.some((b) => b.noria), v = this.vel
    this.brillo(x, y, 76, '#ff8fd0', dentro ? 0.42 + 0.14 * late(5) : 0.18); g.save(); g.translate(x, y); g.rotate(-a0)
    this.pon(this.hecho('rueda', 112, 112, (h) => { h.translate(56, 56); h.lineCap = 'round'; for (const [z, c] of [[6, '#2a0d12'], [3.4, '#d9b27a'], [1.4, '#fffaf0']]) { h.strokeStyle = c; h.lineWidth = z; for (const q of [r, r * 0.55]) { h.beginPath(); h.arc(0, 0, q, 0, TAU); h.stroke() } h.beginPath(); for (let i = 0; i < cabinas; i++) { const a = (i / cabinas) * TAU; h.moveTo(0, 0); h.lineTo(Math.cos(a) * r, Math.sin(a) * r) } h.stroke() } }), 0, 0)
    for (let i = 0; i < 16; i++) { const a = ((i + 0.5) / 16) * TAU, u = ((i - v * 1.1) % 4 + 4) % 4, l = Math.max(0, 1 - Math.abs(u - 1)), px = Math.cos(a) * r, py = Math.sin(a) * r; g.fillStyle = l > 0.3 ? '#fffbe0' : CABINAS[i % 4]; g.beginPath(); g.arc(px, py, 2.5, 0, TAU); g.fill(); this.brillo(px, py, 10, CABINAS[i % 4], 0.3 + 0.7 * l) } g.restore()
    for (const b of m.bolas) if (b.noria) this.bola(b, dt)
    for (let i = 0; i < cabinas; i++) { const a = (i / cabinas) * TAU - a0, u = x + Math.cos(a) * r, w = y + Math.sin(a) * r, q = (i * 2 + 1) % AMIGOS, s = Math.sin(t * 1.9 + i) * 0.1; if (m.bolas.some((b) => b.noria && Math.hypot(b.x - u, b.y - w) < 13)) continue; g.save(); g.translate(u, w - 6); g.rotate(s); this.pon(this.cara(q, 18, 'happy'), 0, 5); this.pon(this.hecho(`cab${i % 4}`, 24, 30, (h) => { const c = CABINAS[i % 4], d = h.createLinearGradient(0, 17, 0, 29); d.addColorStop(0, claro(c, 0.25)); d.addColorStop(1, claro(c, -0.35)); h.strokeStyle = '#2a0d12'; h.lineWidth = 1.3; h.beginPath(); h.moveTo(3, 18); h.lineTo(21, 18); h.quadraticCurveTo(20.5, 28.5, 12, 28.5); h.quadraticCurveTo(3.5, 28.5, 3, 18); h.fillStyle = d; h.fill(); h.stroke(); h.fillStyle = c; h.beginPath(); h.moveTo(1, 7); h.quadraticCurveTo(12, -4, 23, 7); h.closePath(); h.fill(); h.stroke(); h.beginPath(); h.moveTo(3.5, 7); h.lineTo(3.5, 18); h.moveTo(20.5, 7); h.lineTo(20.5, 18); h.stroke() }), 0, 2); g.restore() }
    this.remache(g, x, y, 10); if (lista(this.im.pinita)) g.drawImage(this.im.pinita, x - 8, y - 8, 16, 16)
    // la caseta, con los rebujitos que lleva
    this.brillo(CASETA.x, CASETA.y + 2, 34, '#ffc97a', 0.5 + 0.1 * late(1.6)); if (lista(this.im.caseta)) g.drawImage(this.im.caseta, CASETA.x - 35, CASETA.y - 88, 70, 110)
    for (let i = 0; i < 3; i++) { const on = i < m.enCaseta ? 1 : 0, px = CASETA.x - 14 + i * 14, py = CASETA.y - 22; if (on) this.brillo(px, py, 15, '#8affc8', 0.7); g.fillStyle = on ? '#8affc8' : '#5a2a34'; g.strokeStyle = '#2a0d12'; g.lineWidth = 1.5; g.beginPath(); g.arc(px, py, 5, 0, TAU); g.fill(); g.stroke(); g.fillStyle = on ? '#fff' : 'rgba(255,255,255,.25)'; g.beginPath(); g.arc(px - 1.5, py - 1.7, 1.4, 0, TAU); g.fill() }
    // el martillo: la bola sube por el tubo y arriba está la campana
    const M = MARTILLO, sube = m.bolas.find((b) => b.golpe != null); this.toque = Math.max(0, this.toque - dt * 1.1)
    if (lista(this.im.martillo)) g.drawImage(this.im.martillo, M.x - 35, M.y - 174, 70, 200)
    const mide = sube ? Math.max(m.marca, sube.golpe / M.largo) : m.marca; for (let i = 0; i < 10; i++) { const on = mide * 10 > i || (!sube && !m.marca && Math.floor(t * 5) % 14 === i), c = i > 7 ? '#ff4d6d' : i > 4 ? '#ffd45a' : '#8affc8'; g.fillStyle = on ? c : '#24305e'; g.beginPath(); g.roundRect(M.x - 4, M.y - 14 - i * 12, 8, 8, 2); g.fill(); if (on) this.brillo(M.x, M.y - 10 - i * 12, 15, c, 0.55) }
    if (sube) this.bola(sube, dt)
    this.campana(M.x, M.y - 172, 1, Math.sin(t * 26) * 0.34 * this.toque, this.toque)
  }
  campana(x, y, e, giro, a) { const g = this.g; this.brillo(x, y + 6 * e, (34 + a * 26) * e, '#ffd45a', 0.22 + a * 0.7); g.save(); g.translate(x, y - 10 * e); g.rotate(giro); g.scale(e, e); this.pon(this.hecho('camp', 40, 44, (h) => { h.translate(20, 14); h.strokeStyle = '#2a0d12'; h.lineWidth = 1.9; h.fillStyle = '#8a5206'; h.beginPath(); h.arc(0, 26.5, 3.8, 0, TAU); h.fill(); h.stroke(); const d = h.createLinearGradient(-14, 0, 14, 0); d.addColorStop(0, '#c98510'); d.addColorStop(0.35, '#fff0a8'); d.addColorStop(0.7, '#f2ae2a'); d.addColorStop(1, '#a8680a'); h.fillStyle = d; h.beginPath(); h.moveTo(-15, 24); h.quadraticCurveTo(-10, 20, -10, 11); h.arc(0, 10, 10, Math.PI, 0); h.quadraticCurveTo(10, 20, 15, 24); h.closePath(); h.fill(); h.stroke(); h.beginPath(); h.arc(0, -2.5, 3, 0, TAU); h.fill(); h.stroke() }), 0, 8); g.restore() }
  techoTriana(m, dt, t, late, fiesta) {
    const g = this.g; if (lista(this.im.torre)) g.drawImage(this.im.torre, TORRE.x - 45, 107, 90, 230)
    this.repica = Math.max(0, (this.repica || 0) - dt * 0.7); const sube = m.bolas.find((b) => b.via === 'torre' && b.rail != null && b.rail < 230); this.brillo(TORRE.x, 180, 34, '#ffd98a', 0.34 + this.repica * 0.4)
    VENTANAS.forEach(([x, y], i) => { const cerca = sube ? Math.max(0, 1 - Math.abs(sube.y - y) / 34) : 0, a = Math.max(0.22 + 0.1 * late(1.1, i), cerca, fiesta * late(7, -i)); g.fillStyle = '#4a230c'; const arco = (e) => { g.beginPath(); g.moveTo(x - 4.6 * e, y + 8 * e); g.lineTo(x - 4.6 * e, y - 3); g.arc(x, y - 3, 4.6 * e, Math.PI, 0); g.lineTo(x + 4.6 * e, y + 8 * e); g.fill() }; arco(1.2); g.globalAlpha = a; g.fillStyle = '#fff0a8'; arco(1); g.globalAlpha = 1; this.brillo(x, y, 28, '#ffc93a', a * 0.85) })
    this.tragap(m, dt, fiesta, late)
  }
  tragap(m, dt, fiesta, late) {
    const g = this.g, q = this.gira; if (q) q.t += dt; const X = 256, Y = 189, baja = q && q.t < 0.55 ? Math.sin((q.t / 0.55) * Math.PI) : 0
    { g.lineCap = 'round'; for (const [w, c] of [[5.5, '#3d0611'], [3, '#dfe6f2']]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(X + 71, Y + 82); g.lineTo(X + 79, Y + 82); g.lineTo(X + 80 + baja * 3, Y + 60 + baja * 26); g.stroke() } g.fillStyle = '#3d0611'; g.beginPath(); g.arc(X + 80 + baja * 3, Y + 57 + baja * 30, 6, 0, TAU); g.fill(); g.fillStyle = '#ff3a5f'; g.beginPath(); g.arc(X + 80 + baja * 3, Y + 56.5 + baja * 30, 4.8, 0, TAU); g.fill(); g.fillStyle = '#ffd0d8'; g.beginPath(); g.arc(X + 78.5 + baja * 3, Y + 55 + baja * 30, 1.6, 0, TAU); g.fill() } // la palanca
    if (q) this.brillo(301, 250, 60, '#ffd45a', 0.45); if (lista(this.im.maquina)) g.drawImage(this.im.maquina, X, Y, 90, 150)
    g.save(); g.beginPath(); g.rect(279, 248 - 0, 44, 26); g.clip()
    RODILLOS.forEach(([x, y], i) => { // tres rodillos que giran de verdad y se van parando
      const fin = 0.75 + i * 0.4, s = 13.5, pon = (k, v, a) => { g.globalAlpha = a; if (k === 'amigo') this.pon(this.cara(m.topes.find((z) => z.amigo != null)?.amigo ?? 0, 13, 'happy'), x, y + 9 + v); else if (k === 'video') { g.fillStyle = '#7a3fe0'; BICHO.forEach((f, j) => [...f].forEach((z, n) => z === '1' && g.fillRect(x - 5.4 + n * 1.2, y + 4.8 + j * 1.2 + v, 1.3, 1.3))) } else if (lista(this.im[ICONO[k]])) g.drawImage(this.im[ICONO[k]], x - s / 2, y + 9 - s / 2 + v, s, s); g.globalAlpha = 1 }
      if (!q || q.t > fin) { const u = q ? q.t - fin : 9; pon(q ? q.k : this.reposo[i], u < 0.3 ? Math.sin(u * 21) * 3 * (1 - u / 0.3) : 0, 1) } else { const p = q.t * 9 + i * 2.3, n = Math.floor(p), r = p - n; pon(TIRA[n % 7], (r - 0.5) * 22 - 0, 0.55); pon(TIRA[(n + 1) % 7], (r - 1.5) * 22, 0.55) }
    }); g.restore()
    if (q && q.t > 3) { this.reposo = [q.k, q.k, q.k]; this.gira = null }
    const v = this.vel; for (let i = 0; i < 7; i++) { const a = Math.PI + (i / 6) * Math.PI, u = ((i - v * (q ? 1.6 : 0.8)) % 3 + 3) % 3, l = Math.max(0, 1 - Math.abs(u - 1)), x = 301 + Math.cos(a) * 24, y = 229 + Math.sin(a) * 26; g.fillStyle = l > 0.4 ? '#fffbe0' : '#c98a1c'; g.beginPath(); g.arc(x, y, 2.2, 0, TAU); g.fill(); this.brillo(x, y, 10, '#ffc93a', 0.25 + 0.75 * l) }
    this.texto('SUERTE', 301, 291, 9.800, q || fiesta ? '#fff6c8' : '#ffc4d0')
  }
  bombillas(arriba, abajo) { // corren por los dos arcos; cada una se enciende y se apaga poco a poco
    const g = this.g, v = this.vel, off = this.hecho('bomb0', 10, 10, (h) => { h.fillStyle = '#3a2004'; h.beginPath(); h.arc(5, 5.6, 4, 0, TAU); h.fill(); h.fillStyle = '#c98f22'; h.beginPath(); h.arc(5, 5, 3.3, 0, TAU); h.fill(); h.fillStyle = '#ffe9a0'; h.beginPath(); h.arc(4, 4, 1.1, 0, TAU); h.fill() }), on = this.hecho('bomb1', 10, 10, (h) => { h.fillStyle = '#fffbe0'; h.beginPath(); h.arc(5, 5, 3.6, 0, TAU); h.fill() })
    BOMBILLAS.forEach((l, j) => { if (j ? !abajo : !arriba) return; l.forEach(([x, y], i) => { if (!this.ve(y - 14, y + 14)) return; const u = ((i - v * 0.8) % 4 + 4) % 4, a = Math.max(0, 1 - Math.abs(u - 1)); this.pon(off, x, y); if (a > 0.05) { g.globalAlpha = a; this.pon(on, x, y); g.globalAlpha = 1 } this.brillo(x, y, 14, '#ffc93a', 0.22 + 0.7 * a) }) })
  }
  rampa(l, i0, cristal = 'rgba(180,215,255,.13)') {
    const v = l.slice(i0), x0 = Math.min(...v.map((p) => p[0])) - 22, y0 = Math.min(...v.map((p) => p[1])) - 22, ww = Math.max(...v.map((p) => p[0])) + 30 - x0, hh = Math.max(...v.map((p) => p[1])) + 30 - y0
    const s = this.hecho(`rampa${i0}`, ww, hh, (g) => {
      g.translate(-x0, -y0); g.lineCap = 'round'; const eje = () => { g.beginPath(); for (let i = i0; i < l.length; i++) g[i === i0 ? 'moveTo' : 'lineTo'](l[i][0], l[i][1]) }, borde = (o) => { g.beginPath(); for (let i = i0; i < l.length - 1; i++) { const [x, y] = l[i], [u, v] = l[i + 1], n = Math.hypot(u - x, v - y) || 1; g[i === i0 ? 'moveTo' : 'lineTo'](x - ((v - y) / n) * o, y + ((u - x) / n) * o) } }
      this.da(g, (q) => { q.lineWidth = 14; q.beginPath(); for (let i = i0; i < l.length; i++) q[i === i0 ? 'moveTo' : 'lineTo'](l[i][0], l[i][1]); q.stroke() }, 8, 9, 7, 0.3); eje(); g.strokeStyle = cristal; g.lineWidth = 17; g.stroke(); g.strokeStyle = 'rgba(255,255,255,.1)'; g.lineWidth = 6; g.stroke()
      for (let i = i0 + 6; i < l.length - 2; i += 9) { const [x, y] = l[i], [u, v] = l[i + 1], n = Math.hypot(u - x, v - y) || 1, a = ((v - y) / n) * 9, b = ((u - x) / n) * 9; for (const [w, c] of [[3, '#2a3355'], [1.4, '#aebbd8']]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x - a, y + b); g.quadraticCurveTo(x, y + 5, x + a, y - b); g.stroke() } }
      for (const o of [-8, 8]) for (const [w, c] of [[4.4, '#232c50'], [2.6, '#9fb0d4'], [1.1, '#ffffff']]) { borde(o); g.strokeStyle = c; g.lineWidth = w; g.stroke() }
    }); this.g.drawImage(s, x0, y0, ww, hh)
  }

  // ——— chispas, monedas, papelillos, ondas y puntos que suben ———
  suelto(dt) {
    const g = this.g; this.ondas = this.ondas.filter((p) => (p.t += dt * 2.6) < 1); g.globalCompositeOperation = 'lighter'; for (const p of this.ondas) { const u = 1 - (1 - p.t) ** 2; g.globalAlpha = p.a * (1 - p.t) * 0.85; g.strokeStyle = p.c; g.lineWidth = 5 * (1 - p.t) + 0.6; g.beginPath(); g.arc(p.x, p.y, p.r + u * 34, 0, TAU); g.stroke() }
    this.chispas = this.chispas.filter((p) => (p.t += dt) < p.d); g.lineCap = 'round'
    for (const p of this.chispas) { p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; const u = p.t / p.d; if (p.humo) { g.globalAlpha = 0.16 * (1 - u); g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, p.r + u * 5, 0, TAU); g.fill(); continue } g.globalAlpha = 1 - u * u; g.strokeStyle = p.c; g.lineWidth = p.r * 2 * (1 - u * 0.5); g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * 0.028, p.y - p.vy * 0.028); g.stroke() }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'
    this.monedas = this.monedas.filter((p) => (p.t += dt) < 1.5); for (const p of this.monedas) { p.vy += 720 * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (lista(this.im.pinita)) { const w = 19 * Math.abs(Math.cos(p.a + p.t * 8)) + 2; g.drawImage(this.im.pinita, p.x - w / 2, p.y - 9.5, w, 19) } }
    this.papeles = this.papeles.filter((p) => (p.t += dt) < 6 && p.y < this.vista + this.va + 10); for (const p of this.papeles) { p.y += p.v * dt; p.x += Math.sin(p.t * 2.6 + p.a) * 34 * dt; g.save(); g.translate(p.x, p.y); g.rotate(p.a + p.t * 1.4); g.scale(1, Math.cos(p.t * p.w * 0.7 + p.a)); g.fillStyle = p.c; g.fillRect(-3, -2.2, 6, 4.4); g.restore() }
    this.textos = this.textos.filter((p) => (p.t += dt) < 1); for (const p of this.textos) { const e = p.t < 0.14 ? 0.5 + (p.t / 0.14) * 0.75 : p.t < 0.24 ? 1.25 - ((p.t - 0.14) / 0.1) * 0.25 : 1; g.globalAlpha = Math.min(1, (1 - p.t) * 3.4); this.texto(p.s, p.x, p.y - (1 - (1 - p.t) ** 2) * 34, (p.g ? 25 : 16) * (this.quieto ? 1 : e), p.c || '#fff3b8', '#0a1236') } g.globalAlpha = 1
  }
  texto(s, x, y, tam, color, borde, g = this.g) {
    g.font = `${tam}px ${LETRA}`; g.textAlign = 'center'; g.textBaseline = 'middle'
    if (borde) { g.lineJoin = 'round'; g.lineWidth = Math.max(3, tam * 0.22); g.strokeStyle = borde; g.strokeText(s, x, y) }
    g.fillStyle = color; g.fillText(s, x, y)
  }

  // ——— la bola, las palas y el muelle ———
  bola(b, dt) {
    const g = this.g, r = R * 1.27; let q = this.bolas.get(b.id); if (!q) { this.bolas.set(b.id, (q = { l: [], s: new Rodante() })); if (this.bolas.size > 10) this.bolas.delete(this.bolas.keys().next().value) }
    const l = q.l, u = l[l.length - 1]; if (dt > 0) { if (u) { const dx = b.x - u[0], dy = b.y - u[1]; if (Math.hypot(dx, dy) > 90) l.length = 0; else q.s.rueda(dx / R, dy / R) } l.push([b.x, b.y, this.t]); while (l.length > 1 && this.t - l[0][2] > 0.15) l.shift() }
    if (l.length > 2 && Math.hypot(b.x - l[0][0], b.y - l[0][1]) > 26) { g.lineCap = 'round'; g.globalCompositeOperation = 'lighter'; g.strokeStyle = this.tipo.luz; for (let i = 1; i < l.length; i++) { const e = i / l.length; g.globalAlpha = e * e * 0.3; g.lineWidth = r * 1.9 * (0.3 + 0.7 * e); g.beginPath(); g.moveTo(l[i - 1][0], l[i - 1][1]); g.lineTo(l[i][0], l[i][1]); g.stroke() } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over' }
    this.brillo(b.x, b.y, r + 10, this.tipo.luz, 0.5); g.fillStyle = 'rgba(6,4,18,.85)'; g.beginPath(); g.arc(b.x, b.y, r + 1, 0, TAU); g.fill(); g.drawImage(q.s.dibuja(this.tipo), b.x - r, b.y - r, r * 2, r * 2)
  }
  pala(p) {
    const L = p.l, g = this.g, s = this.hecho(`pala${L}`, 100, 46, (h) => {
      const f = (dy, c, m = 0) => { h.fillStyle = c; h.beginPath(); h.arc(18, 19 + dy, 11.5 - m, Math.PI / 2, Math.PI * 1.5); h.lineTo(18 + L, 19 + dy - 7.5 + m); h.arc(18 + L, 19 + dy, 7.5 - m, -Math.PI / 2, Math.PI / 2); h.closePath(); h.fill() }, v = (a, b, c) => { const d = h.createLinearGradient(0, 8, 0, 30); d.addColorStop(0, a); d.addColorStop(0.5, b); d.addColorStop(1, c); return d }
      f(5.5, '#1c0208'); f(3.5, '#6a0a1c'); f(0, v('#ff7a92', '#e02345', '#a30f2c')); f(-0.5, v('#fff8d0', '#ffcf4a', '#c98510'), 3.4); f(-1, v('#fffdf0', '#ffe9a0', '#f2b838'), 5.4); this.remache(h, 18, 18, 4.4); h.fillStyle = 'rgba(255,255,255,.8)'; h.beginPath(); h.roundRect(24, 12.4, L - 12, 1.6, 1); h.fill()
    }), a0 = (p.va ??= p.a), da = p.a - a0; p.va = p.a
    const puesta = (x, y, f) => { g.save(); g.translate(x, y); g.scale(p.lado, 1); g.rotate(p.a); f(); g.restore() }
    puesta(p.x + 5, p.y + 11, () => { g.fillStyle = 'rgba(0,0,0,.4)'; g.beginPath(); g.ellipse(L / 2, 0, L / 2 + 10, 9.5, 0, 0, TAU); g.fill() })
    if (Math.abs(da) > 0.06) { g.save(); g.translate(p.x, p.y); g.scale(p.lado, 1); g.globalCompositeOperation = 'lighter'; g.fillStyle = 'rgba(255,214,120,.22)'; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, L + 7, Math.min(a0, p.a), Math.max(a0, p.a)); g.closePath(); g.fill(); g.restore() } // el barrido
    puesta(p.x, p.y, () => g.drawImage(s, -18, -19, 100, 46))
  }
  muelle(m, t) {
    const g = this.g, y = 700 + m.tirador * 32, n = 7, tira = m.tirador; g.lineCap = 'round'; for (const [c, w] of [['#141a34', 6], ['#8f9fc4', 3.4], ['#ffffff', 1.2]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (let i = 0; i <= n * 2; i++) g[i ? 'lineTo' : 'moveTo'](392 + (i % 2 ? 8 : -8), y + 8 + ((752 - y) * i) / (n * 2)); g.stroke() }
    g.fillStyle = '#4a0614'; g.beginPath(); g.roundRect(380.500, y + 1, 23, 10, 3); g.fill(); g.fillStyle = '#e02345'; g.beginPath(); g.roundRect(380.500, y - 1, 23, 8, 3); g.fill(); g.fillStyle = '#ffb0be'; g.fillRect(383, y, 18, 1.8)
    if (tira > 0) { const c = tira > 0.85 ? '#ff6a5a' : tira > 0.5 ? '#ffe27a' : '#8affc8'; this.brillo(392, y, 30 + tira * 20, c, 0.3 + tira * 0.5); for (let i = 0; i < 12; i++) { const on = tira * 12 > i; g.fillStyle = on ? ['#8affc8', '#ffe27a', '#ff6a5a'][Math.floor(i / 4)] : 'rgba(255,255,255,.14)'; g.beginPath(); g.roundRect(381.500, 660 - i * 15, 21, 10, 3); g.globalAlpha = on ? 0.95 : 1; g.fill() } g.globalAlpha = 1 }
  }
}
