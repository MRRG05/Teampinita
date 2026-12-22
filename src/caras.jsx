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
