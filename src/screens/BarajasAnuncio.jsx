import { cartaSrc, useBaraja } from '../poker'
import './barajasAnuncio.css'

// El anuncio de las barajas nuevas: cinco de las ocho, en abanico, cuando terminan de descargarse
const MANO = [['baraja-pixel', 23], ['baraja-leyenda', 36], ['baraja-equipo', 24], ['baraja-superpina', 9], ['baraja-bandolero', 37]]
export default function BarajasAnuncio() {
  const llega = useBaraja('baraja-equipo', null)
  return <div className="ba-an" aria-hidden="true">{llega && MANO.map(([b, c], i) => <img key={b} src={cartaSrc(c, b)} alt="" style={{ '--i': i - 2 }} />)}</div>
}
