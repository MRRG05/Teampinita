import { useCallback, useEffect, useRef, useState } from 'react'
import { Avatar, faceSrc } from '../caras'
import { corto, quien } from '../casino'
import Confeti from '../confeti'
import { fanfarria } from '../fanfarria'
import { sfx } from '../games/sfx'
import { lookDe, useLook } from '../looks'
import { DORSO, GESTOS, HECHO, MANOS, cartaSrc, cinco, nombreMano, rango } from '../poker'
import { PINITA } from '../tiendaArt'
import { ask, notify, useWakeLock } from '../ui'
import { Fichas } from './Casino'
import { Pin } from './CasinoHoy'
import { llega, son, suspense, usePokerFx } from './pokerFx'

export const Carta = ({ c, cls = '', style }) => <img className={`pk-c ${cls}`} style={style} src={c == null ? DORSO : cartaSrc(c)} alt="" draggable={false} />
const viva = (s) => s.status === 'in' || s.status === 'allin'

export default function Poker({ A, me, d, reload }) {
  const [mesas, setMesas] = useState(null)
  const [en, setEn] = useState(null) // mesa abierta a pantalla completa
  const [saldo, setSaldo] = useState(d.yo.saldo)
  const [sit, setSit] = useState(null)
  const [monto, setMonto] = useState(50)
  const [busy, setBusy] = useState(false)
  const load = useCallback(() => A.poker(0).then((t) => { setMesas(t.mesas); setSaldo(t.saldo) }).catch(() => {}), [A])
  useEffect(() => { if (en) return; load(); const i = setInterval(() => document.visibilityState === 'visible' && load(), 4000); return () => clearInterval(i) }, [en, load])
  const gran = mesas?.find((m) => m.cap > 8)
  const mia = mesas?.find((m) => m.gente.includes(me.id)), max = Math.min(200, saldo), bet = Math.min(monto, max)
  async function sentarme(id) {
    setBusy(true)
    try { await A.pokerSit(id, bet); sfx.star(); setSit(null); setEn(id) } catch (e) { notify(e.message); load() }
    setBusy(false)
  }
  return (
    <>
      <div className="cs-felt">
        <div className="cs-close"><b>Póker en directo</b><span>{gran ? 'Mesas de 8 y de 14' : 'Hasta 8 por mesa'}</span></div>
        {!mesas ? <p className="cs-ask">Abriendo la sala…</p> : mesas.map((m) => (
          <div key={m.id} className={`pk-mesa ${m === gran ? 'gran' : ''}`}>
            <div><b>{m.name}</b><small>{m === gran && `Aquí cabéis los ${m.cap}. `}{m.gente.length === 0 ? 'Vacía' : m.gente.length === 1 ? 'Hay 1 persona esperando' : `Hay ${m.gente.length} personas jugando`}</small></div>
            {m.gente.length > 0 && <div className="pk-gente">{m.gente.map((id) => { const p = quien(d, id); return <Avatar key={id} name={p.name} emoji={p.emoji} size={m.gente.length > 8 ? 30 : 36} /> })}</div>}
            {sit === m.id ? <>
              <p className="cs-ask">¿Con cuántas piñitas te sientas?</p>
              <Fichas value={bet} onChange={setMonto} max={max} opts={[20, 50, 100, 200]} />
              <button className="cs-go" disabled={busy || bet < 20} onClick={() => sentarme(m.id)}>{bet < 20 ? 'Hacen falta 20 piñitas' : `Sentarme con ${bet}`}</button>
            </> : <div className="pk-bot">
              {mia?.id === m.id ? <button className="cs-go" onClick={() => setEn(m.id)}>Volver a mi sitio</button> : <>
                <button className="cs-go" disabled={!!mia || m.gente.length >= m.cap} onClick={() => { sfx.tap(); setSit(m.id) }}>{m.gente.length >= m.cap ? 'Llena' : 'Sentarme'}</button>
                {m.gente.length > 0 && <button className="cs-go alt" onClick={() => setEn(m.id)}>Mirar</button>}</>}
            </div>}
          </div>
        ))}
      </div>
      <Chuleta gran={gran} />
      {en && <Mesa A={A} me={me} d={d} id={en} onClose={() => { setEn(null); reload() }} />}
    </>
  )
}

const Chuleta = ({ gran }) => (
  <>
    <div className="panel rules">
      <h3>¿Cómo se juega?</h3>
      <p>Cada persona recibe dos cartas que solo ve ella. En la mesa van saliendo cinco para todos: primero tres, luego una y luego otra.</p>
      <p>Gana la mejor mano de cinco cartas, juntando las tuyas con las de la mesa. En cada ronda puedes pasar, igualar, subir o retirarte.</p>
      <p>Hay 30 segundos por turno. Si se te pasan dos, te levantas y tus piñitas vuelven a tu saldo.</p>
      {gran && <p>En la {gran.name} son {gran.secs} segundos y te levantas a la tercera. Para no hacer esperar, puedes dejar dicho que pasas o te retiras antes de que te toque.</p>}
    </div>
    <div className="panel"><h3>De la mejor a la peor</h3>{MANOS.map(([n, t, c]) => <div key={n} className="pk-mano"><span><b>{n}</b><small>{t}</small></span><i>{c.map((x) => <Carta key={x} c={x} />)}</i></div>)}</div>
  </>
)

// Sitios alrededor de la mesa en % [persona, su apuesta]; el 0 es el de abajo, el mío, y se sigue hacia la izquierda
const SITIOS = [[[50, 89], [50, 80]], [[14, 85], [34, 82]], [[11, 57], [29, 63]], [[15, 18], [35, 21]], [[50, 10], [50, 24]], [[85, 18], [65, 21]], [[89, 57], [71, 63]], [[86, 85], [66, 82]]]

// Los 14 de la mesa grande: el mío abajo, cuatro por cada lado y cinco arriba. Las apuestas dejan libre el centro
const SITIOS14 = [[[50, 89], [50, 80]], [[9, 91], [23, 88]], [[9, 71], [23, 73]], [[9, 51], [22, 60]], [[9, 31], [22, 31]], [[10, 9], [22, 21]], [[30, 9], [36, 21]], [[50, 9], [50, 21]], [[70, 9], [64, 21]], [[90, 9], [78, 21]], [[91, 31], [78, 31]], [[91, 51], [78, 60]], [[91, 71], [77, 73]], [[91, 91], [77, 88]]]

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

// El tapete de la mesa. Quien se ha comprado el suyo lo ve siempre, y los demás cuando reparte
export function Tapete({ de, siempre, gran }) {
  const suyo = useLook(de)?.tapete || siempre
  if (gran && !(de && suyo)) return <div className="pk-ovalo gran"><span><img src={PINITA} alt="" /><b>Team Piñita</b></span></div>
  return <div className={`pk-ovalo ${de && suyo ? 'suyo' : ''}`}>{de && suyo && <span>{faceSrc(de) && <img src={faceSrc(de, 'happy')} alt="" />}<b>Mesa de {corto(de)}</b></span>}</div>
}

// Cada cuánto se mira la mesa. En la grande somos muchos: más a menudo solo si soy el siguiente
function cadaCuanto(t, id) {
  const yo = t.seats.find((s) => s.id === id), grande = t.cap > 8
  if (!yo) return grande ? 3000 : 2200
  if (!grande) return 1300
  const sig = t.seats.filter((s) => s.status === 'in' && s.seat !== t.turn).sort((a, b) => ((a.seat - t.turn + 99) % 100) - ((b.seat - t.turn + 99) % 100))[0]
  return t.turn && sig === yo ? 1200 : 2000
}

function Mesa({ A, me, d, id, onClose }) {
  const [t, setT] = useState(null)
  const [mal, setMal] = useState(0) // peticiones seguidas sin respuesta
  const [vis, setVis] = useState({}) // cartas de la mesa ya destapadas al final de la mano
  const [sube, setSube] = useState(null)
  const [abre, setAbre] = useState(null) // gestos | ayuda
  const [busy, setBusy] = useState(false)
  const [recarga, setRecarga] = useState(50)
  const [dejado, setDejado] = useState(null) // mano en la que he dejado dicho que paso o me retiro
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

  const yo = t?.seats.find((s) => s.id === me.id), show = t?.stage === 'show', last = show ? t.last : null, leToca = !!yo && t.turn === yo.seat && !show, solo = leToca && dejado === t.hand, toca = leToca && !solo
  useWakeLock(!!yo)
  const cap = t?.cap || 8, grande = cap > 8, segs = t?.secs || 30, sitios = grande ? SITIOS14 : SITIOS
  const base = yo?.seat || 1, donde = (seat) => { const r = (seat - base + cap) % cap; return { cara: yo && r === 0 ? [50, 103] : sitios[r][0], apuesta: sitios[r][1] } }
  const fx = usePokerFx(t, { capa, tapete, sitio: donde, meId: me.id, nombre: (s) => corto(quien(d, s.id).name), alfombra: (s) => !!lookDe(quien(d, s.id).name)?.entrada })
  useEffect(() => {
    if (!t) return
    if (sentado.current && !yo && !saliendo.current) notify('Te has levantado de la mesa por no contestar. Tus piñitas han vuelto a tu saldo.')
    sentado.current = !!yo
  }, [!!t, !!yo])
  useEffect(() => { setSube(null); if (toca) { son.turno(); navigator.vibrate?.([70, 50, 110]) } }, [toca, t?.hand, t?.stage])

  // Si van todos con todo, las cartas que faltan salen de una en una antes de decir quién gana
  const pasos = last ? [0, 3, 4, 5].slice(-(last.seguidas + 1)) : [], n = !t ? 0 : !last ? t.board.length : !last.seguidas ? last.board.length : vis.hand === last.hand ? vis.n : pasos[0]
  const mesa = (last ? last.board : t?.board || []).slice(0, n), fin = !!last && n >= last.board.length
  useEffect(() => {
    if (!last?.seguidas) return
    const ts = pasos.map((x, i) => setTimeout(() => setVis({ hand: last.hand, n: x }), i * 1300))
    return () => ts.forEach(clearTimeout)
  }, [last?.hand])
  useEffect(() => { if (n) sfx.flip() }, [n, t?.hand])
  const deUno = (s) => last?.seats.find((x) => x.seat === s.seat && x.id === s.id)
  const top = fin && !last.solo ? Math.max(...last.seats.filter((x) => x.cards).map((x) => rango([...x.cards, ...last.board]))) : 0
  const ganan = !fin ? [] : last.solo ? last.seats.filter((x) => x.win) : last.seats.filter((x) => x.cards && rango([...x.cards, ...last.board]) === top)
  const buenas = ganan.length && !last.solo ? ganan.flatMap((x) => cinco([...x.cards, ...last.board])) : null
  const gano = fin && last.seats.find((x) => x.id === me.id)?.net > 0
  useEffect(() => { if (gano) fanfarria.tachan(last.seats.find((x) => x.id === me.id).net >= 40) }, [gano])

  // El bote vuela a quien gana; si la mano es buena, se canta en grande
  useEffect(() => {
    if (!fin) return
    ganan.forEach((g, i) => fx.fichas(last.seats.find((x) => x.seat === g.seat).win || 1, [50, 32], donde(g.seat).cara, { max: 10, arco: 40, ms: 650, delay: 250 + i * 150 }))
    const r = Math.floor(top / 1e6)
    if (r >= 3) fx.cartel(`¡${MANOS[8 - r][0]}!`, 'mano', 2100)
  }, [fin, last?.hand])
  useEffect(() => { if (last?.seguidas && !fin) suspense() }, [n, fin, last?.hand])

  // Si lo había dejado dicho, se juega solo en cuanto me toca
  useEffect(() => {
    if (!solo) return
    A.pokerAct(t.hand, yo.bet < t.cur ? 'fold' : 'check').catch(() => {}).finally(() => { if (alive.current) { setDejado(null); pull() } })
  }, [solo])

  if (!t) return <div className="pk-show"><p className="cs-ask">{mal > 2 ? 'No hay conexión con la mesa…' : 'Sentándote a la mesa…'}</p><button className="btn small" onClick={onClose}>Salir</button></div>

  const pide = yo ? Math.min(yo.stack, Math.max(0, t.cur - yo.bet)) : 0, tope = yo ? yo.bet + yo.stack : 0, min = Math.min(t.min, tope), rivales = t.seats.some((s) => s.id !== me.id && s.status === 'in')
  const quieto = !yo || !viva(yo) || ['wait', 'show'].includes(t.stage), cartas = yo?.cards
  const N = (s) => corto(quien(d, s.id).name), reparte = t.seats.find((s) => s.seat === t.button), turno = t.seats.find((s) => s.seat === t.turn)
  async function hace(f) { if (busy) return; setBusy(true); try { await f() } catch (e) { notify(e.message) } if (alive.current) { setBusy(false); setSube(null); pull() } }
  const juega = (act, to) => { sfx.tap(); return hace(() => A.pokerAct(t.hand, act, to)) }
  async function salir() {
    if (!yo) return onClose()
    if (!quieto && yo.status === 'in' && !(await ask('Si te levantas ahora, te retiras de esta mano.', { ok: 'Levantarme', cancel: 'Seguir' }))) return
    if (yo.status === 'allin' && !['wait', 'show'].includes(t.stage)) return notify('Vas con todo: espera a que acabe la mano.')
    saliendo.current = true
    try { await A.pokerLeave() } catch (e) { saliendo.current = false; return notify(e.message) }
    const net = yo.stack - yo.buyin
    onClose(); notify(`Te levantas con ${yo.stack} piñitas${net ? ` (${net > 0 ? 'ganas' : 'pierdes'} ${Math.abs(net)})` : ', igual que viniste'}.`)
  }
  const falta = yo && quieto && yo.stack < 20, maxRec = Math.min(200 - (yo?.stack || 0), t.saldo), rec = Math.min(recarga, maxRec)
  const dicho = fin ? (last.solo ? `${ganan[0]?.id === me.id ? 'Te llevas' : `${N(ganan[0])} se lleva`} el bote` : `${ganan.length > 1 ? `Empatan ${ganan.map(N).join(' y ')}` : ganan[0].id === me.id ? '¡Ganas!' : `Gana ${N(ganan[0])}`}: ${nombreMano([...ganan[0].cards, ...last.board]).replace(/^\S/, (x) => x.toLowerCase())}`)
    : show ? '¡Todas las fichas dentro!' : t.stage === 'wait' ? (t.seats.length < 2 ? 'Esperando a que se siente alguien más' : 'Esperando fichas') : ''
  const aviso = !yo ? 'Estás mirando la partida' : yo.leaving ? 'Te levantas al acabar la mano' : t.stage === 'wait' ? 'La mano empieza cuando haya dos con fichas' : show ? (t.next > 1 ? 'Siguiente mano en unos segundos' : 'Repartiendo…') : yo.status === 'out' ? 'Entras en la siguiente mano' : yo.status === 'fold' ? 'Te has retirado de esta mano' : yo.status === 'allin' ? 'Vas con todo. A ver qué sale…' : turno ? `Le toca a ${N(turno)}` : ''
  return (
    <div className="pk-show" role="dialog" aria-modal="true">
      <div className="pk-top"><button onClick={salir}>{yo ? 'Levantarme' : 'Salir'}</button><span><b>{t.name}</b><small>{mal > 2 ? 'Sin conexión, reintentando…' : `Ciegas de ${t.sb} y ${t.bb}`}</small></span><button aria-label="Qué gana a qué" onClick={() => setAbre('ayuda')}>?</button></div>
      <div ref={tapete} className={`pk-tapete ${last && !fin ? 'tenso' : ''} ${grande ? 'gran' : ''}`}>
        <Tapete de={lookDe(me.name)?.tapete && yo ? me.name : reparte && quien(d, reparte.id).name} gran={grande} />
        {turno && !show && <div className={`pk-foco ${toca ? 'mio' : ''}`} style={{ left: `${donde(turno.seat).cara[0]}%`, top: `${donde(turno.seat).cara[1]}%` }} />}
        <div className="pk-centro">
          <div className="pk-bote">{t.pot > 0 && !fin && <><small>Bote</small><span key={t.pot} className="pk-bump"><Pin n={t.pot} /></span></>}</div>
          <div className="pk-board">{[0, 1, 2, 3, 4].map((i) => (mesa[i] == null ? <i key={i} /> : <Carta key={`${t.hand}-${i}`} c={mesa[i]} cls={buenas ? (buenas.includes(mesa[i]) ? 'bien' : 'gris') : 'cae'} style={{ '--i': i < 3 ? i : 0 }} />))}</div>
          <p className={fin ? 'fin' : ''} aria-live="polite">{dicho}</p>
        </div>
        {t.seats.map((s) => {
          const [[x, y], [bx, by]] = sitios[(s.seat - base + cap) % cap], p = quien(d, s.id), u = deUno(s), gana = fin && ganan.some((g) => g.seat === s.seat && g.id === s.id), mio = s.id === me.id
          return (
            <div key={s.seat}>
              {!mio && <div className={`pk-sitio ${s.status === 'fold' || s.status === 'out' ? 'fuera' : ''} ${gana ? 'gana' : ''} ${t.turn === s.seat && !show ? 'turno' : ''} ${s.status === 'allin' && !fin ? 'todo' : ''}`} style={{ left: `${x}%`, top: `${y}%` }}>
                <div className="pk-cara">
                  <Avatar name={p.name} emoji={p.emoji} size={grande ? 36 : 48} mood={gana ? 'happy' : 'idle'} />
                  {t.turn === s.seat && !show && <Reloj key={`${t.hand}${t.stage}${t.cur}`} left={t.left} de={segs} />}
                  {u?.cards ? <span className="pk-suyas ve">{u.cards.map((c, i) => <Carta key={c} c={c} style={{ '--i': i }} cls={buenas ? (buenas.includes(c) ? 'bien' : 'gris') : ''} />)}</span> : viva(s) && <span key={t.hand} className={`pk-suyas ${x > 60 ? 'izq' : ''}`}>{[0, 1].map((i) => <Carta key={i} cls="llega" style={{ animationDelay: `${llega(t, s.seat, i)}s` }} />)}</span>}
                  {t.button === s.seat && t.stage !== 'wait' && <em className="pk-d" title="Reparte">R</em>}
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
        {toca && <div key={`${t.hand}${t.stage}${t.cur}`} className="pk-tetoca" aria-live="assertive"><b>¡Te toca!</b><small>{!pide ? 'Puedes pasar gratis' : pide === yo.stack ? 'Seguir cuesta todo lo que tienes' : `Seguir cuesta ${pide}`}</small></div>}
        <div ref={capa} className="pk-fx" aria-hidden="true" />
      </div>

      <div className={`pk-pie ${toca ? 'toca' : ''} ${gano ? 'gano' : ''} ${grande ? 'gran' : ''}`}>
        {toca && <MiReloj key={`${t.hand}${t.stage}${t.cur}`} left={t.left} de={segs} />}
        {yo && <div className={`pk-yo ${yo.status === 'fold' ? 'fuera' : ''}`}>
          <div className="pk-mias">{cartas ? cartas.map((c, i) => <Carta key={`${t.hand}-${c}`} c={c} style={buenas ? null : { animationDelay: `${llega(t, yo.seat, i)}s` }} cls={`mia ${buenas && viva(yo) ? (buenas.includes(c) ? 'bien' : 'gris') : ''}`} />) : <><i /><i /></>}</div>
          <div className="pk-info">
            <b key={cartas ? t.hand : 0} className={cartas ? 'pk-nom' : ''} style={cartas ? { animationDelay: `${llega(t, yo.seat)}s` } : null}>{cartas ? nombreMano([...cartas, ...mesa]) : 'Sin cartas'}</b>
            <span><Pin n={yo.stack - (show && !fin ? deUno(yo)?.win || 0 : 0)} />{t.button === yo.seat && t.stage !== 'wait' && <em className="pk-d">R</em>}{yo.act && !show && yo.act !== 'sb' && yo.act !== 'bb' && <small>{HECHO[yo.act]}</small>}</span>
          </div>
          <button className="pk-hablar" aria-label="Decir algo" onClick={() => setAbre(abre === 'gestos' ? null : 'gestos')}>💬</button>
        </div>}
        {abre === 'gestos' && <div className="pk-gestos">{GESTOS.map((g) => <button key={g} onClick={() => { sfx.tap(); setAbre(null); hace(() => A.pokerSay(g)) }}>{g}</button>)}</div>}
        {falta ? (
          <div className="pk-rec">
            <p>{yo.stack ? `Te quedan ${yo.stack}. ` : 'Te has quedado sin fichas. '}{t.saldo + yo.stack < 20 ? 'No te llega para recargar: mañana hay paga.' : '¿Recargas?'}</p>
            {t.saldo + yo.stack >= 20 && <><Fichas value={rec} onChange={setRecarga} max={maxRec} opts={[20, 50, 100]} /><button className="cs-go" disabled={busy || yo.stack + rec < 20} onClick={() => hace(() => A.pokerSit(id, rec))}>Recargar {rec}</button></>}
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
          <p className="pk-aviso">{aviso}</p>
          {grande && !quieto && yo.status === 'in' && <button className={`pk-deja ${dejado === t.hand ? 'on' : ''}`} aria-pressed={dejado === t.hand} onClick={() => { sfx.tap(); setDejado(dejado === t.hand ? null : t.hand) }}>{dejado === t.hand ? 'Pasarás o te retirarás al tocarte' : 'Pasar o retirarme cuando me toque'}</button>}
        </>}
        {yo && t.stage === 'wait' && t.seats.length < 2 && (t.avisable ? <button className="cs-go" disabled={busy} onClick={() => hace(async () => { await A.pokerCall(); notify('Avisado. Le ha llegado al móvil a quien tenga los avisos puestos.') })}>Avisar al grupo</button> : <p className="pk-aviso">Ya se ha avisado al grupo hace poco.</p>)}
      </div>
      {abre === 'ayuda' && <div className="modal-bg" onClick={() => setAbre(null)}><div className="modal pk-ayuda"><h3>De la mejor a la peor</h3>{MANOS.map(([n, , c]) => <div key={n} className="pk-mano"><span><b>{n}</b></span><i>{c.map((x) => <Carta key={x} c={x} />)}</i></div>)}<button className="btn primary big">Vale</button></div></div>}
      {gano && <Confeti power={last.seats.find((x) => x.id === me.id).net >= 40 ? 150 : 60} y={0.6} />}
    </div>
  )
}
