import { Suspense, lazy, useEffect, useState } from 'react'
import { Muneco } from '../caras'
import { sfx } from '../games/sfx'
import './entrada.css'

const QuintoWar = lazy(() => import('./QuintoWar'))
const ELLAS = ['Paula', 'Andrea Zapico', 'Camille', 'Carmen', 'Esther', 'Claudia', 'Mabel', 'Cristi']

// Cartel de QuintoWar en «Hoy» y en el Salón. Si el servidor no lo tiene abierto para esta persona, no sale nada.
// Mientras está cerrado, o si ya toca un turno nuevo, se vuelve a mirar con la app a la vista (cada minuto en plena guerra; cerrado, cada cinco): Miguel lo abre desde su móvil y aparece solo en los demás
let ultimo = null // { id, r }: para no preguntar otra vez al cambiar de pestaña
export default function EntradaZonas({ A, me }) {
  const [x, setX] = useState(() => (ultimo?.id === me.id ? ultimo.r : null)), [dentro, setDentro] = useState(false)
  const mira = () => A.zonas?.().then((r) => { ultimo = { id: me.id, r, t: Date.now() }; setX(r) }).catch(() => {})
  useEffect(() => {
    const falta = (r) => !r?.abierto || (r.partida ? r.partida.estado === 'viva' && Date.parse(r.partida.cierra) < Date.now() : r.plan && Date.parse(`${r.plan.empieza}T00:00`) < Date.now())
    const cada = () => (ultimo?.r?.abierto || ultimo?.r?.partida ? 25000 : 290000)
    const toca = () => { if (document.visibilityState === 'visible' && falta(ultimo?.r) && Date.now() - (ultimo?.t || 0) > cada()) mira() }
    if (!ultimo || ultimo.id !== me.id || Date.now() - ultimo.t > cada()) mira()
    const i = setInterval(toca, 60000); document.addEventListener('visibilitychange', toca)
    return () => { clearInterval(i); document.removeEventListener('visibilitychange', toca) }
  }, [A])
  if (!x?.on) return null
  const p = x.partida, ella = ELLAS.includes(me.name)
  return (
    <>
      <button className="qw-entrada" onClick={() => { sfx.tap(); setDentro(true) }}>
        <span className="lado e0" aria-hidden="true"><Muneco name={ella ? me.name : 'Paula'} /></span>
        <span className="medio"><b>QuintoWar</b><small>{!x.abierto ? 'Cerrado: solo lo ves tú' : !p ? 'Niñas contra niños. Aprende y practica.' : `Niñas ${p.pts[0]}, niños ${p.pts[1]}. ${p.estado === 'fin' ? 'Se acabó la guerra.' : p.falta ? 'Te falta mover.' : `Turno ${p.turno}: ya has movido.`}`}</small></span>
        <span className="lado e1" aria-hidden="true"><Muneco name={ella || me.tester ? 'Mario' : me.name} /></span>
      </button>
      {dentro && <Suspense fallback={null}><QuintoWar A={A} me={me} x={x} onCambia={mira} onClose={() => setDentro(false)} /></Suspense>}
    </>
  )
}
