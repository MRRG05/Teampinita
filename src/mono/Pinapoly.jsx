import { Component, useCallback, useEffect, useRef, useState } from 'react'
import { Avatar } from '../caras'
import Confeti from '../confeti'
import { MuteBtn } from '../games/portada'
import { sfx } from '../games/sfx'
import { SinAtras, notify, useWakeLock } from '../ui'
import Mono, { Tur } from './Mono'
import MonoDemo from './MonoDemo'
import { dibujo } from './arte'
import { fortuna, orden } from './reglas'
import { useMesa } from './useMesa'
import './mono.css'

const corto = (n) => n.split(' ')[0]
const DURA = [[30, '30 min'], [60, '1 hora'], [90, '1 h y media'], [0, 'Hasta el final']]
const dura = (op) => (op.min ? DURA.find(([n]) => n === op.min)?.[1] || `${op.min} min` : 'Hasta el final')
let textos = null // los nombres de las calles y las tarjetas no cambian: se piden una vez
const Letras = () => <h2 className="mo-tit">{[...'Piñapoly'].map((l, i) => <i key={i} style={{ '--n': i }}>{l}</i>)}</h2>

// Si el tablero falla, se vuelve a cargar la mesa: la partida está a salvo en el servidor
class Red extends Component {
  state = { mal: false }
  static getDerivedStateFromError() { return { mal: true } }
  render() { return this.state.mal ? <div className="mnp playing mo-inicio"><Letras /><div className="mo-ficha"><h3>Se ha atascado el tablero</h3><p className="mo-nota">La partida sigue guardada.</p><button className="mo-btn" onClick={this.props.otra}>Volver a cargarlo</button><button className="mo-btn no" onClick={this.props.sal}>Salir</button></div></div> : this.props.children }
}

// La sala: mesas que esperan gente, partidas en marcha y práctica contra la máquina
export default function Pinapoly(p) { return <><SinAtras /><Sala {...p} /></> }
function Sala({ A, me, inicial, onClose, reloadCasino, nota }) {
  const [x, setX] = useState(inicial), [T, setT] = useState(textos), [mesa, setMesa] = useState(null), [nueva, setNueva] = useState(false), [solo, setSolo] = useState(false), [busy, setBusy] = useState(false), [intento, setIntento] = useState(0)
  useWakeLock(true)
  useEffect(() => { const y = document.body.style.overflow; document.body.style.overflow = 'hidden'; return () => { document.body.style.overflow = y } }, [])
  const mira = useCallback(() => A.pinapoly().then((r) => { if (r?.on) setX(r) }).catch(() => {}), [A])
  useEffect(() => {
    if (T) return
    let t; const trae = () => A.pinapolyTextos().then((r) => { textos = r; setT(r) }).catch(() => { t = setTimeout(trae, 2500) })
    trae(); return () => clearTimeout(t)
  }, [A, T])
  useEffect(() => { // solo mientras se mira la lista
    if (mesa || solo) return
    mira(); const t = setInterval(() => document.visibilityState === 'visible' && mira(), 4500)
    return () => clearInterval(t)
  }, [mira, mesa, solo])
  const hace = async (f) => { if (busy) return; setBusy(true); sfx.tap(); try { await f() } catch (e) { notify(e.message) } setBusy(false) }
  const entra = (m) => hace(async () => { await A.pinapolyEntra(m.id); setMesa(m.id) })

  if (solo && T) return <MonoDemo T={T} me={me} onClose={() => setSolo(false)} />
  const vuelve = () => { setMesa(null); mira() }
  if (mesa) return <Red key={`${mesa}-${intento}`} otra={() => setIntento((n) => n + 1)} sal={vuelve}><Mesa A={A} me={me} id={mesa} T={T} premio={x.premio} reloadCasino={reloadCasino} onClose={vuelve} /></Red>
  const mias = x.mesas.filter((m) => m.gente.some((g) => g.id === me.id)), salas = x.mesas.filter((m) => m.estado === 'sala' && !mias.includes(m)), otras = x.mesas.filter((m) => m.estado === 'viva' && !mias.includes(m))
  const Fila = ({ m, children }) => <div className="mo-mesa"><div className="mo-caras">{m.gente.map((g) => <Avatar key={g.id} name={g.name} size={34} />)}</div><p><b>{m.estado === 'sala' ? `La mesa de ${corto(m.gente.find((g) => g.id === m.host)?.name || m.gente[0].name)}` : m.gente.map((g) => corto(g.name)).join(', ')}</b><small>{m.estado === 'sala' ? `${m.gente.length} de 8. ${dura(m.op)}${m.op.bote ? ', con bote' : ''}${m.op.calma ? ', con calma' : ''}` : m.pausa ? `En pausa, ronda ${m.ronda}` : `En marcha, ronda ${m.ronda}`}</small></p>{children}</div>
  return (
    <div className="mnp playing mo-inicio">
      <button className="mo-x mo-sal" aria-label="Volver" onClick={onClose}>✕</button><MuteBtn className="mo-x mo-son" />
      <Letras />
      {nota && <p className="mo-esp">{nota}</p>}
      {mias.length > 0 && <div className="mo-ficha">{mias.map((m) => <Fila key={m.id} m={m}><button className="mo-btn" onClick={() => { sfx.tap(); setMesa(m.id) }}>{m.estado === 'sala' ? 'Volver' : 'Seguir'}</button></Fila>)}</div>}
      <div className="mo-ficha">
        {salas.length > 0 ? <><h3>Mesas esperando</h3>{salas.map((m) => <Fila key={m.id} m={m}><button className="mo-btn" disabled={busy || m.gente.length >= 8} onClick={() => entra(m)}>{m.gente.length >= 8 ? 'Llena' : 'Me apunto'}</button></Fila>)}</> : <p className="mo-nota">{mias.length ? 'No hay más mesas esperando gente.' : 'El Monopoly de siempre, con vuestras calles. Abre una mesa y que se apunten los demás desde su móvil.'}</p>}
        <button className={`mo-btn ${salas.length ? 'no' : ''}`} onClick={() => { sfx.tap(); setNueva(true) }}>Abrir una mesa</button>
        <button className="mo-btn no" disabled={!T} onClick={() => { sfx.tap(); setSolo(true) }}>Practicar contra la máquina</button>
      </div>
      {otras.length > 0 && <div className="mo-ficha"><h3>Jugando ahora</h3>{otras.map((m) => <Fila key={m.id} m={m}><button className="mo-btn no" onClick={() => { sfx.tap(); setMesa(m.id) }}>Mirar</button></Fila>)}</div>}
      {x.rank.length > 0 && <div className="mo-ficha"><h3>Partidas ganadas</h3><div className="mo-gana">{x.rank.map((r, k) => <p key={r.id} className={r.id === me.id ? 'yo' : ''}><b>{k + 1}</b><Avatar name={r.name} size={32} /><span>{r.name}</span><small>{r.gana} de {r.juega}</small></p>)}</div></div>}
      {nueva && <Nueva premio={x.premio} busy={busy} onClose={() => setNueva(false)} onAbre={(op) => hace(async () => { const id = await A.pinapolyAbre(op); setNueva(false); setMesa(id) })} />}
    </div>
  )
}

const Inter = ({ on, set, t, children }) => <button className={`mo-op ${on ? 'on' : ''}`} role="switch" aria-checked={on} onClick={() => { sfx.tap(); set(!on) }}><i /><span><b>{t}</b><small>{children}</small></span></button>
function Nueva({ onClose, onAbre, busy, premio }) {
  const [min, setMin] = useState(60), [bote, setBote] = useState(false), [calma, setCalma] = useState(false)
  return (
    <div className="mo-velo abajo" onClick={onClose}>
      <div className="mo-hoja" role="dialog" aria-modal="true" aria-label="Abrir una mesa" onClick={(e) => e.stopPropagation()}>
        <div className="mo-hc"><h3>Abrir una mesa</h3><button className="mo-x" aria-label="Cerrar" onClick={onClose}>✕</button></div>
        <h4 className="mo-h4">¿Cuánto dura?</h4>
        <div className="mo-dura">{DURA.map(([n, t]) => <button key={n} className={min === n ? 'on' : ''} aria-pressed={min === n} onClick={() => { sfx.tap(); setMin(n) }}>{t}</button>)}</div>
        <p className="mo-nota">{min ? 'Al llegar la hora se termina la ronda y gana quien más tenga entre dinero, calles y casas.' : 'Gana quien arruina a los demás. Puede durar más de dos horas, pero se puede parar y seguir otro día.'}</p>
        <Inter on={bote} set={setBote} t="Bote en la sobremesa">Las multas se guardan en la casilla de descanso y se las lleva quien cae. No es de las reglas oficiales.</Inter>
        <Inter on={calma} set={setCalma} t="Turnos con calma">El doble de tiempo para decidir.</Inter>
        {premio && <p className="mo-nota">Si jugáis 3 o más, quien gana se lleva {premio.por} piñitas por cada persona de la mesa y quien queda en segundo lugar, {premio.segundo}.</p>}
        <button className="mo-btn" disabled={busy} onClick={() => onAbre({ min, bote, calma })}>Abrir</button>
      </div>
    </div>
  )
}

function Mesa({ A, me, id, T, premio, onClose, reloadCasino }) {
  const [dice, setDice] = useState({}), S0 = useRef(null), sale = useRef(false), [saliendo, setSaliendo] = useState(false)
  const habla = useCallback((p) => {
    const j = S0.current?.J.findIndex((q) => q.id === p?.id)
    if (!(j >= 0) || typeof p.e !== 'string' || p.e.length > 8) return
    const k = Math.random(); setDice((d) => ({ ...d, [j]: { e: p.e, k } })); setTimeout(() => setDice((d) => (d[j]?.k === k ? { ...d, [j]: null } : d)), 2600)
  }, [])
  const M = useMesa(A, me, id, { alReaccionar: habla }), { x, mal, act, hora, enchufa, di } = M
  const bus = useRef(null), [listo, setListo] = useState(false), pinta = !!(x?.S && T && x.mesa.estado !== 'sala')
  if (x?.S) S0.current = x.S
  useEffect(() => { if (!pinta) return; enchufa((j) => bus.current?.(j)); setListo(true); return () => enchufa(null) }, [pinta, enchufa])
  useEffect(() => { if (x?.mesa.estado === 'nula' && !sale.current) onClose() }, [x?.mesa.estado])
  const fin = x?.mesa.estado === 'fin'
  useEffect(() => { if (fin) reloadCasino?.() }, [fin])

  const Aviso = mal && <div className="mo-mal" role="status">Sin conexión. Reintentando…</div>
  if (!x || (!pinta && x.mesa.estado !== 'sala')) return <div className="mnp playing mo-inicio"><button className="mo-x mo-sal" aria-label="Volver" onClick={onClose}>✕</button><Letras /><p className="mo-esp">Poniendo la mesa…</p>{Aviso}</div>
  if (!pinta) return <Espera A={A} me={me} m={x.mesa} M={M} onClose={onClose} aviso={Aviso} />
  const yo = x.S.J.findIndex((p) => p.id === me.id), juego = yo >= 0, meta = x.meta
  const dir = { hora, plazo: meta.plazo, pausa: meta.pausa, acaba: meta.acaba, auto: meta.auto, dice, mira: !juego, alDecir: juego && !fin ? (e) => { habla({ id: me.id, e }); di('r', { id: me.id, e }); sfx.tap() } : null }
  const Capa = (
    <>
      {saliendo && !fin && (
        <div className="mo-velo abajo" onClick={() => setSaliendo(false)}>
          <div className="mo-hoja" role="dialog" aria-modal="true" aria-label="Salir" onClick={(e) => e.stopPropagation()}>
            <div className="mo-hc"><h3>¿Te vas?</h3><button className="mo-x" aria-label="Cerrar" onClick={() => setSaliendo(false)}>✕</button></div>
            <button className="mo-btn" onClick={onClose}>Salir y volver luego<small>Si te toca, te esperan hasta que se acabe tu tiempo</small></button>
            {!meta.pausa && <button className="mo-btn no" onClick={() => { setSaliendo(false); act({ k: 'pausa' }).catch((e) => notify(e.message)) }}>Parar la partida para todos<small>Se guarda como está y se sigue cuando queráis</small></button>}
            <button className="mo-btn rojo" onClick={() => { setSaliendo(false); act({ k: 'deja' }).then(onClose, (e) => notify(e.message)) }}>Que siga el móvil por mí<small>No hacéis esperar a nadie. Puedes volver cuando quieras</small></button>
          </div>
        </div>
      )}
      {Aviso}
    </>
  )
  return (
    <>
      <Mono S={x.S} yo={yo} T={T} act={act} bus={bus} vivo={dir} onClose={() => (fin || !juego ? onClose() : setSaliendo(true))} capa={Capa}>
        {(V) => fin && listo && V.gana != null && <Resultado me={me} S={V} m={x.mesa} premio={premio} onClose={onClose} />}
      </Mono>
    </>
  )
}

// Antes de empezar: quién se ha apuntado
function Espera({ A, me, m, M, onClose, aviso }) {
  const [busy, setBusy] = useState(false), host = m.host === me.id, dentro = m.gente.some((g) => g.id === me.id)
  const hace = async (f) => { if (busy) return; setBusy(true); sfx.tap(); try { await f() } catch (e) { notify(e.message) } setBusy(false) }
  const avisa = () => M.di('sala', {})
  const antes = useRef(m.gente.length)
  useEffect(() => { if (m.gente.length > antes.current) sfx.star(); antes.current = m.gente.length }, [m.gente.length])
  useEffect(() => { avisa() }, []) // acabo de entrar: que los demás me vean ya
  useEffect(() => { const t = setInterval(() => document.visibilityState === 'visible' && M.pide(), 4000); return () => clearInterval(t) }, [M.pide])
  return (
    <div className="mnp playing mo-inicio">
      <button className="mo-x mo-sal" aria-label="Volver" onClick={onClose}>✕</button>
      <Letras />
      <div className="mo-ficha">
        <h3>La mesa de {corto(m.gente.find((g) => g.id === m.host)?.name || '')}</h3>
        <p className="mo-nota">{dura(m.op)}{m.op.bote ? ', con bote en la sobremesa' : ''}{m.op.calma ? ', turnos con calma' : ''}.</p>
        <div className="mo-sillas">{Array.from({ length: 8 }, (_, k) => { const g = m.gente[k]; return <span key={g?.id ?? `v${k}`} className={g ? 'on' : ''}>{g ? <><Avatar name={g.name} size={56} mood="happy" /><b>{corto(g.name)}</b></> : <i />}</span> })}</div>
        {!dentro ? <button className="mo-btn" disabled={busy || m.gente.length >= 8} onClick={() => hace(async () => { await A.pinapolyEntra(m.id); avisa(); await M.pide() })}>Me apunto</button>
          : host ? <button className="mo-btn mo-tirar" disabled={busy || m.gente.length < 2} onClick={() => hace(async () => { await M.act({ k: 'empieza' }) })}>{m.gente.length < 2 ? 'Falta gente' : `Empezar con ${m.gente.length}`}</button>
            : <p className="mo-mini">{corto(m.gente.find((g) => g.id === m.host)?.name || '')} empieza la partida cuando estéis todos.</p>}
        {dentro && <button className="mo-btn no" disabled={busy} onClick={() => hace(async () => { await A.pinapolySale(m.id); avisa(); onClose() })}>{host && m.gente.length < 2 ? 'Cerrar la mesa' : 'Salir de la mesa'}</button>}
      </div>
      {aviso}
    </div>
  )
}

export function Resultado({ me, S, m, premio, onClose }) {
  const l = orden(S), g = S.J[l[0]], yoGano = g.id === me.id, paga = premio && m.gente.length >= 3 && S.ronda >= 8 && !m.prueba ? [premio.por, premio.segundo].map((n) => n * m.gente.length) : []
  return (
    <div className="mo-velo">
      <div className={`mo-cartel bien ${l.length > 5 ? 'mo-prieto' : ''}`}>
        <small className="mo-sobre">Se acabó la partida</small>
        <div className="mo-pic">{yoGano ? <img src={dibujo('salida')} alt="" /> : <Avatar name={g.name} size={l.length > 5 ? 62 : 104} mood="happy" />}</div>
        <h3>{yoGano ? '¡Has ganado!' : `Gana ${corto(g.name)}`}</h3>
        <ul>{l.map((j, k) => <li key={j}><b>{k + 1}.º</b><Avatar name={S.J[j].name} size={28} /><span>{corto(S.J[j].name)}{paga[k] > 0 && <small className="mo-paga">+{paga[k]} piñitas</small>}</span><span>{S.J[j].fuera ? 'En la ruina' : <Tur n={fortuna(S, j)} />}</span></li>)}</ul>
        <button className="mo-btn" onClick={onClose}>Volver a la sala</button>
      </div>
      {yoGano && <Confeti power={180} rain={4} y={0.4} />}
    </div>
  )
}
