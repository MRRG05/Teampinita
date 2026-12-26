import { useMemo, useRef, useState } from 'react'
import { Avatar } from '../caras'
import { servidorLobo } from '../loboDemo'
import { DialogHost } from '../ui'
import EntradaLobo from './EntradaLobo'
import './casino.css'

// Ensayo de El Lobo sin guardar nada: /?lobo=1. Los demás juegan solos y el mando lo lleva quien prueba.
const NAMES = ['Alvarito', 'Andrea Zapico', 'Antonio', 'Camille', 'Carmen', 'Claudia', 'Cristi', 'Esther', 'Mabel', 'Mario', 'Michel', 'Miguel', 'Pablo', 'Paula']
const GENTE = NAMES.map((name, i) => ({ id: i + 1, name, emoji: '🎄' })), ME = GENTE[11]
const PAPELES = [['suerte', 'A suertes'], ['lobo', '🐺 Lobo'], ['vidente', '🔮 Vidente'], ['bruja', '🧪 Bruja'], ['cazador', '🏹 Cazador'], ['cupido', '💘 Cupido'], ['aldeano', '🏡 Aldeano']]

export default function LoboDemo() {
  const [papel, setPapel] = useState('suerte'), ref = useRef(papel); ref.current = papel
  const A = useMemo(() => servidorLobo({ gente: GENTE, ME: ME.id, papel: () => ref.current }), [])
  return (
    <div className="app">
      <header className="top"><img src="/logo.svg" alt="" /><span>Ensayo de El Lobo</span><span className="who-mini"><Avatar name="Miguel" size={28} mood="happy" /> Miguel</span></header>
      <main>
        <div className="panel">
          <h3>¿Qué quieres ser?</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>{PAPELES.map(([k, t]) => <button key={k} className={`btn opt ${papel === k ? 'chosen' : ''}`} style={{ margin: 0, padding: '11px 6px', textAlign: 'center', whiteSpace: 'nowrap' }} aria-pressed={papel === k} onClick={() => setPapel(k)}>{t}</button>)}</div>
          <p className="hint">Todo es inventado y no se guarda nada. Juegas con otras nueve personas de mentira, que eligen y votan solas.</p>
        </div>
        <EntradaLobo A={A} me={ME} />
      </main>
      <DialogHost />
    </div>
  )
}
