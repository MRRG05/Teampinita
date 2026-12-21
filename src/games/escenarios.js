// Escenarios de los dos combates finales (Embolioman y Miguel). Se pintan una vez por fase en un canvas aparte.
// La mitad de abajo, por donde se esquiva, va con poco contraste para que los proyectiles se vean siempre.
import { makeRng } from './rng'
import { rr } from './paritorioArt'

const TAU = 6.2832
const circ = (g, x, y, r, c) => { if (c) g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill() }
const poly = (g, c, ...p) => { g.fillStyle = c; g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill() }
const box = (g, x, y, w, h, c, r = 0) => { g.fillStyle = c; if (r) { rr(g, x, y, w, h, r); g.fill() } else g.fillRect(x, y, w, h) }
const vgrad = (g, y0, y1, ...cs) => { const q = g.createLinearGradient(0, y0, 0, y1); cs.forEach((c, i) => q.addColorStop(i / (cs.length - 1), c)); return q }
const glow = (g, x, y, r, c, a = 0.35) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${c},${a})`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2) }
const LIGHTS = ['#ff5a6e', '#ffe066', '#7fd3ff', '#7dffb0']
const RGB = ['255,90,110', '255,224,102', '127,211,255', '125,255,176']
function garland(g, x0, y0, x1, y1, sag, n, wire = '#1d1730') {
  g.strokeStyle = wire; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + sag * 2, x1, y1); g.stroke()
  for (let i = 1; i < n; i++) {
    const t = i / n, x = (1 - t) ** 2 * x0 + 2 * t * (1 - t) * (x0 + x1) / 2 + t * t * x1, y = (1 - t) ** 2 * y0 + 2 * t * (1 - t) * ((y0 + y1) / 2 + sag * 2) + t * t * y1
    glow(g, x, y + 5, 13, RGB[i % 4], 0.4); g.fillStyle = LIGHTS[i % 4]; g.beginPath(); g.ellipse(x, y + 5, 3, 4.4, 0, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(x - 1.4, y + 2.6, 1.2, 2.4)
  }
}
function stars(g, r, W, h, n) { for (let i = 0; i < n; i++) { g.globalAlpha = 0.25 + r.next() * 0.65; const s = r.next() < 0.12 ? 2.2 : 1.3; g.fillStyle = '#fff'; g.fillRect(r.next() * W, r.next() * h, s, s) } g.globalAlpha = 1 }

// ---------- Embolioman ----------
function giralda(g, x, b, s) {
  g.save(); g.translate(x, b); g.scale(s, s)
  glow(g, 0, -110, 120, '255,190,110', 0.28)
  const body = g.createLinearGradient(-20, 0, 20, 0); body.addColorStop(0, '#e2a869'); body.addColorStop(0.6, '#c4844e'); body.addColorStop(1, '#7d4a33')
  g.fillStyle = body; g.fillRect(-19, -150, 38, 150); g.fillRect(-14, -186, 28, 34); g.fillRect(-10, -206, 20, 20)
  g.fillStyle = '#f2c98d'; g.fillRect(-22, -154, 44, 5); g.fillRect(-16, -189, 32, 4); g.fillRect(-12, -208, 24, 3)
  for (let k = 0; k < 4; k++) { const y = -140 + k * 34; for (const u of [-12, 7]) { g.fillStyle = 'rgba(90,45,30,.45)'; rr(g, u - 1, y, 7, 24, 3); g.fill() } g.fillStyle = '#4a2719'; rr(g, -4, y + 3, 8, 20, 4); g.fill(); g.fillStyle = '#ffd98a'; g.fillRect(-1.6, y + 9, 3.2, 11) }
  for (const u of [-9, 0, 9]) { g.fillStyle = '#4a2719'; rr(g, u - 3, -180, 6, 22, 3); g.fill(); g.fillStyle = '#ffd98a'; g.fillRect(u - 1.4, -172, 2.8, 10) }
  g.fillStyle = '#4a2719'; rr(g, -4, -203, 8, 14, 4); g.fill()
  poly(g, '#8fb6bd', [-8, -208], [0, -224], [8, -208]); g.strokeStyle = '#ffd98a'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -222); g.lineTo(0, -240); g.stroke(); poly(g, '#ffd98a', [0, -240], [9, -235], [0, -230])
  g.restore()
}
function tejados(g, { W, H, barY, ground }) {
  const r = makeRng(41)
  g.fillStyle = vgrad(g, 0, ground, '#0a1034', '#2b2160', '#6d3568', '#b9586a'); g.fillRect(0, 0, W, ground + 2); stars(g, r, W, ground * 0.6, 70)
  const mx = W * 0.15, my = barY + 74; glow(g, mx, my, 90, '255,240,200', 0.4); circ(g, mx, my, 25, '#fff3cf'); g.fillStyle = 'rgba(214,190,140,.5)'; for (const [a, b, q] of [[-8, -6, 5], [7, 3, 6], [-4, 10, 4], [10, -10, 3]]) circ(g, mx + a, my + b, q)
  const hz = ground - barY
  // fondo: siluetas
  g.fillStyle = '#3a2354'; for (let i = 0; i < 12; i++) { const x = i * W / 11 - 14, h = hz * (0.1 + r.next() * 0.12); g.fillRect(x, ground - h - 8, W / 11 + 2, h + 10) }
  // Setas y catedral
  g.fillStyle = '#4b2c5e'; const sx = W * 0.38, sy = ground - hz * 0.2; for (const [dx, dy, a] of [[-34, 8, 26], [0, 0, 34], [34, 10, 26]]) { g.beginPath(); g.ellipse(sx + dx, sy + dy, a, a * 0.42, 0, 0, TAU); g.fill(); g.fillRect(sx + dx - 3, sy + dy, 6, hz * 0.2) }
  g.strokeStyle = 'rgba(255,190,130,.35)'; g.lineWidth = 1; for (const [dx, dy, a] of [[-34, 8, 26], [0, 0, 34], [34, 10, 26]]) for (let k = -a + 5; k < a; k += 7) { const q = Math.sqrt(1 - (k / a) ** 2) * a * 0.42; g.beginPath(); g.moveTo(sx + dx + k, sy + dy - q); g.lineTo(sx + dx + k, sy + dy + q); g.stroke() }
  g.fillStyle = '#5a3350'; g.fillRect(W * 0.6, ground - hz * 0.2, W * 0.3, hz * 0.2); for (let k = 0; k < 6; k++) poly(g, '#6d4058', [W * (0.61 + k * 0.045), ground - hz * 0.19], [W * (0.625 + k * 0.045), ground - hz * 0.29], [W * (0.64 + k * 0.045), ground - hz * 0.19])
  giralda(g, W * 0.88, ground, Math.min(1.1, (hz - 24) / 250))
  // casas cercanas
  const wall = ['#8d5f7c', '#a87068', '#7d5a8c', '#b0806a', '#6f5488']; let x = -14, k = 0
  while (x < W + 10) { const w = 42 + r.next() * 26, h = 26 + r.next() * 30; if (Math.abs(x + w / 2 - W * 0.88) > 24) { box(g, x, ground - h, w, h, wall[k % 5]); g.fillStyle = 'rgba(20,10,40,.3)'; g.fillRect(x + w * 0.72, ground - h, w * 0.28, h); poly(g, '#7a3328', [x - 4, ground - h], [x + 5, ground - h - 11], [x + w - 5, ground - h - 11], [x + w + 4, ground - h]); g.fillStyle = 'rgba(240,246,255,.85)'; g.fillRect(x + 5, ground - h - 12, w - 10, 3); for (let c = 0; c < Math.floor(w / 15); c++) { const wx = x + 7 + c * 15, on = r.next() < 0.7; if (on) glow(g, wx + 3.5, ground - h + 14, 12, '255,200,110', 0.35); box(g, wx, ground - h + 8, 7, 11, on ? '#ffd27a' : '#3a2850', 2); g.fillStyle = '#3a2438'; g.fillRect(wx - 1, ground - h + 20, 9, 2) } } x += w + 3; k++ }
  garland(g, -4, ground - 62, W * 0.52, ground - 70, 15, 11); garland(g, W * 0.52, ground - 70, W + 4, ground - 58, 15, 11)
  // tejado de tejas árabes en perspectiva
  g.fillStyle = vgrad(g, ground, H, '#4a2220', '#35171d', '#271019'); g.fillRect(0, ground, W, H - ground)
  let y = ground + 4, row = 0
  while (y < H + 30) {
    const q = (y - ground) / (H - ground), tw = 19 + q * 13, th = 15 + q * 12, off = row % 2 ? tw / 2 : 0
    for (let u = -tw + off; u < W + tw; u += tw) {
      const v = r.next(); g.fillStyle = v < 0.33 ? '#5c2a24' : v < 0.66 ? '#532521' : '#61302a'
      g.beginPath(); g.moveTo(u + 1, y); g.lineTo(u + 1, y + th * 0.55); g.quadraticCurveTo(u + tw / 2, y + th * 1.25, u + tw - 1, y + th * 0.55); g.lineTo(u + tw - 1, y); g.fill()
      g.strokeStyle = 'rgba(20,6,14,.5)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(u + 1, y + th * 0.55); g.quadraticCurveTo(u + tw / 2, y + th * 1.25, u + tw - 1, y + th * 0.55); g.stroke()
      g.fillStyle = 'rgba(255,170,130,.09)'; g.fillRect(u + tw * 0.28, y, tw * 0.16, th * 0.75)
    }
    y += th; row++
  }
  g.fillStyle = 'rgba(226,236,255,.92)'; g.beginPath(); g.moveTo(0, ground - 3); g.lineTo(W, ground - 3); g.lineTo(W, ground + 5); for (let u = W; u >= 0; u -= 14) g.quadraticCurveTo(u - 7, ground + 8 + (u * 7 % 9), u - 14, ground + 5); g.fill()
  // chimenea y gato
  const cx = W * 0.07, cy = ground + 58; box(g, cx - 15, cy - 50, 30, 52, '#6d3a34'); g.fillStyle = 'rgba(20,6,14,.35)'; g.fillRect(cx + 4, cy - 50, 11, 52); box(g, cx - 19, cy - 56, 38, 9, '#8a4a40', 2); box(g, cx - 18, cy - 60, 36, 6, '#e8efff', 3)
  g.fillStyle = '#171022'; g.beginPath(); g.ellipse(W * 0.72, ground - 7, 9, 7, 0, 0, TAU); g.fill(); circ(g, W * 0.72 - 7, ground - 15, 5); poly(g, '#171022', [W * 0.72 - 12, ground - 16], [W * 0.72 - 11, ground - 23], [W * 0.72 - 7, ground - 19]); poly(g, '#171022', [W * 0.72 - 6, ground - 19], [W * 0.72 - 3, ground - 23], [W * 0.72 - 2, ground - 16]); g.fillStyle = '#ffe066'; g.fillRect(W * 0.72 - 10, ground - 16, 2, 2); g.fillRect(W * 0.72 - 6, ground - 16, 2, 2); g.strokeStyle = '#171022'; g.lineWidth = 3; g.beginPath(); g.moveTo(W * 0.72 + 8, ground - 6); g.quadraticCurveTo(W * 0.72 + 20, ground - 8, W * 0.72 + 17, ground - 20); g.stroke()
}
function arteria(g, { W, H }) { // el centro queda transparente: por detrás pasan los glóbulos
  const r = makeRng(7), cx = W / 2, cy = H * 0.3
  for (let k = 0; k < 9; k++) { const q = k / 9, a = 40 + q * q * W * 0.95, b = 60 + q * q * H * 0.85; g.strokeStyle = `rgba(255,120,140,${0.05 + q * 0.07})`; g.lineWidth = 6 + q * 16; g.beginPath(); for (let i = 0; i <= 40; i++) { const t = (i / 40) * TAU, w = 1 + Math.sin(t * 6 + k) * 0.03; g.lineTo(cx + Math.cos(t) * a * w, cy + Math.sin(t) * b * w) } g.closePath(); g.stroke() }
  glow(g, cx, cy, W * 0.7, '255,150,120', 0.22)
  const edge = (s, base, amp, col, ph) => { g.fillStyle = col; g.beginPath(); g.moveTo(s ? W : 0, -5); for (let y = -5; y <= H + 10; y += 8) { const x = base + Math.sin(y / 46 + ph) * amp + Math.sin(y / 17 + ph * 2) * 2.4; g.lineTo(s ? W - x : x, y) } g.lineTo(s ? W : 0, H + 10); g.fill() }
  for (const s of [0, 1]) {
    const lg = g.createLinearGradient(s ? W : 0, 0, s ? W - 40 : 40, 0); lg.addColorStop(0, '#c22d49'); lg.addColorStop(1, '#ff8fa0')
    edge(s, 32, 9, 'rgba(40,0,14,.35)', s * 2); edge(s, 27, 9, lg, s * 2); edge(s, 12, 6, '#8f1531', s * 2 + 0.6)
    for (let y = 14; y < H; y += 27) { const x = 20 + Math.sin(y / 46 + s * 2) * 8, u = s ? W - x : x; g.fillStyle = 'rgba(255,200,205,.5)'; g.beginPath(); g.ellipse(u, y, 5.5, 8, 0, 0, TAU); g.fill(); circ(g, u, y + 1, 2.4, 'rgba(150,20,50,.55)') }
    g.strokeStyle = 'rgba(80,60,190,.45)'; g.lineWidth = 2.4; g.beginPath(); for (let y = 0; y < H; y += 14) { const x = 6 + Math.sin(y / 30) * 3; g.lineTo(s ? W - x : x, y) } g.stroke()
  }
  // colesterol del turrón, con cara de culpa
  for (const [s, f] of [[0, 0.52], [1, 0.66], [0, 0.86]]) { const u = s ? W - 24 : 24, y = H * f; g.fillStyle = '#e8b64a'; g.beginPath(); for (let i = 0; i <= 14; i++) { const t = (i / 14) * TAU; g.lineTo(u + Math.cos(t) * (17 + r.next() * 3), y + Math.sin(t) * (14 + r.next() * 3)) } g.fill(); circ(g, u - 5, y - 5, 5, 'rgba(255,240,180,.55)'); g.fillStyle = '#5a3210'; circ(g, u - 4, y, 1.8); circ(g, u + 5, y, 1.8); g.strokeStyle = '#5a3210'; g.lineWidth = 1.6; g.beginPath(); g.arc(u, y + 8, 3.4, 3.5, 5.9); g.stroke() }
  // señal de tráfico
  const sw = 168, sx = W / 2 - sw / 2, sy = H - 27; g.globalAlpha = 0.5; box(g, sx, sy, sw, 20, '#2456b8', 5); g.strokeStyle = '#fff'; g.lineWidth = 1.4; rr(g, sx + 2, sy + 2, sw - 4, 16, 4); g.stroke(); g.fillStyle = '#fff'; g.font = '900 10px system-ui'; g.fillText('AORTA · CORAZÓN 2 cm ➜', W / 2, sy + 10.5); g.globalAlpha = 1
}
function bola(g, x, y, r, i) { const c = ['#e0344c', '#ffc93c', '#4aa8f0', '#a678f0'][i % 4]; g.fillStyle = '#d9b04a'; g.fillRect(x - 1.8, y - r - 3, 3.6, 4); const q = g.createRadialGradient(x - r * 0.35, y - r * 0.4, 1, x, y, r); q.addColorStop(0, '#fff'); q.addColorStop(0.25, c); q.addColorStop(1, c); g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.arc(x, y, r, 0.2, 2.2); g.fill() }
function copaArbol(g, { W, H, barY, ground, maxPY }) { // el cielo lo pone el juego (cambia cuando se enfada)
  const r = makeRng(23), cx = W / 2, top = barY + 26; stars(g, r, W, H * 0.7, 80)
  for (let b = 0; b < 3; b++) { g.fillStyle = ['rgba(90,255,190,.07)', 'rgba(120,190,255,.07)', 'rgba(200,120,255,.06)'][b]; g.beginPath(); for (let x = 0; x <= W; x += 10) g.lineTo(x, H * (0.14 + b * 0.06) + Math.sin(x / 50 + b * 2) * 18); for (let x = W; x >= 0; x -= 10) g.lineTo(x, H * (0.32 + b * 0.06) + Math.sin(x / 44 + b * 2) * 22); g.fill() }
  // ciudad diminuta al fondo
  for (let i = 0; i < 26; i++) { const x = i * W / 25, h = 14 + r.next() * 34; g.fillStyle = 'rgba(8,18,44,.6)'; g.fillRect(x - 2, H * 0.8 - h, W / 25 + 3, H); if (r.next() < 0.7) { g.fillStyle = 'rgba(255,208,120,.55)'; g.fillRect(x + 3, H * 0.8 - h + 6, 2.5, 3.5) } }
  glow(g, cx, top, 120, '255,220,110', 0.3)
  const N = 7
  for (let i = N - 1; i >= 0; i--) {
    const y0 = top + i * (H - top) / (N + 0.2), y1 = y0 + (H - top) / 4.2, w = 38 + i * W * 0.135
    const q = g.createLinearGradient(cx - w, 0, cx + w, 0); q.addColorStop(0, '#0d3a28'); q.addColorStop(0.45, '#1d6b45'); q.addColorStop(1, '#0a3022')
    g.fillStyle = 'rgba(0,10,20,.3)'; g.beginPath(); g.ellipse(cx, y1 + 7, w * 0.95, 11, 0, 0, TAU); g.fill()
    g.fillStyle = q; g.beginPath(); g.moveTo(cx, y0 - 8); g.quadraticCurveTo(cx + w * 0.4, y0 + (y1 - y0) * 0.6, cx + w, y1); const n = 6 + i * 2
    for (let k = 0; k < n; k++) { const x = cx + w - (2 * w / n) * (k + 1); g.quadraticCurveTo(x + w / n, y1 + 16, x, y1 + (k === n - 1 ? 0 : 3)) }
    g.quadraticCurveTo(cx - w * 0.4, y0 + (y1 - y0) * 0.6, cx, y0 - 8); g.fill()
    g.strokeStyle = 'rgba(120,220,160,.12)'; g.lineWidth = 1.6; for (let k = 0; k < 16 + i * 5; k++) { const t = r.next(), s = (r.next() - 0.5) * 2, x = cx + s * w * t * 0.9, y = y0 + (y1 - y0) * t; g.beginPath(); g.moveTo(x, y); g.lineTo(x + s * 6, y + 8); g.stroke() }
    g.fillStyle = 'rgba(236,244,255,.6)'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(cx + s * w, y1); g.quadraticCurveTo(cx + s * w * 0.72, y1 - 9, cx + s * w * 0.5, y1 - 22); g.quadraticCurveTo(cx + s * w * 0.62, y1 - 3, cx + s * w, y1); g.fill() }
    g.strokeStyle = 'rgba(255,214,110,.4)'; g.lineWidth = 2; g.beginPath(); g.moveTo(cx - w * 0.62, y1 - 22); g.quadraticCurveTo(cx, y1 + 14, cx + w * 0.62, y1 - 22); g.stroke()
    for (let k = 1; k < 5 + i; k++) { const t = k / (5 + i), x = cx - w * 0.62 + t * w * 1.24, y = (1 - t) ** 2 * (y1 - 22) + 2 * t * (1 - t) * (y1 + 14) + t * t * (y1 - 22); glow(g, x, y, 11, RGB[k % 4], 0.35); circ(g, x, y, 2.3, LIGHTS[k % 4]) }
    g.globalAlpha = 0.85; for (let k = 0; k < 2 + i / 2; k++) bola(g, cx - w * 0.75 + (k + 0.5) * (1.5 * w) / (2 + Math.floor(i / 2)), y1 - 2 + (k % 2) * 4, 6.5, k + i); g.globalAlpha = 1
  }
  // penumbra en la zona de juego, para que las luces no se confundan con los proyectiles
  g.fillStyle = vgrad(g, ground - 40, ground + 30, 'rgba(4,16,30,0)', 'rgba(4,16,30,.42)'); g.fillRect(0, ground - 40, W, H)
  // podio vacío (los regalos los tiene él)
  const py = maxPY + 10, pw = Math.min(50, W * 0.13); glow(g, cx, py - 20, 90, '255,220,120', 0.25)
  for (const [dx, h, n, a, b] of [[-pw, 26, '2', '#e4ebf4', '#98a5b8'], [pw, 18, '3', '#eab07a', '#a5643a'], [0, 40, '1', '#ffe27a', '#d99a1c']]) { g.fillStyle = vgrad(g, py - h, py + 30, a, b); g.fillRect(cx + dx - pw / 2, py - h, pw - 1, h + 40); g.fillStyle = '#f5f8ff'; rr(g, cx + dx - pw / 2 - 2, py - h - 3, pw + 3, 6, 3); g.fill(); g.fillStyle = 'rgba(60,35,10,.7)'; g.font = '900 15px system-ui'; g.fillText(n, cx + dx, py - h + 14) }
}
export function paintEmbolio(g, p, m) { g.textAlign = 'center'; g.textBaseline = 'middle'; [tejados, arteria, copaArbol][p](g, m) }

// ---------- El examen final de Miguel ----------
const chalk = (g, txt, x, y, size, a) => { g.font = `700 ${size}px "Comic Sans MS", "Chalkboard SE", cursive`; g.fillStyle = `rgba(255,255,255,${a})`; g.fillText(txt, x, y) }
function planks(g, W, y0, H, cols, line) { // suelo en perspectiva
  g.fillStyle = vgrad(g, y0, H, ...cols); g.fillRect(0, y0, W, H - y0); g.strokeStyle = line; g.lineWidth = 1.5
  for (let i = -9; i <= 9; i++) { g.beginPath(); g.moveTo(W / 2 + i * W * 0.075, y0); g.lineTo(W / 2 + i * W * 0.24, H); g.stroke() }
  for (let k = 1; k < 7; k++) { const y = y0 + (H - y0) * (k / 7) ** 1.6; for (let i = -9; i < 9; i++) if ((i + k) % 3 === 0) { const f = (y - y0) / (H - y0), a = W * (0.075 + 0.165 * f); g.beginPath(); g.moveTo(W / 2 + i * a, y); g.lineTo(W / 2 + (i + 1) * a, y); g.stroke() } }
}
function aula(g, { W, H, top, bot, minPY, maxPY }) {
  const fl = minPY - 26
  g.fillStyle = vgrad(g, 0, fl, '#22305f', '#33457f'); g.fillRect(0, 0, W, fl); g.fillStyle = 'rgba(255,255,255,.035)'; for (let x = 0; x < W; x += 26) g.fillRect(x, 0, 13, fl)
  box(g, 0, fl - 26, W, 26, '#4a3050'); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(0, fl - 26, W, 3); g.strokeStyle = 'rgba(0,0,0,.2)'; g.lineWidth = 1.5; for (let x = 6; x < W; x += 44) g.strokeRect(x, fl - 19, 36, 14)
  // pizarra
  g.fillStyle = 'rgba(0,0,0,.3)'; rr(g, 8, top - 2, W - 12, bot - top + 14, 8); g.fill(); g.fillStyle = vgrad(g, top - 8, bot, '#b0733a', '#7a4a22'); rr(g, 4, top - 8, W - 8, bot - top + 16, 8); g.fill(); g.strokeStyle = '#4e2c12'; g.lineWidth = 2; g.stroke()
  g.fillStyle = vgrad(g, top, bot, '#2a6349', '#153a2a'); g.fillRect(12, top, W - 24, bot - top); g.strokeStyle = 'rgba(255,255,255,.05)'; g.lineWidth = 14; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(24 + i * W / 5, top + 10); g.quadraticCurveTo(60 + i * W / 5, top + 40, 30 + i * W / 5, bot - 10); g.stroke() }
  g.textAlign = 'left'; ['if (aprobado) {', '  fiesta();', '} else {', '  septiembre();', '}'].forEach((t, i) => chalk(g, t, 20, top + 16 + i * 16, 11, 0.62))
  g.textAlign = 'right'; chalk(g, 'EXAMEN HOY', W - 20, top + 16, 13, 0.85); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 2; g.beginPath(); g.moveTo(W - 102, top + 25); g.quadraticCurveTo(W - 60, top + 29, W - 20, top + 24); g.stroke(); chalk(g, '01010000', W - 20, top + 44, 11, 0.5); chalk(g, '0 + 0 = 0', W - 20, top + 62, 11, 0.5); chalk(g, 'Nota: ___ /10', W - 20, top + 80, 11, 0.5); g.textAlign = 'center'
  if (bot - top > 130) { g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 2; const nx = 48, ny = bot - 26; for (const [dy, q] of [[8, 11], [-7, 7.5]]) { g.beginPath(); g.arc(nx, ny + dy, q, 0, TAU); g.stroke() } g.strokeStyle = 'rgba(255,120,130,.6)'; g.beginPath(); g.moveTo(nx - 8, ny - 14); g.lineTo(nx + 3, ny - 26); g.lineTo(nx + 8, ny - 14); g.closePath(); g.stroke() }
  box(g, 6, bot + 3, W - 12, 7, '#8a5628', 2); box(g, W * 0.2, bot, 14, 4, '#fff', 1); box(g, W * 0.2 + 20, bot, 10, 4, '#ffd23f', 1); box(g, W * 0.72, bot - 3, 24, 7, '#3a4a78', 2)
  garland(g, 0, top - 14, W / 2, top - 14, 5, 9); garland(g, W / 2, top - 14, W, top - 14, 5, 9)
  planks(g, W, fl, H, ['#3b3a6b', '#2a2b57', '#1d2048'], 'rgba(10,12,40,.4)')
  // pupitres con exámenes, muy apagados
  for (let q = 0; q < 2; q++) for (let c = 0; c < 4; c++) { const y = minPY + 26 + q * (maxPY - minPY) * 0.52, s = 1 + q * 0.25, w = W * 0.17 * s, x = W / 2 + (c - 1.5) * W * 0.235 * s - w / 2; g.fillStyle = 'rgba(8,10,34,.35)'; g.beginPath(); g.ellipse(x + w / 2, y + 40 * s, w * 0.56, 6, 0, 0, TAU); g.fill(); g.fillStyle = '#23264f'; g.fillRect(x + 5, y + 12, 4, 26 * s); g.fillRect(x + w - 9, y + 12, 4, 26 * s); box(g, x, y, w, 13 * s, '#47406f', 3); g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(x + 2, y + 1, w - 4, 3); g.save(); g.translate(x + w * 0.45, y + 5); g.rotate(-0.12); g.fillStyle = 'rgba(235,240,255,.3)'; g.fillRect(-9, -4, 18, 9); g.fillStyle = 'rgba(255,90,110,.5)'; g.fillRect(3, -2, 4, 3); g.restore() }
}
function flag(g, x, y, s, cols) { g.strokeStyle = '#d9b04a'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 92 * s); g.stroke(); circ(g, x, y, 4, '#ffd23f'); const h = 60 * s / cols.reduce((a, c) => a + c[1], 0); let u = 0; for (const [c, k] of cols) { g.fillStyle = c; g.beginPath(); g.moveTo(x, y + 6 + u); g.quadraticCurveTo(x + 14 * s, y + 14 + u, x + 24 * s, y + 10 + u); g.lineTo(x + 24 * s, y + 10 + u + h * k); g.quadraticCurveTo(x + 14 * s, y + 14 + u + h * k, x, y + 6 + u + h * k); g.fill(); u += h * k } }
function tribunal(g, { W, H, top, baseY, bh, minPY }) {
  const fl = minPY - 26, dy = baseY + bh * 0.22
  g.fillStyle = vgrad(g, 0, fl, '#3f1a22', '#5e2a2a'); g.fillRect(0, 0, W, fl)
  for (let x = 0; x < W; x += 58) { g.fillStyle = 'rgba(255,200,150,.06)'; g.fillRect(x + 6, top + 28, 46, fl - top - 60); g.strokeStyle = 'rgba(0,0,0,.28)'; g.lineWidth = 2; g.strokeRect(x + 6, top + 28, 46, fl - top - 60); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x, 0, 2, fl) }
  // foco sobre el presidente
  g.fillStyle = 'rgba(255,226,160,.10)'; g.beginPath(); g.moveTo(W / 2 - 16, 0); g.lineTo(W / 2 + 16, 0); g.lineTo(W * 0.86, fl); g.lineTo(W * 0.14, fl); g.fill(); glow(g, W / 2, baseY, 130, '255,220,150', 0.22)
  // lámpara
  g.strokeStyle = '#d9b04a'; g.lineWidth = 3
  for (const x of [W * 0.27, W * 0.73]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, top + 34); g.stroke(); g.beginPath(); g.arc(x, top + 34, 17, 0, Math.PI); g.stroke(); for (const k of [-17, 0, 17]) { glow(g, x + k, top + 28 + (k ? 0 : 16), 20, '255,214,120', 0.5); g.fillStyle = '#fff3c8'; g.beginPath(); g.ellipse(x + k, top + 28 + (k ? 0 : 16), 3.4, 5.4, 0, 0, TAU); g.fill() } }
  flag(g, 54, dy - 78, 0.85, [['#d9303e', 1], ['#ffcf3f', 2], ['#d9303e', 1]]); flag(g, W - 78, dy - 78, 0.85, [['#2f8a4e', 1], ['#f5f7ff', 1], ['#2f8a4e', 1]])
  // pancarta
  g.fillStyle = '#e8b83a'; g.beginPath(); g.moveTo(W / 2 - 126, top - 2); g.lineTo(W / 2 - 108, top - 2); g.lineTo(W / 2 - 108, top + 20); g.lineTo(W / 2 - 126, top + 20); g.lineTo(W / 2 - 119, top + 9); g.fill(); g.beginPath(); g.moveTo(W / 2 + 126, top - 2); g.lineTo(W / 2 + 108, top - 2); g.lineTo(W / 2 + 108, top + 20); g.lineTo(W / 2 + 126, top + 20); g.lineTo(W / 2 + 119, top + 9); g.fill()
  g.fillStyle = vgrad(g, top - 5, top + 17, '#ffe27a', '#ffc93c'); rr(g, W / 2 - 113, top - 5, 226, 22, 5); g.fill(); g.strokeStyle = '#a5701a'; g.lineWidth = 1.6; g.stroke(); g.fillStyle = '#5c1b2b'; g.font = '900 11px system-ui'; g.fillText('TRIBUNAL DE OPOSICIONES 2026', W / 2, top + 6.5)
  // mesa con mantel
  g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(W * 0.05, dy + 34, W * 0.9, 14); g.fillStyle = vgrad(g, dy, dy + 42, '#8a5228', '#5a3015'); rr(g, W * 0.05, dy, W * 0.9, 42, 5); g.fill(); g.strokeStyle = '#351a0a'; g.lineWidth = 2; g.stroke(); g.fillStyle = 'rgba(255,220,170,.25)'; g.fillRect(W * 0.05 + 4, dy + 3, W * 0.9 - 8, 3); g.strokeStyle = 'rgba(0,0,0,.28)'; for (let k = 0; k < 4; k++) g.strokeRect(W * (0.09 + k * 0.215), dy + 11, W * 0.18, 24)
  g.fillStyle = vgrad(g, dy + 9, dy + 26, '#ffe27a', '#e0a52a'); rr(g, W * 0.2, dy + 12, 76, 18, 3); g.fill(); g.fillStyle = '#3e230f'; g.font = '900 9.5px system-ui'; g.fillText('PRESIDENTE', W * 0.2 + 38, dy + 21.5)
  for (let i = 0; i < 6; i++) box(g, W * 0.94 - 58 + (i * 5) % 4, dy - 6 - i * 5, 42, 5, i % 2 ? '#fffbe9' : '#e2d8bb', 1); box(g, W * 0.94 - 40, dy - 34, 12, 5, '#e0344c', 1)
  g.fillStyle = '#e8c860'; g.beginPath(); g.arc(W * 0.94 - 76, dy - 1, 9, Math.PI, 0); g.fill(); box(g, W * 0.94 - 87, dy - 3, 22, 4, '#a5701a', 2); circ(g, W * 0.94 - 76, dy - 11, 2.2, '#a5701a')
  g.strokeStyle = '#2a2230'; g.lineWidth = 3; g.beginPath(); g.moveTo(W * 0.24, dy); g.quadraticCurveTo(W * 0.24, dy - 22, W * 0.3, dy - 26); g.stroke(); g.fillStyle = '#4a4458'; g.beginPath(); g.ellipse(W * 0.31, dy - 27, 6, 4, -0.4, 0, TAU); g.fill()
  // suelo: alfombra y butacas apagadas
  planks(g, W, fl, H, ['#4a1a28', '#3a1222', '#280b19'], 'rgba(0,0,0,.18)'); poly(g, 'rgba(190,40,60,.28)', [W * 0.36, fl], [W * 0.64, fl], [W * 0.84, H], [W * 0.16, H]); g.strokeStyle = 'rgba(255,210,90,.22)'; g.lineWidth = 3; g.beginPath(); g.moveTo(W * 0.375, fl); g.lineTo(W * 0.19, H); g.moveTo(W * 0.625, fl); g.lineTo(W * 0.81, H); g.stroke()
  // telones
  for (const s of [0, 1]) {
    const X = (x) => (s ? W - x : x), n = 5
    for (let k = 0; k < n; k++) { const a = k * 11, cg = g.createLinearGradient(X(a), 0, X(a + 13), 0); cg.addColorStop(0, '#7a0f1f'); cg.addColorStop(0.45, '#d42a42'); cg.addColorStop(1, '#6a0c1a'); g.fillStyle = cg; g.beginPath(); g.moveTo(X(a), 0); g.lineTo(X(a + 13), 0); g.quadraticCurveTo(X(a * 0.9 + 12), H * 0.3, X(5 + a * 0.28), H * 0.42); g.lineTo(X(a * 0.28), H * 0.42); g.quadraticCurveTo(X(a * 0.9), H * 0.3, X(a), 0); g.fill(); g.beginPath(); g.moveTo(X(a * 0.28), H * 0.42); g.lineTo(X(5 + a * 0.28), H * 0.42); g.quadraticCurveTo(X(a * 0.6 + 8), H * 0.55, X(a * 0.62 + 9), H * 0.72); g.lineTo(X(a * 0.62), H * 0.72); g.fill() }
    g.fillStyle = '#ffd23f'; rr(g, s ? W - 20 : 0, H * 0.415, 20, 9, 4); g.fill(); g.strokeStyle = '#e0a52a'; g.lineWidth = 2; for (let k = 0; k < 9; k++) { g.beginPath(); g.moveTo(X(2 + k * 4), H * 0.72); g.lineTo(X(2 + k * 4), H * 0.72 + 7); g.stroke() }
  }
  g.fillStyle = vgrad(g, 0, 26, '#8a1426', '#c22238'); g.beginPath(); g.moveTo(0, 0); g.lineTo(W, 0); g.lineTo(W, 14); const n = 7; for (let k = 0; k < n; k++) { const x = W - (k + 1) * W / n; g.quadraticCurveTo(x + W / n / 2, 40, x, 14) } g.fill()
}
function quirofano(g, { W, H, top, baseY, bh, bw, minPY }) { // las paredes son translúcidas para que se note el enfado
  const fl = minPY - 26
  g.fillStyle = 'rgba(70,190,200,.20)'; g.fillRect(0, 0, W, fl); g.strokeStyle = 'rgba(190,245,255,.13)'; g.lineWidth = 1.4; for (let y = 6, r = 0; y < fl; y += 20, r++) for (let x = r % 2 ? -18 : 0; x < W; x += 36) g.strokeRect(x, y, 36, 20)
  g.fillStyle = 'rgba(20,90,110,.45)'; g.fillRect(0, fl - 44, W, 44); g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(0, fl - 46, W, 3)
  // armario con botes
  const ay = top + 22; g.fillStyle = '#c5d6e2'; rr(g, 8, ay, 66, 74, 5); g.fill(); g.strokeStyle = '#6a8296'; g.lineWidth = 2; g.stroke(); g.fillStyle = '#2a4a62'; g.fillRect(13, ay + 5, 56, 64); g.fillStyle = '#c5d6e2'; g.fillRect(13, ay + 35, 56, 4); g.fillRect(39, ay + 5, 3, 64)
  for (let k = 0; k < 8; k++) { const x = 16 + (k % 4) * 13 + (k % 4 > 1 ? 2 : 0), y = ay + (k < 4 ? 17 : 51); box(g, x, y, 9, 17, ['#ff8fa0', '#7dffb0', '#ffe066', '#7fd3ff'][(k * 3) % 4], 2); box(g, x + 1, y - 4, 7, 5, '#fff', 1); g.fillStyle = 'rgba(255,255,255,.8)'; g.fillRect(x + 1, y + 6, 7, 5) }
  // reloj
  circ(g, W - 40, ay + 14, 19, '#dfe9f2'); circ(g, W - 40, ay + 14, 15.5, '#fff'); g.strokeStyle = '#25304a'; g.lineWidth = 2.4; g.lineCap = 'round'; g.beginPath(); g.moveTo(W - 40, ay + 14); g.lineTo(W - 40, ay + 4); g.moveTo(W - 40, ay + 14); g.lineTo(W - 33, ay + 17); g.stroke(); g.lineCap = 'butt'
  // lámpara de quirófano con su haz
  g.fillStyle = 'rgba(235,250,255,.13)'; g.beginPath(); g.moveTo(W / 2 - 40, top + 4); g.lineTo(W / 2 + 40, top + 4); g.lineTo(W * 0.92, fl); g.lineTo(W * 0.08, fl); g.fill(); glow(g, W / 2, top + 10, bw * 1.1, '230,250,255', 0.5)
  g.strokeStyle = '#9fb0c0'; g.lineWidth = 5; g.beginPath(); g.moveTo(W / 2 + 50, 0); g.lineTo(W / 2 + 50, top - 22); g.lineTo(W / 2, top - 12); g.stroke(); g.fillStyle = vgrad(g, top - 18, top + 8, '#eef4f9', '#a9bac9'); g.beginPath(); g.ellipse(W / 2, top - 4, 48, 14, 0, 0, TAU); g.fill(); g.strokeStyle = '#6a8296'; g.lineWidth = 2; g.stroke(); for (const k of [-28, -10, 10, 28]) { glow(g, W / 2 + k, top + 1, 16, '255,250,210', 0.7); g.fillStyle = '#fffbe0'; g.beginPath(); g.ellipse(W / 2 + k, top, 7, 4.4, 0, 0, TAU); g.fill() }
  // monitor
  const mx = W - 82, my = baseY + bh * 0.02; g.fillStyle = '#5a6a7c'; g.fillRect(mx + 35, my + 54, 5, fl - my - 58); g.fillRect(mx + 20, fl - 7, 35, 5); g.fillStyle = '#e4ebf2'; rr(g, mx, my, 76, 56, 7); g.fill(); g.strokeStyle = '#5a6a7c'; g.lineWidth = 2; g.stroke(); g.fillStyle = '#04150f'; rr(g, mx + 5, my + 5, 66, 40, 3); g.fill()
  g.strokeStyle = '#7dffb0'; g.lineWidth = 1.8; g.beginPath(); [[0, 0], [10, 0], [14, -9], [18, 9], [22, 0], [34, 0], [38, -9], [42, 9], [46, 0], [60, 0]].forEach(([a, b]) => g.lineTo(mx + 8 + a, my + 17 + b * 0.8)); g.stroke(); g.textAlign = 'left'; g.font = '900 9px monospace'; g.fillStyle = '#7dffb0'; g.fillText('♥180', mx + 8, my + 36); g.fillStyle = '#7fd3ff'; g.fillText('O2 99', mx + 40, my + 36); g.textAlign = 'center'; for (const [k, c] of [[0, '#ff5a6e'], [1, '#ffe066'], [2, '#7dffb0']]) circ(g, mx + 12 + k * 9, my + 50.5, 2.4, c)
  // gotero y bombona
  const gx = 46, gy = baseY - 4; g.strokeStyle = '#b9c8d6'; g.lineWidth = 3; g.beginPath(); g.moveTo(gx, gy); g.lineTo(gx, fl - 6); g.moveTo(gx - 13, gy); g.lineTo(gx + 13, gy); g.moveTo(gx - 13, fl - 5); g.lineTo(gx + 13, fl - 5); g.stroke(); g.fillStyle = 'rgba(210,240,255,.85)'; rr(g, gx - 20, gy + 3, 14, 24, 4); g.fill(); g.fillStyle = 'rgba(255,170,60,.9)'; rr(g, gx - 19, gy + 14, 12, 12, 3); g.fill(); g.fillStyle = '#7a3a00'; g.font = '900 6px system-ui'; g.fillText('CAFÉ', gx - 13, gy + 20); g.strokeStyle = 'rgba(255,190,110,.8)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(gx - 13, gy + 27); g.quadraticCurveTo(gx - 18, gy + 60, gx + 14, gy + 58); g.stroke()
  g.fillStyle = vgrad(g, fl - 66, fl, '#49c07f', '#1f7a4c'); rr(g, 10, fl - 62, 20, 56, 9); g.fill(); g.strokeStyle = '#12492d'; g.lineWidth = 2; g.stroke(); box(g, 16, fl - 70, 8, 9, '#dfe9f2', 2)
  // suelo de baldosas brillantes
  g.fillStyle = 'rgba(20,60,90,.35)'; g.fillRect(0, fl, W, H - fl); g.strokeStyle = 'rgba(190,240,255,.07)'; g.lineWidth = 1.5; for (let i = -9; i <= 9; i++) { g.beginPath(); g.moveTo(W / 2 + i * W * 0.09, fl); g.lineTo(W / 2 + i * W * 0.3, H); g.stroke() } for (let k = 1; k < 8; k++) { const y = fl + (H - fl) * (k / 8) ** 1.6; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke() }
  g.fillStyle = 'rgba(230,250,255,.05)'; g.beginPath(); g.ellipse(W / 2, fl + (H - fl) * 0.45, W * 0.42, (H - fl) * 0.3, 0, 0, TAU); g.fill()
}
export function paintJefe(g, p, m) { g.textAlign = 'center'; g.textBaseline = 'middle'; [aula, tribunal, quirofano][p](g, m) }
