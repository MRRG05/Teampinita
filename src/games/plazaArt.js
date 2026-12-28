import { plazaBg, plazaSuelo } from './plazaFondos'
import { miguelCanvas } from './miguelArt'
// Dibujos en canvas para "Persigue la plaza" (sin fotos: chibis por rasgos).
// Todo se dibuja en coordenadas del mundo: (x, y) = pies del personaje, y crece hacia abajo.
const SKIN = '#f6d2b0', SKIN_D = '#e8b892'
const TAU = Math.PI * 2

export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath()
}
const circle = (ctx, x, y, r, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill() }
const ell = (ctx, x, y, rx, ry, c, rot = 0) => { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, TAU); ctx.fill() }
const line = (ctx, x1, y1, x2, y2, c, w) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke() }

const LOOK = {
  claudia: { hair: '#6b3d22', top: '#ff6f61', top2: '#fff', legs: '#2f3a5c', shoe: '#7a2236' },
  michel: { hair: '#2e1b10', top: '#7a5233', top2: '#f4efe6', legs: '#3b3b48', shoe: '#2a1a10' },
  pablo: { hair: '#4a3426', top: '#3c4b6e', top2: '#2a3552', legs: '#2c2c36', shoe: '#111' },
  miguel: { hair: '#1f1612', top: '#16a394', top2: '#0e7a6f', legs: '#26324a', shoe: '#eee' },
}

const corona = (ctx, hy) => { // corona de "el amo"
  ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.moveTo(-8, hy - 14); ctx.lineTo(-9, hy - 23); ctx.lineTo(-4, hy - 18); ctx.lineTo(0, hy - 25); ctx.lineTo(4, hy - 18); ctx.lineTo(9, hy - 23); ctx.lineTo(8, hy - 14); ctx.closePath(); ctx.fill()
  circle(ctx, 0, hy - 17, 1.5, '#ff3b5c')
}

// Personaje chibi. st: { run, air, hurt, mood: 'laugh'|'ok'|'ouch'|'cool', t }
export function drawChar(ctx, who, x, y, t, st = {}) {
  const L = LOOK[who]
  ctx.save(); ctx.translate(x, y)
  if (st.scale) ctx.scale(st.scale, st.scale)
  const bob = st.run && !st.air ? Math.abs(Math.sin(t * 14)) * 2 : 0
  ctx.translate(0, -bob)
  // piernas
  const p = t * 14
  const legA = st.air ? 0.6 : st.run ? Math.sin(p) * 0.75 : 0
  for (const [s, a] of [[-1, legA], [1, st.air ? -0.5 : -legA]]) {
    const hx = s * 4, fx = hx + Math.sin(a) * 10, fy = -11 + Math.cos(a) * 10
    line(ctx, hx, -11, fx, fy, L.legs, 5.5)
    ell(ctx, fx + 1.5, fy, 4.2, 2.6, L.shoe)
  }
  // brazos (detrás)
  const armA = st.air ? -2.2 : st.run ? -Math.sin(p) * 0.9 : 0.25
  const arm = (s, a) => { const sx = s * 8.5, sy = -22, hx = sx + Math.sin(a) * 9 * s, hy = sy + Math.cos(a) * 9; line(ctx, sx, sy, hx, hy, L.top, 4.5); circle(ctx, hx, hy, 2.6, SKIN) }
  arm(-1, armA)
  // torso
  ctx.fillStyle = L.top; rr(ctx, -10, -26, 20, 17, 6); ctx.fill()
  if (who === 'claudia') { ctx.fillStyle = L.top2; ctx.beginPath(); ctx.moveTo(-4, -26); ctx.lineTo(0, -19); ctx.lineTo(4, -26); ctx.fill(); circle(ctx, 5.5, -20, 1.6, '#3fae5a') }
  if (who === 'michel') { ctx.fillStyle = L.top2; ctx.beginPath(); ctx.moveTo(-4, -26); ctx.lineTo(0, -18); ctx.lineTo(4, -26); ctx.fill(); ctx.fillStyle = '#b3172e'; ctx.beginPath(); ctx.moveTo(-1, -24); ctx.lineTo(0, -15); ctx.lineTo(1, -24); ctx.fill() }
  if (who === 'pablo') { ctx.fillStyle = '#8fe3a8'; ctx.font = 'bold 6px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('</>', 0, -16) }
  if (who === 'miguel') { ctx.fillStyle = '#ffe066'; ctx.font = 'bold 5px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('PROFE', 0, -17) }
  arm(1, -armA)
  // cabeza
  const hy = -38
  if (who === 'claudia') { // melena larga por detrás
    ctx.fillStyle = L.hair; ctx.beginPath(); ctx.moveTo(-15, hy - 2); ctx.quadraticCurveTo(-19, hy + 16, -13, hy + 22); ctx.lineTo(13, hy + 22); ctx.quadraticCurveTo(19, hy + 16, 15, hy - 2); ctx.closePath(); ctx.fill()
    if (st.run) { ctx.beginPath(); ctx.moveTo(-14, hy + 4); ctx.quadraticCurveTo(-24, hy + 10 + Math.sin(t * 14) * 3, -26, hy + 18); ctx.quadraticCurveTo(-18, hy + 16, -12, hy + 14); ctx.fill() }
  }
  if (who === 'miguel') {
    const m = st.hurt ? 'hurt' : st.mood, c = miguelCanvas(m === 'laugh' || m === 'cool' ? 'happy' : m === 'hurt' ? 'hurt' : 'idle', { shades: m === 'cool' })
    if (c) ctx.drawImage(c, -29, hy - 29, 58, 58)
    corona(ctx, hy - 9); ctx.restore(); return
  }
  circle(ctx, 0, hy, 15, SKIN)
  ell(ctx, -14.5, hy + 2, 3, 4, SKIN_D); ell(ctx, 14.5, hy + 2, 3, 4, SKIN_D)
  // pelo de delante
  ctx.fillStyle = L.hair; ctx.beginPath()
  if (who === 'claudia') { ctx.moveTo(-16, hy + 2); ctx.quadraticCurveTo(-16, hy - 17, 0, hy - 17); ctx.quadraticCurveTo(16, hy - 17, 16, hy + 2); ctx.quadraticCurveTo(8, hy - 10, -2, hy - 7); ctx.quadraticCurveTo(-10, hy - 6, -16, hy + 2) }
  else if (who === 'michel') { ctx.moveTo(-15.5, hy + 1); ctx.quadraticCurveTo(-17, hy - 16, 0, hy - 16); ctx.quadraticCurveTo(16, hy - 16, 16, hy - 1); ctx.quadraticCurveTo(10, hy - 9, 3, hy - 8); ctx.quadraticCurveTo(-4, hy - 5, -9, hy - 8); ctx.quadraticCurveTo(-13, hy - 5, -15.5, hy + 1) }
  else if (who === 'pablo') { ctx.moveTo(-15, hy); ctx.quadraticCurveTo(-15, hy - 16, 0, hy - 16); ctx.quadraticCurveTo(15, hy - 16, 15, hy - 1); ctx.quadraticCurveTo(9, hy - 9, 0, hy - 8); ctx.quadraticCurveTo(-9, hy - 9, -15, hy) }
  else { ctx.moveTo(-15, hy - 1); for (let i = 0; i <= 6; i++) { const a = Math.PI + (i / 6) * Math.PI; ctx.lineTo(Math.cos(a) * 17, hy - 3 + Math.sin(a) * 16) ; ctx.lineTo(Math.cos(a + 0.26) * 13, hy - 3 + Math.sin(a + 0.26) * 12) } ctx.lineTo(15, hy - 1); ctx.quadraticCurveTo(0, hy - 9, -15, hy - 1) }
  ctx.fill()
  // ojos
  const mood = st.hurt ? 'ouch' : st.mood || 'ok'
  ctx.strokeStyle = '#1d120b'; ctx.lineWidth = 2; ctx.lineCap = 'round'
  if (mood === 'laugh') { ctx.beginPath(); ctx.arc(-6, hy + 1, 3, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); ctx.beginPath(); ctx.arc(6, hy + 1, 3, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke() }
  else if (mood === 'ouch') { line(ctx, -8, hy - 2, -4, hy + 2, '#1d120b', 2); line(ctx, -8, hy + 2, -4, hy - 2, '#1d120b', 2); line(ctx, 4, hy - 2, 8, hy + 2, '#1d120b', 2); line(ctx, 4, hy + 2, 8, hy - 2, '#1d120b', 2) }
  else { ell(ctx, -6, hy, 2.4, 3, '#1d120b'); ell(ctx, 6, hy, 2.4, 3, '#1d120b'); circle(ctx, -5.2, hy - 1.2, 0.9, '#fff'); circle(ctx, 6.8, hy - 1.2, 0.9, '#fff') }
  ell(ctx, -10, hy + 6, 3, 1.8, 'rgba(245,140,140,.55)'); ell(ctx, 10, hy + 6, 3, 1.8, 'rgba(245,140,140,.55)')
  if (who === 'pablo') { ctx.strokeStyle = '#222'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.arc(-6, hy, 5, 0, TAU); ctx.stroke(); ctx.beginPath(); ctx.arc(6, hy, 5, 0, TAU); ctx.stroke(); line(ctx, -1, hy, 1, hy, '#222', 1.3) }
  // boca
  ctx.strokeStyle = '#7a2e1e'; ctx.lineWidth = 1.8
  if (mood === 'laugh' || (who === 'claudia' && mood !== 'ouch')) { ctx.fillStyle = '#8a2a2a'; ctx.beginPath(); ctx.moveTo(-4.5, hy + 6); ctx.quadraticCurveTo(0, hy + 13, 4.5, hy + 6); ctx.closePath(); ctx.fill(); ell(ctx, 0, hy + 9.6, 2.2, 1.2, '#ff8a9a') }
  else if (mood === 'ouch') { ell(ctx, 0, hy + 8, 2.4, 3, '#8a2a2a') }
  else { ctx.beginPath(); ctx.arc(0, hy + 5, 4, 0.3, Math.PI - 0.3); ctx.stroke() }
  if (who === 'michel') { // el bigote
    ctx.fillStyle = '#24140a'; ctx.beginPath(); ctx.moveTo(0, hy + 6)
    ctx.bezierCurveTo(-3, hy + 3.5, -8, hy + 3.5, -10, hy + 6.5); ctx.bezierCurveTo(-12, hy + 8.5, -14, hy + 7, -13, hy + 4.5)
    ctx.bezierCurveTo(-11, hy + 6, -8, hy + 2, 0, hy + 3.6); ctx.bezierCurveTo(8, hy + 2, 11, hy + 6, 13, hy + 4.5)
    ctx.bezierCurveTo(14, hy + 7, 12, hy + 8.5, 10, hy + 6.5); ctx.bezierCurveTo(8, hy + 3.5, 3, hy + 3.5, 0, hy + 6); ctx.fill()
  }
  if (who === 'pablo') { // su cigarro
    ctx.save(); ctx.translate(4, hy + 8); ctx.rotate(-0.25); ctx.fillStyle = '#fff'; ctx.fillRect(0, -1.2, 9, 2.4); ctx.fillStyle = '#e0a35a'; ctx.fillRect(0, -1.2, 2.5, 2.4); circle(ctx, 9.5, 0, 1.4, '#ff6a2a'); ctx.restore()
    for (let i = 0; i < 3; i++) { const k = ((t * 0.7 + i / 3) % 1); circle(ctx, 16 + k * 6 + Math.sin(k * 8 + i) * 2, hy + 4 - k * 22, 2 + k * 4, `rgba(225,232,240,${0.7 * (1 - k)})`) }
  }
  ctx.restore()
}

// La plaza: un pergamino dorado con alitas, cara de pilla y sello rojo
export function drawPlaza(ctx, x, y, t, s = 1, happy = false) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s)
  const f = Math.sin(t * 18)
  // alas
  ctx.fillStyle = '#fff'
  for (const side of [-1, 1]) {
    ctx.save(); ctx.translate(side * 10, -6); ctx.rotate(side * (0.5 + f * 0.45))
    ctx.beginPath(); ctx.ellipse(side * 9, -6, 11, 6, side * 0.3, 0, TAU); ctx.fill()
    ctx.strokeStyle = '#d9e4f2'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(side * 3, -5); ctx.lineTo(side * 15, -8); ctx.stroke()
    ctx.restore()
  }
  const halo = ctx.createRadialGradient(0, 0, 8, 0, 0, 34); halo.addColorStop(0, 'rgba(255,214,80,.55)'); halo.addColorStop(1, 'rgba(255,214,80,0)'); ctx.fillStyle = halo; ctx.fillRect(-34, -34, 68, 68) // halo dibujado: shadowBlur parpadea en Android
  ctx.fillStyle = '#fff1c4'; rr(ctx, -15, -11, 30, 22, 3); ctx.fill()
  ell(ctx, -15, 0, 3.5, 11.5, '#e8c77a'); ell(ctx, 15, 0, 3.5, 11.5, '#e8c77a')
  ctx.fillStyle = '#7a5a1a'; ctx.font = 'bold 6.5px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('PLAZA', 0, -6)
  ell(ctx, -5, 2, 1.6, 2, '#2a1a10'); ell(ctx, 5, 2, 1.6, 2, '#2a1a10')
  ctx.strokeStyle = '#2a1a10'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(0, 4.5, 3, 0.2, Math.PI - 0.2); ctx.stroke()
  if (!happy) ell(ctx, 1, 7.4, 1.6, 1.8, '#ff6b8a')
  ell(ctx, -9, 5, 2.2, 1.3, 'rgba(255,120,120,.5)'); ell(ctx, 9, 5, 2.2, 1.3, 'rgba(255,120,120,.5)')
  ctx.fillStyle = '#d7263d'; ctx.beginPath(); ctx.moveTo(8, 8); ctx.lineTo(6, 17); ctx.lineTo(9, 15); ctx.lineTo(12, 17); ctx.lineTo(11, 8); ctx.fill()
  circle(ctx, 10, 8, 4, '#d7263d'); circle(ctx, 10, 8, 2, '#ff6b6b')
  ctx.restore()
}

// Enemigos
export function drawEnemy(ctx, e, t) {
  const x = e.x + e.w / 2, y = e.y + e.h
  ctx.save(); ctx.translate(x, y)
  if (e.dead) ctx.scale(1.3, 0.35)
  const step = Math.sin(t * 12 + e.x) * 3
  if (e.k === 'elfo' || e.k === 'padrino') { // opositor rival vestido de elfo mafioso
    const big = e.k === 'padrino', k = big ? 1.25 : 1
    ctx.scale(k, k)
    const suit = big ? '#f1ede4' : '#1d1d26', stripe = big ? '#d8d2c4' : '#3a3a4c'
    ell(ctx, -5 + step * 0.5, -1.5, 4.5, 2.6, '#111'); ell(ctx, 5 - step * 0.5, -1.5, 4.5, 2.6, '#111')
    ctx.fillStyle = suit; rr(ctx, -9, -17, 18, 15, 5); ctx.fill()
    ctx.strokeStyle = stripe; ctx.lineWidth = 0.8; for (let i = -6; i <= 6; i += 3) { ctx.beginPath(); ctx.moveTo(i, -16); ctx.lineTo(i, -3); ctx.stroke() }
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(-3, -17); ctx.lineTo(0, -11); ctx.lineTo(3, -17); ctx.fill()
    ctx.fillStyle = '#c81d2e'; ctx.fillRect(-0.8, -16, 1.6, 7)
    if (!big) { ctx.fillStyle = '#e94b4b'; rr(ctx, 6, -14, 8, 10, 1.5); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = 'bold 3.6px system-ui'; ctx.textAlign = 'center'; ctx.fillText('TEMA', 10, -8.5) }
    // cabeza con orejas de elfo
    ctx.fillStyle = SKIN; ctx.beginPath(); ctx.moveTo(-9, -26); ctx.lineTo(-17, -32); ctx.lineTo(-10, -23); ctx.fill(); ctx.beginPath(); ctx.moveTo(9, -26); ctx.lineTo(17, -32); ctx.lineTo(10, -23); ctx.fill()
    circle(ctx, 0, -25, 10, SKIN)
    // gafas de sol y palillo
    ctx.fillStyle = '#111'; rr(ctx, -8, -28, 7, 4.5, 2); ctx.fill(); rr(ctx, 1, -28, 7, 4.5, 2); ctx.fill(); line(ctx, -1, -26.5, 1, -26.5, '#111', 1.2)
    line(ctx, -3, -20.5, 2, -21.5, '#7a2e1e', 1.5)
    line(ctx, 2, -21, 8, -23, '#d9b77a', 1.1)
    if (big) { ctx.fillStyle = '#3a2a1a'; ctx.beginPath(); ctx.moveTo(-6, -22); ctx.quadraticCurveTo(0, -25, 6, -22); ctx.quadraticCurveTo(0, -23, -6, -22); ctx.fill() }
    // sombrero borsalino con cinta verde de elfo y cascabel
    if (!e.dead) {
      ctx.fillStyle = big ? '#e9e4d8' : '#16161c'; rr(ctx, -13, -33, 26, 3.5, 1.5); ctx.fill(); rr(ctx, -8, -42, 16, 10, 4); ctx.fill()
      ctx.fillStyle = '#2fa84f'; ctx.fillRect(-8, -35.5, 16, 3)
      circle(ctx, 9, -34, 1.8, '#ffd23f')
    }
  } else if (e.k === 'chuleta') { // chuleta (avión de papel) que lanza el Padrino
    ctx.translate(0, -4); ctx.rotate(Math.atan2(e.vy, e.vx))
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(9, 0); ctx.lineTo(-8, -6); ctx.lineTo(-4, 0); ctx.lineTo(-8, 6); ctx.closePath(); ctx.fill()
    ctx.strokeStyle = '#9aa'; ctx.lineWidth = 0.8; ctx.stroke(); line(ctx, -5, -1, 4, 0, '#36c', 0.8)
  } else { // volador: BOJA o una fecha de historia con alas de murciélago
    const f = Math.sin(t * 16 + e.ph)
    ctx.fillStyle = e.c || '#3a2d5a'
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 9, -12); ctx.quadraticCurveTo(s * 20, -22 - f * 8, s * 26, -10 - f * 10); ctx.quadraticCurveTo(s * 20, -10, s * 18, -6); ctx.quadraticCurveTo(s * 14, -9, s * 9, -6); ctx.fill() }
    ctx.fillStyle = e.paper || '#f6ecd2'; rr(ctx, -12, -19, 24, 16, 3); ctx.fill()
    ctx.fillStyle = e.ink || '#7a1a1a'; ctx.font = `bold ${e.label.length > 3 ? 8 : 9}px system-ui`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(e.label, 0, -13)
    circle(ctx, -4, -6.5, 1.3, '#222'); circle(ctx, 4, -6.5, 1.3, '#222')
  }
  ctx.restore()
}

const BOOKC = ['#ff5a6e', '#4aa8ff', '#ffb400', '#3fcf7a', '#b06bff']
export function drawBook(ctx, x, y, t, c) {
  const b = Math.sin(t * 5 + x * 0.05) * 2.5
  ctx.save(); ctx.translate(x, y + b)
  ctx.fillStyle = 'rgba(0,0,0,.15)'; rr(ctx, -6, -7, 13, 16, 2); ctx.fill()
  ctx.fillStyle = BOOKC[c % 5]; rr(ctx, -7, -8, 13, 16, 2); ctx.fill()
  ctx.fillStyle = '#fff'; ctx.fillRect(4, -7, 2, 14)
  ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.fillRect(-4, -4, 6, 1.6); ctx.fillRect(-4, -1, 4, 1.6)
  if ((t * 2 + x * 0.01) % 1 < 0.25) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(-8, -10); ctx.lineTo(-7, -7); ctx.lineTo(-4, -6); ctx.lineTo(-7, -5); ctx.lineTo(-8, -2); ctx.lineTo(-9, -5); ctx.lineTo(-12, -6); ctx.lineTo(-9, -7); ctx.fill() }
  ctx.restore()
}
export function drawCoffee(ctx, x, y, t) {
  ctx.save(); ctx.translate(x, y + Math.sin(t * 5) * 2)
  ctx.fillStyle = '#fff'; rr(ctx, -8, -8, 14, 15, 3); ctx.fill()
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(7, -1, 4, -1.4, 1.4); ctx.stroke()
  ctx.fillStyle = '#c0392b'; ctx.fillRect(-8, -3, 14, 4)
  for (let i = 0; i < 2; i++) { const k = (t * 1.2 + i / 2) % 1; circle(ctx, -3 + i * 5 + Math.sin(k * 7) * 2, -11 - k * 12, 2 + k * 2, `rgba(255,255,255,${0.8 * (1 - k)})`) }
  ctx.restore()
}

// Bloques y suelo
const suelo = []
export function drawSolid(ctx, s, t, ph) {
  const T = 32
  if (s.k === 'ground') {
    const top = ['#f2c14e', '#cbb89a', '#f4f8ff', '#c9d4dc', '#e8d9c0'][s.ph]
    ctx.save(); ctx.translate(s.x, s.y); ctx.fillStyle = suelo[s.ph] ||= plazaSuelo(ctx, s.ph); ctx.fillRect(0, 0, s.w, 260); ctx.restore()
    ctx.fillStyle = top; ctx.fillRect(s.x, s.y, s.w, 9)
    if (s.ph === 2) { ctx.fillStyle = '#fff'; for (let x = s.x; x < s.x + s.w; x += 12) { ctx.beginPath(); ctx.arc(x + 6, s.y + 9, 5, 0, Math.PI); ctx.fill() } }
    if (s.ph === 0) { ctx.fillStyle = '#e0a93a'; for (let x = s.x + 8; x < s.x + s.w; x += 16) ctx.fillRect(x, s.y + 3, 6, 2) }
    if (s.ph === 1) { ctx.fillStyle = '#b3a283'; for (let x = s.x; x < s.x + s.w; x += 24) ctx.fillRect(x, s.y, 1.5, 9) }
  } else if (s.k === 'stack') { // pila de apuntes
    for (let y = s.y, i = 0; y < s.y + s.h; y += 8, i++) {
      const c = BOOKC[(i + Math.floor(s.x / 32)) % 5], off = (i % 3) - 1
      ctx.fillStyle = c; rr(ctx, s.x + off * 2, y, s.w, 7.5, 2); ctx.fill()
      ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.fillRect(s.x + off * 2 + 4, y + 2.5, s.w - 8, 1.5)
    }
  } else if (s.k === 'plat') {
    ctx.fillStyle = ['#9b5d2e', '#a99c86', '#6a5a8a', '#4a5a6a', '#2a160c'][s.ph]; rr(ctx, s.x, s.y, s.w, 12, 4); ctx.fill()
    ctx.fillStyle = ['#c98a4e', '#d8cdb6', '#e9f0ff', '#d8e4ec', '#e0b070'][s.ph]; rr(ctx, s.x, s.y, s.w, 4.5, 3); ctx.fill()
    if (s.mv) { ctx.fillStyle = '#333'; for (const u of [8, s.w - 8]) { ctx.beginPath(); ctx.arc(s.x + u, s.y + 14, 3.5, 0, TAU); ctx.fill() } if (s.ph === 3) { ctx.fillStyle = '#f3e3b8'; for (let q = 0; q < 3; q++) ctx.fillRect(s.x + 6 + q * (s.w - 12) / 3, s.y - 6 - (q % 2) * 2, (s.w - 12) / 3 - 3, 6 + (q % 2) * 2) } }
  } else if (s.k === 'q' || s.k === 'brick') {
    const b = s.bump > 0 ? -Math.sin((1 - s.bump / 0.18) * Math.PI) * 7 : 0
    ctx.save(); ctx.translate(0, b)
    if (s.k === 'q' && !s.used) {
      const glow = 0.75 + Math.sin(t * 5) * 0.25
      ctx.fillStyle = '#c47a00'; rr(ctx, s.x, s.y, s.w, s.h, 5); ctx.fill()
      ctx.fillStyle = `rgba(255,${200 + glow * 30},60,1)`; rr(ctx, s.x + 2, s.y + 2, s.w - 4, s.h - 5, 4); ctx.fill()
      ctx.fillStyle = '#fff'; ctx.font = 'bold 20px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('?', s.x + s.w / 2, s.y + s.h / 2 + 1)
    } else if (s.k === 'q') {
      ctx.fillStyle = '#8a7a6a'; rr(ctx, s.x, s.y, s.w, s.h, 5); ctx.fill(); ctx.fillStyle = '#a99886'; rr(ctx, s.x + 3, s.y + 3, s.w - 6, s.h - 7, 3); ctx.fill()
    } else {
      ctx.fillStyle = '#7a3e22'; ctx.fillRect(s.x, s.y, s.w, s.h)
      ctx.fillStyle = '#b45a32'
      for (let r = 0; r < 4; r++) for (let c = -1; c < 2; c++) ctx.fillRect(s.x + c * 16 + (r % 2 ? 8 : 0) + 1, s.y + r * 8 + 1, 14, 6)
    }
    ctx.restore()
  }
}

// ---------- fondos (coordenadas de pantalla) ----------
const hash = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s) }
function layer(ctx, W, camX, f, w, fn) {
  const off = camX * f, i0 = Math.floor(off / w) - 1
  for (let i = i0; i < i0 + W / w + 3; i++) fn(i * w - off, i)
}
export function drawBg(ctx, W, H, ph, camX, t, gy, sc, stars) {
  const bg = plazaBg(ctx, W, H, gy, sc, ph, camX), base = gy + 4
  ctx.fillStyle = ['#8a4550', '#4a2850', '#0c1236', '#4a5a62', '#2a1a14'][ph]; ctx.fillRect(0, gy, W, H - gy) // lo que asoma por los huecos del suelo
  bg.sky()
  if (ph === 1 || ph === 2) { for (const s of stars) { ctx.globalAlpha = ph === 1 ? s.a * 0.5 : s.a * (0.6 + 0.4 * Math.sin(t * 2 + s.x * 30)); ctx.fillStyle = '#fff'; ctx.fillRect(s.x * W, s.y * gy * (ph === 1 ? 0.5 : 1), s.s, s.s) } ctx.globalAlpha = 1 }
  skyDecor(ctx, W, gy, ph, camX, t, sc)
  bg.land()
  if (ph === 2) layer(ctx, W, camX, 0.6, 180 * sc, (x, i) => { // guirnaldas de luces
    ctx.strokeStyle = '#0d1230'; ctx.lineWidth = 3 * sc; ctx.beginPath(); ctx.moveTo(x, base); ctx.lineTo(x, base - 160 * sc); ctx.stroke()
    ctx.lineWidth = 1.2 * sc; ctx.beginPath(); ctx.moveTo(x, base - 155 * sc); ctx.quadraticCurveTo(x + 90 * sc, base - 110 * sc, x + 180 * sc, base - 155 * sc); ctx.stroke()
    for (let k = 1; k < 9; k++) { const u = k / 9, px = x + 180 * sc * u, py = base - 155 * sc + (1 - Math.pow(2 * u - 1, 2)) * 22 * sc, c = (k + i + Math.floor(t * 3)) % 4; circle(ctx, px, py + 3 * sc, 7 * sc, ['rgba(255,90,110,.25)', 'rgba(255,224,102,.25)', 'rgba(125,255,176,.25)', 'rgba(127,211,255,.25)'][c]); circle(ctx, px, py + 3 * sc, 3 * sc, ['#ff5a6e', '#ffe066', '#7dffb0', '#7fd3ff'][c]) }
  })
}

// Meta de cada nivel: el "castillo" donde se esconde la plaza
export function drawCastle(ctx, x, lvl, t, open, name = ['JUNTA', 'TRIBUNAL', 'LA PLAZA'][lvl] || 'META') {
  const wall = ['#f6efe0', '#e3d3b5', '#f7e9b0', '#eef3ef', '#e3c49a'][lvl], dark = ['#d9c9a8', '#bba88a', '#e0c66a', '#c9d4cc', '#b8905e'][lvl]
  ctx.save(); ctx.translate(x, 0)
  ctx.fillStyle = wall; ctx.fillRect(0, -128, 160, 128)
  for (let i = 0; i < 8; i++) ctx.fillRect(i * 20 + 2, -140, 14, 12)
  ctx.fillRect(50, -190, 60, 62); for (let i = 0; i < 4; i++) ctx.fillRect(50 + i * 16 + 1, -202, 10, 12)
  ctx.fillStyle = dark; for (let r = 0; r < 6; r++) for (let c = 0; c < 8; c++) ctx.fillRect(c * 20 + (r % 2 ? 10 : 0), -126 + r * 21, 18, 1.5)
  ctx.fillStyle = '#1c1530'; ctx.beginPath(); ctx.moveTo(58, 0); ctx.lineTo(58, -44); ctx.arc(80, -44, 22, Math.PI, 0); ctx.lineTo(102, 0); ctx.fill()
  if (open) { ctx.fillStyle = 'rgba(255,220,120,.85)'; ctx.beginPath(); ctx.moveTo(58, 0); ctx.lineTo(58, -44); ctx.arc(80, -44, 22, Math.PI, 0); ctx.lineTo(102, 0); ctx.fill() }
  for (let i = 0; i < 12; i++) { // guirnalda con luces bajo las almenas
    const x = 6 + i * 13.5, y = -122 + Math.sin(i * 1.3) * 1.5
    circle(ctx, x, y, 6, '#2a7a3e'); circle(ctx, x + 3, y + 4, 2.2, ['#ff5a6e', '#ffe066', '#7fd3ff'][(i + Math.floor(t * 3)) % 3])
  }
  ctx.strokeStyle = '#2a7a3e'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(80, -72, 10, 0, TAU); ctx.stroke() // corona navideña
  circle(ctx, 80, -62, 3, '#d7263d')
  ctx.fillStyle = '#2b4a8a'; rr(ctx, 14, -112, 132, 22, 5); ctx.fill()
  ctx.fillStyle = '#fff'; ctx.font = 'bold 15px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(name, 80, -100)
  ctx.fillStyle = '#ffe9a8'; ctx.fillRect(66, -176, 28, 26)
  ctx.strokeStyle = '#7a5a2a'; ctx.lineWidth = 2; ctx.strokeRect(66, -176, 28, 26); line(ctx, 80, -176, 80, -150, '#7a5a2a', 2)
  line(ctx, 80, -202, 80, -236, '#555', 2.5)
  const fl = Math.sin(t * 6) * 3
  ctx.fillStyle = lvl === 1 ? '#2fa84f' : '#d7263d'; ctx.beginPath(); ctx.moveTo(80, -236); ctx.quadraticCurveTo(96, -232 + fl, 108, -230); ctx.lineTo(80, -220); ctx.fill()
  if (lvl !== 1) { ctx.fillStyle = '#ffd23f'; ctx.fillRect(80, -231, 22, 4) }
  ctx.restore()
}
export function drawPole(ctx, x, flagY, t) {
  line(ctx, x, 0, x, -290, '#d8dde6', 4)
  circle(ctx, x, -294, 6, '#ffd23f')
  ctx.fillStyle = '#3fcf7a'; ctx.beginPath(); ctx.moveTo(x - 2, flagY); ctx.lineTo(x - 46, flagY + 14 + Math.sin(t * 7) * 2); ctx.lineTo(x - 2, flagY + 28); ctx.fill()
  ctx.fillStyle = '#fff'; ctx.font = 'bold 8px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('APTO', x - 17, flagY + 14)
  ctx.fillStyle = '#7a8899'; ctx.fillRect(x - 12, -8, 24, 8)
}

// Cielo: nubes, alumbrado navideño, palomas, nieve y estrellas fugaces
function cloud(ctx, x, y, s, c) {
  ctx.fillStyle = c; ctx.beginPath()
  ctx.arc(x, y, 16 * s, 0, TAU); ctx.arc(x + 18 * s, y - 8 * s, 20 * s, 0, TAU); ctx.arc(x + 40 * s, y, 15 * s, 0, TAU); ctx.rect(x, y, 40 * s, 15 * s); ctx.fill()
}
function skyDecor(ctx, W, gy, ph, camX, t, sc) {
  if (ph === 0) circle(ctx, W * 0.78, gy * 0.42, 26 * sc, 'rgba(255,246,206,.95)')
  if (ph < 2) {
    const c = ph === 0 ? 'rgba(255,255,255,.75)' : 'rgba(255,190,210,.35)'
    layer(ctx, W, camX + t * 12 * sc, 0.05, 260 * sc, (x, i) => cloud(ctx, x + hash(i) * 80 * sc, gy * (0.22 + hash(i * 5) * 0.35), sc * (0.8 + hash(i * 3) * 0.6), c))
  }
  if (ph === 0) { // alumbrado de Navidad de Sevilla colgado de lado a lado
    layer(ctx, W, camX, 0.25, 230 * sc, (x, i) => {
      const y = gy * 0.22 + (i % 2) * 10 * sc
      ctx.strokeStyle = 'rgba(120,70,40,.5)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 115 * sc, y + 36 * sc, x + 230 * sc, y); ctx.stroke()
      for (let k = 1; k < 10; k++) {
        const u = k / 10, px = x + 230 * sc * u, py = y + (1 - Math.pow(2 * u - 1, 2)) * 18 * sc
        const on = (k + i + Math.floor(t * 4)) % 3 !== 0
        circle(ctx, px, py + 4 * sc, (on ? 3.2 : 2.4) * sc, on ? '#fff3b0' : '#e0b060')
      }
      const cx = x + 115 * sc, cy = y + 30 * sc // estrella central
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(Math.sin(t + i) * 0.15); ctx.fillStyle = '#ffe066'
      ctx.beginPath(); for (let k = 0; k < 10; k++) { const r = (k % 2 ? 4 : 10) * sc, a = -Math.PI / 2 + k * Math.PI / 5; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r) } ctx.fill(); ctx.restore()
    })
  }
  if (ph === 1) { // palomas volando en V
    for (let b = 0; b < 2; b++) {
      const bx = ((t * (40 + b * 15) * sc + b * W * 0.6) % (W + 200 * sc)) - 100 * sc, by = gy * (0.2 + b * 0.15)
      for (let k = 0; k < 5; k++) {
        const ox = bx - Math.abs(k - 2) * 14 * sc, oy = by + Math.abs(k - 2) * 8 * sc, f = Math.sin(t * 10 + k) * 4 * sc
        ctx.strokeStyle = 'rgba(40,20,50,.55)'; ctx.lineWidth = 1.6 * sc; ctx.beginPath(); ctx.moveTo(ox - 6 * sc, oy - f); ctx.quadraticCurveTo(ox, oy + 2 * sc, ox, oy); ctx.quadraticCurveTo(ox, oy + 2 * sc, ox + 6 * sc, oy - f); ctx.stroke()
      }
    }
  }
  if (ph === 2) { // estrella fugaz y nieve
    const k = (t % 6) / 1.2
    if (k < 1) { const sx = W * (0.9 - k * 0.6), sy = gy * (0.1 + k * 0.15); ctx.strokeStyle = `rgba(255,255,255,${1 - k})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + 50 * sc, sy - 14 * sc); ctx.stroke() }
  }
}
export function drawSnow(ctx, W, H, t, sc, n = 60) {
  ctx.fillStyle = 'rgba(255,255,255,.85)'
  for (let i = 0; i < n; i++) {
    const sp = 20 + hash(i) * 40, x = ((hash(i * 7) * W + Math.sin(t * 0.8 + i) * 18 - t * 10) % W + W) % W, y = (hash(i * 13) * H + t * sp) % H
    ctx.beginPath(); ctx.arc(x, y, (1 + hash(i * 3) * 1.8) * Math.min(1.4, sc), 0, TAU); ctx.fill()
  }
}

// Adornos del suelo (por detrás de los bloques), uno distinto por nivel
export function drawProp(ctx, p, t) {
  ctx.save(); ctx.translate(p.x, 0)
  const k = p.k
  if (k === 'farola') { // farola fernandina con lazo
    ctx.fillStyle = '#2b2b33'; ctx.fillRect(-2, -92, 4, 92); ctx.fillRect(-7, -4, 14, 4); ctx.fillRect(-12, -92, 24, 3)
    for (const s of [-1, 1]) { ctx.fillStyle = '#2b2b33'; ctx.fillRect(s * 11 - 1, -104, 3, 12); ctx.fillStyle = 'rgba(255,230,150,.95)'; rr(ctx, s * 11 - 5, -116, 10, 13, 3); ctx.fill() }
    ctx.fillStyle = 'rgba(255,230,150,.18)'; ctx.beginPath(); ctx.arc(0, -108, 26, 0, TAU); ctx.fill()
    ctx.fillStyle = '#d7263d'; ctx.beginPath(); ctx.moveTo(0, -70); ctx.lineTo(-7, -76); ctx.lineTo(-7, -64); ctx.fill(); ctx.beginPath(); ctx.moveTo(0, -70); ctx.lineTo(7, -76); ctx.lineTo(7, -64); ctx.fill(); ctx.fillRect(-1.5, -70, 3, 12)
  } else if (k === 'maceta') { // macetas de geranios
    for (let i = 0; i < 3; i++) { const x = i * 13 - 13; ctx.fillStyle = '#c4622d'; ctx.beginPath(); ctx.moveTo(x - 5, -12); ctx.lineTo(x + 5, -12); ctx.lineTo(x + 4, 0); ctx.lineTo(x - 4, 0); ctx.fill(); circle(ctx, x, -16, 5, '#3f8f4a'); circle(ctx, x - 2, -19, 2.5, i === 1 ? '#ff5a9e' : '#e8333f'); circle(ctx, x + 2.5, -15, 2.5, i === 1 ? '#ff5a9e' : '#e8333f') }
  } else if (k === 'cartel') { // cartel de la Junta
    ctx.fillStyle = '#6b4a2a'; ctx.fillRect(-2, -44, 4, 44)
    ctx.fillStyle = '#1f8a4c'; rr(ctx, -26, -58, 52, 20, 4); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(-26, -50, 52, 4)
    ctx.fillStyle = '#fff'; ctx.font = 'bold 7px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(p.txt || 'OPOSICIONES →', 0, -42.5 - 12)
  } else if (k === 'antorcha') {
    ctx.fillStyle = '#5a4030'; ctx.fillRect(-2, -54, 4, 54); ctx.fillStyle = '#7a5a3a'; rr(ctx, -5, -60, 10, 8, 2); ctx.fill()
    const f = Math.sin(t * 20 + p.x) * 2
    ctx.fillStyle = 'rgba(255,170,60,.25)'; ctx.beginPath(); ctx.arc(0, -68, 20, 0, TAU); ctx.fill()
    ctx.fillStyle = '#ff8a1f'; ctx.beginPath(); ctx.moveTo(-6, -60); ctx.quadraticCurveTo(-6 + f, -74, 0, -82 + f); ctx.quadraticCurveTo(6 - f, -72, 6, -60); ctx.fill()
    ctx.fillStyle = '#ffe066'; ctx.beginPath(); ctx.moveTo(-3, -60); ctx.quadraticCurveTo(-2, -68, 0, -73 - f); ctx.quadraticCurveTo(3, -67, 3, -60); ctx.fill()
  } else if (k === 'anfora') {
    ctx.fillStyle = '#b8643a'; ctx.beginPath(); ctx.ellipse(0, -14, 9, 13, 0, 0, TAU); ctx.fill(); ctx.fillRect(-4, -32, 8, 8); ctx.fillRect(-2, -3, 4, 3)
    ctx.strokeStyle = '#b8643a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(-6, -25, 4, Math.PI * 0.5, Math.PI * 1.5); ctx.stroke(); ctx.beginPath(); ctx.arc(6, -25, 4, -Math.PI * 0.5, Math.PI * 0.5); ctx.stroke()
    ctx.fillStyle = '#2a1a10'; ctx.fillRect(-9, -16, 18, 2.5)
  } else if (k === 'busto') { // busto romano con corona de laurel
    ctx.fillStyle = '#d9cdb5'; ctx.fillRect(-9, -26, 18, 26); ctx.fillRect(-12, -28, 24, 4); ctx.fillRect(-12, -2, 24, 2)
    ell(ctx, 0, -36, 10, 7, '#e9e0cc'); circle(ctx, 0, -46, 8, '#e9e0cc')
    ctx.strokeStyle = '#4f8a3a'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(0, -47, 8, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke()
    circle(ctx, -3, -46, 1, '#9a8f7a'); circle(ctx, 3, -46, 1, '#9a8f7a')
  } else if (k === 'pergamino') { // cartel de historia
    ctx.fillStyle = '#6b4a2a'; ctx.fillRect(-2, -40, 4, 40)
    ctx.fillStyle = '#f3e3b8'; rr(ctx, -24, -58, 48, 20, 3); ctx.fill(); ell(ctx, -24, -48, 3, 10, '#d9c08a'); ell(ctx, 24, -48, 3, 10, '#d9c08a')
    ctx.fillStyle = '#7a1a1a'; ctx.font = 'bold 7px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(p.txt || 'TEMA 1', 0, -48)
  } else if (k === 'arbolito') { // árbol de Navidad con luces
    ctx.fillStyle = '#6b4a2a'; ctx.fillRect(-3, -8, 6, 8)
    for (let i = 0; i < 3; i++) { ctx.fillStyle = ['#1f6b3a', '#24804a', '#2a9455'][i]; ctx.beginPath(); ctx.moveTo(0, -60 + i * 14); ctx.lineTo(-20 + i * 3, -14 - (2 - i) * 12 + 4); ctx.lineTo(20 - i * 3, -14 - (2 - i) * 12 + 4); ctx.fill() }
    for (let i = 0; i < 7; i++) circle(ctx, Math.sin(i * 2.3) * (6 + i * 1.6), -50 + i * 6, 2, ['#ff5a6e', '#ffe066', '#7fd3ff'][(i + Math.floor(t * 3)) % 3])
    ctx.fillStyle = '#ffe066'; ctx.beginPath(); for (let k2 = 0; k2 < 10; k2++) { const r = k2 % 2 ? 2.5 : 6, a = -Math.PI / 2 + k2 * Math.PI / 5; ctx.lineTo(Math.cos(a) * r, -62 + Math.sin(a) * r) } ctx.fill()
    ctx.fillStyle = '#fff'; ell(ctx, -16, -14, 6, 2.5, '#fff'); ell(ctx, 14, -26, 5, 2, '#fff')
  } else if (k === 'muneco') { // muñeco de nieve con gorro de elfo
    circle(ctx, 0, -12, 12, '#fff'); circle(ctx, 0, -31, 9, '#fff')
    circle(ctx, -3, -33, 1.4, '#222'); circle(ctx, 3, -33, 1.4, '#222'); ctx.fillStyle = '#ff8a1f'; ctx.beginPath(); ctx.moveTo(0, -30); ctx.lineTo(9, -29); ctx.lineTo(0, -28); ctx.fill()
    ctx.fillStyle = '#d7263d'; ctx.fillRect(-9, -25, 18, 3.5); ctx.fillRect(4, -25, 3.5, 10)
    ctx.fillStyle = '#2fa84f'; ctx.beginPath(); ctx.moveTo(-8, -38); ctx.lineTo(8, -38); ctx.lineTo(12, -50); ctx.fill(); circle(ctx, 12, -50, 2.5, '#fff')
    line(ctx, -10, -18, -20, -26, '#6b4a2a', 2); line(ctx, 10, -18, 20, -26, '#6b4a2a', 2)
  } else if (k === 'regalos') {
    const box = (x, w, h, c, r) => { ctx.fillStyle = c; ctx.fillRect(x, -h, w, h); ctx.fillStyle = r; ctx.fillRect(x + w / 2 - 1.5, -h, 3, h); ctx.fillRect(x, -h * 0.55, w, 3); circle(ctx, x + w / 2 - 3, -h - 2, 3, r); circle(ctx, x + w / 2 + 3, -h - 2, 3, r) }
    box(-18, 16, 14, '#7fd3ff', '#d7263d'); box(-2, 18, 20, '#ff5a6e', '#ffe066'); box(-10, 12, 10, '#7dffb0', '#b06bff')
  } else if (k === 'archivador') { // archivador metálico con un cajón abierto
    ctx.fillStyle = '#8a98a6'; ctx.fillRect(-12, -52, 24, 52); ctx.fillStyle = '#a8b6c2'; for (let i = 0; i < 3; i++) ctx.fillRect(-10, -50 + i * 17, 20, 14)
    ctx.fillStyle = '#5a6672'; for (let i = 0; i < 3; i++) ctx.fillRect(-4, -44 + i * 17, 8, 2)
    ctx.fillStyle = '#f3e3b8'; ctx.fillRect(-9, -60, 18, 8); ctx.fillStyle = '#1f8a4c'; ctx.fillRect(-9, -60, 4, 8)
  } else if (k === 'fuente') { // fuente de agua de oficina
    ctx.fillStyle = '#d8dee4'; ctx.fillRect(-9, -34, 18, 34); ctx.fillStyle = 'rgba(127,200,255,.75)'; rr(ctx, -8, -56, 16, 22, 5); ctx.fill()
    ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fillRect(-5, -53, 3, 15); circle(ctx, -3, -40 - ((t * 0.7 + p.x) % 1) * 12, 1.4, 'rgba(255,255,255,.8)')
    ctx.fillStyle = '#3f7fb5'; ctx.fillRect(-3, -28, 6, 4)
  } else if (k === 'turno') { // dispensador de turnos
    ctx.fillStyle = '#555'; ctx.fillRect(-2, -40, 4, 40); ctx.fillStyle = '#d7263d'; rr(ctx, -10, -58, 20, 20, 4); ctx.fill()
    ctx.fillStyle = '#fff'; ctx.font = 'bold 6px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('TURNO', 0, -52); ctx.fillText('047', 0, -44)
    ctx.fillStyle = '#fff'; ctx.fillRect(-4, -38, 8, 6 + Math.sin(t * 2 + p.x) * 1.5)
  } else if (k === 'globo') { // bola del mundo antigua
    ctx.fillStyle = '#6b3f22'; ctx.fillRect(-2, -22, 4, 22); ctx.fillRect(-12, -3, 24, 3)
    circle(ctx, 0, -38, 15, '#d9c08a'); ctx.fillStyle = '#8a6a3a'; ctx.beginPath(); ctx.ellipse(-4 + Math.sin(t * 0.5) * 3, -40, 6, 8, 0.3, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(6, -33, 4, 5, 0, 0, TAU); ctx.fill()
    ctx.strokeStyle = '#c9952e'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, -38, 17, -1.3, 2.2); ctx.stroke()
  } else if (k === 'atril') { // atril con un códice abierto
    ctx.fillStyle = '#5a3420'; ctx.fillRect(-2, -36, 4, 36); ctx.fillRect(-10, -3, 20, 3)
    ctx.save(); ctx.translate(0, -40); ctx.rotate(-0.25); ctx.fillStyle = '#7a1a1a'; ctx.fillRect(-16, -2, 32, 5); ctx.fillStyle = '#f6ecd2'; ctx.fillRect(-15, -5, 14, 5); ctx.fillRect(1, -5, 14, 5); ctx.restore()
  } else if (k === 'legajos') { // cajas de legajos
    for (const [x, y, w] of [[-16, 0, 20], [4, 0, 18], [-8, -14, 20]]) { ctx.fillStyle = '#c9a46a'; ctx.fillRect(x, y - 14, w, 14); ctx.fillStyle = '#f6ecd2'; ctx.fillRect(x + 4, y - 10, w - 8, 5); ctx.fillStyle = '#7a1a1a'; ctx.fillRect(x + 5, y - 9, w - 10, 1.2) }
  } else if (k === 'lampara') { // lámpara de pie
    ctx.fillStyle = '#3a2a1a'; ctx.fillRect(-1.5, -70, 3, 70); ctx.fillRect(-9, -3, 18, 3)
    ctx.fillStyle = 'rgba(255,220,150,.2)'; ctx.beginPath(); ctx.arc(0, -76, 24, 0, TAU); ctx.fill()
    ctx.fillStyle = '#c9952e'; ctx.beginPath(); ctx.moveTo(-10, -70); ctx.lineTo(10, -70); ctx.lineTo(6, -84); ctx.lineTo(-6, -84); ctx.fill()
  }
  ctx.restore()
}

// Imagen del pergamino para la portada (data URL, para no usar SVG en línea)
let ICON = null
export function plazaIcon() {
  if (ICON) return ICON
  try {
    const c = document.createElement('canvas'); c.width = 200; c.height = 200
    const ctx = c.getContext('2d'); drawPlaza(ctx, 100, 104, 0.3, 4.2)
    ICON = c.toDataURL()
  } catch { ICON = '' }
  return ICON
}

// El becario (secuaz del malo misterioso): elfo verde de media jornada, gorro rojo y su acreditación.
// (x, y) = pies; st: { face, mood: 'angry'|'dizzy'|'cry'|'smug', windup, t }
export function drawBecario(ctx, x, y, t, st = {}) {
  const f = st.face || -1, mood = st.mood || 'smug'
  ctx.save(); ctx.translate(x, y)
  if (st.windup) ctx.translate(Math.sin(t * 60) * 1.6, 0)
  ctx.scale(-f, 1) // dibujado mirando a la izquierda
  const run = st.run ? Math.sin(t * 16) : 0
  // piernas y zapatos con cascabel
  for (const [s, a] of [[-1, run], [1, -run]]) { line(ctx, s * 7, -18, s * 7 + a * 8, -3, '#1d3f50', 7); ell(ctx, s * 7 + a * 8 - 4, -2, 7, 3.5, '#6d1220'); circle(ctx, s * 7 + a * 8 - 10, -5, 2, '#c9952e') }
  // abrigo
  ctx.fillStyle = '#12283a'; ctx.beginPath(); ctx.moveTo(-15, -46); ctx.quadraticCurveTo(-24, -30, -21, -14); ctx.lineTo(21, -14); ctx.quadraticCurveTo(24, -30, 15, -46); ctx.closePath(); ctx.fill()
  ctx.fillStyle = '#2a5568'; ctx.fillRect(-2, -46, 4, 32)
  ctx.fillStyle = '#2d0c14'; ctx.fillRect(-19, -22, 38, 5); ctx.fillStyle = '#8a6a24'; ctx.fillRect(-3.5, -23, 7, 7)
  // acreditación de BECARIO
  line(ctx, -7, -46, -2, -32, '#c81d2e', 1.4); line(ctx, 7, -46, 2, -32, '#c81d2e', 1.4)
  ctx.fillStyle = '#fff'; rr(ctx, -8, -33, 16, 10, 2); ctx.fill()
  ctx.fillStyle = '#123'; ctx.font = 'bold 3.6px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('BECARIO', 0, -29.5); ctx.fillStyle = '#c81d2e'; ctx.fillText('½ JORNADA', 0, -25.5)
  // brazo con el taco de fotocopias
  const arm = st.throwing ? -1.6 : -0.3 + Math.sin(t * 3) * 0.15
  ctx.save(); ctx.translate(-14, -42); ctx.rotate(arm); line(ctx, 0, 0, 0, 14, '#12283a', 6); circle(ctx, 0, 16, 3.5, '#4f8a68')
  ctx.fillStyle = '#fff'; ctx.fillRect(-7, 14, 12, 8); ctx.strokeStyle = '#aab'; ctx.lineWidth = 0.6; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-7, 16 + i * 2); ctx.lineTo(5, 16 + i * 2); ctx.stroke() }
  ctx.restore()
  line(ctx, 14, -42, 17, -27, '#12283a', 6); circle(ctx, 17, -25, 3.5, '#4f8a68')
  // cabeza: orejas puntiagudas y cara verde
  const hy = -64 + Math.sin(t * 2.1) * 1
  ctx.fillStyle = '#3d7558'
  for (const d of [-1, 1]) { ctx.beginPath(); ctx.moveTo(d * 15, hy - 4); ctx.quadraticCurveTo(d * 27, hy - 15, d * 33, hy - 12 + (mood === 'dizzy' ? 5 : 0)); ctx.quadraticCurveTo(d * 27, hy + 1, d * 15, hy + 5); ctx.fill() }
  ell(ctx, 0, hy, 19, 17, '#4f8a68'); ell(ctx, -5, hy - 6, 9, 6, 'rgba(255,255,255,.12)')
  // gorro rojo con banda y pompón dorado
  const pt = Math.sin(t * 2.3) * 2
  ctx.fillStyle = '#b3263a'; ctx.beginPath(); ctx.moveTo(-20, hy - 8); ctx.quadraticCurveTo(-14, hy - 36, 4, hy - 42); ctx.quadraticCurveTo(19, hy - 43, 26, hy - 28 + pt); ctx.quadraticCurveTo(16, hy - 33, 12, hy - 28); ctx.quadraticCurveTo(19, hy - 18, 20, hy - 8); ctx.closePath(); ctx.fill()
  ctx.fillStyle = '#7f8fb8'; rr(ctx, -22, hy - 13, 44, 8, 4); ctx.fill()
  circle(ctx, 27, -24 + hy + pt - 4 + 0, 3.2, '#c9952e')
  // ojos
  if (mood === 'dizzy') {
    for (const d of [-1, 1]) { ctx.strokeStyle = '#0a0a12'; ctx.lineWidth = 1.4; ctx.beginPath(); for (let a = 0; a < 12; a += 0.4) ctx.lineTo(d * 7 + Math.cos(a + t * 8) * a * 0.45, hy + 1 + Math.sin(a + t * 8) * a * 0.45); ctx.stroke() }
    for (let i = 0; i < 3; i++) { const a = t * 4 + i * 2.1; ctx.fillStyle = '#ffe066'; ctx.font = '8px system-ui'; ctx.textAlign = 'center'; ctx.fillText('★', Math.cos(a) * 20, hy - 30 + Math.sin(a) * 4) }
  } else {
    for (const d of [-1, 1]) { ell(ctx, d * 7, hy + 1, 5, 6, '#fffdf2'); circle(ctx, d * 7 - 1.5, hy + 2, 2.2, '#0a0a12'); circle(ctx, d * 7 - 0.6, hy + 1, 0.8, '#fff') }
    if (mood === 'angry') { line(ctx, -12, hy - 7, -3, hy - 4, '#12271f', 2); line(ctx, 12, hy - 7, 3, hy - 4, '#12271f', 2) }
    if (mood === 'cry') for (const d of [-1, 1]) { const k = (t * 1.5) % 1; ell(ctx, d * 9, hy + 6 + k * 10, 1.6, 2.4, '#8fd3ff') }
  }
  ell(ctx, 0, hy + 5, 3, 2.4, '#5f9a78')
  // boca
  if (mood === 'cry' || mood === 'dizzy') { ctx.strokeStyle = '#0a1410'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(0, hy + 13, 4, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke() }
  else if (mood === 'angry') { ell(ctx, 0, hy + 11, 4, 2.6, '#0a1410'); ctx.fillStyle = '#fff'; ctx.fillRect(-3, hy + 9, 6, 1.2) }
  else { ctx.strokeStyle = '#0a1410'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(-5, hy + 10); ctx.quadraticCurveTo(1, hy + 14, 6, hy + 9); ctx.stroke() }
  ctx.restore()
  if (st.windup) { ctx.fillStyle = '#ff3b5c'; ctx.font = 'bold 22px system-ui'; ctx.textAlign = 'center'; ctx.fillText('!', x, y - 118) }
}

// Jaula colgante donde el becario tiene encerrada la plaza
export function drawCage(ctx, x, y, t, open = 0) {
  line(ctx, x, y - 34, x, y - 300, '#6b6b7a', 1.5)
  ctx.strokeStyle = '#c9a23a'; ctx.lineWidth = 2
  ctx.beginPath(); ctx.ellipse(x, y - 26, 26, 8, 0, Math.PI, 0); ctx.stroke()
  for (let i = -2; i <= 2; i++) { if (open && i > 0) continue; ctx.beginPath(); ctx.moveTo(x + i * 11, y - 28 + Math.abs(i) * 1.5); ctx.lineTo(x + i * 11, y + 24); ctx.stroke() }
  ctx.fillStyle = '#9a7a22'; rr(ctx, x - 28, y + 22, 56, 6, 3); ctx.fill()
  if (open) { ctx.save(); ctx.translate(x + 26, y + 24); ctx.rotate(-open * 1.6); for (let i = 0; i < 2; i++) { ctx.beginPath(); ctx.moveTo(-i * 11 - 4, 0); ctx.lineTo(-i * 11 - 4, -50); ctx.stroke() } ctx.restore() }
}

// Onda de choque del salto del becario
export function drawWave(ctx, x, t) {
  ctx.fillStyle = 'rgba(255,255,255,.85)'
  ctx.beginPath(); ctx.moveTo(x - 14, 0); ctx.quadraticCurveTo(x, -26 - Math.sin(t * 30) * 3, x + 14, 0); ctx.fill()
  ctx.fillStyle = 'rgba(127,211,255,.5)'; ctx.beginPath(); ctx.moveTo(x - 20, 0); ctx.quadraticCurveTo(x, -14, x + 20, 0); ctx.fill()
}

// Sello gigante de la Junta: baja de golpe. (x = centro, y = borde de abajo del sello)
export function drawSello(ctx, x, y, t, warn) {
  ctx.save(); ctx.translate(x + (warn ? Math.sin(t * 70) * 1.5 : 0), y)
  line(ctx, 0, -60, 0, -420, '#6b6b7a', 3)
  ctx.fillStyle = '#7a4a2a'; rr(ctx, -9, -64, 18, 26, 6); ctx.fill(); circle(ctx, 0, -66, 11, '#8f5a34'); circle(ctx, -3, -69, 4, 'rgba(255,255,255,.2)')
  ctx.fillStyle = '#5a3420'; ctx.fillRect(-26, -40, 52, 26); ctx.fillStyle = '#7a4a2a'; ctx.fillRect(-26, -40, 52, 5)
  ctx.fillStyle = '#c81d2e'; ctx.fillRect(-28, -14, 56, 14); ctx.fillStyle = '#ff6b6b'; ctx.fillRect(-28, -14, 56, 3)
  ctx.fillStyle = '#fff'; ctx.font = 'bold 8px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('DENEGADO', 0, -27)
  if (warn) { ctx.fillStyle = '#ff3b5c'; ctx.font = 'bold 16px system-ui'; ctx.fillText('!', 34, -40) }
  ctx.restore()
}
export function drawSelloMark(ctx, x, a) {
  ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = '#c81d2e'; ctx.lineWidth = 2; ctx.strokeRect(x - 26, -7, 52, 6)
  ctx.fillStyle = '#c81d2e'; ctx.font = 'bold 6px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('DENEGADO', x, -4); ctx.restore()
}
// Tomo enorme que cae de la estantería (x = centro, y = borde de abajo); sombra en el suelo mientras avisa
export function drawTomo(ctx, x, y, t, c = '#7a1a1a') {
  ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 9 + x) * 0.08)
  ctx.fillStyle = c; rr(ctx, -20, -26, 40, 26, 3); ctx.fill(); ctx.fillStyle = '#f6ecd2'; ctx.fillRect(-17, -5, 34, 4)
  ctx.fillStyle = '#c9952e'; ctx.fillRect(-20, -20, 40, 2); ctx.fillRect(-20, -10, 40, 2); ctx.font = 'bold 6px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('TOMO I', 0, -15)
  ctx.restore()
}
export function drawShadow(ctx, x, w, a) { w = Math.max(1, w); ctx.fillStyle = `rgba(0,0,0,${a})`; ctx.beginPath(); ctx.ellipse(x, -1, w, 4, 0, 0, TAU); ctx.fill() }
// Fotocopia que cae planeando y grapa disparada por la grapadora
export function drawPaper(ctx, x, y, t) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 6 + x) * 0.5)
  ctx.fillStyle = '#fff'; ctx.fillRect(-9, -11, 18, 22); ctx.fillStyle = '#9aa'; for (let i = 0; i < 5; i++) ctx.fillRect(-6, -7 + i * 4, 12 - (i % 2) * 4, 1.2)
  ctx.strokeStyle = '#ccd'; ctx.lineWidth = 0.8; ctx.strokeRect(-9, -11, 18, 22); ctx.restore()
}
export function drawStaple(ctx, x, y, d) {
  ctx.strokeStyle = '#d8dee6'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(x - 7 * d, y - 4); ctx.lineTo(x + 6 * d, y - 4); ctx.lineTo(x + 6 * d, y + 4); ctx.lineTo(x - 7 * d, y + 4); ctx.stroke()
  ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 10 * d, y); ctx.lineTo(x - 22 * d, y); ctx.stroke()
}
// Carpeta de anillas que el becario se pone de casco
export function drawHelmet(ctx, x, y, t, crack) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(-0.12 + Math.sin(t * 3) * 0.04)
  ctx.fillStyle = '#1f6bb5'; rr(ctx, -24, -10, 48, 14, 3); ctx.fill(); ctx.fillStyle = '#3f8ad5'; ctx.fillRect(-24, -10, 48, 4)
  ctx.fillStyle = '#d8dee6'; for (const u of [-10, 0, 10]) { ctx.beginPath(); ctx.arc(u, -1, 2.4, 0, TAU); ctx.fill() }
  ctx.fillStyle = '#fff'; ctx.fillRect(10, -7, 11, 7); ctx.fillStyle = '#123'; ctx.font = 'bold 4px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('EPI', 15.5, -3.5)
  if (crack) { ctx.strokeStyle = '#111'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-14, -10); ctx.lineTo(-10, -3); ctx.lineTo(-14, 3); ctx.stroke() }
  ctx.restore()
}
