import { Suspense, useEffect, useMemo, useState } from 'react'
import { api, authed, loadSession, saveSession } from './api'
import { DialogHost } from './ui'
import Login from './screens/Login'
import Today, { pendingToday } from './screens/Today'
import { DayCoverFull } from './screens/Portada'
import { Ensayo } from './screens/Candado'
import Welcome from './screens/Welcome'
import Ranking from './screens/Ranking'
import History from './screens/History'
import Wall from './screens/Wall'
import Me from './screens/Me'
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

export default function App() {
  const demo = new URLSearchParams(location.search).get('demo')
  if (demo) return <Demo k={demo} />
  const q = new URLSearchParams(location.search)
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
        <span className="who-mini">{me.emoji} {me.name}</span>
      </header>
      <main key={tab}>
        {tab === 'hoy' && <Today A={A} me={me} ready={!welcome || !!me.tester} goWall={() => setTab('muro')} />}
        {tab === 'ranking' && <Ranking A={A} me={me} />}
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
      {welcome && !me.tester && <Welcome A={A} me={me} onClose={() => { localStorage.setItem('tp_welcome_done', '1'); setWelcome(false) }} />}
      <DialogHost />
    </div>
  )
}
