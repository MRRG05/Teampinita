// Los juguetes de la mesa: la Giralda, la tragaperras, la noria, la caseta, el martillo, los coches… y el atlas con sus dibujos.
import { Matrix4 } from 'three'
import { Obra } from './geo.js'

const TAU = Math.PI * 2, LETRA = "'Lilita', system-ui, sans-serif"
export const TIRA = ['pina', 'estrella', 'campana', 'regalo', 'bonus', 'cara', 'video'] // lo que llevan los rodillos
export const ORO = ['#ffbe3f', { metal: 0.72, rug: 0.34, luz: 0.1 }], ACERO = ['#e9eefb', { metal: 0.62, rug: 0.3, luz: 0.1 }], GOMA = ['#17131f', { rug: 0.7 }]

// Un lienzo grande con todos los dibujos pequeños; cada uno devuelve su trozo [u0, v0, u1, v1]
export class Atlas {
  constructor(w = 2048, h = 2048) { const c = (this.c = document.createElement('canvas')); c.width = w; c.height = h; this.g = c.getContext('2d'); this.x = 4; this.y = 0; this.f = 0; this.r = {}; this.g.fillStyle = '#fff'; this.g.fillRect(0, 0, 4, 4) }
  pon(id, w, h, pinta) {
    const { g, c } = this; if (this.x + w > c.width) { this.x = 0; this.y += this.f; this.f = 0 }
    const { x, y } = this; g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, w, h); g.clip(); pinta(g, w, h); g.restore()
    this.x += w + 2; this.f = Math.max(this.f, h + 2); return (this.r[id] = [(x + 1) / c.width, 1 - (y + h - 1) / c.height, (x + w - 1) / c.width, 1 - (y + 1) / c.height])
  }
}
const txt = (g, s, x, y, t, c, borde, ancho = 0.2) => { g.font = `400 ${t}px ${LETRA}`; g.textAlign = 'center'; g.textBaseline = 'middle'; if (borde) { g.lineJoin = 'round'; g.lineWidth = t * ancho; g.strokeStyle = borde; g.strokeText(s, x, y) } g.fillStyle = c; g.fillText(s, x, y) }
const arco = (g, x, y, w, h) => { g.beginPath(); g.moveTo(x - w / 2, y); g.lineTo(x - w / 2, y - h + w / 2); g.arc(x, y - h + w / 2, w / 2, Math.PI, 0); g.lineTo(x + w / 2, y); g.closePath() }

// im: imágenes ya cargadas { pina, estrella…, pinita, malo }, caras: [{ idle, happy }]
export function dibuja(im, caras) {
  const A = new Atlas(), cara = (g, d, i, mood, fondo) => {
    const r = d / 2; g.beginPath(); g.arc(r, r, r, 0, TAU); g.fillStyle = '#ffcf5a'; g.fill(); g.beginPath(); g.arc(r, r, r * 0.9, 0, TAU); g.fillStyle = fondo; g.fill(); g.save(); g.clip()
    const x = caras[i]?.[mood]; if (x?.naturalWidth) g.drawImage(x, -d * 0.1, -d * 0.02, d * 1.2, d * 1.2); g.restore()
  }
  const TONO = ['#ffe0b8', '#cfeefa', '#ffd9e2', '#e0f2d0', '#ffe9a8', '#e6dcff']
  caras.forEach((_, i) => { A.pon(`c${i}`, 140, 140, (g, d) => cara(g, d, i, 'idle', TONO[i % 6])); A.pon(`f${i}`, 140, 140, (g, d) => cara(g, d, i, 'happy', TONO[i % 6])) })
  A.pon('moneda', 128, 128, (g, d) => im.pinita?.naturalWidth && g.drawImage(im.pinita, 0, 0, d, d))
  // luces redondas con su letra, en blanco para darles color luego
  for (const l of 'PIÑASOLÉ!207FER') A.pon(`l${l}`, 96, 96, (g, d) => { const r = d / 2; g.beginPath(); g.arc(r, r, r - 1, 0, TAU); g.fillStyle = '#4a4a4a'; g.fill(); g.beginPath(); g.arc(r, r, r - 7, 0, TAU); const q = g.createRadialGradient(r, r * 0.8, 4, r, r, r); q.addColorStop(0, '#fff'); q.addColorStop(1, '#c4c4c4'); g.fillStyle = q; g.fill(); txt(g, l, r, r + 5, 62, '#2a1420') })
  A.pon('flecha', 96, 128, (g, w, h) => { g.beginPath(); g.moveTo(w / 2, 4); g.lineTo(w - 5, 62); g.lineTo(w * 0.7, 62); g.lineTo(w * 0.7, h - 6); g.lineTo(w * 0.3, h - 6); g.lineTo(w * 0.3, 62); g.lineTo(5, 62); g.closePath(); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 6; g.lineJoin = 'round'; g.strokeStyle = '#777'; g.stroke() })
  A.pon('punto', 64, 64, (g, d) => { g.beginPath(); g.arc(32, 32, 30, 0, TAU); g.fillStyle = '#8a8a8a'; g.fill(); g.beginPath(); g.arc(32, 32, 24, 0, TAU); g.fillStyle = '#fff'; g.fill() })
  A.pon('sombra', 64, 64, (g) => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(0,0,0,1)'); q.addColorStop(0.45, 'rgba(0,0,0,.75)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64) })
  A.pon('salvo', 320, 72, (g, w, h) => { g.beginPath(); g.roundRect(3, 3, w - 6, h - 6, 34); g.fillStyle = '#fff'; g.fill(); txt(g, 'BOLA A SALVO', w / 2, h / 2 + 3, 42, '#0a3a2a') })
  // las letras de PIÑAS que se tumban
  for (const l of 'PIÑAS') A.pon(`t${l}`, 84, 100, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#fff2a8'); q.addColorStop(0.5, '#ffcf3a'); q.addColorStop(1, '#f09a1c'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.strokeStyle = '#a5122c'; g.lineWidth = 7; g.strokeRect(4, 4, w - 8, h - 8); txt(g, l, w / 2, h / 2 + 5, 76, '#a5122c') })
  // la Giralda
  const ladrillo = (g, w, h) => { const q = g.createLinearGradient(0, 0, w, 0); q.addColorStop(0, '#c9823f'); q.addColorStop(0.3, '#f0bd7c'); q.addColorStop(0.7, '#e6a866'); q.addColorStop(1, '#b87236'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(110,55,20,.28)'; g.lineWidth = 1; for (let y = 0; y < h; y += 6) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke() } }
  const sebka = (g, x, y, w, h) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = 'rgba(120,58,22,.55)'; g.fillRect(x, y, w, h); g.strokeStyle = '#ffdca0'; g.lineWidth = 2.6; for (let i = -2; i < w / 11 + 2; i++) for (let j = -1; j < h / 16 + 1; j++) { const a = x + i * 11 + (j % 2) * 5.5, b = y + j * 16; g.beginPath(); g.moveTo(a, b); g.quadraticCurveTo(a + 7, b + 8, a, b + 16); g.quadraticCurveTo(a - 7, b + 8, a, b); g.stroke() } g.restore(); g.strokeStyle = '#ffe6b4'; g.lineWidth = 2.5; g.strokeRect(x, y, w, h) }
  const lienzoTorre = (puerta) => (g, w, h) => {
    ladrillo(g, w, h); for (const y of [14, 120]) { sebka(g, 12, y, 62, 92); sebka(g, w - 74, y, 62, 92) }
    for (const y of [64, 110, 166, 210]) { arco(g, w / 2, y, 34, 44); g.fillStyle = '#ffe6b4'; g.fill(); for (const d of [-7.5, 7.5]) { arco(g, w / 2 + d, y, 12, 34); g.fillStyle = '#ffd25a'; g.fill(); g.strokeStyle = '#5a2c0c'; g.lineWidth = 2; g.stroke() } g.fillStyle = '#7a4218'; g.fillRect(w / 2 - 20, y, 40, 5) }
    g.fillStyle = '#ffe6b4'; g.fillRect(0, 0, w, 7); g.fillRect(0, h - 8, w, 8)
    if (puerta) { arco(g, w / 2, h, 150, 78); g.fillStyle = '#ffe6b4'; g.fill(); arco(g, w / 2, h, 132, 68); g.fillStyle = '#12060a'; g.fill() }
  }
  A.pon('giralda', 220, 250, lienzoTorre(false)); A.pon('puertaG', 230, 96, (g, w, h) => { ladrillo(g, w, h); arco(g, w / 2, h, 196, 92); g.fillStyle = '#ffe6b4'; g.fill(); arco(g, w / 2, h, 174, 80); g.fillStyle = '#0c0408'; g.fill() })
  A.pon('campanas', 200, 90, (g, w, h) => { ladrillo(g, w, h); for (const [x, a, b] of [[28, 30, 60], [72, 30, 66], [128, 30, 66], [172, 30, 60], [100, 34, 76]]) { arco(g, x, h - 4, a, b); g.fillStyle = '#ffe6b4'; g.fill(); arco(g, x, h - 4, a - 8, b - 6); g.fillStyle = '#2a0f08'; g.fill() } g.fillStyle = '#ffcf4a'; for (const x of [72, 100, 128]) { g.beginPath(); g.arc(x, h - 30, 9, Math.PI, 0); g.lineTo(x + 11, h - 18); g.lineTo(x - 11, h - 18); g.fill() } })
  // la tragaperras
  A.pon('traga', 230, 150, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#ff4f72'); q.addColorStop(1, '#b30f34'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.fillStyle = '#ffcf4a'; g.fillRect(0, 0, w, 6); g.fillRect(0, h - 6, w, 6) })
  A.pon('puertaT', 230, 96, (g, w, h) => { g.fillStyle = '#c0123a'; g.fillRect(0, 0, w, h); arco(g, w / 2, h, 196, 92); g.fillStyle = '#ffcf4a'; g.fill(); arco(g, w / 2, h, 174, 80); g.fillStyle = '#0c0408'; g.fill() })
  A.pon('rotuloT', 230, 120, (g, w, h) => { const q = g.createRadialGradient(w / 2, h, 10, w / 2, h, 150); q.addColorStop(0, '#fff6b8'); q.addColorStop(0.5, '#ffcf3a'); q.addColorStop(1, '#f08a1c'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(200,30,40,.5)'; g.lineWidth = 7; for (let i = 0; i < 9; i++) { const a = Math.PI + (i + 0.5) * (Math.PI / 9); g.beginPath(); g.moveTo(w / 2, h); g.lineTo(w / 2 + Math.cos(a) * 170, h + Math.sin(a) * 170); g.stroke() } txt(g, 'PREMIO', w / 2, h * 0.6, 50, '#a5122c', '#fff6dc', 0.24) })
  TIRA.forEach((k) => A.pon(`s-${k}`, 104, 104, (g, d) => { const q = g.createLinearGradient(0, 0, 0, d); q.addColorStop(0, '#fffdf4'); q.addColorStop(1, '#ffeec8'); g.fillStyle = q; g.fillRect(0, 0, d, d); const i = im[k]; if (k === 'cara') { const c = caras[11]?.happy; if (c?.naturalWidth) g.drawImage(c, 6, 6, 92, 92) } else if (k === 'video') { g.fillStyle = '#1a1030'; g.beginPath(); g.roundRect(8, 20, 88, 64, 12); g.fill(); g.fillStyle = '#ffd45a'; for (let y = 0; y < 5; y++) for (let x = 0; x < 9; x++) if ('001000100000101000011111110110111011111111111'[y * 9 + x] === '1') { g.beginPath(); g.arc(18 + x * 8.5, 35 + y * 8.5, 3.6, 0, TAU); g.fill() } } else if (i?.naturalWidth) g.drawImage(i, 9, 9, 86, 86) }))
  // la caseta y el martillo
  const puerta = (c, d, s) => (g, w, h) => { g.fillStyle = '#fff6e6'; g.fillRect(0, 0, w, h); for (let i = 0; i < 9; i++) { g.fillStyle = c; g.fillRect((i * w) / 8.5, 0, w / 17, h) } arco(g, w / 2, h, 170, 104); g.fillStyle = '#ffd45a'; g.fill(); arco(g, w / 2, h, 150, 92); g.fillStyle = '#16060a'; g.fill(); g.fillStyle = d; g.beginPath(); g.moveTo(w / 2 - 75, h - 50); g.quadraticCurveTo(w / 2 - 60, h - 84, w / 2 - 4, h - 92); g.quadraticCurveTo(w / 2 - 30, h - 50, w / 2 - 66, h); g.lineTo(w / 2 - 75, h); g.fill(); g.beginPath(); g.moveTo(w / 2 + 75, h - 50); g.quadraticCurveTo(w / 2 + 60, h - 84, w / 2 + 4, h - 92); g.quadraticCurveTo(w / 2 + 30, h - 50, w / 2 + 66, h); g.lineTo(w / 2 + 75, h); g.fill(); if (s) txt(g, s, w / 2, 14, 22, '#7a1224', '#fff6e6') }
  A.pon('caseta', 240, 130, puerta('#2f9a6a', '#c81d38')); A.pon('puesto', 240, 130, puerta('#1d62b8', '#ffb52e'))
  A.pon('escala', 110, 420, (g, w, h) => { const q = g.createLinearGradient(0, h, 0, 0); q.addColorStop(0, '#1d62b8'); q.addColorStop(0.5, '#7a2fb0'); q.addColorStop(1, '#d3163c'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.fillStyle = '#0a1030'; g.fillRect(w / 2 - 24, 0, 48, h); g.fillStyle = '#ffd45a'; for (let i = 1; i < 10; i++) { g.fillRect(4, (h * i) / 10, i % 5 ? 14 : 24, 4); g.fillRect(w - (i % 5 ? 18 : 28), (h * i) / 10, i % 5 ? 14 : 24, 4) } g.strokeStyle = '#ffd45a'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6) })
  // rótulos
  const rotulo = (s, a, b, t = 74) => (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, a); q.addColorStop(1, b); g.fillStyle = '#ffcf5a'; g.fillRect(0, 0, w, h); g.fillStyle = q; g.fillRect(7, 7, w - 14, h - 14); txt(g, s, w / 2, h / 2 + 4, t, '#ffe9a0', '#2a0612', 0.16) }
  A.pon('FERIA', 300, 104, rotulo('FERIA', '#e0305a', '#8a1040')); A.pon('TRIANA', 300, 104, rotulo('TRIANA', '#2a6fc8', '#123a78'))
  A.pon('frente', 420, 120, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#c41a44'); q.addColorStop(1, '#5a0a24'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.fillStyle = '#ffe9c8'; for (let i = 0; i < 18; i++) for (let j = 0; j < 4; j++) { g.beginPath(); g.arc(14 + i * 24 + (j % 2) * 12, 16 + j * 28, 5, 0, TAU); g.globalAlpha = 0.55; g.fill() } g.globalAlpha = 1 })
  A.pon('azulejos', 448, 64, (g) => { for (let i = 0; i < 14; i++) for (let j = 0; j < 2; j++) { g.save(); g.translate(i * 32, j * 32); g.fillStyle = '#f6f1df'; g.fillRect(0, 0, 32, 32); g.fillStyle = '#1d62b8'; g.beginPath(); g.moveTo(16, 2); g.lineTo(30, 16); g.lineTo(16, 30); g.lineTo(2, 16); g.fill(); g.fillStyle = '#ffb52e'; g.beginPath(); g.arc(16, 16, 6, 0, TAU); g.fill(); g.fillStyle = '#2f9a6a'; for (const [a, b] of [[0, 0], [32, 0], [0, 32], [32, 32]]) { g.beginPath(); g.arc(a, b, 8, 0, TAU); g.fill() } g.restore() } })
  A.pon('pinaball', 620, 116, (g, w, h) => { g.fillStyle = '#f6f1df'; g.fillRect(0, 0, w, h); g.strokeStyle = '#1d62b8'; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10); g.strokeStyle = '#ffb52e'; g.lineWidth = 4; g.strokeRect(14, 14, w - 28, h - 28); txt(g, 'PIÑABALL', w / 2, h / 2 + 5, 84, '#1d4fa0', '#fff', 0.1) })
  // la cara de ???
  A.pon('malo', 180, 180, (g, d) => { g.fillStyle = '#02030a'; g.beginPath(); g.arc(90, 90, 89, 0, TAU); g.fill(); for (const s of [-1, 1]) { const q = g.createRadialGradient(90 + s * 34, 78, 2, 90 + s * 34, 78, 42); q.addColorStop(0, 'rgba(255,50,30,.95)'); q.addColorStop(1, 'rgba(255,40,30,0)'); g.fillStyle = q; g.fillRect(0, 0, d, d); g.fillStyle = '#ff3a26'; g.beginPath(); g.moveTo(90 + s * 62, 62); g.quadraticCurveTo(90 + s * 30, 62, 90 + s * 12, 88); g.quadraticCurveTo(90 + s * 44, 98, 90 + s * 62, 62); g.fill(); g.fillStyle = '#ffe0a8'; g.beginPath(); g.arc(90 + s * 32, 79, 6, 0, TAU); g.fill() } g.strokeStyle = '#ff3a26'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(52, 122); g.quadraticCurveTo(90, 150, 128, 122); g.stroke(); g.lineWidth = 3; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(64 + i * 13, 126 + Math.sin((i + 0.5) / 5 * Math.PI) * 9); g.lineTo(64 + i * 13, 138 + Math.sin((i + 0.5) / 5 * Math.PI) * 7); g.stroke() } })
  return A
}

// ——— Cada juguete, con el centro de su base en el suelo ———
export function giralda(o, A) {
  o.de('#ffffff', { rug: 0.55, luz: 0.12 }).caja(0, 0, 0, 44, 50, 46, { todo: A.giralda }); o.de('#ffe0a0', { rug: 0.4 }).caja(0, 50, 0, 50, 3, 52)
  o.de('#ffffff', { rug: 0.5, luz: 0.15 }).caja(0, 53, 0, 38, 17, 40, { todo: A.campanas }); o.de('#ffe0a0', { rug: 0.4 }).caja(0, 70, 0, 43, 2.5, 45)
  for (const [x, z] of [[-18, -19], [18, -19], [-18, 19], [18, 19]]) o.de(...ORO).torno([[2.2, 72.5], [2.6, 75], [1, 77], [1.6, 79], [0, 82]], x, z, 8)
  o.de('#f3c98a', { rug: 0.5 }).caja(0, 72.5, 0, 26, 9, 27, { todo: A.campanas }); o.de('#ffe0a0', { rug: 0.4 }).caja(0, 81.5, 0, 29, 2, 30)
  o.de('#f3c98a', { rug: 0.5 }).cilindro(0, 0, 83.5, 90, 8.5, 8.5, 12); o.de('#2e86c8', { rug: 0.2 }).torno([[9.5, 90], [9, 93], [6, 97], [2, 99], [0, 99.5]], 0, 0, 14)
  o.de(...ORO).torno([[1.4, 99], [0.9, 104], [2.6, 106], [3, 109], [1.6, 112], [1.9, 114], [0, 116]], 0, 0, 10).caja(3.6, 105, 0, 5, 6, 0.8)
}
export function tragaperras(o, A) {
  o.de('#ffffff', { rug: 0.25 }).caja(0, 0, 0, 44, 46, 44, { todo: A.traga }); o.de(...ORO)
  const medio = Array.from({ length: 15 }, (_, i) => { const a = (i / 14) * Math.PI; return [Math.cos(a) * 23, 46 + Math.sin(a) * 22] })
  o.de('#e01f45', { rug: 0.2 }).frontal(medio, -20, 20, { b: 1, tapa: ['#ffffff', { rug: 0.2, luz: 0.5 }], uv: ([x, h]) => [A.rotuloT[0] + ((x + 23) / 46) * (A.rotuloT[2] - A.rotuloT[0]), A.rotuloT[1] + ((h - 46) / 22) * (A.rotuloT[3] - A.rotuloT[1])] })
  for (const [x, y, w, h] of [[0, 14, 42, 3], [0, 41, 42, 3], [-20, 14, 3, 30], [20, 14, 3, 30], [-6.8, 15, 1.6, 27], [6.8, 15, 1.6, 27]]) o.caja(x, y, 23, w, h, 5)
}
export function caseta(o, A, [a, b], dibujo) { // tenderete a rayas; un poco más corto por el lado de dentro
  const P = [[-25, -45], [26, -21], [26, 41], [-25, 41]]; o.de('#fff6e6', { rug: 0.6 }).prisma(P, 0, 26, { b: 0 }); o.de('#ffffff', { rug: 0.6 }).cara([-25, 0, 41.4], [26, 0, 41.4], [26, 27, 41.4], [-25, 27, 41.4], [0, 0, 1], dibujo)
  const N = 9, cumbre = [0.5, 50], mez = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t)
  for (const [x, z0, n] of [[-29, -48, [-0.68, 0.73, 0]], [30, -22, [0.66, 0.75, 0]]]) for (let i = 0; i < N; i++) { o.de(i % 2 ? '#fff6e6' : a, { rug: 0.5 }); const A0 = [x, 24, z0], A1 = [x, 24, 45], B0 = [cumbre[0], cumbre[1], -34], B1 = [cumbre[0], cumbre[1], 45], t = i / N, u = (i + 1) / N; o.cara(mez(A0, A1, t), mez(A0, A1, u), mez(B0, B1, u), mez(B0, B1, t), n) }
  for (let i = 0; i < 6; i++) { const t = i / 6, u = (i + 1) / 6; for (const s of [-1, 1]) { const x = s < 0 ? -29 : 30, k = [0.5, 50, 45]; o.de(i % 2 ? '#fff6e6' : a, { rug: 0.5 }).tri([x + (0.5 - x) * t, 24 + 26 * t, 45], [x + (0.5 - x) * u, 24 + 26 * u, 45], [x + (0.5 - x) * u, 24, 45], [0, 0, 1]).tri([x + (0.5 - x) * t, 24 + 26 * t, 45], [x + (0.5 - x) * u, 24, 45], [x + (0.5 - x) * t, 24, 45], [0, 0, 1]) } }
  for (let i = 0; i < 9; i++) o.de(i % 2 ? '#ffd45a' : b, { rug: 0.5 }).frontal([[-29 + i * 6.55, 26], [-22.45 + i * 6.55, 26], [-22.45 + i * 6.55, 22], [-25.7 + i * 6.55, 18.5], [-29 + i * 6.55, 22]], 44.6, 45.8, { b: 0 })
  o.de(...ORO).bola(0.5, 52, 45, 2.6, 8).tubo([[0.5, 50.5, -34], [0.5, 50.5, 45]], 1.1, 5)
}
export function martillo(o, A) { // la torre de fuerza, con dos raíles por delante por donde sube la bola
  o.de('#ffffff', { rug: 0.35, luz: 0.25 }).caja(0, 26, 4, 34, 108, 6, { todo: A.escala }); o.de(...ORO).caja(0, 134, 4, 40, 4, 12); for (const x of [-18, 18]) o.caja(x, 20, 4, 3, 114, 9)
  o.de(...ACERO); for (const x of [-9.5, 9.5]) o.tubo([[x, 2, 20], [x, 26, 18], [x, 126, 18], [x, 134, 10]], 1.3, 6)
}
export const campana = () => { const o = new Obra(); o.de(...ORO).torno([[11, 0], [10, 2], [7.5, 6], [6.5, 12], [4, 16], [1.6, 17.5], [1.6, 20], [0, 20.5]], 0, 0, 18); o.de('#7a4a05', { metal: 1, rug: 0.3 }).bola(0, -1, 0, 2.6, 8); return o.geometria() }

export const R_NORIA = 43
export function ruedaNoria() { // de pie, mirando a quien juega. Gira sobre Z
  const o = new Obra(), aro = (r, z, g) => o.tubo(Array.from({ length: 41 }, (_, i) => [Math.cos((i / 40) * TAU) * r, Math.sin((i / 40) * TAU) * r, z]), g, 6)
  o.de('#fff2d6', { metal: 0.6, rug: 0.25 }); aro(R_NORIA, -6, 1.5); aro(R_NORIA, 6, 1.5); o.de('#ff5a7a', { rug: 0.3, luz: 0.3 }); aro(R_NORIA - 11, -6, 1); aro(R_NORIA - 11, 6, 1)
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, c = Math.cos(a), s = Math.sin(a); for (const z of [-6, 6]) o.de('#fff2d6', { metal: 0.6, rug: 0.25 }).tubo([[0, 0, z], [c * R_NORIA, s * R_NORIA, z]], 1, 5); o.tubo([[c * R_NORIA, s * R_NORIA, -6], [c * R_NORIA, s * R_NORIA, 6]], 1, 5); const b = ((i + 0.5) / 8) * TAU; for (const z of [-6, 6]) o.de('#5ad1ff', { rug: 0.3, luz: 0.3 }).tubo([[c * (R_NORIA - 11), s * (R_NORIA - 11), z], [Math.cos(b) * R_NORIA, Math.sin(b) * R_NORIA, z]], 0.8, 4) }
  o.con(new Matrix4().makeRotationX(Math.PI / 2), (q) => q.de(...ORO).torno([[7, -9], [7, 9], [4, 11], [0, 11]], 0, 0, 16)); return o.geometria()
}
export const cabina = () => { const o = new Obra(); o.de('#ffffff', { rug: 0.3 }).torno([[3, -8], [6.4, -6], [7, -2], [6.6, 0]], 0, 0, 12).torno([[7.6, 4], [5, 7], [0, 8.4]], 0, 0, 12); o.de(...ACERO); for (const x of [-6, 6]) o.tubo([[x, -1, 0], [x, 5, 0]], 0.6, 4); return o.geometria() }
export function pieNoria(o, h) { for (const z of [-13, 13]) { o.de('#fff2d6', { metal: 0.5, rug: 0.3 }); for (const x of [-36, 36]) o.tubo([[x, 0, z + Math.sign(z) * 5], [0, h, z]], 2.1, 6); o.de(...ORO).con(new Matrix4().makeRotationX(Math.PI / 2), (q) => q.cilindro(0, -h, z - 2, z + 2, 5, 5, 12)) } }

export function coche() { // coche de choque: la goma, la carrocería, el volante y el palo con su chispa
  const o = new Obra(); o.de(...GOMA).torno([[15, 2], [18.6, 3], [19.4, 6.5], [18.6, 10], [15, 11]], 0, 0, 24); o.de('#dfe6f4', { metal: 1, rug: 0.15 }).torno([[18.2, 10], [18.4, 11.5], [16, 12.4]], 0, 0, 24)
  o.de('#ffffff', { rug: 0.16 }).con(new Matrix4().makeScale(1, 1, 0.95), (q) => q.torno([[16.6, 9], [16.8, 15], [15, 19.5], [11.5, 20.5], [10.5, 17], [0, 15]], 0, 0, 24)).frontal([[-13, 15], [13, 15], [10, 31], [6, 34], [-6, 34], [-10, 31]], -14.5, -10.5, { b: 1 })
  o.de('#2a2230', { rug: 0.6 }).torno([[10.6, 15.6], [10, 16], [0, 16]], 0, 0, 16); o.de(...ACERO).tubo([[7, 20, -12], [7, 46, -15]], 0.9, 5); o.de('#ffe9a8', { luz: 1.4 }).bola(7, 47, -15, 2.2, 8); return o.geometria()
}
export function malo() { // ???: capa, capucha echada hacia atrás para que se le vean los ojos y el saco
  const o = new Obra(), T = ['#2b2748', { rug: 0.5 }]; o.de(...T).torno([[25, 0], [24, 3], [19, 16], [15, 28], [15.5, 34]], 0, 0, 20)
  const M = new Matrix4().makeRotationX(-0.78).setPosition(0, 46, 0); o.con(M, (q) => { q.de('#332d58', { rug: 0.45 }).con(new Matrix4().makeRotationX(Math.PI / 2), (w) => w.torno([[0, -17], [9, -15.5], [15, -11], [18, -3], [17.6, 4], [15.5, 9], [13.6, 9.6]], 0, 0, 22)); q.de('#8fb0ff', { rug: 0.3, luz: 0.35 }).con(new Matrix4().makeRotationX(Math.PI / 2), (w) => w.torno([[15.6, 8.6], [15.9, 9.8], [14, 10.4], [13.4, 9.4]], 0, 0, 22)) })
  o.de('#b98a4a', { rug: 0.8 }).torno([[0, 1], [9, 2], [12, 8], [10.5, 16], [5, 22], [3, 25], [6, 29]], 21, 8, 14); o.de('#d3163c', { rug: 0.3 }).torno([[4.6, 22.4], [5.4, 23.6], [4.6, 24.8]], 21, 8, 10); return { geo: o.geometria(), cara: M }
}
export function pala() { // largo 62: la punta cae en x = 62
  const o = new Obra(), perfil = (a, b) => { const p = [], k = Math.asin((a - b) / 62); for (let i = 0; i <= 12; i++) { const t = Math.PI / 2 + k * -1 + (i / 12) * (Math.PI + 2 * k); p.push([Math.cos(t) * a, Math.sin(t) * a]) } for (let i = 0; i <= 10; i++) { const t = -Math.PI / 2 + k + (i / 10) * (Math.PI - 2 * k); p.push([62 + Math.cos(t) * b, Math.sin(t) * b]) } return p }
  o.de('#e01f45', { rug: 0.5 }).prisma(perfil(9, 6), 4, 13, { b: 1.4, suave: 0.3 }); o.de('#fff8ea', { rug: 0.18 }).prisma(perfil(7, 4.2), 12, 17.5, { b: 1.6, suave: 0.3 }); o.de(...ORO).torno([[5.2, 17], [5.2, 19.6], [3.6, 21], [0, 21.4]], 0, 0, 16); return o.geometria()
}
export function letra() { const o = new Obra(); o.de('#ffffff', { rug: 0.25, luz: 0.3 }).cara([-10, 0, 3], [10, 0, 3], [10, 25, -1], [-10, 25, -1], [0, 0.16, 0.99], [0, 0, 1, 1]); o.de('#c87a14', { rug: 0.3 }).cara([-10, 0, -3], [-10, 0, 3], [-10, 25, -1], [-10, 25, -5], [-1, 0, 0]).cara([10, 0, 3], [10, 0, -3], [10, 25, -5], [10, 25, -1], [1, 0, 0]); o.de('#fff0a8', { rug: 0.2, luz: 0.3 }).cara([-10, 25, -1], [10, 25, -1], [10, 25, -5], [-10, 25, -5], [0, 1, 0]); return o.geometria() }
// Disco con una cara encima (uv de 0 a 1), para los topes y los conductores
export const disco = () => { const o = new Obra(); o.de(...ORO).torno([[0.96, 0], [1, 0.06], [1, 0.2]], 0, 0, 28); o.de('#ffffff', { rug: 0.12, luz: 0.22 }).torno([[1, 0.2], [0, 0.2]], 0, 0, 28, { uvTapa: [0, 0, 1, 1] }); return o.geometria() }
export function carrete(A) { // rodillo de la tragaperras, tumbado sobre X, con un símbolo por premio
  const o = new Obra(), r = 15, n = 4; o.de('#ffffff', { rug: 0.3, luz: 0.35 })
  TIRA.forEach((k, s) => { const t = A[`s-${k}`]; for (let i = 0; i < n; i++) { const a = ((s + i / n) / TIRA.length) * TAU, b = ((s + (i + 1) / n) / TIRA.length) * TAU, p = (w, x) => [x, Math.cos(w) * r, Math.sin(w) * r], v = (q) => t[3] + (t[1] - t[3]) * q, na = [0, Math.cos(a), Math.sin(a)], nb = [0, Math.cos(b), Math.sin(b)]
    o.tri(p(a, -5.7), p(b, -5.7), p(b, 5.7), [na, nb, nb], [t[0], v(i / n)], [t[0], v((i + 1) / n)], [t[2], v((i + 1) / n)]).tri(p(a, -5.7), p(b, 5.7), p(a, 5.7), [na, nb, na], [t[0], v(i / n)], [t[2], v((i + 1) / n)], [t[2], v(i / n)]) } })
  return o.geometria()
}
export const moneda = (A) => { const o = new Obra(); for (const s of [1, -1]) o.de('#ffffff', { rug: 0.2, luz: 0.25 }).con(new Matrix4().makeRotationX(s > 0 ? 0 : Math.PI), (q) => q.torno([[8, 0], [8, 1], [0, 1]], 0, 0, 16, { uvTapa: A.moneda })); return o.geometria() }
export const guia = () => { const o = new Obra(); o.con(new Matrix4().makeRotationX(-0.95), (q) => { const f = (k) => [[0, 20 - 20 * k], [16 * k, 20 - 2 * k], [6.5 * k, 20 - 2 * k], [6.5 * k, 20 + 20 * k], [-6.5 * k, 20 + 20 * k], [-6.5 * k, 20 - 2 * k], [-16 * k, 20 - 2 * k]]; q.de('#0a3a2a', { rug: 0.4 }).frontal(f(1.22), -4, 0.5, { b: 0.8 }); q.de('#7dffc0', { rug: 0.3, luz: 1 }).frontal(f(1), 0.5, 4, { b: 1 }) }); return o.geometria() } // la flecha que dice dónde hay que darle

export function barco() { // el de los paseos por el río: casco blanco y azul, cabina, chimenea y banderines
  const o = new Obra(), casco = [[-27, -9], [-29, 0], [-27, 9], [12, 10], [23, 6], [31, 0], [23, -6], [12, -10]], K = ['#ff4d6d', '#ffd45a', '#3fe0a8', '#5ad1ff', '#ff9a3c']
  o.de('#c81d38', { rug: 0.3 }).prisma(casco.map(([x, z]) => [x * 0.94, z * 0.9]), -2, 3, { b: 0 }).de('#f7fbff', { rug: 0.22 }).prisma(casco, 3, 10, { b: 1 }).de('#1d62b8', { rug: 0.25 }).prisma(casco.map(([x, z]) => [x * 1.02, z * 1.03]), 9, 11.4, { b: 0.6 })
  o.de('#fffaf0', { rug: 0.3 }).caja(-7, 11, 0, 32, 9, 13).de('#ffd98a', { rug: 0.3, luz: 1 }); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) o.caja(-19 + i * 8, 13.4, s * 6.4, 4.6, 4.6, 0.8)
  o.de('#c81d38', { rug: 0.3 }).caja(-7, 20, 0, 36, 1.8, 16).de('#fffaf0', { rug: 0.3 }).caja(3, 21.8, 0, 10, 7, 9).de('#ffd98a', { luz: 1 }).caja(8.2, 24, 0, 0.8, 3.4, 7).de('#1d62b8', { rug: 0.3 }).caja(3, 28.8, 0, 12, 1.4, 11)
  o.de('#c81d38', { rug: 0.3 }).cilindro(-12, 0, 21.8, 33, 4, 3.6, 14, false).de('#fffaf0', { rug: 0.3 }).cilindro(-12, 0, 33, 36, 3.7, 3.7, 14, false).de('#1a1a26', { rug: 0.6 }).cilindro(-12, 0, 36, 38.5, 4, 4, 14)
  o.de(...ORO).tubo([[28, 9, 0], [27, 31, 0]], 0.7, 5).tubo([[-27, 9, 0], [-27, 30, 0]], 0.7, 5); for (let i = 0; i < 9; i++) { const u = (i + 0.5) / 9, x = 27 - 54 * u, h = 30.5 - Math.sin(u * Math.PI) * -9; o.de(K[i % 5], { rug: 0.5, luz: 0.35 }).tri([x - 2.3, h, 0.3], [x, h - 5.4, 0.3], [x + 2.3, h, 0.3]).tri([x + 2.3, h, -0.3], [x, h - 5.4, -0.3], [x - 2.3, h, -0.3]) }
  return o.geometria()
}
