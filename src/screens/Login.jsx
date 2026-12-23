import { useEffect, useState } from 'react'
import { api } from '../api'
import { InstallBanner } from '../install'
import { Avatar } from '../caras'

export default function Login({ onLogin }) {
  const [players, setPlayers] = useState([])
  const [name, setName] = useState('')
  const [pin, setPin] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [taps, setTaps] = useState(0)
  const [code, setCode] = useState('')
  useEffect(() => { api.listPlayers().then(setPlayers).catch(e => setErr(e.message)) }, [])

  async function submit(e) {
    e.preventDefault(); setErr(''); setBusy(true)
    try { const p = await api.login(name, pin); onLogin({ ...p, pin }) }
    catch (e) { setErr(e.message) } finally { setBusy(false) }
  }
  async function secret(e) {
    e.preventDefault(); setErr(''); setBusy(true)
    try { const p = await api.secretLogin(code); onLogin({ ...p, pin: code.trim() }) }
    catch (e) { setErr(e.message) } finally { setBusy(false) }
  }
  return (
    <div className="login">
      <img src="/logo.svg" className="logo-big" alt="" onClick={() => setTaps(t => t + 1)} />
      {taps >= 5 && (
        <form onSubmit={secret} className="panel">
          <label>🕵️ Código secreto</label>
          <input className="pin" autoFocus autoCapitalize="off" autoCorrect="off" value={code} onChange={e => setCode(e.target.value)} />
          {err && <div className="err">{err}</div>}
          <button className="btn primary big" disabled={!code || busy}>Entrar</button>
        </form>
      )}
      <h1>Team Piñita</h1>
      <p className="sub">Liga navideña · minijuegos cada día · podio el 2 de enero</p>
      <InstallBanner />
      <form onSubmit={submit} className="panel">
        <label>¿Quién eres?</label>
        {!players.length && !err && <p className="hint">Cargando jugadores…</p>}
        <div className="who-grid">
          {players.map(p => (
            <button type="button" key={p.id} className={`who ${name === p.name ? 'sel' : ''}`} onClick={() => setName(p.name)}>
              <Avatar name={p.name} emoji={p.emoji} size={36} mood={name === p.name ? 'happy' : 'idle'} />{p.name}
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
