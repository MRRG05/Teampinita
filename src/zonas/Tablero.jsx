import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { faceSrc } from '../caras'
import { corto } from '../casino'
import { REFUERZO, icono } from './arte'
import maqueta from './arte/tablero.webp'
import { VISTA } from './mapa'
import { destino, destinos, en, enBus, otro, suyos } from './reglas'

export const src = (j, mood = 'idle') => (j.extra ? REFUERZO[j.extra] : faceSrc(j.name, mood))
export const nom = (j) => (j.extra === 'muneco' ? 'Muñeco' : corto(j.name))
export const pc = (x) => `${Math.max(1, Math.min(99, Math.round(x * 100)))} %`
const CORONA = 'M2 14L1 3l6 4l5 -6l5 6l6 -4l-1 11z'
export const Corona = () => <svg className="zo-corona" viewBox="0 0 24 16" aria-hidden="true"><path d={CORONA} fill="#ffd21f" stroke="#7a4b05" strokeWidth="1.600" strokeLinejoin="round" /></svg>
export const Ico = ({ k, s = 20 }) => <svg className="zo-ico" width={s} height={s} viewBox="0 0 24 24" aria-hidden="true" dangerouslySetInnerHTML={{ __html: icono(k) }} />
export const Cara = ({ j, s = 38, mood, jefe }) => <span className={`zo-cara e${j.eq}`} style={{ width: s, height: s }}><i><img src={src(j, mood)} alt="" draggable={false} /></i>{jefe && <Corona />}</span>
// Un trozo de la maqueta, centrado en la zona z
export function Vista({ z, w = 64, h = w, ve = 104, className = '' }) {
  const k = w / ve
  return <span className={`zo-vista ${className}`} aria-hidden="true" style={{ width: w, height: h, backgroundImage: `url(${maqueta})`, backgroundSize: `${VISTA.w * k}px ${VISTA.h * k}px`, backgroundPosition: `${-(z.x - VISTA.x) * k + w / 2}px ${-(z.y - 4 - VISTA.y) * k + h / 2}px` }} />
}

// Ficha de cartón de pie sobre su peana, como en los juegos de mesa
function Ficha({ j, x, y, r, jefe, sel, onClick }) {
  return (
    <g transform={`translate(${x} ${y})`} className={`zo-ficha e${j.eq} ${sel ? 'sel' : ''}`} onClick={onClick}>
      <ellipse cx="2" cy={r + 3.6} rx={r * 0.95} ry="3" className="sombra" /><path d={`M${-r * 0.78} ${r - 0.5}h${r * 1.56}v3.200a${r * 0.78} 2.400 0 0 1 ${-r * 1.56} 0z`} className="peana" />
      <circle r={r + 1.500} className="aro" /><circle r={r - 0.300} className="fondo" /><image href={src(j)} x={-r * 1.12} y={-r * 1.06} width={r * 2.24} height={r * 2.24} clipPath="url(#zo-r)" />
      {jefe && <path transform={`translate(-6.500 ${-r - 8.500}) scale(.54)`} d={CORONA} fill="#ffd21f" stroke="#7a4b05" strokeWidth="1.800" strokeLinejoin="round" />}
    </g>
  )
}

const R = 9.4
// planes: [plan de ellas, plan de ellos], null el que no se puede ver. letreros: { zona: { txt, tono } }. ideas: { zona: { n, k } }
export default function Tablero({ S, M, T, planes, mio, sel, onZona, onCara, jefes = [], letreros = {}, ideas = {}, puede, marca, foco }) {
  const caja = useRef(null), hoja = useRef(null), v = useRef({ x: 0, y: 0, z: 1, w: 1, h: 1, min: 1 }), toque = useRef({ p: new Map(), fue: 0 })
  const D = sel != null ? destinos(S, M, sel) : null, plan = planes[mio], bus = sel != null && plan && S.rec[mio].transporte - enBus(S, M, { ...plan.ord, [sel]: S.pos[sel] }) > 0
  const vale = (i) => (D ? D[i] === 'pie' || (D[i] === 'bus' && bus) : puede ? puede(i) : true)

  const pinta = (suave) => {
    const a = v.current, k = a.w / VISTA.w, W = a.w * a.z, H = VISTA.h * k * a.z
    a.x = W < a.w ? (a.w - W) / 2 : Math.min(0, Math.max(a.w - W, a.x)); a.y = H < a.h ? (a.h - H) / 2 : Math.min(0, Math.max(a.h - H, a.y))
    const s = hoja.current.style; s.transition = suave ? 'transform .5s cubic-bezier(.3,.8,.3,1)' : 'none'; s.transform = `translate3d(${a.x}px,${a.y}px,0) scale(${a.z})`
    // letras y fichas crecen menos que el mapa, para que al acercarse se vea la maqueta
    s.setProperty('--fs', `${Math.min(15.5, 12.4 / Math.pow(a.z * k, 0.72)).toFixed(2)}px`)
  }
  const mira = (z, zoom, suave = true) => { const a = v.current, k = a.w / VISTA.w; a.z = zoom || a.z; a.x = a.w / 2 - (z.x - VISTA.x) * k * a.z; a.y = a.h / 2 - (z.y - VISTA.y) * k * a.z; pinta(suave) }
  const casa = (suave) => { const a = v.current; mira({ x: 200, y: M.zonas[M.base[mio]].y + (mio ? -110 : 110) }, a.w > 700 ? Math.max(a.min, 0.62) : 1, suave) } // tu lado del tablero
  const todo = () => mira({ x: 200, y: 323 }, v.current.min)
  useLayoutEffect(() => {
    const mide = () => { const r = caja.current.getBoundingClientRect(), a = v.current, nuevo = a.w === 1; a.w = r.width; a.h = r.height; a.min = Math.min(1, (r.height / r.width) * (VISTA.w / VISTA.h)); hoja.current.style.width = `${a.w}px`; hoja.current.style.height = `${(a.w * VISTA.h) / VISTA.w}px`; if (nuevo) casa(false); else pinta() }
    mide(); const ro = new ResizeObserver(mide); ro.observe(caja.current); return () => ro.disconnect()
  }, [])
  useEffect(() => { if (foco?.todo) todo(); else if (foco?.casa) casa(true); else if (foco) mira(M.zonas[foco.z], Math.max(v.current.z, foco.zoom || 1)) }, [foco])
  useEffect(() => {
    const el = caja.current, t = toque.current
    const zoom = (f, cx, cy) => { const a = v.current, n = Math.min(3.4, Math.max(a.min, a.z * f)), q = n / a.z; a.x = cx - (cx - a.x) * q; a.y = cy - (cy - a.y) * q; a.z = n; pinta() }
    const pto = (e) => { const r = el.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] }
    const baja = (e) => { if (e.target.closest('.zo-lupa')) return; if (!t.p.size) t.fue = 0; t.p.set(e.pointerId, pto(e)) }
    const mueve = (e) => {
      const a = t.p.get(e.pointerId); if (!a) return
      const b = pto(e), o = [...t.p.entries()].find(([k]) => k !== e.pointerId)?.[1]
      t.fue += Math.hypot(b[0] - a[0], b[1] - a[1]); if (t.fue < 7) return
      if (!el.hasPointerCapture(e.pointerId)) try { el.setPointerCapture(e.pointerId) } catch { /* el dedo ya no está */ }
      if (o) { const d0 = Math.hypot(a[0] - o[0], a[1] - o[1]), d1 = Math.hypot(b[0] - o[0], b[1] - o[1]), mx = (b[0] + o[0]) / 2, my = (b[1] + o[1]) / 2; v.current.x += (b[0] - a[0]) / 2; v.current.y += (b[1] - a[1]) / 2; zoom(d1 / (d0 || 1), mx, my) } else { v.current.x += b[0] - a[0]; v.current.y += b[1] - a[1]; pinta() }
      t.p.set(e.pointerId, b)
    }
    const sube = (e) => { t.p.delete(e.pointerId) }
    const rueda = (e) => { e.preventDefault(); if (e.ctrlKey || Math.abs(e.deltaY) > 40) zoom(Math.exp(-e.deltaY * 0.0022), ...pto(e)); else { v.current.y -= e.deltaY; v.current.x -= e.deltaX; pinta() } }
    const clic = (e) => { if (t.fue >= 7) { e.stopPropagation(); e.preventDefault() } } // era arrastrar, no tocar
    el.addEventListener('pointerdown', baja); el.addEventListener('pointermove', mueve); for (const k of ['pointerup', 'pointercancel']) el.addEventListener(k, sube); el.addEventListener('wheel', rueda, { passive: false }); el.addEventListener('click', clic, true); el.zoom = (f) => zoom(f, v.current.w / 2, v.current.h / 2)
    return () => { el.removeEventListener('pointerdown', baja); el.removeEventListener('pointermove', mueve); for (const k of ['pointerup', 'pointercancel']) el.removeEventListener(k, sube); el.removeEventListener('wheel', rueda); el.removeEventListener('click', clic, true) }
  }, [])

  const flechas = useMemo(() => {
    const F = {}
    planes.forEach((p, e) => { if (p) for (const j of suyos(S, e)) { const a = S.pos[j.id], b = destino(S, p, j.id); if (a !== b) { const f = (F[`${e}-${a}-${b}`] ||= { e, a, b, n: 0, bus: 0 }); f.n++; if (destinos(S, M, j.id)[b] === 'bus') f.bus = 1 } } })
    return Object.values(F)
  }, [S, planes])
  const dos = planes[0] && planes[1]

  return (
    <div className="zo-mesa" ref={caja}>
      <div className="zo-hoja3d" ref={hoja}>
        <img src={maqueta} alt="" draggable={false} />
        <svg viewBox={`${VISTA.x} ${VISTA.y} ${VISTA.w} ${VISTA.h}`} role="group" aria-label="Tablero">
          <defs><clipPath id="zo-r"><circle r={R - 0.3} /></clipPath></defs>
          <text x="200" y="-52" className="rotulo">{T.titulo[0]}</text><text x="200" y="-37" className="rotulo dos">{T.titulo[1]}</text>
          {M.d.map((d, i) => {
            const z = M.zonas[i], ok = vale(i), o = S.o[i]
            return <g key={i} className={`zona e${o ?? 'x'} ${ok ? (D || puede ? 'puede' : '') : 'no'} ${marca === i ? 'marca' : ''}`}><path d={d} className="linde b" /><path d={d} className="linde" onClick={() => onZona(i)} role="button" aria-label={z.n} tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && onZona(i)} /></g>
          })}
          {flechas.map((f) => {
            const A = M.zonas[f.a], B = M.zonas[f.b], x1 = A.x, y1 = A.y + 14, dx = B.x - x1, dy = B.y - y1, c = f.e ? 0.15 : -0.15, cx = (x1 + B.x) / 2 - dy * c, cy = (y1 + B.y) / 2 + dx * c, l = Math.hypot(B.x - cx, B.y - cy), ex = B.x - ((B.x - cx) / l) * 24, ey = B.y - ((B.y - cy) / l) * 24, ang = (Math.atan2(B.y - cy, B.x - cx) * 180) / Math.PI, d = `M${x1} ${y1}Q${cx} ${cy} ${ex} ${ey}`
            return <g key={`${f.e}-${f.a}-${f.b}`} className={`flecha ${dos ? `e${f.e}` : S.o[f.b] === f.e ? 'va' : 'oro'} ${f.bus ? 'bus' : ''}`}><path d={d} className="b" style={{ strokeWidth: 7 + f.n * 1.4 }} /><path d={d} className="f" style={{ strokeWidth: 4 + f.n * 1.4 }} /><path transform={`translate(${ex} ${ey}) rotate(${ang})`} d="M-5 -10L13 0L-5 10L-1 0z" className="p" /></g>
          })}
          {M.zonas.map((z, i) => {
            const g = en(S, i), n = g.length, paso = n > 1 ? Math.min(20.500, 104 / (n - 1)) : 0, let1 = letreros[i], id = ideas[i], acero = planes.some((p, e) => p?.acero.includes(i) && S.o[i] === e), casa = z.base != null, y = casa ? 43 : 28
            return (
              <g key={i} transform={`translate(${z.x} ${z.y})`} className={`sitio ${vale(i) ? '' : 'apaga'}`}>
                <g className="paso">
                  <g className={`nombre e${S.o[i] ?? 'x'}`} transform={`translate(0 ${casa ? -39 : -36})`}><text>{z.n}</text></g>
                  {z.v && <g transform="translate(-34 35)"><circle r="8" className={`coin ${z.v > 1 ? 'gorda' : ''}`} /><circle r="6" className="coin2" /><text y="3.900">{z.v}</text></g>}
                  {z.t && <g transform="translate(34 35)"><circle r="8" className="coin" /><svg x="-6" y="-6" width="12" height="12" viewBox="0 0 24 24" dangerouslySetInnerHTML={{ __html: icono(z.t) }} /></g>}
                  {acero && <g transform="translate(-37 -16)"><path d="M0 -10l9 3v6q0 8 -9 12q-9 -4 -9 -12v-6z" className="escudo" /><svg x="-6" y="-7" width="12" height="12" viewBox="0 0 24 24" dangerouslySetInnerHTML={{ __html: icono('acero') }} /></g>}
                </g>
                {g.map((j, k) => <Ficha key={j.id} j={j} x={(k - (n - 1) / 2) * paso} y={y} r={R} jefe={jefes.includes(j.id)} sel={sel === j.id} onClick={() => onCara(j)} />)}
                {let1 && <g className={`letrero ${let1.tono}`} transform="translate(0 -20)"><rect x="-21" y="-8" width="42" height="16" rx="3" /><text y="4.200">{let1.txt}</text></g>}
                {id && <g className="idea" transform="translate(37 -18)"><path d="M-10 -10h20v16h-7l-4 6l-1 -6h-8z" /><text y="2.400">{id.n}</text></g>}
              </g>
            )
          })}
        </svg>
      </div>
      <div className="zo-lupa"><button className="entero" onClick={() => (v.current.z < v.current.min + 0.02 ? casa(true) : todo())} aria-label="Ver el tablero entero o tu lado"><svg viewBox="0 0 24 24" width="20"><path d="M3 9v-6h6M21 9v-6h-6M3 15v6h6M21 15v6h-6" fill="none" stroke="currentColor" strokeWidth="2.800" strokeLinejoin="round" strokeLinecap="round" /></svg></button><button onClick={() => caja.current.zoom(1.5)} aria-label="Acercar">+</button><button onClick={() => caja.current.zoom(1 / 1.5)} aria-label="Alejar">−</button></div>
    </div>
  )
}
