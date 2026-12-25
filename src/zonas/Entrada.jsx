import { Suspense, lazy, useEffect, useState } from 'react'
import { Muneco } from '../caras'
import { sfx } from '../games/sfx'
import './entrada.css'

const QuintoWar = lazy(() => import('./QuintoWar'))
const ELLAS = ['Paula', 'Andrea Zapico', 'Camille', 'Carmen', 'Esther', 'Claudia', 'Mabel', 'Cristi']

// Cartel de QuintoWar en «Hoy» y en el Salón. Si el servidor no lo tiene abierto para esta persona, no sale nada.
// Mientras está cerrado se vuelve a mirar cada minuto con la app a la vista: Miguel lo abre desde su móvil y aparece solo en los demás
let ultimo = null // { id, r }: para no preguntar otra vez al cambiar de pestaña
export default function EntradaZonas({ A, me }) {
  const [x, setX] = useState(() => (ultimo?.id === me.id ? ultimo.r : null)), [dentro, setDentro] = useState(false)
  const mira = () => A.zonas?.().then((r) => { ultimo = { id: me.id, r, t: Date.now() }; setX(r) }).catch(() => {})
  useEffect(() => {
    const toca = () => { if (document.visibilityState === 'visible' && !ultimo?.r?.abierto && Date.now() - (ultimo?.t || 0) > 25000) mira() }
    if (!ultimo || ultimo.id !== me.id || Date.now() - ultimo.t > 25000) mira()
    const i = setInterval(toca, 60000); document.addEventListener('visibilitychange', toca)
    return () => { clearInterval(i); document.removeEventListener('visibilitychange', toca) }
  }, [A])
  if (!x?.on) return null
  const ella = ELLAS.includes(me.name)
  return (
    <>
      <button className="qw-entrada" onClick={() => { sfx.tap(); setDentro(true) }}>
        <span className="lado e0" aria-hidden="true"><Muneco name={ella ? me.name : 'Paula'} /></span>
        <span className="medio"><b>QuintoWar</b><small>{x.abierto ? 'Niñas contra niños. Aprende y practica.' : 'Cerrado: solo lo ves tú'}</small></span>
        <span className="lado e1" aria-hidden="true"><Muneco name={ella || me.tester ? 'Mario' : me.name} /></span>
      </button>
      {dentro && <Suspense fallback={null}><QuintoWar A={A} me={me} x={x} onCambia={mira} onClose={() => setDentro(false)} /></Suspense>}
    </>
  )
}
