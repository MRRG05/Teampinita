// Una piña con cara para vestirla de lo que haga falta (lienzo de 200 × 200)
import { El, F, L, P, ojo } from './trazos'

export const hojas = (x = 100, y = 58, s = 1, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})">${[[-58, 44], [58, 44], [-30, 54], [30, 54], [0, 60]].map(([a, l], i) => `<g transform="rotate(${a})">${P(`M-9 0C-16 ${-l * 0.45} -7 ${-l * 0.8} 0 ${-l}C7 ${-l * 0.8} 16 ${-l * 0.45} 9 0Z`, i > 3 ? '#5fd07f' : '#36ad5c', { w: 4, sh: '#1f7a3e', dx: 4, dy: 0 })}</g>`).join('')}</g>`
const RED = `<path d="${Array.from({ length: 10 }, (_, i) => `M${-30 + i * 26} 190L${90 + i * 26} 40M${-30 + i * 26} 40L${90 + i * 26} 190`).join('')}" stroke="#dc930f" stroke-width="3" fill="none"/>`
export const pina = (rx = 55, ry = 62, cy = 112) => P(El(100, cy, rx, ry), '#ffc931', { w: 5, sh: '#e59a12', ex: RED }) + F(El(100, cy - 2, rx * 0.76, ry * 0.58), '#ffd75a')
export const mirada = (o = {}, y = 100, d = 19, r = 13) => ojo(100 - d, y, r, r + 2, o) + ojo(100 + d, y, r, r + 2, { ...o, li: -(o.li || 0) })
export const mofletes = (y = 122, d = 36, c = '#ff8a5c') => F(El(100 - d, y, 9, 6), c, 'opacity=".75"') + F(El(100 + d, y, 9, 6), c, 'opacity=".75"')
export const sonrisa = (y = 124, w = 16) => P(`M${100 - w} ${y}Q100 ${y + 5} ${100 + w} ${y}Q${100 + w * 0.6} ${y + 18} 100 ${y + 18}Q${100 - w * 0.6} ${y + 18} ${100 - w} ${y}Z`, '#8f1c34', { w: 4, ex: `<path d="M86 ${y + 20}Q100 ${y + 6} 114 ${y + 20}Z" fill="#ff7f8d"/>` })
export const pestanas = (y = 100, d = 19, r = 13) => L(`M${100 - d - r} ${y - 7}l-9-6M${100 - d - r} ${y + 1}l-10-1M${100 + d + r} ${y - 7}l9-6M${100 + d + r} ${y + 1}l10-1`, 4.4)
export const cejas = (y, a, c, w = 6, d = 19) => L(`M${100 - d - 12} ${y - a}Q${100 - d} ${y - 5} ${100 - d + 12} ${y + a}M${100 + d + 12} ${y - a}Q${100 + d} ${y - 5} ${100 + d - 12} ${y + a}`, w, c)
