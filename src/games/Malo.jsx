import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Ready, HUD, Summary } from './common'
import { nochevieja } from './portadaArt'
import './malo/malo.css'

// La venganza de ???, el juego del 5 de enero: 1) a oscuras con una linterna, 2) cara a cara, hasta quitarle la capucha, 3) por dentro de Antonio,
// 4) Embolioman gigante en la Giralda y el súper ataque de los catorce. Va en 3D (src/games/malo). Si el móvil no puede con el 3D, sale la versión de antes.
const Antes = lazy(() => import('./Embolio'))

export default function Malo(p) {
  const { seed, theme = {}, onFinish, onParte } = p
  const cv = useRef(null), gl = useRef(null), marco = useRef(null), mod = useRef(null)
  const [estado, setEstado] = useState('carga') // carga → lista → juega → fin · sin3d
  const [hud, setHud] = useState({ left: null, total: 60, score: 0, n: 0 }), [letrero, setLetrero] = useState(null), [end, setEnd] = useState(null), [quiere, setQuiere] = useState(!!theme.directo)
  useEffect(() => {
    let fuera = false; import('./malo').then((m) => {
      if (fuera) return; if (!m.puede3d()) return setEstado('sin3d'); mod.current = m; m.cargaGente(); m.bajaVoces(); const ini = Date.now(), id = setInterval(() => { if (fuera) return clearInterval(id); if (m.genteLista() || Date.now() - ini > 6000) { clearInterval(id); setEstado('lista') } }, 60)
    }).catch((e) => { console.warn(e); if (!fuera) setEstado('sin3d') }); return () => { fuera = true }
  }, [])
  useEffect(() => { if (quiere && estado === 'lista') setEstado('juega') }, [quiere, estado])
  useEffect(() => {
    if (estado !== 'juega') return; let j = null
    try { j = mod.current.arranca({ gl: gl.current, cv: cv.current, seed, desde: theme.desde || 0, tope: () => Math.max(46, marco.current.getBoundingClientRect().bottom - cv.current.getBoundingClientRect().top + 4), onHud: setHud, onLetrero: setLetrero, onParte, onFin: (G) => setEnd(resumen(G)) }) } catch (e) { console.warn(e); setEstado('sin3d') }
    return () => j?.fin()
  }, [estado === 'juega'])
  if (estado === 'sin3d') return <Suspense fallback={<div className="loading">Cargando…</div>}><Antes {...p} tapado /></Suspense>
  if (!quiere) return (
    <Ready title={theme.gameName || 'La venganza de ???'} icon="🦹" music="mangas" stay={false} cover={{ bg: nochevieja(), tint: ['#c9b8ff', '#3a1a5a'], by: 'El malo de la liga', time: '9 min', props: ['🔦', '👁️', '🎁'] }} onGo={() => setQuiere(true)}>
      <p><b>1 · A oscuras.</b> ??? ha repartido al grupo por el patio de los Naranjos. <b>Arrastra la linterna</b> y encuéntralos. Si lo ves venir, <b>alúmbralo</b>.</p>
    </Ready>
  )
  if (estado !== 'juega') return <div className="loading">Apagando las luces…</div>
  return (
    <div className="ml-wrap">
      <div className="pz-hud" ref={marco}><HUD left={end ? null : hud.left} total={hud.total} score={hud.score} extra={null} /></div>
      <canvas ref={gl} className="ml-gl" /><canvas ref={cv} className="ml-canvas" />
      {hud.salta && !end && <div className="ml-skip">Toca para saltar</div>}
      {letrero && !end && <div className="phase-banner ml-letrero" key={letrero.i}><small>{letrero.tag}</small>{letrero.name}<span>{letrero.desc}</span></div>}
      {end && <Summary title={end.title} rows={end.rows} total={end.total} onDone={() => onFinish(end.total)} />}
    </div>
  )
}
function resumen(G) { return { total: Math.round(G.score), title: '¡Embolioman, disuelto!', rows: [['🔦 Amigos encontrados', `${G.amigos}/14`]] } }
