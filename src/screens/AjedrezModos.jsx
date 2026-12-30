import { MODOS, RITMOS, modo } from '../ajedrez'
import { Titulo } from '../games/portada'
import { sfx } from '../games/sfx'
import { useAtras, useOcupado } from '../ui'
import { Vitrina } from './Piezas'

// Un trocito de tablero con lo que hace distinto a cada modo
const DIBUJO = { clasico: '...k..Q..P......', loca: 'nqbrppppPPPPNQBR', colina: '.....K..........', jaques: 'k..R............', peones: '.k..ppppPPPP.K..' }
const Dibujo = ({ k }) => (
  <span className={`aj-dib ${k}`} aria-hidden="true">
    <Vitrina L={[...DIBUJO[k]]} cols={4} />
    {k === 'jaques' && <span className="aj-jaques"><i className="on" /><i className="on" /><i className="on" /></span>}
  </span>
)
const Modo = ({ x }) => <><Dibujo k={x.k} /><span><b>{x.icon} {x.name}</b><small>{x.mas}</small></span></>

// Qué es cada modo y cada ritmo. Sale sola la primera vez que se entra al ajedrez. onPick: se ha abierto al preparar una partida, y tocar un modo lo deja elegido
export function Guia({ k, onPick, onClose }) {
  useOcupado(true)
  useAtras(true, onClose)
  return (
    <div className="an aj-guia" role="dialog" aria-modal="true" aria-label="Los modos del ajedrez">
      <div className="an-in">
        <Titulo text="Cinco maneras de jugar" />
        <p>Las piezas se mueven igual en todas. Amenazar al rey es dar <b>jaque</b>, y si no puede escapar es <b>jaque mate</b>: ganas en cualquier modo. Si no sabes mover una pieza, tócala y verás dónde puede ir.</p>
        <div className="aj-modos-l">{MODOS.map((x) => (onPick ? <button key={x.k} className={k === x.k ? 'on' : ''} aria-pressed={k === x.k} onClick={() => { sfx.tap(); onPick(x.k); onClose() }}><Modo x={x} /></button> : <div key={x.k}><Modo x={x} /></div>))}</div>
        <h3>¿Y el tiempo?</h3>
        <div className="aj-ritmos-l">{RITMOS.map((x) => <p key={x.k}><i>{x.icon}</i><span><b>{x.name}.</b> {x.how}</span></p>)}</div>
      </div>
      <div className="an-pie"><button className="cs-go" onClick={() => { sfx.tap(); onClose() }}>{onPick ? 'Volver' : '¡Entendido!'}</button></div>
    </div>
  )
}

// La regla de un solo modo, encima de la partida
export const Regla = ({ k, onClose }) => (
  <div className="modal-bg" onClick={onClose}><div className="modal center cs-felt aj-regla" role="dialog" aria-modal="true" aria-label={modo(k).name} onClick={(e) => e.stopPropagation()}>
    <Dibujo k={k} />
    <Titulo text={modo(k).name} />
    <p>{modo(k).mas}</p>
    <button className="cs-go" onClick={() => { sfx.tap(); onClose() }}>¡Entendido!</button>
  </div></div>
)
