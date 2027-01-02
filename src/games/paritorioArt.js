// Dibujos (canvas) del Paritorio de Cristina: chibis, bebés, incubadoras, monitor y sala.
// Sin fotos: personajes por rasgos, al estilo de Las 12 uvas.

export const LINE = '#5a3a2a'
export const SKIN = '#ffd9be'
export function rr(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2)
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath()
}
import { miguelCanvas } from './miguelArt'
const circ = (ctx, x, y, r) => { ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.fill() }

// ---------- cabeza chibi genérica (centro 0,0; radio r) ----------
// o: { skin, hair, style: long|bob|bun|braid|curly|pony|short|none, acc: [..], eyes, mouth, sweat, tear, blush }
export function drawHead(ctx, x, y, r, o) {
  const hair = o.hair || '#3b2618', skin = o.skin || SKIN, acc = o.acc || []
  ctx.save(); ctx.translate(x, y)
  if (o.rot) ctx.rotate(o.rot)
  if (o.face === 'miguel') {
    const c = miguelCanvas({ x: 'dizzy', squeeze: 'hurt', wide: 'oops', happy: 'happy' }[o.eyes] || 'idle')
    if (c) { ctx.drawImage(c, -r * 1.75, -r * 1.8, r * 3.5, r * 3.5); for (const a of acc) drawAcc(ctx, r, a, hair, o); ctx.restore(); return }
  }
  // pelo de atrás
  ctx.fillStyle = hair
  if (o.style === 'long') { rr(ctx, -r * 1.12, -r * 0.55, r * 2.24, r * 2.05, r * 0.55); ctx.fill() }
  if (o.style === 'wavy') { rr(ctx, -r * 1.05, -r * 0.6, r * 2.1, r * 1.95, r * 0.5); ctx.fill(); for (const s of [-1, 1]) for (let k = 0; k < 5; k++) circ(ctx, s * r * (1.0 + (k % 2) * 0.1), -r * 0.35 + k * r * 0.38, r * 0.27) }
  if (o.style === 'bob') { rr(ctx, -r * 1.12, -r * 0.55, r * 2.24, r * 1.45, r * 0.5); ctx.fill() }
  if (o.style === 'bun') circ(ctx, 0, -r * 1.05, r * 0.42)
  if (o.style === 'pony') { ctx.beginPath(); ctx.moveTo(r * 0.7, -r * 0.7); ctx.quadraticCurveTo(r * 1.7, -r * 0.4, r * 1.25, r * 1.2); ctx.quadraticCurveTo(r * 1.0, r * 0.3, r * 0.6, -r * 0.2); ctx.fill() }
  if (o.style === 'curly') for (let k = 0; k < 11; k++) { const a = Math.PI * (0.9 + k * 0.12); circ(ctx, Math.cos(a) * r * 1.02, Math.sin(a) * r * 0.98 + r * 0.15, r * 0.32) }
  if (o.style === 'braid') {
    rr(ctx, -r * 1.08, -r * 0.55, r * 2.16, r * 1.2, r * 0.5); ctx.fill()
    for (let k = 0; k < 4; k++) circ(ctx, r * (0.95 - k * 0.04), r * (0.75 + k * 0.32), r * (0.22 - k * 0.02))
  }
  // cara
  ctx.beginPath(); ctx.ellipse(0, 0, r * 1.04, r * 0.98, 0, 0, 6.2832)
  ctx.lineWidth = Math.max(1.5, r * 0.08); ctx.strokeStyle = LINE; ctx.stroke(); ctx.fillStyle = skin; ctx.fill()
  // pelo delantero
  ctx.fillStyle = hair
  if (o.style === 'short') {
    ctx.beginPath(); ctx.moveTo(-r * 1.02, -r * 0.05); ctx.bezierCurveTo(-r * 1.1, -r * 1.1, r * 1.1, -r * 1.2, r * 1.03, -r * 0.05)
    ctx.quadraticCurveTo(r * 0.75, -r * 0.3, r * 0.5, -r * 0.48); ctx.quadraticCurveTo(r * 0.25, -r * 0.3, 0, -r * 0.52)
    ctx.quadraticCurveTo(-r * 0.3, -r * 0.32, -r * 0.55, -r * 0.48); ctx.quadraticCurveTo(-r * 0.8, -r * 0.3, -r * 1.02, -r * 0.05); ctx.fill()
  } else if (o.style !== 'none' && o.style !== 'capped') {
    ctx.beginPath(); ctx.moveTo(-r * 1.05, r * 0.15); ctx.bezierCurveTo(-r * 1.2, -r * 1.42, r * 1.2, -r * 1.45, r * 1.05, r * 0.2)
    ctx.quadraticCurveTo(r * 0.85, -r * 0.45, r * 0.1, -r * 0.5); ctx.quadraticCurveTo(-r * 0.55, -r * 0.45, -r * 0.8, -r * 0.1); ctx.closePath(); ctx.fill()
    if (o.style === 'wavy') for (let k = 0; k < 6; k++) circ(ctx, -r * 0.82 + k * r * 0.33, -r * (0.42 + Math.sin(k / 5 * Math.PI) * 0.16), r * 0.19)
    if (o.style === 'curly') for (let k = 0; k < 5; k++) circ(ctx, -r * 0.7 + k * r * 0.35, -r * 0.62 - (k % 2) * r * 0.08, r * 0.2)
  }
  // ojos
  const ex = r * 0.38, ey = r * 0.06, ink = '#2a1a14'
  ctx.fillStyle = ink; ctx.strokeStyle = ink; ctx.lineWidth = Math.max(1.6, r * 0.09); ctx.lineCap = 'round'
  for (const s of [-1, 1]) {
    const X = s * ex
    const e = o.eyes || 'open'
    ctx.beginPath()
    if (e === 'squeeze') { ctx.moveTo(X - s * r * 0.13, ey - r * 0.11); ctx.lineTo(X + s * r * 0.05, ey); ctx.lineTo(X - s * r * 0.13, ey + r * 0.11); ctx.stroke() }
    else if (e === 'happy') { ctx.arc(X, ey + r * 0.07, r * 0.12, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke() }
    else if (e === 'closed') { ctx.arc(X, ey - r * 0.02, r * 0.12, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke() }
    else if (e === 'x') { ctx.moveTo(X - r * 0.1, ey - r * 0.1); ctx.lineTo(X + r * 0.1, ey + r * 0.1); ctx.moveTo(X + r * 0.1, ey - r * 0.1); ctx.lineTo(X - r * 0.1, ey + r * 0.1); ctx.stroke() }
    else if (e === 'angry') {
      ctx.ellipse(X, ey + r * 0.03, r * 0.11, r * 0.13, 0, 0, 6.2832); ctx.fill()
      ctx.beginPath(); ctx.moveTo(X - s * r * 0.2, ey - r * 0.28); ctx.lineTo(X + s * r * 0.12, ey - r * 0.14); ctx.stroke()
    } else {
      const k = e === 'wide' ? 1.25 : 1
      ctx.ellipse(X, ey, r * 0.13 * k, r * 0.17 * k, 0, 0, 6.2832); ctx.fill()
      ctx.fillStyle = '#fff'; circ(ctx, X - r * 0.04, ey - r * 0.06, r * 0.05); ctx.fillStyle = ink
    }
  }
  // coloretes
  if (o.blush !== false) {
    ctx.fillStyle = o.red ? 'rgba(255,70,90,.6)' : 'rgba(255,120,140,.45)'
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * r * 0.6, r * 0.32, r * 0.16, r * 0.1, 0, 0, 6.2832); ctx.fill() }
  }
  // boca
  const my = r * 0.47, m = o.mouth || 'smile'
  ctx.lineWidth = Math.max(1.5, r * 0.08)
  if (m === 'open' || m === 'cry') {
    const k = m === 'cry' ? 1.3 : 1
    ctx.fillStyle = '#6b1a22'; ctx.beginPath(); ctx.ellipse(0, my, r * 0.16 * k, r * 0.17 * k, 0, 0, 6.2832); ctx.fill()
    ctx.fillStyle = '#ff8a9a'; ctx.beginPath(); ctx.ellipse(0, my + r * 0.08 * k, r * 0.09, r * 0.05, 0, 0, 6.2832); ctx.fill()
  } else if (m === 'grit') {
    ctx.fillStyle = '#fff'; rr(ctx, -r * 0.22, my - r * 0.08, r * 0.44, r * 0.18, r * 0.06); ctx.fill(); ctx.strokeStyle = '#6b1a22'; ctx.stroke()
    ctx.beginPath(); ctx.moveTo(-r * 0.22, my + r * 0.01); ctx.lineTo(r * 0.22, my + r * 0.01); ctx.stroke()
  } else if (m === 'big') {
    ctx.fillStyle = '#6b1a22'; ctx.beginPath(); ctx.moveTo(-r * 0.22, my - r * 0.06); ctx.quadraticCurveTo(0, my + r * 0.38, r * 0.22, my - r * 0.06); ctx.closePath(); ctx.fill()
  } else if (m === 'flat') { ctx.strokeStyle = '#6b1a22'; ctx.beginPath(); ctx.moveTo(-r * 0.12, my); ctx.lineTo(r * 0.12, my); ctx.stroke() }
  else if (m === 'sad') { ctx.strokeStyle = '#6b1a22'; ctx.beginPath(); ctx.arc(0, my + r * 0.12, r * 0.13, Math.PI * 1.2, Math.PI * 1.8); ctx.stroke() }
  else { ctx.strokeStyle = '#6b1a22'; ctx.beginPath(); ctx.arc(0, my - r * 0.08, r * 0.14, 0.3, Math.PI - 0.3); ctx.stroke() }
  // sudor / lágrimas
  if (o.sweat) { ctx.fillStyle = '#9fdcff'; ctx.beginPath(); ctx.moveTo(r * 0.85, -r * 0.45); ctx.quadraticCurveTo(r * 0.68, -r * 0.15, r * 0.85, -r * 0.1); ctx.quadraticCurveTo(r * 1.02, -r * 0.15, r * 0.85, -r * 0.45); ctx.fill() }
  if (o.tear) { ctx.fillStyle = 'rgba(120,200,255,.9)'; for (const s of [-1, 1]) { const ty = ey + r * 0.2 + ((o.now || 0) / 6 % (r * 0.5)); circ(ctx, s * (ex + r * 0.1), ty, r * 0.07) } }
  // complementos
  for (const a of acc) drawAcc(ctx, r, a, hair, o)
  ctx.restore()
}

function drawAcc(ctx, r, a, hair, o) {
  const now = o.now || 0
  ctx.save()
  if (a === 'shell') { // concha de sirena
    ctx.translate(-r * 0.72, -r * 0.62); ctx.fillStyle = '#b06bff'
    ctx.beginPath(); ctx.moveTo(0, r * 0.12); ctx.arc(0, r * 0.12, r * 0.26, Math.PI, 0); ctx.closePath(); ctx.fill()
    ctx.strokeStyle = '#7b3fc8'; ctx.lineWidth = 1.2; for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(0, r * 0.12); ctx.lineTo(k * r * 0.1, -r * 0.1); ctx.stroke() }
  } else if (a === 'tiara') {
    ctx.fillStyle = '#f4c430'; ctx.beginPath(); ctx.moveTo(-r * 0.45, -r * 0.74)
    for (let k = 0; k <= 4; k++) { ctx.lineTo(-r * 0.45 + k * r * 0.225, -r * (k % 2 ? 1.08 : 0.94)); ctx.lineTo(-r * 0.45 + (k + 0.5) * r * 0.225, -r * 0.8) }
    ctx.lineTo(r * 0.45, -r * 0.74); ctx.closePath(); ctx.fill()
    ctx.fillStyle = '#4fc3ff'; circ(ctx, 0, -r * 0.9, r * 0.07)
  } else if (a === 'bow' || a === 'bowred' || a === 'bowpink') {
    const c = a === 'bowred' ? '#e0283a' : a === 'bowpink' ? '#ff6fa8' : '#f4c430'
    ctx.translate(r * 0.55, -r * 0.85); ctx.rotate(0.3); ctx.fillStyle = c
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-r * 0.36, -r * 0.2); ctx.lineTo(-r * 0.36, r * 0.2); ctx.closePath(); ctx.moveTo(0, 0); ctx.lineTo(r * 0.36, -r * 0.2); ctx.lineTo(r * 0.36, r * 0.2); ctx.closePath(); ctx.fill()
    ctx.fillStyle = 'rgba(0,0,0,.18)'; circ(ctx, 0, 0, r * 0.1); ctx.fillStyle = c; circ(ctx, 0, 0, r * 0.08)
  } else if (a === 'band') {
    ctx.strokeStyle = '#19b5a5'; ctx.lineWidth = r * 0.14; ctx.beginPath(); ctx.arc(0, r * 0.1, r * 0.98, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke()
    ctx.fillStyle = '#ffd34d'; circ(ctx, 0, -r * 0.88, r * 0.1)
  } else if (a === 'flower' || a === 'flowerred') {
    ctx.translate(r * 0.78, -r * 0.5); ctx.fillStyle = a === 'flowerred' ? '#ff4d5e' : '#ff8fc7'
    for (let k = 0; k < 5; k++) { const an = k / 5 * 6.2832; circ(ctx, Math.cos(an) * r * 0.14, Math.sin(an) * r * 0.14, r * 0.13) }
    ctx.fillStyle = '#ffe066'; circ(ctx, 0, 0, r * 0.09)
  } else if (a === 'lily') {
    ctx.translate(r * 0.78, -r * 0.55); ctx.fillStyle = '#6fd47a'; ctx.beginPath(); ctx.ellipse(0, 0, r * 0.26, r * 0.12, -0.5, 0, 6.2832); ctx.fill()
    ctx.fillStyle = '#ffb0d8'; circ(ctx, r * 0.05, -r * 0.06, r * 0.1)
  } else if (a === 'snow') {
    ctx.translate(-r * 0.7, -r * 0.55); ctx.strokeStyle = '#bfeaff'; ctx.lineWidth = r * 0.07
    for (let k = 0; k < 3; k++) { ctx.rotate(Math.PI / 3); ctx.beginPath(); ctx.moveTo(-r * 0.2, 0); ctx.lineTo(r * 0.2, 0); ctx.stroke() }
  } else if (a === 'glasses') {
    ctx.strokeStyle = '#2a1a14'; ctx.lineWidth = r * 0.07
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(s * r * 0.38, r * 0.06, r * 0.22, 0, 6.2832); ctx.stroke() }
    ctx.beginPath(); ctx.moveTo(-r * 0.16, r * 0.04); ctx.lineTo(r * 0.16, r * 0.04); ctx.stroke()
  } else if (a === 'mustache') {
    ctx.fillStyle = hair; ctx.beginPath(); ctx.moveTo(0, r * 0.32)
    ctx.quadraticCurveTo(-r * 0.3, r * 0.2, -r * 0.48, r * 0.42); ctx.quadraticCurveTo(-r * 0.2, r * 0.42, 0, r * 0.36)
    ctx.quadraticCurveTo(r * 0.2, r * 0.42, r * 0.48, r * 0.42); ctx.quadraticCurveTo(r * 0.3, r * 0.2, 0, r * 0.32); ctx.fill()
  } else if (a === 'cig') {
    ctx.fillStyle = '#fff'; ctx.save(); ctx.translate(r * 0.22, r * 0.5); ctx.rotate(0.25); ctx.fillRect(0, -r * 0.04, r * 0.42, r * 0.09)
    ctx.fillStyle = '#ff6a2a'; ctx.fillRect(r * 0.38, -r * 0.04, r * 0.06, r * 0.09); ctx.restore()
    ctx.fillStyle = 'rgba(220,220,230,.55)'
    for (let k = 0; k < 3; k++) { const t = (now / 900 + k / 3) % 1; circ(ctx, r * (0.7 + Math.sin(t * 6 + k) * 0.12), r * (0.5 - t * 1.4), r * (0.08 + t * 0.12)) }
  } else if (a === 'helmet') { // casco de bombero
    ctx.fillStyle = '#e0283a'; ctx.beginPath(); ctx.arc(0, -r * 0.25, r * 1.0, Math.PI * 1.03, Math.PI * 1.97); ctx.fill()
    ctx.beginPath(); ctx.ellipse(0, -r * 0.3, r * 1.25, r * 0.16, 0, 0, 6.2832); ctx.fill()
    ctx.fillStyle = '#ffd34d'; rr(ctx, -r * 0.18, -r * 1.05, r * 0.36, r * 0.42, r * 0.08); ctx.fill()
  } else if (a === 'army') { // gorra de capitán
    ctx.fillStyle = '#4b5a2a'; ctx.beginPath(); ctx.arc(0, -r * 0.3, r * 0.98, Math.PI * 1.05, Math.PI * 1.95); ctx.fill()
    ctx.fillStyle = '#2f3a18'; ctx.beginPath(); ctx.ellipse(r * 0.2, -r * 0.36, r * 1.05, r * 0.14, 0, 0, 3.1416); ctx.fill()
    ctx.fillStyle = '#f4c430'; for (let k = -1; k <= 1; k++) circ(ctx, k * r * 0.22, -r * 0.78, r * 0.07)
  } else if (a === 'cirio') {
    ctx.fillStyle = '#f2ead8'; ctx.fillRect(r * 1.05, -r * 0.2, r * 0.16, r * 1.6)
    const fl = 1 + Math.sin(now / 50) * 0.2
    ctx.fillStyle = 'rgba(255,190,80,.35)'; circ(ctx, r * 1.13, -r * 0.36, r * 0.28 * fl)
    ctx.fillStyle = '#ffcf4a'; ctx.beginPath(); ctx.ellipse(r * 1.13, -r * 0.36, r * 0.07, r * 0.15 * fl, 0, 0, 6.2832); ctx.fill()
  } else if (a === 'scrubcap') { // gorro de quirófano con cabecitas de ratón
    ctx.fillStyle = '#ff8fc0'
    ctx.beginPath(); ctx.moveTo(-r * 1.08, -r * 0.05); ctx.bezierCurveTo(-r * 1.2, -r * 1.25, r * 1.2, -r * 1.25, r * 1.08, -r * 0.05)
    ctx.quadraticCurveTo(0, -r * 0.42, -r * 1.08, -r * 0.05); ctx.fill()
    ctx.strokeStyle = '#e45f9a'; ctx.lineWidth = r * 0.06; ctx.beginPath(); ctx.moveTo(-r * 1.06, -r * 0.08); ctx.quadraticCurveTo(0, -r * 0.44, r * 1.06, -r * 0.08); ctx.stroke()
    ctx.fillStyle = '#3a2340'
    for (const [mx, my] of [[-0.55, -0.6], [0.05, -0.85], [0.6, -0.55]]) {
      circ(ctx, mx * r, my * r, r * 0.11); circ(ctx, mx * r - r * 0.1, my * r - r * 0.1, r * 0.065); circ(ctx, mx * r + r * 0.1, my * r - r * 0.1, r * 0.065)
    }
    // moño asomando y lazo
    ctx.fillStyle = hair; circ(ctx, r * 0.95, -r * 0.55, r * 0.25)
    ctx.fillStyle = '#e0283a'; ctx.save(); ctx.translate(r * 0.86, -r * 0.82); ctx.rotate(0.5)
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-r * 0.26, -r * 0.15); ctx.lineTo(-r * 0.26, r * 0.15); ctx.closePath(); ctx.moveTo(0, 0); ctx.lineTo(r * 0.26, -r * 0.15); ctx.lineTo(r * 0.26, r * 0.15); ctx.closePath(); ctx.fill()
    ctx.fillStyle = '#fff'; circ(ctx, -r * 0.14, -r * 0.03, r * 0.03); circ(ctx, r * 0.14, r * 0.03, r * 0.03)
    ctx.restore()
  } else if (a === 'veil') { // manto azul (María)
    ctx.fillStyle = '#3f6fc4'; ctx.strokeStyle = '#2c4f94'; ctx.lineWidth = r * 0.05
    ctx.beginPath(); ctx.moveTo(-r * 1.12, r * 1.3); ctx.quadraticCurveTo(-r * 1.35, -r * 1.2, 0, -r * 1.16); ctx.quadraticCurveTo(r * 1.35, -r * 1.2, r * 1.12, r * 1.3)
    ctx.lineTo(r * 0.86, r * 1.3); ctx.quadraticCurveTo(r * 1.0, -r * 0.55, 0, -r * 0.72); ctx.quadraticCurveTo(-r * 1.0, -r * 0.55, -r * 0.86, r * 1.3); ctx.closePath(); ctx.fill(); ctx.stroke()
    ctx.strokeStyle = '#f4d27a'; ctx.lineWidth = r * 0.06; ctx.beginPath(); ctx.moveTo(-r * 0.9, r * 1.2); ctx.quadraticCurveTo(-r * 1.0, -r * 0.6, 0, -r * 0.76); ctx.quadraticCurveTo(r * 1.0, -r * 0.6, r * 0.9, r * 1.2); ctx.stroke()
  } else if (a === 'beard') { // barba de José
    ctx.fillStyle = hair; ctx.beginPath(); ctx.moveTo(-r * 0.92, r * 0.05); ctx.quadraticCurveTo(-r * 0.9, r * 1.25, 0, r * 1.3); ctx.quadraticCurveTo(r * 0.9, r * 1.25, r * 0.92, r * 0.05)
    ctx.quadraticCurveTo(r * 0.6, r * 0.55, r * 0.25, r * 0.6); ctx.quadraticCurveTo(0, r * 0.45, -r * 0.25, r * 0.6); ctx.quadraticCurveTo(-r * 0.6, r * 0.55, -r * 0.92, r * 0.05); ctx.fill()
    ctx.fillStyle = '#6b1a22'; ctx.beginPath(); ctx.ellipse(0, r * 0.66, r * 0.12, r * 0.06, 0, 0, 6.2832); ctx.fill()
  } else if (a === 'headcloth') { // tocado de José
    ctx.fillStyle = '#c9a36a'; ctx.beginPath(); ctx.moveTo(-r * 1.1, r * 0.2); ctx.bezierCurveTo(-r * 1.2, -r * 1.2, r * 1.2, -r * 1.2, r * 1.1, r * 0.2); ctx.quadraticCurveTo(r * 0.9, -r * 0.35, 0, -r * 0.45); ctx.quadraticCurveTo(-r * 0.9, -r * 0.35, -r * 1.1, r * 0.2); ctx.fill()
    ctx.strokeStyle = '#8a5a34'; ctx.lineWidth = r * 0.12; ctx.beginPath(); ctx.moveTo(-r * 0.98, -r * 0.3); ctx.quadraticCurveTo(0, -r * 0.62, r * 0.98, -r * 0.3); ctx.stroke()
  } else if (a === 'halo') {
    ctx.strokeStyle = 'rgba(255,214,90,.9)'; ctx.lineWidth = r * 0.12; ctx.shadowColor = '#ffd45a'; ctx.shadowBlur = 10
    ctx.beginPath(); ctx.ellipse(0, -r * 1.25, r * 0.65, r * 0.18, 0, 0, 6.2832); ctx.stroke(); ctx.shadowBlur = 0
  } else if (a === 'stars') { // mareo
    ctx.fillStyle = '#ffe066'; ctx.font = `${Math.round(r * 0.45)}px system-ui`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    for (let k = 0; k < 3; k++) { const an = now / 300 + k * 2.09; ctx.fillText('★', Math.cos(an) * r * 0.9, -r * 1.15 + Math.sin(an) * r * 0.25) }
  }
  ctx.restore()
}

// ---------- Cristina, la matrona (de pie) ----------
export function drawCristina(ctx, x, y, r, o) {
  const now = o.now, bob = Math.sin(now / 320) * r * 0.04 - (o.jump || 0) * r * 0.25
  ctx.save(); ctx.translate(x, y + bob)
  // cuerpo: pijama rosa
  const body = '#ff9ac6'
  ctx.fillStyle = body
  ctx.beginPath(); ctx.moveTo(-r * 0.55, r * 0.78); ctx.quadraticCurveTo(-r * 0.95, r * 0.9, -r * 0.95, r * 1.6); ctx.lineTo(-r * 1.0, r * 2.5); ctx.lineTo(r * 1.0, r * 2.5); ctx.lineTo(r * 0.95, r * 1.6); ctx.quadraticCurveTo(r * 0.95, r * 0.9, r * 0.55, r * 0.78); ctx.closePath(); ctx.fill()
  ctx.strokeStyle = '#e06a9f'; ctx.lineWidth = 1.5; ctx.stroke()
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(-r * 0.28, r * 0.8); ctx.lineTo(0, r * 1.2); ctx.lineTo(r * 0.28, r * 0.8); ctx.fill()
  // bolsillo con chupete y fonendo
  ctx.fillStyle = '#ffb7d6'; rr(ctx, r * 0.2, r * 1.45, r * 0.5, r * 0.4, r * 0.08); ctx.fill()
  ctx.fillStyle = '#7fd3ff'; circ(ctx, r * 0.45, r * 1.42, r * 0.12)
  ctx.strokeStyle = '#4a4a5a'; ctx.lineWidth = r * 0.07; ctx.beginPath(); ctx.moveTo(-r * 0.4, r * 0.85); ctx.quadraticCurveTo(-r * 0.6, r * 1.6, -r * 0.2, r * 1.75); ctx.stroke()
  ctx.fillStyle = '#c0c6d6'; circ(ctx, -r * 0.18, r * 1.78, r * 0.12)
  // brazos
  const arm = (s, up) => {
    ctx.fillStyle = body; ctx.save(); ctx.translate(s * r * 0.82, r * 1.0); ctx.rotate(s * (up ? -2.5 : o.hold ? -0.9 : 0.25))
    rr(ctx, -r * 0.16, 0, r * 0.32, r * 0.62, r * 0.16); ctx.fill()
    ctx.fillStyle = SKIN; circ(ctx, 0, r * 0.64, r * 0.15); ctx.restore()
  }
  arm(-1, o.cheer); arm(1, o.cheer)
  ctx.restore()
  const mood = o.mood || 'idle'
  drawHead(ctx, x, y + bob, r, {
    hair: '#7a4a28', style: 'capped', acc: ['scrubcap'], now,
    eyes: mood === 'angry' ? 'angry' : mood === 'cheer' ? 'happy' : (Math.floor(now / 2600) % 7 === 3 && now % 2600 < 140 ? 'closed' : 'open'),
    mouth: mood === 'angry' ? 'open' : mood === 'cheer' ? 'big' : mood === 'talk' ? (Math.floor(now / 120) % 2 ? 'open' : 'smile') : 'smile',
  })
  // pendientes de lazo (sin cabecitas: llevan las del gorro)
  ctx.fillStyle = '#ffe066'; circ(ctx, x - r * 1.0, y + bob + r * 0.35, r * 0.08); circ(ctx, x + r * 1.0, y + bob + r * 0.35, r * 0.08)
}

// ---------- mamá en la cama (vista lateral, cabecero a la izquierda) ----------
export function drawBed(ctx, x0, y0, w, h, mom, now, effort) {
  if (mom && mom.straw) return drawStrawBed(ctx, x0, y0, w, h, mom, now, effort)
  // patas y estructura
  ctx.fillStyle = '#9aa7bd'; ctx.fillRect(x0 + w * 0.06, y0 + h * 0.72, w * 0.04, h * 0.28); ctx.fillRect(x0 + w * 0.9, y0 + h * 0.72, w * 0.04, h * 0.28)
  ctx.fillStyle = '#556079'; circ(ctx, x0 + w * 0.08, y0 + h, h * 0.06); circ(ctx, x0 + w * 0.92, y0 + h, h * 0.06)
  ctx.fillStyle = '#e9eef6'; rr(ctx, x0, y0 + h * 0.5, w, h * 0.26, 6); ctx.fill()
  ctx.strokeStyle = '#b9c3d6'; ctx.lineWidth = 2; ctx.stroke()
  // cabecero
  ctx.fillStyle = '#c9d6ea'; rr(ctx, x0 - 4, y0 + h * 0.02, w * 0.1, h * 0.75, 6); ctx.fill(); ctx.strokeStyle = '#9aa7bd'; ctx.stroke()
  // pie de cama
  ctx.fillStyle = '#c9d6ea'; rr(ctx, x0 + w * 0.94, y0 + h * 0.3, w * 0.07, h * 0.46, 5); ctx.fill(); ctx.stroke()
  if (!mom) {
    ctx.fillStyle = '#fff'; rr(ctx, x0 + w * 0.08, y0 + h * 0.38, w * 0.22, h * 0.16, 8); ctx.fill()
    ctx.fillStyle = '#dfe8f5'; rr(ctx, x0 + w * 0.12, y0 + h * 0.44, w * 0.8, h * 0.1, 6); ctx.fill()
    return
  }
  const r = Math.min(h * 0.22, w * 0.12)
  const hx = x0 + w * 0.2, hy = y0 + h * 0.3
  // almohada
  ctx.fillStyle = '#fff'; rr(ctx, x0 + w * 0.05, y0 + h * 0.28, w * 0.28, h * 0.26, 12); ctx.fill()
  bodyAndHead(ctx, x0, y0, w, h, mom, now, effort, r, hx, hy)
}
function bodyAndHead(ctx, x0, y0, w, h, mom, now, effort, r, hx, hy) {
  // torso (camisón) + sábana con barriga
  ctx.fillStyle = mom.gown || '#9fd0ff'; rr(ctx, hx - r * 0.8, hy + r * 0.7, r * 1.9, r * 1.2, r * 0.5); ctx.fill()
  const belly = mom.belly ?? 1, pulse = effort * Math.sin(now / 60) * 1.2
  ctx.fillStyle = mom.sheet || '#fff3f8'; ctx.strokeStyle = '#e5c9d6'; ctx.lineWidth = 2
  ctx.beginPath(); ctx.moveTo(hx + r * 0.6, y0 + h * 0.56)
  ctx.quadraticCurveTo(hx + r * 0.7, hy + r * 0.6, hx + r * 1.2, hy + r * 0.8)
  ctx.bezierCurveTo(hx + r * 1.6, hy - r * (0.4 + 0.5 * belly) + pulse, hx + r * 3.0, hy - r * (0.4 + 0.5 * belly) + pulse, hx + r * 3.3, hy + r * 0.9)
  ctx.quadraticCurveTo(x0 + w * 0.8, hy + r * 0.85, x0 + w * 0.9, hy + r * 0.55)
  ctx.quadraticCurveTo(x0 + w * 0.96, hy + r * 1.0, x0 + w * 0.94, y0 + h * 0.56); ctx.closePath(); ctx.fill(); ctx.stroke()
  // corazones en la sábana
  ctx.fillStyle = mom.straw ? 'rgba(200,150,60,.35)' : 'rgba(255,120,170,.35)'; ctx.font = `${Math.round(r * 0.45)}px system-ui`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
  ctx.fillText('♥', hx + r * 2.2, hy + r * 0.9); ctx.fillText('♥', x0 + w * 0.82, hy + r * 1.1)
  // cabeza
  drawHead(ctx, hx, hy + (effort ? Math.sin(now / 45) * 1.2 : 0), r, {
    hair: mom.hair, style: mom.style, skin: mom.skin, acc: mom.acc, now,
    eyes: mom.mood === 'happy' ? 'happy' : effort > 0.5 ? 'squeeze' : mom.mood === 'angry' ? 'angry' : 'open',
    mouth: mom.mood === 'happy' ? 'big' : effort > 0.5 ? 'grit' : mom.mood === 'angry' ? 'open' : 'smile',
    sweat: effort > 0.3, red: effort > 0.5,
  })
}

function drawStrawBed(ctx, x0, y0, w, h, mom, now, effort) {
  // jergón de paja sobre tablas
  ctx.fillStyle = '#7a5232'; rr(ctx, x0, y0 + h * 0.62, w, h * 0.2, 5); ctx.fill()
  ctx.fillStyle = '#5e3e24'; ctx.fillRect(x0 + w * 0.05, y0 + h * 0.8, w * 0.05, h * 0.2); ctx.fillRect(x0 + w * 0.9, y0 + h * 0.8, w * 0.05, h * 0.2)
  ctx.fillStyle = '#e8c068'; ctx.beginPath(); ctx.moveTo(x0 - 4, y0 + h * 0.66); ctx.quadraticCurveTo(x0 + w * 0.5, y0 + h * 0.4, x0 + w + 4, y0 + h * 0.66); ctx.closePath(); ctx.fill()
  ctx.strokeStyle = '#c99a3a'; ctx.lineWidth = 1.4
  for (let k = 0; k < 16; k++) { const xx = x0 + (k + 0.5) * w / 16; ctx.beginPath(); ctx.moveTo(xx, y0 + h * 0.64); ctx.lineTo(xx + (k % 2 ? 6 : -6), y0 + h * 0.54 + (k % 3) * 2); ctx.stroke() }
  const r = Math.min(h * 0.22, w * 0.12)
  const hx = x0 + w * 0.2, hy = y0 + h * 0.3
  ctx.fillStyle = '#f3e6c8'; rr(ctx, x0 + w * 0.05, y0 + h * 0.3, w * 0.28, h * 0.24, 12); ctx.fill()
  if (mom.empty) return
  bodyAndHead(ctx, x0, y0, w, h, mom, now, effort, r, hx, hy)
}

// ---------- bebé envuelto ----------
export const BLANKET = { pink: '#ffc8dc', blue: '#c4e3ff', gold: '#ffe28a', white: '#fffaf0' }
export function drawBaby(ctx, x, y, s, b, now, o = {}) {
  ctx.save(); ctx.translate(x, y)
  const sc = s * (b.special === 'prem' ? 0.78 : 1)
  if (o.wiggle) ctx.rotate(Math.sin(now / 70) * 0.12)
  ctx.scale(sc, sc)
  if (o.glow) { ctx.fillStyle = hexA(o.glow, 0.28); ctx.beginPath(); ctx.arc(0, -2, 29, 0, 6.2832); ctx.fill(); ctx.fillStyle = hexA(o.glow, 0.22); ctx.beginPath(); ctx.arc(0, -2, 24, 0, 6.2832); ctx.fill() }
  if (b.special === 'jesus') { // aureola
    ctx.save(); ctx.globalAlpha = 0.6 + 0.15 * Math.sin(now / 300); ctx.fillStyle = 'rgba(255,212,90,.35)'
    ctx.beginPath(); ctx.arc(0, -8, 24, 0, 6.2832); ctx.fill(); ctx.fillStyle = '#ffe28a'; ctx.beginPath(); ctx.arc(0, -8, 17, 0, 6.2832); ctx.fill(); ctx.restore()
  }
  const bl = BLANKET[b.blanket] || BLANKET.pink
  // manta (capullo)
  ctx.fillStyle = bl; ctx.strokeStyle = 'rgba(90,58,42,.55)'; ctx.lineWidth = 1.6
  ctx.beginPath(); ctx.moveTo(0, -22); ctx.bezierCurveTo(22, -22, 22, 6, 14, 20); ctx.quadraticCurveTo(0, 30, -14, 20); ctx.bezierCurveTo(-22, 6, -22, -22, 0, -22); ctx.fill(); ctx.stroke()
  ctx.shadowBlur = 0
  // pliegue
  ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.moveTo(-15, 4); ctx.quadraticCurveTo(0, 12, 15, 2); ctx.quadraticCurveTo(0, 18, -15, 4); ctx.fill()
  // cara
  const skin = b.special === 'jaund' ? '#f2d24c' : b.skin || SKIN
  ctx.fillStyle = skin; ctx.strokeStyle = LINE; ctx.lineWidth = 1.3
  ctx.beginPath(); ctx.arc(0, -6, 11, 0, 6.2832); ctx.fill(); ctx.stroke()
  // pelito
  ctx.strokeStyle = b.tuft || '#5a3a2a'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(-1, -16); ctx.quadraticCurveTo(3, -22, 5, -16); ctx.stroke()
  ctx.strokeStyle = '#2a1a14'; ctx.lineWidth = 1.5; ctx.lineCap = 'round'
  if (o.cry) {
    for (const k of [-1, 1]) { ctx.beginPath(); ctx.moveTo(k * 4 - 2.5, -8); ctx.lineTo(k * 4 + 2.5, -7); ctx.stroke() }
    ctx.fillStyle = '#6b1a22'; ctx.beginPath(); ctx.ellipse(0, -1, 3.6, 3.8 + Math.abs(Math.sin(now / 90)) * 1.2, 0, 0, 6.2832); ctx.fill()
    ctx.fillStyle = 'rgba(120,200,255,.95)'; const t = (now / 5) % 10
    circ(ctx, -7, -4 + t, 1.6); circ(ctx, 7, -4 + ((t + 5) % 10), 1.6)
  } else if (o.awake) {
    ctx.fillStyle = '#2a1a14'; circ(ctx, -4, -7, 1.7); circ(ctx, 4, -7, 1.7)
    ctx.beginPath(); ctx.arc(0, -3, 2.5, 0.2, 2.9); ctx.stroke()
  } else {
    for (const k of [-1, 1]) { ctx.beginPath(); ctx.arc(k * 4, -8, 2.3, 0.2, 2.9); ctx.stroke() }
    ctx.fillStyle = '#ff8fa8'; circ(ctx, 0, -2.5, 1.4)
  }
  ctx.fillStyle = 'rgba(255,120,140,.5)'; circ(ctx, -7, -3.5, 2); circ(ctx, 7, -3.5, 2)
  // pulsera
  ctx.fillStyle = b.band || '#fff'; ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 1
  rr(ctx, -11, 8, 9, 5, 2); ctx.fill(); ctx.stroke()
  if (b.special === 'leo') { ctx.fillStyle = '#f4c430'; ctx.font = 'bold 10px system-ui'; ctx.textAlign = 'center'; ctx.fillText('👑', 0, -24) }
  ctx.restore()
}

// señal de «quieta, esta contracción es falsa»
export function drawStop(ctx, x, y, r) {
  ctx.save(); ctx.setLineDash([]); ctx.fillStyle = '#6b7385'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2
  ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.fill(); ctx.stroke()
  ctx.fillStyle = '#fff'; rr(ctx, x - r * 0.55, y - r * 0.2, r * 1.1, r * 0.4, 1); ctx.fill(); ctx.restore()
}

// etiqueta de la pulsera (debajo del bebé)
export function drawTag(ctx, x, y, b, mode, maxW = 64) {
  const lines = []
  if (mode === 'color') lines.push(null)
  else lines.push(b.special === 'leo' ? 'LEO' : b.special === 'jesus' ? 'JESÚS' : b.name)
  if (mode === 'full' && b.special !== 'leo') lines.push(b.kg)
  ctx.font = 'bold 11px system-ui'
  const w = mode === 'color' ? 34 : Math.min(maxW, Math.max(36, ctx.measureText(lines[0]).width + 12))
  const h = mode === 'full' ? 28 : 16
  ctx.fillStyle = b.band; ctx.strokeStyle = 'rgba(0,0,0,.45)'; ctx.lineWidth = 1.2
  rr(ctx, x - w / 2, y, w, h, 7); ctx.fill(); ctx.stroke()
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
  if (mode === 'color') { ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.font = '10px system-ui'; ctx.fillText('♥', x, y + h / 2 + 0.5); return }
  ctx.fillStyle = '#fff'; ctx.strokeStyle = 'rgba(0,0,0,.55)'; ctx.lineWidth = 2.6
  ctx.strokeText(lines[0], x, y + (mode === 'full' ? 8.5 : h / 2 + 0.5)); ctx.fillText(lines[0], x, y + (mode === 'full' ? 8.5 : h / 2 + 0.5))
  if (lines[1]) {
    ctx.font = 'bold 10.5px system-ui'
    ctx.fillStyle = b.special === 'prem' ? '#ffe2e2' : '#fff'
    ctx.strokeText(lines[1], x, y + 20.5); ctx.fillText(lines[1], x, y + 20.5)
  }
}

// ---------- incubadora ----------
export function drawSlot(ctx, x, y, w, h, s, now, hi) {
  if (s.kind === 'manger') return drawManger(ctx, x, y, w, h, s, now, hi)
  const cx = x + w / 2
  const plateH = s.kind === 'color' ? 16 : 26
  const bodyH = h - plateH - 4
  ctx.save()
  if (s.shake) ctx.translate(Math.sin(now / 25) * 3 * s.shake, 0)
  if (hi) { ctx.fillStyle = 'rgba(255,224,102,.38)'; rr(ctx, x - 3, y - 3, w + 6, bodyH + 6, 10); ctx.fill() }
  // ruedas y pata
  ctx.fillStyle = '#7d879c'; ctx.fillRect(cx - 3, y + bodyH * 0.72, 6, bodyH * 0.22)
  ctx.fillStyle = '#3f4658'; circ(ctx, x + w * 0.22, y + bodyH - 3, 4); circ(ctx, x + w * 0.78, y + bodyH - 3, 4)
  ctx.fillStyle = '#aeb8cc'; ctx.fillRect(x + w * 0.18, y + bodyH - 9, w * 0.64, 4)
  // base
  const by = y + bodyH * 0.48, bh = bodyH * 0.26
  const special = s.kind === 'warm' || s.kind === 'light' || s.kind === 'leo'
  ctx.fillStyle = s.kind === 'leo' ? '#ffd34d' : '#eef2f8'; rr(ctx, x + 2, by, w - 4, bh, 6); ctx.fill()
  ctx.strokeStyle = s.kind === 'leo' ? '#b8860b' : '#aeb8cc'; ctx.lineWidth = 1.5; ctx.stroke()
  ctx.shadowBlur = 0
  // colchón (color en fase 1)
  ctx.fillStyle = s.kind === 'color' ? s.color : s.kind === 'leo' ? '#9fd0ff' : '#dfe8f5'
  rr(ctx, x + 6, by - 5, w - 12, 8, 4); ctx.fill()
  // botones
  ctx.fillStyle = '#7ee0a0'; circ(ctx, x + w * 0.25, by + bh * 0.55, 2.5); ctx.fillStyle = '#ff8fa8'; circ(ctx, x + w * 0.37, by + bh * 0.55, 2.5)
  // bebé dentro
  const occ = s.occ || []
  const shown = occ.slice(-2)
  shown.forEach((o, k) => {
    const ox = shown.length > 1 ? (k ? 1 : -1) * w * 0.17 : 0
    const pop = Math.min(1, (now - o.at) / 250)
    drawBaby(ctx, cx + ox, by - 13, 0.58 * (0.6 + 0.4 * pop), o.b, now)
  })
  if (occ.length) { // zZ
    ctx.fillStyle = 'rgba(90,110,160,.8)'; ctx.font = 'bold 10px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    for (let k = 0; k < 2; k++) { const t = (now / 1400 + k / 2) % 1; ctx.globalAlpha = 1 - t; ctx.fillText('z', cx + w * 0.22 + t * 8, by - 26 - t * 16) }
    ctx.globalAlpha = 1
  }
  // cúpula
  const dy = y + 2, dh = by - dy
  ctx.fillStyle = s.kind === 'name' ? hexA(s.color, 0.22) : s.kind === 'warm' ? 'rgba(255,140,60,.22)' : s.kind === 'light' ? 'rgba(80,140,255,.25)' : s.kind === 'leo' ? 'rgba(255,215,90,.3)' : 'rgba(210,235,255,.28)'
  ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 1.8
  ctx.beginPath(); ctx.moveTo(x + 4, by); ctx.lineTo(x + 4, dy + dh * 0.35); ctx.quadraticCurveTo(x + 4, dy, x + w * 0.3, dy); ctx.lineTo(x + w * 0.7, dy); ctx.quadraticCurveTo(x + w - 4, dy, x + w - 4, dy + dh * 0.35); ctx.lineTo(x + w - 4, by); ctx.closePath(); ctx.fill(); ctx.stroke()
  ctx.fillStyle = 'rgba(255,255,255,.5)'; rr(ctx, x + 9, dy + 5, 4, dh * 0.5, 2); ctx.fill()
  // ojos de buey
  ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(x + w * 0.3, by - dh * 0.35, Math.min(5, w * 0.07), 0, 6.2832); ctx.stroke(); ctx.beginPath(); ctx.arc(x + w * 0.7, by - dh * 0.35, Math.min(5, w * 0.07), 0, 6.2832); ctx.stroke()
  if (s.kind === 'warm') { // calor
    ctx.strokeStyle = 'rgba(255,120,40,.8)'; ctx.lineWidth = 2
    for (let k = 0; k < 3; k++) { const xx = x + w * (0.3 + k * 0.2), t = (now / 400 + k * 0.3) % 1; ctx.beginPath(); ctx.moveTo(xx, by - 4 - t * dh * 0.6); ctx.quadraticCurveTo(xx + 4, by - 8 - t * dh * 0.6, xx, by - 12 - t * dh * 0.6); ctx.stroke() }
  }
  if (s.kind === 'light') { // lámpara de fototerapia
    ctx.fillStyle = '#5a6b8c'; rr(ctx, x + w * 0.2, dy - 7, w * 0.6, 7, 3); ctx.fill()
    ctx.fillStyle = `rgba(90,160,255,${0.25 + 0.1 * Math.sin(now / 200)})`; ctx.beginPath(); ctx.moveTo(x + w * 0.24, dy); ctx.lineTo(x + w * 0.76, dy); ctx.lineTo(x + w * 0.9, by - 2); ctx.lineTo(x + w * 0.1, by - 2); ctx.closePath(); ctx.fill()
  }
  if (s.kind === 'leo') { ctx.font = `${Math.round(w * 0.24)}px system-ui`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('👑', cx, dy - 2) }
  if (s.need > 1 && s.kind === 'name') { ctx.fillStyle = '#ff5a8e'; rr(ctx, x + w - 26, dy + 3, 22, 14, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = 'bold 10px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(`${s.got}/${s.need}`, x + w - 15, dy + 10.5) }
  if (special && occ.length > 1) { ctx.fillStyle = 'rgba(0,0,0,.45)'; rr(ctx, x + 4, dy + 3, 24, 14, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = 'bold 10px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(`×${occ.length}`, x + 16, dy + 10.5) }
  // placa
  const py = y + bodyH + 2
  const flip = s.relabelAt != null && now - s.relabelAt < 500 ? (now - s.relabelAt) / 500 : null
  ctx.save()
  if (flip != null) { ctx.translate(0, py + plateH / 2); ctx.scale(1, Math.max(0.05, Math.abs(Math.cos(flip * Math.PI)))); ctx.translate(0, -(py + plateH / 2)); ctx.shadowColor = '#ffe066'; ctx.shadowBlur = 14 }
  const plateCol = s.kind === 'color' ? s.color : s.kind === 'warm' ? '#ff7a2a' : s.kind === 'light' ? '#3a7bff' : s.kind === 'leo' ? '#e0a400' : '#ffffff'
  ctx.fillStyle = plateCol; ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 1.2
  rr(ctx, x + 1, py, w - 2, plateH, 7); ctx.fill(); ctx.stroke()
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
  if (s.kind === 'color') { ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.font = '11px system-ui'; ctx.fillText('♥', cx, py + plateH / 2 + 0.5) }
  else if (s.kind === 'name') {
    ctx.fillStyle = hexA(s.color, 1); rr(ctx, x + 4, py + 3, 6, plateH - 6, 3); ctx.fill()
    ctx.fillStyle = '#2a2140'; ctx.font = `bold ${w < 62 ? 11 : 12}px system-ui`; ctx.fillText(s.name, cx + 3, py + plateH / 2 + 0.5, w - 14)
  } else {
    const t = s.kind === 'warm' ? ['🔥 TÉRMICA', '< 2,5 kg'] : s.kind === 'light' ? ['💡 LUZ AZUL', 'amarillitos'] : ['👑 LEO', 'reservada']
    ctx.fillStyle = '#fff'; ctx.font = `bold ${w < 62 ? 9 : 10}px system-ui`; ctx.fillText(t[0], cx, py + 8.5, w - 4)
    ctx.font = `${w < 62 ? 9 : 10}px system-ui`; ctx.fillText(t[1], cx, py + 19, w - 4)
  }
  ctx.restore()
  if (s.bad && now - s.bad < 600) { ctx.strokeStyle = '#ff3b5c'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(cx - 14, by - 30); ctx.lineTo(cx + 14, by - 2); ctx.moveTo(cx + 14, by - 30); ctx.lineTo(cx - 14, by - 2); ctx.stroke() }
  ctx.restore()
}
export function hexA(hex, a) {
  const n = parseInt(hex.slice(1), 16)
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`
}

// ---------- monitor de contracciones ----------
export const THRESH = 0.6
export function contractionValue(list, t) {
  let v = 0.1 + 0.025 * Math.sin(t / 260) + 0.015 * Math.sin(t / 97)
  for (const c of list) { const d = (t - c.peak) / c.w; if (d > -3.2 && d < 3.2) v += c.amp * Math.exp(-d * d) }
  return v
}
export function drawMonitor(ctx, x, y, w, h, now, list, nowFrac, span, active, mini) {
  ctx.fillStyle = '#c9d2e3'; rr(ctx, x - 3, y - 3, w + 6, h + 6, 10); ctx.fill()
  ctx.fillStyle = '#0d1b24'; rr(ctx, x, y, w, h, 8); ctx.fill()
  ctx.save(); rr(ctx, x, y, w, h, 8); ctx.clip()
  // rejilla
  ctx.strokeStyle = 'rgba(80,255,170,.08)'; ctx.lineWidth = 1
  const off = (now / 10) % 20
  for (let gx = x - off; gx < x + w; gx += 20) { ctx.beginPath(); ctx.moveTo(gx, y); ctx.lineTo(gx, y + h); ctx.stroke() }
  for (let gy = y + 6; gy < y + h; gy += 12) { ctx.beginPath(); ctx.moveTo(x, gy); ctx.lineTo(x + w, gy); ctx.stroke() }
  const t0 = now - span * nowFrac
  const X = (t) => x + (t - t0) / span * w
  const Y = (v) => y + h - 5 - Math.min(1.15, v) / 1.15 * (h - 12)
  const ty = Y(THRESH)
  // zona de empujar
  if (!mini) ctx.fillStyle = active ? 'rgba(80,255,150,.10)' : 'rgba(255,255,255,.04)'
  if (!mini) { ctx.fillRect(x, y, w, ty - y); ctx.setLineDash([5, 4]); ctx.strokeStyle = active ? 'rgba(120,255,170,.75)' : 'rgba(255,255,255,.25)'; ctx.lineWidth = 1.5
  ctx.beginPath(); ctx.moveTo(x, ty); ctx.lineTo(x + w, ty); ctx.stroke(); ctx.setLineDash([]) }
  // curva
  ctx.beginPath()
  for (let px = 0; px <= w; px += 2) { const t = t0 + px / w * span; const v = contractionValue(list, t); px ? ctx.lineTo(x + px, Y(v)) : ctx.moveTo(x + px, Y(v)) }
  ctx.strokeStyle = active ? '#ff6fa8' : 'rgba(255,111,168,.45)'; ctx.lineWidth = 2.5; ctx.stroke()
  ctx.lineTo(x + w, y + h); ctx.lineTo(x, y + h); ctx.closePath()
  const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, 'rgba(255,111,168,.35)'); g.addColorStop(1, 'rgba(255,111,168,0)')
  ctx.fillStyle = g; ctx.fill()
  // tramos por encima de la línea, en verde
  if (active && !mini) {
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, ty - y); ctx.clip()
    ctx.beginPath()
    for (let px = 0; px <= w; px += 2) { const t = t0 + px / w * span; const v = contractionValue(list, t); px ? ctx.lineTo(x + px, Y(v)) : ctx.moveTo(x + px, Y(v)) }
    ctx.strokeStyle = '#7dffb0'; ctx.lineWidth = 3.5; ctx.shadowColor = '#7dffb0'; ctx.shadowBlur = 8; ctx.stroke()
    ctx.restore()
  }
  if (mini) { ctx.restore(); ctx.fillStyle = '#ff5a6e'; ctx.font = 'bold 8px system-ui'; ctx.textAlign = 'right'; ctx.textBaseline = 'top'; ctx.fillText(`♥ ${140 + Math.round(8 * Math.sin(now / 1500))}`, x + w - 4, y + 3); return }
  // marcas de pico
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
  for (const c of list) {
    const px = X(c.peak); if (px < x - 20 || px > x + w + 20) continue
    if (c.fake) continue
    const py = Y(c.amp + 0.1)
    if (c.hit) { ctx.fillStyle = c.hit === 'perfect' ? '#ffe066' : '#7dffb0'; ctx.font = 'bold 13px system-ui'; ctx.fillText(c.hit === 'perfect' ? '★' : '✓', px, Math.max(y + 9, py - 6)) }
    else if (active && c.peak > now) { ctx.fillStyle = '#7dffb0'; ctx.font = 'bold 10px system-ui'; ctx.fillText('▼', px, Math.max(y + 7, py - 6)) }
  }
  // línea de "ahora"
  const nx = x + w * nowFrac
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(nx, y + 2); ctx.lineTo(nx, y + h - 2); ctx.stroke()
  const v = contractionValue(list, now)
  ctx.fillStyle = v > THRESH && active ? '#7dffb0' : '#fff'; circ(ctx, nx, Y(v), 4.5)
  ctx.restore()
  // rótulos
  ctx.font = 'bold 9px system-ui'; ctx.textAlign = 'left'; ctx.textBaseline = 'top'
  ctx.fillStyle = 'rgba(160,255,200,.85)'; ctx.fillText('CONTRACCIONES', x + 6, y + 4)
  ctx.textAlign = 'right'; ctx.fillStyle = active ? 'rgba(120,255,170,.9)' : 'rgba(255,255,255,.4)'; ctx.fillText('EMPUJA ↑', x + w - 6, ty - 12)
  // latido
  ctx.fillStyle = '#ff5a6e'; ctx.font = 'bold 10px system-ui'; ctx.textAlign = 'right'; ctx.textBaseline = 'top'
  const beat = (now % 430) < 90
  ctx.fillText(`♥ ${140 + Math.round(8 * Math.sin(now / 1500))}`, x + w - 6, y + 4)
}

// ---------- sala ----------
export function drawRoom(ctx, W, top, floorY, now, deco = top) {
  const g = ctx.createLinearGradient(0, top, 0, floorY)
  g.addColorStop(0, '#d9f2ec'); g.addColorStop(1, '#c4e6de')
  ctx.fillStyle = g; ctx.fillRect(0, top, W, floorY - top)
  // azulejos
  ctx.fillStyle = '#e8f7f3'; ctx.fillRect(0, floorY - (floorY - top) * 0.35, W, (floorY - top) * 0.35)
  ctx.strokeStyle = 'rgba(120,180,170,.35)'; ctx.lineWidth = 1
  for (let x = 0; x < W; x += 18) { ctx.beginPath(); ctx.moveTo(x, floorY - (floorY - top) * 0.35); ctx.lineTo(x, floorY); ctx.stroke() }
  ctx.beginPath(); ctx.moveTo(0, floorY - (floorY - top) * 0.35); ctx.lineTo(W, floorY - (floorY - top) * 0.35); ctx.stroke()
  // suelo
  ctx.fillStyle = '#b8c6db'; ctx.fillRect(0, floorY, W, 14)
  // ventana con nieve
  const wx = 10, wy = deco + 10, ww = Math.min(70, W * 0.18), wh = Math.min(64, (floorY - deco) * 0.32)
  ctx.fillStyle = '#fff'; rr(ctx, wx - 3, wy - 3, ww + 6, wh + 6, 6); ctx.fill()
  const sg = ctx.createLinearGradient(0, wy, 0, wy + wh); sg.addColorStop(0, '#16224d'); sg.addColorStop(1, '#3b4f8a')
  ctx.fillStyle = sg; ctx.fillRect(wx, wy, ww, wh)
  ctx.fillStyle = '#fff6d0'; circ(ctx, wx + ww * 0.72, wy + wh * 0.3, wh * 0.13)
  ctx.fillStyle = '#fff'
  for (let k = 0; k < 9; k++) { const sx = wx + ((k * 37 + now / 40) % ww), sy = wy + ((k * 23 + now / 25) % wh); circ(ctx, sx, sy, 1.3) }
  ctx.fillStyle = '#eef3ff'; ctx.fillRect(wx, wy + wh - 5, ww, 5)
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(wx + ww / 2, wy); ctx.lineTo(wx + ww / 2, wy + wh); ctx.stroke()
  // cuadro con castillo de cuento
  const fx = W * 0.42, fy = deco + 10, fw = Math.min(64, W * 0.17), fh = Math.min(56, (floorY - deco) * 0.28)
  ctx.fillStyle = '#e0b040'; rr(ctx, fx - 4, fy - 4, fw + 8, fh + 8, 4); ctx.fill()
  const cg = ctx.createLinearGradient(0, fy, 0, fy + fh); cg.addColorStop(0, '#2b2160'); cg.addColorStop(1, '#a85aa8')
  ctx.fillStyle = cg; ctx.fillRect(fx, fy, fw, fh)
  ctx.fillStyle = '#ffd6ec'
  const cx = fx + fw / 2, base = fy + fh
  ctx.fillRect(cx - fw * 0.28, base - fh * 0.42, fw * 0.56, fh * 0.42)
  ctx.fillRect(cx - fw * 0.08, base - fh * 0.66, fw * 0.16, fh * 0.3)
  ctx.fillRect(cx - fw * 0.34, base - fh * 0.55, fw * 0.1, fh * 0.55); ctx.fillRect(cx + fw * 0.24, base - fh * 0.55, fw * 0.1, fh * 0.55)
  ctx.fillStyle = '#6a7fe0'
  for (const [tx, tw, th] of [[cx, 0.1, 0.86], [cx - fw * 0.29, 0.07, 0.68], [cx + fw * 0.29, 0.07, 0.68]]) { ctx.beginPath(); ctx.moveTo(tx - fw * tw, base - fh * (th - 0.18)); ctx.lineTo(tx, base - fh * th); ctx.lineTo(tx + fw * tw, base - fh * (th - 0.18)); ctx.fill() }
  for (let k = 0; k < 3; k++) { const t = (now / 1400 + k / 3) % 1; ctx.fillStyle = ['#ffe066', '#ff8fc7', '#7fd3ff'][k]; ctx.globalAlpha = 1 - t; for (let j = 0; j < 6; j++) { const a = j / 6 * 6.28; circ(ctx, fx + fw * (0.2 + k * 0.3) + Math.cos(a) * t * 9, fy + fh * 0.2 + Math.sin(a) * t * 9, 1.4) } }
  ctx.globalAlpha = 1
  // guirnalda con luces
  ctx.strokeStyle = '#2f9a63'; ctx.lineWidth = 3; ctx.beginPath()
  for (let x = 0; x <= W; x += 10) { const y = deco - 2 + Math.sin(x / W * Math.PI * 4) * 3 + 3; x ? ctx.lineTo(x, y) : ctx.moveTo(x, y) }
  ctx.stroke()
  for (let x = 12, k = 0; x < W; x += 26, k++) { const y = deco + 1 + Math.sin(x / W * Math.PI * 4) * 3; const on = (k + Math.floor(now / 500)) % 3; ctx.fillStyle = ['#ff5a6e', '#ffe066', '#7fd3ff'][k % 3]; ctx.globalAlpha = on ? 1 : 0.35; circ(ctx, x, y + 4, 3) }
  ctx.globalAlpha = 1
}
export function drawDoor(ctx, x, y, w, h, open) {
  ctx.fillStyle = '#e9eef6'; rr(ctx, x - 4, y - 4, w + 8, h + 4, 6); ctx.fill()
  ctx.fillStyle = open ? '#2f3a52' : '#9fc3e8'; ctx.fillRect(x, y, w, h)
  if (!open) { ctx.fillStyle = '#cfe3f7'; ctx.fillRect(x + w * 0.2, y + h * 0.12, w * 0.6, h * 0.25); ctx.fillStyle = '#5a6b8c'; circ(ctx, x + w * 0.8, y + h * 0.55, 2.5) }
  else { ctx.fillStyle = '#9fc3e8'; ctx.beginPath(); ctx.moveTo(x + w, y); ctx.lineTo(x + w + w * 0.35, y + 6); ctx.lineTo(x + w + w * 0.35, y + h - 2); ctx.lineTo(x + w, y + h); ctx.fill() }
}

export function bubble(ctx, x, y, txt, W, alpha, tail = 'down', col = '#fff') {
  ctx.save(); ctx.globalAlpha = alpha
  ctx.font = 'bold 12px system-ui'
  const w = Math.min(W - 12, ctx.measureText(txt).width + 16), h = 24
  const bx = Math.max(6, Math.min(W - w - 6, x - w / 2))
  ctx.fillStyle = col; ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = 1.5
  rr(ctx, bx, y - h, w, h, 10); ctx.fill(); ctx.stroke()
  const tx = Math.max(bx + 10, Math.min(bx + w - 10, x))
  ctx.beginPath(); ctx.moveTo(tx - 6, y - 1); ctx.lineTo(tx, y + 7); ctx.lineTo(tx + 6, y - 1); ctx.fill()
  ctx.fillStyle = '#2a2140'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
  ctx.fillText(txt, bx + w / 2, y - h / 2 + 0.5, w - 10)
  ctx.restore()
}

// ---------- Belén (final de Navidad) ----------
function drawManger(ctx, x, y, w, h, s, now, hi) {
  const cx = x + w / 2, plateH = 26, bodyH = h - plateH - 4
  const top = y + bodyH * 0.42, bot = y + bodyH
  ctx.save()
  // luz de la estrella sobre el pesebre
  const g = ctx.createRadialGradient(cx, top, 4, cx, top, w * 0.9)
  g.addColorStop(0, `rgba(255,226,120,${0.45 + 0.15 * Math.sin(now / 350)})`); g.addColorStop(1, 'rgba(255,226,120,0)')
  ctx.fillStyle = g; ctx.fillRect(x - w * 0.4, y - 10, w * 1.8, bodyH + 10)
  ctx.beginPath(); ctx.moveTo(cx - 3, y - 30); ctx.lineTo(cx + 3, y - 30); ctx.lineTo(cx + w * 0.42, top); ctx.lineTo(cx - w * 0.42, top); ctx.closePath()
  ctx.fillStyle = 'rgba(255,240,180,.18)'; ctx.fill()
  if (hi) { ctx.fillStyle = 'rgba(255,224,102,.38)'; rr(ctx, x - 3, y - 3, w + 6, bodyH + 6, 10); ctx.fill() }
  // patas en aspa
  ctx.strokeStyle = '#6b4424'; ctx.lineWidth = 5; ctx.lineCap = 'round'
  ctx.beginPath(); ctx.moveTo(x + w * 0.12, bot - 4); ctx.lineTo(x + w * 0.42, top + 10); ctx.moveTo(x + w * 0.42, bot - 4); ctx.lineTo(x + w * 0.12, top + 10)
  ctx.moveTo(x + w * 0.88, bot - 4); ctx.lineTo(x + w * 0.58, top + 10); ctx.moveTo(x + w * 0.58, bot - 4); ctx.lineTo(x + w * 0.88, top + 10); ctx.stroke()
  // cajón
  ctx.fillStyle = '#8a5a30'; ctx.beginPath(); ctx.moveTo(x + 2, top); ctx.lineTo(x + w - 2, top); ctx.lineTo(x + w * 0.86, top + bodyH * 0.3); ctx.lineTo(x + w * 0.14, top + bodyH * 0.3); ctx.closePath(); ctx.fill()
  ctx.shadowBlur = 0
  ctx.strokeStyle = '#5e3a1c'; ctx.lineWidth = 1.5; for (let k = 1; k < 3; k++) { ctx.beginPath(); ctx.moveTo(x + w * (0.05 + k * 0.03), top + k * bodyH * 0.1); ctx.lineTo(x + w * (0.95 - k * 0.03), top + k * bodyH * 0.1); ctx.stroke() }
  // paja
  ctx.strokeStyle = '#e8c068'; ctx.lineWidth = 2
  for (let k = 0; k < 14; k++) { const xx = x + 6 + k * (w - 12) / 13; ctx.beginPath(); ctx.moveTo(xx, top + 2); ctx.lineTo(xx + (k % 2 ? 5 : -5), top - 7 - (k % 3) * 2); ctx.stroke() }
  const occ = s.occ || []
  if (occ.length) drawBaby(ctx, cx, top - 12, 0.66, occ[0].b, now)
  else { ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.font = 'bold 18px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('✦', cx, top - 14 + Math.sin(now / 300) * 3) }
  // placa
  const py = y + bodyH + 2
  ctx.fillStyle = '#b8860b'; ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 1.2; rr(ctx, x + 1, py, w - 2, plateH, 7); ctx.fill(); ctx.stroke()
  ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
  ctx.font = `bold ${w < 62 ? 9 : 10}px system-ui`; ctx.fillText('⭐ PESEBRE', cx, py + 8.5)
  ctx.font = `${w < 62 ? 9 : 10}px system-ui`; ctx.fillText('niño Jesús', cx, py + 19)
  ctx.restore()
}

export function drawStar(ctx, x, y, R, now, glow = 1) {
  ctx.save(); ctx.translate(x, y)
  const g = ctx.createRadialGradient(0, 0, 2, 0, 0, R * 4 * glow)
  g.addColorStop(0, 'rgba(255,245,200,.9)'); g.addColorStop(0.25, 'rgba(255,220,120,.35)'); g.addColorStop(1, 'rgba(255,220,120,0)')
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R * 4 * glow, 0, 6.2832); ctx.fill()
  ctx.rotate(Math.sin(now / 900) * 0.06)
  ctx.fillStyle = '#fff6c8'
  ctx.beginPath()
  for (let k = 0; k < 16; k++) { const a = k / 16 * 6.2832 - Math.PI / 2, rr2 = k % 2 ? R * 0.28 : k % 4 === 0 ? R * (k === 8 ? 1.9 : 1) : R * 0.62; ctx.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2) }
  ctx.closePath(); ctx.fill()
  ctx.restore()
}

// el portal: noche, estrella, cuadra de madera, paja, buey y mula
export function drawStable(ctx, W, top, floorY, now, deco) {
  const H = floorY - top
  const sky = ctx.createLinearGradient(0, top, 0, floorY)
  sky.addColorStop(0, '#0a0f2e'); sky.addColorStop(1, '#2a2c64')
  ctx.fillStyle = sky; ctx.fillRect(0, top, W, H + 14)
  ctx.fillStyle = '#fff'
  for (let k = 0; k < 40; k++) { const sx = (k * 97 + 13) % W, sy = top + ((k * 53) % Math.max(1, H * 0.5)); ctx.globalAlpha = 0.35 + 0.5 * Math.abs(Math.sin(now / 700 + k)); ctx.fillRect(sx, sy, k % 5 ? 1.5 : 2.2, k % 5 ? 1.5 : 2.2) }
  ctx.globalAlpha = 1
  // colinas
  ctx.fillStyle = '#1c2148'; ctx.beginPath(); ctx.moveTo(0, top + H * 0.62); ctx.quadraticCurveTo(W * 0.3, top + H * 0.48, W * 0.6, top + H * 0.6); ctx.quadraticCurveTo(W * 0.85, top + H * 0.5, W, top + H * 0.58); ctx.lineTo(W, floorY); ctx.lineTo(0, floorY); ctx.fill()
  // estrella de Belén con su rayo
  const sx = W * 0.8, sy = deco + 40
  ctx.fillStyle = 'rgba(255,236,170,.10)'; ctx.beginPath(); ctx.moveTo(sx - 4, sy); ctx.lineTo(sx + 4, sy); ctx.lineTo(W * 0.42, floorY); ctx.lineTo(W * 0.12, floorY); ctx.closePath(); ctx.fill()
  drawStar(ctx, sx, sy, 11, now)
  // cuadra: pared del fondo y tejado
  const wallTop = top + H * 0.36
  ctx.fillStyle = '#6e4a2c'; ctx.fillRect(0, wallTop, W * 0.66, floorY - wallTop)
  ctx.strokeStyle = 'rgba(40,22,10,.45)'; ctx.lineWidth = 1.5
  for (let xx = 0; xx < W * 0.66; xx += 16) { ctx.beginPath(); ctx.moveTo(xx, wallTop); ctx.lineTo(xx, floorY); ctx.stroke() }
  // ventanuco con el buey y la mula
  const wx = W * 0.06, wy = wallTop + 8, ww = W * 0.4, wh = Math.min(56, H * 0.24)
  ctx.fillStyle = '#2a1a10'; rr(ctx, wx, wy, ww, wh, 6); ctx.fill()
  drawOx(ctx, wx + ww * 0.3, wy + wh * 0.62, wh * 0.36, now)
  drawMule(ctx, wx + ww * 0.72, wy + wh * 0.62, wh * 0.34, now)
  ctx.strokeStyle = '#4a2e18'; ctx.lineWidth = 4; rr(ctx, wx, wy, ww, wh, 6); ctx.stroke()
  // tejado de paja
  ctx.fillStyle = '#b88a3e'; ctx.beginPath(); ctx.moveTo(-6, wallTop + 6); ctx.lineTo(W * 0.36, top + H * 0.1); ctx.lineTo(W * 0.7, wallTop + 4); ctx.lineTo(W * 0.66, wallTop + 12); ctx.lineTo(W * 0.36, top + H * 0.18); ctx.lineTo(-6, wallTop + 16); ctx.closePath(); ctx.fill()
  ctx.strokeStyle = '#8a6224'; ctx.lineWidth = 1.2
  for (let k = 0; k < 18; k++) { const t = k / 17, xx = -6 + t * (W * 0.7 + 6), yy = xx < W * 0.36 ? wallTop + 6 - (xx + 6) / (W * 0.36 + 6) * (wallTop + 6 - top - H * 0.1) : top + H * 0.1 + (xx - W * 0.36) / (W * 0.34) * (wallTop - 6 - top - H * 0.1); ctx.beginPath(); ctx.moveTo(xx, yy); ctx.lineTo(xx + 3, yy + 9); ctx.stroke() }
  // poste
  ctx.fillStyle = '#5e3a1c'; ctx.fillRect(W * 0.64, wallTop, 8, floorY - wallTop)
  // farol
  const lx = W * 0.56, ly = wallTop + 28
  const lg = ctx.createRadialGradient(lx, ly, 2, lx, ly, 46); lg.addColorStop(0, 'rgba(255,200,110,.55)'); lg.addColorStop(1, 'rgba(255,200,110,0)')
  ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(lx, ly, 46, 0, 6.2832); ctx.fill()
  ctx.strokeStyle = '#2a1a10'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(lx, wallTop); ctx.lineTo(lx, ly - 7); ctx.stroke()
  ctx.fillStyle = '#ffcf6a'; rr(ctx, lx - 5, ly - 7, 10, 13, 3); ctx.fill()
  // suelo de paja
  ctx.fillStyle = '#d8ad55'; ctx.fillRect(0, floorY - 6, W, 20)
  ctx.strokeStyle = '#b8862e'; ctx.lineWidth = 1.3
  for (let k = 0; k < 40; k++) { const xx = (k * 37) % W; ctx.beginPath(); ctx.moveTo(xx, floorY - 2); ctx.lineTo(xx + (k % 2 ? 7 : -7), floorY - 8 - (k % 3) * 2); ctx.stroke() }
}
function drawOx(ctx, x, y, r, now) {
  ctx.save(); ctx.translate(x, y + Math.sin(now / 900) * 1.5)
  ctx.strokeStyle = '#efe6d2'; ctx.lineWidth = r * 0.18; ctx.lineCap = 'round'
  ctx.beginPath(); ctx.moveTo(-r * 0.8, -r * 0.6); ctx.quadraticCurveTo(-r * 1.4, -r * 0.9, -r * 1.2, -r * 1.4); ctx.moveTo(r * 0.8, -r * 0.6); ctx.quadraticCurveTo(r * 1.4, -r * 0.9, r * 1.2, -r * 1.4); ctx.stroke()
  ctx.fillStyle = '#8a5a34'; ctx.beginPath(); ctx.ellipse(0, 0, r, r * 0.95, 0, 0, 6.2832); ctx.fill()
  ctx.fillStyle = '#c89a74'; ctx.beginPath(); ctx.ellipse(0, r * 0.5, r * 0.62, r * 0.42, 0, 0, 6.2832); ctx.fill()
  ctx.fillStyle = '#3a2416'; circ(ctx, -r * 0.2, r * 0.5, r * 0.08); circ(ctx, r * 0.2, r * 0.5, r * 0.08)
  ctx.strokeStyle = '#2a1a10'; ctx.lineWidth = r * 0.1; for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(s * r * 0.38, -r * 0.12, r * 0.13, 0.2, 2.9); ctx.stroke() }
  // vaho
  const t = (now / 1600) % 1
  ctx.fillStyle = `rgba(255,255,255,${0.3 * (1 - t)})`; circ(ctx, r * 0.3 + t * r * 0.8, r * 0.9 + t * r * 0.2, r * (0.15 + t * 0.3))
  ctx.restore()
}
function drawMule(ctx, x, y, r, now) {
  ctx.save(); ctx.translate(x, y + Math.sin(now / 800 + 1) * 1.5)
  ctx.fillStyle = '#8f8a92'
  for (const s of [-1, 1]) { ctx.save(); ctx.translate(s * r * 0.45, -r * 0.8); ctx.rotate(s * 0.35); ctx.beginPath(); ctx.ellipse(0, -r * 0.35, r * 0.2, r * 0.55, 0, 0, 6.2832); ctx.fill(); ctx.restore() }
  ctx.beginPath(); ctx.ellipse(0, 0, r * 0.85, r, 0, 0, 6.2832); ctx.fill()
  ctx.fillStyle = '#d8d2d8'; ctx.beginPath(); ctx.ellipse(0, r * 0.55, r * 0.55, r * 0.42, 0, 0, 6.2832); ctx.fill()
  ctx.fillStyle = '#3a2a30'; circ(ctx, -r * 0.18, r * 0.55, r * 0.07); circ(ctx, r * 0.18, r * 0.55, r * 0.07)
  ctx.strokeStyle = '#2a1a10'; ctx.lineWidth = r * 0.1; for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(s * r * 0.36, -r * 0.1, r * 0.12, 0.2, 2.9); ctx.stroke() }
  ctx.restore()
}

// persona de pie (Mario, José): cuerpo sencillo + cabeza chibi
export function drawPerson(ctx, x, y, r, o) {
  const now = o.now || 0
  ctx.save(); ctx.translate(x, y)
  if (o.rot) ctx.rotate(o.rot)
  const body = o.body || '#4f6b34'
  if (o.staff) { ctx.strokeStyle = '#6b4424'; ctx.lineWidth = r * 0.14; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(r * 1.2, r * 2.55); ctx.lineTo(r * 1.2, -r * 0.2); ctx.quadraticCurveTo(r * 1.2, -r * 0.75, r * 0.85, -r * 0.6); ctx.stroke() }
  ctx.fillStyle = body
  const len = o.robe ? 2.6 : 2.2
  ctx.beginPath(); ctx.moveTo(-r * 0.55, r * 0.78); ctx.quadraticCurveTo(-r * 0.95, r * 0.9, -r * 0.95, r * 1.6); ctx.lineTo(-r * (o.robe ? 1.1 : 0.9), r * len); ctx.lineTo(r * (o.robe ? 1.1 : 0.9), r * len); ctx.lineTo(r * 0.95, r * 1.6); ctx.quadraticCurveTo(r * 0.95, r * 0.9, r * 0.55, r * 0.78); ctx.closePath(); ctx.fill()
  if (o.robe) { ctx.fillStyle = o.sash || '#c9a36a'; ctx.fillRect(-r * 0.95, r * 1.55, r * 1.9, r * 0.18) }
  if (!o.robe) { // piernas y botas
    ctx.fillStyle = '#3f5a2a'; ctx.fillRect(-r * 0.62, r * 2.15, r * 0.5, r * 0.32); ctx.fillRect(r * 0.12, r * 2.15, r * 0.5, r * 0.32)
    ctx.fillStyle = '#1d1d1d'; rr(ctx, -r * 0.7, r * 2.42, r * 0.62, r * 0.18, r * 0.08); ctx.fill(); rr(ctx, r * 0.08, r * 2.42, r * 0.62, r * 0.18, r * 0.08); ctx.fill()
  }
  if (o.flag) { ctx.fillStyle = '#c60b1e'; ctx.fillRect(-r * 0.7, r * 1.1, r * 0.36, r * 0.24); ctx.fillStyle = '#ffc400'; ctx.fillRect(-r * 0.7, r * 1.16, r * 0.36, r * 0.12) }
  const arm = (s, ang) => { ctx.fillStyle = body; ctx.save(); ctx.translate(s * r * 0.82, r * 1.0); ctx.rotate(s * ang); rr(ctx, -r * 0.16, 0, r * 0.32, r * 0.62, r * 0.16); ctx.fill(); ctx.fillStyle = o.skin || SKIN; circ(ctx, 0, r * 0.64, r * 0.15); ctx.restore() }
  arm(-1, o.salute ? 0.3 : o.wave ? -2.4 + Math.sin(now / 150) * 0.3 : 0.25)
  arm(1, o.salute ? -2.2 : o.staff ? -0.5 : 0.25)
  ctx.restore()
  drawHead(ctx, x, y, r, { ...o.head, now })
}
