import { Suspense, useEffect, useState } from 'react'
import { gameFor } from '../games'
import { fmtShort } from '../util'
import { useWakeLock } from '../ui'

// Salón de juegos: cada juego se desbloquea cuando se revelan los resultados de su día
// (ya nadie puede cambiar esa puntuación). Se juega libre: no cuenta para la liga.
const bestKey = (k) => `tp_arcade_best_${k}`
const getBest = (k) => +localStorage.getItem(bestKey(k)) || 0

export default function Arcade({ A }) {
  const [b, setB] = useState(null)
  const [err, setErr] = useState('')
  const [playing, setPlaying] = useState(null) // { G, theme, key, seed }
  const [result, setResult] = useState(null)
  useWakeLock(!!playing)
  useEffect(() => { A.board().then(setB).catch(e => setErr(e.message)) }, [])

  if (err) return <div className="panel err">{err}</div>
  if (!b) return <div className="loading">Cargando…</div>

  // lista de juegos desbloqueados (sin repetir el mismo juego con el mismo tema)
  const list = []
  const seen = new Set()
  for (const d of b.days) {
    for (const slot of [1, 2]) {
      const key = slot === 1 ? d.game_key : d.game2_key
      if (!key) continue
      const G = gameFor(key, slot)
      if (!G) continue
      const theme = (slot === 1 ? d.theme : d.theme2) || {}
      const id = `${key}:${slot === 1 ? JSON.stringify(theme) : ''}`
      if (seen.has(id)) continue
      seen.add(id)
      list.push({ id: `${d.day}-${slot}`, key: slot === 1 ? `${key}-${d.day}` : key, G, theme, slot, day: d.day, title: slot === 1 ? d.title || G.name : d.title2 || G.name, honoree: slot === 1 ? d.honoree : null })
    }
  }

  function finish(score) {
    const k = playing.key, prev = getBest(k), s = Math.round(score)
    if (s > prev) localStorage.setItem(bestKey(k), String(s))
    setResult({ score: s, record: s > prev, prev, title: playing.title })
    setPlaying(null)
  }

  if (playing) {
    const PG = playing.G
    return (
      <div className="playing">
        <div className="playing-bar">🕹️ Salón · {playing.title} · juego libre <button className="arc-exit" onClick={() => setPlaying(null)}>✕</button></div>
        <Suspense fallback={<div className="loading">Cargando juego…</div>}>
          <PG.C key={playing.seed} seed={playing.seed} theme={playing.theme} onFinish={finish} />
        </Suspense>
      </div>
    )
  }

  return (
    <div>
      <div className="panel center">
        <h2>🕹️ Salón de juegos</h2>
        <p className="hint">Cuando se revelan los resultados de un día, sus juegos se desbloquean aquí para jugar las veces que quieras. No cuentan para la liga: solo para tu récord.</p>
      </div>
      {result && (
        <div className="panel result-pop" onClick={() => setResult(null)}>
          <div className="emoji-xl">{result.record ? '🏆' : '🎮'}</div>
          <h2>{result.score} puntos</h2>
          <p>{result.record ? (result.prev ? `¡Nuevo récord! Antes tenías ${result.prev}.` : '¡Primer récord en este juego!') : `Tu récord sigue en ${result.prev}.`}</p>
          <button className="btn">Vale</button>
        </div>
      )}
      {list.length === 0 && (
        <div className="panel center">
          <div className="emoji-xl">🔒</div>
          <p>Aún no hay juegos desbloqueados. Se abren a medianoche, cuando salen los resultados de cada jornada de la liga.</p>
        </div>
      )}
      <div className="arc-grid">
        {list.map(it => {
          const best = getBest(it.key)
          return (
            <button key={it.id} className={`arc-card ${it.slot === 2 ? 'alumnos' : ''}`} onClick={() => { setResult(null); setPlaying({ ...it, seed: Math.floor(Math.random() * 1e9) }) }}>
              <span className="arc-icon">{it.theme.hero || it.G.icon}</span>
              <b>{it.title}</b>
              <small>{fmtShort(it.day)}{it.honoree ? ` · ${it.honoree}` : ''}{it.slot === 2 ? ' · 🎓 alumnos' : ''}</small>
              <span className="arc-best">{best ? `🏆 ${best}` : '▶ Jugar'}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
