import { useEffect, useState } from 'react'
import { MEDALS, fmtShort } from '../util'
import { Avatar, Mote, Muneco, faceSrc } from '../caras'
import { moves } from '../liga'
import { Delta } from './Gala'
import Medallas from './Medallas'
import Compartir from './Compartir'
import { Trofeo, TrofeosRanking } from './Trofeos'

export default function Ranking({ A, me, onGala, trofeos }) {
  const [b, setB] = useState(null)
  const [err, setErr] = useState('')
  const [share, setShare] = useState(false)
  const [view, setView] = useState('puntos')
  useEffect(() => { A.board().then(setB).catch(e => setErr(e.message)) }, [])
  if (err) return <div className="panel err">{err}</div>
  if (!b) return <div className="loading">Cargando…</div>
  const r = b.ranking
  const started = b.revealed_days > 0 // antes de la 1ª jornada no hay medallas ni regalos (iría por orden alfabético)
  // medalla y regalo solo a quien tenga puntos (si no, saldrían por orden alfabético)
  const gift = (p, i) => started && i < 5 && p.total > 0
  const top = r.slice(0, 5).filter((p, i) => gift(p, i))
  const lastDay = b.days[0]
  const mv = moves(b)
  const sub = <div className="tr-tabs">{[['puntos', '🏆 Puntos'], ['trofeos', '🏅 Trofeos']].map(([k, l]) => <button key={k} className={view === k ? 'on' : ''} aria-pressed={view === k} onClick={() => setView(k)}>{l}</button>)}</div>
  if (view === 'trofeos') return <div>{sub}<TrofeosRanking A={A} all={trofeos} people={r} me={me} /><Medallas A={A} b={b} me={me} /></div>
  return (
    <div>
      {sub}
      <div className="panel center">
        <h2>🏆 Ranking</h2>
        <p className="hint">{b.revealed_days ? `${b.revealed_days} ${b.revealed_days === 1 ? 'jornada contada' : 'jornadas contadas'}${lastDay ? ` · última: ${fmtShort(lastDay.day)}` : ''}` : 'Aún no hay jornadas reveladas. Los puntos aparecen a medianoche.'}</p>
        {b.revealed_days > 0 && (
          <div className="podium">
            {[3, 1, 0, 2, 4].map(i => top[i] && (
              <div key={i} className={`pod p${i + 1}`}>
                {faceSrc(top[i].name) ? <Muneco className="pod-face" name={top[i].name} /> : <div className="pod-emoji">{top[i].emoji}</div>}
                <div className="pod-name">{top[i].name}</div>
                <div className="pod-pts">{top[i].total}</div>
                <div className="pod-block">{MEDALS[i]}</div>
              </div>
            ))}
          </div>
        )}
        {top.length > 0 && <div className="rk-btns">
          <button className="btn small" onClick={() => onGala(b)}>🎬 Ver la gala</button>
          <button className="btn small primary" onClick={() => setShare(true)}>📲 Mandar al grupo</button>
        </div>}
        {share && <Compartir b={b} onClose={() => setShare(false)} />}
      </div>
      <div className="panel">
        <table className="rank">
          <thead><tr><th>#</th><th></th><th className="num">Pts</th><th className="num" title="Juegos ganados (1º puesto)">🥇</th><th className="num" title="Días jugados">🎮</th><th className="num" title="Preguntas del trivial acertadas">❓</th></tr></thead>
          <tbody>
            {r.map((p, i) => (
              <tr key={p.id} className={`${gift(p, i) ? 'rk-gift' : ''} ${p.id === me.id ? 'me' : ''}`}>
                <td>{!started || !p.total ? '—' : i < 5 ? MEDALS[i] : i + 1}</td>
                <td><div className="rk-who"><Avatar name={p.name} emoji={p.emoji} badge /><span>{p.name}{trofeos?.[p.name]?.wear && <Trofeo t={trofeos[p.name].wear} size={22} label />}{gift(p, i) && ' 🎁'} <Delta d={started && p.total ? mv[p.name] : 0} /><Mote name={p.name} /></span></div></td>
                <td className="num"><b>{p.total}</b></td>
                <td className="num">{p.wins}</td>
                <td className="num">{p.days_played}</td>
                <td className="num">{p.right_answers}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="hint">🎁 Los 5 primeros se llevan regalo en la comida del 2 de enero. Empate: gana quien tenga más juegos ganados (🥇).</p>
      </div>
      <Medallas A={A} b={b} me={me} />
      <div className="panel rules">
        <h3>¿Cómo se puntúa?</h3>
        <p>En cada juego: 1º 30 · 2º 20 · 3º 15 · 4º 12 · 5º 10 · 6º 9 · 7º 8 … hasta 1 punto.</p>
        <p>Casi todos los días hay 2 juegos y cada uno puntúa por separado.</p>
        <p>+2 por cada juego jugado · Trivial diario de 3 preguntas: +2 por acierto · si no juegas, 0.</p>
        <p>Cuenta tu mejor intento de los 2. La partida de prueba no cuenta.</p>
        {b.bonuses.length > 0 && <><h3>Puntos extra</h3>{b.bonuses.map((x, i) => <p key={i}>{x.name}: {x.points > 0 ? '+' : ''}{x.points} · {x.reason}</p>)}</>}
      </div>
    </div>
  )
}
