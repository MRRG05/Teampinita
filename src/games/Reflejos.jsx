import { useEffect, useRef, useState } from 'react'
import { makeRng } from './rng'
import { Ready } from './common'

const ROUNDS = 5
const rating = (ms) => ms < 260 ? ['⚡ ¡RAYO DE RUDOLPH!', '#ffe066'] : ms < 340 ? ['🔥 ¡Rapidísimo!', '#7dffb0'] : ms < 450 ? ['👍 Bien', '#c8f0ff'] : ms < 650 ? ['🐢 Algo lento…', '#ffc58a'] : ['🐌 ¿Estabas comiendo turrón?', '#ff9b9b']

// Espera a que aparezca el objetivo y toca la pantalla lo antes posible.
// Trampas: si aparece un señuelo y tocas, esa ronda vale 0. Tocar antes de tiempo también.
export default function Reflejos({ seed, theme, onFinish }) {
  const target = theme.target || '🦌'
  const decoys = theme.decoys?.length ? theme.decoys : ['⛄', '🐧', '🎅']
  const plan = useRef(null)
  if (!plan.current) {
    const r = makeRng(seed)
    plan.current = Array.from({ length: ROUNDS }, (_, i) => {
      const delay = 1600 + r.next() * 2600
      const nd = i === 0 ? 0 : r.int(0, 2)
      const ds = []
      for (let k = 0; k < nd; k++) {
        const at = 500 + r.next() * (delay - 1500)
        if (ds.every(d => Math.abs(d.at - at) > 900)) ds.push({ at, e: r.pick(decoys), x: 20 + r.next() * 60, y: 25 + r.next() * 40 })
      }
      return { delay, decoys: ds, x: 20 + r.next() * 60, y: 25 + r.next() * 40 }
    })
  }
  const [started, setStarted] = useState(false)
  const [round, setRound] = useState(0)
  const [phase, setPhase] = useState('wait') // wait | decoy | go | result | summary
  const [decoy, setDecoy] = useState(null)
  const [res, setRes] = useState(null) // {ms, pts, label, color, fail}
  const [history, setHistory] = useState([])
  const shownAt = useRef(0)
  const timers = useRef([])
  const phaseRef = useRef('wait'); phaseRef.current = phase
  const clear = () => { timers.current.forEach(clearTimeout); timers.current = [] }
  const later = (fn, ms) => timers.current.push(setTimeout(fn, ms))

  useEffect(() => {
    if (!started || round >= ROUNDS) return
    const p = plan.current[round]
    setPhase('wait'); setDecoy(null); setRes(null)
    p.decoys.forEach(d => {
      later(() => { setDecoy(d); setPhase('decoy') }, d.at)
      later(() => { if (phaseRef.current === 'decoy') { setDecoy(null); setPhase('wait') } }, d.at + 650)
    })
    later(() => { shownAt.current = performance.now(); setPhase('go'); navigator.vibrate?.(30) }, p.delay)
    return clear
  }, [started, round])

  const total = history.reduce((a, h) => a + h.pts, 0)

  function nextRound(h) {
    const hist = [...history, h]
    setHistory(hist)
    later(() => {
      if (hist.length >= ROUNDS) { setPhase('summary'); later(() => onFinish(hist.reduce((a, x) => a + x.pts, 0)), 2600) }
      else setRound(r => r + 1)
    }, 1300)
  }

  function tap() {
    const ph = phaseRef.current
    if (ph === 'wait' || ph === 'decoy') {
      clear(); navigator.vibrate?.([60, 40, 60])
      const r = { fail: true, pts: 0, label: ph === 'decoy' ? `¡Era un ${decoy?.e} señuelo!` : '¡Demasiado pronto!', color: '#ff9b9b' }
      setRes(r); setPhase('result'); nextRound(r)
    } else if (ph === 'go') {
      const ms = Math.round(performance.now() - shownAt.current)
      const pts = Math.max(0, 1000 - ms)
      const [label, color] = rating(ms)
      const r = { ms, pts, label, color }
      setRes(r); setPhase('result'); nextRound(r)
    }
  }

  if (!started) return (
    <Ready title={`${target} Reflejos`} onGo={() => setStarted(true)}>
      <p>Toca la pantalla en cuanto aparezca <b style={{ fontSize: 30 }}>{target}</b>.</p>
      <p>¡Ojo con los señuelos {decoys.join(' ')}! Si tocas cuando sale uno, o antes de tiempo, la ronda vale 0.</p>
      <p>{ROUNDS} rondas · cuanto más rápido, más puntos (hasta 1000 por ronda).</p>
    </Ready>
  )

  const p = plan.current[Math.min(round, ROUNDS - 1)]
  return (
    <div className={`rx-scene ph-${phase}`} onPointerDown={phase === 'summary' ? undefined : tap}>
      <div className="rx-snow" /><div className="rx-snow s2" />
      <div className="rx-moon" />
      <svg className="rx-hills" viewBox="0 0 400 120" preserveAspectRatio="none">
        <path d="M0 70 Q80 30 160 60 T320 50 T400 60 V120 H0Z" fill="#dfe9f5" />
        <path d="M0 90 Q100 60 200 85 T400 80 V120 H0Z" fill="#f4f8fc" />
      </svg>
      <div className="rx-trees">🌲<span>🌲</span>🎄<span>🌲</span>🌲</div>

      <div className="rx-top">
        <div className="rx-dots">
          {Array.from({ length: ROUNDS }, (_, i) => {
            const h = history[i]
            return <span key={i} className={`rx-dot ${h ? (h.fail ? 'bad' : 'ok') : i === round ? 'cur' : ''}`}>{h ? (h.fail ? '✗' : h.ms) : i + 1}</span>
          })}
        </div>
        <div className="rx-total">⭐ {total}</div>
      </div>

      {(phase === 'wait') && <div className="rx-center"><div className="rx-wait">Atento…</div><div className="rx-sub">no toques todavía</div></div>}
      {phase === 'decoy' && decoy && <div className="rx-item decoy" style={{ left: `${decoy.x}%`, top: `${decoy.y}%` }}>{decoy.e}</div>}
      {phase === 'go' && <>
        <div className="rx-flash" />
        <div className="rx-item target" style={{ left: `${p.x}%`, top: `${p.y}%` }}><span className="rx-ring" />{target}</div>
        <div className="rx-center low"><div className="rx-go">¡¡YA!!</div></div>
      </>}
      {phase === 'result' && res && (
        <div className="rx-center">
          {res.fail ? <div className="rx-ms bad">0</div> : <div className="rx-ms">{res.ms}<small> ms</small></div>}
          <div className="rx-label" style={{ color: res.color }}>{res.label}</div>
          {!res.fail && <div className="rx-pts">+{res.pts}</div>}
        </div>
      )}
      {phase === 'summary' && (
        <div className="rx-center">
          <div className="rx-sum">
            <h3>Resultado</h3>
            {history.map((h, i) => <div key={i} className="rx-sum-row"><span>Ronda {i + 1}</span><span>{h.fail ? '✗' : `${h.ms} ms`}</span><b>{h.pts}</b></div>)}
            <div className="rx-sum-total">Total <b>{total}</b></div>
          </div>
        </div>
      )}
    </div>
  )
}
