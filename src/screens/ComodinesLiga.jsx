import { useEffect, useState } from 'react'
import { Titulo } from '../games/portada'
import { Avatar } from '../caras'
import { corto } from '../cambios'
import { COMODIN } from '../comodinArt'
import { efecto, listNames } from '../liga'
import './comodin.css'

// Quién ha gastado comodines y qué ha ganado con ellos: un momento en la gala, una marca en la tabla y un panel en el ranking.
// todos: lo que dice el servidor, [{ name, n, gala, pts, title }]. Los que aún no han pasado por la gala llegan sin puntos ni juego (gala: null).
const pl = (n, uno, mas) => `${n} ${n === 1 ? uno : mas}`

export function useComodines(A, edad = 60000) {
  const [x, setX] = useState(() => A?.visto?.('get_comodin') || null)
  useEffect(() => { A?.comodin?.(edad).then(setX).catch(() => {}) }, [A])
  return x?.todos ? { todos: x.todos, max: x.max } : null
}
const porPersona = (l) => Object.values(l.reduce((a, c) => { (a[c.name] ||= { name: c.name, l: [] }).l.push(c); return a }, {}))
  .map((p) => ({ ...p, pts: p.l.reduce((a, c) => a + (c.pts || 0), 0), espera: p.l.filter((c) => !c.gala).length }))

// La marca junto al nombre: cuántos ha gastado
export const MarcaComodin = ({ x, name }) => { const n = x?.todos.filter((c) => c.name === name).length; return n ? <span className="co-marca" role="img" aria-label={pl(n, 'comodín gastado', 'comodines gastados')}><img src={COMODIN} alt="" />{n}</span> : null }

// Panel del ranking. list: la tabla que se está viendo
export function PanelComodines({ x, list, me }) {
  if (!x?.todos.length) return null
  const l = porPersona(x.todos).sort((a, b) => b.pts - a.pts || b.l.length - a.l.length || a.name.localeCompare(b.name, 'es')), quedan = list.filter((p) => !l.some((q) => q.name === p.name)).map((p) => corto(p.name))
  const dice = (p) => {
    const e = efecto(list, p.name, p.pts), en = p.l.length - p.espera
    return [p.pts > 0 ? (e.de > e.a ? `Sin comodines iría ${e.de}.º y va ${e.a}.º` : `Va ${e.a}.º, igual que sin comodines`) : en ? 'De momento no ha mejorado nada' : '', p.espera ? `${p.espera === 1 ? 'Uno se destapa' : `${p.espera} se destapan`} en la gala` : ''].filter(Boolean).join('. ')
  }
  return (
    <div className="panel">
      <h3>Comodines gastados</h3>
      <div className="co-liga">{l.map((p) => (
        <div key={p.name} className={p.name === me.name ? 'yo' : ''}>
          <Avatar name={p.name} size={38} />
          <span><b>{p.name}</b><small>{dice(p)}</small></span>
          <span className="co-mano" role="img" aria-label={`${p.l.length} de ${x.max}`}>{Array.from({ length: x.max }, (_, i) => <img key={i} src={COMODIN} alt="" className={i < p.l.length ? '' : 'no'} />)}</span>
          <em>{p.pts ? `+${p.pts}` : p.espera === p.l.length ? '?' : '+0'}</em>
        </div>))}
      </div>
      {quedan.length > 0 && <p className="hint">Sin gastar ninguno: {listNames(quedan)}.</p>}
    </div>
  )
}

// Los comodines que se destapan esta noche
export const deEstaNoche = (x, day) => (x && day ? porPersona(x.todos.filter((c) => c.gala === day.day)) : [])
export function GalaComodines({ gente, b, me, onNext }) {
  const l = gente.map((p) => ({ ...p, ...efecto(b.ranking, p.name, p.pts) })).sort((x, y) => (y.de - y.a) - (x.de - x.a) || y.pts - x.pts)
  return (
    <div className="gl-liga">
      <Titulo text={l.length > 1 || l[0].l.length > 1 ? 'Los comodines de hoy' : 'El comodín de hoy'} />
      <div className="co-gala">{l.map((p, i) => (
        <div key={p.name} className={p.name === me.name ? 'me' : ''} style={{ '--i': i }}>
          <span className="co-naipe"><img src={COMODIN} alt="" /><Avatar name={p.name} size={44} mood={p.pts ? 'happy' : 'idle'} /></span>
          <span className="co-que"><b>{p.name}</b><small>{listNames(p.l.map((c) => `${c.title}${p.l.length > 1 ? ` (+${c.pts})` : ''}`))}</small>
            <i className={p.de > p.a ? 'sube' : ''}>{!p.pts ? 'No ha podido mejorar' : p.de > p.a ? `▲ Sube del ${p.de}.º al ${p.a}.º` : `Suma, pero sigue ${p.a}.º`}</i></span>
          <em>+{p.pts}</em>
        </div>))}
      </div>
      <button className="r2-play cv-play" onClick={onNext}><span className="r2-shine" />Así queda la liga</button>
    </div>
  )
}
