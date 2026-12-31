import { useEffect, useMemo, useRef, useState } from 'react'
import { MEDALS, fmtShort, fmtTime } from '../util'
import { Avatar, Mote, Muneco, faceSrc } from '../caras'
import { moves } from '../liga'
import { Delta } from './Gala'
import Medallas from './Medallas'
import Compartir from './Compartir'
import { libre } from './AnuncioCasino'
import { RankingTapado } from './Hype'
import { useServerNow } from './Candado'
import { cortes, pique } from '../cambios'
import { Movida, Subida, useAdelantos } from './Movida'
import { MarcaComodin, PanelComodines, useComodines } from './ComodinesLiga'
import { Trofeo, TrofeosRanking } from './Trofeos'

// Última actualización que se ha visto moverse en este móvil
const VISTA = { get: () => localStorage.getItem('tp_rk_vista'), set: (k) => localStorage.setItem('tp_rk_vista', k) }

export default function Ranking({ A, me, onGala, trofeos, goWall, pausa }) {
  const comodines = useComodines(A)
  const [b, setB] = useState(() => A.visto?.('get_board') || null)
  const [err, setErr] = useState('')
  const [share, setShare] = useState(false)
  const [view, setView] = useState('puntos')
  const [live, setLive] = useState(() => { const l = A.visto?.('get_live'); return l && { ...l, offset: new Date(l.now) - Date.now() } }) // ranking provisional (get_live); si falla, se queda el de anoche
  const [fresco, setFresco] = useState(false) // ya ha llegado lo de ahora: con lo guardado se pinta, pero no se celebra nada
  const load = () => {
    const t0 = Date.now()
    return Promise.all([A.board(live ? 0 : 60000), A.live().catch(() => null)])
      .then(([x, l]) => {
        if (live?.state === 'tapado' && l?.state !== 'tapado') onGala(x) // estaba esperando con el ranking tapado: primero, la gala
        setB(x); setLive(l && { ...l, offset: new Date(l.now).getTime() - (t0 + Date.now()) / 2 }); setFresco(true)
      }).catch(e => setErr(e.message))
  }
  useEffect(() => { load() }, [])
  // Con la pestaña abierta se actualiza sola a su hora, y al volver a la app
  const now = useServerNow(live?.offset || 0)
  const turn = live && Math.min(...[live.next, live.close_at].filter(Boolean).map(t => new Date(t).getTime())) // próximo cambio
  useEffect(() => {
    if (!turn || !isFinite(turn)) return
    const go = () => { if (document.visibilityState === 'visible' && Date.now() + live.offset > turn) load() }
    const t = setTimeout(go, Math.max(1000, turn - Date.now() - live.offset + 1000 + Math.random() * 1500)) // no todos los móviles a la vez
    document.addEventListener('visibilitychange', go)
    return () => { clearTimeout(t); document.removeEventListener('visibilitychange', go) }
  }, [live])
  // Lo que ha cambiado en la última actualización. La primera vez que se ve, las filas se adelantan a la vista (y a quien ha subido se le celebra).
  const c = useMemo(() => (b && live?.state !== 'tapado' ? cortes(b, live)[0] : null), [b, live])
  const tabla = useRef(null), clave = c?.key
  const [subo, setSubo] = useState(null)
  const [toca, setToca] = useState('')
  useEffect(() => {
    if (!c || !fresco || pausa || view !== 'puntos' || (!A.ensayo && VISTA.get() === clave)) return
    let t
    const ya = () => {
      if (!libre()) { t = setTimeout(ya, 500); return } // hay un anuncio u otra ventana encima: después
      if (!A.ensayo) VISTA.set(clave)
      const yo = c.list.find((p) => p.name === me.name)
      if (yo?.d > 0 && yo.total > 0) setSubo(yo); else setToca(clave)
    }
    ya()
    return () => clearTimeout(t)
  }, [clave, view, pausa, fresco])
  useAdelantos(tabla, c?.list, toca.startsWith(clave) && view === 'puntos' ? toca : '')
  const otra = () => { setToca(`${clave}·${Date.now()}`); tabla.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }) }
  if (err) return <div className="panel err">{err}</div>
  if (!b) return <div className="loading">Cargando…</div>
  const vivo = live?.state === 'vivo', tapado = live?.state === 'tapado'
  const r = vivo ? live.ranking : b.ranking
  const started = vivo || b.revealed_days > 0 // antes de la 1ª jornada no hay medallas ni regalos (iría por orden alfabético)
  // medalla y regalo solo a quien tenga puntos (si no, saldrían por orden alfabético)
  const gift = (p, i) => started && i < 5 && p.total > 0
  const top = r.slice(0, 5).filter((p, i) => gift(p, i))
  const lastDay = b.days[0]
  const mv = vivo ? Object.fromEntries(r.map(p => [p.name, p.move])) : moves(b)
  const sub = <div className="tr-tabs">{[['puntos', '🏆 Puntos'], ['trofeos', '🏅 Trofeos']].map(([k, l]) => <button key={k} className={view === k ? 'on' : ''} aria-pressed={view === k} onClick={() => setView(k)}>{l}</button>)}</div>
  if (view === 'trofeos') return <div>{sub}<TrofeosRanking A={A} all={trofeos} people={r} me={me} /><Medallas A={A} b={b} me={me} /></div>
  return (
    <div>
      {sub}
      {tapado && <RankingTapado ms={new Date(live.next) - now} gala={live.next} />}
      {!tapado && <><div className="panel center">
        <h2>🏆 Ranking</h2>
        {vivo && <div className="rk-vivo"><i />Provisional de las {fmtTime(live.at)}</div>}
        {vivo ? <p className="hint">{live.next ? `Se actualiza otra vez a las ${fmtTime(live.next)}.` : `Era la última pista: a las ${fmtTime(live.close_at)} se tapa y el podio sale en la gala.`}</p>
          : <p className="hint">{b.revealed_days ? `${b.revealed_days} ${b.revealed_days === 1 ? 'jornada contada' : 'jornadas contadas'}${lastDay ? ` · última: ${fmtShort(lastDay.day)}` : ''}` : 'Aún no hay puntos'}{live?.state === 'espera' && live.next ? ` · hoy se actualiza a las ${fmtTime(live.next)}` : ''}</p>}
        {started && (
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
        {b.revealed_days > 0 && top.length > 0 && <div className="rk-btns">
          <button className="btn small" onClick={() => onGala(b)}>🎬 {vivo ? 'La gala de anoche' : 'Ver la gala'}</button>
          <button className="btn small primary" onClick={() => setShare(true)}>📲 {vivo ? 'Mandar el de anoche' : 'Mandar al grupo'}</button>
        </div>}
        {share && <Compartir b={b} onClose={() => setShare(false)} />}
      </div>
      {started && c && <Movida c={c} me={me} onOtra={otra} onPicar={goWall && (() => goWall(pique(c, me)))} />}
      <div className="panel">
        <table className="rank rk-mv">
          {vivo ? <thead><tr><th>#</th><th></th><th className="num">Pts</th><th className="num">Hoy</th><th className="num" title="Juegos de hoy jugados">🎮</th></tr></thead>
            : <thead><tr><th>#</th><th></th><th className="num">Pts</th><th className="num" title="Juegos ganados (1º puesto)">🥇</th><th className="num" title="Días jugados">🎮</th><th className="num" title="Preguntas del trivial acertadas">❓</th></tr></thead>}
          <tbody ref={tabla}>
            {r.map((p, i) => (
              <tr key={p.id} className={`${gift(p, i) ? 'rk-gift' : ''} ${p.id === me.id ? 'me' : ''}`}>
                <td>{!started || !p.total ? '—' : i < 5 ? MEDALS[i] : i + 1}</td>
                <td><div className="rk-who"><Avatar name={p.name} emoji={p.emoji} badge /><span>{p.name}{trofeos?.[p.name]?.wear && <Trofeo t={trofeos[p.name].wear} size={22} label />}{gift(p, i) && ' 🎁'} <MarcaComodin x={comodines} name={p.name} /> <Delta d={started && p.total ? mv[p.name] : 0} /><Mote name={p.name} /></span></div></td>
                <td className="num"><b>{p.total}</b></td>
                {vivo ? <><td className="num">{p.hoy ? `+${p.hoy}` : '—'}</td><td className="num">{p.juegos}/{live.games}</td></>
                  : <><td className="num">{p.wins}</td><td className="num">{p.days_played}</td><td className="num">{p.right_answers}</td></>}
              </tr>
            ))}
          </tbody>
        </table>
        {vivo && <p className="hint">Los puntos de hoy pueden subir o bajar según vayan jugando los demás. El trivial se suma en la gala.</p>}
        <p className="hint">🎁 La liga acaba el 6 de enero y los 5 primeros se llevan regalo. Empate: gana quien tenga más juegos ganados (🥇).</p>
      </div>
      {started && <PanelComodines x={comodines} list={r} me={me} />}</>}
      {subo && <Subida yo={subo} onClose={() => { setSubo(null); setToca(clave) }} />}
      <Medallas A={A} b={b} me={me} />
      <div className="panel rules">
        <h3>¿Cómo se puntúa?</h3>
        <p>En cada juego: 1º 30 · 2º 20 · 3º 15 · 4º 12 · 5º 10 · 6º 9 · 7º 8 … hasta 1 punto.</p>
        <p>Casi todos los días hay 2 juegos y cada uno puntúa por separado.</p>
        <p>+2 por cada juego jugado · Trivial diario, 3 preguntas en 1 minuto: +2 por acierto · si no juegas, 0.</p>
        <p>Se juega hasta las 21:00. El ranking se actualiza a las 12:00, 16:00 y 18:00, y el podio del día se destapa a las 22:00, cuando se abre el día siguiente.</p>
        <p>Cuenta tu mejor intento de los 3. La partida de prueba no cuenta.</p>
        {!comodines && b.comodines?.length > 0 && <><h3>Comodines</h3>{b.comodines.map((x) => <p key={`${x.name}${x.day}${x.title}`}>🃏 {x.name}: +{x.points} · {x.recupera ? 'recupera' : 'mejora'} {x.title}, del {fmtShort(x.day)}</p>)}</>}
        {b.bonuses.length > 0 && <><h3>Puntos extra</h3>{b.bonuses.map((x, i) => <p key={i}>{x.name}: {x.points > 0 ? '+' : ''}{x.points} · {x.reason}</p>)}</>}
      </div>
    </div>
  )
}
