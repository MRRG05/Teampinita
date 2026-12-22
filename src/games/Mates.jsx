import { useEffect, useRef, useState } from 'react'
import { makeRng } from './rng'
import { Ready, HUD, useCountdown, Scene, Summary, Burst } from './common'
import { sfx } from './sfx'
import { nieve } from './portadaArt'

const TIME = 50
const ROUNDS = [
  { name: 'Sumas y restas', desc: 'Para calentar' },
  { name: 'Por y entre', desc: 'Multiplicaciones y divisiones' },
  { name: 'Cuentas dobles', desc: 'Tres números, ¡ojo!' },
]
const BOX = ['#e0283f', '#2f9a63', '#2f7ae0', '#9b4de0']
function opts4(rng, r) {
  const o = new Set([r])
  while (o.size < 4) { const d = r + rng.int(-10, 10); if (d !== r && (d >= 0 || r < 0)) o.add(d) }
  return rng.shuffle([...o])
}
function makeQ(rng, level, rnd = 0) {
  if (rnd === 2) {
    const a = rng.int(2, 15 + level), b = rng.int(2, 9), c = rng.int(1, Math.min(12 + level, a + b - 1))
    const kind = rng.int(0, 2)
    if (kind === 0) return { text: `${a} + ${b} − ${c}`, r: a + b - c, opts: opts4(rng, a + b - c) }
    if (kind === 1) return { text: `${b} × ${Math.min(c, 9)} + ${a}`, r: b * Math.min(c, 9) + a, opts: opts4(rng, b * Math.min(c, 9) + a) }
    const x = b * rng.int(2, 6); return { text: `${x} ÷ ${b} + ${c}`, r: x / b + c, opts: opts4(rng, x / b + c) }
  }
  const ops = rnd === 0 ? ['+', '-'] : level < 3 ? ['×'] : ['×', '÷']
  const op = rng.pick(ops)
  const big = 10 + level * 4
  let a, b, r
  if (op === '+') { a = rng.int(2, big); b = rng.int(2, big); r = a + b }
  if (op === '-') { a = rng.int(5, big + 10); b = rng.int(1, a); r = a - b }
  if (op === '×') { a = rng.int(2, 6 + Math.min(level, 6)); b = rng.int(2, 9); r = a * b }
  if (op === '÷') { b = rng.int(2, 9); r = rng.int(2, 10); a = b * r }
  return { text: `${a} ${op} ${b}`, r, opts: opts4(rng, r) }
}

// 3 rondas de 50 s. Acierto +100 (+20 por racha, máx. +200), fallo −60.
export default function Mates({ seed, theme, onFinish }) {
  const rng = useRef(null)
  if (!rng.current) rng.current = makeRng(seed)
  const [started, setStarted] = useState(false)
  const [rnd, setRnd] = useState(0)
  const [intro, setIntro] = useState(true)
  const [n, setN] = useState(0)
  const [q, setQ] = useState(() => makeQ(rng.current, 0, 0))
  const [score, setScore] = useState(0)
  const [streak, setStreak] = useState(0)
  const [flash, setFlash] = useState(null)
  const [burst, setBurst] = useState(null)
  const [end, setEnd] = useState(null)
  const rndRef = useRef(0); rndRef.current = rnd
  const S = useRef({ score: 0, ok: [0, 0, 0], ko: 0, best: 0, streak: 0, per: [0, 0, 0] })

  useEffect(() => {
    if (!started) return
    setIntro(true); setN(0); setQ(makeQ(rng.current, 0, rnd))
    const t = setTimeout(() => setIntro(false), 1700)
    return () => clearTimeout(t)
  }, [started, rnd])

  const left = useCountdown(TIME, started && !intro && !end, () => {
    if (rnd < 2) { setRnd(rnd + 1); return }
    const s = S.current
    setEnd({ total: s.score, rows: [...ROUNDS.map((r, i) => [`${i + 1}. ${r.name}`, `${s.ok[i]} ✅ · ${s.per[i]}`]), ['Fallos', s.ko], ['Mejor racha 🔥', s.best]] })
  })

  function answer(v, i) {
    if (flash || end || intro) return
    const s = S.current
    const ok = v === q.r
    const before = s.score
    if (ok) {
      const pts = 100 + 20 * Math.min(s.streak, 10)
      s.score += pts; s.ok[rnd]++; s.streak++; s.best = Math.max(s.best, s.streak)
      setBurst({ id: Date.now(), x: i % 2 ? 75 : 25, y: i < 2 ? 25 : 75, text: `+${pts}` }); sfx.good()
    } else {
      s.score = Math.max(0, s.score - 60); s.ko++; s.streak = 0; sfx.bad()
    }
    s.per[rnd] += s.score - before
    setScore(s.score); setStreak(s.streak); setFlash({ i, ok })
    setTimeout(() => { setFlash(null); if (rndRef.current !== rnd) return; setN(n + 1); setQ(makeQ(rng.current, n + 1, rnd)) }, ok ? 220 : 450)
  }

  if (!started) return (
    <Ready title="Mates de turrón" icon="🧮" variant="cozy" music="nicolas" cover={{ bg: nieve('rojo'), tint: ['#ffe066', '#a3302a'], time: '2:30 min', props: ['➕', '✖️', '🍫'] }} onGo={() => setStarted(true)}>
      <p><b>3 rondas de {TIME} s</b>: sumas y restas, por y entre, y cuentas dobles.</p>
      <p>Acierto <b>+100</b> y extra por racha 🔥. Fallo <b>−60</b>.</p>
    </Ready>
  )
  const RD = ROUNDS[rnd]
  return (
    <Scene variant="cozy">
      <HUD left={intro ? TIME : left} total={TIME} score={score} extra={streak >= 2 ? <span className="pill fire">🔥 x{streak}</span> : <span className="pill">R{rnd + 1}/3 · #{n + 1}</span>} />
      {intro && !end ? <div className="lvl-intro"><small>RONDA {rnd + 1}</small>{RD.name}<span>{RD.desc}</span></div> : (
      <div className="math-main">
        <div className={`board ${flash ? (flash.ok ? 'ok' : 'bad') : ''}`}>
          <div className={`board-q ${q.text.length > 10 ? 'long' : ''}`} key={rnd + '-' + n}>{q.text}</div>
          <div className="board-eq">= ? {theme.target || '🍫'}</div>
        </div>
        <div className="gifts">
          {q.opts.map((o, i) => (
            <button key={rnd + '-' + n + '-' + i} className={`gift ${flash?.i === i ? (flash.ok ? 'ok' : 'bad') : ''} ${flash && !flash.ok && o === q.r ? 'reveal' : ''}`} style={{ '--b': BOX[i] }} onClick={() => answer(o, i)}>
              <span className="gift-lid" /><span className="gift-num">{o}</span>
            </button>
          ))}
          {burst && <Burst key={burst.id} x={burst.x} y={burst.y} text={burst.text} />}
        </div>
      </div>)}
      {end && <Summary rows={end.rows} total={end.total} onDone={() => onFinish(end.total)} />}
    </Scene>
  )
}
