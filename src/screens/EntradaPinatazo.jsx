import { Suspense, useEffect, useState } from 'react'
import burro from '../assets/pinatazo-burro.webp'
import { corto } from '../casino'
import { sfx } from '../games/sfx'
import { perezoso } from '../perezoso'
import './impostor.css'

const Pinatazo = perezoso(() => import('./Pinatazo'))
const DONDE = { pinos: 'los Pinos', playa: 'Matalascañas', feria: 'la Feria' }, MODO = { tranqui: ' (Tranqui)', bestia: ' (Bestia)' }

// Cartel de Piñatazo en el Salón. Pregunta una vez al entrar; si el servidor no lo tiene abierto, no sale nada.
export default function EntradaPinatazo({ A, me, abierto = false, reloadCasino }) {
  const [x, setX] = useState(null), [dentro, setDentro] = useState(abierto)
  const mira = () => A.pinatazo?.().then((r) => setX(r?.on ? r : null)).catch(() => {})
  useEffect(() => { mira() }, [A])
  if (!x) return null
  const mejor = (l) => l.reduce((a, r) => (!a || r.ola > a.ola || (r.ola === a.ola && r.rank < a.rank) ? r : a), null)
  const yo = mejor(x.rank.filter((r) => r.id === me.id)), top = yo ? x.rank.find((r) => r.mapa === yo.mapa && r.dif === yo.dif) : mejor(x.rank)
  const texto = yo ? `Tu récord: ${yo.ola} ${yo.ola === 1 ? 'oleada' : 'oleadas'} en ${DONDE[yo.mapa]}${MODO[yo.dif] || ''}. ${yo.rank === 1 ? '¡Vas en cabeza!' : `Vas ${yo.rank}.º y manda ${corto(top.name)}.`}`
    : top ? `${corto(top.name)} ha aguantado ${top.ola} ${top.ola === 1 ? 'oleada' : 'oleadas'}. ¿Y tú?` : 'Coloca a los catorce y que ??? no se lleve los regalos.'
  return (
    <>
      <button className={`im-entrada pz-entrada ${yo ? '' : 'ya'}`} onClick={() => { sfx.tap(); setDentro(true) }}>
        <img src={burro} alt="" />
        <span><b>Piñatazo</b><small>{texto}</small></span>
      </button>
      {dentro && <Suspense fallback={null}><Pinatazo A={A} me={me} inicial={x} reloadCasino={reloadCasino} onClose={(apuntado) => { setDentro(false); apuntado.then(mira) }} /></Suspense>}
    </>
  )
}
