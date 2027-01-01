import { useEffect, useState } from 'react'
import { GAMES, STUDENT_GAMES } from '../games'
import { fmtDay, MEDALS } from '../util'
import { Avatar } from '../caras'
import Marcas from './Marcas'

export default function History({ A, me, onPlay }) {
  const [b, setB] = useState(() => A.visto('get_board'))
  const [open, setOpen] = useState(0)
  const [err, setErr] = useState('')
  const [marcas, setMarcas] = useState(() => A.visto('get_marcas')) // ranking por juego; si el servidor no lo da, se queda el histórico de siempre
  const [view, setView] = useState('dias')
  useEffect(() => { A.board(60000).then(setB).catch(e => setErr(e.message)); A.marcas().then(setMarcas).catch(() => {}) }, [])
  if (err) return <div className="panel err">{err}</div>
  if (!b) return <div className="loading">Cargando…</div>
  if (!b.days.length) return <div className="panel center"><div className="emoji-xl">📜</div><h2>Histórico</h2><p>Aquí aparecerá cada jornada cuando se revele en la gala.</p></div>
  const sub = marcas && <div className="tr-tabs">{[['dias', '📅 Por día'], ['juegos', '🎮 Por juego']].map(([k, l]) => <button key={k} className={view === k ? 'on' : ''} aria-pressed={view === k} onClick={() => setView(k)}>{l}</button>)}</div>
  if (view === 'juegos') return <div>{sub}<Marcas days={b.days} marcas={marcas} me={me} onPlay={onPlay} /></div>
  return (
    <div>
      {sub}
      {b.days.map((d, k) => {
        const G = GAMES[d.game_key]
        const isOpen = open === k
        return (
          <div className="panel" key={d.day}>
            <div className="hist-head" onClick={() => setOpen(isOpen ? -1 : k)}>
              <div><div className="day-label">{fmtDay(d.day)}</div><b>{G?.icon} {d.title || G?.name}</b>{d.game2_key && <b> + {(STUDENT_GAMES[d.game2_key] || GAMES[d.game2_key])?.icon} {d.title2}</b>}{d.honoree && <small> · {d.honoree}</small>}</div>
              <span>{isOpen ? '▲' : '▼'}</span>
            </div>
            {isOpen && <>
              <table className="rank">
                <thead><tr><th>#</th><th></th><th className="num">{GAMES[d.game_key]?.icon}</th>{d.game2_key && <th className="num">{(STUDENT_GAMES[d.game2_key] || GAMES[d.game2_key])?.icon}</th>}<th className="num">Pts</th></tr></thead>
                <tbody>
                  {d.results.map((r, k) => (
                    <tr key={r.name} className={r.played || r.played2 ? '' : 'dim'}>
                      <td>{r.total > 0 ? (k < 3 ? MEDALS[k] : k + 1) : '—'}</td>
                      <td><div className="rk-who"><Avatar name={r.name} emoji={r.emoji} size={28} /><span>{r.name} {r.answered && <small className="tv-mini">❓{r.q_pts / 2}</small>}</span></div></td>
                      <td className="num">{r.played ? <>{r.best}{r.rank <= 3 && <small> {MEDALS[r.rank - 1]}</small>}</> : '—'}</td>
                      {d.game2_key && <td className="num">{r.played2 ? <>{r.best2}{r.rank2 <= 3 && <small> {MEDALS[r.rank2 - 1]}</small>}</> : '—'}</td>}
                      <td className="num"><b>{r.total}</b></td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {(d.trivia || []).length > 0 && <div className="q-reveal">
                <p><b>🧠 Trivial del día</b></p>
                {d.trivia.map((t, i) => <p key={i}>{i + 1}. {t.q} → <b>{t.o?.[t.c]}</b></p>)}
              </div>}
            </>}
          </div>
        )
      })}
    </div>
  )
}
