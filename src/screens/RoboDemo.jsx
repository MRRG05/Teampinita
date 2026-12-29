import { useMemo, useState } from 'react'
import { DialogHost } from '../ui'
import { Robo, RoboHoy, useRobo } from '../robo'
import './casino.css'

// Ensayo del robo con piñitas inventadas y sin guardar nada: /?robo=1 (y &yo=Mabel)
const ROBOS = [200, 100, 100, 100], GENTE = 14, DEJA = 50
const NAMES = ['Miguel', 'Alvarito', 'Andrea', 'Antonio', 'Camille', 'Carmen', 'Claudia', 'Cristi', 'Esther', 'Mabel', 'Mario', 'Michel', 'Pablo', 'Paula']
const CASOS = [['normal', 'Con 1.840 piñitas', 1840], ['pobre', 'Con 180 piñitas', 180]]
const cuentas = (saldo, hasta) => { let s = saldo; return ROBOS.slice(0, hasta).map((x, i) => { const n = Math.max(0, Math.min(x, s - DEJA)), g = { g: i + 1, n, antes: s }; s -= n; return g }) }

export default function RoboDemo({ yo }) {
  const [quien, setQuien] = useState(NAMES.includes(yo) ? yo : 'Miguel'), [caso, setCaso] = useState('normal'), [dia, setDia] = useState(0), [vez, setVez] = useState(0), [salto, setSalto] = useState(false)
  const pon = (d, s = false) => { setSalto(s); setDia(d); setVez((x) => x + 1) }
  return <Pantalla key={`${quien}${caso}${vez}`} {...{ quien, setQuien, caso, setCaso, dia, pon, salto }} />
}
function Pantalla({ quien, setQuien, caso, setCaso, dia, pon, salto }) {
  const me = { id: 'ensayo', name: quien, emoji: '🎄' }, saldo = CASOS.find(([k]) => k === caso)[2]
  const A = useMemo(() => ({ robo: async () => {
    const golpes = cuentas(saldo, dia)
    return { on: dia > 0, total: ROBOS.slice(0, dia).reduce((a, n) => a + n, 0) * (GENTE - 1) + golpes.reduce((a, x) => a + x.n, 0), golpes }
  } }), [])
  const r = useRobo(A, me, true, 'hoy', { visto: salto ? 0 : dia - 1 })
  return (
    <div className="app">
      <header className="top"><img src="/logo.svg" alt="" /><span>Team Piñita</span><span className="who-mini">🧪 {me.name}</span></header>
      <main>
        <RoboHoy r={r} />
        <div className="panel">
          <h3>Ensayo del robo de piñitas</h3>
          <p>Todo es inventado: no se guarda nada ni se le quita nada a nadie. Toca un día para ver lo que saldría al abrir la app.</p>
          <div className="col">
            {ROBOS.map((n, i) => <button key={i} className={`btn big ${dia === i + 1 && !salto ? 'primary' : ''}`} onClick={() => pon(i + 1)}>Día {i + 1}: roba {n}</button>)}
            <button className={`btn big ${salto ? 'primary' : ''}`} onClick={() => pon(3, true)}>Entro el día 3 sin haber visto los otros</button>
          </div>
        </div>
        <div className="panel">
          <h3>Verlo como</h3>
          <div className="col">
            <select value={quien} onChange={(e) => setQuien(e.target.value)} aria-label="Persona">{NAMES.map((x) => <option key={x}>{x}</option>)}</select>
            {CASOS.map(([k, t]) => <button key={k} className={`btn ${caso === k ? 'primary' : ''}`} onClick={() => setCaso(k)}>{t}</button>)}
          </div>
        </div>
      </main>
      <DialogHost />
      <Robo r={r} me={me} />
    </div>
  )
}
