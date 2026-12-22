import { useEffect, useRef, useState } from 'react'
import { sfx } from './sfx'
import { musica } from './musica'
import { Ready, MuteBtn } from './portada'
export { Ready, MuteBtn }

export function useCountdown(seconds, running, onEnd) {
  const [left, setLeft] = useState(seconds)
  const endRef = useRef(onEnd); endRef.current = onEnd
  useEffect(() => {
    if (!running) return
    setLeft(seconds)
    const start = performance.now()
    const id = setInterval(() => {
      const l = Math.max(0, seconds - (performance.now() - start) / 1000)
      setLeft(l)
      if (l <= 0) { clearInterval(id); endRef.current?.() }
    }, 100)
    return () => clearInterval(id)
  }, [running, seconds])
  return left
}

// Fondo navideño reutilizable
export function Scene({ variant = 'night', children, className = '', back, ...rest }) {
  return (
    <div className={`scene sc-${variant} ${className}`} {...rest}>
      {back && <img className="sc-back" src={back} alt="" draggable={false} />}
      <div className="sc-snow" /><div className="sc-snow s2" />
      {variant === 'night' && <div className="sc-moon" />}
      {variant === 'aurora' && <div className="sc-aurora" />}
      {variant === 'cozy' && <div className="sc-garland">{'💡'.repeat(9)}</div>}
      {variant !== 'cozy' && (
        <svg className="sc-hills" viewBox="0 0 400 120" preserveAspectRatio="none">
          <path d="M0 70 Q80 30 160 60 T320 50 T400 60 V120 H0Z" fill="#dfe9f5" />
          <path d="M0 90 Q100 60 200 85 T400 80 V120 H0Z" fill="#f4f8fc" />
        </svg>
      )}
      <div className="sc-content">{children}</div>
    </div>
  )
}

// Barra superior: tiempo (con barra), extra y puntuación
export function HUD({ left, total, score, extra }) {
  const last = left != null && total && left < 11
  useEffect(() => { musica.hurry(!!last) }, [last]) // los últimos segundos, la música aprieta un poco
  return (
    <div className="hud2">
      <div className="hud2-row">
        {left != null && <span className={`pill ${left < 6 ? 'hot' : ''}`}>⏱️ {Math.ceil(left)}s</span>}
        {extra}
        <span className="pill gold">⭐ {Math.round(score)}</span>
        <MuteBtn />
      </div>
      {left != null && total && <div className="tbar"><div style={{ width: `${(left / total) * 100}%` }} /></div>}
    </div>
  )
}

// Resumen final; llama a onFinish con el botón o tras unos segundos
export function Summary({ rows, total, onDone, title = '¡Tiempo!' }) {
  const done = useRef(false)
  const [shown, setShown] = useState(0)
  const [canGo, setCanGo] = useState(false)
  const go = () => { if (!done.current) { done.current = true; onDone() } }
  useEffect(() => { musica.stop(0.6); sfx.end() }, [])
  useEffect(() => { // el total sube contando; se cierra solo a los 5 s o con el botón
    const t0 = performance.now()
    const id = setInterval(() => {
      const k = Math.min(1, (performance.now() - t0) / 900)
      setShown(Math.round(total * (1 - (1 - k) ** 3)))
      if (k >= 1) clearInterval(id)
    }, 40)
    const t1 = setTimeout(() => setCanGo(true), 900), t2 = setTimeout(go, 5000)
    return () => { clearInterval(id); clearTimeout(t1); clearTimeout(t2) }
  }, [])
  return (
    <div className="summary-wrap">
      <div className="summary glass">
        <h3>{title}</h3>
        {rows.map(([k, v], i) => <div key={i} className="sum-row"><span>{k}</span><b>{v}</b></div>)}
        <div className="sum-total"><span>Total</span><b>{shown}</b></div>
        <button className="sum-go" disabled={!canGo} onClick={go}><i />Continuar ▶</button>
      </div>
    </div>
  )
}

// Explosión de partículas en una posición (%)
export function Burst({ x, y, color = '#ffe066', text }) {
  return (
    <div className="burst" style={{ left: `${x}%`, top: `${y}%` }}>
      {Array.from({ length: 8 }, (_, i) => <i key={i} style={{ '--a': `${i * 45}deg`, background: color }} />)}
      {text && <b style={{ color }}>{text}</b>}
    </div>
  )
}
