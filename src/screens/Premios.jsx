import { useEffect, useRef, useState } from 'react'
import { Avatar, Titulo } from '../caras'
import { corto } from '../casino'
import Confeti from '../confeti'
import { fanfarria } from '../fanfarria'
import { sfx } from '../games/sfx'
import { lookDe, useLook } from '../looks'
import { BLOQUES, LARGO, PREGUNTAS, PREMIO, TOTAL, borrador, entera, guardaBorrador } from '../premios'
import { ESTATUILLA } from '../premiosArt'
import { notify, useAtras, useOcupado } from '../ui'
import { Pin } from './CasinoHoy'
import './premios.css'

const cuando = (h) => `${new Date(h).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', timeZone: 'Europe/Madrid' })} a las ${new Date(h).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Madrid' })}`

// Premios Team Piñita 2026: una pregunta por pantalla. Cada respuesta se guarda al pasar a la siguiente, y lo que está a medias, en el móvil
export default function Premios({ A, me, onClose, onWear }) {
  const [x, setX] = useState(null)
  const [err, setErr] = useState('')
  const [b, setB] = useState(() => borrador(me.id)) // lo escrito que aún no ha llegado al servidor: { número: respuesta }
  const [en, setEn] = useState(null) // 'intro', un número de pregunta, 'lista' o 'fin'
  const [busy, setBusy] = useState(false)
  const [falta, setFalta] = useState(false) // ha querido seguir sin acabar esta
  const [premio, setPremio] = useState(null) // lo que acaba de caer
  const arriba = useRef(null)
  const load = () => A.premiosVer().then((r) => { setX(r); setErr('') }).catch((e) => setErr(e.message))
  useEffect(() => { load() }, [])
  useEffect(() => { arriba.current?.scrollIntoView({ block: 'start' }); setFalta(false) }, [en])
  const de = (n) => b[n] || x?.resp[n]
  const lista = x?.on ? PREGUNTAS.filter((p) => entera(p, x.resp[p.n])) : []
  const faltan = PREGUNTAS.filter((p) => !lista.includes(p))
  const p = typeof en === 'number' ? PREGUNTAS[en - 1] : null
  useOcupado(!!p || busy || !!premio)
  const primera = () => (faltan[0] ? faltan[0].n : 'fin')
  useEffect(() => { if (x?.on && en == null) setEn(x.fin ? 'fin' : !lista.length && !Object.keys(b).length ? 'intro' : primera()) }, [x])
  const atras = () => (en === 'lista' ? setEn(x.fin ? 'fin' : primera()) : typeof en === 'number' && en > 1 ? ve(en - 1) : onClose())
  useAtras(!!x?.on, atras)

  if (err && !x) return <div className="panel err">{err} <button className="btn" onClick={load}>Reintentar</button></div>
  if (!x) return <div className="loading">Cargando…</div>
  if (!x.on) return <div className="panel center"><p>Los premios están cerrados ahora mismo.</p><button className="btn" onClick={onClose}>Volver</button></div>
  if (en == null) return null

  const pon = (n, r) => { const y = { ...b, [n]: r }; setB(y); guardaBorrador(me.id, y); setFalta(false) }
  // Manda la respuesta si ha cambiado y está entera. Devuelve si se puede seguir
  async function guarda(q) {
    const r = b[q.n]
    if (!r) return entera(q, x.resp[q.n])
    if (!entera(q, r)) return false
    setBusy(true)
    try {
      await A.premiosGuardar(q.n, r)
      setX((v) => ({ ...v, resp: { ...v.resp, [q.n]: r } }))
      setB((v) => { const { [q.n]: _, ...y } = v; guardaBorrador(me.id, y); return y })
      return true
    } catch (e) { notify(e.code === 'P0001' ? e.message : 'No hay conexión. Lo que has escrito está guardado en este móvil: vuelve a darle en un momento.'); return null } finally { setBusy(false) }
  }
  async function ve(a) { // ir a otra pantalla guardando lo que esté acabado
    if (p && b[p.n] && entera(p, b[p.n]) && (await guarda(p)) == null) return
    setEn(a)
  }
  async function sigue() {
    const ok = await guarda(p)
    if (ok === false) return setFalta(true)
    if (!ok) return
    sfx.tap()
    const resto = faltan.filter((f) => f.n !== p.n)
    setEn(!resto.length ? 'fin' : (x.fin || p.n < TOTAL ? p.n + 1 : resto[0].n))
  }
  async function entrega() {
    setBusy(true)
    try { const r = await A.premiosEntregar(); setX((v) => ({ ...v, fin: true })); if (r.nuevo) { setPremio(r); fanfarria.tachan(true); onWear?.() } } catch (e) { notify(e.message); load() } finally { setBusy(false) }
  }

  return (
    <div className="pr" ref={arriba}>
      <div className="pr-top">
        <button className="btn small" disabled={busy} onClick={() => (en === 'lista' ? atras() : ve('salir').then(onClose))}>‹ {en === 'lista' ? 'Volver' : 'Salir'}</button>
        {p && <button className="btn small" disabled={busy} onClick={() => ve('lista')}>Ver todas</button>}
      </div>
      {en === 'intro' && <Intro me={me} x={x} onOk={() => { sfx.tap(); setEn(1) }} />}
      {p && <Pregunta key={p.n} {...{ p, x, busy, falta, hechas: lista.length }} boton={faltan.some((f) => f.n !== p.n) ? 'Siguiente' : lista.includes(p) ? 'Guardar' : 'Terminar'} r={de(p.n) || {}} pon={(r) => pon(p.n, r)} sigue={sigue}
        luego={() => ve(p.n < TOTAL ? p.n + 1 : 'lista')} atras={p.n > 1 ? () => ve(p.n - 1) : null} />}
      {en === 'lista' && <Lista {...{ lista, b }} ir={(n) => setEn(n)} fin={!faltan.length} onFin={() => setEn('fin')} />}
      {en === 'fin' && (x.fin ? <Hecho {...{ A, me, x, premio, onWear, onClose }} ver={() => setEn('lista')} />
        : faltan.length ? <Lista {...{ lista, b }} ir={(n) => setEn(n)} />
          : (
            <div className="pr-hero">
              <img className="pr-estatua" src={ESTATUILLA} alt="" />
              <h2>Ya están las {TOTAL}</h2>
              <p>Entrégalo y llévate tu premio.{x.hasta && ` Podrás cambiar tus respuestas hasta el ${cuando(x.hasta)}.`}</p>
              <button className="pr-go" disabled={busy} onClick={entrega}>{busy ? 'Entregando…' : 'Entregar'}</button>
              <button className="pr-link" onClick={() => setEn('lista')}>Repasar antes</button>
            </div>
          ))}
      {premio && <Confeti rain={2.5} />}
    </div>
  )
}

function Premio({ me }) {
  const look = { ...lookDe(me.name), broma: null, gorro: null, marco: PREMIO.marco }
  return <div className="pr-premio"><Avatar name={me.name} emoji={me.emoji} size={92} mood="happy" look={look} /><span><b>{corto(me.name)}</b><Titulo k={PREMIO.titulo} /></span></div>
}

function Intro({ me, x, onOk }) {
  return (
    <div className="pr-hero">
      <img className="pr-estatua" src={ESTATUILLA} alt="" />
      <h2>Premios Team Piñita 2026</h2>
      <p>{TOTAL} preguntas: primero votas al resto y luego hablas de ti. Todo es de risa.</p>
      <Premio me={me} />
      <p className="pr-que">Contesta todas y te llevas este marco y este título. No se venden en la tienda.{x.pinitas > 0 && <> Y <Pin n={x.pinitas} /> de regalo.</>}</p>
      <button className="pr-go" onClick={onOk}>Empezar</button>
      <ul>
        <li>Ve a tu ritmo: cada respuesta se guarda sola y puedes seguir otro día.</li>
        <li>{me.is_admin ? 'Las respuestas solo las lees tú.' : 'Solo lo lee Miguel. El resto no ve qué has puesto.'}</li>
        {x.hasta && <li>Tienes hasta el {cuando(x.hasta)}, pero cuanto antes, mejor.</li>}
      </ul>
    </div>
  )
}

function Pregunta({ p, x, r, pon, busy, falta, hechas, boton, sigue, luego, atras }) {
  const bl = BLOQUES[p.b], t = Array.from({ length: p.t?.length || 0 }, (_, i) => r.t?.[i] || '')
  const texto = (i, v) => pon({ ...r, t: t.map((y, k) => (k === i ? v : y)) })
  const lleno = entera(p, r), elegido = p.voto && x.gente.find((g) => g.id === r.a)
  const aviso = !falta || lleno ? '' : p.voto && r.a == null ? 'Elige a alguien.' : p.ops ? 'Elige una opción.' : p.voto ? 'Di por qué, aunque sea en dos palabras.' : t.length > 1 ? 'Rellena todos los huecos.' : 'Escribe algo.'
  return (
    <>
      <div className="pr-prog"><span>{bl.icon} {bl.name}</span><span>{p.n} de {TOTAL}</span><i className="pr-barra" role="progressbar" aria-valuemin={0} aria-valuemax={TOTAL} aria-valuenow={hechas} aria-label="Contestadas"><i style={{ width: `${(hechas / TOTAL) * 100}%` }} /></i></div>
      <div className="panel pr-carta">
        <h2>{p.q}</h2>
        {(p.sub || bl.sub) && <p className="pr-sub">{p.sub || bl.sub}</p>}
        {p.voto && (
          <div className="pr-caras" role="radiogroup" aria-label={p.q}>
            {x.gente.map((g) => <button key={g.id} role="radio" aria-checked={r.a === g.id} className={r.a === g.id ? 'sel' : r.a != null ? 'no' : ''} onClick={() => { sfx.tap(); pon({ ...r, a: g.id }) }}><Avatar name={g.name} emoji={g.emoji} size={48} mood={r.a === g.id ? 'happy' : 'idle'} /><b>{corto(g.name)}</b></button>)}
          </div>
        )}
        {p.ops && <div className="pr-ops" role="radiogroup" aria-label={p.q}>{p.ops.map(([ic, n], i) => <button key={n} role="radio" aria-checked={r.o === i} className={r.o === i ? 'sel' : ''} onClick={() => { sfx.tap(); pon({ ...r, o: i }) }}><i>{ic}</i><b>{n}</b></button>)}</div>}
        {p.t?.map(([et, ej, largo], i) => {
          const c = { value: t[i], maxLength: LARGO, placeholder: ej || 'Escribe aquí', 'aria-label': et ? undefined : p.q, 'aria-invalid': (falta && !t[i].trim()) || undefined, onChange: (e) => texto(i, e.target.value) }
          const n = p.t.length === 3
          return <label key={i} className={n ? 'n' : ''}>{et && <span>{p.voto && elegido ? `¿Por qué ${corto(elegido.name)}?` : et}</span>}{largo ? <textarea rows={2} {...c} /> : <input {...c} />}</label>
        })}
        {aviso && <p className="pr-aviso" role="alert">{aviso}</p>}
      </div>
      <div className="pr-pie">
        {atras && <button className="btn" disabled={busy} onClick={atras} aria-label="Pregunta anterior">‹</button>}
        <button className="pr-go" disabled={busy} onClick={sigue}>{busy ? 'Guardando…' : boton}</button>
      </div>
      {!lleno && <button className="pr-link" disabled={busy} onClick={luego}>Dejarla para luego</button>}
    </>
  )
}

function Lista({ lista, b, ir, fin, onFin }) {
  const faltan = TOTAL - lista.length
  return (
    <>
      <div className="pr-prog"><span>{faltan ? `Te ${faltan === 1 ? 'falta 1' : `faltan ${faltan}`}` : 'Están todas'}</span><span>{lista.length} de {TOTAL}</span><i className="pr-barra"><i style={{ width: `${(lista.length / TOTAL) * 100}%` }} /></i></div>
      {fin && <button className="pr-go" style={{ marginBottom: 12 }} onClick={onFin}>Ir al final</button>}
      {BLOQUES.map((bl, i) => (
        <div key={bl.name} className="panel pr-lista">
          <h3>{bl.icon} {bl.name}</h3>
          {PREGUNTAS.filter((p) => p.b === i).map((p) => { const ok = lista.includes(p), m = !!b[p.n]; return <button key={p.n} className={ok ? 'ok' : ''} onClick={() => ir(p.n)}><i>{ok ? '✓' : p.n}</i><span>{p.q}{m && <small>{ok ? 'Cambio sin guardar' : 'A medias'}</small>}</span></button> })}
        </div>
      ))}
    </>
  )
}

function Hecho({ A, me, x, premio, onWear, onClose, ver }) {
  const [busy, setBusy] = useState(false), look = useLook(me.name), puesto = look?.marco === PREMIO.marco && look?.titulo === PREMIO.titulo
  async function ponte() {
    setBusy(true)
    try { await A.wear('marco', PREMIO.marco); await A.wear('titulo', PREMIO.titulo); await onWear?.(); sfx.star() } catch (e) { notify(e.message) } finally { setBusy(false) }
  }
  return (
    <div className="pr-hero">
      <img className="pr-estatua" src={ESTATUILLA} alt="" />
      <h2>{premio ? '¡Premio para ti!' : 'Entregado'}</h2>
      <Premio me={me} />
      <p>{premio?.pinitas > 0 && <>Y <Pin n={premio.pinitas} /> de regalo. </>}{puesto ? 'Ya lo llevas puesto.' : 'El marco y el título ya son tuyos.'}</p>
      {puesto ? <button className="pr-go" onClick={onClose}>Volver a Hoy</button> : <button className="pr-go" disabled={busy} onClick={ponte}>{busy ? 'Un momento…' : 'Ponérmelos'}</button>}
      <button className="pr-link" onClick={ver}>Repasar o cambiar mis respuestas</button>
      {x.hasta && <p className="pr-fecha">Se pueden cambiar hasta el {cuando(x.hasta)}.</p>}
    </div>
  )
}
