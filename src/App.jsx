import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react'
import { api, authed, loadSession, saveSession } from './api'
import { perezoso } from './perezoso'
import { DialogHost, usePlayingNow } from './ui'
import { Hackeo, useHackeo } from './hackeo'
import { Robo, useRobo } from './robo'
import { FranjaInocente, Inocente, PegadoInocente, useInocente } from './inocente'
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
import Cine from './screens/Cine'
import Gala from './screens/Gala'
import { FraseDemo } from './screens/Frase'
import Arcade from './screens/Arcade'
import EntradaZonas from './zonas/Entrada'
import { AvisoTrofeos, Entrega, nuevos, useTrofeos } from './screens/Trofeos'
import { markSeen } from './trofeos'
import AnuncioCasino from './screens/AnuncioCasino'
import AnuncioExtras from './screens/AnuncioExtras'
import { AvisoBroma, casinoDot, useCasino } from './screens/CasinoHoy'
import { editorNuevo } from './screens/Editor'
import { GAMES, STUDENT_GAMES } from './games'
import { MuteBtn } from './games/portada'
import { esApuesta } from './cambios'

// Lo que no hace falta para pintar la primera pantalla se descarga después. Si Novedades no llega (justo se ha publicado otra versión), no se anuncia nada y ya está
const Novedades = lazy(() => import('./screens/Novedades').catch(() => ({ default: () => null })))
const Admin = lazy(() => import('./screens/Admin'))
const traeCasino = () => import('./screens/Casino')
const Casino = perezoso(traeCasino)
const Comodin = perezoso(() => import('./screens/Comodin'))
const ComodinesLigaDemo = lazy(() => import('./screens/ComodinesLigaDemo')) // ensayo de los comodines en la gala y el ranking: /?comodin=liga
const ComodinDemo = lazy(() => import('./screens/ComodinDemo')) // ensayo con datos inventados: /?comodin=1
const Premios = perezoso(() => import('./screens/Premios'))
const PremiosDemo = lazy(() => import('./screens/PremiosDemo')) // ensayo de los Premios Team Piñita: /?premios=1
const CasinoDemo = lazy(() => import('./screens/CasinoDemo')) // ensayo con datos inventados: /?casino=1 (o /?muneco=1, directo al editor del muñeco, y /?blackjack=1, /?poker=1 o /?ajedrez=1, a esas mesas)
const FutbolDemo = lazy(() => import('./screens/FutbolDemo')) // ensayo con datos inventados: /?futbol=1
const GranPremioDemo = lazy(() => import('./screens/GranPremioDemo')) // ensayo del Gran Premio diario: /?carreras=gp
const CarrerasDemo = lazy(() => import('./screens/CarrerasDemo')) // ensayo con datos inventados: /?carreras=1
const PinballDemo = lazy(() => import('./screens/PinballDemo')) // ensayo de Piñaball con datos inventados: /?pinball=1
const PinatazoDemo = lazy(() => import('./screens/PinatazoDemo')) // ensayo de Piñatazo, la defensa del árbol: /?pinatazo=1 (y sus anuncios: /?pinatazo=anuncio y /?pinatazo=jefes)
const BingoDemo = lazy(() => import('./screens/BingoDemo')) // ensayo con datos inventados: /?bingo=1
const NoticiasDemo = lazy(() => import('./screens/NoticiasDemo')) // ensayo de PiñaNews con datos inventados: /?noticias=1
const ZonasDemo = lazy(() => import('./zonas/ZonasDemo')) // ensayo del juego de zonas por equipos: /?zonas=1
const MuroDemo = lazy(() => import('./screens/MuroDemo')) // ensayo con datos inventados: /?muro=1 y /?ranking=1
const TrofeosDemo = lazy(() => import('./screens/TrofeosDemo')) // ensayo con datos inventados: /?trofeos=1
const PinapolyDemo = lazy(() => import('./mono/PinapolyDemo')) // ensayo del Piñapoly con compañeros inventados: /?mono=1
const RoboDemo = lazy(() => import('./screens/RoboDemo')) // ensayo del robo de piñitas: /?robo=1
const InocenteDemo = lazy(() => import('./screens/InocenteDemo')) // ensayo de la inocentada del 28: /?inocente=1
const LoboDemo = lazy(() => import('./screens/LoboDemo')) // ensayo con jugadores inventados: /?lobo=1
const DosmilDemo = lazy(() => import('./screens/DosmilDemo')) // ensayo con ranking inventado: /?2048=1
const SudokuDemo = lazy(() => import('./screens/SudokuDemo')) // ensayo con ranking inventado: /?sudoku=1
const ImpostorDemo = lazy(() => import('./screens/ImpostorDemo')) // ensayo con compañeros inventados: /?impostor=1

const TABS = [
  ['hoy', '🎮', 'Hoy'],
  ['ranking', '🏆', 'Ranking'],
  ['salon', '🕹️', 'Salón'],
  ['casino', '🎰', 'Casino'],
  ['historico', '📜', 'Histórico'],
  ['muro', '💬', 'Muro'],
  ['yo', '🏅', 'Yo'],
]

// Ensayo de un juego: /?demo=mario. Si el juego trae `partes` en games/index.js, se puede empezar por la que se quiera:
// recibe theme.desde (número de parte) y theme.directo (sin portada), y avisa con onParte(n) de por dónde va.
function Demo({ k }) {
  const G = GAMES[k] || STUDENT_GAMES[k]
  const [theme] = useState(() => { try { return JSON.parse(new URLSearchParams(location.search).get('theme') || '{}') } catch { return {} } })
  const [score, setScore] = useState(null)
  const [seed, setSeed] = useState(() => Math.floor(Math.random() * 1e9))
  const [desde, setDesde] = useState(null) // null: el juego entero, con su portada
  const [va, setVa] = useState(null)
  const [menu, setMenu] = useState(() => !!G?.partes && theme.desde == null)
  if (!G) return null
  const partes = G.partes, sesion = loadSession()
  const empieza = (n) => { setScore(null); setMenu(false); setDesde(n); setVa(n); setSeed(Math.floor(Math.random() * 1e9)) }
  if (menu) return (
    <div className="login dm-menu"><h1>¿Por dónde empiezas?</h1><p className="sub">Ensayo de «{G.name}». No se guarda nada.</p>
      <button className="btn primary big" onClick={() => empieza(null)}>▶ Desde el principio</button>
      <div className="dm-partes">{partes.map((p, i) => <button key={i} className={`btn opt ${va === i ? 'chosen' : ''}`} onClick={() => empieza(i)}><small>{i + 1}</small>{p}</button>)}</div>
      {sesion && <button className="btn ghost" onClick={() => { location.href = '/?tab=admin' }}>⬅️ Volver a la app</button>}</div>
  )
  if (score != null) return (
    <div className="login"><h1>{Math.round(score)} puntos</h1><p className="sub">Modo demo: no se guarda nada.</p>
      <button className="btn primary big" onClick={() => empieza(desde)}>Otra vez</button>
      {partes && <button className="btn big" style={{ marginTop: 10 }} onClick={() => setMenu(true)}>☰ Elegir otra parte</button>}
      {sesion && <button className="btn big" style={{ marginTop: 10 }} onClick={() => { location.href = '/?tab=admin' }}>⬅️ Volver a la app</button>}</div>
  )
  return (
    <div className="playing">
      {partes
        ? <div className="playing-bar dm-bar">
          <button onClick={() => setMenu(true)}>☰ Partes</button>
          <span>{va == null ? '🧪 Ensayo' : `${va + 1}/${partes.length} ${partes[va]}`}</span>
          <button aria-label="Repetir esta parte" disabled={va == null} onClick={() => empieza(va)}>↻</button>
          <button aria-label="Pasar a la siguiente parte" disabled={va === partes.length - 1} onClick={() => empieza(va == null ? 0 : va + 1)}>⏭</button>
        </div>
        : <div className="playing-bar">🧪 Demo · {G.name}{sesion && <a href="/?tab=admin" style={{ marginLeft: 10, color: 'inherit' }}>✕</a>}</div>}
      <Suspense fallback={<div className="loading">Cargando juego…</div>}><G.C key={seed} seed={seed} theme={desde == null ? theme : { ...theme, desde, directo: true }} onFinish={setScore} onParte={setVa} /></Suspense>
    </div>
  )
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
      start: no, answer: no, savePush: no, frase: no, visto: () => null,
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
  if (q.get('cine')) return <div className="app"><Cine /></div>
  if (q.get('gala')) return <GalaDemo final={!!q.get('final')} />
  if (q.get('muro') || q.get('ranking')) return <Suspense fallback={<div className="loading">Cargando…</div>}><MuroDemo inicio={q.get('muro') ? 'muro' : 'ranking'} anuncio={q.get('muro') === 'anuncio'} /></Suspense>
  if (q.get('trofeos')) return <Suspense fallback={<div className="loading">Cargando…</div>}><TrofeosDemo /></Suspense>
  if (q.get('robo')) return <Suspense fallback={<div className="loading">Cargando…</div>}><RoboDemo yo={q.get('yo')} /></Suspense>
  if (q.get('inocente')) return <Suspense fallback={<div className="loading">Cargando…</div>}><InocenteDemo yo={q.get('yo')} /></Suspense>
  if (q.get('lobo')) return <Suspense fallback={<div className="loading">Cargando…</div>}><LoboDemo /></Suspense>
  if (q.get('impostor')) return <Suspense fallback={<div className="loading">Cargando…</div>}><ImpostorDemo /></Suspense>
  if (q.get('2048')) return <Suspense fallback={<div className="loading">Cargando…</div>}><DosmilDemo anuncio={q.get('2048') === 'anuncio'} /></Suspense>
  if (q.get('sudoku')) return <Suspense fallback={<div className="loading">Cargando…</div>}><SudokuDemo yo={q.get('yo')} /></Suspense>
  if (q.get('comodin') === 'liga') return <Suspense fallback={<div className="loading">Cargando…</div>}><ComodinesLigaDemo /></Suspense>
  if (q.get('comodin')) return <Suspense fallback={<div className="loading">Cargando…</div>}><ComodinDemo /></Suspense>
  if (q.get('premios')) return <Suspense fallback={<div className="loading">Cargando…</div>}><PremiosDemo yo={q.get('yo')} /></Suspense>
  if (q.get('frase')) return <><FraseDemo /><DialogHost /></>
  if (q.get('muneco')) return <Suspense fallback={<div className="loading">Cargando…</div>}><CasinoDemo muneco /></Suspense>
  if (q.get('mono') === 'anuncio') return <Suspense fallback={null}><div className="app" /><Novedades d={{}} me={{ id: 'ensayo', name: 'Miguel' }} prueba="pinapoly" onOpen={() => setTimeout(() => { location.href = '/?mono=1' }, 300)} /></Suspense>
  if (q.get('mono')) return <Suspense fallback={<div className="loading">Cargando…</div>}><PinapolyDemo /></Suspense>
  if (q.get('casino')) return <Suspense fallback={<div className="loading">Cargando…</div>}><CasinoDemo /></Suspense>
  if (q.get('barajas')) return <Suspense fallback={<div className="loading">Cargando…</div>}><CasinoDemo sala="tienda" seccion="baraja" /></Suspense>
  if (q.get('anyo')) return <Suspense fallback={<div className="loading">Cargando…</div>}><CasinoDemo sala="tienda" anyo={q.get('anyo')} /></Suspense>
  if (q.get('poker')) return <Suspense fallback={<div className="loading">Cargando…</div>}><CasinoDemo sala="poker" /></Suspense>
  if (q.get('blackjack')) return <Suspense fallback={<div className="loading">Cargando…</div>}><CasinoDemo sala="blackjack" /></Suspense>
  if (q.get('ajedrez')) return <Suspense fallback={<div className="loading">Cargando…</div>}><CasinoDemo sala="ajedrez" /></Suspense>
  if (q.get('futbol')) return <Suspense fallback={<div className="loading">Cargando…</div>}><FutbolDemo /></Suspense>
  if (q.get('carreras') === 'gp') return <Suspense fallback={<div className="loading">Cargando…</div>}><GranPremioDemo /></Suspense>
  if (q.get('carreras')) return <Suspense fallback={<div className="loading">Cargando…</div>}><CarrerasDemo /></Suspense>
  if (q.get('pinball')) return <Suspense fallback={<div className="loading">Cargando…</div>}><PinballDemo /></Suspense>
  if (['anuncio', 'jefes'].includes(q.get('pinatazo'))) return <Suspense fallback={null}><div className="app" /><Novedades d={{}} me={{ id: 'ensayo', name: 'Miguel' }} prueba={q.get('pinatazo') === 'jefes' ? 'pinatazo-jefes' : 'pinatazo'} onOpen={() => setTimeout(() => { location.href = '/?pinatazo=1' }, 300)} /></Suspense>
  if (q.get('pinatazo')) return <Suspense fallback={<div className="loading">Cargando…</div>}><PinatazoDemo /></Suspense>
  if (q.get('bingo')) return <Suspense fallback={<div className="loading">Cargando…</div>}><BingoDemo /></Suspense>
  if (q.get('noticias')) return <Suspense fallback={<div className="loading">Cargando…</div>}><NoticiasDemo /></Suspense>
  if (q.get('zonas')) return <Suspense fallback={<div className="loading">Cargando…</div>}><ZonasDemo /></Suspense>
  if (q.get('casino')) return <Suspense fallback={<div className="loading">Cargando…</div>}><CasinoDemo vivo={q.get('casino') === 'vivo'} /></Suspense>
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

  // Gala: al abrir la app (o al llegar la hora con ella abierta) si hay una jornada revelada que no se ha visto en este móvil.
  // Espera a que acabe la partida en curso y va antes de la portada del día.
  const playing = usePlayingNow()
  const [day, setDay] = useState(null) // día abierto según el servidor; 'final' si se acabó la liga
  const cambiaDia = (d) => { if (day && d !== day) A.olvida(); setDay(d) } // con el día nuevo, todo se pide otra vez
  const [galaFor, setGalaFor] = useState(null) // último día para el que ya se ha mirado si toca gala
  const [gala, setGala] = useState(null)
  const showGala = (b, auto) => {
    const final = day === 'final', pod = final ? leaguePodium(b) : dayPodium(b.days[0]), key = final ? 'final' : b.days[0]?.day
    if (!pod.length) return
    // Si el podio que se vio ya no es el bueno (en la última jornada aún cuenta hasta las 13:20 una partida empezada antes), se repite la gala avisando.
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
    A.board(60000).then(b => { if (alive) showGala(b, true) }).catch(() => {}).finally(() => { clearTimeout(late); done() })
    return () => { alive = false; clearTimeout(late) }
  }, [A, day, playing, welcome])
  const [entrega, setEntrega] = useState(null) // trofeos nuevos que se están abriendo
  // Con la app abierta se vuelve a mirar al volver a ella, al cambiar de pestaña y cuando ya no puede entrar ninguna partida.
  // Nunca durante una partida, ni en el muro o los premios, para no cortar a quien está escribiendo.
  useEffect(() => {
    if (!A || !day || galaFor !== day || gala || entrega || playing || tab === 'muro' || tab === 'premios') return
    let alive = true
    const check = (e, edad = 60000) => { if (document.visibilityState === 'visible') A.board(edad).then(b => { if (alive) showGala(b, true) }).catch(() => {}) }
    check()
    const end = setTimeout(() => check(null, 0), 21 * 60000)
    document.addEventListener('visibilitychange', check)
    return () => { alive = false; clearTimeout(end); document.removeEventListener('visibilitychange', check) }
  }, [A, day, galaFor, gala, entrega, playing, tab])

  // Trofeos: los nuevos se avisan arriba y se abren cuando uno quiere (nunca saltan solos encima de la gala o de una partida)
  // vuelta: cuántas veces ha cambiado el día con la app abierta. El primero no cuenta: al abrir ya se acaba de cargar todo
  const dias = useRef({ day: null, vuelta: 0 })
  if (day && day !== dias.current.day) dias.current = { day, vuelta: dias.current.vuelta + (dias.current.day ? 1 : 0) }
  const clave = `${tab}${playing}${dias.current.vuelta}`
  const [trofeos, setTrofeos] = useTrofeos(A, clave)
  const nuevo = me && !entrega ? nuevos(me, trofeos) : []
  const wear = (id) => setTrofeos(all => ({ ...all, [me.name]: { ...all[me.name], wear: all[me.name].list.find(t => t.id === id) || null } }))

  // Hackeo del malo: lo que haya programado para hoy, en cualquier pestaña y nunca encima de otra cosa
  const [hoy, setHoy] = useState(null)
  const [hack, setHack] = useHackeo(hoy, !!me && !playing && !gala && (!welcome || !!me.tester) && tab !== 'admin')
  const inocente = useInocente(A, me, hoy, !!me && !playing && !gala && !entrega && !hack && (!welcome || !!me.tester) && tab !== 'admin', tab)
  const robo = useRobo(A, me, !!me && !playing && !gala && !entrega && !hack && (!welcome || !!me.tester) && tab !== 'admin', tab)
  // Casino: solo aparece si está encendido en el servidor. Guarda también lo que lleva puesto cada uno
  const [casino, loadCasino] = useCasino(A, clave, tab === 'casino')
  const [ir, setIr] = useState(() => { const sala = new URLSearchParams(location.search).get('sala'); return sala ? { sala } : null }) // sala en la que se entra: { sala, victima }. Un aviso al móvil puede traerla en el enlace
  const [irSalon, setIrSalon] = useState(null) // lo que se abre al entrar en el Salón: { day, slot }, { impostor }, { lobo }, { dosmil }, { sudoku }, { pinatazo } o { pinapoly }
  const [pique, setPique] = useState(null) // mensaje empezado desde el ranking, para acabarlo en el muro
  const goCasino = (x) => { setIr(x); setTab('casino') }
  // Con «Hoy» ya en pantalla, el casino se va descargando solo: al entrar, abre al momento
  useEffect(() => { if (!casino) return; const t = setTimeout(() => traeCasino().catch(() => {}), 4000); return () => clearTimeout(t) }, [!!casino])

  // Puntos rojos en las pestañas: "Hoy" si te queda algo por jugar y "Muro" si hay mensajes nuevos
  useEffect(() => {
    if (!A) return
    let alive = true
    const check = () => {
      if (document.visibilityState !== 'visible') return
      A.today(20000).then(d => { if (alive) setHoy(d.today); const p = pendingToday(d); alive && setDots(x => ({ ...x, hoy: !me.tester && d.today?.counts !== false && !!p?.left })) }).catch(() => {})
      A.messages(10000).then(m => {
        const last = m.filter(x => !x.mine && !esApuesta(x.body)).reduce((a, x) => Math.max(a, x.id), 0)
        alive && setDots(x => ({ ...x, muro: last > (+localStorage.getItem('tp_wall_seen') || 0) }))
      }).catch(() => {})
    }
    check()
    const i = setInterval(check, 60000)
    document.addEventListener('visibilitychange', check)
    return () => { alive = false; clearInterval(i); document.removeEventListener('visibilitychange', check) }
  }, [A, tab])

  if (!me) return <><Login onLogin={setMe} /><DialogHost /></>
  const tabs = [...TABS.filter(([k]) => k !== 'casino' || casino), ...(me.is_admin ? [['admin', '👑', 'Admin']] : [])]
  const dot = (k) => dots[k] || (k === 'yo' && (nuevo.length > 0 || editorNuevo(casino, me))) || (k === 'casino' && casinoDot(casino, me))
  return (
    <div className="app">
      <header className="top">
        <img src="/logo.svg" alt="" /><span>Team Piñita</span>
        <span className="who-mini"><Avatar name={me.name} emoji={me.emoji} size={28} mood="happy" /> {me.name}</span>
        <MuteBtn className="top-son" />
      </header>
      <main key={tab}>
        <FranjaInocente i={inocente} tab={tab} />
        {tab !== 'muro' && tab !== 'premios' && <AvisoTrofeos list={nuevo} onOpen={() => setEntrega(nuevo)} />}
        {(tab === 'hoy' || tab === 'salon') && <EntradaZonas A={A} me={me} />}
        {tab === 'hoy' && <Today A={A} me={me} ready={(!welcome || !!me.tester) && !gala} galaFor={galaFor} goWall={() => setTab('muro')} onDay={cambiaDia} trofeos={trofeos} goTrophies={() => setTab('yo')} onHack={setHack} robo={robo} casino={casino} goCasino={() => goCasino(null)} goRanking={() => setTab('ranking')} goComodin={() => setTab('comodin')} goPremios={() => setTab('premios')} />}
        {tab !== 'casino' && <AvisoBroma d={casino} me={me} onOpen={goCasino} />}
        {tab === 'ranking' && <Ranking A={A} me={me} onGala={(b) => showGala(b, false)} trofeos={trofeos} pausa={!!gala || !!entrega || !!hack || (welcome && !me.tester)} goWall={(t) => { setPique(t); setTab('muro') }} />}
        {tab === 'salon' && <Arcade A={A} me={me} reloadCasino={loadCasino} ir={irSalon} onIr={() => setIrSalon(null)} goComodin={() => setTab('comodin')} />}
        {tab === 'comodin' && <Suspense fallback={<div className="loading">Cargando…</div>}><Comodin A={A} me={me} reloadCasino={loadCasino} onClose={() => setTab('hoy')} goSalon={() => setTab('salon')} /></Suspense>}
        {tab === 'premios' && <Suspense fallback={<div className="loading">Cargando…</div>}><Premios A={A} me={me} onWear={loadCasino} onClose={() => setTab('hoy')} /></Suspense>}
        {tab === 'casino' && (casino ? <Suspense fallback={<div className="loading">Cargando…</div>}><Casino A={A} me={me} d={casino} reload={loadCasino} ir={ir} /></Suspense> : <div className="loading">Cargando…</div>)}
        {tab === 'historico' && <History A={A} me={me} onPlay={(g) => { setIrSalon(g); setTab('salon') }} />}
        {tab === 'muro' && <Wall A={A} me={me} casino={casino} trofeos={trofeos} pique={pique} onPique={() => setPique(null)} goRanking={() => setTab('ranking')} />}
        {tab === 'yo' && <Me A={A} me={me} setMe={setMe} logout={() => setMe(null)} trofeos={trofeos} onWear={wear} casino={casino} loadCasino={loadCasino} />}
        {tab === 'admin' && me.is_admin && <Suspense fallback={<div className="loading">Cargando…</div>}><Admin A={A} /></Suspense>}
      </main>
      <nav className="tabs">
        {tabs.map(([k, i, l]) => (
          <button key={k} className={tab === k ? 'on' : ''} onClick={() => { setIr(null); setTab(k) }}><span>{i}{dot(k) && tab !== k && <i className="tab-dot" />}</span>{l}</button>
        ))}
      </nav>
      {gala && !playing && <Gala {...gala} A={A} me={me} onClose={() => setGala(null)} />}
      {entrega && !playing && <Entrega A={A} list={entrega} onClose={() => { markSeen(me.id, entrega); setEntrega(null); setTab('yo') }} />}
      {welcome && !me.tester && <Welcome A={A} me={me} onClose={() => { localStorage.setItem('tp_welcome_done', '1'); setWelcome(false) }} />}
      <AnuncioCasino d={casino} me={me} pausa={playing || !!gala || !!entrega || !!hack || (welcome && !me.tester) || tab === 'admin'} onOpen={() => goCasino({ sala: 'apuestas' })} />
      <AnuncioExtras d={casino} me={me} pausa={playing || !!gala || !!entrega || !!hack || (welcome && !me.tester) || tab === 'admin'} onOpen={() => goCasino({ sala: 'apuestas' })} />
      <Suspense fallback={null}><Novedades d={casino} me={me} pausa={tab !== 'hoy' || playing || !!gala || !!entrega || !!hack || (welcome && !me.tester)} onOpen={(ir) => { if (ir.trivial) return setTimeout(() => document.getElementById('trivial')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 500); if (ir.muro) return setTab('muro'); if (ir.comodin) return setTab('comodin'); if (ir.premios) return setTab('premios'); if (!['impostor', 'lobo', 'dosmil', 'sudoku', 'pinatazo', 'pinapoly'].some((k) => ir[k])) return goCasino(ir); setIrSalon(ir); setTab('salon') }} /></Suspense>
      <DialogHost />
      {hack && !playing && <Hackeo {...hack} me={me} onClose={() => setHack(null)} />}
      {!playing && <PegadoInocente i={inocente} tab={tab} />}
      {!playing && <Inocente i={inocente} me={me} />}
      {!playing && <Robo r={robo} me={me} />}
    </div>
  )
}
