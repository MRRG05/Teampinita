import { useEffect, useRef, useState } from 'react'
import { Avatar } from '../caras'
import { corto, fmtCuota, quien } from '../casino'
import { ACABA, COPA_EN, DIA, FINAL, LIGA, MAX_APUESTAS, MERCADO, NOCHE, PARTIDOS, PREMIO_MAX, RONDA, TORNEO, TURNO, citas, conEl, cuandoEs, hora, horaFinal, idLiga, premio, queDia } from '../futbol'
import { club } from '../futbolClubes'
import { sfx } from '../games/sfx'
import { Fichas } from './Casino'
import { Bote, Escudo, MesaLarga, diaCopa, falta, fecha, mayus } from './FutbolLiga'
import { fachada } from './copaArt'

// El calendario de un ciclo, noche a noche: la víspera con el mercado, dos de liga y la copa. otra: si detrás viene otro, su mercado abre al acabar la copa. sinVispera: para poner dos seguidos
const enDia = (s, o) => new Date(s * TURNO * 1000).toLocaleDateString('es-ES', { ...o, timeZone: 'Europe/Madrid' })
export function Agenda({ l, h, otra, ahora, sinVispera }) {
  const v = ahora / 1000 / TURNO, dias = [...(sinVispera ? [] : [[l - DIA + MERCADO[0], '🔁', 'Mercado', DIA - MERCADO[0] + MERCADO[1]]]), [l, '🥇', 'Liga', NOCHE], [l + DIA, '🥇', 'Liga', NOCHE], [h, '🍍', 'Copa', ACABA, otra ? '22:00, mercado' : `${horaFinal(h)}, la final`]], toca = (!sinVispera || v >= l) && dias.find((x) => v < x[0] + x[3])
  return <div className={`fz-agenda ${sinVispera ? 'tres' : ''}`}>{dias.map((x) => <p key={x[0]} className={`${x === toca ? 'toca' : v >= x[0] + x[3] ? 'ya' : ''} ${x[2] === 'Copa' ? 'copa' : ''}`}><small>{enDia(x[0], { weekday: 'short' }).slice(0, 3)}</small><strong>{enDia(x[0], { day: 'numeric' })}</strong><i>{x[1]}</i><b>{x[2]}</b><em>{v >= x[0] && x === toca ? (x[2] === 'Mercado' ? 'Abierto' : 'Ahora') : hora(x[0])}</em>{x[4] && <span>{x[4]}</span>}</p>)}</div>
}
// El estadio fuera de horario: cuándo abre, lo que se puede apostar por adelantado, el pique de la noche y las repeticiones
export function Cerrado({ c, l, d, me, ahora, saldo, quedan, apostar, A, onVer, onPiques, onClub }) {
  const v = Math.floor(ahora / 1000 / TURNO), [toca, que] = citas(c, v)[0] || [], fin = v >= c.h + ACABA, L = fin && c.otra ? c.otra : c.l, sinMas = fin && !c.otra
  const mercado = [c.l, c.otra].filter(Boolean).find((x) => v >= x - DIA + MERCADO[0] && v < x + MERCADO[1]), cual = que === 'copa' ? TORNEO : `${LIGA}, ${toca === c.l + DIA || (c.otra && toca === c.otra + DIA) ? 'segunda' : 'primera'} noche`
  const q = c.cuadro, abiertaLiga = l?.larga && new Date(l.larga.cierra) - ahora > 0, abiertaCopa = q && ahora < q.h * TURNO * 1000, van = !!q && !fin
  return (
    <>
      <div className={`cs-felt cr fb ${van ? 'copa' : ''}`}>
        <Fachada hasta={toca ? toca * TURNO * 1000 : null} ahora={ahora} />
        {toca ? <><p className="fz-toca"><small>{mayus(cuandoEs(toca, ahora))}</small><b>{cual}</b></p><Agenda l={L} h={c.h + L - c.l} otra={L === c.l ? c.otra : null} ahora={ahora} /></>
          : <p className="fz-toca"><small>Se acabó la temporada</small><b>{q?.copa ? `La última copa es ${conEl(club(q.copa, c.clubes, d).name, 'de')}` : 'Hasta la próxima'}</b></p>}
        <p className="cs-ask">{sinMas ? 'Quedan las repeticiones, el palmarés y un reno muy bien alimentado.' : van ? `La liga es ${conEl(club(q.liga, c.clubes, d).name, 'de')}. Ahora, a por la Piña de Plata.` : v >= c.l && v < c.h ? 'Media liga jugada. Los ocho primeros pasan a la copa.' : mercado ? 'El estadio duerme, pero el mercado está abierto. Date una vuelta por tu club.' : 'Ahora mismo solo hay un reno comiéndose el césped.'}</p>
      </div>
      {onClub && c.clubes.includes(me.id) && <button className={`fz-club ${mercado ? 'abierto' : ''}`} onClick={onClub}><Escudo e={club(c.clubes.indexOf(me.id) + 1, c.clubes, d)} size={44} /><span><b>{club(c.clubes.indexOf(me.id) + 1, c.clubes, d).name}</b><small>{mercado ? `Mercado abierto: cierra en ${falta((mercado + MERCADO[1]) * TURNO * 1000 - ahora)}` : 'Tu equipo, tu camiseta y el mercado'}</small></span><i>▶</i></button>}
      {q && <Bote {...{ q, d, me, ahora, saldo, apostar }} clubes={c.clubes} />}
      {abiertaCopa && <Quiniela {...{ q, d, me, ahora, saldo, quedan, apostar }} clubes={c.clubes} />}
      {l && ahora < l.hoyh * TURNO * 1000 && l.clubes.includes(me.id) && <MiPique {...{ A, me, l, ahora, onPiques }} />}
      {abiertaLiga && !abiertaCopa && <PorraLiga {...{ l, d, me, ahora, saldo, quedan, apostar }} />}
      {l?.dia && <Repeticiones {...{ l, d, me, onVer }} />}
    </>
  )
}
// Con equipos propios, cada club paga según sus estrellas, y mientras el mercado esté abierto (o vaya a abrirse antes de la liga) no se apuesta: cuotas llega vacío
export const PorraLiga = ({ l, d, me, ahora, saldo, quedan, apostar }) => { const { cuotas } = l.larga, iguales = cuotas && new Set(cuotas).size === 1; return (
  <div className="cs-felt cr fb"><div className="cs-close"><b>🎟️ Campeón de liga</b><span>{cuotas ? `Cierra en ${falta(new Date(l.larga.cierra) - ahora)}` : 'En espera'}</span></div>
    {cuotas ? <MesaLarga titulo="¿Quién va a ganar la liga?" nota={`${iguales ? 'Nadie sabe cómo va a venir cada club, así que todos pagan lo mismo.' : 'Paga menos quien tiene más estrellas.'} Se cobra ${cuandoEs(l.larga.slot, ahora)}.`} ops={cuotas.map((o, i) => [i + 1, o])} apuestas={l.larga.apuestas} clubes={l.clubes} {...{ d, me, saldo, quedan }} apostar={(kind, a, stake) => apostar(kind, a, null, stake, l.larga.slot)} />
      : <p className="cs-ask">Se abre cuando cierre el mercado de fichajes, con los equipos ya hechos</p>}</div>) }

// Los cuatro cuartos, por adelantado: a quién pasa. Lo demás de cada partido se apuesta cuando le toca
export function Quiniela({ q, clubes, d, me, ahora, saldo, quedan, apostar }) {
  const [sel, setSel] = useState(null), [stake, setStake] = useState(20), [busy, setBusy] = useState(false), K = (e) => club(e, clubes, d), [i, g] = sel || [], u = sel && q.antes[i]
  const odds = u?.gana[g - 1], mias = u ? u.apuestas.filter((b) => b.who === me.id) : [], max = odds ? Math.min(100, saldo, Math.floor(PREMIO_MAX / odds / 10) * 10) : 0, bet = [100, 50, 20, 10].find((n) => n <= Math.min(stake, max)) || 0
  if (!q.antes) return null
  async function manda() { setBusy(true); if (await apostar('gana', g, null, bet, q.h + 1 + i)) setSel(null); setBusy(false) }
  return (
    <div className="cs-felt cr fb copa">
      <div className="cs-close"><b>🎟️ Los cuartos</b><span>{mayus(cuandoEs(q.h, ahora))}</span></div>
      <p className="cs-ask">¿Quién pasa en cada uno?</p>
      <div className="fz-quin">{q.antes.map((x, n) => <div key={n}><small>{hora(q.h + 1 + n)}{x.apuestas.length > 0 && `. ${x.apuestas.length} ${x.apuestas.length > 1 ? 'apuestas' : 'apuesta'}`}</small><div className="fz-par">{[1, 2].map((e) => { const k = K(q.cuartos[n * 2 + e - 1]), mia = x.apuestas.some((b) => b.who === me.id && b.kind === 'gana' && b.a === e); return (
        <button key={e} className={`${i === n && g === e ? 'sel' : ''} ${mia ? 'mia' : ''}`} aria-pressed={i === n && g === e} disabled={!x.gana[e - 1]} onClick={() => { sfx.tap(); setSel(i === n && g === e ? null : [n, e]) }}><Escudo e={k} size={30} /><b>{k.name}</b><em>{mia && '🎟️ '}{x.gana[e - 1] ? fmtCuota(x.gana[e - 1]) : '·'}</em></button>) })}</div></div>)}</div>
      {sel && odds && (mias.length < MAX_APUESTAS ? <div className="cs-bet"><p><b>Pasa {conEl(K(q.cuartos[i * 2 + g - 1]).name)}</b> <em>{fmtCuota(odds)}</em></p><Fichas value={bet} onChange={setStake} max={max} opts={[10, 20, 50, 100]} todo={false} />
        <button className="cs-go" disabled={busy || !bet} onClick={manda}>{!bet ? 'No te llegan las piñitas' : <>Apostar {bet}<small>Si aciertas, cobras {premio({ stake: bet, odds, regalo: quedan > 0 })}</small></>}</button></div> : <p className="cs-ask">Ya llevas {MAX_APUESTAS} apuestas en ese partido.</p>)}
    </div>
  )
}

function MiPique({ A, me, l, ahora, onPiques }) {
  const mio = l.piques[me.id] || '', [txt, setTxt] = useState(mio), [busy, setBusy] = useState(false), limpio = txt.replace(/\s+/g, ' ').trim()
  async function manda() { setBusy(true); try { onPiques(await A.futbolPique(limpio)); sfx.star() } catch (e) { onPiques(null, e.message) } setBusy(false) }
  return (
    <div className="cs-felt cr fb copa fz-pique">
      <div className="cs-close"><b>🎤 Tu pique para la copa</b><span>Hasta {queDia(l.hoyh, ahora)}, {hora(l.hoyh)}</span></div>
      <p className="fl-nota" style={{ margin: 0 }}>Si tu club llega a {TORNEO}, tu muñeco lo suelta en la previa. Y en la rueda de prensa te lo recuerdan.</p>
      <textarea value={txt} maxLength={90} rows={2} placeholder="Os vais a enterar…" aria-label="Tu pique" onChange={(e) => setTxt(e.target.value)} />
      <button className="cs-go" disabled={busy || limpio === mio} onClick={manda}>{limpio === mio && mio ? 'Guardado' : !limpio && mio ? 'Quitarlo' : 'Dejarlo dicho'}<small>{90 - txt.length} letras más</small></button>
    </div>
  )
}

// Todos los partidos acabados del último ciclo jugado: la copa, de la final para atrás, y la liga por jornadas
export function Repeticiones({ l, d, me, onVer, soloLiga }) {
  const hechas = Math.floor(l.res.length / 7), [J, setJ] = useState(null), j = Math.min(J ?? hechas - 1, hechas - 1), K = (e) => club(e, l.clubes, d), q = l.cuadro
  if (!hechas) return null
  const fila = (id, [e1, e2], [a, b, pasa], que) => { const k = [K(e1), K(e2)], g = pasa ? (pasa === e1 ? 0 : 1) : a > b ? 0 : a < b ? 1 : -1; return <button key={id} className={k.some((x) => x.id === me.id) ? 'yo' : ''} onClick={() => onVer(id)} aria-label={`Ver ${que}: ${k[0].name} ${a}, ${k[1].name} ${b}`}><span className={g === 0 ? 'g' : ''}>{k[0].name}</span><Escudo e={k[0]} size={26} /><b>{a} - {b}</b><Escudo e={k[1]} size={26} /><span className={g === 1 ? 'g' : ''}>{k[1].name}</span><i>▶️</i></button> }
  const gana = (i) => q.res[i][2], pierde = (i) => cruce(i).find((e) => e !== gana(i)), cruce = (i) => (i < 4 ? q.cuartos.slice(i * 2, i * 2 + 2) : i < 6 ? [gana((i - 4) * 2), gana((i - 4) * 2 + 1)] : i === FINAL ? [gana(4), gana(5)] : [pierde(4), pierde(5)])
  const nombre = (i) => RONDA[i < 4 ? 'cuartos' : i < 6 ? 'semis' : i === FINAL ? 'final' : 'tercero']
  return (
    <div className="panel">
      <h3>📼 Repeticiones</h3>
      <p className="hint">Toca un partido para verlo entero, a la hora que quieras.{l.l !== l.hoyl && ' Son los de la última liga y la última copa.'}</p>
      <div className="fz-repes">
        {!soloLiga && q && [...q.res.keys()].reverse().map((i) => [nombre(i) !== (i + 1 < q.res.length ? nombre(i + 1) : '') && <h4 key={`t${i}`}>{nombre(i)}</h4>, fila(l.h + COPA_EN[i], cruce(i), q.res[i], nombre(i))])}
        <div className="fz-jor"><button aria-label="Jornada anterior" disabled={j < 1} onClick={() => setJ(j - 1)}>◀</button><b>Jornada {j + 1}</b><button aria-label="Jornada siguiente" disabled={j >= hechas - 1} onClick={() => setJ(j + 1)}>▶</button></div>
        {[0, 1, 2, 3, 4, 5, 6].map((p) => j * 7 + p).filter((x) => x < l.res.length && x < PARTIDOS).map((x) => fila(idLiga(l.l, x, l.tele), l.pares[x], l.res[x], `la jornada ${j + 1}`))}
      </div>
    </div>
  )
}

// La fachada, con el marcador luminoso descontando
function Fachada({ hasta, ahora }) {
  const ref = useRef(null), h = useRef(null); h.current = { hasta, off: ahora - Date.now() }
  useEffect(() => {
    const cv = ref.current, E = Math.min(2.6, Math.max(1.5, (cv.clientWidth / 360) * (devicePixelRatio || 1))), g = cv.getContext('2d'), sin = matchMedia('(prefers-reduced-motion: reduce)').matches; cv.width = 360 * E; cv.height = 232 * E
    const T = Date.now() + h.current.off, pinta = fachada({ escala: E, hora: +new Date(T).toLocaleTimeString('es-ES', { hour: '2-digit', hour12: false, timeZone: 'Europe/Madrid' }) }); let raf = 0, antes = 0
    const loop = () => { raf = requestAnimationFrame(loop); const ya = performance.now(); if (document.visibilityState !== 'visible' || ya - antes < (sin ? 500 : 40)) return; antes = ya; const s = h.current.hasta && Math.max(0, Math.ceil((h.current.hasta - Date.now() - h.current.off) / 1000)), dos = (n) => String(n).padStart(2, '0'); g.setTransform(E, 0, 0, E, 0, 0); pinta(g, sin ? 1 : ya / 1000, s == null ? 'FIN' : `${dos(Math.floor(s / 3600))}:${dos(Math.floor(s / 60) % 60)}:${dos(s % 60)}`) }
    loop(); return () => cancelAnimationFrame(raf)
  }, [])
  return <div className="fz-tele"><canvas ref={ref} role="img" aria-label="El estadio, cerrado, con un reno en la puerta" /></div>
}

// Los pichichis: los de este ciclo (o los del último jugado) y la bota, que los junta todos
export function Goles({ l, d }) {
  const P = (id) => quien(d, id), top = l.goles.slice(0, 3), ya = l.historia.find((x) => x[0] === l.dia)?.[3]
  const lista = (x, de) => x.map(([id, n], i) => <div key={id} className="cs-line"><Avatar name={P(id).name} emoji={P(id).emoji} size={32} /><span><b>{i + de}. {corto(P(id).name)}</b></span><span className="cs-pot">{n} {n > 1 ? 'goles' : 'gol'}</span></div>)
  return (
    <>
      <div className="cs-felt cr fb">
        <div className="cs-close"><b>👟 Pichichi{l.l !== l.hoyl && l.dia && <small>De la copa del {fecha(diaCopa(l.dia))}</small>}</b><span>{ya ? 'Definitivo' : l.goles.length ? 'Va así' : 'Sin goles'}</span></div>
        {top.length > 0 ? <div className="fg-podio">{[1, 0, 2].map((i) => top[i] && <div key={i} className={`p${i + 1}`}><Avatar name={P(top[i][0]).name} emoji={P(top[i][0]).emoji} size={i ? 60 : 82} mood="happy" /><b>{corto(P(top[i][0]).name)}</b><em>{top[i][1]}</em><small>{i ? `${i + 1}.º` : '👟 Pichichi'}</small></div>)}</div> : <p className="cs-ask">Todavía no ha marcado nadie. Todo se andará.</p>}
        <p className="fl-nota" style={{ margin: 0 }}>Cuentan los goles de la liga y de la copa, con cualquier camiseta. Hay quien juega en varios campos a la vez: es la magia de la Navidad.</p>
      </div>
      {l.goles.length > 3 && <div className="panel"><h3>Los demás</h3>{lista(l.goles.slice(3), 4)}</div>}
      {l.bota.length > 0 && <div className="panel"><h3>🏅 La Bota de Piña</h3><p className="hint">Todos los goles desde la primera liga. Se actualiza al acabar cada copa.</p>{lista(l.bota, 1)}</div>}
      {l.historia.some((x) => x[3]) && <div className="panel"><h3>Pichichis de otras copas</h3>{l.historia.filter((x) => x[3] && x[0] !== l.dia).slice(0, 12).map((x) => <div key={x[0]} className="cs-line"><Avatar name={P(x[3]).name} emoji={P(x[3]).emoji} size={32} /><span><b>{corto(P(x[3]).name)}</b></span><span className="cs-pot">{fecha(diaCopa(x[0]))}</span></div>)}</div>}
    </>
  )
}
