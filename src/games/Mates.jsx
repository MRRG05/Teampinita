import { useRef, useState } from 'react'
import { makeRng } from './rng'
import { Ready, HUD, useCountdown } from './common'

const TIME = 45
function makeQ(rng, level) {
  const ops = level < 4 ? ['+', '-'] : level < 9 ? ['+', '-', '×'] : ['+', '-', '×', '÷']
  const op = rng.pick(ops)
  const big = 10 + level * 4
  let a, b, r
  if (op === '+') { a = rng.int(2, big); b = rng.int(2, big); r = a + b }
  if (op === '-') { a = rng.int(5, big + 10); b = rng.int(1, a); r = a - b }
  if (op === '×') { a = rng.int(2, 6 + Math.min(level, 6)); b = rng.int(2, 9); r = a * b }
  if (op === '÷') { b = rng.int(2, 9); r = rng.int(2, 10); a = b * r }
  const opts = new Set([r])
  while (opts.size < 4) { const d = r + rng.int(-10, 10); if (d !== r && d >= 0) opts.add(d) }
  return { text: `${a} ${op} ${b}`, r, opts: rng.shuffle([...opts]) }
}

// Operaciones rápidas: acierto +100 (+20 por racha), fallo −60.
export default function Mates({ seed, theme, onFinish }) {
  const rng = useRef(makeRng(seed))
  const [started, setStarted] = useState(false)
  const [n, setN] = useState(0)
  const [q, setQ] = useState(() => makeQ(rng.current, 0))
  const [score, setScore] = useState(0)
  const [streak, setStreak] = useState(0)
  const [flash, setFlash] = useState('')
  const scoreRef = useRef(0); scoreRef.current = score
  const left = useCountdown(TIME, started, () => onFinish(scoreRef.current))

  function answer(v) {
    if (v === q.r) { setScore(s => s + 100 + 20 * Math.min(streak, 10)); setStreak(s => s + 1); setFlash('ok') }
    else { setScore(s => Math.max(0, s - 60)); setStreak(0); setFlash('bad') }
    setTimeout(() => setFlash(''), 200)
    setN(n + 1); setQ(makeQ(rng.current, n + 1))
  }

  if (!started) return (
    <Ready title="Mates de turrón" onGo={() => setStarted(true)}>
      <p>Resuelve todas las operaciones que puedas en {TIME} segundos.</p>
      <p>Acierto: +100 y bonus por racha. Fallo: −60. ¡Se van complicando!</p>
    </Ready>
  )
  return (
    <div className="game">
      <HUD left={left} score={score} extra={<span>🔥 {streak}</span>} />
      <div className={`math-q ${flash}`}>{theme.target || '🍫'} {q.text} = ?</div>
      <div className="math-opts">
        {q.opts.map((o, i) => <button key={n + '-' + i} className="btn big" onClick={() => answer(o)}>{o}</button>)}
      </div>
    </div>
  )
}
