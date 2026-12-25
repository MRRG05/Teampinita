import { useEffect, useRef, useState } from 'react'
import { faceSrc } from '../caras'
import { sfx } from '../games/sfx'
import { REFUERZO } from './arte'

// Un fondo por sitio, pintado con la maqueta (scripts/tablero/pinta.mjs --escenas)
const F = import.meta.glob('./arte/escenas/*.webp', { eager: true, query: '?url', import: 'default' })
export const fondoDe = (d) => (globalThis.ZONAS_ESCENAS ? `${globalThis.ZONAS_ESCENAS}${d}.webp` : F[`./arte/escenas/${d}.webp`])
const ALTO = 616 // del fondo, con 400 de ancho
const quieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches

// Las caras se pintan una vez en un canvas y de ahí sale también el color de su ropa, para el resto del cuerpo
const listas = new Map()
export function carga(j) {
  const k = j.extra || j.name; if (listas.has(k)) return listas.get(k)
  const una = (src) => new Promise((si) => { const i = new Image(); i.onload = () => { const c = document.createElement('canvas'); c.width = c.height = 240; c.getContext('2d').drawImage(i, 0, 0, 240, 240); si(c) }; i.onerror = () => si(null); i.src = src })
  const p = Promise.all(j.extra ? [una(REFUERZO[j.extra])] : ['idle', 'happy'].map((m) => una(faceSrc(j.name, m)))).then((cara) => {
    let color = { reno: '#b9783f', muneco: '#fbfdff', elfo: '#2f9a56', pinguino: '#26323f' }[j.extra]
    if (!color) try { const [r, g, b] = cara[0].getContext('2d').getImageData(120, 224, 1, 1).data; color = `rgb(${r},${g},${b})` } catch { color = '#7a8896' }
    return { cara, color }
  })
  listas.set(k, p); return p
}

// Pone en marcha una escena sobre su fondo. El primer toque la lleva al final
export default function Escena({ crea, fondo, clave, onFin, onCuenta, children }) {
  const caja = useRef(null), lona = useRef(null), img = useRef(null), salta = useRef(null), [fin, setFin] = useState(false)
  useEffect(() => {
    let vivo = true, raf = 0, e = null, t0 = null, n = 0, acaba = false, dur = 0, V = null, dpr = 1, lento = 0, antes = 0
    setFin(false)
    const c = lona.current.getContext('2d')
    const mide = () => { const w = caja.current.clientWidth, h = caja.current.clientHeight; dpr = Math.min(devicePixelRatio || 1, lento ? 1.25 : 2.5); lona.current.width = Math.round(w * dpr); lona.current.height = Math.round(h * dpr); const k = w / 400, H = h / k, z = Math.max(1.04, (H + 14) / ALTO), G = Math.min(452, H - 128); V = { w, h, k, H, z, G, by: Math.min(0, Math.max(H - ALTO * z, G - 428)) }; img.current.style.width = `${w * z}px`; img.current.style.height = `${ALTO * z * k}px` }
    const acabar = () => { if (acaba) return; acaba = true; setFin(true); onFin?.() }
    const cuadro = (ahora) => {
      if (!vivo) return; raf = requestAnimationFrame(cuadro); if (!e) return; if (t0 == null) t0 = ahora
      // En un móvil que no llegue, se baja la densidad en vez de ir a tirones
      if (antes && ahora - antes > 40 && lento < 1 && (lento += 0.08) >= 1) mide(); antes = ahora
      dibuja((ahora - t0) / 1000)
    }
    const dibuja = (t) => {
      while (n < e.evs.length && e.evs[n][0] <= t) { if (t - e.evs[n][0] < 0.4) e.evs[n][1](); n++ }
      const a = e.cam(t), z = a.z, X = 200 * (1 - z) + a.x, Y = (V.by + 235) * (1 - z) + a.y
      img.current.style.transform = `translate3d(${(X + (400 - 400 * V.z) / 2 * z) * V.k}px,${(Y + V.by * z) * V.k}px,0) scale(${z})`
      c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, lona.current.width, lona.current.height); const q = V.k * dpr * z; c.setTransform(q, 0, 0, q, X * V.k * dpr, Y * V.k * dpr)
      e.pinta(c, t, V); onCuenta?.(e.cuenta(t)); if (t >= dur) acabar()
    }
    salta.current = () => { if (!e || acaba) return false; const t = performance.now(); while (n < e.evs.length) { const [k, f] = e.evs[n++]; if (k > dur - 1.200) f() } t0 = t - (dur + 0.05) * 1000; acabar(); return true }
    mide(); const ro = new ResizeObserver(mide); ro.observe(caja.current)
    const listo = new Promise((si) => { const i = img.current; if (i.complete && i.naturalWidth) si(); else { i.onload = i.onerror = si } })
    Promise.all([crea(), Promise.race([listo, new Promise((r) => setTimeout(r, 1500))]), document.fonts?.load("900 20px 'Vollkorn SC'").catch(() => {})]).then(([x]) => { if (!vivo) return; e = x; dur = e.dur; if (quieto()) salta.current(); globalThis.__escena = { dur, T: e.T, pinta: (t) => { vivo = false; dibuja(t) } } })
    raf = requestAnimationFrame(cuadro)
    return () => { vivo = false; cancelAnimationFrame(raf); ro.disconnect() }
  }, [clave])
  return (
    <div className="zo-escena" onClick={() => { if (salta.current?.()) sfx.tap() }}>
      <div className="plano" ref={caja}><img ref={img} src={fondo} alt="" draggable={false} /><canvas ref={lona} />{children?.arriba}</div>
      {children?.abajo?.(fin)}
    </div>
  )
}
