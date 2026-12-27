import { useEffect, useMemo, useRef, useState } from 'react'
import { Avatar } from '../caras'
import Confeti from '../confeti'
import { ACABA, CICLO, LIGA, NOCHE, TORNEO, hora, horaFinal } from '../futbol'
import { club } from '../futbolClubes'
import { JUGADORES, PRECIO } from '../futbolJugadores'
import { isMuted, sfx } from '../games/sfx'
import { Pin } from './CasinoHoy'
import { Agenda } from './FutbolCerrado'
import { Foto } from './FutbolClub'
import { Escena, Escudo, Himno, Rotulo } from './FutbolLiga'
import GolAnuncio from './GolAnuncio'
import './futbol.css'
import './copa.css'
import './prensa.css'
import './anuncio.css'

// El anuncio de la Piñampions, a pantalla completa y por páginas, como una historia: la portada, los cuatro pasos y el calendario. Pasa solo; tocando se adelanta o se vuelve atrás.
// d.pinampions: cuándo empieza la liga (l), la copa (h) y cuántos ciclos quedan (ciclos), que lo dice el servidor
const DURA = [9, 8, 9, 9, 9, Infinity]
// Unos cuantos clubes de muestra, para que se vea que se puede poner cualquier cosa
const PRUEBAS = [
  { name: 'Real Croqueta', escudo: '🔥', c: '#ff8a2e', c2: '#fff', p: '#23283a', dibujo: 'rayas' }, { name: 'Atlético Siesta', escudo: '👻', c: '#7a3fc9', c2: '#ffcf33', p: '#7a3fc9', dibujo: 'banda' },
  { name: 'Sporting Gambita', escudo: '🦐', c: '#ff5fb0', c2: '#fff', p: '#1c2f7a', dibujo: 'mitad' }, { name: 'Unión Chanclas', escudo: '⚡', c: '#19b5a5', c2: '#ffcf33', p: '#fff', dibujo: 'aros' },
]
const FICHAJES = ['Zambombinho', 'Dolores', 'Javi']

export default function AnuncioPinampions({ d, me, cerrar }) {
  const { l, h, ciclos } = d.pinampions, [n, setN] = useState(0), [s, setS] = useState(0), quieto = useMemo(() => matchMedia('(prefers-reduced-motion: reduce)').matches, []), t0 = useRef(Date.now()), en = useRef(Date.now()), ultima = n === DURA.length - 1
  const ve = (x) => { const y = Math.max(0, Math.min(DURA.length - 1, x)); if (y === n) return; sfx.tap(); en.current = Date.now(); setS(0); setN(y) }
  useEffect(() => {
    const i = setInterval(() => { if (document.visibilityState !== 'visible') { en.current += 100; return } const x = (Date.now() - en.current) / 1000; if (!quieto && x >= DURA[n]) { en.current = Date.now(); setS(0); setN(n + 1) } else setS(x) }, 100)
    return () => clearInterval(i)
  }, [n])
  // Quien mira sale el primero en todo: en la foto, marcando el gol y levantando la copa
  const yo = me.name.split(' ')[0], otros = useMemo(() => { const i = d.gente.findIndex((p) => p.id === me.id); return [...d.gente.slice(i + 1), ...d.gente.slice(0, Math.max(0, i))] }, []), ids = [me.id, ...otros.map((p) => p.id)]
  const k = PRUEBAS[Math.floor(s / 1.9) % PRUEBAS.length], fichados = FICHAJES.map((x) => Object.values(JUGADORES).find((f) => f.name === x)), van = Math.min(3, Math.floor(s / 1.1)), ahora = Date.now()
  const pasos = [
    { titulo: null, dibujo: <><Rotulo ronda={`${yo}, ahora el equipo es tuyo`} /><Escena modo="previa" clubes={[1, 2, 3, 4, 5, 6, 7, 8].map((e) => club(e, ids, d))} d={d}><Himno s={(Date.now() - t0.current) / 1000 - 0.6} mudo={isMuted()} /></Escena></>, texto: <>El fútbol del casino se convierte en un torneo de tres noches. Con tu club, tus fichajes y una copa en juego.</> },
    { titulo: 'Monta tu club', dibujo: <div className="ap-club"><p key={k.name}><Escudo e={k} size={50} /><b>{k.name}</b></p><div className="fj-marco"><Foto k={k} nombres={[me.name, ...otros.slice(0, 4).map((p) => p.name)]} alto={214} /></div></div>, texto: <>Nombre, escudo y camiseta: los que tú quieras. Sois cinco, y tú juegas de delantera.</> },
    { titulo: 'Ficha', dibujo: <div className="ap-fichas">{fichados.map((f, i) => <div key={f.id} className={i < van ? 'ya' : ''}><Avatar name={f.name} emoji="⚽" size={82} mood="happy" /><b>{f.name}</b><small>{'★'.repeat(f.nivel)}</small><Pin n={PRECIO[f.nivel]} />{i < van && <strong>¡Oficial!</strong>}</div>)}</div>, texto: <>Cuatro fichajes con tus piñitas, desde {PRECIO[1]}. También se puede fichar a gente del grupo. Y a partir del segundo mercado, robarle a otro club pagando su cláusula.</> },
    { titulo: 'Juega la liga', dibujo: <GolAnuncio d={d} me={me} />, texto: <>Dos noches, a las {hora(l)}. Cuatro partidos de tu club cada noche, en un cuarto de hora. Se ven, se apuestan, y los ocho primeros pasan.</> },
    { titulo: 'Gana la copa', dibujo: <Escena modo="gala" clubes={[]} campeon={{ ...club(1, ids, d), ...PRUEBAS[0] }} d={d} />, texto: <>La tercera noche, {TORNEO}: ruedas de prensa, final a las {horaFinal(h)} y un bote a repartir. Quien gana lleva la copa junto a su cara en toda la app.</> },
    { titulo: 'Apúntatelo', dibujo: <div className="ap-cal"><Agenda l={l} h={h} otra={ciclos > 1 ? l + CICLO : null} ahora={ahora} />{ciclos > 1 && <Agenda l={l + CICLO} h={h + CICLO} ahora={ahora} sinVispera />}<p>La {LIGA}, de {hora(l)} a {hora(l + NOCHE)}. La copa, de {hora(h)} a {hora(h + ACABA)}.</p></div>, texto: <><b>¿Una noche no puedes?</b> Tu club juega igual, tu segundo entrenador ficha si tú no fichas, y las repeticiones se ven a cualquier hora.</> },
  ], P = pasos[n]
  return (
    <div className="an ap copa" role="dialog" aria-modal="true" aria-label={`Anuncio de ${TORNEO}`}>
      <div className="ap-barras" aria-hidden="true">{DURA.map((x, i) => <i key={i}><u style={{ width: `${i < n || (i === n && (quieto || x === Infinity)) ? 100 : i > n ? 0 : Math.min(100, (s / x) * 100)}%` }} /></i>)}</div>
      <button className="ap-salta" onClick={() => cerrar()}>{ultima ? 'Cerrar' : 'Saltar'} ✕</button>
      <div className="an-in" key={n}>
        {P.titulo && <h2>{n < 5 && <small>{n}</small>}{P.titulo}</h2>}
        <div className="ap-dibujo">{P.dibujo}</div>
        <p className="ap-texto">{P.texto}</p>
      </div>
      {!ultima && <><button className="ap-lado izq" aria-label="Página anterior" onClick={() => ve(n - 1)} /><button className="ap-lado der" aria-label="Página siguiente" onClick={() => ve(n + 1)} /></>}
      <div className="an-pie">{ultima ? <><button className="cs-go" onClick={() => cerrar(true)}>Crear mi club</button><button className="rl-otra" onClick={() => ve(0)}>Verlo otra vez</button></> : <button className="rl-otra" onClick={() => ve(n + 1)}>Siguiente ›</button>}</div>
      {n === 4 && <Confeti power={150} rain={5} y={0.3} />}
    </div>
  )
}
