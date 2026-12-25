import { useEffect, useRef, useState } from 'react'
import { makeRng } from './rng'
import { Ready, HUD, Scene, Summary, Burst } from './common'
import { sfx } from './sfx'
import { nieve } from './portadaArt'

const WAVE_TIME = 45
const COLORS = ['#e0283f', '#f4c04e', '#2f9ae0', '#9b4de0', '#2fbf71', '#ff7ab8']
const WAVES = [
  { name: 'Bolas quietas', desc: 'Toca cada bola antes de que se apague', gap: 360, life: [1250, 550], coal: .18, move: 0, gold: 0 },
  { name: 'Bolas que se mueven', desc: '¡Ahora flotan por el árbol!', gap: 320, life: [1150, 450], coal: .22, move: 14, gold: .04 },
  { name: 'Lluvia dorada', desc: 'Más rápido · bolas doradas ⭐ +300', gap: 270, life: [950, 400], coal: .25, move: 22, gold: .08 },
]
// Bola: 60 + hasta 90 según lo rápido + racha (10 por acierto seguido, máx. +100). Dorada: +300. Carbón: −150 y corta la racha.
function buildPlan(seed) {
  const r = makeRng(seed)
  return WAVES.map((w, wi) => {
    const list = []
    let t = 300, id = 0
    while (t < WAVE_TIME * 1000 - 300) {
      const roll = r.next()
      list.push({
        id: `${wi}-${id++}`, at: t, x: 12 + r.next() * 76, y: 14 + r.next() * 66,
        bad: id > 3 && roll < w.coal, gold: roll > 1 - w.gold, life: w.life[0] + r.next() * w.life[1], color: r.pick(COLORS),
        vx: (r.next() - .5) * 2 * w.move, vy: (r.next() - .5) * 2 * w.move,
      })
      t += w.gap * (0.75 + r.next() * 0.5)
    }
    return list
  })
}

export default function Punteria({ seed, theme, onFinish }) {
  const good = theme.target || null
  const bad = theme.bad || '🪨'
  const plan = useRef(null)
  if (!plan.current) plan.current = buildPlan(seed)
  const [started, setStarted] = useState(false)
  const [wave, setWave] = useState(0)
  const [stage, setStage] = useState('intro') // intro | play
  const [now, setNow] = useState(0)
  const [hit, setHit] = useState({})
  const [score, setScore] = useState(0)
  const [streak, setStreak] = useState(0)
  const [bursts, setBursts] = useState([])
  const [end, setEnd] = useState(null)
  const S = useRef({ score: 0, streak: 0, best: 0, waves: [0, 0, 0], hits: 0, coal: 0, gold: 0 })

  useEffect(() => {
    if (!started) return
    setStage('intro'); setNow(0)
    let raf, t0
    const t = setTimeout(() => {
      setStage('play'); t0 = performance.now()
      const loop = () => {
        const n = performance.now() - t0
        setNow(n)
        if (n >= WAVE_TIME * 1000) {
          if (wave < WAVES.length - 1) setWave(wave + 1)
          else { const s = S.current; setEnd({ total: s.score, rows: [...WAVES.map((w, i) => [`${i + 1}. ${w.name}`, s.waves[i]]), ['Mejor racha 🔥', s.best], ['Doradas ⭐ / carbones', `${s.gold} / ${s.coal}`]] }) }
          return
        }
        raf = requestAnimationFrame(loop)
      }
      raf = requestAnimationFrame(loop)
    }, 1700)
    return () => { clearTimeout(t); cancelAnimationFrame(raf) }
  }, [started, wave])

  function tap(e, t, x, y) {
    e.stopPropagation()
    if (end || hit[t.id] || stage !== 'play') return
    const s = S.current
    let pts, txt
    if (t.bad) { pts = -150; s.streak = 0; s.coal++; txt = '−150'; sfx.bad() }
    else {
      const fresh = Math.max(0, 1 - (now - t.at) / t.life)
      s.streak++; s.hits++; s.best = Math.max(s.best, s.streak)
      pts = t.gold ? 300 : Math.round(60 + 90 * fresh) + Math.min(100, (s.streak - 1) * 10)
      if (t.gold) s.gold++
      txt = t.gold ? '⭐ +300' : s.streak >= 3 ? `+${pts} 🔥${s.streak}` : `+${pts}`; sfx.good()
    }
    const before = s.score
    s.score = Math.max(0, s.score + pts)
    s.waves[wave] += s.score - before
    setHit(h => ({ ...h, [t.id]: true }))
    setScore(s.score); setStreak(s.streak)
    setBursts(b => [...b.slice(-5), { id: t.id, x, y, text: txt, color: t.bad ? '#ff6b6b' : t.gold ? '#ffe066' : t.color }])
  }

  if (!started) return (
    <Ready title={theme.gameName || 'Puntería de bolas'} icon="🎯" variant="aurora" music="joy" cover={{ bg: nieve('verde'), tint: ['#c8ffd8', '#14704e'], time: '2:15 min', props: ['❄️', '⭐', '🔔'] }} onGo={() => setStarted(true)}>
      <p><b>3 oleadas de {WAVE_TIME} s</b>: bolas quietas, bolas que se mueven y lluvia dorada.</p>
      <p>Toca cada <b>bola</b> {good || ''} antes de que se apague. Encadena aciertos para sumar <b>racha 🔥</b>.</p>
      <p>¡Ojo con el <b style={{ fontSize: 24 }}>{bad}</b>! Resta 150 y corta la racha.</p>
    </Ready>
  )
  const W = WAVES[wave]
  const left = stage === 'intro' ? WAVE_TIME : Math.max(0, WAVE_TIME - now / 1000)
  const visible = end || stage !== 'play' ? [] : plan.current[wave].filter(t => now >= t.at && now < t.at + t.life && !hit[t.id])
  return (
    <Scene variant="aurora">
      <HUD left={left} total={WAVE_TIME} score={score} extra={streak >= 2 ? <span className="pill fire">🔥 x{streak}</span> : <span className="pill">Oleada {wave + 1}/3</span>} />
      <div className="arena2">
        <svg className="tree-bg" viewBox="0 0 200 240" preserveAspectRatio="xMidYMax meet">
          <polygon points="100,10 160,90 135,90 180,160 145,160 195,225 5,225 55,160 20,160 65,90 40,90" fill="#1d6b45" />
          <polygon points="100,10 160,90 135,90 180,160 145,160 195,225 100,225" fill="#16573a" />
          <rect x="88" y="225" width="24" height="15" fill="#6b3b14" />
          <text x="100" y="24" fontSize="26" textAnchor="middle">⭐</text>
        </svg>
        {stage === 'intro' && !end && <div className="lvl-intro abs"><small>OLEADA {wave + 1}</small>{W.name}<span>{W.desc}</span></div>}
        {visible.map(t => {
          const age = now - t.at, k = 1 - age / t.life
          const x = Math.max(6, Math.min(94, t.x + t.vx * age / 1000)), y = Math.max(6, Math.min(90, t.y + t.vy * age / 1000))
          return (
            <button key={t.id} className={`orn ${t.bad ? 'coal' : ''} ${t.gold ? 'gold' : ''}`} style={{ left: `${x}%`, top: `${y}%`, '--c': t.gold ? '#ffd23f' : t.color, transform: `translate(-50%,-50%) scale(${0.65 + 0.45 * k})` }}
              onPointerDown={(e) => tap(e, t, x, y)}>
              <svg className="orn-ring" viewBox="0 0 40 40"><circle cx="20" cy="20" r="18" style={{ strokeDashoffset: 113 * (1 - k) }} /></svg>
              {t.bad ? <span className="orn-emoji">{bad}</span> : t.gold ? <span className="orn-emoji">🌟</span> : good ? <span className="orn-emoji">{good}</span> : <span className="ball"><i /></span>}
            </button>
          )
        })}
        {bursts.map(b => <Burst key={b.id} x={b.x} y={b.y} text={b.text} color={b.color} />)}
      </div>
      {end && <Summary rows={end.rows} total={end.total} onDone={() => onFinish(end.total)} />}
    </Scene>
  )
}
