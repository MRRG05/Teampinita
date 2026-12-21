import { useEffect, useRef, useState } from 'react'
import { makeRng } from './rng'
import { Ready, HUD, useCountdown, Scene, Summary } from './common'
import { sfx } from './sfx'
import { nieve, santa } from './portadaArt'

const TIME = 135
const PHASES = [
  { at: 0, name: 'Nevada suave', desc: 'Para coger el ritmo' },
  { at: 45000, name: 'Tormenta', desc: '¡Más rápido y más carbón!' },
  { at: 90000, name: 'Lluvia de estrellas', desc: '¡Estrellas por todas partes!' },
]
// 3 fases seguidas de 45 s (más rápido cada vez). Arrastra el trineo. Regalo +50, estrella +120, carbón −100 (y rompe la racha). Cada 5 seguidos sin carbón: +50 extra.
export default function Atrapa({ seed, theme, onFinish }) {
  const good = theme.emojis?.length ? theme.emojis.slice(0, 3) : ['🎁', '🎁', '🍬']
  const star = theme.target || '⭐'
  const bad = theme.bad || '🪨'
  const player = theme.player || '🛷'
  const canvasRef = useRef(null)
  const [started, setStarted] = useState(false)
  const [score, setScore] = useState(0)
  const [streak, setStreak] = useState(0)
  const [end, setEnd] = useState(null)
  const [banner, setBanner] = useState(null)
  const S = useRef({ score: 0, streak: 0, gifts: 0, stars: 0, coal: 0, done: false })
  const left = useCountdown(TIME, started, () => {
    const s = S.current; s.done = true
    setEnd({ total: s.score, rows: [['Regalos', s.gifts], ['Estrellas', s.stars], ['Carbones', s.coal]] })
  })

  useEffect(() => {
    if (!started) return
    const cv = canvasRef.current
    const ctx = cv.getContext('2d')
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    const W = cv.clientWidth, H = cv.clientHeight
    cv.width = W * dpr; cv.height = H * dpr; ctx.scale(dpr, dpr)
    const rng = makeRng(seed)
    const items = []
    let t = 400
    while (t < TIME * 1000) {
      const r = rng.next()
      const ph = t < 45000 ? 0 : t < 90000 ? 1 : 2
      const pBad = [0.16, 0.26, 0.2][ph], pStar = [0.08, 0.08, 0.22][ph]
      const kind = r < pBad ? 'bad' : r < pBad + pStar ? 'star' : 'good'
      const speed = [0.22, 0.32, 0.36][ph] + rng.next() * 0.16 + (t % 45000) / 300000
      items.push({ at: t, x: 0.08 + rng.next() * 0.84, kind, e: kind === 'bad' ? bad : kind === 'star' ? star : rng.pick(good), speed, wob: rng.next() * 6, taken: false })
      t += [560, 430, 380][ph] + rng.next() * 300
    }
    let px = W / 2, shown = W / 2, tilt = 0
    const move = (e) => { const r = cv.getBoundingClientRect(); px = Math.max(24, Math.min(W - 24, e.clientX - r.left)) }
    cv.addEventListener('pointermove', move); cv.addEventListener('pointerdown', move)
    const t0 = performance.now()
    const floats = [], parts = []
    let raf, last = 0
    const loop = () => {
      const now = performance.now() - t0, dt = Math.min(100, now - last); last = now
      ctx.clearRect(0, 0, W, H)
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
      // tejados al fondo
      ctx.fillStyle = 'rgba(10,20,40,.55)'
      for (let i = 0; i < 6; i++) { const bx = i * W / 5 - 20; ctx.beginPath(); ctx.moveTo(bx, H); ctx.lineTo(bx, H - 50 - (i % 3) * 14); ctx.lineTo(bx + 34, H - 80 - (i % 3) * 14); ctx.lineTo(bx + 68, H - 50 - (i % 3) * 14); ctx.lineTo(bx + 68, H); ctx.fill() }
      // jugador con suavizado e inclinación
      const dx = px - shown; shown += dx * (1 - Math.pow(0.65, dt / 16.7)); tilt = Math.max(-0.35, Math.min(0.35, dx / 60))
      const py = H - 46
      const s = S.current
      ctx.font = '34px system-ui'
      for (const it of items) {
        if (it.taken || now < it.at) continue
        const y = (now - it.at) * it.speed
        if (y > H + 30) { it.taken = true; continue }
        const x = it.x * W + Math.sin((now / 300) + it.wob) * 6
        if (!s.done && Math.abs(y - py) < 30 && Math.abs(x - shown) < 40) {
          it.taken = true
          let pts = it.kind === 'bad' ? -100 : it.kind === 'star' ? 120 : 50
          if (it.kind === 'bad') { s.coal++; s.streak = 0; sfx.bad() }
          else { it.kind === 'star' ? s.stars++ : s.gifts++; s.streak++; if (s.streak % 5 === 0) pts += 50; sfx.good() }
          s.score = Math.max(0, s.score + pts)
          setScore(s.score); setStreak(s.streak)
          floats.push({ x, y: py - 34, txt: pts > 0 ? `+${pts}` : `${pts}`, at: now, good: pts > 0 })
          const col = it.kind === 'bad' ? '#555' : it.kind === 'star' ? '#ffe066' : '#ff5a6e'
          for (let k = 0; k < 10; k++) parts.push({ x, y: py - 10, vx: (Math.random() - .5) * 5, vy: -Math.random() * 5 - 1, at: now, col })
          continue
        }
        ctx.save(); ctx.translate(x, y)
        if (it.kind === 'star') { ctx.shadowColor = '#ffe066'; ctx.shadowBlur = 18 }
        ctx.rotate(Math.sin(now / 250 + it.wob) * 0.25)
        ctx.fillStyle = '#000'; ctx.fillText(it.e, 0, 0); ctx.restore()
      }
      // partículas
      for (const p of parts) {
        const a = (now - p.at) / 600; if (a > 1) continue
        ctx.globalAlpha = 1 - a; ctx.fillStyle = p.col
        ctx.beginPath(); ctx.arc(p.x + p.vx * a * 30, p.y + p.vy * a * 30 + a * a * 60, 4, 0, 6.28); ctx.fill()
      }
      ctx.globalAlpha = 1
      // sombra + trineo
      ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(shown, py + 26, 30, 6, 0, 0, 6.28); ctx.fill()
      ctx.save(); ctx.translate(shown, py); ctx.rotate(tilt); ctx.scale(-1, 1); ctx.font = '54px system-ui'; ctx.fillStyle = '#000'; ctx.fillText(player, 0, 0); ctx.restore()
      ctx.font = 'bold 22px system-ui'
      for (const f of floats) {
        const a = (now - f.at) / 800; if (a > 1) continue
        ctx.globalAlpha = 1 - a; ctx.fillStyle = f.good ? '#ffe066' : '#ff6b6b'
        ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.lineWidth = 4; ctx.strokeText(f.txt, f.x, f.y - a * 46); ctx.fillText(f.txt, f.x, f.y - a * 46); ctx.globalAlpha = 1
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    const bt = PHASES.map((p, i) => setTimeout(() => { setBanner({ ...p, i }); setTimeout(() => setBanner(null), 2200) }, p.at))
    return () => { bt.forEach(clearTimeout); cancelAnimationFrame(raf); cv.removeEventListener('pointermove', move); cv.removeEventListener('pointerdown', move) }
  }, [started])

  if (!started) return (
    <Ready title="Atrapa regalos" icon={player} variant="night" music="jingle" cover={{ bg: nieve('noche'), heroes: [{ src: santa(), h: 100 }], tint: ['#ffe066', '#b3232e'], time: '2:15 min' }} onGo={() => setStarted(true)}>
      <p>Arrastra el dedo para mover el trineo y atrapa todo lo que cae del cielo.</p>
      <p>🎁 <b>+50</b> · {star} <b>+120</b> · {bad} <b>−100</b></p>
      <p>Cada 5 seguidos sin carbón: <b>+50 extra</b> 🔥.</p>
      <p><b>3 fases de 45 s</b> sin parar: nevada suave, tormenta y lluvia de estrellas.</p>
    </Ready>
  )
  return (
    <Scene variant="night">
      <HUD left={left} total={TIME} score={score} extra={streak >= 3 ? <span className="pill fire">🔥 x{streak}</span> : null} />
      <canvas ref={canvasRef} className="catch-canvas2" />
      {banner && !end && <div className="phase-banner" key={banner.i}><small>FASE {banner.i + 1}/3</small>{banner.name}<span>{banner.desc}</span></div>}
      {end && <Summary rows={end.rows} total={end.total} onDone={() => onFinish(end.total)} />}
    </Scene>
  )
}
