import { useEffect, useMemo, useRef, useState } from 'react'
import { makeRng } from './rng'
import { Ready, HUD, useCountdown, Scene, Summary } from './common'
import { sfx } from './sfx'
import { musica } from './musica'
import { bustSrc } from './paulaArt'
import { REYES, brazo, calle, caramelo, carbon, carroza, paraguas, premio, roscon, senora } from './cabalgataArt'
import './cabalgata.css'

// La cabalgata de Reyes (día de Alvarito y Carmen). Los Reyes tiran caramelos a puñados y se recogen con el paraguas del revés.
// 150 s: Melchor (juega Alvarito), Gaspar (juega Carmen, y llega la señora del carrito) y Baltasar (los dos, paraguas más ancho).
// Caramelo 50 × racha (x2 a los 10 seguidos, x3 a los 25), roscón +300, carbón −150 y fuera racha. El paraguas de premio agranda el tuyo 7 s.
const FASE = 50, TIME = FASE * 3
const FASES = [
  { quien: ['alvarito'], cada: 1500, n: [3, 5], vuelo: 2050, negro: 0.14, ancho: 1, texto: 'Alvarito saca el paraguas' },
  { quien: ['carmen'], cada: 1260, n: [4, 6], vuelo: 1750, negro: 0.2, ancho: 1, texto: 'Turno de Carmen. ¡Ojo con la señora!' },
  { quien: ['alvarito', 'carmen'], cada: 1020, n: [4, 7], vuelo: 1500, negro: 0.24, ancho: 1.22, texto: '¡Los dos juntos y a manos llenas!' },
]
const FRASES = ['¡Para mis nietos!', '¡Uy, hijo, no te había visto!', 'Uno más y me voy', '¡Este era mío!', 'Que tengo ocho nietos…', '¡Quita, que estoy mala de la espalda!']
const multi = (r) => (r >= 25 ? 3 : r >= 10 ? 2 : 1)
const faseDe = (ms) => Math.min(2, Math.floor(ms / 1000 / FASE))

// Todo lo que se tira sale de la semilla: a todos les cae lo mismo
function plan(seed) {
  const r = makeRng(seed), out = []
  FASES.forEach((f, p) => {
    const fin = (p + 1) * FASE * 1000 - 2200
    let c = 0.5, t = p * FASE * 1000 + 1500, k = 0
    while (t < fin) {
      c = Math.max(0.12, Math.min(0.88, c + (r.next() - 0.5) * 0.9))
      const n = f.n[0] + Math.floor(r.next() * (f.n[1] - f.n[0] + 1))
      for (let i = 0; i < n; i++) out.push({ at: t + i * 105, x: Math.max(0.06, Math.min(0.94, c + (r.next() - 0.5) * 0.3)), kind: 'car', c: Math.floor(r.next() * 4), vuelo: f.vuelo * (0.92 + r.next() * 0.16), alto: 20 + r.next() * 45, giro: r.next() * 6 })
      if (r.next() < f.negro * 3) { const lado = r.next() < 0.5 ? -1 : 1; out.push({ at: t + r.next() * 500, x: Math.max(0.06, Math.min(0.94, c + lado * (0.1 + r.next() * 0.16))), kind: 'negro', vuelo: f.vuelo, alto: 30, giro: r.next() * 6 }) }
      if (++k % 7 === 0) out.push({ at: t + 520, x: 0.1 + r.next() * 0.8, kind: 'roscon', vuelo: f.vuelo * 0.8, alto: 70, giro: 0 })
      if (k === 9) out.push({ at: t + 300, x: 0.15 + r.next() * 0.7, kind: 'premio', vuelo: f.vuelo, alto: 50, giro: 0 })
      t += f.cada * (0.85 + r.next() * 0.3)
    }
  })
  return out.sort((a, b) => a.at - b.at)
}

// Dónde empieza cada parte del ensayo, en ms (nombres en games/index.js)
const partes = (items) => { const p = items.find((i) => i.kind === 'premio' && i.at > FASE * 1000); return [0, FASE * 1000, p.at - 1500, FASE * 2000, TIME * 1000 - 12000] }

export default function Cabalgata({ seed, theme = {}, onFinish, onParte }) {
  const cvRef = useRef(null)
  const [started, setStarted] = useState(!!theme.directo) // directo y desde: solo en el ensayo, para entrar sin portada en la parte elegida
  const ini = useMemo(() => partes(plan(seed))[theme.desde] || 0, [])
  const [score, setScore] = useState(0)
  const [racha, setRacha] = useState(0)
  const [cartel, setCartel] = useState(null)
  const [end, setEnd] = useState(null)
  const S = useRef({ score: 0, racha: 0, mejor: 0, car: 0, ros: 0, negro: 0, robo: 0, done: false })
  const left = useCountdown(TIME - ini / 1000, started, () => {
    const s = S.current; s.done = true
    setEnd({ total: s.score, rows: [['Caramelos 🍬', s.car], ['Roscones', s.ros], ['Mejor racha 🔥', s.mejor], ['Carbones', s.negro], ['Se llevó la señora', s.robo]] })
  })

  useEffect(() => {
    if (!started) return
    const cv = cvRef.current, ctx = cv.getContext('2d'), dpr = Math.min(2, window.devicePixelRatio || 1)
    const W = cv.clientWidth, H = cv.clientHeight
    cv.width = W * dpr; cv.height = H * dpr; ctx.scale(dpr, dpr)
    // cada dibujo se pinta una sola vez a su tamaño: redibujar un SVG en cada fotograma va a tirones en el móvil
    const K = {}
    const pon = (k, src, w, h) => { const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = Math.ceil(w * dpr); c.height = Math.ceil(h * dpr); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); K[k] = { c, w, h } }; im.src = src }
    const z = Math.max(0.72, Math.min(1, H / 620)), cw = 190 * z, ch = cw * 200 / 240
    REYES.forEach((_, i) => { pon('rey' + i, carroza(i), cw, ch); pon('brazo' + i, brazo(i), 46 * z, 26 * z) })
    ;[0, 1, 2, 3].forEach((i) => pon('car' + i, caramelo(i), 36, 24))
    pon('roscon', roscon(), 54, 43); pon('negro', carbon(), 36, 32); pon('premio', premio(), 44, 44)
    pon('par', paraguas(), 112, 63); pon('parG', paraguas(true), 196, 74)
    pon('sen', senora(), 78, 92); pon('senF', senora(true), 78, 92)
    for (const q of ['alvarito', 'carmen']) for (const m of ['happy', 'idle']) pon(q + m, bustSrc(q, m), 78, 78)
    const dib = (k, x, y, rot = 0, esc = 1, flip) => { const i = K[k]; if (!i) return; ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot); if (esc !== 1 || flip) ctx.scale(flip ? -esc : esc, esc); ctx.drawImage(i.c, -i.w / 2, -i.h / 2, i.w, i.h); ctx.restore() }

    const items = plan(seed).filter((i) => i.at >= ini), PT = partes(plan(seed)), suelo = H - 12, yPar = suelo - 118 * z - 6, yTop = 6
    let px = W / 2, x = W / 2, tilt = 0, sx = W + 60, dice = null, feliz = 0, premioFin = 0, malo = 0, coge = 0, desde = 0, tira = -9999, fAnt = faseDe(ini) || -1, ahora = ini, parte = -1
    const mueve = (e) => { const b = cv.getBoundingClientRect(), m = faseDe(ahora) === 2 ? 63 : 40; px = Math.max(m, Math.min(W - m, e.clientX - b.left)) }
    cv.addEventListener('pointermove', mueve); cv.addEventListener('pointerdown', mueve)
    const carX = (t) => { const f = faseDe(t), u = (t - f * FASE * 1000) / 1000, a = Math.max(0, W / 2 - cw * 0.42); const entra = Math.min(1, u / 1.3), sale = f < 2 ? Math.max(0, (u - (FASE - 1.2)) / 1.2) : 0
      return W / 2 + Math.sin(u * 0.62 + f) * a * entra - (1 - (1 - (1 - entra) ** 3)) * (W / 2 + cw) + sale * sale * (W / 2 + cw) }
    const pos = (it, t) => { const k = (t - it.at) / it.vuelo; if (it.x0 == null) it.x0 = carX(it.at) + cw * 0.3; const y0 = yTop + ch * 0.42; return [it.x0 + (it.x * W - it.x0) * Math.min(1, k) , y0 + (yPar - y0) * Math.pow(k, 1.55) - it.alto * 4 * k * (1 - k) * (k < 1 ? 1 : 0)] }
    const flot = [], part = [], t0 = performance.now() - ini
    if (theme.directo) musica.play('wenceslas', 1)
    const chispa = (X, Y, c, n = 9) => { for (let i = 0; i < n; i++) part.push({ x: X, y: Y, vx: (Math.random() - 0.5) * 5, vy: -Math.random() * 5 - 1, at: ahora, c }) }
    let raf, last = ini
    const loop = () => {
      const now = performance.now() - t0, dt = Math.min(100, now - last), s = S.current; last = now; ahora = now
      const f = faseDe(now), F = FASES[f], grande = now < premioFin
      { const n = PT.filter((q) => q <= now).length - 1; if (n !== parte) { parte = n; onParte?.(n) } }
      if (f !== fAnt) { fAnt = f; if (f) sfx.level() }
      ctx.clearRect(0, 0, W, H)
      // carroza
      const X = carX(now), bota = Math.sin(now / 130) * 1.6
      dib('rey' + f, X, yTop + ch / 2 + bota, Math.sin(now / 420) * 0.012)
      { const u = Math.min(1, (now - tira) / 260), b = K['brazo' + f]; if (b) { ctx.save(); ctx.translate(X + cw * 0.12, yTop + ch * 0.52 + bota); ctx.rotate(-1.1 + u * 1.25); ctx.drawImage(b.c, 0, -b.h / 2, b.w, b.h); ctx.restore() } }
      // jugador
      const dx = px - x; x += dx * (1 - Math.pow(0.6, dt / 16.7)); tilt = Math.max(-0.22, Math.min(0.22, dx / 90))
      const medio = (grande ? 92 : 52 * F.ancho)
      // la señora: va a por el siguiente caramelo que caiga por su zona
      if (f >= 1 && !s.done) {
        let meta = null
        for (let i = desde; i < items.length && items[i].at < now; i++) { const it = items[i]; if (!it.fin && it.kind !== 'negro' && it.kind !== 'premio' && it.at + it.vuelo > now) { const m = it.x * W, q = Math.abs(m - sx) / (0.125 * (it.at + it.vuelo - now) + 24); if (q < 1.5 && (meta == null || Math.abs(m - sx) < Math.abs(meta - sx))) meta = m } }
        if (meta == null) meta = W / 2 + Math.sin(now / 2600) * W * 0.36
        const v = (f === 1 ? 0.1 : 0.125) * dt; sx += Math.max(-v, Math.min(v, meta - sx))
      } else if (f < 1) sx = W + 60
      // lo que cae
      while (desde < items.length && items[desde].fin) desde++
      for (let i = desde; i < items.length; i++) {
        const it = items[i]; if (now < it.at) break
        if (it.fin) continue
        if (!it.ya) { it.ya = true; tira = now }
        const [ix, iy] = pos(it, now)
        if (!it.pasa && iy >= yPar - 4) {
          it.pasa = true
          if (!s.done && Math.abs(ix - x) < medio + 6) {
            it.fin = true; let pts = 0, txt
            if (it.kind === 'negro') { pts = -150; s.negro++; s.racha = 0; malo = now; sfx.bad(); chispa(ix, yPar, '#444') }
            else if (it.kind === 'premio') { premioFin = now + 7000; txt = '¡Paraguas gigante!'; sfx.star(); chispa(ix, yPar, '#ffe066', 18) }
            else {
              s.racha++; s.mejor = Math.max(s.mejor, s.racha); const m = multi(s.racha); coge = now
              if (it.kind === 'roscon') { pts = 300; s.ros++; sfx.star(); chispa(ix, yPar, '#ffb347', 14) } else { pts = 50 * m; s.car++; sfx.good(); chispa(ix, yPar, ['#ff5a7a', '#4fc3ff', '#ffc83d', '#7de08a'][it.c], 5) }
              if (s.racha === 10 || s.racha === 25) { flot.push({ x: W / 2, y: H * 0.42, t: `¡Racha x${m}!`, at: now, ok: true, big: true }); sfx.level() }
            }
            const antes = s.score; s.score = Math.max(0, s.score + pts)
            if (pts || txt) flot.push({ x: Math.max(60, Math.min(W - 60, ix)), y: yPar - 22, t: txt || (pts > 0 ? `+${pts}` : `−${Math.min(150, antes)}`), at: now, ok: pts >= 0 })
            setScore(s.score); setRacha(s.racha); continue
          }
          if (!s.done && f >= 1 && it.kind !== 'negro' && it.kind !== 'premio' && Math.abs(ix - (sx + 26)) < 34) { it.fin = true; s.robo++; feliz = now; if (!dice || now - dice.at > 2600) dice = { t: FRASES[s.robo % FRASES.length], at: now }; sfx.tap(); continue }
        }
        if (iy > suelo - 8) { it.fin = true; continue }
        dib(it.kind === 'car' ? 'car' + it.c : it.kind, ix, iy, it.kind === 'premio' ? Math.sin(now / 200) * 0.2 : it.giro + now / (it.kind === 'roscon' ? 900 : 260), it.kind === 'premio' ? 1 + Math.sin(now / 140) * 0.08 : 1)
      }
      // la señora y su bocadillo
      if (f >= 1) {
        dib(now - feliz < 900 ? 'senF' : 'sen', sx, suelo - 40 + Math.abs(Math.sin(now / 110)) * -3)
        if (dice && now - dice.at < 1900) { ctx.font = '800 12px system-ui'; const w = ctx.measureText(dice.t).width + 18, bx = Math.max(6, Math.min(W - w - 6, sx - w / 2)), by = suelo - 118; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(bx, by, w, 24, 10) : ctx.rect(bx, by, w, 24); ctx.fill(); ctx.fillStyle = '#3a2348'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(dice.t, bx + w / 2, by + 12) }
      }
      // muñecos y paraguas
      const anda = Math.abs(dx) > 3 ? Math.abs(Math.sin(now / 80)) * 4 : 0, mal = now - malo < 700 && malo
      ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(x, suelo, 34 * F.ancho, 5, 0, 0, 6.3); ctx.fill()
      ctx.strokeStyle = '#6b4a2a'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x, suelo - 22); ctx.lineTo(x + tilt * 20, yPar + 40); ctx.stroke()
      F.quien.forEach((q, i) => dib(q + (mal ? 'idle' : 'happy'), x + (F.quien.length > 1 ? (i ? 25 : -25) : 0) + (mal ? Math.sin(now / 25) * 3 : 0), suelo - 36 - anda, 0, z))
      ctx.save(); ctx.translate(x, yPar + (grande ? 23 : 19)); ctx.rotate(tilt * 0.5); const e = 1 + Math.max(0, 1 - (now - coge) / 140) * 0.06
      { const p = K[grande ? 'parG' : 'par']; if (p && (!grande || premioFin - now > 1400 || Math.floor(now / 130) % 2)) { const a = grande ? 1 : F.ancho; ctx.drawImage(p.c, -p.w / 2 * a * e, -p.h / 2, p.w * a * e, p.h) } } ctx.restore()
      // chispas y puntos
      for (let i = part.length - 1; i >= 0; i--) { const p = part[i], a = (now - p.at) / 600; if (a > 1) { part.splice(i, 1); continue } ctx.globalAlpha = 1 - a; ctx.fillStyle = p.c; ctx.fillRect(p.x + p.vx * a * 30 - 3, p.y + p.vy * a * 30 + a * a * 70 - 3, 6, 6) }
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'
      for (let i = flot.length - 1; i >= 0; i--) { const q = flot[i], a = (now - q.at) / (q.big ? 1200 : 750); if (a > 1) { flot.splice(i, 1); continue } ctx.globalAlpha = 1 - a * a; ctx.font = `900 ${q.big ? 34 : 20}px system-ui`; ctx.strokeStyle = 'rgba(30,12,40,.75)'; ctx.lineWidth = 5; ctx.fillStyle = q.ok ? '#ffe066' : '#ff7a7a'; ctx.strokeText(q.t, q.x, q.y - a * 42); ctx.fillText(q.t, q.x, q.y - a * 42) }
      ctx.globalAlpha = 1
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    if (new URLSearchParams(location.search).get('bot')) window.__cb = { S: S.current, items, W, mueve: (v) => { px = v }, now: () => ahora }
    const ts = FASES.map((q, i) => i >= faseDe(ini) && setTimeout(() => { setCartel({ ...q, i }); setTimeout(() => setCartel((c) => (c?.i === i ? null : c)), 2100) }, Math.max(0, i * FASE * 1000 - ini)))
    return () => { ts.forEach(clearTimeout); cancelAnimationFrame(raf); cv.removeEventListener('pointermove', mueve); cv.removeEventListener('pointerdown', mueve) }
  }, [started])

  if (!started) return (
    <Ready title={theme.gameName || 'La cabalgata de Reyes'} icon="👑" variant="night" music="wenceslas" onGo={() => setStarted(true)}
      cover={{ bg: calle(), by: 'El juego de Alvarito y Carmen', time: '2:30 min', tint: ['#ffe066', '#6a2a8a'], props: ['🍬', '👑', '⭐'],
        heroes: [{ src: carroza(2), h: 96, y: 10, z: 1 }, { src: bustSrc('alvarito', 'happy'), h: 50, x: -31, z: 3 }, { src: bustSrc('carmen', 'happy'), h: 50, x: 31, z: 3 }] }}>
      <p>Ya vienen los Reyes por Sevilla. Arrastra el dedo para mover <b>el paraguas del revés</b> y recoge todo lo que tiren.</p>
      <p><b>Caramelo +50</b> y <b>roscón +300</b>. Con 10 seguidos valen <b>el doble</b>, y con 25, <b>el triple</b> 🔥.</p>
      <p>El <b>carbón</b> resta 150 y te quita la racha. El <b>paraguas de premio</b> agranda el tuyo 7 segundos.</p>
      <p>Con Gaspar llega <b>la señora del carrito</b>: se lleva todo lo que no recojas tú. Es para sus nietos.</p>
    </Ready>
  )
  const m = multi(racha)
  return (
    <Scene variant="cozy" className="cb-scene" back={calle()}>
      <HUD left={left} total={TIME} score={score} extra={m > 1 ? <span className="pill fire">🔥 x{m}</span> : <span className="pill">{REYES[Math.min(2, Math.floor((TIME - left) / FASE))].name}</span>} />
      <canvas ref={cvRef} className="catch-canvas2" />
      {cartel && !end && <div className="phase-banner" key={cartel.i}><small>FASE {cartel.i + 1}/3</small>¡{REYES[cartel.i].name}!<span>{cartel.texto}</span></div>}
      {end && <Summary title="¡Felices Reyes!" rows={end.rows} total={end.total} onDone={() => onFinish(end.total)} />}
    </Scene>
  )
}
