import { useCallback, useMemo, useState } from 'react'
import { Avatar } from '../caras'
import { enEnsayo } from '../casino'
import { servidorFutbol } from '../futbolDemo'
import { Titulo } from '../games/portada'
import { DialogHost } from '../ui'
import { Pin } from './CasinoHoy'
import Futbol from './Futbol'
import Novedades from './Novedades'

// Ensayo del fútbol sin guardar nada: /?futbol=1, y con el anuncio del estreno delante, /?futbol=anuncio. El resto del grupo apuesta solo.
const NAMES = ['Alvarito', 'Andrea Zapico', 'Antonio', 'Camille', 'Carmen', 'Claudia', 'Cristi', 'Esther', 'Mabel', 'Mario', 'Michel', 'Miguel', 'Pablo', 'Paula']
const ICONS = ['⚡', '💉', '🚒', '🥐', '🏖️', '📣', '👶', '✈️', '💊', '🪖', '📜', '💻', '🧠', '🍎']
const GENTE = NAMES.map((name, i) => ({ id: i + 1, name, emoji: ICONS[i] })), ME = GENTE[11]

const anuncio = new URLSearchParams(location.search).get('futbol') === 'anuncio'

export default function FutbolDemo() {
  const S = useMemo(() => { enEnsayo(); return servidorFutbol({ gente: GENTE, ME: ME.id }) }, []), [saldo, setSaldo] = useState(S.saldo()), [hold, setHold] = useState(null)
  const reload = useCallback(async () => setSaldo(S.saldo()), [])
  return (
    <div className="app">
      <header className="top"><img src="/logo.svg" alt="" /><span>Ensayo del fútbol</span><span className="who-mini"><Avatar name="Miguel" emoji="💻" size={28} mood="happy" /> Miguel</span></header>
      <main className="cs">
        <div className="panel tr-demo"><p className="hint" style={{ margin: 0 }}>Todo inventado: no se guarda nada y los demás apuestan solos. Elige, apuesta y dale a «¡que empiece ya!» si no quieres esperar.</p></div>
        <div className="cs-top"><Titulo text="Casino Piñita" /><Pin n={hold ?? saldo} /></div>
        <Futbol A={S.A} me={ME} d={{ gente: GENTE, yo: { saldo } }} reload={reload} setHold={setHold} inicial={null} saltar={S.saltar} />
      </main>
      {anuncio && <Novedades d={{ gente: GENTE }} me={ME} prueba="futbol" onOpen={() => {}} />}
      <DialogHost />
    </div>
  )
}
