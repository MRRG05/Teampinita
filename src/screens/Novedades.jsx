import { Suspense, lazy, useEffect, useState } from 'react'
import { crupier } from '../blackjack'
import { Avatar, Muneco } from '../caras'
import { ANYO_DESDE, ANYO_HASTA, avisadoHoy, marcarAviso, vistos } from '../casino'
import { crupierSrc } from '../crupier'
import { fanfarria } from '../fanfarria'
import { LOGOS } from '../logos'
import { cartaSrc, dorsoSrc } from '../poker'
import { GRITOS } from '../pokerGritos'
import { Titulo } from '../games/portada'
import { sfx } from '../games/sfx'
import { lookDe } from '../looks'
import { PINITA, simboloSrc } from '../tiendaArt'
import { useAtras, useOcupado } from '../ui'
import { LLUVIA, libre } from './AnuncioCasino'
import { Pin } from './CasinoHoy'
import { NOCHEVIEJA, Sala } from './Cine'
import { RoscoAnuncio } from './Trivial'
import { CARTEL } from '../anyoArt'
import { COMODIN } from '../comodinArt'
import { ESTATUILLA } from '../premiosArt'
import { ESTRENO } from '../cambios'
import { PegatinasAnuncio } from './MuroExtra'
import JuegosAnuncio from './JuegosAnuncio'
import './movida.css'

const GpAnuncio = lazy(() => import('./GpAnuncio'))
const GolAnuncio = lazy(() => import('./GolAnuncio'))
const BarajasAnuncio = lazy(() => import('./BarajasAnuncio'))
export const REGALO = 50 // solo para el cartel; lo que cae lo decide el servidor (casino_estreno)
const MAX = 3 // las que salen de una vez. Las demás se dan por vistas: son las menos importantes y siguen en su sitio
const IMPOSTOR = Date.parse('2026-12-26T11:00:00+01:00')
const cuandoImpostor = () => { const falta = IMPOSTOR - Date.now(); return falta <= 0 ? 'Ya se puede jugar.' : falta < 11 * 36e5 ? 'Se juega hoy desde las 11:00.' : 'Se juega mañana desde las 11:00.' }

// Lo nuevo, de más a menos importante. Para anunciar otra cosa, se añade aquí con su clave: solo saldrá lo que cada persona no haya visto
// escena: un dibujo animado que sale en grande si es la primera de la lista. pre: la línea de encima del título
// pronto: todavía no se ha abierto. Se cuenta como adelanto y, cuando se abra, vuelve a salir ya como noticia
const FUTBOL = Date.parse('2026-12-26T22:15:00+01:00') // la misma hora que la clave futbol de app_config
const CASINO_VIVO = Date.parse('2026-12-28T22:00:00+01:00') // la misma hora que la clave casino_vivo de app_config
const ANUNCIO_COMODIN = Date.parse('2026-12-29T22:00:00+01:00') // si el comodín se abre antes, se ve en «Hoy» y en el Salón; el anuncio espera al día siguiente
const COMODIN_MAS = Date.parse('2027-01-01T00:30:00+01:00') // la misma hora que la clave comodin_mas de app_config
const GRAN_PREMIO = Date.parse('2026-12-30T16:15:00+01:00') // el del bote de 400
const cuandoGP = () => (Date.now() >= GRAN_PREMIO ? 'Cada día a las 16:15' : `${Date.now() < Date.parse('2026-12-30T00:00:00+01:00') ? 'Mañana' : 'Hoy'} a las 16:15, con 400 piñitas de bote`)
const MESA_VIP = Date.parse('2026-12-30T22:00:00+01:00') // la misma hora que la clave blackjack_vip de app_config
const PREMIOS = Date.parse('2026-12-30T11:00:00+01:00') // la misma hora que la clave premios de app_config
const PINABALL = Date.parse('2026-12-31T20:00:00+01:00') // la misma hora que la clave pinball de app_config
const PINABALL2 = Date.parse('2027-01-01T22:00:00+01:00') // la 2.0, en la tanda de esa noche
const PINATAZO = Date.parse('2027-01-01T22:00:00+01:00') // la misma hora que la clave pinatazo de app_config
const PINATAZO_JEFES = Date.parse('2027-01-02T22:00:00+01:00') // la misma hora que JEFES_DESDE, en src/pinatazo/datos.js
const PINAPOLY = Date.parse('2027-01-02T22:00:00+01:00') // la misma hora que la clave pinapoly de app_config
// nombre: cómo se llama en PiñaNews, si «t» no se entiende sin el titular delante
export const NOTICIAS = [
  { k: 'comodin-mas', mini: true, img: () => <img src={COMODIN} alt="" />, t: 'Hasta cuatro comodines por persona', s: () => 'El tercero cuesta 2000 piñitas y el cuarto, 2500. Hasta el 5 de enero a las 21:00.', desde: COMODIN_MAS },
  { k: 'pinapoly', hasta: Date.parse('2027-01-08T22:00:00+01:00'), titular: '¡PIÑAPOLY!', foto: '/casino/pinapoly.jpg', pre: (me) => `${me.name.split(' ')[0]}, te toca tirar`, boton: 'Ir a jugar', img: () => <img src="/casino/pinapoly.jpg" alt="" />, t: 'El Monopoly, con vuestras calles', nombre: 'Piñapoly, el Monopoly del grupo', s: () => 'De 2 a 8 por mesa, cada uno con su móvil y en directo. Compra, haz tratos, pon casas de jengibre y arruina a quien haga falta. Está en el Salón y no da puntos de liga.', desde: PINAPOLY, ir: { pinapoly: true } },
  { k: 'pinatazo', hasta: Date.parse('2027-01-07T22:00:00+01:00'), titular: '¡PIÑATAZO!', foto: '/casino/pinatazo.jpg', pre: (me) => `${me.name.split(' ')[0]}, te toca defender el árbol`, boton: 'Ir a jugar', img: () => <img src="/casino/pinatazo.jpg" alt="" />, t: 'Juego nuevo en el Salón', nombre: 'Piñatazo, nuevo en el Salón', s: () => '??? ha llenado de piñatas con patas el camino a vuestro árbol. Coloca a los catorce, que cada uno ataca a su manera, y aguanta hasta la oleada 40. Hay ranking y piñitas, pero no da puntos de liga.', desde: PINATAZO, ir: { pinatazo: true } },
  { k: 'pinatazo-jefes', hasta: Date.parse('2027-01-08T22:00:00+01:00'), titular: '¡LLEGAN LOS JEFES!', foto: '/casino/pinatazo-jefes.jpg', pre: (me) => `${me.name.split(' ')[0]}, ??? ha pedido refuerzos`, boton: 'Ir a por ellos', img: () => <img src="/casino/pinatazo-jefes.jpg" alt="" />, t: 'Once jefes en Piñatazo', s: () => 'Desde la oleada 10 sale uno cada cinco, y cada uno hace de las suyas: el Bombo, el Pavo, el Cuñado… Pasada la 40 esperan cuatro más. Además caen más piñitas, hasta 500 al día, y con el botón de las barras ves cuánto daño hace cada uno.', desde: PINATAZO_JEFES, ir: { pinatazo: true } },
  { k: 'pinaball-2', hasta: Date.parse('2027-01-06T22:00:00+01:00'), titular: '¡PIÑABALL 2.0!', foto: '/casino/pinaball2.jpg', pre: (me) => `${me.name.split(' ')[0]}, estrenamos mesa`, boton: 'Echar una partida', img: () => <img src="/casino/pinaball2.jpg" alt="" />, t: 'El Piñaball, en 2D o en 3D', nombre: 'Piñaball 2.0, en 2D o en 3D', s: () => 'En 3D o en la 2D de siempre, ahora redibujada, con barco y minijuego: eliges antes de jugar. Hay seis bolas distintas y se puede apostar hasta 100 piñitas.', desde: PINABALL2, ir: { sala: 'pinball' } },
  { k: 'especial-nochevieja', hasta: Date.parse('2027-01-02T22:00:00+01:00'), titular: 'LA HORA DE ???', foto: '/serie/nochevieja.jpg', pre: () => 'Especial de Nochevieja', boton: 'Ver el especial', img: () => <img src="/serie/nochevieja.jpg" alt="" />, t: 'Vídeo especial del malo', nombre: 'La hora de ???, el especial de Nochevieja', s: () => '??? se cuela en la tele en plena Nochevieja. Cuatro minutos, con sonido.', video: NOCHEVIEJA, desde: NOCHEVIEJA.desde },
  { k: 'pinaball', hasta: PINABALL2, titular: '¡PIÑABALL!', foto: '/casino/pinaball.jpg', pre: (me) => `${me.name.split(' ')[0]}, el regalo de fin de año`, boton: 'Echar una partida', img: () => <img src="/casino/pinaball.jpg" alt="" />, t: 'Pinball en el casino', nombre: 'Piñaball, el pinball del casino', s: () => 'Dos pisos, tres bolas y vuestras caras por toda la mesa. Apuesta 10, 20 o 50 piñitas: cuantos más puntos hagas, más cobras.', desde: PINABALL, ir: { sala: 'pinball' } },
  { k: 'ganar-mas', hasta: Date.parse('2027-01-05T22:00:00+01:00'), titular: 'AHORA SE GANA MÁS', foto: simboloSrc('estrella'), pre: (me) => `${me.name.split(' ')[0]}, sale a cuenta jugar`, boton: 'Ir a la tragaperras', img: () => <img src={simboloSrc('estrella')} alt="" />, t: 'Más piñitas por jugar', s: () => 'Cada juego del día da 50 piñitas en vez de 10, ganes o pierdas. Y la tragaperras paga más con dos estrellas o dos campanas.', desde: NOCHEVIEJA.desde, ir: { sala: 'traga' } }, // con el especial y no antes: solo sale un anuncio al día, y el primero es ese
  { k: 'barajas-2', hasta: Date.parse('2027-01-05T22:00:00+01:00'), titular: 'OCHO BARAJAS NUEVAS', escena: BarajasAnuncio, pre: (me) => `${me.name.split(' ')[0]}, ahora sales en las cartas`, boton: 'Ver las barajas', img: () => <img src={cartaSrc(24, 'dorada')} alt="" />, t: 'Barajas nuevas en la tienda', nombre: 'Ocho barajas nuevas', s: () => 'La de Team Piñita, con vuestras caras, y Súper Piña, la Leyenda, Bandolero, Feria, la española, la de píxeles y la Royal negra. Desde 200 piñitas.', desde: NOCHEVIEJA.desde, ir: { sala: 'tienda', seccion: 'baraja' } },
  { k: 'votar-ciega', hasta: Date.parse('2027-01-03T22:00:00+01:00'), titular: 'LA CIEGA SE VOTA', foto: LOGOS[4], pre: () => 'Mesa Jamón Ibérico, para los 14', boton: 'Ir a la mesa', img: () => <img src={LOGOS[4]} alt="" />, t: 'Vosotros decidís si sube', nombre: 'La ciega se vota en la Mesa Jamón Ibérico', s: () => 'Empieza en 2 y 5. Cada 10 manos se vota si sube, primero a 5 y 10 y luego a 10 y 20, y hace falta más de la mitad de la mesa. Probadlo y contad en el muro qué os parece.', ir: { sala: 'poker', mesa: 4 } },
  { k: 'premios', titular: '¡A VOTAR!', foto: ESTATUILLA, pre: (me) => `${me.name.split(' ')[0]}, te necesitamos`, boton: 'Empezar a votar', img: () => <img src={ESTATUILLA} alt="" />, t: 'Premios Team Piñita 2026', s: () => '25 preguntas sobre el grupo y sobre ti, a tu ritmo. Si las contestas todas, te llevas 100 piñitas y un marco y un título que no se venden.', desde: PREMIOS, ir: { premios: true } },
  { k: 'mesavip', titular: 'MESA VIP', foto: crupierSrc('gafas', '', 'copa'), pre: (me) => `${me.name.split(' ')[0]}, Don Piña te espera`, boton: 'Ir a la mesa VIP', img: () => <img src={crupierSrc('gafas', '', 'copa')} alt="" />, t: 'Cada noche, de 22:00 a 00:00', nombre: 'Mesa VIP de blackjack', s: () => 'Blackjack de 50 a 500 piñitas por ronda. El resto del día, la puerta está cerrada.', desde: MESA_VIP, ir: { sala: 'blackjack', vip: true } },
  { k: 'anyo', hasta: ANYO_HASTA, titular: '¡COLECCIÓN 2027!', foto: CARTEL, pre: (me) => `${me.name.split(' ')[0]}, vístete de Nochevieja`, boton: 'Ver la colección', img: () => <img src={CARTEL} alt="" />, t: 'Colección 2027 en la tienda', s: () => 'Gorros, marcos, trajes, títulos y una baraja de Nochevieja, desde 40 piñitas. Solo hasta el 6 de enero.', desde: ANYO_DESDE, ir: { sala: 'tienda', seccion: 'anyo' } },
  { k: 'granpremio', titular: 'GRAN PREMIO PIÑITA', escena: GpAnuncio, pre: (me) => `${me.name.split(' ')[0]}, arranca el coche`, img: () => <i>🏎️</i>, boton: 'Ver cómo funciona', t: 'Carreras de coches con los 14', s: () => `${cuandoGP()}. Apuesta ya a quién gana la final: quienes acierten se reparten el bote.`, desde: Date.parse('2026-12-29T22:00:00+01:00'), ir: { sala: 'carreras' } },
  { k: 'comodin', hasta: COMODIN_MAS, titular: '¡TIENES UN COMODÍN!', foto: COMODIN, boton: 'Ver mi comodín', img: () => <img src={COMODIN} alt="" />, t: 'Comodín para rehacer un juego', s: () => 'Recupera un juego que no jugaste o mejora tu puntuación en otro. El primero es gratis y el segundo cuesta 1000 piñitas. Tienes hasta el 5 de enero a las 21:00.', desde: ANUNCIO_COMODIN, ir: { comodin: true } },
  { k: 'juegos-28', titular: '¡TRES JUEGOS NUEVOS!', escena: JuegosAnuncio, img: () => <i>🎮</i>, boton: 'Empezar por el 2048', t: '2048, Sudokupiña y ajedrez', s: () => 'Toca el que quieras. El 2048 y el sudoku de cada día están en el Salón, y el ajedrez, en el casino.', desde: Date.parse('2026-12-28T22:00:00+01:00'), ir: { dosmil: true } },
  { k: 'trivial-minuto', titular: '¡PASAPALABRA!', escena: RoscoAnuncio, img: () => <i>⏱️</i>, boton: 'Ir al trivial', t: 'El trivial, en un minuto', s: () => 'Tres preguntas ocultas y un minuto para todas. Si dudas, di pasapalabra y vuelve a ella al final.', desde: Date.parse('2026-12-28T22:00:00+01:00'), ir: { trivial: true } },
  { k: 'vivo', titular: '¡CASINO EN DIRECTO!', foto: crupierSrc('ojos', 'normal', 'copa'), boton: 'A ver qué pasa', img: () => <img src={crupierSrc('ojos')} alt="" />, t: 'Don Piña lo cuenta todo', s: () => 'Quién gana y quién se arruina. Y hay más: doble o nada en la tragaperras y Gran Premio de coches cada día a las 16:15. Ya puedes apostar.', desde: CASINO_VIVO, ir: { sala: 'ruleta' } },
  { k: 'muro', titular: '¡MURO NUEVO!', escena: PegatinasAnuncio, img: () => <i>💬</i>, boton: 'Ir al muro', t: 'Pegatinas en el muro', s: () => 'Manda a cualquiera del grupo hecho una pegatina y contesta a cada mensaje. Y ojo al ranking: ahora se ve quién adelanta a quién.', desde: ESTRENO, ir: { muro: true } },
  { k: 'lobo', titular: '¡QUE VIENE EL LOBO!', foto: GRITOS['¡AUUUUUH!'].src, boton: 'Ir a jugar', img: () => <img src={GRITOS['¡AUUUUUH!'].src} alt="" />, t: 'El Lobo', s: () => 'Lobos, vidente, bruja y cazador. De noche devoran y de día votáis. Está en el Salón.', ir: { lobo: true } },
  { k: 'futbol', fin: true, titular: '¡HAY FÚTBOL!', escena: GolAnuncio, pre: (me) => `${me.name.split(' ')[0]}, te han convocado`, img: () => <i>⚽</i>, boton: '¡Al estadio!', t: 'Fútbol en el casino', s: () => 'Un partido cada 4 minutos, y jugáis vosotros. Apuesta a quién gana, al resultado o a quién marca.', desde: FUTBOL, ir: { sala: 'futbol' } },
  { k: 'tapadas', titular: 'TAPA TUS CARTAS', foto: dorsoSrc('royal'), boton: 'Ir al póker', img: () => <img src={dorsoSrc('royal')} alt="" />, t: 'Cartas tapadas en el póker', s: () => 'Si jugáis juntos, toca el ojo de tu mesa: tus cartas se ponen boca abajo y solo las ves con el dedo encima.', ir: { sala: 'poker' } },
  { k: 'manada', titular: '¡AUUUUUH!', foto: GRITOS['¡AUUUUUH!'].src, boton: 'Ir al póker', img: () => <img src={GRITOS['¡AUUUUUH!'].src} alt="" />, t: 'Aullidos en el póker', s: () => 'Aúlla y que se sume la manada, pon caras nuevas, dile algo a quien quieras y tira la chancla.', ir: { sala: 'poker' } },
  { k: 'elfos', titular: 'PÓKER CON LA L', foto: LOGOS.elfos, boton: 'Ir a la Mesa L', img: () => <img src={LOGOS.elfos} alt="" />, t: 'Mesa L (prácticas)', s: () => 'Tú contra dos elfos, barato y sin prisa. Y si estás sin piñitas, la casa te presta 20 fichas.', ir: { sala: 'poker', mesa: 'elfos' } },
  { k: 'barajas', titular: 'BARAJAS NUEVAS', foto: cartaSrc(23, 'dorada'), boton: 'Ver las barajas', img: () => <img src={cartaSrc(23, 'dorada')} alt="" />, t: 'Elige tu baraja', s: () => 'Cartas nuevas en todas las mesas y seis barajas en la tienda, desde 100 piñitas. La que uses solo la ves tú.', ir: { sala: 'tienda', seccion: 'baraja' } },
  { k: 'crupier', titular: 'NUEVO CRUPIER', foto: crupierSrc('guino'), boton: 'Ir a la Mesa Jamón', img: () => <img src={crupierSrc('guino')} alt="" />, t: 'Don Piña reparte en la Mesa Jamón', s: () => 'Ciegas de 2 y 5, tapete nuevo y su propia baraja. Se entra con 50 a 400.', ir: { sala: 'poker', mesa: 4 } },
  { k: 'poker2', titular: 'PÓKER A LO GRANDE', img: () => <i>🃏</i>, t: 'Póker con más piques', s: () => 'Mesas con la ciega más alta, enseña tu farol, tira tomates y mira quién gana más.', ir: { sala: 'poker' } },
  { k: 'blackjack', titular: 'BLACKJACK ACTIVADO', img: () => <img src={crupier('gana')} alt="" />, boton: 'Ir al blackjack', t: 'Blackjack', s: () => 'Todos a la vez contra la banca. Está en el casino.', regalo: true, ir: { sala: 'blackjack' } },
  { k: 'traga', titular: 'TRAGAPERRAS MEJORADA', img: () => <img src={simboloSrc('bonus')} alt="" />, t: 'Tragaperras mejorada', s: (pronto) => (pronto ? 'Hoy a las 16:00 se abren la ronda bonus y el cofre.' : 'Con ronda bonus de tiradas gratis y un cofre que se llena al jugar.'), regalo: true, pronto: (d) => !d.traga?.bonus, ir: { sala: 'traga' } },
  { k: 'buzon', titular: 'BUZÓN DE PALABRAS', img: () => <i>📮</i>, t: 'Buzón de palabras', s: () => `Mete palabras para El impostor. ${cuandoImpostor()}`, ir: { impostor: true } },
  { k: 'atuendos', titular: 'ATUENDOS DE LUJO', img: (me) => <Muneco name={me.name} look={{ ...lookDe(me.name), broma: null, ropacol: null, ropa: 'ropa-lentejuelas' }} />, t: 'Atuendos nuevos', s: () => 'Cinco de lujo, de 500 a 1.000 piñitas, y más ojos, peinados, gafas y barbas.', ir: { sala: 'tienda', editor: 'ropa' } },
  { k: 'adornos', titular: 'MARCOS Y TÍTULOS NUEVOS', img: (me) => <Avatar name={me.name} emoji={me.emoji} size={42} look={{ ...lookDe(me.name), broma: null, gorro: null, marco: 'marco-dragon' }} />, t: 'Marcos y títulos nuevos', s: () => '13 marcos y 19 títulos más en la tienda, desde 30 piñitas.', ir: { sala: 'tienda', seccion: 'marco' } },
]

const abierta = (x) => !x.fin && !x.mini && (!x.hasta || Date.now() < x.hasta) && (!x.desde || Date.now() >= x.desde) // con hora de salida: antes de ella no se cuenta nada. fin: ya no se anuncia (el fútbol está de vacaciones). mini: solo se cuenta en PiñaNews, porque tiene su propio aviso en «Hoy»

// prueba: la clave de una noticia, para verla en un ensayo aunque no haya llegado su hora
export default function Novedades({ d, me, pausa: ocupado, onOpen, prueba }) {
  const pausa = ocupado || avisadoHoy(me.id)
  const [lista, setLista] = useState(() => (prueba ? NOTICIAS.filter((x) => x.k === prueba) : null))
  const [video, setVideo] = useState(null)
  const [, setHora] = useState(0)
  useEffect(() => { // si la app está abierta cuando llega la hora, sale sin tener que volver a entrar
    const t = NOTICIAS.filter((x) => !x.fin && !x.mini && !abierta(x)).map((x) => setTimeout(() => setHora(x.desde), Math.min(x.desde - Date.now() + 500, 2 ** 31 - 1)))
    return () => t.forEach(clearTimeout)
  }, [])
  const v = vistos(me.id), sabe = v.novedades || []
  const toca = !prueba && !!d && !lista && !pausa && !!v.anuncio && (!!v.anuncioExtras || !d.extra) && NOTICIAS.some((x) => abierta(x) && !x.pronto?.(d) && !sabe.includes(x.k))
  useEffect(() => {
    if (!toca) return
    const i = setInterval(() => { if (!libre()) return; setLista(NOTICIAS.filter((x) => abierta(x) && !sabe.includes(x.k)).map((x) => ({ ...x, pronto: !!x.pronto?.(d) }))); fanfarria.tachan(true) }, 1200)
    return () => clearInterval(i)
  }, [toca])
  const cerrar = (x) => { sfx.tap(); marcarAviso(me.id, 'novedades', [...new Set([...sabe, ...lista.filter((x) => !x.pronto).map((x) => x.k)])]); setLista(null); if (x?.video) setVideo(x.video); else if (x) onOpen(x.ir) }
  useOcupado(!!lista || !!video)
  useAtras(!!lista, () => cerrar())
  useAtras(!!video, () => setVideo(null))
  if (video) return <Sala c={video} volver="Volver" onClose={() => setVideo(null)} />
  if (!lista) return null
  const jefa = lista.find((x) => !x.pronto), salen = [jefa, ...lista.filter((x) => x !== jefa)].slice(0, MAX), Escena = jefa.escena, grande = !!jefa.foto // el dibujo de la primera va en grande
  return (
    <div className="an gn-an nv" role="dialog" aria-modal="true" aria-label="Novedades">
      <div className="an-lluvia" aria-hidden="true">{LLUVIA.map((s, i) => <img key={i} src={PINITA} alt="" style={s} />)}</div>
      <div className="an-in">
        <p className="an-pre">{jefa.pre ? jefa.pre(me) : salen.length > 1 ? 'Hay novedades' : 'Ya está aquí'}</p>
        <Titulo text={jefa.titular} />
        {Escena && <Suspense fallback={null}><Escena d={d} me={me} onIr={(ir) => cerrar({ ir })} /></Suspense>}
        {grande && <img className="nv-foto" src={jefa.foto} alt="" />}
        <div className="nv-lista">
          {salen.map((x) => (
            <button key={x.k} disabled={x.pronto} onClick={() => cerrar(x)}>
              {!((grande || Escena) && x === jefa) && <span className="nv-img" aria-hidden="true">{x.img(me)}</span>}
              <span className="nv-t"><b>{x.t}</b><small>{x.s(x.pronto)}</small>{x.regalo && <em><Pin n={REGALO} /> de regalo al entrar</em>}</span>
              {!x.pronto && <u aria-hidden="true">›</u>}
            </button>
          ))}
        </div>
      </div>
      <div className="an-pie"><button className="cs-go" onClick={() => cerrar(jefa)}>{jefa.boton || 'Ir a verlo'}</button><button className="rl-otra" onClick={() => cerrar()}>Luego</button></div>
    </div>
  )
}
