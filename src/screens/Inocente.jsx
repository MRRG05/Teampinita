import { useEffect, useRef, useState } from 'react'
import { Avatar, Muneco } from '../caras'
import Confeti from '../confeti'
import { fanfarria } from '../fanfarria'
import { Titulo } from '../games/portada'
import { sfx } from '../games/sfx'
import { listNames } from '../liga'
import { useAtras, useOcupado } from '../ui'
import './inocente.css'

const pila = (n) => n.split(' ')[0]
const ANUNCIOS = [
  { quien: 'Mabel', marca: 'Botica de Mabel', lema: 'Dignidol 500 mg', texto: 'Para quien va por debajo del décimo y dice que solo juega por divertirse.', pie: 'Lea el prospecto. O no, si total ya da igual.', boton: 'Pedir sin receta', c: ['#e0507a', '#9c1040'] },
  { quien: 'Antonio', marca: 'Extintores Antonio', lema: 'Apagamos lo que sea', texto: 'Fuegos, velas de cumpleaños y discusiones del grupo a las tres de la mañana.', pie: 'Llegamos en 8 minutos. En 20 si hay partido.', boton: 'Llamar ya', c: ['#e0701a', '#a82c0a'] },
  { quien: 'Esther', marca: 'Aerolíneas Esther', lema: 'Madrid - Sevilla, 4,99 €', texto: 'El asiento, la maleta y el aire se pagan aparte. La sonrisa va incluida.', pie: 'Oferta válida para un pasajero. En total.', boton: 'Reservar', c: ['#3d86d6', '#173f8a'] },
  { quien: 'Pablo', marca: 'Academia Pablo', lema: 'Tu plaza o tus apuntes', texto: 'Psicotécnicos hasta en sueños. Si no apruebas, por lo menos sabrás binario.', pie: '01101110 01101111', boton: 'Matricularme', c: ['#2f9a78', '#0f523b'] },
]

// El monigote de papel de toda la vida, pegado con celo
const Monigote = () => (
  <svg className="in-moni" viewBox="0 0 120 170" aria-hidden="true">
    <path d="M60 14c15 0 25 11 25 25 0 9-4 16-10 20l34-7c8-1 11 12 3 15L80 79l4 33 13 39c2 9-11 13-15 5L60 120 38 156c-4 8-17 4-15-5l13-39 4-33L8 67c-8-3-5-16 3-15l34 7c-6-4-10-11-10-20 0-14 10-25 25-25z" fill="#fffdf6" stroke="#cfc4b0" strokeWidth="2" strokeLinejoin="round" />
    <path d="M60 16v100" stroke="#e6dcc9" strokeWidth="2" strokeDasharray="4 4" />
    <g stroke="#3b4a8c" strokeWidth="3.2" fill="none" strokeLinecap="round"><path d="M50 35v4M70 35v4M47 47q13 12 26 0" /></g>
    <rect x="38" y="1" width="44" height="17" rx="2" fill="#f6e3a1" opacity=".88" transform="rotate(-5 60 9)" />
  </svg>
)

export default function Escena({ vista, ...p }) {
  if (vista === 'aviso') return <Comunicado {...p} />
  if (vista === 'anuncio') return <Anuncio key={p.e.ads} {...p} />
  return <Descubierto por={vista.fin} {...p} />
}

function Comunicado({ e, me, cerrar, descubre }) {
  const [hoja, setHoja] = useState(0)
  const [queja, setQueja] = useState(false)
  const caja = useRef(null)
  const mio = e.top.includes(me.name), lider = e.top[0]
  useOcupado(true)
  const pasa = () => { sfx.tap(); setHoja(1); caja.current?.scrollTo(0, 0) }
  useAtras(true, () => (hoja ? cerrar() : pasa()))
  useEffect(() => { sfx.bad() }, [])
  return (
    <div className="in" role="dialog" aria-modal="true" aria-label="Comunicado de la organización">
      <div className="in-hoja" ref={caja} key={hoja}>
        <header><img src="/logo.svg" alt="" /><span>Team Piñita<small>Comunicado de la organización</small></span></header>
        {hoja === 0 ? <>
          <h2>Me han sobornado</h2>
          <p>No voy a decir quién ni con cuánto jamón. Un trato es un trato, y el trato es este:</p>
          <p className="in-ley">Hoy, 28 de diciembre, los tres primeros de la clasificación no puntúan.</p>
          <div className="in-top">{e.top.map((n) => <div key={n}><Avatar name={n} size={66} mood="idle" /><b>{pila(n)}</b><em>No puntúa</em></div>)}</div>
          <p>{mio ? <><b>{pila(me.name)}, lo siento, te ha tocado.</b> Juega hoy igualmente: si prospera tu reclamación, tus partidas valen.</> : <><b>{pila(me.name)}, tú sí puntúas.</b> Hoy es el día de recortar, así que juega.</>}</p>
          <div className="in-firma"><i>Miguel</i><small>Organizador, y ahora con jamón</small></div>
        </> : <>
          <h2>Y esto hay que pagarlo</h2>
          <p>El servidor, los vídeos y los elfos cuestan dinero. Desde hoy la app lleva <b>anuncios</b>. Si te molestan, tienes esto:</p>
          <div className="in-plan">
            <span>Team Piñita</span><strong>Premium</strong>
            <div className="in-precio">9,99 €<small>al mes</small></div>
            <ul>
              <li>Intentos infinitos{me.name === lider ? ' para no bajarte de ahí' : `, hasta que adelantes a ${pila(lider)}`}</li>
              <li>Partidas de prueba infinitas</li>
              <li>Tragaperras Premium, que toca una de cada dos</li>
              <li>Sin anuncios, menos los de Mabel</li>
            </ul>
          </div>
        </>}
      </div>
      <div className="in-pie">
        {hoja === 0 ? <>
          <button className="in-go" onClick={pasa}>Seguir leyendo</button>
          <button className="in-no" disabled={queja} onClick={() => { sfx.bad(); setQueja(true) }}>{queja ? 'Reclamación 4.812 en cola' : 'Poner una reclamación'}</button>
        </> : <>
          <button className="in-go oro" onClick={() => descubre('premium')}>Hacerme Premium</button>
          <button className="in-no" onClick={() => { sfx.tap(); cerrar() }}>Seguir gratis, con anuncios</button>
        </>}
      </div>
    </div>
  )
}

function Anuncio({ e, me, cerrar, descubre }) {
  const [s, setS] = useState(5)
  const a = ANUNCIOS[(e.ads - 1 + me.name.length) % ANUNCIOS.length] // no a todos les sale primero el mismo
  useOcupado(true)
  useAtras(true, () => { if (!s) cerrar() })
  useEffect(() => { if (!s) return; const t = setTimeout(() => setS(s - 1), 1000); return () => clearTimeout(t) }, [s])
  return (
    <div className="in in-ad" style={{ '--a': a.c[0], '--b': a.c[1] }} role="dialog" aria-modal="true" aria-label={`Anuncio: ${a.marca}`}>
      <div className="in-ad-top"><span>Anuncio {e.ads} de 48</span><button disabled={s > 0} onClick={() => { sfx.tap(); cerrar() }}>{s ? `Saltar en ${s}` : 'Saltar anuncio ✕'}</button></div>
      <div className="in-ad-in"><b className="in-marca">{a.marca}</b><Muneco name={a.quien} /><h2>{a.lema}</h2><p>{a.texto}</p><button className="in-go" onClick={() => descubre('anuncio')}>{a.boton}</button><small>{a.pie}</small></div>
      <button className="in-quita" onClick={() => descubre('premium')}>Quitar anuncios por 9,99 € al mes</button>
    </div>
  )
}

const POR = {
  premium: '¿De verdad ibas a pagar 9,99 € al mes por esto? No se ha cobrado nada, tranquilidad.',
  anuncio: 'Has tocado un anuncio. En 2026. Con los años que tienes.',
  anuncios: 'Te has tragado tres anuncios enteros sin rechistar.',
  hora: 'Llevas desde esta mañana creyéndotelo.',
}
function Descubierto({ por, me, cerrar }) {
  useOcupado(true)
  useAtras(true, cerrar)
  useEffect(() => { fanfarria.tachan(true) }, [])
  return (
    <div className="in in-fin" role="dialog" aria-modal="true" aria-label="¡Inocente!">
      <Confeti />
      <div className="in-fin-in">
        <Titulo text="¡INOCENTE!" />
        <div className="in-espalda"><Muneco name={me.name} /><Monigote /></div>
        <p className="in-por">{POR[por]}</p>
        <p>Ni soborno, ni anuncios, ni suscripción. <b>Los tres primeros puntúan como siempre</b> y todo lo que juegues hoy cuenta.</p>
        <p className="in-chis">No digas nada en el grupo, que todavía queda gente por picar.</p>
      </div>
      <div className="in-pie"><button className="in-go oro" onClick={() => { sfx.tap(); cerrar() }}>Vale, he picado</button></div>
    </div>
  )
}

export function Franja({ i, tab }) {
  const a = ANUNCIOS[(i.e.ads + tab.length) % ANUNCIOS.length]
  return <>
    <button className="in-banner" style={{ '--a': a.c[0], '--b': a.c[1] }} onClick={() => i.descubre('anuncio')}><Avatar name={a.quien} size={44} mood="happy" /><span><b>{a.marca}</b>{a.lema}</span><small>Anuncio</small></button>
    {tab === 'ranking' && <div className="panel in-sancion"><b>Hoy no puntúan {listNames(i.e.top.map(pila))}</b><p>Por decisión de la organización, y de un jamón.</p></div>}
  </>
}
