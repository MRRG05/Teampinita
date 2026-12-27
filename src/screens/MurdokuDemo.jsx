import { useMemo } from 'react'
import { Avatar } from '../caras'
import { servidorMurdoku } from '../murdokuDemo'
import { DialogHost } from '../ui'
import EntradaMurdoku from './EntradaMurdoku'
import './casino.css'

// Ensayo del Murdokupiña sin guardar nada: /?murdoku=1
const ME = { id: 12, name: 'Miguel', emoji: '🎄' }
export default function MurdokuDemo() {
  const A = useMemo(servidorMurdoku, [])
  return (
    <div className="app">
      <header className="top"><img src="/logo.svg" alt="" /><span>Ensayo</span><span className="who-mini"><Avatar name="Miguel" size={28} mood="happy" /> Miguel</span></header>
      <main>
        <EntradaMurdoku A={A} me={ME} />
        <div className="panel"><h3>Ensayo del Murdokupiña</h3><p className="hint">Están los tres primeros casos. No se guarda nada y las piñitas son de mentira. En la app sale este mismo cartel dentro del Salón.</p></div>
      </main>
      <DialogHost />
    </div>
  )
}
