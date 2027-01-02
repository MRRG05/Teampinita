import { useEffect, useMemo, useRef, useState } from 'react'
import { sfx } from '../games/sfx'
import Equipos from './Equipos'
import { Ojos } from './Malo'
import { Cara, nom } from './Tablero'
import Zonas from './Zonas'
import { turnosEnTotal } from './config'
import { etapa } from './historia'
import { junta } from './reglas'
import { EQ, LOS, plural } from './textos'

// La partida de verdad. Las jugadas se guardan en el servidor según se eligen, y él descubre cada turno a su hora (supabase/081_quintowar.sql).
// Aquí solo llega lo que puede ver el equipo de quien juega.
const leer = (k) => { try { return localStorage.getItem(k) } catch { return null } }, apunta = (k, v) => { try { localStorage.setItem(k, v) } catch { /* sin sitio donde guardar, se repite y ya está */ } }
const hora = (t) => new Date(t).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Madrid' })
const dia = (t) => new Date(t).toLocaleDateString('es-ES', { weekday: 'long', timeZone: 'Europe/Madrid' })
export const cuando = (t) => `${dia(t) === dia(Date.now()) ? '' : `el ${dia(t)} `}a las ${hora(t)}`
const mismo = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null)

// Lo que falta para que se descubra el turno: con más de una hora, a qué hora es
export function Reloj({ t, dif = 0 }) {
  const [, tic] = useState(0), s = Math.max(0, Math.round((t - Date.now() - dif) / 1000))
  useEffect(() => { const i = setInterval(() => tic((n) => n + 1), 1000); return () => clearInterval(i) }, [])
  return s >= 3600 ? hora(t) : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

export default function Guerra({ A, T, M, me, plan: fechas, onSalir }) {
  const [d, setD] = useState(null), [mio, setMio] = useState(null), [err, setErr] = useState(''), [equipos, setEquipos] = useState(false), [hecho, setHecho] = useState(false), [tarde, setTarde] = useState(false), [visto, setVisto] = useState(0), [repite, setRepite] = useState(false)
  const v = useRef(null), dif = useRef(0), cola = useRef(Promise.resolve()), pendientes = useRef(0), vivo = useRef(true), entra = useRef(null)
  // El último turno que ya se ha visto en este móvil: «partida.turno»
  const CLAVE = `tp_quintowar_visto_${me.id}`, sabido = () => { const [p, t] = (leer(CLAVE) || '').split('.'); return +p === d.id ? +t : 0 }
  async function trae(entero) {
    const r = await A.guerra(entero ? null : v.current); if (!vivo.current) return
    if (r.now) dif.current = Date.parse(r.now) - Date.now()
    if (r.igual || (r.on && pendientes.current)) return r // lo que se está guardando manda sobre lo que llegue
    v.current = r.v || null; setErr(''); setMio(null); setD(r); return r
  }
  useEffect(() => { vivo.current = true; trae(true).catch((e) => vivo.current && setErr(e.message)); return () => { vivo.current = false } }, [])
  // Cada 20 segundos por si alguien del equipo ha movido, y seguido en cuanto se cumple la hora
  const cierra = d?.cierra ? Date.parse(d.cierra) : null
  useEffect(() => {
    if (!d?.on || d.estado === 'fin') return
    let i, quieto = false
    const tras = () => { const q = cierra - Date.now() - dif.current; return q <= 0 ? (q > -60000 ? 2500 : 10000) + Math.random() * 1500 : Math.min(20000 + Math.random() * 3000, q + 1200 + Math.random() * 1500) }
    const mira = async () => { if (document.visibilityState === 'visible') await trae().catch(() => {}); if (!quieto) i = setTimeout(mira, tras()) }
    const vuelve = () => { if (document.visibilityState === 'visible') { clearTimeout(i); mira() } }
    const falta = cierra - Date.now() - dif.current, suena = setTimeout(() => setTarde(true), Math.min(falta, 2e9)); setTarde(falta <= 0); i = setTimeout(mira, tras()); document.addEventListener('visibilitychange', vuelve)
    return () => { quieto = true; clearTimeout(i); clearTimeout(suena); document.removeEventListener('visibilitychange', vuelve) }
  }, [d?.turno, d?.cierra, d?.estado])

  const S = d?.vista?.S, yo = d?.yo, e = S?.J[yo].eq
  const plan = useMemo(() => mio || (S ? junta(S, M, e, d.ord, d.ap) : null), [d, mio])
  const ya = useMemo(() => (d?.ord || []).filter((o) => o.por === o.j && o.j !== yo).map((o) => o.j), [d])
  // Si dos eligen a la vez y no caben (o no queda transporte), vale quien llegó antes y la otra persona tiene que elegir de nuevo
  const caida = !!d?.ord?.some((o) => o.j === yo && o.por === yo) && !!plan && !plan.ord[yo] && !plan.fijo[yo]
  // Cada cambio se manda en cuanto se elige, uno detrás de otro
  function manda(f, ajena) {
    pendientes.current++
    cola.current = cola.current.then(f).then(() => { pendientes.current--; if (!pendientes.current) return trae(true) }, (x) => { pendientes.current--; sfx.bad?.(); return trae(true).catch(() => {}).then(() => vivo.current && !ajena && setErr(x.message)) }).catch(() => {})
  }
  function pon(p) {
    const t = d.turno, que = (q, j) => q.ord[j] || (q.fijo[j] ? { k: 'vigilar' } : null)
    for (const j of S.J) { const o = que(p, j.id); if (o && !mismo(o, que(plan, j.id))) manda(() => A.guerraOrden(t, j.id, o), j.id !== yo) }
    if (!mismo(p.ap, plan.ap)) manda(() => A.guerraRecurso(t, p.ap))
    setMio(p)
  }

  if (!d) return <div className="zo-velo"><div className="qw-carga"><p>{err || 'Entrando en la guerra…'}</p>{err && <button className="zo-btn" onClick={() => { setErr(''); trae(true).catch((x) => setErr(x.message)) }}>Otra vez</button>}<button className="zo-btn papel" onClick={onSalir}>Volver</button></div></div>
  if (!d.on) return <div className="zo-velo"><div className="qw-carga"><p>Ahora mismo no hay ninguna partida.</p><button className="zo-btn papel" onClick={onSalir}>Volver</button></div></div>

  const hist = d.vista.hist, ultimo = hist.at(-1), fin = d.estado === 'fin', lidera = d.lider === yo, jugado = d.turno - 1
  // El último turno se ve entero una vez, y a la entrada, si hay de qué, «¿cómo vamos?»
  const sabe = Math.max(visto, sabido())
  const enseña = ultimo && (repite || sabe < jugado), acaba = () => { sfx.go(); entra.current.alEntrar = jugado - sabe > 1; apunta(CLAVE, `${d.id}.${jugado}`); setVisto(jugado); setRepite(false); setHecho(false) }
  entra.current ??= { alEntrar: !enseña, dia: leer('tp_quintowar_entrada') !== new Date().toDateString() && !enseña }
  const total = fechas ? turnosEnTotal(fechas) : 48, obra = etapa(d.turno, total / 5)

  if (fin && !enseña) {
    const n = S.pts[e] - S.pts[1 - e]
    return (
      <div className="zo-velo qw-fin"><div className="zo-carta cierre" role="dialog" aria-label="Fin de la guerra">
        <h3>{n > 0 ? '¡Barrio conquistado!' : n < 0 ? `Ganan ${LOS[1 - e]}` : 'Empate'}</h3>
        <div className="tanteo">{[0, 1].map((k) => <div key={k} className={`e${k}`}><small>{EQ[k]}</small><b>{S.pts[k]}</b></div>)}</div>
        <p>Han sido {plural(jugado, 'turno', 'turnos')} de guerra por {T.lugar}.</p>
        <Ojos /><p>«Muy entretenido. Gracias por no mirar debajo de la lona.»</p>
        <div className="zo-pie"><button className="zo-btn papel" onClick={() => setRepite(true)}>Último turno</button><button className="zo-btn" onClick={onSalir}>Salir</button></div>
      </div></div>
    )
  }
  const revela = enseña ? { ...ultimo, botones: [{ txt: fin ? 'Ver quién gana' : 'A por el siguiente', fn: acaba }], pie: fin ? '' : `El turno ${d.turno} se descubre ${cuando(cierra)}.` } : null
  return (
    <>
      <Zonas key={`${d.turno}-${!!enseña}`} S={enseña ? ultimo.S : S} M={M} T={T} yo={yo} plan={plan} setPlan={pon} manda={lidera} ya={ya} hist={hist} revela={revela} etapa={obra}
        caida={caida} repasa={entra.current.alEntrar} apertura={entra.current.dia} onAbierto={() => { entra.current.dia = false; apunta('tp_quintowar_entrada', new Date().toDateString()) }}
        reloj={<Reloj t={cierra} dif={dif.current} />} onCierra={(p) => { if (lidera) manda(() => A.guerraRecurso(d.turno, p.ap)); entra.current.alEntrar = false; setHecho(true) }} onEquipos={() => setEquipos(true)} onSalir={onSalir} />
      {equipos && <Equipos S={S} T={T} yo={yo} onCierra={() => setEquipos(false)}>{ultimo && !enseña && <button className="zo-btn papel" onClick={() => { setEquipos(false); setRepite(true) }}>Ver otra vez el turno {jugado}</button>}</Equipos>}
      {hecho && !enseña && !tarde && !err && <div className="zo-velo leccion"><div className="zo-carta cierre" role="dialog" aria-label="Jugada guardada">
        <Cara j={S.J[yo]} s={84} jefe={lidera} />
        <h3>{lidera ? 'Plan cerrado' : 'Jugada guardada'}</h3>
        <p>Se descubre {cuando(cierra)}. Hasta entonces puedes cambiar lo que quieras.</p>
        {!lidera && <p>{nom(S.J[d.lider])} lidera este turno y pone los recursos.</p>}
        <div className="zo-pie"><button className="zo-btn papel" onClick={() => setHecho(false)}>Volver al mapa</button><button className="zo-btn" onClick={onSalir}>Salir</button></div>
      </div></div>}
      {tarde && !enseña && <div className="zo-velo leccion"><div className="zo-carta cierre" role="dialog" aria-label="Se descubren los planes">
        <h3>Se descubren los planes</h3><p>Los dos equipos han cerrado. Se están tirando los dados.</p><i className="qw-espera" aria-hidden="true" /><button className="zo-btn papel" onClick={onSalir}>Salir</button>
      </div></div>}
      {err && <div className="zo-velo" onClick={() => setErr('')}><div className="zo-carta cierre" role="alertdialog" aria-label="Aviso"><h3>No se ha guardado</h3><p>{err}.</p><button className="zo-btn" onClick={() => setErr('')}>Vale</button></div></div>}
    </>
  )
}
