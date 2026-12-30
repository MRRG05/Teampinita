import { useMemo, useState } from 'react'
import { Avatar } from '../caras'
import { setLooks } from '../looks'
import { PREGUNTAS, TOTAL, guardaBorrador } from '../premios'
import { DialogHost } from '../ui'
import EntradaPremios from './EntradaPremios'
import Novedades from './Novedades'
import Premios from './Premios'
import PremiosAdmin from './PremiosAdmin'
import './casino.css'

// Ensayo de los Premios Team Piñita con un servidor de mentira y sin guardar nada: /?premios=1 (y &yo=Mabel)
const NAMES = ['Alvarito', 'Andrea Zapico', 'Antonio', 'Camille', 'Carmen', 'Claudia', 'Cristi', 'Esther', 'Mabel', 'Mario', 'Michel', 'Miguel', 'Pablo', 'Paula']
const GENTE = NAMES.map((name, i) => ({ id: i + 1, name, emoji: '🎄' })), HASTA = '2027-01-05T21:00:00+01:00'
const falsa = (p, quien) => ({ ...(p.voto ? { a: ((quien * 5 + p.n * (1 + (quien % 3))) % 14) + 1 } : {}), ...(p.ops ? { o: (quien * 5) % p.ops.length } : {}), ...(p.t ? { t: p.t.map(([et]) => `Respuesta de prueba de ${NAMES[quien - 1]}${et && !p.voto ? ` (${et.toLowerCase()})` : ''}`) } : {}) })
const CASOS = [['cero', 'Desde el principio', 0], ['casi', 'Falta la última', TOTAL - 1]]

function servidor(me, van) {
  let fin = false
  const resp = Object.fromEntries(PREGUNTAS.slice(0, van).map((p) => [p.n, falsa(p, me.id)]))
  const x = () => ({ on: true, fin, hasta: HASTA })
  return {
    premios: async () => ({ ...x(), hechas: Object.keys(resp).length }),
    premiosVer: async () => ({ ...x(), pinitas: 100, gente: GENTE.filter((g) => g.id !== me.id), resp: { ...resp } }),
    premiosGuardar: async (q, r) => { resp[q] = r; return { hechas: Object.keys(resp).length } },
    premiosEntregar: async () => { const nuevo = !fin; fin = true; return { nuevo, pinitas: nuevo ? 100 : 0 } },
    wear: async (k, item) => { puesto[k] = item; setLooks({ [me.name]: { ...puesto } }) },
    adminPremios: async () => {
      const gente = GENTE.map((g, i) => ({ ...g, hechas: i < 9 ? TOTAL : i < 12 ? 7 * (i - 8) : 0, fin: i < 9 }))
      return { desde: '2026-12-01T00:00:00+01:00', hasta: HASTA, gente, resp: PREGUNTAS.flatMap((p) => gente.filter((g) => p.n <= g.hechas).map((g) => ({ p: g.id, q: p.n, r: falsa(p, g.id) }))) }
    },
  }
}
let puesto = {}

export default function PremiosDemo({ yo }) {
  const [quien, setQuien] = useState(NAMES.includes(yo) ? yo : 'Miguel'), [caso, setCaso] = useState('cero'), [vez, setVez] = useState(0), [dentro, setDentro] = useState('hoy'), [anuncio, setAnuncio] = useState(false)
  const me = { ...GENTE.find((g) => g.name === quien), is_admin: quien === 'Miguel' }
  const yoE = useMemo(() => ({ ...me, id: 'ensayo' }), [quien])
  const A = useMemo(() => { puesto = {}; setLooks({}); guardaBorrador('ensayo', {}); return servidor(me, CASOS.find(([k]) => k === caso)[2]) }, [quien, caso, vez])
  const pon = (k) => { setCaso(k); setVez((v) => v + 1); setDentro('premios') }
  return (
    <div className="app">
      <header className="top"><img src="/logo.svg" alt="" /><span>Team Piñita</span><span className="who-mini"><Avatar name={quien} emoji="🎄" size={28} mood="happy" /> {quien}</span></header>
      <main>
        {dentro === 'premios' ? <Premios key={`${quien}${caso}${vez}`} A={A} me={yoE} onClose={() => setDentro('hoy')} /> : <>
          <EntradaPremios key={`${quien}${caso}${vez}`} A={A} onOpen={() => setDentro('premios')} />
          <div className="panel">
            <h3>Ensayo de los premios</h3>
            <p>No se guarda nada. Arriba está la tarjeta que saldría en «Hoy».</p>
            <div className="col">
              {CASOS.map(([k, t]) => <button key={k} className="btn big" onClick={() => pon(k)}>{t}</button>)}
              <button className="btn big" onClick={() => setAnuncio(true)}>Ver el anuncio</button>
              <button className="btn big" aria-pressed={dentro === 'admin'} onClick={() => setDentro(dentro === 'admin' ? 'hoy' : 'admin')}>Lo que ve Miguel en Admin</button>
            </div>
            <label>Verlo como</label>
            <select value={quien} onChange={(e) => setQuien(e.target.value)}>{NAMES.map((x) => <option key={x}>{x}</option>)}</select>
          </div>
          {dentro === 'admin' && <PremiosAdmin A={A} />}
        </>}
      </main>
      <DialogHost />
      {anuncio && <Novedades d={{}} me={yoE} prueba="premios" onOpen={(ir) => { setAnuncio(false); if (ir) setDentro('premios') }} />}
    </div>
  )
}
