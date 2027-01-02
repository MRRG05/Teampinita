import { useMemo, useState } from 'react'
import { DialogHost } from '../ui'
import { previa } from '../liga'
import { setLooks } from '../looks'
import Novedades from './Novedades'
import Ranking from './Ranking'
import Wall from './Wall'

// Ensayo del ranking que se mueve y del muro nuevo, con una liga y unos mensajes inventados: /?ranking=1 y /?muro=1. No lee ni guarda nada en la liga.
const NAMES = ['Alvarito', 'Andrea Zapico', 'Antonio', 'Camille', 'Carmen', 'Claudia', 'Cristi', 'Esther', 'Mabel', 'Mario', 'Michel', 'Miguel', 'Pablo', 'Paula']
const ICONS = ['⚡', '💉', '🚒', '🥐', '🏖️', '📣', '👶', '✈️', '💊', '🪖', '📜', '💻', '🧠', '🍎']
const PTS = [30, 20, 15, 12, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1]
const rnd = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296 }
const DIA = 86400000, medio = new Date(); medio.setHours(12, 0, 0, 0)
const dia = (n) => new Date(+medio - n * DIA).toISOString().slice(0, 10)
const hora = (n, h, m = 0) => { const d = new Date(+medio - n * DIA); d.setHours(h, m); return d.toISOString() }

function jornada(R, k) {
  const rows = NAMES.map((name, i) => ({ name, emoji: ICONS[i], played: true, played2: true, a: R(), b: R(), q_pts: 2 * Math.floor(R() * 4) }))
  for (const [f, rk] of [['a', 'rank'], ['b', 'rank2']]) rows.forEach((r) => { r[rk] = 1 + rows.filter((x) => x[f] > r[f]).length })
  rows.forEach((r) => { r.total = PTS[r.rank - 1] + PTS[r.rank2 - 1] + 4 + r.q_pts })
  return { day: dia(k), title: 'Juego del día', title2: 'Juego extra', game_key: 'reflejos', game2_key: 'regalo-express', trivia: [{}, {}, {}], honoree: null, results: rows.sort((x, y) => y.total - x.total) }
}
export function liga(seed) {
  const R = rnd(seed), days = [1, 2, 3].map((k) => jornada(R, k)), hoy = jornada(R, 0), de = (d, n) => d.results.find((r) => r.name === n)
  const orden = (l) => l.sort((x, y) => y.total - x.total || y.wins - x.wins || x.name.localeCompare(y.name, 'es'))
  const gana = (r) => (r.rank === 1) + (r.rank2 === 1)
  const ranking = orden(NAMES.map((name, i) => ({ id: i + 1, name, emoji: ICONS[i], total: days.reduce((a, d) => a + de(d, name).total, 0), wins: days.reduce((a, d) => a + gana(de(d, name)), 0), days_played: 3, right_answers: days.reduce((a, d) => a + de(d, name).q_pts / 2, 0) })))
  const vivo = orden(ranking.map((p) => { const r = de(hoy, p.name); return { ...p, hoy: r.total - r.q_pts, juegos: 2, total: p.total + r.total - r.q_pts, wins: p.wins + gana(r) } }))
  vivo.forEach((p, i) => { p.move = ranking.findIndex((x) => x.name === p.name) - i })
  return { b: { days, ranking, revealed_days: 3, bonuses: [] }, vivo }
}
// Busca una liga en la que me pase lo que se quiere ver
const CASOS = { subo: (d) => d >= 3, bajo: (d) => d <= -3, igual: (d) => d === 0 }
export function busca(caso, desde) {
  for (let s = desde; s < desde + 4000; s++) { const l = liga(s), yo = l.vivo.find((p) => p.name === 'Miguel'); if (CASOS[caso](yo.move) && l.vivo.some((p) => p.move >= 3) && previa(l.b.ranking, l.b.days[0])[0].name !== l.b.ranking[0].name) return { ...l, s } }
  return { ...liga(desde), s: desde }
}
const DE = { 2: 'Mabel', 1: 'Antonio', 0: 'Claudia' } // de quién ha sido cada día del ensayo
const LOOKS = { Mabel: { gorro: 'diamantes', marco: 'ventisca' }, Antonio: { gorro: 'santa' }, Claudia: { corte: 'corte-princesa', pelo: 'pelo-rosa' } }
const CASINO = { gente: NAMES.map((name, i) => ({ id: i + 1, name })), bote: { ult: [{ id: 1, who: 7, n: 1128, at: hora(1, 23, 30) }] }, quien: { res: { day: dia(1), q: 'se coma las uvas antes de tiempo', top: [{ id: 3, n: 6, pos: 1 }] } } }
const FRASE = { past: [{ day: dia(1), text: 'Esta Navidad me voy a poner ____ de churros', answers: [{ name: 'Paula', body: 'como un trullo', votes: 5, place: 1 }] }] }
const conversacion = () => {
  let id = 0
  const m = (at, name, body) => ({ id: ++id, created_at: at, name, emoji: ICONS[NAMES.indexOf(name)], mine: name === 'Miguel', body })
  const ap = (at, name, a) => m(at, name, `🔮 Mi apuesta: el próximo día es de ${a}`)
  return [
    ...[['Pablo', 'Antonio'], ['Mabel', 'Antonio'], ['Miguel', 'Carmen'], ['Mario', 'Antonio'], ['Paula', 'Carmen'], ['Esther', 'Pablo'], ['Cristi', 'Antonio']].map(([n, a], i) => ap(hora(2, 9 + i, 10), n, a)),
    m(hora(2, 20, 15), 'Carmen', 'Me he quedado a un regalo del récord 😭'), m(hora(2, 20, 17), 'Antonio', '🪨 carbón pa ti'),
    ...[['Michel', 'Claudia'], ['Claudia', 'Paula'], ['Andrea Zapico', 'Claudia'], ['Camille', 'Paula'], ['Miguel', 'Claudia']].map(([n, a], i) => ap(hora(1, 10 + i, 20), n, a)),
    m(hora(1, 17, 2), 'Mabel', '¿Alguien ha pasado del nivel 3?'), m(hora(1, 17, 9), 'Pablo', '↩️ Mabel: «¿Alguien ha pasado del nivel 3?»\nYo, y sin gafas 😎'), m(hora(1, 17, 10), 'Miguel', 'Mentira'),
    ...[['Pablo', 'Mario'], ['Esther', 'Paula'], ['Mabel', 'Mario']].map(([n, a], i) => ap(hora(0, 0, 10 + i * 9), n, a)),
    m(hora(0, 0, 40), 'Cristi', 'Buenas noches a todos menos a quien va primero'), m(hora(0, 0, 52), 'Claudia', '¡Qué rabia el último nivel! 😤'),
    m(hora(0, 0, 55), 'Pablo', '[pegatina llora Claudia]'), m(hora(0, 1, 5), 'Mabel', '📊 ¿Quién paga los churros?\n▫️ Quien quede el último\n▫️ Antonio\n▫️ A escote'),
  ]
}

export default function MuroDemo({ inicio, anuncio: conAnuncio = false }) {
  const [anuncio, setAnuncio] = useState(conAnuncio) // /?muro=anuncio: el del día del estreno
  const [tab, setTab] = useState(inicio)
  const [caso, setCaso] = useState('subo')
  const [n, setN] = useState(1)
  const [pique, setPique] = useState(null)
  useState(() => setLooks(LOOKS))
  const L = useMemo(() => busca(caso, n * 5000), [caso, n])
  const [bd] = useState(() => ({ msgs: conversacion(), votos: [['Mabel', 0], ['Pablo', 0], ['Esther', 0], ['Antonio', 2], ['Mario', 1], ['Paula', 1]].map(([name, o]) => ({ m: 24, o, name })), rx: [{ m: 8, e: '😂', name: 'Paula' }, { m: 8, e: '😂', name: 'Mario' }, { m: 14 + 1, e: '😱', name: 'Esther' }] }))
  const A = useMemo(() => { const at = new Date(Date.now() - 300000 - n * 60000).toISOString(); return {
    ensayo: { visto: 20 },
    board: async () => ({ ...L.b, days: L.b.days.map((d, i) => ({ ...d, honoree: DE[i + 1] || null })) }),
    live: async () => ({ state: 'vivo', now: new Date().toISOString(), at, next: new Date(Date.now() + 3 * 3600000).toISOString(), close_at: new Date(Date.now() + 6 * 3600000).toISOString(), games: 2, ranking: L.vivo }),
    today: async () => ({ today: { day: dia(0), honoree: DE[0] } }),
    messages: async () => [...bd.msgs], reactions: async () => [...bd.rx],
    post: async (body) => { bd.msgs.push({ id: bd.msgs.length + 1, created_at: new Date().toISOString(), name: 'Miguel', emoji: '💻', mine: true, body }) },
    react: async (m, e) => { bd.rx = [...bd.rx.filter((r) => !(r.m === m && r.mine)), ...(e ? [{ m, e, name: 'Miguel', mine: true }] : [])] },
    pollVotes: async () => [...bd.votos], frase: async () => FRASE,
    votePoll: async (m, o) => { bd.votos = [...bd.votos.filter((v) => !(v.m === m && v.mine)), ...(o == null ? [] : [{ m, o, name: 'Miguel', mine: true }])] },
    medalStats: async () => [], trophyStats: async () => null,
  } }, [L])
  const ver = (c) => { setCaso(c); setN((x) => x + 1); setTab('ranking'); scrollTo(0, 0) }
  return (
    <div className="app">
      <header className="top"><img src="/logo.svg" alt="" /><span>Team Piñita</span><span className="who-mini">🧪 Ensayo</span></header>
      <main key={`${tab}${tab === 'ranking' ? n : ''}`}>
        {tab === 'ranking' && <div className="tr-tabs">{[['subo', 'Subo yo'], ['bajo', 'Bajo yo'], ['igual', 'Suben otros']].map(([k, l]) => <button key={k} className={caso === k ? 'on' : ''} onClick={() => ver(k)}>{l}</button>)}</div>}
        {tab === 'ranking' ? <Ranking A={A} me={{ id: 12, name: 'Miguel' }} onGala={() => {}} goWall={(t) => { setPique(t); setTab('muro') }} /> : <Wall A={A} casino={CASINO} me={{ id: 12, name: 'Miguel' }} pique={pique} onPique={() => setPique(null)} goRanking={() => setTab('ranking')} />}
      </main>
      <nav className="tabs">{[['ranking', '🏆', 'Ranking'], ['muro', '💬', 'Muro']].map(([k, i, l]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}><span>{i}</span>{l}</button>)}</nav>
      {anuncio && <Novedades d={CASINO} me={{ id: 12, name: 'Miguel' }} prueba="muro" onOpen={() => setAnuncio(false)} />}
      <DialogHost />
    </div>
  )
}
