import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { COLOR, MAX_APUESTAS, PAGO, PREMIO_MAX, REGALOS, RENOS, TIPOS, TURNO, acierta, correr, decirApuesta, lugar, pinta, premio, regalo, tiempos } from '../carreras'
import { PISTA, RONDAS } from '../granPremio'
import { ICONO } from '../carrerasCoches'
import { pistaSon } from '../carrerasSon'
import { Avatar, faceSrc } from '../caras'
import { corto, fmtCuota, marcar, quien } from '../casino'
import Confeti from '../confeti'
import { fanfarria } from '../fanfarria'
import { isMuted, setMuted, sfx } from '../games/sfx'
import { notify, useAtras, useOcupado } from '../ui'
import { Fichas } from './Casino'
import { Pin } from './CasinoHoy'
import { circuito } from './circuitoArt'
import { hipodromo, reno } from './hipodromoArt'
import './carreras.css'

const quieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches
// La cabeza de cada reno, sacada del mismo dibujo que corre
const cabezas = {}
function cabeza(id, n) {
  const k = `${id}-${n}`; if (cabezas[k]) return cabezas[k]
  const c = document.createElement('canvas'); c.width = c.height = 132; const g = c.getContext('2d'); g.scale(2.35, 2.35); g.translate(-9.5, 88); reno(g, id, n, 0.6, 0.05); return (cabezas[k] = c.toDataURL())
}
export const nombreDe = (d, tipo, id) => (tipo === 'renos' ? RENOS[id].name : corto(quien(d, id).name))
export function Cara({ d, tipo, id, n, size = 44, mood = 'idle' }) {
  return (
    <span className="cr-cara" style={{ '--c': COLOR[n || 7][0], '--o': COLOR[n || 7][1], '--l': COLOR[n || 7][2], '--s': `${size}px` }}>
      {tipo === 'renos' ? <img src={cabeza(id, n || 7)} alt="" draggable={false} /> : <Avatar name={quien(d, id).name} emoji={quien(d, id).emoji} size={size} mood={mood} />}{n && <i>{n}</i>}
    </span>
  )
}

// En las semifinales del Gran Premio (c.ronda) se apuesta a quién pasa, no a quién sube al podio
const modo = (c) => (RONDAS[c.ronda]?.semi ? 'semi' : c.tipo)

// inicial: lo que ya preguntó la puerta del casino. saltar: solo en el ensayo, para no esperar.
export default function Carreras({ A, me, d, reload, setHold, inicial, saltar, alCerrar }) {
  const conOff = (x) => (x?.on ? { ...x, off: x.off ?? new Date(x.now) - Date.now() } : null)
  const [c, setC] = useState(() => conOff(inicial)), [x, setX] = useState(0), [mudo, setMudo] = useState(isMuted)
  useEffect(() => { const f = () => setMudo(isMuted()); window.addEventListener('tp-sonido', f); return () => window.removeEventListener('tp-sonido', f) }, []) // por si se cambia con el botón de arriba
  const vivo = useRef(true), pidiendo = useRef(false), sucio = useRef(false), ultima = useRef(0), tele = useRef(null)
  const [saldo, setSaldo] = useState(d.yo.saldo)
  useEffect(() => { if (!sucio.current) setSaldo(d.yo.saldo) }, [d.yo.saldo])
  const pedir = useCallback(async (ya) => {
    if (pidiendo.current || (ya !== true && Date.now() - ultima.current < 1500)) return; pidiendo.current = true; ultima.current = Date.now()
    try { const r = conOff(await A.carreras()); if (vivo.current && r) setC(r); else if (vivo.current && alCerrar) { ultima.current += 20000; alCerrar() } return r } catch { await new Promise((ok) => setTimeout(ok, 2500)) } finally { pidiendo.current = false }
  }, [A])
  useEffect(() => { vivo.current = true; if (!c || Date.now() + c.off - new Date(c.now) > 5000) pedir(); return () => { vivo.current = false; pistaSon.para(); setHold?.(null); if (sucio.current) reload() } }, [])
  const seg = useCallback(() => (c ? (Date.now() + c.off - new Date(c.abre)) / 1000 : 0), [c])
  // Reloj de la pantalla (el dibujo lleva el suyo). Pide datos solo cuando toca: a mitad de las apuestas, al cerrarse, al cobrar y al cambiar de carrera
  const hecho = useRef({}), { APUESTA, SALIDA } = tiempos(c?.tipo)
  useEffect(() => {
    if (!c) return
    const espera = Math.random() * 900 // que no pregunten los 14 a la vez
    const una = (k, f) => { const q = `${c.slot}${k}`; if (hecho.current[q]) return; hecho.current[q] = 1; f() }
    const tic = () => {
      const s = seg(); setX(s)
      if (document.visibilityState !== 'visible') return
      if (s >= TURNO + espera / 1000) return void pedir()
      if (s >= APUESTA + 0.2 + espera / 1000 && !c.res) return void pedir()
      if (s >= 70 + espera / 100 && s < 100) una('m', () => pedir())
      if (s >= PAGO + 1 + espera / 1000 && c.apuestas.some((b) => b.who === me.id)) una('p', async () => { await pedir(true); sucio.current = false; marcar(me.id, 'carrera', c.slot); await reload(); setHold?.(null) })
    }
    tic(); const i = setInterval(tic, 250), ver = () => document.visibilityState === 'visible' ? tic() : pistaSon.para()
    document.addEventListener('visibilitychange', ver)
    return () => { clearInterval(i); document.removeEventListener('visibilitychange', ver) }
  }, [c, seg, pedir])

  const nom = useCallback((n) => { const y = c?.corren.find((q) => q.n === n); return y ? nombreDe(d, c.tipo, y.quien) : '' }, [c?.slot])
  const carrera = useMemo(() => (c?.res ? correr({ tipo: c.tipo, orden: c.res.orden, semilla: c.res.semilla, nombre: nom, v: lugar(c.tipo, c.slot).v }) : null), [c?.slot, !!c?.res])
  const t = x - SALIDA, fin = carrera ? Math.max(...Object.values(carrera.llega)) + 1.4 : 63
  const fase = !c || x < APUESTA ? 'apuestas' : t < 0 ? 'salida' : t < fin ? 'carrera' : 'podio'
  useOcupado(fase === 'salida' || fase === 'carrera')
  const mias = c ? c.apuestas.filter((b) => b.who === me.id) : []
  // Al ir a salir, la pista a la vista
  useEffect(() => { if (fase !== 'salida' && fase !== 'podio') return; const r = tele.current?.getBoundingClientRect(); if (r && (r.top < 0 || r.bottom > innerHeight + 40)) tele.current.scrollIntoView({ behavior: quieto() ? 'auto' : 'smooth', block: 'start' }) }, [fase, c?.slot])
  if (!c) return <div className="cs-felt center"><p className="cs-ask">Preparando la pista…</p></div>
  const { name, tiempo, arriba } = lugar(c.tipo, c.slot), coches = c.tipo === 'coches', ronda = RONDAS[c.ronda]
  async function salta() { sfx.tap(); saltar(); await pedir(true) }
  async function apostar(kind, a, b, stake) {
    try { const r = await A.carrerasApostar(c.slot, kind, a, b, stake); sfx.star(); sucio.current = true; setSaldo(r.saldo); setHold?.(r.saldo); setC((y) => (y.slot === c.slot ? { ...y, apuestas: r.apuestas, quedan: r.quedan } : y)); return true } catch (e) { notify(e.message); if (/Ya no se admiten/.test(e.message)) pedir(true) }
  }
  const P = { c, d, me, nom, x, t, carrera, fase, mias, APUESTA }
  return (
    <>
      <div className={`cs-felt cr ${c.tipo}`}>
        <div className="cs-close"><b>{ronda ? <>{ronda.icon} {ronda.name}<small>{name}{tiempo && ` · ${tiempo}`}</small></> : <>{coches ? '🏎️' : '🦌'} {name}{tiempo && <small>{tiempo}</small>}</>}</b><span>{fase === 'apuestas' ? `Cierra en ${reloj(APUESTA - x)}` : fase === 'podio' && (ronda?.final || c.extra) ? 'Se acabó' : fase === 'podio' ? `Otra en ${reloj(TURNO - x)}` : '🔴 En directo'}</span></div>
        <div className={`cr-tele ${fase === 'apuestas' ? 'corta' : ''} ${arriba ? 'arriba' : ''}`} ref={tele}>
          <Tele {...P} seg={seg} />
          <Rotulos {...P} />
          <button className="cr-mudo" aria-label={mudo ? 'Activar el sonido' : 'Quitar el sonido'} onClick={() => { setMuted(!mudo); setMudo(!mudo); if (!mudo) pistaSon.para() }}>{mudo ? '🔇' : '🔊'}</button>
          {fase === 'podio' && carrera && <Podio {...P} />}
        </div>
        {(fase === 'salida' || fase === 'carrera') && <><Voz {...P} /><Clasificacion {...P} /></>}
        {fase === 'apuestas' && c.bote > 0 && <p className="gp-bote"><span>Bote para quien acierte quién gana</span><Pin n={c.bote} /></p>}
        {fase === 'apuestas' && <Mesa key={c.slot} {...P} saldo={saldo} apostar={apostar} />}
        {fase !== 'apuestas' && <Apostado {...P} />}
        {saltar && (fase === 'apuestas' ? x < APUESTA - 3 : fase === 'podio') && <button className="cr-salta" onClick={salta}>⏩ {fase === 'podio' ? (c.extra ? 'Volver' : ronda?.final ? 'Ver cómo queda el día' : 'Siguiente carrera') : 'No esperar: ¡que salgan ya!'}<small>Solo en el ensayo</small></button>}
      </div>
      {fase === 'apuestas' && c.apuestas.length > 0 && <div className="panel"><h3>Lo que se cuece en la grada</h3><Lista {...P} bets={c.apuestas} /></div>}
      {!ronda && <><div className="panel">
        <h3>Últimos en ganar</h3>
        <div className="cr-ultimas">{c.ultimas.slice(0, 5).map((u) => { const tp = u.slot % 2 ? 'coches' : 'renos'; return <span key={u.slot}><Cara d={d} tipo={tp} id={u.quien} size={42} mood="happy" /><small>{nombreDe(d, tp, u.quien)}</small></span> })}</div>
        {c.mias.length > 0 && <><h3 style={{ marginTop: 14 }}>Tus últimas apuestas</h3>{c.mias.map((b, i) => { const tp = b.slot % 2 ? 'coches' : 'renos'; return <div key={i} className={`cs-line ${b.payout ? 'ok' : 'no'}`}><span><em>{tp === 'coches' ? '🏎️' : '🦌'} {decirApuesta(tp, b, (id) => nombreDe(d, tp, id))}</em></span><Neto n={b.payout - b.stake} /></div> })}</>}
      </div>
      <div className="panel rules">
        <h3>¿Cómo va?</h3>
        <p>Sale una carrera cada 3 minutos, una de renos y otra de coches, y todo el grupo ve la misma a la vez. Se apuesta hasta 6 segundos antes de la salida. El circuito cambia en cada carrera de coches.</p>
        <p>Antes de cada carrera se sortea lo fuerte que viene cada uno, y de ahí sale su probabilidad de ganar. La cuota es esa probabilidad del revés: quien gana 1 de cada 4 veces paga x4, y quien gana 1 de cada 20, x20. El tope es x100.</p>
        <p>La casa no se queda nada. Encima, tus {REGALOS} primeras apuestas del día, contando también las del fútbol, pagan un 10 % más si aciertas.</p>
        <p>Hasta {MAX_APUESTAS} apuestas por carrera, de 10 a 100 piñitas, con un premio máximo de 1.000 por apuesta. El orden de llegada se sortea con esas probabilidades al salir: los pinchazos, los boxes y los regalos del cielo son parte del espectáculo y no lo cambian. Conducir bien en la vida real no sirve de nada.</p>
      </div></>}
    </>
  )
}

// Una carrera que ya se ha corrido, vista otra vez entera. El reloj es el del móvil
export function Repeticion({ c, d, me, cerrar }) {
  const { SALIDA, APUESTA } = tiempos(c.tipo), ini = useRef(performance.now()), [x, setX] = useState(SALIDA - 5), [vez, setVez] = useState(0), [mudo, setMudo] = useState(isMuted)
  const seg = useCallback(() => SALIDA - 5 + (performance.now() - ini.current) / 1000, []), nom = useCallback((n) => nombreDe(d, c.tipo, c.corren.find((q) => q.n === n).quien), [])
  const carrera = useMemo(() => correr({ tipo: c.tipo, orden: c.res.orden, semilla: c.res.semilla, nombre: nom, v: lugar(c.tipo, c.slot).v }), [])
  useEffect(() => { const i = setInterval(() => setX(seg()), 200); return () => clearInterval(i) }, [])
  const t = x - SALIDA, fin = Math.max(...Object.values(carrera.llega)) + 1.4, fase = t < 0 ? 'salida' : t < fin ? 'carrera' : 'podio', mias = c.apuestas.filter((b) => b.who === me.id), P = { c, d, me, nom, x, t, carrera, fase, mias, APUESTA }, ronda = RONDAS[c.ronda], { name, tiempo } = lugar(c.tipo, c.slot)
  const acaba = () => cerrar(fase === 'podio')
  useOcupado(true); useAtras(true, acaba)
  return createPortal(
    <div className="gp-repe cs" role="dialog" aria-modal="true" aria-label="Repetición">
      <div className={`cs-felt cr ${c.tipo}`}>
        <div className="cs-close"><b>{ronda.icon} {ronda.name}<small>{name}{tiempo && ` · ${tiempo}`}</small></b><button className="gp-x" aria-label="Cerrar" onClick={acaba}>✕</button></div>
        <div className="cr-tele"><Tele key={vez} {...P} seg={seg} /><Rotulos {...P} />
          <button className="cr-mudo" aria-label={mudo ? 'Activar el sonido' : 'Quitar el sonido'} onClick={() => { setMuted(!mudo); setMudo(!mudo); if (!mudo) pistaSon.para() }}>{mudo ? '🔇' : '🔊'}</button>
          {fase === 'podio' && <Podio {...P} />}</div>
        {fase !== 'podio' && <><Voz {...P} /><Clasificacion {...P} /></>}
        <Apostado {...P} />
        {fase === 'podio' && <button className="cs-go" onClick={acaba}>Listo</button>}
        {fase === 'podio' && <button className="cr-salta" onClick={() => { ini.current = performance.now(); setX(SALIDA - 5); setVez(vez + 1) }}>↺ Verla otra vez</button>}
      </div>
    </div>, document.body)
}
export const reloj = (s) => { const n = Math.max(0, Math.ceil(s)); return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}` }
export const Neto = ({ n }) => <span className={`cs-net ${n > 0 ? 'up' : 'dn'}`}>{n > 0 ? '+' : ''}{n}</span>

// El dibujo: un lienzo que se mueve solo con la hora del servidor
export function Tele({ c, d, carrera, seg }) {
  const ref = useRef(null), ahora = useRef({ carrera, seg }); ahora.current = { carrera, seg }
  useEffect(() => {
    const cv = ref.current, coches = c.tipo === 'coches', E = Math.min(2.6, Math.max(1.5, (cv.clientWidth / 360) * (devicePixelRatio || 1))), g = cv.getContext('2d'), sin = quieto(), { v } = lugar(c.tipo, c.slot), { SALIDA } = tiempos(c.tipo)
    cv.width = 360 * E; cv.height = 400 * E
    const img = (name, mood) => { const i = new Image(), src = faceSrc(name, mood); if (src) i.src = src; return i }
    const pinta = coches ? circuito({ v, escala: E, corren: c.corren, caras: Object.fromEntries(c.corren.map((q) => [q.n, img(quien(d, q.quien).name)])) }) : hipodromo({ v, escala: E, corren: c.corren, publico: d.gente.map((p) => img(p.name, 'happy')) })
    let raf = 0, luz = 0, dicho = new Set(), antes = 0
    const loop = () => {
      raf = requestAnimationFrame(loop)
      if (document.visibilityState !== 'visible') return
      const { carrera: k, seg: s } = ahora.current, t = s() - SALIDA
      if (t < -8 && performance.now() - antes < 45) return; antes = performance.now() // en la espera basta con la mitad de fotogramas
      g.setTransform(E, 0, 0, E, 0, 0); pinta(g, k ? t : Math.min(t, -0.01), k, performance.now() / 1000, sin)
      if (t > -6) pistaSon.marca(c.tipo, t, k?.gana || (coches ? 56 : 45))
      const n = t < 0 && t > -5 ? Math.floor(t + 5) + 1 : t >= 0 && t < 1 ? 9 : 0; if (n !== luz) { if (n === 9) pistaSon.verde(); else if (n) pistaSon.luz(); luz = n }
      if (k) for (const [i, y] of k.voz.entries()) if (!dicho.has(i) && t >= y.t) { dicho.add(i); if (t - y.t < 0.5) { if (y.k === 'lio') pistaSon.lio(c.tipo); if (y.k === 'bien' || y.q === 'boxes') pistaSon[y.q](); if (y.q === 'trineo') pistaSon.sirena(); if (y.k === 'gana') fanfarria.tachan(true) } }
    }
    loop(); return () => { cancelAnimationFrame(raf); pistaSon.para() }
  }, [c.slot])
  return <canvas ref={ref} role="img" aria-label={`Carrera de ${c.tipo}`} />
}

function Rotulos({ c, x, t, carrera, fase, APUESTA }) {
  const ronda = RONDAS[c.ronda]
  if (fase === 'apuestas' && ronda && x < 7) return <div className={`gp-rotulo ${ronda.final ? 'final' : ''}`}><b>{ronda.icon} {ronda.name}</b><small>{ronda.dice}</small></div>
  if (fase === 'apuestas') return x > APUESTA - 11 ? <div className="cr-cierra" key={Math.ceil(APUESTA - x)}><small>Se cierran las apuestas</small>{Math.max(1, Math.ceil(APUESTA - x))}</div> : null
  if (fase === 'salida' || (t < 1.3 && fase === 'carrera')) return <div className={`cr-luces ${t >= 0 ? 'ya' : ''}`}>{[0, 1, 2, 3, 4].map((i) => <i key={i} className={t >= 0 || t + 5 >= i ? 'on' : ''} />)}</div>
  if (!carrera || fase !== 'carrera') return null
  const lider = carrera.pos(carrera.puestos(t)[0], t)
  return <span className="cr-marca">{lider >= 1 ? '🏁 Meta' : c.tipo === 'coches' ? `Vuelta ${Math.min(carrera.vueltas, 1 + Math.floor(lider * carrera.vueltas))}/${carrera.vueltas}` : `Faltan ${Math.ceil((1 - lider) * 100) * 10} m`}</span>
}
// Lo que va cantando el comentarista
function Voz({ c, t, carrera, fase }) {
  const v = fase === 'salida' ? { t: 0, txt: c.res ? '¡No va más! Se cierran las apuestas' : 'Se cierran las apuestas…' } : !carrera ? { t: 1, txt: 'Conectando con la pista…' } : [...carrera.voz].reverse().find((y) => y.t <= t) || { t: 2, txt: ' ' }
  return <div className={`cr-voz ${v.k || ''}`} role="status"><b key={v.t}>{v.txt}</b></div>
}

// Quién va delante, con los míos marcados. Las fichas cambian de sitio al adelantarse
function Clasificacion({ c, d, t, carrera, nom, mias }) {
  const orden = carrera && t > 0 ? carrera.puestos(t) : c.corren.map((q) => q.n), N = orden.length, mia = new Set(mias.flatMap((b) => [b.a, b.b]))
  return (
    <div className={`cr-clasi ${modo(c) === 'semi' ? 'semi' : ''}`} style={{ '--n': N }}>
      {c.corren.map((q) => { const i = orden.indexOf(q.n), li = carrera && t > 0 && t < carrera.llega[q.n] + 1 ? carrera.pasa(q.n, t) : null, mal = li && li.que !== 'turbo' && li.que !== 'boxes'; return <div key={q.n} className={`${mia.has(q.n) ? 'mia' : ''} ${i === 0 && t > 0 ? 'uno' : ''} ${mal ? 'mal' : ''} ${li?.que === 'turbo' ? 'turbo' : ''}`} style={{ transform: `translateX(${i * 100}%)` }}><em>{t > 0 ? `${i + 1}.º` : ' '}</em><Cara d={d} tipo={c.tipo} id={q.quien} n={q.n} size={N > 6 ? 34 : 42} />{li && c.tipo === 'coches' && <u>{ICONO[li.que]}</u>}<small>{nom(q.n)}</small></div> })}
    </div>
  )
}

export function Mesa({ c, d, nom, mias, saldo, apostar }) {
  const [kind, setKind] = useState('gana'), [sel, setSel] = useState([]), [stake, setStake] = useState(20), [busy, setBusy] = useState(false)
  const dichos = useMemo(() => pinta(c.tipo, c.corren, c.slot), [c.slot]), T = TIPOS[kind], par = kind === 'pareja', lista = sel.length === (par ? 2 : 1)
  const cuotaPar = (a, b) => c.parejas.find((p) => p[0] === Math.min(a, b) && p[1] === Math.max(a, b))?.[2]
  const odds = !lista ? null : par ? cuotaPar(...sel) : c.corren.find((q) => q.n === sel[0])[kind]
  const tope = c.extra ? PISTA.apuesta : 100, max = odds ? Math.min(tope, saldo, Math.floor((c.extra ? PISTA.premio : PREMIO_MAX) / odds / 10) * 10) : 0, bet = [100, 50, 20, 10].find((n) => n <= Math.min(stake, max)) || 0
  const toca = (n) => { sfx.tap(); setSel(sel.includes(n) ? sel.filter((y) => y !== n) : par ? [...sel, n].slice(-2) : [n]) }
  const pie = (q) => (!par ? q[kind] && fmtCuota(q[kind]) : sel.length === 1 && sel[0] !== q.n ? fmtCuota(cuotaPar(sel[0], q.n)) : sel.includes(q.n) ? '✓' : '')
  async function manda() { setBusy(true); if (await apostar(kind, sel[0], sel[1] ?? null, bet)) setSel([]); setBusy(false) }
  return (
    <>
      <div className="cs-kinds cr-tipos">{Object.entries(TIPOS).map(([k, y]) => <button key={k} className={kind === k ? 'on' : ''} aria-pressed={kind === k} onClick={() => { sfx.tap(); setKind(k); setSel([]) }}><i>{y.icon}</i>{y.name(modo(c))}</button>)}</div>
      <p className="cs-ask">{T.ask(modo(c))}</p>
      {c.quedan > 0 && <p className="cr-regalo">🎁 {c.quedan === 1 ? 'Tu próxima apuesta lleva' : `Tus próximas ${c.quedan} apuestas llevan`} un 10 % de regalo si aciertas</p>}
      <div className="cr-corren">
        {c.corren.map((q) => { const van = [...new Set(c.apuestas.filter((b) => b.a === q.n || b.b === q.n).map((b) => b.who))], no = !par && !q[kind]; return (
          <button key={q.n} className={sel.includes(q.n) ? 'sel' : ''} disabled={no} aria-pressed={sel.includes(q.n)} style={{ '--c': COLOR[q.n][0] }} onClick={() => toca(q.n)}>
            <Cara d={d} tipo={c.tipo} id={q.quien} n={q.n} size={44} mood={sel.includes(q.n) ? 'happy' : 'idle'} /><span><b>{nom(q.n)}</b>{(no || pie(q)) && <em>{no ? 'No se admite' : pie(q)}</em>}</span>
            <small>{dichos[q.n]}</small>
            {van.length > 0 && <span className="cr-van">{van.slice(0, 5).map((w) => <Avatar key={w} name={quien(d, w).name} emoji={quien(d, w).emoji} size={20} />)}{van.length > 5 && <b>+{van.length - 5}</b>}</span>}
          </button>) })}
      </div>
      {lista && odds && mias.length < MAX_APUESTAS && (
        <div className="cs-bet"><p><b>{decirApuesta(modo(c), { kind, a: sel[0], b: sel[1] }, nom)}</b> <em>{fmtCuota(odds)}</em></p>
          <Fichas value={bet} onChange={setStake} max={max} opts={[10, 20, 50, 100].filter((n) => n <= tope)} todo={false} />
          <button className="cs-go" disabled={busy || !bet} onClick={manda}>{!bet ? 'No te llegan las piñitas' : <>Apostar {bet}<small>Si aciertas, cobras {premio({ stake: bet, odds })}{c.quedan > 0 && ` + ${regalo({ stake: bet, odds, regalo: true })} de regalo`}</small></>}</button></div>)}
      {lista && mias.length >= MAX_APUESTAS && <p className="cs-ask">Ya llevas {MAX_APUESTAS} apuestas en esta carrera. ¡A mirar!</p>}
      {!lista && mias.length > 0 && <div className="cr-llevo">{mias.map((b, i) => <p key={i}>🎟️ {decirApuesta(modo(c), b, nom)} <b>{b.stake} a {fmtCuota(b.odds)}</b></p>)}</div>}
    </>
  )
}

export const Lista = ({ c, d, me, nom, bets, fin }) => bets.map((b, i) => { const p = quien(d, b.who), si = fin && acierta(modo(c), b, fin); return (
  <div key={i} className={`cs-line ${fin ? (si ? 'ok' : 'no') : ''}`}><Avatar name={p.name} emoji={p.emoji} size={34} mood={si ? 'happy' : 'idle'} /><span><b>{b.who === me.id ? 'Tú' : corto(p.name)}</b><em>{decirApuesta(modo(c), b, nom)}</em></span>{fin ? <Neto n={(si ? premio(b) : 0) - b.stake} /> : <span className="cs-pot">{b.stake} a {fmtCuota(b.odds)}</span>}</div>) })

// Con la carrera en marcha, mis apuestas y si van entrando; al acabar, lo de todos
function Apostado(P) {
  const { c, t, carrera, fase, mias, nom } = P
  if (fase === 'podio' && carrera) { const o = carrera.orden, net = (b) => (acierta(modo(c), b, o) ? premio(b) : 0) - b.stake; return c.apuestas.length ? <div className="cr-todas"><Lista {...P} bets={[...c.apuestas].sort((a, b) => (b.who === P.me.id) - (a.who === P.me.id) || net(b) - net(a))} fin={o} /></div> : <p className="cs-ask">Nadie ha apostado en esta. ¡A la siguiente!</p> }
  if (!mias.length) return <p className="cs-ask">{c.apuestas.length ? 'Tú no has apostado en esta. ¡A disfrutar!' : 'Esta es solo para mirar.'}</p>
  const orden = carrera && t > 0 ? carrera.puestos(t) : null
  return <div className="cr-llevo">{mias.map((b, i) => { const va = orden && acierta(modo(c), b, orden); return <p key={i} className={orden ? (va ? 'va' : 'nova') : ''}>{orden ? (va ? '🟢' : '🔴') : '🎟️'} {decirApuesta(modo(c), b, nom)} <b>{va ? `+${premio(b) - b.stake}` : `${b.stake} a ${fmtCuota(b.odds)}`}</b></p> })}</div>
}

function Podio({ c, d, carrera, mias, nom }) {
  const o = carrera.orden, neto = mias.reduce((a, b) => a + (acierta(modo(c), b, o) ? premio(b) : 0) - b.stake, 0), q = (n) => c.corren.find((y) => y.n === n).quien
  useEffect(() => { if (!mias.length) return; if (neto > 0) sfx.end(); else sfx.bad() }, [])
  const ronda = RONDAS[c.ronda]
  return (
    <div className="cr-podio">
      <h3>{ronda?.final ? <>🏆 ¡{nom(o[0])} se lleva el Gran Premio!</> : <>¡Gana {nom(o[0])}!</>}</h3>{ronda?.semi && <p className="gp-pasan">A la final: {o.slice(0, 4).map(nom).join(', ').replace(/, ([^,]*)$/, ' y $1')}</p>}{carrera.foto && <small className="cr-foto">📸 Foto finish</small>}
      <div>{[1, 0, 2].map((i) => <span key={i} className={`p${i + 1}`}><Cara d={d} tipo={c.tipo} id={q(o[i])} n={o[i]} size={i ? 58 : 76} mood={i === 2 ? 'idle' : 'happy'} /><b>{nom(o[i])}</b><i>{i + 1}</i></span>)}</div>
      {mias.length > 0 && <p className={neto > 0 ? 'up' : 'dn'}>{neto > 0 ? '¡Te llevas ' : neto === 0 ? 'Te quedas como estabas ' : 'Te dejas '}{neto !== 0 && <Pin n={Math.abs(neto)} />}{neto > 0 ? '!' : ''}</p>}
      {neto > 0 && <Confeti power={150} y={0.35} />}
    </div>
  )
}
