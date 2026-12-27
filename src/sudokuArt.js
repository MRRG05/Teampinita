const uri = (s) => `data:image/svg+xml,${encodeURIComponent(s)}`
// La corona de hojas: va encima del tablero, que hace de piña
const HOJAS = [[-58, 62, '#1c6b3c'], [58, 62, '#1c6b3c'], [-37, 82, '#26894c'], [37, 82, '#26894c'], [-17, 98, '#33a85f'], [17, 98, '#33a85f'], [0, 108, '#4cc777']]
const corona = HOJAS.map(([a, h, c]) => `<g transform="rotate(${a})"><path d="M-15 6C-20 ${-h * 0.45} -7 ${-h * 0.8} 0 ${-h}C7 ${-h * 0.8} 20 ${-h * 0.45} 15 6Z" fill="${c}" stroke="#0d3f24" stroke-width="3" stroke-linejoin="round"/><path d="M0 0V${-h * 0.72}" stroke="#0d3f24" stroke-opacity=".3" stroke-width="3" stroke-linecap="round"/></g>`).join('')
export const CORONA = uri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-85 -112 170 116">${corona}</svg>`)

// La piña entera, con un cuadro de sudoku por cuerpo
const N = ['5', '', '2', '', '7', '', '9', '', '4']
const casillas = N.map((n, i) => { const x = -48 + (i % 3) * 33, y = 11 + ((i / 3) | 0) * 33; return `<rect x="${x}" y="${y}" width="30" height="30" rx="5" fill="${n ? '#fffaf0' : '#ffe9a6'}"/>${n ? `<text x="${x + 15}" y="${y + 24}" text-anchor="middle" font-family="Arial Rounded MT Bold,Arial,sans-serif" font-weight="900" font-size="25" fill="#5a2f06">${n}</text>` : ''}` }).join('')
export const PINA = uri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-85 -96 170 228"><g transform="translate(0 4) scale(.9)">${corona}</g><rect x="-62" y="-3" width="124" height="126" rx="34" fill="#f2a91c" stroke="#8a4d00" stroke-width="5"/><path d="M-59 30L-30 0M-59 60L0 0M30 122L59 92M0 122L59 62" stroke="#c97a08" stroke-width="4"/>${casillas}</svg>`)
