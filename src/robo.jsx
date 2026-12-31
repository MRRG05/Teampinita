import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react'
import { Red } from './hackeo'
import { libre } from './screens/AnuncioCasino'
import { Pin } from './screens/CasinoHoy'
import { sfx } from './games/sfx'

// EL ROBO DE PIÑITAS del 1 al 4 de enero (supabase/160_robo.sql). Lo que se quita y cuándo lo decide el servidor; aquí solo se cuenta.
// Si alguien se pierde un robo, el siguiente que vea le suma los dos.
const DESDE = Date.parse('2027-01-01T00:00:00+01:00'), HASTA = Date.parse('2027-01-07T00:00:00+01:00')
const CALMA = 4 // segundos seguidos sin partida, ventana ni teclado
// La lona en pequeño, para la tarjeta de «Hoy»
const LONA = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><defs><linearGradient id="a"><stop stop-color="#45533f"/><stop offset=".45" stop-color="#8a9a72"/><stop offset="1" stop-color="#2c3730"/></linearGradient><radialGradient id="o"><stop stop-color="#fffbe0"/><stop offset=".45" stop-color="#ffd45a"/><stop offset="1" stop-color="#ffb030" stop-opacity="0"/></radialGradient></defs><path d="M10 114C14 84 18 62 30 44 38 24 48 8 62 8s26 18 32 36c12 20 14 44 18 70Z" fill="url(#a)" stroke="#ffe296" stroke-width="3" stroke-linejoin="round"/><path d="M50 18Q36 60 30 112M62 14V112M74 18Q88 60 94 112" fill="none" stroke="#1c281c" stroke-opacity=".4" stroke-width="3"/><path d="M19 84Q62 95 105 83" fill="none" stroke="#d9a441" stroke-width="3"/><circle cx="48" cy="42" r="13" fill="url(#o)"/><circle cx="76" cy="42" r="13" fill="url(#o)"/><ellipse cx="62" cy="66" rx="19" ry="9" fill="url(#o)"/><ellipse cx="62" cy="66" rx="10" ry="4.500" fill="#4a1606"/></svg>')}`
const importar = () => import('./screens/Robo')
const Escena = lazy(importar)

export const robado = (d) => (d?.on ? d.golpes.reduce((a, x) => a + x.n, 0) : 0)
// ensayo: { visto: último robo que se da por visto }
// Lo que cuenta la escena: del primer robo sin ver al último
export const resumen = (golpes, visto) => {
  const nuevos = golpes.filter((x) => x.g > visto), l = nuevos.length ? nuevos : golpes.slice(-1), u = l[l.length - 1]
  return { g: u.g, n: l.reduce((a, x) => a + x.n, 0), queda: u.antes - u.n, veces: l.length }
}

export function useRobo(A, me, puede, tab, ensayo = null) {
  const clave = me && `tp_robo_${me.id}`
  const [d, setD] = useState(null)
  const [vista, setVista] = useState(null) // { ...resumen, total, recibo }
  const vistoYa = useRef(0) // por si el móvil no deja guardar nada
  const visto = () => Math.max(vistoYa.current, ensayo ? ensayo.visto : +localStorage.getItem(clave) || 0)
  const carga = useCallback(() => {
    if (!A?.robo || (!ensayo && (Date.now() < DESDE || Date.now() > HASTA)) || document.visibilityState !== 'visible') return
    A.robo(60000).then(setD).catch(() => {}) // si el servidor aún no lo conoce, no sale nada
  }, [A])
  useEffect(() => { setD(null); setVista(null); vistoYa.current = 0 }, [clave, A])
  useEffect(() => {
    carga()
    const i = setInterval(carga, 5 * 60000)
    document.addEventListener('visibilitychange', carga)
    return () => { clearInterval(i); document.removeEventListener('visibilitychange', carga) }
  }, [carga, tab])
  const golpes = d?.on ? d.golpes : [], ultimo = golpes[golpes.length - 1]?.g || 0
  const abre = (recibo) => { setVista({ ...resumen(golpes, recibo ? ultimo : visto()), total: d.total, recibo }); vistoYa.current = ultimo; if (!ensayo) try { localStorage.setItem(clave, ultimo) } catch { /* sin almacenamiento */ } }
  useEffect(() => {
    if (!puede || vista || !ultimo || visto() >= ultimo) return
    let calma = 0, lista = false
    const t = setInterval(() => {
      if (!libre()) { calma = 0; return }
      if (++calma === 1) importar().then((m) => m.precargar(me)).then(() => { lista = true }).catch(() => {}) // sin conexión no sale, y se vuelve a probar
      if (lista && calma >= (ensayo ? 1 : CALMA)) abre(false)
    }, 1000)
    return () => clearInterval(t)
  }, [puede, vista, ultimo])
  return { d, vista, carga, ver: () => { sfx.tap(); abre(true) }, repite: () => setVista((v) => ({ ...v, recibo: false, otra: (v.otra || 0) + 1 })), cerrar: () => setVista(null) }
}

export const Robo = ({ r, me }) => (r.vista ? <Red onClose={r.cerrar}><Suspense fallback={null}><Escena key={r.vista.otra || 0} {...r.vista} me={me} onRepite={r.repite} onClose={r.cerrar} /></Suspense></Red> : null)

// En «Hoy», mientras dure: lo que lleva tragado entre todos
export function RoboHoy({ r }) {
  if (!r?.d?.on) return null
  const mio = robado(r.d)
  return (
    <button className="panel robo-hoy" onClick={r.ver}>
      <img src={LONA} alt="" />
      <span><b>Lo de la lona lleva tragadas</b><Pin n={r.d.total} /><small>{mio ? `${mio.toLocaleString('es-ES')} eran tuyas. Mira tu recibo.` : 'A ti no te ha encontrado nada. De momento.'}</small></span>
    </button>
  )
}
