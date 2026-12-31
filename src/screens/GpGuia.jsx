import { Titulo } from '../games/portada'
import { sfx } from '../games/sfx'
import { PASAN } from '../granPremio'
import { useAtras, useOcupado } from '../ui'
import { Pin } from './CasinoHoy'

const PASOS = [
  ['🏎️', 'Corréis los 14', `Dos semifinales de siete coches. Los ${PASAN} primeros de cada una pasan a la final.`],
  ['🎯', 'Tú apuestas', 'A quién gana, a quién llega entre los primeros o a la copa. Desde las 22:00 del día antes y hasta que sale cada carrera.'],
  ['📺', 'A las 16:15, en directo', 'Cinco carreras en un cuarto de hora. Si a esa hora no puedes, luego ves la repetición sin que nadie te cuente quién gana.'],
]

// Cómo funciona el Gran Premio, en corto. Sale sola la primera vez que se entra y se vuelve a abrir desde las reglas
export default function GpGuia({ bote, antes, onClose }) {
  useOcupado(true)
  useAtras(true, onClose)
  return (
    <div className="an gp-guia" role="dialog" aria-modal="true" aria-label="Cómo funciona el Gran Premio">
      <div className="an-in">
        <Titulo text="Así va el Gran Premio" />
        <ul>
          {PASOS.map(([i, t, s]) => <li key={t}><i aria-hidden="true">{i}</i><span><b>{t}</b>{s}</span></li>)}
          <li className="oro"><i aria-hidden="true">🏆</i><span><b>El bote: <Pin n={bote} /></b>Se reparte entre quienes acierten quién gana la final. Si no acierta nadie, se guarda para el día siguiente.</span></li>
        </ul>
        <p className="an-nota">Las piñitas son de mentira y esto no da puntos en la liga.</p>
      </div>
      <div className="an-pie"><button className="cs-go" onClick={() => { sfx.tap(); onClose() }}>{antes ? '¡A apostar!' : '¡Entendido!'}</button></div>
    </div>
  )
}
