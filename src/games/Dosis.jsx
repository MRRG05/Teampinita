import { useEffect, useRef, useState } from 'react'
import { makeRng } from './rng'
import { Ready, HUD, Summary } from './common'
import { sfx } from './sfx'
import { patientSrc, andreaSrc, backdropSrc } from './dosisArt'
import { audio, beep, snore, scratch, click, makeRadio, STATIONS, GOOD } from './dosisMusic'
import './dosis.css'

// Dosis perfecta (juego de Andrea, anestesista en Barcelona). 150 s en 3 fases.
//  1) Guardia de Nochebuena (0-55 s): la aguja del medidor va y viene. Toca para inyectar cuando esté en la
//     zona verde de cada paciente (cada uno necesita una dosis distinta). Centro dorado = PERFECTA.
//     Poca dosis: el paciente se entera. Mucha: hiberna hasta Reyes. Si tardas, se va a por turrón.
//  2) Urgencias navideñas (55-105 s): aguja más rápida, zonas más estrechas, pacientes nerviosos (la zona se
//     mueve) y dosis dobles (sedante + analgésico).
//  3) ¡Operamos a Papá Noel! (105-150 s): mantén pulsado para subir la dosis y suelta para que baje.
//     Mantén la aguja en la zona (que se mueve) para que avance la operación.
// A la vez, la música del quirófano (dicen que los anestesistas están más pendientes de la música que de nada):
// de vez en cuando el cirujano pide otra emisora, se cuela reggaetón o se corta la música. Toca la radio hasta
// poner la que toca antes de que se acabe el tiempo (+60…140). Si no, −50 y el cirujano se pone nervioso 8 s
// (aguja más rápida en fases 1-2, zona más estrecha en la 3).
// Racha de aciertos: x1.5 (3), x2 (6), x2.5 (10), x3 (15).
const TIME = 150
const P2 = 55000, P3 = 105000
const PHASES = [
  { at: 0, name: 'Guardia de Nochebuena', desc: 'Toca cuando la aguja esté en verde 💉' },
  { at: P2, name: 'Urgencias navideñas', desc: 'Pacientes nerviosos y dosis dobles' },
  { at: P3, name: '¡Operamos a Papá Noel!', desc: 'Mantén pulsado para subir la dosis' },
]
const phaseAt = (t) => (t < P2 ? 0 : t < P3 ? 1 : 2)

// c = dosis que necesita (0 = despierto, 1 = hibernando)
const PATIENTS = {
  reno: { name: 'Rodolfo', line: 'Anginas: la nariz roja es de la fiebre', c: 0.5 },
  elfo: { name: 'El elfo Chispas', line: 'Resaca de ponche navideño', c: 0.4 },
  muneco: { name: 'Muñeco de nieve', line: 'Se derrite de los nervios', c: 0.3, nervous: true },
  antonio: { name: 'Antonio', line: 'Más fuerte que el vinagre', c: 0.85 },
  pablo: { name: 'Pablo', line: '«Espera, que salgo a fumarme uno»', c: 0.58, nervous: true },
  michel: { name: 'Michel', line: 'Quiere dormir sin soñar con el temario', c: 0.63 },
  mario: { name: 'Mario', line: 'El Capitán: «me duermo cuando yo lo ordene»', c: 0.75 },
  alvarito: { name: 'Alvarito', line: 'Rodilla de costalero en Semana Santa', c: 0.5 },
  miguel: { name: 'Miguel', line: 'Ingeniero biomédico: no se fía del monitor', c: 0.45, nervous: true },
  esther: { name: 'Esther', line: 'Jet lag: ya viene medio dormida', c: 0.18 },
  claudia: { name: 'Claudia', line: 'Se ríe hasta con la anestesia', c: 0.36, nervous: true },
  cunao: { name: 'El cuñado', line: '«Esto en mis tiempos se hacía mejor»', c: 0.67 },
}
const OPS = [
  { k: 'santa', name: 'Papá Noel', line: 'Lumbago de cargar el saco' },
  { k: 'reno', name: 'Rodolfo', line: 'Hay que cambiarle la bombilla de la nariz' },
  { k: 'elfo', name: 'El elfo Chispas', line: 'Se ha tragado un cascabel' },
  { k: 'muneco', name: 'Muñeco de nieve', line: 'Trasplante de zanahoria' },
  { k: 'santa', name: 'Papá Noel', line: 'Revisión antes de repartir' },
]
const OP_NEED = 7.5 // segundos en zona para terminar una operación

const doseName = (c) => (c < 0.28 ? 'BAJITA' : c < 0.44 ? 'SUAVE' : c < 0.6 ? 'NORMAL' : c < 0.76 ? 'FUERTE' : 'DE CABALLO 🐴')
const LINES = {
  perfect: ['Molt bé! Dosis perfecta ✨', 'Dorm bé, bonic 😴', '¡Como un bebé! 👶', 'Esto es arte, nene', 'Perfecte! 💉'],
  good: ['Bien dormidito 👌', 'Constantes estables', 'Así me gusta', 'Dulces sueños 💤'],
  meh: ['Justito justito…', 'Uff, por los pelos', 'Vale… pasa'],
  under: ['¡Que se entera! 😳', 'Ostres! ¡Está despierto!', '¡Más dosis, más!'],
  over: ['Ups… despierta en Reyes 🐻', 'Hibernando hasta enero', 'Se nos ha ido a Narnia 😅'],
  timeout: ['¡Se ha ido a por turrón! 🍫', '¡Que se escapa!', 'Se ha ido a la cena de empresa'],
  double: ['Ahora el analgésico 💊', '¡Segunda dosis!'],
  opIn: ['Así, estable 💚', 'Ni se entera 😴', 'Bisturí, por favor', 'Vamos bien'],
  opUnder: ['¡Que se despierta! ¡Pulsa!', '¡Más dosis!'],
  opOver: ['¡Suelta, suelta! 🐻', '¡Que se nos duerme del todo!'],
  opDone: ['¡Operación con éxito! 🎉', '¡Salvado para Navidad! 🎄'],
  musicOk: ['¡Temazo! 🎶', 'Así sí se opera 🕺', 'Esto ya es otra cosa 🎶'],
  musicKo: ['¡Sin música no trabajo! 😤', 'El cirujano se ha mosqueado…'],
}
const ASKS = {
  villancicos: '🩺 «¡Que es Navidad! Villancicos»',
  rumba: '🩺 «Rumba catalana, que estamos en Barcelona»',
  sevillanas: '🩺 «¡Unas sevillanas, que hay gente de Sevilla!»',
  disney: '🩺 «Pon Disney, que me relaja»',
}
const MUSIC_TIME = 6500

// ---------- medidor ----------
function drawGauge(ctx, W, H, g) {
  ctx.clearRect(0, 0, W, H)
  const cx = W / 2, R = Math.min(W * 0.44, H * 0.86), cy = H - 12, band = Math.max(18, R * 0.2)
  const ang = (p) => Math.PI + p * Math.PI
  const arc = (a, b, col, w = band) => { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(cx, cy, R - band / 2, ang(Math.max(0, a)), ang(Math.min(1, b))); ctx.stroke() }
  // fondo del dial
  ctx.fillStyle = 'rgba(8,22,28,.82)'; ctx.beginPath(); ctx.arc(cx, cy, R + 8, Math.PI, 0); ctx.closePath(); ctx.fill()
  ctx.lineCap = 'butt'
  const grd = ctx.createLinearGradient(cx - R, 0, cx + R, 0)
  grd.addColorStop(0, '#ff9a3c'); grd.addColorStop(0.5, '#6b5bd6'); grd.addColorStop(1, '#3b2a8a')
  arc(0, 1, grd)
  // marcas
  ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 2
  for (let i = 0; i <= 10; i++) { const a = ang(i / 10); ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * (R - band - 2), cy + Math.sin(a) * (R - band - 2)); ctx.lineTo(cx + Math.cos(a) * (R - band - (i % 5 ? 8 : 14)), cy + Math.sin(a) * (R - band - (i % 5 ? 8 : 14))); ctx.stroke() }
  // zona objetivo
  if (g.zone) {
    const { c, w } = g.zone
    arc(c - w * 1.7, c + w * 1.7, '#f4c430')
    arc(c - w, c + w, '#2fd27a')
    arc(c - w * 0.3, c + w * 0.3, '#fff3a0')
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, R - band / 2, ang(c - w), ang(c + w)); ctx.stroke()
    if (g.zone2) { ctx.globalAlpha = 0.5; arc(g.zone2 - w, g.zone2 + w, '#2fd27a'); ctx.globalAlpha = 1; ctx.setLineDash([4, 4]); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, R - band / 2, ang(g.zone2 - w), ang(g.zone2 + w)); ctx.stroke(); ctx.setLineDash([]) }
  }
  // extremos
  ctx.font = `${Math.round(band * 0.95)}px system-ui`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
  ctx.fillText('😳', cx - R + band / 2, cy - band * 0.95)
  ctx.fillText('🐻', cx + R - band / 2, cy - band * 0.95)
  ctx.font = `900 ${Math.max(9, Math.round(R * 0.07))}px system-ui`; ctx.fillStyle = 'rgba(255,255,255,.7)'
  ctx.fillText('DESPIERTO', cx - R + band * 1.2, cy - 4)
  ctx.fillText('HIBERNA', cx + R - band * 1.2, cy - 4)
  // electrocardiograma dentro del dial (fase 3)
  if (g.ecg) {
    const ew = R * 0.9, eh = R * 0.3, ex = cx - ew / 2, ey = cy - R * 0.62
    ctx.strokeStyle = g.ecg.col; ctx.lineWidth = 2.2; ctx.lineJoin = 'round'; ctx.beginPath()
    g.ecg.pts.forEach((v, i) => { const x = ex + (i / (g.ecg.pts.length - 1)) * ew, y = ey + eh / 2 - v * eh / 2; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y) })
    ctx.stroke()
    ctx.fillStyle = g.ecg.col; ctx.font = `900 ${Math.round(R * 0.13)}px system-ui`
    ctx.fillText(`♥ ${g.ecg.hr}`, cx, cy - R * 0.3)
  }
  // aguja (una jeringa)
  const a = ang(g.p), len = R - 6
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(a)
  ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 6
  ctx.fillStyle = '#e8f6ff'; ctx.strokeStyle = '#6aa9d0'; ctx.lineWidth = 2
  const bx = len * 0.28, bl = len * 0.5, bh = Math.max(9, R * 0.075)
  ctx.beginPath(); ctx.rect(bx, -bh / 2, bl, bh); ctx.fill(); ctx.stroke()
  ctx.shadowBlur = 0
  ctx.fillStyle = g.p < 0.5 ? '#ffd166' : '#a78bfa'; ctx.fillRect(bx + bl * 0.35, -bh / 2 + 2, bl * 0.62, bh - 4)
  ctx.fillStyle = '#6aa9d0'; ctx.fillRect(bx - 10, -2, 12, 4); ctx.fillRect(bx - 13, -bh / 2 - 2, 4, bh + 4)
  ctx.strokeStyle = '#cfd6de'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(bx + bl, 0); ctx.lineTo(len, 0); ctx.stroke()
  ctx.restore()
  ctx.fillStyle = '#6aa9d0'; ctx.beginPath(); ctx.arc(cx, cy, 9, 0, 6.28); ctx.fill()
  if (g.hint) {
    const f = Math.max(11, Math.round(R * 0.09)), y = cy - R * 0.14
    ctx.font = `800 ${f}px system-ui`
    const w = ctx.measureText(g.hint).width + f * 1.8
    ctx.fillStyle = 'rgba(9,32,52,.9)'; ctx.strokeStyle = '#7dffb0'; ctx.lineWidth = 1.5
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(cx - w / 2, y - f, w, f * 2, f) : ctx.rect(cx - w / 2, y - f, w, f * 2); ctx.fill(); ctx.stroke()
    ctx.fillStyle = '#fff'; ctx.fillText(g.hint, cx, y + 1)
  }
}

export default function Dosis({ seed, theme, onFinish }) {
  const hero = theme.heroName || 'Andrea'
  const gaugeRef = useRef(null)
  const timerRef = useRef(null)
  const input = useRef({ down: () => {}, up: () => {} })
  const [started, setStarted] = useState(false)
  const [hud, setHud] = useState({ score: 0, mult: 1 })
  const [left, setLeft] = useState(TIME)
  const [pat, setPat] = useState(null) // { k, name, line, hint, mood, anim, op }
  const [andrea, setAndrea] = useState({ mood: 'idle', say: null, n: 0 })
  const [res, setRes] = useState(null)
  const [banner, setBanner] = useState(null)
  const [holding, setHolding] = useState(false)
  const [ph, setPh] = useState(0)
  const [end, setEnd] = useState(null)
  const [radio, setRadio] = useState({ cur: 'villancicos', req: null, flash: null, angry: false })
  const radioBarRef = useRef(null)

  useEffect(() => {
    if (!started) return
    const cv = gaugeRef.current, ctx = cv.getContext('2d')
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    let W = 0, H = 0
    const fit = () => { W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0) }
    fit(); window.addEventListener('resize', fit)
    const r = makeRng(seed)
    const order = () => r.shuffle(Object.keys(PATIENTS))
    let queue = order()
    const S = { score: 0, streak: 0, mult: 1, perfect: 0, good: 0, under: 0, over: 0, lost: 0, ops: 0, done: false, served: 0, songs: 0, asks: 0 }
    const t0 = performance.now()
    let last = t0, phase = 0
    // estado del paciente actual
    let P = null // { k, c0, c, w, amp, om, two, second, state, at, patience, born }
    let u = r.next() * 2 // fase de la aguja (onda triangular)
    let needle = 0.5, v = 0, hold = false
    let op = null // { i, prog, c, w, seeds }
    let saidAt = 0, lastMood = '', beatAt = 0, holdId = null
    // radio del quirófano
    const rr = makeRng(seed + 99), player = makeRadio()
    const R = { cur: 'villancicos', req: null, at: 0, nextAt: 9000, angryUntil: 0 }
    player.start()
    const syncRadio = (extra = {}) => setRadio((x) => ({ ...x, cur: R.cur, req: R.req, angry: performance.now() - t0 < R.angryUntil, ...extra }))
    function musicEvent(now) {
      const x = R.nextAt === 9000 ? 0 : rr.next()
      const prev = R.cur
      if (x < 0.45) { R.req = rr.pick(GOOD.filter((k) => k !== prev)); sfx.go(); setAndrea((a) => ({ ...a, say: ASKS[R.req], n: a.n + 1 })) }
      else if (x < 0.75) { R.cur = 'reggaeton'; R.req = prev; scratch(); setAndrea((a) => ({ ...a, mood: 'oops', say: `¡Se ha colado reggaetón! Vuelve a ${STATIONS[prev].e}`, n: a.n + 1 })) }
      else { R.cur = 'off'; R.req = prev; scratch(); setAndrea((a) => ({ ...a, mood: 'oops', say: `¡Se ha cortado la música! Pon ${STATIONS[prev].e}`, n: a.n + 1 })) }
      saidAt = performance.now() + 1500
      R.at = now; player.set(R.cur); syncRadio()
    }
    function musicDone(now, ok) {
      let flash
      if (ok) {
        const pts = Math.round(60 + 80 * Math.max(0, 1 - (now - R.at) / MUSIC_TIME))
        S.score += pts; S.songs++; sfx.good(); say('musicOk', 'happy'); flash = { txt: `+${pts} 🎶`, id: now }
      } else {
        S.score = Math.max(0, S.score - 50); sfx.bad(); say('musicKo', 'angry'); flash = { txt: '−50 😤', id: now, bad: true }
        R.cur = R.req; player.set(R.cur); R.angryUntil = now + 8000
        setTimeout(() => syncRadio(), 8100)
      }
      push(); S.asks++; R.req = null; R.nextAt = now + 9000 + rr.next() * 5000
      syncRadio({ flash })
    }
    const ecg = Array.from({ length: 90 }, () => 0)
    let ecgT = 0, ecgPhase = 0
    const pick = (arr) => arr[Math.floor(Math.random() * arr.length)]
    const say = (kind, mood) => { saidAt = performance.now(); setAndrea((a) => ({ mood, say: pick(LINES[kind]), n: a.n + 1 })) }
    const push = () => setHud({ score: Math.round(S.score), mult: S.mult })
    const multOf = (st) => (st >= 15 ? 3 : st >= 10 ? 2.5 : st >= 6 ? 2 : st >= 3 ? 1.5 : 1)
    const showRes = (txt, pts, good) => setRes({ txt, pts, good, id: Math.random() })

    function nextPatient(now) {
      if (!queue.length) queue = order()
      const k = queue.shift(), d = PATIENTS[k]
      const p2 = phase === 1
      const c0 = Math.min(0.86, Math.max(0.14, d.c + (r.next() - 0.5) * 0.08))
      const w = p2 ? Math.max(0.07, 0.095 - S.served * 0.0012) : Math.max(0.095, 0.125 - S.served * 0.002)
      const two = p2 && !d.nervous && r.next() < 0.45
      let second = null
      if (two) { second = c0 > 0.5 ? 0.18 + r.next() * 0.22 : 0.6 + r.next() * 0.25 }
      P = { k, c0, c: c0, w, amp: p2 && d.nervous ? 0.12 : 0, om: 1.8 + r.next() * 1.2, ph0: r.next() * 6, two, second, dose: 1, state: 'enter', at: now, born: now, patience: p2 ? 5600 : 6800 }
      u = r.next() * 2
      setPat({ k, name: d.name, line: d.line, hint: `Dosis ${doseName(c0)}${two ? ' · DOBLE 💉💉' : ''}${P.amp ? ' · ¡NERVIOSO!' : ''}`, mood: 'awake', anim: 'in', id: now })
      setAndrea((a) => ({ ...a, mood: 'idle', say: null }))
    }
    function finishPatient(now) { P.state = 'react'; P.at = now }

    function inject(now) {
      if (!P || P.state !== 'wait' || now < (P.lock || 0)) return // el candado evita pinchar la 2.ª dosis con un doble toque
      const d = Math.abs(needle - P.c), w = P.w
      const quick = Math.max(0, 1 - (now - P.born) / P.patience)
      let kind
      if (d <= w * 0.3) kind = 'perfect'; else if (d <= w) kind = 'good'; else if (d <= w * 1.7) kind = 'meh'; else kind = needle < P.c ? 'under' : 'over'
      if (kind === 'perfect' || kind === 'good') {
        S.streak++; S.mult = multOf(S.streak)
        const base = kind === 'perfect' ? 150 : Math.round(100 - 30 * (d / w))
        const pts = Math.round((base + 40 * quick) * S.mult)
        S.score += pts; kind === 'perfect' ? S.perfect++ : S.good++
        showRes(kind === 'perfect' ? '¡PERFECTA! ✨' : '¡BIEN!', `+${pts}${S.mult > 1 ? ` x${S.mult}` : ''}`, true)
        kind === 'perfect' ? sfx.star() : sfx.good()
      } else if (kind === 'meh') {
        S.score += 40; S.good++
        showRes('Justito…', '+40', true); sfx.tap()
      } else {
        S.streak = 0; S.mult = 1; S.score = Math.max(0, S.score - 60)
        kind === 'under' ? S.under++ : S.over++
        showRes(kind === 'under' ? '¡SE ENTERA! 😳' : '¡HIBERNANDO! 🐻', '−60', false)
        sfx.bad(); if (kind === 'over') snore()
      }
      push()
      // dosis doble: si la primera ha ido bien, toca la segunda
      if (P.two && P.dose === 1 && kind !== 'under' && kind !== 'over') {
        P.dose = 2; P.lock = now + 280; P.c0 = P.second; P.c = P.second; P.born = now - P.patience * 0.25; u = r.next() * 2
        say('double', 'happy'); setPat((p) => ({ ...p, hint: 'Dosis 2/2: analgésico 💊' }))
        return
      }
      S.served++
      const mood = kind === 'under' ? 'wide' : kind === 'over' ? 'snore' : 'sleep'
      setPat((p) => ({ ...p, mood }))
      say(kind, kind === 'perfect' || kind === 'good' ? 'happy' : kind === 'meh' ? 'idle' : kind === 'under' ? 'angry' : 'oops')
      finishPatient(now)
    }

    function startOp(now, i) {
      const o = OPS[i % OPS.length]
      op = { i, prog: 0, w: Math.max(0.085, 0.12 - i * 0.012), a: [r.next() * 6, r.next() * 6, r.next() * 6], sp: 1 + i * 0.18, state: 'run', at: now }
      needle = 0.35; v = 0
      setPat({ k: o.k, name: o.name, line: o.line, hint: null, mood: 'sleep', anim: 'in', id: now, op: 0 })
    }

    input.current.down = (id) => {
      audio()
      const now = performance.now() - t0
      if (phase < 2) inject(now)
      else { hold = true; holdId = id; setHolding(true) }
    }
    input.current.up = (id) => { if (id != null && holdId != null && id !== holdId) return; hold = false; holdId = null; setHolding(false) }
    input.current.radio = () => {
      if (S.done) return
      audio(); click()
      const now = performance.now() - t0
      R.cur = GOOD[(GOOD.indexOf(R.cur) + 1) % GOOD.length]; player.set(R.cur)
      if (R.req && R.cur === R.req) musicDone(now, true); else syncRadio()
    }

    let raf, lastSec = TIME, lastProg = -1, lastPush = 0
    const loop = (tt) => {
      const now = tt - t0, dt = Math.min(0.05, (tt - last) / 1000); last = tt
      const secLeft = Math.max(0, TIME - now / 1000)
      if (Math.ceil(secLeft) !== lastSec) { lastSec = Math.ceil(secLeft); setLeft(secLeft) }
      const np = phaseAt(now)
      if (np !== phase) {
        phase = np; setPh(np)
        if (np === 2) { P = null; startOp(now, 0); say('opIn', 'idle') }
      }
      // música
      if (!R.req && now >= R.nextAt && now < TIME * 1000 - MUSIC_TIME - 500) musicEvent(now)
      if (R.req) {
        const fr = 1 - (now - R.at) / MUSIC_TIME
        if (radioBarRef.current) radioBarRef.current.style.width = `${Math.max(0, fr) * 100}%`
        if (fr <= 0) musicDone(now, false)
      }
      const angry = now < R.angryUntil
      const g = { p: needle }
      if (phase < 2) {
        if (!P) nextPatient(now)
        const speed = (phase === 0 ? Math.min(0.85, 0.58 + S.served * 0.02) : Math.min(1.25, 0.88 + (S.served - 10) * 0.02)) * (angry ? 1.25 : 1)
        if (P.state === 'enter' && now - P.at > 450) { P.state = 'wait'; P.born = now }
        if (P.state === 'wait') {
          u += dt * speed * 2
          needle = 1 - Math.abs((u % 2) - 1)
          if (P.amp) P.c = Math.min(0.9, Math.max(0.1, P.c0 + Math.sin(now / 1000 * P.om + P.ph0) * P.amp))
          const pl = 1 - (now - P.born) / P.patience
          if (timerRef.current) { timerRef.current.style.width = `${Math.max(0, pl) * 100}%`; timerRef.current.className = pl < 0.3 ? 'hot' : '' }
          if (pl <= 0) {
            S.lost++; S.streak = 0; S.mult = 1; S.score = Math.max(0, S.score - 30); push(); S.served++
            showRes('¡Se ha ido! 🏃', '−30', false); sfx.bad()
            say('timeout', 'oops'); setPat((p) => ({ ...p, mood: 'wide', anim: 'run' })); P.state = 'leave'; P.at = now
          }
        } else if (P.state === 'react' && now - P.at > 1000) {
          P.state = 'leave'; P.at = now; setPat((p) => ({ ...p, anim: 'out' }))
        } else if (P.state === 'leave' && now - P.at > 420) { P = null }
        g.p = needle
        if (P && P.state !== 'leave') g.zone = { c: P.c, w: P.w }
        if (P && P.two && P.dose === 1 && P.state === 'wait') g.zone2 = P.second
        g.hint = P && P.state === 'wait' && S.served < 2 ? '¡TOCA EN LO VERDE!' : null
      } else if (op) {
        // fase 3: física de "mantener"
        const tS = now / 1000
        const c = 0.5 + 0.3 * Math.sin(tS * 0.55 * op.sp + op.a[0]) * Math.cos(tS * 0.31 * op.sp + op.a[1]) + 0.1 * Math.sin(tS * 1.3 * op.sp + op.a[2])
        op.c = Math.min(0.85, Math.max(0.15, c))
        const ow = op.w * (angry ? 0.8 : 1)
        if (op.state === 'run') {
          v += (hold ? 1.7 : -1.3) * dt; v *= 1 - 1.2 * dt; v = Math.max(-0.65, Math.min(0.65, v))
          needle += v * dt
          if (needle < 0) { needle = 0; v = Math.max(0, v) * -0.2 } if (needle > 1) { needle = 1; v = Math.min(0, v) * -0.2 }
          const d = Math.abs(needle - op.c)
          let mood = 'sleep', zone = 'in'
          if (d <= ow) {
            op.prog += dt / OP_NEED; S.score += (d < ow * 0.35 ? 70 : 45) * dt
          } else if (d > ow * 1.7) {
            S.score = Math.max(0, S.score - 20 * dt); zone = needle < op.c ? 'under' : 'over'; mood = zone === 'under' ? 'hurt' : 'snore'
          } else zone = 'near'
          if (mood !== lastMood) { lastMood = mood; setPat((p) => ({ ...p, mood })) }
          if (performance.now() - saidAt > 2200 && !R.req) {
            if (zone === 'under') say('opUnder', 'angry'); else if (zone === 'over') say('opOver', 'oops'); else if (zone === 'in' && performance.now() - saidAt > 4000) say('opIn', 'happy')
          }
          const pr = Math.floor(op.prog * 100)
          if (pr !== lastProg) { lastProg = pr; setPat((p) => ({ ...p, op: Math.min(100, pr) })) }
          if (now - lastPush > 250) { lastPush = now; push() }
          if (op.prog >= 1) {
            S.ops++; S.score += 400; push(); sfx.star(); showRes('¡OPERACIÓN CON ÉXITO! 🎉', '+400', true); say('opDone', 'happy')
            op.state = 'done'; op.at = now; setPat((p) => ({ ...p, mood: 'sleep', op: 100 }))
          }
        } else if (op.state === 'done' && now - op.at > 1400) {
          setPat((p) => ({ ...p, anim: 'out' })); op.state = 'leave'; op.at = now
        } else if (op.state === 'leave' && now - op.at > 420) { startOp(now, op.i + 1); lastMood = '' }
        g.p = needle; g.zone = { c: op.c, w: ow }
        // electrocardiograma: más dosis = corazón más lento
        const hr = Math.round(115 - needle * 70)
        ecgT += dt; ecgPhase += dt * hr / 60
        if (ecgPhase >= 1) { ecgPhase -= 1; beatAt = now; beep(needle < op.c - ow) }
        const k = (now - beatAt) / 1000
        const val = k < 0.04 ? k / 0.04 * 0.2 : k < 0.07 ? 1 : k < 0.1 ? -0.5 : k < 0.14 ? 0 : k < 0.3 ? Math.sin((k - 0.14) / 0.16 * Math.PI) * 0.22 : 0
        if (ecgT > 0.016) { ecgT = 0; ecg.shift(); ecg.push(val) }
        g.ecg = { pts: ecg, hr, col: Math.abs(needle - op.c) <= ow ? '#7dffb0' : Math.abs(needle - op.c) > ow * 1.7 ? '#ff6b6b' : '#ffe066' }
        g.hint = hold ? null : 'MANTÉN PULSADO ⬆️'
      }
      drawGauge(ctx, W, H, g)
      if (secLeft <= 0 && !S.done) {
        S.done = true; player.stop()
        setEnd({ total: Math.round(S.score), rows: [['✨ Dosis perfectas', S.perfect], ['😴 Bien dormidos', S.good], ['😳 Se enteraron', S.under], ['🐻 Hibernando', S.over], ['🏃 Se escaparon', S.lost], ['🎅 Operaciones con éxito', S.ops], ['🎶 Canciones a tiempo', `${S.songs}/${S.asks}`]] })
        return
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    const bt = PHASES.map((p, i) => setTimeout(() => { setBanner({ ...p, i }); if (i) sfx.level(); setTimeout(() => setBanner(null), 2200) }, p.at))
    return () => { cancelAnimationFrame(raf); bt.forEach(clearTimeout); window.removeEventListener('resize', fit); player.stop() }
  }, [started])

  if (!started) return (
    <Ready title={theme.gameName || 'Dosis perfecta'} icon={<img src={andreaSrc('happy')} alt="" className="dp-ready-img" />} variant="night" music="estudio" stay={false} cover={{ bg: backdropSrc(), heroes: [{ src: andreaSrc('happy'), h: 100, z: 2 }], tint: ['#a8f0e4', '#127a80'], by: `El juego de ${hero}`, time: '2:30 min', props: ['💉', '💤', '🎶'] }} onGo={() => setStarted(true)}>
      <p>Nochebuena en un hospital de Barcelona y {hero}, nuestra anestesista, está de guardia. <b>Toca cuando la aguja 💉 esté en verde</b>: poca dosis y <b>se entera</b> 😳, mucha y <b>hiberna hasta Reyes</b> 🐻.</p>
      <p>🎶 La <b>música del quirófano</b> es sagrada: cuando el cirujano pida otra (o se cuele reggaetón), <b>toca la radio 📻</b> hasta poner la que toca.</p>
      <p>Al final, <b>operamos a Papá Noel</b>: mantén pulsado para subir la dosis. <b>3 fases · 2:30 min.</b></p>
    </Ready>
  )
  const down = (e) => { if (e.target.closest('.mute, .dp-radio')) return; e.preventDefault(); input.current.down(e.pointerId) }
  const up = (e) => input.current.up(e.pointerId)
  const st = STATIONS[radio.cur]
  return (
    <div className={`dp-wrap ph${ph}`} onPointerDown={down} onPointerUp={up} onPointerCancel={up} onPointerLeave={(e) => { if (e.pointerType === 'mouse') up(e) }}>
      <div className="dp-hud"><HUD left={left} total={TIME} score={hud.score} extra={<>{hud.mult > 1 && <span className="pill fire">🔥 x{hud.mult}</span>}{radio.angry && <span className="pill hot">😤</span>}</>} /></div>
      <div className="dp-stage">
        <img className="dp-bg" src={backdropSrc()} alt="" draggable={false} />
        {pat && <div className="dp-card" key={'c' + pat.id}>
          <div className="dp-card-top"><b>{pat.name}</b>{pat.hint && <span className="dp-dose">{pat.hint}</span>}</div>
          <small>{pat.line}</small>
          {pat.op == null
            ? <div className="dp-pat"><i ref={timerRef} /></div>
            : <div className="dp-op"><i style={{ width: `${pat.op}%` }} /><span>🩺 Operación {pat.op}%</span></div>}
        </div>}
        <div className="dp-andrea">
          <img src={andreaSrc(andrea.mood)} alt="" draggable={false} />
          {andrea.say && <div className="dp-bubble" key={andrea.n}>{andrea.say}</div>}
        </div>
        {pat && <div className={`dp-bed ${pat.anim}`} key={'b' + pat.id}>
          <img src={patientSrc(pat.k, pat.mood)} alt="" draggable={false} />
          {(pat.mood === 'sleep' || pat.mood === 'snore') && <div className={`dp-zzz ${pat.mood}`}><i>z</i><i>z</i><i>Z</i></div>}
        </div>}
        <button className={`dp-radio ${radio.req ? 'want' : ''} ${radio.cur}`} onPointerDown={(e) => { e.stopPropagation(); e.preventDefault(); input.current.radio?.() }}>
          <span className="dp-radio-top"><b>{st.e}</b>{radio.cur !== 'off' && <span className="dp-eq"><i /><i /><i /><i /></span>}</span>
          {radio.req
            ? <span className="dp-radio-ask">Pon → <b>{STATIONS[radio.req].e}</b></span>
            : <span className="dp-radio-name">{st.name}</span>}
          {radio.req && <span className="dp-radio-bar"><i ref={radioBarRef} /></span>}
          {radio.flash && <em key={radio.flash.id} className={radio.flash.bad ? 'bad' : ''}>{radio.flash.txt}</em>}
        </button>
      </div>
      <div className="dp-gauge">
        <canvas ref={gaugeRef} />
        {res && <div className={`dp-res ${res.good ? 'ok' : 'ko'}`} key={res.id}><b>{res.txt}</b><span>{res.pts}</span></div>}
      </div>
      <button className={`dp-btn ${holding ? 'on' : ''}`}>{ph < 2 ? '💉 ¡INYECTAR!' : holding ? '💉 Subiendo dosis…' : '💉 MANTÉN PULSADO'}</button>
      {banner && !end && <div className="phase-banner" key={banner.i}><small>FASE {banner.i + 1}/3</small>{banner.name}<span>{banner.desc}</span></div>}
      {end && <Summary rows={end.rows} total={end.total} onDone={() => onFinish(end.total)} />}
    </div>
  )
}
