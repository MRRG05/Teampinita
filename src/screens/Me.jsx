import { useState } from 'react'
import { enablePush, isIOS, isStandalone, pushSupported } from '../push'
import { notify } from '../ui'
import { faceSrc } from '../caras'

const EMOJIS = ['🚒', '💊', '👶', '✈️', '📜', '🥐', '🪖', '🍎', '💉', '⚡', '🏖️', '📣', '🧠', '💻', '🎄', '🎅', '🤶', '⛄', '🦌', '🎁', '⭐', '🍪', '🧦', '🔔', '🐧', '🍷', '🥂', '🍫', '🧑‍🎄', '🌲', '❄️', '🍗', '🦃', '👑', '🤡', '😎', '🐻', '🦊']

export default function Me({ A, me, setMe, logout }) {
  const [pin, setPin] = useState('')
  const [pushOn, setPushOn] = useState(pushSupported() && Notification.permission === 'granted')
  async function pick(e) {
    try { await A.setProfile(e); setMe({ ...me, emoji: e }) } catch (x) { notify(x.message) }
  }
  async function changePin() {
    try { await A.setProfile('', pin); setMe({ ...me, pin }); setPin(''); notify('PIN cambiado ✅') } catch (x) { notify(x.message) }
  }
  async function push() {
    try { await enablePush(A); setPushOn(true); notify('¡Avisos activados! 🔔') } catch (x) { notify(x.message) }
  }
  return (
    <div>
      <div className="panel center">
        {faceSrc(me.name) ? <img className="me-face" src={faceSrc(me.name, 'happy')} alt="" /> : <div className="emoji-xl">{me.emoji}</div>}
        <h2>{me.name} {faceSrc(me.name) && me.emoji}</h2>
        {me.is_admin && <p className="hint">👑 Admin de la liga</p>}
      </div>
      <div className="panel">
        <h3>Tu icono</h3>
        <p className="hint" style={{ marginTop: 0 }}>Sale junto a tu cara en el ranking y el muro.</p>
        <div className="emoji-grid">{EMOJIS.map(e => <button key={e} className={`chip ${me.emoji === e ? 'sel' : ''}`} onClick={() => pick(e)}>{e}</button>)}</div>
      </div>
      <div className="panel">
        <h3>🔔 Avisos</h3>
        <p className="hint">Te avisamos cuando sale el juego del día, cuando se revelan los resultados y si se te olvida jugar.</p>
        {pushOn ? <p>✅ Activados en este móvil.</p> : <button className="btn primary" onClick={push}>Activar avisos</button>}
      </div>
      {!isStandalone() && (
        <div className="panel">
          <h3>📲 Instalar la app</h3>
          {isIOS()
            ? <p>En Safari, toca <b>Compartir</b> (el cuadrado con la flecha) y luego <b>Añadir a pantalla de inicio</b>.</p>
            : <p>En Chrome, toca los <b>⋮</b> de arriba y luego <b>Instalar aplicación</b> o <b>Añadir a pantalla de inicio</b>.</p>}
        </div>
      )}
      <div className="panel">
        <h3>Cambiar PIN</h3>
        <div className="row">
          <input className="pin" inputMode="numeric" maxLength={4} value={pin} onChange={e => setPin(e.target.value.replace(/\D/g, ''))} placeholder="nuevo" />
          <button className="btn" disabled={pin.length !== 4} onClick={changePin}>Guardar</button>
        </div>
      </div>
      <button className="btn big danger" onClick={logout}>Cerrar sesión</button>
    </div>
  )
}
