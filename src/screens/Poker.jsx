import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { Avatar, faceSrc } from '../caras'
import { corto, quien } from '../casino'
import Confeti from '../confeti'
import { CON_CRUPIER, crupierSrc, frase, pulla } from '../crupier'
import { ELFOS, FICHAS_ELFOS, aOjo, consejo, deDiez, elfoSrc, mesaElfos } from '../elfos'
import { fanfarria } from '../fanfarria'
import { sfx } from '../games/sfx'
import { LOGOS } from '../logos'
import { lookDe, useLook } from '../looks'
import { HECHO, MANOS, TIROS, cartaSrc, cinco, dorsoSrc, montos, esFarol, nombreMano, paloSrc, probabilidades, rango, useBaraja } from '../poker'
import { CARAS, DIRIGIDAS, FRASES, GRITOS, para } from '../pokerGritos'
import { PINITA } from '../tiendaArt'
import { ask, notify, useWakeLock } from '../ui'
import { BotonBaraja } from './Barajas'
import { Fichas } from './Casino'
import { Pin } from './CasinoHoy'
import { llega, son, suspense, usePokerFx } from './pokerFx'
import './poker.css'

export const Baraja = createContext('royal') // con qué baraja se pintan las cartas
export const Carta = ({ c, cls = '', style }) => { const b = useContext(Baraja); return <img className={`pk-c ${cls}`} style={style} src={c == null ? dorsoSrc(b) : cartaSrc(c, b)} alt="" draggable={false} /> }
// Una carta de la mesa: cae boca abajo y se da la vuelta. Con lenta, se hace de rogar
const Volteo = ({ c, cls = '', i = 0, lenta }) => <span className={`pk-v ${lenta ? 'lenta' : ''} ${cls}`} style={{ '--i': i }}><span><Carta c={c} /><Carta cls="dorso" /></span></span>
// Una de las tuyas: se gira al taparla y al destaparla
const Mia = ({ c, i, tapada, cls, style }) => <span className={`pk-mia ${tapada ? 'tapada' : ''}`} style={style}><span style={{ '--i': i }}><Carta c={c} cls={cls} /><Carta cls="dorso" /></span></span>
const viva = (s) => s.status === 'in' || s.status === 'allin'
const firma = (n) => (n > 0 ? `+${n.toLocaleString('es-ES')}` : n < 0 ? `−${(-n).toLocaleString('es-ES')}` : '0')

export default function Poker({ A, me, d, reload, mesa, onMesa }) {
  const [mesas, setMesas] = useState(null)
  const [en, setEn] = useState(null) // mesa abierta a pantalla completa
  const [saldo, setSaldo] = useState(d.yo.saldo)
  const [sit, setSit] = useState(null)
  const [monto, setMonto] = useState(50)
  const [busy, setBusy] = useState(false)
  const load = useCallback(() => A.poker(0).then((t) => { setMesas(t.mesas); setSaldo(t.saldo) }).catch(() => {}), [A])
  useEffect(() => { if (en) return; load(); const i = setInterval(() => document.visibilityState === 'visible' && load(), 6000); return () => clearInterval(i) }, [en, load])
  const gran = mesas?.find((m) => m.tope) || mesas?.find((m) => m.cap > 8 && !m.bloqueada)
  const mia = mesas?.find((m) => m.gente.includes(me.id)), elegida = mesas?.find((m) => m.id === sit), desde = elegida?.desde || 20, max = Math.min(elegida?.hasta || 200, saldo), bet = Math.min(Math.max(monto, desde), max)
  // Si se viene del aviso de una mesa, se va derecho a ella, con las fichas ya a la vista
  useEffect(() => {
    if (!mesa || !mesas) return
    const m = mesas.find((x) => x.id === mesa)
    if (m && !mia && !m.bloqueada && m.gente.length < m.cap) setSit(mesa)
    // Se repite un momento, porque al entrar en el casino aún van apareciendo cosas por encima que la empujan
    const ve = () => document.querySelector(`[data-mesa="${mesa}"]`)?.scrollIntoView({ block: 'center' }), ts = [100, 500, 1200].map((ms) => setTimeout(ve, ms))
    ts.push(setTimeout(onMesa, 1300))
    addEventListener('touchstart', onMesa, { passive: true }) // si ya está tocando la pantalla, no se le mueve más
    return () => { ts.forEach(clearTimeout); removeEventListener('touchstart', onMesa) }
  }, [mesa, !mesas])
  async function sentarme(id) {
    setBusy(true)
    try { await A.pokerSit(id, bet); sfx.star(); setSit(null); setEn(id) } catch (e) { notify(e.message); load() }
    setBusy(false)
  }
  return (
    <>
      <div className="cs-felt">
        <div className="cs-close"><b>Póker en directo</b><span>{gran ? 'Mesas de 8 y de 14' : 'Mesas de 8'}</span></div>
        {!mesas ? <p className="cs-ask">Abriendo la sala…</p> : mesas.map((m) => (
          <div key={m.id} data-mesa={m.id} className={`pk-mesa ${LOGOS[m.id] ? 'conlogo' : ''} ${m.bloqueada ? 'cerrada' : m.cap > 8 ? 'gran' : m.bb > 2 ? 'alta' : ''}`}>
            {LOGOS[m.id] && <img className="pk-logo" src={LOGOS[m.id]} alt="" />}
            {m.bb > 0 && <em className="pk-ciegas">{m.bb > 2 && !m.tope && <i>Ciega alta</i>}{m.sb} y {m.bb}{m.tope && m.tope[1] > m.bb ? ' y subiendo' : ''}</em>}
            <div><b>{m.bloqueada && '🔒 '}{m.name}</b><small>{m.bloqueada ? `La mesa cara, para ${m.cap}. De momento está bloqueada.` : <>{m.cap > 8 && `Aquí cabéis los ${m.cap}. `}{m.gente.length === 0 ? 'Vacía' : m.gente.length === 1 ? 'Hay 1 persona esperando' : `Hay ${m.gente.length} personas jugando`}</>}</small>{m.vota && !m.bloqueada && <small className="pk-seVota">🗳️ La ciega se vota: cada {m.vota > 1 ? `${m.vota} manos` : 'mano'}, la mesa decide si sube</small>}</div>
            {m.gente.length > 0 && <div className="pk-gente">{m.gente.map((id) => { const p = quien(d, id); return <Avatar key={id} name={p.name} emoji={p.emoji} size={m.gente.length > 8 ? 30 : 36} /> })}</div>}
            {m.bloqueada && !m.gente.length ? null : sit === m.id ? <>
              <p className="cs-ask">¿Con cuántas piñitas te sientas?</p>
              <Fichas value={bet} onChange={setMonto} max={max} opts={montos(m.desde || 20, m.hasta || 200)} />
              <button className="cs-go" disabled={busy || bet < desde} onClick={() => sentarme(m.id)}>{bet < desde ? `Hacen falta ${desde} piñitas` : `Sentarme con ${bet}`}</button>
            </> : <div className="pk-bot">
              {mia?.id === m.id ? <button className="cs-go" onClick={() => setEn(m.id)}>Volver a mi sitio</button> : <>
                <button className="cs-go" disabled={!!mia || m.bloqueada || m.gente.length >= m.cap} onClick={() => { sfx.tap(); setSit(m.id) }}>{m.gente.length >= m.cap ? 'Llena' : 'Sentarme'}</button>
                {m.gente.length > 0 && <button className="cs-go alt" onClick={() => setEn(m.id)}>Mirar</button>}</>}
            </div>}
          </div>
        ))}
        <Elfos A={A} me={me} d={d} reload={reload} saldo={saldo} alSalir={load} ya={mesa === 'elfos'} />
      </div>
      {A.pokerMarca && <Marca A={A} me={me} d={d} en={en} />}
      <Chuleta gran={gran} vota={mesas?.find((m) => m.vota)?.vota} />
      {en && <Mesa A={A} me={me} d={d} id={en} reload={reload} onClose={() => { setEn(null); reload() }} />}
    </>
  )
}

// La mesa para practicar: tú y dos elfos. Es solo tuya, así que espera a que vuelvas y no tiene reloj
function Elfos({ A, me, d, reload, saldo, alSalir, ya }) {
  const E = useMemo(() => (A.mesaElfos ? A.mesaElfos() : A.elfos ? mesaElfos(A) : null), [A])
  const [x, setX] = useState(null), [en, setEn] = useState(false), [elige, setElige] = useState(false), [n, setN] = useState(20), [busy, setBusy] = useState(false)
  const mira = () => E?.estado().then(setX).catch(() => {})
  useEffect(() => { mira() }, [E])
  useEffect(() => { if (ya) setElige(true) }, [ya]) // si se viene del aviso, con las fichas ya a la vista
  const con = useMemo(() => ({ ...d, gente: [...d.gente, ...ELFOS.map((e) => ({ ...e, emoji: <span className="av-in"><img src={elfoSrc(e.cara)} alt="" /></span> }))] }), [d])
  if (!x) return null
  const bet = Math.min(n, saldo)
  async function entra(presta) { setBusy(true); try { await (presta ? E.pokerPresta() : E.pokerSit(null, bet)); sfx.star(); setElige(false); setEn(true) } catch (e) { notify(e.message) } setBusy(false) }
  return (
    <div className="pk-mesa conlogo elfos" data-mesa="elfos">
      <img className="pk-logo" src={LOGOS.elfos} alt="" />
      <em className="pk-ciegas"><i>Práctica</i>1 y 2</em>
      <div><b>Mesa L</b><small>Tú contra dos elfos, cuando quieras y sin prisa, con consejos para aprender.</small></div>
      <p className="pk-tope"><span className="pk-duo" aria-hidden="true"><img src={elfoSrc(0)} alt="" /><img src={elfoSrc(1)} alt="" /></span>Polvorón es prudente y Zambombo va mucho de farol. En un día, como mucho ganas o pierdes {x.tope} piñitas.{x.hoy ? ` Hoy llevas ${firma(x.hoy)}.` : ''}</p>
      {x.sentado ? <button className="cs-go" onClick={() => { sfx.tap(); setEn(true) }}>Volver a mi sitio</button> : x.presta ? <>
        <p className="pk-tope casa"><b>La casa te presta 20 fichas.</b> Si ganas, las devuelves y te quedas el resto. Si las pierdes, no debes nada. Una vez al día.</p>
        <button className="cs-go" disabled={busy} onClick={() => entra(true)}>Jugar con 20 prestadas</button>
      </> : elige ? <>
        <p className="cs-ask">¿Con cuántas piñitas te sientas?</p>
        <Fichas value={bet} onChange={setN} max={saldo} opts={FICHAS_ELFOS} todo={false} />
        <button className="cs-go" disabled={busy || bet < 20} onClick={() => entra()}>{bet < 20 ? 'Hacen falta 20 piñitas' : `Sentarme con ${bet}`}</button>
      </> : <button className="cs-go" onClick={() => { sfx.tap(); setElige(true) }}>Practicar</button>}
      {en && <Mesa A={E} me={me} d={con} id="elfos" reload={reload} onClose={() => { setEn(false); mira(); alSalir(); reload() }} />}
    </div>
  )
}

// Mientras practicas: cuántas veces ganarías con lo que llevas y qué haría un buen jugador
function Consejo({ t, yo, mesa, toca, pide, tapado }) {
  const [on, setOn] = useState(() => { try { return localStorage.tp_consejos !== 'no' } catch { return true } })
  const rivales = t.seats.filter((s) => s.id !== yo.id && viva(s)).length, p = useMemo(() => (yo.cards && rivales ? aOjo(yo.cards, mesa, rivales) : 0), [t.hand, mesa.length, rivales])
  const cambia = () => { sfx.tap(); setOn(!on); try { localStorage.tp_consejos = on ? 'no' : 'si' } catch { /* sin memoria, vale para esta vez */ } }
  if (!on) return <button className="pk-consejo no" onClick={cambia}>💡 Ver consejos</button>
  const [que, por] = toca ? consejo(p, { rivales, pide, bote: t.pot, ultima: t.stage === 'river', salida: !mesa.length }) : ['', '']
  return <div className={`pk-consejo ${tapado ? 'tapado' : ''}`}><i aria-hidden="true">💡</i><p aria-hidden={tapado}>{toca ? <><b>{que}.</b> {por} </> : null}<small>Ganarías {deDiez(p)}.</small></p><button aria-label="Ocultar los consejos" onClick={cambia}>✕</button></div>
}

// Para jugar unos al lado de otros: tus cartas boca abajo, y solo se ven mientras mantienes el dedo encima. Se recuerda en este móvil
function useTapadas(mano) {
  const [on, setOn] = useState(() => { try { return localStorage.tp_tapadas === 'si' } catch { return false } }), [viendo, setViendo] = useState(null) // la mano que se está mirando: con la siguiente vuelven a taparse solas
  useEffect(() => {
    if (viendo == null) return
    const f = () => setViendo(null)
    window.addEventListener('blur', f); document.addEventListener('visibilitychange', f)
    return () => { window.removeEventListener('blur', f); document.removeEventListener('visibilitychange', f) }
  }, [viendo])
  const cambia = () => { sfx.tap(); setViendo(null); setOn(!on); try { localStorage.tp_tapadas = on ? 'no' : 'si' } catch { /* sin memoria, vale para esta vez */ } }
  const suelta = () => setViendo(null)
  const dedo = { onPointerDown: (e) => { try { e.currentTarget.setPointerCapture(e.pointerId) } catch { /* ya se ha levantado */ } setViendo(mano) }, onPointerUp: suelta, onPointerCancel: suelta, onLostPointerCapture: suelta, onContextMenu: (e) => e.preventDefault() }
  return { on, viendo: viendo != null && viendo === mano, cambia, dedo }
}
const Ojo = ({ no }) => <svg viewBox="0 0 24 24" width="25" height="25" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 12c2.6-4.6 6-7 10-7s7.4 2.4 10 7c-2.6 4.6-6 7-10 7s-7.4-2.4-10-7z" /><circle cx="12" cy="12" r="3.2" />{no && <path d="M4 3.5 20 20.5" />}</svg>

// Quién suele ganar: lo que se ha llevado o dejado cada uno desde el primer día. Se mira al entrar en la sala y al salir de una mesa
function Marca({ A, me, d, en }) {
  const [g, setG] = useState(null), [todos, setTodos] = useState(false)
  useEffect(() => { if (!en) A.pokerMarca().then(setG).catch(() => {}) }, [A, en])
  if (!g?.length) return null
  const N = (id) => (id === me.id ? 'Tú' : corto(quien(d, id).name)), mas = (k) => g.reduce((a, x) => ((x[k] || 0) > (a[k] || 0) ? x : a)), bote = mas('bote'), farol = mas('faroles'), gana = mas('ganadas')
  const hitos = [bote.bote > 0 && ['💰', 'Mejor mano', N(bote.id), firma(bote.bote)], gana.ganadas > 0 && ['🏆', 'Más manos ganadas', N(gana.id), gana.ganadas], farol.faroles > 0 && ['🤥', 'Más faroles', N(farol.id), farol.faroles]].filter(Boolean)
  const lista = g.map((x) => ({ ...x, pos: 1 + g.filter((y) => y.neto > x.neto).length })), ve = todos ? lista : lista.filter((x, i) => i < 5 || x.id === me.id)
  return (
    <div className="panel pk-marca">
      <h3>Quién gana al póker</h3>
      {hitos.length > 0 && <div className="pk-hitos">{hitos.map(([i, t, q, n]) => <div key={t}><i>{i}</i><small>{t}</small><b>{q}</b><em>{n}</em></div>)}</div>}
      <ol>{ve.map((x) => { const p = quien(d, x.id); return <li key={x.id} className={x.id === me.id ? 'yo' : ''}><span>{x.pos}</span><Avatar name={p.name} emoji={p.emoji} size={32} /><b>{N(x.id)}{x.hoy !== 0 && <small>Hoy {firma(x.hoy)}</small>}</b><em className={x.neto > 0 ? 'mas' : x.neto < 0 ? 'menos' : ''}>{firma(x.neto)}</em></li> })}</ol>
      {lista.length > ve.length || todos ? <button className="pk-todos" onClick={() => { sfx.tap(); setTodos(!todos) }}>{todos ? 'Ver menos' : 'Ver a todos'}</button> : null}
    </div>
  )
}

const Chuleta = ({ gran, vota }) => (
  <>
    <div className="panel rules">
      <h3>¿Cómo se juega?</h3>
      <p>Cada persona recibe dos cartas que solo ve ella. En la mesa van saliendo cinco para todos: primero tres, luego una y luego otra.</p>
      <p>Gana la mejor mano de cinco cartas, juntando las tuyas con las de la mesa. En cada ronda puedes pasar, igualar, subir o retirarte.</p>
      <p>Hay 30 segundos por turno. Si se te pasan dos, te levantas y tus piñitas vuelven a tu saldo.</p>
      <p>Antes de que te toque puedes dejar tu jugada hecha. Vale solo para ese turno, y se borra si alguien sube o sale otra carta.</p>
      <p>Si estás aprendiendo, empieza por la Mesa L: no hay reloj y te dice qué haría un buen jugador.</p>
      {gran && <p>En la {gran.name} son {gran.secs} segundos por turno y te levantas a la tercera.{gran.tope && ` Las ciegas empiezan bajas y van subiendo mientras se juega, hasta ${gran.tope[0]} y ${gran.tope[1]}.`}</p>}
      {vota && <p>Cada {vota > 1 ? `${vota} manos` : 'mano'}, la mesa vota si sube la ciega. Hace falta más de la mitad, y puede subir dos veces como mucho.</p>}
      <p>Al acabar una mano puedes enseñar tus cartas, por si has colado un farol.</p>
      <p>Con 💬 puedes hablar, poner caras y pegar gritos: si alguien aúlla, súmate a la manada. Y si tocas a alguien de la mesa, le puedes tirar algo o decirle algo.</p>
    </div>
    <div className="panel"><h3>De la mejor a la peor</h3>{MANOS.map(([n, t, c]) => <div key={n} className="pk-mano"><span><b>{n}</b><small>{t}</small></span><i>{c.map((x) => <Carta key={x} c={x} />)}</i></div>)}</div>
  </>
)

// Sitios alrededor de la mesa en % [persona, su apuesta]; el 0 es el de abajo, el mío, y se sigue hacia la izquierda
const SITIOS = [[[50, 89], [50, 80]], [[14, 85], [34, 82]], [[11, 57], [29, 63]], [[15, 18], [35, 21]], [[50, 10], [50, 24]], [[85, 18], [65, 21]], [[89, 57], [71, 63]], [[86, 85], [66, 82]]]

// Los 14 de la mesa grande: el mío abajo, cuatro por cada lado y cinco arriba. Las apuestas dejan libre el centro
const SITIOS14 = [[[50, 89], [50, 80]], [[9, 91], [23, 88]], [[9, 71], [23, 73]], [[9, 51], [22, 60]], [[9, 31], [22, 31]], [[10, 9], [22, 21]], [[30, 9], [36, 21]], [[50, 9], [50, 21]], [[70, 9], [64, 21]], [[90, 9], [78, 21]], [[91, 31], [78, 31]], [[91, 51], [78, 60]], [[91, 71], [77, 73]], [[91, 91], [77, 88]]]

// Con crupier, el sitio de arriba es suyo y los demás se corren un poco
const SITIOS_C = [[[50, 89], [50, 80]], [[14, 87], [34, 82]], [[11, 63], [29, 63]], [[11, 28], [26, 33]], [[25, 9], [28, 22]], [[75, 9], [72, 22]], [[89, 28], [74, 33]], [[89, 66], [71, 65]]]
const SITIOS14_C = [[[50, 89], [50, 80]], [[9, 92], [23, 89]], [[9, 76], [23, 74]], [[9, 60], [22, 60]], [[9, 44], [22, 36]], [[9, 28], [22, 28]], [[10, 9], [15, 19]], [[30, 9], [31, 20]], [[70, 9], [69, 20]], [[90, 9], [85, 19]], [[91, 29], [78, 32]], [[91, 50], [78, 60]], [[91, 71], [77, 73]], [[91, 92], [77, 89]]]
const MAZO = [50, 15] // de dónde salen las cartas cuando reparte el crupier

// Lo que se ve en las cartas que acaban de salir a la mesa
const asoma = (b, n) => { const v = b.map((c) => c % 13), s = b.map((c) => (c / 13) | 0), ult = v.slice(n); return s.some((x) => s.filter((y) => y === x).length === 3 && s.slice(n).includes(x)) ? 'color' : ult.some((x) => v.filter((y) => y === x).length === 2) ? 'pareja' : ult.includes(12) ? 'as' : null }
const PREMIO = ['minima', , , , 'escalera', 'palo', 'full', 'poker', 'real'] // según con qué mano se gane; con las demás, lo normal

// El crupier: mira a quien le toca, parpadea, reacciona a lo que va pasando y suelta una frase. En los tiempos muertos, siempre la misma, y a repartir
function Crupier({ t, fin, ganan, nombre, mira }) {
  const [f, setF] = useState(null), [ojos, setOjos] = useState(false), hasta = useRef(0), desde = useRef(0), cola = useRef(), antes = useRef(null), racha = useRef({}), show = t.stage === 'show', last = show ? t.last : null
  // Cada frase dura lo que se tarda en leerla. Con espera, solo habla si está callado; si no, deja al menos tres segundos y medio a la anterior
  const suelta = (x, k, { ms, espera } = {}) => {
    const ya = Date.now(), falta = desde.current + 3500 - ya
    if (!x || (espera && ya < hasta.current)) return
    const pon = () => { desde.current = Date.now(); hasta.current = desde.current + (ms || 3800 + x.txt.length * 45); setF({ ...x, k }) }
    clearTimeout(cola.current)
    if (falta > 0) cola.current = setTimeout(pon, falta); else pon()
  }
  useEffect(() => () => clearTimeout(cola.current), [])
  const dice = (que, semilla, n, op) => suelta(frase(que, semilla, ...[].concat(n)), `${que}${semilla}`, op)
  // De vez en cuando se mete con quien está sentado, o pica a dos
  const pica = (h, op) => suelta(pulla(h, ahora.current.filter((s) => s.id).map((s) => ({ n: nombre(s), fichas: s.stack + s.bet }))), `pulla${h}`, { espera: true, ...op }), ahora = useRef(t.seats)
  ahora.current = t.stage === 'wait' ? t.seats : t.seats.filter((s) => s.status !== 'out')
  useEffect(() => { if (!f) return; const i = setTimeout(() => setF(null), Math.max(0, hasta.current - Date.now())); return () => clearTimeout(i) }, [f])
  useEffect(() => { let j; const i = setInterval(() => { setOjos(true); j = setTimeout(() => setOjos(false), 150) }, 3700); return () => { clearInterval(i); clearTimeout(j) } }, [])
  useEffect(() => {
    const p = antes.current; antes.current = t
    if (!p) return void (t.stage !== 'wait' && dice('saludo', t.hand))
    const misma = t.hand === p.hand, todo = t.seats.find((s) => s.status === 'allin' && p.seats.some((x) => x.id === s.id && x.status === 'in')), sale = misma && t.board.length > p.board.length && !show
    const sube = misma && t.stage === p.stage && t.cur - p.cur >= 6 * t.bb && t.seats.find((s) => s.bet === t.cur), vuela = t.seats.find((s) => s.tiro && s.tiro.n !== p.seats.find((x) => x.id === s.id)?.tiro?.n)
    if (t.bb > p.bb) dice('suben', t.hand)
    else if (todo && misma) dice('todo', t.hand + todo.seat, nombre(todo))
    else if (sube) dice('sube', t.hand + sube.seat, nombre(sube))
    else if (sale) { const q = asoma(t.board, p.board.length), h = t.hand + t.board.length; if (q && h % 2) dice(q, h >> 1, '', { espera: true }); else if (h % 2 === 0) dice('mesa', t.hand * 5 + t.board.length, '', { espera: true }) }
    else if (t.seats.some((s) => s.say === '¡AUUUUUH!' && p.seats.some((x) => x.id === s.id && x.say !== s.say))) dice('lobos', t.hand, '', { espera: true })
    else if (vuela) dice('tiran', vuela.tiro.n + t.hand, '', { espera: true })
    const ens = Object.entries((show && t.last.ensena) || {}).find(([k]) => !p.last?.ensena?.[k])
    if (ens && t.last.solo && t.last.seats.some((x) => x.seat === +ens[0] && x.win > 0) && esFarol(ens[1].cards, t.last.board)) dice('farol', t.hand, nombre(ens[1]))
  }, [t])
  // Al acabar la mano comenta quién gana y con qué; justo antes de repartir, los morenos
  useEffect(() => {
    if (!fin) return
    const pelado = !last.solo && last.seats.find((x) => x.net < 0 && t.seats.some((s) => s.id === x.id && s.stack === 0)), g = ganan[0], h = last.hand, ts = []
    const que = g && !last.solo && PREMIO[Math.floor(rango([...g.cards, ...last.board]) / 1e6)]
    racha.current = { id: ganan.length === 1 ? g.id : 0, n: ganan.length === 1 && racha.current.id === g.id ? racha.current.n + 1 : 1 }
    const pierde = ganan.length === 1 && !last.solo && last.seats.reduce((a, x) => (x.net < a.net ? x : a)), pica2 = pierde && h % 2 === 0 && pierde.net <= -12 * t.bb
    if (ganan.length > 1) dice('empate', h)
    else if (que) dice(que, h, nombre(g))
    else if (pica2) dice('venganza', h >> 1, [nombre(g), nombre(pierde), -pierde.net])
    else if (pelado && h % 2) dice('pelado', h >> 1, nombre(pelado))
    else if (g && racha.current.n > 2) dice('racha', h, nombre(g))
    else if (g) dice(last.solo ? 'solo' : 'gana', h, nombre(g))
    ts.push(setTimeout(() => dice('tramais', h, '', { ms: 4200 }), Math.max(1500, t.next * 1000 - 2300)))
    return () => ts.forEach(clearTimeout)
  }, [fin, last?.hand])
  // Alguien se lo piensa demasiado: primero mira el reloj y, si sigue, se duerme
  const turno = t.seats.find((s) => s.seat === t.turn)
  useEffect(() => {
    if (!turno || show) return
    const ts = [['lento', 0.45], ['dormido', 0.78]].map(([q, x]) => { const queda = t.left - t.secs * (1 - x); return queda > 0 && setTimeout(() => dice(q, t.hand + turno.seat, nombre(turno)), queda * 1000) })
    return () => ts.forEach(clearTimeout)
  }, [t.hand, t.stage, t.turn, t.cur])
  // Recién repartidas las cartas, a veces toca pulla: una de cada dos manos, o dos de cada tres si hay mucha gente, que duran más
  const pre = t.stage === 'pre'
  useEffect(() => { if (!pre || (t.seats.length > 6 ? t.hand % 3 === 0 : t.hand % 2)) return; const i = setTimeout(() => pica(t.hand), 2700); return () => clearTimeout(i) }, [t.hand, pre])
  // Sin partida: espera, y va soltando cosas
  useEffect(() => {
    if (t.stage !== 'wait') return
    let n = 0
    const habla = () => { if (n % 4 === 3) pica(n, { espera: false }); else dice(n % 2 ? 'espera' : 'tramais', n >> 1, '', { ms: 6000 }); n++ }, a = setTimeout(habla, 900), i = setInterval(habla, 9000)
    return () => { clearTimeout(a); clearInterval(i) }
  }, [t.stage === 'wait'])
  const x = turno && !show ? mira(turno.seat) : 50, quieta = !f || f.cara === 'normal', cara = quieta ? (ojos ? 'pestaneo' : x < 38 ? 'izq' : x > 62 ? 'der' : 'normal') : f.cara
  return (
    <div className="pk-crupier">
      <span key={f?.m || f?.p ? `m${f.k}` : 'x'} className={f?.m ? `dp-${f.m}` : f?.p ? 'dp-pinta' : ''}><img key={pre ? t.hand : 'x'} className={pre ? 'reparte' : ''} src={crupierSrc(cara, f?.p, f?.g || '')} alt="El crupier" draggable={false} /></span>
      {f && <p key={f.k}>{f.txt}</p>}
    </div>
  )
}

// Las dos pestañas de lo que se puede decir o tirar
const Hojas = ({ txt, hoja, pon }) => <div className="pk-hojas" role="tablist">{txt.map((x, i) => <button key={i} role="tab" aria-selected={hoja === i} className={hoja === i ? 'on' : ''} onClick={() => { sfx.tap(); pon(i) }}>{x}</button>)}</div>

const palo = (cs) => { const n = [0, 0, 0, 0]; cs.forEach((c) => n[(c / 13) | 0]++); return n.indexOf(Math.max(...n)) }

// El montón de piñitas del bote, más alto cuantas más ciegas haya dentro
const Pila = ({ n }) => <span className="pk-pila" aria-hidden="true">{Array.from({ length: Math.min(3, Math.ceil(n / 12)) }, (_, i) => <i key={i}>{Array.from({ length: Math.min(6, Math.ceil((n - i * 12) / 2)) }, (_, j) => <img key={j} src={PINITA} alt="" style={{ bottom: j * 3 }} />)}</i>)}</span>
const Va = ({ n }) => <strong key={n} className={`pk-va ${n >= 60 ? 'bien' : n <= 25 ? 'mal' : ''}`}>{n} %</strong>

function Reloj({ left, de }) {
  const [desde] = useState(left)
  return <svg className={`pk-reloj ${desde < 9 ? 'ya' : ''}`} viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="27" style={{ animationDuration: `${de}s`, animationDelay: `${Math.min(de, desde) - de}s` }} /></svg>
}

// Mi tiempo: una barra encima de los botones y, en los últimos segundos, el número en grande y un latido
export function MiReloj({ left, de }) {
  const [desde] = useState(() => ({ left: Math.min(de, left), at: Date.now() }))
  const [s, setS] = useState(Math.ceil(desde.left))
  useEffect(() => { const i = setInterval(() => setS(Math.max(0, Math.ceil(desde.left - (Date.now() - desde.at) / 1000))), 200); return () => clearInterval(i) }, [])
  useEffect(() => { if (s > 0 && s <= 6) fanfarria.latido(s) }, [s])
  return <><div className="pk-barra" aria-hidden="true"><i style={{ animationDuration: `${de}s`, animationDelay: `${desde.left - de}s` }} /></div>{s > 0 && s <= 6 && <b key={s} className="pk-cuenta" aria-hidden="true">{s}</b>}</>
}

// Cada pocas manos, la mesa decide si sube la ciega. Dura dos manos; mientras me toca jugar, se aparta
function Votar({ v, vota }) {
  const [mio, setMio] = useState(v.mio), faltan = Math.floor(v.de / 2) + 1 - v.si
  useEffect(() => { setMio(v.mio) }, [v.mio])
  return (
    <div className="pk-votar" role="group" aria-label="Votación de la ciega">
      <b>¿Ciega a {v.sb} y {v.bb}?</b>
      {vota && <span>{[[true, 'Sí'], [false, 'No']].map(([si, txt]) => <button key={txt} className={mio === si ? 'on' : ''} aria-pressed={mio === si} onClick={() => { setMio(si); vota(si) }}>{txt}</button>)}</span>}
      <small>{faltan > 0 ? `${v.si} a favor, ${faltan === 1 ? 'falta 1' : `faltan ${faltan}`}` : 'Sube en la próxima mano'}</small>
    </div>
  )
}

// El tapete de la mesa. Quien se ha comprado el suyo lo ve siempre, y los demás cuando reparte
export function Tapete({ de, siempre, gran, noche }) {
  const suyo = useLook(de)?.tapete || siempre
  if (gran && !(de && suyo)) return <div className="pk-ovalo gran"><span><img src={PINITA} alt="" /><b>Team Piñita</b></span></div>
  if (noche && !(de && suyo)) return <div className="pk-ovalo noche" />
  return <div className={`pk-ovalo ${de && suyo ? 'suyo' : ''}`}>{de && suyo && <span>{faceSrc(de) && <img src={faceSrc(de, 'happy')} alt="" />}<b>Mesa de {corto(de)}</b></span>}</div>
}

// Cada cuánto se mira la mesa. En la grande somos muchos: más a menudo solo si soy el siguiente
function cadaCuanto(t, id) {
  if (t.libre) return 350 // contra los elfos no se pregunta a nadie: las fotos ya están en el móvil
  const yo = t.seats.find((s) => s.id === id), grande = t.cap > 8
  if (!yo) return grande ? 3000 : 2200
  if (t.stage === 'wait') return 2500 // esperando a que se siente alguien
  if (!grande) return 1300
  const sig = t.seats.filter((s) => s.status === 'in' && s.seat !== t.turn).sort((a, b) => ((a.seat - t.turn + 99) % 100) - ((b.seat - t.turn + 99) % 100))[0]
  return t.turn && sig === yo ? 1200 : 2000
}

function Mesa({ A, me, d, id, reload, onClose }) {
  const [t, setT] = useState(null)
  const [mal, setMal] = useState(0) // peticiones seguidas sin respuesta
  const [vis, setVis] = useState({}) // cartas de la mesa ya destapadas al final de la mano
  const [sube, setSube] = useState(null)
  const [abre, setAbre] = useState(null) // gestos | ayuda
  const [busy, setBusy] = useState(false)
  const [recarga, setRecarga] = useState(50)
  const [dejado, setDejado] = useState(null) // la jugada que he dejado hecha: { que: 'paso' | 'sigo', vale }
  const [blanco, setBlanco] = useState(null) // a quién le voy a tirar o decir algo
  const [hoja, setHoja] = useState(0) // en esos dos menús, la pestaña abierta
  const dicha = useRef({ at: 0 }) // lo último que he dicho
  const seq = useRef(0), timer = useRef(), alive = useRef(true), sentado = useRef(false), ritmo = useRef(1300), saliendo = useRef(false), capa = useRef(null), tapete = useRef(null)

  const pull = useCallback(async () => {
    clearTimeout(timer.current)
    const n = ++seq.current
    if (document.visibilityState === 'visible') {
      try { const x = await A.poker(id); if (!alive.current || n !== seq.current) return; setT(x); setMal(0); ritmo.current = cadaCuanto(x, me.id) } catch { if (!alive.current || n !== seq.current) return; setMal((m) => m + 1) }
    }
    clearTimeout(timer.current); timer.current = setTimeout(pull, ritmo.current)
  }, [A, id])
  useEffect(() => {
    alive.current = true; pull()
    const back = () => document.visibilityState === 'visible' && pull()
    document.addEventListener('visibilitychange', back)
    return () => { alive.current = false; clearTimeout(timer.current); document.removeEventListener('visibilitychange', back) }
  }, [pull])

  // La jugada hecha vale para un turno: se borra si sale otra carta y, si era para seguir, si alguien sube
  const clave = (que) => `${t.hand}-${t.stage}${que === 'sigo' ? `-${t.cur}` : ''}`
  const yo = t?.seats.find((s) => s.id === me.id), show = t?.stage === 'show', last = show ? t.last : null, leToca = !!yo && t.turn === yo.seat && !show, sirve = !!dejado && !!t && dejado.vale === clave(dejado.que), solo = leToca && sirve, toca = leToca && !solo
  useWakeLock(!!yo)
  const cap = t?.cap || 8, grande = cap > 8, segs = t?.secs || 30, crupier = CON_CRUPIER.includes(t?.id), sitios = crupier ? (grande ? SITIOS14_C : SITIOS_C) : grande ? SITIOS14 : SITIOS
  const base = yo?.seat || 1, donde = (seat) => { const r = (seat - base + cap) % cap; return { cara: yo && r === 0 ? [50, 103] : sitios[r][0], apuesta: sitios[r][1] } }
  const deMesa = !crupier ? 'royal' : grande ? 'gran' : 'dorada', baraja = useBaraja(useLook(me.name)?.baraja, deMesa)
  const fx = usePokerFx(t, { dorso: dorsoSrc(baraja), capa, tapete, sitio: donde, meId: me.id, nombre: (s) => corto(quien(d, s.id).name), alfombra: (s) => !!lookDe(quien(d, s.id).name)?.entrada, ...(crupier && { mazo: MAZO }) })
  useEffect(() => {
    if (!t) return
    if (sentado.current && !yo && !saliendo.current) notify('Te has levantado de la mesa por no contestar. Tus piñitas han vuelto a tu saldo.')
    sentado.current = !!yo
  }, [!!t, !!yo])
  useEffect(() => { setAbre((a) => (a === 'recarga' ? null : a)) }, [t?.hand])
  useEffect(() => { setSube(null); if (toca) { son.turno(); navigator.vibrate?.([70, 50, 110]) } }, [toca, t?.hand, t?.stage])

  const tapo = useTapadas(t?.hand)
  // Si van todos con todo, las cartas que faltan salen de una en una antes de decir quién gana
  const pasos = last ? [0, 3, 4, 5].slice(-(last.seguidas + 1)) : [], n = !t ? 0 : !last ? t.board.length : !last.seguidas ? last.board.length : vis.hand === last.hand ? vis.n : pasos[0]
  const mesa = (last ? last.board : t?.board || []).slice(0, n), fin = !!last && (last.seguidas ? vis.hand === last.hand && !!vis.ya : true), vistas = !last?.seguidas || fin ? n : vis.hand === last.hand ? vis.ve : pasos[0] // las que ya se han dado la vuelta: hasta entonces no se canta nada
  useEffect(() => {
    if (!last?.seguidas) return
    const ts = pasos.map((x, i) => setTimeout(() => setVis({ hand: last.hand, n: x, ve: pasos[Math.max(0, i - 1)] }), i * 1300 + (i === pasos.length - 1 ? 300 : 0)))
    pasos.slice(1, -1).forEach((x, i) => ts.push(setTimeout(() => setVis({ hand: last.hand, n: x, ve: x }), (i + 1) * 1300 + 800)))
    ts.push(setTimeout(() => setVis({ hand: last.hand, n: 5, ve: 5, ya: true }), last.seguidas * 1300 + 1450))
    return () => ts.forEach(clearTimeout)
  }, [last?.hand])
  useEffect(() => { if (n) sfx.flip() }, [n, t?.hand])
  const deUno = (s) => last?.seats.find((x) => x.seat === s.seat && x.id === s.id)
  const top = fin && !last.solo ? Math.max(...last.seats.filter((x) => x.cards).map((x) => rango([...x.cards, ...last.board]))) : 0
  const ganan = !fin ? [] : last.solo ? last.seats.filter((x) => x.win) : last.seats.filter((x) => x.cards && rango([...x.cards, ...last.board]) === top)
  const buenas = ganan.length && !last.solo ? ganan.flatMap((x) => cinco([...x.cards, ...last.board])) : null
  const escalera = !!buenas && [4, 8].includes(Math.floor(top / 1e6))
  const gano = fin && last.seats.find((x) => x.id === me.id)?.net > 0
  useEffect(() => { if (gano) fanfarria.tachan(last.seats.find((x) => x.id === me.id).net >= 20 * t.bb) }, [gano])
  // Con todo dentro y las cartas boca arriba ya no decide nadie: se ve, para todos, cuánto le toca ganar a cada uno
  const tapadas = !!last?.seguidas && !fin
  const van = useMemo(() => {
    if (!tapadas) return null
    const v = last.seats.filter((x) => x.cards), p = probabilidades(v.map((x) => x.cards), last.board.slice(0, vistas))
    return Object.fromEntries(v.map((x, i) => [x.seat, p[i]]))
  }, [tapadas, last?.hand, vistas])
  const peor = useRef({}) // lo más bajo que ha llegado a ir cada uno en esta mano
  if (van && peor.current.hand !== last.hand) peor.current = { hand: last.hand }
  if (van) for (const k in van) peor.current[k] = Math.min(peor.current[k] ?? 100, van[k])

  // El bote vuela a quien gana; si la mano es buena, se canta en grande
  useEffect(() => {
    if (!fin) return
    ganan.forEach((g, i) => fx.fichas(last.seats.find((x) => x.seat === g.seat).win || 1, [50, 32], donde(g.seat).cara, { max: 10, arco: 40, ms: 650, delay: 250 + i * 150 }))
    const r = Math.floor(top / 1e6), puso = last.seats.map((x) => (x.win || 0) - x.net).sort((a, b) => b - a), bote = puso.reduce((a, x) => a + Math.min(x, puso[1] || 0), 0) /* sin lo que nadie llegó a igualar */, g = ganan[0], ts = [], en = (ms, f) => ts.push(setTimeout(f, ms)), nombre = g && corto(quien(d, g.id).name)
    let luego = 0
    if (r >= 3) {
      fx.cartel(`¡${MANOS[8 - r][0]}!`, 'mano', 2100); luego = 2000
      if (r === 4 || r === 8) [0, 1, 2, 3, 4].forEach((i) => en(150 + i * 130, () => son.pasada(i)))
      if (r === 5 || r === 8) fx.lluvia([paloSrc(palo(buenas))], r === 8 ? 40 : 26)
      if (r === 6) fx.lluvia([PINITA], 26)
      if (r >= 7) { fx.destello('#fff8d8', r === 8 ? 5 : 3); fx.tiembla(); son.trueno() }
      if (r === 8) en(1200, () => fx.lluvia([PINITA, paloSrc(palo(buenas))], 44))
    }
    // Ganar cuando casi no había manera, o llevarse un bote de los gordos
    if (g && !last.solo && ganan.length === 1 && last.seguidas && peor.current.hand === last.hand && peor.current[g.seat] <= 20) { const p = peor.current[g.seat]; en(luego, () => { fx.cartel(g.id === me.id ? `¡Remontada! Ibas al ${p} %` : `¡Remontada de ${nombre}! Iba al ${p} %`, 'gala', 2400); fanfarria.tachan(true) }); luego += 2300 }
    if (bote >= 40 * t.bb) en(luego, () => { fx.cartel(`¡Botazo de ${bote}!`, 'mano', 2000); fx.lluvia([PINITA], 34); son.ficha(1) })
    // A quien se queda a cero, se le nota
    if (!last.solo) en(700, () => last.seats.forEach((x) => { if (x.net < 0 && t.seats.find((s) => s.seat === x.seat && s.id === x.id)?.stack === 0) fx.flota('Desplumado', 'no', x.id === me.id ? [50, 84] : donde(x.seat).cara) }))
    return () => ts.forEach(clearTimeout)
  }, [fin, last?.hand])
  useEffect(() => { if (last?.seguidas && !fin) suspense() }, [n, fin, last?.hand])

  // Si lo había dejado dicho, se juega solo en cuanto me toca
  useEffect(() => {
    if (!solo) return
    A.pokerAct(t.hand, dejado.que === 'sigo' ? (yo.bet < t.cur ? 'call' : 'check') : yo.bet < t.cur ? 'fold' : 'check').catch(() => {}).finally(() => { if (alive.current) { setDejado(null); pull() } })
  }, [solo])

  if (!t) return <div className="pk-show"><p className="cs-ask">{mal > 2 ? 'No hay conexión con la mesa…' : 'Sentándote a la mesa…'}</p><button className="btn small" onClick={onClose}>Salir</button></div>

  const pide = yo ? Math.min(yo.stack, Math.max(0, t.cur - yo.bet)) : 0, tope = yo ? yo.bet + yo.stack : 0, min = Math.min(t.min, tope), rivales = t.seats.some((s) => s.id !== me.id && s.status === 'in')
  const quieto = !yo || !viva(yo) || ['wait', 'show'].includes(t.stage), cartas = yo?.cards
  const N = (s) => corto(quien(d, s.id).name), reparte = t.seats.find((s) => s.seat === t.button), turno = t.seats.find((s) => s.seat === t.turn)
  async function hace(f) { if (busy) return; setBusy(true); try { await f() } catch (e) { notify(e.message) } if (alive.current) { setSube(null); await pull(); if (alive.current) setBusy(false) } } // los botones no vuelven hasta ver la mesa ya cambiada
  // Hablar no bloquea los botones de jugar
  const di = (x) => { if (Date.now() - dicha.current.at < 1200) return; dicha.current = { x, at: Date.now() }; sfx.tap(); setAbre(null); A.pokerSay(x).then(pull).catch((e) => notify(e.message)) }
  const aQuienVa = blanco != null && t.seats.some((s) => s.seat === blanco) && N(t.seats.find((s) => s.seat === blanco))
  const grito = yo && A.pokerSay && !yo.say && t.seats.find((s) => s.id !== me.id && GRITOS[s.say])?.say, coro = grito && !(dicha.current.x === grito && Date.now() - dicha.current.at < 15000) ? grito : null // para sumarse al de otro
  const juega = (act, to) => { sfx.tap(); return hace(() => A.pokerAct(t.hand, act, to)) }
  async function salir() {
    if (!yo) return onClose()
    if (!quieto && yo.status === 'in' && !(await ask('Si te levantas ahora, te retiras de esta mano.', { ok: 'Levantarme', cancel: 'Seguir' }))) return
    if (yo.status === 'allin' && !['wait', 'show'].includes(t.stage)) return notify('Vas con todo: espera a que acabe la mano.')
    saliendo.current = true
    try { await A.pokerLeave() } catch (e) { saliendo.current = false; return notify(e.message) }
    const net = yo.stack - yo.buyin
    onClose(); notify(t.libre ? `Te levantas. Hoy llevas ${firma(A.hoy() || 0)} piñitas con los elfos.` : `Te levantas con ${yo.stack} piñitas${net ? ` (${net > 0 ? 'ganas' : 'pierdes'} ${Math.abs(net)})` : ', igual que viniste'}.`)
  }
  const desde = t.desde || 20, falta = yo && quieto && (yo.stack < (t.libre ? 2 : desde) || abre === 'recarga'), corta = yo && quieto && !falta && yo.stack < 10 * t.bb && t.saldo > 0, maxRec = Math.min((t.hasta || 200) - (yo?.stack || 0), t.saldo || 0), rec = Math.min(recarga, maxRec)
  const mostradas = (seat) => last?.ensena?.[seat]?.cards, ensenable = show && fin && yo?.cards && !deUno(yo)?.cards && !mostradas(yo.seat) && A.pokerEnsena
  // Tapadas de verdad: ni las cartas ni la jugada. Cuando ya las ve toda la mesa no hay nada que esconder
  const ocultas = tapo.on && !!cartas && !deUno(yo)?.cards && !mostradas(yo.seat), tapada = ocultas && !tapo.viendo
  const dicho = fin ? (last.solo ? `${ganan[0]?.id === me.id ? 'Te llevas' : `${N(ganan[0])} se lleva`} el bote` : `${ganan.length > 1 ? `Empatan ${ganan.map(N).join(' y ')}` : ganan[0].id === me.id ? '¡Ganas!' : `Gana ${N(ganan[0])}`}: ${nombreMano([...ganan[0].cards, ...last.board]).replace(/^\S/, (x) => x.toLowerCase())}`)
    : show ? '¡Todas las fichas dentro!' : t.stage === 'wait' ? (t.seats.length < 2 ? 'Esperando a que se siente alguien más' : 'Esperando fichas') : ''
  const aviso = !yo ? 'Estás mirando la partida' : yo.leaving ? 'Te levantas al acabar la mano' : t.stage === 'wait' ? 'La mano empieza cuando haya dos con fichas' : show ? (t.next > 1 ? 'Siguiente mano en unos segundos' : 'Repartiendo…') : yo.status === 'out' ? 'Entras en la siguiente mano' : yo.status === 'fold' ? 'Te has retirado de esta mano' : yo.status === 'allin' ? 'Vas con todo. A ver qué sale…' : turno ? `Le toca a ${N(turno)}` : ''
  return (
    <Baraja.Provider value={baraja}><div className="pk-show" role="dialog" aria-modal="true">
      <div className="pk-top"><button onClick={salir}>{yo ? 'Levantarme' : 'Salir'}</button><span><b>{t.name}</b><small>{mal > 2 ? 'Sin conexión, reintentando…' : t.libre ? t.prestado ? `${t.prestado} de tus fichas son de la casa` : `Hoy llevas ${firma(t.hoy || 0)}, tope ${t.tope}` : t.sube ? `Ciegas ${t.sb}/${t.bb}, en ${Math.max(1, Math.ceil(t.sube.en / 60))} min ${t.sube.sb}/${t.sube.bb}` : `Ciegas de ${t.sb} y ${t.bb}${t.vota ? ', a votación' : ''}`}</small></span><BotonBaraja A={A} me={me} d={d} reload={reload} mesa={deMesa} /><button aria-label="Qué gana a qué" onClick={() => setAbre('ayuda')}>?</button></div>
      <div ref={tapete} className={`pk-tapete ${last && !fin ? 'tenso' : ''} ${tapadas || (!show && t.seats.some((s) => s.status === 'allin')) ? 'pk-arde' : ''} ${grande ? 'gran' : ''} ${crupier ? 'concrupier' : ''}`}>
        <Tapete de={lookDe(me.name)?.tapete && yo ? me.name : reparte && quien(d, reparte.id).name} gran={grande} noche={crupier && !grande} />
        {crupier && <Crupier t={t} fin={fin} ganan={ganan} nombre={(s) => corto(quien(d, s.id).name)} mira={(seat) => donde(seat).cara[0]} />}
        {turno && !show && <div className={`pk-foco ${toca ? 'mio' : ''}`} style={{ left: `${donde(turno.seat).cara[0]}%`, top: `${donde(turno.seat).cara[1]}%` }} />}
        <div className="pk-centro">
          <div className="pk-bote">{t.pot > 0 && !fin && <><small>Bote</small><span key={t.pot} className="pk-bump"><Pin n={t.pot} /></span><Pila n={t.pot / t.bb} /></>}</div>
          <div className="pk-board">{[0, 1, 2, 3, 4].map((i) => (mesa[i] == null ? (tapadas && i < (pasos.find((x) => x > n) || 0) ? <span key={i} className="pk-v espera"><Carta /></span> : <i key={i} />) : <Volteo key={`${t.hand}-${i}`} c={mesa[i]} i={i < 3 ? i : 0} lenta={!!last?.seguidas && i === 4} cls={buenas ? (buenas.includes(mesa[i]) ? `bien ${escalera ? 'ola' : ''}` : 'gris') : ''} />))}</div>
          <p className={fin ? 'fin' : ''} aria-live="polite">{dicho}</p>
        </div>
        {t.seats.map((s) => {
          const [[x, y], [bx, by]] = sitios[(s.seat - base + cap) % cap], p = quien(d, s.id), u = deUno(s), suyas = u?.cards || mostradas(s.seat), gana = fin && ganan.some((g) => g.seat === s.seat && g.id === s.id), mio = s.id === me.id
          return (
            <div key={s.seat}>
              {!mio && <div data-s={s.seat} className={`pk-sitio ${yo && A.pokerTira ? 'tocable' : ''} ${fin && !gana && s.stack === 0 ? 'seco' : ''} ${s.status === 'fold' || s.status === 'out' ? 'fuera' : ''} ${gana ? 'gana' : ''} ${t.turn === s.seat && !show ? 'turno' : ''} ${s.status === 'allin' && !fin ? 'todo' : ''}`} style={{ left: `${x}%`, top: `${y}%` }} onClick={() => { if (!yo || !A.pokerTira) return; sfx.tap(); setBlanco(s.seat); setHoja(0); setAbre('tirar') }}>
                <div className="pk-cara">
                  <Avatar name={p.name} emoji={p.emoji} size={grande ? 36 : 48} mood={gana ? 'happy' : 'idle'} />
                  {t.turn === s.seat && !show && !t.libre && <Reloj key={`${t.hand}${t.stage}${t.cur}`} left={t.left} de={segs} />}
                  {suyas ? <span className="pk-suyas ve">{suyas.map((c, i) => <Carta key={c} c={c} style={{ '--i': i }} cls={buenas && u?.cards ? (buenas.includes(c) ? 'bien' : 'gris') : ''} />)}</span> : viva(s) && <span key={t.hand} className={`pk-suyas ${x > 60 ? 'izq' : ''}`}>{[0, 1].map((i) => <Carta key={i} cls="llega" style={{ animationDelay: `${llega(t, s.seat, i)}s` }} />)}</span>}
                  {t.button === s.seat && t.stage !== 'wait' && <em className="pk-d" title="Reparte">R</em>}
                  {van?.[s.seat] != null && <Va n={van[s.seat]} />}
                </div>
                <div className={`pk-placa ${lookDe(p.name)?.entrada ? 'vip' : ''}`}><b>{corto(p.name)}</b><span>{fin && u?.cards ? MANOS[8 - u.rank][0] : s.lejos ? 'Ausente' : s.act && !show && s.act !== 'sb' && s.act !== 'bb' ? HECHO[s.act] : s.stack - (show && !fin ? u?.win || 0 : 0)}</span></div>
                {s.say && <div className={`pk-dice ${x > 60 ? 'izq' : ''} ${s.say.length < 4 ? 'emo' : ''}`}>{s.say}</div>}
              </div>}
              {s.bet > 0 && !show && <div className="pk-apuesta" style={{ left: `${bx}%`, top: `${by}%` }}><Pin n={s.bet} /></div>}
              {fin && u && u.net > 0 && <div className="pk-apuesta mas" style={{ left: `${grande ? Math.min(72, Math.max(28, bx)) : bx}%`, top: `${by}%` }}><Pin n={u.net} sign /></div>}
            </div>
          )
        })}
        {yo?.say && <div className="pk-dice yo">{yo.say}</div>}
        {coro && <button className="pk-sumate" disabled={busy} onClick={() => di(coro)}><img src={GRITOS[coro].src} alt="" />{GRITOS[coro].n} Yo también</button>}
        {toca && <div key={`${t.hand}${t.stage}${t.cur}`} className="pk-tetoca" aria-live="assertive"><b>¡Te toca!</b><small>{!pide ? 'Puedes pasar gratis' : pide === yo.stack ? 'Seguir cuesta todo lo que tienes' : `Seguir cuesta ${pide}`}</small></div>}
        {t.voto && !toca && !coro && <Votar v={t.voto} vota={yo && !yo.leaving && (yo.stack > 0 || viva(yo)) && A.pokerVota ? (si) => { sfx.tap(); A.pokerVota(si).then(pull).catch((e) => { notify(e.message); pull() }) } : null} />}
        <div ref={capa} className="pk-fx" aria-hidden="true" />
      </div>

      <div className={`pk-pie ${toca ? 'toca' : ''} ${gano ? 'gano' : ''} ${grande ? 'gran' : ''}`}>
        {toca && !t.libre && <MiReloj key={`${t.hand}${t.stage}${t.cur}`} left={t.left} de={segs} />}
        {yo && <div className={`pk-yo ${yo.status === 'fold' ? 'fuera' : ''}`}>
          <div className={`pk-dedo ${ocultas ? 'ocultas' : ''}`} {...(ocultas && tapo.dedo)}>
            <div className="pk-mias">{cartas ? cartas.map((c, i) => <Mia key={`${t.hand}-${c}`} c={c} i={i} tapada={tapada} style={buenas ? null : { animationDelay: `${llega(t, yo.seat, i)}s` }} cls={buenas && viva(yo) ? (buenas.includes(c) ? 'bien' : 'gris') : ''} />) : <><i /><i /></>}</div>
            <div className="pk-info">
              <b key={cartas ? t.hand : 0} className={cartas ? 'pk-nom' : ''} style={cartas ? { animationDelay: `${llega(t, yo.seat)}s` } : null}>{tapada ? 'Mantén el dedo para verlas' : cartas ? nombreMano([...cartas, ...mesa.slice(0, vistas)]) : 'Sin cartas'}</b>
              <span><Pin n={yo.stack - (show && !fin ? deUno(yo)?.win || 0 : 0)} />{van?.[yo.seat] != null && <Va n={van[yo.seat]} />}{t.button === yo.seat && t.stage !== 'wait' && <em className="pk-d">R</em>}{yo.act && !show && yo.act !== 'sb' && yo.act !== 'bb' && <small>{HECHO[yo.act]}</small>}</span>
            </div>
          </div>
          <div className="pk-lado">
            {A.pokerSay && <button className="pk-hablar" aria-label="Decir algo" onClick={() => { setHoja(0); setAbre(abre === 'gestos' ? null : 'gestos') }}>💬</button>}
            <button className={`pk-hablar ${tapo.on ? 'on' : ''}`} aria-label="Tapar mis cartas" aria-pressed={tapo.on} onClick={tapo.cambia}><Ojo no={tapo.on} /></button>
          </div>
        </div>}
        {abre === 'gestos' && <div className="pk-gestos">
          <div className="pk-gritos">{Object.entries(GRITOS).map(([k, x]) => <button key={k} disabled={busy} onClick={() => di(k)}><img src={x.src} alt="" />{x.n}</button>)}</div>
          <Hojas txt={['Caras', 'Frases']} hoja={hoja} pon={setHoja} />
          <div className={hoja ? 'pk-frases' : 'pk-caras'}>{(hoja ? FRASES : CARAS).map((g) => <button key={g} disabled={busy} onClick={() => di(g)}>{g}</button>)}</div>
        </div>}
        {abre === 'tirar' && aQuienVa && <div className="pk-gestos">
          <Hojas txt={[`Tirarle algo a ${aQuienVa}`, 'Decirle algo']} hoja={hoja} pon={setHoja} />
          {hoja ? <div className="pk-frases">{DIRIGIDAS.map((f) => <button key={f} disabled={busy} onClick={() => di(para(f, aQuienVa))}>{f}</button>)}</div>
            : <div className="pk-tirar">{Object.entries(TIROS).map(([k, x]) => <button key={k} disabled={busy} onClick={() => { setAbre(null); hace(() => A.pokerTira(blanco, k)) }}><img src={x.src} alt="" />{x.n}</button>)}</div>}
        </div>}
        {t.libre && cartas && viva(yo) && !show && <Consejo t={t} yo={yo} mesa={mesa} toca={toca} pide={pide} tapado={tapada} />}
        {falta ? (
          <div className="pk-rec">
            <p>{yo.stack ? `Te quedan ${yo.stack}. ` : 'Te has quedado sin fichas. '}{t.presta ? 'La casa te presta 20: si ganas, las devuelves; si no, no debes nada.' : (t.saldo || 0) + yo.stack < desde ? 'No te llega para recargar: mañana hay paga.' : '¿Recargas?'}</p>
            {t.presta && <button className="cs-go" disabled={busy} onClick={() => hace(() => A.pokerPresta())}>Jugar con 20 prestadas</button>}
            {(t.saldo || 0) + yo.stack >= desde && <><Fichas value={rec} onChange={setRecarga} max={maxRec} opts={t.libre ? FICHAS_ELFOS : desde > 20 ? [50, 100, 200] : [20, 50, 100]} /><button className="cs-go" disabled={busy || yo.stack + rec < desde} onClick={() => { setAbre(null); hace(() => A.pokerSit(id, rec)) }}>Recargar {rec}</button></>}
          </div>
        ) : toca ? (<>
          {sube != null && <div className="pk-subir">
            <div className="pk-atajos">{[['Mínimo', min], ['Medio bote', t.cur + Math.round((t.pot + pide) / 2)], ['Bote', t.cur + t.pot + pide], ['Todo', tope]].map(([l, v]) => { const x = Math.min(tope, Math.max(min, v)); return <button key={l} className={sube === x ? 'on' : ''} onClick={() => { sfx.tap(); setSube(x) }}>{l}</button> })}</div>
            {tope > min && <input type="range" min={min} max={tope} value={sube} onChange={(e) => setSube(+e.target.value)} aria-label="Cuánto" />}
          </div>}
          <div className="pk-act">
            {sube != null ? <button className="cs-go alt" onClick={() => setSube(null)}>Volver</button> : pide > 0 && <button className="cs-go no" disabled={busy} onClick={() => juega('fold')}>Retirarme</button>}
            {sube == null && <button className="cs-go alt" disabled={busy} onClick={() => juega(pide ? 'call' : 'check')}>{!pide ? 'Pasar' : pide === yo.stack ? `Todo: ${pide}` : `Igualar ${pide}`}</button>}
            {tope > t.cur && rivales && <button className="cs-go" disabled={busy} onClick={() => (sube == null ? (sfx.tap(), setSube(min)) : juega('raise', sube))}>{sube == null ? (t.cur ? 'Subir' : 'Apostar') : sube === tope ? `¡Todo! ${sube}` : `${t.cur ? 'Subir a' : 'Apostar'} ${sube}`}</button>}
          </div>
        </>) : <>
          {t.libre && show ? fin && <button className="cs-go" disabled={busy} onClick={() => { sfx.tap(); hace(() => A.pokerSigue()) }}>Siguiente mano</button> : <p className="pk-aviso">{aviso}</p>}
          {ensenable && <button className="cs-go" disabled={busy} onClick={() => hace(() => A.pokerEnsena(t.hand))}>Enseñar mis cartas</button>}
          {corta && <button className="pk-deja" onClick={() => { sfx.tap(); setAbre('recarga') }}>Recargar fichas</button>}
          {!quieto && !t.libre && yo.status === 'in' && <div className="pk-dejar"><small>{sirve ? 'Hecho. Se jugará solo cuando te toque' : 'Deja hecha tu próxima jugada'}</small><div>{[['paso', pide ? 'Retirarme' : 'Pasar o retirarme'], ['sigo', !pide ? 'Pasar' : pide === yo.stack ? `Todo: ${pide}` : `Igualar ${pide}`]].map(([que, txt]) => { const on = sirve && dejado.que === que; return <button key={que} className={`pk-deja ${on ? 'on' : ''}`} aria-pressed={on} onClick={() => { sfx.tap(); setDejado(on ? null : { que, vale: clave(que) }) }}>{on && '✓ '}{txt}</button> })}</div></div>}
        </>}
        {yo && t.stage === 'wait' && t.seats.length < 2 && (t.avisable ? <button className="cs-go" disabled={busy} onClick={() => hace(async () => { await A.pokerCall(); notify('Avisado. Le ha llegado al móvil a quien tenga los avisos puestos.') })}>Avisar al grupo</button> : <p className="pk-aviso">Ya se ha avisado al grupo hace poco.</p>)}
      </div>
      {abre === 'ayuda' && <div className="modal-bg" onClick={() => setAbre(null)}><div className="modal pk-ayuda"><h3>De la mejor a la peor</h3>{MANOS.map(([n, , c]) => <div key={n} className="pk-mano"><span><b>{n}</b></span><i>{c.map((x) => <Carta key={x} c={x} />)}</i></div>)}<button className="btn primary big">Vale</button></div></div>}
      {gano && <Confeti power={last.seats.find((x) => x.id === me.id).net >= 20 * t.bb ? 150 : 60} y={0.6} />}
    </div></Baraja.Provider>
  )
}
