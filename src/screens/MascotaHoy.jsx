import { useMemo } from 'react'
import { bicho } from '../bichos'
import { animo, corto, frase, propio, ropa, sucia } from '../mascota'
import './mascota.css'

// La mascota fuera de su cuarto
// Su tarjeta en «Hoy»
export function MascotaCard({ d, me, onOpen }) {
  const say = useMemo(() => d && frase(d, me), [d])
  if (!d) return null
  const B = bicho(d.bicho), l = d.lio
  return (
    <button className={`mc-card ${l ? 'lio' : ''}`} onClick={onOpen}>
      <B.Cabeza mood={animo(d)} ropa={ropa(d)} sucia={sucia(d)} id="mcc" />
      <span><b>{l ? `¡${d.nombre} la está liando!` : d.nombre}</b><small>{l ? `Le ha quitado ${propio(d, l.de).robo} a ${l.de === me.name ? 'ti' : corto(l.de)} ${l.faltan > 1 ? `y hacen falta ${l.faltan} para calmarla` : 'y falta una persona para calmarla'}.` : `«${say}»`}</small></span>
      <i>{l ? (l.yo ? 'Ver' : 'Calmarla') : d.duerme ? 'Verla' : 'Entrar'}</i>
    </button>
  )
}
// El nombre y el logo de la cabecera: si la está liando, está ahí subida y se puede tocar para ir a calmarla
export function Marca({ d, onOpen }) {
  const l = d?.lio
  if (!l) return <><img src="/logo.svg" alt="" /><span>Team Piñita</span></>
  const B = bicho(d.bicho)
  return (
    <button className="mc-marca" onClick={onOpen} aria-label={`${d.nombre} la está liando: ir a calmarla`}>
      <span className="mc-logo"><img src="/logo.svg" alt="" /><B.Cabeza mood="liandola" id="mcm" /></span><span className="mc-tit">{l.que === 'nombre' ? B.equipo : 'Team Piñita'}</span>
    </button>
  )
}
// Pisadas de barro por el fondo de la app, detrás de todo
export const Huellas = ({ d }) => (d?.lio?.que === 'huellas' ? <div className="mc-huellas" aria-hidden="true">{Array.from({ length: 16 }, (_, i) => <svg key={i} viewBox="0 0 40 40" style={{ left: `${(i % 2 ? 58 : 6) + ((i * 13) % 34)}%`, top: `${i * 6.2 + 2}%`, transform: `rotate(${((i * 47) % 80) - 40}deg)` }}><path d="M17 5Q6 14 8 32Q16 34 18 24Z M23 5Q34 14 32 32Q24 34 22 24Z" fill="#e0a868" /></svg>)}</div> : null)
