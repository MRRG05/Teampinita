import { useEffect, useRef, useState } from 'react'
import { makeRng } from './rng'
import { Ready, HUD, useCountdown, Scene, Summary, Burst } from './common'
import { sfx } from './sfx'

// El psicotécnico de Pablo (psicólogo reconvertido en informático, opos aprobadas, fumador).
// 4 fases de 38 s (≈2,5 min): series psicotécnicas, luces en binario, test de Stroop
// y examen final mezclado con el humo del cigarro de Pablo tapando la hoja.
// Acierto +100 (+20 por racha, máx. +200), fallo −50. Humo apartado +10.
// Al final, la puntuación se traduce en "nota de la oposición" (sobre 10).
const PT = 38
const PHASES = [
  { key: 'series', name: 'Series psicotécnicas', desc: '¿Qué viene después?', say: 'Empezamos con lo clásico de las opos.' },
  { key: 'bin', name: 'Luces en binario', desc: 'Cada bombilla vale lo que pone debajo', say: 'Ahora que soy informático… ¡binario!' },
  { key: 'stroop', name: 'Test de Stroop', desc: 'Toca el COLOR de la tinta, no lo que pone', say: 'Esto sí es de psicólogo de verdad.' },
  { key: 'final', name: 'Examen final', desc: 'De todo un poco… con humo 🚬', say: 'Salgo a fumar… bueno, fumo aquí mismo.' },
]
const GOOD = ['Interesante… 🧐', 'Buena capacidad de abstracción', 'Eso es de APTO', 'Tienes alma de funcionario', 'Me gusta tu perfil 👌', 'Anoto: "resolutivo" ✍️', '¡Plaza, plaza!']
const BAD = ['Eso lo trabajamos en terapia', '¿Y cómo te hace sentir eso?', 'Respira hondo…', 'Ese fallo dice mucho de ti', 'Anoto: "impulsivo" ✍️', 'Hay que estudiar más, ¿eh?', 'Así no se aprueban opos']
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
const EMO = ['🎄', '🎁', '⭐', '🔔', '🍪', '⛄', '🦌', '🕯️']
const COL = [
  { n: 'ROJO', c: '#e8333f' }, { n: 'VERDE', c: '#1fae5b' }, { n: 'AZUL', c: '#2f6fe8' }, { n: 'AMARILLO', c: '#f2b705' },
]
const BULB = ['#ff4d5e', '#ffd23d', '#4dd4ff', '#62e88a', '#c77dff']

function numOpts(rng, r, spread) {
  const o = new Set([r])
  let guard = 0
  while (o.size < 4 && guard++ < 50) { const d = r + rng.int(-spread, spread); if (d !== r && d >= 0) o.add(d) }
  for (let k = 1; o.size < 4; k++) o.add(r + k)
  return rng.shuffle([...o])
}

function makeSeries(rng, lvl) {
  const kinds = lvl < 3 ? ['ar', 'emo', 'let'] : lvl < 7 ? ['ar', 'geo', 'alt', 'emo', 'let', 'inc'] : ['geo', 'alt', 'fib', 'sq', 'inc', 'let2', 'emo4']
  const k = rng.pick(kinds)
  let items = [], ans, opts
  if (k === 'ar') { const a = rng.int(1, 20), d = rng.int(2, 9) * (lvl > 4 && rng.next() < 0.3 ? -1 : 1), a0 = d < 0 ? a + 60 : a; items = [0, 1, 2, 3, 4].map(i => a0 + i * d); ans = a0 + 5 * d; opts = numOpts(rng, ans, 6) }
  if (k === 'geo') { const a = rng.int(1, 4), m = rng.pick([2, 3]); items = [0, 1, 2, 3].map(i => a * m ** i); ans = a * m ** 4; opts = numOpts(rng, ans, Math.max(6, ans / 4 | 0)) }
  if (k === 'alt') { const a = rng.int(10, 30), p = rng.int(3, 9), q = rng.int(1, p - 1); let v = a; items = [v]; for (let i = 1; i < 6; i++) { v += i % 2 ? p : -q; items.push(v) } ans = v - q; opts = rng.shuffle([ans, v + p, v - p, v + q].filter((x, i, s) => s.indexOf(x) === i)); if (opts.length < 4) opts = numOpts(rng, ans, 5) }
  if (k === 'fib') { let a = rng.int(1, 5), b = rng.int(1, 6); items = [a, b]; for (let i = 0; i < 3; i++) { [a, b] = [b, a + b]; items.push(b) } ans = a + b; opts = numOpts(rng, ans, 5) }
  if (k === 'sq') { const s = rng.int(1, 6); items = [0, 1, 2, 3, 4].map(i => (s + i) ** 2); ans = (s + 5) ** 2; opts = numOpts(rng, ans, 8) }
  if (k === 'inc') { const a = rng.int(1, 10), d0 = rng.int(1, 3); let v = a; items = [v]; for (let i = 0; i < 4; i++) { v += d0 + i; items.push(v) } ans = v + d0 + 4; opts = rng.shuffle([ans, ans - 1, ans + 1, v + d0 + 3 === ans - 1 ? ans + 2 : v + d0 + 3].filter((x, i, s) => s.indexOf(x) === i)); if (opts.length < 4) opts = numOpts(rng, ans, 4) }
  if (k === 'let' || k === 'let2') {
    // sin cruzar la N/Ñ para que no haya dudas
    let idx
    if (k === 'let') {
      const back = rng.next() < 0.35
      const s = back ? rng.int(24, 25) : rng.pick([rng.int(0, 3), rng.int(14, 15)])
      idx = [0, 1, 2, 3, 4, 5].map(i => s + (back ? -2 : 2) * i)
    } else {
      const s = rng.int(0, 3)
      idx = [0, 1, 2, 3, 4, 5].map(i => (i % 2 ? 25 - s - (i - 1) / 2 : s + i / 2))
    }
    items = idx.slice(0, 5).map(i => ABC[i]); ans = ABC[idx[5]]
    const o = new Set([ans]); for (const d of rng.shuffle([-2, -1, 1, 2, 3])) { if (o.size < 4 && idx[5] + d >= 0 && idx[5] + d < 26) o.add(ABC[idx[5] + d]) }
    opts = rng.shuffle([...o])
  }
  if (k === 'emo' || k === 'emo4') {
    const pool = rng.shuffle(EMO)
    const pat = k === 'emo' ? (rng.next() < 0.5 ? [0, 1] : [0, 1, 2]) : rng.pick([[0, 1, 1, 2], [0, 0, 1, 2], [0, 1, 2, 1]])
    const len = k === 'emo' ? 6 : 7
    const seq = Array.from({ length: len + 1 }, (_, i) => pool[pat[i % pat.length]])
    items = seq.slice(0, len); ans = seq[len]
    opts = rng.shuffle([...new Set([ans, pool[0], pool[1], pool[2], pool[3]])].slice(0, 4))
    if (!opts.includes(ans)) opts[0] = ans
  }
  return { type: 'series', items, ans, opts }
}

function makeBin(rng, lvl) {
  const bits = lvl < 3 ? 3 : lvl < 8 ? 4 : 5
  const n = rng.int(1, 2 ** bits - 1)
  const mode = lvl < 2 ? 'set' : rng.next() < 0.55 ? 'set' : 'read'
  if (mode === 'set') return { type: 'binset', bits, n }
  const o = new Set([n])
  for (const b of rng.shuffle([...Array(bits).keys()])) if (o.size < 4) o.add(n ^ (1 << b))
  return { type: 'binread', bits, n, ans: n, opts: rng.shuffle([...o]) }
}

function makeStroop(rng, lvl, final) {
  const w = rng.int(0, 3)
  let ink = rng.int(0, 3)
  if (rng.next() < 0.82) while (ink === w) ink = rng.int(0, 3)
  const rule = (final || lvl >= 8) && rng.next() < 0.35 ? 'word' : 'ink'
  return { type: 'stroop', w, ink, rule, ans: rule === 'ink' ? ink : w, opts: rng.shuffle([0, 1, 2, 3]) }
}

function makeQ(rng, ph, n) {
  if (ph === 0) return makeSeries(rng, n)
  if (ph === 1) return makeBin(rng, n)
  if (ph === 2) return makeStroop(rng, n, false)
  const t = rng.pick(['series', 'series', 'bin', 'stroop'])
  return t === 'series' ? makeSeries(rng, 7 + n) : t === 'bin' ? makeBin(rng, 6 + n) : makeStroop(rng, 9, true)
}

// Pablo en chibi (sin rasgos reales): sudadera de informático, libreta de psicólogo y su cigarro
function Pablo({ mood, big }) {
  return (
    <svg className={`ps-pablo ${big ? 'big' : ''}`} viewBox="0 0 80 84" aria-hidden>
      <path d="M12 84 Q12 58 40 58 Q68 58 68 84Z" fill="#3c4b6e" />
      <path d="M33 59 L40 70 L47 59" fill="none" stroke="#2a3552" strokeWidth="3" />
      <text x="40" y="80" fontSize="9" fontWeight="900" textAnchor="middle" fill="#8fe3a8" fontFamily="monospace">&lt;/&gt;</text>
      <circle cx="40" cy="34" r="24" fill="#f6d2b0" />
      <path d="M16 32 Q16 8 40 8 Q64 8 64 30 Q56 18 40 20 Q26 18 16 32Z" fill="#4a3426" />
      <circle cx="31" cy="36" r="7.5" fill="none" stroke="#222" strokeWidth="2" />
      <circle cx="49" cy="36" r="7.5" fill="none" stroke="#222" strokeWidth="2" />
      <path d="M38.5 36 h3" stroke="#222" strokeWidth="2" />
      <circle cx="31" cy="37" r="2.4" fill="#222" /><circle cx="49" cy="37" r="2.4" fill="#222" />
      <circle cx="24" cy="45" r="3" fill="#f3a0a0" opacity=".6" /><circle cx="56" cy="45" r="3" fill="#f3a0a0" opacity=".6" />
      {mood === 'good' && <path d="M33 47 Q40 54 47 47" fill="none" stroke="#7a3a2a" strokeWidth="2.4" strokeLinecap="round" />}
      {mood === 'bad' && <path d="M34 51 Q40 46 46 51" fill="none" stroke="#7a3a2a" strokeWidth="2.4" strokeLinecap="round" />}
      {!mood && <path d="M35 49 h9" stroke="#7a3a2a" strokeWidth="2.4" strokeLinecap="round" />}
      <g transform="rotate(-12 46 49)"><rect x="44" y="47.5" width="20" height="3.4" rx="1" fill="#fff" /><rect x="44" y="47.5" width="5" height="3.4" fill="#e0a35a" /><circle cx="64.5" cy="49.2" r="2" fill="#ff6a2a" className="ps-ember" /></g>
      <g className="ps-wisp"><circle cx="69" cy="40" r="3" fill="#dfe6ee" /><circle cx="72" cy="32" r="4" fill="#dfe6ee" /><circle cx="68" cy="23" r="5" fill="#dfe6ee" /></g>
    </svg>
  )
}

// Temporizador en forma de cigarro que se consume
function Cig({ frac }) {
  return (
    <div className="ps-cig">
      <div className="ps-cig-filter" />
      <div className="ps-cig-paper" style={{ width: `${Math.max(0, frac) * 84}%` }}><i className="ps-cig-ember" /></div>
    </div>
  )
}

function Bulbs({ bits, lit, onTap, big }) {
  return (
    <div className={`ps-garland ${big ? 'big' : ''}`}>
      <svg className="ps-wire" viewBox="0 0 100 20" preserveAspectRatio="none"><path d="M0 4 Q25 18 50 6 T100 4" fill="none" stroke="#1d3b22" strokeWidth="1.6" /></svg>
      {Array.from({ length: bits }, (_, i) => {
        const b = bits - 1 - i, on = (lit >> b) & 1
        return (
          <button key={i} className={`ps-bulb ${on ? 'on' : ''}`} style={{ '--c': BULB[b] }} disabled={!onTap} onPointerDown={onTap ? (e) => { e.preventDefault(); onTap(b) } : undefined}>
            <span className="ps-cap" /><span className="ps-glass" /><small>{2 ** b}</small>
          </button>
        )
      })}
    </div>
  )
}

export default function Psico({ seed, theme, onFinish }) {
  const name = theme.heroName || 'Pablo'
  const rng = useRef(null)
  if (!rng.current) rng.current = makeRng(seed)
  const smokeRng = useRef(null)
  if (!smokeRng.current) smokeRng.current = makeRng(seed + 777)
  const [started, setStarted] = useState(false)
  const [ph, setPh] = useState(0)
  const [intro, setIntro] = useState(true)
  const [n, setN] = useState(0)
  const [q, setQ] = useState(() => makeQ(rng.current, 0, 0))
  const [lit, setLit] = useState(0)
  const [score, setScore] = useState(0)
  const [streak, setStreak] = useState(0)
  const [flash, setFlash] = useState(null)
  const [burst, setBurst] = useState(null)
  const [say, setSay] = useState({ t: PHASES[0].say, mood: null, id: 0 })
  const [smoke, setSmoke] = useState([])
  const [end, setEnd] = useState(null)
  const pending = useRef(null)
  const S = useRef({ score: 0, ok: [0, 0, 0, 0], ko: 0, best: 0, streak: 0, per: [0, 0, 0, 0], taps: 0, puffs: 0 })

  useEffect(() => {
    if (!started) return
    clearTimeout(pending.current); setFlash(null)
    setIntro(true); setN(0); setLit(0); setSmoke([]); S.current.taps = 0
    setQ(makeQ(rng.current, ph, 0)); setSay({ t: PHASES[ph].say, mood: null, id: Date.now() })
    if (ph > 0) sfx.level()
    const t = setTimeout(() => setIntro(false), 1900)
    return () => clearTimeout(t)
  }, [started, ph])

  useEffect(() => () => clearTimeout(pending.current), [])

  // Fase final: el humo de Pablo va tapando la hoja
  useEffect(() => {
    if (ph !== 3 || intro || end) return
    let id = 1, timer
    const r = smokeRng.current
    const spawn = () => {
      const p = { id: id++, x: 12 + r.next() * 76, y: 8 + r.next() * 80, s: 110 + r.next() * 50 }
      setSmoke(s => s.length >= 4 ? s : [...s, p])
      timer = setTimeout(spawn, 1800 + r.next() * 1400)
    }
    timer = setTimeout(spawn, 1200)
    return () => clearTimeout(timer)
  }, [ph, intro, end])

  const left = useCountdown(PT, started && !intro && !end, () => {
    if (ph < 3) { setPh(ph + 1); return }
    const s = S.current
    const nota = Math.min(10, s.score / 1300)
    const apto = nota >= 5
    setEnd({
      total: s.score,
      title: `Nota: ${nota.toFixed(2).replace('.', ',')} · ${nota >= 8 ? '¡PLAZA! 🏆' : apto ? 'APTO ✅' : 'NO APTO 📚'}`,
      rows: [...PHASES.map((p, i) => [`${i + 1}. ${p.name}`, `${s.ok[i]} ✅ · ${s.per[i]}`]), ['Humo apartado 💨', s.puffs], ['Fallos', s.ko], ['Mejor racha 🔥', s.best]],
    })
  })

  function result(ok, x, y, half = false, pick = null) {
    if (flash || end || intro) return
    const s = S.current
    const before = s.score
    if (ok) {
      const pts = Math.round((100 + 20 * Math.min(s.streak, 10)) * (half ? 0.5 : 1))
      s.score += pts; s.ok[ph]++; s.streak++; s.best = Math.max(s.best, s.streak)
      setBurst({ id: Date.now(), x, y, text: `+${pts}` }); sfx.good()
      if (s.streak % 4 === 0 || Math.random() < 0.18) setSay({ t: GOOD[(Math.random() * GOOD.length) | 0], mood: 'good', id: Date.now() })
    } else {
      s.score = Math.max(0, s.score - 50); s.ko++; s.streak = 0; sfx.bad()
      setSay({ t: BAD[(Math.random() * BAD.length) | 0], mood: 'bad', id: Date.now() })
    }
    s.per[ph] += s.score - before
    setScore(s.score); setStreak(s.streak); setFlash({ ok, x, y, pick })
    pending.current = setTimeout(() => { setFlash(null); setN(n + 1); setQ(makeQ(rng.current, ph, n + 1)); setLit(0); s.taps = 0 }, ok ? 260 : 650)
  }

  function choose(v, i) {
    const x = i % 2 ? 75 : 25, y = i < 2 ? 62 : 82
    result(v === q.ans, x, y, false, i)
  }

  function toggle(b) {
    if (flash || end || intro || q.type !== 'binset') return
    sfx.tap()
    S.current.taps++
    const nl = lit ^ (1 << b)
    setLit(nl)
    if (nl === q.n) {
      const need = q.n.toString(2).split('1').length - 1
      result(true, 50, 70, S.current.taps > need + 3)
    }
  }

  function blow(id) {
    setSmoke(s => s.filter(p => p.id !== id))
    S.current.score += 10; S.current.puffs++; S.current.per[3] += 10; setScore(S.current.score)
    sfx.splash()
  }

  if (!started) return (
    <Ready title={theme.gameName || `El psicotécnico de ${name}`} icon={<Pablo mood="good" big />} variant="office" onGo={() => setStarted(true)}>
      <p>{name} (psicólogo, ahora informático y con plaza 😎) es el tribunal de tu oposición navideña.</p>
      <p><b>4 pruebas de {PT} s</b>: series, binario con bombillas, test de Stroop y examen final… con humo.</p>
      <p>Acierto <b>+100</b> y extra por racha 🔥. Fallo <b>−50</b>. Al final, tu nota.</p>
    </Ready>
  )

  const P = PHASES[ph]
  const picked = flash?.pick
  const curSum = lit
  return (
    <Scene variant="office">
      <HUD left={intro ? PT : left} score={score} extra={streak >= 2 ? <span className="pill fire">🔥 x{streak}</span> : <span className="pill">{ph + 1}/4 · #{n + 1}</span>} />
      <Cig frac={(intro ? PT : left) / PT} />
      <div className="ps-tribunal">
        <Pablo mood={flash ? (flash.ok ? 'good' : 'bad') : say.mood} />
        <div className="ps-bubble" key={say.id}><small>{name.toUpperCase()} · TRIBUNAL</small>{say.t}</div>
      </div>
      {intro && !end ? <div className="lvl-intro"><small>PRUEBA {ph + 1} DE 4</small>{P.name}<span>{P.desc}</span></div> : (
        <div className="ps-main">
          {q.type === 'series' && <>
            <div className={`ps-card paper ${flash ? (flash.ok ? 'ok' : 'bad') : ''}`}>
              <div className="ps-head">OPOSICIÓN · TALLER DEL POLO NORTE · Nº {n + 1}</div>
              <div className="ps-ask">¿Qué sigue en la serie?</div>
              <div className={`ps-series ${q.items.length > 5 ? 'many' : ''}`} key={ph + '-' + n}>
                {q.items.map((it, i) => <span key={i}>{it}</span>)}<span className="ps-q">?</span>
              </div>
            </div>
            <Opts q={q} flash={flash} picked={picked} onPick={choose} render={(o) => o} />
          </>}
          {q.type === 'binread' && <>
            <div className={`ps-card term ${flash ? (flash.ok ? 'ok' : 'bad') : ''}`}>
              <div className="ps-head">pablo@polonorte:~$ ./leer_luces</div>
              <div className="ps-ask">¿Qué número marcan las luces?</div>
              <Bulbs bits={q.bits} lit={q.n} />
            </div>
            <Opts q={q} flash={flash} picked={picked} onPick={choose} render={(o) => o} />
          </>}
          {q.type === 'binset' && <>
            <div className={`ps-card term ${flash ? (flash.ok ? 'ok' : 'bad') : ''}`}>
              <div className="ps-head">pablo@polonorte:~$ ./encender {q.n}</div>
              <div className="ps-ask">Enciende las luces que sumen</div>
              <div className="ps-target"><b>{q.n}</b><span className={curSum > q.n ? 'over' : ''}>ahora: {curSum}</span></div>
            </div>
            <Bulbs bits={q.bits} lit={lit} onTap={toggle} big />
          </>}
          {q.type === 'stroop' && <>
            <div className={`ps-card lab ${flash ? (flash.ok ? 'ok' : 'bad') : ''}`}>
              <div className={`ps-rule ${q.rule}`} key={q.rule + n}>{q.rule === 'ink' ? '🎨 Toca el COLOR de la tinta' : '📖 ¡Ojo! Toca lo que PONE'}</div>
              <div className="ps-word" style={{ color: COL[q.ink].c }} key={ph + '-' + n}>{COL[q.w].n}</div>
            </div>
            <Opts q={q} flash={flash} picked={picked} onPick={choose} render={(o) => COL[o].n} stroop />
          </>}
          {burst && <Burst key={burst.id} x={burst.x} y={burst.y} text={burst.text} />}
          {smoke.map(p => (
            <button key={p.id} className="ps-smoke" style={{ left: `${p.x}%`, top: `${p.y}%`, width: p.s, height: p.s * 0.72 }} onPointerDown={(e) => { e.preventDefault(); e.stopPropagation(); blow(p.id) }} aria-label="Apartar humo" />
          ))}
        </div>)}
      {end && <Summary title={end.title} rows={end.rows} total={end.total} onDone={() => onFinish(end.total)} />}
    </Scene>
  )
}

function Opts({ q, flash, picked, onPick, render, stroop }) {
  return (
    <div className={`ps-opts ${stroop ? 'stroop' : ''}`}>
      {q.opts.map((o, i) => (
        <button key={i}
          className={`ps-opt ${flash && picked === i ? (flash.ok ? 'ok' : 'bad') : ''} ${flash && !flash.ok && o === q.ans ? 'reveal' : ''}`}
          onPointerDown={(e) => { e.preventDefault(); onPick(o, i) }}>
          <i>{'abcd'[i]}</i><span>{render(o)}</span>
        </button>
      ))}
    </div>
  )
}
