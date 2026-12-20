import { useEffect, useRef, useState } from 'react'
import { makeRng } from './rng'
import { Ready, HUD, Summary } from './common'
import { sfx } from './sfx'

// Paritorio exprés (día de Cristina, la matrona). 135 s en 3 fases.
// Cigüeñas cruzan el cielo con bebés: tócalas para que suelten al bebé en el hospital.
// Gemelos y trillizos necesitan 2-3 toques. Los cuervos restan. En la fase 3 llegan las cigüeñas doradas "Dumbo".
// Racha: cada 5 entregas seguidas sube el multiplicador (x1 → x3). Fallar o dejar escapar a un bebé lo reinicia.
const TIME = 135
const PHASES = [
  { at: 0, name: 'Primeras entregas', desc: 'Toca las cigüeñas 🍼' },
  { at: 45000, name: '¡Gemelos y trillizos!', desc: 'Algunas necesitan 2 o 3 toques' },
  { at: 90000, name: 'Magia Disney', desc: '¡Atrapa las cigüeñas doradas! ✨' },
]
const phaseAt = (t) => (t < 45000 ? 0 : t < 90000 ? 1 : 2)

function buildPlan(seed) {
  const r = makeRng(seed)
  const list = []
  let t = 900
  while (t < TIME * 1000 - 2500) {
    const ph = phaseAt(t)
    const x = r.next()
    let kind = 'stork', hp = 1
    if (x < [0.15, 0.22, 0.25][ph]) kind = 'crow'
    else if (ph === 2 && x < 0.25 + 0.14) kind = 'gold'
    else if (ph >= 1 && x < 0.55) { hp = r.next() < 0.75 ? 2 : 3 }
    list.push({
      at: t, kind, hp, dir: r.next() < 0.5 ? 1 : -1, y: 0.12 + r.next() * 0.55,
      dur: ([5600, 4600, 4100][ph] - (t % 45000) / 30) * (kind === 'gold' ? 0.75 : kind === 'crow' ? 0.85 : 1) * (0.9 + r.next() * 0.25),
      wave: 8 + r.next() * 18, ph: r.next() * 6, pink: r.next() < 0.5,
    })
    t += [1250, 1000, 880][ph] + r.next() * 450
  }
  return list
}

// ---------- dibujo ----------
function drawBg(ctx, W, H, stars) {
  const g = ctx.createLinearGradient(0, 0, 0, H)
  g.addColorStop(0, '#0b1433'); g.addColorStop(0.6, '#24356e'); g.addColorStop(1, '#5a4a8a')
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H)
  ctx.fillStyle = '#fff'
  for (const s of stars) { ctx.globalAlpha = s.a; ctx.fillRect(s.x * W, s.y * H, s.s, s.s) }
  ctx.globalAlpha = 1
  // luna
  ctx.fillStyle = '#fff6d0'; ctx.shadowColor = '#fff6d0'; ctx.shadowBlur = 30
  ctx.beginPath(); ctx.arc(W * 0.82, H * 0.1, 22, 0, 6.28); ctx.fill(); ctx.shadowBlur = 0
}
function drawTown(ctx, W, H, tNow) {
  const base = H - 8
  ctx.fillStyle = '#1b1838'
  for (let i = 0; i < 9; i++) { const x = i * W / 8 - 20, h = 40 + ((i * 37) % 30); ctx.fillRect(x, base - h, W / 9, h) }
  // hospital
  const hw = Math.min(170, W * 0.46), hx = W / 2 - hw / 2, hh = 96, hy = base - hh
  ctx.fillStyle = '#e9e4f5'; ctx.fillRect(hx, hy, hw, hh)
  ctx.fillStyle = '#c9c0e3'; ctx.fillRect(hx, hy, hw, 10)
  for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) {
    const on = ((c + r + Math.floor(tNow / 900)) % 5) !== 0
    ctx.fillStyle = on ? '#ffe9a8' : '#8b86a8'
    ctx.fillRect(hx + 12 + c * (hw - 24) / 4, hy + 24 + r * 30, (hw - 24) / 4 - 10, 18)
  }
  // puerta + cartel
  ctx.fillStyle = '#9fd8ff'; ctx.fillRect(W / 2 - 14, base - 26, 28, 26)
  ctx.fillStyle = '#ff5c8a'; roundRect(ctx, W / 2 - 52, hy - 22, 104, 20, 8); ctx.fill()
  ctx.fillStyle = '#fff'; ctx.font = 'bold 12px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
  ctx.fillText('PARITORIO', W / 2, hy - 12)
  // cruz
  ctx.fillStyle = '#ff3b5c'; ctx.fillRect(hx + hw - 26, hy + 2, 6, 18); ctx.fillRect(hx + hw - 32, hy + 8, 18, 6)
  // suelo nevado
  ctx.fillStyle = '#eef3ff'; ctx.beginPath(); ctx.moveTo(0, base); ctx.quadraticCurveTo(W / 2, base - 10, W, base); ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.fill()
  return { x: W / 2, y: hy - 4 }
}
function roundRect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath() }

function drawBundle(ctx, x, y, pink, s = 1, gold = false) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s)
  ctx.fillStyle = gold ? '#ffd23f' : pink ? '#ffb3cf' : '#a9d8ff'
  ctx.beginPath(); ctx.moveTo(-14, -6); ctx.quadraticCurveTo(0, 26, 14, -6); ctx.quadraticCurveTo(0, -2, -14, -6); ctx.fill()
  ctx.beginPath(); ctx.moveTo(-14, -6); ctx.lineTo(0, -16); ctx.lineTo(14, -6); ctx.fill()
  if (gold) { // bebé elefante
    ctx.fillStyle = '#b9c3d6'; ctx.beginPath(); ctx.arc(0, 2, 8, 0, 6.28); ctx.fill()
    ctx.beginPath(); ctx.ellipse(-9, 0, 6, 8, -0.3, 0, 6.28); ctx.ellipse(9, 0, 6, 8, 0.3, 0, 6.28); ctx.fill()
    ctx.strokeStyle = '#b9c3d6'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 5); ctx.quadraticCurveTo(3, 12, 7, 10); ctx.stroke()
  } else {
    ctx.fillStyle = '#ffd9b8'; ctx.beginPath(); ctx.arc(0, 2, 7.5, 0, 6.28); ctx.fill()
  }
  ctx.fillStyle = '#2a1a10'; ctx.beginPath(); ctx.arc(-2.6, 1, 1.2, 0, 6.28); ctx.arc(2.6, 1, 1.2, 0, 6.28); ctx.fill()
  ctx.strokeStyle = '#2a1a10'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(0, 3.6, 2, 0.2, 2.9); ctx.stroke()
  ctx.restore()
}
function drawStork(ctx, x, y, dir, flap, gold) {
  ctx.save(); ctx.translate(x, y); ctx.scale(dir, 1)
  const body = gold ? '#ffe680' : '#ffffff', tip = gold ? '#e0a400' : '#20202a'
  // patas
  ctx.strokeStyle = '#ff8a3d'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-18, 4); ctx.lineTo(-40, 8); ctx.moveTo(-18, 7); ctx.lineTo(-38, 13); ctx.stroke()
  // ala de atrás
  const a = Math.sin(flap) * 0.9
  ctx.save(); ctx.rotate(-a * 0.6); ctx.fillStyle = gold ? '#f7d24a' : '#e8ebf5'
  ctx.beginPath(); ctx.moveTo(-6, -2); ctx.quadraticCurveTo(-4, -34, 12, -40); ctx.quadraticCurveTo(8, -16, 8, -2); ctx.fill(); ctx.restore()
  // cuerpo
  ctx.fillStyle = body; ctx.beginPath(); ctx.ellipse(-4, 0, 22, 11, 0, 0, 6.28); ctx.fill()
  ctx.fillStyle = tip; ctx.beginPath(); ctx.moveTo(-26, -2); ctx.lineTo(-38, -6); ctx.lineTo(-24, 4); ctx.fill()
  // cuello y cabeza
  ctx.strokeStyle = body; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(14, -4); ctx.quadraticCurveTo(24, -10, 24, -20); ctx.stroke()
  ctx.fillStyle = body; ctx.beginPath(); ctx.arc(25, -22, 6.5, 0, 6.28); ctx.fill()
  ctx.fillStyle = '#20202a'; ctx.beginPath(); ctx.arc(27, -23.5, 1.6, 0, 6.28); ctx.fill()
  // pico
  ctx.fillStyle = '#ff8a3d'; ctx.beginPath(); ctx.moveTo(30, -24); ctx.lineTo(50, -18); ctx.lineTo(30, -19); ctx.fill()
  // ala delantera
  ctx.save(); ctx.rotate(a * 0.5); ctx.fillStyle = body
  ctx.beginPath(); ctx.moveTo(-10, -2); ctx.quadraticCurveTo(-8, -36, 10, -44 + a * 6); ctx.quadraticCurveTo(6, -18, 6, 0); ctx.fill()
  ctx.fillStyle = tip; ctx.beginPath(); ctx.moveTo(-9, -24); ctx.quadraticCurveTo(-6, -38, 10, -44 + a * 6); ctx.quadraticCurveTo(0, -32, -9, -24); ctx.fill()
  ctx.restore()
  if (gold) { ctx.fillStyle = '#3a2a8a'; ctx.beginPath(); ctx.ellipse(25, -29, 6, 2.5, 0, 0, 6.28); ctx.fill(); ctx.fillRect(22, -36, 6, 7) } // sombrerito de Dumbo
  ctx.restore()
}
function drawCrow(ctx, x, y, dir, flap) {
  ctx.save(); ctx.translate(x, y); ctx.scale(dir, 1)
  const a = Math.sin(flap * 1.4)
  ctx.fillStyle = '#15121c'
  ctx.beginPath(); ctx.ellipse(0, 0, 18, 9, 0, 0, 6.28); ctx.fill()
  ctx.beginPath(); ctx.arc(17, -5, 7, 0, 6.28); ctx.fill()
  ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(-28, -6); ctx.lineTo(-26, 6); ctx.fill()
  ctx.beginPath(); ctx.moveTo(-6, -2); ctx.quadraticCurveTo(0, -30 * a, 14, -26 * a); ctx.quadraticCurveTo(6, -6, 6, 0); ctx.fill()
  ctx.fillStyle = '#ffb300'; ctx.beginPath(); ctx.moveTo(23, -6); ctx.lineTo(32, -3); ctx.lineTo(23, -1); ctx.fill()
  ctx.fillStyle = '#ff3355'; ctx.beginPath(); ctx.arc(19, -7, 1.8, 0, 6.28); ctx.fill()
  ctx.restore()
}

export default function Paritorio({ seed, theme, onFinish }) {
  const canvasRef = useRef(null)
  const [started, setStarted] = useState(false)
  const [hud, setHud] = useState({ score: 0, babies: 0, mult: 1 })
  const [banner, setBanner] = useState(null)
  const [end, setEnd] = useState(null)
  const [left, setLeft] = useState(TIME)
  const heroName = theme.heroName || 'Cristina'

  useEffect(() => {
    if (!started) return
    const cv = canvasRef.current
    const ctx = cv.getContext('2d')
    const dpr = window.devicePixelRatio || 1
    const W = cv.clientWidth, H = cv.clientHeight
    cv.width = W * dpr; cv.height = H * dpr; ctx.scale(dpr, dpr)
    const rs = makeRng(seed + 7)
    const stars = Array.from({ length: 60 }, () => ({ x: rs.next(), y: rs.next() * 0.6, s: rs.next() < 0.2 ? 2 : 1, a: 0.3 + rs.next() * 0.6 }))
    const plan = buildPlan(seed)
    const S = { score: 0, babies: 0, streak: 0, mult: 1, crows: 0, lost: 0, gold: 0, done: false }
    const birds = [], drops = [], floats = [], parts = []
    let pi = 0, door = { x: W / 2, y: H - 100 }
    const t0 = performance.now()
    const push = () => setHud({ score: S.score, babies: S.babies, mult: S.mult })
    const multOf = (st) => (st >= 15 ? 3 : st >= 10 ? 2.5 : st >= 5 ? 2 : st >= 3 ? 1.5 : 1)
    const posOf = (b, now) => {
      const a = (now - b.born) / b.dur
      const x = b.dir > 0 ? -60 + a * (W + 120) : W + 60 - a * (W + 120)
      const y = b.y * H + Math.sin(a * 6 + b.ph) * b.wave * (b.kind === 'gold' ? 2 : 1)
      return { x, y, a }
    }
    const burst = (x, y, cols, n = 12) => { for (let k = 0; k < n; k++) parts.push({ x, y, vx: (Math.random() - 0.5) * 6, vy: -Math.random() * 5 - 1, at: performance.now() - t0, c: cols[k % cols.length] }) }
    const float = (x, y, txt, good) => floats.push({ x, y, txt, good, at: performance.now() - t0 })

    function onDown(e) {
      if (S.done) return
      const r = cv.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top
      const now = performance.now() - t0
      let best = null, bd = 1e9
      for (const b of birds) {
        if (b.gone) continue
        const p = posOf(b, now)
        const d = Math.min(Math.hypot(px - p.x, py - (p.y - 6)), b.kind === 'crow' ? 1e9 : Math.hypot(px - (p.x + b.dir * 40), py - (p.y + 10)))
        const rad = b.kind === 'crow' ? 34 : 46
        if (d < rad && d < bd) { bd = d; best = { b, p } }
      }
      if (!best) { if (S.streak) { S.streak = 0; S.mult = 1; push() } sfx.tap(); return }
      const { b, p } = best
      if (b.kind === 'crow') {
        b.gone = true; S.crows++; S.streak = 0; S.mult = 1
        S.score = Math.max(0, S.score - 150); float(p.x, p.y - 20, '−150 ¡cuervo!', false); burst(p.x, p.y, ['#333', '#555'], 10); sfx.bad(); push(); return
      }
      b.hp--; b.hits++
      if (b.hp > 0) { float(p.x, p.y - 30, `¡Uno! Faltan ${b.hp}`, true); burst(p.x, p.y + 14, ['#ffb3cf', '#a9d8ff'], 6); sfx.flip(); return }
      b.gone = true
      S.streak++; S.mult = multOf(S.streak)
      const n = b.hits
      const base = b.kind === 'gold' ? 300 : 100 * n + (n > 1 ? 50 * n : 0)
      const speedBonus = Math.round(60 * (1 - p.a))
      const pts = Math.round((base + speedBonus) * S.mult)
      S.score += pts; S.babies += b.kind === 'gold' ? 1 : n; if (b.kind === 'gold') S.gold++
      float(p.x, p.y - 30, `+${pts}${S.mult > 1 ? ` x${S.mult}` : ''}`, true)
      for (let k = 0; k < (b.kind === 'gold' ? 1 : n); k++) drops.push({ x: p.x + (k - (n - 1) / 2) * 22, y: p.y + 12, at: now, pink: (b.pink + k) % 2 === 0, gold: b.kind === 'gold' })
      burst(p.x, p.y, b.kind === 'gold' ? ['#ffd23f', '#fff6a0', '#ff9de2'] : ['#ffb3cf', '#a9d8ff', '#fff'], b.kind === 'gold' ? 22 : 12)
      b.kind === 'gold' ? sfx.star() : sfx.good()
      push()
    }
    cv.addEventListener('pointerdown', onDown)

    let raf, lastSec = TIME
    const loop = () => {
      const now = performance.now() - t0
      const secLeft = Math.max(0, TIME - now / 1000)
      if (Math.ceil(secLeft) !== lastSec) { lastSec = Math.ceil(secLeft); setLeft(secLeft) }
      while (pi < plan.length && plan[pi].at <= now) birds.push({ ...plan[pi++], born: now, hits: 0, gone: false })
      drawBg(ctx, W, H, stars)
      door = drawTown(ctx, W, H, now)
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
      for (const b of birds) {
        if (b.gone) continue
        const p = posOf(b, now)
        if (p.a >= 1) {
          b.gone = true
          if (b.kind !== 'crow' && !S.done) { S.lost++; if (S.streak) { S.streak = 0; S.mult = 1; push() } }
          continue
        }
        const flap = now / 110 + b.ph
        if (b.kind === 'crow') { drawCrow(ctx, p.x, p.y, b.dir, flap); continue }
        // hatillo(s) colgando del pico
        const bx = p.x + b.dir * 40, by = p.y + 10
        ctx.strokeStyle = '#d8c7a8'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(bx, p.y - 18); ctx.lineTo(bx, by - 10); ctx.stroke()
        if (b.kind === 'gold') { ctx.shadowColor = '#ffd23f'; ctx.shadowBlur = 20 }
        for (let k = 0; k < Math.max(1, b.hp); k++) drawBundle(ctx, bx + (k - (b.hp - 1) / 2) * 16, by + k * 3, (b.pink + k) % 2 === 0, b.hp > 1 ? 0.85 : 1, b.kind === 'gold')
        drawStork(ctx, p.x, p.y, b.dir, flap, b.kind === 'gold')
        ctx.shadowBlur = 0
        if (b.hits > 0 && b.hp > 0) { ctx.fillStyle = '#ffe066'; ctx.font = 'bold 14px system-ui'; ctx.fillText('●'.repeat(b.hits) + '○'.repeat(b.hp), p.x, p.y - 52) }
      }
      // bebés bajando en paracaídas hasta el paritorio
      for (const d of drops) {
        const a = Math.min(1, (now - d.at) / 1300)
        if (a >= 1) { if (!d.done) { d.done = true; burst(door.x, door.y + 20, ['#ff9de2', '#fff'], 6) } continue }
        const e = a * a * (3 - 2 * a)
        const x = d.x + (door.x - d.x) * e, y = d.y + (door.y - d.y) * e
        ctx.fillStyle = d.gold ? '#ffd23f' : d.pink ? '#ff7fae' : '#5fb6ff'
        ctx.beginPath(); ctx.arc(x, y - 22, 14, Math.PI, 0); ctx.fill()
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x - 14, y - 22); ctx.lineTo(x - 4, y - 8); ctx.moveTo(x + 14, y - 22); ctx.lineTo(x + 4, y - 8); ctx.stroke()
        drawBundle(ctx, x, y, d.pink, 0.8, d.gold)
      }
      for (const q of parts) {
        const a = (now - q.at) / 700; if (a > 1) continue
        ctx.globalAlpha = 1 - a; ctx.fillStyle = q.c
        ctx.beginPath(); ctx.arc(q.x + q.vx * a * 30, q.y + q.vy * a * 30 + a * a * 50, 3.5, 0, 6.28); ctx.fill()
      }
      ctx.globalAlpha = 1
      ctx.font = 'bold 20px system-ui'
      for (const f of floats) {
        const a = (now - f.at) / 900; if (a > 1) continue
        ctx.globalAlpha = 1 - a; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,.55)'; ctx.fillStyle = f.good ? '#ffe066' : '#ff6b6b'
        ctx.strokeText(f.txt, f.x, f.y - a * 40); ctx.fillText(f.txt, f.x, f.y - a * 40)
      }
      ctx.globalAlpha = 1
      if (secLeft <= 0 && !S.done) {
        S.done = true
        setEnd({ total: S.score, rows: [['👶 Bebés entregados', S.babies], ['✨ Cigüeñas doradas', S.gold], ['🐦‍⬛ Cuervos tocados', S.crows], ['💨 Bebés que se escaparon', S.lost]] })
        return
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    const bt = PHASES.map((p, i) => setTimeout(() => { setBanner({ ...p, i }); if (i) sfx.level(); setTimeout(() => setBanner(null), 2200) }, p.at))
    return () => { cancelAnimationFrame(raf); bt.forEach(clearTimeout); cv.removeEventListener('pointerdown', onDown) }
  }, [started])

  if (!started) return (
    <Ready title={theme.gameName || 'Paritorio exprés'} icon={theme.hero || '👩‍⚕️'} variant="night" onGo={() => setStarted(true)}>
      <p>Esta noche {heroName} está de guardia y las cigüeñas no paran. <b>Toca cada cigüeña</b> para que deje al bebé en el paritorio.</p>
      <p>👶👶 Gemelos y trillizos: <b>2 o 3 toques</b>. 🐦‍⬛ Cuervos: <b>−150</b>.</p>
      <p>Encadena entregas para multiplicar (hasta <b>x3</b>). Si se escapa un bebé, la racha se pierde.</p>
      <p><b>3 fases · 2:15 min.</b> Al final, ¡cigüeñas doradas de Disney!</p>
    </Ready>
  )
  return (
    <div className="pt-wrap">
      <div className="pt-hud"><HUD left={left} total={TIME} score={hud.score} extra={<span className={`pill ${hud.mult > 1 ? 'fire' : ''}`}>👶 {hud.babies}{hud.mult > 1 ? ` · x${hud.mult}` : ''}</span>} /></div>
      <canvas ref={canvasRef} className="pt-canvas" />
      {banner && !end && <div className="phase-banner" key={banner.i}><small>FASE {banner.i + 1}/3</small>{banner.name}<span>{banner.desc}</span></div>}
      {end && <Summary rows={end.rows} total={end.total} onDone={() => onFinish(end.total)} />}
    </div>
  )
}
