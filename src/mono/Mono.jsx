import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Avatar, Muneco } from '../caras'
import Confeti from '../confeti'
import { fanfarria } from '../fanfarria'
import { MuteBtn } from '../games/portada'
import { sfx, synth } from '../games/sfx'
import { ask, notify, useOcupado } from '../ui'
import { CASITA, HOTEL, TURRON, dibujo } from './arte'
import { BARRIOS, CARCEL, CASILLAS, N, R, TRENES, alquiler, deQuien, enBarrio, entero, espera, fortuna, hipoteca, juntable, levantar, orden, pegas, suyas, vivos } from './reglas'
import '../screens/gala.css'
import '../screens/casino.css'
import './mono.css'

const esta = (S, j) => !!S.J[j] && !S.J[j].fuera
const corto = (n) => n.split(' ')[0]
const dormir = (ms) => new Promise((ok) => setTimeout(ok, ms))
const quieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const mil = (n) => n.toLocaleString('es-ES')
// Nombre de una calle en mitad de una frase: «El metro» → «el metro», y luego «de el» → «del»
const enFrase = (t) => t.replace(/^(El|La|Los|Las) /, (x) => x.toLowerCase())
const junta = (t) => t.replace(/\b(de|a) el /g, (_, x) => (x === 'a' ? 'al ' : 'del '))
export const Tur = ({ n, sign }) => <span className="mo-tur"><img src={TURRON} alt="" draggable={false} />{sign && n > 0 ? '+' : ''}{mil(n)}</span>

// ---------- el tablero: cuadrado, 40 casillas ----------
// Medidas de cada casilla en un tablero de lado A: esquinas de k y nueve casillas de w por lado
const medidas = (lado) => { const k = Math.round(lado * 0.137), w = Math.floor((lado - 2 * k) / 9); return { k, w, A: 2 * k + 9 * w } }
function caja(i, { k, w, A }) {
  const l = Math.floor(i / 10), n = i % 10, d = n ? A - k - n * w : A - k // distancia desde el inicio del lado
  if (l === 0) return { x: d, y: A - k, w: n ? w : k, h: k, s: n ? 'b' : 'e' }
  if (l === 1) return { x: 0, y: d, w: k, h: n ? w : k, s: n ? 'l' : 'e' }
  if (l === 2) return { x: n ? k + (n - 1) * w : 0, y: 0, w: n ? w : k, h: k, s: n ? 't' : 'e' }
  return { x: A - k, y: n ? k + (n - 1) * w : 0, w: k, h: n ? w : k, s: n ? 'r' : 'e' }
}

function Casilla({ S, T, i, yo, onTap, foco, m }) {
  const x = CASILLAS[i], c = S.C[i], o = c?.d, t = T.c[i], g = caja(i, m)
  return (
    <button className={`mo-c ${g.s} ${o === yo && o != null ? 'mia' : ''} ${foco ? 'foco' : ''} ${c?.h ? 'hip' : ''}`} style={{ left: g.x, top: g.y, width: g.w, height: g.h, '--b': x.b ? BARRIOS[x.b].color : 'transparent' }} onClick={() => onTap(i)} aria-label={`${t.t}${o != null ? `, de ${S.J[o].name}` : ''}`}>
      {x.k === 'calle' && <i className="mo-banda">{c?.c === 5 ? <img className="ho" src={HOTEL} alt="" draggable={false} /> : Array.from({ length: c?.c || 0 }, (_, k) => <img key={k} src={CASITA} alt="" draggable={false} />)}</i>}
      <span className="mo-in"><img className="mo-dib" src={dibujo(t.d)} alt="" draggable={false} /><b>{t.n}</b></span>
      {o != null && <span className="mo-due"><Avatar name={S.J[o].name} size={15} /></span>}
    </button>
  )
}

function Fichas({ S, yo, m, anda }) {
  const por = {}
  S.J.forEach((p, j) => { if (!p.fuera) (por[p.pos] ||= []).push(j) })
  return S.J.map((p, j) => {
    if (p.fuera) return null
    const l = por[p.pos], n = l.length, k = l.indexOf(j), g = caja(p.pos, m), mia = j === yo, s = mia ? 31 : n > 3 ? 20 : 24
    const col = Math.min(n, 4), dx = n === 1 ? 0 : ((k % 4) - (col - 1) / 2) * (n > 3 ? 10 : 12), dy = n > 4 ? (Math.floor(k / 4) - 0.5) * 13 : 0
    return <span key={j} className={`mo-f ${mia ? 'yo' : ''} ${S.turno === j ? 'toca' : ''} ${anda === j ? 'salta' : ''}`} style={{ width: s, height: s, transform: `translate(${g.x + g.w / 2 + dx - s / 2}px, ${g.y + g.h / 2 + dy - s * 0.55}px)`, zIndex: mia ? 30 : 10 + k }}><Muneco name={p.name} mood={mia || anda === j ? 'happy' : 'idle'} />{p.carcel > 0 && <em className="mo-reja" />}</span>
  })
}

const PUNTOS = { 1: [5], 2: [1, 9], 3: [1, 5, 9], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] }
const GIRO = { 1: '0deg, 0deg', 2: '-90deg, 0deg', 3: '0deg, -90deg', 4: '0deg, 90deg', 5: '90deg, 0deg', 6: '0deg, 180deg' }
function Dado({ n, gira, k }) {
  const [x, y] = GIRO[n].split(', ')
  return <span className={`mo-dado ${gira ? 'gira' : ''}`} style={{ '--k': k }}><span style={{ transform: `rotateX(${x}) rotateY(${y})` }}>{[1, 2, 3, 4, 5, 6].map((c) => <i key={c} className={`c${c}`}>{Array.from({ length: 9 }, (_, p) => <em key={p} className={PUNTOS[c].includes(p + 1) ? 'on' : ''} />)}</i>)}</span></span>
}

// ---------- la escritura de una calle ----------
const FILAS = ['Sin casas', 'Con 1 casa', 'Con 2 casas', 'Con 3 casas', 'Con 4 casas', 'Con hotel']
function Escritura({ S, T, i, mini }) {
  const x = CASILLAS[i], t = T.c[i], c = S.C[i], o = c?.d
  const filas = x.k === 'tren' ? TRENES.slice(1).map((n, k) => [`Con ${k + 1} ${k ? 'transportes' : 'transporte'}`, n]) : x.k === 'servicio' ? [['Con 1 servicio', '4 × los dados'], ['Con los 2', '10 × los dados']] : x.k === 'calle' ? [[FILAS[0], x.rentas[0]], ['Barrio entero, sin casas', x.rentas[0] * 2], ...x.rentas.slice(1).map((n, k) => [FILAS[k + 1], n])] : []
  const va = o == null || c.h ? -1 : x.k === 'calle' ? (c.c ? c.c + 1 : entero(S, o, x.b) ? 1 : 0) : enBarrio(S, o, x.b) - 1
  return (
    <div className={`mo-esc ${mini ? 'mini' : ''}`} style={{ '--b': x.b ? BARRIOS[x.b].color : '#6b7a90' }}>
      <header><img src={dibujo(t.d)} alt="" /><div><small>{x.b ? T.barrios[x.b] : 'Casilla especial'}</small><b>{t.t}</b></div></header>
      {!mini && t.f && <p>{t.f}</p>}
      {x.b && (mini
        ? <p className="mo-pide">{x.k === 'calle' ? <>Alquiler <b>{x.rentas[0]}</b>, con hotel <b>{mil(x.rentas[5])}</b></> : x.k === 'tren' ? <>Alquiler de <b>25</b> a <b>200</b></> : <>Se cobra según los dados</>}</p>
        : <><table><tbody>{filas.map(([l, n], k) => <tr key={l} className={k === va ? 'va' : ''}><td>{l}</td><td>{typeof n === 'number' ? <Tur n={n} /> : n}</td></tr>)}</tbody></table>
          <p className="mo-pie">Precio {x.precio}. Hipoteca {hipoteca(i)}.{x.k === 'calle' && ` Cada casa, ${BARRIOS[x.b].casa}; el hotel, 4 casas y ${BARRIOS[x.b].casa} más.`}</p></>)}
    </div>
  )
}

// Cartel que sale en medio y espera a que lo toques
function Cartel({ f, S }) {
  return (
    <div className="mo-velo" onClick={f.ok}>
      <div className={`mo-cartel ${f.tono || ''}`} role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        {f.sobre && <small className="mo-sobre">{f.sobre}</small>}
        <div className="mo-pic">{f.cara != null ? <Muneco name={S.J[f.cara].name} mood={f.triste ? 'idle' : 'happy'} /> : <img src={f.img} alt="" />}</div>
        {f.titulo && <h3>{f.titulo}</h3>}
        <p>{f.texto}</p>
        {f.n != null && <div className={`mo-total ${f.n > 0 ? 'up' : 'dn'}`}><Tur n={f.n} sign /></div>}
        <button className="mo-btn" onClick={f.ok}>{f.boton || 'Seguir'}</button>
      </div>
      {f.fiesta && <Confeti power={130} y={0.4} />}
    </div>
  )
}

// ---------- lo que ha pasado, en una línea ----------
const lista = (l) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} y ${l[l.length - 1]}`)
export function noticia(e, S, T, yo) {
  const q = (j) => corto(S.J[j].name), c = (i) => enFrase(T.c[i].t), mio = e.j === yo, a = (j) => (j === yo ? 'ti' : q(j))
  const v = (tu, el) => (mio ? tu : `${q(e.j)} ${el}`)
  const t = () => {
    switch (e.k) {
      case 'compra': return `${v('Compras', 'compra')} ${c(e.c)} por ${mil(e.n)}`
      case 'adjudica': return `${v('Te llevas', 'se lleva')} ${c(e.c)} por ${mil(e.n)}`
      case 'desierta': return `Nadie puja por ${c(e.c)}`
      case 'renta': return e.o === yo ? `${q(e.j)} te paga ${mil(e.n)} por ${c(e.c)}` : `${v('Pagas', 'paga')} ${mil(e.n)} a ${a(e.o)} por ${c(e.c)}`
      case 'pago': return `${v('Pagas', 'paga')} ${mil(e.n)}: ${c(e.c)}`
      case 'encarcela': return mio ? 'Te echan del grupo' : `Echan del grupo a ${q(e.j)}`
      case 'bote': return `${v('Te llevas', 'se lleva')} el bote: ${mil(e.n)}`
      case 'casa': return `${v('Pones', 'pone')} ${e.n === 5 ? 'un hotel' : `la casa número ${e.n}`} en ${c(e.c)}`
      case 'vende': return `${v('Vendes', 'vende')} una casa de ${c(e.c)}`
      case 'hipoteca': return `${v('Hipotecas', 'hipoteca')} ${c(e.c)}`
      case 'levanta': return `${v('Recuperas', 'recupera')} ${c(e.c)} de la hipoteca`
      case 'trato': return e.f.j === yo ? `${q(e.j)} acepta tu cambio` : `${mio ? 'Aceptas el cambio de' : `${q(e.j)} acepta un cambio de`} ${q(e.f.j)}`
      case 'oferta': return e.a === yo ? `${q(e.j)} te propone un cambio` : null
      case 'rechaza': return e.f.j === yo ? `${q(e.j)} no quiere tu cambio` : null
      case 'quiebra': return e.a == null ? v('Te arruinas', 'se arruina') : `${v('Te arruinas', 'se arruina')} y ${e.a === yo ? 'te quedas con todo' : `${q(e.a)} se queda con todo`}`
      case 'gana': return e.por === 'tiempo' ? `Se acaba el tiempo: ${v('¡ganas tú!', 'gana la partida')}` : v('¡Ganas la partida!', 'gana la partida')
      default: return null
    }
  }
  const x = t(); return x && junta(x)
}
const meToca = (e, yo) => e.j === yo || e.o === yo || e.a === yo || e.f?.j === yo

// ---------- la partida ----------
// S: la partida según quien manda (el servidor o el ensayo). act(accion) la cambia y devuelve { S, ev }. Lo que hacen los demás llega por bus.current({ S, ev }).
// dir: lo de las mesas en directo: { hora, plazo, pausa, acaba, auto, dice, alDecir }; null en el ensayo.
// La pantalla lo cuenta paso a paso sobre su propia copia (V). onLibre avisa cuando se ha acabado de contar y no hay nada abierto.
export default function Mono({ S, yo, T, act, bus, onLibre, onClose, titulo = 'Piñapoly', pausa = false, vivo: dir = null, capa, children }) {
  const [V, setV] = useState(S), vr = useRef(S), [ocup, setOcup] = useState(false), cola = useRef([]), corriendo = useRef(false), vivo = useRef(true)
  const [dados, setDados] = useState({ d: S.dados, gira: false }), [cam, setCam] = useState(false), [anda, setAnda] = useState(null)
  const [cartel, setCartel] = useState(null), [hoja, setHoja] = useState(null), [toast, setToast] = useState(null), [boca, setBoca] = useState(null), [vuela, setVuela] = useState([]), [foco, setFoco] = useState(null), [fiesta, setFiesta] = useState(0)
  const [prisa, setPrisa] = useState(false), pr = useRef(false), mandando = useRef(false), [manda, setManda] = useState(false), enDirecto = useRef(!!dir)
  const [piques, setPiques] = useState(false)
  const sitio = useRef(null), [m, setM] = useState(() => medidas(360))
  useOcupado(true)
  useEffect(() => { vivo.current = true; return () => { vivo.current = false } }, [])
  useLayoutEffect(() => {
    const mide = () => { const b = sitio.current.getBoundingClientRect(); setM(medidas(Math.min(b.width - 12, 520, Math.max(300, b.height - 128)))) }
    mide(); const ro = new ResizeObserver(mide); ro.observe(sitio.current); return () => ro.disconnect()
  }, [])
  const pon = (f) => { const s = structuredClone(vr.current); f(s); vr.current = s; setV(s) }
  const avisa = (t, ms = 2200) => { const k = Math.random(); setToast({ t: junta(t), k }); setTimeout(() => setToast((x) => (x?.k === k ? null : x)), ms) }
  // En directo, los carteles se quitan solos al rato para que nadie se quede atrás
  const muestra = (f) => new Promise((ok) => {
    let t; const ya = () => { clearTimeout(t); setCartel(null); ok() }
    if (enDirecto.current) t = setTimeout(ya, f.cara != null && f.cara !== yo ? 7000 : 11000)
    setCartel({ ...f, texto: junta(f.texto), ok: () => { sfx.tap(); ya() } })
  })

  // Cuenta una jugada: la mía con calma, cámara y carteles; las de los demás, más deprisa y sin pedir que toques nada
  async function cuenta({ S: F, ev }) {
    const calma = quieto() ? 0.12 : 1, zz = (ms) => dormir(ms * calma * ((pr.current && !ev.some((e) => e.j === yo || e.o === yo)) || cola.current.length ? 0.3 : enDirecto.current && ev.length > 14 ? 0.55 : 1)), Q = (j) => corto(vr.current.J[j].name), n_ = (i) => enFrase(T.c[i].t), Nm = (i) => T.c[i].t
    const dice = async (j, img, t, ms = 1500) => { setBoca({ j, img, t: junta(t) }); await zz(ms); setBoca(null) }
    for (const e of ev) {
      if (!vivo.current) return
      const mio = e.j === yo, rit = mio ? 1 : 0.6
      if (e.k === 'empieza') { fanfarria.tachan(false); avisa('¡Empieza la partida!'); await zz(900) }
      else if (e.k === 'tarda') { if (mio) avisa('Se ha acabado tu tiempo: sigue el móvil'); else avisa(e.n > 1 ? `${Q(e.j)} no está: sigue el móvil` : `${Q(e.j)} tarda: juega el móvil`); await zz(900) }
      else if (e.k === 'pausa') avisa(e.solo ? 'La partida se para: no hay nadie' : mio ? 'Has parado la partida' : `${Q(e.j)} para la partida`)
      else if (e.k === 'sigue' && e.q == null) { sfx.go(); avisa('¡Seguimos!') }
      else if (e.k === 'vuelve') avisa(mio ? 'Vuelves a jugar tú' : `${Q(e.j)} ha vuelto`)
      else if (e.k === 'seva') avisa(mio ? 'Has dejado la partida' : `${Q(e.j)} deja la partida: juega el móvil`)
      else if (e.k === 'turno') { pon((s) => { s.turno = e.j }); if (mio) { sfx.star(); if (enDirecto.current) try { navigator.vibrate?.(70) } catch { /* sin vibración */ } avisa('¡Te toca!') } else await zz(150) }
      else if (e.k === 'dados') {
        setDados((x) => ({ ...x, gira: true }))
        for (let i = 0; i < (mio ? 6 : 4); i++) { synth.noise(0.045, mio ? 0.16 : 0.06, 2600, 500); await zz(115) }
        setDados({ d: e.d, gira: false }); synth.tone(180, 0.09, 'sine', mio ? 0.25 : 0.1, 90); await zz(620 * rit)
      } else if (e.k === 'mueve') {
        setAnda(e.j); if (mio) { setCam(true); await zz(380) }
        const n = Math.abs(e.n), s = Math.sign(e.n), paso = (n > 12 ? 60 : 165) * rit
        for (let i = 1; i <= n; i++) { const pos = (e.de + s * i + N) % N; pon((x) => { x.J[e.j].pos = pos }); if (mio) synth.tone(420 + i * 22, 0.06, 'triangle', 0.1, 620 + i * 22); await zz(paso) }
        setAnda(null)
      } else if (e.k === 'cae') { setFoco(e.c); if (mio) { sfx.go(); await zz(600); setCam(false) } await zz(260 * rit); if (!mio) setFoco(null) }
      else if (e.k === 'din') {
        pon((s) => { s.J[e.j].din += e.n })
        if (mio) { const k = Math.random(); setVuela((l) => [...l, { n: e.n, k }]); setTimeout(() => setVuela((l) => l.filter((x) => x.k !== k)), 1500); e.n > 0 ? sfx.good() : sfx.flip(); if (e.por === 'salida') avisa(`Pasas por la Salida: +${R.salida}`); await zz(300) }
      } else if (e.k === 'renta') {
        const c = vr.current.C[e.c].c, con = c === 5 ? ', con hotel' : c ? `, con ${c} ${c === 1 ? 'casa' : 'casas'}` : ''
        if (mio) { sfx.bad(); setCam(false); await muestra({ cara: e.o, titulo: `Le pagas a ${Q(e.o)}`, texto: `Has caído en ${n_(e.c)}${con}.`, n: -e.n, tono: 'mal', boton: 'Pagar' }) }
        else if (e.o === yo) { sfx.star(); await dice(e.j, TURRON, `${Q(e.j)} cae en ${n_(e.c)} y te paga ${mil(e.n)}`, 1900) } else await dice(e.j, dibujo(T.c[e.c].d), `Pago ${mil(e.n)} a ${Q(e.o)}`, 1000)
      } else if (e.k === 'micasa') { if (mio) { avisa('Estás en tu casa: no pagas nada'); await zz(400) } }
      else if (e.k === 'hipotecada') { if (mio) { avisa('Tiene hipoteca: no pagas nada'); await zz(500) } }
      else if (e.k === 'pago') { if (mio) { sfx.bad(); await muestra({ img: dibujo(T.c[e.c].d), titulo: Nm(e.c), texto: T.c[e.c].f, n: -e.n, tono: 'mal', boton: 'Pagar' }) } else await dice(e.j, dibujo(T.c[e.c].d), `${Nm(e.c)}: pago ${e.n}`, 1000) }
      else if (e.k === 'bote') { pon((s) => { s.bote = 0 }); if (mio) { fanfarria.tachan(true); await muestra({ img: TURRON, titulo: '¡El bote es tuyo!', texto: 'Todo lo que se ha ido pagando en multas y cuentas.', n: e.n, tono: 'bien', fiesta: true, boton: 'Al bolsillo' }) } else await dice(e.j, TURRON, `¡El bote es mío! ${mil(e.n)}`) }
      else if (e.k === 'tarjeta') { const x = T.mazos[e.m][e.t]; if (mio) { sfx.level(); await muestra({ img: dibujo(e.m), sobre: e.m === 'sorpresa' ? 'Sorpresa' : 'Mensaje del grupo', texto: x.t, tono: e.m }) } else await dice(e.j, dibujo(e.m), x.t, 2600) }
      else if (e.k === 'encarcela') {
        if (mio) sfx.boom()
        if (e.por !== 'tarjeta') { const t = e.por === 'dobles' ? 'Tres dobles seguidos. ' : ''; if (mio) await muestra({ img: dibujo('echado'), titulo: '¡A la calle!', texto: t + T.carcel, tono: 'mal' }); else await dice(e.j, dibujo('echado'), 'Me han echado del grupo', 1300) }
        pon((s) => { s.J[e.j].pos = CARCEL; s.J[e.j].carcel = 1 }); await zz(500)
      } else if (e.k === 'sale') { pon((s) => { s.J[e.j].carcel = 0 }); if (mio) { sfx.star(); avisa(e.por === 'dobles' ? '¡Dobles! Vuelves al grupo' : e.por === 'pase' ? 'Gastas el pase y vuelves al grupo' : `Pagas ${R.fianza} y vuelves al grupo`) } await zz(600 * rit) }
      else if (e.k === 'sigue') { if (mio) { sfx.bad(); avisa(`Sin dobles. Te ${e.q === 1 ? 'queda 1 intento' : `quedan ${e.q} intentos`}`) } await zz(600 * rit) }
      else if (e.k === 'debe') { if (mio) { sfx.boom(); await muestra({ cara: yo, triste: true, titulo: 'No te llega', texto: `Debes ${mil(e.n)}${typeof e.a === 'number' ? ` a ${Q(e.a)}` : ''}. Vende casas, hipoteca o cambia algo para juntarlo.`, tono: 'mal', boton: 'A ver qué vendo' }) } }
      else if (e.k === 'otra') { if (mio) avisa('¡Dobles! Tiras otra vez'); await zz(300 * rit) }
      else if (e.k === 'compra' || e.k === 'adjudica') {
        const b = CASILLAS[e.c].b, lleno = entero(F, e.j, b)
        pon((s) => { s.C[e.c] = { d: e.j, c: 0 }; s.pend = null; s.sub = null })
        if (mio) { fanfarria.tachan(lleno); setFiesta((k) => k + 1); if (lleno) await muestra({ img: dibujo(T.c[e.c].d), titulo: '¡Barrio completo!', texto: `Todo «${T.barrios[b]}» es tuyo.${BARRIOS[b].casa ? ' Ya puedes construir.' : ''}`, tono: 'bien', fiesta: true }); else avisa(`Te quedas con ${n_(e.c)}`) }
        else await dice(e.j, dibujo(T.c[e.c].d), e.k === 'compra' ? `Compro ${n_(e.c)}` : `Me quedo con ${n_(e.c)} por ${mil(e.n)}`, 1100)
      } else if (e.k === 'subasta') { pon((s) => { s.pend = null; s.sub = e.sub ?? F.sub }); fanfarria.redoble(0.5); avisa('¡Subasta!', 900); await zz(500) }
      else if (e.k === 'puja') { pon((s) => { if (s.sub) { const l = s.sub.l; s.sub.alto = e.n; s.sub.de = e.j; if (s.sub.libre) s.sub.l = e.l; else s.sub.turno = l[(l.indexOf(e.j) + 1) % l.length] } }); sfx.flip(); await zz(260) }
      else if (e.k === 'sePlanta') { pon((s) => { if (s.sub) { const l = s.sub.l, k = l.indexOf(e.j); s.sub.l = l.filter((q) => q !== e.j); if (s.sub.turno === e.j) s.sub.turno = s.sub.l.length ? s.sub.l[k % s.sub.l.length] : null } }); await zz(220) }
      else if (e.k === 'desierta') { pon((s) => { s.sub = null }); avisa(`Nadie quiere ${n_(e.c)}`); await zz(500) }
      else if (e.k === 'casa') { pon((s) => { s.C[e.c].c = e.n }); setFoco(e.c); if (mio) { e.n === 5 ? fanfarria.tachan(true) : sfx.level(); avisa(e.n === 5 ? `¡Hotel en ${n_(e.c)}!` : `Casa nueva en ${n_(e.c)}`); await zz(250) } else await dice(e.j, e.n === 5 ? HOTEL : CASITA, `${e.n === 5 ? '¡Hotel' : 'Casa'} en ${n_(e.c)}${e.n === 5 ? '!' : ''}`, 700); setFoco(null) }
      else if (e.k === 'vende') { pon((s) => { s.C[e.c].c = e.n }); if (mio) sfx.splash(); await zz(200) }
      else if (e.k === 'hipoteca') { pon((s) => { s.C[e.c].h = 1 }); await zz(200) }
      else if (e.k === 'levanta') { pon((s) => { delete s.C[e.c].h }); await zz(200) }
      else if (e.k === 'pagada') { if (mio) { sfx.star(); avisa('Deuda pagada') } }
      else if (e.k === 'trato') {
        pon((s) => { s.C = structuredClone(F.C) })
        if (mio || e.f.j === yo) { fanfarria.tachan(true); setFiesta((k) => k + 1); avisa('Trato hecho') } else await dice(e.j, dibujo('mensaje'), `Trato hecho con ${Q(e.f.j)}: ${[...e.f.pido, ...e.f.doy].map(n_).join(' por ')}`, 1900)
      } else if (e.k === 'oferta') { if (mio) { sfx.star(); avisa(`Propuesta enviada a ${Q(e.a)}`) } else if (e.a === yo) sfx.go() }
      else if (e.k === 'rechaza') { if (e.f.j === yo) { sfx.bad(); await dice(e.j, dibujo('mensaje'), 'Ese cambio no me interesa', 1500) } else if (mio) avisa('Le has dicho que no') }
      else if (e.k === 'quiebra') {
        if (mio) { sfx.boom(); await muestra({ cara: yo, triste: true, titulo: 'Te has arruinado', texto: `${e.a == null ? 'Tus calles salen a subasta.' : `${Q(e.a)} se queda con todo lo tuyo.`} Puedes seguir mirando cómo acaba.`, tono: 'mal' }) } else { sfx.level(); await muestra({ cara: e.j, triste: true, titulo: `${Q(e.j)} se arruina`, texto: e.a == null ? 'Sus calles salen a subasta.' : `${e.a === yo ? 'Te quedas' : `${Q(e.a)} se queda`} con todo lo que tenía.` }) }
        pon((s) => { s.J = structuredClone(F.J); s.C = structuredClone(F.C) })
      } else if (e.k === 'gana') { fanfarria.tachan(true) }
    }
  }
  const vacia = useCallback(async () => {
    if (corriendo.current) return
    corriendo.current = true; setOcup(true)
    while (cola.current.length && vivo.current) { const x = cola.current.shift(); try { await cuenta(x) } catch (e) { console.warn('Piñapoly: una jugada no se ha podido contar', e); setCartel(null) } if (!vivo.current) break; vr.current = x.S; setV(x.S) }
    corriendo.current = false
    if (vivo.current) { setCam(false); setFoco(null); setAnda(null); setBoca(null); setOcup(false) }
  }, [T, yo])
  useEffect(() => { if (bus) bus.current = (x) => { cola.current.push(x); vacia() } }, [bus, vacia])
  const toca = useCallback(async (a) => {
    if (mandando.current || (corriendo.current && !enDirecto.current)) return
    mandando.current = true; setManda(true)
    if (a.k === 'tirar') setDados((x) => ({ ...x, gira: true })) // que rueden ya, mientras contesta el servidor
    try { const r = await act(a); if (r) { cola.current.push(r); vacia() } } catch (e) { setDados((x) => ({ ...x, gira: false })); a.k === 'puja' || a.k === 'fuera' ? avisa(e.message, 1500) : notify(e.message) }
    mandando.current = false; setManda(false)
  }, [act, vacia])

  // quien solo mira (yo = -1) sigue a quien tiene el turno
  const p = V.J[yo] ?? { ...V.J[V.turno], fuera: 1, pases: [], mira: true }, E = espera(V), mia = !ocup && !manda && !dir?.pausa && E.j === yo, recibidas = V.of.filter((f) => f.a === yo), libre = !ocup && !cartel && !hoja && !recibidas.length && !pausa
  useEffect(() => { if (libre) return onLibre?.(V) }, [libre, V])
  useEffect(() => { if (!ocup && recibidas.length && !cartel && !hoja && !V.sub) setHoja({ k: 'cambios' }) }, [ocup, recibidas.length, !!cartel, !!V.sub])

  const { A, k: esq } = m, zoom = 2.3, g = caja(p.pos, m), entre = (x, a, b) => Math.max(a, Math.min(b, x))
  const camara = cam && !quieto() ? `translate(${entre(A / 2 - (g.x + g.w / 2) * zoom, A - A * zoom, 0)}px, ${entre(A / 2 - (g.y + g.h / 2) * zoom, A - A * zoom, 0)}px) scale(${zoom})` : 'none'
  const news = V.log.slice(-30).map((e) => [e, noticia(e, V, T, yo)]).filter((x) => x[1]).slice(-9).reverse()
  const abre = (h) => { sfx.tap(); setHoja(h) }
  const P = { S: V, T, yo, abre, mia, dir, cierra: () => setHoja(null), toca: (a, deja) => { if (!deja) setHoja(null); toca(a) } }
  const deuda = E.k === 'deuda' && E.j === yo && !ocup ? V.deudas[0] : null, van = V.sub?.libre ? V.sub.de : E.j ?? V.turno // van: a quién se destaca

  let centro
  if (V.sub) centro = <Subasta V={V} T={T} yo={yo} mia={mia} manda={manda} dir={dir} toca={toca} />
  else if (mia && E.k === 'comprar') {
    const n = CASILLAS[V.pend].precio, b = CASILLAS[V.pend].b, h = enBarrio(V, yo, b)
    centro = (
      <div className="mo-dec"><button className="mo-ver" onClick={() => abre({ k: 'casilla', i: V.pend })}><Escritura S={V} T={T} i={V.pend} mini /></button>
        {h > 0 && <p><b>{h + 1 === BARRIOS[b].c.length ? '¡Con esta completas el barrio!' : `Ya tienes ${h} de ${BARRIOS[b].c.length} de este barrio`}</b></p>}
        <div className="mo-dos"><button className="mo-btn no" onClick={() => toca({ k: 'subastar' })}>A subasta</button><button className="mo-btn" disabled={p.din < n} onClick={() => toca({ k: 'comprar' })}>{p.din < n ? 'No te llega' : 'Comprar'}<small><Tur n={n} /></small></button></div>
        {p.din < n && juntable(V, yo) >= n && <button className="mo-link" onClick={() => abre({ k: 'mias' })}>Hipotecar o vender para comprarla</button>}
      </div>
    )
  } else if (deuda) {
    centro = (
      <div className="mo-dec"><h3>Debes <Tur n={deuda.n} /></h3><p>{typeof deuda.a === 'number' ? `Se lo debes a ${corto(V.J[deuda.a].name)}. ` : ''}Tienes {mil(p.din)}. {p.din >= deuda.n ? 'Ya te llega.' : juntable(V, yo) >= deuda.n ? `Te faltan ${mil(deuda.n - p.din)}.` : 'Ni vendiéndolo todo te llega.'}</p>
        {p.din >= deuda.n ? <button className="mo-btn" onClick={() => toca({ k: 'pagar' })}>Pagar</button> : <><button className="mo-btn" onClick={() => abre({ k: 'mias' })}>Vender o hipotecar</button><button className="mo-link" onClick={async () => { if (await ask('Si te rindes, pierdes todo lo tuyo y sales de la partida.', { ok: 'Rendirme' })) toca({ k: 'rendirse' }) }}>Rendirme</button></>}
      </div>
    )
  } else {
    centro = (
      <><h2 className="mo-tit">{[...titulo].map((l, i) => <i key={i} style={{ '--n': i }}>{l}</i>)}</h2>
        <div className="mo-dados"><Dado n={dados.d[0]} gira={dados.gira} k={0} /><Dado n={dados.d[1]} gira={dados.gira} k={1} /></div>
        {V.op.bote && <button className="mo-bote" onClick={() => abre({ k: 'casilla', i: 20 })}>Bote <Tur n={V.bote} /></button>}
      </>
    )
  }

  let pie
  const auto = dir?.auto?.[p.id] && !p.fuera && V.gana == null
  const puedoCasa = mia && suyas(V, yo).some((i) => !pegas(V, yo, i, 'casa'))
  if (V.gana != null) pie = null
  else if (dir?.pausa) pie = p.mira ? <p className="mo-esp">Partida en pausa</p> : <button className="mo-btn" onClick={() => toca({ k: 'sigue' })}>Seguir la partida<small>Está en pausa: no corre el tiempo</small></button>
  else if (auto) pie = <button className="mo-btn" onClick={() => toca({ k: 'vuelvo' })}>Vuelvo a jugar yo<small>Ahora mismo el móvil juega por ti</small></button>
  else if (p.fuera) pie = <p className="mo-esp">{p.mira ? hace(V, E, T, ocup) : 'Estás fuera. Miras cómo acaba la partida.'}</p>
  else if (mia && E.k === 'tirar' && p.carcel) pie = <div className="mo-dos">{p.pases.length > 0 ? <button className="mo-btn no" onClick={() => toca({ k: 'pase' })}>Usar el pase<small>y luego tiras</small></button> : <button className="mo-btn no" disabled={p.din < R.fianza} onClick={() => toca({ k: 'fianza' })}>Pagar {R.fianza}<small>y luego tiras</small></button>}<button className="mo-btn mo-tirar" onClick={() => toca({ k: 'tirar' })}>Buscar dobles<small>{p.carcel === 3 ? 'Último intento' : `Intento ${p.carcel} de 3`}</small></button></div>
  else if (mia && E.k === 'tirar') pie = <button className="mo-btn mo-tirar" onClick={() => toca({ k: 'tirar' })}>{V.dob ? 'Tirar otra vez' : 'Tirar los dados'}</button>
  else if (mia && E.k === 'fin') pie = <div className="mo-dos">{puedoCasa && <button className="mo-btn no" onClick={() => abre({ k: 'mias' })}>Construir</button>}<button className="mo-btn" onClick={() => toca({ k: 'terminar' })}>Terminar turno</button></div>
  else pie = <p className="mo-esp">{mia ? 'Decide en el tablero' : (ocup || manda) && V.turno === yo && !V.sub ? 'Es tu turno' : <>{!V.sub?.libre && <Avatar name={V.J[E.j ?? V.turno].name} size={26} />}{hace(V, E, T, ocup)}{!dir && V.turno !== yo && <button className="mo-prisa" aria-pressed={prisa} onClick={() => { sfx.tap(); pr.current = !prisa; setPrisa(!prisa) }}>{prisa ? 'Más despacio' : 'Más rápido'}</button>}</>}</p>

  return (
    <div className="mnp playing" style={{ '--w': `${m.w}px`, '--k': `${esq}px`, '--A': `${A}px` }}>
      <div className="mo-top">
        <button className="mo-x" aria-label="Salir" onClick={onClose}>✕</button>
        <div className="mo-yo">{p.mira ? <span className="mo-mira">Mirando</span> : <><Avatar name={p.name} size={34} mood="happy" /><Tur n={p.din} /></>}{vuela.map((v) => <i key={v.k} className={v.n > 0 ? 'up' : 'dn'}>{v.n > 0 ? '+' : ''}{mil(v.n)}</i>)}</div>
        {p.pases.length > 0 && <div className="mo-guarda"><span><img src={dibujo('fuera')} alt="Pase para volver al grupo" />{p.pases.length}</span></div>}
        <span className="mo-dia">Ronda {V.ronda}{dir?.acaba && V.gana == null ? <Queda dir={dir} /> : null}</span>
        <MuteBtn className="mo-x" />
      </div>
      <div className="mo-sitio" ref={sitio}>
        <div className="mo-marco" style={{ width: A, height: A }}>
          <div className={`mo-tab ${cam ? 'cerca' : ''}`} style={{ transform: camara }}>
            <Paisaje />
            {CASILLAS.map((x) => <Casilla key={x.i} S={V} T={T} i={x.i} yo={yo} m={m} onTap={(i) => (!ocup || dir) && !cartel && abre({ k: 'casilla', i })} foco={foco === x.i} />)}
            <Fichas S={V} yo={yo} m={m} anda={anda} />
            <div className="mo-centro">{centro}{boca && <div className={`mo-boca ${boca.t.length > 60 ? 'larga' : ''}`} key={boca.t}><Avatar name={V.J[boca.j].name} size={boca.t.length > 60 ? 30 : 46} mood="happy" /><p><b>{corto(V.J[boca.j].name)}</b>{boca.t}</p><img src={boca.img} alt="" /></div>}</div>
          </div>
          {toast && <div className="mo-toast" key={toast.k}>{toast.t}</div>}
        </div>
        <div className="mo-gente">{V.J.map((q, j) => <button key={j} className={`${van === j ? 'on' : ''} ${q.fuera ? 'ko' : ''} ${dir?.auto?.[q.id] && !q.fuera ? 'au' : ''}`} onClick={() => abre({ k: 'jugador', j })}><Avatar name={q.name} size={V.J.length > 6 ? 30 : 34} mood={van === j ? 'happy' : 'idle'} /><b>{q.fuera ? 'Fuera' : mil(q.din)}</b>{dir && E.j === j && !dir.pausa && !ocup && <Reloj key={dir.plazo} dir={dir} mio={j === yo} />}{dir?.dice?.[j] && <em className="mo-dice" key={dir.dice[j].k}>{dir.dice[j].e}</em>}</button>)}</div>
        <div className="mo-news">{news.map(([e, t]) => <p key={e.i} className={meToca(e, yo) ? 'mio' : ''}>{t}</p>)}</div>
      </div>
      <div className="mo-pie-b">{pie}</div>
      <nav className="mo-nav">
        {!p.mira && <button onClick={() => abre({ k: 'mias' })}><img src={CASITA} alt="" />{dir ? 'Calles' : 'Mis calles'}</button>}
        {!p.mira && <button onClick={() => abre({ k: 'cambios' })}><img src={dibujo('mensaje')} alt="" />Cambios{recibidas.length > 0 && <em>{recibidas.length}</em>}</button>}
        <button onClick={() => abre({ k: 'ricos' })}><img src={TURRON} alt="" />Ricos</button>
        <button onClick={() => abre({ k: 'reglas' })}><img src={dibujo('libros')} alt="" />Reglas</button>
        {dir?.alDecir && <button onClick={() => setPiques((v) => !v)} aria-expanded={piques}><span className="mo-cara">😂</span>Piques</button>}
      </nav>
      {piques && dir && <div className="mo-piques">{PIQUES.map((e) => <button key={e} onClick={() => { setPiques(false); dir.alDecir(e) }}>{e}</button>)}</div>}
      {hoja && <Hoja {...P} h={hoja} />}
      {cartel && <Cartel f={cartel} S={V} />}
      {!ocup && (typeof children === 'function' ? children(V) : children)}
      {capa}
      {fiesta > 0 && <Confeti key={fiesta} power={70} y={0.35} />}
    </div>
  )
}

const PIQUES = ['😂', '🤑', '😭', '😡', '👏', '🐍', '🙏', '💩']
// Lo que se cuenta a los demás mientras esperan
const hace = (V, E, T, ocup) => {
  const q = corto(V.J[E.j ?? V.turno].name)
  return V.sub?.libre ? 'Subasta: puja quien quiera' : E.k === 'subasta' ? `Puja ${q}` : ocup || E.j == null ? `Le toca a ${q}` : E.k === 'comprar' ? `${q} decide si compra ${T.c[V.pend].n}` : E.k === 'deuda' ? `${q} debe ${mil(V.deudas[0].n)} y busca dinero` : E.k === 'fin' ? `${q} está acabando su turno` : `Le toca a ${q}`
}
// Lo que le queda a quien juega: una barra que se vacía. En mi turno, los últimos segundos suenan
function Reloj({ dir, mio }) {
  const [q, setQ] = useState(() => dir.plazo - dir.hora()), tot = useRef(Math.max(1000, q))
  useEffect(() => {
    let ult = 99
    const t = setInterval(() => { const x = dir.plazo - dir.hora(), s = Math.ceil(x / 1000); setQ(x); if (mio && s <= 8 && s > 0 && s < ult) { ult = s; synth.tone(s < 4 ? 880 : 660, 0.06, 'square', 0.04) } }, 250)
    return () => clearInterval(t)
  }, [dir.plazo])
  const s = Math.max(0, Math.ceil(q / 1000))
  return <i className={`mo-reloj ${s <= 10 ? 'ya' : ''}`}><u style={{ width: `${Math.max(0, Math.min(1, q / tot.current)) * 100}%` }} />{s <= 10 && <em>{s}</em>}</i>
}
function Queda({ dir }) {
  const [, otra] = useState(0)
  useEffect(() => { const t = setInterval(() => otra((n) => n + 1), 10000); return () => clearInterval(t) }, [])
  const min = Math.ceil((dir.acaba - (dir.pausa || dir.hora())) / 60000)
  return <small>{min > 0 ? `Quedan ${min} min` : 'Última ronda'}</small>
}
// En directo (u.libre) pujan todos a la vez y cada puja vuelve a poner el reloj; en la práctica, por turnos
function Subasta({ V, T, yo, mia, manda, dir, toca }) {
  const u = V.sub, din = V.J[yo]?.din ?? 0, dentro = u.l.includes(yo), base = u.alto || 0, puedo = u.libre ? dentro && u.de !== yo && !dir?.pausa : mia
  return (
    <div className="mo-dec mo-suba"><Escritura S={V} T={T} i={u.c} mini />
      <Alto key={u.libre && dir ? dir.plazo : 0} V={V} yo={yo} dir={u.libre ? dir : null} />
      <div className={`mo-siguen ${u.l.length > 5 ? 'mo-prieto' : ''}`}>{u.l.map((j) => <span key={j} className={j === (u.libre ? u.de : u.turno) ? 'on' : ''}><Avatar name={V.J[j].name} size={u.l.length > 5 ? 20 : 24} /></span>)}</div>
      {puedo ? <div className="mo-pujas">{[10, 50, 100].map((n) => <button key={n} disabled={manda || base + n > din} onClick={() => toca({ k: 'puja', n: base + n })}><small>+{n}</small>{mil(base + n)}</button>)}<button className="fuera" disabled={manda} onClick={() => toca({ k: 'fuera' })}>Me planto</button></div>
        : <p className="mo-mini">{u.libre ? (u.de === yo ? 'A ver si alguien sube' : !esta(V, yo) ? 'Están pujando' : dentro ? 'En pausa' : din <= base ? 'Ya no te llega para subir' : 'Te has plantado') : dentro ? 'Espera a que pujen los demás' : esta(V, yo) ? 'Te has plantado' : 'Están pujando'}</p>}
    </div>
  )
}
// Cómo va la subasta. Con reloj, la barra se vacía y al final canta «a la una, a las dos…»
function Alto({ V, yo, dir }) {
  const u = V.sub, [q, setQ] = useState(() => (dir ? dir.plazo - dir.hora() : 1e9)), tot = useRef(Math.max(1000, q)), s = Math.max(0, Math.ceil(q / 1000)), corre = dir && !dir.pausa
  useEffect(() => {
    if (!corre) return
    let ult = 99
    const t = setInterval(() => { const x = dir.plazo - dir.hora(), n = Math.ceil(x / 1000); setQ(x); if (n !== ult && n <= 4 && n > 0) synth.tone(n < 3 ? 880 : 660, 0.07, 'triangle', 0.1); ult = n }, 200)
    return () => clearInterval(t)
  }, [corre])
  const canta = corre && s <= 4 ? (u.de == null ? '¿Nadie puja?' : s > 2 ? 'A la una…' : s > 0 ? 'A las dos…' : '¡Y a las tres!') : null
  return <div className={`mo-alto ${canta ? 'ya' : ''}`}>{u.de == null ? <span>{canta || `Nadie ha pujado. Vale ${CASILLAS[u.c].precio}`}</span> : <><Avatar name={V.J[u.de].name} size={32} /><span>{canta || (u.de === yo ? 'Vas ganando' : `Gana ${corto(V.J[u.de].name)}`)}</span><Tur n={u.alto} /></>}{corre && <u style={{ width: `${Math.max(0, Math.min(1, q / tot.current)) * 100}%` }} />}</div>
}

const Paisaje = () => (
  <svg className="mo-paisaje" viewBox="0 0 280 280" preserveAspectRatio="none" aria-hidden="true">
    <defs><linearGradient id="moc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#152a63" /><stop offset=".55" stopColor="#2f5fae" /><stop offset="1" stopColor="#7fb4e6" /></linearGradient></defs>
    <rect width="280" height="280" fill="url(#moc)" />
    {Array.from({ length: 30 }, (_, i) => <circle key={i} cx={(i * 73) % 280} cy={(i * 47) % 190} r={i % 4 ? 0.9 : 1.6} fill="#fff" opacity={i % 3 ? 0.5 : 0.9} />)}
    <path d="M0 226 Q66 194 140 216 T280 204 V280 H0Z" fill="#c4ddf5" /><path d="M0 250 Q78 228 156 244 T280 236 V280 H0Z" fill="#fff" />
    {[[26, 222, 0.9], [252, 212, 0.95], [226, 218, 0.65]].map(([x, y, s]) => <g key={x} transform={`translate(${x} ${y}) scale(${s})`}><path d="M0 -44 L14 -16 H7 L18 2 H-18 L-7 -16 H-14Z" fill="#1f6b45" /><path d="M0 -44 L6 -32 L0 -35 L-6 -32Z" fill="#fff" /><rect x="-3" y="2" width="6" height="7" fill="#6b3d22" /></g>)}
    <image href={CASITA} x="56" y="208" width="34" height="34" /><image href={CASITA} x="184" y="214" width="26" height="26" />
  </svg>
)

// ---------- hojas que suben desde abajo ----------
function Hoja({ h, ...P }) {
  const t = { casilla: '', mias: 'Mis calles', cambios: 'Cambios', ricos: 'Quién va ganando', reglas: 'Reglas', oferta: 'Proponer un cambio', jugador: '' }[h.k]
  return (
    <div className="mo-velo abajo" onClick={P.cierra}>
      <div className="mo-hoja" role="dialog" aria-modal="true" aria-label={t || 'Detalle'} onClick={(e) => e.stopPropagation()}>
        <div className="mo-hc"><h3>{h.k === 'jugador' ? P.S.J[h.j].name : t}</h3><button className="mo-x" aria-label="Cerrar" onClick={P.cierra}>✕</button></div>
        {h.k === 'casilla' ? <HCasilla {...P} i={h.i} /> : h.k === 'mias' ? <HMias {...P} /> : h.k === 'cambios' ? <HCambios {...P} /> : h.k === 'oferta' ? <HOferta {...P} o={h.o} pide={h.pide} /> : h.k === 'ricos' ? <HRicos {...P} /> : h.k === 'jugador' ? <HJugador {...P} j={h.j} /> : <HReglas S={P.S} dir={P.dir} />}
      </div>
    </div>
  )
}

// Construir, vender, hipotecar y levantar, con el motivo cuando no se puede
function Botones({ S, yo, i, toca }) {
  const x = CASILLAS[i], c = S.C[i], casa = BARRIOS[x.b].casa, w = (q) => pegas(S, yo, i, q), mc = x.k === 'calle' && !c.h && c.c < 5 ? w('casa') : null
  return (
    <>
      <div className="mo-dos env">
        {x.k === 'calle' && !c.h && c.c < 5 && <button className="mo-btn" disabled={!!mc} onClick={() => toca({ k: 'casa', c: i }, true)}>{c.c === 4 ? 'Poner hotel' : 'Poner casa'}<small><Tur n={-casa} /></small></button>}
        {c.c > 0 && <button className="mo-btn no" disabled={!!w('vender')} onClick={() => toca({ k: 'vender', c: i }, true)}>{c.c === 5 ? 'Vender hotel' : 'Vender casa'}<small><Tur n={casa / 2} sign /></small></button>}
        {!c.h && !c.c && <button className="mo-btn no" disabled={!!w('hipoteca')} onClick={() => toca({ k: 'hipoteca', c: i }, true)}>Hipotecar<small><Tur n={hipoteca(i)} sign /></small></button>}
        {c.h && <button className="mo-btn" disabled={!!w('levanta')} onClick={() => toca({ k: 'levanta', c: i }, true)}>Levantar hipoteca<small><Tur n={-levantar(i)} /></small></button>}
      </div>
      {mc && <p className="mo-nota">{mc}.</p>}
    </>
  )
}
function HCasilla({ S, T, yo, i, toca, abre }) {
  const x = CASILLAS[i], c = S.C[i], o = c?.d, aqui = S.J.filter((p) => p.pos === i && !p.fuera)
  return (
    <>
      <Escritura S={S} T={T} i={i} />
      {x.b && <div className="mo-de">{o == null ? <p>Está libre. A quien caiga aquí le cuesta <Tur n={x.precio} /></p> : <><Avatar name={S.J[o].name} size={40} /><p>{o === yo ? 'Es de tu propiedad' : `Es de ${S.J[o].name}`}{c.h ? '. Tiene hipoteca: no cobra.' : x.k === 'servicio' ? '.' : <>. Ahora cobra <b>{mil(alquiler(S, i))}</b>.</>}</p></>}</div>}
      {i === 20 && <p className="mo-nota">{S.op.bote ? <>Ahora mismo hay <Tur n={S.bote} /> en el bote. Quien cae aquí se lo lleva.</> : 'Es una casilla de descanso: ni se paga ni se cobra.'}</p>}
      {o === yo && o != null && esta(S, yo) && <Botones S={S} yo={yo} i={i} toca={toca} />}
      {o != null && o !== yo && esta(S, yo) && (pegas(S, o, i, 'cambio') ? <p className="mo-nota">Hay casas en el barrio: así no se puede cambiar.</p> : <button className="mo-btn" onClick={() => abre({ k: 'oferta', o, pide: i })}>Proponer un cambio</button>)}
      {aqui.length > 0 && <div className="mo-aqui"><span>Aquí {aqui.length === 1 ? 'está' : 'están'}</span>{aqui.map((p) => <Avatar key={p.name} name={p.name} size={30} />)}</div>}
    </>
  )
}
const Casas = ({ c }) => (c === 5 ? <img className="ho" src={HOTEL} alt="Hotel" /> : Array.from({ length: c || 0 }, (_, k) => <img key={k} src={CASITA} alt="" />))
function Barrios({ S, T, j, abre, resto }) {
  return Object.keys(BARRIOS).filter((b) => enBarrio(S, j, b)).map((b) => (
    <section key={b} className="mo-barrio" style={{ '--b': BARRIOS[b].color }}>
      <h4>{T.barrios[b]}<small>{enBarrio(S, j, b)} de {BARRIOS[b].c.length}</small></h4>
      {BARRIOS[b].c.map((i) => {
        const c = S.C[i], o = c?.d
        return <div key={i} className={o === j ? '' : 'aj'}><button className="mo-li" onClick={() => abre({ k: 'casilla', i })}><img src={dibujo(T.c[i].d)} alt="" /><span><b>{T.c[i].t}</b><small>{o === j ? (c.h ? 'Con hipoteca' : CASILLAS[i].k === 'servicio' ? 'Cobra según los dados' : `Cobra ${mil(alquiler(S, i))}`) : o == null ? 'Libre' : `De ${corto(S.J[o].name)}`}</small></span></button>{o === j && <span className="mo-cc"><Casas c={c.c} /></span>}{resto?.(i, o)}</div>
      })}
    </section>
  ))
}
function HMias({ S, T, yo, toca, abre }) {
  const d = S.deudas[0]?.j === yo ? S.deudas[0] : null, p = S.J[yo], n = suyas(S, yo).length
  return (
    <>
      {d && <div className="mo-debe"><p>Debes <Tur n={d.n} /> y tienes <Tur n={p.din} /></p>{p.din >= d.n && <button className="mo-btn" onClick={() => toca({ k: 'pagar' })}>Pagar</button>}</div>}
      {n > 0 && <p className="mo-nota">En mano, {mil(p.din)}. Vendiendo e hipotecando todo, {mil(juntable(S, yo))}. Toca una calle para vender o hipotecar.</p>}
      {!n && <p className="mo-nota">Ahora mismo no tienes ninguna.</p>}
      <Barrios S={S} T={T} j={yo} abre={abre} resto={(i, o) => (o === yo ? CASILLAS[i].k === 'calle' && !pegas(S, yo, i, 'casa') && <button className="mo-mas" onClick={() => toca({ k: 'casa', c: i }, true)}>{S.C[i].c === 4 ? '+ hotel' : '+ casa'}<small>{BARRIOS[CASILLAS[i].b].casa}</small></button> : o != null && !pegas(S, o, i, 'cambio') && <button className="mo-mas" onClick={() => abre({ k: 'oferta', o, pide: i })}>Pedirla</button>)} />
      <p className="mo-nota">A la banca le quedan {S.casas} casas y {S.hoteles} hoteles.</p>
    </>
  )
}
function HJugador({ S, T, yo, j, abre }) {
  const p = S.J[j]
  return (
    <>
      <div className="mo-de"><Avatar name={p.name} size={56} mood="happy" /><p>{p.fuera ? 'Se ha arruinado y ya no juega.' : <>Tiene <Tur n={p.din} /> en mano y todo junto vale {mil(fortuna(S, j))}.{p.carcel ? ' Está fuera del grupo.' : ''}{p.pases.length ? ` Guarda ${p.pases.length === 1 ? 'un pase' : `${p.pases.length} pases`} para volver.` : ''}</>}</p></div>
      {j !== yo && !p.fuera && esta(S, yo) && <button className="mo-btn" onClick={() => abre({ k: 'oferta', o: j })}>Proponer un cambio</button>}
      <Barrios S={S} T={T} j={j} abre={abre} />
      {!p.fuera && !suyas(S, j).length && <p className="mo-nota">Todavía no tiene calles.</p>}
    </>
  )
}

const Lado = ({ S, T, quien, l, mas }) => <div className="mo-lado"><Avatar name={S.J[quien].name} size={34} /><small>{corto(S.J[quien].name)} da</small>{l.map((i) => <span key={i} className="mo-pc" style={{ '--b': BARRIOS[CASILLAS[i].b].color }}><img src={dibujo(T.c[i].d)} alt="" /><b>{T.c[i].t}</b>{S.C[i].h && <small>Con hipoteca</small>}</span>)}{mas > 0 && <Tur n={mas} />}{!l.length && mas <= 0 && <small>Nada todavía</small>}</div>
const completa = (S, j, l) => l.filter((i) => CASILLAS[i].k === 'calle' && BARRIOS[CASILLAS[i].b].c.every((c) => l.includes(c) || deQuien(S, c) === j)).map((i) => CASILLAS[i].b)
function HCambios({ S, T, yo, toca, abre }) {
  const r = S.of.filter((f) => f.a === yo), e = S.of.filter((f) => f.j === yo)
  const Trato = ({ f, children }) => {
    const mio = f.a === yo ? f.doy : f.pido, suyo = f.a === yo ? f.pido : f.doy, o = f.a === yo ? f.j : f.a, a = completa(S, yo, mio)[0], b = completa(S, o, suyo)[0]
    return <div className="mo-trato"><div><Lado S={S} T={T} quien={f.j} l={f.doy} mas={f.mas} /><i>⇄</i><Lado S={S} T={T} quien={f.a} l={f.pido} mas={-f.mas} /></div>{(a || b) && <p className="mo-nota">{[a && `Tú completas «${T.barrios[a]}»`, b && `${corto(S.J[o].name)} completa «${T.barrios[b]}»`].filter(Boolean).join('. ')}.</p>}<div className="mo-dos">{children}</div></div>
  }
  return (
    <>
      {r.map((f) => <Trato key={f.id} f={f}><button className="mo-btn no" onClick={() => toca({ k: 'retira', id: f.id })}>No, gracias</button><button className="mo-btn" onClick={() => toca({ k: 'acepta', id: f.id })}>Trato hecho</button></Trato>)}
      {e.length > 0 && <h4 className="mo-h4">Esperando respuesta</h4>}
      {e.map((f) => <Trato key={f.id} f={f}><button className="mo-btn no" onClick={() => toca({ k: 'retira', id: f.id })}>Retirar</button></Trato>)}
      {esta(S, yo) && <><h4 className="mo-h4">Proponer un cambio a</h4>
        <div className="mo-quien">{vivos(S).filter((j) => j !== yo).map((j) => <button key={j} onClick={() => abre({ k: 'oferta', o: j })}><Avatar name={S.J[j].name} size={44} /><b>{corto(S.J[j].name)}</b><small>{suyas(S, j).length === 1 ? '1 calle' : `${suyas(S, j).length} calles`}</small></button>)}</div></>}
    </>
  )
}
function HOferta({ S, T, yo, o, pide, toca }) {
  const [doy, setDoy] = useState([]), [pido, setPido] = useState(pide != null ? [pide] : []), [mas, setMas] = useState(0)
  const max = S.J[yo].din, min = -S.J[o].din, v = Math.max(min, Math.min(max, mas)), sube = (n) => { sfx.tap(); setMas(Math.max(min, Math.min(max, v + n))) }
  const Elige = ({ j, l, set }) => {
    const op = suyas(S, j).filter((i) => !pegas(S, j, i, 'cambio'))
    return op.length ? <div className="mo-pide-l">{op.map((i) => <button key={i} aria-pressed={l.includes(i)} className={l.includes(i) ? 'on' : ''} style={{ '--b': BARRIOS[CASILLAS[i].b].color }} onClick={() => { sfx.tap(); set(l.includes(i) ? l.filter((x) => x !== i) : [...l, i]) }}><img src={dibujo(T.c[i].d)} alt="" /><b>{T.c[i].n}</b></button>)}</div> : <p className="mo-nota">No hay calles que se puedan cambiar.</p>
  }
  const vale = (doy.length || v > 0) && (pido.length || v < 0)
  return (
    <>
      <div className="mo-trato"><div><Lado S={S} T={T} quien={yo} l={doy} mas={v} /><i>⇄</i><Lado S={S} T={T} quien={o} l={pido} mas={-v} /></div></div>
      <h4 className="mo-h4">Le pides</h4>{Elige({ j: o, l: pido, set: setPido })}
      <h4 className="mo-h4">Le das</h4>{Elige({ j: yo, l: doy, set: setDoy })}
      <h4 className="mo-h4">{v > 0 ? 'Y le pagas' : v < 0 ? 'Y te paga' : 'Dinero'}</h4>
      <div className="mo-paso"><button onClick={() => sube(-100)}>−100</button><button onClick={() => sube(-10)}>−10</button><Tur n={Math.abs(v)} /><button onClick={() => sube(10)}>+10</button><button onClick={() => sube(100)}>+100</button></div>
      <button className="mo-btn" disabled={!vale} onClick={() => toca({ k: 'oferta', a: o, doy, pido, mas: v })}>Enviar a {corto(S.J[o].name)}</button>
    </>
  )
}
function HRicos({ S, yo, abre, dir }) {
  const l = orden(S), max = fortuna(S, l[0]) || 1
  return (
    <>
      <div className="mo-ricos">{l.map((j, k) => { const p = S.J[j], f = fortuna(S, j), n = suyas(S, j).length; return <button key={j} className={j === yo ? 'yo' : ''} onClick={() => abre({ k: 'jugador', j })}><b>{k + 1}</b><Avatar name={p.name} size={38} mood={k < 1 ? 'happy' : 'idle'} /><span><b>{p.name}</b><small>{p.fuera ? 'Se ha arruinado' : `${n === 1 ? '1 calle' : `${n} calles`}, ${mil(p.din)} en mano`}</small><i style={{ width: `${(100 * f) / max}%` }} /></span><Tur n={f} /></button> })}</div>
      <p className="mo-nota">Cuenta el dinero, las calles y lo que han costado las casas. {dir?.acaba ? 'Cuando se acabe el tiempo, gana quien más tenga.' : 'Gana quien arruina a todos los demás.'}</p>
    </>
  )
}
function HReglas({ S, dir }) {
  return (
    <ul className="mo-reglas">
      <li><img src={TURRON} alt="" /><p><b>Se empieza con {mil(R.inicial)}</b> y se cobran {R.salida} cada vez que se pasa por la Salida. Gana quien queda en pie cuando los demás se arruinan.{dir?.acaba ? ' Esta partida tiene hora de fin: al acabar la ronda, gana quien más tenga entre dinero, calles y casas.' : ''}</p></li>
      {dir && <li><img src={dibujo('megafono')} alt="" /><p><b>Cada turno tiene su tiempo.</b> Si se acaba, el móvil hace lo justo por ti. Puedes salir y volver cuando quieras, y cualquiera puede parar la partida desde la ✕.</p></li>}
      <li><img src={dibujo('sorpresa')} alt="" /><p><b>Por turnos, con dos dados.</b> Los dobles dan otra tirada. Con tres dobles seguidos, a la cárcel.</p></li>
      <li><img src={dibujo('castillo')} alt="" /><p><b>Si caes en una calle libre, la compras o sale a subasta.</b> {S.op.libre ? 'Puja quien quiera, también tú, y cada puja da unos segundos para subirla. Si nadie sube, es de quien iba ganando.' : 'En la subasta pujan todos, también tú.'}</p></li>
      <li><img src={dibujo('ave')} alt="" /><p><b>Alquileres.</b> Con el barrio entero y sin casas se cobra el doble. Los transportes cobran 25, 50, 100 o 200 según cuántos tengas. Los servicios, 4 veces los dados, o 10 si tienes los dos.</p></li>
      <li><img src={CASITA} alt="" /><p><b>Casas y hoteles.</b> Se ponen en tu turno, con el barrio entero y sin hipotecas, y siempre por igual en todas sus calles. Tras 4 casas viene el hotel. Hay {R.casas} casas y {R.hoteles} hoteles: si se acaban, toca esperar. Se venden a mitad de precio.</p></li>
      <li><img src={dibujo('sello')} alt="" /><p><b>Hipotecas.</b> La banca te da la mitad del precio y la calle deja de cobrar. Recuperarla cuesta un 10 % más.</p></li>
      <li><img src={dibujo('fuera')} alt="" /><p><b>La cárcel es estar fuera del grupo.</b> Se sale con dobles, con un pase o pagando {R.fianza}. Al tercer intento sin dobles se paga y se sale. Desde dentro sigues cobrando alquileres.</p></li>
      <li><img src={dibujo('mensaje')} alt="" /><p><b>Cambios.</b> Se pueden cambiar calles y dinero con cualquiera, si no hay casas en el barrio.</p></li>
      <li><img src={dibujo('brasero')} alt="" /><p><b>La sobremesa.</b> {S.op.bote ? 'En esta partida, las multas y cuentas se guardan aquí y se las lleva quien cae.' : 'Es solo descanso: ni se paga ni se cobra.'}</p></li>
    </ul>
  )
}
