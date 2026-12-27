import { useEffect, useMemo, useRef, useState } from 'react'
import { MOTIVO, RITMOS, acabadas, botin, casilla, esBlanca, nombre, num, piezas, reloj, ritmo, verAj } from '../ajedrez'
import { piezaSrc } from '../ajedrezArt'
import { Avatar } from '../caras'
import { corto, quien, vistos } from '../casino'
import Confeti from '../confeti'
import { fanfarria } from '../fanfarria'
import { MuteBtn, Titulo } from '../games/portada'
import { sfx, synth } from '../games/sfx'
import { ask, notify, useAtras, useOcupado, useWakeLock } from '../ui'
import { fmtLeft } from '../util'
import { Pin } from './CasinoHoy'
import { Caras, Fichas } from './Casino'
import './ajedrez.css'

const madera = (come) => { synth.tone(come ? 190 : 260, 0.07, 'triangle', 0.2, 120); synth.noise(0.05, come ? 0.4 : 0.22, 2600, 500) }
const rival = (g, me) => (g.a === me.id ? g.b : g.a)
const enTablero = (g) => [...g.tablero]

// Sala de ajedrez del casino: retos entre dos con piñitas. No da puntos de la liga.
export default function Ajedrez({ A, me, d, reload }) {
  const [aj, setAj] = useState(d.ajedrez)
  const [ver, setVer] = useState(null) // la partida abierta
  const [prep, setPrep] = useState(null) // lo que trae puesto el formulario al pedir la revancha
  const abiertas = useRef(new Set()), off = useRef(d.offset)
  const pon = (x) => { if (!x?.on) return; off.current = new Date(x.now) - Date.now(); setAj(x) }
  useEffect(() => { if (d.ajedrez?.on) setAj(d.ajedrez) }, [d.ajedrez])
  const mirar = () => A.ajedrez().then(pon).catch(() => {})
  // Aquí dentro se mira más a menudo que en el resto de la app, por si aceptan un reto
  useEffect(() => { if (ver) return; const i = setInterval(() => document.visibilityState === 'visible' && mirar(), 8000); return () => clearInterval(i) }, [A, !!ver])
  const ahora = () => Date.now() + off.current
  const mias = aj.vivas.filter((g) => g.a === me.id || g.b === me.id), otras = aj.vivas.filter((g) => !mias.includes(g))
  const para = aj.retos.filter((g) => g.a !== me.id), espero = aj.retos.filter((g) => g.a === me.id)
  // Una rápida recién aceptada se abre sola: el reloj no espera
  useEffect(() => { const g = mias.find((x) => x.ritmo === 'rapida' && x.n < 2 && !abiertas.current.has(x.id)); if (g && !ver) { sfx.star(); abrir(g) } }, [aj])
  const abrir = (g) => { abiertas.current.add(g.id); setVer(g) }
  const hacer = async (f) => { try { const x = await f(); await Promise.all([mirar(), reload()]); return x } catch (e) { notify(e.message); mirar() } }
  const aceptar = async (g) => { const x = await hacer(() => A.ajedrezAceptar(g.id)); if (x) { sfx.star(); abrir(x) } }
  const quitar = async (g, t) => { if (await ask(t, { ok: 'Sí' })) hacer(() => A.ajedrezQuitar(g.id)) }
  const n = (id) => corto(quien(d, id).name), fuera = acabadas({ ajedrez: aj }, me)[0] // acabó sin que yo la viera
  return (
    <>
      {fuera && <button className="tr-new" onClick={() => abrir(fuera)}><i className="rt-ico">{!fuera.ganador ? '🤝' : fuera.ganador === me.id ? '👑' : '🏳️'}</i><span><b>{!fuera.ganador ? `Tablas con ${n(rival(fuera, me))}` : fuera.ganador === me.id ? `¡Le has ganado a ${n(rival(fuera, me))}!` : `${n(fuera.ganador)} te ha ganado`}</b><small>Toca para ver cómo ha acabado</small></span></button>}
      {para.map((g) => (
        <div key={g.id} className="panel rt-in">
          <Avatar name={quien(d, g.a).name} emoji={quien(d, g.a).emoji} size={52} mood="happy" />
          <span><b>{n(g.a)} {g.b ? 'te reta' : 'reta a quien se atreva'}</b><small>♟️ {ritmo(g.ritmo).name} · quedan {fmtLeft(new Date(g.hasta) - ahora())}</small></span>
          <Pin n={g.stake} />
          <div className="row">{g.b && <button className="btn small" onClick={() => quitar(g, `¿Pasas del reto de ${n(g.a)}?`)}>Paso</button>}<button className="btn small primary" disabled={g.stake > d.yo.saldo} onClick={() => aceptar(g)}>{g.stake > d.yo.saldo ? 'No te llega' : 'Acepto'}</button></div>
        </div>
      ))}
      {mias.length > 0 && <div className="panel"><h3>Tus partidas</h3>{mias.map((g) => <Ficha key={g.id} g={g} d={d} me={me} ahora={ahora()} onClick={() => abrir(g)} />)}</div>}
      <Lanzar key={prep?.k} A={A} me={me} d={d} prep={prep} llenos={espero.length >= 3} hacer={hacer} />
      {espero.length > 0 && <div className="panel"><h3>Esperando respuesta</h3>{espero.map((g) => (
        <div key={g.id} className="cs-line"><i className="rt-ico">{ritmo(g.ritmo).icon}</i><span><b>{g.b ? `A ${n(g.b)}` : 'A quien se atreva'}</b><small>{g.stake} piñitas · quedan {fmtLeft(new Date(g.hasta) - ahora())}</small></span><button className="btn small" onClick={() => quitar(g, '¿Retiras el reto?')}>Retirar</button></div>
      ))}</div>}
      {otras.length > 0 && <div className="panel"><h3>Jugando ahora</h3>{otras.map((g) => <Ficha key={g.id} g={g} d={d} me={me} ahora={ahora()} onClick={() => abrir(g)} />)}</div>}
      {aj.marca.length > 0 && <div className="panel"><h3>Quién manda en el tablero</h3><table className="cs-cuentas aj-marca"><thead><tr><th /><th>Gana</th><th>Tablas</th><th>Pierde</th></tr></thead><tbody>{aj.marca.map((x) => <tr key={x.id}><td>{corto(quien(d, x.id).name)}</td><td>{x.g}</td><td>{x.t}</td><td>{x.p}</td></tr>)}</tbody></table></div>}
      {aj.ultimas.length > 0 && <div className="panel"><h3>Últimas partidas</h3>{aj.ultimas.map((g) => (
        <button key={g.id} className="cs-line rt-old" onClick={() => abrir(g)}><i className="rt-ico">{g.ganador ? '👑' : '🤝'}</i><span>{g.ganador ? <em><b>{n(g.ganador)}</b> le gana {g.stake} a <b>{n(g.ganador === g.a ? g.b : g.a)}</b></em> : <em>Tablas entre <b>{n(g.a)}</b> y <b>{n(g.b)}</b></em>}</span><small>Ver</small></button>
      ))}</div>}
      <div className="panel rules"><h3>¿Cómo va?</h3>
        <p>Cada uno pone las piñitas al aceptar y quien gana se lo lleva todo. En tablas, cada uno recupera lo suyo.</p>
        <p>Toca una pieza y verás dónde puede ir. Si se te acaba el tiempo, pierdes. Si alguien no llega a hacer su primera jugada, la partida se anula y no se pierde nada.</p>
        <p>La primera vez los colores van a suertes; después, os turnáis las blancas.</p>
      </div>
      {ver && <Partida key={ver.id} A={A} me={me} d={d} ini={ver} onClose={() => { setVer(null); mirar(); reload() }} onOtra={(g) => { setVer(null); mirar(); reload(); setPrep({ k: Date.now(), to: rival(g, me), stake: g.stake, ritmo: g.ritmo }); setTimeout(() => document.querySelector('.aj-lanzar')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 200) }} />}
    </>
  )
}

const Mini = ({ g, vuelta }) => { const T = enTablero(g); if (vuelta) T.reverse(); return <i className="aj-mini" aria-hidden="true">{T.map((p, i) => <i key={i} className={(i + Math.floor(i / 8)) % 2 ? 'o' : ''}>{p !== '.' && <img src={piezaSrc(p)} alt="" />}</i>)}</i> }

function Ficha({ g, d, me, ahora, onClick }) {
  const mia = g.a === me.id || g.b === me.id, toca = g.toca === me.id, n = (id) => corto(quien(d, id).name)
  return (
    <button className={`cs-line aj-ficha ${toca ? 'toca' : ''}`} onClick={onClick}>
      <Mini g={g} vuelta={mia && g.blancas !== me.id} />
      <span><b>{mia ? `Contra ${n(rival(g, me))}` : `${n(g.a)} y ${n(g.b)}`}</b><em>{toca ? '¡Te toca!' : `Mueve ${n(g.toca)}`}</em><small>{ritmo(g.ritmo).icon} Quedan {fmtLeft(new Date(g.hasta) - ahora)} · {g.stake} piñitas</small></span>
      <small className="ir">{toca ? 'Jugar' : 'Ver'}</small>
    </button>
  )
}

function Lanzar({ A, me, d, prep, llenos, hacer }) {
  const [k, setK] = useState(prep?.ritmo || 'calma'), [to, setTo] = useState(prep?.to ?? null), [stake, setStake] = useState(prep?.stake || 10), [busy, setBusy] = useState(false)
  useOcupado(to != null || busy)
  const bet = Math.min(stake, d.yo.saldo)
  async function send() {
    setBusy(true)
    const ok = await hacer(async () => { await A.ajedrezRetar(to || null, bet, k); return true })
    setBusy(false)
    if (ok) { sfx.star(); setTo(null); notify(to ? `Reto enviado. En cuanto ${corto(quien(d, to).name)} acepte, empieza la partida.` : 'Reto lanzado. El primero que pique, juega.') }
  }
  return (
    <div className="cs-felt aj-lanzar">
      <div className="cs-close"><b>{prep ? 'La revancha' : 'Retar al ajedrez'}</b><span>{llenos ? 'Ya tienes 3 esperando' : 'Uno contra uno'}</span></div>
      <div className="cs-kinds aj-ritmos">{RITMOS.map((x) => <button key={x.k} className={k === x.k ? 'on' : ''} aria-pressed={k === x.k} onClick={() => { sfx.tap(); setK(x.k) }}><i>{x.icon}</i>{x.name}</button>)}</div>
      <p className="cs-ask">{ritmo(k).how}</p>
      <button className={`rt-any ${to === 0 ? 'on' : ''}`} aria-pressed={to === 0} onClick={() => { sfx.tap(); setTo(0) }}>📣 Contra quien se atreva</button>
      <Caras d={d} off={[me.id]} sel={to ? [to] : []} onPick={setTo} />
      <div className="cs-bet">
        <Fichas value={bet} onChange={setStake} max={d.yo.saldo} />
        <button className="cs-go" disabled={to == null || bet < 5 || busy || llenos} onClick={send}>{llenos ? 'Espera a que te contesten' : to == null ? 'Elige rival' : bet < 5 ? 'No te llegan las piñitas' : <>{to ? `Retar a ${corto(quien(d, to).name)}` : 'Lanzar el reto'}<small>{bet} piñitas cada uno. El que gana se lo lleva todo.</small></>}</button>
      </div>
    </div>
  )
}

// La partida, a pantalla completa. Sirve también para mirar las de otros y para repasar las acabadas
function Partida({ A, me, d, ini, onClose, onOtra }) {
  const [g, setG] = useState(null)
  const [sel, setSel] = useState(null) // casilla elegida
  const [drag, setDrag] = useState(null) // { s, x, y } mientras se arrastra
  const [corona, setCorona] = useState(null) // { f, t } esperando a elegir pieza
  const [ply, setPly] = useState(null) // jugada que se repasa; null = la actual
  const [visto, setVisto] = useState(false) // el cartel del final, ya cerrado
  const [sabido] = useState(() => (vistos(me.id).aj || []).includes(ini.id)) // y si ya se vio otro día
  const [now, setNow] = useState(Date.now())
  const ref = useRef(null), off = useRef(d.offset), G = useRef(null), antes = useRef(null), enviando = useRef(false), vivo = useRef(true)
  const mia = ini.a === me.id || ini.b === me.id
  const pon = (x) => { if (!vivo.current || !x?.jugadas || (G.current && x.v < G.current.v)) return; off.current = new Date(x.now) - Date.now(); G.current = x; setG(x) }
  useEffect(() => { vivo.current = true; return () => { vivo.current = false } }, [])
  // Un respiro antes del cartel: se ve la última jugada y el toque que la hizo no lo cierra sin querer
  const [listo, setListo] = useState(false)
  useEffect(() => { if (g?.status !== 'fin') return; if (mia) verAj(me, g.id); const t = setTimeout(() => setListo(true), 1100); return () => clearTimeout(t) }, [g?.status])
  // Se pregunta más a menudo cuando mueve el otro y hay reloj; con la app en segundo plano, nada
  useEffect(() => {
    let t = 0, alto = false
    const ciclo = async () => {
      if (document.visibilityState === 'visible' && !enviando.current) { try { const x = await A.ajedrezVer(ini.id, G.current?.v ?? null); if (!alto && !enviando.current) pon(x) } catch (e) { if (!G.current && e.code === 'P0001') { notify(e.message); return onClose() } } }
      const c = G.current
      if (alto || c?.status === 'fin') return
      t = setTimeout(ciclo, !c ? 2000 : (c.ritmo === 'rapida' ? 1500 : 5000) * (c.toca === me.id || !mia ? 2.5 : 1))
    }
    ciclo()
    const ya = () => { if (document.visibilityState === 'visible') { clearTimeout(t); ciclo() } }
    document.addEventListener('visibilitychange', ya)
    return () => { alto = true; clearTimeout(t); document.removeEventListener('visibilitychange', ya) }
  }, [A, ini.id])
  const fin = g?.status === 'fin', rapida = ini.ritmo === 'rapida'
  useEffect(() => { if (fin) return; const i = setInterval(() => setNow(Date.now()), rapida ? 250 : 5000); return () => clearInterval(i) }, [fin])
  useWakeLock(mia && rapida && !!g && !fin)
  useOcupado(true)
  useAtras(true, onClose)

  const J = g?.jugadas || [], k = ply ?? J.length
  const { T, vivas, comidas, ult } = useMemo(() => piezas(J, k), [g?.v, J.length, k])
  // Sonidos: al llegar una jugada nueva, sea de quien sea
  useEffect(() => {
    if (!g) return
    const p = antes.current; antes.current = { n: J.length, fin }
    if (!p) return
    if (J.length > p.n) { madera(piezas(J).ult?.come); if (g.jaque && !fin) setTimeout(() => synth.tone(880, 0.25, 'triangle', 0.12, 620), 120); setPly(null) }
    if (fin && !p.fin) { setSel(null); setDrag(null); setCorona(null); setTimeout(() => (g.ganador === me.id ? fanfarria.tachan(true) : g.ganador && mia ? sfx.bad() : sfx.star()), 1100) }
  }, [g])

  if (!g) return <div className="aj-show" role="dialog" aria-modal="true" aria-label="Partida de ajedrez"><div className="loading">Colocando las piezas…</div><button className="btn" onClick={onClose}>Volver</button></div>

  const blancas = !mia || g.blancas === me.id // el lado que se ve abajo
  const abajo = mia ? me.id : g.blancas, arriba = abajo === g.a ? g.b : g.a
  const toca = !fin && g.toca === me.id && ply == null && g.legales.length > 0
  const van = sel != null && toca ? [...new Set(g.legales.filter((m) => num(m) === sel).map((m) => num(m.slice(2))))] : []
  const xy = (s) => (blancas ? [s % 8, Math.floor(s / 8)] : [7 - (s % 8), 7 - Math.floor(s / 8)])
  const rey = g.jaque && k === J.length && vivas.find((x) => x.p === (g.turno === 'w' ? 'K' : 'k'))?.s
  const n = (id) => corto(quien(d, id).name)
  const ms = (w) => (!fin && g.turno === (w ? 'w' : 'b') ? new Date(g.hasta) - now - off.current : rapida ? (w ? g.ms_w : g.ms_b) : null)

  async function mover(f, t, pr) {
    const cand = g.legales.filter((m) => num(m) === f && num(m.slice(2)) === t)
    if (!cand.length) return
    if (cand.length > 1 && !pr) return setCorona({ f, t })
    const m = casilla(f) + casilla(t) + (pr || '')
    setSel(null); setCorona(null)
    const era = g
    enviando.current = true
    setG({ ...g, jugadas: [...J, m], legales: [], jaque: false, turno: g.turno === 'w' ? 'b' : 'w', toca: arriba, tablas: g.tablas === me.id ? me.id : null, hasta: new Date(now + off.current + (rapida ? (blancas ? g.ms_b : g.ms_w) : 864e5)).toISOString() }) // se ve ya; el servidor confirma enseguida
    try { pon(await A.ajedrezMover(g.id, J.length, m)) } catch (e) { setG(era); antes.current = { n: J.length, fin: false }; notify(e.code === 'P0001' ? e.message : 'No ha llegado la jugada. Prueba otra vez.') }
    enviando.current = false
  }
  const casa = (e) => { const r = ref.current.getBoundingClientRect(), x = Math.floor(((e.clientX - r.left) / r.width) * 8), y = Math.floor(((e.clientY - r.top) / r.height) * 8); return x < 0 || y < 0 || x > 7 || y > 7 ? null : blancas ? y * 8 + x : (7 - y) * 8 + 7 - x }
  const pos = (e) => { const r = ref.current.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * 800 - 50, y: ((e.clientY - r.top) / r.height) * 800 - 50 } }
  function baja(e) {
    if (!toca || corona) return
    const s = casa(e); if (s == null) return
    if (van.includes(s)) return mover(sel, s)
    if (T[s] && esBlanca(T[s].p) === blancas) { sfx.tap(); setDrag({ s, ...pos(e), era: sel === s, ini: [e.clientX, e.clientY], lejos: false }); setSel(s); try { ref.current.setPointerCapture(e.pointerId) } catch {} } else setSel(null)
  }
  const arrastra = (e) => { if (drag) setDrag({ ...drag, ...pos(e), lejos: drag.lejos || Math.hypot(e.clientX - drag.ini[0], e.clientY - drag.ini[1]) > 8 }) }
  function suelta(e) {
    if (!drag) return
    const s = casa(e); setDrag(null)
    if (s != null && s !== drag.s && van.includes(s)) mover(drag.s, s)
    else if (!drag.lejos && drag.era) setSel(null)
  }
  const accion = async (f) => { enviando.current = true; try { pon(await f()) } catch (e) { notify(e.message) } enviando.current = false }
  const rendirse = async () => { if (await ask(J.length < 2 ? '¿Anulas la partida? Cada uno recupera sus piñitas.' : `¿Te rindes? ${n(arriba)} se lleva tus ${g.stake} piñitas.`, { ok: J.length < 2 ? 'Anularla' : 'Me rindo' })) accion(() => A.ajedrezRendirse(g.id)) }
  const tablas = async () => { if (await ask(`¿Le ofreces tablas a ${n(arriba)}? Si acepta, cada uno recupera lo suyo.`, { ok: 'Ofrecerlas' })) accion(() => A.ajedrezTablas(g.id, true)) }

  const lado = (id, w) => {
    const b = botin(comidas, vivas, w), t = ms(w), corre = !fin && g.turno === (w ? 'w' : 'b')
    return (
      <div className={`aj-lado ${corre ? 'corre' : ''}`}>
        <Avatar name={quien(d, id).name} emoji={quien(d, id).emoji} size={40} mood={fin && g.ganador === id ? 'happy' : 'idle'} />
        <span><b>{n(id)}</b>{b.mias.length > 0 && <i className="aj-botin">{b.mias.map((p, i) => <img key={i} className={b.mias[i - 1] === p ? 'junto' : ''} src={piezaSrc(p)} alt="" />)}{b.mas > 0 && <small>+{b.mas}</small>}</i>}</span>
        {t != null && <time className={corre && t < (rapida ? 30000 : 36e5) ? 'poco' : ''}>{rapida ? reloj(t) : fmtLeft(t)}</time>}
      </div>
    )
  }
  const dice = ply != null ? (k === 0 ? 'La salida' : `Jugada ${Math.ceil(k / 2)}: ${nombre(ult.p)} a ${casilla(ult.t)}`)
    : fin ? (g.ganador ? `Gana ${n(g.ganador)}. ${g.motivo === 'rinde' ? `${n(g.ganador === g.a ? g.b : g.a)} se ha rendido` : MOTIVO[g.motivo]}` : g.motivo === 'anulada' ? 'Partida anulada' : `Tablas. ${MOTIVO[g.motivo]}`)
      : J.length < 2 && g.toca === me.id ? `Mueves tú. Haz tu primera jugada antes de ${rapida ? '10 minutos' : '24 horas'}`
        : toca ? (g.jaque ? '¡Jaque! Protege a tu rey' : 'Te toca') : `${g.jaque ? '¡Jaque! ' : ''}Piensa ${n(g.toca)}…`
  const cartel = fin && listo && mia && !visto && !sabido && ply == null
  return (
    <div className="aj-show" role="dialog" aria-modal="true" aria-label="Partida de ajedrez">
      <div className="pk-top"><button onClick={onClose}>Salir</button><span><b>{g.stake * 2} piñitas</b><small>{ritmo(g.ritmo).icon} {ritmo(g.ritmo).name}</small></span><MuteBtn className="aj-son" /></div>
      <div className="aj-mesa">
        {lado(arriba, !blancas)}
        <div className={`aj-tab ${toca ? 'toca' : ''}`} ref={ref} onPointerDown={baja} onPointerMove={arrastra} onPointerUp={suelta} onPointerCancel={() => setDrag(null)}>
          {Array.from({ length: 64 }, (_, i) => { const s = blancas ? i : 63 - i, o = (i + Math.floor(i / 8)) % 2; return <i key={i} className={`${o ? 'o' : ''} ${ult && (s === ult.f || s === ult.t) ? 'ult' : ''} ${s === sel && toca ? 'sel' : ''} ${s === rey ? 'jaque' : ''} ${van.includes(s) ? (T[s] ? 'come' : 'va') : ''}`}>{i % 8 === 0 && <u>{casilla(s)[1]}</u>}{i > 55 && <u className="l">{casilla(s)[0]}</u>}</i> })}
          {vivas.map((x) => { const [c, f] = xy(x.s), lleva = drag?.lejos && drag.s === x.s; return <img key={x.id} className={lleva ? 'lleva' : ''} src={piezaSrc(x.p)} alt="" draggable={false} style={{ transform: lleva ? `translate(${drag.x}%, ${drag.y - 45}%) scale(1.35)` : `translate(${c * 100}%, ${f * 100}%)` }} /> })}
          {corona && <div className="aj-corona" onPointerDown={(e) => e.stopPropagation()}><p>¿En qué se convierte?</p>{['q', 'r', 'b', 'n'].map((p) => <button key={p} aria-label={nombre(p)} onClick={() => mover(corona.f, corona.t, p)}><img src={piezaSrc(blancas ? p.toUpperCase() : p)} alt="" /></button>)}</div>}
        </div>
        {lado(abajo, blancas)}
      </div>
      <div className="aj-pie">
        {!fin && mia && g.tablas === arriba ? <div className="aj-oferta"><b>{n(arriba)} te ofrece tablas</b><button className="btn small" onClick={() => accion(() => A.ajedrezTablas(g.id, false))}>No</button><button className="btn small primary" onClick={() => accion(() => A.ajedrezTablas(g.id, true))}>Acepto</button></div> : <p className={toca ? 'toca' : ''} role="status">{dice}</p>}
        <div className="aj-bot">
          <button aria-label="Jugada anterior" disabled={k === 0} onClick={() => { setSel(null); setPly(k - 1) }}>◀</button>
          <button aria-label="Jugada siguiente" disabled={ply == null} onClick={() => setPly(k + 1 >= J.length ? null : k + 1)}>▶</button>
          {mia && !fin && <><button disabled={J.length < 2 || !!g.tablas} onClick={tablas}>{g.tablas === me.id ? 'Ofrecidas' : '🤝 Tablas'}</button><button onClick={rendirse}>{J.length < 2 ? 'Anular' : '🏳️ Rendirse'}</button></>}
          {mia && fin && <button className="otra" onClick={() => onOtra(g)}>Revancha</button>}
        </div>
      </div>
      {cartel && <div className="modal-bg aj-fin" onClick={() => setVisto(true)}><div className="modal center cs-felt" onClick={(e) => e.stopPropagation()}>
        <Titulo text={g.motivo === 'anulada' ? 'Anulada' : !g.ganador ? '¡Tablas!' : g.ganador === me.id ? '¡Ganas tú!' : `¡Gana ${n(g.ganador)}!`} />
        <p><b>{g.motivo === 'rinde' ? `${g.ganador === me.id ? `${n(arriba)} se ha rendido` : 'Te has rendido'}` : MOTIVO[g.motivo]}.</b><br />{!g.ganador ? `Recuperas tus ${g.stake} piñitas.` : g.ganador === me.id ? `Te llevas ${g.stake} piñitas de ${n(arriba)}.` : `Pierdes ${g.stake} piñitas.`}</p>
        <button className="cs-go" onClick={() => onOtra(g)}>Pedir la revancha</button>
        <button className="rl-otra" onClick={() => setVisto(true)}>Ver el tablero</button>
      </div></div>}
      {cartel && g.ganador === me.id && <Confeti power={160} y={0.4} />}
    </div>
  )
}
