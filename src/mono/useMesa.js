import { useCallback, useEffect, useRef, useState } from 'react'
import { abreCanal } from './canal'

// Una mesa de Piñapoly vista desde un móvil. El servidor manda jugadas numeradas; aquí se ponen en orden y se pasan al tablero (bus), que las cuenta una a una.
// Si faltan muchas (la app ha estado cerrada), se salta directamente a cómo está ahora.
const tope = (p, ms) => Promise.race([p, new Promise((_, ko) => setTimeout(() => ko(new Error('No hay buena conexión. Prueba otra vez.')), ms))])
export function useMesa(A, me, id, { alReaccionar } = {}) {
  const [x, setX] = useState(null) // { mesa, meta, S }: S es la primera que llegó; lo demás va por bus
  const [mal, setMal] = useState(false), [vivo, setVivo] = useState(false)
  const bus = useRef(null), v = useRef(-1), meta = useRef(null), off = useRef({ rtt: 1e9, d: 0 }), pidiendo = useRef(null), otra = useRef(false), fin = useRef(false), canal = useRef(null), espera = useRef([]), reac = useRef(alReaccionar)
  reac.current = alReaccionar
  const hora = useCallback(() => Date.now() + off.current.d, [])
  const pasa = (j) => { if (bus.current) bus.current(j); else espera.current.push(j) }
  const enchufa = useCallback((f) => { bus.current = f; if (f) for (const j of espera.current.splice(0)) f(j) }, [])
  const pon = (r) => { meta.current = r.meta; setX((a) => ({ S: a?.S ?? null, mesa: { ...a?.mesa, ...r.mesa }, meta: r.meta })) }

  const pide = useCallback(() => {
    if (pidiendo.current) { otra.current = true; return pidiendo.current }
    const t0 = Date.now()
    const p = (pidiendo.current = tope(A.pinapolyMesa(id, v.current), 9000).then((r) => {
      if (fin.current) return
      const rtt = Date.now() - t0; if (rtt < off.current.rtt) off.current = { rtt, d: new Date(r.now) - (t0 + rtt / 2) }
      setMal(false)
      if (r.mesa.v < v.current) return // respuesta vieja: una jugada mía ha llegado antes
      if (r.S) { const primera = v.current < 1; v.current = r.mesa.v; if (primera) setX({ S: r.S, mesa: r.mesa, meta: r.meta }); else pasa({ S: r.S, ev: [] }) }
      else for (const j of r.jugadas || []) if (j.v === v.current + 1) { v.current = j.v; pasa(j) }
      if (r.mesa.v === v.current || r.mesa.estado === 'sala') pon(r)
    }).catch(() => { if (!fin.current) setMal(true) }).finally(() => { pidiendo.current = null; if (otra.current && !fin.current) { otra.current = false; pide() } }))
    return p
  }, [A, id])

  // Una jugada que llega hecha (por el aviso o como respuesta a la mía). Si va justo detrás de lo que tengo, al tablero; si falta alguna por medio, se pregunta
  const llega = (r) => {
    if (r?.v <= v.current) return
    if (!r?.S || r.v !== v.current + 1 || v.current < 1) return pide()
    v.current = r.v; pon({ meta: r.meta, mesa: { v: r.v, estado: r.estado } }); pasa({ S: r.S, ev: r.ev })
  }
  // Una jugada mía.
  const act = useCallback(async (a) => {
    const t0 = Date.now(), r = await tope(A.pinapolyJuega(id, a), 12000).catch((e) => { pide(); throw e })
    if (r.now) { const rtt = Date.now() - t0; if (rtt < off.current.rtt) off.current = { rtt, d: r.now - (t0 + rtt / 2) } }
    if (r.nada) { await pide(); return null }
    await llega(r)
    return null
  }, [A, id, pide])

  // Preguntar de vez en cuando: poco si los avisos llegan y seguido si no
  useEffect(() => {
    fin.current = false
    let t, n = 0
    const sigue = () => { clearTimeout(t); t = setTimeout(async () => { if (document.visibilityState === 'visible') await pide(); n++; if (!fin.current) sigue() }, (vivo ? 12000 : n < 200 ? 2600 : 6000) * (0.85 + Math.random() * 0.3)) }
    pide(); sigue()
    const ve = () => { if (document.visibilityState === 'visible') { n = 0; pide() } }
    document.addEventListener('visibilitychange', ve)
    return () => { fin.current = true; clearTimeout(t); document.removeEventListener('visibilitychange', ve) }
  }, [pide, vivo])
  const nombre = x?.mesa.canal
  useEffect(() => {
    if (!nombre) return
    const c = (canal.current = (A.canal || abreCanal)(nombre, { alAvisar: (k, p) => { if (k === 'v') llega(p); else if (k === 'sala') pide(); else if (k === 'r') reac.current?.(p) }, alCambiar: (ok) => setVivo(ok) }))
    return () => { canal.current = null; c.cierra() }
  }, [nombre, pide])

  // El reloj: cuando se cumple el plazo de alguien, los móviles de la mesa avisan al servidor, cada uno un poco después que el anterior
  const estado = x?.mesa.estado, plazo = x?.meta?.plazo, pausa = x?.meta?.pausa, puesto = Math.max(0, x?.mesa.gente?.findIndex((g) => g.id === me.id) ?? 0), juego = !!x?.mesa.gente?.some((g) => g.id === me.id)
  useEffect(() => {
    if (estado !== 'viva' || !plazo || pausa || !juego) return
    let t, n = 0
    const salta = () => {
      const q = plazo - hora() + 700 + puesto * 900 + n * 4000
      t = setTimeout(async () => { if (document.visibilityState === 'visible' && meta.current?.plazo === plazo) { n++; await act({ k: 'reloj' }).catch(() => {}); if (!fin.current) salta() } else if (!fin.current && meta.current?.plazo === plazo) { n++; salta() } }, Math.max(300, q))
    }
    salta()
    return () => clearTimeout(t)
  }, [estado, plazo, pausa, puesto, juego, act, hora])
  return { x, mal: mal && !vivo, act, pide, hora, enchufa, di: (k, p) => canal.current?.di(k, p) }
}
