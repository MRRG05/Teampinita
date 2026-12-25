import { useEffect, useMemo, useState } from 'react'
import { sfx } from '../games/sfx'
import { Hoja } from './Libro'
import { Cara } from './Tablero'
import Zonas from './Zonas'
import { gasta, piensa } from './bot'
import { CIFRAS as C } from './config'
import demo from './contenidoDemo'
import { etapa } from './historia'
import { creaMapa } from './mapa'
import { PODER, lider, loQueVe, nueva, orden, personas, planVacio, resuelve, suyos } from './reglas'

// Ensayo: /?zonas=1. Al otro equipo y a los compañeros los mueve el móvil. No sale nada de aquí: la partida se guarda solo en este navegador.
const T = globalThis.ZONAS_CONTENIDO || demo, M = creaMapa(T.zonas), CLAVE = 'tp_ensayo_zonas_5', RIVAL = { ruido: 0.6, vueltas: 2 }
const YO = Math.max(0, T.gente.findIndex((g) => g[0] === 'Miguel'))
const lee = () => { try { const d = JSON.parse(localStorage.getItem(CLAVE)); return d?.S?.o.length === M.zonas.length && d.S.J.length >= T.gente.length && d.S.pic && d.hist ? d : null } catch { return null } }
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
  return { ...turno(S, yo, true, hist), cuento: true }
}

export default function ZonasDemo() {
  const [d, setD] = useState(() => lee() || empieza(YO)), [rev, setRev] = useState(null), [equipos, setEquipos] = useState(false), [rival, setRival] = useState(false), [n, setN] = useState(0)
  const { S, yo, plan } = d, mio = S.J[yo].eq, jefe = lider(S, mio)
  const pon = (x) => setD((a) => ({ ...a, ...x }))
  useEffect(() => { try { localStorage.setItem(CLAVE, JSON.stringify(d)) } catch { /* sin sitio donde guardar, se juega igual */ } }, [d])
  // El otro equipo cierra su plan a los pocos segundos
  useEffect(() => { setRival(false); const t = setTimeout(() => setRival(true), 9000); return () => clearTimeout(t) }, [S.turno])

  function cierra(p) {
    // De líder va lo que has puesto. Si no, el móvil hace de líder: mueve a quien falta y pone los recursos
    const mia = d.manda ? p : gasta(S, M, piensa(S, M, mio, Math.random, { plan: { ...p, fijo: { ...p.fijo, [yo]: 1 } }, vueltas: 2 }), mio)
    const planes = [0, 1].map((e) => (e === mio ? mia : piensa(S, M, e, Math.random, RIVAL))), r = resuelve(S, M, planes), ve = loQueVe(S, planes, r, mio), j = lider(r.S, mio), sigue = (manda) => () => { sfx.go(); setRev(null); setD(turno(r.S, yo, manda, [...d.hist, ve].slice(-2))) }
    setRev({ ...ve, botones: j.id === yo ? [{ txt: 'Te toca liderar', fn: sigue(true) }] : [{ txt: `Que lidere ${j.name.split(' ')[0]}`, papel: true, fn: sigue(false) }, { txt: 'Liderar yo', fn: sigue(true) }], pie: j.id === yo ? '' : `Ahora le toca liderar a ${j.name}. En el ensayo puedes elegir.` })
  }
  const otra = (y = yo) => { setRev(null); setD(empieza(y)); setN(n + 1); setEquipos(false); sfx.start() }
  // Cambia el pícaro de tu equipo, para probarlo cuando quieras
  const sePicaro = () => { const N = structuredClone(S), v = N.pic.quien[mio]; N.pos[v] = M.base[mio]; N.pic.quien[mio] = yo; N.pic.visto[mio] = false; setD(turno(N, yo, d.manda, d.hist)); setN(n + 1); setEquipos(false); sfx.star() }
  const parejas = useMemo(() => Object.keys(PODER).map((p) => [p, ...[0, 1].map((e) => S.J.filter((j) => j.eq === e && j.pod === p))]), [S.J])

  return (
    <>
      <Zonas key={n} S={S} M={M} T={T} yo={yo} plan={plan} setPlan={(p) => pon({ plan: p })} manda={d.manda} ya={d.ya} hist={d.hist} repasa etapa={etapa(S.turno, 2)} cuento={d.cuento && !equipos} onContado={() => pon({ cuento: false })} rival={rival} revela={rev} onCierra={cierra} onEquipos={() => setEquipos(true)} />
      {equipos && (
        <Hoja titulo="Equipos" onCierra={() => setEquipos(false)}>
          <p>Cada ventaja la tiene una persona de cada equipo. El Muñeco y el Reno son refuerzos: los mueve el líder y nunca son pícaros.</p>
          <ul className="pares">{parejas.map(([p, a, b]) => <li key={p}><b>{PODER[p]}</b>{[...a, ...b].map((j) => <div key={j.id}><Cara j={j} s={42} jefe={j.id === lider(S, j.eq).id} /><span><strong>{j.name}</strong>{T.motes[j.name] && <small>{T.motes[j.name]}.</small>}</span></div>)}</li>)}</ul>
          <h3>Opciones del ensayo</h3>
          <p>Al otro equipo y a tus compañeros los mueve el móvil.</p>
          <label className="zo-si">Este turno<select id="zo-rango" disabled={!!rev} value={d.manda ? 1 : 0} onChange={(e) => pon({ manda: e.target.value === '1' })}><option value={1}>lideras tú</option><option value={0}>lidera otra persona</option></select></label>
          <label className="zo-si">Jugar como<select id="zo-yo" value={yo} onChange={(e) => otra(+e.target.value)}>{S.J.filter((j) => !j.extra).map((j) => <option key={j.id} value={j.id}>{j.name}</option>)}</select></label>
          {!rev && S.pic.quien[mio] !== yo && <button className="zo-btn papel" onClick={sePicaro}>Ser el pícaro este turno</button>}
          {!rev && <button className="zo-btn papel" onClick={() => { pon({ cuento: true }); setEquipos(false) }}>Ver otra vez al malo</button>}
          <button className="zo-btn papel" onClick={() => otra()}>Empezar otra partida</button>
        </Hoja>
      )}
    </>
  )
}
