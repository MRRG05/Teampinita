import { bromaDe, lookDe, useLook } from './looks'
import { cambiado, munecoSrc } from './muneco'
import { bromaSrc, gorroSrc, marcoSrc, tronoSrc } from './tiendaArt'
import { ANYO, tituloDe } from './casino'
import { quieta } from './tiendaBase'

// Los muñecos del grupo en la app (los dibuja scripts/caras.mjs a partir de los de los juegos)
const FILES = import.meta.glob('./assets/caras/*.svg', { eager: true, query: '?url', import: 'default' })
const KEYS = ['mabel', 'cristina', 'antonio', 'claudia', 'esther', 'andrea', 'michel', 'camille', 'mario', 'paula', 'alvarito', 'carmen', 'pablo', 'miguel']
const plain = (s) => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()

// "Andrea Zapico" → andrea, "Cristi" → cristina; null si esa persona no tiene muñeco (p. ej. alguien añadido desde Admin)
export function faceKey(name) {
  const n = plain(name).split(' ')[0]
  return KEYS.find((k) => k === n) || (n.length >= 5 && KEYS.find((k) => k.startsWith(n))) || null
}
// Su cara, con los cambios que se haya comprado (look, para probarle otros)
export function faceSrc(name, mood = 'idle', look = lookDe(name)) {
  const k = faceKey(name)
  return k && cambiado(look) ? munecoSrc(k, mood, look) : FILES[`./assets/caras/${k}-${mood}.svg`] || null
}
// "Michel y Camille" → ['Michel', 'Camille']
export const honorees = (txt) => (txt || '').split(/\s+y\s+|,/).map((s) => s.trim()).filter(Boolean)

const TONE = { mabel: '#ffd3d6', cristina: '#ffdcea', antonio: '#ffd9b0', claudia: '#ffe0cf', esther: '#d5e4ff', andrea: '#cdf1ec', michel: '#f1ddc6', camille: '#dbe3fb', mario: '#dfe9c8', paula: '#fff0b8', alvarito: '#ecd8f5', carmen: '#ffe3bd', pablo: '#d8e6ee', miguel: '#cfe6ff' }
const GRANDE = 60 // desde este tamaño, una cara brilla
// Cara redonda de alguien del grupo; con badge, su icono elegido va en una esquina. Quien no tenga muñeco sale con su icono.
// Sale con lo que lleve puesto de la tienda (look sirve para probar otra cosa sin comprarla).
// quieto: sin los brillos en marcha. Así salen las caras pequeñas, las de las listas: cada brillo obliga al móvil a repintar sin parar, y con catorce a la vez se calienta
export function Avatar({ name, emoji, size = 34, mood = 'idle', badge = false, look, quieto = size < GRANDE }) {
  const worn = useLook(name), l = look || worn, va = quieto ? quieta : (u) => u, src = va(faceSrc(name, mood, l || {})), broma = bromaDe(l)
  return (
    <span className="av" style={{ width: size, height: size, fontSize: size * 0.58, background: TONE[faceKey(name)] || '#f3e7d8' }} aria-hidden="true">
      {src ? <span className="av-in"><img src={src} alt="" draggable={false} /></span> : emoji}
      {marcoSrc(l?.marco) && <img className="av-mk" src={va(marcoSrc(l.marco))} alt="" draggable={false} />}
      {src && gorroSrc(l?.gorro) && <img className="av-gr" src={va(gorroSrc(l.gorro))} alt="" draggable={false} />}
      {src && broma && <img className="av-gr" src={va(bromaSrc(broma.item))} alt="" draggable={false} />}
      {src && badge && emoji && <i style={{ fontSize: Math.max(11, size * 0.36) }}>{emoji}</i>}
    </span>
  )
}
// El muñeco grande, sin recortar, con gorro y broma si los lleva
export function Muneco({ name, mood = 'happy', className = '', look, quieto = false }) {
  const worn = useLook(name), l = look || worn, va = quieto ? quieta : (u) => u, broma = bromaDe(l)
  return (
    <span className={`mn ${className}`}>
      <img src={va(faceSrc(name, mood, l || {}))} alt="" draggable={false} />
      {l?.trono && <img className="mn-gr mn-tr" src={va(tronoSrc(l.trono))} alt="" draggable={false} />}
      {gorroSrc(l?.gorro) && <img className="mn-gr" src={va(gorroSrc(l.gorro))} alt="" draggable={false} />}
      {broma && <img className="mn-gr" src={va(bromaSrc(broma.item))} alt="" draggable={false} />}
    </span>
  )
}
// Título comprado en la tienda, junto al nombre
export function Mote({ name }) {
  return <Titulo k={useLook(name)?.titulo} />
}
export const Titulo = ({ k }) => (tituloDe(k) ? <small className={`mote ${k === 'magnate' ? 'lujo' : k === 't-mito' ? 'lujo mito' : ANYO[k] ? 'anyo' : ''}`}>{tituloDe(k)}</small> : null)
