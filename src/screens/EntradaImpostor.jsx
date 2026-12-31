import { Suspense, lazy, useEffect, useState } from 'react'
import { Muneco } from '../caras'
import { corto } from '../casino'
import { sfx } from '../games/sfx'
import { fmtTime } from '../util'
import './impostor.css'

const Impostor = lazy(() => import('./Impostor'))

// Cartel del impostor en el Salón. Pregunta una vez al entrar; si el servidor no lo tiene encendido, no sale nada.
let ultimo = null // { id, r }: el cartel sale al momento al volver al Salón, mientras se vuelve a preguntar
export default function EntradaImpostor({ A, me, abierto = false }) {
  const [x, setX] = useState(() => (ultimo?.id === me.id ? ultimo.r : null)), [dentro, setDentro] = useState(abierto)
  const mira = () => A.impostor?.().then((r) => { ultimo = { id: me.id, r: r?.on ? r : null }; setX(ultimo.r) }).catch(() => {})
  useEffect(() => { mira() }, [A])
  if (!x) return null
  const j = x.juego, sala = j?.estado === 'sala', viva = j && !sala && j.estado !== 'fin', falta = x.abre && new Date(x.abre) > Date.now()
  const dia = falta && new Date(x.abre).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', timeZone: 'Europe/Madrid' })
  const texto = falta ? `Se abre el ${dia} a las ${fmtTime(x.abre)}. Ve metiendo palabras.`
    : sala ? (j.gente.length === 1 ? `${corto(j.gente[0].name)} ha abierto partida. ¡Apúntate!` : `Ya hay ${j.gente.length} esperando. ¡Apúntate!`)
      : viva ? (j.gente.some((g) => g.id === me.id) ? 'Tu partida está en marcha. Vuelve a entrar.' : 'Hay una partida en marcha.')
        : 'Todos sabéis la palabra menos uno. Descubridlo.'
  return (
    <>
      <button className={`im-entrada ${sala || viva ? 'ya' : ''}`} onClick={() => { sfx.tap(); setDentro(true) }}>
        <span className="im-tres" aria-hidden="true"><Muneco name="Mabel" /><Muneco name="Antonio" className="sombra" /><Muneco name="Paula" /></span>
        <span><b>El impostor</b><small>{texto}</small></span>
      </button>
      {dentro && <Suspense fallback={null}><Impostor A={A} me={me} inicial={x} onClose={() => { setDentro(false); mira() }} /></Suspense>}
    </>
  )
}
