import { useEffect, useRef, useState } from 'react'
import { makeRng } from './rng'
import { Ready, HUD, useCountdown, Scene, Summary, Burst } from './common'

const TIME = 30
const COLORS = ['#e0283f', '#f4c04e', '#2f9ae0', '#9b4de0', '#2fbf71', '#ff7ab8']
// Toca las bolas antes de que desaparezcan: más rápido = más puntos, y la racha suma extra. El carbón resta 150 y corta la racha.
export default function Punteria({ seed, theme, onFinish }) {
  const good = theme.target || null
  const bad = theme.bad || '🪨'
  const plan = useRef(null)
  if (!plan.current) {
    const r = makeRng(seed)
    plan.current = Array.from({ length: 84 }, (_, i) => ({
      id: i, at: i * 345 + r.next() * 200, x: 12 + r.next() * 76, y: 14 + r.next() * 66,
      bad: i > 3 && r.next() < 0.2, life: 1150 + r.next() * 500, color: r.pick(COLORS),
    }))
  }
  const [started, setStarted] = useState(false)
  const [now, setNow] = useState(0)
  const [hit, setHit] = useState({})
  const [score, setScore] = useState(0)
  const [streak, setStreak] = useState(0)
  const [stats, setStats] = useState({ hits: 0, coal: 0, best: 0 })
  const [bursts, setBursts] = useState([])
  const [end, setEnd] = useState(null)
  const t0 = useRef(0)
  const S = useRef({ score: 0, streak: 0, stats: { hits: 0, coal: 0, best: 0 } })

  useCountdown(TIME, started, () => {
    const s = S.current
    setEnd({ total: s.score, rows: [['Bolas atrapadas', s.stats.hits], ['Mejor racha', s.stats.best], ['Carbones tocados', s.stats.coal]] })
  })
  const left = Math.max(0, TIME - now / 1000)

  useEffect(() => {
    if (!started) return
    t0.current = performance.now()
    let raf
    const loop = () => { setNow(performance.now() - t0.current); raf = requestAnimationFrame(loop) }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [started])

  function tap(e, t) {
    e.stopPropagation()
    if (end || hit[t.id]) return
    const s = S.current
    let pts, txt, color
    if (t.bad) {
      pts = -150; s.streak = 0; s.stats.coal++; txt = '−150'; color = '#ff6b6b'; navigator.vibrate?.([50, 30, 50])
    } else {
      const fresh = Math.max(0, 1 - (now - t.at) / t.life)
      s.streak++; s.stats.hits++; s.stats.best = Math.max(s.stats.best, s.streak)
      pts = Math.round(60 + 90 * fresh) + Math.min(100, (s.streak - 1) * 10)
      txt = s.streak >= 3 ? `+${pts} 🔥${s.streak}` : `+${pts}`; color = '#ffe066'; navigator.vibrate?.(15)
    }
    s.score = Math.max(0, s.score + pts)
    setHit(h => ({ ...h, [t.id]: true }))
    setScore(s.score); setStreak(s.streak); setStats({ ...s.stats })
    setBursts(b => [...b.slice(-5), { id: t.id, x: t.x, y: t.y, text: txt, color: t.bad ? '#ff6b6b' : t.color }])
  }

  if (!started) return (
    <Ready title="Puntería de bolas" icon="🎯" variant="aurora" onGo={() => setStarted(true)}>
      <p>Toca cada <b>bola de Navidad</b> {good || ''} antes de que desaparezca. Cuanto antes, más puntos.</p>
      <p>Encadena aciertos para sumar <b>racha 🔥</b>.</p>
      <p>¡Ojo con el <b style={{ fontSize: 24 }}>{bad}</b>! Resta 150 y corta la racha. Tienes {TIME} s.</p>
    </Ready>
  )
  const visible = end ? [] : plan.current.filter(t => now >= t.at && now < t.at + t.life && !hit[t.id])
  return (
    <Scene variant="aurora">
      <HUD left={left} total={TIME} score={score} extra={streak >= 2 ? <span className="pill fire">🔥 x{streak}</span> : <span className="pill">🎯 {stats.hits}</span>} />
      <div className="arena2">
        <svg className="tree-bg" viewBox="0 0 200 240" preserveAspectRatio="xMidYMax meet">
          <polygon points="100,10 160,90 135,90 180,160 145,160 195,225 5,225 55,160 20,160 65,90 40,90" fill="#1d6b45" />
          <polygon points="100,10 160,90 135,90 180,160 145,160 195,225 100,225" fill="#16573a" />
          <rect x="88" y="225" width="24" height="15" fill="#6b3b14" />
          <text x="100" y="24" fontSize="26" textAnchor="middle">⭐</text>
        </svg>
        {visible.map(t => {
          const k = 1 - (now - t.at) / t.life
          return (
            <button key={t.id} className={`orn ${t.bad ? 'coal' : ''}`} style={{ left: `${t.x}%`, top: `${t.y}%`, '--c': t.color, transform: `translate(-50%,-50%) scale(${0.65 + 0.45 * k})` }}
              onPointerDown={(e) => tap(e, t)}>
              <svg className="orn-ring" viewBox="0 0 40 40"><circle cx="20" cy="20" r="18" style={{ strokeDashoffset: 113 * (1 - k) }} /></svg>
              {t.bad ? <span className="orn-emoji">{bad}</span> : good ? <span className="orn-emoji">{good}</span> : <span className="ball"><i /></span>}
            </button>
          )
        })}
        {bursts.map(b => <Burst key={b.id} x={b.x} y={b.y} text={b.text} color={b.color} />)}
      </div>
      {end && <Summary rows={end.rows} total={end.total} onDone={() => onFinish(end.total)} />}
    </Scene>
  )
}
