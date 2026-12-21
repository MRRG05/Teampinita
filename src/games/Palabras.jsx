import { useEffect, useRef, useState } from 'react'
import { makeRng } from './rng'
import { Ready, HUD, useCountdown, Scene, Summary, Burst } from './common'
import { sfx } from './sfx'
import { nieve } from './portadaArt'

const DEFAULT = ['TURRON', 'REGALO', 'NIEVE', 'RENO', 'ESTRELLA', 'BELEN', 'POLVORON', 'CAMPANA', 'VILLANCICO', 'ABETO',
  'GUIRNALDA', 'MAZAPAN', 'TRINEO', 'DUENDE', 'CHIMENEA', 'CALCETIN', 'LOTERIA', 'UVAS', 'COTILLON', 'PANDERETA',
  'ZAMBOMBA', 'BOLAS', 'ANGEL', 'PASTOR', 'CORDERO', 'MANTECADO', 'CARBON', 'ROSCON', 'SIDRA', 'CAVA']
const FOOD = ['TURRON', 'POLVORON', 'MAZAPAN', 'MANTECADO', 'ROSCON', 'CORDERO', 'LANGOSTINO', 'GAMBAS', 'JAMON', 'BACALAO',
  'SIDRA', 'CAVA', 'CHAMPAN', 'BESUGO', 'CONSOME', 'CANELONES', 'PAVO', 'MARISCO', 'UVAS', 'BOMBON', 'TRUFA', 'NUECES', 'TURRONES', 'PESTIÑO']
const LONG = ['VILLANCICO', 'NOCHEBUENA', 'NOCHEVIEJA', 'GUIRNALDA', 'PANDERETA', 'CAMPANADAS', 'CABALGATA', 'CHIMENEA', 'ESPUMILLON',
  'CENTELLEO', 'REGALITOS', 'PAPANOEL', 'BELENISTA', 'ZAMBOMBA', 'CALCETINES', 'MUÑECONIEVE', 'ANGELITOS', 'POSTALES', 'ESTRELLAS']
const TIME = 60
const ROUNDS = (theme) => [
  { name: 'Navidad', desc: 'Palabras navideñas', words: DEFAULT },
  theme.words && theme.words.length >= 5 ? { name: theme.wordsTitle || 'Palabras especiales', desc: 'Palabras del homenajeado', words: theme.words } : { name: 'La comida', desc: 'Lo que vamos a comer 🍗', words: FOOD },
  { name: 'Palabras largas', desc: '¡Ahora sí que cuesta!', words: LONG },
]
const norm = (s) => s.toUpperCase().replace(/Ñ/g, '1').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/1/g, 'Ñ').replace(/[^A-ZÑ]/g, '')

// 3 rondas de 60 s. Acierto: 100 + 15 por letra. Saltar no resta pero pierdes tiempo.
export default function Palabras({ seed, theme, onFinish }) {
  const R = useRef(null)
  if (!R.current) {
    const rng = makeRng(seed)
    const rounds = ROUNDS(theme).map(r => ({ ...r, list: rng.shuffle(r.words.map(norm).filter(w => w.length >= 3 && w.length <= 10)) }))
    R.current = { rng, rounds }
  }
  const scramble = (w) => { let s; let n = 0; do { s = R.current.rng.shuffle(w.split('')).join(''); n++ } while (s === w && n < 10); return s }
  const [started, setStarted] = useState(false)
  const [rnd, setRnd] = useState(0)
  const [intro, setIntro] = useState(true)
  const [idx, setIdx] = useState(0)
  const [mixed, setMixed] = useState(() => scramble(R.current.rounds[0].list[0]))
  const [picked, setPicked] = useState([])
  const [score, setScore] = useState(0)
  const [flash, setFlash] = useState('')
  const [solved, setSolved] = useState([])
  const [burst, setBurst] = useState(null)
  const [end, setEnd] = useState(null)
  const S = useRef({ score: 0, per: [0, 0, 0], solved: [[], [], []], skipped: 0 })
  const rndRef = useRef(0); rndRef.current = rnd
  const words = R.current.rounds[rnd].list
  const word = words[idx % words.length]
  const guess = picked.map(i => mixed[i]).join('')

  useEffect(() => {
    if (!started) return
    setIntro(true); setIdx(0); setPicked([]); setSolved([]); setMixed(scramble(R.current.rounds[rnd].list[0]))
    const t = setTimeout(() => setIntro(false), 1700)
    return () => clearTimeout(t)
  }, [started, rnd])

  const left = useCountdown(TIME, started && !intro && !end, () => {
    if (rnd < 2) { setRnd(rnd + 1); return }
    const s = S.current
    setEnd({ total: s.score, rows: [...R.current.rounds.map((r, i) => [`${i + 1}. ${r.name}`, `${s.solved[i].length} pal. · ${s.per[i]}`]), ['Saltadas', s.skipped]] })
  })

  function next(skip) {
    if (skip) S.current.skipped++
    const n = idx + 1
    setIdx(n); setPicked([]); setMixed(scramble(words[n % words.length]))
  }

  useEffect(() => {
    if (guess.length && guess.length === word.length) {
      if (guess === word) {
        const pts = 100 + 15 * word.length
        const s = S.current
        s.score += pts; s.per[rnd] += pts; s.solved[rnd] = [...s.solved[rnd], word]
        setScore(s.score); setSolved(s.solved[rnd]); setFlash('ok'); setBurst({ id: Date.now(), text: `+${pts}` })
        sfx.good()
        setTimeout(() => { setFlash(''); if (rndRef.current === rnd) next(false) }, 450) // si ha cambiado la ronda, no arrastra la palabra vieja
      } else {
        setFlash('bad'); sfx.bad(); setTimeout(() => { setFlash(''); if (rndRef.current === rnd) setPicked([]) }, 450)
      }
    }
  }, [guess])

  if (!started) return (
    <Ready title="Palabras revueltas" icon="🔤" variant="night" music="mangas" cover={{ bg: nieve('lila'), tint: ['#ffd9f4', '#5a2c9a'], time: '3 min', props: ['🔤', '⭐', '📖'] }} onGo={() => setStarted(true)}>
      <p><b>3 rondas de {TIME} s</b>: {R.current.rounds.map(r => r.name).join(', ')}.</p>
      <p>Toca las letras <b>en orden</b> para formar la palabra. Las largas valen más.</p>
      <p>¿Atascado? Mezcla 🔀 o salta ⏭️.</p>
    </Ready>
  )
  const RD = R.current.rounds[rnd]
  return (
    <Scene variant="night">
      <HUD left={intro ? TIME : left} total={TIME} score={score} extra={<span className="pill">R{rnd + 1}/3 · ✅ {solved.length}</span>} />
      {intro && !end ? <div className="lvl-intro"><small>RONDA {rnd + 1}</small>{RD.name}<span>{RD.desc}</span></div> : (
      <div className="pal-main">
        <div className="pal-hint">{RD.name} · {word.length} letras</div>
        <div className={`word-slot2 ${flash}`}>
          {word.split('').map((_, i) => <span key={i} className={`slot2 ${guess[i] ? 'full' : ''}`}>{guess[i] || ''}</span>)}
          {burst && <Burst key={burst.id} x={50} y={50} text={burst.text} />}
        </div>
        <div className="letters2">
          {mixed.split('').map((l, i) => (
            <button key={rnd + '-' + idx + '-' + i} className="tile" disabled={picked.includes(i)} onClick={() => !flash && setPicked(p => [...p, i])}>{l}</button>
          ))}
        </div>
        <div className="row center pal-actions">
          <button className="btn ghost" onClick={() => setPicked(p => p.slice(0, -1))}>⌫</button>
          <button className="btn ghost" onClick={() => { setPicked([]); setMixed(scramble(word)) }}>🔀 Mezclar</button>
          <button className="btn ghost" onClick={() => next(true)}>Saltar ⏭️</button>
        </div>
        <div className="solved">{solved.map((w, i) => <span key={i} className="chip ok">{w}</span>)}</div>
      </div>)}
      {end && <Summary rows={end.rows} total={end.total} onDone={() => onFinish(end.total)} />}
    </Scene>
  )
}
