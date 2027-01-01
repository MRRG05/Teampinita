import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import RENO from '../assets/sombras/b.webp'
import { sfx } from '../games/sfx'
import { useAtras, useOcupado } from '../ui'

// Huecos con lo que está por abrir: solo la silueta y una pista, sin decir qué es. Se quitan solos cuando el servidor abre el juego (Casino.jsx).
// La hora de verdad está en app_config; aquí va dicha de forma vaga. Si se cambia de día o de momento, hay que cambiarla también aquí.
const SOMBRAS = {
  carreras: { img: RENO, dia: '2026-12-26', cuando: 'a la hora del vermú', pista: 'Aquí todos sudan menos tú.' },
}
const dia = (t) => new Date(t).toLocaleDateString('sv', { timeZone: 'Europe/Madrid' })
const cuando = (s) => (s.dia === dia(Date.now()) ? `Hoy ${s.cuando}` : s.dia === dia(Date.now() + 864e5) ? `Mañana ${s.cuando}` : 'Muy pronto')

export default function Misterio({ ks }) {
  const [ver, setVer] = useState(null), s = SOMBRAS[ver]
  useOcupado(!!s)
  useAtras(!!s, () => setVer(null))
  useEffect(() => { if (ver && !ks.includes(ver)) setVer(null) }, [ks.join()])
  if (!ks.length) return null
  return (
    <>
      {ks.map((k) => <button key={k} className="so-hueco" aria-label="Algo secreto que aún no se ha abierto" onClick={() => { sfx.tap(); setVer(k) }}><img src={SOMBRAS[k].img} alt="" draggable={false} /><b aria-hidden="true">¿?</b></button>)}
      {s && createPortal(
        <div className="nv-fondo" role="dialog" aria-modal="true" aria-label="Algo secreto" onClick={() => setVer(null)}>
          <div className="nv-regalo so-carta" onClick={(e) => e.stopPropagation()}>
            <div className="so-foco"><img src={s.img} alt="Una silueta" draggable={false} /></div>
            <strong>{cuando(s)}</strong>
            <p><b>Pista:</b> {s.pista}</p>
            <button className="cs-go" onClick={() => setVer(null)}>Me quedo con la intriga</button>
          </div>
        </div>, document.body)}
    </>
  )
}
