import { useEffect, useRef, useState } from 'react'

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

export function HUD({ left, score, extra }) {
  return (
    <div className="hud">
      {left != null && <span>⏱️ {Math.ceil(left)}s</span>}
      {extra}
      <span>⭐ {Math.round(score)}</span>
    </div>
  )
}

export function Ready({ title, children, onGo }) {
  const [n, setN] = useState(null)
  useEffect(() => {
    if (n == null) return
    if (n === 0) { onGo(); return }
    const t = setTimeout(() => setN(n - 1), 700)
    return () => clearTimeout(t)
  }, [n])
  if (n != null) return <div className="ready"><div className="big-count">{n || '¡YA!'}</div></div>
  return (
    <div className="ready">
      <h2>{title}</h2>
      <div className="how">{children}</div>
      <button className="btn primary big" onClick={() => setN(3)}>¡Empezar!</button>
    </div>
  )
}
