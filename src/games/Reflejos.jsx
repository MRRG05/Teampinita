import { useEffect, useRef, useState } from 'react'
import { makeRng } from './rng'
import { Ready, HUD } from './common'

const ROUNDS = 5
// Cada ronda: espera a que salga el objetivo y toca lo antes posible. Tocar antes de tiempo = 0 en esa ronda.
export default function Reflejos({ seed, theme, onFinish }) {
  const target = theme.target || '🦌'
  const rng = useRef(makeRng(seed))
  const delays = useRef(Array.from({ length: ROUNDS }, () => 1200 + rng.current.next() * 2800))
  const [started, setStarted] = useState(false)
  const [round, setRound] = useState(0)
  const [phase, setPhase] = useState('wait') // wait | go | result
  const [msg, setMsg] = useState('')
  const [score, setScore] = useState(0)
  const shownAt = useRef(0)
  const timer = useRef(null)

  useEffect(() => {
    if (!started || round >= ROUNDS) return
    setPhase('wait'); setMsg('Espera…')
    timer.current = setTimeout(() => { shownAt.current = performance.now(); setPhase('go') }, delays.current[round])
    return () => clearTimeout(timer.current)
  }, [started, round])

  useEffect(() => { if (started && round >= ROUNDS) onFinish(score) }, [round])

  function tap() {
    if (phase === 'wait') {
      clearTimeout(timer.current)
      setMsg('¡Demasiado pronto! 0 puntos'); setPhase('result')
      setTimeout(() => setRound(r => r + 1), 1100)
    } else if (phase === 'go') {
      const ms = performance.now() - shownAt.current
      const pts = Math.max(0, Math.round(1000 - ms))
      setScore(s => s + pts)
      setMsg(`${Math.round(ms)} ms → +${pts}`); setPhase('result')
      setTimeout(() => setRound(r => r + 1), 1100)
    }
  }

  if (!started) return (
    <Ready title="Reflejos" onGo={() => setStarted(true)}>
      <p>Toca la pantalla en cuanto aparezca <b style={{ fontSize: 28 }}>{target}</b>.</p>
      <p>{ROUNDS} rondas. Cuanto más rápido, más puntos. Si tocas antes de tiempo, esa ronda vale 0.</p>
    </Ready>
  )
  return (
    <div className={`reflex ${phase}`} onPointerDown={tap}>
      <HUD score={score} extra={<span>Ronda {Math.min(round + 1, ROUNDS)}/{ROUNDS}</span>} />
      <div className="reflex-center">
        {phase === 'go' ? <div className="reflex-target">{target}</div> : <div className="reflex-msg">{msg}</div>}
      </div>
    </div>
  )
}
