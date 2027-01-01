// El suelo de cada mapa: una máscara de 2000 × 1000 (1 = hay suelo), distinta en cada partida pero siempre igual para la misma semilla.
import { H, W } from './datos'

const { sin, max, min, floor, hypot, abs, round } = Math
export const azar = (s) => { s = (s >>> 0) % 2147483646 + 1; const f = () => (s = (s * 16807) % 2147483647) / 2147483647; f(); return f }
export const NIVEL = 905 // a qué altura está el agua al empezar

const columna = (m, x, y0, y1, v) => { for (let y = max(0, round(y0)); y < min(H, y1); y++) m[y * W + x] = v }
function ovalo(m, cx, cy, rx, ry, v) { for (let y = max(0, floor(cy - ry)); y <= min(H - 1, cy + ry); y++) { const d = 1 - ((y - cy) / ry) ** 2; if (d <= 0) continue; const w = rx * Math.sqrt(d); for (let x = max(0, round(cx - w)); x <= min(W - 1, cx + w); x++) m[y * W + x] = v } }
export function caja(m, cx, cy, w, h, v) { for (let y = max(0, round(cy - h / 2)); y < min(H, cy + h / 2); y++) for (let x = max(0, round(cx - w / 2)); x < min(W, cx + w / 2); x++) m[y * W + x] = v }
// Túnel: una hilera de huecos redondos que va serpenteando
function tunel(m, r, x, y, n, k = 1) { let a = r() * 1.2 - 0.6; const s = r() < 0.5 ? -1 : 1; for (let i = 0; i < n; i++) { ovalo(m, x, y, 42 * k + r() * 12, 34 * k + r() * 8, 0); a += (r() - 0.5) * 0.7; a = max(-0.6, min(0.6, a)); x += s * 30; y += sin(a) * 24 } }

const GEN = {
  pinos(m, r) {
    const [a, b, d, e] = [r() * 7, r() * 7, r() * 7, r() * 7], alto = 590 + r() * 40, valle = 700 + r() * 600, hondo = r() < 0.55
    for (let x = 0; x < W; x++) {
      const orilla = max(0, 1 - min(x - 60, W - 60 - x) / 210)
      let y = alto + 105 * sin(x / 232 + a) + 62 * sin(x / 101 + b) + 20 * sin(x / 43 + d) + 5 * sin(x / 13 + e) + orilla * orilla * 420
      if (hondo) y += 460 * Math.exp(-(((x - valle) / 85) ** 2))
      columna(m, x, max(330, y), H, 1)
    }
    for (let i = 0; i < 3; i++) tunel(m, r, 380 + i * 420 + r() * 240, 700 + r() * 70, 5 + floor(r() * 5))
    const islas = []
    for (const q of [0.3, 0.72]) { const x = W * q + (r() - 0.5) * 260, y = 330 + r() * 90, w = 105 + r() * 50; let libre = true; for (let yy = y - 20; yy < y + 95; yy += 8) for (let xx = x - w; xx < x + w; xx += 12) if (m[floor(yy) * W + floor(xx)]) libre = false; if (!libre) continue; for (let xx = floor(x - w); xx < x + w; xx++) { const t = (xx - x) / w, g = 1 - t * t; columna(m, xx, y - 10 * g + 4 * sin(xx / 17), y + 8 + 62 * g ** 0.8 + 7 * sin(xx / 11), 1) } islas.push([x, y, w]) }
    return { islas }
  },
  mesa(m, r) {
    const bloques = []; let x = 90, y = 660, antes = -1
    while (x < W - 150) {
      let w = 120 + r() * 140; if (x + w > W - 210) w = W - 90 - x
      let t = floor(r() * 4); if (t === antes) t = (t + 1) % 4; antes = t
      y = max(430, min(790, y + (r() < 0.5 ? -1 : 1) * (40 + r() * 105))); if (y > 760) y -= 120
      bloques.push({ x, w, y, t }); const R = 20
      for (let i = 0; i < w; i++) { const d = min(i, w - 1 - i), q = d < R ? R - Math.sqrt(R * R - (R - d) ** 2) : 0; columna(m, floor(x + i), y + q + 2.5 * sin((x + i) / 9), H, 1) }
      x += w; if (r() < 0.2 && x < W - 500 && x > 300) x += 46 + r() * 40
    }
    for (let i = 0; i < 3; i++) tunel(m, r, 300 + i * 500 + r() * 300, 760 + r() * 50, 4 + floor(r() * 4), 0.95)
    const tablas = []
    for (const q of [0.28, 0.66]) { const X = W * q + r() * 160, w = 190 + r() * 70; let top = H; for (let i = floor(X - w / 2); i < X + w / 2; i++) { let yy = 0; while (yy < H && !m[yy * W + i]) yy++; top = min(top, yy) } const Y = top - 145; if (Y < 210) continue; caja(m, X, Y, w, 18, 1); tablas.push({ x: X, y: Y, w, h: 18, t: 'bandeja' }) }
    return { bloques, tablas }
  },
  playa(m, r) {
    const [a, b, d] = [r() * 7, r() * 7, r() * 7], tapon = 900 + r() * 200
    for (let x = 0; x < W; x++) {
      const orilla = max(0, 1 - min(x - 50, W - 50 - x) / 260)
      columna(m, x, 690 + 66 * sin(x / 196 + a) + 34 * sin(x / 88 + b) + 7 * sin(x / 31 + d) + orilla * orilla * 300, H, 1)
    }
    const roca = { x: tapon, w: 88, y: 352 }
    for (let x = floor(tapon - 130); x < tapon + 130; x++) for (let y = 335; y < 800; y++) { const t = (y - 352) / 420, w = 74 + 46 * t + 6 * sin(y / 23) + 3 * sin(y / 9), cx = tapon + 26 * (1 - t), borde = 352 + 9 * sin(x / 12) + (x - cx) * 0.1; if (y > borde && abs(x - cx) < w) m[y * W + x] = 1 }
    ovalo(m, tapon + 8, 640, 46, 52, 0); for (let i = -3; i < 4; i++) ovalo(m, tapon + 8 + i * 38, 662, 30, 30, 0)
    const tablas = []
    for (const [q, h] of [[0.2, 150], [0.35, 235], [0.69, 190], [0.83, 120]]) { const X = W * q + (r() - 0.5) * 90, w = 150 + r() * 90; let yy = 0; while (yy < H && !m[yy * W + floor(X)]) yy++; const Y = yy - h * (0.8 + r() * 0.3); caja(m, X, Y, w, 15, 1); tablas.push({ x: X, y: Y, w, h: 15, t: 'tabla', suelo: yy }) }
    return { tablas, roca }
  },
}
export function creaMapa(k, r) {
  const m = new Uint8Array(W * H), extra = GEN[k](m, r)
  // dónde se puede poner gente: con suelo debajo, sitio para la cabeza y sin mucha cuesta
  const pies = []
  for (let x = 110; x < W - 110; x += 6) for (let y = 120; y < NIVEL - 45; y++) {
    if (!m[y * W + x] || m[(y - 1) * W + x]) continue
    let ok = true; for (let q = 4; q < 78 && ok; q += 6) if (m[max(0, y - q) * W + x]) ok = false
    const cae = (xx) => { let yy = y - 26; while (yy < y + 60 && !m[yy * W + xx]) yy++; return abs(yy - y) }
    if (ok && cae(x - 14) < 18 && cae(x + 14) < 18) pies.push([x, y - 1])
  }
  return { k, m, pies, agua: NIVEL, ...extra }
}
export const lejos = (l, x, y, d) => l.every((q) => hypot(q.x - x, q.y - y) > d)
