// Dibujos de Sudokupiña. Van como imagen (no como SVG suelto) porque el modo oscuro forzado de algunos móviles los oscurecía
const uri = (s) => `data:image/svg+xml,${encodeURIComponent(s)}`
const r1 = (n) => Math.round(n * 10) / 10

// Corona de hojas curvas, de fuera adentro. La base queda en el 0,0
const HOJAS = [[-66, 58, -14], [66, 58, 14], [-46, 78, -14], [46, 78, 14], [-27, 94, -11], [27, 94, 11], [-10, 104, -6], [11, 102, 7], [0, 112, 0]]
const TONOS = [['#1f7a48', '#0f4f2f'], ['#1f7a48', '#0f4f2f'], ['#2a9558', '#14633a'], ['#2a9558', '#14633a'], ['#38ad69', '#1a7747'], ['#38ad69', '#1a7747'], ['#4cc47c', '#239154'], ['#4cc47c', '#239154'], ['#6bdb95', '#2ba25f']]
const degradados = TONOS.map(([a, b], i) => `<linearGradient id="h${i}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`).join('')
const corona = HOJAS.map(([a, h, l], i) => `<g transform="rotate(${a})"><path d="M-13 8C${-22 + l * 0.2} ${r1(-h * 0.4)} ${l - 9} ${r1(-h * 0.8)} ${l} ${-h}C${l + 7} ${r1(-h * 0.74)} ${20 + l * 0.2} ${r1(-h * 0.4)} 13 8Z" fill="url(#h${i})" stroke="#0b3d24" stroke-width="3" stroke-linejoin="round"/><path d="M0 0Q${r1(l * 0.2)} ${r1(-h * 0.45)} ${r1(l * 0.8)} ${r1(-h * 0.78)}" stroke="#d9ffd9" stroke-opacity=".38" stroke-width="3" fill="none" stroke-linecap="round"/></g>`).join('')
export const CORONA = uri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-85 -116 170 122"><defs>${degradados}</defs>${corona}</svg>`)

// La piña con patas, por capas del mismo tamaño para poder moverlas por separado
const lienzo = (s) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 300"><defs>${degradados}<radialGradient id="c" cx=".36" cy=".22" r=".95"><stop stop-color="#ffe88a"/><stop offset=".5" stop-color="#ffbf2e"/><stop offset="1" stop-color="#e07f0c"/></radialGradient><clipPath id="k"><rect x="42" y="98" width="136" height="172" rx="52"/></clipPath></defs>${s}</svg>`
const T = 'stroke="#7a3f05" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"'
const N = ['5', '', '2', '', '7', '', '9', '', '4']
const cuadro = `<rect x="66" y="172" width="88" height="88" rx="17" fill="#a8610a"/>` + N.map((n, i) => { const x = 71 + (i % 3) * 27, y = 177 + ((i / 3) | 0) * 27; return `<rect x="${x}" y="${y}" width="24" height="24" rx="6" fill="${n ? '#fffaf0' : '#ffe4a0'}"/>${n ? `<text x="${x + 12}" y="${y + 19.5}" text-anchor="middle" font-family="Arial Rounded MT Bold,Arial,sans-serif" font-weight="900" font-size="21" fill="#5a2f06">${n}</text>` : ''}` }).join('')
let rombos = ''
for (let i = -6; i < 14; i++) rombos += `M${i * 24} 98l172 172M${i * 24 + 100} 98l-172 172`
const PIES = `<ellipse cx="86" cy="276" rx="21" ry="12" fill="#c4162c" ${T}/><ellipse cx="134" cy="276" rx="21" ry="12" fill="#c4162c" ${T}/>`
const CUERPO = `${PIES}<rect x="42" y="98" width="136" height="172" rx="52" fill="url(#c)"/><g clip-path="url(#k)"><path d="${rombos}" stroke="#b86a08" stroke-opacity=".42" stroke-width="3"/><path d="M42 200Q48 270 110 272Q172 270 178 190V280H42Z" fill="#a04e00" opacity=".2"/><ellipse cx="78" cy="118" rx="24" ry="9" fill="#fff" opacity=".45" transform="rotate(-24 78 118)"/></g><rect x="42" y="98" width="136" height="172" rx="52" fill="none" ${T}/>${cuadro}`
const MEJILLAS = '<ellipse cx="68" cy="152" rx="9" ry="6" fill="#ff7a5c" opacity=".7"/><ellipse cx="152" cy="152" rx="9" ry="6" fill="#ff7a5c" opacity=".7"/>'
const OJOS = [86, 134].map((x) => `<ellipse cx="${x}" cy="137" rx="11" ry="13" fill="#3a1c04"/><circle cx="${x + 4}" cy="132" r="4.4" fill="#fff"/><circle cx="${x - 4}" cy="142" r="2" fill="#fff"/>`).join('') + `<path d="M101 150Q110 163 119 150Z" fill="#8c1a22" stroke="#3a1c04" stroke-width="3" stroke-linejoin="round"/>`
const RISA = [86, 134].map((x) => `<path d="M${x - 11} 141Q${x} 124 ${x + 11} 141" fill="none" stroke="#3a1c04" stroke-width="5.5" stroke-linecap="round"/>`).join('') + `<path d="M97 149H123Q121 168 110 168Q99 168 97 149Z" fill="#8c1a22" stroke="#3a1c04" stroke-width="3" stroke-linejoin="round"/><path d="M103 164Q110 157 117 164Q110 169 103 164Z" fill="#ff8a94"/>`
const MANO = (x, y) => `<circle cx="${x}" cy="${y}" r="11" fill="#fffaf0" ${T}/>`
const BRAZO = `<path d="M176 192Q198 194 200 172" fill="none" stroke="#7a3f05" stroke-width="15" stroke-linecap="round"/><path d="M176 192Q198 194 200 172" fill="none" stroke="#f0a01c" stroke-width="8" stroke-linecap="round"/><g transform="rotate(14 200 160)"><path d="M192 176V106L200 90L208 106V176Z" fill="#e3273f" ${T}/><path d="M192 106L200 90L208 106Z" fill="#ffe2b0" ${T}/><path d="M197 97L200 90L203 97Z" fill="#3a1c04"/><rect x="192" y="170" width="16" height="12" rx="3" fill="#ffd9de" ${T}/><path d="M197 112V166" stroke="#fff" stroke-opacity=".5" stroke-width="3"/></g>${MANO(200, 164)}`
const SALUDO = `<path d="M44 192Q22 190 20 166" fill="none" stroke="#7a3f05" stroke-width="15" stroke-linecap="round"/><path d="M44 192Q22 190 20 166" fill="none" stroke="#f0a01c" stroke-width="8" stroke-linecap="round"/>${MANO(20, 158)}`
const PELO = `<g transform="translate(110 108) scale(.92)">${corona}</g>`
export const CAPAS = { pelo: uri(lienzo(PELO)), cuerpo: uri(lienzo(CUERPO + MEJILLAS)), ojos: uri(lienzo(OJOS)), risa: uri(lienzo(RISA)), saludo: uri(lienzo(SALUDO)), brazo: uri(lienzo(BRAZO)) }
export const PINA = uri(lienzo(PELO + SALUDO + CUERPO + MEJILLAS + OJOS + BRAZO))

// Noche de Navidad en el trópico: palmeras con luces, nieve y un resplandor detrás del tablero
const palma = (x, y, e, giro, color) => {
  let s = ''
  for (const a of [-168, -140, -108, -76, -46, -18, 12]) {
    let h = ''
    for (let t = 1; t <= 9; t++) { const p = t * 13, c = p * p * 0.0034, l = 34 - Math.abs(t - 4) * 3.4; h += `M${p} ${r1(c)}q${r1(l * 0.35)} ${r1(l * 0.5)} ${r1(l * 0.2)} ${r1(l)}q${r1(-l * 0.4)} ${r1(-l * 0.45)} ${r1(-l * 0.5)} ${r1(-l)}Z` }
    s += `<g transform="rotate(${a})${Math.abs(a) > 90 ? ' scale(1 -1)' : ''}"><path d="M0 0Q66 -4 124 52" fill="none" stroke="${color}" stroke-width="5" stroke-linecap="round"/><path d="${h}" fill="${color}"/></g>`
  }
  return `<g transform="translate(${x} ${y}) scale(${e})"><path d="M-7 0Q${giro * 34} 150 ${giro * 12 - 14} 420H${giro * 12 + 16}Q${giro * 34 + 18} 150 8 0Z" fill="${color}"/>${s}</g>`
}
// Luces de colores enrolladas al tronco
const luces = (x, y, e, giro) => Array.from({ length: 13 }, (_, i) => { const t = i / 12, a = 1 - t, cx = 2 * a * t * giro * 42 + t * t * (giro * 12 + 1) + (i % 2 ? 6 : -6), c = ['#ff4d62', '#ffd45a', '#4fc3ff', '#5fe08a'][i % 4], px = r1(x + cx * e), py = r1(y + (30 + t * 380) * e); return `<circle cx="${px}" cy="${py}" r="9" fill="${c}" opacity=".28"/><circle cx="${px}" cy="${py}" r="3.6" fill="${c}"/>` }).join('')
const regalo = (x, y, w, h, c, l) => `<g transform="translate(${x} ${y})"><rect width="${w}" height="${h}" rx="4" fill="${c}"/><rect x="${w / 2 - 4}" width="8" height="${h}" fill="${l}"/><rect x="-3" y="-7" width="${w + 6}" height="11" rx="3" fill="${c}"/><path d="M${w / 2} -7q-17 -17 -20 -4q0 6 20 4q17 -17 20 -4q0 6 -20 4" fill="none" stroke="${l}" stroke-width="5"/></g>`
let estrellas = ''
for (let i = 0; i < 46; i++) estrellas += `<circle cx="${(i * 97) % 390}" cy="${(i * 61) % 330}" r="${[0.8, 1.2, 1.7][i % 3]}" fill="#fff" opacity="${[0.35, 0.6, 0.85][(i * 7) % 3]}"/>`
export const FONDO = uri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 390 844" preserveAspectRatio="xMidYMax slice"><defs><linearGradient id="a" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#0a2350"/><stop offset=".4" stop-color="#0c5c7c"/><stop offset=".72" stop-color="#109486"/><stop offset="1" stop-color="#2bb38a"/></linearGradient><radialGradient id="b"><stop stop-color="#5ff0dc" stop-opacity=".42"/><stop offset="1" stop-color="#5ff0dc" stop-opacity="0"/></radialGradient><linearGradient id="n" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#e4f8f8"/><stop offset="1" stop-color="#8cc9d2"/></linearGradient></defs><rect width="390" height="844" fill="url(#a)"/>${estrellas}<circle cx="195" cy="350" r="330" fill="url(#b)"/><path d="M0 640Q90 584 190 628T390 604V844H0Z" fill="#0e7a78"/>${palma(34, 440, 1.15, 1, '#083f4e')}${palma(360, 490, 0.95, -1, '#083f4e')}${luces(34, 440, 1.15, 1)}${luces(360, 490, 0.95, -1)}<path d="M0 772Q100 738 210 768T390 756V844H0Z" fill="#7dbfca"/>${regalo(22, 768, 38, 32, '#d3263c', '#ffd45a')}${regalo(66, 780, 26, 22, '#ffc02e', '#c4162c')}${regalo(330, 762, 36, 36, '#1f9d63', '#fff3c4')}<path d="M0 798Q120 772 230 794T390 784V844H0Z" fill="url(#n)"/></svg>`)
