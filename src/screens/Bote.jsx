import { useEffect, useRef, useState } from 'react'
import { Muneco } from '../caras'
import { NIVELES, corto, marcar, nivelBote, quien, vistos } from '../casino'
import Confeti from '../confeti'
import { fanfarria } from '../fanfarria'
import { Titulo } from '../games/portada'
import { sfx, synth } from '../games/sfx'
import { LLAMAS, PINITA } from '../tiendaArt'
import { useAtras, useOcupado } from '../ui'
import { libre } from './AnuncioCasino'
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
export default function Bote({ b, onIr }) {
  const n = useSube(b.hay), nivel = nivelBote(b.hay, b.minimo), frio = b.hay < b.minimo
  const Caja = onIr ? 'button' : 'div'
  return (
    <Caja className={`bo n${nivel} ${onIr ? '' : 'sala'}`} onClick={onIr}>
      {quieto() ? <Llamas nivel={nivel} /> : <Fuego nivel={nivel} />}
      <span className="bo-txt">{onIr ? <b>Ruleta calentita</b> : <Titulo text="Ruleta calentita" />}<small>{NIVELES[nivel]}</small></span>
      <span className="bo-n"><img src={PINITA} alt="" draggable={false} />{n.toLocaleString('es-ES')}</span>
      {frio ? <span className="bo-barra"><i style={{ width: `${Math.max(4, (100 * b.hay) / b.minimo)}%` }} /><em>{b.minimo - b.hay === 1 ? 'Falta 1' : `Faltan ${(b.minimo - b.hay).toLocaleString('es-ES')}`} para poder ganarlo</em></span>
        : <span className="bo-di">{onIr ? 'Puede saltar en cualquier tirada' : b.quedan ? `Puede saltar si apuestas ${b.apuesta} o más. Hoy optas con ${b.quedan === 1 ? '1 tirada' : `${b.quedan} tiradas`}` : 'Ya has gastado tus 20 opciones de hoy. Se renuevan a las 22:00'}</span>}
      {b.regalo > 0 && <span className="bo-regalo">🎁 {b.regalo} de regalo de la casa por Navidad</span>}
    </Caja>
  )
}

// Cuándo fue, dicho como lo diría cualquiera
function cuando(at) {
  const f = new Date(at), dias = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(f).setHours(0, 0, 0, 0)) / 864e5)
  return `${['hoy', 'ayer', 'anteayer'][dias] || 'hace unos días'} a las ${f.toLocaleTimeString('es-ES', { hour: 'numeric', minute: '2-digit' })}`
}

// Alguien ha reventado el bote. Al entrar al casino se celebra una vez a pantalla completa, y queda dos días en un cartel que vuelve a abrirla
export function Campeon({ d, me, parado }) {
  const [fiesta, setFiesta] = useState(false)
  const ult = d.bote.ult?.[0], p = ult && Date.now() - new Date(ult.at) < 48 * 3600000 && quien(d, ult.who), mio = ult?.who === me.id
  const toca = !!p && !mio && parado && vistos(me.id).boteFiesta !== ult.id
  useEffect(() => {
    if (!toca) return
    // Después del estreno del casino y sin nada más abierto: una tirada, otro anuncio, una mesa…
    const i = setInterval(() => { if (!vistos(me.id).anuncio || !libre()) return; clearInterval(i); marcar(me.id, 'boteFiesta', ult.id); setFiesta(true) }, 400)
    return () => clearInterval(i)
  }, [toca, ult?.id])
  if (!p) return null
  const name = corto(p.name)
  return (
    <>
      <button className="bo-rey" onClick={() => { sfx.tap(); setFiesta(true) }}>
        <Muneco name={p.name} mood="happy" />
        <span><small>{mio ? '¡El bote fue para ti!' : '¡Bote reventado!'}</small><b>{mio ? 'Te llevaste' : `${name} se llevó`} {ult.n.toLocaleString('es-ES')}</b><small>de golpe, {cuando(ult.at)}</small></span>
        <i aria-hidden="true">🏆</i>
      </button>
      {fiesta && <Fiesta n={ult.n} titulo="¡BOTE REVENTADO!" cara={p.name} antes={mio ? 'Te llevaste' : `${name} se ha llevado`} despues={`de golpe en la Ruleta calentita, ${cuando(ult.at)}`} boton={mio ? '¡A la saca!' : '¡Qué abuso!'} onClose={() => setFiesta(false)} />}
    </>
  )
}

export const Reventon = ({ n, onClose }) => <Fiesta n={n} titulo="¡EL BOTE ES TUYO!" despues="La Ruleta calentita ha reventado en tu tirada" boton="¡A la saca!" onClose={onClose} />

// A pantalla completa y contando
export function Fiesta({ n, titulo, cara, antes, despues, boton, onClose }) {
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
    <div className="tg-bote gordo bo-gana" role="dialog" aria-modal="true" aria-label={titulo} onClick={() => listo && onClose()}>
      <div className="tg-bote-rayos" aria-hidden="true" />
      <div className="tg-lluvia" aria-hidden="true">{Array.from({ length: 34 }, (_, i) => <img key={i} src={PINITA} alt="" style={{ left: `${(i * 37) % 97}%`, width: 24 + ((i * 13) % 26), animationDelay: `${((i * 29) % 40) / 14}s`, animationDuration: `${2 + ((i * 17) % 10) / 7}s` }} />)}</div>
      {!quieto() && <Fuego nivel={4} />}
      <Titulo text={titulo} />
      {cara && <div className="bo-podio"><Muneco name={cara} mood="happy" /></div>}
      {antes && <p className="bo-antes">{antes}</p>}
      <div className="tg-bote-n"><Pin n={v} /></div>
      <p>{despues}</p>
      <button className="cs-go" disabled={!listo} onClick={onClose}>{boton}</button>
      <Confeti power={280} rain={6} y={0.38} />
    </div>
  )
}
