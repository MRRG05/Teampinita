import { Suspense, useEffect, useRef, useState } from 'react'
import { gameFor, STUDENT_GAMES } from '../games'
import { fmtDay, fmtLeft, fmtTime } from '../util'
import { DayCover, DayCoverFull, useDayCover } from './Portada'
import { Apuesta, FinalCountdown, LockScreen, TomorrowCard, useServerNow } from './Candado'
import { Avatar } from '../caras'
import { TrofeosHoy } from './Trofeos'
import { CasinoHoy } from './CasinoHoy'
import { NoticiasHoy } from './NoticiasHoy'
import EntradaComodin, { AvisoComodin } from './EntradaComodin'
import EntradaPremios from './EntradaPremios'
import { HypeHour } from './Hype'
import { TrivialJuego, TrivialPanel } from './Trivial'
import { FraseCard, useFrase } from './Frase'
import { ask, notify, SinAtras, useOcupado, useWakeLock } from '../ui'
import { RastroDelMalo } from '../hackeo'
import { RoboHoy } from '../robo'
import { InstallBanner } from '../install'
import { enablePush, pushSupported, isIOS, isStandalone } from '../push'

export default function Today({ A, me, ready: open = true, galaFor, goWall, onDay, trofeos, goTrophies, onHack, casino, goCasino, goRanking, goComodin, goPremios, robo }) {
  const [data, setData] = useState(() => A.visto('get_today')) // lo último que se vio hoy, mientras llega lo de ahora
  // La portada espera a saber si antes toca la gala de ESTE día (App va un paso por detrás cuando entra el día nuevo)
  const dayKey = data?.today?.day || (data?.season_over ? 'final' : null)
  const ready = open && (!dayKey || galaFor === dayKey)
  const [err, setErr] = useState('')
  const [playing, setPlaying] = useState(null) // {attempt_id, seed, kind, n}
  const [trivial, setTrivial] = useState(null) // trivial con reloj abierto: { directo }
  const [result, setResult] = useState(null)
  const [tease, setTease] = useState(null) // { next, offset } → el juego siguiente, sin decir de quién es
  const opens = tease?.next && new Date(tease.next.opens_at).getTime()
  const now = useServerNow(tease?.offset || 0, opens)
  const [busy, setBusy] = useState(false)
  useWakeLock(!!playing || !!trivial)
  const [pushAsk, setPushAsk] = useState(() => (pushSupported() && Notification.permission === 'default') || (isIOS() && !isStandalone()))

  const hype = !!data?.today && now >= Date.parse(data.today.close_at) && data.today.close_at < data.today.reveal_at // del cierre a la gala
  const [cover, closeCover] = useDayCover((data?.today?.counts || me.tester) && data?.today?.day, data?.today?.game_key, ready && !playing && !trivial && !result && !hype)
  useEffect(() => { if (hype) closeCover() }, [hype])

  const dia = data?.today?.day, primero = useRef({}) // la frase ya se pide al entrar: aquí, solo si después cambia algo
  const [frase, loadFrase] = useFrase(A)
  useEffect(() => { const k = dia && `${dia}${hype}`; if (primero.current.k && k && k !== primero.current.k) loadFrase(); primero.current.k = k }, [dia, hype]) // frase nueva con el día y votación al cerrarse los juegos

  const retry = useRef(0)
  useEffect(() => () => clearTimeout(retry.current), [])
  const loadTease = () => {
    const t0 = Date.now()
    clearTimeout(retry.current)
    A.teaser().then(x => setTease({ next: x.next, offset: new Date(x.now).getTime() - (t0 + Date.now()) / 2 })).catch(() => { retry.current = setTimeout(loadTease, 6000) })
  }
  const load = () => {
    loadTease()
    return A.today().then(setData).catch(e => setErr(e.message))
  }
  useEffect(() => { retryPendingFinish(A).finally(load) }, [])
  // a la hora de la gala se carga el día nuevo, pero nunca en mitad de una partida (cambiaría el juego que se está jugando)
  const lastLoad = useRef(0), retraso = useRef(Math.random() * 1500)
  useEffect(() => {
    // cada móvil con un retraso distinto (hasta segundo y medio), para que no pregunten todos en el mismo instante
    if (playing || trivial || !data?.today || new Date(data.today.reveal_at).getTime() + retraso.current > now || Date.now() - lastLoad.current < 2000) return
    lastLoad.current = Date.now(); load()
  }, [now])
  useEffect(() => { if (data) onDay?.(dayKey) }, [data?.today?.day, data?.season_over])
  // últimos 10 segundos: cuenta atrás a pantalla completa, que aguanta hasta que sale la portada del día nuevo
  const [launch, setLaunch] = useState(null)
  useEffect(() => { const left = opens - now; if (ready && !playing && !trivial && !result && left > 0 && left <= 10000) setLaunch(tease.next) }, [now])
  useEffect(() => { if (cover) setLaunch(null) }, [cover])
  useEffect(() => {
    if (!launch) return
    const t = setTimeout(() => setLaunch(null), data?.today?.day === launch.day && data.today.counts ? 2500 : 25000)
    return () => clearTimeout(t)
  }, [launch, data?.today?.day, data?.today?.counts])
  useOcupado(!!(cover || launch || result || busy))
  // Lo que falta por jugar va arriba. A quien vuelve con todo hecho le salen primero el casino y los trofeos.
  // Se decide al entrar (y con cada día nuevo), para que nada cambie de sitio mientras se está jugando.
  const orden = useRef({})
  if (data?.today && orden.current.day !== data.today.day) orden.current = { day: data.today.day, hecho: pendingToday(data)?.left === 0 }
  const countdown = launch && <FinalCountdown next={launch} left={new Date(launch.opens_at) - now} />

  if (err) return <div className="panel err">{err} <button className="btn" onClick={() => { setErr(''); load() }}>Reintentar</button></div>
  if (!data) return <div className="loading">Cargando…</div>

  if (!data.today) {
    return (
      <div className="panel center">
        {data.season_over ? (<>
          <div className="emoji-xl">🏆</div>
          <h2>¡Se acabó la liga!</h2>
          <p>Mira el <b>Ranking</b> para ver el podio final. ¡Nos vemos en la entrega de regalos!</p>
        </>) : (<>
          <div className="emoji-xl">⏳</div>
          <h2>Hoy no hay juego</h2>
          {data.next && <p>El próximo juego es el <b>{fmtDay(data.next)}</b>.</p>}
        </>)}
        {countdown}
      </div>
    )
  }

  const t = data.today
  const pushPanel = pushAsk && !(isIOS() && !isStandalone()) && (
    <div className="panel push-ask">
      <span>🔔 ¿Te avisamos cuando salga el juego y si se te olvida jugar?</span>
      <button className="btn primary small" onClick={async () => { try { await enablePush(A); notify('¡Avisos activados! 🔔') } catch (e) { notify(e.message) } setPushAsk(false) }}>Activar</button>
    </div>
  )
  const G = gameFor(t.game_key, 1)
  const G2 = t.game2_key ? gameFor(t.game2_key, 2) : null
  const atts = data.my_attempts
  const triesOf = (slot) => data.tries?.[slot - 1] || 3
  const revealIn = new Date(t.reveal_at).getTime() - now
  const closeIn = new Date(t.close_at || t.reveal_at).getTime() - now
  const theme = t.theme || {}

  async function play(kind, slot = 1) {
    const sc = atts.filter(a => a.kind === 'scored' && (a.slot || 1) === slot)
    const late = closeIn < 15 * 60000 ? ` ⚠️ Quedan solo ${fmtLeft(closeIn)} para el cierre. Si empiezas ya, puedes acabarla con calma, pero no habrá tiempo para otra.` : ''
    if (kind === 'scored' && !me.tester && !(await ask(`Vas a gastar el intento ${sc.length + 1} de ${triesOf(slot)} de este juego. No cierres la app ni bloquees el móvil hasta el final: si se corta, te devolvemos el intento, pero solo una vez por juego y día.${late} ¿Vamos?`, { ok: '¡Vamos!' }))) return
    setBusy(true)
    // descarga el juego ANTES de gastar el intento: si no se puede, no se pierde nada
    try { await (slot === 2 ? G2 : G).C.preload?.() }
    catch { setBusy(false); return notify('No se ha podido cargar el juego. Revisa la conexión y vuelve a intentarlo (no has gastado ningún intento).') }
    // el juego y su tema se guardan al empezar: si en la gala cambia el día, la partida sigue con el suyo
    try { const r = await A.start(kind, slot); setPlaying({ ...r, kind, slot, PG: slot === 2 ? G2 : G, theme: slot === 2 ? (t.theme2 || {}) : theme }) }
    catch (e) { notify(e.message); load() } finally { setBusy(false) }
  }

  async function finish(score) {
    const p = playing
    if (!p) return
    setPlaying(null)
    let saved = true
    if (p.kind === 'scored') saved = await saveFinish(A, p.attempt_id, score)
    setResult({ score, kind: p.kind, n: p.attempt_no, saved }); load()
  }

  if (playing) {
    const PG = playing.PG
    return (
      <div className="playing">
        <SinAtras />
        <div className="playing-bar">{PG.name} · {playing.kind === 'practice' ? '🧪 prueba (no puntúa)' : `🎯 intento ${playing.attempt_no} de ${triesOf(playing.slot)}`}</div>
        <Suspense fallback={<div className="loading">Cargando juego…</div>}>
          <PG.C seed={playing.seed} theme={playing.theme} onFinish={finish} />
        </Suspense>
      </div>
    )
  }

  if (trivial) return <TrivialJuego A={A} {...trivial} total={data.trivia.length} secs={data.trivia_reloj?.secs} onClose={() => { setTrivial(null); load() }} />

  async function answer(n, i) {
    const q = data.trivia[n]
    if (!me.tester && !(await ask(`¿Respuesta final: "${q.o[i]}"? No se puede cambiar.`))) return
    try { await A.answer(i, n); load() } catch (e) { notify(e.message) }
  }

  const resultPop = result && (
    <div className="panel result-pop" onClick={() => setResult(null)}>
      <div className="emoji-xl">{result.kind === 'practice' ? '🧪' : '🎉'}</div>
      <h2>{Math.round(result.score)} puntos</h2>
      <p>{result.kind === 'practice' ? 'Era la de prueba: no cuenta.' : result.saved ? `Intento ${result.n} guardado. Lo verás en la próxima actualización del ranking.` : `⚠️ No hay conexión y aún no se ha podido guardar el intento ${result.n}. No cierres sesión: se volverá a enviar solo al abrir la app con internet.`}</p>
      <button className="btn">Vale</button>
    </div>
  )

  const extras = (
    <div className="hoy-extras">
      {casino && <CasinoHoy d={casino} me={me} onOpen={goCasino} />}
      {goComodin && t.counts && <EntradaComodin A={A} onOpen={goComodin} mini />}
      {trofeos?.[me.name] && <TrofeosHoy d={trofeos[me.name]} onOpen={goTrophies} />}
    </div>
  )

  const masComodines = goComodin && t.counts && <AvisoComodin A={A} onOpen={goComodin} />
  const premios = goPremios && <EntradaPremios A={A} onOpen={goPremios} />
  const noticias = <NoticiasHoy A={A} me={me} goWall={goWall} />
  const fraseCard = <FraseCard A={A} me={me} data={frase} reload={loadFrase} now={now} />

  // El día aún no se ha abierto (antes de la liga, o un día en espera como el 1 de enero hasta las 00:30): el grupo solo ve el juego con candado
  if (!t.counts && !me.tester) {
    const primero = !tease?.next || tease.next.first
    return (
      <div className="today">
        {resultPop}
        {countdown}
        {tease?.next ? <LockScreen next={tease.next} now={now} /> : <div className="panel center"><div className="emoji-xl">🔒</div><h2>{data.last ? 'El próximo juego, en un momento' : 'La liga empieza a las 00:00'}</h2></div>}
        {tease?.next && <Apuesta A={A} next={tease.next} people={data.status} goWall={goWall} />}
        {!primero && <>{premios}{noticias}<RoboHoy r={robo} />{extras}</>}
        {pushPanel}
        <InstallBanner compact />
        {primero && <div className="panel rules">
          <h3>Mientras tanto…</h3>
          <p>Cada noche a las 22:00 se abre un día nuevo, dedicado a alguien del grupo, y tienes hasta las 21:00 del día siguiente para jugar.</p>
          <p>En cada juego hay una partida de prueba y 3 intentos que cuentan. Vale el mejor.</p>
          <p>El podio de cada día se destapa a las 22:00.</p>
        </div>}
      </div>
    )
  }

  // Del cierre a la gala: juegos cerrados y a esperar la gala
  if (hype) {
    return (
      <div className="today">
        {resultPop}
        {countdown}
        <HypeHour day={t.day} next={tease?.next} now={now} until={new Date(t.reveal_at).getTime()} goRanking={goRanking} parar={!!launch} frase={fraseCard}>
          {tease?.next && !me.tester && <Apuesta A={A} next={tease.next} people={data.status} goWall={goWall} />}
          {premios}
          {noticias}
          <RoboHoy r={robo} />
          {extras}
          {pushPanel}
        </HypeHour>
      </div>
    )
  }

  const resto = (
    <>
      {masComodines}
      {premios}
      {noticias}
      <RoboHoy r={robo} />
      {extras}
      {fraseCard}
      <RastroDelMalo hoy={t} onVer={onHack} />
      <InstallBanner compact />
      {pushPanel}
    </>
  )

  return (
    <div className="today">
      {resultPop}

      {countdown}
      {cover && <DayCoverFull today={t} me={me} G={G} onClose={closeCover} />}
      <DayCover today={t} me={me} G={G}>
        {theme.intro && <p className="dc-intro">{theme.intro}</p>}
        <div className="dc-reveal">Se cierra en <b>{fmtLeft(closeIn)}</b>{closeIn < revealIn && ` · gala a las ${fmtTime(t.reveal_at)}`}</div>
      </DayCover>

      <TodoStrip data={data} tester={me.tester} />
      {orden.current.hecho && resto}

      <GameCard slot={1} G={G} tries={triesOf(1)} atts={atts} busy={busy} play={play} tester={me.tester} />
      {G2 && <GameCard slot={2} G={G2} tries={triesOf(2)} atts={atts} busy={busy} play={play} tester={me.tester} />}

      {(data.trivia || []).length > 0 && data.trivia_reloj && <TrivialPanel A={A} data={data} tester={me.tester} reload={load} onPlay={(directo) => setTrivial({ directo })} />}
      {(data.trivia || []).length > 0 && !data.trivia_reloj && (
        <div id="trivial" className="panel tv">
          <h3>🧠 Trivial del día <small>· 2 puntos por acierto</small></h3>
          {data.trivia.map((q, n) => {
            const mine = data.my_answers?.[n]
            return (
              <div key={n} className="tv-q">
                <p className="question"><span className="tv-n">{n + 1}</span>{q.q}</p>
                <div className="tv-opts">
                  {(q.o || []).map((o, i) => (
                    <button key={i} className={`btn opt ${mine === i ? 'chosen' : ''}`} disabled={mine != null && !me.tester} onClick={() => answer(n, i)}>{o}</button>
                  ))}
                </div>
              </div>
            )
          })}
          <p className="hint">{Object.keys(data.my_answers || {}).length >= data.trivia.length ? '¡Trivial completado! Las respuestas correctas se ven tras la gala.' : 'Una sola oportunidad por pregunta. Las correctas se ven tras la gala.'}</p>
        </div>
      )}

      {!orden.current.hecho && resto}

      <div className="panel">
        <h3>¿Quién ha jugado hoy?</h3>
        <div className="status-grid">
          {data.status.map(s => (
            <div key={s.name} className={`st ${s.played ? 'ok' : ''}`}>
              <Avatar name={s.name} emoji={s.emoji} size={28} mood={s.played ? 'happy' : 'idle'} /> {s.name} <span className="ticks">{s.played ? '🎮' : '💤'}{G2 ? (s.played2 ? '🎁' : '💤') : ''}{(data.trivia || []).length ? (s.answered ? '🧠' : '') : ''}</span>
            </div>
          ))}
        </div>
        <p className="hint">Las puntuaciones de los demás se esconden hasta la gala, pero el ranking va dando pistas durante el día. 🤫</p>
      </div>

      {tease?.next && <><TomorrowCard next={tease.next} now={now} />{!me.tester && <Apuesta A={A} next={tease.next} people={data.status} goWall={goWall} />}</>}
    </div>
  )
}

function GameCard({ slot, G, tries, atts, busy, play, tester }) {
  const mine = atts.filter(a => (a.slot || 1) === slot)
  const practiceUsed = mine.some(a => a.kind === 'practice')
  const scored = mine.filter(a => a.kind === 'scored')
  const devuelto = tries > 3 && scored.length < tries && scored.some(a => !a.finished)
  const best = scored.some(a => a.finished) ? Math.max(...scored.map(a => a.score || 0)) : null
  return (
    <div id={`juego-${slot}`} className={`panel game-card ${slot === 2 ? 'alumnos' : ''}`}>
      {slot === 2 && <span className="alumnos-tag">{G.file ? '🎓 Juego extra · hecho por los alumnos de Miguel' : '⭐ Juego extra del día'}</span>}
      <h3>{slot === 2 ? `${G.icon} ${G.name}` : 'Juego 1 · tu partida de hoy'}</h3>
      {slot === 2 && G.how && <p className="hint" style={{ marginTop: 0 }}>{G.how}</p>}
      <div className="attempts">
        {Array.from({ length: tries }, (_, i) => i + 1).map(n => {
          const a = scored.find(x => x.n === n)
          return <div key={n} className={`attempt ${a ? 'used' : ''}`}>
            <span>Intento {n}</span>
            <b>{a ? (a.finished ? `${a.score} pts` : 'se cortó') : '—'}</b>
          </div>
        })}
      </div>
      {devuelto && <p className="hint">🎁 Se te cortó una partida y te hemos devuelto el intento. Si se corta otra, ya cuenta.</p>}
      {best != null && <p className="best">Tu mejor marca: <b>{best}</b> pts</p>}
      <div className="col">
        {tester && <p className="hint">🕵️ Modo pruebas: juega todas las veces que quieras, no cuenta en el ranking.</p>}
        {(!practiceUsed || tester) && <button className="btn big" disabled={busy} onClick={() => play('practice', slot)}>🧪 Partida de prueba (no puntúa)</button>}
        {scored.length < tries || tester
          ? <button className="btn primary big" disabled={busy} onClick={() => play('scored', slot)}>▶️ Jugar intento {scored.length + 1}{tester ? '' : ` de ${tries}`}</button>
          : <p className="done-msg">✅ Ya has jugado a este. ¡En la gala, más!</p>}
      </div>
    </div>
  )
}

// Lo que te queda por hacer hoy (también lo usa la app para el punto rojo de la pestaña "Hoy")
export function pendingToday(data) {
  const t = data?.today
  if (!t || Date.now() >= Date.parse(t.close_at || t.reveal_at)) return null // en la hora de hype ya no queda nada por jugar
  const atts = data.my_attempts || []
  const done = (slot) => atts.some(a => a.kind === 'scored' && (a.slot || 1) === slot)
  const nTriv = (data.trivia || []).length
  const answered = Object.keys(data.my_answers || {}).length
  const items = [{ label: 'Juego 1', to: 'juego-1', ok: done(1) }]
  if (t.game2_key) items.push({ label: 'Juego 2', to: 'juego-2', ok: done(2) })
  if (nTriv) items.push({ label: `Trivial ${Math.min(answered, nTriv)}/${nTriv}`, to: 'trivial', ok: answered >= nTriv })
  return { items, left: items.filter(i => !i.ok).length }
}

function TodoStrip({ data, tester }) {
  const p = pendingToday(data)
  if (!p || tester) return null
  return (
    <div className={`panel todo-strip ${p.left ? '' : 'all-done'}`}>
      <b>{p.left ? 'Hoy te falta:' : '¡Todo hecho hoy! 🎉'}</b>
      <div className="todo-items">{p.items.map(i => <button key={i.label} className={`todo-item ${i.ok ? 'ok' : ''}`} onClick={() => document.getElementById(i.to)?.scrollIntoView({ behavior: 'smooth', block: 'center' })}>{i.ok ? '✅' : '⏳'} {i.label}</button>)}</div>
    </div>
  )
}

// Guardar el resultado con reintentos. Si no hay red, se queda pendiente en el móvil y se reenvía al volver a abrir "Hoy".
const PENDING = 'tp_pending_finish'
const wait = (ms) => new Promise(r => setTimeout(r, ms))
async function saveFinish(A, attempt, score) {
  for (const ms of [0, 1500, 4000]) {
    await wait(ms)
    try { await A.finish(attempt, score); return true }
    catch (e) {
      if (/ya terminó/i.test(e.message)) return true // el envío anterior sí llegó
      if (e.code === 'P0001') { notify(e.message); return true } // lo ha rechazado la propia app; cualquier otro fallo (sin red, base de datos ahogada) se reintenta
    }
  }
  const list = JSON.parse(localStorage.getItem(PENDING) || '[]').filter(x => x.attempt !== attempt)
  localStorage.setItem(PENDING, JSON.stringify([...list, { attempt, score }]))
  return false
}
async function retryPendingFinish(A) {
  let list = []
  try { list = JSON.parse(localStorage.getItem(PENDING) || '[]') } catch {}
  if (!list.length) return
  const left = []
  for (const x of list) {
    try { await A.finish(x.attempt, x.score) }
    catch (e) { if (e.code !== 'P0001') left.push(x) }
  }
  if (left.length) localStorage.setItem(PENDING, JSON.stringify(left)); else localStorage.removeItem(PENDING)
}
