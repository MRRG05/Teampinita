import { useEffect, useRef, useState } from 'react'
import { makeRng } from './rng'
import { Ready, HUD, useCountdown } from './common'

const DEFAULT = ['🎅', '🎄', '🎁', '⛄', '🦌', '🔔', '⭐', '🍪']
const TIME = 90
// Encuentra las 8 parejas. Puntos: 3000 + segundos que sobren × 30 − fallos × 60 (mínimo 0). Si se acaba el tiempo, 150 por pareja.
export default function Memoria({ seed, theme, onFinish }) {
  const emojis = (theme.emojis && theme.emojis.length >= 8 ? theme.emojis : DEFAULT).slice(0, 8)
  const deck = useRef(makeRng(seed).shuffle([...emojis, ...emojis]))
  const [started, setStarted] = useState(false)
  const [open, setOpen] = useState([])
  const [done, setDone] = useState([])
  const [misses, setMisses] = useState(0)
  const [finished, setFinished] = useState(false)
  const lock = useRef(false)

  const left = useCountdown(TIME, started && !finished, () => end(false))
  const pairs = done.length / 2
  const liveScore = pairs * 150

  function end(win) {
    if (finished) return
    setFinished(true)
    const sc = win ? Math.max(0, 3000 + Math.round(left) * 30 - misses * 60) : pairs * 150
    setTimeout(() => onFinish(sc), 600)
  }

  useEffect(() => { if (done.length === 16) end(true) }, [done])

  function flip(i) {
    if (lock.current || finished || open.includes(i) || done.includes(i)) return
    const o = [...open, i]
    setOpen(o)
    if (o.length === 2) {
      lock.current = true
      if (deck.current[o[0]] === deck.current[o[1]]) {
        setTimeout(() => { setDone(d => [...d, ...o]); setOpen([]); lock.current = false }, 250)
      } else {
        setMisses(m => m + 1)
        setTimeout(() => { setOpen([]); lock.current = false }, 650)
      }
    }
  }

  if (!started) return (
    <Ready title="Memoria" onGo={() => setStarted(true)}>
      <p>Encuentra las 8 parejas lo más rápido que puedas.</p>
      <p>Cada fallo resta puntos. Tienes {TIME} segundos.</p>
    </Ready>
  )
  return (
    <div className="game">
      <HUD left={left} score={liveScore} extra={<span>❌ {misses}</span>} />
      <div className="memory-grid">
        {deck.current.map((e, i) => {
          const shown = open.includes(i) || done.includes(i)
          return (
            <button key={i} className={`card ${shown ? 'shown' : ''} ${done.includes(i) ? 'done' : ''}`} onClick={() => flip(i)}>
              {shown ? e : '🎀'}
            </button>
          )
        })}
      </div>
    </div>
  )
}
