import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Avatar, Mote } from '../caras'
import Confeti from '../confeti'
import { fanfarria } from '../fanfarria'
import useParaFuera from '../paraFuera'
import { perezoso } from '../perezoso'
import { sfx } from '../games/sfx'
import { Titulo } from '../games/portada'
import { acabadas, meToca, retosAj } from '../ajedrez'
import { APUESTAS, GANAR_MAS, TIENDA, cobra, contestados, corto, cuotaDuelo, decir, fmtCuota, marcar, meRetan, quien, vistos } from '../casino'
import { ask, notify, useOcupado } from '../ui'
import { robado } from '../robo'
import { fmtEse, fmtLeft, fmtMsgTime, fmtShort, fmtTime } from '../util'
import { Pin, pideAj, sinCobrar } from './CasinoHoy'
import Bote, { Campeon } from './Bote'
import EnDirecto, { Emociones } from './EnDirecto'
import Ganar, { Ganado } from './Ganar'
import Misterio from './Misterio'
import Vacaciones from './Vacaciones'
import Quien from './Quien'
import Rasca from './Rasca'
import Retos from './Retos'
import Ruleta from './Ruleta'
import Tragaperras from './Tragaperras'

const Ajedrez = perezoso(() => import('./Ajedrez')) // va aparte, como las mesas grandes
const Bingo = perezoso(() => import('./Bingo')) // va aparte: pesa y solo se usa cuando hay partida
const Blackjack = perezoso(() => import('./Blackjack')) // va aparte: solo se descarga al entrar en la mesa
const Pinball = perezoso(() => import('./Pinball'))
const Poker = perezoso(() => import('./Poker')), Tienda = perezoso(() => import('./Tienda'))
const Carreras = perezoso(() => import('./Carreras')), GranPremio = perezoso(() => import('./GranPremio')), Futbol = perezoso(() => import('./Futbol'))
const SALAS = [['bingo', '🎱', 'Bingo'], ['apuestas', '🔮', 'Apuestas'], ['futbol', '⚽', 'Fútbol'], ['carreras', '🏁', 'Carreras'], ['traga', '🎰', 'Tragaperras'], ['pinball', '🕹️', 'Piñaball'], ['ruleta', '🎡', 'Ruleta'], ['poker', '🃏', 'Póker'], ['blackjack', '♠️', 'Blackjack'], ['ajedrez', '♟️', 'Ajedrez'], ['retos', '⚔️', 'Retos'], ['tienda', '🛍️', 'Tienda'], ['ricos', '🤑', 'Ricos']]

export default function Casino({ A: servidor, me, d, reload, ir }) {
  // Se apunta cómo acaba cada jugada, pero solo cuando ya se ha visto en pantalla: al soltar el saldo que se estaba guardando
  const pendiente = useRef(null), [jugada, setJugada] = useState(null)
  const A = useMemo(() => {
    const apunta = (r) => { pendiente.current = { id: Date.now(), bote: r.bote, neto: r.pays - r.stake + (r.cofre || 0) + (r.bote || 0), golpe: !!r.golpe, antes: r.golpe?.antes }; return r }
    return { ...servidor, traga: async (...a) => apunta(await servidor.traga(...a)), spin: async (...a) => apunta(await servidor.spin(...a)),
      doble: async (...a) => { const r = await servidor.doble(...a); if (r.golpe) pendiente.current = { id: Date.now(), doble: true, neto: r.hay / 2, golpe: true, antes: r.golpe.antes }; return r } }
  }, [servidor])
  const [sala, setSala] = useState(() => ir?.sala || (meRetan(d, me).length || contestados(d, me).length ? 'retos' : pideAj(d, me) ? 'ajedrez' : 'apuestas'))
  const [hold, ponHold] = useState(null) // saldo que se enseña mientras rueda la bola o vuelan los dados, para no destripar el final
  const setHold = (n) => { ponHold(n); if (n == null && pendiente.current) { setJugada(pendiente.current); pendiente.current = null } }
  const quieto = useRef(d); if (hold == null) quieto.current = d // la entrada tampoco se adelanta a la ruleta ni a los rodillos
  const [seccion, setSeccion] = useState(0) // se ha pedido ir a las monedas de la tienda
  const [mesa, setMesa] = useState(ir?.mesa) // la mesa de póker a la que se va derecho, una sola vez
  const [mas, setMas] = useState(!!ir?.mas) // cómo conseguir más rascas y tiradas
  // La mesa de blackjack solo sale si está abierta. Se pregunta una vez al entrar
  const [bj, setBj] = useState(null)
  useEffect(() => {
    let vivo = true, t = 0
    // y otra vez cuando abra o cierre la mesa VIP, para encender o apagar su letrero
    const pregunta = () => A.blackjack?.().then((x) => { if (!vivo || !x?.on) return; setBj(x); if (x.vip?.left) t = setTimeout(pregunta, Math.min(x.vip.left + 2, 86400) * 1000) }).catch(() => {})
    pregunta(); return () => { vivo = false; clearTimeout(t) }
  }, [A])
  // El Piñaball sale cuando lo enciende el servidor. Si todavía falta, se vuelve a preguntar a su hora
  const [pb, setPb] = useState(null)
  useEffect(() => {
    let vivo = true, t = 0
    const pregunta = (n) => A.pinball?.().then((x) => {
      if (!vivo || !x) return
      if (x.on) { setPb(x); if (ir?.sala === 'pinball') { marcar(me.id, 'pinball', 1); setTimeout(() => document.querySelector('.cs-tabs')?.scrollIntoView({ behavior: 'smooth' }), 350) } return }
      const falta = Date.parse(x.abre) - Date.parse(x.now)
      if (falta > 0) t = setTimeout(() => pregunta(n), Math.min(falta + 500 + Math.random() * 4000, 36e5))
    }).catch(() => { if (vivo && n < 5) t = setTimeout(() => pregunta(n + 1), 4000) })
    pregunta(0); return () => { vivo = false; clearTimeout(t) }
  }, [A])
  // El bingo solo aparece si está abierto. Se pregunta una vez al entrar y, si hay partida, se va derecho a ella
  const [bingo, setBingo] = useState(null)
  const [sombras, setSombras] = useState([]) // los que siguen cerrados: salen en silueta (Misterio.jsx)
  const cerrado = (k) => setSombras((v) => (v.includes(k) ? v : [...v, k]))
  // De vacaciones: en gris y sin entrar. El fútbol, si el servidor lo tiene cerrado; el bingo, además, mientras no haya partida
  const [fuera, setFuera] = useState([]), [cartel, setCartel] = useState(null)
  const descansa = (k) => setFuera((v) => (v.includes(k) ? v : [...v, k]))
  useEffect(() => {
    let vivo = true
    A.bingo?.().then((b) => { if (!vivo || !b) return; if (!b.on) return descansa('bingo'); setBingo({ ...b, off: new Date(b.now) - Date.now() }); if (['sala', 'juego'].includes(b.juego?.estado) && !ir) { setSala('bingo'); setTimeout(() => document.querySelector('.cs-tabs')?.scrollIntoView({ behavior: 'smooth' }), 200) } }).catch(() => {})
    return () => { vivo = false }
  }, [A])
  // Las carreras, igual; y de paso se pagan las que hubieran quedado pendientes
  const [carreras, setCarreras] = useState(null)
  useEffect(() => {
    let vivo = true
    A.carreras?.().then((c) => { if (!vivo || !c) return; if (!c.on) return cerrado('carreras'); setCarreras({ ...c, off: new Date(c.now) - Date.now() }); if (c.mias[0] && vistos(me.id).carrera !== c.mias[0].slot) { marcar(me.id, 'carrera', c.mias[0].slot); reload() } }).catch(() => {})
    return () => { vivo = false }
  }, [A])
  // Desde que empieza el Gran Premio diario, la sala de las carreras es suya
  const [gp, setGp] = useState(null), [seCierran, setSeCierran] = useState(false)
  useEffect(() => {
    let vivo = true, t = 0
    const otra = (n) => { if (vivo && n < 12 && (ir?.sala === 'carreras' || seCierran)) t = setTimeout(() => pregunta(n + 1), 4000) } // si se viene del anuncio, como en el fútbol
    const pregunta = (n) => A.granPremio?.().then((c) => { if (!vivo) return; if (!c?.on) return otra(n); setGp({ ...c, off: new Date(c.now) - Date.now() }); if (c.saldo !== d.yo.saldo) reload(); if (ir?.sala === 'carreras') { marcar(me.id, 'granpremio', 1); setTimeout(() => document.querySelector('.cs-tabs')?.scrollIntoView({ behavior: 'smooth' }), 350) } }).catch(() => otra(n))
    pregunta(0); return () => { vivo = false; clearTimeout(t) }
  }, [A, seCierran])
  // Y el fútbol. Antes de su hora no se ve nada, ni en silueta
  const [futbol, setFutbol] = useState(null)
  useEffect(() => {
    let vivo = true, t = 0
    // Si se viene del anuncio, se insiste un poco: el reloj del móvil puede ir algo por delante del servidor
    const otra = (n) => { if (vivo && ir?.sala === 'futbol' && n < 12) t = setTimeout(() => pregunta(n + 1), 4000) }
    const pregunta = (n) => A.futbol?.().then((c) => { if (!vivo) return; if (!c?.on) { if (c) descansa('futbol'); return otra(n) } setFutbol({ ...c, off: new Date(c.now) - Date.now() }); if (ir?.sala === 'futbol') { marcar(me.id, 'futbol', 1); setTimeout(() => document.querySelector('.cs-tabs')?.scrollIntoView({ behavior: 'smooth' }), 350) } if (c.mias[0] && vistos(me.id).partido !== c.mias[0].slot) { marcar(me.id, 'partido', c.mias[0].slot); reload() } }).catch(() => otra(n))
    pregunta(0); return () => { vivo = false; clearTimeout(t) }
  }, [A])
  const caja = useParaFuera()
  // Se ha venido desde el anuncio justo al abrirse: se pregunta ya, sin esperar a la próxima vez
  useEffect(() => { if (sala !== 'ajedrez' || d.ajedrez) return; reload(); const i = setInterval(() => reload(), 8000); return () => clearInterval(i) }, [sala, !!d.ajedrez])
  const P = { A, me, d, reload, setHold, go: setSala, onMas: () => { sfx.tap(); setMas(true) } }
  const retos = meRetan(d, me).length + contestados(d, me).length
  const aj = retosAj(d, me).length + meToca(d, me).length + acabadas(d, me).length
  const salas = SALAS.filter(([k]) => (k !== 'poker' || d.poker) && (k !== 'traga' || d.traga) && (k !== 'ajedrez' || d.ajedrez) && (k !== 'blackjack' || bj) && (k !== 'pinball' || pb) && (k !== 'bingo' || bingo || fuera.includes(k)) && (k !== 'carreras' || carreras || gp) && (k !== 'futbol' || futbol || fuera.includes(k)) && (k !== 'retos' || !d.vivo || retos > 0 || sala === 'retos')) // con el casino vivo, los retos salen solo si te han retado; se lanzan desde Ricos
  const hayBingo = (b) => ['sala', 'juego'].includes(b?.juego?.estado)
  const vaca = (k) => (k === 'futbol' ? !futbol : k === 'bingo' && !hayBingo(bingo) && sala !== 'bingo')
  salas.sort((a, b) => vaca(a[0]) - vaca(b[0])) // lo que está de vacaciones, al final
  const menu = useRef(null)
  function entra(k) {
    setSeccion(0); setSala(k)
    if (['futbol', 'carreras', 'blackjack', 'ajedrez', 'pinball'].includes(k)) marcar(me.id, k === 'carreras' && gp ? 'granpremio' : k, 1)
    // el menú sube al borde de arriba para que debajo se vea la sala, que si no quedaría fuera de la pantalla
    setTimeout(() => menu.current?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }), 60)
  }
  // Puede haber empezado una partida de bingo desde que se entró. Quien la abre pasa siempre, para poder sacar el bombo
  async function despierta(k) {
    sfx.tap()
    if (k !== 'bingo' || !bingo) return setCartel(k)
    if (bingo.mando) return entra(k)
    const b = await A.bingo().catch(() => null)
    if (!b?.on || !hayBingo(b)) return setCartel(k)
    setBingo({ ...b, off: new Date(b.now) - Date.now() }); entra(k)
  }
  const avisos = (
    <>
      {d.extra && <Ganado d={d} me={me} onMas={P.onMas} />}
      {d.bote && sala !== 'ruleta' && <Bote b={d.bote} onIr={() => { sfx.tap(); entra('ruleta') }} />}
      {d.bote && <Campeon d={d} me={me} parado={hold == null} />}
    </>
  )
  return (
    <div className="cs" ref={caja}>
      <div className="cs-top">
        <div className="cs-bulbs" aria-hidden="true">{Array.from({ length: 15 }, (_, i) => <i key={i} style={{ '--i': i }} />)}</div>
        <Titulo text="Casino Piñita" />
        <Pin n={hold ?? d.yo.saldo} />
        {d.rasca != null && <Rasca A={A} me={me} d={d} reload={reload} setHold={setHold} irMonedas={() => { setSeccion(seccion + 1); setSala('tienda') }} onMas={P.onMas} />}
      </div>
      {d.vivo && <EnDirecto d={quieto.current} me={me} />}
      {d.vivo && <Emociones d={d} me={me} jugada={jugada} />}
      {mas && d.extra && <Ganar d={d} onClose={() => setMas(false)} />}
      <div ref={menu} className={`tr-tabs cs-tabs ${salas.length === 9 ? 'dos tres' : salas.length > 6 || sombras.length ? 'dos' : ''} ${d.vivo ? 'vivos' : ''}`}>{salas.map(([k, i, l]) => <button key={k} className={`k-${k} ${sala === k ? 'on' : ''} ${vaca(k) ? 'vaca' : ''} ${k === 'ruleta' && d.bote?.hay >= d.bote?.minimo ? 'hot' : ''}`} aria-pressed={sala === k} onClick={() => (vaca(k) ? despierta(k) : entra(k))}><i>{i}</i>{l}{vaca(k) && <small>De vacaciones</small>}{k === 'ruleta' && d.bote?.hay >= d.bote?.minimo && <em className="bo-hot">🔥</em>}{k === 'traga' && !vistos(me.id).traga && <em className="nueva">Nueva</em>}{k === 'pinball' && !vistos(me.id).pinball && <em className="nueva">Nuevo</em>}{k === 'bingo' && hayBingo(bingo) && <em className="nueva">Ya</em>}{k === 'carreras' && !vistos(me.id)[gp ? 'granpremio' : 'carreras'] && <em className="nueva">Nueva</em>}{k === 'futbol' && futbol && !vistos(me.id).futbol && <em className="nueva">Nuevo</em>}{k === 'retos' && retos > 0 && <em>{retos}</em>}{k === 'ajedrez' && (aj > 0 ? <em>{aj}</em> : !vistos(me.id).ajedrez && <em className="nueva">Nuevo</em>)}{k === 'poker' && d.poker.length > 0 && <em className="en">{d.poker.length}</em>}{k === 'blackjack' && (bj.vip?.on ? <em className="vip">VIP</em> : !vistos(me.id).blackjack ? <em className="nueva">Nueva</em> : bj.gente.length > 0 && <em className="en">{bj.gente.length}</em>)}</button>)}<Misterio ks={['carreras'].filter((k) => sombras.includes(k) && !(gp && k === 'carreras'))} /></div>
      {cartel && <Vacaciones k={cartel} onClose={() => setCartel(null)} />}
      {sala === 'apuestas' && avisos}
      {sala === 'apuestas' && <Apuestas {...P} />}
      {sala === 'bingo' && bingo && <Suspense fallback={<div className="loading">Cargando…</div>}><Bingo {...P} inicial={bingo} /></Suspense>}
      {sala === 'carreras' && gp && <Suspense fallback={<div className="loading">Cargando…</div>}><GranPremio {...P} inicial={gp} /></Suspense>}
      {sala === 'carreras' && carreras && !gp && <Suspense fallback={<div className="loading">Cargando…</div>}><Carreras {...P} inicial={carreras} alCerrar={() => setSeCierran(true)} /></Suspense>}
      {sala === 'futbol' && futbol && <Suspense fallback={<div className="loading">Cargando…</div>}><Futbol {...P} inicial={futbol} /></Suspense>}
      {sala === 'futbol' && !futbol && <div className="cs-felt"><p className="cs-ask">{fuera.includes('futbol') ? 'El fútbol está de vacaciones.' : 'Abriendo las puertas del estadio…'}</p></div>}
      {sala === 'traga' && d.traga && <Tragaperras {...P} />}
      {sala === 'pinball' && (pb ? <Suspense fallback={<div className="cs-felt"><p className="cs-ask">Encendiendo las luces…</p></div>}><Pinball {...P} ve={pb} /></Suspense> : <div className="cs-felt"><p className="cs-ask">Encendiendo las luces…</p></div>)}
      {sala === 'ruleta' && <Ruleta {...P} />}
      {sala === 'poker' && d.poker && <Suspense fallback={<div className="cs-felt"><p className="cs-ask">Abriendo las mesas…</p></div>}><Poker {...P} mesa={mesa} onMesa={() => setMesa(null)} /></Suspense>}
      {sala === 'blackjack' && bj && <Suspense fallback={<div className="cs-felt"><p className="cs-ask">Abriendo la mesa…</p></div>}><Blackjack {...P} ve={bj} irVip={!!ir?.vip} /></Suspense>}
      {sala === 'ajedrez' && !d.ajedrez && <div className="cs-felt"><p className="cs-ask">Colocando las piezas…</p></div>}
      {sala === 'ajedrez' && d.ajedrez && <Suspense fallback={<div className="cs-felt"><p className="cs-ask">Colocando las piezas…</p></div>}><Ajedrez {...P} /></Suspense>}
      {sala === 'retos' && <Retos {...P} />}
      {sala === 'tienda' && <Suspense fallback={<div className="loading">Cargando…</div>}><Tienda key={seccion} {...P} seccion={seccion ? 'moneda' : ir?.seccion || null} victima={ir?.victima} editor={ir?.editor} /></Suspense>}
      {sala === 'ricos' && <Ricos {...P} />}
      {sala !== 'apuestas' && avisos}
      <p className="cs-legal">Las piñitas son de mentira: no se compran, no se cambian por nada y no dan puntos en la liga.</p>
    </div>
  )
}

// Cuánto apostar: fichas y "todo"
export function Fichas({ value, onChange, max, opts = [5, 10, 25, 50, 100], todo = true }) {
  return (
    <div className="cs-fichas">
      {opts.map((n) => <button key={n} className={`fi f${n} ${value === n ? 'on' : ''}`} disabled={n > max} aria-pressed={value === n} onClick={() => { sfx.tap(); onChange(n) }}>{n}</button>)}
      {todo && <button className={`fi all ${value === max && !opts.includes(max) ? 'on' : ''}`} disabled={max < 5} onClick={() => { sfx.tap(); onChange(max) }}>Todo</button>}
    </div>
  )
}

export function Caras({ d, off = [], sel = [], onPick, foot }) {
  return (
    <div className="cs-caras">
      {d.gente.map((p) => {
        const i = sel.indexOf(p.id)
        return (
          <button key={p.id} className={i >= 0 ? `sel s${i}` : ''} disabled={off.includes(p.id)} aria-pressed={i >= 0} onClick={() => { sfx.tap(); onPick(p.id) }}>
            <Avatar name={p.name} emoji={p.emoji} size={46} mood={i >= 0 ? 'happy' : 'idle'} /><b>{corto(p.name)}</b>{foot && <small>{foot(p)}</small>}
          </button>
        )
      })}
    </div>
  )
}

function Apuestas({ A, me, d, reload }) {
  const [kind, setKind] = useState('gana')
  const [sel, setSel] = useState([])
  const [stake, setStake] = useState(10)
  const [busy, setBusy] = useState(false)
  const [now, setNow] = useState(Date.now() + d.offset)
  useEffect(() => { const i = setInterval(() => setNow(Date.now() + d.offset), 1000); return () => clearInterval(i) }, [d.offset])
  const left = d.next ? new Date(d.next.closes_at) - now : 0
  useEffect(() => { if (d.next && left <= 0) { const t = setTimeout(reload, 1500); return () => clearTimeout(t) } }, [left <= 0])
  const t = APUESTAS.find((x) => x.k === kind), duelo = kind === 'duelo'
  const P = sel.map((id) => quien(d, id)), ready = sel.length === (duelo ? 2 : 1)
  const odds = !ready ? 0 : duelo ? cuotaDuelo(P[0], P[1]) : P[0][kind]
  const bet = Math.min(stake, d.yo.saldo)
  useOcupado(sel.length > 0 || busy)
  const pagada = sinCobrar(d, me)
  const off = kind === 'ultimo' || kind === 'olvida' ? [me.id] : []
  function pick(id) {
    if (!duelo) return setSel(sel[0] === id ? [] : [id])
    if (sel.includes(id)) return setSel(sel.filter((x) => x !== id))
    const n = [...sel, id].slice(-2)
    setSel(n[1] === me.id ? [me.id, n[0]] : n) // yo siempre voy a ganar mi duelo
  }
  async function send() {
    setBusy(true)
    try { await A.bet(d.next.day, kind, sel[0], duelo ? sel[1] : null, bet, odds); sfx.star(); setSel([]) } catch (e) { notify(e.message) }
    await reload(); setBusy(false)
  }
  async function quitar(b) {
    if (!(await ask(`¿Quitas esta apuesta? Recuperas tus ${b.stake} piñitas.`, { ok: 'Quitarla' }))) return
    try { await A.unbet(b.id) } catch (e) { notify(e.message) }
    reload()
  }
  return (
    <>
      {pagada && <Cobro d={d} me={me} mesa={pagada} onClose={() => { marcar(me.id, 'mesa', pagada.day); reload() }} />}
      {d.quien && <Quien A={A} me={me} d={d} reload={reload} />}
      {d.next && left > 0 ? (
        <div className="cs-felt">
          <div className="cs-close"><b>¿Qué pasará el próximo día?</b><span>Cierra en {fmtLeft(left)}</span></div>
          <div className="cs-kinds">{APUESTAS.map((x) => <button key={x.k} className={kind === x.k ? 'on' : ''} aria-pressed={kind === x.k} onClick={() => { setKind(x.k); setSel([]) }}><i>{x.icon}</i>{x.name}</button>)}</div>
          <p className="cs-ask">{t.ask}</p>
          <Caras d={d} off={off} sel={sel} onPick={pick} foot={(p) => (duelo ? (sel[0] && sel[0] !== p.id ? (sel[1] ? (sel[1] === p.id ? 'pierde' : ' ') : `gana ${fmtCuota(cuotaDuelo(quien(d, sel[0]), p))}`) : sel[0] === p.id ? 'gana' : ' ') : fmtCuota(p[kind]))} />
          {ready && d.mias.length < 5 && (
            <div className="cs-bet">
              <p><b>{t.say(...P.map((p) => corto(p.name)))}</b> <em>{fmtCuota(odds)}</em></p>
              <Fichas value={bet} onChange={setStake} max={d.yo.saldo} />
              <button className="cs-go" disabled={busy || bet < 5} onClick={send}>{bet < 5 ? 'No te llegan las piñitas' : <>Apostar {bet}<small>Si aciertas, cobras {cobra(bet, odds)}</small></>}</button>
            </div>
          )}
          {ready && d.mias.length >= 5 && <p className="cs-ask">Ya tienes 5 apuestas para el próximo día. Quita alguna si quieres cambiar.</p>}
        </div>
      ) : <div className="cs-felt center"><p className="cs-ask">{d.next ? 'La mesa se está cerrando…' : 'Ahora no hay apuestas abiertas.'}</p></div>}
      {d.next && (
        <div className="panel">
          <h3>Tus apuestas para el próximo día <small>{d.mias.length} de 5</small></h3>
          {d.mias.length === 0 && <p className="hint">Todavía ninguna.</p>}
          {d.mias.map((b) => <Linea key={b.id} d={d} b={b} end={<button className="btn small" onClick={() => quitar(b)}>Quitar</button>} />)}
          <p className="hint">{d.mesa ? `${d.mesa === 1 ? 'Ha apostado 1 persona' : `Han apostado ${d.mesa} personas`}. ` : ''}A las {fmtTime(d.next.closes_at)} se cierra la mesa y se destapa lo que ha apostado cada uno.</p>
        </div>
      )}
      {d.mesas.map((m) => (m.done
        ? <Mesa key={m.day} d={d} m={m} me={me} title={`Así acabó la mesa del ${fmtShort(m.day)}`} />
        : <Mesa key={m.day} d={d} m={m} me={me} title={new Date(m.reveal_at) > now ? `En juego: ${fmtEse(m.day)}` : 'Contando los puntos…'} hint={`Se pagan el ${fmtEse(m.day)} a las ${fmtTime(new Date(m.reveal_at).getTime() + 20 * 60000)}, cuando ya no queda nadie jugando.`} />))}
      <div className="panel rules">
        <h3>¿Cómo va?</h3>
        <p>La cuota es lo que se multiplica: 10 piñitas a x4,5 son 45 si aciertas. Cambia según cómo le va a cada uno en la liga.</p>
        <p>Se apuesta siempre por el día siguiente, y nadie puede apostar en su contra.</p>
        <p>Si dos empatan arriba o abajo, valen los dos. Si un duelo acaba en empate, recuperas lo tuyo.</p>
      </div>
    </>
  )
}

const Linea = ({ d, b, who, end }) => (
  <div className={`cs-line ${b.payout > 0 ? 'ok' : b.payout === 0 ? 'no' : ''}`}>
    {who && <Avatar name={who.name} emoji={who.emoji} size={34} />}
    <span>{who && <b>{corto(who.name)}</b>}<em>{decir(d, b)}</em><small>{b.stake} a {fmtCuota(b.odds)}</small></span>
    {end}
  </div>
)

function Mesa({ d, m, me, title, hint }) {
  const [all, setAll] = useState(false)
  const bets = m.done ? m.bets : [...m.bets].sort((x, y) => (y.who === me.id) - (x.who === me.id) || y.stake - x.stake), show = all ? bets : bets.slice(0, 6)
  return (
    <div className="panel">
      <h3>{title}</h3>
      {hint && <p className="hint" style={{ marginTop: 0 }}>{hint}</p>}
      {show.map((b) => <Linea key={b.id} d={d} b={b} who={quien(d, b.who)} end={b.payout == null ? <span className="cs-pot">hasta <Pin n={cobra(b.stake, b.odds)} /></span> : <span className={`cs-net ${b.payout > b.stake ? 'up' : b.payout ? '' : 'dn'}`}>{b.payout > b.stake ? '+' : ''}{b.payout - b.stake}</span>} />)}
      {bets.length > show.length && <button className="btn small" onClick={() => setAll(true)}>Ver las {bets.length}</button>}
    </div>
  )
}

// Al entrar después del pago: lo mío y quién se ha forrado o arruinado esa noche
function Cobro({ d, me, mesa, onClose }) {
  const net = {}
  mesa.bets.forEach((b) => { net[b.who] = (net[b.who] || 0) + b.payout - b.stake })
  const mine = mesa.bets.filter((b) => b.who === me.id), total = net[me.id]
  const orden = Object.entries(net).map(([id, n]) => ({ p: quien(d, +id), n })).sort((x, y) => y.n - x.n), up = orden[0], down = orden[orden.length - 1]
  useEffect(() => { total > 0 ? fanfarria.tachan(true) : sfx.bad() }, [])
  return (
    <div className="modal-bg">
      <div className="modal center cs-felt cs-cobro">
        <Titulo text={total > 0 ? '¡Has cobrado!' : total === 0 ? 'Ni fu ni fa' : 'La banca gana'} />
        <div className={`cs-total ${total > 0 ? 'up' : 'dn'}`}><Pin n={total} sign /></div>
        {mine.map((b) => <Linea key={b.id} d={d} b={b} end={<span className={`cs-net ${b.payout > b.stake ? 'up' : b.payout ? '' : 'dn'}`}>{b.payout > b.stake ? '+' : ''}{b.payout - b.stake}</span>} />)}
        {orden.length > 1 && up.n > 0 && <p>🤑 Quien más se ha forrado: <b>{corto(up.p.name)}</b> (+{up.n})</p>}
        {orden.length > 1 && down.n < 0 && <p>🕳️ Quien más se ha arruinado: <b>{corto(down.p.name)}</b> ({down.n})</p>}
        <button className="btn primary big" onClick={onClose}>{total > 0 ? 'A seguir' : 'Mañana lo recupero'}</button>
      </div>
      {total > 0 && <Confeti power={150} y={0.4} />}
    </div>
  )
}

function Ricos({ A, me, d, go }) {
  const y = d.yo, rb = robado(A.visto?.('get_robo')), rows = [['Para empezar', 100], ['Paga diaria (20 cada día)', y.paga], ['Por jugar, votar, rascar y regalos', y.juegos + rb], ['Robado por ???', -rb], ['Por contestar el trivial (10 al día)', y.trivial], ['Apuestas', y.apuestas], ['En las mesas de juego', y.mesas], ['Retos', y.retos], ['Gastado en la tienda', -y.gastado], ['Apartado en apuestas, retos y póker', -y.en_juego]].filter((r) => r[1])
  return (
    <>
      {d.vivo && <button className="cs-go ri-retar" onClick={() => { sfx.tap(); go('retos') }}>⚔️ Retar a alguien<small>Dados, cara o cruz, pares o nones… de tú a tú</small></button>}
      <div className="panel">
        <h3>🤑 Los más ricos</h3>
        <div className="cs-ricos">
          {d.ricos.map((r, i) => {
            const p = quien(d, r.id)
            return <div key={r.id} className={r.id === me.id ? 'me' : ''}><b className="pos">{i + 1}</b><Avatar name={p.name} emoji={p.emoji} size={40} mood={i < 3 ? 'happy' : 'idle'} /><span><b>{p.name}</b><Mote name={p.name} />{r.apuestas !== 0 && <small className={r.apuestas > 0 ? 'up' : 'dn'}>{r.apuestas > 0 ? `Ha ganado ${r.apuestas} jugando` : `Ha perdido ${-r.apuestas} jugando`}</small>}</span><Pin n={r.total} /></div>
          })}
        </div>
        <p className="hint">Aquí cuenta también lo que cada uno tiene apostado y sin resolver.</p>
      </div>
      <div className="panel">
        <h3>De dónde salen tus piñitas</h3>
        <table className="cs-cuentas"><tbody>{rows.map(([l, n]) => <tr key={l}><td>{l}</td><td className={n < 0 ? 'dn' : ''}>{n > 0 ? '+' : ''}{n}</td></tr>)}<tr className="sum"><td>Tienes</td><td>{y.saldo}</td></tr></tbody></table>
        <p className="hint">Si te arruinas, rasca tus boletos gratis o espera a la paga de mañana.{d.extra && ' Usando la app se ganan más rascas y tiradas.'} {Date.now() < GANAR_MAS ? 'Jugar los juegos del día también da piñitas, ganes o pierdas.' : 'Cada juego del día da 50, ganes o pierdas.'} Y en el Salón, volver a jugar a los de otros días da hasta 300 más.{d.quien && ' Votar en «¿Quién es más probable que…?», 5.'}</p>
      </div>
      {d.bromas.length > 0 && <div className="panel"><h3>🤡 Últimas fechorías</h3>{d.bromas.map((b) => <p key={b.id} className="cs-fech"><b>{corto(quien(d, b.de).name)}</b> a <b>{corto(quien(d, b.a).name)}</b>: {TIENDA.broma.items[b.item].toLowerCase()} <small>{fmtMsgTime(b.at)}</small></p>)}</div>}
    </>
  )
}
