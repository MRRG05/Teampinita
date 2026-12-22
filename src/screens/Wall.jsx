import { useEffect, useRef, useState } from 'react'
import { fmtMsgTime } from '../util'

const QUICK = ['🔥', '😂', '🤡', '👑', '🧑‍🍳', '🪨 carbón pa ti', 'GG', 'Mañana os reviento']
export default function Wall({ A }) {
  const [msgs, setMsgs] = useState([])
  const [text, setText] = useState('')
  const [err, setErr] = useState('')
  const end = useRef(null)
  const load = () => A.messages().then(m => { setMsgs(m); setErr(''); localStorage.setItem('tp_wall_seen', String(m.reduce((a, x) => Math.max(a, x.id), 0))) }).catch(e => setErr(e.message))
  useEffect(() => { load(); const i = setInterval(load, 8000); return () => clearInterval(i) }, [])
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth' }) }, [msgs.length])
  async function send(body) {
    const b = (body ?? text).trim(); if (!b) return
    try { await A.post(b); setText(''); load() } catch (e) { setErr(e.message) }
  }
  return (
    <div className="wall">
      <div className="panel msgs">
        <h3>💬 Muro de piques</h3>
        {msgs.length === 0 && <p className="hint">Nadie ha dicho nada todavía. Rompe el hielo… 🧊</p>}
        {msgs.map(m => (
          <div key={m.id} className={`msg ${m.mine ? 'mine' : ''}`}>
            {!m.mine && <div className="msg-who">{m.emoji} {m.name}</div>}
            <div className="msg-body">{m.body}</div>
            <div className="msg-time">{fmtMsgTime(m.created_at)}</div>
          </div>
        ))}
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
