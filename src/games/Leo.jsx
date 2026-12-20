import { useEffect, useRef, useState } from 'react'
import { makeRng } from './rng'
import { Ready, HUD, Scene, Summary, Burst } from './common'

// Cuidar a Leo (juego especial para Mario y Paula, los futuros papis). 150 s en 3 fases.
//  Leo pide cosas (bocadillos con su necesidad): elige la herramienta correcta abajo.
//    🍼 hambre · 🧷 pañal · 🎵 nana (sueño o llanto) · 🧸 aburrido · 🤲 gases (3 palmaditas)
//  Bien: +100 (+50 si eres rápido). Herramienta equivocada: -30. Si se le acaba la paciencia, llora: -60.
//  Fase 2 (Capitán Mario): visitas que vienen a despertarle; tócalas antes de que lleguen a la cuna (+120).
//  Fase 3 (Teacher Paula): tarjetas de inglés; elige la palabra correcta (+80).
//  Cada llanto o error quita descanso a los papis; al final, +3 por cada % de descanso que les quede.
const TIME = 150
const PHASES = [
  { at: 0, name: 'Turno de noche', desc: 'Mario y Paula duermen: ¡atiende a Leo!' },
  { at: 50000, name: 'Perímetro del Capitán Mario', desc: '¡Que no entren visitas a despertarle!' },
  { at: 100000, name: 'English class with Paula', desc: 'Enseña inglés a Leo sin descuidarle' },
]
const phaseAt = (t) => (t < 50000 ? 0 : t < 100000 ? 1 : 2)

const NEEDS = {
  hambre: { icon: '😋', label: 'Hambre', tool: 'bibe', taps: 1 },
  panal: { icon: '💩', label: 'Pañal sucio', tool: 'panal', taps: 1 },
  sueno: { icon: '🥱', label: 'Sueño', tool: 'nana', taps: 1 },
  aburrido: { icon: '😒', label: 'Se aburre', tool: 'juguete', taps: 1 },
  gases: { icon: '🫧', label: 'Gases', tool: 'palmas', taps: 3 },
  llanto: { icon: '😭', label: '¡Despierto!', tool: 'nana', taps: 2 },
}
const TOOLS = [
  { k: 'bibe', icon: '🍼', name: 'Biberón' },
  { k: 'panal', icon: '🧷', name: 'Pañal' },
  { k: 'nana', icon: '🎵', name: 'Nana' },
  { k: 'juguete', icon: '🧸', name: 'Juguete' },
  { k: 'palmas', icon: '🤲', name: 'Palmadita' },
]
const SLOTS = [{ x: 15, y: 50 }, { x: 85, y: 50 }]
const VISITORS = [
  { e: '👵', name: 'la abuela' }, { e: '👴', name: 'el abuelo' }, { e: '🐶', name: 'el perro' },
  { e: '🥁', name: 'el vecino del tambor' }, { e: '🎺', name: 'la charanga' }, { e: '🙋‍♀️', name: 'la vecina cotilla' },
]
const WORDS = [
  ['🐶', 'DOG'], ['🐱', 'CAT'], ['🦆', 'DUCK'], ['⚽', 'BALL'], ['🥛', 'MILK'], ['🌙', 'MOON'], ['⭐', 'STAR'],
  ['🍎', 'APPLE'], ['🐻', 'BEAR'], ['🚗', 'CAR'], ['🐟', 'FISH'], ['☀️', 'SUN'], ['🐮', 'COW'], ['🍌', 'BANANA'],
  ['🏠', 'HOUSE'], ['🎄', 'TREE'], ['❄️', 'SNOW'], ['🐷', 'PIG'], ['👟', 'SHOE'], ['🎁', 'GIFT'],
]

function buildPlan(seed) {
  const r = makeRng(seed)
  const kinds = ['hambre', 'panal', 'sueno', 'aburrido', 'gases']
  const needs = []
  let last = null
  for (let i = 0; i < 120; i++) {
    let k = r.pick(kinds)
    if (k === last) k = r.pick(kinds)
    needs.push(k); last = k
  }
  const visitors = []
  let t = 53000
  while (t < TIME * 1000 - 4000) {
    const ph = phaseAt(t)
    visitors.push({ at: t, side: r.next() < 0.5 ? -1 : 1, v: r.pick(VISITORS), dur: ph === 1 ? 4200 - (t - 50000) / 40 : 3600 })
    t += (ph === 1 ? 5200 : 8500) + r.next() * 2200
  }
  const cards = []
  t = 102500
  while (t < TIME * 1000 - 3000) {
    const pool = [...WORDS]
    const opts = []
    for (let j = 0; j < 3; j++) opts.push(pool.splice(r.int(0, pool.length - 1), 1)[0])
    const ok = r.int(0, 2)
    cards.push({ at: t, pic: opts[ok][0], answer: opts[ok][1], opts: opts.map(o => o[1]) })
    t += 6500 + r.next() * 1500
  }
  return { needs, visitors, cards }
}

// Leo dibujado (sin fotos): carita según el humor
function Baby({ mood }) {
  const eyes = {
    happy: <><path d="M44 50 q5 -6 10 0" /><path d="M66 50 q5 -6 10 0" /></>,
    calm: <><circle cx="49" cy="50" r="3.6" fill="#3a2a20" stroke="none" /><circle cx="71" cy="50" r="3.6" fill="#3a2a20" stroke="none" /></>,
    fussy: <><path d="M44 47 l10 3" /><path d="M76 47 l-10 3" /><circle cx="49" cy="53" r="3" fill="#3a2a20" stroke="none" /><circle cx="71" cy="53" r="3" fill="#3a2a20" stroke="none" /></>,
    cry: <><path d="M43 50 q6 5 12 0" /><path d="M65 50 q6 5 12 0" /></>,
    sleep: <><path d="M44 52 q5 4 10 0" /><path d="M66 52 q5 4 10 0" /></>,
  }[mood]
  const mouth = {
    happy: <path d="M50 64 q10 12 20 0 z" fill="#c8455a" />,
    calm: <path d="M54 65 q6 5 12 0" fill="none" />,
    fussy: <path d="M53 69 q7 -6 14 0" fill="none" />,
    cry: <ellipse cx="60" cy="68" rx="8" ry="7" fill="#9e2b3f" />,
    sleep: <circle cx="60" cy="66" r="3" fill="#c8455a" stroke="none" />,
  }[mood]
  return (
    <svg viewBox="0 0 120 130" className={`lb-baby m-${mood}`}>
      <g stroke="#3a2a20" strokeWidth="3" strokeLinecap="round" fill="none">
        <rect x="30" y="80" width="60" height="44" rx="22" fill="#7ec4f0" stroke="none" />
        <text x="60" y="102" textAnchor="middle" fontSize="15" fontWeight="900" fill="#fff" stroke="none" fontFamily="system-ui">LEO</text>
        <circle cx="30" cy="96" r="9" fill="#ffd9b8" stroke="none" />
        <circle cx="90" cy="96" r="9" fill="#ffd9b8" stroke="none" />
        <circle cx="60" cy="56" r="34" fill="#ffd9b8" stroke="none" />
        <circle cx="26" cy="56" r="7" fill="#ffcfa8" stroke="none" /><circle cx="94" cy="56" r="7" fill="#ffcfa8" stroke="none" />
        <path d="M52 24 q6 -12 12 -2 q4 -8 8 2" strokeWidth="3.5" stroke="#a5683a" />
        <circle cx="42" cy="62" r="6" fill="#ff9aa8" opacity=".55" stroke="none" />
        <circle cx="78" cy="62" r="6" fill="#ff9aa8" opacity=".55" stroke="none" />
        {eyes}
        {mouth}
        {mood === 'cry' && <><path className="lb-tear" d="M46 56 q-3 8 0 12 q3 -4 0 -12" fill="#7fd3ff" stroke="none" /><path className="lb-tear t2" d="M74 56 q-3 8 0 12 q3 -4 0 -12" fill="#7fd3ff" stroke="none" /></>}
      </g>
    </svg>
  )
}

export default function Leo({ seed, theme, onFinish }) {
  const baby = theme.baby || 'Leo'
  const dad = theme.dad || 'Mario'
  const mom = theme.mom || 'Paula'
  const [started, setStarted] = useState(false)
  const [, setTick] = useState(0)
  const [banner, setBanner] = useState(null)
  const [end, setEnd] = useState(null)
  const S = useRef(null)
  if (!S.current) {
    S.current = {
      plan: buildPlan(seed), t0: 0, now: 0, score: 0, done: false, rest: 100,
      needs: [], ni: 0, nextNeed: 1500, visitors: [], vi: 0, card: null, ci: 0, fx: [], id: 1,
      calmUntil: 0, sleepUntil: 0, upsetUntil: 0,
      ok: 0, cries: 0, wrong: 0, stopped: 0, woke: 0, words: 0,
    }
  }
  const s = S.current

  const fx = (x, y, text, color) => { s.fx.push({ id: s.id++, x, y, text, color, at: s.now }) }
  const add = (pts, x, y, text) => {
    s.score = Math.max(0, s.score + pts)
    fx(x, y, text ?? (pts > 0 ? `+${pts}` : `${pts}`), pts >= 0 ? '#ffe066' : '#ff6b6b')
  }
  const tire = (n) => { s.rest = Math.max(0, s.rest - n) }
  const freeSlot = () => [0, 1].find(i => !s.needs.some(n => n.slot === i))
  const spawnNeed = (kind, patience) => {
    const slot = freeSlot()
    if (slot == null) return false
    s.needs.push({ id: s.id++, kind, slot, born: s.now, patience, left: NEEDS[kind].taps })
    return true
  }

  useEffect(() => {
    if (!started) return
    s.t0 = performance.now()
    const bt = PHASES.map((p, i) => setTimeout(() => { setBanner({ ...p, i }); setTimeout(() => setBanner(null), 2200) }, p.at))
    const id = setInterval(() => {
      const now = performance.now() - s.t0
      s.now = now
      const ph = phaseAt(now)
      const P = s.plan
      // nuevas necesidades
      const maxN = [1, 2, 2][ph]
      if (now >= s.nextNeed && s.needs.length < maxN && now < TIME * 1000 - 2500) {
        const patience = [6500, 5600, 5200][ph] - (now % 50000) / 25
        if (spawnNeed(P.needs[s.ni % P.needs.length], patience)) s.ni++
        s.nextNeed = now + [2300, 1700, 1500][ph] - (now % 50000) / 100
      }
      // se le acaba la paciencia: llora
      s.needs = s.needs.filter(n => {
        if (now - n.born < n.patience) return true
        const p = SLOTS[n.slot]
        s.cries++; tire(10); add(-60, p.x, p.y, '-60 😭'); s.upsetUntil = now + 1500
        navigator.vibrate?.([80, 40, 80])
        return false
      })
      // visitas
      while (s.vi < P.visitors.length && P.visitors[s.vi].at <= now) s.visitors.push({ ...P.visitors[s.vi++], id: s.id++, born: now })
      s.visitors = s.visitors.filter(v => {
        if (now - v.born < v.dur) return true
        if (s.done) return false
        s.woke++; tire(8); add(-80, 50, 70, `-80 ${v.v.e} ¡despierto!`); s.upsetUntil = now + 1500
        navigator.vibrate?.([80, 40, 80])
        if (!s.needs.some(n => n.kind === 'llanto')) {
          if (!spawnNeed('llanto', 5000)) { const o = s.needs.shift(); if (o) { s.needs.push({ id: s.id++, kind: 'llanto', slot: o.slot, born: now, patience: 5000, left: 2 }) } }
        }
        return false
      })
      // tarjetas de inglés
      if (s.card && now - s.card.born > 6000) { s.card = null; fx(50, 10, '⌛ Too late!', '#c8f0ff') }
      if (!s.card && s.ci < P.cards.length && P.cards[s.ci].at <= now) s.card = { ...P.cards[s.ci++], id: s.id++, born: now }
      s.fx = s.fx.filter(f => now - f.at < 900)
      if (now >= TIME * 1000 && !s.done) {
        s.done = true
        const bonus = Math.round(s.rest * 3)
        s.score += bonus
        setEnd({
          total: s.score,
          rows: [['🍼 Necesidades cubiertas', s.ok], ['😭 Llantos', s.cries], ['🙅 Herramienta equivocada', s.wrong], ['🛡️ Visitas frenadas', `${s.stopped}/${s.stopped + s.woke}`], ['🇬🇧 Palabras en inglés', s.words], [`💤 Descanso de los papis (+${bonus})`, `${Math.round(s.rest)}%`]],
        })
        clearInterval(id)
      }
      setTick(x => x + 1)
    }, 50)
    return () => { clearInterval(id); bt.forEach(clearTimeout) }
  }, [started])

  function applyTool(k) {
    if (s.done) return
    const match = s.needs.filter(n => NEEDS[n.kind].tool === k).sort((a, b) => a.born - b.born)[0]
    if (!match) {
      s.wrong++; tire(3); add(-30, 50, 58, '-30 ¡eso no!'); s.upsetUntil = s.now + 900
      navigator.vibrate?.([60, 40, 60]); setTick(x => x + 1); return
    }
    const p = SLOTS[match.slot]
    match.left--
    navigator.vibrate?.(12)
    if (match.left > 0) { fx(p.x, p.y, k === 'palmas' ? '👋 ¡pom!' : '🎶 shh…', '#c8f0ff'); setTick(x => x + 1); return }
    s.needs = s.needs.filter(n => n.id !== match.id)
    const bonus = Math.max(0, Math.round(50 * (1 - (s.now - match.born) / match.patience)))
    s.ok++
    add(100 + bonus, p.x, p.y, match.kind === 'gases' ? `+${100 + bonus} ¡burp!` : undefined)
    if (match.kind === 'sueno' || match.kind === 'llanto') s.sleepUntil = s.now + 1800
    else s.calmUntil = s.now + 1200
    setTick(x => x + 1)
  }
  function stopVisitor(ev, v, x) {
    ev.stopPropagation()
    if (s.done) return
    s.visitors = s.visitors.filter(z => z.id !== v.id)
    s.stopped++; add(120, x, 80, '+120 ¡Alto! 🫡'); navigator.vibrate?.(20)
    setTick(t => t + 1)
  }
  function answer(w) {
    const c = s.card
    if (!c || s.done) return
    if (w === c.answer) { s.words++; add(80, 50, 12, `+80 ${baby}: "${w}!"`); s.card = null; s.calmUntil = s.now + 1200 }
    else { add(-30, 50, 12, '-30 Try again!'); c.opts = c.opts.filter(o => o !== w) }
    navigator.vibrate?.(12)
    setTick(t => t + 1)
  }

  if (!started) return (
    <Ready title={theme.gameName || `Cuidar a ${baby}`} icon="👶" variant="night" onGo={() => setStarted(true)}>
      <p>{dad} y {mom} necesitan dormir: ¡échales una mano con {baby}!</p>
      <p>Mira qué pide y toca la herramienta: <b>🍼 😋</b> hambre · <b>🧷 💩</b> pañal · <b>🎵 🥱</b> sueño · <b>🧸 😒</b> aburrido · <b>🤲 🫧</b> gases (3 palmaditas). <b>+100</b>, más si eres rápido.</p>
      <p>Si te equivocas o llora, resta y los papis descansan menos.</p>
      <p><b>🪖 Fase 2:</b> frena a las visitas antes de que lleguen a la cuna. <b>🇬🇧 Fase 3:</b> clase de inglés de {mom}.</p>
      <p><b>3 fases · 2:30 min.</b> Al final, bonus por el descanso de los papis.</p>
    </Ready>
  )

  const now = s.now
  const mood = now < s.upsetUntil ? 'cry'
    : s.needs.some(n => (now - n.born) / n.patience > 0.65) ? 'cry'
    : now < s.sleepUntil ? 'sleep'
    : now < s.calmUntil ? 'happy'
    : s.needs.length ? 'fussy' : 'calm'
  return (
    <Scene variant="night" className="lb-scene">
      <HUD left={Math.max(0, TIME - now / 1000)} total={TIME} score={s.score} extra={<span className={`pill ${s.rest < 40 ? 'hot' : ''}`}>💤 {Math.round(s.rest)}%</span>} />
      <div className="lb-field">
        <div className="lb-parents">
          <span><b>🪖😴</b>{dad}</span>
          <div className="lb-rest"><div style={{ width: `${s.rest}%` }} /></div>
          <span><b>😴📚</b>{mom}</span>
        </div>
        <div className="lb-crib">
          <div className={`lb-babywrap ${mood === 'cry' ? 'shake' : ''}`}><Baby mood={mood} /></div>
          {mood === 'sleep' && <span className="lb-zzz">💤</span>}
          <svg viewBox="0 0 200 70" className="lb-bars" preserveAspectRatio="none">
            <rect x="0" y="6" width="200" height="10" rx="5" fill="#c98a52" />
            <rect x="0" y="56" width="200" height="12" rx="6" fill="#b07440" />
            {Array.from({ length: 9 }, (_, i) => <rect key={i} x={12 + i * 22} y="12" width="8" height="48" rx="4" fill="#d9a06a" />)}
          </svg>
        </div>
        {s.needs.map(n => {
          const d = NEEDS[n.kind], p = SLOTS[n.slot], a = Math.min(1, (now - n.born) / n.patience)
          return (
            <div key={n.id} className={`lb-need ${a > .65 ? 'urgent' : ''}`} style={{ left: `${p.x}%`, top: `${p.y}%`, '--p': `${(1 - a) * 360}deg` }}>
              <div className="lb-ring"><span>{d.icon}</span></div>
              <small>{d.label}{n.left > 1 ? ` ×${n.left}` : ''}</small>
            </div>
          )
        })}
        {s.card && (
          <div className="lb-card" key={s.card.id}>
            <div className="lb-card-pic">{s.card.pic}<small>Teacher {mom}: What is it?</small></div>
            <div className="lb-card-opts">{s.card.opts.map(o => <button key={o} onPointerDown={() => answer(o)}>{o}</button>)}</div>
            <div className="lb-card-t"><div style={{ width: `${Math.max(0, 1 - (now - s.card.born) / 6000) * 100}%` }} /></div>
          </div>
        )}
        {s.visitors.map(v => {
          const a = Math.min(1, (now - v.born) / v.dur)
          const sx = v.side < 0 ? -6 : 106, gx = v.side < 0 ? 36 : 64
          const x = sx + (gx - sx) * a
          return (
            <button key={v.id} className="lb-visitor" style={{ left: `${x}%` }} onPointerDown={(ev) => stopVisitor(ev, v, x)}>
              <span style={{ display: 'inline-block', transform: v.side < 0 ? 'scaleX(-1)' : 'none' }}>{v.v.e}</span>
              <i>{a > .5 ? '📢' : '💬'}</i>
            </button>
          )
        })}
        {s.fx.map(f => <Burst key={f.id} x={f.x} y={f.y} color={f.color} text={f.text} />)}
      </div>
      <div className="lb-tools">
        {TOOLS.map(t => <button key={t.k} className="lb-tool" onPointerDown={() => applyTool(t.k)}>{t.icon}<span>{t.name}</span></button>)}
      </div>
      {banner && !end && <div className="phase-banner" key={banner.i}><small>FASE {banner.i + 1}/3</small>{banner.name}<span>{banner.desc}</span></div>}
      {end && <Summary rows={end.rows} total={end.total} onDone={() => onFinish(end.total)} />}
    </Scene>
  )
}
