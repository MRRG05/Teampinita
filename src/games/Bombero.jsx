import { useEffect, useRef, useState } from 'react'
import { makeRng } from './rng'
import { Ready, HUD, Scene, Summary, Burst } from './common'

// Salvar a los renos del fuego (día de Antonio, el bombero). 150 s en 3 fases.
//  ✋ Modo manos: toca los renos buenos para rescatarlos (+100, +50 si eres rápido). Los lobos disfrazados restan.
//  🚒 Modo manguera de Antonio: toca los fuegos para apagarlos (cada toque baja un nivel; apagado +60).
//  Los fuegos crecen y se extienden; cada fuego grande resta puntos mientras arde.
//  🧝 El elfo pirómano va a quemar los regalos del Team Piñita: tócalo (con lo que sea) antes de que llegue (+150).
//  Al final, +100 por cada regalo que siga en pie.
const TIME = 150
const PHASES = [
  { at: 0, name: 'Renos perdidos', desc: 'Rescata a los buenos, ¡ojo con los lobos!' },
  { at: 50000, name: '¡Incendio!', desc: 'Coge la manguera 🚒' },
  { at: 100000, name: 'Invasión de elfos', desc: '¡Que no quemen los regalos!' },
]
const GIFTS = 6
const giftX = (i) => 10 + i * (80 / (GIFTS - 1))
const phaseAt = (t) => (t < 50000 ? 0 : t < 100000 ? 1 : 2)

function buildPlan(seed, target, decoys) {
  const r = makeRng(seed)
  const deer = [], fires = [], elves = []
  let t = 1200
  while (t < TIME * 1000 - 1500) {
    const ph = phaseAt(t)
    const bad = r.next() < [0.25, 0.3, 0.3][ph]
    deer.push({ at: t, x: 10 + r.next() * 80, y: 16 + r.next() * 50, good: !bad, e: bad ? r.pick(decoys) : target, ttl: [2600, 2200, 2000][ph] - (t % 50000) / 100 })
    t += [1050, 1500, 1700][ph] + r.next() * 500
  }
  t = 12000
  while (t < TIME * 1000 - 4000) {
    const ph = phaseAt(t)
    fires.push({ at: t, x: 10 + r.next() * 80, y: 18 + r.next() * 48 })
    t += [9000, 3600, 4800][ph] + r.next() * 1500
  }
  // elfos desde la fase 1 (pocos), más en la 2 y a montones en la 3 (a veces de dos en dos)
  t = 22000
  while (t < TIME * 1000 - 3000) {
    const ph = phaseAt(t)
    elves.push({ at: t, side: r.next() < 0.5 ? -1 : 1, gift: r.int(0, GIFTS - 1), dur: [4600, 4000, 3400][ph] - (t % 50000) / 60 })
    if (ph === 2 && r.next() < 0.35) elves.push({ at: t + 500, side: r.next() < 0.5 ? -1 : 1, gift: r.int(0, GIFTS - 1), dur: 3600 })
    t += [14000, 7500, 3800][ph] + r.next() * 2000
  }
  elves.sort((a, b) => a.at - b.at)
  return { deer, fires, elves }
}

export default function Bombero({ seed, theme, onFinish }) {
  const target = theme.target || '🦌'
  const decoys = theme.decoys?.length ? theme.decoys : ['🐺', '🐗']
  const hero = theme.hero || '👨‍🚒'
  const heroName = theme.heroName || 'Antonio'
  const [started, setStarted] = useState(false)
  const [, setTick] = useState(0)
  const [banner, setBanner] = useState(null)
  const [end, setEnd] = useState(null)
  const S = useRef(null)
  if (!S.current) {
    const plan = buildPlan(seed, target, decoys)
    S.current = {
      plan, t0: 0, now: 0, mode: 'hand', score: 0, done: false,
      deer: [], fires: [], elves: [], gifts: Array(GIFTS).fill(true), fx: [], id: 1,
      di: 0, fi: 0, ei: 0, spread: makeRng(seed + 99),
      saved: 0, wolves: 0, out: 0, caught: 0, burnt: 0, lastDrain: 0,
    }
  }
  const s = S.current

  const fx = (x, y, text, color) => { s.fx.push({ id: s.id++, x, y, text, color, at: s.now }) }
  const add = (pts, x, y, text) => {
    s.score = Math.max(0, s.score + pts)
    fx(x, y, text ?? (pts > 0 ? `+${pts}` : `${pts}`), pts >= 0 ? '#ffe066' : '#ff6b6b')
  }

  useEffect(() => {
    if (!started) return
    s.t0 = performance.now()
    const bt = PHASES.map((p, i) => setTimeout(() => { setBanner({ ...p, i }); setTimeout(() => setBanner(null), 2200) }, p.at))
    const id = setInterval(() => {
      const now = performance.now() - s.t0
      s.now = now
      const P = s.plan
      // aparecen cosas según el plan
      while (s.di < P.deer.length && P.deer[s.di].at <= now) {
        const d = P.deer[s.di++]
        if (!s.fires.some(f => Math.abs(f.x - d.x) < 12 && Math.abs(f.y - d.y) < 10)) s.deer.push({ ...d, id: s.id++, born: now })
      }
      while (s.fi < P.fires.length && P.fires[s.fi].at <= now) { const f = P.fires[s.fi++]; s.fires.push({ ...f, id: s.id++, lvl: 1, grow: now + 4000, spread: 0 }) }
      while (s.ei < P.elves.length && P.elves[s.ei].at <= now) {
        const e = P.elves[s.ei++]
        let g = e.gift
        if (!s.gifts[g]) g = s.gifts.findIndex(Boolean)
        if (g >= 0) s.elves.push({ ...e, gift: g, id: s.id++, born: now })
      }
      // renos que se escapan
      s.deer = s.deer.filter(d => now - d.born < d.ttl)
      // fuegos crecen y se extienden
      const nf = []
      for (const f of s.fires) {
        if (now >= f.grow && f.lvl < 3) { f.lvl++; f.grow = now + 4000; if (f.lvl === 3) f.spread = now + 3500 }
        if (f.lvl === 3 && now >= f.spread && s.fires.length + nf.length < 8) {
          f.spread = now + 4000
          const r = s.spread
          nf.push({ id: s.id++, x: Math.max(8, Math.min(92, f.x + (r.next() - .5) * 30)), y: Math.max(16, Math.min(68, f.y + (r.next() - .5) * 24)), lvl: 1, grow: now + 4000, spread: 0 })
        }
      }
      s.fires.push(...nf)
      // fuegos grandes queman puntos
      if (now - s.lastDrain >= 2000) {
        s.lastDrain = now
        for (const f of s.fires) if (f.lvl === 3 && !s.done) add(-15, f.x, f.y - 6)
      }
      // elfos que llegan a su regalo
      s.elves = s.elves.filter(e => {
        if (now - e.born < e.dur) return true
        if (s.gifts[e.gift] && !s.done) { s.gifts[e.gift] = false; s.burnt++; add(-150, giftX(e.gift), 84, '-150 🔥🎁'); navigator.vibrate?.([80, 40, 80]) ; if (s.fires.length < 8) s.fires.push({ id: s.id++, x: giftX(e.gift), y: 62, lvl: 2, grow: now + 3000, spread: 0 }) }
        return false
      })
      s.fx = s.fx.filter(f => now - f.at < 900)
      if (now >= TIME * 1000 && !s.done) {
        s.done = true
        const alive = s.gifts.filter(Boolean).length
        s.score += alive * 100
        setEnd({ total: s.score, rows: [['🦌 Renos rescatados', s.saved], ['🐺 Lobos tocados', s.wolves], ['🔥 Fuegos apagados', s.out], ['🧝 Elfos cazados', s.caught], [`🎁 Regalos a salvo (+${alive * 100})`, `${alive}/${GIFTS}`]] })
        clearInterval(id)
      }
      setTick(x => x + 1)
    }, 50)
    return () => { clearInterval(id); bt.forEach(clearTimeout) }
  }, [started])

  function tapDeer(ev, d) {
    ev.stopPropagation()
    if (s.done) return
    if (s.mode !== 'hand') { fx(d.x, d.y, '¡Suelta la manguera! ✋', '#c8f0ff'); return }
    s.deer = s.deer.filter(x => x.id !== d.id)
    if (d.good) {
      const bonus = Math.max(0, Math.round(50 - (s.now - d.born) / 30))
      s.saved++; add(100 + bonus, d.x, d.y); navigator.vibrate?.(15)
    } else { s.wolves++; add(-80, d.x, d.y, `-80 ¡era un ${d.e}!`); navigator.vibrate?.([60, 40, 60]) }
  }
  function tapFire(ev, f) {
    ev.stopPropagation()
    if (s.done) return
    if (s.mode !== 'hose') { add(-30, f.x, f.y, '-30 ¡quema! 🚒'); navigator.vibrate?.([60, 40, 60]); return }
    f.lvl--; f.grow = s.now + 4000; navigator.vibrate?.(10)
    if (f.lvl <= 0) { s.fires = s.fires.filter(x => x.id !== f.id); s.out++; add(60, f.x, f.y, '+60 💦') }
    else fx(f.x, f.y, '💦', '#7fd3ff')
  }
  function tapElf(ev, e, x) {
    ev.stopPropagation()
    if (s.done) return
    s.elves = s.elves.filter(z => z.id !== e.id); s.caught++; add(150, x, 74, '+150 ¡pillado!'); navigator.vibrate?.(20)
  }
  const setMode = (m) => { s.mode = m; setTick(x => x + 1) }

  if (!started) return (
    <Ready title={theme.gameName || 'Salvar a los renos del fuego'} icon={hero} variant="night" onGo={() => setStarted(true)}>
      <p><b>✋ Manos:</b> toca los {target} (<b>+100</b>). Los {decoys.join(' ')} restan.</p>
      <p><b>🚒 Manguera de {heroName}:</b> apaga los 🔥 (<b>+60</b>). Si no, crecen, se extienden y restan.</p>
      <p><b>🧝 Elfos pirómanos:</b> tócalos antes de que quemen los 🎁 del Team Piñita (<b>+150</b>).</p>
      <p><b>3 fases · 2:30 min.</b> +100 por cada 🎁 a salvo.</p>
    </Ready>
  )

  const now = s.now
  const big = s.fires.filter(f => f.lvl === 3).length
  return (
    <Scene variant="night" className={`bb-scene ${s.mode === 'hose' ? 'bb-hose' : ''}`}>
      <HUD left={Math.max(0, TIME - now / 1000)} total={TIME} score={s.score} extra={big ? <span className="pill hot">🔥 x{big}</span> : <span className="pill">{s.mode === 'hose' ? '🚒 Manguera' : '✋ Manos'}</span>} />
      <div className="bb-deco">
        <span style={{ left: '6%', top: '30%' }}>🌲</span><span style={{ left: '88%', top: '24%' }}>🌲</span><span style={{ left: '30%', top: '58%' }}>🌲</span>
        <span style={{ left: '72%', top: '52%' }}>🎄</span><span style={{ left: '50%', top: '14%', fontSize: 34 }}>🛖</span><span style={{ left: '90%', top: '66%', fontSize: 40, opacity: .8 }}>🚒</span>
      </div>
      <div className="bb-field" onPointerDown={() => { if (s.mode === 'hose' && !s.done) fx(50, 40, '💧', '#7fd3ff') }}>
        {s.deer.map(d => {
          const a = (now - d.born) / d.ttl
          return <button key={d.id} className={`bb-ent bb-deer ${a > .75 ? 'leaving' : ''}`} style={{ left: `${d.x}%`, top: `${d.y}%` }} onPointerDown={(e) => tapDeer(e, d)}>{d.e}</button>
        })}
        {s.fires.map(f => <button key={f.id} className={`bb-ent bb-fire l${f.lvl}`} style={{ left: `${f.x}%`, top: `${f.y}%` }} onPointerDown={(e) => tapFire(e, f)}>🔥</button>)}
        {s.elves.map(e => {
          const a = Math.min(1, (now - e.born) / e.dur)
          const gx = giftX(e.gift), sx = e.side < 0 ? -8 : 108
          const x = sx + (gx - sx) * a
          return <button key={e.id} className="bb-ent bb-elf" style={{ left: `${x}%`, top: '74%' }} onPointerDown={(ev) => tapElf(ev, e, x)}>
            <span style={{ display: 'inline-block', transform: e.side < 0 ? 'scaleX(-1)' : 'none' }}>🧝</span><i>🔥</i>
          </button>
        })}
        <div className="bb-gifts">
          {s.gifts.map((ok, i) => <span key={i} style={{ left: `${giftX(i)}%` }} className={ok ? '' : 'burnt'}>{ok ? '🎁' : '💨'}</span>)}
          <small>Regalos del Team Piñita</small>
        </div>
        {s.fx.map(f => <Burst key={f.id} x={f.x} y={f.y} color={f.color} text={f.text} />)}
      </div>
      <div className="bb-tools">
        <button className={`bb-tool ${s.mode === 'hand' ? 'on' : ''}`} onPointerDown={() => setMode('hand')}>✋<span>Rescatar renos</span></button>
        <button className={`bb-tool hose ${s.mode === 'hose' ? 'on' : ''}`} onPointerDown={() => setMode('hose')}>{hero}<span>Manguera de {heroName}</span></button>
      </div>
      {banner && !end && <div className="phase-banner" key={banner.i}><small>FASE {banner.i + 1}/3</small>{banner.name}<span>{banner.desc}</span></div>}
      {end && <Summary rows={end.rows} total={end.total} onDone={() => onFinish(end.total)} />}
    </Scene>
  )
}
