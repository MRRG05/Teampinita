import { useEffect, useRef, useState } from 'react'
import { makeRng } from './rng'
import { Ready, HUD, useCountdown } from './common'

const DEFAULT = ['TURRON', 'REGALO', 'NIEVE', 'RENO', 'ESTRELLA', 'BELEN', 'POLVORON', 'CAMPANA', 'VILLANCICO', 'ABETO',
  'GUIRNALDA', 'MAZAPAN', 'TRINEO', 'DUENDE', 'CHIMENEA', 'CALCETIN', 'LOTERIA', 'UVAS', 'COTILLON', 'PANDERETA',
  'ZAMBOMBA', 'BOLAS', 'ANGEL', 'PASTOR', 'CORDERO', 'MANTECADO', 'CARBON', 'ROSCON', 'SIDRA', 'CAVA']
const TIME = 60
const norm = (s) => s.toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-ZÑ]/g, '')

// Ordena las letras para formar la palabra. 100 + 15 por letra cada acierto. Saltar no resta pero pierdes tiempo.
export default function Palabras({ seed, theme, onFinish }) {
  const rng = useRef(makeRng(seed))
  const words = useRef(rng.current.shuffle((theme.words && theme.words.length >= 5 ? theme.words : DEFAULT).map(norm).filter(w => w.length >= 3)))
  const scramble = (w) => { let s; let n = 0; do { s = rng.current.shuffle(w.split('')).join(''); n++ } while (s === w && n < 10); return s }
  const [started, setStarted] = useState(false)
  const [idx, setIdx] = useState(0)
  const [mixed, setMixed] = useState(() => scramble(words.current[0]))
  const [picked, setPicked] = useState([]) // índices de letras elegidas
  const [score, setScore] = useState(0)
  const [flash, setFlash] = useState('')
  const scoreRef = useRef(0); scoreRef.current = score
  const left = useCountdown(TIME, started, () => onFinish(scoreRef.current))

  const word = words.current[idx % words.current.length]
  const guess = picked.map(i => mixed[i]).join('')

  function next() {
    const n = idx + 1
    setIdx(n); setPicked([]); setMixed(scramble(words.current[n % words.current.length]))
  }

  useEffect(() => {
    if (guess.length === word.length) {
      if (guess === word) {
        setScore(s => s + 100 + 15 * word.length); setFlash('ok')
        setTimeout(() => { setFlash(''); next() }, 350)
      } else {
        setFlash('bad'); setTimeout(() => { setFlash(''); setPicked([]) }, 400)
      }
    }
  }, [guess])

  if (!started) return (
    <Ready title="Palabras revueltas" onGo={() => setStarted(true)}>
      <p>Toca las letras en orden para formar la palabra escondida.</p>
      <p>Cuantas más aciertes en {TIME} segundos, mejor. Las palabras largas valen más. Puedes saltar las difíciles.</p>
    </Ready>
  )
  return (
    <div className="game">
      <HUD left={left} score={score} extra={<span>📝 {idx + 1}</span>} />
      <div className={`word-slot ${flash}`}>
        {word.split('').map((_, i) => <span key={i} className="slot">{guess[i] || ''}</span>)}
      </div>
      <div className="letters">
        {mixed.split('').map((l, i) => (
          <button key={i} className="letter" disabled={picked.includes(i)} onClick={() => setPicked(p => [...p, i])}>{l}</button>
        ))}
      </div>
      <div className="row center">
        <button className="btn" onClick={() => setPicked(p => p.slice(0, -1))}>⌫ Borrar</button>
        <button className="btn" onClick={next}>Saltar ⏭️</button>
      </div>
    </div>
  )
}
