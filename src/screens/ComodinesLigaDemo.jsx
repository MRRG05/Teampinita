import { useMemo, useState } from 'react'
import { efecto } from '../liga'
import { DialogHost } from '../ui'
import Gala from './Gala'
import { liga } from './MuroDemo'
import Ranking from './Ranking'

// Ensayo de cómo se ven los comodines en la gala y en el ranking, con una liga inventada: /?comodin=liga. No lee ni guarda nada
const ME = { id: 12, name: 'Miguel' }
const HOY = [['Carmen', 14, 'Defensa del Polo Norte'], ['Carmen', 8, 'Salvar a los renos del fuego'], ['Michel', 24, 'Regalo Express'], ['Esther', 6, 'Palabras de amor'], ['Mario', 0, 'Santa Bros']]
const AYER = [['Cristi', 25, 'Regalo Express'], ['Paula', 8, 'Dosis perfecta']]
const PENDIENTES = ['Miguel', 'Paula']

function datos() {
  for (let s = 1; ; s++) { // una liga en la que alguien suba con el comodín y alguien no
    const { b } = liga(s), pon = (n, k) => { const p = b.ranking.find((x) => x.name === n); p.total += k }
    for (const [n, k] of [...HOY, ...AYER]) pon(n, k)
    b.ranking.sort((x, y) => y.total - x.total || y.wins - x.wins || x.name.localeCompare(y.name, 'es'))
    const e = (n, k) => { const x = efecto(b.ranking, n, k); return x.de - x.a }
    if (s < 4000 && !(e('Carmen', 22) >= 3 && e('Michel', 24) === 0 && e('Esther', 6) === 1 && b.ranking[0].name !== 'Carmen')) continue
    const c = (l, gala) => l.map(([name, pts, title]) => ({ name, pts, title, gala }))
    const todos = [...c(HOY, b.days[0].day), ...c(AYER, b.days[1].day), ...PENDIENTES.map((name) => ({ name, gala: null }))]
    return { b: { ...b, comodines: todos.filter((x) => x.pts).map((x) => ({ ...x, points: x.pts, day: b.days[2].day })) }, todos }
  }
}

export default function ComodinesLigaDemo() {
  const { b, todos } = useMemo(datos, []), [ver, setVer] = useState('ranking')
  const A = useMemo(() => ({
    ensayo: { visto: 20 }, board: async () => b, live: async () => ({ state: 'espera', now: new Date().toISOString(), next: null }), comodin: async () => ({ on: true, todos, max: 4 }),
    frase: async () => null, medalStats: async () => [], trophyStats: async () => null,
  }), [])
  return (
    <div className="app">
      <header className="top"><img src="/logo.svg" alt="" /><span>Team Piñita</span><span className="who-mini">🧪 Ensayo</span></header>
      <main>
        <div className="panel"><p style={{ marginTop: 0 }}>La liga y los puntos de este ensayo son inventados.</p><button className="btn primary" onClick={() => setVer('gala')}>🎬 Ver la gala con comodines</button></div>
        <Ranking A={A} me={ME} pausa onGala={() => setVer('gala')} />
      </main>
      {ver === 'gala' && <Gala A={A} b={b} me={ME} onClose={() => setVer('ranking')} />}
      <DialogHost />
    </div>
  )
}
