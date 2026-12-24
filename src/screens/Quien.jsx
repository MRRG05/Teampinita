import { useEffect, useState } from 'react'
import { Avatar, Muneco } from '../caras'
import Confeti from '../confeti'
import { fanfarria } from '../fanfarria'
import { sfx } from '../games/sfx'
import { corto, marcar, quien } from '../casino'
import { notify, useOcupado } from '../ui'
import { fmtLeft, fmtTime } from '../util'
import { Caras, Fichas } from './Casino'
import { Pin, quienNuevo } from './CasinoHoy'

const lista = (a) => (a.length < 2 ? a[0] : `${a.slice(0, -1).join(', ')} y ${a[a.length - 1]}`)

// «¿Quién es más probable que…?»: se vota con un toque y, si apetece, se apuesta a quién saldrá. Se destapa al cerrarse los juegos.
export default function Quien({ A, me, d, reload }) {
  const { hoy, res } = d.quien
  const [verRes, setVerRes] = useState(() => quienNuevo(d, me)) // recién destapado: a lo grande
  useEffect(() => { if (quienNuevo(d, me)) setVerRes(true) }, [res?.day])
  return (
    <>
      {res?.top.length > 0 && (verRes || !hoy
        ? <Resultado key={res.day} d={d} me={me} r={res} />
        : <button className="cs-line qn-ayer" onClick={() => setVerRes(true)}><i>🥁</i><span><b>La anterior: {lista(res.top.filter((t) => t.pos === 1).map((t) => corto(quien(d, t.id).name)))}</b><em>¿Quién es más probable que {res.q}?</em></span></button>)}
      {hoy && <Votar key={hoy.day} A={A} d={d} h={hoy} reload={reload} />}
    </>
  )
}

function Votar({ A, d, h, reload }) {
  const [elige, setElige] = useState(null) // 'voto' o 'apuesta': qué se está cambiando
  const [bet, setBet] = useState(null) // a quién apuesto; de entrada, a quien he votado
  const [stake, setStake] = useState(10)
  const [busy, setBusy] = useState(false)
  const [now, setNow] = useState(Date.now() + d.offset)
  useEffect(() => { const i = setInterval(() => setNow(Date.now() + d.offset), 1000); return () => clearInterval(i) }, [d.offset])
  const left = new Date(h.closes_at) - now
  useEffect(() => { if (left <= 0) { const t = setTimeout(reload, 1500); return () => clearTimeout(t) } }, [left <= 0])
  useOcupado(busy || !!elige)
  const yo = h.yo, a = quien(d, bet ?? yo?.vote), pongo = Math.min(stake, d.yo.saldo)

  async function guardar(vote, target, n) {
    setBusy(true)
    try { await A.playQuien(h.day, vote, n ? target : null, n); sfx.star(); setElige(null) } catch (e) { notify(e.message) }
    await reload(); setBusy(false)
  }
  if (left <= 0) return <div className="cs-felt qn center"><p className="cs-ask">Contando los votos…</p></div>
  return (
    <div className="cs-felt qn">
      <div className="cs-close"><b>¿Quién es más probable que…</b><span>{fmtLeft(left)}</span></div>
      <p className="qn-q">{h.q}?</p>
      {!yo || elige === 'voto' ? (
        <>
          <p className="cs-ask">Toca a quien votas{yo ? '' : ' y te llevas 5 piñitas'}. No lo sabrá nadie.</p>
          <Caras d={d} off={busy ? d.gente.map((p) => p.id) : []} sel={yo ? [yo.vote] : []} onPick={(id) => guardar(id, yo?.bet, yo?.stake || 0)} />
        </>
      ) : (
        <>
          <Fila p={quien(d, yo.vote)} t="Tu voto secreto" b="Cambiar" onClick={() => setElige('voto')} />
          {yo.stake > 0 ? <Fila p={quien(d, yo.bet)} t={`Apuestas ${yo.stake} a que sale. Cobrarías ${yo.stake * 3}`} b="Quitar" off={busy} onClick={() => guardar(yo.vote, null, 0)} />
            : elige === 'apuesta' ? (
              <><p className="cs-ask">¿Quién crees que va a salir?</p><Caras d={d} sel={[a.id]} onPick={(id) => { setBet(id); setElige(null) }} /></>
            ) : (
              <div className="cs-bet">
                <p>¿Te juegas algo a que sale <b>{corto(a.name)}</b>?</p>
                <Fichas value={pongo} onChange={setStake} max={Math.min(50, d.yo.saldo)} opts={[5, 10, 25, 50]} todo={false} />
                <button className="cs-go" disabled={busy || pongo < 5} onClick={() => guardar(yo.vote, a.id, pongo)}>{pongo < 5 ? 'No te llegan las piñitas' : <>Apostar {pongo}<small>Si sale {corto(a.name)}, cobras {pongo * 3}</small></>}</button>
                <button className="rl-otra" onClick={() => setElige('apuesta')}>Creo que saldrá otra persona</button>
              </div>
            )}
        </>
      )}
      <p className="qn-pie">{h.votos === 0 ? 'Aún no ha votado nadie' : h.votos === 1 ? 'Ha votado 1 persona' : `Han votado ${h.votos} de ${d.gente.length}`}. Se destapa a las {fmtTime(h.closes_at)}.</p>
    </div>
  )
}

const Fila = ({ p, t, b, off, onClick }) => (
  <div className="cs-line qn-fila"><Avatar name={p.name} emoji={p.emoji} size={38} /><span><b>{corto(p.name)}</b><small>{t}</small></span><button className="btn small" disabled={off} onClick={onClick}>{b}</button></div>
)

function Resultado({ d, me, r }) {
  const [nuevo] = useState(() => quienNuevo(d, me))
  useEffect(() => { marcar(me.id, 'quien', r.day); if (nuevo) fanfarria.tachan(true) }, [])
  const top = r.top.filter((t) => t.pos === 1), otros = r.top.filter((t) => t.pos > 1), yo = r.yo, votos = (n) => `${n} ${n === 1 ? 'voto' : 'votos'}`
  return (
    <div className="cs-felt qn qn-res">
      <p className="qn-antes">¿Quién es más probable que {r.q}?</p>
      <div className="qn-gana">{top.slice(0, 3).map((t) => { const p = quien(d, t.id); return <div key={t.id}><Muneco name={p.name} /><b>{corto(p.name)}</b></div> })}</div>
      <p className="qn-n">{votos(top[0].n)} de {r.total}{top.length > 1 && ' cada uno: ¡empate!'}</p>
      {otros.length > 0 && <div className="qn-otros">{otros.map((t) => { const p = quien(d, t.id); return <span key={t.id}><Avatar name={p.name} emoji={p.emoji} size={30} /><b>{corto(p.name)}</b>{t.n}</span> })}</div>}
      {yo?.stake > 0 && <p className="qn-yo">{yo.neto > 0 ? <>¡Has acertado! <Pin n={yo.neto} sign /></> : yo.neto < 0 ? <>Apostaste a {corto(quien(d, yo.bet).name)} <Pin n={yo.neto} /></> : 'Hubo menos de 3 votos: recuperas lo apostado.'}</p>}
      <p className="qn-pie">{r.aciertan.length ? `${r.aciertan.length === 1 ? 'Acertó' : 'Acertaron'} la apuesta: ${lista(r.aciertan.map((id) => (id === me.id ? 'tú' : corto(quien(d, id).name))))}.` : 'Nadie acertó la apuesta.'}</p>
      {nuevo && <Confeti power={130} y={0.35} />}
    </div>
  )
}
