// Dibujos de los momentos grandes de «Persigue la plaza»: la fotocopiadora gigante, la bola de las ruinas, la avalancha
// del Archivo y el temario dorado. Coordenadas del mundo, como plazaArt.js. Sin shadowBlur: en Android parpadea.
import { drawBecario, rr } from './plazaArt'

const TAU = Math.PI * 2
const C = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill() }
const R = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h) }
const B = (g, x, y, w, h, r, c) => { g.fillStyle = c; rr(g, x, y, w, h, r); g.fill() }
const L = (g, x1, y1, x2, y2, c, w) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke() }
const T = (g, s, x, y, f, c) => { g.font = f; g.fillStyle = c; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x, y) }

export const COP = { w: 140, h: 176 } // cuerpo de la fotocopiadora, para los choques

// Charco de tóner: avisa en el suelo (u < 0) y revienta en una columna negra (u >= 0)
export function drawToner(g, x, u, t) {
  if (u < 0) {
    const k = Math.max(0, Math.min(1, 1 + u / 0.95)); g.fillStyle = `rgba(190,90,255,${0.12 + 0.2 * k})`; g.fillRect(x - 24, -125, 48, 125); g.fillStyle = 'rgba(10,4,14,.9)'; g.beginPath(); g.ellipse(x, -2, 8 + 20 * k, 3 + 4 * k, 0, 0, TAU); g.fill()
    g.strokeStyle = `rgba(255,90,60,${0.4 + 0.6 * k})`; g.lineWidth = 2.5; g.beginPath(); g.ellipse(x, -2, 28, 7, 0, 0, TAU); g.stroke()
    for (let i = 0; i < 3; i++) { const q = (t * 1.6 + i / 3) % 1; C(g, x - 12 + i * 12, -4 - q * 18, 3 * (1 - q) + 1, '#2a1034') }
    return
  }
  const a = Math.min(1, u / 0.08), f = Math.max(0, 1 - Math.max(0, u - 0.35) / 0.25), h = 128 * a
  for (const [w, c] of [[30, `rgba(190,90,255,${0.85 * f})`], [22, `rgba(20,8,28,${0.95 * f})`], [9, `rgba(255,110,60,${0.95 * f})`]]) { g.fillStyle = c; g.beginPath(); g.moveTo(x - w, 0); g.quadraticCurveTo(x - w * 0.6, -h * 0.6, x + Math.sin(t * 20) * 4, -h - w * 0.5); g.quadraticCurveTo(x + w * 0.6, -h * 0.6, x + w, 0); g.fill() }
}
// Veredicto a lo grande, en letras con serifa sobre una franja negra. rgb = color, u = segundos desde que sale, d = duración
export function drawVeredicto(g, W, y, s, rgb, u, d) {
  const a = Math.min(1, u / 0.5) * Math.min(1, (d - u) / 0.5); g.save(); g.globalAlpha = Math.max(0, a)
  const b = g.createLinearGradient(0, y - 62, 0, y + 62); b.addColorStop(0, 'rgba(0,0,0,0)'); b.addColorStop(0.3, 'rgba(0,0,0,.86)'); b.addColorStop(0.7, 'rgba(0,0,0,.86)'); b.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = b; g.fillRect(0, y - 62, W, 124)
  g.translate(W / 2, y); const k = 1 + u * 0.035; g.scale(k, k); T(g, s, 0, 1, `700 ${Math.min(38, W * 0.86 / s.length / 0.76)}px Georgia, serif`, `rgb(${rgb})`); g.restore()
}

// Rayos de luz que giran despacio detrás de algo importante
export function drawRays(g, x, y, r, t, rgb = '255,224,102', a = 0.22, n = 10) {
  g.save(); g.translate(x, y); g.rotate(t * 0.35); g.fillStyle = `rgba(${rgb},${a})`; g.beginPath()
  for (let i = 0; i < n; i++) { const q = i / n * TAU, d = 0.13; g.moveTo(0, 0); g.lineTo(Math.cos(q - d) * r, Math.sin(q - d) * r); g.lineTo(Math.cos(q + d) * r, Math.sin(q + d) * r); g.closePath() }
  g.fill(); g.restore()
}
export function drawRing(g, x, y, r, a, rgb = '255,240,180', w = 10) { if (a <= 0) return; g.strokeStyle = `rgba(${rgb},${a})`; g.lineWidth = w; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke() }

// Focos de la sala final: dos haces que barren el cielo
export function drawFocos(g, x0, x1, t, rgb) {
  for (const [x, k] of [[x0, 1], [x1, -1]]) {
    const a = -Math.PI / 2 + k * (0.35 + Math.sin(t * 0.7 + k) * 0.28), d = 0.07, r = 640
    g.fillStyle = `rgba(${rgb},.10)`; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + Math.cos(a - d) * r, Math.sin(a - d) * r); g.lineTo(x + Math.cos(a + d) * r, Math.sin(a + d) * r); g.fill()
    B(g, x - 12, -12, 24, 12, 4, '#2b2f45'); C(g, x, -12, 8, `rgba(${rgb},.9)`)
  }
}

// La Fotocopiadora 3000. (x, y) = centro entre las patas, a ras de suelo. Dibujada mirando a la izquierda.
// st: { face, open 0..1 (tapa), scan 0..1, hot, swell, arm, print, txt, bmood, squash }
export function drawCopier(g, x, y, t, st = {}) {
  const f = st.face || -1, hot = st.hot, sw = 1 + (st.swell || 0) * (0.1 + Math.sin(t * 34) * 0.025), q = st.squash || 0
  const jig = st.swell ? Math.sin(t * 60) * 3 : hot ? Math.sin(t * 40) * 0.8 : 0
  g.save(); g.translate(x + jig, y); g.scale(sw * (1 + q * 0.14), sw * (1 - q * 0.16))
  // el becario, en la cabina de arriba (detrás de la tapa)
  const cabina = () => { if (st.solo) return; g.save(); g.translate(18 * -f, -138 + Math.sin(t * 5) * 1.5); g.scale(0.8, 0.8); drawBecario(g, 0, 0, t, { face: f, mood: st.bmood || 'smug', throwing: st.arm > 0.3 }); g.restore() }
  if (!st.re) cabina()
  g.scale(-f, 1)
  const TF = (s, x, y, fo, c) => { g.save(); g.translate(x, y); g.scale(-f, 1); T(g, s, 0, 0, fo, c); g.restore() } // los rótulos no se leen al revés cuando mira a la derecha
  const re = st.re, body = re ? '#3b2b3c' : hot ? '#d9b8b0' : '#cfd8e4', side = re ? '#1f1424' : hot ? '#a87870' : '#8f9db4', dark = re ? '#0f0a14' : '#2b3148'
  if (re) { // renacida: llamas de tóner por detrás y cuernos de bandeja
    for (let k = 0; k < 9; k++) { const u = -78 + k * 19, h = 62 + Math.sin(t * 7 + k * 1.9) * 16 + (4 - Math.abs(k - 4)) * 14; for (const [z, c] of [[1, 'rgba(110,40,150,.55)'], [0.62, 'rgba(255,84,40,.6)']]) { g.fillStyle = c; g.beginPath(); g.moveTo(u - 17 * z, -96); g.quadraticCurveTo(u - 13 * z, -130 - h * 0.5 * z, u + Math.sin(t * 9 + k) * 7, -130 - h * z); g.quadraticCurveTo(u + 15 * z, -126 - h * 0.4 * z, u + 17 * z, -96); g.fill() } }
    for (const s of [-1, 1]) { g.fillStyle = '#d8c9a8'; g.beginPath(); g.moveTo(s * 50, -148); g.quadraticCurveTo(s * 96, -158, s * 92, -208); g.quadraticCurveTo(s * 78, -172, s * 34, -154); g.fill() }
    g.save(); g.scale(-f, 1); cabina(); g.restore()
  }
  // patas hidráulicas con pies de bandeja
  for (const s of [-1, 1]) { const u = s * 42; R(g, u - 8, -40, 16, 26, '#59637c'); R(g, u - 4, -30, 8, 24, '#aab6ca'); B(g, u - 26, -14, 52, 14, 5, dark); R(g, u - 26, -14, 52, 4, '#4a5474'); for (let k = -1; k < 2; k++) C(g, u + k * 14, -5, 2.4, '#ffd23f') }
  // brazo de atrás: el sello
  const a2 = Math.sin(t * 2.2) * 0.15 - (st.arm || 0) * 0.9
  g.save(); g.translate(66, -104); g.rotate(-0.5 + a2 * 0.6); L(g, 0, 0, 26, 24, '#59637c', 11); L(g, 26, 24, 34, 50, '#7c88a4', 9); B(g, 18, 48, 34, 14, 3, '#7a4a2a'); R(g, 16, 62, 38, 9, '#c81d2e'); TF('NO', 35, 55, 'bold 9px system-ui', '#fff'); g.restore()
  // cuerpo
  B(g, -70, -150, 140, 116, 10, side); B(g, -70, -150, 118, 116, 10, body); R(g, -70, -112, 118, 3, 'rgba(40,50,80,.25)'); R(g, -70, -62, 118, 3, 'rgba(40,50,80,.25)')
  R(g, -62, -146, 60, 3, 'rgba(255,255,255,.7)')
  for (let k = 0; k < 5; k++) R(g, 53, -138 + k * 9, 12, 4, hot ? '#ff7a3a' : '#5f6c86') // rejilla
  for (const [u, v] of [[-62, -142], [40, -142], [-62, -42], [40, -42]]) C(g, u, v, 2.2, '#8794ac')
  // ojos: dos pilotos con ceño
  const ec = st.open > 0.4 ? '#9aa6bd' : hot ? '#ff3b3b' : '#ff9d2e'
  for (const u of [-46, 4]) { C(g, u, -92, 15, dark); if (st.open <= 0.4) C(g, u, -92, 13.5, hot ? 'rgba(255,60,60,.35)' : 'rgba(255,170,60,.3)'); C(g, u, -92, 9, ec); C(g, u - 3, -95, 3, '#fff') }
  if (st.open > 0.4) for (const u of [-46, 4]) { L(g, u - 6, -98, u + 6, -86, '#1b2035', 3); L(g, u - 6, -86, u + 6, -98, '#1b2035', 3) }
  else { L(g, -64, -114, -34, -104, '#1b2035', 6); L(g, 22, -114, -8, -104, '#1b2035', 6) }
  if (re) { // grietas al rojo
    const c = `rgba(255,${100 + Math.sin(t * 5) * 40 | 0},50,.95)`; L(g, -66, -122, -50, -112, c, 2.5); L(g, -50, -112, -54, -104, c, 2); L(g, 40, -146, 28, -128, c, 2.5); L(g, 28, -128, 38, -116, c, 2.5); L(g, 38, -116, 30, -104, c, 2); L(g, 44, -58, 30, -50, c, 2.5); L(g, -66, -58, -58, -46, c, 2)
    for (const u of [-46, 4]) { g.fillStyle = 'rgba(255,70,40,.75)'; g.beginPath(); g.moveTo(u - 9, -96); g.quadraticCurveTo(u - 4, -112, u + 5 + Math.sin(t * 11 + u) * 4, -124); g.quadraticCurveTo(u + 10, -108, u + 9, -94); g.fill(); C(g, u, -92, 4, '#ffe9a0') }
  }
  // boca: la bandeja de salida
  B(g, -60, -78, 78, 22, 5, '#1b2035'); for (let k = 0; k < 6; k++) { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-56 + k * 12, -78); g.lineTo(-50 + k * 12, -70); g.lineTo(-44 + k * 12, -78); g.fill() }
  if (st.print > 0) { R(g, -52, -66, 60, 6 + st.print * 26, '#fff'); for (let k = 0; k < 4; k++) if (6 + st.print * 26 > 8 + k * 7) R(g, -46, -62 + k * 7, 40 - (k % 2) * 12, 2, '#9aa6bd') }
  // pantallita y botones
  B(g, -60, -54, 74, 15, 3, '#10261c'); TF(st.txt || 'LISTA', -23, -46, 'bold 9px monospace', hot || st.open > 0.4 ? '#ff6b6b' : '#7dffb0')
  for (let k = 0; k < 3; k++) C(g, 24 + k * 9, -47, 3.2, ['#3fcf7a', '#ffd23f', '#ff3b5c'][(k + Math.floor(t * 2)) % 3])
  TF(re ? 'SEÑORA DEL TÓNER' : 'FOTOCOPIADORA 3000', -11, -126, 'bold 9px system-ui', re ? '#ffb08a' : '#44506e'); R(g, 24, -84, 16, 16, '#f6d84a'); TF('⚠', 32, -75, '10px system-ui', '#222')
  // cristal y tapa con bisagra
  R(g, -68, -156, 134, 7, dark); B(g, -64, -157, 124, 4, 2, st.scan > 0 ? '#7dffb0' : '#6fd0c0')
  if (st.scan > 0) { g.fillStyle = `rgba(125,255,176,${0.28 * st.scan})`; g.beginPath(); g.moveTo(-60, -157); g.lineTo(60, -157); g.lineTo(86, -230); g.lineTo(-86, -230); g.fill() }
  g.save(); g.translate(66, -157); g.rotate((st.open || 0) * 1.15 + (st.scan > 0 ? 0.12 : 0)); B(g, -56, -9, 58, 9, 3, side); R(g, -54, -9, 54, 3, '#eef3fa'); g.restore()
  // brazo de delante: la grapadora gigante
  g.save(); g.translate(-62, -98); g.rotate(0.35 + Math.sin(t * 2.6) * 0.1 + (st.arm || 0) * 0.9); L(g, 0, 0, -22, 22, '#59637c', 12); L(g, -22, 22, -26, 46, '#7c88a4', 10)
  const bite = (Math.sin(t * 6) * 0.5 + 0.5) * 0.35; g.translate(-26, 48); g.save(); g.rotate(-bite); B(g, -34, -6, 44, 9, 4, '#c81d2e'); R(g, -30, -5, 34, 2.5, '#ff7a86'); g.restore(); B(g, -34, 6, 44, 8, 3, '#4a5474'); g.restore()
  // humo si va caliente
  if (hot || st.swell) for (let k = 0; k < 4; k++) { const u = (t * 0.8 + k / 4) % 1; C(g, 58 + Math.sin(k * 2 + u * 5) * 6, -150 - u * 60, 5 + u * 11, `rgba(220,225,235,${0.45 * (1 - u)})`) }
  if (st.open > 0.4) for (let k = 0; k < 4; k++) { const a = t * 4 + k * 1.57; T(g, '★', Math.cos(a) * 60, -196 + Math.sin(a) * 9, '16px system-ui', '#ffe066') }
  g.restore()
}

// Bola de papel que escupe la máquina (se devuelve de un pisotón)
export function drawBall(g, x, y, rot, back) {
  if (back) C(g, x, y, 22, 'rgba(125,255,176,.35)')
  g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = back ? '#eafff2' : '#f7f8fc'; g.beginPath(); for (let k = 0; k < 11; k++) { const a = k / 11 * TAU, r = 15 + (k % 2 ? 1.6 : -1.2); g.lineTo(Math.cos(a) * r, Math.sin(a) * r) } g.closePath(); g.fill()
  g.strokeStyle = back ? '#3fcf7a' : '#aab2c4'; g.lineWidth = 1.6; g.stroke(); g.lineWidth = 1.2; g.beginPath(); g.moveTo(-9, -5); g.lineTo(0, 1); g.lineTo(8, -7); g.moveTo(0, 1); g.lineTo(-3, 10); g.moveTo(0, 1); g.lineTo(10, 6); g.stroke(); g.restore()
}

// Rayo del escáner: primero una línea fina de aviso y luego la barra verde
export function drawScan(g, x0, x1, on, u, t) {
  if (!on) { g.fillStyle = `rgba(125,255,176,${0.25 + 0.45 * u})`; g.fillRect(x0, -13, x1 - x0, 2 + u * 3); return }
  g.fillStyle = 'rgba(80,255,160,.35)'; g.fillRect(x0, -30, x1 - x0, 30); g.fillStyle = 'rgba(150,255,200,.9)'; g.fillRect(x0, -20, x1 - x0, 12); g.fillStyle = '#fff'; g.fillRect(x0, -16, x1 - x0, 4 + Math.sin(t * 50) * 1.2)
}

// La bola de piedra de las ruinas, a lo película
export function drawRoca(g, x, y, r, rot) {
  g.fillStyle = 'rgba(30,10,30,.35)'; g.beginPath(); g.ellipse(x, -2, r * 0.9, 8, 0, 0, TAU); g.fill()
  C(g, x, y, r, '#6f5a4c'); C(g, x - r * 0.08, y - r * 0.1, r * 0.9, '#9a8068'); C(g, x - r * 0.22, y - r * 0.26, r * 0.62, '#b59a7c')
  g.save(); g.translate(x, y); g.rotate(rot)
  g.strokeStyle = '#5a463a'; g.lineWidth = 3; g.beginPath(); g.moveTo(-r * 0.7, -r * 0.2); g.lineTo(-r * 0.2, 0); g.lineTo(-r * 0.4, r * 0.5); g.moveTo(-r * 0.2, 0); g.lineTo(r * 0.3, -r * 0.4); g.moveTo(r * 0.75, r * 0.2); g.lineTo(r * 0.35, r * 0.45); g.stroke()
  for (const [a, b, s] of [[0.55, -0.2, 0.09], [-0.55, 0.45, 0.11], [0.1, 0.65, 0.08], [-0.2, -0.65, 0.1]]) C(g, a * r, b * r, s * r, '#5f4c40')
  g.save(); g.translate(r * 0.32, r * 0.08); T(g, 'TEMA 1', 0, 0, `900 ${Math.round(r * 0.26)}px system-ui`, '#4a382e'); g.restore()
  g.restore()
}

// Avalancha de tomos y papeles del Archivo: x = frente de la ola
const LOMOS = ['#7a1a1a', '#1f4a7a', '#2a6a3a', '#8a5a1a', '#5a2a6a', '#b3263a', '#c9952e']
export function drawAvalancha(g, x, t) {
  g.fillStyle = '#3a2216'; g.beginPath(); g.moveTo(x - 420, 10); g.lineTo(x - 420, -330); g.quadraticCurveTo(x - 90, -330, x - 40, -230 + Math.sin(t * 6) * 8); g.quadraticCurveTo(x + 10, -120, x - 6, 10); g.fill()
  for (let i = 0; i < 46; i++) {
    const h1 = (i * 0.618) % 1, h2 = (i * 0.371 + 0.13) % 1, k = (t * (0.7 + h2 * 0.5) + h1) % 1 // caen rodando por el frente de la ola
    const yy = -300 * (1 - k), front = x - 60 + Math.sin((1 - k) * 2.6) * -26 + k * 56, xx = front - h2 * 170 * (1 - k * 0.35)
    g.save(); g.translate(xx, yy + Math.sin(t * 9 + i) * 4); g.rotate(t * (3 + h2 * 4) * (i % 2 ? 1 : -1) + i)
    if (i % 4 === 0) { R(g, -10, -13, 20, 26, '#fff8e6'); for (let q = 0; q < 4; q++) R(g, -6, -8 + q * 5, 12, 1.4, '#b9a98a') }
    else { const w = 22 + h1 * 16; B(g, -w / 2, -12, w, 24, 2, LOMOS[i % 7]); R(g, -w / 2 + 3, 7, w - 6, 3, '#f6ecd2'); R(g, -w / 2, -6, w, 2, 'rgba(255,215,130,.8)') }
    g.restore()
  }
  for (let k = 0; k < 7; k++) C(g, x - 4 + Math.sin(t * 8 + k * 2) * 12 + k * 2, -6 - (k * 13) % 34, 9 + (k % 3) * 4, 'rgba(225,200,160,.45)') // polvareda
}

// El temario entero, dorado: el golpe final. s = escala
export function drawTemario(g, x, y, s, t, rot = 0) {
  g.save(); g.translate(x, y); g.rotate(rot + Math.sin(t * 3) * 0.05); g.scale(s, s)
  C(g, 0, 0, 52, 'rgba(255,224,102,.22)'); C(g, 0, 0, 42, 'rgba(255,240,170,.25)')
  B(g, -30, -36, 60, 72, 5, '#a8741a'); R(g, 22, -32, 6, 64, '#fff8e0'); B(g, -32, -38, 56, 72, 5, '#ffc93c'); R(g, -32, -36, 8, 68, '#e09a1c')
  g.strokeStyle = '#a8641a'; g.lineWidth = 2; g.strokeRect(-19, -30, 36, 56); T(g, 'EL', -1, -18, '900 9px system-ui', '#7a3a0a'); T(g, 'TEMARIO', -1, -6, '900 8px system-ui', '#7a3a0a'); T(g, 'ENTERO', -1, 5, '900 8px system-ui', '#7a3a0a'); C(g, -1, 17, 5.5, '#c81d2e'); C(g, -1, 17, 2.6, '#ff8a8a')
  g.restore()
}

// Sello de tinta que cae sobre la pantalla (coordenadas de pantalla)
export function drawAprobados(g, x, y, k, a, txt = '¡APROBADOS!') {
  g.save(); g.globalAlpha = a; g.translate(x, y); g.rotate(-0.13); g.scale(k, k)
  B(g, -142, -40, 284, 80, 12, '#fffaf0'); g.strokeStyle = '#c81d2e'; g.lineWidth = 6; rr(g, -135, -33, 270, 66, 9); g.stroke(); g.lineWidth = 2; rr(g, -127, -25, 254, 50, 6); g.stroke()
  T(g, txt, 0, 1, '900 34px system-ui', '#c81d2e'); g.restore()
}
