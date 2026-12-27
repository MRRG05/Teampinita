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
export function piezaSrc(p) {
  return (cache[p] ||= (() => {
    const w = p === p.toUpperCase(), k = p.toLowerCase(), l = LADO[w ? 'w' : 'b'], o = `fill="none" stroke="${w ? '#b98a45' : '#d99a5a'}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"`
    return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="4 -3 92 98"><defs><linearGradient id="g" x1="0" x2="1"><stop offset="0" stop-color="${l[0]}"/><stop offset=".5" stop-color="${l[1]}"/><stop offset="1" stop-color="${l[2]}"/></linearGradient></defs><g fill="url(#g)" stroke="${l[3]}" stroke-width="3.600" stroke-linejoin="round">${F[k]}${PIE}</g>${X[k](o, l)}</svg>`)}`
  })())
}
