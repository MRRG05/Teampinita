// La pantalla de luces del Piñaball: 128 x 32 puntos de colores, como las de las máquinas de verdad.
// Enseña los puntos y la misión, y cuenta con un dibujillo lo que va pasando en la mesa. No decide nada.
import { AMIGOS, BOLAS, GOLPES, GRITO, JEFE, VIDEO } from './mesa.js'
import { BICHO, TIPOS } from './dmdLetras.js'

const W = 128, H = 32, TAU = Math.PI * 2
const ALTO = { t: 5, m: 10, g: 15, x: 20 }, LET = {}
for (const [k, s] of Object.entries(TIPOS)) { LET[k] = {}; for (const e of s.split('|')) { const [av, x, y, w, f] = e.slice(1).split(','); LET[k][e[0]] = { av: +av, x: +x, y: +y, w: +w, f: f ? f.split('.').map((v) => parseInt(v, 36)) : [] } } }
const miles = (n) => Math.round(n).toLocaleString('es-ES').replace(/\s/g, '.'), punto = (n) => { const s = miles(n); return n >= 1000 && n < 10000 && !s.includes('.') ? `${s[0]}.${s.slice(1)}` : s }
const may = (s) => s.toUpperCase().replace(/X(?=\d)/g, 'x')
const ORO = ['#fff3a0', '#ffa51e'], ROJO = ['#ff8a7a', '#ff1f3a'], VERDE = ['#d8ffe8', '#2fe08a'], AZUL = ['#d8f6ff', '#3fb0ff'], ROSA = ['#ffe0f2', '#ff4f9e'], GRIS = '#8a7a90', COLOR = ['#ff4d6d', '#ffd45a', '#3fe0a8', '#ff9a3c', '#5ad1ff']
const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c }
const foto = (src) => { const i = new Image(); i.src = src; return i }
const sale = (t, d = 0.18) => Math.min(1, t / d), rebote = (t) => (t >= 1 ? 1 : 1 - Math.exp(-6 * t) * Math.cos(t * 11))

export const ancho = (tipo, s) => [...s].reduce((a, c) => a + (LET[tipo][c] || LET[tipo][' ']).av, 0)

export class Dmd {
  constructor(canvas, { caras, don, simbolo, malo, moneda, nombres, quieto }) { // caras: [{ idle, happy }]; don: (cara) => src; simbolo: (k) => src
    this.c = canvas; this.v = canvas.getContext('2d'); this.b = lienzo(W, H); this.g = this.b.getContext('2d'); this.quieto = quieto; this.nombres = nombres; this.memo = new Map()
    this.caras = caras.map((x) => ({ idle: foto(x.idle), happy: foto(x.happy || x.idle) })); this.srcDon = don; this.dones = {}; this.im = { malo: foto(malo), moneda: foto(moneda) }; for (const k of ['pina', 'estrella', 'campana', 'regalo', 'bonus']) this.im[k] = foto(simbolo(k)); for (const k of ['normal', 'risa', 'ojos', 'guino', 'pena', 'gafas', 'harto']) this.dones[k] = foto(don(k))
    this.esc = null; this.cola = []; this.t = 0; this.ac = 1; this.ver = 0; this.rival = null; this.chis = []
  }
  medida(w, dpr) { // cada punto, un número entero de píxeles de verdad
    const k = Math.max(2, Math.min(10, Math.floor((w * dpr) / W + 0.02))); this.c.style.width = `${(W * k) / dpr}px`; if (k === this.k) return; this.k = k; this.c.width = W * k; this.c.height = H * k
    const p = lienzo(k, k), g = p.getContext('2d'), r = k / 2; g.fillStyle = 'rgba(5,2,8,.93)'; g.fillRect(0, 0, k, k); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(r, r, r * 0.9, 0, TAU); g.fill(); g.globalCompositeOperation = 'source-over'; g.beginPath(); g.arc(r, r, r * 0.84, 0, TAU); g.fillStyle = 'rgba(70,30,50,.16)'; g.fill(); this.trama = this.v.createPattern(p, 'repeat')
  }
  // ——— letras y dibujos ———
  hecho(tipo, s, color, borde) {
    const q = `${tipo}|${s}|${color}|${borde || ''}`; let c = this.memo.get(q); if (c) return c
    const w = ancho(tipo, s), h = ALTO[tipo]; c = lienzo(w + 4, h + 9); const g = c.getContext('2d'), pinta = (dx, dy) => { let x = 2 + dx; for (const ch of s) { const l = LET[tipo][ch] || LET[tipo][' ']; l.f?.forEach((v, j) => { for (let i = 0; i < l.w; i++) if (v & (1 << (l.w - 1 - i))) g.fillRect(x + l.x + i, 5 + h + l.y + j + dy, 1, 1) }); x += l.av } }
    g.fillStyle = '#fff'; pinta(0, 0); g.globalCompositeOperation = 'source-in'; if (Array.isArray(color)) { const d = g.createLinearGradient(0, 5, 0, 5 + h); d.addColorStop(0, color[0]); d.addColorStop(1, color[1]); g.fillStyle = d } else g.fillStyle = color; g.fillRect(0, 0, c.width, c.height)
    if (borde) { g.globalCompositeOperation = 'destination-over'; g.fillStyle = borde; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) pinta(a, b) }
    if (this.memo.size > 160) this.memo.delete(this.memo.keys().next().value); this.memo.set(q, c); return c
  }
  T(tipo, s, x, y, color = ORO, al = 'i', borde) { s = tipo === 't' ? s : may(s); const c = this.hecho(tipo, s, color, borde), w = c.width - 4; this.g.drawImage(c, Math.round(al === 'c' ? x - w / 2 : al === 'd' ? x - w : x) - 2, Math.round(y) - 5); return w }
  cabe(s, w, tipos = 'xgmt') { for (const k of tipos) if (ancho(k, k === 't' ? s : may(s)) <= w) return k; return 't' }
  R(x, y, w, h, c) { this.g.fillStyle = c; this.g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)) }
  O(x, y, r, c) { this.g.fillStyle = c; this.g.beginPath(); this.g.arc(x, y, r, 0, TAU); this.g.fill() }
  I(i, x, y, w, h = w) { if (i?.naturalWidth) this.g.drawImage(i, x, y, w, h) }
  cara(i, x, y, d = 32, mood = 'happy') { const g = this.g; g.save(); g.beginPath(); g.arc(x + d / 2, y + d / 2, d / 2, 0, TAU); g.fillStyle = '#2a3f8a'; g.fill(); g.clip(); this.I(this.caras[i]?.[mood], x - d * 0.1, y - d * 0.02, d * 1.2); g.restore() }
  don(k, x = -2, y = 0) { this.I(this.dones[k] || this.dones.normal, x, y, 36, 32) }
  rayos(x, y, c, t) { const g = this.g; g.fillStyle = c; for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU + t * 0.9; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 90, y + Math.sin(a) * 90); g.lineTo(x + Math.cos(a + 0.3) * 90, y + Math.sin(a + 0.3) * 90); g.fill() } }
  estalla(t, x, y, c, r = 22) { const a = Math.min(1, t / 0.7); for (let i = 0; i < 14; i++) { const w = (i / 14) * TAU, q = r * (1 - (1 - a) ** 2); if (a < 1) this.R(x + Math.cos(w) * q, y + Math.sin(w) * q * 0.7 + a * a * 5, 2, 2, c[i % c.length]) } }
  // título grande con los puntos debajo; lo de la izquierda lo pone cada escena
  rotulo(s, sub, t, { x = 34, w = W - x, color = ORO, sc = '#fff', parpa = 0 } = {}) {
    const k = this.cabe(s, w - 1, sub ? 'gmt' : 'xgmt'), y = sub ? (k === 'g' ? 2 : k === 'm' ? 4 : 8) : (H - ALTO[k]) / 2, e = (1 - rebote(Math.min(1, t * 2.4))) * 26, c = x + w / 2
    if (!parpa || Math.floor(t * 9) % 2 || t < 0.4) this.T(k, s, c, y - e, color, 'c', '#000'); if (sub) { const q = this.cabe(sub, w - 1, 'mt'); this.T(q, sub, c, q === 'm' ? 20 : 23, sc, 'c', '#000') }
  }

  // ——— qué se enseña ———
  pon(f, d, dura, pri) {
    const a = this.esc, n = { f, d, dura, pri, t: 0 }
    if (!a || pri > a.pri || (pri === a.pri && (a.t > 0.55 || a.f === f))) { if (a && a.pri >= 3 && pri < 5 && a.t < 0.5) this.cola.unshift(a); this.esc = n } else if (pri >= 2 && this.cola.length < 4) this.cola.push(n)
  }
  calla() { this.esc = null; this.cola = [] }
  evento(q, d, m) { const e = ESCENAS[q]; if (!e) return; const [dura, pri, f, si] = e; if (!si || si(d, m, this)) this.pon(f, { ...d }, dura, pri) }
  dice(s, cara) { this.pon(HABLA, { s, cara, l: this.parte(s, 92) }, 1.1 + s.length * 0.045, 1.5) }
  parte(s, w) { const l = ['']; for (const p of s.split(' ')) { const q = l[l.length - 1] ? `${l[l.length - 1]} ${p}` : p; if (ancho('t', q) > w) l.push(p); else l[l.length - 1] = q } return l }

  pinta(m, dt) {
    this.t += dt; this.ac += dt; if (this.ac < 1 / 32 || !this.k) return
    const p = Math.min(0.1, this.ac), g = this.g; this.ac = 0; g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; this.R(0, 0, W, H, '#000'); this.ver += (m.puntos - this.ver) * Math.min(1, p * 12); if (m.puntos - this.ver < 12) this.ver = m.puntos
    if (m.video) this.marcianos(m, m.video)
    else {
      const e = this.esc; if (e) { e.t += p; if (e.t >= e.dura) { this.esc = this.cola.shift() || null } }
      if (this.carteles && !this.esc) this.anuncia(); else if (this.esc) { g.save(); this.esc.f.call(this, g, this.esc.t, this.esc.d, m); g.restore() } else this.base(m)
    }
    this.vuelca()
  }
  espera(dt) { this.t += dt; if (!this.k) return; this.R(0, 0, W, H, '#000'); this.don('ojos'); this.rotulo('ENCENDIENDO', 'Un momento', this.t); this.vuelca() } // mientras carga la mesa
  vuelca() {
    const v = this.v, w = this.c.width, h = this.c.height; v.globalCompositeOperation = 'source-over'; v.globalAlpha = 1; v.imageSmoothingEnabled = false; v.drawImage(this.b, 0, 0, w, h); v.fillStyle = this.trama; v.fillRect(0, 0, w, h)
    v.globalCompositeOperation = 'lighter'; v.globalAlpha = 0.3; v.imageSmoothingEnabled = true; v.drawImage(this.b, 0, 0, w, h); v.globalAlpha = 1; v.globalCompositeOperation = 'source-over'
  }
  base(m) {
    const t = this.t, s = punto(this.ver), sube = m.puntos > this.ver, k = ancho('x', s) <= 92 ? 'x' : 'g'
    this.T(k, s, 1, k === 'x' ? 1 : 4, sube ? ['#ffffff', '#ffd45a'] : ORO)
    for (let i = 0; i < BOLAS; i++) { const on = i >= m.bola - 1, x = 124 - (BOLAS - 1 - i) * 8; this.O(x, 4, 3, on ? '#e8f0ff' : '#2a2438'); if (on) this.R(x - 1, 2, 1, 1, '#fff') } if (m.extra) this.T('t', '+1', 99, 2, '#7dffc0', 'd')
    const por = m.por; if (por > 1) this.T('m', `x${por}`, 127, 11, m.doble > 0 || m.feria > 0 ? ROSA : VERDE, 'd'); if (m.feria > 0 || m.doble > 0) { const q = m.feria > 0 ? m.feria / 25 : m.doble / 20; this.R(0, 22, W * Math.min(1, q), 1, COLOR[Math.floor(t * 6) % 5]) }
    const mi = m.mision, otra = this.rival && Math.floor(t / 4.5) % 2, txt = m.enMuelle && !m.enMuelle.auto ? (this.teclas ? 'Mantén Espacio y suelta' : 'Mantén pulsado y suelta') : otra ? `A ${punto(this.rival.falta)} de ${this.rival.nombre}` : `${mi.t}${mi.n > 1 ? ` ${m.van}/${mi.n}` : ''}`, w = ancho('t', txt), x = w < W ? 1 : -Math.max(0, Math.min(w - W + 1, ((t * 22) % (w - W + 60)) - 20)); this.T('t', txt, x, 25, otra ? '#ffb0d0' : '#7dffc0')
  }

  anuncia() { // en la portada va pasando: el nombre, el bote, la marca del día…
    const l = this.carteles, i = Math.floor(this.t / 2.9) % l.length, t = this.t % 2.9, a = l[i], g = this.g; if (a.marca) { this.rayos(64, 16, '#2a0a30', this.t); const s = 'PIÑABALL'; let x = 64 - ancho('x', s) / 2; [...s].forEach((c, j) => { this.T('x', c, x, 7 - Math.max(0, 1 - (t - j * 0.07) * 4) * 30 - Math.abs(Math.sin(Math.max(0, t - 1 - j * 0.08) * 5)) * (t < 1.7 + j * 0.08 && t > 1 + j * 0.08 ? 4 : 0), ORO, 'i', '#000'); x += LET.x[c].av }); return void g }
    if (a.quien != null) this.cara(a.quien, 1, 0, 32); else if (a.sim) this.sim(a.sim, 2, 2, 28); else if (a.don) this.don(a.don); this.rotulo(a.t, a.s, t, { x: a.quien != null || a.sim || a.don ? 36 : 0, color: a.c === 'v' ? VERDE : a.c === 'r' ? ROSA : ORO })
  }

  // Minijuego: se juega aquí, con las palas. ??? suelta regalos y carbón, y Don Piña los coge abajo
  marcianos(m, v) {
    const t = this.t, X = (c) => 30 + c * 17, g = this.g
    if (v.t < VIDEO.intro) { this.don('ojos'); this.rotulo('¡A COGER!', 'Las palas lo mueven', v.t, { color: VERDE }); return }
    if (v.fin) { const bien = !v.perdidos && !v.quema; if (bien) this.rayos(64, 16, '#3a2a00', t); this.don(bien ? 'risa' : 'guino'); this.rotulo(bien ? '¡PLENO!' : `${v.cogidos} REGALOS`, `+${punto(v.total)}`, v.fin, { color: bien ? ORO : VERDE }); return }
    for (let i = 0; i < 24; i++) this.R((i * 37 + 11) % W, (i * 23) % 30, 1, 1, i % 3 ? '#2a2a5a' : '#50508a')
    for (let c = 0; c < 5; c++) this.R(X(c) - 6, 31, 13, 1, c === v.don ? '#7dffc0' : '#3a3060')
    this.I(this.im.malo, v.malo - 9, 0, 18, 15); for (const o of v.caen) { const x = X(o.c), y = 9 + o.y * 20; if (o.k) { this.R(x - 3, y - 3, 7, 7, ['#ff3a5f', '#3fb0ff', '#3fe08a'][o.id % 3]); this.R(x, y - 3, 1, 7, '#fff3a0'); this.R(x - 3, y, 7, 1, '#fff3a0') } else { this.O(x + 0.5, y + 0.5, 3.5, '#4a4a5a'); this.R(x - 1, y - 2, 1, 1, '#9a9aaa'); this.R(x + 1, y - 4, 1, 1, Math.floor(t * 10) % 2 ? '#ffb02a' : '#ff3a1a') } }
    const x = X(0) + v.va * 17, q = v.susto > 0; this.I(this.dones[q ? 'pena' : 'risa'], x - 10 + (q ? Math.sin(t * 50) * 2 : 0), 16, 20, 17); this.T('t', punto(v.total), 127, 1, '#ffd45a', 'd', '#000'); this.R(0, 0, W * Math.max(0, 1 - (v.t - VIDEO.intro) / v.dura), 1, '#ff9a3c'); void g
  }
}

const HABLA = function (g, t, d) { // Don Piña suelta una de las suyas, letra a letra
  this.don(d.cara || 'normal', -3, Math.floor(t * 8) % 2 && t < d.s.length * 0.03 ? 1 : 0); let n = Math.floor(t * 42); const y0 = 16 - (d.l.length * 8) / 2 + 2; d.l.forEach((l, i) => { this.T('t', l.slice(0, Math.max(0, n)), 35, y0 + i * 8, '#ffe9b0'); n -= l.length })
}
const letras = (l, on, c, tam = 'm') => function (x0, paso, y, t) { l.forEach((s, i) => this.T(tam, s, x0 + i * paso, y - (on(i) === 2 && t < 0.5 ? Math.abs(Math.sin(t * 14)) * 4 : 0), on(i) ? (Array.isArray(c[0]) ? c[i % c.length] : c) : '#3a2f48', 'c')) }
const mision = (m) => m.mision.t

// [segundos, prioridad, dibujo, cuándo sí]. Prioridad: 0, lo de cada golpe; 5, lo gordo
const ESCENAS = {
  bola: [2.1, 3, function (g, t, d, m) { const u = d.n >= BOLAS && !m.extra; this.O(15, 16, 11, '#aab6d0'); this.O(13, 13, 7, '#e8f0ff'); this.O(11, 11, 3, '#fff'); this.rotulo(u ? '¡ÚLTIMA!' : `BOLA ${d.n}`, `Apunta a la ${GRITO[m.objetivo] === '!' ? 'exclamación' : GRITO[m.objetivo]}`, t, { x: 30, color: u ? ROJO : ORO, sc: '#7dffc0' }) }],
  tope: [0.75, 0, function (g, t, d, m) { const p = m.topes[d.i]; if (d.amigo == null) return this.base(m); this.cara(d.amigo, 1, 0, 31, t < 0.3 ? 'happy' : 'idle'); this.T('m', this.nombres[d.amigo], 36, 3, '#fff'); for (let j = 0; j < GOLPES; j++) this.R(36 + j * 15, 18, 13, 5, j < (p.amigo === d.amigo ? p.golpes : GOLPES) ? '#3fe08a' : '#2a2438'); this.T('t', `${punto(d.n)}`, 36, 26, '#ffd45a') }, (d) => d.amigo != null],
  coche: [0.6, 0, function (g, t, d) { const x = Math.min(1, t / 0.16) * 16; for (const [s, c] of [[-1, '#ff3a5f'], [1, '#3fb0ff']]) { const a = 30 + s * (26 - x); this.R(a - 9, 15, 18, 8, c); this.R(a - 5, 10, 10, 6, c); this.R(a - 3, 11, 6, 3, '#dff'); this.O(a - 5, 24, 3, '#888'); this.O(a + 5, 24, 3, '#888') } if (t > 0.14) this.estalla(t - 0.14, 30, 14, ['#fff', '#ffd45a', '#ff9a3c'], 18); this.T('g', '¡PUM!', 92, 3, ORO, 'c'); this.T('t', punto(d.n), 92, 23, '#fff', 'c') }, () => Math.random() < 0.5],
  letra: [1, 1, function (g, t, d, m) { letras([...'PIÑAS'], (i) => (!m.letras[i] ? (i === d.i ? 2 : 1) : 0), ORO, 'g').call(this, 20, 22, 7, t); this.T('t', 'Tíralas todas y sale ???', 64, 26, '#ff8a7a', 'c') }, (d, m) => !m.malo],
  carril: [0.9, 0, function (g, t, d, m) { const a = d.y < 0, l = a ? GRITO : ['2', '0', '2', '7'], e = a ? m.ole : m.cifras; letras(l, (i) => (e[i] ? (i === d.i ? 2 : 1) : 0), a ? ROSA : AZUL, 'x').call(this, 28, 24, 6, t) }, (d, m) => (d.y < 0 ? m.ole : m.cifras).some(Boolean)],
  farol: [1.1, 1, function (g, t, d, m) { const todo = m.feria > 0; for (let i = 0; i < 5; i++) { const on = todo || m.faroles[i], x = 14 + i * 25, y = 14 + Math.sin(t * 4 + i) * 1.5; this.R(x, 0, 1, y - 8, '#6a5a50'); this.O(x + 0.5, y, 9, on ? COLOR[i] : '#2c2238'); this.R(x - 3, y - 10, 7, 2, on ? '#fff3a0' : '#4a3c50'); this.R(x - 3, y + 9, 7, 2, on ? '#fff3a0' : '#4a3c50'); this.T('m', 'FERIA'[i], x + 1, y - 5, on ? '#fff' : '#6a5a78', 'c') } this.T('t', 'Enciende los cinco', 64, 27, '#ffe9b0', 'c') }],
  amigo: [1.9, 3, function (g, t, d) { if (t < 0.12) return this.R(0, 0, W, H, '#fff'); this.cara(d.quien, 1, 0, 32); for (const [x, y, a, b] of [[0, 0, 5, 1], [0, 0, 1, 5], [28, 0, 5, 1], [32, 0, 1, 5], [0, 31, 5, 1], [0, 27, 1, 5], [28, 31, 5, 1], [32, 27, 1, 5]]) this.R(x, y, a, b, '#7dffc0'); this.rotulo(`¡${this.nombres[d.quien]}!`, d.van < AMIGOS ? `En la foto: ${d.van} de ${AMIGOS}` : '¡Estáis todos!', t, { x: 36 }) }],
  foto: [3.4, 5, function (g, t, d) { if (t < 0.16 || (t > 0.5 && t < 0.58)) return this.R(0, 0, W, H, '#fff'); for (let i = 0; i < AMIGOS; i++) this.cara(i, ((i * 20 - t * 46 + 2800) % 280) - 20, 0, 18); this.T('m', '¡FOTO DE GRUPO!', 64, 20, Math.floor(t * 8) % 2 ? ORO : VERDE, 'c') }],
  torre: [1.7, 2, function (g, t, d) { const q = '#e8b070'; this.R(9, 9, 15, 23, q); this.R(7, 8, 19, 2, '#ffe6b4'); this.R(11, 3, 11, 5, q); this.R(14, 0, 5, 3, '#3fb0ff'); for (let j = 0; j < 3; j++) { const on = t * 6 > 3 - j; this.R(12, 13 + j * 6, 3, 4, on ? '#fff3a0' : '#5a2c0c'); this.R(18, 13 + j * 6, 3, 4, on ? '#fff3a0' : '#5a2c0c') } this.O(16.5, 30 - Math.min(30, t * 70), 2.5, '#fff'); this.rotulo(d.k > 1 ? `¡GIRALDA x${d.k}!` : '¡GIRALDA!', punto(d.n), t) }],
  noria: [2.1, 2, function (g, t, d) { const a0 = t * 2.6; g.strokeStyle = '#ffe6b4'; g.lineWidth = 1; g.beginPath(); g.arc(16, 15, 12, 0, TAU); g.stroke(); g.beginPath(); for (let i = 0; i < 4; i++) { const a = a0 + (i * Math.PI) / 4; g.moveTo(16 + Math.cos(a) * 12, 15 + Math.sin(a) * 12); g.lineTo(16 - Math.cos(a) * 12, 15 - Math.sin(a) * 12) } g.moveTo(16, 15); g.lineTo(8, 32); g.moveTo(16, 15); g.lineTo(24, 32); g.stroke(); for (let i = 0; i < 8; i++) { const a = a0 + (i / 8) * TAU; this.O(16 + Math.cos(a) * 12, 15 + Math.sin(a) * 12, 2.6, i ? COLOR[i % 5] : '#fff') } this.rotulo('¡A LA NORIA!', punto(d.n), t, { color: AZUL }) }],
  martillo: [1, 1, function (g, t, d) { this.escala(d.k / 5, t); this.rotulo(['FLOJITO', 'CASI…', 'BIEN', '¡FUERTE!', '¡UY!'][Math.min(4, d.k - 1)].replace('…', ''), punto(d.n), t) }],
  campana: [1.8, 3, function (g, t, d) { this.escala(1, t); if (t > 0.3) this.estalla(t - 0.3, 16, 5, ['#fff', '#ffd45a']); this.rotulo('¡CAMPANAZO!', punto(d.n), t, { parpa: 1 }) }],
  feria: [2.6, 5, function (g, t, d) { for (let i = 0; i < 9; i++) { const x = 6 + i * 14.500, y = 4 + Math.sin((i / 8) * Math.PI) * 4 + Math.sin(t * 5 + i); this.O(x, y, 4, Math.floor(t * 8 + i) % 2 ? COLOR[i % 5] : '#4a2a48'); this.O(x, y + 26 - Math.sin((i / 8) * Math.PI) * 6, 2, COLOR[(i + Math.floor(t * 8)) % 5]) } this.T(this.cabe('¡ESTAMOS DE FERIA!', 126, 'gm'), '¡ESTAMOS DE FERIA!', 64, 10, Math.floor(t * 7) % 2 ? ORO : ROSA, 'c', '#000'); this.T('t', 'Todo vale el doble', 64, 22, '#fff', 'c', '#000') }],
  finferia: [1.1, 2, function (g, t) { this.rotulo('SE APAGAN LAS LUCES', '', t, { x: 0, color: GRIS }) }],
  malo: [2.3, 5, function (g, t) { const e = Math.min(1, t * 1.6), w = 20 + e * 26; if (Math.floor(t * 12) % 5 === 0) this.R(0, 0, W, H, '#4a0008'); this.I(this.im.malo, 20 - w / 2, 32 - w * 0.94, w); this.rotulo('¡ES «???»!', 'Dale hasta que se vaya', t, { x: 44, color: ROJO }) }],
  daño: [1.1, 3, function (g, t, d) { this.I(this.im.malo, 1 + Math.sin(t * 60) * 3 * Math.max(0, 1 - t * 2), 0, 34, 32); this.estalla(t, 18, 14, ['#ff4a3a', '#ffd45a', '#fff'], 26); this.T('g', '¡TOMA!', 84, 1, ROJO, 'c'); for (let i = 0; i < JEFE.vidas; i++) this.R(52 + i * 17, 20, 15, 5, i < d.quedan ? '#ff3a3a' : '#3a1a24'); this.T('t', punto(d.n), 84, 27, '#fff', 'c') }],
  vencido: [2.4, 5, function (g, t, d) { const x = 4 + t * t * 60; this.I(this.im.malo, x, -t * 22, 30, 28); this.O(18, 24, 6, '#b98a4a'); for (let i = 0; i < 9; i++) { const q = (t * 1.3 + i / 9) % 1; this.R(18 + (i - 4) * 8 * q, 20 - Math.sin(q * 3) * 14, 2, 2, COLOR[i % 5]) } if (t > 0.35) this.rotulo('¡A LA CALLE!', punto(d.n), t - 0.35, { x: 30, parpa: 1 }) }],
  barco: [1.6, 2, function (g, t) { this.agua(t); this.nave(-20 + Math.min(1, t * 0.9) * 44, 24 + Math.sin(t * 5)); this.rotulo('¡UN BARCO!', 'Tres golpes y al fondo', t, { x: 46, color: AZUL }) }],
  barcotoca: [1, 2, function (g, t, d) { this.agua(t); this.nave(22 + Math.sin(t * 50) * 3 * Math.max(0, 1 - t * 2), 24, 0.1); this.estalla(t, 22, 14, ['#fff', '#ffd45a', '#3fb0ff'], 24); this.rotulo(d.quedan > 1 ? '¡TOCADO!' : '¡OTRO MÁS!', punto(d.n), t, { x: 46 }) }],
  barcofin: [2.1, 4, function (g, t, d) { this.nave(22, 24 + t * t * 9, t * 0.5); this.agua(t); for (let i = 0; i < 4; i++) { const q = (t * 1.1 + i / 4) % 1; this.O(18 + i * 5, 28 - q * 16, 1.5, '#bfe9ff') } this.rotulo('¡HUNDIDO!', punto(d.n), t, { x: 46, color: VERDE, parpa: 1 }) }],
  multi: [2.3, 5, function (g, t) { for (let i = 0; i < 5; i++) { const x = (i * 31 + t * 50) % 140 - 6, y = 27 - Math.abs(Math.sin(t * 5 + i * 1.3)) * 24; this.O(x, y, 4, '#aab6d0'); this.O(x - 1, y - 1, 2, '#fff') } this.T('g', '¡MULTIBOLA!', 64, 9, Math.floor(t * 8) % 2 ? AZUL : ORO, 'c', '#000') }],
  gordo: [1.9, 5, function (g, t, d) { this.rayos(64, 16, Math.floor(t * 8) % 2 ? '#5a1030' : '#3a2a00', t * 2); const s = punto(d.n); if (t < 0.75) this.T('x', '¡EL GORDO!', 64, 6, ROSA, 'c', '#000'); else this.T('x', s, 64, 6, Math.floor(t * 12) % 2 ? ORO : ['#fff', '#fff'], 'c', '#000') }],
  tragaperras: [2.6, 4, function (g, t, d) { const k = { mil: 'pina', diezmil: 'estrella', multi: 'campana', doble: 'regalo', salva: 'bonus', amigo: 'cara', video: 'video' }[d.k], S = ['pina', 'estrella', 'campana', 'regalo', 'bonus', 'cara', 'video']; for (let i = 0; i < 3; i++) { const x = 20 + i * 31, fin = 0.85 + i * 0.32, para = t > fin; this.R(x - 1, 1, 30, 30, para ? '#ffd45a' : '#8a5a10'); this.R(x, 2, 28, 28, '#fff8e8'); g.save(); g.beginPath(); g.rect(x, 2, 28, 28); g.clip(); if (para) this.sim(k, x + 2, 4 - Math.max(0, 1 - (t - fin) * 7) * 6, 24); else { const q = t * 11 + i * 2.3, n = Math.floor(q), r = q - n; this.sim(S[n % 7], x + 2, 4 + r * 28, 24); this.sim(S[(n + 1) % 7], x + 2, -24 + r * 28, 24) } g.restore() } for (const x of [4, 118]) for (let j = 0; j < 4; j++) this.O(x + 3, 4 + j * 8, 2.5, (j + Math.floor(t * 10)) % 2 ? '#ffd45a' : '#ff3a5f') }],
  premio: [1.9, 4, function (g, t, d) { this.sim({ mil: 'pina', diezmil: 'estrella', multi: 'campana', doble: 'regalo', salva: 'bonus', amigo: 'cara', video: 'video' }[d.k], 1, 1, 30); this.rotulo(...{ mil: ['5.000', '¡Premio!'], diezmil: ['10.000', '¡Premio gordo!'], multi: ['¡OTRA BOLA!', ''], doble: ['¡DOBLE!', 'Durante 20 segundos'], salva: ['¡A SALVO!', 'Si se cuela, vuelve'], amigo: ['¡UN AMIGO!', 'Directo a la foto'], video: ['¡MINIJUEGO!', ''] }[d.k], t, { parpa: 1 }) }],
  mult: [1.6, 4, function (g, t, d) { this.rayos(64, 16, '#0a3a2a', t * 2); const e = Math.max(0, 1 - t * 4) * 30; this.T('x', `x${d.m}`, 30, 6 - e, VERDE, 'c', '#000'); this.T('m', may(d.que).replace('¡¡', '¡'), 86, 4, '#fff', 'c', '#000'); this.T('m', `TODO x${d.m}`, 88, 18, ORO, 'c', '#000') }],
  punteria: [1.5, 3, function (g, t, d) { for (const [r, c] of [[14, '#ff3a5f'], [10, '#fff'], [6, '#ff3a5f'], [2, '#fff']]) this.O(16, 16, r * sale(t), c); this.rotulo('¡PUNTERÍA!', punto(d.n), t, { color: VERDE }) }],
  orbita: [1, 1, function (g, t, d) { g.strokeStyle = '#3fb0ff'; g.lineWidth = 2; g.beginPath(); g.arc(16, 18, 12, Math.PI, Math.PI + Math.min(1, t * 3) * Math.PI); g.stroke(); this.rotulo('¡VUELTA!', punto(d.n), t, { color: AZUL }) }],
  combo: [1.2, 2, function (g, t, d) { this.rayos(64, 16, '#3a1038', t * 3); this.T('x', `COMBO x${d.k}`, 64, 6, ['#fff', COLOR[d.k % 5]], 'c', '#000') }],
  salvabolas: [1.3, 2, function (g, t) { for (let x = 0; x < W; x += 6) this.R(x, 26 - Math.sin((x / W) * Math.PI) * -3, 4, 1, '#3fe08a'); this.rotulo('RED PUESTA', 'Si se cuela, vuelve', t, { x: 0, color: VERDE }) }],
  salvada: [1.5, 4, function (g, t) { this.don('guino'); this.O(30, 30 - Math.min(26, t * 60), 3, '#fff'); this.rotulo('¡SALVADA!', 'Esta la pago yo', t, { color: VERDE }) }],
  petardo: [1.5, 2, function (g, t, d) { const y = 30 - t * 46; if (y > 6) { this.R(14, y, 4, 7, '#ff3a5f'); this.R(15, y - 2, 2, 2, '#fff3a0'); for (let i = 0; i < 5; i++) this.R(14 + Math.random() * 4, y + 8 + i * 3, 2, 2, ['#ffb02a', '#ff5a1a', '#fff3a0'][i % 3]) } else this.estalla((6 - y) / 46, 16, 9, ['#ff9a3c', '#ffd45a', '#fff', '#ff4d6d'], 20); this.rotulo('¡A LA FERIA!', punto(d.n), t, { color: ORO }) }],
  caseta: [1.5, 2, function (g, t, d) { for (let i = 0; i < 3; i++) { const on = i < d.van, x = 3 + i * 14; g.strokeStyle = '#cfe8ff'; g.lineWidth = 1; g.strokeRect(x + 0.5, 8.5, 9, 20); if (on) { const l = i === d.van - 1 ? Math.min(1, t * 2.5) : 1; this.R(x + 1, 28 - 17 * l, 8, 17 * l, '#ffe27a'); this.R(x + 2, 30 - 17 * l, 3, 2, '#fff'); this.R(x + 6, 3, 1, 9, '#3fe08a') } } this.rotulo('REBUJITO', `Llevas ${d.van} de 3`, t, { x: 46, color: VERDE }) }],
  rebujito: [2.3, 5, function (g, t) { for (let i = 0; i < 26; i++) this.R((i * 29 + t * 10) % W, (i * 17 + t * 34) % H, 2, 2, COLOR[i % 5]); this.T('g', '¡FIESTA EN LA', 64, 0, VERDE, 'c', '#000'); this.T('g', 'CASETA!', 64, 16, ORO, 'c', '#000') }],
  mision: [2.5, 4, function (g, t, d, m) { if (t < 1.5) { this.rayos(64, 16, '#0a3a2a', t); this.T('m', '¡MISIÓN CUMPLIDA!', 64, 3, VERDE, 'c', '#000'); this.T('m', punto(d.n), 64, 18, Math.floor(t * 9) % 2 ? ORO : '#fff', 'c', '#000') } else { this.T('t', `Misión ${m.hechas + 1}`, 64, 3, '#ffb0d0', 'c'); const s = mision(m), k = this.cabe(s, 126, 'gmt'); this.T(k, s, 64, 12, '#fff', 'c') } }],
  extra: [1.9, 5, function (g, t) { const e = rebote(Math.min(1, t * 1.6)); this.O(16, 42 - e * 26, 11, '#3fe08a'); this.O(14, 39 - e * 26, 6, '#d8ffe8'); this.rotulo('¡BOLA EXTRA!', '', t, { color: VERDE, parpa: 1 }) }],
  todas: [3.6, 5, function (g, t, d) { for (let i = 0; i < 5; i++) { const q = (t + i * 0.37) % 1.1; this.estalla(q, 12 + ((i * 47) % 104), 8 + ((i * 13) % 14), [COLOR[i], '#fff'], 16) } this.T('g', t < 1.6 ? '¡TODAS!' : punto(d.n), 64, 3, ORO, 'c', '#000'); this.T('m', 'LAS MISIONES', 64, 20, '#fff', 'c', '#000') }],
  adelanta: [2.1, 4, function (g, t, d) { const e = Math.min(1, t * 1.8), a = (1 - Math.cos(e * Math.PI)) / 2; this.cara(d.quien, 2, 4 + a * 22, 24, 'idle'); this.cara(d.yo, 14, 30 - a * 30, 24); this.rotulo('¡ADELANTAS!', `A ${this.nombres[d.quien]}`, t, { x: 42, color: ROSA }) }],
  record: [1.9, 4, function (g, t) { this.sim('estrella', 2, 2, 28); this.rotulo('¡TU RÉCORD!', 'De hoy', t, { parpa: 1 }) }],
  lider: [2.2, 4, function (g, t, d) { this.cara(d.yo, 1, 2, 30); this.R(7, 0, 18, 3, '#ffd45a'); for (const x of [7, 15, 23]) this.R(x, -2 + Math.round(Math.sin(t * 6 + x)), 2, 4, '#fff3a0'); this.rotulo('¡EN CABEZA!', 'El bote es tuyo, de momento', t, { parpa: 1 }) }],
  cobra: [1.6, 3, function (g, t, d) { for (let i = 0; i < 7; i++) this.I(this.im.moneda, (i * 41 + 3) % 118, ((t * 60 + i * 19) % 50) - 14, 12); this.rotulo(`COBRAS ${d.paga}`, 'Si se acaba ahora', t, { x: 0 }) }],
  aviso: [1.2, 4, function (g, t) { if (Math.floor(t * 8) % 2) this.R(0, 0, W, H, '#4a2a00'); this.don('harto'); this.rotulo('¡CUIDADO!', 'Una más y es falta', t, { color: ROJO }) }],
  falta: [2.4, 5, function (g, t) { this.R(0, 0, W, H, Math.floor(t * 7) % 2 ? '#7a0010' : '#1a0004'); this.T('x', '¡FALTA!', 64, 6, ['#fff', '#ffb0b0'], 'c', '#000') }],
  pierde: [2.5, 4, function (g, t, d, m) { // salpica, y luego cuenta lo que se lleva por amigos y torres
    if (t < 0.9) { for (let x = 0; x < W; x++) { const y = 24 + Math.sin(x * 0.2 + t * 7) * 2 + Math.sin(x * 0.07 - t * 4) * 1.5; this.R(x, y, 1, 32 - y, x % 3 ? '#1f6fc0' : '#2f8fe0') } const y = -6 + t * 90; if (y < 24) this.O(64, y, 5, '#e8f0ff'); else this.estalla((t - 0.33) * 1.3, 64, 20, ['#bfe9ff', '#fff'], 26); this.T('m', d.quedan ? '¡AL RÍO!' : 'SE ACABÓ', 64, 2, '#fff', 'c', '#000'); return }
    const q = Math.min(1, (t - 0.9) / 0.8); if (!d.bonus) return this.rotulo(d.quedan ? `QUEDA${d.quedan > 1 ? 'N' : ''} ${d.quedan}` : 'FIN', d.quedan ? 'Otra bola' : '', t - 0.9, { x: 0 }); this.T('t', `${d.amigos} ${d.amigos === 1 ? 'amigo' : 'amigos'}, ${d.torres} ${d.torres === 1 ? 'torre' : 'torres'}${d.por > 1 ? `, todo x${d.por}` : ''}`, 64, 3, '#ffe9b0', 'c'); this.T('g', `+${punto(d.bonus * q)}`, 64, 13, q < 1 ? '#fff' : ORO, 'c'); void m }],
  fin: [9, 6, function (g, t, d, m) { this.T(this.cabe(punto(m.puntos), 126), punto(m.puntos), 64, 6, ORO, 'c') }],
}
Dmd.prototype.agua = function (t) { for (let x = 0; x < W; x++) { const y = 26 + Math.sin(x * 0.2 + t * 6) * 1.4 + Math.sin(x * 0.07 - t * 4); this.R(x, y, 1, 32 - y, x % 3 ? '#1f6fc0' : '#2f8fe0') } }
Dmd.prototype.nave = function (x, y, gira = 0) { const g = this.g; g.save(); g.translate(x, y); g.rotate(-gira); this.R(-16, -6, 30, 5, '#f2f6ff'); this.R(-14, -1, 26, 2, '#c81d38'); this.R(14, -5, 4, 3, '#f2f6ff'); this.R(-10, -12, 16, 6, '#ffe9c0'); for (let i = 0; i < 4; i++) this.R(-8 + i * 4, -10, 2, 3, '#ff9a3c'); this.R(-5, -18, 4, 6, '#ff3a5f'); g.restore() }
Dmd.prototype.sim = function (k, x, y, d) { if (k === 'video') { const e = d / 11; BICHO.forEach((f, j) => [...f].forEach((v, i) => v === '1' && this.R(x + (i + 1) * e, y + (j + 2) * e, Math.ceil(e), Math.ceil(e), '#7a3fe0'))); return } if (k === 'cara') this.cara(11, x, y, d); else this.I(this.im[k], x, y, d) }
Dmd.prototype.escala = function (q, t) { const n = Math.min(q, t * 3.4); for (let j = 0; j < 8; j++) this.R(10, 28 - j * 3, 12, 2, n > j / 8 ? ['#3fb0ff', '#3fe08a', '#ffd45a', '#ff3a5f'][j >> 1] : '#2a2438'); this.O(16, 4, 3, q >= 1 && t > 0.3 ? '#fff3a0' : '#8a6a1a') }
