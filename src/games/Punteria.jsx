import { useEffect, useRef, useState } from 'react'
import { makeRng } from './rng'
import { Ready, HUD, useCountdown } from './common'

const TIME = 30
// Toca las bolas antes de que desaparezcan. Más rápido = más puntos. El carbón resta.
export default function Punteria({ seed, theme, onFinish }) {
  const good = theme.target || '🔴'
  const bad = theme.bad || '🪨'
  const rng = useRef(makeRng(seed))
  // secuencia fija de apariciones para que todos tengan la misma partida
  const plan = useRef(Array.from({ length: 80 }, (_, i) => ({
    id: i, at: i * 360 + rng.current.next() * 200, x: 8 + rng.current.next() * 80, y: 14 + rng.current.next() * 72,
    bad: rng.current.next() < 0.2, life: 1100 + rng.current.next() * 500,
  })))
  const [started, setStarted] = useState(false)
  const [now, setNow] = useState(0)
  const [hit, setHit] = useState({})
  const [score, setScore] = useState(0)
  const [pops, setPops] = useState([])
  const t0 = useRef(0)
  const finished = useRef(false)

  const left = useCountdown(TIME, started, () => { finished.current = true; onFinish(scoreRef.current) })
  const scoreRef = useRef(0); scoreRef.current = score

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
    if (finished.current || hit[t.id]) return
    const age = now - t.at
    const pts = t.bad ? -150 : Math.round(60 + 90 * Math.max(0, 1 - age / t.life))
    setHit(h => ({ ...h, [t.id]: true }))
    setScore(s => Math.max(0, s + pts))
    const p = { id: t.id, x: t.x, y: t.y, txt: pts > 0 ? `+${pts}` : `${pts}` }
    setPops(ps => [...ps.slice(-6), p])
  }

  if (!started) return (
    <Ready title="Puntería" onGo={() => setStarted(true)}>
      <p>Toca cada <b style={{ fontSize: 26 }}>{good}</b> antes de que desaparezca. Cuanto antes la toques, más puntos.</p>
      <p>¡Cuidado con el <b style={{ fontSize: 26 }}>{bad}</b>, resta 150! Tienes {TIME} segundos.</p>
    </Ready>
  )
  const visible = plan.current.filter(t => now >= t.at && now < t.at + t.life && !hit[t.id])
  return (
    <div className="game">
      <HUD left={left} score={score} />
      <div className="arena">
        {visible.map(t => {
          const k = 1 - (now - t.at) / t.life
          return (
            <button key={t.id} className="target" style={{ left: `${t.x}%`, top: `${t.y}%`, transform: `translate(-50%,-50%) scale(${0.55 + 0.6 * k})` }}
              onPointerDown={(e) => tap(e, t)}>{t.bad ? bad : good}</button>
          )
        })}
        {pops.map(p => <div key={p.id} className="pop" style={{ left: `${p.x}%`, top: `${p.y}%` }}>{p.txt}</div>)}
      </div>
    </div>
  )
}
