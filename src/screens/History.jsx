import { useEffect, useState } from 'react'
import { GAMES } from '../games'
import { fmtDay, MEDALS } from '../util'

export default function History({ A }) {
  const [b, setB] = useState(null)
  const [open, setOpen] = useState(0)
  const [err, setErr] = useState('')
  useEffect(() => { A.board().then(setB).catch(e => setErr(e.message)) }, [])
  if (err) return <div className="panel err">{err}</div>
  if (!b) return <div className="loading">Cargando…</div>
  if (!b.days.length) return <div className="panel center"><div className="emoji-xl">📜</div><h2>Histórico</h2><p>Aquí aparecerá cada jornada cuando se revele a medianoche.</p></div>
  return (
    <div>
      {b.days.map((d, k) => {
        const G = GAMES[d.game_key]
        const isOpen = open === k
        return (
          <div className="panel" key={d.day}>
            <div className="hist-head" onClick={() => setOpen(isOpen ? -1 : k)}>
              <div><div className="day-label">{fmtDay(d.day)}</div><b>{G?.icon} {d.title || G?.name}</b>{d.honoree && <small> · {d.honoree}</small>}</div>
              <span>{isOpen ? '▲' : '▼'}</span>
            </div>
            {isOpen && <>
              <table className="rank">
                <thead><tr><th>#</th><th></th><th className="num">Marca</th><th className="num">Pts</th></tr></thead>
                <tbody>
                  {d.results.map(r => (
                    <tr key={r.name} className={r.played ? '' : 'dim'}>
                      <td>{r.played ? (r.rank <= 3 ? MEDALS[r.rank - 1] : r.rank) : '—'}</td>
                      <td>{r.emoji} {r.name} {r.answered && (r.correct ? '✅' : '❌')}</td>
                      <td className="num">{r.played ? r.best : 'no jugó'}</td>
                      <td className="num"><b>{r.total}</b></td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {d.question && <div className="q-reveal">
                <p>❓ {d.question}</p>
                <p>Respuesta: <b>{d.options?.[d.correct_index]}</b></p>
              </div>}
            </>}
          </div>
        )
      })}
    </div>
  )
}
