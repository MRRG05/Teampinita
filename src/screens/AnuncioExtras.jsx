import { useEffect, useState } from 'react'
import { Muneco } from '../caras'
import { avisadoHoy, marcarAviso, vistos } from '../casino'
import { fanfarria } from '../fanfarria'
import { Titulo } from '../games/portada'
import { PINITA } from '../tiendaArt'
import { useOcupado } from '../ui'
import { LLUVIA, libre } from './AnuncioCasino'
import { Maneras } from './Ganar'

// Más rascas y tiradas: qué se da y por qué. Una vez por persona y móvil, después del estreno del casino y nunca encima de otra cosa
export default function AnuncioExtras({ d, me, pausa, onOpen }) {
  const [open, setOpen] = useState(false)
  const v = vistos(me.id), toca = !!d?.extra && !open && !pausa && !!v.anuncio && !v.anuncioExtras && !avisadoHoy(me.id)
  useEffect(() => {
    if (!toca) return
    const i = setInterval(() => { if (libre()) { setOpen(true); fanfarria.tachan(true) } }, 1200)
    return () => clearInterval(i)
  }, [toca])
  useOcupado(open)
  if (!open || !d?.extra) return null
  const cerrar = (entrar) => { marcarAviso(me.id, 'anuncioExtras', 1); setOpen(false); if (entrar) onOpen() }
  const hay = [d.rasca > 0 && `${d.rasca} ${d.rasca === 1 ? 'rasca' : 'rascas'}`, d.traga?.quedan > 0 && `${d.traga.quedan} ${d.traga.quedan === 1 ? 'tirada' : 'tiradas'}`].filter(Boolean).join(' y ')
  return (
    <div className="an gn-an" role="dialog" aria-modal="true" aria-label="Más rascas y tiradas">
      <div className="an-lluvia" aria-hidden="true">{LLUVIA.map((s, i) => <img key={i} src={PINITA} alt="" style={s} />)}</div>
      <div className="an-in">
        <p className="an-pre">Rescate a los arruinados</p>
        <Titulo text="MÁS RASCAS Y TIRADAS" />
        <div className="gn-por"><Muneco name={me.name} /><p>Hay quien ya se ha fundido las piñitas en la ruleta y la tragaperras. Para que nadie se quede mirando, ahora <b>se ganan usando la app</b>.</p></div>
        <Maneras e={d.extra} />
        <p className="an-nota">Lo que ganes no caduca, y nada de esto da puntos en la liga.</p>
      </div>
      <div className="an-pie"><button className="cs-go" onClick={() => cerrar(true)}>{hay ? <>A gastarlos<small>Ahora tienes {hay}</small></> : 'Entrar al casino'}</button><button className="rl-otra" onClick={() => cerrar(false)}>Luego</button></div>
    </div>
  )
}
