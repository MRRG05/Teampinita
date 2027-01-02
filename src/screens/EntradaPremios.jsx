import { useEffect, useState } from 'react'
import { ESTATUILLA } from '../premiosArt'
import { TOTAL } from '../premios'
import { sfx } from '../games/sfx'
import './premios.css'

// Tarjeta de «Hoy» para los Premios Team Piñita. Si el servidor no los tiene abiertos, no sale nada
export default function EntradaPremios({ A, onOpen }) {
  const [x, setX] = useState(() => A.visto?.('get_premios') || null)
  useEffect(() => { A.premios?.(60000).then(setX).catch(() => {}) }, [A])
  if (!x?.on) return null
  const abre = () => { sfx.tap(); onOpen() }
  if (x.fin) return <button className="pr-entrada hecha" onClick={abre}><img src={ESTATUILLA} alt="" /><span><b>Premios entregados</b><small>Puedes repasar tus respuestas.</small></span></button>
  const quedan = TOTAL - x.hechas
  return (
    <button className="pr-entrada" onClick={abre}>
      <img src={ESTATUILLA} alt="" />
      <span><b>Premios Team Piñita 2026</b>
        <small>{!x.hechas ? 'Vota, contesta y llévate un premio.' : quedan ? `Te ${quedan === 1 ? 'queda 1 pregunta' : `quedan ${quedan} preguntas`}.` : 'Solo te falta entregarlo.'}</small>
        {x.hechas > 0 && <i className="pr-barra"><i style={{ width: `${(x.hechas / TOTAL) * 100}%` }} /></i>}
      </span>
    </button>
  )
}
