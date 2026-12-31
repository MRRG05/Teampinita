// Nochevieja 2027: medianoche y oro, con la uva de sota, la copa de cava de reina y el reloj de rey
import { PALO, num, svg } from '../cartas'
import { ORO, globo } from '../anyoArt'
import { El, F, K, L, P, corona, ojo } from './trazos'

const TINTA = ['#eaf1ff', '#ff7d8e'], ACENTO = ['#46d4ff', '#ff5f9e', '#7dffb0', '#ffb03a']
const r1 = (x) => +x.toFixed(1), G = 'url(#o)'
const DEF = `<defs><linearGradient id="o" x1="0" y1="0" x2=".5" y2="1"><stop offset="0" stop-color="${ORO[0]}"/><stop offset=".45" stop-color="${ORO[1]}"/><stop offset="1" stop-color="${ORO[2]}"/></linearGradient><linearGradient id="n" x1="0" y1="0" x2=".6" y2="1"><stop offset="0" stop-color="#2b3386"/><stop offset=".55" stop-color="#141848"/><stop offset="1" stop-color="#080a24"/></linearGradient></defs>`
const BASE = `<rect x="1.700" y="1.700" width="96.600" height="136.600" rx="11.500" fill="url(#n)" stroke="${G}" stroke-width="3"/>`
const palo = (p, x, y, s, c, e = '') => `<g transform="translate(${x} ${y}) scale(${s})" fill="${c}" ${e}>${PALO[p]}</g>`
// Estallido de fuego artificial, quieto
const estalla = (x, y, r, a, b, n = 16, w = 1.5, r0 = 0.3) => `<path d="${Array.from({ length: n }, (_, i) => { const t = (i / n) * 6.2832, q = i % 2 ? 0.76 : 1; return `M${r1(x + r * r0 * Math.cos(t))} ${r1(y + r * r0 * Math.sin(t))}L${r1(x + r * q * 0.88 * Math.cos(t))} ${r1(y + r * q * 0.88 * Math.sin(t))}` }).join('')}" stroke="${a}" stroke-width="${w}" stroke-linecap="round"/>${Array.from({ length: n }, (_, i) => { const t = (i / n) * 6.2832, q = i % 2 ? 0.76 : 1; return `<circle cx="${r1(x + r * q * Math.cos(t))}" cy="${r1(y + r * q * Math.sin(t))}" r="${r1(w * 0.8)}" fill="${i % 2 ? '#fff' : b}"/>` }).join('')}`
const ESTRELLAS = [[12, 126], [88, 120], [90, 60], [8, 74], [84, 12], [50, 8]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 2 ? 0.7 : 1}" fill="#fff" opacity=".8"/>`).join('')
// Esquinas en abanico, de salón de baile
const abanico = (tr) => `<g transform="${tr}" fill="none" stroke="${G}"><path d="M0 -15A15 15 0 0 0 -15 0M0 -10.500A10.500 10.500 0 0 0 -10.500 0" stroke-width="1"/><path d="M-1 -1L-9.900 -9.900M-1 -.5L-12.900 -5.300M-.5 -1L-5.300 -12.900" stroke-width=".8"/></g>`
const FIG = {
  // La uva, con gorro de cotillón y matasuegras
  9: (a) => `${P(El(96, 122, 62, 60), '#b5d94c', { w: 5, sh: '#86ad2c', dx: 9, dy: 9 })}${F(El(66, 88, 15, 8, -38), '#fff', 'opacity=".85"')}
    ${ojo(74, 112, 15, 18, { px: 0.25 })}${ojo(114, 112, 15, 18, { px: 0.25 })}${F(El(56, 136, 9, 6), '#ff9a8a', 'opacity=".7"')}${F(El(132, 134, 9, 6), '#ff9a8a', 'opacity=".7"')}${L('M126 147C148 150 164 150 178 138C190 126 182 106 170 110C160 114 164 126 172 124', 15)}${L('M126 147C148 150 164 150 178 138C190 126 182 106 170 110C160 114 164 126 172 124', 7.5, a)}${P('M100 142H128V152H100Q94 147 100 142Z', '#ffcf2e', { w: 4 })}${L('M58 88Q70 80 84 86M104 86Q118 80 130 88', 5)}
    ${P('M62 70L112 -4L140 64Q100 84 62 70Z', a, { w: 5 })}<clipPath id="q"><path d="M62 70L112 -4L140 64Q100 84 62 70Z"/></clipPath><g clip-path="url(#q)" stroke="#fff" stroke-width="9" opacity=".9"><path d="M50 62L150 30M70 34L140 8"/></g>${L('M62 70L112 -4L140 64Q100 84 62 70Z', 4)}${P(El(112, -2, 10, 10), '#ffcf2e', { w: 4 })}`,
  // La copa de cava, muy puesta
  10: (a) => `${P('M92 168H108V200H92Z', '#dcecff', { w: 4 })}${P('M48 26H152C158 92 142 150 100 172C58 150 42 92 48 26Z', '#e9f4ff', { w: 5 })}<clipPath id="q"><path d="M48 26H152C158 92 142 150 100 172C58 150 42 92 48 26Z"/></clipPath><g clip-path="url(#q)"><path d="M40 52Q70 44 100 52T160 52V180H40Z" fill="#ffd45a"/><path d="M40 52Q70 44 100 52T160 52V62Q130 70 100 62T40 62Z" fill="#fff6d0"/>${[[62, 78, 5], [138, 84, 6], [70, 146, 5], [128, 148, 4], [56, 104, 3.5], [146, 112, 3.5], [100, 160, 4], [92, 74, 3]].map(([x, y, q]) => `<circle cx="${x}" cy="${y}" r="${q}" fill="#fff" opacity=".85"/>`).join('')}</g>${L('M48 26H152C158 92 142 150 100 172C58 150 42 92 48 26Z', 4.5)}${L('M60 38C58 66 62 92 70 110', 5, '#fff')}
    ${ojo(80, 98, 13, 15, { lid: 0.3, lc: a, li: 4 })}${ojo(120, 98, 13, 15, { lid: 0.3, lc: a, li: -4 })}${L('M66 90L56 84M65 97L54 95M134 90L144 84M135 97L146 95', 4.5)}${L('M70 76Q80 70 90 76M110 76Q120 70 130 76', 4)}${P('M84 126Q92 118 100 123Q108 118 116 126Q100 142 84 126Z', '#e0193c', { w: 4 })}${L('M86 126Q100 129 114 126', 2.6)}${F(El(66, 118, 8, 5), '#ff8f9e', 'opacity=".75"')}${F(El(134, 118, 8, 5), '#ff8f9e', 'opacity=".75"')}
    ${corona(100, 14, 0.95, 0, a)}${[[52, 134], [148, 134]].map(([x, y]) => P(El(x, y, 6, 6), '#fff', { w: 3.4 })).join('')}`,
  // El reloj, a punto de dar las doce
  11: (a) => `${P('M24 200Q30 172 70 164H130Q170 172 176 200Z', '#c4122e', { w: 5, sh: '#8c0c20' })}${P('M100 178L74 164V196ZM100 178L126 164V196Z', a, { w: 4 })}${P(El(100, 104, 68, 68), '#ffcf2e', { w: 5, sh: '#c9860c' })}${P(El(100, 104, 55, 55), '#fffdf3', { w: 4 })}
    ${Array.from({ length: 12 }, (_, i) => `<path transform="rotate(${i * 30} 100 104)" d="M100 53V${i % 3 ? 59 : 64}" stroke="${K}" stroke-width="${i % 3 ? 3 : 5.5}" stroke-linecap="round"/>`).join('')}${ojo(80, 100, 12, 14, { py: -0.45 })}${ojo(120, 100, 12, 14, { py: -0.45 })}${L('M100 108V70', 7)}${L('M100 108L92 66', 4.5, '#d3122e')}${P(El(100, 110, 9, 7.5), '#ff8a7a', { w: 4 })}
    ${P('M100 122C88 112 72 116 64 128C58 134 50 132 50 124C46 140 60 148 76 142C88 140 96 134 100 128C104 134 112 140 124 142C140 148 154 140 150 124C150 132 142 134 136 128C128 116 112 112 100 122Z', '#4a2d1c', { w: 4 })}${corona(100, 28, 1.15, 0, a)}`,
}
export function carta(c) {
  const n = c % 13, p = (c / 13) | 0, k = TINTA[p % 2], a = ACENTO[p]
  const indice = num(n, 10, 10, n === 9 ? 38 : 42, k) + palo(p, 65, 11, 0.25, k)
  if (n > 8 && n < 12) return svg(`${DEF}${BASE}<clipPath id="k"><path d="M8 133V92Q8 48 50 48Q92 48 92 92V133Z"/></clipPath><path d="M8 133V92Q8 48 50 48Q92 48 92 92V133Z" fill="#0b0d30"/><g clip-path="url(#k)">${estalla(20, 72, 17, a, '#fff', 12, 1.2)}${estalla(80, 72, 17, '#ffd45a', '#fff', 12, 1.2)}${estalla(50, 58, 13, '#c08bff', '#fff', 12, 1)}<g transform="translate(11 ${n === 9 ? 57.500 : 55}) scale(.39)">${FIG[n](a)}</g></g><path d="M8 133V92Q8 48 50 48Q92 48 92 92V133Z" fill="none" stroke="${G}" stroke-width="2"/>${indice}`)
  if (n === 12) return svg(`${DEF}${BASE}${ESTRELLAS}${estalla(50, 88, 43, G, '#ffe9a8', 32, 1.6, 0.6)}${palo(p, 24, 62, 0.52, 'none', `stroke="${G}" stroke-width="13" stroke-linejoin="round"`)}${palo(p, 24, 62, 0.52, k)}<g transform="translate(50 ${p === 1 ? 83 : p === 3 ? 88 : 90}) scale(.3)">${[2, 0, 2, 7].map((d, i) => globo(d, -27 + i * 18, 0, 0.95)).join('')}</g>${indice}`)
  return svg(`${DEF}${BASE}${ESTRELLAS}${abanico('translate(94 134)')}${abanico('translate(6 134) scale(-1 1)')}${palo(p, 25, 67, 0.5, 'none', `stroke="${G}" stroke-width="10" stroke-linejoin="round"`)}${palo(p, 25, 67, 0.5, k)}${indice}`)
}
export function dorso() {
  const medio = `${estalla(50, 25, 20, '#ff5f9e', '#ffc4dc', 14, 1.4)}${estalla(24, 45, 13, '#46d4ff', '#c9f4ff', 12, 1.2)}${estalla(77, 44, 13, '#7dffb0', '#e0ffec', 12, 1.2)}${estalla(18, 18, 8, '#c08bff', '#fff', 10, 1)}${estalla(83, 18, 8, '#ffb03a', '#fff', 10, 1)}`
  return svg(`${DEF}${BASE}<rect x="6.500" y="6.500" width="87" height="127" rx="7" fill="none" stroke="${G}" stroke-width="1"/>${medio}<g transform="rotate(180 50 70)">${medio}</g><circle cx="50" cy="70" r="25" fill="#0b0d30" stroke="${G}" stroke-width="2.600"/><circle cx="50" cy="70" r="21" fill="none" stroke="#ffd45a" stroke-width="1" stroke-dasharray=".1 3.300" stroke-linecap="round"/><g transform="translate(50 70) scale(.62)">${globo(2, -10, -12, 0.95)}${globo(0, 10, -12, 0.95)}${globo(2, -10, 13, 0.95)}${globo(7, 10, 13, 0.95)}</g>`)
}
