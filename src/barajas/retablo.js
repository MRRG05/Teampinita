// El marco de las barajas con personajes: índice arriba, retrato con rayos detrás y una cinta con el nombre
import { PALO, svg } from '../cartas'
import { slab } from './slab'
import { K } from './trazos'

export const G = 'url(#o)', ORO = '<linearGradient id="o" x1="0" y1="0" x2=".5" y2="1"><stop offset="0" stop-color="#fff0a8"/><stop offset=".45" stop-color="#f7bd30"/><stop offset="1" stop-color="#b87407"/></linearGradient>'
export const palo = (p, x, y, s, c, e = '') => `<g transform="translate(${x} ${y}) scale(${s})" fill="${c}" ${e}>${PALO[p]}</g>`
export const rayos = (x, y, c) => `<path d="${Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * 6.2832, t = (z) => `${(x + 110 * Math.cos(z)).toFixed(1)} ${(y + 110 * Math.sin(z)).toFixed(1)}`; return `M${x} ${y}L${t(a)}L${t(a + 0.26)}Z` }).join('')}" fill="${c}"/>`
export const cinta = (n, y, c) => `<path d="M8 ${y + 3}L2 ${y + 9.500} 8 ${y + 16}H20V${y + 3}ZM92 ${y + 3}l6 6.500-6 6.500H80V${y + 3}Z" fill="${c}" stroke="${K}" stroke-width="1.500" stroke-linejoin="round"/><path d="M10 ${y}H90V${y + 14}H10Z" fill="${G}" stroke="${K}" stroke-width="1.700" stroke-linejoin="round"/><text x="50" y="${y + 10.700}" text-anchor="middle" font-family="system-ui,-apple-system,Roboto,sans-serif" font-weight="900" font-size="${n.length > 9 ? 9.2 : n.length > 7 ? 10 : 11}" letter-spacing=".4" fill="${K}">${n.toUpperCase()}</text>`

// Una figura: d es el dibujo, en un lienzo de 200 × 200 del que la cinta tapa lo de abajo
export const retrato = ({ n, p, base, tinta, fondo, rayo, d, nombre, acento, y = 46, e = 0.435, tras = '' }) => svg(`<defs>${ORO}</defs>${base}${slab(n, 9, 9, n === 10 ? 34 : 44, tinta)}${palo(p, 61, 9, 0.31, tinta)}<clipPath id="k"><rect x="6.5" y="46" width="87" height="87" rx="8"/></clipPath><g clip-path="url(#k)"><rect x="6" y="45" width="88" height="89" fill="${fondo}"/>${rayo ? rayos(50, 92, rayo) : ''}${tras}<g transform="translate(${50 - 100 * e} ${y}) scale(${e})">${d}</g></g><rect x="6.5" y="46" width="87" height="87" rx="8" fill="none" stroke="${K}" stroke-width="4"/><rect x="6.5" y="46" width="87" height="87" rx="8" fill="none" stroke="${G}" stroke-width="2"/>${cinta(nombre, 121.5, acento)}`)
