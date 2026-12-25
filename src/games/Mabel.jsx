import { useEffect, useRef, useState } from 'react'
import { makeRng } from './rng'
import { Ready, HUD, Summary } from './common'
import { sfx, synth } from './sfx'
import { musica } from './musica'
import { loadSession } from '../api'
import { makeFlames } from './bomberoArt'
import { headSrc, maneSrc } from './paulaArt'
import { rr, GROUP, NAMES, WIN, FOOD, whoIs, preload, paintCampo, makeCast, makeMabel, drawFood, drawTwig, drawDog } from './mabelArt'
import './mabel.css'

// Que no se despierte Mabel. Basado en hechos reales: una noche en el campo, a las 5 de la mañana, Mabel salió a mandar callar.
// Luz roja, luz verde: arrastra para moverte (poco = de puntillas, mucho = corriendo) y suelta para quedarte de estatua.
//  La luz solo pilla a quien se mueve. En la fase 1 alumbra todo el campo; con la linterna, solo donde apunta.
//  Correr, las ramas y el perro llenan el «sueño ligero»: si se llena, Mabel se asoma antes.
//  F1 picoteo de la casa a la hoguera (hasta 3 en las manos, juntos valen más) · F2 mandar callar a los ruidosos
//  F3 llevar a todos a la cama en fila india. Al final dan las cinco… y suena la alarma de Pablo.
const PH = [0, 55, 115], TIME = 180
const PARTES = [...PH, 179] // segundo en el que empieza cada parte del ensayo (nombres en games/index.js)
const PHASES = [
  { tag: 'LAS 3 DE LA MAÑANA', name: 'Falta picoteo', desc: 'Llévalo de la casa a la hoguera sin despertarla', goal: '🍕 Lleva el picoteo a la hoguera' },
  { tag: 'LAS 4 DE LA MAÑANA', name: '¡Que la despertáis!', desc: 'Corre a callar a los ruidosos. ¡Cuidado con la linterna!', goal: '🤫 Calla a los que arman jaleo' },
  { tag: 'LAS 5 MENOS CUARTO', name: 'Todos a la cama', desc: 'Llévalos en fila, de 4 en 4 como mucho', goal: '🛏️ Lleva a todos a la puerta' },
]
const M_CFG = [ // segundos: dormida, aviso, mirando; probabilidad de falsa alarma y de linterna
  { sleep: [2.7, 4.9], warn: [0.85, 1.15], look: [1.4, 2.2], fake: 0.18, beam: 0 },
  { sleep: [2.5, 4.5], warn: [0.65, 0.95], look: [2.5, 3], fake: 0.22, beam: 1 },
  { sleep: [2.2, 4], warn: [0.5, 0.8], look: [1.4, 2.2], fake: 0.3, beam: 0.5 },
]
const VW = 360, VH = 430, WALK = 80, RUN = 158, HOME = { u: 180, v: 6 }, FIRE = { u: 180, v: 430 }, BUNDLE = [0, 80, 200, 360], GRACE = 170, FILA = 4
const SPOTS = [[52, 95], [306, 80], [112, 185], [262, 200], [46, 285], [318, 300], [205, 105], [165, 300]]
const LINES = { // lo que lía cada uno
  antonio: '¡¡JAJAJAJA!!', pablo: '¡RIIING! ¡La alarma!', michel: '¡Prueba 1 de la gimkana!', mario: '¡Compañía, FIRMES!', alvarito: '¡¿Quién quiere pan pizza?!', miguel: '¡Campeones, campeones!',
  esther: '¡Señores pasajeros!', claudia: '¡BONSOIR, MES AMIS!', cristina: '¡Uf, qué peste! ¡¿Quién ha sido?!', andrea: '¡TEMAZO! ¡Súbelo!', carmen: '¡Que me arranco por fandangos!', camille: '¡Allez, allez, allez!', paula: '¡SILENCE, PLEASE!',
}
const OUT = ['¡No tengo sueño!', '¡La última y nos vamos!', '¡Se me ha olvidado el móvil!', '¡Que tengo hambre!']
const SAY = {
  catch: ['¡Shhhhh! ¡Te estoy viendo!', '¿Tú has visto la hora que es?', '¡Que mañana abro la farmacia!', '¡Que hay gente durmiendo!', '¡A ver si os doy valeriana a todos!', 'Como salga yo ahí…', '¡Ni en Cáceres armáis tanto jaleo!'],
  stir: ['¿Mmm…?', '¿Qué suena…?', '¿Eh…?', '¿Quién anda ahí…?'],
  nothing: ['Será el viento…', 'Habrá sido el perro…', 'Qué paz, qué gusto…', 'Mira qué arbolitos más monos…'],
  dream: ['Mickey… no te vayas…', 'Son 4,50 €…', '¿Tiene receta…?', 'Zzz… Disneyland… zzz'],
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), any = (l) => l[Math.floor(Math.random() * l.length)]
const phaseAt = (s) => (s < PH[1] ? 0 : s < PH[2] ? 1 : 2)

const PORTADA = {
  bg: (g, w, h) => paintCampo(g, { W: w, H: h, hb: h * 0.5, S: Math.min(1.1, w / 350), K: 1, fire: [w / 2, h * 0.86] }, false),
  tint: ['#ffe27a', '#6a3a9a'], time: '3 min', props: ['💤', '🤫', '🔦'],
}

export default function Mabel({ seed, theme = {}, onFinish, onParte }) {
  const canvasRef = useRef(null), skip = useRef(null)
  const [started, setStarted] = useState(!!theme.directo) // directo y desde: solo en el ensayo, para entrar sin portada en la parte elegida
  const [hud, setHud] = useState({ left: TIME, score: 0, mult: 1, noise: 0, ph: 0, calm: false })
  const [banner, setBanner] = useState(null)
  const [fin, setFin] = useState(false)
  const [end, setEnd] = useState(null)
  const me = whoIs(theme.me || loadSession()?.name) // cada uno juega con su propio muñeco; Mabel (y quien no esté) lleva a Piñita
  const yo = me || 'pina'
  useEffect(() => { preload() }, [])

  useEffect(() => {
    if (!started) return
    const cv = canvasRef.current, ctx = cv.getContext('2d', { alpha: false }), dpr = Math.min(2, window.devicePixelRatio || 1)
    const W = cv.clientWidth, H = cv.clientHeight
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); ctx.scale(dpr, dpr)
    const K = clamp(Math.min(H / 640, W / 370), 0.78, 1.2), hb = clamp(H * 0.36, 206, 290), S = clamp((hb - 76) / 172, 0.7, 1.15)
    const fy0 = hb + 26, fy1 = H - 66 * K, X = (u) => W * (0.07 + (0.86 * u) / VW), Y = (v) => fy0 + ((fy1 - fy0) * v) / VH, sz = (v) => K * (0.8 + (0.24 * v) / VH)
    const win = [W / 2, hb - WIN.y * S], lamp = [W / 2 + 20 * S, win[1] + (WIN.h / 2) * S]
    const map = { W, H, hb, S, K, fire: [X(FIRE.u), Y(FIRE.v)] }
    const sheet = (lit) => { const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; const g = c.getContext('2d', { alpha: false }); g.scale(dpr, dpr); paintCampo(g, map, lit); return c }
    const dark = sheet(false), lit = sheet(true), cast = makeCast(dpr, 1.25 * K), mabelWin = makeMabel(dpr, S), flame = makeFlames(dpr)

    // ---------- guion (igual para todos) ----------
    const rM = makeRng(seed + 1), rI = makeRng(seed + 2), rN = makeRng(seed + 3), rP = makeRng(seed + 4), rX = makeRng(seed + 5)
    const span = (r, [a, b]) => a + r.next() * (b - a)
    const others = rP.shuffle(GROUP.filter((k) => k !== yo)); const friends = yo === 'pina' ? others : [...others, 'pina'] // siempre 13
    const noisy = rN.shuffle(others)
    const spread = (r, n, v0, v1, gap) => { const out = []; let tries = 0; while (out.length < n && tries++ < 600) { const p = { u: 22 + r.next() * (VW - 44), v: v0 + r.next() * (v1 - v0) }; if (out.every((q) => Math.hypot(q.u - p.u, q.v - p.v) > gap)) out.push(p) } return out }

    const S0 = {
      now: 0, ph: -1, score: 0, streak: 0, best: 0, noise: 0, calm: 0, caught: 0, close: 0, foods: 0, hushed: 0, bed: 0,
      items: [], carry: [], twigs: [], pals: [], tail: [], trail: [], dog: null, herb: null, herbAt: 0, nextItem: 0, nextNoisy: 0, ni: 0, inBed: [], nextOut: 0, floats: [], parts: [], waves: [], fly: [], say: null, shake: 0, fin: null,
    }
    const G = S0
    const P = { u: 180, v: 380, moving: false, run: false, lastMove: -9999, stun: 0, step: 0 }
    const M = { st: 'sleep', at: 0, until: 5000, up: 0, light: 0, kind: 'full', mood: 'sleep', seen: false, first: true, ang: 0, from: 1 }
    const joy = { id: null, x0: 0, y0: 0, dx: 0, dy: 0 }, keys = new Set()
    if (new URLSearchParams(location.search).has('bot')) window.__mb = { G, P, M, joy, X, Y, W, H, TIME, HOME, FIRE } // solo para pruebas automáticas

    const mult = () => (G.streak >= 18 ? 2 : G.streak >= 8 ? 1.5 : 1)
    const float = (x, y, t, c = '#ffe066', s = 17) => G.floats.push({ x, y, t, c, s, at: G.now })
    const burst = (x, y, cols, n = 10, pw = 1) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = (40 + Math.random() * 110) * pw; G.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 50 * pw, g: 240, r: 2 + Math.random() * 2.4, c: cols[i % cols.length], at: G.now, life: 550 + Math.random() * 400 }) } }
    const hit = (pts, x, y, txt = '') => { const b = mult(); G.streak++; G.best = Math.max(G.best, G.streak); const p = Math.round(pts * b); G.score += p; float(x, y, `+${p}${txt ? ' ' + txt : ''}`); if (mult() > b) { float(W / 2, hb + 60, `¡Racha ×${String(mult()).replace('.', ',')}!`, '#7dffb0', 24); sfx.level() } }
    const say = (t, ms = 1700, big = false) => { G.say = { t: Array.isArray(t) ? any(t) : t, at: G.now, until: G.now + ms, big } }
    const addNoise = (n, x, y, txt) => { if (G.now < G.calm) return; G.noise = Math.min(100, G.noise + n); if (txt) float(x, y, txt, '#ffb36b', 16); G.waves.push({ x, y, at: G.now, r: 26 + n }) }
    const timers = [], later = (f, ms) => timers.push(setTimeout(f, ms))

    // ---------- fases ----------
    function enter(ph) {
      G.ph = ph; const b = { i: ph, ...PHASES[ph] }; setBanner(b); later(() => setBanner((c) => (c === b ? null : c)), 2300); if (ph) sfx.level()
      G.items = []; G.carry = []; G.tail = []; G.trail = []; G.pals = []; G.fly = []; G.noise = 0; G.herb = null; G.herbAt = G.now + 1000 * (15 + rX.next() * 12)
      G.twigs = spread(rX, 7, 70, 370, 70).filter((t) => Math.hypot(t.u - P.u, t.v - P.v) > 40).map((t) => ({ ...t, ok: true }))
      G.dog = ph ? { u: rX.next() < 0.5 ? 105 : 255, v: 235 + rX.next() * 40, wake: 0 } : null
      sleep(ph === 0 ? 5 : 3.6)
      if (ph === 0) { G.nextItem = 0; for (let i = 0; i < 6; i++) newItem() }
      if (ph === 1) { G.pals = SPOTS.map(([u, v], i) => ({ k: noisy[i], u, v, on: 0 })); G.nextNoisy = G.now + 1700; G.ni = 0 }
      if (ph === 2) G.pals = spread(rP, 13, 120, 410, 48).map((p, i) => ({ k: friends[i], ...p, u0: p.u, v0: p.v, at: -9999 }))
      if (ph === 2) G.nextOut = G.now + 13000
      if (ph === 2) while (G.pals.length < 13) { const i = G.pals.length; const u = 40 + i * 21, v = 120 + (i % 3) * 90; G.pals.push({ k: friends[i], u, v, u0: u, v0: v, at: -9999 }) }
    }
    function newItem() { for (let n = 0; n < 60; n++) { const p = { u: 24 + rI.next() * (VW - 48), v: 14 + rI.next() * 165 }; if (G.items.every((q) => Math.hypot(q.u - p.u, q.v - p.v) > 52)) { G.items.push({ ...p, k: rI.pick(FOOD), born: G.now }); return } } }

    // ---------- Mabel ----------
    function sleep(d) { M.st = 'sleep'; M.at = G.now; M.until = G.now + d * 1000; M.seen = false; musica.volume(0.8) }
    function stir(quick) {
      const c = M_CFG[G.ph]; M.st = 'stir'; M.at = G.now; const fake = rM.next() < c.fake, w = span(rM, c.warn)
      M.fake = !quick && !M.first && fake; M.until = G.now + (quick ? 600 : M.first ? 1500 : w * 1000)
      if (M.first || Math.random() < 0.6) say(M.first ? '¿Mmm…? ¿Qué suena?' : SAY.stir, 900)
      if (M.first) float(W / 2, (hb + H) / 2 - 30, '¡Suelta, que mira!', '#ffcf3f', 26)
      M.first = false; musica.volume(0.25); synth.tone(330, 0.16, 'triangle', 0.09, 440); synth.tone(330, 0.2, 'triangle', 0.09, 520, 0.2)
    }
    function look() {
      const c = M_CFG[G.ph]; M.st = 'look'; M.at = G.now; M.kind = rM.next() < c.beam ? 'beam' : 'full'; M.from = rM.next() < 0.5 ? -1 : 1
      const d = M.kind === 'beam' ? 2.4 + rM.next() * 0.6 : span(rM, c.look); M.until = G.now + d * 1000; M.seen = false; G.noise = Math.min(G.noise, 40)
      musica.volume(0.0001); synth.tone(880, 0.12, 'square', 0.05); synth.tone(1175, 0.3, 'square', 0.05, null, 0.1)
    }
    const beamAng = () => { const a = clamp((G.now - M.at) / (M.until - M.at), 0, 1), q = a * a * (3 - 2 * a); return Math.PI / 2 + M.from * (0.95 - 1.9 * q) }
    const inLight = (x, y) => { if (M.st !== 'look') return false; if (M.kind === 'full') return true; let d = Math.atan2(y - lamp[1], x - lamp[0]) - beamAng(); return Math.abs(d) < 0.2 }
    function caught() {
      const x = X(P.u), y = Y(P.v); G.caught++; G.streak = 0; G.score = Math.max(0, G.score - 100); P.stun = G.now + 1500; M.until = Math.max(M.until, G.now + 1500); M.hit = G.now
      float(x, y - 70 * K, '¡PILLADO! −100', '#ff5a6e', 22); say(SAY.catch, 2000, true); sfx.bad(); synth.noise(0.55, 0.16, 7000, 3500); G.shake = 12
      for (const k of G.carry) burst(x, y - 60 * K, ['#ffd05a', '#e0283f', '#fff'], 5); G.carry = []
      if (G.tail.length) { // se dispersa la mitad de la fila
        const lost = G.tail.splice(Math.floor(G.tail.length / 2)); for (const f of lost) { f.u0 = f.u; f.v0 = f.v; f.to = { u: 30 + rP.next() * 300, v: 90 + rP.next() * 300 }; f.at = G.now; G.pals.push(f) }
      }
    }

    // ---------- entrada: palanca donde pongas el dedo ----------
    const pos = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] }
    const down = (e) => { e.preventDefault(); if (G.fin) { if (G.now - G.fin > 1500) finish(); return } if (joy.id != null) return; joy.id = e.pointerId;[joy.x0, joy.y0] = pos(e); joy.dx = joy.dy = 0; try { cv.setPointerCapture(e.pointerId) } catch {} }
    const move = (e) => {
      if (e.pointerId !== joy.id) return; const [x, y] = pos(e); joy.dx = x - joy.x0; joy.dy = y - joy.y0
      const d = Math.hypot(joy.dx, joy.dy); if (d > 62) { const k = (d - 62) / d; joy.x0 += joy.dx * k; joy.y0 += joy.dy * k; joy.dx *= 1 - k; joy.dy *= 1 - k } // la palanca sigue al dedo
    }
    const up = (e) => { if (e.pointerId === joy.id) { joy.id = null; joy.dx = joy.dy = 0 } }
    const key = (e) => { const on = e.type === 'keydown'; if (/^(Arrow|Shift|[wasdWASD]$)/.test(e.key)) { e.preventDefault(); const k = e.key.toLowerCase(); on ? keys.add(k) : keys.delete(k) } }
    const blur = () => { keys.clear(); joy.id = null; joy.dx = joy.dy = 0 }
    cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', move); cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); window.addEventListener('keydown', key); window.addEventListener('keyup', key); window.addEventListener('blur', blur)

    // ---------- lógica ----------
    let snore = 1200, cricket = 0
    function update(dt) {
      const now = G.now, sec = now / 1000, ph = phaseAt(sec); if (ph !== G.ph) enter(ph)
      // mover
      let dx = joy.dx, dy = joy.dy
      if (keys.size) { dx = (keys.has('arrowright') || keys.has('d') ? 1 : 0) - (keys.has('arrowleft') || keys.has('a') ? 1 : 0); dy = (keys.has('arrowdown') || keys.has('s') ? 1 : 0) - (keys.has('arrowup') || keys.has('w') ? 1 : 0); const q = keys.has('shift') ? 25 : 60, l = Math.hypot(dx, dy) || 1; dx *= q / l; dy *= q / l }
      const d = Math.hypot(dx, dy), free = now > P.stun
      P.moving = free && d > 9; P.run = P.moving && d > 40
      const pu = P.u, pv = P.v
      if (P.moving) {
        const sp = (P.run ? RUN : WALK) * (1 - G.tail.length * 0.05) * dt; P.u = clamp(P.u + (dx / d) * sp, 8, VW - 8); P.v = clamp(P.v + (dy / d) * sp, 4, VH - 12); P.lastMove = now;
        P.step += dt * (P.run ? 10 : 5.5); const l = G.trail[0]; if (!l || Math.hypot(l.u - P.u, l.v - P.v) > 3) { G.trail.unshift({ u: P.u, v: P.v }); if (G.trail.length > 170) G.trail.pop() }
        if (P.run) G.noise = Math.min(100, now < G.calm ? 0 : G.noise + dt * (18 + G.carry.length * 1.5 + G.tail.length * 1.5)); else G.noise = Math.max(0, G.noise - dt * 5)
      } else G.noise = Math.max(0, G.noise - dt * 15)
      const x = X(P.u), y = Y(P.v), near = (o, r) => Math.hypot(o.u - P.u, o.v - P.v) < r
      // ramas y perro
      if (P.run) {
        for (const t of G.twigs) if (t.ok && near(t, 14)) { t.ok = false; addNoise(26, X(t.u), Y(t.v) - 16, '¡CRAC!'); synth.noise(0.09, 0.4, 5200, 900); synth.tone(190, 0.07, 'square', 0.09, 80) }
        if (G.dog && now > G.dog.wake && near(G.dog, 46)) { G.dog.wake = now + 3500; addNoise(34, X(G.dog.u), Y(G.dog.v) - 34, '¡GUAU!'); for (const k of [0, 0.2]) { synth.tone(420, 0.1, 'sawtooth', 0.12, 170, k); synth.noise(0.08, 0.15, 1500, 400) } }
      }
      // valeriana de la farmacia
      if (G.herbAt && now > G.herbAt) { G.herbAt = 0; G.herb = { ...spread(rX, 1, 110, 330, 0)[0], at: now } }
      if (G.herb) { if (near(G.herb, 24)) { G.herb = null; G.calm = now + 6000; G.noise = 0; sfx.star(); hit(80, x, y - 74 * K, '¡Valeriana!'); if (M.st !== 'look') sleep(6); else M.after = 6; say('Zzz… qué gustito…', 1800) } else if (now - G.herb.at > 11000) G.herb = null }

      if (ph === 0) {
        for (const it of [...G.items]) if (near(it, 21)) { if (G.carry.length < 3) { G.items.splice(G.items.indexOf(it), 1); G.carry.push(it.k); sfx.flip(); float(x, y - 76 * K, `${G.carry.length}/3`, '#fff', 15); G.nextItem = G.nextItem || now + 900 } else if (now - (G.full || 0) > 1600) { G.full = now; float(x, y - 86 * K, '¡No me cabe más!', '#fff', 14) } }
        if (G.nextItem && now > G.nextItem) { newItem(); G.nextItem = G.items.length < 6 ? now + 900 : 0 }
        if (G.carry.length && near(FIRE, 74)) { const n = G.carry.length; G.foods += n; hit(BUNDLE[n], x, y - 80 * K, n === 3 ? '¡bandeja!' : ''); G.carry.forEach((k, i) => G.fly.push({ k, x, y: y - 60 * K - i * 16, at: now + i * 90 })); G.carry = []; n === 3 ? sfx.star() : sfx.good(); burst(x, y - 40, ['#ffe066', '#ff8f1f', '#fff'], 10) }
      }
      if (ph === 1) {
        const on = G.pals.filter((p) => p.on)
        if (now > G.nextNoisy && sec < PH[2] - 4) {
          const left = G.pals.filter((p) => !p.on && now - (p.off || -9999) > 5000 && !near(p, 60)); const r1 = rN.next(), r2 = rN.next(); G.nextNoisy = now + (3500 - Math.min(1500, G.ni * 110)) + r1 * 900
          if (on.length < 4 && left.length) { const p = left[Math.floor(r2 * left.length)]; p.on = now; G.ni++; racket(p.k) }
        }
        for (const p of on) {
          if (now > G.calm) G.noise = Math.min(100, G.noise + dt * 5.5)
          if (now > (p.wave || 0)) { p.wave = now + 620; G.waves.push({ x: X(p.u), y: Y(p.v) - 44 * K, at: now, r: 42 }) }
          if (near(p, 30) && free) { const fast = clamp(1 - (now - p.on) / 9000, 0, 1); p.on = 0; p.off = now; G.hushed++; hit(60 + Math.round(fast * 60), X(p.u), Y(p.v) - 80 * K, '¡Shhh!'); sfx.good(); synth.noise(0.3, 0.1, 7000, 4000) }
        }
      }
      if (ph === 2) {
        for (const p of [...G.pals]) {
          const a = clamp((now - p.at) / (p.slip ? 1300 : 700), 0, 1); if (p.to) { p.u = p.u0 + (p.to.u - p.u0) * a; p.v = p.v0 + (p.to.v - p.v0) * a; if (a >= 1) { p.to = null; p.slip2 = p.slip; p.slip = 0 } continue }
          if (free && near(p, 26)) { if (G.tail.length >= FILA) { if (now - (G.full || 0) > 1600) { G.full = now; float(x, y - 86 * K, '¡Fila llena! A la cama', '#fff', 14) } continue } G.pals.splice(G.pals.indexOf(p), 1); G.tail.push(p); G.score += 20; float(X(p.u), Y(p.v) - 74 * K, `${NAMES[p.k]} +20`, '#fff', 14); sfx.good() }
        }
        let k = 0, run = 0, prev = P // cada uno sigue los pasos del de delante
        for (const f of G.tail) { const need = 21; while (k < G.trail.length) { const q = G.trail[k]; run += Math.hypot(q.u - prev.u, q.v - prev.v); prev = q; k++; if (run >= need) break } run = 0; const q = G.trail[Math.min(k, G.trail.length - 1)] || P; const s = Math.min(1, dt * 12); if (P.moving || Math.hypot(q.u - f.u, q.v - f.v) > 40) { f.u += (q.u - f.u) * s; f.v += (q.v - f.v) * s } }
        if (G.tail.length && near(HOME, 38) && free) {
          const n = G.tail.length; hit(50 * n + 10 * n * (n - 1), W / 2, hb + 34, n >= FILA ? '¡fila completa!' : n > 1 ? `¡${n} de golpe!` : ''); G.bed += n; G.inBed.push(...G.tail.map((f) => f.k)); n > 2 ? sfx.star() : sfx.good()
          G.tail.forEach((f, i) => G.fly.push({ who: f.k, x: X(f.u), y: Y(f.v), at: now + i * 90 })); G.tail = []; burst(W / 2, hb - 20, ['#ffe066', '#7dffb0', '#fff'], 14)
          if (G.bed >= 13 && !G.finAt) { const s = Math.max(0, TIME - sec); hit(400 + Math.round(s * 15), W / 2, hb + 80, '¡TODOS EN LA CAMA!'); G.finAt = now + 1500 }
        }
      }

      // siempre hay alguien que no tiene sueño y se vuelve a escapar
      if (ph === 2 && !G.finAt && now > G.nextOut && sec < TIME - 9) {
        G.nextOut = now + 5200 + rX.next() * 1800; const to = { u: 40 + rX.next() * 280, v: 190 + rX.next() * 200 }, i = Math.floor(rX.next() * G.inBed.length)
        if (G.inBed.length > 1) { const [k] = G.inBed.splice(i, 1); G.bed--; G.pals.push({ k, u: HOME.u, v: HOME.v, u0: HOME.u, v0: HOME.v, to, at: now, slip: now }); synth.tone(520, 0.16, 'square', 0.06, 880) }
      }

      // el sueño de Mabel
      if (M.st === 'sleep' && now > G.calm) { if (G.noise >= 100) { G.noise = 60; stir(true) } else if (now > M.until) stir() }
      if (M.st === 'stir' && now > M.until) { if (M.fake) { if (Math.random() < 0.7) say(SAY.nothing, 1200); sleep(span(rM, [1.6, 3])) } else look() }
      if (M.st === 'look') {
        const l = inLight(x, y)
        if (l && now - M.at > GRACE && free && !M.seen) { if (P.moving) { M.seen = true; caught() } else if (!M.ok) { M.ok = true; if (now - P.lastMove < (M.kind === 'beam' ? 420 : GRACE + 330)) { G.close++; G.score += 40; float(x, y - 84 * K, '+40 ¡Por los pelos!', '#9fe3ff', 15); sfx.tap() } } }
        if (now > M.until) { M.ok = false; if (!M.seen && Math.random() < 0.35) say(SAY.nothing, 1200); sleep(M.after || span(rM, M_CFG[ph].sleep)); M.after = 0 }
      }
      // ronquidos, grillos
      if (M.st === 'sleep' && now > snore) { snore = now + 2300; synth.tone(92, 0.75, 'sawtooth', 0.022, 62); synth.noise(0.5, 0.025, 900, 300); synth.tone(520, 0.4, 'sine', 0.014, 760, 1.05); if (Math.random() < 0.1) say(SAY.dream, 1700) }
      if (M.st === 'look' && now > cricket) { cricket = now + 620; for (const k of [0, 0.07, 0.14]) synth.tone(4300, 0.04, 'sine', 0.018, null, k) }
      if (sec >= TIME || (G.finAt && now > G.finAt)) startFin()
    }
    function racket(k) { if (k === 'pablo') for (const q of [0, 0.16, 0.32, 0.6, 0.76, 0.92]) synth.tone(1560, 0.1, 'square', 0.05, null, q); else if (k === 'antonio') for (let i = 0; i < 5; i++) synth.tone(300 - i * 18, 0.09, 'sawtooth', 0.06, 210, i * 0.12); else if (k === 'cristina') synth.tone(110, 0.5, 'sawtooth', 0.08, 58); else for (let i = 0; i < 3; i++) synth.tone(392 + i * 98, 0.13, 'square', 0.045, null, i * 0.12) }

    // ---------- final: las cinco en punto ----------
    const FT = { shout: 4.3, hush: 7, ask: 8.3, yes: 10.4, party: 12, end: 16.5 }
    let beat = {}
    const once = (k, t, f) => { if (!beat[k] && (G.now - G.fin) / 1000 >= t) { beat[k] = 1; f() } }
    function startFin() {
      if (G.fin) return; G.fin = G.now; blur(); G.carry = []; G.items = []; G.waves = []; G.say = null; M.st = 'sleep'; musica.stop(0.3); setBanner(null); setFin(true)
      const all = ['pablo', ...friends.filter((k) => k !== 'pablo'), yo].filter((k, i, l) => l.indexOf(k) === i), n = all.length // semicírculo alrededor de la hoguera
      G.crew = all.map((k, i) => { const row = i % 2, a = Math.PI * (0.02 + (0.96 * i) / (n - 1)); return { k, u: 180 - Math.cos(a) * (row ? 158 : 112), v: 425 - Math.sin(a) * (row ? 150 : 88) } }).sort((a, b) => a.v - b.v)
      G.crew.find((c) => c.k === 'pablo').lead = true
    }
    function updFin() {
      const f = (G.now - G.fin) / 1000
      for (let i = 0; i < 3; i++) once('ring' + i, 1 + i * 0.75, () => { for (const q of [0, 0.12, 0.24, 0.36]) synth.tone(q % 0.24 ? 1320 : 1568, 0.1, 'square', 0.07, null, q); G.shake = 5 })
      for (let i = 0; i < 5; i++) once('gong' + i, i * 0.17, () => synth.tone(262, 0.7, 'triangle', 0.1))
      once('wake', 2.7, () => { M.st = 'fin'; synth.tone(180, 0.35, 'sawtooth', 0.08, 420) })
      once('door', 3.1, () => { synth.noise(0.3, 0.3, 900, 200); synth.tone(120, 0.2, 'square', 0.08, 60) })
      once('shout', FT.shout, () => { G.shake = 24; sfx.boom(); synth.tone(330, 0.9, 'sawtooth', 0.12, 240); synth.tone(495, 0.9, 'sawtooth', 0.08, 360) })
      for (let i = 0; i < 3; i++) once('cri' + i, FT.hush + 0.1 + i * 0.5, () => { for (const k of [0, 0.07, 0.14]) synth.tone(4300, 0.05, 'sine', 0.03, null, k) })
      once('ask', FT.ask, () => sfx.flip()); once('yes', FT.yes, () => sfx.star())
      once('party', FT.party, () => { musica.play('jingle', 1); sfx.start(); G.shake = 6 })
      for (let i = 0; i < 9; i++) once('conf' + i, FT.party + i * 0.42, () => burst(W * (0.12 + Math.random() * 0.76), hb + Math.random() * (H - hb) * 0.4, ['#ffe066', '#ff5a6e', '#7dffb0', '#7fd3ff', '#fff'], 24, 1.7))
      if (f > FT.end) finish()
    }
    function finish() {
      if (G.done) return; G.done = true; const total = Math.round(G.score)
      setEnd({ total, title: G.caught ? '¡Te queremos, Mabel!' : '¡Ni se enteró!', rows: [['🍕 Picoteo en la hoguera', G.foods], ['🤫 Ruidosos callados', G.hushed], ['🛏️ En la cama', `${G.bed}/13`], ['😮‍💨 Por los pelos', G.close], ['🔦 Veces pillado', G.caught], ['⚡ Mejor racha', G.best]] })
    }
    skip.current = finish

    // ---------- dibujo ----------
    const txt = (t, x, y, s, c = '#fff', o = 'rgba(20,10,40,.9)', lw = 5, font = 'Lilita, system-ui') => { ctx.font = `900 ${s}px ${font}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.lineWidth = lw; ctx.strokeStyle = o; ctx.strokeText(t, x, y); ctx.fillStyle = c; ctx.fillText(t, x, y) }
    function bocadillo(x, y, t, { up = false, s = 13, bg = '#fff', c = '#2a2140', a = 1 } = {}) { // y = punta
      ctx.save(); ctx.globalAlpha = clamp(a, 0, 1); ctx.font = `800 ${s}px system-ui`; const w = Math.min(W - 12, ctx.measureText(t).width + 20), h = s + 14, bx = clamp(x - w / 2, 6, W - w - 6), by = up ? y + 8 : y - 8 - h, tx = clamp(x, bx + 14, bx + w - 14)
      ctx.fillStyle = 'rgba(0,0,0,.28)'; rr(ctx, bx, by + 3, w, h, h / 2.3); ctx.fill(); ctx.fillStyle = bg; rr(ctx, bx, by, w, h, h / 2.3); ctx.fill(); ctx.beginPath(); ctx.moveTo(tx - 7, up ? by + 1 : by + h - 1); ctx.lineTo(tx, y); ctx.lineTo(tx + 7, up ? by + 1 : by + h - 1); ctx.fill()
      ctx.fillStyle = c; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(t, bx + w / 2, by + h / 2 + 0.5, w - 14); ctx.restore()
    }
    const shadow = (x, y, s) => { ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(x, y, 17 * s, 5 * s, 0, 0, 6.28); ctx.fill() }
    let litA = 0
    function draw(dt) {
      const now = G.now, t = now / 1000, f = G.fin ? (now - G.fin) / 1000 : -1, looking = M.st === 'look', full = looking && M.kind === 'full'
      const partying = f >= FT.party, out = f >= 3.1
      litA = clamp(litA + (full || (out && !partying) ? dt * 9 : -dt * 7), 0, 1)
      ctx.save(); if (G.shake > 0.5) ctx.translate((Math.random() - 0.5) * G.shake, (Math.random() - 0.5) * G.shake)
      ctx.drawImage(litA >= 1 ? lit : dark, 0, 0, W, H); if (litA > 0 && litA < 1) { ctx.globalAlpha = litA; ctx.drawImage(lit, 0, 0, W, H); ctx.globalAlpha = 1 }
      // Mabel en la ventana
      const awake = looking || (M.st === 'fin' && f < 3.1), gone = out
      M.up += ((awake ? 1 : M.st === 'stir' ? 0.32 : 0) - M.up) * Math.min(1, dt * (awake ? 16 : 8)); const angry = now - (M.hit || -9999) < 1800
      if (!gone) mabelWin(ctx, win[0], win[1], M.up, awake ? (angry ? 'shout' : 'angry') : M.st === 'stir' ? 'stir' : 'sleep', t, { light: awake ? 1 : M.st === 'stir' ? 0.3 : 0, torch: looking && M.kind === 'beam' ? beamAng() : null, shake: angry ? Math.sin(t * 60) * 1.6 : 0 })
      else mabelWin(ctx, win[0], win[1], 0, 'sleep', 0, { light: 1, empty: true })
      if (M.st === 'sleep' && !gone) for (let i = 0; i < 3; i++) { const a = (t * 0.42 + i / 3) % 1; ctx.globalAlpha = Math.sin(a * Math.PI); txt('Z', win[0] + (30 + a * 34) * S, win[1] - (6 + a * 52) * S, (11 + a * 12) * S, G.calm > now ? '#9dffbf' : '#cfe0ff', 'rgba(20,20,60,.8)', 3) } ctx.globalAlpha = 1
      if (M.st === 'stir') { const q = 1 + Math.sin(t * 22) * 0.12; txt('!', win[0] + 60 * S, win[1] - 14 * S, 40 * S * q, '#ffcf3f') }
      // puerta abierta
      if (out || (G.ph === 2 && f < 0)) { ctx.save(); ctx.translate(W / 2, hb); ctx.scale(S, S); ctx.fillStyle = '#ffd77a'; ctx.beginPath(); ctx.moveTo(-19, 0); ctx.lineTo(-19, -32); ctx.arc(0, -32, 19, Math.PI, 0); ctx.lineTo(19, 0); ctx.fill(); ctx.fillStyle = '#5e3420'; ctx.beginPath(); ctx.moveTo(-19, 0); ctx.lineTo(-19, -34); ctx.lineTo(-30, -40); ctx.lineTo(-30, 5); ctx.fill(); ctx.restore() }
      if (G.ph === 2 && f < 0) { const q = 0.5 + 0.5 * Math.sin(t * 5); ctx.strokeStyle = `rgba(125,255,176,${G.tail.length ? 0.55 + q * 0.45 : 0.3})`; ctx.lineWidth = 3; ctx.setLineDash([9, 7]); ctx.beginPath(); ctx.ellipse(X(HOME.u), Y(HOME.v), 42 * K, 15 * K, 0, 0, 6.28); ctx.stroke(); ctx.setLineDash([]) }
      if (G.ph === 0 && G.carry.length && f < 0) { const q = 0.5 + 0.5 * Math.sin(t * 5); ctx.strokeStyle = `rgba(255,224,102,${0.4 + q * 0.6})`; ctx.lineWidth = 3; ctx.setLineDash([9, 7]); ctx.beginPath(); ctx.ellipse(X(FIRE.u), Y(FIRE.v), 74 * K, 26 * K, 0, 0, 6.28); ctx.stroke(); ctx.setLineDash([]) }
      // cosas del campo, de atrás adelante
      const L = [], frozen = looking || (f >= 3.1 && f < FT.yes)
      const who = (k, u, v, pose, mood, o = {}) => L.push([v, () => { const x = X(u), y = Y(v), s = sz(v) * (o.s || 1); shadow(x, y, s); cast(ctx, k, pose, mood, x + (o.dx || 0), y - (o.dy || 0), s, o); o.top?.(x, y, s) }])
      const dance = (i) => 'd' + (Math.floor(t * 3.4 + i * 0.5) % 2)
      if (f < 0) {
        for (const w of G.twigs) L.push([w.v - 6, () => drawTwig(ctx, X(w.u), Y(w.v), sz(w.v), !w.ok)])
        if (G.dog) L.push([G.dog.v, () => { const w = now < G.dog.wake - 1700; drawDog(ctx, X(G.dog.u), Y(G.dog.v), sz(G.dog.v), t, w); if (!w) txt('z', X(G.dog.u) - 20, Y(G.dog.v) - 24 - Math.sin(t * 2) * 3, 12, '#cfe0ff', 'rgba(20,20,60,.7)', 2.5) }])
        for (const it of G.items) L.push([it.v, () => { const a = Math.min(1, (now - it.born) / 260), x = X(it.u), y = Y(it.v), s = sz(it.v) * (a < 1 ? a * (1.4 - 0.4 * a) : 1); shadow(x, y + 2, s * 0.9); ctx.fillStyle = 'rgba(255,240,170,.26)'; ctx.beginPath(); ctx.arc(x, y - 14 * s, 21 * s, 0, 6.28); ctx.fill(); drawFood(ctx, it.k, x, y - 14 * s - Math.sin(t * 3 + it.u) * 2.5, s * 1.05) }])
        if (G.herb) L.push([G.herb.v, () => { const x = X(G.herb.u), y = Y(G.herb.v), s = sz(G.herb.v), q = 1 + Math.sin(t * 6) * 0.07; ctx.fillStyle = 'rgba(125,255,176,.3)'; ctx.beginPath(); ctx.arc(x, y - 14 * s, 27 * s * q, 0, 6.28); ctx.fill(); drawFood(ctx, 'valeriana', x, y - 14 * s, s * 1.2 * q) }])
        // el resto, de fiesta en la hoguera
        const camp = G.ph === 0 ? others.slice(0, 6) : G.ph === 1 ? noisy.slice(8, 12) : []
        camp.forEach((k, i) => { const n = camp.length, side = i < n / 2 ? -1 : 1, j = i % Math.ceil(n / 2); who(k, 180 + side * (92 + j * 34), 424 - j * 30 + (j === 2 ? 20 : 0), frozen ? 'estatua' : i % 3 === 1 ? 'sit' : dance(i), frozen ? 'oops' : 'happy') })
        G.pals.forEach((p, i) => who(p.k, p.u, p.v, frozen ? 'estatua' : p.on ? dance(i * 1.7) : p.to ? 'r' + (Math.floor(t * 9) % 2) : now - (p.off || -9999) < 900 ? 'jarras' : 'idle', frozen || (p.to && !p.slip) ? 'oops' : 'happy', { dy: p.on && !frozen ? Math.abs(Math.sin(t * 8)) * 6 : 0,
          top: (x, y, s) => { if (p.on) bocadillo(x, y - 78 * s, LINES[p.k], { s: 12, bg: '#ffe9ec', c: '#b3172e', a: (now - p.on) / 150 }); else if (p.slip || now - (p.slip2 || -9999) < 2300) bocadillo(x, y - 78 * s, OUT[p.k.length % OUT.length], { s: 12 }); else if (G.ph === 2 && !p.to && !frozen) txt(NAMES[p.k], x, y - 80 * s, 11.5, '#fff', 'rgba(20,10,40,.8)', 3.4, 'system-ui') } }))
        G.tail.forEach((q, i) => who(q.k, q.u, q.v, frozen && !P.moving ? 'estatua' : P.moving ? (P.run ? 'r' : 'w') + (Math.floor(P.step + i * 0.5) % 2) : 'idle', frozen ? 'oops' : 'happy'))
        const stun = now < P.stun, pose = stun ? 'idle' : !P.moving ? (looking ? 'estatua' : G.carry.length ? 'up' : 'idle') : G.carry.length ? 'up' : (P.run ? 'r' : 'w') + (Math.floor(P.step) % 2)
        L.push([P.v - 0.5, () => { const x = X(P.u), y = Y(P.v), s = sz(P.v); ctx.strokeStyle = stun ? '#ff5a6e' : P.run ? '#ffb04a' : '#7dffb0'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(x, y, 23 * s, 8 * s, 0, 0, 6.28); ctx.stroke() }])
        who(yo, P.u, P.v, pose, stun || (looking && !P.moving) ? 'oops' : 'happy', { dy: P.moving ? Math.abs(Math.sin(P.step * Math.PI)) * (P.run ? 5 : 2.5) : 0, dx: stun ? Math.sin(t * 50) * 2 : 0, s: 1.06, top: (x, y, s) => { G.carry.forEach((k, i) => drawFood(ctx, k, x + Math.sin(t * 5 + i) * (P.moving ? 2 : 0.6), y - (64 + i * 19 + (yo === 'pina' ? 8 : 12)) * s, s * 1.05)); if (t < 5) txt(yo === 'pina' ? 'PIÑITA' : 'TÚ', x, y - 92 * s, 14, '#ffe066') } })
      } else { // reparto de la escena final
        G.crew.forEach((c, i) => { const shy = f < 3.1 ? (c.lead ? 'up' : dance(i)) : frozen ? (c.lead && f > FT.ask ? 'up' : 'estatua') : dance(i); who(c.k, c.u, c.v, shy, frozen || (c.lead && f < 3.1) ? 'oops' : 'happy', { s: 1.05, dy: partying ? Math.abs(Math.sin(t * 7 + i)) * 9 : 0,
          top: (x, y, s) => { if (!c.lead) return; if (f < 3.1) { ctx.save(); ctx.translate(x + 20 * s + Math.sin(t * 70) * 2, y - 56 * s); ctx.rotate(Math.sin(t * 60) * 0.12); ctx.fillStyle = '#1d1a2a'; rr(ctx, -8, -14, 16, 27, 4); ctx.fill(); ctx.fillStyle = '#ff5a6e'; ctx.fillRect(-6, -11, 12, 20); ctx.restore() } else if (f > FT.ask && !partying) drawFood(ctx, 'pizza', x + 20 * s, y - 58 * s, s * 1.2) } }) })
        if (out) { const a = clamp((f - 3.2) / 0.9, 0, 1), v = -6 + a * 172, walk = a < 1; who('mabel', 180, v, walk ? 'r' + (Math.floor(t * 8) % 2) : partying ? dance(1) : 'jarras', f < FT.shout ? 'angry' : f < FT.hush ? 'shout' : f < FT.yes ? 'angry' : 'happy', { s: 1.5, dy: partying ? Math.abs(Math.sin(t * 7)) * 10 : 0 }) }
      }
      L.push([FIRE.v - 1, () => { flame(ctx, map.fire[0], map.fire[1] + 2, (54 + Math.sin(t * 6) * 3) * K, t, 1); flame(ctx, map.fire[0] - 13 * K, map.fire[1] + 3, 32 * K, t, 2); flame(ctx, map.fire[0] + 14 * K, map.fire[1] + 3, 30 * K, t, 5) }])
      L.sort((a, b) => a[0] - b[0]).forEach((q) => q[1]())
      // linterna
      if (looking && M.kind === 'beam') {
        const a = beamAng(), R = H * 1.1, [lx, ly] = lamp, g = ctx.createRadialGradient(lx, ly, 6, lx, ly, R); g.addColorStop(0, 'rgba(255,248,190,.8)'); g.addColorStop(0.4, 'rgba(255,240,160,.42)'); g.addColorStop(1, 'rgba(255,235,150,.26)')
        ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(lx + Math.cos(a - 0.2) * R, ly + Math.sin(a - 0.2) * R); ctx.lineTo(lx + Math.cos(a + 0.2) * R, ly + Math.sin(a + 0.2) * R); ctx.fill()
      }
      // ondas de ruido, cosas que vuelan, partículas
      G.waves = G.waves.filter((w) => now - w.at < 700); for (const w of G.waves) { const a = (now - w.at) / 700; ctx.strokeStyle = `rgba(255,150,110,${1 - a})`; ctx.lineWidth = 3 * (1 - a) + 0.5; ctx.beginPath(); ctx.arc(w.x, w.y, w.r * a, 0, 6.28); ctx.stroke() }
      G.fly = G.fly.filter((q) => now - q.at < 520); for (const q of G.fly) { const a = clamp((now - q.at) / 520, 0, 1); if (q.who) cast(ctx, q.who, 'r' + (Math.floor(t * 10) % 2), 'happy', q.x + (W / 2 - q.x) * a, q.y + (hb - 2 - q.y) * a, sz(0) * (1 - a * 0.35), { a: 1.6 - a * 1.5 }); else drawFood(ctx, q.k, q.x + (map.fire[0] + 40 * K - q.x) * a, q.y + (map.fire[1] - q.y) * a - Math.sin(a * 3.14) * 40, K * (1 - a * 0.4)) }
      for (const p of G.parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; ctx.globalAlpha = clamp((1 - (now - p.at) / p.life) * 1.6, 0, 1); ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.28); ctx.fill() } G.parts = G.parts.filter((p) => now - p.at < p.life); ctx.globalAlpha = 1
      if (G.say && now < G.say.until && f < 0) bocadillo(win[0], win[1] + (WIN.h / 2 + 8) * S, G.say.t, { up: true, s: G.say.big ? 15 : 13, bg: G.say.big ? '#ffe066' : '#fff', a: Math.min((now - G.say.at) / 100, (G.say.until - now) / 200) })
      G.floats = G.floats.filter((q) => now - q.at < 1150); for (const q of G.floats) { const a = (now - q.at) / 1150; ctx.globalAlpha = Math.min(1, (1 - a) * 2.4); ctx.font = `900 ${q.s}px system-ui`; const hw = ctx.measureText(q.t).width / 2 + 9; txt(q.t, clamp(q.x, hw, W - hw), Math.max(hb * 0.45, q.y - a * 30), q.s * (a < 0.1 ? 0.7 + a * 4 : 1.1), q.c, 'rgba(25,12,45,.9)', 4.6, 'system-ui') } ctx.globalAlpha = 1
      // palanca
      if (joy.id != null && f < 0) { const jd = Math.hypot(joy.dx, joy.dy), run = jd > 40; ctx.fillStyle = 'rgba(255,255,255,.1)'; ctx.beginPath(); ctx.arc(joy.x0, joy.y0, 62, 0, 6.28); ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,176,74,.7)'; ctx.stroke(); ctx.strokeStyle = 'rgba(125,255,176,.8)'; ctx.setLineDash([5, 5]); ctx.beginPath(); ctx.arc(joy.x0, joy.y0, 40, 0, 6.28); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = run ? 'rgba(255,176,74,.92)' : 'rgba(125,255,176,.92)'; ctx.beginPath(); ctx.arc(joy.x0 + joy.dx, joy.y0 + joy.dy, 21, 0, 6.28); ctx.fill() }
      ctx.restore()
      if (looking && f < 0) { ctx.strokeStyle = `rgba(255,70,60,${0.55 + 0.35 * Math.sin(t * 14)})`; ctx.lineWidth = 7; ctx.strokeRect(3, 3, W - 6, H - 6) } // borde rojo: quieto
      if (f >= 0) drawFin(f, t)
    }
    function drawFin(f, t) {
      const pb = G.crew.find((c) => c.lead), px = X(pb.u), py = Y(pb.v) - 84 * sz(pb.v), my = Y(166) - 118 * sz(166)
      if (f < 3) { const q = clamp(f / 0.25, 0, 1); txt('5:00', W / 2, hb + (H - hb) * 0.2, 78 * K * (1.5 - 0.5 * q), '#ffe066', '#3a1246', 12); if (f > 0.9) bocadillo(px, py, '¡RIIIING! ¡La alarma de Pablo! ⏰', { s: 14, bg: '#ffe9ec', c: '#b3172e' }) }
      if (f >= FT.shout && f < FT.hush) {
        const q = f - FT.shout, k = (q < 0.18 ? 0.4 + (q / 0.18) * 0.75 : 1.15 - Math.min(0.15, (q - 0.18) * 0.8)) * (1 + Math.sin(t * 40) * 0.012), cx = W / 2, cy = hb * 0.5, R = Math.min(W * 0.47, 210)
        ctx.save(); ctx.translate(cx, cy); ctx.scale(k, k); ctx.fillStyle = '#e0283f'; ctx.beginPath(); for (let i = 0; i < 28; i++) { const a = (i / 28) * 6.2832, r = i % 2 ? 1.08 : 0.9; ctx.lineTo(Math.cos(a) * R * r, Math.sin(a) * 74 * K * r * 1.05) } ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = '#fff'; ctx.stroke()
        txt('¡¡QUE SON LAS CINCO', 0, -17 * K, Math.min(30 * K, R / 6.6), '#fff', '#5a0a1a', 7); txt('DE LA MAÑANA!!', 0, 19 * K, Math.min(34 * K, R / 5.9), '#ffe066', '#5a0a1a', 7); ctx.restore()
      }
      if (f >= FT.hush && f < FT.ask) { txt('cri, cri…', W * 0.24, hb + 60, 17, '#cfe8ff'); if (f > FT.hush + 0.5) txt('cri, cri…', W * 0.78, hb + 96, 17, '#cfe8ff') }
      if (f >= FT.ask && f < FT.yes) bocadillo(px, py, '…¿Quieres un trocito de pizza?', { s: 14, a: (f - FT.ask) * 6 })
      if (f >= FT.yes && f < FT.party) bocadillo(W / 2, my, 'Bueno… pero solo uno 🍕', { s: 15, bg: '#ffe066', a: (f - FT.yes) * 6 })
      if (f >= FT.party) { const q = clamp((f - FT.party) / 0.3, 0, 1); txt('Basado en hechos reales', W / 2, hb * 0.36, 27 * K * (0.6 + 0.4 * q), '#ffe066', '#3a1246', 8); txt('¡Te queremos, Mabel!', W / 2, hb * 0.36 + 32 * K, 24 * K * (0.6 + 0.4 * q), '#fff', '#3a1246', 7) }
    }

    const ini = (PARTES[theme.desde] || 0) * 1000, t0 = performance.now() - ini; let last = ini, raf, lastHud = '', parte = -1
    if (theme.directo) musica.play('misterio', 1)
    const loop = () => {
      const now = performance.now() - t0, dt = Math.min(0.1, (now - last) / 1000); last = now; G.now = now; G.shake = Math.max(0, G.shake - dt * 34)
      if (G.fin) { if (!G.done) updFin() } else update(dt)
      { const n = G.fin ? 3 : Math.max(0, G.ph); if (n !== parte) { parte = n; onParte?.(n) } }
      draw(dt)
      const h = { left: Math.max(0, TIME - (G.fin || now) / 1000), score: Math.round(G.score), mult: mult(), noise: Math.round(G.noise / 4) * 4, ph: Math.max(0, G.ph), calm: now < G.calm, n: G.ph === 0 ? G.foods : G.ph === 1 ? G.hushed : G.bed }
      const id = [Math.ceil(h.left * 2), h.score, h.mult, h.noise, h.ph, h.calm, h.n].join(); if (id !== lastHud) { lastHud = id; setHud(h) }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => { cancelAnimationFrame(raf); timers.forEach(clearTimeout); window.removeEventListener('keydown', key); window.removeEventListener('keyup', key); window.removeEventListener('blur', blur); cv.removeEventListener('pointerdown', down); cv.removeEventListener('pointermove', move); cv.removeEventListener('pointerup', up); cv.removeEventListener('pointercancel', up) }
  }, [started])

  if (!started) return (
    <Ready title={theme.gameName || 'Que no se despierte Mabel'} icon="😴" music="misterio" cover={{ ...PORTADA, by: 'Basado en hechos reales', heroes: [{ src: mabelPortada(), h: 100 }] }} onGo={() => setStarted(true)}>
      <p>Fiesta en el campo a las tantas y <b>Mabel intentando dormir</b>. Si la oyes roncar, vía libre.</p>
      <p><b>Arrastra el dedo</b> por cualquier sitio: poco, <b>de puntillas</b>; mucho, <b>corriendo</b> (hace ruido). <b>Suelta y te quedas de estatua.</b></p>
      <p><b>Si la luz te pilla en movimiento: −100</b> y adiós racha. Si la ventana se pone <b>naranja</b>, está a punto de mirar… o no.</p>
      <p>Las <b>ramas</b> y el <b>perro</b> solo suenan si corres. La <b>valeriana</b> de su farmacia la deja frita 6 segundos.</p>
      <p><b>3 fases:</b> lleva el picoteo a la hoguera (<b>de 3 en 3</b> vale más), calla a los ruidosos y mete a todos en la cama <b>en fila de 4</b>. Alguno se escapará.</p>
    </Ready>
  )
  const P0 = PHASES[hud.ph]
  return (
    <div className="mb-wrap">
      <div className="pz-hud">
        <HUD left={fin ? null : hud.left} total={TIME} score={hud.score} extra={<span className={`pill ${hud.mult > 1 ? 'hot' : ''}`}>⚡ ×{String(hud.mult).replace('.', ',')}</span>} />
        {!fin && <div className={`mb-noise ${hud.noise > 70 ? 'hot' : ''} ${hud.calm ? 'calm' : ''}`}><span>{hud.calm ? '🌿' : '😴'}</span><i><u style={{ width: `${hud.noise}%` }} /></i><span>😠</span></div>}
      </div>
      <canvas ref={canvasRef} className="mb-canvas" />
      {!fin && <div className="mb-goal" key={hud.ph}>{P0.goal}<b>{hud.n || 0}{hud.ph === 2 ? '/13' : ''}</b></div>}
      {fin && !end && <div className="mb-skip">Toca para saltar</div>}
      {banner && !end && <div className="phase-banner" key={banner.i}><small>{banner.tag}</small>{banner.name}<span>{banner.desc}</span></div>}
      {end && <Summary title={end.title} rows={end.rows} total={end.total} onDone={() => onFinish(end.total)} />}
    </div>
  )
}

// Mabel dormida sobre la almohada, para la portada
let cover
function mabelPortada() {
  if (cover) return cover
  const inner = (src, x, y, w) => `<image href="${src.replace(/&/g, '&amp;').replace(/"/g, '&quot;')}" x="${x}" y="${y}" width="${w}" height="${w}"/>`
  const pin = (x, y, s) => `<g fill="#ffd3de"><circle cx="${x}" cy="${y}" r="${5 * s}"/><circle cx="${x - 5 * s}" cy="${y - 5 * s}" r="${3 * s}"/><circle cx="${x + 5 * s}" cy="${y - 5 * s}" r="${3 * s}"/></g>`
  return (cover = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 250" width="600" height="500">
  <rect x="22" y="36" width="256" height="190" rx="34" fill="#7a4a2c"/><rect x="36" y="50" width="228" height="150" rx="24" fill="#93603a"/><circle cx="150" cy="54" r="13" fill="#5e3420"/><circle cx="136" cy="41" r="8" fill="#5e3420"/><circle cx="164" cy="41" r="8" fill="#5e3420"/>
  <path d="M40 128 Q36 82 84 88 Q150 76 216 88 Q264 82 260 128 Q264 176 214 170 Q150 180 86 170 Q36 176 40 128Z" fill="#fff"/><path d="M58 150 Q150 168 242 150" stroke="#cfd9f2" stroke-width="5" fill="none" stroke-linecap="round"/>
  <g transform="rotate(-9 150 120)">${inner(maneSrc('mabel'), 52, 34, 196)}${inner(headSrc('mabel', 'sleep'), 52, 34, 196)}</g>
  <path d="M10 196 Q80 158 150 176 T290 180 V250 H10Z" fill="#d6335a"/><path d="M10 196 Q80 158 150 176 T290 180 V198 Q220 194 150 194 T10 214Z" fill="#fff"/>${pin(56, 226, 1.3)}${pin(112, 214, 1.1)}${pin(166, 228, 1.3)}${pin(222, 216, 1.1)}${pin(266, 232, 1.2)}
  <g font-family="system-ui,sans-serif" font-weight="900" fill="#fff" stroke="#3a1f6a" stroke-width="7" paint-order="stroke" stroke-linejoin="round"><text x="222" y="74" font-size="34">Z</text><text x="250" y="42" font-size="26">Z</text><text x="272" y="18" font-size="19">Z</text></g></svg>`))
}
