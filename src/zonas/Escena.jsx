import { useEffect, useRef, useState } from 'react'
import { sfx } from '../games/sfx'

const ALTO = 350, FONDO = 735 // lo que mide la escena de alto, siempre lo mismo, y el ancho del fondo. El centro está en x = 200
const quieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches

// Pone en marcha una escena sobre su fondo. El primer toque la lleva al final
export default function Escena({ crea, fondo, clave, onFin, onCuenta, children }) {
  const caja = useRef(null), lona = useRef(null), img = useRef(null), salta = useRef(null), [fin, setFin] = useState(false)
  useEffect(() => {
    let vivo = true, raf = 0, e = null, t0 = null, n = 0, acaba = false, dur = 0, V = null, dpr = 1, lento = 0, antes = 0
    setFin(false)
    const c = lona.current.getContext('2d')
    const mide = () => { const w = caja.current.clientWidth, h = caja.current.clientHeight, k = Math.min(h / ALTO, w / 600); dpr = Math.min(devicePixelRatio || 1, lento ? 1.25 : 2.5); lona.current.width = Math.round(w * dpr); lona.current.height = Math.round(h * dpr); const W = w / k, H = h / k, z = Math.max(1.03, W / FONDO, H / ALTO * 1.02), G = H * 0.7; V = { w, h, k, W, H, z, G, x0: 200 - W / 2, by: Math.max(H - ALTO * z, G - 246 * z) }; caja.current.parentNode.style.setProperty('--k', k); img.current.style.width = `${FONDO * z * k}px`; img.current.style.height = `${ALTO * z * k}px` }
    const acabar = () => { if (acaba) return; acaba = true; setFin(true); onFin?.() }
    const cuadro = (ahora) => {
      if (!vivo) return; raf = requestAnimationFrame(cuadro); if (!e) return; if (t0 == null) t0 = ahora
      // En un móvil que no llegue, se baja la densidad en vez de ir a tirones
      if (antes && ahora - antes > 40 && lento < 1 && (lento += 0.08) >= 1) mide(); antes = ahora
      dibuja((ahora - t0) / 1000)
    }
    const dibuja = (t) => {
      while (n < e.evs.length && e.evs[n][0] <= t) { if (t - e.evs[n][0] < 0.4) e.evs[n][1](); n++ }
      const a = e.cam(t), z = a.z, X = 200 * (1 - z) + a.x - V.x0, Y = (V.by + 190) * (1 - z) + a.y
      img.current.style.transform = `translate3d(${(X + (200 - (FONDO / 2) * V.z) * z) * V.k}px,${(Y + V.by * z) * V.k}px,0) scale(${z})`
      c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, lona.current.width, lona.current.height); const q = V.k * dpr * z; c.setTransform(q, 0, 0, q, X * V.k * dpr, Y * V.k * dpr)
      e.pinta(c, t, V); if (e.encima) { const p = V.k * dpr; c.setTransform(p, 0, 0, p, -V.x0 * p, 0); e.encima(c, t, V) } onCuenta?.(e.cuenta(t)); if (t >= dur) acabar()
    }
    salta.current = () => { if (!e || acaba) return false; const t = performance.now(); while (n < e.evs.length) { const [k, f] = e.evs[n++]; if (k > dur - 1.200) f() } t0 = t - (dur + 0.05) * 1000; acabar(); return true }
    mide(); const ro = new ResizeObserver(mide); ro.observe(caja.current)
    const listo = new Promise((si) => { const i = img.current; if (i.complete && i.naturalWidth) si(); else { i.onload = i.onerror = si } })
    Promise.all([crea(), Promise.race([listo, new Promise((r) => setTimeout(r, 1500))]), document.fonts?.load("900 20px 'Vollkorn SC'").catch(() => {})]).then(([x]) => { if (!vivo) return; e = x; dur = e.dur; if (quieto()) salta.current(); globalThis.__escena = { dur, T: e.T, pinta: (t) => { vivo = false; dibuja(t) } } })
    raf = requestAnimationFrame(cuadro)
    return () => { vivo = false; cancelAnimationFrame(raf); ro.disconnect() }
  }, [clave])
  return (
    <div className={`zo-escena ${fin ? 'fin' : ''}`} onClick={() => { if (salta.current?.()) sfx.tap() }}>
      <div className="plano" ref={caja}><img ref={img} src={fondo} alt="" draggable={false} /><canvas ref={lona} />{children?.arriba}</div>
      {children?.abajo?.(fin)}
    </div>
  )
}
