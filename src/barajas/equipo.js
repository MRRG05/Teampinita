// Team Piñita: las figuras y los ases son los del grupo, con lo que lleve puesto cada uno, más Don Piña y «???». El dorso es una piña entera
import { PALO, svg } from '../cartas'
import { crupierSrc } from '../crupier'
import { todosLooks } from '../looks'
import { capas } from '../muneco'
import { MALO } from '../tiendaArt'
import { slab } from './slab'
import { K, corona, pluma } from './trazos'

const TINTA = ['#1b2140', '#d3142c'], FONDO = [['#5f8dea', '#7ba4f3'], ['#ff7f8d', '#ff9ca7'], ['#43b47c', '#62c794'], ['#ffb13b', '#ffc664']], ACENTO = ['#2f5fc4', '#c4122e', '#1b7a4a', '#c8641a']
// Por carta: número (9 J, 10 Q, 11 K, 12 as) y palo. El nombre es el de la app, para encontrar lo que lleva puesto
const QUIEN = {
  '9-0': ['miguel', 'Miguel'], '9-1': ['cristina', 'Cristi'], '9-2': ['antonio', 'Antonio'], '9-3': ['esther', 'Esther'],
  '10-0': ['camille', 'Camille'], '10-1': ['paula', 'Paula'], '10-2': ['carmen', 'Carmen'], '10-3': ['claudia', 'Claudia'],
  '11-0': ['michel', 'Michel'], '11-1': ['mario', 'Mario'], '11-2': ['alvarito', 'Alvarito'], '11-3': ['pablo', 'Pablo'],
  '12-1': ['mabel', 'Mabel'], '12-3': ['andrea', 'Andrea'], '12-2': [null, 'Don Piña'], '12-0': [null, '???'],
}
const quien = (c) => QUIEN[`${c % 13}-${(c / 13) | 0}`]
const look = (n) => { const l = todosLooks(), k = Object.keys(l).find((x) => x.split(' ')[0] === n); return (k && l[k]) || {} }
// Si alguien se cambia de peinado o de ropa, su carta se vuelve a dibujar (ver cartaSrc)
export const cambia = (c) => { const q = quien(c); return q?.[0] ? Object.entries(look(q[1])).filter(([, v]) => typeof v === 'string').join() : '' }

const G = 'url(#o)', ORO = '<linearGradient id="o" x1="0" y1="0" x2=".5" y2="1"><stop offset="0" stop-color="#fff0a8"/><stop offset=".45" stop-color="#f7bd30"/><stop offset="1" stop-color="#b87407"/></linearGradient>'
const BASE = `<rect x="1.200" y="1.200" width="97.600" height="137.600" rx="12" fill="#fffdf6" stroke="#e3a321" stroke-width="2.400"/>`
const palo = (p, x, y, s, c, e = '') => `<g transform="translate(${x} ${y}) scale(${s})" fill="${c}" ${e}>${PALO[p]}</g>`
const dentro = (uri) => decodeURIComponent(uri.slice(uri.indexOf(',') + 1)).replace(/^<svg[^>]*>|<\/svg>\s*$/g, '')
const rayos = (x, y, c) => `<path d="${Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * 6.2832, t = (z) => `${(x + 110 * Math.cos(z)).toFixed(1)} ${(y + 110 * Math.sin(z)).toFixed(1)}`; return `M${x} ${y}L${t(a)}L${t(a + 0.26)}Z` }).join('')}" fill="${c}"/>`
const cinta = (n, y, c) => `<path d="M8 ${y + 3}L2 ${y + 9.500} 8 ${y + 16}H20V${y + 3}ZM92 ${y + 3}l6 6.500-6 6.500H80V${y + 3}Z" fill="${c}" stroke="${K}" stroke-width="1.500" stroke-linejoin="round"/><path d="M10 ${y}H90V${y + 14}H10Z" fill="${G}" stroke="${K}" stroke-width="1.700" stroke-linejoin="round"/><text x="50" y="${y + 10.700}" text-anchor="middle" font-family="system-ui,-apple-system,Roboto,sans-serif" font-weight="900" font-size="${n.length > 7 ? 10 : 11}" letter-spacing=".4" fill="${K}">${n.toUpperCase()}</text>`

// Retrato: la cabeza del muñeco en 60,40 de un lienzo de 120
function persona(k, n, r) {
  const m = capas(k, 'happy', look(n))
  const encima = r === 11 ? corona(60, 5, 0.52, -7) : r === 10 ? corona(60, 6, 0.44, 7, '#4fd0ff', '#ffe27a', '#e2a51c') : r === 9 ? pluma(83, 21, 0.46, 24, '#fff', '#cfd8ea') : ''
  return `${m.defs}${m.detras}${m.cuerpo}${m.cabeza}${encima}`
}
const CARAS = [
  '<path d="M30 58q6-8 12 0M58 58q6-8 12 0" class="l"/><path d="M40 67q10 11 20 0Z" class="b"/>',
  '<circle cx="37" cy="57" r="7" fill="#fff"/><circle cx="63" cy="57" r="7" fill="#fff"/><circle cx="39" cy="58" r="3.400"/><circle cx="65" cy="58" r="3.400"/><path d="M43 71q7 5 14 0" class="l"/>',
  '<circle cx="37" cy="57" r="7" fill="#fff"/><circle cx="38" cy="58" r="3.400"/><path d="M57 58q6-7 12 0" class="l"/><path d="M41 68q9 9 19-1" class="l"/>',
  '<path d="M27 51H73L71 60Q68 66 61 65 54 64 52 56H48Q46 64 39 65 32 66 29 60Z" fill="#fff"/><path d="M34 54l6 7M60 54l6 7" stroke="#9fb0cc" stroke-width="2.600"/><path d="M42 73q9 4 17-3" class="l"/>',
  '<circle cx="37" cy="56" r="8" fill="#fff"/><circle cx="63" cy="56" r="8" fill="#fff"/><circle cx="37" cy="56" r="2.600"/><circle cx="63" cy="56" r="2.600"/><ellipse cx="50" cy="73" rx="5" ry="6" class="b"/>',
]
const cara = (i, p) => `<style>.l{fill:none;stroke:#fff;stroke-width:4;stroke-linecap:round}.b{fill:#fff}</style><g transform="translate(0 ${[-1, -14, -5, -7][p]})">${CARAS[i % 5]}<g fill="#fff" opacity=".28"><ellipse cx="25" cy="67" rx="5" ry="3.200"/><ellipse cx="75" cy="67" rx="5" ry="3.200"/></g></g>`

export function carta(c) {
  const n = c % 13, p = (c / 13) | 0, k = TINTA[p % 2], [f1, f2] = FONDO[p], q = quien(c)
  const indice = slab(n, 9, 9, n === 10 ? 34 : 44, k) + palo(p, 61, 9, 0.31, k)
  if (n < 9) return svg(`${BASE}${slab(n, 9, 9, 46, k)}${palo(p, 66, 11, 0.25, k)}<g transform="translate(13 53) scale(.74)"><g fill="${k}">${PALO[p]}</g>${cara(n + p * 2, p)}</g>`)
  const oscuro = q[1] === '???', dibujo = q[0] ? `<g transform="translate(${n === 12 ? '3.500 54' : '5 56.500'}) scale(${n === 12 ? 0.775 : 0.75})">${persona(q[0], q[1], n)}</g>`
    : oscuro ? `<g transform="translate(9 58) scale(.685)">${dentro(MALO)}</g>` : `<g transform="translate(9.500 51.500) scale(.675)">${dentro(crupierSrc('guino'))}</g>`
  const as = n === 12 ? `${palo(p, 7, 45, 0.86, f2)}` : ''
  return svg(`<defs>${ORO}</defs>${BASE}${indice}<clipPath id="k"><rect x="6.500" y="46" width="87" height="87" rx="8"/></clipPath><g clip-path="url(#k)"><rect x="6" y="45" width="88" height="89" fill="${oscuro ? '#1a1238' : f1}"/>${oscuro ? palo(p, 7, 45, 0.86, '#35246b') : as || rayos(50, 92, f2)}${dibujo}</g><rect x="6.500" y="46" width="87" height="87" rx="8" fill="none" stroke="${K}" stroke-width="4"/><rect x="6.500" y="46" width="87" height="87" rx="8" fill="none" stroke="${n === 12 ? '#fff6cf' : G}" stroke-width="2"/>${cinta(q[1], 121.500, oscuro ? '#35246b' : ACENTO[p])}`)
}
// Una piña de arriba abajo, con su cara
export function dorso() {
  const gajos = []
  for (let f = 0; f < 9; f++) for (let i = 0; i < 6; i++) { const x = i * 20 + (f % 2) * 10 - 5, y = 34 + f * 14; gajos.push(`<path d="M${x} ${y - 13}L${x + 9.400} ${y} ${x} ${y + 13} ${x - 9.400} ${y}Z" fill="${(i + f) % 3 ? '#ffc52e' : '#ffd450'}" stroke="#d98a0c" stroke-width="1.500" stroke-linejoin="round"/><path d="M${x} ${y - 3}l2.400 3.400-2.400 2.400-2.400-2.400Z" fill="#c87708"/>`) }
  const hoja = (r, l, c, x = 50) => `<path transform="translate(${x} 45) rotate(${r})" d="M-8 0C-13 ${-l * 0.45} -6 ${-l * 0.8} 0 ${-l}C6 ${-l * 0.8} 13 ${-l * 0.45} 8 0Z" fill="${c}" stroke="#14532a" stroke-width="1.700" stroke-linejoin="round"/>`
  return svg(`<clipPath id="k"><rect x="4" y="4" width="92" height="132" rx="9.500"/></clipPath><rect x="1.200" y="1.200" width="97.600" height="137.600" rx="12" fill="#fff6d2" stroke="#d98a0c" stroke-width="2.400"/><g clip-path="url(#k)"><rect width="100" height="140" fill="#f0a414"/>${gajos.join('')}<path d="M0 0H100V34Q50 52 0 34Z" fill="#1c6b39"/>${[[-72, 60, 24], [72, 60, 76], [-52, 56, 30], [52, 56, 70]].map(([r, l, x]) => hoja(r, l, '#23804a', x)).join('')}${[[-34, 50, 36], [34, 50, 64]].map(([r, l, x]) => hoja(r, l, '#2f9a55', x)).join('')}${hoja(-15, 47, '#3fb068', 43)}${hoja(15, 47, '#3fb068', 57)}${hoja(0, 41, '#5fcb80')}</g>
    <ellipse cx="50" cy="88" rx="33" ry="27" fill="#ffd450" stroke="#d98a0c" stroke-width="1.800"/><g fill="${K}"><ellipse cx="38" cy="84" rx="5.200" ry="6.600"/><ellipse cx="62" cy="84" rx="5.200" ry="6.600"/></g><g fill="#fff"><circle cx="39.800" cy="81.500" r="2.100"/><circle cx="63.800" cy="81.500" r="2.100"/></g><g fill="#ff8f6b" opacity=".75"><ellipse cx="28" cy="94" rx="5" ry="3.200"/><ellipse cx="72" cy="94" rx="5" ry="3.200"/></g><path d="M42 93q8 11 16 0Z" fill="#9c1c36" stroke="${K}" stroke-width="2" stroke-linejoin="round"/><rect x="4" y="4" width="92" height="132" rx="9.500" fill="none" stroke="#d98a0c" stroke-width="1.200"/>`)
}
