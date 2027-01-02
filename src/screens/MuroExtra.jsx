import { useState } from 'react'
import { Avatar, Muneco, faceSrc } from '../caras'
import { corto, ponEncuesta, ponPegatina } from '../cambios'
import { listNames } from '../liga'
import { bromaSrc, gorroSrc } from '../tiendaArt'

// Pegatinas del muro: el muñeco de cualquiera del grupo, con lo que lleve puesto, en una escena. En el mensaje solo viaja «[pegatina rey Mabel]».
export const PEGATINAS = {
  rey: { t: '¡Soy leyenda!', de: 'Corona', gorro: 'corona', mood: 'happy' },
  fuego: { t: '¡On fire!', de: 'En llamas', mood: 'happy', e: '🔥' },
  llora: { t: 'A la llorería', de: 'Llorera', mood: 'idle', e: '💧' },
  siesta: { t: '¡Despierta!', de: 'Dormida', mood: 'idle', e: '💤' },
  payaso: { t: 'Menudo circo', de: 'Payasada', mood: 'happy', broma: 'payaso' },
  tomate: { t: '¡Fueraaa!', de: 'Tomatazo', mood: 'idle', broma: 'tomate' },
  carbon: { t: 'Carbón pa ti', de: 'Carbón', mood: 'idle', broma: 'carbon' },
  beso: { t: '¡Se te quiere!', de: 'Besos', mood: 'happy', broma: 'beso', e: '💋' },
}
export function Pegatina({ k, name, mini = false }) {
  const p = PEGATINAS[k]
  return (
    <span className={`pg pg-${k} ${mini ? 'mini' : ''}`} role="img" aria-label={`Pegatina de ${corto(name)}: ${p.t}`}>
      <span className="pg-cara">{faceSrc(name) ? <Muneco name={name} mood={p.mood} quieto={mini} /> : <b>🍍</b>}
        {p.gorro && <img className="pg-gr" src={gorroSrc(p.gorro)} alt="" draggable={false} />}{p.broma && <img className="pg-gr" src={bromaSrc(p.broma)} alt="" draggable={false} />}</span>
      {p.e && [0, 1, 2].map((i) => <i key={i} style={{ '--i': i }}>{p.e}</i>)}
      <em>{p.t}</em>
    </span>
  )
}

// La bandeja del «+»: pegatinas y encuestas
export function Bandeja({ me, gente, onSend, encuestas, onClose }) {
  const [que, setQue] = useState('pegatina')
  const [quien, setQuien] = useState(me?.name || gente[0])
  const [q, setQ] = useState('')
  const [ops, setOps] = useState(['', ''])
  const buenas = [...new Set(ops.map((o) => o.trim()).filter(Boolean))], lista = q.trim() && buenas.length > 1
  const op = (i, v) => setOps((a) => { const b = a.map((x, k) => (k === i ? v : x)); return b.length < 4 && b.every((x) => x.trim()) ? [...b, ''] : b })
  return (
    <div className="panel bj">
      <div className="bj-top">
        {encuestas ? ['pegatina', 'encuesta'].map((k) => <button key={k} className={que === k ? 'on' : ''} aria-pressed={que === k} onClick={() => setQue(k)}>{k === 'pegatina' ? 'Pegatinas' : 'Encuesta'}</button>) : <b>Pegatinas</b>}
        <button className="bj-x" aria-label="Cerrar" onClick={onClose}>✕</button>
      </div>
      {que === 'pegatina' ? <>
        <div className="bj-gente">{gente.map((n) => <button key={n} className={quien === n ? 'on' : ''} aria-pressed={quien === n} aria-label={n} onClick={() => setQuien(n)}><Avatar name={n} emoji="🎄" size={42} mood={quien === n ? 'happy' : 'idle'} /><small>{corto(n)}</small></button>)}</div>
        <div className="bj-pg">{Object.keys(PEGATINAS).map((k) => <button key={k} onClick={() => onSend(ponPegatina(k, quien))}><Pegatina k={k} name={quien} mini /></button>)}</div>
      </> : <form className="bj-en" onSubmit={(e) => { e.preventDefault(); if (lista) onSend(ponEncuesta(q, buenas)) }}>
        <input value={q} maxLength={120} aria-label="Pregunta" placeholder="¿Quién paga los churros?" onChange={(e) => setQ(e.target.value)} />
        {ops.map((o, i) => <input key={i} value={o} maxLength={50} aria-label={`Respuesta ${i + 1}`} placeholder={`Respuesta ${i + 1}${i > 1 ? ' (si quieres)' : ''}`} onChange={(e) => op(i, e.target.value)} />)}
        <button className="btn primary" disabled={!lista}>Lanzar la encuesta</button>
      </form>}
    </div>
  )
}

// Una encuesta en el muro: cada respuesta es un botón, y se ve quién ha votado qué
export function Encuesta({ e, votos, onVoto }) {
  const max = Math.max(1, ...e.ops.map((_, i) => votos.filter((v) => v.o === i).length))
  return (
    <div className="en">
      <b>📊 {e.q}</b>
      {e.ops.map((o, i) => { const vs = votos.filter((v) => v.o === i), mio = vs.some((v) => v.mine)
        return <button key={i} className={mio ? 'on' : ''} aria-pressed={mio} aria-label={`${o}: ${vs.length} votos`} onClick={() => onVoto(mio ? null : i)}>
          <i style={{ width: `${(vs.length / max) * 100}%` }} /><span>{o}</span><em>{vs.slice(0, 5).map((v) => <Avatar key={v.name} name={v.name} emoji="🎄" size={22} />)}</em><b>{vs.length}</b>
        </button> })}
      <small>{votos.length ? `${votos.length} ${votos.length === 1 ? 'voto' : 'votos'}` : 'Toca una respuesta para votar'}</small>
    </div>
  )
}

// Un cotilleo de la app: el bote, la pregunta del casino, la frase de la noche
export const Chisme = ({ x }) => (
  <div className="mu-ch"><span className="mu-ch-caras">{x.quien.slice(0, 3).map((n) => <Avatar key={n} name={n} emoji="🎄" size={36} mood="happy" />)}</span><p>{x.icon} <b>{listNames(x.quien.map(corto))}</b> {x.t}{x.cita && <q>{x.cita}</q>}</p></div>
)

// El dibujo del anuncio: tú de leyenda, entre dos del grupo
export function PegatinasAnuncio({ d, me }) {
  const [otros] = useState(() => { const g = (d?.gente || []).map((p) => p.name).filter((n) => n !== me.name && faceSrc(n)), i = Math.floor(Math.random() * g.length); return g.length > 1 ? [g[i], g[(i + 1) % g.length]] : [me.name, me.name] })
  return <div className="pg-tres" aria-hidden="true"><Pegatina k="fuego" name={otros[0]} /><Pegatina k="rey" name={me.name} /><Pegatina k="beso" name={otros[1]} /></div>
}
