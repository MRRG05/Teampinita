// Dibujos del laboratorio de Mabel (canvas): Piñita enferma, balanza, mortero, tarros, matraces, mechero y termómetro.
import { mix } from './miguelArt'

export const INK = '#3a2416'
const TAU = Math.PI * 2
export const LILITA = "'Lilita', system-ui, sans-serif"
export const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h) }
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
export function text(g, t, x, y, size, color, { font = 'system-ui, sans-serif', weight = 900, align = 'center', stroke, sw = 4, max } = {}) {
  g.font = `${weight} ${size}px ${font}`; g.textAlign = align; g.textBaseline = 'middle'
  if (max) { const w = g.measureText(t).width; if (w > max) { size *= max / w; g.font = `${weight} ${size}px ${font}` } }
  if (stroke) { g.lineJoin = 'round'; g.lineWidth = sw; g.strokeStyle = stroke; g.strokeText(t, x, y) }
  g.fillStyle = color; g.fillText(t, x, y)
}

// Piñita, la mascota (piña amarilla con gorro de Papá Noel). sick 0..1: de amarilla a verde-morado; mood: sick | idle | happy | drink
export function drawPina(g, x, y, s, { sick = 0, mood = 'idle', now = 0, open = null } = {}) {
  g.save(); g.translate(x, y); g.scale(s, s)
  const droop = sick * 0.55
  const leaf = mix('#2fae6b', '#7d7a4a', sick), leaf2 = mix('#5fd38a', '#9a9560', sick)
  for (const [a, l, c] of [[-0.95, 24, leaf], [0.95, 24, leaf], [-0.5, 31, leaf2], [0.5, 31, leaf2], [0, 35, leaf]]) {
    g.save(); g.translate(0, -30); g.rotate(a * (1 + droop) + (a < 0 ? -1 : 1) * droop * 0.5 + Math.sin(now / 500 + a) * 0.04)
    g.beginPath(); g.moveTo(-6, 0); g.quadraticCurveTo(-8, -l * 0.6, 0, -l); g.quadraticCurveTo(8, -l * 0.6, 6, 0); g.fillStyle = c; g.fill(); g.lineWidth = 1.6; g.strokeStyle = 'rgba(20,60,30,.5)'; g.stroke(); g.restore()
  }
  const b = g.createRadialGradient(-10, -10, 4, 0, 0, 40)
  b.addColorStop(0, mix('#fff2a0', '#e2efb0', sick)); b.addColorStop(0.55, mix('#ffd23f', '#a9c46a', sick)); b.addColorStop(1, mix('#f0a500', '#7a6a9a', sick))
  g.fillStyle = b; g.beginPath(); g.ellipse(0, 4, 30, 36, 0, 0, TAU); g.fill()
  g.save(); g.clip(); g.strokeStyle = mix('#c87800', '#5a5a5a', sick); g.globalAlpha = 0.4; g.lineWidth = 1.8; g.beginPath()
  for (let k = -4; k <= 4; k++) { g.moveTo(k * 13 - 20, -36); g.lineTo(k * 13 + 20, 44); g.moveTo(k * 13 + 20, -36); g.lineTo(k * 13 - 20, 44) } g.stroke(); g.restore()
  g.lineWidth = 2; g.strokeStyle = 'rgba(90,50,0,.55)'; g.beginPath(); g.ellipse(0, 4, 30, 36, 0, 0, TAU); g.stroke()
  // gorro
  g.fillStyle = '#e0303f'; g.beginPath(); g.moveTo(-24, -22); g.quadraticCurveTo(-8, -52, 20, -48); g.quadraticCurveTo(38, -44, 40, -26 + sick * 10); g.quadraticCurveTo(30, -36, 23, -20); g.closePath(); g.fill()
  g.fillStyle = '#fff'; rr(g, -29, -27, 57, 12, 6); g.fill(); g.beginPath(); g.arc(40, -22 + sick * 10, 7, 0, TAU); g.fill()
  // cara
  const E = (d) => { g.beginPath(); d(); g.stroke() }
  g.strokeStyle = INK; g.fillStyle = INK; g.lineWidth = 3; g.lineCap = 'round'; g.lineJoin = 'round'
  if (mood === 'happy') for (const e of [-11, 11]) E(() => { g.moveTo(e - 5, 3); g.quadraticCurveTo(e, -5, e + 5, 3) })
  else if (mood === 'drink') for (const e of [-11, 11]) E(() => { g.moveTo(e - 5, 0); g.quadraticCurveTo(e, 5, e + 5, 0) })
  else if (mood === 'sick') for (const e of [-11, 11]) E(() => { for (let a = 0; a < 11; a += 0.6) { const r = a * 0.62; g.lineTo(e + Math.cos(a + now / 260) * r, 1 + Math.sin(a + now / 260) * r) } })
  else for (const e of [-11, 11]) { g.beginPath(); g.ellipse(e, 1, 4.2, 5.4, 0, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(e + 1.5, -1, 1.7, 0, TAU); g.fill(); g.fillStyle = INK }
  g.fillStyle = mix('#ff8f9f', '#7fb46a', sick); g.globalAlpha = 0.7; g.beginPath(); g.ellipse(-20, 11, 5, 3, 0, 0, TAU); g.ellipse(20, 11, 5, 3, 0, 0, TAU); g.fill(); g.globalAlpha = 1
  if (mood === 'happy') { g.fillStyle = '#c8455a'; g.beginPath(); g.moveTo(-9, 11); g.quadraticCurveTo(0, 29, 9, 11); g.closePath(); g.fill(); g.lineWidth = 2; g.stroke() }
  else if (mood === 'drink') { g.beginPath(); g.ellipse(0, 15, 5.5, 5, 0, 0, TAU); g.fillStyle = '#7a1f2a'; g.fill() }
  else if (open != null) { // hay que darle la cucharada: la boca se abre y se cierra
    g.beginPath(); g.ellipse(0, 16, 6 + open * 4, 1.4 + open * 9, 0, 0, TAU); g.fillStyle = '#7a1f2a'; g.fill(); g.lineWidth = 2; g.stroke()
    if (open > 0.5) { g.fillStyle = '#ff7a8a'; g.beginPath(); g.ellipse(0, 20, 5, 3.4 * open, 0, 0, TAU); g.fill() }
  } else if (mood === 'sick') {
    g.lineWidth = 2.6; E(() => { g.moveTo(-8, 17); g.quadraticCurveTo(-4, 12, 0, 17); g.quadraticCurveTo(4, 21, 8, 16) })
    g.save(); g.translate(5, 17); g.rotate(-0.5); g.fillStyle = '#fff'; g.strokeStyle = '#8a94a2'; g.lineWidth = 1.2; rr(g, 0, -2.5, 27, 5, 2.5); g.fill(); g.stroke(); g.fillStyle = '#ff4a5a'; rr(g, 5, -1, 19, 2, 1); g.fill(); g.restore()
  } else E(() => g.arc(0, 11, 6, 0.3, Math.PI - 0.3))
  g.restore()
}

// Piñita en su camita, para la franja de arriba. life 0..1
export function drawBed(g, x, y, s, life, now) {
  g.save(); g.translate(x, y); g.scale(s, s)
  g.fillStyle = '#7a4a22'; rr(g, -47, -36, 9, 78, 4); g.fill(); rr(g, 38, -10, 9, 52, 4); g.fill()
  g.fillStyle = '#fff'; rr(g, -36, -32, 72, 40, 14); g.fill()
  const sick = clamp(1 - life * 0.55, 0.45, 1), sh = life < 0.25 ? Math.sin(now / 35) * 1.4 : 0
  drawPina(g, sh, -5, 0.66, { sick, mood: 'sick', now })
  g.fillStyle = '#c8283b'; g.beginPath(); g.moveTo(-42, 36); g.lineTo(-42, 15); g.quadraticCurveTo(0, 5 + Math.sin(now / 600) * 2, 42, 15); g.lineTo(42, 36); g.closePath(); g.fill()
  g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-42, 20); g.lineTo(-42, 13); g.quadraticCurveTo(0, 3 + Math.sin(now / 600) * 2, 42, 13); g.lineTo(42, 20); g.quadraticCurveTo(0, 10, -42, 20); g.fill()
  g.fillStyle = '#ffe066'; for (const [a, b] of [[-26, 27], [0, 23], [26, 27]]) { g.beginPath(); g.arc(a, b, 2.6, 0, TAU); g.fill() }
  g.restore()
  // burbujas de veneno
  for (let k = 0; k < 3; k++) { const t = (now / 1700 + k / 3) % 1; g.globalAlpha = (1 - t) * 0.75; g.fillStyle = k % 2 ? '#a06be0' : '#8fcf5a'; g.beginPath(); g.arc(x + (k - 1) * 14 * s + Math.sin(now / 300 + k) * 4, y - 26 * s - t * 24 * s, (2 + k) * s, 0, TAU); g.fill() }
  g.globalAlpha = 1
}

export function drawBench(g, W, y, H) {
  g.fillStyle = '#c98a4a'; g.fillRect(0, y, W, 9); g.fillStyle = '#4d2f16'; g.fillRect(0, y + 9, W, 3)
  g.fillStyle = '#7a4a22'; g.fillRect(0, y + 12, W, H - y)
  g.fillStyle = '#8f5a2c'; g.strokeStyle = '#4d2f16'; g.lineWidth = 1.5
  const n = Math.ceil(W / 92), w = W / n
  for (let i = 0; i < n; i++) { rr(g, i * w + 6, y + 20, w - 12, Math.max(20, H - y - 28), 5); g.fill(); g.stroke() }
}

// ---------- balanza ----------
export function drawScale(g, x, y, w, { grams, goal, pile, color, now, ok }) {
  const h = w * 0.36
  // platillo y polvo
  const py = y - h - 14
  if (pile > 0.004) {
    const pw = w * (0.16 + 0.16 * Math.sqrt(Math.min(1.4, pile))), ph = w * 0.2 * Math.sqrt(Math.min(1.5, pile))
    const gr = g.createLinearGradient(0, py - ph, 0, py); gr.addColorStop(0, mix(color, '#ffffff', 0.35)); gr.addColorStop(1, mix(color, '#000000', 0.12))
    g.fillStyle = gr; g.beginPath(); g.moveTo(x - pw, py); g.quadraticCurveTo(x - pw * 0.35, py - ph * 0.75, x, py - ph); g.quadraticCurveTo(x + pw * 0.35, py - ph * 0.75, x + pw, py); g.fill()
    g.fillStyle = 'rgba(255,255,255,.55)'; for (let k = 0; k < 7; k++) { const a = (k * 0.37) % 1; g.fillRect(x - pw * 0.6 + a * pw * 1.2, py - ph * 0.35 * (1 - Math.abs(a - 0.5) * 2) - 2, 2, 2) }
  }
  g.fillStyle = '#d7dee6'; g.strokeStyle = '#6b7683'; g.lineWidth = 2
  g.beginPath(); g.ellipse(x, py + 2, w * 0.42, 8, 0, 0, TAU); g.fill(); g.stroke()
  g.fillStyle = '#9aa5b1'; g.fillRect(x - 9, py + 9, 18, 8)
  // cuerpo
  const b = g.createLinearGradient(0, y - h, 0, y); b.addColorStop(0, '#fbfdff'); b.addColorStop(1, '#c4ced9')
  g.fillStyle = b; g.beginPath(); g.moveTo(x - w * 0.42, y - h); g.lineTo(x + w * 0.42, y - h); g.quadraticCurveTo(x + w * 0.5, y - h, x + w * 0.5, y - 8); g.quadraticCurveTo(x + w * 0.5, y, x + w * 0.46, y); g.lineTo(x - w * 0.46, y); g.quadraticCurveTo(x - w * 0.5, y, x - w * 0.5, y - 8); g.quadraticCurveTo(x - w * 0.5, y - h, x - w * 0.42, y - h); g.fill(); g.stroke()
  g.fillStyle = '#1d9a5b'; rr(g, x - w * 0.43, y - h + 12, 18, 18, 4); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 3.4; g.beginPath(); g.moveTo(x - w * 0.43 + 9, y - h + 16); g.lineTo(x - w * 0.43 + 9, y - h + 26); g.moveTo(x - w * 0.43 + 4, y - h + 21); g.lineTo(x - w * 0.43 + 14, y - h + 21); g.stroke()
  // pantalla
  const lx = x - w * 0.33, lw = w * 0.76, lh = h * 0.5
  g.fillStyle = '#12261a'; rr(g, lx, y - h + 9, lw, lh, 7); g.fill()
  const over = grams > goal * 1.03
  text(g, `${grams.toFixed(2).replace('.', ',')} g`, lx + lw - 8, y - h + 11 + lh / 2, lh * 0.72, ok ? '#7dffb0' : over ? '#ff7a6b' : '#c9ffd9', { font: 'ui-monospace, Menlo, Consolas, monospace', align: 'right', max: lw * 0.66 })
  text(g, 'PIDE', lx + 10, y - h + 9 + lh * 0.28, lh * 0.24, '#8fcfa5', { align: 'left' })
  text(g, goal.toFixed(2).replace('.', ','), lx + 10, y - h + 9 + lh * 0.68, lh * 0.36, '#ffe066', { align: 'left', max: lw * 0.24, font: 'ui-monospace, Menlo, Consolas, monospace' })
  // barra hasta el objetivo
  const bx = x - w * 0.42, bw = w * 0.84, by = y - h * 0.28, f = clamp(grams / (goal * 1.25), 0, 1)
  g.fillStyle = '#93a0ad'; rr(g, bx, by, bw, 9, 4.5); g.fill()
  g.fillStyle = over ? '#e0483a' : ok ? '#23b566' : '#f4a524'; if (f > 0.01) { rr(g, bx, by, bw * f, 9, 4.5); g.fill() }
  g.fillStyle = '#12261a'; g.fillRect(bx + bw / 1.25 - 1.5, by - 5, 3, 19)
}

// Tarro de botica. tilt: radianes; label en una o dos líneas
export function drawJar(g, x, y, w, h, { color, label, sub, tilt = 0, powder, sel, dim, done, shadow = true }) {
  g.save(); g.translate(x, y); if (tilt) g.rotate(tilt)
  if (dim) g.globalAlpha = 0.35
  if (shadow && !tilt) { g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(0, h / 2, w * 0.48, 5, 0, 0, TAU); g.fill() }
  g.fillStyle = 'rgba(235,248,255,.94)'; g.strokeStyle = sel ? '#ffe066' : INK; g.lineWidth = sel ? 4 : 2
  rr(g, -w / 2, -h / 2 + h * 0.16, w, h * 0.84, w * 0.13); g.fill(); g.stroke()
  const gr = g.createLinearGradient(-w / 2, 0, w / 2, 0); gr.addColorStop(0, mix(color, '#ffffff', 0.25)); gr.addColorStop(0.5, color); gr.addColorStop(1, mix(color, '#000000', 0.2))
  g.fillStyle = gr; rr(g, -w / 2 + 4, -h / 2 + h * 0.3, w - 8, h * 0.7 - 4, w * 0.1); g.fill()
  g.fillStyle = 'rgba(255,255,255,.55)'; rr(g, -w / 2 + 6, -h / 2 + h * 0.24, 4, h * 0.6, 2); g.fill()
  g.fillStyle = powder ? '#d9b27a' : '#b98443'; g.strokeStyle = INK; g.lineWidth = 1.8
  if (!tilt) { rr(g, -w * 0.36, -h / 2, w * 0.72, h * 0.18, 4); g.fill(); g.stroke() } else { rr(g, -w * 0.3, -h / 2 + 2, w * 0.6, h * 0.16, 3); g.fillStyle = 'rgba(235,248,255,.9)'; g.fill(); g.stroke() }
  if (label) {
    const lh = h * 0.42, ly = h * 0.06; g.fillStyle = '#fffbe9'; g.strokeStyle = '#1d9a5b'; g.lineWidth = 1.6; rr(g, -w / 2 + 3, ly, w - 6, lh, 4); g.fill(); g.stroke()
    if (sub) text(g, sub, 0, ly + lh * 0.27, Math.min(11, lh * 0.32), '#6b5234', { weight: 700, max: w - 12 })
    text(g, label, 0, ly + lh * (sub ? 0.67 : 0.52), Math.min(15, lh * 0.46), '#2a1708', { max: w - 12 })
  }
  if (done) { g.globalAlpha = 1; g.fillStyle = '#23b566'; g.beginPath(); g.arc(w / 2 - 6, -h / 2 + 8, 10, 0, TAU); g.fill(); text(g, '✓', w / 2 - 6, -h / 2 + 9, 13, '#fff') }
  g.restore()
}

// ---------- mortero ----------
export function drawMortar(g, x, y, r, { grind, ang, rad, c1, c2, now }) {
  const ry = r * 0.36
  g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(x, y + r * 1.12, r * 0.75, r * 0.12, 0, 0, TAU); g.fill()
  const b = g.createLinearGradient(x - r, 0, x + r, 0); b.addColorStop(0, '#fffdf5'); b.addColorStop(0.6, '#e9e1cd'); b.addColorStop(1, '#b8ab8c')
  g.fillStyle = b; g.strokeStyle = '#6b5a3a'; g.lineWidth = 3
  g.beginPath(); g.moveTo(x - r, y); g.bezierCurveTo(x - r * 0.95, y + r * 0.75, x - r * 0.5, y + r * 0.95, x - r * 0.42, y + r * 0.98); g.lineTo(x - r * 0.55, y + r * 1.13); g.lineTo(x + r * 0.55, y + r * 1.13); g.lineTo(x + r * 0.42, y + r * 0.98); g.bezierCurveTo(x + r * 0.5, y + r * 0.95, x + r * 0.95, y + r * 0.75, x + r, y); g.fill(); g.stroke()
  // cruz de farmacia
  g.fillStyle = '#1d9a5b'; const cs = r * 0.1; g.fillRect(x - cs, y + r * 0.46, cs * 2, cs * 5); g.fillRect(x - cs * 2.5, y + r * 0.46 + cs * 1.5, cs * 5, cs * 2)
  g.fillStyle = '#fffaf0'; g.beginPath(); g.ellipse(x, y, r, ry, 0, 0, TAU); g.fill(); g.stroke()
  g.fillStyle = '#cdbf9f'; g.beginPath(); g.ellipse(x, y + 3, r * 0.87, ry * 0.84, 0, 0, TAU); g.fill()
  g.save(); g.clip()
  // polvo: de grumos a polvo fino
  const mixc = mix(c1, c2, 0.5)
  g.fillStyle = mix(c1, mixc, grind); g.beginPath(); g.ellipse(x, y + ry * 0.35, r * 0.68, ry * 0.62, 0, 0, TAU); g.fill()
  g.globalAlpha = 1 - grind * 0.9; g.fillStyle = c2; g.beginPath(); g.ellipse(x + r * 0.2, y + ry * 0.3, r * 0.4, ry * 0.42, 0, 0, TAU); g.fill(); g.globalAlpha = 1
  for (let k = 0; k < 26; k++) {
    const a = k * 2.4 + grind * 3, d = ((k * 0.618) % 1) * r * 0.6, s = (1 - grind) * (4 + (k % 4) * 1.6) + 1.2
    g.fillStyle = k % 2 ? mix(c1, '#000000', 0.18) : mix(c2, '#ffffff', 0.3); g.fillRect(x + Math.cos(a) * d - s / 2, y + ry * 0.35 + Math.sin(a) * d * 0.38 - s / 2, s, s)
  }
  g.restore()
  // mano del mortero
  const tx = x + Math.cos(ang) * r * 0.5 * rad, ty = y + ry * 0.3 + Math.sin(ang) * ry * 0.5 * rad, ex = tx + (x + r * 0.55 - tx) * 0.9 + r * 0.25, ey = ty - r * 1.05
  g.lineCap = 'round'; g.strokeStyle = '#6b5a3a'; g.lineWidth = r * 0.25; g.beginPath(); g.moveTo(tx, ty); g.lineTo(ex, ey); g.stroke()
  g.strokeStyle = '#f7efdc'; g.lineWidth = r * 0.2; g.stroke()
  g.fillStyle = '#f7efdc'; g.strokeStyle = '#6b5a3a'; g.lineWidth = 2.5; g.beginPath(); g.ellipse(tx, ty, r * 0.19, r * 0.15, 0, 0, TAU); g.fill(); g.stroke()
  g.beginPath(); g.arc(ex, ey, r * 0.14, 0, TAU); g.fill(); g.stroke()
}

// ---------- matraz ----------
// Erlenmeyer de alto h y base 2·bw. half(t): semianchura a la altura t (0 abajo, 1 arriba)
const HALF = (t) => (t < 0.06 ? 0.9 + t / 0.06 * 0.1 : t < 0.68 ? 1 - ((t - 0.06) / 0.62) * 0.72 : 0.28)
const VOL = (() => { const v = [0]; for (let i = 1; i <= 200; i++) v[i] = v[i - 1] + HALF((i - 0.5) / 200) ** 2; const T = v[136]; return v.map((q) => q / T) })() // 1 = hasta el cuello
export const levelOf = (v) => { if (v <= 0) return 0; let i = 0; while (i < 199 && VOL[i + 1] < v) i++; return Math.min(1, (i + (v - VOL[i]) / (VOL[i + 1] - VOL[i])) / 200) }
export function flaskPath(g, x, y, h, bw, inset = 0) {
  const P = (t, s) => [x + s * (HALF(t) * bw - inset), y - t * h]
  g.beginPath(); g.moveTo(...P(0, -1)); g.lineTo(...P(0.06, -1)); g.lineTo(...P(0.68, -1)); g.lineTo(...P(1, -1)); g.lineTo(...P(1, 1)); g.lineTo(...P(0.68, 1)); g.lineTo(...P(0.06, 1)); g.lineTo(...P(0, 1)); g.closePath()
}
// layers: [{ v (volumen 0..1), color }]; blend 0..1 → todo del color final; boil 0..1
export function drawFlask(g, x, y, h, bw, { layers = [], blend = 0, final = '#37e0a0', boil = 0, now = 0, mark, marks = true, cork, wob = 1 }) {
  g.save(); g.lineJoin = 'round'
  flaskPath(g, x, y, h, bw); g.fillStyle = 'rgba(225,244,255,.16)'; g.fill()
  g.save(); flaskPath(g, x, y, h, bw, 3); g.clip()
  let acc = 0, base = y
  const tot = layers.reduce((a, l) => a + l.v, 0)
  layers.forEach((l, i) => {
    acc += l.v; const top = y - levelOf(acc) * h, c = mix(l.color, final, blend), last = i === layers.length - 1
    const gr = g.createLinearGradient(x - bw, 0, x + bw, 0); gr.addColorStop(0, mix(c, '#ffffff', 0.28)); gr.addColorStop(0.45, c); gr.addColorStop(1, mix(c, '#000000', 0.18)); g.fillStyle = gr
    g.beginPath(); g.moveTo(x - bw - 4, base + 6)
    for (let q = -1; q <= 1.001; q += 0.1) g.lineTo(x + q * (bw + 4), top + Math.sin(q * 7 + now / (last ? 170 : 420) + i) * (last ? 1.5 + boil * 4 : 2.4 * (1 - blend)) * wob)
    g.lineTo(x + bw + 4, base + 6); g.closePath(); g.fill()
    if (last) { const hw = HALF((y - top) / h) * bw; g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.ellipse(x, top, hw, 3.5, 0, 0, TAU); g.fill() }
    base = top
  })
  if (boil > 0.02 && tot > 0) { const lh = levelOf(tot) * h; for (let k = 0; k < 6 + boil * 26; k++) { const t = (now / (1500 - boil * 900) + k * 0.381) % 1, px = x + Math.sin(k * 5.1 + t * 5) * bw * 0.62 * HALF(t * lh / h); g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.arc(px, y - t * lh, 1.4 + (k % 4) * (0.6 + boil), 0, TAU); g.fill() } }
  g.restore()
  flaskPath(g, x, y, h, bw); g.strokeStyle = 'rgba(240,250,255,.95)'; g.lineWidth = 3.5; g.stroke(); g.strokeStyle = 'rgba(40,60,80,.35)'; g.lineWidth = 1.2; g.stroke()
  g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - bw * 0.74, y - h * 0.16); g.lineTo(x - bw * 0.36, y - h * 0.55); g.stroke()
  g.fillStyle = 'rgba(240,250,255,.95)'; rr(g, x - bw * 0.34, y - h - 5, bw * 0.68, 8, 4); g.fill()
  if (marks) for (let k = 1; k <= 9; k++) { const t = levelOf(k / 10), hw = HALF(t) * bw; g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x + hw - 5, y - t * h); g.lineTo(x + hw - (k % 5 ? 14 : 22), y - t * h); g.stroke() }
  if (mark != null) {
    const t = levelOf(mark), hw = HALF(t) * bw, my = y - t * h, p = 1 + Math.sin(now / 160) * 0.12
    g.strokeStyle = '#ffe066'; g.lineWidth = 2.5; g.setLineDash([6, 4]); g.beginPath(); g.moveTo(x - hw, my); g.lineTo(x + hw + 8, my); g.stroke(); g.setLineDash([])
    g.fillStyle = '#ffe066'; g.beginPath(); g.moveTo(x + hw + 8, my); g.lineTo(x + hw + 8 + 14 * p, my - 9 * p); g.lineTo(x + hw + 8 + 14 * p, my + 9 * p); g.fill()
  }
  if (cork) { g.fillStyle = '#b98443'; g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.moveTo(x - bw * 0.3, y - h - 16); g.lineTo(x + bw * 0.3, y - h - 16); g.lineTo(x + bw * 0.24, y - h + 8); g.lineTo(x - bw * 0.24, y - h + 8); g.closePath(); g.fill(); g.stroke() }
  g.restore()
}

// ---------- mechero, trípode y termómetro ----------
export function drawBurner(g, x, y, h, gas, now) {
  const top = y - h
  // llama
  if (gas > 0.02) {
    const fh = h * (0.25 + gas * 0.75) * (1 + Math.sin(now / 45) * 0.05), fw = h * (0.12 + gas * 0.14)
    for (const [k, c] of [[1, 'rgba(60,140,255,.55)'], [0.74, 'rgba(120,200,255,.8)'], [0.42, 'rgba(255,240,190,.95)']]) {
      g.fillStyle = c; g.beginPath(); g.moveTo(x - fw * k, top); g.bezierCurveTo(x - fw * k * 1.25, top - fh * k * 0.5, x - fw * 0.2 * k, top - fh * k * 0.7, x + Math.sin(now / 70) * 3 * k, top - fh * k); g.bezierCurveTo(x + fw * 0.2 * k, top - fh * k * 0.7, x + fw * k * 1.25, top - fh * k * 0.5, x + fw * k, top); g.fill()
    }
  }
  g.fillStyle = '#9aa5b1'; g.strokeStyle = '#4a5560'; g.lineWidth = 2; rr(g, x - 8, top, 16, h - 10, 3); g.fill(); g.stroke()
  g.fillStyle = '#c8283b'; rr(g, x - 11, top + h * 0.45, 22, 9, 3); g.fill(); g.stroke()
  g.fillStyle = '#6b7683'; g.beginPath(); g.moveTo(x - 30, y); g.lineTo(x - 18, y - 13); g.lineTo(x + 18, y - 13); g.lineTo(x + 30, y); g.closePath(); g.fill(); g.stroke()
}
export function drawTripod(g, x, y, topY, w) {
  g.strokeStyle = '#3f4a55'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - w, topY); g.lineTo(x - w * 1.22, y); g.moveTo(x + w, topY); g.lineTo(x + w * 1.22, y); g.stroke()
  g.lineWidth = 6; g.beginPath(); g.moveTo(x - w * 1.1, topY); g.lineTo(x + w * 1.1, topY); g.stroke()
  g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x - w * 1.05, topY - 1.5); g.lineTo(x + w * 1.05, topY - 1.5); g.stroke()
}
export function drawThermo(g, x, y, h, T, [a, b], inZone, now) {
  const Y = (t) => y - ((clamp(t, 15, 105) - 15) / 90) * h
  g.fillStyle = '#fffdf5'; g.strokeStyle = INK; g.lineWidth = 2.5; rr(g, x - 33, y - h - 16, 66, h + 50, 14); g.fill(); g.stroke()
  g.fillStyle = inZone ? '#23c56f' : '#8fdcae'; rr(g, x - 28, Y(b), 56, Y(a) - Y(b), 5); g.fill()
  if (inZone) { g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke() }
  g.fillStyle = 'rgba(224,60,50,.28)'; g.fillRect(x - 28, Y(105), 56, Y(97) - Y(105))
  for (let t = 20; t <= 100; t += 10) { g.fillStyle = '#6b5234'; g.fillRect(x + 8, Y(t) - 0.8, 7, 1.6); text(g, t, x + 22, Y(t), 9, '#4a3520', { weight: 800 }) }
  g.fillStyle = '#e8edf2'; g.strokeStyle = '#7a8692'; g.lineWidth = 1.6; rr(g, x - 13, y - h - 6, 12, h + 14, 6); g.fill(); g.stroke()
  g.fillStyle = T > 92 ? '#ff2418' : '#e0383f'; rr(g, x - 10, Y(T), 6, y + 8 - Y(T), 3); g.fill()
  g.beginPath(); g.arc(x - 7, y + 14, 11, 0, TAU); g.fill(); g.stroke(); g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.arc(x - 10, y + 11, 3, 0, TAU); g.fill()
  // aguja con los grados
  const ty = Y(T); g.fillStyle = INK; g.beginPath(); g.moveTo(x - 14, ty); g.lineTo(x - 24, ty - 8); g.lineTo(x - 62, ty - 11); g.lineTo(x - 62, ty + 11); g.lineTo(x - 24, ty + 8); g.fill(); text(g, `${Math.round(T)}°`, x - 43, ty, 15, inZone ? '#7dffb0' : '#fff')
}

// ---------- cuello del matraz aforado, visto de cerca ----------
// lv: mm respecto a la raya (− por debajo). mm: píxeles por milímetro
export function drawNeck(g, x, y0, y1, lineY, hw, lv, mm, color, now, wob) {
  const ly = lineY - lv * mm, dep = hw * 0.3
  g.fillStyle = 'rgba(225,244,255,.16)'; g.fillRect(x - hw, y0, hw * 2, y1 - y0)
  if (ly < y1 + dep) {
    const gr = g.createLinearGradient(x - hw, 0, x + hw, 0); gr.addColorStop(0, mix(color, '#ffffff', 0.35)); gr.addColorStop(0.4, color); gr.addColorStop(1, mix(color, '#000000', 0.22)); g.fillStyle = gr
    g.beginPath(); g.moveTo(x - hw + 3, y1); g.lineTo(x - hw + 3, ly - dep); g.bezierCurveTo(x - hw * 0.72, ly - dep * 0.05 + Math.sin(now / 60) * wob, x - hw * 0.4, ly, x, ly); g.bezierCurveTo(x + hw * 0.4, ly, x + hw * 0.72, ly - dep * 0.05 - Math.sin(now / 60) * wob, x + hw - 3, ly - dep); g.lineTo(x + hw - 3, y1); g.fill()
    g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x - hw + 3, ly - dep); g.bezierCurveTo(x - hw * 0.72, ly - dep * 0.05, x - hw * 0.4, ly, x, ly); g.bezierCurveTo(x + hw * 0.4, ly, x + hw * 0.72, ly - dep * 0.05, x + hw - 3, ly - dep); g.stroke()
  }
  g.strokeStyle = 'rgba(240,250,255,.95)'; g.lineWidth = 5; g.beginPath(); g.moveTo(x - hw, y0); g.lineTo(x - hw, y1); g.moveTo(x + hw, y0); g.lineTo(x + hw, y1); g.stroke()
  g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 5; g.beginPath(); g.moveTo(x - hw + 13, y0 + 12); g.lineTo(x - hw + 13, y1 - 12); g.stroke()
}
export function drawBulb(g, x, y, r, nh, fill, color, cork) { // matraz aforado entero, en pequeño. fill 0..1 (1 = en la raya)
  const nw = r * 0.2, top = y - r * 1.9 - nh
  const path = () => { g.beginPath(); g.moveTo(x - nw, top); g.lineTo(x - nw, y - r * 1.88); g.bezierCurveTo(x - r * 1.35, y - r * 1.55, x - r * 1.2, y, x - r * 0.55, y); g.lineTo(x + r * 0.55, y); g.bezierCurveTo(x + r * 1.2, y, x + r * 1.35, y - r * 1.55, x + nw, y - r * 1.88); g.lineTo(x + nw, top); g.closePath() }
  path(); g.fillStyle = 'rgba(225,244,255,.18)'; g.fill(); g.save(); path(); g.clip()
  const ly = fill < 0.8 ? y - (fill / 0.8) * r * 1.88 : y - r * 1.88 - ((fill - 0.8) / 0.2) * nh * 0.55
  g.fillStyle = color; g.fillRect(x - r * 1.4, ly, r * 2.8, y - ly + 2); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x - r * 1.4, ly, r * 2.8, 2.5); g.restore()
  path(); g.strokeStyle = 'rgba(240,250,255,.95)'; g.lineWidth = 3; g.stroke()
  g.strokeStyle = '#ff4a5a'; g.lineWidth = 2; g.beginPath(); g.moveTo(x - nw - 3, y - r * 1.88 - nh * 0.55); g.lineTo(x + nw + 3, y - r * 1.88 - nh * 0.55); g.stroke()
  if (cork) { g.fillStyle = '#b98443'; g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.moveTo(x - nw * 1.4, top - 14); g.lineTo(x + nw * 1.4, top - 14); g.lineTo(x + nw * 0.9, top + 8); g.lineTo(x - nw * 0.9, top + 8); g.closePath(); g.fill(); g.stroke() }
}

// ---------- mostrador ----------
export function wrap(g, t, max) { const o = []; let l = ''; for (const w of t.split(' ')) { const n = l ? l + ' ' + w : w; if (l && g.measureText(n).width > max) { o.push(l); l = w } else l = n } return [...o, l] }
export function bubble(g, t, x, y, w, size, tail = 'left') {
  g.font = `700 ${size}px system-ui, sans-serif`; const ls = wrap(g, t, w - 22), h = ls.length * size * 1.22 + 16
  g.fillStyle = 'rgba(0,0,0,.25)'; rr(g, x + 2, y - h / 2 + 4, w, h, 14); g.fill(); g.fillStyle = '#fff'; rr(g, x, y - h / 2, w, h, 14); g.fill()
  if (tail) { g.beginPath(); g.moveTo(x + 4, y - 9); g.lineTo(x - 12, y + 4); g.lineTo(x + 4, y + 9); g.fill() }
  ls.forEach((l, i) => text(g, l, x + 11, y - h / 2 + 8 + size * 1.22 * (i + 0.5), size, '#3a2400', { align: 'left', weight: 700 }))
}
export function drawProduct(g, x, y, w, h, [icon, name], { bad, good } = {}) {
  g.save(); g.translate(x, y); if (bad) g.globalAlpha = 0.3
  g.fillStyle = 'rgba(0,0,0,.3)'; rr(g, -w / 2 + 2, -h / 2 + 4, w, h, 10); g.fill()
  g.fillStyle = good ? '#c9ffd9' : '#fffdf5'; g.strokeStyle = good ? '#23b566' : INK; g.lineWidth = good ? 4 : 2; rr(g, -w / 2, -h / 2, w, h, 10); g.fill(); g.stroke()
  g.fillStyle = '#1d9a5b'; rr(g, -w / 2 + 4, h / 2 - h * 0.36, w - 8, h * 0.3, 5); g.fill()
  g.font = `${h * 0.42}px system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#000'; g.fillText(icon, 0, -h * 0.17)
  text(g, name, 0, h / 2 - h * 0.21, Math.min(13, h * 0.19), '#fff', { max: w - 14, weight: 800 })
  g.restore()
}
// ---------- vaso grande con carbón y estrellas ----------
export function drawBeaker(g, x, y, w, h, colors, now) {
  const path = (i) => { g.beginPath(); g.moveTo(x - w / 2 + i, y - h); g.lineTo(x - w / 2 + i, y - 20); g.quadraticCurveTo(x - w / 2 + i, y - i, x - w / 2 + 20, y - i); g.lineTo(x + w / 2 - 20, y - i); g.quadraticCurveTo(x + w / 2 - i, y - i, x + w / 2 - i, y - 20); g.lineTo(x + w / 2 - i, y - h) }
  const top = y - h * 0.86; g.save(); path(4); g.closePath(); g.clip()
  const gr = g.createLinearGradient(0, top, 0, y); [...colors].reverse().forEach((c, i) => gr.addColorStop(i / Math.max(1, colors.length - 1), c)); g.fillStyle = gr; g.globalAlpha = 0.86
  g.beginPath(); g.moveTo(x - w, y); for (let q = -1; q <= 1.01; q += 0.1) g.lineTo(x + q * w * 0.5, top + Math.sin(q * 9 + now / 200) * 2.5); g.lineTo(x + w, y); g.fill(); g.globalAlpha = 1
  g.restore(); path(0); g.strokeStyle = 'rgba(240,250,255,.95)'; g.lineWidth = 4; g.stroke()
  for (let k = 1; k < 6; k++) { g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x + w / 2 - 4, y - h * 0.15 * k); g.lineTo(x + w / 2 - (k % 2 ? 16 : 26), y - h * 0.15 * k); g.stroke() }
}
export function drawCoal(g, x, y, r, now) {
  g.fillStyle = 'rgba(170,90,255,.35)'; g.beginPath(); g.arc(x, y, r * 1.35, 0, TAU); g.fill()
  g.save(); g.translate(x, y); g.rotate(Math.sin(now / 300 + x) * 0.3); g.fillStyle = '#1b1a20'; g.strokeStyle = '#5b5568'; g.lineWidth = 2
  g.beginPath(); [[-0.9, -0.3], [-0.35, -0.95], [0.5, -0.8], [0.98, -0.05], [0.6, 0.8], [-0.3, 0.95], [-0.95, 0.4]].forEach(([a, b], i) => g[i ? 'lineTo' : 'moveTo'](a * r, b * r)); g.closePath(); g.fill(); g.stroke()
  g.fillStyle = '#ff4438'; g.beginPath(); g.ellipse(-r * 0.32, -r * 0.05, r * 0.17, r * 0.1, 0.4, 0, TAU); g.ellipse(r * 0.32, -r * 0.05, r * 0.17, r * 0.1, -0.4, 0, TAU); g.fill()
  g.restore()
}
export function drawStar(g, x, y, r, a = 0) {
  g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = '#ffe066'; g.strokeStyle = '#b87400'; g.lineWidth = 2; g.lineJoin = 'round'; g.beginPath()
  for (let i = 0; i < 10; i++) { const q = i % 2 ? r * 0.48 : r, t = -Math.PI / 2 + i * Math.PI / 5; g.lineTo(Math.cos(t) * q, Math.sin(t) * q) } g.closePath(); g.fill(); g.stroke(); g.restore()
}
// ---------- apagón ----------
export function drawSwitch(g, x, y, on) {
  g.fillStyle = '#fffdf5'; g.strokeStyle = INK; g.lineWidth = 2.5; rr(g, x - 22, y - 29, 44, 58, 8); g.fill(); g.stroke()
  g.fillStyle = on ? '#7dffb0' : '#ff5a5a'; g.beginPath(); g.arc(x, y - 19, 4, 0, TAU); g.fill()
  g.fillStyle = '#d8d2c2'; rr(g, x - 11, y - 11, 22, 32, 5); g.fill(); g.stroke(); g.fillStyle = '#fff'; rr(g, x - 9, on ? y - 9 : y + 5, 18, 14, 3); g.fill(); g.stroke()
}
export function drawEyes(g, x, y, s, a) {
  g.save(); g.translate(x, y); g.scale(s, s); g.globalAlpha = a
  for (const d of [-1, 1]) { g.fillStyle = 'rgba(255,40,30,.25)'; g.beginPath(); g.ellipse(d * 12, 0, 14, 10, 0, 0, TAU); g.fill(); g.fillStyle = '#ff2b22'; g.beginPath(); g.moveTo(d * 3, 4); g.quadraticCurveTo(d * 10, -8, d * 22, -6); g.quadraticCurveTo(d * 15, 8, d * 3, 4); g.fill() }
  g.restore()
}
// ---------- cuchara ----------
export function drawSpoon(g, x, y, s, color, full = true) {
  g.save(); g.translate(x, y); g.scale(s, s); g.lineCap = 'round'; g.strokeStyle = '#7a8692'; g.lineWidth = 8; g.beginPath(); g.moveTo(12, 0); g.quadraticCurveTo(40, 3, 74, 22); g.stroke(); g.strokeStyle = '#dfe6ec'; g.lineWidth = 5; g.stroke()
  g.fillStyle = '#c9d3dc'; g.strokeStyle = '#7a8692'; g.lineWidth = 2; g.beginPath(); g.ellipse(0, 0, 17, 10, 0.08, 0, TAU); g.fill(); g.stroke()
  if (full) { g.fillStyle = color; g.beginPath(); g.ellipse(0, -2, 13, 7, 0.08, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.ellipse(-4, -4, 4, 2, 0, 0, TAU); g.fill() }
  g.restore()
}

// ---------- «Breaking Bata»: el guiño del final ----------
// Fondo fijo: desierto al atardecer con nieve, cactus con luces y la autocaravana-reno. Se pinta una sola vez.
export function drawDesert(g, W, H) {
  const hz = H * 0.62, sky = g.createLinearGradient(0, 0, 0, hz)
  sky.addColorStop(0, '#173a33'); sky.addColorStop(0.45, '#4f7a3e'); sky.addColorStop(0.8, '#e0b43f'); sky.addColorStop(1, '#f6d77a'); g.fillStyle = sky; g.fillRect(0, 0, W, H)
  g.fillStyle = '#fff'; for (let i = 0; i < 40; i++) { g.globalAlpha = 0.25 + ((i * 0.37) % 0.5); g.beginPath(); g.arc((i * 97.3) % W, (i * 53.7) % (hz * 0.6), 0.8 + (i % 3) * 0.4, 0, TAU); g.fill() } g.globalAlpha = 1
  const mesa = (x, w, h, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(x - w * 0.62, hz + 2); g.lineTo(x - w * 0.42, hz - h); g.lineTo(x + w * 0.4, hz - h); g.lineTo(x + w * 0.62, hz + 2); g.fill(); g.fillStyle = '#fffaf0'; rr(g, x - w * 0.44, hz - h - 3, w * 0.86, 7, 3.5); g.fill() }
  mesa(W * 0.12, W * 0.42, H * 0.1, '#a8562c'); mesa(W * 0.93, W * 0.36, H * 0.13, '#94481f')
  const gr = g.createLinearGradient(0, hz, 0, H); gr.addColorStop(0, '#d98f45'); gr.addColorStop(1, '#8a4a22'); g.fillStyle = gr; g.fillRect(0, hz, W, H - hz)
  g.fillStyle = 'rgba(255,250,240,.8)'; for (const [a, b, w] of [[0.1, 0.05, 0.3], [0.82, 0.12, 0.34], [0.4, 0.3, 0.4], [0.95, 0.55, 0.3]]) { g.beginPath(); g.ellipse(W * a, hz + (H - hz) * b, W * w * 0.5, 5, 0, 0, TAU); g.fill() }
  const cactus = (x, y, s) => {
    g.strokeStyle = '#2c6b3c'; g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = 13 * s; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 62 * s); g.stroke()
    g.lineWidth = 9 * s; g.beginPath(); g.moveTo(x, y - 22 * s); g.lineTo(x - 19 * s, y - 22 * s); g.lineTo(x - 19 * s, y - 42 * s); g.moveTo(x, y - 30 * s); g.lineTo(x + 18 * s, y - 30 * s); g.lineTo(x + 18 * s, y - 52 * s); g.stroke()
    ;['#ff5a6e', '#ffe066', '#7fd3ff', '#ff9cf0', '#ffe066'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(x + (i % 2 ? 5 : -5) * s, y - (10 + i * 12) * s, 2.8 * s, 0, TAU); g.fill() })
    g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x, y - 68 * s, 7 * s, 4 * s, 0, 0, TAU); g.fill()
  }
  cactus(W * 0.09, hz + H * 0.05, Math.min(1.2, H / 600)); cactus(W * 0.93, hz + H * 0.035, Math.min(0.9, H / 800))
}
// Autocaravana con cuernos y nariz de reno. (x, y): suelo, en el centro; w: ancho
export function drawCaravan(g, x, y, w, now) {
  const s = w / 200; g.save(); g.translate(x, y); g.scale(s, s)
  for (let k = 0; k < 6; k++) { const t = (now / 2600 + k / 6) % 1; g.globalAlpha = (1 - t) * 0.6; g.fillStyle = k % 2 ? '#7dffb0' : '#b9ffd6'; g.beginPath(); g.arc(28 + Math.sin(k * 2 + t * 5) * 9 + t * 26, -112 - t * 62, 6 + t * 17, 0, TAU); g.fill() } g.globalAlpha = 1
  g.fillStyle = 'rgba(0,0,0,.28)'; g.beginPath(); g.ellipse(0, 0, 104, 7, 0, 0, TAU); g.fill()
  g.strokeStyle = '#7a4a22'; g.lineWidth = 5; g.lineCap = 'round'; for (const d of [-1, 1]) { g.beginPath(); g.moveTo(-72 + d * 9, -100); g.lineTo(-72 + d * 17, -124); g.moveTo(-72 + d * 13, -112); g.lineTo(-72 + d * 26, -118); g.stroke() }
  g.fillStyle = '#8d8d85'; g.fillRect(22, -112, 12, 14)
  g.fillStyle = '#f3ecd6'; g.strokeStyle = INK; g.lineWidth = 2.5; g.beginPath(); g.moveTo(-98, -14); g.lineTo(-98, -46); g.lineTo(-84, -70); g.lineTo(-94, -76); g.quadraticCurveTo(-96, -100, -80, -100); g.lineTo(88, -100); g.quadraticCurveTo(98, -100, 98, -90); g.lineTo(98, -14); g.closePath(); g.fill(); g.stroke()
  g.fillStyle = '#b8743a'; g.fillRect(-96, -44, 193, 7); g.fillStyle = '#7a4522'; g.fillRect(-96, -35, 193, 5)
  g.fillStyle = '#fff'; rr(g, -86, -105, 180, 8, 4); g.fill()
  g.fillStyle = '#9fd8e8'; g.lineWidth = 2; g.beginPath(); g.moveTo(-93, -48); g.lineTo(-81, -68); g.lineTo(-64, -68); g.lineTo(-64, -48); g.closePath(); g.fill(); g.stroke()
  g.fillStyle = Math.sin(now / 260) > 0 ? '#c9ffd9' : '#a4f7c2'; for (const a of [-46, 42]) { rr(g, a, -82, 38, 24, 4); g.fill(); g.stroke() }
  g.fillStyle = '#e6dcc0'; rr(g, 4, -84, 27, 68, 3); g.fill(); g.stroke(); g.fillStyle = '#1d9a5b'; g.fillRect(14, -76, 7, 19); g.fillRect(8, -70, 19, 7)
  for (const a of [-60, 62]) { g.fillStyle = '#26262c'; g.beginPath(); g.arc(a, -12, 14, 0, TAU); g.fill(); g.fillStyle = '#c9ced6'; g.beginPath(); g.arc(a, -12, 6, 0, TAU); g.fill() }
  g.fillStyle = '#ff3b4e'; g.beginPath(); g.arc(-99, -30, 8 + Math.sin(now / 200), 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.arc(-102, -33, 2.4, 0, TAU); g.fill()
  ;['#ff5a6e', '#ffe066', '#7fd3ff', '#7dffb0'].forEach((c, i, l) => { for (let k = 0; k < 3; k++) { const n = i + k * 4; g.fillStyle = l[(n + Math.floor(now / 400)) % 4]; g.beginPath(); g.arc(-78 + n * 15, -92 + Math.sin(n * 1.6) * 2.5, 2.8, 0, TAU); g.fill() } })
  g.restore()
}
// Casilla de la tabla periódica
export function drawTile(g, x, y, s, sym, n) {
  const b = g.createLinearGradient(x, y, x + s, y + s); b.addColorStop(0, '#2f8f4e'); b.addColorStop(1, '#0d4526')
  g.fillStyle = b; g.fillRect(x, y, s, s); g.strokeStyle = '#e8ffe9'; g.lineWidth = Math.max(2, s * 0.045); g.strokeRect(x, y, s, s)
  text(g, sym, x + s / 2, y + s * 0.58, s * 0.66, '#fff', { font: LILITA, weight: 400 }); text(g, String(n), x + s * 0.9, y + s * 0.17, s * 0.19, '#e8ffe9', { align: 'right', weight: 800 })
}
// Bocadillo centrado en x (sin salirse de 0..W), con el pico hacia abajo apuntando a tx. y: borde de abajo
export function speech(g, t, x, y, w, size, tx, W) {
  g.font = `800 ${size}px system-ui, sans-serif`; const ls = wrap(g, t, w - 28), bw = Math.min(w, Math.max(...ls.map((l) => g.measureText(l).width)) + 30), h = ls.length * size * 1.2 + 18; x = clamp(x, bw / 2 + 8, W - bw / 2 - 8)
  g.fillStyle = '#fff'; rr(g, x - bw / 2, y - h, bw, h, 15); g.fill(); g.beginPath(); g.moveTo(tx - 9, y - 2); g.lineTo(tx + 9, y - 2); g.lineTo(tx, y + 14); g.fill()
  ls.forEach((l, i) => text(g, l, x, y - h + 9 + size * 1.2 * (i + 0.5), size, INK, { weight: 800 }))
}
// Gafas de sol para Piñita (mismas x, y, s que drawPina)
export function drawShades(g, x, y, s) {
  g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = '#141418'; g.strokeStyle = '#141418'; g.lineWidth = 2.6
  for (const e of [-11, 11]) { rr(g, e - 8.5, -6, 17, 12, 5); g.fill() } g.beginPath(); g.moveTo(-4, -3); g.lineTo(4, -3); g.moveTo(-19, -3); g.lineTo(-28, -5); g.moveTo(19, -3); g.lineTo(28, -5); g.stroke()
  g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1.8; for (const e of [-11, 11]) { g.beginPath(); g.moveTo(e - 5, -3); g.lineTo(e, -3); g.stroke() } g.restore()
}
