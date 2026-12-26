import { useCallback, useMemo, useState } from 'react'
import { Avatar } from '../caras'
import { enEnsayo } from '../casino'
import { servidorFutbol } from '../futbolDemo'
import { Titulo } from '../games/portada'
import { DialogHost } from '../ui'
import { Pin } from './CasinoHoy'
import Futbol from './Futbol'
import Novedades from './Novedades'

// Ensayo del fútbol sin guardar nada: /?futbol=1; con el anuncio del estreno delante, /?futbol=anuncio; y con la liga y la copa, /?futbol=champions. El resto del grupo apuesta solo.
const NAMES = ['Alvarito', 'Andrea Zapico', 'Antonio', 'Camille', 'Carmen', 'Claudia', 'Cristi', 'Esther', 'Mabel', 'Mario', 'Michel', 'Miguel', 'Pablo', 'Paula']
const ICONS = ['⚡', '💉', '🚒', '🥐', '🏖️', '📣', '👶', '✈️', '💊', '🪖', '📜', '💻', '🧠', '🍎']
const GENTE = NAMES.map((name, i) => ({ id: i + 1, name, emoji: ICONS[i] })), ME = GENTE[11]

const que = new URLSearchParams(location.search).get('futbol'), anuncio = que === 'anuncio', copa = que === 'champions'
// A qué momento del día se salta, contando los turnos desde que empieza la copa
const MOMENTOS = [['Antes de la liga', -104], ['Media liga', -40], ['La previa', -1, 100], ['Cuartos', 0], ['Penaltis', 'penaltis'], ['Semis', 4], ['La final', 6], ['La copa', 7]]

export default function FutbolDemo() {
  const S = useMemo(() => { enEnsayo(); const s = servidorFutbol({ gente: GENTE, ME: ME.id, copa }); if (copa) s.ir(-1, 100); return s }, []), [vez, setVez] = useState(copa ? 1 : 0), [saldo, setSaldo] = useState(S.saldo()), [hold, setHold] = useState(null)
  const reload = useCallback(async () => setSaldo(S.saldo()), [])
  return (
    <div className="app">
      <header className="top"><img src="/logo.svg" alt="" /><span>Ensayo del fútbol</span><span className="who-mini"><Avatar name="Miguel" emoji="💻" size={28} mood="happy" /> Miguel</span></header>
      <main className="cs">
        <div className="panel tr-demo"><p className="hint" style={{ margin: 0 }}>Todo inventado: no se guarda nada y los demás apuestan solos. Elige, apuesta y dale a «¡que empiece ya!» si no quieres esperar.</p></div>
        {copa && <div className="panel"><h3>¿A qué momento del día vamos?</h3><div className="fl-saltos">{MOMENTOS.map(([n, o, seg]) => <button key={n} className="btn" onClick={() => { if (o === 'penaltis') S.aPenaltis(); else S.ir(o, seg); setHold(null); reload(); setVez(vez + 1) }}>{n}</button>)}</div></div>}
        <div className="cs-top"><Titulo text="Casino Piñita" /><Pin n={hold ?? saldo} /></div>
        <Futbol key={vez} A={S.A} me={ME} d={{ gente: GENTE, yo: { saldo } }} reload={reload} setHold={setHold} inicial={null} saltar={S.saltar} />
      </main>
      {anuncio && <Novedades d={{ gente: GENTE }} me={ME} prueba="futbol" onOpen={() => {}} />}
      <DialogHost />
    </div>
  )
}
