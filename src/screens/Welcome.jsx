import { useState } from 'react'
import { InstallBanner } from '../install'
import { enablePush, isIOS, isStandalone, pushSupported } from '../push'
import { notify } from '../ui'

// Se enseña una sola vez, la primera vez que alguien entra: cómo va la liga + instalar y activar avisos
export default function Welcome({ A, me, onClose }) {
  const [pushOn, setPushOn] = useState(pushSupported() && Notification.permission === 'granted')
  const iosBrowser = isIOS() && !isStandalone() // en iPhone los avisos solo van con la app instalada
  async function push() {
    try { await enablePush(A); setPushOn(true) } catch (e) { notify(e.message) }
  }
  return (
    <div className="modal-bg welcome-bg">
      <div className="modal welcome">
        <div className="emoji-xl">🍍🎄</div>
        <h2>¡Hola, {me.name}!</h2>
        <p className="hint" style={{ marginTop: 0 }}>Así va la liga del Team Piñita:</p>
        <ol className="welcome-steps">
          <li><b>Cada noche a las 22:00</b> sale un juego dedicado a alguien del grupo, casi siempre otro extra y un trivial de 3 preguntas con reloj.</li>
          <li>En cada juego tienes <b>una partida de prueba</b> y <b>3 intentos que cuentan</b>. Vale el mejor.</li>
          <li>Se puede jugar <b>hasta las 21:00</b> del día siguiente. Si un día no juegas, 0 puntos.</li>
          <li>El ranking se actualiza a las <b>12:00, 16:00 y 18:00</b>, y el podio del día se destapa en la gala de <b>las 22:00</b>.</li>
          <li>El <b>6 de enero</b> acaba la liga y los <b>5 primeros</b> se llevan regalo. 🎁</li>
        </ol>
        {iosBrowser
          ? <><p className="welcome-sub">📲 Instálala para tener los avisos:</p><InstallBanner /></>
          : pushSupported() && (pushOn
            ? <p className="welcome-sub">✅ Avisos activados.</p>
            : <div className="welcome-push">
                <p className="welcome-sub">🔔 Activa los avisos y te diremos cuándo sale el juego y si se te olvida jugar.</p>
                <button className="btn primary big" onClick={push}>🔔 Activar avisos</button>
              </div>)}
        <button className={`btn big ${iosBrowser || pushOn || !pushSupported() ? 'primary' : ''}`} onClick={onClose}>¡Entendido, a jugar!</button>
      </div>
    </div>
  )
}
