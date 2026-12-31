// Pinta la mesa de Piñaball en un canvas. No decide nada: mira la mesa (mesa.js) y pone luces, chispas y carteles con lo que esta avisa.
import { ARCO, AMIGOS, BOLAS, CARRILES, CIFRAS, DIANAS, GOLPES, GOMAS, H, JEFE, LARGO, LETRAS, MOLINO, PAREDES, R, RAIL, TOPES, TORRE, W, enRail } from './mesa.js'
import { FONDO, GIRALDA, MAQUINA, RODILLOS, VENTANAS } from './arte.js'
import { MALO, PINITA, simboloSrc } from '../tiendaArt'

const TAU = Math.PI * 2, LETRA = "'Lilita', system-ui, sans-serif"
const foto = (src) => { const i = new Image(); i.src = src; return i }
const lista = (i) => i && i.complete && i.naturalWidth > 0
const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c }
const miles = (n) => n.toLocaleString('es-ES')
export const ICONO = { mil: 'pina', diezmil: 'estrella', multi: 'campana', doble: 'regalo', salva: 'bonus', amigo: null }
export const DICE = { mil: '+5.000', diezmil: '+10.000', multi: '¡Otra bola!', doble: '¡Todo vale doble!', salva: '¡Bola a salvo!', amigo: '¡Un amigo más!' }
// El óvalo con los 14 del grupo: se encienden según se van juntando
const SITIOS = Array.from({ length: AMIGOS }, (_, i) => { const a = -Math.PI / 2 + (i / AMIGOS) * TAU; return [196 + Math.cos(a) * 88, 470 + Math.sin(a) * 58] })
const FLECHAS = [[30, 352, 0, '#5ad1ff'], [103, 376, -0.32, '#ffc93a'], [289, 376, 0.32, '#ff6f91'], [362, 352, 0, '#5ad1ff']]
const BOMBILLAS = Array.from({ length: 34 }, (_, i) => { const a = Math.PI + (i / 33) * Math.PI; return [ARCO.x + Math.cos(a) * 203, ARCO.y + Math.sin(a) * 203] })

export class Pintor {
  constructor(canvas, caras, quieto = false) { // caras: [{ idle, happy }] de los 14, en orden
    this.c = canvas; this.g = canvas.getContext('2d'); this.quieto = quieto
    this.caras = caras.map((x) => ({ idle: foto(x.idle), happy: foto(x.happy || x.idle) }))
    this.im = { fondo: foto(FONDO), torre: foto(GIRALDA), maquina: foto(MAQUINA), malo: foto(MALO), pinita: foto(PINITA) }
    for (const k of new Set(Object.values(ICONO).filter(Boolean))) this.im[k] = foto(simboloSrc(k))
    this.memo = {}; this.brillos = {}
    this.limpia()
  }
  limpia() {
    this.t = 0; this.chispas = []; this.textos = []; this.cartel = null; this.tiembla = 0; this.flash = 0; this.colas = new Map(); this.sale = 0; this.bate = LETRAS.map(() => 0); this.luz = {}; this.monedas = []; this.gira = null
  }
  listo() { return Promise.all([document.fonts?.load(`20px ${LETRA}`).catch(() => {}), ...[...Object.values(this.im), ...this.caras.flatMap((x) => [x.idle, x.happy])].map((i) => (i.decode ? i.decode().catch(() => {}) : null))]).then(() => { this.memo = {}; this.fijo = null }) }
  medida(w, h, dpr) { // cabe entera, sin deformarse
    const e = Math.min(w / W, h / H), k = e * dpr
    this.c.style.width = `${W * e}px`; this.c.style.height = `${H * e}px`; this.c.width = Math.round(W * k); this.c.height = Math.round(H * k)
    this.k = k; this.memo = {}; this.brillos = {}; this.fijo = null
  }

  // Una vez y se guarda: lo que no se mueve
  cose() {
    const k = this.k, c = lienzo(W * k, H * k), g = c.getContext('2d'); g.scale(k, k)
    if (lista(this.im.fondo)) g.drawImage(this.im.fondo, 0, 0, W, H)
    g.save(); g.globalAlpha = 0.9; g.fillStyle = '#ffcf4a'; g.font = `17px ${LETRA}`; g.textAlign = 'center'
    g.translate(66, 733); g.rotate(0.05); g.fillText('PIÑA', 0, 0); g.restore()
    g.save(); g.globalAlpha = 0.9; g.fillStyle = '#ffcf4a'; g.font = `17px ${LETRA}`; g.textAlign = 'center'; g.translate(328, 733); g.rotate(-0.05); g.fillText('BALL', 0, 0); g.restore()
    // carriles: huecos de las letras tumbadas
    g.fillStyle = 'rgba(0,0,0,.55)'; for (const l of LETRAS) g.fillRect(l.x - 10, l.y - 3, 20, 6)
    // sombras de las paredes
    g.save(); g.translate(5, 9); g.strokeStyle = 'rgba(0,0,0,.38)'; g.lineCap = 'round'; g.lineWidth = 7; this.trazos(g); g.restore()
    this.fijo = c
    // y lo que va por encima de la bola: paredes con su canto y el arco
    const d = lienzo(W * k, H * k), q = d.getContext('2d'); q.scale(k, k); q.lineCap = 'round'; q.lineJoin = 'round'
    for (const [dy, color, w] of [[4, '#5c3a08', 7], [2, '#9a6410', 7], [0, '#f2b52e', 6.5], [-0.8, '#fff0b0', 2.4]]) { q.save(); q.translate(0, dy); q.strokeStyle = color; q.lineWidth = w; this.trazos(q); q.restore() }
    for (const [w, color] of [[9, '#5c3a08'], [6.5, '#f2b52e'], [2, '#fff0b0']]) { q.strokeStyle = color; q.lineWidth = w; q.beginPath(); q.arc(ARCO.x, ARCO.y, ARCO.r + 1.5, Math.PI, TAU); q.stroke() }
    // gomas triangulares
    for (const [a, b, e] of GOMAS) {
      const cx = (a[0] + b[0] + e[0]) / 3, cy = (a[1] + b[1] + e[1]) / 3
      const tri = (m, dy = 0) => { q.beginPath(); [a, b, e].forEach(([x, y], i) => q[i ? 'lineTo' : 'moveTo'](cx + (x - cx) * m, cy + (y - cy) * m + dy)); q.closePath() }
      q.fillStyle = '#4a0614'; tri(1, 5); q.fill(); q.fillStyle = '#d3163c'; tri(1); q.fill(); q.strokeStyle = '#fff4e0'; q.lineWidth = 4.5; q.stroke(); q.fillStyle = '#ff6f8f'; tri(0.5, -1); q.fill()
    }
    this.sobre = d
  }
  trazos(g) {
    g.beginPath()
    for (const s of PAREDES) { if (s.oculta) continue; const [x, y] = s.a, [u, v] = s.b; if (x === 406) continue; g.moveTo(x, y); g.lineTo(u, v) }
    g.stroke()
  }
  hecho(id, w, h, f) { // dibujos pequeños ya cocinados al tamaño del móvil
    return (this.memo[id] ||= (() => { const c = lienzo(w * this.k, h * this.k), g = c.getContext('2d'); g.scale(this.k, this.k); f(g); return Object.assign(c, { w, h }) })())
  }
  pon(s, x, y, e = 1) { this.g.drawImage(s, x - (s.w * e) / 2, y - (s.h * e) / 2, s.w * e, s.h * e) }
  brillo(x, y, r, color, a = 1) {
    if (a <= 0.02) return
    const s = (this.brillos[color] ||= (() => { const c = lienzo(96, 96), g = c.getContext('2d'), d = g.createRadialGradient(48, 48, 0, 48, 48, 48); d.addColorStop(0, color); d.addColorStop(0.35, `${color}88`); d.addColorStop(1, `${color}00`); g.fillStyle = d; g.fillRect(0, 0, 96, 96); return c })())
    const g = this.g; g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.min(1, a); g.drawImage(s, x - r, y - r, r * 2, r * 2); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'
  }
  cara(q, d, mood, apagada) { // en redondo, como los avatares de la app
    const i = this.caras[q]?.[mood]
    return this.hecho(`c${q}${d}${mood}${apagada ? 1 : 0}${lista(i) ? 1 : 0}`, d, d, (g) => {
      const r = d / 2; g.beginPath(); g.arc(r, r, r - 0.5, 0, TAU); g.fillStyle = apagada ? '#26315c' : '#ffe9c4'; g.fill(); g.save(); g.clip()
      if (lista(i)) { if (apagada) { g.globalAlpha = 0.3 } g.drawImage(i, -d * 0.14, -d * 0.07, d * 1.28, d * 1.28) }
      g.restore(); g.lineWidth = d > 30 ? 2.4 : 1.6; g.strokeStyle = apagada ? 'rgba(160,180,255,.45)' : '#ffd45a'; g.stroke()
    })
  }

  evento(q, d, m) {
    const punto = (n, x, y, grande) => n && this.textos.push({ s: miles(n), x: Math.max(40, Math.min(350, x)), y, t: 0, g: grande })
    const lluvia = (x, y, n, v, colores) => { if (this.quieto) n = Math.ceil(n / 4); for (let i = 0; i < n && this.chispas.length < 160; i++) { const a = Math.random() * TAU, u = v * (0.3 + Math.random()); this.chispas.push({ x, y, vx: Math.cos(a) * u, vy: Math.sin(a) * u - v * 0.3, t: 0, d: 0.35 + Math.random() * 0.4, c: colores[i % colores.length], r: 1.2 + Math.random() * 2 }) } }
    const cartel = (s, sub, dura = 1.5, color = '#ffd45a') => { this.cartel = { s, sub, t: 0, dura, color } }
    const oro = ['#ffd45a', '#fff', '#ff9a3c'], golpe = (f) => { if (!this.quieto) this.tiembla = Math.max(this.tiembla, f) }
    if (q === 'tope') { golpe(1.6); lluvia(d.x, d.y, 5, 130, oro); if (m.doble > 0 || m.mult > 1 || Math.random() < 0.34) punto(d.n, d.x, d.y - 12) }
    else if (q === 'goma') { golpe(1); lluvia(d.x, d.y, 3, 90, ['#ff8fa8', '#fff']) }
    else if (q === 'pared') { if (d.f > 420) lluvia(d.x, d.y, 2, 70, ['#cfe4ff']) }
    else if (q === 'letra') { this.bate[d.i] = 1; punto(d.n, d.x, d.y + 20); lluvia(d.x, d.y, 6, 110, oro) }
    else if (q === 'malo') { cartel('¡Es «???»!', 'Dale hasta que suelte el saco', 2, '#ff6a5a'); this.sale = 0; golpe(4); this.flash = 0.5 }
    else if (q === 'daño') { punto(d.n, d.x, d.y, true); golpe(4); lluvia(d.x, d.y, 14, 190, ['#ff4a3a', '#ffd45a', '#fff']) }
    else if (q === 'vencido') { cartel('¡A la calle!', `«???» suelta ${miles(d.n)}`, 2.2); golpe(9); this.flash = 0.8; lluvia(d.x, d.y, 40, 300, ['#ffd45a', '#ff4a3a', '#fff', '#5ad1ff']); this.tira(d.x, d.y, 12) }
    else if (q === 'multi') { if (this.cartel?.t < 0.6) this.cartel.sub = '¡Multibola!'; else cartel('¡Multibola!', 'La Giralda y la tragaperras dan el gordo', 2, '#5ad1ff') }
    else if (q === 'amigo') { cartel(`${m.nombre?.(d.quien) || ''}`, d.van < AMIGOS ? `Ya sois ${d.van} para la foto` : '¡Estáis todos!', 1.4); punto(d.n, d.x, d.y - 26, true); lluvia(d.x, d.y, 20, 210, oro); this.tira(d.x, d.y, 4) }
    else if (q === 'foto') { cartel('¡Foto de grupo!', `Los catorce: ${miles(d.n)}`, 3); this.flash = 1; golpe(8); this.tira(196, 470, 22) }
    else if (q === 'torre') { cartel(d.k > 1 ? `¡Giralda x${d.k}!` : '¡A la Giralda!', miles(d.n), 1.3); lluvia(d.x, d.y - 50, 16, 160, oro) }
    else if (q === 'gordo') { cartel('¡El gordo!', miles(d.n), 1.6, '#ff8fd0'); this.flash = 0.5; golpe(5); this.tira(d.x, d.y, 8) }
    else if (q === 'tragaperras') { this.gira = { k: d.k, t: 0 } }
    else if (q === 'premio') { cartel(DICE[d.k], d.k === 'doble' ? 'Durante 20 segundos' : d.k === 'salva' ? 'Si se cuela, vuelve' : 'Premio de la tragaperras', 1.7, '#ff8fa8'); lluvia(d.x, d.y, 18, 170, oro) }
    else if (q === 'carril') punto(d.n, d.x, d.y + 26)
    else if (q === 'mult') { cartel(`¡2027! Todo x${d.m}`, d.m < 3 ? 'Hasta que se cuele la bola' : 'Es lo máximo', 1.6, '#8affc8') }
    else if (q === 'punteria') { cartel('¡Puntería!', miles(d.n), 1.3) }
    else if (q === 'orbita') { punto(d.n, d.x < 200 ? 60 : 330, d.y, true) }
    else if (q === 'diana') { lluvia(d.x, d.y, 6, 110, ['#8affc8', '#fff']) }
    else if (q === 'salvabolas') cartel('Red puesta', 'Si se cuela, vuelve', 1.2, '#8affc8')
    else if (q === 'salvada') { cartel('¡Salvada!', 'Don Piña te la devuelve', 1.2, '#8affc8') }
    else if (q === 'pierde') { cartel(d.quedan ? 'Se coló' : 'Se acabó', d.bonus ? `Por amigos y torres: ${miles(d.bonus)}` : d.quedan ? `Te ${d.quedan === 1 ? 'queda 1 bola' : `quedan ${d.quedan} bolas`}` : '', 1.8, '#ff9a8a') }
    else if (q === 'bola') { this.colas.clear(); cartel(`Bola ${d.n} de ${BOLAS}`, 'Mantén pulsado y suelta', 1.8) }
    else if (q === 'escupe') lluvia(d.x, d.y, 8, 120, oro)
  }
  tira(x, y, n) { if (this.quieto) return; for (let i = 0; i < n; i++) this.monedas.push({ x, y, vx: (Math.random() - 0.5) * 320, vy: -160 - Math.random() * 260, t: 0, a: Math.random() * 6 }) }

  pinta(m, dt) {
    const g = this.g, k = this.k
    if (!k) return
    if (!this.fijo) this.cose()
    this.t += dt; const t = this.t, late = (v = 5, f = 0) => 0.5 + 0.5 * Math.sin(t * v + f), fiesta = m.multi && !m.enMuelle ? 1 : 0
    this.tiembla = Math.max(0, this.tiembla - dt * 26); this.flash = Math.max(0, this.flash - dt * 2.4)
    g.setTransform(k, 0, 0, k, 0, 0); g.drawImage(this.fijo, 0, 0, W, H)
    g.save(); if (this.tiembla) g.translate((Math.random() - 0.5) * this.tiembla, (Math.random() - 0.5) * this.tiembla)

    // luces del suelo
    CARRILES.forEach((c, i) => {
      const on = m.cifras[i], busca = m.bolas.some((b) => b.muelle && !b.auto) && m.objetivo === i, a = on ? 1 : busca ? late(9) : 0
      this.brillo(c.x, c.y + 32, 24, busca ? '#8affc8' : '#ffc93a', a * 0.8)
      g.fillStyle = a > 0.5 ? (busca ? '#8affc8' : '#ffe27a') : '#26315c'; g.beginPath(); g.arc(c.x, c.y + 30, 10, 0, TAU); g.fill(); g.strokeStyle = '#0a1236'; g.lineWidth = 1.6; g.stroke()
      this.texto(CIFRAS[i], c.x, c.y + 30.5, 14, a > 0.5 ? '#4a2607' : '#93a5e6')
    })
    FLECHAS.forEach(([x, y, a, c], i) => {
      const on = i === 1 || i === 2 ? (fiesta ? late(12, i) : 0.35 + 0.4 * late(3, i)) : 0.2 + 0.3 * late(3, i)
      this.brillo(x, y, 24, c, on * 0.7); g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, -13); g.lineTo(10, 2); g.lineTo(4, 2); g.lineTo(4, 11); g.lineTo(-4, 11); g.lineTo(-4, 2); g.lineTo(-10, 2); g.closePath()
      g.fillStyle = c; g.globalAlpha = 0.3 + 0.7 * on; g.fill(); g.globalAlpha = 1; g.strokeStyle = '#0a1236'; g.lineWidth = 1.4; g.stroke(); g.restore()
    })
    const juntos = new Set(m.juntos), dentro = new Set(m.topes.map((x) => x.amigo))
    SITIOS.forEach(([x, y], i) => {
      const on = juntos.has(i)
      if (on) this.brillo(x, y, 22, '#ffc93a', 0.65); else if (dentro.has(i)) this.brillo(x, y, 18, '#5ad1ff', 0.5 * late(4, i))
      this.pon(this.cara(i, 25, on ? 'happy' : 'idle', !on), x, y)
    })
    // el centro: por cuánto se multiplica y quién sale
    g.save(); g.globalAlpha = 0.92; const mu = m.mult * (m.doble > 0 ? 2 : 1); if (mu > 1) { this.brillo(196, 466, 58, m.doble > 0 ? '#ff6f91' : '#8affc8', 0.35 + 0.35 * late(6)); this.texto(`x${mu}`, 196, 464, 40, m.doble > 0 ? '#ffb3c4' : '#b9ffe0', '#0a1236'); if (m.doble > 0) this.texto(`${Math.ceil(m.doble)} s`, 196, 491, 15, '#fff', '#0a1236') } else { if (lista(this.im.pinita)) g.drawImage(this.im.pinita, 172, 440, 48, 48); this.texto(`${m.juntos.length} de ${AMIGOS}`, 196, 499, 14, '#ffe9a8', '#0a1236') } g.restore()
    if (m.salva > 0 && !m.enMuelle) { const a = m.salva < 2.5 ? late(16) : 1; this.brillo(196, 722, 60, '#8affc8', a * 0.6); g.globalAlpha = 0.35 + 0.65 * a; this.texto('A SALVO', 196, 722, 15, '#b9ffe0', '#0a1236'); g.globalAlpha = 1 }
    // molinillo del carril izquierdo
    { const c = Math.cos(m.molino.a); g.fillStyle = '#0008'; g.fillRect(17, MOLINO.y + 4, 26, 3); g.fillStyle = c > 0 ? '#ff5a78' : '#ffe27a'; g.fillRect(17, MOLINO.y - Math.abs(c) * 11, 26, Math.max(2, Math.abs(c) * 22)); g.strokeStyle = '#e6edf8'; g.lineWidth = 2; g.beginPath(); g.moveTo(14, MOLINO.y); g.lineTo(46, MOLINO.y); g.stroke(); if (Math.abs(m.molino.w) > 3) this.brillo(30, MOLINO.y, 26, '#ff6f91', 0.6) }

    // sombras de las bolas
    g.fillStyle = 'rgba(0,0,0,.4)'; for (const b of m.bolas) if (b.hoyo == null) { const e = b.rail != null ? 9 : 4; g.beginPath(); g.ellipse(b.x + e, b.y + e + 3, R, R * 0.8, 0, 0, TAU); g.fill() }

    DIANAS.forEach((d, i) => { const on = m.dianas[i] || m.red, l = i ? -1 : 1; if (on) this.brillo(d.x, d.y, 26, '#8affc8', 0.8); g.fillStyle = '#0a3a2a'; g.fillRect(d.x - 2 * l - 3, d.y - 17, 7, 36); g.fillStyle = on ? '#b9ffe0' : '#1fa872'; g.fillRect(d.x - 3, d.y - 19, 6, 35); g.fillStyle = '#ffffff90'; g.fillRect(d.x - 3, d.y - 19, 6, 3) })

    // las letras y quien sale de detrás
    if (m.malo) {
      this.sale = Math.min(1, this.sale + dt * 3); const s = this.sale, sube = s < 1 ? 1 - (1 - s) ** 3 + Math.sin(s * Math.PI) * 0.18 : 1, d = Math.max(0, m.malo.daño), x = m.malo.x + (d ? Math.sin(t * 60) * 5 * d : 0), y = JEFE.y
      this.brillo(x, y, 70, '#ff3a2a', 0.35 + 0.25 * late(5) + d * 0.5); g.fillStyle = '#0009'; g.beginPath(); g.ellipse(x + 4, y + 22, 30, 9, 0, 0, TAU); g.fill()
      if (lista(this.im.malo)) { g.save(); g.translate(x, y + 26); g.scale(1 + d * 0.12, sube * (1 - d * 0.14)); g.drawImage(this.im.malo, -38, -68, 76, 70); if (d > 0.4) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = d * 0.6; g.drawImage(this.im.malo, -38, -68, 76, 70) } g.restore() }
      for (let i = 0; i < JEFE.vidas; i++) { g.fillStyle = i < m.malo.vidas ? '#ff4a3a' : '#3a1420'; g.strokeStyle = '#fff'; g.lineWidth = 1.2; g.beginPath(); g.arc(x - 18 + i * 12, y + 36, 4, 0, TAU); g.fill(); g.stroke() }
    }
    LETRAS.forEach((l, i) => {
      this.bate[i] = Math.max(0, this.bate[i] - dt * 5); const arriba = m.letras[i]
      if (arriba) { g.fillStyle = '#7a4a05'; g.fillRect(l.x - 10, l.y - 4, 20, 9); g.fillStyle = '#ffcf4a'; g.fillRect(l.x - 10, l.y - 23, 20, 22); g.fillStyle = '#fff3b0'; g.fillRect(l.x - 10, l.y - 23, 20, 3); this.texto(l.l, l.x, l.y - 10.500, 17, '#a5122c') } else { this.brillo(l.x, l.y + 16, 18, '#ffc93a', 0.5 + this.bate[i]); }
      this.texto(l.l, l.x, l.y + 17, 14, arriba ? '#7f8fd0' : '#ffe27a')
    })

    // topes con las caras
    m.topes.forEach((p, i) => {
      const { x, y } = TOPES[i], l = Math.max(0, p.luz), q = p.amigo, e = 1 + l * 0.14
      this.brillo(x, y, 46 + l * 26, ['#ff6f91', '#5ad1ff', '#ffc93a'][i], 0.3 + l * 0.9)
      this.pon(this.hecho(`tope${i}`, 62, 68, (h) => { const c = ['#d3163c', '#1673b8', '#e08a10'][i]; h.fillStyle = '#0007'; h.beginPath(); h.ellipse(36, 41, 26, 25, 0, 0, TAU); h.fill(); h.fillStyle = '#4a2a06'; h.beginPath(); h.arc(31, 36, 25, 0, TAU); h.fill(); h.fillStyle = '#f7f1e0'; h.beginPath(); h.arc(31, 33, 25, 0, TAU); h.fill(); h.fillStyle = c; h.beginPath(); h.arc(31, 32, 22.5, 0, TAU); h.fill() }), x, y + 2)
      if (q != null) this.pon(this.cara(q, 40, l > 0.05 ? 'happy' : 'idle'), x, y - 2, e); else if (lista(this.im.pinita)) g.drawImage(this.im.pinita, x - 20 * e, y - 22 * e, 40 * e, 40 * e)
      if (q != null) { g.lineWidth = 3; g.lineCap = 'butt'; for (let j = 0; j < GOLPES; j++) { const a = -Math.PI / 2 + (j / GOLPES) * TAU; g.strokeStyle = j < p.golpes ? '#8affc8' : 'rgba(10,18,54,.55)'; g.beginPath(); g.arc(x, y, 23.5, a + 0.09, a + TAU / GOLPES - 0.09); g.stroke() } g.lineCap = 'round' }
    })

    for (const b of m.bolas) if (b.rail == null && b.hoyo == null) this.bola(b, dt)
    g.drawImage(this.sobre, 0, 0, W, H)
    GOMAS.forEach(([a, , c], i) => { if (m.gomas[i] > 0) { this.brillo((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, 58, '#ff8fa8', m.gomas[i]); g.strokeStyle = '#fff'; g.lineWidth = 5; g.beginPath(); g.moveTo(...a); g.quadraticCurveTo((a[0] + c[0]) / 2 + (i ? -1 : 1) * 7 * m.gomas[i], (a[1] + c[1]) / 2, ...c); g.stroke() } })
    for (const p of m.palas) this.pala(p)
    this.muelle(m)

    // la rampa que baja de la Giralda, con la bola encima
    g.lineCap = 'round'; g.lineJoin = 'round'
    for (const [w, c] of [[17, 'rgba(180,215,255,.13)'], [0, '']]) if (w) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); RAIL.forEach(([x, y], i) => { if (i > 28) g[i === 29 ? 'moveTo' : 'lineTo'](x, y) }); g.stroke() }
    for (const o of [-8, 8]) { g.beginPath(); for (let i = 29; i < RAIL.length - 1; i++) { const [x, y] = RAIL[i], [u, v] = RAIL[i + 1], n = Math.hypot(u - x, v - y) || 1; g[i === 29 ? 'moveTo' : 'lineTo'](x - ((v - y) / n) * o, y + ((u - x) / n) * o) } g.strokeStyle = '#42507a'; g.lineWidth = 3.4; g.stroke(); g.strokeStyle = '#e6edf8'; g.lineWidth = 1.5; g.stroke() }
    for (const b of m.bolas) if (b.rail != null && b.rail > 175) this.bola(b, dt)
    if (lista(this.im.torre)) g.drawImage(this.im.torre, TORRE.x - 45, 107, 90, 230)
    const sube = m.bolas.find((b) => b.rail != null && b.rail < 230)
    VENTANAS.forEach(([x, y]) => { const cerca = sube ? Math.max(0, 1 - Math.abs(sube.y - y) / 30) : 0, a = Math.max(cerca, fiesta * late(12, y)); g.fillStyle = a > 0.3 ? '#fff3b0' : '#4a230c'; g.beginPath(); g.moveTo(x - 4, y + 7); g.lineTo(x - 4, y - 3); g.arc(x, y - 3, 4, Math.PI, 0); g.lineTo(x + 4, y + 7); g.fill(); this.brillo(x, y, 26, '#ffc93a', a) })
    this.tragap(m, dt, fiesta, late)
    BOMBILLAS.forEach(([x, y], i) => { const on = fiesta || this.flash ? (i + Math.floor(t * 14)) % 3 === 0 : (i + Math.floor(t * 3)) % 4 === 0; g.fillStyle = on ? '#fff6c8' : '#b8862a'; g.beginPath(); g.arc(x, y, 2.7, 0, TAU); g.fill(); if (on) this.brillo(x, y, 11, '#ffc93a', 0.8) })

    // chispas, monedas y puntos que suben
    this.chispas = this.chispas.filter((p) => (p.t += dt) < p.d); g.globalCompositeOperation = 'lighter'
    for (const p of this.chispas) { p.vy += 420 * dt; p.x += p.vx * dt; p.y += p.vy * dt; g.globalAlpha = 1 - p.t / p.d; g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, p.r, 0, TAU); g.fill() }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'
    this.monedas = this.monedas.filter((p) => (p.t += dt) < 1.5); for (const p of this.monedas) { p.vy += 720 * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (lista(this.im.pinita)) { const w = 18 * Math.abs(Math.cos(p.a + p.t * 9)) + 2; g.drawImage(this.im.pinita, p.x - w / 2, p.y - 9, w, 18) } }
    this.textos = this.textos.filter((p) => (p.t += dt) < 0.95); for (const p of this.textos) { g.globalAlpha = Math.min(1, (0.95 - p.t) * 3); this.texto(p.s, p.x, p.y - p.t * 34, p.g ? 22 : 15, '#fff6c8', '#0a1236') } g.globalAlpha = 1
    g.restore()
    if (this.flash) { g.fillStyle = `rgba(255,240,190,${this.flash * 0.3})`; g.fillRect(0, 0, W, H) }
    this.letrero(dt)
  }
  texto(s, x, y, tam, color, borde) {
    const g = this.g; g.font = `${tam}px ${LETRA}`; g.textAlign = 'center'; g.textBaseline = 'middle'
    if (borde) { g.lineJoin = 'round'; g.lineWidth = Math.max(3, tam * 0.2); g.strokeStyle = borde; g.strokeText(s, x, y) }
    g.fillStyle = color; g.fillText(s, x, y)
  }
  letrero(dt) {
    const c = this.cartel
    if (!c || (c.t += dt) > c.dura) return (this.cartel = null)
    const g = this.g, e = this.quieto ? 1 : c.t < 0.16 ? 0.6 + (c.t / 0.16) * 0.5 : c.t < 0.24 ? 1.1 - ((c.t - 0.16) / 0.08) * 0.1 : 1
    g.save(); g.globalAlpha = Math.min(1, (c.dura - c.t) * 5); g.translate(196, 398); g.scale(e, e); g.font = `38px ${LETRA}`; const a = Math.min(1, 330 / g.measureText(c.s).width)
    this.texto(c.s, 0, 0, 38 * a, c.color, '#0a1236'); if (c.sub) { g.font = `17px ${LETRA}`; this.texto(c.sub, 0, 29, 17 * Math.min(1, 330 / g.measureText(c.sub).width), '#fff', '#0a1236') } g.restore()
  }
  bola(b, dt) {
    const g = this.g; let l = this.colas.get(b.id); if (!l) this.colas.set(b.id, (l = []))
    l.push([b.x, b.y]); if (l.length > 9) l.shift(); if (this.colas.size > 12) this.colas.delete(this.colas.keys().next().value)
    if (Math.hypot(b.x - l[0][0], b.y - l[0][1]) > 40 && Math.hypot(b.x - l[0][0], b.y - l[0][1]) < 260) l.forEach(([x, y], i) => { g.globalAlpha = (i / l.length) * 0.22; g.fillStyle = '#cfe4ff'; g.beginPath(); g.arc(x, y, R * (0.4 + (0.6 * i) / l.length), 0, TAU); g.fill() })
    g.globalAlpha = 1
    this.pon(this.hecho('bola', 22, 22, (h) => { const c = h.createRadialGradient(8, 7, 0.5, 11, 11, R + 1); c.addColorStop(0, '#fff'); c.addColorStop(0.25, '#e8eef8'); c.addColorStop(0.6, '#8d9bb8'); c.addColorStop(0.85, '#38425f'); c.addColorStop(1, '#7f8fb5'); h.fillStyle = c; h.beginPath(); h.arc(11, 11, R, 0, TAU); h.fill(); h.strokeStyle = 'rgba(255,190,90,.55)'; h.lineWidth = 1.4; h.beginPath(); h.arc(11, 11, R - 2, 0.5, 2.3); h.stroke(); h.fillStyle = '#fff'; h.beginPath(); h.ellipse(8, 7.4, 2.6, 1.8, -0.6, 0, TAU); h.fill() }), b.x, b.y)
  }
  pala(p) {
    const s = this.hecho('pala', 96, 44, (h) => {
      const f = (dy, c, m = 0) => { h.fillStyle = c; h.beginPath(); h.arc(16, 18 + dy, 10.5 - m, Math.PI / 2, Math.PI * 1.5); h.lineTo(16 + LARGO, 18 + dy - 7 + m); h.arc(16 + LARGO, 18 + dy, 7 - m, -Math.PI / 2, Math.PI / 2); h.closePath(); h.fill() }
      f(5, '#3a0610'); f(3, '#7a0d20'); f(0, '#e02345'); f(-0.5, '#ffcf4a', 3.2); f(-1.2, '#ffe9a0', 5); h.fillStyle = '#7a4a05'; h.beginPath(); h.arc(16, 17, 3.4, 0, TAU); h.fill(); h.fillStyle = '#fff3b0'; h.beginPath(); h.arc(15, 16, 1.4, 0, TAU); h.fill()
    }), g = this.g
    g.save(); g.translate(p.x + 5, p.y + 10); g.scale(p.lado, 1); g.rotate(p.a); g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(LARGO / 2, 0, LARGO / 2 + 9, 9, 0, 0, TAU); g.fill(); g.restore()
    g.save(); g.translate(p.x, p.y); g.scale(p.lado, 1); g.rotate(p.a); g.drawImage(s, -16, -18, 96, 44); g.restore()
  }
  muelle(m) {
    const g = this.g, y = 700 + m.tirador * 32, n = 7
    g.strokeStyle = '#42507a'; g.lineWidth = 4; for (const [c, w] of [['#2a3355', 4.5], ['#dfe6f2', 2.2]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (let i = 0; i <= n * 2; i++) g[i ? 'lineTo' : 'moveTo'](392 + (i % 2 ? 8 : -8), y + 6 + ((752 - y) * i) / (n * 2)); g.stroke() }
    g.fillStyle = '#7a0d20'; g.fillRect(381, y + 3, 22, 7); g.fillStyle = '#e02345'; g.fillRect(381, y, 22, 6); g.fillStyle = '#ff9aac'; g.fillRect(381, y, 22, 2)
    if (m.tirador > 0) { for (let i = 0; i < 12; i++) { const on = m.tirador * 12 > i; g.fillStyle = on ? ['#8affc8', '#ffe27a', '#ff6a5a'][Math.floor(i / 4)] : 'rgba(255,255,255,.14)'; g.fillRect(382, 660 - i * 15, 4, 11) } }
  }
  tragap(m, dt, fiesta, late) {
    const g = this.g
    if (lista(this.im.maquina)) g.drawImage(this.im.maquina, 256, 189, 90, 150)
    const q = this.gira; if (q) q.t += dt
    RODILLOS.forEach(([x, y], i) => {
      const ks = Object.keys(ICONO), para = q ? q.t > 0.7 + i * 0.45 : true, k = q ? (para ? q.k : ks[Math.floor(q.t * 18 + i * 2) % ks.length]) : ['mil', 'multi', 'diezmil'][i], s = 13.5
      const dy = para ? 0 : ((q.t * 18 + i * 2) % 1) * 10 - 5
      if (k === 'amigo') this.pon(this.cara(m.topes.find((z) => z.amigo != null)?.amigo ?? 0, 13, 'happy'), x, y + dy); else if (lista(this.im[ICONO[k]])) g.drawImage(this.im[ICONO[k]], x - s / 2, y - s / 2 + dy, s, s)
    })
    if (q && q.t > 3) this.gira = null
    for (let i = 0; i < 7; i++) { const a = Math.PI + (i / 6) * Math.PI, on = q || fiesta ? late(14, i * 1.7) > 0.5 : (i + Math.floor(this.t * 3)) % 3 === 0, x = 301 + Math.cos(a) * 24, y = 229 + Math.sin(a) * 26; g.fillStyle = on ? '#fff6c8' : '#a5700f'; g.beginPath(); g.arc(x, y, 2, 0, TAU); g.fill(); if (on) this.brillo(x, y, 9, '#ffc93a', 0.8) }
    this.texto('SUERTE', 301, 291, 9.500, q || fiesta ? '#fff6c8' : '#ffb3c4')
    if (q) this.brillo(301, 252, 46, '#ff6f91', 0.4 * late(12))
  }
}
