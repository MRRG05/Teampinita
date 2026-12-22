// Fondos de "Persigue la plaza": tres capas por nivel que se repiten cada 720 unidades. Se pintan una sola vez
// (cada capa en su canvas) y luego solo se desplazan, así que tienen detalle sin costar nada por fotograma.
import { makeRng } from './rng'

const TAU = Math.PI * 2, PW = 720, PH = 290
const C = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill() }
const R = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h) }
const P = (g, c, ...p) => { g.fillStyle = c; g.beginPath(); p.forEach(([x, y]) => g.lineTo(x, y)); g.closePath(); g.fill() }
const arch = (g, x, y, w, h, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(x, y + h); g.lineTo(x, y + w / 2); g.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0); g.lineTo(x + w, y + h); g.fill() }
const glow = (g, x, y, r, rgb, a) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${rgb},${a})`); q.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2) }
const vg = (g, y0, y1, ...cs) => { const q = g.createLinearGradient(0, y0, 0, y1); cs.forEach((c, i) => q.addColorStop(i / (cs.length - 1), c)); return q }
const hg = (g, x0, x1, ...cs) => { const q = g.createLinearGradient(x0, 0, x1, 0); cs.forEach((c, i) => q.addColorStop(i / (cs.length - 1), c)); return q }
const B = PH // suelo

// ---------- monumentos (x = centro) ----------
function giralda(g, x, s, c, lit) { // c = [luz, base, sombra, hueco]
  g.save(); g.translate(x, B); g.scale(s, s); if (lit) glow(g, 0, -110, 120, '255,196,110', 0.4)
  const f = hg(g, -20, 20, c[0], c[1], c[2]); g.fillStyle = f; g.fillRect(-20, -150, 40, 150); g.fillRect(-15, -186, 30, 36); g.fillRect(-10, -206, 20, 20)
  R(g, -23, -154, 46, 5, c[0]); R(g, -18, -189, 36, 4, c[0]); R(g, -12, -209, 24, 4, c[0])
  for (let k = 0; k < 4; k++) { const y = -142 + k * 35; for (const u of [-14, 7]) arch(g, u, y, 7, 25, c[2]); arch(g, -4, y + 3, 8, 21, c[3]) }
  for (const u of [-11, -3, 5]) arch(g, u, -181, 6, 22, c[3]); arch(g, -4, -203, 8, 14, c[3])
  g.fillStyle = c[1]; g.beginPath(); g.moveTo(-9, -209); g.quadraticCurveTo(0, -228, 9, -209); g.fill(); R(g, -1, -242, 2, 20, c[2]); P(g, c[0], [0, -242], [9, -237], [0, -232]); g.restore()
}
function torreOro(g, x, s, c, lit) {
  g.save(); g.translate(x, B); g.scale(s, s); if (lit) glow(g, 0, -70, 100, '255,206,120', 0.4)
  for (const [w, y, h] of [[56, -74, 74], [36, -108, 34], [19, -128, 20]]) { g.fillStyle = hg(g, -w / 2, w / 2, c[0], c[1], c[2]); g.fillRect(-w / 2, y, w, h); R(g, -w / 2 - 2, y, w + 4, 4, c[0]) }
  for (let k = -3; k <= 3; k++) R(g, k * 8.4 - 3, -81, 6, 8, c[1]); for (let k = -2; k <= 2; k++) R(g, k * 7.6 - 2.5, -114, 5, 7, c[1])
  g.fillStyle = '#e8b84a'; g.beginPath(); g.moveTo(-10, -128); g.quadraticCurveTo(0, -148, 10, -128); g.fill(); R(g, -1, -152, 2, 12, '#e8b84a')
  for (let r = 0; r < 2; r++) for (const u of [-18, -3, 12]) arch(g, u, -60 + r * 28, 6, 13, c[3]); for (const u of [-10, -2, 6]) arch(g, u, -100, 5, 14, c[3]); g.restore()
}
function setas(g, x, s, a, b) { g.save(); g.translate(x, B); g.scale(s, s); for (const [u, y, w] of [[-52, -48, 36], [0, -64, 48], [54, -50, 38]]) { R(g, u - 5, y, 10, -y, b); g.fillStyle = a; g.beginPath(); g.ellipse(u, y, w, w * 0.36, 0, 0, TAU); g.fill(); g.strokeStyle = b; g.lineWidth = 1.3; for (let k = -w + 6; k < w; k += 7) { const q = Math.sqrt(1 - (k / w) ** 2) * w * 0.36; g.beginPath(); g.moveTo(u + k, y - q); g.lineTo(u + k, y + q); g.stroke() } } g.restore() }
function catedral(g, x, w, h, c) { R(g, x, B - h, w, h, c[1]); R(g, x + w * 0.7, B - h, w * 0.3, h, c[2]); for (let k = 0; k <= 6; k++) { const u = x + k * w / 6; P(g, c[0], [u - 4, B - h], [u, B - h - 24], [u + 4, B - h]); R(g, u - 4, B - h, 8, h, k > 3 ? c[2] : c[0]) } for (let k = 0; k < 6; k++) arch(g, x + (k + 0.5) * w / 6 - 5, B - h + 14, 10, 24, c[3]); g.fillStyle = c[1]; g.beginPath(); g.arc(x + w * 0.5, B - h, w * 0.13, Math.PI, 0); g.fill(); R(g, x + w * 0.5 - 1, B - h - w * 0.13 - 12, 2, 13, c[0]) }

// ---------- casas sevillanas ----------
function casas(g, r, night) {
  const walls = night ? ['#39437c', '#443a74', '#34406e', '#4a3f6c', '#2f3c72'] : ['#fff6e6', '#f6d9a0', '#f3b8a0', '#fbead0', '#e9a77c']
  const roof = night ? '#28244e' : '#c8643a', roofHi = night ? '#e6eeff' : '#e98a55', dark = night ? '#1a2048' : '#6b4a3a'
  let x = 0
  while (x < PW - 1) {
    let w = 66 + Math.floor(r.next() * 34); if (PW - x - w < 60) w = PW - x
    const h = 64 + r.next() * 66, y = B - h, c = walls[Math.floor(r.next() * 5)], fl = Math.max(1, Math.floor((h - 34) / 30)), n = w > 84 ? 3 : 2, gap = w / n
    R(g, x, y, w, h, c); g.fillStyle = hg(g, x, x + w, 'rgba(0,0,0,0)', 'rgba(60,20,40,.22)'); g.fillRect(x, y, w, h); R(g, x, y + 5, w, 3, night ? 'rgba(255,255,255,.12)' : '#e0b45a')
    const kind = r.next()
    if (kind < 0.55) { P(g, roof, [x - 4, y + 2], [x + 7, y - 14], [x + w - 7, y - 14], [x + w + 4, y + 2]); for (let u = x + 4; u < x + w - 2; u += 7) R(g, u, y - 12, 2, 13, night ? '#38336a' : '#a84f2c'); R(g, x - 4, y, w + 8, 3, roofHi); if (night) { g.fillStyle = '#eef4ff'; g.beginPath(); g.moveTo(x + 6, y - 11); g.lineTo(x + 7, y - 17); g.lineTo(x + w - 7, y - 17); g.lineTo(x + w - 6, y - 11); for (let u = x + w - 6; u > x + 10; u -= 9) g.quadraticCurveTo(u - 4.5, y - 5, u - 9, y - 11); g.fill() } }
    else { R(g, x, y - 9, w, 5, night ? '#e6eeff' : '#fff'); for (let u = x + 3; u < x + w - 2; u += 7) R(g, u, y - 5, 3, 6, night ? '#55609a' : '#f3e2c8'); if (r.next() < 0.6) { R(g, x + w * 0.6, y - 24, 16, 16, c); P(g, roof, [x + w * 0.6 - 3, y - 23], [x + w * 0.6 + 8, y - 32], [x + w * 0.6 + 19, y - 23]) } else { R(g, x + 12, y - 26, 2, 18, dark); R(g, x + 38, y - 26, 2, 18, dark); g.strokeStyle = dark; g.lineWidth = 1; g.beginPath(); g.moveTo(x + 13, y - 25); g.quadraticCurveTo(x + 26, y - 20, x + 39, y - 25); g.stroke(); ['#ff8a9a', '#fff', '#7fc4e8'].forEach((q, k) => R(g, x + 16 + k * 7, y - 23, 5, 8, q)) } }
    for (let f = 0; f < fl; f++) for (let k = 0; k < n; k++) {
      const u = x + gap * (k + 0.5) - 6, v = y + 15 + f * 30, on = night ? r.next() < 0.62 : r.next() < 0.3
      if (on && night) glow(g, u + 6, v + 9, 15, '255,206,120', 0.35)
      R(g, u - 2, v - 2, 16, 21, night ? '#59639e' : '#fff'); arch(g, u, v, 12, 18, on ? '#ffd27a' : night ? '#161c40' : '#5f7f9a'); R(g, u + 5.4, v + 2, 1.2, 16, night ? '#59639e' : '#fff'); if (!night && !on) R(g, u + 1.5, v + 5, 2, 8, 'rgba(255,255,255,.5)')
      const b = r.next(); if (b < 0.5) { R(g, u - 5, v + 18, 22, 2, dark); for (let q = 0; q < 6; q++) R(g, u - 4.5 + q * 4, v + 11, 1.2, 8, dark); R(g, u - 5, v + 10, 22, 1.4, dark); if (b < 0.3) for (let q = 0; q < 4; q++) C(g, u - 2 + q * 5, v + 10, 2.6, ['#e0344c', '#3f9a52', '#ff7aa0', '#3f9a52'][q]) }
    }
    // planta baja: portal o tienda
    if (r.next() < 0.5) { arch(g, x + w / 2 - 9, B - 28, 18, 28, night ? '#7a4a2a' : '#8a4a2a'); R(g, x + w / 2 - 0.7, B - 26, 1.4, 26, '#4a2818'); g.strokeStyle = '#3f9a52'; g.lineWidth = 3; g.beginPath(); g.arc(x + w / 2, B - 16, 4.5, 0, TAU); g.stroke(); C(g, x + w / 2, B - 11.5, 1.6, '#e0344c') }
    else { if (night) glow(g, x + w / 2, B - 10, w * 0.5, '255,206,120', 0.35); R(g, x + 9, B - 22, w - 18, 20, night ? '#ffd98a' : '#8fc0d8'); R(g, x + 9, B - 5, w - 18, 5, dark); const m = 8, sw = (w - 10) / m; for (let k = 0; k < m; k++) { g.fillStyle = k % 2 ? '#fff' : ['#e0344c', '#2f8f4f', '#2f6fc8'][Math.floor(x) % 3]; g.beginPath(); g.moveTo(x + 5 + k * sw, B - 30); g.lineTo(x + 5 + (k + 1) * sw, B - 30); g.lineTo(x + 5 + (k + 1) * sw, B - 22); g.arc(x + 5 + (k + 0.5) * sw, B - 22, sw / 2, 0, Math.PI); g.fill() } for (let k = 0; k < 3; k++) C(g, x + w * (0.3 + k * 0.2), B - 9, 3.4, ['#e0344c', '#ffc93c', '#3f9a52'][k]) }
    x += w
  }
}
function naranjo(g, x, s) { g.save(); g.translate(x, B); g.scale(s, s); R(g, -14, -9, 28, 9, '#b5653a'); R(g, -16, -11, 32, 4, '#d8824e'); P(g, '#6b4526', [-3.5, -8], [-2.5, -34], [3, -34], [4, -8]); C(g, 3, -48, 22, '#256a38'); for (const [u, v, q] of [[-12, -44, 14], [10, -42, 14], [0, -60, 15], [-4, -50, 16]]) C(g, u, v, q, '#328747'); for (const [u, v, q] of [[-9, -56, 7], [4, -65, 6], [-16, -46, 5], [9, -52, 6]]) C(g, u, v, q, '#4fae5e'); for (const [u, v] of [[-14, -38], [-3, -44], [9, -36], [14, -50], [-6, -58], [5, -56], [-18, -50], [2, -68]]) { C(g, u, v, 3.6, '#ff8a1c'); C(g, u - 1, v - 1.2, 1.2, '#ffe0a0') } g.restore() }

const PAINT = [
  { far(g) { g.globalAlpha = 0.9; R(g, 0, B - 34, PW, 34, '#d98a78'); for (let x = 0, k = 0; x < PW; x += 30, k++) R(g, x, B - 34 - (k * 37) % 26, 31, 40, k % 2 ? '#cf7f74' : '#d98a78'); g.globalAlpha = 1; const c = ['#f0ad84', '#d98468', '#b8645c', '#8a4550']; catedral(g, 170, 150, 74, ['#e39a7c', '#cf7f6c', '#b0625c', '#8a4550']); giralda(g, 350, 0.98, c); setas(g, 520, 0.9, '#d8937c', '#b8685e'); torreOro(g, 660, 0.8, c) },
    mid(g, r) { casas(g, r, false) },
    near(g) { for (const [x, s] of [[70, 1], [250, 0.86], [430, 1.08], [610, 0.92]]) naranjo(g, x, s); for (const x of [160, 520]) { R(g, x - 22, B - 14, 44, 4, '#7a4a2a'); R(g, x - 22, B - 24, 44, 3, '#7a4a2a'); R(g, x - 22, B - 19, 44, 3, '#8f5a34'); for (const u of [-18, 16]) R(g, x + u, B - 25, 3, 25, '#33303c') } } },
  { far(g) { const pir = (x, w, h) => { P(g, '#c07a72', [x - w / 2, B], [x, B - h], [x + w * 0.12, B]); P(g, '#7a4470', [x, B - h], [x + w / 2, B], [x + w * 0.12, B]); g.strokeStyle = 'rgba(60,20,60,.18)'; g.lineWidth = 1.2; for (let k = 1; k < 9; k++) { const q = k / 9; g.beginPath(); g.moveTo(x - w / 2 * q, B - h * (1 - q)); g.lineTo(x + w / 2 * q, B - h * (1 - q)); g.stroke() } }
      for (let x = 0; x < PW; x += 40) { g.fillStyle = '#7d4a74'; g.beginPath(); g.ellipse(x + 20, B, 34, 14, 0, 0, TAU); g.fill() } pir(200, 230, 128); pir(320, 130, 72); pir(95, 100, 54)
      // coliseo
      const X = 470, W = 190; g.fillStyle = hg(g, X, X + W, '#d49a80', '#a8686c', '#75426a'); g.beginPath(); g.moveTo(X, B); g.lineTo(X, B - 62); g.lineTo(X + 42, B - 62); g.lineTo(X + 52, B - 92); g.lineTo(X + W, B - 92); g.lineTo(X + W, B); g.fill(); for (let f = 0; f < 3; f++) for (let k = 0; k < 11; k++) { const u = X + 6 + k * 16.8, v = B - 28 - f * 27; if (f < 2 || u > X + 54) arch(g, u, v + 4, 9, 18, '#4a2850') } for (let f = 0; f < 4; f++) R(g, X + (f > 2 ? 52 : 0), B - 11 - f * 27, W - (f > 2 ? 52 : 0), 3, '#e0ab8c') },
    mid(g, r) { // acueducto de dos pisos
      const n = 9, w = PW / n; g.fillStyle = vg(g, B - 170, B, '#d8a27e', '#a86a5c', '#83505a'); g.fillRect(0, B - 170, PW, 170)
      g.globalCompositeOperation = 'destination-out'; for (let k = 0; k < n; k++) { arch(g, k * w + 9, B - 96, w - 18, 96, '#000'); arch(g, k * w + 9, B - 154, w / 2 - 14, 44, '#000'); arch(g, k * w + w / 2 + 5, B - 154, w / 2 - 14, 44, '#000') } g.globalCompositeOperation = 'source-over'
      R(g, 0, B - 172, PW, 6, '#ecc09a'); R(g, 0, B - 107, PW, 5, '#ecc09a'); g.strokeStyle = 'rgba(80,35,50,.35)'; g.lineWidth = 1.2
      for (let k = 0; k < n; k++) { const x = k * w; for (let y = B - 90; y < B; y += 11) { g.beginPath(); g.moveTo(x - 9, y); g.lineTo(x + 9, y); g.stroke() } g.beginPath(); g.arc(x + w / 2, B - 96 + (w - 18) / 2, (w - 18) / 2 + 3, Math.PI, 0); g.stroke(); R(g, x + 6, B - 96 + 20, 3, 76, 'rgba(70,25,50,.3)'); if (r.next() < 0.6) { const u = x + r.next() * w * 0.6; for (let q = 0; q < 12; q++) C(g, u + r.next() * 18, B - 168 + q * 4.6 * r.next() * 2, 3.4, q % 2 ? '#4f8a4e' : '#3a6e44') } }
      for (const x of [w * 2, w * 6]) { g.fillStyle = '#8f1f3a'; g.beginPath(); g.moveTo(x - 9, B - 104); g.lineTo(x + 9, B - 104); g.lineTo(x + 9, B - 62); g.lineTo(x, B - 70); g.lineTo(x - 9, B - 62); g.fill(); C(g, x, B - 88, 5, '#ffd23f'); R(g, x - 11, B - 107, 22, 3, '#ffd23f') } },
    near(g) { const col = (x, h, whole) => { g.fillStyle = hg(g, x - 12, x + 12, '#fff3d8', '#e2d0ac', '#a8906e'); if (whole) g.fillRect(x - 11, B - h, 22, h); else { g.beginPath(); g.moveTo(x - 11, B); g.lineTo(x - 11, B - h + 6); g.lineTo(x - 5, B - h - 3); g.lineTo(x + 2, B - h + 7); g.lineTo(x + 11, B - h - 6); g.lineTo(x + 11, B); g.fill() } for (let k = 0; k < 4; k++) R(g, x - 8 + k * 5, B - h + 8, 1.6, h - 14, 'rgba(120,85,60,.45)'); R(g, x - 16, B - 7, 32, 7, '#e8d8b6'); R(g, x - 14, B - 12, 28, 5, '#cbb48a'); if (whole) { R(g, x - 17, B - h - 7, 34, 7, '#fff3d8'); C(g, x - 13, B - h + 4, 5, '#e2d0ac'); C(g, x + 13, B - h + 4, 5, '#c0a880'); C(g, x - 13, B - h + 4, 2, '#8a6e4e'); C(g, x + 13, B - h + 4, 2, '#8a6e4e') } }
      const cip = (x, h) => { R(g, x - 2, B - 8, 4, 8, '#5a3a2a'); g.fillStyle = '#23513c'; g.beginPath(); g.moveTo(x, B - h); g.quadraticCurveTo(x + 15, B - h * 0.4, x + 7, B - 6); g.lineTo(x - 7, B - 6); g.quadraticCurveTo(x - 15, B - h * 0.4, x, B - h); g.fill(); g.fillStyle = '#34704e'; g.beginPath(); g.moveTo(x - 1, B - h + 4); g.quadraticCurveTo(x - 11, B - h * 0.4, x - 5, B - 9); g.quadraticCurveTo(x, B - h * 0.4, x - 1, B - h + 4); g.fill() }
      col(60, 96, true); col(116, 58, false); cip(190, 104); cip(220, 82); col(330, 92, true); col(392, 92, true); R(g, 314, B - 112, 94, 13, '#e8d8b6'); R(g, 310, B - 116, 102, 5, '#fff3d8'); P(g, '#dcc8a0', [310, B - 116], [361, B - 138], [412, B - 116]); col(500, 44, false); cip(590, 96)
      const bx = 655; R(g, bx - 13, B - 40, 26, 40, '#d8c49c'); R(g, bx - 16, B - 43, 32, 5, '#f3e6c8'); R(g, bx - 16, B - 5, 32, 5, '#f3e6c8'); g.fillStyle = '#f6ecd6'; g.beginPath(); g.moveTo(bx - 13, B - 43); g.quadraticCurveTo(bx - 9, B - 54, bx, B - 54); g.quadraticCurveTo(bx + 9, B - 54, bx + 13, B - 43); g.fill(); C(g, bx, B - 64, 10, '#f6ecd6'); g.strokeStyle = '#6fa05a'; g.lineWidth = 3; g.beginPath(); g.arc(bx, B - 65, 10, 3.5, 5.9); g.stroke(); C(g, bx - 3.5, B - 64, 1.2, '#a8906e'); C(g, bx + 3.5, B - 64, 1.2, '#a8906e') } },
  { far(g, r) { const c = ['#ffd99a', '#c98f5e', '#6a4a62', '#3a2a50']; for (let x = 0, k = 0; x < PW; x += 26, k++) { const h = 24 + (k * 31) % 34; R(g, x, B - h, 27, h, k % 2 ? '#1b2352' : '#202a5e'); if (k % 2) R(g, x + 8, B - h + 7, 4, 5, '#c9a45e'); if (k % 3) R(g, x + 17, B - h + 14, 4, 5, '#8a7450') } torreOro(g, 150, 0.95, c, true); giralda(g, 430, 0.9, c, true)
      g.strokeStyle = '#4a5a9a'; g.lineWidth = 6; for (const x of [560, 626]) { g.beginPath(); g.arc(x + 33, B + 4, 30, Math.PI, 0); g.stroke() } R(g, 545, B - 40, 160, 6, '#5a6ab0'); for (let k = 0; k < 9; k++) { glow(g, 552 + k * 18, B - 44, 9, '255,220,140', 0.6); C(g, 552 + k * 18, B - 44, 1.8, '#ffe9b0') } },
    mid(g, r) { casas(g, r, true) }, near: null },
]
function cielo(g, W, H, gy, ph, sc) {
  const skies = [['#3f78c8', '#8fb0dc', '#ffcf8a', '#ff9a72'], ['#1d1440', '#5c2c6a', '#b85a72', '#f0956e'], ['#03071a', '#0c1640', '#24336f', '#3f4f92']][ph]
  g.fillStyle = vg(g, 0, gy, ...skies); g.fillRect(0, 0, W, H); const r = makeRng(5 + ph)
  if (ph === 0) { const x = W * 0.78, y = gy * 0.42; glow(g, x, y, 190 * sc, '255,236,170', 0.55); g.save(); g.translate(x, y); g.fillStyle = 'rgba(255,244,200,.09)'; for (let k = 0; k < 12; k++) { g.rotate(TAU / 12); g.beginPath(); g.moveTo(0, 0); g.lineTo(W, -46 * sc); g.lineTo(W, 46 * sc); g.fill() } g.restore() }
  if (ph === 1) glow(g, W * 0.5, gy, W * 0.9, '255,170,110', 0.45)
  if (ph === 2) { for (let b = 0; b < 3; b++) { const y0 = gy * (0.2 + b * 0.1); g.fillStyle = vg(g, y0 - 30, y0 + 120 * sc, ['rgba(110,255,190,0)', 'rgba(120,170,255,0)', 'rgba(200,120,255,0)'][b], ['rgba(110,255,190,.13)', 'rgba(120,170,255,.12)', 'rgba(200,120,255,.10)'][b], 'rgba(120,170,255,0)'); g.beginPath(); for (let x = 0; x <= W; x += 8) g.lineTo(x, y0 + Math.sin(x / 46 + b * 2) * 16 * sc); for (let x = W; x >= 0; x -= 8) g.lineTo(x, y0 + 120 * sc + Math.sin(x / 38 + b) * 14 * sc); g.fill() }
    const x = W * 0.2, y = gy * 0.3, q = 21 * sc; glow(g, x, y, 95 * sc, '255,244,205', 0.45); C(g, x, y, q, '#fff6d0'); for (const [a, b, k] of [[-0.3, -0.2, 0.2], [0.3, 0.15, 0.26], [-0.1, 0.45, 0.15], [0.35, -0.42, 0.12]]) C(g, x + a * q, y + b * q, k * q, 'rgba(214,196,150,.55)') }
  // jirones de nube en el horizonte
  const cc = ['255,240,220', '255,180,170', '120,140,210'][ph]; for (let k = 0; k < 9; k++) { const x = r.next() * W, y = gy * (0.36 + r.next() * 0.42), w = (50 + r.next() * 90) * sc; g.fillStyle = `rgba(${cc},${ph === 2 ? 0.07 : 0.2})`; g.beginPath(); g.ellipse(x, y, w, 4.5 * sc, 0, 0, TAU); g.ellipse(x + w * 0.3, y - 5 * sc, w * 0.5, 4 * sc, 0, 0, TAU); g.fill() }
}

let cur = null
export function plazaBg(ctx, W, H, gy, sc, ph, camX) {
  const dpr = Math.min(2, window.devicePixelRatio || 1), id = [W, H, Math.round(gy), sc.toFixed(3), dpr].join()
  if (cur?.id !== id) cur = { id, l: [] }
  const make = (w, h, fn) => { const c = document.createElement('canvas'); c.width = Math.ceil(w * dpr); c.height = Math.ceil(h * dpr); const g = c.getContext('2d'); g.scale(dpr, dpr); fn(g); return c }
  const build = (p) => { if (!cur.l[p]) cur.l[p] = { sky: make(W, gy + 6, (g) => cielo(g, W, H, gy, p, sc)), strips: [['far', 0.12], ['mid', 0.35], ['near', 0.6]].filter(([k]) => PAINT[p][k]).map(([k, f]) => ({ f, c: make(PW * sc, PH * sc, (g) => { g.scale(sc, sc); PAINT[p][k](g, makeRng(11 + p)); g.globalCompositeOperation = 'source-atop'; g.fillStyle = `rgba(${['255,206,150', '150,70,110', '20,28,80'][p]},${k === 'near' ? 0.16 : 0.24})`; g.fillRect(0, 0, PW, PH) }) })) }; return cur.l[p] }
  if (ph == null) { [0, 1, 2].forEach(build); return null } // en la portada: deja los tres niveles pintados
  const L = build(ph), base = gy + 4, w = PW * sc
  return {
    sky: () => ctx.drawImage(L.sky, 0, 0, L.sky.width / dpr, L.sky.height / dpr),
    // a píxel entero y sin reescalar: así el móvil copia la imagen tal cual, que es mucho más barato
    land: () => { const px = (v) => Math.round(v * dpr) / dpr; for (const s of L.strips) { const cw = s.c.width / dpr, y = px(base - PH * sc); for (let x = px(-(camX * s.f % w + w) % w); x < W; x += px(w)) if (x + cw > 0) ctx.drawImage(s.c, x, y, cw, s.c.height / dpr) } },
  }
}

// Suelo empedrado: un azulejo de 128×260 que se repite
const suelos = []
export function plazaSuelo(ctx, ph) {
  if (!suelos[ph]) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 520; const g = c.getContext('2d'); g.scale(2, 2); const r = makeRng(71 + ph)
    const [body, a, b, hi] = [['#a5642c', '#d9984a', '#c4803a', 'rgba(255,235,190,.35)'], ['#6a5644', '#a08a6c', '#8a7358', 'rgba(255,245,220,.28)'], ['#3a2f52', '#62527e', '#53456e', 'rgba(230,225,255,.22)']][ph]
    R(g, 0, 0, 128, 260, body)
    for (let k = 0; k < 13; k++) for (let x = k % 2 ? -16 : 0; x < 128; x += 32) { const q = k % 2 && x < 0 ? a : r.next() < 0.5 ? a : b; g.fillStyle = q; g.beginPath(); const y = 12 + k * 19, w = 29, h = 16, m = 4; g.moveTo(x + m + 1.5, y); g.arcTo(x + w + 1.5, y, x + w + 1.5, y + h, m); g.arcTo(x + w + 1.5, y + h, x + 1.5, y + h, m); g.arcTo(x + 1.5, y + h, x + 1.5, y, m); g.arcTo(x + 1.5, y, x + w + 1.5, y, m); g.fill(); if (x < 0) { g.save(); g.translate(128, 0); g.fill(); g.beginPath(); g.rect(x + 1.5, y, w, h); g.fill(); g.restore() } R(g, x + 5, y + 2, 22, 2, hi) }
    g.fillStyle = vg(g, 0, 150, 'rgba(20,8,20,0)', 'rgba(20,8,20,.45)'); g.fillRect(0, 0, 128, 260); g.fillStyle = vg(g, 8, 20, 'rgba(20,8,20,.4)', 'rgba(20,8,20,0)'); g.fillRect(0, 8, 128, 14)
    suelos[ph] = c
  }
  const p = ctx.createPattern(suelos[ph], 'repeat'); p.setTransform(new DOMMatrix([0.5, 0, 0, 0.5, 0, 0])); return p
}
