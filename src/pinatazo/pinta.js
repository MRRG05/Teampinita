// El pintor de Piñatazo. Cada fotograma copia el fondo ya hecho y encima pone el ambiente, las zonas, los puestos, las piñatas y lo que se lanza.
// Los efectos (efectos.js) salen de lo que cuenta el motor en `ev`.
import { faceKey } from '../caras'
import { todosLooks } from '../looks'
import { mini } from '../zonas/figuras'
import { COSA, DE_GALA, INK, MARCO, arbol, cad, caraNieve, caraRoscon, el, ll, pinata, retrato, tr } from './arte'
import { ALTO, ANCHO, CAMINO, CUERPO, aire, camino, punto } from './camino'
import { ACTIVAS, CERCA, COSAS, EQUIPO, EXCUSA, MAPAS, PINATAS, QUIEN, ROLLO } from './datos'
import { CONFETI, ESTRELLA, Efectos, quieto } from './efectos'
import { ambiente, pintaFondo } from './fondo'
import { ALZA, FORMAS, PEGADO, pintaZona, zona } from './formas'
import { JEFE, fichaDe } from './motor'
import { PUESTO } from './puestos'
import { son } from './son'

const { PI, sin, cos, min, max, ceil, round, hypot, abs, random } = Math, TAU = PI * 2, FIG = 0.66 // tamaño de los muñecos
// Cómo se pone cada uno al atacar, y cómo espera
const ATACA = { cristina: 'gana', antonio: 'usa', andrea: 'usa', paula: 'reta', mario: 'usa', alvarito: 'gana', claudia: 'gana', pablo: 'reta' }, ESPERA = { antonio: 'usa', claudia: 'usa', pablo: 'reta' }
const SIN_MANO = ['voz', 'agua', 'acido'] // lo que no se lleva en la mano
const RUEDA = { roscon: 63, nieve: 58 }, AL_DERECHO = ['turron', 'malo', 'bombo', 'zepelin', 'turronazo'] // las que ruedan, con su radio, y las que llevan algo escrito, que no se puede ver en espejo
// Dónde queda el mando de girar: en el primer brazo de la zona, y más lejos si mira hacia arriba, para no taparle la cara
export const pomo = (q) => { const g = q.z[0]?.g ?? q.dir, l = 78 + 40 * max(0, -sin(g)); return { g, l, x: q.x + cos(g) * l, y: q.y - ALZA + sin(g) * l } }
const AGUA = { agua: ['rgba(70,180,255,.35)', '#4fc0ff', '#dff5ff'], acido: ['rgba(150,220,40,.35)', '#a6e02a', '#f4ffc8'] }

const rayos = (c, l, a, col) => { c.fillStyle = col; for (let i = 0; i < 8; i++) { c.rotate(TAU / 8); c.beginPath(); c.moveTo(0, 0); c.lineTo(-a, -l); c.lineTo(a, -l); c.closePath(); c.fill() } }

export class Pintor extends Efectos {
  constructor(l) { super(l); this.figs = {}; this.cartel = this.sale = null; this.techo = -999; this.caen = []; this.lenta = 0; this.capa = document.createElement('canvas'); this.piso = document.createElement('canvas'); this.zonas = new Map(); this.vPieza = {} }
  // ancho y alto en píxeles de CSS. caja: el trozo de pantalla libre de paneles, donde tiene que caber el tablero
  mide(w, h, dpr, mapa, caja = { x: 0, y: 0, w, h }) {
    const clave = [w, h, dpr, mapa, caja.x, caja.y, caja.w, caja.h].join(); if (clave === this.clave) return
    this.clave = clave; this.agua = null; this.caja = caja; this.vetoK = this.nocheK = null; this.dpr = dpr
    this.W = min(round(w * dpr), ceil((caja.x + caja.w + 4) * dpr)); this.H = min(round(h * dpr), ceil((caja.y + caja.h + 4) * dpr)); this.l.width = this.W; this.l.height = this.H; this.l.style.width = `${this.W / dpr}px`; this.l.style.height = `${this.H / dpr}px` // lo que tapa el panel no se dibuja
    const k = min(caja.w / ANCHO, caja.h / ALTO), S = k * dpr
    this.ox = (caja.x + (caja.w - ANCHO * k) / 2) / k; this.oy = (caja.y + (caja.h - ALTO * k) / 2) / k
    if (abs(S - (this.S || 0)) > 0.001) { this.S = S; this.sellos.clear(); this.figuras() }
    this.mapa = mapa; this.estrena(pintaFondo(mapa, this.W, this.H, S, this.ox, this.oy, true)); this.capa.width = this.W; this.capa.height = this.H; this.capaK = null; this.piso.width = this.W; this.piso.height = this.H; this.cp = this.piso.getContext('2d', { alpha: false }); this.pisoK = null
    this.senda = camino(mapa).map((v) => { const p = new Path2D(); v.xs.forEach((x, i) => i % 2 || p[i ? 'lineTo' : 'moveTo'](x, v.ys[i])); return p })
    this.vuelo = aire(mapa).map((v) => { const p = new Path2D(); v.xs.forEach((x, i) => i % 4 || p[i ? 'lineTo' : 'moveTo'](x, v.ys[i])); return p })
  }
  async figuras() {
    const S = this.S, q = S * FIG * 1.06, nombres = Object.keys(todosLooks())
    for (const k of QUIEN) { const m = await mini({ name: nombres.find((n) => faceKey(n) === k) || EQUIPO[k].name }, q, ['quieto', 'lanza', 'gana', 'usa', 'golpe', 'reta']); if (S !== this.S) return; this.figs[k] = m }
  }
  aMapa(x, y) { return [x * this.dpr / this.S - this.ox, y * this.dpr / this.S - this.oy] }
  aPantalla(x, y) { return [(x + this.ox) * this.S / this.dpr, (y + this.oy) * this.S / this.dpr] }
  cosa(k, f = 0) { const [m, g] = COSA[k]; return this.sello(`c${k}${f}`, m, (c) => g(c, f)) }

  eventos(p) {
    for (const e of p.ev) {
      const x = e.x, y = e.y, r = random()
      switch (e.k) {
        case 'toca': { const K = e.e.K; this.confeti(e.e.x + (r - 0.5) * K.r, e.e.y + (random() - 0.5) * K.r, K.papel, K.grande ? 2 : 1, 110, 1, e.e.y + K.r); son.toca(); break }
        case 'clonc': this.pum(x, y, 20, '#fff', '#c9d3df', 0.14); son.clonc(); break
        case 'tiro': if (e.b === 'libro') this.humo(e.c.x + cos(e.c.dir) * 20, e.c.y - 8, 3, 9, '#efe2cf', 50, 0.4); else if (e.b === 'bomba') this.humo(e.c.x + 30 * e.c.gira, e.c.y - 50, 4, 9, '#d8d8d0', 40, 0.5); son.tiro(e.b); break
        case 'bum': this.pum(x, y, e.r * 1.25, '#fff3b0', '#ff9a2b', 0.22); this.onda(x, y, e.r, '#ffb02e', 0.32, 8); this.humo(x, y, e.r > 100 ? 12 : 6, e.r * 0.4, '#6b5a52', e.r * 1.1, 0.65); this.confeti(x, y, ['#ffb02e', '#ff6a2b', '#5a4a44', '#ffe27a'], 7, 190, 1.1); this.huella(x, y, (c) => { c.globalAlpha = 0.28; const g = c.createRadialGradient(0, 0, 2, 0, 0, e.r * 0.6); g.addColorStop(0, '#2a1a14'); g.addColorStop(1, 'rgba(42,26,20,0)'); c.scale(1, 0.7); c.fillStyle = g; c.fillRect(-e.r, -e.r, e.r * 2, e.r * 2) }); if (e.r > 100 && !quieto) this.tiembla = max(this.tiembla, 5); son.bum(); break
        case 'charco': this.pum(x, y, e.r * 0.7, '#ffd9e2', '#e64a6b', 0.16); this.confeti(x, y, ['#e64a6b', '#ffb3c7', '#eafcff'], 6, 120); son.charco(); break
        case 'gas': for (const q of e.l) { this.humo(q.x, q.y, 2, 15, '#bff5ec', 22, 0.8); this.rayos.push({ l: [[q.x + 5, q.y - 46], [q.x, q.y - q.K.r * 0.5]], t: 0.06, celo: 0, fino: 1 }) } son.tiro('jeringa'); break
        case 'pulso': if (e.b === 'voz') { this.ondas.push({ x: e.c.x, y: e.c.y - ALZA, r: e.r, cono: e.c.z.map((z) => z.g), ap: e.c.s.abre, col: '#ffe25a', d: 0.55, t: 0 }); son.tiro('voz') } else if (e.b === 'risa') { this.ondas.push({ x: e.c.x, y: e.c.y - ALZA + 6, r: e.r / 1.14, cora: 1, col: '#ff5f97', d: 0.5, t: 0 }); son.pulso('risa') } else { this.onda(e.c.x, e.c.y - ALZA, e.r, '#ff7fae', 0.4, 12, 'rgba(255,160,195,.22)'); this.onda(e.c.x, e.c.y - ALZA, e.r * 0.72, '#fff', 0.4, 5); if (r < 0.3) this.texto(e.c.x, e.c.y - 100, '¡Empuja!', '#ffd0e2', 20, 0.9); son.pulso(e.b) } break
        case 'rayo': this.rayos.push({ l: e.l, t: 0 }); for (const [a, b] of e.l.slice(1, 7)) this.pum(a, b, 15, '#fff', '#b79bff', 0.12); son.rayo(); break
        case 'sello': this.manchas.push({ x, y, t: 0, d: 0.55, k: e.grande ? 1.3 : 1 }); son.sello(); break
        case 'echa': this.echado(this.deCuerpo(e.e, 0, 0), x, y, e.e.mira || 1, e.e.K.r / PINATAS[e.e.k].r); this.humo(x, y + 10, 5, 12, '#f4ead8', 70, 0.45); break
        case 'duda': this.texto(e.c.x, e.c.y - 100, '¿Y eso cómo te hace sentir?', '#fff', 17, 1.5); for (const q of e.l.slice(0, 8)) this.texto(q.x, q.y - 26, '¿?', '#ffe27a', 20, 1); break
        case 'celo': this.onda(e.e.x, e.e.y, 120, 'rgba(255,226,122,.75)', 0.4, 4); break
        case 'despega': this.confeti(x, y, ['#f6d98a', '#fff3c9'], 4, 90); break
        case 'petardo': this.pum(x, y, 32, '#fff3b0', '#ff7a2b'); this.humo(x, y, 2, 11, '#8a7a70', 40, 0.4); son.bum(); break
        case 'gasta': this.confeti(x, y, ['#fff', '#ffe27a'], 8, 120); break
        case 'maldad': for (const c of e.l) { this.rayos.push({ l: [[e.e.x, e.e.y], [c.x, c.y - 40]], t: 0, celo: 1 }); this.texto(c.x, c.y - 100, '¡Pegado!', '#ffe27a', 20, 1.2) } son.grande(); break
        case 'escapa': this.texto(x, y - 40, `−${e.n}`, '#ff6a7a', 34, 1.3); this.onda(x, y, 70, '#ff4f6a', 0.4, 6); this.sustoArbol = 0.5; son.escapa(); break
        case 'pon': if (EQUIPO[e.c.k]) { this.dice(e.c, EQUIPO[e.c.k].dice, 2.6); e.c.cae = this.t } this.humo(e.c.x, e.c.y + 6, 9, 14, '#fff6e4', 90, 0.5); this.confeti(e.c.x, e.c.y, ['#fff', '#ffe9c0'], 6, 130); son.pon(); break
        case 'mejora': this.texto(e.c.x, e.c.y - 104, e.m.n, '#ffe27a', e.tope ? 26 : 20, 1.6); this.onda(e.c.x, e.c.y - 20, e.tope ? 110 : 60, '#ffd23f', e.tope ? 0.7 : 0.4, 6); this.confeti(e.c.x, e.c.y - 40, CONFETI, e.tope ? 46 : 14, e.tope ? 260 : 160, e.tope ? 1.3 : 1, e.c.y + 12); son.mejora(e.tope); e.c.fiesta = this.t + (e.tope ? 1.6 : 0.6); e.c.cae = this.t; break
        case 'cafe': this.texto(e.c.x, e.c.y - 104, '☕', '#fff', 30, 1.1); this.onda(e.c.x, e.c.y - 20, 50, '#c98a4b', 0.4, 5); son.mejora(false); break
        case 'vende': this.humo(e.c.x, e.c.y - 20, 8, 18, '#fff', 70, 0.5); this.confeti(e.c.x, e.c.y - 20, ['#ffd23f', '#fff3b0'], 16, 150); son.moneda(); break
        case 'paga': this.texto(e.c.x, e.c.y - 100, `+${e.n}`, '#ffe27a', 24, 1.4); this.confeti(e.c.x, e.c.y - 40, ['#ffd23f', '#fff3b0', '#ff8fb5'], 14, 170, 1, e.c.y + 12); son.moneda(); break
        case 'activa': son.activa(); this.grande(e, p); break
        case 'todos': son.activa(); son.grande(); this.tiembla = quieto ? 0 : 10; this.foto = { t: 0 }; break
        case 'rompe': this.revienta(e); break
        case 'tizna': this.humo(x, y, 9, 13, '#3a3344', 80, 0.7); this.humo(e.c.x, e.c.y - 40, 8, 12, '#4a4157', 50, 0.9); this.texto(e.c.x, e.c.y - 104, 'Cof, cof', '#fff', 22, 1.5); son.charco(); break
        case 'cava': this.humo(x, y + 12, 5, 9, '#a98270', 46, 0.45); this.confeti(x, y + 10, ['#8a6450', '#5f4232', '#b98f78'], 5, 90); break
        case 'escupe': this.rayos.push({ l: [[e.e.x + 70 * (e.e.mira || 1), e.e.y - 46], [e.c.x, e.c.y - 40]], t: 0, celo: 1 }); this.confeti(e.c.x, e.c.y - 40, ['#b6e36a', '#e6ffc0'], 12, 120); this.texto(e.c.x, e.c.y - 104, '¡Puaj!', '#c9f58a', 24, 1.4); son.charco(); break
        case 'premio': this.confeti(x, y, ['#ffd23f', '#fff3b0', '#ff9ec4', '#ffffff'], 46, 260, 1.4, y + 20); this.texto(x, y - 40, `+${e.n} caramelos`, '#ffe27a', 34, 2); this.onda(x, y, 110, '#ffd23f', 0.6, 8); son.moneda(); son.mejora(true); break
        case 'huye': this.texto(x, y - 40, 'Se ha escapado', '#ffc2da', 24, 1.6); break
        case 'muda': this.humo(e.c.x, e.c.y + 6, 9, 14, '#fff6e4', 90, 0.5); this.onda(e.c.x, e.c.y - 10, 70, '#8fe3ff', 0.5, 6); this.dice(e.c, 'Aquí mejor.', 1.8); e.c.cae = this.t; son.pon(); break
        // los jefes
        case 'ola': if (e.jefes?.length) { this.sale = { l: e.jefes, t: 0, d: e.jefes.length > 1 ? 3.4 : 3 }; son.jefe() } break
        case 'reparte': this.pum(e.e.x + 30 * (e.e.mira || 1), e.e.y - 10, 34, '#fff', '#ffe27a', 0.16); this.confeti(e.e.x, e.e.y - 20, CONFETI, 8, 190, 1, e.e.y + 40); son.reparte(); break
        case 'enfada': this.onda(e.e.x, e.e.y, 130, '#ff4f4a', 0.5, 12); this.confeti(e.e.x, e.e.y, ['#a8561f', '#ffb347', '#d3283f', '#2f9a55'], 34, 260, 1.5, e.e.y + 44); this.texto(e.e.x, e.e.y - 90, '¿¡Al horno yo!?', '#ffd23f', 30, 1.8); if (!quieto) this.tiembla = max(this.tiembla, 6); son.pavo(); break
        case 'rollo': this.dicen = this.dicen.filter((q) => !q.c.sigue); this.dice({ x: e.e.x, y: e.e.y - 2, sigue: e.e }, ROLLO[e.n % ROLLO.length], 3); son.rollo(); break
        case 'escarba': this.texto(e.e.x, e.e.y - 120, '¡Que embiste!', '#ffe27a', 28, 1.2); son.escarba(); break
        case 'embiste': this.onda(e.e.x, e.e.y + 30, 90, '#fff6df', 0.4, 9); this.humo(e.e.x - 40 * cos(e.e.a), e.e.y + 40, 9, 18, '#efe0c4', 90, 0.6); if (!quieto) this.tiembla = max(this.tiembla, 5); son.embiste(); break
        case 'olvida': this.texto(e.e.x, e.e.y - 110, '¿Por dónde iba?', '#bff5ec', 26, 1.6); break
        case 'esfuma': this.humo(e.e.x, e.e.y, 18, 34, '#6a4a86', 130, 1.1); this.humo(e.e.x, e.e.y + 20, 12, 26, '#a58bc0', 90, 0.9); this.texto(e.e.x, e.e.y - 90, '¡Puf!', '#fff', 40, 1.1); son.puf(); break
        case 'reaparece': this.humo(e.e.x, e.e.y, 16, 32, '#6a4a86', 120, 0.9); this.pum(e.e.x, e.e.y, 90, '#fff', '#c9a7f0', 0.22); this.texto(e.e.x, e.e.y - 100, '¡Sorpresa!', '#ffe27a', 30, 1.3); son.puf(); break
        case 'paquete': { const k = this.sello('caja', 24, (g) => { g.beginPath(); g.roundRect(-16, -14, 32, 28, 4); ll(g, '#a45cf0', INK, 2.6); g.fillStyle = '#ffe27a'; g.fillRect(-4, -13, 8, 26); g.fillRect(-15, -4, 30, 7); tr(g, 'M0 -14Q-12 -24 -4 -25Q2 -22 0 -14Q-2 -22 4 -25Q12 -24 0 -14z', '#ffe27a', INK, 1.8) }); this.caen.push({ s: k, x0: x, y0: y + 74, x1: e.a.x, y1: e.a.y, t: 0, d: 0.75 }); son.paquete(); break }
        case 'trozo': this.confeti(e.e.x, e.e.y, ['#c98a4b', '#f3dcb4', '#fff6e2', '#8a5526'], 20, 220, 1.5, e.e.y + 50); this.pum(e.e.x, e.e.y, 60, '#fff', '#f3dcb4', 0.18); if (!quieto) this.tiembla = max(this.tiembla, 4); son.trozo(); break
        case 'rapta': this.rayos.push({ l: [[e.e.x, e.e.y - 20], [e.c.x, e.c.y - 40]], t: -0.25, d: 0.16, celo: 1 }); this.humo(e.c.x, e.c.y - 20, 10, 20, '#d8ac70', 80, 0.6); this.texto(e.c.x, e.c.y - 104, '¡Al saco!', '#ffe27a', 30, 1.6); son.grande(); break
        case 'libre': this.onda(e.c.x, e.c.y - 20, 70, '#8dff9a', 0.5, 7); this.dice(e.c, ['¡Ya era hora!', 'Ahí dentro huele a turrón.', '¡Libre!', 'De esta te acuerdas.'][e.c.id % 4], 2); e.c.cae = this.t; son.pon(); break
        case 'cae': { const q = e.e.K; this.confeti(x, y, CONFETI, 90, 380, 1.7, y + q.r); this.confeti(x, y, q.papel, 40, 260, 2, y + q.r); this.onda(x, y, q.r * 3.4, '#ffe27a', 0.7, 16); this.onda(x, y, q.r * 2.2, '#fff', 0.5, 9); this.texto(x, y - 46, `+${e.n} caramelos`, '#ffe27a', 36, 2.4); if (e.cura) this.texto(x, y - 4, `+${e.cura} regalos`, '#8dff9a', 30, 2.4); this.lenta = quieto ? 0 : 0.75; this.sale = null; if (e.q) this.cartel = { s: q.adios, k: e.q, t: -0.35, d: 2 }; son.caeJefe(); break }
        default: break
      }
    }
  }
  grande(e, p) {
    const c = e.c; this.cartel = { s: { ohlala: 'Oh là là!', general: 'Anestesia general', aereo: '¡Apoyo aéreo!', cinturones: 'Abróchense los cinturones', alumbrado: '¡El alumbrado!' }[e.q] || ACTIVAS[e.q].n, k: c.k, t: 0, d: 1.5 }
    if (e.q === 'ctrlz') this.rebobina = 0.8
    if (e.q === 'general') this.onda(c.x, c.y, 900, 'rgba(120,225,214,.8)', 1, 20, 'rgba(120,225,214,.2)')
    if (e.q === 'aereo') { this.avion = { t: 0 }; this.tiembla = quieto ? 0 : 7 }
    if (e.q === 'cinturones') this.tiembla = quieto ? 0 : 9
    if (e.q === 'ohlala') for (const q of p.equipo) this.onda(q.x, q.y - 10, 60, '#ffe27a', 0.6, 5)
    if (e.q === 'alumbrado') for (const q of p.pinatas.slice(0, 40)) this.rayos.push({ l: [[q.x + (random() - 0.5) * 60, q.y - 260], [q.x, q.y]], t: 0 })
  }
  revienta(e) { // e: aviso 'rompe'
    const k = e.e.k, K = e.e.K, g = K.grande, n = this.part.length; this.confeti(e.x, e.y, K.papel, g ? 46 : n > 260 ? 3 : n > 140 ? 6 : 10, g ? 300 : 165, g ? 1.7 : 1, e.y + K.r * 0.8); this.pum(e.x, e.y, K.r * (g ? 1.9 : 1.3), '#fff', K.papel[1], g ? 0.26 : 0.13)
    if (g) { this.tiembla = quieto ? 0 : max(this.tiembla, k === 'trineo' ? 4 : 9); this.confeti(e.x, e.y, CONFETI, 30, 220, 1.5, e.y + K.r); this.humo(e.x, e.y, 8, K.r * 0.5, '#fff3da', 110, 0.6) } son.rompe(k)
  }

  // ---------- un fotograma ----------
  // ui: { elegido, sombra: { k, x, y, dir, vale }, guia }
  dibuja(p, ui, dt) {
    const c = this.c, S = this.S; if (!this.fondo) return
    this.t += dt; this.lenta = max(0, this.lenta - dt); this.eventos(p); p.ev.length = 0; this.barre(dt)
    this.tiembla = max(0, this.tiembla - dt * 14); const tx = this.tiembla ? sin(this.t * 71) * this.tiembla * S * 0.5 : 0, ty = this.tiembla ? cos(this.t * 83) * this.tiembla * S * 0.5 : 0
    this.asienta(p); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(this.piso, round(tx), round(ty)); c.setTransform(S, 0, 0, S, this.ox * S + tx, this.oy * S + ty); cad(c)
    const sel = ui.elegido, M = MAPAS[p.mapa]; this.presos = null; for (const q of p.equipo) if (q.preso) (this.presos ||= {})[q.k] = q.preso
    ambiente(this, p.mapa, 'bajo'); this.ruta(p)
    for (const q of p.cosas) this.cosaCamino(q)
    for (const q of p.charcos) this.charco(q)
    if (sel) this.verZona(sel.z, true, `${sel.id}${sel.dir}${sel.a}${sel.b}`, sel)
    if (sel && sel.z[0]?.t === 'todo') this.radar(sel.x, sel.y, this.dicen.some((q) => q.c === sel))
    if (ui.sombra || ui.veto) this.veto(p, ui.sombra || ui.veto)
    const s = ui.sombra, E = s && EQUIPO[s.k] && (s.de?.s || EQUIPO[s.k].s); if (E) { s.z = zona(p.mapa, E, s.x, s.y, s.dir); this.verZona(s.z, s.vale, `s${s.k}${s.x | 0},${s.y | 0},${s.dir}`) }
    this.brillos(p, sel)
    // de arriba abajo, para que lo de delante tape a lo de detrás
    const todo = []
    for (const e of p.pinatas) todo.push([e.y + (e.K.grande ? 12 : e.K.vuela ? 60 : 0), e, 0]); for (const q of p.equipo) todo.push([q.y + 6, q, 1]); for (const a of p.aliados) todo.push([a.y, a, 2]); todo.push([M.arbol[1] + 20, null, 3]); ambiente(this, p.mapa, 'medio', todo)
    todo.sort((a, b) => a[0] - b[0]); for (const [, q, n] of todo) n === 0 ? this.pinata(q) : n === 1 ? this.companero(q, p, q === sel, ui.sombra?.de === q || ui.muda === q) : n === 2 ? this.aliado(q) : n === 3 ? this.arbol(p, M, dt) : q()
    if (p.suceso) this.suceso(p, dt)
    for (const q of p.equipo) if (q.moja > 0.05) this.chorro(q, p)
    for (const b of p.balas) this.bala(b)
    if (this.caen.length) this.paquetes(dt)
    if (s) this.fantasma(s, E)
    this.encima(dt); if (this.avion) this.pasaAvion(dt)
    ambiente(this, p.mapa, 'alto'); if (sel && FORMAS[sel.s.forma].gira) this.mando(sel, ui.girando)
    this.vidas(p, dt); this.carteles(dt, p)
  }

  // ---------- lo que pasa en la oleada ----------
  suceso(p, dt) {
    const c = this.c, k = p.suceso, S = this.S, e = min(1, p.tOla * 1.4), W = this.W, H = this.H, entero = (f) => { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); f(); c.restore() }
    if (k === 'apagon') { // todo a oscuras menos alrededor de los del grupo y del árbol. A un cuarto de tamaño, que no se nota
      const q = 4, clave = [this.clave, ...p.equipo.map((o) => `${o.x | 0}:${o.y | 0}`)].join()
      if (clave !== this.nocheK) { this.nocheK = clave; const l = (this.noche ||= document.createElement('canvas')), g = l.getContext('2d'); l.width = ceil(W / q); l.height = ceil(H / q); g.fillStyle = 'rgba(12,8,44,.66)'; g.fillRect(0, 0, l.width, l.height); g.globalCompositeOperation = 'destination-out'; g.setTransform(S / q, 0, 0, S / q, (this.ox * S) / q, (this.oy * S) / q); for (const [x, y, r] of [...p.equipo.map((o) => [o.x, o.y - 24, 118]), [...MAPAS[p.mapa].arbol, 130]]) { const h = g.createRadialGradient(x, y, r * 0.3, x, y, r); h.addColorStop(0, 'rgba(0,0,0,1)'); h.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = h; el(g, x, y, r); g.fill() } }
      entero(() => { c.globalAlpha = e; c.drawImage(this.noche, 0, 0, W, H) })
    } else if (k === 'frio') {
      entero(() => { c.globalAlpha = e; c.fillStyle = 'rgba(150,205,255,.2)'; c.fillRect(0, 0, W, H) }); c.fillStyle = 'rgba(255,255,255,.9)'; for (let i = 0; i < (quieto ? 14 : 46); i++) { const v = 90 + (i % 7) * 26, x = ((i * 197 + this.t * v * 0.7) % 900) - 90, y = ((i * 331 + this.t * v) % 1140) - 70; c.globalAlpha = e * 0.85; el(c, x, y, 2.4 + (i % 4)); c.fill() } c.globalAlpha = 1
    } else if (k === 'estampida') { if (!quieto && this.humos.length < 60) for (const o of p.pinatas) if (!o.K.vuela && !o.bajo && random() < dt * 1.3) this.humo(o.x - cos(o.a) * 20, o.y + 14, 1, 10, '#efe0c4', 16, 0.55) }
    else if (k === 'lluvia') for (let i = 0; i < (quieto ? 8 : 22); i++) { const v = 120 + (i % 5) * 34, x = (i * 263) % 720, y = ((i * 419 + this.t * v) % 1160) - 80; c.globalAlpha = e * 0.9; this.estampa(this.sello(`dulce${i % 3}`, 14, (g) => { const q = ['#ff4f97', '#3f9bff', '#3fbf6a'][i % 3]; tr(g, 'M-6 -2L-12 -6V6L-6 2zM6 -2L12 -6V6L6 2z', '#ffe27a', INK, 1.4); el(g, 0, 0, 6.5); ll(g, q, INK, 1.6); el(g, -2, -2, 2); ll(g, 'rgba(255,255,255,.8)') }), x + sin(this.t * 2 + i) * 14, y, this.t * (1 + (i % 3)) + i); c.globalAlpha = 1 }
  }

  // ---------- zonas ----------
  // La zona y el trozo de camino que pilla, en su propia capa: se rehace solo cuando cambia
  verZona(z, vale, clave, q) {
    if (!z?.length) return
    clave = (z[0].t === 'todo' ? 'todo' : clave) + vale; const c = this.c, k = this.capa.getContext('2d'), S = this.S
    if (clave !== this.capaK) {
      this.capaK = clave; k.setTransform(1, 0, 0, 1, 0, 0); k.clearRect(0, 0, this.W, this.H); k.setTransform(S, 0, 0, S, this.ox * S, this.oy * S)
      const tramo = z.every((q) => q.t === 'tramo'), todo = z[0].t === 'todo'
      if (todo) { // todo el camino marcado, un velo por encima y un marco alrededor
        const col = vale ? '#ffe27a' : '#ff4a5e', q = this.caja, d = this.dpr; k.lineCap = 'butt'; k.lineJoin = 'round'; k.strokeStyle = vale ? '#fff' : col; k.lineWidth = CAMINO * 2 + 9; for (const v of this.senda) k.stroke(v)
        k.globalCompositeOperation = 'destination-out'; k.lineWidth = CAMINO * 2; for (const v of this.senda) k.stroke(v); k.globalCompositeOperation = 'source-over'; k.globalAlpha = 0.45; k.strokeStyle = vale ? '#ffcd28' : col; for (const v of this.senda) k.stroke(v)
        k.globalAlpha = 0.9; k.setLineDash([14, 12]); k.lineWidth = 5; k.strokeStyle = vale ? '#fff' : col; for (const v of this.vuelo) k.stroke(v); k.setLineDash([])
        k.globalCompositeOperation = 'destination-over'; k.globalAlpha = vale ? 0.1 : 0.16; k.setTransform(1, 0, 0, 1, 0, 0); k.fillStyle = col; k.fillRect(0, 0, this.W, this.H); k.globalCompositeOperation = 'source-over'; k.globalAlpha = 1
        k.lineWidth = 7 * d; k.strokeStyle = INK; k.strokeRect((q.x + 4) * d, (q.y + 4) * d, (q.w - 8) * d, (q.h - 8) * d); k.lineWidth = 4 * d; k.strokeStyle = col; k.strokeRect((q.x + 4) * d, (q.y + 4) * d, (q.w - 8) * d, (q.h - 8) * d); k.setTransform(S, 0, 0, S, this.ox * S, this.oy * S)
      }
      const sil = todo || tramo ? null : pintaZona(k, z, vale ? '#fff' : '#ff4a5e', vale ? 0.24 : 0.34)
      if (tramo) pintaZona(k, z, vale ? '#ffe27a' : '#ff4a5e', 0.42); else if (vale && !todo) { k.save(); if (sil) k.clip(sil); k.lineCap = 'butt'; k.lineJoin = 'round'; k.strokeStyle = 'rgba(255,205,40,.4)'; k.lineWidth = CAMINO * 2; for (const q of this.senda) k.stroke(q); k.restore() }
    }
    let x = 0, y = 0, w = this.W, h = this.H
    if (q && z[0].t !== 'todo') { const R = (max(q.s.rango || 0, q.s.largo || 0) * 1.25 + 110) * S, X = (q.x + this.ox) * S, Y = (q.y + this.oy) * S; x = max(0, round(X - R)); y = max(0, round(Y - R)); w = min(w, round(X + R)) - x; h = min(h, round(Y + R)) - y }
    if (w > 0 && h > 0) { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(this.capa, x, y, w, h, x, y, w, h); c.restore() }
  }
  // Quien llega a todas partes: una onda que cruza el mapa entero
  radar(x, y, calla) { const c = this.c; for (const q of quieto ? [0.35] : [0, 0.5]) { const u = (this.t * 0.45 + q) % 1; c.globalAlpha = (1 - u) * 0.75; c.strokeStyle = '#fff'; c.lineWidth = 6; el(c, x, y - ALZA, 40 + u * 950); c.stroke() } c.globalAlpha = 1; if (!calla) this.rotulo('Llega a todo el mapa', x, y - 122, '#ffe27a', INK) }
  // Un letrero que se lee igual en un móvil que en un monitor. y: su centro
  rotulo(t, x, y, fondo, col) {
    const c = this.c, u = this.dpr / this.S, k = 15 * u; c.font = `400 ${k}px Lilita, system-ui`; c.textAlign = 'center'; c.textBaseline = 'middle'; const w = c.measureText(t).width + k * 1.4, h = k * 1.75
    x = max(w / 2 + 6, min(ANCHO - w / 2 - 6, x)); y = max(48 * u - this.oy, y); c.beginPath(); c.roundRect(x - w / 2, y - h / 2, w, h, h / 2); ll(c, fondo, INK, 1.6 * u); c.fillStyle = col; c.fillText(t, x, y + k * 0.05)
  }
  // Rayas rojas donde no se puede poner a quien se está colocando. Se rehace solo cuando cambia algo
  veto(p, s) {
    const S = this.S, clave = [s.k, s.de?.id, this.clave, ...p.equipo.map((q) => `${q.id}:${q.x | 0}:${q.y | 0}`)].join()
    if (clave !== this.vetoK) {
      this.vetoK = clave; const l = (this.vetado ||= document.createElement('canvas')), k = l.getContext('2d'), M = MAPAS[p.mapa], cosa = !EQUIPO[s.k], todo = () => { k.setTransform(1, 0, 0, 1, 0, 0); k.fillRect(0, 0, l.width, l.height); k.setTransform(S, 0, 0, S, this.ox * S, this.oy * S) }, senda = (w) => { k.lineWidth = w * 2; for (const q of this.senda) k.stroke(q) }
      l.width = this.W; l.height = this.H; k.lineJoin = k.lineCap = 'round'; k.fillStyle = k.strokeStyle = '#000'; todo()
      if (cosa) { k.globalCompositeOperation = 'destination-out'; senda(CAMINO + 14) } else {
        if (p.pegado(s.k)) { k.globalCompositeOperation = 'destination-out'; senda(PEGADO) } else k.clearRect(30, 62, ANCHO - 60, ALTO - 76)
        k.globalCompositeOperation = 'source-over'; senda(CAMINO + CUERPO - 7); for (const [x, y, r] of [...M.estorbo.map(([x, y, r]) => [x, y, r + CUERPO - 9]), [...M.arbol, 78], ...p.equipo.filter((q) => q !== s.de).map((q) => [q.x, q.y, CUERPO * 2.15])]) { el(k, x, y, r); k.fill() }
      }
      const t = document.createElement('canvas'), n = max(8, round(13 * this.dpr)); t.width = t.height = n; const q = t.getContext('2d'); q.fillStyle = 'rgba(214,20,48,.24)'; q.fillRect(0, 0, n, n); q.strokeStyle = 'rgba(255,40,66,.5)'; q.lineWidth = n * 0.3; for (const o of [-n, 0, n]) { q.beginPath(); q.moveTo(o - 2, n + 2); q.lineTo(o + n + 2, -2); q.stroke() }
      k.globalCompositeOperation = 'source-in'; k.fillStyle = k.createPattern(t, 'repeat'); todo(); k.globalCompositeOperation = 'source-over'
    }
    const c = this.c; c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(this.vetado, 0, 0); c.restore()
  }
  // El que se está colocando, por encima de todos. Si ahí no cabe, sale él entero en rojo, con una señal de prohibido y el porqué
  fantasma(s, E) {
    const c = this.c, x = s.x, y = s.y, prohibe = (h) => { const a = y - h; this.estampa(this.sello('prohibido', 26, (g) => { el(g, 0, 0, 20); ll(g, '#fff', INK, 9); ll(g, null, '#e0162f', 6); tr(g, 'M-8 -8L8 8M8 -8L-8 8', null, '#e0162f', 6.5) }), x, a, 0, 1 + sin(this.t * 9) * 0.06); this.rotulo(s.porque || 'Ahí no se puede', x, a - 24 - 15 * (this.dpr / this.S), '#e0162f', '#fff') }
    if (!E) { el(c, x, y, 40); ll(c, s.vale ? 'rgba(90,220,120,.35)' : 'rgba(255,40,60,.4)', s.vale ? '#fff' : '#ff2d46', 3.5); this.estampa(this.cosa(s.k), x, y); if (!s.vale) prohibe(58); return }
    const mira = cos(s.dir || 0) < -0.1 ? -1 : 1, n = s.de ? this.nivel(s.de) : 0
    if (!s.vale) {
      el(c, x, y + 3, 42, 24); ll(c, 'rgba(224,22,47,.75)', '#fff', 3)
      this.estampa(this.sello(`rojo${s.k}${n}${mira}${this.figs[s.k] ? 1 : 0}`, 106, (g) => { const antes = this.c; this.c = g; this.estampa(this.puesto(s.k, n, 'suelo'), 0, 0); this.estampa(this.puesto(s.k, n, 'detras'), 0, 0); this.figura(s.k, 'golpe', 0, 0, mira, 1); this.estampa(this.puesto(s.k, n, 'delante'), 0, 0); this.c = antes; g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(228,16,44,.66)'; g.fillRect(-106, -106, 212, 212) }), x + (quieto ? 0 : sin(this.t * 34) * 1.6), y)
      prohibe(112); return
    }
    el(c, x, y + 3, 42, 24); ll(c, 'rgba(70,215,105,.7)', '#fff', 3.4); this.estampa(this.puesto(s.k, n, 'suelo'), x, y); this.estampa(this.puesto(s.k, n, 'detras'), x, y); this.figura(s.k, ESPERA[s.k] || 'quieto', x, y, mira, 1); this.estampa(this.puesto(s.k, n, 'delante'), x, y)
    if (s.z[0]?.t === 'todo') this.radar(x, y); if (FORMAS[E.forma].gira) this.flecha(x, y - ALZA, s.dir, 60)
  }
  flecha(x, y, g, l) { const c = this.c; c.save(); c.translate(x, y); c.rotate(g); tr(c, `M${l} 0L${l - 13} -11L${l - 9} 0L${l - 13} 11z`, '#ffd23f', INK, 2.400); c.restore() }
  // El mando para girar: se arrastra alrededor del compañero
  mando(q, activo) {
    const c = this.c, { g, x, y } = pomo(q), r = activo ? 21 : 18
    c.strokeStyle = INK; c.lineWidth = 6; c.beginPath(); c.moveTo(q.x + cos(g) * 34, q.y - ALZA + sin(g) * 34); c.lineTo(x, y); c.stroke(); c.strokeStyle = '#ffd23f'; c.lineWidth = 3; c.stroke()
    el(c, x, y, r); ll(c, activo ? '#fff3b0' : '#ffd23f', INK, 2.800); c.save(); c.translate(x, y); c.rotate(g + PI / 2); c.scale(r / 18, r / 18); tr(c, 'M-9 2A9 9 0 0 1 9 2', null, INK, 3.200); tr(c, 'M-14 0L-8 7L-4 -1zM14 0L8 7L4 -1z', INK); c.restore()
  }

  // ---------- en el suelo ----------
  // El suelo con todo lo que no se mueve: el fondo, lo que cada uno deja en el mapa y lo que tiene debajo. Se rehace solo cuando cambia algo
  asienta(p) {
    let k = p.viva ? 7 : 3; const mas = (n) => { k = (Math.imul(k, 31) + (n | 0)) | 0 }
    for (const q of p.equipo) { mas(q.id); mas(q.x * 8); mas(q.y * 8); mas(q.dir * 500); mas(q.a * 4 + q.b); mas(q.s.rango); mas(q.s.largo); mas(q.pareja ? q.pareja.length : 0) }
    if (k === this.pisoK && this.vFondo === this.pisoV) return
    this.pisoK = k; this.pisoV = this.vFondo; const c = this.cp, S = this.S, antes = this.c; c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(this.fondo, 0, 0); c.setTransform(S, 0, 0, S, this.ox * S, this.oy * S); cad(c)
    this.c = c; this.marcas(p); this.suelos(p); this.c = antes
  }
  trazo(q) { let t = this.zonas.get(q.id); if (!t || t.z !== q.z) { const p = new Path2D(); for (const r of q.z) if (r.ps) r.ps.forEach(([x, y], i) => p[i ? 'lineTo' : 'moveTo'](x, y)); t = { z: q.z, p }; this.zonas.set(q.id, t) } return t.p }
  // Lo que cada uno deja puesto en el mapa: la puerta de Pablo, la vía de Andrea y los cables de Alvarito
  marcas(p) {
    const c = this.c
    for (const q of p.equipo) {
      if (q.k === 'alvarito') { q.z.forEach((z, j) => { const n = ceil(z.a / 26), L = z.a, fx = z.x + z.c * L, fy = z.y + z.s * L, mx = (z.x + fx) / 2 - z.s * 7, my = (z.y + fy) / 2 + z.c * 7; c.beginPath(); c.moveTo(z.x, z.y); c.quadraticCurveTo(mx, my, fx, fy); c.strokeStyle = 'rgba(42,20,32,.75)'; c.lineWidth = 2.600; c.stroke(); for (let i = 2; i <= n; i++) { const u = i / n, w = 1 - u, x = w * w * z.x + 2 * w * u * mx + u * u * fx, y = w * w * z.y + 2 * w * u * my + u * u * fy, k = (i + j) % 4; this.estampa(this.sello(`bom${k}`, 11, (g) => { const col = ['#ff5d5d', '#ffe27a', '#5dff9a', '#6fd0ff'][k], h = g.createRadialGradient(0, 0, 1, 0, 0, 10); h.addColorStop(0, `${col}aa`); h.addColorStop(1, `${col}00`); el(g, 0, 0, 10); ll(g, h); el(g, 0, 0, 4); ll(g, col, INK, 1.300); el(g, -1.200, -1.300, 1.100); ll(g, '#fff') }), x, y) } }) }
      const z = q.z[0]; if (z?.t !== 'tramo') continue
      const t = this.trazo(q); c.lineCap = 'butt'
      if (q.k === 'pablo') {
        c.strokeStyle = 'rgba(122,16,32,.5)'; c.lineWidth = CAMINO * 1.5; c.stroke(t); c.strokeStyle = 'rgba(255,214,90,.75)'; c.lineWidth = CAMINO * 1.5 - 5; c.stroke(t); c.strokeStyle = 'rgba(200,36,56,.8)'; c.lineWidth = CAMINO * 1.5 - 9; c.stroke(t)
      } else { // la nube
        const a = p.viva ? 0.3 : 0.17; c.lineCap = 'round'; c.strokeStyle = `rgba(120,235,220,${a})`; c.lineWidth = CAMINO * 1.9; c.stroke(t); c.lineWidth = CAMINO * 1.1; c.stroke(t)
        let m = z.ps[0], l = 1e9; for (const w of z.ps) { const d = hypot(w[0] - q.x, w[1] - q.y); if (d < l) { l = d; m = w } } c.beginPath(); c.moveTo(q.x - 20 * q.gira, q.y - 6); c.quadraticCurveTo((q.x + m[0]) / 2 - 12, (q.y + m[1]) / 2 + 14, m[0], m[1]); c.strokeStyle = INK; c.lineWidth = 5; c.stroke(); c.strokeStyle = '#8ff5e6'; c.lineWidth = 2.400; c.stroke(); el(c, m[0], m[1], 7); ll(c, '#35d0c0', INK, 2)
      }
      c.lineCap = 'round'
    }
  }
  // Por dónde van a venir volando: se marca antes de que salgan
  ruta(p) {
    const n = p.viva ? p.ola : p.ola + 1; if (this.rutaDe !== n) { this.rutaDe = n; this.vuelan = p.oleada(n).some((g) => fichaDe(g).vuela) }
    if (!this.vuelan || !p.equipo.length || (p.viva && p.tOla > 6)) return
    const s = this.sello('paso', 8, (c) => { el(c, 0, 0, 5.2); ll(c, 'rgba(30,60,110,.55)'); el(c, 0, 0, 3.3); ll(c, '#bfe8ff') }), o = {}; this.c.globalAlpha = p.viva ? max(0, 1 - p.tOla / 6) : 1
    for (const v of aire(p.mapa)) for (let d = (this.t * 26) % 20; d < v.largo; d += 20) { punto(v, d, o); this.estampa(s, o.x, o.y) } this.c.globalAlpha = 1
  }
  charco(q) {
    const c = this.c, u = q.t / q.dura, a = min(1, u * 4), k = (q.r / 50) * (0.9 + 0.1 * min(1, (1 - u) * 8)), oro = q.s.dotDuro ? 1 : 0
    c.globalAlpha = a; this.estampa(this.sello(`charco${oro}`, 56, (g) => { const [a1, b1] = oro ? ['#ffc93a', '#b97a06'] : ['#f0566f', '#9c1f3a']; g.scale(1, 0.72); g.beginPath(); for (let i = 0; i <= 28; i++) { const t = (i / 28) * TAU, r = 46 + sin(t * 5) * 4 + cos(t * 3) * 3; g[i ? 'lineTo' : 'moveTo'](cos(t) * r, sin(t) * r) } g.closePath(); g.globalAlpha = 0.82; ll(g, a1, b1, 3); g.globalAlpha = 1; el(g, -14, -14, 16, 7, -0.3); ll(g, 'rgba(255,255,255,.5)'); el(g, 20, 12, 7, 3.500, -0.3); ll(g, 'rgba(255,255,255,.4)') }), q.x, q.y, 0, k)
    for (let i = 0; i < 3; i++) { const v = (this.t * 0.9 + i / 3 + q.id * 0.3) % 1; el(c, q.x + sin(q.id + i * 2.1) * q.r * 0.5, q.y + cos(q.id * 2 + i * 2.1) * q.r * 0.3 - v * 9, 4.500 * (1 - v * 0.5)); c.globalAlpha = a * (1 - v); ll(c, 'rgba(255,255,255,.55)', '#fff', 1.200) } c.globalAlpha = 1
  }
  cosaCamino(q) { const c = this.c; if (q.k === 'polvoron') { const a = min(1, q.t / 4); c.globalAlpha = 0.35 + 0.65 * a; this.estampa(this.cosa('polvoron'), q.x, q.y); c.globalAlpha = 1 } else { const k = 0.6 + 0.4 * min(1, q.perf / COSAS.petardos.perf); this.estampa(this.cosa('petardos'), q.x, q.y, 0, k) } }

  // ---------- las piñatas ----------
  sombra() { return this.sello('sombra', 32, (q) => { el(q, 0, 0, 30, 11); ll(q, 'rgba(20,10,40,.26)') }) }
  deCuerpo(e, f, roto, reves) { const k = e.k, rueda = RUEDA[k], v = k === 'pavo' ? e.fase || 0 : DE_GALA.includes(e.j) ? 1 : 0; return this.sello(`p${k}${rueda ? 0 : f}${e.inc ? 1 : 0}${roto}${reves ? 'r' : ''}${v ? 'v' : ''}`, MARCO[k], (q) => { if (rueda) { q.save(); pinata(q, k, 0, false, roto); q.restore() } else pinata(q, k, f, e.inc, roto, reves, v) }, e.K.z || (k === 'nieve' ? 1.3 : 1)) }
  pinata(e) {
    const c = this.c, k = e.k, K = e.K, g = K.grande, j = e.j, va = e.para > 0 && !g ? 0 : 1, f = j ? ((k === 'zepelin' ? this.t * 9 : e.d / (K.r * 0.3)) % 4) | 0 : va ? ((this.t * (e.v / (g ? 13 : K.vuela ? 9 : 15)) * (1 - e.lento) + e.id * 0.7) % 4) | 0 : 0, roto = g ? (e.vida < e.tope * 0.34 ? 2 : e.vida < e.tope * 0.67 ? 1 : 0) : 0
    if (abs(cos(e.a)) > 0.25) e.mira = cos(e.a) < 0 ? -1 : 1; const mira = (e.mira || 1) * (e.atras > 0 ? -1 : 1)
    if (k === 'malo' && e.bajo) { if (random() < 0.5) this.humo(e.x + (random() - 0.5) * 60, e.y + 20, 1, 24, '#6a4a86', 30, 0.8); return }
    const bota = j ? (K.vuela ? sin(this.t * 1.5) * 6 : abs(sin(e.d / (K.r * 0.19))) * 2.4) : K.vuela ? sin(this.t * 2.2 + e.id) * 4 : va ? abs(sin(this.t * e.v * 0.1 + e.id)) * (g ? 2 : 3.4) : 0 // pequeño bote al andar
    const sale = e.d < 70 ? max(0.02, min(1, (e.d - 22) / 44)) : 1; if (sale < 1) c.globalAlpha = sale
    { const o = this.sombra(), w = K.r * (K.vuela ? 1.5 : 1.9), h = K.r * (K.vuela ? 0.5 : 0.68); c.drawImage(o.l, e.x + 2 - w / 2, e.y + (K.vuela ? 46 : K.r * 0.92) - h / 2, w, h) }
    if (j) this.deJefe(e, mira)
    if (e.bajo) { c.globalAlpha = 1; this.estampa(this.sello('monton', 30, (q) => { tr(q, 'M-26 12Q-22 -6 -8 -9Q0 -14 9 -8Q22 -5 26 12Q0 19 -26 12z', '#8a6450', INK, 2.4); tr(q, 'M-12 2L-5 -3L1 3M8 7L14 1M-18 9L-12 7', null, '#5f4232', 2.2); tr(q, 'M-9 -7Q-8 -17 0 -17Q9 -17 10 -7Q0 -11 -9 -7z', '#ffc93a', INK, 2) }), e.x, e.y + 8, 0, 1 + sin(this.t * 16) * 0.04, 1 - sin(this.t * 16) * 0.06); return }
    if (K.premio && !quieto) this.estampa(this.sello('destello', 48, (q) => rayos(q, 46, 7, 'rgba(255,222,90,.5)')), e.x, e.y - 4, this.t * 1.1)
    if (K.prisa && va) { const u = (this.t * 1.5 + e.id * 0.3) % 1; c.globalAlpha = (1 - u) * 0.6; c.strokeStyle = '#ffb35a'; c.lineWidth = 4; el(c, e.x, e.y, 22 + u * 88); c.stroke(); c.globalAlpha = 1 }
    const s = this.deCuerpo(e, f, roto, AL_DERECHO.includes(k) && mira < 0), gp = e.golpe > -5 ? max(0, 1 - ((e.gv === e.golpe ? (e.gt += 0.016) : ((e.gv = e.golpe), (e.gt = 0))) / 0.12)) : 0, z = (1 + gp * (g ? 0.035 : 0.14)) * (e.tam || 1) * (K.z || 1)
    if (RUEDA[k]) { this.estampa(s, e.x, e.y - bota, (e.d / (RUEDA[k] * (e.tam || 1))) * (e.mira || 1), z); this.estampa(k === 'nieve' ? this.sello('cn', 40, caraNieve, 1.3) : this.sello(`cr${e.inc ? 1 : 0}`, 32, (q) => caraRoscon(q, e.inc)), e.x, e.y - bota, 0, mira * (e.tam || 1), e.tam || 1) } else if (e.fase === 1 && k === 'reno') this.estampa(s, e.x + sin(this.t * 40) * 2, e.y - abs(sin(this.t * 9)) * 7, -0.1 * mira, mira * z, z); else if (e.fase === 2) this.estampa(s, e.x, e.y - bota, 0.14 * mira, mira * z * 1.05, z * 0.97); else this.estampa(s, e.x, e.y - bota, K.vuela ? sin(this.t * 1.7 + e.id) * 0.07 : e.para > 0 && !g ? 0.16 * mira : 0, mira * z * (1 - gp * 0.06), z)
    if (sale < 1) c.globalAlpha = 1
    if (e.celo > 0) this.estampa(this.sello('celo', 26, (q) => { for (const a of [0.7, -0.7]) { q.save(); q.rotate(a); q.beginPath(); q.roundRect(-24, -5, 48, 10, 1.5); ll(q, 'rgba(250,226,150,.85)', 'rgba(150,110,30,.7)', 1.2); q.restore() } }), e.x, e.y - 4, 0, K.r / 22)
    if (e.para > 0) for (let i = 0; i < 2; i++) { const u = (this.t * 0.8 + i * 0.5 + e.id * 0.13) % 1; this.letra('z', e.x + K.r * 0.5 + u * 12, e.y - K.r - u * 20, 13 + i * 4, '#fff', 1 - u) }
    if (e.dot) { const u = (this.t * 1.4 + e.id * 0.37) % 1; c.fillStyle = e.dot.duro || e.dot.c < 0.75 ? `rgba(150,220,40,${1 - u})` : `rgba(230,74,107,${1 - u})`; el(c, e.x - K.r * 0.4 + sin(e.id) * 8, e.y - u * 16, 3.6 * (1 - u * 0.4)); c.fill() }
    if (e.marcaT > 0) this.estampa(this.sello(`marca${K.r}`, K.r + 9, (q) => { q.strokeStyle = '#ffe27a'; q.lineWidth = 2.2; q.lineCap = 'butt'; el(q, 0, 0, K.r + 5); q.setLineDash([6, 6]); q.stroke() }), e.x, e.y)
    if (e.lento > 0.3) this.estampa(this.sello('hielo', 31, (q) => { el(q, 0, 0, 30); ll(q, 'rgba(150,220,255,.3)') }), e.x, e.y, 0, (K.r * 0.95) / 30)
    if (j) { if (j === 'revancha') this.saco(e, mira); return }
    if (g || (K.elfo && e.vida < e.tope)) { const w = g ? K.r * 1.7 : 34, y = e.y - K.r - (k === 'reno' ? 42 : k === 'malo' ? 24 : 18); c.fillStyle = INK; c.beginPath(); c.roundRect(e.x - w / 2 - 2, y - 2, w + 4, 10, 5); c.fill(); c.fillStyle = '#5a2236'; c.fillRect(e.x - w / 2, y, w, 6); c.fillStyle = e.vida > e.tope * 0.5 ? '#63d66f' : e.vida > e.tope * 0.25 ? '#ffc93a' : '#ff5266'; c.fillRect(e.x - w / 2, y, max(2, (w * e.vida) / e.tope), 6) }
  }
  // Lo que llevan los jefes alrededor: su aro en el suelo y la señal de lo que están haciendo
  deJefe(e, mira) {
    const c = this.c, K = e.K, r = (K.r * 1.25) / 56, y = e.y + (K.vuela ? 46 : K.r * 0.92), a = this.sello('aroJ', 62, (q) => { q.lineCap = 'butt'; for (const [w, k] of [[11, 'rgba(42,20,32,.55)'], [6, '#ffd23f']]) { q.strokeStyle = k; q.lineWidth = w; q.setLineDash([24, 11.2]); el(q, 0, 0, 56); q.stroke() } q.setLineDash([]) })
    c.save(); c.translate(e.x, y); c.scale(r, r * 0.36); c.rotate(quieto ? 0 : this.t * 0.8); c.drawImage(a.l, a.x, a.y, a.w, a.h); c.restore()
    if (e.j === 'cunado') { const R = K.r + 130; this.estampa(this.sello('rollo', R + 4, (q) => { el(q, 0, 0, R); q.fillStyle = 'rgba(63,155,255,.13)'; q.fill(); q.setLineDash([14, 12]); q.lineCap = 'butt'; q.strokeStyle = 'rgba(255,255,255,.75)'; q.lineWidth = 3.4; q.stroke(); q.setLineDash([]) }, 0.6), e.x, e.y, quieto ? 0 : this.t * 0.12) }
    if (quieto) return
    if (e.fase === 1 && e.k === 'reno') { if (random() < 0.5) this.humo(e.x - mira * 44, e.y + 52, 1, 14, '#efe0c4', 50, 0.5); this.estampa(this.sello('exclama', 26, (q) => { q.font = '400 50px Lilita, system-ui'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.lineWidth = 9; q.strokeStyle = INK; q.strokeText('!', 0, 0); q.fillStyle = '#ff4a5e'; q.fillText('!', 0, 0) }), e.x - mira * 6, e.y - 122, 0, 1 + sin(this.t * 18) * 0.14) }
    if ((e.fase === 2 && e.k === 'reno') || e.carrera > 1.7 || (e.k === 'pavo' && e.fase)) { if (this.humos.length < 70 && random() < 0.6) this.humo(e.x - cos(e.a) * K.r * 0.7, e.y + K.r * 0.7, 1, 13, '#f3e6cc', 26, 0.5) }
  }
  // Quien va en el saco de ???
  saco(e, mira) { let i = 0; for (const k in this.figs) if (this.presos?.[k] === e.id) { this.figura(k, 'golpe', e.x - mira * (70 - i * 30), e.y + 4 - i * 14 + sin(this.t * 9 + i) * 2, mira, 0.72); i++ } }
  // Lo que va soltando el zepelín
  paquetes(dt) { this.caen = this.caen.filter((q) => (q.t += dt) < q.d); for (const q of this.caen) { const u = q.t / q.d, v = u * u, x = q.x0 + (q.x1 - q.x0) * u, y = q.y0 + (q.y1 - q.y0) * v - sin(u * PI) * 20, o = this.sombra(); this.c.drawImage(o.l, q.x1 - 22 * u, q.y1 - 7 * u, 44 * u, 14 * u); this.estampa(q.s, x, y, sin(u * 9) * 0.3) } }
  // La vida de los jefes, arriba del todo
  vidas(p, dt) {
    const c = this.c, px = this.dpr / this.S, z = max(1, px * 0.52), arriba = this.caja.y * px - this.oy + 9 * z; let n = 0 // justo debajo de los marcadores. z: que el nombre se lea aunque el mapa sea muy pequeño
    for (const e of p.pinatas) {
      if (!e.j || n > 1) continue
      const w = 400, x = ANCHO / 2 + 18, y = arriba + n * 46 * z, u = e.vida / e.tope, K = e.K, X = x - (w / 2 - 3) * z, L = (w - 6) * z; n++; e.luz = e.luz == null ? u : max(u, e.luz - dt * 0.35)
      this.estampa(this.sello('marcoJ', 250, (q) => { q.beginPath(); q.roundRect(-w / 2 - 6, -6, w + 12, 42, 14); ll(q, '#ffd23f', INK, 4); q.beginPath(); q.roundRect(-w / 2, 0, w, 30, 9); ll(q, '#3d1022', INK, 3) }), x, y, 0, z)
      c.fillStyle = '#fff3b0'; c.fillRect(X, y + 3 * z, L * e.luz, 24 * z); c.fillStyle = '#e0303f'; c.fillRect(X, y + 3 * z, L * u, 24 * z); c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(X, y + 5 * z, L * u, 6 * z)
      this.estampa(this.sello(`nombreJ${e.j}`, 250, (q) => { let k = 25; q.font = `400 ${k}px Lilita, system-ui`; const a = q.measureText(K.n).width; if (a > w - 60) { k *= (w - 60) / a; q.font = `400 ${k}px Lilita, system-ui` } q.textAlign = 'center'; q.textBaseline = 'middle'; q.lineWidth = 6; q.strokeStyle = INK; q.strokeText(K.n, 0, 16); q.fillStyle = '#fff'; q.fillText(K.n, 0, 16); const m = 31 / MARCO[K.k]; q.translate(-w / 2 - 12, 14); el(q, 0, 0, 29); ll(q, '#fff6df', INK, 4); q.save(); el(q, 0, 0, 27); q.clip(); q.scale(m, m); retrato(q, e.j); q.restore() }), x, y, 0, z)
    }
    this.techo = n ? arriba + n * 46 * z : -999
  }
  aliado(a) { const c = this.c, f = (a.t * 9) % 4 | 0, m = cos(a.a) > 0.1 ? -1 : 1; const o = this.sombra(), w = a.k === 'paso' ? 92 : 34, h = a.k === 'paso' ? 24 : 12; c.drawImage(o.l, a.x - w / 2, a.y + (a.k === 'paso' ? 34 : 18) - h / 2, w, h); this.estampa(this.cosa(a.k, f), a.x, a.y - (a.k === 'elfo' ? abs(sin(a.t * 9)) * 4 : 0), 0, m, 1) }
  arbol(p, M, dt) { const n = p.vidas <= 0 ? 0 : min(4, ceil((p.vidas / p.D.vidas) * 4)), [x, y] = M.arbol; this.sustoArbol = max(0, (this.sustoArbol || 0) - dt); const g = quieto ? 0 : sin(this.t * 34) * this.sustoArbol * 0.12; this.estampa(this.sello(`a${n}`, 100, (q) => { q.translate(0, 20); arbol(q, n) }), x, y - 20, g) }

  // ---------- el equipo ----------
  puesto(k, n, que) { return this.sello(`t${k}${n}${que}`, que === 'suelo' ? 48 : 106, (c) => PUESTO[k][que]?.(c, n)) }
  nivel(q) { return q.a === 3 || q.b === 3 ? 2 : q.a + q.b > 1 ? 1 : 0 }
  suelos(p) {
    const c = this.c
    for (const q of p.equipo) {
      this.estampa(this.puesto(q.k, this.nivel(q), 'suelo'), q.x, q.y)
      const o = q.pareja && p.esta(q.pareja); if (o && q.id < o.id) { c.strokeStyle = 'rgba(255,111,160,.75)'; c.lineWidth = 3; c.setLineDash([3, 9]); c.beginPath(); c.moveTo(q.x, q.y); c.lineTo(o.x, o.y); c.stroke(); c.setLineDash([]) }
    }
  }
  // Lo que se mueve a sus pies: los rayos de quien está a tope, el corazón de las parejas y el aro del elegido
  brillos(p, sel) {
    const c = this.c
    for (const q of p.equipo) {
      if (this.nivel(q) === 2 && !quieto) { const r = this.sello('rayos', 60, (g) => rayos(g, 58, 10, 'rgba(255,214,80,.3)')); c.save(); c.translate(q.x, q.y); c.scale(1, 0.62); c.rotate(this.t * 0.5); c.drawImage(r.l, r.x, r.y, r.w, r.h); c.restore() }
      if (q === sel) { el(c, q.x, q.y + 3, 44, 25); c.strokeStyle = '#fff'; c.lineWidth = 4; c.stroke() }
      const o = q.pareja && p.esta(q.pareja); if (o && q.id < o.id) this.estampa(this.sello('cora', 12, (g) => tr(g, 'M0 9Q-12 0 -9 -6Q-5 -11 0 -5Q5 -11 9 -6Q12 0 0 9z', '#ff5f92', INK, 1.800)), (q.x + o.x) / 2, (q.y + o.y) / 2, 0, 1 + sin(this.t * 4) * 0.08)
    }
  }
  figura(k, pose, x, y, mira = 1, z = 1, alto = 1) {
    const f = this.figs[k], c = this.c; if (!f) { el(c, x, y - 34, 17); ll(c, EQUIPO[k].color, INK, 2); return }
    const i = max(0, f.ks.indexOf(pose)), e = FIG / f.q * z; c.save(); c.translate(x, y); c.scale(mira * (2 - alto), alto); c.drawImage(f.hoja, i * f.w, 0, f.w, f.h, -f.px * e, -f.py * e, f.w * e, f.h * e); c.restore()
  }
  corona() { return this.sello('corona', 14, (g) => tr(g, 'M-10 6L-12 -7L-5 -1L0 -10L5 -1L12 -7L10 6z', '#ffd23f', INK, 2)) }
  // El compañero con su puesto en un solo dibujo, que es como está casi siempre. que: 'todo', o 'tras' y 'del' (lo de detrás y lo de delante) para cuando ataca y la figura se mueve suelta
  pieza(q, n, que, pose) {
    const { k, gira: g } = q, z = n === 2 ? 1.06 : 1, todo = que === 'todo', b = todo && COSA[q.s.bala]?.[0] > 2 && !SIN_MANO.includes(q.s.bala) ? q.s.bala : ''
    const v = `${n}${q.a}${q.b}${this.figs[k] ? 1 : 0}`; if (this.vPieza[k] !== v) { this.vPieza[k] = v; for (const i of this.sellos.keys()) if (i.startsWith(`m-${k}-`)) this.sellos.delete(i) } // al mejorar, los dibujos de antes sobran
    return this.sello(`m-${k}-${que}${todo ? `${pose}${g}${b}` : ''}`, 118, (c) => {
      const antes = this.c, puesto = (l) => { c.save(); c.scale(z, z); PUESTO[k][l]?.(c, n); c.restore() }; this.c = c
      if (que !== 'del') puesto('detras')
      if (todo) { this.figura(k, pose, 0, 1, g, z); if (b) { const e = min(1, 15 / COSA[b][0]); this.estampa(this.cosa(b), g * 23 * z, -18 * z, g < 0 ? 0.5 : -0.5, e * g, e) } }
      if (que !== 'tras') {
        puesto('delante'); if (todo && n === 2) this.estampa(this.corona(), g, -91 * z)
        const m = q.a + q.b; for (let i = 0; i < m; i++) { el(c, (i - (m - 1) / 2) * 9.5, 20, 3.4); ll(c, null, INK, 2.4); c.fillStyle = i < q.a ? '#ffe27a' : '#8fe3ff'; c.fill() } // un punto por mejora
      }
      this.c = antes
    }, 1.4)
  }
  companero(q, p, sel, muda) {
    if (q.fuera || q.preso || muda) { const c = this.c, n = this.nivel(q); c.globalAlpha = 0.34; this.estampa(q.preso ? this.pieza(q, n, 'tras') : this.pieza(q, n, 'todo', 'quieto'), q.x, q.y); if (q.preso) this.estampa(this.pieza(q, n, 'del'), q.x, q.y); c.globalAlpha = 1; if (q.preso) this.rotulo('En el saco', q.x, q.y - 84, '#fff6df', INK); if (q.fuera) this.rotulo(`📞 ${EXCUSA[q.k][0].toUpperCase()}${EXCUSA[q.k].slice(1)}`, q.x, q.y - 104, '#fff6df', INK); return }
    const c = this.c, s = q.s, d = p.t - q.tira, pega = q.pegado > 0, fiesta = q.fiesta > this.t || p.fin === 'ganada', tiro = d >= 0 && d < 0.18, n = this.nivel(q), oro = n === 2, cae = this.t - (q.cae ?? -9)
    const pose = pega ? 'golpe' : fiesta ? 'gana' : tiro ? ATACA[q.k] || 'lanza' : ESPERA[q.k] || 'quieto', z = oro ? 1.06 : 1
    const aire = sin(this.t * 2.6 + q.id) * 0.012, salto = cae < 0.3 ? 1 + sin((cae / 0.3) * PI) * 0.16 - (cae < 0.1 ? 0.1 : 0) : 1, alto = salto * (tiro ? 1.05 - d * 0.5 : 1 + aire)
    if (!pega && !fiesta && !tiro && cae >= 0.3) this.estampa(this.pieza(q, n, 'todo', pose), q.x, q.y, 0, 1, 1 + aire)
    else {
      this.estampa(this.pieza(q, n, 'tras'), q.x, q.y); this.figura(q.k, pose, q.x, q.y + 1, q.gira, z, alto); this.estampa(this.pieza(q, n, 'del'), q.x, q.y)
      if (oro) this.estampa(this.corona(), q.x + q.gira, q.y - 91 * z * alto)
    }
    if (pega && q.como === 'hollin') { this.estampa(this.sello('hollin', 34, (g) => { for (const [a, b, r] of [[-12, -26, 9], [10, -31, 8], [0, -10, 10], [14, -8, 7], [-15, -4, 7]]) { const h = g.createRadialGradient(a, b, 1, a, b, r); h.addColorStop(0, 'rgba(30,22,40,.85)'); h.addColorStop(1, 'rgba(30,22,40,0)'); el(g, a, b, r); ll(g, h) } }), q.x, q.y - 24); if (random() < 0.12) this.humo(q.x, q.y - 50, 1, 8, '#4a4157', 24, 0.7) }
    else if (pega && q.como === 'baba') this.estampa(this.sello('baba', 36, (g) => { tr(g, 'M-20 -26Q-22 -38 -6 -36Q4 -42 14 -34Q25 -32 20 -20Q22 -8 16 -6Q14 4 10 -6Q6 -12 4 -2Q1 12 -3 0Q-6 -10 -11 -4Q-16 2 -16 -10Q-24 -14 -20 -26z', 'rgba(170,225,90,.88)', '#4f7a1c', 2.2); el(g, -8, -26, 5, 3, -0.4); ll(g, 'rgba(255,255,255,.75)') }), q.x, q.y - 22)
    else if (pega) this.estampa(this.sello('celo2', 30, (g) => { for (const [a, y] of [[0.3, -4], [-0.35, 6]]) { g.save(); g.translate(0, y); g.rotate(a); g.beginPath(); g.roundRect(-26, -5, 52, 10, 1.5); ll(g, 'rgba(250,226,150,.9)', 'rgba(150,110,30,.8)', 1.4); g.restore() } }), q.x, q.y - 24)
    if (q.rollo > p.t && !pega) { const u = (this.t * 0.9 + q.id * 0.37) % 1; c.globalAlpha = min(1, u * 5, (1 - u) * 3); this.estampa(this.sello('bla', 26, (g) => { g.beginPath(); g.roundRect(-22, -12, 44, 21, 9); ll(g, '#fff', INK, 2.2); tr(g, 'M-8 8L-11 17L2 9', '#fff', INK, 2.2); g.fillStyle = '#fff'; g.fillRect(-8, 4, 10, 5); g.fillStyle = INK; g.font = '700 14px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('bla, bla', 0, -1, 38) }), q.x + 20, q.y - 92 - u * 10); c.globalAlpha = 1 }
    if (p.ohlala > 0) { c.fillStyle = '#ffe27a'; for (let i = 0; i < 3; i++) { const u = (this.t * 1.3 + i / 3) % 1; c.globalAlpha = 1 - u; c.save(); c.translate(q.x + sin(i * 2.4) * 24, q.y - 20 - u * 50); c.fill(ESTRELLA); c.restore() } c.globalAlpha = 1 }
    if (sel && (s.anima || s.chiva)) for (const o of p.equipo) if (o !== q && hypot(o.x - q.x, o.y - q.y) < CERCA) this.letra(s.anima ? '▲' : '👁', o.x + 26, o.y - 84 + sin(this.t * 4) * 2, 19, '#8dff9a')
  }

  // ---------- lo que se lanza ----------
  // La manguera: un chorro continuo desde la boquilla hasta donde llega
  chorro(q, p) {
    const c = this.c, [a, b, d] = AGUA[q.s.bala] || AGUA.agua, w = q.s.ancho, m = min(1, q.moja * 1.4), y0 = q.y - ALZA
    ;(q.s.brazos || [0]).forEach((g, i) => {
      const r = q.ang + g, L = ((q.largos?.[i] || q.s.rango) - 6) * m, x = q.x + cos(r) * 22, y = y0 - 10 + sin(r) * 16, fx = q.x + cos(r) * L, fy = y0 + sin(r) * L; if (L < 30) return
      const o = quieto ? 0 : sin(this.t * 21 + i) * 3, mx = (x + fx) / 2 - sin(r) * o, my = (y + fy) / 2 - 9 + cos(r) * o; c.lineCap = 'round'
      for (const [gr, col] of [[w * 2, a], [w * 1.15, b], [w * 0.42, d]]) { c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(mx, my, fx, fy); c.strokeStyle = col; c.lineWidth = gr; c.stroke() }
      if (!quieto) { c.setLineDash([10, 26]); c.lineDashOffset = -this.t * 430; c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 2.600; c.stroke(); c.setLineDash([]) }
      el(c, fx, fy, w * (1.1 + random() * 0.3)); c.fillStyle = a; c.fill(); el(c, fx, fy, w * 0.7); c.fillStyle = d; c.fill(); if (random() < 0.5 && p.viva) this.confeti(fx, fy, [b, d], 1, 120)
      c.save(); c.translate(x, y); c.rotate(r); c.beginPath(); c.roundRect(-10, -5, 15, 10, 2.500); ll(c, '#ffc93a', INK, 2); c.beginPath(); c.roundRect(3, -6.500, 6, 13, 2); ll(c, '#e0303f', INK, 1.800); c.restore()
    })
  }
  bala(b) {
    const c = this.c, k = b.k
    if (b.obus) { const q = min(1, b.t / b.dura); c.fillStyle = 'rgba(20,10,40,.24)'; el(c, b.x0 + (b.x1 - b.x0) * q, b.y0 + 30 + (b.y1 - b.y0 - 30) * q, 9, 4); c.fill(); if (k === 'bomba') { el(c, b.x1, b.y1, b.s.radio * (1 - q * 0.75)); c.strokeStyle = `rgba(255,90,60,${0.25 + q * 0.5})`; c.lineWidth = 2.400; c.stroke(); if (random() < 0.4) this.humo(b.x, b.y, 1, 6, '#cfcabd', 8, 0.4) } this.estampa(this.cosa(k), b.x, b.y, b.a * 0.7); return }
    if (b.vuelta) { const h = (b.h ||= []); h.push(b.x, b.y); if (h.length > 18) h.splice(0, 2); c.lineCap = 'round'; for (let i = 2; i < h.length; i += 2) { c.beginPath(); c.moveTo(h[i - 2], h[i - 1]); c.lineTo(h[i], h[i + 1]); c.strokeStyle = `rgba(255,222,150,${(i / h.length) * 0.5})`; c.lineWidth = (i / h.length) * 22; c.stroke() } }
    if (k === 'tiza') { c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 5; c.beginPath(); c.moveTo(b.x, b.y); const l = min(70, b.t * 640); c.lineTo(b.x - cos(b.a) * l, b.y - sin(b.a) * l); c.stroke() }
    if (k === 'avion') { c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 3; c.beginPath(); c.moveTo(b.x, b.y); c.lineTo(b.x - b.vx * 0.13, b.y - b.vy * 0.13); c.stroke() }
    if (k === 'libro') { const z = b.r / 15; c.fillStyle = 'rgba(20,10,40,.28)'; el(c, b.x + 3, b.y + b.r * 0.9, b.r * 0.9, b.r * 0.4); c.fill(); if (random() < 0.16 * z && this.part.length < 200) this.confeti(b.x, b.y, ['#fff8e6', '#f3e4c4'], 1, 90, 1.5); this.estampa(this.cosa(k), b.x, b.y - abs(sin(b.t * 7)) * 5, b.t * 6, z); return }
    this.estampa(this.cosa(k), b.x, b.y, b.a)
  }
  pasaAvion(dt) {
    const c = this.c, a = this.avion; a.t += dt; if (a.t > 1.3) { this.avion = null; return }
    const v = camino(this.mapa), x = -160 + (a.t / 1.3) * 1040; c.save(); c.translate(x, 300 + sin(a.t * 3) * 20); c.scale(2.4, 2.4); cad(c); tr(c, 'M-4 2L-16 -26H-8L10 -3M-4 2L-16 28H-8L10 5', '#4f6b34', INK, 2); tr(c, 'M34 1Q26 -8 8 -7H-26L-36 -18H-40L-35 1L-40 20H-36L-26 9H8Q26 10 34 1z', '#6f8c4c', INK, 2.2); tr(c, 'M20 -4Q26 -4 29 1Q26 5 20 5z', '#bfe8ff', INK, 1.400); c.restore()
    if (random() < 0.5) { const q = v[(random() * v.length) | 0], o = punto(q, q.largo * random()); this.pum(o.x, o.y, 54, '#fff3b0', '#ff9a2b', 0.2); this.humo(o.x, o.y, 3, 20, '#6b5a52', 60, 0.5); this.confeti(o.x, o.y, ['#ffb02e', '#ff6a2b', '#5a4a44'], 5, 180); son.bum() }
  }
  // El cartel con el que entra un jefe, o dos
  entra(dt) {
    const c = this.c, q = this.sale; q.t += dt; if (q.t > q.d) { this.sale = null; return }
    const e = 1 - (1 - min(1, q.t * 3.4)) ** 3, s = min(1, (q.d - q.t) * 5), y = 400, l = q.l.map((j) => JEFE[j]), dos = l.length > 1; c.save(); c.globalAlpha = s; c.translate((1 - e) * ANCHO * 1.3, 0)
    tr(c, `M-1500 ${y - 68}L2220 ${y - 128}V${y + 68}L-1500 ${y + 128}z`, '#3d1022', '#ffd23f', 8); tr(c, `M-1500 ${y - 54}L2220 ${y - 114}M-1500 ${y + 114}L2220 ${y + 54}`, null, 'rgba(255,79,106,.65)', 4)
    l.forEach((K, i) => this.estampa(this.sello(`gran${q.l[i]}`, MARCO[K.k], (g) => retrato(g, q.l[i], true), 1.7), dos ? 520 + i * 118 : 588, y - 6 + (dos ? (i ? 22 : -22) : 0) + sin(q.t * 5 + i) * 4, 0, -(dos ? 82 : 118) / MARCO[K.k], (dos ? 82 : 118) / MARCO[K.k])); c.restore()
    const x = 250 - (1 - e) * ANCHO * 1.3, cabe = (t, k, w) => { c.font = `400 ${k}px Lilita, system-ui`; const a = c.measureText(t).width; return a > w ? (k * w) / a : k }, t = dos ? 'Dos a la vez' : l[0].n, u = dos ? `${l[0].n} y ${l[1].n.replace(/^(El|La) /, (m) => m.toLowerCase())}` : l[0].lema
    this.letra(dos ? '¡JEFES!' : '¡JEFE!', x, y - 56, 27, '#ffd23f', s, 5); this.letra(t, x, y - 6, cabe(t, 62, 430), '#fff', s, 10); this.letra(u, x, y + 48, cabe(u, 27, 436), '#ffc2da', s, 5)
  }
  carteles(dt, p) {
    const c = this.c; if (this.sale) this.entra(dt)
    if (this.rebobina > 0) { this.rebobina -= dt; this.letra('⏪', ANCHO / 2, ALTO / 2 - 110, 90, '#fff', min(1, this.rebobina * 2), 0) }
    if (this.cartel) { const q = this.cartel; q.t += dt; if (q.t > q.d) this.cartel = null; else if (q.t > 0) { const e = min(1, q.t * 7), s = min(1, (q.d - q.t) * 5), x = (1 - e) * -ANCHO, y = 400; c.save(); c.globalAlpha = s; c.translate(x, 0); tr(c, `M-1500 ${y - 39}L2220 ${y - 83}V${y + 39}L-1500 ${y + 83}z`, EQUIPO[q.k].color, '#fff', 6); this.figura(q.k, 'gana', 130, y + 62, 1, 2.05); c.restore(); let k = 46; c.font = `400 ${k}px Lilita, system-ui`; const w = c.measureText(q.s).width; if (w > 430) k *= 430 / w; this.letra(q.s, x + 450, y, k, '#fff', s, 8) } }
    if (this.foto) { const f = this.foto; f.t += dt; const d = 2.6; if (f.t > d) this.foto = null; else { const s = min(1, (d - f.t) * 3), y = 470; c.save(); c.globalAlpha = s; tr(c, `M-400 ${y - 120}L1120 ${y - 150}V${y + 110}L-400 ${y + 140}z`, '#d3283f', '#ffe27a', 9); QUIEN.forEach((k, i) => { const e = min(1, max(0, f.t * 3.2 - i * 0.09)); this.figura(k, 'gana', 62 + (i % 7) * 99, y + (i < 7 ? 6 : 96) + (1 - e) * 500, 1, 1.12) }); c.restore(); this.letra('¡TEAM PIÑITA!', ANCHO / 2, y - 128, 74 * min(1, f.t * 5), '#ffe27a', s, 12); if (random() < 0.6) this.confeti(random() * ANCHO, 200 + random() * 600, CONFETI, 12, 260, 1.6) } }
  }
}
