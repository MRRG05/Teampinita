import { useEffect, useState } from 'react'
import { GAMES } from '../games'
import { fmtDay } from '../util'
import { ask, notify } from '../ui'
import PremiosAdmin from './PremiosAdmin'

export default function Admin({ A }) {
  const [o, setO] = useState(null)
  const [err, setErr] = useState('')
  const [edit, setEdit] = useState(null)
  const load = () => A.adminOverview().then(setO).catch(e => setErr(e.message))
  useEffect(() => { load() }, [])
  if (err) return <div className="panel err">{err}</div>
  if (!o) return <div className="loading">Cargando…</div>

  const pinsText = o.players.map(p => `${p.name}: ${p.pin}`).join('\n')
  return (
    <div>
      <div className="panel">
        <h3>👀 Hoy en directo (solo tú lo ves)</h3>
        <table className="rank"><tbody>
          {(o.today_results || []).filter(r => r.best != null || r.best2 != null || r.answered).map(r => (
            <tr key={r.name}><td>{r.rank ?? '—'}</td><td>{r.name}</td><td className="num">{r.best ?? '—'}</td><td className="num">{r.best2 ?? ''}</td><td>{r.answered ? (r.correct ? '✅' : '❌') : ''}</td><td className="num"><b>{r.total}</b></td></tr>
          ))}
        </tbody></table>
        {!(o.today_results || []).some(r => r.best != null || r.best2 != null || r.answered) && <p className="hint">Nadie ha jugado aún hoy.</p>}
      </div>

      <PremiosAdmin A={A} />

      <Attempts A={A} o={o} load={load} />

      <div className="panel">
        <h3>📅 Jornadas</h3>
        {o.days.map(d => (
          <div key={d.day} className="admin-day">
            <div>
              <b>{fmtDay(d.day)}</b>{!d.counts && ' 🧪'}<br />
              <small>{GAMES[d.game_key]?.icon} {d.title}{d.game2_key ? ` + 🎓 ${d.title2}` : ''} {d.honoree ? `· ${d.honoree}` : '· sin dedicar'} {d.trivia?.length ? `· 🧠${d.trivia.length}` : d.question ? '· ❓1' : '· sin trivial'}</small><br />
              <small>Resultados: {new Date(d.reveal_at).toLocaleString('es-ES', { timeZone: 'Europe/Madrid' })}</small>
            </div>
            <div className="admin-btns">
              <button className="btn" onClick={() => setEdit(toForm(d))}>Editar</button>
              <button className="btn" onClick={() => { location.href = `/?demo=${d.game_key}&theme=${encodeURIComponent(JSON.stringify(d.theme || {}))}` }}>▶️ Probar</button>
              {d.game2_key && <button className="btn" onClick={() => { location.href = `/?demo=${d.game2_key}${d.theme2 ? '&theme=' + encodeURIComponent(JSON.stringify(d.theme2)) : ''}` }}>▶️ Probar 2º</button>}
              <button className="btn" onClick={async () => { if (await ask(`¿Revelar ya los resultados del ${fmtDay(d.day)}? Se cierra el juego de ese día.`)) { await A.adminReveal(d.day).catch(e => notify(e.message)); load() } }}>Revelar ya</button>
            </div>
          </div>
        ))}
      </div>

      {edit && <DayEditor A={A} f={edit} setF={setEdit} done={() => { setEdit(null); load() }} />}

      <Players A={A} o={o} load={load} pinsText={pinsText} />
      <Bonus A={A} o={o} load={load} />
      <Copias A={A} />
    </div>
  )
}

// La copia de cada noche (supabase/125_copias.sql). Se avisa si lleva más de un día sin hacerse
function Copias({ A }) {
  const [c, setC] = useState(null)
  useEffect(() => { A.adminCopias().then(setC).catch(() => {}) }, [])
  if (!c) return null
  const vieja = !c.ultima || Date.now() - Date.parse(c.ultima) > 26 * 3600e3
  return (
    <div className="panel">
      <h3>💾 Copia de seguridad</h3>
      <p>{vieja ? '⚠️ ' : '✅ '}{c.ultima ? `La última es del ${new Date(c.ultima).toLocaleString('es-ES', { timeZone: 'Europe/Madrid', weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}.` : 'Todavía no hay ninguna.'}{vieja && c.ultima && ' Esta noche no se ha hecho: díselo a Claude.'}</p>
      <p className="hint">Se hace sola cada noche y se guardan las 14 últimas{c.noches > 0 && `. Ahora hay ${c.noches}, y ocupan ${(c.kb / 1024).toLocaleString('es-ES', { maximumFractionDigits: 1 })} MB`}.</p>
    </div>
  )
}

function toForm(d) {
  const t = d.theme || {}
  const opts = [...(d.options || []), '', '', '', ''].slice(0, 4)
  return {
    _theme: t, day: d.day, game_key: d.game_key, title: d.title || '', honoree: d.honoree || '', intro: t.intro || '',
    target: t.target || '', bad: t.bad || '', emojis: (t.emojis || []).join(' '), words: (t.words || []).join(', '),
    question: d.question || '', question_honoree: d.question_honoree || '', options: opts, correct_index: d.correct_index ?? 0,
    reveal_at: toLocalInput(d.reveal_at),
  }
}
function toLocalInput(ts) {
  const s = new Date(ts).toLocaleString('sv-SE', { timeZone: 'Europe/Madrid' }) // 2026-12-21 00:00:00
  return s.slice(0, 16).replace(' ', 'T')
}

function DayEditor({ A, f, setF, done }) {
  const set = (k, v) => setF({ ...f, [k]: v })
  const G = GAMES[f.game_key]
  async function save() {
    const options = f.options.map(s => s.trim()).filter(Boolean)
    if (f.question && options.length < 2) return notify('La pregunta necesita al menos 2 opciones.')
    // conserva claves del tema que el editor no muestra (decoys, hero…)
    const theme = { ...(f._theme || {}) }
    for (const k of ['intro', 'target', 'bad', 'emojis', 'words']) delete theme[k]
    if (f.intro) theme.intro = f.intro
    if (f.target) theme.target = f.target.trim()
    if (f.bad) theme.bad = f.bad.trim()
    const em = [...new Intl.Segmenter().segment(f.emojis.replace(/\s/g, ''))].map(x => x.segment)
    if (em.length) theme.emojis = em
    const w = f.words.split(/[,\n]/).map(s => s.trim()).filter(Boolean)
    if (w.length) theme.words = w
    // la hora se escribe en hora de Madrid (UTC+1 en diciembre)
    const reveal_at = f.reveal_at ? f.reveal_at + ':00+01:00' : null
    try {
      await A.adminSaveDay({ day: f.day, game_key: f.game_key, title: f.title, honoree: f.honoree || null, theme,
        question: f.question, question_honoree: f.question_honoree || null, options: f.question ? options : null,
        correct_index: f.question ? Math.min(f.correct_index, options.length - 1) : null, reveal_at })
      notify('Guardado ✅'); done()
    } catch (e) { notify(e.message) }
  }
  return (
    <div className="modal-bg">
      <div className="modal editor">
        <h3>Editar {fmtDay(f.day)}</h3>
        <label>Minijuego</label>
        <select value={f.game_key} onChange={e => set('game_key', e.target.value)}>
          {Object.entries(GAMES).map(([k, g]) => <option key={k} value={k}>{g.icon} {g.name}</option>)}
        </select>
        <label>Título</label><input value={f.title} onChange={e => set('title', e.target.value)} />
        <label>Dedicado a</label><input value={f.honoree} onChange={e => set('honoree', e.target.value)} placeholder="p. ej. Mario" />
        <label>Texto de presentación</label><textarea value={f.intro} onChange={e => set('intro', e.target.value)} placeholder="p. ej. Hoy Mario, nuestro fontanero, necesita que cojas todas las llaves inglesas…" />
        <label>Emoji principal (objetivo)</label><input value={f.target} onChange={e => set('target', e.target.value)} placeholder="🔧" />
        {['punteria', 'atrapa'].includes(f.game_key) && <><label>Emoji malo (resta)</label><input value={f.bad} onChange={e => set('bad', e.target.value)} placeholder="🪨" /></>}
        {['memoria', 'atrapa'].includes(f.game_key) && <><label>Emojis del tema ({f.game_key === 'memoria' ? '8' : '1-3'})</label><input value={f.emojis} onChange={e => set('emojis', e.target.value)} placeholder="🔧 🪛 🚿 🛁 🚽 🧰 🔩 💧" /></>}
        {f.game_key === 'palabras' && <><label>Palabras (separadas por comas, mínimo 5)</label><textarea value={f.words} onChange={e => set('words', e.target.value)} placeholder="TUBERIA, GRIFO, LLAVE…" /></>}
        <hr />
        <label>❓ Pregunta del día (opcional)</label><textarea value={f.question} onChange={e => set('question', e.target.value)} />
        <label>Pregunta sobre</label><input value={f.question_honoree} onChange={e => set('question_honoree', e.target.value)} placeholder="p. ej. Paula" />
        {f.options.map((op, i) => (
          <div className="row" key={i}>
            <input type="radio" name="correct" checked={f.correct_index === i} onChange={() => set('correct_index', i)} title="Correcta" />
            <input value={op} onChange={e => { const o = [...f.options]; o[i] = e.target.value; set('options', o) }} placeholder={`Opción ${i + 1}`} />
          </div>
        ))}
        <p className="hint">Marca con el círculo la respuesta correcta.</p>
        <label>Se revelan los resultados (hora de Madrid)</label>
        <input type="datetime-local" value={f.reveal_at} onChange={e => set('reveal_at', e.target.value)} />
        <div className="row center">
          <button className="btn" onClick={() => setF(null)}>Cancelar</button>
          <button className="btn primary" onClick={save}>Guardar</button>
        </div>
        {G && <p className="hint">Juego: {G.name}</p>}
      </div>
    </div>
  )
}

function Players({ A, o, load, pinsText }) {
  const [name, setName] = useState('')
  return (
    <div className="panel">
      <h3>👥 Jugadores y PINs</h3>
      <table className="rank"><tbody>
        {o.players.map(p => (
          <tr key={p.id}><td>{p.emoji} {p.name}{p.is_admin && ' 👑'}</td><td className="num"><code>{p.pin}</code></td>
            <td><button className="btn small" onClick={async () => {
              const np = String(Math.floor(1000 + Math.random() * 9000))
              if (await ask(`¿Nuevo PIN para ${p.name}: ${np}?`)) { await A.adminSetPin(p.id, np).catch(e => notify(e.message)); load() }
            }}>Nuevo PIN</button></td></tr>
        ))}
      </tbody></table>
      <button className="btn" onClick={() => navigator.clipboard.writeText(pinsText).then(() => notify('Lista copiada. Mándale a cada uno SOLO su PIN por privado.'))}>📋 Copiar lista de PINs</button>
      <div className="row">
        <input value={name} onChange={e => setName(e.target.value)} placeholder="Nombre del nuevo jugador" />
        <button className="btn" disabled={!name.trim()} onClick={async () => {
          const np = String(Math.floor(1000 + Math.random() * 9000))
          try { await A.adminAddPlayer(name, np); notify(`${name} añadido con PIN ${np}`); setName(''); load() } catch (e) { notify(e.message) }
        }}>Añadir</button>
      </div>
    </div>
  )
}

function Bonus({ A, o, load }) {
  const [pid, setPid] = useState('')
  const [pts, setPts] = useState('')
  const [why, setWhy] = useState('')
  return (
    <div className="panel">
      <h3>➕ Puntos extra / desempate</h3>
      <p className="hint">Para el desempate final o corregir algo. Se ven en el ranking con su motivo. Usa negativo para quitar.</p>
      <select value={pid} onChange={e => setPid(e.target.value)}>
        <option value="">Elige jugador…</option>
        {o.players.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
      </select>
      <div className="row">
        <input inputMode="numeric" value={pts} onChange={e => setPts(e.target.value.replace(/[^\d-]/g, ''))} placeholder="Puntos" style={{ width: 90 }} />
        <input value={why} onChange={e => setWhy(e.target.value)} placeholder="Motivo" />
      </div>
      <button className="btn primary" disabled={!pid || !pts || !why} onClick={async () => {
        try { await A.adminBonus(+pid, +pts, why); notify('Puntos añadidos ✅'); setPts(''); setWhy(''); load() } catch (e) { notify(e.message) }
      }}>Añadir puntos</button>
    </div>
  )
}

// Intentos de hoy con su duración. La nota la manda el móvil, así que se marcan las raras para revisarlas.
function Attempts({ A, o, load }) {
  const list = o.today_attempts || []
  if (!list.length) return null
  const fmt = (s) => s == null ? '—' : s < 60 ? `${s}s` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
  const flags = (a) => {
    const f = []
    if (a.finished && a.secs != null && a.secs < 20 && a.score > 0) f.push(`muy rápida (${a.secs}s)`)
    const others = list.filter(x => x.slot === a.slot && x.finished && x.id !== a.id).map(x => x.score || 0).sort((x, y) => y - x)
    if (others.length >= 2 && a.score > 0 && a.score > 2 * Math.max(others[0], 1)) f.push('más del doble que el resto')
    return f
  }
  return (
    <div className="panel">
      <h3>🕵️ Intentos de hoy</h3>
      <p className="hint" style={{ marginTop: 0 }}>Se marcan en rojo las partidas sospechosas. «Anular» deja ese intento en 0 (sigue contando como jugado).</p>
      <table className="att-list"><tbody>
        {list.map(a => {
          const f = flags(a)
          return (
            <tr key={a.id} className={f.length ? 'sus' : ''}>
              <td>{a.emoji} {a.name}<small> · J{a.slot} #{a.n}</small>{f.map(x => <span key={x} className="att-flag">⚠️ {x}</span>)}</td>
              <td className="num"><b>{a.finished ? a.score : '…'}</b></td>
              <td className="num">{fmt(a.secs)}</td>
              <td>{a.finished && a.score > 0 && <button className="btn small" onClick={async () => {
                if (await ask(`¿Anular el intento ${a.n} del juego ${a.slot} de ${a.name} (${a.score} pts)? Se queda en 0.`, { ok: 'Anular' })) { await A.adminVoid(a.id).catch(e => notify(e.message)); load() }
              }}>Anular</button>}</td>
            </tr>
          )
        })}
      </tbody></table>
    </div>
  )
}
