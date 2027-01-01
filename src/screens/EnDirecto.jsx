import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Avatar } from '../caras'
import { corto, quien } from '../casino'
import { crupierSrc, frase } from '../crupier'
import { synth } from '../games/sfx'
import { CaraDelDia } from '../ruina'
import { Fiesta } from './Bote'
import { fmtTime } from '../util'
import { Pin } from './CasinoHoy'
import './enDirecto.css'

// Todo esto sale solo si el servidor manda d.vivo: { golpe, ult, hoy }
//  golpe: lo más gordo que se ha ganado de una vez hoy { who, juego, n, at, antes: a quién se lo quitó }
//  ult: lo que ha pasado hoy en las mesas (lo último y lo más gordo de cada cual), de lo más nuevo a lo más viejo { id, who, juego, tipo, n, at }
//       tipo: gana y pierde (de una vez), bien y mal (lo que lleva hoy en ese juego), racha (n premios seguidos), bote
//  hoy: cómo va hoy cada uno que ha jugado, sumando todas las mesas [{ id, n }]
const EN = { traga: 'en la tragaperras', ruleta: 'en la ruleta', blackjack: 'al blackjack', poker: 'al póker', carreras: 'en las carreras', futbol: 'en el fútbol', bingo: 'en el bingo' }
const num = (n) => n.toLocaleString('es-ES'), firma = (n) => (n > 0 ? `+${num(n)}` : n < 0 ? `−${num(-n)}` : '0')
const hace = (at, off) => { const m = Math.max(0, Math.round((Date.now() + off - new Date(at)) / 60000)); return m < 1 ? 'ahora mismo' : m < 60 ? `hace ${m} min` : `hace ${Math.floor(m / 60)} h` }
// Cómo se cuenta cada cosa: [tú, otra persona] si acaba de pasar y [tú, otra persona] si fue hace rato
const VERBO = {
  gana: ['has ganado', 'ha ganado', 'ganaste', 'ganó'], pierde: ['has perdido', 'ha perdido', 'perdiste', 'perdió'],
  bien: ['ya ganas hoy', 'ya gana hoy', 'llegaste a ganar', 'llegó a ganar'], mal: ['ya pierdes hoy', 'ya pierde hoy', 'llegaste a perder', 'llegó a perder'],
  racha: ['llevas', 'lleva', 'encadenaste', 'encadenó'], bote: ['has reventado el bote:', 'ha reventado el bote:', 'reventaste el bote:', 'reventó el bote:'],
}
const RATO = 20 * 60000 // desde cuándo algo es «de antes»
const edad = (x, off) => Date.now() + off - new Date(x.at)
const dice = (x, N, yo, antes) => <><b>{yo ? 'Tú' : N}</b> {VERBO[x.tipo][(antes ? 2 : 0) + (yo ? 0 : 1)]} <b>{x.tipo === 'racha' ? `${x.n} premios${antes ? '' : ' seguidos'}` : num(x.n)}</b>{x.tipo !== 'bote' && ` ${EN[x.juego]}`}</>
const malas = (x) => x.tipo === 'pierde' || x.tipo === 'mal'

// Lo que va a contar Don Piña: primero lo último y luego lo demás de hoy, barajado y sin repetir persona dos veces seguidas
function repaso(ult, azar) {
  const l = ult.slice(0, 3), r = ult.slice(3).map((x) => [(Math.imul(x.id + azar, 2654435761) >>> 0), x]).sort((x, y) => x[0] - y[0]).map((x) => x[1])
  while (r.length) l.push(r.splice(Math.max(0, r.findIndex((x) => x.who !== l.at(-1).who)), 1)[0])
  return l
}

// Don Piña en la puerta: comenta lo que ha pasado hoy, de una cosa en una. Lo gracioso lo dice él; el dato va debajo
function Portero({ d, me }) {
  const azar = useRef(Math.floor(Math.random() * 1e6)), l = repaso(d.vivo.ult, azar.current), [i, setI] = useState(0), [ojos, setOjos] = useState(false), primero = l[0]?.id
  useEffect(() => { setI(0) }, [primero])
  useEffect(() => { const t = setInterval(() => setI((v) => v + 1), 6500); return () => clearInterval(t) }, [primero])
  useEffect(() => { let j; const t = setInterval(() => { setOjos(true); j = setTimeout(() => setOjos(false), 150) }, 3700); return () => { clearInterval(t); clearTimeout(j) } }, [])
  const x = l[i % l.length], p = x && quien(d, x.who), N = p && corto(p.name)
  const antes = x && edad(x, d.offset) > RATO, recuerda = antes && x.tipo !== 'racha' && x.id % 3 > 0 // de lo de hace rato, casi siempre habla como quien se acuerda
  const f = x ? frase(recuerda ? (malas(x) ? 'cas_antes_pierde' : 'cas_antes_gana') : `cas_${x.tipo}`, x.id, N, EN[x.juego], num(x.n)) : frase('cas_nada', 0)
  return (
    <button className="pta-pina" aria-label="Siguiente comentario" onClick={() => setI(i + 1)}>
      <span className="pta-don"><span key={x?.id} className={f.m ? `dp-${f.m}` : 'dp-pinta'}><img src={crupierSrc(f.cara === 'normal' && ojos ? 'pestaneo' : f.cara, f.p, f.g || '')} alt="Don Piña" draggable={false} /></span></span>
      <span className="pta-dice" key={`d${x?.id}`}><q>{f.txt}</q>{x && <small className={malas(x) ? 'mal' : ''}>{dice(x, N, x.who === me.id, antes)}, {hace(x.at, d.offset)}</small>}</span>
    </button>
  )
}

// La puerta del casino: Don Piña, cómo va hoy cada uno y de quién es el golpe del día
export default function EnDirecto({ d, me }) {
  const g = d.vivo.golpe, p = g && quien(d, g.who), hoy = [...d.vivo.hoy].sort((x, y) => y.n - x.n)
  return (
    <div className="pta">
      <Portero d={d} me={me} />
      {hoy.length > 0 && <div className="pta-hoy" aria-label="Cómo va hoy cada uno">{hoy.map((h, i) => { const q = quien(d, h.id); return <span key={h.id} className={h.id === me.id ? 'yo' : ''}><CaraDelDia p={q} n={h.n} rey={i === 0 && h.n > 0} size={40} /><b>{h.id === me.id ? 'Tú' : corto(q.name)}</b><em className={h.n > 0 ? 'up' : h.n < 0 ? 'dn' : ''}>{firma(h.n)}</em></span> })}</div>}
      <div className={`pta-golpe ${g?.who === me.id ? 'mio' : ''}`}>
        <i aria-hidden="true">👑</i>
        {g ? <><Avatar name={p.name} emoji={p.emoji} size={36} mood="happy" /><span><small>Golpe del día</small><b>{g.who === me.id ? 'Es tuyo' : corto(p.name)}</b></span><Pin n={g.n} sign /></> : <span><small>Golpe del día</small><b>Aún no es de nadie</b></span>}
      </div>
    </div>
  )
}

// Encima de lo que se esté jugando: tu racha, tu golpe del día y, en pequeño, lo que les pasa a los demás
const CADA = 45000 // como mucho, un miniaviso cada tanto
const PRIMERO = 60000, ANTIGUO = 300000 // si no pasa nada nuevo, sale uno de antes al minuto de entrar y, como mucho, uno cada cinco minutos, aunque se salga y se vuelva a entrar
const RELOJ = `pta_antes${/[?&]casino=/.test(location.search) ? '_ensayo' : ''}`
const toca = () => { let u = 0; try { u = +localStorage.getItem(RELOJ) || 0 } catch { /* sin memoria */ } return Math.max(Date.now() + PRIMERO, Math.min(u, Date.now()) + ANTIGUO) }
const apunta = () => { try { localStorage.setItem(RELOJ, Date.now()) } catch { /* sin memoria */ } return Date.now() + ANTIGUO }
export function Emociones({ d, me, jugada }) {
  const [racha, setRacha] = useState(0), [pop, setPop] = useState(null), [mio, setMio] = useState(null), [fiesta, setFiesta] = useState(false), [mini, setMini] = useState(null)
  const R = useRef(0), visto = useRef(new Set(d.vivo.ult.map((x) => x.id))), reloj = useRef(), ultimo = useRef(0), viejo = useRef(0), contado = useRef([]), D = useRef(d)
  D.current = d
  if (!viejo.current) viejo.current = toca()
  const suelta = (x, ms) => { clearTimeout(reloj.current); setPop({ ...x, id: Date.now() }); reloj.current = setTimeout(() => setPop(null), ms) }
  useEffect(() => () => clearTimeout(reloj.current), [])
  useEffect(() => {
    if (!jugada || jugada.neto === 0) return
    const { neto, golpe, antes, doble } = jugada, era = R.current
    if (!doble) { R.current = neto > 0 ? era + 1 : 0; setRacha(R.current) }
    if (jugada.bote) return // eso ya tiene su propia fiesta
    if (golpe) { setMio({ n: neto, antes }); suelta({ t: 'corona', b: '¡Golpe del día!', s: antes ? `Se lo quitas a ${corto(quien(d, antes).name)}` : 'La corona es tuya' }, 2600) } else if (doble) return // el doble o nada no cuenta para la racha
    else if (R.current >= 3) {
      suelta({ t: 'arde', b: `¡${R.current} seguidas!`, s: ['Estás que ardes', 'Que alguien llame a Antonio', 'La casa está sudando', 'Esto ya no es normal'][Math.min(3, R.current - 3)] }, 2100)
      ;[0, 4, 7, 12].forEach((k, i) => synth.tone(440 * 2 ** ((R.current + k) / 12), 0.22, 'triangle', 0.09, null, 0.25 + i * 0.07)); navigator.vibrate?.([30, 30, 60])
    } else if (era >= 3) suelta({ t: 'frio', b: 'Se acabó la racha', s: `Eran ${era} seguidas` }, 1700)
  }, [jugada?.id])
  // La fiesta del golpe espera a que se cierre la ruleta o el premio que haya delante
  useEffect(() => { if (!mio) return; const t = setInterval(() => { if (!document.querySelector('[aria-modal="true"]')) { clearInterval(t); setFiesta(true) } }, 500); return () => clearInterval(t) }, [mio])
  // El miniaviso: no suena, no se toca y ocupa el rótulo de la mesa. Espera a que no haya una rueda girando ni una fiesta delante. Manda lo que acaba de pasar; si no hay nada, de vez en cuando cuenta algo de hace rato, del mismo día
  useEffect(() => {
    let fin
    const t = setInterval(() => {
      if (document.visibilityState !== 'visible' || Date.now() - ultimo.current < CADA || document.querySelector('.rl-show, .tg-bote, .tg.gira, .modal-bg, .nv-fondo')) return
      const { vivo, offset } = D.current, c = contado.current, ahora = vivo.ult.find((y) => !visto.current.has(y.id) && y.who !== me.id && edad(y, offset) < 180000)
      let x = ahora
      if (!x) {
        if (Date.now() < viejo.current) return
        const l = vivo.ult.filter((y) => y.who !== me.id && edad(y, offset) > RATO), sin = l.filter((y) => !c.some((z) => z.id === y.id)), otra = sin.filter((y) => y.who !== c.at(-1)?.who), de = otra.length ? otra : sin.length ? sin : l
        if (!sin.length) contado.current = []
        x = de[Math.floor(Math.random() * de.length)]
        viejo.current = Date.now() + ANTIGUO
        if (!x) return
        x = { ...x, antes: true }
      }
      contado.current.push(x); viejo.current = apunta()
      vivo.ult.forEach((y) => visto.current.add(y.id)); ultimo.current = Date.now(); setMini(x); clearTimeout(fin); fin = setTimeout(() => setMini(null), 4500)
    }, 700)
    return () => { clearInterval(t); clearTimeout(fin) }
  }, [])
  const p = mini && quien(d, mini.who)
  return createPortal(
    <>
      {racha >= 3 && <div className="pta-calor" style={{ '--c': Math.min(1, (racha - 2) / 4) }} aria-hidden="true" />}
      {racha >= 3 && <span className="pta-llama" aria-hidden="true">🔥 {racha}</span>}
      {pop && <div key={pop.id} className={`pta-pop ${pop.t}`} role="status"><i aria-hidden="true">{{ corona: '👑', arde: '🔥', frio: '🧊' }[pop.t]}</i><b>{pop.b}</b><small>{pop.s}</small></div>}
      {mini && !pop && <div key={mini.id} className={`pta-mini ${malas(mini) ? 'mal' : ''} ${mini.antes ? 'antes' : ''}`} role="status"><Avatar name={p.name} emoji={p.emoji} size={30} mood={malas(mini) ? 'idle' : 'happy'} /><span>{mini.antes && <small>Hoy, a las {fmtTime(mini.at)}</small>}{dice(mini, corto(p.name), false, mini.antes)}</span></div>}
      {fiesta && mio && <Fiesta n={mio.n} titulo="¡GOLPE DEL DÍA!" cara={me.name} antes={mio.antes ? `Le has quitado la corona a ${corto(quien(d, mio.antes).name)} con` : 'Te llevas la corona con'} despues="A ver cuánto te dura" boton="¡Que vengan a por mí!" onClose={() => { setFiesta(false); setMio(null) }} />}
    </>, document.body)
}
