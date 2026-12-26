import { useEffect, useState } from 'react'
import { sfx } from '../games/sfx'
import Equipos from './Equipos'
import Tumbado from './Tumbado'
import Zonas from './Zonas'
import { gasta, piensa } from './bot'
import { CIFRAS as C } from './config'
import { etapa } from './historia'
import { creaMapa } from './mapa'
import { lider, loQueVe, nueva, personas, planVacio, resuelve } from './reglas'
import { contenido, ponFechas } from './sitio'
import { LOS } from './textos'

// Ensayo: /?zonas=1. Al otro equipo y a los compañeros los mueve el móvil. No sale nada de aquí: la partida se guarda solo en este navegador.
ponFechas(C)
const T = contenido(), M = creaMapa(T.zonas), CLAVE = 'tp_ensayo_zonas_6', RIVAL = { ruido: 0.6, vueltas: 2 }
const YO = Math.max(0, T.gente.findIndex((g) => g[0] === 'Miguel'))
const lee = () => { try { const d = JSON.parse(localStorage.getItem(CLAVE)); return d?.S?.o.length === M.zonas.length && d.S.J.length >= T.gente.length && d.S.pic && (d.hist || d.dos) ? d : null } catch { return null } }
// Un turno nuevo: casi todos los compañeros ya han elegido lo suyo. Falta alguna persona, y los refuerzos, que los mueve el líder
function turno(S, yo, manda, hist) {
  const e = S.J[yo].eq, p = piensa(S, M, e, Math.random, { ruido: 0.4, vueltas: 2 }), plan = planVacio(), l = personas(S, e).filter((j) => j.id !== yo), tarde = l[Math.floor(Math.random() * l.length)].id, ya = l.map((j) => j.id).filter((j) => j !== tarde)
  for (const j of ya) if (p.ord[j]) plan.ord[j] = p.ord[j]; else plan.fijo[j] = 1
  return { S, yo, manda, ya, plan, hist }
}
const mueveTodo = (S, yo) => { const planes = [0, 1].map((e) => piensa(S, M, e, Math.random, RIVAL)), r = resuelve(S, M, planes); return { S: r.S, ve: loQueVe(S, planes, r, S.J[yo].eq) } }
// Empieza con dos turnos ya jugados, para que haya algo que repasar, contigo de líder y de pícaro
function empieza(yo, solo) {
  let S = nueva(M, T.gente), hist = []; const e = S.J[yo].eq
  if (S.pic.quien[e] === yo) S.pic.quien[e] = personas(S, e).find((j) => j.id !== yo).id
  S.pic.bolsa[e] = [yo]
  for (let k = 0; k < C.turnosPicaro; k++) { const x = mueveTodo(S, yo); S = x.S; hist.push(x.ve) }
  S.manda[e] = personas(S, e).findIndex((j) => j.id === yo)
  S.rec.forEach((r) => { for (const k in r) r[k] = C.salida }) // como en la de verdad, los recursos se ganan
  return { ...turno(S, yo, true, hist), cuento: true }
}

// Dos personas con un solo móvil: cada una lleva un equipo entero y se lo van pasando. e: a quién le toca; primero: el plan de quien ya ha cerrado
const turnoDos = (S, e, hists, primero = null) => ({ dos: true, S, yo: lider(S, e).id, manda: true, ya: [], plan: planVacio(), hist: hists[e], hists, primero, paso: true })
// Lo que pueden mirar los dos a la vez: tampoco sale el pícaro de quien tiene el móvil, si no se ha dejado ver
function paraDos(ve, S, e) {
  const Y = structuredClone(ve), j = S.pic.quien[e]
  if (!Y.S.pic.visto[e]) Y.S.pos[j] = null
  if (!Y.fin.pic.visto[e]) Y.fin.pos[Y.fin.pic.quien[e]] = null
  delete Y.planes[e].ord[j]; return Y
}
const Pregunta = ({ titulo, children }) => <div className="zo-velo tapa"><div className="zo-carta cierre" role="dialog" aria-label={titulo}><h3>{titulo}</h3>{children}</div></div>

export default function ZonasDemo() { return <Tumbado><Ensayo /></Tumbado> }
function Ensayo() {
  const [d, setD] = useState(() => lee() || empieza(YO)), [rev, setRev] = useState(null), [equipos, setEquipos] = useState(false), [rival, setRival] = useState(false), [n, setN] = useState(0), [dentro, setDentro] = useState(false), [habia] = useState(() => !!lee())
  const { S, yo, plan, dos } = d, mio = S.J[yo].eq
  const pon = (x) => setD((a) => ({ ...a, ...x }))
  useEffect(() => { try { localStorage.setItem(CLAVE, JSON.stringify(d)) } catch { /* sin sitio donde guardar, se juega igual */ } }, [d])
  // El otro equipo cierra su plan a los pocos segundos
  useEffect(() => { setRival(false); const t = setTimeout(() => setRival(true), 9000); return () => clearTimeout(t) }, [S.turno])

  function cierra(p) {
    if (dos) {
      if (!d.primero) return setD(turnoDos(S, 1 - mio, d.hists, p))
      const planes = [0, 1].map((e) => piensa(S, M, e, Math.random, { plan: e === mio ? p : d.primero, vueltas: 2 })), r = resuelve(S, M, planes), ves = [0, 1].map((e) => loQueVe(S, planes, r, e)), hists = ves.map((v, e) => [...d.hists[e], v].slice(-2))
      return setRev({ ...paraDos(ves[mio], S, mio), botones: [{ txt: 'Siguiente turno', fn: () => { sfx.go(); setRev(null); setD(turnoDos(r.S, mio, hists)) } }], pie: 'Podéis mirarlo juntos.' })
    }
    // Las fichas de quienes no han elegido se mueven solas. Si no lideras, el móvil pone también los recursos
    const todas = piensa(S, M, mio, Math.random, { plan: p, vueltas: 2 }), mia = d.manda ? todas : gasta(S, M, todas, mio)
    const planes = [0, 1].map((e) => (e === mio ? mia : piensa(S, M, e, Math.random, RIVAL))), r = resuelve(S, M, planes), ve = loQueVe(S, planes, r, mio), j = lider(r.S, mio), sigue = (manda) => () => { sfx.go(); setRev(null); setD(turno(r.S, yo, manda, [...d.hist, ve].slice(-2))) }
    setRev({ ...ve, botones: j.id === yo ? [{ txt: 'Te toca liderar', fn: sigue(true) }] : [{ txt: `Que lidere ${j.name.split(' ')[0]}`, papel: true, fn: sigue(false) }, { txt: 'Liderar yo', fn: sigue(true) }], pie: j.id === yo ? '' : `Ahora le toca liderar a ${j.name}. En el ensayo puedes elegir.` })
  }
  const otraDos = () => { setRev(null); setD(turnoDos(nueva(M, T.gente), S.J[yo].eq, [[], []])); setN(n + 1); setEquipos(false); setDentro(true); sfx.start() }
  const otra = (y = yo) => { setDentro(true); setRev(null); setD(empieza(y)); setN(n + 1); setEquipos(false); sfx.start() }
  // Cambia el pícaro de tu equipo, para probarlo cuando quieras
  const sePicaro = () => { const N = structuredClone(S), v = N.pic.quien[mio]; N.pos[v] = M.base[mio]; N.pic.quien[mio] = yo; N.pic.visto[mio] = false; setD(turno(N, yo, d.manda, d.hist)); setN(n + 1); setEquipos(false); sfx.star() }

  if (!dentro) return (
    <Pregunta titulo="¿Quién juega?">
      {habia && <button className="zo-btn" onClick={() => { sfx.go(); setDentro(true) }}>Seguir la partida, turno {S.turno}</button>}
      <button className={`zo-btn ${habia ? 'papel' : ''}`} onClick={() => otra(dos ? YO : yo)}>Una persona, contra el móvil</button>
      <button className="zo-btn papel" onClick={otraDos}>Dos personas con este móvil</button>
      <p>Si sois dos, cada uno lleva un equipo y os vais pasando el móvil.</p>
    </Pregunta>
  )
  if (dos && d.paso) return (
    <Pregunta titulo={`Turno de ${LOS[mio]}`}>
      <p>{d.primero ? 'El otro equipo ya ha cerrado su plan. ' : ''}Pásale el móvil a quien lleva a {LOS[mio]}. Lo que hay detrás es secreto.</p>
      <button className="zo-btn" onClick={() => { sfx.start(); pon({ paso: false }) }}>Ya lo tengo</button>
    </Pregunta>
  )
  return (
    <>
      <Zonas key={dos ? `${n}-${S.turno}-${mio}` : n} S={S} M={M} T={T} yo={yo} plan={plan} setPlan={(p) => pon({ plan: p })} manda={d.manda} ya={d.ya} hist={d.hist} repasa etapa={etapa(S.turno, 2)} cuento={d.cuento && !equipos} onContado={() => pon({ cuento: false })} rival={dos ? !!d.primero : rival} revela={rev} onCierra={cierra} onEquipos={() => setEquipos(true)} apertura={!dos || (S.turno === 1 && !d.primero)} />
      {equipos && (
        <Equipos S={S} T={T} yo={yo} onCierra={() => setEquipos(false)}>
          <h3>Opciones del ensayo</h3>
          <p>{dos ? 'Cada persona lleva un equipo. A quien no muevas se moverá solo.' : 'Al otro equipo y a tus compañeros los mueve el móvil.'}</p>
          {!dos && <>
          <label className="zo-si">Este turno<select id="zo-rango" disabled={!!rev} value={d.manda ? 1 : 0} onChange={(e) => pon({ manda: e.target.value === '1' })}><option value={1}>lideras tú</option><option value={0}>lidera otra persona</option></select></label>
          <label className="zo-si">Jugar como<select id="zo-yo" value={yo} onChange={(e) => otra(+e.target.value)}>{S.J.filter((j) => !j.extra).map((j) => <option key={j.id} value={j.id}>{j.name}</option>)}</select></label>
          {!rev && S.pic.quien[mio] !== yo && <button className="zo-btn papel" onClick={sePicaro}>Ser el pícaro este turno</button>}
          {!rev && <button className="zo-btn papel" onClick={() => { pon({ cuento: true }); setEquipos(false) }}>Ver otra vez al malo</button>}
          </>}
          {!dos && <button className="zo-btn papel" onClick={() => otra()}>Empezar otra partida</button>}
          <button className="zo-btn papel" onClick={otraDos}>{dos ? 'Empezar otra partida' : 'Jugar dos con este móvil'}</button>
          {dos && <button className="zo-btn papel" onClick={() => otra(YO)}>Jugar contra el móvil</button>}
        </Equipos>
      )}
    </>
  )
}
