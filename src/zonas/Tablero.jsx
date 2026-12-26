import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { faceSrc } from '../caras'
import { corto } from '../casino'
import { lookDe } from '../looks'
import { gorroSrc } from '../tiendaArt'
import { Pliegue } from './Apertura'
import { REFUERZO, icono } from './arte'
import { CIFRAS } from './config'
import { H, VISTA, W as ANCHO } from './mapa'
import { completo, destinos, en, esPicaro, orden, suyos } from './reglas'
import { usePantalla } from './pantalla'
import { tablero } from './sitio'
import { useGirado } from './Tumbado'

export const src = (j, mood = 'idle') => (j.extra ? REFUERZO[j.extra] : faceSrc(j.name, mood))
// El gorro de la tienda, que en la app también va por encima de la cara
export const gorro = (j) => (j.extra ? null : gorroSrc(lookDe(j.name)?.gorro))
export const nom = (j) => (j.extra === 'muneco' ? 'Muñeco' : corto(j.name))
export const pc = (x) => `${Math.max(1, Math.min(99, Math.round(x * 100)))} %`
const ANTIFAZ = 'M-22 -7Q-10 -14 0 -8Q10 -14 22 -7Q22 6 11 5Q3 4 0 -2Q-3 4 -11 5Q-22 6 -22 -7zM-13 -4.500a4.500 3.200 0 1 0 9 0a4.500 3.200 0 1 0 -9 0zM4 -4.500a4.500 3.200 0 1 0 9 0a4.500 3.200 0 1 0 -9 0z'
export const Antifaz = ({ s = 22 }) => <svg viewBox="-24 -16 48 24" width={s} height={s / 2} aria-hidden="true"><path d={ANTIFAZ} fill="currentColor" fillRule="evenodd" /></svg>
const CORONA = 'M2 14L1 3l6 4l5 -6l5 6l6 -4l-1 11z'
export const Corona = () => <svg className="zo-corona" viewBox="0 0 24 16" aria-hidden="true"><path d={CORONA} fill="#ffd21f" stroke="#7a4b05" strokeWidth="1.600" strokeLinejoin="round" /></svg>
export const Ico = ({ k, s = 20 }) => <svg className="zo-ico" width={s} height={s} viewBox="0 0 24 24" aria-hidden="true" dangerouslySetInnerHTML={{ __html: icono(k) }} />
export const Cara = ({ j, s = 38, mood, jefe }) => <span className={`zo-cara e${j.eq}`} style={{ width: s, height: s }}><i><img src={src(j, mood)} alt="" draggable={false} /></i>{gorro(j) && <img className="gorro" src={gorro(j)} alt="" draggable={false} />}{jefe && <Corona />}</span>
// Un trozo de la maqueta, centrado en la zona z
export function Vista({ z, w = 64, h = w, ve = 104, className = '' }) {
  const k = w / ve
  return <span className={`zo-vista ${className}`} aria-hidden="true" style={{ width: w, height: h, backgroundImage: `url(${tablero()})`, backgroundSize: `${VISTA.w * k}px ${VISTA.h * k}px`, backgroundPosition: `${-(z.x - VISTA.x) * k + w / 2}px ${-(z.y - 4 - VISTA.y) * k + h / 2}px` }} />
}

// Ficha de cartón de pie sobre su peana, como en los juegos de mesa. La de quien mira (yo) es más grande y dorada, con su halo y su «Tú»; la que se busca desde una carta también lleva halo. El resto enseña su nombre al acercarse
function Ficha({ j, x, y, r, jefe, sel, picaro, yo, busca, cae, onClick }) {
  const t = yo ? 'Tú' : nom(j), w = t.length * 2.1 + 5
  return (
    <g transform={`translate(${x} ${y})`} className={`zo-ficha e${j.eq} ${sel ? 'sel' : ''} ${picaro || ''} ${yo ? 'yo' : ''} ${busca ? 'busca' : ''}`} onClick={onClick} role="button" aria-label={yo ? 'Tu ficha' : nom(j)}><g className="grande">{(yo || busca) && <><circle r={r * 1.35} className="halo" /><circle r={r * 1.35} className="halo dos" /></>}<g className="cuerpo" style={cae == null ? null : { animationDelay: `${300 + cae * 62}ms` }}>
      <ellipse cx="2" cy={r + 3.6} rx={r * 0.95} ry="3" className="sombra" /><path d={`M${-r * 0.78} ${r - 0.5}h${r * 1.56}v3.200a${r * 0.78} 2.400 0 0 1 ${-r * 1.56} 0z`} className="peana" />
      <circle r={r + 1.500} className="aro" /><circle r={r - 0.300} className="fondo" /><image href={src(j)} x={-r * 1.12} y={-r * 1.06} width={r * 2.24} height={r * 2.24} clipPath="url(#zo-r)" />{gorro(j) && <image href={gorro(j)} x={-r * 1.307} y={-r * 1.471} width={r * 2.613} height={r * 2.651} />}
      {picaro && <path transform={`translate(0 ${-r * 0.13}) scale(${r / 27})`} d={ANTIFAZ} fill="#1f1633" stroke="#fff" strokeWidth="1.500" fillRule="evenodd" />}
      {jefe && <path transform={`translate(-6.500 ${-r - 8.500}) scale(.54)`} d={CORONA} fill="#ffd21f" stroke="#7a4b05" strokeWidth="1.800" strokeLinejoin="round" />}
      <g className="quien" transform={`translate(0 ${r + 2.5})`}><rect x={-w} y="-4.500" width={w * 2} height="9" rx="4.500" /><text y="2.700">{t}</text></g>
    </g></g></g>
  )
}

const R = 14
const DADO = 'M-6 -6h12v12h-12z' // el dado que presta quien apoya
// planes: [plan de ellas, plan de ellos], null el que no se puede ver. validas: { zona: 'pie' | 'bus' | 'apoyo' }, las que se pueden tocar ahora. letreros: { zona: { txt, tono } }. yo: la persona que mira. busca: la que se quiere localizar. mio: equipo de quien mira, que es quien ve a su pícaro; el del rival solo sale si se ha dejado ver
const Trazo = ({ d }) => <svg viewBox="0 0 24 24" width="20"><path d={d} fill="none" stroke="currentColor" strokeWidth="2.800" strokeLinejoin="round" strokeLinecap="round" /></svg>

export default function Tablero({ S, M, T, mio, yo, busca, planes, sel, onZona, onCara, jefes = [], letreros = {}, validas, marca, foco, entra, children }) {
  const caja = useRef(null), hoja = useRef(null), v = useRef({ x: 0, y: 0, z: 1, w: 1, h: 1, min: 1 }), toque = useRef({ p: new Map(), fue: 0 })
  const girado = useRef(false); girado.current = useGirado(); const llena = usePantalla(), vale = (i) => !validas || !!validas[i]

  const pinta = (suave) => {
    const a = v.current, k = a.w / VISTA.w, W = a.w * a.z, H = VISTA.h * k * a.z
    a.x = W < a.w ? (a.w - W) / 2 : Math.min(0, Math.max(a.w - W, a.x)); a.y = H < a.h ? (a.h - H) / 2 : Math.min(0, Math.max(a.h - H, a.y))
    caja.current.dataset.cerca = a.z * k >= 1.3 ? 1 : 0 // de cerca, cada ficha con su nombre
    caja.current.dataset.movido = a.tocado ? 1 : 0 // el botón de ver el tablero entero solo sale si te has acercado
    const s = hoja.current.style; s.transition = suave ? 'transform .5s cubic-bezier(.3,.8,.3,1)' : 'none'; s.transform = `translate3d(${a.x}px,${a.y}px,0) scale(${a.z})`
    // letras y fichas crecen menos que el mapa, para que al acercarse se vea la maqueta
    s.setProperty('--gr', Math.min(1.85, Math.max(1.2, 1.24 / Math.pow(a.z * k, 0.75))).toFixed(2)) // la ficha propia, siempre a la vista
    s.setProperty('--fs', `${Math.min(17, 13.6 / Math.pow(a.z * k, 0.72)).toFixed(2)}px`)
  }
  const mira = (z, zoom, suave = true) => { const a = v.current, k = a.w / VISTA.w; a.z = zoom || a.z; a.x = a.w / 2 - (z.x - VISTA.x) * k * a.z; a.y = a.h / 2 - (z.y - VISTA.y) * k * a.z; pinta(suave) }
  // El tablero entero, sin la mesa de alrededor
  const todo = (suave = true) => { const a = v.current; mira({ x: ANCHO / 2, y: H / 2 }, a.min, suave) }
  useLayoutEffect(() => {
    const mide = () => { const el = caja.current, a = v.current, nuevo = a.w === 1; a.w = el.clientWidth; a.h = el.clientHeight; if (!a.w || !a.h) return; a.min = Math.min(1, (a.h / a.w) * (VISTA.w / VISTA.h)); hoja.current.style.width = `${a.w}px`; hoja.current.style.height = `${(a.w * VISTA.h) / VISTA.w}px`; if (nuevo || !a.tocado) todo(false); else pinta() }
    mide(); const ro = new ResizeObserver(mide); ro.observe(caja.current); return () => ro.disconnect()
  }, [])
  useEffect(() => { if (foco?.todo) { v.current.tocado = 0; todo() } else if (foco) v.current.tocado = 1, mira(M.zonas[foco.z], Math.max(v.current.z, foco.zoom || 1)) }, [foco])
  useEffect(() => {
    const el = caja.current, t = toque.current
    const zoom = (f, cx, cy) => { const a = v.current, n = Math.min(3.4, Math.max(a.min, a.z * f)), q = n / a.z; a.x = cx - (cx - a.x) * q; a.y = cy - (cy - a.y) * q; a.z = n; a.tocado = 1; pinta() }
    // Con la pantalla girada, lo que en el cristal es bajar en el tablero es ir a la derecha
    const pto = (e) => { const r = el.getBoundingClientRect(); return girado.current ? [e.clientY - r.top, r.right - e.clientX] : [e.clientX - r.left, e.clientY - r.top] }
    const baja = (e) => { if (e.target.closest('.zo-lupa')) return; if (!t.p.size) t.fue = 0; t.p.set(e.pointerId, pto(e)) }
    const mueve = (e) => {
      const a = t.p.get(e.pointerId); if (!a) return
      const b = pto(e), o = [...t.p.entries()].find(([k]) => k !== e.pointerId)?.[1]
      t.fue += Math.hypot(b[0] - a[0], b[1] - a[1]); if (t.fue < 7) return
      if (!el.hasPointerCapture(e.pointerId)) try { el.setPointerCapture(e.pointerId) } catch { /* el dedo ya no está */ }
      if (o) { const d0 = Math.hypot(a[0] - o[0], a[1] - o[1]), d1 = Math.hypot(b[0] - o[0], b[1] - o[1]), mx = (b[0] + o[0]) / 2, my = (b[1] + o[1]) / 2; v.current.x += (b[0] - a[0]) / 2; v.current.y += (b[1] - a[1]) / 2; zoom(d1 / (d0 || 1), mx, my) } else { v.current.x += b[0] - a[0]; v.current.y += b[1] - a[1]; v.current.tocado = 1; pinta() }
      t.p.set(e.pointerId, b)
    }
    const sube = (e) => { t.p.delete(e.pointerId) }
    const rueda = (e) => { e.preventDefault(); if (e.ctrlKey || Math.abs(e.deltaY) > 40) zoom(Math.exp(-e.deltaY * 0.0022), ...pto(e)); else { v.current.tocado = 1; v.current.y -= e.deltaY; v.current.x -= e.deltaX; pinta() } }
    const clic = (e) => { if (t.fue >= 7) { e.stopPropagation(); e.preventDefault() } } // era arrastrar, no tocar
    el.addEventListener('pointerdown', baja); el.addEventListener('pointermove', mueve); for (const k of ['pointerup', 'pointercancel']) el.addEventListener(k, sube); el.addEventListener('wheel', rueda, { passive: false }); el.addEventListener('click', clic, true); el.zoom = (f) => zoom(f, v.current.w / 2, v.current.h / 2)
    return () => { el.removeEventListener('pointerdown', baja); el.removeEventListener('pointermove', mueve); for (const k of ['pointerup', 'pointercancel']) el.removeEventListener(k, sube); el.removeEventListener('wheel', rueda); el.removeEventListener('click', clic, true) }
  }, [])

  const flechas = useMemo(() => {
    const F = {}
    planes.forEach((p, e) => { if (p) for (const j of suyos(S, e)) { const o = orden(p, j.id), a = S.pos[j.id], pic = esPicaro(S, j.id); if ((pic && e !== mio) || !['mover', 'apoyar', 'atacar'].includes(o.k) || a === o.z) continue; const f = (F[`${e}-${o.k}-${a}-${o.z}-${pic}`] ||= { e, k: o.k, a, b: o.z, n: 0, bus: 0, pic }); f.n++; if (o.k === 'mover' && destinos(S, M, j.id)[o.z] === 'bus') f.bus = 1 } })
    return Object.values(F).sort((a, b) => (a.k === 'mover') - (b.k === 'mover'))
  }, [S, planes])
  const dos = planes[0] && planes[1], picaros = S.J.filter((j) => esPicaro(S, j.id) && (j.eq === mio || S.pic.visto[j.eq]))

  const alto = (j) => (j.id === yo ? 2 : j.id === busca ? 1 : 0) // las destacadas, por encima

  return (
    <div className={`zo-mesa ${entra ? `entra ${entra}` : ''}`} ref={caja}>
      <div className="zo-hoja3d" ref={hoja}>
        {entra === 'abre' && <Pliegue />}
        <img src={tablero()} alt="" draggable={false} />
        <svg viewBox={`${VISTA.x} ${VISTA.y} ${VISTA.w} ${VISTA.h}`} role="group" aria-label="Tablero">
          <defs><clipPath id="zo-r"><circle r={R - 0.3} /></clipPath></defs>
          {M.d.map((d, i) => {
            const z = M.zonas[i], ok = vale(i), o = S.o[i]
            return <g key={i} className={`zona e${o ?? 'x'} ${ok ? (validas ? `puede ${validas[i]}` : '') : 'no'} ${marca === i ? 'marca' : ''} ${S.pos[yo] === i ? 'mia' : ''}`}><path d={d} className="linde b" /><path d={d} className="linde" onClick={() => onZona(i)} role="button" aria-label={z.n} tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && onZona(i)} />{S.pos[yo] === i && <path d={d} className="aqui" />}</g>
          })}
          {flechas.map((f) => {
            const apoya = f.k === 'apoyar', A = M.zonas[f.a], B = M.zonas[f.b], x1 = A.x + (f.pic ? 50 : 0), y1 = A.y + (f.pic ? 4 : 14), dx = B.x - x1, dy = B.y - y1, c = (f.e ? 0.15 : -0.15) * (apoya ? -1 : 1), cx = (x1 + B.x) / 2 - dy * c, cy = (y1 + B.y) / 2 + dx * c, l = Math.hypot(B.x - cx, B.y - cy), corta = apoya ? 32 : 24, ex = B.x - ((B.x - cx) / l) * corta, ey = B.y - ((B.y - cy) / l) * corta, ang = (Math.atan2(B.y - cy, B.x - cx) * 180) / Math.PI, d = `M${x1} ${y1}Q${cx} ${cy} ${ex} ${ey}`
            return <g key={`${f.e}-${f.k}-${f.a}-${f.b}-${f.pic}`} className={`flecha ${f.pic ? 'pic' : ''} ${dos ? `e${f.e}` : S.o[f.b] === f.e ? 'va' : 'oro'} ${f.bus ? 'bus' : ''} ${apoya ? 'apoya' : ''}`}><path d={d} className="b" style={{ strokeWidth: apoya ? 5.5 : 7 + f.n * 1.4 }} /><path d={d} className="f" style={{ strokeWidth: apoya ? 2.6 : 4 + f.n * 1.4 }} />{apoya ? <g transform={`translate(${ex} ${ey})`}><path d={DADO} className="p" /><text y="4">+{f.n}</text></g> : <path transform={`translate(${ex} ${ey}) rotate(${ang})`} d="M-5 -10L13 0L-5 10L-1 0z" className="p" />}</g>
          })}
          {M.zonas.map((z, i) => {
            const g = en(S, i), n = g.length, casa = z.base != null, let1 = letreros[i], paso = n > 1 ? Math.min(28, 104 / (n - 1)) : 0,
              // En las bases, de tres en tres bajo la puerta; en las demás zonas, en fila
              sitio = (k) => (casa ? [((k % 3) - (Math.min(3, n - Math.floor(k / 3) * 3) - 1) / 2) * 31, 28 + Math.floor(k / 3) * 34] : [(k - (n - 1) / 2) * paso, 26]), picos = g.filter((j) => planes[j.eq] && orden(planes[j.eq], j.id).k === 'exprimir').length
            return (
              <g key={i} transform={`translate(${z.x} ${z.y})`} className={`sitio ${vale(i) ? '' : 'apaga'}`}>
                <g className="paso">
                  <g className={`nombre ${casa ? `e${z.base}` : ''}`} transform={`translate(0 ${casa ? 6 : -34})${z.n.length > 13 && !casa ? ' scale(.92)' : ''}`}><text style={casa ? null : { stroke: T.distritos[z.di].c }}>{z.n}</text></g>
                  {z.v && <g transform="translate(-60 32)"><circle r="8" className={`coin ${z.v > 1 ? 'gorda' : ''}`} /><circle r="6" className="coin2" /><text y="3.900">{z.v}</text></g>}
                  {z.t && <g transform="translate(60 32)"><circle r="8" className="coin" /><svg x="-6" y="-6" width="12" height="12" viewBox="0 0 24 24" dangerouslySetInnerHTML={{ __html: icono(z.t) }} /></g>}
                  {!casa && S.o[i] != null && <g transform="translate(-60 6)" className={`bandera e${S.o[i]}`}><path d="M0 12v-24" className="palo" /><path d="M0 -12h15l-4 5l4 5h-15z" />{completo(S, M, z.di, S.o[i]) && <path d="M6.500 -10.800l1.200 2.500l2.700 .3l-2 1.900l.5 2.700l-2.400 -1.300l-2.400 1.300l.5 -2.700l-2 -1.900l2.700 -.3z" className="estrella" />}</g>}
                </g>
                {g.map((j, k) => [j, k]).sort((p, q) => alto(p[0]) - alto(q[0])).map(([j, k]) => <Ficha key={j.id} j={j} x={sitio(k)[0]} y={sitio(k)[1]} r={R} yo={j.id === yo} busca={j.id === busca} jefe={jefes.includes(j.id)} sel={sel === j.id} cae={entra ? j.id : null} onClick={() => onCara(j)} />)}
                {picos > 0 && <g className="pico" transform="translate(0 4)"><rect x="-17" y="-7.500" width="34" height="15" rx="7.500" /><text y="4">×{CIFRAS.exprimir}</text></g>}
                {let1 && <g className={`letrero ${let1.tono}`} transform="translate(0 -13)"><rect x="-21" y="-8" width="42" height="16" rx="3" /><text y="4.200">{let1.txt}</text></g>}
                {picaros.filter((j) => S.pos[j.id] === i).map((j) => <Ficha key={j.id} j={j} x={(casa ? 0 : 1) * (j.eq === mio ? 58 : -58)} y={casa ? 28 + Math.ceil(n / 3) * 34 : 4} r={R - 1} yo={j.id === yo} busca={j.id === busca} sel={sel === j.id} picaro={S.pic.visto[j.eq] ? 'visto' : 'oculto'} cae={entra ? j.id : null} onClick={() => onCara(j)} />)}
              </g>
            )
          })}
        </svg>
      </div>
      {children}
      <div className="zo-lupa"><button className="entero" onClick={() => { v.current.tocado = 0; todo() }} aria-label="Ver el tablero entero"><Trazo d="M10 3a7 7 0 1 0 .01 0M15.200 15.200l6 6M7 10h6" /></button>
        {llena.puede && <button className="llena" onClick={llena.cambia} aria-label={llena.llena ? 'Salir de pantalla completa' : 'Pantalla completa'}><Trazo d={llena.llena ? 'M9 3v6h-6M15 3v6h6M9 21v-6h-6M15 21v-6h6' : 'M3 9v-6h6M21 9v-6h-6M3 15v6h6M21 15v6h-6'} /></button>}
        <button onClick={() => caja.current.zoom(1.5)} aria-label="Acercar">+</button><button onClick={() => caja.current.zoom(1 / 1.5)} aria-label="Alejar">−</button></div>
    </div>
  )
}
