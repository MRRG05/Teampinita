import { useEffect, useState } from 'react'
import { Titulo } from '../games/portada'
import { useOcupado } from '../ui'
import { fmtDay, fmtTime } from '../util'
import { pista, Reloj, Silueta } from './Candado'
import { bgOf, tintOf } from './Portada'
import './portadaDia.css'
import './hype.css'

// La hora de hype: la hora que va del cierre a la gala. Los juegos están cerrados, el podio tapado y se calienta el día siguiente.
// frase: la votación de la frase del día. children: lo que sigue abierto a esas horas (apuesta, casino…). parar: true en los últimos segundos, para callar el vídeo.
export function HypeHour({ day, next, now, until, goRanking, parar, frase, children }) {
  const [t1, t2] = tintOf(next?.k)
  const tarde = next && Date.parse(next.opens_at) - until > 60000 // el juego nuevo no sale con la gala, sino más tarde
  return (
    <>
      <div className="dc lk hy" style={{ '--t1': t1, '--t2': t2 }}>
        <img className="dc-bg" src={bgOf(next?.k)} alt="" draggable={false} />
        <div className="sc-snow" /><div className="sc-snow s2" /><div className="lk-dark" />
        <div className="dc-head">
          <span className="dc-kick">🔥 La hora del hype</span>
          <Titulo text={next ? '¿A quién le toca ahora?' : 'Ya no se juega más hoy'} />
        </div>
        <div className="dc-stage"><div className="cv-rays" />{next && <><Silueta k={next.k} /><span className="lk-q">?</span></>}</div>
        <div className="dc-foot">
          {next && <p className="lk-clue"><small>Una pista</small>{pista(next.k)}</p>}
          <div className="lk-open">{next && !tarde ? 'Gala y juego nuevo en' : 'La gala empieza en'}</div>
          <Reloj ms={until - now} />
          {tarde && <p className="lk-clue"><small>Solo esta noche</small>El juego nuevo se abre a las {fmtTime(next.opens_at)}.</p>}
        </div>
      </div>
      {frase}
      <Serie day={day} parar={parar} />
      <button className="panel hy-podio" onClick={goRanking}>
        <Telon />
        <span><b>El podio de hoy está tapado</b><small>Los juegos ya se han cerrado. Los puestos se ven en la gala de las {fmtTime(until)}.</small></span>
      </button>
      {children}
    </>
  )
}

// Cinco cajones con el telón echado
const Telon = () => <span className="hy-telon" aria-hidden="true">{[4, 2, 1, 3, 5].map((n) => <i key={n} className={`t${n}`}>?</i>)}</span>

// El ranking durante la hora de hype
export function RankingTapado({ ms, gala }) {
  return (
    <div className="panel center hy-tapado">
      <h2>🤫 Ranking tapado</h2>
      <Telon />
      <p>Los juegos de hoy ya se han cerrado. Los puestos se destapan en la gala de las {fmtTime(gala)}.</p>
      <Reloj ms={ms} />
    </div>
  )
}

// Los vídeos del malo: public/serie/<día>.mp4 con su carátula .jpg. Si el de hoy no está subido, no sale nada.
// También se puede ver el del día anterior, por si alguien se lo perdió.
const antes = (day) => new Date(Date.parse(`${day}T12:00:00Z`) - 86400000).toISOString().slice(0, 10)
const hay = (day) => fetch(`/serie/${day}.mp4`, { method: 'HEAD' }).then((r) => r.ok && /^video/.test(r.headers.get('content-type') || '')).catch(() => false)
export function Serie({ day, parar }) {
  const [list, setList] = useState([])
  const [sel, setSel] = useState(null)
  const [on, setOn] = useState(false)
  useOcupado(on && !parar)
  useEffect(() => {
    let alive = true
    Promise.all([hay(day), hay(antes(day))]).then(([a, b]) => { if (alive && a) { setList(b ? [day, antes(day)] : [day]); setSel(day) } })
    return () => { alive = false }
  }, [day])
  useEffect(() => { if (parar) setOn(false) }, [parar])
  if (!sel) return null
  return (
    <div className="panel hy-cine">
      <h3>🎬 Se ha colado un vídeo del malo</h3>
      {on && !parar
        ? <video key={sel} src={`/serie/${sel}.mp4`} poster={`/serie/${sel}.jpg`} controls autoPlay playsInline onEnded={() => setOn(false)} />
        : <button className="hy-poster" style={{ backgroundImage: `url(/serie/${sel}.jpg)` }} aria-label={`Ver el vídeo del ${fmtDay(sel)}`} onClick={() => setOn(true)}><span>▶</span><b>{sel === day ? 'El de esta noche' : 'El de anoche'}</b><small>Míralo con sonido</small></button>}
      {list.length > 1 && <button className="btn small" onClick={() => { setOn(false); setSel(sel === day ? list[1] : day) }}>{sel === day ? '¿Te perdiste el de anoche?' : 'Volver al de esta noche'}</button>}
      <p className="hint">Todos los vídeos están en 🕹️ Salón, en el cine.</p>
    </div>
  )
}
