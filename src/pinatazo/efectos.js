// Lo que salta, estalla y se queda un rato por el suelo. Pintor (pinta.js) parte de aquí.
// Nada parpadea a pantalla completa, y con «reducir movimiento» hay muchas menos piezas y ningún temblor.
import { INK, cad, el, estrella, ll, tr } from './arte'
import { ALTO, ANCHO } from './camino'
import { corazon } from './formas'

const { PI, sin, cos, min, max, ceil, round, hypot, abs, random } = Math, TAU = PI * 2
export const CONFETI = ['#ff4f97', '#ffd23f', '#3fbf6a', '#3f9bff', '#a45cf0', '#ffffff']
export const quieto = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
const lienzo = (w, h) => { const l = document.createElement('canvas'); l.width = w; l.height = h; return l }
// Quita los bordes vacíos de un dibujo: lo que no se ve también cuesta pintarlo. l: un cuadrado; q: píxeles por unidad. null si no hay nada
function recorta(l, c, q) {
  const n = l.width, d = new Uint32Array(c.getImageData(0, 0, n, n).data.buffer), fila = (y) => { for (let i = y * n, f = i + n; i < f; i++) if (d[i]) return true; return false }
  let a = 0, b = n - 1; while (a < n && !fila(a)) a++; if (a === n) return null
  while (!fila(b)) b--
  const columna = (x) => { for (let i = a * n + x, f = b * n + x; i <= f; i += n) if (d[i]) return true; return false }
  let e = 0, g = n - 1; while (!columna(e)) e++; while (!columna(g)) g--
  a = max(0, a - 1); e = max(0, e - 1); b = min(n - 1, b + 1); g = min(n - 1, g + 1) // un punto de margen, para que el borde quede suave al girarlo
  const w = g - e + 1, h = b - a + 1, r = lienzo(w, h); r.getContext('2d').drawImage(l, -e, -a); return { l: r, x: (e - n / 2) / q, y: (a - n / 2) / q, w: w / q, h: h / q }
}

const NADA = { l: null, x: 0, y: 0, w: 0, h: 0 }

export class Efectos {
  constructor(l) { this.l = l; this.c = l.getContext('2d', { alpha: false }); this.sellos = new Map(); this.part = []; this.textos = []; this.ondas = []; this.rayos = []; this.manchas = []; this.dicen = []; this.humos = []; this.fuera = []; this.tiembla = 0; this.t = 0; this.posan = 0 }
  // Un dibujo ya pintado a su tamaño y recortado a lo que ocupa. m: medio lado, en unidades; k: cuántas veces más nítido
  sello(id, m, f, k = 1) { let s = this.sellos.get(id); if (!s) { const q = this.S * k, l = lienzo(ceil(m * 2 * q) + 2, ceil(m * 2 * q) + 2), c = l.getContext('2d', { willReadFrequently: true }); c.translate(l.width / 2, l.height / 2); c.scale(q, q); cad(c); f(c); s = recorta(l, c, q) || NADA; this.sellos.set(id, s) } return s }
  estampa(s, x, y, a = 0, sx = 1, sy = sx) { if (!s.l) return; const c = this.c; if (!a && sx === 1 && sy === 1) { c.drawImage(s.l, x + s.x, y + s.y, s.w, s.h); return } c.save(); c.translate(x, y); if (a) c.rotate(a); c.scale(sx, sy); c.drawImage(s.l, s.x, s.y, s.w, s.h); c.restore() }
  letra(s, x, y, k, col, a = 1, borde = 4) { const c = this.c; c.globalAlpha = max(0, min(1, a)); c.font = `400 ${k}px Lilita, system-ui`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = borde; c.strokeStyle = INK; if (borde) c.strokeText(s, x, y); c.fillStyle = col; c.fillText(s, x, y); c.globalAlpha = 1 }

  // ---------- el suelo, que guarda las huellas ----------
  // fondo es la copia que se ve y se ensucia; limpio, el original. De vez en cuando se repasa con el limpio y las huellas se van borrando
  estrena(limpio) { this.limpio = limpio; this.fondo = lienzo(limpio.width, limpio.height); this.cf = this.fondo.getContext('2d', { alpha: false }); this.cf.drawImage(limpio, 0, 0); this.tFondo = this.tHuella = this.sucio = 0; this.pend = []; this.vFondo = (this.vFondo || 0) + 1 }
  // Tocar el fondo obliga a copiarlo entero, así que las huellas esperan y se pintan todas juntas, dos veces por segundo
  huella(x, y, f) { if (this.pend.length < 120) this.pend.push([x, y, f]) }
  barre(dt) {
    this.tFondo += dt; this.tHuella += dt; if (this.tHuella < 0.5) return
    this.tHuella = 0; const c = this.cf, nuevas = this.pend.length + this.posan, repasa = this.tFondo > 3 && this.sucio > 0; if (!repasa && !nuevas) return
    if (repasa) { this.tFondo = 0; this.sucio--; c.globalAlpha = 0.24; c.drawImage(this.limpio, 0, 0); c.globalAlpha = 1 }
    const pinta = (x, y, f) => { c.setTransform(this.S, 0, 0, this.S, (x + this.ox) * this.S, (y + this.oy) * this.S); f(c); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1 }
    for (const q of this.pend) pinta(...q)
    if (this.posan) { this.part = this.part.filter((q) => { if (q.quieta) pinta(q.x, q.y, (k) => { k.rotate(q.a); k.globalAlpha = 0.85; papelillo(k, q) }); return !q.quieta }); this.posan = 0 }
    if (nuevas) this.sucio = 16; this.pend = []; this.vFondo++
  }

  // ---------- lo que salta ----------
  // suelo: a qué altura cae. Lo que llega al suelo se queda ahí un rato
  confeti(x, y, cols, n, v = 150, k = 1, suelo = y + 16) { if (quieto) n = ceil(n / 3); for (let i = 0; i < n && this.part.length < 380; i++) { const a = random() * TAU, q = v * (0.35 + random() * 0.8); this.part.push({ x, y, vx: cos(a) * q, vy: sin(a) * q * 0.7 - v * 0.75, a: random() * 6, g: 9 * (random() - 0.5), t: 0, d: 0.55 + random() * 0.5, col: cols[i % cols.length], w: (3 + random() * 4) * k, dulce: i % 5 === 4, y1: suelo + (random() - 0.35) * 34 * k }) } }
  humo(x, y, n, r, col = '#fff', v = 40, d = 0.5) { if (quieto) n = ceil(n / 2); for (let i = 0; i < n && this.humos.length < 90; i++) { const a = (i / n) * TAU + random(), q = v * (0.5 + random()); this.humos.push({ x: x + cos(a) * r * 0.3, y: y + sin(a) * r * 0.3, vx: cos(a) * q, vy: sin(a) * q - 14, r: r * (0.55 + random() * 0.5), t: 0, d: d * (0.7 + random() * 0.6), col }) } }
  onda(x, y, r, col, d = 0.35, w = 5, lleno, mas) { this.ondas.push({ x, y, r, col, d, t: 0, w, lleno, ...mas }) }
  pum(x, y, r, a = '#fff', b = '#ffe27a', d = 0.17) { this.ondas.push({ x, y, r, col: a, b, d, t: 0, pum: random() * 6 }) }
  texto(x, y, t, col = '#fff', k = 22, d = 0.9) { if (this.textos.length < 40) this.textos.push({ x, y, s: t, col, k, t: 0, d }) }
  dice(c, t, d = 2.2) { this.dicen = this.dicen.filter((q) => q.c !== c).slice(-2); this.dicen.push({ c, s: t, t: 0, d }) }
  // Una piñata que sale volando del mapa
  echado(s, x, y, mira, k) { const a = x < ANCHO / 2 ? -1 : 1; this.fuera.push({ s, x, y, vx: a * (260 + random() * 160), vy: -520 - random() * 160, a: 0, g: a * (7 + random() * 5), t: 0, d: 1.3, mira, k }) }

  encima(dt) {
    const c = this.c, S = this.S, vive = (l) => l.filter((q) => (q.t += dt) < (q.d || 0.16)), pon = (x, y, a, k = 1) => { const s = sin(a) * S * k, q = cos(a) * S * k; c.setTransform(q, s, -s, q, (x + this.ox) * S, (y + this.oy) * S) }, quita = () => c.setTransform(S, 0, 0, S, this.ox * S, this.oy * S)
    this.humos = vive(this.humos); for (const h of this.humos) { const u = h.t / h.d; h.x += h.vx * dt * (1 - u); h.y += h.vy * dt * (1 - u); c.globalAlpha = 0.62 * (1 - u); c.fillStyle = h.col; c.beginPath(); c.arc(h.x, h.y, h.r * (0.5 + u * 0.9), 0, TAU); c.fill() } c.globalAlpha = 1
    this.ondas = vive(this.ondas)
    for (const o of this.ondas) {
      const u = o.t / o.d, r = o.r * (1 - (1 - u) ** 3)
      if (o.pum != null) { pon(o.x, o.y, o.pum, (r / 10) * (1 - u * 0.25)); c.globalAlpha = 1 - u * u; c.fillStyle = o.b; c.fill(PUM); c.scale(0.62, 0.62); c.fillStyle = o.col; c.fill(PUM); c.globalAlpha = 1; quita(); continue }
      if (o.cono) { // la voz: tres arcos que se alejan
        for (let i = 0; i < 3; i++) { const k = u * 1.25 - i * 0.13; if (k <= 0.05 || k > 1) continue; c.globalAlpha = (1 - k) * 0.95; for (const g of o.cono) { c.beginPath(); c.arc(o.x, o.y, o.r * k, g - o.ap, g + o.ap); c.strokeStyle = 'rgba(110,66,0,.85)'; c.lineWidth = 9 - k * 3; c.stroke(); c.strokeStyle = o.col; c.lineWidth = 5.500 - k * 2; c.stroke() } } c.globalAlpha = 1; continue
      }
      if (o.cora) { const p = corazon(o.x, o.y, max(1, r)); c.globalAlpha = (1 - u) * 0.4; c.fillStyle = o.col; c.fill(p); c.globalAlpha = 1 - u; c.strokeStyle = '#fff'; c.lineWidth = 7 * (1 - u) + 1; c.stroke(p); c.strokeStyle = o.col; c.lineWidth = 4 * (1 - u) + 0.5; c.stroke(p); c.globalAlpha = 1; continue }
      el(c, o.x, o.y, r); if (o.lleno) { c.globalAlpha = 1 - u; c.fillStyle = o.lleno; c.fill() } c.globalAlpha = 1 - u; c.strokeStyle = o.col; c.lineWidth = max(0.5, o.w * (1 - u)); c.stroke(); c.globalAlpha = 1
    }
    this.rayos = vive(this.rayos)
    for (const r of this.rayos) {
      c.beginPath(); r.l.forEach(([x, y], i) => { if (!i) return c.moveTo(x, y); const [a, b] = r.l[i - 1], n = r.celo || r.fino ? 1 : max(2, round(hypot(x - a, y - b) / 22)); for (let j = 1; j <= n; j++) { const u = j / n, z = j < n ? (random() - 0.5) * 16 : 0; c.lineTo(a + (x - a) * u + z, b + (y - b) * u - z) } })
      for (const [w, q] of r.celo ? [[10, 'rgba(250,226,150,.95)'], [3, '#fff6d0']] : r.fino ? [[7, 'rgba(53,208,192,.55)'], [2.600, '#eafffb']] : [[13, 'rgba(150,110,255,.3)'], [6.500, '#7a4bff'], [2.800, '#fff6a8']]) { c.strokeStyle = q; c.lineWidth = w; c.stroke() }
    }
    this.fuera = vive(this.fuera); for (const f of this.fuera) { f.vy += 620 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.a += f.g * dt; const z = (1 + f.t * 0.7) * (f.k || 1); this.estampa(f.s, f.x, f.y, f.a, f.mira * z, z) }
    this.manchas = vive(this.manchas)
    for (const m of this.manchas) { const u = m.t / m.d, z = m.k * (u < 0.15 ? 2.2 - u * 8 : 1); c.save(); c.translate(m.x, m.y); c.rotate(-0.24); c.scale(z, z); c.globalAlpha = min(1, (1 - u) * 2); c.beginPath(); c.roundRect(-46, -15, 92, 30, 5); c.fillStyle = 'rgba(255,255,255,.9)'; c.fill(); c.strokeStyle = '#d3182f'; c.lineWidth = 4; c.stroke(); c.fillStyle = '#d3182f'; c.font = '400 17px Lilita, system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(m.k > 1 ? 'AVISADA' : 'EXPULSADA', 0, 1); c.restore() } c.globalAlpha = 1
    // papelillos y caramelos: caen, rebotan y se quedan en el suelo
    const sigue = []
    for (const q of this.part) {
      if (q.quieta) { pon(q.x, q.y, q.a); papelillo(c, q); sigue.push(q); continue }
      q.t += dt; q.vy += 520 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.a += q.g * dt
      if (q.vy > 0 && q.y > q.y1) { q.y = q.y1; if (q.bota) { q.vx = q.vy = q.g = 0 } else { q.bota = 1; q.vy *= -0.32; q.vx *= 0.4; q.g *= 0.4 } }
      if (q.t > q.d) { if (!q.bota || this.posan > 40) continue; q.quieta = 1; this.posan++ } // se queda en el suelo: pasa al fondo en el siguiente repaso
      pon(q.x, q.y, q.a); papelillo(c, q); sigue.push(q)
    }
    this.part = sigue; quita()
    this.textos = vive(this.textos); for (const t of this.textos) { const u = t.t / t.d; this.letra(t.s, min(max(t.x, 70), ANCHO - 70), max(20, t.y - u * 34), t.k * (u < 0.12 ? 0.6 + u * 3.3 : 1), t.col, (1 - u) * 2.2) }
    this.dicen = vive(this.dicen); for (const q of this.dicen) this.bocadillo(q)
  }
  bocadillo(q) {
    if (q.c.sigue) { q.c.x = q.c.sigue.x; q.c.y = q.c.sigue.y - 2; if (q.c.sigue.muerta) q.t = q.d }
    const c = this.c, u = q.t / q.d, a = min(1, q.t * 9, (1 - u) * 7), x0 = q.c.x, bajo = q.c.y - 126 < this.techo, y0 = bajo ? q.c.y + 104 : max(24, q.c.y - 106), s = bajo ? -1 : 1; // si arriba le tapa la barra de un jefe, debajo
    c.font = '700 19px system-ui'; const w = c.measureText(q.s).width + 24, x = min(max(x0, w / 2 + 8), ANCHO - w / 2 - 8)
    c.globalAlpha = max(0, a); c.beginPath(); c.roundRect(x - w / 2, y0 - 17, w, 34, 13); c.fillStyle = '#fff'; c.strokeStyle = INK; c.lineWidth = 2.4; c.fill(); c.stroke(); tr(c, `M${x0 - 7} ${y0 + 16 * s}L${x0} ${y0 + 27 * s}L${x0 + 7} ${y0 + 16 * s}`, '#fff', INK, 2.400); c.fillStyle = '#fff'; c.fillRect(x0 - 6, bajo ? y0 - 16.4 : y0 + 12, 12, 4.400); c.fillStyle = INK; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(q.s, x, y0 + 1); c.globalAlpha = 1
  }
}
function papelillo(k, q) {
  k.fillStyle = q.col
  if (q.dulce) { k.beginPath(); k.arc(0, 0, q.w * 0.72, 0, TAU); k.fill(); k.strokeStyle = 'rgba(40,10,30,.6)'; k.lineWidth = 1.2; k.stroke(); k.fillStyle = 'rgba(255,255,255,.8)'; k.fillRect(-q.w * 0.35, -q.w * 0.45, q.w * 0.3, q.w * 0.3) } else k.fillRect(-q.w / 2, -q.w * 0.28, q.w, q.w * 0.56 * (q.bota ? 0.8 : 0.4 + abs(sin(q.t * 14 + q.w))))
}
const PUM = typeof Path2D === 'undefined' ? null : (() => { const p = new Path2D(); for (let i = 0; i < 20; i++) { const a = (i / 20) * TAU, r = i % 2 ? 5.800 : 9 + ((i * 7) % 5) * 0.5; p[i ? 'lineTo' : 'moveTo'](cos(a) * r, sin(a) * r) } p.closePath(); return p })()
export const ESTRELLA = typeof Path2D === 'undefined' ? null : estrella(5, 5, 2.3)
export const enMapa = (x, y) => x > -60 && x < ANCHO + 60 && y > -60 && y < ALTO + 60
export { ll }
