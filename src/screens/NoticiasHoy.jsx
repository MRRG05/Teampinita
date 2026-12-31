import { Suspense, useEffect, useState } from 'react'
import { marcar, vistos } from '../casino'
import { rawCtx } from '../games/sfx'
import { pinaBoca, pinaCabeza, pinaCuerpo } from '../noticiasArt'
import { perezoso } from '../perezoso'
import { notify } from '../ui'
import { fmtEse } from '../util'
import './noticias.css'

const trae = () => import('./Noticias'), Noticias = perezoso(trae)

// La tarjeta de PiñaNews en «Hoy». Hay una edición por jornada: sale media hora después de la gala y dura hasta la siguiente. Sin aviso ni ventana: quien quiera, le da.
export function NoticiasHoy({ A, me, goWall }) {
  const [n, setN] = useState(() => { const x = A.visto('get_noticias'); return x?.on ? x : null }), [b, setB] = useState(null), [abre, setAbre] = useState(false)
  useEffect(() => {
    const mira = (edad) => { if (document.visibilityState === 'visible') A.noticias(edad).then((x) => setN(x?.on ? x : null)).catch(() => {}) }
    const vuelve = () => mira(60000)
    vuelve()
    const i = setInterval(vuelve, 5 * 60000)
    document.addEventListener('visibilitychange', vuelve)
    return () => { clearInterval(i); document.removeEventListener('visibilitychange', vuelve) }
  }, [A])
  if (!n) return null
  const nueva = vistos(me.id).noticias !== n.dia
  const ver = async () => {
    rawCtx() // el sonido se desbloquea con este toque
    setAbre(true)
    try { const [x] = await Promise.all([A.board(), trae().catch(() => {})]); setB({ n, b: x }); marcar(me.id, 'noticias', n.dia) } catch (e) { notify(e.message) }
    setAbre(false)
  }
  return (
    <>
      <button className="panel nt-hoy" onClick={ver} disabled={abre}>
        <span aria-hidden="true">{[pinaCuerpo(), pinaCabeza('alegre'), pinaBoca('poco')].map((s) => <img key={s} src={s} alt="" draggable={false} />)}</span>
        <span><b>PIÑA<i>NEWS</i>{nueva && <em>Nuevo</em>}</b><small>{abre ? 'Entrando en el plató…' : `Lo del ${fmtEse(n.dia)}, con la Señorita Piña`}</small></span><u aria-hidden="true">▶</u>
      </button>
      {b && <Suspense fallback={null}><Noticias {...b} me={me} onClose={() => setB(null)} goWall={() => { setB(null); goWall() }} /></Suspense>}
    </>
  )
}
