import { useCallback, useEffect, useState } from 'react'
import { Titulo } from '../games/portada'
import { Avatar, faceSrc } from '../caras'
import { listNames } from '../liga'
import { ask, notify } from '../ui'
import { fmtDay, fmtLeft, fmtMsgTime } from '../util'
import './mision.css'

// Misiones secretas: cada día el malo recluta a uno del grupo (el topo) y los demás intentan pillarlo en el muro.
// Todo el mundo recibe el mismo sobre, con la misma pinta por fuera: ver a alguien abrirlo no dice nada de quién es el topo.
const SEEN = 'tp_sobre_seen' // último día cuyo sobre se ha abierto en este móvil
const FILE = 'tp_expediente_seen' // último expediente (día cerrado) que se ha visto
const short = (n) => n.split(' ')[0]

// Si las misiones no están activadas (o el servidor aún no las conoce), data se queda en null y no sale nada.
export function useMision(A, ms = 0) {
  const [data, setData] = useState(null)
  const load = useCallback(() => A.mission().then((d) => setData(d?.on ? d : null)).catch(() => {}), [A])
  useEffect(() => {
    load()
    if (!ms) return
    const i = setInterval(() => document.visibilityState === 'visible' && load(), ms)
    return () => clearInterval(i)
  }, [load, ms])
  return [data, load]
}

// Lo pillan si es (o empata como) la persona más señalada, con al menos dos dedos apuntándole
export function pillado(x) {
  const n = x.votes.find((v) => v.name === x.who)?.n || 0
  return n >= 2 && x.votes.every((v) => v.n <= n)
}

const Ojos = ({ size = 92 }) => (
  <svg className="ms-ojos" width={size} height={size * 0.42} viewBox="0 0 100 42" aria-hidden="true">
    <defs><radialGradient id="msg"><stop offset="0" stopColor="#ff2a1f" stopOpacity=".75" /><stop offset="1" stopColor="#ff2a1f" stopOpacity="0" /></radialGradient></defs>
    <ellipse cx="50" cy="21" rx="50" ry="21" fill="url(#msg)" />
    <g className="ms-blink"><path d="M10 11Q30 15 43 27Q24 33 10 11Z" fill="#ff4a32" /><path d="M90 11Q70 15 57 27Q76 33 90 11Z" fill="#ff4a32" /><ellipse cx="29" cy="21" rx="2.4" ry="5" fill="#ffe9a8" /><ellipse cx="71" cy="21" rx="2.4" ry="5" fill="#ffe9a8" /></g>
  </svg>
)
const Sobre = ({ open }) => (
  <svg className={`ms-sobre ${open ? 'open' : ''}`} viewBox="0 0 220 160" aria-hidden="true">
    <rect x="6" y="22" width="208" height="132" rx="10" fill="#1c1830" stroke="#4b4370" strokeWidth="3" />
    <path d="M8 150L92 84M212 150L128 84" stroke="#4b4370" strokeWidth="3" fill="none" />
    <g className="ms-flap"><path d="M8 26Q10 22 16 22H204Q210 22 212 26L120 101Q110 108 100 101Z" fill="#272141" stroke="#4b4370" strokeWidth="3" /></g>
    <g className="ms-seal"><path d="M110 70c8-4 13 1 18 4s11 6 9 14 3 11-1 18-11 5-16 10-13 3-19 0-12-3-15-10-5-11-2-18 0-13 7-16 11-4 19-2z" fill="#c4122e" stroke="#7d0a1d" strokeWidth="3" /><path d="M96 88q8 1 13 7q-9 3-13-7zM126 88q-8 1-13 7q9 3 13-7z" fill="#ffd9a0" /></g>
  </svg>
)

// El sobre en "Hoy" (full) y la tira de encima del muro
export function MisionCard({ A, me, data, reload, bar = false, now = Date.now() }) {
  const [open, setOpen] = useState(false)
  const [, redraw] = useState(0)
  if (!data || (!data.today && !data.past.length)) return null
  const t = data.today, last = data.past[0]
  const sealed = t && localStorage.getItem(SEEN) !== t.day
  const news = last && localStorage.getItem(FILE) !== last.day
  const close = () => { setOpen(false); redraw((n) => n + 1); reload() }
  return (
    <>
      <button className={`ms-card ${bar ? 'bar' : ''} ${sealed || news ? 'new' : ''}`} onClick={() => setOpen(true)}>
        {bar ? <Ojos size={52} /> : <Sobre />}
        <span>
          <b>{!t ? 'Expedientes del topo' : bar ? 'Hay un topo aquí' : sealed ? 'Ha llegado un sobre para ti' : 'Tu sobre secreto de hoy'}</b>
          <small>{news ? 'Y ya se sabe quién era el topo de ayer.' : !t ? 'Quién era cada día y quién lo pilló.' : t.acted ? '😈 Ya ha actuado: su jugada está en el muro.' : bar ? 'Aún no ha cumplido su misión. Atentos…' : sealed ? 'Sin remite. Ábrelo cuando no mire nadie.' : 'Tócalo cuando no mire nadie.'}</small>
        </span>
        <i>{bar && t ? '¿Quién es?' : 'Abrir'}</i>
      </button>
      {open && <Mision A={A} me={me} data={data} reload={reload} onClose={close} now={now} />}
    </>
  )
}

function Mision({ A, me, data, reload, onClose, now }) {
  const t = data.today
  // primero el expediente de ayer si no se ha visto, después el sobre de hoy
  const [page, setPage] = useState(() => (data.past[0] && localStorage.getItem(FILE) !== data.past[0].day ? 'ayer' : t ? 'hoy' : 'archivo'))
  const [sealed, setSealed] = useState(() => !!t && localStorage.getItem(SEEN) !== t.day)
  const [tear, setTear] = useState(false)
  useEffect(() => { if (page === 'ayer') localStorage.setItem(FILE, data.past[0].day) }, [page])
  useEffect(() => { const k = (e) => e.key === 'Escape' && onClose(); addEventListener('keydown', k); return () => removeEventListener('keydown', k) }, [])
  const rip = () => { if (tear) return; setTear(true); setTimeout(() => { localStorage.setItem(SEEN, t.day); setSealed(false) }, 900) }
  const act = async (fn) => { try { await fn(); await reload(); return true } catch (e) { notify(e.message); return false } }
  return (
    <div className="ms" role="dialog" aria-modal="true" aria-label="Sobre secreto">
      <div className="ms-top">
        {page !== 'ayer' && !sealed && t && data.past.length > 0 ? <div className="ms-tabs">{[['hoy', 'Hoy'], ['archivo', 'Expedientes']].map(([k, l]) => <button key={k} className={page === k ? 'on' : ''} onClick={() => setPage(k)}>{l}</button>)}</div> : <span />}
        <button className="ms-x" onClick={onClose}>Cerrar</button>
      </div>
      <div className="ms-body" key={page + sealed}>
        {page === 'ayer' && <>
          <Expediente x={data.past[0]} me={me} big />
          <button className="ms-go" onClick={() => setPage(t ? 'hoy' : 'archivo')}>{t ? (sealed ? 'Ver el sobre de hoy' : 'Volver a lo de hoy') : 'Ver todos los expedientes'}</button>
        </>}
        {page === 'archivo' && <Archivo past={data.past} me={me} />}
        {page === 'hoy' && sealed && <div className={`ms-closed ${tear ? 'tear' : ''}`}>
          <Ojos size={150} />
          <Dice>Chis. Que no te vean la pantalla.</Dice>
          <button className="ms-env" onClick={rip} aria-label="Romper el sello"><Sobre open={tear} /></button>
          <button className="ms-go" disabled={tear} onClick={rip}>Romper el sello</button>
          <p className="ms-note">Todos reciben un sobre igual. Solo en uno hay una misión.</p>
        </div>}
        {page === 'hoy' && !sealed && (t.topo ? <Topo A={A} t={t} act={act} now={now} /> : <Detective A={A} me={me} t={t} people={data.people} act={act} now={now} />)}
      </div>
    </div>
  )
}

const Dice = ({ children }) => <div className="ms-dice"><b>???</b><p>{children}</p></div>

function Topo({ A, t, act, now }) {
  const [msgs, setMsgs] = useState(null) // lista de mensajes para elegir la prueba
  const [busy, setBusy] = useState(false)
  const pick = async () => {
    setBusy(true)
    try {
      const day = (ts) => new Date(ts).toLocaleDateString('sv-SE', { timeZone: 'Europe/Madrid' })
      setMsgs((await A.messages()).filter((m) => day(m.created_at) === t.day && (t.proof === 'any' || m.mine)).reverse())
    } catch (e) { notify(e.message) } finally { setBusy(false) }
  }
  const done = async (id) => { setBusy(true); if (await act(() => A.missionDone(id))) setMsgs(null); setBusy(false) }
  const swap = async () => { if (await ask('¿Cambiar esta misión por otra? Solo se puede una vez.', { ok: 'Cambiar' })) act(() => A.missionSwap()) }
  if (msgs) return (
    <>
      <h2 className="ms-h">¿Con qué mensaje la has cumplido?</h2>
      <p className="ms-note">Al elegirlo, el grupo sabrá que el topo ya ha actuado, pero no quién es ni con qué mensaje. Eso se ve a medianoche.</p>
      <div className="ms-msgs">{msgs.map((m) => <button key={m.id} disabled={busy} onClick={() => done(m.id)}><small>{t.proof === 'any' ? `${m.mine ? 'Tú' : m.name} · ` : ''}{fmtMsgTime(m.created_at)}</small>{m.body}</button>)}</div>
      {!msgs.length && <p className="ms-empty">{t.proof === 'any' ? 'Hoy nadie ha escrito todavía en el muro.' : 'Hoy aún no has escrito nada en el muro.'}</p>}
      <button className="ms-go alt" onClick={() => setMsgs(null)}>Volver</button>
    </>
  )
  return (
    <>
      <Ojos size={110} />
      <Dice>Hoy trabajas para mí. Ni una palabra a nadie.</Dice>
      <div className="ms-paper">
        <span className="ms-stamp">Alto secreto</span>
        <small>Tu misión en el muro</small>
        <p>{t.text}</p>
        {t.acted && <em>¡Cumplida!</em>}
      </div>
      <div className="ms-facts">
        <div><b>{t.suspected}</b><span>{t.suspected === 1 ? 'persona te señala' : 'personas te señalan'}</span></div>
        <div><b>{fmtLeft(new Date(t.closes_at) - now)}</b><span>para que se sepa todo</span></div>
      </div>
      {t.acted
        ? <><p className="ms-note light">Ahora disimula: hasta medianoche pueden seguir señalándote.</p><button className="ms-link" disabled={busy} onClick={() => done(null)}>Me he equivocado, aún no la he cumplido</button></>
        : <><button className="ms-go" disabled={busy} onClick={pick}>Ya la he cumplido</button>{t.can_swap && <button className="ms-link" onClick={swap}>No me va, dame otra</button>}</>}
    </>
  )
}

function Detective({ A, me, t, people, act, now }) {
  const [sel, setSel] = useState(null)
  const [busy, setBusy] = useState(false)
  const mine = people.find((p) => p.id === t.vote), cur = sel ?? t.vote
  const who = people.find((p) => p.id === cur)
  const send = async () => { setBusy(true); if (await act(() => A.missionVote(cur))) setSel(null); setBusy(false) }
  return (
    <>
      <Ojos size={110} />
      <Dice>Hoy no trabajas para mí. Otra persona del grupo, sí.</Dice>
      <p className="ms-note light">{t.acted ? <><b>El topo ya ha actuado.</b> Repasa el muro: uno de los mensajes de hoy es cosa suya.</> : 'El topo tiene que hacer algo raro en el muro antes de medianoche. ¿Quién es?'}</p>
      <div className="ms-grid">
        {people.map((p) => (
          <button key={p.id} className={`${cur === p.id ? 'sel' : ''} ${t.vote === p.id ? 'voted' : ''}`} aria-pressed={cur === p.id} onClick={() => setSel(p.id)}>
            {faceSrc(p.name) ? <img src={faceSrc(p.name)} alt="" draggable={false} /> : <span>{p.emoji}</span>}{short(p.name)}
          </button>
        ))}
      </div>
      {me.tester ? <p className="ms-note">En Modo pruebas se ve, pero no se puede señalar.</p>
        : <button className="ms-go" disabled={busy || !cur || cur === t.vote} onClick={send}>{!who ? 'Elige a alguien' : cur === t.vote ? `Has señalado a ${short(who.name)}` : `Señalar a ${short(who.name)}`}</button>}
      <p className="ms-note">{mine ? 'Puedes cambiar de idea hasta medianoche.' : 'Es secreto y puedes cambiarlo hasta medianoche.'} No da puntos en la liga: es por la gloria. Quedan {fmtLeft(new Date(t.closes_at) - now)}.</p>
    </>
  )
}

function Expediente({ x, me, big = false }) {
  const got = pillado(x), total = x.votes.reduce((a, v) => a + v.n, 0), me1 = x.who === me.name
  const verdict = !x.done ? ['No la cumplió', 'gris'] : got ? ['¡Pillado!', 'rojo'] : ['Se escapó', 'verde']
  if (x.done && got && !big) verdict[0] = 'Pillado'
  const others = x.votes.filter((v) => v.name !== x.who).slice(0, 3)
  return (
    <div className={`ms-exp ${big ? 'big' : ''}`}>
      {big && <><p className="ms-kick">Expediente del {fmtDay(x.day).toLowerCase()}</p><p className="ms-pre">El topo era…</p></>}
      <div className="ms-exp-head">
        {big ? (faceSrc(x.who) ? <img className="ms-face" src={faceSrc(x.who, got ? 'idle' : 'happy')} alt="" /> : <span className="ms-face emo">{x.emoji}</span>) : <Avatar name={x.who} emoji={x.emoji} size={44} mood={got ? 'idle' : 'happy'} />}
        {big ? <Titulo text={short(x.who)} /> : <div><small>{fmtDay(x.day)}</small><b>{x.who}</b></div>}
        <span className={`ms-verdict ${verdict[1]}`}>{verdict[0]}</span>
      </div>
      <div className="ms-paper sm">
        <small>Su misión</small><p>{x.text}</p>
        {x.message && <blockquote><small>{x.message.name}</small>{x.message.body}</blockquote>}
      </div>
      <p className="ms-res">
        {x.hits.length ? <>🔎 {x.hits.length === 1 ? 'Lo vio venir' : 'Lo vieron venir'}: <b>{listNames(x.hits.map((n) => (n === me.name ? 'tú' : short(n))))}</b>.</> : total ? '🔎 Nadie dio con el topo.' : '🔎 Nadie señaló a nadie.'}
        {others.length > 0 && <> Se llevaron las culpas: {listNames(others.map((v) => `${v.name === me.name ? 'tú' : short(v.name)} (${v.n})`))}.</>}
        {me1 && big && <> El malo está {x.done && !got ? 'orgullosísimo de ti' : 'buscando a otra persona'}.</>}
      </p>
    </div>
  )
}

function Archivo({ past, me }) {
  const hits = {}
  past.forEach((x) => x.hits.forEach((n) => { hits[n] = (hits[n] || 0) + 1 }))
  const top = Object.entries(hits).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'es')).slice(0, 5)
  return (
    <>
      {top.length > 0 && <div className="ms-top5"><h2 className="ms-h">Mejores detectives</h2>{top.map(([n, c]) => <div key={n} className={n === me.name ? 'me' : ''}><Avatar name={n} emoji="🔎" size={34} mood="happy" /><b>{n}</b><span>{c} {c === 1 ? 'topo' : 'topos'}</span></div>)}</div>}
      <h2 className="ms-h">Expedientes</h2>
      {past.map((x) => <Expediente key={x.day} x={x} me={me} />)}
    </>
  )
}

// Ensayo con datos inventados, sin guardar nada: /?mision=1
export function MisionDemo() {
  const names = ['Alvarito', 'Andrea Zapico', 'Antonio', 'Camille', 'Carmen', 'Claudia', 'Cristi', 'Esther', 'Mabel', 'Mario', 'Michel', 'Pablo', 'Paula']
  const [topo, setTopo] = useState(true)
  const [st, setSt] = useState({ message_id: null, vote: null, swapped: false })
  const [run, setRun] = useState(0)
  const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Madrid' })
  const [closes] = useState(() => new Date(Date.now() + 5 * 3600e3 + 12 * 60e3).toISOString())
  const text = st.swapped ? 'Pide la receta de algo que claramente no existe, y ponte pesado hasta que alguien conteste.' : 'Despídete del muro como si te embarcaras para América, y vuelve a los cinco minutos.'
  const past = [
    { day: '2026-12-24', who: 'Mabel', emoji: '💊', text: 'Saluda al grupo como si llevaras diez años sin verlo.', done: true, message: { name: 'Mabel', body: '¡Pero bueno! ¡Cuánto tiempo! Estáis todos igualitos, qué barbaridad 😭' }, votes: [{ name: 'Mabel', n: 4 }, { name: 'Antonio', n: 3 }, { name: 'Claudia', n: 1 }], hits: ['Pablo', 'Miguel', 'Esther', 'Paula'] },
  ]
  const data = { on: true, people: names.map((name, i) => ({ id: i + 2, name, emoji: '🎄' })), past,
    today: topo ? { day: today, closes_at: closes, topo: true, text, proof: 'mine', acted: !!st.message_id, message_id: st.message_id, can_swap: !st.swapped && !st.message_id, suspected: 3 }
      : { day: today, closes_at: closes, topo: false, acted: true, vote: st.vote } }
  const put = (o) => { setSt((s) => ({ ...s, ...o })); return Promise.resolve() }
  const now = new Date().toISOString()
  const A = { missionDone: (id) => put({ message_id: id }), missionSwap: () => put({ swapped: true }), missionVote: (id) => put({ vote: id }),
    messages: () => Promise.resolve([{ id: 1, name: 'Miguel', mine: true, created_at: now, body: '¿Quién se viene luego a por churros?' }, { id: 2, name: 'Miguel', mine: true, created_at: now, body: 'Bueno, familia. Ha sido un honor. El barco sale en diez minutos. Cuidad del belén.' }]) }
  const as = (v) => { [SEEN, FILE].forEach((k) => localStorage.removeItem(k)); setTopo(v); setSt({ message_id: null, vote: null, swapped: false }); setRun(run + 1) }
  return (
    <div className="app"><main style={{ paddingTop: 16 }}>
      <div className="panel"><h3>Ensayo de las misiones secretas</h3><p className="hint">Datos inventados: no se guarda nada. Elige cómo quieres verlo y abre el sobre.</p>
        <div className="row"><button className={`btn ${topo ? 'primary' : ''}`} onClick={() => as(true)}>Soy el topo</button><button className={`btn ${topo ? '' : 'primary'}`} onClick={() => as(false)}>No soy el topo</button></div></div>
      <p className="ms-demo">Así sale en «Hoy»</p>
      <MisionCard key={`a${run}`} A={A} me={{ name: 'Miguel' }} data={data} reload={() => Promise.resolve()} />
      <p className="ms-demo">Y encima del muro</p>
      <MisionCard key={`b${run}`} bar A={A} me={{ name: 'Miguel' }} data={data} reload={() => Promise.resolve()} />
    </main></div>
  )
}
