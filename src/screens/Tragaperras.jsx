import { useEffect, useRef, useState } from 'react'
import { Avatar } from '../caras'
import { RODILLO, TRAGA, corto, marcar, premioTraga, quien } from '../casino'
import Confeti from '../confeti'
import { fanfarria } from '../fanfarria'
import { sfx } from '../games/sfx'
import { BRASA, PINITA, ceniceroSrc, copaSrc, simboloSrc } from '../tiendaArt'
import { notify, useOcupado } from '../ui'
import { Pin } from './CasinoHoy'

const azar = () => RODILLO[Math.floor(Math.random() * RODILLO.length)]
const NOMBRE = { pina: 'piña', cara: 'tu cara', estrella: 'estrella', regalo: 'regalo', campana: 'campana', carbon: 'carbón' }
const Simbolo = ({ k, p }) => (k === 'cara' ? <Avatar name={p.name} emoji={p.emoji} size={56} mood="happy" /> : <img src={simboloSrc(k)} alt="" draggable={false} />)
// Bombillas por todo el marco, en orden, para que las luces corran alrededor
const ARRIBA = 14, LADO = 14
const LUCES = [...Array.from({ length: ARRIBA }, (_, i) => [(100 * i) / ARRIBA, 0]), ...Array.from({ length: LADO }, (_, i) => [100, (100 * i) / LADO]), ...Array.from({ length: ARRIBA }, (_, i) => [100 - (100 * i) / ARRIBA, 100]), ...Array.from({ length: LADO }, (_, i) => [0, 100 - (100 * i) / LADO])]
const FOCOS = [[8, 9, 46, '#ff4fa0'], [84, 5, 60, '#ffc93a'], [94, 38, 38, '#39d5ff'], [2, 46, 54, '#a05cff'], [88, 66, 50, '#ff5a3c'], [10, 74, 40, '#39d5ff'], [48, 2, 34, '#a05cff']]
// Las casillas de un rodillo, de arriba abajo: las tres que se quedan a la vista y, detrás, las que pasan hasta llegar a las de antes
const tira = (k, antes, n) => [azar(), k, azar(), ...Array.from({ length: n }, azar), ...antes]

export default function Tragaperras({ A, me, d, reload, setHold }) {
  const [stake, setStake] = useState(5)
  const [rod, setRod] = useState(() => ['cara', 'pina', 'cara'].map((k) => ({ id: 0, c: [azar(), k, azar()], s: 0 })))
  const [gira, setGira] = useState(false)
  const [res, setRes] = useState(null)
  const [cuenta, setCuenta] = useState(0) // el premio va subiendo en el marcador
  const alive = useRef(true), timers = useRef([]), antes = useRef([])
  useEffect(() => { alive.current = true; marcar(me.id, 'traga', 1); return () => { alive.current = false; timers.current.forEach(clearTimeout); setHold(null) } }, [])
  useOcupado(gira)
  const { quedan } = d.traga, saldo = d.yo.saldo
  const premios = gira ? antes.current : d.traga.premios // el premio en curso no se enseña hasta que paran los rodillos
  if (!gira) antes.current = d.traga.premios
  const luego = (f, ms) => timers.current.push(setTimeout(f, ms))

  async function tirar() {
    if (gira) return
    timers.current = []; setGira(true); setRes(null); setCuenta(0); setHold(saldo - stake); sfx.boom()
    let r
    try { r = await A.traga(stake) } catch (e) { notify(e.message); setGira(false); setHold(null); return reload() }
    if (!alive.current) return
    reload()
    const quiet = matchMedia('(prefers-reduced-motion: reduce)').matches, casi = r.r[0] === r.r[1] && r.r[0] !== 'carbon' // con dos iguales, el tercero se hace de rogar
    const S = quiet ? [0.2, 0.3, 0.4] : [1.1, 1.7, casi ? 3.7 : 2.3]
    setRod((v) => v.map((x, i) => ({ id: x.id + 1, c: tira(r.r[i], x.c.slice(0, 3), Math.round(S[i] * 13)), s: S[i] })))
    S.forEach((s) => luego(sfx.flip, s * 1000))
    if (!quiet) { for (let t = 60; t < 1650; t += 85) luego(sfx.tap, t); if (casi) luego(() => fanfarria.redoble(1.7), 1800) }
    luego(() => {
      const p = premioTraga(r.r)
      if (quiet) setCuenta(r.pays); else for (let i = 0; i <= 14; i++) luego(() => setCuenta(Math.round((r.pays * i) / 14)), i * (p.n === 3 ? 90 : 45))
      setGira(false); setHold(null); setRes({ ...r, ...p })
      if (r.pays > r.stake) fanfarria.tachan(p.veces >= 8); else if (r.pays) sfx.good(); else sfx.bad()
    }, S[2] * 1000 + 120)
  }

  const gana = res && res.pays > res.stake
  const dice = gira ? '¡Suerte!' : !res ? 'Tira de la palanca'
    : res.n === 3 && res.k === 'carbon' ? 'Tres de carbón. Algo habrás hecho'
      : res.n === 3 && res.k === 'pina' ? '¡¡TRES PIÑAS!!'
        : gana ? '¡Premio!' : res.pays ? 'Recuperas lo tuyo' : 'Nada. La siguiente es la buena'
  const q = Math.ceil((quedan / 20) * 10) / 10 // la copa y el cigarrillo duran lo que las tiradas del día
  const no = quedan < 1 ? 'Mañana, otra ronda' : saldo < stake ? 'No te llegan las piñitas' : null
  return (
    <>
      <div className={`tg ${gira ? 'gira' : gana ? (res.n === 3 ? 'gana bote' : 'gana') : ''}`}>
        <div className="tg-focos" aria-hidden="true">{FOCOS.map(([x, y, s, c], i) => <i key={i} style={{ left: `${x}%`, top: `${y}%`, width: s, height: s, background: c, animationDelay: `${-i * 0.9}s` }} />)}</div>
        <div className="tg-rayos" aria-hidden="true" />
        <div className="tg-maq">
          <div className="tg-rotulo" aria-hidden="true"><i>★</i>{[...'Piñita Loca'].map((c, i) => <span key={i} style={{ '--i': i }}>{c === ' ' ? '\u00a0' : c}</span>)}<i>★</i></div>
          <div className="tg-cuerpo">
            <div className="tg-luces" aria-hidden="true">{LUCES.map(([x, y], i) => <i key={i} className={`l${i % 3}`} style={{ left: `${x}%`, top: `${y}%`, '--i': i % 6 }} />)}</div>
            <div className="tg-caja">
              <div className="tg-rod">
                {rod.map((x, i) => (
                  <div key={i} className={res?.veces > 0 && res.r[i] === res.k ? 'si' : ''}>
                    <div key={x.id} className="tg-tira" style={{ '--n': x.c.length - 3, animationDuration: `${x.s}s` }}>{x.c.map((k, j) => <span key={j}><Simbolo k={k} p={me} /></span>)}</div>
                  </div>
                ))}
                <u aria-hidden="true" />
              </div>
            </div>
            <div className="tg-led"><b aria-live="polite">{dice}</b>{gana && <strong>{cuenta}</strong>}</div>
            <div className="tg-mandos">
              <div className="cs-fichas tg-fichas">{[5, 10, 20].map((n) => <button key={n} className={`fi f${n === 20 ? 25 : n} ${stake === n ? 'on' : ''}`} disabled={gira} aria-pressed={stake === n} aria-label={`Apostar ${n}`} onClick={() => { sfx.tap(); setStake(n) }}>{n}</button>)}</div>
              <button className="cs-go" disabled={gira || !!no} onClick={tirar}>{no || <>Tirar por {stake}<small>{quedan === 1 ? 'Te queda 1 tirada hoy' : `Te quedan ${quedan} tiradas hoy`}</small></>}</button>
            </div>
            <button className={`tg-palanca ${gira ? 'baja' : ''}`} aria-label="Tirar de la palanca" disabled={gira || !!no} onClick={tirar}><i /></button>
          </div>
        </div>
        <div className="tg-mesa" aria-hidden="true">
          <img className="tg-copa" src={copaSrc(q)} alt="" draggable={false} />
          <span className="tg-pila">{[0, 1, 2, 3].map((i) => <img key={i} src={PINITA} alt="" draggable={false} style={{ '--i': i }} />)}</span>
          <span className="tg-cen"><img src={ceniceroSrc(q)} alt="" draggable={false} />{q > 0 && <span className="tg-humo" style={{ left: `${BRASA(q) - 4}%` }}><i /><i /><i /><i /></span>}</span>
          {gana && <span className="tg-chorro">{Array.from({ length: res.n === 3 ? 18 : 8 }, (_, i) => <img key={i} src={PINITA} alt="" style={{ '--x': `${((i * 53) % 150) - 75}px`, animationDelay: `${i * 0.07}s` }} />)}</span>}
        </div>
        {gana && res.n === 3 && <Confeti power={res.k === 'pina' ? 240 : 140} y={0.35} />}
      </div>
      <div className="panel">
        <h3>Lo que paga por {stake}</h3>
        <table className="tg-tabla"><thead><tr><th /><th>Tres iguales</th><th>Dos iguales</th></tr></thead><tbody>
          {TRAGA.map(([k, tres, dos]) => <tr key={k}><td><Simbolo k={k} p={me} /><span>{NOMBRE[k][0].toUpperCase() + NOMBRE[k].slice(1)}</span></td><td>{tres ? <Pin n={tres * stake} /> : 'Nada'}</td><td>{dos ? <Pin n={dos * stake} /> : 'Nada'}</td></tr>)}
        </tbody></table>
        <p className="hint">Cuenta la fila del centro y da igual el orden. Son 20 tiradas al día.</p>
      </div>
      {premios.length > 0 && <div className="panel"><h3>Los últimos premios gordos</h3>{premios.map((x) => { const p = quien(d, x.who); return <div key={x.id} className="tg-premio"><Avatar name={p.name} emoji={p.emoji} size={36} mood="happy" /><b>{corto(p.name)}</b><span aria-label={x.r.map((k) => NOMBRE[k]).join(', ')}>{x.r.map((k, i) => <Simbolo key={i} k={k} p={p} />)}</span><Pin n={x.pays} /></div> })}</div>}
    </>
  )
}
