import { useEffect, useRef, useState } from 'react'
import { Avatar, Muneco, faceSrc } from '../caras'
import Confeti from '../confeti'
import { fanfarria } from '../fanfarria'
import { sfx } from '../games/sfx'
import { Titulo } from '../games/portada'
import { DEDOS, MANO, RETOS, contestados, corto, meRetan, quien, verReto } from '../casino'
import { CARA, CRUZ, dadoSrc } from '../tiendaArt'
import { ask, notify, useOcupado } from '../ui'
import { fmtLeft } from '../util'
import { Pin } from './CasinoHoy'
import { Caras, Fichas } from './Casino'

const juego = (k) => RETOS.find((x) => x.k === k)
const LADO = { p: 'pares', n: 'nones', c: 'cara', x: 'cruz' }, OTRO = { p: 'nones', n: 'pares', c: 'cruz', x: 'cara' }

// Retos entre dos: no hace falta estar conectados a la vez. La jugada de quien reta viaja tapada hasta que el otro contesta.
export default function Retos({ A, me, d, reload, setHold }) {
  const [play, setPlay] = useState(null) // reto que estoy contestando
  const [show, setShow] = useState(null) // duelo que se está viendo
  const mios = d.retos.filter((r) => r.a === me.id), para = meRetan(d, me), libres = d.retos.filter((r) => !r.b && r.a !== me.id), nuevos = contestados(d, me)
  const drop = async (r, t) => { if (!(await ask(t, { ok: 'Sí' }))) return; try { await A.dropReto(r.id) } catch (e) { notify(e.message) } reload() }
  const ver = (r) => { setHold(null); setShow(r) }
  const cerrar = () => { verReto(me, show.id); setShow(null); setHold(null); reload() }
  return (
    <>
      {nuevos.length > 0 && <button className="tr-new" onClick={() => ver(nuevos[nuevos.length - 1])}><i className="rt-ico">{juego(nuevos[nuevos.length - 1].game).icon}</i><span><b>¡{corto(quien(d, nuevos[nuevos.length - 1].b).name)} ha contestado!</b><small>Toca para ver quién gana{nuevos.length > 1 ? ` (y ${nuevos.length - 1} más)` : ''}</small></span></button>}
      {[...para, ...libres].map((r) => (
        <div key={r.id} className="panel rt-in">
          <Avatar name={quien(d, r.a).name} emoji={quien(d, r.a).emoji} size={52} mood="happy" />
          <span><b>{corto(quien(d, r.a).name)} {r.b ? 'te reta' : 'reta a quien se atreva'}</b><small>{juego(r.game).icon} {juego(r.game).name} · quedan {fmtLeft(new Date(r.hasta) - Date.now() - d.offset)}</small></span>
          <Pin n={r.stake} />
          <div className="row">{r.b && <button className="btn small" onClick={() => drop(r, `¿Pasas del reto de ${corto(quien(d, r.a).name)}?`)}>Paso</button>}<button className="btn small primary" disabled={r.stake > d.yo.saldo} onClick={() => setPlay(r)}>{r.stake > d.yo.saldo ? 'No te llega' : 'Acepto'}</button></div>
        </div>
      ))}
      <Lanzar A={A} me={me} d={d} reload={reload} llenos={mios.length >= 3} />
      {mios.length > 0 && <div className="panel"><h3>Esperando respuesta</h3>{mios.map((r) => (
        <div key={r.id} className="cs-line"><i className="rt-ico">{juego(r.game).icon}</i><span><b>{r.b ? `A ${corto(quien(d, r.b).name)}` : 'A quien se atreva'}</b><small>{r.stake} piñitas · {jugada(r)}quedan {fmtLeft(new Date(r.hasta) - Date.now() - d.offset)}</small></span><button className="btn small" onClick={() => drop(r, `¿Retiras el reto? Recuperas tus ${r.stake} piñitas.`)}>Retirar</button></div>
      ))}</div>}
      {d.jugados.length > 0 && <div className="panel"><h3>Últimos duelos</h3>{d.jugados.filter((r) => !nuevos.includes(r)).slice(0, 12).map((r) => {
        const w = r.winner && quien(d, r.winner), l = r.winner && quien(d, r.winner === r.a ? r.b : r.a)
        return <button key={r.id} className="cs-line rt-old" onClick={() => ver(r)}><i className="rt-ico">{juego(r.game).icon}</i><span>{w ? <em><b>{corto(w.name)}</b> le gana {r.stake} a <b>{corto(l.name)}</b></em> : <em>Empate entre <b>{corto(quien(d, r.a).name)}</b> y <b>{corto(quien(d, r.b).name)}</b></em>}</span><small>Ver</small></button>
      })}</div>}
      {play && <Contestar A={A} d={d} r={play} onClose={() => setPlay(null)} onDone={(x) => { setHold(d.yo.saldo); setPlay(null); setShow(x); verReto(me, x.id); reload() }} />}
      {show && <Duelo d={d} me={me} r={show} onClose={cerrar} />}
    </>
  )
}
const jugada = (r) => (r.game === 'ppt' ? `${[...r.move].map((m) => MANO[m][0]).join('')} · ` : r.game === 'pares' ? `${LADO[r.move[0]]}, ${r.move[1]} · ` : r.game === 'moneda' ? `${LADO[r.move]} · ` : '')

// Elegir jugada. value: '' | 'pat' | 'p3' | '3' | 'c'. a: soy quien reta (elijo lado)
function Jugada({ game, a, value, onChange }) {
  if (game === 'ppt') return (
    <div className="rt-ppt">
      <div className="rt-slots">{[0, 1, 2].map((i) => <span key={i} className={value[i] ? 'ok' : ''}>{value[i] ? MANO[value[i]][0] : i + 1}</span>)}{value && <button className="btn small" onClick={() => onChange(value.slice(0, -1))}>Borrar</button>}</div>
      <div className="rt-manos">{Object.entries(MANO).map(([k, [e, n]]) => <button key={k} disabled={value.length > 2} onClick={() => { sfx.flip(); onChange(value + k) }}><i>{e}</i>{n}</button>)}</div>
    </div>
  )
  if (game === 'moneda') return !a ? null : <div className="rt-lados">{[['c', CARA, 'Cara'], ['x', CRUZ, 'Cruz']].map(([k, src, n]) => <button key={k} className={value === k ? 'on' : ''} aria-pressed={value === k} onClick={() => { sfx.flip(); onChange(k) }}><img src={src} alt="" />{n}</button>)}</div>
  if (game === 'pares') {
    const lado = a ? (/^[pn]/.test(value) ? value[0] : '') : '', n = value.replace(/\D/g, '')
    return (
      <>
        {a && <div className="rt-lados txt">{[['p', 'Pares'], ['n', 'Nones']].map(([k, l]) => <button key={k} className={lado === k ? 'on' : ''} aria-pressed={lado === k} onClick={() => { sfx.flip(); onChange(k + n) }}>{l}</button>)}</div>}
        <div className="rt-dedos">{DEDOS.map((e, i) => <button key={i} className={n === String(i) ? 'on' : ''} aria-pressed={n === String(i)} onClick={() => { sfx.flip(); onChange(lado + i) }}><i>{e}</i>{i}</button>)}</div>
      </>
    )
  }
  return null
}
const lista = (game, a, v) => ({ dado: true, moneda: !a || !!v, ppt: v.length === 3, pares: (a ? /^[pn]\d$/ : /^\d$/).test(v) })[game]

function Lanzar({ A, me, d, reload, llenos }) {
  const [game, setGame] = useState('dado')
  const [to, setTo] = useState(null) // id, o 0 para quien se atreva
  const [move, setMove] = useState('')
  const [stake, setStake] = useState(10)
  const [busy, setBusy] = useState(false)
  useOcupado(to != null || !!move || busy)
  const bet = Math.min(stake, d.yo.saldo), ok = to != null && lista(game, true, move) && bet >= 5
  async function send() {
    setBusy(true)
    try { await A.reto(game, to || null, bet, move); sfx.star(); setMove(''); setTo(null); notify(to ? `Reto enviado. En cuanto ${corto(quien(d, to).name)} conteste, lo verás aquí.` : 'Reto lanzado. El primero que pique, juega.') } catch (e) { notify(e.message) }
    await reload(); setBusy(false)
  }
  return (
    <div className="cs-felt">
      <div className="cs-close"><b>Lanzar un reto</b><span>{llenos ? 'Ya tienes 3 esperando' : 'Uno contra uno'}</span></div>
      <div className="cs-kinds four">{RETOS.map((x) => <button key={x.k} className={game === x.k ? 'on' : ''} aria-pressed={game === x.k} onClick={() => { setGame(x.k); setMove('') }}><i>{x.icon}</i>{x.name}</button>)}</div>
      <p className="cs-ask">{juego(game).how}</p>
      <Jugada game={game} a value={move} onChange={setMove} />
      <p className="cs-ask"><b>¿Contra quién?</b></p>
      <button className={`rt-any ${to === 0 ? 'on' : ''}`} aria-pressed={to === 0} onClick={() => { sfx.tap(); setTo(0) }}>📣 Contra quien se atreva</button>
      <Caras d={d} off={[me.id]} sel={to ? [to] : []} onPick={setTo} />
      <div className="cs-bet">
        <Fichas value={bet} onChange={setStake} max={d.yo.saldo} />
        <button className="cs-go" disabled={!ok || busy || llenos} onClick={send}>{llenos ? 'Espera a que te contesten' : to == null ? 'Elige rival' : !lista(game, true, move) ? 'Elige tu jugada' : <>{to ? `Retar a ${corto(quien(d, to).name)}` : 'Lanzar el reto'}<small>{bet} piñitas cada uno. El que gana se lo lleva todo.</small></>}</button>
      </div>
    </div>
  )
}

function Contestar({ A, d, r, onClose, onDone }) {
  const [move, setMove] = useState('')
  const [busy, setBusy] = useState(false)
  const g = juego(r.game), a = quien(d, r.a)
  async function go() { setBusy(true); try { onDone(await A.playReto(r.id, move)) } catch (e) { setBusy(false); notify(e.message) } }
  return (
    <div className="modal-bg" onClick={onClose}>
      <div className="modal center rt-modal cs-felt" onClick={(e) => e.stopPropagation()}>
        <Avatar name={a.name} emoji={a.emoji} size={72} mood="happy" />
        <h2>{g.icon} {g.name}</h2>
        <p>{corto(a.name)} se juega <b>{r.stake} piñitas</b>{r.lado ? <>. Va a <b>{LADO[r.lado]}</b>, así que tú vas a <b>{OTRO[r.lado]}</b></> : ''}.{r.game === 'ppt' ? ' Su jugada ya está puesta y tapada: elige tus tres manos.' : r.game === 'pares' ? ' ¿Cuántos dedos sacas?' : ''}</p>
        <Jugada game={r.game} value={move} onChange={setMove} />
        <div className="row center"><button className="btn" onClick={onClose}>Volver</button><button className="btn primary" disabled={busy || !lista(r.game, false, move)} onClick={go}>{r.game === 'dado' ? '🎲 Tirar' : r.game === 'moneda' ? '🪙 Lanzar' : '¡Ya!'}</button></div>
      </div>
    </div>
  )
}

// El duelo, contado paso a paso. step 0 = todo tapado
const PASOS = { dado: [1200, 1500, 900], ppt: [1200, 1100, 1100, 700], pares: [1500, 1100], moneda: [2300, 700] }
function Duelo({ d, me, r, onClose }) {
  const [step, setStep] = useState(0)
  const steps = PASOS[r.game], end = step >= steps.length, A = quien(d, r.a), B = quien(d, r.b)
  const done = useRef(false)
  useEffect(() => {
    if (end) return
    const t = setTimeout(() => { setStep(step + 1); step + 1 < steps.length ? sfx.boom() : null }, steps[step])
    if (r.game !== 'moneda') sfx.flip()
    return () => clearTimeout(t)
  }, [step])
  const yo = r.a === me.id || r.b === me.id, gano = r.winner === me.id
  useEffect(() => { if (!end || done.current) return; done.current = true; gano ? fanfarria.tachan(true) : yo && r.winner ? sfx.bad() : sfx.star() }, [end])
  const face = (p, side) => (
    <div className={`rt-face ${end && r.winner ? (r.winner === p.id ? 'win' : 'lose') : ''}`}>
      {faceSrc(p.name) ? <Muneco name={p.name} mood={end && r.winner && r.winner !== p.id ? 'idle' : 'happy'} /> : <span className="emoji-xl">{p.emoji}</span>}
      <b>{corto(p.name)}</b><small>{r.game === 'pares' ? (side ? OTRO : LADO)[r.ma[0]] : r.game === 'moneda' ? (side ? OTRO : LADO)[r.ma] : r.game === 'ppt' ? `${manos(r, side, step)}` : end ? `${sum(r.result[side ? 'b' : 'a'])}` : ' '}</small>
    </div>
  )
  return (
    <div className="modal-bg rt-duelo" onClick={() => end && onClose()}>
      <div className="modal center cs-felt" onClick={(e) => e.stopPropagation()}>
        <div className="rt-vs">{face(A, 0)}<div className="rt-pot"><Pin n={r.stake * 2} /><small>en juego</small></div>{face(B, 1)}</div>
        <div className="rt-table">
          {r.game === 'dado' && [r.result.a, r.result.b].map((x, i) => <div key={i} className={`rt-dice ${step > i ? 'on' : ''}`}>{x.map((n, j) => <img key={j} src={dadoSrc(step > i ? n : ((n + j + 2) % 6) + 1)} alt={step > i ? n : ''} />)}</div>)}
          {r.game === 'ppt' && (() => { const i = Math.min(step, 2), open = step > i || end; return [r.ma, r.mb].map((m, k) => <div key={`${k}${i}`} className={`rt-mano ${k ? 'der' : ''} ${open ? 'on' : ''}`}>{open || step > 2 ? MANO[m[i]][0] : '✊'}</div>) })()}
          {r.game === 'pares' && [+r.ma[1], +r.mb].map((n, k) => <div key={k} className="rt-lado"><div className={`rt-mano ${k ? 'der' : ''} ${step > 0 ? 'on' : ''}`}>{step > 0 ? DEDOS[n] : '✊'}</div>{step > 0 && <small>{n}</small>}</div>)}
          {r.game === 'moneda' && <div className={`rt-coin ${step > 0 ? 'on' : ''}`}><img src={step > 0 ? (r.result.sale === 'c' ? CARA : CRUZ) : CARA} alt="" /></div>}
        </div>
        <div className="rt-fin">
          {end ? <><Titulo text={!r.winner ? '¡Empate!' : gano ? '¡Ganas tú!' : `¡Gana ${corto(quien(d, r.winner).name)}!`} />
            <p>{r.game === 'pares' ? `${r.ma[1]} + ${r.mb} = ${r.result.suma}: ${r.result.suma % 2 ? 'nones' : 'pares'}. ` : r.game === 'moneda' ? `Ha salido ${LADO[r.result.sale]}. ` : ''}{!r.winner ? 'Cada uno recupera lo suyo.' : gano ? `Te llevas ${r.stake} piñitas.` : yo ? `Pierdes ${r.stake} piñitas.` : ''}</p>
            <button className="cs-go" onClick={onClose}>{gano ? 'A la saca' : 'Vale'}</button></> : <p className="rt-wait">{r.game === 'ppt' ? 'Piedra, papel… ¡tijera!' : r.game === 'pares' ? '¡A la una, a las dos…!' : r.game === 'dado' ? 'Ruedan los dados…' : 'Ahí va la piñita…'}</p>}
        </div>
      </div>
      {end && gano && <Confeti power={160} y={0.4} />}
    </div>
  )
}
const sum = (x) => x[0] + x[1]
const BATE = { p: 't', a: 'p', t: 'a' }
const manos = (r, side, step) => { const [x, y] = side ? [r.mb, r.ma] : [r.ma, r.mb]; const n = [0, 1, 2].filter((i) => i < step && BATE[x[i]] === y[i]).length; return n === 1 ? '1 mano' : `${n} manos` }
