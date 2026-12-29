import { useMemo, useState } from 'react'
import { DialogHost } from '../ui'
import { FranjaInocente, Inocente, PegadoInocente, useInocente } from '../inocente'
import { busca } from './MuroDemo'
import { Anuncio } from './Inocente'
import Ranking from './Ranking'

// Ensayo de la inocentada con una liga inventada: /?inocente=1 (y &yo=Mabel). No lee ni guarda nada.
const { b } = busca('igual', 1)
const L = b.ranking
export default function InocenteDemo({ yo }) {
  const [quien, setQuien] = useState(yo || 'Miguel')
  const [n, setN] = useState(0)
  const uno = new URLSearchParams(location.search).get('ad') // &ad=3: solo ese anuncio, para verlos de uno en uno
  if (uno) return <Anuncio e={{ ads: 0, n: +uno }} me={{ name: '' }} cerrar={() => {}} premium={() => {}} />
  return <Pantalla key={`${quien}${n}`} quien={quien} otra={(q) => { setQuien(q); setN((x) => x + 1) }} />
}
function Pantalla({ quien, otra }) {
  const me = L.find((p) => p.name === quien) || L[5]
  const [tab, setTab] = useState('ranking')
  const A = useMemo(() => ({ ensayo: { visto: 20 }, board: async () => b, live: async () => null, medalStats: async () => [], trophyStats: async () => null, inocente: async () => 99 }), [])
  const i = useInocente(A, me, null, true, tab, true)
  return (
    <div className="app">
      <header className="top"><img src="/logo.svg" alt="" /><span>Team Piñita</span><span className="who-mini">🧪 {me.name}</span></header>
      <main key={tab}>
        <FranjaInocente i={i} tab={tab} />
        {tab === 'hoy' && <div className="panel">
          <h3>Ensayo de la inocentada</h3>
          <p>Cambia de pestaña para que salten anuncios. Aquí van más seguidos que en la app. El «¡Inocente!» les saldrá a todos a las 17:30.</p>
          <div className="col"><button className="btn primary big" onClick={i.descubre}>Ver el final de las 17:30</button><button className="btn big" onClick={() => otra(L[0].name)}>Empezar como el primero ({L[0].name})</button><button className="btn big" onClick={() => otra(L[8].name)}>Empezar como el noveno ({L[8].name})</button></div>
        </div>}
        {tab === 'ranking' && <Ranking A={A} me={me} onGala={() => {}} pausa />}
      </main>
      <nav className="tabs">{[['hoy', '🎮', 'Hoy'], ['ranking', '🏆', 'Ranking']].map(([k, d, l]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}><span>{d}</span>{l}</button>)}</nav>
      <DialogHost />
      <PegadoInocente i={i} tab={tab} />
      <Inocente i={i} me={me} />
    </div>
  )
}
