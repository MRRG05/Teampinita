import { useEffect, useRef, useState } from 'react'
import { makeRng } from './rng'
import { Ready, HUD, Summary } from './common'
import { sfx, synth } from './sfx'
import { loadJefeArt } from './jefeArt'

// EL JEFE FINAL (último día de la liga): derrotar a Miguel, "el putísimo amo".
// Arrastra la piñita por la parte de abajo; dispara bolas de nieve sola. Miguel cambia de traje en 3 fases
// (profe de informática → opositor con plaza → ingeniero biomédico) y al final entra en MODO PUTÍSIMO AMO.
// Puntos: 10 por impacto × racha sin recibir golpes (hasta x3), −100 por golpe recibido, regalos,
// +750 por fase sin un rasguño y, si lo derrotas, +5000 y 40 por segundo sobrante.
const TIME = 170
const HP = 560
const PHASES = [
  { name: 'El profe de informática', desc: 'Bits, exámenes sorpresa y pantallazos azules', hp: 1, t: 0 },
  { name: 'El opositor con plaza', desc: 'Temario, BOE y el reloj del examen', hp: 2 / 3, t: 58 },
  { name: 'El ingeniero biomédico', desc: 'Electros, jeringas y desfibrilador', hp: 1 / 3, t: 116 },
]
const SAY = {
  intro: '¡Bienvenidos a mi clase! Hoy hay examen sorpresa 😈',
  phase: [null, '¿Sabéis quién ha aprobado las opos este año? EXACTO.', 'Ingeniero biomédico. Os voy a tomar el pulso 🩺'],
  rage: '¡¡SOY EL PUTÍSIMO AMO!!',
  bits: 'Os lo explico en binario: 01001110 01001111',
  exam: '¡Examen sorpresa! Y sin chuleta.',
  bsod: '¿Habéis probado a apagar y encender?',
  books: '¡Toma temario! Son solo 75 temas.',
  boe: 'Lo dice el BOE. Punto.',
  clocks: '¡Quedan cinco minutos de examen!',
  ecg: 'Pi... pi... piiiiii 📈',
  syringe: 'Tranquilos, esto no duele... mucho.',
  defib: '¡Carga a 200! ¡FUERA!',
  pills: 'Una cada 8 horas. O todas ya.',
  taunt: [['¡Suspenso!', '¡Un cero como una casa!', '¡Copia eso cien veces!', '¡A septiembre!'], ['¡No tienes plaza!', '¡A la bolsa de interinos!', '¡No llegas a la nota de corte!', 'Eso no puntúa en el baremo'], ['Paciente en parada 💀', '¡Pulso débil!', 'Diagnóstico: manco', '¡Al quirófano!']],
  ouch: ['¡Eso no entra en el examen!', '¡Pido revisión de nota!', '¡Que llamo a jefatura!', 'Error 404: dignidad no encontrada', '¡Mis gafas no!', '¡Ay, que soy funcionario!'],
  win: 'Vale, vale... sois los putísimos amos. ¡Feliz Navidad! 🎄',
  lose: 'Jajaja, el amo sigue invicto. ¡Feliz 2027!',
}

// Música: el ostinato de "Carol of the Bells" (Leontovych, dominio público), más rápido en cada fase
function makeMusic() {
  let tm = null, bar = 0, level = 0, on = true
  const bass = [98, 87.31, 77.78, 73.42]
  const top = [783.99, 698.46, 622.25, 587.33]
  const play = () => {
    if (!on) return
    const q = [0.31, 0.27, 0.235, 0.2][level]
    ;[[466.16, 0], [440, q], [466.16, 1.5 * q], [392, 2 * q]].forEach(([f, d]) => {
      synth.tone(f, q * 0.85, 'triangle', 0.05, null, d)
      if (level >= 1) synth.tone(f * 2, q * 0.5, 'sine', 0.018, null, d)
    })
    synth.tone(bass[(bar >> 1) % 4], q * 2.8, 'sawtooth', 0.028)
    if (level >= 2) { synth.noise(0.12, 0.22, 500, 60); synth.noise(0.08, 0.1, 3000, 800) }
    if (level >= 3 && bar % 2 === 0) synth.tone(top[(bar >> 1) % 4], q * 2.5, 'square', 0.025)
    bar++
    tm = setTimeout(play, q * 3 * 1000)
  }
  tm = setTimeout(play, 200)
  return { set: (l) => { level = l }, stop: () => { on = false; clearTimeout(tm) } }
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath() }
function wrap(ctx, text, maxW) {
  const words = text.split(' '), lines = []
  let cur = ''
  for (const w of words) { const t = cur ? cur + ' ' + w : w; if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w } else cur = t }
  if (cur) lines.push(cur)
  return lines
}

export default function Jefe({ seed, theme, onFinish }) {
  const canvasRef = useRef(null)
  const [started, setStarted] = useState(false)
  const [hud, setHud] = useState({ score: 0, mult: 1 })
  const [banner, setBanner] = useState(null)
  const [end, setEnd] = useState(null)
  const [left, setLeft] = useState(TIME)
  const boss = theme.boss || 'Miguel'

  useEffect(() => {
    if (!started) return
    const cv = canvasRef.current
    const ctx = cv.getContext('2d')
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    const W = cv.clientWidth, H = cv.clientHeight
    cv.width = W * dpr; cv.height = H * dpr; ctx.scale(dpr, dpr)
    const art = loadJefeArt()
    const rng = makeRng(seed)
    const fx = makeRng(seed + 99)
    const music = makeMusic()
    setBanner({ i: 0, name: PHASES[0].name, desc: PHASES[0].desc }); const b0 = setTimeout(() => setBanner(null), 2300)
    const sp = clamp(H / 640, 0.8, 1.25) // escala de velocidades
    const bw = Math.min(150, W * 0.38), bh = bw * 1.15
    const barY = 68
    const baseY = barY + 22 + bh / 2
    const minPY = Math.max(baseY + bh / 2 + 50, H * 0.5), maxPY = H - 34
    const PR = 9 // radio del "corazón" de la piñita

    const S = { t: 0, hp: HP, phase: 0, rage: false, score: 0, hits: 0, phaseHits: 0, lastHit: 0, mult: 1, dmg: 0, shield: false, coffee: 0, inv: 0, bossInv: 3, done: false, won: false, shake: 0, flash: 0, sayText: '', sayUntil: 0, hurtFace: 0, lastOuch: 0, nextDrop: 45, dropN: 0, nextAttack: 3.4, lastPat: '', patSeen: {}, lastTick: 0, endAt: 0, bonus: 0, noHit: 0, gifts: 0, morph: null, bump: -1, moved: false, crown: null }
    const P = { x: W / 2, y: H * 0.84, tx: W / 2, ty: H * 0.84 }
    const B = { x: W / 2, y: -bh }
    const shots = [], bullets = [], beams = [], walls = [], zones = [], drops = [], parts = [], floats = [], queue = []
    const snow = Array.from({ length: 46 }, () => ({ x: fx.next() * W, y: fx.next() * H, r: 1 + fx.next() * 2.2, v: 18 + fx.next() * 30, w: fx.next() * 6 }))
    const bits = Array.from({ length: 26 }, () => ({ x: fx.next() * W, y: fx.next() * H, c: fx.next() < 0.5 ? '0' : '1', v: 20 + fx.next() * 40 }))
    let lastHud = '', lastSec = TIME, nextShot = 0

    const say = (txt, dur = 2.4) => { S.sayText = txt; S.sayUntil = S.t + dur }
    const float = (x, y, txt, col = '#ffe066', size = 18) => floats.push({ x, y, txt, col, size, at: S.t })
    const burst = (x, y, cols, n = 10, pow = 1) => { for (let k = 0; k < n; k++) { const a = fx.next() * 6.28, v = (60 + fx.next() * 160) * pow; parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, at: S.t, life: 0.5 + fx.next() * 0.5, c: cols[k % cols.length], r: 2 + fx.next() * 3 }) } }
    const at = (dt, fn) => queue.push({ at: S.t + dt, fn })
    const shoot = (o) => bullets.push({ r: 10, rot: 0, vr: 0, ...o })
    const aim = (x, y, speed, off = 0) => { const a = Math.atan2(P.y - y, P.x - x) + off; return { vx: Math.cos(a) * speed, vy: Math.sin(a) * speed } }
    const hand = () => ({ x: B.x + bw * 0.3, y: B.y - bh * 0.02 })
    const warnBeep = () => { synth.tone(880, 0.09, 'square', 0.045); synth.tone(880, 0.09, 'square', 0.045, null, 0.16) }
    const fast = () => (S.rage ? 1.18 : 1)

    // ---------- ataques ----------
    const PAT = {
      bits() { // lluvia binaria en columnas, con un hueco que se mueve
        const n = 26, gapC = rng.next()
        for (let i = 0; i < n; i++) at(i * 0.13, () => {
          let x = 14 + rng.next() * (W - 28)
          const gx = (gapC + Math.sin(i / 5) * 0.3) * W
          if (Math.abs(x - gx) < 46) x = (x + W / 2) % W
          shoot({ kind: 'bit', ch: rng.next() < 0.5 ? '0' : '1', x, y: B.y + bh * 0.3, vx: 0, vy: (190 + rng.next() * 90) * sp * fast(), r: 9 })
        })
        return 26 * 0.13 + 1
      },
      exam() { // abanicos de exámenes suspensos
        for (let v = 0; v < 3; v++) at(v * 0.75, () => {
          const h = hand(); sfx.flip()
          for (let k = -2; k <= 2; k++) shoot({ kind: 'exam', x: h.x, y: h.y, ...aim(h.x, h.y, 210 * sp * fast(), k * 0.22), r: 11 })
        })
        return 2.6
      },
      bsod() { // pantallazos azules: aviso y columna
        const cols = 2 + (S.phase > 0 ? 1 : 0)
        for (let k = 0; k < cols; k++) at(k * 0.7, () => {
          const w = W * 0.24, x = k === 0 ? clamp(P.x, w / 2, W - w / 2) : w / 2 + rng.next() * (W - w)
          beams.push({ x, w, warn: S.t + 0.95, end: S.t + 1.6 }); warnBeep()
        })
        return cols * 0.7 + 1.5
      },
      books() { // libros de temario que caen y rebotan en los lados
        const n = 7
        for (let i = 0; i < n; i++) at(i * 0.42, () => {
          const x = i % 3 === 0 ? clamp(P.x + (rng.next() - 0.5) * 60, 30, W - 30) : 30 + rng.next() * (W - 60)
          shoot({ kind: 'book', x, y: B.y, vx: (rng.next() - 0.5) * 80, vy: (120 + rng.next() * 60) * sp * fast(), ay: 140 * sp, r: 17, rot: rng.next() * 6, vr: (rng.next() - 0.5) * 5, tema: 1 + Math.floor(rng.next() * 75), col: ['#b8862b', '#2f6bd6', '#2f9a63', '#9c1b2c'][i % 4] })
        })
        return n * 0.42 + 1.4
      },
      boe() { // espiral de hojas del BOE
        const n = 34, a0 = rng.next() * 6.28, dir = rng.next() < 0.5 ? 1 : -1
        for (let i = 0; i < n; i++) at(i * 0.085, () => {
          const a = a0 + dir * i * 0.47
          shoot({ kind: 'boe', x: B.x, y: B.y + 10, vx: Math.cos(a) * 165 * sp * fast(), vy: Math.abs(Math.sin(a)) * 165 * sp * fast() + 25, r: 10 })
        })
        return n * 0.085 + 1.2
      },
      clocks() { // anillos de relojes con un hueco
        for (let v = 0; v < 3; v++) at(v * 0.9, () => {
          const n = 16, gap = rng.int(0, n - 1); synth.tone(1200, 0.06, 'square', 0.04); synth.tone(1200, 0.06, 'square', 0.04, null, 0.12)
          for (let k = 0; k < n; k++) {
            if (k === gap || k === (gap + 1) % n) continue
            const a = (k / n) * 6.28 + v * 0.2
            shoot({ kind: 'clock', x: B.x, y: B.y, vx: Math.cos(a) * 140 * sp * fast(), vy: Math.sin(a) * 140 * sp * fast(), r: 11 })
          }
        })
        return 3.3
      },
      ecg() { // electrocardiogramas que bajan con un hueco
        for (let v = 0; v < 3; v++) at(v * 1.25, () => {
          const gw = Math.max(92, W * 0.27) / (S.rage ? 1.1 : 1)
          walls.push({ y: B.y + bh * 0.45, vy: 150 * sp * fast(), gx: gw / 2 + 10 + rng.next() * (W - gw - 20), gw, ph: rng.next() * 10 })
          synth.tone(1000, 0.08, 'sine', 0.06)
        })
        return 3.2
      },
      syringe() { // ráfagas de jeringas apuntadas
        for (let v = 0; v < 4; v++) at(v * 0.55, () => {
          const h = hand(); synth.tone(1500, 0.05, 'sine', 0.05, 2200)
          for (const o of [-0.13, 0, 0.13]) shoot({ kind: 'syr', x: h.x, y: h.y, ...aim(h.x, h.y, 300 * sp * fast(), o), r: 7 })
        })
        return 2.8
      },
      defib() { // zonas de descarga
        for (let v = 0; v < 3; v++) at(v * 0.85, () => {
          const r = Math.min(64, W * 0.17)
          zones.push({ x: clamp(P.x, r, W - r), y: clamp(P.y, minPY + 10, maxPY), r, warn: S.t + 1.05, end: S.t + 1.45, zapped: false })
          if (v > 0) zones.push({ x: r + rng.next() * (W - 2 * r), y: minPY + rng.next() * (maxPY - minPY), r, warn: S.t + 1.05, end: S.t + 1.45, zapped: false })
          warnBeep()
        })
        return 3.6
      },
      pills() { // doble espiral de pastillas
        const n = 30, a0 = rng.next() * 6.28
        for (let i = 0; i < n; i++) at(i * 0.09, () => {
          for (const s of [0, Math.PI]) {
            const a = a0 + i * 0.36 + s
            shoot({ kind: 'pill', x: B.x, y: B.y, vx: Math.cos(a) * 175 * sp * fast(), vy: Math.sin(a) * 175 * sp * fast(), r: 8, rot: a, vr: 6, c: i % 2 ? '#ff5a6e' : '#7fd3ff' })
          }
        })
        return n * 0.09 + 1.2
      },
    }
    const LIST = [['bits', 'exam', 'bsod'], ['books', 'boe', 'clocks', 'exam', 'bsod'], ['ecg', 'syringe', 'defib', 'pills', 'clocks']]
    const RAGE = ['ecg', 'syringe', 'defib', 'pills', 'bsod', 'boe', 'books']
    const GAP = [1.05, 0.85, 0.7]

    function nextAttack() {
      const list = S.rage ? RAGE : LIST[S.phase]
      let k = rng.pick(list)
      if (k === S.lastPat) k = rng.pick(list)
      // en cada fase, primero sus ataques nuevos en orden
      const fresh = LIST[S.phase].find((x) => !S.patSeen[x])
      if (fresh && !S.rage) k = fresh
      S.lastPat = k
      if (!S.patSeen[k] || rng.next() < 0.3) say(SAY[k])
      S.patSeen[k] = true
      let dur = PAT[k]()
      // en furia, a veces encadena un segundo ataque a la vez
      if (S.rage && rng.next() < 0.45) { const k2 = rng.pick(['bits', 'exam', 'syringe', 'clocks']); dur = Math.max(dur, PAT[k2]()) }
      S.nextAttack = S.t + dur + (S.rage ? 0.55 : GAP[S.phase])
    }

    function clearField(points) {
      let n = 0
      for (const b of bullets) { if (points) { burst(b.x, b.y, ['#fff', '#ffe066'], 2, 0.5); n++ } }
      bullets.length = 0; beams.length = 0; walls.length = 0; zones.length = 0; queue.length = 0
      return n
    }
    function phaseBonus() {
      if (S.phaseHits === 0) { S.score += 750; S.noHit++; float(W / 2, H * 0.55, '¡Fase sin un rasguño! +750', '#7dffb0', 20) }
      S.phaseHits = 0
    }
    function enterPhase(p) {
      phaseBonus(); S.morph = { at: S.t, from: S.phase, rage: false }
      S.phase = p; S.bossInv = S.t + 2.8; S.nextAttack = S.t + 3.2; S.flash = 0.5; S.shake = 14
      clearField(true); sfx.boom(); setTimeout(() => sfx.level(), 350)
      burst(B.x, B.y, ['#ffe066', '#fff', p === 1 ? '#ff5a6e' : '#b48cff'], 30, 1.6)
      say(SAY.phase[p], 3)
      music.set(p)
      setBanner({ i: p, name: PHASES[p].name, desc: PHASES[p].desc }); setTimeout(() => setBanner(null), 2300)
    }
    function enterRage() {
      S.morph = { at: S.t, from: 2, rage: false }; S.rage = true; S.bossInv = S.t + 2.2; S.nextAttack = S.t + 2.6; S.flash = 0.6; S.shake = 18
      clearField(true); sfx.boom(); say(SAY.rage, 2.6); music.set(3)
      setBanner({ i: 3, name: '¡MODO PUTÍSIMO AMO!', desc: 'Ya casi lo tienes. ¡Aguanta!' }); setTimeout(() => setBanner(null), 2300)
    }
    function playerHit() {
      if (S.t < S.inv || S.done) return
      if (S.shield) { S.shield = false; S.inv = S.t + 1; float(P.x, P.y - 40, '¡Escudo!', '#7fd3ff'); burst(P.x, P.y, ['#7fd3ff', '#fff'], 14); sfx.flip(); return }
      S.score = Math.max(0, S.score - 100); S.hits++; S.phaseHits++; S.lastHit = S.t; S.inv = S.t + 1.4; S.shake = 10; S.coffee = 0
      float(P.x, P.y - 40, '−100', '#ff6b6b', 22); burst(P.x, P.y, ['#ff6b6b', '#ffd23f'], 14); sfx.bad()
      if (S.sayUntil < S.t + 0.5) say(rng.pick(SAY.taunt[S.phase]), 1.6)
    }
    function bossHit(x, y) {
      S.hp--; S.dmg++; S.bump = S.t
      S.score += 10 * S.mult
      if (S.t - S.lastTick > 0.09) { S.lastTick = S.t; synth.tone(260 + fx.next() * 60, 0.05, 'triangle', 0.05, 160) }
      burst(x, y, ['#fff', '#cfe8ff'], 3, 0.6)
      if (S.dmg % 30 === 0) { S.hurtFace = S.t + 0.45; if (S.t - S.lastOuch > 6 && S.sayUntil < S.t) { S.lastOuch = S.t; say(rng.pick(SAY.ouch), 1.8) } }
      if (S.dmg >= S.nextDrop) { S.nextDrop += 55; const kind = ['coffee', 'gift', 'shield', 'gift'][S.dropN++ % 4]; drops.push({ x: B.x, y: B.y + bh * 0.3, kind, vx: (fx.next() - 0.5) * 90, vy: -60 }) }
      if (S.phase === 0 && S.hp <= HP * PHASES[1].hp) enterPhase(1)
      else if (S.phase === 1 && S.hp <= HP * PHASES[2].hp) enterPhase(2)
      else if (S.phase === 2 && !S.rage && S.hp <= HP * 0.17) enterRage()
      if (S.hp <= 0) victory()
    }
    function victory() {
      S.done = true; S.won = true; S.hp = 0
      phaseBonus()
      const secs = Math.max(0, TIME - S.t)
      S.bonus = 5000 + Math.round(secs * 40); S.score += S.bonus
      clearField(true); music.stop(); say(SAY.win, 9); S.shake = 24; S.flash = 0.8
      for (let k = 0; k < 6; k++) setTimeout(() => { sfx.boom(); burst(B.x + (fx.next() - 0.5) * bw, B.y + (fx.next() - 0.5) * bh, ['#ffe066', '#ff5a6e', '#7dffb0', '#7fd3ff', '#fff'], 24, 1.5) }, k * 260)
      setTimeout(() => sfx.star(), 1700)
      S.crown = { x: B.x, y: B.y - bh * 0.4, vy: -260, vx: 0, on: false, at: S.t }
      S.endAt = S.t + 3.8
    }
    function timeUp() {
      S.done = true; phaseBonus(); clearField(false); music.stop(); say(SAY.lose, 9); S.endAt = S.t + 2.4; sfx.bad()
    }

    // ---------- control: arrastrar en cualquier parte ----------
    let drag = null
    const onDown = (e) => { if (drag) return; drag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, px: P.tx, py: P.ty }; try { cv.setPointerCapture(e.pointerId) } catch {} }
    const onMove = (e) => {
      if (!drag || e.pointerId !== drag.id) return
      if (Math.abs(e.clientX - drag.sx) + Math.abs(e.clientY - drag.sy) > 12) S.moved = true
      P.tx = clamp(drag.px + (e.clientX - drag.sx) * 1.2, 22, W - 22)
      P.ty = clamp(drag.py + (e.clientY - drag.sy) * 1.2, minPY, maxPY)
    }
    const onUp = (e) => { if (drag && e.pointerId === drag.id) drag = null }
    cv.addEventListener('pointerdown', onDown); cv.addEventListener('pointermove', onMove)
    cv.addEventListener('pointerup', onUp); cv.addEventListener('pointercancel', onUp)

    // ---------- dibujo ----------
    // Escenario fijo de cada fase, pintado una vez en un canvas aparte
    const scenes = {}
    function chalk(g, txt, x, y, size = 12, a = 0.55) { g.font = `700 ${size}px "Comic Sans MS", "Chalkboard SE", cursive`; g.fillStyle = `rgba(255,255,255,${a})`; g.fillText(txt, x, y) }
    function paintScene(g, p) {
      g.textAlign = 'center'; g.textBaseline = 'middle'
      const top = barY + 20, bot = baseY + bh * 0.42
      if (p === 0) { // aula: pizarra con código
        g.fillStyle = '#7a4a22'; rr(g, 6, top - 6, W - 12, bot - top + 12, 8); g.fill()
        const gr = g.createLinearGradient(0, top, 0, bot); gr.addColorStop(0, '#24553f'); gr.addColorStop(1, '#173a2b')
        g.fillStyle = gr; g.fillRect(12, top, W - 24, bot - top)
        g.fillStyle = 'rgba(255,255,255,.04)'; for (let i = 0; i < 5; i++) g.fillRect(20 + i * W / 5, top + 8, W / 7, bot - top - 16)
        g.textAlign = 'left'
        const L = [['if (aprobado) {', 0], ['  fiesta();', 1], ['} else {', 2], ['  septiembre();', 3], ['}', 4]]
        for (const [t, i] of L) chalk(g, t, 20, top + 16 + i * 16, 11, 0.5)
        g.textAlign = 'right'
        chalk(g, 'EXAMEN HOY', W - 20, top + 16, 13, 0.75); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 2; g.beginPath(); g.moveTo(W - 100, top + 25); g.lineTo(W - 20, top + 25); g.stroke()
        chalk(g, '01010000', W - 20, top + 44, 11, 0.45); chalk(g, '0 + 0 = 0 😈', W - 20, top + 62, 11, 0.45); chalk(g, 'Nota: ___ /10', W - 20, top + 80, 11, 0.45)
        g.textAlign = 'center'
        g.fillStyle = '#5c3616'; g.fillRect(6, bot + 4, W - 12, 6)
        g.fillStyle = '#fff'; g.fillRect(W * 0.2, bot + 1, 14, 4); g.fillStyle = '#ffd23f'; g.fillRect(W * 0.2 + 20, bot + 1, 10, 4)
        // pupitres al fondo de la zona de la piñita
        g.fillStyle = 'rgba(0,0,0,.18)'
        for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) { const y = minPY + 30 + r * (maxPY - minPY) * 0.55, x = W * (0.12 + c * 0.255); rr(g, x, y, W * 0.18, 16, 3); g.fill(); g.fillRect(x + 4, y + 16, 3, 14); g.fillRect(x + W * 0.18 - 7, y + 16, 3, 14) }
      } else if (p === 1) { // tribunal de oposiciones: telones, pancarta y mesa
        for (const side of [0, 1]) {
          const x0 = side ? W - 46 : 0
          const cg = g.createLinearGradient(x0, 0, x0 + 46, 0)
          for (let k = 0; k <= 4; k++) cg.addColorStop(k / 4, k % 2 ? '#7a0f1f' : '#b01c30')
          g.fillStyle = cg; g.beginPath(); g.moveTo(x0, 0); g.lineTo(x0 + 46, 0)
          side ? g.quadraticCurveTo(W - 30, H * 0.4, W - 4, H * 0.7) : g.quadraticCurveTo(30, H * 0.4, 46, H * 0.7)
          side ? g.lineTo(W, H * 0.7) : g.lineTo(0, H * 0.7); g.fill()
          g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(side ? W - 14 : 14, H * 0.42, 5, 0, 6.28); g.fill()
        }
        g.fillStyle = '#ffd23f'; rr(g, W / 2 - 112, top - 4, 224, 20, 6); g.fill()
        g.fillStyle = '#5c1b2b'; g.font = '900 11px system-ui'; g.fillText('TRIBUNAL DE OPOSICIONES 2026', W / 2, top + 6)
        const dy = baseY + bh * 0.22
        g.fillStyle = '#5a3418'; g.fillRect(W * 0.08, dy, W * 0.84, 30); g.fillStyle = '#3e230f'; g.fillRect(W * 0.08, dy + 30, W * 0.84, 6)
        g.fillStyle = '#ffd23f'; rr(g, W * 0.08 + 8, dy + 7, 70, 16, 3); g.fill(); g.fillStyle = '#3e230f'; g.font = '900 9px system-ui'; g.fillText('PRESIDENTE', W * 0.08 + 43, dy + 15)
        for (let i = 0; i < 5; i++) { g.fillStyle = i % 2 ? '#fffbe9' : '#efe6cc'; g.fillRect(W * 0.92 - 52 + i, dy - 6 - i * 5, 40, 5) }
        g.fillStyle = '#c9c0a8'; g.beginPath(); g.arc(W * 0.92 - 70, dy - 4, 7, Math.PI, 0); g.fill(); g.fillRect(W * 0.92 - 71, dy - 15, 2, 5)
      } else { // quirófano: lámpara, azulejos y monitor
        g.strokeStyle = 'rgba(160,230,255,.06)'; g.lineWidth = 1
        for (let x = 0; x < W; x += 28) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke() }
        for (let y = 0; y < H; y += 28) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke() }
        const lg = g.createRadialGradient(W / 2, top + 10, 4, W / 2, top + 10, bw * 0.9)
        lg.addColorStop(0, 'rgba(230,250,255,.5)'); lg.addColorStop(1, 'rgba(230,250,255,0)')
        g.fillStyle = lg; g.beginPath(); g.arc(W / 2, top + 10, bw * 0.9, 0, 6.28); g.fill()
        g.fillStyle = '#c8d3df'; g.fillRect(W / 2 - 2, 0, 4, top - 8); g.beginPath(); g.ellipse(W / 2, top - 4, 34, 12, 0, 0, 6.28); g.fill()
        g.fillStyle = '#fffbe0'; for (const k of [-18, 0, 18]) { g.beginPath(); g.arc(W / 2 + k, top - 2, 6, 0, 6.28); g.fill() }
        // monitor
        const mx = W - 74, my = baseY + bh * 0.05
        g.fillStyle = '#2a2f3a'; rr(g, mx, my, 64, 46, 6); g.fill(); g.fillStyle = '#04110c'; g.fillRect(mx + 5, my + 5, 54, 32)
        g.fillStyle = '#7dffb0'; g.font = '900 9px monospace'; g.textAlign = 'left'; g.fillText('♥ 180', mx + 8, my + 13); g.fillStyle = '#7fd3ff'; g.fillText('SpO2 99', mx + 8, my + 31); g.textAlign = 'center'
        g.fillStyle = '#4a4f5a'; g.fillRect(mx + 30, my + 46, 4, 20)
        // bombona de gas
        g.fillStyle = '#2f9a63'; rr(g, 10, baseY + bh * 0.1, 18, 50, 8); g.fill(); g.fillStyle = '#ddd'; g.fillRect(15, baseY + bh * 0.1 - 6, 8, 7)
      }
    }
    function scene(p) {
      if (!scenes[p]) { const c = document.createElement('canvas'); c.width = W * dpr; c.height = H * dpr; const g = c.getContext('2d'); g.scale(dpr, dpr); paintScene(g, p); scenes[p] = c }
      return scenes[p]
    }
    function drawCrown(x, y, s = 1) {
      ctx.save(); ctx.translate(x, y); ctx.scale(s, s)
      ctx.fillStyle = '#ffd23f'; ctx.strokeStyle = '#c98a00'; ctx.lineWidth = 2
      ctx.beginPath(); ctx.moveTo(-16, 8); ctx.lineTo(-18, -8); ctx.lineTo(-9, 0); ctx.lineTo(0, -12); ctx.lineTo(9, 0); ctx.lineTo(18, -8); ctx.lineTo(16, 8); ctx.closePath(); ctx.fill(); ctx.stroke()
      ctx.fillStyle = '#e0283f'; ctx.beginPath(); ctx.arc(0, 2, 2.6, 0, 6.28); ctx.fill()
      ctx.fillStyle = '#2f7bff'; ctx.beginPath(); ctx.arc(-9, 4, 2, 0, 6.28); ctx.arc(9, 4, 2, 0, 6.28); ctx.fill()
      ctx.restore()
    }
    function drawBg(dt) {
      const g = ctx.createLinearGradient(0, 0, 0, H)
      const C = S.rage ? ['#2a0a05', '#6a2a00'] : [['#0b1433', '#1d2f66'], ['#2a0814', '#5c1b2b'], ['#170a2e', '#3b1a5c']][S.phase]
      g.addColorStop(0, C[0]); g.addColorStop(1, C[1]); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H)
      ctx.drawImage(scene(S.phase), 0, 0, W, H)
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
      if (S.rage) { // rayos dorados girando detrás del jefe
        ctx.save(); ctx.translate(B.x, B.y); ctx.rotate(S.t * 0.6); ctx.fillStyle = 'rgba(255,210,63,.13)'
        for (let i = 0; i < 12; i++) { ctx.rotate(Math.PI / 6); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-30, -H); ctx.lineTo(30, -H); ctx.fill() }
        ctx.restore()
      }
      if (S.phase === 0) {
        ctx.font = 'bold 15px monospace'; ctx.fillStyle = 'rgba(125,255,176,.13)'
        for (const b of bits) { b.y += b.v * dt; if (b.y > H) { b.y = -10 } ctx.fillText(b.c, b.x, b.y) }
      } else if (S.phase === 1) {
        ctx.font = '900 46px system-ui'; ctx.fillStyle = 'rgba(255,255,255,.05)'
        for (let i = 0; i < 6; i++) ctx.fillText(i % 2 ? 'TEMA ' + (i * 13 + 4) : 'BOE', (i % 2 ? 0.7 : 0.3) * W, H * (0.15 + i * 0.16) + ((S.t * 12) % 40))
      } else {
        ctx.strokeStyle = 'rgba(255,120,200,.08)'; ctx.lineWidth = 1
        for (let x = (S.t * 20) % 24; x < W; x += 24) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke() }
        for (let y = 0; y < H; y += 24) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke() }
        ctx.strokeStyle = S.rage ? 'rgba(255,200,60,.25)' : 'rgba(125,255,176,.22)'; ctx.lineWidth = 2; ctx.beginPath()
        const yb = H * 0.62
        for (let x = 0; x <= W; x += 4) { const u = ((x + S.t * 160) % 180) / 180; const d = u > 0.45 && u < 0.5 ? -40 * Math.sin((u - 0.45) * 62.8) : u > 0.5 && u < 0.54 ? 22 * Math.sin((u - 0.5) * 78) : 0; x ? ctx.lineTo(x, yb + d) : ctx.moveTo(x, yb + d) }
        ctx.stroke()
      }
      ctx.fillStyle = 'rgba(255,255,255,.75)'
      for (const f of snow) { f.y += f.v * dt; f.x += Math.sin(S.t + f.w) * 0.3; if (f.y > H) { f.y = -4; f.x = fx.next() * W } ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.28); ctx.fill() }
      // zona de la piñita
      ctx.fillStyle = 'rgba(255,255,255,.04)'; ctx.fillRect(0, minPY - 26, W, H - minPY + 26)
      ctx.strokeStyle = 'rgba(255,255,255,.1)'; ctx.setLineDash([6, 8]); ctx.beginPath(); ctx.moveTo(0, minPY - 26); ctx.lineTo(W, minPY - 26); ctx.stroke(); ctx.setLineDash([])
    }
    function drawBoss() {
      const blink = S.t < S.bossInv && S.t > 3 && Math.floor(S.t * 12) % 2 === 0
      let set = art.boss[S.phase], rageImg = S.rage, sx = 1
      const m = S.morph, mk = m ? (S.t - m.at) / 1.2 : 2
      if (mk < 1) { // gira sobre sí mismo y cambia de traje a mitad del giro
        sx = Math.cos(mk * Math.PI * 6); if (Math.abs(sx) < 0.06) sx = 0.06
        if (mk < 0.5) { set = art.boss[m.from]; rageImg = m.rage }
        ctx.fillStyle = `rgba(255,255,255,${0.35 * (1 - Math.abs(mk - 0.5) * 2)})`; ctx.beginPath(); ctx.arc(B.x, B.y, bw * (0.4 + mk * 0.5), 0, 6.28); ctx.fill()
      }
      const img = S.won ? (S.crown ? art.beaten : set.hurt) : rageImg ? set.rage : S.t < S.hurtFace ? set.hurt : set.normal
      let x = B.x, y = B.y
      const bump = 1 + 0.05 * Math.max(0, 1 - (S.t - S.bump) / 0.08)
      if (S.won) { const k = Math.min(1, (S.t - S.crown.at) / 2.4); x += (fx.next() - 0.5) * 10 * (1 - k); y += k * k * 40; ctx.globalAlpha = 1 - k * 0.6 }
      if (S.rage) { ctx.fillStyle = 'rgba(255,200,60,.18)'; ctx.beginPath(); ctx.arc(x, y, bw * (0.75 + Math.sin(S.t * 10) * 0.05), 0, 6.28); ctx.fill() }
      if (img.complete && img.naturalWidth) {
        if (blink) ctx.globalAlpha = 0.5
        ctx.save(); ctx.translate(x, y); ctx.scale(sx * bump, bump); ctx.drawImage(img, -bw / 2, -bh / 2, bw, bh); ctx.restore()
      }
      ctx.globalAlpha = 1
    }
    function drawBossBar() {
      const x = 14, w = W - 28
      ctx.font = '900 11px system-ui'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'
      ctx.fillStyle = S.rage ? '#ffd23f' : '#fff'
      ctx.fillText(`${boss.toUpperCase()} · ${S.rage ? '¡¡EL PUTÍSIMO AMO!!' : 'EL PUTÍSIMO AMO'}`, x, barY + 1)
      ctx.textAlign = 'right'; ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillText(`FASE ${S.phase + 1}/3`, x + w, barY + 1)
      ctx.fillStyle = 'rgba(0,0,0,.5)'; rr(ctx, x, barY + 5, w, 10, 5); ctx.fill()
      const k = Math.max(0, S.hp / HP)
      ctx.fillStyle = S.rage ? (Math.floor(S.t * 8) % 2 ? '#ffd23f' : '#ff7a18') : ['#4f8dff', '#ff5a6e', '#b48cff'][S.phase]
      if (k > 0) { rr(ctx, x + 1, barY + 6, Math.max(8, (w - 2) * k), 8, 4); ctx.fill() }
      ctx.fillStyle = 'rgba(255,255,255,.55)'
      for (const m of [2 / 3, 1 / 3]) ctx.fillRect(x + w * m, barY + 5, 2, 10)
    }
    function drawBullet(b) {
      ctx.save(); ctx.translate(b.x, b.y)
      switch (b.kind) {
        case 'bit':
          ctx.font = 'bold 22px monospace'; ctx.fillStyle = 'rgba(125,255,176,.3)'; ctx.fillText(b.ch, 0, 1)
          ctx.font = 'bold 19px monospace'; ctx.fillStyle = '#7dffb0'; ctx.fillText(b.ch, 0, 0); break
        case 'exam':
          ctx.rotate(Math.atan2(b.vy, b.vx) - Math.PI / 2); ctx.fillStyle = '#fff'; ctx.fillRect(-10, -13, 20, 26)
          ctx.fillStyle = '#c9d2de'; for (let i = 0; i < 3; i++) ctx.fillRect(-7, -8 + i * 5, 14, 1.5)
          ctx.fillStyle = '#e0283f'; ctx.font = '900 13px system-ui'; ctx.fillText('0', 3, 7); ctx.strokeStyle = '#e0283f'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(3, 7, 6, 0, 6.28); ctx.stroke(); break
        case 'book':
          ctx.rotate(b.rot); ctx.fillStyle = b.col; rr(ctx, -18, -13, 36, 26, 3); ctx.fill()
          ctx.fillStyle = '#fff4d6'; ctx.fillRect(14, -11, 3, 22)
          ctx.fillStyle = '#fff'; ctx.font = '900 8px system-ui'; ctx.fillText('TEMA', -2, -4); ctx.font = '900 10px system-ui'; ctx.fillText(b.tema, -2, 6); break
        case 'boe':
          ctx.rotate(Math.sin(S.t * 6 + b.x) * 0.4); ctx.fillStyle = '#fffbe9'; ctx.fillRect(-10, -12, 20, 24)
          ctx.fillStyle = '#9c1b2c'; ctx.fillRect(-10, -12, 20, 7); ctx.fillStyle = '#fff'; ctx.font = '900 6px system-ui'; ctx.fillText('BOE', 0, -8.5)
          ctx.fillStyle = '#b9b2a0'; for (let i = 0; i < 3; i++) ctx.fillRect(-7, -2 + i * 4.5, 14, 1.5); break
        case 'clock':
          ctx.fillStyle = '#ffe066'; ctx.beginPath(); ctx.arc(0, 0, 11, 0, 6.28); ctx.fill()
          ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, 8, 0, 6.28); ctx.fill()
          ctx.strokeStyle = '#222'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -6); ctx.moveTo(0, 0); const a = S.t * 8; ctx.lineTo(Math.cos(a) * 5, Math.sin(a) * 5); ctx.stroke(); break
        case 'syr':
          ctx.rotate(Math.atan2(b.vy, b.vx)); ctx.fillStyle = '#e9f6ff'; ctx.fillRect(-12, -4, 16, 8); ctx.fillStyle = '#7fffd4'; ctx.fillRect(-6, -3, 9, 6)
          ctx.fillStyle = '#9aa6b5'; ctx.fillRect(-17, -1.5, 5, 3); ctx.fillRect(-18, -5, 2, 10); ctx.strokeStyle = '#dfe6ee'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(4, 0); ctx.lineTo(13, 0); ctx.stroke(); break
        case 'pill':
          ctx.rotate(b.rot); ctx.fillStyle = b.c; rr(ctx, -10, -5, 10, 10, 5); ctx.fill(); ctx.fillStyle = '#fff'; rr(ctx, 0, -5, 10, 10, 5); ctx.fill()
          ctx.fillStyle = b.c; ctx.fillRect(-2, -5, 4, 10); break
      }
      ctx.restore()
    }
    function drawHazards() {
      for (const b of beams) {
        const warn = S.t < b.warn
        if (warn) {
          ctx.fillStyle = `rgba(255,60,80,${0.12 + 0.1 * Math.sin(S.t * 30)})`; ctx.fillRect(b.x - b.w / 2, 0, b.w, H)
          ctx.strokeStyle = 'rgba(255,90,110,.7)'; ctx.setLineDash([8, 6]); ctx.strokeRect(b.x - b.w / 2, barY + 20, b.w, H); ctx.setLineDash([])
          ctx.fillStyle = '#ff5a6e'; ctx.font = '900 30px system-ui'; ctx.fillText('⚠', b.x, minPY + 20)
        } else {
          ctx.fillStyle = '#1f5fd6'; ctx.fillRect(b.x - b.w / 2, 0, b.w, H)
          ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.font = '900 34px system-ui'; ctx.fillText(':(', b.x, H * 0.45)
          ctx.font = '700 9px system-ui'; ctx.fillText('Tu PC ha tenido un problema', b.x, H * 0.45 + 30)
          ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(b.x - b.w / 2, 0, 4, H); ctx.fillRect(b.x + b.w / 2 - 4, 0, 4, H)
        }
      }
      for (const w of walls) {
        ctx.strokeStyle = S.rage ? '#ffd23f' : '#7dffb0'; ctx.lineWidth = 4; ctx.lineJoin = 'round'
        const seg = (x0, x1) => { ctx.beginPath(); for (let x = x0; x <= x1; x += 6) { const u = ((x + w.ph * 40) % 70) / 70; const d = u > 0.4 && u < 0.46 ? -14 : u > 0.46 && u < 0.52 ? 10 : 0; x === x0 ? ctx.moveTo(x, w.y + d) : ctx.lineTo(x, w.y + d) } ctx.stroke() }
        seg(0, w.gx - w.gw / 2); seg(w.gx + w.gw / 2, W)
        ctx.font = '22px system-ui'; ctx.fillText('💗', w.gx, w.y)
      }
      for (const z of zones) {
        if (S.t < z.warn) {
          const k = clamp(1 - (z.warn - S.t) / 1.05, 0, 1)
          ctx.strokeStyle = 'rgba(255,224,102,.9)'; ctx.lineWidth = 3; ctx.setLineDash([7, 6]); ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, 6.28); ctx.stroke(); ctx.setLineDash([])
          ctx.fillStyle = 'rgba(255,224,102,.22)'; ctx.beginPath(); ctx.arc(z.x, z.y, z.r * k, 0, 6.28); ctx.fill()
          ctx.font = '22px system-ui'; ctx.fillText('⚡', z.x, z.y)
        } else {
          ctx.fillStyle = 'rgba(255,240,140,.55)'; ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, 6.28); ctx.fill()
          ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath()
          for (let k = 0; k < 4; k++) { let a = fx.next() * 6.28, x = z.x, y = z.y; ctx.moveTo(x, y); for (let s = 0; s < 4; s++) { x += Math.cos(a) * z.r / 4 + (fx.next() - 0.5) * 14; y += Math.sin(a) * z.r / 4 + (fx.next() - 0.5) * 14; ctx.lineTo(x, y) } }
          ctx.stroke()
        }
      }
    }
    function drawPlayer() {
      const inv = S.t < S.inv && Math.floor(S.t * 14) % 2 === 0
      const pw = 46, ph = pw * 1.24
      if (S.coffee > S.t) { ctx.fillStyle = 'rgba(255,190,80,.22)'; ctx.beginPath(); ctx.arc(P.x, P.y, 34 + Math.sin(S.t * 12) * 3, 0, 6.28); ctx.fill() }
      if (!inv && art.pina.complete && art.pina.naturalWidth) ctx.drawImage(art.pina, P.x - pw / 2, P.y - ph * 0.62, pw, ph)
      if (S.crown) {
        const c = S.crown
        if (!c.on) { c.vy += 520 * (1 / 60); c.x += (P.x - c.x) * 0.06; c.y += c.vy / 60; if (c.vy > 0 && c.y >= P.y - ph * 0.62) { c.on = true; sfx.star(); burst(P.x, P.y - ph * 0.6, ['#ffd23f', '#fff', '#ff5a6e'], 24, 1.2); float(P.x, P.y - 70, '👑 ¡Nuevo amo!', '#ffd23f', 22) } drawCrown(c.x, c.y, 1.2) }
        else drawCrown(P.x, P.y - ph * 0.62 - 2, 1.1 + Math.sin(S.t * 6) * 0.04)
        if (fx.next() < 0.5) parts.push({ x: fx.next() * W, y: -5, vx: (fx.next() - 0.5) * 40, vy: 60 + fx.next() * 60, at: S.t, life: 2.5, c: ['#ffd23f', '#ff5a6e', '#7dffb0', '#7fd3ff', '#fff'][Math.floor(fx.next() * 5)], r: 2.5 + fx.next() * 2 })
      }
      if (S.shield) { ctx.strokeStyle = 'rgba(127,211,255,.9)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(P.x, P.y, 34, 0, 6.28); ctx.stroke(); ctx.fillStyle = 'rgba(127,211,255,.15)'; ctx.fill() }
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(P.x, P.y + 4, 4, 0, 6.28); ctx.fill()
      ctx.strokeStyle = '#ff3b5c'; ctx.lineWidth = 2; ctx.stroke()
    }
    function drawHint() {
      if (S.moved || S.t < 2.8 || S.t > 12 || S.done) return
      const a = Math.min(1, (S.t - 2.8) * 2), x = P.x + Math.sin(S.t * 3) * 60
      ctx.globalAlpha = a * 0.9; ctx.font = '34px system-ui'; ctx.fillText('👆', x, P.y + 48)
      ctx.font = '900 14px system-ui'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.fillStyle = '#fff'
      const ty = Math.min(P.y + 86, H - 12); ctx.strokeText('Arrastra para moverte', W / 2, ty); ctx.fillText('Arrastra para moverte', W / 2, ty)
      ctx.globalAlpha = 1
    }
    function drawSpeech() {
      if (S.t > S.sayUntil || !S.sayText) return
      ctx.font = '800 13px system-ui'
      const maxW = Math.min(250, W * 0.7)
      const lines = wrap(ctx, S.sayText, maxW - 20)
      const w = Math.min(maxW, Math.max(...lines.map((l) => ctx.measureText(l).width)) + 22), h = lines.length * 17 + 14
      const x = clamp(B.x - w / 2, 8, W - w - 8), y = B.y + bh / 2 + 10
      ctx.fillStyle = S.rage ? '#ffe066' : '#fff'; rr(ctx, x, y, w, h, 12); ctx.fill()
      ctx.beginPath(); const tx = clamp(B.x, x + 16, x + w - 16); ctx.moveTo(tx - 8, y + 1); ctx.lineTo(tx, y - 10); ctx.lineTo(tx + 8, y + 1); ctx.fill()
      ctx.fillStyle = '#1a1414'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
      lines.forEach((l, i) => ctx.fillText(l, x + w / 2, y + 7 + 8.5 + i * 17))
    }

    // ---------- bucle ----------
    let raf, last = performance.now()
    const loop = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now
      S.t += dt
      const t = S.t
      const secLeft = Math.max(0, TIME - t)
      if (Math.ceil(secLeft) !== lastSec && !S.done) { lastSec = Math.ceil(secLeft); setLeft(secLeft) }

      // jefe: entrada y vaivén
      const amp = (W - bw) / 2 - 6
      const tx = W / 2 + Math.sin(t * (0.55 + S.phase * 0.12) * (S.rage ? 1.35 : 1)) * amp * (0.55 + S.phase * 0.15)
      const ty = baseY + Math.sin(t * 1.7) * 6
      if (t < 2.6) { B.y = -bh + (baseY + bh) * Math.min(1, t / 2.2); B.x = W / 2 } else if (!S.won) { B.x += (tx - B.x) * Math.min(1, dt * 3); B.y += (ty - B.y) * Math.min(1, dt * 3) }
      if (t > 0.6 && t < 0.7 && !S.sayText) say(SAY.intro, 2.8)

      if (!S.done) {
        // fases por tiempo (para que todo el mundo vea las tres)
        if (S.phase === 0 && t >= PHASES[1].t) enterPhase(1)
        else if (S.phase === 1 && t >= PHASES[2].t) enterPhase(2)
        if (t >= S.nextAttack && t > S.bossInv - 0.4) nextAttack()
        for (let i = queue.length - 1; i >= 0; i--) if (queue[i].at <= t) { const q = queue[i]; queue.splice(i, 1); q.fn() }

        // racha
        const since = t - S.lastHit
        S.mult = since >= 50 ? 3 : since >= 35 ? 2.5 : since >= 20 ? 2 : since >= 10 ? 1.5 : 1

        // piñita
        P.x += (P.tx - P.x) * Math.min(1, dt * 16); P.y += (P.ty - P.y) * Math.min(1, dt * 16)
        if (t > 2.6 && t >= nextShot) {
          const cof = S.coffee > t
          nextShot = t + (cof ? 0.12 : 0.14)
          for (const o of cof ? [-0.16, 0, 0.16] : [0]) shots.push({ x: P.x + o * 30, y: P.y - 30, vx: Math.sin(o) * 560 * sp, vy: -Math.cos(o) * 560 * sp, gold: cof })
        }
      }

      for (let i = shots.length - 1; i >= 0; i--) {
        const s = shots[i]; s.x += s.vx * dt; s.y += s.vy * dt
        if (s.y < -10 || s.x < -10 || s.x > W + 10) { shots.splice(i, 1); continue }
        const dx = (s.x - B.x) / (bw * 0.4), dy = (s.y - B.y) / (bh * 0.45)
        if (!S.done && dx * dx + dy * dy < 1) {
          shots.splice(i, 1)
          if (t < S.bossInv) { burst(s.x, s.y, ['#9fb8d8'], 2, 0.4); continue }
          bossHit(s.x, s.y)
        }
      }
      for (let i = bullets.length - 1; i >= 0; i--) {
        const b = bullets[i]
        if (b.ay) b.vy += b.ay * dt
        b.x += b.vx * dt; b.y += b.vy * dt; b.rot += b.vr * dt
        if (b.kind === 'book' && (b.x < 18 || b.x > W - 18)) { b.vx = -b.vx; b.x = clamp(b.x, 18, W - 18) }
        if (b.y > H + 30 || b.y < -60 || b.x < -40 || b.x > W + 40) { bullets.splice(i, 1); continue }
        if (Math.hypot(b.x - P.x, b.y - (P.y + 4)) < b.r + PR * 0.8) { bullets.splice(i, 1); playerHit() }
      }
      for (let i = beams.length - 1; i >= 0; i--) { const b = beams[i]; if (t > b.end) { beams.splice(i, 1); continue } if (t >= b.warn && Math.abs(P.x - b.x) < b.w / 2 + PR * 0.4) playerHit() }
      for (let i = walls.length - 1; i >= 0; i--) {
        const w = walls[i]; w.y += w.vy * dt
        if (w.y > H + 20) { walls.splice(i, 1); continue }
        if (Math.abs(P.y + 4 - w.y) < 6 + PR && Math.abs(P.x - w.gx) > w.gw / 2 - PR * 0.6) playerHit()
      }
      for (let i = zones.length - 1; i >= 0; i--) {
        const z = zones[i]; if (t > z.end) { zones.splice(i, 1); continue }
        if (t >= z.warn) { if (!z.zapped) { z.zapped = true; synth.noise(0.3, 0.3, 8000, 400); S.shake = Math.max(S.shake, 6) } if (Math.hypot(P.x - z.x, P.y + 4 - z.y) < z.r) playerHit() }
      }
      for (let i = drops.length - 1; i >= 0; i--) {
        const d = drops[i]; d.vy = Math.min(d.vy + 160 * dt, 110 * sp); d.x = clamp(d.x + d.vx * dt, 20, W - 20); d.y += d.vy * dt
        if (d.y > H + 20) { drops.splice(i, 1); continue }
        if (!S.done && Math.hypot(d.x - P.x, d.y - P.y) < 34) {
          drops.splice(i, 1); sfx.star()
          if (d.kind === 'coffee') { S.coffee = t + 8; float(P.x, P.y - 44, '☕ ¡Café! Triple disparo', '#ffd28a') }
          if (d.kind === 'shield') { S.shield = true; float(P.x, P.y - 44, '🛡️ Escudo', '#7fd3ff') }
          if (d.kind === 'gift') { const p = Math.round(300 * S.mult); S.score += p; S.gifts++; float(P.x, P.y - 44, `🎁 +${p}`) }
        }
      }

      // pintar
      ctx.save()
      if (S.shake > 0.3) { ctx.translate((fx.next() - 0.5) * S.shake, (fx.next() - 0.5) * S.shake); S.shake *= Math.pow(0.02, dt) }
      drawBg(dt)
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
      drawHazards()
      drawBoss()
      for (const s of shots) { ctx.fillStyle = s.gold ? '#ffd28a' : '#fff'; ctx.beginPath(); ctx.arc(s.x, s.y, 5, 0, 6.28); ctx.fill(); ctx.fillStyle = 'rgba(160,200,255,.5)'; ctx.beginPath(); ctx.arc(s.x + 1.5, s.y + 1.5, 2.5, 0, 6.28); ctx.fill() }
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
      for (const b of bullets) drawBullet(b)
      for (const d of drops) {
        ctx.fillStyle = { coffee: 'rgba(255,190,80,.35)', shield: 'rgba(127,211,255,.35)', gift: 'rgba(255,224,102,.35)' }[d.kind]
        ctx.beginPath(); ctx.arc(d.x, d.y, 20 + Math.sin(t * 8) * 2, 0, 6.28); ctx.fill()
        ctx.font = '24px system-ui'; ctx.fillText({ coffee: '☕', shield: '🛡️', gift: '🎁' }[d.kind], d.x, d.y + 1)
      }
      drawPlayer()
      drawHint()
      for (let i = parts.length - 1; i >= 0; i--) {
        const q = parts[i], a = (t - q.at) / q.life
        if (a > 1) { parts.splice(i, 1); continue }
        ctx.globalAlpha = 1 - a; ctx.fillStyle = q.c; ctx.beginPath(); ctx.arc(q.x + q.vx * (t - q.at), q.y + q.vy * (t - q.at) + 120 * (t - q.at) ** 2, q.r, 0, 6.28); ctx.fill()
      }
      ctx.globalAlpha = 1
      for (let i = floats.length - 1; i >= 0; i--) {
        const f = floats[i], a = (t - f.at) / 1.1
        if (a > 1) { floats.splice(i, 1); continue }
        ctx.globalAlpha = 1 - a * a; ctx.font = `900 ${f.size}px system-ui`; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.fillStyle = f.col
        ctx.strokeText(f.txt, f.x, f.y - a * 36); ctx.fillText(f.txt, f.x, f.y - a * 36)
      }
      ctx.globalAlpha = 1
      ctx.restore()
      drawBossBar()
      drawSpeech()
      if (S.flash > 0) { ctx.fillStyle = `rgba(255,255,255,${Math.min(0.8, S.flash)})`; ctx.fillRect(0, 0, W, H); S.flash -= dt * 1.6 }

      const h = `${Math.round(S.score)}|${S.mult}`
      if (h !== lastHud) { lastHud = h; setHud({ score: S.score, mult: S.mult }) }

      if (!S.done && t >= TIME) timeUp()
      if (S.done && t >= S.endAt) {
        const rows = [
          ['💥 Daño a ' + boss, `${S.dmg} / ${HP}`],
          ['🤕 Golpes recibidos', S.hits],
          ['🛡️ Fases sin un rasguño', S.noHit],
          ['🎁 Regalos', S.gifts],
          S.won ? ['👑 Bonus por derrotarlo', `+${S.bonus}`] : ['😈 Vida que le queda', `${Math.ceil((S.hp / HP) * 100)}%`],
        ]
        setEnd({ total: Math.round(S.score), rows, won: S.won })
        return
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(raf); music.stop(); clearTimeout(b0)
      cv.removeEventListener('pointerdown', onDown); cv.removeEventListener('pointermove', onMove)
      cv.removeEventListener('pointerup', onUp); cv.removeEventListener('pointercancel', onUp)
    }
  }, [started])

  if (!started) return (
    <Ready title={theme.gameName || 'El examen final de Miguel'} icon={theme.icon || '👑'} variant="aurora" onGo={() => setStarted(true)}>
      <p>Último examen del año: derrota a <b>{boss}, el putísimo amo</b>: profe de informática, opositor con plaza e ingeniero biomédico.</p>
      <p><b>Arrastra el dedo</b> por cualquier parte para mover la piñita. Dispara sola. Solo te daña si te tocan el <b>puntito</b> del centro.</p>
      <p>Coge ☕ café (triple disparo), 🛡️ escudo y 🎁 regalos. Sin recibir golpes, la racha sube hasta <b>x3</b>.</p>
      <p><b>3 fases · 2:50 min.</b> Si lo tumbas antes, bonus por cada segundo que sobre.</p>
    </Ready>
  )
  return (
    <div className="pt-wrap jf-wrap">
      <div className="pt-hud"><HUD left={end ? 0 : left} total={TIME} score={hud.score} extra={<span className={`pill ${hud.mult > 1 ? 'fire' : ''}`}>🔥 x{hud.mult}</span>} /></div>
      <canvas ref={canvasRef} className="pt-canvas" />
      {banner && !end && <div className="phase-banner" key={banner.i}><small>{banner.i < 3 ? `FASE ${banner.i + 1}/3` : 'ÚLTIMO ESFUERZO'}</small>{banner.name}<span>{banner.desc}</span></div>}
      {end && <Summary title={end.won ? `¡Has derrotado a ${boss}! 👑` : `${boss} sigue en pie 😈`} rows={end.rows} total={end.total} onDone={() => onFinish(end.total)} />}
    </div>
  )
}
