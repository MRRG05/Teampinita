import { useEffect, useRef, useState } from 'react'
import { ask } from '../ui'

// Juego de los alumnos dentro de un iframe. El juego avisa con postMessage({ tp: 'score', score }) al terminar.
export default function External({ game, onFinish }) {
  const ref = useRef(null)
  const [done, setDone] = useState(null)
  useEffect(() => {
    const on = (e) => {
      if (!ref.current || e.source !== ref.current.contentWindow) return
      const d = e.data
      if (d && d.tp === 'score' && typeof d.score === 'number' && !done) {
        setDone(d.score)
        setTimeout(() => onFinish(Math.max(0, Math.round(d.score))), 2200)
      }
    }
    window.addEventListener('message', on)
    return () => window.removeEventListener('message', on)
  }, [done])

  async function quit() {
    if (await ask('¿Salir de la partida? Si es un intento que puntúa, contará como 0.', { ok: 'Salir', cancel: 'Seguir jugando' })) onFinish(0)
  }
  return (
    <div className="ext-wrap">
      <iframe ref={ref} src={`/alumnos/${game.file}?v=1`} title={game.name} className="ext-frame" allow="autoplay; fullscreen" />
      {!done && <button className="ext-quit" onClick={quit}>✕</button>}
      {game.landscape && !done && <div className="rotate-hint">📱↻ Gira el móvil para jugar en grande</div>}
      {done != null && <div className="summary-wrap"><div className="summary glass"><h3>¡Partida terminada!</h3><div className="sum-total"><span>Puntos</span><b>{Math.round(done)}</b></div></div></div>}
    </div>
  )
}
