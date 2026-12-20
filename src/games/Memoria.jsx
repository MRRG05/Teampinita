import { useEffect, useRef, useState } from 'react'
import { makeRng } from './rng'
import { Ready, HUD, useCountdown, Scene, Summary, Burst } from './common'

const DEFAULT = ['🎅', '🎄', '🎁', '⛄', '🦌', '🔔', '⭐', '🍪']
const TIME = 90
// Encuentra las 8 parejas. Si las completas: 3000 + segundos sobrantes × 30 − fallos × 60. Si se acaba el tiempo: 150 por pareja.
export default function Memoria({ seed, theme, onFinish }) {
  const emojis = (theme.emojis && theme.emojis.length >= 8 ? theme.emojis : DEFAULT).slice(0, 8)
  const deck = useRef(null)
  if (!deck.current) deck.current = makeRng(seed).shuffle([...emojis, ...emojis])
  const [started, setStarted] = useState(false)
  const [peek, setPeek] = useState(false)
  const [open, setOpen] = useState([])
  const [done, setDone] = useState([])
  const [bad, setBad] = useState([])
  const [misses, setMisses] = useState(0)
  const [combo, setCombo] = useState(0)
  const [bursts, setBursts] = useState([])
  const [end, setEnd] = useState(null)
  const lock = useRef(false)

  const left = useCountdown(TIME, started && !end, () => finish(false))
  const pairs = done.length / 2

  function finish(win) {
    if (end) return
    const bonus = Math.round(left) * 30
    const total = win ? Math.max(0, 3000 + bonus - misses * 60) : pairs * 150
    setEnd({ win, total, rows: win ? [['Parejas', '8/8 ✅'], ['Base', 3000], ['Tiempo sobrante', `+${bonus}`], ['Fallos', `${misses} (−${misses * 60})`]] : [['Parejas', `${pairs}/8`], ['Puntos por pareja', `${pairs} × 150`]] })
  }
  useEffect(() => { if (done.length === 16) setTimeout(() => finish(true), 500) }, [done])

  // vistazo inicial de 1 s para todos igual
  function go() { setStarted(true); setPeek(true); lock.current = true; setTimeout(() => { setPeek(false); lock.current = false }, 1000) }

  function flip(i) {
    if (lock.current || end || open.includes(i) || done.includes(i)) return
    const o = [...open, i]
    setOpen(o)
    if (o.length === 2) {
      lock.current = true
      if (deck.current[o[0]] === deck.current[o[1]]) {
        setCombo(c => c + 1)
        setTimeout(() => {
          setDone(d => [...d, ...o]); setOpen([]); lock.current = false
          const col = (o[1] % 4) * 25 + 12.5, row = Math.floor(o[1] / 4) * 25 + 12.5
          setBursts(b => [...b.slice(-3), { id: Date.now(), x: col, y: row, text: combo >= 1 ? `¡Combo x${combo + 1}!` : '¡Pareja!' }])
          navigator.vibrate?.(20)
        }, 280)
      } else {
        setMisses(m => m + 1); setCombo(0); setBad(o)
        setTimeout(() => { setOpen([]); setBad([]); lock.current = false }, 700)
      }
    }
  }

  if (!started) return (
    <Ready title="Memoria navideña" icon="🧠" variant="cozy" onGo={go}>
      <p>Encuentra las <b>8 parejas</b> lo más rápido que puedas.</p>
      <p>Al principio verás las cartas <b>1 segundo</b>. ¡Fíjate bien!</p>
      <p>Cada fallo resta 60. Tienes {TIME} segundos.</p>
    </Ready>
  )
  return (
    <Scene variant="cozy">
      <HUD left={left} total={TIME} score={end ? end.total : pairs * 150} extra={<span className="pill">🧩 {pairs}/8 · ❌ {misses}</span>} />
      <div className="mem-wrap" style={{ visibility: end ? 'hidden' : 'visible' }}>
        <div className="memory-grid2">
          {deck.current.map((e, i) => {
            const shown = peek || open.includes(i) || done.includes(i)
            return (
              <button key={i} className={`mcard ${shown ? 'flip' : ''} ${done.includes(i) ? 'done' : ''} ${bad.includes(i) ? 'bad' : ''}`} onClick={() => flip(i)}>
                <span className="mface back"><span>🎀</span></span>
                <span className="mface front">{e}</span>
              </button>
            )
          })}
          {bursts.map(b => <Burst key={b.id} x={b.x} y={b.y} text={b.text} />)}
        </div>
      </div>
      {end && <Summary title={end.win ? '¡Completado! 🎉' : '¡Tiempo!'} rows={end.rows} total={end.total} onDone={() => onFinish(end.total)} />}
    </Scene>
  )
}
