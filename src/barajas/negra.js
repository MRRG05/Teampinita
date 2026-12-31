// Royal negra: la minimalista de la casa en laca negra y pan de oro
import { CORONA, CORTE, PALO, num, svg } from '../cartas'

const TINTA = ['#f4dfa6', '#ff4d5f'], FONDO = ['#1d2240', '#3a1019', '#12291f', '#33200f']
const G = 'url(#o)', DEF = '<defs><linearGradient id="o" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff0b8"/><stop offset=".3" stop-color="#d79f33"/><stop offset=".55" stop-color="#ffe9a4"/><stop offset="1" stop-color="#9a6613"/></linearGradient><linearGradient id="n" x1="0" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="#2a2832"/><stop offset=".5" stop-color="#15131a"/><stop offset="1" stop-color="#0a090d"/></linearGradient></defs>'
const BASE = `<rect x="1" y="1" width="98" height="138" rx="12.300" fill="url(#n)" stroke="${G}" stroke-width="1.700"/>`
const palo = (p, x, y, s, c, e = '') => `<g transform="translate(${x} ${y}) scale(${s})" fill="${c}" ${e}>${PALO[p]}</g>`
const filo = (p, x, y, s, w) => palo(p, x, y, s, 'none', `stroke="${G}" stroke-width="${w}" stroke-linejoin="round"`)
export function carta(c) {
  const n = c % 13, p = (c / 13) | 0, k = TINTA[p % 2]
  if (n > 8 && n < 12) return svg(`${DEF}${BASE}<clipPath id="k"><rect x="1.900" y="1.900" width="96.200" height="136.200" rx="11.400"/></clipPath><g clip-path="url(#k)"><circle cx="50" cy="96" r="42" fill="${FONDO[p]}" stroke="${G}" stroke-width="1.300"/><g transform="translate(5 ${n === 11 ? 53 : 52}) scale(.45)">${CORTE[n](p).replaceAll('#e3ad3a', G)}</g></g>${num(n, 9, 9, 42, k)}${palo(p, 61, 10, 0.29, k)}`)
  if (n === 12) return svg(`${DEF}${BASE}${filo(p, 16, 53, 0.68, 7)}${palo(p, 16, 53, 0.68, p % 2 ? '#c3122a' : '#0b0a0e')}<path transform="translate(50 ${p === 1 ? 83 : p === 3 ? 88 : p === 2 ? 90 : 91}) scale(.27)" d="${CORONA}" fill="${G}"/>${num(n, 9, 9, 46, k)}`)
  return svg(`${DEF}${BASE}${palo(p, 24, 68, 0.52, p % 2 ? k : G)}${num(n, 9, 9, 46, k)}`)
}
export function dorso() {
  const linea = (i) => { const d = i * 7; return `<path d="M50 ${14 + d}L${88 - d * 0.64} 70 50 ${126 - d} ${12 + d * 0.64} 70Z" fill="none" stroke="${G}" stroke-width="${i % 2 ? 0.6 : 1.2}"/>` }
  return svg(`${DEF}${BASE}${[0, 1, 2, 3].map(linea).join('')}<path d="M7 40V16Q7 7 16 7H40M60 7H84Q93 7 93 16V40M93 100V124Q93 133 84 133H60M40 133H16Q7 133 7 124V100" fill="none" stroke="${G}" stroke-width="1.100" stroke-linecap="round"/><path transform="translate(50 72) scale(.33)" d="${CORONA}" fill="${G}"/>`)
}
