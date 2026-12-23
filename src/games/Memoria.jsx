import { useEffect, useRef, useState } from 'react'
import { makeRng } from './rng'
import { Ready, HUD, useCountdown, Scene, Summary, Burst } from './common'
import { sfx } from './sfx'
import { bustSrc } from './paulaArt'
import { boticaSrc, counterSrc } from './memoriaArt'
import { nieve } from './portadaArt'
import Laboratorio from './Laboratorio'

const DEFAULT = ['🎅', '🎄', '🎁', '⛄', '🦌', '🔔', '⭐', '🍪', '🧦', '🕯️']
// 3 niveles: 6, 8 y 10 parejas. Siempre hay un vistazo inicial (cada vez más corto) y el reloj no corre hasta que acaba.
const LEVELS = [
  { pairs: 6, time: 60, peek: 2000 },
  { pairs: 8, time: 80, peek: 1500 },
  { pairs: 10, time: 100, peek: 1200 },
]
// Puntos por nivel: 150 por pareja, +50 por cada pareja seguida sin fallar (hasta +200) y +150 si es la que pide la receta.
// Si lo completas, +1000 + 20 por segundo sobrante − 40 por fallo (nunca menos que lo de las parejas).
// Si se acaba el tiempo en un nivel, la partida termina ahí.
// La botica de Mabel (cardBack 'pharmacy') es distinta: 2 niveles de memoria (6 y 8 parejas) para reunir los ingredientes y luego
// el laboratorio (Laboratorio.jsx), al que se llega siempre, aunque se acabe el tiempo. Con theme.lab = false vuelve a los 3 niveles de memoria.
const SAY = {
  hi: ['¡Buenas! ¿Trae receta?', 'Hoy viene mucha gente…', '¡Última tanda y cerramos!'],
  recipe: ['¡Receta lista! 💊', '¡Marchando, con sello y todo!', '¡Eso es atención farmacéutica!'],
  pair: ['¡Esa al cajetín!', '¡Bien vista!', 'Una menos'],
  combo: ['¡Qué memoria, ni con vitaminas!', '¡Te contrato para Navidad!', '¡Magia pura! ✨'],
  bad: ['Eso no venía en la receta…', '¿Genérico o de marca?', 'Eso, cada ocho horas, no', 'Uy, contraindicado'],
  hurry: '¡Corre, que bajo la persiana!',
}
const any = (a) => a[Math.floor(Math.random() * a.length)]

export default function Memoria({ seed, theme, onFinish }) {
  const botica = theme.cardBack === 'pharmacy', lab = botica && theme.lab !== false
  const themeLevels = lab && theme.levels?.length > 2 ? [theme.levels[0], theme.levels.at(-1)] : theme.levels
  const nLevels = lab ? 2 : LEVELS.length
  const pool = useRef(null)
  if (!pool.current) {
    const base = theme.emojis && theme.emojis.length >= 6 ? theme.emojis : []
    const all = [...base, ...DEFAULT.filter(e => !base.includes(e))].slice(0, 10)
    const rng = makeRng(seed), ro = makeRng(seed + 5)
    pool.current = LEVELS.map((L, i) => {
      const own = themeLevels?.[i]?.emojis
      const src = own && own.length >= L.pairs ? own : all
      const em = rng.shuffle(src).slice(0, L.pairs)
      return { deck: rng.shuffle([...em, ...em]), order: ro.shuffle(em) }
    })
  }
  const [started, setStarted] = useState(false)
  const [lvl, setLvl] = useState(0)
  const [stage, setStage] = useState('intro') // intro → peek → play (→ lab)
  const [open, setOpen] = useState([])
  const [done, setDone] = useState([])
  const [bad, setBad] = useState([])
  const [misses, setMisses] = useState(0)
  const [pts, setPts] = useState(0)
  const [bursts, setBursts] = useState([])
  const [banked, setBanked] = useState(0)
  const [say, setSay] = useState(null)
  const [end, setEnd] = useState(null)
  const lock = useRef(true)
  const settled = useRef(false)
  const st = useRef({ combo: 0, best: 0, recipes: 0, results: [], timers: [], missTimer: 0 })
  const L = LEVELS[lvl]
  const lname = themeLevels?.[lvl]?.name
  const { deck, order } = pool.current[lvl]
  const left = useCountdown(L.time, started && stage === 'play' && !end, () => levelDone(false))
  const pairs = done.length / 2
  const want = order.find(e => !done.some(i => deck[i] === e))
  const later = (f, ms) => { const t = setTimeout(f, ms); st.current.timers.push(t); return t }
  const talk = (t, mood) => setSay({ t, mood, id: Math.random() })

  useEffect(() => () => st.current.timers.forEach(clearTimeout), [])
  useEffect(() => {
    if (!started) return
    setStage('intro'); setOpen([]); setDone([]); setBad([]); setMisses(0); setPts(0); setBursts([])
    lock.current = true; settled.current = false; st.current.combo = 0
    talk(SAY.hi[lvl], 'happy')
    later(() => {
      setStage('peek'); sfx.flip()
      later(() => { setStage('play'); lock.current = false }, L.peek)
    }, 1600)
  }, [started, lvl])
  const hurry = stage === 'play' && left < 12
  useEffect(() => { if (hurry) talk(SAY.hurry, 'oops') }, [hurry])

  function levelDone(win, live = { pts, misses, pairs, left }) {
    if (settled.current) return
    settled.current = true; lock.current = true
    const extra = win ? Math.max(0, 1000 + Math.round(live.left) * 20 - live.misses * 40) : 0
    if (!win && lab) talk('¡Se acabó el tiempo! Con esto nos apañamos', 'oops')
    const r = { lvl: lvl + 1, win, pts: live.pts + extra, pairs: live.pairs, misses: live.misses }
    const all = st.current.results = [...st.current.results, r]
    const total = all.reduce((a, x) => a + x.pts, 0)
    if (lab ? lvl < nLevels - 1 : win && lvl < nLevels - 1) { sfx.level(); later(() => { setBanked(total); setPts(0); setLvl(lvl + 1) }, 900) }
    else if (lab) later(() => { setBanked(total); setPts(0); setStage('lab') }, 900)
    else later(() => { setBanked(total); setPts(0); setEnd({ total, all: all.length === 3 && win, rows: [...levelRows(all), [botica ? '💊 Recetas servidas' : '🎯 Objetivos', st.current.recipes], ['⚡ Mejor racha', st.current.best]] }) }, win ? 700 : 0)
  }

  const levelRows = (all) => all.map(x => [`Nivel ${x.lvl} ${x.win ? '✅' : '⏰'}`, `${x.pairs} parejas · ${x.misses} ${x.misses === 1 ? 'fallo' : 'fallos'} · ${x.pts}`])
  const labDone = (r) => setEnd({ total: banked + r.pts, saved: r.saved, rows: [...levelRows(st.current.results), ...r.rows] })

  function flip(i) {
    if (settled.current || end || stage !== 'play' || open.includes(i) || done.includes(i)) return
    if (lock.current) return
    const o = [...open, i]
    setOpen(o)
    if (o.length === 1) { sfx.flip(); return }
    lock.current = true
    const s = st.current
    if (deck[o[0]] === deck[o[1]]) {
      const recipe = deck[i] === want
      s.combo++; s.best = Math.max(s.best, s.combo); if (recipe) s.recipes++
      const gain = 150 + Math.min(200, (s.combo - 1) * 50) + (recipe ? 150 : 0)
      const live = { pts: pts + gain, misses, pairs: pairs + 1, left }
      setPts(live.pts)
      const last = live.pairs === L.pairs
      if (last) levelDone(true, live) // se da por hecho al destapar la última, aunque el reloj llegue a 0
      later(() => {
        setDone(d => [...d, ...o]); setOpen([]); if (!last) lock.current = false
        const cols = deck.length === 20 ? 5 : 4, rows = Math.ceil(deck.length / cols)
        const col = (i % cols) * (100 / cols) + 50 / cols, row = Math.floor(i / cols) * (100 / rows) + 50 / rows
        setBursts(b => [...b.slice(-3), { id: Math.random(), x: Math.max(22, Math.min(78, col)), y: row, color: recipe ? '#7dffb0' : '#ffe066', text: `+${gain}${recipe ? (botica ? ' ¡receta!' : ' 🎯') : s.combo > 1 ? ` ×${s.combo}` : ''}` }])
        recipe ? sfx.star() : sfx.good()
        talk(recipe ? (s.recipes === 1 && theme.matchText) || any(SAY.recipe) : any(s.combo > 2 ? SAY.combo : SAY.pair), 'happy')
      }, 260)
    } else {
      setMisses(m => m + 1); s.combo = 0; setBad(o); sfx.tap()
      if (Math.random() < 0.4) talk(any(SAY.bad), 'oops')
      later(() => { setOpen([]); setBad([]); if (!settled.current) lock.current = false }, 680)
    }
  }

  if (!started) return (
    <Ready title={theme.gameName || 'Memoria navideña'} icon={botica ? <img src={bustSrc('mabel', 'happy', true)} alt="" width="104" height="104" draggable={false} /> : theme.hero || '🧠'} variant="cozy" music="deck" cover={botica ? { bg: boticaSrc(), heroes: [{ src: bustSrc('mabel', 'happy', true), h: 96 }], tint: ['#ffe27a', '#1d8a52'], by: 'La farmacia de Mabel', time: lab ? 'Memoria + laboratorio' : '3 niveles', props: ['💊', '🧪', '🎄'] } : { bg: nieve('rojo'), tint: ['#ffe066', '#b3172e'], time: '3 niveles' }} onGo={() => setStarted(true)}>
      {lab && <p>¡Han <b>envenenado a Piñita</b>! Hay que formular el antídoto: primero reúnes los <b>ingredientes</b> y luego lo preparas en el <b>laboratorio</b>.</p>}
      {lab ? <p><b>Ingredientes:</b> 2 niveles de parejas. Al empezar verás las cartas un momento: ¡memoriza!</p> : theme.levels
        ? <p><b>3 niveles</b>: {theme.levels.map((l, i) => <span key={i}>{i ? ', ' : ''}<b>{l.name}</b> ({LEVELS[i].pairs})</span>)}.</p>
        : <p><b>3 niveles</b>: 6, 8 y 10 parejas.</p>}
      {!lab && <p>Al empezar verás las cartas un momento: ¡memoriza! El reloj no corre hasta que se tapan.</p>}
      <p>{botica ? <><b>📋 La receta:</b> si haces la pareja que pide Mabel, <b>+150</b>.</> : <><b>🎯 Objetivo:</b> si haces la pareja que se pide, <b>+150</b>.</>} Seguidas sin fallar suman <b>racha</b>.</p>
      {lab
        ? <p><b>🧪 Laboratorio:</b> pesar, mezclar <b>en orden</b>, calentar, <b>enrasar</b>… y atender a los clientes. Puntúan la precisión y el tiempo que sobre.</p>
        : <p>Completar un nivel da +1000 y bonus por tiempo; cada fallo resta 40. Si se acaba el tiempo, se acaba la partida.</p>}
    </Ready>
  )
  if (stage === 'lab') return (
    <Scene variant="cozy">
      <Laboratorio seed={seed} base={banked} onDone={labDone} />
      {end && <Summary title={end.saved ? '¡Piñita salvada! 🍍' : '¡Por los pelos! 🍍'} rows={end.rows} total={end.total} onDone={() => onFinish(end.total)} />}
    </Scene>
  )
  const mood = say?.mood || 'idle'
  return (
    <Scene variant="cozy" className={`mem-scene ${theme.cardBack ? `mb-${theme.cardBack}` : ''}`}>
      {botica && <img className="mem-bg" src={boticaSrc()} alt="" draggable={false} />}
      <HUD left={stage === 'play' ? left : L.time} total={L.time} score={banked + pts} extra={<span className="pill">N{lvl + 1} · 🧩{pairs}/{L.pairs} · ❌{misses}</span>} />
      {stage === 'intro' && !end ? (
        <div className="lvl-intro"><small>NIVEL {lvl + 1}{lname ? ` · ${L.pairs} parejas` : ''}</small>{lname || `${L.pairs} parejas`}<span>Vistazo de {String(L.peek / 1000).replace('.', ',')} s · {L.time} s</span></div>
      ) : (
        <div className="mem-wrap" style={{ visibility: end ? 'hidden' : 'visible' }}>
          {stage === 'peek' && <div className="mem-peek">👀 ¡Memoriza!</div>}
          <div className={`memory-grid2 n${deck.length}`}>
            {deck.map((e, i) => {
              const shown = stage === 'peek' || open.includes(i) || done.includes(i)
              return (
                <button key={lvl + '-' + i} className={`mcard ${shown ? 'flip' : ''} ${done.includes(i) ? 'done' : ''} ${bad.includes(i) ? 'bad' : ''}`} onPointerDown={() => flip(i)}>
                  <span className="mface back"><span>{theme.back ?? '🎀'}</span></span>
                  <span className="mface front">{e}</span>
                </button>
              )
            })}
            {bursts.map(b => <Burst key={b.id} x={b.x} y={b.y} text={b.text} color={b.color} />)}
          </div>
        </div>
      )}
      <div className="mem-foot">
        {botica && <>
          <img className={`mem-mabel ${mood}`} key={mood + (say?.id || '')} src={bustSrc('mabel', mood, true)} alt="Mabel" draggable={false} />
          <img className="mem-counter" src={counterSrc()} alt="" draggable={false} />
          {say && <div className="mem-say" key={say.id}>{say.t}</div>}
        </>}
        <div className={`mem-recipe ${stage === 'play' ? 'on' : ''}`} key={want || 'fin'}>
          <small>{botica ? 'RECETA · Dr. Noel' : '🎯 OBJETIVO'}</small>
          <b>{want && stage === 'play' ? <>2 × <i>{want}</i></> : pairs === L.pairs ? '✅' : '…'}</b>
          <em>+150</em>
        </div>
      </div>
      {end && <Summary title={end.all ? (botica ? '¡Botica cerrada! 🎉' : '¡Todo completado! 🎉') : '¡Fin!'} rows={end.rows} total={end.total} onDone={() => onFinish(end.total)} />}
    </Scene>
  )
}
