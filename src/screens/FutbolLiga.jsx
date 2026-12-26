import { useEffect, useRef, useState } from 'react'
import { Avatar } from '../caras'
import { corto, fmtCuota, quien } from '../casino'
import { EN_COPA, LIGA, MAX_APUESTAS, PREMIO_MAX, TORNEO, TURNO, premio } from '../futbol'
import { club } from '../futbolClubes'
import { HIMNO, himno } from '../futbolSon'
import { isMuted, sfx } from '../games/sfx'
import { Fichas } from './Casino'
import { escenaCopa } from './copaArt'
import './copa.css'

// La liga y la copa del fútbol: la clasificación, el cuadro, las apuestas al campeón y las dos escenas sin partido (la previa y la entrega)
export const Escudo = ({ e, size = 44 }) => <span className={`fb-escudo ${e.dibujo}`} style={{ '--c': e.c, '--c2': e.c2, '--s': `${size}px` }}><i>{e.escudo}</i></span>
export const falta = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return h ? `${h} h ${m ? `${m} min` : ''}`.trim() : s >= 600 ? `${m} min` : `${m}:${String(s % 60).padStart(2, '0')}` }
const hora = (slot) => new Date(slot * TURNO * 1000).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Madrid' })
const fecha = (dia) => new Date(`${dia}T12:00:00Z`).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', timeZone: 'Europe/Madrid' })
export const COMIENZA = 92 // la liga empieza 92 turnos antes de las 20:00

// Apostar a quién gana la liga o la copa. ops: [[club, cuota], …]
export function MesaLarga({ kind, titulo, nota, ops, apuestas, clubes, d, me, saldo, quedan, apostar }) {
  const [sel, setSel] = useState(null), [stake, setStake] = useState(20), [busy, setBusy] = useState(false), K = (e) => club(e, clubes, d), mias = apuestas.filter((b) => b.who === me.id)
  const odds = ops.find((o) => o[0] === sel)?.[1], max = odds ? Math.min(100, saldo, Math.floor(PREMIO_MAX / odds / 10) * 10) : 0, bet = [100, 50, 20, 10].find((n) => n <= Math.min(stake, max)) || 0
  async function manda() { setBusy(true); if (await apostar(kind, sel, bet)) setSel(null); setBusy(false) }
  return (
    <>
      <p className="cs-ask">{titulo}</p>{nota && <p className="fl-nota">{nota}</p>}
      <div className="fl-ops">{ops.map(([e, o]) => { const k = K(e), van = apuestas.filter((b) => b.a === e).length; return (
        <button key={e} className={sel === e ? 'sel' : ''} aria-pressed={sel === e} disabled={!o} onClick={() => { sfx.tap(); setSel(sel === e ? null : e) }}><Escudo e={k} size={36} /><span><b>{k.name}</b><small>{k.id === me.id ? 'Tu club' : k.cap}{van > 0 && ` · ${van} ${van > 1 ? 'apuestas' : 'apuesta'}`}</small></span><em>{o ? fmtCuota(o) : '·'}</em></button>) })}</div>
      {sel && odds && (mias.length < MAX_APUESTAS ? (
        <div className="cs-bet"><p><b>{kind === 'liga' ? 'Gana la liga' : 'Levanta la copa'}: {K(sel).name}</b> <em>{fmtCuota(odds)}</em></p>
          <Fichas value={bet} onChange={setStake} max={max} opts={[10, 20, 50, 100]} todo={false} />
          <button className="cs-go" disabled={busy || !bet} onClick={manda}>{!bet ? 'No te llegan las piñitas' : <>Apostar {bet}<small>Si aciertas, cobras {premio({ stake: bet, odds, regalo: quedan > 0 })}</small></>}</button></div>) : <p className="cs-ask">Ya llevas {MAX_APUESTAS} apuestas aquí.</p>)}
      <Largas {...{ apuestas, clubes, d, me }} />
    </>
  )
}
// Lo que lleva cada uno a campeón. gana: el club, cuando ya se sabe
export function Largas({ apuestas, clubes, d, me, gana }) {
  if (!apuestas?.length) return null
  return <div className="fl-largas">{[...apuestas].sort((a, b) => (b.who === me.id) - (a.who === me.id)).map((b, i) => { const p = quien(d, b.who), si = gana && b.a === gana, k = club(b.a, clubes, d); return <p key={i} className={gana ? (si ? 'ok' : 'no') : ''}><Avatar name={p.name} emoji={p.emoji} size={26} mood={si ? 'happy' : 'idle'} /><span><b>{b.who === me.id ? 'Tú' : corto(p.name)}</b> al {k.name}</span><em>{gana ? (si ? `+${premio(b) - b.stake}` : `-${b.stake}`) : `${b.stake} a ${fmtCuota(b.odds)}`}</em></p> })}</div>
}

// El cuadro de la copa: cuartos, semifinales y final
export function Cuadro({ q, clubes, d, me }) {
  const gana = (i) => q.res[i]?.[2], P = [[0, q.cuartos.slice(0, 2)], [1, q.cuartos.slice(2, 4)], [2, q.cuartos.slice(4, 6)], [3, q.cuartos.slice(6, 8)], [4, [gana(0), gana(1)]], [5, [gana(2), gana(3)]], [6, [gana(4), gana(5)]]]
  const caja = ([i, es]) => { const r = q.res[i], pen = r && r[0] === r[1]; return (
    <div key={i} className={`fl-caja ${r ? 'ya' : ''} ${!r && q.res.length === i ? 'toca' : ''}`}>{es.map((e, j) => { const k = e && club(e, clubes, d); return <p key={j} className={`${r ? (r[2] === e ? 'g' : 'p') : ''} ${k?.id === me.id ? 'yo' : ''}`}>{k ? <><Escudo e={k} size={22} /><b>{k.abr}</b><i>{r ? r[j] : ''}{pen && r[2] === e ? <sup>p</sup> : ''}</i></> : <span>…</span>}</p> })}{!r && <small>{hora(q.h + i)}</small>}</div>) }
  return (
    <div className="fl-cuadro" role="group" aria-label="Cuadro de la copa">
      <div><h4>Cuartos</h4>{P.slice(0, 4).map(caja)}</div><div><h4>Semis</h4>{P.slice(4, 6).map(caja)}</div><div><h4>Final</h4>{caja(P[6])}</div>
      {q.res.some((r) => r[0] === r[1]) && <small className="pie">p: pasó en los penaltis</small>}
    </div>
  )
}

// La pestaña de la liga
export function Liga({ l, d, me, ahora, saldo, quedan, apostar }) {
  const K = (e) => club(e, l.clubes, d), mio = l.clubes.indexOf(me.id) + 1, van = l.res.length, empezada = l.slot >= l.h - COMIENZA, abierta = new Date(l.larga.cierra) - ahora, hoy = l.larga.dia === l.dia
  const mia = l.tabla.findIndex((t) => t[0] === mio), sig = l.pares.findIndex((p, j) => j >= van && p.includes(mio)), rival = sig >= 0 && l.pares[sig].find((e) => e !== mio), vieja = l.historia.find((x) => x[0] !== l.dia)
  return (
    <>
      <div className="cs-felt cr fb fl">
        <div className="cs-close"><b>🥇 {LIGA}</b><span>{van >= 91 ? 'Terminada' : empezada ? `Jornada ${Math.min(13, 1 + Math.floor(van / 7))} de 13` : `Empieza a las ${hora(l.h - COMIENZA)}`}</span></div>
        {mio > 0 && <div className="fl-mio"><Escudo e={K(mio)} size={58} /><span><small>Tu club</small><b>{K(mio).name}</b><small>{van ? `Va en el puesto ${mia + 1}` : 'Hoy empieza de cero'}{rival ? `. Juega contra ${K(rival).name} a las ${hora(l.h - COMIENZA + sig)}` : van >= 91 ? (mia < EN_COPA ? '. ¡Clasificado para la copa!' : '. Mañana será otro día') : ''}</small></span></div>}
        <table className="fl-tabla"><thead><tr><th>#</th><th>Club</th><th title="Partidos jugados">PJ</th><th title="Ganados, empatados y perdidos">G-E-P</th><th title="Diferencia de goles">DG</th><th>Pts</th></tr></thead>
          <tbody>{l.tabla.map(([e, pj, g, x, p, gf, gc, pts], i) => { const k = K(e), dg = gf - gc; return <tr key={e} className={`${van && i < EN_COPA ? 'pasa' : ''} ${van && i === EN_COPA - 1 ? 'corte' : ''} ${e === mio ? 'yo' : ''}`}><td>{van ? i + 1 : '·'}</td><td><Escudo e={k} size={26} /><span><b>{k.name}</b><small>{k.cap}</small></span></td><td>{pj}</td><td>{g}-{x}-{p}</td><td>{dg > 0 ? '+' : ''}{dg}</td><td><b>{pts}</b></td></tr> })}</tbody></table>
        <p className="fl-pie">Los {EN_COPA} primeros juegan {TORNEO} a las 20:00</p>
      </div>
      {l.goles.length > 0 && <div className="panel"><h3>⚽ Pichichis de hoy</h3><p className="hint">Cuentan los goles con cualquier camiseta, no solo con la de su club.</p>{l.goles.map(([q, n], i) => { const p = quien(d, q); return <div key={q} className="cs-line"><Avatar name={p.name} emoji={p.emoji} size={34} mood={i ? 'idle' : 'happy'} /><span><b>{corto(p.name)}</b></span><span className="cs-pot">{n} {n > 1 ? 'goles' : 'gol'}</span></div> })}</div>}
      {l.enjuego && <div className="panel"><h3>Apuestas a campeón de liga</h3>{l.enjuego.length ? <Largas apuestas={l.enjuego} clubes={l.clubes} d={d} me={me} /> : <p className="hint">Hoy nadie se ha mojado.</p>}</div>}
      {abierta > 0 && <div className="cs-felt cr fb"><div className="cs-close"><b>🎟️ Liga {hoy ? 'de hoy' : 'de mañana'}</b><span>Cierra en {falta(abierta)}</span></div>
        <MesaLarga kind="liga" titulo="¿Quién va a ganar la liga?" nota="Nadie sabe cómo va a venir cada club, así que todos pagan lo mismo. Se cobra a las 19:56." ops={l.clubes.map((_, i) => [i + 1, l.larga.cuota])} apuestas={l.larga.apuestas} {...{ clubes: l.clubes, d, me, saldo, quedan }} apostar={(kind, a, stake) => apostar(kind, a, null, stake, l.larga.slot)} /></div>}
      {vieja && <div className="panel"><h3>Campeones de liga</h3><Historia l={l} d={d} i={1} /></div>}
    </>
  )
}
const Historia = ({ l, d, i }) => l.historia.filter((x) => x[i]).slice(0, 12).map((x) => { const k = club(x[i], l.clubes, d); return <div key={x[0]} className="cs-line"><Escudo e={k} size={32} /><span><b>{k.name}</b><em>{k.cap}</em></span><span className="cs-pot">{fecha(x[0])}</span></div> })

// La pestaña de la copa. q: el cuadro de hoy, si ya lo hay
export function Copa({ l, q, d, me, ahora, saldo, quedan, apostar }) {
  const quedanMs = l.h * TURNO * 1000 - ahora, abierta = q && new Date(q.cierra) - ahora > 0, dentro = q && ahora < (l.h + 7) * TURNO * 1000
  return (
    <>
      <div className="cs-felt cr fb copa">
        <Rotulo sub={quedanMs > 0 ? `Hoy a las 20:00 · Faltan ${falta(quedanMs)}` : dentro ? 'En juego' : q?.copa ? `La ha ganado el ${club(q.copa, l.clubes, d).name}` : 'Mañana, a las 20:00'} />
        {!q && <><Escena modo="previa" clubes={l.tabla.slice(0, EN_COPA).map((t) => club(t[0], l.clubes, d))} d={d} /><p className="cs-ask">{l.res.length ? 'Si la liga acabara ahora, estos serían los ocho' : `Una vez al día, siempre a las 20:00: los ocho primeros de la ${LIGA}, a vida o muerte`}</p></>}
        {q && <Cuadro {...{ q, d, me }} clubes={l.clubes} />}
        {abierta && <MesaLarga kind="copa" titulo="¿Quién levanta la Piña de Plata?" ops={q.cuartos.map((e, i) => [e, q.cuotas[i]])} apuestas={q.apuestas} {...{ clubes: l.clubes, d, me, saldo, quedan }} apostar={(kind, a, stake) => apostar(kind, a, null, stake, q.h + 7)} />}
        {q && !abierta && q.apuestas.length > 0 && <><p className="cs-ask">Apuestas a campeón</p><Largas apuestas={q.apuestas} gana={q.copa} clubes={l.clubes} d={d} me={me} /></>}
      </div>
      {l.historia.some((x) => x[2]) && <div className="panel"><h3>Palmarés</h3><Historia l={l} d={d} i={2} /></div>}
      <div className="panel rules"><h3>¿Cómo va?</h3>
        <p>Cada persona capitanea un club y juega siempre de delantera en él. El resto del equipo se sortea en cada partido.</p>
        <p>De 13:52 a 19:56 se juega la {LIGA}, todos contra todos. A las 19:56 se conoce el cuadro, y hasta las 20:01 se puede apostar a quién levanta la copa.</p>
        <p>A las 20:00 empieza: cuatro cuartos, dos semifinales y la final, uno detrás de otro. A las 20:28 se entrega la copa. Si empatan hay penaltis, y ahí cada uno pasa la mitad de las veces.</p>
        <p>Las apuestas a resultado y a goleador cuentan solo el partido, sin los penaltis.</p></div>
    </>
  )
}
export const Rotulo = ({ sub, ronda }) => <div className="fl-rotulo"><i>★ ★ ★</i><b>{TORNEO}</b><span>{ronda || sub}</span>{ronda && sub && <small>{sub}</small>}</div>

// La previa y la entrega, dibujadas. campeon: solo en la entrega
export function Escena({ modo, clubes, campeon, d, children }) {
  const ref = useRef(null), que = clubes.map((k) => k.e).join()
  useEffect(() => {
    const cv = ref.current, E = Math.min(2.6, Math.max(1.5, (cv.clientWidth / 360) * (devicePixelRatio || 1))), g = cv.getContext('2d'), sin = matchMedia('(prefers-reduced-motion: reduce)').matches, con = (k) => ({ ...k, nombre: quien(d, k.id).name })
    cv.width = 360 * E; cv.height = 400 * E; const pinta = escenaCopa({ modo, clubes: (campeon ? [campeon] : clubes).map(con), gente: d.gente.filter((p) => p.id !== campeon?.id).map((p) => p.name), escala: E }); let raf = 0, antes = 0
    const loop = () => { raf = requestAnimationFrame(loop); const ya = performance.now(); if (document.visibilityState !== 'visible' || ya - antes < 30) return; antes = ya; g.setTransform(E, 0, 0, E, 0, 0); pinta(g, ya / 1000, sin) }
    loop(); return () => cancelAnimationFrame(raf)
  }, [modo, que, campeon?.e])
  return <div className={`cr-tele fl-escena ${modo}`}><canvas ref={ref} role="img" aria-label={campeon ? `${campeon.cap} levanta la copa con el ${campeon.name}` : 'La copa, rodeada de los ocho capitanes'} />{children}</div>
}

// El himno, con la letra para cantarlo. s: segundo por el que va
export function Himno({ s, mudo }) {
  const suena = s >= 0 && s < HIMNO.dura, parar = useRef(null), va = useRef(s); va.current = s
  useEffect(() => {
    if (!suena || mudo) return
    const prueba = () => { if (!parar.current && !isMuted()) parar.current = himno(va.current) }
    prueba(); const i = setInterval(prueba, 600); return () => { clearInterval(i); parar.current?.(); parar.current = null }
  }, [suena, mudo])
  const v = suena && HIMNO.versos.filter((x) => x[0] <= s).at(-1)
  return v ? <div className="fl-himno" aria-hidden="true"><b key={v[0]}>♪ {v[1]} ♪</b></div> : null
}
