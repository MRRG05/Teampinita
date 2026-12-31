import { cartaSrc, useBaraja } from '../poker'
import './barajasAnuncio.css'

// El anuncio de las barajas nuevas: una carta de cada una, en abanico, cuando terminan de descargarse
const MANO = [['baraja-pixel', 50], ['baraja-espanola', 37], ['baraja-equipo', 24], ['baraja-feria', 23], ['baraja-negra', 12]]
export default function BarajasAnuncio() {
  const llega = useBaraja('baraja-equipo', null)
  return <div className="ba-an" aria-hidden="true">{llega && MANO.map(([b, c], i) => <img key={b} src={cartaSrc(c, b)} alt="" style={{ '--i': i - 2 }} />)}</div>
}
