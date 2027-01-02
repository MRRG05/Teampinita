// Las piezas del ajedrez, como imagen (data URI) por lo mismo que en tiendaArt.js. El rey lleva la piña de corona.
const cache = {}
const LADO = { w: ['#fffdf4', '#f3dfb4', '#c99a4e', '#5b3513'], b: ['#8a3a52', '#4d1629', '#24060f', '#14030a'] }
const PIE = '<path d="M24 91 Q23 83 31 81 H69 Q77 83 76 91Z"/>'
const F = {
  p: '<path d="M43 45 H57 Q58 64 69 81 H31 Q42 64 43 45Z"/><circle cx="50" cy="32" r="14"/><path d="M36 48 Q50 41 64 48 L61 53 H39Z"/>',
  r: '<path d="M36 44 H64 L68 81 H32Z"/><path d="M28 18 H39 V26 H45 V18 H55 V26 H61 V18 H72 V37 L64 46 H36 L28 37Z"/>',
  n: '<path d="M32 81 C32 62 49 58 49 47 C44 52 39 51 34 56 C28 61 20 55 23 48 L32 33 C34 25 40 21 45 19 L46 9 L55 18 C73 24 78 48 71 81Z"/>',
  b: '<path d="M43 56 H57 Q59 69 69 81 H31 Q41 69 43 56Z"/><path d="M50 16 C69 30 68 47 58 55 H42 C32 47 31 30 50 16Z"/><circle cx="50" cy="13" r="6"/><path d="M35 54 H65 L61 60 H39Z"/>',
  q: '<path d="M37 56 H63 Q61 70 70 81 H30 Q39 70 37 56Z"/><path d="M20 27 L33 58 H67 L80 27 L64 42 L62 18 L50 40 L38 18 L36 42Z"/><circle cx="19" cy="25" r="5.500"/><circle cx="81" cy="25" r="5.500"/><circle cx="38" cy="16" r="5.500"/><circle cx="62" cy="16" r="5.500"/>',
  k: '<path d="M37 58 H63 Q61 70 70 81 H30 Q39 70 37 58Z"/><path d="M34 60 C16 48 22 28 38 31 Q47 33 50 41 Q53 33 62 31 C78 28 84 48 66 60Z"/>',
}
// Lo que va encima, sin el degradado: brillos, crines, y la piña del rey
const X = {
  p: (o) => `<path d="M41 29 Q43 23 49 22" ${o}/>`,
  r: (o) => `<path d="M37 50 H63 M34 74 H66" ${o}/>`,
  n: (o, l) => `<circle cx="42" cy="33" r="3.200" fill="${l[3]}"/><path d="M57 25 C68 34 69 52 64 72" ${o}/><path d="M28 51 L31 49" ${o}/>`,
  b: (o) => `<path d="M53 26 L46 40 M50 74 V66" ${o}/>`,
  q: (o) => `<path d="M36 51 H64 M35 74 H65" ${o}/>`,
  k: (o) => `<path d="M32 51 Q30 40 39 38 M68 51 Q70 40 61 38 M35 74 H65" ${o}/><path d="M50 15 C44 14 41 9 42 3 L47 7 L50 0 L53 7 L58 3 C59 9 56 14 50 15Z" fill="#2f9a4f" stroke="#124d23" stroke-width="2" stroke-linejoin="round"/><ellipse cx="50" cy="25" rx="10" ry="12" fill="#ffc52e" stroke="#7d4f00" stroke-width="2.500"/><path d="M43 20 L55 34 M45 33 L57 20 M41 27 L49 36" stroke="#b97a06" stroke-width="1.600"/>`,
}

// ---------- Los juegos de piezas de la tienda ----------
// Navideñas: con su propia silueta, pero cada una hace pensar en la que es
const NAVI = {
  p: '<path d="M42 56 H58 Q59 70 69 81 H31 Q41 70 42 56Z"/><circle cx="50" cy="40" r="19"/>',
  r: '<path d="M33 40 H67 L69 81 H31Z"/><path d="M27 27 H73 V42 H27Z"/>',
  n: F.n,
  b: '<path d="M44 66 H56 V81 H44Z"/><path d="M50 8 L64 30 H58 L70 49 H63 L76 69 H24 L37 49 H30 L42 30 H36Z"/>',
  q: '<path d="M41 60 H59 Q60 72 70 81 H30 Q40 72 41 60Z"/><path d="M50 5 L59 26 L82 28 L64 43 L70 66 L50 53 L30 66 L36 43 L18 28 L41 26Z"/>',
  k: '<path d="M35 62 H65 Q63 72 72 81 H28 Q37 72 35 62Z"/><path d="M29 42 Q28 74 50 76 Q72 74 71 42Z"/>',
}
const O = (c, w = 2.4) => `stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`
const NAVI_X = {
  p: (a, t) => `<path d="M32 38 Q50 47 68 38 M33 47 Q50 56 67 47" fill="none" stroke="${a}" stroke-width="4"/><rect x="44" y="14" width="12" height="9" rx="2.500" fill="#ffd45a" ${O(t)}/><path d="M42 30 Q44 27 48 26" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".8"/>`,
  r: (a, t) => `<path d="M35 52 H66 M35 63 H67 M34 73 H68 M47 42 V52 M57 52 V63 M44 63 V73" fill="none" stroke="${a}" stroke-width="2.600"/><path d="M24 30 Q22 18 34 20 Q38 9 50 14 Q62 8 67 19 Q79 18 76 30 Q71 37 66 31 Q60 39 53 32 Q46 39 40 32 Q32 38 24 30Z" fill="#fff" ${O(t)}/>`,
  n: (a, t) => `<path d="M52 20 C60 14 62 6 60 -2 M59 11 C66 11 71 7 73 1 M47 14 C46 7 42 3 37 1" fill="none" stroke="${t}" stroke-width="7" stroke-linecap="round"/><path d="M52 20 C60 14 62 6 60 -2 M59 11 C66 11 71 7 73 1 M47 14 C46 7 42 3 37 1" fill="none" stroke="#d39a55" stroke-width="3.400" stroke-linecap="round"/><circle cx="44" cy="34" r="3.200" fill="${t}"/><circle cx="26" cy="49" r="6.500" fill="#ff2f3f" ${O(t, 2)}/><path d="M47 62 Q60 68 72 62 L72 71 Q59 77 44 70Z" fill="${a}" ${O(t, 2)}/>`,
  b: (a, t) => `<g fill="${a}"><circle cx="50" cy="28" r="3.600"/><circle cx="43" cy="44" r="3.600"/><circle cx="58" cy="46" r="3.600"/><circle cx="37" cy="62" r="3.600"/><circle cx="51" cy="60" r="3.600"/><circle cx="65" cy="63" r="3.600"/></g><path d="M50 -2 L53 6 L61 6 L55 11 L57 19 L50 14 L43 19 L45 11 L39 6 L47 6Z" fill="#ffd45a" ${O(t, 2)}/>`,
  q: (a, t) => `<path d="M50 16 L55 30 L70 32 L58 41 L62 55 L50 47 L38 55 L42 41 L30 32 L45 30Z" fill="${a}" opacity=".9"/><circle cx="50" cy="37" r="4" fill="#fff"/>`,
  k: (a, t, l) => `<path d="M36 44 Q36 56 50 57 Q64 56 64 44Z" fill="#ffd9b8"/><circle cx="43" cy="47" r="2.600" fill="${t}"/><circle cx="57" cy="47" r="2.600" fill="${t}"/><circle cx="50" cy="52" r="3" fill="#ff8f7a"/><path d="M50 57 Q42 52 35 60 Q44 65 50 60 Q56 65 65 60 Q58 52 50 57Z" fill="${l}" ${O(t, 1.8)}/><path d="M29 38 C30 14 46 2 74 12 C68 18 70 26 71 38Z" fill="#e02a3c" ${O(t)}/><rect x="25" y="33" width="50" height="11" rx="5.500" fill="#fff" ${O(t)}/><circle cx="75" cy="14" r="6.500" fill="#fff" ${O(t)}/>`,
}
const deg = (l, dir = 'x1="0" x2="1"') => `<defs><linearGradient id="g" ${dir}>${l.map((c, i) => `<stop offset="${(i / (l.length - 1)).toFixed(2)}" stop-color="${c}"/>`).join('')}</linearGradient></defs>`
const JUEGOS = {
  navidad: (k, w) => { const t = w ? '#6b2a12' : '#04140c', a = w ? '#d3283f' : '#ffcf4a'; return `${deg(w ? ['#ffffff', '#f7efe2', '#d9c3a0'] : ['#2f8a55', '#12502f', '#062615'])}<g fill="url(#g)" ${O(t, 3.4)}>${NAVI[k]}${PIE}</g>${NAVI_X[k](a, t, w ? '#ffffff' : '#cfd8d2')}` },
  // Tubos de luz: un trazo ancho y flojo hace de resplandor, sin filtros, que en el móvil cuestan
  neon: (k, w) => { const c = w ? ['#0c3a52', '#19d3ff', '#e6fbff'] : ['#3d0a33', '#ff2fa8', '#ffe1f3'], g = `${F[k]}${PIE}`; return `<g fill="none" ${O(c[1], 11)} opacity=".28">${g}</g><g fill="${c[0]}" ${O(c[1], 5.5)}>${g}</g><g fill="none" ${O(c[2], 1.8)}>${g}</g>${k === 'k' ? `<path d="M50 15 C44 14 41 9 42 3 L47 7 L50 0 L53 7 L58 3 C59 9 56 14 50 15Z M50 14 a9 11 0 1 0 .1 0" fill="${c[0]}" ${O('#ffe14a', 3)}/>` : k === 'n' ? `<circle cx="42" cy="33" r="3.500" fill="${c[2]}"/>` : ''}` },
  // Oro macizo contra obsidiana, con una piedra en cada una
  oro: (k, w) => {
    const l = w ? ['#fff8cf', '#ffd55e', '#d08d14', '#ffe38a'] : ['#6b6877', '#24212c', '#08070b', '#3a3645'], t = w ? '#6b3f00' : '#d9a637', o = `fill="none" ${O(w ? '#fffbe2' : '#f3cf6b', 2.6)}`
    const [x, y, r] = { p: [50, 32, 5], r: [50, 58, 5.5], n: [57, 62, 5], b: [50, 41, 6], q: [50, 53, 5.5], k: [50, 68, 5] }[k]
    return `${deg(l)}<g fill="url(#g)" ${O(t, 3.6)}>${F[k]}${PIE}</g>${X[k](o, [0, 0, 0, w ? '#6b3f00' : '#ffd45a'])}<path d="M28 86 H72" ${o} opacity=".7"/><path d="M${x} ${y - r} L${x + r} ${y} L${x} ${y + r} L${x - r} ${y}Z" fill="${w ? '#e0203c' : '#25d0a0'}" ${O(w ? '#7a0c1e' : '#eafff8', 1.6)}/>`
  },
  // Las de siempre, con tu cara en el rey y en los peones: aquí va solo el cuerpo y la cara la pone Pieza (Ajedrez.jsx)
  careto: (k, w) => {
    const l = LADO[w ? 'w' : 'b'], o = `fill="none" ${O(w ? '#b98a45' : '#d99a5a', 3)}`, base = (d) => `${deg(l.slice(0, 3))}<g fill="url(#g)" ${O(l[3], 3.6)}>${d}${PIE}</g>`
    if (k === 'p') return `${base('<path d="M41 56 H59 Q60 70 69 81 H31 Q40 70 41 56Z"/>')}<circle cx="50" cy="38" r="22" fill="${w ? '#fffdf4' : '#8a3a52'}" ${O(l[3], 3.6)}/>`
    if (k === 'k') return `${base('<path d="M38 62 H62 Q60 72 71 81 H29 Q40 72 38 62Z"/>')}<circle cx="50" cy="42" r="28" fill="${w ? '#fffdf4' : '#8a3a52'}" ${O(l[3], 3.6)}/>`
    return base(F[k]) + X[k](o, l)
  },
}
// Dónde va la cara en las piezas con careto: centro y radio en el dibujo
export const CARETO = { p: [50, 38, 19], k: [50, 42, 25] }
export const CORONA = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 32"><path d="M5 29 L2 8 L17 17 L30 2 L43 17 L58 8 L55 29Z" fill="#ffd45a" stroke="#6b3f00" stroke-width="3" stroke-linejoin="round"/><circle cx="30" cy="22" r="3.500" fill="#e0203c"/></svg>`)}`

// p: la pieza (blancas en mayúscula); juego: lo comprado en la tienda («piezas-oro»), o nada para las de siempre
export function piezaSrc(p, juego) {
  const j = JUEGOS[juego?.split('-')[1]] ? juego.split('-')[1] : ''
  return (cache[p + j] ||= (() => {
    const w = p === p.toUpperCase(), k = p.toLowerCase(), l = LADO[w ? 'w' : 'b'], o = `fill="none" stroke="${w ? '#b98a45' : '#d99a5a'}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"`
    const dentro = j ? JUEGOS[j](k, w) : `${deg(l.slice(0, 3))}<g fill="url(#g)" stroke="${l[3]}" stroke-width="3.600" stroke-linejoin="round">${F[k]}${PIE}</g>${X[k](o, l)}`
    return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="4 -3 92 98">${dentro}</svg>`)}`
  })())
}
