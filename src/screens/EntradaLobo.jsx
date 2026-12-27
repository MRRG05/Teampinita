import { Suspense, lazy, useEffect, useState } from 'react'
import { corto } from '../casino'
import { sfx } from '../games/sfx'
import { GRITOS } from '../pokerGritos'
import { fmtTime } from '../util'
import './impostor.css'
import './lobo.css'

const Lobo = lazy(() => import('./Lobo'))

// Cartel de El Lobo en el Salón. Pregunta una vez al entrar; si el servidor no lo tiene encendido, no sale nada.
let ultimo = null // { id, r }: el cartel sale al momento al volver al Salón, mientras se vuelve a preguntar
export default function EntradaLobo({ A, me, abierto = false }) {
  const [x, setX] = useState(() => (ultimo?.id === me.id ? ultimo.r : null)), [dentro, setDentro] = useState(abierto)
  const mira = () => A.lobo?.().then((r) => { ultimo = { id: me.id, r: r?.on ? r : null }; setX(ultimo.r) }).catch(() => {})
  useEffect(() => { mira() }, [A])
  if (!x) return null
  const j = x.juego, sala = j?.estado === 'sala', viva = j && !sala && j.estado !== 'fin', falta = x.abre && new Date(x.abre) > Date.now()
  const texto = falta ? `Se abre a las ${fmtTime(x.abre)}.`
    : sala ? (j.gente.length === 1 ? `${corto(j.gente[0].name)} ha abierto partida. ¡Apúntate!` : `Ya hay ${j.gente.length} esperando. ¡Apúntate!`)
      : viva ? (j.gente.some((g) => g.id === me.id) ? 'Tu partida está en marcha. Vuelve a entrar.' : 'Hay una partida en marcha.')
        : 'Hay lobos entre vosotros. Encontradlos antes de que os devoren.'
  return (
    <>
      <button className={`im-entrada lo-entrada ${sala || viva ? 'ya' : ''}`} disabled={falta} onClick={() => { sfx.tap(); setDentro(true) }}>
        <img src={GRITOS['¡AUUUUUH!'].src} alt="" />
        <span><b>El Lobo</b><small>{texto}</small></span>
      </button>
      {dentro && !falta && <Suspense fallback={null}><Lobo A={A} me={me} inicial={x} onClose={() => { setDentro(false); mira() }} /></Suspense>}
    </>
  )
}
