import { useEffect, useRef, useState } from 'react'
import { Avatar } from '../caras'
import { NIVELES, corto, marcar, nivelBote, quien, vistos } from '../casino'
import Confeti from '../confeti'
import { fanfarria } from '../fanfarria'
import { Titulo } from '../games/portada'
import { synth } from '../games/sfx'
import { LLAMAS, PINITA } from '../tiendaArt'
import { useAtras, useOcupado } from '../ui'
import { Pin } from './CasinoHoy'
import { Fuego, quieto } from './Fuego'

// El número sube poco a poco cuando crece el bote
function useSube(n) {
  const [v, setV] = useState(n), de = useRef(n)
  useEffect(() => {
    const a = de.current; de.current = n
    if (n <= a || quieto()) return setV(n)
    let i = 0
    const t = setInterval(() => { i++; setV(Math.round(a + ((n - a) * i) / 16)); if (i >= 16) clearInterval(t) }, 45)
    return () => { clearInterval(t); setV(n) }
  }, [n])
  return v
}
const Llamas = ({ nivel }) => <span className="bo-llamas" aria-hidden="true" style={{ height: `${[22, 42, 58, 76, 100][nivel]}%` }}><img src={LLAMAS} alt="" draggable={false} /><img src={LLAMAS} alt="" draggable={false} /></span>

// El bote de la Ruleta calentita. Va en todas las salas; dentro de la ruleta cuenta además las opciones que te quedan
export default function Bote({ b, me, d, onIr }) {
  const n = useSube(b.hay), nivel = nivelBote(b.hay), frio = b.hay < b.minimo
  const [, force] = useState(0)
  const ult = b.ult?.[0], nuevo = ult && Date.now() - new Date(ult.at) < 48 * 3600000 && vistos(me.id).bote !== ult.id && ult.who !== me.id && quien(d, ult.who)
  const Caja = onIr ? 'button' : 'div'
  return (
    <>
      {nuevo && <div className="panel gn-nuevo bo-aviso"><Avatar name={nuevo.name} emoji={nuevo.emoji} size={50} mood="happy" /><span><b>¡{corto(nuevo.name)} se ha llevado el bote!</b><small>{ult.n} piñitas de golpe en la ruleta. Empieza otro.</small></span><button className="btn small" onClick={() => { marcar(me.id, 'bote', ult.id); force((x) => x + 1) }}>Vale</button></div>}
      <Caja className={`bo n${nivel} ${onIr ? '' : 'sala'}`} onClick={onIr}>
        {quieto() ? <Llamas nivel={nivel} /> : <Fuego nivel={nivel} />}
        <span className="bo-txt">{onIr ? <b>Ruleta calentita</b> : <Titulo text="Ruleta calentita" />}<small>{NIVELES[nivel]}</small></span>
        <span className="bo-n"><img src={PINITA} alt="" draggable={false} />{n.toLocaleString('es-ES')}</span>
        {frio ? <span className="bo-barra"><i style={{ width: `${Math.max(4, (100 * b.hay) / b.minimo)}%` }} /><em>{b.minimo - b.hay === 1 ? 'Falta 1' : `Faltan ${b.minimo - b.hay}`} para poder ganarlo</em></span>
          : <span className="bo-di">{onIr ? 'Puede saltar en cualquier tirada' : b.quedan ? `Puede saltar si apuestas ${b.apuesta} o más. Hoy optas con ${b.quedan === 1 ? '1 tirada' : `${b.quedan} tiradas`}` : 'Ya has gastado tus 20 opciones de hoy. Se renuevan a las 22:00'}</span>}
        {b.regalo > 0 && <span className="bo-regalo">🎁 {b.regalo} de regalo de la casa por Navidad</span>}
      </Caja>
    </>
  )
}

// Se lo ha llevado: a pantalla completa y contando
export function Reventon({ n, onClose }) {
  const [v, setV] = useState(0), listo = v >= n
  useOcupado(true)
  useAtras(true, onClose)
  useEffect(() => {
    fanfarria.tachan(true)
    if (quieto()) return setV(n)
    let i = 0
    const t = setInterval(() => { i++; setV(Math.round((n * i) / 34)); synth.tone(500 + i * 42, 0.07, 'square', 0.03); if (i >= 34) { clearInterval(t); fanfarria.tachan(true); navigator.vibrate?.([80, 60, 80, 60, 240]) } }, 75)
    return () => clearInterval(t)
  }, [])
  return (
    <div className="tg-bote gordo bo-gana" role="dialog" aria-modal="true" aria-label="Te llevas el bote" onClick={() => listo && onClose()}>
      <div className="tg-bote-rayos" aria-hidden="true" />
      <div className="tg-lluvia" aria-hidden="true">{Array.from({ length: 34 }, (_, i) => <img key={i} src={PINITA} alt="" style={{ left: `${(i * 37) % 97}%`, width: 24 + ((i * 13) % 26), animationDelay: `${((i * 29) % 40) / 14}s`, animationDuration: `${2 + ((i * 17) % 10) / 7}s` }} />)}</div>
      {!quieto() && <Fuego nivel={4} />}
      <Titulo text="¡EL BOTE ES TUYO!" />
      <div className="tg-bote-n"><Pin n={v} /></div>
      <p>La Ruleta calentita ha reventado en tu tirada</p>
      <button className="cs-go" disabled={!listo} onClick={onClose}>¡A la saca!</button>
      <Confeti power={280} rain={6} y={0.38} />
    </div>
  )
}
