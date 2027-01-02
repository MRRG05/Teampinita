import { useEffect, useSyncExternalStore } from 'react'
import { cartaGran, dibujaCarta, dibujaDorso, dorsoGran, paloSuelto } from './cartas'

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
const memo = {}
export const paloSrc = (p) => (memo[`p${p}`] ||= uri(paloSuelto(p)))
// Las barajas: 'royal', 'dorada' y 'gran' (la de la Gran Mesa) son de la casa; las de la tienda se descargan aparte y, hasta que llegan, se juega con la de la mesa
const casa = { royal: [(c) => dibujaCarta(c), () => dibujaDorso()], dorada: [(c) => dibujaCarta(c, true), () => dibujaDorso(true)], gran: [cartaGran, dorsoGran] }
const oyen = new Set()
let tienda, pide
export const cargaBarajas = () => (pide ||= import('./barajas').then((m) => { tienda = m.BARAJAS; oyen.forEach((f) => f()) }, () => { pide = null }))
const oye = (f) => { oyen.add(f); return () => oyen.delete(f) }
// Qué baraja se ve: la suya si tiene una puesta y ya ha llegado; si no, la de la mesa
export function useBaraja(suya, mesa = 'royal') {
  const hay = useSyncExternalStore(oye, () => tienda)
  useEffect(() => { if (suya) cargaBarajas() }, [suya])
  return hay?.[suya] ? suya : mesa
}
const baraja = (b) => casa[b] || tienda[b]
export const cartaSrc = (c, b = 'royal') => (memo[`${b}${c}${baraja(b)[2]?.(c) || ''}`] ||= uri(baraja(b)[0](c)))
export const dorsoSrc = (b = 'royal') => (memo[`${b}d`] ||= uri(baraja(b)[1]()))

export const HECHO = { sb: 'Ciega', bb: 'Ciega', fold: 'No va', check: 'Pasa', call: 'Iguala', bet: 'Apuesta', raise: 'Sube', allin: '¡Todo!' }

// Las cinco cartas que forman la mejor mano, para resaltarlas
export function cinco(cards) {
  const r = rango(cards)
  for (let i = 0; i < cards.length; i++) for (let j = i + 1; j < cards.length; j++) { const x = cards.filter((_, k) => k !== i && k !== j); if (x.length === 5 && rango(x) === r) return x }
  return cards
}

// Cuánto le toca ganar a cada uno (en %) con las cartas ya boca arriba y sin nadie que pueda apostar. Con pocas cartas por salir
// se cuentan todas las posibilidades; si son muchas, unas cuantas al azar. Los empates se reparten.
export function probabilidades(manos, mesa) {
  const vistas = new Set([...manos.flat(), ...mesa]), libres = Array.from({ length: 52 }, (_, i) => i).filter((c) => !vistas.has(c)), falta = 5 - mesa.length, g = manos.map(() => 0)
  const cuenta = (b) => { const r = manos.map((m) => rango([...m, ...b])), top = Math.max(...r), n = r.filter((x) => x === top).length; r.forEach((x, i) => { if (x === top) g[i] += 1 / n }) }
  let total = 0
  if (!falta) { cuenta(mesa); total = 1 } else if (falta === 1) libres.forEach((c) => { cuenta([...mesa, c]); total++ })
  else for (const k = Math.max(150, Math.round(2400 / manos.length)); total < k; total++) {
    for (let i = 0; i < falta; i++) { const j = i + Math.floor(Math.random() * (libres.length - i));[libres[i], libres[j]] = [libres[j], libres[i]] }
    cuenta([...mesa, ...libres.slice(0, falta)])
  }
  return g.map((x) => Math.round((100 * x) / total))
}

// Un farol: con las cartas que enseña no llevaba ni una pareja
export const esFarol = (cards, board) => board.length >= 3 && rango([...cards, ...board]) < 1e6

// Lo que se le puede tirar a alguien de la mesa: lo que vuela y la mancha que deja
const emo = (e) => uri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text x="50" y="80" text-anchor="middle" font-size="82">${e}</text></svg>`)
const BOLA = uri('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="38" fill="#f4faff" stroke="#9fc3dd" stroke-width="4"/><path d="M24 62c12 16 38 18 52 2-4 16-14 23-26 23S28 78 24 62Z" fill="#c9e1f1"/><circle cx="38" cy="36" r="6" fill="#fff"/></svg>')
const CARBON = uri('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path d="M20 58 32 26 60 16 84 38 80 70 52 86 26 80Z" fill="#26222b" stroke="#0d0b10" stroke-width="4" stroke-linejoin="round"/><path d="M32 26 48 44 84 38M48 44 42 82M48 44 20 58" fill="none" stroke="#57505f" stroke-width="4" stroke-linejoin="round"/></svg>')
const salpica = (c, borde) => uri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><path d="M60 22c6 0 5-14 12-13s2 15 9 18 16-8 20-2-9 12-6 19 18 5 17 13-15 4-18 11 9 15 3 20-13-8-20-4-3 18-11 19-6-14-13-16-13 10-19 5 6-13 3-20-17-3-18-11 14-6 17-13S26 32 32 27s12 8 18 5 4-10 10-10Z" fill="${c}" stroke="${borde}" stroke-width="3"/><circle cx="14" cy="28" r="5" fill="${c}"/><circle cx="106" cy="92" r="6" fill="${c}"/><circle cx="24" cy="104" r="4" fill="${c}"/><ellipse cx="50" cy="46" rx="9" ry="5" fill="#fff" opacity=".45" transform="rotate(-25 50 46)"/></svg>`)
const CHANCLA = uri('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path d="M50 4c17 0 25 14 24 32-1 13-6 20-5 32 1 15-5 28-19 28S30 83 31 68c1-12-4-19-5-32C25 18 33 4 50 4Z" fill="#2f9ad1" stroke="#123c5a" stroke-width="4"/><path d="M50 13c12 0 17 10 16 23-1 12-6 20-5 32 1 11-3 19-11 19s-12-8-11-19c1-12-4-20-5-32-1-13 4-23 16-23Z" fill="#7fd0f2"/><path d="M50 26C38 34 32 42 30 56M50 26c12 8 18 16 20 30" fill="none" stroke="#e0301e" stroke-width="8" stroke-linecap="round"/><circle cx="50" cy="25" r="5" fill="#8f1409"/></svg>')
const HUEVO = uri('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><path d="M58 16c14-3 20 8 31 13 14 6 21 17 16 31-3 9 4 17-3 27-8 11-19 6-29 12-12 8-25 6-32-5-5-8-16-8-21-19-6-13 3-22 6-33 4-14 17-23 32-26Z" fill="#fff" stroke="#d8d2c0" stroke-width="3"/><circle cx="62" cy="58" r="20" fill="#ffb51f" stroke="#e08a00" stroke-width="3"/><ellipse cx="55" cy="50" rx="7" ry="4" fill="#fff" opacity=".7" transform="rotate(-30 55 50)"/></svg>')
export const TIROS = {
  tomate: { n: 'Tomate', src: emo('🍅'), mancha: salpica('#e0301e', '#8f1409') },
  nieve: { n: 'Bola de nieve', src: BOLA, mancha: salpica('#f4faff', '#a9cbe2') },
  carbon: { n: 'Carbón', src: CARBON, mancha: salpica('#2a2630', '#0d0b10') },
  pina: { n: 'Piña', src: emo('🍍'), rebota: true },
  beso: { n: 'Beso', src: emo('😘'), mancha: emo('💋'), suave: true },
  brindis: { n: 'Brindis', src: emo('🥂'), suave: true, rebota: true },
  chancla: { n: 'Chancla', src: CHANCLA, rebota: true },
  huevo: { n: 'Huevo', src: emo('🥚'), mancha: HUEVO },
  tarta: { n: 'Tartazo', src: emo('🎂'), mancha: salpica('#fff3dc', '#e0a7b4') },
  gallina: { n: 'Gallina', src: emo('🐔'), rebota: true },
  billetes: { n: 'Billetes', src: emo('💸'), suave: true, rebota: true },
  abrazo: { n: 'Abrazo', src: emo('🤗'), mancha: emo('💛'), suave: true },
}

// Fichas para elegir con cuánto sentarse, según lo que pida la mesa
export const montos = (desde, hasta) => { const l = [20, 50, 100, 200, 300, 400, 500].filter((n) => n >= desde && n <= hasta); return l.length > 4 ? [l[0], l[2], l[3], l.at(-1)] : l }
