import { useEffect, useRef, useState } from 'react'
import { makeRng } from './rng'
import { Ready, HUD, Summary } from './common'
import { sfx, audioCtx } from './sfx'
import { sound, NOCHE_DE_PAZ } from './sound'
import * as A from './paritorioArt'
import { pic } from './portadaArt'

// El paritorio de Cristina (matrona, fan de Disney). 175 s en 3 fases + sorpresa final.
// Arriba, la sala de partos: cuando la curva del monitor pasa la línea, TOCA para empujar (justo en el pico = perfecto).
// Si empujas sin contracción, -30 y se pierde la racha. Cuando nace, el bebé va al carrito con su pulsera.
// Abajo, el nido: arrastra (o toca y toca) cada bebé a SU incubadora. Equivocarse -80.
//  F1 (0-55 s): manda el COLOR de la pulsera.
//  F2 (55-115 s): manda el NOMBRE de la mamá (el color ya no vale: es una trampa). Contracciones falsas, gemelos y papás nerviosos en la puerta.
//  F3 (100-146 s): prematuros (< 2,5 kg) a la TÉRMICA y amarillitos a la LUZ AZUL, sea cual sea el nombre. Nombres parecidos.
//    A los 1:52 Paula se pone de parto: Mario llega cuadrándose, nace Leo (incubadora dorada) y Mario se desmaya.
//  Final (146-185 s), Noche de paz en Belén: la sala se vuelve el portal, María da a luz con aros dorados (sin falsas),
//    el Niño Jesús va al pesebre y luego se le arrulla: cada aro acertado sobre la estrella toca una nota de «Noche de paz».
const TIME = 185
const P2 = 48000, P3 = 92000, PAULA = 110000, BELEN = 146000
const PHASES = [
  { at: 0, name: 'Primeros partos', desc: 'Cada bebé a la incubadora de SU COLOR' },
  { at: P2, name: '¡Manda el nombre!', desc: 'Ahora el color no cuenta: mira el NOMBRE' },
  { at: P3, name: 'Guardia de Navidad', desc: '🔥 < 2,5 kg a la térmica · 💡 amarillitos a la luz' },
  { at: BELEN, tag: 'FINAL', name: 'Noche de paz en Belén ⭐', desc: 'Esta noche nace alguien muy especial' },
]
const phaseAt = (t) => (t < P2 ? 0 : t < P3 ? 1 : t < BELEN ? 2 : 3)
const MARIA_LOOK = { hair: '#5a3420', style: 'long', acc: ['veil'], gown: '#efe4cc', sheet: '#f1e3c0', straw: true }
const JOSE = { body: '#8a5a34', robe: true, staff: true, sash: '#c9a36a', head: { hair: '#4a3020', style: 'short', acc: ['beard', 'headcloth'] } }
const MARIO = { body: '#4f6b34', flag: true, head: { hair: '#4a3220', style: 'short', acc: ['army'] } }
const MARIO_SAYS = ['¡Respira, cariño! ¡Uno, dos!', '¡Firmes, Leo, que ya llegas!', '¡Ánimo, mi capitana! 🇪🇸']
const PAULA_SAYS = ['PUSH? I\'m pushing, darling!', 'Mario, shut up! 😤', 'Breathe… breathe…']

const PALETTE = ['#e63946', '#ff8c1a', '#f4c430', '#2fbf71', '#8e5be8', '#16b5c9']
// Mamás con guiño Disney (por Cristina)
const MOMS = {
  Ariel: { hair: '#d8322a', style: 'long', acc: ['shell'] },
  Aurora: { hair: '#f2c94c', style: 'long', acc: ['tiara'] },
  Bella: { hair: '#7a4a28', style: 'bun', acc: ['bow'] },
  Belle: { hair: '#8a5a30', style: 'long', acc: ['bow'] },
  Jasmín: { hair: '#1d1626', style: 'pony', acc: ['band'], skin: '#e3b07e' },
  Mulán: { hair: '#15121a', style: 'bun', acc: ['flower'] },
  Tiana: { hair: '#2a1a14', style: 'curly', acc: ['lily'], skin: '#b07a52' },
  Elsa: { hair: '#f1ecd9', style: 'braid', acc: ['snow'] },
  Ella: { hair: '#e8c46a', style: 'bob', acc: ['bowpink'] },
  Anna: { hair: '#b5562b', style: 'braid', acc: [] },
  Ana: { hair: '#6b3d22', style: 'bob', acc: ['flower'] },
  Blanca: { hair: '#121018', style: 'bob', acc: ['bowred'] },
  Mérida: { hair: '#e2672a', style: 'curly', acc: [] },
  Moana: { hair: '#241812', style: 'long', acc: ['flowerred'], skin: '#c88a5a' },
}
const NAMES = ['Ariel', 'Aurora', 'Bella', 'Jasmín', 'Mulán', 'Tiana', 'Elsa', 'Anna', 'Blanca', 'Mérida', 'Moana']
const SIMILAR = { Anna: 'Ana', Ana: 'Anna', Elsa: 'Ella', Ella: 'Elsa', Bella: 'Belle', Belle: 'Bella' }
const PAULA_LOOK = { hair: '#2a1710', style: 'wavy' }
const DADS = [
  { name: 'Pablo', hair: '#2a1a14', style: 'short', acc: ['cig'], line: '¿Puedo fumar aquí?' },
  { name: 'Antonio', hair: '#3b2618', style: 'short', acc: ['helmet'], line: '¿Apago algo?' },
  { name: 'Michel', hair: '#2a1a14', style: 'short', acc: ['mustache'], line: 'En 1789 esto era en casa' },
  { name: 'Alvarito', hair: '#3b2618', style: 'short', acc: ['cirio'], line: '¿Esto es la Madrugá?' },
  { name: 'Miguel', face: 'miguel', acc: [], line: '¿Probáis a reiniciarla?' },
]
const SAY = {
  perfect: ['¡Eso es, empuja!', '¡Muy bien, cariño!', '¡Así, así!', '¡Perfecto!'],
  off: ['¡Ahora no, respira!', '¡Espera a la contracción!', '¡Respira, respira! 🌬️'],
  born: ['¡Bienvenido al mundo!', '¡Qué cosita más bonita!', '¡Hakuna matata! 🦁', '¡Bibidi babidi bu! ✨', '¡Hasta el infinito y más allá!', '¡Es un tesoro! 💖'],
  wrong: ['¡Ese no es su sitio!', '¡Mira bien la pulsera!', '¡Que me los cambias!'],
  cry: ['¡Que lloran! ¡A la incubadora!', '¡Esos bebés, que se enfrían!'],
  wait: ['¡Libera una incubadora!', 'Coloca a los bebés, que no caben'],
}
const PUSH = { perfect: [40, 60], good: [30, 40], ok: [20, 20] }

// --- sonidos propios (respetan el silencio de sfx.js) ---
function osc(AC, f, d, type, v, f2, delay = 0, filter) {
  const t = AC.currentTime + delay, o = AC.createOscillator(), g = AC.createGain()
  o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d)
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + d)
  let node = o
  if (filter) { const b = AC.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = filter; b.Q.value = 1.4; o.connect(b); node = b }
  node.connect(g).connect(AC.destination); o.start(t); o.stop(t + d + 0.05)
  return o
}
const snd = {
  cry: () => { const AC = audioCtx(); if (!AC) return; try { for (let i = 0; i < 2; i++) { const o = osc(AC, 560, 0.42, 'sawtooth', 0.07, 420, i * 0.5, 1300); const l = AC.createOscillator(), lg = AC.createGain(); l.frequency.value = 7; lg.gain.value = 25; l.connect(lg).connect(o.frequency); l.start(AC.currentTime + i * 0.5); l.stop(AC.currentTime + i * 0.5 + 0.5) } } catch {} },
  push: () => { const AC = audioCtx(); if (!AC) return; try { osc(AC, 150, 0.22, 'sawtooth', 0.06, 95, 0, 600) } catch {} },
  beep: () => { const AC = audioCtx(); if (!AC) return; try { osc(AC, 990, 0.07, 'sine', 0.05) } catch {} },
  note: (f) => { const AC = audioCtx(); if (!AC) return; try { osc(AC, f, 1.4, 'sine', 0.16); osc(AC, f * 2, 0.8, 'sine', 0.04); osc(AC, f * 3, 0.4, 'triangle', 0.015) } catch {} },
}
// Nana de Brahms (1868, dominio público) para la caja de música
const C4 = 261.63, D4 = 293.66, E4 = 329.63, F4 = 349.23, G4 = 392, A4 = 440, B4 = 493.88, C5 = 523.25
const NANA = [
  [E4, 0.5], [E4, 0.5], [G4, 2], [E4, 0.5], [E4, 0.5], [G4, 2], [E4, 0.5], [G4, 0.5], [C5, 1], [B4, 1.5], [A4, 0.5], [A4, 1], [G4, 1],
  [D4, 0.5], [E4, 0.5], [F4, 1], [D4, 1], [D4, 0.5], [E4, 0.5], [F4, 2], [D4, 0.5], [F4, 0.5], [B4, 0.5], [A4, 0.5], [G4, 1], [B4, 1], [C5, 2],
  [C4, 0.5], [C4, 0.5], [C5, 2], [A4, 0.5], [F4, 0.5], [G4, 2], [E4, 0.5], [C4, 0.5], [F4, 1], [G4, 1], [A4, 1], [G4, 2],
  [C4, 0.5], [C4, 0.5], [C5, 2], [A4, 0.5], [F4, 0.5], [G4, 2], [E4, 0.5], [C4, 0.5], [F4, 1], [E4, 1], [D4, 1], [C4, 3], [0, 2],
]

const BELLY_BABY = { blanket: 'pink', band: '#fff', tuft: '#5a3a2a' }

const PORTADA = {
  bg: (g, w, h) => A.drawRoom(g, w, 0, h * 0.62, 0, 60),
  heroes: [
    { get src() { return pic('cristina', 150, 190, 4, (g) => A.drawCristina(g, 75, 72, 44, { now: 0, mood: 'cheer' })) }, h: 98, z: 2 },
    ...[['pink', -33], ['blue', 33]].map(([c, x], i) => ({ get src() { return pic('bebe' + i, 80, 100, 4, (g) => A.drawBaby(g, 40, 52, 1.5, { color: '#e0407a', blanket: c, name: '', girl: !i }, 0, {})) }, h: 48, x, z: 3 })),
  ],
  tint: ['#ffd1e2', '#c23a78'], time: '3 min', props: ['🍼', '💗', '🧸'],
}

export default function Paritorio({ seed, theme, onFinish }) {
  const canvasRef = useRef(null)
  const [started, setStarted] = useState(false)
  const [hud, setHud] = useState({ score: 0, born: 0, mult: 1 })
  const [banner, setBanner] = useState(null)
  const [end, setEnd] = useState(null)
  const [left, setLeft] = useState(TIME)
  const heroName = theme.heroName || 'Cristina'

  useEffect(() => {
    if (!started) return
    const cv = canvasRef.current
    const ctx = cv.getContext('2d', { alpha: false })
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    const W = cv.clientWidth, H = cv.clientHeight
    cv.width = W * dpr; cv.height = H * dpr; ctx.scale(dpr, dpr)

    // ---------- distribución ----------
    const topY = 54
    const split = Math.round(topY + (H - topY) * 0.52)
    const roomTop = topY + 2, floorY = split - 12
    const roomH = floorY - roomTop
    const bed = { x: W * 0.05, w: W * 0.58, h: Math.min(roomH * 0.58, W * 0.34) }
    bed.y = floorY - bed.h
    const cr = Math.max(15, Math.min(24, roomH * 0.15))
    const cris = { x: W * 0.765, y: floorY - cr * 2.45, r: cr }
    const door = { w: Math.min(40, W * 0.1), h: roomH * 0.72 }
    door.x = W - door.w - 6; door.y = floorY - door.h
    const incH = Math.round(Math.max(84, Math.min(150, H - split - 96)))
    const incTop = H - incH - 6
    const cartY = Math.round(Math.max(split + 30, incTop - 80))
    const momHead = () => ({ x: bed.x + bed.w * 0.2, y: bed.y + bed.h * 0.3, r: Math.min(bed.h * 0.22, bed.w * 0.12) })
    const mh0 = momHead()
    const belly = { x: mh0.x + mh0.r * 2.25, y: mh0.y - mh0.r * 0.15, r: Math.max(18, mh0.r * 0.85) }
    const mini = { w: Math.min(80, W * 0.21), h: 44 }
    const starPos = { x: W * 0.8, y: roomTop + 40, r: 18 }
    const pr = cr * 0.86, door2 = () => ({ x: door.x + door.w / 2 - 4, y: floorY - pr * 2.55 })
    mini.x = door.x - mini.w - 10; mini.y = roomTop + 16

    // ---------- estado ----------
    const rng = makeRng(seed)          // contracciones
    const rm = makeRng(seed + 1000)    // mamás y bebés
    const rsl = makeRng(seed + 2000)   // incubadoras
    const rd = makeRng(seed + 3000)    // papás
    const S = { score: 0, streak: 0, mult: 1, born: 0, placed: 0, wrong: 0, offs: 0, perfect: 0, dads: 0, faints: 0, cry: 0, leo: false, done: false }
    const contr = []
    let nextPeak = 1600
    let mom = null, waitMomAt = 700, momN = 0, waitSaid = 0
    const babies = []
    let slots = []
    let dad = null, nextDad = P2 + 7000, dadN = Math.floor(rd.next() * DADS.length)
    let paula = null, phase = 0, mario = null, maria = null, stableAt = null, lullaby = null, noteI = 0, starGlow = 0
    let cris_ = null, momB = null, dadB = null
    const floats = [], parts = [], altas = []
    let drag = null, sel = null, uid = 1, lastCry = 0, cryTick = 0, lastBeep = 0, cheerUntil = 0, angryUntil = 0
    // ?bot=1&skip=N (solo pruebas): empieza la partida en el segundo N
    const skip = /[?&]bot=1/.test(location.search) ? +(new URLSearchParams(location.search).get('skip') || 0) : 0
    const t0 = performance.now() - skip * 1000
    const clock = () => performance.now() - t0

    const push = () => setHud({ score: S.score, born: S.born, mult: S.mult })
    const multOf = (st) => (st >= 22 ? 3 : st >= 14 ? 2.5 : st >= 8 ? 2 : st >= 3 ? 1.5 : 1)
    const good = () => { S.streak++; S.mult = multOf(S.streak) }
    const bad = () => { S.streak = 0; S.mult = 1 }
    const add = (n) => { S.score = Math.max(0, S.score + n) }
    const say = (who, arr, now, dur = 1500) => { const txt = Array.isArray(arr) ? arr[Math.floor(Math.random() * arr.length)] : arr; const old = who === 'c' ? cris_ : who === 'm' ? momB : dadB; const b = { txt, at: now, dur, prev: old && old.at <= now ? old : null }; if (who === 'c') cris_ = b; else if (who === 'm') momB = b; else dadB = b }
    const float = (x, y, txt, ok) => floats.push({ x, y, txt, ok, at: clock() })
    const burst = (x, y, cols, n = 12) => { const at = clock(); for (let k = 0; k < n; k++) parts.push({ x, y, vx: (Math.random() - 0.5) * 6, vy: -Math.random() * 5 - 1, at, c: cols[k % cols.length] }) }

    // ---------- incubadoras ----------
    // Son muebles fijos: el bebé se queda dormido dentro un rato y luego se va de alta con su mamá.
    // Entonces la placa cambia al nombre (o color) de la siguiente mamá.
    const STAY = [9000, 9000, 8000, 8000]
    const visibleNames = () => slots.filter(s => s.kind === 'name' && !s.leaveAt).map(s => s.name)
    function setLabel(s, kind) {
      s.kind = kind
      if (kind === 'color') {
        const used = slots.filter(o => o !== s && o.kind === 'color' && !o.leaveAt).map(o => o.color)
        const free = PALETTE.filter(c => !used.includes(c) && c !== s.color)
        s.color = free[Math.floor(rsl.next() * free.length)] || PALETTE[0]
      } else if (kind === 'name') {
        const vis = slots.filter(o => o !== s && o.kind === 'name' && !o.leaveAt).map(o => o.name)
        let pool = NAMES.filter(n => !vis.includes(n) && n !== s.name)
        if (phase === 2 && rsl.next() < 0.55) { const sim = vis.map(n => SIMILAR[n]).filter(n => n && !vis.includes(n)); if (sim.length) pool = sim }
        s.name = pool[Math.floor(rsl.next() * pool.length)]
        s.color = PALETTE[Math.floor(rsl.next() * PALETTE.length)]
      }
    }
    function newSlot(kind, now) {
      const s = { id: uid++, kind, arriveAt: now, need: 1, got: 0, occ: [], x: null }
      setLabel(s, kind)
      return s
    }
    for (let i = 0; i < 4; i++) { const s = newSlot('color', 0); s.arriveAt = -1000; slots.push(s) }
    const busy = (s) => (s.kind === 'name' || s.kind === 'color') && s.occ.length > 0
    const relabel = (s, now) => { s.id = uid++; s.got = 0; s.need = 1; s.res = false; setLabel(s, phase === 0 ? 'color' : 'name'); s.relabelAt = now }
    const slotW = () => Math.min(86, (W - 10) / slots.length - 5)
    function layoutSlots(now, dt) {
      const sw = slotW(), gap = 5, tot = slots.length * sw + (slots.length - 1) * gap
      slots.forEach((s, i) => {
        const tx = (W - tot) / 2 + i * (sw + gap)
        s.x = s.x == null ? tx : s.x + (tx - s.x) * Math.min(1, dt * 9)
        s.w = sw
        let off = 0
        if (s.leaveAt) { const a = Math.min(1, (now - s.leaveAt) / 450); off = a * a * (incH + 30) }
        else if (now - s.arriveAt < 450) { const a = (now - s.arriveAt) / 450; off = (1 - a) * (1 - a) * (incH + 30) }
        s.y = incTop + off
      })
    }
    function slotStep(now) {
      for (let i = 0; i < slots.length; i++) {
        const s = slots[i]
        if (s.leaveAt) { if (now - s.leaveAt > 450) { slots.splice(i, 1); i-- } continue }
        if (s.shake) s.shake = Math.max(0, s.shake - 0.05)
        // altas
        for (let k = 0; k < s.occ.length; k++) {
          const o = s.occ[k]
          if (now < o.until) continue
          s.occ.splice(k, 1); k--
          altas.push({ x: s.x + s.w / 2, y: s.y + incH * 0.3, b: o.b, at: now, mom: MOMS[o.b.name] || PAULA_LOOK })
          sfx.flip()
        }
        if ((s.kind === 'name' || s.kind === 'color') && !s.occ.length && s.got >= s.need && s.got > 0) {
          if (s.retire) s.leaveAt = now
          else relabel(s, now)
        }
      }
    }
    function onPhase(p, now) {
      phase = p
      if (p === 1) for (const s of slots) if (s.kind === 'color' && !s.res && !busy(s)) relabel(s, now)
      if (p === 2) {
        const free = slots.find(s => s.kind === 'name' && !s.res && !busy(s))
        const victim = free || slots.find(s => s.kind === 'name' || s.kind === 'color')
        if (victim) { victim.retire = true; if (victim === free) victim.leaveAt = now }
        for (const k of ['warm', 'light']) slots.splice(Math.floor(rsl.next() * (slots.length + 1)), 0, newSlot(k, now))
      }
      if (p === 3) { sound.stopMusic(); if (mario) mario.leaveAt = now }
    }

    // ---------- contracciones ----------
    function genContr(now) {
      while (nextPeak < now + 6500) {
        const ph = phaseAt(nextPeak)
        const fake = ph >= 1 && rng.next() < [0, 0.25, 0.26, 0][ph]
        const c = { peak: nextPeak, w: [430, 380, 340, 380][ph] * (0.85 + rng.next() * 0.3), amp: fake ? 0.36 + rng.next() * 0.12 : 0.78 + rng.next() * 0.22, fake }
        contr.push(c)
        nextPeak += [1750, 1500, 1200, 950][ph] + rng.next() * [650, 550, 450, 150][ph]
      }
      while (contr.length && contr[0].peak < now - 4000) contr.shift()
    }

    // ---------- mamás ----------
    function startMom(now) {
      const ph = phase
      if (ph === 3) {
        if (maria) return false
        maria = { at: now }; stableAt = now
        const mid = Math.floor(slots.length / 2)
        slots.splice(mid, 0, newSlot('manger', now))
        mom = { name: 'María', look: MARIA_LOOK, special: 'jesus', twins: false, need: 100, prog: 0, state: 'in', at: now, band: '#f4c430', maria: true, mode: 'name' }
        say('c', '¡Qué noche tan especial! ⭐', now + 300, 2000); say('m', 'Gracias por venir, Cristina 💙', now + 1800, 2000)
        say('d', 'Ya llega… ¡ya llega!', now + 900, 2000)
        return true
      }
      if (ph === 2 && now >= PAULA && !paula) {
        paula = { at: now }
        const s = newSlot('leo', now); slots.push(s)
        mom = { name: 'Paula', look: PAULA_LOOK, special: 'leo', twins: false, need: 120, prog: 0, state: 'in', at: now, band: '#f4c430', paula: true }
        if (!mario) mario = { at: now }
        setBanner({ i: 'P', tag: '¡SORPRESA!', name: '¡Paula se ha puesto de parto!', desc: '¡Que viene Leo! Y Mario, de los nervios' }); sfx.level()
        setTimeout(() => setBanner(b => (b && b.i === 'P' ? null : b)), 2600)
        say('m', PAULA_SAYS[0], now + 600, 2200); say('c', '¡Vamos, Paula, que es Leo!', now, 2000)
        return true
      }
      if (cartList().length >= 5) { if (now - waitSaid > 4000) { waitSaid = now; say('c', '¡El carrito está lleno!', now, 1600) } return false }
      const r = makeRng(seed + 5000 + momN * 17)
      const twins = ph >= 1 && r.next() < 0.22
      let special = null
      if (ph === 2) { const x = r.next(); special = x < 0.42 ? 'prem' : x < 0.82 ? 'jaund' : null }
      const kind = ph === 0 ? 'color' : 'name'
      let slot = null
      if (!special) {
        const cand = slots.filter(s => s.kind === kind && !s.res && !busy(s) && !s.leaveAt && !s.retire)
        if (!cand.length) {
          if (ph === 2) special = r.next() < 0.5 ? 'prem' : 'jaund'
          else { if (now - waitSaid > 4000) { waitSaid = now; say('c', SAY.wait, now, 1800) } return false }
        } else slot = cand[Math.floor(r.next() * cand.length)]
      }
      momN++
      let name, band
      if (slot) {
        slot.res = true; slot.need = twins ? 2 : 1; slot.got = 0
        if (kind === 'color') { band = slot.color; name = NAMES[Math.floor(r.next() * NAMES.length)] }
        else {
          name = slot.name
          // trampa: pulsera del color de otra incubadora
          const others = slots.filter(s => s !== slot && s.kind === 'name' && s.color !== slot.color)
          band = others.length && r.next() < 0.6 ? others[Math.floor(r.next() * others.length)].color : PALETTE[Math.floor(r.next() * PALETTE.length)]
        }
      } else {
        const vis = visibleNames()
        name = vis.length && r.next() < 0.6 ? vis[Math.floor(r.next() * vis.length)] : NAMES[Math.floor(r.next() * NAMES.length)]
        band = PALETTE[Math.floor(r.next() * PALETTE.length)]
      }
      mom = { mode: slot && kind === 'color' ? 'color' : ph === 1 ? 'name' : 'full', name, look: MOMS[name] || MOMS.Ariel, special, twins, need: twins ? 150 : 100, prog: 0, state: 'in', at: now, band, slotId: slot?.id, seedR: r }
      if (twins) say('m', '¿¡Cómo que dos!?', now + 300, 1500)
      return true
    }
    function birth(now) {
      mom.state = 'born'; mom.at = now; mom.mood = 'happy'
      const n = mom.twins ? 2 : 1
      const r = mom.seedR || makeRng(seed + 9)
      for (let k = 0; k < n; k++) {
        const prem = mom.special === 'prem'
        const kg = prem ? 1.5 + r.next() * 0.85 : 2.7 + r.next() * 1.2
        babies.push({
          id: uid++, state: 'fly', at: now + k * 220, fx: bed.x + bed.w * 0.86, fy: bed.y + bed.h * 0.25,
          x: bed.x + bed.w * 0.86, y: bed.y + bed.h * 0.25,
          name: mom.name, band: mom.band, special: mom.special, slotId: mom.slotId, mode: mom.special === 'leo' ? 'name' : mom.mode,
          kg: `${kg.toFixed(1).replace('.', ',')} kg`, blanket: mom.special === 'leo' ? 'blue' : mom.special === 'jesus' ? 'white' : r.next() < 0.5 ? 'pink' : 'blue',
          tuft: mom.look.hair, skin: mom.look.skin && mom.look.skin !== A.SKIN ? shade(mom.look.skin) : undefined,
        })
      }
      S.born += n
      const pts = mom.special === 'leo' || mom.special === 'jesus' ? 500 : n === 2 ? 300 : 150
      add(Math.round(pts * S.mult))
      float(bed.x + bed.w * 0.62, bed.y + bed.h * 0.55, `${mom.special === 'leo' ? '¡LEO! ' : mom.special === 'jesus' ? '⭐ ' : n === 2 ? '¡Gemelos! ' : ''}+${Math.round(pts * S.mult)}`, true)
      burst(bed.x + bed.w * 0.8, bed.y + bed.h * 0.3, ['#ff8fc7', '#ffe066', '#7fd3ff', '#fff'], 20)
      sfx.star(); setTimeout(snd.cry, 250)
      cheerUntil = now + 1400
      if (mom.special === 'leo') { S.leo = true; say('c', '¡Bienvenido, Leo! 💙', now, 2000); say('m', 'Oh my God… ¡qué bonito! 😍', now + 200, 2000); if (mario) { mario.faint = now; say('d', '', now, 1) } }
      else if (mom.special === 'jesus') {
        S.jesus = true; starGlow = 1
        setBanner({ i: 'J', tag: 'NOCHE DE PAZ', name: '¡Ha nacido el Niño Jesús! ⭐', desc: 'Llévalo al pesebre, con mucho cuidado' })
        setTimeout(() => setBanner(b => (b && b.i === 'J' ? null : b)), 2600)
        say('c', '¡Feliz Navidad! ⭐', now, 2200); say('m', 'Mi niño… 💙', now + 200, 2000); say('d', 'Se llamará Jesús.', now + 900, 2200)
      }
      else { say('c', SAY.born, now, 1500); say('m', n === 2 ? '¡Mis bebés! 😍' : '¡Mi bebé! 😍', now + 150, 1300) }
      push()
    }

    // ---------- carrito ----------
    const cartList = () => babies.filter(b => b.state === 'cart' || b.state === 'fly' || b.state === 'drag')
    function cartTarget(b) {
      const list = babies.filter(o => o.state === 'cart' || o.state === 'fly' || o.state === 'drag')
      const i = list.indexOf(b), n = Math.max(4, list.length)
      const sp = (W - 16) / n
      return { x: 8 + sp * (i + 0.5), y: cartY }
    }
    function place(b, s, now) {
      const ok = b.special === 'prem' ? s.kind === 'warm' : b.special === 'jaund' ? s.kind === 'light' : b.special === 'leo' ? s.kind === 'leo' : b.special === 'jesus' ? s.kind === 'manger' : s.id === b.slotId
      if (!ok) {
        bad(); S.wrong++; add(-80); s.bad = now; s.shake = 1; b.state = 'cart'
        float(s.x + s.w / 2, s.y - 10, '−80', false); sfx.bad(); angryUntil = now + 900
        const why = b.special === 'prem' ? '¡Pesa poquito! A la térmica 🔥' : b.special === 'jaund' ? '¡Está amarillito! A la luz 💡' : b.special === 'jesus' ? 'Él va al pesebre ⭐' : s.kind === 'manger' ? 'El pesebre es para el Niño Jesús ⭐' : SAY.wrong
        say('c', why, now, 1700)
        push(); return
      }
      good(); S.placed++; if (sel === b) sel = null
      const wait = now - (b.landed || now)
      const base = b.special === 'leo' || b.special === 'jesus' ? 300 : 100
      const pts = Math.round((base + Math.round(60 * Math.max(0, 1 - wait / 6000))) * S.mult)
      add(pts); float(s.x + s.w / 2, s.y - 10, `+${pts}${S.mult > 1 ? ` x${S.mult}` : ''}`, true)
      burst(s.x + s.w / 2, s.y + 20, b.special === 'leo' ? ['#ffe066', '#fff6a0', '#7fd3ff'] : ['#ff8fc7', '#7fd3ff', '#fff'], 14)
      b.state = 'in'
      s.occ.push({ b, at: now, until: s.kind === 'leo' || s.kind === 'manger' ? Infinity : now + STAY[phase] })
      if (s.kind === 'name' || s.kind === 'color') { s.got++; if (s.got >= s.need) s.res = false }
      if (s.kind === 'leo') say('c', '¡Leo, calentito! 👑', now, 1500)
      if (s.kind === 'manger') {
        lullaby = { at: now + 1200 }; S.jesusPlaced = true
        if (mom && mom.maria) mom.state = 'rest'
        say('c', '¡Vamos a cantarle una nana! 🎵', now, 2400)
        setBanner({ i: 'N', tag: '🎵 NANA', name: 'Haz brillar la estrella', desc: 'Toca cuando el aro dorado llegue: cada acierto es una nota' })
        setTimeout(() => setBanner(b => (b && b.i === 'N' ? null : b)), 2600)
      }
      if (S.placed % 4 === 0) say('c', ['¡Ahí, calentito!', '¡Qué bien se te da!', '¡Eres un hada madrina!'], now, 1300)
      b.special === 'leo' || b.special === 'jesus' ? sfx.star() : sfx.good()
      push()
    }

    // ---------- entrada ----------
    const pos = (e) => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top } }
    const hitBaby = (p) => { let best = null, bd = 34; for (const b of babies) { if (b.state !== 'cart') continue; const d = Math.hypot(p.x - b.x, p.y - (b.y + 4)); if (d < bd) { bd = d; best = b } } return best }
    const hitSlot = (p, pad = 8) => slots.find(s => !s.leaveAt && p.x >= s.x - pad / 2 && p.x <= s.x + s.w + pad / 2 && p.y >= s.y - 24 && p.y <= H)
    function doPush(now) {
      sound.unlock()
      if (lullaby && now >= lullaby.at) return doNote(now)
      if (!mom || mom.state !== 'labor') { sfx.tap(); return }
      let best = null, bd = 421
      for (const c of contr) { if (c.fake || c.hit) continue; const d = Math.abs(now - c.peak); if (d < bd) { bd = d; best = c } }
      const hx = belly.x, hy = belly.y - belly.r - 10
      if (best) {
        const g = bd <= 130 ? 'perfect' : bd <= 260 ? 'good' : 'ok'
        best.hit = g; best.hitAt = now; good()
        const [pr, pts] = PUSH[g]
        mom.prog += pr; add(Math.round(pts * S.mult))
        if (g === 'perfect') { S.perfect++; if (Math.random() < 0.45) say('c', SAY.perfect, now, 1000) }
        float(hx, hy, g === 'perfect' ? '¡PERFECTO!' : g === 'good' ? '¡Bien!' : 'Vale', true)
        burst(hx, hy + 20, g === 'perfect' ? ['#ffe066', '#fff'] : ['#7dffb0', '#fff'], g === 'perfect' ? 12 : 6)
        snd.push(); g === 'perfect' ? sfx.good() : sfx.flip()
        if (mom.prog >= mom.need) birth(now)
        push(); return
      }
      const used = contr.some(c => c.hit && Math.abs(now - c.peak) < 460)
      if (used) { say('c', '¡Una vez por contracción!', now, 900); sfx.tap(); return }
      const fake = contr.some(c => c.fake && Math.abs(now - c.peak) < 500)
      bad(); S.offs++; add(-30); angryUntil = now + 900
      float(hx, hy, '−30', false); sfx.bad()
      say('c', fake ? '¡Era una falsa! ✋ Las grises no' : SAY.off, now, 1300); say('m', mom.paula ? 'Not yet!! 😤' : '¡Que aún no! 😤', now, 1000)
      push()
    }
    // nana: cada aro acertado sobre la estrella toca la siguiente nota de «Noche de paz»
    function doNote(now) {
      let best = null, bd = 421
      for (const c of contr) { if (c.fake || c.hit || c.peak < lullaby.at) continue; const d = Math.abs(now - c.peak); if (d < bd) { bd = d; best = c } }
      const sx = starPos.x, sy = starPos.y
      if (!best) { bad(); add(-30); float(sx, sy + 30, '−30', false); sfx.tap(); say('c', 'Shhh… espera al aro 🎵', now, 1100); push(); return }
      const g = bd <= 130 ? 'perfect' : bd <= 260 ? 'good' : 'ok'
      best.hit = g; best.hitAt = now; good()
      const pts = Math.round({ perfect: 80, good: 50, ok: 25 }[g] * S.mult)
      add(pts); S.notes = (S.notes || 0) + 1; if (g === 'perfect') S.perfect++
      let [f] = NOCHE_DE_PAZ[noteI % NOCHE_DE_PAZ.length]; noteI++
      if (!f) { [f] = NOCHE_DE_PAZ[noteI % NOCHE_DE_PAZ.length]; noteI++ }
      snd.note(f)
      starGlow = Math.min(2.2, starGlow + 0.12)
      float(sx, sy + 34, g === 'perfect' ? `♪ +${pts}` : `♪ +${pts}`, true)
      burst(sx, sy, ['#ffe066', '#fff6c8', '#ffffff'], g === 'perfect' ? 14 : 7)
      push()
    }
    function onDown(e) {
      if (S.done) return
      const p = pos(e), now = clock()
      sound.unlock()
      if (p.y >= split - 4) {
        if (drag) return // ya lleva un bebé con otro dedo
        const b = hitBaby(p)
        if (b) { drag = { id: e.pointerId, b, sx: p.x, sy: p.y, moved: false }; b.state = 'drag'; b.x = p.x; b.y = p.y - 6; sfx.flip(); cv.setPointerCapture?.(e.pointerId); return }
        if (sel) { const s = hitSlot(p); if (s) { const b2 = sel; sel = null; place(b2, s, now); return } }
        sel = null; return
      }
      if (dad && !dad.out && !dad.faint) {
        const dx = door.x + door.w / 2, dy = door.y + door.h * 0.32
        if (Math.hypot(p.x - dx, p.y - dy) < door.w * 0.95) {
          dad.out = now; S.dads++; add(50); float(dx - 10, dy - 20, '+50', true); sfx.splash()
          say('c', `¡Fuera, ${dad.who.name}! 🚪`, now, 1300); dadB = null; return
        }
      }
      doPush(now)
    }
    function onMove(e) {
      if (!drag || e.pointerId !== drag.id) return
      const p = pos(e)
      if (Math.hypot(p.x - drag.sx, p.y - drag.sy) > 9) drag.moved = true
      drag.b.x = p.x; drag.b.y = p.y - 6
    }
    function onUp(e) {
      if (!drag || e.pointerId !== drag.id) return
      const p = pos(e), now = clock(), b = drag.b
      const moved = drag.moved; drag = null
      if (b.state !== 'drag') return
      b.state = 'cart'
      if (moved) { const s = hitSlot(p, 16); if (s) { sel = null; place(b, s, now) } }
      else sel = sel === b ? null : b
    }
    cv.addEventListener('pointerdown', onDown)
    cv.addEventListener('pointermove', onMove)
    cv.addEventListener('pointerup', onUp)
    cv.addEventListener('pointercancel', onUp)

    // pruebas automáticas (?bot=1)
    if (/[?&]bot=1/.test(location.search)) window.__pt = {
      get mom() { return mom }, get singing() { return !!(lullaby && clock() >= lullaby.at) }, get babies() { return babies }, get slots() { return slots }, contr, S, clock,
      push: () => doPush(clock()),
      place: (b, s) => place(b, s, clock()),
      shoo: () => { if (dad && !dad.out && !dad.faint) { dad.out = clock(); S.dads++; add(50) } },
    }

    sound.unlock(); sound.music(NANA, 104)

    // ---------- bucle ----------
    let raf, lastSec = TIME, last = 0
    const loop = () => {
      const now = clock(), dt = Math.min(0.05, (now - last) / 1000); last = now
      const secLeft = Math.max(0, TIME - now / 1000)
      if (Math.ceil(secLeft) !== lastSec) { lastSec = Math.ceil(secLeft); setLeft(secLeft) }
      const ph = phaseAt(now)
      while (phase < ph) onPhase(phase + 1, now)
      genContr(now)
      slotStep(now)
      layoutSlots(now, dt)

      // mamá
      if (!mom && now >= waitMomAt && !S.done) startMom(now)
      if (mom) {
        if (mom.state === 'in' && now - mom.at > 500) mom.state = 'labor'
        if (mom.state === 'born' && now - mom.at > 1400) { if (mom.maria) mom.state = 'rest'; else { mom = null; waitMomAt = now + 450 } }
      }
      const labor = mom && mom.state === 'labor'
      const singing = lullaby && now >= lullaby.at - 1200
      // pitido al empezar cada contracción y aviso si se pasa sin empujar
      for (const c of contr) {
        if ((!labor && !singing) || c.fake) continue
        if (singing) continue
        if (!c.beeped && now > c.peak - 300 && now < c.peak) { c.beeped = true; if (now - lastBeep > 400) { lastBeep = now; snd.beep() } }
        if (!c.hit && !c.missed && now > c.peak + 420) { c.missed = true; if (!cris_ || now - cris_.at > cris_.dur) say('c', '¡Toca cuando el aro llegue!', now, 1100) }
      }

      // papás nerviosos
      if (ph >= 1 && !paula && !mario && now < PAULA - 10000 && !dad && now >= nextDad && !S.done) { dad = { who: DADS[dadN++ % DADS.length], at: now, until: now + (ph === 2 ? 2900 : 3500) }; say('d', dad.who.line, now, 2600); sfx.go() }
      if (dad) {
        if (!dad.out && !dad.faint && now > dad.until) { dad.faint = now; S.faints++; add(-60); float(door.x, door.y + 10, '−60', false); sfx.boom(); say('c', `¡${dad.who.name} se ha desmayado! 😵`, now, 1500); dadB = null }
        if ((dad.out && now - dad.out > 500) || (dad.faint && now - dad.faint > 1800)) { dad = null; nextDad = now + 9500 + rd.next() * 6000 }
      }
      // Mario: llega cuadrándose, anima a Paula, se desmaya con Leo y se levanta orgulloso
      if (!mario && ph === 2 && now >= PAULA - 6000 && !S.done) { mario = { at: now }; say('d', '¡Capitán Mario, a sus órdenes! ¿Ha llegado Leo?', now, 2600); sfx.go() }
      if (mario && !mario.leaveAt && !S.done) {
        if (mom && mom.paula && mom.state === 'labor' && now - (mario.talk || 0) > 4200) {
          mario.talk = now; const k = (mario.k = (mario.k || 0) + 1)
          say('d', MARIO_SAYS[k % MARIO_SAYS.length], now, 1800)
          if (k % 2 === 0) say('m', PAULA_SAYS[1 + (k / 2) % 2], now + 1300, 1700)
        }
        if (mario.faint && !mario.up && now - mario.faint > 5000) { mario.up = now; say('d', '¡Ese es mi Leo! 🇪🇸', now, 2200); sfx.star() }
        if (mario.up && now - mario.up > 9000) mario.leaveAt = now
      }
      // bebés
      for (const b of babies) {
        if (b.state === 'fly') {
          const tg = cartTarget(b), a = (now - b.at) / 900
          if (a < 0) continue
          if (a >= 1) { b.state = 'cart'; b.landed = now; b.x = tg.x; b.y = tg.y; continue }
          const e = a * a * (3 - 2 * a)
          b.x = b.fx + (tg.x - b.fx) * e; b.y = b.fy + (tg.y - b.fy) * e - Math.sin(a * Math.PI) * 60
        } else if (b.state === 'cart') {
          const tg = cartTarget(b); b.x += (tg.x - b.x) * Math.min(1, dt * 12); b.y += (tg.y - b.y) * Math.min(1, dt * 12)
        }
      }
      const crying = babies.filter(b => (b.state === 'cart' || b.state === 'drag') && now - b.landed > 9000 && b.special !== 'jesus')
      if (crying.length && now - cryTick > 1000 && !S.done) {
        cryTick = now; const loss = 6 * crying.length; S.cry += loss; add(-loss); push()
        if (now - lastCry > 2600) { lastCry = now; snd.cry(); say('c', SAY.cry, now, 1300) }
      }

      // ---------- dibujo ----------
      const tg = ctx.createLinearGradient(0, 0, 0, topY)
      tg.addColorStop(0, '#5a2a5e'); tg.addColorStop(1, '#8a3f78'); ctx.fillStyle = tg; ctx.fillRect(0, 0, W, topY + 2)
      const stA = stableAt == null ? 0 : Math.min(1, (now - stableAt) / 1500)
      if (stA < 1) {
        A.drawRoom(ctx, W, topY, floorY, now, roomTop)
        A.drawMonitor(ctx, mini.x, mini.y, mini.w, mini.h, now, contr, 0.75, 4000, labor, true)
        A.drawDoor(ctx, door.x, door.y, door.w, door.h, !!dad || (mario && !mario.gone))
      }
      if (stA > 0) {
        ctx.save(); ctx.globalAlpha = stA; A.drawStable(ctx, W, topY, floorY, now, roomTop); ctx.restore()
        A.drawStar(ctx, starPos.x, starPos.y, 11 + starGlow * 2.5, now, 0.6 + starGlow * 0.45)
        const d2 = door2()
        ctx.save(); ctx.globalAlpha = stA; A.drawPerson(ctx, d2.x, d2.y, pr, { ...JOSE, now, head: { ...JOSE.head, eyes: S.jesus ? 'happy' : 'open', mouth: S.jesus ? 'big' : 'smile' } }); ctx.restore()
      }
      // Mario
      if (mario && !mario.gone) {
        const d2 = door2()
        if (mario.leaveAt && now - mario.leaveAt > 700) mario.gone = true
        else if (mario.faint && !mario.up) {
          const mx = cris.x - cris.r * 2.4, my = floorY - 3
          ctx.fillStyle = MARIO.body; A.rr(ctx, mx - pr * 2.3, my - pr * 0.55, pr * 2.2, pr * 0.9, pr * 0.4); ctx.fill()
          ctx.fillStyle = '#1d1d1d'; A.rr(ctx, mx - pr * 2.75, my - pr * 0.5, pr * 0.5, pr * 0.75, pr * 0.2); ctx.fill()
          A.drawHead(ctx, mx + pr * 0.4, my - pr * 0.5, pr * 0.8, { ...MARIO.head, acc: ['army', 'stars'], eyes: 'x', mouth: 'open', rot: 1.4, now })
        } else {
          const enter = Math.min(1, (now - mario.at) / 400), leave = mario.leaveAt ? Math.min(1, (now - mario.leaveAt) / 600) : 0
          const shake = mom && mom.paula && mom.state === 'labor' ? Math.sin(now / 45) * 1.5 : 0
          A.drawPerson(ctx, d2.x + (1 - enter) * 30 + leave * 60 + shake, d2.y, pr, { ...MARIO, now, salute: now - mario.at < 2600, wave: !!mario.up, head: { ...MARIO.head, eyes: mario.up ? 'happy' : 'wide', mouth: mario.up ? 'big' : 'open', sweat: !mario.up } })
        }
      }
      if (dad) {
        const dx = door.x + door.w / 2, dyy = door.y + door.h * 0.32, r = door.w * 0.42
        if (dad.faint) {
          A.drawHead(ctx, dx - 4, floorY - r * 0.6, r, { ...dad.who, eyes: 'x', mouth: 'open', rot: -1.3, acc: [...dad.who.acc, 'stars'], now })
        } else {
          const a = dad.out ? Math.min(1, (now - dad.out) / 400) : Math.min(1, (now - dad.at) / 250)
          const shake = Math.sin(now / 40) * (now > dad.until - 1000 ? 2.5 : 0.8)
          ctx.save(); ctx.globalAlpha = dad.out ? Math.max(0, 1 - a) : a
          const ox = dad.out ? a * 40 : (1 - a) * 20
          ctx.fillStyle = '#7fb0e0'; A.rr(ctx, dx - r * 0.9 + shake + ox, dyy + r * 0.8, r * 1.8, door.h * 0.5, r * 0.4); ctx.fill()
          A.drawHead(ctx, dx + shake + ox, dyy, r, { ...dad.who, eyes: dad.out ? 'squeeze' : 'wide', mouth: dad.out ? 'sad' : 'open', sweat: true, now })
          ctx.restore()
          if (!dad.out) { // cuenta atrás
            const f = Math.max(0, (dad.until - now) / (dad.until - dad.at))
            ctx.strokeStyle = f < 0.35 ? '#ff3b5c' : '#ffe066'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(dx, dyy, r * 1.35, -Math.PI / 2, -Math.PI / 2 + f * 6.283); ctx.stroke()
            ctx.fillStyle = '#fff'; ctx.font = 'bold 10px system-ui'; ctx.textAlign = 'center'; ctx.fillText('¡TOCA!', dx, dyy - r * 1.6)
          }
        }
      }
      // cama + mamá
      let effort = 0
      if (labor) effort = Math.max(0, Math.min(1, (A.contractionValue(contr, now) - 0.35) / 0.45))
      if (mom) {
        const a = mom.state === 'in' ? Math.min(1, (now - mom.at) / 500) : mom.state === 'born' && !mom.maria && now - mom.at > 1000 ? 1 - (now - mom.at - 1000) / 400 : 1
        // la cama se queda: solo aparece/desaparece la mamá
        if (a < 1) A.drawBed(ctx, bed.x, bed.y, bed.w, bed.h, mom.look.straw ? { straw: true, empty: true } : null, now, 0)
        ctx.save(); ctx.globalAlpha = Math.max(0, a)
        A.drawBed(ctx, bed.x, bed.y, bed.w, bed.h, { ...mom.look, mood: mom.mood || (now < angryUntil ? 'angry' : null), belly: mom.state === 'born' ? 0.2 : mom.twins ? 1.35 : 1, sheet: mom.paula ? '#e7f2ff' : null }, now, effort)
        ctx.restore()
      } else A.drawBed(ctx, bed.x, bed.y, bed.w, bed.h, null, now, 0)
      // cartel de la cama
      if (mom && mom.state !== 'born' && mom.state !== 'rest') {
        const sx = bed.x + bed.w * 0.56, sy = bed.y + bed.h * 0.72
        ctx.font = 'bold 11px system-ui'
        const txt = mom.paula ? '👑 PAULA' : mom.maria ? '⭐ MARÍA' : phase === 0 ? 'Mamá' : mom.name
        const tw = Math.max(46, ctx.measureText(txt).width + 22)
        ctx.fillStyle = '#fff'; ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = 1.2; A.rr(ctx, sx - tw / 2, sy - 16, tw, 18, 7); ctx.fill(); ctx.stroke()
        ctx.fillStyle = mom.band; ctx.beginPath(); ctx.arc(sx - tw / 2 + 9, sy - 7, 4.5, 0, 6.283); ctx.fill()
        ctx.fillStyle = '#2a2140'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, sx + 5, sy - 6.5)
        // progreso del parto
        const pw = bed.w * 0.5, px0 = bed.x + bed.w * 0.38, py0 = floorY + 2
        ctx.fillStyle = 'rgba(0,0,0,.2)'; A.rr(ctx, px0, py0, pw, 7, 3.5); ctx.fill()
        ctx.fillStyle = '#ff6fa8'; A.rr(ctx, px0, py0, pw * Math.min(1, mom.prog / mom.need), 7, 3.5); ctx.fill()
        for (let i = 0; i < (mom.twins ? 2 : 1); i++) A.drawBaby(ctx, px0 + pw + 10 + i * 13, py0 + 3, 0.34, BELLY_BABY, now, { awake: true })
      }
      // aros de contracción sobre la barriga: toca cuando el aro llega al círculo
      if (labor || singing) {
        const lead = [1400, 1200, 1000, 1100][phase]
        const gold = phase === 3
        const T = singing ? starPos : belly
        const near = contr.some(c => !c.fake && !c.hit && Math.abs(now - c.peak) <= 140 && (!singing || c.peak >= lullaby.at))
        ctx.save()
        if (!singing) {
          ctx.lineWidth = 3; ctx.strokeStyle = near ? '#3dff8f' : 'rgba(255,255,255,.95)'; ctx.fillStyle = near ? 'rgba(200,255,220,.85)' : 'rgba(255,255,255,.7)'
          if (near) { ctx.shadowColor = '#3dff8f'; ctx.shadowBlur = 18 }
          ctx.beginPath(); ctx.arc(T.x, T.y, T.r, 0, 6.283); ctx.fill(); ctx.stroke(); ctx.shadowBlur = 0
          A.drawBaby(ctx, T.x, T.y - (near ? 2 : 0), T.r / 34 * (near ? 1.12 : 1), gold ? { ...BELLY_BABY, blanket: 'white' } : BELLY_BABY, now, { awake: near, wiggle: near })
        } else {
          ctx.lineWidth = 2.5; ctx.strokeStyle = near ? '#3dff8f' : 'rgba(255,236,160,.9)'; ctx.setLineDash([4, 4])
          ctx.beginPath(); ctx.arc(T.x, T.y, T.r, 0, 6.283); ctx.stroke(); ctx.setLineDash([])
        }
        const belly_ = T
        for (const c of contr) {
          if (singing && c.peak < lullaby.at) continue
          const dtp = now - c.peak
          if (dtp < -lead || dtp > 320) continue
          if (c.hit) continue
          const a = dtp <= 0 ? 1 + dtp / lead : 1
          const R = dtp <= 0 ? belly_.r + (belly_.r * 2.3) * (1 - a) : belly_.r * (1 - dtp / 320 * 0.35)
          const al = dtp <= 0 ? Math.min(1, a * 2.5) : 1 - dtp / 320
          ctx.globalAlpha = Math.max(0, al)
          if (c.fake) { ctx.setLineDash([6, 5]); ctx.strokeStyle = '#9aa3b5'; ctx.lineWidth = 4 }
          else { ctx.setLineDash([]); ctx.strokeStyle = Math.abs(dtp) <= 140 ? '#3dff8f' : gold ? '#ffc43a' : '#ff2f7a'; ctx.lineWidth = 5 }
          ctx.beginPath(); ctx.arc(belly_.x, belly_.y, R, 0, 6.283); ctx.stroke()
          if (c.fake) { A.drawStop(ctx, belly_.x + R * 0.72, belly_.y - R * 0.72, 9) }
        }
        ctx.setLineDash([]); ctx.globalAlpha = 1
        // destellos de los empujones acertados
        for (const c of contr) {
          if (!c.hit || !c.hitAt || now - c.hitAt > 350) continue
          const a = (now - c.hitAt) / 350
          ctx.globalAlpha = 1 - a; ctx.strokeStyle = c.hit === 'perfect' ? '#ffe066' : '#3dff8f'; ctx.lineWidth = 4
          ctx.beginPath(); ctx.arc(belly_.x, belly_.y, belly_.r * (1 + a * 1.2), 0, 6.283); ctx.stroke()
        }
        ctx.globalAlpha = 1
        ctx.restore()
      }
      // Cristina
      A.drawCristina(ctx, cris.x, cris.y, cris.r, { now, mood: now < angryUntil ? 'angry' : now < cheerUntil ? 'cheer' : cris_ && now - cris_.at < cris_.dur ? 'talk' : 'idle', cheer: now < cheerUntil, jump: now < cheerUntil ? Math.abs(Math.sin(now / 120)) : 0 })
      ctx.fillStyle = '#fff'; ctx.font = 'bold 10px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
      ctx.strokeStyle = 'rgba(0,0,0,.45)'; ctx.lineWidth = 3; ctx.strokeText(heroName, cris.x, floorY + 6); ctx.fillText(heroName, cris.x, floorY + 6)

      // ---------- nido ----------
      const ng = ctx.createLinearGradient(0, split, 0, H); ng.addColorStop(0, '#fbe9f2'); ng.addColorStop(1, '#e3ecfb')
      ctx.fillStyle = ng; ctx.fillRect(0, split, W, H - split)
      ctx.fillStyle = 'rgba(255,150,190,.18)'; ctx.font = '12px system-ui'
      for (let k = 0; k < 14; k++) ctx.fillText(['★', '♥', '☁'][k % 3], (k * 53) % W + 10, split + 70 + ((k * 37) % Math.max(1, H - split - 80)))
      ctx.fillStyle = '#d2577f'; ctx.fillRect(0, split - 2, W, 3)
      ctx.fillStyle = 'rgba(210,87,127,.85)'; ctx.font = 'bold 9px system-ui'; ctx.textAlign = 'left'; ctx.textBaseline = 'top'
      ctx.fillText('NIDO 🍼', 6, split + 4)
      // carrito
      ctx.fillStyle = '#cfd8e6'; A.rr(ctx, 4, cartY + 20, W - 8, 8, 4); ctx.fill()
      ctx.fillStyle = '#8b97ad'; for (const x of [20, W - 20]) { ctx.beginPath(); ctx.arc(x, cartY + 32, 4, 0, 6.283); ctx.fill() }
      // incubadoras
      const dragging = drag && drag.moved ? drag.b : null
      const hov = dragging ? hitSlot({ x: dragging.x, y: dragging.y + 6 }, 16) : null
      for (const s of slots) if (s.x != null && s.y != null) A.drawSlot(ctx, s.x, s.y, s.w, incH, s, now, s === hov || (sel && !s.leaveAt))
      // bebés en el carrito / volando
      for (const b of babies) {
        if (b.state !== 'cart' && b.state !== 'fly') continue
        if (b.state === 'fly' && now < b.at) continue
        const cry = b.state === 'cart' && now - b.landed > 9000 && b.special !== 'jesus'
        if (b === sel) { ctx.fillStyle = 'rgba(255,224,102,.45)'; ctx.beginPath(); ctx.arc(b.x, b.y + 2, 30, 0, 6.283); ctx.fill() }
        A.drawBaby(ctx, b.x, b.y, 1, b, now, { cry, wiggle: cry, awake: b.state === 'fly', glow: b.special === 'leo' ? '#ffd34d' : null })
        if (b.state === 'cart') A.drawTag(ctx, b.x, b.y + 25, b, b.mode, (W - 16) / Math.max(4, cartList().length) - 4)
      }
      if (dragging) {
        A.drawBaby(ctx, dragging.x, dragging.y, 1.15, dragging, now, { awake: true })
        A.drawTag(ctx, dragging.x, dragging.y + 28, dragging, dragging.mode)
      }
      // pistas para la primera vez
      const hint = (txt, x, y) => {
        ctx.save(); ctx.globalAlpha = 0.75 + 0.25 * Math.sin(now / 180)
        ctx.font = 'bold 13px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
        const w = ctx.measureText(txt).width + 18
        ctx.fillStyle = 'rgba(42,33,64,.85)'; A.rr(ctx, x - w / 2, y - 12, w, 24, 12); ctx.fill()
        ctx.fillStyle = '#ffe066'; ctx.fillText(txt, x, y + 0.5); ctx.restore()
      }
      if (labor && momN <= 1 && now < 14000) hint('👆 Toca cuando el aro rosa llegue al círculo', W / 2, roomTop + 18)
      if (singing && now - lullaby.at < 6000) hint('🎵 Toca cuando el aro dorado llegue a la estrella', W / 2, starPos.y + 58)
      if (S.placed === 0 && babies.some(b => b.state === 'cart')) hint(sel ? '👇 Ahora toca su incubadora' : '👇 Arrástralo a la incubadora de su color', W / 2, incTop + incH * 0.3)
      // altas: el bebé se va con su mamá
      for (const al of altas) {
        const a = (now - al.at) / 1300; if (a > 1) continue
        ctx.save(); ctx.globalAlpha = a < 0.8 ? 1 : (1 - a) / 0.2
        const yy = al.y - a * 46
        A.drawHead(ctx, al.x - 13, yy - 4, 10, { ...al.mom, eyes: 'happy', mouth: 'big', now })
        A.drawBaby(ctx, al.x + 10, yy + 4, 0.5, al.b, now)
        ctx.font = 'bold 11px system-ui'; ctx.textAlign = 'center'; ctx.fillStyle = '#d2577f'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3
        ctx.strokeText('🏠 ¡De alta!', al.x, yy - 22); ctx.fillText('🏠 ¡De alta!', al.x, yy - 22)
        ctx.restore()
      }
      while (altas.length && now - altas[0].at > 1400) altas.shift()
      // partículas y textos
      for (const q of parts) {
        const a = (now - q.at) / 700; if (a > 1) continue
        ctx.globalAlpha = 1 - a; ctx.fillStyle = q.c
        ctx.beginPath(); ctx.arc(q.x + q.vx * a * 30, q.y + q.vy * a * 30 + a * a * 50, 3.2, 0, 6.283); ctx.fill()
      }
      ctx.globalAlpha = 1
      while (parts.length && now - parts[0].at > 800) parts.shift()
      ctx.font = 'bold 18px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
      for (const f of floats) {
        const a = (now - f.at) / 950; if (a > 1) continue
        ctx.globalAlpha = 1 - a; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,.55)'; ctx.fillStyle = f.ok ? '#ffe066' : '#ff6b6b'
        const fx = Math.max(60, Math.min(W - 60, f.x))
        ctx.strokeText(f.txt, fx, f.y - a * 36); ctx.fillText(f.txt, fx, f.y - a * 36)
      }
      ctx.globalAlpha = 1
      while (floats.length && now - floats[0].at > 1000) floats.shift()
      // bocadillos
      const bub = (b, x, y) => { if (b && now < b.at) b = b.prev; if (b && now >= b.at && now - b.at < b.dur) A.bubble(ctx, x, y, b.txt, W, Math.min(1, (b.dur - (now - b.at)) / 200)) }
      if (mom) { const mh = momHead(); bub(momB, mh.x + 10, mh.y - mh.r * 1.25) }
      bub(cris_, cris.x - 20, cris.y - cris.r * 1.25)
      if ((dad && !dad.out && !dad.faint) || (mario && !mario.gone && (!mario.faint || mario.up)) || stableAt != null) bub(dadB, door.x - 30, door.y - 6)
      const pk = labor && mom.prog < mom.need ? contr.find(c => !c.fake && !c.hit && Math.abs(now - c.peak) <= 260) : null
      if (pk) {
        ctx.save(); ctx.globalAlpha = Math.min(1, (260 - Math.abs(now - pk.peak)) / 90)
        ctx.font = 'bold 15px system-ui'; ctx.fillStyle = '#ff2f7a'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.textAlign = 'center'
        const ey = Math.max(roomTop + 12, belly.y - belly.r * 3.5)
        ctx.strokeText('¡EMPUJA!', belly.x, ey); ctx.fillText('¡EMPUJA!', belly.x, ey)
        ctx.restore()
      }

      if (secLeft <= 0 && !S.done) {
        S.done = true; sound.stopMusic()
        const waiting = babies.filter(b => b.state === 'cart' || b.state === 'fly' || b.state === 'drag').length
        const rows = [['👶 Bebés nacidos', S.born], ['🛏️ Bien colocados', S.placed], ['💪 Empujones perfectos', S.perfect], ['❌ Fallos', S.wrong + S.offs], ['🚪 Papás echados', S.dads]]
        if (S.leo) rows.push(['👑 Leo', '¡nació!'])
        if (S.jesusPlaced) rows.push(['⭐ Niño Jesús', 'en su pesebre'])
        if (S.notes) rows.push(['🎵 Notas de «Noche de paz»', S.notes])
        if (S.cry) rows.push(['😭 Llantos', `−${S.cry}`])
        if (waiting) rows.push(['🛒 Sin colocar', waiting])
        setEnd({ total: S.score, rows })
        return
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    const bt = PHASES.map((p, i) => setTimeout(() => { setBanner({ ...p, i, tag: `FASE ${i + 1}/3` }); if (i) sfx.level(); setTimeout(() => setBanner(b => (b && b.i === i ? null : b)), 2600) }, p.at))
    return () => {
      cancelAnimationFrame(raf); bt.forEach(clearTimeout); sound.stopMusic()
      cv.removeEventListener('pointerdown', onDown); cv.removeEventListener('pointermove', onMove); cv.removeEventListener('pointerup', onUp); cv.removeEventListener('pointercancel', onUp)
      if (window.__pt) delete window.__pt
    }
  }, [started])

  if (!started) return (
    <Ready title={theme.gameName || 'El paritorio de Cristina'} icon={theme.hero || '👩‍⚕️'} variant="night" music="deck" stay={false} cover={{ ...PORTADA, by: `El juego de ${heroName}` }} onGo={() => setStarted(true)}>
      <p>Navidad en el paritorio y {heroName} está de guardia. <b>Arriba:</b> en cada contracción un <b>aro rosa</b> se cierra sobre la barriga. <b>Toca la pantalla</b> (donde sea, arriba) justo cuando llegue al círculo. Los aros <b>grises</b> son falsas: no toques.</p>
      <p><b>Abajo:</b> arrastra cada bebé a <b>su incubadora</b>; se queda dormidito y luego se va de alta con su mamá. Primero manda el <b>color</b>, luego el <b>nombre</b>… y al final, los que pesan poco y los amarillitos tienen sitio especial.</p>
      <p>Equivocarte −80. Si se acumulan, lloran 😭. Y echa a los papás nerviosos de la puerta.</p>
      <p><b>3 fases y un final muy especial · 3 min.</b> Esta noche hay sorpresas de Navidad ⭐</p>
    </Ready>
  )
  return (
    <div className="pt-wrap">
      <div className="pt-hud"><HUD left={left} total={TIME} score={hud.score} extra={<span className={`pill ${hud.mult > 1 ? 'fire' : ''}`}>👶 {hud.born}{hud.mult > 1 ? ` · x${hud.mult}` : ''}</span>} /></div>
      <canvas ref={canvasRef} className="pt-canvas" />
      {banner && !end && <div className="phase-banner pt-banner" key={banner.i}><small>{banner.tag}</small>{banner.name}<span>{banner.desc}</span></div>}
      {end && <Summary rows={end.rows} total={end.total} title="¡Feliz Navidad! ⭐" onDone={() => onFinish(end.total)} />}
    </div>
  )
}

// piel de bebé un poco más clara que la de la mamá
function shade(hex) {
  const n = parseInt(hex.slice(1), 16)
  const f = (v) => Math.min(255, Math.round(v + (255 - v) * 0.2))
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`
}
