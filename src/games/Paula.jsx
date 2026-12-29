import { useEffect, useRef, useState } from 'react'
import { makeRng } from './rng'
import { Ready, HUD, Summary } from './common'
import { sfx } from './sfx'
import { studentSrc, paulaSrc, guiriSrc, marioSrc, bgSrc, espetoSrc, PEOPLE, GUIRIS } from './paulaArt'
import { fondoSrc, foodSrc } from './paulaFondos'
import './paula.css'

// Miss Paula (juego de Paula: profe de inglés de Vélez-Málaga y futura mamá). 225 s en 3 fases.
//  1) La clase de Miss Paula (0-85 s): los del grupo son sus alumnos. Toca al que haga una trastada antes de
//     que la líe (+100 y rapidez), pero no al que se porta bien (−30). Si alguien levanta la mano ✋, tócalo y
//     contesta su duda de inglés (+120 y rapidez; fallo −40). Lunes → día de examen (chuletas) → fiesta.
//     Angelitos: hay quien hace algo bueno, y no se toca (−60). El lunes van en verde; desde el examen todos los
//     globos son iguales y hay que leerlos. Órdenes de la pizarra (ORDERS), con las trastadas en marcha: pasar
//     lista en orden, recordar quién tenía la chuleta y pasar lista al revés. +60 por alumno y rapidez; fallo −40.
//  2) Chiringuito en Torre del Mar (85-155 s): los guiris piden en inglés. Pon espetos en la barca y recógelos
//     dorados, llena la bandeja y toca la mesa para servir. Mesa completa: +60 por cosa y propina por rapidez.
//  3) Los antojos de Paula (155-225 s): Mario corre con la cesta (arrastra el dedo). Atrapa el antojo que pide
//     Paula (+60), 3 seguidos lo cumplen (+150). Otra comida −20 y lo prohibido para una embarazada −80.
// Racha de aciertos: x1.5 (3), x2 (6), x2.5 (10), x3 (15).
const TIME = 225
const P2 = 85000, P3 = 155000
const PHASES = [
  { at: 0, name: 'La clase de Miss Paula', desc: 'Pilla las trastadas, deja a los buenos y cumple la pizarra 📋' },
  { at: P2, name: 'Chiringuito en Torre del Mar', desc: 'Los guiris piden en inglés: ¡sirve rápido!' },
  { at: P3, name: 'Los antojos de Paula', desc: 'Mario, atrapa lo que pida… ¡y nada prohibido!' },
]
const phaseAt = (t) => (t < P2 ? 0 : t < P3 ? 1 : 2)
const multOf = (st) => (st >= 15 ? 3 : st >= 10 ? 2.5 : st >= 6 ? 2 : st >= 3 ? 1.5 : 1)
const pickR = (arr) => arr[Math.floor(Math.random() * arr.length)]

// ---------- fase 1: la clase ----------
const STAGES = [
  { until: 30000, board: 'Monday · Lesson 1', every: 1300, max: 3, life: 3400, mix: { mis: 0.58, hand: 0.2, good: 0.22 } },
  { until: 60000, board: 'EXAM DAY 📝 · Silence!', every: 1150, max: 3, life: 3100, mix: { cheat: 0.32, mis: 0.25, hand: 0.15, good: 0.28 } },
  { until: P2, board: 'Christmas party 🎉', every: 950, max: 4, life: 2700, mix: { mis: 0.54, hand: 0.16, good: 0.3 } },
]
const ORDERS = [
  { at: 9000, kind: 'list', n: 3, life: 8000 }, { at: 20000, kind: 'list', n: 4, life: 9000 },
  { at: 33000, kind: 'memo', n: 3, life: 7000 }, { at: 46500, kind: 'memo', n: 4, life: 8000 },
  { at: 61500, kind: 'back', n: 3, life: 8500 }, { at: 73000, kind: 'back', n: 4, life: 9500 },
]
const MEMO_SHOW = 1900 // ms que se ven las chuletas
const ORDER_TXT = {
  list: ['ROLL CALL 📋 · tócalos en orden', 'Roll call! In order, please 📋'],
  back: ['BACKWARDS! 🔄 · del último al primero', '¡Ahora al revés! Backwards! 🔄'],
  memo: ['WHO WAS IT? 🕵️ · tócalos a todos', '¡Chuletas! Fíjate bien 👀'],
}
const GOODS = [
  ['📖', 'Leyendo en inglés'], ['✏️', 'Haciendo los deberes'], ['🧹', 'Barriendo la clase'], ['🍎', 'Manzana para la seño'],
  ['🤓', 'Repasando los verbos'], ['💡', 'Ayudando a un compañero'], ['🎁', 'Regalo para Miss Paula'], ['🎶', 'Ensayando el villancico'],
]
const GOOD_EXAM = ['📝', 'Repasando su examen']
const HAND_LIFE = 6500
const KIDS = {
  antonio: { e: '💪', mis: 'Flexiones en el pupitre', scold: 'Antonio, ¡las pesas al gimnasio! 🏋️', q: ['bombero', 'Firefighter', 'Fireworker'] },
  pablo: { e: '🚬', mis: 'Fumando por la ventana', scold: 'Pablo, that cigarette… OUT! 🚭', q: ['mechero', 'Lighter', 'Fighter'] },
  michel: { e: '✍️', mis: 'Escribiendo su novela', scold: 'Michel, less novel and more English 📚', q: ['bigote', 'Moustache', 'Beardy'] },
  mario: { e: '🎖️', mis: 'Pasando revista a la clase', scold: 'Captain, here I am the boss! 🫡', q: ['capitán', 'Captain', 'Capitan'] },
  alvarito: { e: '🎺', mis: 'Tocando la corneta cofrade', scold: 'Alvarito, ¡esto no es una procesión! 🕯️', q: ['feria', 'Fair', 'Fear'] },
  miguel: { e: '💻', mis: 'Hackeando el proyector', scold: 'Miguel, ¡deja el proyector en paz! 🖥️', q: ['ordenador', 'Computer', 'Orderer'] },
  esther: { e: '✈️', mis: 'Tirando aviones de papel', scold: 'Esther, fasten your seatbelt! 💺', q: ['azafata', 'Flight attendant', 'Fly girl'] },
  claudia: { e: '😂', mis: 'Ataque de risa', scold: 'Claudia, stop laughing! (no puedo ni yo) 😂', q: ['oposiciones', 'Civil service exams', 'Oppositions'] },
  mabel: { e: '🎶', mis: 'Cantando «Let it go»', scold: 'Mabel, let it GO… ¡pero fuera de clase! ❄️', q: ['farmacia', 'Pharmacy', 'Farmhouse'] },
  cristina: { e: '🍼', mis: 'Biberón al hámster de clase', scold: 'Cristina, the hamster is NOT a baby! 🐹', q: ['matrona', 'Midwife', 'Mattress'] },
  andrea: { e: '💉', mis: 'Sedando al de al lado', scold: 'Andrea, ¡despierta a tu compañero! 😴', q: ['anestesista', 'Anaesthetist', 'Sleep doctor'] },
  carmen: { e: '🎤', mis: 'Cantando fandangos de Huelva', scold: 'Carmen, ¡que no estamos en Ayamonte! 🎤', q: ['trabajadora social', 'Social worker', 'Party worker'] },
  camille: { e: '🥐', mis: '«C\'est la pause!» y croissant', scold: 'Camille, in English, please! 🇬🇧', q: ['embarazada', 'Pregnant', 'Embarrassed'] },
}
const CHEAT = { e: '📝', mis: 'Copiando con chuleta', scold: 'I can SEE you! 👀 ¡Chuleta fuera!' }
const QPOOL = [
  ['reno', 'Reindeer', 'Rainbow'], ['villancico', 'Carol', 'Villain'], ['muérdago', 'Mistletoe', 'Mustard'],
  ['Nochebuena', 'Christmas Eve', 'Good night'], ['pasas', 'Raisins', 'Passes'], ['constipado', 'To have a cold', 'Constipated'],
  ['carpeta', 'Folder', 'Carpet'], ['éxito', 'Success', 'Exit'], ['pañal', 'Nappy', 'Napkin'], ['cuna', 'Crib', 'Crab'],
  ['chimenea', 'Chimney', 'Chimera'], ['regalo', 'Gift', 'Regal'], ['librería', 'Bookshop', 'Library'], ['sensible', 'Sensitive', 'Sensible'],
  ['actualmente', 'Currently', 'Actually'], ['cigüeña', 'Stork', 'Swan'],
]
const SCOLD_GEN = ['Silence, please! 🤫', 'Detention! 😤', 'Eso en Vélez no pasa 🙄', 'Out of my class! 🚪']
const LINES1 = {
  innocent: ['¡Pero si no he hecho nada! 😇', 'Sorry, my mistake 😅', '¡Que yo estaba atendiendo!'],
  late: ['Too late… 🤦‍♀️', '¡Ya la ha liado!', 'Oh my God… 🙈'],
  right: ['Very good! ⭐', 'Excellent! 👏', 'Gold star for you! 🌟', 'Well done, darling!'],
  wrong: ['No, no, NO! ❌', 'Wrong! Pay attention 🙄', 'Ay, que te suspendo…'],
  good: ['¡Pero si se estaba portando bien! 😇', '¡Ese es un angelito! 😅', 'He was being good! 🥺'],
  order: ['Perfect! 👏', 'Well done, class! ⭐', 'That\'s my class! 💛'],
  orderKo: ['No, no! Lista perdida 🙄', '¡Te has liado! 🤦‍♀️', 'Wrong order! ❌'],
  ignored: ['Miss!! 😩', '¡Nadie me hace caso!'],
}

// ---------- fase 2: el chiringuito ----------
const Food = ({ k }) => <img className="mp-food" src={foodSrc(k)} alt="" draggable={false} />
const DISH = { sardines: 'sardines', beer: 'beer', avocado: 'toast', mango: 'smoothie', icecream: 'icecream' }
const ITEMS = {
  sardines: { e: '🐟', one: 'a sardine skewer', many: 'sardine skewers' },
  beer: { e: '🍺', one: 'a beer', many: 'beers' },
  avocado: { e: '🥑', one: 'an avocado toast', many: 'avocado toasts' },
  mango: { e: '🥭', one: 'a mango smoothie', many: 'mango smoothies' },
  icecream: { e: '🍦', one: 'an ice cream', many: 'ice creams' },
}
const BAR = ['beer', 'avocado', 'mango', 'icecream']
const NUM = ['', 'one', 'two', 'three', 'four']
const COOK = 3200 // ms hasta estar dorado
const GRILL = 3
const TRAY = 3
const LINES2 = {
  served: ['Thank you! 😎', 'Lovely! 🌞', 'Ole, ole! 💃', 'Delicious! 😋', 'Gracias, guapa!'],
  angry: ['Too slow! 😤', 'I\'m leaving! 🙄', 'Worst chiringuito ever'],
  wrong: ['I didn\'t order that! 🤨', 'What is this?', 'No, no… 🙅'],
  paula: { perfect: '¡Espeto en su punto! 🔥', raw: '¡Que aún está crudo! 🐟', burnt: '¡Se ha quemado! 💨', full: '¡Bandeja llena! 🙆‍♀️', served: 'Enjoy! 🌞', angry: 'Sorry, sorry! 😅' },
}

// ---------- fase 3: los antojos ----------
const FOODS = {
  pickles: { e: '🥒', en: 'PICKLES' }, mango: { e: '🥭', en: 'MANGO' }, avocado: { e: '🥑', en: 'AVOCADO' },
  icecream: { e: '🍦', en: 'ICE CREAM' }, chocolate: { e: '🍫', en: 'CHOCOLATE' }, strawberry: { e: '🍓', en: 'STRAWBERRIES' },
  grapes: { e: '🍇', en: 'GRAPES' }, doughnut: { e: '🍩', en: 'DOUGHNUTS' }, pizza: { e: '🍕', en: 'PIZZA' }, fries: { e: '🍟', en: 'CHIPS' },
}
const BANNED = {
  wine: { e: '🍷', say: '¡Nada de vino, que estoy de 8 meses! 🚫' },
  beer: { e: '🍺', say: '¡Cerveza NO, Mario! 🚫' },
  sushi: { e: '🍣', say: 'Sushi crudo, ¡ni de broma! 🚫' },
  cig: { e: '🚬', say: '¡Pablo, recoge tu cigarro! 🚭' },
  coffee: { e: '☕', say: 'Ya llevo tres cafés hoy… 🚫' },
}
const LINES3 = {
  yum: ['Mmm, yummy! 😋', '¡Eso, eso!', 'Más, más 🤤', 'Good boy, Mario 💛'],
  done: ['¡Antojo cumplido! 🥰', 'Leo y yo te queremos 💛', 'Best husband ever! 🏆'],
  wrong: (w) => [`No, I want ${w}! 😤`, `¡Que yo quería ${w}!`, `${w}, Mario, ${w}! 🙄`],
}

export default function Paula({ seed, theme, onFinish }) {
  const hero = theme.heroName || 'Paula'
  const input = useRef({})
  const stageRef = useRef(null)
  const marioRef = useRef(null)
  const fallRef = useRef(null)
  const [started, setStarted] = useState(false)
  const [hud, setHud] = useState({ score: 0, mult: 1 })
  const [left, setLeft] = useState(TIME)
  const [ph, setPh] = useState(0)
  const [banner, setBanner] = useState(null)
  const [end, setEnd] = useState(null)
  const [paula, setPaula] = useState({ mood: 'idle', say: null, n: 0 })
  const [pops, setPops] = useState([])
  // fase 1
  const [board, setBoard] = useState(STAGES[0].board)
  const [seats, setSeats] = useState([])
  const [q, setQ] = useState(null)
  const [order, setOrder] = useState(null)
  // fase 2
  const [tables, setTables] = useState([])
  const [grill, setGrill] = useState([])
  const [tray, setTray] = useState([])
  const [trayShake, setTrayShake] = useState(0)
  // fase 3
  const [crave, setCrave] = useState(null)
  const [mario, setMario] = useState('idle')

  useEffect(() => {
    if (!started) return
    const r = makeRng(seed)
    const S = { score: 0, streak: 0, mult: 1, done: false, scolds: 0, missed: 0, qOk: 0, qAll: 0, ordOk: 0, ordAll: 0, tables: 0, perfect: 0, lost: 0, craves: 0, banned: 0 }
    const t0 = performance.now()
    let last = t0, phase = 0, saidAt = 0
    const push = () => setHud({ score: Math.round(S.score), mult: S.mult })
    const say = (txt, mood = 'idle') => { saidAt = performance.now(); setPaula((p) => ({ mood, say: txt, n: p.n + 1 })) }
    const pop = (x, y, txt, good) => { const id = Math.random(); setPops((a) => [...a.slice(-5), { id, x, y, txt, good }]); setTimeout(() => setPops((a) => a.filter((p) => p.id !== id)), 1000) }
    const win = (base, now, born, life, bonus = 50) => {
      S.streak++; S.mult = multOf(S.streak)
      const quick = life ? Math.max(0, 1 - (now - born) / life) : 0
      const pts = Math.round((base + bonus * quick) * S.mult)
      S.score += pts; push(); return pts
    }
    const lose = (pts) => { S.streak = 0; S.mult = 1; S.score = Math.max(0, S.score - pts); push() }

    // ================= FASE 1 =================
    const order = r.shuffle(Object.keys(KIDS))
    const seat = order.slice(0, 9).map((k) => ({ k, ev: null, mood: 'idle', note: null }))
    let bench = order.slice(9)
    const qDeck = r.shuffle(QPOOL)
    const asked = new Set()
    let nextEv = 1200, stage = 0, evId = 0, curQ = null, ord = null, ordN = 0
    const goodDeck = r.shuffle(GOODS)
    const syncSeats = () => setSeats(seat.map((s) => ({ ...s, ev: s.ev && { ...s.ev } })))
    const seatPos = (i) => ({ x: 17 + (i % 3) * 33, y: 40 + Math.floor(i / 3) * 18 })
    const note = (i, txt) => { seat[i].note = { txt, id: Math.random() } }
    function settle(i, mood, ms = 1000) {
      const s = seat[i]; s.ev = null; s.mood = mood
      setTimeout(() => {
        if (s.ev) return
        s.mood = 'idle'
        if (bench.length && r.next() < 0.3) { const out = s.k; s.k = bench.shift(); bench.push(out); s.swap = Math.random() }
        if (phase === 0) syncSeats()
      }, ms)
    }
    const syncOrder = () => setOrder(ord && { ...ord, names: ord.list.map((i) => PEOPLE[seat[i].k].name), done: [...ord.done] })
    // Orden de la pizarra. Sus alumnos quedan reservados (res): no hacen trastadas mientras dura.
    function startOrder(now) {
      const o = ORDERS[ordN]
      const free = seat.map((s, i) => i).filter((i) => !seat[i].ev && seat[i].mood === 'idle')
      if (curQ || free.length < o.n || seat.some((s) => s.ev?.type === 'hand')) return
      const list = r.shuffle(free).slice(0, o.n)
      const show = o.kind === 'memo'
      ord = { ...o, id: ++ordN, list, seq: o.kind === 'back' ? [...list].reverse() : list, done: [], start: show ? now + MEMO_SHOW : now, show }
      list.forEach((i) => { seat[i].res = true; if (show) { seat[i].mood = 'naughty'; seat[i].flash = true } })
      S.ordAll++; sfx.level(); say(ORDER_TXT[o.kind][1], 'happy'); syncOrder(); syncSeats()
    }
    function endOrder(now, ok, txt) {
      const o = ord; ord = null
      o.list.forEach((i) => { const s = seat[i]; s.res = false; s.flash = false; if (!ok && !o.done.includes(i)) note(i, o.kind === 'memo' ? '📝' : '👋'); settle(i, ok ? 'happy' : 'sad', 800) })
      if (ok) {
        const pts = win(60 * o.n, now, o.start, o.life, 80); S.ordOk++; sfx.star()
        say(pickR(LINES1.order), 'happy'); pop(50, 30, `¡ORDEN! +${pts}`, true)
      } else { lose(40); sfx.bad(); say(txt, 'angry'); pop(50, 30, '−40', false) }
      syncOrder(); syncSeats()
    }
    function tapOrder(i, now) {
      if (ord.show || ord.done.includes(i)) return
      const ok = ord.kind === 'memo' ? ord.list.includes(i) : ord.seq[ord.done.length] === i
      if (!ok) { endOrder(now, false, pickR(LINES1.orderKo)); return }
      ord.done.push(i); note(i, '✅'); seat[i].mood = 'happy'
      if (ord.done.length === ord.n) endOrder(now, true)
      else { sfx.tap(); syncOrder(); syncSeats() }
    }
    function spawn1(now) {
      const st = STAGES[stage]
      const free = seat.map((s, i) => i).filter((i) => !seat[i].ev && !seat[i].res && seat[i].mood === 'idle')
      if (ord?.show || !free.length || seat.filter((s) => s.ev).length >= st.max) return
      const i = r.pick(free), s = seat[i]
      const x = r.next(); let type = 'mis', acc = 0
      for (const [k, v] of Object.entries(st.mix)) { acc += v; if (x < acc) { type = k; break } }
      if (type === 'hand' && (curQ || seat.some((z) => z.ev?.type === 'hand'))) type = stage === 1 ? 'cheat' : 'mis'
      if (ord && type === 'hand') type = 'mis'
      if (ord?.kind === 'memo' && type === 'cheat') type = 'mis'
      if (now < 4500 && type === 'good') type = 'mis'
      let d = type === 'cheat' ? CHEAT : KIDS[s.k]
      if (type === 'good') {
        let g = GOOD_EXAM
        if (stage !== 1 || r.next() < 0.6) { g = goodDeck.shift(); goodDeck.push(g) }
        d = { e: g[0], mis: g[1] }
      }
      const life = type === 'hand' ? HAND_LIFE : st.life
      s.ev = { type, id: ++evId, at: now, life, e: type === 'hand' ? '✋' : d.e, txt: type === 'hand' ? 'Miss, Miss!' : d.mis }
      s.mood = type === 'hand' ? 'hand' : type === 'good' ? 'happy' : 'naughty'
      syncSeats()
    }
    function makeQ(k) {
      let item
      if (!asked.has(k)) { asked.add(k); item = KIDS[k].q } else { item = qDeck.shift() || r.pick(QPOOL); qDeck.push(item) }
      const [es, ok, ko] = item
      const flip = r.next() < 0.5
      return { k, es, opts: flip ? [ko, ok] : [ok, ko], ok: flip ? 1 : 0 }
    }
    input.current.seat = (i) => {
      if (phase !== 0 || S.done) return
      const now = performance.now() - t0, s = seat[i], p = seatPos(i)
      if (s.ev && s.ev.type === 'good') {
        lose(60); sfx.bad(); say(pickR(LINES1.good), 'oops')
        pop(p.x, p.y, '−60', false); note(i, '😭'); settle(i, 'sad'); syncSeats()
      } else if (s.ev && s.ev.type !== 'hand') {
        const pts = win(100, now, s.ev.at, s.ev.life)
        S.scolds++; sfx.good()
        say(r.next() < 0.6 ? (s.ev.type === 'cheat' ? CHEAT.scold : KIDS[s.k].scold) : pickR(SCOLD_GEN), 'angry')
        pop(p.x, p.y, `+${pts}`, true); note(i, '😳'); settle(i, 'sad'); syncSeats()
      } else if (s.ev && s.ev.type === 'hand') {
        if (curQ && curQ.i === i) return
        sfx.tap()
        curQ = { i, id: s.ev.id, at: now, ...makeQ(s.k) }
        setQ({ ...curQ, name: PEOPLE[s.k].name })
      } else if (ord && (s.res || s.mood === 'idle')) {
        tapOrder(i, now)
      } else if (s.mood === 'idle') {
        lose(30); sfx.bad(); say(pickR(LINES1.innocent), 'oops')
        pop(p.x, p.y, '−30', false); note(i, '😇'); syncSeats()
      }
    }
    input.current.answer = (j) => {
      if (!curQ || S.done) return
      const now = performance.now() - t0, i = curQ.i, p = seatPos(i)
      S.qAll++
      if (j === curQ.ok) {
        const pts = win(120, now, curQ.at, 5000, 60); S.qOk++; sfx.star()
        say(pickR(LINES1.right), 'happy'); pop(p.x, p.y, `+${pts}`, true); note(i, '⭐'); settle(i, 'happy')
      } else {
        lose(40); sfx.bad(); say(`${pickR(LINES1.wrong)} «${curQ.es}» = ${curQ.opts[curQ.ok]}`, 'angry')
        pop(p.x, p.y, '−40', false); note(i, '❌'); settle(i, 'sad')
      }
      curQ = null; setQ(null); syncSeats()
    }
    function tick1(now) {
      const ns = STAGES.findIndex((s) => now < s.until)
      if (ns !== stage && ns >= 0) { stage = ns; setBoard(STAGES[ns].board); sfx.level(); say(ns === 1 ? 'Exam time! Phones away 📵' : 'Merry Christmas, class! 🎄', 'happy') }
      if (!ord && ORDERS[ordN] && now >= ORDERS[ordN].at) startOrder(now)
      if (ord?.show && now >= ord.start) { ord.show = false; ord.list.forEach((i) => { seat[i].mood = 'idle'; seat[i].flash = false }); syncOrder(); syncSeats() }
      if (ord && now - ord.start > ord.life) endOrder(now, false, 'Too slow! ⏰')
      if (now >= nextEv) { spawn1(now); nextEv = now + STAGES[stage].every * (0.75 + r.next() * 0.5) }
      let ch = false
      seat.forEach((s, i) => {
        if (!s.ev || now - s.ev.at < s.ev.life) return
        const p = seatPos(i)
        if (s.ev.type === 'good') { note(i, '😇'); settle(i, 'happy', 700) } else if (s.ev.type === 'hand') {
          if (curQ && curQ.i === i && now - curQ.at < 8000) return // la pregunta abierta aguanta un poco más
          if (curQ && curQ.i === i) { curQ = null; setQ(null) }
          lose(25); sfx.bad(); say(pickR(LINES1.ignored), 'oops'); pop(p.x, p.y, '−25', false); note(i, '😩'); settle(i, 'sad')
        } else {
          S.missed++; lose(40); sfx.boom(); say(`${pickR(LINES1.late)} ${s.ev.e}`, 'oops'); pop(p.x, p.y, '−40', false); note(i, s.ev.e); settle(i, 'happy', 900)
        }
        ch = true
      })
      if (ch) syncSeats()
    }

    // ================= FASE 2 =================
    const tb = [0, 1, 2].map(() => ({ g: null, order: null, at: 0, life: 0, next: 0, mood: 'wait', id: 0, say: null }))
    const gr = Array.from({ length: GRILL }, () => ({ at: null, id: 0, burnt: false }))
    let tr = [], served = 0, tId = 0
    const guiriDeck = () => r.shuffle(['brit', 'german', 'nordic', 'yankee', 'french', 'brit', 'german', 'santa'])
    let gq = guiriDeck()
    const syncTables = () => setTables(tb.map((t) => ({ ...t, order: t.order && t.order.map((o) => ({ ...o })) })))
    const syncGrill = () => setGrill(gr.map((g) => ({ ...g })))
    const syncTray = () => setTray([...tr])
    function phrase(order, g) {
      const parts = order.map((o) => (o.n === 1 ? ITEMS[o.it].one : `${NUM[o.n]} ${ITEMS[o.it].many}`))
      const list = parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}` : parts[0]
      const open = g === 'santa' ? 'Ho, ho, ho! ' : g === 'brit' ? 'Cheers, love! ' : g === 'yankee' ? 'Hi! ' : g === 'french' ? 'Bonjour! ' : g === 'german' ? 'Hallo! ' : ''
      return `${open}${list[0].toUpperCase()}${list.slice(1)}, please!`
    }
    function newGuest(t, now) {
      if (gq.length < 3) gq = gq.concat(guiriDeck())
      const gi = gq.findIndex((k) => !tb.some((o) => o.order && o.g === k))
      const g = gq.splice(Math.max(0, gi), 1)[0]
      const late = now > P2 + 35000
      const kinds = r.shuffle(['sardines', ...BAR]).slice(0, served < 2 ? 1 : late ? r.int(2, 3) : r.int(1, 2))
      const order = kinds.map((it) => ({ it, n: it === 'sardines' || it === 'beer' ? r.int(1, late ? 3 : 2) : 1, got: 0 }))
      if (served < 1) order.splice(0, order.length, { it: 'sardines', n: 1, got: 0 })
      const total = order.reduce((a, o) => a + o.n, 0)
      Object.assign(t, { g, order, at: now, life: (late ? 13000 : 16000) + total * 1800, mood: 'wait', id: ++tId, say: phrase(order, g), hint: served < 3 })
    }
    function leave(t, now, mood) { t.mood = mood; t.next = now + 1400; t.leaving = true }
    input.current.grill = (i) => {
      if (phase !== 1 || S.done) return
      const now = performance.now() - t0, g = gr[i]
      if (g.at == null) { g.at = now; g.id++; g.burnt = false; sfx.splash(); syncGrill(); return }
      const k = (now - g.at) / COOK
      if (k < 0.8) { sfx.tap(); say(LINES2.paula.raw, 'oops'); return }
      if (k >= 1.5) { g.at = null; lose(10); sfx.bad(); say(LINES2.paula.burnt, 'oops'); pop(38 + i * 12, 72, '−10', false); syncGrill(); return }
      if (tr.length >= TRAY) { setTrayShake(Math.random()); say(LINES2.paula.full, 'oops'); return }
      const perfect = k <= 1.15
      tr.push(perfect ? 'sardines*' : 'sardines'); g.at = null
      if (perfect) { S.perfect++; sfx.good(); say(LINES2.paula.perfect, 'happy') } else sfx.tap()
      syncGrill(); syncTray()
    }
    input.current.bar = (it) => {
      if (phase !== 1 || S.done) return
      if (tr.length >= TRAY) { setTrayShake(Math.random()); sfx.bad(); say(LINES2.paula.full, 'oops'); return }
      tr.push(it); sfx.tap(); syncTray()
    }
    input.current.trash = () => { if (phase !== 1 || !tr.length) return; tr = []; sfx.flip(); syncTray() }
    input.current.table = (i) => {
      if (phase !== 1 || S.done) return
      const now = performance.now() - t0, t = tb[i]
      if (!t.order || t.leaving) return
      if (!tr.length) { sfx.tap(); return }
      let matched = 0, bonus = 0
      tr = tr.filter((x) => {
        const it = x.replace('*', ''), o = t.order.find((z) => z.it === it && z.got < z.n)
        if (!o) return true
        o.got++; matched++; if (x.endsWith('*')) bonus += 25
        return false
      })
      if (!matched) {
        lose(15); sfx.bad(); t.say = pickR(LINES2.wrong); t.mood = 'angry'
        setTimeout(() => { if (t.mood === 'angry' && !t.leaving) { t.mood = 'wait'; t.say = phrase(t.order, t.g); syncTables() } }, 1300)
        pop(17 + i * 33, 34, '−15', false); syncTables(); syncTray(); return
      }
      sfx.flip()
      S.score += bonus; push()
      if (t.order.every((o) => o.got >= o.n)) {
        const n = t.order.reduce((a, o) => a + o.n, 0)
        const pts = win(60 * n, now, t.at, t.life, 90) + bonus
        S.tables++; served++; sfx.star(); t.say = pickR(LINES2.served)
        say(LINES2.paula.served, 'happy'); pop(17 + i * 33, 34, `+${pts}`, true); leave(t, now, 'happy')
      } else if (bonus) pop(17 + i * 33, 34, `+${bonus} 🔥`, true)
      syncTables(); syncTray()
    }
    function tick2(now) {
      let ch = false
      tb.forEach((t, i) => {
        if (!t.order && now >= t.next) { newGuest(t, now); ch = true; return }
        if (!t.order) return
        if (t.leaving) { if (now >= t.next) { t.order = null; t.leaving = false; t.next = now + 700 + r.next() * 900; ch = true } return }
        if (now - t.at > t.life) {
          S.lost++; lose(50); sfx.bad(); t.say = pickR(LINES2.angry); say(LINES2.paula.angry, 'oops')
          pop(17 + i * 33, 34, '−50', false); leave(t, now, 'angry'); ch = true
        }
      })
      gr.forEach((g) => { if (g.at != null && !g.burnt && now - g.at > COOK * 1.5) { g.burnt = true; ch = true } })
      if (ch) { syncTables(); syncGrill() }
    }

    // ================= FASE 3 =================
    let W = 0, H = 0, mx = 0.5, tx = 0.5, dizzyUntil = 0, falls = [], nextFall = 0, fId = 0
    let cr = null
    const syncCrave = () => setCrave(cr && { ...cr, got: { ...cr.got } })
    function newCrave(now) {
      const late = now > P3 + 45000
      const keys = r.shuffle(Object.keys(FOODS)).slice(0, late ? 2 : 1)
      cr = { keys, need: late ? 2 : 3, got: Object.fromEntries(keys.map((k) => [k, 0])), id: Math.random() }
      setPaula((p) => ({ ...p, mood: 'crave', say: null, n: p.n + 1 }))
      syncCrave()
    }
    const measure = () => { const el = stageRef.current; if (el) { W = el.clientWidth; H = el.clientHeight } }
    window.addEventListener('resize', measure)
    input.current.move = (clientX) => {
      if (phase !== 2) return
      const el = stageRef.current; if (!el) return
      const b = el.getBoundingClientRect()
      tx = Math.min(0.92, Math.max(0.08, (clientX - b.left) / b.width))
    }
    function spawnFall(now) {
      const k = (now - P3) / (TIME * 1000 - P3)
      const x = r.next()
      let kind, key
      const pBan = 0.18 + k * 0.08, pCrave = 0.36
      if (x < pBan) { kind = 'ban'; key = r.pick(Object.keys(BANNED)) }
      else if (x < pBan + pCrave && cr) { kind = 'food'; key = r.pick(cr.keys) }
      else { kind = 'food'; key = r.pick(Object.keys(FOODS)) }
      const el = document.createElement('span')
      el.className = `mp-fall ${kind}`
      const im = new Image(); im.src = foodSrc(key); im.alt = ''; el.appendChild(im)
      fallRef.current?.appendChild(el)
      falls.push({ id: ++fId, kind, key, x: 0.07 + r.next() * 0.86, y: -0.06, v: 0.3 + k * 0.17 + r.next() * 0.08, rot: r.next() * 40 - 20, el })
    }
    function catchIt(f, now) {
      const px = f.x * 100, py = 82
      if (f.kind === 'ban') {
        S.banned++; lose(80); sfx.boom(); dizzyUntil = now + 900; setMario('dizzy')
        say(BANNED[f.key].say, 'angry'); pop(px, py - 8, '−80', false)
        setTimeout(() => setMario('idle'), 900); return
      }
      if (cr && cr.keys.includes(f.key) && cr.got[f.key] < cr.need) {
        const pts = win(60, 0, 0, 0); cr.got[f.key]++; sfx.good(); pop(px, py - 8, `+${pts}`, true)
        if (cr.keys.every((k) => cr.got[k] >= cr.need)) {
          S.craves++; S.score += 150 * S.mult; push(); sfx.star(); setMario('happy'); setTimeout(() => setMario('idle'), 700)
          say(pickR(LINES3.done), 'happy'); pop(50, 30, `¡ANTOJO! +${Math.round(150 * S.mult)}`, true)
          cr = null; syncCrave(); setTimeout(() => { if (!S.done && phase === 2) newCrave(performance.now() - t0) }, 1400)
        } else { if (performance.now() - saidAt > 1800) say(pickR(LINES3.yum), 'crave'); syncCrave() }
      } else {
        lose(20); sfx.bad(); pop(px, py - 8, '−20', false)
        const w = cr ? cr.keys.map((k) => FOODS[k].en).join(' + ') : 'THAT'
        say(pickR(LINES3.wrong(w)), 'angry')
      }
    }
    function tick3(now, dt) {
      if (!W) measure()
      if (now >= nextFall) { spawnFall(now); const k = (now - P3) / (TIME * 1000 - P3); nextFall = now + (640 - 230 * k) * (0.8 + r.next() * 0.4) }
      const dizzy = now < dizzyUntil
      const sp = (dizzy ? 0.6 : 2.6) * dt
      mx += Math.max(-sp, Math.min(sp, tx - mx))
      if (marioRef.current) marioRef.current.style.transform = `translateX(${mx * W}px) translateX(-50%)`
      const half = Math.max(0.1, 46 / Math.max(W, 1))
      falls = falls.filter((f) => {
        const prevY = f.y
        f.y += f.v * dt
        if (prevY < 0.78 && f.y >= 0.78 && Math.abs(f.x - mx) < half) { f.el.remove(); catchIt(f, now); return false }
        if (f.y > 1.05) { f.el.remove(); return false }
        f.el.style.transform = `translate(${f.x * W}px, ${f.y * H}px) translate(-50%, -50%) rotate(${f.rot + f.y * 90}deg)`
        return true
      })
    }

    // ================= bucle =================
    let raf, lastSec = TIME
    syncSeats()
    say(`Good morning, class! I'm Miss ${hero} 👩‍🏫`, 'happy')
    const loop = (tt) => {
      const now = tt - t0, dt = Math.min(0.05, (tt - last) / 1000); last = tt
      const secLeft = Math.max(0, TIME - now / 1000)
      if (Math.ceil(secLeft) !== lastSec) { lastSec = Math.ceil(secLeft); setLeft(secLeft) }
      const np = phaseAt(now)
      if (np !== phase) {
        phase = np; setPh(np)
        if (np === 1) { curQ = null; setQ(null); ord = null; setOrder(null); say('Espetos a la barca 🐟, llena la bandeja y toca la mesa 👆', 'happy'); tb.forEach((t, i) => { t.next = now + 600 + i * 2500 }); syncTables(); syncGrill() }
        if (np === 2) { setTimeout(() => { measure(); newCrave(performance.now() - t0) }, 50); nextFall = now + 1600 }
      }
      if (phase === 0) tick1(now)
      else if (phase === 1) tick2(now)
      else tick3(now, dt)
      if (secLeft <= 0 && !S.done) {
        S.done = true
        falls.forEach((f) => f.el.remove()); falls = []
        setEnd({ total: Math.round(S.score), rows: [
          ['🤫 Trastadas pilladas', S.scolds], ['✋ Dudas de inglés', `${S.qOk}/${S.qAll}`], ['📋 Órdenes de la pizarra', `${S.ordOk}/${S.ordAll}`],
          ['🏖️ Mesas servidas', S.tables], ['🔥 Espetos en su punto', S.perfect],
          ['🥒 Antojos cumplidos', S.craves], ['🚫 Cosas prohibidas', S.banned],
        ] })
        return
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    const bt = PHASES.map((p, i) => setTimeout(() => { setBanner({ ...p, i }); if (i) sfx.level(); setTimeout(() => setBanner(null), 2200) }, p.at))
    return () => { cancelAnimationFrame(raf); bt.forEach(clearTimeout); window.removeEventListener('resize', measure); falls.forEach((f) => f.el.remove()) }
  }, [started])

  if (!started) return (
    <Ready title={theme.gameName || 'Miss Paula'} icon={<img src={paulaSrc('happy', 'teacher')} alt="" className="mp-ready-img" />} variant="cozy" music="wish" cover={{ bg: fondoSrc('beach'), heroes: [{ src: paulaSrc('happy', 'teacher'), h: 102, z: 2 }], tint: ['#ffe27a', '#1f7fb0'], by: `El juego de ${hero}`, time: '3:45 min', props: ['🐟', '🇬🇧', '🥑'] }} onGo={() => setStarted(true)}>
      <p>Un día con {hero}, profe de inglés de Vélez y futura mamá. <b>3 fases · 3:45 min.</b></p>
      <p>👩‍🏫 <b>En clase</b>, vosotros sois los alumnos: toca al que haga una trastada, contesta las manos ✋ y <b>no toques al que se porta bien</b> 😇. Si la pizarra manda pasar lista 📋, ¡hazle caso!</p>
      <p>🏖️ <b>En el chiringuito</b> de Torre del Mar los guiris piden en inglés: espetos dorados 🐟 y lo que pidan, a la mesa.</p>
      <p>🤰 <b>Los antojos</b>: arrastra a Mario con la cesta y atrapa lo que pida Paula. ¡Nada de vino ni sushi!</p>
    </Ready>
  )

  const outfit = ph === 0 ? 'teacher' : ph === 1 ? 'beach' : 'home'
  const move = (e) => { if (ph === 2) { e.preventDefault(); input.current.move(e.clientX) } }
  return (
    <div className={`mp-wrap mp-ph${ph}`} onPointerDown={move} onPointerMove={(e) => { if (ph === 2 && (e.buttons || e.pointerType !== 'mouse')) input.current.move(e.clientX) }}>
      <div className="mp-hud"><HUD left={left} total={TIME} score={hud.score} extra={hud.mult > 1 && <span className="pill fire">🔥 x{hud.mult}</span>} /></div>

      {ph === 0 && <div className="mp-class">
        <img className="mp-bg" src={bgSrc('class')} alt="" draggable={false} />
        <div className="mp-top">
          <img className="mp-paula" src={paulaSrc(paula.mood, 'teacher')} alt="" draggable={false} />
          {order
            ? <div className="mp-board ord" key={'o' + order.id}>
                {order.show
                  ? <><small>CHEATERS! 📝</small><b>Fíjate en quién tiene chuleta 👀</b></>
                  : <><small>{ORDER_TXT[order.kind][0]}</small>
                      {order.kind === 'memo'
                        ? <b>¿Quiénes tenían la chuleta? {order.done.length}/{order.n}</b>
                        : <b className="mp-list">{order.names.map((nm, j) => <span key={j} className={order.done.includes(order.list[j]) ? 'got' : ''}>{j + 1}. {nm}</span>)}</b>}
                      <i className="mp-ord-t" style={{ '--life': `${order.life}ms` }} /></>}
              </div>
            : <div className="mp-board">
                <small>{board}</small>
                <b key={paula.n}>{paula.say || ' '}</b>
              </div>}
        </div>
        <div className={`mp-desks ${board === STAGES[0].board ? '' : 'same'}`}>
          {seats.map((s, i) => (
            <button key={i} className={`mp-seat ${s.ev ? s.ev.type : ''}`} onPointerDown={(e) => { e.preventDefault(); input.current.seat(i) }}>
              <img key={s.k + (s.swap || '')} src={studentSrc(s.k, s.mood)} alt="" draggable={false} />
              <span className="mp-name">{PEOPLE[s.k].name}</span>
              {s.ev && <span className="mp-ev" key={s.ev.id} style={{ '--life': `${s.ev.life}ms` }}><b>{s.ev.e}</b><i /></span>}
              {s.ev && <span className="mp-what" key={'w' + s.ev.id}>{s.ev.txt}</span>}
              {s.flash && <span className="mp-flash">📝</span>}
              {s.note && <em className="mp-note" key={s.note.id}>{s.note.txt}</em>}
            </button>
          ))}
        </div>
        <div className={`mp-q ${q ? 'on' : ''}`}>
          {q
            ? <>
                <div className="mp-q-ask"><b>{q.name}:</b> Miss, ¿cómo se dice <u>«{q.es}»</u>?</div>
                <div className="mp-q-opts">{q.opts.map((o, j) => <button key={j} onPointerDown={(e) => { e.preventDefault(); input.current.answer(j) }}>{o}</button>)}</div>
              </>
            : <div className="mp-q-hint">👆 Toca las <b>trastadas</b> y las <b>manos</b> ✋<br />😇 No toques a los <b>buenos</b> · 📋 Haz caso a la <b>pizarra</b></div>}
        </div>
      </div>}

      {ph === 1 && <div className="mp-beach">
        <img className="mp-bg" src={fondoSrc('beach')} alt="" draggable={false} />
        <div className="mp-tables">
          {tables.map((t, i) => (
            <button key={i} className={`mp-table ${t.order ? '' : 'empty'}`} onPointerDown={(e) => { e.preventDefault(); input.current.table(i) }}>
              {t.order && <>
                <div className={`mp-order ${t.mood}`} key={'o' + t.id + t.mood}>
                  <span>{t.say}</span>
                  {!t.leaving && <span className="mp-order-ic">{t.order.map((o, j) => Array.from({ length: o.n }, (_, n) => <i key={j + '-' + n} className={n < o.got ? 'got' : ''}>{t.hint || n < o.got ? <Food k={DISH[o.it]} /> : '?'}</i>))}</span>}
                </div>
                <img key={'g' + t.id} className={`mp-guiri ${t.leaving ? 'out' : 'in'}`} src={guiriSrc(t.g, t.mood)} alt="" draggable={false} />
                {!t.leaving && <div className="mp-pat"><i key={'p' + t.id} style={{ '--life': `${t.life}ms` }} /></div>}
              </>}
              <div className="mp-tabletop">{GUIRIS[t.g]?.name && t.order ? GUIRIS[t.g].name : '🏖️'}</div>
            </button>
          ))}
        </div>
        <div className="mp-bar">
          <div className="mp-bar-row">
            <div className="mp-bar-paula"><img src={paulaSrc(paula.mood, 'beach')} alt="" draggable={false} /></div>
            <div className="mp-boat">
              {grill.map((g, i) => (
                <button key={i} className={`mp-espeto ${g.at == null ? 'empty' : g.burnt ? 'burnt' : 'cook'}`} onPointerDown={(e) => { e.preventDefault(); input.current.grill(i) }}>
                  {g.at == null ? <span className="mp-plus">＋<Food k="sardines" /></span> : <span className="mp-fish" key={g.id} style={{ '--cook': `${COOK}ms` }}><img src={espetoSrc()} alt="" draggable={false} /></span>}
                </button>
              ))}
              <span className="mp-boat-name">ESPETOS</span>
            </div>
          </div>
          {paula.say && <div className="mp-say" key={paula.n}>{paula.say}</div>}
          <div className="mp-items">
            {BAR.map((it) => <button key={it} onPointerDown={(e) => { e.preventDefault(); input.current.bar(it) }}><Food k={DISH[it]} /></button>)}
          </div>
          <div className={`mp-tray ${trayShake ? 'shake' : ''}`} key={'t' + trayShake}>
            <span className="mp-tray-l">Bandeja</span>
            {Array.from({ length: TRAY }, (_, i) => <i key={i} className={tray[i]?.endsWith('*') ? 'gold' : ''}>{tray[i] ? <Food k={DISH[tray[i].replace('*', '')]} /> : ''}</i>)}
            <button className="mp-trash" onPointerDown={(e) => { e.preventDefault(); input.current.trash() }}>🗑️</button>
          </div>
        </div>
      </div>}

      {ph === 2 && <div className="mp-home" ref={stageRef}>
        <img className="mp-bg" src={fondoSrc('home')} alt="" draggable={false} />
        <div className="mp-sofa">
          <img src={paulaSrc(paula.mood, 'home')} alt="" draggable={false} />
          <div className="mp-think">
            {crave
              ? <><small>I want…</small><b>{crave.keys.map((k) => FOODS[k].en).join(' + ')}</b>
                  <span>{crave.keys.map((k) => Array.from({ length: crave.need }, (_, n) => <i key={k + n} className={n < crave.got[k] ? 'got' : ''}><Food k={k} /></i>))}</span></>
              : <b>🥰</b>}
            {paula.say && <em key={paula.n}>{paula.say}</em>}
          </div>
        </div>
        <div className="mp-falls" ref={fallRef} />
        <div className="mp-mario" ref={marioRef}><img src={marioSrc(mario)} alt="" draggable={false} /></div>
        <div className="mp-drag">👆 Arrastra el dedo para mover a Mario</div>
      </div>}

      {pops.map((p) => <div key={p.id} className={`mp-pop ${p.good ? 'ok' : 'ko'}`} style={{ left: `${p.x}%`, top: `${p.y}%` }}>{p.txt}</div>)}
      {banner && !end && <div className="phase-banner mp-banner" key={banner.i}><small>FASE {banner.i + 1}/3</small>{banner.name}<span>{banner.desc}</span></div>}
      {end && <Summary rows={end.rows} total={end.total} onDone={() => onFinish(end.total)} />}
    </div>
  )
}
