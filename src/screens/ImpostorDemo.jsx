import { useMemo, useRef, useState } from 'react'
import { Avatar } from '../caras'
import { servidorImpostor } from '../impostorDemo'
import { DialogHost } from '../ui'
import EntradaImpostor from './EntradaImpostor'
import './casino.css'

// Ensayo del impostor sin guardar nada: /?impostor=1. Los demás juegan solos y el mando lo lleva quien prueba.
const NAMES = ['Alvarito', 'Andrea Zapico', 'Antonio', 'Camille', 'Carmen', 'Claudia', 'Cristi', 'Esther', 'Mabel', 'Mario', 'Michel', 'Miguel', 'Pablo', 'Paula']
const GENTE = NAMES.map((name, i) => ({ id: i + 1, name, emoji: '🎄' })), ME = { ...GENTE[11], is_admin: true }
const PAPELES = [['suerte', 'A suertes'], ['impostor', 'Impostor'], ['inocente', 'Inocente']]

export default function ImpostorDemo() {
  const [papel, setPapel] = useState('suerte'), ref = useRef(papel); ref.current = papel
  const A = useMemo(() => servidorImpostor({ gente: GENTE, ME: ME.id, papel: () => ref.current }), [])
  return (
    <div className="app">
      <header className="top"><img src="/logo.svg" alt="" /><span>Ensayo del impostor</span><span className="who-mini"><Avatar name="Miguel" size={28} mood="happy" /> Miguel</span></header>
      <main>
        <div className="panel">
          <h3>¿Qué quieres ser?</h3>
          <div className="row" style={{ flexWrap: 'wrap' }}>{PAPELES.map(([k, t]) => <button key={k} className={`btn opt ${papel === k ? 'chosen' : ''}`} style={{ flex: 1, minWidth: 0, padding: '11px 6px', textAlign: 'center', whiteSpace: 'nowrap' }} aria-pressed={papel === k} onClick={() => setPapel(k)}>{t}</button>)}</div>
          <p className="hint">Todo es inventado y no se guarda nada. Los demás dan pistas y votan solos, sin mucho tino. Las palabras son de prueba, para no destriparte las buenas.</p>
        </div>
        <EntradaImpostor A={A} me={ME} />
      </main>
      <DialogHost />
    </div>
  )
}
