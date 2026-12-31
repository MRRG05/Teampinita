// Píxel: la recreativa del bar. Cada dibujo es una rejilla de letras, y cada letra, un color; las simétricas se escriben por la mitad
import { svg } from '../cartas'

const T = '#17122e', TINTA = [T, '#e0223f'], C = ['#3a66f0', '#e8304c', '#26a653', '#f58a1f'], D = ['#2340b0', '#a8152f', '#14703a', '#b95a0c'], CIELO = ['#8fb8ff', '#ffb3bb', '#a5e8b4', '#ffd696'], NUBE = ['#c3d9ff', '#ffd6da', '#cff5d6', '#ffe9c4']
const abre = (f, eje) => f.map((r) => r + [...r].reverse().join('').slice(eje ? 1 : 0))
// Un solo trazo por color, juntando los píxeles seguidos de cada fila
function pinta(filas, x, y, u, col) {
  const t = {}
  filas.forEach((r, j) => { for (let i = 0; i < r.length;) { let n = i + 1; while (r[n] === r[i]) n++; if (r[i] !== '.') (t[r[i]] ||= []).push(`M${+(x + i * u).toFixed(2)} ${+(y + j * u).toFixed(2)}h${+((n - i) * u).toFixed(2)}v${u}h${+((i - n) * u).toFixed(2)}z`); i = n } })
  return Object.entries(t).map(([k, d]) => `<path d="${d.join('')}" fill="${col[k]}"/>`).join('')
}
const NUM = [
  ['.xxxx.', 'xx..xx', '....xx', '...xx.', '..xx..', '.xx...', 'xxxxxx'], ['.xxxx.', 'xx..xx', '....xx', '..xxx.', '....xx', 'xx..xx', '.xxxx.'], ['...xxx', '..xxxx', '.xx.xx', 'xx..xx', 'xxxxxx', '....xx', '....xx'], ['xxxxxx', 'xx....', 'xxxxx.', '....xx', '....xx', 'xx..xx', '.xxxx.'],
  ['.xxxx.', 'xx....', 'xxxxx.', 'xx..xx', 'xx..xx', 'xx..xx', '.xxxx.'], ['xxxxxx', '....xx', '...xx.', '..xx..', '..xx..', '..xx..', '..xx..'], ['.xxxx.', 'xx..xx', 'xx..xx', '.xxxx.', 'xx..xx', 'xx..xx', '.xxxx.'], ['.xxxx.', 'xx..xx', 'xx..xx', '.xxxxx', '....xx', '....xx', '.xxxx.'],
  ['.xx..xxxx.', 'xxx.xx..xx', '.xx.xx..xx', '.xx.xx..xx', '.xx.xx..xx', '.xx.xx..xx', '.xx..xxxx.'], ['....xx', '....xx', '....xx', '....xx', 'xx..xx', 'xx..xx', '.xxxx.'], ['.xxxx.', 'xx..xx', 'xx..xx', 'xx..xx', 'xx.xxx', 'xx..xx', '.xxx.x'], ['xx..xx', 'xx.xx.', 'xxxx..', 'xxx...', 'xxxx..', 'xx.xx.', 'xx..xx'], ['.xxxx.', 'xx..xx', 'xx..xx', 'xxxxxx', 'xx..xx', 'xx..xx', 'xx..xx'],
]
const PALOS = [
  ['......x', '.....xx', '....xxx', '...xxxx', '..xxxxx', '.xxxxxx', 'xxxxxxx', 'xxxxxxx', 'xxxxxxx', '.xxx.xx', '......x', '.....xx', '....xxx'],
  ['..xxx..', '.xxxxx.', 'xxxxxxx', 'xxxxxxx', 'xxxxxxx', 'xxxxxxx', '.xxxxxx', '..xxxxx', '...xxxx', '....xxx', '.....xx', '......x'],
  ['.....xx', '....xxx', '....xxx', '....xxx', '.xxx.xx', 'xxxxxxx', 'xxxxxxx', 'xxxxxxx', '.xxx.xx', '......x', '.....xx', '....xxx'],
  ['......x', '.....xx', '....xxx', '...xxxx', '..xxxxx', '.xxxxxx', 'xxxxxxx', '.xxxxxx', '..xxxxx', '...xxxx', '....xxx', '.....xx', '......x'],
].map((f) => abre(f, true))
// El palo grande, con luz arriba a la izquierda y sombra abajo a la derecha
const relieve = (f) => f.map((r, j) => [...r].map((x, i) => (x === '.' ? '.' : !f[j + 1]?.[i] || f[j + 1][i] === '.' || !r[i + 1] || r[i + 1] === '.' ? 's' : (f[j - 1]?.[i] || '.') === '.' && i < 6 && j ? 'l' : 'x')).join(''))
const LUZ = [[[3, 6], [2, 7]], [[2, 2], [3, 1], [2, 3]], [[2, 6], [2, 7]], [[4, 5], [3, 6]]]
const conLuz = (p) => { const f = relieve(PALOS[p]).map((r) => [...r]); LUZ[p].forEach(([i, j]) => { f[j][i] = 'w' }); return f.map((r) => r.join('')) }

const HEROE = abre(['.........kk', '.......kkcc', '......kcclc', '.....kkkkkk', '...kkgggggg', '..kgwwggggg', '..kgwgggggg', '..kgggggggg', '..kyyyyyyyy', '..kkkkkkkkk', '..kkkwwkkkk', '..kkkwwkkkk', '..kkkkkkkkk', '..kyyyyyyyy', '..kggkgkgkg', '..kgggkgkgk', '...kggggggg', '....kkkkkkk', '..kkccccccy', '.kcccccccyy', 'kddkccccyyy', 'kddkcccccyy'])
const PRINCESA = abre(['..........k', '.....kk..ky', '....kyykkyy', '....kyyyyyr', '....kyyyyyy', '...kkkkkkkk', '..khhhhhhhh', '.khhhhhhhhh', '.khhhhhhsss', '.khhhsssssss'.slice(0, 11), '.khhkkkksss', '.khhskwksss', '.khhskkksss', '.khhspsssss', '.khhhssssrr', '.khhhkssssr', '.khhhhkkkss', '.khhhkcckss', '.khhkcccccs', '..kkcccccyy', '..kccccccyk', '..kcccccccy'])
const JEFE = abre(['....k....kk', '...kyk..kyy', '...kyyk.kyy', '...kyyykyyy', '...kyyyyyyr', '...kyyyyyyy', '...kkkkkkkk', '..kwwwwwwww', '.kwwwwwwwww', '.kwwwwwwwww', '.kwkkkkkwww', '.kwkkrrkwww', '.kwkkrrkwwk', '.kwwkkkwwkk', '..kwwwwwwkk', '...kwwwwwww', '...kkwkwkwk', '...kwkwkwkw', '..kkkwwwwww', '.kcclkkkkkk', 'kccccccccyy', 'kddccccccyk'])
const PINA = abre(['......g', '...g..g', '...gg.g', '.g..ggg', '.ggggGg', '..gGGgG', '...kkkk', '..koooo', '.kooaoo', 'kooooao', 'koaokoo', 'koookoo', 'kpooooo', 'koaooko', 'kooaokk', '.koooao', '.kooaoo', '..kkooo', '....kkk'], true)
const LETRAS = { A: ['.x.', 'x.x', 'xxx', 'x.x', 'x.x'], E: ['xxx', 'x..', 'xx.', 'x..', 'xxx'], I: ['xxx', '.x.', '.x.', '.x.', 'xxx'], M: ['x...x', 'xx.xx', 'x.x.x', 'x...x', 'x...x'], N: ['x..x', 'xx.x', 'x.xx', 'x..x', 'x..x'], P: ['xx.', 'x.x', 'xx.', 'x..', 'x..'], R: ['xx.', 'x.x', 'xx.', 'x.x', 'x.x'], S: ['xxx', 'x..', 'xxx', '..x', 'xxx'], T: ['xxx', '.x.', '.x.', '.x.', '.x.'], U: ['x.x', 'x.x', 'x.x', 'x.x', 'xxx'], 1: ['.x.', 'xx.', '.x.', '.x.', 'xxx'], ' ': ['..', '..', '..', '..', '..'] }
const letrero = (t, cx, y, u, c) => { const f = [0, 1, 2, 3, 4].map((j) => [...t].map((l) => LETRAS[l][j]).join('.')); return pinta(f, cx - (f[0].length * u) / 2, y, u, { x: c }) }

// Esquinas en escalón
const caja = (x, y, w, h, u, c) => `<path d="M${x + 2 * u} ${y}H${x + w - 2 * u}v${u}h${u}v${u}h${u}V${y + h - 2 * u}h${-u}v${u}h${-u}v${u}H${x + 2 * u}v${-u}h${-u}v${-u}h${-u}V${y + 2 * u}h${u}v${-u}h${u}Z" fill="${c}"/>`
const todo = (x) => svg(`<g shape-rendering="crispEdges">${x}</g>`)
const BASE = caja(0.5, 0.5, 99, 139, 3, T) + caja(3.5, 3.500, 93, 133, 3, '#fffaf0')
const NUBES = [[9, 60], [72, 55]], nubes = (p) => NUBES.map(([x, y]) => `<path d="M${x} ${y + 4}h4v-4h10v4h6v4h-20Z" fill="${NUBE[p]}"/>`).join('')
const escena = (y, c) => `<path d="M3.500 ${y}H96.500V130.500h-3v3h-3v3H9.500v-3h-3v-3h-3Z" fill="${c}"/>`
export function carta(c) {
  const n = c % 13, p = (c / 13) | 0, k = TINTA[p % 2], u = n === 8 ? 4.4 : 5, indice = pinta(NUM[n], n === 8 ? 8.5 : 9.500, 9.500, u, { x: k })
  if (n > 8 && n < 12) return todo(`${BASE}${indice}${pinta(PALOS[p], 57, n === 9 ? 10 : 10, 2.6, { x: k })}${escena(50.5, CIELO[p])}<path d="M3.500 47.500h93v3h-93Z" fill="${T}"/>${nubes(p)}${escena(122.5, D[p])}<path d="M3.500 122.500h93v3h-93Z" fill="${C[p]}"/>${pinta({ 9: HEROE, 10: PRINCESA, 11: JEFE }[n], 6, 52.900, 3.8, { k: T, c: C[p], d: D[p], l: '#ffffffaa', g: '#c3cbdc', w: '#fff', y: '#ffcf33', s: '#ffd0a6', h: ['#4a2c1c', '#b8481c', '#241a22', '#f0b93c'][p], r: '#ff2f4c', p: '#ff8f9c' })}`)
  const f = conLuz(p), alto = f.length, g = 5
  return todo(`${BASE}${indice}${pinta(PALOS[p], 64, 11, 2.1, { x: k })}<path d="M22 124h56v3h-56Z" fill="#e6dcc8"/>${pinta(f, 50 - 6.500 * g, 118 - alto * g, g, { x: k, s: p % 2 ? '#a10f2b' : '#0a0719', l: p % 2 ? '#ff5c70' : '#3a3263', w: '#fff' })}${n === 12 ? letrero('1UP', 50, [84, 70, 84, 79][p], 2.6, '#ffd23c') : ''}`)
}
const ESTRELLAS = [[14, 30], [84, 26], [22, 52], [78, 48], [12, 78], [87, 74], [18, 100], [82, 98], [30, 38], [70, 34], [90, 110], [10, 114]]
export const dorso = () => todo(`${caja(0.5, 0.5, 99, 139, 3, T)}${caja(3.5, 3.5, 93, 133, 3, '#ffcf33')}${caja(6.5, 6.5, 87, 127, 3, '#251c57')}${ESTRELLAS.map(([x, y], i) => `<path d="M${x} ${y}h2v2h-2Z" fill="${['#fff', '#7fd4ff', '#ff8fd0'][i % 3]}"/>`).join('')}${letrero('TEAM', 50, 13, 2.4, '#7fd4ff')}${pinta(PINA, 50 - 6.500 * 4, 33, 4, { k: T, g: '#3fc46a', G: '#23914a', o: '#ffc52e', a: '#e8920e', p: '#ff8f6b' })}${letrero('PRESS START', 50, 119, 1.8, '#ff6fae')}`)
