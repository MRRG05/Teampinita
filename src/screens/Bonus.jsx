import { useEffect, useRef, useState } from 'react'
import { RODILLO, corto } from '../casino'
import Confeti from '../confeti'
import { fanfarria } from '../fanfarria'
import { Titulo } from '../games/portada'
import { sfx, synth } from '../games/sfx'
import { COFRE, PINITA } from '../tiendaArt'
import { useAtras, useOcupado } from '../ui'
import { Pin } from './CasinoHoy'
import { quieto } from './Fuego'

const de = () => RODILLO[Math.floor(Math.random() * RODILLO.length)]

// La barra del cofre: una rayita por tirada, y no se vacía de un día para otro
export const Barra = ({ lleva, tope }) => (
  <div className="tb-barra" aria-label={`Cofre: ${lleva} de ${tope} tiradas`}>
    <span className="tb-tubo"><i style={{ width: `${(100 * lleva) / tope}%` }} /><b>{lleva === tope ? '¡Cofre lleno!' : tope - lleva === 1 ? '¡A una tirada del cofre!' : `${lleva} de ${tope} para el cofre`}</b></span>
    <img className={tope - lleva <= 5 ? 'ya' : ''} src={COFRE(false)} alt="" draggable={false} />
  </div>
)

// Tres BONUS: seis tiradas gratis con premios dobles, una detrás de otra. El servidor ya las ha sorteado todas.
export function Ronda({ ronda, stake, Simbolo, me, onClose }) {
  const [n, setN] = useState(-1) // -1 presentación, 0-5 tirada en curso, 6 fin
  const [par, setPar] = useState(3), [suma, setSuma] = useState(0)
  const [rod, setRod] = useState([['pina'], ['pina'], ['pina']])
  const T = useRef([])
  const fin = n >= ronda.length, total = ronda.reduce((a, x) => a + x.pays, 0)
  useOcupado(true)
  useAtras(true, () => (fin ? onClose() : setN(ronda.length)))
  useEffect(() => {
    T.current.forEach(clearTimeout); T.current = []
    const luego = (f, ms) => T.current.push(setTimeout(f, ms))
    if (n < 0) { fanfarria.tachan(true); luego(() => setN(0), quieto() ? 900 : 2100); return () => T.current.forEach(clearTimeout) }
    if (fin) { setSuma(total); setPar(3); if (total) fanfarria.tachan(true); else sfx.bad(); return }
    const x = ronda[n], q = quieto()
    setPar(0); setRod(x.r.map((k, i) => [k, ...Array.from({ length: 7 + i * 4 }, de)]))
    x.r.forEach((k, i) => luego(() => { setPar(i + 1); synth.tone(150, 0.12, 'sine', 0.22, 60); if (x.r.slice(0, i).includes(k) && k !== 'carbon') synth.tone([660, 880, 1180][i], 0.25, 'triangle', 0.09) }, q ? 200 : 520 + i * 260))
    luego(() => { if (x.pays) { setSuma((s) => s + x.pays); (x.pays >= 8 * stake ? fanfarria.tachan(true) : sfx.star()) } }, q ? 300 : 1160)
    luego(() => setN((v) => v + 1), (q ? 1100 : 1850) + (x.pays >= 8 * stake ? 900 : 0))
    return () => T.current.forEach(clearTimeout)
  }, [n])
  const x = ronda[n], listo = par === 3
  return (
    <div className="tg-bote gordo tb-ronda" role="dialog" aria-modal="true" aria-label="Ronda bonus">
      <div className="tg-bote-rayos" aria-hidden="true" />
      <Titulo text={fin ? '¡Fin de la ronda!' : '¡Ronda bonus!'} />
      {n < 0 ? <p className="tb-lema">{ronda.length} tiradas gratis<br />con premios dobles</p> : <>
        {!fin && <>
          <div className="tb-puntos" aria-label={`Tirada ${n + 1} de ${ronda.length}`}>{ronda.map((r, i) => <i key={i} className={i < n || (i === n && listo) ? (r.pays ? 'si' : 'no') : i === n ? 'va' : ''} />)}</div>
          <div className="tb-rod">{rod.map((c, i) => <div key={i} className={listo && x.pays && x.r.filter((k) => k === x.r[i]).length > 1 && x.r[i] !== 'carbon' ? 'si' : ''}><div key={n} style={{ '--n': c.length - 1, animationDuration: `${0.52 + i * 0.26}s` }}>{c.map((k, j) => <span key={j}><Simbolo k={k} p={me} /></span>)}</div></div>)}</div>
          <p className="tb-toca" aria-live="polite">{!listo ? 'Gratis y doble' : x.pays ? `¡+${x.pays}!` : 'Esta no'}</p>
        </>}
        <div className="tg-bote-n"><Pin n={suma} /></div>
        {fin && <p>{total ? `Todo para ti, ${corto(me.name)}` : 'Ni una. Eso también tiene mérito'}</p>}
      </>}
      <button className={fin ? 'cs-go' : 'rl-otra'} onClick={() => (fin ? onClose() : setN(ronda.length))}>{fin ? '¡A la saca!' : 'Ir al resultado'}</button>
      {fin && total > 0 && <Confeti power={220} rain={3} y={0.38} />}
    </div>
  )
}

// El cofre lleno: se abre tocándolo
export function Cofre({ n, onClose }) {
  const [abierto, setAbierto] = useState(false)
  useOcupado(true)
  useAtras(true, onClose)
  const abre = () => { if (abierto) return; setAbierto(true); sfx.boom(); fanfarria.tachan(true) }
  return (
    <div className={`tg-bote tb-cofre ${abierto ? 'gordo' : ''}`} role="dialog" aria-modal="true" aria-label="Cofre">
      <div className="tg-bote-rayos" aria-hidden="true" />
      <Titulo text={abierto ? '¡Cofre abierto!' : '¡Cofre lleno!'} />
      <button className={`tb-arca ${abierto ? 'on' : ''}`} onClick={abre} aria-label="Abrir el cofre"><img src={COFRE(abierto)} alt="" draggable={false} />{abierto && <span aria-hidden="true">{Array.from({ length: 12 }, (_, i) => <img key={i} src={PINITA} alt="" style={{ '--x': `${((i * 53) % 220) - 110}px`, '--y': `${-90 - ((i * 37) % 90)}px`, animationDelay: `${i * 0.04}s` }} />)}</span>}</button>
      <div className="tg-bote-n">{abierto ? <Pin n={n} /> : <p>30 tiradas dan para esto</p>}</div>
      <button className="cs-go" onClick={abierto ? onClose : abre}>{abierto ? '¡A la saca!' : 'Ábrelo'}</button>
      {abierto && <Confeti power={150} y={0.38} />}
    </div>
  )
}
