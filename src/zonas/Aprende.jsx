import { useMemo, useState } from 'react'
import { sfx } from '../games/sfx'
import Tablero, { Antifaz, Cara, Ico } from './Tablero'
import { DON, Don } from './Carta'
import { CIFRAS as C } from './config'
import { nueva, personas, suyos } from './reglas'
import { NOMBRE, TUYA, mayus } from './textos'
import './quintowar.css'

// Las reglas en un minuto: ocho láminas, casi todas sobre el tablero de verdad con una partida de ejemplo.
// El mapa es igual del revés, así que el ejemplo de un equipo vale para el otro: girado, la zona z es la 13 - z
const PIP = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] }
const Dado = ({ n, k }) => <svg viewBox="0 0 48 48" className={`qw-dado ${k}`} aria-label={`${n}`}><rect x="3" y="3" width="42" height="42" rx="10" />{PIP[n].map((p) => <circle key={p} cx={13 + (p % 3) * 11} cy={13 + Math.floor(p / 3) * 11} r="4.200" />)}</svg>

const TODO = { todo: 1 }
function ejemplo(M, T, yo) {
  const S = nueva(M, T.gente, () => 0.5), e = S.J[yo].eq, g = (z) => (e ? z : 13 - z), l = personas(S, e).filter((j) => j.id !== yo), r = suyos(S, 1 - e)
  // Lo nuestro abajo: 5, 6, 9, 10 y 11. Lo suyo arriba
  S.o = S.o.map((o, z) => (o != null && M.zonas[z].base != null ? o : null)); for (const z of [5, 6, 9, 10, 11]) S.o[g(z)] = e; for (const z of [1, 2, 3, 4, 7, 8]) S.o[g(z)] = 1 - e
  S.pic.quien[e] = l[4].id; S.pic.quien[1 - e] = r[5].id
  S.pos[yo] = g(6); S.pos[l[0].id] = g(10); S.pos[l[1].id] = g(9); S.pos[l[2].id] = g(11); S.pos[l[4].id] = g(3)
  r.slice(0, 4).forEach((j, i) => { S.pos[j.id] = g([7, 2, 4, 8][i]) })
  const plan = (o) => ({ ord: o, ap: {}, fijo: {} }), nos = { [yo]: { k: 'mover', z: g(7) }, [l[0].id]: { k: 'apoyar', z: g(11) }, [l[1].id]: { k: 'exprimir' } }, ellos = { [r[1].id]: { k: 'mover', z: g(6) }, [r[3].id]: { k: 'mover', z: g(11) } }
  return { S, e, g, l, r, pl: (a, b) => (e ? [b && plan(b), a && plan(a)] : [a && plan(a), b && plan(b)]), nos, ellos }
}

// libro: se abre a mitad de una partida, y en vez de llevar a la práctica vuelve al juego. onLibro: abre las instrucciones enteras
export default function Aprende({ T, M, yo, libro, onLibro, onFin, onSalir }) {
  const [i, setI] = useState(0), X = useMemo(() => ejemplo(M, T, yo), [M, yo]), { S, e } = X, vip = M.zonas.filter((z) => z.v > 1).map((z) => z.n).join(' y ')
  const L = useMemo(() => [
    { t: 'Conquistad el barrio', p: <>Cada zona vuestra da <b>1 punto</b> por turno. {vip} dan <b>2</b>. Si tenéis las tres de una fila, <b>{C.puntoDistrito} más</b>. Gana quien tenga más puntos al final.</>, v: 'mapa', pl: X.pl(), foco: TODO },
    { t: 'Cada persona mueve su ficha', p: <><b>Mover:</b> vas a la zona de al lado. <b>Apoyar:</b> te quedas y prestas tu dado a la de al lado. <b>Exprimir:</b> te quedas y tu zona da el doble.</>, v: 'mapa', pl: X.pl(X.nos), foco: { z: X.g(10), zoom: 1.42 } },
    { t: 'Todo a la vez y en secreto', p: <>Los dos equipos eligen sin verse. A la hora del turno se descubren los dos planes y empiezan las batallas.</>, v: 'mapa', pl: X.pl(X.nos, X.ellos), foco: TODO },
    { t: 'Tienes una habilidad', p: <>Es tuya y funciona sola: no hay que hacer nada. En el otro equipo hay alguien con la misma. <b>Toca cualquier ficha</b> para ver su carta.</>, v: 'don' },
    { t: 'Las batallas van a dados', p: <>Un dado por persona y otro por cada apoyo. Se suman y gana el número más alto. El barrio tira <b>uno</b> por quien ya tenía la zona, que también gana los empates. Quien pierde vuelve a su base.</>, v: 'dados' },
    { t: 'El líder pone los recursos', p: <>Vuestras zonas los dan cada turno. Cabe <b>uno por batalla</b> y el transporte os lleva a cualquier sitio. El líder cambia cada turno.</>, v: 'recursos' },
    { t: 'Hay un pícaro suelto', p: <>Cada equipo tiene uno y el rival <b>no ve su ficha</b>. Se cuela por cualquier zona y solo le descubren si ataca o apoya. Cambia cada {C.turnosPicaro} turnos.</>, v: 'mapa', pl: X.pl({ [X.l[4].id]: { k: 'mover', z: X.g(4) } }), pic: 1, foco: { z: X.g(3), zoom: 1.7 } },
    { t: '¿Y si no puedes entrar?', p: <>No pasa nada: <b>tu ficha se mueve sola</b>. Entras cuando puedas, eliges en medio minuto y listo.</>, v: 'cara' },
  ], [X]), x = L[i], fin = i === L.length - 1
  const ir = (k) => { sfx.tap(); if (k < 0) return onSalir(); if (k >= L.length) return onFin(); setI(k) }
  const A = [[yo, 5], [X.l[0].id, 3]], D = [[X.r[0].id, 4]]
  return (
    <div className="qw-lamina">
      <header><ol className="puntitos pasos">{L.map((l, k) => <li key={k} className={k === i ? 'on' : ''}><button onClick={() => ir(k)} aria-label={`${k + 1}: ${l.t}`}>{k + 1}</button></li>)}</ol><button className="zo-salir" onClick={onSalir} aria-label="Cerrar">×</button></header>
      <div className={`qw-ve ${x.v}`} key={x.v === 'mapa' ? 'm' : i}>
        {x.v === 'mapa' && <Tablero S={S} M={M} T={T} mio={e} planes={x.pl} onZona={() => {}} onCara={() => {}} foco={x.foco} />}
        {x.v === 'dados' && <div className="qw-pelea">
          {[[e, 'Atacáis', A, 8], [1 - e, 'Defienden', D, 7]].map(([k, t, l, n], h) => <section key={h} className={`e${k}`}><h3>{t}</h3>{l.map(([j, d], q) => <p key={j}><Cara j={S.J[j]} s={52} /><Dado n={d} k={`e${k}`} /><small>{h ? 'Está en la zona' : q ? 'Apoya desde al lado' : 'Entra en la zona'}</small></p>)}{h === 1 && <p><span className="qw-barrio" aria-hidden="true"><svg viewBox="0 0 48 48"><path d="M6 24L24 8l18 16v18h-12v-11h-12v11h-12z" /></svg></span><Dado n={3} k="b" /><small>El dado del barrio</small></p>}<b>{n}</b></section>)}
          <h4 className={`e${e}`}>¡Es vuestra!</h4>
        </div>}
        {x.v === 'recursos' && <ul className="qw-recs">{[['comida', 'Suma 1 a cada dado'], ['alcohol', 'Un dado más. Si sale un 1, vuestro mejor dado no cuenta'], ['energia', 'Repite vuestro peor dado'], ['transporte', 'Una persona va a cualquier zona']].map(([k, t]) => <li key={k}><Ico k={k} s={46} /><span><b>{NOMBRE[k]}</b>{t}</span></li>)}</ul>}
        {x.v === 'don' && <div className="qw-tu"><Cara j={S.J[yo]} s={112} /><b><Don k={S.J[yo].pod} s={26} />{DON[S.J[yo].pod][0]}</b><p>{mayus(TUYA[S.J[yo].pod])}.</p></div>}
        {x.v === 'cara' && <div className="qw-tu"><Cara j={S.J[yo]} s={150} /><b>{S.J[yo].name}</b></div>}
        {x.pic && <span className="qw-pic"><Antifaz s={34} />Solo lo veis vosotros</span>}
      </div>
      <div className="qw-texto"><h2>{x.t}</h2><p>{x.p}</p></div>
      <div className="zo-pie">{i > 0 ? <button className="zo-btn papel" onClick={() => ir(i - 1)}>Atrás</button> : onLibro && <button className="zo-btn papel" onClick={onLibro}>Libro entero</button>}<button className="zo-btn" onClick={() => ir(i + 1)}>{fin ? (libro ? 'Volver al juego' : 'A practicar') : 'Siguiente'}</button></div>
    </div>
  )
}
