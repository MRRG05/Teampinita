import { useEffect, useRef, useState } from 'react'
import { makeRng } from './rng'
import { Ready, HUD, useCountdown, Scene, Summary, Burst } from './common'

const DEFAULT = ['TURRON', 'REGALO', 'NIEVE', 'RENO', 'ESTRELLA', 'BELEN', 'POLVORON', 'CAMPANA', 'VILLANCICO', 'ABETO',
  'GUIRNALDA', 'MAZAPAN', 'TRINEO', 'DUENDE', 'CHIMENEA', 'CALCETIN', 'LOTERIA', 'UVAS', 'COTILLON', 'PANDERETA',
  'ZAMBOMBA', 'BOLAS', 'ANGEL', 'PASTOR', 'CORDERO', 'MANTECADO', 'CARBON', 'ROSCON', 'SIDRA', 'CAVA']
const TIME = 60
const norm = (s) => s.toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Z]/g, '')

// Ordena las letras para formar la palabra. Acierto: 100 + 15 por letra. Saltar no resta pero pierdes tiempo.
export default function Palabras({ seed, theme, onFinish }) {
  const R = useRef(null)
  if (!R.current) {
    const rng = makeRng(seed)
    const words = rng.shuffle((theme.words && theme.words.length >= 5 ? theme.words : DEFAULT).map(norm).filter(w => w.length >= 3 && w.length <= 10))
    R.current = { rng, words }
  }
  const scramble = (w) => { let s; let n = 0; do { s = R.current.rng.shuffle(w.split('')).join(''); n++ } while (s === w && n < 10); return s }
  const [started, setStarted] = useState(false)
  const [idx, setIdx] = useState(0)
  const [mixed, setMixed] = useState(() => scramble(R.current.words[0]))
  const [picked, setPicked] = useState([])
  const [score, setScore] = useState(0)
  const [flash, setFlash] = useState('')
  const [solved, setSolved] = useState([])
  const [skipped, setSkipped] = useState(0)
  const [burst, setBurst] = useState(null)
  const [end, setEnd] = useState(null)
  const S = useRef({ score: 0, solved: [], skipped: 0 })
  const left = useCountdown(TIME, started && !end, () => {
    const s = S.current
    setEnd({ total: s.score, rows: [['Palabras acertadas', s.solved.length], ['Letras en total', s.solved.reduce((a, w) => a + w.length, 0)], ['Saltadas', s.skipped]] })
  })

  const words = R.current.words
  const word = words[idx % words.length]
  const guess = picked.map(i => mixed[i]).join('')

  function next(skip) {
    if (skip) { S.current.skipped++; setSkipped(S.current.skipped) }
    const n = idx + 1
    setIdx(n); setPicked([]); setMixed(scramble(words[n % words.length]))
  }

  useEffect(() => {
    if (guess.length && guess.length === word.length) {
      if (guess === word) {
        const pts = 100 + 15 * word.length
        S.current.score += pts; S.current.solved = [...S.current.solved, word]
        setScore(S.current.score); setSolved(S.current.solved); setFlash('ok'); setBurst({ id: Date.now(), text: `+${pts}` })
        navigator.vibrate?.(20)
        setTimeout(() => { setFlash(''); next(false) }, 450)
      } else {
        setFlash('bad'); navigator.vibrate?.([40, 30, 40]); setTimeout(() => { setFlash(''); setPicked([]) }, 450)
      }
    }
  }, [guess])

  if (!started) return (
    <Ready title="Palabras revueltas" icon="🔤" variant="night" onGo={() => setStarted(true)}>
      <p>Toca las letras <b>en orden</b> para formar la palabra escondida.</p>
      <p>Cuantas más aciertes en {TIME} s, mejor. Las largas valen más.</p>
      <p>¿Atascado? Mezcla 🔀 o salta ⏭️.</p>
    </Ready>
  )
  return (
    <Scene variant="night">
      <HUD left={left} total={TIME} score={score} extra={<span className="pill">✅ {solved.length}</span>} />
      <div className="pal-main">
        <div className="pal-hint">{word.length} letras</div>
        <div className={`word-slot2 ${flash}`}>
          {word.split('').map((_, i) => <span key={i} className={`slot2 ${guess[i] ? 'full' : ''}`}>{guess[i] || ''}</span>)}
          {burst && <Burst key={burst.id} x={50} y={50} text={burst.text} />}
        </div>
        <div className="letters2">
          {mixed.split('').map((l, i) => (
            <button key={idx + '-' + i} className="tile" disabled={picked.includes(i)} onClick={() => !flash && setPicked(p => [...p, i])}>{l}</button>
          ))}
        </div>
        <div className="row center pal-actions">
          <button className="btn ghost" onClick={() => setPicked(p => p.slice(0, -1))}>⌫</button>
          <button className="btn ghost" onClick={() => { setPicked([]); setMixed(scramble(word)) }}>🔀 Mezclar</button>
          <button className="btn ghost" onClick={() => next(true)}>Saltar ⏭️</button>
        </div>
        <div className="solved">{solved.map((w, i) => <span key={i} className="chip ok">{w}</span>)}</div>
      </div>
      {end && <Summary rows={end.rows} total={end.total} onDone={() => onFinish(end.total)} />}
    </Scene>
  )
}
