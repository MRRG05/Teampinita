// Finales en canvas para los combates. c = segundos desde que empieza la escena.
function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath() }
const COLS = ['#ff5a6e', '#ffe066', '#7dffb0', '#7fd3ff', '#b48cff']

function titulo(ctx, W, y, txt, max = 28) {
  let px = max; do ctx.font = `900 ${px}px system-ui`; while (ctx.measureText(txt).width > W - 24 && --px > 16)
  ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.lineJoin = 'round'
  const g = ctx.createLinearGradient(W / 2 - 140, 0, W / 2 + 140, 0); COLS.forEach((c, k) => g.addColorStop(k / 4, c))
  ctx.fillStyle = g; ctx.strokeText(txt, W / 2, y); ctx.fillText(txt, W / 2, y)
}

// Créditos de cierre de la liga: van en el combate del último día. gente: nombres; caras: lo de makeFaces(). Duran unos 5 s.
export function creditos(ctx, { W, H, c, barY = 68, gente, caras, texto = '¡NAVIDAD SALVADA!', adios = '¡Felices Reyes, Team Piñita! 👑🥂' }) {
  ctx.fillStyle = `rgba(8,4,24,${Math.min(0.88, c * 1.2)})`; ctx.fillRect(0, 0, W, H)
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
  const y0 = Math.max(barY - 10, H * 0.12)
  ctx.globalAlpha = Math.min(1, c * 2)
  titulo(ctx, W, y0, texto)
  ctx.font = '800 14px system-ui'; ctx.fillStyle = '#fff'; ctx.fillText('Liga Team Piñita 2026 · los 14 + Piñita 🍍', W / 2, y0 + 30)
  ctx.globalAlpha = 1
  const colW = Math.min(170, W / 2 - 10), rowH = Math.min(30, (H - y0 - 120) / 7)
  gente.forEach((who, i) => {
    const k = Math.min(1, Math.max(0, (c - 0.4 - i * 0.12) / 0.3)); if (k <= 0) return
    const col = i % 2, x = W / 2 + (col ? 8 : -8 - colW), y = y0 + 64 + Math.floor(i / 2) * rowH
    ctx.globalAlpha = k
    ctx.fillStyle = `hsla(${i * 26},70%,55%,.25)`; rr(ctx, x + (1 - k) * (col ? 30 : -30), y - rowH / 2 + 2, colW, rowH - 4, 8); ctx.fill()
    caras.face(ctx, who.toLowerCase(), x + 6 + rowH * 0.42, y, rowH * 0.42)
    ctx.textAlign = 'left'; ctx.font = '800 13px system-ui'; ctx.fillStyle = '#fff'; ctx.fillText(who, x + 14 + rowH * 0.84, y)
    ctx.textAlign = 'center'; ctx.globalAlpha = 1
  })
  if (c > 2.4) { ctx.globalAlpha = Math.min(1, (c - 2.4) * 2); ctx.font = '900 16px system-ui'; ctx.fillStyle = '#ffe066'; ctx.fillText(adios, W / 2, Math.min(H - 30, y0 + 64 + 7 * rowH + 14)); ctx.globalAlpha = 1 }
}

// Embolioman ha caído, pero la liga sigue: presume de lo de debajo de la lona, la lona se le revuelve y él se guarda algo por si acaso.
// malo: su dibujo dolorido. Dura CAIDA segundos; GOLPES son los momentos con sonido (sale, lona, imán, huida).
export const CAIDA = 12.5, GOLPES = [1.7, 4.9, 7.5, 10.1]
const DICE = [[2.1, 4.7, '¿Ganar? ¡Si todavía me queda ESTO! 😤'], [5.4, 7.3, 'Eh, eh… quieto. Que soy yo. 😰'], [7.8, 10.1, 'Esto me lo guardo. Por si acaso.']]
const paso = (c, a, d) => { const k = Math.min(1, Math.max(0, (c - a) / d)); return k * k * (3 - 2 * k) }
function bocadillo(ctx, W, x, y, txt, k) {
  ctx.font = '800 14px system-ui'
  const max = Math.min(190, W * 0.56), ls = ['']
  for (const w of txt.split(' ')) { const t = (ls[ls.length - 1] + ' ' + w).trim(); if (ctx.measureText(t).width > max - 22 && ls[ls.length - 1]) ls.push(w); else ls[ls.length - 1] = t }
  const w = Math.max(...ls.map((l) => ctx.measureText(l).width)) + 22, h = ls.length * 18 + 14, bx = Math.min(W - w - 8, Math.max(8, x - w * 0.3)), by = y - h - 9
  ctx.save(); ctx.globalAlpha = k; ctx.translate(x, y); ctx.scale(0.7 + 0.3 * k, 0.7 + 0.3 * k); ctx.translate(-x, -y)
  ctx.fillStyle = '#fff'; rr(ctx, bx, by, w, h, 11); ctx.fill(); ctx.beginPath(); ctx.moveTo(x - 4, by + h - 1); ctx.lineTo(x + 12, by + h - 1); ctx.lineTo(x + 2, y + 2); ctx.fill()
  ctx.fillStyle = '#2a0f18'; ls.forEach((l, i) => ctx.fillText(l, bx + w / 2, by + 16 + i * 18)); ctx.restore()
}
// De souvenir: herradura roja con una piña pegada
function iman(ctx, x, y, u, c) {
  ctx.save(); ctx.translate(x, y); ctx.scale(u, u); ctx.rotate(Math.sin(c * 4) * 0.12)
  ctx.fillStyle = 'rgba(255,224,102,.22)'; for (let i = 0; i < 8; i++) { ctx.rotate(Math.PI / 4); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-7, -34); ctx.lineTo(7, -34); ctx.fill() }
  ctx.lineCap = 'butt'
  for (const [col, w] of [['#4a0a14', 13], ['#e0303f', 9]]) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(-10, -14); ctx.lineTo(-10, 2); ctx.arc(0, 2, 10, Math.PI, 0, true); ctx.lineTo(10, -14); ctx.stroke() }
  ctx.fillStyle = '#eef2f8'; ctx.fillRect(-14.5, -18, 9, 8); ctx.fillRect(5.5, -18, 9, 8)
  ctx.fillStyle = '#3fae5a'; ctx.beginPath(); ctx.moveTo(0, 4); ctx.lineTo(-6, -4); ctx.lineTo(-2, -1); ctx.lineTo(0, -7); ctx.lineTo(2, -1); ctx.lineTo(6, -4); ctx.fill()
  ctx.fillStyle = '#ffd23f'; ctx.strokeStyle = '#a86a00'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(0, 10, 6, 8, 0, 0, 7); ctx.fill(); ctx.stroke()
  ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(-4, 6); ctx.lineTo(4, 14); ctx.moveTo(4, 6); ctx.lineTo(-4, 14); ctx.stroke()
  ctx.restore()
}
export function caida(ctx, { W, H, c, barY = 68, malo }) {
  ctx.fillStyle = `rgba(8,4,24,${Math.min(0.92, c * 1.2)})`; ctx.fillRect(0, 0, W, H)
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
  const y0 = Math.max(barY + 10, H * 0.17)
  ctx.globalAlpha = Math.min(1, c * 2)
  titulo(ctx, W, y0, '¡EMBOLIOMAN HA CAÍDO!')
  ctx.font = '800 14px system-ui'; ctx.fillStyle = '#fff'; ctx.fillText('Los regalos vuelven al podio 🎁', W / 2, y0 + 32)
  // la lona: al principio, lucecitas; cuando él presume, se le revuelve
  const k = paso(c, 1, 0.8), suelo = H * 0.76, u = Math.min(1.35, W / 320, H / 440)
  const furia = paso(c, 4.9, 0.4) * (1 - paso(c, 7.2, 0.6)), solo = paso(c, 10.2, 0.9)
  if (k > 0) {
    const tira = Math.max(0, Math.sin(c * 9)) * 2 + furia * (8 + Math.sin(c * 31) * 6), x = W * (0.66 - 0.16 * solo)
    ctx.globalAlpha = k; ctx.save(); ctx.translate(x + furia * Math.sin(c * 47) * 3, suelo + (1 - k) * 30); ctx.scale(u * (1 + furia * 0.1), u * (1 + furia * 0.16)); ctx.rotate(-furia * 0.07)
    ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.beginPath(); ctx.ellipse(0, 4, 88, 12, 0, 0, 7); ctx.fill()
    ctx.lineJoin = 'round'; ctx.fillStyle = '#6d2436'; ctx.strokeStyle = '#d8b06a'; ctx.lineWidth = 2.5
    ctx.beginPath(); ctx.moveTo(-76, 0); ctx.quadraticCurveTo(-80, -62, -46, -100 + tira); ctx.quadraticCurveTo(-28, -126, -4, -114); ctx.quadraticCurveTo(24, -132 - tira, 46, -92); ctx.quadraticCurveTo(82, -56, 76, 0)
    for (let i = 0; i < 5; i++) ctx.quadraticCurveTo(61 - i * 30.4, 9, 45.6 - i * 30.4, 0)
    ctx.fill(); ctx.stroke()
    ctx.strokeStyle = '#43121f'; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(-44, -92); ctx.quadraticCurveTo(-38, -48, -28, -6); ctx.moveTo(-2, -106); ctx.quadraticCurveTo(8, -50, 12, -6); ctx.moveTo(44, -86); ctx.quadraticCurveTo(48, -40, 46, -6); ctx.stroke()
    const [halo, luz] = furia > 0.3 ? ['rgba(255,60,40,.35)', '#ff6a4a'] : ['rgba(255,190,70,.25)', '#ffd98a']
    for (const [lx, ly, f] of [[-32, -66, 0], [-4, -84, 2], [28, -62, 4], [6, -40, 1]]) if (furia > 0.3 || Math.sin(c * 5 + f * 2) > 0.1) { ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(lx, ly, 12 + furia * 5, 0, 7); ctx.fill(); ctx.fillStyle = luz; ctx.beginPath(); ctx.arc(lx, ly, 4 + furia * 2, 0, 7); ctx.fill() }
    ctx.restore()
  }
  // él, con una tirita: sale, se echa atrás y se va corriendo
  const m = paso(c, 1.7, 0.5)
  if (m > 0 && solo < 1 && malo) {
    const s = Math.min(112, W * 0.3, H * 0.22), huye = paso(c, 10.1, 0.8)
    const x = W * 0.2 - (1 - m) * W * 0.5 - furia * W * 0.035 - huye * W * 0.6, y = suelo + 4 - Math.abs(Math.sin(c * (huye > 0 ? 16 : 3))) * (huye > 0 ? 12 : 3)
    ctx.globalAlpha = 1; ctx.save(); ctx.translate(x, y); ctx.rotate(-0.06 - furia * 0.14)
    if (malo.complete && malo.naturalWidth) ctx.drawImage(malo, -s / 2, -s, s, s)
    ctx.translate(s * 0.2, -s * 0.66); ctx.rotate(0.5); ctx.fillStyle = '#ffe3c2'; ctx.strokeStyle = '#b98a5a'; ctx.lineWidth = 1
    for (const g of [0, Math.PI / 2]) { ctx.save(); ctx.rotate(g); rr(ctx, -s * 0.11, -s * 0.032, s * 0.22, s * 0.064, 3); ctx.fill(); ctx.stroke(); ctx.restore() }
    ctx.restore()
    const im = paso(c, 7.5, 0.3) * (1 - paso(c, 9.3, 0.5)); if (im > 0) iman(ctx, x + s * 0.5, y - s * 0.3 + (1 - im) * 12, im * s / 62, c)
    for (const [a, b, txt] of DICE) if (c > a && c < b) bocadillo(ctx, W, x + s * 0.15, y - s - 2, txt, Math.min(paso(c, a, 0.18), 1 - paso(c, b - 0.15, 0.15)))
  }
  if (solo > 0) { ctx.globalAlpha = solo; ctx.font = '900 16px system-ui'; ctx.fillStyle = '#ffe066'; ctx.fillText('Pero... ¿y lo de debajo de la lona?', W / 2, Math.min(H - 24, suelo + 44)) }
  ctx.globalAlpha = 1
}
