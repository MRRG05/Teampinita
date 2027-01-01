import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { COLOR, PENA, decena, filas, mote, resumen, saleA, sinRepetir, van } from '../bingo'
import { bingoSon } from '../bingoSon'
import { Avatar, Muneco } from '../caras'
import { corto, quien } from '../casino'
import Confeti from '../confeti'
import { fanfarria } from '../fanfarria'
import { MuteBtn, Titulo } from '../games/portada'
import { sfx } from '../games/sfx'
import { PINITA } from '../tiendaArt'
import { SinAtras, ask, notify, useWakeLock } from '../ui'
import Bombo, { TARDA } from './Bombo'
import { Pin } from './CasinoHoy'
import './bingo.css'

const ENTRA = 1700 // la bola se ve antes en grande y luego entra en la fila de las últimas (ms)
const RITMOS = [[7.5, 'Con calma'], [6, 'Normal'], [4.8, 'A toda mecha']]
const claveVoz = (name) => corto(name).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
const lista = (ns) => (ns.length < 2 ? ns[0] : `${ns.slice(0, -1).join(', ')} y ${ns.at(-1)}`)
const Bola = ({ n, cls = '' }) => { const [a, b, c] = COLOR[decena(n)]; return <span className={`bg-bola ${cls}`} style={{ '--a': a, '--b': b, '--c': c }}><i>{n}</i></span> }

// Lo que sabe el móvil de la partida. La partida entera se pide cada 6-8 s esperando a que empiece y cada medio minuto mientras se juega;
// en juego, además, se pregunta cada par de segundos si alguien ha cantado (bingoPulso, que solo devuelve un número).
// La hora buena es la del servidor: se queda con la medida del viaje más corto.
function useBingo(A, inicial) {
  const [b, setB] = useState(inicial), [mal, setMal] = useState(false)
  const reloj = useRef({ rtt: 1e9, off: inicial?.off || 0 }), cartas = useRef({}), tm = useRef(), vivo = useRef(true), hora = useCallback(() => Date.now() + reloj.current.off, [])
  const pide = useCallback(async () => {
    clearTimeout(tm.current)
    if (document.visibilityState !== 'visible') return
    let x = null
    const t0 = Date.now()
    try { x = await A.bingo(cartas.current.id ?? null) } catch { if (vivo.current) { setMal(true); tm.current = setTimeout(pide, 2000 + Math.random() * 2000) } return }
    if (!vivo.current) return
    const rtt = Date.now() - t0
    if (rtt < reloj.current.rtt) reloj.current = { rtt, off: new Date(x.now) - (t0 + rtt / 2) }
    const j = x.juego
    if (j?.cartas) cartas.current = { id: j.id, cartas: j.cartas }
    if (j && j.estado === 'fin' && cartas.current.id === j.id) j.cartas = cartas.current.cartas
    setMal(false); setB(x)
    let espera = 6000 + Math.random() * 2000
    if (j?.estado === 'juego') {
      if (j.para_at) espera = new Date(j.cantos.at(-1).resuelve) - hora() + 100 + Math.random() * 500 // a por el veredicto
      else espera = j.bolas.length < 90 ? saleA(j, j.bolas.length) - hora() - 20000 - Math.random() * 15000 : saleA(j, Math.max(90, j.base + 1)) - hora() + 25500 + Math.random() * 1000
    }
    clearTimeout(tm.current); tm.current = setTimeout(pide, Math.max(j?.para_at ? 400 : 2500, espera))
  }, [A])
  useEffect(() => {
    vivo.current = true; pide()
    const vuelve = () => document.visibilityState === 'visible' && pide()
    document.addEventListener('visibilitychange', vuelve)
    return () => { vivo.current = false; clearTimeout(tm.current); document.removeEventListener('visibilitychange', vuelve) }
  }, [pide])
  const j = b?.juego
  useEffect(() => {
    if (j?.estado !== 'juego' || j.para_at) return
    let t = 0, fallos = 0
    const mira = async () => {
      if (document.visibilityState === 'visible' && van(j, hora()) >= 4 && !(j.base && hora() < new Date(j.t0) - 1500)) {
        try { const v = await A.bingoPulso(j.id); if (t === null) return; if (fallos > 1) setMal(false); fallos = 0; if (v !== j.v) return pide() } catch { if (++fallos === 2) setMal(true) }
      }
      if (t !== null) t = setTimeout(mira, 2000 + Math.random() * 500)
    }
    t = setTimeout(mira, Math.random() * 2000)
    return () => { clearTimeout(t); t = null }
  }, [A, j?.id, j?.estado, j?.v, j?.para_at])
  return { b, mal, pide, hora }
}

export default function Bingo({ A, me, d, reload, inicial }) {
  const { b, mal, pide, hora } = useBingo(A, inicial), j = b?.on ? b.juego : null
  const [secs, setSecs] = useState(6), [busy, setBusy] = useState(false), [eligeVoz, setEligeVoz] = useState(() => localStorage.getItem('tp_bingo_voz'))
  const canta = eligeVoz == null ? !!(j ? j.opener === me.id : b?.mando) : eligeVoz === '1' // si no se ha elegido, canta el móvil de quien saca el bombo
  const [abierta, setAbierta] = useState(null), [cerrada, setCerrada] = useState(null) // partidas que se están viendo o que se han cerrado a mano
  const [menos, setMenos] = useState(0) // lo pagado que aún no sale en el saldo de fuera
  const voz = (v) => { localStorage.setItem('tp_bingo_voz', v ? '1' : '0'); setEligeVoz(v ? '1' : '0'); sfx.tap(); if (v) bingoSon.di('inicio') }
  const hace = async (f, luego) => { setBusy(true); try { await f(); luego?.() } catch (e) { notify(e.message) } await pide(); setBusy(false) }
  useEffect(() => { setMenos(0) }, [d.yo.saldo])
  // Con cartón se entra solo al empezar; quien solo mira, cuando quiera
  const mia = j && j.estado === 'juego' && j.gente.some((g) => g.id === me.id)
  useEffect(() => { if (mia && cerrada !== j.id) setAbierta(j.id) }, [mia, j?.id])
  const viendo = j && abierta === j.id && (j.estado === 'juego' || j.cartas)
  const cierra = () => { setCerrada(j.id); setAbierta(null); reload(); pide() }
  const fin = useMemo(() => (j?.estado === 'fin' && j.cartas ? resumen(j) : null), [j]), saldo = d.yo.saldo - menos
  if (!b?.on) return <div className="cs-felt center"><p className="cs-ask">{mal ? 'No hay conexión. Lo sigo intentando…' : 'Sacando el bombo…'}</p></div>
  const sala = j?.estado === 'sala', faltanDe = sala ? d.gente.filter((p) => !j.gente.some((g) => g.id === p.id)) : []
  const empezar = async () => {
    if (faltanDe.length && !(await ask(`Sin cartón: ${lista(faltanDe.map((p) => corto(p.name)))}. ¿Empezamos ya? Luego no podrán entrar.`, { ok: '¡Que empiece!', cancel: 'Espero' }))) return
    hace(() => A.bingoEmpezar(j.id))
  }
  return (
    <>
      <div className="cs-felt bg-sala">
        <div className="bg-cartel"><Titulo text="¡BINGO!" /></div>
        <div className="bg-mini">{!viendo && <Bombo solo ritmo={1} />}</div>
        {sala ? <>
          {j.extra > 0 && <p className="bg-extra">¡Bote acumulado! Nadie cantó la última vez.</p>}
          <div className="bg-botes"><Premio t="Línea" n={j.linea} /><Premio t="Bingo" n={j.bingo} gordo /></div>
          <p className="cs-ask">{j.gente.length === 0 ? 'El bombo está listo. ¿Quién se apunta?' : `${j.gente.length === 1 ? 'Ya hay 1 persona' : `Ya hay ${j.gente.length} personas`} con cartón. El bote crece con cada una.`}</p>
          <div className="bg-gente">{j.gente.map((g) => { const p = quien(d, g.id); return <span key={g.id}><Avatar name={p.name} emoji={p.emoji} size={42} mood="happy" />{g.n > 1 && <em>x2</em>}<b>{corto(p.name)}</b></span> })}</div>
          {j.mios.map((c, i) => <Carton key={i} nums={c} n={i + 1} de={j.mios.length} serie={serieDe(c)} />)}
          {j.mios.length === 0 && <button className="cs-go" disabled={busy} onClick={() => hace(() => A.bingoCarton(j.id), sfx.star)}>Coger mi cartón<small>Gratis, invita la casa</small></button>}
          {j.mios.length === 1 && <button className="cs-go bg-dos" disabled={busy || saldo < j.precio} onClick={() => hace(() => A.bingoCarton(j.id), () => { sfx.star(); setMenos(menos + j.precio) })}>{saldo < j.precio ? 'No te llega para otro cartón' : <>Jugar con 2 cartones<small>El segundo cuesta {j.precio} piñitas</small></>}</button>}
          {j.mios.length > 0 && !b.mando && <p className="cs-ask">Todo listo. Empieza cuando {corto(quien(d, j.opener).name)} le dé a la manivela.</p>}
        </> : j?.estado === 'juego' ? <>
          <p className="cs-ask">Hay una partida en marcha.</p>
          <button className="cs-go" onClick={() => setAbierta(j.id)}>{mia ? 'Volver a mi cartón' : 'Ver la partida'}</button>
        </> : <>
          {fin && <div className="bg-ultima"><small>La última partida</small>
            {[['Línea', fin.linea, j.linea], ['Bingo', fin.bingo, j.bingo]].map(([t, ps, n]) => <div key={t}>{ps.length ? <><span className="bg-caras">{ps.map((id) => <Avatar key={id} name={quien(d, id).name} emoji={quien(d, id).emoji} size={36} mood="happy" />)}</span><b>{t} de {lista(ps.map((id) => corto(quien(d, id).name)))}</b><Pin n={n} /></> : <b>{t}: nadie se dio cuenta</b>}</div>)}
            <Despistes r={fin} d={d} me={me} /></div>}
          {!b.mando && <p className="cs-ask">Ahora no hay partida. En cuanto se saque el bombo, aquí sale tu cartón.</p>}
        </>}
        {(!j || j.estado !== 'juego') && <div className="bg-voz"><b>¿Quién canta los números?</b><div><button className={canta ? 'on' : ''} aria-pressed={canta} onClick={() => voz(true)}>🔊 Este móvil</button><button className={canta ? '' : 'on'} aria-pressed={!canta} onClick={() => voz(false)}>🤫 Otro móvil</button></div><small>{canta ? 'Aquí suenan la voz y la música. En iPhone, quita el modo silencio.' : 'Si estáis juntos, con que cante uno basta. Desde casa, pon el tuyo.'}</small></div>}
      </div>
      {b.mando && (!j || j.estado !== 'juego') && (
        <div className="panel bg-mando">
          <h3>👑 El mando es tuyo</h3>
          {sala ? <>
            <p className="hint">{faltanDe.length ? `Sin cartón todavía: ${lista(faltanDe.map((p) => corto(p.name)))}.` : 'Tiene cartón todo el mundo.'}</p>
            <button className="btn primary big" disabled={busy || j.gente.length < 1} onClick={empezar}>¡Que empiece el bingo!</button>
            <div className="row center">{!me.tester && !j.avisado && faltanDe.length > 0 && <button className="btn small" disabled={busy} onClick={() => hace(() => A.bingoAvisar(j.id), () => notify('Aviso enviado a los móviles de quien no tiene cartón.'))}>🔔 Avisar a quien falta</button>}
              <button className="btn small" disabled={busy} onClick={async () => { if (await ask('¿Guardas el bombo? Se quita esta partida y se devuelven las piñitas de los segundos cartones.', { ok: 'Guardarlo' })) hace(() => A.bingoAnular(j.id), reload) }}>Guardar el bombo</button></div>
          </> : <>
            <p className="hint">Al sacar el bombo, cada uno puede coger su cartón. Empieza cuando tú digas.</p>
            <div className="bg-ritmo">{RITMOS.map(([s, t]) => <button key={s} className={secs === s ? 'on' : ''} aria-pressed={secs === s} onClick={() => { sfx.tap(); setSecs(s) }}><b>{t}</b><small>una bola cada {String(s).replace('.', ',')} s</small></button>)}</div>
            <button className="btn primary big" disabled={busy} onClick={() => hace(() => A.bingoAbrir(secs), sfx.star)}>Sacar el bombo</button>
          </>}
        </div>
      )}
      <div className="panel rules">
        <h3>¿Cómo se juega?</h3>
        <p>Cada cartón tiene 15 números. Cuando salga uno tuyo, tócalo para marcarlo. La app no avisa de nada: si se te pasa, se te pasa.</p>
        <p>Si completas una fila, canta línea; si completas el cartón, canta bingo. Mantén pulsado el botón, y si estáis juntos, ¡grítalo!</p>
        <p>El bombo se para y se comprueba tu cartón. Cuentan los números que han salido, los hayas marcado o no.</p>
        <p>Si nadie lo ve, la partida sigue hasta que alguien cante. Si cantan varios con la misma bola, se reparte.</p>
        <p>Si cantas y no lo tienes, se entera todo el mundo y pasas {PENA} bolas sin poder cantar.</p>
        <p>El primer cartón es gratis y la casa pone {b.casa} piñitas por persona. El segundo cuesta {b.precio}, que van enteras al bote.</p>
      </div>
      {viendo && <Partida key={j.id} j={j} A={A} pide={pide} me={me} d={d} hora={hora} mal={mal} canta={canta} onVoz={voz} onClose={cierra} />}
    </>
  )
}

const Premio = ({ t, n, gordo, ya }) => <span className={`bg-premio ${gordo ? 'gordo' : ''} ${ya ? 'ya' : ''}`}><small>{t}</small>{ya ? <b>Cantada</b> : <Pin n={n} />}</span>

// Un cartón impreso: marcas = lo tachado; brilla = filas que se enseñan completas al comprobarlo
function Carton({ nums, n, de = 1, marcas, onToca, brilla, serie }) {
  return (
    <div className={`bg-carton c${n}`}>
      <div className="bg-cab"><b>Team Piñita</b><span>{de > 1 ? `Cartón ${n}` : 'Cartón'}{serie ? ` · n.º ${String(serie).padStart(4, '0')}` : ''}</span></div>
      <div className="bg-num">{filas(nums).map((f, i) => f.map((x, c) => (x ? <button key={x} type="button" disabled={!onToca} aria-pressed={!!marcas?.has(x)} className={`${marcas?.has(x) ? 'si' : ''} ${brilla?.has(i) ? 'oro' : ''}`} style={{ '--b': COLOR[c][1], '--c': c, '--g': `${((x * 47) % 50) - 25}deg` }} onClick={() => onToca(x)}><i>{x}</i></button> : <u key={`${i}${c}`} className={brilla?.has(i) ? 'oro' : ''} />)))}</div>
    </div>
  )
}
const serieDe = (nums) => nums.reduce((a, x) => (a * 31 + x) % 9973, 7)

const guardadas = (id) => { try { const x = JSON.parse(localStorage.getItem('tp_bingo_marcas')); return x?.id === id ? x.m : [] } catch { return [] } }
const NOMBRE = { linea: 'línea', bingo: 'bingo' }

function Partida({ j, A, me, d, hora, mal, canta, pide, onVoz, onClose }) {
  const mios = j.mios, comienzo = +new Date(j.starts_at), ult = j.cantos.at(-1)
  // En qué punto va: i = bolas sacadas, vis = las que ya se ven en grande, y la fase. Todo sale de la hora.
  const calcula = useCallback(() => {
    const t = hora(), fin = j.estado === 'fin', i = fin ? j.bolas.length : van(j, t), sale = i > j.base ? saleA(j, i) + TARDA : 0
    const vis = !fin && t < sale ? i - 1 : i
    let fase = t < comienzo ? 'cuenta' : i === 0 ? 'arranca' : ''
    if (fin) fase = j.cantado ? 'bingo' : 'nadie'
    else if (ult && !ult.sigue) { if (t >= Math.max(+new Date(ult.para), sale + 300)) fase = 'duda' }
    else if (ult && t < new Date(ult.sigue) - 300) fase = ult.voces.some((v) => v.que === 'linea' && v.gana) ? 'linea' : 'falso'
    const lim = i === 90 && !fin && !j.para_at ? Math.max(0, Math.ceil(((j.base === 90 ? +new Date(j.t0) : saleA(j, 90)) + 25000 - t) / 1000)) : null
    const fila = !fin && t < sale + ENTRA ? i - 1 : i
    return { i, vis, fila, fase, cuenta: t < comienzo ? Math.ceil((comienzo - t) / 1000) : 0, lim, seco: !fin && !j.para_at && i >= j.bolas.length && i < 90 }
  }, [j])
  const [s, setS] = useState(calcula)
  useEffect(() => { const f = () => setS((o) => { const n = calcula(); return Object.keys(n).every((k) => n[k] === o[k]) ? o : n }); f(); const x = setInterval(f, 90); return () => clearInterval(x) }, [calcula])
  const { i, vis, fila, fase, cuenta, lim } = s, actual = vis ? j.bolas[vis - 1] : null
  const [marcas, setMarcas] = useState(() => new Set(guardadas(j.id))), [tablero, setTablero] = useState(!mios.length), [mio, setMio] = useState(null), [aviso, setAviso] = useState('')
  useWakeLock(true)
  useEffect(() => { const y = document.body.style.overflow; document.body.style.overflow = 'hidden'; return () => { document.body.style.overflow = y } }, [])

  const fuera = useMemo(() => new Set(j.bolas.slice(0, vis)), [vis, j.id])
  // Se marca y se desmarca lo que cada cual quiera, haya salido o no: decir que no sería una pista
  const toca = (x) => { sfx.tap(); const m = new Set(marcas); m.has(x) ? m.delete(x) : m.add(x); setMarcas(m); localStorage.setItem('tp_bingo_marcas', JSON.stringify({ id: j.id, m: [...m] })) }
  const pena = Math.max(0, ...j.cantos.filter((c) => c.bola != null && c.voces.some((v) => v.p === me.id && v.ok === false)).map((c) => Math.min(90, c.bola + PENA)))

  // ¡Cantar! Vale el momento de pulsar; si la conexión falla, se reintenta con esa misma hora
  const cantar = async (que, cuando) => {
    const at = new Date(cuando).toISOString(), tope = Date.now() + 18000
    setAviso(''); setMio(que); fanfarria.tachan(true); navigator.vibrate?.([120, 60, 120, 60, 300])
    for (;;) {
      try { await A.bingoCantar(j.id, que, at); break } catch (e) {
        if (e.code === 'P0001' || Date.now() > tope) { setMio(null); setAviso(e.code === 'P0001' ? e.message : 'No hay conexión y no ha llegado. Prueba otra vez.'); break }
        await new Promise((ok) => setTimeout(ok, 900))
      }
    }
    pide()
  }
  useEffect(() => { if (mio && (/linea|falso|bingo|nadie/.test(fase) || (ult?.sigue && !j.para_at))) { const t = setTimeout(() => setMio(null), 400); return () => clearTimeout(t) } }, [fase, j.v])
  useEffect(() => { if (aviso) { const t = setTimeout(() => setAviso(''), 6000); return () => clearTimeout(t) } }, [aviso])

  const voces = ult?.voces || [], buenas = (que) => voces.filter((v) => v.que === que && v.gana), dela = (id) => corto(quien(d, id).name)
  const ganan = fase === 'linea' ? buenas('linea') : fase === 'bingo' ? buenas('bingo') : [], ids = ganan.map((v) => v.p), ns = ids.map(dela)
  const deBingo = voces.some((v) => v.que === 'bingo'), cantan = sinRepetir(voces.filter((v) => !deBingo || v.que === 'bingo').map((v) => v.p)), queCantan = deBingo ? 'bingo' : 'linea'

  // Sonidos: solo al pasar de un momento al siguiente, nunca al entrar a mitad
  const antes = useRef(null)
  useEffect(() => { if (canta) bingoSon.prepara(['inicio', 'linea', 'sigue', 'vuelve', 'bingo', 'reparto', 'falso', 'falso2', 'falso3', ...(vis > 80 ? ['ultima', 'nadie'] : []), ...(vis > 40 ? ['despistados'] : []), ...j.bolas.slice(vis, vis + 4).map((n) => `n${String(n).padStart(2, '0')}`)]) }, [vis, canta])
  useEffect(() => { if (canta) bingoSon.prepara(cantan.map((id) => `${queCantan[0]}-${claveVoz(quien(d, id).name)}`)) }, [ult?.id, voces.length, canta])
  useEffect(() => {
    const o = antes.current; antes.current = s; if (!o) return
    const tms = [], luego = (k, ms) => tms.push(setTimeout(() => bingoSon.di(k), ms))
    if (canta && vis === o.vis + 1 && fase !== 'duda') bingoSon.di(`n${String(actual).padStart(2, '0')}`)
    if (cuenta && cuenta !== o.cuenta && cuenta <= 10 && (canta || cuenta <= 3)) fanfarria.latido(cuenta)
    if (canta && lim != null && o.lim == null && o.vis >= 89) luego('ultima', 3200)
    if (fase === o.fase) return
    if (fase === 'arranca' && canta) bingoSon.di('inicio')
    if (fase === 'duda' && canta) { bingoSon.di(queCantan); setTimeout(() => fanfarria.redoble(2.2), 2000) }
    if (fase === 'linea' || fase === 'bingo') {
      const l = fase === 'linea', k = `${l ? 'l' : 'b'}-${claveVoz(quien(d, ids[0]).name)}`
      if (canta) { l ? bingoSon.linea() : bingoSon.final(); setTimeout(() => bingoSon.di(ids.length === 1 && bingoSon.hay(k) ? k : 'reparto'), l ? 1400 : 900); if (l) setTimeout(() => bingoSon.di('sigue'), 6200) }
      else if (ids.includes(me.id)) fanfarria.tachan(true)
    }
    if (fase === 'falso') { sfx.bad(); if (canta) { bingoSon.di(['falso', 'falso2', 'falso3'][ult.id % 3]); setTimeout(() => bingoSon.di('vuelve'), 3900) } }
    if (fase === 'nadie' && canta) bingoSon.di('nadie')
  }, [s])
  // La música sube con las bolas que van. Nunca según lo cerca que esté alguien, que sería una pista
  const nivel = !j.dada ? (vis < 25 ? 0 : 1) : vis < 45 ? 0 : vis < 62 ? 1 : 2, parada = /duda|linea|falso|bingo|nadie/.test(fase)
  useEffect(() => { if (canta) bingoSon.musica(nivel); else bingoSon.para() }, [canta, nivel])
  useEffect(() => { bingoSon.calla(parada || !!mio) }, [parada, !!mio, canta])
  useEffect(() => () => bingoSon.para(), [])

  // En la fila de abajo la primera es la que acaba de salir: así el número está siempre a la vista, aunque el bombo no se viera
  const ultimas = j.bolas.slice(Math.max(0, fila - 5), fila).reverse(), acabada = j.estado === 'fin'
  const filaDe = (nums) => new Set(filas(nums).flatMap((f, k) => (f.every((x) => !x || fuera.has(x)) ? [k] : [])))
  const faltan = (v) => { const f = filas(v.nums).map((x) => x.filter((n) => n && !fuera.has(n)).length); return v.que === 'bingo' ? f[0] + f[1] + f[2] : Math.min(...f) }
  const falsas = voces.filter((v) => v.ok === false)
  return (
    <div className={`bg-show ${parada || mio ? 'apagon' : ''} ${nivel === 2 ? 'tension' : ''} ${tablero ? 'con-tablero' : ''}`} role="dialog" aria-modal="true" aria-label="Partida de bingo">
      <SinAtras />
      <div className="bg-top">
        <button onClick={async () => { if (acabada || !mios.length || await ask('¿Sales de la partida? Sigue sin ti y puedes volver cuando quieras, pero desde fuera no se puede cantar.', { ok: 'Salir', cancel: 'Me quedo' })) onClose() }} aria-label="Salir">✕</button>
        <div className="bg-botes"><Premio t="Línea" n={j.linea} ya={!!j.dada} /><Premio t="Bingo" n={j.bingo} gordo /></div>
        <button className={canta ? 'on' : ''} aria-pressed={canta} aria-label="Cantar en este móvil" onClick={() => onVoz(!canta)}>{canta ? '🔊' : '🤫'}</button>
      </div>
      <div className="bg-escena">
        <Bombo fuera={j.bolas.slice(0, Math.max(0, i - 1))} sale={i ? j.bolas[i - 1] : null} hace={i > j.base ? hora() - saleA(j, i) : 1e6} ritmo={fase === 'cuenta' ? (cuenta < 4 ? 2 : 1) : parada || i === 90 ? 0 : 1} />
        <div className="bg-heroe" aria-live="polite">{actual && <div key={vis} className="bg-sale"><Bola n={actual} cls="grande" /><b>{mote(actual)}</b></div>}</div>
        {cuenta > 0 && <div className="bg-cuenta"><small>Se cierran los cartones</small><b key={cuenta}>{cuenta}</b><span className="bg-caras">{j.gente.map((g) => <Avatar key={g.id} name={quien(d, g.id).name} emoji={quien(d, g.id).emoji} size={34} mood="happy" />)}</span></div>}
        {fase === 'arranca' && <div className="bg-cuenta"><Titulo text="¡Suerte!" /></div>}
      </div>
      <div className="bg-ultimas"><span>{vis ? `Bola ${vis}` : ''}</span>{ultimas.map((n, k) => <Bola key={n} n={n} cls={k || fila < vis ? '' : 'ultima'} />)}<button onClick={() => { sfx.tap(); setTablero(!tablero) }} aria-pressed={tablero} hidden={!mios.length}>{tablero ? 'Mi cartón' : 'Tablero'}</button></div>
      {tablero ? <div className="bg-tablero" aria-label="Números que han salido">{Array.from({ length: 90 }, (_, k) => k + 1).map((n) => <i key={n} className={`${fuera.has(n) ? 'si' : ''} ${n === actual ? 'ya' : ''}`} style={{ '--b': COLOR[decena(n)][1] }}>{n}</i>)}</div>
        : <div className={`bg-mios ${mios.length === 1 ? 'uno' : ''}`}>{mios.map((c, k) => <Carton key={k} nums={c} n={k + 1} de={mios.length} marcas={marcas} onToca={toca} serie={serieDe(c)} />)}</div>}
      <p className={`bg-aviso ${aviso || lim != null ? 'ya' : ''}`} role="status">{aviso || (s.seco || mal ? 'Se ha ido la conexión. Volviendo…' : lim != null ? `¡No quedan bolas! ${lim} s para cantar` : pena > vis ? `Por la falsa alarma, sin cantar hasta la bola ${pena}` : mios.length ? 'Mantén pulsado para cantar' : 'Estás mirando la partida')}</p>
      {mios.length > 0 && <div className="bg-cantar">{['linea', 'bingo'].map((q) => <Canta key={q} que={q} off={acabada || !!mio || parada || pena > vis || vis < (q === 'linea' ? 5 : 15) || (q === 'linea' && !!j.dada)} hora={hora} onCanta={cantar} />)}</div>}

      {mio && !/duda|linea|falso|bingo|nadie/.test(fase) && <div className="bg-grito mio"><Titulo text={mio === 'linea' ? '¡LÍNEA!' : '¡BINGO!'} /><p>¡Grítalo!</p></div>}
      {fase === 'duda' && <div className={`bg-grito ${cantan.includes(me.id) ? 'mia' : ''}`}><span className="bg-caras">{cantan.slice(0, 6).map((id) => <Avatar key={id} name={quien(d, id).name} emoji={quien(d, id).emoji} size={cantan.length > 3 ? 64 : 92} mood="happy" />)}</span><Titulo text={`¡${lista(cantan.map(dela)).toUpperCase()} ${cantan.length > 1 ? 'CANTAN' : 'CANTA'} ${NOMBRE[queCantan].toUpperCase()}!`} /><p>Comprobando el cartón…</p></div>}
      {fase === 'linea' && <div className="bg-gana"><div className="bg-rayos" aria-hidden="true" /><div className="bg-podio">{ids.map((id) => <Muneco key={id} name={quien(d, id).name} />)}</div><Titulo text={`¡LÍNEA DE ${lista(ns).toUpperCase()}!`} /><Pin n={Math.ceil(j.linea / ids.length)} sign />{ids.length > 1 && <small>para cada cual</small>}{ids.length === 1 && <Carton nums={ganan[0].nums} n={1} marcas={fuera} brilla={filaDe(ganan[0].nums)} />}<p>Y ahora, a por el bingo</p><Confeti power={170} rain={3} y={0.4} /></div>}
      {fase === 'falso' && <div className="bg-gana falsa"><span className="bg-caras">{falsas.slice(0, 6).map((v) => <Avatar key={v.p + v.que} name={quien(d, v.p).name} emoji={quien(d, v.p).emoji} size={86} mood="idle" />)}</span><Titulo text="¡FALSA ALARMA!" />{falsas.length === 1 ? <><h2>A {dela(falsas[0].p)} le {faltan(falsas[0]) === 1 ? 'faltaba 1 número' : `faltaban ${faltan(falsas[0])} números`}</h2><Carton nums={falsas[0].nums} n={1} marcas={fuera} /></> : <h2>{lista(falsas.map((v) => dela(v.p)))} no lo tenían</h2>}<p>Castigo: {PENA} bolas sin poder cantar</p></div>}
      {(fase === 'bingo' || fase === 'nadie') && <Final j={j} d={d} me={me} ids={ids} ns={ns} marcas={marcas} canta={canta} onClose={onClose} />}
    </div>
  )
}

// Botón de cantar: hay que mantenerlo pulsado un momento, para que no salte sin querer. Cuenta la hora en que se empezó a pulsar
function Canta({ que, off, hora, onCanta }) {
  const [on, setOn] = useState(false), t = useRef(), desde = useRef(0)
  const suelta = () => { clearTimeout(t.current); setOn(false) }
  useEffect(() => { if (off) suelta() }, [off])
  useEffect(() => () => clearTimeout(t.current), [])
  const baja = (e) => { if (off || e.button) return; e.currentTarget.setPointerCapture?.(e.pointerId); desde.current = hora(); setOn(true); navigator.vibrate?.(15); clearTimeout(t.current); t.current = setTimeout(() => { setOn(false); onCanta(que, desde.current) }, 480) }
  return <button type="button" className={`bg-canta ${que} ${on ? 'on' : ''}`} disabled={off} onPointerDown={baja} onPointerUp={suelta} onPointerCancel={suelta} onContextMenu={(e) => e.preventDefault()} onClick={(e) => { if (!e.detail && !off) onCanta(que, hora()) }}><b>¡{NOMBRE[que][0].toUpperCase() + NOMBRE[que].slice(1)}!</b></button>
}

// Los despistados: quién lo tenía, desde cuándo, y en qué bola se cantó
function Despistes({ r, d, me }) {
  const yo = (id) => id === me.id, dice = (x) => {
    const n = yo(x.p) ? 'Tú tenías' : `${corto(quien(d, x.p).name)} tenía`, q = NOMBRE[x.que], k = x.bola - x.tenia, art = x.que === 'linea' ? 'La' : 'Lo'
    if (x.gana) return `${n} ${q} desde la bola ${x.tenia} y ${yo(x.p) ? 'tardaste' : 'tardó'} ${k === 1 ? 'una bola' : `${k} bolas`} en verlo.${k < 4 ? ' ¡Por los pelos!' : ' Casi se le escapa.'.replace('se le', yo(x.p) ? 'se te' : 'se le')}`
    if (!x.bola) return `${n} ${q} desde la bola ${x.tenia} y ni pío.`
    if (x.tarde) return `${n} ${q} en la bola ${x.tenia}, pero ${yo(x.p) ? 'cantaste' : 'cantó'} tarde.`
    return k === 0 ? `${n} ${q} justo en la ${x.tenia}, la bola en que ${art.toLowerCase()} cantaron, y no ${yo(x.p) ? 'reaccionaste' : 'reaccionó'}.` : `${n} ${q} en la bola ${x.tenia}. ${art} cantaron en la ${x.bola}.`
  }
  const veces = r.falsas.reduce((m, p) => m.set(p, (m.get(p) || 0) + 1), new Map())
  if (!r.despistes.length && !veces.size) return <p className="bg-nadie">Esta vez no se le pasó a nadie.</p>
  return (
    <ul className="bg-despistes">
      {r.despistes.map((x) => <li key={x.que + x.p} className={yo(x.p) ? 'yo' : ''}><Avatar name={quien(d, x.p).name} emoji={quien(d, x.p).emoji} size={38} mood={x.gana ? 'happy' : 'idle'} /><span>{dice(x)}</span></li>)}
      {[...veces].map(([p, n]) => <li key={`f${p}`} className={yo(p) ? 'yo' : ''}><Avatar name={quien(d, p).name} emoji={quien(d, p).emoji} size={38} mood="idle" /><span>{yo(p) ? 'Tú cantaste' : `${corto(quien(d, p).name)} cantó`} en falso{n > 1 ? ` ${n} veces` : ''}.</span></li>)}
    </ul>
  )
}

// Se acabó: primero la fiesta de quien canta bingo, contando el premio, y después los despistados
function Final({ j, d, me, ids, ns, marcas, canta, onClose }) {
  const r = useMemo(() => resumen(j), [j]), premio = ids.length ? Math.ceil((j.bingo + (j.dada ? 0 : j.linea)) / ids.length) : 0, yo = ids.includes(me.id), [v, setV] = useState(0), [hoja, setHoja] = useState(0)
  useEffect(() => { let k = 0; const t = setInterval(() => { k++; setV(Math.round((premio * k) / 40)); if (k >= 40) clearInterval(t) }, 70); return () => clearInterval(t) }, [])
  const pasados = j.bolas.filter((x) => j.mios.some((c) => c.includes(x)) && !marcas.has(x)).sort((a, b) => a - b)
  if (hoja) return (
    <div className="bg-gana final lista">
      <Titulo text="Los despistados" />
      <div className="bg-hoja">
        <Despistes r={r} d={d} me={me} />
        {j.mios.length > 0 && <p>{pasados.length ? `A ti se te ${pasados.length === 1 ? 'pasó un número: el' : `pasaron ${pasados.length} números:`} ${lista(pasados.map(String))}.` : 'Tú marcaste todos tus números. ¡Vista de lince!'}</p>}
      </div>
      <button className="cs-go" onClick={onClose}>{yo ? '¡A la saca!' : 'Quiero la revancha'}</button>
    </div>
  )
  return (
    <div className="bg-gana final">
      <div className="bg-rayos" aria-hidden="true" />
      {ids.length > 0 && <div className="tg-lluvia" aria-hidden="true">{Array.from({ length: 32 }, (_, i) => <img key={i} src={PINITA} alt="" style={{ left: `${(i * 37) % 97}%`, width: 22 + ((i * 13) % 26), animationDelay: `${((i * 29) % 40) / 14}s`, animationDuration: `${2 + ((i * 17) % 10) / 7}s` }} />)}</div>}
      <Titulo text={ids.length ? '¡BINGO!' : '¿Y el bingo?'} />
      {ids.length > 0 ? <>
        <div className="bg-podio">{ids.slice(0, 4).map((id) => <Muneco key={id} name={quien(d, id).name} />)}</div>
        <h2>{yo && ids.length === 1 ? '¡Es tuyo!' : `¡Bingo de ${lista(ns)}!`}</h2>
        <div className="bg-cobro"><Pin n={v} sign />{ids.length > 1 && <small>para cada cual</small>}</div>
        <p>Cantado en la bola {j.cantado}{j.dada ? '' : ', con la línea incluida, que no la cantó nadie'}</p>
      </> : <><h2>Han salido las 90 y nadie ha cantado</h2><div className="bg-cobro"><Pin n={j.bingo + (j.dada ? 0 : j.linea)} /><small>se quedan en el bote de la próxima</small></div></>}
      <button className="cs-go" onClick={() => { sfx.tap(); if (canta) bingoSon.di('despistados'); setHoja(1) }}>¿Y quién se despistó?</button>
      {ids.length > 0 && <Confeti power={280} rain={9} y={0.36} />}
    </div>
  )
}
