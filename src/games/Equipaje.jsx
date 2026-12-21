import { useEffect, useRef, useState } from 'react'
import { makeRng } from './rng'
import { Ready, HUD, useCountdown, Scene, Summary } from './common'
import { sfx } from './sfx'

// Equipaje perdido (día de Esther, la azafata). 165 s en 3 fases, con 3 combates contra Embolioman sobre la mecánica de "Atrapa".
// Se ha abierto la bodega del vuelo TP2412 Madrid → Sevilla y las maletas del Team Piñita caen en paracaídas.
// Arrastra el dedo (en cualquier parte) para pilotar el avión y recógelas; esquiva tormentas, rayos y pájaros.
//  🧳 maleta +50 · 🏷️ maleta con nombre +150 · 💗 maleta de Esther +300 · 🎁 regalo +80 (fase 3)
//  ☕ carrito de café: imán 6 s · 💺 cinturón abrochado: inmune 7 s
//  ⛈️ nube −100 · ⚡ rayo −150 · 🐦 pájaro −60 (y rompen la racha). Cada 5 seguidos: +50.
//  Al aterrizar, bonus de puntualidad según los golpes recibidos.
const TIME = 165
const PH = 55000
const BOSS_AT = 40000 // en cada fase, los últimos 15 s son el combate contra Embolioman
const PHASES = [
  { at: 0, name: 'Embarque en Barajas', desc: '¡Se ha abierto la bodega!' },
  { at: PH, name: 'Tormenta en Despeñaperros', desc: 'Nubes negras y rayos ⚡' },
  { at: PH * 2, name: 'Nochebuena en Sevilla', desc: 'Regalos, palomas… ¡y aterrizaje!' },
]
const BOSSES = [
  { hp: 28, bonus: 400, name: 'Embolioman', desc: '¡Viene a robar la Navidad! Tu avión dispara solo' },
  { hp: 42, bonus: 500, name: 'Embolioman furioso', desc: 'Ahora lanza rayos… ¡esquiva!' },
  { hp: 60, bonus: 800, name: 'Embolioman FINAL', desc: '¡Derríbalo y rescata a Piñita!' },
]
const inBossWindow = (t) => t % PH >= BOSS_AT
const NAMES = ['Mabel', 'Cristina', 'Pablo', 'Antonio', 'Michel', 'Mario', 'Paula', 'Andrea', 'Alvarito', 'Carmen', 'Camille', 'Miguel', 'Claudia']
const BAGS = ['#e0473f', '#2f7de1', '#2fae6b', '#8a52d6', '#f08a24', '#1fb3b3', '#d64f8f', '#556070']
const SKY = [
  ['#3d9bff', '#bfe4ff'],
  ['#232a45', '#5b6584'],
  ['#160f3d', '#ff8f57'],
]
const phaseAt = (t) => (t < PH ? 0 : t < PH * 2 ? 1 : 2)
const TOTAL = TIME * 1000

function buildPlan(seed, names) {
  const r = makeRng(seed)
  const items = []
  let t = 900
  while (t < TOTAL - 1800) {
    const ph = phaseAt(t)
    const x = r.next()
    const pStorm = [0.07, 0.2, 0.11][ph], pBird = [0, 0, 0.09][ph], pNamed = [0.12, 0.1, 0.12][ph]
    const pEsther = [0.012, 0.015, 0.02][ph], pGift = [0, 0, 0.18][ph], pCoffee = 0.03, pBelt = [0.02, 0.045, 0.03][ph]
    let kind = 'bag', acc = 0
    for (const [k, p] of [['storm', pStorm], ['bird', pBird], ['named', pNamed], ['esther', pEsther], ['gift', pGift], ['coffee', pCoffee], ['belt', pBelt]]) {
      acc += p; if (x < acc) { kind = k; break }
    }
    const k = [0.36, 0.44, 0.5][ph] + r.next() * 0.16 + (t % PH) / 400000
    const it = { at: t, kind, x: 0.1 + r.next() * 0.8, k: kind === 'storm' ? k * 0.62 : k, wob: r.next() * 6, color: r.pick(BAGS), taken: false }
    if (kind === 'named') it.name = r.pick(names)
    if (kind === 'bird') { it.dir = r.next() < 0.5 ? 1 : -1; it.y = 0.18 + r.next() * 0.5; it.k = 0.32 + r.next() * 0.18 }
    if (kind === 'storm') it.size = 0.9 + r.next() * 0.5 + ph * 0.15
    items.push(it)
    t += [600, 540, 430][ph] + r.next() * 320
    if (inBossWindow(t)) t = (ph + 1) * PH + 1800
  }
  // rayos: avisan 1,1 s antes y caen 0,35 s (fase 2 a menudo, fase 3 de vez en cuando)
  const bolts = []
  t = PH + 4000
  while (t < TOTAL - 2500) {
    const ph = phaseAt(t)
    bolts.push({ at: t, x: 0.12 + r.next() * 0.76 })
    if (ph === 1 && t > PH + 30000 && r.next() < 0.3) bolts.push({ at: t + 600, x: 0.12 + r.next() * 0.76 })
    t += (ph === 1 ? 3200 : 5600) + r.next() * 1800
    if (inBossWindow(t)) t = (ph + 1) * PH + 3000
  }
  return { items, bolts }
}

const lerp = (a, b, f) => a + (b - a) * f
function mix(c1, c2, f) {
  const p = (c) => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16))
  const a = p(c1), b = p(c2)
  return `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], f))).join(',')})`
}
function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h) }

function drawCloud(ctx, x, y, s, fill) {
  ctx.fillStyle = fill
  ctx.beginPath()
  ctx.arc(x - 22 * s, y + 4 * s, 16 * s, 0, 7); ctx.arc(x, y - 6 * s, 22 * s, 0, 7)
  ctx.arc(x + 22 * s, y + 2 * s, 17 * s, 0, 7); ctx.arc(x + 4 * s, y + 10 * s, 18 * s, 0, 7)
  ctx.fill()
}
function drawStorm(ctx, x, y, s, now, wob) {
  ctx.save(); ctx.translate(x, y)
  ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 14
  drawCloud(ctx, 0, 0, s, '#3d4257'); ctx.shadowBlur = 0
  drawCloud(ctx, 0, -4 * s, s * 0.82, '#555b74')
  // cara enfadada
  ctx.strokeStyle = '#11131c'; ctx.lineWidth = 3 * s; ctx.lineCap = 'round'
  ctx.beginPath(); ctx.moveTo(-14 * s, -10 * s); ctx.lineTo(-4 * s, -5 * s); ctx.moveTo(14 * s, -10 * s); ctx.lineTo(4 * s, -5 * s); ctx.stroke()
  ctx.fillStyle = '#ffe066'; ctx.beginPath(); ctx.arc(-8 * s, -1 * s, 2.6 * s, 0, 7); ctx.arc(8 * s, -1 * s, 2.6 * s, 0, 7); ctx.fill()
  ctx.beginPath(); ctx.moveTo(-7 * s, 9 * s); ctx.quadraticCurveTo(0, 4 * s, 7 * s, 9 * s); ctx.stroke()
  // rayito que parpadea
  if (Math.sin(now / 90 + wob * 3) > 0.6) {
    ctx.fillStyle = '#ffe14a'; ctx.beginPath()
    ctx.moveTo(4 * s, 18 * s); ctx.lineTo(-4 * s, 32 * s); ctx.lineTo(2 * s, 32 * s); ctx.lineTo(-4 * s, 44 * s); ctx.lineTo(10 * s, 28 * s); ctx.lineTo(4 * s, 28 * s); ctx.lineTo(10 * s, 18 * s); ctx.fill()
  }
  // lluvia
  ctx.strokeStyle = 'rgba(160,190,255,.6)'; ctx.lineWidth = 1.5
  for (let i = 0; i < 5; i++) { const rx = (-20 + i * 10) * s, ry = 20 * s + ((now / 4 + i * 13) % 26); ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 3, ry + 8); ctx.stroke() }
  ctx.restore()
}
function drawChute(ctx, x, y, w, col) {
  ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 1
  ctx.beginPath(); ctx.moveTo(x - w / 2, y); ctx.lineTo(x - w * 0.8, y - 26); ctx.moveTo(x + w / 2, y); ctx.lineTo(x + w * 0.8, y - 26); ctx.moveTo(x, y); ctx.lineTo(x, y - 30); ctx.stroke()
  ctx.beginPath(); ctx.moveTo(x - w * 0.95, y - 24); ctx.quadraticCurveTo(x, y - 62, x + w * 0.95, y - 24)
  ctx.quadraticCurveTo(x + w * 0.5, y - 30, x, y - 26); ctx.quadraticCurveTo(x - w * 0.5, y - 30, x - w * 0.95, y - 24); ctx.fillStyle = col; ctx.fill()
  ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.moveTo(x - 6, y - 27); ctx.quadraticCurveTo(x, y - 52, x + 6, y - 27); ctx.fill()
}
function drawBag(ctx, x, y, col, label, special) {
  const w = 34, h = 26
  drawChute(ctx, x, y - h / 2, w, special === 'esther' ? '#ff7eb6' : special === 'named' ? '#ffd23f' : '#ff5a5a')
  if (special) { ctx.shadowColor = special === 'esther' ? '#ff7eb6' : '#ffd23f'; ctx.shadowBlur = 18 }
  ctx.fillStyle = col; rr(ctx, x - w / 2, y - h / 2, w, h, 6); ctx.fill(); ctx.shadowBlur = 0
  ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(x - w / 2 + 7, y - h / 2, 4, h); ctx.fillRect(x + w / 2 - 11, y - h / 2, 4, h)
  ctx.strokeStyle = '#2b2b33'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x - 7, y - h / 2); ctx.lineTo(x - 7, y - h / 2 - 5); ctx.lineTo(x + 7, y - h / 2 - 5); ctx.lineTo(x + 7, y - h / 2); ctx.stroke()
  ctx.fillStyle = 'rgba(255,255,255,.25)'; rr(ctx, x - w / 2 + 3, y - h / 2 + 3, w - 6, 5, 3); ctx.fill()
  if (special === 'esther') {
    ctx.fillStyle = '#fff'; ctx.font = '13px system-ui'; ctx.fillText('💗', x, y + 1)
  }
  if (label) {
    ctx.font = 'bold 12px system-ui'
    const tw = ctx.measureText(label).width + 10
    ctx.fillStyle = special === 'esther' ? '#ff7eb6' : '#ffe066'; rr(ctx, x - tw / 2, y + h / 2 + 3, tw, 16, 5); ctx.fill()
    ctx.fillStyle = '#3a2400'; ctx.fillText(label, x, y + h / 2 + 11.5)
  }
}
function drawGift(ctx, x, y, col) {
  drawChute(ctx, x, y - 13, 30, '#46c46e')
  ctx.fillStyle = col; rr(ctx, x - 15, y - 13, 30, 26, 4); ctx.fill()
  ctx.fillStyle = '#ffe066'; ctx.fillRect(x - 3, y - 13, 6, 26); ctx.fillRect(x - 15, y - 3, 30, 6)
  ctx.beginPath(); ctx.ellipse(x - 6, y - 16, 6, 4, -0.5, 0, 7); ctx.ellipse(x + 6, y - 16, 6, 4, 0.5, 0, 7); ctx.fill()
}
function drawBubble(ctx, x, y, emoji, label, now, col) {
  const p = 1 + Math.sin(now / 160) * 0.06
  ctx.save(); ctx.translate(x, y); ctx.scale(p, p)
  ctx.shadowColor = col; ctx.shadowBlur = 16
  ctx.fillStyle = 'rgba(255,255,255,.22)'; ctx.strokeStyle = col; ctx.lineWidth = 3
  ctx.beginPath(); ctx.arc(0, 0, 22, 0, 7); ctx.fill(); ctx.stroke(); ctx.shadowBlur = 0
  ctx.fillStyle = '#fff'; ctx.font = '24px system-ui'; ctx.fillText(emoji, 0, 1)
  ctx.font = 'bold 10px system-ui'; ctx.fillStyle = '#fff'; ctx.fillText(label, 0, 32)
  ctx.restore()
}
function drawBird(ctx, x, y, dir, now, wob, dark) {
  const f = Math.sin(now / 70 + wob * 5) * 9
  ctx.save(); ctx.translate(x, y); ctx.scale(dir, 1)
  ctx.fillStyle = dark ? '#d9dde8' : '#fff'
  ctx.beginPath(); ctx.ellipse(0, 0, 13, 7, 0, 0, 7); ctx.fill()
  ctx.beginPath(); ctx.arc(11, -4, 6, 0, 7); ctx.fill()
  ctx.fillStyle = '#f29a2e'; ctx.beginPath(); ctx.moveTo(16, -4); ctx.lineTo(23, -2); ctx.lineTo(16, -1); ctx.fill()
  ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(13, -5, 1.6, 0, 7); ctx.fill()
  ctx.fillStyle = dark ? '#b9bfd0' : '#e6ecf5'
  ctx.beginPath(); ctx.moveTo(-4, -2); ctx.quadraticCurveTo(-2, -14 - f, 8, -18 - f); ctx.quadraticCurveTo(4, -6, 4, -2); ctx.fill()
  ctx.restore()
}
function drawPlane(ctx, x, y, bank, blink, shield, now) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(bank * 0.35)
  if (blink) ctx.globalAlpha = 0.45
  // sombra
  ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.ellipse(10, 30, 36, 10, 0, 0, 7); ctx.fill()
  const sx = 1 - Math.abs(bank) * 0.25
  ctx.save(); ctx.scale(sx, 1)
  // alas
  ctx.fillStyle = '#dfe6f0'
  ctx.beginPath(); ctx.moveTo(-6, -4); ctx.lineTo(-44, 12); ctx.lineTo(-44, 18); ctx.lineTo(-6, 10); ctx.lineTo(6, 10); ctx.lineTo(44, 18); ctx.lineTo(44, 12); ctx.lineTo(6, -4); ctx.fill()
  ctx.fillStyle = '#e0473f'; ctx.fillRect(-44, 12, 4, 6); ctx.fillRect(40, 12, 4, 6)
  // motores
  ctx.fillStyle = '#9aa6b8'; rr(ctx, -27, 4, 9, 15, 4); ctx.fill(); rr(ctx, 18, 4, 9, 15, 4); ctx.fill()
  ctx.fillStyle = '#4b5568'; ctx.fillRect(-26, 3, 7, 3); ctx.fillRect(19, 3, 7, 3)
  // estabilizadores
  ctx.fillStyle = '#dfe6f0'; ctx.beginPath(); ctx.moveTo(-4, 30); ctx.lineTo(-18, 38); ctx.lineTo(-18, 42); ctx.lineTo(18, 42); ctx.lineTo(18, 38); ctx.lineTo(4, 30); ctx.fill()
  ctx.restore()
  // fuselaje
  const g = ctx.createLinearGradient(-9, 0, 9, 0); g.addColorStop(0, '#c9d3e2'); g.addColorStop(0.5, '#ffffff'); g.addColorStop(1, '#c9d3e2')
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 6, 9, 38, 0, 0, 7); ctx.fill()
  ctx.fillStyle = '#e0473f'; ctx.fillRect(-2, -18, 4, 52)
  // cabina
  ctx.fillStyle = '#1f2a44'; ctx.beginPath(); ctx.ellipse(0, -24, 6, 5, 0, Math.PI, 0); ctx.fill()
  // cola con piña
  ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.ellipse(0, 38, 4.5, 6, 0, 0, 7); ctx.fill()
  ctx.fillStyle = '#2fae6b'; ctx.beginPath(); ctx.moveTo(-3, 33); ctx.lineTo(0, 27); ctx.lineTo(3, 33); ctx.fill()
  // luces
  if (Math.floor(now / 500) % 2) { ctx.fillStyle = '#ff4040'; ctx.beginPath(); ctx.arc(-44 * sx, 15, 2.5, 0, 7); ctx.fill(); ctx.fillStyle = '#3cff7a'; ctx.beginPath(); ctx.arc(44 * sx, 15, 2.5, 0, 7); ctx.fill() }
  ctx.globalAlpha = 1
  if (shield) {
    ctx.strokeStyle = `rgba(125,220,255,${0.55 + Math.sin(now / 120) * 0.25})`; ctx.lineWidth = 4
    ctx.beginPath(); ctx.arc(0, 6, 52, 0, 7); ctx.stroke()
  }
  ctx.restore()
}
// Piñita, la mascota del Team Piñita (piña amarilla kawaii con gorro de Papá Noel)
function drawPinita(ctx, x, y, s, now) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s)
  ctx.fillStyle = '#2fae6b'
  for (const a of [-0.5, 0, 0.5]) { ctx.save(); ctx.rotate(a); ctx.beginPath(); ctx.ellipse(0, -24, 4, 11, 0, 0, 7); ctx.fill(); ctx.restore() }
  const g = ctx.createRadialGradient(-5, -4, 2, 0, 0, 20); g.addColorStop(0, '#fff2a0'); g.addColorStop(0.6, '#ffd23f'); g.addColorStop(1, '#f0a500')
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, 15, 18, 0, 0, 7); ctx.fill()
  ctx.save(); ctx.clip()
  ctx.strokeStyle = 'rgba(200,120,0,.45)'; ctx.lineWidth = 1.2; ctx.beginPath()
  for (let k = -2; k <= 2; k++) { ctx.moveTo(k * 7 - 10, -18); ctx.lineTo(k * 7 + 10, 18); ctx.moveTo(k * 7 + 10, -18); ctx.lineTo(k * 7 - 10, 18) }
  ctx.stroke(); ctx.restore()
  // gorro
  ctx.fillStyle = '#e0303f'; ctx.beginPath(); ctx.moveTo(-12, -12); ctx.quadraticCurveTo(2, -34, 16, -22); ctx.lineTo(10, -10); ctx.fill()
  ctx.fillStyle = '#fff'; rr(ctx, -14, -15, 26, 6, 3); ctx.fill(); ctx.beginPath(); ctx.arc(17, -22, 3.5, 0, 7); ctx.fill()
  // cara
  ctx.fillStyle = '#3a2400'; ctx.beginPath(); ctx.arc(-5, 1, 2.2, 0, 7); ctx.arc(5, 1, 2.2, 0, 7); ctx.fill()
  ctx.fillStyle = '#ff9fb0'; ctx.beginPath(); ctx.ellipse(-9, 6, 3, 1.8, 0, 0, 7); ctx.ellipse(9, 6, 3, 1.8, 0, 0, 7); ctx.fill()
  ctx.strokeStyle = '#3a2400'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(0, 5, 3, 0.2, Math.PI - 0.2); ctx.stroke()
  ctx.restore()
}
// Embolioman: un émbolo gamberro con antifaz, capa y el gorro de Papá Noel robado. Lleva a Piñita en una jaula.
function drawBoss(ctx, x, y, now, flash, dead, cage) {
  ctx.save(); ctx.translate(x, y)
  if (dead) ctx.rotate(Math.sin(now / 60) * 0.3)
  // jaula con Piñita
  if (cage) {
    ctx.strokeStyle = '#8a6a1f'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, 30); ctx.lineTo(0, 42); ctx.stroke()
    drawPinita(ctx, 0, 66, 0.72, now)
    ctx.strokeStyle = '#d4a017'; ctx.lineWidth = 2.5
    rr(ctx, -20, 42, 40, 44, 6); ctx.stroke()
    ctx.beginPath(); for (let k = -10; k <= 10; k += 10) { ctx.moveTo(k, 42); ctx.lineTo(k, 86) } ctx.stroke()
    ctx.font = '900 9px system-ui'; ctx.fillStyle = '#fff'; ctx.fillText('¡SOCORRO!', 0, 96 + Math.sin(now / 150) * 2)
  }
  // capa
  ctx.fillStyle = '#4b1a7a'; ctx.beginPath(); ctx.moveTo(-26, -14); ctx.quadraticCurveTo(-60 + Math.sin(now / 200) * 6, 30, -40, 40); ctx.lineTo(40, 40); ctx.quadraticCurveTo(60 - Math.sin(now / 200) * 6, 30, 26, -14); ctx.fill()
  // cuerpo (gota/émbolo)
  const g = ctx.createRadialGradient(-10, -12, 4, 0, 0, 40)
  g.addColorStop(0, flash ? '#fff' : '#ff7a8a'); g.addColorStop(0.55, flash ? '#ffd0d6' : '#c8102e'); g.addColorStop(1, flash ? '#ffb0b8' : '#5e0014')
  ctx.fillStyle = g; ctx.beginPath()
  for (let a = 0; a <= 6.3; a += 0.3) { const r = 34 + Math.sin(a * 5 + now / 180) * 3; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r * 0.92) }
  ctx.fill()
  // brillo
  ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.ellipse(-12, -16, 8, 5, -0.5, 0, 7); ctx.fill()
  // antifaz
  ctx.fillStyle = '#111'; ctx.beginPath(); ctx.moveTo(-30, -8); ctx.quadraticCurveTo(0, -18, 30, -8); ctx.lineTo(28, 4); ctx.quadraticCurveTo(0, -4, -28, 4); ctx.fill()
  ctx.fillStyle = '#fff'
  if (dead) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.beginPath(); for (const ex of [-12, 12]) { ctx.moveTo(ex - 4, -7); ctx.lineTo(ex + 4, 1); ctx.moveTo(ex + 4, -7); ctx.lineTo(ex - 4, 1) } ctx.stroke() }
  else { ctx.beginPath(); ctx.moveTo(-19, -6); ctx.lineTo(-6, -3); ctx.lineTo(-17, 0); ctx.fill(); ctx.beginPath(); ctx.moveTo(19, -6); ctx.lineTo(6, -3); ctx.lineTo(17, 0); ctx.fill() }
  // sonrisa malvada
  ctx.fillStyle = '#2a0008'; ctx.beginPath(); ctx.moveTo(-16, 10); ctx.quadraticCurveTo(0, dead ? 14 : 28, 16, 10); ctx.quadraticCurveTo(0, 16, -16, 10); ctx.fill()
  if (!dead) { ctx.fillStyle = '#fff'; for (let k = -10; k <= 8; k += 6) { ctx.beginPath(); ctx.moveTo(k, 12); ctx.lineTo(k + 3, 17); ctx.lineTo(k + 6, 12); ctx.fill() } }
  // gorro robado
  ctx.fillStyle = '#e0303f'; ctx.beginPath(); ctx.moveTo(-22, -26); ctx.quadraticCurveTo(-4, -64, 30, -46); ctx.lineTo(20, -28); ctx.fill()
  ctx.fillStyle = '#fff'; rr(ctx, -26, -32, 50, 9, 4); ctx.fill(); ctx.beginPath(); ctx.arc(31, -46, 5, 0, 7); ctx.fill()
  ctx.restore()
}
function drawSkyline(ctx, W, base) {
  // Cuatro Torres de Madrid
  ctx.fillStyle = 'rgba(40,60,100,.55)'
  const xs = [0.18, 0.3, 0.42, 0.54]
  xs.forEach((f, i) => { const h = [150, 160, 170, 140][i]; ctx.fillRect(f * W, base - h, 26, h) })
  ctx.fillRect(0.54 * W + 6, base - 170, 14, 30)
  ctx.fillStyle = 'rgba(40,60,100,.4)'
  for (let i = 0; i < 9; i++) ctx.fillRect(i * W / 8 - 10, base - 40 - (i * 37) % 50, W / 9, 60)
}
function drawGiralda(ctx, x, base, s) {
  ctx.fillStyle = 'rgba(70,30,40,.85)'
  ctx.fillRect(x - 16 * s, base - 140 * s, 32 * s, 140 * s)
  ctx.fillRect(x - 12 * s, base - 180 * s, 24 * s, 40 * s)
  ctx.fillRect(x - 8 * s, base - 205 * s, 16 * s, 25 * s)
  ctx.beginPath(); ctx.moveTo(x - 6 * s, base - 205 * s); ctx.lineTo(x, base - 225 * s); ctx.lineTo(x + 6 * s, base - 205 * s); ctx.fill()
  ctx.fillStyle = 'rgba(255,210,120,.8)'
  for (let i = 0; i < 4; i++) { ctx.fillRect(x - 8 * s, base - (125 - i * 30) * s, 4 * s, 9 * s); ctx.fillRect(x + 4 * s, base - (125 - i * 30) * s, 4 * s, 9 * s) }
  ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(x, base - 229 * s, 3 * s, 0, 7); ctx.fill()
}

export default function Equipaje({ seed, theme, onFinish }) {
  const hero = theme.heroName || 'Esther'
  const names = theme.names?.length ? theme.names : NAMES
  const canvasRef = useRef(null)
  const [started, setStarted] = useState(false)
  const [hud, setHud] = useState({ score: 0, streak: 0, magnet: 0, shield: 0 })
  const [end, setEnd] = useState(null)
  const [banner, setBanner] = useState(null)
  const S = useRef({ score: 0, streak: 0, bags: 0, named: 0, esther: 0, gifts: 0, hits: 0, missed: 0, bosses: 0, freed: false, done: false })
  const left = useCountdown(TIME, started, () => {
    const s = S.current; s.done = true
    const bonus = s.hits === 0 ? 400 : s.hits <= 2 ? 250 : s.hits <= 5 ? 100 : 0
    s.score += bonus
    setEnd({
      total: s.score,
      rows: [['🧳 Maletas recogidas', s.bags], ['🏷️ Con nombre', s.named], [`💗 Maletas de ${hero}`, s.esther], ['🦹 Embolioman derrotado', `${s.bosses}/3`], ['🍍 Piñita rescatada', s.freed ? '¡Sí! 💛' : 'No 😢'], ['⛈️ Golpes', s.hits], [`🛬 Puntualidad`, `+${bonus}`]],
    })
  })

  useEffect(() => {
    if (!started) return
    const cv = canvasRef.current
    const ctx = cv.getContext('2d')
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    const W = cv.clientWidth, H = cv.clientHeight
    cv.width = W * dpr; cv.height = H * dpr; ctx.scale(dpr, dpr)
    const { items, bolts } = buildPlan(seed, names)
    const s = S.current
    const P = { x: W / 2, y: H - 70, tx: W / 2, ty: H - 70, bank: 0, inv: 0, magnet: 0, shield: 0, shake: 0 }
    const minY = H * 0.5, maxY = H - 48
    let last = null
    const down = (e) => { if (last) return; last = { id: e.pointerId, x: e.clientX, y: e.clientY }; cv.setPointerCapture?.(e.pointerId) }
    const move = (e) => {
      if (!last || e.pointerId !== last.id) return
      P.tx = Math.max(30, Math.min(W - 30, P.tx + (e.clientX - last.x) * 1.25))
      P.ty = Math.max(minY, Math.min(maxY, P.ty + (e.clientY - last.y) * 1.25))
      last.x = e.clientX; last.y = e.clientY
    }
    const up = (e) => { if (last && e.pointerId === last.id) last = null }
    cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', move)
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up)
    const clouds = Array.from({ length: 9 }, (_, i) => ({ x: ((i * 0.37) % 1) * W, y: (i / 9) * (H + 160) - 80, s: 0.7 + (i % 3) * 0.35, v: 0.035 + (i % 3) * 0.02 }))
    const stars = Array.from({ length: 40 }, (_, i) => ({ x: ((i * 0.618) % 1) * W, y: ((i * 0.377) % 1) * H * 0.6 }))
    const floats = [], parts = [], trail = [], shots = [], foes = []
    const bosses = BOSSES.map(b => ({ hp: b.hp, x: W / 2, y: -100, next: 0, lastShot: 0, n: 0 }))
    let freed = null
    const t0 = performance.now()
    let prev = 0, raf
    const pop = (x, y, txt, good, big) => floats.push({ x, y, txt, at: prev, good, big })
    const burst = (x, y, col, n = 12) => { for (let k = 0; k < n; k++) parts.push({ x, y, vx: (Math.random() - 0.5) * 6, vy: -Math.random() * 5 - 1, at: prev, col }) }
    const sync = () => setHud({ score: s.score, streak: s.streak, magnet: P.magnet > prev, shield: P.shield > prev })
    const hit = (pts, x, y, what) => {
      if (s.done) return
      if (P.shield > prev) { pop(x, y, '¡Abrochados! 💺', true); sfx.tap(); return }
      if (P.inv > prev) return
      s.hits++; s.streak = 0; s.score = Math.max(0, s.score + pts)
      P.inv = prev + 1300; P.shake = prev + 500
      pop(x, y, `${pts} ${what}`, false); burst(P.x, P.y, '#9aa6c8', 10); sfx.bad(); sync()
    }
    const collect = (it, x, y) => {
      let pts = 50, col = '#ffe066', txt
      if (it.kind === 'coffee') { P.magnet = prev + 6000; pop(x, y, '☕ ¡Imán de maletas!', true, true); sfx.star(); burst(x, y, '#c98a4b'); sync(); return }
      if (it.kind === 'belt') { P.shield = prev + 7000; pop(x, y, '💺 ¡Cinturones abrochados!', true, true); sfx.star(); burst(x, y, '#7ddcff'); sync(); return }
      if (it.kind === 'named') { pts = 150; s.named++; txt = `+150 ¡Maleta de ${it.name}!`; sfx.star() }
      else if (it.kind === 'esther') { pts = 300; s.esther++; txt = `+300 ¡La de ${hero}! 💗`; col = '#ff7eb6'; sfx.star() }
      else if (it.kind === 'gift') { pts = 80; s.gifts++; col = '#46c46e'; sfx.good() }
      else { s.bags++; sfx.good() }
      if (it.kind === 'named' || it.kind === 'esther') s.bags++
      s.streak++
      if (s.streak % 5 === 0) { pts += 50; txt = (txt || `+${pts}`) + ' 🔥' }
      s.score += pts
      pop(x, y - 20, txt || `+${pts}`, true, pts >= 150)
      burst(x, y, col); sync()
    }

    const loop = () => {
      const now = performance.now() - t0
      const dt = Math.min(50, now - prev); prev = now
      const ph = phaseAt(now)
      // suavizado del avión
      const dx = P.tx - P.x
      P.x += dx * Math.min(1, dt / 60); P.y += (P.ty - P.y) * Math.min(1, dt / 60)
      P.bank = Math.max(-1, Math.min(1, dx / 50))
      ctx.save()
      if (P.shake > now) ctx.translate((Math.random() - 0.5) * 10, (Math.random() - 0.5) * 8)
      // cielo (mezcla suave entre fases)
      const into = now % PH, f = ph < 2 && into > PH - 3000 ? (into - (PH - 3000)) / 3000 : 0
      const c0 = SKY[ph], c1 = SKY[Math.min(2, ph + 1)]
      const g = ctx.createLinearGradient(0, 0, 0, H)
      g.addColorStop(0, mix(c0[0], c1[0], f)); g.addColorStop(1, mix(c0[1], c1[1], f))
      ctx.fillStyle = g; ctx.fillRect(-10, -10, W + 20, H + 20)
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
      if (ph === 2) {
        const a = Math.min(1, into / 3000)
        for (const st of stars) { ctx.globalAlpha = a * (0.4 + 0.6 * Math.abs(Math.sin(now / 600 + st.x))); ctx.fillStyle = '#fff'; ctx.fillRect(st.x, st.y, 2, 2) }
        ctx.globalAlpha = 1
      }
      if (now < 9000) drawSkyline(ctx, W, H + now * 0.035)
      if (now > TOTAL - 14000) {
        const gs = Math.min(1, H / 520), pr = Math.min(1, (now - (TOTAL - 14000)) / 12000)
        const base = H + 250 * gs * (1 - pr)
        drawGiralda(ctx, W * 0.7, base, gs)
        // tejados de Sevilla con luces de Navidad
        ctx.fillStyle = 'rgba(70,30,40,.9)'
        for (let i = 0; i < 9; i++) { const hx = i * W / 8 - 12; if (Math.abs(hx + W / 18 - W * 0.7) > 30) ctx.fillRect(hx, base - 26 - (i * 17) % 22, W / 9 + 2, 60) }
        for (let i = 0; i < 16; i++) { ctx.fillStyle = ['#ff4d4d', '#ffd23f', '#4dd2ff', '#7dff9a'][(i + Math.floor(now / 300)) % 4]; ctx.beginPath(); ctx.arc(i * W / 15, base - 30 + Math.sin(i) * 4, 3, 0, 7); ctx.fill() }
      }
      // nubes de fondo
      for (const c of clouds) {
        const y = ((c.y + now * c.v) % (H + 160)) - 80
        ctx.globalAlpha = ph === 1 ? 0.35 : 0.55
        drawCloud(ctx, c.x, y, c.s, ph === 1 ? '#8a93b0' : ph === 2 ? '#ffc9a8' : '#ffffff')
      }
      ctx.globalAlpha = 1
      // lluvia en la tormenta
      if (ph === 1 || (ph === 2 && into < 2500) || (ph === 0 && f > 0)) {
        ctx.strokeStyle = 'rgba(170,190,255,.35)'; ctx.lineWidth = 1.5; ctx.beginPath()
        for (let i = 0; i < 50; i++) { const rx = (i * 53.7 + now * 0.05) % W, ry = (i * 97.3 + now * 0.9) % H; ctx.moveTo(rx, ry); ctx.lineTo(rx - 4, ry + 14) }
        ctx.stroke()
      }
      // estela
      trail.push({ x: P.x - 25 * (1 - Math.abs(P.bank) * 0.25), y: P.y + 12, at: now }, { x: P.x + 25 * (1 - Math.abs(P.bank) * 0.25), y: P.y + 12, at: now })
      while (trail.length && now - trail[0].at > 500) trail.shift()
      for (const t of trail) { const a = (now - t.at) / 500; ctx.globalAlpha = (1 - a) * 0.5; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(t.x, t.y + a * 70, 3 + a * 4, 0, 7); ctx.fill() }
      ctx.globalAlpha = 1
      // rayos
      for (const b of bolts) {
        const e = now - b.at
        if (e < 0 || e > 1500) continue
        const bx = b.x * W
        if (e < 1100) {
          const blink = Math.floor(e / 120) % 2
          ctx.fillStyle = `rgba(255,220,60,${blink ? 0.22 : 0.1})`; ctx.fillRect(bx - 22, 0, 44, H)
          ctx.font = '26px system-ui'; ctx.globalAlpha = blink ? 1 : 0.5; ctx.fillText('⚡', bx, 22); ctx.globalAlpha = 1
        } else {
          ctx.save(); ctx.shadowColor = '#fff6a8'; ctx.shadowBlur = 24; ctx.strokeStyle = '#fffbe0'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(bx, 0)
          for (let yy = 0; yy < H; yy += 28) ctx.lineTo(bx + Math.sin(yy * 0.7 + b.at) * 16, yy)
          ctx.stroke(); ctx.restore()
          ctx.fillStyle = 'rgba(255,255,230,.12)'; ctx.fillRect(0, 0, W, H)
          if (!b.hit && Math.abs(P.x - bx) < 30) { b.hit = true; hit(-150, P.x, P.y - 40, '⚡ ¡Rayo!') }
          if (!b.snd) { b.snd = true; sfx.boom() }
        }
      }
      // objetos
      for (const it of items) {
        if (it.taken || now < it.at) continue
        const e = now - it.at
        let x, y
        if (it.kind === 'bird') {
          x = it.dir > 0 ? -30 + e * it.k * W / 1000 : W + 30 - e * it.k * W / 1000
          y = it.y * H + Math.sin(e / 300) * 12
          if (x < -40 || x > W + 40) { it.taken = true; continue }
        } else {
          y = -40 + e * it.k * H / 1000
          x = it.x * W + Math.sin(e / 400 + it.wob) * (it.kind === 'storm' ? 22 : 10)
          if (P.magnet > now && it.kind !== 'storm') {
            const ddx = P.x - x, ddy = P.y - y, d = Math.hypot(ddx, ddy)
            if (d < 170) { it.mx = (it.mx || 0) + ddx * 0.08 * (dt / 16.7); it.my = (it.my || 0) + ddy * 0.08 * (dt / 16.7) }
          }
          x += it.mx || 0; y += it.my || 0
          if (y > H + 60) { it.taken = true; if (it.kind === 'named' || it.kind === 'esther') s.missed++; continue }
        }
        if (!s.done) {
          if (it.kind === 'storm') {
            if (Math.hypot(x - P.x, y - P.y) < 34 * it.size + 6) { it.taken = true; hit(-100, x, y, '⛈️'); continue }
          } else if (it.kind === 'bird') {
            if (Math.abs(x - P.x) < 34 && Math.abs(y - P.y) < 22) { it.taken = true; hit(-60, x, y, '🐦'); continue }
          } else if (Math.abs(x - P.x) < 42 && y > P.y - 44 && y < P.y + 26) { it.taken = true; collect(it, x, y); continue }
        }
        if (it.kind === 'storm') drawStorm(ctx, x, y, it.size, now, it.wob)
        else if (it.kind === 'bird') drawBird(ctx, x, y, it.dir, now, it.wob, ph === 2)
        else if (it.kind === 'coffee') drawBubble(ctx, x, y, '☕', 'IMÁN', now, '#ffb36b')
        else if (it.kind === 'belt') drawBubble(ctx, x, y, '💺', 'ESCUDO', now, '#7ddcff')
        else if (it.kind === 'gift') drawGift(ctx, x, y, it.color)
        else drawBag(ctx, x, y, it.kind === 'esther' ? '#ff4f9a' : it.kind === 'named' ? '#d4a017' : it.color, it.kind === 'named' ? it.name : it.kind === 'esther' ? hero : null, it.kind === 'bag' ? null : it.kind)
      }
      // ---- Embolioman ----
      const bw = ph * PH + BOSS_AT, B = bosses[ph]
      if (now >= bw && !B.gone) {
        const e = now - bw, cfg = BOSSES[ph]
        if (!B.started) { B.started = true; B.next = now + 1800; setBanner({ name: cfg.name, desc: cfg.desc, boss: true, i: 10 + ph }); setTimeout(() => setBanner(null), 2400); sfx.boom() }
        const fleeing = !B.dead && now >= (ph + 1) * PH - 1200
        if (fleeing && !B.fled) { B.fled = true; pop(W / 2, H * 0.32, '¡Se escapa con Piñita! 😈', false, true); sfx.bad() }
        const enter = Math.min(1, e / 1400)
        if (!B.dead) {
          const dash = ph === 2 ? Math.sin(e / 2300) * 0.25 : 0
          B.x = W / 2 + Math.sin(e / (1300 - ph * 200)) * (W / 2 - 60) * (0.75 + dash)
          B.y = fleeing ? H * 0.2 - (now - ((ph + 1) * PH - 1200)) * 0.4 : lerp(-90, H * 0.2, enter) + Math.sin(e / 400) * 8
        } else if (ph < 2) B.y -= dt * 0.3
        else B.y += dt * 0.25
        // disparos del avión (solo contra el jefe)
        if (!B.dead && !fleeing && enter >= 1 && now - B.lastShot > 150 && !s.done) {
          B.lastShot = now; shots.push({ x: P.x, y: P.y - 40 }); if (Math.floor(now / 150) % 3 === 0) sfx.tap()
        }
        // ataques del jefe
        if (!B.dead && !fleeing && enter >= 1 && now >= B.next) {
          const aim = Math.atan2(P.y - B.y, P.x - B.x)
          const sp = H / 3300 * (1 + ph * 0.15)
          if (ph === 0) { foes.push({ x: B.x, y: B.y + 40, vx: 0, vy: sp }); B.next = now + 900 }
          else if (ph === 1) {
            for (const a of [-0.35, 0, 0.35]) foes.push({ x: B.x, y: B.y + 40, vx: Math.sin(a) * sp, vy: Math.cos(a) * sp })
            if (++B.n % 3 === 0) bolts.push({ at: now, x: P.x / W })
            B.next = now + 1150
          } else {
            if (++B.n % 2) for (const a of [-0.6, -0.3, 0, 0.3, 0.6]) foes.push({ x: B.x, y: B.y + 40, vx: Math.sin(a) * sp, vy: Math.cos(a) * sp })
            else for (const d of [-0.12, 0, 0.12]) foes.push({ x: B.x, y: B.y + 40, vx: Math.cos(aim + d) * sp * 1.3, vy: Math.sin(aim + d) * sp * 1.3 })
            if (B.n % 5 === 0) bolts.push({ at: now, x: P.x / W })
            B.next = now + 850
          }
        }
        // balas del avión
        for (const b of shots) {
          if (b.dead) continue
          b.y -= dt * 0.9
          if (b.y < -20) { b.dead = true; continue }
          if (!B.dead && Math.abs(b.x - B.x) < 44 && Math.abs(b.y - B.y) < 40) {
            b.dead = true; B.hp--; B.flash = now + 70; s.score += 10
            parts.push({ x: b.x, y: b.y, vx: (Math.random() - 0.5) * 3, vy: -Math.random() * 2, at: now, col: '#ffe066' })
            if (B.hp <= 0) {
              B.dead = true; s.bosses++; s.score += cfg.bonus; burst(B.x, B.y, '#ff4d6d', 30); burst(B.x, B.y, '#ffe066', 20); sfx.boom(); setTimeout(() => sfx.level(), 300)
              pop(B.x, B.y, `+${cfg.bonus} ¡Embolioman KO!`, true, true)
              if (ph < 2) pop(B.x, B.y + 40, '«¡Volveré!» 😤', false)
              if (ph === 2) { s.freed = true; s.score += 1000; freed = { x: B.x, y: B.y + 62, at: now }; pop(W / 2, H * 0.45, '+1000 ¡Piñita rescatada! 💛', true, true) }
              // botín: lluvia de maletas con nombre
              const left = (ph + 1) * PH - now
              for (let k = 0; k < 6 && left > 2500; k++) items.push({ at: now + 300 + k * 350, kind: k === 5 ? 'esther' : 'named', name: names[(k * 5 + ph * 3) % names.length], x: 0.15 + ((k * 0.37) % 0.7), k: 0.42, wob: k, color: '#d4a017', taken: false })
            }
            sync()
          }
        }
        // proyectiles del jefe
        for (const f of foes) {
          if (f.dead) continue
          f.x += f.vx * dt; f.y += f.vy * dt
          if (f.y > H + 20 || f.x < -20 || f.x > W + 20) { f.dead = true; continue }
          if (!s.done && Math.hypot(f.x - P.x, f.y - P.y) < 22) { f.dead = true; hit(-80, P.x, P.y - 40, '💥'); continue }
          const pul = 1 + Math.sin(now / 80) * 0.15
          ctx.fillStyle = '#7a0019'; ctx.beginPath(); ctx.arc(f.x, f.y, 10 * pul, 0, 7); ctx.fill()
          ctx.fillStyle = '#ff4d6d'; ctx.beginPath(); ctx.arc(f.x - 2, f.y - 2, 6 * pul, 0, 7); ctx.fill()
        }
        ctx.fillStyle = '#fff6a8'
        for (const b of shots) if (!b.dead) { ctx.fillRect(b.x - 2, b.y - 8, 4, 14) }
        if (B.y < H + 120 && B.y > -140) drawBoss(ctx, B.x, B.y, now, B.flash > now, B.dead, !(ph === 2 && B.dead))
        if (!B.dead && !fleeing) {
          const bwid = Math.min(220, W - 120)
          ctx.fillStyle = 'rgba(0,0,0,.45)'; rr(ctx, W / 2 - bwid / 2 - 4, 8, bwid + 8, 22, 11); ctx.fill()
          ctx.fillStyle = '#ff4d6d'; rr(ctx, W / 2 - bwid / 2, 12, bwid * Math.max(0, B.hp / cfg.hp), 14, 7); ctx.fill()
          ctx.font = '900 11px system-ui'; ctx.fillStyle = '#fff'; ctx.fillText('EMBOLIOMAN', W / 2, 20)
        }
        if (now >= (ph + 1) * PH - 1 || B.y < -160 || B.y > H + 140) { B.gone = true; shots.length = 0; foes.length = 0 }
      }
      if (freed) {
        const a = Math.min(1, (now - freed.at) / 1500)
        const fx2 = lerp(freed.x, P.x, a), fy2 = lerp(freed.y, P.y - 70, a)
        drawPinita(ctx, fx2, fy2 + Math.sin(now / 200) * 4, 0.9, now)
        if (a >= 1) { freed.x = P.x; freed.y = P.y - 70; freed.at = now - 1500 }
      }
      // avión
      drawPlane(ctx, P.x, P.y, P.bank, P.inv > now && Math.floor(now / 90) % 2 === 0, P.shield > now, now)
      if (P.magnet > now) { ctx.strokeStyle = `rgba(255,179,107,${0.25 + Math.sin(now / 100) * 0.15})`; ctx.lineWidth = 2; ctx.setLineDash([6, 8]); ctx.beginPath(); ctx.arc(P.x, P.y, 150, 0, 7); ctx.stroke(); ctx.setLineDash([]) }
      // partículas y textos
      for (const p of parts) {
        const a = (now - p.at) / 650; if (a > 1) continue
        ctx.globalAlpha = 1 - a; ctx.fillStyle = p.col
        ctx.beginPath(); ctx.arc(p.x + p.vx * a * 30, p.y + p.vy * a * 30 + a * a * 60, 4, 0, 7); ctx.fill()
      }
      ctx.globalAlpha = 1
      while (parts.length && now - parts[0].at > 700) parts.shift()
      for (const fl of floats) {
        const a = (now - fl.at) / 1100; if (a > 1) continue
        ctx.font = `900 ${fl.big ? 20 : 18}px system-ui`
        ctx.globalAlpha = 1 - a * a; ctx.fillStyle = fl.good ? '#ffe066' : '#ff6b6b'
        ctx.strokeStyle = 'rgba(0,0,0,.55)'; ctx.lineWidth = 4
        const fx = Math.max(90, Math.min(W - 90, fl.x))
        ctx.strokeText(fl.txt, fx, fl.y - a * 50); ctx.fillText(fl.txt, fx, fl.y - a * 50)
      }
      ctx.globalAlpha = 1
      while (floats.length && now - floats[0].at > 1200) floats.shift()
      ctx.restore()
      if (Math.floor(now / 250) !== Math.floor((now - dt) / 250)) sync()
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    const bt = PHASES.map((p, i) => setTimeout(() => { setBanner({ ...p, i }); if (i) sfx.level(); setTimeout(() => setBanner(null), 2400) }, p.at))
    return () => {
      bt.forEach(clearTimeout); cancelAnimationFrame(raf)
      cv.removeEventListener('pointerdown', down); cv.removeEventListener('pointermove', move)
      cv.removeEventListener('pointerup', up); cv.removeEventListener('pointercancel', up)
    }
  }, [started])

  if (!started) return (
    <Ready title={theme.gameName || 'Equipaje perdido'} icon={<Azafata />} variant="night" onGo={() => setStarted(true)}>
      <div className="eq-pass">
        <span>✈️ TP2412</span><b>MAD ✈ SVQ</b><span>{hero}</span>
      </div>
      <p>¡Se ha abierto la bodega! Recoge las maletas del Team Piñita arrastrando el dedo <b>por cualquier sitio</b>.</p>
      <div className="eq-legend">
        <span>🧳 <b>+50</b></span><span>🏷️ nombre <b>+150</b></span><span>💗 {hero} <b>+300</b></span>
        <span>☕ imán</span><span>💺 escudo</span><span>⛈️ <b>−100</b></span><span>⚡ <b>−150</b></span><span>🐦 <b>−60</b></span><span>⏱️ <b>3 fases · 2:45</b></span>
      </div>
      <p>🦹 Al final de cada fase llega <b>Embolioman</b> con <b>Piñita</b> 🍍 secuestrada. Tu avión dispara solo: ¡derríbalo!</p>
    </Ready>
  )
  return (
    <Scene variant="night">
      <HUD left={left} total={TIME} score={hud.score} extra={(hud.streak >= 3 || hud.magnet || hud.shield)
        ? <span className={`pill ${hud.streak >= 3 ? 'fire' : ''}`}>{hud.streak >= 3 && `🔥x${hud.streak}`}{hud.magnet && '☕'}{hud.shield && '💺'}</span>
        : null} />
      <canvas ref={canvasRef} className="catch-canvas2 eq-canvas" />
      {banner && !end && <div className={`phase-banner ${banner.boss ? 'eq-boss' : ''}`} key={banner.i}><small>{banner.boss ? '⚠️ ¡JEFE! ⚠️' : `FASE ${banner.i + 1}/3 · TP2412`}</small>{banner.name}<span>{banner.desc}</span></div>}
      {end && <Summary title="🛬 ¡Aterrizamos en Sevilla!" rows={end.rows} total={end.total} onDone={() => onFinish(end.total)} />}
    </Scene>
  )
}

// Azafata chibi dibujada (sin fotos)
function Azafata() {
  return (
    <svg viewBox="0 0 120 120" width="1.15em" height="1.15em" aria-label="Azafata" style={{ display: "block" }}>
      <circle cx="60" cy="60" r="56" fill="#bfe4ff" />
      <path d="M22 120 Q26 86 60 84 Q94 86 98 120Z" fill="#1d2d5a" />
      <path d="M48 86 L60 100 L72 86 Q60 92 48 86Z" fill="#e0473f" />
      <path d="M53 92 L60 104 L67 92" fill="#c8323a" />
      <circle cx="60" cy="96" r="2.5" fill="#ffd23f" />
      <path d="M30 56 Q28 24 60 22 Q92 24 90 56 Q92 74 84 80 L36 80 Q28 74 30 56Z" fill="#5a3825" />
      <circle cx="88" cy="40" r="11" fill="#5a3825" />
      <ellipse cx="60" cy="58" rx="24" ry="25" fill="#ffd9bf" />
      <path d="M36 50 Q44 30 64 32 Q80 34 84 50 Q70 42 56 42 Q44 42 36 50Z" fill="#5a3825" />
      <ellipse cx="51" cy="60" rx="3.6" ry="4.6" fill="#2b1d14" />
      <ellipse cx="69" cy="60" rx="3.6" ry="4.6" fill="#2b1d14" />
      <circle cx="52.3" cy="58.4" r="1.2" fill="#fff" /><circle cx="70.3" cy="58.4" r="1.2" fill="#fff" />
      <ellipse cx="45" cy="68" rx="4" ry="2.4" fill="#ff9fb0" opacity=".7" /><ellipse cx="75" cy="68" rx="4" ry="2.4" fill="#ff9fb0" opacity=".7" />
      <path d="M54 70 Q60 75 66 70" stroke="#c8323a" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      <path d="M42 32 Q46 20 64 20 Q76 21 78 30 L76 34 Q60 28 44 36Z" fill="#1d2d5a" />
      <rect x="56" y="24" width="8" height="5" rx="1.5" fill="#ffd23f" />
    </svg>
  )
}
