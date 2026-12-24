import { useCallback, useMemo, useState } from 'react'
import { servidorBingo } from '../bingoDemo'
import { Avatar } from '../caras'
import { Titulo } from '../games/portada'
import { DialogHost } from '../ui'
import Bingo from './Bingo'
import { Pin } from './CasinoHoy'

// Ensayo del bingo sin guardar nada: /?bingo=1. Los demás se apuntan solos y el mando lo lleva quien prueba.
const NAMES = ['Alvarito', 'Andrea Zapico', 'Antonio', 'Camille', 'Carmen', 'Claudia', 'Cristi', 'Esther', 'Mabel', 'Mario', 'Michel', 'Miguel', 'Pablo', 'Paula']
const ICONS = ['⚡', '💉', '🚒', '🥐', '🏖️', '📣', '👶', '✈️', '💊', '🪖', '📜', '💻', '🧠', '🍎']
const GENTE = NAMES.map((name, i) => ({ id: i + 1, name, emoji: ICONS[i] })), ME = { ...GENTE[11], is_admin: true }

export default function BingoDemo() {
  const S = useMemo(() => servidorBingo({ gente: GENTE, ME: ME.id }), []), [, force] = useState(0)
  const reload = useCallback(() => force((n) => n + 1), [])
  return (
    <div className="app">
      <header className="top"><img src="/logo.svg" alt="" /><span>Ensayo del bingo</span><span className="who-mini"><Avatar name="Miguel" emoji="💻" size={28} mood="happy" /> Miguel</span></header>
      <main className="cs">
        <div className="panel tr-demo"><p className="hint" style={{ margin: 0 }}>Todo inventado: no se guarda nada y los demás se apuntan solos. Saca el bombo, coge tus cartones y dale a empezar. Con el botón ⏩ se adelantan 10 bolas, para llegar antes al final.</p></div>
        <div className="cs-top"><Titulo text="Casino Piñita" /><Pin n={S.saldo()} /></div>
        <Bingo A={S.A} me={ME} d={{ gente: GENTE, yo: { saldo: S.saldo() } }} reload={reload} inicial={null} />
      </main>
      <button className="bg-adelanta" onClick={S.adelanta} aria-label="Adelantar 10 bolas">⏩ 10</button>
      <DialogHost />
    </div>
  )
}
