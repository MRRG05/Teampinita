import { Suspense, lazy, useEffect, useMemo, useState } from 'react'
import { api, authed, loadSession, saveSession } from './api'
import { DialogHost, usePlayingNow } from './ui'
import { Avatar } from './caras'
import { dayPodium, leaguePodium, podiumSig } from './liga'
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
import { MisionDemo } from './screens/Mision'
import Admin from './screens/Admin'
import Arcade from './screens/Arcade'
import { AvisoTrofeos, Entrega, nuevos, useTrofeos } from './screens/Trofeos'
import { markSeen } from './trofeos'
import { GAMES, STUDENT_GAMES } from './games'

const TrofeosDemo = lazy(() => import('./screens/TrofeosDemo')) // ensayo con datos inventados: /?trofeos=1

const TABS = [
  ['hoy', '🎮', 'Hoy'],
  ['ranking', '🏆', 'Ranking'],
  ['salon', '🕹️', 'Salón'],
  ['historico', '📜', 'Histórico'],
  ['muro', '💬', 'Muro'],
  ['yo', '🏅', 'Yo'],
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

export default function App() {
  const demo = new URLSearchParams(location.search).get('demo')
  if (demo) return <Demo k={demo} />
  const q = new URLSearchParams(location.search)
  if (q.get('gala')) return <GalaDemo final={!!q.get('final')} />
  if (q.get('trofeos')) return <Suspense fallback={<div className="loading">Cargando…</div>}><TrofeosDemo /></Suspense>
  if (q.get('mision')) return <><MisionDemo /><DialogHost /></>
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
    if (!pod.length) return
    // Una partida empezada antes de medianoche aún cuenta hasta las 00:20: si el podio que se vio ya no es el bueno, se repite la gala avisando.
    const sig = podiumSig(pod), old = localStorage.getItem('tp_gala_pod')
    const seen = localStorage.getItem('tp_gala_seen') === key, changed = seen && !!old && old !== sig
    if (auto && seen && !changed) return
    localStorage.setItem('tp_gala_seen', key); localStorage.setItem('tp_gala_pod', sig); setGala({ b, final, changed })
  }
  useEffect(() => {
    if (!A || !day || playing || (welcome && !me.tester) || galaFor === day) return
    let alive = true
    const done = () => { if (alive) setGalaFor(day) }
    const late = setTimeout(done, 6000) // sin respuesta: que no se quede sin portada
    A.board().then(b => { if (alive) showGala(b, true) }).catch(() => {}).finally(() => { clearTimeout(late); done() })
    return () => { alive = false; clearTimeout(late) }
  }, [A, day, playing, welcome])
  const [entrega, setEntrega] = useState(null) // trofeos nuevos que se están abriendo
  // Con la app abierta se vuelve a mirar al volver a ella, al cambiar de pestaña y cuando ya no puede entrar ninguna partida.
  // Nunca durante una partida ni en el muro, para no cortar a quien está escribiendo.
  useEffect(() => {
    if (!A || !day || galaFor !== day || gala || entrega || playing || tab === 'muro') return
    let alive = true
    const check = () => { if (document.visibilityState === 'visible') A.board().then(b => { if (alive) showGala(b, true) }).catch(() => {}) }
    check()
    const end = setTimeout(check, 21 * 60000)
    document.addEventListener('visibilitychange', check)
    return () => { alive = false; clearTimeout(end); document.removeEventListener('visibilitychange', check) }
  }, [A, day, galaFor, gala, entrega, playing, tab])

  // Trofeos: los nuevos se avisan arriba y se abren cuando uno quiere (nunca saltan solos encima de la gala o de una partida)
  const [trofeos, setTrofeos] = useTrofeos(A, `${tab}${playing}${day}`)
  const nuevo = me && !entrega ? nuevos(me, trofeos) : []
  const wear = (id) => setTrofeos(all => ({ ...all, [me.name]: { ...all[me.name], wear: all[me.name].list.find(t => t.id === id) || null } }))

  // Puntos rojos en las pestañas: "Hoy" si te queda algo por jugar y "Muro" si hay mensajes nuevos
  useEffect(() => {
    if (!A) return
    let alive = true
    const check = () => {
      if (document.visibilityState !== 'visible') return
      A.today().then(d => { const p = pendingToday(d); alive && setDots(x => ({ ...x, hoy: !me.tester && d.today?.counts !== false && !!p?.left })) }).catch(() => {})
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
        {tab !== 'muro' && <AvisoTrofeos list={nuevo} onOpen={() => setEntrega(nuevo)} />}
        {tab === 'hoy' && <Today A={A} me={me} ready={(!welcome || !!me.tester) && !gala} galaFor={galaFor} goWall={() => setTab('muro')} onDay={setDay} trofeos={trofeos} goTrophies={() => setTab('yo')} />}
        {tab === 'ranking' && <Ranking A={A} me={me} onGala={(b) => showGala(b, false)} trofeos={trofeos} />}
        {tab === 'salon' && <Arcade A={A} />}
        {tab === 'historico' && <History A={A} />}
        {tab === 'muro' && <Wall A={A} me={me} trofeos={trofeos} />}
        {tab === 'yo' && <Me A={A} me={me} setMe={setMe} logout={() => setMe(null)} trofeos={trofeos} onWear={wear} />}
        {tab === 'admin' && me.is_admin && <Admin A={A} />}
      </main>
      <nav className="tabs">
        {tabs.map(([k, i, l]) => (
          <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}><span>{i}{(dots[k] || (k === 'yo' && nuevo.length > 0)) && tab !== k && <i className="tab-dot" />}</span>{l}</button>
        ))}
      </nav>
      {gala && !playing && <Gala {...gala} me={me} onClose={() => setGala(null)} />}
      {entrega && !playing && <Entrega A={A} list={entrega} onClose={() => { markSeen(me.id, entrega); setEntrega(null); setTab('yo') }} />}
      {welcome && !me.tester && <Welcome A={A} me={me} onClose={() => { localStorage.setItem('tp_welcome_done', '1'); setWelcome(false) }} />}
      <DialogHost />
    </div>
  )
}
