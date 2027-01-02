import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { isIOS } from './push'

let push = null
export function ask(text, { ok = 'Sí', cancel = 'Cancelar' } = {}) {
  return new Promise(res => push ? push({ text, ok, cancel, res }) : res(window.confirm(text)))
}
export function notify(text) { return new Promise(res => push ? push({ text, ok: 'Vale', res }) : (alert(text), res(true))) }

export function DialogHost() {
  const [d, setD] = useState(null)
  useEffect(() => { push = setD; return () => { push = null } }, [])
  useOcupado(!!d)
  if (!d) return null
  const close = (v) => { setD(null); d.res(v) }
  return (
    <div className="modal-bg">
      <div className="modal">
        <p>{d.text}</p>
        <div className="row center">
          {d.cancel && <button className="btn" onClick={() => close(false)}>{d.cancel}</button>}
          <button className="btn primary" onClick={() => close(true)}>{d.ok}</button>
        </div>
      </div>
    </div>
  )
}

// ¿Hay una partida en marcha? (Hoy o Salón) Para no taparla con la gala.
let playing = 0
const watchers = new Set()
const setPlaying = (d) => { playing += d; watchers.forEach(f => f()) }
export const usePlayingNow = () => useSyncExternalStore((f) => { watchers.add(f); return () => watchers.delete(f) }, () => playing > 0)

// Otras cosas que no conviene interrumpir (preguntas, portada, cuenta atrás, resultado…), aparte de las partidas
let ocupado = 0
export function useOcupado(active) {
  useEffect(() => { if (!active) return; ocupado++; return () => { ocupado-- } }, [active])
}
export const hayAlgoAbierto = () => playing > 0 || ocupado > 0

// Mantiene la pantalla encendida mientras se juega (si el navegador lo permite).
// iOS/Android sueltan el bloqueo al salir de la app, así que se vuelve a pedir al volver.
// pantalla: false si solo hay que avisar de que se está jugando y la pantalla se puede apagar sola
export function useWakeLock(active, pantalla = true) {
  useEffect(() => { if (!active) return; setPlaying(1); return () => setPlaying(-1) }, [active])
  useEffect(() => {
    if (!active || !pantalla || !('wakeLock' in navigator)) return
    let lock = null, alive = true
    const get = () => { if (alive && document.visibilityState === 'visible') navigator.wakeLock.request('screen').then(l => { if (alive) lock = l; else l.release() }).catch(() => {}) }
    get()
    document.addEventListener('visibilitychange', get)
    return () => { alive = false; document.removeEventListener('visibilitychange', get); lock?.release().catch(() => {}) }
  }, [active, pantalla])
}

// Mientras se juega, «atrás» no hace nada. En Android basta con deslizar el dedo desde el borde, algo fácil al barrer la pantalla,
// y eso recargaba o cerraba la app y se perdía el intento.
export function SinAtras() {
  const [aviso, setAviso] = useState(0)
  useEffect(() => {
    if (isIOS() && history.length < 2) return // en iPhone, sin páginas anteriores no hay gesto que parar
    const tope = () => history.pushState({ tpJuego: true }, '')
    const atras = () => { tope(); setAviso(n => n + 1) }
    tope()
    window.addEventListener('popstate', atras)
    return () => { window.removeEventListener('popstate', atras); if (history.state?.tpJuego) history.back() }
  }, [])
  useEffect(() => { if (!aviso) return; const t = setTimeout(() => setAviso(0), 1800); return () => clearTimeout(t) }, [aviso])
  return aviso ? <div className="sin-atras" role="status">«Atrás» no funciona mientras juegas</div> : null
}

// En Android, «atrás» cierra la ventana abierta en vez de salir de la app. En iPhone no hace falta: allí no hay botón.
let vuelta = 0 // cuándo hemos retrocedido nosotros al cerrar una ventana: ese aviso no es del usuario
export function useAtras(abierta, cerrar) {
  const f = useRef(cerrar); f.current = cerrar
  useEffect(() => {
    if (!abierta || isIOS()) return
    const tope = () => history.pushState({ tpVentana: true }, '')
    const atras = () => { if (Date.now() - vuelta < 400) return; tope(); f.current() }
    tope()
    window.addEventListener('popstate', atras)
    return () => { window.removeEventListener('popstate', atras); if (history.state?.tpVentana) { vuelta = Date.now(); history.back() } }
  }, [abierta])
}
