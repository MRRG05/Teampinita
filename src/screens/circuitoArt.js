import { azar, COLOR, VUELTAS } from '../carreras'

// Circuito de coches visto desde arriba, de noche y nevado. Medidas en un lienzo de 360 x 400; el fondo se dibuja una vez y se guarda.
export const W = 360, H = 400
const ANCHO = 43 // de la pista
// Puntos por los que pasa cada circuito, en el sentido de la marcha. El primero es la línea de meta.
const TRAZOS = [
  [[186, 356], [92, 356], [40, 318], [50, 250], [118, 224], [112, 168], [46, 132], [58, 62], [134, 42], [186, 92], [240, 42], [312, 66], [322, 150], [258, 196], [250, 248], [318, 284], [298, 350]],
  [[180, 40], [276, 42], [322, 88], [300, 150], [222, 152], [196, 200], [246, 236], [318, 246], [320, 326], [252, 358], [186, 306], [122, 356], [48, 338], [38, 262], [100, 214], [98, 156], [38, 118], [68, 50]],
  [[38, 214], [38, 110], [90, 44], [180, 42], [272, 44], [322, 104], [296, 170], [216, 184], [184, 232], [232, 276], [306, 272], [326, 326], [270, 360], [160, 358], [76, 354], [38, 300]],
]
const N = 720
const hechos = {}
export function trazado(v) {
  if (hechos[v]) return hechos[v]
  const P = TRAZOS[v], fino = []
  for (let i = 0; i < P.length; i++) {
    const [a, b, c, d] = [-1, 0, 1, 2].map((k) => P[(i + k + P.length) % P.length])
    for (let k = 0; k < 60; k++) { const t = k / 60, f = (x) => 0.5 * (2 * b[x] + (c[x] - a[x]) * t + (2 * a[x] - 5 * b[x] + 4 * c[x] - d[x]) * t * t + (3 * b[x] - a[x] - 3 * c[x] + d[x]) * t ** 3); fino.push([f(0), f(1)]) }
  }
  const L = [0]; for (let i = 1; i <= fino.length; i++) { const p = fino[i % fino.length], q = fino[i - 1]; L.push(L[i - 1] + Math.hypot(p[0] - q[0], p[1] - q[1])) }
  const largo = L[fino.length], pts = []
  for (let i = 0, j = 0; i < N; i++) { const s = (largo * i) / N; while (L[j + 1] < s) j++; const k = (s - L[j]) / (L[j + 1] - L[j]), p = fino[j], q = fino[(j + 1) % fino.length]; pts.push({ x: p[0] + (q[0] - p[0]) * k, y: p[1] + (q[1] - p[1]) * k }) }
  // se liman las curvas muy cerradas: por dentro no puede doblar más de lo que mide media pista
  for (let k = 0; k < 340; k++) { const o = pts.map((p) => ({ ...p })); pts.forEach((p, i) => { const a = o[(i + N - 1) % N], b = o[(i + 1) % N]; p.x += (a.x + b.x - 2 * o[i].x) * 0.25; p.y += (a.y + b.y - 2 * o[i].y) * 0.25 }) }
  pts.forEach((p, i) => { const a = pts[(i + N - 4) % N], b = pts[(i + 4) % N]; p.a = Math.atan2(b.y - a.y, b.x - a.x) })
  pts.forEach((p, i) => { let d = pts[(i + 14) % N].a - pts[(i + N - 14) % N].a; d = Math.atan2(Math.sin(d), Math.cos(d)); p.c = d })
  return (hechos[v] = { pts, largo })
}
// Punto a s vueltas de la meta y a lado unidades del centro (positivo, a la derecha)
export function punto(tr, s, lado = 0) {
  const u = (((s % 1) + 1) % 1) * N, i = Math.floor(u), k = u - i, p = tr.pts[i], q = tr.pts[(i + 1) % N]
  const a = p.a + Math.atan2(Math.sin(q.a - p.a), Math.cos(q.a - p.a)) * k
  return { x: p.x + (q.x - p.x) * k - Math.sin(a) * lado, y: p.y + (q.y - p.y) * k + Math.cos(a) * lado, a, c: p.c }
}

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

export function fondo(v, escala) {
  const c = document.createElement('canvas'); c.width = W * escala; c.height = H * escala
  const g = c.getContext('2d'), tr = trazado(v), r = azar(v * 99 + 5); g.scale(escala, escala)
  const nieve = g.createLinearGradient(0, 0, W * 0.5, H); nieve.addColorStop(0, '#a9c1e8'); nieve.addColorStop(0.5, '#89a5d6'); nieve.addColorStop(1, '#6d89c2'); g.fillStyle = nieve; g.fillRect(0, 0, W, H)
  for (let i = 0; i < 70; i++) { const x = r() * W, y = r() * H, q = 14 + r() * 44; const l = g.createRadialGradient(x, y, 0, x, y, q); l.addColorStop(0, r() < 0.62 ? 'rgba(240,247,255,.34)' : 'rgba(50,80,150,.16)'); l.addColorStop(1, 'rgba(150,185,240,0)'); g.fillStyle = l; g.fillRect(x - q, y - q, q * 2, q * 2) }
  const lejos = (x, y) => Math.min(...tr.pts.filter((_, i) => i % 6 === 0).map((p) => Math.hypot(p.x - x, p.y - y)))
  const via = (ancho, color, dash = [], off = 0) => { g.strokeStyle = color; g.lineWidth = ancho; g.setLineDash(dash); g.lineDashOffset = off; g.beginPath(); tr.pts.forEach((p) => g.lineTo(p.x, p.y)); g.closePath(); g.stroke(); g.setLineDash([]) }
  g.lineJoin = 'round'
  // el sitio más despejado, para la piña gigante y el lago helado
  const huecos = []; for (let x = 24; x < W - 20; x += 6) for (let y = 24; y < H - 20; y += 6) huecos.push([lejos(x, y), x, y])
  huecos.sort((a, b) => b[0] - a[0])
  // la grada, junto a la meta, donde no pise otra parte de la pista
  let grada = null
  for (const s of [-0.03, 0.05, -0.08]) for (const lado of [1, -1]) { const m = punto(tr, s, lado * (ANCHO / 2 + 21)), e = [-46, -23, 0, 23, 46].map((d) => [m.x + Math.cos(m.a) * d, m.y + Math.sin(m.a) * d]); if (!grada && e.every(([x, y]) => x > 8 && x < W - 8 && y > 14 && y < H - 14 && lejos(x, y) > ANCHO / 2 + 15)) grada = m }
  const ocupa = grada ? [-34, 0, 34].map((d) => [grada.x + Math.cos(grada.a) * d, grada.y + Math.sin(grada.a) * d, 20]) : []
  const libre = (h, q) => ocupa.every((o) => Math.hypot(o[0] - h[1], o[1] - h[2]) > o[2] + q)
  const pi = huecos.find((h) => libre(h, 22)) || huecos[0], la = huecos.find((h) => libre(h, h[0] - 32) && Math.hypot(h[1] - pi[1], h[2] - pi[2]) > 95 && h[0] > 44)
  if (la) { const q = la[0] - 32; g.fillStyle = '#dcecff'; g.beginPath(); g.ellipse(la[1], la[2], q + 3, (q + 3) * 0.8, 0.3, 0, 7); g.fill(); const l = g.createLinearGradient(la[1] - q, la[2] - q, la[1] + q, la[2] + q); l.addColorStop(0, '#a9e2f7'); l.addColorStop(0.5, '#6cb8e2'); l.addColorStop(1, '#3f83bf'); g.fillStyle = l; g.beginPath(); g.ellipse(la[1], la[2], q, q * 0.8, 0.3, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(la[1] - q * 0.5, la[2] - 2); g.lineTo(la[1] - 2, la[2] + 3); g.lineTo(la[1] + 3, la[2] - q * 0.4); g.moveTo(la[1] - 2, la[2] + 3); g.lineTo(la[1] + q * 0.5, la[2] + 5); g.stroke() }
  // pista
  via(ANCHO + 15, 'rgba(6,14,40,.38)'); via(ANCHO + 10, '#e8f1ff'); via(ANCHO + 6, '#f8fbff')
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
  for (let i = 0; i < 90; i++) { const p = punto(tr, r(), (r() < 0.5 ? -1 : 1) * (ANCHO / 2 - r() * 3)); g.fillStyle = 'rgba(240,247,255,.6)'; g.beginPath(); g.ellipse(p.x, p.y, 2 + r() * 5, 0.8 + r() * 1.5, p.a, 0, 7); g.fill() }
  // flechas del sentido
  for (const s of [0.12, 0.37, 0.62, 0.87]) { const p = punto(tr, s); g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.strokeStyle = 'rgba(255,255,255,.2)'; g.lineWidth = 2.6; g.lineCap = 'round'; g.beginPath(); g.moveTo(-3, -5); g.lineTo(3, 0); g.lineTo(-3, 5); g.stroke(); g.restore() }
  // parrilla y meta
  for (let i = 0; i < 8; i++) { const p = punto(tr, -(12 + i * 15) / tr.largo, i % 2 ? 9.5 : -9.5); g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(4, -7); g.lineTo(13, -7); g.lineTo(13, 7); g.lineTo(4, 7); g.stroke(); g.restore() }
  { const p = punto(tr, 0); g.save(); g.translate(p.x, p.y); g.rotate(p.a); for (let i = 0; i < 3; i++) for (let j = 0; j < 10; j++) { g.fillStyle = (i + j) % 2 ? '#15161c' : '#fff'; g.fillRect(-1 + i * 3.6, -ANCHO / 2 + (j * ANCHO) / 10, 3.6, ANCHO / 10) } g.restore() }
  // farolas: un charco de luz a cada poco
  g.globalCompositeOperation = 'soft-light'
  for (let i = 0; i < 15; i++) { const p = punto(tr, (i + 0.4) / 15), l = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, 46); l.addColorStop(0, 'rgba(255,236,180,.8)'); l.addColorStop(1, 'rgba(255,226,150,0)'); g.fillStyle = l; g.fillRect(p.x - 46, p.y - 46, 92, 92) }
  g.globalCompositeOperation = 'source-over'
  for (let i = 0; i < 15; i++) { const p = punto(tr, (i + 0.4) / 15, (i % 2 ? 1 : -1) * (ANCHO / 2 + 7)), l = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, 13); l.addColorStop(0, 'rgba(255,240,190,.95)'); l.addColorStop(0.25, 'rgba(255,214,110,.5)'); l.addColorStop(1, 'rgba(255,214,110,0)'); g.fillStyle = l; g.fillRect(p.x - 13, p.y - 13, 26, 26) }
  // grada junto a la meta, con su gente
  if (grada) {
    g.save(); g.translate(grada.x, grada.y); g.rotate(grada.a); g.fillStyle = 'rgba(4,10,30,.4)'; g.fillRect(-43, -9, 92, 26); g.fillStyle = '#7a1020'; g.fillRect(-46, -12, 92, 24); g.strokeStyle = '#ffd45a'; g.lineWidth = 1.4; g.strokeRect(-46, -12, 92, 24)
    for (let f = 0; f < 3; f++) for (let k = 0; k < 17; k++) { g.fillStyle = ['#ffd45a', '#fff', '#7fd3ff', '#ff9ad5', '#7dffb0', '#ff8a5a'][Math.floor(r() * 6)]; g.beginPath(); g.arc(-42 + k * 5.25 + r(), -7.5 + f * 7.4, 2.1, 0, 7); g.fill(); g.fillStyle = '#f3c9a5'; g.beginPath(); g.arc(-42 + k * 5.25 + r(), -8.6 + f * 7.4, 1.25, 0, 7); g.fill() }
    g.restore()
  }
  pinya(g, pi[1], pi[2] + 2, Math.min(1.25, (pi[0] - 24) / 22))
  // árboles y casas donde quepan
  const puesto = [[pi[1], pi[2], 30], ...(la ? [[la[1], la[2], la[0] - 24]] : []), ...ocupa]
  const cabe = (x, y, q) => lejos(x, y) > ANCHO / 2 + 6 + q && !puesto.some((o) => Math.hypot(o[0] - x, o[1] - y) < o[2] + q)
  for (let i = 0; i < 260; i++) { const x = r() * W, y = r() * H, q = i < 30 ? 14 : 5 + r() * 5; if (!cabe(x, y, q)) continue; puesto.push([x, y, q * 0.92]); if (i < 30) casa(g, x, y, 23, 17, '#a5422f', (r() - 0.5) * 0.7); else pino(g, x, y, q / 10.5, r() < 0.45) }
  return c
}

// Coche visto desde arriba, mirando a la derecha. Mide 26 x 15
export function coche(g, n, { rueda = 0, luz = true } = {}) {
  const [c, o] = COLOR[n]
  if (luz) { const l = g.createLinearGradient(12, 0, 52, 0); l.addColorStop(0, 'rgba(255,246,200,.5)'); l.addColorStop(1, 'rgba(255,246,200,0)'); g.fillStyle = l; g.beginPath(); g.moveTo(12, -4); g.lineTo(52, -14); g.lineTo(52, 14); g.lineTo(12, 4); g.fill() }
  g.fillStyle = 'rgba(0,0,0,.4)'; g.beginPath(); g.roundRect(-13, -6, 28, 16, 5); g.fill()
  g.fillStyle = '#14151b'; for (const [x, y] of [[-9, -7.6], [-9, 7.6], [8.5, -7], [8.5, 7]]) { g.save(); g.translate(x, y); if (x > 0) g.rotate(rueda); g.beginPath(); g.roundRect(-3.8, -2.2, 7.6, 4.4, 1.5); g.fill(); g.restore() }
  g.fillStyle = o; g.beginPath(); g.roundRect(-15.4, -7.4, 4.2, 14.8, 1.4); g.fill(); g.beginPath(); g.roundRect(12.2, -7, 3.4, 14, 1.4); g.fill()
  g.fillStyle = c; g.strokeStyle = o; g.lineWidth = 1.1; g.beginPath(); g.moveTo(14.5, -2.6); g.quadraticCurveTo(6, -3.6, 3, -6.4); g.lineTo(-8, -6.6); g.quadraticCurveTo(-13, -5, -13, 0); g.quadraticCurveTo(-13, 5, -8, 6.6); g.lineTo(3, 6.4); g.quadraticCurveTo(6, 3.6, 14.5, 2.6); g.closePath(); g.fill(); g.stroke()
  g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(-11, -1.3, 24, 1.2)
  g.fillStyle = '#ff4a4a'; g.fillRect(-15.6, -5.5, 1.6, 2.6); g.fillRect(-15.6, 2.9, 1.6, 2.6)
}

// Pinta la carrera. Guarda entre fotograma y fotograma por dónde va cada coche a lo ancho, el humo y las marcas del suelo
export function circuito({ v, escala, corren, caras }) {
  const tr = trazado(v), bg = fondo(v, Math.min(3.4, escala * 1.45)), lado = {}, partes = [], copos = Array.from({ length: 46 }, () => [Math.random() * W, Math.random() * H, 0.5 + Math.random() * 1.1, Math.random() * 6])
  let zoom = 2, cx = W / 2, cy = H / 2, antes = null
  const parrilla = Object.fromEntries(corren.map((c, i) => [c.n, i]))
  corren.forEach((c, i) => { lado[c.n] = i % 2 ? 9.5 : -9.5 })
  // De la parrilla (cada uno en su cajón) a la carrera: los que salen detrás recuperan esos metros en los primeros segundos
  const s = (c, n, t) => { const atras = (12 + parrilla[n] * 15) / tr.largo; return c ? c.pos(n, t) * VUELTAS - atras * Math.max(0, 1 - Math.max(0, t) / 9) ** 1.5 : -atras }
  const humo = (x, y, q, color, k = 1, sube = 0) => partes.push({ x, y, vx: (Math.random() - 0.5) * 14, vy: (Math.random() - 0.5) * 14 - sube, q, vida: 1, k, color })
  return function pinta(g, t, c, reloj, quieto) {
    const dt = antes == null ? 0.016 : Math.min(0.05, Math.max(0, reloj - antes)); antes = reloj
    const S = Object.fromEntries(corren.map(({ n }) => [n, s(c, n, t)]))
    // sitio a lo ancho: por dentro en las curvas y empujándose si van a la par
    const lista = corren.map((x) => x.n).sort((a, b) => S[b] - S[a])
    if (t > 0) lista.forEach((n, i) => {
      const p = punto(tr, S[n]); let quiere = Math.max(-1, Math.min(1, p.c * 1.6)) * 9 + Math.sin(S[n] * 23 + n * 2.1) * 5
      if (c?.lios[n]?.que === 'roto' && t > c.lios[n].t) quiere = 25
      for (let j = 0; j < lista.length; j++) { if (j === i) continue; const m = lista[j], d = (S[m] - S[n]) * tr.largo; if (Math.abs(d) < 31) { const hueco = 17 - Math.abs(lado[m] - lado[n]); if (hueco > 0) quiere += (lado[n] === lado[m] ? (n > m ? 1 : -1) : lado[n] > lado[m] ? 1 : -1) * hueco * 1.5 } }
      const tope = c?.lios[n]?.que === 'roto' && t > c.lios[n].t ? 25 : 14
      lado[n] += (Math.max(-tope, Math.min(tope, quiere)) - lado[n]) * Math.min(1, dt * 3.4)
    })
    const P = Object.fromEntries(corren.map(({ n }) => [n, punto(tr, S[n], lado[n])]))
    // cámara: cerca en la parrilla, entera durante la carrera y cerca otra vez para la llegada
    let z = 1, mx = W / 2, my = H / 2
    if (t < 1.6) { z = 1.75; const p = punto(tr, -52 / tr.largo); mx = p.x; my = p.y } else if (c && t > c.gana - 2.6) { z = 1.8; const p = P[lista[0]], m = punto(tr, 0.01), q = Math.min(1, Math.max(0, (t - c.gana + 1.4) / 1.2)); mx = p.x + (m.x - p.x) * q; my = p.y + (m.y - p.y) * q }
    if (quieto) { z = c && t > 0 ? 1 : z }
    const k = quieto ? 1 : Math.min(1, dt * (t > 1.6 && z === 1 ? 1.5 : 3)); zoom += (z - zoom) * k; cx += (mx - cx) * k; cy += (my - cy) * k
    const hw = W / 2 / zoom, hh = H / 2 / zoom, X = Math.max(hw, Math.min(W - hw, cx)), Y = Math.max(hh, Math.min(H - hh, cy))
    g.save(); g.scale(zoom, zoom); g.translate(hw - X, hh - Y); g.drawImage(bg, 0, 0, W, H)
    // humo por debajo de los coches
    for (let i = partes.length - 1; i >= 0; i--) { const p = partes[i]; p.vida -= dt * p.k; if (p.vida <= 0) { partes.splice(i, 1); continue } p.x += p.vx * dt; p.y += p.vy * dt; g.globalAlpha = p.vida * 0.55; g.fillStyle = p.color; g.beginPath(); g.arc(p.x, p.y, p.q * (1.7 - p.vida), 0, 7); g.fill() }
    g.globalAlpha = 1
    const dibuja = [...lista].reverse()
    for (const n of dibuja) {
      const p = P[n], l = c?.lios[n], en = l && t > l.t && t < l.t + l.dura, roto = l?.que === 'roto' && t > l.t; let giro = p.a + (t > 0 ? Math.sin(reloj * 9 + n * 3) * 0.035 : 0), tx = 0
      if (en && l.que === 'trompo') { const u = (t - l.t) / l.dura; giro += (1 - (1 - u) ** 2) * Math.PI * 4 }
      if (en && l.que === 'pincha') { giro += Math.sin(reloj * 26) * 0.16; tx = Math.sin(reloj * 40) * 0.8 }
      if (!quieto && en && Math.random() < 0.6) humo(p.x, p.y, 5, '#e6e9f2', 1.1)
      if (!quieto && en && l.que === 'pincha' && Math.random() < 0.5) humo(p.x, p.y, 1.4, '#ffc62e', 2.4)
      if (!quieto && roto && Math.random() < 0.35) humo(p.x - Math.cos(p.a) * 6, p.y, 6, Math.random() < 0.25 ? '#ff7a2e' : '#4a4d5a', 0.55, 13)
      if (!quieto && t > 0 && t < 1.8 && Math.random() < 0.5) humo(p.x - Math.cos(p.a) * 13, p.y - Math.sin(p.a) * 13, 4.5, '#dfe6f5', 1.3)
      if (!quieto && t > 2 && t < (c?.llega[n] || 0) && Math.random() < 0.13) humo(p.x - Math.cos(p.a) * 14, p.y - Math.sin(p.a) * 14, 2.6, '#f2f7ff', 1.9)
      g.save(); g.translate(p.x + tx, p.y); g.rotate(giro); g.scale(1.22, 1.22); coche(g, n, { rueda: Math.max(-0.5, Math.min(0.5, p.c * 1.2)), luz: !roto }); g.restore()
    }
    // las caras, siempre derechas y por encima
    for (const n of dibuja) {
      const p = P[n], q = 7.6, im = caras[n]
      g.beginPath(); g.arc(p.x, p.y - 1, q + 1.5, 0, 7); g.fillStyle = COLOR[n][0]; g.fill(); g.lineWidth = 0.8; g.strokeStyle = COLOR[n][1]; g.stroke()
      g.save(); g.beginPath(); g.arc(p.x, p.y - 1, q, 0, 7); g.clip(); g.fillStyle = '#fff3e0'; g.fillRect(p.x - q, p.y - 1 - q, q * 2, q * 2); if (im?.complete && im.naturalWidth) g.drawImage(im, p.x - q * 1.42, p.y - 1 - q * 1.48, q * 2.84, q * 2.84); g.restore()
    }
    g.restore()
    if (!quieto) { g.fillStyle = 'rgba(255,255,255,.75)'; for (const f of copos) { f[1] += dt * 26 * f[2]; f[0] += Math.sin(reloj + f[3]) * dt * 9; if (f[1] > H) { f[1] = -3; f[0] = Math.random() * W } g.beginPath(); g.arc(f[0], f[1], f[2], 0, 7); g.fill() } }
    const o = g.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.74); o.addColorStop(0, 'rgba(8,12,38,0)'); o.addColorStop(1, 'rgba(8,12,38,.5)'); g.fillStyle = o; g.fillRect(0, 0, W, H)
  }
}
