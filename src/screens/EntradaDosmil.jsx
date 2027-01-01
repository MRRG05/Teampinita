import { Suspense, lazy, useEffect, useState } from 'react'
import { sfx } from '../games/sfx'
import { num } from '../marcas'
import './impostor.css'
import './dosmil.css'

const Dosmil = lazy(() => import('./Dosmil'))

// Cartel del 2048 en el Salón. Pregunta una vez al entrar; si el servidor no lo tiene abierto, no sale nada.
export default function EntradaDosmil({ A, me, abierto = false, reloadCasino }) {
  const [x, setX] = useState(null), [dentro, setDentro] = useState(abierto)
  const mira = () => A.dosmil?.().then((r) => setX(r?.on ? r : null)).catch(() => {})
  useEffect(() => { mira() }, [A])
  if (!x) return null
  const yo = x.rank.find((r) => r.id === me.id), top = x.rank[0]
  return (
    <>
      <button className="im-entrada dm-entrada" onClick={() => { sfx.tap(); setDentro(true) }}>
        <i aria-hidden="true"><u className="v2">2</u><u className="v512">0</u><u className="v64">4</u><u className="v2048">8</u></i>
        <span><b>2048</b><small>{yo ? `Tu récord: ${num(yo.score)}. ${yo.rank === 1 ? '¡Vas en cabeza!' : `Vas ${yo.rank}.º y manda ${top.name.split(' ')[0]}.`}` : 'Junta números iguales hasta llegar al 2048.'}</small></span>
      </button>
      {dentro && <Suspense fallback={null}><Dosmil A={A} me={me} inicial={x} reloadCasino={reloadCasino} onClose={(apuntado) => { setDentro(false); apuntado.then(mira) }} /></Suspense>}
    </>
  )
}
