import { useEffect, useRef, useState } from 'react'
import { makeRng } from './rng'
import { Ready, HUD, Summary } from './common'
import { sfx, synth } from './sfx'
import { bubble } from './paritorioArt'
import { makeSprites, makeFlames, drawFlame, drawAntonio, paintVillage } from './bomberoArt'
import { pic } from './portadaArt'

// Salvar a los renos del fuego (día de Antonio, el bombero). 3 min en 3 fases + jefe + estampida.
//  ✋ Manos: toca los renos buenos (+100, más si eres rápido). Los lobos y jabalíes disfrazados restan.
//  🚒 Manguera de Antonio: mantén el dedo y barre; sale un chorro con presión limitada (se recarga al soltar).
//     Apaga fuegos (+60), quita disfraces a los lobos (+40) y salva regalos que estén ardiendo (+80).
//  Los fuegos crecen, se extienden y restan. Los elfos pirómanos van a por los regalos del Team Piñita.
//  Final: el Gran Pirómano lanza bolas de fuego; se le gana a manguerazos. Si cae, estampida de renos con uno dorado.
//  Racha: 8 aciertos seguidos ×1,5 y 18 seguidos ×2. Al final, +100 por cada regalo a salvo.
const TIME = 180
const PH = [0, 55000, 110000]
const BOSS_AT = 146000
const PHASES = [
  { name: 'Renos perdidos', desc: 'Rescata a los buenos, ¡ojo con los disfrazados!' },
  { name: '¡Incendio!', desc: 'Coge la manguera y barre los fuegos 🚒' },
  { name: 'Invasión de elfos', desc: '¡Que no quemen los regalos!' },
]
const GIFTS = 6
const TANK = { use: 0.3, fill: 0.4, min: 0.12 }
const giftX = (i) => 0.1 + i * (0.8 / (GIFTS - 1))
const phaseAt = (t) => (t < PH[1] ? 0 : t < PH[2] ? 1 : 2)
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))

const SAY = {
  wolf: ['¡Ese reno tiene colmillos, figura!', '¿Tú ves bien o te llevo al oculista?', '¡Los cuernos eran de bazar!', 'Pues nada, abrazando lobos…'],
  burn: ['Con la mano no se apaga, máquina', '¡Que quema! Para eso traigo la manguera', 'Eso, tú tócalo, que está calentito'],
  gift: ['¡Ese era mi regalo!', 'Otro regalo a la brasa', 'Bueno, menos que envolver…'],
  dry: ['¡Sin presión! Suelta un poco', '¡Que se vacía el camión!'],
  good: ['¡Así se hace!', '¡Ole el agua bendita!', 'Te hago hueco en el parque de bomberos', '¡Finísimo!'],
  elf: ['Otro elfo al talego', '¡A la calle, pirómano!', 'Ese no toca más un mechero'],
  boss: '¡Ese es el que manda! ¡Manguerazo!',
  win: '¡Apagado! ¡Y ahora… estampida! 🦌',
}

function buildPlan(seed, target, decoys) {
  const r = makeRng(seed)
  const deer = [], fires = [], elves = [], balls = [], stamp = []
  const cells = (keep) => { // casillas sin repetir las últimas, para que no salgan unos encima de otros
    const last = []
    return () => {
      let c = r.int(0, 11)
      while (last.includes(c)) c = (c + 1) % 12
      last.push(c); if (last.length > keep) last.shift()
      return { x: 0.13 + (c % 4) * 0.247 + (r.next() - 0.5) * 0.08, y: clamp(Math.floor(c / 4) / 2 + (r.next() - 0.5) * 0.2, 0, 1) }
    }
  }
  const dc = cells(4), fc = cells(5)
  let t = 1000
  while (t < TIME * 1000 - 1500) {
    const ph = phaseAt(t), k = (t - PH[ph]) / 60000
    const bad = r.next() < [0.25, 0.3, 0.34][ph]
    deer.push({ at: t, ...dc(), good: !bad, e: bad ? r.pick(decoys) : target, v: r.int(0, 2), sneaky: ph === 2 || (ph === 1 && r.next() < 0.35), ttl: [2700, 2350, 2150][ph] - k * 450 })
    t += [980, 1350, 1500][ph] - k * 120 + r.next() * 480
  }
  t = 11000
  while (t < TIME * 1000 - 9000) {
    const ph = phaseAt(t)
    fires.push({ at: t, ...fc() })
    t += [8500, 3100, 4600][ph] + r.next() * 1400
  }
  t = 20000
  while (t < TIME * 1000 - 5000) {
    const ph = phaseAt(t), late = t > BOSS_AT
    elves.push({ at: t, side: r.next() < 0.5 ? -1 : 1, gift: r.int(0, GIFTS - 1), dur: [5000, 4300, 3700][ph] })
    if (ph === 2 && !late && r.next() < 0.4) elves.push({ at: t + 600, side: r.next() < 0.5 ? -1 : 1, gift: r.int(0, GIFTS - 1), dur: 3900 })
    t += (late ? 8000 : [12500, 7000, 3500][ph]) + r.next() * 1900
  }
  elves.sort((a, b) => a.at - b.at)
  for (let i = 0; i < 40; i++) balls.push(r.int(0, GIFTS - 1))
  const sc = cells(5)
  for (let i = 0; i < 60; i++) stamp.push({ ...sc(), v: r.int(0, 2), gold: i % 9 === 5 })
  return { deer, fires, elves, balls, stamp }
}

// Música: «Jingle Bells» con prisa, sube de velocidad en cada fase
const J = [[330, 1], [330, 1], [330, 2], [330, 1], [330, 1], [330, 2], [330, 1], [392, 1], [262, 1.5], [294, 0.5], [330, 4], [349, 1], [349, 1], [349, 1.5], [349, 0.5], [349, 1], [330, 1], [330, 1], [330, 0.5], [330, 0.5], [330, 1], [294, 1], [294, 1], [330, 1], [294, 2], [392, 2]]

let iconUrl
export function bomberoIcon() {
  if (iconUrl) return iconUrl
  const c = document.createElement('canvas'); c.width = c.height = 240
  const g = c.getContext('2d'); g.scale(2, 2)
  drawFlame(g, 26, 100, 44, 1, 1); drawFlame(g, 98, 98, 38, 2, 4)
  drawAntonio(g, 60, 66, 1.35, { aim: -Math.PI / 2 + 0.75, mouth: 'big' })
  return (iconUrl = c.toDataURL())
}

const PORTADA = {
  bg: (g, w, h) => { paintVillage(g, w, h, h * 0.3, h * 0.8); for (const [x, y, s, k] of [[0.08, 0.5, 46, 1], [0.93, 0.47, 54, 2], [0.8, 0.6, 38, 3], [0.2, 0.62, 34, 4]]) drawFlame(g, w * x, h * y, s, 0.4 * k, k) },
  heroes: [{ get src() { return pic('antonio', 120, 100, 4, (g) => drawAntonio(g, 58, 60, 1.3, { aim: -Math.PI / 2 + 0.75, mouth: 'big' })) }, h: 98, z: 2 }],
  tint: ['#ffd45a', '#c62a1e'], time: '3 min', props: ['🔥', '🦌', '🎁'],
}

export default function Bombero({ seed, theme, onFinish }) {
  const target = theme.target || '🦌'
  const decoys = theme.decoys?.length ? theme.decoys : ['🐺', '🐗']
  const heroName = theme.heroName || 'Antonio'
  const custom = theme.hero && theme.hero !== '👨‍🚒' ? theme.hero : null
  const canvasRef = useRef(null)
  const modeRef = useRef('hand')
  const [mode, setModeState] = useState('hand')
  const [started, setStarted] = useState(false)
  const [hud, setHud] = useState({ left: TIME, score: 0, big: 0, mult: 1, tank: 1 })
  const [banner, setBanner] = useState(null)
  const [end, setEnd] = useState(null)

  useEffect(() => {
    if (!started) return
    const cv = canvasRef.current, ctx = cv.getContext('2d', { alpha: false })
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    const W = cv.clientWidth, H = cv.clientHeight
    cv.width = W * dpr; cv.height = H * dpr; ctx.scale(dpr, dpr)
    const plan = buildPlan(seed, target, decoys), rs = makeRng(seed + 99)
    const sprite = makeSprites(dpr)
    const hz = 112, giftsY = H - 118, fy0 = hz + 42, fy1 = giftsY - 62
    const K = clamp(Math.min(H / 620, W / 370), 0.8, 1.2)
    const hero = { x: W / 2, y: H - 46 }
    const px = (x) => x * W, py = (y) => fy0 + y * (fy1 - fy0), size = (y) => K * (0.86 + 0.22 * y)
    const bg = document.createElement('canvas'); bg.width = W * dpr; bg.height = H * dpr
    { const g = bg.getContext('2d'); g.scale(dpr, dpr); paintVillage(g, W, H, hz, giftsY) }
    // el resplandor del incendio va ya mezclado con el fondo (5 niveles), en vez de tapar toda la pantalla en cada fotograma
    const hot = [bg], flame = makeFlames(dpr)
    // resplandor de fuego ya difuminado
    const glow = document.createElement('canvas'); glow.width = glow.height = 128
    { const g = glow.getContext('2d'), gr = g.createRadialGradient(64, 64, 4, 64, 64, 64); gr.addColorStop(0, 'rgba(255,150,40,.75)'); gr.addColorStop(0.5, 'rgba(255,90,20,.25)'); gr.addColorStop(1, 'rgba(255,60,10,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128) }
    const snow = Array.from({ length: 42 }, (_, i) => ({ x: (i * 0.618) % 1, y: (i * 0.377) % 1, r: 1 + (i % 3) * 0.7, v: 0.03 + (i % 5) * 0.011 }))
    const kind = (d) => d.gold ? 'gold' : d.good ? (target === '🦌' ? 'deer' + d.v : d.e) : d.e === '🐺' ? (d.sneaky ? 'wolf2' : 'wolf') : d.e === '🐗' ? (d.sneaky ? 'boar2' : 'boar') : d.e

    const S = { now: 0, score: 0, streak: 0, tank: 1, dry: false, deer: [], fires: [], elves: [], balls: [], saving: [], parts: [], floats: [], gifts: Array.from({ length: GIFTS }, () => ({ ok: true, burn: 0, wet: 0 })), di: 0, fi: 0, ei: 0, bi: 0, si: 0, saved: 0, wolves: 0, out: 0, caught: 0, best: 0, lastDrain: 0, boss: null, stampAt: 0, done: false, endAt: 0, say: null, face: null, shake: 0, id: 1, ph: -1, siren: 0 }
    const jet = { on: false, id: null, x: W / 2, y: H / 2, tap: 0 }
    if (new URLSearchParams(location.search).has('bot')) window.__bb = { S, px, py, giftsY, W, H, giftX, setMode } // solo para pruebas automáticas

    const mult = () => (S.streak >= 18 ? 2 : S.streak >= 8 ? 1.5 : 1)
    const say = (t, ms = 1900, face) => { S.say = { t: Array.isArray(t) ? t[Math.floor(Math.random() * t.length)] : t, at: S.now, until: S.now + ms }; if (face) S.face = { ...face, until: S.now + ms } }
    const float = (x, y, t, col = '#ffe066', s = 17) => S.floats.push({ x, y, t, col, s, at: S.now })
    const burst = (x, y, cols, n = 12, pw = 1, g = 260) => { for (let k = 0; k < n; k++) { const a = Math.random() * 6.28, v = (50 + Math.random() * 130) * pw; S.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 50 * pw, g, r: 2 + Math.random() * 2.6, c: cols[k % cols.length], at: S.now, life: 380 + Math.random() * 420 }) } }
    const hit = (pts, x, y, txt) => { // acierto: suma con la racha
      const before = mult(); S.streak++; S.best = Math.max(S.best, S.streak)
      const p = Math.round(pts * before); S.score += p; float(x, y, `+${p}${txt ? ' ' + txt : ''}`)
      if (mult() > before) { float(W / 2, hz + 30, `¡Racha ×${String(mult()).replace('.', ',')}!`, '#7dffb0', 24); sfx.level(); say(SAY.good, 1500, { eyes: 'happy', mouth: 'big' }) }
    }
    const miss = (pts, x, y, txt, brk = true) => { if (brk) S.streak = 0; S.score = Math.max(0, S.score - pts); float(x, y, `−${pts}${txt ? ' ' + txt : ''}`, '#ff5a6e') }

    // ---------- acciones ----------
    function rescue(d) {
      const x = px(d.x), y = py(d.y)
      S.deer = S.deer.filter((z) => z !== d)
      const bonus = clamp(Math.round(50 * (1 - (S.now - d.born) / (d.ttl * 0.85))), 0, 50)
      S.saved++; hit((d.gold ? 300 : 100) + bonus, x, y - 40 * K, d.gold ? '¡dorado!' : '')
      d.gold ? sfx.star() : sfx.good()
      burst(x, y - 10, d.gold ? ['#ffd23f', '#fff6b0'] : ['#ff8fb0', '#fff', '#ffe066'], d.gold ? 22 : 9)
      S.saving.push({ k: d.gold ? 'happyg' : target === '🦌' ? 'happy' + d.v : d.e, x, y, s: size(d.y), at: S.now })
    }
    function unmask(d, byWater) {
      const x = px(d.x), y = py(d.y)
      S.deer = S.deer.filter((z) => z !== d)
      S.saving.push({ k: kind(d), x, y, s: size(d.y), at: S.now, flee: d.x < 0.5 ? -1 : 1 })
      if (byWater) { hit(40, x, y - 40 * K, '¡disfraz fuera!'); sfx.flip() } else {
        S.wolves++; miss(80, x, y - 40 * K, d.e === '🐺' ? '¡era un lobo!' : d.e === '🐗' ? '¡era un jabalí!' : `¡era un ${d.e}!`); sfx.bad(); S.shake = 9; say(SAY.wolf, 2000, { eyes: 'wide', mouth: 'open', sweat: true })
      }
    }
    function catchElf(e, wet) {
      S.elves = S.elves.filter((z) => z !== e); S.caught++
      hit(150, e.x, giftsY - 56 * K, '¡pillado!'); sfx.star(); burst(e.x, giftsY - 20, wet ? ['#7fd3ff', '#fff'] : ['#ffe066', '#ff8f1f', '#fff'], 14)
      S.saving.push({ k: 'elf0', x: e.x, y: giftsY - 18 * K, s: K * 0.92, at: S.now, flee: e.x < W / 2 ? -1 : 1, spin: true })
      if (Math.random() < 0.4) say(SAY.elf, 1500, { eyes: 'happy', mouth: 'big' })
    }
    function popBall(b) { S.balls = S.balls.filter((z) => z !== b); hit(50, b.x, b.y - 20); sfx.good(); burst(b.x, b.y, ['#ff8f1f', '#ffe066', '#fff'], 12) }
    function putOut(f) { S.fires = S.fires.filter((z) => z !== f); S.out++; hit(60, px(f.x), py(f.y) - 34 * K, '💦'); sfx.good(); steam(px(f.x), py(f.y) - 8, 8) }
    const steam = (x, y, n) => { for (let k = 0; k < n; k++) S.parts.push({ x: x + (Math.random() - 0.5) * 24, y, vx: (Math.random() - 0.5) * 24, vy: -45 - Math.random() * 45, g: -20, r: 7 + Math.random() * 7, c: 'rgba(255,255,255,.5)', at: S.now, life: 700 + Math.random() * 500 }) }

    function touch(x, y) { // modo manos: lo más cercano al dedo
      const c = []
      for (const b of S.balls) c.push([Math.hypot(b.x - x, b.y - y) - 12, () => popBall(b)])
      for (const e of S.elves) c.push([Math.hypot(e.x - x, giftsY - 22 * K - y) - 6, () => catchElf(e)])
      for (const d of S.deer) c.push([Math.hypot(px(d.x) - x, py(d.y) - 6 * K - y), () => (d.good ? rescue(d) : unmask(d))])
      c.sort((a, b) => a[0] - b[0])
      if (c.length && c[0][0] < 38 * K) { c[0][1](); return }
      const f = S.fires.find((z) => Math.hypot(px(z.x) - x, py(z.y) - 14 * K - y) < (16 + 9 * z.lvl) * K)
      if (f) { miss(30, x, y - 24, '¡quema!'); sfx.bad(); say(SAY.burn, 1900, { eyes: 'squeeze', mouth: 'grit' }) } else { sfx.tap(); burst(x, y, ['#fff'], 4, 0.5) }
    }
    function spray(x, y, dt) { // agua en (x, y)
      const R = 36 * K
      for (const f of [...S.fires]) if (Math.hypot(px(f.x) - x, py(f.y) - 14 * K - y) < R + 7 * f.lvl) { f.lvl -= dt * 5; f.wet = S.now; if (Math.random() < dt * 14) steam(px(f.x), py(f.y) - 12, 1); if (f.lvl <= 0) putOut(f) }
      for (const d of [...S.deer]) if (Math.hypot(px(d.x) - x, py(d.y) - y) < R * 0.8) {
        d.wet = (d.wet || 0) + dt
        if (!d.good && d.wet > 0.14) unmask(d, true)
        else if (d.good && !d.brr && d.wet > 0.2) { d.brr = true; float(px(d.x), py(d.y) - 38 * K, '¡Brrr! ✋', '#fff', 14) }
      }
      for (const e of [...S.elves]) if (Math.hypot(e.x - x, giftsY - 22 * K - y) < R) catchElf(e, true)
      for (const b of [...S.balls]) if (Math.hypot(b.x - x, b.y - y) < R) popBall(b)
      S.gifts.forEach((g, i) => { if (g.burn && Math.hypot(px(giftX(i)) - x, giftsY - y) < R) { g.wet += dt; if (g.wet > 0.3) { g.burn = 0; g.wet = 0; hit(80, px(giftX(i)), giftsY - 34, '¡salvado!'); sfx.star(); steam(px(giftX(i)), giftsY - 10, 8) } } })
      const B = S.boss
      if (B && !B.out && S.now > B.at + 1500 && Math.hypot(B.x - x, B.y - y) < R + 26 * K) {
        B.hp -= dt * 15; B.hurt = S.now; B.pts = (B.pts || 0) + dt * 60
        if (B.pts >= 30) { S.score += 30; B.pts -= 30; float(B.x + (Math.random() - 0.5) * 40, B.y - 44 * K, '+30', '#9fe3ff', 14) }
        if (B.hp <= 0) beatBoss()
      }
    }
    function beatBoss() {
      const B = S.boss; B.out = S.now; B.hp = 0
      hit(600, B.x, B.y - 50, '¡JEFE FUERA!'); sfx.boom(); setTimeout(() => sfx.star(), 350); S.shake = 16
      burst(B.x, B.y, ['#ffe066', '#ff8f1f', '#fff', '#7fd3ff'], 46, 1.8)
      for (const b of S.balls) burst(b.x, b.y, ['#fff', '#7fd3ff'], 6); S.balls = []
      for (const f of S.fires) steam(px(f.x), py(f.y), 5); S.fires = []
      S.gifts.forEach((g) => { g.burn = 0 })
      S.stampAt = S.now + 1500; S.deer = S.deer.filter((d) => d.good); say(SAY.win, 2600, { eyes: 'happy', mouth: 'big' })
      if (modeRef.current === 'hose') setTimeout(() => setMode('hand'), 900)
    }

    // ---------- entrada ----------
    const pos = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] }
    const down = (e) => {
      e.preventDefault(); if (S.done) return
      const [x, y] = pos(e)
      if (modeRef.current === 'hand') { touch(x, y); return }
      if (jet.on) return
      jet.on = true; jet.id = e.pointerId; jet.x = x; jet.y = y; jet.tap = S.now + 210
      try { cv.setPointerCapture(e.pointerId) } catch {}
    }
    const move = (e) => { if (jet.on && e.pointerId === jet.id) [jet.x, jet.y] = pos(e) }
    const up = (e) => { if (e.pointerId === jet.id) { jet.on = false; jet.id = null } }
    cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', move); cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up)

    // ---------- lógica ----------
    const t0 = performance.now(); let last = 0, raf, lastHud = '', mi = 0, mAt = 600, hiss = 0, timers = []
    const later = (f, ms) => timers.push(setTimeout(f, ms))
    for (let k = 1; k <= 5; k++) later(() => { const c = document.createElement('canvas'); c.width = bg.width; c.height = bg.height; const g = c.getContext('2d', { alpha: false }); g.drawImage(bg, 0, 0); g.fillStyle = `rgba(255,80,20,${k * 0.04})`; g.fillRect(0, 0, c.width, c.height); hot[k] = c }, 200 + k * 160)
    const showBanner = (b) => { setBanner(b); later(() => setBanner((c) => (c === b ? null : c)), 2200) }

    function update(dt) {
      const now = S.now
      const ph = phaseAt(now); if (ph !== S.ph) { S.ph = ph; showBanner({ i: ph, tag: `FASE ${ph + 1}/3`, ...PHASES[ph] }); if (ph) sfx.level() }
      if (mAt < now - 400) mAt = now // al volver de otra app no suelta todas las notas de golpe
      while (mAt < now + 60) { // música
        const [f, d] = J[mi++ % J.length], b = [235, 205, 180][ph] * (S.boss && !S.boss.out ? 0.88 : 1)
        synth.tone(f, (d * b * 0.85) / 1000, 'square', 0.016); synth.tone(f / 2, (d * b * 0.8) / 1000, 'triangle', 0.035); mAt += d * b
      }
      const bossOn = S.boss && !S.boss.out
      while (S.di < plan.deer.length && plan.deer[S.di].at <= now) {
        const d = plan.deer[S.di++]
        if (S.stampAt) continue
        if (!S.fires.some((f) => Math.abs(f.x - d.x) < 0.13 && Math.abs(f.y - d.y) < 0.24)) S.deer.push({ ...d, born: now })
      }
      if (S.stampAt && now > S.stampAt && S.si < plan.stamp.length && now < TIME * 1000 - 900) { const d = plan.stamp[S.si++]; S.deer.push({ ...d, good: true, e: target, born: now, ttl: 1900 }); S.stampAt = now + 420 }
      while (S.fi < plan.fires.length && plan.fires[S.fi].at <= now) { const f = plan.fires[S.fi++]; if (S.fires.length < 8 && !S.stampAt) S.fires.push({ x: f.x, y: f.y, lvl: 1, born: now, sd: S.id++ }) }
      while (S.ei < plan.elves.length && plan.elves[S.ei].at <= now) {
        const e = plan.elves[S.ei++]; if (S.stampAt) continue
        let g = e.gift; if (!S.gifts[g].ok) g = S.gifts.findIndex((z) => z.ok)
        if (g >= 0) S.elves.push({ ...e, gift: g, born: now, x: -30 })
      }
      S.deer = S.deer.filter((d) => now - d.born < d.ttl)
      // fuegos: crecen (4 s por nivel) y los grandes se extienden
      for (const f of [...S.fires]) {
        if (now - (f.wet || -999) > 500) f.lvl = Math.min(3, f.lvl + dt / 4)
        if (f.lvl >= 3) { f.sp = f.sp || now + 3200; if (now >= f.sp && S.fires.length < 8) { f.sp = now + 4200; S.fires.push({ x: clamp(f.x + (rs.next() - 0.5) * 0.4, 0.09, 0.91), y: clamp(f.y + (rs.next() - 0.5) * 0.7, 0, 1), lvl: 0.8, born: now, sd: S.id++ }); sfx.splash() } } else f.sp = 0
      }
      if (now - S.lastDrain >= 2000) { S.lastDrain = now; for (const f of S.fires) if (f.lvl >= 3) miss(15, px(f.x), py(f.y) - 60 * K, '', false) }
      for (const e of [...S.elves]) {
        const a = (now - e.born) / e.dur, sx = e.side < 0 ? -0.08 : 1.08
        e.x = px(sx + (giftX(e.gift) - sx) * Math.min(1, a))
        if (a >= 1) { S.elves = S.elves.filter((z) => z !== e); ignite(e.gift) }
      }
      S.gifts.forEach((g, i) => {
        if (g.ok && g.burn && now - g.burn > 3000) { g.ok = false; g.burn = 0; miss(150, px(giftX(i)), giftsY - 34, '🎁'); sfx.boom(); S.shake = 10; say(SAY.gift, 1900, { eyes: 'wide', mouth: 'sad' }); steam(px(giftX(i)), giftsY - 6, 6) }
      })
      // jefe final
      if (!S.boss && now >= BOSS_AT) { S.boss = { at: now, hp: 100, x: W / 2, y: -60, next: now + 2600 }; showBanner({ i: 9, tag: '¡ÚLTIMA ALARMA!', name: 'El Gran Pirómano', desc: '¡Manguera a él y para las bolas de fuego!' }); say(SAY.boss, 2600, { eyes: 'angry', mouth: 'grit' }); sfx.boom(); S.siren = now + 1600 }
      if (S.boss) {
        const B = S.boss
        if (!B.out) {
          const a = clamp((now - B.at) / 1300, 0, 1); B.x = W / 2 + Math.sin((now - B.at) / 1500) * W * 0.3 * a; B.y = -60 + (fy0 + 6 + 60) * (1 - (1 - a) ** 3)
          if (now > B.next && now < TIME * 1000 - 3500) {
            B.next = now + 1750; let g = plan.balls[S.bi++ % plan.balls.length]; if (!S.gifts[g].ok) g = S.gifts.findIndex((z) => z.ok)
            if (g >= 0) { S.balls.push({ x0: B.x + 24 * K, y0: B.y - 14 * K, x: B.x, y: B.y, g, at: now, dur: 2500 }); synth.noise(0.25, 0.12, 1800, 300) }
          }
        }
      }
      if (now < S.siren && Math.floor(now / 400) !== Math.floor((now - dt * 1000) / 400)) synth.tone(Math.floor(now / 400) % 2 ? 620 : 830, 0.36, 'sawtooth', 0.03)
      for (const b of [...S.balls]) {
        const a = (now - b.at) / b.dur, gx = px(giftX(b.g)); b.x = b.x0 + (gx - b.x0) * a; b.y = b.y0 + (giftsY - 14 - b.y0) * a * a - Math.sin(a * Math.PI) * 26
        if (a >= 1) { S.balls = S.balls.filter((z) => z !== b); burst(b.x, b.y, ['#ff8f1f', '#ffe066'], 10); ignite(b.g) }
      }
      // manguera
      const flowing = (jet.on || now < jet.tap) && modeRef.current === 'hose' && !S.dry && !S.done
      jet.flow = flowing
      if (flowing) {
        S.tank -= TANK.use * dt; if (S.tank <= 0) { S.tank = 0; S.dry = true; say(SAY.dry, 1500, { sweat: true, mouth: 'open' }); sfx.bad() }
        spray(jet.x, jet.y, dt)
        if (now > hiss) { hiss = now + 110; synth.noise(0.2, 0.07, 5200, 2200) }
        for (let k = 0; k < 2; k++) S.parts.push({ x: jet.x + (Math.random() - 0.5) * 26, y: jet.y + (Math.random() - 0.5) * 14, vx: (Math.random() - 0.5) * 150, vy: -40 - Math.random() * 90, g: 420, r: 1.5 + Math.random() * 2.4, c: Math.random() < 0.5 ? '#bfeaff' : '#6fc3f5', at: now, life: 380 })
      } else { S.tank = Math.min(1, S.tank + TANK.fill * dt); if (S.dry && S.tank > TANK.min * 2) S.dry = false }
      if (bossOn && Math.random() < dt * 6) S.parts.push({ x: Math.random() * W, y: giftsY, vx: 10, vy: -70 - Math.random() * 60, g: 0, r: 1.6, c: '#ffb04a', at: now, life: 1600 })
      for (const p of S.parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt }
      if (S.parts.length) S.parts = S.parts.filter((p) => now - p.at < p.life)
      if (S.floats.length) S.floats = S.floats.filter((f) => now - f.at < 1100)
      S.saving = S.saving.filter((s) => now - s.at < 750)
      S.shake = Math.max(0, S.shake - dt * 40)
      if (now >= TIME * 1000) {
        S.done = true; jet.on = false; S.endAt = now
        const alive = S.gifts.filter((g) => g.ok).length; S.score += alive * 100
        say(alive === GIFTS ? '¡Ni un regalo perdido! ¡Máquinas!' : alive ? '¡Navidad salvada! Más o menos…' : 'Bueno, los renos están bien…', 5000, { eyes: 'happy', mouth: 'big' })
        const total = Math.round(S.score)
        later(() => setEnd({ total, title: S.boss?.out ? '¡Fuego extinguido!' : '¡Tiempo!', rows: [['🦌 Renos rescatados', S.saved], ['🐺 Disfrazados tocados', S.wolves], ['🔥 Fuegos apagados', S.out], ['🧝 Elfos cazados', S.caught], ['😈 Gran Pirómano', S.boss?.out ? '¡Vencido!' : 'Se escapó'], ['⚡ Mejor racha', S.best], [`🎁 Regalos (+${alive * 100})`, `${alive}/${GIFTS}`]] }), 1300)
        for (let k = 0; k < 5; k++) later(() => { burst(W * (0.15 + Math.random() * 0.7), hz + Math.random() * 60, ['#ffe066', '#ff5a6e', '#7dffb0', '#7fd3ff', '#fff'], 26, 1.5); sfx.splash() }, k * 220)
      }
    }
    function ignite(i) { const g = S.gifts[i]; if (!g.ok || g.burn) return; g.burn = S.now; g.wet = 0; float(px(giftX(i)), giftsY - 40, '¡Arde! 🚒', '#ff8f4a', 16); synth.noise(0.3, 0.2, 1500, 300) }

    // ---------- dibujo ----------
    function draw() {
      const now = S.now, t = now / 1000
      ctx.save()
      if (S.shake > 0.5) ctx.translate((Math.random() - 0.5) * S.shake, (Math.random() - 0.5) * S.shake)
      const heat = S.fires.reduce((a, f) => a + f.lvl, 0) + (S.boss && !S.boss.out ? 8 : 0)
      let lv = heat > 3 ? Math.min(5, Math.max(1, Math.round(heat * 0.225))) : 0; while (!hot[lv]) lv--
      ctx.drawImage(hot[lv], 0, 0, W, H)
      for (let k = 0; k < 6; k++) { const a = ((t * 0.25 + k / 6) % 1); ctx.fillStyle = `rgba(220,225,245,${0.3 * (1 - a)})`; ctx.beginPath(); ctx.arc((k % 2 ? W * 0.17 + 14 : W * 0.55 + 10) + Math.sin(a * 5 + k) * 6, hz - 24 - a * 34, 4 + a * 8, 0, 6.28); ctx.fill() }
      // cosas del campo, de atrás adelante
      const items = []
      for (const f of S.fires) items.push([f.y, () => {
        const x = px(f.x), y = py(f.y), s = size(f.y), h = (18 + 15 * f.lvl) * s
        const R = h * 1.4; ctx.drawImage(glow, x - R, y - h * 0.4 - R, R * 2, R * 2)
        sprite(ctx, 'logs', x, y, s * (0.75 + f.lvl * 0.13)); flame(ctx, x, y + 2, h, t, f.sd)
        if (f.lvl >= 3) { ctx.strokeStyle = `rgba(255,60,40,${0.5 + 0.4 * Math.sin(t * 9)})`; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(x, y + 4, 34 * s, 10 * s, 0, 0, 6.28); ctx.stroke() }
        if (Math.random() < 0.04 * f.lvl) S.parts.push({ x, y: y - h, vx: (Math.random() - 0.5) * 26, vy: -40, g: -30, r: 1.7, c: '#ffc04a', at: now, life: 900 })
      }])
      for (const d of S.deer) items.push([d.y + 0.01, () => {
        const a = (now - d.born) / d.ttl, x = px(d.x), y = py(d.y), s = size(d.y)
        const inn = Math.min(1, (now - d.born) / 200), pop = inn < 1 ? inn * (1.25 - 0.25 * inn) : 1, out = a > 0.82 ? (1 - a) / 0.18 : 1
        ctx.fillStyle = 'rgba(50,60,110,.25)'; ctx.beginPath(); ctx.ellipse(x, y + 29 * s, 20 * s * pop, 5.5 * s, 0, 0, 6.28); ctx.fill()
        const tremble = d.good ? Math.sin(t * 38 + d.x * 9) * 0.8 : 0, sway = d.good ? 0 : Math.sin(t * 5) * 0.06
        if (d.gold) { ctx.drawImage(glow, x - 52, y - 52, 104, 104) }
        sprite(ctx, kind(d), x + tremble, y - Math.abs(Math.sin(t * 4 + d.x * 7)) * 3, s, { sx: pop * (0.6 + 0.4 * out), sy: pop * (0.6 + 0.4 * out), rot: sway, a: Math.min(inn * 1.5, out * 1.3, 1) })
        if (d.brr) { ctx.fillStyle = '#7fd3ff'; for (const k of [-1, 1]) { ctx.beginPath(); ctx.arc(x + k * 20 * s, y - 10 + ((t * 40 + k * 8) % 20), 2.4, 0, 6.28); ctx.fill() } }
      }])
      items.sort((a, b) => a[0] - b[0]).forEach((i) => i[1]())
      if (S.boss) {
        const B = S.boss, s = K * 1.35
        if (!B.out) {
          ctx.drawImage(glow, B.x - 80, B.y - 80, 160, 160)
          const hurt = now - (B.hurt || -999) < 90
          sprite(ctx, Math.floor(t * 5) % 2 ? 'boss1' : 'boss0', B.x + (hurt ? (Math.random() - 0.5) * 7 : 0), B.y, s, { a: hurt ? 0.8 : 1 })
          flame(ctx, B.x + 23 * s, B.y - 13 * s, 26 * K, t, 3)
          const bw = 92 * K; ctx.fillStyle = 'rgba(20,10,30,.75)'; ctx.fillRect(B.x - bw / 2 - 2, B.y - 72 * K, bw + 4, 10); ctx.fillStyle = '#ff5a3c'; ctx.fillRect(B.x - bw / 2, B.y - 72 * K + 2, (bw * B.hp) / 100, 6)
        } else { const a = (now - B.out) / 1300; if (a < 1) sprite(ctx, 'boss0', B.x + a * W * 0.5, B.y - Math.sin(a * 2.6) * 120, s * (1 - a * 0.6), { rot: a * 14, a: 1 - a * 0.6 }) }
      }
      // regalos
      S.gifts.forEach((g, i) => {
        const x = px(giftX(i))
        if (!g.ok) { sprite(ctx, 'ash', x, giftsY, K * 0.92); return }
        sprite(ctx, 'gift' + i, x + (g.burn ? Math.sin(t * 40) * 1.5 : 0), giftsY, K * 0.92)
        if (g.burn) {
          flame(ctx, x, giftsY + 8, 40 * K, t, i); const a = 1 - (now - g.burn) / 3000
          ctx.strokeStyle = 'rgba(0,0,0,.4)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(x, giftsY - 2, 25 * K, 0, 6.28); ctx.stroke(); ctx.strokeStyle = a < 0.4 ? '#ff4040' : '#ffe066'; ctx.lineWidth = 3.4; ctx.beginPath(); ctx.arc(x, giftsY - 2, 25 * K, -1.57, -1.57 + 6.28 * a); ctx.stroke()
        }
      })
      for (const e of S.elves) { const y = giftsY - 20 * K - Math.abs(Math.sin(t * 11)) * 4, f = e.side > 0; sprite(ctx, Math.floor(t * 8) % 2 ? 'elf0' : 'elf1', e.x, y, K * 0.95, { flip: f }); flame(ctx, e.x + (f ? -22 : 22) * K, y - 12 * K, 19 * K, t, e.born) }
      for (const b of S.balls) { ctx.drawImage(glow, b.x - 34, b.y - 34, 68, 68); flame(ctx, b.x, b.y + 10, 34 * K, t, b.at); ctx.fillStyle = '#fff3b0'; ctx.beginPath(); ctx.arc(b.x, b.y + 2, 7 * K, 0, 6.28); ctx.fill() }
      // rescatados que saltan al camión y malos que huyen
      for (const s of S.saving) {
        const a = (now - s.at) / 750
        if (s.flee) sprite(ctx, s.k, s.x + s.flee * a * a * W * 0.7, s.y - Math.abs(Math.sin(a * 9)) * 16 - (s.spin ? a * 60 : 0), s.s, { flip: s.flee > 0, rot: s.spin ? a * 11 * s.flee : 0, a: 1.4 - a * 1.4 })
        else { const x = s.x + (hero.x - 30 - s.x) * a, y = s.y + (hero.y - 14 - s.y) * a - Math.sin(a * Math.PI) * 70; sprite(ctx, s.k, x, y, s.s * (1 - a * 0.55), { rot: Math.sin(a * 6) * 0.2, a: a > 0.85 ? (1 - a) / 0.15 : 1 }) }
      }
      // camión, chorro y Antonio
      const aim = jet.flow ? Math.atan2(jet.y - (hero.y + 4), jet.x - hero.x) : -Math.PI / 2 + Math.sin(t * 1.4) * 0.12
      sprite(ctx, 'truck', hero.x - 4, hero.y + 14, clamp(W / 400, 0.8, 1.05))
      if (Math.floor(t * 4) % 2) { ctx.drawImage(glow, hero.x + 18, hero.y - 48, 44, 44) }
      if (jet.flow) {
        const nx = hero.x + Math.cos(aim) * 46, ny = hero.y + 6 + Math.sin(aim) * 46, mx = (nx + jet.x) / 2, my = Math.min(ny, jet.y) + Math.abs(ny - jet.y) * 0.25 - 26
        ctx.lineCap = 'round'
        for (const [c, w] of [['rgba(60,150,225,.55)', 15], ['rgba(130,210,255,.9)', 9], ['rgba(255,255,255,.9)', 3.4]]) { ctx.strokeStyle = c; ctx.lineWidth = w + Math.sin(t * 40) * 1.2; ctx.beginPath(); ctx.moveTo(nx, ny); ctx.quadraticCurveTo(mx, my, jet.x, jet.y); ctx.stroke() }
        ctx.fillStyle = 'rgba(200,238,255,.55)'; for (let k = 0; k < 5; k++) { const a = k * 1.257 + t * 9; ctx.beginPath(); ctx.arc(jet.x + Math.cos(a) * 13, jet.y + Math.sin(a) * 9, 7 + Math.sin(t * 22 + k) * 2.4, 0, 6.28); ctx.fill() }
        ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(jet.x, jet.y, 36 * K, 0, 6.28); ctx.stroke()
      }
      const face = S.face && now < S.face.until ? S.face : jet.flow ? { eyes: 'angry', mouth: 'grit' } : {}
      drawAntonio(ctx, hero.x, hero.y + Math.sin(t * 3) * 1, 0.92, { aim, ...face, now })
      for (const p of S.parts) { const a = 1 - (now - p.at) / p.life; ctx.globalAlpha = Math.max(0, Math.min(1, a * 1.5)); ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (0.5 + a * 0.5), 0, 6.28); ctx.fill() }
      ctx.globalAlpha = 1; ctx.fillStyle = 'rgba(255,255,255,.85)'
      for (const f of snow) { const y = ((f.y + t * f.v) % 1) * H; ctx.beginPath(); ctx.arc(f.x * W + Math.sin(t + f.y * 20) * 8, y, f.r, 0, 6.28); ctx.fill() }
      if (S.say && now < S.say.until) bubble(ctx, hero.x, hero.y - 44, S.say.t, W, Math.min(1, (S.say.until - now) / 250, (now - S.say.at) / 120))
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'
      for (const f of S.floats) { const a = (now - f.at) / 1100; ctx.globalAlpha = Math.min(1, (1 - a) * 2.2); ctx.font = `900 ${f.s * (a < 0.12 ? 0.7 + a * 3.4 : 1.1)}px system-ui`; const hw = ctx.measureText(f.t).width / 2 + 8; f.x = clamp(f.x, hw, W - hw); ctx.lineWidth = 4.5; ctx.strokeStyle = 'rgba(30,15,45,.85)'; ctx.strokeText(f.t, f.x, f.y - a * 34); ctx.fillStyle = f.col; ctx.fillText(f.t, f.x, f.y - a * 34) }
      ctx.globalAlpha = 1; ctx.restore()
    }
    const loop = () => {
      const now = performance.now() - t0, dt = Math.min(0.1, (now - last) / 1000); last = now; S.now = now
      if (!S.done) update(dt); else { for (const p of S.parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt } S.parts = S.parts.filter((p) => now - p.at < p.life); S.floats = S.floats.filter((f) => now - f.at < 1100); jet.flow = false }
      draw()
      const h = { left: Math.max(0, TIME - now / 1000), score: Math.round(S.score), big: S.fires.filter((f) => f.lvl >= 3).length, mult: mult(), tank: Math.round(S.tank * 20) / 20, dry: S.dry }
      const key = [Math.ceil(h.left * 2), h.score, h.big, h.mult, h.tank, h.dry].join()
      if (key !== lastHud) { lastHud = key; setHud(h) }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => { cancelAnimationFrame(raf); timers.forEach(clearTimeout); cv.removeEventListener('pointerdown', down); cv.removeEventListener('pointermove', move); cv.removeEventListener('pointerup', up); cv.removeEventListener('pointercancel', up) }
  }, [started])

  function setMode(m) { modeRef.current = m; setModeState(m) }
  const pick = (m) => (e) => { e.preventDefault(); if (modeRef.current !== m) sfx.flip(); setMode(m) }

  if (!started) return (
    <Ready title={theme.gameName || 'Salvar a los renos del fuego'} icon={custom || <img src={bomberoIcon()} alt="" width="104" height="104" draggable={false} />} variant="night" music="wenceslas" cover={{ ...PORTADA, by: `El juego de ${heroName}` }} onGo={() => setStarted(true)}>
      <p><b>✋ Manos:</b> toca los {target} (<b>+100</b>). Ojo: hay {decoys.join(' ')} <b>disfrazados</b> con cuernos de bazar, y restan.</p>
      <p><b>🚒 Manguera de {heroName}:</b> <b>mantén el dedo y barre</b> los 🔥 (<b>+60</b>). Si se acaba la presión, suelta un momento.</p>
      <p><b>🧝 Elfos pirómanos:</b> páralos antes de que quemen los 🎁 del Team Piñita (<b>+150</b>). Si uno arde, ¡aún puedes apagarlo!</p>
      <p><b>3 fases y jefe final · 3 min.</b> Acierta seguido para la racha ×2. +100 por cada 🎁 a salvo.</p>
    </Ready>
  )
  return (
    <div className="bb-wrap">
      <div className="pz-hud"><HUD left={hud.left} total={TIME} score={hud.score} extra={hud.big ? <span className="pill hot">🔥 {hud.big}</span> : <span className="pill">{hud.mult > 1 ? `⚡ ×${String(hud.mult).replace('.', ',')}` : '⚡ ×1'}</span>} /></div>
      <canvas ref={canvasRef} className="bb-canvas" />
      <button className={`bb-tool hand ${mode === 'hand' ? 'on' : ''}`} onPointerDown={pick('hand')}><b>✋</b><span>Manos</span></button>
      <button className={`bb-tool hose ${mode === 'hose' ? 'on' : ''}`} onPointerDown={pick('hose')}><b>💦</b><span>Manguera</span><i className={hud.dry ? 'dry' : ''}><u style={{ width: `${hud.tank * 100}%` }} /></i></button>
      {banner && !end && <div className="phase-banner" key={banner.i}><small>{banner.tag}</small>{banner.name}<span>{banner.desc}</span></div>}
      {end && <Summary title={end.title} rows={end.rows} total={end.total} onDone={() => onFinish(end.total)} />}
    </div>
  )
}
