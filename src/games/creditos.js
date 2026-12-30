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

// Embolioman ha caído, pero la liga sigue: lo de debajo de la lona se queda ahí, dando lucecitas
export function caida(ctx, { W, H, c, barY = 68 }) {
  ctx.fillStyle = `rgba(8,4,24,${Math.min(0.9, c * 1.2)})`; ctx.fillRect(0, 0, W, H)
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
  const y0 = Math.max(barY + 10, H * 0.17)
  ctx.globalAlpha = Math.min(1, c * 2)
  titulo(ctx, W, y0, '¡EMBOLIOMAN HA CAÍDO!')
  ctx.font = '800 14px system-ui'; ctx.fillStyle = '#fff'; ctx.fillText('Los regalos vuelven al podio 🎁', W / 2, y0 + 32)
  const k = Math.min(1, Math.max(0, (c - 1.5) / 0.8))
  if (k > 0) {
    const u = Math.min(1.5, W / 270, H / 400), sube = (1 - k) * 30, tira = Math.max(0, Math.sin(c * 9)) * (c > 3 ? 5 : 1.5)
    ctx.globalAlpha = k; ctx.save(); ctx.translate(W / 2, H * 0.68 + sube); ctx.scale(u, u)
    ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.beginPath(); ctx.ellipse(0, 4, 88, 12, 0, 0, 7); ctx.fill()
    ctx.lineJoin = 'round'; ctx.fillStyle = '#6d2436'; ctx.strokeStyle = '#d8b06a'; ctx.lineWidth = 2.5
    ctx.beginPath(); ctx.moveTo(-76, 0); ctx.quadraticCurveTo(-80, -62, -46, -100 + tira); ctx.quadraticCurveTo(-28, -126, -4, -114); ctx.quadraticCurveTo(24, -132 - tira, 46, -92); ctx.quadraticCurveTo(82, -56, 76, 0)
    for (let i = 0; i < 5; i++) ctx.quadraticCurveTo(61 - i * 30.4, 9, 45.6 - i * 30.4, 0)
    ctx.fill(); ctx.stroke()
    ctx.strokeStyle = '#43121f'; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(-44, -92); ctx.quadraticCurveTo(-38, -48, -28, -6); ctx.moveTo(-2, -106); ctx.quadraticCurveTo(8, -50, 12, -6); ctx.moveTo(44, -86); ctx.quadraticCurveTo(48, -40, 46, -6); ctx.stroke()
    for (const [x, y, f] of [[-32, -66, 0], [-4, -84, 2], [28, -62, 4], [6, -40, 1]]) if (Math.sin(c * 5 + f * 2) > 0.1) { ctx.fillStyle = 'rgba(255,190,70,.25)'; ctx.beginPath(); ctx.arc(x, y, 12, 0, 7); ctx.fill(); ctx.fillStyle = '#ffd98a'; ctx.beginPath(); ctx.arc(x, y, 4, 0, 7); ctx.fill() }
    ctx.restore()
    ctx.font = '900 16px system-ui'; ctx.fillStyle = '#ffe066'; ctx.fillText('Pero... ¿y lo de debajo de la lona?', W / 2, H * 0.68 + 48)
  }
  ctx.globalAlpha = 1
}
