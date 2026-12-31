import { despacho } from './amorFondos'
import { useEffect, useRef, useState } from 'react'
import { makeRng } from './rng'
import { Ready, HUD, Scene, Summary, Burst } from './common'
import { sfx } from './sfx'
import { musica } from './musica'
import { bustSrc } from './paulaArt'

// El psicotécnico de Pablo (psicólogo reconvertido en informático, opos aprobadas, fumador).
// 5 fases de 55/55/40/50/55 s (≈5 min; el reloj se para mientras se ve si has acertado): series psicotécnicas, luces en binario, test de Stroop,
// la mesa de Pablo (memoria: un elfo le quita o le pone algo) y examen final mezclado con el humo del cigarro de Pablo tapando la hoja.
// Acierto +100 (+20 por racha, máx. +200), fallo −50. Humo apartado +10.
// Al final, la puntuación se traduce en "nota de la oposición" (sobre 10).
// Cada prueba con su tiempo: las de pensar (series, binario, final) más largas; el Stroop va a toda prisa
const TIMES = [55, 55, 40, 50, 55]
const PHASES = [
  { key: 'series', icon: '🧩', name: 'Series psicotécnicas', desc: '¿Qué viene después?', say: 'Empezamos con lo clásico de las opos.' },
  { key: 'bin', icon: '💡', name: 'Luces en binario', desc: 'Cada bombilla vale lo que pone debajo', say: 'Ahora que soy informático… ¡binario!' },
  { key: 'stroop', icon: '🎨', name: 'Test de Stroop', desc: 'Toca el COLOR de la tinta, no lo que pone', say: 'Esto sí es de psicólogo de verdad.' },
  { key: 'mesa', icon: '👀', name: 'La mesa de Pablo', desc: 'Memorízala: un elfo la va a tocar', say: 'Voy a por un café. Ojo con mi mesa, ¿eh?' },
  { key: 'final', icon: '📝', name: 'Examen final', desc: 'De todo un poco… con humo 🚬', say: 'Salgo a fumar… bueno, fumo aquí mismo.' },
]
const FIN = PHASES.length - 1
const GOOD = ['Interesante… 🧐', 'Buena capacidad de abstracción', 'Eso es de APTO', 'Tienes alma de funcionario', 'Me gusta tu perfil 👌', 'Anoto: "resolutivo" ✍️', '¡Plaza, plaza!']
const BAD = ['Eso lo trabajamos en terapia', '¿Y cómo te hace sentir eso?', 'Respira hondo…', 'Ese fallo dice mucho de ti', 'Anoto: "impulsivo" ✍️', 'Hay que estudiar más, ¿eh?', 'Así no se aprueban opos']
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
const EMO = ['🎄', '🎁', '⭐', '🔔', '🍪', '⛄', '🦌', '🕯️']
const COL = [
  { n: 'ROJO', c: '#e8333f' }, { n: 'VERDE', c: '#1fae5b' }, { n: 'AZUL', c: '#2f6fe8' }, { n: 'AMARILLO', c: '#f2b705' },
]
// Lo que puede haber en la mesa de Pablo. Que ninguno se confunda con otro de un vistazo
const COSAS = ['☕', '🚬', '💻', '🖨️', '📎', '✏️', '📓', '🔑', '📱', '🧠', '🛋️', '🎧', '🔋', '🎁', '🍪', '🎅', '🧦', '🔔', '🥐', '🍬', '🧮', '⏰', '🌵', '🍍', '🔍', '✂️']
const BULB = ['#ff4d5e', '#ffd23d', '#4dd4ff', '#62e88a', '#c77dff']

function numOpts(rng, r, spread) {
  const o = new Set([r])
  let guard = 0
  while (o.size < 4 && guard++ < 50) { const d = r + rng.int(-spread, spread); if (d !== r && d >= 0) o.add(d) }
  for (let k = 1; o.size < 4; k++) o.add(r + k)
  return rng.shuffle([...o])
}

function makeSeries(rng, lvl) {
  const kinds = lvl < 3 ? ['ar', 'emo', 'let'] : lvl < 7 ? ['ar', 'geo', 'alt', 'emo', 'let', 'inc'] : ['geo', 'alt', 'fib', 'sq', 'inc', 'let2', 'emo4']
  const k = rng.pick(kinds)
  let items = [], ans, opts, why
  if (k === 'ar') { const a = rng.int(1, 20), d = rng.int(2, 9) * (lvl > 4 && rng.next() < 0.3 ? -1 : 1), a0 = d < 0 ? a + 60 : a; items = [0, 1, 2, 3, 4].map(i => a0 + i * d); ans = a0 + 5 * d; opts = numOpts(rng, ans, 6); why = d < 0 ? `${-d} menos cada vez` : `${d} más cada vez` }
  if (k === 'geo') { const a = rng.int(1, 4), m = rng.pick([2, 3]); items = [0, 1, 2, 3].map(i => a * m ** i); ans = a * m ** 4; opts = numOpts(rng, ans, Math.max(6, ans / 4 | 0)); why = `cada uno es el anterior × ${m}` }
  if (k === 'alt') { const a = rng.int(10, 30), p = rng.int(3, 9), q = rng.int(1, p - 1); let v = a; items = [v]; for (let i = 1; i < 6; i++) { v += i % 2 ? p : -q; items.push(v) } ans = v - q; opts = rng.shuffle([ans, v + p, v - p, v + q].filter((x, i, s) => s.indexOf(x) === i)); if (opts.length < 4) opts = numOpts(rng, ans, 5); why = `primero +${p}, luego −${q}` }
  if (k === 'fib') { let a = rng.int(1, 5), b = rng.int(1, 6); items = [a, b]; for (let i = 0; i < 3; i++) { [a, b] = [b, a + b]; items.push(b) } ans = a + b; opts = numOpts(rng, ans, 5); why = 'cada uno es la suma de los dos anteriores' }
  if (k === 'sq') { const s = rng.int(1, 6); items = [0, 1, 2, 3, 4].map(i => (s + i) ** 2); ans = (s + 5) ** 2; opts = numOpts(rng, ans, 8); why = `números al cuadrado: ${s + 5} × ${s + 5}` }
  if (k === 'inc') { const a = rng.int(1, 10), d0 = rng.int(1, 3); let v = a; items = [v]; for (let i = 0; i < 4; i++) { v += d0 + i; items.push(v) } ans = v + d0 + 4; opts = rng.shuffle([ans, ans - 1, ans + 1, v + d0 + 3 === ans - 1 ? ans + 2 : v + d0 + 3].filter((x, i, s) => s.indexOf(x) === i)); if (opts.length < 4) opts = numOpts(rng, ans, 4); why = 'cada salto es uno más grande' }
  if (k === 'let' || k === 'let2') {
    // sin cruzar la N/Ñ para que no haya dudas
    let idx
    if (k === 'let') {
      const back = rng.next() < 0.35
      const s = back ? rng.int(24, 25) : rng.pick([rng.int(0, 3), rng.int(14, 15)])
      idx = [0, 1, 2, 3, 4, 5].map(i => s + (back ? -2 : 2) * i); why = back ? 'de dos en dos y hacia atrás' : 'de dos en dos'
    } else {
      const s = rng.int(0, 3)
      idx = [0, 1, 2, 3, 4, 5].map(i => (i % 2 ? 25 - s - (i - 1) / 2 : s + i / 2)); why = 'una del principio y otra del final'
    }
    items = idx.slice(0, 5).map(i => ABC[i]); ans = ABC[idx[5]]
    const o = new Set([ans]); for (const d of rng.shuffle([-3, -2, -1, 1, 2, 3])) { if (o.size < 4 && idx[5] + d >= 0 && idx[5] + d < 26) o.add(ABC[idx[5] + d]) }
    opts = rng.shuffle([...o])
  }
  if (k === 'emo' || k === 'emo4') {
    const pool = rng.shuffle(EMO)
    const pat = k === 'emo' ? (rng.next() < 0.5 ? [0, 1] : [0, 1, 2]) : rng.pick([[0, 1, 1, 2], [0, 0, 1, 2], [0, 1, 2, 1]])
    const len = k === 'emo' ? 6 : 7
    const seq = Array.from({ length: len + 1 }, (_, i) => pool[pat[i % pat.length]])
    items = seq.slice(0, len); ans = seq[len]
    opts = rng.shuffle([...new Set([ans, pool[0], pool[1], pool[2], pool[3]])].slice(0, 4))
    if (!opts.includes(ans)) opts[0] = ans
    why = 'el dibujo se repite'
  }
  return { type: 'series', items, ans, opts, why }
}

function makeBin(rng, lvl) {
  const bits = lvl < 3 ? 3 : lvl < 8 ? 4 : 5
  const n = rng.int(1, 2 ** bits - 1)
  const mode = lvl < 2 ? 'set' : rng.next() < 0.55 ? 'set' : 'read'
  if (mode === 'set') return { type: 'binset', bits, n }
  const o = new Set([n])
  for (const b of rng.shuffle([...Array(bits).keys()])) if (o.size < 4) o.add(n ^ (1 << b))
  return { type: 'binread', bits, n, ans: n, opts: rng.shuffle([...o]) }
}

function makeStroop(rng, lvl, final) {
  const w = rng.int(0, 3)
  let ink = rng.int(0, 3)
  if (rng.next() < 0.82) while (ink === w) ink = rng.int(0, 3)
  const rule = (final || lvl >= 8) && rng.next() < 0.35 ? 'word' : 'ink'
  return { type: 'stroop', w, ink, rule, ans: rule === 'ink' ? ink : w, opts: rng.shuffle([0, 1, 2, 3]) }
}

// falta: tres opciones son cosas que nunca han estado en la mesa, así que no se saca por descarte mirando lo que queda
function makeMesa(rng, lvl) {
  const n = Math.min(8, 4 + Math.floor((lvl + 1) / 2)), pool = rng.shuffle([...COSAS])
  const antes = pool.slice(0, n), k = rng.int(0, n - 1), mode = lvl === 0 || rng.next() < 0.5 ? 'falta' : 'nuevo'
  const mira = 900 + n * 330
  if (mode === 'falta') {
    let luego = antes.map((x, i) => (i === k ? null : x))
    if (lvl >= 3) luego = rng.shuffle(luego)
    return { type: 'mesa', mode, antes, luego, mira, ans: antes[k], opts: rng.shuffle([antes[k], ...pool.slice(n, n + 3)]) }
  }
  let luego = antes.map((x, i) => (i === k ? pool[n] : x)) // el elfo cambia una cosa por otra
  if (lvl >= 4) luego = rng.shuffle(luego)
  return { type: 'mesa', mode, antes, luego, mira, ans: pool[n], opts: [] }
}

function makeQ(rng, ph, n) {
  if (ph === 0) return makeSeries(rng, n)
  if (ph === 1) return makeBin(rng, n)
  if (ph === 2) return makeStroop(rng, n, false)
  if (ph === 3) return makeMesa(rng, n)
  const t = rng.pick(['series', 'series', 'bin', 'stroop', 'mesa'])
  return t === 'mesa' ? makeMesa(rng, 3) : t === 'series' ? makeSeries(rng, 7 + n) : t === 'bin' ? makeBin(rng, 6 + n) : makeStroop(rng, 9, true)
}

// Lo que se dice al fallar: cuál era la buena y por qué
function solucion(q) {
  if (q.type === 'series') return <>Era <b>{q.ans}</b>: {q.why}</>
  if (q.type === 'binread') return <>Era <b>{q.n}</b>{q.n & (q.n - 1) ? ` = ${[...Array(q.bits).keys()].reverse().filter((b) => (q.n >> b) & 1).map((b) => 2 ** b).join(' + ')}` : ''}</>
  if (q.type === 'stroop') return q.rule === 'ink' ? <>La tinta era <b>{COL[q.ans].n}</b></> : <>Ponía <b>{COL[q.ans].n}</b></>
  return q.mode === 'falta' ? <>Se ha llevado <b>{q.ans}</b></> : <>Ha puesto <b>{q.ans}</b></>
}

// Cuenta atrás que se puede parar: el tiempo de ver el resultado no se le quita a nadie
function useReloj(seconds, running, paused, onEnd) {
  const [left, setLeft] = useState(seconds)
  const queda = useRef(seconds), fin = useRef(onEnd); fin.current = onEnd
  useEffect(() => { if (running) { queda.current = seconds; setLeft(seconds) } }, [running, seconds])
  useEffect(() => {
    if (!running || paused) return
    let antes = performance.now()
    const id = setInterval(() => {
      const t = performance.now(); queda.current = Math.max(0, queda.current - (t - antes) / 1000); antes = t
      setLeft(queda.current)
      if (queda.current <= 0) { clearInterval(id); fin.current?.() }
    }, 100)
    return () => clearInterval(id)
  }, [running, paused, seconds])
  return left
}

// Pablo en chibi (sin rasgos reales): sudadera de informático, libreta de psicólogo y su cigarro
function Pablo({ mood, big }) {
  return (
    <svg className={`ps-pablo ${big ? 'big' : ''}`} viewBox="0 0 80 84" aria-hidden>
      <path d="M12 84 Q12 58 40 58 Q68 58 68 84Z" fill="#3c4b6e" />
      <path d="M33 59 L40 70 L47 59" fill="none" stroke="#2a3552" strokeWidth="3" />
      <text x="40" y="80" fontSize="9" fontWeight="900" textAnchor="middle" fill="#8fe3a8" fontFamily="monospace">&lt;/&gt;</text>
      <circle cx="40" cy="34" r="24" fill="#f6d2b0" />
      <path d="M16 32 Q16 8 40 8 Q64 8 64 30 Q56 18 40 20 Q26 18 16 32Z" fill="#4a3426" />
      <circle cx="31" cy="36" r="7.5" fill="none" stroke="#222" strokeWidth="2" />
      <circle cx="49" cy="36" r="7.5" fill="none" stroke="#222" strokeWidth="2" />
      <path d="M38.5 36 h3" stroke="#222" strokeWidth="2" />
      <circle cx="31" cy="37" r="2.4" fill="#222" /><circle cx="49" cy="37" r="2.4" fill="#222" />
      <circle cx="24" cy="45" r="3" fill="#f3a0a0" opacity=".6" /><circle cx="56" cy="45" r="3" fill="#f3a0a0" opacity=".6" />
      {mood === 'good' && <path d="M33 47 Q40 54 47 47" fill="none" stroke="#7a3a2a" strokeWidth="2.4" strokeLinecap="round" />}
      {mood === 'bad' && <path d="M34 51 Q40 46 46 51" fill="none" stroke="#7a3a2a" strokeWidth="2.4" strokeLinecap="round" />}
      {!mood && <path d="M35 49 h9" stroke="#7a3a2a" strokeWidth="2.4" strokeLinecap="round" />}
      <g transform="rotate(-12 46 49)"><rect x="44" y="47.5" width="20" height="3.4" rx="1" fill="#fff" /><rect x="44" y="47.5" width="5" height="3.4" fill="#e0a35a" /><circle cx="64.5" cy="49.2" r="2" fill="#ff6a2a" className="ps-ember" /></g>
      <g className="ps-wisp"><circle cx="69" cy="40" r="3" fill="#dfe6ee" /><circle cx="72" cy="32" r="4" fill="#dfe6ee" /><circle cx="68" cy="23" r="5" fill="#dfe6ee" /></g>
    </svg>
  )
}

// Temporizador en forma de cigarro que se consume
function Cig({ frac }) {
  return (
    <div className="ps-cig">
      <div className="ps-cig-filter" />
      <div className="ps-cig-paper" style={{ width: `${Math.max(0, frac) * 84}%` }}><i className="ps-cig-ember" /></div>
    </div>
  )
}

function Bulbs({ bits, lit, onTap, big }) {
  return (
    <div className={`ps-garland ${big ? 'big' : ''}`}>
      <svg className="ps-wire" viewBox="0 0 100 20" preserveAspectRatio="none"><path d="M0 4 Q25 18 50 6 T100 4" fill="none" stroke="#1d3b22" strokeWidth="1.6" /></svg>
      {Array.from({ length: bits }, (_, i) => {
        const b = bits - 1 - i, on = (lit >> b) & 1
        return (
          <button key={i} className={`ps-bulb ${on ? 'on' : ''}`} style={{ '--c': BULB[b] }} disabled={!onTap} onPointerDown={onTap ? (e) => { e.preventDefault(); onTap(b) } : undefined}>
            <span className="ps-cap" /><span className="ps-glass" /><small>{2 ** b}</small>
          </button>
        )
      })}
    </div>
  )
}

export default function Psico({ seed, theme, onFinish, onParte }) {
  const name = theme.heroName || 'Pablo'
  const rng = useRef(null)
  if (!rng.current) rng.current = makeRng(seed)
  const smokeRng = useRef(null)
  if (!smokeRng.current) smokeRng.current = makeRng(seed + 777)
  const [started, setStarted] = useState(!!theme.directo)
  const [ph, setPh] = useState(theme.directo ? theme.desde : 0) // directo y desde: solo en los ensayos, para entrar en una prueba concreta
  const [intro, setIntro] = useState(true)
  const [n, setN] = useState(0)
  const [q, setQ] = useState(() => makeQ(rng.current, 0, 0))
  const [lit, setLit] = useState(0)
  const [score, setScore] = useState(0)
  const [streak, setStreak] = useState(0)
  const [flash, setFlash] = useState(null)
  const [burst, setBurst] = useState(null)
  const [say, setSay] = useState({ t: PHASES[0].say, mood: null, id: 0 })
  const [smoke, setSmoke] = useState([])
  const [end, setEnd] = useState(null)
  const pending = useRef(null), desde = useRef(0), sigueRef = useRef(null)
  const S = useRef({ score: 0, ok: PHASES.map(() => 0), mal: PHASES.map(() => 0), best: 0, streak: 0, per: PHASES.map(() => 0), taps: 0, puffs: 0 })

  useEffect(() => {
    if (!started) return
    onParte?.(ph)
    clearTimeout(pending.current); setFlash(null)
    setIntro(true); setN(0); setLit(0); setSmoke([]); S.current.taps = 0
    setQ(makeQ(rng.current, ph, 0)); setSay({ t: PHASES[ph].say, mood: null, id: Date.now() })
    if (ph > 0) sfx.level()
    const t = setTimeout(() => setIntro(false), ph > 0 && !theme.directo ? 2600 : 1900) // con el resultado de la prueba anterior, un poco más
    return () => clearTimeout(t)
  }, [started, ph])

  useEffect(() => () => clearTimeout(pending.current), [])
  useEffect(() => { if (theme.directo) musica.play('estudio') }, []) // sin portada, la música empieza aquí

  // Fase final: el humo de Pablo va tapando la hoja
  useEffect(() => {
    if (ph !== FIN || intro || end) return
    let id = 1, timer
    const r = smokeRng.current
    const spawn = () => {
      const p = { id: id++, x: 12 + r.next() * 76, y: 34 + r.next() * 58, s: 110 + r.next() * 50 }
      setSmoke(s => s.length >= 4 ? s : [...s, p])
      timer = setTimeout(spawn, 1800 + r.next() * 1400)
    }
    timer = setTimeout(spawn, 1200)
    return () => clearTimeout(timer)
  }, [ph, intro, end])

  const PT = TIMES[ph]
  const left = useReloj(PT, started && !intro && !end, !!flash, () => {
    if (ph < FIN) { setPh(ph + 1); return }
    const s = S.current
    const nota = Math.min(10, s.score / 2000)
    const apto = nota >= 5
    setEnd({
      total: s.score,
      title: `Nota: ${nota.toFixed(2).replace('.', ',')} · ${nota >= 8 ? '¡PLAZA! 🏆' : apto ? 'APTO ✅' : 'NO APTO 📚'}`,
      rows: [...PHASES.map((p, i) => [`${i + 1}. ${p.name}`, `${s.ok[i]} ✅ ${s.mal[i]} ❌ · ${s.per[i]}`]), ['Humo apartado 💨', s.puffs], ['Mejor racha 🔥', s.best]],
    })
  })

  const pita = left <= 3 && left > 0 && !intro && !end ? Math.ceil(left) : 0
  useEffect(() => { if (pita) sfx.tap() }, [pita])

  // Pregunta siguiente. Tras un fallo da tiempo a leer cuál era la buena, y un toque lo adelanta
  function sigue() {
    clearTimeout(pending.current)
    setFlash(null); setBurst(null); setN(n + 1); setQ(makeQ(rng.current, ph, n + 1)); setLit(0); S.current.taps = 0; desde.current = performance.now()
  }

  function result(ok, x, y, half = false, pick = null) {
    if (flash || end || intro || performance.now() - desde.current < 120) return // 120 ms: que un doble toque no conteste la siguiente
    const s = S.current
    const before = s.score
    if (ok) {
      const pts = Math.round((100 + 20 * Math.min(s.streak, 10)) * (half ? 0.5 : 1))
      s.score += pts; s.ok[ph]++; s.streak++; s.best = Math.max(s.best, s.streak)
      setBurst({ id: Date.now(), x, y }); sfx.good()
      if (say.mood === 'bad' || s.streak % 4 === 0 || Math.random() < 0.18) setSay({ t: GOOD[(Math.random() * GOOD.length) | 0], mood: 'good', id: Date.now() })
    } else {
      s.score = Math.max(0, s.score - 50); s.mal[ph]++; s.streak = 0; sfx.bad()
      setSay({ t: BAD[(Math.random() * BAD.length) | 0], mood: 'bad', id: Date.now() })
    }
    s.per[ph] += s.score - before
    setScore(s.score); setStreak(s.streak); setFlash({ ok, pick, half, pts: s.score - before, at: performance.now() })
    const stroop = q.type === 'stroop' // el Stroop va a toda prisa
    pending.current = setTimeout(() => sigueRef.current(), ok ? (stroop ? 420 : 650) : stroop ? 1100 : 1900)
  }

  sigueRef.current = sigue

  function choose(v, i) {
    const x = i % 2 ? 75 : 25, y = i < 2 ? 62 : 82
    result(v === q.ans, x, y, false, i)
  }

  function toggle(b) {
    if (flash || end || intro || q.type !== 'binset') return
    sfx.tap()
    S.current.taps++
    const nl = lit ^ (1 << b)
    setLit(nl)
    if (nl === q.n) {
      const need = q.n.toString(2).split('1').length - 1
      result(true, 50, 70, S.current.taps > need + 3)
    }
  }

  function blow(id) {
    setSmoke(s => s.filter(p => p.id !== id))
    S.current.score += 10; S.current.puffs++; S.current.per[FIN] += 10; setScore(S.current.score)
    sfx.splash()
  }

  if (!started) return (
    <Ready title={theme.gameName || `El psicotécnico de ${name}`} icon={<Pablo mood="good" big />} variant="office" music="estudio" cover={{ bg: despacho(), heroes: [{ src: bustSrc('pablo', 'happy'), h: 98 }], tint: ['#9ff2d8', '#23558f'], by: `El juego de ${name}`, time: '5 min', props: ['🧠', '💡', '📋'] }} onGo={() => setStarted(true)}>
      <p>{name} (psicólogo, ahora informático y con plaza 😎) es el tribunal de tu oposición navideña.</p>
      <p><b>5 pruebas (unos 5 minutos)</b>: series, binario con bombillas, test de Stroop, la mesa de {name} y examen final… con humo.</p>
      <p>Acierto <b>+100</b> y extra por racha 🔥. Fallo <b>−50</b>. El reloj se para mientras ves si has acertado. Al final, tu nota.</p>
    </Ready>
  )

  const P = PHASES[ph]
  const picked = flash?.pick
  const curSum = lit
  return (
    <Scene variant="office" back={despacho()} onPointerDown={() => { if (flash && !flash.ok && performance.now() - flash.at > 450) sigue() }}>
      {flash && <div className={`ps-tinte ${flash.ok ? 'ok' : 'bad'}`} aria-hidden />}
      <HUD left={intro ? PT : left} score={score} extra={streak >= 2 ? <span className="pill fire">🔥 x{streak}</span> : <span className="pill">{ph + 1}/{PHASES.length} · #{n + 1}</span>} />
      <Cig frac={(intro ? PT : left) / PT} />
      <div className="ps-tribunal">
        <div className="ps-seat">
          <Pablo mood={flash ? (flash.ok ? 'good' : 'bad') : say.mood} />
          <div className="ps-desk"><span className="ps-mug">☕</span><b>{name.toUpperCase()}</b><span className="ps-ash" /></div>
        </div>
        <div className="ps-bubble" key={say.id}><small>{name.toUpperCase()} · TRIBUNAL</small>{say.t}</div>
      </div>
      {intro && !end ? <div className="lvl-intro ps-intro"><div className="ps-intro-ico">{P.icon}</div><small>PRUEBA {ph + 1} DE {PHASES.length}</small>{P.name}<span>{P.desc}</span>
        {ph > 0 && !theme.directo && <em className="ps-antes">{PHASES[ph - 1].name}: {S.current.ok[ph - 1]} ✅ {S.current.mal[ph - 1]} ❌ · {S.current.per[ph - 1]} puntos</em>}</div> : (
        <div className="ps-main">
          <Wall />
          {q.type === 'series' && <>
            <Card kind="paper" flash={flash} q={q}>
              <div className="ps-head">OPOSICIÓN · TALLER DEL POLO NORTE · Nº {n + 1}</div>
              <div className="ps-ask">¿Qué sigue en la serie?</div>
              <div className={`ps-series ${q.items.length > 5 ? 'many' : ''}`} key={ph + '-' + n}>
                {q.items.map((it, i) => <span key={i}>{it}</span>)}<span className={`ps-q ${flash ? 'ya' : ''}`}>{flash ? q.ans : '?'}</span>
              </div>
            </Card>
            <Opts q={q} flash={flash} picked={picked} onPick={choose} render={(o) => o} />
          </>}
          {q.type === 'binread' && <>
            <Card kind="term" flash={flash} q={q}>
              <div className="ps-head">pablo@polonorte:~$ ./leer_luces<i className="ps-cursor" /></div>
              <div className="ps-ask">¿Qué número marcan las luces?</div>
              <Bulbs bits={q.bits} lit={q.n} />
            </Card>
            <Opts q={q} flash={flash} picked={picked} onPick={choose} render={(o) => o} />
          </>}
          {q.type === 'binset' && <>
            <Card kind="term" flash={flash} q={q}>
              <div className="ps-head">pablo@polonorte:~$ ./encender {q.n}<i className="ps-cursor" /></div>
              <div className="ps-ask">Enciende las luces que sumen</div>
              <div className="ps-target"><b>{q.n}</b><span className={curSum > q.n ? 'over' : ''}>{curSum > q.n ? `llevas ${curSum}: te pasas` : `llevas ${curSum}`}</span></div>
            </Card>
            <Bulbs bits={q.bits} lit={lit} onTap={toggle} big />
          </>}
          {q.type === 'stroop' && <>
            <Card kind={`lab ${q.rule}`} flash={flash} q={q}>
              <div className={`ps-rule ${q.rule}`} key={q.rule + n}>{q.rule === 'ink' ? '🎨 Toca el COLOR de la tinta' : '📖 ¡Ojo! Toca lo que PONE'}</div>
              <div className="ps-word" style={{ color: COL[q.ink].c }} key={ph + '-' + n}>{COL[q.w].n}</div>
            </Card>
            <Opts q={q} flash={flash} picked={picked} onPick={choose} render={(o) => COL[o].n} stroop />
          </>}
          {q.type === 'mesa' && <Mesa key={ph + '-' + n} q={q} flash={flash} picked={picked} onPick={result} />}
          {burst && <Burst key={burst.id} x={burst.x} y={burst.y} text={burst.text} />}
          {smoke.map(p => (
            <button key={p.id} className={`ps-smoke ${flash ? 'claro' : ''}`} style={{ left: `${p.x}%`, top: `${p.y}%`, width: p.s, height: p.s * 0.72 }} onPointerDown={(e) => { e.preventDefault(); e.stopPropagation(); blow(p.id) }} aria-label="Apartar humo" />
          ))}
        </div>)}
      {end && <Summary title={end.title} rows={end.rows} total={end.total} onDone={() => onFinish(end.total)} />}
    </Scene>
  )
}

// La mesa de Pablo: se mira, pasa el elfo y hay que decir qué falta o tocar lo que ha puesto
function Mesa({ q, flash, picked, onPick }) {
  const [paso, setPaso] = useState('mira') // mira → elfo → di
  useEffect(() => {
    if (paso === 'di') return
    if (paso === 'elfo') sfx.splash()
    const t = setTimeout(() => setPaso(paso === 'mira' ? 'elfo' : 'di'), paso === 'mira' ? q.mira : 750)
    return () => clearTimeout(t)
  }, [paso])
  const di = paso === 'di', nuevo = q.mode === 'nuevo'
  const cosas = di ? q.luego : q.antes
  const pica = (v, i, x, y) => { if (di) onPick(v === q.ans, x, y, false, i) }
  return <>
    <Card kind="mesa" flash={flash} q={q}>
      <div className="ps-ask">{paso === 'mira' ? '👀 Memoriza la mesa' : paso === 'elfo' ? '¡Eh, tú! ¡El elfo!' : nuevo ? 'Toca lo que ha puesto el elfo' : '¿Qué se ha llevado el elfo?'}</div>
      <div className={`ps-cosas ${paso}`}>
        {cosas.map((c, i) => (
          <button key={i} disabled={!di || !nuevo} onPointerDown={(e) => { e.preventDefault(); if (nuevo && c) pica(c, i, 14 + (i % 4) * 24, i < 4 ? 40 : 60) }}
            className={`${c ? '' : flash ? 'ok' : 'hueco'} ${nuevo ? marca(flash, picked === i, c === q.ans) : ''}`}>{c || (flash && q.ans)}</button>
        ))}
        {paso === 'elfo' && <div className="ps-elfo" aria-hidden><span>🧝💨</span></div>}
      </div>
    </Card>
    <div className="ps-mesa-pie">
      {paso === 'mira' && <button className="ps-listo" onPointerDown={(e) => { e.preventDefault(); sfx.tap(); setPaso('elfo') }}>¡La tengo! ⏩</button>}
      {di && !nuevo && <div className="ps-opts mesa">
        {q.opts.map((o, i) => (
          <button key={i} className={`ps-opt ${marca(flash, picked === i, o === q.ans)}`}
            onPointerDown={(e) => { e.preventDefault(); pica(o, i, 14 + i * 24, 80) }}>{o}</button>
        ))}
      </div>}
    </div>
  </>
}

function Card({ kind, flash, q, children }) {
  return (
    <div className={`ps-card ${kind} ${flash ? (flash.ok ? 'ok' : 'bad') : ''}`}>
      {kind === 'paper' && <><Holly /><span className="ps-pencil">✏️</span></>}
      {kind === 'term' && <><div className="ps-dots"><i /><i /><i /></div><SantaHat /></>}
      {kind.startsWith('lab') && <div className="ps-clip" />}
      {children}
      {flash && <div className={`ps-fb ${flash.ok ? 'ok' : 'bad'}`} role="status">
        <strong>{flash.ok ? '✔ ¡BIEN!' : '✘ FALLO'}{flash.pts !== 0 && <i>{flash.pts > 0 ? '+' : '−'}{Math.abs(flash.pts)}</i>}</strong>
        {flash.ok ? flash.half && <span>Con menos toques vale el doble</span> : <span>{solucion(q)}</span>}
      </div>}
    </div>
  )
}

const Holly = () => (
  <svg className="ps-holly" viewBox="0 0 60 40" aria-hidden>
    <path d="M30 22 C20 6 6 10 2 16 C8 16 10 22 6 26 C14 24 18 30 30 22Z" fill="#1f8a4c" />
    <path d="M30 22 C40 6 54 10 58 16 C52 16 50 22 54 26 C46 24 42 30 30 22Z" fill="#17703c" />
    <circle cx="26" cy="22" r="5" fill="#d0263d" /><circle cx="34" cy="22" r="5" fill="#e8333f" /><circle cx="30" cy="15" r="5" fill="#b81f33" />
    <circle cx="28" cy="13" r="1.5" fill="#fff" opacity=".7" />
  </svg>
)
const SantaHat = () => (
  <svg className="ps-hat" viewBox="0 0 60 50" aria-hidden>
    <path d="M6 40 Q18 4 44 8 Q54 10 56 24 Q46 16 40 22 L46 40Z" fill="#e0283f" />
    <rect x="2" y="36" width="48" height="11" rx="5.5" fill="#fff" /><circle cx="56" cy="26" r="5.5" fill="#fff" />
  </svg>
)

// Sala del tribunal: ventana nevada, títulos de Pablo, reloj y guirnalda (se encoge si no hay sitio)
function Wall() {
  const bulbs = [[14, 9], [52, 19], [92, 23], [132, 18], [172, 12], [212, 12], [252, 18], [292, 23], [330, 17]]
  return (
    <div className="ps-wall" aria-hidden>
      <svg viewBox="0 0 360 112" preserveAspectRatio="xMidYMid meet">
        <path d="M0 6 Q90 32 180 10 T360 8" fill="none" stroke="#1d3b22" strokeWidth="2" />
        {bulbs.map(([x, y], i) => <g key={i} className={`ps-wb b${i % 3}`}><rect x={x - 2.5} y={y - 3} width="5" height="4" fill="#2d5a36" /><ellipse cx={x} cy={y + 5} rx="4" ry="5.5" fill={BULB[i % 5]} /></g>)}
        <g transform="translate(16 30)">
          <rect width="96" height="74" rx="4" fill="#7a4a22" />
          <rect x="6" y="6" width="84" height="62" fill="url(#psSky)" />
          <circle cx="70" cy="20" r="8" fill="#fff8d6" />
          <path d="M6 58 Q30 48 50 56 T90 52 V68 H6Z" fill="#eef4fb" />
          <g className="ps-flakes" fill="#fff">{[[14, 8], [30, 20], [46, 6], [58, 30], [22, 36], [80, 40], [40, 44], [66, 50]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="1.6" />)}</g>
          <rect x="46" y="6" width="4" height="62" fill="#7a4a22" /><rect x="6" y="35" width="84" height="4" fill="#7a4a22" />
          <path d="M2 0 Q48 18 94 0" fill="none" stroke="#1f8a4c" strokeWidth="5" strokeLinecap="round" />
        </g>
        <g transform="translate(130 34)">
          <rect width="78" height="56" rx="3" fill="#c9a24a" /><rect x="5" y="5" width="68" height="46" fill="#fbf6e6" />
          <text x="39" y="20" textAnchor="middle" fontSize="7.5" fontWeight="900" fill="#5a4a2a">LICENCIADO EN</text>
          <text x="39" y="31" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#2a3552">PSICOLOGÍA</text>
          <circle cx="58" cy="42" r="5" fill="#d0263d" /><path d="M14 43 h28" stroke="#9a8a6a" strokeWidth="1.2" />
        </g>
        <g transform="translate(218 40)">
          <rect width="72" height="50" rx="3" fill="#3a3a44" /><rect x="5" y="5" width="62" height="40" fill="#fff" />
          <text x="36" y="19" textAnchor="middle" fontSize="7.5" fontWeight="900" fill="#2a3552">OPOS 2026</text>
          <text x="36" y="33" textAnchor="middle" fontSize="9" fontWeight="900" fill="#1fae5b">APROBADO ✔</text>
        </g>
        <g transform="translate(322 62)">
          <circle r="22" fill="#fff" stroke="#2a3552" strokeWidth="4" />
          {[0, 90, 180, 270].map(a => <rect key={a} x="-1" y="-18" width="2" height="4" fill="#2a3552" transform={`rotate(${a})`} />)}
          <rect className="ps-hand h" x="-1.5" y="-11" width="3" height="12" rx="1.5" fill="#2a3552" />
          <rect className="ps-hand m" x="-1" y="-16" width="2" height="17" rx="1" fill="#d0263d" />
          <circle r="2.5" fill="#2a3552" />
        </g>
        <defs><linearGradient id="psSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0b1a3a" /><stop offset="1" stopColor="#2c5d8f" /></linearGradient></defs>
      </svg>
    </div>
  )
}

// Con el resultado a la vista: la buena en verde, la que se ha tocado mal en rojo y el resto apagadas
const marca = (flash, elegida, buena) => (!flash ? '' : buena ? 'ok' : elegida ? 'bad' : 'off')

function Opts({ q, flash, picked, onPick, render, stroop }) {
  return (
    <div className={`ps-opts ${stroop ? 'stroop' : ''}`}>
      {q.opts.map((o, i) => {
        const m = marca(flash, picked === i, o === q.ans)
        return (
          <button key={i} className={`ps-opt ${m}`} onPointerDown={(e) => { e.preventDefault(); onPick(o, i) }}>
            <i>{m === 'ok' ? '✔' : m === 'bad' ? '✘' : 'abcd'[i]}</i><span>{render(o)}</span>
          </button>
        )
      })}
    </div>
  )
}
