import { useEffect, useRef, useState } from 'react'
import { makeRng } from './rng'
import { Ready, HUD, Summary } from './common'
import { sfx, isMuted } from './sfx'
import { drawChar, drawPlaza, drawEnemy, drawBook, drawCoffee, drawSolid, drawBg, drawCastle, drawPole, drawProp, drawSnow, plazaIcon, rr } from './plazaArt'
import { plazaBg } from './plazaFondos'
import { pic } from './portadaArt'

// Persigue la plaza (día de Claudia y Michel, que están opositando). Plataformas a lo Mario en 3 niveles:
// 1) Claudia y el temario de la Junta (Sevilla), 2) Michel y las opos de Historia (ruinas), 3) los dos juntos de noche.
// La plaza (un pergamino con alas) se escapa por delante y cada nivel acaba en su "castillo": bandera + puerta.
// Enemigos: opositores rivales vestidos de elfos mafiosos; el Padrino lanza chuletas. Pablo y Miguel (ya con plaza) ayudan.
const T = 32
const GRAV = 2100, JUMP = 700, CUT = 260
const LEVELS = [
  { who: 'claudia', time: 70, speed: 185, name: 'Claudia y el temario de la Junta', desc: 'Pisa a los elfos mafiosos y llega a la Junta' },
  { who: 'michel', time: 70, speed: 195, name: 'Michel y las opos de Historia', desc: 'Cuidado con las fechas voladoras' },
  { who: 'both', time: 75, speed: 205, name: '¡Los dos a por la plaza!', desc: 'Esta vez no se escapa' },
]
const DATES = ['1492', '1812', '711', '1898', '1588', '1212']
const LINES = {
  claudia: { ok: ['¡Jajaja!', '¡Esa me la sé!', 'Tema superado 😂', '¡Vamos Junta!'], bad: ['¡Ay, jajaja… duele!', 'Eso no entraba en el temario 😭', '¡Elfo tramposo!'] },
  michel: { ok: ['¡Como en 1492!', 'Veni, vidi, vici', '¡Por la Historia!'], bad: ['Eso no venía en el BOE', '¡Me ha despeinado el bigote!', '¡Mafioso!'] },
}
const TAUNT = ['¡Atrápame si puedes!', 'Nos vemos en la próxima convocatoria 😜', 'Tic, tac… 📅', '¡Más temas, más temas!']

let AC = null
function beep(f, d, type = 'square', v = 0.045, f2 = null) {
  if (isMuted()) return
  try {
    if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)()
    if (AC.state === 'suspended') AC.resume()
    const t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain()
    o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d)
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d)
    o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d + 0.02)
  } catch {}
}
const snd = {
  jump: () => beep(330, 0.16, 'square', 0.04, 700),
  book: (n) => { const k = Math.pow(2, (n % 8) / 12); beep(988 * k, 0.06); setTimeout(() => beep(1318 * k, 0.12), 50) },
  stomp: () => { beep(500, 0.08, 'square', 0.06, 200); beep(260, 0.1, 'triangle', 0.08, 120) },
  bump: () => beep(160, 0.08, 'square', 0.06, 110),
  pole: () => beep(400, 0.6, 'square', 0.04, 1400),
}

// ---------- generación del nivel ----------
function buildLevel(lvl, seed) {
  const r = makeRng(seed * 7 + lvl * 101)
  const S = [], I = [], E = [], C = [], D = []
  let x = 0, bc = 0
  const ground = (tx, n) => S.push({ x: x + tx * T, y: 0, w: n * T, h: 300, k: 'ground', ph: lvl })
  const stack = (tx, h, w = 2) => S.push({ x: x + tx * T, y: -h * T, w: w * T, h: h * T, k: 'stack', ph: lvl })
  const plat = (tx, ty, n) => S.push({ x: x + tx * T, y: -ty * T, w: n * T, h: 12, k: 'plat', ph: lvl, oneway: true })
  const block = (tx, ty, k, give) => S.push({ x: x + tx * T, y: -ty * T, w: T, h: T, k, give, bump: 0, ph: lvl })
  const book = (tx, ty) => I.push({ k: 'book', x: x + tx * T + T / 2, y: -ty * T, c: bc++ })
  const coffee = (tx, ty) => I.push({ k: 'coffee', x: x + tx * T + T / 2, y: -ty * T })
  const elf = (tx, onY = 0) => E.push({ k: 'elfo', x: x + tx * T + 6, y: onY - 34, w: 20, h: 34, vx: -42, vy: 0 })
  const padrino = (tx, onY = 0) => E.push({ k: 'padrino', x: x + tx * T + 4, y: onY - 42, w: 24, h: 42, vx: 0, vy: 0, cd: 1 + r.next(), hp: 1 })
  const flyer = (tx, ty) => {
    const lab = lvl === 0 ? 'BOJA' : lvl === 1 ? r.pick(DATES) : r.pick(['BOJA', ...DATES])
    E.push({ k: 'fly', x: x + tx * T, y0: -ty * T, y: -ty * T, w: 24, h: 18, vx: -55, vy: 0, ph: r.next() * 6, label: lab, fly: true,
      c: lab === 'BOJA' ? '#1f6b3a' : '#3a2d5a', paper: lab === 'BOJA' ? '#e9f7ee' : '#f6ecd2', ink: lab === 'BOJA' ? '#1f6b3a' : '#7a1a1a' })
  }
  const giveQ = () => { const q = r.next(); return q < 0.45 ? 'coffee' : q < 0.7 ? 'star' : q < 0.85 ? 'shield' : 'books' }
  const T_ = {
    flat: () => { const w = 6 + r.int(0, 2); ground(0, w); for (let i = 1; i < w - 1; i++) if (r.next() < 0.6) book(i, 1); if (r.next() < 0.5) elf(w - 2); return w },
    pit: () => { const g = [2, 2, 3][lvl] + r.int(0, 1); ground(0, 2); ground(2 + g, 3); for (let i = 0; i < g; i++) book(2 + i, 2.2 + Math.sin(((i + 0.5) / g) * Math.PI) * 1.2); return 5 + g },
    pipes: () => { ground(0, 11); stack(2, r.int(1, 2)); stack(8, r.int(2, lvl ? 3 : 2)); elf(5); if (lvl) elf(6.5); book(2.5, 3.6); book(8.5, 4.6); return 11 },
    qrow: () => {
      ground(0, 9); const ks = ['brick', 'q', 'brick', 'q', 'brick']
      ks.forEach((k, i) => block(2 + i, 4, k, k === 'q' ? giveQ() : 'book'))
      book(3, 1); book(5, 1); if (r.next() < 0.7) elf(7)
      return 9
    },
    platPit: () => {
      const g = 6; ground(0, 2); plat(3, 2.2, 2); ground(2 + g, 3)
      book(3.5, 3.4); book(4.5, 3.4); if (lvl) flyer(5, 3.6)
      return 5 + g
    },
    stairs: () => {
      ground(0, 4); for (let i = 1; i <= 3; i++) stack(i, i, 1)
      ground(6, 5); for (let i = 0; i < 3; i++) stack(6 + i, 3 - i, 1)
      book(4.5, 4.6); book(5.5, 4.6); coffee(5, 5.6)
      return 11
    },
    gang: () => { ground(0, 11); elf(4); elf(6); if (lvl) elf(8); plat(3, 3, 4); for (let i = 3; i < 7; i++) book(i, 4); return 11 },
    flyers: () => { ground(0, 9); flyer(5, 2.3); if (lvl) flyer(8, 3.2); for (let i = 2; i < 8; i++) book(i, 1); return 9 },
    padrino: () => { ground(0, 11); stack(6, 2); padrino(6.3, -2 * T); elf(3); book(2, 1); book(3, 1); return 11 },
    heaven: () => { ground(0, 10); plat(1, 2.6, 3); plat(5, 4.6, 3); for (let i = 1; i < 4; i++) book(i, 3.6); for (let i = 5; i < 8; i++) book(i, 5.6); block(8, 3, 'q', giveQ()); return 10 },
  }
  const W = [
    { flat: 3, pit: 3, pipes: 3, qrow: 3, platPit: 1, stairs: 2, gang: 2, flyers: 2, padrino: 0, heaven: 2 },
    { flat: 2, pit: 3, pipes: 3, qrow: 3, platPit: 2, stairs: 2, gang: 2, flyers: 3, padrino: 2, heaven: 2 },
    { flat: 1, pit: 3, pipes: 3, qrow: 3, platPit: 2, stairs: 2, gang: 3, flyers: 2, padrino: 3, heaven: 2 },
  ][lvl]
  const pick = () => { const tot = Object.values(W).reduce((a, b) => a + b, 0); let q = r.next() * tot; for (const [k, w] of Object.entries(W)) { q -= w; if (q < 0) return k } return 'flat' }
  // zona de salida
  ground(0, 10); for (let i = 5; i < 9; i++) book(i, 1); x += 10 * T
  let last = ''
  const N = 20
  for (let n = 0; n < N; n++) {
    if (n === 6 || n === 14) { // cameo: Miguel o Pablo, que ya tienen plaza
      ground(0, 9); C.push({ who: n === 6 ? 'miguel' : 'pablo', x: x + 5 * T + 16, used: false }); book(2, 1); book(3, 1); x += 9 * T; continue
    }
    let k = pick(); if (k === last) k = pick(); last = k
    x += T_[k]() * T
  }
  // escalera final, mástil y castillo
  ground(0, 40); for (let i = 0; i < 5; i++) stack(1 + i, i + 1, 1); stack(6, 5, 1)
  const poleX = x + 10 * T + 16, castleX = x + 14 * T
  // adornos sobre el suelo (sin pisar escaleras ni pilas)
  const KINDS = [['farola', 'maceta', 'farola', 'cartel'], ['antorcha', 'anfora', 'busto', 'pergamino'], ['arbolito', 'muneco', 'regalos', 'arbolito']][lvl]
  const SIGNS = [['OPOSICIONES →', 'JUNTA 2 km', 'TEMA 47 →', '¡ÁNIMO!'], ['TEMA 1', 'AÑO 711', 'ITÁLICA', 'TEMA 63']][lvl] || []
  const free = (px) => S.some((s) => s.k === 'ground' && px > s.x + 20 && px < s.x + s.w - 20) && !S.some((s) => s.k === 'stack' && px > s.x - 24 && px < s.x + s.w + 24)
  for (let px = 5 * T; px < poleX - 6 * T; px += T * (3 + r.int(0, 3))) if (free(px)) D.push({ k: r.pick(KINDS), x: px, txt: r.pick(SIGNS) })
  x += 40 * T
  return { S, I, E, C, D, poleX, castleX, endX: x }
}

const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y

const PORTADA = {
  bg: (g, w, h) => { const sc = h / 520, gy = h * 0.66; const b = plazaBg(g, w, h, gy, sc, 0, 40); b.sky(); b.land(); g.fillStyle = '#c98a4e'; g.fillRect(0, gy, w, h) },
  heroes: [
    { get src() { return pic('p-claudia', 60, 66, 7, (g) => drawChar(g, 'claudia', 30, 63, 0.06, { run: true, mood: 'laugh' })) }, h: 76, x: -30, z: 2 },
    { get src() { return pic('p-michel', 60, 66, 7, (g) => drawChar(g, 'michel', 30, 63, 0.2, { run: true })) }, h: 72, x: 0, z: 1 },
    { get src() { return pic('p-plaza', 90, 90, 6, (g) => drawPlaza(g, 45, 40, 0.3, 1.7)) }, h: 46, x: 31, y: 50, z: 2 },
  ],
  tint: ['#ffe066', '#b8482a'], by: 'El juego de Claudia y Michel', time: '3 min', props: ['📚', '☕', '🛡️'],
}

export default function Plaza({ seed, theme, onFinish }) {
  const canvasRef = useRef(null)
  const keys = useRef({ l: 0, r: 0, j: 0 })
  const [started, setStarted] = useState(false)
  const [hud, setHud] = useState({ score: 0, books: 0, lvl: 0 })
  const [left, setLeft] = useState(LEVELS[0].time)
  const [banner, setBanner] = useState(null)
  const [end, setEnd] = useState(null)
  const nameA = theme.p1 || 'Claudia', nameB = theme.p2 || 'Michel'

  useEffect(() => {
    if (!started) return
    const cv = canvasRef.current, ctx = cv.getContext('2d', { alpha: false })
    let W, H, dpr, sc, gy, viewW
    const fit = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight
      cv.width = W * dpr; cv.height = H * dpr
      gy = H - Math.min(104, H * 0.2)
      sc = Math.min(W / 320, gy / 330)
      viewW = W / sc
    }
    fit(); plazaBg(ctx, W, H, gy, sc) // los tres niveles quedan pintados antes de empezar
    const rs = makeRng(seed + 3), ra = makeRng(seed + 17)
    const stars = Array.from({ length: 70 }, () => ({ x: rs.next(), y: rs.next() * 0.8, s: rs.next() < 0.2 ? 2 : 1, a: 0.3 + rs.next() * 0.6 }))
    const G = { score: 0, books: 0, stomps: 0, hits: 0, falls: 0, flags: 0, timeBonus: 0, caught: false, done: false, t: 0, lvl: -1 }
    let L, P, cam, tl, phase, seq, plaza, parts, floats, say, trail, dust, wasAir, fallLog, inv, star, boost, shield, combo, ctrlLock, lastSafe, pops
    const push = () => setHud({ score: G.score, books: G.books, lvl: G.lvl })
    const float = (x, y, txt, c = '#ffe066') => floats.push({ x, y, txt, c, t: G.t })
    const burst = (x, y, cols, n = 10) => { for (let k = 0; k < n; k++) parts.push({ x, y, vx: (Math.random() - 0.5) * 260, vy: -Math.random() * 280 - 60, t: G.t, c: cols[k % cols.length] }) }
    const talk = (text, who = 'p', d = 1.6) => { say = { text, who, until: G.t + d } }
    const lead = () => (LEVELS[G.lvl].who === 'michel' ? 'michel' : 'claudia')
    const line = (kind) => { const a = LINES[lead()][kind]; return a[Math.floor(Math.random() * a.length)] }

    function startLevel(i) {
      G.lvl = i
      L = buildLevel(i, seed)
      P = { x: 3 * T, y: -44, w: 20, h: 44, vx: 0, vy: 0, onG: false, coyote: 0, buf: 0, face: 1, jumping: false }
      cam = 0; tl = LEVELS[i].time; phase = 'play'; seq = 0
      plaza = { x: 9 * T, y: -150, inCastle: false }
      parts = []; floats = []; trail = []; pops = []; dust = []; wasAir = false; fallLog = []; say = null
      inv = 0; star = 0; boost = 0; shield = false; combo = 0; ctrlLock = 0; lastSafe = { x: 3 * T, y: -44 }
      setLeft(tl); push()
      setBanner({ i, name: LEVELS[i].name, desc: LEVELS[i].desc }); setTimeout(() => setBanner(null), 2300)
      if (i) sfx.level()
      setTimeout(() => talk(TAUNT[i % TAUNT.length], 'plaza', 2), 900)
    }
    startLevel(0)

    // ---------- física ----------
    const solidsNear = (x0, x1) => L.S.filter((s) => s.x < x1 && s.x + s.w > x0)
    function moveBody(b, dt, isPlayer) {
      const near = solidsNear(b.x - 40, b.x + b.w + 40)
      b.x += b.vx * dt
      let hitWall = false
      for (const s of near) {
        if (s.oneway || !overlap(b, s)) continue
        if (b.vx > 0) b.x = s.x - b.w; else if (b.vx < 0) b.x = s.x + s.w
        hitWall = true; if (isPlayer) b.vx = 0
      }
      const prevBottom = b.y + b.h
      b.vy = Math.min(b.vy + GRAV * dt, 950); b.y += b.vy * dt
      b.onG = false
      for (const s of near) {
        if (!overlap(b, s)) continue
        if (s.oneway) { if (b.vy >= 0 && prevBottom <= s.y + 2) { b.y = s.y - b.h; b.vy = 0; b.onG = s } continue }
        if (b.vy > 0) { b.y = s.y - b.h; b.vy = 0; b.onG = s }
        else if (b.vy < 0) { b.y = s.y + s.h; b.vy = 0; if (isPlayer) headBump(s) }
      }
      return hitWall
    }
    function headBump(s) {
      if (s.k !== 'q' && s.k !== 'brick') return
      s.bump = 0.18; snd.bump()
      for (const e of L.E) if (!e.dead && !e.fly && e.x + e.w > s.x && e.x < s.x + s.w && Math.abs(e.y + e.h - s.y) < 4) kill(e, 100)
      if (s.used || !s.give) return
      if (s.k === 'brick') { s.give = null; addBook(s.x + 16, s.y - 10); pops.push({ k: 'book', x: s.x + 16, y: s.y, t: G.t }); return }
      s.used = true
      const g = s.give
      pops.push({ k: g, x: s.x + 16, y: s.y, t: G.t })
      if (g === 'coffee') { boost = 5; G.score += 50; float(s.x + 16, s.y - 30, '☕ ¡Cafelito! Turbo'); sfx.star() }
      else if (g === 'star') { star = 7; G.score += 100; float(s.x + 16, s.y - 30, '📚 ¡Temario completo!'); sfx.star() }
      else if (g === 'shield') { shield = true; G.score += 50; float(s.x + 16, s.y - 30, '🛡️ Escudo anti-nervios'); sfx.star() }
      else { for (let k = 0; k < 5; k++) setTimeout(() => addBook(s.x + 16, s.y - 20), k * 90) }
      push()
    }
    function addBook(x, y) { G.books++; G.score += 10; snd.book(G.books); float(x, y - 8, '+10', '#fff'); push() }
    function kill(e, pts) {
      e.dead = G.t; G.stomps++; G.score += pts; float(e.x + e.w / 2, e.y - 10, `+${pts}`); push()
      burst(e.x + e.w / 2, e.y + e.h / 2, e.k === 'chuleta' ? ['#fff', '#cfe'] : ['#2fa84f', '#111', '#ffd23f'], 8)
    }
    function hurt() {
      if (inv > 0 || star > 0 || phase !== 'play') return
      if (shield) { shield = false; inv = 1.2; float(P.x + 10, P.y - 10, '🛡️ ¡Escudo!', '#7fd3ff'); sfx.tap(); return }
      G.hits++; G.score = Math.max(0, G.score - 100); inv = 1.8; ctrlLock = 0.35
      P.vx = -170 * P.face; P.vy = -330
      float(P.x + 10, P.y - 10, '−100', '#ff6b6b'); talk(line('bad')); sfx.bad(); push()
    }
    function press() {
      if (phase !== 'play') return
      keys.current.j = 1
      if (P.onG || P.coyote > 0) doJump(); else P.buf = 0.13
    }
    function puff(n = 4) { for (let k = 0; k < n; k++) dust.push({ x: P.x + P.w / 2 + (k - (n - 1) / 2) * 7, y: P.y + P.h - 2, d: (k - (n - 1) / 2), t: G.t }) }
    function doJump() { puff(3); P.vy = -JUMP; P.onG = false; P.coyote = 0; P.buf = 0; P.jumping = true; snd.jump() }

    function step(dt) {
      G.t += dt
      const lv = LEVELS[G.lvl], k = keys.current
      if (inv > 0) inv -= dt
      if (star > 0) star -= dt
      if (boost > 0) boost -= dt
      if (ctrlLock > 0) ctrlLock -= dt
      for (const s of L.S) if (s.bump > 0) s.bump -= dt

      if (phase === 'play') {
        tl -= dt
        // movimiento horizontal (acelera hasta la velocidad máxima)
        const max = lv.speed * (boost > 0 ? 1.4 : 1) * (star > 0 ? 1.15 : 1)
        const dir = ctrlLock > 0 ? 0 : (k.r ? 1 : 0) - (k.l ? 1 : 0)
        if (ctrlLock <= 0) {
          if (dir) { P.face = dir; const a = P.onG ? 1100 : 750; P.vx += dir * a * dt; if (Math.abs(P.vx) > max) P.vx = Math.sign(P.vx) * Math.max(max, Math.abs(P.vx) - 900 * dt) }
          else { const f = (P.onG ? 1400 : 300) * dt; P.vx = Math.abs(P.vx) <= f ? 0 : P.vx - Math.sign(P.vx) * f }
        }
        if (P.jumping && !k.j && P.vy < -CUT) P.vy = -CUT
        const prevBottom = P.y + P.h
        moveBody(P, dt, true)
        if (P.x < 4) { P.x = 4; if (P.vx < 0) P.vx = 0 }
        if (P.onG && wasAir) puff(4)
        wasAir = !P.onG
        if (P.onG) {
          P.coyote = 0.09; P.jumping = false; combo = 0
          if (P.onG.k === 'ground' || P.onG.k === 'stack') { const s = P.onG; lastSafe = { x: Math.max(s.x + 4, Math.min(P.x, s.x + s.w - 70)), y: s.y - P.h } }
          if (P.buf > 0) doJump()
        } else { P.coyote -= dt; if (P.buf > 0) P.buf -= dt }

        // libros y cafés
        for (const it of L.I) {
          if (it.got || Math.abs(it.x - P.x) > 40) continue
          if (Math.abs(it.x - (P.x + P.w / 2)) < 18 && it.y > P.y - 12 && it.y < P.y + P.h + 8) {
            it.got = true
            if (it.k === 'book') addBook(it.x, it.y)
            else { boost = 5; G.score += 50; float(it.x, it.y - 20, '☕ ¡Turbo!'); sfx.star(); push() }
          }
        }
        // cameos
        for (const c of L.C) {
          if (c.used || Math.abs(c.x - (P.x + P.w / 2)) > 22 || P.y + P.h < -60) continue
          c.used = G.t
          if (c.who === 'miguel') { boost = 6; G.score += 300; float(c.x, -90, '📚 Apuntes del profe Miguel +300'); talk('¡Toma mis apuntes! 😎', 'miguel', 2) }
          else { shield = true; star = Math.max(star, 3); G.score += 300; float(c.x, -90, '🧘 Respira hondo +300 · escudo'); talk('Respira… fffuuu 🚬', 'pablo', 2) }
          sfx.star(); burst(c.x, -40, ['#ffd23f', '#7dffb0', '#fff'], 14); push()
        }
        // enemigos
        for (const e of L.E) {
          if (e.dead) continue
          if (e.x > cam + viewW + 80) continue // aún no despiertan
          if (e.x + e.w < cam - 200) { e.dead = -1; continue }
          if (e.fly) { e.x += e.vx * dt; e.y = e.y0 + Math.sin(G.t * 2.6 + e.ph) * 22 }
          else if (e.k === 'chuleta') { e.vy += 500 * dt; e.x += e.vx * dt; e.y += e.vy * dt; if (e.y > 40) e.dead = -1 }
          else if (e.k === 'padrino') {
            e.vy = Math.min(e.vy + GRAV * dt, 900); e.y += e.vy * dt
            for (const s of solidsNear(e.x, e.x + e.w)) if (overlap(e, s) && e.vy > 0) { e.y = s.y - e.h; e.vy = 0 }
            e.cd -= dt
            if (e.cd <= 0 && e.x - P.x < 420 && e.x > P.x) {
              e.cd = 2 + ra.next() * 0.8; e.vy = -260
              L.E.push({ k: 'chuleta', x: e.x, y: e.y + 8, w: 16, h: 10, vx: -150 - ra.next() * 40, vy: -320 })
              beep(700, 0.1, 'triangle', 0.05, 300)
            }
          } else {
            const wall = moveBody(e, dt, false)
            if (wall) e.vx = -e.vx
            if (e.y > 400) e.dead = -1
          }
          if (e.dead) continue
          const hb = { x: e.x + 2, y: e.y + 4, w: e.w - 4, h: e.h - 4 }
          if (!overlap(P, hb)) continue
          if (star > 0) { kill(e, 100); sfx.good(); continue }
          if (P.vy > 0 && prevBottom <= e.y + 12) {
            combo++; const pts = 100 * Math.pow(2, Math.min(combo - 1, 3))
            kill(e, pts); snd.stomp(); P.vy = k.j ? -620 : -400; P.jumping = true
            if (Math.random() < 0.4) talk(line('ok'))
          } else hurt()
        }
        // caída a un hueco
        if (P.y > 320) {
          G.falls++; G.score = Math.max(0, G.score - 100)
          // si te caes 3 veces seguidas en el mismo hueco, Pablo te deja al otro lado
          fallLog = fallLog.filter((f) => G.t - f.t < 15 && Math.abs(f.x - lastSafe.x) < 40); fallLog.push({ t: G.t, x: lastSafe.x })
          if (fallLog.length >= 3) {
            const gs = L.S.filter((q) => q.k === 'ground').sort((a, b) => a.x - b.x)
            const cur = gs.filter((q) => q.x <= lastSafe.x + 1).pop(), nx = cur && gs.find((q) => q.x >= cur.x + cur.w)
            if (nx) { lastSafe = { x: nx.x + 10, y: -300 }; fallLog = []; talk('Pablo: respira, que te ayudo 🧘', 'p', 2.2) }
          }
          P.x = lastSafe.x; P.y = lastSafe.y - 20; P.vx = 0; P.vy = 0; ctrlLock = 0.25
          for (const e of L.E) if (!e.dead && Math.abs(e.x - P.x) < 90) e.dead = -1 // que no te espere un elfo al reaparecer
          inv = 2; float(P.x + 10, P.y - 10, '−100', '#ff6b6b'); talk(line('bad')); sfx.bad(); push()
        }
        // bandera
        if (P.x + P.w >= L.poleX - 3) {
          phase = 'pole'; seq = 0
          const hgt = Math.max(0, Math.min(1, -(P.y + P.h) / 290))
          const pts = Math.round(100 + hgt * 900) - (Math.round(100 + hgt * 900) % 50)
          G.score += pts; G.flags++; P.x = L.poleX - P.w + 2; P.vx = 0; P.vy = 0
          float(L.poleX, P.y - 20, `+${pts}`); snd.pole(); push()
          L.flagY = -284
        }
        if (tl <= 0) { tl = 0; phase = 'timeout'; seq = 0; talk('¡Se acabó el tiempo! 😱', 'p', 2) }
      } else if (phase === 'pole') {
        seq += dt
        P.y = Math.min(-P.h, P.y + 280 * dt); L.flagY = Math.min(-36, L.flagY + 300 * dt)
        if (seq > 1.1) { phase = 'walk'; seq = 0; P.x += 10 }
      } else if (phase === 'walk') {
        seq += dt; P.face = 1; P.vx = 140
        if (P.x < L.castleX + 70) { moveBody(P, dt, true) } else if (!P.inside) {
          P.inside = true; const bonus = Math.round(Math.max(0, tl)) * 10; G.timeBonus += bonus; G.score += bonus; push()
          float(L.castleX + 150, -150, `⏱️ +${bonus}`)
          if (G.lvl === 2) { G.caught = true; G.score += 2000; float(L.castleX + 80, -235, '¡PLAZA CONSEGUIDA! +2000', '#7dffb0'); sfx.end(); push() }
          else sfx.level()
        }
        if (seq > (G.lvl === 2 ? 3.4 : 2.4)) nextLevel()
      } else if (phase === 'timeout') {
        seq += dt
        if (seq > 1.8) nextLevel()
      }

      // la plaza vuela por delante, burlona, y al final se mete en el castillo
      const target = phase === 'play' ? Math.min(P.x + 220, L.castleX + 80, cam + viewW - 34) : L.castleX + 80
      const ty = phase === 'play' ? -150 + Math.sin(G.t * 2.2) * 26 : G.caught ? -82 : -60
      plaza.x += Math.max(-300 * dt, Math.min(320 * dt, target - plaza.x)); plaza.y += (ty - plaza.y) * Math.min(1, dt * 3)
      if (Math.random() < dt * 14) parts.push({ x: plaza.x + (Math.random() - 0.5) * 30, y: plaza.y + 8, vx: -40 - Math.random() * 40, vy: -20, t: G.t, c: Math.random() < 0.5 ? '#ffe066' : '#fff6c8', g: 0.15 })
      if (phase === 'play' && Math.random() < dt / 9) talk(TAUNT[Math.floor(Math.random() * TAUNT.length)], 'plaza', 1.8)

      // la cámara sigue al personaje hacia delante y también hacia atrás (se puede retroceder)
      if (P.x - cam > viewW * 0.4) cam = P.x - viewW * 0.4
      else if (P.x - cam < viewW * 0.25) cam = P.x - viewW * 0.25
      cam = Math.max(0, Math.min(cam, L.endX - viewW))
      trail.push({ x: P.x, y: P.y, air: !P.onG, run: Math.abs(P.vx) > 10 }); if (trail.length > 40) trail.shift()
      for (const q of parts) { q.vy += 900 * (q.g ?? 1) * dt; q.x += q.vx * dt; q.y += q.vy * dt }
      if (parts.length > 160) parts.splice(0, parts.length - 160)
      if (dust.length > 30) dust.splice(0, dust.length - 30)
    }
    function nextLevel() {
      if (G.lvl < 2) { startLevel(G.lvl + 1); return }
      finish()
    }
    function finish() {
      if (G.done) return
      G.done = true
      setEnd({ total: G.score, rows: [
        ['📚 Temas estudiados', G.books], ['🥸 Elfos mafiosos pisados', G.stomps], ['🏰 Niveles superados', `${G.flags}/3`],
        ['⏱️ Bonus de tiempo', G.timeBonus], ['📜 La plaza', G.caught ? '¡CONSEGUIDA! 🎉' : 'Se escapó…'],
      ] })
    }

    // ---------- dibujo ----------
    function draw() {
      const lv = G.lvl, t = G.t
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      drawBg(ctx, W, H, lv, cam * sc, t, gy, sc, stars)
      ctx.setTransform(dpr * sc, 0, 0, dpr * sc, -cam * sc * dpr, gy * dpr)
      const x0 = cam - 60, x1 = cam + viewW + 60
      if (L.castleX < x1 + 200) drawCastle(ctx, L.castleX, lv, t, P.inside)
      if (L.poleX > x0 && L.poleX < x1 + 60) drawPole(ctx, L.poleX, L.flagY ?? -284, t)
      for (const d of L.D) if (d.x > x0 - 40 && d.x < x1 + 40) drawProp(ctx, d, t)
      for (const s of L.S) if (s.x < x1 && s.x + s.w > x0) drawSolid(ctx, s, t, lv)
      for (const p of pops) { const a = (t - p.t) / 0.7; if (a > 1) continue; ctx.globalAlpha = 1 - a * 0.6; const y = p.y - 14 - a * 36; if (p.k === 'coffee') drawCoffee(ctx, p.x, y, t); else if (p.k === 'star' || p.k === 'books' || p.k === 'book') drawBook(ctx, p.x, y, t, 2); else { ctx.font = '18px system-ui'; ctx.textAlign = 'center'; ctx.fillText('🛡️', p.x, y) } ctx.globalAlpha = 1 }
      for (const it of L.I) if (!it.got && it.x > x0 && it.x < x1) it.k === 'book' ? drawBook(ctx, it.x, it.y, t, it.c) : drawCoffee(ctx, it.x, it.y, t)
      for (const c of L.C) {
        if (c.x < x0 || c.x > x1) continue
        drawChar(ctx, c.who, c.x, 0, t, { mood: c.who === 'miguel' ? 'cool' : 'ok', run: false })
        if (!c.used) {
          const txt = c.who === 'miguel' ? '¡Yo ya tengo plaza! 😎 ¡Choca!' : 'Yo también la tengo 🧘 ¡Choca!'
          bubble(c.x, -70, txt, '#fff')
        }
      }
      for (const e of L.E) {
        if (e.dead === -1 || e.x < x0 || e.x > x1) continue
        if (e.dead) { if (t - e.dead > 0.5) continue; ctx.globalAlpha = 1 - (t - e.dead) * 2 }
        drawEnemy(ctx, e, t); ctx.globalAlpha = 1
      }
      // plaza
      if (!(P.inside && G.lvl < 2)) drawPlaza(ctx, plaza.x, plaza.y, t, 1.25, G.caught)
      // compañero en el nivel 3 (va un pelín por detrás)
      if (LEVELS[lv].who === 'both' && !P.inside && trail.length > 14) {
        const q = trail[trail.length - 14]
        drawChar(ctx, 'michel', q.x + P.w / 2 - 30, q.y + P.h, t - 0.12, { run: q.run, air: q.air, hurt: inv > 1.2 })
      }
      for (const d of dust) { const a = (t - d.t) / 0.4; if (a > 1) continue; ctx.fillStyle = `rgba(255,255,255,${0.55 * (1 - a)})`; ctx.beginPath(); ctx.arc(d.x + d.d * a * 14, d.y - a * 6, 3 + a * 5, 0, 6.28); ctx.fill() }
      if (P.onG && !P.inside) { ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.ellipse(P.x + P.w / 2, P.y + P.h, 13, 3.5, 0, 0, 6.28); ctx.fill() }
      // jugador
      if (!P.inside && !(inv > 0 && Math.floor(t * 14) % 2 && phase === 'play')) {
        if (star > 0) { ctx.shadowColor = `hsl(${(t * 400) % 360},90%,60%)`; ctx.shadowBlur = 18 }
        ctx.save(); ctx.translate(P.x + P.w / 2, P.y + P.h); if (P.face < 0) ctx.scale(-1, 1)
        drawChar(ctx, lead(), 0, 0, t, { run: Math.abs(P.vx) > 10, air: !P.onG && phase === 'play', hurt: ctrlLock > 0, mood: combo > 0 || G.caught ? 'laugh' : 'ok' })
        ctx.restore(); ctx.shadowBlur = 0
        if (shield) { ctx.strokeStyle = 'rgba(127,211,255,.8)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(P.x + P.w / 2, P.y + P.h / 2 - 4, 22, 32, 0, 0, 6.28); ctx.stroke() }
        if (boost > 0 && Math.abs(P.vx) > 60) for (let i = 0; i < 3; i++) { ctx.fillStyle = `rgba(255,255,255,${0.5 - i * 0.15})`; ctx.fillRect(P.x - 10 - i * 10 * P.face, P.y + 12 + i * 9, 8, 2.5) }
      }
      if (P.inside && G.lvl === 2) { // final: los dos con la plaza en la puerta, y Pablo y Miguel celebrando
        const cx = L.castleX + 80
        drawChar(ctx, 'claudia', cx - 22, 0, t, { mood: 'laugh' }); drawChar(ctx, 'michel', cx + 22, 0, t, { mood: 'laugh' })
        drawChar(ctx, 'miguel', cx - 70, 0, t, { mood: 'cool' }); drawChar(ctx, 'pablo', cx + 70, 0, t, {})
        if (Math.random() < 0.3) burst(cx + (Math.random() - 0.5) * 160, -120 - Math.random() * 80, ['#ffe066', '#ff5a6e', '#7dffb0', '#7fd3ff'], 3)
        bubble(cx, -165, '¡POR FIN! 🎉', '#fffbe0')
      }
      for (const q of parts) { const a = (t - q.t) / 0.8; if (a > 1) continue; ctx.globalAlpha = 1 - a; ctx.fillStyle = q.c; const z = q.g ? 3 : 5; ctx.fillRect(q.x - z / 2, q.y - z / 2, z, z) }
      ctx.globalAlpha = 1
      ctx.font = 'bold 13px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
      for (const f of floats) { const a = (t - f.t) / 1; if (a > 1) continue; ctx.globalAlpha = 1 - a; ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.fillStyle = f.c; ctx.strokeText(f.txt, f.x, f.y - a * 34); ctx.fillText(f.txt, f.x, f.y - a * 34) }
      ctx.globalAlpha = 1
      if (floats.length > 40) floats.splice(0, floats.length - 40)
      if (say && t < say.until) {
        if (say.who === 'plaza') bubble(plaza.x, plaza.y - 28, say.text, '#fff6c8')
        else if (say.who === 'p' && !P.inside) bubble(P.x + P.w / 2, P.y - 14, say.text, '#fff')
        else if (say.who === 'miguel' || say.who === 'pablo') { const c = L.C.find((q) => q.who === say.who && q.used); if (c) bubble(c.x, -76, say.text, '#e8fff0') }
      }
      // barra de progreso hasta el castillo
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      if (lv === 2) drawSnow(ctx, W, H, t, sc)
      ctx.font = 'bold 11px system-ui'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.strokeText(`NIVEL ${lv + 1}/3`, 12, 76); ctx.fillStyle = '#fff'; ctx.fillText(`NIVEL ${lv + 1}/3`, 12, 76)
      const bx = 78, bw = W - 92, by = 72, prog = Math.max(0, Math.min(1, (P.x - 3 * T) / (L.poleX - 3 * T)))
      ctx.fillStyle = 'rgba(0,0,0,.35)'; rr(ctx, bx, by, bw, 8, 4); ctx.fill()
      ctx.fillStyle = ['#ffb36b', '#e07a6a', '#7fd3ff'][lv]; rr(ctx, bx, by, Math.max(8, bw * prog), 8, 4); ctx.fill()
      ctx.font = '15px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('🏰', bx + bw - 2, by + 3)
      ctx.beginPath(); ctx.fillStyle = '#fff'; ctx.arc(bx + bw * prog, by + 4, 6, 0, 6.28); ctx.fill()
      ctx.fillStyle = '#333'; ctx.font = 'bold 8px system-ui'; ctx.fillText(lead() === 'claudia' ? 'C' : 'M', bx + bw * prog, by + 4.5)
    }
    function bubble(x, y, text, bg) {
      ctx.font = 'bold 11px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
      const w = ctx.measureText(text).width + 14
      const bx = Math.max(cam + 4 + w / 2, Math.min(cam + viewW - 4 - w / 2, x))
      ctx.fillStyle = bg; rr(ctx, bx - w / 2, y - 22, w, 20, 8); ctx.fill()
      ctx.beginPath(); ctx.moveTo(x - 4, y - 3); ctx.lineTo(x + 4, y - 3); ctx.lineTo(x, y + 4); ctx.fill()
      ctx.fillStyle = '#222'; ctx.fillText(text, bx, y - 11.5)
    }

    // ---------- bucle ----------
    let raf, last = performance.now(), acc = 0, lastSec = -1
    const loop = (now) => {
      acc += Math.min(0.1, (now - last) / 1000); last = now
      while (acc >= 1 / 120) { if (!G.done) step(1 / 120); acc -= 1 / 120 }
      if (G.done) return
      if (Math.ceil(tl) !== lastSec) { lastSec = Math.ceil(tl); setLeft(tl) }
      draw()
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)

    // ---------- controles ----------
    const KEYS = { ArrowLeft: 'l', a: 'l', A: 'l', ArrowRight: 'r', d: 'r', D: 'r' }
    const kd = (e) => {
      if (KEYS[e.key]) { keys.current[KEYS[e.key]] = 1; e.preventDefault() }
      else if ([' ', 'ArrowUp', 'w', 'W', 'z', 'Z'].includes(e.key)) { if (!e.repeat) press(); e.preventDefault() }
    }
    const ku = (e) => {
      if (KEYS[e.key]) keys.current[KEYS[e.key]] = 0
      else if ([' ', 'ArrowUp', 'w', 'W', 'z', 'Z'].includes(e.key)) keys.current.j = 0
    }
    const cvDown = (e) => { e.preventDefault(); press() }
    const cvUp = () => { keys.current.j = 0 }
    window.addEventListener('keydown', kd); window.addEventListener('keyup', ku)
    cv.addEventListener('pointerdown', cvDown); window.addEventListener('pointerup', cvUp)
    window.addEventListener('resize', fit)
    jumpRef.current = press
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku)
      cv.removeEventListener('pointerdown', cvDown); window.removeEventListener('pointerup', cvUp)
      window.removeEventListener('resize', fit)
    }
  }, [started])

  const jumpRef = useRef(() => {})
  const btn = (k) => ({
    onPointerDown: (e) => { e.preventDefault(); e.currentTarget.setPointerCapture?.(e.pointerId); if (k === 'j') jumpRef.current(); else keys.current[k] = 1 },
    onPointerUp: () => { keys.current[k] = 0 },
    onPointerCancel: () => { keys.current[k] = 0 },
    onContextMenu: (e) => e.preventDefault(),
  })

  if (!started) return (
    <Ready title={theme.gameName || 'Persigue la plaza'} icon={<img src={plazaIcon()} alt="" width="104" height="104" draggable={false} />} variant="night" music="nicolas" cover={PORTADA} onGo={() => setStarted(true)}>
      <p>{nameA} y {nameB} están opositando y <b>la plaza se les escapa</b>. Corre, salta y llega al castillo de cada nivel.</p>
      <p>◀ ▶ para moverte y <b>⤒ para saltar</b> (mantén = más alto). Pisa a los <b>opositores rivales</b>, que van de elfos mafiosos 🥸, y golpea los bloques ❓.</p>
      <p>📚 Temas +10 · ☕ turbo · 🛡️ escudo. Pablo y Miguel, que ya tienen plaza, te echan un cable.</p>
      <p><b>3 niveles · unos 3 min.</b> Cuanto más alto cojas la bandera y más tiempo te sobre, más puntos. ¡En el último se atrapa la plaza!</p>
    </Ready>
  )
  return (
    <div className="pz-wrap">
      <div className="pz-hud"><HUD left={left} total={LEVELS[hud.lvl].time} score={hud.score} extra={<span className="pill">📚 {hud.books}</span>} /></div>
      <canvas ref={canvasRef} className="pz-canvas" />
      {!end && <div className="pz-pad">
        <div className="pz-dir"><button {...btn('l')} aria-label="izquierda">◀</button><button {...btn('r')} aria-label="derecha">▶</button></div>
        <button className="pz-jump" {...btn('j')} aria-label="saltar">⤒</button>
      </div>}
      {banner && !end && <div className="phase-banner" key={banner.i}><small>NIVEL {banner.i + 1}/3</small>{banner.name}<span>{banner.desc}</span></div>}
      {end && <Summary rows={end.rows} total={end.total} title={end.rows[4][1].startsWith('¡') ? '¡Plaza conseguida!' : '¡Fin!'} onDone={() => onFinish(end.total)} />}
    </div>
  )
}
