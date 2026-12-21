import { useEffect, useRef, useState } from 'react'
import { ask } from '../ui'

// Juego de los alumnos dentro de un iframe. El juego avisa con postMessage({ tp: 'score', score }) al terminar.
// Los apaisados (game.turn) se giran solos con el móvil en vertical: se juega tumbando el móvil aunque
// tenga el giro automático bloqueado. Si el móvil sí gira, la pantalla ya es apaisada y no se toca nada.
export default function External({ game, onFinish }) {
  const ref = useRef(null)
  const wrap = useRef(null)
  const sent = useRef(false)
  const [done, setDone] = useState(null)
  const [box, setBox] = useState(null)
  const [turn, setTurn] = useState(!!game.turn)
  useEffect(() => {
    const on = (e) => {
      if (!ref.current || e.source !== ref.current.contentWindow) return
      const d = e.data
      if (d && d.tp === 'score' && typeof d.score === 'number' && !sent.current) {
        sent.current = true
        setDone(d.score)
        setTimeout(() => onFinish(Math.max(0, Math.round(d.score))), 2200)
      }
    }
    window.addEventListener('message', on)
    return () => window.removeEventListener('message', on)
  }, [])
  useEffect(() => {
    if (!game.turn) return
    const fit = () => { const r = wrap.current; if (r) setBox({ w: r.clientWidth, h: r.clientHeight }) }
    fit()
    const ro = new ResizeObserver(fit); ro.observe(wrap.current)
    return () => ro.disconnect()
  }, [])

  async function quit() {
    if (await ask('¿Salir de la partida? Si es un intento que puntúa, contará como 0.', { ok: 'Salir', cancel: 'Seguir jugando' })) onFinish(0)
  }
  const upright = box && box.h > box.w * 1.15
  const turned = turn && upright
  return (
    <div className="ext-wrap" ref={wrap}>
      <div className={`ext-stage ${turned ? 'turned' : ''}`} style={turned ? { width: box.h, height: box.w, left: box.w } : undefined}>
        <iframe ref={ref} src={`/alumnos/${game.file}?v=7`} title={game.name} className="ext-frame" allow="autoplay; fullscreen" />
        {!done && <button className="ext-quit" onClick={quit} aria-label="Salir">✕</button>}
        {game.turn && upright && !done && <button className="ext-turn" onClick={() => setTurn(!turn)}>{turned ? '↻' : '📱↻ Jugar en grande'}</button>}
      </div>
      {turned && done == null && <div className="turn-hint"><b>📱</b>Tumba el móvil</div>}
      {game.landscape && !game.turn && !done && <div className="rotate-hint">📱↻ Gira el móvil para jugar en grande</div>}
      {done != null && <div className="summary-wrap"><div className="summary glass"><h3>¡Partida terminada!</h3><div className="sum-total"><span>Puntos</span><b>{Math.round(done)}</b></div></div></div>}
    </div>
  )
}
