import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { COLOR, PAUSA, cuando, decena, faltan, filas, mote, repaso, sinRepetir } from '../bingo'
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

const RITMOS = [[7.5, 'Con calma'], [6, 'Normal'], [4.8, 'A toda mecha']]
const cantaSola = (me) => { const v = localStorage.getItem('tp_bingo_voz'); return v == null ? !!me.is_admin : v === '1' }
const claveVoz = (name) => corto(name).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
const lista = (ns) => (ns.length < 2 ? ns[0] : `${ns.slice(0, -1).join(', ')} y ${ns.at(-1)}`)
const Bola = ({ n, cls = '' }) => { const [a, b, c] = COLOR[decena(n)]; return <span className={`bg-bola ${cls}`} style={{ '--a': a, '--b': b, '--c': c }}><i>{n}</i></span> }

// Lo que sabe el móvil de la partida. Pide poco: cada 6-8 s esperando a que empiece y cada medio minuto mientras se juega.
// La hora buena es la del servidor: se queda con la medida del viaje más corto.
function useBingo(A, inicial) {
  const [b, setB] = useState(inicial), [mal, setMal] = useState(false)
  const reloj = useRef({ rtt: 1e9, off: inicial?.off || 0 }), cartas = useRef({}), tm = useRef(), vivo = useRef(true)
  const pide = useCallback(async () => {
    clearTimeout(tm.current)
    if (document.visibilityState !== 'visible') return
    let x = null
    const t0 = Date.now()
    try { x = await A.bingo(cartas.current.id ?? null) } catch { if (vivo.current) { setMal(true); tm.current = setTimeout(pide, 3000 + Math.random() * 2000) } return }
    if (!vivo.current) return
    const rtt = Date.now() - t0
    if (rtt < reloj.current.rtt) reloj.current = { rtt, off: new Date(x.now) - (t0 + rtt / 2) }
    const j = x.juego
    if (j?.cartas) cartas.current = { id: j.id, cartas: j.cartas }
    if (j && j.estado !== 'sala' && cartas.current.id === j.id) j.cartas = cartas.current.cartas
    setMal(false); setB(x)
    let espera = 6000 + Math.random() * 2000
    if (j?.estado === 'juego') {
      const ahora = (Date.now() + reloj.current.off - new Date(j.starts_at)) / 1000, r = repaso(j.cartas, j.bolas)
      // con bolas de sobra no hace falta volver hasta que queden de 20 a 35 s; si ya está la última, solo al acabar
      espera = r.bingo ? (cuando(r.bingo, j.secs, r.linea) + 7 - ahora + Math.random() * 3) * 1000 : (cuando(j.bolas.length, j.secs, r.linea) - ahora - 20 - Math.random() * 15) * 1000
    }
    tm.current = setTimeout(pide, Math.max(2500, espera))
  }, [A])
  useEffect(() => {
    vivo.current = true; pide()
    const vuelve = () => document.visibilityState === 'visible' && pide()
    document.addEventListener('visibilitychange', vuelve)
    return () => { vivo.current = false; clearTimeout(tm.current); document.removeEventListener('visibilitychange', vuelve) }
  }, [pide])
  return { b, mal, pide, hora: useCallback(() => Date.now() + reloj.current.off, []) }
}

export default function Bingo({ A, me, d, reload, inicial }) {
  const { b, mal, pide, hora } = useBingo(A, inicial), j = b?.on ? b.juego : null
  const [secs, setSecs] = useState(6), [busy, setBusy] = useState(false), [canta, setCanta] = useState(() => cantaSola(me))
  const [abierta, setAbierta] = useState(null), [cerrada, setCerrada] = useState(null) // partidas que se están viendo o que se han cerrado a mano
  const [menos, setMenos] = useState(0) // lo pagado que aún no sale en el saldo de fuera
  const voz = (v) => { localStorage.setItem('tp_bingo_voz', v ? '1' : '0'); setCanta(v); sfx.tap(); if (v) bingoSon.di('inicio') }
  const hace = async (f, luego) => { setBusy(true); try { await f(); luego?.() } catch (e) { notify(e.message) } await pide(); setBusy(false) }
  useEffect(() => { setMenos(0) }, [d.yo.saldo])
  // Con cartón se entra solo al empezar; quien solo mira, cuando quiera
  const mia = j && j.estado === 'juego' && j.gente.some((g) => g.id === me.id)
  useEffect(() => { if (mia && cerrada !== j.id) setAbierta(j.id) }, [mia, j?.id])
  const viendo = j && abierta === j.id && j.estado !== 'sala' && j.cartas
  const cierra = () => { setCerrada(j.id); setAbierta(null); reload(); pide() }
  if (!b?.on) return <div className="cs-felt center"><p className="cs-ask">{mal ? 'No hay conexión. Lo sigo intentando…' : 'Sacando el bombo…'}</p></div>
  const sala = j?.estado === 'sala', faltanDe = sala ? d.gente.filter((p) => !j.gente.some((g) => g.id === p.id)) : []
  const fin = j?.estado === 'fin' && j.cartas ? repaso(j.cartas, j.bolas) : null, saldo = d.yo.saldo - menos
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
          <div className="bg-botes"><Premio t="Línea" n={j.linea} /><Premio t="Bingo" n={j.bingo} gordo /></div>
          <p className="cs-ask">{j.gente.length === 0 ? 'El bombo está listo. ¿Quién se apunta?' : `${j.gente.length === 1 ? 'Ya hay 1 persona' : `Ya hay ${j.gente.length} personas`} con cartón. El bote crece con cada una.`}</p>
          <div className="bg-gente">{j.gente.map((g) => { const p = quien(d, g.id); return <span key={g.id}><Avatar name={p.name} emoji={p.emoji} size={42} mood="happy" />{g.n > 1 && <em>x2</em>}<b>{corto(p.name)}</b></span> })}</div>
          {j.mios.map((c, i) => <Carton key={i} nums={c} n={i + 1} de={j.mios.length} />)}
          {j.mios.length === 0 && <button className="cs-go" disabled={busy} onClick={() => hace(() => A.bingoCarton(j.id), sfx.star)}>Coger mi cartón<small>Gratis, invita la casa</small></button>}
          {j.mios.length === 1 && <button className="cs-go bg-dos" disabled={busy || saldo < j.precio} onClick={() => hace(() => A.bingoCarton(j.id), () => { sfx.star(); setMenos(menos + j.precio) })}>{saldo < j.precio ? 'No te llega para otro cartón' : <>Jugar con 2 cartones<small>El segundo cuesta {j.precio} piñitas</small></>}</button>}
          {j.mios.length > 0 && !b.mando && <p className="cs-ask">Todo listo. Empieza cuando {corto(quien(d, j.opener).name)} le dé a la manivela.</p>}
        </> : j?.estado === 'juego' ? <>
          <p className="cs-ask">Hay una partida en marcha.</p>
          <button className="cs-go" onClick={() => setAbierta(j.id)}>{mia ? 'Volver a mi cartón' : 'Ver la partida'}</button>
        </> : <>
          {fin && fin.bingo && <div className="bg-ultima"><small>La última partida</small>{[['Línea', fin.deLinea, j.linea], ['Bingo', fin.deBingo, j.bingo]].map(([t, cs, n]) => <div key={t}><span className="bg-caras">{sinRepetir(cs).map((id) => <Avatar key={id} name={quien(d, id).name} emoji={quien(d, id).emoji} size={36} mood="happy" />)}</span><b>{t} de {lista(sinRepetir(cs).map((id) => corto(quien(d, id).name)))}</b><Pin n={n} /></div>)}</div>}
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
        <p>Cada cartón tiene 15 números. Cuando salga uno tuyo, tócalo para marcarlo.</p>
        <p>La primera fila completa se lleva la línea, y el primer cartón completo, el bingo. Si cantan varios con la misma bola, se reparte.</p>
        <p>Si se te pasa marcar un número, no pierdes nada: el premio es tuyo igual.</p>
        <p>El primer cartón es gratis y la casa pone {b.casa} piñitas por persona. El segundo cuesta {b.precio}, que van enteras al bote.</p>
      </div>
      {viendo && <Partida key={j.id} j={j} me={me} d={d} hora={hora} mal={mal} canta={canta} onVoz={voz} onClose={cierra} />}
    </>
  )
}

const Premio = ({ t, n, gordo, ya }) => <span className={`bg-premio ${gordo ? 'gordo' : ''} ${ya ? 'ya' : ''}`}><small>{t}</small>{ya ? <b>Cantada</b> : <Pin n={n} />}</span>

function Carton({ nums, n, de = 1, marcas, fuera, tarde, onToca, brilla, falta }) {
  return (
    <div className={`bg-carton c${n}`}>
      {de > 1 && <span className="bg-nc">{n}</span>}
      {falta && <span className="bg-falta">{falta}</span>}
      <div className="bg-num">{filas(nums).map((f, i) => f.map((x, c) => (x ? <button key={x} type="button" disabled={!onToca} aria-pressed={!!marcas?.has(x)} className={`${marcas?.has(x) ? 'si' : tarde?.has(x) ? 'tarde' : ''} ${brilla?.has(i) ? 'oro' : ''}`} style={{ '--b': COLOR[c][1], '--c': c }} onClick={() => onToca(x)}><i>{x}</i></button> : <u key={`${i}${c}`} className={brilla?.has(i) ? 'oro' : ''} />)))}</div>
    </div>
  )
}

const guardadas = (id) => { try { const x = JSON.parse(localStorage.getItem('tp_bingo_marcas')); return x?.id === id ? x.m : [] } catch { return [] } }

function Partida({ j, me, d, hora, mal, canta, onVoz, onClose }) {
  const r = useMemo(() => repaso(j.cartas, j.bolas), [j])
  const mios = useMemo(() => r.cartas.filter((c) => c.p === me.id), [r])
  const t0 = +new Date(j.starts_at), secs = +j.secs
  // En qué punto va: i = bolas sacadas, vis = las que ya se ven en grande, fase de la línea o del bingo y cuenta atrás. Todo sale de la hora.
  const calcula = useCallback(() => {
    const e = (hora() - t0) / 1000
    let i = 0; while (i < j.bolas.length && cuando(i + 1, secs, r.linea) <= e) i++
    const vis = i && e < cuando(i, secs, r.linea) + TARDA / 1000 ? i - 1 : i, da = (k) => e - cuando(k, secs, r.linea)
    let fase = e < 0 ? 'cuenta' : i === 0 ? 'arranca' : ''
    if (r.bingo && i === r.bingo) { const x = da(i); fase = x < 1.3 ? '' : x < 3.2 ? 'b1' : x < 7.5 ? 'b2' : 'b3' }
    else if (r.linea && i === r.linea) { const x = da(i); fase = x < 1.3 ? '' : x < 3.2 ? 'l1' : x < 6.8 ? 'l2' : x < PAUSA + secs - 1.6 ? 'l3' : '' }
    return { i, vis, fase, cuenta: e < 0 ? Math.ceil(-e) : 0, seco: e > cuando(j.bolas.length, secs, r.linea) + secs && !r.bingo }
  }, [r, j])
  const [s, setS] = useState(calcula)
  useEffect(() => { const f = () => setS((o) => { const n = calcula(); return Object.keys(n).every((k) => n[k] === o[k]) ? o : n }); f(); const x = setInterval(f, 90); return () => clearInterval(x) }, [calcula])
  const { i, vis, fase, cuenta } = s, actual = vis ? j.bolas[vis - 1] : null
  const [marcas, setMarcas] = useState(() => new Set(guardadas(j.id))), [auto, setAuto] = useState(() => localStorage.getItem('tp_bingo_auto') === '1'), [tablero, setTablero] = useState(!mios.length), [no, setNo] = useState(0)
  useWakeLock(true)
  useEffect(() => { const y = document.body.style.overflow; document.body.style.overflow = 'hidden'; return () => { document.body.style.overflow = y } }, [])

  const fuera = useMemo(() => new Set(j.bolas.slice(0, vis)), [vis, j.id]), deMios = useMemo(() => new Set(mios.flatMap((c) => c.nums.filter(Boolean))), [mios])
  const tarde = useMemo(() => new Set(j.bolas.slice(0, Math.max(0, vis - 1)).filter((x) => !marcas.has(x))), [vis, marcas])
  const conLinea = !!r.linea && vis >= r.linea, conBingo = !!r.bingo && vis >= r.bingo
  const cantan = fase[0] === 'l' ? sinRepetir(r.deLinea) : fase[0] === 'b' ? sinRepetir(r.deBingo) : [], yo = cantan.includes(me.id)
  // A quién le falta poco, para la línea o para el bingo
  const cerca = useMemo(() => {
    const m = new Map(); r.cartas.forEach((c) => { const f = faltan(c.nums, fuera, conLinea); m.set(c.p, Math.min(f, m.get(c.p) ?? 99)) })
    return [...m].map(([id, f]) => ({ id, f })).sort((a, b) => a.f - b.f || (b.id === me.id) - (a.id === me.id))
  }, [r, vis, conLinea])
  const aUna = cerca.filter((c) => c.f === 1), min = cerca[0]?.f ?? 9

  const guarda = (m) => { setMarcas(m); localStorage.setItem('tp_bingo_marcas', JSON.stringify({ id: j.id, m: [...m] })) }
  const toca = (x) => {
    if (marcas.has(x)) return
    if (!fuera.has(x)) { sfx.bad(); setNo((k) => k + 1); return }
    sfx.good(); guarda(new Set([...marcas, x]))
  }
  useEffect(() => { if (auto && vis) { const n = [...fuera].filter((x) => deMios.has(x) && !marcas.has(x)); if (n.length) guarda(new Set([...marcas, ...n])) } }, [auto, vis])

  // Sonidos: solo al pasar de un momento al siguiente, nunca al entrar a mitad
  const antes = useRef(null)
  useEffect(() => { if (canta) bingoSon.prepara(['inicio', 'linea', 'sigue', 'bingo', 'reparto', ...j.bolas.slice(vis, vis + 4).map((n) => `n${String(n).padStart(2, '0')}`)]) }, [vis, canta])
  useEffect(() => {
    const o = antes.current; antes.current = s; if (!o) return
    if (canta && vis === o.vis + 1) bingoSon.di(`n${String(actual).padStart(2, '0')}`)
    if (vis === o.vis + 1 && deMios.has(actual)) navigator.vibrate?.(40)
    if (cuenta && cuenta !== o.cuenta && cuenta <= 10 && (canta || cuenta <= 3)) fanfarria.latido(cuenta)
    if (fase === o.fase) return
    if (fase === 'arranca' && canta) { bingoSon.di('inicio') }
    if (fase === 'l1' || fase === 'b1') { if (yo) { fanfarria.tachan(true); navigator.vibrate?.([120, 60, 120, 60, 300]) } }
    if (fase === 'l2' || fase === 'b2') { if (canta) { bingoSon.di(fase === 'l2' ? 'linea' : 'bingo'); setTimeout(() => fanfarria.redoble(fase === 'l2' ? 1.9 : 2.6), 1500) } }
    if (fase === 'l3' || fase === 'b3') {
      const l = fase === 'l3', k = `${l ? 'l' : 'b'}-${claveVoz(quien(d, cantan[0]).name)}`
      if (canta) { l ? bingoSon.linea() : bingoSon.final(); setTimeout(() => bingoSon.di(cantan.length === 1 && bingoSon.hay(k) ? k : 'reparto'), l ? 1500 : 900); if (l) setTimeout(() => bingoSon.di('sigue'), 6200) }
      else if (yo) fanfarria.tachan(true)
    }
  }, [s])
  useEffect(() => { if (cantan.length) bingoSon.prepara(cantan.map((id) => `${fase[0]}-${claveVoz(quien(d, id).name)}`)) }, [fase[0], cantan.length])
  useEffect(() => { if (canta) bingoSon.musica(!conLinea ? (min <= 1 ? 1 : 0) : min <= 1 ? 2 : min <= 3 ? 1 : 0); else bingoSon.para() }, [canta, conLinea, min])
  useEffect(() => { bingoSon.calla(/^[lb]/.test(fase)) }, [fase, canta])
  useEffect(() => () => bingoSon.para(), [])

  const dela = (id) => corto(quien(d, id).name), ns = cantan.map(dela), ultimas = j.bolas.slice(Math.max(0, vis - 6), Math.max(0, vis - 1)).reverse()
  const miFalta = (c) => { if (conBingo || !vis) return null; const f = faltan(c.nums, fuera, conLinea); return f === 1 ? `¡Te falta 1${conLinea ? '' : ' para línea'}!` : conLinea && f <= 4 ? `Te faltan ${f}` : null }
  const brillo = (c) => { const x = new Set(); if (vis && (conBingo || fase[0] === 'l')) c.fs.forEach((k, f) => { if (k <= vis) x.add(f) }); return x }
  return (
    <div className={`bg-show ${/^[lb][12]/.test(fase) ? 'apagon' : ''} ${min <= 1 && conLinea ? 'tension' : ''} ${tablero ? 'con-tablero' : ''}`} role="dialog" aria-modal="true" aria-label="Partida de bingo">
      <SinAtras />
      <div className="bg-top">
        <button onClick={async () => { if (conBingo || !mios.length || await ask('¿Sales de la partida? Sigue sin ti y puedes volver cuando quieras. Si cantas, el premio es tuyo igual.', { ok: 'Salir', cancel: 'Me quedo' })) onClose() }} aria-label="Salir">✕</button>
        <div className="bg-botes"><Premio t="Línea" n={j.linea} ya={conLinea} /><Premio t="Bingo" n={j.bingo} gordo /></div>
        <button className={canta ? 'on' : ''} aria-pressed={canta} aria-label="Cantar en este móvil" onClick={() => onVoz(!canta)}>{canta ? '🔊' : '🤫'}</button>
      </div>
      <div className="bg-escena">
        <Bombo fuera={j.bolas.slice(0, Math.max(0, i - 1))} sale={i ? j.bolas[i - 1] : null} ritmo={fase === 'cuenta' ? (cuenta < 4 ? 2 : 1) : /^[lb][12]/.test(fase) ? 0 : 1} />
        <div className="bg-heroe">{actual && <div key={vis} className={`bg-sale ${deMios.has(actual) ? 'mia' : ''}`}><Bola n={actual} cls="grande" /><b>{mote(actual)}</b></div>}</div>
        {cuenta > 0 && <div className="bg-cuenta"><small>Se cierran los cartones</small><b key={cuenta}>{cuenta}</b><span className="bg-caras">{j.gente.map((g) => <Avatar key={g.id} name={quien(d, g.id).name} emoji={quien(d, g.id).emoji} size={34} mood="happy" />)}</span></div>}
        {fase === 'arranca' && <div className="bg-cuenta"><Titulo text="¡Suerte!" /></div>}
      </div>
      <div className="bg-ultimas"><span>{vis ? `Bola ${vis}` : ''}</span>{ultimas.map((n) => <Bola key={n} n={n} />)}<button onClick={() => { sfx.tap(); setTablero(!tablero) }} aria-pressed={tablero} hidden={!mios.length}>{tablero ? 'Mi cartón' : 'Tablero'}</button></div>
      <p className={`bg-cerca ${aUna.length ? 'ya' : ''}`}>{s.seco || (mal && !j.bolas[vis]) ? 'Se ha ido la conexión. Volviendo…' : aUna.length && !conBingo ? <><span className="bg-caras">{aUna.slice(0, 5).map((c) => <Avatar key={c.id} name={quien(d, c.id).name} emoji={quien(d, c.id).emoji} size={28} />)}</span>{aUna.length === 1 ? (aUna[0].id === me.id ? '¡Te falta 1!' : `¡A ${dela(aUna[0].id)} le falta 1!`) : `¡A ${aUna.length} les falta 1!`}</> : vis ? (conLinea ? 'Vamos a por el bingo' : 'Vamos a por la línea') : ''}</p>
      {tablero ? <div className="bg-tablero" aria-label="Números que han salido">{Array.from({ length: 90 }, (_, k) => k + 1).map((n) => <i key={n} className={`${fuera.has(n) ? 'si' : ''} ${n === actual ? 'ya' : ''}`} style={{ '--b': COLOR[decena(n)][1] }}>{n}</i>)}</div>
        : <div key={`m${no}`} className={`bg-mios ${mios.length === 1 ? 'uno' : ''} ${no ? 'temblor' : ''}`}>{mios.map((c) => <Carton key={c.n} nums={c.nums} n={c.n} de={mios.length} marcas={marcas} fuera={fuera} tarde={tarde} onToca={toca} brilla={brillo(c)} falta={miFalta(c)} />)}</div>}
      {mios.length > 0 && <label className="bg-auto"><input type="checkbox" checked={auto} onChange={(e) => { setAuto(e.target.checked); localStorage.setItem('tp_bingo_auto', e.target.checked ? '1' : '0') }} />Que se marque solo</label>}

      {(fase === 'l1' || fase === 'b1') && yo && <div className="bg-grito mio"><Titulo text={fase === 'l1' ? '¡TIENES LÍNEA!' : '¡TIENES BINGO!'} /><p>¡Grítalo!</p></div>}
      {(fase === 'l2' || fase === 'b2') && <div className={`bg-grito ${yo ? 'mio' : ''}`}><Titulo text={fase === 'l2' ? '¡HAN CANTADO LÍNEA!' : '¡HAN CANTADO BINGO!'} /><p>{yo ? '¿Has gritado ya?' : 'Comprobando el cartón…'}</p></div>}
      {fase === 'l3' && <div className="bg-gana"><div className="bg-rayos" aria-hidden="true" /><div className="bg-podio">{cantan.map((id) => <Muneco key={id} name={quien(d, id).name} />)}</div><Titulo text={`¡LÍNEA DE ${lista(ns).toUpperCase()}!`} /><Pin n={Math.ceil(j.linea / r.deLinea.length) * r.deLinea.filter((c) => c.p === cantan[0]).length} sign />{cantan.length > 1 && <small>para cada cual</small>}<p>Y ahora, a por el bingo</p><Confeti power={170} rain={3} y={0.4} /></div>}
      {fase === 'b3' && <Final r={r} j={j} d={d} me={me} cantan={cantan} ns={ns} cerca={cerca} onClose={onClose} />}
    </div>
  )
}

// Bingo: a pantalla completa, contando el premio, con quién se ha quedado a las puertas
function Final({ r, j, d, me, cantan, ns, cerca, onClose }) {
  const premio = Math.ceil(j.bingo / r.deBingo.length), yo = cantan.includes(me.id), [v, setV] = useState(0)
  useEffect(() => { let k = 0; const t = setInterval(() => { k++; setV(Math.round((premio * k) / 40)); if (k >= 40) clearInterval(t) }, 70); return () => clearInterval(t) }, [])
  const casi = cerca.filter((c) => !cantan.includes(c.id)), a = casi[0]?.f, puertas = casi.filter((c) => c.f === a).slice(0, 4)
  return (
    <div className="bg-gana final">
      <div className="bg-rayos" aria-hidden="true" />
      <div className="tg-lluvia" aria-hidden="true">{Array.from({ length: 32 }, (_, i) => <img key={i} src={PINITA} alt="" style={{ left: `${(i * 37) % 97}%`, width: 22 + ((i * 13) % 26), animationDelay: `${((i * 29) % 40) / 14}s`, animationDuration: `${2 + ((i * 17) % 10) / 7}s` }} />)}</div>
      <Titulo text="¡BINGO!" />
      <div className="bg-podio">{cantan.map((id) => <Muneco key={id} name={quien(d, id).name} />)}</div>
      <h2>{yo && cantan.length === 1 ? '¡Es tuyo!' : `¡Bingo de ${lista(ns)}!`}</h2>
      <div className="bg-cobro"><Pin n={v} sign />{cantan.length > 1 && <small>para cada cual</small>}</div>
      <p>Cantado en la bola {r.bingo}, con el {j.bolas[r.bingo - 1]}</p>
      {puertas.length > 0 && a <= 5 && <div className="bg-puertas"><span className="bg-caras">{puertas.map((c) => <Avatar key={c.id} name={quien(d, c.id).name} emoji={quien(d, c.id).emoji} size={32} />)}</span><span>{lista(puertas.map((c) => (c.id === me.id ? 'tú' : corto(quien(d, c.id).name))))}, a {a === 1 ? 'un solo número' : `${a} números`}</span></div>}
      <button className="cs-go" onClick={onClose}>{yo ? '¡A la saca!' : 'Quiero la revancha'}</button>
      <Confeti power={280} rain={9} y={0.36} />
    </div>
  )
}
