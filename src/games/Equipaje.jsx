import { useEffect, useRef, useState } from 'react'
import { makeRng } from './rng'
import { Ready, HUD, useCountdown, Summary } from './common'
import { sfx } from './sfx'
import { makeGround, makeSprites, personKey } from './equipajeArt'
import { nubes, avion, maleta } from './portadaArt'
import { bustSrc } from './paulaArt'
import { maloOculto } from '../util'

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
  { at: PH * 2, name: 'Navidad en Sevilla', desc: 'Regalos, palomas… ¡y aterrizaje!' },
]
// El malo de la liga es un misterio hasta el último día: antes sale en silueta y sin nombre
const OCULTO = maloOculto()
const MALO = OCULTO ? '???' : 'Embolioman'
const BOSSES = [
  { hp: 28, bonus: 400, name: MALO, desc: '¡Viene a robar la Navidad! Tu avión dispara solo' },
  { hp: 42, bonus: 500, name: `${MALO} furioso`, desc: 'Ahora lanza rayos… ¡esquiva!' },
  { hp: 60, bonus: 800, name: `${MALO} FINAL`, desc: '¡Derríbalo y rescata a Piñita!' },
]
const inBossWindow = (t) => t % PH >= BOSS_AT
const NAMES = ['Mabel', 'Cristina', 'Pablo', 'Antonio', 'Michel', 'Mario', 'Paula', 'Andrea', 'Alvarito', 'Carmen', 'Camille', 'Miguel', 'Claudia']
const BAGS = ['#e0473f', '#2f7de1', '#2fae6b', '#8a52d6', '#f08a24', '#1fb3b3', '#d64f8f', '#556070']
// color del horizonte y tinte de la hora del día en cada fase
const SKY = ['#7cc4ff', '#2a3154', '#3a1f66']
const TINT = [[238, 246, 255], [104, 120, 172], [120, 88, 182]] // se multiplica sobre el suelo
const SPEED = 0.07 // píxeles de suelo por milisegundo
// lo que va diciendo la azafata por megafonía
const RADIO = [
  [900, 'Señores pasajeros, hemos perdido… todo.'], [7500, 'Debajo, Madrid. Saluden a las Cuatro Torres.'], [31000, 'Molinos. O gigantes, según Michel.'],
  [57500, 'Despeñaperros. Abróchense hasta las orejas.'], [74000, 'Las bolsitas de mareo son una por persona.'], [113000, 'Sevilla a la vista. ¡Huele a pestiños!'], [131000, 'A su izquierda, las Setas. No se comen.'],
]
const phaseAt = (t) => (t < PH ? 0 : t < PH * 2 ? 1 : 2)
const TOTAL = TIME * 1000
// hora del día en cada punto de la ruta (se mira cuando ese punto pasa por media pantalla)
const routeTime = (d) => Math.max(0, Math.min(TOTAL - 1, (d - 360) / SPEED))
const tintAt = (d) => { const t = routeTime(d), ph = phaseAt(t), n = Math.min(2, ph + 1), f = Math.max(0, (t % PH - (PH - 5000)) / 5000); return TINT[ph].map((v, k) => lerp(v, TINT[n][k], ph < 2 ? f : 0)) }
const nightAt = (d) => Math.max(0, Math.min(1, (routeTime(d) - PH * 2 + 3000) / 5000))
const newGround = (W) => makeGround(W, TOTAL * SPEED, Math.min(1.6, window.devicePixelRatio || 1), tintAt, nightAt)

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

// Piñita, la mascota del Team Piñita (piña amarilla kawaii con gorro de Papá Noel)
function drawPinita(ctx, x, y, s) {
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
// El malo antes de descubrirse: una capa con capucha, a oscuras, y dos ojos rojos (como en los vídeos de la serie)
function drawSombra(ctx, now, flash, dead) {
  const w = Math.sin(now / 200) * 5
  ctx.fillStyle = flash ? '#6b5a92' : '#0b0914'; ctx.strokeStyle = flash ? '#fff' : '#8fa6ff'; ctx.lineWidth = 2.5; ctx.lineJoin = 'round'
  ctx.beginPath(); ctx.moveTo(0, -48)
  ctx.bezierCurveTo(30, -46, 34, -18, 34, -2); ctx.quadraticCurveTo(44 - w, 20, 50 + w, 38)
  for (let k = 0; k < 5; k++) ctx.quadraticCurveTo(40 - k * 20 + w * 0.4, 28, 30 - k * 20 + w * (1 - k / 2), 40)
  ctx.quadraticCurveTo(-44 - w, 20, -34, -2); ctx.bezierCurveTo(-34, -18, -30, -46, 0, -48)
  ctx.fill(); ctx.stroke()
  ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(0, -13, 22, 24, 0, 0, 7); ctx.fill()
  if (dead) { ctx.strokeStyle = '#ff3b30'; ctx.beginPath(); for (const ex of [-9, 9]) { ctx.moveTo(ex - 5, -17); ctx.lineTo(ex + 5, -7); ctx.moveTo(ex + 5, -17); ctx.lineTo(ex - 5, -7) } ctx.stroke(); return }
  for (const d of [-1, 1]) {
    ctx.fillStyle = 'rgba(255,40,30,.25)'; ctx.beginPath(); ctx.ellipse(d * 9, -12, 11, 8, 0, 0, 7); ctx.fill()
    ctx.fillStyle = '#ff2b22'; ctx.beginPath(); ctx.moveTo(d * 2, -9); ctx.quadraticCurveTo(d * 8, -18, d * 17, -17); ctx.quadraticCurveTo(d * 12, -6, d * 2, -9); ctx.fill()
    ctx.fillStyle = '#ffd9a0'; ctx.beginPath(); ctx.ellipse(d * 9.5, -12, 1.4, 3, 0, 0, 7); ctx.fill()
  }
}
// Embolioman: un émbolo gamberro con antifaz, capa y el gorro de Papá Noel robado. Lleva a Piñita en una jaula.
function drawBoss(ctx, art, x, y, now, flash, dead, cage) {
  ctx.save(); ctx.translate(x, y)
  if (dead) ctx.rotate(Math.sin(now / 60) * 0.3)
  // jaula con Piñita
  if (cage) {
    ctx.strokeStyle = '#8a6a1f'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, 30); ctx.lineTo(0, 42); ctx.stroke()
    ctx.save(); ctx.translate(0, 66); ctx.scale(0.72, 0.72); art.put(ctx, art.spr('pinita', 60, 84, (g) => drawPinita(g, 0, 8, 1)), 0, -8); ctx.restore()
    ctx.strokeStyle = '#d4a017'; ctx.lineWidth = 2.5
    rr(ctx, -20, 42, 40, 44, 6); ctx.stroke()
    ctx.beginPath(); for (let k = -10; k <= 10; k += 10) { ctx.moveTo(k, 42); ctx.lineTo(k, 86) } ctx.stroke()
    ctx.font = '900 11px system-ui'; ctx.lineWidth = 4; ctx.lineJoin = 'round'; ctx.strokeStyle = '#2f2338'; ctx.strokeText('¡SOCORRO!', 0, 98 + Math.sin(now / 150) * 2); ctx.fillStyle = '#fff'; ctx.fillText('¡SOCORRO!', 0, 98 + Math.sin(now / 150) * 2)
  }
  if (OCULTO) { drawSombra(ctx, now, flash, dead); ctx.restore(); return }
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
    const s = S.current; s.done = true; sfx.level()
    const bonus = s.hits === 0 ? 400 : s.hits <= 2 ? 250 : s.hits <= 5 ? 100 : 0
    s.score += bonus
    setTimeout(() => setEnd({
      total: s.score,
      rows: [['🧳 Maletas recogidas', s.bags], ['🏷️ Con nombre', s.named], [`💗 Maletas de ${hero}`, s.esther], [`🦹 ${OCULTO ? 'El malo' : MALO} derrotado`, `${s.bosses}/3`], ['🍍 Piñita rescatada', s.freed ? '¡Sí! 💛' : 'No 😢'], ['⛈️ Golpes', s.hits], [`🛬 Puntualidad`, `+${bonus}`]],
    }), 3200)
  })

  // el suelo se va dibujando mientras se leen las instrucciones, para que no haya tirones en vuelo
  const groundRef = useRef(null)
  useEffect(() => {
    if (started) return
    const g = groundRef.current = newGround(document.querySelector('.playing')?.clientWidth || window.innerWidth)
    let id = setTimeout(function next() { if (g.step()) id = setTimeout(next, 40) }, 350)
    return () => clearTimeout(id)
  }, [started])

  useEffect(() => {
    if (!started) return
    const cv = canvasRef.current
    const ctx = cv.getContext('2d', { alpha: false })
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    const W = cv.clientWidth, H = cv.clientHeight
    cv.width = W * dpr; cv.height = H * dpr; ctx.scale(dpr, dpr)
    const { items, bolts } = buildPlan(seed, names)
    const s = S.current
    const TOP = 58 // hueco de la barra de tiempo y puntos
    const art = makeSprites(dpr), pilot = personKey(hero)
    const ground = groundRef.current && Math.abs(groundRef.current.W - W) < 2 ? groundRef.current : newGround(W); while (ground.step());
    const P = { x: W / 2, y: H - 76, tx: W / 2, ty: H - 76, joy: 0, bank: 0, inv: 0, magnet: 0, shield: 0, shake: 0 }
    const BY = Math.max(TOP + 92, H * 0.21) // altura a la que se planta el jefe
    const minY = H * 0.5, maxY = H - 60
    let last = null
    const down = (e) => { if (last) return; last = { id: e.pointerId, x: e.clientX, y: e.clientY }; cv.setPointerCapture?.(e.pointerId) }
    const move = (e) => {
      if (!last || e.pointerId !== last.id) return
      P.tx = Math.max(34, Math.min(W - 34, P.tx + (e.clientX - last.x) * 1.25))
      P.ty = Math.max(minY, Math.min(maxY, P.ty + (e.clientY - last.y) * 1.25))
      last.x = e.clientX; last.y = e.clientY
    }
    const up = (e) => { if (last && e.pointerId === last.id) last = null }
    cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', move)
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up)
    const clouds = Array.from({ length: 6 }, (_, i) => ({ x: ((i * 0.37 + 0.08) % 1) * W, y: (i / 6) * (H + 220), s: 0.75 + (i % 3) * 0.3, v: 0.1 + (i % 3) * 0.035 }))
    let radio = null, ri = 0, doneAt = 0, skyCol = '', skyFill = null
    const say = (txt, mood = 'idle', ms = 3200) => { radio = { txt, mood, from: prev, to: prev + ms } }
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
      if (s.hits === 1 || s.hits % 4 === 0) say('¡Turbulencias! Solo son turbulencias.', 'oops', 2200)
    }
    const collect = (it, x, y) => {
      let pts = 50, col = '#ffe066', txt
      if (it.kind === 'coffee') { P.magnet = prev + 6000; pop(x, y, '☕ ¡Imán de maletas!', true, true); sfx.star(); burst(x, y, '#c98a4b'); sync(); return }
      if (it.kind === 'belt') { P.shield = prev + 7000; pop(x, y, '💺 ¡Cinturones abrochados!', true, true); sfx.star(); burst(x, y, '#7ddcff'); sync(); return }
      if (it.kind === 'named') { pts = 150; s.named++; txt = `+150 ¡Maleta de ${it.name}!`; sfx.star() }
      else if (it.kind === 'esther') { pts = 300; s.esther++; txt = `+300 ¡La de ${hero}! 💗`; col = '#ff7eb6'; sfx.star(); say('¡La mía! ¡Con mis tacones!', 'happy', 2200) }
      else if (it.kind === 'gift') { pts = 80; s.gifts++; col = '#46c46e'; sfx.good() }
      else { s.bags++; sfx.good() }
      if (it.kind === 'named' || it.kind === 'esther') s.bags++
      if (pts >= 150) P.joy = prev + 1100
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
      // el suelo pasa por debajo; al acabar, frena en la pista
      const into = now >= TOTAL ? PH - 1 : now % PH, f = ph < 2 && into > PH - 3000 ? (into - (PH - 3000)) / 3000 : 0
      if (s.done && !doneAt) { doneAt = now; say('Bienvenidos a Sevilla. Aplaudir es opcional.', 'happy', 6000) }
      const land = doneAt ? Math.min(1, (now - doneAt) / 2600) : 0
      if (doneAt) { P.tx = W / 2; P.ty = lerp(H - 76, H * 0.62, land) }
      const dist = Math.min(now, TOTAL) * SPEED + (doneAt ? 230 * (1 - (1 - land) ** 2) : 0)
      ground.draw(ctx, dist, H)
      const sky = mix(SKY[ph], SKY[Math.min(2, ph + 1)], f)
      if (sky !== skyCol) {
        skyCol = sky; const c = (a) => sky.replace('rgb', 'rgba').replace(')', `,${a})`)
        skyFill = ctx.createLinearGradient(0, 0, 0, H * 0.4); skyFill.addColorStop(0, sky); skyFill.addColorStop(0.25, c(0.72)); skyFill.addColorStop(1, c(0))
      }
      ctx.fillStyle = skyFill; ctx.fillRect(-10, -10, W + 20, H * 0.4 + 10)
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
      // sombra del avión en el suelo: cuanto más cerca, más bajo vamos
      { const alt = 1 - land; art.shadow(ctx, P.x + 34 * alt + 3, P.y + 46 * alt + 4, 0.62 + 0.24 * land, 0.24) }
      // nubes por debajo de las maletas
      for (const c of clouds) {
        const y = ((c.y + now * c.v) % (H + 220)) - 110
        ctx.globalAlpha = (ph === 1 ? 0.55 : ph === 2 ? 0.36 : 0.62) * (1 - land)
        art.cloud(ctx, c.x, y, c.s, ph)
      }
      ctx.globalAlpha = 1
      // lluvia en la tormenta
      if (ph === 1 || (ph === 2 && into < 2500) || (ph === 0 && f > 0)) {
        ctx.strokeStyle = 'rgba(170,190,255,.35)'; ctx.lineWidth = 1.5; ctx.beginPath()
        for (let i = 0; i < 50; i++) { const rx = (i * 53.7 + now * 0.05) % W, ry = (i * 97.3 + now * 0.9) % H; ctx.moveTo(rx, ry); ctx.lineTo(rx - 4, ry + 14) }
        ctx.stroke()
      }
      // estela
      if (!doneAt) trail.push({ x: P.x - 23 * (1 - Math.abs(P.bank) * 0.25), y: P.y + 26, at: now }, { x: P.x + 23 * (1 - Math.abs(P.bank) * 0.25), y: P.y + 26, at: now })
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
          ctx.fillStyle = `rgba(255,220,60,${blink ? 0.3 : 0.14})`; ctx.fillRect(bx - 24, 0, 48, H)
          ctx.save(); ctx.translate(bx, TOP + 28); ctx.scale(blink ? 1.15 : 1, blink ? 1.15 : 1); ctx.beginPath(); for (const [a, b] of [[4, -18], [-11, 3], [-2, 3], [-6, 18], [11, -4], [2, -4], [8, -18]]) ctx.lineTo(a, b)
          ctx.closePath(); ctx.lineJoin = 'round'; ctx.lineWidth = 5; ctx.strokeStyle = '#3a2400'; ctx.stroke(); ctx.fillStyle = blink ? '#fff3a0' : '#ffd23f'; ctx.fill(); ctx.restore()
        } else {
          art.bolt(ctx, bx, H, Math.round(b.at))
          ctx.fillStyle = 'rgba(255,255,230,.16)'; ctx.fillRect(0, 0, W, H)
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
        const sway = Math.sin(e / 400 + it.wob) * 0.1
        if (it.kind === 'storm') art.storm(ctx, x, y, it.size, now, it.wob)
        else if (it.kind === 'bird') art.bird(ctx, x, y, it.dir, now, it.wob)
        else if (it.kind === 'coffee' || it.kind === 'belt') art.bubble(ctx, x, y, it.kind, now)
        else if (it.kind === 'gift') art.gift(ctx, x, y, it.color, sway)
        else {
          const who = it.kind === 'esther' ? hero : it.kind === 'named' ? it.name : null
          if (who) { ctx.fillStyle = it.kind === 'esther' ? 'rgba(255,120,190,.35)' : 'rgba(255,214,80,.32)'; ctx.beginPath(); ctx.arc(x, y - 8, 36 + Math.sin(now / 150) * 3, 0, 7); ctx.fill() }
          art.bag(ctx, x, y, it.kind === 'esther' ? '#ff4f9a' : it.kind === 'named' ? '#c98a12' : it.color, BAGS.indexOf(it.color) % 3 < 0 ? 0 : BAGS.indexOf(it.color) % 3, who && it.kind, sway)
          if (who) {
            const k = personKey(who); if (k) art.drawFace(ctx, k, 'happy', x, y + 1, 11.5)
            art.put(ctx, art.spr('n' + who + it.kind, 110, 26, (g) => {
              g.font = '900 12px system-ui'; const tw = g.measureText(who).width + 14
              g.fillStyle = it.kind === 'esther' ? '#ff5fa8' : '#ffe066'; rr(g, -tw / 2, -9, tw, 18, 9); g.lineWidth = 2.4; g.strokeStyle = '#2f2338'; g.stroke(); g.fill()
              g.fillStyle = it.kind === 'esther' ? '#fff' : '#3a2400'; g.fillText(who, 0, 0.5)
            }), x, y + 27)
          }
        }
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
          B.y = fleeing ? BY - (now - ((ph + 1) * PH - 1200)) * 0.4 : lerp(-90, BY, enter) + Math.sin(e / 400) * 8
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
              pop(B.x, B.y, `+${cfg.bonus} ¡${OCULTO ? 'El malo' : MALO} KO!`, true, true)
              if (ph < 2) pop(B.x, B.y + 40, '«¡Volveré!» 😤', false)
              if (ph === 2) { s.freed = true; s.score += 1000; freed = { x: B.x, y: B.y + 62, at: now }; pop(W / 2, H * 0.45, '+1000 ¡Piñita rescatada! 💛', true, true); setTimeout(() => say('¡Piñita a bordo! Rumbo a casa.', 'happy', 3600), 1200) }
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
          art.goo(ctx, f.x, f.y, now)
        }
        for (const b of shots) if (!b.dead) { ctx.fillStyle = '#ff9d2e'; rr(ctx, b.x - 4, b.y - 10, 8, 20, 4); ctx.fill(); ctx.fillStyle = '#fffbe0'; rr(ctx, b.x - 2, b.y - 8, 4, 13, 2); ctx.fill() }
        if (B.y < H + 120 && B.y > -140) drawBoss(ctx, art, B.x, B.y, now, B.flash > now, B.dead, !(ph === 2 && B.dead))
        if (!B.dead && !fleeing) {
          const bwid = Math.min(230, W - 110), y = TOP + 6
          ctx.fillStyle = 'rgba(20,8,36,.75)'; rr(ctx, W / 2 - bwid / 2 - 4, y, bwid + 8, 22, 11); ctx.fill()
          const q = Math.max(0, B.hp / cfg.hp); if (q > 0) { ctx.fillStyle = q < 0.3 ? '#ff9d2e' : '#ff3d63'; rr(ctx, W / 2 - bwid / 2, y + 4, Math.max(14, bwid * q), 14, 7); ctx.fill() }
          ctx.font = '900 11px system-ui'; ctx.fillStyle = '#fff'; ctx.fillText(MALO.toUpperCase(), W / 2, y + 11.5)
        }
        if (now >= (ph + 1) * PH - 1 || B.y < -160 || B.y > H + 140) { B.gone = true; shots.length = 0; foes.length = 0 }
      }
      if (freed) {
        const a = Math.min(1, (now - freed.at) / 1500)
        const fx2 = lerp(freed.x, P.x, a), fy2 = lerp(freed.y, P.y - 70, a)
        art.put(ctx, art.spr('pinita', 60, 84, (g) => drawPinita(g, 0, 8, 1)), fx2, fy2 + Math.sin(now / 200) * 4 - 7, 0.9)
        if (a >= 1) { freed.x = P.x; freed.y = P.y - 70; freed.at = now - 1500 }
      }
      // avión
      art.plane(ctx, P.x, P.y, P.bank, P.inv > now && Math.floor(now / 90) % 2 === 0, P.shield > now, now, P.inv > now ? 'oops' : P.joy > now || doneAt ? 'happy' : 'idle', 0.9 - 0.12 * land, pilot)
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
      // megafonía
      while (ri < RADIO.length && now >= RADIO[ri][0]) say(RADIO[ri++][1], 'idle', 3600)
      if (radio && now < radio.to) {
        const a = Math.min(1, (now - radio.from) / 180, (radio.to - now) / 250), y = TOP + (into > BOSS_AT && !bosses[ph].dead ? 54 : 26)
        ctx.globalAlpha = Math.max(0, a); ctx.font = '800 13px system-ui'
        const x0 = pilot ? 46 : 12, tw = Math.min(W - x0 - 14, ctx.measureText(radio.txt).width + 22)
        ctx.fillStyle = '#fff'; ctx.strokeStyle = '#2f2338'; ctx.lineWidth = 2.6; rr(ctx, x0, y - 15, tw, 30, 13); ctx.stroke(); ctx.fill()
        ctx.fillStyle = '#25305a'; ctx.textAlign = 'left'; ctx.fillText(radio.txt, x0 + 11, y + 1, tw - 20); ctx.textAlign = 'center'
        if (pilot) art.drawFace(ctx, pilot, radio.mood, 26, y, 18, '#2f2338')
        ctx.globalAlpha = 1
      }
      if (doneAt && land > 0.35) {
        const a = Math.min(1, (land - 0.35) / 0.2); ctx.globalAlpha = a; ctx.lineJoin = 'round'
        ctx.font = `900 ${Math.min(34, W / 11)}px system-ui`; ctx.strokeStyle = '#2f2338'; ctx.lineWidth = 9; ctx.strokeText('¡Aterrizaje perfecto!', W / 2, H * 0.3); ctx.fillStyle = '#ffe066'; ctx.fillText('¡Aterrizaje perfecto!', W / 2, H * 0.3); ctx.globalAlpha = 1
      }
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
    <Ready title={theme.gameName || 'Equipaje perdido'} icon={<Azafata />} variant="night" music="jingle" cover={{ bg: nubes(), heroes: [{ src: avion(), h: 44, x: 16, y: 66 }, { src: bustSrc('esther', 'happy'), h: 84, x: -14, z: 2 }, { src: maleta(), h: 42, x: 31, z: 3 }, { src: maleta('#3fa0e8'), h: 30, x: -40, z: 3 }], tint: ['#ffd45a', '#1f4fa8'], by: `El juego de ${hero}`, time: '2:45 min', props: ['☁️', '⭐', '🧳'] }} onGo={() => setStarted(true)}>
      <p>¡Se ha abierto la bodega! Recoge las maletas del Team Piñita arrastrando el dedo <b>por cualquier sitio</b>.</p>
      <div className="eq-legend">
        <span>🧳 <b>+50</b></span><span>🏷️ nombre <b>+150</b></span><span>💗 {hero} <b>+300</b></span>
        <span>☕ imán</span><span>💺 escudo</span><span>⛈️ <b>−100</b></span><span>⚡ <b>−150</b></span><span>🐦 <b>−60</b></span><span>⏱️ <b>3 fases · 2:45</b></span>
      </div>
      <p>🦹 Al final de cada fase llega <b>{OCULTO ? 'el malo misterioso' : MALO}</b> con <b>Piñita</b> 🍍 secuestrada. Tu avión dispara solo: ¡derríbalo!</p>
    </Ready>
  )
  return (
    <div className="bb-wrap eq-full">
      <div className="pz-hud"><HUD left={left} total={TIME} score={hud.score} extra={(hud.streak >= 3 || hud.magnet || hud.shield)
        ? <span className={`pill ${hud.streak >= 3 ? 'fire' : ''}`}>{hud.streak >= 3 && `🔥x${hud.streak}`}{hud.magnet && '☕'}{hud.shield && '💺'}</span>
        : null} /></div>
      <canvas ref={canvasRef} className="bb-canvas" />
      {banner && !end && <div className={`phase-banner ${banner.boss ? 'eq-boss' : ''}`} key={banner.i}><small>{banner.boss ? '⚠️ ¡JEFE! ⚠️' : `FASE ${banner.i + 1}/3 · TP2412`}</small>{banner.name}<span>{banner.desc}</span></div>}
      {end && <Summary title="🛬 ¡Aterrizamos en Sevilla!" rows={end.rows} total={end.total} onDone={() => onFinish(end.total)} />}
    </div>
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
