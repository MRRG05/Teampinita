import { useMemo, useRef, useState } from 'react'
import { Avatar } from '../caras'
import { tiempo } from '../sudoku'
import { servidorSudoku } from '../sudokuDemo'
import { DialogHost } from '../ui'
import EntradaSudoku from './EntradaSudoku'
import './casino.css'

// Ensayo de Sudokupiña sin guardar nada en la app: /?sudoku=1. El sudoku es de verdad, de la misma dificultad; el ranking, inventado.
// yo: a quién se le ha pasado para que lo pruebe (/?sudoku=1&yo=Claudia). Sin eso, es el de Miguel, que puede saltar al final.
const NAMES = ['Alvarito', 'Andrea Zapico', 'Antonio', 'Camille', 'Carmen', 'Claudia', 'Cristi', 'Esther', 'Mabel', 'Mario', 'Michel', 'Miguel', 'Pablo', 'Paula']
const GENTE = NAMES.map((name, i) => ({ id: i + 1, name, emoji: '🎄' }))

export default function SudokuDemo({ yo }) {
  const ME = GENTE.find((p) => p.name === yo) || GENTE[11], prueba = ME.name !== 'Miguel'
  const [casi, setCasi] = useState(false), ref = useRef(casi); ref.current = casi
  const [n, setN] = useState(0)
  const A = useMemo(() => servidorSudoku({ gente: GENTE, ME: ME.id, casi: () => ref.current }), [])
  const pon = (v) => { ref.current = v; setCasi(v); A.otro(); setN(n + 1) }
  const mios = A.tiempos()
  return (
    <div className="app">
      <header className="top"><img src="/logo.svg" alt="" /><span>{prueba ? 'Sudokupiña' : 'Ensayo de Sudokupiña'}</span><span className="who-mini"><Avatar name={ME.name} size={28} mood="happy" /> {ME.name}</span></header>
      <main>
        {prueba ? (
          <div className="panel">
            <h3>{ME.name}, te toca probarlo</h3>
            <p style={{ margin: 0, lineHeight: 1.45 }}>Es el sudoku diario que saldrá en la app. Aquí puedes hacer todos los que quieras. Los sudokus son de verdad, pero los tiempos de los demás son inventados y no se gana nada.</p>
            {mios.length > 0 && <p style={{ margin: '10px 0 0' }}><b>Tus tiempos:</b> {mios.slice(-8).map(tiempo).join(' · ')}</p>}
            <button className="btn big" style={{ marginTop: 12 }} onClick={() => pon(false)}>Sacar otro sudoku</button>
          </div>
        ) : (
          <div className="panel">
            <h3>¿Cómo quieres probarlo?</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>{[[false, 'Entero'], [true, 'Casi acabado']].map(([v, t]) => <button key={t} className={`btn opt ${casi === v ? 'chosen' : ''}`} style={{ margin: 0, padding: '11px 6px', textAlign: 'center' }} aria-pressed={casi === v} onClick={() => pon(v)}>{t}</button>)}</div>
            <p className="hint">Al pulsar uno de los dos sale un sudoku nuevo. No se guarda nada, y los tiempos de los demás son inventados.</p>
          </div>
        )}
        <EntradaSudoku key={n} A={A} me={ME} onSalir={() => setN((k) => k + 1)} />
      </main>
      <DialogHost />
    </div>
  )
}
