import { bromaDe, lookDe, useLook, usePremios } from './looks'
import { cambiado, munecoSrc } from './muneco'
import { TRONO, bromaSrc, gorroSrc, marcoSrc } from './tiendaArt'
import { tituloDe } from './casino'

// Los muñecos del grupo en la app (los dibuja scripts/caras.mjs a partir de los de los juegos)
const FILES = import.meta.glob('./assets/caras/*.svg', { eager: true, query: '?url', import: 'default' })
const KEYS = ['mabel', 'cristina', 'antonio', 'claudia', 'esther', 'andrea', 'michel', 'camille', 'mario', 'paula', 'alvarito', 'carmen', 'pablo', 'miguel']
const plain = (s) => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()

// Los futbolistas inventados que se fichan en el fútbol (futbolJugadores.js): su nombre de camiseta y su muñeco
export const FIGURA = {}
// "Andrea Zapico" → andrea, "Cristi" → cristina; null si esa persona no tiene muñeco (p. ej. alguien añadido desde Admin)
export function faceKey(name) {
  if (FIGURA[name]) return FIGURA[name]
  const n = plain(name).split(' ')[0]
  return KEYS.find((k) => k === n) || (n.length >= 5 && KEYS.find((k) => k.startsWith(n))) || null
}
// Su cara, con los cambios que se haya comprado (look, para probarle otros)
export function faceSrc(name, mood = 'idle', look = lookDe(name)) {
  const k = faceKey(name)
  return k && (cambiado(look) || FIGURA[name]) ? munecoSrc(k, mood, look || {}) : FILES[`./assets/caras/${k}-${mood}.svg`] || null
}
// "Michel y Camille" → ['Michel', 'Camille']
export const honorees = (txt) => (txt || '').split(/\s+y\s+|,/).map((s) => s.trim()).filter(Boolean)

const TONE = { mabel: '#ffd3d6', cristina: '#ffdcea', antonio: '#ffd9b0', claudia: '#ffe0cf', esther: '#d5e4ff', andrea: '#cdf1ec', michel: '#f1ddc6', camille: '#dbe3fb', mario: '#dfe9c8', paula: '#fff0b8', alvarito: '#ecd8f5', carmen: '#ffe3bd', pablo: '#d8e6ee', miguel: '#cfe6ff' }
// La Piña de Plata y la bota de oro, en pequeño: las llevan quien ganó la última copa de fútbol y quien más marcó
const svg = (x) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" stroke="#3a2205" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round">${x}</svg>`)}`
const COPA = svg('<path d="M6.5 5.5H3c0 4.200 1.800 6.500 5 6.800M17.500 5.500H21c0 4.200-1.800 6.500-5 6.800" fill="none" stroke-width="3.600"/><path d="M6.500 5.500H3c0 4.200 1.800 6.500 5 6.800M17.500 5.500H21c0 4.200-1.800 6.500-5 6.800" fill="none" stroke="#ffd23c"/><path d="M6 3.200h12v5.300c0 4-2.500 6.700-6 6.700s-6-2.700-6-6.700z" fill="#ffd23c"/><path d="M10.300 15h3.400l.5 3.200h2.300v3h-9v-3h2.300z" fill="#f0a21c"/><path d="M8.800 5.400v3.400c0 1.500.5 2.600 1.300 3.400" fill="none" stroke="#fff7d0"/>')
const BOTA = svg('<path d="M3 4.500c2 1 4.300 1 6.300 0 .6 3.400 2.400 5.600 5.400 6.600 3.500 1.100 6 2 6.300 5.200v1.200H3.600C2.400 13 2.200 8.700 3 4.500z" fill="#ffd23c"/><path d="M5 17.500v2.700M9.500 17.500v2.700M14 17.500v2.700M18.500 17.500v2.700" stroke-width="2.600"/><path d="M10.200 9.400l2-1.500M12.300 11.500l1.700-1.800" stroke="#fff7d0"/><path d="M5 7.500c-.2 2.300 0 4.300.4 6.300" fill="none" stroke="#fff7d0"/>')

const useGana = (name) => { const p = usePremios(); return p && name ? [p.copa === name && COPA, p.bota === name && BOTA].filter(Boolean) : [] }

// Cara redonda de alguien del grupo; con badge, su icono elegido va en una esquina. Quien no tenga muñeco sale con su icono.
// Sale con lo que lleve puesto de la tienda (look sirve para probar otra cosa sin comprarla).
export function Avatar({ name, emoji, size = 34, mood = 'idle', badge = false, look }) {
  const worn = useLook(name), gana = useGana(name), l = look || worn, src = faceSrc(name, mood, l || {}), broma = bromaDe(l)
  return (
    <span className="av" style={{ width: size, height: size, fontSize: size * 0.58, background: TONE[faceKey(name)] || '#f3e7d8' }} aria-hidden="true">
      {src ? <span className="av-in"><img src={src} alt="" draggable={false} /></span> : emoji}
      {marcoSrc(l?.marco) && <img className="av-mk" src={marcoSrc(l.marco)} alt="" draggable={false} />}
      {src && gorroSrc(l?.gorro) && <img className="av-gr" src={gorroSrc(l.gorro)} alt="" draggable={false} />}
      {src && broma && <img className="av-gr" src={bromaSrc(broma.item)} alt="" draggable={false} />}
      {src && badge && emoji && <i style={{ fontSize: Math.max(11, size * 0.36) }}>{emoji}</i>}
      {gana.map((x, i) => <img key={x} className="av-pr" src={x} alt="" draggable={false} style={{ '--p': `${Math.max(14, size * 0.44)}px`, '--i': i }} />)}
    </span>
  )
}
// El muñeco grande, sin recortar, con gorro y broma si los lleva. premio: con la copa y la bota, si son suyas
export function Muneco({ name, mood = 'happy', className = '', look, premio }) {
  const worn = useLook(name), gana = useGana(premio && name), l = look || worn, broma = bromaDe(l)
  return (
    <span className={`mn ${className}`}>
      <img src={faceSrc(name, mood, l || {})} alt="" draggable={false} />
      {l?.trono && <img className="mn-gr mn-tr" src={TRONO} alt="" draggable={false} />}
      {gorroSrc(l?.gorro) && <img className="mn-gr" src={gorroSrc(l.gorro)} alt="" draggable={false} />}
      {broma && <img className="mn-gr" src={bromaSrc(broma.item)} alt="" draggable={false} />}
      {gana.map((x) => <img key={x} className="mn-pr" src={x} alt="" draggable={false} />)}
    </span>
  )
}
// Título comprado en la tienda, junto al nombre
export function Mote({ name }) {
  return <Titulo k={useLook(name)?.titulo} />
}
export const Titulo = ({ k }) => (tituloDe(k) ? <small className={`mote ${k === 'magnate' ? 'lujo' : k === 't-mito' ? 'lujo mito' : ''}`}>{tituloDe(k)}</small> : null)
