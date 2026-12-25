// Iconos de recursos (24×24) y caras de los refuerzos (100×100). Los edificios están en la maqueta: arte/tablero.webp, que pinta scripts/tablero
const T = '#33241c'
const ICONO = {
  comida: `<path d="M3 11a9 7.500 0 0 1 18 0z" fill="#e39a45"/><path d="M2.500 11.500h19v3h-19z" fill="#74b54c"/><path d="M3 15h18v2a3.500 3.500 0 0 1 -3.500 3h-11a3.500 3.500 0 0 1 -3.500 -3z" fill="#8a4a25"/><path d="M8 7.500l1.500 .8M13 6l1.500 .8M16.500 8.500l1 .6" stroke="#fff3cf" stroke-width="1.500" stroke-linecap="round"/>`,
  alcohol: `<path d="M5 7h11v11a3 3 0 0 1 -3 3h-5a3 3 0 0 1 -3 -3z" fill="#f6b52e"/><path d="M16 10h2.500a2 2 0 0 1 2 2v3a2 2 0 0 1 -2 2h-2.500" fill="none" stroke="#f6b52e" stroke-width="2"/><path d="M4 8a3 3 0 0 1 3 -4a4 4 0 0 1 7 0a3 3 0 0 1 3 4z" fill="#fff" stroke="#d9c9a5" stroke-width=".7"/><path d="M8.500 11v7M12.500 11v7" stroke="#d48f14" stroke-width="1.500" stroke-linecap="round"/>`,
  energia: `<path d="M14 1.500L4.500 13.500h6L9 22.500l10.500 -13h-6.500z" fill="#ffd21f" stroke="#b97a06" stroke-width="1.200" stroke-linejoin="round"/>`,
  transporte: `<rect x="3" y="4" width="18" height="14" rx="3" fill="#2e9e5b"/><path d="M5 7h6v5h-6zM13 7h6v5h-6z" fill="#d7f2ff"/><circle cx="7.500" cy="18.500" r="2.500" fill="#2a2a2a"/><circle cx="16.500" cy="18.500" r="2.500" fill="#2a2a2a"/><path d="M5 15h2M17 15h2" stroke="#ffe08a" stroke-width="1.800" stroke-linecap="round"/>`,
  acero: `<g stroke="#2e3a44" stroke-width="1.100" stroke-linejoin="round"><path d="M8 5.500l8 -1l2 5.500h-12z" fill="#dbe5ec"/><path d="M6 10h12v2.500h-12z" fill="#8fa1ae"/><path d="M3 14l6.500 -.500l1.500 5h-9.500z" fill="#c3d0d9"/><path d="M1.500 18.500h9.500v2.500h-9.500z" fill="#7f919e"/><path d="M14.500 13.500l6.500 .5l1.500 4.500h-9.500z" fill="#c3d0d9"/><path d="M13 18.500h9.500v2.500h-9.500z" fill="#7f919e"/></g>`,
}
export const icono = (k) => ICONO[k]

const uri = (s) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${s}</svg>`)}`
const ojos = `<circle cx="38" cy="50" r="5" fill="${T}"/><circle cx="62" cy="50" r="5" fill="${T}"/><circle cx="39.500" cy="48" r="1.600" fill="#fff"/><circle cx="63.500" cy="48" r="1.600" fill="#fff"/>`
const gorro = (y = 0) => `<g transform="translate(0 ${y})"><path d="M22 32Q30 4 58 6q22 3 24 24q-6 -8 -12 -8l6 12z" fill="#d42a3c" stroke="${T}" stroke-width="2"/><rect x="18" y="28" width="62" height="11" rx="5.500" fill="#fff" stroke="${T}" stroke-width="2"/><circle cx="83" cy="32" r="7" fill="#fff" stroke="${T}" stroke-width="2"/></g>`
const cara = (c, s) => `<circle cx="50" cy="56" r="34" fill="${c}" stroke="${T}" stroke-width="2.500"/>${s}`
export const REFUERZO = Object.fromEntries(Object.entries({
  muneco: cara('#fbfdff', `${ojos}<path d="M50 57l20 5l-20 4z" fill="#f2862c" stroke="${T}" stroke-width="1.500"/><g fill="${T}"><circle cx="35" cy="72" r="2.200"/><circle cx="42" cy="77" r="2.200"/><circle cx="50" cy="79" r="2.200"/><circle cx="58" cy="77" r="2.200"/></g>${gorro()}`),
  reno: `<path d="M30 32Q14 28 16 8M20 22Q10 22 8 14M70 32Q86 28 84 8M80 22Q90 22 92 14" fill="none" stroke="#7a4a26" stroke-width="6" stroke-linecap="round"/>${cara('#b9783f', `<ellipse cx="50" cy="70" rx="20" ry="15" fill="#e6bd8c"/>${ojos}<circle cx="50" cy="64" r="8" fill="#e32636" stroke="${T}" stroke-width="1.500"/><circle cx="47" cy="61" r="2.300" fill="#fff"/><path d="M42 77q8 6 16 0" fill="none" stroke="${T}" stroke-width="2.500" stroke-linecap="round"/>`)}`,
  elfo: `<path d="M20 56L4 44l18 -2zM80 56l16 -12l-18 -2z" fill="#f6cfac" stroke="${T}" stroke-width="2"/>${cara('#f6cfac', `${ojos}<path d="M40 70q10 9 20 0" fill="none" stroke="${T}" stroke-width="2.800" stroke-linecap="round"/><path d="M18 40Q34 8 56 2q8 20 26 38z" fill="#2f9a56" stroke="${T}" stroke-width="2"/><circle cx="56" cy="6" r="6" fill="#ffd21f"/>`)}`,
  pinguino: cara('#26323f', `<ellipse cx="50" cy="62" rx="25" ry="24" fill="#fff"/>${ojos}<path d="M42 60h16l-8 10z" fill="#f5a623" stroke="${T}" stroke-width="1.500"/>${gorro()}`),
}).map(([k, s]) => [k, uri(s)]))
