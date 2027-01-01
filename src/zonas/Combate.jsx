import { useRef } from 'react'
import Escena from './Escena'
import { carga } from './figuras'
import { Ico, nom } from './Tablero'
import { combate } from './escena/combate'
import { recogida } from './escena/recogida'
import { son } from './escena/son'
import { la } from './mapa'
import { APOYOS, RECURSOS, esPicaro, otro } from './reglas'
import { fondoDe } from './sitio'
import { EQ, LOS, LOSM, NOMBRE, junta } from './textos'

const figura = async (S, j, entra) => ({ ...(await carga(S.J[j], esPicaro(S, j))), eq: S.J[j].eq, n: nom(S.J[j]), picaro: esPicaro(S, j), entra })

// Una batalla. El primer toque la lleva al final y el siguiente pasa a la próxima
export function Batalla({ S, M, b, mio, n, total, onSigue, onTodo }) {
  const uno = useRef(null), dos = useRef(null), z = M.zonas[b.z], d = otro(b.eq), gana = b.empate ? null : b.gana ? b.eq : d
  const crea = async () => { const ids = [...b.A, ...b.D].filter((t) => t.j != null), l = Object.fromEntries(await Promise.all([...ids.map(async (t) => [t.j, await figura(S, t.j, esPicaro(S, t.j))]), (async () => ['barrio', await carga({ barrio: true })])()])); return combate({ b, quien: (j) => l[j], mio, son }) }
  const cuenta = ([x, y]) => { for (const [r, v] of [[uno, x], [dos, y]]) if (r.current && r.current.textContent !== `${v}`) { r.current.textContent = v; r.current.classList.remove('salta'); void r.current.offsetWidth; r.current.classList.add('salta') } }
  const dice = b.empate ? 'Empate: queda de nadie' : !b.choque && !b.gana ? `${LOSM[d]} aguantan` : b.dueno === gana ? `${LOSM[gana]} se la quedan` : `¡${LOSM[gana]} la conquistan!`
  const pierden = (b.gana ? b.D : b.A).some((t) => t.j != null && !t.apoya), luego = [b.empate ? 'Cada uno vuelve a donde estaba.' : pierden ? 'Quien pierde vuelve a su base.' : '', b.robo ? `Y roban 1 de ${NOMBRE[b.robo].toLowerCase()}.` : ''].filter(Boolean).join(' ')
  const Lado = ({ e, ap, titulo, r }) => <section className={`e${e}`}><small>{titulo}</small><b ref={r}>0</b>{APOYOS.filter((k) => ap?.[k]).map((k) => <span key={k} title={NOMBRE[k]}><Ico k={k} s={20} /></span>)}</section>
  return (
    <div className="zo-velo escena" role="dialog" aria-label={`Batalla en ${z.n}`}>
      <Escena clave={`${S.turno}-${n}`} crea={crea} fondo={fondoDe(z.d)} onCuenta={cuenta}>{{
        arriba: <header className="zo-rotulo tras"><h3>{z.n}</h3><small>{n} de {total}</small></header>,
        abajo: (fin) => <footer className="zo-marcador tras">
          <div className="lados"><Lado e={b.eq} r={uno} ap={b.ap} titulo={b.eq ? 'Atacan ellos' : 'Atacan ellas'} /><Lado e={d} r={dos} ap={b.apD} titulo={`${b.choque ? 'Atacan' : 'Defienden'} ${d ? 'ellos' : 'ellas'}`} /></div>
          <div className={`fallo ${fin ? 've' : ''} ${b.empate ? '' : `e${gana}`}`} aria-live="polite">{fin ? <><h3>{dice}</h3>{luego && <p>{luego}</p>}</> : <p>Toca la pantalla para ir al resultado</p>}</div>
          <div className="zo-pie">{n < total && <button className="zo-btn papel" onClick={(e) => { e.stopPropagation(); onTodo() }}>Saltar todas</button>}<button className="zo-btn" disabled={!fin} onClick={(e) => { e.stopPropagation(); onSigue() }}>{n < total ? 'Siguiente' : 'Seguir'}</button></div>
        </footer>,
      }}</Escena>
    </div>
  )
}

// Lo que se ha producido este turno, un recurso cada vez. Pasa sola al siguiente
export function Recoge({ S, M, r, mio, i, tipos, onSigue, onTodo }) {
  const t = tipos[i], c = r.cobro[mio], cuenta = useRef(null), Z = [...new Set(c.de[t])].map((z) => M.zonas[z]), donde = c.de[t].slice().sort((a, b) => gente(b) - gente(a))[0], z = M.zonas[donde], hay = (k) => r.fin.rec[mio][k] - (c.rec[k] || 0) + (tipos.indexOf(k) < i ? c.rec[k] || 0 : 0)
  function gente(q) { return r.fin.J.filter((j) => j.eq === mio && r.fin.pos[j.id] === q).length }
  const crea = async () => {
    // Quienes están allí. Si se fueron todos, lo recoge quien ande por la base o por donde sea
    const suyos = r.fin.J.filter((j) => j.eq === mio), van = [...suyos.filter((j) => r.fin.pos[j.id] === donde), ...suyos.filter((j) => r.fin.pos[j.id] !== donde && !j.extra).slice((S.turno + i) % 5)].slice(0, Math.max(1, Math.min(3, gente(donde))))
    return recogida({ tipo: t, n: c.rec[t], d: z.d, gente: await Promise.all(van.map((j) => figura(r.fin, j.id))), cartel: z.n, son })
  }
  return (
    <div className="zo-velo escena" role="dialog" aria-label={`Recogéis ${NOMBRE[t].toLowerCase()}`}>
      <Escena clave={`r${S.turno}-${t}`} crea={crea} fondo={fondoDe(z.d)} onFin={() => setTimeout(() => onSigue(i), 420)} onCuenta={(n) => { const v = `${hay(t) + n}`; if (cuenta.current && cuenta.current.textContent !== v) { cuenta.current.textContent = v; cuenta.current.parentNode.classList.add('salta') } }}>{{
        arriba: <header className="zo-rotulo"><h3>{NOMBRE[t]} +{c.rec[t]}</h3><small>{junta(Z.map((q) => q.n))}</small></header>,
        abajo: () => <footer className="zo-marcador"><ul className="almacen">{RECURSOS.map((k) => <li key={k} className={k === t ? 'ya' : ''}><Ico k={k} s={34} /><b ref={k === t ? cuenta : null}>{hay(k)}</b></li>)}</ul><p>Lo que dan vuestras zonas este turno</p><button className="zo-btn papel" onClick={(e) => { e.stopPropagation(); onTodo() }}>Saltar</button></footer>,
      }}</Escena>
    </div>
  )
}
