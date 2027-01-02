// Ayudas de los dibujos de la tienda, que comparten tiendaArt.js y anyoArt.js
const cache = {}
export const uri = (k, make) => (cache[k] ||= `data:image/svg+xml,${encodeURIComponent(make())}`)
// El mismo dibujo sin que se mueva: un SVG con animación se vuelve a pintar 60 veces por segundo mientras está a la vista, y eso calienta el móvil
const quietas = new Map()
export const quieta = (u) => { if (!u?.includes('prefers-reduced-motion')) return u; let q = quietas.get(u); if (!q) { if (quietas.size > 200) quietas.clear(); q = u.replaceAll('(prefers-reduced-motion%3Areduce)', '%20all'); quietas.set(u, q) } return q }
export const svg = (box, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}">${body}</svg>`
export const N = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('')
export const INK = 'stroke="#3a2418" stroke-opacity=".55" stroke-width="2" stroke-linejoin="round"'
export const grad = (id, a, b, c, dir = 'x1="0" y1="0" x2="0" y2="1"') => `<linearGradient id="${id}" ${dir}><stop offset="0" stop-color="${a}"/><stop offset=".5" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>`
// Lo de lujo brilla: destellos y giros en CSS dentro del propio dibujo, y quietos si el móvil pide menos movimiento
export const VIVO = '<style>@keyframes b{0%,60%,100%{transform:scale(0)}80%{transform:scale(1) rotate(45deg)}}@keyframes g{to{transform:rotate(360deg)}}.b{animation:b 2.800s infinite;transform-box:fill-box;transform-origin:center}.g{animation:g 16s linear infinite;transform-origin:50px 50px}.r{animation-direction:reverse;animation-duration:23s}@media(prefers-reduced-motion:reduce){.b,.g{animation:none}}</style>'
export const destello = (x, y, r, d = 0) => `<g transform="translate(${x} ${y})"><path class="b" style="animation-delay:-${d}s" d="M0 ${-r} L${r * 0.2} ${-r * 0.2} L${r} 0 L${r * 0.2} ${r * 0.2} L0 ${r} L${-r * 0.2} ${r * 0.2} L${-r} 0 L${-r * 0.2} ${-r * 0.2}Z" fill="#fff" stroke="#8fdcff" stroke-width=".8"/></g>`
export const at = (i, n, r, f) => { const a = (i / n) * 2 * Math.PI - Math.PI / 2; return f((50 + r * Math.cos(a)).toFixed(1), (50 + r * Math.sin(a)).toFixed(1), ((a * 180) / Math.PI + 90).toFixed(1), i) }
export const aro = (stroke, w, r = 43) => `<circle cx="50" cy="50" r="${r}" fill="none" stroke="${stroke}" stroke-width="${w}"/>`
// Moneda redonda, con su canto y su brillo
export const disco = (id, a, b, c, canto, dentro) => `<defs>${grad(id, a, b, c, 'x1="0" y1="0" x2="1" y2="1"')}</defs><circle cx="50" cy="52" r="47" fill="${canto}"/><circle cx="50" cy="48" r="47" fill="url(#${id})"/>${N(36, (i) => `<path d="M50 2.500 V7" transform="rotate(${i * 10} 50 48)" stroke="${canto}" stroke-width="1.600" opacity=".55"/>`)}<circle cx="50" cy="48" r="38" fill="none" stroke="${canto}" stroke-width="2.200" opacity=".7"/>${dentro}<path d="M17 36 A37 37 0 0 1 40 13" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" opacity=".65"/>`
