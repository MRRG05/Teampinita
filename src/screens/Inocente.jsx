import { useEffect, useRef, useState } from 'react'
import { Avatar, Muneco } from '../caras'
import Confeti from '../confeti'
import { fanfarria } from '../fanfarria'
import { Titulo } from '../games/portada'
import { sfx } from '../games/sfx'
import { listNames } from '../liga'
import { PINITA } from '../tiendaArt'
import { useAtras, useOcupado } from '../ui'
import { BOLA, CHICHARRONES, CINE, COPA, HAMBURGUESA, PIZZA, POLLO, PORCION } from './inocenteArt'
import './inocente.css'

const pila = (n) => n.split(' ')[0]
const ROSA = ['#e0507a', '#9c1040'], FUEGO = ['#e0701a', '#a82c0a'], AZUL = ['#3d86d6', '#173f8a'], VERDE = ['#2f9a78', '#0f523b'], LILA = ['#8a5ad0', '#432080'], TIERRA = ['#a8662c', '#5e3210'], NOCHE = ['#4a5a78', '#1b2438']
const ANUNCIOS = [
  { quien: 'Mabel', marca: 'Botica de Mabel', lema: 'Dignidol 500 mg', texto: 'Para quien va por debajo del décimo y dice que solo juega por divertirse.', pie: 'Lea el prospecto. O no, si total ya da igual.', boton: 'Pedir sin receta', c: ROSA },
  { dibujo: COPA, marca: 'Dr. Daniels', lema: 'El santuario', texto: 'Consulta sin cita. El doctor receta siempre lo mismo y nadie pide una segunda opinión.', pie: 'Se peregrina andando. Se vuelve como se puede.', boton: 'Pasar consulta', c: TIERRA },
  { quien: 'Antonio', marca: 'Extintores Antonio', lema: 'Apagamos lo que sea', texto: 'Fuegos, velas de cumpleaños y discusiones del grupo a las tres de la mañana.', pie: 'Llegamos en 8 minutos. En 20 si hay partido.', boton: 'Llamar ya', c: FUEGO },
  { quien: 'Claudia', marca: 'Agencia Claudia', lema: 'Este anuncio es nuestro', texto: 'Los otros también. Si te están molestando, es que funcionan.', pie: 'Campaña pagada con jamón.', boton: 'Contratar', c: LILA },
  { dibujo: PORCION, marca: 'Pizzería Franver', lema: 'La última porción es tuya', texto: 'Eso te dicen mientras alargan la mano. Pide otra y cena en paz.', pie: 'Lo de familiar es por el tamaño.', boton: 'Pedir otra', c: VERDE },
  { quien: 'Esther', marca: 'Aerolíneas Esther', lema: 'Madrid - Sevilla, 4,99 €', texto: 'El asiento, la maleta y el aire se pagan aparte. La sonrisa va incluida.', pie: 'Oferta válida para un pasajero. En total.', boton: 'Reservar', c: AZUL },
  { dibujo: BOLA, marca: 'Discoteca B3', lema: 'Solo una y a casa', texto: 'La frase más repetida en la puerta desde que hay puerta.', pie: 'B3: tocado y hundido.', boton: 'Apuntarme en lista', c: LILA },
  { quien: 'Andrea', marca: 'Siestas Andrea', lema: 'Cuenta atrás desde diez', texto: 'Anestesista titulada. Nadie ha llegado todavía al siete.', pie: 'No conducir después. Ni jugar al póker.', boton: 'Dormirme ya', c: NOCHE },
  { quien: 'Pablo', marca: 'Academia Pablo', lema: 'Tu plaza o tus apuntes', texto: 'Psicotécnicos hasta en sueños. Si no apruebas, por lo menos sabrás binario.', pie: '01101110 01101111', boton: 'Matricularme', c: VERDE },
  { dibujo: CHICHARRONES, marca: 'Chicharrones La Codorniz', lema: 'Un cartucho y nos vamos', texto: 'Así empezó una comida que acabó a las once de la noche.', pie: 'Preguntar por la codorniz es de primerizos.', boton: 'Otro cartucho', c: FUEGO },
  { quien: 'Michel', marca: 'Editorial Michel', lema: 'Breve historia de todo', texto: 'Solo catorce tomos. El prólogo te lo acabas para Semana Santa.', pie: 'El bigote no está incluido.', boton: 'Comprar el tomo I', c: TIERRA },
  { quien: 'Cristi', marca: 'Matronas Cristi', lema: 'Respira y empuja', texto: 'Sirve para un parto y para el último nivel del juego de hoy.', pie: 'Epidural bajo consulta. Con Andrea.', boton: 'Pedir cita', c: ROSA },
  { dibujo: CINE, marca: 'Cinequinto', lema: 'Hoy: «Me han sobornado»', texto: 'Drama basado en hechos reales, con un organizador y mucho jamón.', pie: 'Las palomitas no entran en el soborno.', boton: 'Sacar entrada', c: NOCHE },
  { quien: 'Mario', marca: 'Campamento Mario', lema: 'Diana a las 6:00', texto: 'Una semana de marcha con mochila. Familiar, relajado y obligatorio.', pie: 'Ya estás en la lista.', boton: 'Alistarme', c: VERDE },
  { dibujo: HAMBURGUESA, marca: 'Golden Burger', lema: 'Cógela con las dos manos', texto: 'Así no puedes mirar el ranking, que falta te hace descansar.', pie: 'Servilletas: todas.', boton: 'Con todo', c: ROSA },
  { quien: 'Paula', marca: 'Paula English School', lema: 'Inglés en tres días', texto: 'El primero, los colores. El segundo, los números. El tercero te buscas la vida.', pie: 'Con acento de Vélez-Málaga, sin recargo.', boton: 'Sign up', c: AZUL },
  { quien: 'Alvarito', marca: 'Luces Alvarito', lema: 'La Feria en tu salón', texto: 'Veinte mil bombillas instaladas en una tarde. El contador de la luz es cosa tuya.', pie: 'También montamos pasos.', boton: 'Encender', c: FUEGO },
  { dibujo: PIZZA, marca: 'Pizzería Ciao', lema: 'Ciao, dieta', texto: 'La dieta empieza el lunes. Hoy es lunes, pero de Navidad, y esos no cuentan.', pie: 'Se dice igual al entrar que al salir.', boton: 'Decir ciao', c: AZUL },
  { quien: 'Carmen', marca: 'Ayudas Carmen', lema: 'Subsidio por ir último', texto: 'Si llevas tres días sin pisar el podio, tienes derecho a una palmadita.', pie: 'Plazas agotadas. Hay mucha necesidad.', boton: 'Solicitar', c: LILA },
  { quien: 'Camille', marca: 'Croissants Camille', lema: 'Mantequilla con algo de masa', texto: 'Receta de la abuela. Si le pones jamón, Camille se entera.', pie: 'Envíos a todo Montequinto.', boton: 'Pedir media docena', c: TIERRA },
  { dibujo: POLLO, marca: 'Asador Montequinto', lema: 'Pollo para catorce', texto: 'Sois catorce y todos queréis muslo. Haz tú las cuentas.', pie: 'Siete pollos. Ya las hemos hecho nosotros.', boton: 'Reservar muslo', c: TIERRA },
  { quien: 'Miguel', marca: 'Fundación Miguel', lema: 'Apadrina un jamón', texto: 'Con tu ayuda, el organizador podrá seguir siendo imparcial.', pie: 'Desgrava lo mismo que nada.', boton: 'Donar', c: NOCHE },
]
// quien: alguien del grupo; dibujo: un sitio de Montequinto
const Foto = ({ a }) => (a.quien ? <Muneco name={a.quien} /> : <img className="in-dib" src={a.dibujo} alt="" draggable={false} />)
const Mini = ({ a, size }) => (a.quien ? <Avatar name={a.quien} size={size} mood="happy" /> : <img className="in-mini" src={a.dibujo} alt="" style={{ width: size, height: size }} />)
// Cada persona empieza por uno distinto y los ve todos antes de repetir
const cual = (me, n) => ANUNCIOS[(n + [...me.name].reduce((a, c) => a + c.charCodeAt(0), 0)) % ANUNCIOS.length]
const tipo = (n) => (n === 3 ? 'galletas' : n % 4 === 2 ? 'ventana' : n % 4 === 0 ? 'doble' : 'normal')
const cola = (n) => (4812 - n).toLocaleString('es-ES', { useGrouping: 'always' })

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
  if (vista === 'premium') return <Premium {...p} />
  if (vista === 'fin') return <Descubierto {...p} />
  const t = tipo(p.e.ads)
  return t === 'galletas' ? <Galletas {...p} /> : t === 'ventana' ? <Ventana {...p} /> : <Anuncio doble={t === 'doble'} {...p} />
}

function Comunicado({ e, me, cerrar, premium }) {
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
          <p className="in-ley">Hoy los tres primeros de la clasificación no puntúan.</p>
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
          <button className="in-go oro" onClick={() => { sfx.tap(); premium() }}>Hacerme Premium</button>
          <button className="in-no" onClick={() => { sfx.tap(); cerrar() }}>Seguir gratis, con anuncios</button>
        </>}
      </div>
    </div>
  )
}

// A pantalla completa y con cuenta atrás. doble: al acabar viene otro. Tocar el botón también trae otro
export function Anuncio({ e, me, cerrar, premium, doble }) {
  const [n, setN] = useState(0) // cuántos van seguidos
  const [s, setS] = useState(5)
  const [nota, setNota] = useState('')
  const a = cual(me, (e.n ?? e.ads) + n * 5)
  const otro = (x) => { sfx.tap(); setNota(x); setN(n + 1); setS(5) }
  const saltar = () => (doble && !n ? otro('Y ahora, otro') : (sfx.tap(), cerrar()))
  useOcupado(true)
  useAtras(true, () => { if (!s) saltar() })
  useEffect(() => { if (!s) return; const t = setTimeout(() => setS(s - 1), 1000); return () => clearTimeout(t) }, [s])
  return (
    <div className="in in-ad" key={n} style={{ '--a': a.c[0], '--b': a.c[1] }} role="dialog" aria-modal="true" aria-label={`Anuncio: ${a.marca}`}>
      <div className="in-ad-top"><span>{nota || 'Anuncio'}</span><button disabled={s > 0} onClick={saltar}>{s ? `Saltar en ${s}` : 'Saltar anuncio ✕'}</button></div>
      <div className="in-ad-in"><b className="in-marca">{a.marca}</b><Foto a={a} /><h2>{a.lema}</h2><p>{a.texto}</p><button className="in-go" disabled={n > 0} onClick={() => otro('Como te ha gustado, otro')}>{n ? 'Ya te llamaremos' : a.boton}</button><small>{a.pie}</small></div>
      <button className="in-quita" onClick={() => { sfx.tap(); premium() }}>{e.premium ? `Tu Premium: puesto ${cola(e.ads)} de la cola` : 'Quitar anuncios por 9,99 € al mes'}</button>
    </div>
  )
}

// Ventana con una ✕ pequeña que se escapa dos veces
const HUIDAS = [{ top: 8, right: 8 }, { bottom: 8, left: 8 }, { top: 8, left: 8 }]
function Ventana({ e, me, cerrar, anuncio }) {
  const [n, setN] = useState(0)
  const a = cual(me, e.ads)
  const x = () => { sfx.tap(); if (n < 2) setN(n + 1); else cerrar() }
  useOcupado(true)
  useAtras(true, x)
  return (
    <div className="in-velo" role="dialog" aria-modal="true" aria-label={`Anuncio: ${a.marca}`}>
      <div className="in-ventana" style={{ '--a': a.c[0], '--b': a.c[1] }}>
        <button key={n} className="in-x" style={HUIDAS[n]} aria-label="Cerrar anuncio" onClick={x}>✕</button>
        <em>{['Eres la visita 1.000.000', 'Casi', 'Ahora sí'][n]}</em>
        <Foto a={a} /><b>{a.marca}</b><h2>{a.lema}</h2>
        <button className="in-go" onClick={anuncio}>{a.boton}</button>
      </div>
    </div>
  )
}

function Galletas({ cerrar }) {
  const [no, setNo] = useState(false)
  useOcupado(true)
  useAtras(true, cerrar)
  return (
    <div className="in-velo abajo" role="dialog" aria-modal="true" aria-label="Aviso de cookies">
      <div className="in-galletas">
        <h2>Usamos cookies</h2>
        <p>{no ? 'Tu rechazo se ha guardado en una cookie. Gracias por aceptarla.' : 'Para enseñarte anuncios que te molesten a ti en concreto. Las compartimos con nuestros 1.284 socios y con un señor de Huelva.'}</p>
        <button className="in-go oro" onClick={() => { sfx.tap(); cerrar() }}>{no ? 'De nada' : 'Aceptar todas'}</button>
        {!no && <button className="in-no" onClick={() => { sfx.bad(); setNo(true) }}>Rechazar</button>}
      </div>
    </div>
  )
}

// Hacerse Premium no funciona nunca y no cobra ni pide nada: se queda en una cola
function Premium({ e, cerrar }) {
  const [p, setP] = useState(0)
  const ya = p >= 99
  useOcupado(true)
  useAtras(true, () => { if (ya) cerrar() })
  useEffect(() => { if (ya) { sfx.bad(); return } const t = setTimeout(() => setP(Math.min(99, p + 3 + Math.round(Math.random() * 9))), 190); return () => clearTimeout(t) }, [p])
  return (
    <div className="in" role="dialog" aria-modal="true" aria-label="Team Piñita Premium">
      <div className="in-cola">
        <div className="in-plan"><span>Team Piñita</span><strong>Premium</strong><div className="in-barra"><i style={{ width: `${p}%` }} /></div><small>{ya ? 'Se ha quedado en el 99 %' : `Activando tu cuenta, ${p} %`}</small></div>
        {ya && <><h2>Puesto {cola(e.ads)} de la cola</h2><p>Hay mucha gente haciéndose Premium a la vez. Te avisamos cuando te toque.</p><p>No se te ha cobrado nada. Mientras tanto, seguirás viendo anuncios.</p></>}
      </div>
      <div className="in-pie"><button className="in-go oro" disabled={!ya} onClick={() => { sfx.tap(); cerrar() }}>Esperar viendo anuncios</button></div>
    </div>
  )
}

function Descubierto({ e, me, cerrar, cobrar }) {
  const pico = e.top.length > 0
  const [c, setC] = useState('') // '' → 'va' → 'ya' (cobradas), 'antes' (ya las tenía) o 'mal'
  const pide = () => { sfx.tap(); setC('va'); cobrar().then((x) => { setC(x > 0 ? 'ya' : 'antes'); if (x > 0) fanfarria.tachan(true) }).catch(() => setC('mal')) }
  useOcupado(true)
  useAtras(true, cerrar)
  useEffect(() => { fanfarria.tachan(true) }, [])
  return (
    <div className="in in-fin" role="dialog" aria-modal="true" aria-label="¡Inocente!">
      <Confeti />
      <div className="in-fin-in">
        <Titulo text="¡INOCENTE!" />
        <div className="in-espalda"><Muneco name={me.name} /><Monigote /></div>
        <p className="in-por">{pico ? <>{e.ads > 1 ? `Te has tragado ${e.ads} anuncios` : 'Te lo habías creído'}{e.premium && ', y encima querías pagar 9,99 € al mes'}.</> : 'Era la inocentada del 28.'}</p>
        <p>{!pico && 'La app decía que me habían sobornado, y era mentira. '}Ni soborno, ni anuncios, ni suscripción. <b>Los tres primeros puntúan como siempre</b> y todo lo que se juegue hoy cuenta.</p>
        <p className="in-aviso">Ahora en serio: la app se mantiene con algunas donaciones, y está a punto de salir <b>una gran actualización</b>.</p>
      </div>
      <div className="in-pie" aria-live="polite">
        <p className="in-regalo"><img src={PINITA} alt="" />{c === 'ya' ? <b>¡99 piñitas para ti!</b> : c === 'antes' ? 'Tus 99 piñitas ya estaban cobradas' : c === 'mal' ? 'No se han podido cobrar. Prueba otra vez' : pico ? 'Por las molestias, 99 piñitas para todos' : 'De regalo, 99 piñitas para todos'}</p>
        {c === 'ya' || c === 'antes' ? <button className="in-go oro" onClick={() => { sfx.tap(); cerrar() }}>{pico ? 'Vale, he picado' : 'Vale'}</button>
          : <button className="in-go oro" disabled={c === 'va'} onClick={pide}>Cobrar mis 99 piñitas</button>}
        {c === 'mal' && <button className="in-luego" onClick={cerrar}>Ahora no</button>}
      </div>
    </div>
  )
}

export function Franja({ i, tab }) {
  const a = ANUNCIOS[(i.e.ads + tab.length) % ANUNCIOS.length]
  return <>
    <button className="in-banner" style={{ '--a': a.c[0], '--b': a.c[1] }} onClick={i.anuncio}><Mini a={a} size={44} /><span><b>{a.marca}</b>{a.lema}</span><small>Anuncio</small></button>
    {tab === 'ranking' && <div className="panel in-sancion"><b>Hoy no puntúan {listNames(i.e.top.map(pila))}</b><p>El provisional todavía les suma. Se les quita en la gala.</p></div>}
  </>
}
// Pegado encima de las pestañas y cambiando solo. Al cerrarlo vuelve a los 20 segundos
export function Pegado({ i }) {
  const [n, setN] = useState(() => i.e.ads + 4)
  const [fuera, setFuera] = useState(false)
  useEffect(() => { const t = setTimeout(() => { setFuera(false); setN(n + 1) }, fuera ? 20000 : 7000); return () => clearTimeout(t) }, [n, fuera])
  if (fuera) return null
  const a = ANUNCIOS[n % ANUNCIOS.length]
  return (
    <div className="in-pegado">
      <button key={n} className="in-banner" style={{ '--a': a.c[0], '--b': a.c[1] }} onClick={i.anuncio}><Mini a={a} size={38} /><span><b>{a.lema}</b>{a.marca}</span></button>
      <button className="in-x" aria-label="Cerrar anuncio" onClick={() => { sfx.tap(); setFuera(true) }}>✕</button>
    </div>
  )
}
