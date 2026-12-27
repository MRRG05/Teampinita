import { useCallback, useEffect, useMemo, useState } from 'react'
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
// A qué momento de las tres noches se salta: el turno, contando desde que empieza la copa o la liga, el segundo y si es de la liga
const MOMENTOS = [['📣 El anuncio', 'anuncio'], ['Primer mercado', -60, 1, true], ['Antes de la liga', -30, 1, true], ['Liga, noche 1', 1, 60, true], ['Entre noches', 180, 1, true], ['Liga, noche 2', 361, 60, true], ['Última jornada', 363, 60, true], ['Cuadro listo', 366, 1, true], ['La previa', 0], ['Cuartos', 1], ['Penaltis', 'penaltis'], ['Prensa', 5], ['Semis', 6], ['Finalistas', 10, 60], ['Cara a cara', 11, 26], ['La final', 12], ['La copa', 13], ['Pichichi', 14, 70], ['Mercado con robos', 30, 1], ['Segunda liga', 1082, 60, true], ['Fin de temporada', 1840, 1, true]]

export default function FutbolDemo() {
  const S = useMemo(() => { enEnsayo(); const s = servidorFutbol({ gente: GENTE, ME: ME.id, copa }); if (copa) s.ir(-60, 1, true); return s }, []), [vez, setVez] = useState(copa ? 1 : 0), [saldo, setSaldo] = useState(S.saldo()), [hold, setHold] = useState(null)
  const [cal, setCal] = useState(null), [club, setClub] = useState(false), anuncia = () => S.A.copa().then((p) => setCal(p.cal))
  useEffect(() => { if (copa) anuncia() }, [])
  const reload = useCallback(async () => setSaldo(S.saldo()), [])
  return (
    <div className="app">
      <header className="top"><img src="/logo.svg" alt="" /><span>Ensayo del fútbol</span><span className="who-mini"><Avatar name="Miguel" emoji="💻" size={28} mood="happy" /> Miguel</span></header>
      <main className="cs">
        <div className="panel tr-demo"><p className="hint" style={{ margin: 0 }}>Todo inventado: no se guarda nada y los demás apuestan solos. Elige, apuesta y dale a «¡que empiece ya!» si no quieres esperar.</p></div>
        {copa && <div className="panel"><h3>¿A qué momento vamos?</h3><div className="fl-saltos">{MOMENTOS.map(([n, o, seg, liga]) => <button key={n} className="btn" onClick={() => { setClub(false); if (o === 'anuncio') { S.ir(-60, 1, true); anuncia() } else if (o === 'penaltis') S.aPenaltis(); else S.ir(o, seg, liga); setHold(null); reload(); setVez(vez + 1) }}>{n}</button>)}</div></div>}
        <div className="cs-top"><Titulo text="Casino Piñita" /><Pin n={hold ?? saldo} /></div>
        <Futbol key={vez} A={S.A} me={ME} d={{ gente: GENTE, yo: { saldo } }} reload={reload} setHold={setHold} inicial={null} saltar={S.saltar} enClub={club} />
      </main>
      {anuncio && <Novedades d={{ gente: GENTE }} me={ME} prueba="futbol" onOpen={() => {}} />}
      {cal && <Novedades d={{ gente: GENTE, pinampions: cal }} me={ME} prueba="pinampions" onOpen={() => { setClub(true); setVez(vez + 1) }} onCierra={() => setCal(null)} />}
      <DialogHost />
    </div>
  )
}
