import { Suspense, lazy, useEffect, useState } from 'react'
import { sfx } from '../games/sfx'
import { maloSrc } from '../murdokuArt'
import './impostor.css'
import './murdoku.css'

const Murdoku = lazy(() => import('./Murdoku'))

// Cartel del Murdokupiña en el Salón. Pregunta una vez al entrar; si el servidor no lo tiene encendido, no sale nada.
export default function EntradaMurdoku({ A, me, abierto = false, onPremio }) {
  const [x, setX] = useState(null), [dentro, setDentro] = useState(abierto)
  const mira = () => A.murdoku?.().then((r) => setX(r?.on && r.casos.length ? r : null)).catch(() => {})
  useEffect(() => { mira() }, [A])
  if (!x) return null
  const quedan = x.casos.filter((c) => !c.yo?.resuelto)
  const texto = quedan.length > 1 ? `Tienes ${quedan.length} casos sin resolver.` : quedan.length ? `Caso ${quedan[0].k}: ${quedan[0].titulo}. ¿Quién era ??? disfrazado?` : x.casos.length < x.total && !x.prueba ? 'Todo resuelto. Mañana, otro caso.' : 'Has resuelto todos los casos.'
  return (
    <>
      <button className={`im-entrada mk-entrada ${quedan.length ? 'ya' : ''}`} onClick={() => { sfx.tap(); setDentro(true) }}>
        <img src={maloSrc()} alt="" />
        <span><b>Murdokupiña</b><small>{texto}</small></span>
      </button>
      {dentro && <Suspense fallback={null}><Murdoku A={A} me={me} inicial={x} onPremio={onPremio} onClose={() => { setDentro(false); mira() }} /></Suspense>}
    </>
  )
}
