import { useCallback, useEffect, useRef, useState } from 'react'
import { Avatar, Muneco } from '../caras'
import { corto } from '../casino'
import Confeti from '../confeti'
import { fanfarria } from '../fanfarria'
import { MuteBtn, Titulo } from '../games/portada'
import { sfx, synth } from '../games/sfx'
import { GRITOS } from '../pokerGritos'
import { SinAtras, ask, notify, useWakeLock } from '../ui'
import './impostor.css'
import './lobo.css'

// uno / varios: cómo se nombra. hace: lo que pone en su carta
export const ROLES = {
  lobo: { i: '🐺', uno: 'lobo', varios: 'lobos', eres: 'Eres lobo', hace: 'Devora de noche y disimula de día' },
  vidente: { i: '🔮', uno: 'vidente', varios: 'videntes', eres: 'Eres vidente', hace: 'Cada noche miras una carta' },
  bruja: { i: '🧪', uno: 'bruja', varios: 'brujas', eres: 'Eres la bruja', hace: 'Tienes pociones para salvar y para matar' },
  cazador: { i: '🏹', uno: 'cazador', varios: 'cazadores', eres: 'Eres cazador', hace: 'Si caes, te llevas a alguien' },
  cupido: { i: '💘', uno: 'cupido', varios: 'cupidos', eres: 'Eres Cupido', hace: 'La primera noche unes a dos' },
  aldeano: { i: '🏡', uno: 'aldeano', varios: 'aldeanos', eres: 'Eres aldeano', hace: 'Tu arma es el voto' },
}
const ORDEN = Object.keys(ROLES)
const lista = (a) => (a.length < 2 ? a[0] || '' : `${a.slice(0, -1).join(', ')} y ${a[a.length - 1]}`)
const cuantos = (p) => lista(ORDEN.filter((r) => p[r]).map((r) => `${p[r]} ${p[r] === 1 ? ROLES[r].uno : ROLES[r].varios}`))
const aullar = (n) => GRITOS['¡AUUUUUH!'].son(n)
const gallo = () => [[620, 880, 0], [880, 880, 0.16], [740, 1040, 0.34], [1040, 520, 0.56]].forEach(([a, b, t]) => synth.tone(a, t > 0.5 ? 0.55 : 0.15, 'sawtooth', 0.05, b, t))

// Con mala cobertura una petición puede quedarse colgada sin dar error: pasado un rato se da por perdida para que la partida no se congele
const tope = (p, ms) => Promise.race([p, new Promise((_, ko) => setTimeout(() => ko(new Error('No hay buena conexión. Prueba otra vez.')), ms))])

// Cada cuánto se pregunta al servidor. De noche solo aprietan los lobos que aún no se han puesto de acuerdo y la bruja que espera.
function ritmo(j, quieta) {
  if (!j) return 6000
  const espera = j.estado === 'noche' && j.yo && !j.yo.hecho && ['lobo', 'bruja'].includes(j.yo.tarea)
  const ms = espera ? 2600 : { sala: 4000, noche: 4500, cazador: 3500, dia: 5000, votar: 3800, ocaso: 4500, fin: 6000 }[j.estado] || 6000
  return quieta > 600000 ? 20000 : quieta > 240000 ? 8000 : ms
}
// Lo que sabe el móvil de la partida. Manda la versión que tiene, y si no ha cambiado nada la respuesta son cuatro datos.
function useLobo(A, inicial) {
  const [x, setX] = useState(inicial), [mal, setMal] = useState(false)
  const cur = useRef(inicial), off = useRef({ rtt: 1e9, d: 0 }), tm = useRef(), vivo = useRef(true), cambio = useRef(Date.now())
  const pide = useCallback(async () => {
    clearTimeout(tm.current)
    if (document.visibilityState !== 'visible') return
    const t0 = Date.now(), c = cur.current?.juego
    const luego = (ms) => { clearTimeout(tm.current); tm.current = setTimeout(pide, ms) }
    let r
    try { r = await tope(A.lobo(c?.id ?? null, c?.v ?? null), 8000) } catch { if (vivo.current) { setMal(true); luego(3000 + Math.random() * 2500) } return }
    if (!vivo.current) return
    const rtt = Date.now() - t0
    if (r.now && rtt < off.current.rtt) off.current = { rtt, d: new Date(r.now) - (t0 + rtt / 2) }
    setMal(false)
    const ya = cur.current?.juego
    if (r.igual) {
      const otro = ya && 'faltan' in r && (r.faltan !== ya.faltan || r.limite !== ya.limite)
      if (otro || cur.current?.mando !== r.mando) setX(cur.current = { ...cur.current, mando: r.mando, ...(otro && { juego: { ...ya, faltan: r.faltan, limite: r.limite } }) })
    }
    else if (!(ya && r.juego && r.juego.id === ya.id && r.juego.v < ya.v)) { if (r.juego?.v !== ya?.v || r.juego?.id !== ya?.id) cambio.current = Date.now(); setX(cur.current = r) }
    // si la noche se acaba antes de la próxima pregunta, se pregunta justo entonces
    const j = cur.current?.juego, ms = ritmo(j, Date.now() - cambio.current) * (0.85 + Math.random() * 0.3), queda = j?.limite ? new Date(j.limite) - Date.now() - off.current.d : Infinity
    luego(queda > 0 && queda < ms ? queda + 150 + Math.random() * 900 : ms)
  }, [A])
  useEffect(() => {
    vivo.current = true; pide()
    const vuelve = () => document.visibilityState === 'visible' && pide()
    document.addEventListener('visibilitychange', vuelve)
    return () => { vivo.current = false; clearTimeout(tm.current); document.removeEventListener('visibilitychange', vuelve) }
  }, [pide])
  return { x, mal, pide, hora: useCallback(() => Date.now() + off.current.d, []) }
}

export default function Lobo({ A, me, inicial, onClose }) {
  const { x, mal, pide, hora } = useLobo(A, inicial), j = x?.on ? x.juego : null
  const [busy, setBusy] = useState(false), [normas, setNormas] = useState(false)
  const ref = useRef(null)
  useWakeLock(true)
  useEffect(() => { const y = document.body.style.overflow; document.body.style.overflow = 'hidden'; return () => { document.body.style.overflow = y } }, [])
  const hace = async (f, luego) => { if (busy) return false; setBusy(true); let ok = true; try { await tope(f(), 10000); luego?.() } catch (e) { ok = false; notify(e.message) } await pide(); setBusy(false); return ok }
  const manda = (que, arg) => hace(() => A.loboMando(j.id, que, j.gv, arg))

  // Lo que ya se ha visto en este móvil: lo nuevo se destapa a la vez en todos, de uno en uno
  const [visto, setVisto] = useState(() => ({ id: j?.id, n: j?.sucesos.length || 0 }))
  const vistos = visto.id === j?.id ? visto.n : 0, nuevo = j?.sucesos[vistos]
  const fase = normas ? 'normas' : nuevo ? 'destapa' : j ? j.estado : 'nada'
  const yo = j?.gente.find((g) => g.id === me.id)
  useEffect(() => { ref.current?.scrollTo(0, 0) }, [fase, j?.id, j?.ronda, vistos])
  useEffect(() => { if (fase === 'noche') { aullar(1 + (j.ronda % 4)); if (!yo?.muerto) navigator.vibrate?.([80, 60, 80]) } }, [fase, j?.id, j?.ronda])
  const P = { A, j, me, yo, vivo: !!yo && !yo.muerto, busy, hace, manda, mando: x?.mando, hora }
  const deDia = ['dia', 'votar', 'ocaso'].includes(fase)
  return (
    <div className={`im-show lo-show ${deDia ? 'de-dia' : ''}`} role="dialog" aria-modal="true" aria-label="El Lobo">
      <SinAtras />
      <div className="im-top">
        <button onClick={() => (normas ? setNormas(false) : onClose())} aria-label={normas ? 'Volver' : 'Salir'}>{normas ? '←' : '✕'}</button>
        <span>{mal ? 'Sin conexión. Reintentando…' : fase === 'noche' ? `Noche ${j.ronda}${j.faltan ? ` · ${j.faltan === 1 ? 'Falta 1' : `Faltan ${j.faltan}`}` : ''}` : deDia ? `Día ${j.ronda}` : null}</span>
        {!normas && <button onClick={() => setNormas(true)} aria-label="Cómo se juega">?</button>}
        <MuteBtn className="im-mute" />
      </div>
      <div className="im-in" ref={ref}>
        {fase === 'normas' ? <Normas onVer={() => setNormas(false)} />
          : fase === 'destapa' ? <Destapa key={`${j.id}-${vistos}`} {...P} s={nuevo} onSeguir={() => setVisto({ id: j.id, n: vistos + 1 })} />
            : fase === 'nada' ? <Nada {...P} />
              : fase === 'sala' ? <Sala {...P} />
                : fase === 'noche' ? <Noche key={`${j.id}-${j.ronda}`} {...P} />
                  : fase === 'cazador' ? <Cazador {...P} />
                    : fase === 'votar' ? <Votar {...P} />
                      : fase === 'fin' ? <Fin key={j.id} {...P} />
                        : <Plaza {...P} />}
      </div>
    </div>
  )
}

const quien = (j, id) => j.gente.find((g) => g.id === id)
const nom = (j, id) => corto(quien(j, id)?.name)
const Cara = ({ g, size = 48, ...r }) => <Avatar name={g.name} emoji={g.emoji} size={size} {...r} />

function Reloj({ limite, hora }) {
  const [, tic] = useState(0)
  useEffect(() => { const i = setInterval(() => tic((n) => n + 1), 500); return () => clearInterval(i) }, [])
  const s = Math.max(0, Math.ceil((new Date(limite) - hora()) / 1000))
  return s ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : '0:00'
}

function Nada({ A, busy, hace }) {
  return (
    <div className="im-centro">
      <Titulo text="El Lobo" />
      <img className="lo-luna" src={GRITOS['¡AUUUUUH!'].src} alt="" />
      <p className="im-lema">Algunos sois lobos y nadie sabe quiénes. De noche devoran; de día, el pueblo vota a quién echar.</p>
      <p className="im-nota">De 5 personas en adelante. No hace falta narrador: lo lleva la app.</p>
      <button className="cs-go" disabled={busy} onClick={() => hace(() => A.loboAbrir(), sfx.star)}>Abrir partida</button>
    </div>
  )
}

const Opcion = ({ t, v, op, busy, onPick }) => (
  <div className="im-op"><b>{t}</b><div>{op.map(([k, a]) => <button key={String(k)} className={k === v ? 'on' : ''} aria-pressed={k === v} disabled={busy} onClick={() => { if (k !== v) { sfx.tap(); onPick(k) } }}>{a}</button>)}</div></div>
)

function Sala({ A, j, me, yo, busy, hace, manda, mando }) {
  const n = j.gente.length
  const quita = async (g) => { if (g.id !== me.id && await ask(`¿Quitamos a ${corto(g.name)} de la partida?`, { ok: 'Quitar' })) hace(() => A.loboSalir(j.id, g.id)) }
  return (
    <div className="im-centro">
      <Titulo text="El Lobo" />
      <p className="im-lema">{n < 5 ? `${n === 1 ? 'Hay 1 persona' : `Hay ${n} personas`} dentro. Hacen falta 5.` : `Sois ${n}: ${cuantos(j.papeles)}.`}</p>
      <div className="im-gente">{j.gente.map((g) => <button key={g.id} disabled={!mando || g.id === me.id || busy} aria-label={mando && g.id !== me.id ? `Quitar a ${corto(g.name)}` : undefined} onClick={() => quita(g)}><Cara g={g} size={54} mood="happy" />{g.id === j.host && <em>👑</em>}<b>{corto(g.name)}</b></button>)}</div>
      {!yo && <button className="cs-go" disabled={busy} onClick={() => hace(() => A.loboEntrar(j.id), sfx.star)}>Me apunto</button>}
      {mando ? <>
        <div className="im-caja">
          <Opcion t="Lobos" v={j.quiere} busy={busy} op={[[0, 'Auto'], [1, '1'], [2, '2'], [3, '3'], [4, '4']]} onPick={(v) => manda('opciones', { quiere: v })} />
          <Opcion t="Bruja (desde 6 personas)" v={j.bruja} busy={busy} op={[[true, 'Sí'], [false, 'No']]} onPick={(v) => manda('opciones', { bruja: v })} />
          <Opcion t="Cupido (desde 8 personas)" v={j.cupido} busy={busy} op={[[true, 'Sí'], [false, 'No']]} onPick={(v) => manda('opciones', { cupido: v })} />
          <Opcion t="Cazador (desde 7 personas)" v={j.cazador} busy={busy} op={[[true, 'Sí'], [false, 'No']]} onPick={(v) => manda('opciones', { cazador: v })} />
        </div>
        <button className="cs-go" disabled={busy || n < 5} onClick={() => { sfx.start(); manda('empezar') }}>Repartir los papeles</button>
      </> : yo && <p className="im-nota">{nom(j, j.host)} reparte cuando estéis todos.</p>}
      <div className="im-btns">
        {mando && !j.avisado && <button className="im-btn" disabled={busy} onClick={() => hace(() => A.loboMando(j.id, 'avisar', j.gv), () => notify('Aviso enviado a los móviles de quien falta.'))}>Avisar al grupo</button>}
        {yo && <button className="im-btn" disabled={busy} onClick={() => hace(() => A.loboSalir(j.id))}>Me borro</button>}
      </div>
      <Marcador j={j} me={me} />
    </div>
  )
}

// La carta secreta: solo se ve mientras se mantiene pulsada. Todas tienen los mismos colores y el mismo tamaño.
function Carta({ j, me }) {
  const [on, setOn] = useState(false), fuera = () => setOn(false)
  useEffect(() => { window.addEventListener('blur', fuera); return () => window.removeEventListener('blur', fuera) }, [])
  const R = ROLES[j.yo.rol], amigos = j.yo.rol === 'lobo' ? j.gente.filter((g) => g.rol === 'lobo' && g.id !== me.id && !g.muerto) : []
  const nota = j.yo.rol === 'vidente' && j.yo.visto.length ? j.yo.visto.map((q) => `${nom(j, q.id)} ${ROLES[q.rol].i}`).join('  ') : amigos.length ? `Con ${lista(amigos.map((g) => corto(g.name)))}` : R.hace
  return (
    <button className={`im-carta chica lo-carta ${on && j.yo.amor ? 'alta' : ''}`} aria-label="Tu carta secreta: mantén pulsado para verla" onContextMenu={(e) => e.preventDefault()}
      onPointerDown={(e) => { e.currentTarget.setPointerCapture?.(e.pointerId); setOn(true); sfx.flip() }} onPointerUp={fuera} onPointerCancel={fuera} onLostPointerCapture={fuera}
      onKeyDown={(e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); setOn(true) } }} onKeyUp={fuera} onBlur={fuera}>
      {on ? <span className="im-cara"><b>{R.i} {R.eres}</b><small>{nota}</small>{j.yo.amor && <small className="lo-amor">💘 Con {nom(j, j.yo.amor)}: si cae, caes</small>}</span> : <span className="im-dorso"><b>Mantén pulsado</b><small>Tu papel</small></span>}
    </button>
  )
}

// A quién se elige, con sus caras. sel: uno o varios; sello: lo que pone encima del elegido; notas: { id: texto } debajo del nombre
const Rueda = ({ gente, sel, sello, notas = {}, disabled, onPick }) => (
  <div className="im-rueda lo-rueda">{gente.map((g) => { const on = [].concat(sel).includes(g.id); return <button key={g.id} disabled={disabled} className={on ? 'sel' : ''} aria-pressed={on} onClick={() => { sfx.tap(); onPick(g.id) }}><Muneco quieto name={g.name} mood="idle" />{on && sello && <i>{sello}</i>}<b>{corto(g.name)}</b>{notas[g.id] && <small>{notas[g.id]}</small>}</button> })}</div>
)

// La noche: todos destapan, todos eligen a alguien y todos vuelven a tapar, así que desde fuera no se sabe quién es quién
function Noche(P) {
  const { j, vivo, manda, mando, busy } = P, [ver, setVer] = useState(false), [plan, setPlan] = useState({ salva: false, mata: null })
  useEffect(() => { const f = () => setVer(false); window.addEventListener('blur', f); return () => window.removeEventListener('blur', f) }, [])
  const anula = async () => { if (await ask('¿Acabamos la partida sin terminar? Nadie suma puntos.', { ok: 'Acabarla' })) manda('anular') }
  return (
    <div className="im-centro">
      {!vivo ? <>
        <h2 className="im-h">Es de noche</h2>
        <Fantasma {...P} />
      </> : !ver ? <>
        <h2 className="im-h">{j.yo.hecho ? 'Ya has elegido' : 'Te toca elegir'}</h2>
        <button className={`lo-tapa ${j.yo.hecho ? '' : 'falta'}`} onClick={() => { sfx.flip(); setVer(true) }}><i>🌙</i><b>Destapar</b><small>Que nadie vea tu pantalla</small></button>
        <p className="im-nota">{j.yo.hecho ? 'Amanece en cuanto terminéis todos.' : 'Hasta que no elijáis todos no amanece. También los aldeanos: así nadie sabe quién es quién.'}</p>
      </> : <Secreto {...P} plan={plan} setPlan={setPlan} onTapar={() => { sfx.flip(); setVer(false) }} />}
      {mando && !ver && <button className="im-btn" disabled={busy} onClick={anula}>Acabar partida</button>}
    </div>
  )
}

const TAREA = {
  lobo: { t: 'Elige a quién devoráis', b: (n) => `Devorar a ${n}`, s: 'Presa' },
  vidente: { t: 'Elige qué carta mirar', b: (n) => `Mirar a ${n}`, s: '¿Quién?' },
  aldeano: { t: '¿De quién sospechas?', b: (n) => `Sospecho de ${n}`, s: '¿Lobo?' },
}
function Secreto(P) {
  const { A, j, me, busy, hace, hora, onTapar } = P, Y = j.yo, R = ROLES[Y.rol], T = TAREA[Y.tarea], [sel, setSel] = useState(Y.elige)
  const vivos = j.gente.filter((g) => !g.muerto && g.id !== me.id), sos = Y.rol === 'lobo' ? vivos.filter((g) => g.rol !== 'lobo') : vivos
  const amigos = Y.rol === 'lobo' ? vivos.filter((g) => g.rol === 'lobo') : []
  const notas = {}; (Y.manada || []).forEach((m) => { if (m.p !== me.id && m.a) notas[m.a] = notas[m.a] ? `${notas[m.a]}, ${nom(j, m.p)}` : nom(j, m.p) })
  const ve = Y.rol === 'vidente' && Y.hecho && Y.visto[Y.visto.length - 1]
  return (
    <>
      <div className="lo-soy"><i>{R.i}</i><span><b>{R.eres}</b><small>{amigos.length ? `Con ${lista(amigos.map((g) => corto(g.name)))}` : R.hace}</small></span>{!Y.hecho && <em><Reloj limite={j.limite} hora={hora} /></em>}</div>
      {Y.amor && <p className="lo-union">💘 Cupido te ha unido a <b>{nom(j, Y.amor)}</b>. Si cae, caes. Si sois de bandos distintos, ganáis quedando solo los dos.</p>}
      {Y.tarea === 'cupido' ? <Cupido {...P} /> : Y.tarea === 'bruja' ? <Bruja {...P} vivos={vivos} /> : Y.hecho ? <>
        <h2 className="im-h">{Y.rol === 'lobo' ? (Y.presa ? `Vais a por ${nom(j, Y.presa)}` : 'Esta noche, nadie') : ve ? `${nom(j, ve.id)}: ${ROLES[ve.rol].uno}` : Y.rol === 'cupido' && !Y.elige ? '¡Flechazo!' : 'Anotado'}</h2>
        {(ve || Y.presa || Y.elige) && <Muneco name={quien(j, ve?.id || Y.presa || Y.elige).name} className="lo-uno" mood="idle" />}
        <p className="im-nota">{Y.rol === 'cupido' && !Y.elige ? `Has unido a ${lista(j.gente.filter((g) => g.amor).map((g) => corto(g.name)))}. Desde mañana eres uno más del pueblo.` : ve ? 'Lo tienes apuntado en tu carta.' : Y.rol === 'lobo' ? 'Está decidido.' : `Sospechas de ${nom(j, Y.elige)}. Por la mañana se sabrá a quién señalan más los aldeanos.`}</p>
      </> : <>
        <h2 className="im-h">{T.t}</h2>
        {amigos.length > 0 && <p className="im-nota">{Y.elige ? 'Tenéis que elegir todos a la misma persona. Si se acaba el tiempo, decide la mayoría.' : 'Poneos de acuerdo: aquí ves a quién va eligiendo cada uno.'}</p>}
        <Rueda gente={sos} sel={sel} sello={T.s} notas={notas} disabled={busy} onPick={setSel} />
        <button className="cs-go lo-fijo" disabled={busy || !sel || (Y.rol === 'lobo' && sel === Y.elige)} onClick={() => hace(() => A.loboElige(j.id, j.ronda, sel))}>{!sel ? 'Elige a alguien' : Y.rol === 'lobo' && sel === Y.elige ? 'Esperando a la manada' : T.b(nom(j, sel))}</button>
      </>}
      <button className="im-btn" onClick={onTapar}>Tapar pantalla</button>
    </>
  )
}

// Une a dos, puede ser una de ellas quien dispara
function Cupido({ A, j, busy, hace }) {
  const [dos, setDos] = useState([]), pon = (id) => setDos(dos.includes(id) ? dos.filter((x) => x !== id) : [...dos.slice(-1), id])
  return <>
    <h2 className="im-h">¿A quiénes unes?</h2>
    <p className="im-nota">Toca a dos personas. Puedes ser una de ellas. Si cae una, cae la otra.</p>
    <Rueda gente={j.gente.filter((g) => !g.muerto)} sel={dos} sello="💘" disabled={busy} onPick={pon} />
    <button className="cs-go lo-fijo" disabled={busy || dos.length < 2} onClick={() => hace(() => A.loboFlecha(j.id, ...dos))}>{dos.length < 2 ? `Elige a ${dos.length ? 'otra' : 'dos'}` : `Unir a ${nom(j, dos[0])} y ${nom(j, dos[1])}`}</button>
  </>
}

// Puede ir pensando el veneno mientras los lobos eligen. Nada cuenta hasta el botón amarillo, que dice lo que va a pasar.
// plan vive en Noche: si tapa la pantalla y vuelve, sigue ahí lo que tenía elegido.
function Bruja({ A, j, busy, hace, vivos, me, plan, setPlan }) {
  const Y = j.yo, { salva, mata } = plan, quedan = Y.pociones, justa = quedan < 2, [elige, setElige] = useState(false), presa = Y.presa === me.id ? 'tu vida' : nom(j, Y.presa)
  const hago = (s, m) => [s && (Y.presa === me.id ? 'salvar tu vida' : `salvar a ${presa}`), m && `matar a ${nom(j, m)}`].filter(Boolean).join(' y ')
  if (Y.hecho) return <><h2 className="im-h">Hecho</h2><p className="im-lema">{Y.salva || Y.mata ? `Has decidido ${hago(Y.salva, Y.mata)}.` : 'Esta noche no usas ninguna poción.'}</p></>
  if (elige) return <>
    <h2 className="im-h">¿A quién matas?</h2>
    <Rueda gente={vivos} sel={mata} sello="Veneno" disabled={busy} onPick={(id) => { setPlan({ salva: salva && !justa, mata: id }); setElige(false) }} />
    <button className="im-btn" onClick={() => { setPlan({ ...plan, mata: null }); setElige(false) }}>A nadie</button>
  </>
  return <>
    <p className="lo-frascos" aria-label={`Te quedan ${quedan} pociones`}>{'🧪'.repeat(quedan)} <b>{quedan === 1 ? 'Te queda 1 poción' : `Te quedan ${quedan} pociones`}</b><small>{justa ? 'Vale para salvar o para matar, no para las dos cosas.' : 'Cada una vale para salvar o para matar.'}</small></p>
    <div className="im-caja lo-duda">
      <h3>1. {!Y.fijada ? 'Los lobos están eligiendo…' : !Y.presa ? 'Esta noche no van a por nadie' : Y.presa === me.id ? '¡Vienen a por ti!' : `Van a por ${presa}`}</h3>
      {!Y.fijada ? <p>Espera aquí: en cuanto elijan, podrás salvar a esa persona.</p> : Y.presa && <>
        <div className="lo-victima"><Muneco name={quien(j, Y.presa).name} mood="idle" /><b>{Y.presa === me.id ? '¿Te salvas?' : `¿Salvas a ${presa}?`}</b></div>
        <div className="lo-sino">{[[true, '💚 Sí'], [false, 'No']].map(([k, t]) => <button key={t} className={salva === k ? 'on' : ''} aria-pressed={salva === k} disabled={busy} onClick={() => { sfx.tap(); setPlan({ salva: k, mata: k && justa ? null : mata }) }}>{t}</button>)}</div>
      </>}
    </div>
    <div className="im-caja lo-duda">
      <h3>2. ¿Quieres matar a alguien?</h3>
      <p>A quien quieras, da igual a por quién vayan los lobos.</p>
      <div className="lo-sino"><button className={mata ? 'on' : ''} aria-pressed={!!mata} disabled={busy} onClick={() => { sfx.tap(); setElige(true) }}>☠️ {mata ? `Sí, a ${nom(j, mata)}` : 'Sí, elegir'}</button><button className={mata ? '' : 'on'} aria-pressed={!mata} disabled={busy} onClick={() => { sfx.tap(); setPlan({ ...plan, mata: null }) }}>No</button></div>
    </div>
    <button className="cs-go" disabled={busy || !Y.fijada} onClick={() => hace(() => A.loboBruja(j.id, j.ronda, salva, mata))}>{!Y.fijada ? 'Esperando a los lobos' : salva || mata ? `Confirmar: ${hago(salva, mata)}` : 'Confirmar: no hacer nada'}</button>
  </>
}

// Los que siguen vivos y los que no. Los muertos ven el papel de todos.
const Pueblo = ({ j, me, fuera }) => (
  <div className="im-gente lo-gente">{[...j.gente].sort((a, b) => !!a.muerto - !!b.muerto).map((g) => <span key={g.id} className={`${g.muerto ? 'rip' : ''} ${g.id === me.id ? 'yo' : ''}`}><Cara g={g} size={52} mood={g.muerto ? 'idle' : 'happy'} />{(g.muerto || fuera) && g.rol && <em>{ROLES[g.rol].i}{fuera && g.amor && '💘'}</em>}<b>{corto(g.name)}</b></span>)}</div>
)
const Fantasma = ({ j, me, yo }) => <>
  <p className="im-nota">{yo ? (yo.rol === 'cazador' && j.turno === me.id ? 'Te queda un disparo.' : 'Estás fuera, así que lo ves todo. Ni una palabra ni una cara rara.') : 'Puedes mirar. En cuanto acabe, apúntate a la siguiente.'}</p>
  <Pueblo j={j} me={me} fuera />
</>

// De día: qué pasó anoche, quién queda y a discutir. Sirve también para después de votar.
function Plaza(P) {
  const { j, me, vivo, busy, manda, mando } = P, dia = j.estado === 'dia', s = [...j.sucesos].reverse().find((q) => q.t === (dia ? 'noche' : 'voto') && q.r === j.ronda)
  const sueltos = j.papeles.lobo - j.gente.filter((g) => g.muerto && g.rol === 'lobo').length
  const dormir = async () => { if (await ask('¿Os vais a dormir sin echar a nadie?', { ok: 'A dormir' })) manda('noche') }
  const anula = async () => { if (await ask('¿Acabamos la partida sin terminar? Nadie suma puntos.', { ok: 'Acabarla' })) manda('anular') }
  return (
    <div className="im-centro">
      <h2 className="im-h">{dia ? 'A discutir' : 'Se hace de noche'}</h2>
      <p className="im-lema">{dia ? (s?.caen.length ? `Anoche ${s.caen.length > 1 ? 'cayeron' : 'cayó'} ${lista(s.caen.map((c) => nom(j, c.id)))}.` : 'Anoche no cayó nadie.') : s?.caen.length ? `Habéis echado a ${nom(j, s.caen[0].id)}.` : 'Hoy no habéis echado a nadie.'} {sueltos === 1 ? 'Queda un lobo suelto.' : `Quedan ${sueltos} lobos sueltos.`}</p>
      {dia && s?.dedo && !quien(j, s.dedo).muerto && <p className="im-nota">Los aldeanos sospechan sobre todo de <b>{s.dedo === me.id ? 'ti' : nom(j, s.dedo)}</b>.</p>}
      {vivo && dia && j.ronda === 1 && j.papeles.cupido && <p className="im-nota">💘 Cupido ya ha disparado. Mirad vuestra carta, por si os ha tocado.</p>}
      {vivo ? <><Carta j={j} me={me} /><Pueblo j={j} me={me} /></> : <Fantasma {...P} />}
      {mando ? <>
        <button className="cs-go" disabled={busy} onClick={() => { sfx.star(); manda(dia ? 'votar' : 'noche') }}>{dia ? '¡A votar!' : 'Que caiga la noche'}<small>{dia ? 'Cuando hayáis discutido bien' : 'Cuando estéis todos listos'}</small></button>
        <div className="im-btns">{dia && <button className="im-btn" disabled={busy} onClick={dormir}>Dormir sin votar</button>}<button className="im-btn" disabled={busy} onClick={anula}>Acabar partida</button></div>
      </> : <p className="im-nota">{nom(j, j.host)} {dia ? 'abre la votación' : 'hace caer la noche'}.</p>}
    </div>
  )
}

// Quién ha votado a quién
function Votos({ j, votos, titulo }) {
  const por = Object.entries(votos.reduce((m, v) => ({ ...m, [v.a]: [...(m[v.a] || []), v.p] }), {})).sort((a, b) => b[1].length - a[1].length)
  return <div className="im-caja im-votos">{titulo && <h3>{titulo}</h3>}{por.map(([a, ps]) => <div key={a}><b>{nom(j, +a)}</b><span>{ps.map((p) => <Cara key={p} g={quien(j, p)} size={30} />)}</span><em>{ps.length}</em></div>)}</div>
}

function Votar({ A, j, me, vivo, busy, hace, manda, mando }) {
  const voto = j.yo?.voto, e = j.empate, vivos = j.gente.filter((g) => !g.muerto), faltan = vivos.filter((g) => !j.votaron.includes(g.id))
  const cerrar = async () => { if (!faltan.length || await ask(`${lista(faltan.map((g) => corto(g.name)))}: sin votar. ¿Cerramos ya?`, { ok: 'Cerrar', cancel: 'Espero' })) manda('cerrar') }
  return (
    <div className="im-centro">
      <h2 className="im-h">{e ? '¡Empate! Se vota otra vez' : '¿A quién echáis?'}</h2>
      <p className="im-nota">{!vivo ? 'Los muertos no votan.' : voto ? `Has votado a ${nom(j, voto)}. Puedes cambiar hasta que voten todos.` : e ? `Ahora solo entre ${lista(e.entre.map((id) => (id === me.id ? 'tú' : nom(j, id))))}. Si volvéis a empatar, no sale nadie.` : 'Quien más votos tenga, fuera. Si hay empate, se vota otra vez solo entre quienes empaten. Luego se verá quién ha votado a quién.'}</p>
      <Rueda gente={vivos.filter((g) => g.id !== me.id && (!e || e.entre.includes(g.id)))} sel={voto} sello="Tu voto" disabled={!vivo || busy} onPick={(id) => hace(() => A.loboVoto(j.id, j.ronda, id))} />
      <p className="im-lema">{faltan.length ? <>Han votado {vivos.length - faltan.length} de {vivos.length}. {faltan.length <= 4 && `Faltan: ${lista(faltan.map((g) => (g.id === me.id ? 'tú' : corto(g.name))))}.`}</> : 'Contando…'}</p>
      {e && <Votos j={j} votos={e.votos} titulo="La primera votación" />}
      {vivo && <Carta j={j} me={me} />}
      {mando && <button className="im-btn" disabled={busy || !j.votaron.length} onClick={cerrar}>Cerrar la votación</button>}
    </div>
  )
}

function Cazador({ A, j, me, busy, hace, hora }) {
  const mio = j.turno === me.id, [sel, setSel] = useState(null), g = quien(j, j.turno)
  useEffect(() => { if (mio) navigator.vibrate?.([60, 50, 60]) }, [mio])
  return (
    <div className="im-centro">
      <h2 className="im-h">{mio ? 'Te queda un disparo' : `${corto(g.name)} era el cazador`}</h2>
      <p className="im-lema">{mio ? 'Elige a quién te llevas contigo.' : 'Antes de caer, se lleva a alguien por delante.'} <Reloj limite={j.limite} hora={hora} /></p>
      {mio ? <>
        <Rueda gente={j.gente.filter((q) => !q.muerto)} sel={sel} sello="¡Pum!" disabled={busy} onPick={setSel} />
        <button className="cs-go lo-fijo" disabled={busy || !sel} onClick={() => hace(() => A.loboDispara(j.id, sel))}>{sel ? `Disparar a ${nom(j, sel)}` : 'Elige a alguien'}</button>
        <button className="im-btn" disabled={busy} onClick={async () => { if (await ask('¿Bajas el arma sin disparar?', { ok: 'No disparo' })) hace(() => A.loboDispara(j.id, null)) }}>No disparar</button>
      </> : <Muneco name={g.name} className="lo-uno" mood="idle" />}
    </div>
  )
}

// Lo que pasa delante de todos sale a la vez en todos los móviles: primero la intriga, luego la cara y, dos segundos después, qué era
const TEXTO = { noche: 'Está amaneciendo…', voto: 'Contando los votos…', caza: 'El cazador apunta…' }
function Destapa({ j, me, s, hora, onSeguir }) {
  const t0 = +new Date(s.at), ahora = () => { const d = hora() - t0; return d < 0 ? 0 : !s.caen.length ? 2 : d < 2600 ? 1 : 2 }
  const [paso, setPaso] = useState(ahora), antes = useRef(null), lobo = s.caen.some((c) => c.rol === 'lobo'), n = s.caen.length
  useEffect(() => { const i = setInterval(() => setPaso(ahora()), 100); return () => clearInterval(i) }, [])
  useEffect(() => {
    const o = antes.current; antes.current = paso
    if (paso === 0) { const q = Math.min(5, Math.max(0, (t0 - hora()) / 1000)); if (s.t === 'noche') gallo(); else fanfarria.redoble(q) }
    if (paso === 1) sfx.boom()
    if (paso === 2 && o !== null && o !== 2) { if (lobo) fanfarria.tachan(true); else if (n) sfx.bad(); else sfx.level() }
  }, [paso])
  const pena = s.caen.filter((c) => c.pena), directos = s.caen.filter((c) => !c.pena)
  const quienes = lista((s.t === 'noche' ? s.caen : directos).map((c) => (c.id === me.id ? 'ti' : nom(j, c.id)))), yoCaigo = directos.some((c) => c.id === me.id)
  const titulo = paso === 0 ? TEXTO[s.t] : !n ? (s.t === 'noche' ? '¡No ha caído nadie!' : (s.empate ? '¡Otra vez empate! No sale nadie' : '¡Empate! No sale nadie'))
    : s.t === 'voto' ? (yoCaigo ? '¡Te echan a ti!' : `Echáis a ${quienes}`) : s.t === 'caza' ? `${nom(j, s.de)} dispara a ${quienes}`
      : n === 1 && yoCaigo ? 'Has caído esta noche' : `Esta noche ${n > 1 ? 'han caído' : 'ha caído'} ${lista(s.caen.map((c) => (c.id === me.id ? 'tú' : nom(j, c.id))))}`
  return (
    <div className={`im-centro im-destapa lo-destapa p${paso} ${s.t}`}>
      <h2 className="im-h">{titulo}</h2>
      <div className={`lo-caidos n${n}`}>
        {paso && n ? s.caen.map((c) => <div key={c.id} className="im-foco"><Muneco name={quien(j, c.id).name} mood="idle" />{paso === 2 && <strong className={c.rol === 'lobo' ? 'malo' : ''}>{ROLES[c.rol].uno}</strong>}</div>)
          : <div className="lo-signo">{paso ? (s.t === 'noche' ? '☀️' : '🤷') : { noche: '🐓', voto: '🗳️', caza: '🏹' }[s.t]}</div>}
      </div>
      {paso === 2 && <>
        {pena.map((c) => <p key={c.id} className="im-lema">💘 {c.id === me.id ? 'Tú caes' : `${nom(j, c.id)} cae`} de pena: Cupido {c.id === me.id ? 'te' : 'le'} había unido a {directos.length === 1 ? (directos[0].id === me.id ? 'ti' : nom(j, directos[0].id)) : 'otra persona'}.</p>)}
        {n > 0 && <p className="im-lema">{lobo ? '¡Un lobo menos!' : s.t === 'voto' ? 'No era lobo. Los lobos se frotan las patas.' : 'No era lobo.'}</p>}
        {s.votos && <Votos j={j} votos={s.votos} titulo={s.empate && 'El desempate'} />}
        <button className="cs-go" onClick={() => { sfx.tap(); onSeguir() }}>Seguir</button>
        {lobo && <Confeti power={120} y={0.35} />}
      </>}
    </div>
  )
}

function Fin({ j, me, yo, busy, manda, mando }) {
  const { ganan, cronica } = j.fin, amor = ganan === 'enamorados', lobos = j.gente.filter((g) => (amor ? g.amor : g.rol === 'lobo')), gano = yo && ganan !== 'nadie' && (amor ? !!yo.amor : (yo.rol === 'lobo') === (ganan === 'lobos'))
  useEffect(() => { if (ganan === 'lobos') [1, 3, 5].forEach((n, i) => setTimeout(() => aullar(n), i * 500)); else if (gano) fanfarria.tachan(true); else sfx.bad() }, [])
  const noche = (c) => {
    const dia = j.sucesos.filter((s) => s.r === c.r && s.t !== 'noche' && s.caen.length)
    return [
      c.amor && `Cupido une a ${lista(c.amor.map((q) => nom(j, q)))}.`,
      c.presa ? `Los lobos van a por ${nom(j, c.presa)}${c.salva ? ', pero la bruja llega a tiempo' : ''}.` : 'Los lobos no se ponen de acuerdo.',
      c.mata && `La bruja envenena a ${nom(j, c.mata)}.`, c.ve && `La vidente mira a ${nom(j, c.ve)}: ${ROLES[quien(j, c.ve).rol].uno}.`,
      ...dia.map((s) => (s.t === 'voto' ? `El pueblo echa a ${nom(j, s.caen[0].id)}.` : `${nom(j, s.de)} dispara a ${nom(j, s.caen[0].id)}.`)),
      ...j.sucesos.filter((s) => s.r === c.r).flatMap((s) => s.caen.filter((q) => q.pena).map((q) => `${nom(j, q.id)} cae de pena.`)),
    ].filter(Boolean).join(' ')
  }
  return (
    <div className="im-centro">
      <Titulo text={ganan === 'pueblo' ? '¡Gana el pueblo!' : ganan === 'lobos' ? '¡Ganan los lobos!' : amor ? '¡Gana el amor!' : 'No queda nadie'} />
      <div className="im-culpables lo-manada">{lobos.map((g) => <span key={g.id}><Muneco name={g.name} /><b>{corto(g.name)}</b></span>)}</div>
      <p className="im-nota">{amor ? 'Eran de bandos distintos y solo quedan los dos.' : lobos.length === 1 ? 'Era el lobo.' : 'Eran los lobos.'} {yo && (yo.pts ? `Sumas ${yo.pts} ${yo.pts === 1 ? 'punto' : 'puntos'}.` : 'Esta vez no sumas nada.')}</p>
      {mando ? <button className="cs-go" disabled={busy} onClick={() => { sfx.star(); manda('otra') }}>Otra partida</button> : <p className="im-nota">{yo ? `${nom(j, j.host)} monta la siguiente. No hace falta que te vuelvas a apuntar.` : `Cuando ${nom(j, j.host)} monte la siguiente, apúntate.`}</p>}
      <div className="im-caja"><h3>Quién era quién</h3><ul className="lo-quien">{[...j.gente].sort((a, b) => ORDEN.indexOf(a.rol) - ORDEN.indexOf(b.rol)).map((g) => <li key={g.id} className={g.muerto ? 'rip' : ''}><Cara g={g} size={34} mood="happy" /><b>{corto(g.name)}</b><span>{ROLES[g.rol].i} {ROLES[g.rol].uno}{g.amor && ' 💘'}</span></li>)}</ul></div>
      <div className="im-caja lo-cronica"><h3>Lo que pasó</h3>{cronica.map((c) => <p key={c.r}><b>Noche {c.r}.</b> {noche(c)}</p>)}</div>
      <Marcador j={j} me={me} />
      {gano && <Confeti power={200} rain={4} y={0.35} />}
    </div>
  )
}

const Marcador = ({ j, me }) => j.marcador?.length > 0 && (
  <div className="im-caja im-marcador"><h3>Marcador de hoy</h3>{j.marcador.map((m, i) => <div key={m.id} className={m.id === me.id ? 'yo' : ''}><i>{i > 0 && j.marcador[i - 1].pts === m.pts ? '' : i + 1}</i><Cara g={m} size={32} mood="happy" /><b>{corto(m.name)}</b><em>{m.pts}</em></div>)}<small>Solo para picaros: no cuenta para la liga.</small></div>
)

const Normas = ({ onVer }) => (
  <div className="im-centro im-normas">
    <h2 className="im-h">Cómo se juega</h2>
    <ol>
      <li><b>De noche, todos a la vez.</b> Destapa tu pantalla sin que te vean, mira tu papel, elige a alguien y vuelve a tapar.</li>
      <li><b>De día, a discutir.</b> Se ve quién ha caído y qué era. Mentir está permitido.</li>
      <li><b>A votar.</b> Quien más votos tenga, fuera. Si hay empate, se vota otra vez solo entre quienes empaten; si se repite, no sale nadie.</li>
      <li><b>Quién gana.</b> El pueblo, si caen todos los lobos. Los lobos, si llegan a ser tantos como los demás.</li>
    </ol>
    <ul className="lo-papeles">
      <li><i>🐺</i><span><b>Lobos.</b> Se conocen entre ellos y tienen que elegir todos la misma presa.</span></li>
      <li><i>🔮</i><span><b>Vidente.</b> Cada noche mira el papel de una persona.</span></li>
      <li><i>🧪</i><span><b>Bruja.</b> Sabe a por quién van. Tiene 3 pociones y cada una sirve para salvar o para matar.</span></li>
      <li><i>🏹</i><span><b>Cazador.</b> Si cae, de noche o de día, se lleva a alguien.</span></li>
      <li><i>💘</i><span><b>Cupido.</b> La primera noche une a dos. Si cae una, cae la otra. Si son lobo y pueblo, ganan quedando solo los dos.</span></li>
      <li><i>🏡</i><span><b>Aldeanos.</b> De noche dicen de quién sospechan, y por la mañana sale a quién señalan más.</span></li>
    </ul>
    <p className="im-nota">Quien cae ve el papel de todos, pero no puede decir nada. Puntos: 1 para cada uno del pueblo si gana, 2 para cada lobo si ganan ellos y 3 para los enamorados si ganan solos.</p>
    <button className="cs-go" onClick={onVer}>Entendido</button>
  </div>
)
