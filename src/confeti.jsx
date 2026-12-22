import { useEffect, useRef } from 'react'

// Confeti en canvas a pantalla completa. power: nº de papelitos; rain: si además sigue cayendo desde arriba (segundos)
const COLORS = ['#ffd45a', '#ff5a6e', '#7dffb0', '#7fd3ff', '#ffffff', '#ff9ad5']
export default function Confeti({ power = 130, rain = 0, y = 0.42 }) {
  const ref = useRef(null)
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const c = ref.current, w = c.clientWidth, h = c.clientHeight, d = Math.min(2, devicePixelRatio || 1), g = c.getContext('2d')
    c.width = w * d; c.height = h * d; g.scale(d, d)
    const bit = (top) => {
      const a = Math.random() * 6.283, v = 260 + Math.random() * 620
      return { x: top ? Math.random() * w : w / 2, y: top ? -14 : h * y, vx: top ? (Math.random() - 0.5) * 60 : Math.cos(a) * v * 0.75, vy: top ? 90 + Math.random() * 90 : Math.sin(a) * v - 260, s: 5 + Math.random() * 6, r: Math.random() * 6, vr: (Math.random() - 0.5) * 12, k: Math.random() * 6, c: COLORS[(Math.random() * COLORS.length) | 0] }
    }
    let bits = Array.from({ length: power }, () => bit(false)), last = performance.now(), t = 0, raf = 0, owed = 0
    const loop = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt
      if (t < rain) { owed += dt * 34; while (owed > 1) { bits.push(bit(true)); owed-- } }
      g.clearRect(0, 0, w, h)
      bits = bits.filter((b) => b.y < h + 20)
      for (const b of bits) {
        b.vx *= 1 - 1.5 * dt; b.vy += (b.vy < 190 ? 620 : -620) * dt; b.x += (b.vx + Math.sin(t * 3 + b.k) * 26) * dt; b.y += b.vy * dt; b.r += b.vr * dt
        g.save(); g.translate(b.x, b.y); g.rotate(b.r); g.scale(1, Math.cos(t * 7 + b.k)); g.fillStyle = b.c; g.fillRect(-b.s / 2, -b.s * 0.35, b.s, b.s * 0.7); g.restore()
      }
      if (bits.length || t < rain) raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [])
  return <canvas className="confeti" ref={ref} aria-hidden="true" />
}
