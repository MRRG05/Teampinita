import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Titulo } from '../games/portada'
import { Avatar, Muneco, faceSrc } from '../caras'
import Confeti from '../confeti'
import { fanfarria } from '../fanfarria'
import { corto, noticias } from '../cambios'
import { listNames } from '../liga'
import { useOcupado } from '../ui'
import './movida.css'

// El ranking se mueve: la primera vez que se ve cada actualización, las filas salen donde estaban y se adelantan unas a otras.
const quieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches

// Anima las filas de la tabla (ref en el tbody). list: lo de cambios.js, en el mismo orden que las filas. toca: número que cambia cada vez que hay que verlo.
export function useAdelantos(ref, list, toca) {
  useLayoutEffect(() => {
    const filas = [...(ref.current?.children || [])]
    if (!toca || !list || filas.length !== list.length || !list.some((p) => p.d) || quieto() || !filas[0]?.animate) return
    const y = filas.map((f) => f.offsetTop), anim = []
    const maxSube = Math.max(...list.map((p) => p.d))
    list.forEach((p, i) => {
      if (!p.d) return
      const dy = y[p.pos0] - y[i], sube = p.d > 0, dur = 750 + 170 * Math.min(6, Math.abs(p.d)), delay = 550 + (sube ? (maxSube - p.d) * 110 : 120)
      // Se mueven las celdas y no la fila: así va igual en todos los móviles. El número del puesto se queda en su sitio.
      ;[...filas[i].children].slice(1).forEach((td) => {
        td.style.zIndex = sube ? 3 : 1
        const a = td.animate([
          { transform: `translateY(${dy}px)`, easing: 'cubic-bezier(.5,0,.2,1)' },
          { transform: `translateY(${-(sube ? 5 : 0)}px)`, offset: 0.86, easing: 'ease-out' },
          { transform: 'none' },
        ], { duration: dur, delay, fill: 'backwards' })
        if (sube) anim.push(td.animate([{ backgroundColor: '#c9f2d8' }, { backgroundColor: '#c9f2d8', offset: 0.6 }, {}], { duration: dur + 1500, delay, fill: 'backwards' }))
        anim.push(a)
        a.onfinish = () => { td.style.zIndex = '' }
      })
      const flecha = filas[i].querySelector('.delta')
      if (flecha) anim.push(flecha.animate([{ transform: 'scale(0)', opacity: 0 }, { transform: 'scale(1.7)', opacity: 1, offset: 0.55 }, { transform: 'none', opacity: 1 }], { duration: 480, delay: delay + dur - 120, fill: 'backwards' }))
    })
    // Espera a que la tabla esté a la vista: queda debajo del podio
    anim.forEach((a) => a.pause())
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); anim.forEach((a) => a.play()) } }, { rootMargin: '0px 0px -28% 0px' })
    io.observe(ref.current)
    return () => { io.disconnect(); anim.forEach((a) => a.cancel()); filas.forEach((f) => [...f.children].forEach((td) => { td.style.zIndex = '' })) }
  }, [toca])
}

// Quién se ha movido y a quién tengo delante y detrás
export function Movida({ c, me, onOtra, onPicar }) {
  const l = c.list.filter((p) => p.total > 0), i = l.findIndex((p) => p.name === me.name), yo = l[i]
  const ns = noticias(c), del = l[i - 1], det = l[i + 1], quinto = l[4]
  if (!ns.length && !yo) return null
  const pts = (n) => (n === 0 ? 'empate' : `${n} ${n === 1 ? 'punto' : 'puntos'}`)
  return (
    <div className="panel mv">
      {ns.length > 0 && <>
        <h3>📈 Quién se ha movido</h3>
        {ns.map((n) => <p key={n.icon} className="mv-n"><Avatar name={n.who} emoji={l.find((p) => p.name === n.who)?.emoji} size={34} mood={n.icon === '🪂' ? 'idle' : 'happy'} /><span>{n.icon} {n.t}</span></p>)}
      </>}
      {yo && <div className="mv-yo">
        {del ? <div><small>Tienes delante a</small><Avatar name={del.name} emoji={del.emoji} size={42} /><b>{corto(del.name)}</b><i>{pts(del.total - yo.total)}</i></div> : <div><small>Delante</small><span className="mv-nadie">👑</span><b>Nadie</b><i>vas en cabeza</i></div>}
        <div className="mv-tu"><small>Tú</small><Avatar name={yo.name} emoji={yo.emoji} size={54} mood="happy" /><b>{i + 1}.º</b><i>{yo.total} puntos</i></div>
        {det ? <div><small>Te persigue</small><Avatar name={det.name} emoji={det.emoji} size={42} /><b>{corto(det.name)}</b><i>{pts(yo.total - det.total)}</i></div> : <div><small>Detrás</small><span className="mv-nadie">🧹</span><b>Nadie</b><i>solo puedes subir</i></div>}
      </div>}
      {yo && i > 4 && <p className="mv-regalo">🎁 Estás a {pts(quinto.total - yo.total).replace('empate', 'un pelo')} de la zona de regalo</p>}
      {ns.length > 0 && <div className="rk-btns">
        <button className="btn small" onClick={onOtra}>🔁 Ver los adelantos</button>
        {onPicar && <button className="btn small primary" onClick={onPicar}>💬 Picar en el muro</button>}
      </div>}
    </div>
  )
}

// Solo para quien ha subido: su muñeco, el puesto nuevo y a quién ha dejado atrás
export function Subida({ yo, onClose }) {
  const [out, setOut] = useState(false), ya = useRef(false)
  useOcupado(true)
  const fin = () => { if (ya.current) return; ya.current = true; setOut(true); setTimeout(onClose, 260) }
  useEffect(() => { fanfarria.tachan(true); const t = setTimeout(fin, 4200); return () => clearTimeout(t) }, [])
  const regalo = yo.pos < 5 && yo.pos0 >= 5
  return (
    <div className={`sb ${out ? 'out' : ''}`} role="dialog" aria-modal="true" aria-label={`Subes al puesto ${yo.pos + 1}`} onClick={fin}>
      <div className="cv-rays" />
      <div className="sb-in">
        <div className="sb-puestos"><s>{yo.pos0 + 1}.º</s><span>➜</span><b>{yo.pos + 1}.º</b></div>
        {faceSrc(yo.name) ? <Muneco className="sb-cara" name={yo.name} /> : <div className="sb-emoji">{yo.emoji}</div>}
        <Titulo text={yo.pos === 0 ? '¡Vas en cabeza!' : regalo ? '¡Zona de regalo!' : yo.d === 1 ? '¡Subes un puesto!' : `¡Subes ${yo.d} puestos!`} />
        <p>Dejas atrás a {listNames(yo.pasa.map(corto))}</p>
        <div className="sb-atras">{yo.pasa.slice(0, 6).map((n, k) => <span key={n} style={{ '--k': k }}><Avatar name={n} emoji="🎄" size={48} /></span>)}</div>
        <small>Toca para seguir</small>
      </div>
      <Confeti power={150} rain={2} y={0.4} />
    </div>
  )
}
