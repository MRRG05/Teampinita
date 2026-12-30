import { CARETO, CORONA, piezaSrc } from '../ajedrezArt'
import { faceSrc } from '../caras'
import './ajedrez.css'

// Una pieza con el juego de quien la lleva. En el de «Con tu careto», el rey y los peones llevan su cara
export function Pieza({ p, juego, name }) {
  const c = juego === 'piezas-careto' && CARETO[p.toLowerCase()], cara = c && faceSrc(name)
  if (!cara) return <img src={piezaSrc(p, juego === 'piezas-careto' ? null : juego)} alt="" draggable={false} />
  const [x, y, l] = c
  return <><img src={piezaSrc(p, juego)} alt="" draggable={false} /><span className="aj-cara" style={{ left: `${((x - l - 4) / 92) * 100}%`, top: `${((y - l + 3) / 98) * 100}%`, width: `${((2 * l) / 92) * 100}%` }}><span className="av-in"><img src={cara} alt="" draggable={false} /></span></span>{p.toLowerCase() === 'k' && <img className="aj-coronita" src={CORONA} alt="" draggable={false} />}</>
}
// Un trocito de tablero con unas piezas, para enseñarlos en la tienda. L: dos filas, seguidas
export function Vitrina({ juego, tabla, name, L = [...'knpKNP'], cols = 3 }) {
  return <span className={`aj-vitrina ${tabla || ''}`} style={{ '--n': cols }} aria-hidden="true">{L.map((p, i) => <i key={i} className={(i + Math.floor(i / cols) * (cols % 2 ? 0 : 1)) % 2 ? 'o' : ''}>{p !== '.' && <Pieza p={p} juego={juego} name={name} />}</i>)}</span>
}
