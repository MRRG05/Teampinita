import { useEffect, useRef, useState } from 'react'
import { Avatar } from '../caras'
import { RODILLO, TRAGA, corto, marcar, premioTraga, quien } from '../casino'
import Confeti from '../confeti'
import { fanfarria } from '../fanfarria'
import { sfx } from '../games/sfx'
import { simboloSrc } from '../tiendaArt'
import { notify, useOcupado } from '../ui'
import { Pin } from './CasinoHoy'

const azar = () => RODILLO[Math.floor(Math.random() * RODILLO.length)]
const NOMBRE = { pina: 'piña', cara: 'tu cara', estrella: 'estrella', regalo: 'regalo', campana: 'campana', carbon: 'carbón' }
const Simbolo = ({ k, p }) => (k === 'cara' ? <Avatar name={p.name} emoji={p.emoji} size={56} mood="happy" /> : <img src={simboloSrc(k)} alt="" draggable={false} />)
// Las casillas de un rodillo, de arriba abajo: las tres que se quedan a la vista y, detrás, las que pasan hasta llegar a las de antes
const tira = (k, antes, n) => [azar(), k, azar(), ...Array.from({ length: n }, azar), ...antes]

export default function Tragaperras({ A, me, d, reload, setHold }) {
  const [stake, setStake] = useState(5)
  const [rod, setRod] = useState(() => ['cara', 'pina', 'cara'].map((k) => ({ id: 0, c: [azar(), k, azar()], s: 0 })))
  const [gira, setGira] = useState(false)
  const [res, setRes] = useState(null)
  const alive = useRef(true), timers = useRef([]), antes = useRef([])
  useEffect(() => { alive.current = true; marcar(me.id, 'traga', 1); return () => { alive.current = false; timers.current.forEach(clearTimeout); setHold(null) } }, [])
  useOcupado(gira)
  const { quedan } = d.traga, saldo = d.yo.saldo
  const premios = gira ? antes.current : d.traga.premios // el premio en curso no se enseña hasta que paran los rodillos
  if (!gira) antes.current = d.traga.premios
  const luego = (f, ms) => timers.current.push(setTimeout(f, ms))

  async function tirar() {
    if (gira) return
    timers.current = []; setGira(true); setRes(null); setHold(saldo - stake); sfx.boom()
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
      setGira(false); setHold(null); setRes({ ...r, ...p })
      if (r.pays > r.stake) fanfarria.tachan(p.veces >= 8); else if (r.pays) sfx.good(); else sfx.bad()
    }, S[2] * 1000 + 120)
  }

  const gana = res && res.pays > res.stake
  const dice = gira ? '¡Suerte!' : !res ? 'Tira de la palanca'
    : res.n === 3 && res.k === 'carbon' ? 'Tres de carbón. Algo habrás hecho'
      : res.n === 3 && res.k === 'pina' ? '¡¡TRES PIÑAS!!'
        : gana ? '¡Premio!' : res.pays ? 'Recuperas lo tuyo' : 'Nada. La siguiente es la buena'
  const no = quedan < 1 ? 'Mañana, 20 tiradas más' : saldo < stake ? 'No te llegan las piñitas' : null
  return (
    <>
      <div className={`cs-felt tg ${gana ? 'gana' : ''}`}>
        <div className="tg-maq">
          <div className="tg-caja">
            <div className="tg-luces" aria-hidden="true">{Array.from({ length: 11 }, (_, i) => <i key={i} style={{ '--i': i }} />)}</div>
            <div className="tg-rod">
              {rod.map((x, i) => (
                <div key={i} className={res?.veces > 0 && res.r[i] === res.k ? 'si' : ''}>
                  <div key={x.id} className="tg-tira" style={{ '--n': x.c.length - 3, animationDuration: `${x.s}s` }}>{x.c.map((k, j) => <span key={j}><Simbolo k={k} p={me} /></span>)}</div>
                </div>
              ))}
            </div>
          </div>
          <button className={`tg-palanca ${gira ? 'baja' : ''}`} aria-label="Tirar de la palanca" disabled={gira || !!no} onClick={tirar}><i /></button>
        </div>
        <div className="tg-res" aria-live="polite"><b>{dice}</b>{gana && <Pin n={res.pays} />}</div>
        <div className="cs-fichas tg-fichas">{[5, 10, 20].map((n) => <button key={n} className={`fi f${n === 20 ? 25 : n} ${stake === n ? 'on' : ''}`} disabled={gira} aria-pressed={stake === n} onClick={() => { sfx.tap(); setStake(n) }}>{n}</button>)}</div>
        <button className="cs-go" disabled={gira || !!no} onClick={tirar}>{no || <>Tirar por {stake}<small>{quedan === 1 ? 'Te queda 1 tirada hoy' : `Te quedan ${quedan} tiradas hoy`}</small></>}</button>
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
