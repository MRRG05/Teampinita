import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { MAX_APUESTAS, PAGO, PREMIO_MAX, REGALOS, TURNO, acierta, decirApuesta, lugar, premio, regalo } from '../carreras'
import { Avatar, Muneco } from '../caras'
import { corto, fmtCuota, marcar, quien, vistos } from '../casino'
import Confeti from '../confeti'
import { sfx } from '../games/sfx'
import { BOTE, PASAN, PISTA, PUNTOS, RONDAS, nombreGP, radio } from '../granPremio'
import { notify } from '../ui'
import Carreras, { Cara, Mesa, Neto, Repeticion, Tele, nombreDe } from './Carreras'
import { Fichas } from './Casino'
import { Pin } from './CasinoHoy'
import GpGuia from './GpGuia'
import './granPremio.css'

const hora = (t) => new Date(t).toLocaleTimeString('es-ES', { timeZone: 'Europe/Madrid', hour: 'numeric', minute: '2-digit' })
const diaDe = (t) => new Date(t).toLocaleDateString('sv', { timeZone: 'Europe/Madrid' })
const cuando = (t, ahora) => `${diaDe(t) === diaDe(ahora) ? 'Hoy' : 'Mañana'} a las ${hora(t)}`
const falta = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return h ? `${h} h ${m} min` : `${m}:${String(s % 60).padStart(2, '0')}` }
const modo = (i, c) => (RONDAS[i].semi ? 'semi' : c.tipo)

// Las carreras, en una sola cita al día. Antes: el cartel y las apuestas por adelantado. A su hora: las cinco carreras seguidas, en directo.
// Después: quién se lleva la copa, las repeticiones y el Mundial. vez: solo en el ensayo, cambia al saltar de un momento a otro.
export default function GranPremio({ A, me, d, reload, setHold, saltar, inicial = null, vez = 0 }) {
  const [g, setG] = useState(inicial), [ahora, setAhora] = useState(Date.now()), vivo = useRef(true), pidiendo = useRef(false)
  const pedir = useCallback(async () => { const r = await A.granPremio(), y = { ...r, off: new Date(r.now) - Date.now() }; if (vivo.current) { setG(y); setAhora(Date.now()) } return y }, [A])
  useEffect(() => { vivo.current = true; if (!inicial || vez || Date.now() + inicial.off - new Date(inicial.now) > 5000) pedir().catch(() => {}); return () => { vivo.current = false } }, [pedir, vez])
  const t = g ? ahora + g.off : 0, fase = !g ? null : t < new Date(g.abre) ? 'antes' : t < new Date(g.fin) ? 'directo' : 'tarde'
  // Si mientras tanto se ha cobrado algo, que se vea en el saldo
  useEffect(() => { if (g?.saldo != null && g.saldo !== d.yo.saldo && fase !== 'directo') reload() }, [g?.saldo, fase])
  // En directo pregunta la propia carrera. Fuera de ella, solo cuando se pasa de un momento a otro
  const ultima = g?.carreras[4], final = !!g && t >= new Date(ultima.abre).getTime() + PAGO * 1000
  useEffect(() => {
    const i = setInterval(() => document.visibilityState === 'visible' && setAhora(Date.now()), 500); return () => clearInterval(i)
  }, [])
  useEffect(() => {
    if (fase !== 'tarde' || ultima.res || pidiendo.current) return
    pidiendo.current = true; const i = setTimeout(() => pedir().catch(() => {}).finally(() => { pidiendo.current = false }), Math.random() * 900); return () => { clearTimeout(i); pidiendo.current = false }
  }, [fase, g])
  // Quien ha visto la final en directo ya sabe quién gana. A los demás no se les cuenta sin preguntar
  const enDirecto = useRef(false); if (fase === 'directo') enDirecto.current = true
  useEffect(() => { if (final && enDirecto.current) marcar(me.id, 'gp', ultima.slot) }, [final])
  // La carrera de fuera de hora: se entra a mano, o sola si la acabas de abrir. Mientras se mira el cartel, cada medio minuto se pregunta si hay alguna
  const [dentro, setDentro] = useState(null), va = g?.pista.va, abierta = va && t < new Date(va.abre).getTime() + TURNO * 1000 ? va : null, entro = fase !== 'directo' && abierta && dentro === abierta.slot
  useEffect(() => { if (fase === 'directo' || entro) return; const i = setInterval(() => document.visibilityState === 'visible' && pedir().catch(() => {}), 30000); return () => clearInterval(i) }, [fase, entro, pedir])
  const [ayer, setAyer] = useState(null), verAyer = async () => { sfx.tap(); try { const y = await A.granPremioDia(g.ayer); if (y) { setAyer(y); scrollTo({ top: 0 }) } } catch (e) { notify(e.message) } }
  const poner = async (n) => { try { const y = await A.pistaPoner(n); sfx.star(); setG({ ...y, off: new Date(y.now) - Date.now() }); await reload(); if (y.pista.va) setDentro(y.pista.va.slot) } catch (e) { notify(e.message) } }
  const A2 = useMemo(() => ({ carreras: async () => { const y = await pedir(); return carreraDe(y, new Date(y.now).getTime()) }, carrerasApostar: A.gpApostar }), [A, pedir])
  const [guia, setGuia] = useState(() => !vistos(me.id).gpGuia) // la primera vez se explica cómo va
  if (!g) return <div className="cs-felt cr center"><p className="cs-ask">Preparando la pista…</p></div>
  const P = { g, t, d, me, A, pedir, reload }
  if (fase === 'directo') return <><Tira {...P} /><Carreras key={`${g.abre}${vez}`} A={A2} me={me} d={d} reload={reload} setHold={setHold} inicial={carreraDe(g, t)} saltar={saltar} /></>
  if (entro) return <><button className="gp-vuelve" onClick={() => { sfx.tap(); setDentro(null) }}>‹ Volver al Gran Premio</button><Carreras key={abierta.slot} A={A2} me={me} d={d} reload={reload} setHold={setHold} inicial={carreraDe(g, t)} saltar={saltar} /></>
  if (ayer) return <><button className="gp-vuelve" onClick={() => { sfx.tap(); setAyer(null) }}>‹ Volver al de hoy</button><Resumen {...P} g={ayer} pasado key={ayer.abre} /></>
  Object.assign(P, { verAyer, poner, abierta, entrar: () => { sfx.tap(); setDentro(abierta.slot) } })
  return <>{abierta && <Pista {...P} />}{fase === 'antes' ? <Cartel {...P} /> : <Resumen {...P} key={g.abre} />}<Mundial {...P} /><Reglas onGuia={() => { sfx.tap(); setGuia(true) }} />
    {guia && <GpGuia bote={fase === 'antes' ? g.bote.total : g.bote.sigue ?? g.bote.total} antes={fase === 'antes'} onClose={() => { marcar(me.id, 'gpGuia', 1); setGuia(false) }} />}</>
}
// La carrera que toca a esa hora, como la espera la pantalla de las carreras
function carreraDe(g, t) {
  const i = g.carreras.findIndex((c) => t >= new Date(c.abre) && t < new Date(c.abre).getTime() + TURNO * 1000), c = g.carreras[i]
  const e = g.pista.va; if (!c && e && t < new Date(e.abre).getTime() + TURNO * 1000) return { ...e, on: true, now: g.now, off: g.off, ronda: 5, quedan: 0, ultimas: [], mias: [] }
  return c?.corren ? { ...c, bote: i === 4 ? g.bote.total : 0, on: true, now: g.now, off: g.off, ronda: i, quedan: g.quedan, ultimas: [], mias: [] } : null
}

// Por dónde va la sesión
function Tira({ g, t, d }) {
  return (
    <div className="gp-tira" role="list" aria-label="Las cinco carreras de hoy">
      {g.carreras.map((c, i) => { const x = (t - new Date(c.abre)) / 1000, ya = x >= PAGO && c.res, va = x >= 0 && x < TURNO, u = ya && c.corren.find((q) => q.n === c.res.orden[0]).quien; return <span key={i} role="listitem" className={`${va ? 'va' : ''} ${ya ? 'ya' : ''}`}>{ya ? <Cara d={d} tipo={c.tipo} id={u} size={30} mood="happy" /> : <i>{RONDAS[i].icon}</i>}<small>{RONDAS[i].corta}</small></span> })}
    </div>
  )
}

function Cartel(P) {
  const { g, t, d } = P, f = g.carreras[4], l = lugar('coches', f.slot), c0 = g.carreras[0], dibujo = useMemo(() => ({ tipo: 'coches', slot: f.slot, corren: [] }), [f.slot]), seg = useCallback(() => 0, [])
  return (
    <>
      <div className="cs-felt cr coches gp-cartel">
        <div className={`cr-tele corta ${l.arriba ? 'arriba' : ''}`}><Tele c={dibujo} d={d} seg={seg} /><div className="gp-titulo"><h2>{nombreGP(f.slot)}</h2><p>{cuando(g.abre, t)}</p></div></div>
        <p className="gp-cuenta"><small>Se apagan las luces en</small><b>{falta(new Date(c0.abre) - t)}</b></p>
        <p className="gp-bote"><span>El bote<small>Para quienes acierten quién gana la final</small></span><Pin n={g.bote.total} /></p>
        <div className="gp-semis">{[0, 2].map((i) => <div key={i}><h4>{RONDAS[i].name}</h4><p>{g.carreras[i].corren.map((q) => <Cara key={q.n} d={d} tipo="coches" id={q.quien} n={q.n} size={innerWidth < 360 ? 31 : 38} />)}</p></div>)}</div>
        <p className="cs-ask">Pasan {PASAN} de cada una y se juegan la copa en la final.</p>
      </div>
      <Programa {...P} />
      {!P.abierta && <Pista {...P} />}
      {g.ayer && <button className="panel gp-ayer" onClick={P.verAyer}><Copa /><span><b>¿Te perdiste el último?</b><small>{vistos(P.me.id).gp >= g.carreras[4].slot - 480 ? 'Vuelve a ver las carreras' : 'Velo sin que nadie te cuente quién gana'}</small></span><em>▶</em></button>}
      <Radio {...P} />
    </>
  )
}

// Fuera de hora: entre quienes quieran, juntan lo que cuesta y sale una carrera para todo el mundo
function Pista({ g, d, me, abierta, entrar, poner, t }) {
  const [busy, setBusy] = useState(false), { hucha, quedan, cerrada } = g.pista, van = hucha.reduce((s, y) => s + y.n, 0), falta_ = PISTA.meta - van, opts = [...new Set([10, 20, falta_].filter((n) => n <= falta_))].sort((a, b) => a - b)
  async function pon(n) { setBusy(true); await poner(n); setBusy(false) }
  return (
    <div className="panel gp-pista"><h3>{abierta ? '🔴 Hay una carrera abierta' : '¿Te apetece una carrera ahora?'}</h3>
      {abierta ? <><p>Ponen las piñitas: {lista(abierta.por.map((q) => (q === me.id ? 'tú' : corto(quien(d, q).name))))}.</p><button className="cs-go" onClick={entrar}>{t < new Date(abierta.cierra) ? <>Entrar y apostar<small>Se cierra en {falta(new Date(abierta.cierra) - t)}</small></> : 'Entrar a verla'}</button></>
        : cerrada ? <p>La pista está cerrada: a esta hora mandan el Gran Premio o la noche de fútbol.</p> : !quedan ? <p>Hoy ya se han abierto las {PISTA.dia}. Mañana, más.</p> : <>
          <p>Juntad {PISTA.meta} piñitas, a solas o a medias, y sale una de coches al momento para quien quiera verla y apostar.</p>
          <div className="gp-hucha" role="img" aria-label={`Van ${van} de ${PISTA.meta}`}><i style={{ width: `${(100 * van) / PISTA.meta}%` }} /><b>{van} de {PISTA.meta}</b></div>
          {hucha.length > 0 && <p className="gp-ponen">{hucha.map((y) => <span key={y.who}><Avatar name={quien(d, y.who).name} emoji={quien(d, y.who).emoji} size={28} /> {y.who === me.id ? 'Tú' : corto(quien(d, y.who).name)}, {y.n}</span>)}</p>}
          <div className="gp-poner">{opts.map((n) => <button key={n} className={n === falta_ ? 'todo' : ''} disabled={busy || d.yo.saldo < n} onClick={() => pon(n)}>{n === falta_ ? `Poner ${n} y que salgan` : `Poner ${n}`}</button>)}</div>
          <p className="hint">Lo que pongas va al bote del próximo Gran Premio. {quedan === 1 ? 'Hoy queda 1 carrera' : `Hoy quedan ${quedan} carreras`} de este tipo.</p></>}
    </div>
  )
}
const lista = (l) => l.join(', ').replace(/, ([^,]*)$/, ' y $1')

// Las cinco carreras del día. Antes de empezar se abren para apostar; después, para verlas
function Programa({ g, d, me, A, pedir, reload }) {
  const [abierta, setAbierta] = useState(null), toca = (k) => { sfx.tap(); setAbierta(abierta === k ? null : k) }
  const apostar = (slot) => async (kind, a, b, stake) => { try { await A.gpApostar(slot, kind, a, b, stake); sfx.star(); await Promise.all([pedir(), reload()]); return true } catch (e) { notify(e.message) } }
  const llevo = (l) => { const n = l.filter((b) => b.who === me.id).length; return n > 0 && <u>{n === 1 ? '1 apuesta tuya' : `${n} apuestas tuyas`}</u> }
  return (
    <div className="cs-felt cr gp-prog">
      <div className="cs-close"><b>Apuesta ya<small>Por si a las {hora(g.abre)} no puedes estar</small></b></div>
      <Fila icon="🏆" name="¿Quién gana el Gran Premio?" sub="Se cierra al empezar" llevo={llevo(g.campeon.apuestas)} on={abierta === 'c'} toca={() => toca('c')}><Campeon g={g} d={d} me={me} saldo={d.yo.saldo} apostar={apostar(g.carreras[4].slot)} /></Fila>
      {g.carreras.map((c, i) => { const l = lugar(c.tipo, c.slot), nom = c.corren && ((n) => nombreDe(d, c.tipo, c.corren.find((q) => q.n === n).quien)); return (
        <Fila key={i} h={hora(c.abre)} icon={RONDAS[i].icon} name={RONDAS[i].name} sub={c.corren ? l.name : 'Se sabrá quién corre tras las semifinales'} llevo={llevo(c.apuestas)} on={abierta === i} toca={c.corren && (() => toca(i))}>
          {c.corren && <Mesa c={{ ...c, ronda: i, quedan: g.quedan }} d={d} nom={nom} mias={c.apuestas.filter((b) => b.who === me.id)} saldo={d.yo.saldo} apostar={apostar(c.slot)} />}
        </Fila>) })}
    </div>
  )
}
function Fila({ h, icon, name, sub, llevo, on, toca, children }) {
  return (
    <div className={`gp-fila ${on ? 'on' : ''}`}>
      <button disabled={!toca} aria-expanded={toca ? on : undefined} onClick={toca || undefined}><i>{icon}</i><span><b>{name}</b><small>{h && `${h} · `}{sub}</small>{llevo}</span>{toca && <em>{on ? '▴' : '▾'}</em>}</button>
      {on && <div className="gp-mesa">{children}</div>}
    </div>
  )
}

// La apuesta larga: quién se lleva la copa. Las cuotas cuentan que antes hay que pasar la semifinal
function Campeon({ g, d, me, saldo, apostar }) {
  const [sel, setSel] = useState(null), [stake, setStake] = useState(20), [busy, setBusy] = useState(false), { cuotas, apuestas } = g.campeon, mias = apuestas.filter((b) => b.who === me.id)
  const odds = cuotas.find((q) => q.quien === sel)?.odds, max = odds ? Math.min(100, saldo, Math.floor(PREMIO_MAX / odds / 10) * 10) : 0, bet = [100, 50, 20, 10].find((n) => n <= Math.min(stake, max)) || 0, nom = (id) => corto(quien(d, id).name)
  async function manda() { setBusy(true); if (await apostar('campeon', sel, null, bet)) setSel(null); setBusy(false) }
  return (
    <>
      <div className="gp-catorce">{[...cuotas].sort((a, b) => a.odds - b.odds).map((q) => { const n = new Set(apuestas.filter((b) => b.a === q.quien).map((b) => b.who)).size; return <button key={q.quien} className={sel === q.quien ? 'sel' : ''} aria-pressed={sel === q.quien} onClick={() => { sfx.tap(); setSel(sel === q.quien ? null : q.quien) }}><Avatar name={quien(d, q.quien).name} emoji={quien(d, q.quien).emoji} size={42} mood={sel === q.quien ? 'happy' : 'idle'} /><b>{nom(q.quien)}</b><em>{fmtCuota(q.odds)}</em>{n > 0 && <i aria-label={`${n} apuestas`}>{n}</i>}</button> })}</div>
      {odds && mias.length < MAX_APUESTAS && <div className="cs-bet"><p><b>{nom(sel)} gana el Gran Premio</b> <em>{fmtCuota(odds)}</em></p><Fichas value={bet} onChange={setStake} max={max} opts={[10, 20, 50, 100]} todo={false} />
        <button className="cs-go" disabled={busy || !bet} onClick={manda}>{!bet ? 'No te llegan las piñitas' : <>Apostar {bet}<small>Si aciertas, cobras {premio({ stake: bet, odds })}{g.quedan > 0 && ` + ${regalo({ stake: bet, odds, regalo: true })} de regalo`}</small></>}</button></div>}
      {odds && mias.length >= MAX_APUESTAS && <p className="cs-ask">Ya llevas {MAX_APUESTAS} apuestas a la copa.</p>}
      {!odds && mias.length > 0 && <div className="cr-llevo">{mias.map((b, i) => <p key={i}>🎟️ {nom(b.a)} gana la copa <b>{b.stake} a {fmtCuota(b.odds)}</b></p>)}</div>}
    </>
  )
}

function Radio({ g, d, orden }) {
  const l = radio(d.gente, g.carreras[4].slot, orden)
  return (
    <div className="panel gp-radio"><h3>📻 Radio de equipo</h3>
      {l.map((y, i) => { const p = quien(d, y.who); return <div key={i}><Avatar name={p.name} emoji={p.emoji} size={46} mood={orden && i ? 'idle' : 'happy'} /><p><b>{corto(p.name)}</b>«{y.txt.replace('{b}', corto(quien(d, y.a).name))}»</p></div> })}
    </div>
  )
}

// Ya se ha corrido. Quien no estuvo puede ver las carreras sin que nadie le cuente quién gana
function Resumen(P) {
  const { g, d, me } = P, f = g.carreras[4], [visto, setVisto] = useState(() => vistos(me.id).gp >= f.slot), [vistas, setVistas] = useState([]), [repe, setRepe] = useState(null)
  if (!f.res) return <div className="cs-felt cr center"><p className="cs-ask">Esperando el resultado…</p></div>
  const orden = f.res.orden.map((n) => f.corren.find((q) => q.n === n).quien), nom = (id) => corto(quien(d, id).name)
  const ensena = () => { marcar(me.id, 'gp', Math.max(f.slot, vistos(me.id).gp || 0)); setVisto(true) }
  const sigue = visto ? null : [0, 1, 2, 3, 4].find((i) => !vistas.includes(i))
  const mias = [...g.campeon.apuestas.filter((b) => b.who === me.id).map((b) => ({ ...b, txt: `${nom(b.a)} gana la copa`, si: orden[0] === b.a })), ...g.carreras.flatMap((c, i) => c.apuestas.filter((b) => b.who === me.id).map((b) => ({ ...b, txt: decirApuesta(modo(i, c), b, (n) => nombreDe(d, c.tipo, c.corren.find((q) => q.n === n).quien)), si: acierta(modo(i, c), b, c.res.orden) })))]
  const { total, para, sigue: manana } = g.bote, trozo = para?.includes(me.id) ? Math.floor(total / para.length) : 0, neto = trozo + mias.reduce((s, b) => s + (b.si ? premio(b) : 0) - b.stake, 0)
  return (
    <>
      <div className="cs-felt cr gp-fin">
        <div className="cs-close"><b>{nombreGP(f.slot)}</b><span>{P.pasado ? 'El último' : `Mañana, a las ${hora(g.abre)}`}</span></div>
        {visto ? <div className="gp-campeon"><Confeti power={90} y={0.3} /><Copa /><Muneco name={quien(d, orden[0]).name} mood="happy" /><h2>¡{nom(orden[0])} se lleva la copa!</h2><p>{[1, 2].map((i) => <span key={i}><Avatar name={quien(d, orden[i]).name} emoji={quien(d, orden[i]).emoji} size={34} /> {i + 1}.º {nom(orden[i])}</span>)}</p>
          <p className="gp-bote"><span>{para.length ? `Bote para ${lista(para.map((q) => (q === me.id ? 'ti' : nom(q))))}` : 'El bote no se lo lleva nadie'}<small>{!para.length ? 'Nadie acertó quién ganaba. Pasa al siguiente' : para.length > 1 ? `${Math.floor(total / para.length)} por cabeza` : 'Por acertar quién ganaba la final'}</small></span><Pin n={total} /></p></div>
          : <div className="gp-tapado"><Copa /><h2>Ya se sabe quién gana, pero no te lo contamos</h2><p>Puedes verlo como si fuera en directo, o ir al grano.</p><button className="cs-go" onClick={() => { sfx.tap(); setRepe(sigue) }}>▶ {sigue ? `Seguir: ${RONDAS[sigue].name.toLowerCase()}` : 'Verlo desde el principio'}</button><button className="cr-salta" onClick={() => { sfx.tap(); ensena() }}>Dime quién ha ganado</button></div>}
        <div className="gp-repes">{g.carreras.map((c, i) => { const se = visto || vistas.includes(i), u = c.corren.find((q) => q.n === c.res.orden[0]).quien; return <button key={i} onClick={() => { sfx.tap(); setRepe(i) }}>{se ? <Cara d={d} tipo={c.tipo} id={u} size={38} mood="happy" /> : <i>{RONDAS[i].icon}</i>}<span><b>{RONDAS[i].name}</b><small>{se ? `Gana ${nombreDe(d, c.tipo, u)}` : lugar(c.tipo, c.slot).name}</small></span><em>▶ Ver</em></button> })}</div>
      </div>
      {visto && mias.length > 0 && <div className="panel"><h3 className="gp-neto">Tus apuestas <Neto n={neto} /></h3>{trozo > 0 && <div className="cs-line ok"><span><em>Tu parte del bote</em></span><Neto n={trozo} /></div>}{mias.map((b, i) => <div key={i} className={`cs-line ${b.si ? 'ok' : 'no'}`}><span><em>{b.txt}</em></span><Neto n={(b.si ? premio(b) : 0) - b.stake} /></div>)}</div>}
      {visto && !P.pasado && <p className="gp-bote suelto"><span>El bote de mañana ya va por</span><Pin n={manana} /></p>}
      {!P.abierta && !P.pasado && <Pista {...P} />}
      {visto && <Radio {...P} orden={orden} />}
      {repe != null && <Repeticion c={{ ...g.carreras[repe], ronda: repe }} d={d} me={me} cerrar={(entera) => { if (entera) { setVistas((v) => [...v, repe]); if (repe === 4) ensena() } setRepe(null) }} />}
    </>
  )
}
const Copa = () => (
  <svg className="gp-copa" viewBox="0 0 80 84" aria-hidden="true"><g stroke="#7a4a00" strokeWidth="3" strokeLinejoin="round"><path d="M18 16H6c0 18 6 26 18 28M62 16h12c0 18-6 26-18 28" fill="none" stroke="#d8920f" strokeWidth="6" /><path d="M16 8h48c0 26-6 42-24 46C22 50 16 34 16 8z" fill="#ffd45a" /><path d="M34 54h12v10H34z" fill="#e5a92a" /><path d="M22 64h36v14H22z" fill="#8d2430" /></g><path d="M24 13c0 16 3 26 9 32" stroke="#fff7d6" strokeWidth="4" fill="none" strokeLinecap="round" /><path d="M40 17l3.500 7 7.500 1-5.500 5.300 1.400 7.600L40 34.300l-6.900 3.600 1.400-7.600L29 25l7.500-1z" fill="#c4162c" /></svg>
)

function Mundial({ g, t, d, me }) {
  const [todos, setTodos] = useState(false), [ya, setYa] = useState(false), f = g.carreras[4], tapa = !ya && (t >= new Date(g.fin) ? !(vistos(me.id).gp >= f.slot) : g.ayer != null && !(vistos(me.id).gp >= f.slot - 480)), // un día son 480 turnos
     m = g.mundial, l = todos ? m : m.filter((y, i) => i < 5 || y.quien === me.id)
  return (
    <div className="panel gp-mundial"><h3>Mundial de Team Piñita</h3>
      {tapa ? <><p className="hint">La tabla ya cuenta la última final. Se destapa cuando la veas.</p><button className="link" onClick={() => { sfx.tap(); setYa(true) }}>Enseñármela ya</button></> : <>
        {l.map((y) => { const p = quien(d, y.quien), i = m.indexOf(y); return <div key={y.quien} className={`cs-line ${y.quien === me.id ? 'yo' : ''}`}><i>{i + 1}</i><Avatar name={p.name} emoji={p.emoji} size={34} mood={i ? 'idle' : 'happy'} /><span><b>{y.quien === me.id ? 'Tú' : corto(p.name)}</b>{y.copas > 0 && <em>{'🏆'.repeat(Math.min(5, y.copas))}</em>}</span><strong>{y.puntos}</strong></div> })}
        <button className="link" onClick={() => { sfx.tap(); setTodos(!todos) }}>{todos ? 'Ver menos' : 'Ver a los 14'}</button></>}
    </div>
  )
}
const Reglas = ({ onGuia }) => (
  <div className="panel rules"><h3>¿Cómo va?</h3>
    <p><button className="link" onClick={onGuia}>Verlo en corto</button></p>
    <p>Un Gran Premio al día y se acabó: cinco carreras seguidas, una cada 3 minutos. Corréis los 14, siete en cada semifinal, y los {PASAN} primeros de cada una pasan a la final. Entre medias, dos de renos.</p>
    <p>Puedes apostar por adelantado durante el día o en directo, hasta 6 segundos antes de cada salida. Si no puedes estar, luego tienes las repeticiones, y no se te cuenta quién gana hasta que quieras.</p>
    <p>La final reparte puntos para el Mundial: {PUNTOS.join(', ')}. No tiene nada que ver con la liga de los juegos.</p>
    <p>Cada día se sortea lo fuerte que viene cada coche, y le dura todo el Gran Premio. La cuota sale de ahí: quien gana 1 de cada 4 veces paga x4. La casa no se queda nada, y tus {REGALOS} primeras apuestas del día, contando las del fútbol, pagan un 10 % más si aciertas.</p>
    <p>Hasta {MAX_APUESTAS} apuestas por carrera, de 10 a 100 piñitas, con un premio máximo de 1.000 por apuesta.</p>
    <p>El bote empieza cada día con {BOTE} piñitas, y se le suma lo que se ponga para abrir carreras fuera de hora. Se reparte por igual entre quienes acierten quién gana la final. Si no acierta nadie, pasa al día siguiente.</p>
    <p>Las carreras de fuera de hora pagan menos: hasta {PISTA.apuesta} por apuesta, {PISTA.premio} de premio máximo y sin el 10 % de regalo.</p></div>
)
