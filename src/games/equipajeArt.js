// Dibujos de "Equipaje perdido": el suelo visto desde el avión (Madrid → Despeñaperros → Sevilla) y los objetos con caché.
import { makeRng } from './rng'
import { rr } from './paritorioArt'
import { bustSrc } from './paulaArt'

const LINE = '#2f2338'
const circ = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fill() }
const ell = (g, x, y, a, b, rot = 0) => { g.beginPath(); g.ellipse(x, y, a, b, rot, 0, 6.2832) }
const ink = (g, fill, lw = 2, col = LINE) => { g.lineWidth = lw; g.strokeStyle = col; g.lineJoin = 'round'; g.stroke(); g.fillStyle = fill; g.fill() }
const poly = (g, ...p) => { g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath() }

// ---------- piezas del suelo (vista de pájaro con un poco de fachada) ----------
function tree(g, x, y, s, col = '#3f8f58') { g.fillStyle = 'rgba(20,30,60,.22)'; ell(g, x + 3 * s, y + 3 * s, 7 * s, 5 * s); g.fill(); g.fillStyle = col; circ(g, x, y, 6.4 * s); g.fillStyle = 'rgba(255,255,255,.25)'; circ(g, x - 2 * s, y - 2 * s, 3 * s) }
function pine(g, x, y, s) { g.fillStyle = 'rgba(20,30,60,.25)'; ell(g, x + 4 * s, y, 8 * s, 3 * s); g.fill(); for (let k = 0; k < 3; k++) { g.fillStyle = k % 2 ? '#2f7a55' : '#256647'; poly(g, [x, y - (30 - k * 5) * s], [x + (6 + k * 2.4) * s, y - (16 - k * 7) * s], [x - (6 + k * 2.4) * s, y - (16 - k * 7) * s]); g.fill() } g.fillStyle = 'rgba(255,255,255,.75)'; poly(g, [x, y - 30 * s], [x + 3.4 * s, y - 22 * s], [x - 3.4 * s, y - 22 * s]); g.fill() }
function palm(g, x, y, s) { g.strokeStyle = '#8a5a34'; g.lineWidth = 2.4 * s; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 2 * s, y - 9 * s, x, y - 17 * s); g.stroke(); g.strokeStyle = '#3f9a5a'; g.lineWidth = 2.6 * s; g.lineCap = 'round'; for (const a of [-2.9, -2.3, -1.57, -0.8, -0.2]) { g.beginPath(); g.moveTo(x, y - 17 * s); g.quadraticCurveTo(x + Math.cos(a) * 7 * s, y - 17 * s + Math.sin(a) * 7 * s - 2 * s, x + Math.cos(a) * 10 * s, y - 14 * s + Math.sin(a) * 4 * s); g.stroke() } }
// casa: tejado visto desde arriba y fachada; devuelve las ventanas para encenderlas de noche
function house(g, x, y, w, d, h, wall, roof, L) {
  g.fillStyle = 'rgba(20,25,60,.22)'; g.fillRect(x + 4, y - h + 4, w + 4, d + h)
  g.fillStyle = wall; g.fillRect(x, y + d - h, w, h); g.fillStyle = 'rgba(30,20,50,.14)'; g.fillRect(x + w * 0.7, y + d - h, w * 0.3, h)
  g.fillStyle = roof; g.fillRect(x - 1.5, y - h, w + 3, d); g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(x - 1.5, y - h, w + 3, d * 0.45)
  const n = Math.max(1, Math.floor(w / 10)); for (let r = 0; r < Math.max(1, Math.floor(h / 11)); r++) for (let k = 0; k < n; k++) { const wx = x + (w / n) * (k + 0.5) - 2, wy = y + d - h + 3 + r * 10; g.fillStyle = '#4a5a80'; g.fillRect(wx, wy, 4, 5); if (L && (k * 7 + r * 5 + Math.round(x)) % 4) L.push([wx, wy, 4, 5]) }
}
const jitter = (r, a, b) => a + r.next() * (b - a)
function road(g, pts, w, dash = true) {
  const p = () => { g.beginPath(); g.moveTo(...pts[0]); for (let i = 1; i < pts.length - 1; i++) { const [x, y] = pts[i], [a, b] = pts[i + 1]; g.quadraticCurveTo(x, y, (x + a) / 2, (y + b) / 2) } g.lineTo(...pts[pts.length - 1]); g.stroke() }
  g.lineCap = 'butt'; g.lineJoin = 'round'; g.strokeStyle = '#efe6d2'; g.lineWidth = w + 4; p(); g.strokeStyle = '#6f7487'; g.lineWidth = w; p()
  if (dash) { g.strokeStyle = '#fff'; g.lineWidth = 1.6; g.setLineDash([9, 9]); p(); g.setLineDash([]) }
}
function miniPlane(g, x, y, s, rot, col = '#e0473f') { g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s); g.fillStyle = 'rgba(20,25,60,.25)'; g.fillRect(-18, 3, 42, 5); g.fillStyle = '#f4f7fc'; poly(g, [-3, -4], [-22, 8], [-22, 11], [22, 11], [22, 8], [3, -4]); g.fill(); ell(g, 0, 2, 4.4, 20); g.fill(); g.fillRect(-8, 17, 16, 4); g.fillStyle = col; g.fillRect(-1.5, 12, 3, 10); g.restore() }
function fields(g, W, H, r, cols) {
  for (let y = 6; y < H - 40; y += 78) for (let x = -20; x < W; x += 92) {
    const w = 84, h = 68, sk = jitter(r, -12, 12), c = r.pick(cols)
    g.save(); g.translate(x + jitter(r, 0, 10), y + jitter(r, 0, 8)); poly(g, [0, 0], [w, sk * 0.4], [w + sk * 0.5, h], [sk, h]); g.fillStyle = c; g.fill(); g.clip()
    g.strokeStyle = 'rgba(70,60,40,.14)'; g.lineWidth = 2; const v = r.next() < 0.5; for (let k = -h; k < w + h; k += 8) { g.beginPath(); if (v) { g.moveTo(k, 0); g.lineTo(k + sk, h) } else { g.moveTo(0, k); g.lineTo(w, k + sk * 0.4) } g.stroke() }
    if (r.next() < 0.45) { g.fillStyle = 'rgba(255,255,255,.55)'; ell(g, jitter(r, 10, w), jitter(r, 8, h), 26, 13); g.fill() }
    g.restore()
  }
}
function windmill(g, x, y, s) { g.fillStyle = 'rgba(20,25,60,.22)'; ell(g, x + 9 * s, y, 15 * s, 5 * s); g.fill(); poly(g, [x - 9 * s, y], [x - 7 * s, y - 26 * s], [x + 7 * s, y - 26 * s], [x + 9 * s, y]); ink(g, '#fdfaf0', 1.6); poly(g, [x - 9 * s, y - 25 * s], [x, y - 37 * s], [x + 9 * s, y - 25 * s]); ink(g, '#4a5a80', 1.6); g.fillStyle = '#6b4322'; g.fillRect(x - 2.5 * s, y - 9 * s, 5 * s, 9 * s); g.strokeStyle = '#6b4322'; g.lineWidth = 1.6; for (let k = 0; k < 4; k++) { g.save(); g.translate(x, y - 24 * s); g.rotate(0.5 + k * Math.PI / 2); g.fillStyle = 'rgba(255,250,235,.9)'; g.fillRect(1, -3 * s, 20 * s, 6 * s); g.strokeRect(1, -3 * s, 20 * s, 6 * s); g.restore() } }

const T = {
  barajas(g, W, H, r) {
    g.fillStyle = '#8f96a8'; rr(g, W * 0.16, -20, 78, H * 0.9, 8); g.fill(); g.fillStyle = '#fff'; for (let y = 10; y < H * 0.78; y += 44) g.fillRect(W * 0.16 + 37, y, 4, 24); for (let k = 0; k < 6; k++) g.fillRect(W * 0.16 + 8 + k * 11, H * 0.82, 6, 36); g.font = '900 24px system-ui'; g.textAlign = 'center'; g.fillText('24', W * 0.16 + 39, H * 0.79)
    g.fillStyle = '#a4aabb'; g.fillRect(W * 0.52, 30, W * 0.5, H * 0.62)
    for (let k = 0; k < 7; k++) { const y = 50 + k * 72; g.fillStyle = 'rgba(20,25,60,.2)'; g.fillRect(W * 0.72 + 6, y + 6, W * 0.3, 64); g.fillStyle = k % 2 ? '#ffd35a' : '#ffc02e'; g.beginPath(); g.moveTo(W * 0.72, y); g.quadraticCurveTo(W * 0.86, y - 14, W + 4, y); g.lineTo(W + 4, y + 60); g.quadraticCurveTo(W * 0.86, y + 46, W * 0.72, y + 60); g.closePath(); ink(g, k % 2 ? '#ffd35a' : '#ffc02e', 1.6); if (k % 2 === 0) miniPlane(g, W * 0.62, y + 30, 0.92, Math.PI / 2, ['#e0473f', '#2f7de1', '#2fae6b'][k % 3]) }
    g.fillStyle = '#e8edf5'; rr(g, W * 0.56, H * 0.72, 18, 60, 4); ink(g, '#e8edf5', 1.8); ell(g, W * 0.56 + 9, H * 0.72, 18, 10); ink(g, '#4a5a80', 1.8); ell(g, W * 0.56 + 9, H * 0.72 - 6, 14, 6); ink(g, '#e0473f', 1.6)
    for (let k = 0; k < 10; k++) tree(g, jitter(r, 4, W * 0.13), jitter(r, 10, H), 0.9); g.fillStyle = '#fff'; g.font = '900 20px system-ui'; g.save(); g.translate(W * 0.88, H * 0.3); g.rotate(-Math.PI / 2); g.fillStyle = '#7a4a00'; g.fillText('BARAJAS', 0, 6); g.restore()
  },
  madrid(g, W, H, r, L) {
    road(g, [[W * 0.42, H + 10], [W * 0.46, H * 0.6], [W * 0.36, H * 0.35], [W * 0.44, -10]], 24); road(g, [[-10, H * 0.55], [W * 0.5, H * 0.5], [W + 10, H * 0.58]], 16)
    const roofs = ['#c8684e', '#b95a44', '#d17a5a', '#9a6a5a'], walls = ['#f2dcc0', '#e8c7a4', '#f7ead6']
    for (let y = 50; y < H - 20; y += 52) for (let x = 6; x < W - 26; x += 44) { const mx = x + 18; if (Math.abs(mx - W * 0.42) < 38 || Math.abs(y - H * 0.53) < 34) continue; if (x > W * 0.55 && y > H * 0.62) continue; house(g, x + jitter(r, 0, 5), y + jitter(r, -4, 4), jitter(r, 28, 38), 22, jitter(r, 12, 24), r.pick(walls), r.pick(roofs), L) }
    g.fillStyle = '#6fae62'; rr(g, W * 0.58, H * 0.64, W * 0.46, H * 0.3, 16); g.fill(); g.fillStyle = '#7cc4e8'; rr(g, W * 0.66, H * 0.72, W * 0.22, 40, 10); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke(); for (let k = 0; k < 22; k++) tree(g, jitter(r, W * 0.6, W), jitter(r, H * 0.66, H * 0.93), 1) // el Retiro
    ;[[0.6, 96, '#8fb4d8'], [0.7, 108, '#c4ccd8'], [0.8, 118, '#7a93b8'], [0.9, 88, '#a8c4dc']].forEach(([f, h, c], k) => { const x = W * f - 12, y = H * 0.34; g.fillStyle = 'rgba(20,25,60,.28)'; g.fillRect(x + 6, y - h + 10, 26, h); g.fillStyle = c; if (k === 1) poly(g, [x, y], [x, y - h], [x + 24, y - h + 12], [x + 24, y]); else { rr(g, x, y - h, 24, h, k === 3 ? 8 : 2) } ink(g, c, 1.8); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x + 4, y - h + 10, 4, h - 14); for (let q = 0; q < 6; q++) { g.fillStyle = 'rgba(40,60,110,.4)'; g.fillRect(x + 11, y - h + 18 + q * 13, 10, 5); L.push([x + 11, y - h + 18 + q * 13, 10, 5]) } })
    const px = W * 0.2, py = H * 0.53; g.fillStyle = '#e9dcc0'; rr(g, px - 32, py - 34, 64, 30, 3); ink(g, '#efe4cc', 1.8); g.fillStyle = '#6a5a4a'; for (const k of [-22, -8, 8, 22]) { rr(g, px + k - 5, py - 22, 10, 18, 5); g.fill() }
  },
  campo(g, W, H, r, L) {
    fields(g, W, H, r, ['#c9d98a', '#a8c96a', '#e3cf86', '#d2b46a', '#8fbf72', '#dfe3b0']); road(g, [[W * 0.7, H + 10], [W * 0.62, H * 0.7], [W * 0.8, H * 0.35], [W * 0.66, -10]], 14)
    const cx = W * 0.26, cy = H * 0.4; for (let k = 0; k < 7; k++) house(g, cx + ((k * 37) % 88) - 34, cy + Math.floor(k / 3) * 30, 24, 15, 12, '#fdf6e8', '#c8684e', L); g.fillStyle = '#f2e2c4'; rr(g, cx - 8, cy - 62, 16, 46, 2); ink(g, '#f2e2c4', 1.8); poly(g, [cx - 10, cy - 61], [cx, cy - 80], [cx + 10, cy - 61]); ink(g, '#8a5a6a', 1.8)
    for (let k = 0; k < 16; k++) tree(g, jitter(r, 0, W), jitter(r, 0, H), jitter(r, 0.7, 1.1)); for (let k = 0; k < 9; k++) { const x = W * 0.78 + jitter(r, 0, 60), y = H * 0.7 + jitter(r, 0, 60); g.fillStyle = '#fff'; ell(g, x, y, 5, 3.6); g.fill(); g.fillStyle = '#3a3040'; circ(g, x + 5, y - 1, 1.9) }
  },
  mancha(g, W, H, r) {
    fields(g, W, H, r, ['#e3c77a', '#d9b765', '#c98f5a', '#e9d79a', '#b9b26a']); road(g, [[W * 0.66, H + 10], [W * 0.5, H * 0.7], [W * 0.56, H * 0.3], [W * 0.4, -10]], 14)
    g.fillStyle = '#d3b878'; ell(g, W * 0.76, H * 0.36, W * 0.24, 60); g.fill(); [[0.62, 0.36, 1.25], [0.78, 0.31, 1.5], [0.93, 0.38, 1.2], [0.2, 0.68, 1.35], [0.1, 0.62, 1]].forEach(([x, y, s]) => windmill(g, W * x, H * y, s))
    // don Quijote y Sancho, muy pequeñitos
    const qx = W * 0.32, qy = H * 0.2; g.fillStyle = '#8a5a34'; ell(g, qx, qy, 8, 4); g.fill(); g.fillStyle = '#c9ced8'; circ(g, qx, qy - 7, 3); g.strokeStyle = '#6b4322'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(qx + 2, qy - 3); g.lineTo(qx + 22, qy - 14); g.stroke(); g.fillStyle = '#a8a0a8'; ell(g, qx - 22, qy + 4, 7, 4.4); g.fill(); g.fillStyle = '#4f8a4a'; circ(g, qx - 22, qy - 3, 4)
    for (let k = 0; k < 10; k++) tree(g, jitter(r, 0, W), jitter(r, 0, H), 0.8, '#7a9a4e')
  },
  sierra(g, W, H, r) {
    g.strokeStyle = '#5fa3c9'; g.lineWidth = 20; g.lineCap = 'butt'; g.beginPath(); g.moveTo(W * 0.5, H + 10); g.bezierCurveTo(W * 0.2, H * 0.7, W * 0.8, H * 0.35, W * 0.5, -10); g.stroke(); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 3; g.setLineDash([16, 22]); g.stroke(); g.setLineDash([])
    const ms = []; for (let k = 0; k < 13; k++) ms.push([k % 2 ? jitter(r, W * 0.68, W + 10) : jitter(r, -10, W * 0.32), 120 + k * (H - 140) / 12, jitter(r, 56, 88), jitter(r, 78, 120)]); ms.sort((a, b) => a[1] - b[1])
    for (const [x, y, w, h] of ms) {
      g.fillStyle = 'rgba(20,25,50,.25)'; ell(g, x + 10, y, w, 14); g.fill(); poly(g, [x - w, y], [x - w * 0.42, y - h * 0.55], [x - w * 0.2, y - h * 0.5], [x, y - h], [x + w * 0.26, y - h * 0.58], [x + w * 0.44, y - h * 0.62], [x + w, y]); ink(g, '#8d8794', 2)
      g.fillStyle = 'rgba(30,25,60,.28)'; poly(g, [x, y - h], [x + w * 0.26, y - h * 0.58], [x + w * 0.44, y - h * 0.62], [x + w, y], [x + w * 0.1, y], [x - w * 0.06, y - h * 0.4]); g.fill()
      g.fillStyle = '#fff'; poly(g, [x, y - h + 1.5], [x + w * 0.2, y - h * 0.68], [x + w * 0.1, y - h * 0.7], [x + w * 0.03, y - h * 0.58], [x - w * 0.08, y - h * 0.72], [x - w * 0.16, y - h * 0.62]); g.fill()
      for (let q = 0; q < 4; q++) pine(g, x + jitter(r, -w * 0.8, w * 0.8), y + jitter(r, 2, 16), jitter(r, 0.6, 0.95))
    }
  },
  olivar(g, W, H, r, L) {
    const rio = (y) => W * 0.5 + Math.sin((y / H) * Math.PI * 2) * W * 0.07
    g.beginPath(); for (let y = -10; y <= H + 10; y += 20) g.lineTo(rio(y) - 14, y); for (let y = H + 10; y >= -10; y -= 20) g.lineTo(rio(y) + 14 + 24 * Math.max(0, 1 - y / H), y); g.closePath(); g.fillStyle = '#3f8fc4'; g.fill(); g.strokeStyle = '#efe0c0'; g.lineWidth = 3; g.stroke()
    for (let y = 16; y < H; y += 26) for (let x = 8 + (y / 26 % 2) * 12; x < W; x += 25) { if (Math.abs(x - rio(y) - 6) < 40 || Math.abs(x - W * 0.86) < 20 || Math.hypot(x - W * 0.24, (y - H * 0.5) * 1.1) < 62) continue; tree(g, x, y, 0.86, '#7f9a62') }
    road(g, [[W * 0.86, H + 10], [W * 0.88, H * 0.72], [W * 0.84, H * 0.35], [W * 0.86, -10]], 12); house(g, W * 0.12, H * 0.48, 78, 26, 20, '#fff', '#c8684e', L); house(g, W * 0.12, H * 0.54, 28, 30, 16, '#fff', '#c8684e', L); palm(g, W * 0.36, H * 0.56, 1.5); palm(g, W * 0.08, H * 0.56, 1.3)
  },
  sevilla(g, W, H, r, L, v) {
    // el Guadalquivir
    const rx = (y) => W * (0.5 + (v ? 0.29 : -0.28) * Math.sin(Math.PI * Math.max(0, Math.min(1, y / H))))
    g.fillStyle = '#3f8fc4'; g.beginPath(); for (let y = -10; y <= H + 10; y += 20) g.lineTo(rx(y) - 38, y); for (let y = H + 10; y >= -10; y -= 20) g.lineTo(rx(y) + 38, y); g.closePath(); g.fill(); g.strokeStyle = '#efe0c0'; g.lineWidth = 5; g.stroke(); g.fillStyle = 'rgba(255,255,255,.35)'; for (let k = 0; k < 26; k++) { const y = jitter(r, 0, H); g.fillRect(rx(y) + jitter(r, -30, 16), y, 14, 2) }
    const by = H * (v ? 0.24 : 0.7); g.fillStyle = '#6a7288'; g.fillRect(rx(by) - 60, by - 9, 120, 18); g.strokeStyle = '#3f8a5c'; g.lineWidth = 3; for (const k of [-24, 0, 24]) { ell(g, rx(by) + k, by + 16, 10, 8); g.stroke() } g.fillStyle = '#fff'; for (let k = -50; k < 56; k += 16) g.fillRect(rx(by) + k, by - 1, 8, 2)
    const spots = v ? [[0.32, 0.36, 100], [0.3, 0.74, 84]] : [[0.7, 0.36, 92], [0.74, 0.76, 92]]
    const roofs = ['#c8684e', '#d98a5a', '#b95a44', '#e0b070'], walls = ['#fffaf0', '#ffe9b8', '#fff', '#f7d9c0']
    for (let y = 44; y < H; y += 44) for (let x = 4; x < W - 20; x += 38) { if (Math.abs(x + 14 - rx(y)) < 60) continue; if (spots.some(([a, b, d]) => Math.hypot(x + 14 - W * a, (y - H * b) * 1.05) < d)) continue; house(g, x + jitter(r, 0, 5), y + jitter(r, -4, 4), jitter(r, 25, 34), 18, jitter(r, 9, 16), r.pick(walls), r.pick(roofs), L) }
    const at = (i) => [W * spots[i][0], H * spots[i][1]]
    if (!v) {
      { const [x, y] = at(0); g.fillStyle = '#e9d6b0'; ell(g, x, y + 4, 84, 72); g.fill(); g.fillStyle = 'rgba(20,25,60,.25)'; g.fillRect(x - 58, y - 14, 110, 62); g.fillStyle = '#d9b98a'; rr(g, x - 64, y - 28, 108, 62, 3); ink(g, '#dfc294', 2); g.fillStyle = '#c9a26c'; g.fillRect(x - 60, y - 24, 100, 26); for (let k = 0; k < 9; k++) { poly(g, [x - 62 + k * 12.6, y - 26], [x - 58 + k * 12.6, y - 42], [x - 54 + k * 12.6, y - 26]); ink(g, '#e6cda2', 1.4) } for (let k = 0; k < 6; k++) { rr(g, x - 56 + k * 16, y + 10, 8, 18, 4); g.fillStyle = '#6a4a3a'; g.fill(); L.push([x - 55 + k * 16, y + 12, 6, 15]) }
        const t = x + 56; g.fillStyle = '#e3b06a'; rr(g, t - 13, y - 92, 26, 126, 2); ink(g, '#e3b06a', 2.2); g.fillStyle = 'rgba(80,30,20,.2)'; g.fillRect(t + 4, y - 90, 8, 122); rr(g, t - 10, y - 116, 20, 26, 2); ink(g, '#edc385', 2); rr(g, t - 7, y - 130, 14, 16, 2); ink(g, '#f3d29c', 1.8); poly(g, [t - 6, y - 130], [t, y - 142], [t + 6, y - 130]); ink(g, '#6b93a8', 1.6); g.fillStyle = '#ffd23f'; circ(g, t, y - 146, 3.4); for (let k = 0; k < 4; k++) for (const s of [-6, 3]) { g.fillStyle = '#6a3a2a'; g.fillRect(t + s, y - 80 + k * 26, 4, 10); L.push([t + s, y - 80 + k * 26, 4, 10]) } for (const s of [-6, 2]) { g.fillStyle = '#6a3a2a'; g.fillRect(t + s, y - 111, 4, 14); L.push([t + s, y - 111, 4, 14]) } g.font = '900 12px system-ui' }
      { const [x, y] = at(1); g.fillStyle = '#f3e0b8'; ell(g, x, y, 78, 64); g.fill(); g.fillStyle = '#5fae62'; ell(g, x, y, 78, 64); g.lineWidth = 2; g.fillStyle = '#e9cf98'; g.fill(); g.lineCap = 'butt'; for (const [w, c] of [[26, LINE], [22, '#c8684e'], [10, '#e6a06a']]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(x, y + 14, 56, Math.PI * 1.02, Math.PI * 1.98); g.stroke() } for (const s of [-1, 1]) { rr(g, x + s * 58 - 8, y - 40, 16, 54, 2); ink(g, '#d98a5a', 1.8); poly(g, [x + s * 58 - 9, y - 40], [x + s * 58, y - 60], [x + s * 58 + 9, y - 40]); ink(g, '#4a7aa8', 1.8); L.push([x + s * 58 - 3, y - 32, 6, 9]) } g.strokeStyle = '#4fa3d4'; g.lineWidth = 7; g.beginPath(); g.arc(x, y + 14, 36, Math.PI * 1.05, Math.PI * 1.95); g.stroke(); ell(g, x, y + 20, 10, 7); ink(g, '#7cc4e8', 2); for (let k = 0; k < 9; k++) { const a = Math.PI * (1.08 + k * 0.105); L.push([x + Math.cos(a) * 56 - 2, y + 14 + Math.sin(a) * 56 - 3, 4, 6]) } }
      const ox = rx(H * 0.5) + 52, oy = H * 0.5; g.fillStyle = 'rgba(20,25,60,.25)'; ell(g, ox + 8, oy, 20, 7); g.fill(); rr(g, ox - 13, oy - 40, 26, 40, 3); ink(g, '#f0c96a', 2); rr(g, ox - 8, oy - 56, 16, 17, 2); ink(g, '#f6d88a', 1.8); poly(g, [ox - 8, oy - 56], [ox, oy - 65], [ox + 8, oy - 56]); ink(g, '#ffd23f', 1.6); for (const k of [-7, 3]) L.push([ox + k, oy - 28, 4, 9]) // Torre del Oro
    } else {
      { const [x, y] = at(0); g.fillStyle = '#e9d6b0'; ell(g, x, y + 8, 92, 60); g.fill(); g.fillStyle = 'rgba(20,25,60,.2)'; ell(g, x + 8, y + 24, 86, 34); g.fill(); for (const [dx, dy, a, b] of [[-46, 8, 34, 20], [40, 12, 38, 22], [-6, -14, 42, 25], [14, 26, 30, 16]]) { g.fillStyle = '#b98a54'; g.fillRect(x + dx - 4, y + dy + 6, 8, 22); ell(g, x + dx, y + dy, a, b); ink(g, '#e8c28a', 2.2); g.strokeStyle = 'rgba(150,100,50,.6)'; g.lineWidth = 1.3; for (let k = -a; k < a; k += 8) { const q = Math.sqrt(1 - (k / a) ** 2) * b; g.beginPath(); g.moveTo(x + dx + k, y + dy - q); g.lineTo(x + dx + k, y + dy + q); g.stroke() } } } // las Setas
      { const [x, y] = at(1); g.fillStyle = '#e9d6b0'; ell(g, x, y + 6, 78, 58); g.fill(); g.fillStyle = 'rgba(20,25,60,.25)'; ell(g, x + 12, y + 34, 40, 12); g.fill(); for (let k = 0; k < 4; k++) { poly(g, [x, y - 78 + k * 20], [x + 16 + k * 9, y - 36 + k * 22], [x - 16 - k * 9, y - 36 + k * 22]); ink(g, k % 2 ? '#2f8a5c' : '#25744c', 2) } g.fillStyle = '#ffd23f'; circ(g, x, y - 82, 7); for (let k = 0; k < 18; k++) { const q = k / 18; L.push([x + Math.sin(k * 2.4) * 40 * q - 2, y - 70 + q * 96, 4, 4, ['#ff5d6c', '#ffe066', '#4dc8ff', '#ff8be0'][k % 4]]) } } // árbol de la plaza
    }
    for (let k = 0; k < 9; k++) palm(g, rx(k * H / 9) + (v ? -52 : 52), k * H / 9 + 30, 1.05)
  },
  svq(g, W, H, r, L) {
    ell(g, W / 2, H, 42, 26); ink(g, '#3f8fc4', 5, '#efe0c0')
    g.fillStyle = '#7c8398'; rr(g, W / 2 - 62, 10, 124, H - 40, 6); g.fill(); g.fillStyle = '#fff'; for (let y = 60; y < H - 160; y += 48) g.fillRect(W / 2 - 3, y, 6, 26); for (let k = 0; k < 8; k++) g.fillRect(W / 2 - 52 + k * 14, H - 96, 8, 50); g.font = '900 36px system-ui'; g.textAlign = 'center'; g.fillText('27', W / 2, H - 112)
    for (let y = 24; y < H - 40; y += 34) for (const s of [-1, 1]) L.push([W / 2 + s * 66 - 2.5, y, 5, 5, '#fff3b0']); for (let k = 0; k < 9; k++) L.push([W / 2 - 58 + k * 14, H - 34, 5, 5, '#7dff9a'])
    const x = W - 50; for (let k = 0; k < 5; k++) { const y = 120 + k * 60; rr(g, x - 14, y, 90, 54, 6); ink(g, '#4a7ac8', 2); g.fillStyle = '#6a9ae0'; g.fillRect(x - 10, y + 4, 80, 16); L.push([x - 6, y + 32, 8, 10], [x + 10, y + 32, 8, 10], [x + 26, y + 32, 8, 10]) }
    g.save(); g.translate(x - 26, 270); g.rotate(-Math.PI / 2); g.font = '900 19px system-ui'; g.fillStyle = '#25417c'; g.fillText('SEVILLA', 0, 0); g.restore(); miniPlane(g, 30, 200, 1, Math.PI / 2); miniPlane(g, 30, 330, 1, Math.PI / 2, '#2f7de1'); for (let k = 0; k < 8; k++) palm(g, 14 + (k % 2) * 34, H * 0.55 + k * 34, 1.2)
  },
}
const BASE = { barajas: '#b9cf94', madrid: '#d9cdb4', campo: '#bcd08a', mancha: '#dcc07c', sierra: '#97a58a', olivar: '#d0a878', sevilla: '#dcc59c', svq: '#a9c08a' }
const mid = (a, b) => { const p = (c) => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), x = p(a), y = p(b); return `rgb(${x.map((v, i) => Math.round((v + y[i]) / 2)).join(',')})` }
const ROUTE = ['barajas', 'madrid', 'campo', 'mancha', 'sierra', 'sierra', 'sierra', 'sierra', 'olivar', 'sevilla', 'sevilla', 'sevilla', 'svq']

// Suelo que pasa por debajo del avión. dist = píxeles recorridos; el último tramo es la pista de Sevilla.
// La hora del día y las luces van pintadas en cada tramo (tintAt y nightAt, según el punto de la ruta) para que
// en cada fotograma solo haya que copiar imágenes opacas: mezclar a pantalla completa frenaba los móviles.
export function makeGround(W, total, scale, tintAt, nightAt) {
  const n = ROUTE.length, TH = (total - 170) / (n - 1), LAST = Math.max(1400, window.innerHeight + 560), tiles = []
  const hOf = (i) => (i === n - 1 ? LAST : TH)
  const flush = document.createElement('canvas'); flush.width = flush.height = 1; const fx = flush.getContext('2d')
  function build(i) {
    const k = ROUTE[i], h = hOf(i), from = TH * i, c = document.createElement('canvas'); c.width = Math.ceil(W * scale); c.height = Math.ceil(h * scale)
    const g = c.getContext('2d', { alpha: false }), L = [], b = BASE[k], up = BASE[ROUTE[i + 1]] || b, dn = BASE[ROUTE[i - 1]] || b
    g.scale(scale, scale); g.save()
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, mid(b, up)); gr.addColorStop(0.18, b); gr.addColorStop(0.82, b); gr.addColorStop(1, mid(b, dn)); g.fillStyle = gr; g.fillRect(0, 0, W + 1, h + 1)
    T[k](g, W, h, makeRng(77 + i * 13), L, i % 2 === 0); g.restore()
    const tn = g.createLinearGradient(0, 0, 0, h); for (let q = 0; q <= 16; q++) tn.addColorStop(q / 16, `rgb(${tintAt(from + h * (1 - q / 16)).map(Math.round).join(',')})`)
    g.globalCompositeOperation = 'multiply'; g.fillStyle = tn; g.fillRect(0, 0, W + 1, h + 1); g.globalCompositeOperation = 'source-over'
    for (const [x, y, w, hh, col] of L) { const a = nightAt(from + h - y); if (a <= 0) continue; g.fillStyle = col || '#ffd77a'; g.globalAlpha = 0.28 * a; g.beginPath(); g.arc(x + w / 2, y + hh / 2, Math.max(w, hh) * 1.5, 0, 7); g.fill(); g.globalAlpha = a; g.fillRect(x, y, w, hh) }
    g.globalAlpha = 1
    fx.drawImage(c, 0, 0, 1, 1); fx.getImageData(0, 0, 1, 1) // obliga a pintarlo ya, no a mitad del vuelo
    return c
  }
  return {
    W, left: () => n - tiles.length,
    step() { if (tiles.length < n) tiles.push(build(tiles.length)); return tiles.length < n },
    draw(ctx, dist, H) {
      for (let i = 0; i < n; i++) {
        const h = hOf(i), top = H + dist - TH * i - h; if (!tiles[i]) continue
        if (top < H && top + h > 0) ctx.drawImage(tiles[i], 0, top, W, h + 0.6)
        else if (top > H + 40) { tiles[i].width = tiles[i].height = 1; tiles[i] = null } // ya ha pasado: libera memoria
      }
    },
  }
}

// ---------- objetos ----------
const KNOWN = ['antonio', 'pablo', 'michel', 'mario', 'alvarito', 'miguel', 'esther', 'claudia', 'mabel', 'cristina', 'andrea', 'carmen', 'camille', 'paula']
export const personKey = (name) => { const k = String(name || '').toLowerCase(); return KNOWN.includes(k) ? k : null }

export function makeSprites(dpr) {
  const cache = {}, faces = {}
  const spr = (key, w, h, fn) => cache[key] || (cache[key] = (() => { const c = document.createElement('canvas'); c.width = w * dpr; c.height = h * dpr; const g = c.getContext('2d'); g.scale(dpr, dpr); g.translate(w / 2, h / 2); g.textAlign = 'center'; g.textBaseline = 'middle'; fn(g); return { c, w, h } })())
  const put = (ctx, s, x, y, k = 1, rot = 0) => { ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot); ctx.scale(k, k); ctx.drawImage(s.c, -s.w / 2, -s.h / 2, s.w, s.h); ctx.restore() }
  const face = (k, mood) => { const id = k + mood; if (!faces[id]) { const i = new Image(); i.src = bustSrc(k, mood); faces[id] = i } return faces[id] }
  // carita en un círculo: el SVG se pinta una sola vez y luego se copia
  const drawFace = (ctx, k, mood, x, y, r, ring = '#fff') => {
    const i = face(k, mood); if (!i.complete || !i.naturalWidth) return
    const lw = Math.max(1.6, r * 0.14), z = Math.ceil((r + lw) * 2)
    const s = spr(`f${k}${mood}${r}${ring}`, z, z, (g) => { g.save(); g.beginPath(); g.arc(0, 0, r, 0, 7); g.fillStyle = '#cfe9ff'; g.fill(); g.clip(); g.drawImage(i, -r * 1.28, -r * 1.12, r * 2.56, r * 2.56); g.restore(); g.beginPath(); g.arc(0, 0, r, 0, 7); g.lineWidth = lw; g.strokeStyle = ring; g.stroke() })
    ctx.drawImage(s.c, x - z / 2, y - z / 2, z, z)
  }
  function chute(g, col) {
    g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 1.3; g.beginPath(); for (const [a, b] of [[-14, -33], [-6, -13], [6, 13], [14, 33]]) { g.moveTo(a * 0.9, 12); g.lineTo(b, -15) } g.stroke()
    g.beginPath(); g.moveTo(-35, -15); g.bezierCurveTo(-32, -58, 32, -58, 35, -15); g.quadraticCurveTo(26, -22, 17.5, -15); g.quadraticCurveTo(9, -22, 0, -15); g.quadraticCurveTo(-9, -22, -17.5, -15); g.quadraticCurveTo(-26, -22, -35, -15); g.closePath(); ink(g, col, 2.6)
    g.save(); g.clip(); g.fillStyle = 'rgba(255,255,255,.92)'; g.beginPath(); g.moveTo(-17.5, -14); g.quadraticCurveTo(-16, -40, 0, -48); g.quadraticCurveTo(-6, -36, 0, -14); g.fill(); g.beginPath(); g.moveTo(17.5, -14); g.quadraticCurveTo(17, -40, 4, -47); g.quadraticCurveTo(26, -44, 35, -14); g.fill(); g.fillStyle = 'rgba(255,255,255,.3)'; ell(g, -14, -37, 12, 6, -0.6); g.fill(); g.restore()
  }
  function bag(g, col, v) {
    g.fillStyle = '#3a3344'; circ(g, -11, 41, 3.4); circ(g, 11, 41, 3.4); rr(g, -8, 6, 16, 9, 3); g.lineWidth = 5.4; g.strokeStyle = LINE; g.stroke(); g.lineWidth = 2.4; g.strokeStyle = '#c9ced8'; g.stroke()
    rr(g, -19, 12, 38, 28, 7); ink(g, col, 2.8); g.fillStyle = 'rgba(0,0,0,.14)'; rr(g, 6, 13.5, 11.6, 25, 5); g.fill(); g.fillStyle = 'rgba(255,255,255,.35)'; rr(g, -16, 15, 30, 4.4, 2.2); g.fill()
    if (v === 0) { g.fillStyle = '#3a2a22'; g.fillRect(-12, 13, 4, 26); g.fillRect(8, 13, 4, 26); g.fillStyle = '#ffd23f'; g.fillRect(-13, 23, 6, 5); g.fillRect(7, 23, 6, 5) }
    if (v === 1) { g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 2; for (const y of [24, 29, 34]) { g.beginPath(); g.moveTo(-14, y); g.lineTo(14, y); g.stroke() } }
    if (v === 2) { g.save(); g.translate(-7, 27); g.rotate(-0.2); g.fillStyle = '#fff'; g.fillRect(-6, -4, 12, 8); g.fillStyle = '#e0473f'; g.fillRect(-6, -4, 12, 3); g.restore(); g.fillStyle = '#ffd23f'; circ(g, 8, 31, 4.4); g.fillStyle = '#2f8a4e'; circ(g, 8, 26.6, 2.2) }
  }
  function gift(g, col) {
    rr(g, -17, 13, 34, 27, 4); ink(g, col, 2.8); g.fillStyle = 'rgba(0,0,0,.14)'; g.fillRect(7, 15, 8.6, 24); g.fillStyle = '#ffe066'; g.fillRect(-3.4, 14, 6.8, 25); g.fillRect(-15.6, 22, 31.2, 6)
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(0, 13); g.bezierCurveTo(s * 4, 2, s * 18, 2, s * 14, 10); g.quadraticCurveTo(s * 9, 14, 0, 13); ink(g, '#ffe066', 1.8) }
  }
  return {
    face, drawFace, spr, put,
    bag(ctx, x, y, col, v, special, sway) { put(ctx, spr(`b${col}${v}${special || ''}`, 84, 122, (g) => { chute(g, special === 'esther' ? '#ff5fa8' : special === 'named' ? '#f2a91c' : ['#ff5a5a', '#3f8fe8', '#8a5ad8'][v]); bag(g, col, special ? 9 : v) }), x, y - 26, 1, sway) },
    gift(ctx, x, y, col, sway) { put(ctx, spr(`g${col}`, 84, 122, (g) => { chute(g, '#37b56a'); gift(g, col) }), x, y - 26, 1, sway) },
    bubble(ctx, x, y, kind, now) {
      const s = spr('p' + kind, 74, 74, (g) => {
        const c = kind === 'coffee' ? '#ff9d4a' : '#4ac4f5', q = g.createRadialGradient(-8, -10, 4, 0, 0, 26); q.addColorStop(0, '#fff'); q.addColorStop(1, kind === 'coffee' ? '#ffd9b0' : '#bff0ff'); ell(g, 0, -4, 24, 24); g.lineWidth = 7; g.strokeStyle = c; g.stroke(); g.lineWidth = 2; g.fillStyle = q; g.fill()
        if (kind === 'coffee') { rr(g, -11, -9, 19, 17, 5); ink(g, '#fff', 2.4); g.beginPath(); g.arc(10, -1, 5, -1.3, 1.5); g.lineWidth = 2.4; g.stroke(); g.fillStyle = '#6b3a1e'; g.fillRect(-9, -7, 15, 4); g.strokeStyle = '#b98a6a'; g.lineWidth = 2; for (const k of [-6, 0, 6]) { g.beginPath(); g.moveTo(k - 2, -12); g.quadraticCurveTo(k + 2, -16, k - 1, -20); g.stroke() } }
        else { rr(g, -13, -16, 26, 23, 6); g.fillStyle = '#1f6fb0'; ink(g, '#2f8fd8', 2.4); g.strokeStyle = '#fff'; g.lineWidth = 5; g.beginPath(); g.moveTo(-15, 7); g.lineTo(15, -13); g.stroke(); rr(g, -6, -8, 12, 10, 2); ink(g, '#ffd23f', 2) }
        g.font = '900 11px system-ui'; g.lineWidth = 4; g.strokeStyle = LINE; g.strokeText(kind === 'coffee' ? 'IMÁN' : 'ESCUDO', 0, 29); g.fillStyle = '#fff'; g.fillText(kind === 'coffee' ? 'IMÁN' : 'ESCUDO', 0, 29)
      })
      put(ctx, s, x, y, 1 + Math.sin(now / 160) * 0.06)
    },
    storm(ctx, x, y, k, now, wob) {
      const s = spr('storm', 130, 96, (g) => {
        const blob = (dy, m) => { g.beginPath(); for (const [a, b, r] of [[-27, 5, 19], [-12, -11, 21], [12, -12, 22], [29, 4, 18], [8, 11, 20], [-13, 12, 19]]) { g.moveTo(a * m + r * m, b * m + dy); g.arc(a * m, b * m + dy, r * m, 0, 7) } }
        blob(0, 1); g.lineWidth = 6; g.strokeStyle = '#1b1e30'; g.stroke(); g.fillStyle = '#434a68'; g.fill(); blob(-4, 0.84); g.fillStyle = '#5f6890'; g.fill(); g.fillStyle = 'rgba(255,255,255,.18)'; ell(g, -12, -20, 13, 6, -0.3); g.fill()
        g.strokeStyle = '#14162a'; g.lineCap = 'round'; g.lineWidth = 3.6; g.beginPath(); g.moveTo(-18, -11); g.lineTo(-6, -5); g.moveTo(18, -11); g.lineTo(6, -5); g.stroke(); for (const q of [-1, 1]) { g.fillStyle = '#ffe14a'; circ(g, q * 10.5, 0, 4.4); g.fillStyle = '#14162a'; circ(g, q * 9.6, 0.6, 2) } g.fillStyle = '#14162a'; g.beginPath(); g.moveTo(-9, 13); g.quadraticCurveTo(0, 5, 9, 13); g.quadraticCurveTo(0, 10, -9, 13); g.fill()
      })
      ctx.save(); ctx.translate(x, y)
      ctx.strokeStyle = 'rgba(170,200,255,.75)'; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.beginPath(); for (let i = 0; i < 6; i++) { const rx = (-26 + i * 10.4) * k, ry = 24 * k + ((now / 4 + i * 13) % 26); ctx.moveTo(rx, ry); ctx.lineTo(rx - 3, ry + 8) } ctx.stroke()
      if (Math.sin(now / 90 + wob * 3) > 0.5) { ctx.save(); ctx.scale(k, k); poly(ctx, [5, 20], [-6, 37], [1, 37], [-5, 52], [12, 32], [4, 32], [11, 20]); ink(ctx, '#ffe14a', 2.4); ctx.restore() }
      ctx.restore(); put(ctx, s, x, y + Math.sin(now / 200 + wob) * 1.5, k)
    },
    bird(ctx, x, y, dir, now, wob) {
      const f = Math.sin(now / 70 + wob * 5); ctx.save(); ctx.translate(x, y); ctx.scale(dir * 1.15, 1.15)
      ctx.beginPath(); ctx.moveTo(-12, 0); ctx.lineTo(-24, -5); ctx.lineTo(-23, 4); ctx.closePath(); ink(ctx, '#dfe6f3', 2); ell(ctx, 0, 0, 14, 8.6); ink(ctx, '#fff', 2.2); ell(ctx, 12, -6, 7.4, 7); ink(ctx, '#fff', 2.2); poly(ctx, [18.5, -8], [27, -4.6], [18, -2.6]); ink(ctx, '#ff9f2e', 1.8)
      ctx.fillStyle = LINE; circ(ctx, 14, -7.4, 1.9); ctx.strokeStyle = LINE; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(10.6, -11.4); ctx.lineTo(17, -9.8); ctx.stroke()
      ctx.beginPath(); ctx.moveTo(-6, -2); ctx.quadraticCurveTo(-10, -10 - f * 14, 4, -13 - f * 15); ctx.quadraticCurveTo(8, -6, 6, -1); ctx.closePath(); ink(ctx, '#c9d5ea', 2.2); ctx.restore()
    },
    plane(ctx, x, y, bank, blink, shield, now, mood, k, hero) {
      const s = spr('plane', 124, 124, (g) => {
        poly(g, [-9, -10], [-54, 13], [-54, 22], [-9, 14], [9, 14], [54, 22], [54, 13], [9, -10]); ink(g, '#eef3fa', 3); g.fillStyle = '#e0473f'; poly(g, [-54, 13], [-43, 7.6], [-43, 19.6], [-54, 22]); g.fill(); poly(g, [54, 13], [43, 7.6], [43, 19.6], [54, 22]); g.fill(); g.fillStyle = 'rgba(40,60,110,.14)'; poly(g, [-9, 4], [-54, 19], [-54, 22], [-9, 14]); g.fill(); poly(g, [9, 4], [54, 19], [54, 22], [9, 14]); g.fill()
        for (const q of [-1, 1]) { rr(g, q * 27 - 6.5, -4, 13, 21, 6); ink(g, '#aeb9cc', 2.4); ell(g, q * 27, -3, 6, 3); ink(g, '#39415a', 1.8) }
        poly(g, [-5, 40], [-23, 50], [-23, 56], [23, 56], [23, 50], [5, 40]); ink(g, '#eef3fa', 2.6)
        g.beginPath(); g.moveTo(0, -58); g.bezierCurveTo(16, -54, 15, -20, 14, 8); g.quadraticCurveTo(12, 44, 0, 58); g.quadraticCurveTo(-12, 44, -14, 8); g.bezierCurveTo(-15, -20, -16, -54, 0, -58); const q = g.createLinearGradient(-15, 0, 15, 0); q.addColorStop(0, '#cbd6e6'); q.addColorStop(0.45, '#fff'); q.addColorStop(1, '#bfcbde'); ink(g, q, 3)
        g.fillStyle = '#e0473f'; g.fillRect(-13, 12, 26, 5); g.fillStyle = '#ffd23f'; g.fillRect(-13, 18, 26, 2.6); g.fillStyle = '#e0283f'; circ(g, 0, -56, 5); g.fillStyle = 'rgba(255,255,255,.8)'; circ(g, -1.6, -57.6, 1.4)
        ell(g, 0, 40, 7, 9); ink(g, '#ffd23f', 1.8); g.fillStyle = '#2fae6b'; for (const a of [-0.5, 0, 0.5]) { g.save(); g.translate(0, 33); g.rotate(a); ell(g, 0, -5, 2.2, 6); g.fill(); g.restore() }
      })
      ctx.save(); ctx.translate(x, y); ctx.rotate(bank * 0.35); ctx.scale(k, k); if (blink) ctx.globalAlpha = 0.45
      // llamitas de los motores
      for (const q of [-1, 1]) { const l = 9 + Math.random() * 6; ctx.fillStyle = 'rgba(120,210,255,.75)'; ell(ctx, q * 27 * (1 - Math.abs(bank) * 0.22), 18 + l / 2, 4, l); ctx.fill(); ctx.fillStyle = '#fff'; ell(ctx, q * 27 * (1 - Math.abs(bank) * 0.22), 17 + l / 4, 2, l * 0.5); ctx.fill() }
      ctx.scale(1 - Math.abs(bank) * 0.22, 1); ctx.drawImage(s.c, -62, -62, 124, 124)
      if (hero) drawFace(ctx, hero, mood, 0, -23, 12.5, '#2f3a5a')
      if (Math.floor(now / 500) % 2) { ctx.fillStyle = '#ff4040'; circ(ctx, -53, 18, 3); ctx.fillStyle = '#3cff7a'; circ(ctx, 53, 18, 3) }
      ctx.restore()
      if (shield) { ctx.save(); ctx.translate(x, y); ctx.fillStyle = 'rgba(125,220,255,.16)'; ctx.strokeStyle = `rgba(150,230,255,${0.7 + Math.sin(now / 120) * 0.25})`; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 2, 60, 0, 7); ctx.fill(); ctx.stroke(); ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 2, 53, 3.6, 4.4); ctx.stroke(); ctx.restore() }
    },
    shadow(ctx, x, y, k, a) { ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.fillStyle = `rgba(20,20,50,${a})`; ell(ctx, 0, 0, 11, 48); ctx.fill(); poly(ctx, [0, -10], [-48, 16], [-48, 22], [0, 12], [48, 22], [48, 16]); ctx.fill(); ctx.restore() },
    cloud(ctx, x, y, k, tone) {
      const [c, d] = [['#ffffff', '#dfeaf8'], ['#7a83a4', '#5d6688'], ['#a58ab8', '#7a6396']][tone]
      put(ctx, spr('c' + tone, 200, 110, (g) => { const b = (dy, m) => { g.beginPath(); for (const [p, q, r] of [[-48, 10, 26], [-22, -10, 32], [16, -14, 34], [50, 8, 26], [18, 16, 28], [-18, 18, 28]]) { g.moveTo(p * m + r * m, q * m + dy); g.arc(p * m, q * m + dy, r * m, 0, 7) } } ; b(3, 1); g.fillStyle = d; g.fill(); b(-3, 0.92); g.fillStyle = c; g.fill() }), x, y, k)
    },
    bolt(ctx, bx, H, seed) {
      let r = seed % 997; const n = () => ((r = (r * 73 + 19) % 997) / 997 - 0.5); const pts = [[bx, -10]]; for (let y = 24; y < H + 30; y += 30) pts.push([bx + n() * 34, y])
      ctx.lineJoin = 'round'; ctx.lineCap = 'round'; for (const [w, c] of [[22, 'rgba(255,240,140,.28)'], [11, '#ffd23f'], [5, '#fff']]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); if (w < 20) { ctx.lineWidth = w * 0.5; for (const i of [4, 9, 14]) if (pts[i]) { const [x, y] = pts[i], q = i % 2 ? 1 : -1; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + q * 22, y + 20); ctx.lineTo(x + q * 18, y + 34); ctx.lineTo(x + q * 40, y + 58); ctx.stroke() } } }
    },
    goo(ctx, x, y, now) { put(ctx, spr('goo', 40, 40, (g) => { g.beginPath(); for (let a = 0; a < 6.28; a += 0.2) { const r = 12 + Math.sin(a * 5) * 1.8; g.lineTo(Math.cos(a) * r, Math.sin(a) * r) } g.closePath(); const q = g.createRadialGradient(-4, -4, 1, 0, 0, 13); q.addColorStop(0, '#ff9aac'); q.addColorStop(0.5, '#e0203f'); q.addColorStop(1, '#7a0019'); ink(g, q, 2.4, '#3a0010'); g.fillStyle = 'rgba(255,255,255,.7)'; ell(g, -4, -5, 3.4, 2, -0.6); g.fill() }), x, y, 1 + Math.sin(now / 80) * 0.1, now / 180) },
  }
}
