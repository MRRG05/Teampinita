import { useCallback, useMemo, useState } from 'react'
import { servidorCarreras } from '../carrerasDemo'
import { Avatar } from '../caras'
import { enEnsayo } from '../casino'
import { Titulo } from '../games/portada'
import { DialogHost } from '../ui'
import Carreras from './Carreras'
import { Pin } from './CasinoHoy'

// Ensayo de las carreras sin guardar nada: /?carreras=1. El resto del grupo apuesta solo.
const NAMES = ['Alvarito', 'Andrea Zapico', 'Antonio', 'Camille', 'Carmen', 'Claudia', 'Cristi', 'Esther', 'Mabel', 'Mario', 'Michel', 'Miguel', 'Pablo', 'Paula']
const ICONS = ['⚡', '💉', '🚒', '🥐', '🏖️', '📣', '👶', '✈️', '💊', '🪖', '📜', '💻', '🧠', '🍎']
const GENTE = NAMES.map((name, i) => ({ id: i + 1, name, emoji: ICONS[i] })), ME = GENTE[11]

export default function CarrerasDemo() {
  const S = useMemo(() => { enEnsayo(); return servidorCarreras({ gente: GENTE, ME: ME.id }) }, []), [saldo, setSaldo] = useState(S.saldo()), [hold, setHold] = useState(null)
  const reload = useCallback(async () => setSaldo(S.saldo()), [])
  return (
    <div className="app">
      <header className="top"><img src="/logo.svg" alt="" /><span>Ensayo de las carreras</span><span className="who-mini"><Avatar name="Miguel" emoji="💻" size={28} mood="happy" /> Miguel</span></header>
      <main className="cs">
        <div className="panel tr-demo"><p className="hint" style={{ margin: 0 }}>Todo inventado: no se guarda nada y los demás apuestan solos. Elige, apuesta y dale a «¡que salgan ya!» si no quieres esperar.</p></div>
        <div className="cs-top"><Titulo text="Casino Piñita" /><Pin n={hold ?? saldo} /></div>
        <Carreras A={S.A} me={ME} d={{ gente: GENTE, yo: { saldo } }} reload={reload} setHold={setHold} inicial={null} saltar={S.saltar} />
      </main>
      <DialogHost />
    </div>
  )
}
