import { Suspense, lazy, useEffect, useRef, useState } from 'react'
import { libre } from './screens/AnuncioCasino'
import { Red } from './hackeo'

// LA INOCENTADA DEL 28. Un comunicado (sobornado: los tres primeros no puntúan), anuncios falsos y una suscripción falsa, y al rato «¡Inocente!».
// Es solo dibujo: no llama al servidor para guardar nada, no cambia el ranking ni los puntos y no pide ningún dato de pago.
// Empieza y acaba sola. Para quitarla antes sin publicar nada: days.theme del 28 con "inocente": false.
const DIA = '2026-12-28'
const EMPIEZA = Date.parse('2026-12-28T09:00:00+01:00')
const ACABA = Date.parse('2026-12-28T16:00:00+01:00') // desde aquí ya no pica nadie más, y a quien siga engañado se le cuenta (a las 17:00 sale el malo)
const ANUNCIOS = 3 // cuántos salen antes de que se descubra
const SITIOS = ['hoy', 'ranking', 'historico', 'muro', 'yo'] // en el casino y en el Salón no: allí hay manos y partidas con reloj
const importar = () => import('./screens/Inocente')
const Escena = lazy(importar)
const Franja = lazy(() => importar().then((m) => ({ default: m.Franja })))
const NADA = { fase: '', ads: 0, top: [] } // fase: '' → 'visto' (engañado) → 'fin' (ya lo sabe)

export function useInocente(A, me, hoy, libreApp, tab, ensayo = false) {
  const clave = me && `tp_inocente_${me.id}`
  const lee = () => { if (ensayo || !clave) return NADA; try { return { ...NADA, ...JSON.parse(localStorage.getItem(clave)) } } catch { return NADA } }
  const [e, setE] = useState(lee)
  const [vista, setVista] = useState(null) // 'aviso', 'anuncio' o { fin: por qué se ha descubierto }
  const toca = useRef(true) // un anuncio al abrir la app, tras el comunicado y al cambiar de pestaña
  const ultimo = useRef(0)
  const pon = (x) => setE((v) => { const n = { ...v, ...x }; if (!ensayo) try { localStorage.setItem(clave, JSON.stringify(n)) } catch { /* sin almacenamiento */ } return n })
  useEffect(() => { setE(lee()); setVista(null) }, [clave])
  useEffect(() => { toca.current = true }, [tab])
  const on = !!A && (ensayo || (hoy?.day === DIA && hoy.theme?.inocente !== false))
  const descubre = (por) => { pon({ fase: 'fin' }); setVista({ fin: por }) }
  useEffect(() => {
    if (!on || !libreApp || vista || e.fase === 'fin') return
    let calma = 0, vivo = true, lista = false
    const t = setInterval(() => {
      if (!libre()) { calma = 0; return }
      if (++calma === 1) importar().then(() => { lista = true }).catch(() => {}) // sin conexión no sale, y ya está
      const ahora = Date.now(), tarde = !ensayo && ahora >= ACABA
      if (!lista || calma < (ensayo ? 1 : 4)) return
      if (e.fase === 'visto') {
        if (tarde) descubre('hora')
        else if (toca.current && SITIOS.includes(tab) && ahora - ultimo.current > (ensayo ? 4000 : 20000)) {
          toca.current = false; ultimo.current = ahora
          if (e.ads >= ANUNCIOS) descubre('anuncios'); else { pon({ ads: e.ads + 1 }); setVista('anuncio') }
        }
      } else if (!tarde && (ensayo || ahora >= EMPIEZA)) {
        calma = -5 // por si tarda la respuesta: que no se pida cada segundo
        A.board(60000).then((b) => {
          const top = b.ranking.filter((p) => p.total > 0).slice(0, 3).map((p) => p.name)
          if (!vivo || top.length < 3 || !libre()) return
          pon({ fase: 'visto', top }); setVista('aviso') // se apunta al salir: aunque cierre la app a medias, luego se le cuenta que era broma
        }).catch(() => {})
      }
    }, 1000)
    return () => { vivo = false; clearInterval(t) }
  }, [on, libreApp, vista, e, tab])
  return { e, vista, picado: on && e.fase === 'visto', cerrar: () => { ultimo.current = vista === 'aviso' ? 0 : Date.now(); setVista(null) }, descubre }
}

export function Inocente({ i, me }) {
  if (!i.vista) return null
  return <Red onClose={i.cerrar}><Suspense fallback={null}><Escena {...i} me={me} /></Suspense></Red>
}
// Lo que se queda puesto en la app mientras dura el engaño: un anuncio arriba y, en el ranking, los sancionados
export function FranjaInocente({ i, tab }) {
  if (!i.picado || !SITIOS.includes(tab) || tab === 'muro') return null
  return <Red onClose={() => {}}><Suspense fallback={null}><Franja i={i} tab={tab} /></Suspense></Red>
}
