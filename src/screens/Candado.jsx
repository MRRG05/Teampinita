import { useEffect, useState } from 'react'
import { Titulo } from '../games/portada'
import { fmtLeft } from '../util'
import { fanfarria } from '../fanfarria'
import { faceSrc } from '../caras'
import { notify } from '../ui'
import { art, bgOf, DayCoverFull, tintOf } from './Portada'

// Lo que aún no se puede jugar: silueta, pista y cuenta atrás. No dice nunca de quién es el día.
const PISTAS = {
  bombero: 'Dicen que es más fuerte que el vinagre. Y esta noche hay fuego en el bosque…',
  memoria: 'Huele a turrón, a villancico… y un poco a jarabe para la tos.',
  paritorio: 'Va a ser una guardia muy larga. Y alguien va a llorar.',
  equipaje: 'Abróchense los cinturones: se ha perdido algo a diez mil metros de altura.',
  amor: 'Una carta, un bigote y mucho amour.',
  psico: 'Afila el lápiz y no te fíes de lo que lees.',
  plaza: 'Dos amigos, muchos apuntes y un castillo al final del camino.',
  leo: 'Es muy pequeño, pero ya manda más que un capitán.',
  jefe: 'Este examen no se aprueba copiando.',
  portero: 'Alguien nos ha echado a todos. Sin querer. Dice.',
  mario: 'Un cuaderno, un pub y una corneta a las siete de la mañana.',
  embolio: 'Alguien quiere quedarse con los regalos del podio…',
  malo: 'Dos ojos rojos, una capucha… y los regalos del podio.',
  cabalgata: 'Esta noche conviene salir con paraguas. Y no va a llover.',
  racha: 'Todos los días. Sin fallar ni uno.',
  mabel: 'Shhh… que hay alguien durmiendo y son las tantas.',
  arbol: 'Hace falta mucho arte para que esto no se caiga.', uvas: 'Doce oportunidades. Una detrás de otra.',
  jamon: 'Tiene pata negra, no muerde y va a durar muy poco.',
  laberinto: 'Dos ciudades, muchas esquinas y una discusión que no se acaba nunca.',
  dosis: 'Ni mucho ni poco: lo justo.', paula: 'Silence, please!',
}
export const pista = (k) => PISTAS[k] || 'Ni los elfos saben lo que hay detrás.'

export function Silueta({ k }) {
  const src = art(`${k}-gente`)
  return src ? <img className="lk-sil" src={src} alt="" draggable={false} /> : <div className="lk-gift">🎁</div>
}
const two = (n) => String(n).padStart(2, '0')
export function Reloj({ ms }) {
  const s = Math.max(0, Math.ceil(ms / 1000)), parts = [[Math.floor(s / 3600), 'horas'], [Math.floor(s / 60) % 60, 'min'], [s % 60, 'seg']]
  return <div className={`lk-clock ${s <= 600 ? 'hot' : ''}`} role="timer">{parts.map(([v, l]) => <div key={l}><b key={v}>{two(v)}</b><small>{l}</small></div>)}</div>
}

// Antes de que empiece la liga: el primer juego, bloqueado, ocupa toda la pestaña "Hoy"
export function LockScreen({ next, now }) {
  const [t1, t2] = tintOf(next.k)
  return (
    <div className="dc lk" style={{ '--t1': t1, '--t2': t2 }}>
      <img className="dc-bg" src={bgOf(next.k)} alt="" draggable={false} />
      <div className="sc-snow" /><div className="sc-snow s2" /><div className="lk-dark" />
      <div className="dc-head">
        <span className="dc-kick">🔒 {next.first ? 'El primer juego' : 'El próximo juego'}</span>
        <Titulo text="¿De quién será el día?" />
      </div>
      <div className="dc-stage"><div className="cv-rays" /><Silueta k={next.k} /><span className="lk-q">?</span></div>
      <div className="dc-foot">
        <p className="lk-clue"><small>Una pista</small>{pista(next.k)}</p>
        <div className="lk-open">Se abre en</div>
        <Reloj ms={new Date(next.opens_at) - now} />
      </div>
    </div>
  )
}

// Durante la liga: el juego de mañana, al final de "Hoy"
export function TomorrowCard({ next, now }) {
  const [t1, t2] = tintOf(next.k)
  return (
    <div className="tm" style={{ '--t1': t1, '--t2': t2 }}>
      <img className="dc-bg" src={bgOf(next.k)} alt="" draggable={false} /><div className="lk-dark" />
      <div className="tm-pic"><Silueta k={next.k} /></div>
      <div className="tm-txt"><span className="dc-kick">🔒 Próximo día</span><p>{pista(next.k)}</p><small>Se abre en <b>{fmtLeft(new Date(next.opens_at) - now)}</b></small></div>
    </div>
  )
}

// Los últimos 10 segundos, a pantalla completa. Se queda en 0 hasta que el servidor entrega el día nuevo.
export function FinalCountdown({ next, left }) {
  const n = Math.max(0, Math.ceil(left / 1000)), [t1, t2] = tintOf(next.k)
  useEffect(() => { if (n > 0) fanfarria.latido(n) }, [n])
  return (
    <div className="fc" style={{ '--t1': t1, '--t2': t2, '--k': (10 - n) / 10 }} role="dialog" aria-label="Cuenta atrás">
      <img className="dc-bg" src={bgOf(next.k)} alt="" /><div className="lk-dark" />
      <div className="fc-shake" key={`s${n}`}><div className="cv-rays" /><Silueta k={next.k} /></div>
      <b className="fc-n" key={n}>{n || ''}</b>
      {n === 0 && <div className="fc-white" />}
    </div>
  )
}

// Reloj del servidor: devuelve el "ahora" corregido y se actualiza cada segundo (más fino en los últimos 12 s)
export function useServerNow(offset, target) {
  const [now, setNow] = useState(() => Date.now() + offset)
  useEffect(() => {
    let tm
    const tick = () => { const n = Date.now() + offset; setNow(n); tm = setTimeout(tick, target && target - n < 12000 && target - n > -3000 ? 200 : 1000 - (n % 1000) + 5) }
    tick()
    return () => clearTimeout(tm)
  }, [offset, target])
  return now
}

// "Adivina de quién es": eliges a alguien y tu apuesta sale en el muro. Una por día.
export function Apuesta({ A, next, people, goWall }) {
  const KEY = 'tp_bet'
  const saved = () => { try { const b = JSON.parse(localStorage.getItem(KEY)); return b?.day === next.day ? b.who : null } catch { return null } }
  const [mine, setMine] = useState(saved)
  const [pick, setPick] = useState(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => { setMine(saved()); setPick(null) }, [next.day])
  async function send() {
    setBusy(true)
    try {
      await A.post(`🔮 Mi apuesta: ${next.first ? 'el primer día' : 'el próximo día'} es de ${pick}`)
      localStorage.setItem(KEY, JSON.stringify({ day: next.day, who: pick })); setMine(pick)
    } catch (e) { notify(e.message) } finally { setBusy(false) }
  }
  if (mine) return <div className="panel bet done"><b>🔮 Has apostado por {mine}</b><button className="btn small" onClick={goWall}>Ver apuestas en el muro</button></div>
  return (
    <div className="panel bet">
      <h3>🔮 ¿De quién es {next.first ? 'el primer día' : 'el próximo día'}?</h3>
      <div className="bet-grid">
        {people.map(({ name, emoji }) => (
          <button key={name} className={pick === name ? 'sel' : ''} aria-pressed={pick === name} onClick={() => setPick(name)}>
            {faceSrc(name) ? <img src={faceSrc(name, pick === name ? 'happy' : 'idle')} alt="" draggable={false} /> : <span>{emoji}</span>}{name.split(' ')[0]}
          </button>
        ))}
      </div>
      <button className="btn primary big" disabled={!pick || busy} onClick={send}>{pick ? `Apostar por ${pick.split(' ')[0]}` : 'Elige a alguien'}</button>
      <p className="hint">Sale en el muro con tu nombre. Una apuesta por día y sin puntos: es por la gloria.</p>
    </div>
  )
}

// Ensayo de la apertura sin esperar a la hora: /?ensayo=bombero&de=Antonio&juego=Salvar a los renos&seg=15
export function Ensayo({ k, q, G }) {
  const [at] = useState(() => Date.now() + (+q.get('seg') || 15) * 1000)
  const now = useServerNow(0, at), left = at - now
  const next = { day: q.get('dia') || '2026-12-23', opens_at: at, k, first: true }
  if (left < -400) return <DayCoverFull today={{ day: next.day, counts: true, game_key: k, honoree: q.get('de'), title: q.get('juego') }} me={{ name: q.get('yo') }} G={G} onClose={() => { location.href = '/' }} />
  return <div className="app"><main style={{ paddingTop: 12 }}><LockScreen next={next} now={now} /></main>{left <= 10000 && <FinalCountdown next={next} left={left} />}</div>
}
