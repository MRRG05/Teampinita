import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Avatar, Muneco } from '../caras'
import { corto, quien } from '../casino'
import { sfx, synth } from '../games/sfx'
import { simboloSrc } from '../tiendaArt'
import { Fiesta } from './Bote'
import { Pin } from './CasinoHoy'
import { quieto } from './Fuego'
import './vestibulo.css'

// Todo esto sale solo si el servidor manda d.vivo: { golpe, ult, racha }
//  golpe: lo más gordo que se ha ganado de una vez hoy { who, juego, n, at, antes: a quién se lo quitó }
//  ult: lo último que ha pasado en las mesas, de lo más nuevo a lo más viejo { id, who, juego, tipo: 'gana' | 'bote' | 'racha', n, at }
export const GORDO = 200 // a partir de aquí se entera todo el que esté dentro
const EN = { traga: 'en la tragaperras', ruleta: 'en la ruleta', blackjack: 'al blackjack', poker: 'al póker', carreras: 'en las carreras', futbol: 'en el fútbol' }
const num = (n) => n.toLocaleString('es-ES')
const hace = (at, off) => { const m = Math.max(0, Math.round((Date.now() + off - new Date(at)) / 60000)); return m < 1 ? 'ahora mismo' : m < 60 ? `hace ${m} min` : `hace ${Math.floor(m / 60)} h` }
const frase = (x, N) => (x.tipo === 'racha' ? <><b>{N}</b> lleva <b>{x.n} seguidas</b> {EN[x.juego]}</> : x.tipo === 'bote' ? <><b>{N}</b> ha reventado el bote: <b>{num(x.n)}</b></> : <><b>{N}</b> ha sacado <b>{num(x.n)}</b> {EN[x.juego]}</>)

// Lo que está pasando, de una en una
function Cartel({ d, me }) {
  const l = d.vivo.ult.slice(0, 8), [i, setI] = useState(0), primero = l[0]?.id
  useEffect(() => { setI(0) }, [primero])
  useEffect(() => { if (l.length < 2) return; const t = setInterval(() => setI((v) => (v + 1) % l.length), 3400); return () => clearInterval(t) }, [l.length, primero])
  const x = l[i] || l[0]
  if (!x) return null
  const p = quien(d, x.who)
  return <div className="vb-cartel"><div key={`${x.id}`}><Avatar name={p.name} emoji={p.emoji} size={34} mood="happy" /><span>{frase(x, x.who === me.id ? 'Tú' : corto(p.name))}<small>{hace(x.at, d.offset)}</small></span></div></div>
}

// La corona del día: quien haya pegado el golpe más gordo. No da nada; se la quita el siguiente que lo supere
function Golpe({ d, me }) {
  const g = d.vivo.golpe
  if (!g) return <div className="vb-golpe libre"><i>👑</i><span><small>Golpe del día</small><b>Está sin dueño</b><small>La primera buena racha se lo lleva</small></span></div>
  const p = quien(d, g.who), mio = g.who === me.id
  return (
    <div className={`vb-golpe ${mio ? 'mio' : ''}`}>
      <Muneco name={p.name} mood="happy" />
      <span><small>👑 Golpe del día</small><b>{mio ? 'Es tuyo' : corto(p.name)}</b><small>{g.antes && g.antes !== g.who ? `${mio ? 'Se lo has quitado' : 'Se lo quitó'} ${g.antes === me.id ? 'a ti' : 'a ' + corto(quien(d, g.antes).name)}` : EN[g.juego]?.replace(/^./, (c) => c.toUpperCase())}, {hace(g.at, d.offset)}</small></span>
      <Pin n={g.n} sign />
    </div>
  )
}

const GRANDES = ['traga', 'ruleta', 'blackjack', 'poker']
export default function Vestibulo({ d, me, salas, bj, retos, go }) {
  const t = d.traga, b = d.bote, falta = t?.bonus && t.bonus.tope - t.bonus.lleva
  const gente = { blackjack: bj?.gente || [], poker: [...new Set(d.poker || [])] }
  const dice = {
    traga: !t ? '' : t.quedan < 1 ? 'Sin tiradas por hoy' : falta <= 5 ? `¡A ${falta} del cofre!` : `Te quedan ${t.quedan} tiradas`,
    ruleta: b?.hay >= b?.minimo ? 'Puede saltar' : 'Tiradas sin límite',
    blackjack: bj?.gente.length ? `${bj.gente.length} ${bj.gente.length === 1 ? 'persona' : 'personas'} en la mesa` : 'La banca te espera',
    poker: gente.poker.length ? `${gente.poker.length} ${gente.poker.length === 1 ? 'persona' : 'personas'} jugando` : 'Mesas libres',
    carreras: 'Una cada 3 min', futbol: 'Uno cada 4 min', apuestas: '¿Quién gana mañana?', bingo: 'En directo', retos: retos ? `Tienes ${retos}` : 'De tú a tú', tienda: 'Marcos, gorros, bromas', ricos: 'La lista',
  }
  const vivo = { traga: falta <= 5 && t.quedan > 0, ruleta: b?.hay >= b?.minimo, blackjack: bj?.gente.length > 0, poker: d.poker?.length > 0, retos: retos > 0 }
  const pon = (k) => { sfx.tap(); go(k); setTimeout(() => document.querySelector('.vb-vuelve')?.scrollIntoView({ behavior: 'smooth' }), 60) }
  return (
    <div className="vb">
      <Cartel d={d} me={me} />
      <div className="vb-grandes">
        {salas.filter(([k]) => GRANDES.includes(k)).sort((x, y) => GRANDES.indexOf(x[0]) - GRANDES.indexOf(y[0])).map(([k, i, l]) => (
          <button key={k} className={`vb-${k} ${vivo[k] ? 'vivo' : ''}`} onClick={() => pon(k)}>
            {k === 'traga' ? <span className="vb-tres" aria-hidden="true">{['pina', 'pina', 'pina'].map((s, j) => <img key={j} src={simboloSrc(s)} alt="" style={{ '--i': j }} />)}</span> : k === 'ruleta' ? <span className="vb-rueda" aria-hidden="true" /> : <i aria-hidden="true">{i}</i>}
            <b>{l}</b>{k === 'ruleta' && b && <em className="vb-bote">🔥 <Pin n={b.hay} /></em>}<small>{dice[k]}</small>
            {gente[k]?.length > 0 && <span className="vb-gente">{gente[k].slice(0, 4).map((id) => { const p = quien(d, id); return <Avatar key={id} name={p.name} emoji={p.emoji} size={26} /> })}{gente[k].length > 4 && <em>+{gente[k].length - 4}</em>}</span>}
          </button>
        ))}
      </div>
      <Golpe d={d} me={me} />
      <div className="vb-otras">{salas.filter(([k]) => !GRANDES.includes(k)).map(([k, i, l]) => <button key={k} className={vivo[k] ? 'vivo' : ''} onClick={() => pon(k)}><i aria-hidden="true">{i}</i><span><b>{l}</b><small>{dice[k]}</small></span></button>)}</div>
    </div>
  )
}

// Lo que cae encima mientras juegas: la racha, el golpe del día y lo gordo de los demás
export function Emociones({ d, me, jugada, parado, go }) {
  const [racha, setRacha] = useState(0), [pop, setPop] = useState(null), [mio, setMio] = useState(null), [aviso, setAviso] = useState(null)
  const R = useRef(0), visto = useRef(d.vivo.ult[0]?.id || 0), reloj = useRef()
  const suelta = (x, ms) => { clearTimeout(reloj.current); setPop({ ...x, id: Date.now() }); reloj.current = setTimeout(() => setPop(null), ms) }
  useEffect(() => () => clearTimeout(reloj.current), [])
  useEffect(() => {
    if (!jugada) return
    const { neto, golpe, antes } = jugada
    if (neto === 0) return
    const era = R.current; R.current = neto > 0 ? era + 1 : 0; setRacha(R.current)
    if (jugada.bote) return // eso ya tiene su propia fiesta
    if (golpe) { setMio({ n: neto, antes }); suelta({ t: 'corona', b: '¡Golpe del día!', s: antes ? `Se lo quitas a ${corto(quien(d, antes).name)}` : 'La corona es tuya' }, 2600) } else if (R.current >= 3) {
      suelta({ t: 'arde', b: `¡${R.current} seguidas!`, s: ['Estás que ardes', 'Que alguien llame a Antonio', 'La casa está sudando', 'Esto ya no es normal'][Math.min(3, R.current - 3)] }, 2100)
      ;[0, 4, 7, 12].forEach((k, i) => synth.tone(440 * 2 ** ((R.current + k) / 12), 0.22, 'triangle', 0.09, null, 0.25 + i * 0.07)); navigator.vibrate?.([30, 30, 60])
    } else if (era >= 3) suelta({ t: 'frio', b: 'Se acabó la racha', s: `Eran ${era} seguidas` }, 1700)
  }, [jugada?.id])
  // La fiesta del golpe espera a que se cierre la ruleta o el premio que haya delante
  const [fiesta, setFiesta] = useState(false)
  useEffect(() => { if (!mio) return; const t = setInterval(() => { if (!document.querySelector('[aria-modal="true"]')) { clearInterval(t); setFiesta(true) } }, 500); return () => clearInterval(t) }, [mio])
  // Lo gordo de los demás, solo si no se está jugando algo en ese momento
  const nuevo = d.vivo.ult.find((x) => x.id > visto.current && x.who !== me.id && x.tipo !== 'racha' && x.n >= GORDO)
  useEffect(() => {
    if (!nuevo || !parado || document.querySelector('[aria-modal="true"]')) return
    visto.current = d.vivo.ult[0].id; setAviso(nuevo); [784, 988, 1319].forEach((f, i) => synth.tone(f, 0.16, 'triangle', 0.06, null, i * 0.08))
    const t = setTimeout(() => setAviso(null), 5200); return () => clearTimeout(t)
  }, [nuevo?.id, parado])
  const p = aviso && quien(d, aviso.who)
  return createPortal(
    <>
      {racha >= 3 && <div className="vb-calor" style={{ '--c': Math.min(1, (racha - 2) / 4) }} aria-hidden="true" />}
      {pop && <div key={pop.id} className={`vb-pop ${pop.t}`} role="status"><i aria-hidden="true">{{ corona: '👑', arde: '🔥', frio: '🧊' }[pop.t]}</i><b>{pop.b}</b><small>{pop.s}</small></div>}
      {aviso && !pop && <button className="vb-aviso" onClick={() => { setAviso(null); go(aviso.juego) }}><Muneco name={p.name} mood="happy" /><span>{frase(aviso, corto(p.name))}<small>{aviso.golpe ? 'Tiene el golpe del día. ¿Se lo quitas?' : 'Tócalo y ve a probar'}</small></span></button>}
      {fiesta && mio && <Fiesta n={mio.n} titulo="¡GOLPE DEL DÍA!" cara={me.name} antes={mio.antes ? `Le has quitado la corona a ${corto(quien(d, mio.antes).name)} con` : 'Te llevas la corona con'} despues="A ver cuánto te dura" boton="¡Que vengan a por mí!" onClose={() => { setFiesta(false); setMio(null) }} />}
      {quieto() ? null : racha >= 3 && <span className="vb-llama" aria-hidden="true">🔥 {racha}</span>}
    </>, document.body)
}
