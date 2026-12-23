import { useEffect, useRef, useState } from 'react'
import { makeRng } from './rng'
import { HUD } from './common'
import { sfx, synth, rawCtx, audioCtx } from './sfx'
import { musica } from './musica'
import { bustSrc } from './paulaArt'
import { boticaSrc } from './memoriaArt'
import * as A from './laboratorioArt'
import { mix } from './miguelArt'
import { CLIENTES, PRODUCTOS, TITULOS } from './laboratorioClientes'
import './laboratorio.css'

// El laboratorio de Mabel: la segunda parte de «La botica de Mabel» (Memoria.jsx con cardBack 'pharmacy').
// El malo misterioso ha envenenado a Piñita y hay que formular el antídoto. 9 pasos contra un solo reloj (TIME),
// que se para mientras salen los carteles. Lo que se puntúa es la precisión de cada paso y el tiempo que sobra.
//  1 pesar dos polvos · 2 mortero (círculos, sin pasarse de rápido) · 3 mostrador: cinco amigos con su achaque, darles lo suyo
//  4 cinco líquidos en el orden de la receta, cada uno hasta su raya (con dos sabotajes: tarros cambiados y apagón con linterna)
//  5 quitar el carbón que ha echado el malo · 6 calentar en la zona verde · 7 enrasar (el menisco en la raya: chorro y gotas)
//  8 agitar · 9 darle tres cucharadas a Piñita cuando abre la boca. Los pasos perfectos seguidos hacen racha.
// Si el reloj llega a 0, Mabel acaba la fórmula a ojo: Piñita se cura igual, pero sin los puntos que faltaban ni el extra de tiempo.
// Guiño a Breaking Bad: de calentar a agitar Mabel lleva sombrero negro y gafas, y la partida acaba con «Breaking Bata» (epilogo), que no da puntos.
const TIME = 180
const FINAL = '#37e0a0'
const STEPS = [
  { k: 'pesar', name: 'Pesa los polvos', how: <>Mantén pulsado para echar y suelta al llegar al peso. Con <b>toques cortos</b> cae poquito.</> },
  { k: 'moler', name: 'Al mortero', how: <>Haz <b>círculos</b> con el dedo dentro del mortero. Sin correr, que se sale.</> },
  { k: 'mostrador', name: '¡Din, don! Clientes', how: <>Viene medio Team Piñita con prisas. Lee qué le pasa a cada uno y toca <b>lo que necesita</b>. ¡Piñita espera!</> },
  { k: 'mezclar', name: 'Al matraz, en orden', how: <>Toca los tarros <b>en el orden de la receta</b> y echa cada uno hasta la <b>raya amarilla</b>. ¡Lee bien la etiqueta!</> },
  { k: 'filtrar', name: '¡Sabotaje! Carbón', how: <>Alguien ha echado <b>carbón</b> en la mezcla. <b>Tócalo</b> antes de que llegue arriba. Las estrellas ⭐, ni tocarlas.</> },
  { k: 'calentar', name: 'Calienta la fórmula', how: <>Mabel se pone el sombrero: va en serio. Mantén pulsado para dar gas y deja la temperatura en la <b>zona verde</b>. Si hierve, se sale.</> },
  { k: 'enrasar', name: 'Enrasa', how: <>Mantén pulsado para echar agua y acaba <b>gota a gota, con toques</b>. La curva, por abajo, tiene que tocar la raya.</> },
  { k: 'agitar', name: '¡Tapa y agita!', how: <>Sacude el matraz con el dedo, <b>arriba y abajo</b>, con ganas.</> },
  { k: 'dar', name: '¡Abre la boquita!', how: <>Dale <b>3 cucharadas</b> a Piñita: toca justo cuando <b>abra la boca</b>. Si la tiene cerrada, se cae todo.</> },
]
const POLVOS = [['Canela mágica', '#b8692e'], ['Polvo de hadas', '#f2a6e0'], ['Azúcar de estrellas', '#ffd76a'], ['Cacao de reno', '#7a4a30'], ['Menta en polvo', '#7fd6a4']]
// Parejas de tarros con nombre parecido: uno va en la receta y el otro está para despistar
const LIQUIDOS = [
  [['Jarabe de', 'FRESA', '#ff5a78'], ['Jarabe de', 'FRESNO', '#e8788a']],
  [['Extracto de', 'ACEBO', '#2fa45a'], ['Extracto de', 'ABETO', '#3f8f56']],
  [['Esencia de', 'TURRÓN', '#e9b765'], ['Esencia de', 'TORREZNO', '#d99a4e']],
  [['Rocío', 'DEL POLO', '#7fd3ff'], ['Rocío', 'DE HUELVA', '#8fc4f0']],
  [['Elixir de', 'HADAS', '#c08bff'], ['Elixir de', 'HABAS', '#a98be0']],
  [['Agua de', 'AZAHAR', '#ff9c4a'], ['Agua de', 'AZAFRÁN', '#ffb03a']],
]
const ZONES = [{ z: [58, 66], t: 3.5 }, { z: [82, 89], t: 3.5 }]
const NOTAS = 15 // 2 pesadas, mortero, mostrador, 5 líquidos, carbón, 2 puntos de calor, enrasar, agitar y cucharadas
const SOMBRERO = ['calentar', 'enrasar', 'agitar'] // pasos en los que Mabel lleva el sombrero de Breaking Bad
const GRIND = 8, SHAKES = 12, LV0 = -46
const SAY = {
  perfect: ['¡Precisión de farmacéutica! ✨', '¡Clavado!', '¡Ni con pipeta de oro!'],
  good: ['¡Muy bien!', '¡Eso vale!', 'Buena mano'],
  meh: ['Mmm… a ojo de buen cubero', 'Bueno, no se va a notar…', 'En la carrera me suspendían por eso'],
  wrong: ['¡Ese no! Lee la etiqueta', '¡Eso no va ahora!', '¡Que la rematamos!'],
}
const any = (a) => a[Math.floor(Math.random() * a.length)]
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const coma = (n, d = 1) => n.toFixed(d).replace('.', ',')

// Chorro y mechero: ruido continuo cuyo volumen se va moviendo. Se calla solo si el juego está en silencio.
function makeRuido() {
  let n = null
  const start = () => {
    const AC = rawCtx(); if (!AC || n) return
    try {
      const b = AC.createBuffer(1, AC.sampleRate, AC.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
      const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain()
      s.buffer = b; s.loop = true; f.type = 'bandpass'; f.Q.value = 1.2; g.gain.value = 0; s.connect(f).connect(g).connect(AC.destination); s.start(); n = { s, f, g }
    } catch {}
  }
  return {
    set(v, freq) { if (v > 0) start(); if (!n) return; const AC = audioCtx(), t = n.s.context.currentTime; n.g.gain.setTargetAtTime(AC ? v : 0, t, 0.04); if (freq) n.f.frequency.setTargetAtTime(freq, t, 0.05) },
    stop() { if (n) { try { n.s.stop(); n.g.disconnect() } catch {} n = null } },
  }
}

export default function Laboratorio({ seed, base = 0, onDone }) {
  const canvasRef = useRef(null)
  const api = useRef(null)
  const [stage, setStage] = useState('intro') // intro → play → final
  const [hud, setHud] = useState({ left: TIME, score: 0, step: 0 })
  const [banner, setBanner] = useState(null)
  const [say, setSay] = useState({ t: '', mood: 'idle', id: 0 })
  const [btn, setBtnUi] = useState(false)

  useEffect(() => {
    const cv = canvasRef.current, g = cv.getContext('2d')
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    let W = 0, H = 0, L = {}, bg = null
    const back = new Image(); back.onload = () => { back.ok = true; bg = null }; back.src = boticaSrc()
    // Caras del grupo pasadas a canvas una sola vez (dibujar el SVG en cada fotograma va lento)
    const caras = {}
    const cara = (k, m) => {
      const id = k + m; if (id in caras) return caras[id]
      caras[id] = null; const i = new Image()
      i.onload = () => { const c = document.createElement('canvas'); c.width = c.height = 360; c.getContext('2d').drawImage(i, 0, 0, 360, 360); caras[id] = c }
      i.src = bustSrc(k, m, k === 'mabel' || k === 'heisen'); return null
    }
    const putCara = (k, m, x, y, s) => { const c = cara(k, m); if (c) g.drawImage(c, x - s / 2, y - s * 0.935, s, s) }

    const rng = makeRng(seed + 77)
    const S = {
      stage: 'intro', step: -1, run: false, left: TIME, score: 0, now: 0, hold: false, holdT: 0, px: 0, py: 0, floats: [], parts: [], q: [], shake: 0, late: false, finalAt: 0, enr: null, saved: 0,
    }
    // ---------- la receta de hoy ----------
    const pv = rng.shuffle(POLVOS).slice(0, 2)
    const polvos = pv.map(([n, c], i) => ({ n, c, goal: (i ? 180 : 300) / 100 + rng.int(0, 24) * 0.05, g: 0 }))
    const ps = rng.shuffle(LIQUIDOS).map((p) => (rng.next() < 0.5 ? p : [p[1], p[0]]))
    const buenos = ps.slice(0, 5).map((p) => p[0])
    const jars = rng.shuffle([...buenos.map((j, i) => ({ j, i })), ...rng.shuffle(ps.slice(0, 5).map((p) => p[1])).slice(0, 3).map((j) => ({ j, i: -1 }))]).map((o, slot) => ({ sub: o.j[0], label: o.j[1], color: o.j[2], order: o.i, slot, x: 0, y: 0, bad: false, done: false }))
    const cant = buenos.map(() => 0.13 + rng.int(0, 7) * 0.01)
    const swap = rng.shuffle([0, 1, 2, 3, 4, 5, 6, 7])
    const M = { i: 0, layers: [], sel: null, flow: 0 }
    const P = { i: 0, flow: 0 }
    const G = { p: 0, ang: 0, rad: 0, speed: 0, q: 1, last: null, warn: 0 }
    const C = { i: 0, T: 22, gas: 0, inT: 0, out: 0, seen: false, foam: 0, boils: 0 }
    const E = { lv: LV0, flow: 0, drops: [], wob: 0 }
    const Z = { n: 0, ext: null, dir: 0, t: 0, x: 0, y: 0, a: 0 }
    const cola = makeRng(seed + 177), otros = Object.keys(PRODUCTOS)
    const K = { i: 0, t: 0, qs: [], bad: {}, done: 0, x: 0, list: cola.shuffle(CLIENTES).slice(0, 5).map((c) => ({ ...c, op: cola.shuffle([c.p, ...cola.shuffle(otros.filter((o) => o !== c.p)).slice(0, 5)]) })) }
    const rf = makeRng(seed + 277), CARBON = 14
    const F = { t: 0, hit: 0, star: 0, items: rf.shuffle([...Array(CARBON).fill(1), ...Array(6).fill(0)]).map((coal, i) => ({ coal, at: 0.3 + i * 0.4 + rf.next() * 0.2, x: rf.next() * 1.6 - 0.8, d: 2.1 - i * 0.03, w: rf.next() * 6 })) }
    const X = { on: false, t: 0, a: 0, x: rf.pick([0.16, 0.5, 0.84]), y: rf.pick([0.12, 0.34, 0.86]) }
    const rd = makeRng(seed + 377)
    const D = { n: 0, miss: 0, qs: [], from: 0.7, dur: 0.75, t: 0, sp: null, wait: 0, sick: 1 }
    const ruido = makeRuido()

    // ---------- medidas ----------
    function layout() {
      W = cv.clientWidth; H = cv.clientHeight; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); bg = null
      const top = 50, strip = clamp(H * 0.135, 60, 104), bench = H - 74, wt = top + strip + 8
      L = { top, strip, bench, wt, wh: bench - wt, cx: W / 2, bs: strip / 90, bedX: W - 48 * (strip / 90) - 4, bedY: top + strip * 0.52 }
      // tarros: dos filas de cuatro
      const jw = Math.min(92, (W - 20) / 4 - 7), jh = clamp(L.wh * 0.17, 50, 84)
      L.jw = jw; L.jh = jh; L.jx = (s) => W / 2 + ((s % 4) - 1.5) * (jw + 7); L.jy = (s) => wt + jh / 2 + 2 + Math.floor(s / 4) * (jh + 12)
      L.fh = Math.min(L.wh - 2 * (jh + 12) - 44, 290); L.fb = Math.min(L.fh * 0.42, W * 0.2)
      L.fx = Math.min(W * 0.7, W / 2 + 130); L.fy = bench - 2
      cv.parentElement.style.setProperty('--strip', `${strip}px`)
    }
    layout()
    const slotTo = (j) => { j.tx = L.jx(j.slot); j.ty = L.jy(j.slot) }
    for (const j of jars) { slotTo(j); j.x = j.tx; j.y = j.ty }
    const ro = new ResizeObserver(() => { if (cv.clientWidth !== W || cv.clientHeight !== H) { layout(); jars.forEach(slotTo) } }); ro.observe(cv)

    // ---------- ayudas ----------
    const talk = (t, mood = 'idle') => setSay({ t, mood, id: Math.random() })
    const float = (t, x, y, c = '#ffe066', big) => S.floats.push({ t, x, y, c, big, at: S.now })
    const burst = (x, y, cols, n = 16, sp = 210) => { for (let k = 0; k < n; k++) { const a = Math.random() * 6.3, v = sp * (0.3 + Math.random() * 0.7); S.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 70, at: S.now, life: 0.5 + Math.random() * 0.6, c: cols[k % cols.length], r: 2 + Math.random() * 3 }) } }
    const puff = (x, y, c, vx = 0, vy = 0) => S.parts.push({ x, y, vx, vy, at: S.now, life: 0.5, c, r: 2 + Math.random() * 2, nog: true })
    const push = () => setHud({ left: S.left, score: Math.round(S.score), step: S.step })
    const add = (n) => { S.score = Math.max(0, S.score + n); push() }
    // Nota de un paso: q 0..1 cuenta para la pureza de la fórmula
    function grade(q, pts, x, y, extra = '') {
      S.q.push(q); add(pts)
      const top = q > 0.955
      S.racha = top ? (S.racha || 0) + 1 : 0
      if (S.racha > 1) { const b = 40 * Math.min(5, S.racha - 1), n = S.racha; add(b); later(() => float(`¡RACHA ×${n}! +${b}`, x, y + 34, '#ff9cf0', true), 420) }
      float(`${top ? '¡PERFECTO! ' : ''}+${Math.round(pts)}${extra}`, x, y, top ? '#7dffb0' : q > 0.6 ? '#ffe066' : '#ffb26b', top)
      top ? (sfx.star(), burst(x, y, ['#7dffb0', '#ffe066', '#fff'], 22)) : q > 0.6 ? sfx.good() : sfx.tap()
      talk(any(top ? SAY.perfect : q > 0.6 ? SAY.good : SAY.meh), q > 0.6 ? 'happy' : 'oops')
    }
    const setBtn = (v) => { S.btn = v; setBtnUi(v) }
    let timers = []
    const later = (f, ms) => { const t = setTimeout(f, ms); timers.push(t) }

    // ---------- pasos ----------
    let bannerT = 0
    function goStep(i) {
      if (S.stage !== 'play') return
      S.step = i; S.run = false; S.hold = false; setBtn(false); push()
      if (i >= STEPS.length) return finale()
      setBanner(i); sfx.level(); clearTimeout(bannerT); bannerT = setTimeout(startStep, 4200)
    }
    function startStep() {
      clearTimeout(bannerT); if (S.stage !== 'play' || S.run) return
      setBanner(null); S.run = true; S.hold = false
      const k = STEPS[S.step].k
      if (k === 'pesar') { talk(`${coma(polvos[0].goal, 2)} g de ${polvos[0].n.toLowerCase()}`); setBtn(true) }
      if (k === 'moler') talk('Círculos, círculos… ¡como quien hace alioli!')
      if (k === 'mostrador') { S.bell = true; llega() }
      if (k === 'mezclar') nextJar()
      if (k === 'filtrar') talk('¡Fuera ese carbón! ¡Las estrellas se quedan!', 'oops')
      if (k === 'dar') talk('¡Que viene el avioncito…!', 'happy')
      if (k === 'calentar') talk('Decid mi nombre… 😎 Y el gas, entre 58 y 66 grados')
      if (k === 'enrasar') { talk('El menisco, ¡a la altura de los ojos!'); setBtn(true) }
      if (k === 'agitar') talk('¡Con salero, que se mezcle!', 'happy')
    }
    const next = (ms = 900) => { S.run = false; S.hold = false; setBtn(false); const i = S.step + 1; later(() => goStep(i), ms) }
    function nextJar() { const j = buenos[M.i]; talk(`${M.i + 1}.º ${j[0]} ${j[1].toLowerCase()}`) }
    function confirm() {
      if (!S.run) return
      const k = STEPS[S.step].k
      if (k === 'pesar') {
        const p = polvos[P.i]; if (p.done) return
        if (p.g < p.goal * 0.4) { talk('¡Falta polvo! Mantén pulsado', 'oops'); return }
        const e = Math.abs(p.g - p.goal) / p.goal, q = clamp(1 - Math.max(0, e - 0.008) / 0.3, 0, 1) ** 1.3
        p.done = true; S.hold = false; P.flow = 0; grade(q, 350 * q, L.cx, L.bench - L.wh * 0.55)
        if (P.i === 0) later(() => { P.i = 1; if (S.run) talk(`Ahora ${coma(polvos[1].goal, 2)} g de ${polvos[1].n.toLowerCase()}`) }, 750)
        else next()
      } else if (k === 'mezclar') {
        const j = M.sel; if (!j || j.closing) return
        const l = M.layers.at(-1), c = cant[M.i]
        if (l.v < c * 0.5) { talk('¡Más! Hasta la raya amarilla', 'oops'); return }
        const e = Math.abs(l.v - c), q = clamp(1 - Math.max(0, e - 0.0025) / 0.07, 0, 1) ** 1.2
        j.closing = true; S.hold = false; M.flow = 0; setBtn(false); grade(q, 300 * q, L.fx, L.fy - L.fh * 0.55)
        j.done = true; j.bye = S.now; M.i++
        later(() => {
          M.sel = null; if (!S.run) return
          if (M.i >= buenos.length) return next(500)
          if (M.i === 2) { // el malo misterioso cambia los tarros de sitio
            sfx.boom(); S.shake = 0.5; talk('¡Eh! ¡Alguien me ha cambiado los tarros de sitio!', 'oops')
            for (const o of jars) { burst(o.x, o.y, ['#7a4bd0', '#b48bff', '#3a2466'], 7, 120); o.slot = swap[o.slot]; slotTo(o) }
            later(() => { if (S.run && M.i === 2 && !M.sel) nextJar() }, 1900)
          } else if (M.i === 4) { // … y corta la luz
            Object.assign(X, { on: true, t: 0, lx: W * 0.5, ly: L.bench - 30 }); sfx.boom(); synth.tone(220, 0.9, 'sawtooth', 0.09, 40); talk('¡Han cortado la luz! ¡Busca el interruptor!', 'oops')
          } else nextJar()
        }, 520)
      } else if (k === 'enrasar') {
        if (E.done) return
        if (E.lv < -9) { talk('¡Falta agua! Mantén pulsado', 'oops'); return }
        const e = Math.abs(E.lv) * (E.lv > 0 ? 1.5 : 1), q = clamp(1 - Math.max(0, e - 0.22) / 6.5, 0, 1) ** 1.4
        E.done = true; S.enr = E.lv; S.hold = false; grade(q, 1000 * q, L.cx, L.wt + L.wh * 0.24)
        if (q > 0.955) talk('¡ENRASADO PERFECTO! Me emociono 🥹', 'happy'); else if (E.lv > 0) talk('Te has pasado de la raya, artista', 'oops')
        next(1300)
      }
    }
    // ---------- mostrador ----------
    function llega() { K.t = 0; K.x = -1; K.bad = {}; K.ok = 0; synth.tone(1319, 0.35, 'sine', 0.12); synth.tone(1047, 0.5, 'sine', 0.12, null, 0.2); talk(K.i ? any(['¡Siguiente!', '¿Quién va ahora?', '¡Pase, pase!']) : '¡Ay, que hay cola! ¡Rápido!', 'idle') }
    const grid = () => { const w = Math.min(W, 520), cw = (w - 32) / 3, ch = clamp(L.wh * 0.185, 54, 90), y0 = L.bench - 2 * (ch + 9) - 2; return { cw, ch, y0, at: (n) => [W / 2 + ((n % 3) - 1) * (cw + 8), y0 + ch / 2 + 2 + Math.floor(n / 3) * (ch + 9)] } }
    function atender(x, y) {
      const c = K.list[K.i], q = grid(); if (!c || K.ok || K.x < -0.35) return
      const n = c.op.findIndex((o, i) => { const [a, b] = q.at(i); return !K.bad[o] && Math.abs(x - a) < q.cw / 2 + 3 && Math.abs(y - b) < q.ch / 2 + 4 }); if (n < 0) return
      const [px, py] = q.at(n), malos = Object.keys(K.bad).length
      if (c.op[n] === c.p) {
        const v = clamp(1 - Math.max(0, K.t - 2.6) / 9, 0.3, 1) * (malos ? 0.55 : 1), p = Math.round(160 * v); K.ok = S.now; K.qs.push(v); add(p)
        float(`+${p}`, px, py - 10, '#7dffb0'); burst(px, py, ['#7dffb0', '#ffe066', '#fff'], 12); sfx.good()
        later(() => { K.i++; if (!S.run) return; if (K.i < K.list.length) llega(); else { const m = K.qs.reduce((a, b) => a + b, 0) / K.qs.length; S.q.push(m); talk('¡Cola despachada! ¡Volvamos con Piñita!', 'happy'); next(500) } }, 950)
      } else { K.bad[c.op[n]] = true; add(-60); float('−60', px, py, '#ff8a7a'); sfx.bad(); S.shake = 0.2; talk(any(['¡Eso no es para eso!', '¡Que nos cierran la botica!', 'Uy… lee el prospecto']), 'oops') }
    }
    // ---------- carbón ----------
    const vaso = () => { const h = L.wh * 0.82, w = Math.min(W * 0.84, h * 1.05, 440); return { x: L.cx, y: L.bench - 4, w, h } }
    function posF(o) { const v = vaso(), k = (F.t - o.at) / o.d; return [v.x + o.x * (v.w / 2 - 30) + Math.sin(F.t * 3 + o.w) * 9, v.y - 24 - k * (v.h * 0.86 - 30), k] }
    function quita(x, y) {
      let best = null, bd = 46
      for (const o of F.items) if (!o.gone && F.t > o.at) { const [a, b] = posF(o), d = Math.hypot(x - a, y - b) - (o.coal ? 8 : 0); if (d < bd) { bd = d; best = o } }
      if (!best) return
      const [a, b] = posF(best); best.gone = true
      if (best.coal) { F.hit++; add(20); float('+20', a, b, '#fff'); burst(a, b, ['#2a2830', '#7a4bd0', '#b48bff'], 9, 160); sfx.flip() } else { F.star++; add(-30); float('−30 ¡La estrella no!', a, b, '#ff8a7a'); sfx.bad() }
    }
    // ---------- cucharadas ----------
    const boca = () => { const k = (D.t - D.from) / D.dur; return k > 0 && k < 1 ? Math.min(1, Math.sin(k * Math.PI) * 1.5) : 0 }
    const cama = () => { const k = Math.min(2.6, W * 0.0062, H * 0.0036), x = L.cx + Math.sin(S.now / 620) * W * 0.07 * (S.stage === 'play' ? 1 : 0); return { k, x, py: L.bench - 62 * k } }
    function pick(x, y) {
      let best = null
      for (const j of jars) if (!j.done && !j.bad && Math.abs(x - j.x) < L.jw / 2 + 4 && Math.abs(y - j.y) < L.jh / 2 + 6) best = j
      if (!best) return false
      if (M.sel) { if (best !== M.sel && !M.sel.closing) { if (M.layers.at(-1).v >= cant[M.i] * 0.6) confirm(); else talk('Primero termina de echar este', 'oops') } return true }
      if (best.order === M.i) {
        M.sel = best; M.layers.push({ v: 0, color: best.color }); add(120); float('+120', best.x, best.y, '#7dffb0'); sfx.good(); setBtn(true); talk('¡Ese es! Mantén pulsado para echar', 'happy')
      } else {
        const later_ = best.order > M.i
        if (!later_) best.bad = true
        best.shake = S.now; add(-120); float('−120', best.x, best.y, '#ff8a7a'); sfx.bad(); S.shake = 0.25; burst(best.x, best.y, ['#7a4bd0', '#6b5a7a'], 10, 120)
        talk(later_ ? `¡Ese va después! Ahora toca ${buenos[M.i][1].toLowerCase()}` : any(SAY.wrong), 'oops')
      }
      return true
    }

    // ---------- dedo ----------
    const at = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * (W / r.width), (e.clientY - r.top) * (H / r.height)] }
    let pid = null
    function down(e) {
      e.preventDefault(); if (S.stage === 'final') { if (S.ep) { if (S.now - S.ep > 1200) endNow() } else if (S.now - S.finalAt > (S.late ? 4800 : 3600)) epilogo(); return }
      if (S.stage !== 'play') return
      if (!S.run) { return }
      if (STEPS[S.step].k === 'filtrar') { quita(...at(e)); return }
      if (pid != null) return
      pid = e.pointerId; try { cv.setPointerCapture(pid) } catch {}
      ;[S.px, S.py] = at(e)
      const k = STEPS[S.step].k
      if (k === 'mostrador') { atender(S.px, S.py); return }
      if (k === 'dar') { if (!D.sp && !D.done) { D.sp = S.now; sfx.flip() } return }
      if (X.on) { S.hold = true; luz(S.px, S.py); return }
      if (k === 'mezclar' && pick(S.px, S.py)) return
      if (k === 'mezclar' && !M.sel) { talk('Elige primero el tarro', 'idle'); return }
      S.hold = true; S.holdT = 0; G.last = null; Z.ext = null
    }
    function luz(x, y) {
      X.lx = x; X.ly = y
      if (Math.hypot(x - X.x * W, y - swY()) > 40) return
      X.on = false; S.hold = false; const p = Math.round(200 * clamp(1 - (X.t - 1.2) / 9, 0.2, 1)); add(p); float(`¡Luz! +${p}`, X.x * W, swY(), '#ffe066', true); sfx.star(); talk('¡Bien! El último y a la lumbre', 'happy'); later(() => { if (S.run && !M.sel) nextJar() }, 1100)
    }
    const swY = () => L.wt + 34 + X.y * (L.wh - 80)
    function move(e) { if (e.pointerId !== pid) return; const [x, y] = at(e); if (X.on && S.hold) { luz(x, y); return } if (S.hold && S.run) { const k = STEPS[S.step].k; if (k === 'moler') grind(x, y); if (k === 'agitar') shake(x, y) } S.px = x; S.py = y }
    function up(e) {
      if (e.pointerId !== pid) return; pid = null
      if (S.hold && S.run && STEPS[S.step].k === 'enrasar' && S.holdT < 0.17 && !E.done) { E.drops.push({ at: S.now }); sfx.tap() }
      S.hold = false; G.last = null
    }
    cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', move); cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('lostpointercapture', up)
    const noMenu = (e) => e.preventDefault(); cv.addEventListener('contextmenu', noMenu)

    const mort = () => { const r = Math.min(W * 0.3, L.wh * 0.27); return { r, x: L.cx, y: L.bench - r * 1.16 } }
    function grind(x, y) {
      const m = mort(), dx = x - m.x, dy = (y - m.y) / 0.55, a = Math.atan2(dy, dx), d = Math.hypot(dx, dy)
      if (d < 8) return
      if (G.last != null) {
        let da = a - G.last; while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2
        G.turn = (G.turn || 0) + Math.min(1.2, Math.abs(da)) / (Math.PI * 2)
      }
      G.last = a; G.ang = a; G.rad = clamp(d / m.r, 0.35, 1)
    }
    function shake(x, y) {
      const v = y
      if (Z.ext == null) { Z.ext = v; Z.dir = 0; return }
      const d = v - Z.ext
      if (Z.dir === 0) { if (Math.abs(d) > 26) { Z.dir = Math.sign(d); Z.ext = v } return }
      if (Math.sign(d) === Z.dir || d === 0) { Z.ext = v; return }
      if (Math.abs(d) > 34) { Z.dir = -Z.dir; Z.ext = v; Z.n++; sfx.splash(); burst(L.cx + Z.x, L.bench - L.wh * 0.45 + Z.y, [FINAL, '#fff'], 5, 130); if (Z.n >= SHAKES && !Z.done) { Z.done = true; const q = clamp(1 - (Z.t - 3.2) / 10, 0.2, 1); grade(q, 250 * q, L.cx, L.wt + L.wh * 0.3); talk('¡Lista! ¡A por Piñita!', 'happy'); next(1000) } }
    }

    // ---------- física ----------
    function update(dt) {
      if (S.run) {
        S.left = Math.max(0, S.left - dt)
        if (S.left <= 0) { S.late = true; S.run = false; S.hold = false; setBtn(false); push(); sfx.bad(); talk('¡No hay tiempo! ¡Lo acabo yo a ojo!', 'oops'); later(finale, 1500); return }
        if (S.hold) S.holdT += dt
        const k = STEPS[S.step].k
        if (k === 'pesar') {
          const p = polvos[P.i], on = S.hold && !p.done
          P.flow = on ? Math.min(1, P.flow + dt / 0.9) : Math.max(0, P.flow - dt / 0.12)
          if (P.flow > 0 && !p.done) {
            p.g += (0.1 + 1.55 * P.flow * P.flow) * dt * (P.i ? 0.8 : 1) * (on ? 1 : 0.6); ruido.set(0.018 + P.flow * 0.03, 4200)
            for (let n = 0; n < 1 + P.flow * 3; n++) S.parts.push({ x: L.cx + (Math.random() - 0.5) * 10, y: polvoY(), vx: (Math.random() - 0.5) * 22, vy: 120 + Math.random() * 80, at: S.now, life: 0.26, c: p.c, r: 1 + Math.random() * 1.8 })
            if (p.g > p.goal * 1.3) { S.hold = false; talk('¡Para, para!', 'oops'); confirm() }
          } else ruido.set(0)
        } else if (k === 'moler') {
          const sp = (G.turn || 0) / Math.max(dt, 0.001); G.speed += (sp - G.speed) * Math.min(1, dt * 6)
          const fast = G.speed > 3.1
          G.p += (G.turn || 0) * (fast ? 0.3 : 1); G.turn = 0
          ruido.set(clamp(G.speed * 0.016, 0, 0.05), 1300 + G.speed * 300)
          if (fast) { G.q = Math.max(0.2, G.q - dt * 0.3); const m = mort(); for (let n = 0; n < 2; n++) burst(m.x + (Math.random() - 0.5) * m.r, m.y - 6, [polvos[0].c, polvos[1].c], 1, 240); if (S.now - G.warn > 1300) { G.warn = S.now; talk('¡Más despacio, que se sale!', 'oops') } }
          if (G.p >= GRIND && !G.done) { G.done = true; ruido.set(0); const m = mort(); grade(G.q, 250 * G.q, m.x, m.y - m.r * 0.9); next() }
        } else if (k === 'mostrador') { K.t += dt; K.x += ((K.ok && S.now - K.ok > 620 ? 1.4 : 0) - K.x) * Math.min(1, dt * 9)
        } else if (k === 'filtrar') {
          F.t += dt
          for (const o of F.items) if (!o.gone && F.t > o.at + o.d) { o.gone = true; if (o.coal) { const [a, b] = posF(o); float('¡plof!', a, b, '#c9a4ff'); synth.tone(150, 0.12, 'sine', 0.1, 70) } }
          if (!F.done && F.items.every((o) => o.gone)) { F.done = true; const q = clamp(F.hit / CARBON - F.star * 0.08, 0, 1); grade(q, 120 * q, L.cx, L.wt + L.wh * 0.3); next() }
        } else if (k === 'dar') {
          D.t += dt
          if (D.t > D.from + D.dur + 0.05) { D.from = D.t + 0.45 + rd.next() * 0.75; D.dur = 0.78 - D.n * 0.09 }
          if (D.t > D.from && D.aa !== D.from) { D.aa = D.from; synth.tone(420, 0.3, 'triangle', 0.07, 560) }
          if (D.sp && !D.in && S.now - D.sp > 230) {
            D.in = true; const o = boca(), c = cama(), bx = c.x, by = c.py + 40 * c.k
            if (o > 0.42) { D.n++; D.qs.push(clamp(0.35 + o * 0.7, 0, 1)); D.sick = 1 - D.n * 0.23; const p = Math.round(110 * D.qs.at(-1)); add(p); float(`¡Ñam! +${p}`, bx, by - 50 * c.k, '#7dffb0', true); burst(bx, by, [FINAL, '#fff'], 10, 150); synth.tone(300, 0.12, 'sine', 0.14, 520); sfx.good() } else { D.miss++; add(-40); float('−40 ¡Al gorro!', bx, by - 50 * c.k, '#ff8a7a'); burst(bx, by - 6, [FINAL, '#bff5dc'], 20, 230); sfx.splash(); talk(any(['¡Con la boca cerrada, no!', '¡Espera al aaah!']), 'oops') }
            if (D.n >= 3) { D.done = true; const q = clamp(D.qs.reduce((a, b) => a + b, 0) / 3 - D.miss * 0.14, 0, 1); later(() => { grade(q, 150 * q, L.cx, L.wt + L.wh * 0.2); next(1100) }, 350) }
          }
          if (D.sp && S.now - D.sp > 620) { D.sp = null; D.in = false }
        } else if (k === 'mezclar' && X.on) { X.t += dt; ruido.set(0)
        } else if (k === 'mezclar') {
          const on = S.hold && M.sel && !M.sel.closing && M.sel.arrived
          M.flow = on ? Math.min(1, M.flow + dt / 0.9) : Math.max(0, M.flow - dt / 0.13)
          if (M.flow > 0 && M.sel && !M.sel.closing) {
            const l = M.layers.at(-1); l.v += (0.012 + 0.125 * M.flow) * dt * (on ? 1 : 0.6); ruido.set(0.02 + M.flow * 0.04, 700 + l.v * 2500)
            if (l.v > cant[M.i] + 0.045) { S.hold = false; talk('¡Que te pasas!', 'oops'); confirm() }
          } else ruido.set(0)
        } else if (k === 'calentar' && !C.done) {
          const Q = ZONES[C.i]
          C.gas += ((S.hold && !C.foam ? 1 : 0) - C.gas) * Math.min(1, dt / 0.28)
          C.T += (30 * C.gas - 0.095 * (C.T - 20)) * dt
          ruido.set(C.gas * 0.07, 260 + C.gas * 200)
          if (C.T > 70 && Math.random() < dt * (C.T - 66) * 0.5) synth.tone(260 + Math.random() * 380, 0.05, 'sine', 0.03, 700)
          const ins = C.T >= Q.z[0] && C.T <= Q.z[1]
          if (ins) { C.seen = true; C.inT += dt } else if (C.seen) C.out += dt
          if (C.T >= 97 && !C.foam) { C.foam = 0.9; C.boils++; S.hold = false; add(-120); float('−120 ¡Se sale!', L.cx - W * 0.08, L.wt + L.wh * 0.25, '#ff8a7a', true); sfx.splash(); sfx.bad(); S.shake = 0.4; talk('¡Que hierve! ¡Quita el fuego!', 'oops') }
          if (C.foam) { C.foam = Math.max(0, C.foam - dt); C.T -= 16 * dt; const f = heatPos(); for (let n = 0; n < 2; n++) S.parts.push({ x: f.x + (Math.random() - 0.5) * 20, y: f.y - f.h, vx: (Math.random() - 0.5) * 160, vy: -120 * Math.random(), at: S.now, life: 0.8, c: '#e9fff5', r: 4 + Math.random() * 5 }) }
          if (C.inT >= Q.t) {
            const q = clamp(1 - C.out * 0.085, 0.15, 1); grade(q, 400 * q, L.cx - W * 0.08, L.wt + L.wh * 0.22)
            C.i++; C.inT = 0; C.out = 0; C.seen = false
            if (C.i >= ZONES.length) { C.done = true; C.i = ZONES.length - 1; next() } else later(() => { if (S.run) talk('¡Ahora sube a la segunda zona: de 82 a 89 grados!') }, 900)
          }
        } else if (k === 'enrasar') {
          const on = S.hold && S.holdT >= 0.17 && !E.done
          E.flow = on ? Math.min(1, E.flow + dt / 1.1) : Math.max(0, E.flow - dt / 0.1)
          if (E.flow > 0 && !E.done) { E.lv += (2 + 22 * E.flow) * dt * (on ? 1 : 0.5); E.wob = 3; ruido.set(0.02 + E.flow * 0.04, 900 + (E.lv - LV0) * 22) } else { ruido.set(0); E.wob = Math.max(0, E.wob - dt * 5) }
          for (const d of E.drops) if (!d.hit && S.now - d.at > 260) { d.hit = true; if (!E.done) { E.lv += 0.4; E.wob = 1.6; synth.tone(900 + Math.random() * 300, 0.07, 'sine', 0.07, 1500) } }
          E.drops = E.drops.filter((d) => !d.hit)
          if (E.lv > 7 && !E.done) confirm()
        } else if (k === 'agitar') {
          Z.t += dt
          const tx = S.hold ? clamp((S.px - L.cx) * 0.5, -W * 0.2, W * 0.2) : 0, ty = S.hold ? clamp(S.py - (L.bench - L.wh * 0.45), -L.wh * 0.24, L.wh * 0.22) : 0
          Z.vy = ty - Z.y; Z.x += (tx - Z.x) * Math.min(1, dt * 18); Z.y += (ty - Z.y) * Math.min(1, dt * 22); Z.a += (clamp(Z.vy * 0.012, -0.7, 0.7) - Z.a) * Math.min(1, dt * 14)
        }
      } else ruido.set(0)
      // tarros: van a su sitio o encima del matraz
      for (const j of jars) {
        const up_ = j === M.sel, pouring = up_ && (M.flow > 0 || (S.hold && j.arrived))
        const tx = up_ ? L.fx - L.jh * 0.52 : j.tx, ty = up_ ? L.fy - L.fh - L.jw * 0.32 - 12 : j.ty
        j.x += (tx - j.x) * Math.min(1, dt * 11); j.y += (ty - j.y) * Math.min(1, dt * 11)
        j.arrived = up_ && Math.abs(j.x - tx) < 14 && Math.abs(j.y - ty) < 14
        j.tilt = (j.tilt || 0) + ((pouring ? 1.72 : up_ ? 0.5 : 0) - (j.tilt || 0)) * Math.min(1, dt * 12)
      }
      X.a += ((X.on ? 1 : 0) - X.a) * Math.min(1, dt * (X.on ? 14 : 7))
      if (S.shake) S.shake = Math.max(0, S.shake - dt)
      for (const p of S.parts) { p.x += p.vx * dt; p.y += p.vy * dt; if (!p.nog) p.vy += 420 * dt }
      S.parts = S.parts.filter((p) => S.now - p.at < p.life * 1000); S.floats = S.floats.filter((f) => S.now - f.at < 1300)
    }
    const polvoY = () => L.bench - Math.min(W * 0.62, 300) * 0.36 - 14 - L.wh * 0.24
    const heatPos = () => { const bh = clamp(L.wh * 0.2, 44, 80), h = Math.min(L.wh * 0.56, 260); return { x: W * 0.36, y: L.bench - bh - clamp(L.wh * 0.12, 26, 48), h, bw: Math.min(h * 0.42, W * 0.24), bh } }

    // ---------- dibujo ----------
    function paintBg() {
      bg = document.createElement('canvas'); bg.width = cv.width; bg.height = cv.height; const b = bg.getContext('2d'); b.scale(dpr, dpr)
      b.fillStyle = '#4a2c18'; b.fillRect(0, 0, W, H)
      if (back.ok) { const k = Math.max(W / 400, H / 700); b.drawImage(back, (W - 400 * k) / 2, 0, 400 * k, 700 * k) }
      const v = b.createLinearGradient(0, 0, 0, H); v.addColorStop(0, 'rgba(12,30,34,.55)'); v.addColorStop(0.6, 'rgba(10,38,40,.72)'); v.addColorStop(1, 'rgba(8,20,24,.8)'); b.fillStyle = v; b.fillRect(0, 0, W, H)
      const l = b.createRadialGradient(W / 2, L.bench - L.wh * 0.4, 10, W / 2, L.bench - L.wh * 0.4, W * 0.8); l.addColorStop(0, 'rgba(255,214,140,.34)'); l.addColorStop(1, 'rgba(255,214,140,0)'); b.fillStyle = l; b.fillRect(0, 0, W, H)
      A.drawBench(b, W, L.bench, H)
    }
    function chip(t, x, y, size = 13, bgc = 'rgba(12,30,34,.82)', c = '#fff') { g.font = `800 ${size}px system-ui, sans-serif`; const w = Math.min(W - 16, g.measureText(t).width + size * 1.6); g.fillStyle = bgc; A.rr(g, x - w / 2, y - size * 0.95, w, size * 1.9, size); g.fill(); A.text(g, t, x, y + 0.5, size, c, { weight: 800, max: w - 10 }) }
    function hint(t) { const w = S.btn ? W - 122 : W; g.font = '800 14px system-ui, sans-serif'; const sz = Math.min(14, 14 * (w - 40) / g.measureText(t).width); chip(t, w / 2, L.bench + 40, sz, 'rgba(255,224,102,.95)', '#3a2400') }

    const paint = {
      pesar(now) {
        const p = polvos[P.i], w = Math.min(W * 0.62, 300), f = p.g / p.goal
        A.drawScale(g, L.cx, L.bench, w, { grams: p.g, goal: p.goal, pile: f, color: p.c, now, ok: Math.abs(p.g - p.goal) / p.goal < 0.012 })
        const jh = clamp(L.wh * 0.24, 66, 110), jw = jh * 0.86, jy = polvoY() - jh * 0.28
        const t = P.flow > 0 || S.hold ? 1.95 + Math.sin(now / 40) * 0.05 : 0.35
        P.tilt = (P.tilt ?? 0.35) + (t - (P.tilt ?? 0.35)) * 0.25
        A.drawJar(g, L.cx - jh * 0.46, jy, jw, jh, { color: p.c, powder: true, tilt: P.tilt })
        chip(`${P.i + 1}/2 · ${p.n}`, L.cx, L.wt + 14, 15)
        hint(S.hold ? 'Suelta para parar' : 'Mantén pulsado para echar')
      },
      moler(now) {
        const m = mort()
        A.drawMortar(g, m.x, m.y, m.r, { grind: clamp(G.p / GRIND, 0, 1), ang: G.ang, rad: G.rad, c1: polvos[0].c, c2: polvos[1].c, now })
        if (!S.hold) { const a = now / 330; g.strokeStyle = 'rgba(255,224,102,.9)'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.ellipse(m.x, m.y, m.r * 1.18, m.r * 0.55, 0, a, a + 4.6); g.stroke(); const ex = m.x + Math.cos(a + 4.6) * m.r * 1.18, ey = m.y + Math.sin(a + 4.6) * m.r * 0.55; g.fillStyle = '#ffe066'; g.beginPath(); g.arc(ex, ey, 9, 0, 7); g.fill() }
        const bw = Math.min(W * 0.7, 300), bx = L.cx - bw / 2, by = L.wt + 30
        A.text(g, 'POLVO FINO', L.cx, by - 14, 13, '#fff'); g.fillStyle = 'rgba(0,0,0,.5)'; A.rr(g, bx, by, bw, 16, 8); g.fill(); g.fillStyle = '#ffd45a'; const f = clamp(G.p / GRIND, 0, 1); if (f > 0.04) { A.rr(g, bx + 2, by + 2, (bw - 4) * f, 12, 6); g.fill() }
        // velocímetro
        const vy = by + 40, vf = clamp(G.speed / 4.4, 0, 1); g.fillStyle = 'rgba(0,0,0,.5)'; A.rr(g, bx, vy, bw, 12, 6); g.fill(); g.fillStyle = '#23b566'; A.rr(g, bx + 2, vy + 2, bw * 0.7 - 2, 8, 4); g.fill(); g.fillStyle = '#e0483a'; A.rr(g, bx + bw * 0.71, vy + 2, bw * 0.29 - 2, 8, 4); g.fill()
        g.fillStyle = '#fff'; g.beginPath(); g.arc(bx + bw * vf, vy + 6, 9, 0, 7); g.fill(); g.strokeStyle = A.INK; g.lineWidth = 2; g.stroke(); A.text(g, 'velocidad', L.cx, vy + 24, 12, 'rgba(255,255,255,.85)', { weight: 700 })
        hint('Haz círculos con el dedo')
      },
      mezclar(now) {
        const y1 = L.jy(0) + L.jh / 2, y2 = L.jy(4) + L.jh / 2
        for (const y of [y1, y2]) { g.fillStyle = '#8b5a2b'; g.fillRect(4, y, W - 8, 6); g.fillStyle = '#4d2f16'; g.fillRect(4, y + 6, W - 8, 3) }
        for (const j of jars) if (j !== M.sel && !j.done) { const sh = j.shake && now - j.shake < 350 ? Math.sin(now / 22) * 5 : 0; A.drawJar(g, j.x + sh, j.y, L.jw, L.jh, { color: j.color, sub: j.sub, label: j.label, dim: j.bad }) }
        // receta
        const rw = Math.min(W * 0.4, 230), rh = Math.min(L.wh - 2 * (L.jh + 12) - 16, 200), rx = Math.max(10, W / 2 - 270), ry = L.bench - rh - 4, lh = (rh - 26) / 5
        g.save(); g.translate(rx + rw / 2, ry + rh / 2); g.rotate(-0.012); g.translate(-rw / 2, -rh / 2)
        g.fillStyle = 'rgba(0,0,0,.35)'; A.rr(g, 3, 5, rw, rh, 6); g.fill(); g.fillStyle = '#fffdf3'; A.rr(g, 0, 0, rw, rh, 6); g.fill(); g.fillStyle = '#1d9a5b'; A.rr(g, 0, 0, rw, 20, 6); g.fill(); A.text(g, 'RECETA', rw / 2, 11, 12, '#fff')
        buenos.forEach((b, i) => {
          const y = 23 + lh * (i + 0.5), cur = i === M.i, ok = i < M.i
          if (cur) { g.fillStyle = '#ffe98a'; A.rr(g, 3, y - lh / 2 + 1, rw - 6, lh - 2, 5); g.fill() }
          g.fillStyle = ok ? '#23b566' : cur ? '#c8283b' : '#9a8a70'; g.beginPath(); g.arc(14, y, Math.min(9.5, lh * 0.4), 0, 7); g.fill(); A.text(g, ok ? '✓' : i + 1, 14, y + 0.5, 11.5, '#fff')
          A.text(g, b[0], 28, y - lh * 0.21, Math.min(10.5, lh * 0.36), ok ? '#a89a80' : '#6b5234', { align: 'left', weight: 700 }); A.text(g, b[1], 28, y + lh * 0.17, Math.min(14, lh * 0.46), ok ? '#a89a80' : '#2a1708', { align: 'left', max: rw - 34 })
        })
        g.restore()
        // chorro y matraz
        const s = M.sel, tot = M.layers.reduce((a, l) => a + l.v, 0)
        if (s && M.flow > 0) { const y0 = L.fy - L.fh - 8, yl = L.fy - A.levelOf(tot) * L.fh; g.strokeStyle = s.color; g.lineWidth = 3 + M.flow * 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(L.fx, y0 - 6); g.lineTo(L.fx + Math.sin(now / 50), yl); g.stroke() }
        A.drawFlask(g, L.fx, L.fy, L.fh, L.fb, { layers: M.layers, now, mark: s && !s.closing ? tot - M.layers.at(-1).v + cant[M.i] : null, wob: M.flow > 0 ? 1.6 : 1 })
        if (s) A.drawJar(g, s.x, s.y, L.jw * 0.86, L.jh, { color: s.color, tilt: s.tilt, sel: false })
        if (X.a < 0.02) hint(!s ? `Toca: ${buenos[Math.min(4, M.i)].slice(0, 2).join(' ')}` : S.hold ? 'Suelta en la raya' : 'Mantén pulsado para echar')
        else oscuro(now)
      },
      calentar(now) {
        const f = heatPos(), Q = ZONES[C.i], ins = C.T >= Q.z[0] && C.T <= Q.z[1], heat = clamp((C.T - 22) / 66, 0, 1)
        A.drawBurner(g, f.x, L.bench, f.bh, C.gas, now); A.drawTripod(g, f.x, L.bench, f.y, f.bw * 0.95)
        A.drawFlask(g, f.x, f.y - 3, f.h, f.bw, { layers: M.layers, blend: C.i ? 1 : heat * 1.2 > 1 ? 1 : heat * 1.2, final: FINAL, boil: clamp((C.T - 48) / 50, 0, 1), now, marks: false })
        for (let k = 0; k < 5; k++) { const t = (now / 1900 + k / 5) % 1; g.globalAlpha = (1 - t) * heat * 0.5; g.fillStyle = '#fff'; g.beginPath(); g.arc(f.x + Math.sin(k * 2 + t * 4) * 12, f.y - f.h - 6 - t * 60, 5 + t * 12, 0, 7); g.fill() } g.globalAlpha = 1
        const th = Math.min(L.wh - 96, 330); A.drawThermo(g, W - 44, L.bench - 44, th, C.T, Q.z, ins, now)
        // en su punto
        const p = clamp(C.inT / Q.t, 0, 1), r = clamp(L.wh * 0.07, 19, 30), rx = f.x, ry = f.y - f.h * 0.2
        g.lineWidth = 7; g.strokeStyle = 'rgba(0,0,0,.45)'; g.beginPath(); g.arc(rx, ry, r, 0, 7); g.stroke(); g.strokeStyle = '#ffe066'; g.beginPath(); g.arc(rx, ry, r, -Math.PI / 2, -Math.PI / 2 + p * Math.PI * 2); g.stroke(); A.text(g, `${Math.ceil(Q.t - C.inT)}`, rx, ry + 1, r, '#fff', { stroke: 'rgba(0,0,0,.4)', sw: 4 })
        chip(`Punto ${C.i + 1} de 2 · de ${Q.z[0]} a ${Q.z[1]} °C`, W * 0.4, L.wt + 14, 14, ins ? 'rgba(20,130,76,.95)' : undefined)
        hint(S.hold ? 'Suelta para bajar el gas' : 'Mantén pulsado para dar gas')
      },
      enrasar(now) {
        const y0 = L.wt + 34, y1 = L.bench - 2, hw = Math.min(W * 0.17, 74), x = W * 0.54, mm = Math.min(5, (y1 - y0) / 62), lineY = y0 + (y1 - y0) * 0.36
        A.drawBulb(g, W * 0.15, L.bench - 4, Math.min(34, W * 0.085), clamp(L.wh * 0.24, 50, 92), clamp(0.55 + ((E.lv - LV0) / -LV0) * 0.45, 0, 1.12), FINAL)
        const ly = lineY - E.lv * mm
        g.save(); g.beginPath(); g.rect(x - hw - 30, y0 - 8, hw * 2 + 60, y1 - y0 + 8); g.clip()
        if (E.flow > 0) { g.strokeStyle = 'rgba(190,235,255,.9)'; g.lineWidth = 3 + E.flow * 7; g.beginPath(); g.moveTo(x, y0 - 10); g.lineTo(x + Math.sin(now / 45), ly); g.stroke() }
        A.drawNeck(g, x, y0, y1, lineY, hw, E.lv, mm, mix(FINAL, '#ffffff', 0.12), now, E.wob)
        for (const d of E.drops) { const t = clamp((now - d.at) / 260, 0, 1), dy = y0 + (ly - y0) * t * t; g.fillStyle = '#d4f3ff'; g.beginPath(); g.moveTo(x, dy - 11); g.quadraticCurveTo(x + 7, dy, x, dy + 5); g.quadraticCurveTo(x - 7, dy, x, dy - 11); g.fill() }
        g.restore()
        // raya de aforo
        g.strokeStyle = '#ff3b4e'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(x - hw - 22, lineY); g.lineTo(x + hw + 22, lineY); g.stroke(); A.text(g, 'AFORO', x + hw + 24, lineY - 1, 12, '#ff8a94', { align: 'left', stroke: 'rgba(0,0,0,.55)', sw: 3 })
        if (E.lv > -14 && !E.done) { g.strokeStyle = 'rgba(255,224,102,.95)'; g.lineWidth = 2; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(x - hw - 14, ly); g.lineTo(x, ly); g.stroke(); g.setLineDash([]); g.fillStyle = '#ffe066'; g.beginPath(); g.moveTo(x - hw - 12, ly); g.lineTo(x - hw - 24, ly - 7); g.lineTo(x - hw - 24, ly + 7); g.fill() }
        // cuentagotas
        g.fillStyle = '#c8283b'; A.rr(g, x - 13, L.wt - 6, 26, 20 - (S.hold ? 4 : 0), 9); g.fill(); g.strokeStyle = A.INK; g.lineWidth = 1.5; g.stroke(); g.fillStyle = 'rgba(210,240,255,.95)'; g.beginPath(); g.moveTo(x - 7, L.wt + 14); g.lineTo(x + 7, L.wt + 14); g.lineTo(x + 3, L.wt + 34); g.lineTo(x - 3, L.wt + 34); g.closePath(); g.fill(); g.stroke()
        if (E.done) chip(Math.abs(E.lv) < 0.05 ? '0,0 mm' : `${E.lv > 0 ? '+' : '−'}${coma(Math.abs(E.lv))} mm`, x, lineY + 46, 18, 'rgba(12,30,34,.9)', '#ffe066')
        hint(E.lv > -7 ? 'Toques cortos: gota a gota' : S.hold ? 'Suelta antes de la raya' : 'Mantén pulsado para echar agua')
      },
      mostrador(now) {
        const q = grid(), c = K.list[Math.min(K.i, K.list.length - 1)], h = q.y0 - L.wt - 30, s = Math.min(h * 1.02, W * 0.42, 220), y = q.y0 - 8, malos = Object.keys(K.bad).length
        const cx = Math.max(s / 2 + 4, W / 2 - 250) + K.x * W * 0.6, hop = K.ok ? Math.abs(Math.sin((now - K.ok) / 90)) * 9 : Math.sin(now / 260) * 2
        putCara(c.k, K.ok ? 'happy' : malos || K.t > 7 ? 'sad' : 'oops', cx, y - Math.max(0, hop), s)
        g.fillStyle = '#c98a4a'; g.fillRect(0, y - 2, W, 7); g.fillStyle = '#4d2f16'; g.fillRect(0, y + 5, W, 3); g.fillStyle = 'rgba(70,40,18,.75)'; g.fillRect(0, y + 8, W, L.bench - y - 8)
        chip(`${K.i + 1}/${K.list.length} · ${c.k === 'camille' ? 'Camille' : c.k[0].toUpperCase() + c.k.slice(1)}`, W / 2, L.wt + 13, 14)
        if (K.x > -0.3 && K.x < 0.4) { const bx = cx + s / 2 + 8, bw = Math.min(W - bx - 8, 270); A.bubble(g, K.ok ? c.ok : c.t, bx, y - s * 0.52, bw, clamp(W * 0.039, 13, 17)) }
        const f = clamp(1 - Math.max(0, K.t - 2.6) / 9, 0, 1), bw = Math.min(W * 0.45, 200), bx = Math.min(W - bw - 12, W / 2 + 60); if (!K.ok) { A.text(g, 'paciencia', bx + bw / 2, y - 24, 11, '#fff', { weight: 700 }); g.fillStyle = 'rgba(0,0,0,.5)'; A.rr(g, bx, y - 16, bw, 9, 4.5); g.fill(); g.fillStyle = f > 0.5 ? '#23c56f' : f > 0.25 ? '#f4a524' : '#e0483a'; if (f > 0.04) { A.rr(g, bx + 1, y - 15, (bw - 2) * f, 7, 3.5); g.fill() } }
        c.op.forEach((o, n) => { const [a, b] = q.at(n); A.drawProduct(g, a, b, q.cw, q.ch, PRODUCTOS[o], { bad: K.bad[o], good: K.ok && o === c.p }) })
        hint('Toca lo que necesita')
      },
      filtrar(now) {
        const v = vaso(); A.drawBeaker(g, v.x, v.y, v.w, v.h, M.layers.map((l) => l.color), now)
        const r = clamp(W * 0.058, 21, 30)
        for (const o of F.items) if (!o.gone && F.t > o.at) { const [x, y, k] = posF(o), z = Math.min(1, k * 7); o.coal ? A.drawCoal(g, x, y, r * z, now) : A.drawStar(g, x, y, r * 0.95 * z, Math.sin(now / 240 + o.w) * 0.4) }
        chip(`Carbón fuera: ${F.hit}/${CARBON}`, L.cx, L.wt + 13, 14); hint('Toca el carbón, no las estrellas')
      },
      dar(now) {
        const c = cama(), o = boca(), t = D.sp ? clamp((now - D.sp) / 230, 0, 1) : 0, b = D.sp ? clamp((now - D.sp - 260) / 330, 0, 1) : 0
        g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(c.x, L.bench + 2, 34 * c.k, 6, 0, 0, 7); g.fill()
        A.drawPina(g, c.x, c.py + 24 * c.k, c.k * 1.05, { sick: D.sick, mood: 'sick', now, open: o })
        const hx = Math.min(W - 40, c.x + 78 * c.k), hy = c.py + 62 * c.k, mx = c.x + 10 * c.k, my = c.py + 41 * c.k, u = t * (1 - b), e = u * u * (3 - 2 * u)
        A.drawSpoon(g, hx + (mx - hx) * e, hy + (my - hy) * e - Math.sin(e * Math.PI) * 18, c.k * 0.62, FINAL, !D.sp || !D.in)
        if (o > 0.4) A.text(g, '¡Aaaah!', c.x, c.py - 52 * c.k, 30, '#ffe066', { font: A.LILITA, weight: 400, stroke: '#7a1020', sw: 7 })
        for (let i = 0; i < 3; i++) A.text(g, '🥄', L.cx + (i - 1) * 44, L.wt + 24, 30, i < D.n ? '#fff' : 'rgba(255,255,255,.28)')
        hint('Toca cuando abra la boca')
      },
      agitar(now) {
        const r = Math.min(W * 0.19, L.wh * 0.16), nh = r * 1.5, y = L.bench - L.wh * 0.45, p = clamp(Z.n / SHAKES, 0, 1)
        if (p > 0) { const gl = g.createRadialGradient(L.cx + Z.x, y + Z.y, 5, L.cx + Z.x, y + Z.y, r * 3.4); gl.addColorStop(0, `rgba(125,255,190,${0.6 * p})`); gl.addColorStop(1, 'rgba(125,255,190,0)'); g.fillStyle = gl; g.fillRect(0, L.wt - 20, W, L.wh + 20) }
        g.save(); g.translate(L.cx + Z.x, y + Z.y); g.rotate(Z.a); A.drawBulb(g, 0, r * 1.6, r, nh, 1 - Math.abs(Z.a) * 0.12, mix('#2aa87c', '#7dffc8', p), true); g.restore()
        if (!S.hold) { const o = Math.sin(now / 170) * 26; A.text(g, '👆', L.cx + r * 1.9, y + o, 38, '#fff') ; A.text(g, '↕', L.cx - r * 1.9, y, 46, '#ffe066') }
        const bw = Math.min(W * 0.7, 300), bx = L.cx - bw / 2, by = L.wt + 26; A.text(g, `¡AGITA! ${Math.min(Z.n, SHAKES)}/${SHAKES}`, L.cx, by - 12, 15, '#fff'); g.fillStyle = 'rgba(0,0,0,.5)'; A.rr(g, bx, by, bw, 16, 8); g.fill(); g.fillStyle = '#7dffb0'; if (p > 0.04) { A.rr(g, bx + 2, by + 2, (bw - 4) * p, 12, 6); g.fill() }
        hint('Arriba y abajo, sin soltar')
      },
    }
    // El apagón: solo se ve lo que alumbra el dedo
    function oscuro(now) {
      const sx = X.x * W, sy = swY(), r = clamp(W * 0.2, 70, 110); A.drawSwitch(g, sx, sy, !X.on)
      const gr = g.createRadialGradient(X.lx, X.ly, r * 0.35, X.lx, X.ly, r); gr.addColorStop(0, 'rgba(4,6,14,0)'); gr.addColorStop(1, `rgba(4,6,14,${0.985 * X.a})`); g.fillStyle = gr; g.fillRect(-20, L.wt - 6, W + 40, H)
      if (!X.on) return
      for (const [a, b, n] of [[0.26, 0.6, 0], [0.74, 0.62, 2], [0.5, 0.06, 4]]) { const x = a * W, y = L.wt + b * L.wh, d = Math.hypot(x - X.lx, y - X.ly), blink = Math.sin(now / 420 + n * 2) > -0.2 ? 1 : 0; A.drawEyes(g, x, y, 1.1, clamp((d - r) / 60, 0, 1) * blink * X.a) }
      hint('Arrastra el dedo: es tu linterna 🔦')
    }
    // Piñita se toma el antídoto y sale todo el grupo a celebrarlo
    const GENTE = ['antonio', 'esther', 'pablo', 'cristina', 'miguel', 'mario', 'alvarito', 'andrea', 'michel', 'camille', 'carmen', 'claudia', 'paula']
    function grupo(now, t, k) { // dos gradas por encima de Piñita y dos personas a su derecha (Mabel va a la izquierda): se ve a los 14
      const w = Math.min(W, 560), fs = Math.min(w * 0.2, H * 0.12), yB = L.bench - 100 * k + fs * 0.3
      const filas = [[7, yB - fs * 0.68, (i) => W / 2 + (i - 3) * w * 0.142], [4, yB, (i) => W / 2 + (i < 2 ? i - 2.2 : i - 0.8) * w * 0.18], [2, L.bench, (i) => L.cx + 44 * k + fs * (0.4 + i * 0.68)]]
      let j = 0
      filas.forEach(([n, y, xDe], fila) => {
        for (let i = 0; i < n; i++, j++) {
          const z = clamp((t - 0.25 - j * 0.08) * 3.2, 0, 1), up = z < 1 ? z * (1.9 - 0.9 * z) : 1
          if (z > 0) putCara(GENTE[j], 'happy', xDe(i), y + (1 - up) * fs * 1.1 - Math.abs(Math.sin(now / 190 + j * 1.3)) * fs * 0.09 * z, fs)
        }
        if (fila === 2) return
        const h = fila ? L.bench - y + 3 : fs * 0.7
        g.fillStyle = '#b3172e'; g.fillRect(0, y - 3, W, h)
        g.fillStyle = 'rgba(255,255,255,.1)'; for (let q = 0; q < W; q += 26) g.fillRect(q + fila * 13, y, 12, h - 3)
        g.fillStyle = '#ffd45a'; g.fillRect(0, y - 3, W, 4)
      })
    }
    function paintFinal(now) {
      const t = (now - S.finalAt) / 1000 + (S.late ? 0 : 1.5), { k: k0, py } = cama(), k = k0 * (1 - 0.28 * clamp((t - 3.3) * 4, 0, 1)), cured = clamp((t - 1.7) / 1.5, 0, 1), happy = t > 3.3
      if (happy) { g.save(); g.translate(L.cx, py - 10); g.rotate(now / 2600); g.fillStyle = 'rgba(255,224,102,.2)'; for (let i = 0; i < 12; i++) { g.rotate(Math.PI / 6); g.beginPath(); g.moveTo(0, 0); g.lineTo(-W * 0.16, -H); g.lineTo(W * 0.16, -H); g.fill() } g.restore() }
      const jump = happy ? Math.abs(Math.sin((t - 3.3) * 4.4)) * 26 * Math.max(0.35, 1 - (t - 3.3) * 0.12) : 0
      if (happy) grupo(now, t - 3.3, k)
      A.drawBench(g, W, L.bench, H)
      g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(L.cx, L.bench + 2, 34 * k, 6, 0, 0, 7); g.fill()
      A.drawPina(g, L.cx + (happy || S.late ? 0 : Math.sin(now / 24) * 5 * cured), L.bench - 38 * k - jump, k * 1.05 * (happy || S.late ? 1 : 1 + cured * 0.1), { sick: (1 - cured) * (S.late ? 1 : D.sick), mood: happy ? 'happy' : t > 1.5 && S.late ? 'drink' : S.late ? 'sick' : 'idle', now })
      const ms = Math.min(W * 0.34, 190); putCara('mabel', happy ? 'happy' : 'idle', Math.max(2 + ms / 2, W / 2 - 230), L.bench - (happy ? Math.abs(Math.sin(t * 6)) * 9 : 0), ms)
      if (t < 3.3 && S.late) { // el matraz se vuelca en la boca
        const a = clamp((t - 0.5) / 0.8, 0, 1), fx = L.cx + (70 - a * 6) * k, fy = py + (8 - (1 - a) * 50) * k, rot = -a * 1.9, br = 14 * k
        g.save(); g.translate(fx, fy); g.rotate(rot); A.drawBulb(g, 0, br * 1.2, br, br * 1.5, clamp(1 - cured * 0.9, 0.05, 1), '#5ff0b4'); g.restore()
        if (t > 1.4 && t < 3.1) { const L0 = br * 2.2, mx = fx + Math.sin(rot) * L0, my = fy - Math.cos(rot) * L0; g.strokeStyle = '#5ff0b4'; g.lineWidth = 5 * k * 0.8; g.lineCap = 'round'; g.beginPath(); g.moveTo(mx, my); g.quadraticCurveTo(L.cx + 10 * k, my + 4, L.cx + 1, py + 40 * k); g.stroke(); if (!S.glug || now - S.glug > 240) { S.glug = now; synth.tone(240 + cured * 200, 0.09, 'sine', 0.12, 420 + cured * 200) } }
      }
      if (t < 3.2) { A.text(g, !S.late ? '¿Habrá funcionado…?' : t < 1.4 ? 'Antídoto listo…' : 'Glu, glu, glu…', L.cx, H * 0.2, Math.min(38, W * 0.095), '#fff', { font: A.LILITA, weight: 400, stroke: '#0c3a2a', sw: 8 }); chip(S.late ? 'Vía oral · dosis única · de un trago' : 'Mabel cruza los dedos', L.cx, H * 0.2 + 40, 14) }
      if (t > 3.3 && !S.boom) { S.boom = true; musica.play('joy', 1); sfx.star(); later(() => sfx.level(), 250); S.flash = now; for (let i = 0; i < 4; i++) burst(W * (0.2 + 0.2 * i), py - 40, ['#ffe066', '#ff5a6e', '#7dffb0', '#7fd3ff', '#fff'], 26, 420); talk('¡Tómate esto, Navidad!', 'happy') }
      if (happy && t < 10 && now - (S.cohete || 0) > 480) { S.cohete = now; const x = W * (0.1 + Math.random() * 0.8), y = H * (0.1 + Math.random() * 0.36), c = any([['#ffe066', '#fff'], ['#ff5a6e', '#ffd1d8'], ['#7dffb0', '#fff'], ['#7fd3ff', '#fff'], ['#ff9cf0', '#fff']]); burst(x, y, c, 24, 260); synth.noise(0.22, 0.09, 1800, 200) }
      if (happy && Math.random() < 0.3) S.parts.push({ x: Math.random() * W, y: -6, vx: (Math.random() - 0.5) * 40, vy: 60, at: now, life: 1.6, c: any(['#ffe066', '#ff5a6e', '#7dffb0', '#7fd3ff']), r: 3 })
      if (happy) { const z = Math.min(1, (t - 3.3) * 4), e = z < 1 ? z * (1.6 - 0.6 * z) : 1; g.save(); g.translate(L.cx, H * 0.17); g.scale(e, e); A.text(g, '¡PIÑITA', 0, 0, Math.min(60, W * 0.145), '#ffe066', { font: A.LILITA, weight: 400, stroke: '#7a1020', sw: 10 }); A.text(g, 'ESTÁ SALVADA!', 0, Math.min(60, W * 0.145) * 0.95, Math.min(50, W * 0.118), '#fff', { font: A.LILITA, weight: 400, stroke: '#7a1020', sw: 10 }); g.restore() }
      if (t > 4.3) {
        const a = clamp((t - 4.3) * 3, 0, 1); g.globalAlpha = a; chip(S.late ? 'Por los pelos… pero salvada' : `Pureza: ${pureza()} % · ${titulo()}`, L.cx, H * 0.17 + Math.min(60, W * 0.145) * 1.95, 15, 'rgba(16,110,66,.95)')
        g.save(); g.translate(L.cx, L.bench + 37); g.rotate(-0.025); g.fillStyle = '#efe4c8'; A.rr(g, -W * 0.42, -21, W * 0.84, 42, 4); g.fill(); A.text(g, '«¡Maldita boticaria! Esto no queda así…»', 0, -6, 13.5, '#3a1a1a', { weight: 800, max: W * 0.8 }); A.text(g, 'Firmado: ???', 0, 11, 12, '#a01828', { max: W * 0.8 }); g.restore(); g.globalAlpha = 1
      }
      if (S.flash) { const f = 1 - (now - S.flash) / 420; if (f > 0) { g.fillStyle = `rgba(255,255,255,${f})`; g.fillRect(0, 0, W, H) } }
      if (t > 10) epilogo()
    }
    // «Breaking Bata»: Mabel con sombrero negro delante de la autocaravana. Dura 8 s y se salta tocando.
    let desierto = null
    function epilogo() {
      if (S.ep || S.over) return
      S.ep = S.now; S.parts = []; S.floats = []; musica.stop(0.3)
      ;[[165, 0], [196, 0.22], [220, 0.44], [165, 0.88], [147, 1.1], [165, 1.5]].forEach(([f, d]) => { synth.tone(f * 1.06, 0.55, 'sawtooth', 0.05, f, d); synth.tone(f / 2, 0.7, 'triangle', 0.11, null, d) }) // guitarra polvorienta
    }
    function paintEpilogo(now) {
      const t = (now - S.ep) / 1000, pop = (d) => { const z = clamp((t - d) * 4, 0, 1); return z < 1 ? z * (1.6 - 0.6 * z) : 1 }
      if (!desierto || desierto.width !== cv.width || desierto.height !== cv.height) { desierto = document.createElement('canvas'); desierto.width = cv.width; desierto.height = cv.height; const b = desierto.getContext('2d'); b.scale(dpr, dpr); A.drawDesert(b, W, H) }
      g.drawImage(desierto, 0, 0, W, H)
      const ms = Math.min(W * 0.5, H * 0.36, 300), mx = W / 2 - ms * 0.42, px = W / 2 + ms * 0.52, k = ms / 92, cw = Math.min(W * 0.56, H * 0.36, 380)
      A.drawCaravan(g, W / 2 + W * 0.02, H - ms * 0.86, cw, now)
      // título: dos casillas de la tabla periódica
      const s = Math.min(W * 0.18, H * 0.105, 92), y0 = 58 + H * 0.02, x0 = W / 2 - s * 1.78, f = { font: A.LILITA, weight: 400, align: 'left', stroke: '#0c2a1c', sw: 7 }
      for (const [i, sy, n, resto] of [[0, 'Br', 35, 'eaking'], [1, 'Ba', 56, 'ta']]) {
        const z = pop(0.25 + i * 0.55), x = x0 + i * s * 1.1, y = y0 + i * s * 1.1; if (z <= 0) continue
        g.save(); g.translate(x + s / 2, y + s / 2); g.scale(z, z); A.drawTile(g, -s / 2, -s / 2, s, sy, n); g.restore()
        g.globalAlpha = clamp((t - 0.45 - i * 0.55) * 4, 0, 1); A.text(g, resto, x + s * 1.12, y + s * 0.6, s * 0.84, '#fff', f); g.globalAlpha = 1
      }
      const habla = t > 3.4
      A.drawPina(g, px, H - 26 * k, k * 0.8, { mood: habla ? 'happy' : 'idle', now }); A.drawShades(g, px, H - 26 * k, k * 0.8)
      putCara('heisen', habla ? 'happy' : 'idle', mx, H + ms * 0.02 - (habla ? 0 : Math.sin(now / 500) * 1.5), ms)
      const sz = clamp(W * 0.047, 16, 23), yb = H - ms * 0.99 - 12, bw = Math.min(W - 24, 420)
      if (t > 1.7 && !habla) A.speech(g, 'Oye… ¿y tú quién eres?', px, yb, bw, sz, px, W)
      if (habla) { const z = pop(3.4); g.save(); g.translate(mx, yb); g.scale(z, z); g.translate(-mx, -yb); A.speech(g, 'Yo soy la que receta.', mx, yb, bw, sz * 1.12, mx, W); g.restore(); if (!S.epTon) { S.epTon = true; synth.tone(82, 1.4, 'triangle', 0.2); synth.tone(98, 1.4, 'sawtooth', 0.04); sfx.boom() } }
      if (t > 5) { g.globalAlpha = clamp((t - 5) * 3, 0, 1); chip('El azul es de otra serie. Lo nuestro es verde menta.', W / 2, y0 + s * 2.1 + 26, 13); g.globalAlpha = 1 }
      if (t < 0.4) { g.fillStyle = `rgba(0,0,0,${1 - t / 0.4})`; g.fillRect(0, 0, W, H) }
      if (t > 8) endNow()
    }
    const titulo = () => TITULOS.find(([p]) => pureza() >= p)[1]
    const pureza = () => Math.round((S.q.reduce((a, b) => a + b, 0) / NOTAS) * 100)

    function draw(now) {
      if (!bg) paintBg()
      g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(bg, 0, 0); g.setTransform(dpr, 0, 0, dpr, 0, 0)
      if (S.shake) g.translate(Math.sin(now / 17) * S.shake * 12, Math.cos(now / 21) * S.shake * 8)
      if (S.ep) paintEpilogo(now)
      else if (S.stage === 'final') paintFinal(now)
      else if (S.stage === 'play') {
        if (STEPS[S.step]?.k !== 'dar') A.drawBed(g, L.bedX, L.bedY, L.bs, S.left / TIME, now) // en las cucharadas ya está en grande
        const st = STEPS[Math.min(S.step, STEPS.length - 1)]; if (st) paint[st.k](now)
      } else { const k = Math.min(W * 0.0062, H * 0.0034); A.drawBed(g, L.cx, H * 0.27, k * 1.25, 0.2, now) }
      for (const p of S.parts) { g.globalAlpha = clamp(1.4 - ((now - p.at) / (p.life * 1000)) * 1.4, 0, 1); g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.fill() } g.globalAlpha = 1
      for (const f of S.floats) { const t = (now - f.at) / 1300, sz = (f.big ? 27 : 22) * Math.min(1, 0.4 + t * 8); g.globalAlpha = clamp((1 - t) * 2.2, 0, 1); A.text(g, f.t, clamp(f.x, 74, W - 74), f.y - t * 42, sz, f.c, { stroke: 'rgba(20,10,0,.85)', sw: 6, font: A.LILITA, weight: 400, max: W - 24 }) } g.globalAlpha = 1
    }

    // ---------- final ----------
    function finale() {
      if (S.stage !== 'play') return
      S.stage = 'final'; S.run = false; setStage('final'); setBanner(null); setBtn(false); clearTimeout(bannerT); ruido.stop()
      S.finalAt = S.now; S.parts = []; S.floats = []
      if (!S.late) { S.saved = Math.ceil(S.left); add(500 + Math.round(S.left * 15)) }
      musica.volume(1)
    }
    function endNow() {
      if (S.over) return; S.over = true; musica.play('joy', 1)
      onDone({
        pts: Math.round(S.score), saved: !S.late,
        rows: [['🧪 Pureza de la fórmula', `${pureza()} %`], ['🎓 Título', titulo()], ['📏 Enrasado', S.enr == null ? 'sin hacer' : Math.abs(S.enr) < 0.05 ? '¡clavado!' : `a ${coma(Math.abs(S.enr))} mm`], ['🍍 Piñita salvada', S.late ? 'por los pelos' : `con ${S.saved} s de sobra`], ['⚗️ Puntos de laboratorio', Math.round(S.score)]],
      })
    }

    let raf = 0, last = performance.now(), hudAt = 0
    function frame(ts) {
      raf = requestAnimationFrame(frame)
      const dt = Math.min(0.05, Math.max(0, (ts - last) / 1000)); last = ts; S.now += dt * 1000
      update(dt); draw(S.now)
      if (S.run && S.now - hudAt > 200) { hudAt = S.now; push() }
    }
    raf = requestAnimationFrame(frame)
    ;[...K.list.flatMap((c) => [[c.k, 'oops'], [c.k, 'happy'], [c.k, 'sad']]), ...GENTE.map((k) => [k, 'happy']), ['mabel', 'happy'], ['mabel', 'idle'], ['heisen', 'idle'], ['heisen', 'happy']].forEach(([k, m], i) => later(() => cara(k, m), 60 * i)) // poco a poco, para no dar tirones
    api.current = {
      begin() { if (S.stage !== 'intro') return; S.stage = 'play'; setStage('play'); goStep(0) },
      skip: startStep, confirm, goStep,
    }
    if (new URLSearchParams(location.search).get('bot')) window.__lab = { S, P, G, M, C, E, Z, K, F, X, D, grid, posF, boca, swY, polvos, jars, buenos, cant, ZONES, get L() { return L }, mort, api: api.current, STEPS }
    return () => {
      cancelAnimationFrame(raf); clearTimeout(bannerT); timers.forEach(clearTimeout); timers = []; ro.disconnect(); ruido.stop()
      cv.removeEventListener('pointerdown', down); cv.removeEventListener('pointermove', move); cv.removeEventListener('pointerup', up); cv.removeEventListener('pointercancel', up); cv.removeEventListener('lostpointercapture', up); cv.removeEventListener('contextmenu', noMenu)
    }
  }, [])

  const B = banner != null ? STEPS[banner] : null
  return (
    <div className="lab-wrap">
      <canvas ref={canvasRef} className="lab-canvas" />
      {stage !== 'intro' && <div className="lab-hud"><HUD left={stage === 'final' ? null : hud.left} total={TIME} score={base + hud.score} extra={<span className="pill">🧪 {Math.min(hud.step + 1, STEPS.length)}/{STEPS.length}</span>} /></div>}
      {stage === 'play' && <div className="lab-strip">
        <img key={say.id} className={say.mood} src={bustSrc(SOMBRERO.includes(STEPS[hud.step]?.k) ? 'heisen' : 'mabel', say.mood, true)} alt="Mabel" draggable={false} />
        {say.t && <p key={'t' + say.id}>{say.t}</p>}
      </div>}
      {B && <div className="lab-banner" onPointerDown={() => api.current.skip()}>
        <div key={banner}><small>PASO {banner + 1} DE {STEPS.length}</small><h3>{B.name}</h3><p>{B.how}</p><em>Toca para empezar ▶</em></div>
      </div>}
      {stage === 'play' && btn && <button className="lab-ok" onPointerDown={(e) => { e.preventDefault(); api.current.confirm() }}>✓ Listo</button>}
      {stage === 'intro' && <div className="lab-intro">
        <div className="lab-nota"><b>¡Ja, ja, ja!</b> Le he echado <b>jarabe de carbón caducado</b> a la leche de Piñita. ¡A ver quién la cura ahora!<i>Firmado: ???</i></div>
        <div className="lab-mabel"><img src={bustSrc('mabel', 'happy', true)} alt="Mabel" draggable={false} /><p>¡Tranquilos! Ya tenemos los ingredientes. El antídoto <b>lo formulamos nosotros</b>.</p></div>
        <button className="btn-lab" onClick={() => { sfx.go(); api.current.begin() }}>🧪 ¡Al laboratorio!</button>
        <small>{STEPS.length} pasos · {TIME / 60} minutos para salvar a Piñita</small>
      </div>}
    </div>
  )
}
