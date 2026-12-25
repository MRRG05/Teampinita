import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import RENO from '../assets/sombras/b.webp'
import { sfx } from '../games/sfx'
import { useAtras, useOcupado } from '../ui'

// Huecos con lo que está por abrir: solo la silueta y una pista, sin decir qué es. Se quitan solos cuando el servidor abre el juego (Casino.jsx).
// La hora de verdad está en app_config; aquí va dicha de forma vaga. Si se cambia de día o de momento, hay que cambiarla también aquí.
const seg = (x1, y1, x2, y2) => `<path d="M${x1} ${y1} L${x2} ${y2}"/>`
const BOMBO = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 122"><g fill="none" stroke="#000" stroke-width="3.4" stroke-linecap="round"><circle cx="56" cy="50" r="42" stroke-width="5.5"/><ellipse cx="56" cy="50" rx="27" ry="42"/><ellipse cx="56" cy="50" rx="9.500" ry="42"/>${seg(14, 50, 98, 50)}${seg(20, 29, 92, 29)}${seg(20, 71, 92, 71)}<path d="M56 50 H107 V70" stroke-width="6"/><path d="M14 52 L4 116 M98 52 L108 116" stroke-width="7"/></g><g><circle cx="107" cy="72" r="7"/><rect x="0" y="111" width="112" height="10" rx="5"/>${[[31, 76], [43, 82], [56, 78], [69, 83], [80, 75], [50, 68], [64, 67], [38, 64], [74, 62]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7.200"/>`).join('')}<circle cx="56" cy="104" r="7.500"/></g></svg>`)}`
const SOMBRAS = {
  bingo: { img: BOMBO, dia: '2026-12-26', cuando: 'en la comida', pista: 'Da vueltas y más vueltas, hasta que alguien pega un grito.' },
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
