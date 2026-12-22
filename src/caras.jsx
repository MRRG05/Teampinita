// Los muñecos del grupo en la app (los dibuja scripts/caras.mjs a partir de los de los juegos)
const FILES = import.meta.glob('./assets/caras/*.svg', { eager: true, query: '?url', import: 'default' })
const KEYS = ['mabel', 'cristina', 'antonio', 'claudia', 'esther', 'andrea', 'michel', 'camille', 'mario', 'paula', 'alvarito', 'carmen', 'pablo', 'miguel']
const plain = (s) => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()

// "Andrea Zapico" → andrea, "Cristi" → cristina; null si esa persona no tiene muñeco (p. ej. alguien añadido desde Admin)
export function faceKey(name) {
  const n = plain(name).split(' ')[0]
  return KEYS.find((k) => k === n) || (n.length >= 5 && KEYS.find((k) => k.startsWith(n))) || null
}
export const faceSrc = (name, mood = 'idle') => FILES[`./assets/caras/${faceKey(name)}-${mood}.svg`] || null
// "Michel y Camille" → ['Michel', 'Camille']
export const honorees = (txt) => (txt || '').split(/\s+y\s+|,/).map((s) => s.trim()).filter(Boolean)

const TONE = { mabel: '#ffd3d6', cristina: '#ffdcea', antonio: '#ffd9b0', claudia: '#ffe0cf', esther: '#d5e4ff', andrea: '#cdf1ec', michel: '#f1ddc6', camille: '#dbe3fb', mario: '#dfe9c8', paula: '#fff0b8', alvarito: '#ecd8f5', carmen: '#ffe3bd', pablo: '#d8e6ee', miguel: '#cfe6ff' }
// Cara redonda de alguien del grupo; con badge, su icono elegido va en una esquina. Quien no tenga muñeco sale con su icono.
export function Avatar({ name, emoji, size = 34, mood = 'idle', badge = false }) {
  const src = faceSrc(name, mood)
  return (
    <span className="av" style={{ width: size, height: size, fontSize: size * 0.58, background: TONE[faceKey(name)] || '#f3e7d8' }} aria-hidden="true">
      {src ? <span className="av-in"><img src={src} alt="" draggable={false} /></span> : emoji}
      {src && badge && emoji && <i style={{ fontSize: Math.max(11, size * 0.36) }}>{emoji}</i>}
    </span>
  )
}
