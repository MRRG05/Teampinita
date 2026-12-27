import { useState } from 'react'
import { enablePush, isIOS, isStandalone, pushSupported } from '../push'
import { notify } from '../ui'
import { Muneco, faceSrc } from '../caras'
import Editor, { BotonEditor } from './Editor'
import { Vitrina } from './Trofeos'

const EMOJIS = ['🚒', '💊', '👶', '✈️', '📜', '🥐', '🪖', '🍎', '💉', '⚡', '🏖️', '📣', '🧠', '💻', '🎄', '🎅', '🤶', '⛄', '🦌', '🎁', '⭐', '🍪', '🧦', '🔔', '🐧', '🍷', '🥂', '🍫', '🧑‍🎄', '🌲', '❄️', '🍗', '🦃', '👑', '🤡', '😎', '🐻', '🦊']

export default function Me({ A, me, setMe, logout, trofeos, onWear, casino, loadCasino }) {
  const [editor, setEditor] = useState(false)
  const has = !!trofeos?.[me.name]
  const [view, setView] = useState('vitrina')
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
  const muneco = <><BotonEditor d={casino} me={me} onOpen={() => setEditor(true)} />{editor && casino && <Editor A={A} me={me} d={casino} reload={loadCasino} onClose={() => setEditor(false)} />}</>
  const sub = has && <div className="tr-tabs">{[['vitrina', '🏅 Mis trofeos'], ['ajustes', '⚙️ Ajustes']].map(([k, l]) => <button key={k} className={view === k ? 'on' : ''} aria-pressed={view === k} onClick={() => setView(k)}>{l}</button>)}</div>
  if (has && view === 'vitrina') return <div>{sub}{muneco}<Vitrina A={A} name={me.name} emoji={me.emoji} d={trofeos[me.name]} me onWear={onWear} /></div>
  return (
    <div>
      {sub}
      {muneco}
      <div className="panel center">
        {faceSrc(me.name) ? <Muneco premio className="me-face" name={me.name} /> : <div className="emoji-xl">{me.emoji}</div>}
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
