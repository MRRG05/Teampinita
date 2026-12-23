import { useState } from 'react'
import { GANAR, PORQUE, boletos, marcar, vistos } from '../casino'
import { useAtras, useOcupado } from '../ui'

// Las seis maneras de ganar rascas y tiradas, con lo que llevas hoy
export function Maneras({ e }) {
  return <ul className="gn-lista">{GANAR.map((x) => { const va = e && x.va?.(e); return <li key={x.k}><i>{x.icon}</i><span><b>{x.da}</b>{x.por}{va && <em>{va}</em>}</span></li> })}</ul>
}

export default function Ganar({ d, onClose }) {
  useOcupado(true)
  useAtras(true, onClose)
  return (
    <div className="modal-bg" role="dialog" aria-modal="true" aria-label="Cómo conseguir más rascas y tiradas" onClick={onClose}>
      <div className="modal gn" onClick={(ev) => ev.stopPropagation()}>
        <h2>Consigue más rascas y tiradas</h2>
        <Maneras e={d.extra} />
        <p className="hint">Lo que ganes no caduca. Cada día tienes además 3 rascas y 25 tiradas, y esas se gastan primero.</p>
        <button className="btn primary big" onClick={onClose}>Vale</button>
      </div>
    </div>
  )
}

// Lo que se ha ganado desde la última vez que se miró
export function Ganado({ d, me, onMas }) {
  const [, force] = useState(0)
  const nuevo = d.extra.ult.filter((x) => x.id > (vistos(me.id).extra || 0))
  if (!nuevo.length) return null
  const junta = {} // lo mismo por lo mismo, en una línea
  nuevo.forEach((x) => { const k = `${x.why}${x.what}`; junta[k] = junta[k] ? { ...junta[k], n: junta[k].n + x.n } : { ...x } })
  const por = {}
  Object.values(junta).forEach((x) => (por[x.why] ||= []).push(boletos(x)))
  const visto = () => { marcar(me.id, 'extra', nuevo[0].id); force((x) => x + 1) }
  return (
    <div className="panel gn-nuevo">
      <h3>🎁 Has ganado</h3>
      {Object.entries(por).map(([k, v]) => <p key={k}><b>{v.join(' y ')}</b> {PORQUE[k]}</p>)}
      <div><button className="btn small primary" onClick={visto}>¡Vamos!</button><button className="btn small" onClick={onMas}>Cómo gano más</button></div>
    </div>
  )
}
