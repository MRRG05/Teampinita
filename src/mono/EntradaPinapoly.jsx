import { Suspense, useEffect, useState } from 'react'
import { corto } from '../casino'
import { sfx } from '../games/sfx'
import { perezoso } from '../perezoso'
import { LOGO } from './logo'
import '../screens/impostor.css'

const Pinapoly = perezoso(() => import('./Pinapoly'))

// Cartel del Piñapoly en el Salón. Pregunta una vez al entrar; si el servidor no lo tiene abierto, no sale nada.
let ultimo = null
export default function EntradaPinapoly({ A, me, abierto = false, reloadCasino }) {
  const [x, setX] = useState(() => (ultimo?.id === me.id ? ultimo.r : null)), [dentro, setDentro] = useState(abierto)
  const mira = () => A.pinapoly?.().then((r) => { ultimo = { id: me.id, r: r?.on ? r : null }; setX(ultimo.r) }).catch(() => {})
  useEffect(() => { mira() }, [A])
  if (!x) return null
  const mia = x.mesas.find((m) => m.estado === 'viva' && m.gente.some((g) => g.id === me.id)), sala = x.mesas.find((m) => m.estado === 'sala'), host = sala?.gente.find((g) => g.id === sala.host)
  const texto = mia ? (mia.pausa ? 'Tu partida está en pausa. Seguid cuando queráis.' : 'Tu partida está en marcha. Vuelve a entrar.')
    : sala ? `${corto((host || sala.gente[0]).name)} ha abierto una mesa y ${sala.gente.length === 1 ? 'busca gente' : `ya son ${sala.gente.length}`}. ¡Apúntate!`
      : 'El Monopoly de siempre, con vuestras calles. De 2 a 8 por mesa.'
  return (
    <>
      <button className={`im-entrada pp-entrada ${mia || sala ? 'ya' : ''}`} onClick={() => { sfx.tap(); setDentro(true) }}>
        <img src={LOGO} alt="" />
        <span><b>Piñapoly</b><small>{texto}</small></span>
      </button>
      {dentro && <Suspense fallback={null}><Pinapoly A={A} me={me} inicial={x} reloadCasino={reloadCasino} onClose={() => { setDentro(false); mira() }} /></Suspense>}
    </>
  )
}
