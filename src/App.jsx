import { useMemo, useState } from 'react'
import { authed, loadSession, saveSession } from './api'
import { DialogHost } from './ui'
import Login from './screens/Login'
import Today from './screens/Today'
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
  return <div className="playing"><div className="playing-bar">🧪 Demo · {G.name}{loadSession() && <a href="/?tab=admin" style={{ marginLeft: 10, color: 'inherit' }}>✕</a>}</div><G.C key={seed} seed={seed} theme={theme} onFinish={setScore} /></div>
}

export default function App() {
  const demo = new URLSearchParams(location.search).get('demo')
  if (demo) return <Demo k={demo} />
  return <Main />
}

function Main() {
  const [me, setMeState] = useState(loadSession)
  const [tab, setTab] = useState(() => new URLSearchParams(location.search).get('tab') || 'hoy')
  const A = useMemo(() => me && authed(me), [me?.id, me?.pin])
  const setMe = (m) => { saveSession(m); setMeState(m) }

  if (!me) return <><Login onLogin={setMe} /><DialogHost /></>
  const tabs = me.is_admin ? [...TABS, ['admin', '👑', 'Admin']] : TABS
  return (
    <div className="app">
      <header className="top">
        <img src="/logo.svg" alt="" /><span>Team Piñita</span>
        <span className="who-mini">{me.emoji} {me.name}</span>
      </header>
      <main key={tab}>
        {tab === 'hoy' && <Today A={A} me={me} />}
        {tab === 'ranking' && <Ranking A={A} me={me} />}
        {tab === 'salon' && <Arcade A={A} />}
        {tab === 'historico' && <History A={A} />}
        {tab === 'muro' && <Wall A={A} />}
        {tab === 'yo' && <Me A={A} me={me} setMe={setMe} logout={() => setMe(null)} />}
        {tab === 'admin' && me.is_admin && <Admin A={A} />}
      </main>
      <nav className="tabs">
        {tabs.map(([k, i, l]) => (
          <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}><span>{i}</span>{l}</button>
        ))}
      </nav>
      <DialogHost />
    </div>
  )
}
