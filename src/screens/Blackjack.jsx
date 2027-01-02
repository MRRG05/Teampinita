import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { GESTOS, MAX, MIN, REGLAS, TRUCOS, VIP, crupier, decirSuma, suma, vale } from '../blackjack'
import { Avatar } from '../caras'
import { corto, quien } from '../casino'
import Confeti from '../confeti'
import { crupierSrc } from '../crupier'
import { fanfarria } from '../fanfarria'
import { useLook } from '../looks'
import { useBaraja } from '../poker'
import { CaraDelDia, PLACA, estadoDe } from '../ruina'
import { sfx } from '../games/sfx'
import { ask, notify, useWakeLock } from '../ui'
import { Fichas } from './Casino'
import { Pin } from './CasinoHoy'
import Estreno from './Estreno'
import { BotonBaraja } from './Barajas'
import { Baraja, Carta, MiReloj } from './Poker'
import { crearFx, son } from './pokerFx'
import './blackjack.css'

const lista = (ns) => (ns.length > 1 ? `${ns.slice(0, -1).join(', ')} y ${ns.at(-1)}` : ns[0] || '')
const cuantos = (n) => (n === 0 ? 'No hay nadie todavía' : n === 1 ? 'Hay 1 persona' : `Hay ${n} personas`)
const deLaBanca = (n) => (n === 0 ? 'La banca ni gana ni pierde' : n > 0 ? `La banca os ha ganado ${n.toLocaleString('es-ES')}` : `Le habéis ganado ${(-n).toLocaleString('es-ES')} a la banca`)

// La sala: quién está y cómo va la banca. ve: lo que se supo al abrir el casino
export default function Blackjack({ A, me, d, reload, ve, irVip }) {
  const [x, setX] = useState(ve)
  const [en, setEn] = useState(null) // en qué mesa estoy: normal | vip
  useEffect(() => {
    if (en) return
    const load = () => document.visibilityState === 'visible' && A.blackjack().then((r) => r?.on && setX(r)).catch(() => {})
    load(); const i = setInterval(load, 8000)
    return () => clearInterval(i)
  }, [A, en])
  const vip = x.vip && <PuertaVip key="vip" v={x.vip} d={d} ver={irVip} onEntrar={() => { sfx.tap(); setEn('vip') }} />
  return (
    <>
      {x.vip?.on && vip}
      <div className="cs-felt bj-sala">
        <div className="cs-close"><b>Mesa de blackjack</b><span>Cabéis todos</span></div>
        <div className="bj-puerta"><img src={crupier(x.neto > 0 ? 'gana' : x.neto < 0 ? 'pierde' : 'normal')} alt="" /><p><b>{deLaBanca(x.neto)}</b><small>Aquí no jugáis unos contra otros: vais todos a la vez contra ella.</small></p></div>
        {x.gente.length > 0 && <div className="pk-gente">{x.gente.map((id) => { const p = quien(d, id); return <Avatar key={id} name={p.name} emoji={p.emoji} size={36} /> })}</div>}
        <p className="cs-ask">{cuantos(x.gente.length)}{x.gente.length ? ' en la mesa' : ', pero contra la banca se puede jugar también a solas'}.</p>
        <button className="cs-go" onClick={() => { sfx.tap(); setEn('normal') }}>Ir a la mesa<small>De {MIN} a {MAX} piñitas por ronda</small></button>
      </div>
      {x.vip && !x.vip.on && vip}
      {x.hoy?.length > 0 && <div className="panel bj-marca"><Marcador hoy={x.hoy} d={d} me={me} /></div>}
      <div className="panel rules bj-reglas"><h3>¿Cómo se juega?</h3><Reglas /></div>
      <Estreno A={A} me={me} juego="blackjack" nombre="el blackjack" pausa={!!en} reload={reload} />
      {en && <Mesa A={A} me={me} d={d} reload={reload} vip={en === 'vip'} onClose={() => { setEn(null); reload() }} />}
    </>
  )
}

// La puerta de la mesa VIP. Se ve siempre, para que se sepa a qué hora abre; solo se pasa de 22:00 a 00:00
const dentroDe = (s) => (s < 3600 ? `${Math.max(1, Math.ceil(s / 60))} min` : `${Math.floor(s / 3600)} h${Math.floor((s % 3600) / 60) ? ` y ${Math.floor((s % 3600) / 60)} min` : ''}`)
function PuertaVip({ v, d, ver, onEntrar }) {
  const caja = useRef(null)
  useEffect(() => { if (ver) setTimeout(() => caja.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 500) }, [])
  return (
    <div ref={caja} className={`cs-felt bj-vip ${v.on ? 'abierta' : ''}`}>
      <div className="cs-close"><b>Mesa VIP</b><span>De 22:00 a 00:00</span></div>
      <div className="bj-puerta"><img src={v.on ? crupierSrc('gafas', '', 'copa') : crupierSrc('guino', '', 'reloj')} alt="" /><p><b>{v.on ? 'Tu mesa está lista' : 'Aún no. Me estoy peinando'}</b><small>Blackjack de {VIP.min} a {VIP.max} piñitas por ronda. Reparto yo, Don Piña.</small></p></div>
      {v.gente.length > 0 && <div className="pk-gente">{v.gente.map((id) => { const p = quien(d, id); return <Avatar key={id} name={p.name} emoji={p.emoji} size={36} /> })}</div>}
      {!v.on && <div className="bj-cordon" aria-hidden="true"><i /><svg viewBox="0 0 300 40" preserveAspectRatio="none"><path d="M4 6Q150 58 296 6" /></svg><i /></div>}
      <button className="cs-go" disabled={!v.on} onClick={onEntrar}>{v.on ? 'Entrar en la mesa VIP' : v.estreno ? 'Se estrena a las 22:00' : 'Abre a las 22:00'}<small>{v.on ? (v.left ? `Cierra en ${dentroDe(v.left)}` : 'Abierta') : v.left < 86400 ? `Faltan ${dentroDe(v.left)}` : 'Todavía faltan días'}</small></button>
    </div>
  )
}

const Reglas = ({ vip }) => <>{(vip ? [['🎩', `En la mesa VIP se apuesta de ${VIP.min} a ${VIP.max}.`, 'Abre cada noche de 22:00 a 00:00. La ronda que esté en marcha al cerrar se acaba y se cobra.'], ...REGLAS] : REGLAS).map(([i, t, s]) => <div key={t} className="bj-regla"><i>{i}</i><span><b>{t}</b><small>{s}</small></span></div>)}<h4>Para no palmar tan rápido</h4><ul>{TRUCOS.map((t) => <li key={t}>{t}</li>)}</ul></>

// Quién le saca más a la banca hoy. Se pide solo al mirarlo; el día va de seis a seis de la mañana
const firma = (n) => (n > 0 ? `+${n.toLocaleString('es-ES')}` : n < 0 ? `−${(-n).toLocaleString('es-ES')}` : '0')
function Marcador({ hoy, d, me }) {
  const N = (id) => (id === me.id ? 'Tú' : corto(quien(d, id).name)), mejor = (k) => hoy.reduce((a, x) => (x[k] > a[k] ? x : a)), rey = hoy[0], cola = hoy.at(-1), racha = mejor('mejor'), golpe = mejor('golpe')
  const hitos = [rey.n > 0 && ['👑', 'Va ganando', N(rey.id), firma(rey.n)], cola.n < 0 && ['🧊', 'Va perdiendo', N(cola.id), firma(cola.n)], racha.mejor > 1 && ['🔥', 'Mejor racha', N(racha.id), `${racha.mejor} seguidas`], golpe.golpe > 0 && ['💥', 'Mejor ronda', N(golpe.id), firma(golpe.golpe)]].filter(Boolean)
  return (
    <>
      <h3>El marcador de hoy</h3>
      <div className="bj-hitos">{hitos.map(([i, t, q, n]) => <div key={t}><i>{i}</i><small>{t}</small><b>{q}</b><em>{n}</em></div>)}</div>
      <ol className="bj-lista">{hoy.map((x) => { const p = quien(d, x.id), pos = 1 + hoy.filter((y) => y.n > x.n).length; return <li key={x.id} className={x.id === me.id ? 'yo' : ''}><span>{pos}</span><CaraDelDia p={p} n={x.n} rey={x.n > 0 && x.n === rey.n} /><div><b>{N(x.id)}</b><small>{x.rondas} {x.rondas === 1 ? 'ronda' : 'rondas'}{x.n < 0 && ` · ${estadoDe(x.n)}`}</small>{x.n <= -PLACA && <u>🏦 Mecenas de la banca</u>}</div><em className={x.n > 0 ? 'mas' : x.n < 0 ? 'menos' : ''}>{firma(x.n)}</em></li> })}</ol>
    </>
  )
}

// Pide la mesa cada poco y se queda con lo último. Si nada ha cambiado, el servidor contesta con cuatro letras
function useMesa(A) {
  const [t, setT] = useState(null)
  const [mal, setMal] = useState(0)
  const T = useRef(null), timer = useRef(), vivo = useRef(true), mudo = useRef(Date.now()), hechas = useRef(0)
  const pon = useCallback((x) => {
    if (!vivo.current || !x) return
    const a = T.current, ends = Date.now() + x.left * 1000, fin = a && a.estado === (x.estado || a.estado) && a.ronda === (x.ronda ?? a.ronda) && Math.abs(a.fin - ends) < 900 ? a.fin : ends // que el reloj no baile por unas décimas
    if (x.manos) { if (a && x.v < a.v) return; mudo.current = Date.now(); T.current = { ...x, fin, cierre: x.cierra == null ? null : Date.now() + x.cierra * 1000 } } else if (a && x.v === a.v && fin !== a.fin) T.current = { ...a, left: x.left, fin }
    else return
    setT(T.current)
  }, [])
  const pull = useCallback(async (nuevo) => {
    clearTimeout(timer.current)
    const n = ++hechas.current
    if (document.visibilityState !== 'visible') return
    try { const x = await A.blackjack(nuevo || !T.current ? 0 : T.current.v); if (!vivo.current) return; pon(x); setMal(0) } catch { if (vivo.current) setMal((m) => m + 1) }
    if (!vivo.current || n !== hechas.current) return
    // Cada cuánto se vuelve a mirar: lo justo para ver jugar a los demás, y clavado cuando se acaba un tiempo
    const m = T.current, queda = m ? m.fin - Date.now() : 0, corre = m && (m.estado !== 'apuestas' || m.manos.length > 0)
    const ritmo = !m ? 1500 : m.estado === 'banca' ? queda + 100 + Math.random() * 300 : m.estado === 'juego' ? 1500 : corre ? 1800 : Date.now() - mudo.current > 90000 ? 7000 : 3200
    timer.current = setTimeout(pull, Math.max(500, corre && queda > 0 && m.estado !== 'banca' ? Math.min(ritmo, queda + (m.estado === 'juego' ? 1100 : 100)) : ritmo))
  }, [A, pon])
  useEffect(() => {
    vivo.current = true; pull(true)
    const vuelve = () => document.visibilityState === 'visible' && pull(true)
    document.addEventListener('visibilitychange', vuelve)
    return () => { vivo.current = false; clearTimeout(timer.current); document.removeEventListener('visibilitychange', vuelve); A.blackjack(-1).catch(() => {}) }
  }, [A, pull])
  return { t, mal, pon, pull }
}

// Lo que dice Don Piña en la mesa VIP
const DON = { apuestas: 'Barajadas, no agitadas', otro: '¿Nadie más? Qué lástima', miedo: 'Una carta con mucha clase', fea: 'No es sudor. Es almíbar', juego: 'Tómate tu tiempo. Yo cobro igual', destapo: 'Y ahora, el smoking…', pasa: 'Me he pasado. Que nadie lo cuente', bj: 'Blackjack. Piña, Don Piña', todo: (n) => `${n}. La casa os lo agradece` }
const CARA_VIP = { normal: ['gafas', '', 'copa'], gana: ['risa', '', 'palmas'], pierde: ['pena', '', 'panuelo'] }

function Mesa({ A: api, me, d, reload, vip, onClose }) {
  const A = useMemo(() => (vip ? { ...api, sala: api.blackjack, blackjack: api.blackjackVip, blackjackBet: api.blackjackVipBet } : { ...api, sala: api.blackjack }), [api, vip])
  const lim = vip ? VIP : { min: MIN, max: MAX }, gorda = vip ? 300 : 50 // desde cuánto se celebra a lo grande
  const baraja = useBaraja(useLook(me.name)?.baraja)
  const { t, mal, pon, pull } = useMesa(A)
  const [saldo, setSaldo] = useState(d.yo.saldo) // sin contar lo que se está cobrando hasta que se destapa la banca
  const [monto, setMonto] = useState(vip ? VIP.min : 10)
  const [cambio, setCambio] = useState(false) // cambiando una apuesta ya puesta
  const [ve, setVe] = useState({ ronda: 0, n: 1, fin: false }) // hasta dónde se ha destapado la banca
  const [abre, setAbre] = useState(null) // gestos | ayuda | la lista del marcador
  const [busy, setBusy] = useState(false)
  const capa = useRef(null), tapete = useRef(null), sitios = useRef({}), antes = useRef(null), cobrada = useRef(0), entro = useRef(null)
  const fx = useMemo(() => crearFx(capa, tapete), [])
  const N = (id) => corto(quien(d, id).name)

  const banca = t?.estado === 'banca', juego = t?.estado === 'juego', ronda = t?.ronda, nb = t?.banca.length || 0
  const destapa = banca && ve.ronda === ronda, fin = destapa && ve.fin, vistas = !banca ? nb : destapa ? ve.n : 1
  const mias = t?.manos.filter((x) => x.p === me.id) || [], otros = useMemo(() => { if (!t) return []; const ids = [...new Set([...t.manos.map((x) => x.p), ...t.gente.map((g) => g.id)])].filter((x) => x !== me.id); return ids.sort((a, b) => a - b).map((id) => ({ id, g: t.gente.find((g) => g.id === id) || {}, manos: t.manos.filter((x) => x.p === id) })) }, [t, me.id])
  const activa = juego ? mias.find((x) => x.est === 'juega') : null, puesto = mias.reduce((a, x) => a + x.bet, 0), pago = mias.reduce((a, x) => a + (x.pago || 0), 0), neto = pago - puesto
  const yo = t?.gente.find((g) => g.id === me.id), apostando = t?.estado === 'apuestas'
  // La VIP cierra a su hora: quien ya haya apostado acaba su ronda
  const [cerrada, setCerrada] = useState(false), cierre = t?.cierra == null ? null : t.cierre
  useEffect(() => { if (cierre == null) return setCerrada(false); const mira = () => setCerrada(Date.now() >= cierre); mira(); const i = setInterval(mira, 1000); return () => clearInterval(i) }, [cierre == null, Math.round((cierre || 0) / 5000)])
  // Jugando, la pantalla no se apaga ni salta nada encima. Se suelta tras tres minutos sin apostar, y no en cada ronda: al soltarla, la app entera se pone al día
  const [metido, setMetido] = useState(false)
  useEffect(() => { if (mias.length) { setMetido(true); return } const i = setTimeout(() => setMetido(false), 180000); return () => clearTimeout(i) }, [mias.length > 0])
  useWakeLock(metido)

  // El saldo de verdad manda; lo que se cobra en la ronda se suma al final, cuando se ve
  useEffect(() => { if (t?.saldo != null) { setSaldo(t.saldo); cobrada.current = banca ? 0 : ronda } }, [t])
  const cobrar = useRef(); cobrar.current = () => { if (cobrada.current !== ronda) { cobrada.current = ronda; setSaldo((s) => s + pago) } }

  // La banca destapa su carta y va sacando las demás de una en una. Si se llega tarde, se empieza por donde vaya
  useEffect(() => {
    if (!banca) return
    const directo = antes.current?.estado === 'apuestas' ? 1.5 : 0, va = Math.max(0, 7 + nb - 2 - (t.fin - Date.now()) / 1000), ts = [], sin = !t.manos.some((x) => x.est === 'planta')
    setVe({ ronda, n: 1, fin: false })
    const en = (s, f) => ts.push(setTimeout(f, Math.max(0, s - va) * 1000))
    for (let i = 2; i <= nb; i++) en(0.7 + directo + (i - 2), () => { son.carta(); setVe({ ronda, n: i, fin: false }) })
    en(0.7 + directo + (nb - 2) + (sin ? 0.5 : 0.8), () => setVe({ ronda, n: nb, fin: true }))
    return () => ts.forEach(clearTimeout)
  }, [banca, ronda])

  // Sonidos y vuelos al pasar de una cosa a otra
  const centro = (el) => { const c = capa.current?.getBoundingClientRect(), r = el?.getBoundingClientRect(); return c && r ? [((r.left + r.width / 2 - c.left) / c.width) * 100, ((r.top + r.height / 2 - c.top) / c.height) * 100] : [50, 98] }
  const donde = (id) => (id === me.id ? [50, 100] : centro(sitios.current[id]))
  useEffect(() => {
    const a = antes.current; antes.current = t
    if (!t || !a) return
    if (t.estado === 'apuestas' && a.estado === 'apuestas') t.manos.forEach((x) => { const y = a.manos.find((z) => z.p === x.p); if (!y || y.bet < x.bet) fx.fichas(x.bet, x.p === me.id ? [50, 100] : [donde(x.p)[0], donde(x.p)[1] + 6], x.p === me.id ? [50, 92] : donde(x.p), { max: 3 }) })
    if (t.ronda !== a.ronda) { setCambio(false); setAbre(null); for (let i = 0; i < Math.min(10, 2 * t.manos.length + 2); i++) setTimeout(son.carta, i * 130) }
    if (t.ronda === a.ronda && t.estado !== 'apuestas') t.manos.forEach((x) => { const y = a.manos.find((z) => z.p === x.p && z.n === x.n); if (y && x.cards.length > y.cards.length) son.carta(); if (y && x.p !== me.id && x.est === 'pasa' && y.est !== 'pasa') fx.flota('¡Se pasa!', 'no', donde(x.p)); if (y && x.p !== me.id && x.doble && !y.doble) fx.flota('¡Dobla!', 'sube', donde(x.p)); if (y && y.est === 'juega' && x.cards.length > 2 && suma(x.cards) === 21) fx.flota('¡21!', 'sube', x.p === me.id ? [50, 92] : donde(x.p)) })
    // Un blackjack de salida se canta en cuanto caen las cartas
    if (t.ronda !== a.ronda && a.estado === 'apuestas') {
      const reyes = [...new Set(t.manos.filter((x) => x.est === 'bj').map((x) => x.p))], tarda = (2 * t.manos.length + 2) * (t.manos.length > 7 ? 50 : 90) + 350
      if (reyes.length) setTimeout(() => { if (!reyes.includes(me.id)) reyes.forEach((id) => fx.flota('¡Blackjack!', 'sube', donde(id))); else { fx.cartel('¡Blackjack!', 'mano', 1900); fanfarria.tachan(true) } }, tarda)
    }
  }, [t])
  const turno = `${ronda}-${activa?.n || 0}`
  useEffect(() => { if (activa && entro.current !== turno) { entro.current = turno; son.turno(); navigator.vibrate?.(60) } }, [turno])
  const pasada = mias.some((x) => x.est === 'pasa')
  useEffect(() => { if (pasada && !fin) sfx.bad() }, [pasada])

  // El final: se cobra, las piñitas vuelan de la banca a quien gana y se canta lo que merece
  const bjMio = mias.some((x) => x.est === 'bj') && neto > 0
  useEffect(() => {
    if (!fin) return
    cobrar.current()
    const gana = new Set(t.manos.filter((x) => x.pago > x.bet).map((x) => x.p)); let i = 0
    gana.forEach((id) => { const n = t.manos.filter((x) => x.p === id).reduce((s, x) => s + x.pago - x.bet, 0); fx.fichas(n, [50, 14], donde(id), { max: gana.size > 6 ? 3 : 6, ms: 620, arco: 30, delay: 150 + i++ * 70 }) })
    const jugaron = new Set(t.manos.map((x) => x.p)).size, sb = suma(t.banca)
    if (bjMio) fx.cartel('¡Cobras 2 a 1!', 'mano', 2000)
    else if (jugaron > 2 && gana.size === jugaron) fx.cartel('¡Banca desplumada!', 'mano', 2200)
    else if (sb > 21 && gana.size) fx.cartel('¡La banca se pasa!', 'mano', 1800)
    else if (sb === 21 && nb === 2 && jugaron) fx.cartel('Blackjack de la banca', '', 1800)
    if (sb > 21) fx.tiembla()
    // Después se canta la racha más larga de la mesa: a las tres, y desde la quinta, todas
    const canta = (g) => t.manos.some((x) => x.p === g.id && x.pago !== x.bet) && (Math.abs(g.racha) === 3 || Math.abs(g.racha) >= 5), racha = t.gente.filter(canta).sort((x, y) => y.racha - x.racha), r = racha[0]?.racha > 0 ? racha[0] : racha.at(-1)
    const luego = r && setTimeout(() => { const n = Math.abs(r.racha), mia = r.id === me.id; fx.cartel(r.racha > 0 ? `🔥 ${mia ? '¡Llevas' : `¡${N(r.id)} lleva`} ${n} seguidas!` : `🧊 ${mia ? 'Llevas' : `${N(r.id)} lleva`} ${n} perdidas`, r.racha > 0 ? 'bj-fuego' : 'bj-hielo', 1900) }, 2100)
    if (neto > 0) fanfarria.tachan(neto >= gorda || bjMio); else if (neto < 0) sfx.bad()
    return () => clearTimeout(luego)
  }, [fin])

  if (!t) return <div className="pk-show"><p className="cs-ask">{mal > 2 ? 'No hay conexión con la mesa…' : 'Abriéndote sitio en la mesa…'}</p><button className="btn small" onClick={onClose}>Salir</button></div>

  async function hace(f, luego) { if (busy) return; setBusy(true); try { pon(await f()); luego?.() } catch (e) { notify(e.message); pull(true) } setBusy(false) }
  const juega = (act) => { sfx.tap(); hace(() => A.blackjackPlay(ronda, activa.n, act)) }
  const apuesta = (n) => { sfx.tap(); hace(() => A.blackjackBet(n), () => setCambio(false)) }
  async function salir() {
    if (activa && !(await ask('Tienes una mano a medias. Si te vas, te plantas con lo que llevas y cobras igual si ganas.', { ok: 'Irme', cancel: 'Seguir' }))) return
    onClose()
  }
  const max = Math.min(lim.max, saldo + (apostando ? puesto : 0)), bet = Math.min(monto, max), llega = activa && saldo >= activa.bet
  const primeras = activa && mias.length === 1 && activa.cards.length === 2, separa = primeras && vale(activa.cards[0]) === vale(activa.cards[1])
  const faltan = juego ? [...new Set(t.manos.filter((x) => x.est === 'juega').map((x) => x.p))].filter((x) => x !== me.id) : []
  const sb = suma(t.banca.slice(0, vistas)), orden = [...new Set(t.manos.map((x) => x.p))], pasoR = orden.length > 7 ? 0.05 : 0.09
  // Al repartir, una carta para cada uno, luego la banca y otra vuelta. Las que se piden después llegan sin esperar
  const cae = (p, i) => (i < 2 ? (i * (orden.length + 1) + (p == null ? orden.length : orden.indexOf(p))) * pasoR : 0)
  const cobran = new Set(t.manos.filter((x) => x.pago > x.bet).map((x) => x.p)).size
  const dice = apostando ? (cerrada && !t.manos.length ? 'Se cierra la mesa. Mañana, más' : t.manos.length ? (vip ? DON.otro : '¿Alguien más?') : vip ? DON.apuestas : '¡Hagan juego!')
    : juego ? (sb >= 10 ? (vip ? DON.miedo : '¿Miedo? Yo no') : sb <= 6 ? (vip ? DON.fea : 'Uy, qué carta más fea') : vip ? DON.juego : 'A ver qué hacéis')
      : !fin ? (vistas < 2 ? (vip ? DON.destapo : 'Destapo…') : sb < 17 ? `Llevo ${sb}. ¡Otra!` : `Llevo ${sb}`)
        : sb > 21 ? (cobran ? (vip ? DON.pasa : '¡Me he pasado!') : 'Me paso, pero ya da igual') : sb === 21 && nb === 2 ? (vip ? DON.bj : 'Blackjack. Lo siento, familia') : !t.manos.some((x) => x.est === 'planta') && !cobran ? 'Os habéis pasado solitos' : cobran === 0 ? (vip ? DON.todo(sb) : `${sb}. Todo para mí`) : `Me planto con ${sb}`
  const cara = !fin ? 'normal' : sb > 21 || t.manos.reduce((a, x) => a + x.pago - x.bet, 0) > 0 ? 'pierde' : 'gana'
  const espera = banca ? (fin ? (cerrada ? 'Era la última ronda de hoy' : 'Otra ronda en unos segundos') : 'Juega la banca') : juego ? (faltan.length ? `${faltan.length > 3 ? `Faltan ${faltan.length} por jugar` : `${faltan.length > 1 ? 'Faltan' : 'Falta'} ${lista(faltan.map(N))}`}` : 'Juega la banca') : ''

  return (
    <Baraja.Provider value={baraja}><div className={`pk-show bj ${vip ? 'vip' : ''}`} role="dialog" aria-modal="true">
      <div className="pk-top"><button onClick={salir}>Salir</button><span><b>{vip ? 'Mesa VIP' : 'Mesa de blackjack'}</b><small>{mal > 2 ? 'Sin conexión, reintentando…' : deLaBanca(banca && !fin ? t.neto + t.manos.reduce((a, x) => a + x.pago - x.bet, 0) : t.neto)}</small></span><BotonBaraja A={A} me={me} d={d} reload={reload} mesa="royal" /><button aria-label="Cómo se juega" onClick={() => setAbre('ayuda')}>?</button></div>
      <div ref={tapete} className={`bj-tapete n${otros.length > 8 ? 13 : otros.length > 4 ? 8 : 4}`}>
        <div className="bj-fieltro"><svg viewBox="0 0 400 120" aria-hidden="true"><path id="bjarco" d="M18 12Q200 128 382 12" fill="none" /><text><textPath href="#bjarco" startOffset="50%" textAnchor="middle">{vip ? 'MESA VIP · DE 50 A 500' : 'EL BLACKJACK PAGA 2 A 1'}</textPath></text></svg></div>
        <div className="bj-banca">
          <img className={`bj-crupier ${cara} ${juego || apostando ? '' : 'curra'}`} src={vip ? crupierSrc(...CARA_VIP[cara]) : crupier(cara)} alt="" />
          <p key={dice} className="bj-dice" aria-live="polite">{dice}</p>
          {nb > 0 && <div className={`bj-cartas ${fin && sb > 21 ? 'rota' : ''}`} style={{ '--n': Math.max(2, vistas) }}>
            {t.banca.slice(0, vistas).map((c, i) => <Carta key={`${ronda}-${i}${i === 1 ? 'v' : ''}`} c={c} cls={i === 1 ? 'gira' : 'baja'} style={{ animationDelay: `${i ? 0 : cae(null, 0)}s` }} />)}
            {vistas < 2 && <Carta key={`${ronda}-t`} cls="baja" style={{ animationDelay: `${cae(null, 1)}s` }} />}
            <em key={sb} className="bj-suma" style={{ animationDelay: `${vistas < 2 ? cae(null, 0) + 0.3 : 0.2}s` }}>{fin ? sb : decirSuma(t.banca.slice(0, vistas))}</em>
          </div>}
        </div>
        <div className="bj-gente">
          {otros.map(({ id, g, manos }) => <Sitio key={id} R={(el) => { sitios.current[id] = el }} p={quien(d, id)} g={g} manos={manos} t={t} fin={fin} cae={cae} />)}
          {otros.length === 0 && <p className="bj-solo">Estás a solas con la banca.</p>}
        </div>
        <div ref={capa} className="pk-fx" aria-hidden="true" />
      </div>

      <div className={`pk-pie bj-pie ${activa ? 'toca' : ''} ${fin && neto > 0 ? 'gano' : ''}`}>
        {(activa || (apostando && t.manos.length > 0)) && <MiReloj key={`${ronda}${t.estado}${t.fin}`} left={(t.fin - Date.now()) / 1000} de={juego ? 22 : 12} />}
        <div className="bj-yo">
          <span className="bj-saldo"><small>Tienes</small><Pin n={saldo} />{yo?.racha >= 3 && <em>🔥 {yo.racha} seguidas</em>}{yo?.racha <= -3 && <em className="mal">🧊 {-yo.racha} perdidas</em>}</span>
          {t.avisable && otros.length < 3 && !activa && <button className="bj-llama" disabled={busy} onClick={async () => { try { await A.blackjackCall(); notify('Avisado. Le ha llegado al móvil a quien tenga los avisos puestos.') } catch (e) { notify(e.message) } pull() }}>📣 Avisar al grupo</button>}
          <button className="pk-hablar" aria-label="Marcador de hoy" onClick={() => { sfx.tap(); A.sala().then((x) => setAbre(x?.hoy?.length ? x.hoy : [])).catch((e) => notify(e.message)) }}>🏆</button>
          <button className="pk-hablar" aria-label="Decir algo" onClick={() => setAbre(abre === 'gestos' ? null : 'gestos')}>💬</button>
        </div>
        {yo?.say && <div key={yo.at} className="bj-bocadillo mio">{yo.say}</div>}
        {abre === 'gestos' && <div className="pk-gestos">{GESTOS.map((g) => <button key={g} onClick={() => { sfx.tap(); setAbre(null); A.blackjackSay(g).then(() => pull()).catch((e) => notify(e.message)) }}>{g}</button>)}</div>}

        {!apostando && mias.length > 0 && <div className={`bj-mias ${mias.length > 1 ? 'dos' : ''}`}>{mias.map((x) => <Mano key={x.n} x={x} dos={mias.length > 1} ronda={ronda} fin={fin} viva={activa === x} espera={juego && mias.length > 1 && activa !== x} cae={cae} />)}</div>}

        {apostando ? (mias.length && !cambio ? (
          <div className="bj-puesta"><p>Van <Pin n={puesto} /></p><div className="pk-act"><button className="cs-go alt" disabled={busy} onClick={() => { sfx.tap(); setMonto(puesto); setCambio(true) }}>Cambiar</button><button className="cs-go no" disabled={busy} onClick={() => apuesta(0)}>Quitar</button></div></div>
        ) : cerrada && !mias.length ? <div className="bj-cierre"><p className="pk-aviso">La mesa VIP ha cerrado. Vuelve a abrir a las 22:00.</p><button className="cs-go" onClick={onClose}>Salir</button></div> : max < lim.min ? <p className="pk-aviso">{vip ? `Aquí se apuesta desde ${lim.min} piñitas y no te llegan. Puedes quedarte a mirar.` : <>Te has quedado sin piñitas para apostar. Rasca un boleto o espera a la paga de mañana.</>}</p> : <>
          <Fichas value={bet} onChange={setMonto} max={max} todo={max < lim.max} opts={vip ? VIP.fichas : undefined} />
          <button className="cs-go" disabled={busy || bet < lim.min} onClick={() => apuesta(bet)}>Apostar {bet}</button>
        </>) : activa ? <div className="bj-botones">
          <div className="pk-act">
            <button className="cs-go" disabled={busy} onClick={() => juega('otra')}>¡Otra!</button>
            <button className="cs-go no" disabled={busy} onClick={() => juega('planto')}>Me planto</button>
          </div>
          {primeras && <div className={`pk-act bj-extra ${separa ? 'dos' : ''}`}>
            <button className="cs-go alt" disabled={busy || !llega} onClick={() => juega('doblo')}>Doblar<small>{llega ? `Pones ${activa.bet} más` : 'No te llega'}</small></button>
            {separa && <button className="cs-go alt" disabled={busy || !llega} onClick={() => juega('separo')}>Separar<small>{llega ? `Pones ${activa.bet} más` : 'No te llega'}</small></button>}
          </div>}
        </div> : <p className={`pk-aviso ${fin && mias.length ? 'bj-neto' : ''} ${neto > 0 ? 'up' : neto ? '' : 'cero'}`}>{fin && mias.length ? <><b>{neto > 0 ? `¡Ganas ${neto}!` : neto === 0 ? 'Empate: recuperas lo tuyo' : `Pierdes ${-neto}`}</b><small>{espera}</small></> : mias.length ? espera : <>{espera}{espera && '. '}{cerrada ? '' : 'Entras en la siguiente ronda.'}</>}</p>}
      </div>
      {abre === 'ayuda' && <div className="modal-bg" onClick={() => setAbre(null)}><div className="modal pk-ayuda bj-reglas"><h3>¿Cómo se juega?</h3><Reglas vip={vip} /><button className="btn primary big">Vale</button></div></div>}
      {Array.isArray(abre) && <div className="modal-bg" onClick={() => setAbre(null)}><div className="modal pk-ayuda bj-marca">{abre.length ? <Marcador hoy={abre} d={d} me={me} /> : <><h3>El marcador de hoy</h3><p>Todavía no ha jugado nadie. La primera ronda lo estrena.</p></>}<button className="btn primary big">Vale</button></div></div>}
      {fin && neto > 0 && <Confeti power={bjMio || neto >= gorda || cobran > 2 && cobran === orden.length ? 170 : 60} y={0.6} />}
    </div></Baraja.Provider>
  )
}

const RESULTADO = (x) => (x.pago > x.bet ? ['gana', `+${x.pago - x.bet}`] : x.pago === x.bet ? ['igual', 'Empata'] : ['pierde', `−${x.bet}`])
const suCifra = (x, fin) => (x.est === 'pasa' ? 'Se pasa' : x.est === 'bj' ? '¡BJ!' : fin ? `${suma(x.cards)}` : decirSuma(x.cards))

function Mano({ x, dos, ronda, fin, viva, espera, cae }) {
  const [k, txt] = fin ? RESULTADO(x) : []
  return (
    <div className={`bj-mano ${k || ''} ${viva ? 'viva' : ''} ${espera ? 'quieta' : ''} ${x.est === 'bj' ? 'rey' : ''} ${x.est === 'pasa' ? 'rota' : ''}`} style={{ '--n': x.cards.length, '--t': `${cae(x.p, 1) + 0.4}s` }}>
      <div className="bj-abanico">{x.cards.map((c, i) => <Carta key={`${ronda}-${x.n}-${i}-${c}`} c={c} cls="mia" style={{ animationDelay: `${cae(x.p, i)}s` }} />)}</div>
      <div className="bj-datos"><b key={x.cards.length} className="cifra" style={{ animationDelay: `${x.cards.length > 2 ? 0.25 : cae(x.p, 1) + 0.4}s` }}>{x.est === 'pasa' ? `${suma(x.cards)}, te pasas` : x.est === 'bj' ? '¡Blackjack!' : fin ? suma(x.cards) : decirSuma(x.cards)}</b><span><Pin n={x.bet} />{x.doble && <small>x2</small>}</span>{k && dos && <em>{txt}</em>}</div>
    </div>
  )
}

function Sitio({ R, p, g, manos, t, fin, cae }) {
  const net = manos.reduce((a, x) => a + (x.pago ?? 0) - x.bet, 0), k = fin && manos.length ? (net > 0 ? 'gana' : net < 0 ? 'pierde' : 'igual') : '', piensa = t.estado === 'juego' && manos.some((x) => x.est === 'juega'), bet = manos.reduce((a, x) => a + x.bet, 0)
  return (
    <div ref={R} className={`bj-sitio ${k} ${piensa ? 'piensa' : ''} ${manos.length ? '' : 'mira'} ${g.racha >= 3 ? 'arde' : g.racha <= -3 ? 'hiela' : ''}`}>
      <div className="bj-suyas">{t.estado !== 'apuestas' && manos.map((x) => (
        <span key={x.n} className={x.est === 'pasa' ? 'rota' : ''} style={{ '--n': x.cards.length }}>{x.cards.map((c, i) => <Carta key={`${t.ronda}-${x.n}-${i}-${c}`} c={c} cls="baja" style={{ animationDelay: `${cae(x.p, i)}s` }} />)}<em key={x.cards.length} className={x.est} style={{ animationDelay: `${x.cards.length > 2 ? 0.2 : cae(x.p, 1) + 0.3}s` }}>{suCifra(x, fin)}</em></span>
      ))}</div>
      <div className="bj-ficha"><Avatar name={p.name} emoji={p.emoji} size={30} mood={k === 'gana' ? 'happy' : 'idle'} /><span><b>{corto(p.name)}</b>{k ? <i className={k}>{net > 0 ? `+${net}` : net < 0 ? `−${-net}` : 'Empata'}</i> : manos.length ? <Pin n={bet} /> : <small>{t.estado === 'apuestas' ? '💭' : '👀'}</small>}</span>{Math.abs(g.racha) >= 3 && !k && <u>{g.racha > 0 ? '🔥' : '🧊'}{Math.abs(g.racha)}</u>}</div>
      {g.say && <div key={g.at} className={`bj-bocadillo ${g.say.length < 4 ? 'emo' : ''}`}>{g.say}</div>}
    </div>
  )
}
