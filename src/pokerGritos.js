// Lo que se puede decir en la mesa de póker. Todo viaja como un texto corto (poker_say, 30 letras como mucho), así que quien no haya actualizado la app lo ve escrito, sin más
import { synth } from './games/sfx'

const uri = (s) => `data:image/svg+xml,${encodeURIComponent(s)}`
const emo = (e) => uri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text x="50" y="80" text-anchor="middle" font-size="82">${e}</text></svg>`)
// Un lobo aullándole a la luna
const LOBO = uri('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><defs><clipPath id="c"><circle cx="60" cy="60" r="55"/></clipPath></defs><circle cx="60" cy="60" r="56" fill="#ffe9a8" stroke="#e5b13a" stroke-width="4"/><circle cx="28" cy="34" r="8" fill="#f3d27a"/><circle cx="18" cy="60" r="5" fill="#f3d27a"/><circle cx="104" cy="66" r="6" fill="#f3d27a"/><g clip-path="url(#c)"><g transform="translate(1 14) scale(.9)"><path d="M14 124c2-14 6-22 12-30l-6-1c4-8 8-13 14-18l-6-3c6-7 11-10 15-15L25 42c10-3 20-3 29 1 6-3 10-6 14-11L83 10c5-3 11 0 11 6l-1 6-13 27 24-19c4 3 4 7 1 11L87 66c-5 6-7 12-6 19l5 4-5 3c1 12 5 22 11 32Z" fill="#59627e" stroke="#1b1e2b" stroke-width="4.500" stroke-linejoin="round"/><path d="M80 49 66 58c4 4 9 5 14 4l24-32Z" fill="#a3202f" stroke="#1b1e2b" stroke-width="3" stroke-linejoin="round"/><path d="M85 41l5-1 1 5ZM92 39l3-4-6 1Z" fill="#fff"/><path d="M83 10c5-3 11 0 11 6l-2 3c-5 0-9-3-9-9Z" fill="#1b1e2b"/><path d="M62 45q6 1 9-5" fill="none" stroke="#1b1e2b" stroke-width="4" stroke-linecap="round"/><path d="M34 45c6 0 11 2 15 6" fill="none" stroke="#d99a86" stroke-width="4" stroke-linecap="round"/><path d="M62 74c-6 12-7 26-4 44M72 80c-3 12-1 24 3 36M48 72c-8 12-12 26-12 44" fill="none" stroke="#8c96b4" stroke-width="4" stroke-linecap="round"/></g></g></svg>')

// Cada lobo aúlla un poco más agudo que el anterior
const aullido = (n = 1) => { const k = 2 ** (((n - 1) % 5) * 2.5 / 12), v = 0.13; [[1, v], [2, v / 4]].forEach(([a, w]) => { synth.tone(290 * k * a, 0.42, 'triangle', w, 610 * k * a); synth.tone(610 * k * a, 0.95, 'triangle', w, 570 * k * a, 0.36); synth.tone(570 * k * a, 0.7, 'triangle', w * 0.7, 300 * k * a, 1.2) }) }
const palmas = (n = 1) => { for (let i = 0; i < 5 + Math.min(n, 5); i++) synth.noise(0.05, 0.3, 3200, 900, i * 0.13 + (i % 2) * 0.03) }
const copas = (n = 1) => { for (let j = 0; j < Math.min(n, 4); j++) [2093, 2637, 3136].forEach((f, i) => synth.tone(f, 0.7, 'sine', 0.06, null, j * 0.22 + i * 0.05)) }
const uy = (n = 1) => { [392, 440, 494].slice(0, Math.max(1, Math.min(n, 3))).forEach((f) => synth.tone(f, 0.75, 'triangle', 0.09, f * 0.55)) }

// Gritos a los que se puede sumar el resto. junta: lo que sale en grande cuando ya son varios
export const GRITOS = {
  '¡AUUUUUH!': { n: '¡Auuuuuh!', src: LOBO, son: aullido, cls: 'luna', junta: (k, todos) => (todos ? '¡TODA LA MANADA!' : `¡Manada de ${k}!`) },
  '¡OLÉÉÉÉ!': { n: '¡Olé!', src: emo('💃'), son: palmas, cls: 'gala', junta: (k) => `¡${Array(Math.min(k, 4)).fill('Olé').join(', ').replace(/, O/g, ', o')}!` },
  '¡SALUUUD!': { n: '¡Salud!', src: emo('🥂'), son: copas, cls: 'mano', junta: (k, todos) => (todos ? '¡Salud, Team Piñita!' : `¡Brindis de ${k}!`) },
  '¡UUUUUY!': { n: '¡Uuuuy!', src: emo('🫣'), son: uy, cls: 'farol', junta: (k) => `¡U${'u'.repeat(Math.min(2 + k, 9))}y!` },
}
export const CARAS = ['😎', '🤣', '😱', '😭', '🤥', '🍍', '🔥', '🤑', '😴', '🤡', '👏', '👀', '🥶', '💀', '🤬', '🙏', '😏', '🐔']
export const FRASES = ['¡Farol!', '¡Vamos!', 'Me lo huelo', 'Qué lento…', 'Suerte tienes', 'Buena mano', '¡Tongo!', 'Ni de broma', '¡Toma ya!', 'Paga y calla', 'Me duele', 'La última y me voy']
export const caraSrc = emo

// A una persona en concreto: el nombre va detrás, y así le sale señalado en su móvil
export const DIRIGIDAS = ['Te tengo calado', 'Voy a por ti', 'Enséñalas', 'Gracias por el bote', 'Va por ti', 'Sin rencores']
export const para = (frase, nombre) => `${frase}, ${nombre}`.slice(0, 30)
export const aQuien = (txt, nombre) => DIRIGIDAS.find((f) => txt === para(f, nombre))
