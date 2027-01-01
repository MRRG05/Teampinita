import { useRef, useState } from 'react'
import Confeti from '../confeti'
import { fanfarria } from '../fanfarria'
import { sfx } from '../games/sfx'
import { TIENDA } from '../casino'
import { notify, useAtras, useOcupado } from '../ui'
import { Pin } from './CasinoHoy'
import Lamina, { Moneda, monedaDe } from './Lamina'

const CIFRAS = [10, 20, 30, 50, 75, 100], DE_ORO = [100, 150, 200, 250, 500]
const mezcla = (a) => a.map((x) => [Math.random(), x]).sort((x, y) => x[0] - y[0]).map((x) => x[1])
// Seis casillas: la cifra del premio sale tres veces; las demás, dos como mucho
const casillas = (premio, oro) => {
  const otras = mezcla((oro ? DE_ORO : CIFRAS).filter((x) => x !== premio))
  return mezcla(premio ? [premio, premio, premio, otras[0], otras[1], otras[2]] : [otras[0], otras[0], otras[1], otras[1], otras[2], otras[3]])
}

// Rasca y gana gratis: el botón va bajo el saldo, a mano en todas las salas. El premio lo decide el servidor antes de rascar.
export default function Rasca({ A, me, d, reload, setHold, irMonedas, onMas }) {
  const [boleto, setBoleto] = useState(null)
  const [busy, setBusy] = useState(false)
  useOcupado(busy || !!boleto)
  const hay = d.rasca > 0, fuera = useRef(false), visto = useRef(false)
  // Se puede salir cuando se quiera: el premio ya está cobrado, así que si no se ha llegado a ver, se dice
  const avisa = (premio) => { if (premio) notify(`Ese boleto tenía premio: te llevas ${premio} piñitas.`) }
  async function coger(oro = false) {
    setBusy(true); setHold(d.yo.saldo); fuera.current = false
    try { const { premio, quedan } = await (oro ? A.dorado() : A.rasca()); if (fuera.current) avisa(premio); else visto.current = false, setBoleto({ id: Date.now(), premio, quedan, oro, c: casillas(premio, oro) }); sfx.tap() } catch (e) { setHold(null); setBoleto(null); notify(e.message) }
    reload(); setBusy(false)
  }
  const cerrar = () => { fuera.current = true; setHold(null); setBoleto(null) }
  const salir = () => { sfx.tap(); cerrar(); if (!visto.current) avisa(boleto.premio) }
  useAtras(!!boleto, salir)
  return (
    <>
      {d.extra?.dorado > 0 && <button className="rc-boton on oro" disabled={busy} onClick={() => coger(true)}>✨ Rasca dorado{d.extra.dorado > 1 && <em>{d.extra.dorado}</em>}</button>}
      {hay || !d.extra ? <button className={`rc-boton ${hay ? 'on' : ''}`} disabled={!hay || busy} onClick={() => coger()}>🎟️ {hay ? 'Rasca y gana gratis' : 'Mañana, 3 rascas más'}{hay && <em>{d.rasca}</em>}</button> : <button className="rc-boton on" onClick={onMas}>🎟️ Consigue más rascas</button>}
      {hay && d.extra && <button className="cs-mas" onClick={onMas}>¿Cómo consigo más?</button>}
      {boleto && <Boleto key={boleto.id} b={boleto} A={A} me={me} d={d} reload={reload} busy={busy} onVer={() => { visto.current = true; setHold(null) }} onOtro={() => coger()} onClose={salir} onMonedas={() => { cerrar(); irMonedas() }} />}
    </>
  )
}

function Boleto({ b, A, me, d, reload, busy, onVer, onOtro, onClose, onMonedas }) {
  const [fin, setFin] = useState(false)
  const [vistas, setVistas] = useState([])
  const [moneda, setMoneda] = useState(() => monedaDe(me.name) || null)
  const mias = d.tengo.filter((k) => TIENDA.moneda.items[k])
  function ver() {
    if (fin) return
    setFin(true); onVer(); b.premio ? fanfarria.tachan(true) : sfx.bad()
  }
  function abre(i) {
    const v = [...vistas, i]; setVistas(v)
    if (v.length === 6 || (b.premio && v.filter((x) => b.c[x] === b.premio).length === 3)) ver()
  }
  async function cambiar(k) {
    const antes = moneda
    sfx.tap(); setMoneda(k)
    try { await A.wear('moneda', k); reload() } catch (e) { setMoneda(antes); notify(e.message) }
  }
  const otro = !b.premio && b.quedan > 0 && !b.oro
  const num = String(b.id).slice(-6)
  return (
    <div className="modal-bg rc-fondo" role="dialog" aria-modal="true" aria-label="Rasca y gana">
      <button className="rc-x" aria-label="Cerrar" onClick={onClose}>✕</button>
      <div className="rc-sombra"><div className={`rc-boleto ${b.oro ? 'oro' : ''}`}>
        <div className="rc-cab"><img src="/logo.svg" alt="" /><h2><span>Rasca</span> {b.oro ? 'dorado' : 'y gana'}</h2><i>Hasta<b>{b.oro ? 500 : 100}</b></i></div>
        <p className="rc-como">{b.oro ? 'Este toca siempre: 100 o más' : 'Tres cifras iguales y te las llevas'}</p>
        <div className="rc-campo">
          <Lamina fin={fin} moneda={moneda} me={me} onAbre={abre}>
            <div className="rc-casillas">{b.c.map((n, i) => <span key={i} className={`rc-c ${fin && b.premio === n ? 'si' : ''}`}><Pin n={n} /></span>)}</div>
          </Lamina>
          {fin && <b className={`rc-sello ${b.premio ? 'si' : ''}`}>{b.premio ? 'Premiado' : 'Sin premio'}</b>}
        </div>
        <div className="rc-pie" aria-live="polite">
          {fin ? <><p>{b.premio ? <>Te llevas <Pin n={b.premio} /></> : 'Esta vez no ha tocado'}</p>
            <button className="cs-go" disabled={busy} onClick={otro ? onOtro : onClose}>{b.premio ? 'Me las llevo' : otro ? 'A por otro' : 'Otra vez será'}</button>
            <div className="rc-fila"><button className="rl-otra" onClick={onMonedas}>Otra moneda</button>{otro && <button className="rl-otra" onClick={onClose}>Salir</button>}</div></>
            : <>{mias.length > 0 ? <div className="rc-monedas" role="group" aria-label="Con qué moneda rascas">{[null, ...mias].map((k) => <button key={k || 'pina'} className={moneda === k ? 'on' : ''} aria-pressed={moneda === k} aria-label={k ? TIENDA.moneda.items[k] : 'Piñita'} onClick={() => cambiar(k)}><Moneda k={k} name={me.name} emoji={me.emoji} /></button>)}</div> : <p>Rasca las bolas con el dedo</p>}
              <button className="rl-otra" onClick={ver}>Destaparlo todo</button></>}
        </div>
        <div className="rc-talon"><i aria-hidden="true" /><span>N.º {num}<br />Casino Piñita</span></div>
      </div></div>
      {fin && b.premio > 0 && <Confeti power={b.premio >= 50 ? 200 : 110} y={0.4} />}
    </div>
  )
}
