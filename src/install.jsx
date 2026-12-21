import { useEffect, useState } from 'react'
import { isIOS, isStandalone } from './push'

// Guardamos el aviso de instalación de Chrome/Android en cuanto llega
let deferred = null
const subs = new Set()
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; subs.forEach(f => f()) })
  window.addEventListener('appinstalled', () => { deferred = null; localStorage.setItem('tp_installed', '1'); subs.forEach(f => f()) })
}

const ua = () => navigator.userAgent
const isAndroid = () => /android/i.test(ua())
// Safari "de verdad" en iPhone (no Chrome, Firefox ni el navegador de dentro de WhatsApp/Instagram)
const isIOSSafari = () => isIOS() && /safari/i.test(ua()) && !/crios|fxios|edgios|instagram|fban|fbav|whatsapp/i.test(ua())

export function InstallBanner({ compact = false }) {
  const [, force] = useState(0)
  const [hidden, setHidden] = useState(() => compact && localStorage.getItem('tp_install_later') === new Date().toDateString())
  const [steps, setSteps] = useState(!compact)
  useEffect(() => { const f = () => force(x => x + 1); subs.add(f); return () => subs.delete(f) }, [])
  if (isStandalone() || hidden || localStorage.getItem('tp_installed')) return null
  if (!isIOS() && !isAndroid() && !deferred) return null // ordenador

  const later = () => { localStorage.setItem('tp_install_later', new Date().toDateString()); setHidden(true) }
  async function install() {
    if (!deferred) return setSteps(true)
    deferred.prompt()
    const r = await deferred.userChoice.catch(() => null)
    if (r?.outcome === 'accepted') localStorage.setItem('tp_installed', '1')
    deferred = null; force(x => x + 1)
  }

  return (
    <div className="panel install">
      <div className="install-head">
        <img src="/icon2-192.png" alt="" />
        <div><b>Instala Team Piñita</b><small>Tendrás el icono en tu pantalla de inicio, como una app.</small></div>
      </div>
      {deferred && !isIOS()
        ? <button className="btn primary big" onClick={install}>📲 Instalar app</button>
        : !steps
          ? <button className="btn primary" onClick={() => setSteps(true)}>📲 ¿Cómo la instalo?</button>
          : isIOS()
            ? (isIOSSafari()
              ? <ol className="install-steps">
                  <li>Toca el botón <b>Compartir</b> <span className="ios-share">⬆</span> (abajo en el centro, o arriba a la derecha en iPad).</li>
                  <li>Baja y toca <b>«Añadir a pantalla de inicio»</b> ➕</li>
                  <li>Toca <b>«Añadir»</b>. Abre Team Piñita desde el icono nuevo y entra con tu PIN.</li>
                </ol>
              : <ol className="install-steps">
                  <li>Para instalarla hay que abrir este enlace en <b>Safari</b>.</li>
                  <li>Toca <b>⋯</b> o el icono de la brújula 🧭 y elige <b>«Abrir en Safari»</b> (o copia el enlace y pégalo en Safari).</li>
                  <li>Allí, <b>Compartir ⬆ → «Añadir a pantalla de inicio»</b>.</li>
                </ol>)
            : <ol className="install-steps">
                <li>Toca el menú <b>⋮</b> arriba a la derecha.</li>
                <li>Elige <b>«Instalar aplicación»</b> o <b>«Añadir a pantalla de inicio»</b>.</li>
                <li>Si lo has abierto desde WhatsApp, antes toca <b>⋮ → «Abrir en Chrome»</b>.</li>
              </ol>}
      {compact && <button className="link-btn" onClick={later}>Ahora no</button>}
    </div>
  )
}
