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
export const paloSrc = (p) => (memo[`p${p}`] ||= uri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><g fill="${TINTA[p]}" stroke="#fff" stroke-width="7" paint-order="stroke">${PALO[p]}</g></svg>`))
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
export const TIROS = {
  tomate: { n: 'Tomate', src: emo('🍅'), mancha: salpica('#e0301e', '#8f1409') },
  nieve: { n: 'Bola de nieve', src: BOLA, mancha: salpica('#f4faff', '#a9cbe2') },
  carbon: { n: 'Carbón', src: CARBON, mancha: salpica('#2a2630', '#0d0b10') },
  pina: { n: 'Piña', src: emo('🍍'), rebota: true },
  beso: { n: 'Beso', src: emo('😘'), mancha: emo('💋'), suave: true },
  brindis: { n: 'Brindis', src: emo('🥂'), suave: true, rebota: true },
}

// Fichas para elegir con cuánto sentarse, según lo que pida la mesa
export const montos = (desde, hasta) => { const l = [20, 50, 100, 200, 300, 400, 500].filter((n) => n >= desde && n <= hasta); return l.length > 4 ? [l[0], l[2], l[3], l.at(-1)] : l }

// Logos de las mesas que tienen el suyo, por su número: el jamón, en su jamonero
export const JAMON = uri('<svg xmlns="http://www.w3.org/2000/svg" viewBox="8 0 192 154"><defs><linearGradient id="a" x1="0" y1="0" x2=".25" y2="1"><stop offset="0" stop-color="#e09a45"/><stop offset=".5" stop-color="#b8661f"/><stop offset="1" stop-color="#6e3109"/></linearGradient><linearGradient id="b" x1="0" y1="0" x2=".5" y2="1"><stop offset="0" stop-color="#d8343c"/><stop offset="1" stop-color="#8e0f22"/></linearGradient><linearGradient id="c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d99a52"/><stop offset="1" stop-color="#8f5320"/></linearGradient></defs><g stroke="#3b1a06" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><path d="M146 134 151 58h12l5 76Z" fill="url(#c)"/><path d="M56 134 62 108h20l6 26Z" fill="url(#c)"/><rect x="14" y="133" width="172" height="17" rx="7" fill="url(#c)"/><path d="M170 24C158 32 146 37 132 37 112 36 98 27 76 28 40 30 12 54 13 84c1 26 26 40 54 37 34-4 52-24 72-45 14-14 26-22 41-34Z" fill="url(#a)"/><path d="M168 25c4-7 9-12 15-16 7-3 13-3 13 1 0 3-3 5-6 6 4 0 7 2 5 6-3 7-9 14-16 21-5-4-10-10-11-18Z" fill="#1d181b"/><path d="M35 61C48 44 76 38 100 44c10 3 19 7 25 13-9 18-28 38-54 45-20 5-38-2-42-16-2-9 0-17 6-25Z" fill="#fbe6bd" stroke-width="2.4"/></g><path d="M42 64c12-13 35-18 56-13 8 2 14 4 18 7-9 15-25 30-47 36-16 4-30 0-33-10-2-7 1-14 6-20Z" fill="url(#b)"/><g fill="none" stroke="#ffd9cf" stroke-linecap="round"><path d="M47 72c14-9 30-12 48-9M45 82c10-5 19-7 27-7M58 89c13-3 25-10 35-20" stroke-width="2.6" opacity=".85"/><path d="M62 60c8-3 17-4 25-3M80 82c5-3 9-6 12-9" stroke-width="1.8" opacity=".75"/></g><ellipse cx="55" cy="77" rx="5.5" ry="4.5" fill="#fff3dc" stroke="#c98a6a" stroke-width="1.6"/><path d="M22 76c3-16 16-29 34-34M140 45c9-2 17-6 25-12" fill="none" stroke="#ffd79a" stroke-width="4" stroke-linecap="round" opacity=".7"/><path d="M185 16c-5 3-9 7-12 12" fill="none" stroke="#6a6066" stroke-width="2.6" stroke-linecap="round"/><g fill="none" stroke-linecap="round"><path d="M149 36 160 60" stroke="#2c2f36" stroke-width="9"/><path d="M149 36 160 60" stroke="#c9ced8" stroke-width="5"/></g><circle cx="161" cy="62" r="5" fill="#ffd45a" stroke="#3b1a06" stroke-width="2.4"/></svg>')
export const LOGOS = { 4: JAMON }

// La baraja del crupier: crema con filete dorado, números rectos y el dorso negro y oro
const TINTA2 = ['#14192b', '#b3122b', '#14192b', '#b3122b']
export const cartaFina = (c) => (memo[`f${c}`] ||= uri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 140"><rect x="1.5" y="1.5" width="97" height="137" rx="13" fill="#fff4d9" stroke="#8a6a24" stroke-width="2"/><rect x="6.500" y="6.500" width="87" height="127" rx="9" fill="none" stroke="#d3a33a" stroke-width="2.200"/><text x="33" y="52" text-anchor="middle" font-family="'Arial Narrow','Roboto Condensed',Arial,sans-serif" font-weight="800" font-size="${c % 13 === 8 ? 43 : 48}" letter-spacing="${c % 13 === 8 ? -4 : 0}" fill="${TINTA2[(c / 13) | 0]}">${CIFRA[c % 13]}</text><g fill="${TINTA2[(c / 13) | 0]}"><g transform="translate(62 18) scale(.24)">${PALO[(c / 13) | 0]}</g><g transform="translate(21 62) scale(.6)">${PALO[(c / 13) | 0]}</g></g></svg>`))
export const DORSO_FINO = uri('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 140"><defs><pattern id="q" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="16" height="16" fill="#17131d"/><path d="M0 0h16M0 0v16" stroke="#8a6a24" stroke-width="2.400"/></pattern></defs><rect x="1.500" y="1.500" width="97" height="137" rx="13" fill="#fff4d9" stroke="#8a6a24" stroke-width="2"/><rect x="8" y="8" width="84" height="124" rx="8" fill="url(#q)" stroke="#d3a33a" stroke-width="2.400"/><circle cx="50" cy="70" r="26" fill="#17131d" stroke="#ffd45a" stroke-width="3.400"/><path d="M50 60c-3-7-10-9-14-8 5 1 8 4 9 8-4-3-9-2-11 1 5-1 10 1 12 4h8c2-3 7-5 12-4-2-3-7-4-11-1 1-4 4-7 9-8-4-1-11 1-14 8Z" fill="#ffd45a"/><ellipse cx="50" cy="77" rx="10.500" ry="13" fill="#ffd45a"/><path d="m42 71 14 13M58 71 44 84" stroke="#17131d" stroke-width="2"/></svg>')
