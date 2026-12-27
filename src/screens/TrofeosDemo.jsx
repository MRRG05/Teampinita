import { useMemo, useState } from 'react'
import { DialogHost, notify } from '../ui'
import { trophies } from '../trofeos'
import { AvisoTrofeos, Entrega, TrofeosHoy } from './Trofeos'
import Ranking from './Ranking'
import Me from './Me'

// Ensayo de los trofeos con una liga inventada: /?trofeos=1 (no lee ni guarda nada). Los homenajeados van en orden alfabético.
const NAMES = ['Alvarito', 'Andrea Zapico', 'Antonio', 'Camille', 'Carmen', 'Claudia', 'Cristi', 'Esther', 'Mabel', 'Mario', 'Michel', 'Miguel', 'Pablo', 'Paula']
const ICONS = ['⚡', '💉', '🚒', '🥐', '🏖️', '📣', '👶', '✈️', '💊', '🪖', '📜', '💻', '🧠', '🍎']
const PTS = [30, 20, 15, 12, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1], DAYS = 11
const rnd = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296 }
function liga(nights) {
  const R = rnd(2027), skill = NAMES.map(() => 0.35 + R() * 0.5), habit = NAMES.map((n) => (n === 'Miguel' ? 1 : 0.72 + R() * 0.28))
  const days = [], st = { days: [], over: nights === DAYS, players: NAMES.map((name) => ({ name, days: [], wrote: 0, likes: 0, bets: 0, bj: name === 'Pablo' ? 997 : 0, wear: null })) }
  for (let i = 0; i < nights; i++) {
    const day = new Date(Date.UTC(2026, 11, 23 + i)).toISOString().slice(0, 10), two = i < 9
    st.days.push({ d: day, ok: true, two, nq: 3 })
    const rows = NAMES.map((name, k) => {
      const on = R() < habit[k], on2 = on && two && R() < 0.93, q = on ? [0, 1, 2].filter(() => R() < skill[k]).length : 0
      const best = on ? Math.round(400 + 1800 * skill[k] * (0.55 + R() * 0.6)) : null, best2 = on2 ? Math.round(300 + 2500 * skill[k] * (0.5 + R() * 0.7)) : null
      const hour = [0.1, 7.5, 13, 16, 19, 21.7, 22.5, 23.7][Math.floor(R() * 8)]
      const p = st.players[k]
      if (on) p.days.push({ d: day, g1: true, g2: on2, n: 3, t: [Math.round(hour * 3600)], up: (R() < 0.5) + (on2 && R() < 0.5) })
      if (R() < 0.6) p.wrote++; p.likes += Math.floor(R() * 4); if (i && R() < 0.3) p.bets++
      return { name, emoji: ICONS[k], played: on, played2: on2, best, best2, q_pts: q * 2, answered: on, correct: q > 0 }
    })
    for (const [pl, b, rk] of [['played', 'best', 'rank'], ['played2', 'best2', 'rank2']]) rows.forEach((r) => { r[rk] = r[pl] ? 1 + rows.filter((x) => x[pl] && x[b] > r[b]).length : null })
    rows.forEach((r) => { r.total = r.q_pts + (r.played ? PTS[r.rank - 1] + 2 : 0) + (r.played2 ? PTS[r.rank2 - 1] + 2 : 0) })
    days.unshift({ day, title: `Juego ${i + 1}`, title2: two ? `Juego extra ${i + 1}` : null, honoree: `${NAMES[i]}${NAMES[i + DAYS] ? ` y ${NAMES[i + DAYS]}` : ''}`, game_key: 'reflejos', game2_key: two ? 'regalo-express' : null, trivia: [{}, {}, {}], results: rows.sort((x, y) => y.total - x.total) })
  }
  const sum = (n, f) => days.reduce((a, d) => a + f(d.results.find((r) => r.name === n)), 0)
  const ranking = NAMES.map((name, k) => ({ id: k + 1, name, emoji: ICONS[k], total: sum(name, (r) => r.total), wins: sum(name, (r) => (r.rank === 1) + (r.rank2 === 1)), days_played: sum(name, (r) => +r.played), right_answers: sum(name, (r) => r.q_pts / 2) })).sort((x, y) => y.total - x.total || y.wins - x.wins)
  return { b: { days, ranking, revealed_days: nights, bonuses: [] }, st }
}
const medalStats = (st) => st.players.map((p) => { const t = p.days.flatMap((d) => d.t); return { name: p.name, first: t.length ? Math.min(...t) : null, last: t.length ? Math.max(...t) : null, quit: 0, up: null, msgs: p.wrote * 2, likes: p.likes } })

export default function TrofeosDemo() {
  const [n, setN] = useState(4)
  const [who, setWho] = useState('Miguel')
  const [tab, setTab] = useState('yo')
  const [wear, setWear] = useState({})
  const [entrega, setEntrega] = useState(null)
  const { b, st } = useMemo(() => liga(n), [n])
  const all = useMemo(() => trophies(b, { ...st, players: st.players.map((p) => ({ ...p, wear: wear[p.name] || (p.name === who ? null : ['racha', 'muro', 'podio', 'sabe'][p.name.length % 4]) })) }), [b, st, wear, who])
  const A = useMemo(() => ({ visto: () => null, live: async () => null, board: async () => b, medalStats: async () => medalStats(st), wearTrophy: async () => {}, post: async () => { throw new Error('Esto es un ensayo: no se publica nada.') }, setProfile: async () => {} }), [b, st])
  const me = { id: NAMES.indexOf(who) + 1, name: who, emoji: ICONS[NAMES.indexOf(who)], pin: '0000' }
  const d = all[who], got = d.list.filter((t) => t.tier).sort((x, y) => x.tier - y.tier)
  return (
    <div className="app">
      <header className="top"><img src="/logo.svg" alt="" /><span>Ensayo de trofeos</span></header>
      <main>
        <div className="panel tr-demo">
          <p className="hint" style={{ marginTop: 0 }}>Liga inventada: aquí no se lee ni se guarda nada.</p>
          <div className="row"><b>Noche</b>{[1, 4, 8, DAYS].map((x) => <button key={x} className={`chip ${n === x ? 'sel' : ''}`} onClick={() => setN(x)}>{x === DAYS ? 'Final' : x}</button>)}</div>
          <div className="row"><b>Soy</b><select value={who} onChange={(e) => setWho(e.target.value)}>{NAMES.map((x) => <option key={x}>{x}</option>)}</select></div>
        </div>
        {got.length > 0 && <AvisoTrofeos list={got.slice(-Math.min(6, got.length))} onOpen={() => setEntrega(got.slice(-6).reverse())} />}
        <TrofeosHoy d={d} onOpen={() => setTab('yo')} />
        <div key={`${tab}${n}${who}`}>
          {tab === 'yo' && <Me A={A} me={me} setMe={() => {}} logout={() => notify('En el ensayo no hay sesión.')} trofeos={all} onWear={(id) => setWear({ ...wear, [who]: id })} />}
          {tab === 'ranking' && <Ranking A={A} me={me} trofeos={all} onGala={() => notify('La gala se ve en /?gala=1')} />}
        </div>
      </main>
      <nav className="tabs">{[['ranking', '🏆', 'Ranking'], ['yo', '🏅', 'Yo']].map(([k, i, l]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => { setTab(k); scrollTo(0, 0) }}><span>{i}</span>{l}</button>)}</nav>
      {entrega && <Entrega A={A} list={entrega} onClose={() => { setEntrega(null); setTab('yo') }} />}
      <DialogHost />
    </div>
  )
}
