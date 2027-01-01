// Lo que se cuenta encima de la mesa en 2D: los letreros grandes de cada jugada y el minijuego, en una tele que baja del techo.
import { crupierSrc } from '../crupier'
import { MALO } from '../tiendaArt'
import { AMIGOS, BOLAS, GRITO, VIDEO } from './mesa.js'

const TAU = Math.PI * 2, LETRA = "'Lilita', system-ui, sans-serif", ORO = '#ffd45a', VERDE = '#8affc8', AZUL = '#7fe0ff', ROSA = '#ff8fd0', ROJO = '#ff6a5a'
const miles = (n) => n.toLocaleString('es-ES'), lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c }
const foto = (src) => { const i = new Image(); i.src = src; return i }, lista = (i) => i && i.complete && i.naturalWidth > 0
const tinta = (c, u) => { const v = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)); return `rgb(${v.map((x) => Math.round(u > 0 ? x + (255 - x) * u : x * (1 + u))).join()})` }
const borde = (u, a, b, r) => { // un punto del borde de un rectángulo de esquinas redondas, de medio ancho a y medio alto b
  const h = 2 * (a - r), v = 2 * (b - r), c = (Math.PI / 2) * r; let l = u * (2 * h + 2 * v + 4 * c)
  for (const [largo, x, y, dx, dy, cx, cy, g] of [[h, r - a, -b, 1, 0, a - r, r - b, -1], [v, a, r - b, 0, 1, a - r, b - r, 0], [h, a - r, b, -1, 0, r - a, b - r, 1], [v, -a, b - r, 0, -1, r - a, r - b, 2]]) { if (l < largo) return [x + dx * l, y + dy * l]; l -= largo; if (l < c) { const q = (g + l / c) * (Math.PI / 2); return [cx + Math.cos(q) * r, cy + Math.sin(q) * r] } l -= c }
  return [r - a, -b]
}
const elastico = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.exp(-6.5 * t) * Math.cos(t * 11)), ele = (n) => (GRITO[n] === '!' ? 'exclamación' : GRITO[n])

// [letrero, lo de debajo, segundos, color, importancia]. Con importancia 4 o más, salen rayos detrás. Mientras se lee uno gordo, los pequeños no lo tapan
const DICE = {
  bola: (d, m) => [d.n >= BOLAS && !m.extra ? '¡Última bola!' : `Bola ${d.n} de ${BOLAS}`, `Apunta a la ${ele(m.objetivo)}`, 2.2, ORO, 2],
  malo: () => ['¡Es «???»!', 'Dale hasta que suelte el saco', 2, ROJO, 5],
  vencido: (d) => ['¡A la calle!', `«???» suelta ${miles(d.n)}`, 2.2, ORO, 5],
  multi: (d, m, c) => (c.hay && c.hay.t < 0.6 ? null : ['¡Multibola!', 'La Giralda y la tragaperras dan el gordo', 2, AZUL, 4]),
  amigo: (d, m) => [m.nombre?.(d.quien) || '¡Uno más!', d.van < AMIGOS ? `En la foto: ${d.van} de ${AMIGOS}` : '¡Estáis todos!', 1.5, VERDE, 3, d.quien],
  foto: (d) => ['¡Foto de grupo!', `Los catorce: ${miles(d.n)}`, 3, ORO, 6],
  torre: (d) => [d.k > 1 ? `¡Giralda x${d.k}!` : '¡A la Giralda!', miles(d.n), 1.3, ORO, 2],
  gordo: (d) => ['¡El gordo!', miles(d.n), 1.7, ROSA, 4],
  premio: (d) => [{ mil: '+5.000', diezmil: '+10.000', multi: '¡Otra bola!', doble: '¡Todo vale doble!', salva: '¡Bola a salvo!', amigo: '¡Un amigo más!' }[d.k], { doble: 'Durante 20 segundos', salva: 'Si se cuela, vuelve', amigo: 'Directo a la foto' }[d.k] || 'Premio de la tragaperras', 1.7, ROSA, 3],
  mult: (d) => [`¡${d.que}! Todo x${d.m}`.replace('¡¡', '¡').replace('!!', '!'), d.m < 3 ? 'Hasta que se cuele la bola' : 'Es lo máximo', 1.7, VERDE, 3],
  punteria: (d) => ['¡Puntería!', miles(d.n), 1.4, VERDE, 3],
  combo: (d) => (d.k > 2 ? [`¡Combo x${d.k}!`, '', 1, AZUL, 1] : null),
  salvabolas: () => ['Red puesta', 'Si se cuela, vuelve', 1.2, VERDE, 2],
  salvada: () => ['¡Salvada!', 'Don Piña te la devuelve', 1.3, VERDE, 3],
  pierde: (d, m) => [m.falta ? 'Falta' : d.quedan ? 'Al río' : 'Se acabó', d.bonus ? `Por ${[[d.amigos, 'amigo', 'amigos'], [d.torres, 'torre', 'torres']].filter(([n]) => n).map(([n, a, b]) => `${n} ${n === 1 ? a : b}`).join(' y ')}: ${miles(d.bonus)}` : d.quedan ? `Te ${d.quedan === 1 ? 'queda 1 bola' : `quedan ${d.quedan} bolas`}` : '', 1.9, '#ff9a8a', 4.5],
  feria: () => ['¡Estamos de Feria!', 'Todo vale el doble 25 segundos', 2.3, ROSA, 5],
  finferia: () => ['Se apagan los farolillos', '', 1.1, ORO, 1],
  noria: (d) => ['¡A la noria!', miles(d.n), 1.3, AZUL, 2],
  campana: (d) => ['¡Campanazo!', miles(d.n), 1.4, ORO, 3],
  caseta: (d) => (d.van >= 3 ? null : [d.van === 1 ? '¡Rebujito!' : '¡Otro rebujito!', d.van === 1 ? 'Dos más y hay fiesta' : 'Uno más y hay fiesta', 1.5, VERDE, 2]),
  rebujito: () => ['¡Fiesta en la caseta!', 'Tres bolas a la vez', 2.2, VERDE, 5],
  petardo: (d) => ['¡Petardo a la Feria!', miles(d.n), 1.3, '#ff9a3c', 2],
  mision: (d) => ['¡Misión cumplida!', miles(d.n), 2, VERDE, 4],
  extra: (d, m, c) => (c.hay ? c.cambia('¡Y bola extra!') : ['¡Bola extra!', '', 1.7, VERDE, 4]),
  todas: (d) => ['¡Todas las misiones!', miles(d.n), 3, ORO, 6],
  barco: () => ['¡Un barco!', 'Tres golpes y al fondo', 1.6, AZUL, 2],
  barcofin: (d) => ['¡Hundido!', miles(d.n), 1.8, AZUL, 4],
  aviso: () => ['¡Cuidado!', 'Un empujón más y es falta', 1.3, '#ff9a3c', 4],
  falta: () => ['¡Falta!', 'Esta bola ya no cuenta', 2.6, ROJO, 6],
  adelanta: (d, m) => [`¡Adelantas a ${(m.nombre?.(d.quien) || '').replace(/[¡!]/g, '') || 'alguien'}!`, 'Un puesto más en el ranking', 1.9, ORO, 4],
  lider: () => ['¡Vas en cabeza!', 'La mejor marca de siempre', 2.1, ORO, 5],
  bote: () => ['¡El bote es tuyo!', 'De momento, la mejor de hoy', 2.1, ORO, 5],
  record: () => ['¡Tu mejor marca!', 'Nunca habías llegado tan lejos', 1.6, VERDE, 3],
  cobra: (d) => [`Ya cobras ${d.paga}`, 'Si se acaba ahora', 1.5, ORO, 3],
}

export class Carteles {
  constructor(pintor) { this.p = pintor; this.don = {}; for (const k of ['risa', 'pena', 'ojos', 'guino']) this.don[k] = foto(crupierSrc(k)); this.malo = foto(MALO); this.limpia() }
  limpia() { this.hay = null; this.tele = 0; this.pleno = 0 }
  olvida() { this.rayos = null; if (this.hay) this.hay.l = null }
  listo() { return Promise.all([...Object.values(this.don), this.malo].map((i) => i.decode?.().catch(() => {}))) }
  get tapa() { return this.hay || this.tele > 0.05 } // hay algo escrito en medio de la mesa
  cambia(s) { this.hay.sub = s; return null }
  evento(q, d, m) { // devuelve si ya ha dicho cuántos puntos son
    const f = DICE[q]; if (!f) return
    const r = f(d, m, this), a = this.hay; if (!r || (m.video && q !== 'premio')) return
    const [s, sub, dura, color, pri, quien] = r; if (!s || (a && a.pri > pri && a.t < a.dura * 0.6)) return
    this.hay = { s, sub, dura, color, pri, quien, t: 0, l: null }; return !!d.n && `${s} ${sub}`.includes(miles(d.n))
  }

  // Cada letra por su lado, para que entren de una en una
  monta(c) {
    const k = this.p.k, g = (this.regla ||= lienzo(1, 1).getContext('2d')); let tam = 42; g.font = `${tam}px ${LETRA}`; const ancho = g.measureText(c.s).width, cabe = c.quien != null ? 262 : 340; if (ancho > cabe) { tam *= cabe / ancho; g.font = `${tam}px ${LETRA}` }
    const todo = g.measureText(c.s).width, M = 10, l = []; c.tam = tam; c.ancho = todo
    for (let i = 0; i < c.s.length; i++) {
      const ch = c.s[i], x = g.measureText(c.s.slice(0, i)).width, w = g.measureText(c.s.slice(0, i + 1)).width - x; if (ch === ' ') continue
      const q = lienzo((w + M * 2) * k, (tam * 1.3 + M * 2) * k), h = q.getContext('2d'); h.scale(k, k); h.font = `${tam}px ${LETRA}`; h.textBaseline = 'middle'; h.lineJoin = 'round'; const y = M + tam * 0.65
      h.fillStyle = h.strokeStyle = '#050918'; h.lineWidth = tam * 0.27; h.strokeText(ch, M, y + tam * 0.09); h.strokeStyle = '#0e1a48'; h.lineWidth = tam * 0.22; h.strokeText(ch, M, y)
      const d = h.createLinearGradient(0, y - tam * 0.42, 0, y + tam * 0.4); d.addColorStop(0, '#fffdf2'); d.addColorStop(0.42, tinta(c.color, 0.25)); d.addColorStop(0.58, c.color); d.addColorStop(1, tinta(c.color, -0.28)); h.fillStyle = d; h.fillText(ch, M, y); l.push({ q, x: x + w / 2 - todo / 2, w: w + M * 2, h: tam * 1.3 + M * 2, i: l.length })
    }
    c.l = l
  }
  pinta(m, dt, cam) {
    const { va, piso, quieto } = this.p; if (m.video || this.tele > 0) return this.minijuego(m, dt, cam)
    const c = this.hay; if (!c) return
    if ((c.t += dt) > c.dura) { this.hay = null; return } if (!c.l) this.monta(c)
    const g = this.p.g, t = c.t, queda = c.dura - t, sale = Math.min(1, queda / 0.16), y = (c.y ??= piso ? -345 : 372), Y = cam + Math.max(70, Math.min(va - 120, y - cam)), cx = 196 + (c.quien != null ? 38 : 0)
    g.save(); g.translate(cx, Y); g.globalAlpha = sale; const e0 = 0.92 + 0.08 * sale; g.scale(e0, e0)
    if (c.pri >= 4) { const r = this.luz(), u = Math.min(1, t * 5) * (0.75 + 0.03 * Math.sin(t * 3)); g.save(); g.rotate(quieto ? 0 : t * 0.35); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.5 * sale * Math.min(1, t * 5); g.drawImage(r, -190 * u, -190 * u, 380 * u, 380 * u); g.restore() }
    if (c.sub) { // la cinta se despliega debajo
      const u = quieto ? 1 : elastico((t - 0.12) * 2.6); if (u > 0.02) { g.save(); g.translate(0, c.tam * 0.62 + 12); g.scale(u, Math.min(1, u * 1.3)); g.font = `17px ${LETRA}`; const w = Math.min(344, g.measureText(c.sub).width + 30), e = Math.min(1, (w - 24) / g.measureText(c.sub).width); g.fillStyle = 'rgba(5,9,24,.9)'; g.beginPath(); g.roundRect(-w / 2, -13, w, 27, 13.5); g.fill(); g.strokeStyle = tinta(c.color, 0.1); g.lineWidth = 1.8; g.stroke(); this.p.texto(c.sub, 0, 1.4, 17 * e, '#fff'); g.restore() }
    }
    for (const l of c.l) { const u = quieto ? 1 : elastico((t - l.i * 0.022) * 2.9); if (u <= 0.01) continue; const s = Math.max(0.05, u), baila = quieto ? 0 : Math.sin(t * 3.4 - l.i * 0.5) * 1.3; g.save(); g.translate(l.x, baila - (1 - Math.min(1, u)) * 14); g.rotate((1 - u) * (l.i % 2 ? 0.5 : -0.5)); g.scale(s, s); g.drawImage(l.q, -l.w / 2, -l.h / 2, l.w, l.h); g.restore() }
    if (c.quien != null) { const u = quieto ? 1 : elastico(t * 2.4); g.save(); g.translate(-c.ancho / 2 - 40, 8); g.scale(u, u); g.rotate(-0.07); g.fillStyle = '#050918'; g.beginPath(); g.roundRect(-33, -33, 66, 72, 6); g.fill(); g.fillStyle = '#fffaf0'; g.beginPath(); g.roundRect(-30, -30, 60, 66, 4); g.fill(); this.p.pon(this.p.cara(c.quien, 48, 'happy'), 0, -3); g.restore() } // la foto
    g.restore()
  }
  luz() { // rayos que se deshacen hacia fuera
    if (this.rayos) return this.rayos
    const N = 380, c = (this.rayos = lienzo(N, N)), g = c.getContext('2d'), r = N / 2; g.translate(r, r); g.fillStyle = '#ffdf8a'; for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, r, a, a + 0.24); g.fill() }
    g.globalCompositeOperation = 'destination-in'; const d = g.createRadialGradient(0, 0, 0, 0, 0, r); d.addColorStop(0, 'rgba(0,0,0,.75)'); d.addColorStop(0.5, 'rgba(0,0,0,.34)'); d.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = d; g.fillRect(-r, -r, N, N); return c
  }

  // ——— El minijuego: «???» suelta regalos y carbón por cinco calles y Don Piña los coge abajo, con las palas ———
  minijuego(m, dt, cam) {
    const v = m.video || this.video, P = this.p, g = P.g; if (!v) return (this.tele = 0)
    if (m.video) { this.video = v; this.hay = null } this.tele += ((m.video ? 1 : 0) - this.tele) * Math.min(1, dt * 9); if (!m.video && this.tele < 0.03) { this.tele = 0; this.video = null; return }
    const u = this.tele, AN = 352, AL = 318, y = cam + Math.min(P.va * 0.42, 300) - (1 - u) * (P.va * 0.42 + AL / 2 + 30), x = 196, X = (c) => (c - 2) * 62, t = v.t, k = P
    g.save(); g.translate(x, y); g.strokeStyle = '#8a5608'; g.lineWidth = 5; g.beginPath(); for (const s of [-110, 110]) { g.moveTo(s, -AL / 2); g.lineTo(s * 0.9, -AL / 2 - 500) } g.stroke(); g.strokeStyle = '#ffd45a'; g.lineWidth = 2; g.stroke()
    const marco = (r, c) => { g.fillStyle = c; g.beginPath(); g.roundRect(-AN / 2 - r, -AL / 2 - r, AN + r * 2, AL + r * 2, 20 + r); g.fill() }; marco(13, '#1c0410'); marco(10, '#a3142c'); marco(4, '#ffd45a'); marco(1, '#3a0610')
    for (let i = 0; i < 28; i++) { const [px, py] = borde(i / 28, AN / 2 + 7, AL / 2 + 7, 22), e = Math.max(0, 1 - Math.abs((((i - P.vel * 1.1) % 4) + 4) % 4 - 1)); g.fillStyle = e > 0.4 ? '#fffbe0' : '#ffb92e'; g.beginPath(); g.arc(px, py, 3, 0, TAU); g.fill(); k.brillo(px, py, 11, '#ffc93a', 0.25 + 0.6 * e) }
    g.save(); g.beginPath(); g.roundRect(-AN / 2, -AL / 2, AN, AL, 16); g.clip()
    const f = g.createLinearGradient(0, -AL / 2, 0, AL / 2); f.addColorStop(0, '#0b0a34'); f.addColorStop(0.6, '#2d2a86'); f.addColorStop(1, '#6a3f9a'); g.fillStyle = f; g.fillRect(-AN / 2, -AL / 2, AN, AL)
    for (let i = 0; i < 34; i++) { const a = Math.sin(i * 91.7) * 43758.5, b = Math.sin(i * 47.3) * 12543.1; g.globalAlpha = 0.35 + 0.35 * Math.sin(t * 1.4 + i); g.fillStyle = '#fff'; g.fillRect((a - Math.floor(a) - 0.5) * AN, ((b - Math.floor(b)) * 0.72 - 0.5) * AL, 2, 2) } g.globalAlpha = 1
    g.fillStyle = '#17123f'; for (let i = 0; i < 11; i++) { const h = 22 + ((i * 37) % 26); g.fillRect(-AN / 2 + i * 33, AL / 2 - 34 - h, 30, h + 4) } g.fillStyle = '#ffd98a'; for (let i = 0; i < 20; i++) if ((i * 7) % 3) g.fillRect(-AN / 2 + 6 + ((i * 53) % AN), AL / 2 - 50 - ((i * 29) % 18), 4, 5)
    const s = g.createLinearGradient(0, AL / 2 - 34, 0, AL / 2); s.addColorStop(0, '#d98a42'); s.addColorStop(1, '#6a3414'); g.fillStyle = s; g.fillRect(-AN / 2, AL / 2 - 34, AN, 34); g.fillStyle = 'rgba(255,233,176,.7)'; g.fillRect(-AN / 2, AL / 2 - 34, AN, 2)
    if (t < VIDEO.intro) { // cómo se juega
      this.pon(this.don.ojos, -96, 67, 130, 116); P.texto('¡A coger regalos!', 0, -100, 34, VERDE, '#0e1a48'); P.texto('Las palas mueven', 72, 40, 19, '#fff', '#0e1a48'); P.texto('a Don Piña', 72, 64, 19, '#fff', '#0e1a48'); this.regalo(-10, -52, 15, 0); this.carbon(104, -52, 13, t); P.texto('Sí', -42, -50, 18, VERDE, '#0e1a48'); P.texto('No', 70, -50, 18, ROJO, '#0e1a48')
    } else if (v.fin) {
      const bien = !v.perdidos && !v.quema, e = elastico(v.fin * 2); if (bien) { g.save(); g.rotate(v.fin * 0.5); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.6; g.drawImage(this.luz(), -220, -220, 440, 440); g.restore() }
      this.pon(this.don[bien ? 'risa' : 'guino'], 0, 66, 150, 134); g.save(); g.translate(0, -84); g.scale(e, e); P.texto(bien ? '¡Pleno!' : `${v.cogidos} ${v.cogidos === 1 ? 'regalo' : 'regalos'}`, 0, 0, 44, bien ? ORO : VERDE, '#0e1a48'); P.texto(`+${miles(v.total)}`, 0, 42, 30, '#fff', '#0e1a48'); g.restore()
    } else {
      for (let c = 0; c < 5; c++) { g.fillStyle = c === v.don ? 'rgba(138,255,200,.16)' : 'rgba(255,255,255,.035)'; g.beginPath(); g.roundRect(X(c) - 28, -AL / 2 + 62, 56, AL - 100, 10); g.fill(); g.fillStyle = c === v.don ? VERDE : 'rgba(255,255,255,.25)'; g.beginPath(); g.roundRect(X(c) - 22, AL / 2 - 30, 44, 4, 2); g.fill() }
      const mx = ((v.malo - 64) / 17) * 62; k.brillo(mx, -AL / 2 + 50, 52, '#ff3a2a', 0.45); this.pon(this.malo, mx, -AL / 2 + 46 + Math.sin(t * 4) * 3, 78, 70)
      for (const o of v.caen) { const oy = -AL / 2 + 74 + o.y * (AL - 132); if (o.k) this.regalo(X(o.c), oy, 15, o.id, Math.sin(t * 5 + o.id) * 0.16); else this.carbon(X(o.c), oy, 14, t) }
      const q = v.susto > 0, dx = (v.va - 2) * 62 + (q ? Math.sin(t * 46) * 3 : 0); g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(dx, AL / 2 - 22, 32, 7, 0, 0, TAU); g.fill(); this.pon(this.don[q ? 'pena' : 'risa'], dx, AL / 2 - 56, 88, 79)
      const w = Math.max(0, 1 - (t - VIDEO.intro) / v.dura); g.fillStyle = 'rgba(5,9,24,.6)'; g.beginPath(); g.roundRect(-AN / 2 + 14, -AL / 2 + 12, AN - 118, 12, 6); g.fill(); g.fillStyle = w < 0.25 ? ROJO : ORO; g.beginPath(); g.roundRect(-AN / 2 + 14, -AL / 2 + 12, Math.max(12, (AN - 118) * w), 12, 6); g.fill(); g.textAlign = 'right'; g.font = `24px ${LETRA}`; g.lineWidth = 6; g.lineJoin = 'round'; g.strokeStyle = '#0e1a48'; g.textBaseline = 'middle'; g.strokeText(miles(v.total), AN / 2 - 14, -AL / 2 + 20); g.fillStyle = ORO; g.fillText(miles(v.total), AN / 2 - 14, -AL / 2 + 20)
    }
    g.restore(); g.restore()
  }
  pon(i, x, y, w, h) { if (lista(i)) this.p.g.drawImage(i, x - w / 2, y - h / 2, w, h) }
  regalo(x, y, r, n, giro = 0) { const g = this.p.g, c = ['#ff3a5f', '#3fb0ff', '#3fe08a', '#b06aff'][n % 4]; this.p.brillo(x, y, r * 2, c, 0.35); g.save(); g.translate(x, y); g.rotate(giro); g.fillStyle = '#0a0a26'; g.beginPath(); g.roundRect(-r - 2, -r - 1, r * 2 + 4, r * 2 + 4, 5); g.fill(); g.fillStyle = tinta(c, -0.12); g.beginPath(); g.roundRect(-r, -r + 5, r * 2, r * 2 - 5, 3); g.fill(); g.fillStyle = tinta(c, 0.2); g.beginPath(); g.roundRect(-r - 1, -r + 1, r * 2 + 2, 8, 2.5); g.fill(); g.fillStyle = '#fff0a0'; g.fillRect(-3, -r + 1, 6, r * 2 - 1); g.strokeStyle = '#fff0a0'; g.lineWidth = 3.4; g.beginPath(); g.ellipse(-5.5, -r - 3, 5, 3.4, 0.5, 0, TAU); g.ellipse(5.5, -r - 3, 5, 3.4, -0.5, 0, TAU); g.stroke(); g.restore() }
  carbon(x, y, r, t) { const g = this.p.g; this.p.brillo(x, y, r * 2, '#ff5a1a', 0.3 + 0.12 * Math.sin(t * 6)); g.fillStyle = '#08060e'; g.beginPath(); g.moveTo(x - r, y + 2); g.lineTo(x - r * 0.6, y - r * 0.8); g.lineTo(x + r * 0.3, y - r); g.lineTo(x + r, y - r * 0.2); g.lineTo(x + r * 0.7, y + r * 0.8); g.lineTo(x - r * 0.5, y + r); g.closePath(); g.fill(); g.fillStyle = '#4a4660'; g.beginPath(); g.moveTo(x - r * 0.75, y); g.lineTo(x - r * 0.45, y - r * 0.6); g.lineTo(x + r * 0.25, y - r * 0.75); g.lineTo(x, y - r * 0.1); g.closePath(); g.fill(); g.fillStyle = '#ff7a2a'; g.beginPath(); g.arc(x + r * 0.35, y + r * 0.25, 2.4, 0, TAU); g.arc(x - r * 0.25, y + r * 0.5, 1.7, 0, TAU); g.fill() }
}
