import { useEffect, useState } from 'react'
import { api } from '../api'

export default function Login({ onLogin }) {
  const [players, setPlayers] = useState([])
  const [name, setName] = useState('')
  const [pin, setPin] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => { api.listPlayers().then(setPlayers).catch(e => setErr(e.message)) }, [])

  async function submit(e) {
    e.preventDefault(); setErr(''); setBusy(true)
    try { const p = await api.login(name, pin); onLogin({ ...p, pin }) }
    catch (e) { setErr(e.message) } finally { setBusy(false) }
  }
  return (
    <div className="login">
      <img src="/logo.svg" className="logo-big" alt="" />
      <h1>Team Piñita</h1>
      <p className="sub">Liga navideña · un minijuego al día · podio el 26</p>
      <form onSubmit={submit} className="panel">
        <label>¿Quién eres?</label>
        <div className="who-grid">
          {players.map(p => (
            <button type="button" key={p.id} className={`who ${name === p.name ? 'sel' : ''}`} onClick={() => setName(p.name)}>
              <span>{p.emoji}</span>{p.name}
            </button>
          ))}
        </div>
        <label>Tu PIN (4 cifras)</label>
        <input className="pin" inputMode="numeric" maxLength={4} value={pin} onChange={e => setPin(e.target.value.replace(/\D/g, ''))} placeholder="••••" />
        {err && <div className="err">{err}</div>}
        <button className="btn primary big" disabled={!name || pin.length !== 4 || busy}>{busy ? 'Entrando…' : 'Entrar 🎄'}</button>
        <p className="hint">El PIN te lo pasa Miguel por privado.</p>
      </form>
    </div>
  )
}
