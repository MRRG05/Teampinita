import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Avatar } from '../caras'
import { corto, fmtCuota, marcar, quien, vistos } from '../casino'
import Confeti from '../confeti'
import { FORMA, GALA, ICONO, JORNADAS, LIGA, MAX_APUESTAS, PREMIO_MAX, REGALOS, ROL, RONDA, TIPOS, TORNEO, TURNO, acierta, campoDe, cartel, conEl, decirApuesta, eqDe, esCopa, hora, horario, premio, regalo, rolDe, segura, sinPartido, turnoDe } from '../futbol'
import { club, setMarcas } from '../futbolClubes'
import { DURA, ESPERA, LARGO, PENAL, jugar } from '../futbolPartido'
import '../futbolJugadores'
import { dichos } from '../futbolPrensa'
import { campoSon } from '../futbolSon'
import { isMuted, setMuted, sfx } from '../games/sfx'
import { notify, useOcupado } from '../ui'
import { Fichas } from './Casino'
import { Pin } from './CasinoHoy'
import { Cerrado, Goles } from './FutbolCerrado'
import MiClub from './FutbolClub'
import { Copa, Cuadro, Escena, Escudo, Himno, Largas, Liga, MesaLarga, Normas, Rotulo, fecha } from './FutbolLiga'
import { Sala } from './FutbolPrensa'
import { estadio } from './estadioArt'
import './carreras.css'
import './futbol.css'

const CIERRE = 2.4 // segundos de «¡FINAL!» en el campo antes de sacar el resumen
const quieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const reloj = (s) => { const n = Math.max(0, Math.ceil(s)); return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}` }
const Neto = ({ n }) => <span className={`cs-net ${n > 0 ? 'up' : 'dn'}`}>{n > 0 ? '+' : ''}{n}</span>
// Los equipos de un partido: del sorteo de siempre o, desde que hay liga, los dos clubes que diga el servidor
const cartelDe = (slot, eq, comp, clubes, d) => cartel(slot, eq?.[0] ? eq.map((e) => club(e, clubes, d)) : null, comp)
const HIMNO_EN = 2, ESTRIBILLO = 16.8 // a los dos segundos suena el himno: entero al abrir cada ronda, y en los demás solo el final
function Cara({ d, k, q, size = 40, mood = 'idle' }) {
  const p = quien(d, q.quien), e = k.eq[eqDe(q.n)]
  return <span className="cr-cara" style={{ '--c': e.c, '--o': '#17110a', '--l': claro(e.c) ? '#17110a' : '#fff', '--s': `${size}px` }}><Avatar name={p.name} emoji={p.emoji} size={size} mood={mood} /><i>{q.n}</i></span>
}
const claro = (c) => { const n = parseInt(c.slice(1), 16); return (n >> 16) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11 > 150 }

// inicial: lo que ya preguntó la puerta del casino. saltar: solo en el ensayo, para no esperar. El reloj y los saldos van igual que en Carreras.jsx
export default function Futbol({ A, me, d, reload, setHold, inicial, saltar }) {
  const conOff = (x) => (x?.on ? { ...x, off: x.off ?? new Date(x.now) - Date.now() } : null)
  const [c, setC] = useState(() => conOff(inicial)), [x, setX] = useState(0), [mudo, setMudo] = useState(isMuted), [vista, setVista] = useState('partido'), [liga, setLiga] = useState(null)
  useEffect(() => { const f = () => setMudo(isMuted()); window.addEventListener('tp-sonido', f); return () => window.removeEventListener('tp-sonido', f) }, []) // por si se cambia con el botón de arriba
  const vivo = useRef(true), pidiendo = useRef(false), sucio = useRef(false), ultima = useRef(0), tele = useRef(null)
  const [saldo, setSaldo] = useState(d.yo.saldo)
  useEffect(() => { if (!sucio.current) setSaldo(d.yo.saldo) }, [d.yo.saldo])
  // En la liga hay siete campos a la vez: campo es el que se está viendo (0, el principal), y sigo, si se quiere siempre el del club propio
  const campo = useRef(0), turno = useRef(null), [sigo, setSigo] = useState(() => !!vistos(me.id).sigo), sigue = useRef(sigo); sigue.current = sigo
  const [repe, setRepe] = useState(null), arriba = useRef(null)
  const pedir = useCallback(async (ya) => {
    if (pidiendo.current || (ya !== true && Date.now() - ultima.current < 1500)) return; pidiendo.current = true; ultima.current = Date.now()
    try {
      let r = conOff(await A.futbol(campo.current))
      if (r?.campos && turnoDe(r.slot) !== turno.current) { // jornada nueva: al campo principal, o al de mi club
        turno.current = turnoDe(r.slot); const mio = sigue.current ? r.campos.findIndex((x) => x.eq.includes(r.clubes.indexOf(me.id) + 1)) : 0, va = Math.max(0, mio)
        campo.current = va; if (va !== campoDe(r.slot)) r = conOff(await A.futbol(va))
      } else if (r && !r.campos) campo.current = 0
      if (vivo.current && r) setC(r); return r
    } catch { await new Promise((ok) => setTimeout(ok, 2500)) } finally { pidiendo.current = false }
  }, [A])
  useEffect(() => { vivo.current = true; if (!c || Date.now() + c.off - new Date(c.now) > 5000) pedir(); return () => { vivo.current = false; campoSon.para(); setHold?.(null); if (sucio.current) reload() } }, [])
  const seg = useCallback(() => (c ? (Date.now() + c.off - new Date(c.abre)) / 1000 : 0), [c])
  // Pide datos solo cuando toca: a mitad de las apuestas, al cerrarse, al cobrar y al cambiar de partido
  const hecho = useRef({})
  useEffect(() => {
    if (!c) return
    const espera = Math.random() * 1.2 // que no pregunten los 14 a la vez
    const una = (k, f) => { const q = `${c.slot}${k}`; if (hecho.current[q]) return; hecho.current[q] = 1; f() }
    const H = horario(c.comp), sin = sinPartido(c.comp)
    const tic = () => {
      const s = seg(); setX(s)
      if (document.visibilityState !== 'visible') return
      if (c.comp === 'cerrado') { // cerrado no se pregunta nada: solo al cobrar la liga y cuando toca abrir
        const v = c.slot + s / TURNO, abre = c.slot < c.l ? c.l : c.slot < c.h ? c.h : c.l + 360
        if (v >= abre + espera / TURNO) return void pedir(); if (c.slot === c.l + JORNADAS && s >= 9 + espera * 8) una('g', async () => { await pedir(true); await reload() }); return
      }
      if (s >= TURNO + espera) return void pedir()
      if (c.comp === 'gala' && s >= 9 + espera * 8) una('g', async () => { await pedir(true); await reload() }) // se acaban de pagar las apuestas a campeón
      if (!sin && s >= H.apuesta + 0.2 + espera && !c.res) return void pedir()
      if (s >= H.apuesta - 30 + espera * 8 && s < H.apuesta) una('m', () => pedir())
      if (!sin && s >= H.pago + 0.5 + espera && (c.apuestas.some((b) => b.who === me.id) || c.campos?.some((y) => y.mia))) una('p', async () => { await pedir(true); sucio.current = false; marcar(me.id, 'partido', c.slot); await reload(); setHold?.(null) })
    }
    tic(); const i = setInterval(tic, 250), ver = () => (document.visibilityState === 'visible' ? tic() : campoSon.para())
    document.addEventListener('visibilitychange', ver)
    return () => { clearInterval(i); document.removeEventListener('visibilitychange', ver) }
  }, [c, seg, pedir])

  // Si al cobrar estaba la app en segundo plano, el saldo se pone al día al llegar el partido siguiente
  const anterior = useRef(c?.slot)
  useEffect(() => { if (!c || anterior.current === c.slot) return; const habia = anterior.current != null; anterior.current = c.slot; if (habia && sucio.current) { sucio.current = false; if (c.mias[0]) marcar(me.id, 'partido', c.mias[0].slot); reload().then(() => setHold?.(null)) } }, [c?.slot])

  const nom = useCallback((n) => { const q = c?.juegan?.find((y) => y.n === n); return q ? corto(quien(d, q.quien).name) : '' }, [c?.slot])
  setMarcas(c?.marcas) // con equipos propios, el nombre y la camiseta que haya puesto cada uno
  const comp = c?.comp, copa = esCopa(comp), sin = sinPartido(comp), H = horario(comp)
  const k = useMemo(() => (c ? cartelDe(c.slot, c.eq, c.comp, c.clubes, d) : null), [c?.slot, JSON.stringify(c?.marcas)])
  const m = useMemo(() => (c?.res ? jugar({ ...c.res, nombre: nom }) : null), [c?.slot, !!c?.res])
  const ms = useCampos(c, d)
  const t = x - H.saque, fase = sin ? 'escena' : !c || x < H.apuesta ? 'apuestas' : t < 0 ? 'saque' : t < (m?.fin ?? DURA) + CIERRE ? 'juego' : 'final'
  useOcupado(fase === 'saque' || fase === 'juego')
  const mias = c ? c.apuestas.filter((b) => b.who === me.id) : []
  // Al sacar, el campo a la vista
  useEffect(() => { if (fase !== 'saque' && fase !== 'final') return; const r = tele.current?.getBoundingClientRect(); if (r && (r.top < 0 || r.bottom > innerHeight + 40)) tele.current.scrollIntoView({ behavior: quieto() ? 'auto' : 'smooth', block: 'start' }) }, [fase, c?.slot])
  // La liga solo se pregunta con su pestaña abierta, y se refresca al cambiar de partido
  useEffect(() => {
    if (!c?.comp || vista === 'club' || (vista === 'partido' && c.comp !== 'cerrado')) return
    let ya = true; const i = setTimeout(async () => { try { const r = await A.liga(); if (ya && r?.on) setLiga(r) } catch { /* se queda la de antes */ } }, liga ? Math.random() * 6000 : 0)
    return () => { ya = false; clearTimeout(i) }
  }, [vista, c && turnoDe(c.slot), c?.comp])
  if (!c) return <div className="cs-felt cr fb center"><p className="cs-ask">Pintando las líneas del campo…</p></div>
  async function salta() { sfx.tap(); saltar(); await pedir(true) }
  async function apostar(kind, a, b, stake, slot = c.slot) {
    try {
      const r = await A.futbolApostar(slot, kind, a, b, stake); sfx.star(); sucio.current = true; setSaldo(r.saldo); setHold?.(r.saldo)
      const enCuadro = (q) => !q ? q : kind === 'copa' ? { ...q, apuestas: r.apuestas } : q.antes ? { ...q, antes: q.antes.map((y, i) => (q.h + 1 + i === slot ? { ...y, apuestas: r.apuestas } : y)) } : q
      setLiga((y) => y && { ...y, cuadro: enCuadro(y.cuadro), ...(kind === 'liga' ? { larga: { ...y.larga, apuestas: r.apuestas } } : {}) })
      setC((y) => ({ ...y, quedan: r.quedan, cuadro: enCuadro(y.cuadro), ...(y.slot === slot && !sinPartido(y.comp) ? { apuestas: r.apuestas, campos: y.campos?.map((z, i) => (i === campoDe(slot) ? { ...z, mia: true, van: r.apuestas.length } : z)) } : {}) })); return true
    } catch (e) { notify(e.message); if (/Ya no se admiten/.test(e.message)) pedir(true) }
  }
  const P = { c, d, me, k, m, nom, x, t, fase, mias, copa }, K = (e) => club(e, c.clubes, d), ahora = +new Date(c.abre) + x * 1000, irA = (i) => { sfx.tap(); campo.current = i; pedir(true) }
  const onVer = async (id) => { sfx.tap(); try { setRepe(await A.futbolRepe(id)); setTimeout(() => arriba.current?.scrollIntoView({ behavior: quieto() ? 'auto' : 'smooth', block: 'start' }), 60) } catch (e) { notify(e.message) } }
  const L = { d, me, ahora, saldo, quedan: c.quedan, apostar, onVer }, enLiga = comp === 'liga'
  // Lo que cambia en la pestaña del club: el nombre o la camiseta, y las piñitas de un fichaje
  const deClub = (r) => { setC((y) => ({ ...y, marcas: r.marcas })); setSaldo((antes) => { if (antes !== r.saldo) { sucio.current = true; setHold?.(r.saldo) } return r.saldo }) }
  const irClub = () => { sfx.tap(); setRepe(null); setVista('club'); scrollTo({ top: 0 }) }, propios = !!c.marcas
  const pestañas = comp && <div className={`fl-vistas ${propios ? 'cinco' : 'cuatro'}`} role="tablist" ref={arriba}>{[['partido', '🏟️', 'Estadio'], ['liga', '🥇', 'Liga'], ['copa', '🍍', 'Copa'], ['goles', '👟', 'Goles'], ...(propios ? [['club', '👕', 'Mi club']] : [])].map(([q, i, n]) => <button key={q} role="tab" aria-selected={vista === q && !repe} className={vista === q && !repe ? 'on' : ''} onClick={() => { sfx.tap(); setRepe(null); setVista(q) }}><i>{i}</i> {n}</button>)}</div>
  const ultimas = c.mias.length > 0 && <div className="panel"><h3>Tus últimas apuestas</h3>{c.mias.map((b, i) => <div key={i} className={`cs-line ${b.payout ? 'ok' : 'no'}`}><span><em>{ICONO[b.kind]} {b.kind === 'liga' || b.kind === 'copa' ? `${b.kind === 'liga' ? 'Campeón de liga' : 'Campeón de copa'}: ${K(b.a).name}` : decirApuesta(b, { ...cartelDe(b.slot, b.eq, null, c.clubes, d), copa: b.copa }, () => corto(quien(d, b.quien).name))}</em></span><Neto n={b.payout - b.stake} /></div>)}</div>
  if (repe) return <>{pestañas}<Repe key={repe.slot} r={repe} d={d} me={me} onFin={() => setRepe(null)} mudo={mudo} /></>
  if (comp && vista === 'club') return <>{pestañas}<MiClub {...{ A, d, me, ahora, saldo }} onDatos={deClub} /></>
  if (comp && vista !== 'partido') return <>{pestañas}{!liga ? <div className="cs-felt cr fb center"><p className="cs-ask">Buscando la clasificación…</p></div> : vista === 'liga' ? <Liga l={liga} {...L} /> : vista === 'goles' ? <Goles l={liga} d={d} /> : <Copa l={liga} q={c.cuadro || liga.cuadro} {...L} propios={propios} />}</>
  if (comp === 'cerrado') return <>{pestañas}<Cerrado {...L} c={c} l={liga} A={A} onClub={propios ? irClub : null} onPiques={(q, mal) => (q ? setLiga((y) => ({ ...y, piques: q })) : notify(mal))} />{ultimas}<Normas l={c.l} h={c.h} propios={propios} />{saltar && <button className="cr-salta" onClick={salta}>⏩ Adelantar<small>Solo en el ensayo</small></button>}</>
  const silencio = <button className="cr-mudo" aria-label={mudo ? 'Activar el sonido' : 'Quitar el sonido'} onClick={() => { setMuted(!mudo); setMudo(!mudo); if (!mudo) campoSon.para() }}>{mudo ? '🔇' : '🔊'}</button>
  if (sin) { const q = c.cuadro, gala = comp === 'gala', que = c.slot - c.h, ultima = que === GALA + 1, largas = q && { apuestas: q.apuestas, clubes: c.clubes, d, me }
    const canta = gala ? x - HIMNO_EN : que === 0 && x < 60 ? x - HIMNO_EN : ultima || que === 5 ? 1e6 : x - (TURNO - 25)
    return (
    <>
      {pestañas}
      <div className="cs-felt cr fb copa">
        <Rotulo ronda={gala ? '¡Tenemos campeón!' : que === 0 ? 'La previa' : 'Rueda de prensa'} sub={gala || ultima ? null : `${{ 0: 'Primer cuarto', 5: 'Semifinales', 8: 'Tercer puesto', 10: 'La final' }[que]} en ${reloj(TURNO - x)}`} />
        {!q ? <p className="cs-ask">Preparando los micrófonos…</p> : gala ? <Escena modo="gala" clubes={[]} campeon={q.copa ? K(q.copa) : null} d={d}><Himno s={canta} mudo={mudo} />{silencio}</Escena>
          : <Sala {...{ que, q, d, me, K }} slot={c.slot} clubes={c.clubes} s={x}><Himno s={canta} mudo={mudo} />{silencio}</Sala>}
        {gala && q?.copa && <><p className="cs-ask">{K(q.copa).cap} levanta la Piña de Plata con {conEl(K(q.copa).name)}</p>{q.apuestas.some((b) => b.who === me.id && b.a === q.copa) && <Confeti power={150} y={0.35} />}</>}
        {q && <Cuadro {...{ q, d, me, onVer }} clubes={c.clubes} />}
        {q && (que === 0 ? <MesaLarga kind="copa" titulo="¿Quién levanta la Piña de Plata?" nota="Se cierra con las apuestas del primer cuarto." ops={q.cuartos.map((e, i) => [e, q.cuotas[i]])} {...largas} saldo={saldo} quedan={c.quedan} apostar={(kind, a, stake) => apostar(kind, a, null, stake, q.h + GALA)} /> : <Largas {...largas} gana={q.copa} />)}
        {saltar && <button className="cr-salta" onClick={salta}>⏩ {ultima ? 'Se acabó por hoy' : 'Adelantar'}<small>Solo en el ensayo</small></button>}
      </div>
    </>) }
  return (
    <>
      {pestañas}
      <div className={`cs-felt cr fb ${copa ? 'copa' : ''}`}>
        {copa && <Rotulo ronda={RONDA[comp]} sub={comp === 'semis' ? `${c.j - 3} de 2` : comp === 'cuartos' ? `${c.j + 1} de 4` : null} />}
        
        <div className="cs-close"><b>{copa ? '🏟️' : '⚽'} {k.name}{enLiga && <small>{LIGA}, jornada {1 + Math.floor(c.j / 7)} de {JORNADAS}</small>}</b><span>{fase === 'apuestas' ? `Cierra en ${reloj(H.apuesta - x)}` : fase === 'final' ? `Otro en ${reloj(TURNO - x)}` : '🔴 En directo'}</span></div>
        <div className="fb-tele" ref={tele}><Marcador {...P} />
        <div className={`cr-tele ${fase === 'apuestas' ? 'corta' : ''}`}>
          <Tele {...P} seg={seg} />
          {fase === 'apuestas' && x > H.apuesta - 11 && <div className="cr-cierra" key={Math.ceil(H.apuesta - x)}><small>Se cierran las apuestas</small>{Math.max(1, Math.ceil(H.apuesta - x))}</div>}
          {copa && <Himno s={x - HIMNO_EN + ([0, 4, 6].includes(c.j) ? 0 : ESTRIBILLO)} mudo={mudo} />}
          {silencio}
          {enLiga && <Aviso {...P} ms={ms} onIr={irA} />}
          {fase === 'final' && m && <Final {...P} />}
        </div></div>
        {(fase === 'saque' || fase === 'juego') && <Voz {...P} />}
        {copa && c.cuadro && (fase === 'apuestas' || fase === 'saque') && <Dichos c={c} K={K} d={d} />}
        {enLiga && <Carrusel {...P} ms={ms} onIr={irA} sigo={sigo} onSigo={() => { const q = !sigo; setSigo(q); marcar(me.id, 'sigo', q); if (q) { const i = c.campos.findIndex((y) => y.eq.includes(c.clubes.indexOf(me.id) + 1)); if (i >= 0 && i !== campoDe(c.slot)) return irA(i) } sfx.tap() }} />}
        {fase === 'apuestas' && <Mesa key={c.slot} {...P} saldo={saldo} apostar={apostar} />}
        {fase !== 'apuestas' && <Apostado {...P} />}
        {saltar && (fase === 'apuestas' ? x < H.apuesta - 3 : fase === 'final') && <button className="cr-salta" onClick={salta}>⏩ {fase === 'final' ? 'Siguiente partido' : 'No esperar: ¡que empiece ya!'}<small>Solo en el ensayo</small></button>}
      </div>
      {fase === 'apuestas' && c.apuestas.length > 0 && <div className="panel"><h3>Lo que se cuece en la grada</h3><Lista {...P} bets={c.apuestas} /></div>}
      {copa && c.cuadro && <div className="cs-felt cr fb copa"><p className="cs-ask">El cuadro</p><Cuadro q={c.cuadro} {...{ d, me, onVer }} clubes={c.clubes} /></div>}
      {comp === 'cuartos' && c.cuadro && new Date(c.cuadro.cierra) > ahora && <div className="cs-felt cr fb copa"><MesaLarga kind="copa" titulo="¿Quién levanta la Piña de Plata?" nota="Última oportunidad: se cierra con las apuestas de este partido." ops={c.cuadro.cuartos.map((e, i) => [e, c.cuadro.cuotas[i]])} apuestas={c.cuadro.apuestas} clubes={c.clubes} {...L} apostar={(kind, a, stake) => apostar(kind, a, null, stake, c.h + GALA)} /></div>}
      {c.ultimos.length > 0 && <div className="panel"><h3>Últimos partidos</h3>
        <div className="fb-ultimos">{c.ultimos.map(([s, a, b, , , g]) => { const e = cartel(s).eq; return <p key={s}><span className={g === 1 ? 'g' : ''}>{e[1].name}</span><Escudo e={e[1]} size={26} /><b>{a} - {b}</b><Escudo e={e[2]} size={26} /><span className={g === 2 ? 'g' : ''}>{e[2].name}</span></p> })}</div></div>}
      {ultimas}
      {comp && <Normas l={c.l} h={c.h} propios={propios} />}
      <div className="panel rules">
        <h3>{comp ? '¿Y las apuestas?' : '¿Cómo va?'}</h3>
        {!comp && <p>Hay un partido cada 4 minutos y todo el grupo ve el mismo a la vez. En cada uno salen a suertes los dos equipos y los diez que juegan; los otros cuatro animan desde abajo.</p>}
        <p>También se sortea cómo viene cada uno, desde «{FORMA[1].slice(3)}» hasta «{FORMA[5].slice(3)}». De ahí salen las cuotas: lo que pasa 1 de cada 4 veces paga x4. El tope es x100.</p>
        <p>En «Goleador» ganas si esa persona marca al menos un gol, aunque su equipo pierda. Los goles que anula el VAR no cuentan.</p>
        <p>La casa no se queda nada. Encima, tus {REGALOS} primeras apuestas del día, juntando carreras y fútbol, pagan un 10 % más si aciertas.</p>
        <p>Hasta {MAX_APUESTAS} apuestas por {enLiga ? 'jornada' : 'partido'}, de 10 a 100 piñitas, con un premio máximo de 1.000 por apuesta. El resultado se sortea con esas probabilidades al cerrar las apuestas. Saber de fútbol no sirve de nada.</p>
      </div>
    </>
  )
}

function Marcador({ k, m, t, fase }) {
  const tanda = m?.tanda && t > DURA + ESPERA ? m.tanda.tiros.filter((q) => q.ok && t > q.t + PENAL / 2) : null, s = m && t >= 0 ? m.segDe(Math.min(t, DURA)) : null, g = m && t >= 0 ? m.marcador(t) : null, n = g ? [g.a.length, g.b.length] : null, var_ = s?.k === 'var'
  const larga = Math.max(...[1, 2].flatMap((e) => k.eq[e].name.split(' ').map((w) => w.length))) // con una palabra muy larga, letra más pequeña en los dos
  const lado = (e) => <span className={`l${e}`}><Escudo e={k.eq[e]} size={38} /><b className={larga > 11 ? 'xs' : larga > 8 ? 's' : ''}>{k.eq[e].name}{k.eq[e].cap && <small>{k.eq[e].cap}</small>}</b></span>
  return (
    <div className="fb-marca">
      {lado(1)}
      <div>{n ? <strong><i key={`a${n[0]}`}>{n[0]}</i>-<i key={`b${n[1]}`}>{n[1]}</i></strong> : <strong className="vs">VS</strong>}{fase !== 'apuestas' && <small className={var_ ? 'var' : ''}>{!s ? 'Calentando' : var_ ? 'VAR' : tanda ? `Penaltis ${[1, 2].map((e) => tanda.filter((q) => q.e === e).length).join('-')}` : t >= DURA ? 'Final' : s.k === 'descanso' ? 'Descanso' : `Min. ${m.minuto(t)}`}</small>}</div>
      {lado(2)}
    </div>
  )
}

// El dibujo y los ruidos: un lienzo que se mueve solo con la hora del servidor
function Tele({ c, d, k, m, seg }) {
  const { saque: SAQUE } = horario(c.comp)
  const ref = useRef(null), ahora = useRef(null); ahora.current = { m, seg }
  useEffect(() => {
    const cv = ref.current, E = Math.min(2.6, Math.max(1.5, (cv.clientWidth / 360) * (devicePixelRatio || 1))), g = cv.getContext('2d'), sin = quieto(), dentro = new Set(c.juegan.map((q) => q.quien))
    cv.width = 360 * E; cv.height = 400 * E
    const pinta = estadio({ slot: c.slot, k, escala: E, juegan: c.juegan, quien: (id) => quien(d, id), publico: d.gente.filter((p) => !dentro.has(p.id)) })
    let raf = 0, antes = 0, suena = null, para = 0, tarjeta = 0, pen = 0
    const tanda = (p, t) => { // los penaltis: el silbato, el chut y lo que pase
      const i = p.tanda.tiros.findLastIndex((q) => t >= q.t), q = p.tanda.tiros[i], w = q ? t - q.t : 0, n = !q ? 0 : i * 3 + (w > 1.14 ? 3 : w > 0.8 ? 2 : 1); campoSon.marca(q && w > 1.14 ? (q.ok ? 1 : 0.5) : 0.3, false)
      if (n === pen) return; pen = n; if (!q || w > PENAL) return; if (n % 3 === 1) campoSon.pito(1); else if (n % 3 === 2) campoSon.chut(true); else if (q.ok) campoSon.red(); else { if (q.res === 'parada') campoSon.guante(); if (q.res === 'palo') campoSon.palo(); campoSon.uy() }
    }
    const ruido = (p, t) => {
      if (p.tanda && t > DURA + ESPERA - 0.2) return tanda(p, t)
      const s = p.segDe(t), i = p.segs.indexOf(s), a = p.segs[i - 1], b = p.pelota(t), lejos = Math.abs(b.x - LARGO / 2) / (LARGO / 2)
      campoSon.marca(['gol', 'vale'].includes(s.k) ? 1 : s.k === 'tiro' ? 0.8 : lejos * lejos * 0.6, t < DURA)
      if (s !== suena) {
        suena = s; if (t - s.t > 0.6) return
        if (i === 0 || a?.k === 'descanso' || s.k === 'falta') campoSon.pito(1); if (s.k === 'descanso') campoSon.pito(2); if (s.k === 'fin') campoSon.pito(3)
        if (s.k === 'pase') campoSon.chut(); if (s.k === 'tiro') campoSon.chut(true)
        if (s.k === 'gol') campoSon.gol(); if (s.k === 'nulo') campoSon.uy()
        if (a?.k === 'tiro') { if (a.res === 'parada') campoSon.guante(); if (a.res === 'palo') campoSon.palo(); if (a.res === 'fuera' || a.res === 'palo') campoSon.uy() }
      }
      const n = p.tarjetas.filter((y) => t >= y.t).length; if (n > tarjeta && t - p.tarjetas[n - 1].t < 0.6) campoSon.pito(1); tarjeta = n
    }
    const loop = () => {
      raf = requestAnimationFrame(loop)
      if (document.visibilityState !== 'visible') return
      const { m: p, seg: s } = ahora.current, t = s() - SAQUE, ya = performance.now()
      if ((t < -6 || t > (p?.fin ?? DURA) + CIERRE) && ya - antes < 45) return; antes = ya // en la espera basta con la mitad de fotogramas
      g.setTransform(E, 0, 0, E, 0, 0); pinta(g, p ? t : Math.min(t, -0.01), p, ya / 1000, sin)
      if (p && t >= 0 && t < p.fin + 6) { ruido(p, t); para = 1 } else if (para) { para = 0; campoSon.para() }
    }
    loop(); return () => { cancelAnimationFrame(raf); campoSon.para() }
  }, [c.slot])
  return <canvas ref={ref} role="img" aria-label={`Partido entre ${conEl(k.eq[1].name)} y ${conEl(k.eq[2].name)}`} />
}

// Lo que va cantando el comentarista
function Voz({ m, t, fase }) {
  const v = fase === 'saque' ? { t: 0, txt: m ? '¡No va más! Saltan al campo los dos equipos' : 'Se cierran las apuestas…' } : !m ? { t: 1, txt: 'Conectando con el estadio…' } : m.voz.findLast?.((y) => y.t <= t) || [...m.voz].reverse().find((y) => y.t <= t) || { t: 2, txt: ' ' }
  return <div className={`cr-voz ${v.k || ''}`} role="status"><b key={v.t}>{v.txt}</b></div>
}

function Mesa({ c, d, k, nom, mias, saldo, apostar, copa }) {
  const [kind, setKind] = useState('gana'), [sel, setSel] = useState(null), [ga, setGa] = useState([1, 1]), [stake, setStake] = useState(20), [busy, setBusy] = useState(false)
  const esMarcador = kind === 'marcador', [a, b] = esMarcador ? ga : [sel, null], lista = esMarcador || sel != null
  const odds = !lista ? null : esMarcador ? c.marcadores.find((y) => y[0] === a && y[1] === b)?.[2] : kind === 'gana' ? c.gana[a] : c.juegan.find((q) => q.n === a).gol
  const max = odds ? Math.min(100, saldo, Math.floor(PREMIO_MAX / odds / 10) * 10) : 0, bet = [100, 50, 20, 10].find((n) => n <= Math.min(stake, max)) || 0
  const toca = (n) => { sfx.tap(); setSel(sel === n ? null : n) }
  const van = (f) => { const l = [...new Set(c.apuestas.filter((y) => y.kind === kind && f(y)).map((y) => y.who))]; return l.length > 0 && <span className="cr-van">{l.slice(0, 5).map((w) => <Avatar key={w} name={quien(d, w).name} emoji={quien(d, w).emoji} size={20} />)}{l.length > 5 && <b>+{l.length - 5}</b>}</span> }
  // Seis goles por equipo no los hay: cinco como mucho, y siete entre los dos
  const cabe = (e, n) => n >= 0 && n <= 5 && n + ga[1 - e] <= 7, pon = (e, n) => { sfx.tap(); setGa(e ? [ga[0], n] : [n, ga[1]]) }
  async function manda() { setBusy(true); if (await apostar(kind, a, b, bet)) setSel(null); setBusy(false) }
  return (
    <>
      <div className="cs-kinds cr-tipos">{Object.entries(TIPOS).map(([q, y]) => <button key={q} className={kind === q ? 'on' : ''} aria-pressed={kind === q} onClick={() => { sfx.tap(); setKind(q); setSel(null) }}><i>{y.icon}</i>{y.name}</button>)}</div>
      <p className="cs-ask">{copa && kind === 'gana' ? (c.comp === 'final' ? '¿Quién gana la copa?' : '¿Quién pasa? Aunque sea en los penaltis') : TIPOS[kind].ask}</p>
      {c.quedan > 0 && <p className="cr-regalo">🎁 {c.quedan === 1 ? 'Tu próxima apuesta lleva' : `Tus próximas ${c.quedan} apuestas llevan`} un 10 % de regalo si aciertas</p>}
      {kind === 'gana' && <div className={`fb-gana ${copa ? 'dos' : ''}`}>{(copa ? [1, 2] : [1, 0, 2]).map((e) => <button key={e} className={sel === e ? 'sel' : ''} aria-pressed={sel === e} disabled={!c.gana[e]} onClick={() => toca(e)}>{e ? <Escudo e={k.eq[e]} size={50} /> : <span className="fb-x">X</span>}<b>{e ? k.eq[e].name : 'Empate'}</b><em>{c.gana[e] ? fmtCuota(c.gana[e]) : 'No se admite'}</em>{van((y) => y.a === e)}</button>)}</div>}
      {esMarcador && <div className="fb-pasos">{[0, 1].map((e) => <div key={e}><Escudo e={k.eq[e + 1]} size={34} /><button aria-label={`Un gol menos ${conEl(k.eq[e + 1].name, 'de')}`} disabled={!cabe(e, ga[e] - 1)} onClick={() => pon(e, ga[e] - 1)}>−</button><strong>{ga[e]}</strong><button aria-label={`Un gol más ${conEl(k.eq[e + 1].name, 'de')}`} disabled={!cabe(e, ga[e] + 1)} onClick={() => pon(e, ga[e] + 1)}>+</button></div>)}</div>}
      {kind === 'gol' ? (
        <div className="fb-gol">{[1, 2].map((e) => <div key={e}><h4 style={{ '--c': k.eq[e].c }}>{k.eq[e].name}</h4>{[5, 4, 3, 2, 1].map((r) => c.juegan[(e - 1) * 5 + r - 1]).map((q) => (
          <button key={q.n} className={sel === q.n ? 'sel' : ''} aria-pressed={sel === q.n} disabled={!q.gol} onClick={() => toca(q.n)}>
            <Cara d={d} k={k} q={q} mood={sel === q.n ? 'happy' : 'idle'} /><span><b>{nom(q.n)}</b><em>{q.gol ? fmtCuota(q.gol) : 'No se admite'}</em></span><small>{ROL[rolDe(q.n)]}<br />{FORMA[q.f]}</small>{van((y) => y.a === q.n)}
          </button>))}</div>)}</div>
      ) : (
        <div className="fb-once"><p>Así llegan hoy</p>{[1, 2].map((e) => <div key={e}>{c.juegan.filter((q) => eqDe(q.n) === e).map((q) => <span key={q.n}><Cara d={d} k={k} q={q} size={38} /><b>{nom(q.n)}</b><small>{FORMA[q.f]}</small></span>)}</div>)}</div>
      )}
      {lista && odds && mias.length < MAX_APUESTAS && (
        <div className="cs-bet"><p><b>{decirApuesta({ kind, a, b }, k, nom)}</b> <em>{fmtCuota(odds)}</em></p>
          <Fichas value={bet} onChange={setStake} max={max} opts={[10, 20, 50, 100]} todo={false} />
          <button className="cs-go" disabled={busy || !bet} onClick={manda}>{!bet ? 'No te llegan las piñitas' : <>Apostar {bet}<small>Si aciertas, cobras {premio({ stake: bet, odds })}{c.quedan > 0 && ` + ${regalo({ stake: bet, odds, regalo: true })} de regalo`}</small></>}</button></div>)}
      {lista && mias.length >= MAX_APUESTAS && <p className="cs-ask">Ya llevas {MAX_APUESTAS} apuestas en este partido. ¡A mirar!</p>}
      {mias.length > 0 && <div className="cr-llevo">{mias.map((y, i) => <p key={i}>🎟️ {decirApuesta(y, k, nom)} <b>{y.stake} a {fmtCuota(y.odds)}</b></p>)}</div>}
    </>
  )
}

const Lista = ({ c, d, me, k, nom, bets, fin }) => bets.map((b, i) => { const p = quien(d, b.who), si = fin && acierta(b, fin); return (
  <div key={i} className={`cs-line ${fin ? (si ? 'ok' : 'no') : ''}`}><Avatar name={p.name} emoji={p.emoji} size={34} mood={si ? 'happy' : 'idle'} /><span><b>{b.who === me.id ? 'Tú' : corto(p.name)}</b><em>{decirApuesta(b, k, nom)}</em></span>{fin ? <Neto n={(si ? premio(b) : 0) - b.stake} /> : <span className="cs-pot">{b.stake} a {fmtCuota(b.odds)}</span>}</div>) })

// Con el partido en marcha, mis apuestas y si van entrando; al acabar, lo de todos
function Apostado(P) {
  const { c, k, m, t, fase, mias, nom } = P
  if (fase === 'final' && m) { const net = (b) => (acierta(b, c.res) ? premio(b) : 0) - b.stake; return c.apuestas.length ? <div className="cr-todas"><Lista {...P} bets={[...c.apuestas].sort((a, b) => (b.who === P.me.id) - (a.who === P.me.id) || net(b) - net(a))} fin={c.res} /></div> : <p className="cs-ask">Nadie ha apostado en este. ¡Al siguiente!</p> }
  if (!mias.length) return <p className="cs-ask">{c.apuestas.length ? 'Tú no has apostado en este. ¡A disfrutar!' : 'Este es solo para mirar.'}</p>
  const g = m && t >= 0 ? { ...m.marcador(t), pasa: m.tanda && t > m.fin - 0.6 ? m.pasa : 0 } : null
  return <div className="cr-llevo">{mias.map((b, i) => { const va = g && acierta(b, g), ya = g && segura(b, g); return <p key={i} className={va ? 'va' : ''}>{!g ? '🎟️' : ya === 1 ? '✅' : ya === 0 ? '❌' : va ? '🟢' : '🔴'} {decirApuesta(b, k, nom)} <b>{ya === 0 ? 'Ya no' : va ? `+${premio(b) - b.stake}` : `${b.stake} a ${fmtCuota(b.odds)}`}</b></p> })}</div>
}

// El resumen: marcador, goleadores con su minuto, la figura y lo que me llevo
function Final({ c, d, k, m, mias, nom, copa }) {
  const gana = m.gana || m.pasa, pen = m.tanda && [1, 2].map((e) => m.tanda.tiros.filter((q) => q.ok && q.e === e).length)
  const neto = mias.reduce((s, b) => s + (acierta(b, c.res) ? premio(b) : 0) - b.stake, 0), goles = (e) => m.tantos.filter((g) => g.e === e)
  const nota = (n) => m.tantos.filter((g) => g.n === n).length * 3 + (m.cuenta.paradasDe[n] || 0) * 1.3 + (gana === eqDe(n) ? 0.5 : 0), figura = c.juegan.reduce((a, q) => (nota(q.n) > nota(a.n) ? q : a)), suyos = m.tantos.filter((g) => g.n === figura.n).length, paradas = m.cuenta.paradasDe[figura.n] || 0
  useEffect(() => { if (!mias.length) return; if (neto > 0) sfx.end(); else sfx.bad() }, [])
  return (
    <div className="cr-podio fb-final">
      <h3>{gana ? `${c.comp === 'final' ? '¡Campeón,' : copa ? '¡Pasa' : '¡Gana'} ${conEl(k.eq[gana].name)}!` : '¡Empate!'}</h3>{pen && <small className="fl-pen">En los penaltis, {pen.join('-')}</small>}
      <div className="fb-goles">{[1, 2].map((e) => <div key={e}><Escudo e={k.eq[e]} size={54} /><strong>{goles(e).length}</strong><ul>{goles(e).map((g, i) => <li key={i}>⚽ {nom(g.n)} <small>{m.minuto(g.t)}′</small></li>)}</ul></div>)}</div>
      <div className="fb-figura"><Cara d={d} k={k} q={figura} size={58} mood="happy" /><span><small>La figura</small><b>{nom(figura.n)}</b><small>{[suyos && `${suyos} ${suyos > 1 ? 'goles' : 'gol'}`, paradas && `${paradas} ${paradas > 1 ? 'paradas' : 'parada'}`].filter(Boolean).join(' y ') || 'Por correr mucho'}</small></span></div>
      {mias.length > 0 && <p className={neto > 0 ? 'up' : 'dn'}>{neto > 0 ? '¡Te llevas ' : neto === 0 ? 'Te quedas como estabas ' : 'Te dejas '}{neto !== 0 && <Pin n={Math.abs(neto)} />}{neto > 0 ? '!' : ''}</p>}
      {neto > 0 && <Confeti power={150} y={0.35} />}
    </div>
  )
}

// Los otros campos de la jornada. Los goles de cada uno se sacan de su propio guion, de uno en uno y sin prisa para no atascar el móvil
function useCampos(c, d) {
  const [ms, setMs] = useState({}), listo = !!c?.campos?.[0].res, v = c && turnoDe(c.slot)
  useEffect(() => {
    setMs({}); if (!listo) return; let vivo = true, i = 0
    const uno = () => { if (!vivo || i > 6) return; const r = c.campos[i].res, m = jugar({ ...r, nombre: (n) => corto(quien(d, r.q[n - 1]).name) }), k = i++; setMs((y) => ({ ...y, [k]: m })); setTimeout(uno, 90) }
    const z = setTimeout(uno, 250); return () => { vivo = false; clearTimeout(z) }
  }, [v, listo])
  return ms
}
const vanDe = (m, t) => { const g = m.marcador(Math.min(t, DURA)); return [g.a.length, g.b.length] }
function Carrusel({ c, d, me, ms, t, fase, onIr, sigo, onSigo }) {
  const aqui = campoDe(c.slot)
  return (
    <div className="fc-carrusel" role="group" aria-label="Los siete partidos de la jornada">
      {c.campos.map((x, i) => { const E = x.eq.map((e) => club(e, c.clubes, d)), m = ms[i], van = m && t >= 0 ? vanDe(m, t) : null, gol = van && m.tantos.some((g) => t >= g.t && t < g.t + 4); return (
        <button key={i} className={`${i === aqui ? 'on' : ''} ${gol ? 'gol' : ''}`} aria-pressed={i === aqui} aria-label={`Ir ${conEl(E[0].name, 'a')} contra ${E[1].name}`} onClick={() => i !== aqui && onIr(i)}>
          {E.map((k, j) => <span key={j} className={k.id === me.id ? 'yo' : ''}><Escudo e={k} size={18} /><b>{k.abr}</b><i>{van ? van[j] : ''}</i></span>)}{x.mia ? <em>🎟️</em> : i === 0 && fase === 'apuestas' ? <em>TV</em> : null}
        </button>) })}
      <button className={`sigue ${sigo ? 'on' : ''}`} aria-pressed={sigo} onClick={onSigo}>{sigo ? '📌 Siguiendo a tu club' : '📌 Seguir a tu club'}</button>
    </div>
  )
}
// Un gol en otro campo, cantado encima del partido que se está viendo
function Aviso({ c, d, ms, t, fase, onIr }) {
  const aqui = campoDe(c.slot), son = useRef(0)
  let g = null; if (fase === 'juego') for (const [i, m] of Object.entries(ms)) if (+i !== aqui) for (const y of m.tantos) if (t >= y.t && t < y.t + 4.5 && (!g || y.t > g.t)) g = { ...y, i: +i, m }
  useEffect(() => { if (g && son.current !== g.t) { son.current = g.t; campoSon.aviso() } }, [g?.t])
  if (!g) return null
  const x = c.campos[g.i], E = x.eq.map((e) => club(e, c.clubes, d)), [a, b] = vanDe(g.m, t)
  return <button className="fc-aviso" key={`${g.i}${g.t}`} onClick={() => onIr(g.i)}><Escudo e={E[g.e - 1]} size={30} /><span><b>¡Gol de {corto(quien(d, x.res.q[g.n - 1]).name)}!</b><small>{E[0].name} {a} - {b} {E[1].name}</small></span></button>
}
// Lo que se dicen los dos capitanes antes de cada partido de copa
function Dichos({ c, K, d }) {
  const l = useMemo(() => dichos(c.slot, c.cuadro, (e) => ({ ...K(e), nombre: quien(d, K(e).id).name }), c.eq), [c.slot])
  return <div className="fc-dichos">{l.map((x, i) => <p key={i}>{x}</p>)}</div>
}

// La repetición de un partido: el mismo dibujo y la misma locución, con un reloj propio
function Repe({ r, d, me, onFin, mudo }) {
  const H = horario(r.comp), k = useMemo(() => cartelDe(r.slot, r.eq, r.comp, r.clubes, d), [r]), nom = useCallback((n) => corto(quien(d, r.juegan.find((y) => y.n === n).quien).name), [r]), m = useMemo(() => jugar({ ...r.res, nombre: nom }), [r])
  const t0 = useRef(Date.now() + 2500), [t, setT] = useState(-2.5), c = r, copa = esCopa(r.comp), fin = m.fin ?? DURA, seg = useCallback(() => H.saque + (Date.now() - t0.current) / 1000, [r])
  useEffect(() => { const i = setInterval(() => setT(seg() - H.saque), 200); return () => { clearInterval(i); campoSon.para() } }, [seg])
  const ir = (n) => { sfx.tap(); t0.current = Date.now() - n * 1000; setT(n) }, sig = m.tantos.find((g) => g.t - 6 > t), acabado = t >= fin + CIERRE, fase = t < 0 ? 'saque' : acabado ? 'final' : 'juego', P = { c, d, me, k, m, nom, t, fase, mias: [], copa, mudo }
  useOcupado(fase === 'juego')
  return (
    <div className={`cs-felt cr fb ${copa ? 'copa' : ''}`}>
      <div className="cs-close"><b>📼 {r.comp === 'liga' ? `${LIGA}, jornada ${1 + Math.floor(r.j / 7)}` : `${TORNEO}: ${RONDA[r.comp].toLowerCase()}`}<small>{fecha(r.dia)}</small></b><span>Repetición</span></div>
      <div className="fb-tele"><Marcador {...P} /><div className="cr-tele"><Tele {...P} seg={seg} />{fase === 'final' ? <Final {...P} /> : <span className="fz-sello">REPETICIÓN</span>}</div></div>
      {fase !== 'final' && <Voz {...P} />}
      <div className="fz-mandos"><button onClick={() => ir(-1)}>⏮️ Desde el principio</button><button onClick={() => ir(sig ? sig.t - 6 : m.tanda && t < DURA ? DURA - 1 : fin + CIERRE)}>⏩ {sig ? 'Siguiente gol' : m.tanda && t < DURA ? 'A los penaltis' : 'Al final'}</button><button onClick={() => { sfx.tap(); onFin() }}>✕ Cerrar</button></div>
    </div>
  )
}
