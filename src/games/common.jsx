import { useEffect, useRef, useState } from 'react'
import { sfx, isMuted, setMuted } from './sfx'

export function useCountdown(seconds, running, onEnd) {
  const [left, setLeft] = useState(seconds)
  const endRef = useRef(onEnd); endRef.current = onEnd
  useEffect(() => {
    if (!running) return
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
export function Scene({ variant = 'night', children, className = '', ...rest }) {
  return (
    <div className={`scene sc-${variant} ${className}`} {...rest}>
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

// Pantalla de presentación con cuenta atrás
export function Ready({ title, icon, variant = 'night', children, onGo }) {
  const [n, setN] = useState(null)
  useEffect(() => {
    if (n == null) return
    if (n === 0) { sfx.start(); onGo(); return }
    sfx.count()
    const t = setTimeout(() => setN(n - 1), 700)
    return () => clearTimeout(t)
  }, [n])
  return (
    <Scene variant={variant}>
      {n != null
        ? <div className="ready"><div key={n} className="big-count">{n || '¡YA!'}</div></div>
        : <div className="ready">
            {icon && <div className="ready-icon">{icon}</div>}
            <h2>{title}</h2>
            <div className="how glass">{children}</div>
            <button className="btn primary big" onClick={() => setN(3)}>¡Empezar!</button>
          </div>}
    </Scene>
  )
}

// Resumen final; llama a onFinish tras unos segundos
export function Summary({ rows, total, onDone, title = '¡Tiempo!' }) {
  const done = useRef(false)
  useEffect(() => { sfx.end() }, [])
  useEffect(() => { const t = setTimeout(() => { if (!done.current) { done.current = true; onDone() } }, 3000); return () => clearTimeout(t) }, [])
  return (
    <div className="summary-wrap">
      <div className="summary glass">
        <h3>{title}</h3>
        {rows.map(([k, v], i) => <div key={i} className="sum-row"><span>{k}</span><b>{v}</b></div>)}
        <div className="sum-total"><span>Total</span><b>{Math.round(total)}</b></div>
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

// Botón de silencio (se recuerda entre partidas)
export function MuteBtn() {
  const [m, setM] = useState(isMuted())
  return <button className="pill mute" onPointerDown={(e) => { e.stopPropagation(); setMuted(!m); setM(!m) }}>{m ? '🔇' : '🔊'}</button>
}
