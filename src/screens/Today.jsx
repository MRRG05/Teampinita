import { Suspense, useEffect, useState } from 'react'
import { gameFor, STUDENT_GAMES } from '../games'
import { fmtDay, fmtLeft } from '../util'
import { ask, notify, useWakeLock } from '../ui'
import { InstallBanner } from '../install'
import { enablePush, pushSupported, isIOS, isStandalone } from '../push'

export default function Today({ A, me }) {
  const [data, setData] = useState(null)
  const [err, setErr] = useState('')
  const [playing, setPlaying] = useState(null) // {attempt_id, seed, kind, n}
  const [result, setResult] = useState(null)
  const [now, setNow] = useState(Date.now())
  const [busy, setBusy] = useState(false)
  useWakeLock(!!playing)
  const [pushAsk, setPushAsk] = useState(() => (pushSupported() && Notification.permission === 'default') || (isIOS() && !isStandalone()))

  const load = () => A.today().then(setData).catch(e => setErr(e.message))
  useEffect(() => { retryPendingFinish(A).finally(load); const i = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(i) }, [])
  // a medianoche se carga el día nuevo, pero nunca en mitad de una partida (cambiaría el juego que se está jugando)
  useEffect(() => { if (!playing && data?.today && new Date(data.today.reveal_at).getTime() <= now) load() }, [now])

  if (err) return <div className="panel err">{err} <button className="btn" onClick={() => { setErr(''); load() }}>Reintentar</button></div>
  if (!data) return <div className="loading">Cargando…</div>

  if (!data.today) {
    return (
      <div className="panel center">
        {data.season_over ? (<>
          <div className="emoji-xl">🏆</div>
          <h2>¡Se acabó la liga!</h2>
          <p>Mira el <b>Ranking</b> para ver el podio final. ¡Nos vemos en la comida!</p>
        </>) : (<>
          <div className="emoji-xl">⏳</div>
          <h2>Hoy no hay juego</h2>
          {data.next && <p>El próximo juego es el <b>{fmtDay(data.next)}</b>.</p>}
        </>)}
      </div>
    )
  }

  const t = data.today
  const G = gameFor(t.game_key, 1)
  const G2 = t.game2_key ? gameFor(t.game2_key, 2) : null
  const atts = data.my_attempts
  const revealIn = new Date(t.reveal_at).getTime() - now
  const theme = t.theme || {}

  async function play(kind, slot = 1) {
    const sc = atts.filter(a => a.kind === 'scored' && (a.slot || 1) === slot)
    const late = revealIn < 15 * 60000 ? ` ⚠️ Quedan solo ${fmtLeft(revealIn)} para medianoche: si la partida no ha terminado a las 00:20, no contará.` : ''
    if (kind === 'scored' && !me.tester && !(await ask(`Vas a gastar el intento ${sc.length + 1} de 2 de este juego. Una vez empieces, cuenta aunque salgas: no cierres la app ni bloquees el móvil hasta el final.${late} ¿Vamos?`, { ok: '¡Vamos!' }))) return
    setBusy(true)
    // descarga el juego ANTES de gastar el intento: si no se puede, no se pierde nada
    try { await (slot === 2 ? G2 : G).C.preload?.() }
    catch { setBusy(false); return notify('No se ha podido cargar el juego. Revisa la conexión y vuelve a intentarlo (no has gastado ningún intento).') }
    // el juego y su tema se guardan al empezar: si a medianoche cambia el día, la partida sigue con el suyo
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
        <div className="playing-bar">{PG.name} · {playing.kind === 'practice' ? '🧪 prueba (no puntúa)' : `🎯 intento ${playing.attempt_no} de 2`}</div>
        <Suspense fallback={<div className="loading">Cargando juego…</div>}>
          <PG.C seed={playing.seed} theme={playing.theme} onFinish={finish} />
        </Suspense>
      </div>
    )
  }

  async function answer(n, i) {
    const q = data.trivia[n]
    if (!me.tester && !(await ask(`¿Respuesta final: "${q.o[i]}"? No se puede cambiar.`))) return
    try { await A.answer(i, n); load() } catch (e) { notify(e.message) }
  }

  return (
    <div className="today">
      {result && (
        <div className="panel result-pop" onClick={() => setResult(null)}>
          <div className="emoji-xl">{result.kind === 'practice' ? '🧪' : '🎉'}</div>
          <h2>{Math.round(result.score)} puntos</h2>
          <p>{result.kind === 'practice' ? 'Era la de prueba: no cuenta.' : result.saved ? `Intento ${result.n} guardado. Los puestos se ven a medianoche.` : `⚠️ No hay conexión y aún no se ha podido guardar el intento ${result.n}. No cierres sesión: se volverá a enviar solo al abrir la app con internet.`}</p>
          <button className="btn">Vale</button>
        </div>
      )}

      <TodoStrip data={data} tester={me.tester} />

      <InstallBanner compact />

      {pushAsk && !(isIOS() && !isStandalone()) && (
        <div className="panel push-ask">
          <span>🔔 ¿Te avisamos cuando salga el juego y si se te olvida jugar?</span>
          <button className="btn primary small" onClick={async () => { try { await enablePush(A); notify('¡Avisos activados! 🔔') } catch (e) { notify(e.message) } setPushAsk(false) }}>Activar</button>
        </div>
      )}

      <div className="panel hero">
        <div className="day-label">{fmtDay(t.day)}{!t.counts && ' · 🧪 no puntúa'}</div>
        <div className="game-title">{G?.icon} {t.title || G?.name}</div>
        {t.honoree && <div className="honoree">Dedicado a <b>{t.honoree}</b></div>}
        {theme.intro && <p className="intro">{theme.intro}</p>}
        <div className="reveal">Resultados en <b>{fmtLeft(revealIn)}</b></div>
      </div>

      <GameCard slot={1} G={G} atts={atts} busy={busy} play={play} tester={me.tester} />
      {G2 && <GameCard slot={2} G={G2} atts={atts} busy={busy} play={play} tester={me.tester} />}

      {(data.trivia || []).length > 0 && (
        <div className="panel tv">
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
          <p className="hint">{Object.keys(data.my_answers || {}).length >= data.trivia.length ? '¡Trivial completado! Las respuestas correctas se ven a medianoche.' : 'Una sola oportunidad por pregunta. Las correctas se ven a medianoche.'}</p>
        </div>
      )}

      <div className="panel">
        <h3>¿Quién ha jugado hoy?</h3>
        <div className="status-grid">
          {data.status.map(s => (
            <div key={s.name} className={`st ${s.played ? 'ok' : ''}`}>
              <span>{s.emoji}</span> {s.name} <span className="ticks">{s.played ? '🎮' : '💤'}{G2 ? (s.played2 ? '🎁' : '💤') : ''}{(data.trivia || []).length ? (s.answered ? '🧠' : '') : ''}</span>
            </div>
          ))}
        </div>
        <p className="hint">Las puntuaciones de los demás se esconden hasta medianoche. 🤫</p>
      </div>
    </div>
  )
}

function GameCard({ slot, G, atts, busy, play, tester }) {
  const mine = atts.filter(a => (a.slot || 1) === slot)
  const practiceUsed = mine.some(a => a.kind === 'practice')
  const scored = mine.filter(a => a.kind === 'scored')
  const best = scored.length ? Math.max(...scored.map(a => a.score || 0)) : null
  return (
    <div className={`panel game-card ${slot === 2 ? 'alumnos' : ''}`}>
      {slot === 2 && <span className="alumnos-tag">{G.file ? '🎓 Juego extra · hecho por los alumnos de Miguel' : '⭐ Juego extra del día'}</span>}
      <h3>{slot === 2 ? `${G.icon} ${G.name}` : 'Juego 1 · tu partida de hoy'}</h3>
      {slot === 2 && G.how && <p className="hint" style={{ marginTop: 0 }}>{G.how}</p>}
      <div className="attempts">
        {[1, 2].map(n => {
          const a = scored.find(x => x.n === n)
          return <div key={n} className={`attempt ${a ? 'used' : ''}`}>
            <span>Intento {n}</span>
            <b>{a ? (a.finished ? `${a.score} pts` : 'abandonado (0)') : '—'}</b>
          </div>
        })}
      </div>
      {best != null && <p className="best">Tu mejor marca: <b>{best}</b> pts</p>}
      <div className="col">
        {tester && <p className="hint">🕵️ Modo pruebas: juega todas las veces que quieras, no cuenta en el ranking.</p>}
        {(!practiceUsed || tester) && <button className="btn big" disabled={busy} onClick={() => play('practice', slot)}>🧪 Partida de prueba (no puntúa)</button>}
        {scored.length < 2 || tester
          ? <button className="btn primary big" disabled={busy} onClick={() => play('scored', slot)}>▶️ Jugar intento {scored.length + 1}{tester ? '' : ' de 2'}</button>
          : <p className="done-msg">✅ Ya has jugado a este. ¡Mañana más!</p>}
      </div>
    </div>
  )
}

// Lo que te queda por hacer hoy (también lo usa la app para el punto rojo de la pestaña "Hoy")
export function pendingToday(data) {
  const t = data?.today
  if (!t) return null
  const atts = data.my_attempts || []
  const done = (slot) => atts.some(a => a.kind === 'scored' && (a.slot || 1) === slot)
  const nTriv = (data.trivia || []).length
  const answered = Object.keys(data.my_answers || {}).length
  const items = [{ label: 'Juego 1', ok: done(1) }]
  if (t.game2_key) items.push({ label: 'Juego 2', ok: done(2) })
  if (nTriv) items.push({ label: `Trivial ${Math.min(answered, nTriv)}/${nTriv}`, ok: answered >= nTriv })
  return { items, left: items.filter(i => !i.ok).length }
}

function TodoStrip({ data, tester }) {
  const p = pendingToday(data)
  if (!p || tester) return null
  return (
    <div className={`panel todo-strip ${p.left ? '' : 'all-done'}`}>
      <b>{p.left ? 'Hoy te falta:' : '¡Todo hecho hoy! 🎉'}</b>
      <div className="todo-items">{p.items.map(i => <span key={i.label} className={`todo-item ${i.ok ? 'ok' : ''}`}>{i.ok ? '✅' : '⏳'} {i.label}</span>)}</div>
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
      if (!/conexión|fetch|network|failed/i.test(e.message)) { notify(e.message); return true }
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
    catch (e) { if (/conexión|fetch|network|failed/i.test(e.message)) left.push(x) }
  }
  if (left.length) localStorage.setItem(PENDING, JSON.stringify(left)); else localStorage.removeItem(PENDING)
}
