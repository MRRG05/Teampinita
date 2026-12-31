import { useEffect, useState } from 'react'
import { COMODIN } from '../comodinArt'
import { sfx } from '../games/sfx'
import { reenvia } from '../comodin'
import './comodin.css'

const VISTO = 'tp_comodin4_visto'
export const olvidaAviso = () => localStorage.removeItem(VISTO) // solo para el ensayo

// Mini anuncio en «Hoy»: ya hay tercer y cuarto comodín. Sale desde que se abren hasta que se toca o se cierra
export function AvisoComodin({ A, onOpen }) {
  const [x, setX] = useState(null), [visto, setVisto] = useState(() => !!localStorage.getItem(VISTO))
  useEffect(() => { if (!visto) A.comodin?.().then(setX).catch(() => {}) }, [A])
  if (visto || !x?.on || !(x.precios?.length > 2)) return null
  const cierra = () => { sfx.tap(); localStorage.setItem(VISTO, '1'); setVisto(true) }
  return (
    <div className="co-aviso-hoy">
      <button className="co-entrada" onClick={() => { cierra(); onOpen() }}><img src={COMODIN} alt="" /><span><b>¡Más comodines!</b><small>Ahora, hasta cuatro. El tercero cuesta {x.precios[2]} piñitas y el cuarto, {x.precios[3]}.</small></span></button>
      <button className="co-x" aria-label="Cerrar" onClick={cierra}>✕</button>
    </div>
  )
}

// Acceso al comodín. En «Hoy» (mini) solo sale si aún hay algo que hacer con él; en el Salón, siempre. Si el servidor no lo tiene abierto, no sale nada.
export default function EntradaComodin({ A, onOpen, mini = false }) {
  const [x, setX] = useState(() => A.visto?.('get_comodin') || null)
  useEffect(() => { reenvia(A).then(() => A.comodin?.(60000)).then((r) => setX(r)).catch(() => {}) }, [A])
  if (!x?.on) return null
  const medias = x.mios.find((c) => c.quedan > 0), falta = x.juegos.some((j) => !j.jugado && !x.mios.some((c) => c.day === j.day && c.slot === j.slot))
  if (mini && !medias && x.precio !== 0 && !(falta && x.precio != null)) return null
  const b = medias ? 'Comodín a medias' : x.precio === 0 ? 'Tienes un comodín' : 'Comodín'
  const s = medias ? `Te ${medias.quedan === 1 ? 'queda 1 intento' : `quedan ${medias.quedan} intentos`}.`
    : x.precio == null ? 'Ya no te quedan más.'
      : x.precio > 0 ? `Otro por ${x.precio.toLocaleString('es-ES')} piñitas.`
        : falta ? 'Recupera un juego que no jugaste. Es gratis.' : 'Mejora tu puntuación en un juego. Es gratis.'
  const abre = () => { sfx.tap(); onOpen() }
  if (mini) return <button className="panel co-mini" onClick={abre}><img src={COMODIN} alt="" /><span><b>{b}</b></span></button>
  return <button className="co-entrada" onClick={abre}><img src={COMODIN} alt="" /><span><b>{b}</b><small>{s}</small></span></button>
}
