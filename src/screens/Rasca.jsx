import { useEffect, useRef, useState } from 'react'
import Confeti from '../confeti'
import { fanfarria } from '../fanfarria'
import { sfx } from '../games/sfx'
import { Titulo } from '../games/portada'
import { notify, useOcupado } from '../ui'
import { Pin } from './CasinoHoy'

const CIFRAS = [10, 20, 30, 50, 75, 100]
const mezcla = (a) => a.map((x) => [Math.random(), x]).sort((x, y) => x[0] - y[0]).map((x) => x[1])
// Seis casillas: la cifra del premio sale tres veces; las demás, dos como mucho
const casillas = (premio) => {
  const otras = mezcla(CIFRAS.filter((x) => x !== premio))
  return mezcla(premio ? [premio, premio, premio, otras[0], otras[1], otras[2]] : [otras[0], otras[0], otras[1], otras[1], otras[2], otras[3]])
}

// Rasca y gana gratis: el botón va bajo el saldo, a mano en todas las salas. El premio lo decide el servidor antes de rascar.
export default function Rasca({ A, d, reload, setHold }) {
  const [boleto, setBoleto] = useState(null)
  const [busy, setBusy] = useState(false)
  useOcupado(busy || !!boleto)
  const hay = d.rasca > 0
  async function coger() {
    setBusy(true); setHold(d.yo.saldo)
    try { const { premio, quedan } = await A.rasca(); setBoleto({ id: Date.now(), premio, quedan, c: casillas(premio) }); sfx.tap() } catch (e) { setHold(null); setBoleto(null); notify(e.message) }
    reload(); setBusy(false)
  }
  return (
    <>
      <button className={`rc-boton ${hay ? 'on' : ''}`} disabled={!hay || busy} onClick={coger}>🎟️ {hay ? 'Rasca y gana gratis' : 'Mañana, 3 rascas más'}{hay && <em>{d.rasca}</em>}</button>
      {boleto && <Boleto key={boleto.id} b={boleto} busy={busy} onVer={() => setHold(null)} onOtro={coger} onClose={() => { setHold(null); setBoleto(null) }} />}
    </>
  )
}

function Boleto({ b, busy, onVer, onOtro, onClose }) {
  const [fin, setFin] = useState(false)
  const cv = useRef(null), R = useRef({ hechas: new Set(), last: null })
  useEffect(() => { // la capa plateada
    const c = cv.current, k = Math.min(2, devicePixelRatio || 1), w = c.clientWidth, h = c.clientHeight, g = c.getContext('2d')
    c.width = w * k; c.height = h * k; g.scale(k, k)
    const f = g.createLinearGradient(0, 0, w, h); f.addColorStop(0, '#d9dde3'); f.addColorStop(0.5, '#aab1bb'); f.addColorStop(1, '#d3d8df')
    g.fillStyle = f; g.fillRect(0, 0, w, h)
    g.font = '22px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.globalAlpha = 0.55
    for (let y = 0; y < 5; y++) for (let x = 0; x < 7; x++) g.fillText('🍍', ((x + (y % 2 ? 0.75 : 0.25)) * w) / 7, ((y + 0.5) * h) / 5)
    g.globalAlpha = 1; g.globalCompositeOperation = 'destination-out'; g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = 44
  }, [])
  function ver() {
    if (fin) return
    setFin(true); onVer(); b.premio ? fanfarria.tachan(true) : sfx.bad()
  }
  function rasca(e) {
    if (fin || (e.type === 'pointermove' && !R.current.last)) return
    const c = cv.current, r = c.getBoundingClientRect(), g = c.getContext('2d'), k = c.clientWidth / r.width, x = (e.clientX - r.left) * k, y = (e.clientY - r.top) * k, p = R.current.last || [x, y]
    if (e.type === 'pointerdown') { c.setPointerCapture?.(e.pointerId); sfx.tap() }
    g.beginPath(); g.moveTo(...p); g.lineTo(x + 0.1, y); g.stroke()
    // cuánto se ha rascado: cuadrícula de 12 x 8 por la que ha pasado el dedo
    const n = Math.max(1, Math.ceil(Math.hypot(x - p[0], y - p[1]) / 12))
    for (let i = 0; i <= n; i++) { const u = p[0] + ((x - p[0]) * i) / n, v = p[1] + ((y - p[1]) * i) / n; for (const [a, o] of [[0, 0], [14, 0], [-14, 0], [0, 14], [0, -14]]) { const q = Math.floor(((u + a) / c.clientWidth) * 12), w = Math.floor(((v + o) / c.clientHeight) * 8); if (q >= 0 && q < 12 && w >= 0 && w < 8) R.current.hechas.add(q * 8 + w) } }
    R.current.last = [x, y]
    if (R.current.hechas.size > 62) ver()
  }
  const suelta = () => { R.current.last = null }
  return (
    <div className="modal-bg" role="dialog" aria-modal="true" aria-label="Rasca y gana">
      <div className="modal center rc-boleto">
        <Titulo text="Rasca y gana" />
        <p className="rc-como">Tres cifras iguales y te las llevas</p>
        <div className="rc-zona">
          <div className="rc-casillas">{b.c.map((n, i) => <span key={i} className={fin && b.premio === n ? 'si' : ''}><Pin n={n} /></span>)}</div>
          <canvas ref={cv} className={fin ? 'fuera' : ''} onPointerDown={rasca} onPointerMove={rasca} onPointerUp={suelta} onPointerCancel={suelta} />
        </div>
        <div className="rc-pie" aria-live="polite">
          {fin ? <><p>{b.premio ? <>¡Te llevas <Pin n={b.premio} />!</> : 'Esta vez no ha tocado'}</p><button className="cs-go" disabled={busy} onClick={!b.premio && b.quedan > 0 ? onOtro : onClose}>{b.premio ? 'Me las llevo' : b.quedan > 0 ? 'A por otro' : 'Mañana más'}</button></>
            : <><p>Pasa el dedo por encima</p><button className="rl-otra" onClick={ver}>Destaparlo todo</button></>}
        </div>
      </div>
      {fin && b.premio > 0 && <Confeti power={b.premio >= 50 ? 200 : 110} y={0.4} />}
    </div>
  )
}
