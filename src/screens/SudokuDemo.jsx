import { useMemo, useRef, useState } from 'react'
import { Avatar } from '../caras'
import { servidorSudoku } from '../sudokuDemo'
import { DialogHost } from '../ui'
import EntradaSudoku from './EntradaSudoku'
import './casino.css'

// Ensayo de Sudokupiña sin guardar nada: /?sudoku=1. El sudoku es de verdad, de la misma dificultad; el ranking, inventado.
const NAMES = ['Alvarito', 'Andrea Zapico', 'Antonio', 'Camille', 'Carmen', 'Claudia', 'Cristi', 'Esther', 'Mabel', 'Mario', 'Michel', 'Miguel', 'Pablo', 'Paula']
const GENTE = NAMES.map((name, i) => ({ id: i + 1, name, emoji: '🎄' })), ME = GENTE[11]

export default function SudokuDemo() {
  const [casi, setCasi] = useState(false), ref = useRef(casi); ref.current = casi
  const [n, setN] = useState(0)
  const A = useMemo(() => servidorSudoku({ gente: GENTE, ME: ME.id, casi: () => ref.current }), [])
  const pon = (v) => { setCasi(v); A.otro(); setN(n + 1) }
  return (
    <div className="app">
      <header className="top"><img src="/logo.svg" alt="" /><span>Ensayo de Sudokupiña</span><span className="who-mini"><Avatar name="Miguel" size={28} mood="happy" /> Miguel</span></header>
      <main>
        <div className="panel">
          <h3>¿Cómo quieres probarlo?</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>{[[false, 'Entero'], [true, 'Casi acabado']].map(([v, t]) => <button key={t} className={`btn opt ${casi === v ? 'chosen' : ''}`} style={{ margin: 0, padding: '11px 6px', textAlign: 'center' }} aria-pressed={casi === v} onClick={() => pon(v)}>{t}</button>)}</div>
          <p className="hint">Al pulsar uno de los dos sale un sudoku nuevo. No se guarda nada, y los tiempos de los demás son inventados.</p>
        </div>
        <EntradaSudoku key={n} A={A} me={ME} />
      </main>
      <DialogHost />
    </div>
  )
}
