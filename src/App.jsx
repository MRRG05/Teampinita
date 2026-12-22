import { Suspense, useEffect, useMemo, useState } from 'react'
import { api, authed, loadSession, saveSession } from './api'
import { DialogHost, usePlayingNow } from './ui'
import { Hackeo, useHackeo } from './hackeo'
import { Avatar } from './caras'
import { dayPodium, leaguePodium } from './liga'
import Login from './screens/Login'
import Today, { pendingToday } from './screens/Today'
import { DayCoverFull } from './screens/Portada'
import { Ensayo } from './screens/Candado'
import Welcome from './screens/Welcome'
import Ranking from './screens/Ranking'
import History from './screens/History'
import Wall from './screens/Wall'
import Me from './screens/Me'
import Gala from './screens/Gala'
import Admin from './screens/Admin'
import Arcade from './screens/Arcade'
import { GAMES, STUDENT_GAMES } from './games'

const TABS = [
  ['hoy', '🎮', 'Hoy'],
  ['ranking', '🏆', 'Ranking'],
  ['salon', '🕹️', 'Salón'],
  ['historico', '📜', 'Histórico'],
  ['muro', '💬', 'Muro'],
  ['yo', '🙂', 'Yo'],
]

function Demo({ k }) {
  const G = GAMES[k] || STUDENT_GAMES[k]
  const [score, setScore] = useState(null)
  const [seed, setSeed] = useState(() => Math.floor(Math.random() * 1e9))
  if (!G) return null
  if (score != null) return (
    <div className="login"><h1>{Math.round(score)} puntos</h1><p className="sub">Modo demo: no se guarda nada.</p>
      <button className="btn primary big" onClick={() => { setScore(null); setSeed(Math.floor(Math.random() * 1e9)) }}>Otra vez</button>
      {loadSession() && <button className="btn big" style={{ marginTop: 10 }} onClick={() => { location.href = '/?tab=admin' }}>⬅️ Volver a la app</button>}</div>
  )
  let theme = {}
  try { theme = JSON.parse(new URLSearchParams(location.search).get('theme') || '{}') } catch {}
  return <div className="playing"><div className="playing-bar">🧪 Demo · {G.name}{loadSession() && <a href="/?tab=admin" style={{ marginLeft: 10, color: 'inherit' }}>✕</a>}</div><Suspense fallback={<div className="loading">Cargando juego…</div>}><G.C key={seed} seed={seed} theme={theme} onFinish={setScore} /></Suspense></div>
}

// Ver la portada de un día sin esperar a que llegue: /?portada=memoria&de=Mabel&juego=La botica de Mabel
function CoverDemo({ k, q }) {
  return <DayCoverFull today={{ day: q.get('dia') || '2026-12-24', counts: true, game_key: k, honoree: q.get('de'), title: q.get('juego') }} me={{ name: q.get('yo') }} G={GAMES[k]} onClose={() => { location.href = '/' }} />
}

// Ensayo de la gala con puntos inventados: /?gala=1 (y &final=1 para la del último día)
function GalaDemo({ final }) {
  const [b] = useState(() => {
    const names = ['Claudia', 'Mario', 'Esther', 'Miguel', 'Mabel', 'Pablo', 'Andrea Zapico', 'Antonio', 'Camille', 'Alvarito', 'Paula', 'Michel', 'Cristi', 'Carmen']
    const results = names.map((name, i) => ({ name, emoji: '🎄', played: true, played2: true, rank: i + 1, rank2: ((i + 3) % 14) + 1, q_pts: i % 4 === 0 ? 6 : 2, total: 62 - i * 4 }))
    const ranking = names.map((name, i) => ({ id: i, name, emoji: '🎄', total: 128 - ((i * 5) % 14) * 7, wins: 0 })).sort((x, y) => y.total - x.total)
    const day = { day: '2026-12-23', title: 'Salvar a los renos del fuego', title2: '¡Regalo o Carbón!', game_key: 'bombero', game2_key: 'regalo-o-carbon', trivia: [{}, {}, {}], results }
    return { days: [day], ranking, revealed_days: 1, bonuses: [] }
  })
  return <Gala b={b} me={{ name: 'Miguel' }} final={final} onClose={() => { location.href = '/' }} />
}

// Ensayo del hackeo sobre un "Hoy" inventado: /?hackeo=1&yo=Mabel&dia=2026-12-28 (y &pista=… para probar otra)
function HackDemo({ q }) {
  const me = { name: q.get('yo') || 'Miguel', emoji: '🎄' }, day = q.get('dia') || '2026-12-28', pista = q.get('pista') || undefined
  const [hack, setHack] = useState(null)
  const [A] = useState(() => {
    const no = () => Promise.reject(new Error('Esto es un ensayo: aquí no se juega ni se guarda nada.'))
    const status = ['Mabel', 'Antonio', 'Claudia', 'Pablo', 'Esther', 'Mario'].map((name, i) => ({ name, emoji: '🎄', played: i % 2 === 0 }))
    const today = { day, counts: true, game_key: 'psico', honoree: 'Pablo', title: 'El psicotécnico de Pablo', reveal_at: new Date(Date.now() + 7 * 3600000).toISOString(), theme: { hack: { pista, ensayo: true } } }
    return {
      today: async () => ({ today, my_attempts: [], trivia: [], my_answers: {}, status }),
      teaser: async () => ({ now: new Date().toISOString(), next: null }),
      start: no, answer: no, savePush: no,
      finish: () => Promise.reject(new Error('Error de conexión')), // así, si este móvil tiene un resultado real pendiente de enviar, no se pierde
    }
  })
  useEffect(() => { const t = setTimeout(() => setHack({ day, pista }), 3500); return () => clearTimeout(t) }, [])
  return (
    <div className="app">
      <header className="top"><img src="/logo.svg" alt="" /><span>Team Piñita</span><span className="who-mini"><Avatar name={me.name} emoji={me.emoji} size={28} mood="happy" /> {me.name}</span></header>
      <main>
        <button className="btn big" style={{ marginBottom: 12 }} onClick={() => setHack({ day, pista })}>🧪 Ensayo · Repetir el hackeo</button>
        <Today A={A} me={me} ready={false} goWall={() => {}} onHack={setHack} />
      </main>
      <nav className="tabs">{TABS.map(([k, i, l]) => <button key={k} className={k === 'hoy' ? 'on' : ''}><span>{i}</span>{l}</button>)}</nav>
      <DialogHost />
      {hack && <Hackeo {...hack} me={me} onClose={() => setHack(null)} />}
    </div>
  )
}

export default function App() {
  const demo = new URLSearchParams(location.search).get('demo')
  if (demo) return <Demo k={demo} />
  const q = new URLSearchParams(location.search)
  if (q.get('hackeo')) return <HackDemo q={q} />
  if (q.get('gala')) return <GalaDemo final={!!q.get('final')} />
  if (q.get('ensayo')) return <Ensayo k={q.get('ensayo')} q={q} G={GAMES[q.get('ensayo')]} />
  if (q.get('portada')) return <CoverDemo k={q.get('portada')} q={q} />
  return <Main />
}

function Main() {
  const [me, setMeState] = useState(loadSession)
  const [tab, setTab] = useState(() => new URLSearchParams(location.search).get('tab') || 'hoy')
  const A = useMemo(() => me && authed(me), [me?.id, me?.pin])
  const setMe = (m) => { saveSession(m); setMeState(m) }
  const [dots, setDots] = useState({})
  const [welcome, setWelcome] = useState(() => !localStorage.getItem('tp_welcome_done'))

  // Al abrir, refresca los datos de la sesión guardada (icono, si es admin…). Si el PIN ya no vale, a la pantalla de entrada.
  useEffect(() => {
    if (!me) return
    const r = me.tester ? api.secretLogin(me.pin) : api.login(me.name, me.pin)
    r.then(p => { if (p.is_admin !== me.is_admin || p.emoji !== me.emoji || p.name !== me.name) setMe({ ...me, ...p, pin: me.pin }) })
      .catch(e => { if (/incorrecto/i.test(e.message)) setMe(null) })
  }, [me?.id, me?.pin])

  // Gala: al abrir la app (o al pasar la medianoche con ella abierta) si hay una jornada revelada que no se ha visto en este móvil.
  // Espera a que acabe la partida en curso y va antes de la portada del día.
  const playing = usePlayingNow()
  const [day, setDay] = useState(null) // día abierto según el servidor; 'final' si se acabó la liga
  const [galaFor, setGalaFor] = useState(null) // último día para el que ya se ha mirado si toca gala
  const [gala, setGala] = useState(null)
  const showGala = (b, auto) => {
    const final = day === 'final', pod = final ? leaguePodium(b) : dayPodium(b.days[0]), key = final ? 'final' : b.days[0]?.day
    if (!pod.length || (auto && localStorage.getItem('tp_gala_seen') === key)) return
    localStorage.setItem('tp_gala_seen', key); setGala({ b, final })
  }
  useEffect(() => {
    if (!A || !day || playing || (welcome && !me.tester) || galaFor === day) return
    let alive = true
    const done = () => { if (alive) setGalaFor(day) }
    const late = setTimeout(done, 6000) // sin respuesta: que no se quede sin portada
    A.board().then(b => { if (alive) showGala(b, true) }).catch(() => {}).finally(() => { clearTimeout(late); done() })
    return () => { alive = false; clearTimeout(late) }
  }, [A, day, playing, welcome])

  // Hackeo del malo: lo que haya programado para hoy, en cualquier pestaña y nunca encima de otra cosa
  const [hoy, setHoy] = useState(null)
  const [hack, setHack] = useHackeo(hoy, !!me && !playing && !gala && (!welcome || !!me.tester) && tab !== 'admin')

  // Puntos rojos en las pestañas: "Hoy" si te queda algo por jugar y "Muro" si hay mensajes nuevos
  useEffect(() => {
    if (!A) return
    let alive = true
    const check = () => {
      if (document.visibilityState !== 'visible') return
      A.today().then(d => { if (alive) setHoy(d.today); const p = pendingToday(d); alive && setDots(x => ({ ...x, hoy: !me.tester && d.today?.counts !== false && !!p?.left })) }).catch(() => {})
      A.messages().then(m => {
        const last = m.filter(x => !x.mine).reduce((a, x) => Math.max(a, x.id), 0)
        alive && setDots(x => ({ ...x, muro: last > (+localStorage.getItem('tp_wall_seen') || 0) }))
      }).catch(() => {})
    }
    check()
    const i = setInterval(check, 60000)
    document.addEventListener('visibilitychange', check)
    return () => { alive = false; clearInterval(i); document.removeEventListener('visibilitychange', check) }
  }, [A, tab])

  if (!me) return <><Login onLogin={setMe} /><DialogHost /></>
  const tabs = me.is_admin ? [...TABS, ['admin', '👑', 'Admin']] : TABS
  return (
    <div className="app">
      <header className="top">
        <img src="/logo.svg" alt="" /><span>Team Piñita</span>
        <span className="who-mini"><Avatar name={me.name} emoji={me.emoji} size={28} mood="happy" /> {me.name}</span>
      </header>
      <main key={tab}>
        {tab === 'hoy' && <Today A={A} me={me} ready={(!welcome || !!me.tester) && !gala && galaFor === (day || galaFor)} goWall={() => setTab('muro')} onDay={setDay} onHack={setHack} />}
        {tab === 'ranking' && <Ranking A={A} me={me} onGala={(b) => showGala(b, false)} />}
        {tab === 'salon' && <Arcade A={A} />}
        {tab === 'historico' && <History A={A} />}
        {tab === 'muro' && <Wall A={A} />}
        {tab === 'yo' && <Me A={A} me={me} setMe={setMe} logout={() => setMe(null)} />}
        {tab === 'admin' && me.is_admin && <Admin A={A} />}
      </main>
      <nav className="tabs">
        {tabs.map(([k, i, l]) => (
          <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}><span>{i}{dots[k] && tab !== k && <i className="tab-dot" />}</span>{l}</button>
        ))}
      </nav>
      {gala && !playing && <Gala {...gala} me={me} onClose={() => setGala(null)} />}
      {welcome && !me.tester && <Welcome A={A} me={me} onClose={() => { localStorage.setItem('tp_welcome_done', '1'); setWelcome(false) }} />}
      <DialogHost />
      {hack && !playing && <Hackeo {...hack} me={me} onClose={() => setHack(null)} />}
    </div>
  )
}
