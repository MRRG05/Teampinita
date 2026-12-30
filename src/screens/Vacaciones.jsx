import { createPortal } from 'react-dom'
import { useAtras, useOcupado } from '../ui'

// Lo que se ha cerrado una temporada. Vuelve solo cuando el servidor lo abre (Casino.jsx)
const QUE = {
  futbol: { icon: '⚽', titulo: 'El fútbol está de vacaciones', dice: 'Los jugadores se han ido a la playa. Cuando vuelvan, aquí tendrás los partidos.' },
  bingo: { icon: '🎱', titulo: 'El bingo está de vacaciones', dice: 'El bombo descansa hasta que volváis a juntaros. Cuando haya partida, se abrirá solo.' },
}

export default function Vacaciones({ k, onClose }) {
  const x = QUE[k]
  useOcupado(true)
  useAtras(true, onClose)
  return createPortal(
    <div className="nv-fondo" role="dialog" aria-modal="true" aria-label={x.titulo} onClick={onClose}>
      <div className="nv-regalo vc" onClick={(e) => e.stopPropagation()}>
        <div className="vc-foco" aria-hidden="true"><span><i>🏖️</i><i>{x.icon}</i></span></div>
        <strong>{x.titulo}</strong>
        <p>{x.dice}</p>
        <button className="cs-go" onClick={onClose}>Vale</button>
      </div>
    </div>, document.body)
}
