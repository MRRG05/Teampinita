import { useEffect, useMemo, useRef, useState } from 'react'
import { Titulo, MuteBtn } from '../games/portada'
import { musica } from '../games/musica'
import { gameFor } from '../games'
import { Avatar, faceSrc } from '../caras'
import Confeti from '../confeti'
import { fanfarria } from '../fanfarria'
import { comodinesDe, dayPodium, leaguePodium, listNames, moves } from '../liga'
import { fmtDay, MEDALS } from '../util'
import { GalaComodines, deEstaNoche, useComodines } from './ComodinesLiga'
import { FraseAutores, fraseDe } from './Frase'
import './gala.css'

// La gala de cada noche: el podio de la jornada se destapa del 5.º al 1.º y luego se ve cómo queda la liga.
// final=true (al acabar la liga): se destapa el podio de toda la liga, el de los regalos.
const FRASE = {
  5: ['Entra por los pelos, pero entra', '¡Dentro! Aunque sea de refilón'], 4: ['A un pasito de las medallas', 'Se queda a las puertas del bronce'],
  3: ['¡Bronce! Y muy digno', '¡Al cajón!'], 2: ['¡Plata! Qué rabia, ¿eh?', 'Lo ha tenido en la mano…'], 1: ['¡Se lleva la jornada!', '¡Arrasa y se lleva la noche!'],
}
const face = (p, mood) => faceSrc(p.name, mood)
const ORDER = [3, 1, 0, 2, 4] // de izquierda a derecha: 4.º, 2.º, 1.º, 3.º, 5.º

export default function Gala({ A, b, me, final = false, changed = false, onClose }) {
  const day = b.days[0]
  const pod = useMemo(() => (final ? leaguePodium(b) : dayPodium(day)), [b, final])
  const n = pod.length
  const [k, setK] = useState(null) // null = telón; si no, posición (índice) que toca: n-1 … 0
  const [open, setOpen] = useState(false) // ¿ya se ha visto quién es?
  const [page, setPage] = useState('podio')
  const [out, setOut] = useState(false)
  const [frase, setFrase] = useState(null) // la frase de esa jornada, con sus autores: cierra la gala
  useEffect(() => { if (A && !final && day) A.frase().then((d) => setFrase(fraseDe(d, day.day))).catch(() => {}) }, [])
  const comodines = deEstaNoche(useComodines(final ? null : A, 0), day)
  const next = useRef(0)
  useEffect(() => () => { clearTimeout(next.current); musica.stop(0.6) }, [])

  useEffect(() => {
    if (k == null || page !== 'podio') return
    clearTimeout(next.current)
    if (!open) {
      const secs = k === 0 ? 2.6 : k === 1 ? 1.7 : 1.2
      fanfarria.redoble(secs - 0.15)
      next.current = setTimeout(() => setOpen(true), secs * 1000)
    } else {
      fanfarria.tachan(k === 0)
      if (k > 0) next.current = setTimeout(() => { setOpen(false); setK(k - 1) }, 2300)
      else musica.play('joy', 0.9)
    }
    return () => clearTimeout(next.current)
  }, [k, open, page])

  const tap = () => { // un toque adelanta
    if (k == null || page !== 'podio') return
    if (!open) setOpen(true)
    else if (k > 0) { setOpen(false); setK(k - 1) }
  }
  const close = () => { if (!out) { setOut(true); setTimeout(onClose, 300) } }
  const cur = k != null && pod[k]
  const won = open && k === 0
  const mine = cur && cur.name === me.name

  return (
    <div className={`gl ${k != null ? 'on' : ''} ${won ? 'won' : ''} ${out ? 'out' : ''}`} role="dialog" aria-modal="true" onClick={tap}>
      <div className="gl-back" /><div className="gl-spot a" /><div className="gl-spot b" />
      <div className="gl-top"><button className="gl-x" onClick={(e) => { e.stopPropagation(); close() }}>{k == null ? 'Ahora no' : page !== 'podio' ? 'Cerrar' : 'Saltar'}</button><MuteBtn className="cv-mute" /></div>

      {page === 'podio' && k != null && <>
        <div className="gl-main" key={k}>
          <div className="cv-rays" />
          <div className="gl-place">{MEDALS[cur.place - 1]} {cur.place}.º puesto</div>
          <div className={`gl-face ${open ? 'open' : ''}`}>
            {face(cur, 'happy') ? <img src={face(cur, 'happy')} alt="" draggable={false} /> : <span>{cur.emoji}</span>}
            {!open && <b>?</b>}
          </div>
          {open && <div className="gl-who">
            <Titulo text={cur.name} />
            <div className="gl-pts">{cur.total} puntos{final && ' 🎁'}</div>
            <p>{mine ? '¡Eres tú! 🎉' : final && k === 0 ? '¡Gana la liga del Team Piñita!' : final ? '¡Y se lleva regalo!' : FRASE[cur.place][(cur.name.length + cur.total) % 2]}</p>
          </div>}
        </div>
        <div className="gl-pod">
          {ORDER.filter((i) => i < n).map((i) => {
            const shown = i > k || (i === k && open), p = pod[i]
            return <div key={i} className={`gl-col c${i + 1} ${shown ? 'up' : ''} ${i === k ? 'cur' : ''}`}>
              {shown && (face(p, 'idle') ? <img src={face(p, 'happy')} alt="" draggable={false} /> : <span>{p.emoji}</span>)}
              <div><b>{p.place}</b><small>{shown ? p.name.split(' ')[0] : '···'}</small></div>
            </div>
          })}
        </div>
        <div className="gl-foot">{won && <button className="r2-play cv-play" onClick={(e) => { e.stopPropagation(); setPage(comodines.length ? 'comodines' : 'liga') }}><span className="r2-shine" />{final ? 'Ver la clasificación' : comodines.length ? 'Los comodines de hoy' : 'Así queda la liga'}</button>}</div>
        {open && <Confeti key={`c${k}`} power={k === 0 ? 190 : 46} rain={k === 0 ? 6 : 0} y={0.36} />}
        {open && <div className="fc-white" key={`w${k}`} />}
      </>}

      {page === 'comodines' && <GalaComodines gente={comodines} b={b} me={me} onNext={(e) => { e.stopPropagation(); setPage('liga') }} />}
      {page === 'liga' && <League b={b} me={me} final={final} sinComodines={comodines.length > 0} close={close} goFrase={frase && (() => setPage('frase'))} />}
      {page === 'frase' && <div className="fr"><FraseAutores x={frase} me={me} onDone={close} done="Vamos con el juego de hoy" /></div>}

      <div className="gl-curtain l" /><div className="gl-curtain r" />
      {k == null && <div className="gl-intro">
        <span className="dc-kick">{final ? 'Se acabó la liga' : fmtDay(day.day)}</span>
        <Titulo text={changed ? '¡Cambio en el podio!' : final ? 'La gran final' : 'La gala de la noche'} />
        <p>{changed ? 'Alguien ha acabado su partida justo a tiempo y los puestos han cambiado. Este es el podio bueno.' : final ? 'Ya hay podio de la liga. ¿Quién se lleva los regalos?' : `Ya hay resultados. ${n > 1 ? `¿Quién está entre los ${n} primeros?` : '¿Quién ha ganado?'}`}</p>
        <button className="r2-play cv-play" onClick={(e) => { e.stopPropagation(); setK(n - 1) }}><span className="r2-shine" />¡Que empiece!</button>
      </div>}
    </div>
  )
}

function League({ b, me, final, sinComodines, close, goFrase }) {
  const day = b.days[0], mv = moves(b), list = b.ranking
  const at = list.findIndex((p) => p.name === me.name), my = list[at], fifth = list[4]
  const top = list.slice(0, 5).filter((p) => p.total > 0), rows = top.concat(my && !top.includes(my) ? [my] : []), gap = fifth ? fifth.total - (my?.total || 0) : 0
  const best = (slot) => day.results.filter((r) => (slot === 1 ? r.played && r.rank === 1 : r.played2 && r.rank2 === 1)).map((r) => r.name)
  const facts = [1, 2].map((s) => { const key = s === 1 ? day.game_key : day.game2_key, w = key && best(s); return w?.length ? { icon: gameFor(key, s)?.icon, t: s === 1 ? day.title : day.title2, w } : null }).filter(Boolean)
  const comodines = sinComodines ? [] : comodinesDe(b, day) // si ya han tenido su momento, no se repiten
  const full = (day.trivia || []).length ? day.results.filter((r) => r.q_pts === 2 * day.trivia.length).map((r) => r.name) : []
  return (
    <div className="gl-liga">
      <Titulo text={final ? 'Clasificación final' : 'Así queda la liga'} />
      <div className="gl-list">
        {rows.map((p) => { const i = list.indexOf(p), d = mv[p.name] || 0
          return <div key={p.id} className={`${p.name === me.name ? 'me' : ''} ${i > 4 || !p.total ? 'far' : ''}`} style={{ '--i': rows.indexOf(p) }}>
            <b className="pos">{p.total ? `${i + 1}.º` : '—'}</b><Avatar name={p.name} emoji={p.emoji} size={40} mood={i < 5 ? 'happy' : 'idle'} /><span>{p.name}</span><Delta d={d} /><b>{p.total}</b>
          </div> })}
      </div>
      {!final && my && at > 4 && gap > 0 && <p className="gl-me">{my.total ? `Vas ${at + 1}.º, a` : 'Estás a'} {gap} {gap === 1 ? 'punto' : 'puntos'} de la zona de regalo 🎁</p>}
      {!final && my && at >= 0 && at <= 4 && my.total > 0 && <p className="gl-me">Vas {at + 1}.º: ahora mismo te llevas regalo 🎁</p>}
      <div className="gl-facts">
        {facts.map((f) => <p key={f.t}>{f.icon} <b>{listNames(f.w)}</b> {f.w.length > 1 ? 'ganan' : 'gana'} en {f.t}</p>)}
        {full.length > 0 && <p>🧠 Trivial perfecto: <b>{listNames(full)}</b></p>}
        {comodines.map((x) => <p key={`${x.name}${x.day}`}>🃏 Comodín de <b>{x.name}</b>: +{x.points} en {x.title}</p>)}
      </div>
      <button className="r2-play cv-play" onClick={goFrase || close}><span className="r2-shine" />{final ? '¡Feliz año, piñitas!' : goFrase ? '¿Quién escribió cada frase?' : 'Vamos con el juego de hoy'}</button>
    </div>
  )
}
export const Delta = ({ d }) => (d ? <i className={`delta ${d > 0 ? 'up' : 'down'}`}>{d > 0 ? '▲' : '▼'}{Math.abs(d)}</i> : null)
