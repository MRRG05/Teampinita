import { useState } from 'react'
import { Avatar, Mote } from '../caras'
import { gameFor } from '../games'
import { MEDALS, fmtShort } from '../util'
import { deJuego, num } from '../marcas'

// Histórico › Por juego: la mejor marca de cada uno en cada juego cerrado, cuente o no para la liga.
export default function Marcas({ days, marcas, me, onPlay }) {
  const list = days.flatMap((d) => [1, 2].map((slot) => {
    const G = gameFor(slot === 1 ? d.game_key : d.game2_key, slot)
    return G && { id: `${d.day}-${slot}`, day: d.day, slot, icon: G.icon, title: (slot === 1 ? d.title : d.title2) || G.name, rows: deJuego(marcas, d.day, slot) }
  }).filter(Boolean))
  const [open, setOpen] = useState(list[0]?.id)
  return (
    <div>
      <div className="panel center">
        <h2>🎮 Ranking de cada juego</h2>
        <p className="hint">La mejor marca de cada uno, contando también las partidas que repitáis en el Salón. Aquí se puede adelantar siempre, pero no da puntos para la liga.</p>
      </div>
      {list.map((g) => {
        const isOpen = open === g.id, top = g.rows.filter((r) => r.rank === 1 && r.score > 0)
        return (
          <div className="panel" key={g.id}>
            <button className="hist-head" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : g.id)}>
              <span><span className="day-label">{fmtShort(g.day)}</span><b>{g.icon} {g.title}</b>
                {top.length > 0 && <span className="mk-top">👑 {top.length > 2 ? `${top.length} empatados` : top.map((r) => r.name).join(' y ')} · {num(top[0].score)}</span>}</span>
              <span>{isOpen ? '▲' : '▼'}</span>
            </button>
            {isOpen && <>
              <table className="rank">
                <thead><tr><th>#</th><th></th><th className="num">Mejor marca</th></tr></thead>
                <tbody>
                  {g.rows.map((r) => (
                    <tr key={r.id} className={r.id === me.id ? 'me' : ''}>
                      <td>{!r.score ? '—' : r.rank <= 3 ? MEDALS[r.rank - 1] : r.rank}</td>
                      <td><div className="rk-who"><Avatar name={r.name} emoji={r.emoji} size={28} /><span>{r.name}<Mote name={r.name} /></span></div></td>
                      <td className="num"><b>{num(r.score)}</b>{r.liga !== r.score && <small className="mk-antes">🕹️ {r.liga == null ? 'no jugó en la liga' : `en la liga, ${num(r.liga)}`}</small>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <button className="btn primary big mk-jugar" onClick={() => onPlay({ day: g.day, slot: g.slot })}>🕹️ {g.rows.some((r) => r.id === me.id) ? 'Mejorar mi marca' : 'Jugar'}</button>
            </>}
          </div>
        )
      })}
    </div>
  )
}
