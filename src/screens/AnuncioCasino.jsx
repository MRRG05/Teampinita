import { useEffect, useState } from 'react'
import { Muneco } from '../caras'
import { avisadoHoy, marcarAviso, vistos } from '../casino'
import { fanfarria } from '../fanfarria'
import { Titulo } from '../games/portada'
import { PINITA, dadoSrc } from '../tiendaArt'
import { hayAlgoAbierto, useOcupado } from '../ui'
import { Pin } from './CasinoHoy'

export const LLUVIA = Array.from({ length: 14 }, (_, i) => ({ left: `${(i * 37 + 5) % 97}%`, width: 20 + ((i * 7) % 5) * 5, animationDelay: `${-((i * 1.7) % 7)}s`, animationDuration: `${5.5 + ((i * 3) % 4)}s` }))
export const libre = () => document.visibilityState === 'visible' && !hayAlgoAbierto() && !document.querySelector('[aria-modal="true"], .modal-bg') && !/^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName || '')

// El estreno del casino: se cuenta a lo grande una vez por persona y móvil, y nunca encima de una partida ni de otra ventana
export default function AnuncioCasino({ d, me, pausa, onOpen }) {
  const [open, setOpen] = useState(false)
  const toca = !!d && !open && !pausa && !vistos(me.id).anuncio && !avisadoHoy(me.id)
  useEffect(() => {
    if (!toca) return
    const i = setInterval(() => { if (libre()) { setOpen(true); fanfarria.tachan(true) } }, 1200)
    return () => clearInterval(i)
  }, [toca])
  useOcupado(open)
  if (!open || !d) return null
  const cerrar = (entrar) => { marcarAviso(me.id, 'anuncio', 1); setOpen(false); if (entrar) onOpen() }
  return (
    <div className="an" role="dialog" aria-modal="true" aria-label="Ha llegado la ludopatía navideña">
      <div className="an-lluvia" aria-hidden="true">{LLUVIA.map((s, i) => <img key={i} src={PINITA} alt="" style={s} />)}</div>
      <div className="an-in">
        <p className="an-pre">Ha llegado la</p>
        <Titulo text="LUDOPATÍA NAVIDEÑA" />
        <div className="an-foto"><img src={dadoSrc(5)} alt="" /><Muneco name={me.name} look={{ gorro: 'corona' }} /><img src={dadoSrc(6)} alt="" /></div>
        <p className="an-saldo">Ya tienes <Pin n={d.yo.saldo} /> piñitas</p>
        <ul>
          <li><i>🍍</i><span><b>Cómo se consiguen</b>Todos empezáis con 100. Cada día caen 20 más, y otras 10 por cada juego que juegues y 10 por contestar el trivial. Repetir juegos de otros días en el Salón da hasta 300 más.</span></li>
          <li><i>🎰</i><span><b>Dónde se juegan</b>Apuesta quién gana el próximo día, gira la ruleta, reta a alguien{d.poker ? ' o siéntate en la mesa de póker en directo' : ''}.</span></li>
          <li><i>🛍️</i><span><b>En qué se gastan</b>Gorros, marcos y motes para ti. Y bromas para los demás, como un tomatazo en la cara.</span></li>
        </ul>
        <p className="an-nota">Son de mentira: no valen dinero ni dan puntos en la liga. Si te arruinas, mañana hay paga.</p>
      </div>
      <div className="an-pie"><button className="cs-go" onClick={() => cerrar(true)}>Entrar al casino</button><button className="rl-otra" onClick={() => cerrar(false)}>Luego</button></div>
    </div>
  )
}
