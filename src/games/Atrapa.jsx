import { useEffect, useRef, useState } from 'react'
import { makeRng } from './rng'
import { Ready, HUD, useCountdown } from './common'

const TIME = 45
// Mueve el trineo con el dedo. Regalo +50, estrella +120, carbón −100.
export default function Atrapa({ seed, theme, onFinish }) {
  const good = theme.emojis?.length ? theme.emojis.slice(0, 3) : ['🎁', '🎁', '🍬']
  const star = theme.target || '⭐'
  const bad = theme.bad || '🪨'
  const player = theme.player || '🛷'
  const canvasRef = useRef(null)
  const [started, setStarted] = useState(false)
  const [score, setScore] = useState(0)
  const scoreRef = useRef(0)
  const done = useRef(false)
  const left = useCountdown(TIME, started, () => { done.current = true; onFinish(scoreRef.current) })

  useEffect(() => {
    if (!started) return
    const cv = canvasRef.current
    const ctx = cv.getContext('2d')
    const dpr = window.devicePixelRatio || 1
    const W = cv.clientWidth, H = cv.clientHeight
    cv.width = W * dpr; cv.height = H * dpr; ctx.scale(dpr, dpr)
    const rng = makeRng(seed)
    // plan fijo de caídas
    const items = []
    let t = 400
    while (t < TIME * 1000) {
      const r = rng.next()
      const kind = r < 0.18 ? 'bad' : r < 0.26 ? 'star' : 'good'
      items.push({ at: t, x: 0.08 + rng.next() * 0.84, kind, e: kind === 'bad' ? bad : kind === 'star' ? star : rng.pick(good), speed: 0.22 + rng.next() * 0.18 + t / 160000, taken: false })
      t += 330 + rng.next() * 380 - Math.min(200, t / 300)
    }
    let px = W / 2
    const move = (e) => { const r = cv.getBoundingClientRect(); px = Math.max(20, Math.min(W - 20, e.clientX - r.left)) }
    cv.addEventListener('pointermove', move); cv.addEventListener('pointerdown', move)
    const t0 = performance.now()
    const floats = []
    let raf
    const loop = () => {
      const now = performance.now() - t0
      ctx.clearRect(0, 0, W, H)
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
      ctx.font = '34px system-ui'
      const py = H - 40
      for (const it of items) {
        if (it.taken || now < it.at) continue
        const y = (now - it.at) * it.speed
        if (y > H + 30) { it.taken = true; continue }
        const x = it.x * W
        if (!done.current && Math.abs(y - py) < 30 && Math.abs(x - px) < 38) {
          it.taken = true
          const pts = it.kind === 'bad' ? -100 : it.kind === 'star' ? 120 : 50
          scoreRef.current = Math.max(0, scoreRef.current + pts)
          setScore(scoreRef.current)
          floats.push({ x, y: py - 30, txt: pts > 0 ? `+${pts}` : `${pts}`, at: now, good: pts > 0 })
          continue
        }
        ctx.fillText(it.e, x, y)
      }
      ctx.font = '48px system-ui'; ctx.fillText(player, px, py)
      ctx.font = 'bold 20px system-ui'
      for (const f of floats) {
        const a = (now - f.at) / 700; if (a > 1) continue
        ctx.globalAlpha = 1 - a; ctx.fillStyle = f.good ? '#ffe680' : '#ff6b6b'
        ctx.fillText(f.txt, f.x, f.y - a * 40); ctx.globalAlpha = 1
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => { cancelAnimationFrame(raf); cv.removeEventListener('pointermove', move); cv.removeEventListener('pointerdown', move) }
  }, [started])

  if (!started) return (
    <Ready title="Atrapa regalos" onGo={() => setStarted(true)}>
      <p>Arrastra el dedo para mover el {player} y atrapa todo lo que caiga.</p>
      <p>Regalo +50 · {star} +120 · {bad} −100. Tienes {TIME} segundos.</p>
    </Ready>
  )
  return (
    <div className="game">
      <HUD left={left} score={score} />
      <canvas ref={canvasRef} className="catch-canvas" />
    </div>
  )
}
