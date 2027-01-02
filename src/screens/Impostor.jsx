import { useCallback, useEffect, useRef, useState } from 'react'
import { Avatar, Muneco } from '../caras'
import { corto } from '../casino'
import Confeti from '../confeti'
import { fanfarria } from '../fanfarria'
import { MuteBtn, Titulo } from '../games/portada'
import { sfx } from '../games/sfx'
import { SinAtras, ask, notify, useWakeLock } from '../ui'
import './impostor.css'

export const TEMAS = ['Team Piñita', 'Navidad', 'Comida y bebida', 'Sitios', 'Famosos y personajes', 'Cine, tele y música', 'Cosas', 'Planes']
const lista = (a) => (a.length < 2 ? a[0] || '' : `${a.slice(0, -1).join(', ')} y ${a[a.length - 1]}`)

// Cada cuánto se pregunta al servidor. Solo aprieta cuando está a punto de tocarme; si la partida se queda quieta, afloja.
function ritmo(j, me, quieta) {
  if (!j) return 6000
  let ms = { sala: 4000, pistas: 5000, votar: 3500, adivina: 3500, fin: 5000 }[j.estado] || 6000
  if (j.estado === 'pistas' && j.turno) { const o = (id) => j.gente.find((g) => g.id === id)?.orden || 99, d = o(me.id) - o(j.turno); ms = d === 1 ? 2200 : 3800 }
  return quieta > 600000 ? 20000 : quieta > 180000 ? 9000 : ms
}
// Lo que sabe el móvil de la partida. Manda la versión que tiene, y si no ha cambiado nada la respuesta son cuatro datos.
function useImpostor(A, me, inicial) {
  const [x, setX] = useState(inicial), [mal, setMal] = useState(false)
  const cur = useRef(inicial), off = useRef({ rtt: 1e9, d: 0 }), tm = useRef(), vivo = useRef(true), cambio = useRef(Date.now())
  const pide = useCallback(async () => {
    clearTimeout(tm.current)
    if (document.visibilityState !== 'visible') return
    const t0 = Date.now(), c = cur.current?.juego
    let r
    try { r = await A.impostor(c?.id ?? null, c?.v ?? null) } catch { if (vivo.current) { setMal(true); clearTimeout(tm.current); tm.current = setTimeout(pide, 3000 + Math.random() * 2500) } return }
    if (!vivo.current) return
    const rtt = Date.now() - t0
    if (r.now && rtt < off.current.rtt) off.current = { rtt, d: new Date(r.now) - (t0 + rtt / 2) }
    setMal(false)
    const ya = cur.current?.juego
    if (r.igual) { if (cur.current?.mando !== r.mando) setX(cur.current = { ...cur.current, mando: r.mando }) }
    else if (!(ya && r.juego && r.juego.id === ya.id && r.juego.v < ya.v)) { if (r.juego?.v !== ya?.v || r.juego?.id !== ya?.id) cambio.current = Date.now(); setX(cur.current = r) }
    clearTimeout(tm.current)
    tm.current = setTimeout(pide, ritmo(cur.current?.juego, me, Date.now() - cambio.current) * (0.85 + Math.random() * 0.3))
  }, [A])
  useEffect(() => {
    vivo.current = true; pide()
    const vuelve = () => document.visibilityState === 'visible' && pide()
    document.addEventListener('visibilitychange', vuelve)
    return () => { vivo.current = false; clearTimeout(tm.current); document.removeEventListener('visibilitychange', vuelve) }
  }, [pide])
  return { x, mal, pide, hora: useCallback(() => Date.now() + off.current.d, []) }
}

export default function Impostor({ A, me, inicial, onClose }) {
  const { x, mal, pide, hora } = useImpostor(A, me, inicial), j = x?.on ? x.juego : null
  const [busy, setBusy] = useState(false), [ver, setVer] = useState(null) // 'palabras' o 'normas'
  const ref = useRef(null)
  useWakeLock(true)
  useEffect(() => { const y = document.body.style.overflow; document.body.style.overflow = 'hidden'; return () => { document.body.style.overflow = y } }, [])
  const hace = async (f, luego) => { if (busy) return false; setBusy(true); let ok = true; try { await f(); luego?.() } catch (e) { ok = false; notify(e.message) } await pide(); setBusy(false); return ok }
  const manda = (que, arg) => hace(() => A.impostorMando(j.id, que, j.v, arg))

  // Votaciones que ya se han visto en este móvil: al llegar una nueva, se destapa a la vez en todos
  const [visto, setVisto] = useState(() => ({ id: j?.id, n: j?.rondas.length || 0 }))
  const vistas = visto.id === j?.id ? visto.n : 0, nueva = j?.rondas[j.rondas.length - 1]
  const destapa = j && j.rondas.length > vistas && nueva && !nueva.para // si la para el impostor no hay votos que contar
  const fase = ver || (destapa ? 'destapa' : j ? j.estado : 'nada')
  useEffect(() => { ref.current?.scrollTo(0, 0) }, [fase, j?.id])
  const estoy = !!j?.gente.some((g) => g.id === me.id), falta = x?.abre && new Date(x.abre) > hora()
  const P = { A, j, me, busy, hace, manda, mando: x?.mando, estoy, hora, setVer }
  return (
    <div className={`im-show f-${fase}`} role="dialog" aria-modal="true" aria-label="El impostor">
      <SinAtras />
      <div className="im-top">
        <button onClick={() => (ver ? setVer(null) : onClose())} aria-label={ver ? 'Volver' : 'Salir'}>{ver ? '←' : '✕'}</button>
        <span>{mal ? 'Sin conexión. Reintentando…' : j && ['pistas', 'votar', 'adivina'].includes(j.estado) && !ver ? <>Fallos {Array.from({ length: j.max_fallos }, (_, i) => <i key={i} className={i < (destapa ? j.fallos - (nueva.imp ? 0 : 1) : j.fallos) ? 'si' : ''} />)}</> : null}</span>
        {!ver && <button onClick={() => setVer('normas')} aria-label="Cómo se juega">?</button>}
        <MuteBtn className="im-mute" />
      </div>
      <div className="im-in" ref={ref}>
        {fase === 'normas' ? <Normas onVer={() => setVer(null)} />
          : fase === 'palabras' ? <Palabras A={A} />
            : fase === 'destapa' ? <Destapa key={`${j.id}-${nueva.r}`} {...P} r={nueva} onSeguir={() => setVisto({ id: j.id, n: j.rondas.length })} />
              : fase === 'nada' ? <Nada {...P} abre={falta ? x.abre : null} />
                : fase === 'sala' ? <Sala {...P} />
                  : fase === 'pistas' ? <Pistas {...P} />
                    : fase === 'votar' ? <Votar {...P} />
                      : fase === 'adivina' ? <Adivina {...P} />
                        : <Fin key={j.id} {...P} />}
      </div>
    </div>
  )
}

const nom = (j, id) => corto(j.gente.find((g) => g.id === id)?.name)
const Cara = ({ g, size = 48, ...r }) => <Avatar name={g.name} emoji={g.emoji} size={size} {...r} />
const Fila = () => <div className="im-fila" aria-hidden="true"><Muneco name="Mabel" /><Muneco name="Miguel" /><Muneco name="Antonio" className="sombra" /><Muneco name="Claudia" /><Muneco name="Pablo" /></div>
const BtnPalabras = ({ setVer, cls = 'im-btn' }) => <button className={cls} onClick={() => { sfx.tap(); setVer('palabras') }}>Meter palabras</button>

function Nada({ A, abre, busy, hace, setVer }) {
  return (
    <div className="im-centro">
      <Titulo text="El impostor" />
      <Fila />
      <p className="im-lema">Todos recibís la misma palabra menos uno, que tiene que disimular. Pillad a quien no la sepa.</p>
      {abre ? <p className="im-nota">Se abre el {new Date(abre).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/Madrid' })}. Hasta entonces, llenad el bombo con vuestras palabras.</p>
        : <button className="cs-go" disabled={busy} onClick={() => hace(() => A.impostorAbrir(false), sfx.star)}>Abrir partida</button>}
      <BtnPalabras setVer={setVer} cls={abre ? 'cs-go' : 'im-btn'} />
    </div>
  )
}

function Sala({ A, j, me, busy, hace, manda, mando, estoy, setVer }) {
  const n = j.gente.length
  const quita = async (g) => { if (g.id !== me.id && await ask(`¿Quitamos a ${corto(g.name)} de la partida?`, { ok: 'Quitar' })) hace(() => A.impostorSalir(j.id, g.id)) }
  return (
    <div className="im-centro">
      <Titulo text="El impostor" />
      <p className="im-lema">{n === 1 ? 'Hay 1 persona dentro. Hacen falta 3.' : `${n} dentro. ${n < 3 ? 'Hacen falta 3.' : `Habrá ${j.n_imp === 1 ? 'un impostor' : `${j.n_imp} impostores`}.`}`}</p>
      <div className="im-gente">{j.gente.map((g) => <button key={g.id} disabled={!mando || g.id === me.id || busy} aria-label={mando && g.id !== me.id ? `Quitar a ${corto(g.name)}` : undefined} onClick={() => quita(g)}><Cara g={g} size={54} mood="happy" />{g.id === j.host && <em>👑</em>}<b>{corto(g.name)}</b></button>)}</div>
      {!estoy && <button className="cs-go" disabled={busy} onClick={() => hace(() => A.impostorEntrar(j.id), sfx.star)}>Me apunto</button>}
      {mando ? <>
        <div className="im-caja">
          <Opcion t="Las pistas" v={j.escrito} busy={busy} op={[[false, 'De viva voz', 'Estáis todos juntos'], [true, 'Escritas', 'Hay alguien en casa']]} onPick={(v) => manda('opciones', { escrito: v })} />
          <Opcion t="Impostores" v={j.quiero} busy={busy} op={[[0, 'Auto'], [1, '1'], [2, '2'], [3, '3']]} onPick={(v) => manda('opciones', { n_imp: v })} />
          <Opcion t="El impostor sabe el tema" v={j.ayuda} busy={busy} op={[[true, 'Sí'], [false, 'No, a pelo']]} onPick={(v) => manda('opciones', { ayuda: v })} />
        </div>
        <button className="cs-go" disabled={busy || n < 3} onClick={() => { sfx.start?.(); manda('empezar') }}>Repartir la palabra</button>
      </> : estoy && <p className="im-nota">{nom(j, j.host)} reparte cuando estéis todos.<br />Las pistas serán {j.escrito ? 'escritas' : 'de viva voz'}.</p>}
      <div className="im-btns">
        <BtnPalabras setVer={setVer} />
        {mando && !j.avisado && <button className="im-btn" disabled={busy} onClick={() => hace(() => A.impostorMando(j.id, 'avisar', j.v), () => notify('Aviso enviado a los móviles de quien falta.'))}>Avisar al grupo</button>}
        {estoy && <button className="im-btn" disabled={busy} onClick={() => hace(() => A.impostorSalir(j.id))}>Me borro</button>}
      </div>
      <Marcador j={j} me={me} />
    </div>
  )
}
const Opcion = ({ t, v, op, busy, onPick }) => (
  <div className="im-op"><b>{t}</b><div>{op.map(([k, a, b]) => <button key={String(k)} className={k === v ? 'on' : ''} aria-pressed={k === v} disabled={busy} onClick={() => { if (k !== v) { sfx.tap(); onPick(k) } }}>{a}{b && <small>{b}</small>}</button>)}</div></div>
)

// La carta secreta: solo se ve mientras se mantiene pulsada. La del impostor tiene los mismos colores y el mismo tamaño, para que
// desde el sofá de al lado no se note, y no suena ni vibra distinto.
function Carta({ yo, chica }) {
  const [on, setOn] = useState(false)
  const fuera = () => setOn(false)
  useEffect(() => { window.addEventListener('blur', fuera); return () => window.removeEventListener('blur', fuera) }, [])
  if (!yo) return null
  const [a, b, c] = yo.imp ? [yo.cat ? `Tema: ${yo.cat}` : 'Tema: ni idea', 'Eres el impostor', 'Disimula, que no se note'] : [`Tema: ${yo.cat}`, yo.word, 'Da pistas sin decirla']
  return (
    <button className={`im-carta ${on ? 'on' : ''} ${chica ? 'chica' : ''}`} aria-label="Tu carta secreta: mantén pulsado para verla" onContextMenu={(e) => e.preventDefault()}
      onPointerDown={(e) => { e.currentTarget.setPointerCapture?.(e.pointerId); setOn(true); sfx.flip() }} onPointerUp={fuera} onPointerCancel={fuera} onLostPointerCapture={fuera}
      onKeyDown={(e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); setOn(true) } }} onKeyUp={fuera} onBlur={fuera}>
      {on ? <span className="im-cara"><small>{a}</small><b className={b.length > 18 ? 'largo' : ''}>{b}</b><small>{c}</small></span>
        : <span className="im-dorso"><i>🤫</i><b>Mantén pulsado</b><small>Tapa la pantalla: es tu palabra secreta</small></span>}
    </button>
  )
}

// Parar la partida y decir la palabra. Lo ven todos igual y pregunta lo mismo, para que tener el botón (o tocarlo) no delate a nadie.
function Parar({ A, j, busy, hace }) {
  const para = async () => {
    if (!await ask('¿Paras la partida para decir la palabra? Solo vale si eres el impostor: todos sabrán que eres tú y tienes un único intento.', { ok: 'Parar', cancel: 'No' })) return
    if (j.yo.imp) hace(() => A.impostorParar(j.id)); else notify('No eres el impostor, así que no ha pasado nada.')
  }
  return <button className="im-btn im-parar" disabled={busy} onClick={() => { sfx.tap(); para() }}>¡Ya sé la palabra!<small>Solo para el impostor</small></button>
}

function Pistas({ A, j, me, busy, hace, manda, mando, estoy }) {
  const yo = j.gente.find((g) => g.id === me.id), dentro = j.gente.filter((g) => !g.fuera), toca = j.turno === me.id, [t, setT] = useState('')
  const input = useRef(null)
  useEffect(() => { if (toca) { sfx.star(); navigator.vibrate?.([60, 50, 60]) } }, [toca, j.vuelta])
  const envia = async (e) => { e.preventDefault(); if (t.trim() && await hace(() => A.impostorPista(j.id, t.trim()))) setT('') }
  const deEsta = (id) => j.pistas.find((p) => p.p === id && p.v === j.vuelta)?.t, antes = (id) => j.pistas.filter((p) => p.p === id && p.v < j.vuelta).map((p) => p.t)
  const sueltos = j.n_imp - j.rondas.filter((r) => r.imp).length
  const dijo = j.rondas.length > 0 && j.gente.find((g) => g.id === j.rondas[j.rondas.length - 1].sale && g.intento)
  const anula = async () => { if (await ask('¿Acabamos la partida sin terminar? Nadie suma puntos.', { ok: 'Acabarla' })) manda('anular') }
  return (
    <div className="im-centro">
      <h2 className="im-h">{!estoy ? 'Partida en marcha' : j.escrito ? (toca ? '¡Te toca!' : j.turno ? `Le toca a ${nom(j, j.turno)}` : 'Hora de discutir') : j.ronda > 1 ? 'Otra ronda de pistas' : 'Cada uno, una pista'}</h2>
      {estoy && j.n_imp > 1 && <p className="im-nota">{sueltos === 1 ? 'Queda un impostor suelto.' : `Hay ${sueltos} impostores sueltos.`}</p>}
      {dijo && <p className="im-nota">{corto(dijo.name)} dijo «{dijo.intento}», y no era.</p>}
      {!estoy && <p className="im-nota">Puedes mirar. En cuanto acabe, apúntate a la siguiente.</p>}
      {yo?.fuera ? <p className="im-nota">{yo.imp ? 'Estás fuera: ya no das pistas ni votas.' : 'Te echaron sin tener culpa. Ya no das pistas, pero sigues votando.'}</p> : <Carta yo={j.yo} />}
      {j.yo && !yo.fuera && <Parar {...{ A, j, busy, hace }} />}
      {j.escrito && toca && <form className="im-pista" onSubmit={envia}><input ref={input} value={t} maxLength={40} autoComplete="off" enterKeyHint="send" placeholder="Tu pista, corta" aria-label="Tu pista" onChange={(e) => setT(e.target.value)} /><button className="cs-go" disabled={busy || !t.trim()}>Soltarla</button></form>}
      {!j.escrito && <p className="im-lema">{nom(j, dentro[0]?.id)} empieza y seguís este orden, en voz alta:</p>}
      {j.escrito ? <ul className="im-dichos">{dentro.map((g) => { const p = deEsta(g.id), a = antes(g.id); return <li key={g.id} className={`${j.turno === g.id ? 'toca' : ''} ${p ? 'dicho' : ''}`}><Cara g={g} size={38} mood={p ? 'happy' : 'idle'} /><b>{corto(g.name)}</b><span>{p ? <q>{p}</q> : j.turno === g.id ? <i className="im-puntos"><u /><u /><u /></i> : j.turno ? '' : <i>Se la ha saltado</i>}{a.length > 0 && <small>Antes: {a.join(', ')}</small>}</span></li> })}</ul>
        : <ol className="im-orden">{dentro.map((g, i) => <li key={g.id} className={g.id === me.id ? 'yo' : ''}><Cara g={g} size={46} mood="happy" /><em>{i + 1}</em><b>{g.id === me.id ? 'Tú' : corto(g.name)}</b></li>)}</ol>}
      {mando ? (
        j.escrito && j.turno ? <div className="im-btns">{!toca && <button className="im-btn" disabled={busy} onClick={() => manda('saltar')}>Saltar a {nom(j, j.turno)}</button>}<button className="im-btn" disabled={busy} onClick={anula}>Acabar partida</button></div>
          : <><button className="cs-go" disabled={busy} onClick={() => manda('votar')}>¡A votar!<small>Cuando hayáis discutido bien</small></button>
            <div className="im-btns">{j.escrito && <button className="im-btn" disabled={busy} onClick={() => manda('vuelta')}>Otra vuelta de pistas</button>}<button className="im-btn" disabled={busy} onClick={anula}>Acabar partida</button></div></>
      ) : (!j.turno && estoy) && <p className="im-nota">Discutid quién disimula. {nom(j, j.host)} abre la votación.</p>}
    </div>
  )
}

// Rueda de reconocimiento
function Votar({ A, j, me, busy, hace, manda, mando, estoy }) {
  const yo = j.gente.find((g) => g.id === me.id), voto = j.yo?.voto, puede = estoy && !(yo.fuera && yo.imp)
  const sos = j.gente.filter((g) => !g.fuera && g.id !== me.id), faltan = j.gente.filter((g) => !(g.fuera && g.imp) && !j.votaron.includes(g.id))
  const cerrar = async () => { if (!faltan.length || await ask(`${lista(faltan.map((g) => corto(g.name)))}: sin votar. ¿Cerramos ya?`, { ok: 'Cerrar', cancel: 'Espero' })) manda('cerrar') }
  return (
    <div className="im-centro">
      <h2 className="im-h">¿Quién es el impostor?</h2>
      <p className="im-nota">{!puede ? 'En esta votación no votas.' : voto ? `Has votado a ${nom(j, voto)}. Puedes cambiar hasta que voten todos.` : 'Toca a quien creas que disimula. Luego se verá quién ha votado a quién.'}</p>
      <div className="im-rueda">{sos.map((g) => <button key={g.id} disabled={!puede || busy} className={voto === g.id ? 'sel' : ''} aria-pressed={voto === g.id} onClick={() => { sfx.tap(); hace(() => A.impostorVoto(j.id, g.id)) }}><Muneco quieto name={g.name} mood="idle" />{voto === g.id && <i>Tu voto</i>}<b>{corto(g.name)}</b></button>)}</div>
      <p className="im-lema">{faltan.length ? <>Han votado {j.votaron.length} de {j.votan}. {faltan.length <= 4 && `Faltan: ${lista(faltan.map((g) => (g.id === me.id ? 'tú' : corto(g.name))))}.`}</> : 'Contando…'}</p>
      {j.yo && !yo.fuera && <><Carta yo={j.yo} chica /><Parar {...{ A, j, busy, hace }} /></>}
      {mando && <button className="im-btn" disabled={busy || !j.votaron.length} onClick={cerrar}>Cerrar la votación</button>}
    </div>
  )
}

// El recuento: redoble en todos los móviles, sale la cara y, dos segundos después, qué era
function Destapa({ j, me, r, hora, onSeguir }) {
  const t0 = +new Date(r.at), ahora = () => { const d = hora() - t0; return d < 0 ? 0 : r.sale == null ? 2 : d < 2600 ? 1 : 2 }
  const [paso, setPaso] = useState(ahora), g = j.gente.find((q) => q.id === r.sale), antes = useRef(null)
  useEffect(() => { const i = setInterval(() => setPaso(ahora()), 100); return () => clearInterval(i) }, [])
  useEffect(() => {
    const o = antes.current; antes.current = paso
    if (paso === 0) fanfarria.redoble(Math.min(5, Math.max(0, (t0 - hora()) / 1000)))
    if (paso === 1) sfx.boom()
    if (paso === 2 && o !== null && o !== 2) { if (r.imp) fanfarria.tachan(true); else sfx.bad() }
  }, [paso])
  const quedan = j.n_imp - j.rondas.filter((q) => q.imp).length
  const por = Object.entries(r.votos.reduce((m, v) => ({ ...m, [v.a]: [...(m[v.a] || []), v.p] }), {})).sort((a, b) => b[1].length - a[1].length)
  return (
    <div className={`im-centro im-destapa p${paso}`}>
      <h2 className="im-h">{paso === 0 ? 'Contando los votos…' : r.sale == null ? '¡Empate! No sale nadie' : r.sale === me.id ? '¡Te echan a ti!' : `Echáis a ${corto(g.name)}`}</h2>
      <div className="im-foco">{paso && g ? <Muneco name={g.name} mood={paso === 2 && !r.imp ? 'idle' : 'happy'} /> : <span className="im-duda">{paso ? '🤷' : '?'}</span>}{paso === 2 && g && <strong className={r.imp ? 'malo' : ''}>{r.imp ? 'IMPOSTOR' : 'INOCENTE'}</strong>}</div>
      {paso === 2 && <>
        <p className="im-lema">{r.imp ? (quedan ? `¡Bien visto! ${quedan === 1 ? 'Queda otro impostor' : `Quedan otros ${quedan}`}.` : '¡Bien visto!') : j.estado === 'fin' ? 'Y era vuestro último fallo.' : r.sale == null ? 'Cuenta como fallo.' : 'Os habéis equivocado. Un fallo más.'}</p>
        <div className="im-caja im-votos">{por.map(([a, ps]) => <div key={a}><b>{nom(j, +a)}</b><span>{ps.map((p) => <Cara key={p} g={j.gente.find((q) => q.id === p)} size={30} />)}</span><em>{ps.length}</em></div>)}</div>
        <button className="cs-go" onClick={() => { sfx.tap(); onSeguir() }}>Seguir</button>
        {r.imp && <Confeti power={120} y={0.35} />}
      </>}
    </div>
  )
}

function Adivina({ A, j, me, busy, hace, manda, mando }) {
  const mio = j.adivina === me.id, [t, setT] = useState(''), g = j.gente.find((q) => q.id === j.adivina), para = j.rondas[j.rondas.length - 1]?.para
  useEffect(() => { if (para) { sfx.boom(); navigator.vibrate?.([80, 60, 160]) } }, [])
  return (
    <div className="im-centro">
      <h2 className="im-h">{para ? (mio ? 'Has parado la partida' : `¡${corto(g.name)} para la partida!`) : mio ? 'Te queda una bala' : `A ${corto(g.name)} le queda una bala`}</h2>
      <div className="im-foco"><Muneco name={g.name} />{para && <strong className="malo">IMPOSTOR</strong>}</div>
      <p className="im-lema">{mio ? `Di qué palabra es. Si la aciertas, ${j.n_imp > 1 ? 'ganáis los impostores' : 'ganas'}.${para ? ' Si fallas, estás fuera.' : ''}` : para ? 'Dice que sabe la palabra. Si acierta, gana. Si falla, está fuera. Que nadie se la sople.' : 'Si acierta la palabra, gana igual. Que nadie se la sople.'}</p>
      {mio && <form className="im-pista" onSubmit={(e) => { e.preventDefault(); if (t.trim()) hace(() => A.impostorAdivina(j.id, t.trim())) }}><input value={t} maxLength={40} autoComplete="off" enterKeyHint="send" placeholder={j.yo.cat ? `Tema: ${j.yo.cat}` : 'La palabra era…'} aria-label="La palabra que crees que era" onChange={(e) => setT(e.target.value)} /><button className="cs-go" disabled={busy || !t.trim()}>Es esa</button></form>}
      {j.pistas.length > 0 && <div className="im-caja im-repaso">{j.pistas.map((p, i) => <span key={i}>{p.t}</span>)}</div>}
      {(mando || mio) && <button className="im-btn" disabled={busy} onClick={async () => { if (await ask(mio ? '¿Te rindes sin decir ninguna?' : `¿${corto(g.name)} se rinde?`, { ok: 'Se rinde', cancel: 'No' })) mio && !mando ? hace(() => A.impostorAdivina(j.id, '¡Me rindo!')) : manda('rendir') }}>{mio ? 'Me rindo' : 'Se rinde'}</button>}
    </div>
  )
}

function Fin({ A, j, me, busy, hace, manda, mando, estoy, setVer }) {
  const imps = j.gente.filter((g) => g.imp), yo = j.gente.find((g) => g.id === me.id), grupo = j.fin.ganan === 'grupo', gano = yo && yo.imp !== grupo, dijo = imps.filter((g) => g.intento)
  useEffect(() => { if (gano) fanfarria.tachan(true); else sfx.bad() }, [])
  return (
    <div className="im-centro">
      <Titulo text={grupo ? (imps.length > 1 ? '¡Cazados!' : '¡Cazado!') : imps.length > 1 ? 'Ganan los impostores' : 'Gana el impostor'} />
      <div className="im-culpables">{imps.map((g) => <span key={g.id}><Muneco name={g.name} /><b>{corto(g.name)}</b></span>)}</div>
      <div className="im-era"><small>La palabra era</small><b className={j.fin.word.length > 18 ? 'largo' : ''}>{j.fin.word}</b>{j.fin.de && <small>La metió {corto(j.fin.de)}</small>}</div>
      {dijo.map((g) => <p key={g.id} className="im-nota">{corto(g.name)} dijo: «{g.intento}»</p>)}
      {mando && grupo && dijo.length > 0 && <button className="im-btn" disabled={busy} onClick={async () => { if (await ask('¿Le dais por buena la palabra? Pasa a ganar el impostor.', { ok: 'Vale, es buena' })) manda('buena') }}>Dársela por buena</button>}
      {yo && <p className="im-lema">{yo.pts ? `Sumas ${yo.pts} ${yo.pts === 1 ? 'punto' : 'puntos'}` : 'Esta vez no sumas nada'}</p>}
      {mando ? <button className="cs-go" disabled={busy} onClick={() => { sfx.star(); manda('otra') }}>Otra partida</button> : <p className="im-nota">{estoy ? `${nom(j, j.host)} monta la siguiente. No hace falta que te vuelvas a apuntar.` : `Cuando ${nom(j, j.host)} monte la siguiente, apúntate.`}</p>}
      <BtnPalabras setVer={setVer} />
      <Marcador j={j} me={me} />
      {gano && <Confeti power={200} rain={4} y={0.35} />}
    </div>
  )
}

const Marcador = ({ j, me }) => j.marcador?.length > 0 && (
  <div className="im-caja im-marcador"><h3>Marcador de hoy</h3>{j.marcador.map((m, i) => <div key={m.id} className={m.id === me.id ? 'yo' : ''}><i>{i > 0 && j.marcador[i - 1].pts === m.pts ? '' : i + 1}</i><Cara g={m} size={32} mood="happy" /><b>{corto(m.name)}</b><em>{m.pts}</em></div>)}<small>Solo para picaros: no cuenta para la liga.</small></div>
)

function Palabras({ A }) {
  const [d, setD] = useState(null), [t, setT] = useState(''), [cat, setCat] = useState(TEMAS[0]), [busy, setBusy] = useState(false), [ok, setOk] = useState('')
  const carga = () => A.impostorPalabras().then(setD).catch((e) => notify(e.message))
  useEffect(() => { carga() }, [])
  const mete = async (e) => {
    e.preventDefault(); const w = t.trim(); if (!w || busy) return
    setBusy(true); setOk('')
    try { await A.impostorPalabra(w, cat); sfx.star(); setT(''); setOk(`«${w}», al bombo`); await carga() } catch (er) { notify(er.message) }
    setBusy(false)
  }
  const quita = async (w) => { setBusy(true); try { await A.impostorQuitar(w.id); sfx.tap() } catch (e) { notify(e.message) } await carga(); setBusy(false) }
  return (
    <div className="im-centro">
      <h2 className="im-h">Meted vuestras palabras</h2>
      <p className="im-nota">Nadie las ve hasta que salen, ni siquiera quien lleva la partida. Si sale una tuya, no te tocará ser el impostor.</p>
      <form className="im-pista col" onSubmit={mete}>
        <input value={t} maxLength={40} autoComplete="off" enterKeyHint="done" placeholder="Una persona, un sitio, una anécdota…" aria-label="Palabra nueva" onChange={(e) => { setT(e.target.value); setOk('') }} />
        <div className="im-temas" role="group" aria-label="Tema">{TEMAS.map((c) => <button type="button" key={c} className={c === cat ? 'on' : ''} aria-pressed={c === cat} onClick={() => { sfx.tap(); setCat(c) }}>{c}</button>)}</div>
        <button className="cs-go" disabled={busy || t.trim().length < 2}>Al bombo</button>
      </form>
      <p className="im-lema" role="status">{ok || (d ? `Hay ${d.total} palabras. ${d.grupo === 1 ? 'Una la ha puesto el grupo.' : d.grupo ? `${d.grupo} las ha puesto el grupo.` : 'Del grupo, todavía ninguna.'}` : 'Mirando el bombo…')}</p>
      {d?.mias.length > 0 && <div className="im-caja im-mias"><h3>Las tuyas</h3>{d.mias.map((w) => <div key={w.id}><span><b>{w.word}</b><small>{w.cat}</small></span>{w.salio ? <em>Ya salió</em> : <button disabled={busy} aria-label={`Quitar ${w.word}`} onClick={() => quita(w)}>✕</button>}</div>)}</div>}
    </div>
  )
}

const Normas = ({ onVer }) => (
  <div className="im-centro im-normas">
    <h2 className="im-h">Cómo se juega</h2>
    <ol>
      <li><b>Mira tu carta en secreto.</b> Todos tenéis la misma palabra menos el impostor, que solo sabe el tema.</li>
      <li><b>Da una pista.</b> Una palabra o dos. Si es muy clara, se la regalas al impostor. Si es muy rara, sospecharán de ti.</li>
      <li><b>Discutid y votad.</b> Quien más votos tenga, fuera. Un empate cuenta como fallo.</li>
      <li><b>Cuidado con fallar.</b> Con 2 fallos gana el impostor. Si sois 5 o menos, con uno.</li>
      <li><b>La última bala.</b> El impostor pillado puede decir la palabra. Si la acierta, gana.</li>
      <li><b>Parar la partida.</b> Si el impostor cree que ya la sabe, puede pararla y decirla. Se descubre y solo tiene un intento: si falla, está fuera.</li>
    </ol>
    <p className="im-nota">Si hay varios impostores, no saben quiénes son los demás. Puntos: 1 por cada voto a un impostor, 1 más si gana el grupo, y 3 para cada impostor si ganan ellos.</p>
    <button className="cs-go" onClick={onVer}>Entendido</button>
  </div>
)
