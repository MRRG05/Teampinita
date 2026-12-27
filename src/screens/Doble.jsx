import { useEffect, useRef, useState } from 'react'
import { corto } from '../casino'
import Confeti from '../confeti'
import { fanfarria } from '../fanfarria'
import { Titulo } from '../games/portada'
import { sfx, synth } from '../games/sfx'
import { notify, useAtras, useOcupado } from '../ui'
import { Pin } from './CasinoHoy'
import { Carta } from './Poker'
import './doble.css'

export const DOBLES = 3 // cuántas veces seguidas se puede doblar
export const DOBLE_MAX = 500 // lo más que se puede poner en juego de una vez
// Con lo que acabas de ganar: rojo o negro, mitad y mitad. O lo doblas o te quedas sin ello. El servidor saca la carta.
export default function Doble({ A, me, n, onClose }) {
  const [hay, setHay] = useState(n), [ve, setVe] = useState(0), [carta, setCarta] = useState(null), [elige, setElige] = useState(null), [fin, setFin] = useState(null) // fin: 'pierde' | 'tope'
  const T = useRef([]), vivo = useRef(true)
  const espera = !!elige && !carta
  useOcupado(true)
  useAtras(true, () => !espera && onClose())
  useEffect(() => { vivo.current = true; return () => { vivo.current = false; T.current.forEach(clearTimeout) } }, [])
  const luego = (f, ms) => T.current.push(setTimeout(f, ms))
  async function va(color) {
    if (elige || fin) return
    setElige(color); setCarta(null); fanfarria.redoble(1.5)
    for (let t = 0; t < 1500; t += 300) luego(() => synth.tone(74, 0.2, 'sine', 0.3, 42), t)
    let r
    try { [r] = await Promise.all([A.doble(color), new Promise((ok) => setTimeout(ok, 1500))]) } catch (e) { notify(e.message); return onClose() }
    if (!vivo.current) return
    setCarta({ c: r.c, bien: r.gana }); sfx.boom()
    luego(() => {
      if (!r.gana) { setHay(0); setFin('pierde'); return sfx.bad() }
      setHay(r.hay); setVe(r.van); fanfarria.tachan(true)
      if (r.van >= DOBLES || r.hay > DOBLE_MAX) setFin('tope'); else luego(() => { setElige(null); setCarta(null) }, 1500)
    }, 480)
  }
  return (
    <div className={`tg-bote db ${carta ? (carta.bien ? 'bien' : 'mal') : espera ? 'late' : ''}`} role="dialog" aria-modal="true" aria-label="Doble o nada">
      <div className="tg-bote-rayos" aria-hidden="true" />
      <Titulo text={fin === 'pierde' ? '¡Nada!' : fin ? '¡Doblado!' : '¿Doble o nada?'} />
      <div className="tg-bote-n"><Pin n={hay} /></div>
      <div className="db-pasos" aria-label={`Has doblado ${ve} de ${DOBLES} veces`}>{Array.from({ length: DOBLES }, (_, i) => <i key={i} className={i < ve ? 'si' : ''}>x{2 ** (i + 1)}</i>)}</div>
      <div className={`db-carta ${carta ? 've' : espera ? 'tiembla' : ''}`}><span><Carta />{carta && <Carta c={carta.c} cls="cara" />}</span></div>
      <p aria-live="polite">{fin === 'pierde' ? `Se lo queda la casa, ${corto(me.name)}` : fin ? 'Y hasta aquí, que te conocemos' : espera ? 'A ver…' : carta ? '¡Lo doblas!' : 'La carta será roja o negra. Mitad y mitad.'}</p>
      {fin ? <button className="cs-go" onClick={onClose}>{fin === 'pierde' ? 'Volver a la máquina' : '¡A la saca!'}</button> : <>
        <div className="db-elige"><button className={`rojo ${elige === 'rojo' ? 'on' : ''}`} disabled={!!elige} onClick={() => va('rojo')}>♥ Roja</button><button className={`negro ${elige === 'negro' ? 'on' : ''}`} disabled={!!elige} onClick={() => va('negro')}>♠ Negra</button></div>
        <button className="rl-otra db-planto" disabled={!!elige} onClick={onClose}>Me planto con {hay}</button>
      </>}
      {carta?.bien && <Confeti key={ve} power={110 + 60 * ve} y={0.42} />}
    </div>
  )
}
