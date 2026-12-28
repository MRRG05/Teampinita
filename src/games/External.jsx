import { useEffect, useRef, useState } from 'react'
import { ask } from '../ui'
import { Ready, MuteBtn } from './portada'
import { musica } from './musica'
import { elfo, maleta, nieve, regalo, saco, santa, sello, zombi } from './portadaArt'

// Portada de cada juego y cómo se pone en marcha por dentro (se salta su menú; w = ventana del iframe)
const PORTADAS = {
  'regalo-o-carbon': { music: 'joy', go: (w) => w.document.getElementById('startBtn').click(), ownMute: true,
    cover: { bg: nieve('rojo'), heroes: [{ src: regalo(), h: 74, x: -21, z: 2 }, { src: saco(), h: 78, x: 21, z: 2 }], tint: ['#ffe066', '#b3172e'], props: ['🎄', '🔥', '⭐'] },
    rules: [<>Papá Noel lo ha mezclado todo: los regalos y los sacos bajan por la chimenea y entran por la puerta.</>, <><b>Arrastra</b> cada regalo al <b>árbol</b> y cada saco a la <b>carbonera</b> antes de que se pongan rojos y estallen.</>, <><b>Si uno explota</b>, o lo sueltas en la zona equivocada, <b>se acaba la partida</b>. Cada 10 entregados en una zona, <b>+5 puntos</b>.</>] },
  'regalo-express': { music: 'aventura', go: (w) => w.play(0),
    cover: { bg: nieve('lila'), heroes: [{ src: santa(), h: 98, x: -10, z: 1 }, { src: regalo('#2f8fd8'), h: 44, x: 30, y: 38, z: 2 }], tint: ['#ffd9f4', '#5a2c9a'], time: '10 niveles', props: ['🏠', '🎁', '💨'] },
    rules: [<>📱 Se juega con el <b>móvil tumbado</b>.</>, <><b>Arrastra hacia atrás y suelta</b> para colar los regalos por las chimeneas. ¡Ojo con el viento!</>, <><b>10 niveles seguidos</b>, 3 regalos en cada uno y una sola oportunidad por nivel.</>, <>Cada <b>estrella vale 100 puntos</b>. Ir rápido da un pequeño extra.</>] },
  'santa-bros': { music: 'jingle', stay: false, go: (w) => w.start(),
    cover: { bg: nieve('noche'), heroes: [{ src: santa(), h: 88, y: 8, z: 2 }], tint: ['#ffe066', '#c2262e'], time: '5 mundos', props: ['🍄', '🍬', '⛄'] },
    rules: [<>📱 Gira el móvil para verlo en grande.</>, <>◀ ▶ para moverte, <b>⤒ para saltar</b> y ❄ para correr y lanzar bolas de nieve.</>, <><b>5 mundos con 3 vidas</b>. Los turrones, los enemigos y el tiempo que sobre dan puntos.</>, <>Al final espera el <b>Rey Carbón</b>. ¡Llega al Gran Árbol antes de medianoche!</>] },
  'defensa-polo-norte': { music: 'mangas', go: (w) => w.init(1),
    cover: { bg: nieve('verde'), heroes: [{ src: zombi(), h: 92, x: -4, z: 2 }, { src: zombi(), h: 58, x: -34, z: 1 }, { src: zombi(), h: 62, x: 32, z: 1, flip: true }], tint: ['#d8ffb0', '#14704e'], time: '3 min', props: ['⭐', '🎄', '🐧'] },
    rules: [<>📱 Se juega con el <b>móvil tumbado</b>.</>, <>Los <b>muñecos de nieve zombi</b> van a por el taller. Recoge las ⭐ tocándolas para comprar defensas.</>, <><b>Toca una defensa y luego una casilla</b> para colocarla. Los trineos solo te salvan una vez por fila.</>, <><b>+100</b> por zombi derretido, <b>+10</b> por segundo aguantado y <b>+3000</b> si salvas el taller.</>] },
  'ventanilla-del-taller': { music: 'misterio', ownMute: true, go: (w) => w.document.getElementById('vpn-t1').click(),
    cover: { bg: nieve('noche'), heroes: [{ src: elfo(), h: 96, z: 2 }, { src: sello(), h: 36, x: 31, y: 8, z: 3 }, { src: maleta('#c0703a'), h: 36, x: -35, z: 1 }], tint: ['#ffd45a', '#1c6a48'], time: '10-15 min', props: ['📋', '🔍', '🛂'] },
    rules: [<>El Grinch se ha llevado a Papá Noel y tú eres el <b>elfo de guardia</b> de la ventanilla.</>, <>Revisa los papeles de cada visitante, compáralos con el <b>📘 Manual</b> y sella <b>APROBADO</b> o <b>DENEGADO</b>.</>, <>¿Algo no cuadra? Pulsa <b>🔍 Inspeccionar</b> y toca los dos datos que se contradicen.</>, <><b>3 turnos</b>. +250 por acierto, −100 por fallo y extra por rapidez.</>] },
}

// Juego de los alumnos dentro de un iframe. El juego avisa con postMessage({ tp: 'score', score }) al terminar.
// Los apaisados (game.turn) se giran solos con el móvil en vertical: se juega tumbando el móvil aunque
// tenga el giro automático bloqueado. Si el móvil sí gira, la pantalla ya es apaisada y no se toca nada.
export default function External({ game, onFinish }) {
  const ref = useRef(null)
  const wrap = useRef(null)
  const sent = useRef(false)
  const [done, setDone] = useState(null)
  const [on, setOn] = useState(false)
  const P = PORTADAS[game.key]
  useEffect(() => () => musica.stop(), [])
  const [box, setBox] = useState(null)
  const [turn, setTurn] = useState(!!game.turn)
  useEffect(() => {
    const on = (e) => {
      if (!ref.current || e.source !== ref.current.contentWindow) return
      const d = e.data
      if (d && d.tp === 'score' && typeof d.score === 'number' && !sent.current) {
        sent.current = true
        setDone(d.score); musica.stop(0.8)
        setTimeout(() => onFinish(Math.max(0, Math.round(d.score))), 2200)
      }
    }
    window.addEventListener('message', on)
    return () => window.removeEventListener('message', on)
  }, [])
  useEffect(() => {
    if (!game.turn) return
    const fit = () => { const r = wrap.current; if (r) setBox({ w: r.clientWidth, h: r.clientHeight }) }
    fit()
    const ro = new ResizeObserver(fit); ro.observe(wrap.current)
    return () => ro.disconnect()
  }, [])

  async function quit() {
    if (await ask('¿Salir de la partida? Si es un intento que puntúa, contará como 0.', { ok: 'Salir', cancel: 'Seguir jugando' })) onFinish(0)
  }
  // salta el menú del juego en cuanto esté cargado (si algo falla, se queda su propio menú y se juega igual)
  function start() {
    setOn(true); let n = 0
    const t0 = performance.now() + (turned ? 1700 : 0) // da tiempo a tumbar el móvil
    const id = setInterval(() => {
      if (performance.now() < t0) return
      const w = ref.current?.contentWindow
      try { if (w.document.readyState === 'complete') { clearInterval(id); w.focus(); w.tpSonido?.(); P.go(w); return } } catch {}
      if (++n > 60) clearInterval(id)
    }, 100)
  }
  const upright = box && box.h > box.w * 1.15
  const turned = turn && upright
  return (
    <div className="ext-wrap" ref={wrap}>
      <div className={`ext-stage ${turned ? 'turned' : ''}`} style={turned ? { width: box.h, height: box.w, left: box.w } : undefined}>
        <iframe ref={ref} src={`/alumnos/${game.file}?v=9`} title={game.name} className="ext-frame" allow="autoplay; fullscreen" />
        {on && !done && !P.ownMute && <MuteBtn className="ext-mute" />}
        {!done && <button className="ext-quit" onClick={quit} aria-label="Salir">✕</button>}
        {game.turn && upright && !done && <button className="ext-turn" onClick={() => setTurn(!turn)}>{turned ? '↻' : '📱↻ Jugar en grande'}</button>}
      </div>
      {on && turned && done == null && <div className="turn-hint"><b>📱</b>Tumba el móvil</div>}
      {on && game.landscape && !game.turn && !done && <div className="rotate-hint">📱↻ Gira el móvil para jugar en grande</div>}
      {!on && <div className="ext-cover"><Ready title={game.name} music={P.music} stay={P.stay} cover={{ by: 'Hecho por los alumnos de Miguel', ...P.cover }} onGo={start}>{P.rules.map((r, i) => <p key={i}>{r}</p>)}</Ready></div>}
      {done != null && <div className="summary-wrap"><div className="summary glass"><h3>¡Partida terminada!</h3><div className="sum-total"><span>Puntos</span><b>{Math.round(done)}</b></div></div></div>}
    </div>
  )
}
