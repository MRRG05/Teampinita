import { useCallback, useMemo, useState } from 'react'
import { Avatar } from '../caras'
import { enEnsayo } from '../casino'
import { Titulo } from '../games/portada'
import { pinballDemo } from '../pinball/demo'
import { JEFE, TRAGA } from '../pinball/mesa'
import { DialogHost } from '../ui'
import { Pin } from './CasinoHoy'
import Pinball from './Pinball'
import './casino.css'

// Ensayo de Piñaball sin guardar nada: /?pinball=1. Las marcas del grupo y las piñitas son inventadas.
const NAMES = ['Alvarito', 'Andrea Zapico', 'Antonio', 'Camille', 'Carmen', 'Claudia', 'Cristi', 'Esther', 'Mabel', 'Mario', 'Michel', 'Miguel', 'Pablo', 'Paula']
const ICONS = ['⚡', '💉', '🚒', '🥐', '🏖️', '📣', '👶', '✈️', '💊', '🪖', '📜', '💻', '🧠', '🍎']
const GENTE = NAMES.map((name, i) => ({ id: i + 1, name, emoji: ICONS[i] })), ME = GENTE[11]

// Para enseñarlo todo sin tener que jugar bien. Solo en el ensayo
const suelta = (m) => m.bolas.find((b) => !b.auto && b.hoyo == null && b.rail == null && !b.noria && b.golpe == null)
const TRUCOS = [
  ['Tres bolas', (m) => m.masBolas(2)],
  ['Sale «???»', (m) => { m.letras = m.letras.map(() => false); m.malo = { vidas: JEFE.vidas, t: 0, x: JEFE.x, daño: 0 }; m.avisa('malo', { n: m.suma(3000) }) }],
  ['Minijuego', (m) => { const b = suelta(m); if (!b || m.multi) return; Object.assign(b, { muelle: false, hoyo: 2.3, x: TRAGA.x, y: TRAGA.y - 26, vx: 0, vy: 0, gira: true }); m.premio = 'video'; m.avisa('tragaperras', { k: 'video' }) }],
  ['El barco', (m) => { m.malo = null; m.letras = m.letras.map(() => true); m.sigBarco = 0; const b = suelta(m); if (b?.muelle) Object.assign(b, { muelle: false, x: 196, y: 240, vx: 60, vy: 0 }) }],
  ['Noche de Feria', (m) => { m.feria = 25; m.avisa('feria', { n: m.suma(6000) }) }],
  ['A la Feria', (m) => { const b = suelta(m); if (b) { Object.assign(b, { muelle: false, via: 'petardo', rail: 1, u: 760 }); m.avisa('petardo', { n: m.suma(1500), x: 60, y: 230 }) } }],
  ['Bola extra', (m) => { m.extra++; m.avisa('extra') }],
  ['Foto de grupo', (m) => { m.avisa('foto', { n: m.suma(40000) }); m.masBolas(2) }],
]

export default function PinballDemo() {
  const S = useMemo(() => {
    enEnsayo()
    let saldo = 500
    return { saldo: () => saldo, A: pinballDemo({ ME: ME.id, saldo: () => saldo, mover: (n) => { saldo += n } }) }
  }, [])
  const [saldo, setSaldo] = useState(S.saldo()), reload = useCallback(async () => setSaldo(S.saldo()), [])
  return (
    <div className="app">
      <header className="top"><span>Ensayo del pinball</span><span className="who-mini"><Avatar name="Miguel" emoji="💻" size={28} mood="happy" /> Miguel</span></header>
      <main className="cs">
        <div className="panel tr-demo"><p className="hint" style={{ margin: 0 }}>Todo inventado: las piñitas, el bote y las marcas de los demás. No se guarda nada; al recargar, empieza de cero. Dentro de la partida, el botón «Atajos» enseña cada cosa sin tener que conseguirla.</p></div>
        <div className="cs-top"><Titulo text="Casino Piñita" /><Pin n={saldo} /></div>
        <Pinball A={S.A} me={ME} d={{ gente: GENTE, yo: { saldo } }} reload={reload} trucos={TRUCOS} />
      </main>
      <DialogHost />
    </div>
  )
}
