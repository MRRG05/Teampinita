// El cartel de duelo con el que empieza cada batalla, en cuatro versiones. Todas duran lo mismo y son función del tiempo.
// lados: [quien ataca, a la izquierda; el otro, a la derecha], cada uno { eq, nombre, dados, gente: [figuras] }. k: segundos. V: medidas de la escena
import { EQ, azar, bola, copos, en, frena, letra, mezcla, ovalo, pum, rebota, suave, tramo } from './dibujos'
import { destello, fogonazo, luz, rosa } from './efectos'

const tau = Math.PI * 2, { sin, cos, min, max, abs, floor, PI } = Math
export const DUELO = 2.3, GOLPE = 0.42 // el choque, para el sonido
const OSCURO = ['#5a0f2a', '#0e2f5e'], SANS = "'Alegreya Sans', sans-serif"
const poli = (c, p) => { c.beginPath(); p.forEach(([x, y]) => c.lineTo(x, y)); c.closePath() }
const oculta = (c, a, f) => { c.save(); c.globalAlpha *= a; f(); c.restore() }

// La figura grande, con los pies en x, y. alto: lo que mide de los pies a la coronilla
const siluetas = new WeakMap()
function negra(i) { let s = siluetas.get(i); if (!s) { s = document.createElement('canvas'); s.width = i.width; s.height = i.height; const q = s.getContext('2d'); q.drawImage(i, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#160a1c'; q.fillRect(0, 0, s.width, s.height); siluetas.set(i, s) } return s }
function heroe(c, F, x, y, alto, dir, sombra = 0) {
  if (!F?.grande) return; const [w, h, ox, oy] = F.marco, q = alto / 124 / 5.5
  c.save(); c.translate(x, y); c.scale(dir * q, q); if (sombra < 1) c.drawImage(F.grande, -ox, -oy, w, h); if (sombra > 0) { c.globalAlpha *= sombra; c.drawImage(negra(F.grande), -ox, -oy, w, h) } c.restore()
}
// Hasta cuatro por lado: quien va delante, grande, y los demás asomando por detrás
const grupo = (L, f) => L.gente.slice(0, 4).map((F, i) => [F, i]).reverse().forEach(([F, i]) => f(F, i))
const trama = (c, x0, y0, x1, y1, col) => { c.fillStyle = col; c.beginPath(); for (let y = y0, f = 0; y < y1; y += 11, f++) for (let x = x0 + (f % 2) * 6.5; x < x1; x += 13) { const r = 4.2 * max(0, (y - y0) / (y1 - y0)); if (r > 0.4) { c.moveTo(x + r, y); c.arc(x, y, r, 0, tau) } } c.fill() }
// Letras con canto, brillo y reborde
function metal(c, t, x, y, px, { alto = ['#fff7c9', '#ffd23f', '#e8860c', '#fff0a0'], canto = '#7a2a08', borde = '#24090c', z = 1, g = 0, fam = "'Vollkorn SC', Georgia, serif" } = {}) {
  en(c, x, y, z, g, () => {
    c.font = `900 ${px}px ${fam}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.strokeStyle = borde; c.lineWidth = px * 0.2; c.strokeText(t, 0, px * 0.06); c.fillStyle = canto; for (let i = 5; i > 0; i--) c.fillText(t, 0, i * px * 0.018)
    const G = c.createLinearGradient(0, -px * 0.4, 0, px * 0.4); G.addColorStop(0, alto[0]); G.addColorStop(0.46, alto[1]); G.addColorStop(0.5, alto[2]); G.addColorStop(1, alto[3]); c.fillStyle = G; c.fillText(t, 0, 0); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = px * 0.018; c.strokeText(t, 0, -px * 0.008)
  })
}
// Placa con el equipo y los dados que trae
function placa(c, L, x, y, k, s) {
  if (k <= 0) return; const e = EQ[L.eq], q = frena(k), w = 172
  c.save(); c.translate(x + s * (1 - q) * 260, y); c.transform(1, 0, -0.22, 1, 0, 0); c.fillStyle = '#1a0b12'; c.fillRect(-w / 2 - 5, -25, w + 10, 56); c.fillStyle = e.c; c.fillRect(-w / 2, -21, w, 31); c.fillStyle = '#ffd84a'; c.fillRect(-w / 2, 10, w, 17); c.fillStyle = 'rgba(255,255,255,.22)'; c.fillRect(-w / 2, -21, w, 12)
  c.transform(1, 0, 0.22, 1, 0, 0); letra(c, L.nombre, 0, -5, 27, '#fff', e.o, 6); letra(c, L.dados, 0, 19, 14, '#3a1a08', null, 0, SANS, 800); c.restore()
}
const pedazos = (c, x, y, k, n, cols, v = 420) => { if (k <= 0 || k > 1.3) return; for (let i = 0; i < n; i++) { const a = azar(i + 3) * tau, q = v * (0.35 + azar(i + 21)) * frena(min(1, k)), r = (5 + azar(i + 9) * 15) * (1 - k * 0.6); en(c, x + cos(a) * q, y + sin(a) * q * 0.75 + k * k * 90, 1, a + k * 8 * (azar(i) - 0.5), () => { poli(c, [[-r, r * 0.5], [r * 0.9, 0], [-r * 0.3, -r * 0.7]]); c.fillStyle = cols[i % cols.length]; c.fill(); c.strokeStyle = 'rgba(20,6,12,.6)'; c.lineWidth = 1.2; c.stroke() }) } }

// ---------- 1. Choque: la pantalla se parte en dos por un rayo ----------
function choque(c, k, V, lados) {
  const { W, H } = V, A = 200 - W / 2 - 40, B = 200 + W / 2 + 40, m = H / 2, d = 62, sale = tramo(k, DUELO - 0.36, 0.36) ** 2, g = k - GOLPE, t = g > 0 ? max(0, 1 - g / 0.4) * 12 : 0, raya = (y) => 200 + d * (1 - (2 * y) / H)
  c.save(); c.translate(sin(k * 97) * t, cos(k * 83) * t)
  lados.forEach((L, i) => {
    const s = i ? 1 : -1, e = EQ[L.eq], entra = (1 - frena(tramo(k, 0.02, 0.36))) * (W / 2 + 90) + sale * (W / 2 + 130)
    c.save(); c.translate(s * entra, -s * entra * 0.12); poli(c, i ? [[raya(-60), -60], [B, -60], [B, H + 60], [raya(H + 60), H + 60]] : [[A, -60], [raya(-60), -60], [raya(H + 60), H + 60], [A, H + 60]])
    const G = c.createRadialGradient(200 + s * W * 0.27, m * 0.8, 20, 200 + s * W * 0.27, m, W * 0.5); G.addColorStop(0, e.l); G.addColorStop(0.28, e.c); G.addColorStop(1, OSCURO[L.eq]); c.fillStyle = G; c.fill(); c.clip()
    c.save(); c.translate(200 + s * W * 0.27, m); c.rotate(k * 0.25 * s); c.fillStyle = 'rgba(255,255,255,.1)'; c.beginPath(); for (let n = 0; n < 16; n++) { const a = (n / 16) * tau; c.moveTo(0, 0); c.lineTo(cos(a) * 700, sin(a) * 700); c.lineTo(cos(a + 0.17) * 700, sin(a + 0.17) * 700) } c.fill(); c.restore()
    trama(c, i ? 150 : A, m + 10, i ? B : 260, H + 10, rosa(e.o, 0.5))
    c.fillStyle = 'rgba(255,255,255,.5)'; for (let n = 0; n < 15; n++) { const w = 70 + azar(n + 8) * 170, x = A - 200 + ((azar(n + 3 + i * 40) * (W + 400) - s * k * 1500) % (W + 400) + W + 400) % (W + 400); c.fillRect(x, azar(n + i * 30) * H, w, 1 + azar(n) * 2.6) }
    const paso = (1 - frena(tramo(k, 0.06, 0.4))) * 150 - (g > 0 ? 16 * frena(min(1, g / 1.5)) : 0), X = 200 + s * (W * 0.27 + 14)
    grupo(L, (F, n) => heroe(c, F, X + s * (paso * (1 + n * 0.4) + [0, 104, -62, 168][n]), H + [112, 66, 38, 40][n], [350, 262, 232, 214][n], -s)); if (!L.gente.length) letra(c, '¿Nadie?', X, m, 44, '#fff', e.o)
    c.restore()
  })
  // El rayo por la grieta
  if (g > -0.02 && sale < 1) oculta(c, 1 - sale, () => { const n = 9, q = floor(k * 18), p = Array.from({ length: n + 1 }, (_, i) => { const y = -30 + (i / n) * (H + 60); return [raya(y) + (azar(i * 7 + q) - 0.5) * 44, y] }); c.lineJoin = 'bevel'; for (const [w, col] of [[46, 'rgba(255,190,50,.28)'], [24, 'rgba(255,220,90,.75)'], [9, '#ffffff']]) { c.beginPath(); p.forEach((v) => c.lineTo(...v)); c.strokeStyle = col; c.lineWidth = w * (1 + max(0, 0.3 - g) * 5); c.stroke() } })
  pedazos(c, 200, m, g, 34, ['#ffd84a', '#fff', EQ[lados[0].eq].c, EQ[lados[1].eq].c], 520)
  if (g > -0.14) { const q = tramo(g, -0.14, 0.2), z = (q < 1 ? mezcla(4, 1, q * q) : 1 + 0.16 * max(0, 1 - (g - 0.06) / 0.25) + sin(k * 7) * 0.012) * (1 + sale * 1.6); oculta(c, min(1, q * 2) * (1 - sale), () => { luz(c, 200, m, 190, '#ffb52e', 0.75); metal(c, 'V', 200 - 43 * z, m - 12 * z, 168, { z, g: -0.12 }); metal(c, 'S', 200 + 47 * z, m + 16 * z, 156, { z, g: -0.05 }) }) }
  lados.forEach((L, i) => placa(c, L, 200 + (i ? 1 : -1) * (W / 2 - 122), i ? 44 : H - 44, tramo(k, GOLPE + 0.1, 0.3) * (1 - sale), i ? 1 : -1))
  c.restore(); fogonazo(c, tramo(k, GOLPE - 0.02, 0.3), H, 0.95)
}

// ---------- 2. Gran velada: el ring, los focos y el letrero de bombillas ----------
function velada(c, k, V, lados) {
  const { W, H } = V, A = 200 - W / 2 - 20, sale = tramo(k, DUELO - 0.34, 0.34), g = k - GOLPE, suelo = H * 0.74
  c.save(); c.globalAlpha = tramo(k, 0, 0.12) * (1 - sale * sale)
  const N = c.createLinearGradient(0, 0, 0, H); N.addColorStop(0, '#0a0716'); N.addColorStop(0.7, '#2b1440'); N.addColorStop(1, '#120818'); c.fillStyle = N; c.fillRect(A, -40, W + 40, H + 80)
  // El público, con sus móviles
  for (let f = 0; f < 4; f++) { c.fillStyle = ['#3a2560', '#33205a', '#2b1a4e', '#221440'][f]; c.beginPath(); const y = H * (0.42 + f * 0.075); for (let i = 0; i < W / 23 + 3; i++) { const x = A + i * 23 + (f % 2) * 11, b = abs(sin(k * 6 + i * 1.7 + f)) * 4; c.moveTo(x + 10, y - b); c.arc(x, y - b, 10, 0, tau); c.rect(x - 12, y + 7 - b, 24, 60) } c.fill() }
  for (let i = 0; i < 46; i++) { const q = (k * 1.4 + azar(i + 4) * 5) % 1.5; if (q < 0.16) { const x = A + azar(i) * W, y = H * (0.36 + azar(i + 60) * 0.3); luz(c, x, y, 34 * (1 - q / 0.2), '#dfeaff', 0.9); bola(c, x, y, 2.4, '#fff', null) } }
  // Focos
  c.save(); c.globalCompositeOperation = 'lighter'; lados.forEach((L, i) => { const s = i ? 1 : -1, x1 = 200 + s * W * 0.25 + sin(k * 2.4 + i * 2) * 14 * (1 - tramo(k, 0.5, 0.6)), x0 = 200 + s * W * 0.12, G = c.createLinearGradient(x0, -20, x1, suelo + 30); G.addColorStop(0, 'rgba(255,245,210,.8)'); G.addColorStop(1, rosa(EQ[L.eq].c, 0.14)); c.fillStyle = G; poli(c, [[x0 - 9, -30], [x0 + 9, -30], [x1 + 112, suelo + 46], [x1 - 112, suelo + 46]]); c.fill() }); c.restore()
  // La lona y las cuerdas de detrás
  poli(c, [[A - 30, H + 50], [A + W * 0.1, suelo - 22], [A + W * 0.95 + 14, suelo - 22], [A + W + 70, H + 50]]); const Z = c.createLinearGradient(0, suelo - 22, 0, H); Z.addColorStop(0, '#7fa6cf'); Z.addColorStop(1, '#e9f3fb'); c.fillStyle = Z; c.fill()
  lados.forEach((L, i) => ovalo(c, 200 + (i ? 1 : -1) * W * 0.25, suelo + 30, 130, 26, rosa(EQ[L.eq].c, 0.4))); ;[0, 1, 2].forEach((n) => { const y = suelo - 46 - n * 25; c.strokeStyle = ['#d8344f', '#f4f0e6', '#2f6fc0'][n]; c.lineWidth = 5; c.beginPath(); c.moveTo(A, y - 8); c.quadraticCurveTo(200, y + 5 + sin(k * 20 + n) * 5 * max(0, 1 - abs(g) * 3), A + W + 40, y - 8); c.stroke() })
  lados.forEach((L, i) => {
    const s = i ? 1 : -1, X = 200 + s * W * 0.25, llega = 1 - frena(tramo(k, 0.1 + i * 0.06, 0.34)), cae = rebota(tramo(k, 0.12 + i * 0.06, 0.45))
    grupo(L, (F, n) => { const x = X + s * [0, 84, -74, 142][n], y = suelo + [44, 16, 6, 2][n] - (1 - cae) * 190; ovalo(c, x + s * llega * 120, suelo + [44, 16, 6, 2][n], 46, 9, 'rgba(20,10,40,.4)'); heroe(c, F, x + s * llega * 120, y - abs(sin(k * 6 + n)) * 5, [228, 184, 172, 160][n], -s) })
  })
  // El letrero, que baja con sus cadenas y se queda balanceando
  const b = rebota(tramo(k, GOLPE - 0.3, 0.6)), y = mezcla(-150, 118, b) - sale * 260, a = sin(k * 5) * 0.05 * (1 - tramo(k, 0.9, 1.2)); en(c, 200, y, 1, a, () => {
    c.strokeStyle = '#c9a04a'; c.lineWidth = 4; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 62, -60); c.lineTo(s * 54, -330); c.stroke() } luz(c, 0, 0, 200, '#ffae3a', 0.5)
    c.beginPath(); c.roundRect(-104, -72, 208, 144, 22); c.fillStyle = '#8c1526'; c.fill(); c.lineWidth = 7; c.strokeStyle = '#ffcf4a'; c.stroke(); c.beginPath(); c.roundRect(-86, -54, 172, 108, 12); c.fillStyle = '#3a0712'; c.fill()
    const P = []; for (let i = 0; i <= 10; i++) { P.push([-92 + i * 18.4, -62], [-92 + i * 18.4, 62]) } for (let i = 1; i < 7; i++) P.push([-95, -62 + i * 17.7], [95, -62 + i * 17.7]); P.forEach(([px, py], i) => { const on = floor(k * 11 + i) % 3 > 0; if (on) bola(c, px, py, 7, 'rgba(255,214,90,.35)', null); bola(c, px, py, 3.8, on ? '#fff4bd' : '#a8641e', '#5a2408', 1) }); metal(c, 'VS', 0, 4, 104, { canto: '#a32a10' })
  })
  // Rótulos de presentador
  lados.forEach((L, i) => { const s = i ? 1 : -1, q = frena(tramo(k, GOLPE + 0.12 + i * 0.1, 0.3)), x = 200 + s * (W / 2 - 126) + s * (1 - q) * 300; c.fillStyle = '#14080fdd'; c.fillRect(x - 116, H - 58, 232, 42); c.fillStyle = EQ[L.eq].c; c.fillRect(x - 116, H - 58, 232, 5); c.fillStyle = '#ffcf4a'; c.fillRect(x - s * 116 - (s > 0 ? 0 : 7), H - 58, 7, 42); letra(c, L.nombre, x - 40, H - 33, 27, '#fff', EQ[L.eq].o, 5); letra(c, L.dados, x + 64, H - 32, 17, '#ffd84a', null, 0, SANS, 800) })
  c.restore(); fogonazo(c, tramo(k, GOLPE - 0.06, 0.22), H, 0.5, '255,240,200')
}

// ---------- 3. Recreativa: neones, barras de vida y fuego ----------
function recreativa(c, k, V, lados) {
  const { W, H } = V, A = 200 - W / 2 - 10, sale = tramo(k, DUELO - 0.3, 0.3), g = k - GOLPE, hz = H * 0.6
  c.save(); if (sale > 0) { c.beginPath(); const n = 14; for (let i = 0; i < n; i++) { const w = (W + 20) * (1 - sale) * (0.7 + azar(i + 5) * 0.6); if (i % 2) c.rect(A, (i * H) / n, w, H / n + 1); else c.rect(A + W + 20 - w, (i * H) / n, w, H / n + 1) } c.clip() } c.globalAlpha = tramo(k, 0, 0.08)
  const N = c.createLinearGradient(0, 0, 0, hz); N.addColorStop(0, '#0b0326'); N.addColorStop(1, '#5a1478'); c.fillStyle = N; c.fillRect(A, -20, W + 20, H + 40)
  const S = c.createLinearGradient(0, hz - 130, 0, hz); S.addColorStop(0, '#ffe14a'); S.addColorStop(1, '#ff2f8e'); c.save(); c.beginPath(); c.rect(A, 0, W + 20, hz); c.clip(); bola(c, 200, hz - 22, 118, null, null); c.fillStyle = S; c.fill(); c.fillStyle = '#4a1068'; for (let i = 0; i < 7; i++) c.fillRect(60, hz - 82 + i * 15, 280, 1.5 + i * 1.3); c.restore()
  c.fillStyle = '#12042e'; c.fillRect(A, hz, W + 20, H); c.strokeStyle = '#ff4fd0'; c.lineWidth = 1.6; c.beginPath(); for (let i = -22; i <= 22; i++) { c.moveTo(200 + i * 14, hz); c.lineTo(200 + i * 110, H + 20) } for (let i = 0; i < 9; i++) { const q = ((i + (k * 3) % 1) / 9) ** 2.4; c.moveTo(A, hz + q * (H - hz)); c.lineTo(A + W + 20, hz + q * (H - hz)) } c.stroke()
  lados.forEach((L, i) => {
    const s = i ? 1 : -1, e = EQ[L.eq], q = frena(tramo(k, 0.05 + i * 0.05, 0.32)), X = 200 + s * (W * 0.29) + s * (1 - q) * (W * 0.6), w = W * 0.17, y0 = 62, y1 = H - 62, P = [[X - w - 26, y0], [X + w - 26, y0], [X + w + 26, y1], [X - w + 26, y1]].map(([x, y]) => [i ? x : 2 * X - x, y])
    c.save(); poli(c, P); const G = c.createLinearGradient(0, y0, 0, y1); G.addColorStop(0, OSCURO[L.eq]); G.addColorStop(1, e.c); c.fillStyle = G; c.fill(); c.save(); c.clip(); c.fillStyle = rosa(e.l, 0.16); for (let n = -3; n < 14; n++) { const y = y0 + ((n * 34 + k * 190) % 480) - 60; poli(c, [[X - 260, y + 70], [X + 260, y - 70], [X + 260, y - 54], [X - 260, y + 86]]); c.fill() } c.restore()
    c.beginPath(); c.rect(X - w * 2.2, -60, w * 4.4, y1 + 57); c.clip(); const z = 1 + max(0, 0.25 - abs(g)) * 0.3; grupo(L, (F, n) => heroe(c, F, X + s * [4, 78, -66, 132][n] + s * (1 - q) * 120, y1 + [92, 62, 40, 30][n] - abs(sin(k * 5 + n)) * 4, [330, 250, 226, 205][n] * z, -s)); c.restore()
    c.lineJoin = 'miter'; for (const [l, col] of [[11, rosa(e.c, 0.4)], [5, e.l], [2, '#fff']]) { poli(c, P); c.strokeStyle = col; c.lineWidth = l; c.stroke() }
    // Barra de vida y nombre
    const bx = 200 + s * 66, bw = (W / 2 - 92) * tramo(k, 0.35, 0.5); c.save(); c.transform(1, 0, s * 0.35, 1, -s * 0.35 * 30, 0); c.fillStyle = '#0b0326'; c.fillRect(i ? bx - 4 : bx - (W / 2 - 88), 17, W / 2 - 84, 24); c.strokeStyle = '#fff'; c.lineWidth = 2; c.strokeRect(i ? bx - 4 : bx - (W / 2 - 88), 17, W / 2 - 84, 24); const Y = c.createLinearGradient(0, 20, 0, 38); Y.addColorStop(0, '#fff6a0'); Y.addColorStop(1, '#ff9d1e'); c.fillStyle = Y; c.fillRect(i ? bx : bx - bw, 21, bw, 16); c.restore()
    oculta(c, tramo(k, GOLPE, 0.15), () => { c.save(); c.translate(200 + s * (W * 0.29), H - 32); c.transform(1, 0, -0.2, 1, 0, 0); letra(c, L.nombre.toUpperCase(), 0, -5, 38, '#fff', e.c, 9, SANS, 800); letra(c, L.dados.toUpperCase(), 0, 21, 16, '#7df9ff', '#0b0326', 4, SANS, 800); c.restore() })
  })
  // VS en llamas
  const q = tramo(k, GOLPE - 0.16, 0.2); if (q > 0) { const z = q < 1 ? mezcla(3.2, 1, q * q) : 1 + sin(k * 30) * 0.012, x = 200, y = H / 2 + 6; oculta(c, min(1, q * 2), () => { luz(c, x, y, 170, '#ff6a1f', 0.85); for (let i = 0; i < 44; i++) { const u = (k * 1.7 + azar(i)) % 1, fx = x + (azar(i + 50) - 0.5) * 170, r = (1 - u) * (10 + azar(i + 9) * 13); c.globalAlpha = (1 - u) * 0.9; bola(c, fx + sin(k * 9 + i) * 7, y + 46 - u * 130, r, ['#ff3d12', '#ff8a1f', '#ffd84a'][floor((1 - u) * 2.99)], null) } c.globalAlpha = 1; const j = floor(k * 14) % 9 === 0 ? 5 : 1.6; for (const [dx, col] of [[-j, '#00f0ff'], [j, '#ff2bd0']]) oculta(c, 0.8, () => en(c, x + dx * 2, y, [z, z], -0.06, () => letra(c, 'VS', 0, 0, 142, col, null, 0, SANS, 800))); metal(c, 'VS', x, y, 142, { z, g: -0.06, fam: SANS, alto: ['#ffffff', '#ffe95a', '#ff7a12', '#ffd23f'], canto: '#c2130a', borde: '#2a0440' }) }) }
  if (k > 1.45) { const u = tramo(k, 1.45, 0.16), z = mezcla(2.4, 1, frena(u)); oculta(c, u * (floor(k * 14) % 3 ? 1 : 0.55), () => en(c, 200, H - 30, z, 0, () => letra(c, '¡LUCHA!', 0, 0, 34, '#fff', '#d0123c', 9, SANS, 800))) }
  c.fillStyle = 'rgba(5,0,20,.2)'; for (let y = 0; y < H; y += 3.4) c.fillRect(A, y, W + 20, 1.2); c.restore(); fogonazo(c, tramo(k, GOLPE - 0.02, 0.18), H, 0.7, '255,120,220')
}

// ---------- 4. Duelo al sol: miradas de cine del oeste y siluetas en la nieve ----------
function sol(c, k, V, lados) {
  const { W, H } = V, A = 200 - W / 2 - 10, sale = tramo(k, DUELO - 0.36, 0.36), corte = 0.92, abierto = tramo(k, corte, 0.14)
  c.save(); c.globalAlpha = tramo(k, 0, 0.1) * (1 - sale * sale)
  const C = c.createLinearGradient(0, 0, 0, H); C.addColorStop(0, '#5c1631'); C.addColorStop(0.4, '#d9481c'); C.addColorStop(0.72, '#ffb53c'); C.addColorStop(1, '#ffe49a'); c.fillStyle = C; c.fillRect(A, -30, W + 20, H + 60)
  if (k < corte + 0.14) {
    // Miradas: dos tiras con los ojos de quienes van delante
    c.save(); c.globalAlpha *= 1 - abierto; c.fillStyle = '#1a0708'; c.fillRect(A, -30, W + 20, H + 60)
    lados.forEach((L, i) => {
      const s = i ? 1 : -1, y = i ? H * 0.5 + 5 : 34, h = H * 0.5 - 39, q = frena(tramo(k, 0.04 + i * 0.3, 0.22)), x = s * (1 - q) * W; c.save(); c.translate(x, 0); c.beginPath(); c.rect(A, y, W + 20, h); c.clip(); const G = c.createLinearGradient(A, 0, A + W, 0); G.addColorStop(i ? 1 : 0, EQ[L.eq].c); G.addColorStop(i ? 0 : 1, OSCURO[L.eq]); c.fillStyle = G; c.fillRect(A, y, W + 20, h)
      c.fillStyle = 'rgba(255,220,160,.18)'; for (let n = 0; n < 12; n++) c.fillRect(A + ((azar(n + i * 9) * W * 1.5 - s * k * 500) % (W * 1.5) + W * 1.5) % (W * 1.5) - 100, y + azar(n + 3) * h, 160, 2)
      const l = L.gente.slice(0, 3), n = l.length; l.forEach((F, j) => { const px = 200 + (n > 1 ? (j - (n - 1) / 2) * min(250, (W * 0.86) / n) : 0) - s * (12 + k * 26), al = 560 + k * 46; heroe(c, F, px, y + h * 0.5 + al * 0.703, al, -s) }); if (!n) letra(c, 'Aquí no hay nadie', 200, y + h / 2, 34, '#fff', EQ[L.eq].o)
      c.fillStyle = 'rgba(20,5,5,.25)'; c.fillRect(A, y, W + 20, 9); c.fillRect(A, y + h - 9, W + 20, 9); c.restore()
    }); c.restore()
  }
  if (abierto > 0) {
    c.save(); c.globalAlpha *= abierto; const u = k - corte, z = 1.12 - 0.1 * frena(min(1, u / 1.3)); c.translate(200 * (1 - z), H * 0.6 * (1 - z)); c.scale(z, z); const hy = H * 0.7
    c.save(); c.translate(200, hy - 74); c.rotate(u * 0.12); c.fillStyle = 'rgba(255,236,170,.2)'; c.beginPath(); for (let i = 0; i < 18; i++) { const a = (i / 18) * tau; c.moveTo(0, 0); c.lineTo(cos(a) * 640, sin(a) * 640); c.lineTo(cos(a + 0.16) * 640, sin(a + 0.16) * 640) } c.fill(); c.restore(); bola(c, 200, hy - 74, 128, 'rgba(255,240,180,.35)', null); bola(c, 200, hy - 74, 104, '#fff3c4', null)
    c.fillStyle = '#7a2434'; c.beginPath(); c.moveTo(A - 40, H + 40); for (let i = 0; i <= 24; i++) { const x = A - 40 + (i / 24) * (W + 100), h = 16 + azar(floor(i / 1) + 2) * 38; c.lineTo(x, hy - h); c.lineTo(x + (W + 100) / 24, hy - h) } c.lineTo(A + W + 60, H + 40); c.fill()
    const F0 = c.createLinearGradient(0, hy, 0, H); F0.addColorStop(0, '#ffd9a0'); F0.addColorStop(1, '#c0554a'); c.fillStyle = F0; c.beginPath(); c.moveTo(A - 40, hy + 6); c.quadraticCurveTo(200, hy - 12, A + W + 60, hy + 6); c.lineTo(A + W + 60, H + 60); c.lineTo(A - 40, H + 60); c.fill()
    const luzca = tramo(u, 0.52, 0.12); lados.forEach((L, i) => { const s = i ? 1 : -1; grupo(L, (F, n) => { const x = 200 + s * (W * 0.24 + [0, 76, -58, 134][n]) - s * frena(min(1, u / 0.6)) * 20, y = hy + [36, 14, 4, 2][n], al = [214, 172, 156, 146][n]; c.save(); c.translate(x, y); c.transform(1, 0, s * 0.9, -0.34, 0, 0); oculta(c, 0.34, () => heroe(c, F, 0, 0, al, -s, 1)); c.restore(); heroe(c, F, x, y, al, -s, 1 - luzca) }) })
    const bx = A + ((u * 330) % (W + 60)); en(c, bx, H - 30 - abs(sin(u * 5)) * 26, 1, u * 9, () => { bola(c, 0, 0, 17, '#fff6e4', '#8a3a34', 2); c.beginPath(); c.arc(0, 0, 10, 0.4, 4.4); c.stroke() }); copos(c, k, W + 60, H); c.restore()
    const q = tramo(u, 0.3, 0.18); if (q > 0) { const zz = q < 1 ? mezcla(3.4, 1, q * q) : 1; oculta(c, min(1, q * 2), () => { destello(c, 200, H * 0.42, 96 * zz, 16, '#5c0f1c', 0.1); metal(c, 'VS', 200, H * 0.42 + 4, 112, { z: zz, alto: ['#fffdf0', '#ffe9b8', '#e8a24a', '#fff3d0'], canto: '#5c0f1c' }) }); pedazos(c, 200, H * 0.42, u - 0.46, 18, ['#fff', '#ffe49a', '#5c0f1c'], 300) }
  }
  // Bandas de cine con los nombres
  const b = 34 * frena(tramo(k, 0, 0.16)); c.fillStyle = '#0d0405'; c.fillRect(A, -40, W + 20, 40 + b); c.fillRect(A, H - b, W + 20, 60); lados.forEach((L, i) => oculta(c, tramo(k, corte + 0.2, 0.2), () => { letra(c, `${L.nombre}, ${L.dados.toLowerCase()}`, 200 + (i ? 1 : -1) * W * 0.25, H - 16, 22, EQ[L.eq].l, null, 0) }))
  c.restore(); fogonazo(c, tramo(k, corte + 0.48, 0.2), H, 0.8, '255,240,200')
}

export const CARTELES = { choque, velada, recreativa, sol }
export const ELEGIDO = 'choque'
export function duelo(c, k, V, lados, cual = ELEGIDO) { if (k < DUELO) CARTELES[cual](c, k, V, lados) }
