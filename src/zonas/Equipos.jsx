import { useMemo } from 'react'
import { DON, Don } from './Carta'
import { Hoja } from './Libro'
import { Cara } from './Tablero'
import { PODER, lider } from './reglas'

// Los dos equipos, por parejas: cada ventaja la tiene una persona de cada lado
export default function Equipos({ S, T, yo, jefes = true, onCierra, children }) {
  const parejas = useMemo(() => Object.keys(PODER).map((p) => [p, ...[0, 1].map((e) => S.J.filter((j) => j.eq === e && j.pod === p))]), [S.J])
  return (
    <Hoja titulo="Los equipos" onCierra={onCierra}>
      <p>Cada habilidad la tiene una persona de cada equipo. El Muñeco y el Reno son refuerzos: los mueve el líder y nunca son pícaros.</p>
      <ul className="pares">{parejas.map(([p, a, b]) => <li key={p} className={[...a, ...b].some((j) => j.id === yo) ? 'mia' : ''}><b><Don k={p} s={18} />{DON[p][0]}</b><small className="que">{PODER[p]}.</small>{[...a, ...b].map((j) => <div key={j.id}><Cara j={j} s={42} jefe={jefes && j.id === lider(S, j.eq).id} /><span><strong>{j.id === yo ? `${j.name} (tú)` : j.name}</strong>{T.motes[j.name] && <small>{T.motes[j.name]}.</small>}</span></div>)}</li>)}</ul>
      {children}
    </Hoja>
  )
}
