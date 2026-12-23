import { useCallback, useEffect, useRef, useState } from 'react'
import { Titulo } from '../games/portada'
import { Avatar, faceSrc } from '../caras'
import { fanfarria } from '../fanfarria'
import { ask, notify, useOcupado } from '../ui'
import { fmtDay, fmtLeft, fmtTime, MEDALS } from '../util'
import { Pin } from './CasinoHoy'
import './frase.css'

// La frase del día: se completa hasta que cierran los juegos, se vota sin nombres en la hora de hype y los autores salen en la gala.
const SEEN = 'tp_frase_seen' // último día cuyos autores se han visto en este móvil
const DRAFT = 'tp_frase_draft' // lo que se estaba escribiendo, por si se cierra sin guardar
const MAX = 90
const short = (n) => n.split(' ')[0]
const votos = (n) => `${n} ${n === 1 ? 'voto' : 'votos'}`

// Si hoy no hay frase ni la ha habido (o el servidor aún no las conoce), se queda en null y no sale nada.
export function useFrase(A) {
  const [data, setData] = useState(null)
  const load = useCallback(() => A.frase().then((d) => setData(d?.on ? d : null)).catch(() => {}), [A])
  useEffect(() => { load() }, [load])
  return [data, load]
}
// Los autores de ese día, si ya se pueden ver
export const fraseDe = (d, day) => d?.past?.find((x) => x.day === day) || null

// La frase con el hueco: vacío o ya completado
function Texto({ text, body }) {
  const [, a, abre, cierra, b] = text.match(/^(.*?)([«"(¿¡]*)_{3,}([»")?!.,]*)(.*)$/s) || ['', text, '', '', '']
  return <>{a}{body ? <>{abre}<mark>{body}</mark>{cierra}</> : <span className="fr-hueco">{abre}<u role="img" aria-label="hueco" />{cierra}</span>}{b}</>
}

const LUZ = ['#ff5a4d', '#ffc93c', '#5fd38d', '#58b7ff', '#ff8ad1']
const Luces = () => (
  <svg className="fr-luces" viewBox="0 0 360 40" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
    <path d="M0 4Q45 34 90 8T180 8T270 8T360 4" fill="none" stroke="#0a2b22" strokeWidth="3" />
    {[[18, 15], [46, 22], [74, 16], [108, 5], [136, 1], [162, 3], [198, 14], [226, 17], [252, 13], [288, 4], [316, 1], [342, 2]].map(([x, y], i) => (
      <g key={x} style={{ '--d': `${(i % 5) * 0.35}s` }}><rect x={x - 2.5} y={y} width="5" height="5" rx="1" fill="#0a2b22" /><path d={`M${x} ${y + 4}c6 4 6 12 0 16c-6-4-6-12 0-16z`} fill={LUZ[i % 5]} /></g>
    ))}
  </svg>
)

// La tarjeta en "Hoy" y en la hora de hype
export function FraseCard({ A, me, data, reload, now }) {
  const [open, setOpen] = useState(false)
  const t = data?.today, last = data?.past?.[0]
  // El reloj del móvil puede ir un pelín por delante: se insiste hasta que el servidor abra la votación
  const tarde = !!t && !t.vota && now >= Date.parse(t.close_at)
  useEffect(() => { if (!tarde) return; const i = setInterval(reload, 4000); return () => clearInterval(i) }, [tarde, reload])
  useEffect(() => { setOpen(false) }, [t?.day]) // al cambiar el día entra la gala
  if (!t && !last) return null
  const news = last && localStorage.getItem(SEEN) !== last.day
  const falta = t && (t.vota ? t.max > 0 && !t.votes.length : !t.mine)
  const s = news ? { k: 'La frase de ayer', x: last, go: 'Ver quién' }
    : !t ? { k: 'Las frases de la liga', x: last, body: last.answers[0].body, go: 'Verlas' }
      : !t.vota ? { k: 'La frase del día', x: t, body: t.mine, go: t.mine ? 'Cambiar' : 'Completar' }
        : { k: !t.max ? 'Hoy no hay votación' : falta ? `Vota la mejor: hay ${t.n}` : `Has votado ${t.votes.length} de ${t.max}`, x: t, go: !t.max ? 'Ver' : falta ? 'Votar' : 'Cambiar' }
  return (
    <>
      <button className={`fr-card ${news || falta ? 'new' : ''}`} onClick={() => { reload(); setOpen(true) }}>
        <span><small>{s.k}</small><b><Texto text={s.x.text} body={s.body} /></b></span><i>{s.go}</i>
      </button>
      {open && <Frase A={A} me={me} data={data} reload={reload} now={now} onClose={() => setOpen(false)} />}
    </>
  )
}

function Frase({ A, me, data, reload, now, onClose }) {
  useOcupado(true)
  const t = data.today, [last] = data.past
  const [page, setPage] = useState(() => (last && localStorage.getItem(SEEN) !== last.day ? 'autores' : t ? 'hoy' : 'antes'))
  useEffect(() => { const k = (e) => e.key === 'Escape' && onClose(); addEventListener('keydown', k); return () => removeEventListener('keydown', k) }, [])
  return (
    <div className="fr" role="dialog" aria-modal="true" aria-label="La frase del día">
      <div className="fr-top">
        {page !== 'autores' && t && last ? <div className="fr-tabs">{[['hoy', 'Hoy'], ['antes', 'Anteriores']].map(([k, l]) => <button key={k} className={page === k ? 'on' : ''} onClick={() => setPage(k)}>{l}</button>)}</div> : <span />}
        <button className="fr-x" onClick={onClose}>Cerrar</button>
      </div>
      <Luces />
      {page === 'autores' && <FraseAutores x={last} me={me} onDone={() => (t ? setPage('hoy') : onClose())} done={t ? 'Ver la frase de hoy' : 'Cerrar'} />}
      {page === 'hoy' && (t.vota ? <Votar key="v" A={A} me={me} t={t} reload={reload} now={now} /> : <Escribir key="e" A={A} me={me} t={t} reload={reload} now={now} onClose={onClose} />)}
      {page === 'antes' && <div className="fr-body">{data.past.map((x) => <section key={x.day} className="fr-dia"><small>{fmtDay(x.day)}</small><h2><Texto text={x.text} /></h2><Lista x={x} me={me} /></section>)}</div>}
    </div>
  )
}

function Escribir({ A, me, t, reload, now, onClose }) {
  const [txt, setTxt] = useState(() => { try { const d = JSON.parse(localStorage.getItem(DRAFT)); if (d?.day === t.day) return d.text } catch {} return t.mine || '' })
  const [busy, setBusy] = useState(false)
  const v = txt.replace(/\s+/g, ' ').trim(), left = Date.parse(t.close_at) - now
  const put = (x) => { setTxt(x); localStorage.setItem(DRAFT, JSON.stringify({ day: t.day, text: x })) }
  const save = async (x) => {
    setBusy(true)
    try { await A.saveFrase(x); localStorage.removeItem(DRAFT); if (!x) setTxt(''); await reload(); if (x) onClose() }
    catch (e) { notify(e.message) } finally { setBusy(false) }
  }
  const quitar = async () => { if (await ask('¿Quitas tu frase de hoy?', { ok: 'Quitar' })) save('') }
  return (
    <div className="fr-body">
      <div className="fr-cartel"><p><Texto text={t.text} body={v} /></p></div>
      {me.tester ? <p className="fr-note">En Modo pruebas se ve, pero no se puede escribir.</p> : <>
        <label className="fr-in">
          <textarea rows="2" maxLength={MAX} value={txt} placeholder="Escribe lo que va en el hueco" enterKeyHint="done" onChange={(e) => put(e.target.value.replace(/\n/g, ' '))} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur() } }} />
          <span>{MAX - txt.length}</span>
        </label>
        <button className="fr-go" disabled={busy || !v || v === t.mine || left <= 0} onClick={() => save(v)}>{v && v === t.mine ? 'Ya está guardada' : t.mine ? 'Guardar el cambio' : 'Enviar mi frase'}</button>
        {t.mine && <button className="fr-link" disabled={busy} onClick={quitar}>Quitar mi frase</button>}
      </>}
      <ol className="fr-pasos">
        <li><b>Hasta las {fmtTime(t.close_at)}</b><span>La completas y la cambias las veces que quieras. {t.n > 0 ? `Ya hay ${t.n} ${t.n === 1 ? 'escrita' : 'escritas'}.` : 'Aún no hay ninguna.'} Quedan {fmtLeft(left)}.</span></li>
        <li><b>De {fmtTime(t.close_at)} a {fmtTime(t.reveal_at)}</b><span>Se votan las mejores, sin nombres.</span></li>
        <li><b>En la gala</b><span>Se descubre quién escribió cada una. Con cariño, que se sabe todo.</span></li>
      </ol>
      <p className="fr-note">10 piñitas por escribir y 5 por votar. Las tres más votadas ganan 50, 25 y 10 más. No da puntos en la liga.</p>
    </div>
  )
}

function Votar({ A, me, t, reload, now }) {
  const [sel, setSel] = useState(t.votes)
  const [busy, setBusy] = useState(false)
  const tap = async (id) => {
    if (busy) return
    const next = sel.includes(id) ? sel.filter((x) => x !== id) : t.max === 1 ? [id] : [...sel, id]
    if (next.length > t.max) return notify(`Puedes elegir ${t.max}. Quita antes una de las que tienes.`)
    const old = sel
    setSel(next); setBusy(true)
    try { await A.voteFrase(next); reload() } catch (e) { setSel(old); notify(e.message) } finally { setBusy(false) }
  }
  const left = fmtLeft(Date.parse(t.reveal_at) - now)
  return (
    <div className="fr-body">
      <div className="fr-cartel sm"><p><Texto text={t.text} /></p></div>
      {t.n === 0 ? <p className="fr-note big">Hoy no ha escrito nadie. Mañana hay otra frase.</p>
        : !t.max ? <p className="fr-note big">Con menos de 3 frases no hay votación. En la gala se ve quién ha escrito cada una.</p>
          : <p className="fr-note big">{me.tester ? 'En Modo pruebas se ven, pero no se puede votar.' : sel.length ? <><b>{sel.length} de {t.max}</b> {t.max === 1 ? 'elegida' : 'elegidas'}. Se guarda solo y puedes cambiar hasta las {fmtTime(t.reveal_at)}.</> : t.max === 1 ? 'Toca la que más te guste.' : `Toca tus favoritas: puedes elegir hasta ${t.max}.`}</p>}
      <div className="fr-tiras">
        {t.answers.map((a) => (
          <button key={a.id} className={`fr-tira ${sel.includes(a.id) ? 'on' : ''}`} aria-pressed={sel.includes(a.id)} disabled={a.mine || !t.max || me.tester} onClick={() => tap(a.id)}>
            <span>{a.body}</span>{a.mine ? <small>La tuya</small> : t.max > 0 && !me.tester && <i aria-hidden="true">{sel.includes(a.id) ? '♥' : '♡'}</i>}
          </button>
        ))}
      </div>
      <p className="fr-note">Los autores se descubren en la gala, en {left}. Nadie sabrá qué has votado tú.</p>
    </div>
  )
}

const Lista = ({ x, me }) => (
  <div className="fr-lista">
    {x.answers.map((a) => (
      <div key={a.name} className={a.name === me.name ? 'me' : ''}>
        <Avatar name={a.name} emoji={a.emoji} size={40} mood={a.place && a.place <= 3 ? 'happy' : 'idle'} />
        <span><b>{a.body}</b><small>{a.name}</small></span>
        <em>{a.place && a.place <= 3 ? MEDALS[a.place - 1] : ''} {votos(a.votes)}</em>
      </div>
    ))}
  </div>
)

// Quién escribió cada una: las más votadas, de la tercera a la primera, y luego todas. Sale en la gala y, si uno se la salta, en "Hoy".
export function FraseAutores({ x, me, onDone, done }) {
  const top = x.answers.filter((a) => a.place && a.place <= 3).slice(0, 3)
  const [k, setK] = useState(top.length - 1) // -1: ya se ven todas
  const [open, setOpen] = useState(false)
  const box = useRef(null)
  useEffect(() => { localStorage.setItem(SEEN, x.day) }, [x.day])
  useEffect(() => { box.current?.scrollTo(0, 0) }, [k])
  const cur = top[k]
  const abrir = () => { setOpen(true); fanfarria.tachan(cur.place === 1) }
  const seguir = () => { setOpen(false); setK(k - 1) }
  return (
    <div className="fr-body fr-autores" ref={box}>
      {cur ? <>
        <p className="fr-puesto">{MEDALS[cur.place - 1]} {cur.place === 1 ? 'La frase más votada' : `${cur.place}.ª más votada`}</p>
        <div className="fr-cartel" key={k}><p><Texto text={x.text} body={cur.body} /></p></div>
        <div className={`fr-quien ${open ? 'open' : ''}`} key={`q${k}`}>
          <div>{faceSrc(cur.name) ? <img src={faceSrc(cur.name, 'happy')} alt="" draggable={false} /> : <span>{cur.emoji}</span>}{!open && <b>?</b>}</div>
          {open ? <><Titulo text={short(cur.name)} /><p>{cur.name === me.name ? '¡Es la tuya! · ' : ''}{votos(cur.votes)}</p></> : <p>¿Quién la ha escrito?</p>}
        </div>
        {open ? <button className="fr-go" onClick={seguir}>{k > 0 ? 'Siguiente' : 'Ver todas'}</button> : <button className="fr-go" onClick={abrir}>Descubrir</button>}
        <button className="fr-link" onClick={() => setK(-1)}>Saltar a la lista</button>
      </> : <>
        <h2><Texto text={x.text} /></h2>
        <Lista x={x} me={me} />
        {x.gana > 0 && <p className="fr-gana">Te llevas <Pin n={x.gana} sign /> piñitas</p>}
        <button className="fr-go" onClick={onDone}>{done}</button>
      </>}
    </div>
  )
}

// Ensayo con frases inventadas, sin guardar nada: /?frase=1
export function FraseDemo() {
  const text = 'El peor regalo de amigo invisible de la historia fue ____' // inventada: las de verdad no van en el repositorio
  const [fase, setFase] = useState('escribe')
  const [st, setSt] = useState({ mine: null, votes: [] })
  const [t0] = useState(Date.now)
  const otras = [
    ['Antonio', 'media docena de calcetines, todos del pie izquierdo', 5], ['Mabel', 'un vale por un abrazo, caducado', 4], ['Pablo', 'el mismo que regalé yo el año pasado', 3], ['Esther', 'una vela con olor a lentejas', 3],
    ['Claudia', 'un puzle de mil piezas con novecientas', 1], ['Mario', 'un calendario de 2019', 1], ['Paula', 'una piedra, pero envuelta con cariño', 0],
  ].map(([name, body, votes], i) => ({ id: `a${i}`, name, emoji: '🎄', body, votes }))
  const all = [...otras, ...(st.mine ? [{ id: 'yo', name: 'Miguel', emoji: '🧑‍💻', body: st.mine, votes: 2 }] : [])].map((a) => ({ ...a, votes: a.votes + (st.votes.includes(a.id) ? 1 : 0) })).sort((a, b) => b.votes - a.votes)
  const day = '2026-12-25', at = (m) => new Date(t0 + m * 60000).toISOString()
  const vota = fase === 'vota'
  const today = { day, text, vota, n: all.length, mine: st.mine, votes: st.votes, max: vota ? 3 : null, close_at: at(vota ? -20 : 190), reveal_at: at(vota ? 40 : 250),
    answers: vota ? ['a2', 'a5', 'yo', 'a0', 'a6', 'a3', 'a1', 'a4'].map((id) => all.find((a) => a.id === id)).filter(Boolean).map((a) => ({ id: a.id, body: a.body, mine: a.id === 'yo' })) : null }
  const past = [{ day, text, gana: st.mine ? 15 : 5, answers: all.map((a) => ({ ...a, place: a.votes ? 1 + all.filter((b) => b.votes > a.votes).length : null })) }]
  const A = { saveFrase: async (x) => setSt((s) => ({ ...s, mine: x || null })), voteFrase: async (v) => setSt((s) => ({ ...s, votes: v })) }
  const data = fase === 'gala' ? { on: true, today: null, past } : { on: true, today, past: [] }
  const go = (f) => { localStorage.removeItem(SEEN); localStorage.removeItem(DRAFT); setFase(f) }
  return (
    <div className="app"><main style={{ paddingTop: 'calc(16px + env(safe-area-inset-top))' }}>
      <div className="panel"><h3>Ensayo de la frase del día</h3><p className="hint">Las respuestas son inventadas y no se guarda nada. Elige la hora y toca la tarjeta de abajo.</p>
        <div className="fr-demo">{[['escribe', 'Por el día'], ['vota', 'En el hype'], ['gala', 'En la gala']].map(([k, l]) => <button key={k} className={`btn ${fase === k ? 'primary' : ''}`} onClick={() => go(k)}>{l}</button>)}</div></div>
      <FraseCard key={fase} A={A} me={{ name: 'Miguel' }} data={data} reload={async () => {}} now={Date.now()} />
    </main></div>
  )
}
