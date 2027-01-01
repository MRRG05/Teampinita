import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { fmtDay, fmtTime } from '../util'
import { Avatar, Mote } from '../caras'
import { useLooks } from '../looks'
import { listNames } from '../liga'
import { ESTRENO, chismes, corto, cortes, ganaDia, hilo, leeCita, leeEncuesta, leePegatina, noticias, pique as frasePique, ponCita, resumen } from '../cambios'
import { Trofeo } from './Trofeos'
import { Bandeja, Chisme, Encuesta, PEGATINAS, Pegatina } from './MuroExtra'
import './movida.css'

const QUICK = ['🔥', '😂', '🤡', '👑', '🧑‍🍳', '🪨 carbón pa ti', 'GG', 'Mañana os reviento']
const REACTS = ['❤️', '😂', '🔥', '👏', '😱', '🤡']
const madrid = (at) => new Date(at).toLocaleDateString('sv-SE', { timeZone: 'Europe/Madrid' })
const rotulo = (d) => (d === madrid(Date.now()) ? 'Hoy' : d === madrid(Date.now() - 86400000) ? 'Ayer' : fmtDay(d))

// pique: mensaje empezado desde el ranking; se deja escrito para acabarlo aquí
export default function Wall({ A, me, casino, trofeos, pique, onPique, goRanking }) {
  const abierto = () => !!A.ensayo || Date.now() >= ESTRENO, extra = abierto() // pegatinas, encuestas y cotilleos. Se mira cada vez: el muro puede estar abierto cuando llega la hora
  const [msgs, setMsgs] = useState(() => A.visto?.('get_messages') || null)
  const [text, setText] = useState(pique || '')
  const [err, setErr] = useState('')
  const [reacts, setReacts] = useState(() => A.visto?.('get_reactions') || []) // { m: mensaje, e: emoji, name, mine }
  const [open, setOpen] = useState(null) // mensaje con el selector abierto
  const [cita, setCita] = useState(null) // mensaje al que se contesta
  const [liga, setLiga] = useState(null) // { cs: actualizaciones del ranking, era: de quién ha sido cada día }
  const [visto] = useState(() => A.ensayo?.visto ?? (+localStorage.getItem('tp_wall_seen') || 0)) // hasta dónde había leído al entrar
  const [votos, setVotos] = useState(null) // votos de las encuestas: { m: mensaje, o: respuesta, name, mine }. null: el servidor aún no las conoce y no se ofrecen
  const [frase, setFrase] = useState(null)
  const [mas, setMas] = useState(false) // bandeja de pegatinas y encuestas
  const looks = useLooks() // colores de mensaje de la tienda
  const caja = useRef(null), campo = useRef(null), abajo = useRef(true), nPique = useRef(0)
  const loadReacts = () => A.reactions().then((r) => setReacts(Array.isArray(r) ? r : [])).catch(() => {})
  const loadVotos = () => A.pollVotes().then((v) => setVotos(Array.isArray(v) ? v : [])).catch(() => {})
  const load = () => A.messages().then(m => { setMsgs(m); if (abierto() && m.some((x) => leeEncuesta(x.body))) loadVotos(); setErr(''); if (!A.ensayo) localStorage.setItem('tp_wall_seen', String(m.reduce((a, x) => Math.max(a, x.id), 0))) }).catch(e => setErr(e.message))
  // Las noticias salen del ranking. Si no llega, el muro funciona igual, sin ellas
  const loadLiga = () => Promise.resolve().then(() => Promise.all([A.board(60000), A.live().catch(() => null), A.today(60000).catch(() => null)])).then(([b, live, t]) => {
    const era = Object.fromEntries(b.days.map((d) => [d.day, d.honoree]))
    if (t?.today) era[t.today.day] = t.today.honoree
    const gala = A.ensayo ? 'final' : localStorage.getItem('tp_gala_seen') || '' // quien no ha visto la última gala no se entera aquí de quién ha ganado
    setLiga({ gente: b.ranking.map((p) => p.name), hasta: b.days.find((d) => gala >= d.day)?.day || '', cs: cortes(b, live).filter((c) => c.day !== b.days[0] || !c.day || gala >= c.day.day), era })
  }).catch(() => {})
  useEffect(() => { const all = () => { load(); loadReacts() }; all(); const i = setInterval(() => document.visibilityState === 'visible' && all(), 8000); return () => clearInterval(i) }, [])
  useEffect(() => { loadLiga(); const i = setInterval(() => document.visibilityState === 'visible' && loadLiga(), 300000); return () => clearInterval(i) }, [])
  useEffect(() => { if (extra) loadVotos() }, [extra])
  useEffect(() => { if (extra) A.frase().then(setFrase).catch(() => {}) }, [extra])
  useEffect(() => { if (pique) { onPique?.(); campo.current?.focus() } }, [])

  const items = useMemo(() => hilo(msgs || [], liga?.cs || [], liga?.era || {}, extra && liga ? chismes(casino, frase, liga.hasta) : []), [msgs, liga, casino, frase, extra])
  const nuevo = visto ? items.find((x) => x.tipo === 'msg' && x.m.id > visto && !x.m.mine)?.k : null // el primero sin leer
  const ultima = items.findLast?.((x) => x.tipo === 'noticia')?.k
  // Baja solo si ya se estaba abajo: quien sube a leer lo de antes no pierde el sitio
  const baja = () => { const c = caja.current; if (c) c.scrollTop = c.scrollHeight }
  useLayoutEffect(() => { if (abajo.current) baja() }, [items, reacts, votos, cita, open, mas])

  async function send(body) {
    const b = (body ?? text).trim(); if (!b) return
    try { await A.post(body == null && cita ? ponCita(cita, b).slice(0, 500) : b); if (body == null) { setText(''); setCita(null) } abajo.current = true; load() } catch (e) { setErr(e.message) }
  }
  async function react(m, e) {
    const had = reacts.find((r) => r.m === m && r.mine)?.e === e
    setOpen(null)
    setReacts((x) => [...x.filter((r) => !(r.m === m && r.mine)), ...(had ? [] : [{ m, e, name: 'Tú', mine: true }])])
    try { await A.react(m, had ? null : e) } catch (x) { setErr(x.message) }
    loadReacts()
  }
  async function vota(m, o) {
    setVotos((x) => [...(x || []).filter((v) => !(v.m === m && v.mine)), ...(o == null ? [] : [{ m, o, name: me?.name, mine: true }])])
    try { await A.votePoll(m, o) } catch (x) { setErr(x.message) }
    loadVotos()
  }
  const contesta = (m) => { setCita(m); setOpen(null); campo.current?.focus() }
  const picar = (c) => { setText(frasePique(c, me, nPique.current++)); setCita(null); campo.current?.focus() }

  const pinta = (x, i) => {
    if (x.tipo === 'apuestas') return <Apuestas key={x.k} x={x} />
    if (x.tipo === 'noticia') return <Noticia key={x.k} c={x.c} onPicar={x.k === ultima && me ? () => picar(x.c) : null} goRanking={x.k === ultima ? goRanking : null} />
    if (x.tipo === 'chisme') return <Chisme key={x.k} x={x} />
    const m = x.m, sig = items[i + 1], ant = items[i - 1]
    const same = sig?.tipo === 'msg' && sig.m.name === m.name && madrid(sig.at) === madrid(x.at) // la cara, solo en el último de una tanda
    const primero = !(ant?.tipo === 'msg' && ant.m.name === m.name)
    const rs = reacts.filter((r) => r.m === m.id), mineR = rs.find((r) => r.mine)?.e, kinds = [...new Set(rs.map((r) => r.e))], q = leeCita(m.body), pg = extra && leePegatina(q.body), en = extra && votos && leeEncuesta(q.body)
    return (
      <div key={m.id} className={`msg-row ${same ? 'same' : ''} ${m.mine ? 'mine' : ''}`}>
        {!m.mine && <Avatar name={m.name} emoji={m.emoji} size={36} badge />}
        <div className="msg-col">
          {open === m.id && <div className="rx-pick">{REACTS.map((e) => <button key={e} className={mineR === e ? 'on' : ''} aria-label={`Reaccionar con ${e}`} onClick={() => react(m.id, e)}>{e}</button>)}<button className="rx-cita" onClick={() => contesta(m)}>Contestar</button></div>}
          <div className="msg-fila">
            <div className={`msg ${m.mine ? 'mine' : ''} ${rs.length ? 'has' : ''} mb-${looks[m.name]?.muro || 'no'} ${pg ? 'pega' : en ? 'encu' : ''}`} role="button" tabIndex={0} aria-label="Reaccionar o contestar" onClick={() => setOpen(open === m.id ? null : m.id)}>
              {!m.mine && primero && <div className="msg-who">{m.name}{trofeos?.[m.name]?.wear && <Trofeo t={trofeos[m.name].wear} size={19} label />}<Mote name={m.name} /></div>}
              {q.a && <div className="msg-cita"><b>{q.a}</b> {q.cita}</div>}
              {pg && PEGATINAS[pg.k] ? <Pegatina k={pg.k} name={pg.name} /> : en ? <div onClick={(e) => e.stopPropagation()}><Encuesta e={en} votos={votos.filter((v) => v.m === m.id)} onVoto={(o) => vota(m.id, o)} /></div> : <div className="msg-body">{q.body}</div>}
              <div className="msg-time">{fmtTime(m.created_at)}</div>
            </div>
            {!m.mine && <button className="rx-mas" aria-label={`Reaccionar al mensaje de ${m.name}`} onClick={() => setOpen(open === m.id ? null : m.id)}><Carita /></button>}
          </div>
          {rs.length > 0 && <div className="rx-chips">{kinds.map((e) => <button key={e} className={`rx-chip ${mineR === e ? 'on' : ''}`} onClick={() => react(m.id, e)}>{e} {rs.filter((r) => r.e === e).length}</button>)}</div>}
          {open === m.id && rs.length > 0 && <div className="rx-who">{kinds.map((e) => `${e} ${listNames(rs.filter((r) => r.e === e).map((r) => (r.mine ? 'Tú' : corto(r.name))))}`).join(' · ')}</div>}
        </div>
      </div>
    )
  }
  let dia = null
  return (
    <div className="wall mu">
      <div className="panel mu-panel">
        <h3>💬 Muro de piques</h3>
        <div className="mu-caja" ref={caja} onScroll={(e) => { const c = e.currentTarget; abajo.current = c.scrollHeight - c.scrollTop - c.clientHeight < 60 }}>
          {msgs && items.length === 0 && <p className="hint">Nadie ha dicho nada todavía. Rompe el hielo… 🧊</p>}
          {items.map((x, i) => {
            const d = madrid(x.at), otro = d !== dia; dia = d
            return [otro && <div key={`d${d}`} className="mu-dia"><span>{rotulo(d)}</span></div>, x.k === nuevo && <div key="nuevo" className="mu-dia nuevo"><span>Nuevo desde tu última visita</span></div>, pinta(x, i)]
          })}
        </div>
      </div>
      {err && <div className="err">{err}</div>}
      {mas && <Bandeja me={me} gente={[me.name, ...(liga?.gente || []).filter((n) => n !== me.name)]} encuestas={!!votos} onSend={(b) => { setMas(false); send(b) }} onClose={() => setMas(false)} />}
      {mas ? null : cita ? <div className="mu-cita"><span>Contestas a <b>{corto(cita.name)}</b>: {resumen(cita.body)}</span><button aria-label="No contestar" onClick={() => setCita(null)}>✕</button></div>
        : <div className="quick">{QUICK.map(q => <button key={q} className="chip" onClick={() => send(q)}>{q}</button>)}</div>}
      {!mas && <form className="composer" onSubmit={e => { e.preventDefault(); send() }}>
        {extra && me && <button type="button" className="mu-mas" aria-label={votos ? 'Pegatinas y encuestas' : 'Pegatinas'} onClick={() => { setMas(true); setCita(null) }}>+</button>}
        <input ref={campo} value={text} maxLength={cita ? 400 : 500} onChange={e => setText(e.target.value)} placeholder={cita ? `Contesta a ${corto(cita.name)}…` : 'Escribe algo…'} />
        <button className="btn primary">Enviar</button>
      </form>}
    </div>
  )
}

const Carita = () => <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M20.4 10.5A8.6 8.6 0 1 1 13 3.5" /><path d="M8 14.2c1.8 2.3 5.6 2.3 7.4 0" /><path d="M8.8 9.6v.1M14.6 9.6v.1" strokeWidth="2.8" /><path d="M19.2 2v5.6M16.4 4.8H22" /></svg>

// Todas las apuestas de un día en una tarjeta
function Apuestas({ x }) {
  const bien = x.por.filter((p) => p.ok).flatMap((p) => p.gente)
  return (
    <div className="mu-card ap">
      <b>🔮 {x.era ? `Era el día de ${x.era}` : '¿De quién es el próximo día?'}</b>
      <div className="ap-lista">
        {x.por.map((p) => <div key={p.name} className={p.ok ? 'ok' : ''}>
          <Avatar name={p.name} emoji="🎄" size={34} mood={p.ok ? 'happy' : 'idle'} /><span>{corto(p.name)}</span>
          <i>{p.gente.map((g) => <Avatar key={g.name} name={g.name} emoji={g.emoji} size={24} />)}</i><b>{p.gente.length}</b>
        </div>)}
      </div>
      <small>{x.era ? (bien.length ? `${bien.length === 1 ? 'Acierta' : 'Aciertan'} ${listNames(bien.map((g) => (g.mine ? 'tú' : corto(g.name))))}` : 'No acierta nadie') : `${x.n} ${x.n === 1 ? 'apuesta' : 'apuestas'}. Se sabrá cuando se abra el día.`}</small>
    </div>
  )
}

// Lo que ha pasado en la liga: la gala de cada noche y la última actualización del ranking
function Noticia({ c, onPicar, goRanking }) {
  const g = c.day && ganaDia(c.day), ns = noticias(c, g ? 2 : 3)
  return (
    <div className="mu-card no">
      <small>{c.vivo ? `Ranking de las ${fmtTime(c.at)}` : `La gala del ${fmtDay(c.day.day).split(' de ')[0].replace(',', '').toLowerCase()}`}</small>
      {g && <p><Avatar name={g[0].name} emoji={g[0].emoji} size={34} mood="happy" /><span>🏆 {listNames(g.map((p) => corto(p.name)))} {g.length > 1 ? 'ganan' : 'gana'} la jornada con {g[0].total} puntos</span></p>}
      {ns.map((n) => <p key={n.icon}><Avatar name={n.who} emoji="🎄" size={34} mood={n.icon === '🪂' ? 'idle' : 'happy'} /><span>{n.icon} {n.t}</span></p>)}
      {(onPicar || goRanking) && <div className="mu-btns">{onPicar && <button className="btn small primary" onClick={onPicar}>Picar</button>}{goRanking && <button className="btn small" onClick={goRanking}>Ver el ranking</button>}</div>}
    </div>
  )
}
