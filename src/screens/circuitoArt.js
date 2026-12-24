import { COLOR } from '../carreras'
import { ANCHO, azar, BOX, enBoxes, H, partes, punto, trazado, W } from '../carrerasPista'
import { reno } from './hipodromoArt'

// Dibujo de las carreras de coches, vistas desde arriba en un lienzo de 360 x 400. El fondo se dibuja una vez y se guarda.
// Colores según el tiempo que haga: nieve [clara, media, oscura], luz de las farolas, copos, velo por encima [arriba, abajo] y viñeta
const TIEMPO = {
  noche: { nieve: ['#a9c1e8', '#89a5d6', '#6d89c2'], luz: 1, faros: true, copos: 46, viento: 0, borde: 'rgba(8,12,38,.5)' },
  dia: { nieve: ['#eef5ff', '#d5e4f8', '#b9cfee'], luz: 0, copos: 0, viento: 0, borde: 'rgba(40,70,130,.22)' },
  ventisca: { nieve: ['#c3cfe2', '#a7b7d2', '#8c9dbd'], luz: 0.7, faros: true, copos: 120, viento: 90, velo: ['rgba(225,234,248,.2)', 'rgba(190,204,228,.12)'], borde: 'rgba(30,40,70,.42)' },
  tarde: { nieve: ['#ffe0cf', '#eab9bd', '#a78cc4'], luz: 0.6, faros: true, copos: 16, viento: 0, velo: ['rgba(255,150,70,.2)', 'rgba(90,40,140,.22)'], borde: 'rgba(60,16,70,.42)' },
}
const N = 720

function pino(g, x, y, k, luces) {
  g.fillStyle = 'rgba(4,10,30,.35)'; g.beginPath(); g.ellipse(x + 5 * k, y + 5 * k, 12 * k, 9 * k, 0.6, 0, 7); g.fill()
  for (const [r, c] of [[12, '#0f3b2c'], [8.6, '#17543c'], [5.2, '#1f6e4d']]) {
    g.fillStyle = c; g.beginPath()
    for (let i = 0; i < 16; i++) { const a = (i * Math.PI) / 8 + r, q = (i % 2 ? r * 0.7 : r) * k; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q) }
    g.closePath(); g.fill()
    g.strokeStyle = 'rgba(235,245,255,.55)'; g.lineWidth = 0.9 * k; g.beginPath(); g.arc(x, y, r * k * 0.82, 3.3, 5.2); g.stroke()
  }
  if (luces) ['#ff5a6e', '#ffd45a', '#7fd3ff', '#ff9ad5', '#ffd45a'].forEach((c, i) => { const a = i * 1.35, q = (4 + (i % 3) * 2.4) * k; g.fillStyle = c; g.shadowColor = c; g.shadowBlur = 6; g.beginPath(); g.arc(x + Math.cos(a) * q, y + Math.sin(a) * q, 1.25 * k, 0, 7); g.fill(); g.shadowBlur = 0 })
  g.fillStyle = '#ffe27a'; g.beginPath(); g.arc(x, y, 1.9 * k, 0, 7); g.fill()
}
function casa(g, x, y, w, h, c, a) {
  g.save(); g.translate(x, y); g.rotate(a)
  g.fillStyle = 'rgba(4,10,30,.4)'; g.fillRect(-w / 2 + 4, -h / 2 + 4, w, h)
  g.fillStyle = c; g.fillRect(-w / 2, -h / 2, w, h)
  g.fillStyle = '#eef4ff'; g.fillRect(-w / 2, -h / 2, w, h * 0.46); g.fillStyle = '#c9d8f0'; g.fillRect(-w / 2, -h * 0.04, w, h * 0.46); g.fillStyle = '#fff'; g.fillRect(-w / 2 - 1, -1.6, w + 2, 3.2)
  g.fillStyle = '#8a3b2a'; g.fillRect(w * 0.2, -h * 0.36, 5, 5); g.restore()
}
function pinya(g, x, y, k) {
  const l = g.createRadialGradient(x, y, 3, x, y, 40 * k); l.addColorStop(0, 'rgba(255,214,90,.55)'); l.addColorStop(1, 'rgba(255,214,90,0)'); g.fillStyle = l; g.fillRect(x - 40 * k, y - 40 * k, 80 * k, 80 * k)
  g.save(); g.translate(x, y); g.scale(k, k)
  g.fillStyle = '#2f9a4f'; g.strokeStyle = '#17602c'; g.lineWidth = 1.2
  for (const a of [-0.75, 0.75, -0.38, 0.38, 0]) { g.save(); g.translate(0, -9); g.rotate(a); g.beginPath(); g.moveTo(-4, 0); g.quadraticCurveTo(-3, -10, 0, -17); g.quadraticCurveTo(3, -10, 4, 0); g.fill(); g.stroke(); g.restore() }
  g.fillStyle = '#ffc52e'; g.strokeStyle = '#a96c00'; g.lineWidth = 1.6; g.beginPath(); g.ellipse(0, 6, 12, 15.5, 0, 0, 7); g.fill(); g.stroke()
  g.save(); g.clip(); g.strokeStyle = '#d08a08'; g.lineWidth = 1.1; for (let i = -4; i < 5; i++) { g.beginPath(); g.moveTo(i * 6 - 14, -12); g.lineTo(i * 6 + 14, 24); g.moveTo(i * 6 + 14, -12); g.lineTo(i * 6 - 14, 24); g.stroke() } g.restore()
  g.restore()
}

// Un elfo mecánico visto desde arriba
function elfo(g, x, y, k = 1, color = '#2fa84f') {
  g.save(); g.translate(x, y); g.scale(k, k); g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(1, 1.6, 4.4, 3.6, 0, 0, 7); g.fill()
  g.fillStyle = color; g.beginPath(); g.ellipse(0, 0.6, 4.4, 3.4, 0, 0, 7); g.fill(); g.fillStyle = '#f3c9a5'; g.beginPath(); g.arc(0, 0, 2.7, 0, 7); g.fill()
  g.fillStyle = '#e0243a'; g.beginPath(); g.moveTo(-2.8, -0.2); g.quadraticCurveTo(0, -3.6, 5.2, -4.4); g.quadraticCurveTo(3.4, -1, 2.8, 0.2); g.closePath(); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(5.4, -4.4, 1.2, 0, 7); g.fill(); g.restore()
}

export function fondo(v, escala) {
  const c = document.createElement('canvas'); c.width = W * escala; c.height = H * escala
  const g = c.getContext('2d'), tr = trazado(v), T = TIEMPO[partes(v).amb], b = tr.boxes, r = azar(v * 99 + 5); g.scale(escala, escala)
  const nieve = g.createLinearGradient(0, 0, W * 0.5, H); T.nieve.forEach((x, i) => nieve.addColorStop(i / 2, x)); g.fillStyle = nieve; g.fillRect(0, 0, W, H)
  for (let i = 0; i < 70; i++) { const x = r() * W, y = r() * H, q = 14 + r() * 44; const l = g.createRadialGradient(x, y, 0, x, y, q); l.addColorStop(0, r() < 0.62 ? 'rgba(245,250,255,.34)' : 'rgba(50,80,150,.13)'); l.addColorStop(1, 'rgba(150,185,240,0)'); g.fillStyle = l; g.fillRect(x - q, y - q, q * 2, q * 2) }
  // a cuánto queda la pista, contando los boxes como parte de ella
  const cerca = tr.pts.filter((_, i) => i % 6 === 0); for (let u = BOX.entra; u <= BOX.vuelve; u += 12) cerca.push(punto(tr, u / tr.largo, 49 * b))
  const lejos = (x, y) => Math.min(...cerca.map((p) => Math.hypot(p.x - x, p.y - y)))
  const via = (ancho, color) => { g.strokeStyle = color; g.lineWidth = ancho; g.beginPath(); tr.pts.forEach((p) => g.lineTo(p.x, p.y)); g.closePath(); g.stroke() }
  const calle = (ancho, color, desde = BOX.entra + 4, hasta = BOX.vuelve - 4) => { g.strokeStyle = color; g.lineWidth = ancho; g.beginPath(); for (let u = desde; u <= hasta; u += 2) { const p = punto(tr, u / tr.largo, enBoxes(u, 0).w * BOX.calle * b); g.lineTo(p.x, p.y) } g.stroke() }
  g.lineJoin = 'round'
  // el sitio más despejado, para la piña gigante y el lago helado
  const huecos = []; for (let x = 24; x < W - 20; x += 6) for (let y = 24; y < H - 20; y += 6) huecos.push([lejos(x, y), x, y])
  huecos.sort((x, y) => y[0] - x[0])
  const pi = huecos[0], la = huecos.find((h) => Math.hypot(h[1] - pi[1], h[2] - pi[2]) > 92 && h[0] > 42)
  if (la) { const q = la[0] - 31; g.fillStyle = '#e6f1ff'; g.beginPath(); g.ellipse(la[1], la[2], q + 3, (q + 3) * 0.8, 0.3, 0, 7); g.fill(); const l = g.createLinearGradient(la[1] - q, la[2] - q, la[1] + q, la[2] + q); l.addColorStop(0, '#a9e2f7'); l.addColorStop(0.5, '#6cb8e2'); l.addColorStop(1, '#3f83bf'); g.fillStyle = l; g.beginPath(); g.ellipse(la[1], la[2], q, q * 0.8, 0.3, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(la[1] - q * 0.5, la[2] - 2); g.lineTo(la[1] - 2, la[2] + 3); g.lineTo(la[1] + 3, la[2] - q * 0.4); g.moveTo(la[1] - 2, la[2] + 3); g.lineTo(la[1] + q * 0.5, la[2] + 5); g.stroke() }
  // pista
  via(ANCHO + 15, 'rgba(6,14,40,.32)'); calle(34, 'rgba(6,14,40,.25)'); via(ANCHO + 10, '#e8f1ff'); calle(27, '#f4f8ff'); via(ANCHO + 6, '#f8fbff')
  // pianos rojos y blancos en las curvas
  for (let i = 0; i < N; i += 5) {
    const p = tr.pts[i]; if (Math.abs(p.c) < 0.2) continue
    const q = tr.pts[(i + 5) % N]
    for (const lado of [-1, 1]) { g.strokeStyle = (i / 5) % 2 ? '#e8243c' : '#fff'; g.lineWidth = 4.2; g.lineCap = 'butt'; const o = (lado * (ANCHO + 2)) / 2; g.beginPath(); g.moveTo(p.x - Math.sin(p.a) * o, p.y + Math.cos(p.a) * o); g.lineTo(q.x - Math.sin(q.a) * o, q.y + Math.cos(q.a) * o); g.stroke() }
  }
  via(ANCHO, '#30343f'); via(ANCHO - 5, '#3b404d'); via(ANCHO - 6.5, '#3a3e4a')
  via(24, 'rgba(18,20,28,.16)'); via(12, 'rgba(18,20,28,.2)')
  g.save(); for (let i = 0; i < 900; i++) { const p = punto(tr, r(), (r() - 0.5) * (ANCHO - 6)); g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.06)' : 'rgba(0,0,0,.14)'; g.fillRect(p.x, p.y, 1.1, 1.1) } g.restore()
  // salpicones de nieve pisada en los bordes
  for (let i = 0; i < (T.viento ? 260 : 90); i++) { const p = punto(tr, r(), (r() < 0.5 ? -1 : 1) * (ANCHO / 2 - r() * (T.viento ? 8 : 3))); g.fillStyle = 'rgba(240,247,255,.6)'; g.beginPath(); g.ellipse(p.x, p.y, 2 + r() * 5, 0.8 + r() * 1.5, p.a, 0, 7); g.fill() }
  // calle de boxes: el desvío, el muro que la separa de la recta y los cuatro garajes
  calle(19, '#4d5364'); calle(17, '#596074')
  g.setLineDash([5, 4]); calle(1, 'rgba(255,255,255,.55)', BOX.dentro, BOX.fuera); g.setLineDash([])
  { const e = [BOX.dentro + 2, BOX.fuera - 2].map((u) => punto(tr, u / tr.largo, 22.6 * b)); g.lineCap = 'round'; g.strokeStyle = '#1a1d26'; g.lineWidth = 3.4; g.beginPath(); g.moveTo(e[0].x, e[0].y); g.lineTo(e[1].x, e[1].y); g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 1.8; g.stroke(); g.setLineDash([5, 7]); g.strokeStyle = '#e8243c'; g.stroke(); g.setLineDash([]); g.lineCap = 'butt' }
  BOX.cajas.forEach((u, i) => {
    const p = punto(tr, u / tr.largo, 49 * b), t = punto(tr, u / tr.largo, 62 * b), ab = Math.sign(t.y - p.y) || 1
    g.fillStyle = '#6c7488'; g.fillRect(p.x - 16, p.y - 7, 32, 14); g.strokeStyle = '#ffd45a'; g.lineWidth = 1; g.strokeRect(p.x - 15.5, p.y - 11, 31, 18)
    g.fillStyle = 'rgba(4,10,30,.35)'; g.fillRect(t.x - 15, t.y - 5, 34, 14)
    g.fillStyle = ['#e8243c', '#2f7fe0', '#22a862', '#f5781f'][i]; g.fillRect(t.x - 17, t.y - 7, 34, 14)
    g.fillStyle = 'rgba(255,255,255,.9)'; for (let k = 0; k < 4; k++) g.fillRect(t.x - 17 + k * 9 + 2, t.y - ab * 7 - (ab > 0 ? 0 : 4), 4.5, 4)
    g.fillStyle = '#fff'; g.font = "400 10px 'Lilita', system-ui"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(['A', 'B', 'C', 'D'][i], t.x, t.y + ab * 2)
  })
  // flechas del sentido
  for (const s of [0.15, 0.37, 0.62, 0.85]) { const p = punto(tr, s); g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.strokeStyle = 'rgba(255,255,255,.2)'; g.lineWidth = 2.6; g.lineCap = 'round'; g.beginPath(); g.moveTo(-3, -5); g.lineTo(3, 0); g.lineTo(-3, 5); g.stroke(); g.restore() }
  // parrilla y meta
  for (let i = 0; i < 8; i++) { const p = punto(tr, -(12 + i * 15) / tr.largo, i % 2 ? 9.5 : -9.5); g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(4, -7); g.lineTo(13, -7); g.lineTo(13, 7); g.lineTo(4, 7); g.stroke(); g.restore() }
  { const p = punto(tr, 0); g.save(); g.translate(p.x, p.y); g.rotate(p.a); for (let i = 0; i < 3; i++) for (let j = 0; j < 10; j++) { g.fillStyle = (i + j) % 2 ? '#15161c' : '#fff'; g.fillRect(-1 + i * 3.6, -ANCHO / 2 + (j * ANCHO) / 10, 3.6, ANCHO / 10) } g.restore() }
  // farolas: un charco de luz a cada poco
  if (T.luz) {
    g.globalAlpha = T.luz; g.globalCompositeOperation = 'soft-light'
    for (let i = 0; i < 15; i++) { const p = punto(tr, (i + 0.4) / 15), l = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, 46); l.addColorStop(0, 'rgba(255,236,180,.8)'); l.addColorStop(1, 'rgba(255,226,150,0)'); g.fillStyle = l; g.fillRect(p.x - 46, p.y - 46, 92, 92) }
    g.globalCompositeOperation = 'source-over'
    for (let i = 0; i < 15; i++) { const p = punto(tr, (i + 0.4) / 15, -b * (ANCHO / 2 + 7)), l = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, 13); l.addColorStop(0, 'rgba(255,240,190,.95)'); l.addColorStop(0.25, 'rgba(255,214,110,.5)'); l.addColorStop(1, 'rgba(255,214,110,0)'); g.fillStyle = l; g.fillRect(p.x - 13, p.y - 13, 26, 26) }
    g.globalAlpha = 1
  }
  // la grada, al otro lado de la recta de meta, con su gente
  { const p = punto(tr, 6 / tr.largo, -b * (ANCHO / 2 + 16)); g.save(); g.translate(p.x, p.y); g.fillStyle = 'rgba(4,10,30,.35)'; g.fillRect(-57, -7, 120, 22); g.fillStyle = '#7a1020'; g.fillRect(-60, -10, 120, 20); g.strokeStyle = '#ffd45a'; g.lineWidth = 1.4; g.strokeRect(-60, -10, 120, 20)
    for (let f = 0; f < 3; f++) for (let k = 0; k < 22; k++) { const x = -55.5 + k * 5.25 + r(), y = -6 + f * 6.3; g.fillStyle = ['#ffd45a', '#fff', '#7fd3ff', '#ff9ad5', '#7dffb0', '#ff8a5a'][Math.floor(r() * 6)]; g.beginPath(); g.arc(x, y, 2.1, 0, 7); g.fill(); g.fillStyle = '#f3c9a5'; g.beginPath(); g.arc(x, y - 1.1, 1.25, 0, 7); g.fill() }
    g.restore() }
  if (pi[0] > 38) pinya(g, pi[1], pi[2] + 2, Math.min(1.25, (pi[0] - 24) / 22))
  // árboles y casas donde quepan
  const p0 = punto(tr, 6 / tr.largo, -b * (ANCHO / 2 + 16)), puesto = [[pi[1], pi[2], 30], ...(la ? [[la[1], la[2], la[0] - 24]] : []), ...[-50, -25, 0, 25, 50].map((d) => [p0.x + d, p0.y, 14])]
  const cabe = (x, y, q) => lejos(x, y) > ANCHO / 2 + 6 + q && !puesto.some((o) => Math.hypot(o[0] - x, o[1] - y) < o[2] + q)
  for (let i = 0; i < 260; i++) { const x = r() * W, y = r() * H, q = i < 30 ? 14 : 5 + r() * 5; if (!cabe(x, y, q)) continue; puesto.push([x, y, q * 0.92]); if (i < 30) casa(g, x, y, 23, 17, '#a5422f', (r() - 0.5) * 0.7); else pino(g, x, y, q / 10.5, r() < 0.45) }
  if (T.velo) { const l = g.createLinearGradient(0, 0, 0, H); T.velo.forEach((x, i) => l.addColorStop(i, x)); g.fillStyle = l; g.fillRect(0, 0, W, H) }
  return c
}

// Coche visto desde arriba, mirando a la derecha. Mide 26 x 15
export function coche(g, n, { rueda = 0, luz = false, turbo = 0, nieve = false } = {}) {
  const [c, o] = COLOR[n]
  if (luz) { const l = g.createLinearGradient(12, 0, 52, 0); l.addColorStop(0, 'rgba(255,246,200,.5)'); l.addColorStop(1, 'rgba(255,246,200,0)'); g.fillStyle = l; g.beginPath(); g.moveTo(12, -4); g.lineTo(52, -14); g.lineTo(52, 14); g.lineTo(12, 4); g.fill() }
  if (turbo) for (const [w, l, f] of [[6, 26, '#ff5a1e'], [4, 19, '#ffb02e'], [2.2, 12, '#fff6c8']]) { const q = l * (0.8 + 0.3 * Math.sin(turbo * 31 + w)); g.fillStyle = f; g.beginPath(); g.moveTo(-14, -w); g.quadraticCurveTo(-16 - q * 0.5, -w, -15 - q, 0); g.quadraticCurveTo(-16 - q * 0.5, w, -14, w); g.fill() }
  g.fillStyle = 'rgba(0,0,0,.4)'; g.beginPath(); g.roundRect(-13, -6, 28, 16, 5); g.fill()
  g.fillStyle = '#14151b'; for (const [x, y] of [[-9, -7.6], [-9, 7.6], [8.5, -7], [8.5, 7]]) { g.save(); g.translate(x, y); if (x > 0) g.rotate(rueda); g.beginPath(); g.roundRect(-3.8, -2.2, 7.6, 4.4, 1.5); g.fill(); g.restore() }
  g.fillStyle = o; g.beginPath(); g.roundRect(-15.4, -7.4, 4.2, 14.8, 1.4); g.fill(); g.beginPath(); g.roundRect(12.2, -7, 3.4, 14, 1.4); g.fill()
  g.fillStyle = c; g.strokeStyle = o; g.lineWidth = 1.1; g.beginPath(); g.moveTo(14.5, -2.6); g.quadraticCurveTo(6, -3.6, 3, -6.4); g.lineTo(-8, -6.6); g.quadraticCurveTo(-13, -5, -13, 0); g.quadraticCurveTo(-13, 5, -8, 6.6); g.lineTo(3, 6.4); g.quadraticCurveTo(6, 3.6, 14.5, 2.6); g.closePath(); g.fill(); g.stroke()
  g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(-11, -1.3, 24, 1.2)
  g.fillStyle = '#ff4a4a'; g.fillRect(-15.6, -5.5, 1.6, 2.6); g.fillRect(-15.6, 2.9, 1.6, 2.6)
  if (nieve) { g.fillStyle = '#fff'; g.beginPath(); for (const [x, y, q] of [[-9, -3, 6.5], [-2, 4, 7], [6, -2, 6.5], [-10, 5, 5], [1, -5, 6]]) { g.moveTo(x + q, y); g.arc(x, y, q, 0, 7) } g.fill() }
}

// Trineo visto desde arriba, mirando a la derecha: el de seguridad, con sus luces
function trineoSeguridad(g, reloj) {
  const a = Math.floor(reloj * 7) % 2
  for (const [on, y] of [[a, -5], [!a, 5]]) if (on) { const l = g.createRadialGradient(0, y, 0, 0, y, 34); l.addColorStop(0, 'rgba(255,170,30,.75)'); l.addColorStop(1, 'rgba(255,170,30,0)'); g.fillStyle = l; g.fillRect(-34, y - 34, 68, 68) }
  g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.roundRect(-15, -8, 34, 20, 6); g.fill()
  g.strokeStyle = '#ffd45a'; g.lineWidth = 2; for (const y of [-10, 10]) { g.beginPath(); g.moveTo(-15, y); g.lineTo(14, y); g.quadraticCurveTo(21, y, 20, y * 0.45); g.stroke() }
  g.fillStyle = '#c4162c'; g.strokeStyle = '#7a0a1a'; g.lineWidth = 1.2; g.beginPath(); g.roundRect(-16, -8, 32, 16, 6); g.fill(); g.stroke()
  g.fillStyle = '#6e3b1d'; g.beginPath(); g.ellipse(-8, 0, 7, 6.4, 0, 0, 7); g.fill(); g.fillStyle = '#2f9a4f'; g.fillRect(-12, -4, 5, 5); g.fillStyle = '#ffd45a'; g.fillRect(-7, 0, 5, 4)
  g.fillStyle = '#e0243a'; g.beginPath(); g.arc(8, 0, 4.6, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 1.6; g.stroke()
  for (const [on, y] of [[a, -5], [!a, 5]]) { g.fillStyle = on ? '#fff0b0' : '#a86000'; g.beginPath(); g.roundRect(-1.6, y - 3, 3.6, 6, 1.4); g.fill() }
}
// Papá Noel volando de lado, con dos renos delante
function papaNoel(g, reloj) {
  for (const [x, f] of [[62, 0], [40, 1.6]]) { g.save(); g.translate(x, 9 + Math.sin(reloj * 5 + f) * 1.5); g.scale(0.4, 0.4); reno(g, x > 50 ? 0 : 9, 1, reloj * 13 + f, 1, null, 0, true); g.restore() }
  g.strokeStyle = '#ffd45a'; g.lineWidth = 1; g.beginPath(); g.moveTo(12, -2); g.quadraticCurveTo(34, 4, 66, -4); g.stroke()
  g.fillStyle = '#c4162c'; g.strokeStyle = '#ffd45a'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(-18, -8); g.quadraticCurveTo(-13, 6, -10, 6); g.lineTo(10, 6); g.quadraticCurveTo(17, 5, 17, -5); g.quadraticCurveTo(8, 1, 0, -1); g.quadraticCurveTo(-10, -2, -18, -8); g.fill(); g.stroke()
  g.beginPath(); g.moveTo(-14, 10); g.lineTo(14, 10); g.quadraticCurveTo(22, 9, 20, 3); g.stroke()
  g.fillStyle = '#7a4a22'; g.beginPath(); g.ellipse(-8, -8, 8, 8, 0, 0, 7); g.fill()
  g.fillStyle = '#e0243a'; g.beginPath(); g.ellipse(5, -5, 6, 7, 0, 0, 7); g.fill(); g.fillStyle = '#f3c9a5'; g.beginPath(); g.arc(6, -13, 4, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(7, -10, 4, 3.4, 0, 0, 7); g.fill(); g.fillRect(1.6, -17.4, 9, 2.4); g.fillStyle = '#e0243a'; g.beginPath(); g.moveTo(2, -17); g.quadraticCurveTo(3, -24, -4, -21); g.quadraticCurveTo(4, -26, 10, -17); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(-4, -21, 1.8, 0, 7); g.fill()
}
function regalo(g, x, y, k, a) { g.save(); g.translate(x, y); g.rotate(a); g.scale(k, k); g.fillStyle = '#22a862'; g.fillRect(-6, -5, 12, 11); g.fillStyle = '#ffd45a'; g.fillRect(-1.4, -5, 2.8, 11); g.fillRect(-6, -1, 12, 2.4); g.beginPath(); g.ellipse(-3, -7, 3, 1.9, 0.5, 0, 7); g.ellipse(3, -7, 3, 1.9, -0.5, 0, 7); g.fill(); g.restore() }
function rueda(g, x, y, a) { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = '#14151b'; g.beginPath(); g.arc(0, 0, 4.6, 0, 7); g.fill(); g.fillStyle = '#c9d0de'; g.beginPath(); g.arc(0, 0, 2.2, 0, 7); g.fill(); g.fillStyle = '#14151b'; g.fillRect(-2.2, -0.5, 4.4, 1); g.restore() }

// Pinta la carrera. Guarda entre fotograma y fotograma por dónde va cada coche a lo ancho, el humo y las marcas del suelo
export function circuito({ v, escala, corren, caras }) {
  const tr = trazado(v), T = TIEMPO[partes(v).amb], b = tr.boxes, bg = fondo(v, Math.min(3.4, escala * 1.45)), lado = {}, humos = [], copos = Array.from({ length: 220 }, () => [Math.random() * W, Math.random() * H, 0.5 + Math.random() * 1.1, Math.random() * 6])
  let zoom = 2, cx = W / 2, cy = H / 2, antes = null, bufa = 0
  const parrilla = Object.fromEntries(corren.map((c, i) => [c.n, i]))
  corren.forEach((c, i) => { lado[c.n] = i % 2 ? 9.5 : -9.5 })
  // De la parrilla (cada uno en su cajón) a la carrera: los que salen detrás recuperan esos metros en los primeros segundos
  const s = (c, n, t) => { const atras = (12 + parrilla[n] * 15) / tr.largo; return c ? c.pos(n, t) * tr.vueltas - atras * Math.max(0, 1 - Math.max(0, t) / 9) ** 1.5 : -atras }
  const humo = (x, y, q, color, k = 1, sube = 0, corre = 14) => humos.push({ x, y, vx: (Math.random() - 0.5) * corre, vy: (Math.random() - 0.5) * corre - sube, q, vida: 1, k, color })
  return function pinta(g, t, c, reloj, quieto) {
    const dt = antes == null ? 0.016 : Math.min(0.05, Math.max(0, reloj - antes)); antes = reloj
    const S = Object.fromEntries(corren.map(({ n }) => [n, s(c, n, t)])), L = Object.fromEntries(corren.map(({ n }) => [n, c && t > 0 ? c.pasa(n, t) : null]))
    const box = {}; if (c) for (const { n } of corren) { const q = c.boxes[n]; if (q) { const u = (S[n] - q.vuelta) * tr.largo; if (u > BOX.entra && u < BOX.vuelve) box[n] = enBoxes(u, q.caja) } }
    const vivas = c && t > 0 ? c.cosas.filter((e) => t >= e.t && t < e.t + e.dura) : [], hay = (que) => vivas.find((e) => e.que === que), bicho = hay('reno')
    // sitio a lo ancho: por dentro en las curvas y empujándose si van a la par
    const lista = corren.map((x) => x.n).sort((x, y) => S[y] - S[x])
    if (t > 0) lista.forEach((n, i) => {
      const p = punto(tr, S[n]), roto = L[n]?.que === 'roto'; let quiere = Math.max(-1, Math.min(1, p.c * 1.6)) * 9 + Math.sin(S[n] * 23 + n * 2.1) * 5
      if (roto) quiere = -25 * b
      if (bicho) { const d = ((((bicho.s - S[n]) % 1) + 1) % 1) * tr.largo; if (d < 75) quiere = n % 2 ? 40 : -40 } // al reno, si no se frena, se le esquiva
      for (let j = 0; j < lista.length; j++) { if (j === i) continue; const m = lista[j], d = (S[m] - S[n]) * tr.largo; if (Math.abs(d) < 31 && !(box[m]?.w > 0.3)) { const hueco = 17 - Math.abs(lado[m] - lado[n]); if (hueco > 0) quiere += (lado[n] === lado[m] ? (n > m ? 1 : -1) : lado[n] > lado[m] ? 1 : -1) * hueco * 1.5 } }
      const tope = roto ? 25 : 14; if (box[n]?.w > 0.3) quiere = 14 * b
      lado[n] += (Math.max(-tope, Math.min(tope, quiere)) - lado[n]) * Math.min(1, dt * 3.4)
    })
    const P = Object.fromEntries(corren.map(({ n }) => { const q = box[n]; return [n, punto(tr, S[n], q ? lado[n] + (q.lado * b - lado[n]) * q.w : lado[n])] }))
    // cámara: cerca en la parrilla y en la llegada, entera durante la carrera, y de vez en cuando se acerca a lo que está pasando
    let z = 1, mx = W / 2, my = H / 2; const foco = !quieto && c && t > 0 ? c.focos.find((f) => t >= f.t && t < f.t + f.dura) : null, fn = foco && (foco.n || (foco.lider && lista[0]))
    if (t < 1.6) { z = 1.75; const p = punto(tr, -52 / tr.largo); mx = p.x; my = p.y } else if (c && t > c.gana - 2.6) { z = 1.8; const p = P[lista[0]], m = punto(tr, 0.01), q = Math.min(1, Math.max(0, (t - c.gana + 1.4) / 1.2)); mx = p.x + (m.x - p.x) * q; my = p.y + (m.y - p.y) * q } else if (foco) { z = 1.85; const p = fn ? P[fn] : punto(tr, foco.s); mx = p.x; my = p.y }
    if (quieto) { z = c && t > 0 ? 1 : z }
    const k = quieto ? 1 : Math.min(1, dt * (t > 1.6 && z === 1 ? 1.5 : 3.4)); zoom += (z - zoom) * k; cx += (mx - cx) * k; cy += (my - cy) * k
    const hw = W / 2 / zoom, hh = H / 2 / zoom, X = Math.max(hw, Math.min(W - hw, cx)), Y = Math.max(hh, Math.min(H - hh, cy))
    g.save(); g.scale(zoom, zoom); g.translate(hw - X, hh - Y); g.drawImage(bg, 0, 0, W, H)

    // el charco de ponche, con su vaso
    { const e = hay('ponche'); if (e) { const p = punto(tr, e.s), q = Math.min(1, (t - e.t) / 0.5) * Math.min(1, (e.t + e.dura - t) / 1.5); g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.scale(q, q); g.fillStyle = '#a3122e'; g.beginPath(); for (const [x, y, w, h] of [[0, 0, 13, 16], [9, -8, 9, 8], [-8, 9, 10, 8], [7, 11, 6, 5]]) { g.moveTo(x + w, y); g.ellipse(x, y, w, h, 0, 0, 7) } g.fill(); g.fillStyle = 'rgba(255,150,170,.75)'; g.beginPath(); g.ellipse(-4, -6, 5, 2.4, -0.5, 0, 7); g.ellipse(6, 5, 3, 1.5, -0.5, 0, 7); g.fill(); for (const [x, y] of [[-6, 4], [5, -9], [2, 11]]) { g.fillStyle = '#ffa53a'; g.beginPath(); g.arc(x, y, 2.6, 0, 7); g.fill(); g.strokeStyle = '#fff0c0'; g.lineWidth = 0.7; g.stroke() } g.restore(); g.font = '15px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.globalAlpha = Math.max(0, q); g.fillText('🍷', p.x + 15, p.y - 15); g.globalAlpha = 1 } }
    // los elfos de boxes: esperan junto a su garaje y se lanzan a por el coche que llega
    BOX.cajas.forEach((u, i) => {
      const n = corren.map((x) => x.n).find((m) => c?.boxes[m]?.caja === i && t > c.boxes[m].t - 1.3 && t < c.boxes[m].fin + 0.4), q = n && c.boxes[n], ida = q ? Math.min(1, Math.max(0, (t - q.t + 1.1) / 0.7)) * (t > q.fin ? Math.max(0, 1 - (t - q.fin) / 0.4) : 1) : 0, p = punto(tr, u / tr.largo, BOX.caja * b)
      const casaY = b * (Math.cos(p.a) > 0 ? 1 : -1)
      ;[[-10, -14], [9, -14], [-10, 14], [9, 14]].forEach(([x, y], j) => {
        const trabaja = ida > 0.95 && t < (q?.fin || 0), ex = p.x - 10 + j * 6.6 + (x * 1.05 - (-10 + j * 6.6)) * ida, ey = p.y + casaY * 11 * (1 - ida) + y * ida
        if (q?.mal && j === 3 && ida > 0.9) return // el que persigue la rueda
        elfo(g, ex + (trabaja ? Math.sin(reloj * 22 + j) * 1.3 : 0), ey + (trabaja ? Math.cos(reloj * 19 + j * 2) * 1.1 : Math.sin(reloj * 3 + j + i) * 0.5), 0.95, j % 2 ? '#2fa84f' : '#1f7fc0')
        if (trabaja && !quieto && Math.random() < 0.16) humo(ex, ey, 1.3, '#ffd45a', 3.4, 0, 60)
      })
    })
    // humo por debajo de los coches
    for (let i = humos.length - 1; i >= 0; i--) { const p = humos[i]; p.vida -= dt * p.k; if (p.vida <= 0) { humos.splice(i, 1); continue } p.x += p.vx * dt; p.y += p.vy * dt; g.globalAlpha = p.vida * 0.55; g.fillStyle = p.color; g.beginPath(); g.arc(p.x, p.y, p.q * (1.7 - p.vida), 0, 7); g.fill() }
    g.globalAlpha = 1
    const dibuja = [...lista].reverse()
    for (const n of dibuja) {
      const p = P[n], l = L[n], que = l?.que, roto = que === 'roto'; let giro = p.a + (t > 0 && que !== 'boxes' ? Math.sin(reloj * 9 + n * 3) * 0.035 : 0), tx = 0
      if (que === 'trompo') { const u = (t - l.t) / l.dura; giro += (1 - (1 - u) ** 2) * Math.PI * 4 }
      if (que === 'bola') giro += Math.sin(Math.min(1, (t - l.t) / 0.5) * Math.PI) * 0.9
      if (que === 'pincha') { giro += Math.sin(reloj * 26) * 0.16; tx = Math.sin(reloj * 40) * 0.8 }
      if (!quieto) {
        const at = (d) => [p.x - Math.cos(p.a) * d, p.y - Math.sin(p.a) * d]
        if ((que === 'trompo' || que === 'pincha') && Math.random() < 0.6) humo(p.x, p.y, 5, '#e6e9f2', 1.1)
        if (que === 'pincha' && Math.random() < 0.5) humo(p.x, p.y, 1.4, '#ffc62e', 2.4)
        if (que === 'turbo' && Math.random() < 0.7) humo(...at(24), 3, Math.random() < 0.5 ? '#ff8a2e' : '#ffd45a', 2)
        if (roto && Math.random() < 0.35) humo(p.x - Math.cos(p.a) * 6, p.y, 6, Math.random() < 0.25 ? '#ff7a2e' : '#4a4d5a', 0.55, 13)
        if (que === 'bola' && t - l.t < 0.25) for (let i = 0; i < 5; i++) humo(p.x, p.y, 5, '#fff', 1.1, 0, 130)
        if (t > 0 && t < 1.8 && Math.random() < 0.5) humo(...at(13), 4.5, '#dfe6f5', 1.3)
        if (t > 2 && t < (c?.llega[n] || 0) && que !== 'boxes' && Math.random() < 0.13) humo(...at(14), 2.6, '#f2f7ff', 1.9)
      }
      g.save(); g.translate(p.x + tx, p.y); g.rotate(giro); g.scale(1.22, 1.22); coche(g, n, { rueda: Math.max(-0.5, Math.min(0.5, p.c * 1.2)), luz: T.faros && !roto, turbo: que === 'turbo' ? reloj : 0, nieve: que === 'bola' }); g.restore()
    }
    // el trineo de seguridad, delante de todos
    { const e = hay('trineo'); if (e) { const u = t - e.t, p = punto(tr, S[lista[0]] + (40 + Math.max(0, u - e.dura + 0.8) * 90) / tr.largo); g.save(); g.globalAlpha = Math.min(1, u / 0.4, (e.dura - u) / 0.5); g.translate(p.x, p.y); g.rotate(p.a); trineoSeguridad(g, reloj); g.restore() } }
    // las caras, siempre derechas y por encima
    for (const n of dibuja) {
      const p = P[n], q = 7.6, im = caras[n]
      g.beginPath(); g.arc(p.x, p.y - 1, q + 1.5, 0, 7); g.fillStyle = COLOR[n][0]; g.fill(); g.lineWidth = 0.8; g.strokeStyle = COLOR[n][1]; g.stroke()
      g.save(); g.beginPath(); g.arc(p.x, p.y - 1, q, 0, 7); g.clip(); g.fillStyle = '#fff3e0'; g.fillRect(p.x - q, p.y - 1 - q, q * 2, q * 2); if (im?.complete && im.naturalWidth) g.drawImage(im, p.x - q * 1.42, p.y - 1 - q * 1.48, q * 2.84, q * 2.84); g.restore()
    }
    // el cronómetro de la parada y, si sale mal, la rueda que se escapa con su elfo detrás
    if (c) for (const { n } of corren) {
      const q = c.boxes[n]; if (!q || t < q.t || t > q.fin + 1.2) continue
      const p = punto(tr, BOX.cajas[q.caja] / tr.largo, BOX.caja * b), ab = b * (Math.cos(p.a) > 0 ? 1 : -1), y = p.y + ab * 24, fin = t >= q.fin, txt = Math.min(q.dura, t - q.t).toFixed(1).replace('.', ',')
      if (q.mal && !fin) { const w = (t - q.t) / q.dura, r = Math.sin(w * Math.PI), x = p.x + 12 + r * 44, yy = p.y + ab * (10 + Math.sin(w * Math.PI) * 26); rueda(g, x, yy, reloj * 9); elfo(g, x - (w < 0.5 ? 12 : -10), yy + Math.sin(reloj * 14) * 1.5, 0.95) }
      g.fillStyle = fin ? (q.mal ? '#c4162c' : '#1f9a50') : 'rgba(10,16,44,.88)'; g.beginPath(); g.roundRect(p.x - 13, y - 7.5, 26, 15, 6); g.fill(); g.fillStyle = '#fff'; g.font = "400 12px 'Lilita', system-ui"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, p.x, y + 0.5)
    }
    // un reno que cruza y se queda mirando
    { const e = hay('reno'); if (e) { const u = t - e.t, p = punto(tr, e.s), ida = u < 1 ? -70 * (1 - u) : u < 2.5 ? 0 : (u - 2.5) * 78, anda = u < 1 || u > 2.5; g.save(); g.translate(p.x, p.y); const de = Math.abs(Math.cos(p.a)) > 0.7 ? [0, 1] : [1, 0]; g.translate(ida * de[0], ida * de[1] + 14); g.scale(0.62, 0.62); reno(g, 9, 5, anda ? reloj * 12 : reloj * 1.6, anda ? 1 : 0.07, null, 0, true); g.restore(); if (!anda) { g.font = "400 15px 'Lilita', system-ui"; g.textAlign = 'center'; g.fillStyle = '#fff'; g.strokeStyle = '#17110a'; g.lineWidth = 3; g.strokeText('¿?', p.x + 30, p.y - 22); g.fillText('¿?', p.x + 30, p.y - 22) } } }
    // la bola de nieve que baja rodando a por alguien
    { const e = hay('bola'); if (e) { const u = (t - e.t) / e.dura, p = P[e.n], fx = p.x - W / 2, fy = p.y - H / 2, m = Math.hypot(fx, fy) || 1, d = (1 - u) * 190, x = p.x + (fx / m) * d, y = p.y + (fy / m) * d, q = 8 + u * 11; g.fillStyle = 'rgba(4,10,30,.35)'; g.beginPath(); g.ellipse(x + 5, y + 7, q, q * 0.8, 0, 0, 7); g.fill(); const l = g.createRadialGradient(x - q * 0.4, y - q * 0.4, 1, x, y, q); l.addColorStop(0, '#fff'); l.addColorStop(1, '#a9bfe4'); g.fillStyle = l; g.beginPath(); g.arc(x, y, q, 0, 7); g.fill(); g.strokeStyle = '#8099c8'; g.lineWidth = 1.2; for (const o of [0, 2.1, 4.2]) { g.beginPath(); g.arc(x, y, q * 0.62, reloj * 9 + o, reloj * 9 + o + 1.1); g.stroke() } if (!quieto && Math.random() < 0.8) humo(x, y, 5, '#fff', 1.6) } }
    // Papá Noel pasa volando y suelta un regalo, que es un turbo
    { const e = hay('turbo'); if (e) { const u = (t - e.t) / e.dura, p = P[e.n], x = p.x - 190 + u * 1.55 * 190, y = p.y - 46 - Math.sin(u * 3) * 6; g.fillStyle = 'rgba(4,10,30,.22)'; g.beginPath(); g.ellipse(x + 26, p.y + 26, 52, 8, 0, 0, 7); g.fill(); g.save(); g.translate(x, y); g.scale(1.1, 1.1); papaNoel(g, reloj); g.restore(); if (u > 0.62) { const q = (u - 0.62) / 0.38; regalo(g, p.x, p.y - 46 * (1 - q * q), 1.5 - q * 0.6, reloj * 6) } } }
    g.restore()

    // copos, y la ventisca cuando cae la grande
    const e = hay('ventisca'), quiereBufa = e && t < e.t + e.dura - 1.2 ? 1 : 0; bufa += (quiereBufa - bufa) * Math.min(1, dt * 1.6)
    if (bufa > 0.02) { g.fillStyle = `rgba(228,237,250,${0.5 * bufa})`; g.fillRect(0, 0, W, H) }
    const cuantos = Math.round(T.copos + (220 - T.copos) * bufa), viento = T.viento + bufa * 330
    if (!quieto && cuantos) { g.fillStyle = T.faros || bufa > 0.3 ? 'rgba(255,255,255,.8)' : 'rgba(255,255,255,.95)'; g.beginPath(); for (let i = 0; i < cuantos; i++) { const f = copos[i]; f[1] += dt * (26 + bufa * 120) * f[2]; f[0] += Math.sin(reloj + f[3]) * dt * 9 - dt * viento * f[2]; if (f[1] > H) { f[1] = -3; f[0] = Math.random() * W } if (f[0] < -4) f[0] = W + 3; g.moveTo(f[0] + f[2], f[1]); g.ellipse(f[0], f[1], f[2] * (1 + bufa * 2.5), f[2], -0.4 * bufa, 0, 7) } g.fill() }
    const o = g.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.74); o.addColorStop(0, 'rgba(8,12,38,0)'); o.addColorStop(1, T.borde); g.fillStyle = o; g.fillRect(0, 0, W, H)
  }
}
