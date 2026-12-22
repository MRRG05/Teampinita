import { useEffect, useRef, useState } from 'react'
import { makeRng } from './rng'
import { Ready } from './common'
import { sfx } from './sfx'
import { nieve } from './portadaArt'

// 4 fases × 6 rondas (~3 min). Puntos por ronda: hasta 1000, cuanto más rápido mejor.
//  1 Calentamiento: toca en cuanto salga el objetivo (en cualquier sitio).
//  2 Señuelos: igual, pero salen señuelos antes; tocar con un señuelo = 0.
//  3 Encuentra al reno: salen varios a la vez y hay que tocar justo el objetivo.
//  4 En movimiento: cruzan la pantalla y hay que tocar el objetivo antes de que se vaya.
const PHASES = [
  { key: 'classic', name: 'Calentamiento', desc: 'Toca en cuanto salga', base: 0 },
  { key: 'decoys', name: 'Señuelos', desc: '¡No caigas en la trampa!', base: 0 },
  { key: 'find', name: 'Encuentra al reno', desc: 'Toca justo el objetivo', base: 350 },
  { key: 'moving', name: 'En movimiento', desc: 'Atrápalo antes de que se escape', base: 450 },
]
const PER = 8
const ROUNDS = PHASES.length * PER
const SLOTS = []
for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) SLOTS.push({ x: 20 + c * 30, y: 24 + r * 15 })

const rating = (ms, base) => {
  const m = ms - base
  return m < 260 ? ['⚡ ¡RAYO DE RUDOLPH!', '#ffe066'] : m < 340 ? ['🔥 ¡Rapidísimo!', '#7dffb0'] : m < 450 ? ['👍 Bien', '#c8f0ff'] : m < 650 ? ['🐢 Algo lento…', '#ffc58a'] : ['🐌 ¿Estabas comiendo turrón?', '#ff9b9b']
}

function buildPlan(seed, decoys) {
  const r = makeRng(seed)
  const plan = []
  PHASES.forEach((ph, pi) => {
    for (let i = 0; i < PER; i++) {
      const delay = (ph.key === 'classic' || ph.key === 'decoys' ? 1500 + r.next() * 2500 : 900 + r.next() * 1400) - pi * 60
      const round = { phase: pi, kind: ph.key, delay, x: 20 + r.next() * 60, y: 25 + r.next() * 40, decoys: [], items: [] }
      if (ph.key === 'decoys') {
        const nd = r.int(1, 3)
        for (let k = 0; k < nd; k++) {
          const at = 400 + r.next() * (delay - 1100)
          if (round.decoys.every(d => Math.abs(d.at - at) > 750)) round.decoys.push({ at, e: r.pick(decoys), x: 20 + r.next() * 60, y: 25 + r.next() * 40, dur: 600 - i * 30 })
        }
      }
      if (ph.key === 'find') {
        const n = 4 + Math.min(i, 5)
        const slots = r.shuffle(SLOTS).slice(0, n)
        round.items = slots.map((s, k) => ({ x: s.x + (r.next() * 8 - 4), y: s.y + (r.next() * 6 - 3), target: k === 0, e: k === 0 ? null : r.pick(decoys) }))
      }
      if (ph.key === 'moving') {
        const n = 3 + Math.min(i, 3)
        const lanes = r.shuffle([0, 1, 2, 3, 4, 5]).slice(0, n)
        const tIdx = r.int(0, n - 1)
        round.items = lanes.map((l, k) => ({ y: 22 + l * 9, dir: r.next() < .5 ? 1 : -1, dur: 2300 - i * 120 + r.next() * 500, start: r.next() * 350, target: k === tIdx, e: k === tIdx ? null : r.pick(decoys) }))
      }
      plan.push(round)
    }
  })
  return plan
}

export default function Reflejos({ seed, theme, onFinish }) {
  const target = theme.target || '🦌'
  const decoys = theme.decoys?.length ? theme.decoys : ['⛄', '🐧', '🎅', '🐑', '🦊']
  const plan = useRef(null)
  if (!plan.current) plan.current = buildPlan(seed, decoys)
  const [started, setStarted] = useState(false)
  const [round, setRound] = useState(0)
  const [phase, setPhase] = useState('intro') // intro | wait | decoy | go | result | summary
  const [decoy, setDecoy] = useState(null)
  const [res, setRes] = useState(null)
  const [history, setHistory] = useState([])
  const histRef = useRef([])
  const shownAt = useRef(0)
  const timers = useRef([])
  const phaseRef = useRef('wait'); phaseRef.current = phase
  const clear = () => { timers.current.forEach(clearTimeout); timers.current = [] }
  const later = (fn, ms) => timers.current.push(setTimeout(fn, ms))
  const P = plan.current[Math.min(round, ROUNDS - 1)]
  const phBase = PHASES[P.phase]
  const ph = phBase.key === 'find' && target !== '🦌' ? { ...phBase, name: `Encuentra el ${target}` } : phBase

  useEffect(() => {
    if (!started || round >= ROUNDS) return
    const p = plan.current[round]
    setDecoy(null); setRes(null)
    const begin = () => {
      setPhase('wait')
      p.decoys.forEach(d => {
        later(() => { setDecoy(d); setPhase('decoy') }, d.at)
        later(() => { if (phaseRef.current === 'decoy') { setDecoy(null); setPhase('wait') } }, d.at + d.dur)
      })
      later(() => {
        shownAt.current = performance.now(); setPhase('go'); sfx.go()
        const limit = p.kind === 'moving' ? Math.max(...p.items.filter(it => it.target).map(it => it.dur + it.start)) : 2200
        later(() => { if (phaseRef.current === 'go') resolve({ fail: true, pts: 0, label: p.kind === 'moving' ? '¡Se escapó! 💨' : '¡Demasiado tarde!', color: '#ff9b9b' }) }, limit)
      }, p.delay)
    }
    if (round % PER === 0) { setPhase('intro'); later(begin, 1800) } else begin()
    return clear
  }, [started, round])

  const total = history.reduce((a, h) => a + h.pts, 0)

  function resolve(r) {
    clear()
    setRes(r); setPhase('result')
    const hist = [...histRef.current, r]
    histRef.current = hist
    setHistory(hist)
    later(() => {
      if (hist.length >= ROUNDS) { setPhase('summary'); later(() => onFinish(hist.reduce((a, x) => a + x.pts, 0)), 3500) }
      else setRound(x => x + 1)
    }, 1100)
  }

  function hitTarget() {
    const ms = Math.round(performance.now() - shownAt.current)
    const pts = Math.max(0, Math.min(1000, 1000 - (ms - ph.base)))
    const [label, color] = rating(ms, ph.base)
    resolve({ ms, pts, label, color })
  }

  function tapScene() {
    const st = phaseRef.current
    if (st === 'wait' || st === 'decoy') {
      sfx.bad()
      resolve({ fail: true, pts: 0, label: st === 'decoy' ? `¡Era un ${decoy?.e} señuelo!` : '¡Demasiado pronto!', color: '#ff9b9b' })
    } else if (st === 'go' && (P.kind === 'classic' || P.kind === 'decoys')) hitTarget()
  }

  function tapItem(e, it) {
    e.stopPropagation()
    if (phaseRef.current !== 'go') return
    if (it.target) hitTarget()
    else { sfx.bad(); resolve({ fail: true, pts: 0, label: `¡Ese era un ${it.e}!`, color: '#ff9b9b' }) }
  }

  if (!started) return (
    <Ready title={theme.gameName || (target === '🦌' ? 'Reflejos de Reno' : 'Reflejos')} icon={target} music="aventura" cover={{ bg: nieve('noche'), tint: ['#ffe066', '#a3482a'], time: '4 fases' }} onGo={() => setStarted(true)}>
      <p><b>4 fases · {ROUNDS} rondas</b>, cada vez más difícil:</p>
      <p>1️⃣ Toca en cuanto salga <b style={{ fontSize: 24 }}>{target}</b><br />2️⃣ ¡Cuidado con los señuelos {decoys.slice(0, 3).join(' ')}!<br />3️⃣ Encuentra el {target} entre muchos<br />4️⃣ Atrápalo cuando cruce la pantalla</p>
      <p>Hasta 1000 puntos por ronda.</p>
    </Ready>
  )

  const phaseScores = PHASES.map((_, i) => history.slice(i * PER, i * PER + PER).reduce((a, h) => a + h.pts, 0))
  return (
    <div className={`rx-scene ph-${phase} k-${P.kind}`} onPointerDown={phase === 'summary' ? undefined : tapScene}>
      <div className="rx-snow" /><div className="rx-snow s2" />
      <div className="rx-moon" />
      <svg className="rx-hills" viewBox="0 0 400 120" preserveAspectRatio="none">
        <path d="M0 70 Q80 30 160 60 T320 50 T400 60 V120 H0Z" fill="#dfe9f5" />
        <path d="M0 90 Q100 60 200 85 T400 80 V120 H0Z" fill="#f4f8fc" />
      </svg>
      <div className="rx-trees">🌲<span>🌲</span>🎄<span>🌲</span>🌲</div>

      <div className="rx-top">
        <div className="rx-phase">Fase {P.phase + 1}/4 · {ph.name}<small>Ronda {(round % PER) + 1}/{PER}</small></div>
        <div className="rx-total">⭐ {total}</div>
      </div>
      <div className="rx-dots">
        {Array.from({ length: PER }, (_, i) => {
          const h = history[P.phase * PER + i]
          const cur = P.phase * PER + i === round
          return <span key={i} className={`rx-dot ${h ? (h.fail ? 'bad' : 'ok') : cur ? 'cur' : ''}`}>{h ? (h.fail ? '✗' : h.ms) : ''}</span>
        })}
      </div>

      {phase === 'intro' && <div className="rx-center"><div className="rx-intro"><small>FASE {P.phase + 1}</small>{ph.name}<span>{ph.desc}</span></div></div>}
      {phase === 'wait' && <div className="rx-center"><div className="rx-wait">Atento…</div><div className="rx-sub">no toques todavía</div></div>}
      {phase === 'decoy' && decoy && <div className="rx-item decoy" style={{ left: `${decoy.x}%`, top: `${decoy.y}%` }}>{decoy.e}</div>}
      {phase === 'go' && (P.kind === 'classic' || P.kind === 'decoys') && <>
        <div className="rx-flash" />
        <div className="rx-item target" style={{ left: `${P.x}%`, top: `${P.y}%` }}><span className="rx-ring" />{target}</div>
        <div className="rx-center low"><div className="rx-go">¡¡YA!!</div></div>
      </>}
      {phase === 'go' && P.kind === 'find' && P.items.map((it, i) => (
        <button key={i} className="rx-btn" style={{ left: `${it.x}%`, top: `${it.y}%` }} onPointerDown={(e) => tapItem(e, it)}>{it.target ? target : it.e}</button>
      ))}
      {phase === 'go' && P.kind === 'moving' && P.items.map((it, i) => (
        <button key={i} className={`rx-btn mover ${it.dir > 0 ? 'ltr' : 'rtl'}`} style={{ top: `${it.y}%`, animationDuration: `${it.dur}ms`, animationDelay: `${it.start}ms` }} onPointerDown={(e) => tapItem(e, it)}>
          <span style={{ display: 'inline-block', transform: it.dir > 0 ? 'scaleX(-1)' : 'none' }}>{it.target ? target : it.e}</span>
        </button>
      ))}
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
            {PHASES.map((p, i) => <div key={i} className="rx-sum-row"><span>{i + 1}. {p.key === 'find' ? 'Encuentra' : p.name}</span><span>{history.slice(i * PER, i * PER + PER).filter(h => !h.fail).length}/{PER}</span><b>{phaseScores[i]}</b></div>)}
            <div className="rx-sum-total">Total <b>{total}</b></div>
          </div>
        </div>
      )}
    </div>
  )
}
