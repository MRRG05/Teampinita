import { useEffect, useRef, useState } from 'react'
import { Avatar } from '../caras'
import { corto, fmtCuota, quien } from '../casino'
import { ACABA, BOTE, COPA_EN, EN_COPA, FINAL, GALA, JORNADAS, LIGA, NOCHE, MARGEN, MAX_APUESTAS, PARTIDOS, PREMIO_MAX, TORNEO, TURNO, conEl, cuandoEs, hora, horaFinal, partesBote, premio, queDia, tocaBote, turnoLiga } from '../futbol'
import { club } from '../futbolClubes'
import { usePremios } from '../looks'
import { HIMNO, himno } from '../futbolSon'
import { isMuted, sfx } from '../games/sfx'
import { Fichas } from './Casino'
import { PorraLiga, Repeticiones } from './FutbolCerrado'
import { escenaCopa } from './copaArt'
import './copa.css'

// La liga y la copa del fútbol: la clasificación, el cuadro, las apuestas al campeón y las dos escenas sin partido (la previa y la entrega)
export const Escudo = ({ e, size = 44 }) => <span className={`fb-escudo ${e.dibujo}`} style={{ '--c': e.c, '--c2': e.c2, '--s': `${size}px` }}><i>{e.escudo}</i></span>
export const falta = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return h >= 48 ? `${Math.floor(h / 24)} días${h % 24 ? ` y ${h % 24} h` : ''}` : h ? `${h} h ${m ? `${m} min` : ''}`.trim() : s >= 600 ? `${m} min` : `${m}:${String(s % 60).padStart(2, '0')}` }
export const mayus = (t) => t[0].toUpperCase() + t.slice(1)
const sumaDias = (dia, n) => new Date(Date.parse(`${dia}T12:00:00Z`) + n * 864e5).toISOString().slice(0, 10)
export const diaCopa = (dia) => sumaDias(dia, 2) // un ciclo se nombra por su primera noche de liga, y la copa es dos después
export const fecha = (dia) => new Date(`${dia}T12:00:00Z`).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', timeZone: 'Europe/Madrid' })

// Apostar a quién gana la liga. ops: [[club, cuota], …]
export function MesaLarga({ titulo, nota, ops, apuestas, clubes, d, me, saldo, quedan, apostar }) {
  const [sel, setSel] = useState(null), [stake, setStake] = useState(20), [busy, setBusy] = useState(false), K = (e) => club(e, clubes, d), mias = apuestas.filter((b) => b.who === me.id)
  const odds = ops.find((o) => o[0] === sel)?.[1], max = odds ? Math.min(100, saldo, Math.floor(PREMIO_MAX / odds / 10) * 10) : 0, bet = [100, 50, 20, 10].find((n) => n <= Math.min(stake, max)) || 0
  async function manda() { setBusy(true); if (await apostar('liga', sel, bet)) setSel(null); setBusy(false) }
  return (
    <>
      <p className="cs-ask">{titulo}</p>{nota && <p className="fl-nota">{nota}</p>}
      <div className="fl-ops">{ops.map(([e, o]) => { const k = K(e), van = apuestas.filter((b) => b.a === e).length; return (
        <button key={e} className={sel === e ? 'sel' : ''} aria-pressed={sel === e} disabled={!o} onClick={() => { sfx.tap(); setSel(sel === e ? null : e) }}><Escudo e={k} size={36} /><span><b>{k.name}</b><small>{k.id === me.id ? 'Tu club' : k.cap}{van > 0 && ` · ${van} ${van > 1 ? 'apuestas' : 'apuesta'}`}</small></span><em>{o ? fmtCuota(o) : '·'}</em></button>) })}</div>
      {sel && odds && (mias.length < MAX_APUESTAS ? (
        <div className="cs-bet"><p><b>Gana la liga: {K(sel).name}</b> <em>{fmtCuota(odds)}</em></p>
          <Fichas value={bet} onChange={setStake} max={max} opts={[10, 20, 50, 100]} todo={false} />
          <button className="cs-go" disabled={busy || !bet} onClick={manda}>{!bet ? 'No te llegan las piñitas' : <>Apostar {bet}<small>Si aciertas, cobras {premio({ stake: bet, odds, regalo: quedan > 0 })}</small></>}</button></div>) : <p className="cs-ask">Ya llevas {MAX_APUESTAS} apuestas aquí.</p>)}
      <Largas {...{ apuestas, clubes, d, me }} />
    </>
  )
}
// Lo que lleva cada uno a campeón de liga
function Largas({ apuestas, clubes, d, me }) {
  if (!apuestas?.length) return null
  return <div className="fl-largas">{[...apuestas].sort((a, b) => (b.who === me.id) - (a.who === me.id)).map((b, i) => { const p = quien(d, b.who), k = club(b.a, clubes, d); return <p key={i}><Avatar name={p.name} emoji={p.emoji} size={26} /><span><b>{b.who === me.id ? 'Tú' : corto(p.name)}</b> {conEl(k.name, 'a')}</span><em>{b.stake} a {fmtCuota(b.odds)}</em></p> })}</div>
}

// Quién juega en cada partido de la copa, según lo que ya ha acabado: los ocho puestos del cuadro, en el orden de COPA_EN
function parejas(q) {
  const gana = (i) => q.res[i]?.[2], P = [0, 1, 2, 3].map((i) => q.cuartos.slice(i * 2, i * 2 + 2)); P.push([gana(0), gana(1)], [gana(2), gana(3)])
  const pierde = (i) => gana(i) && P[i].find((e) => e !== gana(i)); P.push([pierde(4), pierde(5)], [gana(4), gana(5)]); return P
}
// El bote: 20 piñitas a un club, y se lo reparten quienes acierten el campeón. Cuanto antes se entra, más partes (partesBote). Las reglas las hace cumplir la base de datos
export function Bote({ q, clubes, d, me, ahora, saldo, apostar }) {
  const [sel, setSel] = useState(null), [busy, setBusy] = useState(false), K = (e) => club(e, clubes, d), P = parejas(q), van = q.apuestas, mia = van.find((b) => b.who === me.id), partes = q.copa ? 0 : partesBote(q.h, ahora), viene = q.bote - BOTE * van.length
  const cambia = { 4: COPA_EN[0], 2: COPA_EN[4], 1: COPA_EN[FINAL] }[partes], nuevo = { a: sel, b: partes }, dentro = clubes.includes(me.id), aciertan = q.copa ? van.filter((b) => b.a === q.copa) : []
  const estado = (e) => { for (let i = 0; i < 8; i++) if (i !== 6 && P[i].includes(e)) { if (q.res[i]) { if (q.res[i][2] !== e) return 'Fuera' } else if (ahora / 1000 >= (q.h + COPA_EN[i]) * TURNO + MARGEN) return 'Jugando' } return null }
  async function manda() { setBusy(true); if (await apostar('copa', sel, partes, BOTE, q.h + GALA)) setSel(null); setBusy(false) }
  return (
    <div className="cs-felt cr fb copa bt">
      <div className="cs-close"><b>💰 El bote de la Piña</b><span>{q.copa ? 'Repartido' : partes ? `Hasta ${queDia(q.h, ahora)}, ${horaFinal(q.h)}` : 'Cerrado'}</span></div>
      <p className="bt-cifra"><strong>{q.bote.toLocaleString('es-ES')}</strong><span>piñitas{viene > 0 && <small>{viene} vienen de la última copa, que no la acertó nadie</small>}</span></p>
      {q.copa ? <p className="cs-ask">{aciertan.length ? `${aciertan.length > 1 ? 'Se lo reparten' : 'Se lo lleva entero'} ${aciertan.length > 4 ? `entre ${aciertan.length}` : lista(aciertan.map((b) => (b.who === me.id ? 'tú' : corto(quien(d, b.who).name))))}` : 'No lo ha acertado nadie: se queda para la próxima copa'}</p>
        : mia ? <p className="cs-ask">Vas con {conEl(K(mia.a).name)}. Si gana la copa, ahora te tocarían {tocaBote(q.bote, van, mia)} piñitas</p>
        : partes && dentro ? <>
          <p className="cs-ask">¿Quién levanta la Piña de Plata?</p>
          <p className="fl-nota">Se entra con {BOTE} piñitas. El bote se lo reparten quienes acierten, y si no acierta nadie, se guarda para la próxima.</p>
          <div className="bt-pasos">{[4, 2, 1].map((n) => <p key={n} className={n === partes ? 'ya' : n > partes ? 'no' : ''}><b>{n} {n > 1 ? 'partes' : 'parte'}</b><small>{n === 4 ? 'antes de cuartos' : n === 2 ? 'antes de semifinales' : 'antes de la final'}</small></p>)}</div>
          <p className="fl-nota">Cuanto antes te mojes, más parte te llevas. Entrar ahora da {partes} {partes > 1 ? 'partes' : 'parte'}, durante {falta(((q.h + cambia) * TURNO + MARGEN) * 1000 - ahora)} más.</p>
          <div className="fl-ops">{q.cuartos.filter((e) => estado(e) !== 'Fuera').map((e) => { const k = K(e), x = estado(e), n = van.filter((b) => b.a === e).length; return (
            <button key={e} className={sel === e ? 'sel' : ''} aria-pressed={sel === e} disabled={!!x} onClick={() => { sfx.tap(); setSel(sel === e ? null : e) }}><Escudo e={k} size={36} /><span><b>{k.name}</b><small>{x || (k.id === me.id ? 'Tu club' : k.cap)}{!x && n > 0 && ` · ${n} dentro`}</small></span></button>) })}</div>
          {sel && !estado(sel) && <div className="cs-bet"><p><b>Gana {conEl(K(sel).name)}</b></p><button className="cs-go" disabled={busy || saldo < BOTE} onClick={manda}>{saldo < BOTE ? 'No te llegan las piñitas' : <>Entrar con {BOTE}<small>Si acierta, ahora mismo te tocarían {tocaBote(q.bote + BOTE, [...van, nuevo], nuevo)}</small></>}</button></div>}
        </> : null}
      {van.length > 0 && <div className="fl-largas">{[...van].sort((a, b) => (b.who === me.id) - (a.who === me.id) || (q.copa ? (b.a === q.copa) - (a.a === q.copa) : 0)).map((b) => { const p = quien(d, b.who), si = q.copa === b.a, no = q.copa ? !si : estado(b.a) === 'Fuera'; return <p key={b.who} className={si ? 'ok' : no ? 'no' : ''}><Avatar name={p.name} emoji={p.emoji} size={26} mood={si ? 'happy' : 'idle'} /><span><b>{b.who === me.id ? 'Tú' : corto(p.name)}</b> {conEl(K(b.a).name, 'a')}</span><em>{si ? `+${tocaBote(q.bote, van, b)}` : no ? 'Fuera' : `${b.b} ${b.b > 1 ? 'partes' : 'parte'}`}</em></p> })}</div>}
    </div>
  )
}
const lista = (l) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} y ${l.at(-1)}` : l[0])
// Lo que se lleva puesto quien gana: la copa y la bota, junto a su cara en toda la app hasta la próxima
export function Premiados({ d }) {
  const p = usePremios(); if (!p) return null
  const fila = (nombre, titulo) => { const x = d.gente.find((g) => g.name === nombre); return x && <p><Avatar name={x.name} emoji={x.emoji} size={58} mood="happy" /><span><b>{corto(x.name)}</b><em>{titulo}</em></span></p> }
  return <div className="panel bt-premios"><h3>Desde hoy, en toda la app</h3>{fila(p.copa, `Gana ${TORNEO}`)}{fila(p.bota, 'La bota de oro: quien más goles ha marcado')}<p className="hint">Llevan la copa y la bota junto a su cara en el ranking, en el muro y en el casino, hasta que las gane otra persona. No se compran.</p></div>
}

// El cuadro de la copa: cuartos, semifinales, la final y el tercer puesto. onVer: tocar un partido acabado pone su repetición
export function Cuadro({ q, clubes, d, me, onVer }) {
  const P = parejas(q)
  const caja = (i) => { const r = q.res[i], pen = r && r[0] === r[1], ve = r && onVer && (() => onVer(q.h + COPA_EN[i])); return (
    <div key={i} className={`fl-caja ${r ? 'ya' : ''} ${ve ? 'repe' : ''} ${!r && q.res.length === i ? 'toca' : ''}`} onClick={ve || undefined}>{P[i].map((e, j) => { const k = e && club(e, clubes, d); return <p key={j} className={`${r ? (r[2] === e ? 'g' : 'p') : ''} ${k?.id === me.id ? 'yo' : ''}`}>{k ? <><Escudo e={k} size={22} /><b>{k.abr}</b><i>{r ? r[j] : ''}{pen && r[2] === e ? <sup>p</sup> : ''}</i></> : <span>…</span>}</p> })}{!r ? <small>{hora(q.h + COPA_EN[i])}</small> : ve ? <small>📼 Ver</small> : null}</div>) }
  return (
    <div className="fl-cuadro" role="group" aria-label="Cuadro de la copa">
      <div><h4>Cuartos</h4>{[0, 1, 2, 3].map(caja)}</div><div><h4>Semis</h4>{[4, 5].map(caja)}</div><div><h4>Final</h4>{caja(FINAL)}<div className="ter"><h4>Tercer puesto</h4>{caja(6)}</div></div>
      {q.res.some((r) => r[0] === r[1]) && <small className="pie">p: pasó en los penaltis</small>}
    </div>
  )
}

// La pestaña de la liga
export function Liga({ l, d, me, ahora, saldo, quedan, apostar, onVer }) {
  const abierta = l.larga && new Date(l.larga.cierra) - ahora > 0, otra = `${cuandoEs(l.hoyl, ahora)}`, porra = abierta && <PorraLiga {...{ l, d, me, ahora, saldo, quedan, apostar }} />
  if (!l.dia) return <><div className="cs-felt cr fb"><p className="cs-ask">La primera {LIGA} empieza {otra}</p></div>{porra}</>
  const K = (e) => club(e, l.clubes, d), mio = l.clubes.indexOf(me.id) + 1, van = l.res.length, esta = l.l === l.hoyl, fin = van >= PARTIDOS
  const mia = l.tabla.findIndex((t) => t[0] === mio), sig = l.pares.findIndex((p, j) => j >= van && p.includes(mio)), rival = !fin && sig >= 0 && l.pares[sig].find((e) => e !== mio), vieja = l.historia.find((x) => x[0] !== l.dia)
  return (
    <>
      <div className="cs-felt cr fb fl">
        <div className="cs-close"><b>🥇 {LIGA}{!esta && <small>Así acabó la del {fecha(l.dia)}</small>}</b><span>{!esta ? `Vuelve ${otra}` : fin ? 'Terminada' : `Jornada ${Math.min(JORNADAS, 1 + Math.floor(van / 7))} de ${JORNADAS}`}</span></div>
        {mio > 0 && <div className="fl-mio"><Escudo e={K(mio)} size={58} /><span><small>Tu club</small><b>{K(mio).name}</b><small>{!esta ? `Acabó en el puesto ${mia + 1}. En la próxima se empieza de cero` : van ? `${fin ? 'Ha acabado' : 'Va'} en el puesto ${mia + 1}` : 'Empieza de cero'}{rival ? `. Juega contra ${K(rival).name} ${cuandoEs(l.l + turnoLiga(Math.floor(sig / 7)), ahora)}` : esta && fin && l.h * TURNO * 1000 > ahora ? (mia < EN_COPA ? '. ¡Clasificado para la copa!' : '. En la próxima liga será') : ''}</small></span></div>}
        <table className="fl-tabla"><thead><tr><th>#</th><th>Club</th><th title="Partidos jugados">PJ</th><th title="Ganados, empatados y perdidos">G-E-P</th><th title="Diferencia de goles">DG</th><th>Pts</th></tr></thead>
          <tbody>{l.tabla.map(([e, pj, g, x, p, gf, gc, pts], i) => { const k = K(e), dg = gf - gc; return <tr key={e} className={`${van && i < EN_COPA ? 'pasa' : ''} ${van && i === EN_COPA - 1 ? 'corte' : ''} ${e === mio ? 'yo' : ''}`}><td>{van ? i + 1 : '·'}</td><td><Escudo e={k} size={26} /><span><b>{k.name}</b><small>{k.cap}</small></span></td><td>{pj}</td><td>{g}-{x}-{p}</td><td>{dg > 0 ? '+' : ''}{dg}</td><td><b>{pts}</b></td></tr> })}</tbody></table>
        <p className="fl-pie">Los {EN_COPA} primeros juegan {TORNEO}{l.h * TURNO * 1000 > ahora && ` ${cuandoEs(l.h, ahora)}`}</p>
      </div>
      {l.enjuego && <div className="panel"><h3>Apuestas a campeón de liga</h3>{l.enjuego.length ? <Largas apuestas={l.enjuego} clubes={l.clubes} d={d} me={me} /> : <p className="hint">Esta vez nadie se ha mojado.</p>}</div>}
      {porra}
      <Repeticiones {...{ l, d, me, onVer }} soloLiga />
      {vieja && <div className="panel"><h3>Campeones de liga</h3><Historia l={l} d={d} i={1} /></div>}
    </>
  )
}
const Historia = ({ l, d, i, mas = 0 }) => l.historia.filter((x) => x[i]).slice(0, 12).map((x) => { const k = club(x[i], l.clubes, d); return <div key={x[0]} className="cs-line"><Escudo e={k} size={32} /><span><b>{k.name}</b><em>{k.cap}</em></span><span className="cs-pot">{fecha(sumaDias(x[0], mas))}</span></div> })

// La pestaña de la copa. q: el cuadro de este ciclo, si ya lo hay
export function Copa({ l, q, d, me, ahora, saldo, apostar, onVer, propios }) {
  const esta = q && q.h === l.hoyh, ms = l.hoyh * TURNO * 1000 - ahora, dentro = esta && ms <= 0 && ahora < (l.hoyh + GALA) * TURNO * 1000
  return (
    <>
      <div className="cs-felt cr fb copa">
        <Rotulo sub={ms > 0 ? `${mayus(cuandoEs(l.hoyh, ahora))} · Faltan ${falta(ms)}` : dentro ? 'En juego' : esta && q.copa ? `La ha ganado ${conEl(club(q.copa, l.clubes, d).name)}` : 'Repartiendo la copa'} />
        {!q && (l.res.length > 0 ? <><Escena modo="previa" clubes={l.tabla.slice(0, EN_COPA).map((t) => club(t[0], l.clubes, d))} d={d} /><p className="cs-ask">Si la liga acabara ahora, estos serían los ocho</p></> : <p className="cs-ask">La noche después de la liga, a las {hora(l.hoyh)}: los ocho primeros de la {LIGA}, a vida o muerte</p>)}
        {q && !esta && <p className="cs-ask">Así fue la del {fecha(diaCopa(q.dia))}{q.copa ? `, que ganó ${conEl(club(q.copa, l.clubes, d).name)}` : ''}</p>}
        {q && <Cuadro {...{ q, d, me, onVer }} clubes={l.clubes} />}
      </div>
      {q && <Bote {...{ q, d, me, ahora, saldo, apostar }} clubes={l.clubes} />}
      <Premiados d={d} />
      {l.historia.some((x) => x[2]) && <div className="panel"><h3>Palmarés</h3><Historia l={l} d={d} i={2} mas={2} /></div>}
      <Normas l={l.hoyl} h={l.hoyh} propios={propios} />
    </>
  )
}
export const Normas = ({ l, h, propios }) => (
  <div className="panel rules"><h3>¿Cómo va esto?</h3>
    <p>Cada persona capitanea un club y juega siempre de delantera en él. {propios ? 'Los otros cuatro los ficha en «Mi club», y cuantas más estrellas suman, más opciones tienen.' : 'El resto del equipo se sortea en cada partido.'}</p>
    <p><b>Son tres noches, siempre a las {hora(l)}.</b> Las dos primeras, la {LIGA}, de {hora(l)} a {hora(l + NOCHE)}: {NOCHE} partidos de cada club por noche, y nadie repite rival. Los siete partidos de cada jornada van a la vez. Puedes ver y apostar en el que quieras, con {MAX_APUESTAS} apuestas por jornada entre todos.</p>
    <p>Al acabar la segunda se conocen los ocho que pasan. Ya se puede entrar en el bote y apostar a quién gana los cuartos.</p>
    <p>La tercera noche, a las {hora(h)}, {TORNEO}: la previa, cuatro cuartos, dos semifinales y el tercer puesto, con sus ruedas de prensa. La final, a las {horaFinal(h)}, y a las {hora(h + ACABA)} ha terminado. Si empatan hay penaltis, y ahí cada uno pasa la mitad de las veces.</p>
    {propios && <p>Esa misma noche, a las {hora(h + 15)}, abre el mercado de fichajes. Cierra a las 18:00 del día siguiente, antes de la nueva liga.</p>}
    <p>Las apuestas a resultado y a goleador cuentan solo el partido, sin los penaltis.</p></div>)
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
  return <div className={`cr-tele fl-escena ${modo}`}><canvas ref={ref} role="img" aria-label={campeon ? `${campeon.cap} levanta la copa con ${conEl(campeon.name)}` : 'La copa, rodeada de los ocho capitanes'} />{children}</div>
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
