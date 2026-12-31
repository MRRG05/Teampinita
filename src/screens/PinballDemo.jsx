import { useCallback, useMemo, useState } from 'react'
import { Avatar } from '../caras'
import { enEnsayo } from '../casino'
import { Titulo } from '../games/portada'
import { AL_BOTE, cobro } from '../pinball/premios'
import { DialogHost } from '../ui'
import { Pin } from './CasinoHoy'
import Pinball from './Pinball'
import './casino.css'

// Ensayo de Piñaball sin guardar nada: /?pinball=1. Las marcas del grupo y las piñitas son inventadas.
const NAMES = ['Alvarito', 'Andrea Zapico', 'Antonio', 'Camille', 'Carmen', 'Claudia', 'Cristi', 'Esther', 'Mabel', 'Mario', 'Michel', 'Miguel', 'Pablo', 'Paula']
const ICONS = ['⚡', '💉', '🚒', '🥐', '🏖️', '📣', '👶', '✈️', '💊', '🪖', '📜', '💻', '🧠', '🍎']
const GENTE = NAMES.map((name, i) => ({ id: i + 1, name, emoji: ICONS[i] })), ME = GENTE[11]

export default function PinballDemo() {
  const S = useMemo(() => {
    enEnsayo()
    let saldo = 500, hoy = 0, bote = 64, mejor = 0, id = 0
    const partidas = new Map(), otras = [[9, 214300], [13, 158900], [6, 97450], [3, 61200]]
    return {
      saldo: () => saldo,
      A: {
        pinball: async () => ({ hoy, bote: Math.floor(bote), mejor, rank: [...otras.map(([i, puntos]) => ({ id: i, puntos })), ...(mejor ? [{ id: ME.id, puntos: mejor }] : [])].sort((a, b) => b.puntos - a.puntos) }),
        pinballEmpieza: async (stake) => { if (stake > saldo) throw new Error('No te llegan las piñitas'); saldo -= stake; hoy++; bote += stake * AL_BOTE; partidas.set(++id, stake); return { id } },
        pinballAcaba: async (k, puntos) => { const stake = partidas.get(k); if (!stake) return; partidas.delete(k); mejor = Math.max(mejor, puntos); saldo += cobro(puntos, stake) },
      },
    }
  }, [])
  const [saldo, setSaldo] = useState(S.saldo()), reload = useCallback(async () => setSaldo(S.saldo()), [])
  return (
    <div className="app">
      <header className="top"><span>Ensayo del pinball</span><span className="who-mini"><Avatar name="Miguel" emoji="💻" size={28} mood="happy" /> Miguel</span></header>
      <main className="cs">
        <div className="panel tr-demo"><p className="hint" style={{ margin: 0 }}>Todo inventado: las piñitas, el bote y las marcas de los demás. No se guarda nada; al recargar, empieza de cero.</p></div>
        <div className="cs-top"><Titulo text="Casino Piñita" /><Pin n={saldo} /></div>
        <Pinball A={S.A} me={ME} d={{ gente: GENTE, yo: { saldo } }} reload={reload} />
      </main>
      <DialogHost />
    </div>
  )
}
