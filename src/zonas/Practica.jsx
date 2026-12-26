import { useEffect, useState } from 'react'
import { sfx } from '../games/sfx'
import Aprende from './Aprende'
import Equipos from './Equipos'
import { Cara } from './Tablero'
import Zonas from './Zonas'
import { gasta, piensa } from './bot'
import { CIFRAS as C } from './config'
import { etapa } from './historia'
import { lider, loQueVe, nueva, personas, planVacio, resuelve } from './reglas'
import { EQ, LOS, zonasDe } from './textos'

// Partida de práctica: seis turnos contra el móvil, que mueve también a los compañeros. No sale nada de aquí: se guarda solo en este móvil.
// Los tres primeros enseñan una cosa cada uno: tu ficha, liderar y ser el pícaro
export const TURNOS = 6
const RIVAL = { ruido: 0.6, vueltas: 2 }
const LECCION = {
  1: ['Mueve tu ficha', 'Es la que lleva tu cara. Toca una zona con el borde amarillo para ir, o elige Apoyar o Exprimir. Después dale a «Listo».'],
  2: ['Ahora lideras tú', 'Cada turno lidera una persona distinta. Mueves lo tuyo, a quien falte y a los refuerzos, y repartes los recursos en las batallas.'],
  3: ['Ahora eres el pícaro', 'El rival no ve tu ficha. Cuélate por sus zonas y ataca o apoya cuando os venga bien. Solo entonces te descubren.'],
}
const mueve = (S, M, plan = [0, 1].map((e) => piensa(S, M, e, Math.random, RIVAL))) => ({ plan, r: resuelve(S, M, plan) })
// Un turno nuevo: los compañeros ya han elegido, menos alguien si te toca liderar
function turno(S, M, yo, hist) {
  const e = S.J[yo].eq, manda = lider(S, e).id === yo, p = piensa(S, M, e, Math.random, { ruido: 0.4, vueltas: 2 }), plan = planVacio(), l = personas(S, e).filter((j) => j.id !== yo), tarde = manda ? l[Math.floor(Math.random() * l.length)].id : -1, ya = l.map((j) => j.id).filter((j) => j !== tarde)
  for (const j of ya) if (p.ord[j]) plan.ord[j] = p.ord[j]; else plan.fijo[j] = 1
  return { S, manda, ya, plan, hist, visto: !LECCION[S.turno] }
}
const lidera = (S, e, yo, si) => { const l = personas(S, e), k = l.findIndex((j) => j.id === yo); S.manda[e] = si ? k : (k + l.length - 1) % l.length }
// Empieza con el barrio ya repartido, y a partes parecidas, para que haya pelea desde el primer turno
function empieza(M, gente, yo) {
  let S = null; const e = gente[yo][1], otra = gente.findIndex((g, i) => g[1] === e && i !== yo), dif = (X) => Math.abs(zonasDe(X, M, 0) - zonasDe(X, M, 1))
  for (let v = 0; v < 6 && (!S || dif(S) > 1); v++) { let X = nueva(M, gente); for (let k = 0; k < 2; k++) { if (X.pic.quien[e] === yo) X.pic.quien[e] = otra; X = mueve(X, M).r.S } if (!S || dif(X) < dif(S)) S = X }
  if (S.pic.quien[e] === yo) S.pic.quien[e] = otra
  S.turno = 1; S.pts = [0, 0]; S.rec.forEach((r) => { for (const k in r) r[k] = C.salida }); S.rem = null; S.pic.visto = [false, false]; S.pic.bolsa[e] = [yo] // el siguiente pícaro, en el turno 3, eres tú
  lidera(S, e, yo, false); return turno(S, M, yo, [])
}

export default function Practica({ T, M, yo, onSalir }) {
  const CLAVE = `tp_quintowar_practica_${yo}`
  const [d, setD] = useState(() => { try { const x = JSON.parse(localStorage.getItem(CLAVE)); if (x?.S.o.length === M.zonas.length && x.S.J[yo].name === T.gente[yo][0]) return x } catch { /* se empieza otra */ } return empieza(M, T.gente, yo) })
  const [rev, setRev] = useState(null), [equipos, setEquipos] = useState(false), [rival, setRival] = useState(false), [n, setN] = useState(0), [abierto, setAbierto] = useState(false), [normas, setNormas] = useState(false)
  const { S, plan } = d, mio = S.J[yo].eq, fin = S.turno > TURNOS
  useEffect(() => { try { localStorage.setItem(CLAVE, JSON.stringify(d)) } catch { /* sin sitio donde guardar, se juega igual */ } }, [d])
  useEffect(() => { setRival(false); const t = setTimeout(() => setRival(true), 9000); return () => clearTimeout(t) }, [S.turno])

  function cierra(p) {
    const todas = piensa(S, M, mio, Math.random, { plan: p, vueltas: 2 }), mia = d.manda ? todas : gasta(S, M, todas, mio)
    const { plan: planes, r } = mueve(S, M, [0, 1].map((e) => (e === mio ? mia : piensa(S, M, e, Math.random, RIVAL)))), ve = loQueVe(S, planes, r, mio)
    if (r.S.turno <= 2) lidera(r.S, mio, yo, r.S.turno === 2)
    const queda = TURNOS - S.turno
    setRev({ ...ve, botones: [{ txt: queda ? 'Siguiente turno' : 'Ver quién gana', fn: () => { sfx.go(); setRev(null); setD(queda ? turno(r.S, M, yo, [...d.hist, ve].slice(-2)) : { ...d, S: r.S, hist: [] }) } }], pie: queda ? `Práctica: ${queda === 1 ? 'queda 1 turno' : `quedan ${queda} turnos`}.` : '' })
  }
  const otra = () => { sfx.start(); setRev(null); setAbierto(false); setD(empieza(M, T.gente, yo)); setN(n + 1) }

  if (fin) {
    const dif = S.pts[mio] - S.pts[1 - mio]
    return (
      <div className="zo-velo qw-fin"><div className="zo-carta cierre" role="dialog" aria-label="Fin de la práctica">
        <h3>{dif > 0 ? '¡Barrio conquistado!' : dif < 0 ? `Ganan ${LOS[1 - mio]}` : 'Empate'}</h3>
        <div className="tanteo">{[0, 1].map((e) => <div key={e} className={`e${e}`}><small>{EQ[e]}</small><b>{S.pts[e]}</b></div>)}</div>
        <p>{dif > 0 ? 'Era de práctica, pero ya sabes cómo se hace.' : 'Era de práctica. En la de verdad tendrás a tu equipo.'}</p>
        <div className="zo-pie"><button className="zo-btn papel" onClick={onSalir}>Salir</button><button className="zo-btn" onClick={otra}>Otra partida</button></div>
      </div></div>
    )
  }
  const [titulo, texto] = LECCION[S.turno] || []
  return (
    <>
      <Zonas key={n} S={S} M={M} T={T} yo={yo} plan={plan} setPlan={(p) => setD((a) => ({ ...a, plan: p }))} manda={d.manda} ya={d.ya} hist={d.hist} etapa={etapa(S.turno, 2)} rival={rival} revela={rev} onCierra={cierra} onEquipos={() => setEquipos(true)} onSalir={onSalir} apertura onAbierto={() => setAbierto(true)} />
      {equipos && <Equipos S={S} T={T} yo={yo} onCierra={() => setEquipos(false)}><button className="zo-btn papel" onClick={() => { setEquipos(false); otra() }}>Empezar otra práctica</button></Equipos>}
      {!d.visto && !rev && abierto && (
        <div className="zo-velo leccion"><div className="zo-carta cierre" role="dialog" aria-label={titulo}>
          <small>Práctica, turno {S.turno} de {TURNOS}</small>
          <Cara j={S.J[yo]} s={84} jefe={S.turno === 2} />
          <h3>{titulo}</h3><p>{texto}</p>
          <div className="zo-pie"><button className="zo-btn papel" onClick={() => { sfx.tap(); setNormas(true) }}>Ver las normas</button><button className="zo-btn" onClick={() => { sfx.start(); setD((a) => ({ ...a, visto: true })) }}>{S.turno === 1 ? 'Empezar' : 'Vamos'}</button></div>
        </div></div>
      )}
      {normas && <div className="zo-velo de-normas"><Aprende T={T} M={M} yo={yo} libro onFin={() => setNormas(false)} onSalir={() => setNormas(false)} /></div>}
    </>
  )
}
