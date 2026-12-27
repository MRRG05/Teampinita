import { useEffect, useMemo, useRef } from 'react'
import { Avatar } from '../caras'
import { faceKey } from '../caras'
import { corto, quien } from '../casino'
import { TORNEO, hora } from '../futbol'
import { escenaDe, programa } from '../futbolPrensa'
import { campoSon } from '../futbolSon'
import { isMuted } from '../games/sfx'
import { lookDe } from '../looks'
import { munecoSrc } from '../muneco'
import { Escena, Escudo } from './FutbolLiga'
import './prensa.css'

// La previa y las ruedas de prensa de la copa. Todo el mundo ve la misma escena a la vez: qué toca lo dice el segundo del turno (s)
const PATROCINA = ['Polvorones Paco', 'Rebujito 0,0', 'Turrones Sin Dientes', 'Gambas Manolo', 'Taller Villancico', 'Cuñados S. L.']
const Muro = () => <div className="fp-muro" aria-hidden="true">{Array.from({ length: 18 }, (_, i) => <span key={i}>{PATROCINA[(i * 5 + Math.floor(i / 3)) % PATROCINA.length]}</span>)}</div>
function Quien({ k, mood, habla, lado = '' }) {
  const key = faceKey(k.nombre)
  return <div className={`fp-quien ${lado} ${habla ? 'habla' : ''}`}>{key ? <img src={munecoSrc(key, mood || 'idle', lookDe(k.nombre) || {})} alt="" draggable={false} /> : <Avatar name={k.nombre} emoji="🙂" size={120} />}</div>
}
// La frase va saliendo letra a letra
const letras = (txt, s) => txt.slice(0, Math.max(0, Math.floor(s * 30)))

export function Sala({ que, slot, q, clubes, d, s, K, me, children }) {
  const N = (e) => ({ ...K(e), nombre: quien(d, K(e).id).name })
  const guion = useMemo(() => programa({ que, slot, q: { ...q, eDe: (id) => clubes.indexOf(id) + 1 }, K: N, pos: (e) => [1, 8, 4, 5, 2, 7, 3, 6][q.cuartos.indexOf(e)] }), [slot, q.res.length, JSON.stringify(q.piques), !!q.goles])
  const E = escenaDe(guion, Math.max(0, s)), w = s - E.t, L = E.lineas.findLast?.((l) => l.t <= w) || null, dicho = L ? letras(L.txt, w - L.t) : '', acaba = L && dicho.length >= L.txt.length, cl = E.es.filter(Boolean).map(N), pregunta = L && typeof L.de === 'string'
  // Un murmullo mientras habla, más agudo o más grave según quién
  const ultima = useRef(0)
  useEffect(() => { if (!L || acaba || isMuted() || document.visibilityState !== 'visible') return; const ya = Math.floor((w - L.t) * 8); if (ya !== ultima.current) { ultima.current = ya; if (!pregunta) campoSon.habla(cl[L.de]?.e || 1, ya) } }, [s])
  useEffect(() => { if (E.modo === 'mesa' && w < 1.5) campoSon.fotos() }, [E.t])
  if (E.modo === 'escena') return <Escena modo="previa" clubes={cl} d={d}>{children}</Escena>
  return (
    <div className={`cr-tele fp-sala ${E.modo}`} key={E.t}>
      <Muro />
      {E.modo !== 'cartel' && <><i className="fp-flash a" /><i className="fp-flash b" /><i className="fp-flash c" /></>}
      {E.titulo && <div className="fp-titulo">{E.titulo}</div>}
      {E.modo === 'mesa' && cl[0] && <>
        <Quien k={cl[0]} mood={L && !pregunta ? L.mood : 'idle'} habla={L && !pregunta && !acaba} />
        <div className="fp-mesa" style={{ '--c': cl[0].c }}><i className="mic a" /><i className="mic b" /><i className="mic c" /><p><Escudo e={cl[0]} size={34} /><span><b>{corto(cl[0].nombre)}</b><small>{cl[0].name}</small></span></p></div>
        {L && <div className={`fp-dice ${pregunta ? 'per' : 'yo'}`} key={L.t}>{pregunta && <small>🎤 {L.de}</small>}<b aria-label={L.txt}>{dicho}<u>{L.txt.slice(dicho.length)}</u></b></div>}
      </>}
      {E.modo === 'cara' && cl.length > 1 && <>
        {cl.map((k, i) => <Quien key={k.e} k={k} lado={i ? 'der' : 'izq'} mood={L?.de === i ? L.mood : 'idle'} habla={L?.de === i && !acaba} />)}
        <div className="fp-duelo">{cl.map((k) => <p key={k.e} style={{ '--c': k.c }}><Escudo e={k} size={34} /><span><b>{corto(k.nombre)}</b><small>{k.name}</small></span></p>)}<strong>VS</strong></div>
        {L && <div className={`fp-dice yo ${L.de ? 'der' : 'izq'}`} key={L.t}>{L.propio && <small>✍️ Lo ha escrito {cl[L.de].id === me.id ? 'esta misma cuenta' : corto(cl[L.de].nombre)}</small>}<b aria-label={L.txt}>{dicho}<u>{L.txt.slice(dicho.length)}</u></b></div>}
      </>}
      {E.modo === 'goles' && <div className="fp-podio">{[1, 0, 2].map((i) => { const g = q.goles[i]; if (!g) return null; const p = quien(d, g[0]); return <div key={i} className={`p${i + 1}`}><Avatar name={p.name} emoji={p.emoji} size={i ? 62 : 84} mood="happy" /><b>{corto(p.name)}</b><span>{g[1]} goles</span></div> })}<i>👟</i></div>}
      {E.modo === 'cartel' && <div className="fp-cartel">{cl.length === 2 ? <div className="fp-dos">{cl.map((k) => <span key={k.e}><Escudo e={k} size={78} /><b>{k.name}</b><small>{corto(k.nombre)}</small></span>)}<strong>VS</strong></div> : cl[0] && <div className="fp-dos una"><span><Escudo e={cl[0]} size={92} /><b>{cl[0].name}</b><small>Gana {TORNEO}</small></span></div>}
        <p>{que === 13 ? `La próxima ${TORNEO}, mañana a las ${hora(q.h)}` : 'En un momento, a jugar'}</p></div>}
      {children}
    </div>
  )
}
