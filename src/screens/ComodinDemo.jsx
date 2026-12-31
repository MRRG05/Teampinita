import { useMemo, useState } from 'react'
import { Avatar } from '../caras'
import { servidorComodin } from '../comodinDemo'
import { DialogHost, notify, usePlayingNow } from '../ui'
import Comodin from './Comodin'
import EntradaComodin from './EntradaComodin'
import Novedades from './Novedades'
import './casino.css'

// Ensayo del comodín con marcas inventadas y sin guardar nada: /?comodin=1. Los juegos son los de verdad
const ME = { id: 'ensayo', name: 'Miguel', emoji: '🎄' }
const CASOS = [['falta', 'Me falta un juego', { falta: true, saldo: 6200 }], ['todo', 'Lo he jugado todo', { falta: false, saldo: 6200 }], ['pobre', 'No me llegan las piñitas', { falta: false, saldo: 380 }]]

export default function ComodinDemo() {
  const [caso, setCaso] = useState('falta'), [n, setN] = useState(0), [dentro, setDentro] = useState(true), [anuncio, setAnuncio] = useState(false)
  const A = useMemo(() => servidorComodin(CASOS.find(([k]) => k === caso)[2]), [caso, n])
  const [vez, setVez] = useState(0), jugando = usePlayingNow()
  const pon = (k) => { setCaso(k); setN((x) => x + 1); setDentro(true) }
  const gala = () => {
    A.gala(); setVez((x) => x + 1)
    const l = A.enRanking()
    notify(l.length ? `Ya ha pasado la gala. En el ranking, abajo, todos verían: ${l.map((c) => `🃏 Miguel: +${c.sumado} · ${c.recupera ? 'recupera' : 'mejora'} ${c.title}`).join(' y ')}.` : 'Todavía no has ganado puntos con ningún comodín.')
  }
  return (
    <div className="app">
      <header className="top"><img src="/logo.svg" alt="" /><span>Ensayo del comodín</span><span className="who-mini"><Avatar name={ME.name} size={28} mood="happy" /> {ME.name}</span></header>
      <main>
        {!jugando && <div className="panel">
          <h3>¿Qué quieres probar?</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>{CASOS.map(([k, t]) => <button key={k} className={`btn opt ${caso === k ? 'chosen' : ''}`} style={{ margin: 0, padding: '10px 6px', textAlign: 'center', fontSize: 14, lineHeight: 1.2 }} aria-pressed={caso === k} onClick={() => pon(k)}>{t}</button>)}</div>
          <div className="row" style={{ marginTop: 10 }}><button className="btn small" onClick={gala}>🎬 Pasar la gala</button><button className="btn small" onClick={() => setAnuncio(true)}>📣 Ver el anuncio</button></div>
          <p className="hint">Los puestos son inventados y no se guarda nada. Dentro de un juego, «Acabar ya» lo termina con una marca buena.</p>
        </div>}
        {dentro ? <Comodin key={`${caso}${n}${vez}`} A={A} me={ME} onClose={() => setDentro(false)} goSalon={() => setDentro(false)} />
          : <><EntradaComodin key={vez} A={A} onOpen={() => setDentro(true)} /><p style={{ color: '#fff', textAlign: 'center' }}>Este cartel saldría en el Salón y, más pequeño, en «Hoy».</p></>}
      </main>
      {anuncio && <Novedades d={{}} me={ME} prueba="comodin-mas" onOpen={() => setAnuncio(false)} />}
      <DialogHost />
    </div>
  )
}
