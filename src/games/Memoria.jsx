import { useEffect, useRef, useState } from 'react'
import { makeRng } from './rng'
import { Ready, HUD, useCountdown, Scene, Summary, Burst } from './common'
import { sfx } from './sfx'

const DEFAULT = ['🎅', '🎄', '🎁', '⛄', '🦌', '🔔', '⭐', '🍪', '🧦', '🕯️']
// 3 niveles: 6, 8 y 10 parejas. Siempre hay un vistazo inicial (cada vez más corto).
const LEVELS = [
  { pairs: 6, time: 60, peek: 2000, cols: 4 },
  { pairs: 8, time: 80, peek: 1500, cols: 4 },
  { pairs: 10, time: 100, peek: 1200, cols: 4 },
]
// Puntos por nivel: 150 por pareja; si lo completas, +1000 + 20 por segundo sobrante − 40 por fallo (nunca menos que lo de las parejas).
// Si se acaba el tiempo en un nivel, la partida termina ahí.

export default function Memoria({ seed, theme, onFinish }) {
  const pool = useRef(null)
  if (!pool.current) {
    const base = theme.emojis && theme.emojis.length >= 6 ? theme.emojis : []
    const all = [...base, ...DEFAULT.filter(e => !base.includes(e))].slice(0, 10)
    const rng = makeRng(seed)
    pool.current = LEVELS.map((L, i) => {
      const own = theme.levels?.[i]?.emojis
      const src = own && own.length >= L.pairs ? own : all
      const em = rng.shuffle(src).slice(0, L.pairs); return rng.shuffle([...em, ...em])
    })
  }
  const [started, setStarted] = useState(false)
  const [lvl, setLvl] = useState(0)
  const [intro, setIntro] = useState(true)
  const [peek, setPeek] = useState(false)
  const [open, setOpen] = useState([])
  const [done, setDone] = useState([])
  const [bad, setBad] = useState([])
  const [misses, setMisses] = useState(0)
  const [combo, setCombo] = useState(0)
  const [bursts, setBursts] = useState([])
  const [results, setResults] = useState([])
  const [end, setEnd] = useState(null)
  const lock = useRef(true)
  const settled = useRef(false)
  const L = LEVELS[lvl]
  const lname = theme.levels?.[lvl]?.name
  const deck = pool.current[lvl]
  const running = started && !intro && !end
  const left = useCountdown(L.time, running, () => levelDone(false))
  const pairs = done.length / 2
  const banked = results.reduce((a, r) => a + r.pts, 0)

  useEffect(() => {
    if (!started) return
    setIntro(true); setOpen([]); setDone([]); setMisses(0); setCombo(0); setBursts([]); lock.current = true; settled.current = false
    const t1 = setTimeout(() => {
      setIntro(false)
      if (L.peek) { setPeek(true); setTimeout(() => { setPeek(false); lock.current = false }, L.peek) } else lock.current = false
    }, 1600)
    return () => clearTimeout(t1)
  }, [started, lvl])

  function levelDone(win) {
    if (end || intro || settled.current) return
    settled.current = true; lock.current = true
    const pts = win ? Math.max(pairs * 150, L.pairs * 150 + 1000 + Math.round(left) * 20 - misses * 40) : pairs * 150
    const r = { lvl: lvl + 1, win, pts, pairs: win ? L.pairs : pairs, misses }
    const all = [...results, r]
    setResults(all)
    if (win && lvl < LEVELS.length - 1) setTimeout(() => setLvl(lvl + 1), 700)
    else setEnd({ total: all.reduce((a, x) => a + x.pts, 0), rows: all.map(x => [`Nivel ${x.lvl} ${x.win ? '✅' : '⏰'}`, `${x.pairs} parejas · ${x.misses} fallos · ${x.pts}`]) })
  }
  useEffect(() => { if (started && !intro && done.length === L.pairs * 2) setTimeout(() => levelDone(true), 400) }, [done])

  function flip(i) {
    if (lock.current || end || open.includes(i) || done.includes(i)) return
    const o = [...open, i]
    setOpen(o)
    if (o.length === 2) {
      lock.current = true
      if (deck[o[0]] === deck[o[1]]) {
        setCombo(c => c + 1)
        setTimeout(() => {
          setDone(d => [...d, ...o]); setOpen([]); lock.current = false
          const rows = Math.ceil(deck.length / L.cols)
          const col = (o[1] % L.cols) * (100 / L.cols) + 50 / L.cols, row = Math.floor(o[1] / L.cols) * (100 / rows) + 50 / rows
          setBursts(b => [...b.slice(-3), { id: Date.now(), x: col, y: row, text: combo >= 1 ? `¡Combo x${combo + 1}!` : (theme.matchText || '¡Pareja!') }])
          sfx.good()
        }, 280)
      } else {
        setMisses(m => m + 1); setCombo(0); setBad(o)
        setTimeout(() => { setOpen([]); setBad([]); lock.current = false }, 700)
      }
    }
  }

  if (!started) return (
    <Ready title={theme.gameName || 'Memoria navideña'} icon={theme.hero || '🧠'} variant="cozy" onGo={() => setStarted(true)}>
      {theme.levels
        ? <p><b>3 niveles</b>: {theme.levels.map((l, i) => <span key={i}>{i ? ', ' : ''}<b>{l.name}</b> ({LEVELS[i].pairs})</span>)}.</p>
        : <p><b>3 niveles</b>: 6, 8 y 10 parejas.</p>}
      <p>Al empezar cada nivel verás las cartas un momento (2 s, 1,5 s y 1,2 s): ¡memoriza!</p>
      <p>Completar un nivel da +1000 y bonus por tiempo. Cada fallo resta 40. Si se acaba el tiempo, se acaba la partida.</p>
    </Ready>
  )
  return (
    <Scene variant="cozy" className={theme.cardBack ? `mb-${theme.cardBack}` : ''}>
      <HUD left={intro ? L.time : left} total={L.time} score={banked + (results.length > lvl ? 0 : pairs * 150)} extra={<span className="pill">N{lvl + 1} · 🧩{pairs}/{L.pairs} · ❌{misses}</span>} />
      {intro && !end ? (
        <div className="lvl-intro"><small>NIVEL {lvl + 1}{lname ? ` · ${L.pairs} parejas` : ''}</small>{lname || `${L.pairs} parejas`}<span>{L.peek ? `Vistazo de ${L.peek / 1000} s` : 'Sin vistazo 😈'} · {L.time} s</span></div>
      ) : (
        <div className="mem-wrap" style={{ visibility: end ? 'hidden' : 'visible' }}>
          {peek && <div className="mem-peek">👀 ¡Memoriza!</div>}
          <div className={`memory-grid2 n${deck.length}`}>
            {deck.map((e, i) => {
              const shown = peek || open.includes(i) || done.includes(i)
              return (
                <button key={lvl + '-' + i} className={`mcard ${shown ? 'flip' : ''} ${done.includes(i) ? 'done' : ''} ${bad.includes(i) ? 'bad' : ''}`} onClick={() => flip(i)}>
                  <span className="mface back"><span>{theme.back ?? '🎀'}</span></span>
                  <span className="mface front">{e}</span>
                </button>
              )
            })}
            {bursts.map(b => <Burst key={b.id} x={b.x} y={b.y} text={b.text} />)}
          </div>
        </div>
      )}
      {end && <Summary title={end.rows.length === 3 && results[2]?.win ? '¡Todo completado! 🎉' : '¡Fin!'} rows={end.rows} total={end.total} onDone={() => onFinish(end.total)} />}
    </Scene>
  )
}
