// Los cameos de la baraja Píxel: en cada figura, un tipo de videojuego de siempre con dibujos propios, y en los números, los juegos de la app.
// Se pintan en una pantalla de 40 × 37 casillas; en los dibujos, cada letra es un color de COLOR
export const ANCHO = 40, ALTO = 37
export const COLOR = { k: '#17122e', w: '#ffffff', r: '#f0364c', R: '#a5142e', o: '#ff9a2e', y: '#ffd23c', Y: '#d8930f', g: '#43c665', G: '#1f8243', b: '#3d7bff', B: '#2342b8', c: '#8fdcff', p: '#ff9dbb', P: '#8b4fe0', s: '#ffd0a6', S: '#d99a68', n: '#a55a2a', N: '#6b3517', a: '#c3cbdc', A: '#6f7894', m: '#fff1d2', l: '#a9c23f', d: '#24401c', h: '#f0b93c' }
export const abre = (f, eje) => f.map((r) => r + [...r].reverse().join('').slice(eje ? 1 : 0))

const LETRA = { A: '.x.x.xxxxx.xx.x', C: 'xxxx..x..x..xxx', H: 'x.xx.xxxxx.xx.x', I: 'xxx.x..x..x.xxx', L: 'x..x..x..x..xxx', O: 'xxxx.xx.xx.xxxx', R: 'xx.x.xxx.x.xx.x', S: 'xxxx..xxx..xxxx', T: 'xxx.x..x..x..x.', U: 'x.xx.xx.xx.xxxx', 0: 'xxxx.xx.xx.xxxx', 2: 'xxx..xxxxx..xxx', 7: 'xxx..x..x..x..x', '?': 'xxx..x.x.....x.', '!': '.x..x..x.....x.' }
const CORONA = abre(['k...k', 'kk.ky', 'kykyy', 'kyyyr', 'kyyyy', 'kkkkk'])

const SANTA = abre(['.......kk', '......kww', '.....krrr', '....krrrr', '...krrrrr', '..kwwwwww', '..kwwwwww', '..kksssss', '.kssswkss', '.kssswkss', '.ksssssss', '..knnnnnp', '..kwnnnnn', '..kwwwwkk', '...kwwwww', '.kkrkwwww', 'krrrrkwww', 'krrrbbkkk', 'kwwkbbybb', 'kwwkbbbbb', '.kk.kbbbb', '...knnnkk', '..knnnnk.', '..kkkkkk.'])
const PREGUNTA = ['kkkkkkkkkk', 'kyyyyyyyyk', 'kyynnnnyyk', 'kyynyynyyk', 'kyyyyynyyk', 'kyyyynnyyk', 'kyyyyyyyyk', 'kyyyynyyyk', 'kyyyyyyyyk', 'kkkkkkkkkk']
const TUBO = ['kkkkkkkkkkk', 'kgwgggggGGk', 'kgwgggggGGk', 'kkkkkkkkkkk', '.kwggggGGk.', '.kwggggGGk.', '.kwggggGGk.', '.kwggggGGk.', '.kwggggGGk.', '.kwggggGGk.']
const ELFO = abre(['........kk', '.......kww', '......krrr', '.....krrrr', '....krrrrr', '...kwwwwww', '...kwwwwww', 'kk.knnnnnn', 'ksskknnsnn', '.ksskssksn', '..kksskkss', '...kssksss', '...kpsssss', '....kssskk', '.....kkkkk', '...kkggkkk', '..kggggggg', '.ksswwwwww', '.ksskggggg', '..kkkwwwww', '....kggggg', '...kgggkgg', '....kkrkkk', '....kwwk..', '...krrrk..', '...kkkkk..'])
const BASTON = ['...k...', '..krk..', ...Array(3).fill(['.kkwrkk', '.kkrwkk', '.kkrwkk']).flat().map((f) => `..k${f.slice(3, 5)}k.`), 'kkkwakk', 'kyyyyyk', 'kkknkkk', '..knk..', '..kyk..', '..kkk..'].map((r) => r.slice(0, 7))
const ESCUDO = abre(['kkkkkk', 'kaaaaa', 'kabbbb', 'kabrrb', 'karrrr', 'karrrr', 'kabrrr', '.kabrr', '..kabr', '...kab', '....kk'], true)
const VIDA = ['.rr.rr.', 'rwrrrrr', 'rrrrrrr', '.rrrrr.', '..rrr..', '...r...']
const MARCIANO = [['g.g.g', '.gggg', 'xxxxx', 'xkkxx', 'xkkxx', 'xxxxx', '.x.x.', 'x.x..'], ['.gg.g', 'g.ggg', 'xxxxx', 'xkkxx', 'xkkxx', 'xxxxx', 'x.x.x', '.x...']].map((f) => abre(f, true))
const NAVE = abre(['.......w', '......ww', '......wa', '.....wwc', '.....wcc', '.r..wwcc', '.w.wwwaa', '.wwwwrww', 'wwwwrrww', 'ww.wwwaw', 'w...oo.o'], true)
const KART = abre(['.........kkkk', '.......kkgkgg', '........kgggg', '.......kyyyyy', '......kyyyyoy', '......kyoyyyy', '......kkkkkkk', '......kccwccc', '......kcwcccc', '......kkkkkkk', '......kyyoyyy', '....kkkkkkkkk', '..kkrrkrrrrrr', '.kAAkrkkkkkkk', 'kAAAkrrrwwrrr', 'kkAkkrrrwwrrr', 'kAAAkrrrrrrrw', 'kkAkkRRRRRRww', 'kAAAkyyRRRRRw', 'kkAkkyykkkkkk', '.kAAkRRaaaaaa', '..kk.kkkkkkkk'])
const FANTASMA = ['....rrrr....', '..rrrrrrww..', '.rrrrrr.ww..', '.wwwwwwww...', '.cccccccc...', 'cccccccccc..', 'ccwwkccwwk..', 'ccwwkccwwk..', 'ccwwwccwww..', 'cccccccccc..', 'cckckckccc..', 'cccccccccc..', 'cccccccccc..', 'cc.cccc.cc..', 'c...cc...c..']
const BICHO = abre(['..dddd', '.ddddd', 'dddddd', 'ddlldd', 'ddlldd', 'dddddd', 'ddddld', 'dddddl', '.ddddd', '..dd..'])
const PRINCESA = abre(['..........k', '.....kk..ky', '....kyykkyy', '....kyyyyyr', '....kyyyyyy', '...kkkkkkkk', '..khhhhhhhh', '.khhhhhhhhh', '.khhhhhhsss', '.khhhssssss', '.khhkkkksss', '.khhskwksss', '.khhskkksss', '.khhspsssss', '.khhhssssrr', '.khhhkssssr', '.khhhhkkkss', '.khhhkppkss', '.khhkpppppp', '..kkpppppyy', '..kppppppyR', '..kpppppppy'])
const JEFE = abre(['....k....kk', '...kyk..kyy', '...kyyk.kyy', '...kyyykyyy', '...kyyyyyyr', '...kyyyyyyy', '...kkkkkkkk', '..kwwwwwwww', '.kwwwwwwwww', '.kwwwwwwwww', '.kwkkkkkwww', '.kwkkrrkwww', '.kwkkrrkwwk', '.kwwkkkwwkk', '..kwwwwwwkk', '...kwwwwwww', '...kkwkwkwk', '...kwkwkwkw', '..kkkwwwwww', '.kPPwkkkkkk', 'kPPPPPPPPyy', 'kPPPPPPPPyk'])
const GORILA = abre(['......kkkkkk', '.....knnnnnn', '....knnnnnnn', '....knsssnss', '...kknsswkss', '..kSknsswkss', '..kkknssssss', '....ksssskss', '...kssssssss', '...kskkkkkkk', '...kskwwkwwk', '...ksskkkkkk', '..kkksssssss', '.knnnkkkkkkk', 'knnnnnkSSSSS', 'knnnnnkSSSSn', 'knnnnkSSSSSS', 'knnnnkSSSSSS', 'knnnnnkSSSSS', '.knnnnknnnnn', '.kSSSknnnnnn', '.kSSSknnkkkk', '..kkkSSSk...', '....kkkkk...'])
const BARRIL = abre(['...kkk', '..khhn', '.khnkh', 'khnhkh', 'kaaaaa', 'khnhkh', 'khnhkh', 'kaaaaa', '.khnkh', '..khhn', '...kkk'])

function pantalla(fondo, dibuja) {
  const g = Array.from({ length: ALTO }, () => Array(ANCHO).fill('.'))
  const punto = (x, y, c) => { if (c !== '.' && g[y]?.[x]) g[y][x] = c }
  const t = {
    punto,
    pon: (f, x, y, cambia = {}) => f.forEach((r, j) => [...r].forEach((c, i) => punto(x + i, y + j, cambia[c] || c))),
    caja: (x, y, w, h, c) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) punto(i, j, c) },
    texto: (s, x, y, c) => [...s].forEach((l, n) => [...(LETRA[l] || '')].forEach((v, i) => v === 'x' && punto(x + n * 4 + (i % 3), y + ((i / 3) | 0), c))),
    bola: (cx, cy, rx, ry, c, si = () => true) => { for (let j = 0; j < ALTO; j++) for (let i = 0; i < ANCHO; i++) if (((i + 0.5 - cx) / rx) ** 2 + ((j + 0.5 - cy) / ry) ** 2 <= 1 && si(i + 0.5 - cx, j + 0.5 - cy)) punto(i, j, c) },
  }
  dibuja(t)
  g[ALTO - 1] = g[ALTO - 2]
  return [fondo, g.map((r) => r.join(''))]
}

// n: 0 J, 1 Q, 2 K · palo: 0 ♠, 1 ♥, 2 ♣, 3 ♦. Los reyes llevan corona
const ESCENAS = [[
  // J♠ · El de los saltos y las tuberías, con Santa Bros
  () => pantalla('#8fc4ff', ({ pon, caja, punto }) => {
    caja(2, 7, 7, 2, 'w'); caja(4, 5, 4, 2, 'w'); caja(30, 11, 8, 2, 'w'); caja(32, 9, 4, 2, 'w')
    caja(0, 32, 40, 4, 'n'); caja(0, 31, 40, 1, 'g'); caja(0, 32, 40, 1, 'G')
    for (let i = 3; i < 40; i += 8) { punto(i, 34, 'N'); punto(i + 1, 34, 'N'); punto(i + 4, 35, 'N') }
    pon(TUBO, 28, 21); pon(PREGUNTA, 1, 11); pon(PREGUNTA.map((r) => r.replace(/[yn]/g, (c) => (c === 'n' ? 'N' : 'n'))), 40, 11)
    pon(['.kk.', 'kywk', 'kyyk', 'kyyk', 'kyyk', '.kk.'], 4, 3); pon(SANTA, 10, 7)
  }),
  // J♥ · El de los corazones: un elfo de Navidad con espada de caramelo
  () => pantalla('#7fd68b', ({ pon, caja, punto }) => {
    for (const [x, y] of [[2, 12], [35, 27], [4, 30], [31, 10], [24, 33]]) { punto(x, y, 'G'); punto(x + 1, y - 1, 'G'); punto(x + 2, y, 'G') }
    caja(0, 0, 40, 9, 'k'); pon(VIDA, 3, 1); pon(VIDA, 12, 1); pon(VIDA, 21, 1); pon(VIDA, 30, 1, { r: 'A', w: 'A' }); pon(VIDA.map((r) => r.slice(0, 4)), 30, 1)
    pon(BASTON, 31, 11); pon(ELFO, 11, 10); pon(ESCUDO, 5, 23)
  }),
  // J♣ · El de los marcianos, que aquí son piñas
  () => pantalla('#0c0922', ({ pon, caja, punto }) => {
    for (const [x, y] of [[1, 21], [37, 24], [6, 29], [33, 32], [25, 21], [12, 20], [38, 12]]) punto(x, y, 'A')
    ;[1, 15, 29].forEach((x, i) => { pon(MARCIANO[i % 2], x + 1, 1, { x: 'y' }); if (i !== 1) pon(MARCIANO[1 - (i % 2)], x + 1, 11, { x: 'o' }) })
    pon(['r...y...r', '.y..w..y.', '..w...w..', 'yw.....wy', '..w...w..', '.y..w..y.', 'r...y...r'], 16, 11)
    caja(20, 20, 1, 3, 'c'); caja(1, 24, 7, 3, 'g'); caja(3, 26, 3, 1, 'G'); caja(32, 24, 7, 3, 'g'); caja(34, 26, 3, 1, 'G')
    pon(NAVE, 13, 24)
  }),
  // J♦ · El de los karts, con la piña al volante
  () => pantalla('#8fc4ff', ({ pon, caja }) => {
    caja(0, 10, 40, 26, 'g'); for (let j = 10; j < 36; j++) { const a = 5 + ((j - 10) * 0.75 | 0), z = j % 6 < 3 ? 'r' : 'w'; caja(20 - a - 2, j, 2, 1, z); caja(20 + a, j, 2, 1, z); caja(20 - a, j, 2 * a, 1, 'A') }
    for (let i = 0; i < 40; i++) caja(i, 3 + (((i >> 1) + 0) % 2), 1, 2, (i >> 1) % 2 ? 'k' : 'w')
    caja(0, 7, 40, 1, 'k'); caja(1, 3, 2, 9, 'k'); caja(37, 3, 2, 9, 'k')
    pon(KART, 7, 13)
  }),
], [
  // Q♠ · La serpiente del móvil de antes, a punto de comerse una pica
  () => pantalla('#a9c23f', ({ pon, caja, texto }) => {
    texto('0027', 2, 1, 'd'); caja(1, 7, 38, 1, 'd'); caja(1, 34, 38, 1, 'd'); caja(1, 7, 1, 28, 'd'); caja(38, 7, 1, 28, 'd')
    const tramo = [[4, 30, 27, 3], [28, 24, 3, 9], [6, 24, 25, 3], [6, 16, 3, 11], [6, 16, 13, 3]]
    tramo.forEach(([x, y, w, h]) => caja(x, y, w, h, 'd'))
    for (let i = 7; i < 30; i += 4) { caja(i, 31, 1, 1, 'l'); caja(i + 1, 25, 1, 1, 'l') }
    pon(['.dddddd..', 'dddllddd.', 'dddlldddd', 'ddddddddd', 'ddddddlll', 'ddddddddd', '.dddddd..'], 16, 14)
    pon(['dd...dd', 'ddd.ddd', 'ddddddd', 'ddd.ddd', 'dd...dd'], 13, 9)
    pon(['...d...', '..ddd..', '.ddddd.', 'ddddddd', 'dd.d.dd', '..ddd..'], 29, 15)
  }),
  // Q♥ · La del laberinto: una piña que come bolitas y huye del fantasma
  () => pantalla('#0c0922', ({ pon, caja, bola, punto }) => {
    for (const y of [1, 3, 32, 34]) caja(0, y, 40, 1, 'b')
    caja(33, 7, 7, 1, 'b'); caja(33, 7, 1, 4, 'b'); caja(33, 10, 7, 1, 'b'); caja(33, 25, 7, 1, 'b'); caja(33, 25, 1, 4, 'b'); caja(33, 28, 7, 1, 'b')
    pon(FANTASMA, 0, 14)
    const boca = (x, y) => !(x > -2 && Math.abs(y) < (x + 2) * 0.62)
    bola(22, 20, 10, 10, 'y', boca); bola(22, 20, 10, 10, 'Y', (x, y) => boca(x, y) && (!((x + y + 60) % 6) || !((x - y + 60) % 6)))
    pon(['.g..g..g.', '.gg.g.gg.', '..ggggg..', '...GgG...'], 18, 7); caja(22, 12, 4, 4, 'w'); caja(24, 13, 2, 3, 'k')
    caja(29, 19, 2, 2, 'm'); pon(VIDA, 33, 17)
  }),
  // Q♣ · La mascota del llavero
  () => pantalla('#d5f5c8', ({ pon, caja, bola }) => {
    for (const [x, y] of [[2, 4], [34, 3], [1, 28], [35, 29]]) pon(['.g.', 'ggg', '.g.'], x, y)
    caja(18, 0, 4, 3, 'A'); bola(20, 19, 17.5, 17.5, 'k', (x, y) => y > 0 || (x / 16) ** 2 + (y / 17.5) ** 2 < 1); bola(20, 19, 16, 16.2, 'p', (x, y) => y > 0 || (x / 14.5) ** 2 + (y / 16) ** 2 < 1)
    caja(8, 8, 24, 19, 'k'); caja(9, 9, 22, 17, 'l'); pon(BICHO, 14, 15); pon(['dd...dd', 'ddd.ddd', 'ddddddd', 'ddd.ddd', 'dd...dd'], 13, 11); pon(['dd.dd', 'ddddd', '.ddd.', '..d..'], 25, 10)
    for (const x of [12, 18, 24]) pon(['.kkk.', 'kywyk', 'kyyyk', '.kkk.'], x - 0, 28)
  }),
  // Q♦ · La princesa, que nunca está en el castillo que toca
  () => pantalla('#ffc9a0', ({ pon, caja, texto }) => {
    for (const x of [0, 32]) { caja(x, 20, 8, 16, 'S'); for (let i = 0; i < 8; i += 4) caja(x + i, 18, 2, 2, 'S'); caja(x + 3, 24, 2, 4, 'k'); caja(x + 1, 31, 3, 1, 'n'); caja(x + 5, 29, 3, 1, 'n') }
    caja(2, 0, 36, 15, 'k'); caja(3, 0, 34, 14, 'w'); caja(27, 15, 3, 1, 'k'); caja(28, 14, 1, 1, 'w'); caja(28, 16, 1, 1, 'k')
    texto('OTRO', 5, 2, 'k'); texto('CASTILLO', 5, 8, 'k'); pon(PRINCESA, 9, 16)
  }),
], [
  // K♠ · El jefe final del juego de rol: huir no sirve
  () => pantalla('#5a3aa8', ({ pon, caja, texto }) => {
    caja(0, 17, 40, 8, 'B'); pon(JEFE, 17, 1)
    caja(1, 3, 15, 5, 'k'); caja(2, 4, 13, 3, 'w'); caja(2, 4, 11, 3, 'r'); caja(1, 9, 7, 2, 'y')
    caja(0, 19, 40, 18, 'k'); caja(1, 20, 38, 15, 'w'); caja(2, 21, 36, 13, 'B')
    pon(['y..', 'yy.', 'yyy', 'yy.', 'y..'], 5, 22); texto('LUCHAR', 11, 22, 'w'); texto('HUIR', 11, 28, 'c')
  }),
  // K♥ · El gorila de los barriles
  () => pantalla('#140d2e', ({ pon, caja, punto }) => {
    for (const x of [2, 36]) { for (let j = 0; j < 30; j++) { punto(x - 1, j, 'c'); punto(x + 2, j, 'c'); if (j % 4 === 1) { punto(x, j, 'c'); punto(x + 1, j, 'c') } } }
    caja(0, 30, 40, 1, 'r'); caja(0, 35, 40, 1, 'r'); for (let i = 0; i < 40; i++) { const z = i % 8; punto(i, 31 + (z < 4 ? z : 7 - z), 'r') }
    pon(GORILA, 8, 6); pon(CORONA, 15, 1); pon(BARRIL, 0, 19); pon(BARRIL, 28, 19)
  }),
  // K♣ · El de los cubos: verde, con mecha y con mucho genio
  () => pantalla('#8fc4ff', ({ pon, caja, punto }) => {
    caja(32, 3, 6, 6, 'y'); caja(1, 6, 9, 3, 'w'); caja(4, 4, 6, 2, 'w')
    caja(0, 28, 40, 8, 'n'); caja(0, 26, 40, 3, 'g'); for (let i = 0; i < 40; i += 4) { caja(i, 29, 2, 1, 'g'); caja((i * 3) % 40, 31 + (i % 3), 2, 2, 'N') }
    caja(8, 8, 24, 24, 'k'); caja(9, 9, 22, 22, 'g')
    for (const [x, y] of [[9, 9], [17, 11], [27, 9], [29, 17], [9, 21], [11, 27], [25, 27], [19, 9], [29, 25], [21, 29], [9, 15]]) caja(x, y, 2, 2, 'G')
    for (const x of [12, 23]) { caja(x, 14, 5, 5, 'k'); caja(x + 1, 15, 2, 2, 'w') }
    caja(12, 12, 3, 1, 'k'); caja(14, 13, 3, 1, 'k'); caja(25, 12, 3, 1, 'k'); caja(23, 13, 3, 1, 'k')
    caja(14, 22, 12, 6, 'k'); for (const x of [15, 19, 23]) { caja(x, 22, 2, 2, 'w'); caja(x, 26, 2, 2, 'w') }
    pon(CORONA, 11, 3); caja(27, 4, 1, 4, 'm'); pon(['.o.', 'oyo', '.r.'], 26, 1)
  }),
  // K♦ · El de encajar piezas: baja el rey y falta justo su hueco
  () => pantalla('#15103a', ({ pon, caja, punto }) => {
    const bloque = (i, y, c, s) => { caja(i * 5, y, 5, 5, s); caja(i * 5, y, 4, 4, c); caja(i * 5, y, 2, 1, 'w'); punto(i * 5, y + 1, 'w') }
    for (let i = 0; i < 8; i++) for (let j = 0; j < 7; j++) punto(i * 5, j * 5 + 2, 'B')
    const M = { r: ['r', 'R'], y: ['y', 'Y'], g: ['g', 'G'], b: ['b', 'B'], o: ['o', 'n'] }
    ;['o.......', 'oo.....b', 'yyr...gb', 'yyrr.ggb'].forEach((r, j) => [...r].forEach((c, i) => M[c] && bloque(i, j * 5 + 17, ...M[c])))
    caja(14, 9, 17, 7, 'k'); caja(19, 15, 7, 6, 'k'); caja(15, 10, 15, 5, 'P'); caja(20, 15, 5, 5, 'P'); caja(15, 10, 15, 1, 'p'); caja(15, 10, 1, 5, 'p')
    for (const x of [17, 25]) { caja(x, 11, 3, 3, 'w'); caja(x + 1, 12, 1, 2, 'k') }
    caja(21, 15, 3, 1, 'k'); caja(21, 16, 3, 1, 'r'); pon(CORONA, 17, 4)
  }),
]]
export const escena = (n, p) => ESCENAS[n][p]()

// Los juegos de la app, uno por número: jamón, botica, bomberos, paritorio, equipaje, la plaza, ???, Miss Paula y las uvas
export const APP = [
  ['.........kk.', '.......kkwwk', '......kSkwwk', '....kkSSSkk.', '..kkRRSSSk..', '.krrRRRSSk..', 'krrprrRRSk..', 'krprrprRRk..', 'krrprrrRk...', '.krrprrRk...', '..kkrrkk....', '....kk......'],
  ['.........kk.', '........kaak', '.......kkaak', '......kakkk.', '.....kwwak..', '....kwccak..', '...kwggck...', '..kwgggk....', '..kgggk.....', '..kkkk......', '.kk.........', 'k...........'],
  ['.....kk.....', '...kkyykk...', '..krryyrrk..', '.krwryyrrrk.', '.krrryyrrrk.', 'krrryyyyrrrk', 'krrykyykyrrk', 'krrryyyyrrrk', 'kkkkkkkkkkkk', 'kyyyyyyyyyyk', '.kkkkkkkkkk.'],
  ['....kkkk....', '...kaaaak...', '..kak..kak..', '..kak..kak..', '...kaaaak...', '.kkkkkkkkkk.', 'kbbccccccbbk', 'kbbbbbbbbbbk', '.kkkkkkkkkk.', '...khhhhk...', '...khhhhk...', '....kkkk....'],
  ['....kkkk....', '...kNNNNk...', '...kk..kk...', 'kkkkkkkkkkkk', 'knhnnnnnnhnk', 'knhnrrnnnhnk', 'knhnrrncchnk', 'knhnnnnccnnk', 'knhnnnnnnhnk', 'kNhNNNNNNhNk', 'kkkkkkkkkkkk', '.kk......kk.'],
  ['.kkkkkkkkkk.', 'kmmmmmmmmmSk', 'kSmmmmmmmmkk', '.kmnnnnnmmk.', '.kmmmmmmmmk.', '.kmnnnnnnmk.', '.kmmmmmmmmk.', '.kmnnnmrrmk.', '.kmmmmrrrrk.', 'kkmmmmmrrmkk', 'kSmmmmmrmrSk', '.kkkkkkkkkk.'],
  ['...kkkkkk...', '..kPPPPPPk..', '.kPPwwwwPPk.', '.kPwwPPwwPk.', '.kPPPPPwwPk.', '.kPPPPwwPPk.', '.kPPPwwPPPk.', '.kPPPPPPPPk.', '.kPPPwwPPPk.', '..kPPPPPPk..', '...kkkkkk...'],
  ['......kkk...', '.....kNkgk..', '.kkkkkNkkk..', 'krrrrkkrrrk.', 'krwwrrrrrrRk', 'krwrrrrrrrRk', 'krrrrrrrrrRk', 'krrrrrrrrRRk', '.krrrrrrrRk.', '.krrrrrrRRk.', '..kRRkkRRk..', '...kk..kk...'],
  ['.....kk.....', '....kNkkk...', '...kkNkggk..', '..kPPkkPPk..', '.kwPPPPwPPk.', '.kPPPkkPPPk.', '..kkPPPPkk..', '..kPPwPPPk..', '...kPPPPk...', '...kkPPkk...', '....kPPk....', '.....kk.....'],
]
