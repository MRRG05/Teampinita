import { COLOR, RENOS } from '../carreras'
import { azar } from '../carrerasPista'

// Carrera de renos vista de lado, con la cámara siguiendo a los de cabeza. Lienzo de 360 x 400. Todo se mueve según lo recorrido, así que
// dos móviles ven lo mismo a la vez.
export const W = 360, H = 400
const LARGO = 9800 // de la salida a la meta, en las unidades del dibujo
const SUELO = 178, CALLE = 35, ESCALA = [0.84, 0.88, 0.92, 0.97, 1.02, 1.07]
const calleY = (i) => SUELO + 27 + i * CALLE

const capa = (w, h, escala, f) => { const c = document.createElement('canvas'); c.width = w * escala; c.height = h * escala; const g = c.getContext('2d'); g.scale(escala, escala); f(g); return c }

function pinoAlto(g, x, y, h, luces, r) {
  g.fillStyle = '#4a2f22'; g.fillRect(x - h * 0.05, y - h * 0.12, h * 0.1, h * 0.12)
  for (let i = 0; i < 4; i++) {
    const b = y - h * 0.1 - i * h * 0.2, a = h * (0.34 - i * 0.065), p = b - h * 0.32
    g.fillStyle = ['#0e3a2f', '#124738', '#175543', '#1d644e'][i]; g.beginPath(); g.moveTo(x, p); g.quadraticCurveTo(x + a * 0.5, b - h * 0.06, x + a, b); g.quadraticCurveTo(x, b + h * 0.05, x - a, b); g.quadraticCurveTo(x - a * 0.5, b - h * 0.06, x, p); g.fill()
    g.fillStyle = 'rgba(236,245,255,.75)'; g.beginPath(); g.moveTo(x, p); g.quadraticCurveTo(x + a * 0.36, b - h * 0.1, x + a * 0.62, b - h * 0.05); g.quadraticCurveTo(x + a * 0.2, b - h * 0.11, x, b - h * 0.13); g.quadraticCurveTo(x - a * 0.3, b - h * 0.1, x - a * 0.55, b - h * 0.055); g.quadraticCurveTo(x - a * 0.3, b - h * 0.14, x, p); g.fill()
  }
  if (luces) for (let i = 0; i < 9; i++) { const k = i / 9, a = h * 0.3 * (1 - k * 0.85); g.fillStyle = ['#ff5a6e', '#ffd45a', '#7fd3ff', '#ff9ad5'][i % 4]; g.shadowColor = g.fillStyle; g.shadowBlur = 5; g.beginPath(); g.arc(x + (r() * 2 - 1) * a * 0.8, y - h * 0.14 - k * h * 0.72, 1.7, 0, 7); g.fill(); g.shadowBlur = 0 }
}

// Las tres decoraciones: cielo y colores de cada hipódromo
const CIELO = [['#0b1440', '#24357e', '#6b5aa8'], ['#1a0f3a', '#5a2a72', '#e07a5f'], ['#06182f', '#0f4a63', '#3f9d8f']]

// Un reno al galope mirando a la derecha, con los pies en y = 0. f: fase del galope; v: 0 parado, 1 a tope; suelto: sin jinete ni dorsal
export function reno(g, id, n, f, v = 1, lio = null, t = 0, suelto = false) {
  const R = RENOS[id], [c, o] = COLOR[n], pelo = R.pelo, osc = mezcla(pelo, '#20120a', 0.42), claro = mezcla(pelo, '#fff3e0', 0.5), sal = Math.max(0, Math.sin(f)) * 5 * v, inc = Math.sin(f + 0.6) * 0.09 * v
  g.lineCap = 'round'; g.lineJoin = 'round'
  // sombra
  g.fillStyle = 'rgba(20,30,70,.26)'; g.beginPath(); g.ellipse(2, 1, 31 - sal, 4.4, 0, 0, 7); g.fill()
  g.save(); g.translate(0, -sal); g.rotate(lio === 'trompo' ? Math.sin(t * 9) * 0.13 : 0)
  const pata = (x, y, fase, color, tras) => {
    const a = Math.sin(f + fase) * 0.95 * v, b = tras ? a * 0.6 - 0.5 * v - 0.15 : a * 0.6 + Math.max(0, Math.cos(f + fase)) * -1.15 * v
    const x1 = x + Math.sin(a) * 13, y1 = y + Math.cos(a) * 13, x2 = x1 + Math.sin(b) * 13, y2 = Math.min(sal, y1 + Math.cos(b) * 13)
    g.strokeStyle = '#2e1b10'; g.lineWidth = 7; g.beginPath(); g.moveTo(x, y); g.lineTo(x1, y1); g.lineTo(x2, y2); g.stroke()
    g.strokeStyle = color; g.lineWidth = 4.8; g.beginPath(); g.moveTo(x, y); g.lineTo(x1, y1); g.lineTo(x2, y2); g.stroke()
    g.strokeStyle = '#24150c'; g.lineWidth = 5; g.beginPath(); g.moveTo(x2, y2 - 1); g.lineTo(x2 + 2.4, y2 - 0.6); g.stroke()
  }
  pata(-13, -26, 2.5, osc, true); pata(14, -26, 0.5, osc)
  g.save(); g.translate(0, -31); g.rotate(-inc); g.strokeStyle = '#2e1b10'; g.lineWidth = 1.5
  // cola, cuerpo y pechera
  g.fillStyle = claro; g.beginPath(); g.ellipse(-25, -5, 6, 3.6, 0.7 + Math.sin(f) * 0.3, 0, 7); g.fill(); g.stroke()
  g.fillStyle = pelo; g.beginPath(); g.moveTo(-24, -4); g.quadraticCurveTo(-22, -13, -8, -12); g.quadraticCurveTo(6, -14, 18, -12); g.quadraticCurveTo(27, -6, 22, 4); g.quadraticCurveTo(12, 11, -4, 8); g.quadraticCurveTo(-22, 11, -24, -4); g.fill(); g.stroke()
  // cuello y cabeza
  const cab = Math.sin(f + 1.2) * 0.13 * v + (lio === 'pincha' ? 1.05 : 0)
  g.save(); g.translate(17, -7); g.rotate(cab)
  g.fillStyle = pelo; g.beginPath(); g.moveTo(-6, -4); g.quadraticCurveTo(4, -16, 10, -26); g.lineTo(19, -20); g.quadraticCurveTo(14, -4, 5, 9); g.closePath(); g.fill(); g.stroke()
  g.fillStyle = claro; g.beginPath(); g.moveTo(14, -14); g.quadraticCurveTo(13, -2, 5, 8); g.quadraticCurveTo(3, 2, 7, -5); g.closePath(); g.fill()
  // cuernos: el de detrás y el de delante
  for (const [dx, col] of [[4, mezcla('#c99a5b', '#20120a', 0.35)], [0, '#e0b373']]) for (const [w, s] of [[4.6, '#2e1b10'], [2.7, col]]) { g.lineWidth = w; g.strokeStyle = s; g.beginPath(); g.moveTo(9 + dx, -28); g.quadraticCurveTo(-3 + dx, -35, -2 + dx, -50); g.moveTo(1.5 + dx, -35); g.quadraticCurveTo(8 + dx, -41, 7 + dx, -48); g.moveTo(-1.5 + dx, -41); g.quadraticCurveTo(-9 + dx, -43, -11 + dx, -49); g.stroke() }
  g.strokeStyle = '#2e1b10'; g.lineWidth = 1.5
  g.fillStyle = osc; g.beginPath(); g.ellipse(6, -26, 6.5, 2.7, -2.7 + Math.sin(f) * 0.25, 0, 7); g.fill(); g.stroke()
  g.fillStyle = pelo; g.beginPath(); g.moveTo(7, -29); g.quadraticCurveTo(16, -35, 23, -26); g.quadraticCurveTo(33, -22, 33, -16); g.quadraticCurveTo(29, -10, 21, -14); g.quadraticCurveTo(9, -14, 7, -29); g.fill(); g.stroke()
  g.fillStyle = claro; g.beginPath(); g.ellipse(28, -16.5, 5.4, 4.2, 0.35, 0, 7); g.fill()
  if (R.nariz) { const l = g.createRadialGradient(33, -19, 0, 33, -19, 13); l.addColorStop(0, 'rgba(255,60,70,.75)'); l.addColorStop(1, 'rgba(255,60,70,0)'); g.fillStyle = l; g.fillRect(20, -32, 26, 26) }
  g.fillStyle = R.nariz || '#1c100a'; g.beginPath(); g.arc(33, -19, R.nariz ? 4.2 : 2.7, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.arc(32, -20.4, 0.9, 0, 7); g.fill()
  if (R.ojo) { g.lineWidth = 1.7; g.beginPath(); g.moveTo(16, -24); g.quadraticCurveTo(18.5, -22, 21, -24); g.stroke() } else { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(19, -24.5, 3.1, 3.7, 0, 0, 7); g.fill(); g.fillStyle = '#1c100a'; g.beginPath(); g.arc(20.1, -24.2, 1.9, 0, 7); g.fill() }
  if (R.gafas) { g.fillStyle = '#14151b'; g.beginPath(); g.roundRect(13, -28.5, 12.5, 6.8, 2.6); g.fill(); g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(16, -27, 2.4, 2.6) }
  if (R.bigote) { g.fillStyle = '#2b1a12'; g.beginPath(); g.ellipse(27, -13.4, 6, 2.2, 0.3, 0, 7); g.fill() }
  if (lio === 'pincha') { g.fillStyle = '#ff8a2e'; g.beginPath(); g.moveTo(34, -14); g.lineTo(46, -9); g.lineTo(35, -9.5); g.fill(); g.fillStyle = '#2f9a4f'; g.fillRect(33, -14, 3, 4) }
  g.restore()
  // bufanda al viento, del color del dorsal
  g.strokeStyle = o; g.lineWidth = 7; g.beginPath(); g.moveTo(14, -15); g.quadraticCurveTo(22, -8, 25, -4); g.stroke(); g.strokeStyle = c; g.lineWidth = 5; g.stroke()
  for (const [w, s] of [[5.5, o], [3.6, c]]) { g.lineWidth = w; g.strokeStyle = s; g.beginPath(); g.moveTo(14, -14); g.quadraticCurveTo(2, -20 - Math.sin(f * 1.3) * 3 * v, -8 * (0.4 + v * 0.6), -16 + Math.sin(f * 1.3 + 1) * 4); g.stroke() }
  if (!suelto) {
    // manta con el dorsal
    g.fillStyle = c; g.strokeStyle = o; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-15, -13); g.lineTo(5, -14); g.lineTo(6, 4); g.lineTo(-15, 4); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#ffe27a'; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(-13 + i * 4.4, 4.4, 1.3, 0, 7); g.fill() }
    g.fillStyle = '#fff'; g.beginPath(); g.arc(-4.6, -4.4, 6.4, 0, 7); g.fill(); g.fillStyle = '#2a1a12'; g.font = "400 11px 'Lilita', system-ui"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, -4.6, -3.8)
    // duende jinete
    g.save(); g.translate(-4, -15); g.rotate(0.35 * v + Math.sin(f + 2) * 0.12 * v); g.strokeStyle = '#2e1b10'; g.lineWidth = 1.4
    g.fillStyle = o; g.beginPath(); g.ellipse(3, 2, 4.4, 6.5, -0.5, 0, 7); g.fill(); g.stroke()
    g.fillStyle = c; g.beginPath(); g.roundRect(-5.5, -13, 11, 14, 4.5); g.fill(); g.stroke(); g.fillStyle = '#2a1a12'; g.fillRect(-5.5, -3.6, 11, 2.4)
    g.strokeStyle = '#2e1b10'; g.lineWidth = 5; g.beginPath(); g.moveTo(1, -9); g.lineTo(11, -5 + Math.sin(f) * 2 * v); g.stroke(); g.strokeStyle = c; g.lineWidth = 3.2; g.stroke()
    g.strokeStyle = '#2e1b10'; g.lineWidth = 1.4; g.fillStyle = '#f6cfac'; g.beginPath(); g.moveTo(-3, -19); g.lineTo(-10, -22); g.lineTo(-4, -15); g.fill(); g.stroke(); g.beginPath(); g.arc(1.5, -18.5, 6.2, 0, 7); g.fill(); g.stroke()
    g.fillStyle = '#1c100a'; g.beginPath(); g.arc(4.4, -19, 1.1, 0, 7); g.fill()
    g.fillStyle = c; g.beginPath(); g.moveTo(-5.4, -21); g.quadraticCurveTo(-4, -31, -17, -32 + Math.sin(f) * 3 * v); g.quadraticCurveTo(4, -36, 8, -21.5); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(-6.4, -23, 15, 4, 2); g.fill(); g.beginPath(); g.arc(-17, -32 + Math.sin(f) * 3 * v, 2.6, 0, 7); g.fill()
    g.restore()
  }
  g.restore()
  pata(-16, -26, 3.1, pelo, true); pata(17, -26, 0, pelo)
  g.restore()
}
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
const mezcla = (a, b, k) => { const x = hex(a), y = hex(b); return `rgb(${x.map((q, i) => Math.round(q + (y[i] - q) * k)).join()})` }

export function hipodromo({ v, escala, corren, publico }) {
  const r = azar(v * 31 + 9), cielo = CIELO[v]
  const fondo = capa(W, SUELO + 6, escala, (g) => {
    const l = g.createLinearGradient(0, 0, 0, SUELO); cielo.forEach((c, i) => l.addColorStop(i / 2, c)); g.fillStyle = l; g.fillRect(0, 0, W, SUELO + 6)
    for (let i = 0; i < 80; i++) { g.fillStyle = `rgba(255,255,255,${0.25 + r() * 0.7})`; g.beginPath(); g.arc(r() * W, r() ** 1.5 * 110, 0.4 + r() * 0.9, 0, 7); g.fill() }
    if (v !== 1) for (let k = 0; k < 3; k++) { const a = g.createLinearGradient(0, 14, 0, 100); a.addColorStop(0, 'rgba(80,255,190,0)'); a.addColorStop(0.6, k % 2 ? 'rgba(120,200,255,.16)' : 'rgba(90,255,190,.22)'); a.addColorStop(1, 'rgba(90,255,190,0)'); g.fillStyle = a; g.beginPath(); g.moveTo(-10, 30 + k * 13); g.bezierCurveTo(90, -10 + k * 22, 190, 80 + k * 4, 380, 14 + k * 16); g.lineTo(380, 76 + k * 12); g.bezierCurveTo(190, 130, 90, 50, -10, 92 + k * 8); g.fill() }
    const lx = 292, ly = 36, b = g.createRadialGradient(lx, ly, 4, lx, ly, 52); b.addColorStop(0, 'rgba(255,246,210,.75)'); b.addColorStop(1, 'rgba(255,246,210,0)'); g.fillStyle = b; g.fillRect(230, 0, 130, 100); g.fillStyle = '#fff6d5'; g.beginPath(); g.arc(lx, ly, 15, 0, 7); g.fill(); g.fillStyle = 'rgba(214,190,140,.5)'; for (const [x, y, q] of [[-5, -4, 3], [4, 3, 4], [-3, 7, 2]]) { g.beginPath(); g.arc(lx + x, ly + y, q, 0, 7); g.fill() }
  })
  const monte = capa(720, 100, escala, (g) => { for (const [base, alto, c, s] of [[100, 74, '#2f3f7a', '#c9d8f5'], [100, 48, '#46589a', '#e6eeff']]) for (let i = -1; i < 7; i++) { const x = i * 120 + (alto > 60 ? 20 : 78), h = alto * (0.75 + 0.25 * Math.sin(i * 2.2)), k = (dx) => { g.beginPath(); g.moveTo(x + dx - 92, base); g.lineTo(x + dx, base - h); g.lineTo(x + dx + 92, base); g.fill(); g.fillStyle = s; g.beginPath(); g.moveTo(x + dx, base - h); g.lineTo(x + dx + 27, base - h * 0.7); g.lineTo(x + dx + 12, base - h * 0.76); g.lineTo(x + dx + 2, base - h * 0.63); g.lineTo(x + dx - 11, base - h * 0.76); g.lineTo(x + dx - 27, base - h * 0.7); g.fill(); g.fillStyle = c }; g.fillStyle = c; k(0) } })
  const pueblo = capa(640, 84, escala, (g) => { g.fillStyle = '#b9cdf0'; g.beginPath(); g.moveTo(0, 84); for (let x = 0; x <= 640; x += 40) g.lineTo(x, 66 + Math.sin((x / 640) * Math.PI * 6) * 5); g.lineTo(640, 84); g.fill()
    for (let i = 0; i < 13; i++) { const x = 18 + i * 49, w = 27 + r() * 8, h = 18 + r() * 10; if (i % 4 === 3) { pinoAlto(g, x + 14, 80, 56, true, r); continue } g.fillStyle = ['#7a3040', '#3f4f86', '#8a5a34'][i % 3]; g.fillRect(x, 78 - h, w, h); g.fillStyle = '#f2f7ff'; g.beginPath(); g.moveTo(x - 4, 79 - h); g.lineTo(x + w / 2, 62 - h); g.lineTo(x + w + 4, 79 - h); g.fill(); g.fillStyle = '#ffd97a'; g.shadowColor = '#ffc33a'; g.shadowBlur = 7; g.fillRect(x + 5, 84 - h, 6, 7); g.fillRect(x + w - 11, 84 - h, 6, 7); g.shadowBlur = 0 } })
  const pinar = capa(700, 96, escala, (g) => { for (let i = 0; i < 17; i++) pinoAlto(g, 22 + i * 41 + r() * 14, 94, 52 + r() * 36, r() < 0.5, r) })
  // la valla con el público: las caras del grupo, repetidas
  const grada = capa(840, 62, escala, (g) => { for (let i = 0; i < 28; i++) { g.fillStyle = ['#d9213b', '#2f7fe0', '#22a862', '#f1b434', '#9a4fe0'][Math.floor(r() * 5)]; g.beginPath(); g.ellipse(15 + i * 30, 52, 11.5, 16, 0, 0, 7); g.fill() } })
  const caraX = Array.from({ length: 28 }, (_, i) => ({ x: 15 + i * 30, im: publico.length ? publico[(i * 5) % publico.length] : null, f: r() * 6 }))
  const valla = capa(60, 26, escala, (g) => { g.fillStyle = '#d7dfef'; g.fillRect(27, 0, 6, 26); g.fillStyle = '#fff'; g.fillRect(0, 3, 60, 8); g.fillStyle = '#e8243c'; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(i * 20, 3); g.lineTo(i * 20 + 9, 3); g.lineTo(i * 20 + 13, 11); g.lineTo(i * 20 + 4, 11); g.fill() } g.fillStyle = '#b9c6de'; g.fillRect(0, 17, 60, 4) })
  const pista = capa(W, H - SUELO, escala, (g) => { const l = g.createLinearGradient(0, 0, 0, H - SUELO); l.addColorStop(0, '#c8d9f4'); l.addColorStop(0.35, '#e4eefd'); l.addColorStop(1, '#f7fbff'); g.fillStyle = l; g.fillRect(0, 0, W, H - SUELO) })
  const huellas = Array.from({ length: 150 }, () => [r() * 900, r() * (H - SUELO), 3 + r() * 12]), copos = Array.from({ length: 50 }, () => [r() * W, r() * H, 0.6 + r() * 1.6, r() * 6]), polvo = []
  let cam = null, antes = null
  const tira = (g, img, w, h, x, y) => { let a = -(((x % w) + w) % w); for (; a < W; a += w) g.drawImage(img, a, y, w, h) }
  const arco = (g, x, txt, cuadros) => {
    if (x < -90 || x > W + 90) return
    if (cuadros) { const n = 16, h = (H - SUELO - 6) / n; for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { g.fillStyle = (i + j) % 2 ? '#15161c' : '#fff'; g.fillRect(x - 8 + j * 6, SUELO + 6 + i * h, 6.2, h + 0.3) } } else { g.strokeStyle = '#e8243c'; g.lineWidth = 4; g.beginPath(); g.moveTo(x, SUELO + 6); g.lineTo(x, H); g.stroke() }
  }
  const pancarta = (g, x, txt, delante) => {
    if (x < -120 || x > W + 120) return
    const pal = (px, y) => { g.fillStyle = '#7a1020'; g.fillRect(px - 4, 84, 8, y - 84); g.fillStyle = '#fff'; for (let k = 90; k < y - 6; k += 18) { g.beginPath(); g.moveTo(px - 4, k); g.lineTo(px + 4, k - 7); g.lineTo(px + 4, k + 1); g.lineTo(px - 4, k + 8); g.fill() } }
    if (!delante) return pal(x + 14, SUELO + 8)
    pal(x + 14, H); g.save(); g.translate(x + 14, 84); g.fillStyle = '#c4162c'; g.strokeStyle = '#ffd45a'; g.lineWidth = 3; g.beginPath(); g.roundRect(-56, -17, 112, 34, 9); g.fill(); g.stroke(); g.fillStyle = '#ffe9a8'; g.font = "400 23px 'Lilita', system-ui"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 0, 1); g.restore()
  }
  return function pinta(g, t, c, reloj, quieto) {
    const dt = antes == null ? 0.016 : Math.min(0.05, Math.max(0, reloj - antes)); antes = reloj
    const X = Object.fromEntries(corren.map(({ n }) => [n, c ? c.pos(n, t) * LARGO : 0])), xs = Object.values(X).sort((a, b) => b - a)
    const quiere = Math.min(LARGO - 232, t <= 0 || !c ? -62 : xs[0] - 262 + Math.min(110, Math.max(0, 9 - t) * 16))
    cam = cam == null || quieto || Math.abs(cam - quiere) > 900 ? quiere : cam + (quiere - cam) * Math.min(1, dt * (t < 1 ? 2 : 6))
    if (c && t > 1) cam = Math.min(cam, LARGO - 232)
    const q = cam
    g.drawImage(fondo, 0, 0, W, SUELO + 6); tira(g, monte, 720, 100, q * 0.03, SUELO - 100); tira(g, pueblo, 640, 84, q * 0.1, SUELO - 82); tira(g, pinar, 700, 96, q * 0.26, SUELO - 92)
    // público
    const gx = q * 0.62, salta = c && (t < 3 || t > c.gana - 6) && t > 0 ? 1 : 0.25
    let a = -(((gx % 840) + 840) % 840)
    for (; a < W; a += 840) { g.drawImage(grada, a, SUELO - 50, 840, 62); for (const p of caraX) { const x = a + p.x; if (x < -20 || x > W + 20) continue; const y = SUELO - 45 - (quieto ? 0 : Math.abs(Math.sin(reloj * 6 + p.f)) * 7 * salta); if (p.im?.complete && p.im.naturalWidth) g.drawImage(p.im, x - 18, y - 19, 36, 36) } }
    tira(g, valla, 60, 26, q, SUELO - 16)
    g.drawImage(pista, 0, SUELO, W, H - SUELO)
    g.fillStyle = 'rgba(120,150,205,.2)'; for (const [x, y, w] of huellas) { const k = 0.82 + (y / (H - SUELO)) * 0.36, px = ((((x - q * k) % 900) + 900) % 900) - 30; if (px < W) g.fillRect(px, SUELO + y, w, 1.6) }
    g.strokeStyle = 'rgba(110,140,200,.33)'; g.lineWidth = 1.4; g.setLineDash([16, 12]); for (let i = 1; i < 6; i++) { g.lineDashOffset = q * (0.84 + i * 0.045); g.beginPath(); g.moveTo(0, calleY(i) - CALLE + 5); g.lineTo(W, calleY(i) - CALLE + 5); g.stroke() } g.setLineDash([])
    for (let m = 200; m < 1000; m += 200) { const x = (m / 1000) * LARGO - q; if (x > -40 && x < W + 40) { g.fillStyle = '#2f7fe0'; g.fillRect(x - 1.5, SUELO - 40, 3, 44); g.beginPath(); g.roundRect(x - 19, SUELO - 58, 38, 19, 5); g.fill(); g.fillStyle = '#fff'; g.font = "400 13px 'Lilita', system-ui"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(`${1000 - m} m`, x, SUELO - 48) } }
    const sx = 44 - q, mx = LARGO + 34 - q // el hocico, no el lomo, es lo que cruza
    arco(g, sx, '', false); arco(g, mx, '', true); pancarta(g, sx, 'SALIDA', false); pancarta(g, mx, 'META', false)
    // nieve que levantan
    for (let i = polvo.length - 1; i >= 0; i--) { const p = polvo[i]; p.vida -= dt * 1.9; if (p.vida <= 0) { polvo.splice(i, 1); continue } p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 130 * dt }
    corren.forEach(({ n, quien }, i) => {
      const x = X[n] - q, y = calleY(i) + 3, l = c?.lios[n], en = l && t > l.t && t < l.t + l.dura, vel = !c || t <= 0 ? 0 : Math.min(1, t / 1.2) * (en ? 0.45 : 1), k = ESCALA[i]
      if (x > -70 && x < W + 70) {
        g.save(); g.translate(x, y); g.scale(k, k); reno(g, quien, n, vel ? X[n] / 17.5 + i * 1.7 : reloj * 1.6 + i, vel || 0.07, en ? l.que : null, reloj); g.restore()
        if (!quieto && vel > 0.3 && Math.random() < 0.5) polvo.push({ x: X[n] - 26, y: y - 3, vx: -40 - Math.random() * 60, vy: -30 - Math.random() * 50, q: 1 + Math.random() * 2.4, vida: 1 })
        if (en) { g.font = '18px system-ui'; g.textAlign = 'center'; g.fillText(l.que === 'pincha' ? '🥕' : '💫', x + 4, y - 74) }
      } else if (x <= -70 && c && t < c.llega[n]) { g.fillStyle = COLOR[n][0]; g.beginPath(); g.roundRect(3, y - 27, 25, 17, 5); g.fill(); g.fillStyle = COLOR[n][2]; g.font = "400 12px 'Lilita', system-ui"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(`◂ ${n}`, 15, y - 18) }
    })
    g.fillStyle = '#fff'; for (const p of polvo) { g.globalAlpha = Math.min(1, p.vida * 1.3); g.beginPath(); g.arc(p.x - q, p.y, p.q, 0, 7); g.fill() } g.globalAlpha = 1
    pancarta(g, sx, 'SALIDA', true); pancarta(g, mx, 'META', true)
    if (!quieto) { g.fillStyle = 'rgba(255,255,255,.85)'; const viento = c && t > 0 ? 150 : 14; for (const f of copos) { f[1] += dt * 34 * f[2]; f[0] -= dt * viento * f[2] * 0.6; if (f[1] > H) f[1] = -3; if (f[0] < -4) f[0] = W + 3; g.beginPath(); g.arc(f[0], f[1], f[2], 0, 7); g.fill() } }
  }
}
