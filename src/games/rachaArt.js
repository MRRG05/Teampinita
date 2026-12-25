// Dibujos de «Que no se rompa la racha»: escenarios del año, la llama, Miguel y Claudia, El Bajón y las tarjetas del móvil.
import { headSrc, maneSrc, shirtOf } from './paulaArt'
import { makeRng } from './rng'

const TAU = 6.2832
export const rr = (g, x, y, w, h, r) => { r = Math.min(r, w / 2, h / 2); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath() }
const circ = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill() }
const ell = (g, x, y, a, b, c, rot = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, a, b, rot, 0, TAU); g.fill() }
const R = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h) }
const P = (g, c, ...p) => { g.fillStyle = c; g.beginPath(); p.forEach(([x, y]) => g.lineTo(x, y)); g.closePath(); g.fill() }
const box = (g, x, y, w, h, r, c) => { g.fillStyle = c; rr(g, x, y, w, h, r); g.fill() }
const line = (g, c, w, ...p) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); p.forEach(([x, y]) => g.lineTo(x, y)); g.stroke() }
const vg = (g, y0, y1, ...cs) => { const q = g.createLinearGradient(0, y0, 0, y1); cs.forEach((c, i) => q.addColorStop(i / (cs.length - 1), c)); return q }
const hg = (g, x0, x1, ...cs) => { const q = g.createLinearGradient(x0, 0, x1, 0); cs.forEach((c, i) => q.addColorStop(i / (cs.length - 1), c)); return q }
const glow = (g, x, y, r, rgb, a) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${rgb},${a})`); q.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2) }
const arch = (g, x, y, w, h, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(x, y + h); g.lineTo(x, y + w / 2); g.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0); g.lineTo(x + w, y + h); g.fill() }

// ---------- escenarios: el año entero que dura la racha. gy = suelo donde arde la llama ----------
function giralda(g, x, b, s, c) {
  g.save(); g.translate(x, b); g.scale(s, s); g.fillStyle = hg(g, -20, 20, c[0], c[1], c[2]); g.fillRect(-20, -150, 40, 150); g.fillRect(-15, -186, 30, 36); g.fillRect(-10, -206, 20, 20)
  R(g, -23, -154, 46, 5, c[0]); R(g, -18, -189, 36, 4, c[0]); R(g, -12, -209, 24, 4, c[0])
  for (let k = 0; k < 4; k++) { const y = -142 + k * 35; for (const u of [-14, 7]) arch(g, u, y, 7, 25, c[2]); arch(g, -4, y + 3, 8, 21, c[3]) }
  for (const u of [-11, -3, 5]) arch(g, u, -181, 6, 22, c[3]); arch(g, -4, -203, 8, 14, c[3]); P(g, c[1], [-9, -209], [0, -226], [9, -209]); line(g, c[0], 2, [0, -224], [0, -240]); P(g, c[0], [0, -241], [9, -236], [0, -231]); g.restore()
}
function casas(g, W, b, K, walls, roof, win, seed) {
  const r = makeRng(seed); let x = -10
  while (x < W + 10) {
    const w = (46 + r.next() * 26) * K, h = (46 + r.next() * 40) * K, y = b - h; R(g, x, y, w, h + 2, r.pick(walls)); g.fillStyle = hg(g, x, x + w, 'rgba(0,0,0,0)', 'rgba(20,10,40,.25)'); g.fillRect(x, y, w, h)
    P(g, roof, [x - 3, y + 1], [x + 8, y - 12 * K], [x + w - 8, y - 12 * K], [x + w + 3, y + 1])
    for (let v = y + 11 * K; v < b - 18 * K; v += 22 * K) for (let u = x + 8 * K; u < x + w - 12 * K; u += 17 * K) arch(g, u, v, 8 * K, 13 * K, r.next() < 0.6 ? win[0] : win[1])
    x += w
  }
}
const pino = (g, x, y, s, c, sn) => { g.save(); g.translate(x, y); g.scale(s, s); R(g, -4, -6, 8, 9, '#4a2c1c'); for (const [a, w, h] of [[0, 34, 40], [-24, 27, 36], [-46, 19, 32]]) { P(g, c, [0, a - h], [w, a - 4], [-w, a - 4]); if (sn) P(g, sn, [0, a - h], [w * 0.42, a - h * 0.62], [w * 0.1, a - h * 0.7], [-w * 0.15, a - h * 0.58], [-w * 0.42, a - h * 0.62]) } g.restore() }
const estrellas = (g, W, h, n, seed) => { const r = makeRng(seed); for (let i = 0; i < n; i++) { g.globalAlpha = 0.3 + r.next() * 0.6; circ(g, r.next() * W, r.next() * h, r.next() < 0.15 ? 1.8 : 1, '#fff') } g.globalAlpha = 1 }
function cuerda(g, x0, y0, x1, y1, sag, n, fn) { const q = (t) => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * sag]; g.strokeStyle = 'rgba(40,20,40,.7)'; g.lineWidth = 1.4; g.beginPath(); for (let i = 0; i <= 16; i++) g.lineTo(...q(i / 16)); g.stroke(); for (let i = 0; i < n; i++) fn(...q((i + 0.5) / n), i) }
const nube = (g, x, y, s, c) => { for (const [a, b, r] of [[0, 0, 20], [22, 4, 15], [-22, 5, 14], [9, -10, 15]]) circ(g, x + a * s, y + b * s, r * s, c) }

const ESC = {
  navidad(g, W, H, gy, K) {
    g.fillStyle = vg(g, 0, gy, '#0c1445', '#35478f', '#93a8dc'); g.fillRect(0, 0, W, H); estrellas(g, W, gy * 0.7, 70, 3); glow(g, W * 0.5, gy * 0.24, 70 * K, '255,246,214', 0.35); circ(g, W * 0.5, gy * 0.24, 17 * K, '#fff6d6')
    giralda(g, W * 0.12, gy, K * 0.95, ['#8f8fc6', '#6d6fae', '#4a4d8c', '#ffd98a']); casas(g, W, gy, K, ['#5b65a8', '#6a5c9c', '#4e5f9e', '#7a669e'], '#e9f1ff', ['#ffd37a', '#2c356e'], 5)
    pino(g, W * 0.9, gy + 6, 1.35 * K, '#1d6b4a', '#fff'); for (let i = 0; i < 9; i++) circ(g, W * 0.9 + Math.sin(i * 2.3) * 18 * K, gy - (8 + i * 9) * K, 2.6 * K, ['#ff5a6e', '#ffe066', '#7fd3ff'][i % 3])
    cuerda(g, -5, gy * 0.34, W + 5, gy * 0.34, 26 * K, 13, (x, y, i) => { const c = ['255,90,110', '255,224,102', '127,211,255', '125,255,176'][i % 4]; glow(g, x, y + 4, 13 * K, c, 0.5); ell(g, x, y + 5, 3.2 * K, 4.6 * K, `rgb(${c})`) })
    g.fillStyle = vg(g, gy, H, '#f7fbff', '#a9c1ea', '#6d86c4'); g.beginPath(); g.moveTo(0, gy - 4); g.quadraticCurveTo(W * 0.3, gy - 16 * K, W * 0.6, gy - 3); g.quadraticCurveTo(W * 0.85, gy + 6, W, gy - 8); g.lineTo(W, H); g.lineTo(0, H); g.fill()
  },
  primavera(g, W, H, gy, K) {
    g.fillStyle = vg(g, 0, gy, '#5aa9ea', '#a9dbf5', '#fff0d0'); g.fillRect(0, 0, W, H); glow(g, W * 0.5, gy * 0.22, 110 * K, '255,246,190', 0.7); circ(g, W * 0.5, gy * 0.22, 18 * K, '#fffbe0'); nube(g, W * 0.28, gy * 0.3, 0.8 * K, 'rgba(255,255,255,.85)'); nube(g, W * 0.78, gy * 0.18, 0.7 * K, 'rgba(255,255,255,.75)')
    casas(g, W, gy, K, ['#fff6e6', '#f6d9a0', '#fbead0', '#f3c0a0'], '#c8643a', ['#5f7f9a', '#8fb0c4'], 9); giralda(g, W * 0.86, gy, K * 1.05, ['#ffe2ae', '#e8b478', '#b87a50', '#7a4a34'])
    for (const [x, s] of [[W * 0.08, 1.1], [W * 0.31, 0.8], [W * 0.69, 0.8]]) { const q = s * K; R(g, x - 3 * q, gy - 34 * q, 6 * q, 36 * q, '#6b4526'); for (const [a, b, c] of [[0, -52, 21], [-13, -44, 14], [13, -44, 14], [0, -40, 15]]) circ(g, x + a * q, gy + b * q, c * q, b < -50 ? '#2f8a48' : '#379a52'); for (let i = 0; i < 13; i++) circ(g, x + Math.sin(i * 2.1) * 20 * q, gy - (34 + (i * 7) % 34) * q, (i % 3 ? 2 : 3.4) * q, i % 3 ? '#fff' : '#ff9d2e') }
    // capirotes de paso
    for (const [x, c] of [[W * 0.42, '#7a2f9a'], [W * 0.5, '#7a2f9a'], [W * 0.58, '#7a2f9a']]) { P(g, c, [x, gy - 50 * K], [x + 7 * K, gy - 26 * K], [x - 7 * K, gy - 26 * K]); P(g, '#fff', [x - 7 * K, gy - 26 * K], [x + 7 * K, gy - 26 * K], [x + 11 * K, gy], [x - 11 * K, gy]); line(g, '#f4e3b0', 2.4 * K, [x + 12 * K, gy], [x + 12 * K, gy - 34 * K]); glow(g, x + 12 * K, gy - 37 * K, 10 * K, '255,200,90', 0.8) }
    g.fillStyle = vg(g, gy - 4, H, '#e9c48e', '#c48f5e', '#8a5a44'); g.fillRect(0, gy - 4, W, H); g.fillStyle = 'rgba(255,255,255,.28)'; for (let i = 0; i < 40; i++) ell(g, (i * 61.7) % W, gy + 4 + (i * 23.3) % 60, 3, 1.6, i % 2 ? '#fff7ee' : '#ffc9dc')
  },
  feria(g, W, H, gy, K) {
    g.fillStyle = vg(g, 0, gy, '#1c1650', '#6a2f82', '#ff9a6a'); g.fillRect(0, 0, W, H); estrellas(g, W, gy * 0.5, 40, 8)
    // portada de la feria y noria
    const nx = W * 0.14, ny = gy - 74 * K, nr = 56 * K; line(g, '#3a2360', 4, [nx, ny], [nx - 26 * K, gy]); line(g, '#3a2360', 4, [nx, ny], [nx + 26 * K, gy]); g.strokeStyle = '#ffd98a'; g.lineWidth = 2.4; g.beginPath(); g.arc(nx, ny, nr, 0, TAU); g.stroke(); for (let i = 0; i < 12; i++) { const a = i * TAU / 12, x = nx + Math.cos(a) * nr, y = ny + Math.sin(a) * nr; line(g, 'rgba(255,217,138,.45)', 1, [nx, ny], [x, y]); circ(g, x, y, 6 * K, ['#ff5a6e', '#7fd3ff', '#ffe066', '#7dffb0'][i % 4]) }
    const px = W * 0.78, a = 58 * K; for (const s of [-1, 1]) { R(g, px + s * a - 9 * K, gy - 104 * K, 18 * K, 104 * K, '#e8455a'); R(g, px + s * a - 5 * K, gy - 98 * K, 10 * K, 98 * K, '#fff2d0'); circ(g, px + s * a, gy - 110 * K, 10 * K, '#ffd45a') } g.strokeStyle = '#e8455a'; g.lineWidth = 15 * K; g.beginPath(); g.arc(px, gy - 84 * K, a, Math.PI, 0); g.stroke(); g.strokeStyle = '#fff2d0'; g.lineWidth = 4 * K; g.beginPath(); g.arc(px, gy - 84 * K, a, Math.PI, 0); g.stroke(); for (let i = 0; i <= 10; i++) { const q = Math.PI + (i / 10) * Math.PI, x = px + Math.cos(q) * (a + 10 * K), y = gy - 84 * K + Math.sin(q) * (a + 10 * K); glow(g, x, y, 10 * K, '255,230,140', 0.8); circ(g, x, y, 2.3 * K, '#fff6c8') }
    // casetas de rayas
    const cw = W / 5; for (let i = 0; i < 5; i++) { const x = i * cw, y = gy - 34 * K, c = i % 2 ? '#2f9a5a' : '#d6283b'; R(g, x, y, cw, 36 * K, '#fff6e6'); for (let k = 0; k < 6; k++) if (k % 2 === 0) R(g, x + k * cw / 6, y, cw / 6, 36 * K, c); P(g, c, [x - 2, y], [x + cw / 2, y - 22 * K], [x + cw + 2, y]); P(g, '#fff6e6', [x + cw * 0.3, y], [x + cw / 2, y - 22 * K], [x + cw * 0.7, y]); arch(g, x + cw / 2 - 9 * K, gy - 25 * K, 18 * K, 27 * K, '#ffcf7a') }
    for (const [y, o] of [[0.3, 0], [0.46, 2]]) cuerda(g, -5, gy * y, W + 5, gy * y, 22 * K, 9, (x, v, i) => { const c = [['#ff5a6e', '255,90,110'], ['#ffffff', '255,240,200'], ['#5fd08a', '95,208,138'], ['#ffd45a', '255,212,90']][(i + o) % 4]; glow(g, x, v + 9 * K, 20 * K, c[1], 0.45); circ(g, x, v + 9 * K, 7.5 * K, c[0]); g.strokeStyle = 'rgba(90,30,60,.35)'; g.lineWidth = 1; for (const q of [3, 6.5]) { g.beginPath(); g.ellipse(x, v + 9 * K, q * K * 0.7, 7.5 * K, 0, 0, TAU); g.stroke() } })
    g.fillStyle = vg(g, gy - 3, H, '#f0bf6a', '#c9803c', '#6e3a34'); g.fillRect(0, gy - 3, W, H)
  },
  verano(g, W, H, gy, K) {
    g.fillStyle = vg(g, 0, gy, '#1f9be8', '#7fd8f5', '#fff3c8'); g.fillRect(0, 0, W, H); const sx = W * 0.5, sy = gy * 0.26; glow(g, sx, sy, 130 * K, '255,250,190', 0.85); circ(g, sx, sy, 24 * K, '#fffce0'); nube(g, W * 0.2, gy * 0.36, 0.7 * K, 'rgba(255,255,255,.8)'); nube(g, W * 0.84, gy * 0.3, 0.8 * K, 'rgba(255,255,255,.8)')
    const m = gy - 62 * K; g.fillStyle = vg(g, m, gy, '#1579c4', '#35c0d8', '#9ff0e0'); g.fillRect(0, m, W, 70 * K); for (let i = 0; i < 26; i++) ell(g, (i * 71.3) % W, m + 5 + (i * 13.7) % (46 * K), 12 * K, 1.2, 'rgba(255,255,255,.5)')
    P(g, '#fff', [W * 0.2, m + 6], [W * 0.2, m - 34 * K], [W * 0.2 + 22 * K, m + 2]); P(g, '#ff5a6e', [W * 0.2 - 3, m + 4], [W * 0.2 - 3, m - 24 * K], [W * 0.2 - 16 * K, m + 4]); P(g, '#8a4a2a', [W * 0.2 - 20 * K, m + 7], [W * 0.2 + 24 * K, m + 7], [W * 0.2 + 15 * K, m + 16 * K], [W * 0.2 - 12 * K, m + 16 * K])
    g.fillStyle = vg(g, gy - 14 * K, H, '#ffe9b0', '#f0c67a', '#c48a52'); g.beginPath(); g.moveTo(0, gy - 12 * K); for (let x = 0; x <= W; x += 10) g.lineTo(x, gy - 10 * K + Math.sin(x / 34) * 4 * K); g.lineTo(W, H); g.lineTo(0, H); g.fill()
    const som = (x, c, s) => { line(g, '#f4f4f4', 4 * K, [x, gy], [x + s * 9 * K, gy - 78 * K]); const X = x + s * 9 * K, Y = gy - 76 * K, q = 40 * K; for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#fff' : c; g.beginPath(); g.moveTo(X, Y - 4 * K); g.arc(X, Y + 8 * K, q, Math.PI + (i / 6) * Math.PI, Math.PI + ((i + 1) / 6) * Math.PI); g.fill() } }
    som(W * 0.1, '#ff5a6e', 1); som(W * 0.91, '#ffb52e', -1); box(g, W * 0.74, gy - 6 * K, 46 * K, 9 * K, 3, '#ff7ab0'); for (let k = 0; k < 4; k++) R(g, W * 0.74 + (5 + k * 11) * K, gy - 6 * K, 5 * K, 9 * K, '#fff')
    circ(g, W * 0.27, gy - 2, 9 * K, '#fff'); for (let i = 0; i < 3; i++) { g.fillStyle = ['#ff5a6e', '#ffe066', '#4aa8f0'][i]; g.beginPath(); g.moveTo(W * 0.27, gy - 2); g.arc(W * 0.27, gy - 2, 9 * K, i * 2.1, i * 2.1 + 1.05); g.fill() }
  },
  otono(g, W, H, gy, K) {
    g.fillStyle = vg(g, 0, gy, '#4a3a7a', '#e07a5a', '#ffd9a0'); g.fillRect(0, 0, W, H); glow(g, W * 0.5, gy * 0.72, 150 * K, '255,220,140', 0.6)
    for (let k = 0; k < 2; k++) { g.fillStyle = ['#9a4f62', '#7a3a52'][k]; g.beginPath(); g.moveTo(0, gy); for (let x = 0; x <= W; x += 12) g.lineTo(x, gy - (46 - k * 18) * K - Math.sin(x / (50 - k * 14) + k * 2) * 16 * K); g.lineTo(W, gy); g.fill() }
    for (const [x, s, c] of [[W * 0.08, 1.35, '#e0702a'], [W * 0.27, 0.85, '#c8452a'], [W * 0.74, 0.9, '#f0a030'], [W * 0.93, 1.4, '#d2542a']]) { const q = s * K; P(g, '#4a2a22', [x - 5 * q, gy + 2], [x - 2 * q, gy - 52 * q], [x + 2 * q, gy - 52 * q], [x + 5 * q, gy + 2]); for (const [a, b, r] of [[0, -78, 24], [-19, -62, 18], [19, -62, 18], [0, -55, 19]]) circ(g, x + a * q, gy + b * q, r * q, c); for (let i = 0; i < 10; i++) circ(g, x + Math.sin(i * 2.7) * 26 * q, gy - (48 + (i * 11) % 44) * q, 5 * q, 'rgba(255,220,120,.35)') }
    g.fillStyle = vg(g, gy - 3, H, '#b5683a', '#7a4034', '#43243a'); g.fillRect(0, gy - 3, W, H); for (let i = 0; i < 70; i++) ell(g, (i * 47.3) % W, gy + (i * 17.9) % 70, 5 * K, 2.6 * K, ['#ffb43c', '#e0602a', '#ffd873', '#b8382a'][i % 4], i)
    for (const [x, s] of [[W * 0.36, 0.8], [W * 0.64, 1]]) { const q = s * K, y = gy + 1; for (const a of [-9, 0, 9]) ell(g, x + a * q, y - 9 * q, 9 * q, 11 * q, a ? '#e8741a' : '#ff9433'); R(g, x - 2 * q, y - 25 * q, 4 * q, 8 * q, '#4f7a2a'); for (const a of [-6, 6]) P(g, '#4a1a08', [x + a * q, y - 15 * q], [x + (a + 4) * q, y - 9 * q], [x + (a - 4) * q, y - 9 * q]); P(g, '#4a1a08', [x - 9 * q, y - 6 * q], [x + 9 * q, y - 6 * q], [x, y - 1 * q]) }
  },
  azotea(g, W, H, gy, K) {
    g.fillStyle = vg(g, 0, gy, '#07060f', '#1c1636', '#4a2f66'); g.fillRect(0, 0, W, H); estrellas(g, W, gy * 0.4, 24, 12); for (let i = 0; i < 9; i++) nube(g, (i * 0.137 + 0.02) * W, gy * (0.1 + (i % 3) * 0.07), (1.2 + (i % 2) * 0.5) * K, ['rgba(38,32,66,.8)', 'rgba(54,44,88,.65)'][i % 2])
    casas(g, W, gy - 8 * K, K * 0.8, ['#231d44', '#2c2350', '#1e1a3c'], '#19142f', ['#ffcf73', '#15122c'], 21); giralda(g, W * 0.5, gy, K * 0.92, ['#5d4a80', '#443566', '#2c2348', '#ffcf73'])
    for (const s of [0.05, 0.95]) { const x = W * s; R(g, x - 13 * K, gy - 44 * K, 26 * K, 46 * K, '#6d3a44'); R(g, x - 17 * K, gy - 50 * K, 34 * K, 9 * K, '#8a4a54'); R(g, x - 17 * K, gy - 53 * K, 34 * K, 5 * K, '#e8efff') }
    line(g, '#8d86b8', 2.5, [W * 0.27, gy], [W * 0.27, gy - 70 * K]); for (const q of [66, 57, 48]) line(g, '#8d86b8', 2, [W * 0.27 - (q - 38) * 0.6 * K, gy - q * K], [W * 0.27 + (q - 38) * 0.6 * K, gy - q * K])
    cuerda(g, 0, gy - 40 * K, W, gy - 40 * K, 20 * K, 11, (x, y, i) => { const c = ['255,90,110', '255,224,102', '127,211,255', '125,255,176'][i % 4]; glow(g, x, y + 4, 12 * K, c, 0.5); ell(g, x, y + 5, 3 * K, 4.4 * K, `rgb(${c})`) })
    g.fillStyle = vg(g, gy - 2, H, '#5a3a5c', '#33213f', '#160f24'); g.fillRect(0, gy - 2, W, H); g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 1.4; for (let v = gy + 12, i = 0; v < H; v += 16 + i * 3, i++) { g.beginPath(); g.moveTo(0, v); g.lineTo(W, v); g.stroke() } for (let i = -6; i <= 6; i++) { g.beginPath(); g.moveTo(W / 2 + i * 38 * K, gy); g.lineTo(W / 2 + i * 90 * K, H); g.stroke() }
    ell(g, W * 0.3, gy + 4, 80 * K, 5 * K, 'rgba(240,246,255,.8)'); ell(g, W * 0.86, gy + 5, 60 * K, 4 * K, 'rgba(240,246,255,.8)')
  },
}
export const paintEsc = (g, k, W, H, gy, K) => ESC[k](g, W, H, gy, K)

// ---------- la llama ----------
export const TIERS = [['#ff5a1f', '#ff9a2e', '#ffe066', '255,140,50'], ['#f03a2e', '#ff7a1f', '#ffd23f', '255,110,50'], ['#d81b7a', '#ff4d8d', '#ffc2dd', '255,80,150'], ['#5a2be0', '#a14dff', '#ffd0ff', '170,90,255'], ['#1f7bff', '#3fd0ff', '#eaffff', '80,190,255']]
const GRIS = ['#5a5f78', '#8a90a8', '#c5cad8', '150,160,190']
function lengua(g, r, t, k) {
  const a = Math.sin(t * 7 + k) * 0.09, b = Math.sin(t * 9 + k * 2 + 1) * 0.1, c = Math.sin(t * 8 + k * 3 + 2) * 0.1
  g.beginPath(); g.moveTo(0, r * 0.95); g.bezierCurveTo(r * 0.72, r * 0.95, r, r * 0.45, r * 0.93, -r * 0.05); g.bezierCurveTo(r * 0.88, -r * 0.42, r * 0.7, -r * 0.55, r * (0.66 + b), -r * (0.98 + b)); g.bezierCurveTo(r * 0.45, -r * 0.8, r * 0.42, -r * 0.7, r * 0.36, -r * 0.6)
  g.bezierCurveTo(r * 0.4, -r * 1.02, r * 0.18, -r * 1.3, r * a * 2, -r * (1.72 + a)); g.bezierCurveTo(-r * 0.06, -r * 1.25, -r * 0.44, -r * 1.05, -r * 0.46, -r * 0.6); g.bezierCurveTo(-r * 0.55, -r * 0.7, -r * 0.62, -r * 0.8, -r * (0.68 + c), -r * (1.05 + c))
  g.bezierCurveTo(-r * 0.78, -r * 0.6, -r * 0.96, -r * 0.4, -r * 0.95, 0); g.bezierCurveTo(-r, r * 0.5, -r * 0.72, r * 0.95, 0, r * 0.95); g.closePath()
}
// mood: ok | risa | susto | glass (reloj de arena) | off
export function drawLlama(g, x, y, r, t, { mood = 'ok', tier = 0, pop = 0 } = {}) {
  const c = mood === 'glass' || mood === 'off' ? GRIS : TIERS[tier], q = 1 + pop * 0.25
  g.save(); g.translate(x, y); if (mood !== 'off') glow(g, 0, -r * 0.2, r * 2.6 * q, c[3], mood === 'glass' ? 0.25 : 0.5); g.scale(q * (1 + Math.sin(t * 5) * 0.015), q * (1 + Math.cos(t * 5) * 0.025))
  g.lineJoin = 'round'; lengua(g, r, t, 0); g.fillStyle = c[0]; g.fill(); g.lineWidth = r * 0.07; g.strokeStyle = 'rgba(60,10,20,.55)'; g.stroke()
  g.save(); g.translate(0, r * 0.16); lengua(g, r * 0.77, t, 1.4); g.fillStyle = c[1]; g.fill(); g.translate(0, r * 0.14); lengua(g, r * 0.52, t, 2.9); g.fillStyle = c[2]; g.fill(); g.restore()
  if (tier === 4) for (let i = 0; i < 6; i++) { const a = t * 1.6 + i * 1.047; circ(g, Math.cos(a) * r * 1.25, Math.sin(a) * r * 0.5 - r * 0.2, r * 0.07, '#fff') }
  // cara
  const ey = r * 0.18, ex = r * 0.3, ink = '#3a0f1a', blink = mood === 'ok' && t % 3.4 < 0.13
  if (mood === 'risa') for (const s of [-1, 1]) { g.strokeStyle = ink; g.lineWidth = r * 0.09; g.lineCap = 'round'; g.beginPath(); g.arc(s * ex, ey + r * 0.05, r * 0.12, Math.PI * 1.05, -0.15); g.stroke() }
  else if (mood === 'off') for (const s of [-1, 1]) { line(g, ink, r * 0.07, [s * ex - r * 0.09, ey - r * 0.09], [s * ex + r * 0.09, ey + r * 0.09]); line(g, ink, r * 0.07, [s * ex + r * 0.09, ey - r * 0.09], [s * ex - r * 0.09, ey + r * 0.09]) }
  else for (const s of [-1, 1]) { const big = mood === 'susto' || mood === 'glass'; if (big) circ(g, s * ex, ey, r * 0.18, '#fff'); ell(g, s * ex, ey, r * (big ? 0.08 : 0.11), r * (blink ? 0.02 : big ? 0.09 : 0.15), ink); if (!blink) circ(g, s * ex + r * 0.035, ey - r * 0.05, r * 0.04, '#fff') }
  g.fillStyle = '#8a1a2e'; g.beginPath(); if (mood === 'risa') { g.arc(0, ey + r * 0.2, r * 0.2, 0, Math.PI); g.fill() } else if (mood === 'ok') { g.arc(0, ey + r * 0.2, r * 0.12, 0, Math.PI); g.fill() } else { g.ellipse(0, ey + r * 0.34, r * 0.1, r * 0.13, 0, 0, TAU); g.fill() }
  if (mood !== 'off' && mood !== 'glass') for (const s of [-1, 1]) ell(g, s * r * 0.55, ey + r * 0.18, r * 0.12, r * 0.07, 'rgba(255,90,110,.45)')
  if (mood === 'susto' || mood === 'glass') { const d = (t * 1.3) % 1; g.globalAlpha = 1 - d; ell(g, r * 0.72, -r * 0.2 + d * r * 0.6, r * 0.08, r * 0.13, '#9fe3ff'); g.globalAlpha = 1 }
  g.restore()
}

// ---------- Miguel y Claudia de cuerpo entero, con el móvil. Cada postura se pinta una vez ----------
const imgs = {}
const img = (src) => { if (!imgs[src]) { imgs[src] = new Image(); imgs[src].src = src } return imgs[src] }
const ok = (im) => im.complete && im.naturalWidth
export const DUO_MOODS = ['idle', 'happy', 'oops', 'sad']
export const cargarDuo = () => ['miguel', 'claudia'].forEach((k) => { DUO_MOODS.forEach((m) => img(headSrc(k, m))); if (maneSrc(k)) img(maneSrc(k)) })
const COLOR = { miguel: ['#2f6fb0', '#2c3350', '#f0bd95', '#2f7fd6'], claudia: ['#ff8fb5', '#6a4a8c', '#f6cfac', '#ff6fa8'] }
function cuerpo(g, k, pose) {
  const [shirt, legs, skin, caso] = COLOR[k], up = pose === 'salta', wo = pose === 'susto', th = pose === 'lanza'
  const S = (c, w, ...p) => line(g, c, w, ...p)
  if (up) { S(legs, 8.5, [-6, -18], [-13, -6]); S(legs, 8.5, [6, -18], [13, -6]); ell(g, -15, -3, 7, 4, '#3a2030', 0.4); ell(g, 15, -3, 7, 4, '#3a2030', -0.4) } else { S(legs, 8.5, [-5.5, -18], [-6, -4]); S(legs, 8.5, [5.5, -18], [6, -4]); ell(g, -8, -1.5, 7, 4, '#3a2030'); ell(g, 8, -1.5, 7, 4, '#3a2030') }
  if (k === 'claudia') P(g, legs, [-11, -26], [11, -26], [15, -11], [-15, -11])
  g.fillStyle = shirt; g.beginPath(); g.moveTo(-10, -39); g.quadraticCurveTo(0, -43, 10, -39); g.quadraticCurveTo(14, -30, 12.5, -17); g.lineTo(-12.5, -17); g.quadraticCurveTo(-14, -30, -10, -39); g.fill(); g.strokeStyle = 'rgba(40,20,40,.35)'; g.lineWidth = 1.4; g.stroke()
  circ(g, 0, -28, 5.4, 'rgba(255,255,255,.9)'); g.save(); g.translate(0, -27.4); g.scale(0.23, 0.23); lengua(g, 13, 0, 0); g.fillStyle = '#ff7a1f'; g.fill(); g.restore() // camiseta de la racha
  const movil = (x, y, rot) => { g.save(); g.translate(x, y); g.rotate(rot); box(g, -6, -10, 12, 20, 3, caso); box(g, -4.4, -8, 8.8, 15.5, 1.5, '#dff6ff'); circ(g, 0, 0, 2.6, '#ff7a1f'); g.restore() }
  if (up) { S(shirt, 7, [-10, -36], [-21, -50]); S(shirt, 7, [10, -36], [21, -50]); circ(g, -23, -53, 4.4, skin); movil(23, -60, 0.2); circ(g, 23, -54, 4.4, skin) }
  else if (wo) { S(shirt, 7, [-10, -36], [-19, -30], [-17, -42]); S(shirt, 7, [10, -36], [19, -30], [17, -42]) }
  else if (th) { S(shirt, 7, [-10, -36], [-17, -26]); circ(g, -17, -23, 4.4, skin); S(shirt, 7, [10, -36], [22, -40]); movil(28, -44, 0.5); circ(g, 25, -41, 4.4, skin) }
  else { S(shirt, 7, [-10, -36], [-15, -26], [-5, -23]); S(shirt, 7, [10, -36], [15, -26], [6, -23]); movil(1, -25, 0); circ(g, -5.5, -21, 4, skin); circ(g, 7, -21, 4, skin) }
  return () => { if (wo) { circ(g, -16, -46, 4.6, skin); circ(g, 16, -46, 4.6, skin) } }
}
export function makeDuo(dpr, big) {
  const done = {}, BW = 92, BH = 112, OX = 46, OY = 104, z = dpr * big
  const make = (k, pose, mood) => {
    const h = img(headSrc(k, mood)), ms = maneSrc(k), m = ms && img(ms); if (!ok(h) || (m && !ok(m))) return null
    const c = document.createElement('canvas'); c.width = Math.ceil(BW * z); c.height = Math.ceil(BH * z); const g = c.getContext('2d'); g.scale(z, z); g.translate(OX, OY)
    if (m) g.drawImage(m, -43, -88, 86, 86); const post = cuerpo(g, k, pose); g.drawImage(h, -43, -88, 86, 86); post(); return c
  }
  return (ctx, k, pose, mood, x, y, s, { flip = false, rot = 0, sy = 1 } = {}) => {
    const id = k + pose + mood, c = done[id] || (done[id] = make(k, pose, mood)); if (!c) return
    ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot); ctx.scale(flip ? -1 : 1, sy); ctx.drawImage(c, -OX * s, -OY * s, BW * s, BH * s); ctx.restore()
  }
}
export const camiseta = shirtOf

// ---------- El Bajón: la pereza hecha nube, con manta y ojeras ----------
export function drawBajon(g, x, y, s, t, { mood = 'ok', soplo = 0, k = 1 } = {}) { // mood: ok | dolor | ko
  g.save(); g.translate(x, y + Math.sin(t * 1.6) * 4 * s); g.scale(s, s); if (mood === 'dolor') g.rotate(Math.sin(t * 50) * 0.05); if (mood === 'ko') g.rotate(Math.sin(t * 9) * 0.12)
  const A = mood === 'dolor' ? '#b9a4e8' : '#6d6296', B = mood === 'dolor' ? '#8f7cc8' : '#4b4270', D = '#2f2850'
  glow(g, 0, 0, 120, '110,90,190', 0.35)
  for (let i = 0; i < 5; i++) { const w = Math.sin(t * 2 + i) * 5; P(g, B, [-46 + i * 20, 34], [-28 + i * 20, 34], [-37 + i * 20 + w, 62 + (i % 2) * 9]) } // jirones
  for (const [a, b, r] of [[-46, 8, 27], [46, 8, 27], [-26, -20, 29], [26, -20, 29], [0, -30, 30], [0, 14, 44], [-30, 22, 25], [30, 22, 25]]) circ(g, a, b, r + 3, D)
  for (const [a, b, r] of [[-46, 8, 27], [46, 8, 27], [-26, -20, 29], [26, -20, 29], [0, -30, 30], [0, 14, 44], [-30, 22, 25], [30, 22, 25]]) circ(g, a, b, r, A)
  for (const [a, b, r] of [[-22, -32, 12], [12, -42, 11], [-44, -2, 10]]) circ(g, a, b, r, 'rgba(255,255,255,.13)')
  // manta de sofá
  g.fillStyle = '#b8574f'; g.beginPath(); g.moveTo(-74, 6); g.quadraticCurveTo(-52, 30, -30, 26); g.quadraticCurveTo(0, 44, 30, 26); g.quadraticCurveTo(52, 30, 74, 6); g.quadraticCurveTo(82, 40, 50, 50); g.quadraticCurveTo(0, 66, -50, 50); g.quadraticCurveTo(-82, 40, -74, 6); g.fill()
  g.strokeStyle = 'rgba(255,226,170,.55)'; g.lineWidth = 3; for (const u of [-44, -16, 14, 42]) { g.beginPath(); g.moveTo(u, 27); g.quadraticCurveTo(u - 3, 42, u + 2, 54); g.stroke() } g.beginPath(); g.moveTo(-66, 32); g.quadraticCurveTo(0, 60, 66, 32); g.stroke()
  // gorro de dormir
  g.fillStyle = '#3f6fae'; g.beginPath(); g.moveTo(-26, -44); g.quadraticCurveTo(-4, -86, 40, -72 + Math.sin(t * 2) * 3); g.quadraticCurveTo(24, -62, 25, -44); g.fill(); box(g, -32, -50, 64, 11, 5.5, '#e8efff'); circ(g, 42, -70 + Math.sin(t * 2) * 3, 7, '#e8efff')
  // ojos caídos y ojeras
  if (mood === 'ko') { for (const e of [-1, 1]) { g.strokeStyle = '#1b1430'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.arc(e * 19, -10, 9, Math.PI * 1.05, -0.15); g.stroke(); ell(g, e * 30, 2 + ((t * 30) % 16), 3.5, 6, '#9fe3ff') } g.fillStyle = '#3a1030'; g.beginPath(); g.arc(0, 4, 17, 0, Math.PI); g.fill(); ell(g, 0, 15, 9, 5, '#ff7a86') }
  else {
    for (const e of [-1, 1]) { ell(g, e * 19, 1, 14, 9, 'rgba(40,20,70,.55)'); ell(g, e * 19, -7, 13, 12, '#fff'); circ(g, e * 19, mood === 'dolor' ? -8 : -3, 5.4, '#1b1430'); g.fillStyle = A; if (mood !== 'dolor') { g.beginPath(); g.ellipse(e * 19, -9, 14.5, 12, 0, Math.PI, 0); g.lineTo(e * 19 + 15, -8); g.lineTo(e * 19 - 15, -8); g.fill(); line(g, '#1b1430', 3, [e * 19 - 13, -8], [e * 19 + 13, -8]) } line(g, '#1b1430', 4, [e * 9, -27], [e * 30, -21]) }
    g.fillStyle = '#3a1030'; if (soplo > 0) { g.beginPath(); g.ellipse(0, 14, 8 + soplo * 3, 9 + soplo * 3, 0, 0, TAU); g.fill() } else if (mood === 'dolor') { g.beginPath(); g.ellipse(0, 14, 13, 9, 0, 0, TAU); g.fill() } else { g.strokeStyle = '#3a1030'; g.lineWidth = 4.5; g.beginPath(); g.arc(0, 23, 11, Math.PI * 1.15, -0.15 * Math.PI); g.stroke() }
  }
  g.restore()
}

// ---------- lo que quiere apagar la racha ----------
export function drawPlaga(g, k, x, y, s, t, hp = 1) {
  g.save(); g.translate(x, y); g.rotate(Math.sin(t * 6 + x) * 0.12); g.scale(s, s); g.lineJoin = 'round'
  const cara = (c = '#fff', y0 = 0) => { for (const e of [-1, 1]) { circ(g, e * 6, y0, 3.6, c); circ(g, e * 6, y0 + 0.8, 1.9, '#1b1430'); line(g, '#1b1430', 2.2, [e * 2.5, y0 - 6], [e * 10, y0 - 3.5 - 3]) } }
  glow(g, 0, 0, 34, '255,70,80', 0.4)
  if (k === 'bat') { box(g, -21, -13, 42, 27, 7, '#20243c'); box(g, 20, -5, 5, 11, 2, '#20243c'); box(g, -17, -9, 34, 19, 4, '#4a5070'); box(g, -17, -9, 7, 19, 3, '#ff3d55'); cara('#fff', -1); g.font = '900 9px system-ui'; g.textAlign = 'center'; g.fillStyle = '#fff'; g.fillText('1 %', 2, 9) }
  else if (k === 'avion') { circ(g, 0, 0, 20, '#20243c'); circ(g, 0, 0, 17, '#ff9d2e'); g.save(); g.rotate(-0.5); P(g, '#fff', [0, -14], [3, -9], [3, -3], [14, 5], [14, 8], [3, 5], [2.4, 11], [6, 14], [-6, 14], [-2.4, 11], [-3, 5], [-14, 8], [-14, 5], [-3, -3], [-3, -9]); g.restore(); cara('#ffe9ec', 0) }
  else if (k === 'wifi') { circ(g, 0, 0, 20, '#20243c'); circ(g, 0, 0, 17, '#6a7390'); g.strokeStyle = '#fff'; g.lineWidth = 3; g.lineCap = 'round'; for (const r of [6, 11, 16]) { g.beginPath(); g.arc(0, 10, r, -Math.PI * 0.75, -Math.PI * 0.25); g.stroke() } line(g, '#ff3d55', 4.5, [-12, -12], [12, 12]); cara('#fff', 3) }
  else if (k === 'cubo') { P(g, '#20243c', [-20, -14], [20, -14], [15, 19], [-15, 19]); P(g, hp > 1 ? '#8fa6c8' : '#c2708a', [-16.5, -11], [16.5, -11], [12.5, 16], [-12.5, 16]); ell(g, 0, -12, 18, 6, '#20243c'); ell(g, 0, -12, 15, 4, '#4ab4ff'); cara('#fff', 2); if (hp < 2) line(g, '#20243c', 2, [-3, 8], [2, 12], [-1, 16]) }
  else { for (const [a, b, r] of [[-12, 3, 12], [12, 3, 12], [0, -6, 15], [0, 6, 13]]) circ(g, a, b, r + 2, '#2f2850'); for (const [a, b, r] of [[-12, 3, 12], [12, 3, 12], [0, -6, 15], [0, 6, 13]]) circ(g, a, b, r, '#9284c4'); g.font = '900 11px system-ui'; g.textAlign = 'center'; g.fillStyle = '#1b1430'; g.fillText('¡bah!', 0, 14); cara('#fff', -4) }
  g.restore()
}

// ---------- móvil y tarjetas ----------
export function paintMovil(g, x, y, w, h, caso) {
  g.fillStyle = 'rgba(0,0,0,.35)'; rr(g, x - 9, y - 5, w + 18, h + 60, 34); g.fill(); box(g, x - 8, y - 8, w + 16, h + 60, 32, caso); g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = 2; rr(g, x - 6, y - 6, w + 12, h + 60, 30); g.stroke()
  g.fillStyle = vg(g, y, y + h, '#1b1830', '#0d0b1a'); rr(g, x, y, w, h + 60, 25); g.fill(); box(g, x + w / 2 - 22, y + 6, 44, 7, 3.5, '#000')
}
export const FONT = 'system-ui, -apple-system, sans-serif'
export function lineas(g, txt, w, max = 3) { const out = []; let l = ''; for (const p of txt.split(' ')) { const q = l ? l + ' ' + p : p; if (g.measureText(q).width > w && l) { out.push(l); l = p } else l = q } out.push(l); if (out.length > max) { out.length = max; out[max - 1] += '…' } return out }
// el pollito-piña de Píos y la nota de PiñaTok (logos inventados)
const pio = (g, x, y, s) => { g.save(); g.translate(x, y); g.scale(s, s); P(g, '#3f9a52', [-3, -7], [0, -15], [1, -8], [6, -13], [4, -6]); circ(g, 0, 0, 8, '#ffcf3f'); P(g, '#ff8a2a', [7, -2], [13, 0], [7, 3]); circ(g, 3, -2, 1.6, '#3a2400'); ell(g, -3, 2, 4, 3, '#e8a820', 0.4); g.restore() }
const tok = (g, x, y, s) => { g.save(); g.translate(x, y); g.scale(s, s); P(g, '#5fd08a', [-3, -9], [0, -17], [1, -10], [6, -15], [4, -8]); ell(g, 0, 0, 8, 10, '#ffcf3f'); P(g, '#5a2a10', [-3, -4.5], [5, 0], [-3, 4.5]); g.restore() }
const px = (n) => Math.ceil(n)
export function makeCarta(d, dpr, z) { // tarjeta ya pintada; el emoji de los vídeos se dibuja aparte porque baila
  const [w, h] = d.t === 'v' ? [150, 190] : d.t === 'p' ? [212, 138] : d.t === 'b' ? [200, 150] : [196, 138]
  const c = document.createElement('canvas'), M = 6, q = dpr * z; c.width = px((w + M * 2) * q); c.height = px((h + M * 2) * q); const g = c.getContext('2d'); g.scale(q, q); g.translate(M, M); g.textBaseline = 'alphabetic'
  const marco = (col, a = 3) => { g.strokeStyle = col; g.lineWidth = a; rr(g, 0, 0, w, h, 16); g.stroke() }
  if (d.t === 'v') {
    g.fillStyle = vg(g, 0, h, d.c1, d.c2); rr(g, 0, 0, w, h, 16); g.fill(); g.save(); rr(g, 0, 0, w, h, 16); g.clip(); g.fillStyle = 'rgba(255,255,255,.12)'; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(w / 2, 78); g.arc(w / 2, 78, 160, i * 1.047, i * 1.047 + 0.45); g.fill() } g.fillStyle = vg(g, h * 0.58, h, 'rgba(0,0,0,0)', 'rgba(0,0,0,.72)'); g.fillRect(0, h * 0.5, w, h); g.restore()
    tok(g, 18, 23, 0.95); g.font = `900 12px ${FONT}`; g.fillStyle = '#fff'; g.textAlign = 'left'; g.fillText('PiñaTok', 31, 26)
    for (const [y, e] of [[92, '❤️'], [118, '💬'], [144, '↗️']]) { g.font = `15px ${FONT}`; g.textAlign = 'center'; g.fillText(e, w - 17, y) }
    g.font = `800 13px ${FONT}`; g.textAlign = 'left'; g.fillStyle = '#fff'; const L = lineas(g, d.txt, w - 34); L.forEach((l, i) => g.fillText(l, 11, h - 13 - (L.length - 1 - i) * 15.5))
  } else if (d.t === 'p') {
    box(g, 0, 0, w, h, 16, '#fff'); circ(g, 27, 28, 17, d.col || '#e8eef8'); g.fillStyle = '#fff'; g.font = `19px ${FONT}`; g.textAlign = 'center'; g.fillText(d.e, 27, 35); g.textAlign = 'left'; g.fillStyle = '#7a8498'; g.font = `700 11.5px ${FONT}`; g.fillText(d.u, 51, 32, w - 92); pio(g, w - 24, 27, 1.05)
    g.fillStyle = '#161b2c'; g.font = `800 15px ${FONT}`; lineas(g, d.txt, w - 26, 3).forEach((l, i) => g.fillText(l, 13, 65 + i * 18.5)); g.font = `700 10.5px ${FONT}`; g.fillStyle = '#9aa3b5'; g.fillText('💬 12   🔁 34   ❤️ 1.225', 13, h - 11)
  } else if (d.t === 'b') {
    g.fillStyle = hg(g, 0, w, '#ffe600', '#ffb300'); rr(g, 0, 0, w, h, 16); g.fill(); g.save(); rr(g, 0, 0, w, h, 16); g.clip(); g.fillStyle = 'rgba(255,60,60,.25)'; for (let i = -2; i < 12; i++) P(g, 'rgba(255,60,40,.22)', [i * 28, h], [i * 28 + 14, h], [i * 28 + 60, 0], [i * 28 + 46, 0]); g.restore()
    box(g, 9, 9, 62, 17, 8.5, '#20243c'); g.fillStyle = '#fff'; g.font = `900 10px ${FONT}`; g.textAlign = 'center'; g.fillText('PUBLICIDAD', 40, 21, 54); g.fillStyle = '#fff'; g.font = `38px ${FONT}`; g.fillText(d.e, w / 2, 62); g.font = `900 21px ${FONT}`; g.lineWidth = 5; g.lineJoin = 'round'; g.strokeStyle = '#fff'; g.strokeText(d.txt, w / 2, 97, w - 20); g.fillStyle = '#d61f3a'; g.fillText(d.txt, w / 2, 97, w - 20); g.fillStyle = '#20243c'; g.font = `800 12.5px ${FONT}`; g.fillText(d.sub, w / 2, 117, w - 18); marco('#d61f3a', 4)
  } else { // pereza de El Bajón
    g.fillStyle = vg(g, 0, h, '#6d6296', '#2f2850'); rr(g, 0, 0, w, h, 16); g.fill(); g.font = `30px ${FONT}`; g.textAlign = 'center'; g.fillText('🥱', w / 2, 41); g.fillStyle = '#fff'; g.font = `800 16px ${FONT}`; const L = lineas(g, d.txt, w - 28); L.forEach((l, i) => g.fillText(l, w / 2, 70 + i * 19)); g.font = `900 11px ${FONT}`; g.fillStyle = '#ffcf3f'; g.fillText('⬆ ¡Devuélveselo a El Bajón!', w / 2, h - 11); marco('#b9a4e8')
  }
  if (d.marco) marco(d.marco, 4)
  if (d.de) { const n = d.de === 'miguel' ? 'De Miguel' : 'De Claudia'; box(g, 8, 8, w - 16, 27, 13.5, d.de === 'miguel' ? '#2f7fd6' : '#ff6fa8'); g.fillStyle = '#fff'; g.font = `900 15px ${FONT}`; g.textAlign = 'center'; g.fillText(n, w / 2 + 11, 27) }
  if (d.rep) { g.save(); g.translate(w / 2, h * 0.55); g.rotate(-0.22); g.fillStyle = 'rgba(255,255,255,.93)'; rr(g, -76, -19, 152, 38, 8); g.fill(); g.strokeStyle = '#e0283f'; g.lineWidth = 4; g.stroke(); g.fillStyle = '#e0283f'; g.font = `900 18px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('YA ENVIADO ✓✓', 0, 1, 138); g.restore() }
  return { c, w, h, M }
}

// ---------- portada ----------
export function portadaDuo() {
  const inner = (src, x, y, w) => `<image href="${src.replace(/&/g, '&amp;').replace(/"/g, '&quot;')}" x="${x}" y="${y}" width="${w}" height="${w}"/>`
  const pers = (k, x, mood, s) => { const [shirt, legs, skin, caso] = COLOR[k], m = maneSrc(k); return `<g transform="translate(${x} 262) scale(${2.2 * s} 2.2)"><g transform="scale(${s} 1)">${m ? inner(m, -43, -88, 86) : ''}</g><path d="M-6 -18 V-4 M6 -18 V-4" stroke="${legs}" stroke-width="9" stroke-linecap="round"/><ellipse cx="-8" cy="-1" rx="7" ry="4" fill="#3a2030"/><ellipse cx="8" cy="-1" rx="7" ry="4" fill="#3a2030"/>${k === 'claudia' ? `<path d="M-11 -26 H11 L15 -11 H-15Z" fill="${legs}"/>` : ''}<path d="M-10 -39 Q0 -43 10 -39 Q14 -30 12.5 -17 H-12.5 Q-14 -30 -10 -39Z" fill="${shirt}"/><path d="M-10 -36 L-17 -25" stroke="${shirt}" stroke-width="7" stroke-linecap="round"/><circle cx="-17" cy="-22" r="4.4" fill="${skin}"/><path d="M10 -36 L23 -41" stroke="${shirt}" stroke-width="7" stroke-linecap="round"/><g transform="translate(28 -46) rotate(14)"><rect x="-6.5" y="-11" width="13" height="22" rx="3" fill="${caso}"/><rect x="-4.6" y="-8.6" width="9.2" height="17" rx="1.6" fill="#dff6ff"/></g><circle cx="25" cy="-42" r="4.4" fill="${skin}"/><g transform="scale(${s} 1)">${inner(headSrc(k, mood), -43, -88, 86)}</g></g>` }
  const lla = (r, c) => `<path transform="scale(${r})" d="M0 .95C.72 .95 1 .45 .93 -.05C.88 -.42 .7 -.55 .68 -1C.45 -.8 .42 -.7 .36 -.6C.4 -1.02 .18 -1.3 .06 -1.76C-.06 -1.25 -.44 -1.05 -.46 -.6C-.55 -.7 -.62 -.8 -.7 -1.08C-.78 -.6 -.96 -.4 -.95 0C-1 .5 -.72 .95 0 .95Z" fill="${c}"/>`
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 270" width="800" height="540"><defs><radialGradient id="z"><stop offset="0" stop-color="#ffb43c" stop-opacity=".75"/><stop offset="1" stop-color="#ffb43c" stop-opacity="0"/></radialGradient></defs><circle cx="200" cy="140" r="135" fill="url(#z)"/>
  <g transform="translate(200 176)">${lla(74, '#f0451f')}<g transform="translate(0 11)">${lla(57, '#ff9a2e')}<g transform="translate(0 11)">${lla(39, '#ffe066')}</g></g><g fill="#3a0f1a"><ellipse cx="-24" cy="10" rx="9" ry="12"/><ellipse cx="24" cy="10" rx="9" ry="12"/></g><circle cx="-21" cy="6" r="3.5" fill="#fff"/><circle cx="27" cy="6" r="3.5" fill="#fff"/><path d="M-13 26 A13 13 0 0 0 13 26Z" fill="#8a1a2e"/><ellipse cx="-43" cy="27" rx="9" ry="5" fill="#ff5a6e" opacity=".5"/><ellipse cx="43" cy="27" rx="9" ry="5" fill="#ff5a6e" opacity=".5"/></g>
  ${pers('miguel', 98, 'happy', 1)}${pers('claudia', 302, 'happy', -1)}</svg>`)
}
