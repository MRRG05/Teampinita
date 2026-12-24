import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Avatar, Muneco, faceKey } from '../caras'
import Confeti from '../confeti'
import { fanfarria } from '../fanfarria'
import { MuteBtn } from '../games/portada'
import { sfx, synth } from '../games/sfx'
import { notify, useOcupado } from '../ui'
import { CASITA, MALO, TURRON, dibujo } from './arte'
import { BARRIOS, CASILLAS, FUERA, N, R, TRENES, alquiler, cualToca, deQuien, enBarrio, enCasa, fortuna, orden, precioOpa, puedeCasita, suyas, tabla } from './reglas'
import '../screens/gala.css'
import '../screens/casino.css'
import './mono.css'

const corto = (n) => n.split(' ')[0]
const espera = (ms) => new Promise((ok) => setTimeout(ok, ms))
const quieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches
// Nombre de una calle en mitad de una frase: «El metro» → «el metro», y luego «de el» → «del»
const enFrase = (t) => t.replace(/^(El|La|Los|Las) /, (x) => x.toLowerCase())
const junta = (t) => t.replace(/\b(de|a) el /g, (_, x) => (x === 'a' ? 'al ' : 'del '))
const mil = (n) => n.toLocaleString('es-ES')
export const Tur = ({ n, sign }) => <span className="mo-tur"><img src={TURRON} alt="" draggable={false} />{sign && n > 0 ? '+' : ''}{mil(n)}</span>

// ---------- el tablero: 7 casillas de ancho por 13 de alto, para que llene un móvil en vertical ----------
const COLS = 7, ROWS = 13
const sitio = (i) => (i <= 6 ? [6 - i, 12] : i <= 18 ? [0, 18 - i] : i <= 24 ? [i - 18, 0] : [6, i - 24])
const lado = (i) => (i % 24 === 0 || i === 6 || i === 18 ? 'e' : i < 6 ? 'b' : i < 18 ? 'l' : i < 24 ? 't' : 'r')

function Casilla({ S, T, i, yo, onTap, pick, foco }) {
  const x = CASILLAS[i], o = deQuien(S, i), t = T.c[i], [c, r] = sitio(i)
  const vale = pick && o != null && o !== yo && i !== S.malo
  return (
    <button className={`mo-c ${lado(i)} ${o === yo ? 'mia' : ''} ${pick ? (vale ? 'vale' : 'nova') : ''} ${foco ? 'foco' : ''}`} style={{ gridColumn: c + 1, gridRow: r + 1, '--b': x.b ? BARRIOS[x.b].color : 'transparent' }} onClick={() => onTap(i)} aria-label={`${t.t}${o != null ? `, de ${S.J[o].name}` : ''}`}>
      {x.b && <i className="mo-banda">{Array.from({ length: S.C[i]?.c || 0 }, (_, k) => <img key={k} src={CASITA} alt="" draggable={false} />)}</i>}
      <img className="mo-dib" src={dibujo(t.d)} alt="" draggable={false} />
      <b className={t.n.length > 10 ? 'l' : ''}>{t.n}</b>
      {o != null && <span className="mo-due"><Avatar name={S.J[o].name} size={17} /></span>}
    </button>
  )
}

// Las 14 fichas. En la misma casilla se reparten para que se vean todas; la mía, delante y más grande.
function Fichas({ S, yo, cw, ch, salta }) {
  const por = {}
  S.J.forEach((p, j) => (por[p.pos] ||= []).push(j))
  return S.J.map((p, j) => {
    const l = por[p.pos], n = l.length, k = l.indexOf(j), [c, r] = sitio(p.pos), mia = j === yo, s = mia ? 34 : n > 6 ? 19 : n > 3 ? 21 : 24
    const fila = Math.min(n, 5), dx = mia || n === 1 ? 0 : ((k % 5) - (fila - 1) / 2) * Math.min(13, (cw * 1.1) / fila), dy = mia || n === 1 ? 0 : Math.floor(k / 5) * 11 - (n > 5 ? 8 : 0)
    return <span key={j} className={`mo-f ${mia ? 'yo' : ''} ${mia && salta ? 'salta' : ''} ${p.fuera ? 'preso' : ''}`} style={{ width: s, height: s, transform: `translate(${(c + 0.5) * cw + dx - s / 2}px, ${(r + 0.55) * ch + dy - s / 2}px)`, zIndex: mia ? 30 : 10 + r }}><Muneco name={p.name} mood={mia ? 'happy' : 'idle'} /></span>
  })
}

const PUNTOS = { 1: [5], 2: [1, 9], 3: [1, 5, 9], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] }
const GIRO = { 1: '0deg, 0deg', 2: '-90deg, 0deg', 3: '0deg, -90deg', 4: '0deg, 90deg', 5: '90deg, 0deg', 6: '0deg, 180deg' }
function Dado({ n, gira, k }) {
  const [x, y] = GIRO[n].split(', ')
  return <span className={`mo-dado ${gira ? 'gira' : ''}`} style={{ '--k': k }}><span style={{ transform: `rotateX(${x}) rotateY(${y})` }}>{[1, 2, 3, 4, 5, 6].map((c) => <i key={c} className={`c${c}`}>{Array.from({ length: 9 }, (_, p) => <em key={p} className={PUNTOS[c].includes(p + 1) ? 'on' : ''} />)}</i>)}</span></span>
}

// ---------- la escritura de una calle ----------
const FILAS = ['Sola', 'Con dos del barrio', 'Barrio entero', 'Con 1 casita', 'Con 2 casitas', 'Con 3 casitas']
function Escritura({ S, T, i, mini }) {
  const x = CASILLAS[i], t = T.c[i], o = deQuien(S, i), tren = x.k === 'tren'
  const filas = tren ? TRENES.slice(1).map((n, k) => [`Con ${k + 1} de los 3`, n]) : tabla(S, i).map((n, k) => [FILAS[k], n])
  const va = o == null ? -1 : tren ? enBarrio(S, o, 'T') - 1 : cualToca(S, i)
  return (
    <div className={`mo-esc ${mini ? 'mini' : ''}`} style={{ '--b': x.b ? BARRIOS[x.b].color : '#6b7a90' }}>
      <header><img src={dibujo(t.d)} alt="" /><div><small>{x.b ? T.barrios[x.b] : 'Casilla especial'}</small><b>{t.t}</b></div></header>
      {t.f && <p>{t.f}</p>}
      {x.b && (mini
        ? <p className="mo-pide">Alquiler <b>{filas[0][1]}</b>{!tren && <> · con 3 casitas <b>{filas[5][1]}</b></>}</p>
        : <table><tbody>{filas.map(([l, n], k) => <tr key={l} className={k === va ? 'va' : ''}><td>{l}</td><td><Tur n={n} /></td></tr>)}</tbody></table>)}
    </div>
  )
}

// Cartel que sale en medio y espera a que lo toques
function Cartel({ f, S, T, yo }) {
  return (
    <div className="mo-velo" onClick={f.ok}>
      <div className={`mo-cartel ${f.tono || ''}`} role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        {f.sobre && <small className="mo-sobre">{f.sobre}</small>}
        <div className="mo-pic">{f.cara != null ? <Muneco name={S.J[f.cara].name} mood={f.triste ? 'idle' : 'happy'} /> : <img src={f.img} alt="" />}</div>
        {f.titulo && <h3>{f.titulo}</h3>}
        <p>{f.texto}</p>
        {f.n != null && <div className={`mo-total ${f.n > 0 ? 'up' : 'dn'}`}><Tur n={f.n} sign /></div>}
        {f.lista && <ul>{f.lista.map(([img, l], k) => <li key={k}><img src={img} alt="" />{l}</li>)}</ul>}
        <button className="mo-btn" onClick={f.ok}>{f.boton || 'Seguir'}</button>
      </div>
      {f.fiesta && <Confeti power={130} y={0.4} />}
    </div>
  )
}

// ---------- lo que ha pasado, en una línea ----------
export function noticia(e, S, T, yo) {
  const q = (j) => corto(S.J[j].name), a = (j) => (j === yo ? 'ti' : q(j)), c = (i) => enFrase(T.c[i].t), mio = e.j === yo
  const v = (tu, el) => (mio ? tu : `${q(e.j)} ${el}`)
  const t = () => {
    switch (e.k) {
      case 'compra': return `${v('Compras', 'compra')} ${c(e.c)}`
      case 'opa': return e.o === yo ? `${q(e.j)} te quita ${c(e.c)} por ${mil(e.n)}` : `${v('Le quitas', 'le quita')} ${c(e.c)} a ${a(e.o)} por ${mil(e.n)}`
      case 'renta': return e.o === yo ? `${q(e.j)} te paga ${mil(e.n)} de alquiler` : `${v('Pagas', 'paga')} ${mil(e.n)} a ${a(e.o)}`
      case 'echado': return mio ? 'Te echan del grupo' : `Echan del grupo a ${q(e.j)}`
      case 'ruina': return v('Te quedas sin blanca', 'se queda sin blanca')
      case 'bote': return `${v('Te llevas', 'se lleva')} el bote: ${mil(e.n)}`
      case 'malo': return `El malo se planta en ${c(e.c)}${e.o === yo ? ', que es tuya' : ''}`
      case 'casita': return `${v('Pones', 'pone')} una casita en ${c(e.c)}`
      case 'trato': return e.f.j === yo ? `${q(e.j)} acepta tu cambio y te quedas ${c(e.f.pide)}` : mio ? `Cambias con ${q(e.f.j)}: le das ${c(e.f.pide)}` : `${q(e.f.j)} y ${q(e.j)} hacen un cambio`
      case 'embargo': return e.casita ? `${v('Pierdes', 'pierde')} una casita en ${c(e.c)}` : `${v('Pierdes', 'pierde')} ${c(e.c)}, que queda libre`
      case 'oferta': return e.a === yo ? `${q(e.j)} te propone un cambio` : null
      case 'rechaza': return e.f.j === yo ? `${q(e.j)} no quiere tu cambio` : null
      default: return null
    }
  }
  const x = t(); return x && junta(x)
}
const meToca = (e, yo) => e.j === yo || e.o === yo || e.a === yo || e.f?.j === yo || e.f?.a === yo

// Lo que ha pasado sin mí: alquileres, calles que me han quitado, el malo…
export function resumen(S, T, yo, desde) {
  const l = S.log.filter((e) => e.i > desde && e.j !== yo && meToca(e, yo)), L = []
  const renta = l.filter((e) => e.k === 'renta' && e.o === yo), t = renta.reduce((a, e) => a + e.n, 0)
  if (t) L.push([TURRON, `Has cobrado ${mil(t)} en ${renta.length} ${renta.length === 1 ? 'alquiler' : 'alquileres'}`])
  l.filter((e) => e.k !== 'renta').slice(-6).forEach((e) => { const n = noticia(e, S, T, yo); if (n) L.push([e.k === 'malo' ? MALO : e.c != null ? dibujo(T.c[e.c].d) : e.f ? dibujo(T.c[e.f.pide].d) : dibujo('mensaje'), n]) })
  return L
}

// ---------- la partida ----------
// S: la partida según quien manda (el servidor o el ensayo). act(accion) la cambia y devuelve { S, ev }. La pantalla cuenta lo que ha pasado paso a paso
// sobre su propia copia (V) y, al acabar, se pone al día con S. vacio: lo que se enseña cuando no quedan tiradas.
export default function Mono({ S, yo, T, act, onClose, onQuieto, vacio, aviso, titulo = 'Monopiñita', dias, children }) {
  const [V, setV] = useState(S), [ocup, setOcup] = useState(false)
  const [dados, setDados] = useState({ d: [3, 4], gira: false }), [cam, setCam] = useState(false), [salta, setSalta] = useState(0)
  const [cartel, setCartel] = useState(null), [hoja, setHoja] = useState(null), [toast, setToast] = useState(null), [vuela, setVuela] = useState([]), [foco, setFoco] = useState(null), [fiesta, setFiesta] = useState(0)
  const caja = useRef(null), [m, setM] = useState({ cw: 50, ch: 44 }), vivo = useRef(true), ocupado = useRef(false)
  useOcupado(true)
  useEffect(() => { vivo.current = true; return () => { vivo.current = false } }, [])
  useLayoutEffect(() => {
    const mide = () => { const b = caja.current.getBoundingClientRect(), cw = Math.floor(Math.min(b.width, 520) / COLS), ch = Math.floor(Math.min(b.height / ROWS, cw * 1.12)); setM({ cw, ch }) }
    mide(); const ro = new ResizeObserver(mide); ro.observe(caja.current); return () => ro.disconnect()
  }, [])
  useEffect(() => { if (!ocup) setV(S) }, [S, ocup])
  const p = V.J[yo], pend = !ocup && p.pend[0], W = m.cw * COLS, H = m.ch * ROWS
  useEffect(() => { onQuieto?.(!ocup && !pend && !cartel && !hoja) }, [ocup, !!pend, !!cartel, !!hoja])

  const avisa = (t) => { const k = Math.random(); setToast({ t: junta(t), k }); setTimeout(() => setToast((x) => (x?.k === k ? null : x)), 2200) }
  const muestra = (f) => new Promise((ok) => setCartel({ ...f, texto: junta(f.texto), ok: () => { sfx.tap(); setCartel(null); ok() } }))
  useEffect(() => { if (aviso) muestra(aviso).then(aviso.visto) }, [aviso])

  const toca = useCallback(async (a) => {
    if (ocupado.current) return
    ocupado.current = true; setOcup(true)
    let W0 = structuredClone(V)
    const pon = (f) => { W0 = structuredClone(W0); f(W0); setV(W0) }
    const calma = quieto() ? 0.25 : 1, zz = (ms) => espera(ms * calma)
    try {
      if (a.k === 'tirar') { setDados((x) => ({ ...x, gira: true })) }
      const { S: F, ev } = await act(a)
      const N_ = (i) => enFrase(T.c[i].t), Nm = (i) => T.c[i].t
      for (const e of ev) {
        if (!vivo.current) return
        const mio = e.j === yo
        if (e.k === 'dados') {
          for (let i = 0; i < 6; i++) { synth.noise(0.045, 0.16, 2600, 500); await zz(115) }
          pon((s) => { s.J[yo].tir-- }); setDados({ d: e.d, gira: false }); synth.tone(180, 0.09, 'sine', 0.25, 90); await zz(620)
          if (e.d[0] + e.d[1] === 7) { avisa('¡Un 7! Al acabar, mueves al malo') }
        } else if (e.k === 'mueve') {
          setCam(true); await zz(380)
          const n = Math.abs(e.n), s = Math.sign(e.n), paso = n > 12 ? 70 : 175
          for (let i = 1; i <= n; i++) {
            const pos = (e.de + s * i + N) % N
            pon((x) => { x.J[yo].pos = pos }); setSalta((k) => k + 1); synth.tone(420 + i * 22, 0.06, 'triangle', 0.1, 620 + i * 22); await zz(paso)
          }
        } else if (e.k === 'cae') { setFoco(e.c); sfx.go(); await zz(620); setCam(false); await zz(260) }
        else if (e.k === 'din') {
          pon((s) => { s.J[e.j].din += e.n })
          if (mio) { const k = Math.random(); setVuela((l) => [...l, { n: e.n, k }]); setTimeout(() => setVuela((l) => l.filter((x) => x.k !== k)), 1500); e.n > 0 ? sfx.good() : sfx.flip(); if (e.por === 'salida') { avisa(`Pasas por la Salida: +${R.salida}`); await zz(260) } else await zz(320) }
        } else if (e.k === 'renta') {
          const casa = enCasa(W0, e.c), n = W0.C[e.c].c
          sfx.bad(); await muestra({ cara: e.o, titulo: `Le pagas a ${corto(W0.J[e.o].name)}`, texto: `Has caído en ${N_(e.c)}${n ? `, con ${n} ${n === 1 ? 'casita' : 'casitas'}` : ''}.${casa ? ' Además está en su casa y cobra la mitad más.' : ''}`, n: -e.n, tono: 'mal', boton: 'Pagar' })
        } else if (e.k === 'sinpagar') {
          sfx.star(); await muestra({ img: e.por === 'malo' ? MALO : dibujo(e.por === 'fuera' ? 'fuera' : 'botica'), titulo: 'Hoy no se paga', texto: e.por === 'malo' ? `El malo está plantado en ${N_(e.c)} y aquí no cobra nadie.` : e.por === 'fuera' ? `${Nm(e.c)} es de ${corto(W0.J[e.o].name)}, pero está fuera del grupo y no cobra.` : `Era un alquiler de ${corto(W0.J[e.o].name)}, pero gastas tu vacuna.`, tono: 'bien' })
        } else if (e.k === 'micasa') { avisa('Estás en una calle tuya'); await zz(500) }
        else if (e.k === 'tope') await muestra({ img: dibujo(T.c[e.c].d), titulo: 'Hoy ya has comprado', texto: `${Nm(e.c)} está libre, pero a la banca solo se le compra una calle al día.` })
        else if (e.k === 'pago') { sfx.bad(); await muestra({ img: dibujo(T.c[e.c].d), titulo: Nm(e.c), texto: T.c[e.c].f, n: -e.n, tono: 'mal', boton: 'Pagar' }) }
        else if (e.k === 'bote') { fanfarria.tachan(true); pon((s) => { s.bote = 0 }); await muestra({ img: dibujo('bote'), titulo: '¡El bote es tuyo!', texto: 'Todo lo que ha pagado la gente en cenas, cuestas y multas.', n: e.n, tono: 'bien', fiesta: true, boton: 'Al bolsillo' }) }
        else if (e.k === 'tarjeta') { sfx.level(); const x = T.mazos[e.m][e.t]; await muestra({ img: dibujo(e.m), sobre: e.m === 'sorpresa' ? 'Sorpresa' : 'Mensaje del grupo', texto: x.t, tono: e.m }) }
        else if (e.k === 'echado') {
          sfx.boom(); if (e.por !== 'tarjeta') await muestra({ img: dibujo('echado'), titulo: '¡A la calle!', texto: e.por === 'dobles' ? `Tres dobles seguidos. ${T.echado}` : T.echado, tono: 'mal' })
          pon((s) => { s.J[yo].pos = FUERA; s.J[yo].fuera = R.intentos }); await zz(500)
        } else if (e.k === 'vuelve') { pon((s) => { s.J[yo].fuera = 0 }); sfx.star(); avisa(e.por === 'dobles' ? '¡Dobles! Vuelves al grupo' : e.por === 'pase' ? 'Gastas el pase y vuelves al grupo' : `Pagas ${R.fianza} y vuelves al grupo`); await zz(700) }
        else if (e.k === 'sigue') { sfx.bad(); avisa(`Sin dobles sigues fuera. Te queda ${e.q} intento`); await zz(700) }
        else if (e.k === 'embargo') { if (mio) await muestra({ img: e.casita ? CASITA : dibujo(T.c[e.c].d), titulo: 'No te llegaba', texto: e.casita ? `Se vende una casita de ${N_(e.c)} a mitad de precio.` : `El banco se queda con ${N_(e.c)} y vuelve a estar libre.`, tono: 'mal' }) }
        else if (e.k === 'ruina') { if (mio) { sfx.boom(); await muestra({ cara: yo, triste: true, titulo: 'Sin blanca', texto: `No te queda nada que vender. Al grupo le das pena y te prestan ${R.rescate} para seguir.`, tono: 'mal' }) } }
        else if (e.k === 'otra') { avisa('¡Dobles! Otra tirada'); await zz(300) }
        else if (e.k === 'compra') {
          fanfarria.tachan(false); const b = CASILLAS[e.c].b, lleno = enBarrio(F, yo, b) === 3
          pon((s) => { s.C[e.c] = F.C[e.c]; s.J[yo].pend = [] }); setFiesta((k) => k + 1)
          if (lleno) { fanfarria.tachan(true); await muestra({ img: dibujo(T.c[e.c].d), titulo: '¡Barrio completo!', texto: `Las tres de «${T.barrios[b]}» son tuyas.`, tono: 'bien', fiesta: true }) } else avisa(`${Nm(e.c)} es tuya`)
        } else if (e.k === 'opa') {
          fanfarria.tachan(true); pon((s) => { s.C[e.c] = F.C[e.c]; s.J[yo].pend = [] })
          await muestra({ cara: e.o, triste: true, titulo: `¡Se la quitas a ${corto(W0.J[e.o].name)}!`, texto: `${Nm(e.c)} ahora es tuya. ${corto(W0.J[e.o].name)} se queda con ${mil(e.n)} y con las ganas de recuperarla.`, tono: 'bien', fiesta: true })
        } else if (e.k === 'malo') {
          sfx.boom(); pon((s) => { s.malo = e.c }); await zz(650)
          if (e.o !== yo && e.n) avisa(`Le robas ${e.n} a ${corto(W0.J[e.o].name)}`)
        } else if (e.k === 'casita') { sfx.level(); pon((s) => { s.C[e.c].c++ }); avisa(`Casita nueva en ${N_(e.c)}`); await zz(250) }
        else if (e.k === 'derriba') { sfx.splash(); pon((s) => { s.C[e.c].c-- }) }
        else if (e.k === 'tarde') await muestra({ img: dibujo(T.c[e.c].d), titulo: 'Has llegado tarde', texto: e.o != null && e.o !== yo ? `${corto(F.J[e.o].name)} se ha quedado con ${N_(e.c)} mientras te lo pensabas.` : 'Ya no se puede.' })
        else if (e.k === 'trato') { fanfarria.tachan(true); setFiesta((k) => k + 1); avisa('Trato hecho') }
        else if (e.k === 'oferta') { sfx.star(); avisa(`Propuesta enviada a ${corto(W0.J[e.a].name)}`) }
        else if (e.k === 'rechaza') { sfx.flip(); avisa('Le has dicho que no') }
        else if (e.k === 'retira') { sfx.flip(); avisa('Propuesta retirada') }
        else if (e.k === 'pasa') sfx.flip()
      }
    } catch (e) { if (vivo.current) notify(e.message) } finally {
      ocupado.current = false
      if (vivo.current) { setCam(false); setFoco(null); setDados((x) => ({ ...x, gira: false })); setOcup(false) }
    }
  }, [V, act, T, yo])

  // Quitarle una calle a alguien solo se pregunta si llega el dinero; si no, se pasa sola
  useEffect(() => { if (pend?.k === 'opa' && V === S && (deQuien(S, pend.c) == null || S.C[pend.c].c || p.din < precioOpa(S, pend.c))) toca({ k: 'pasar' }) }, [pend, V])
  const pick = pend?.k === 'malo'
  const hayPick = pick && Object.keys(V.C).some((i) => V.C[i].d !== yo && +i !== V.malo)
  useEffect(() => { if (pick && !hayPick) toca({ k: 'pasar' }) }, [pick, hayPick])
  const tapCasilla = (i) => {
    if (ocup) return
    if (pick) { const o = deQuien(V, i); if (o != null && o !== yo && i !== V.malo) toca({ k: 'malo', c: i }); return }
    sfx.tap(); setHoja({ k: 'casilla', i })
  }
  const zoom = 1.8, [pc, pr] = sitio(p.pos), entre = (x, a, b) => Math.max(a, Math.min(b, x))
  const camara = cam && !quieto() ? `translate(${entre(W / 2 - (pc + 0.5) * m.cw * zoom, W - W * zoom, 0)}px, ${entre(H / 2 - (pr + 0.5) * m.ch * zoom, H - H * zoom, 0)}px) scale(${zoom})` : 'none'
  const [mc, mr] = sitio(V.malo), recibidas = V.of.filter((f) => f.a === yo).length
  const puesto = useMemo(() => orden(V).indexOf(yo) + 1, [V])
  const news = V.log.slice(-40).map((e) => [e, noticia(e, V, T, yo)]).filter((x) => x[1]).slice(-5).reverse()
  const P = { S: V, T, yo, toca: (a) => { setHoja(null); toca(a) }, abre: (h) => { sfx.tap(); setHoja(h) }, ocup, onClose: () => setHoja(null) }

  return (
    <div className="mnp playing" style={{ '--cw': `${m.cw}px`, '--ch': `${m.ch}px` }}>
      <div className="mo-top">
        <button className="mo-x" aria-label="Salir" onClick={onClose}>✕</button>
        <div className="mo-yo"><Avatar name={p.name} size={34} mood="happy" /><Tur n={p.din} />{vuela.map((v) => <i key={v.k} className={v.n > 0 ? 'up' : 'dn'}>{v.n > 0 ? '+' : ''}{mil(v.n)}</i>)}</div>
        {(p.pases > 0 || p.vac > 0) && <div className="mo-guarda">{p.pases > 0 && <span title="Pase para volver al grupo"><img src={dibujo('fuera')} alt="Pase para volver al grupo" />{p.pases}</span>}{p.vac > 0 && <span title="Vacuna"><img src={dibujo('jeringa')} alt="Vacuna" />{p.vac}</span>}</div>}
        <span className="mo-dia">Día {V.dia}{dias ? ` de ${dias}` : ''}</span>
        <MuteBtn className="mo-x" />
      </div>
      <div className="mo-caja" ref={caja}>
        <div className="mo-marco" style={{ width: W, height: H }}>
          <div className={`mo-tab ${cam ? 'cerca' : ''}`} style={{ transform: camara }}>
            <Paisaje />
            {CASILLAS.map((x) => <Casilla key={x.i} S={V} T={T} i={x.i} yo={yo} onTap={tapCasilla} pick={pick} foco={foco === x.i} />)}
            <img className="mo-malo" src={MALO} alt="El malo" style={{ transform: `translate(${(mc + 0.5) * m.cw - 15}px, ${(mr + 0.5) * m.ch - 24}px)` }} />
            <Fichas S={V} yo={yo} cw={m.cw} ch={m.ch} salta={salta} />
            <div className="mo-centro">
              {pick ? (
                <div className="mo-dec"><img className="mo-gr" src={MALO} alt="" /><h3>¡Te ha salido un 7!</h3><p>Toca una calle de otra persona. El malo se planta allí, deja de cobrar alquiler y tú le robas {R.robo}.</p></div>
              ) : pend?.k === 'comprar' ? (
                <div className="mo-dec"><Escritura S={V} T={T} i={pend.c} mini />
                  <div className="mo-dos"><button className="mo-btn no" onClick={() => toca({ k: 'pasar' })}>Paso</button><button className="mo-btn" disabled={p.din < CASILLAS[pend.c].precio} onClick={() => toca({ k: 'comprar' })}>{p.din < CASILLAS[pend.c].precio ? 'No te llega' : 'Comprar'}<small><Tur n={CASILLAS[pend.c].precio} /></small></button></div></div>
              ) : pend?.k === 'opa' && deQuien(V, pend.c) != null ? (
                <div className="mo-dec"><Escritura S={V} T={T} i={pend.c} mini />
                  <p>{enCasa(V, pend.c) ? `Es la casa de ${corto(V.J[deQuien(V, pend.c)].name)}, por eso cuesta el doble. ¿Se la quitas?` : `No tiene casitas. ¿Se la quitas a ${corto(V.J[deQuien(V, pend.c)].name)}?`}</p>
                  <div className="mo-dos"><button className="mo-btn no" onClick={() => toca({ k: 'pasar' })}>No, déjalo</button><button className="mo-btn rojo" onClick={() => toca({ k: 'opa' })}>Quitársela<small><Tur n={precioOpa(V, pend.c)} /></small></button></div></div>
              ) : (
                <>
                  <h2 className="mo-tit">{[...titulo].map((l, i) => <i key={i} style={{ '--n': i }}>{l}</i>)}</h2>
                  <div className="mo-news">{news.length ? news.map(([e, t]) => <p key={e.i} className={meToca(e, yo) ? 'mio' : ''}><Avatar name={V.J[e.j].name} size={22} /><span>{t}</span></p>) : <p className="v"><span>Aquí saldrá lo que vaya haciendo cada uno.</span></p>}</div>
                  <div className="mo-dados"><Dado n={dados.d[0]} gira={dados.gira} k={0} /><Dado n={dados.d[1]} gira={dados.gira} k={1} /></div>
                  {p.fuera && !ocup && p.tir > 0 ? (
                    <div className="mo-fuera"><p>Estás fuera del grupo. Saca dobles o paga.</p><div className="mo-dos"><button className="mo-btn no" disabled={!p.pases && p.din < R.fianza} onClick={() => toca({ k: 'volver', pase: p.pases ? 1 : 0 })}>{p.pases ? 'Usar pase' : 'Pagar'}{!p.pases && <small><Tur n={R.fianza} /></small>}</button><button className="mo-btn" onClick={() => toca({ k: 'tirar' })}>Tirar</button></div></div>
                  ) : p.tir > 0 || ocup ? (
                    <button className="mo-btn mo-tirar" disabled={ocup} onClick={() => toca({ k: 'tirar' })}>Tirar<small>{p.tir === 1 ? 'Te queda 1 tirada' : `Te quedan ${p.tir} tiradas`}</small></button>
                  ) : vacio}
                </>
              )}
            </div>
          </div>
        </div>
        {toast && <div className="mo-toast" key={toast.k}>{toast.t}</div>}
      </div>
      <nav className="mo-nav">
        <button onClick={() => P.abre({ k: 'mias' })}><img src={CASITA} alt="" />Mis calles</button>
        <button onClick={() => P.abre({ k: 'cambios' })}><img src={dibujo('mensaje')} alt="" />Cambios{recibidas > 0 && <em>{recibidas}</em>}</button>
        <button onClick={() => P.abre({ k: 'ricos' })}><img src={TURRON} alt="" />Ricos<u>{puesto}.º</u></button>
        <button onClick={() => P.abre({ k: 'reglas' })}><img src={dibujo('libros')} alt="" />Cómo va</button>
      </nav>
      {hoja && <Hoja {...P} h={hoja} />}
      {cartel && <Cartel f={cartel} S={V} T={T} yo={yo} />}
      {children}
      {fiesta > 0 && <Confeti key={fiesta} power={70} y={0.45} />}
    </div>
  )
}

const Paisaje = () => (
  <svg className="mo-paisaje" viewBox="0 0 250 520" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <defs><linearGradient id="moc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#152a63" /><stop offset=".6" stopColor="#2f5fae" /><stop offset="1" stopColor="#7fb4e6" /></linearGradient></defs>
    <rect width="250" height="520" fill="url(#moc)" />
    {Array.from({ length: 34 }, (_, i) => <circle key={i} cx={(i * 73) % 250} cy={(i * 47) % 400} r={i % 4 ? 0.9 : 1.6} fill="#fff" opacity={i % 3 ? 0.5 : 0.9} />)}
    <path d="M0 440 Q60 400 125 428 T250 414 V520 H0Z" fill="#c4ddf5" /><path d="M0 476 Q70 446 140 468 T250 458 V520 H0Z" fill="#fff" />
    {[[24, 436, 1], [214, 424, 0.9], [190, 432, 0.7]].map(([x, y, s]) => <g key={x} transform={`translate(${x} ${y}) scale(${s})`}><path d="M0 -44 L14 -16 H7 L18 2 H-18 L-7 -16 H-14Z" fill="#1f6b45" /><path d="M0 -44 L6 -32 L0 -35 L-6 -32Z" fill="#fff" /><rect x="-3" y="2" width="6" height="7" fill="#6b3d22" /></g>)}
    <image href={CASITA} x="56" y="416" width="38" height="38" /><image href={CASITA} x="136" y="430" width="30" height="30" />
  </svg>
)

// ---------- hojas que suben desde abajo ----------
function Hoja({ h, ...P }) {
  const titulo = { casilla: '', mias: 'Mis calles', cambios: 'Cambios', ricos: 'Quién va ganando', reglas: 'Cómo va', oferta: 'Proponer un cambio' }[h.k]
  return (
    <div className="mo-velo abajo" onClick={P.onClose}>
      <div className="mo-hoja" role="dialog" aria-modal="true" aria-label={titulo || 'Calle'} onClick={(e) => e.stopPropagation()}>
        <div className="mo-hc"><h3>{titulo}</h3><button className="mo-x" aria-label="Cerrar" onClick={P.onClose}>✕</button></div>
        {h.k === 'casilla' ? <HCasilla {...P} i={h.i} /> : h.k === 'mias' ? <HMias {...P} /> : h.k === 'cambios' ? <HCambios {...P} /> : h.k === 'oferta' ? <HOferta {...P} pide={h.pide} /> : h.k === 'ricos' ? <HRicos {...P} /> : <HReglas {...P} />}
      </div>
    </div>
  )
}

function HCasilla({ S, T, yo, i, toca, abre }) {
  const x = CASILLAS[i], o = deQuien(S, i), aqui = S.J.filter((p) => p.pos === i), casita = x.k === 'calle' && BARRIOS[x.b].casita, c = S.C[i]?.c || 0
  return (
    <>
      <Escritura S={S} T={T} i={i} />
      {x.b && <div className="mo-de">{o == null ? <p>Está libre. Quien caiga aquí puede comprarla por <Tur n={x.precio} /></p> : <><Avatar name={S.J[o].name} size={40} /><p>{o === yo ? 'Es tuya' : `Es de ${S.J[o].name}`}{enCasa(S, i) && (o === yo ? ', y es tu casa: cobras la mitad más' : ', y es su casa: cobra la mitad más')}{S.malo === i ? '. Con el malo encima no se cobra.' : <>. Hoy se cobra <b>{alquiler(S, i)}</b>.</>}</p></>}</div>}
      {i === 18 && <div className="mo-de"><p>Ahora mismo hay <Tur n={S.bote} /></p></div>}
      {o === yo && x.k === 'calle' && (
        <div className="mo-dos">
          {c > 0 && <button className="mo-btn no" onClick={() => toca({ k: 'derriba', c: i })}>Vender casita<small><Tur n={casita / 2} sign /></small></button>}
          <button className="mo-btn" disabled={!puedeCasita(S, yo, i) || S.J[yo].din < casita} onClick={() => toca({ k: 'casita', c: i })}>Poner casita<small><Tur n={casita} /></small></button>
        </div>
      )}
      {o === yo && x.k === 'calle' && c < R.maxCasitas && enBarrio(S, yo, x.b) < 2 && <p className="mo-nota">Para poner casitas necesitas otra calle de «{T.barrios[x.b]}».</p>}
      {o != null && o !== yo && (c ? <p className="mo-nota">Con casitas no se puede quitar ni cambiar.</p> : <button className="mo-btn" onClick={() => abre({ k: 'oferta', pide: i })}>Proponer un cambio</button>)}
      {aqui.length > 0 && <div className="mo-aqui"><span>Aquí {aqui.length === 1 ? 'está' : 'están'}</span>{aqui.map((p) => <Avatar key={p.name} name={p.name} size={30} />)}</div>}
    </>
  )
}

function HMias({ S, T, yo, toca, abre }) {
  const bs = Object.keys(BARRIOS).filter((b) => enBarrio(S, yo, b))
  return (
    <>
      {!bs.length && <p className="mo-nota">Ahora mismo no tienes ninguna. Cae en una libre y cómprala.</p>}
      {bs.map((b) => (
        <section key={b} className="mo-barrio" style={{ '--b': BARRIOS[b].color }}>
          <h4>{T.barrios[b]}<small>{enBarrio(S, yo, b)} de 3</small></h4>
          {BARRIOS[b].c.map((i) => {
            const o = deQuien(S, i), c = S.C[i]?.c || 0
            return (
              <div key={i} className={o === yo ? '' : 'aj'}>
                <button className="mo-li" onClick={() => abre({ k: 'casilla', i })}><img src={dibujo(T.c[i].d)} alt="" /><span><b>{T.c[i].t}</b><small>{o === yo ? (S.malo === i ? 'Con el malo encima, no cobra' : `Cobra ${alquiler(S, i)}`) : o == null ? 'Libre' : `De ${corto(S.J[o].name)}`}</small></span></button>
                {o === yo ? <span className="mo-cc">{Array.from({ length: c }, (_, k) => <img key={k} src={CASITA} alt="" />)}{puedeCasita(S, yo, i) && <button className="mo-mas" disabled={S.J[yo].din < BARRIOS[b].casita} onClick={() => toca({ k: 'casita', c: i })}>+ casita<small>{BARRIOS[b].casita}</small></button>}</span> : o != null && !c && <button className="mo-mas" onClick={() => abre({ k: 'oferta', pide: i })}>Pedirla</button>}
              </div>
            )
          })}
        </section>
      ))}
    </>
  )
}

const Lado = ({ S, T, quien, i, mas }) => <div className="mo-lado"><Avatar name={S.J[quien].name} size={34} /><small>{corto(S.J[quien].name)} da</small>{i != null && <span className="mo-pc" style={{ '--b': BARRIOS[CASILLAS[i].b].color }}><img src={dibujo(T.c[i].d)} alt="" /><b>{T.c[i].t}</b></span>}{mas > 0 && <Tur n={mas} />}</div>
function HCambios({ S, T, yo, toca, abre }) {
  const r = S.of.filter((f) => f.a === yo), e = S.of.filter((f) => f.j === yo)
  const Trato = ({ f, children }) => <div className="mo-trato"><div><Lado S={S} T={T} quien={f.j} i={f.da} mas={f.mas} /><i>⇄</i><Lado S={S} T={T} quien={f.a} i={f.pide} mas={-f.mas} /></div><div className="mo-dos">{children}</div></div>
  return (
    <>
      {r.map((f) => <Trato key={f.id} f={f}><button className="mo-btn no" onClick={() => toca({ k: 'retira', id: f.id })}>No, gracias</button><button className="mo-btn" onClick={() => toca({ k: 'acepta', id: f.id })}>Trato hecho</button></Trato>)}
      {e.length > 0 && <h4 className="mo-h4">Esperando respuesta</h4>}
      {e.map((f) => <Trato key={f.id} f={f}><button className="mo-btn no" onClick={() => toca({ k: 'retira', id: f.id })}>Retirar</button></Trato>)}
      {!r.length && !e.length && <p className="mo-nota">No hay ninguna propuesta en marcha.</p>}
      <h4 className="mo-h4">Pedir una calle</h4>
      <div className="mo-pide-l">{CASILLAS.filter((x) => x.b && deQuien(S, x.i) != null && deQuien(S, x.i) !== yo && !S.C[x.i].c).map((x) => <button key={x.i} style={{ '--b': BARRIOS[x.b].color }} className={enBarrio(S, yo, x.b) ? 'jun' : ''} onClick={() => abre({ k: 'oferta', pide: x.i })}><img src={dibujo(T.c[x.i].d)} alt="" /><b>{T.c[x.i].n}</b><small>{corto(S.J[deQuien(S, x.i)].name)}</small></button>)}</div>
      <p className="mo-nota">Con borde dorado, las que te completan un barrio.</p>
    </>
  )
}

function HOferta({ S, T, yo, pide, toca }) {
  const o = deQuien(S, pide), mias = suyas(S, yo).filter((i) => !S.C[i].c), [da, setDa] = useState(null), [mas, setMas] = useState(() => Math.min(CASILLAS[pide].precio, S.J[yo].din))
  const max = S.J[yo].din, min = da == null ? 10 : -S.J[o].din, v = Math.max(min, Math.min(max, mas)), pon = (n) => { sfx.tap(); setMas(Math.max(min, Math.min(max, v + n))) }
  return (
    <>
      <div className="mo-trato"><div><Lado S={S} T={T} quien={yo} i={da} mas={v} /><i>⇄</i><Lado S={S} T={T} quien={o} i={pide} mas={-v} /></div></div>
      <h4 className="mo-h4">¿Le das una calle?</h4>
      <div className="mo-pide-l"><button className={da == null ? 'on' : ''} onClick={() => { sfx.tap(); setDa(null) }}><b>Ninguna</b></button>{mias.map((i) => <button key={i} className={da === i ? 'on' : ''} style={{ '--b': BARRIOS[CASILLAS[i].b].color }} onClick={() => { sfx.tap(); setDa(i) }}><img src={dibujo(T.c[i].d)} alt="" /><b>{T.c[i].n}</b></button>)}</div>
      <h4 className="mo-h4">{v >= 0 ? 'Le pones encima' : 'Le pides además'}</h4>
      <div className="mo-paso"><button onClick={() => pon(-100)}>−100</button><button onClick={() => pon(-10)}>−10</button><Tur n={Math.abs(v)} /><button onClick={() => pon(10)}>+10</button><button onClick={() => pon(100)}>+100</button></div>
      <button className="mo-btn" disabled={da == null && v <= 0} onClick={() => toca({ k: 'oferta', pide, da, mas: v })}>Enviar a {corto(S.J[o].name)}</button>
    </>
  )
}

function HRicos({ S, yo, T }) {
  const l = orden(S), max = fortuna(S, l[0]) || 1
  return (
    <>
      <div className="mo-ricos">{l.map((j, k) => { const p = S.J[j], f = fortuna(S, j), n = suyas(S, j).length; return <div key={j} className={j === yo ? 'yo' : ''}><b>{k + 1}</b><Avatar name={p.name} size={38} mood={k < 3 ? 'happy' : 'idle'} /><span><b>{p.name}</b><small>{n === 1 ? '1 calle' : `${n} calles`}, {mil(p.din)} en mano{p.fuera ? ', fuera del grupo' : ''}{p.ruinas ? `, sin blanca ${p.ruinas} ${p.ruinas === 1 ? 'vez' : 'veces'}` : ''}</small><i style={{ width: `${(100 * f) / max}%` }} /></span><Tur n={f} /></div> })}</div>
      <p className="mo-nota">Cuenta el dinero en mano, lo que valen las calles y lo que han costado las casitas.</p>
    </>
  )
}

function HReglas() {
  return (
    <ul className="mo-reglas">
      <li><img src={dibujo('salida')} alt="" /><p><b>{R.porDia} tiradas al día, cuando quieras.</b> No hay turnos. Las que no gastes se guardan, hasta {R.tope}. Los dobles dan otra. Al pasar por la Salida cobras {R.salida}.</p></li>
      <li><img src={dibujo('sello')} alt="" /><p><b>Cada uno empieza con su calle.</b> En tu casa cobras la mitad más y el banco nunca te la quita. Las libres se compran al caer, una al día como mucho.</p></li>
      <li><img src={dibujo('echado')} alt="" /><p><b>Las calles se pueden quitar.</b> Si caes en una sin casitas, pagas el alquiler y puedes quedártela por la mitad más de lo que costó. Si es la casa de su dueño, por el doble. No se puede negar.</p></li>
      <li><img src={CASITA} alt="" /><p><b>Las casitas protegen.</b> Con dos calles del mismo color ya puedes ponerlas. Suben el alquiler y nadie te quita la calle.</p></li>
      <li><img src={MALO} alt="" /><p><b>Si sacas un 7, mueves al malo.</b> Donde se planta no se cobra, y de paso le robas {R.robo} a su dueño.</p></li>
      <li><img src={dibujo('fuera')} alt="" /><p><b>Fuera del grupo no cobras alquileres.</b> Se vuelve con dobles, con un pase o pagando {R.fianza}.</p></li>
      <li><img src={dibujo('bote')} alt="" /><p><b>Cenas y multas van al bote.</b> Quien cae en él se lo lleva entero.</p></li>
      <li><img src={TURRON} alt="" /><p><b>Nadie se queda fuera.</b> Si no te llega, el banco vende tus calles, y sin nada más que vender recibes {R.rescate}. Gana quien más tenga el último día.</p></li>
    </ul>
  )
}
