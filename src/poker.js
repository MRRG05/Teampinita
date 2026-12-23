// Póker: valor de las manos (la misma cuenta que pk_rank en la base de datos) y dibujo de las cartas.
// Carta = palo * 13 + número (0 = dos … 12 = as). Palos: picas, corazones, tréboles, diamantes.
const seguida = (r) => { for (let h = 12; h >= 3; h--) if ([0, 1, 2, 3, 4].every((i) => r.includes(h - i < 0 ? 12 : h - i))) return h; return -1 }
export function rango(cards) {
  const n = {}, palos = [[], [], [], []]
  cards.forEach((c) => { n[c % 13] = (n[c % 13] || 0) + 1; palos[(c / 13) | 0].push(c % 13) })
  const rs = Object.keys(n).map(Number).sort((a, b) => n[b] - n[a] || b - a), ns = rs.map((r) => n[r]), color = palos.find((p) => p.length >= 5)?.sort((a, b) => b - a)
  const val = (cat, k) => cat * 1e6 + [0, 1, 2, 3, 4].reduce((s, i) => s * 13 + (k[i] || 0), 0)
  if (color && seguida(color) >= 0) return 8e6 + seguida(color)
  if (ns[0] === 4) return val(7, [rs[0], Math.max(...rs.slice(1))])
  if (ns[0] === 3 && ns[1] >= 2) return val(6, [rs[0], Math.max(...rs.slice(1).filter((r) => n[r] >= 2))])
  if (color) return val(5, color)
  if (seguida(rs) >= 0) return val(4, [seguida(rs)])
  if (ns[0] === 3) return val(3, rs.slice(0, 3))
  if (ns[0] === 2 && ns[1] === 2) return val(2, [rs[0], rs[1], Math.max(...rs.slice(2))])
  return ns[0] === 2 ? val(1, rs.slice(0, 4)) : val(0, rs.slice(0, 5))
}

const UNO = ['dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'jota', 'reina', 'rey', 'as']
const VARIOS = ['doses', 'treses', 'cuatros', 'cincos', 'seises', 'sietes', 'ochos', 'nueves', 'dieces', 'jotas', 'reinas', 'reyes', 'ases']
// Cómo se llama lo que llevas; con solo tus dos cartas dice si es pareja o la carta más alta
export function nombreMano(cards) {
  if (cards.length < 5) { const [a, b] = cards.map((c) => c % 13); return a === b ? `Pareja de ${VARIOS[a]}` : `${UNO[Math.max(a, b)]} y ${UNO[Math.min(a, b)]}`.replace(/^./, (x) => x.toUpperCase()) }
  const r = rango(cards), cat = Math.floor(r / 1e6), k = []
  for (let v = r % 1e6, i = 4; i >= 0; i--) { k[i] = v % 13; v = Math.floor(v / 13) }
  return [`${UNO[k[0]] === 'as' ? 'As' : UNO[k[0]].replace(/^./, (x) => x.toUpperCase())} de carta alta`, `Pareja de ${VARIOS[k[0]]}`, `Doble pareja: ${VARIOS[k[0]]} y ${VARIOS[k[1]]}`, `Trío de ${VARIOS[k[0]]}`, `Escalera hasta ${UNO[k[0]]}`, `Color con ${UNO[k[0]]}`, `Full: ${VARIOS[k[0]]} y ${VARIOS[k[1]]}`, `Póker de ${VARIOS[k[0]]}`, r % 1e6 === 12 ? '¡Escalera real!' : `Escalera de color hasta ${UNO[r % 1e6]}`][cat]
}

export const MANOS = [
  ['Escalera de color', 'Cinco seguidas del mismo palo', [21, 20, 19, 18, 17]],
  ['Póker', 'Cuatro iguales', [11, 24, 37, 50, 5]],
  ['Full', 'Un trío y una pareja', [9, 22, 35, 19, 45]],
  ['Color', 'Cinco del mismo palo', [51, 48, 46, 42, 40]],
  ['Escalera', 'Cinco seguidas', [8, 20, 32, 44, 17]],
  ['Trío', 'Tres iguales', [6, 19, 32, 50, 1]],
  ['Doble pareja', 'Dos parejas', [12, 25, 29, 42, 7]],
  ['Pareja', 'Dos iguales', [10, 23, 46, 31, 2]],
  ['Carta alta', 'Nada de nada: vale la mayor', [12, 22, 32, 43, 1]],
]

// Los dibujos van como imagen para que el modo oscuro forzado de algunos móviles no los cambie de color
const uri = (s) => `data:image/svg+xml,${encodeURIComponent(s)}`
const PALO = [
  '<path d="M50 6C62 26 88 40 88 62c0 14-10 22-21 22-6 0-10-2-13-6 1 8 4 13 9 16H37c5-3 8-8 9-16-3 4-7 6-13 6-11 0-21-8-21-22C12 40 38 26 50 6Z"/>',
  '<path d="M50 92C40 76 8 58 8 32 8 18 18 9 30 9c9 0 16 5 20 13C54 14 61 9 70 9c12 0 22 9 22 23 0 26-32 44-42 60Z"/>',
  '<path d="M50 6c12 0 20 9 20 20 0 5-2 10-5 13 2-1 5-1 7-1 11 0 20 8 20 20s-9 20-20 20c-8 0-14-4-18-10 1 12 4 20 11 26H35c7-6 10-14 11-26-4 6-10 10-18 10C17 78 8 70 8 58s9-20 20-20c2 0 5 0 7 1-3-3-5-8-5-13C30 15 38 6 50 6Z"/>',
  '<path d="M50 4 86 50 50 96 14 50Z"/>',
]
const TINTA = ['#1d1a26', '#cf1f38', '#1d1a26', '#cf1f38'], CIFRA = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A']
const memo = {}
export const cartaSrc = (c) => (memo[c] ||= uri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 140"><rect x="1.5" y="1.5" width="97" height="137" rx="13" fill="#fffdf7" stroke="#cdbfa8" stroke-width="2"/><text x="${c % 13 === 8 ? 31 : 27}" y="49" text-anchor="middle" font-family="Georgia,'Times New Roman',serif" font-weight="700" font-size="${c % 13 === 8 ? 45 : 50}" letter-spacing="${c % 13 === 8 ? -5 : 0}" fill="${TINTA[(c / 13) | 0]}">${CIFRA[c % 13]}</text><g fill="${TINTA[(c / 13) | 0]}"><g transform="translate(66 14) scale(.24)">${PALO[(c / 13) | 0]}</g><g transform="translate(20 61) scale(.66)">${PALO[(c / 13) | 0]}</g></g></svg>`))
export const DORSO = uri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 140"><defs><pattern id="p" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="14" height="14" fill="#b3172e"/><rect width="7" height="14" fill="#c62840"/></pattern></defs><rect x="1.5" y="1.5" width="97" height="137" rx="13" fill="#fffdf7" stroke="#cdbfa8" stroke-width="2"/><rect x="9" y="9" width="82" height="122" rx="8" fill="url(#p)"/><circle cx="50" cy="70" r="27" fill="#ffd45a" stroke="#a96c00" stroke-width="3"/><path d="M50 60c-3-7-10-9-14-8 5 1 8 4 9 8-4-3-9-2-11 1 5-1 10 1 12 4h8c2-3 7-5 12-4-2-3-7-4-11-1 1-4 4-7 9-8-4-1-11 1-14 8Z" fill="#1f8a45"/><ellipse cx="50" cy="77" rx="10.5" ry="13" fill="#f08a1c" stroke="#a85a00" stroke-width="2"/><path d="m42 71 14 13M58 71 44 84" stroke="#a85a00" stroke-width="1.8"/></svg>`)

export const GESTOS = ['😎', '🤣', '😱', '😭', '🤥', '🍍', '¡Farol!', '¡Vamos!', 'Me lo huelo', 'Qué lento…', 'Suerte tienes', 'Buena mano']
export const HECHO = { sb: 'Ciega', bb: 'Ciega', fold: 'No va', check: 'Pasa', call: 'Iguala', bet: 'Apuesta', raise: 'Sube', allin: '¡Todo!' }

// Las cinco cartas que forman la mejor mano, para resaltarlas
export function cinco(cards) {
  const r = rango(cards)
  for (let i = 0; i < cards.length; i++) for (let j = i + 1; j < cards.length; j++) { const x = cards.filter((_, k) => k !== i && k !== j); if (x.length === 5 && rango(x) === r) return x }
  return cards
}
