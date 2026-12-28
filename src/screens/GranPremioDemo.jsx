import { useCallback, useMemo, useState } from 'react'
import { Avatar } from '../caras'
import { enEnsayo } from '../casino'
import { Titulo } from '../games/portada'
import { sfx } from '../games/sfx'
import { servidorGP } from '../granPremioDemo'
import { DialogHost } from '../ui'
import { Pin } from './CasinoHoy'
import GranPremio from './GranPremio'

// Ensayo del Gran Premio diario, sin guardar nada: /?carreras=gp. Arriba, botones para saltar a cada momento del día.
const NAMES = ['Alvarito', 'Andrea Zapico', 'Antonio', 'Camille', 'Carmen', 'Claudia', 'Cristi', 'Esther', 'Mabel', 'Mario', 'Michel', 'Miguel', 'Pablo', 'Paula']
const ICONS = ['⚡', '💉', '🚒', '🥐', '🏖️', '📣', '👶', '✈️', '💊', '🪖', '📜', '💻', '🧠', '🍎']
const GENTE = NAMES.map((name, i) => ({ id: i + 1, name, emoji: ICONS[i] })), ME = GENTE[11]
const MOMENTOS = [['manana', 'Por la mañana'], ['directo', '16:15, en directo'], ['final', 'La gran final'], ['tarde', 'Por la tarde']]

export default function GranPremioDemo() {
  const S = useMemo(() => { enEnsayo(); return servidorGP({ gente: GENTE, ME: ME.id }) }, []), [saldo, setSaldo] = useState(S.saldo()), [hold, setHold] = useState(null), [vez, setVez] = useState(0), [k, setK] = useState('manana')
  const reload = useCallback(async () => setSaldo(S.saldo()), []), d = useMemo(() => ({ gente: GENTE, yo: { saldo } }), [saldo])
  return (
    <div className="app">
      <header className="top"><img src="/logo.svg" alt="" /><span>Ensayo del Gran Premio</span><span className="who-mini"><Avatar name="Miguel" emoji="💻" size={28} mood="happy" /> Miguel</span></header>
      <main className="cs">
        <div className="panel tr-demo"><p className="hint" style={{ margin: 0 }}>Todo inventado: no se guarda nada y los demás apuestan solos. Salta al momento del día que quieras ver:</p>
          <div className="gp-momentos">{MOMENTOS.map(([m, txt]) => <button key={m} className={k === m ? 'on' : ''} onClick={() => { sfx.tap(); S.ir(m); setK(m); setHold(null); setSaldo(S.saldo()); setVez(vez + 1) }}>{txt}</button>)}</div></div>
        <div className="cs-top"><Titulo text="Casino Piñita" /><Pin n={hold ?? saldo} /></div>
        <GranPremio A={S.A} me={ME} d={d} reload={reload} setHold={setHold} saltar={S.saltar} vez={vez} />
      </main>
      <DialogHost />
    </div>
  )
}
