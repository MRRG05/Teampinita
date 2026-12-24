import { useEffect, useMemo, useState } from 'react'
import { sfx } from '../games/sfx'
import Zonas, { Cara, Ico, NOMBRE, la } from './Zonas'
import demo from './contenidoDemo'
import { creaMapa } from './mapa'
import { CABEN, CAPTURA, MURO, PODER, TOPE, lanza, lider, nueva, personas, piensa } from './reglas'

// Ensayo: /?zonas=1. Al otro equipo (y a los compañeros) los mueve el móvil y nada sale de aquí: la partida se guarda solo en este navegador.
const T = globalThis.ZONAS_CONTENIDO || demo, M = creaMapa(T.zonas), CLAVE = 'tp_ensayo_zonas_1'
const YO = Math.max(0, T.gente.findIndex((g) => g[0] === 'Miguel')), ELLOS = ['ellas', 'ellos']
const lee = () => { try { const d = JSON.parse(localStorage.getItem(CLAVE)); return d?.S?.o.length === M.zonas.length && d.S.J.length >= T.gente.length ? d : null } catch { return null } }
const junta = (l) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} y ${l.at(-1)}` : l[0])
// Empieza tu equipo y la primera en mandar es la persona con la que pruebas
const empieza = (yo) => { const e = T.gente[yo][1], S = nueva(M, T.gente, { empieza: e }); S.manda[e] = personas(S, e).findIndex((j) => j.id === yo); return S }

export default function ZonasDemo() {
  const [d, setD] = useState(() => { const g = lee(); if (g) return g; const S = empieza(YO); return { S, yo: YO, siempre: true, plan: piensa(S, M) } })
  const [pasa, setPasa] = useState(null), [hoja, setHoja] = useState(null)
  const { S, yo, plan, siempre } = d, mio = S.J[yo].eq, jefe = lider(S, mio), manda = siempre || jefe.id === yo
  const pon = (x) => setD((a) => ({ ...a, ...x }))
  useEffect(() => { try { localStorage.setItem(CLAVE, JSON.stringify(d)) } catch { /* sin sitio donde guardar, se juega igual */ } }, [d])
  // Si se recargó a mitad del turno del otro equipo
  useEffect(() => { if (S.eq !== mio && !pasa) otros(S) }, [])

  const cobro = (s, e) => { const c = s.cobro, r = Object.entries(c.rec).map(([k, n]) => `${n} de ${NOMBRE[k].toLowerCase()}`); return `${e === mio ? 'Cobráis' : `Cobran ${ELLOS[e]}`} ${c.pts} ${c.pts === 1 ? 'punto' : 'puntos'} por mantener ${c.zonas} ${c.zonas === 1 ? 'zona' : 'zonas'}${e === mio && r.length ? `, y ${junta(r)}` : ''}.` }
  const cuenta = (l, e) => { const g = l.filter((b) => b.gana).map((b) => la(M.zonas[b.z])), yoSoy = e === mio; return !l.length ? (yoSoy ? 'No habéis atacado a nadie.' : `No han atacado a nadie.`) : g.length ? `${yoSoy ? 'Os quedáis con' : 'Se quedan con'} ${junta(g)}: ${g.length * CAPTURA} puntos por captura.` : yoSoy ? 'Esta vez no habéis capturado nada.' : 'No han capturado nada.' }

  function mia(p) {
    // Sin mandar, tu propuesta entra en el plan de quien decide, que cierra el turno
    const { S: s, batallas } = lanza(S, M, p)
    setPasa({ id: 'a', S, batallas, titulo: 'Así queda vuestro turno', lineas: [cuenta(batallas, mio), cobro(s, 1 - mio)], pts: s.pts, boton: `Ver qué hacen ${ELLOS[1 - mio]}`, nota: 'En la partida de verdad, aquí os llegaría un aviso cuando jueguen.', visto: () => otros(s) })
  }
  function otros(s) {
    const r = lanza(s, M, piensa(s, M)), n = r.S
    setPasa({ id: 'b', S: s, batallas: r.batallas, titulo: 'Os toca', lineas: [cuenta(r.batallas, 1 - mio), cobro(n, mio), ...(siempre ? [] : [`Este turno manda ${lider(n, mio).name}.`])], pts: n.pts, boton: 'A planear', visto: () => { pon({ S: n, plan: piensa(n, M) }); setPasa(null) } })
  }
  const reinicia = (y = yo) => { const s = empieza(y); pon({ S: s, yo: y, plan: piensa(s, M) }); setPasa(null); setHoja(null); sfx.start() }
  const parejas = useMemo(() => Object.keys(PODER).map((p) => [p, S.J.filter((j) => j.eq === 0 && j.pod === p), S.J.filter((j) => j.eq === 1 && j.pod === p)]), [S.J])

  return (
    <>
      <Zonas S={S} M={M} T={T} yo={yo} plan={plan} setPlan={(p) => pon({ plan: p })} manda={manda} pasa={pasa} onLanza={mia} onMenu={() => setHoja('equipos')} onAyuda={() => setHoja('reglas')} />
      {hoja && (
        <div className="zo-velo hoja" onClick={() => setHoja(null)}>
          <div className="zo-hoja" role="dialog" aria-label={hoja === 'reglas' ? 'Cómo se juega' : 'Equipos'} onClick={(e) => e.stopPropagation()}>
            {hoja === 'reglas' ? <>
              <h2>Cómo se juega</h2>
              <p>Juega un equipo, luego el otro, y así durante días. Gana quien más puntos junte.</p>
              <h3>1. Plan</h3><p>Cada persona es un dado. Se mueve a una zona que toque la suya, o se queda y defiende. Caben {CABEN} por zona. Todos proponen y decide quien lleva la corona, que cambia cada turno.</p>
              <h3>2. Recursos</h3>
              <ul className="recs"><li><Ico k="comida" s={26} /><span><b>Comida.</b> Suma 1 a cada dado de un ataque.</span></li><li><Ico k="alcohol" s={26} /><span><b>Alcohol.</b> Un dado más. Si saca un 1, vuestro mejor dado va pedo y no cuenta.</span></li><li><Ico k="energia" s={26} /><span><b>Energía.</b> Repite el peor dado y se queda el mejor.</span></li><li><Ico k="material" s={26} /><span><b>Material.</b> Muralla: suma {MURO} al defender y cae con el primer ataque.</span></li><li><Ico k="transporte" s={26} /><span><b>Transporte.</b> Una persona va a cualquier zona.</span></li></ul>
              <p>Cada zona vuestra da el suyo en cada turno. Podéis guardar {TOPE} de cada uno.</p>
              <h3>3. Batalla</h3><p>Se suman los dados. El barrio siempre tira uno a favor de quien defiende. Si hay empate, aguanta la defensa. Quien pierde vuelve a su casa.</p>
              <h3>Puntos</h3><p>Al empezar vuestro turno cobráis el número de la moneda de cada zona que hayáis mantenido. Cada captura son {CAPTURA} puntos.</p>
              <h3>Si no aparece quien manda</h3><p>Cuando más de la mitad del equipo dé el visto bueno, el turno sale con lo propuesto. (Idea, falta que lo confirme Miguel).</p>
            </> : <>
              <h2>Equipos</h2>
              <p>Cada ventaja la tiene una persona de cada equipo. El equipo con menos gente lleva refuerzos hasta igualar.</p>
              <ul className="pares">{parejas.map(([p, a, b]) => <li key={p}><b>{PODER[p]}</b>{[...a, ...b].map((j) => <div key={j.id}><Cara j={j} s={40} jefe={j.id === lider(S, j.eq).id} /><span><strong>{j.name}</strong>{T.motes[j.name] && <small>{T.motes[j.name]}.</small>}</span></div>)}</li>)}</ul>
              <h3>Para el ensayo</h3>
              <label className="zo-si"><input id="zo-siempre" type="checkbox" checked={siempre} onChange={(e) => pon({ siempre: e.target.checked })} />Mandar yo en todos los turnos</label>
              <label className="zo-si">Jugar como <select id="zo-yo" value={yo} onChange={(e) => reinicia(+e.target.value)}>{S.J.filter((j) => !j.extra).map((j) => <option key={j.id} value={j.id}>{j.name}</option>)}</select></label>
              <button className="zo-btn flojo" onClick={() => reinicia()}>Empezar otra partida</button>
            </>}
            <button className="zo-btn" onClick={() => setHoja(null)}>Volver al mapa</button>
          </div>
        </div>
      )}
    </>
  )
}
