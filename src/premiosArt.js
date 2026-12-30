// La estatuilla de los Premios Team Piñita: una piña de oro sobre su peana. Va como imagen, como las demás, para que el modo oscuro forzado de algunos móviles no la oscurezca
const uri = (s) => `data:image/svg+xml,${encodeURIComponent(s)}`
const N = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('')
const hoja = (a, l, c) => `<path transform="rotate(${a} 100 78)" d="M100 ${78 - l}Q114 ${78 - l * 0.45} 108 80H92Q86 ${78 - l * 0.45} 100 ${78 - l}Z" fill="${c}" stroke="#7a4a00" stroke-width="2.500" stroke-linejoin="round"/>`
const laurel = (m) => `<g transform="translate(100 0) scale(${m} 1)"><path d="M40 206Q92 168 66 82" fill="none" stroke="#a86400" stroke-width="4" stroke-linecap="round"/>${N(6, (i) => { const t = 0.08 + i * 0.165, u = 1 - t, x = u * u * 40 + 2 * u * t * 92 + t * t * 66, y = u * u * 206 + 2 * u * t * 168 + t * t * 82, g = 52 - t * 76; return [-34, 34].map((d) => `<path transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(g + d).toFixed(0)})" d="M0 2Q-11 -10 0 -27Q11 -10 0 2Z" fill="url(#h)" stroke="#7a4a00" stroke-width="2"/>`).join('') })}</g>`
export const ESTATUILLA = uri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 270"><defs>
<linearGradient id="o" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff6bf"/><stop offset=".45" stop-color="#ffc93a"/><stop offset="1" stop-color="#b06f00"/></linearGradient>
<linearGradient id="h" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#ffe98a"/><stop offset="1" stop-color="#d9920f"/></linearGradient>
<linearGradient id="n" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#15101f"/><stop offset=".4" stop-color="#4a3d63"/><stop offset="1" stop-color="#0c0814"/></linearGradient>
<clipPath id="k"><ellipse cx="100" cy="134" rx="42" ry="54"/></clipPath></defs>
<ellipse cx="100" cy="258" rx="66" ry="9" fill="#000" opacity=".35"/>
${laurel(1)}${laurel(-1)}
${hoja(-46, 50, '#d9920f')}${hoja(46, 50, '#d9920f')}${hoja(-24, 62, '#f0b02a')}${hoja(24, 62, '#f0b02a')}${hoja(0, 70, '#ffd45a')}
<ellipse cx="100" cy="134" rx="42" ry="54" fill="url(#o)"/><g clip-path="url(#k)" fill="none" stroke="#a86400" stroke-width="2.600" opacity=".6">${N(9, (i) => `<path d="M${-10 + i * 22} 200L${70 + i * 22} 70M${10 + i * 22} 200L${-70 + i * 22} 70"/>`)}</g>
<ellipse cx="100" cy="134" rx="42" ry="54" fill="none" stroke="#7a4a00" stroke-width="3.500"/><path d="M70 118Q74 98 88 90" fill="none" stroke="#fffbe0" stroke-width="6" stroke-linecap="round" opacity=".85"/>
<path d="M82 186H118L124 206H76Z" fill="url(#o)" stroke="#7a4a00" stroke-width="3" stroke-linejoin="round"/>
<path d="M62 206H138L146 252H54Z" fill="url(#n)" stroke="#08050d" stroke-width="3" stroke-linejoin="round"/><rect x="72" y="218" width="56" height="22" rx="4" fill="url(#o)" stroke="#7a4a00" stroke-width="2"/><path d="M100 220.500l2.600 5.400 5.900.8-4.300 4.100 1.100 5.900-5.300-2.900-5.300 2.900 1.100-5.900-4.300-4.100 5.900-.8z" fill="#7a4a00"/>
</svg>`)
