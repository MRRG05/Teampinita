import { Suspense, lazy, useEffect, useRef, useState } from 'react'
import { libre } from './screens/AnuncioCasino'
import { Red } from './hackeo'

// LA INOCENTADA DEL 28. Un comunicado (sobornado: los tres primeros no puntúan), anuncios falsos y pesados, y una suscripción falsa.
// Nadie descubre nada hasta ACABA: a esa hora se les cuenta a todos a la vez que era broma.
// Con el «¡Inocente!» se regalan 99 piñitas a todos, piquen o no (supabase/142_inocente.sql). Lo demás es solo dibujo: no guarda nada en el servidor, no cambia el ranking ni los puntos y no pide ningún dato de pago.
// Para quitarla antes sin publicar nada: days.theme del 28 con "inocente": false.
const DIA = '2026-12-28'
export const ACABA = Date.parse('2026-12-28T17:30:00+01:00') // hora de Miguel. Desde aquí no pica nadie más, y a los engañados se les cuenta. El malo de las 17:00 cae en medio
const FIN = Date.parse('2027-01-07T00:00:00+01:00') // hasta aquí se pueden cobrar las 99 piñitas (lo decide el servidor: casino_inocente)
const TOPE = 22 // anuncios a pantalla completa por persona: pesado, pero que se pueda jugar
const CADA = 15000, QUIETO = 60000 // ms entre anuncios al cambiar de pestaña, y si se queda en la misma
const SITIOS = ['hoy', 'ranking', 'historico', 'muro', 'yo'] // en el casino y en el Salón no: allí hay manos y partidas con reloj
const importar = () => import('./screens/Inocente')
const de = (k) => lazy(() => importar().then((m) => ({ default: m[k] })))
const Escena = lazy(importar), Franja = de('Franja'), Pegado = de('Pegado')
const NADA = { fase: '', ads: 0, top: [], premium: false, cobro: false } // fase: '' → 'visto' (engañado) → 'fin' (ya lo sabe). top vacío: no llegó a picar

export function useInocente(A, me, hoy, libreApp, tab, ensayo = false) {
  const clave = me && `tp_inocente_${me.id}`
  const lee = () => { if (ensayo || !clave) return NADA; try { return { ...NADA, ...JSON.parse(localStorage.getItem(clave)) } } catch { return NADA } }
  const [e, setE] = useState(lee)
  const [vista, setVista] = useState(null) // 'aviso', 'anuncio', 'premium' o 'fin'
  const toca = useRef(true) // un anuncio al abrir la app, tras el comunicado, al cambiar de pestaña y al acabar una partida
  const ultimo = useRef(0)
  const contado = useRef(false) // si lo cierra sin cobrar, vuelve a salir al abrir la app otra vez, no al momento
  const pon = (x) => setE((v) => { const n = { ...v, ...x }; if (!ensayo) try { localStorage.setItem(clave, JSON.stringify(n)) } catch { /* sin almacenamiento */ } return n })
  useEffect(() => { setE(lee()); setVista(null) }, [clave])
  useEffect(() => { toca.current = true }, [tab, libreApp])
  const [, setYa] = useState(false)
  useEffect(() => { const falta = ACABA - Date.now(); if (falta <= 0) return; const t = setTimeout(() => setYa(true), falta + 200); return () => clearTimeout(t) }, []) // a su hora se quitan las franjas, aunque no cambie nada más
  const apagada = hoy?.day === DIA && hoy.theme?.inocente === false
  // A quien ya ha picado se le cuenta aunque no vuelva a abrir la app hasta otro día. Quien no picó tiene el 28 y el 29 para ver el regalo
  const on = !!A && !apagada && (ensayo || hoy?.day === DIA || (!!hoy && Date.now() < FIN && (!!e.fase || hoy.day === '2026-12-29')))
  const descubre = () => { contado.current = true; pon({ fase: 'fin' }); setVista('fin') }
  const anuncio = () => { ultimo.current = Date.now(); toca.current = false; pon({ ads: e.ads + 1 }); setVista('anuncio') }
  useEffect(() => {
    if (!on || !libreApp || vista || e.cobro || contado.current) return
    let calma = 0, vivo = true, lista = false
    const t = setInterval(() => {
      if (!libre()) { calma = 0; return }
      if (++calma === 1) importar().then(() => { lista = true }).catch(() => {}) // sin conexión no sale, y ya está
      const ahora = Date.now(), tarde = !ensayo && ahora >= ACABA
      if (!lista || !SITIOS.includes(tab)) return
      if (tarde) { if (calma >= 3) descubre() }
      else if (e.fase === 'visto') {
        const pasado = ahora - ultimo.current
        if (e.ads < TOPE && calma >= (ensayo ? 1 : 2) && (toca.current ? pasado > (ensayo ? 3000 : CADA) : pasado > (ensayo ? 15000 : QUIETO))) anuncio()
      } else if (!e.fase && calma >= (ensayo ? 1 : 4)) {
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
  return {
    e, vista, anuncio, descubre, picado: on && e.fase === 'visto' && (ensayo || Date.now() < ACABA),
    premium: () => { pon({ premium: true }); setVista('premium') },
    cobrar: () => A.inocente().then((x) => { pon({ cobro: true }); return x }),
    cerrar: () => { ultimo.current = vista === 'aviso' ? 0 : Date.now(); setVista(null) },
  }
}

const Caja = ({ children, onClose = () => {} }) => <Red onClose={onClose}><Suspense fallback={null}>{children}</Suspense></Red>
export const Inocente = ({ i, me }) => (i.vista ? <Caja onClose={i.cerrar}><Escena {...i} me={me} /></Caja> : null)
// Lo que se queda puesto en la app mientras dura el engaño: un anuncio arriba, otro pegado abajo y, en el ranking, los sancionados
const cabe = (i, tab) => i.picado && SITIOS.includes(tab) && tab !== 'muro'
export const FranjaInocente = ({ i, tab }) => (cabe(i, tab) ? <Caja><Franja i={i} tab={tab} /></Caja> : null)
export const PegadoInocente = ({ i, tab }) => (cabe(i, tab) && !i.vista ? <Caja><Pegado i={i} /></Caja> : null)
