import { useRef, useState } from 'react'
import { makeRng } from './rng'
import { Ready, HUD, useCountdown, Scene, Summary, Burst } from './common'

const TIME = 45
const BOX = ['#e0283f', '#2f9a63', '#2f7ae0', '#9b4de0']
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

// Operaciones rápidas: acierto +100 (+20 por racha, máx. +200), fallo −60.
export default function Mates({ seed, theme, onFinish }) {
  const rng = useRef(null)
  if (!rng.current) rng.current = makeRng(seed)
  const [started, setStarted] = useState(false)
  const [n, setN] = useState(0)
  const [q, setQ] = useState(() => makeQ(rng.current, 0))
  const [score, setScore] = useState(0)
  const [streak, setStreak] = useState(0)
  const [flash, setFlash] = useState(null) // {i, ok}
  const [burst, setBurst] = useState(null)
  const [end, setEnd] = useState(null)
  const S = useRef({ score: 0, ok: 0, ko: 0, best: 0, streak: 0 })
  const left = useCountdown(TIME, started && !end, () => {
    const s = S.current
    setEnd({ total: s.score, rows: [['Aciertos', s.ok], ['Fallos', s.ko], ['Mejor racha', s.best]] })
  })

  function answer(v, i) {
    if (flash || end) return
    const s = S.current
    const ok = v === q.r
    if (ok) {
      const pts = 100 + 20 * Math.min(s.streak, 10)
      s.score += pts; s.ok++; s.streak++; s.best = Math.max(s.best, s.streak)
      setBurst({ id: Date.now(), x: i % 2 ? 75 : 25, y: i < 2 ? 25 : 75, text: `+${pts}` }); navigator.vibrate?.(15)
    } else {
      s.score = Math.max(0, s.score - 60); s.ko++; s.streak = 0; navigator.vibrate?.([40, 30, 40])
    }
    setScore(s.score); setStreak(s.streak); setFlash({ i, ok })
    setTimeout(() => { setFlash(null); setN(n + 1); setQ(makeQ(rng.current, n + 1)) }, ok ? 220 : 450)
  }

  if (!started) return (
    <Ready title="Mates de turrón" icon="🧮" variant="cozy" onGo={() => setStarted(true)}>
      <p>Resuelve todas las cuentas que puedas en <b>{TIME} segundos</b>.</p>
      <p>Acierto <b>+100</b> y extra por racha 🔥. Fallo <b>−60</b>.</p>
      <p>¡Se van complicando!</p>
    </Ready>
  )
  return (
    <Scene variant="cozy">
      <HUD left={left} total={TIME} score={score} extra={streak >= 2 ? <span className="pill fire">🔥 x{streak}</span> : <span className="pill">#{n + 1}</span>} />
      <div className="math-main">
        <div className={`board ${flash ? (flash.ok ? 'ok' : 'bad') : ''}`}>
          <div className="board-q" key={n}>{q.text}</div>
          <div className="board-eq">= ? {theme.target || '🍫'}</div>
        </div>
        <div className="gifts">
          {q.opts.map((o, i) => (
            <button key={n + '-' + i} className={`gift ${flash?.i === i ? (flash.ok ? 'ok' : 'bad') : ''} ${flash && !flash.ok && o === q.r ? 'reveal' : ''}`} style={{ '--b': BOX[i] }} onClick={() => answer(o, i)}>
              <span className="gift-lid" /><span className="gift-num">{o}</span>
            </button>
          ))}
          {burst && <Burst key={burst.id} x={burst.x} y={burst.y} text={burst.text} />}
        </div>
      </div>
      {end && <Summary rows={end.rows} total={end.total} onDone={() => onFinish(end.total)} />}
    </Scene>
  )
}
