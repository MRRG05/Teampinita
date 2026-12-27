import { useEffect, useRef, useState } from 'react'
import { fmtMsgTime } from '../util'
import { Avatar, Mote } from '../caras'
import { useLooks } from '../looks'
import { listNames } from '../liga'
import { Trofeo } from './Trofeos'
import { MisionCard, useMision } from './Mision'

const QUICK = ['🔥', '😂', '🤡', '👑', '🧑‍🍳', '🪨 carbón pa ti', 'GG', 'Mañana os reviento']
const REACTS = ['❤️', '😂', '🔥', '👏', '😱', '🤡']
export default function Wall({ A, me, trofeos }) {
  const [mision, loadMision] = useMision(A, 30000)
  const [msgs, setMsgs] = useState(() => A.visto('get_messages') || [])
  const [text, setText] = useState('')
  const [err, setErr] = useState('')
  const [reacts, setReacts] = useState(() => A.visto('get_reactions') || []) // { m: mensaje, e: emoji, name, mine }
  const [open, setOpen] = useState(null) // mensaje con el selector abierto
  const looks = useLooks() // colores de mensaje de la tienda
  const end = useRef(null)
  const loadReacts = () => A.reactions().then((r) => setReacts(Array.isArray(r) ? r : [])).catch(() => {})
  const load = () => A.messages().then(m => { setMsgs(m); setErr(''); localStorage.setItem('tp_wall_seen', String(m.reduce((a, x) => Math.max(a, x.id), 0))) }).catch(e => setErr(e.message))
  useEffect(() => { const all = () => { load(); loadReacts() }; all(); const i = setInterval(() => document.visibilityState === 'visible' && all(), 8000); return () => clearInterval(i) }, [])
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth' }) }, [msgs.length])
  async function send(body) {
    const b = (body ?? text).trim(); if (!b) return
    try { await A.post(b); setText(''); load() } catch (e) { setErr(e.message) }
  }
  async function react(m, e) {
    const had = reacts.find((r) => r.m === m && r.mine)?.e === e
    setOpen(null)
    setReacts((x) => [...x.filter((r) => !(r.m === m && r.mine)), ...(had ? [] : [{ m, e, name: 'Tú', mine: true }])])
    try { await A.react(m, had ? null : e) } catch (x) { setErr(x.message) }
    loadReacts()
  }
  return (
    <div className="wall">
      <MisionCard bar A={A} me={me} data={mision} reload={loadMision} />
      <div className="panel msgs">
        <h3>💬 Muro de piques</h3>
        {msgs.length === 0 && <p className="hint">Nadie ha dicho nada todavía. Rompe el hielo… 🧊</p>}
        {msgs.length > 0 && reacts.length === 0 && <p className="hint" style={{ marginTop: 0 }}>Toca un mensaje para reaccionar.</p>}
        {msgs.map((m, i) => {
          const same = i + 1 < msgs.length && msgs[i + 1].name === m.name // la cara, solo en el último de una tanda
          const rs = reacts.filter((r) => r.m === m.id), mineR = rs.find((r) => r.mine)?.e, kinds = [...new Set(rs.map((r) => r.e))]
          return (
            <div key={m.id} className={`msg-row ${same ? 'same' : ''} ${m.mine ? 'mine' : ''}`}>
              {!m.mine && <Avatar name={m.name} emoji={m.emoji} size={36} badge />}
              <div className="msg-col">
              {open === m.id && <div className="rx-pick">{REACTS.map((e) => <button key={e} className={mineR === e ? 'on' : ''} aria-label={`Reaccionar con ${e}`} onClick={() => react(m.id, e)}>{e}</button>)}</div>}
              <div className={`msg ${m.mine ? 'mine' : ''} ${rs.length ? 'has' : ''} mb-${looks[m.name]?.muro || 'no'}`} role="button" tabIndex={0} aria-label="Reaccionar" onClick={() => setOpen(open === m.id ? null : m.id)}>
                {!m.mine && msgs[i - 1]?.name !== m.name && <div className="msg-who">{m.name}{trofeos?.[m.name]?.wear && <Trofeo t={trofeos[m.name].wear} size={19} label />}<Mote name={m.name} /></div>}
                <div className="msg-body">{m.body}</div>
                <div className="msg-time">{fmtMsgTime(m.created_at)}</div>
              </div>
              {rs.length > 0 && <div className="rx-chips">{kinds.map((e) => <button key={e} className={`rx-chip ${mineR === e ? 'on' : ''}`} onClick={() => react(m.id, e)}>{e} {rs.filter((r) => r.e === e).length}</button>)}</div>}
              {open === m.id && rs.length > 0 && <div className="rx-who">{kinds.map((e) => `${e} ${listNames(rs.filter((r) => r.e === e).map((r) => (r.mine ? 'Tú' : r.name.split(' ')[0])))}`).join(' · ')}</div>}
              </div>
            </div>
          )
        })}
        <div ref={end} />
      </div>
      {err && <div className="err">{err}</div>}
      <div className="quick">{QUICK.map(q => <button key={q} className="chip" onClick={() => send(q)}>{q}</button>)}</div>
      <form className="composer" onSubmit={e => { e.preventDefault(); send() }}>
        <input value={text} maxLength={500} onChange={e => setText(e.target.value)} placeholder="Escribe algo…" />
        <button className="btn primary">Enviar</button>
      </form>
    </div>
  )
}
