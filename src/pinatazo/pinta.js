// El pintor de Piñatazo. Cada fotograma copia el fondo ya hecho y encima pone piñatas, equipo, proyectiles y efectos.
// Los efectos salen de lo que cuenta el motor en `ev`. Nada parpadea a pantalla completa.
import { faceKey } from '../caras'
import { todosLooks } from '../looks'
import { mini } from '../zonas/figuras'
import { COSA, INK, MARCO, arbol, cad, caraRoscon, el, estrella, ll, pinata, tr } from './arte'
import { COSAS, EQUIPO, MAPAS, PINATAS, QUIEN, TODOS } from './datos'
import { pintaFondo } from './fondo'
import { ALTO, ANCHO, CUERPO, camino, punto } from './motor'
import { son } from './son'

const { PI, sin, cos, min, max, ceil, round, hypot, abs } = Math, TAU = PI * 2, FIG = 0.66 // tamaño de los muñecos
const ESTRELLA = estrella(5, 5, 2.3), CONFETI = ['#ff4f97', '#ffd23f', '#3fbf6a', '#3f9bff', '#a45cf0', '#ffffff']
const quieto = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

export class Pintor {
  constructor(lienzo) { this.l = lienzo; this.c = lienzo.getContext('2d', { alpha: false }); this.sellos = new Map(); this.figs = {}; this.part = []; this.textos = []; this.ondas = []; this.rayos = []; this.manchas = []; this.dicen = []; this.tiembla = 0; this.t = 0; this.cartel = null; this.nieve = Array.from({ length: 46 }, () => [Math.random(), Math.random(), 0.5 + Math.random()]) }
  // ancho y alto en píxeles de CSS. caja: el trozo de pantalla libre de paneles, donde tiene que caber el tablero
  mide(w, h, dpr, mapa, caja = { x: 0, y: 0, w, h }) {
    const clave = [w, h, dpr, mapa, caja.x, caja.y, caja.w, caja.h].join(); if (clave === this.clave) return
    this.clave = clave; this.dpr = dpr; this.W = round(w * dpr); this.H = round(h * dpr); this.l.width = this.W; this.l.height = this.H; this.l.style.width = `${w}px`; this.l.style.height = `${h}px`
    const k = min(caja.w / ANCHO, caja.h / ALTO), S = k * dpr
    this.ox = (caja.x + (caja.w - ANCHO * k) / 2) / k; this.oy = (caja.y + (caja.h - ALTO * k) / 2) / k
    if (abs(S - (this.S || 0)) > 0.001) { this.S = S; this.sellos.clear(); this.figuras() }
    this.fondo = pintaFondo(mapa, this.W, this.H, S, this.ox, this.oy); this.mapa = mapa
  }
  async figuras() {
    const S = this.S, q = S * FIG * 1.06, nombres = Object.keys(todosLooks())
    for (const k of QUIEN) { const m = await mini({ name: nombres.find((n) => faceKey(n) === k) || EQUIPO[k].name }, q, ['quieto', 'lanza', 'gana', 'usa', 'golpe']); if (S !== this.S) return; this.figs[k] = m }
  }
  aMapa(x, y) { return [x * this.dpr / this.S - this.ox, y * this.dpr / this.S - this.oy] }
  aPantalla(x, y) { return [(x + this.ox) * this.S / this.dpr, (y + this.oy) * this.S / this.dpr] }
  // Un dibujo ya pintado a su tamaño
  sello(id, m, f, k = 1) { let s = this.sellos.get(id); if (!s) { const q = this.S * k, l = document.createElement('canvas'); l.width = l.height = ceil(m * 2 * q) + 2; const c = l.getContext('2d'); c.translate(l.width / 2, l.height / 2); c.scale(q, q); cad(c); f(c); s = { l, r: l.width / q / 2 }; this.sellos.set(id, s) } return s }
  estampa(s, x, y, a = 0, sx = 1, sy = 1) { const c = this.c; c.save(); c.translate(x, y); if (a) c.rotate(a); if (sx !== 1 || sy !== 1) c.scale(sx, sy); c.drawImage(s.l, -s.r, -s.r, s.r * 2, s.r * 2); c.restore() }
  cosa(k, f = 0) { const [m, g] = COSA[k]; return this.sello(`c${k}${f}`, m, (c) => g(c, f)) }

  // ---------- efectos ----------
  confeti(x, y, cols, n, v = 150, k = 1) { if (quieto) n = ceil(n / 3); for (let i = 0; i < n && this.part.length < 420; i++) { const a = Math.random() * TAU, q = v * (0.35 + Math.random() * 0.8); this.part.push({ x, y, vx: cos(a) * q, vy: sin(a) * q - v * 0.5, a: Math.random() * 6, g: 9 * (Math.random() - 0.5), t: 0, d: 0.45 + Math.random() * 0.45, col: cols[i % cols.length], w: (3 + Math.random() * 4) * k, dulce: i % 5 === 4 }) } }
  onda(x, y, r, col, d = 0.35, w = 5, lleno) { this.ondas.push({ x, y, r, col, d, t: 0, w, lleno }) }
  texto(x, y, t, col = '#fff', k = 22, d = 0.9) { if (this.textos.length < 40) this.textos.push({ x, y, s: t, col, k, t: 0, d }) }
  dice(c, t, d = 2.2) { this.dicen = this.dicen.filter((q) => q.c !== c).slice(-2); this.dicen.push({ c, s: t, t: 0, d }) }
  eventos(p) {
    for (const e of p.ev) {
      const x = e.x, y = e.y
      switch (e.k) {
        case 'toca': this.confeti(e.e.x + (Math.random() - 0.5) * e.e.K.r, e.e.y + (Math.random() - 0.5) * e.e.K.r, e.e.K.papel, e.e.K.grande ? 2 : 1, 110); son.toca(); break
        case 'clonc': this.onda(x, y, 20, 'rgba(255,255,255,.9)', 0.18, 3); son.clonc(); break
        case 'tiro': son.tiro(e.b); break
        case 'bum': this.onda(x, y, e.r, '#ffb02e', 0.3, 9, 'rgba(255,214,90,.5)'); this.confeti(x, y, ['#ffb02e', '#ff6a2b', '#5a4a44', '#ffe27a'], 12, 190, 1.2); if (e.r > 100) this.tiembla = max(this.tiembla, 5); son.bum(); break
        case 'charco': this.onda(x, y, e.r, '#e64a6b', 0.35, 5, 'rgba(230,74,107,.35)'); this.confeti(x, y, ['#e64a6b', '#ffb3c7'], 8, 130); son.charco(); break
        case 'nube': this.onda(x, y, e.r, 'rgba(120,225,214,.9)', 0.5, 4, 'rgba(120,225,214,.38)'); break
        case 'pulso': this.onda(e.c.x, e.c.y - 10, e.r, e.b === 'risa' ? '#ff8fb5' : '#ff9fc0', 0.34, 8); son.pulso(e.b); break
        case 'rayo': this.rayos.push({ l: e.l, t: 0 }); son.rayo(); break
        case 'sello': this.manchas.push({ x, y, t: 0, d: 0.55, k: e.grande ? 1.3 : 1 }); son.sello(); break
        case 'echa': this.confeti(x, y, ['#d3283f', '#fff'], 10, 170); break
        case 'duda': this.texto(e.c.x, e.c.y - 96, '¿Y eso cómo te hace sentir?', '#fff', 17, 1.5); for (const q of e.l.slice(0, 8)) this.texto(q.x, q.y - 26, '¿?', '#ffe27a', 20, 1); break
        case 'celo': this.onda(e.e.x, e.e.y, 120, 'rgba(255,226,122,.75)', 0.4, 4); break
        case 'despega': this.confeti(x, y, ['#f6d98a', '#fff3c9'], 4, 90); break
        case 'petardo': this.onda(x, y, 34, '#ffb02e', 0.2, 5); son.bum(); break
        case 'gasta': this.confeti(x, y, ['#fff', '#ffe27a'], 8, 120); break
        case 'maldad': for (const c of e.l) { this.rayos.push({ l: [[e.e.x, e.e.y], [c.x, c.y - 40]], t: 0, celo: 1 }); this.texto(c.x, c.y - 96, '¡Pegado!', '#ffe27a', 20, 1.2) } son.grande(); break
        case 'escapa': this.texto(x, y - 40, `−${e.n} 🎁`, '#ff6a7a', 28, 1.3); this.onda(x, y, 70, '#ff4f6a', 0.4, 6); son.escapa(); break
        case 'pon': if (EQUIPO[e.c.k]) { this.dice(e.c, EQUIPO[e.c.k].dice, 2.6) } this.onda(e.c.x, e.c.y, 50, '#fff', 0.35, 5); this.confeti(e.c.x, e.c.y, ['#fff', '#ffe9c0'], 10, 130); son.pon(); break
        case 'mejora': this.texto(e.c.x, e.c.y - 100, e.m.n, '#ffe27a', e.tope ? 26 : 20, 1.6); this.onda(e.c.x, e.c.y - 20, e.tope ? 110 : 60, '#ffd23f', e.tope ? 0.7 : 0.4, 6); this.confeti(e.c.x, e.c.y - 40, CONFETI, e.tope ? 46 : 14, e.tope ? 260 : 160, e.tope ? 1.3 : 1); son.mejora(e.tope); e.c.fiesta = this.t + (e.tope ? 1.6 : 0.6); break
        case 'cafe': this.texto(e.c.x, e.c.y - 100, '☕', '#fff', 30, 1.1); this.onda(e.c.x, e.c.y - 20, 50, '#c98a4b', 0.4, 5); son.mejora(false); break
        case 'vende': this.confeti(e.c.x, e.c.y - 20, ['#ffd23f', '#fff3b0'], 16, 150); son.moneda(); break
        case 'paga': this.texto(e.c.x, e.c.y - 96, `+${e.n}`, '#ffe27a', 24, 1.4); this.confeti(e.c.x, e.c.y - 40, ['#ffd23f', '#fff3b0', '#ff8fb5'], 14, 170); son.moneda(); break
        case 'activa': son.activa(); this.grande(e, p); break
        case 'todos': son.activa(); son.grande(); this.tiembla = quieto ? 0 : 10; this.foto = { t: 0 }; break
        case 'rompe': this.revienta(e); break
        default: break
      }
    }
  }
  grande(e, p) {
    const c = e.c, n = { ctrlz: 'Ctrl + Z', ohlala: 'Oh là là!', general: 'Anestesia general', aereo: '¡Apoyo aéreo!', cinturones: 'Abróchense los cinturones', alumbrado: '¡El alumbrado!' }[e.q]
    this.cartel = { s: n, k: c.k, t: 0, d: 1.5 }
    if (e.q === 'ctrlz') this.rebobina = 0.8
    if (e.q === 'general') this.onda(c.x, c.y, 900, 'rgba(120,225,214,.8)', 1, 20, 'rgba(120,225,214,.2)')
    if (e.q === 'aereo') { this.avion = { t: 0 }; this.tiembla = quieto ? 0 : 7 }
    if (e.q === 'cinturones') this.tiembla = quieto ? 0 : 9
    if (e.q === 'ohlala') for (const q of p.equipo) this.onda(q.x, q.y - 10, 60, '#ffe27a', 0.6, 5)
    if (e.q === 'alumbrado') for (const q of p.pinatas.slice(0, 40)) this.rayos.push({ l: [[q.x + (Math.random() - 0.5) * 60, q.y - 260], [q.x, q.y]], t: 0 })
  }

  // ---------- un fotograma ----------
  // ui: { elegido, sombra: { k, x, y, vale } }
  dibuja(p, ui, dt) {
    const c = this.c, S = this.S; if (!this.fondo) return
    this.t += dt; this.eventos(p); p.ev.length = 0
    this.tiembla = max(0, this.tiembla - dt * 14); const tx = this.tiembla ? sin(this.t * 71) * this.tiembla * S * 0.5 : 0, ty = this.tiembla ? cos(this.t * 83) * this.tiembla * S * 0.5 : 0
    c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(this.fondo, round(tx), round(ty)); 
    c.setTransform(S, 0, 0, S, this.ox * S + tx, this.oy * S + ty); cad(c)
    const sel = ui.elegido
    for (const q of p.cosas) this.cosaCamino(q)
    if (sel) this.alcance(sel.x, sel.y, sel.s.rango, true)
    if (ui.sombra) this.sitio(p, ui.sombra)
    for (const k of p.equipo) if (k.s.charla) { el(c, k.x, k.y - 6, k.s.rango, k.s.rango); c.fillStyle = 'rgba(138,59,59,.07)'; c.fill() }
    this.peana(p, sel)
    // de arriba abajo, para que lo de delante tape a lo de detrás
    const M = MAPAS[p.mapa], todo = []
    for (const e of p.pinatas) todo.push([e.y + (e.K.grande ? 12 : 0), e, 0]); for (const q of p.equipo) todo.push([q.y + 6, q, 1]); for (const a of p.aliados) todo.push([a.y, a, 2]); todo.push([M.arbol[1] + 20, null, 3])
    todo.sort((a, b) => a[0] - b[0]); for (const [, q, n] of todo) n === 0 ? this.pinata(q) : n === 1 ? this.companero(q, p, q === sel) : n === 2 ? this.aliado(q) : this.arbol(p, M)
    for (const b of p.balas) this.bala(b)
    this.encima(dt)
    if (p.mapa === 'pinos' && !quieto) { c.fillStyle = 'rgba(255,255,255,.85)'; for (const n of this.nieve) { const y = ((n[1] + this.t * 0.035 * n[2]) % 1) * (this.H / S) - this.oy, x = ((n[0] + sin(this.t * 0.4 + n[1] * 9) * 0.02 + 1) % 1) * (this.W / S) - this.ox; c.beginPath(); c.arc(x, y, 1.4 + n[2] * 1.5, 0, TAU); c.fill() } }
    this.carteles(dt, p)
  }
  revienta(e) { // e: aviso 'rompe'
    const k = e.e.k, K = PINATAS[k], g = K.grande; this.confeti(e.x, e.y, K.papel, g ? 46 : p5(this.part.length), g ? 300 : 165, g ? 1.7 : 1); this.onda(e.x, e.y, K.r * (g ? 2.1 : 1.35), '#fff', g ? 0.4 : 0.16, g ? 8 : 4)
    if (g) { this.tiembla = quieto ? 0 : max(this.tiembla, k === 'trineo' ? 4 : 9); this.confeti(e.x, e.y, CONFETI, 30, 220, 1.5) } son.rompe(k)
  }
  alcance(x, y, r, vale) { const c = this.c; el(c, x, y - 4, r, r); c.fillStyle = vale ? 'rgba(255,255,255,.2)' : 'rgba(255,40,60,.26)'; c.fill(); c.strokeStyle = vale ? 'rgba(255,255,255,.85)' : 'rgba(255,90,100,.95)'; c.lineWidth = 2.6; c.stroke() }
  sitio(p, s) {
    const c = this.c; if (EQUIPO[s.k]) { this.alcance(s.x, s.y, EQUIPO[s.k].s.rango, s.vale); el(c, s.x, s.y, CUERPO, CUERPO * 0.62); ll(c, s.vale ? 'rgba(90,220,120,.55)' : 'rgba(255,60,80,.6)', '#fff', 2.4); c.globalAlpha = 0.85; this.figura(s.k, 'quieto', s.x, s.y, 1, 1); c.globalAlpha = 1 } else { if (!s.vale) this.alcance(s.x, s.y, 40, false); c.globalAlpha = s.vale ? 0.95 : 0.6; this.estampa(this.cosa(s.k), s.x, s.y); c.globalAlpha = 1 }
  }
  cosaCamino(q) { const c = this.c; if (q.k === 'polvoron') { const a = min(1, q.t / 4); c.globalAlpha = 0.35 + 0.65 * a; this.estampa(this.cosa('polvoron'), q.x, q.y); c.globalAlpha = 1 } else { const k = 0.6 + 0.4 * min(1, q.perf / COSAS.petardos.perf); this.estampa(this.cosa('petardos'), q.x, q.y, 0, k, k) } }

  pinata(e) {
    const c = this.c, k = e.k, K = e.K, m = MARCO[k], g = K.grande, va = e.para > 0 && !g ? 0 : 1, f = va ? ((this.t * (e.v / (g ? 13 : 15)) * (1 - e.lento) + e.id * 0.7) % 4) | 0 : 0, roto = g ? (e.vida < e.tope * 0.34 ? 2 : e.vida < e.tope * 0.67 ? 1 : 0) : 0
    if (abs(cos(e.a)) > 0.25) e.mira = cos(e.a) < 0 ? -1 : 1; const mira = (e.mira || 1) * (e.atras > 0 ? -1 : 1)
    const bota = va ? abs(sin(this.t * e.v * 0.1 + e.id)) * (g ? 2 : 3.4) : 0 // pequeño bote al andar
    c.fillStyle = 'rgba(20,10,40,.26)'; el(c, e.x + 2, e.y + K.r * 0.92, K.r * 0.95, K.r * 0.34); c.fill()
    const s = this.sello(`p${k}${k === 'roscon' ? 0 : f}${e.inc ? 1 : 0}${roto}`, m, (q) => { if (k === 'roscon') { q.save(); pinata(q, k, 0, false, roto); q.restore() } else pinata(q, k, f, e.inc, roto) })
    const gp = e.golpe > -5 ? max(0, 1 - ((e.gv === e.golpe ? (e.gt += 0.016) : ((e.gv = e.golpe), (e.gt = 0))) / 0.12)) : 0, z = 1 + gp * (g ? 0.035 : 0.14)
    if (k === 'roscon') { this.estampa(s, e.x, e.y - bota, (e.d / 63) * (e.mira || 1), z, z); this.estampa(this.sello(`cr${e.inc ? 1 : 0}`, 32, (q) => caraRoscon(q, e.inc)), e.x, e.y - bota, 0, mira, 1) } else this.estampa(s, e.x, e.y - bota, e.para > 0 && !g ? 0.16 * mira : 0, mira * z, z)
    if (e.celo > 0) this.estampa(this.sello('celo', 26, (q) => { for (const a of [0.7, -0.7]) { q.save(); q.rotate(a); q.beginPath(); q.roundRect(-24, -5, 48, 10, 1.5); ll(q, 'rgba(250,226,150,.85)', 'rgba(150,110,30,.7)', 1.2); q.restore() } }), e.x, e.y - 4, 0, K.r / 22, K.r / 22)
    if (e.para > 0) for (let i = 0; i < 2; i++) { const u = (this.t * 0.8 + i * 0.5 + e.id * 0.13) % 1; this.letra('z', e.x + K.r * 0.5 + u * 12, e.y - K.r - u * 20, 13 + i * 4, '#fff', 1 - u) }
    if (e.dot) { const u = (this.t * 1.4 + e.id * 0.37) % 1; c.fillStyle = e.dot.duro || e.dot.c < 0.75 ? `rgba(150,220,40,${1 - u})` : `rgba(230,74,107,${1 - u})`; el(c, e.x - K.r * 0.4 + sin(e.id) * 8, e.y - u * 16, 3.6 * (1 - u * 0.4)); c.fill() }
    if (e.marcaT > 0) { c.strokeStyle = '#ffe27a'; c.lineWidth = 2.2; el(c, e.x, e.y, K.r + 5); c.setLineDash([6, 6]); c.stroke(); c.setLineDash([]) }
    if (e.lento > 0.3) { c.fillStyle = 'rgba(150,220,255,.3)'; el(c, e.x, e.y, K.r * 0.95); c.fill() }
    if (g || (K.elfo && e.vida < e.tope)) { const w = g ? K.r * 1.7 : 34, y = e.y - K.r - (k === 'reno' ? 42 : k === 'malo' ? 24 : 18); c.fillStyle = INK; c.beginPath(); c.roundRect(e.x - w / 2 - 2, y - 2, w + 4, 10, 5); c.fill(); c.fillStyle = '#5a2236'; c.fillRect(e.x - w / 2, y, w, 6); c.fillStyle = e.vida > e.tope * 0.5 ? '#63d66f' : e.vida > e.tope * 0.25 ? '#ffc93a' : '#ff5266'; c.fillRect(e.x - w / 2, y, max(2, (w * e.vida) / e.tope), 6) }
  }
  aliado(a) { const c = this.c, f = (a.t * 9) % 4 | 0, m = cos(a.a) > 0.1 ? -1 : 1; c.fillStyle = 'rgba(20,10,40,.24)'; el(c, a.x, a.y + (a.k === 'paso' ? 34 : 18), a.k === 'paso' ? 46 : 17, a.k === 'paso' ? 12 : 6); c.fill(); this.estampa(this.cosa(a.k, f), a.x, a.y - (a.k === 'elfo' ? abs(sin(a.t * 9)) * 4 : 0), 0, m, 1) }
  arbol(p, M) { const n = p.vidas <= 0 ? 0 : min(4, ceil((p.vidas / p.D.vidas) * 4)); this.estampa(this.sello(`a${n}`, 96, (q) => { q.translate(0, 20); arbol(q, n) }), M.arbol[0], M.arbol[1] - 20) }

  peana(p, sel) {
    const c = this.c
    for (const q of p.equipo) {
      const E = EQUIPO[q.k], oro = q.a === 3 || q.b === 3, n = oro ? 2 : q.a + q.b > 1 ? 1 : 0
      if (oro && !quieto) { c.save(); c.translate(q.x, q.y); c.scale(1, 0.62); c.rotate(this.t * 0.5); c.fillStyle = 'rgba(255,214,80,.34)'; for (let i = 0; i < 8; i++) { c.rotate(TAU / 8); c.beginPath(); c.moveTo(0, 0); c.lineTo(-9, -48); c.lineTo(9, -48); c.closePath(); c.fill() } c.restore() }
      this.estampa(this.sello(`b${q.k}${n}`, 40, (g) => { el(g, 3, 9, 32, 19); g.fillStyle = 'rgba(20,10,40,.28)'; g.fill(); for (const [y, col] of [[7, '#6b3a18'], [0, n === 2 ? '#ffc93a' : n ? '#dfe6ee' : '#c98a4b']]) { el(g, 0, y, 30, 18); ll(g, col, INK, 2.4) } el(g, 0, 0, 23, 13); ll(g, E.color, 'rgba(255,255,255,.55)', 2) }), q.x, q.y)
      if (q === sel) { el(c, q.x, q.y, 35, 22); c.strokeStyle = '#fff'; c.lineWidth = 3.4; c.stroke() }
      if (q.pareja) { const o = p.esta(q.pareja); if (o && q.id < o.id) { c.strokeStyle = 'rgba(255,111,160,.75)'; c.lineWidth = 3; c.setLineDash([3, 9]); c.lineDashOffset = -this.t * 14; c.beginPath(); c.moveTo(q.x, q.y); c.lineTo(o.x, o.y); c.stroke(); c.setLineDash([]); this.estampa(this.sello('cora', 12, (g) => tr(g, 'M0 9Q-12 0 -9 -6Q-5 -11 0 -5Q5 -11 9 -6Q12 0 0 9z', '#ff5f92', INK, 1.800)), (q.x + o.x) / 2, (q.y + o.y) / 2, 0, 1 + sin(this.t * 4) * 0.08, 1 + sin(this.t * 4) * 0.08) } }
    }
  }
  figura(k, pose, x, y, mira = 1, z = 1, dy = 0) {
    const f = this.figs[k], c = this.c; if (!f) { el(c, x, y - 34, 17); ll(c, EQUIPO[k].color, INK, 2); return }
    const i = max(0, f.ks.indexOf(pose)), e = FIG / f.q * z; c.save(); c.translate(x, y + dy); c.scale(mira, 1); c.drawImage(f.hoja, i * f.w, 0, f.w, f.h, -f.px * e, -f.py * e, f.w * e, f.h * e); c.restore()
  }
  companero(q, p, sel) {
    const c = this.c, d = p.t - q.tira, pega = q.pegado > 0, caja = q.s.tipo === 'caja', fiesta = q.fiesta > this.t || p.fin === 'ganada', tiro = d >= 0 && d < 0.17
    const pose = pega ? 'golpe' : fiesta ? 'gana' : tiro ? (q.s.tipo === 'pulso' ? 'gana' : 'lanza') : caja ? 'usa' : 'quieto'
    const aire = sin(this.t * 2.6 + q.id) * 1.1, oro = q.a === 3 || q.b === 3, z = (oro ? 1.1 : 1) * (1 + (tiro ? 0.03 : 0))
    this.figura(q.k, pose, q.x, q.y + 2, q.gira, z, tiro ? -2 : aire * 0.6)
    if (!pega && !fiesta && !tiro && COSA[q.s.bala]?.[0] > 2 && !['voz'].includes(q.s.bala)) { const b = this.cosa(q.s.bala), e = min(1, 15 / COSA[q.s.bala][0]); this.estampa(b, q.x + q.gira * 23 * z, q.y - 18 * z + aire, q.gira < 0 ? 0.5 : -0.5, e * q.gira, e) }
    if (oro) this.estampa(this.sello('corona', 14, (g) => tr(g, 'M-10 6L-12 -7L-5 -1L0 -10L5 -1L12 -7L10 6z', '#ffd23f', INK, 2)), q.x + q.gira * 1, q.y - 91 * z + aire)
    if (pega) this.estampa(this.sello('celo2', 30, (g) => { for (const [a, y] of [[0.3, -4], [-0.35, 6]]) { g.save(); g.translate(0, y); g.rotate(a); g.beginPath(); g.roundRect(-26, -5, 52, 10, 1.5); ll(g, 'rgba(250,226,150,.9)', 'rgba(150,110,30,.8)', 1.4); g.restore() } }), q.x, q.y - 24)
    if (p.ohlala > 0) { c.fillStyle = '#ffe27a'; for (let i = 0; i < 3; i++) { const u = (this.t * 1.3 + i / 3) % 1; c.globalAlpha = 1 - u; c.save(); c.translate(q.x + sin(i * 2.4) * 24, q.y - 20 - u * 50); c.fill(ESTRELLA); c.restore() } c.globalAlpha = 1 }
    const n = q.a + q.b; if (n && (sel || n > 0)) for (let i = 0; i < n; i++) { c.save(); c.translate(q.x + (i - (n - 1) / 2) * 9.5, q.y + 15); c.fillStyle = i < q.a ? '#ffe27a' : '#8fe3ff'; c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, 3.4, 0, TAU); c.stroke(); c.fill(); c.restore() }
  }
  bala(b) {
    const c = this.c, k = b.k
    if (b.obus) { const q = min(1, b.t / b.dura); c.fillStyle = 'rgba(20,10,40,.24)'; el(c, b.x0 + (b.x1 - b.x0) * q, b.y0 + 30 + (b.y1 - b.y0 - 30) * q, 9, 4); c.fill(); this.estampa(this.cosa(k), b.x, b.y, b.a * 0.7); return }
    const z = k === 'voz' ? 0.6 + b.t * 1.3 : k === 'libro' ? (b.r / 17) : 1
    if (k === 'agua' || k === 'acido') { c.strokeStyle = k === 'agua' ? 'rgba(140,220,255,.55)' : 'rgba(190,240,70,.55)'; c.lineWidth = 6; c.beginPath(); c.moveTo(b.x, b.y); c.lineTo(b.x - b.vx * 0.05, b.y - b.vy * 0.05); c.stroke() }
    if (k === 'avion') { c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 3; c.beginPath(); c.moveTo(b.x, b.y); c.lineTo(b.x - b.vx * 0.11, b.y - b.vy * 0.11); c.stroke() }
    this.estampa(this.cosa(k), b.x, b.y, k === 'libro' ? b.t * 7 : b.a, z, z)
  }
  letra(s, x, y, k, col, a = 1, borde = 4) { const c = this.c; c.globalAlpha = max(0, a); c.font = `400 ${k}px Lilita, system-ui`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = borde; c.strokeStyle = INK; c.strokeText(s, x, y); c.fillStyle = col; c.fillText(s, x, y); c.globalAlpha = 1 }
  encima(dt) {
    const c = this.c, vive = (l) => l.filter((q) => (q.t += dt) < (q.d || 0.16))
    this.ondas = vive(this.ondas); for (const o of this.ondas) { const u = o.t / o.d, r = o.r * (1 - (1 - u) ** 3); el(c, o.x, o.y, r); if (o.lleno) { c.globalAlpha = 1 - u; c.fillStyle = o.lleno; c.fill() } c.globalAlpha = 1 - u; c.strokeStyle = o.col; c.lineWidth = max(0.5, o.w * (1 - u)); c.stroke(); c.globalAlpha = 1 }
    this.rayos = vive(this.rayos); for (const r of this.rayos) { c.beginPath(); r.l.forEach(([x, y], i) => { if (!i) return c.moveTo(x, y); const [a, b] = r.l[i - 1], n = r.celo ? 1 : max(2, round(hypot(x - a, y - b) / 22)); for (let j = 1; j <= n; j++) { const u = j / n, z = j < n ? (Math.random() - 0.5) * 16 : 0; c.lineTo(a + (x - a) * u + z, b + (y - b) * u - z) } }); c.strokeStyle = r.celo ? 'rgba(250,226,150,.95)' : '#7a4bff'; c.lineWidth = r.celo ? 10 : 7; c.stroke(); c.strokeStyle = r.celo ? '#fff6d0' : '#fff6a8'; c.lineWidth = 3; c.stroke() }
    this.manchas = vive(this.manchas); for (const m of this.manchas) { const u = m.t / m.d, z = m.k * (u < 0.15 ? 2.2 - u * 8 : 1); c.save(); c.translate(m.x, m.y); c.rotate(-0.24); c.scale(z, z); c.globalAlpha = min(1, (1 - u) * 2); c.beginPath(); c.roundRect(-44, -14, 88, 28, 5); c.fillStyle = 'rgba(255,255,255,.86)'; c.fill(); c.strokeStyle = '#d3182f'; c.lineWidth = 4; c.stroke(); c.fillStyle = '#d3182f'; c.font = '400 17px Lilita, system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(m.k > 1 ? 'AVISADA' : 'EXPULSADA', 0, 1); c.restore() } c.globalAlpha = 1
    this.part = vive(this.part); for (const q of this.part) { q.vy += 420 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.a += q.g * dt; c.globalAlpha = min(1, (1 - q.t / q.d) * 2.5); const s = sin(q.a), k = cos(q.a), S = this.S; c.setTransform(S * k, S * s, -S * s, S * k, (q.x + this.ox) * S, (q.y + this.oy) * S); c.fillStyle = q.col; if (q.dulce) { c.beginPath(); c.arc(0, 0, q.w * 0.7, 0, TAU); c.fill(); c.strokeStyle = 'rgba(40,10,30,.6)'; c.lineWidth = 1.2; c.stroke() } else c.fillRect(-q.w / 2, -q.w * 0.28, q.w, q.w * 0.56 * (0.4 + abs(sin(q.t * 14 + q.w)))) } c.globalAlpha = 1; c.setTransform(this.S, 0, 0, this.S, this.ox * this.S, this.oy * this.S)
    this.textos = vive(this.textos); for (const t of this.textos) { const u = t.t / t.d; this.letra(t.s, min(max(t.x, 70), ANCHO - 70), t.y - u * 34, t.k * (u < 0.12 ? 0.6 + u * 3.3 : 1), t.col, (1 - u) * 2.2) }
    this.dicen = vive(this.dicen); for (const q of this.dicen) this.bocadillo(q)
    if (this.avion) { const a = this.avion; a.t += dt; if (a.t > 1.3) this.avion = null; else { const v = camino(this.mapa), x = -160 + (a.t / 1.3) * 1040; c.save(); c.translate(x, 300 + sin(a.t * 3) * 20); c.scale(2.4, 2.4); cad(c); tr(c, 'M-4 2L-16 -26H-8L10 -3M-4 2L-16 28H-8L10 5', '#4f6b34', INK, 2); tr(c, 'M34 1Q26 -8 8 -7H-26L-36 -18H-40L-35 1L-40 20H-36L-26 9H8Q26 10 34 1z', '#6f8c4c', INK, 2.2); tr(c, 'M20 -4Q26 -4 29 1Q26 5 20 5z', '#bfe8ff', INK, 1.400); c.restore(); if (Math.random() < 0.5) { const q = v[(Math.random() * v.length) | 0], o = punto(q, q.largo * Math.random()); this.onda(o.x, o.y, 54, '#ffb02e', 0.3, 8, 'rgba(255,214,90,.5)'); this.confeti(o.x, o.y, ['#ffb02e', '#ff6a2b', '#5a4a44'], 7, 180); son.bum() } } }
  }
  bocadillo(q) {
    const c = this.c, u = q.t / q.d, a = min(1, q.t * 9, (1 - u) * 7), x0 = q.c.x, y0 = q.c.y - 102; c.font = '700 19px system-ui'; const w = c.measureText(q.s).width + 24, x = min(max(x0, w / 2 + 8), ANCHO - w / 2 - 8)
    c.globalAlpha = max(0, a); c.beginPath(); c.roundRect(x - w / 2, y0 - 17, w, 34, 13); c.fillStyle = '#fff'; c.strokeStyle = INK; c.lineWidth = 2.4; c.fill(); c.stroke(); tr(c, `M${x0 - 7} ${y0 + 16}L${x0} ${y0 + 27}L${x0 + 7} ${y0 + 16}`, '#fff', INK, 2.400); c.fillStyle = '#fff'; c.fillRect(x0 - 6, y0 + 12, 12, 4.400); c.fillStyle = INK; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(q.s, x, y0 + 1); c.globalAlpha = 1
  }
  carteles(dt, p) {
    const c = this.c
    if (this.rebobina > 0) { this.rebobina -= dt; c.globalAlpha = min(1, this.rebobina * 2); this.letra('⏪', ANCHO / 2, ALTO / 2 - 110, 90, '#fff', min(1, this.rebobina * 2), 0) }
    if (this.cartel) { const q = this.cartel; q.t += dt; if (q.t > q.d) this.cartel = null; else { const e = min(1, q.t * 7), s = min(1, (q.d - q.t) * 5), x = (1 - e) * -ANCHO, y = 400; c.save(); c.globalAlpha = s; c.translate(x, 0); c.fillStyle = EQUIPO[q.k].color; tr(c, `M-400 ${y - 52}L1120 ${y - 70}V${y + 52}L-400 ${y + 70}z`, EQUIPO[q.k].color, '#fff', 6); this.figura(q.k, 'gana', 130, y + 62, 1, 2.05); c.restore(); let k = 46; c.font = `400 ${k}px Lilita, system-ui`; const w = c.measureText(q.s).width; if (w > 430) k *= 430 / w; this.letra(q.s, x + 450, y, k, '#fff', s, 8) } }
    if (this.foto) { const f = this.foto; f.t += dt; const d = 2.6; if (f.t > d) this.foto = null; else { const s = min(1, (d - f.t) * 3), y = 470; c.save(); c.globalAlpha = s; tr(c, `M-400 ${y - 120}L1120 ${y - 150}V${y + 110}L-400 ${y + 140}z`, '#d3283f', '#ffe27a', 9); QUIEN.forEach((k, i) => { const e = min(1, max(0, f.t * 3.2 - i * 0.09)); this.figura(k, 'gana', 62 + (i % 7) * 99, y + (i < 7 ? 6 : 96) + (1 - e) * 500, 1, 1.12) }); c.restore(); this.letra('¡TEAM PIÑITA!', ANCHO / 2, y - 128, 74 * min(1, f.t * 5), '#ffe27a', s, 12); if (Math.random() < 0.6) this.confeti(Math.random() * ANCHO, 200 + Math.random() * 600, CONFETI, 12, 260, 1.6) } }
  }
}
const p5 = (n) => (n > 260 ? 4 : n > 140 ? 7 : 11)
export const TODAS = TODOS.oleadas
