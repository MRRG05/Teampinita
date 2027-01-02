import { Suspense, useEffect, useRef, useState } from 'react'
import { gameFor } from '../games'
import { fmtShort } from '../util'
import { SinAtras, useWakeLock } from '../ui'
import { Pin } from './CasinoHoy'
import Cine from './Cine'
import { num, puesto } from '../marcas'
import EntradaImpostor from './EntradaImpostor'
import EntradaLobo from './EntradaLobo'
import EntradaDosmil from './EntradaDosmil'
import EntradaPinatazo from './EntradaPinatazo'
import EntradaPinapoly from '../mono/EntradaPinapoly'
import EntradaSudoku from './EntradaSudoku'
import EntradaComodin from './EntradaComodin'

// Salón de juegos: cada juego se desbloquea cuando se revelan los resultados de su día
// (ya nadie puede cambiar esa puntuación). Se juega libre: no cuenta para la liga, pero sí para el ranking de cada juego (Histórico › Por juego),
// y da unas pocas piñitas (las reparte el servidor, con tope diario).
const bestKey = (k) => `tp_arcade_best_${k}`
const getBest = (k) => +localStorage.getItem(bestKey(k)) || 0

// Con mala cobertura se vuelve a intentar un par de veces antes de darlo por perdido
async function insistir(f, veces = 3) {
  try { return await f() } catch (e) {
    if (veces <= 1 || /ya se ha cobrado/.test(e.message)) throw e
    await new Promise(r => setTimeout(r, 1500))
    return insistir(f, veces - 1)
  }
}

const NADA = {
  tope: 'Hoy ya has sacado todas las piñitas del Salón, pero la marca cuenta igual.',
  corta: 'Para dar piñitas hay que aguantar 15 segundos y sumar algún punto.',
  tarde: 'Se te ha quedado abierta demasiado rato y ya no da piñitas.',
  inicio: 'No había conexión al empezar, así que no ha dado piñitas, pero la marca cuenta igual.',
  red: 'No había conexión, así que esta no ha contado para el ranking del juego ni ha dado piñitas.',
}

export default function Arcade({ A, me, reloadCasino, ir, onIr, goComodin }) {
  const [b, setB] = useState(() => A.visto('get_board'))
  const [err, setErr] = useState('')
  const [playing, setPlaying] = useState(null) // { G, theme, key, seed }
  const [result, setResult] = useState(null)
  const [salon, setSalon] = useState(() => { const s = A.visto('get_salon'); return s?.on ? s : null }) // lo que llevo ganado hoy; null si el casino está apagado
  const [marcas, setMarcas] = useState(() => A.visto('get_marcas')) // ranking de cada juego
  const play = useRef(null) // promesa con el número de partida en el servidor
  useWakeLock(!!playing)
  const loadSalon = () => A.salon().then(s => setSalon(s?.on ? s : null)).catch(() => {})
  const loadMarcas = () => A.marcas().then(m => { setMarcas(m); return m }).catch(() => null)
  useEffect(() => { A.board(60000).then(setB).catch(e => setErr(e.message)); loadSalon(); loadMarcas() }, [])
  // Desde el Histórico se entra directo al juego elegido
  useEffect(() => {
    if (!ir || !b) return
    const it = list.find(x => x.day === ir.day && x.slot === ir.slot)
    onIr(); if (it) start(it)
  }, [ir, b])

  // Mi mejor marca: la del servidor (liga y Salón) o, si no la hay, la de este móvil
  const mejor = (it) => puesto(marcas, it.day, it.slot, me.id)?.score ?? getBest(it.key)
  const paga = !!salon && salon.hoy < salon.tope

  if (err) return <div className="panel err">{err}</div>
  if (!b) return <div className="loading">Cargando…</div>

  // lista de juegos desbloqueados (sin repetir el mismo juego con el mismo tema)
  const list = []
  const seen = new Set()
  for (const d of b.days) {
    for (const slot of [1, 2]) {
      const key = slot === 1 ? d.game_key : d.game2_key
      if (!key) continue
      const G = gameFor(key, slot)
      if (!G) continue
      const theme = (slot === 1 ? d.theme : d.theme2) || {}
      const id = `${key}:${slot === 1 ? JSON.stringify(theme) : ''}`
      if (seen.has(id)) continue
      seen.add(id)
      list.push({ id: `${d.day}-${slot}`, key: slot === 1 ? `${key}-${d.day}` : key, G, theme, slot, day: d.day, title: slot === 1 ? d.title || G.name : d.title2 || G.name, honoree: slot === 1 ? d.honoree : null })
    }
  }

  function start(it) {
    setResult(null)
    play.current = insistir(() => A.salonStart(it.day, it.slot)).catch(() => 'red')
    setPlaying({ ...it, seed: Math.floor(Math.random() * 1e9) })
  }

  // Apunta la partida. Con el tope de piñitas ya sacado también se guarda, porque cuenta para el ranking del juego
  async function apuntar(run, s, it) {
    let id = await run, r
    const tarde = id === 'red'
    try {
      if (tarde) id = await insistir(() => A.salonStart(it.day, it.slot))
      r = await insistir(() => A.salonFinish(id, s))
      if (tarde) r = { por: 'inicio' } // al servidor le parece recién empezada
    } catch (e) { r = /ya se ha cobrado/.test(e.message) ? {} : { por: 'red' } }
    loadSalon(); if (r.gana || r.rasca) reloadCasino?.()
    const m = r.por === 'red' ? null : await loadMarcas()
    return { pin: salon || r.por === 'red' ? r : null, puesto: m && puesto(m, it.day, it.slot, me.id) }
  }

  function finish(score) {
    const k = playing.key, prev = mejor(playing), s = Math.round(score)
    if (s > getBest(k)) localStorage.setItem(bestKey(k), String(s))
    const res = { score: s, record: s > prev, prev, title: playing.title }
    setResult(res)
    apuntar(play.current, s, playing).then(x => setResult(r => (r === res ? { ...res, ...x } : r)))
    setPlaying(null)
  }

  if (playing) {
    const PG = playing.G
    return (
      <div className="playing">
        <SinAtras />
        <div className="playing-bar">🕹️ Salón · {playing.title} · juego libre <button className="arc-exit" onClick={() => setPlaying(null)}>✕</button></div>
        <Suspense fallback={<div className="loading">Cargando juego…</div>}>
          <PG.C key={playing.seed} seed={playing.seed} theme={playing.theme} onFinish={finish} />
        </Suspense>
      </div>
    )
  }

  return (
    <div>
      <EntradaPinapoly A={A} me={me} abierto={!!ir?.pinapoly} reloadCasino={reloadCasino} />
      <EntradaPinatazo A={A} me={me} abierto={!!ir?.pinatazo} reloadCasino={reloadCasino} />
      <EntradaLobo A={A} me={me} abierto={!!ir?.lobo} />
      <EntradaImpostor A={A} me={me} abierto={!!ir?.impostor} />
      {goComodin && <EntradaComodin A={A} onOpen={goComodin} />}
      <EntradaDosmil A={A} me={me} abierto={!!ir?.dosmil} reloadCasino={reloadCasino} />
      <EntradaSudoku A={A} me={me} abierto={!!ir?.sudoku} reloadCasino={reloadCasino} />
      <div className="panel center">
        <h2>🕹️ Salón de juegos</h2>
        <p className="hint">Cuando se revelan los resultados de un día, sus juegos se desbloquean aquí para jugar las veces que quieras. No dan puntos para la liga, pero sí cuentan para el ranking de cada juego (📜 Histórico › Por juego){salon ? ' y para ganar piñitas' : ''}.</p>
        {salon && (
          <div className="arc-pin">
            <b>{salon.hoy >= salon.tope ? '¡Tope de hoy conseguido!' : 'Hoy llevas'} <Pin n={salon.hoy} /> de {salon.tope}</b>
            <i><u style={{ width: `${(100 * salon.hoy) / salon.tope}%` }} /></i>
            <small>{salon.paga} por partida acabada. Puedes repetir el mismo juego.</small>
          </div>
        )}
      </div>
      {result && (
        <div className="panel result-pop" onClick={() => setResult(null)}>
          <div className="emoji-xl">{result.record ? '🏆' : '🎮'}</div>
          <h2>{num(result.score)} puntos</h2>
          <p>{result.record ? (result.prev ? `¡Nuevo récord! Antes tenías ${num(result.prev)}.` : '¡Primer récord en este juego!') : `Tu récord sigue en ${num(result.prev)}.`}</p>
          {result.puesto && <p className="mk-puesto">{result.puesto.antes ? <>Vas {result.puesto.rank}.º en el ranking de este juego. Te faltan {num(result.puesto.falta)} para alcanzar a {result.puesto.antes.name}.</> : result.puesto.empate ? <>👑 Compartes el primer puesto de este juego.</> : <>👑 Vas primero en el ranking de este juego.</>}</p>}
          {result.pin && (result.pin.gana ? <p className="arc-gana"><Pin n={result.pin.gana} sign /> piñitas</p> : NADA[result.pin.por] && <p className="hint">{NADA[result.pin.por]}</p>)}
          {result.pin?.rasca > 0 && <p className="arc-gana">🎟️ +1 rasca por batir tu marca</p>}
          <button className="btn">Vale</button>
        </div>
      )}
      {list.length === 0 && (
        <div className="panel center">
          <div className="emoji-xl">🔒</div>
          <p>Aún no hay juegos desbloqueados. Se abren en la gala, cuando salen los resultados de cada jornada de la liga.</p>
        </div>
      )}
      <Cine />
      <div className="arc-grid">
        {list.map(it => {
          const best = mejor(it), pos = puesto(marcas, it.day, it.slot, me.id)
          return (
            <button key={it.id} className={`arc-card ${it.slot === 2 ? 'alumnos' : ''}`} onClick={() => start(it)}>
              {paga && <em className="arc-mas"><Pin n={salon.paga} sign /></em>}
              <span className="arc-icon">{it.theme.hero || it.G.icon}</span>
              <b>{it.title}</b>
              <small>{fmtShort(it.day)}{it.honoree ? ` · ${it.honoree}` : ''}{it.slot === 2 ? ' · 🎓 alumnos' : ''}</small>
              <span className="arc-best">{best ? `🏆 ${num(best)}${pos ? ` · ${pos.rank}.º` : ''}` : '▶ Jugar'}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
