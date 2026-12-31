// Los dibujos de Piñaball: el fondo de la mesa (Sevilla de noche, el puente de Triana y el río), la Giralda y la tragaperras.
// SVG cargados como <img> para pintarlos en el canvas.
const uri = (vb, w, h, s) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" width="${w}" height="${h}">${s}</svg>`)}`
const N = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('')
const az = (i, k = 1) => { const x = Math.sin(i * 127.1 * k + 311.7) * 43758.5453; return x - Math.floor(x) } // azar fijo
const lin = (id, l, v = true) => `<linearGradient id="${id}" x1="0" y1="0" x2="${v ? 0 : 1}" y2="${v ? 1 : 0}">${l.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</linearGradient>`
const DENTRO = 'M14 760V496L38 456V408L14 372V205A196 196 0 0 1 406 205V760Z'

const fuego = (x, y, r, c) => `<g transform="translate(${x} ${y})" stroke="${c}" stroke-linecap="round" opacity=".5">${N(16, (i) => `<path d="M0 ${-r * 0.35}V${-r * (i % 2 ? 0.72 : 1)}" stroke-width="1.600" transform="rotate(${i * 22.5})"/>`)}<g fill="${c}" stroke="none">${N(16, (i) => `<circle cy="${-r * (i % 2 ? 0.84 : 1.14)}" r="1.500" transform="rotate(${i * 22.5})"/>`)}</g></g>`
const casas = N(17, (i) => { const x = i * 25 - 4, h = 18 + az(i) * 26; return `<path d="M${x} 446V${446 - h}${i % 3 ? `h25` : `l12.500 -7 12.500 7`}V446Z" fill="#101a3c"/>${N(4, (j) => (az(i * 7 + j, 2) > 0.45 ? `<rect x="${x + 4 + (j % 2) * 10}" y="${452 - h + Math.floor(j / 2) * 11}" width="4" height="5" fill="#ffc65a" opacity=".75"/>` : ''))}` })
const oro = `<g transform="translate(326 384)"><path d="M0 62V20h30V62Z" fill="#c98f35"/><path d="M0 20h4v-5h4v5h5v-5h4v5h5v-5h4v5h4v5H0Z" fill="#e8b85a"/><path d="M8 15V-2H22V15Z" fill="#d9a144"/><path d="M8-2h3v-4h3v4h3v-4h3v4h2v3H8Z" fill="#f0c56a"/><path d="M11-6q4-9 8 0Z" fill="#f7dc93"/><path d="M15-10v-6" stroke="#f7dc93" stroke-width="1.500"/><g fill="#5a3208"><rect x="6" y="30" width="4" height="8" rx="2"/><rect x="20" y="30" width="4" height="8" rx="2"/><rect x="13" y="46" width="4" height="8" rx="2"/></g></g>`
const puente = `<g>${N(3, (i) => { const x = 14 + i * 122; return `<path d="M${x} 500q61 -58 122 0" fill="none" stroke="#e9f0ff" stroke-opacity=".5" stroke-width="5"/>${N(3, (k) => { const s = k - 1, r = [11, 15, 11][k]; return `<circle cx="${x + 61 + s * 29}" cy="${470 + Math.abs(s) * 7 + 3}" r="${r * 0.72}" fill="none" stroke="#e9f0ff" stroke-opacity=".36" stroke-width="2.600"/>` })}<path d="M${x - 5} 500h10l3 44h-16Z" fill="#8f7a66"/>` })}<path d="M0 448H420V458H0Z" fill="#33457e"/><path d="M0 448H420" stroke="#ffd98a" stroke-width="1.600"/>${N(14, (i) => `<path d="M${20 + i * 29} 448v-13" stroke="#5f74b5" stroke-width="1.800"/><circle cx="${20 + i * 29}" cy="433" r="2.600" fill="#ffe6a8"/>`)}</g>`
const rio = N(46, (i) => `<path d="M${10 + az(i) * 390} ${530 + az(i, 3) * 170}h${8 + az(i, 5) * 30}" stroke="${['#ffce6b', '#7fd6ff', '#ff9a6a', '#bfe9ff'][i % 4]}" stroke-width="2" stroke-linecap="round" opacity="${0.12 + az(i, 7) * 0.25}"/>`)
const azulejo = (x, y) => `<g transform="translate(${x} ${y})"><rect width="14" height="14" fill="#f6f1df"/><path d="M7 1 13 7 7 13 1 7Z" fill="#1d62b8"/><circle cx="7" cy="7" r="2.600" fill="#ffcf4a"/><path d="M0 0h4L0 4ZM14 0v4l-4-4ZM0 14v-4l4 4ZM14 14h-4l4-4Z" fill="#2f9a6a"/></g>`

export const FONDO = uri('0 0 420 760', 1260, 2280, `<defs>${lin('c', [[0, '#060b26'], [0.35, '#132560'], [0.56, '#3a4a9c'], [0.595, '#d9744f'], [0.6, '#0c3350'], [0.75, '#0a4660'], [1, '#062436']])}${lin('r', [[0, '#1c4a78'], [0.3, '#0f3d63'], [1, '#062436']])}${lin('m', [[0, '#8f1024'], [0.5, '#c81d38'], [1, '#6a0a1a']])}${lin('l', [[0, '#1a0a12'], [1, '#3a1420']])}<radialGradient id="h"><stop offset="0" stop-color="#ff9a55" stop-opacity=".75"/><stop offset="1" stop-color="#ff9a55" stop-opacity="0"/></radialGradient><radialGradient id="v" cx=".5" cy=".45" r=".7"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></radialGradient><clipPath id="d"><path d="${DENTRO}"/></clipPath></defs>
<rect width="420" height="760" fill="url(#m)"/>${N(26, (i) => azulejo(-7, 214 + i * 21.3) + azulejo(413, 214 + i * 21.3))}
<g clip-path="url(#d)"><rect width="420" height="760" fill="url(#c)"/><ellipse cx="196" cy="446" rx="230" ry="96" fill="url(#h)" opacity=".7"/>
${N(70, (i) => `<circle cx="${14 + az(i) * 392}" cy="${10 + az(i, 2) * 380}" r="${0.5 + az(i, 3) * 1.1}" fill="#fff" opacity="${0.25 + az(i, 4) * 0.6}"/>`)}
<path d="M326 94a25 25 0 1 1-30 36a26 26 0 0 0 30-36Z" fill="#fff3cf"/>
${fuego(102, 96, 34, '#ff7fa8')}${fuego(196, 366, 26, '#ffd45a')}${fuego(330, 356, 22, '#7fe0ff')}${fuego(200, 175, 40, '#6f8cff')}
${casas}${oro}<rect y="446" width="420" height="314" fill="url(#r)"/>${rio}${puente}
<rect width="420" height="760" fill="url(#v)"/>
<path d="M379 215V760H406V205Z" fill="url(#l)"/>${N(9, (i) => `<path d="M385 ${300 + i * 34}l7-8 7 8" fill="none" stroke="#ffcf4a" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" opacity="${0.75 - i * 0.07}"/>`)}
<path d="M12 672L118 700 154 760H12ZM380 672L274 700 238 760H380Z" fill="#7a0d20"/><path d="M12 672L118 700 154 760M380 672L274 700 238 760" fill="none" stroke="#ffcf4a" stroke-width="3" stroke-linejoin="round"/></g>`)

// La Giralda: el campanario tapa la rampa por la que sube la bola. Ventanas en VENTANAS
export const VENTANAS = [[91, 300], [91, 272], [91, 244], [91, 216]]
export const GIRALDA = uri('0 0 90 230', 270, 690, `<defs>${lin('a', [[0, '#8f5a2c'], [0.3, '#e0a868'], [0.62, '#d2935a'], [1, '#7a4620']], false)}${lin('b', [[0, '#b98a52'], [0.4, '#ffe0a8'], [1, '#a0703a']], false)}</defs>
<g stroke="#3d1f0c" stroke-width="1.800" stroke-linejoin="round"><path d="M22 224V92H68V224H62V206Q45 188 28 206V224Z" fill="url(#a)"/>
<path d="M18 92h54v-7H18Z" fill="#ffe0a8"/><path d="M24 85V60H66V85Z" fill="url(#b)"/><path d="M20 60h50v-5H20Z" fill="#ffe0a8"/><path d="M31 55V40H59V55Z" fill="url(#b)"/><path d="M28 40h34v-4H28Z" fill="#ffe0a8"/><path d="M36 36V24H54V36Z" fill="url(#b)"/><path d="M36 24q9-13 18 0Z" fill="#2e7ab8"/><path d="M45 15V7" stroke-width="2.400" stroke="#ffd45a"/><path d="M41 9q5-9 8 0-3 4-8 0Z" fill="#ffd45a"/></g>
<g fill="#4a230c"><path d="M29 84V72a4 4 0 0 1 8 0V84ZM41 84V70a4 4 0 0 1 8 0V84ZM53 84V72a4 4 0 0 1 8 0V84ZM38 54V47a3 3 0 0 1 6 0v7ZM47 54V47a3 3 0 0 1 6 0v7Z"/></g><circle cx="45" cy="77" r="3" fill="#ffd45a"/>
<g fill="none" stroke="#8a4f22" stroke-width="1.300" opacity=".85">${N(4, (i) => `<path d="M27 ${104 + i * 24}l4-5 4 5-4 5ZM27 ${114 + i * 24}l4-5 4 5-4 5ZM55 ${104 + i * 24}l4-5 4 5-4 5ZM55 ${114 + i * 24}l4-5 4 5-4 5Z"/>`)}</g>
<g fill="#ffe0a8" stroke="#3d1f0c" stroke-width="1">${[96, 196].map((x) => `<path d="M22 ${x}h46v3H22Z"/>`).join('')}</g>`)

// La tragaperras: la bola se cuela por abajo y los rodillos se pintan encima, en RODILLOS
export const RODILLOS = [[285.500, 252], [301, 252], [316.500, 252]]
export const MAQUINA = uri('0 0 90 150', 270, 450, `<defs>${lin('a', [[0, '#ff5a78'], [0.5, '#d3163c'], [1, '#7a0720']])}${lin('b', [[0, '#fff3b0'], [0.5, '#ffc93a'], [1, '#b06f00']])}</defs>
<g stroke="#3d0611" stroke-width="1.800" stroke-linejoin="round"><path d="M18 144V44Q18 8 45 8T72 44V144H64V126Q45 108 26 126V144Z" fill="url(#a)"/><path d="M24 44Q24 15 45 15T66 44Z" fill="url(#b)"/><rect x="20" y="56" width="50" height="32" rx="6" fill="url(#b)"/><rect x="23" y="59" width="44" height="26" rx="4" fill="#fffaf0"/><path d="M38 59v26M52 59v26" stroke-width="1.200"/><path d="M72 84h6V60" fill="none" stroke="#dfe6f2" stroke-width="4"/><circle cx="78" cy="56" r="5.500" fill="#ffcf4a"/><rect x="24" y="94" width="42" height="13" rx="5" fill="#5a0618"/></g>
<path d="M29 40Q30 22 42 19" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".7"/>`)
export { DENTRO }
