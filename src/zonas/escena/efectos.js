// Los fuegos de artificio de los combates: cartel de duelo, estelas, golpes de tebeo, ondas, rayos de victoria y nieve en el cristal.
// Como dibujos.js, cada función pinta un instante y no guarda nada.
import { EQ, TINTA, azar, bola, en, frena, letra, mezcla, ovalo, pum, rebota, tramo, vecina } from './dibujos'

const tau = Math.PI * 2, { sin, cos, min, max, abs, PI } = Math
const rosa = (h, a) => { const n = parseInt(h.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})` }

// Tiempo elástico: tramos [desde, hasta, velocidad] del guion que van más despacio de lo normal. Devuelve las dos conversiones
export function elastico(antes, tramos) {
  const L = tramos.slice().sort((a, b) => a[0] - b[0]), pts = [[antes, 0]]; let r = antes, s = 0
  for (const [a, b, v] of L) { if (a < s) continue; r += a - s; pts.push([r, a]); r += (b - a) / v; s = b; pts.push([r, b]) }
  const pasa = (x, i) => { let k = pts.length - 1; while (k > 0 && pts[k][i] > x) k--; const p = pts[k], q = pts[k + 1]; return p[1 - i] + (q ? ((x - p[i]) / (q[i] - p[i] || 1)) * (q[1 - i] - p[1 - i]) : x - p[i]) }
  return { guion: (t) => (t <= antes ? 0 : pasa(t, 0)), reloj: (x) => (x <= 0 ? antes : pasa(x, 1)) }
}

// Cartel de duelo: dos franjas de color que chocan, las caras de quienes pelean y cuántos dados lleva cada uno. k: segundos
export const DUELO = 1.5
export function duelo(c, k, H, lados) {
  if (k >= DUELO) return
  const sale = tramo(k, DUELO - 0.28, 0.28) ** 2, m = H * 0.46, abre = 1 - frena(tramo(k, 0.04, 0.3)), golpe = tramo(k, 0.34, 0.3), t = golpe > 0 && golpe < 1 ? (1 - golpe) * 9 : 0
  c.save(); c.fillStyle = `rgba(18,10,26,${0.72 * tramo(k, 0, 0.12) * (1 - sale)})`; c.fillRect(-20, -20, 440, H + 40); c.translate(sin(k * 95) * t, cos(k * 81) * t)
  lados.forEach((L, i) => {
    const s = i ? 1 : -1, e = EQ[L.eq]
    c.save(); c.translate(s * (abre + sale) * 470, 0); c.beginPath()
    if (i) { c.moveTo(-40, m + 47); c.lineTo(440, m - 33); c.lineTo(440, m + 150); c.lineTo(-40, m + 200) } else { c.moveTo(-40, m - 150); c.lineTo(440, m - 200); c.lineTo(440, m - 43); c.lineTo(-40, m + 37) } c.closePath()
    const g = c.createLinearGradient(0, m - 170, 0, m + 170); g.addColorStop(i ? 1 : 0, e.o); g.addColorStop(0.5, e.c); c.fillStyle = g; c.fill(); c.lineWidth = 6; c.strokeStyle = '#ffd84a'; c.stroke(); c.clip()
    c.fillStyle = 'rgba(255,255,255,.13)'; for (let n = 0; n < 16; n++) { const y = m + s * (20 + azar(n + i * 30) * 150) - s * 10, w = 60 + azar(n + 8) * 130, x = ((azar(n + 3) * 620 - s * k * 900) % 620 + 620) % 620 - 110; c.fillRect(x, y, w, 2 + azar(n) * 4) }
    const l = L.caras.slice(0, 4), w = l.length > 3 ? 82 : l.length > 2 ? 96 : 116, x0 = i ? 372 - l.length * w * 0.8 : 28; l.forEach((f, n) => { const y = m + s * 84 - (i ? w * 0.5 : w * 0.62) + sin(k * 9 + n) * 2; const X = x0 + n * w * 0.8 + (i ? 0 : -8); if (f === 'barrio') vecina(c, { x: X + w / 2, y: y + w * 1.22, s: w / 100, dir: -s, t: k, brazo: 2.2 + sin(k * 9) * 0.3 }); else if (f) c.drawImage(f, X, y, w, w) })
    letra(c, L.nombre, i ? 74 : 326, m + s * 84 + (i ? 6 : -10), 32, '#fff', e.o, 8); letra(c, L.dados, i ? 74 : 326, m + s * 84 + (i ? 35 : 19), 17, '#ffe58a', e.o, 5, "'Alegreya Sans', sans-serif", 800); c.restore()
  })
  if (golpe > 0) { const z = golpe < 1 ? mezcla(3.4, 1, rebota(golpe)) : 1 + sin(k * 12) * 0.02; c.globalAlpha = min(1, golpe * 4) * (1 - sale); destello(c, 200, m, 74 * z, 13, '#ffd84a', k * 0.6); destello(c, 200, m, 54 * z, 13, '#fff6d0', -k * 0.8); en(c, 200, m, z, -0.1, () => letra(c, 'VS', 0, 2, 52, '#d2283f', '#2b0d12', 11)); c.globalAlpha = 1 }
  c.restore(); fogonazo(c, tramo(k, 0.34, 0.22), H, 0.8)
}
export function fogonazo(c, k, H, a = 0.7, f = '255,255,255') { if (k <= 0 || k >= 1) return; c.fillStyle = `rgba(${f},${a * (1 - k) ** 2})`; c.fillRect(-20, -20, 440, H + 40) }

// Estrella de tebeo, con puntas desiguales
export function destello(c, x, y, r, n = 12, f = '#ffd84a', g = 0, s = null) { c.beginPath(); for (let i = 0; i < n * 2; i++) { const a = g + (i * PI) / n, q = r * (i % 2 ? 0.62 : 0.88 + 0.24 * azar(i + n)); c.lineTo(x + cos(a) * q, y + sin(a) * q) } c.closePath(); c.fillStyle = f; c.fill(); if (s) { c.strokeStyle = s; c.lineWidth = 3; c.lineJoin = 'round'; c.stroke() } }
const GRITOS = ['¡PUM!', '¡ZASCA!', '¡PLAF!', '¡TOMA!', '¡ZAS!', '¡BOOM!']
// Onomatopeya de un buen golpe
export function grito(c, x, y, k, n, eq) { if (k <= 0 || k >= 1) return; const z = pum(min(1, k * 5)) * (1 + k * 0.12), a = (azar(n + 2) - 0.5) * 0.44; c.globalAlpha = min(1, (1 - k) * 4); en(c, max(72, min(328, x)), y, z, a, () => { destello(c, 0, 0, 62, 11, EQ[eq].c, n, TINTA); destello(c, 0, 0, 46, 11, '#fff3b0', n + 0.3); letra(c, GRITOS[n % GRITOS.length], 0, 2, 27, '#d2283f', '#fff', 6) }); c.globalAlpha = 1 }
// Resplandor que suma luz
export function luz(c, x, y, r, col, a = 0.7) { if (r <= 0 || a <= 0) return; c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, rosa(col, a)); g.addColorStop(1, rosa(col, 0)); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.restore() }
// Estela de lo que va por el aire. p(k): dónde estaba en k; fuego: los golpes de 5 o más
export function estela(c, p, k, r, col, fuego, t) {
  const n = 9; for (let i = n; i > 0; i--) { const q = k - i * 0.055; if (q < 0) continue; const [x, y] = p(q), z = 1 - i / (n + 1); c.globalAlpha = z * 0.75; bola(c, x, y, r * (0.35 + z * 0.65), fuego ? ['#ff5a1f', '#ff9d2e', '#ffe066'][Math.floor(z * 2.99)] : i % 2 ? '#fff' : col, null) }
  c.globalAlpha = 1; const [x, y] = p(k); luz(c, x, y, r * (fuego ? 4.2 : 2.6), fuego ? '#ff8a1f' : col, fuego ? 0.85 : 0.5); if (fuego) for (let i = 0; i < 5; i++) { const u = (t * 5 + i / 5) % 1, [a, b] = p(max(0, k - u * 0.45)); bola(c, a + (azar(i) - 0.5) * 22 * u, b - u * 14, 2.8 * (1 - u) + 0.6, '#ffe066', null) }
}
// Onda por el suelo
export function onda(c, x, y, k, r, col = '#ffffff', l = 9) { if (k <= 0 || k >= 1) return; const q = frena(k) * r; c.globalAlpha = 1 - k; ovalo(c, x, y, q, q * 0.3, null, col, l * (1 - k) + 1); c.globalAlpha = 1 }
// Líneas de velocidad hacia un punto, por los bordes
export function velocidad(c, x, y, a, H, t, col = '#fff') { if (a <= 0) return; c.globalAlpha = min(0.85, a); c.fillStyle = col; c.beginPath(); const n = 34, q = Math.floor(t * 24); for (let i = 0; i < n; i++) { const g = ((i + azar(i + q)) / n) * tau, d = 150 + azar(i * 3 + q) * 90, w = 0.012 + azar(i + q * 2) * 0.03; c.moveTo(x + cos(g) * d, y + sin(g) * d * 1.25); c.lineTo(x + cos(g - w) * 700, y + sin(g - w) * 700); c.lineTo(x + cos(g + w) * 700, y + sin(g + w) * 700) } c.fill(); c.globalAlpha = 1 }
// Pedazos de nieve que saltan y caen
export function metralla(c, x, y, k, n, v, gira = 0) { if (k <= 0 || k > 1.5) return; for (let i = 0; i < n; i++) { const a = -PI / 2 + (azar(i + 11) - 0.5) * 2.3 + gira * 0.5, q = v * (0.45 + azar(i + 31)), X = x + cos(a) * q * k, Y = y + sin(a) * q * k + 430 * k * k; if (Y > y + 26) continue; bola(c, X, Y, 3 + azar(i + 5) * 7, '#fbfdff', '#8fb0d0', 1.2) } }
// Rayos de luz que giran detrás de quien gana
export function rayos(c, x, y, k, t, col, r = 460) { if (k <= 0) return; c.save(); c.globalAlpha = min(1, k) * 0.5; const g = c.createRadialGradient(x, y, 20, x, y, r); g.addColorStop(0, rosa('#fff6c8', 0.95)); g.addColorStop(0.35, rosa(col, 0.75)); g.addColorStop(1, rosa(col, 0)); c.fillStyle = g; c.beginPath(); for (let i = 0; i < 14; i++) { const a = t * 0.35 + (i / 14) * tau; c.moveTo(x, y); c.lineTo(x + cos(a - 0.12) * r, y + sin(a - 0.12) * r); c.lineTo(x + cos(a + 0.12) * r, y + sin(a + 0.12) * r) } c.fill(); c.restore() }
// Cohetes en el cielo: suben y revientan, uno detrás de otro. k: segundos desde el primero
export function fuegos(c, k, H, cols) {
  if (k <= 0) return
  for (let i = 0; i < 4; i++) {
    const vuelta = Math.floor((k - i * 0.42) / 1.9), u = (k - i * 0.42) - vuelta * 1.9; if (vuelta < 0) continue; const s = i + vuelta * 7, x = 50 + azar(s + 1) * 300, y = 90 + azar(s + 2) * max(40, H * 0.2), col = cols[s % cols.length]
    if (u < 0.4) { const q = u / 0.4, Y = mezcla(H * 0.62, y, frena(q)); for (let n = 0; n < 4; n++) bola(c, x + sin(n + u * 30) * 1.5, Y + n * 9, 2.6 - n * 0.5, n ? '#ffb44a' : '#fff', null) } else {
      const q = (u - 0.4) / 1.3; if (q >= 1) continue; const e = frena(q); c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = (1 - q) ** 1.3; c.lineCap = 'round'; for (let n = 0; n < 26; n++) { const a = (n / 26) * tau, r = (n % 2 ? 78 : 50) * e, X = x + cos(a) * r, Yy = y + sin(a) * r + q * q * 34; c.beginPath(); c.moveTo(x + cos(a) * r * 0.72, y + sin(a) * r * 0.72 + q * q * 26); c.lineTo(X, Yy); c.strokeStyle = n % 2 ? col : '#ffe9a0'; c.lineWidth = 3.4 * (1 - q * 0.6); c.stroke() } c.restore(); if (q < 0.15) luz(c, x, y, 110, '#ffffff', 0.7 * (1 - q / 0.15)) }
  }
}
// Nieve estampada en el cristal, que resbala
export function cristal(c, k, H, s = 0) { if (k <= 0 || k > 3.2) return; const a = min(1, (3.2 - k) * 1.2); for (let i = 0; i < 6; i++) { const n = i + s, q = k - azar(n + 4) * 0.14; if (q <= 0) continue; const x = 30 + azar(n * 7 + 1) * 340, r = (15 + azar(n + 6) * 23) * pum(min(1, q * 7)), y = H * (0.14 + azar(n * 5 + 2) * 0.42) + max(0, q - 0.35) ** 2 * (13 + azar(n) * 22); c.globalAlpha = a * 0.92; for (let m = 0; m < 8; m++) { const g = azar(m + n * 9) * tau, d = r * (0.5 + azar(m + n) * 0.75); bola(c, x + cos(g) * d, y + sin(g) * d, r * (0.18 + azar(m + 2) * 0.22), '#fff', null) } bola(c, x, y, r * 0.8, '#fff', null); if (q > 0.4) { c.beginPath(); c.roundRect(x - r * 0.3, y - (q - 0.35) * 26, r * 0.6, (q - 0.35) * 26, r * 0.3); c.fill() } ovalo(c, x + r * 0.15, y + r * 0.2, r * 0.5, r * 0.36, 'rgba(150,185,220,.35)', null) } c.globalAlpha = 1 }
// Barra de fuerza: cuánto lleva cada lado, tirando de la cuerda. a y b: los puntos de ahora; k: cuánto se ve
export function fuerza(c, a, b, k, y, eqs, late) {
  if (k <= 0) return; const w = 252, x = 74, p = max(0.07, min(0.93, (a + 2) / (a + b + 4)))
  c.save(); c.globalAlpha = k; c.translate(0, (1 - k) * -26); c.beginPath(); c.roundRect(x - 4, y - 4, w + 8, 22, 11); c.fillStyle = '#2b1a0e'; c.fill(); c.strokeStyle = '#e3b04b'; c.lineWidth = 2.5; c.stroke(); c.beginPath(); c.roundRect(x, y, w, 14, 7); c.clip()
  c.fillStyle = EQ[eqs[0]].c; c.fillRect(x, y, w * p, 14); c.fillStyle = EQ[eqs[1]].c; c.fillRect(x + w * p, y, w, 14); c.fillStyle = '#ffffff55'; c.fillRect(x, y + 2, w, 3.5); c.restore(); c.save(); c.globalAlpha = k; const r = 12 + late * 6; luz(c, x + w * p, y + 7, r * 2.6, '#ffe066', 0.4 + late * 0.5); destello(c, x + w * p, y + 7, r, 8, '#fff6d0', 0, '#8a5a12'); c.restore()
}
// Cinta con el resultado, que cae de golpe
export function cartela(c, k, y, txt, col, borde) { if (k <= 0) return; const q = min(1, k / 0.32), z = q < 1 ? mezcla(2.6, 1, frena(q)) : 1 + sin(k * 5) * 0.012, t = k > 0.3 && k < 0.6 ? (0.6 - k) * 16 : 0; c.save(); c.globalAlpha = min(1, q * 2.5); en(c, 200 + sin(k * 90) * t, y + cos(k * 77) * t, z, -0.035, () => { const w = min(156, 34 + txt.length * 11.5); for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * (w - 14), -12); c.lineTo(s * (w + 24), -8); c.lineTo(s * (w + 11), 10); c.lineTo(s * (w + 24), 28); c.lineTo(s * (w - 14), 26); c.closePath(); c.fillStyle = borde; c.fill(); c.strokeStyle = TINTA; c.lineWidth = 2.5; c.stroke() } c.beginPath(); c.roundRect(-w, -26, w * 2, 48, 9); c.fillStyle = col; c.fill(); c.strokeStyle = '#ffd84a'; c.lineWidth = 4; c.stroke(); letra(c, txt, 0, 0, min(31, 330 / txt.length * 1.55), '#fff', borde, 7) }); c.restore() }
// Bordes oscuros para que el centro mande
export function foco(c, H, G, a) { if (a <= 0) return; const g = c.createRadialGradient(200, G - 50, 120, 200, G - 50, 400); g.addColorStop(0, 'rgba(20,10,40,0)'); g.addColorStop(1, `rgba(20,10,40,${a})`); c.fillStyle = g; c.fillRect(-20, -20, 440, H + 40) }
