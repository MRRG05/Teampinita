import { useEffect, useMemo, useState } from 'react'
import { sfx } from '../games/sfx'
import { Hoja } from './Libro'
import { Cara } from './Tablero'
import Zonas, { junta, la } from './Zonas'
import demo from './contenidoDemo'
import { creaMapa } from './mapa'
import { PODER, destino, gasta, lider, masVotado, nueva, personas, piensa, planVacio, resuelve, sugieren, suyos } from './reglas'

// Ensayo: /?zonas=1. Al otro equipo y a los compañeros los mueve el móvil. No sale nada de aquí: la partida se guarda solo en este navegador.
const T = globalThis.ZONAS_CONTENIDO || demo, M = creaMapa(T.zonas), CLAVE = 'tp_ensayo_zonas_2'
const YO = Math.max(0, T.gente.findIndex((g) => g[0] === 'Miguel'))
const FRASES = ['Está regalado.', 'Fíate de mí.', 'Por ahí no se lo esperan.', 'Yo voy delante.', 'Si perdemos esto, me enfado.', 'Hoy lo veo clarísimo.', 'Que no se nos escape.']
const lee = () => { try { const d = JSON.parse(localStorage.getItem(CLAVE)); return d?.S?.o.length === M.zonas.length && d.S.J.length >= T.gente.length && d.ideas ? d : null } catch { return null } }
// Un turno nuevo: las ideas de los sargentos y el plan en blanco
function turno(S, yo) {
  const ideas = sugieren(S, M, S.J[yo].eq); delete ideas[yo]
  const notas = {}; Object.keys(ideas).forEach((j, k) => { if (k % 2 === S.turno % 2) notas[j] = FRASES[(+j + S.turno) % FRASES.length] })
  return { S, yo, ideas, notas, plan: planVacio(), mias: [] }
}
// Empiezas mandando tú
const empieza = (yo) => { const S = nueva(M, T.gente), e = S.J[yo].eq; S.manda[e] = personas(S, e).findIndex((j) => j.id === yo); return { ...turno(S, yo), manda: true } }

export default function ZonasDemo() {
  const [d, setD] = useState(() => lee() || empieza(YO)), [rev, setRev] = useState(null), [equipos, setEquipos] = useState(false), [rival, setRival] = useState(false)
  const { S, yo, plan, ideas, mias } = d, mio = S.J[yo].eq
  const pon = (x) => setD((a) => ({ ...a, ...x }))
  useEffect(() => { try { localStorage.setItem(CLAVE, JSON.stringify(d)) } catch { /* sin sitio donde guardar, se juega igual */ } }, [d])
  // El otro equipo cierra su plan a los pocos segundos
  useEffect(() => { setRival(false); const t = setTimeout(() => setRival(true), 9000); return () => clearTimeout(t) }, [S.turno])

  function cierra(p, aviso) {
    const planes = [0, 1].map((e) => (e === mio ? p : piensa(S, M, e, Math.random, { ruido: 0.6 }))), r = resuelve(S, M, planes), jefe = lider(r.S, mio), sigue = (manda) => () => { sfx.go(); setRev(null); setD({ ...turno(r.S, yo), manda }) }
    setRev({ aviso, planes, batallas: r.batallas, libres: r.libres, cobro: r.cobro, fin: r.S, botones: jefe.id === yo ? [{ txt: 'Te toca mandar', fn: sigue(true) }] : [{ txt: `Sargento de ${jefe.name.split(' ')[0]}`, papel: true, fn: sigue(false) }, { txt: 'Mandar yo', fn: sigue(true) }], pie: jefe.id === yo ? '' : `En la partida de verdad, el turno que viene manda ${jefe.name}. En el ensayo puedes elegir.` })
  }
  // De sargento: tu idea se suma a las demás y el líder hace lo más votado
  function envia(l) {
    const p = masVotado(S, M, mio, { ...ideas, [yo]: l }), si = l.filter((x) => suyos(S, mio).some((j) => destino(S, p, j.id) === x.z)), jefe = lider(S, mio).name.split(' ')[0]
    cierra(gasta(S, M, p, mio), si.length ? `${jefe} te ha hecho caso en ${junta(si.map((x) => la(M.zonas[x.z])))}.` : `${jefe} no te ha hecho caso esta vez.`)
  }
  const otra = (y = yo) => { setRev(null); setD(empieza(y)); setEquipos(false); sfx.start() }
  const parejas = useMemo(() => Object.keys(PODER).map((p) => [p, ...[0, 1].map((e) => S.J.filter((j) => j.eq === e && j.pod === p))]), [S.J])

  return (
    <>
      <Zonas S={S} M={M} T={T} yo={yo} plan={plan} setPlan={(p) => pon({ plan: p })} manda={d.manda} ideas={ideas} notas={d.notas} mias={mias} setMias={(m) => pon({ mias: m })} rival={rival} revela={rev} onCierra={cierra} onEnvia={envia} onEquipos={() => setEquipos(true)} />
      {equipos && (
        <Hoja titulo="Equipos" onCierra={() => setEquipos(false)}>
          <p>Cada ventaja la tiene una persona de cada equipo. El equipo con menos gente lleva refuerzos hasta igualar.</p>
          <ul className="pares">{parejas.map(([p, a, b]) => <li key={p}><b>{PODER[p]}</b>{[...a, ...b].map((j) => <div key={j.id}><Cara j={j} s={42} jefe={j.id === lider(S, j.eq).id} /><span><strong>{j.name}</strong>{T.motes[j.name] && <small>{T.motes[j.name]}.</small>}</span></div>)}</li>)}</ul>
          <h3>Opciones del ensayo</h3>
          <p>Al otro equipo y a tus compañeros los mueve el móvil, y también inventa sus sugerencias y mensajes.</p>
          <label className="zo-si">Este turno eres<select id="zo-rango" disabled={!!rev} value={d.manda ? 1 : 0} onChange={(e) => pon({ manda: e.target.value === '1' })}><option value={1}>el líder</option><option value={0} disabled={lider(S, mio).id === yo}>un sargento</option></select></label>
          <label className="zo-si">Jugar como<select id="zo-yo" value={yo} onChange={(e) => otra(+e.target.value)}>{S.J.filter((j) => !j.extra).map((j) => <option key={j.id} value={j.id}>{j.name}</option>)}</select></label>
          <button className="zo-btn papel" onClick={() => otra()}>Empezar otra partida</button>
        </Hoja>
      )}
    </>
  )
}
