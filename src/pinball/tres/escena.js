// Pinta la mesa de Piñaball en 3D. Como el pintor de siempre (pinta.js), no decide nada: mira la mesa (mesa.js) y pone luces, chispas y cámara con lo que esta avisa.
// Medidas de la mesa: (x, y) de mesa.js son (X = x - 210, Z = y). La Feria está ALZA por encima de Triana.
import { BufferAttribute, BufferGeometry, CanvasTexture, Color, DynamicDrawUsage, EquirectangularReflectionMapping, GreaterDepth, Group, InstancedBufferAttribute, InstancedBufferGeometry, InstancedMesh, LinearFilter, LinearMipmapLinearFilter, Matrix4, Mesh, MeshBasicMaterial, NeutralToneMapping, PerspectiveCamera, PlaneGeometry, Quaternion, RepeatWrapping, SRGBColorSpace, Scene, ShapeUtils, SphereGeometry, Sprite, SpriteMaterial, Vector2, Vector3, WebGLCubeRenderTarget, WebGLRenderTarget, WebGLRenderer } from 'three'
import { ALTO, AMIGOS, BARCO, BOVEDA, CARRILES, CASETA, CIFRAS, COCHES, DIANAS, FAROLES, GOLPES, GOMAS, GRITO, H, JEFE, LETRAS, MARTILLO, MOLINO, NORIA, OLE, PAREDES, R, RAILES, TOPES, TORRE, TRAGA } from '../mesa.js'
import { TIPOS } from '../bolas.js'
import { MALO, PINITA, simboloSrc } from '../../tiendaArt'
import { BOMBILLAS, FER, PARED_PORTADA, PORTADA, SUELO_FERIA, SUELO_TRIANA, TRI, pintaCielo } from './arte3d.js'
import { Obra, X0, arco } from './geo.js'
import { ACERO, ORO, R_NORIA, TIRA, barco, cabina, campana, carrete, caseta, coche, dibuja, disco, giralda, guia, letra, malo, martillo, moneda, pala, pieNoria, ruedaNoria, tragaperras } from './piezas.js'
import { LUCES, bolaMat, brilloMat, bulto, comun, luzMat, sueloMat } from './sombra.js'

const GORDA = 1.36 // la bola se pinta algo más grande de lo que es en las reglas, para que se vea bien en el móvil
const TAU = Math.PI * 2, LETRA = "'Lilita', system-ui, sans-serif", PI = Math.PI
export const ALZA = 64, MURO = 19
const foto = (src) => { const i = new Image(); i.src = src; return i }
const suave = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t) }
const miles = (n) => n.toLocaleString('es-ES'), co = new Color()
const M = new Matrix4(), Q = new Quaternion(), V = new Vector3(), S = new Vector3(), EY = new Vector3(0, 1, 0), EX = new Vector3(1, 0, 0), EZ = new Vector3(0, 0, 1)
const SITIOS = Array.from({ length: AMIGOS }, (_, i) => { const a = -PI / 2 + (i / AMIGOS) * TAU; return [196 + Math.cos(a) * 86, 470 + Math.sin(a) * 58] })
// A qué altura está el suelo en cada punto: Triana, la Feria, lo que cae de una a otra y la cuesta del carril de salida
export const suelo = (x, y) => (x > 378 ? ALZA * suave((310 - y) / 330) : y < 10 ? ALZA : 0)
// Altura de los raíles: [recorrido, altura]
const ALTURAS = { torre: [[0, 0], [60, 34], [120, 58], [190, 62], [250, 56], [330, 42], [450, 20], [560, 8], [640, 5]], petardo: [[0, 0], [60, 24], [110, 48], [210, 100], [330, 106], [420, 102], [500, 92]] }
const altura = (k, s) => { const l = ALTURAS[k]; let i = 1; while (i < l.length - 1 && l[i][0] < s) i++; const [a, b] = [l[i - 1], l[i]], t = Math.max(0, Math.min(1, (s - a[0]) / (b[0] - a[0]))); return a[1] + (b[1] - a[1]) * suave(t) }
const COCHE = ['#f02a4e', '#1f8fe8', '#ffb01f'], CAB = ['#ff4d6d', '#5ad1ff', '#ffd45a', '#3fe0a8'], FAROL = ['#ff4d6d', '#ffd45a', '#3fe0a8', '#ff9a3c', '#5ad1ff'], NEON = ['#ff5a8a', '#3fb8ff', '#ffc22e']
const FLECHAS = [[30, 356, 0, '#ff8a3c'], [91, 352, 0, '#ffc93a'], [301, 352, 0, '#ff6f91'], [362, 356, 0, '#5ad1ff'], [74, -262, 0, '#3fe0a8'], [196, -150, 0, '#ffd45a'], [318, -262, 0, '#5ad1ff']]

const textura = (c, o = {}) => Object.assign(new CanvasTexture(c), { colorSpace: SRGBColorSpace, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter }, o)
const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c }

// Los suelos llevan impresas las sombras de las paredes y de los juguetes: así no hay que calcularlas en cada imagen
function suelos(im) {
  const K = 3, pinta = (img, z, dy, extra) => {
    const c = lienzo(z.w * K, z.h * K), g = c.getContext('2d'); g.drawImage(img, 0, 0, c.width, c.height); g.scale(K, K); g.translate(-z.x, -z.y)
    const LEJOS = 3000, sombra = (f, alto, a, borroso) => { for (const q of [0.35, 0.7, 1]) { g.save(); g.shadowColor = `rgba(4,2,16,${a})`; g.shadowBlur = borroso * K; g.shadowOffsetX = (LEJOS + alto * 0.42 * q) * K; g.shadowOffsetY = alto * 0.38 * q * K; g.translate(-LEJOS, 0); g.fillStyle = g.strokeStyle = '#000'; f(g); g.restore() } }
    sombra((q) => { q.lineCap = 'round'; q.lineWidth = 6; q.beginPath(); for (const s of PAREDES) { if (s.a[0] === 406 || (s.a[1] < 0) !== (dy < 0)) continue; q.moveTo(...s.a); q.lineTo(...s.b) } q.stroke() }, 17, 0.4, 3)
    extra(sombra); return c
  }
  return {
    triana: pinta(im.triana, TRI, 1, (s) => {
      s((g) => { g.lineWidth = 9; g.beginPath(); g.arc(BOVEDA.x, BOVEDA.y, BOVEDA.r + 4, PI, 1.452 * PI); g.stroke(); g.beginPath(); g.arc(BOVEDA.x, BOVEDA.y, BOVEDA.r + 4, 1.548 * PI, TAU); g.stroke() }, 22, 0.5, 4)
      s((g) => { for (const x of [68, 278]) g.fillRect(x, 236, 46, 54) }, 60, 0.3, 8); s((g) => { for (const t of TOPES) { g.beginPath(); g.arc(t.x, t.y, 23, 0, TAU); g.fill() } }, 26, 0.42, 5)
      s((g) => { for (const t of GOMAS) { g.beginPath(); t.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...p)); g.fill() } }, 16, 0.4, 4); s((g) => { for (const d of DIANAS) g.fillRect(d.x - 3, d.y - 18, 6, 36) }, 20, 0.4, 3)
    }),
    feria: pinta(im.feria, FER, -1, (s) => {
      s((g) => { g.lineWidth = 9; g.beginPath(); g.arc(210, 205 - ALTO, 200, PI, TAU); g.stroke() }, 22, 0.5, 4)
      s((g) => { g.fillRect(49, -370, 52, 86); g.fillRect(291, -370, 52, 86) }, 46, 0.32, 8); s((g) => { g.fillRect(302, -322, 32, 8) }, 90, 0.25, 8)
      s((g) => { g.lineWidth = 7; g.beginPath(); g.moveTo(153, -212); g.lineTo(239, -212); g.stroke() }, 60, 0.3, 9)
    }),
  }
}

// La obra fija de cada piso, en una sola malla por piso
const deTriana = ([X, Z]) => [(X + X0 - TRI.x) / TRI.w, 1 - (Z - TRI.y) / TRI.h], deFeria = ([X, Z]) => [(X + X0 - FER.x) / FER.w, 1 - (Z - FER.y) / FER.h]
const px = (l) => l.map(([x, y]) => [x - X0, y]), LADO = ['#6a0d26', { rug: 0.35 }], TAPA = ['#ffffff', { rug: 0.3, luz: 0.06 }]
const filo = (o, l, h, r = 1.9) => o.de(...ORO).tubo(l.map(([x, y]) => [x - X0, h, y]), r, 6)
const aIzq = Math.atan2(25 - 205, 169 - 196), aDer = Math.atan2(25 - 205, 223 - 196)

function rellanos() { // lo macizo alrededor de cada piso, con su dibujo por encima
  const t = new Obra(), f = new Obra(), uT = { tapa: TAPA, uv: deTriana, b: 1.5 }, uF = { tapa: TAPA, uv: deFeria, b: 1.5 }
  t.de(...LADO).prisma(px([[-16, 790], [-16, 12], [157, 12], [166, 24], ...arco(196, 205, 182, aIzq, -PI, 26), [14, 205], [14, 372], [38, 408], [38, 456], [14, 496], [14, 790]]), 0, MURO, uT)
  t.prisma(px([[235, 12], [378, 12], [378, 205], ...arco(196, 205, 182, 0, aDer, 26).slice(1), [226, 24]]), 0, MURO, uT).prisma(px([[379, 372], [354, 408], [354, 456], [379, 496]]), 0, MURO, uT)
  t.prisma(px([[406, 790], [436, 790], [436, 310], [436, 200], [436, 100], [436, 12], [406, 12], [406, 100], [406, 200], [406, 310]]), 0, [ALZA + MURO, MURO, 12, 310], uT)
  t.de('#8a1530', { rug: 0.3 }); for (const s of [1, -1]) { const e = (l) => px(l.map(([x, y]) => [s > 0 ? x : 392 - x, y])); t.prisma(e([[46, 205], [114, 232], [114, 291], [68, 291], [68, 330], [46, 330]]), 0, MURO, { tapa: ['#a31c3c', { rug: 0.25 }], b: 1.5 }).prisma(e([[110, 291], [114, 291], [114, 326], [110, 326]]), 0, MURO, { b: 1, tapa: ORO }) }
  f.de(...LADO).prisma(px([[-16, 12], [-16, -600], [210, -600], [210, -551], ...arco(210, -355, 196, -PI / 2, -PI, 30).slice(1), [14, -130], [111, -64], [118, -40], [150, -12], [157, 12]]), ALZA, ALZA + MURO, uF)
  f.prisma(px([[210, -600], [436, -600], [436, 12], [406, 12], [406, -355], ...arco(210, -355, 196, 0, -PI / 2, 30).slice(1)]), ALZA, ALZA + MURO, uF).prisma(px([[378, 12], [378, -130], [281, -64], [274, -40], [242, -12], [235, 12]]), ALZA, ALZA + MURO, uF)
  return [t, f].map((o) => o.ordena().geometria())
}
function fija(A) {
  const t = new Obra(), f = new Obra(), r = A.r
  // filos dorados
  filo(t, [[14, 790], [14, 496], [38, 456], [38, 408], [14, 372], [14, 205], ...arco(196, 205, 182, -PI, aIzq, 26), [157, 13]], MURO); filo(t, [[235, 13], ...arco(196, 205, 182, aDer, 0, 26), [378, 205]], MURO)
  for (const s of [1, -1]) filo(t, [[46, 330], [46, 205], [114, 232], [114, 326]].map(([x, y]) => [s > 0 ? x : 392 - x, y]), MURO, 1.6)
  filo(f, [[157, 11], [150, -12], [118, -40], [111, -64], [14, -130], [14, -355], ...arco(210, -355, 196, -PI, 0, 48), [406, -355], [406, 12]], ALZA + MURO); filo(f, [[235, 11], [242, -12], [274, -40], [281, -64], [378, -130], [378, 0]], ALZA + MURO)
  // la pared entre la mesa y el carril de salida, que sube con la cuesta
  t.de('#c8203f', { rug: 0.25 }).tabique([378 - X0, 205], [378 - X0, 788], 2, 0, MURO, { tapa: ORO })
  { const x0 = 376.4 - X0, x1 = 379 - X0, al = (z) => Math.max(MURO, suelo(390, z) + 13), D = 10; for (let z = 320; z > -30; z -= D) { const w = z - D, a = al(z), b = al(w), y = z > 205 ? 0 : 0; t.de('#c8203f', { rug: 0.25 }).cara([x0, y, w], [x0, y, z], [x0, a, z], [x0, b, w], [-1, 0, 0]).cara([x1, y, z], [x1, y, w], [x1, b, w], [x1, a, z], [1, 0, 0]); t.de(...ORO).cara([x0 - 0.6, a, z], [x1 + 0.6, a, z], [x1 + 0.6, b, w], [x0 - 0.6, b, w], [0, 1, 0]) } }
  f.de('#c8203f', { rug: 0.25 }).tabique([378 - X0, -347], [378 - X0, -130], 2, ALZA, ALZA + MURO, { tapa: ORO })
  // guías y separadores sueltos
  PAREDES.slice(14).forEach((s) => {
    if (s.sitio) return; const arriba = s.a[1] < 0, o = arriba ? f : t, h = arriba ? ALZA : 0
    if (!arriba && s.a[0] > 44 && s.a[0] < 348 && s.a[1] >= 200 && s.a[1] <= 332 && !(s.a[0] > 120 && s.a[0] < 272)) return // ya están en el bloque de la torre y de la máquina
    if (!arriba && s.a[1] > 530 && s.a[1] < 590 && Math.abs(s.a[0] - 196) > 100 && Math.abs(s.a[0] - 196) < 130) return // gomas
    if (s.b[1] === 25 || (arriba && Math.abs(s.a[0] - 196) < 86 && s.a[1] > -140) || (arriba && s.a[1] === -130)) return
    const carril = s.a[1] === 82 || s.a[1] === 82 - ALTO
    if (carril) { o.de('#7fd0ff', { rug: 0.1, luz: 0.25 }).tabique([s.a[0] - X0, s.a[1]], [s.b[0] - X0, s.b[1]], s.g, h, h + 13, { tapa: ORO }); for (const p of [s.a, s.b]) o.de(...ACERO).torno([[3.4, h + 13], [3.4, h + 16], [2, h + 18], [0, h + 18.4]], p[0] - X0, p[1], 10) } else if (!arriba && s.a[1] > 530) o.de(...ACERO).tabique([s.a[0] - X0, s.a[1]], [s.b[0] - X0, s.b[1]], s.g, h + 4, h + 13) // los pasillos hacia las palas
  })
  for (const x of [42, 350]) for (const p of [[x, 548], [x, 612], [x < 196 ? 111 : 281, 646]]) t.de(...ACERO).cilindro(p[0] - X0, p[1], 0, 16, 2, 2, 8)
  // gomas: triángulo con su tapa de lunares, postes y goma blanca alrededor
  GOMAS.forEach((g) => {
    const cx = (g[0][0] + g[1][0] + g[2][0]) / 3, cy = (g[0][1] + g[1][1] + g[2][1]) / 3, m = (k) => g.map(([x, y]) => [cx + (x - cx) * k - X0, cy + (y - cy) * k])
    t.de('#8a0f2c', { rug: 0.3 }).prisma(m(0.72), 0, 11, { b: 0 }); t.de('#e01f45', { rug: 0.15 }).prisma(m(1.02), 13.5, 16.5, { b: 1, tapa: ['#ff3a5f', { rug: 0.12, luz: 0.12 }] })
    for (let i = 0; i < 5; i++) { const a = [[0.5, 0.25, 0.25], [0.25, 0.5, 0.25], [0.25, 0.25, 0.5], [0.34, 0.33, 0.33], [0.42, 0.42, 0.16]][i], x = g.reduce((s, p, j) => s + p[0] * a[j], 0), y = g.reduce((s, p, j) => s + p[1] * a[j], 0); t.de('#fff4e0', { rug: 0.2, luz: 0.1 }).cilindro(x - X0, y, 16.4, 16.9, 2.4, 2.4, 10) }
    for (const [x, y] of m(0.94)) t.de(...ACERO).torno([[2.2, 0], [2.2, 17], [3.2, 17], [3.2, 19], [0, 19.6]], x, y, 10)
    const v = m(1.02); t.de('#fff8ee', { rug: 0.6 }).tubo([...v, v[0], v[1]].map(([x, y]) => [x, 9, y]), 2, 6)
  })
  // pies de los topes
  TOPES.forEach((p, i) => { t.de('#1a1030', { rug: 0.5 }).torno([[24, 0], [24, 2], [20, 4]], p.x - X0, p.y, 28); t.de('#fff6ea', { rug: 0.2, luz: 0.1 }).torno([[17, 3], [15.5, 20]], p.x - X0, p.y, 24); for (let j = 0; j < 12; j++) { const a = (j / 12) * TAU; t.de(NEON[i], { rug: 0.3, luz: 0.5 }).tubo([[p.x - X0 + Math.cos(a) * 17.2, 4, p.y + Math.sin(a) * 17.2], [p.x - X0 + Math.cos(a) * 15.8, 19, p.y + Math.sin(a) * 15.8]], 0.9, 4) } })
  // dianas, molinillo y juguetes
  DIANAS.forEach((d, i) => { const s = i ? -1 : 1, x = d.x - X0 - s * 2; t.de('#0d6a48', { rug: 0.3 }).caja(x, 1, d.y, 5, 18, 37); t.de('#e9fff4', { rug: 0.2, luz: 0.2 }).caja(x + s * 2.2, 4, d.y, 1.4, 12, 30); t.de('#ff3a5f', { rug: 0.2, luz: 0.3 }).caja(x + s * 2.8, 6, d.y, 1, 8, 14) })
  for (const x of [15, 45]) t.de(...ACERO).cilindro(x - X0, MOLINO.y, 0, 15, 1.5, 1.5, 8)
  t.en(TORRE.x - X0, MURO - 1, 264, 0, (o) => giralda(o, r)); t.en(TRAGA.x - X0, MURO - 1, 264, 0, (o) => tragaperras(o, r))
  t.de('#ffffff', { rug: 0.5 }).cara([68 - X0, 0, 291.5], [114 - X0, 0, 291.5], [114 - X0, MURO, 291.5], [68 - X0, MURO, 291.5], [0, 0, 1], r.puertaG).cara([278 - X0, 0, 291.5], [324 - X0, 0, 291.5], [324 - X0, MURO, 291.5], [278 - X0, MURO, 291.5], [0, 0, 1], r.puertaT)
  f.en(CASETA.x - X0, ALZA, -325, 0, (o) => caseta(o, r, ['#2f9a6a', '#c81d38'], r.caseta)); f.con(new Matrix4().makeScale(-1, 1, 1).setPosition(MARTILLO.x - X0, ALZA, -325), (o) => caseta(o, r, ['#1d62b8', '#ffb52e'], r.puesto))
  f.en(MARTILLO.x - X0, ALZA, -318, 0, (o) => martillo(o, r)); f.en(NORIA.x - X0, ALZA, NORIA.y + 6, 0, (o) => pieNoria(o, 60))
  // el frente de la Feria, con sus rótulos, y el labio por donde cae la bola
  for (const [a, b] of [[-16, 157], [235, 378]]) t.de('#ffffff', { rug: 0.35, luz: 0.1 }).cara([a - X0, MURO - 1, 12.6], [b - X0, MURO - 1, 12.6], [b - X0, ALZA + MURO - 1, 12.6], [a - X0, ALZA + MURO - 1, 12.6], [0, 0, 1], r.frente)
  t.de('#3a0a1c', { rug: 0.4 }).cara([157 - X0, 0, 12], [235 - X0, 0, 12], [235 - X0, ALZA, 12], [157 - X0, ALZA, 12], [0, 0, 1]); t.de(...ORO).tubo([[155 - X0, ALZA, 12], [237 - X0, ALZA, 12]], 2.2, 8); for (const x of [156, 236]) t.tubo([[x - X0, 0, 13], [x - X0, ALZA + MURO, 13]], 2.4, 8)
  for (const [k, x] of [['FERIA', 84], ['TRIANA', 306]]) { t.de(...ORO).caja(x - X0, 28, 14, 92, 36, 3); t.de('#ffffff', { rug: 0.3, luz: 0.55 }).cara([x - X0 - 44, 30, 16], [x - X0 + 44, 30, 16], [x - X0 + 44, 62, 16], [x - X0 - 44, 62, 16], [0, 0, 1], r[k]) }
  // el puente de Triana, por delante de las palas: por debajo se va la bola al río
  const Z = 730, ARCOS = [[-182, -99], [-99, 71], [71, 168]]
  t.de('#4f6f8f', { metal: 0.7, rug: 0.35 })
  for (const z of [Z - 6, Z + 6]) for (const [a, b] of ARCOS) { const c = (a + b) / 2, w = (b - a) / 2, al = Math.min(22, w * 0.55); t.tubo(Array.from({ length: 19 }, (_, i) => { const u = (i / 18) * PI; return [c - Math.cos(u) * w, 2 + Math.sin(u) * al, z] }), 1.9, 6); for (const k of [-0.72, 0.72]) { const q = Math.abs(w * 0.16); t.tubo(Array.from({ length: 13 }, (_, i) => [c + k * w + Math.cos((i / 12) * TAU) * q * 0.8, 24 - q * 0.62 + Math.sin((i / 12) * TAU) * q * 0.62, z]), 1.1, 5) } }
  for (const x of [-99, 71]) t.de('#b9a68c', { rug: 0.6 }).caja(x, 0, Z, 11, 23, 20); t.de('#2c3f6a', { rug: 0.3, luz: 0.1 }).caja(-7, 24, Z, 356, 5, 30); t.de(...ORO).caja(-7, 29, Z - 14, 356, 2.4, 2).caja(-7, 29, Z + 14, 356, 2.4, 2)
  for (let i = 0; i < 24; i++) t.de(i % 2 ? '#f6f1df' : '#3f6fb8', { rug: 0.3 }).caja(-178 + i * 14.9, 29, Z, 14.9, 0.8, 24)
  t.de(...ORO).caja(-14, 29, Z, 156, 3, 31); t.de('#ffffff', { rug: 0.25, luz: 0.28 }).cara([-90, 32.4, Z + 14], [62, 32.4, Z + 14], [62, 32.4, Z - 14], [-90, 32.4, Z - 14], [0, 1, 0], r.pinaball)
  for (const x of [-160, -112, 84, 146]) t.de('#1a2140', { metal: 0.6, rug: 0.4 }).cilindro(x, Z, 29, 43, 1, 1, 6).de('#fff3c0', { luz: 1.6 }).bola(x, 45, Z, 3, 8)
  // la caja de la máquina: los largueros, que suben hacia el fondo, y la barra de delante
  for (const s of [-1, 1]) { const a = s < 0 ? -240 : 226; t.de('#3b0d1c', { rug: 0.25 }).prisma([[a, 800], [a + 14, 800], [a + 14, 12], [a, 12]], -60, [ALZA + 40, 32, 12, 800], { tapa: ['#5a1628', { rug: 0.16 }], b: 2.5 }); f.de('#3b0d1c', { rug: 0.25 }).prisma([[a, 12], [a + 14, 12], [a + 14, -612], [a, -612]], -60, [ALZA + 66, ALZA + 40, -612, 12], { tapa: ['#5a1628', { rug: 0.16 }], b: 2.5 }); for (const d of [0.5, 13.5]) { t.de(...ORO).tubo([[a + d, 32.5, 800], [a + d, ALZA + 40.5, 12]], 1.5, 6); f.de(...ORO).tubo([[a + d, ALZA + 40.5, 12], [a + d, ALZA + 66.5, -612]], 1.5, 6) } }
  t.de(...ORO).caja(-7, -40, 797, 466, 62, 12)
  // alambres de las dos rampas
  for (const [k, i0] of [['torre', 24], ['petardo', 0]]) {
    const l = RAILES[k], lado = (o, h) => l.slice(i0).map(([x, y, s], i) => { const q = l[Math.min(l.length - 1, i0 + i + 1)], p = l[Math.max(0, i0 + i - 1)], n = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [x - X0 - ((q[1] - p[1]) / n) * o, altura(k, s) + h, y + ((q[0] - p[0]) / n) * o] })
    t.de(...ACERO); for (const o of [-6, 6]) t.tubo(lado(o, 0), 1.5, 6); for (const o of [-9, 9]) t.tubo(lado(o, 8), 1.4, 6)
    const a = lado(-9, 8), b = lado(-6, 0), c = lado(6, 0), d = lado(9, 8); for (let i = 3; i < a.length - 1; i += 6) t.tubo([a[i], b[i], [(b[i][0] + c[i][0]) / 2, b[i][1] - 2.2, (b[i][2] + c[i][2]) / 2], c[i], d[i]], 1, 4)
    for (const i of k === 'torre' ? [14, 40, 62] : [18, 40, 62, 84]) if (b[i]) { const y0 = b[i][2] < 10 ? ALZA + (b[i][0] < -196 || b[i][2] > -130 ? MURO : 0) : b[i][0] < -196 || b[i][2] < 205 ? MURO : 0, m = [(b[i][0] + c[i][0]) / 2, (b[i][2] + c[i][2]) / 2]; if (b[i][1] - y0 > 8) t.cilindro(m[0], m[1], y0, b[i][1] - 2, 1.5, 1.5, 7) }
  }
  return [t, f].map((o) => o.ordena().geometria())
}
function planos() { // por donde rueda la bola
  const plano = (pts, h, uv) => { const g = new BufferGeometry(), P = [], U = [], q = px(pts); for (const t of ShapeUtils.triangulateShape(q.map((p) => new Vector2(...p)), [])) for (const i of t) { const p = q[i]; P.push(p[0], typeof h === 'function' ? h(pts[i]) : h, p[1]); U.push(...uv(p)) } g.setAttribute('position', new BufferAttribute(new Float32Array(P), 3)); g.setAttribute('uv', new BufferAttribute(new Float32Array(U), 2)); return g }
  const cuesta = (y0, y1, uv) => { const P = [], U = []; const n = Math.ceil((y1 - y0) / 12); for (let i = 0; i < n; i++) { const a = y0 + ((y1 - y0) * i) / n, b = y0 + ((y1 - y0) * (i + 1)) / n, q = [[379, a], [406, a], [406, b], [379, a], [406, b], [379, b]]; for (const [x, y] of q) { P.push(x - X0, suelo(390, y) + 0.3, y); U.push(...uv([x - X0, y])) } } const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(P), 3)); g.setAttribute('uv', new BufferAttribute(new Float32Array(U), 2)); return g }
  return { triana: plano([[10, 12], [410, 12], [410, 792], [10, 792]], 0, deTriana), cuestaT: cuesta(12, 330, deTriana), feria: plano([[12, -128], [12, -355], ...arco(210, -355, 199, -PI, 0, 40), [408, -30], [377, -30], [377, -128], [281, -63], [274, -39], [242, -11], [237, 12], [155, 12], [150, -11], [118, -39], [111, -63]], ALZA, deFeria), cuestaF: cuesta(-30, 12, deFeria) }
}

const IDEAS = new Map() // lo que ya se ha cargado una vez no se vuelve a cargar
const carga = async (src) => { if (!IDEAS.has(src)) IDEAS.set(src, (async () => { const i = foto(src); try { await i.decode() } catch { await new Promise((ok) => { if (i.complete) ok(); else i.onload = i.onerror = ok }) } return i })()); return IDEAS.get(src) }
export const hayWebGL = () => { try { const c = document.createElement('canvas'), g = c.getContext('webgl2'); if (!g) return false; g.getExtension('WEBGL_lose_context')?.loseContext(); return true } catch { return false } }

export class Pintor3D {
  constructor(canvas, caras, quieto = false) {
    this.c = canvas; this.quieto = quieto; this.srcs = caras; this.nitidez = 2; this.espejo = true; this.tipo = TIPOS[0]
    this.limpia()
  }
  limpia() {
    this.t = 0; this.chispas = []; this.textos = []; this.monedas = []; this.papeles = []; this.luz ||= {}; this.golpe = { x: 0, z: 0, vx: 0, vz: 0 }; this.destello = 0; this.fogon = -9; this.colorDestello = new Color('#fff0c0'); this.piso = 1; this.asoma = 0
    this.sale = 0; this.gira = null; this.tocado = 0; this.bolas = new Map(); this.camP = null; this.letra = LETRAS.map(() => 0); this.topeSube = [0, 0, 0]; this.fuegos = []; this.placaV = null; this.calma = 0; this.rot?.forEach((r) => { r.v = null; r.s.visible = false })
  }
  async listo() {
    const ks = ['pina', 'estrella', 'campana', 'regalo', 'bonus'], [triana, feria, portada, pinita, mal, ...resto] = await Promise.all([SUELO_TRIANA, SUELO_FERIA, PORTADA, PINITA, MALO, ...ks.map(simboloSrc), ...this.srcs.flatMap((c) => [c.idle, c.happy || c.idle])].map(carga))
    await document.fonts?.load(`20px ${LETRA}`, 'PIÑAÉ¡').catch(() => {})
    const im = { triana, feria, portada, pinita, malo: mal }; ks.forEach((k, i) => (im[k] = resto[i])); const caras = this.srcs.map((_, i) => ({ idle: resto[ks.length + i * 2], happy: resto[ks.length + i * 2 + 1] }))
    if (!this.muerto) this.monta(im, caras)
  }

  monta(im, caras) {
    const R3 = (this.R = new WebGLRenderer({ canvas: this.c, antialias: true, alpha: false, powerPreference: 'high-performance', stencil: false }))
    R3.toneMapping = NeutralToneMapping; R3.toneMappingExposure = 1; R3.info.autoReset = false; const aniso = Math.min(8, R3.capabilities.getMaxAnisotropy())
    const esc = (this.esc = new Scene()), A = (this.A = dibuja(im, caras)), sue = suelos(im), r = A.r
    this.cam = new PerspectiveCamera(32, 1, 60, 4200); this.cam2 = new PerspectiveCamera(32, 1, 60, 4200); this.cam2.matrixWorldAutoUpdate = false
    const at = (this.at = textura(A.c, { anisotropy: aniso })), mT = textura(sue.triana, { anisotropy: aniso }), mF = textura(sue.feria, { anisotropy: aniso }), cielo = textura(pintaCielo(lienzo(2, 2)), { mapping: EquirectangularReflectionMapping, wrapS: RepeatWrapping })
    const cubo = new WebGLCubeRenderTarget(256).fromEquirectangularTexture(R3, cielo); cielo.dispose(); comun.cielo.value = cubo.texture; this.suelta = [at, mT, mF, cubo] // el cielo que se refleja, en un cubo: mirarlo cuesta mucho menos
    this.fondo(esc)
    // las capas dicen qué se refleja en cada suelo: 1, lo de Triana; 2, lo de la Feria
    const pon = (geo, mat, capa = 1, x = 0, y = 0, z = 0) => { const m = new Mesh(geo, mat); m.position.set(x, y, z); m.layers.enable(capa); esc.add(m); return m }, B = (this.B = bulto()); B.uniforms.atlas.value = at
    const con = (tex) => { const b = bulto(); b.uniforms.atlas.value = tex; return b }
    const [rt, rf] = rellanos(), [ot, of] = fija(A), p = planos(), sT = (this.sT = sueloMat(mT, { rio: { value: 1 } })), sF = (this.sF = sueloMat(mF)), solo = (g, m) => { const x = pon(g, m, 0); x.layers.set(0); x.renderOrder = 0.5; return x } // los suelos, después de lo que los tapa
    pon(rt, con(mT)); pon(rf, con(mF), 2); pon(ot, B); pon(of, B, 2)
    solo(p.triana, sT); solo(p.feria, sF); const c1 = sueloMat(mT), c2 = sueloMat(mF); solo(p.cuestaT, c1); solo(p.cuestaF, c2)
    // la portada, al fondo
    const cp = lienzo(1356, 786); cp.getContext('2d').drawImage(im.portada, 0, 0, 1356, 786); const tp = textura(cp, { anisotropy: aniso }); this.suelta.push(tp)
    const op = new Obra(); op.de('#ffffff', { rug: 0.5, luz: 0.55 }).cara([-226, 0, 0], [226, 0, 0], [226, 262, 0], [-226, 262, 0], [0, 0.35, 0.94], [0, 0, 1, 1]); const zP = (this.zP = -606); pon(op.geometria(), con(tp), 2, 0, ALZA + 6, zP)

    // ——— lo que se mueve ———
    const inst = (geo, n, capa = 1, mat = B) => { const m = new InstancedMesh(geo, mat, n); m.instanceMatrix.setUsage(DynamicDrawUsage); m.frustumCulled = false; m.layers.enable(capa); esc.add(m); return m }
    const trozos = (m, n) => { const a = new InstancedBufferAttribute(new Float32Array(n * 4), 4); a.setUsage(DynamicDrawUsage); m.geometry.setAttribute('trozo', a); return a }
    const BT = (this.BT = bulto({}, { defines: { TROZO: 1 } })); BT.uniforms.atlas.value = at; BT.vertexShader = BT.vertexShader.replace('varying vec2 vU;', 'varying vec2 vU; attribute vec4 trozo;').replace('vU = uv;', 'vU = uv.x < 0. ? uv : mix(trozo.xy, trozo.zw, uv);')
    this.palasT = inst(pala(), 2); this.palasF = inst(this.palasT.geometry, 2, 2)
    this.discosT = inst(disco(), 3, 1, BT); this.trT = trozos(this.discosT, 3); this.discosF = inst(disco(), 3, 2, BT); this.trF = trozos(this.discosF, 3)
    this.letras = inst(letra(), 5, 1, BT); const tl = trozos(this.letras, 5); LETRAS.forEach((l, i) => tl.setXYZW(i, ...r[`t${l.l}`]))
    this.coches = inst(coche(), 3, 2); this.coches.instanceMatrix.needsUpdate = true; this.coches.instanceColor = new InstancedBufferAttribute(new Float32Array(9), 3)
    this.rueda = pon(ruedaNoria(), B, 2, NORIA.x - X0, ALZA + 60, NORIA.y + 6); this.cabinas = inst(cabina(), 8, 2); CAB.concat(CAB).forEach((c, i) => this.cabinas.setColorAt(i, co.set(c)))
    this.carretes = inst(carrete(r), 3); this.campana = pon(campana(), B, 2, MARTILLO.x - X0, ALZA + 128, -299)
    const pal = new Obra(); pal.de(...ACERO).tubo([[0, 0, 0], [0, 26, 0]], 1.5, 6).de('#ff2a4e', { rug: 0.15, luz: 0.2 }).bola(0, 29, 0, 4.2, 10); this.palanca = pon(pal.geometria(), B, 1, TRAGA.x - X0 + 26, MURO + 18, 266)
    const ma = malo(); this.malo = new Group(); esc.add(this.malo); const mm = new Mesh(ma.geo, B), cm = new PlaneGeometry(26, 26), cg = new Obra(); cg.de('#ffffff', { rug: 0.7, luz: 1.1 }).con(ma.cara, (q) => q.cara([-13.4, -13.4, 7], [13.4, -13.4, 7], [13.4, 13.4, 7], [-13.4, 13.4, 7], [0, 0, 1], r.malo)); cm.dispose(); const mc = new Mesh(cg.geometria(), B); for (const x of [mm, mc]) { x.layers.enable(1); this.malo.add(x) } this.malo.visible = false
    this.barco = pon(barco(), B); this.barco.visible = false
    const mo = new Obra(); mo.de('#ff3a5f', { rug: 0.2, luz: 0.2 }).caja(0, -10, 0, 25, 20, 1.6).de('#ffe27a', { rug: 0.2, luz: 0.3 }).caja(0, -7, 0, 17, 3, 2.2).caja(0, 4, 0, 17, 3, 2.2); this.molino = pon(mo.geometria(), B, 1, MOLINO.x - X0, 12, MOLINO.y)
    const ti = new Obra(); ti.con(new Matrix4().makeRotationX(PI / 2), (q) => q.de(...ACERO).torno([[5.5, 0], [6, 2], [6, 5], [2.4, 6], [2.4, 70], [0, 70]], 0, 0, 14).de('#ff2a4e', { rug: 0.2 }).torno([[3, 60], [7, 62], [8, 66], [6, 70], [0, 72]], 0, 0, 14)); this.tirador = pon(ti.geometria(), B, 1, 392 - X0, R, 700)
    const mu = new Obra(); mu.de('#c9d2e6', { metal: 1, rug: 0.25 }).tubo(Array.from({ length: 91 }, (_, i) => [Math.cos(i * 0.62) * 5.2, Math.sin(i * 0.62) * 5.2, i / 90]), 0.85, 5); this.resorte = pon(mu.geometria(), B, 1, 392 - X0, R, 706)
    this.guia = pon(guia(), B, 1); this.guia.layers.set(0); this.guia.visible = false
    this.mon = inst(moneda(r), 40, 1); this.pap = inst(new Obra().de('#ffffff', { rug: 0.6, luz: 0.5 }).cara([-2.4, -1.6, 0], [2.4, -1.6, 0], [2.4, 1.6, 0], [-2.4, 1.6, 0], [0, 0, 1]).geometria(), 140, 2); this.pap.instanceColor = new InstancedBufferAttribute(new Float32Array(420), 3); this.mon.count = this.pap.count = 0
    // bolas: la de cromo, su silueta cuando algo la tapa y su sombra
    const ge = new SphereGeometry(R + 0.9, 28, 20), cajas = {}; this.bolaM = Array.from({ length: 4 }, () => { const b = new Mesh(ge, bolaMat(mT, mF)), s = new Mesh(ge, new MeshBasicMaterial({ color: '#dfe9ff', transparent: true, opacity: 0.45, depthFunc: GreaterDepth, depthWrite: false })); b.renderOrder = 10; b.scale.setScalar(GORDA); s.scale.setScalar(GORDA); b.layers.enable(1); b.layers.enable(2); s.renderOrder = 8; b.visible = s.visible = false; esc.add(b, s); return { b, s } }); void cajas
    // luces del tablero
    const L = (this.L = []), q = new PlaneGeometry(1, 1).rotateX(-PI / 2), luz = (id, x, y, w, h, t, color, a = 0) => { L.push({ id, x, y, w, h, t, color, a: 0, giro: a }); return L.length - 1 }
    CARRILES.forEach((c, i) => luz(`cifra${i}`, c.x, c.y + 31, 21, 21, r[`l${CIFRAS[i]}`], '#ffe27a')); OLE.forEach((c, i) => luz(`ole${i}`, c.x, c.y, 21, 21, r[`l${GRITO[i]}`], '#ffe27a')); LETRAS.forEach((l, i) => luz(`letra${i}`, l.x, l.y + 21, 17, 17, r[`l${l.l}`], '#ffcf3a'))
    FAROLES.forEach((f, i) => luz(`farol${i}`, f.x, f.y, 32, 32, r[`l${f.l}`], FAROL[i])); FLECHAS.forEach(([x, y, a, c], i) => luz(`flecha${i}`, x, y, 17, 23, r.flecha, c, a))
    SITIOS.forEach(([x, y], i) => luz(`cara${i}`, x, y, 27, 27, r[`c${i}`], '#ffffff')); luz('salvo', 196, 700, 74, 17, r.salvo, '#8affc8')
    ;[[14, '#5ad1ff'], [41, '#ffd45a']].forEach(([, c], k) => { for (const s of [0, 1]) luz(`pasillo${k}${s}`, s ? 392 - (k ? 56 : 28) : k ? 56 : 28, 590, 14, 14, r.punto, c) })
    const gl = new InstancedBufferGeometry(); gl.index = q.index; gl.attributes.position = q.attributes.position; gl.attributes.uv = q.attributes.uv; gl.instanceCount = L.length
    const im4 = new Float32Array(L.length * 16), tz = new Float32Array(L.length * 4); this.Lc = new InstancedBufferAttribute(new Float32Array(L.length * 4), 4); this.Lc.setUsage(DynamicDrawUsage)
    L.forEach((l, i) => { M.compose(V.set(l.x - X0, (l.y < 0 ? ALZA : 0) + 0.4, l.y), Q.setFromAxisAngle(EY, -l.giro), S.set(l.w, 1, l.h)).toArray(im4, i * 16); tz.set(l.t, i * 4); l.c = new Color(l.color); this.luz[l.id] = l })
    gl.setAttribute('instanceMatrix', new InstancedBufferAttribute(im4, 16)); this.Lt = new InstancedBufferAttribute(tz, 4); gl.setAttribute('trozo', this.Lt); gl.setAttribute('color', this.Lc); const lm = luzMat(); lm.uniforms.atlas.value = at; lm.defines = { USE_INSTANCING: '' }; const ml = new Mesh(gl, lm); ml.frustumCulled = false; ml.renderOrder = 1; esc.add(ml)
    // la plaza del medio del óvalo: por cuánto se multiplica y cuántos van
    this.medC = lienzo(384, 224); this.medT = textura(this.medC); this.suelta.push(this.medT); const me = new Mesh(new PlaneGeometry(108, 63).rotateX(-PI / 2), new MeshBasicMaterial({ map: this.medT, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); me.position.set(196 - X0, 0.5, 470); me.renderOrder = 1; esc.add(me)
    // sombras de lo que se mueve
    const so = new InstancedBufferGeometry(); so.index = q.index; so.attributes.position = q.attributes.position; so.attributes.uv = q.attributes.uv; this.So = new InstancedBufferAttribute(new Float32Array(12 * 16), 16); this.So.setUsage(DynamicDrawUsage); so.setAttribute('instanceMatrix', this.So); so.setAttribute('trozo', new InstancedBufferAttribute(new Float32Array(Array.from({ length: 12 }, () => r.sombra).flat()), 4)); this.Sc = new InstancedBufferAttribute(new Float32Array(48), 4); so.setAttribute('color', this.Sc)
    const sm = luzMat(); sm.uniforms.atlas.value = at; sm.defines = { USE_INSTANCING: '' }; sm.fragmentShader = sm.fragmentShader.replace(/void main\(\) \{[^]*$/, 'void main() { gl_FragColor = vec4(.01, .005, .03, texture2D(atlas, vU).a * vC.a); }'); this.sombras = new Mesh(so, sm); this.sombras.frustumCulled = false; this.sombras.renderOrder = 2; esc.add(this.sombras)
    // resplandores y bombillas
    const n = (this.nB = 620), br = new InstancedBufferGeometry(), pl = new PlaneGeometry(1, 1); br.index = pl.index; br.attributes.position = pl.attributes.position; this.Bs = new InstancedBufferAttribute(new Float32Array(n * 4), 4); this.Bc = new InstancedBufferAttribute(new Float32Array(n * 4), 4); for (const a of [this.Bs, this.Bc]) a.setUsage(DynamicDrawUsage); br.setAttribute('sitio', this.Bs); br.setAttribute('color', this.Bc); this.br = br
    const mb = new Mesh(br, brilloMat()); mb.frustumCulled = false; mb.renderOrder = 9; mb.layers.enable(1); mb.layers.enable(2); esc.add(mb)
    const enA = (n, cx, cy, ra, a0, a1, h) => Array.from({ length: n }, (_, i) => { const a = a0 + ((a1 - a0) * i) / (n - 1); return [cx - X0 + Math.cos(a) * ra, h, cy + Math.sin(a) * ra] }), fila = (n, a, b) => Array.from({ length: n }, (_, i) => a.map((v, j) => v + ((b[j] - v) * i) / (n - 1)))
    const medio = Array.from({ length: 11 }, (_, i) => { const a = (i / 10) * PI; return [TRAGA.x - X0 + Math.cos(a) * 24, MURO + 46 + Math.sin(a) * 23, 285] })
    this.bom = [BOMBILLAS.map(([x, y]) => [x, ALZA + 6 + PARED_PORTADA.y - y, zP + 3]), enA(34, 210, -355, 203, PI, TAU, ALZA + MURO + 2), [...enA(13, 196, 205, 190, PI, aIzq + TAU, MURO + 2), ...enA(13, 196, 205, 190, aDer + TAU, TAU, MURO + 2)], medio, [...fila(8, [84 - X0 - 42, 65.500, 15], [84 - X0 + 42, 65.500, 15]), ...fila(8, [306 - X0 - 42, 65.500, 15], [306 - X0 + 42, 65.500, 15])]]
    const nb = this.bom.reduce((a, l) => a + l.length, 0), bm = (this.bombi = new InstancedMesh(new SphereGeometry(2.1, 8, 6), new MeshBasicMaterial({ toneMapped: false }), nb)); let k = 0; this.bom.forEach((l, j) => l.forEach((p) => { M.makeTranslation(...p).scale(S.setScalar(j ? 1 : 0.95)); bm.setMatrixAt(k, M); bm.setColorAt(k++, co.set('#ffd98a')) })); bm.frustumCulled = false; bm.layers.enable(1); bm.layers.enable(2); esc.add(bm)
    // puntos que suben: un puñado de rótulos que se reutilizan
    this.rot = Array.from({ length: 9 }, () => { const c = lienzo(256, 72), t = textura(c, { generateMipmaps: false, minFilter: LinearFilter }), s = new Sprite(new SpriteMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false, toneMapped: false })); s.visible = false; s.renderOrder = 12; esc.add(s); this.suelta.push(t); return { c, t, s, v: null } })
    this.esp = new WebGLRenderTarget(4, 4, { depthBuffer: true }); this.suelta.push(this.esp)
    for (const s of [sT, sF]) s.uniforms.espejo.value = this.esp.texture
    this.pendiente && this.medida(...this.pendiente)
  }
  fondo(esc) { // la noche de detrás: cielo, luces lejanas desenfocadas
    const c = lienzo(1024, 1024), g = c.getContext('2d'), q = g.createLinearGradient(0, 0, 0, 1024); [[0, '#1a0b3c'], [0.35, '#3a1250'], [0.7, '#2a0a24'], [1, '#12040c']].forEach(([o, k]) => q.addColorStop(o, k)); g.fillStyle = q; g.fillRect(0, 0, 1024, 1024); g.globalCompositeOperation = 'lighter'
    const az = (i, k) => { const x = Math.sin(i * 127.1 * k + 311.7) * 43758.5453; return x - Math.floor(x) }
    for (let i = 0; i < 90; i++) { const x = az(i, 1) * 1024, y = 60 + az(i, 2) * 900, r = 8 + az(i, 3) * 34, k = ['255,180,80', '255,90,140', '90,180,255', '255,220,140', '120,255,190'][i % 5], a = 0.05 + az(i, 4) * 0.13; const d = g.createRadialGradient(x, y, r * 0.2, x, y, r); d.addColorStop(0, `rgba(${k},${a})`); d.addColorStop(0.8, `rgba(${k},${a * 0.9})`); d.addColorStop(1, `rgba(${k},0)`); g.fillStyle = d; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill() }
    for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(255,255,255,${0.1 + az(i, 7) * 0.5})`; g.fillRect(az(i, 5) * 1024, az(i, 6) * 420, 1.6, 1.6) }
    const t = textura(c, { generateMipmaps: false, minFilter: LinearFilter }); esc.background = t; this.suelta.push(t)
  }
  libera() { this.muerto = true; if (!this.R) return; this.esc.traverse((o) => { o.geometry?.dispose(); o.material?.dispose?.() }); this.suelta.forEach((t) => t.dispose()); this.R.dispose(); this.R.forceContextLoss(); this.R = null }

  medida(w, h, dpr, corre = 0) { // corre: cuánto se aparta la mesa hacia la derecha, para dejar sitio al marcador
    this.pendiente = [w, h, dpr, corre]; if (!this.R || !w || !h) return
    if (w !== this.w || h !== this.h) this.camP = null
    this.w = w; this.h = h; this.pr = Math.min(this.nitidez, dpr); this.c.style.width = `${w}px`; this.c.style.height = `${h}px`; this.R.setPixelRatio(this.pr); this.R.setSize(w, h, false)
    this.cam.aspect = w / h; if (corre) this.cam.setViewOffset(w, h, -corre, 0, w, h); else this.cam.clearViewOffset(); this.cam.updateProjectionMatrix(); const e = Math.min(1, this.pr / 2); this.esp.setSize(Math.max(2, Math.round(w * e)), Math.max(2, Math.round(h * e)))
    for (const s of [this.sT, this.sF]) { s.uniforms.pantalla.value.set(1 / (w * this.pr), 1 / (h * this.pr), 0, 0) }
  }
  // Dónde se pone la cámara para que el borde de abajo caiga en la línea z y quepa a lo ancho
  encuadre(z, alto, inclina, ancho = 226, largo = 0) {
    const f = (this.cam.fov * PI) / 180, tv = Math.tan(f / 2), th = tv * this.cam.aspect, a = (inclina * PI) / 180, ab = a + f / 2
    let L = ancho / (th * Math.cos(f / 2)); if (largo) { const aa = a - f / 2, l2 = (largo * Math.sin(aa)) / Math.sin(f); L = Math.max(L, l2) }
    const p = new Vector3(0, alto + L * Math.sin(ab), z + L * Math.cos(ab)), d = new Vector3(0, -Math.sin(a), -Math.cos(a)); return { p, t: p.clone().addScaledVector(d, L) }
  }
  enfoca(m) { // en qué piso está lo que se puede perder
    if (this.quieta) return
    const vivas = m.bolas.filter((b) => !b.muelle), jugando = vivas.filter((b) => b.x < 377)
    if (!vivas.length) this.piso = this.asoma > 0 ? 1 : 0
    else if (jugando.length) this.piso = jugando.some((b) => b.y > (this.piso ? 40 : -30) && !(b.rail != null && b.via === 'petardo')) ? 0 : 1
    else this.piso = vivas.some((b) => b.y < 330 && (b.vy < 0 || b.y < 0)) ? 1 : 0
  }
  camara(m, dt) {
    this.asoma = Math.max(0, this.asoma - dt); this.enfoca(m)
    const ancha = this.cam.aspect > 0.9, a = this.piso ? this.encuadre(ancha ? 30 : 110, ALZA, ancha ? 50 : 62, 210, ancha ? 700 : 560) : this.encuadre(778, 0, ancha ? 54 : 58, 212, ancha ? 800 : 640)
    const libres = m.bolas.filter((b) => !b.muelle), b = libres.length === 1 ? libres[0] : null
    let { p, t } = a, rapido = 5
    if (this.libre) { p = new Vector3(...this.libre.p); t = new Vector3(...this.libre.t) } else if (b && !this.quieto) {
      // la cámara acompaña un poco a la bola y se acerca a la noria y a la tragaperras mientras la bola no se puede tocar
      const x = (b.x - X0) * 0.07; p = p.clone(); t = t.clone(); p.x += x; t.x += x * 1.3
      const cerca = b.noria ? [NORIA.x - X0, ALZA + 58, NORIA.y, 400, 0.5] : b.hoyo != null && b.gira && b.hoyo > 0.75 ? [TRAGA.x - X0, MURO + 34, 280, 330, 0.72] : null
      if (cerca) { const o = new Vector3(cerca[0], cerca[1], cerca[2]), d = p.clone().sub(t).normalize(), e = cerca[4], q = o.clone().addScaledVector(d, cerca[3] / Math.min(1, this.cam.aspect * 1.25)); p.lerp(q, e); t.lerp(o, e); rapido = 4 }
    }
    if (!this.camP) { this.camP = p.clone(); this.camT = t.clone() } else { const k = this.quieto && !this.libre ? 1 : 1 - Math.exp(-dt * rapido); this.camP.lerp(p, k); this.camT.lerp(t, k) }
    const g = this.golpe; for (let r = dt; r > 0; r -= 0.016) { const h = Math.min(r, 0.016); g.vx += (-g.x * 420 - g.vx * 20) * h; g.vz += (-g.z * 420 - g.vz * 20) * h; g.x += g.vx * h; g.z += g.vz * h } // a pasitos: con imágenes lentas, de un tirón se dispara
    this.cam.position.copy(this.camP); this.cam.position.x += g.x; this.cam.position.z += g.z; this.cam.lookAt(V.copy(this.camT).add(S.set(g.x * 1.4, 0, g.z * 1.4)))
  }

  // ——— luces de quita y pon ———
  brillo(x, h, y, r, color, a = 1, nucleo = 0) {
    if (a <= 0.015 || this.kB >= this.nB) return
    const k = this.kB++; co.set(color); this.Bs.setXYZW(k, x - X0, h, y, r); this.Bc.setXYZW(k, co.r * a, co.g * a, co.b * a, nucleo)
  }
  foco(x, h, y, r, color, a) { if (a > 0.02) this.focos.push([a * r, x - X0, h, y, r, color, a]) }
  reparte() { // las ocho más fuertes alumbran de verdad
    this.focos.sort((a, b) => b[0] - a[0]); for (let i = 0; i < LUCES; i++) { const f = this.focos[i], p = comun.luzP.value[i], c = comun.luzC.value[i]; if (!f) { c.set(0, 0, 0); p.set(0, 0, 0, 1); continue } co.set(f[5]); p.set(f[1], f[2], f[3], 1 / (f[4] * f[4])); c.set(co.r * f[6], co.g * f[6], co.b * f[6]) }
  }
  lluvia(x, h, y, n, v, colores, o = {}) { if (this.quieto) n = Math.ceil(n / 4); for (let i = 0; i < n && this.chispas.length < 240; i++) { const a = Math.random() * TAU, e = Math.random() * 1.1 + 0.15, u = v * (0.35 + Math.random() * 0.8); this.chispas.push({ x, h, y, vx: Math.cos(a) * Math.cos(e) * u, vh: Math.sin(e) * u * 1.1, vy: Math.sin(a) * Math.cos(e) * u, t: 0, d: (o.dura || 0.5) * (0.6 + Math.random() * 0.7), c: colores[i % colores.length], r: (o.r || 2.6) * (0.7 + Math.random() * 0.7), g: o.g ?? 520 }) } }
  tira(x, h, y, n) { if (this.quieto) return; for (let i = 0; i < n && this.monedas.length < 40; i++) this.monedas.push({ x: x - X0, h, y, vx: (Math.random() - 0.5) * 300, vh: 170 + Math.random() * 190, vy: (Math.random() - 0.4) * 220, t: 0, a: Math.random() * 6, w: 6 + Math.random() * 9 }) }
  papel(n, y0 = -560, y1 = 0, h = ALZA + 230) { if (this.quieto) return; for (let i = 0; i < n && this.papeles.length < 90; i++) this.papeles.push({ x: (Math.random() - 0.5) * 430, h: h + Math.random() * 120, y: y0 + Math.random() * (y1 - y0), t: 0, a: Math.random() * 6, w: 2 + Math.random() * 6, c: FAROL[i % 5] }) }
  cohete(n = 1) { if (!this.quieto) for (let i = 0; i < n; i++) this.fuegos.push({ en: i * 0.45 + Math.random() * 0.1, x: 40 + Math.random() * 340, h: ALZA + 200 + Math.random() * 110, y: this.zP - 30, c: FAROL[Math.floor(Math.random() * 5)] }) }
  empuja(dx, dz, k = 0.5) { if (!this.quieto) { this.golpe.vx += dx * k; this.golpe.vz += dz * k } }
  punto(s, x, h, y, grande, color = '#fff2b8') {
    const r = this.rot.reduce((a, b) => (!a.v ? a : !b.v || b.v.t > a.v.t ? b : a)), g = r.c.getContext('2d'); g.clearRect(0, 0, 256, 72); g.font = `400 ${grande ? 56 : 44}px ${LETRA}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 11; g.strokeStyle = '#1a0830'; g.strokeText(s, 128, 39); g.fillStyle = color; g.fillText(s, 128, 39); r.t.needsUpdate = true
    r.v = { x: Math.max(46, Math.min(350, x)) - X0, h, y, t: 0, g: grande ? 1.35 : 1 }; r.s.visible = true
  }
  evento(q, d, m) {
    if (!this.R) return
    const oro = ['#ffd45a', '#fff6c8', '#ff9a3c'], h0 = d.y < 10 ? ALZA : 0, n = d.n ? miles(d.n) : '', dest = (f, c = '#fff0c0') => { if (this.t - this.fogon < 0.9) return; this.fogon = this.t; this.destello = Math.min(1, f); this.colorDestello.set(c) } // un resplandor suave y, como mucho, uno por segundo: los fogonazos seguidos molestan
    if (q === 'tope') { this.topeSube[d.i] = 1; this.empuja((d.x - TOPES[d.i].x) * -3, (d.y - TOPES[d.i].y) * -3); this.lluvia(d.x, 18, d.y, 6, 150, [NEON[d.i], '#fff']); if (m.por > 1 || Math.random() < 0.3) this.punto(n, TOPES[d.i].x, 46, TOPES[d.i].y) }
    else if (q === 'coche') { this.empuja((Math.random() - 0.5) * 50, 30); this.lluvia(d.x, ALZA + 16, d.y, 7, 160, ['#7fe0ff', '#fff', '#ffd45a']); if (m.por > 1 || Math.random() < 0.3) this.punto(n, d.x, ALZA + 42, d.y) }
    else if (q === 'goma') { this.lluvia(d.x, 9, d.y, 4, 110, ['#ff8fa8', '#fff']) }
    else if (q === 'pared') { if (d.f > 420) this.lluvia(d.x, h0 + 9, d.y, 2, 80, ['#cfe4ff'], { dura: 0.3 }) }
    else if (q === 'letra') { this.punto(n, d.x, 30, d.y + 10); this.lluvia(d.x, 14, d.y, 8, 130, oro) }
    else if (q === 'malo') { this.sale = 0; dest(0.8, '#ff3a26'); this.empuja(0, 90); this.lluvia(JEFE.x, 10, JEFE.y, 26, 200, ['#ff3a26', '#7a5cff', '#fff']) }
    else if (q === 'daño') { this.punto(n, d.x, 60, d.y, true); this.empuja((Math.random() - 0.5) * 120, 90); this.lluvia(d.x, 30, d.y, 18, 210, ['#ff4a3a', '#ffd45a', '#fff']); dest(0.35, '#ff5a3a') }
    else if (q === 'vencido') { this.punto(n, d.x, 70, d.y, true); this.empuja(0, 160); dest(1); this.lluvia(d.x, 30, d.y, 50, 300, ['#ffd45a', '#ff4a3a', '#fff', '#5ad1ff'], { dura: 0.9 }); this.tira(d.x, 30, d.y, 22) }
    else if (q === 'multi') { dest(0.7, '#7fe0ff'); this.cohete(3) }
    else if (q === 'amigo') { this.punto(n, d.x, 60, d.y, true); this.lluvia(d.x, 30, d.y, 24, 220, oro); this.tira(d.x, 30, d.y, 6) }
    else if (q === 'foto') { dest(1.4, '#fff'); this.empuja(0, 160); this.tira(196, 20, 470, 36); this.papel(120, 200, 760, 260) }
    else if (q === 'torre') { this.punto(n, d.x, 150, 250, d.k > 1); this.lluvia(d.x, 130, 262, 20, 190, oro) }
    else if (q === 'gordo') { this.punto(n, d.x, h0 + 90, d.y, true); dest(0.8, '#ff9ad8'); this.empuja(0, 120); this.tira(d.x, h0 + 50, d.y, 16); this.cohete(2) }
    else if (q === 'tragaperras') { this.gira = { k: d.k, t: 0 } }
    else if (q === 'premio') { dest(0.5, '#ffd45a'); this.lluvia(TRAGA.x, 60, 290, 22, 200, oro); if (d.n) { this.punto(n, TRAGA.x, 90, 290, true); this.tira(TRAGA.x, 46, 290, 14) } }
    else if (q === 'carril') this.punto(n, d.x, h0 + 26, d.y + 12)
    else if (q === 'mult') { dest(0.45, '#8affc8') }
    else if (q === 'punteria') { this.punto(n, d.x, ALZA + 40, d.y, true, '#8affc8'); this.lluvia(d.x, ALZA + 10, d.y, 20, 180, ['#8affc8', '#fff']); dest(0.4, '#8affc8') }
    else if (q === 'orbita') this.punto(n, d.x < 200 ? 60 : 330, 30, d.y, true)
    else if (q === 'diana') this.lluvia(d.x, 12, d.y, 8, 130, ['#8affc8', '#fff'])
    else if (q === 'salvada') { dest(0.35, '#8affc8'); this.lluvia(d.x, 6, 736, 20, 220, ['#8affc8', '#dff']) }
    else if (q === 'cae') this.lluvia(d.x, 4, 752, 34, 210, ['#bfe9ff', '#7fd6ff', '#fff'], { dura: 0.8, g: 620 })
    else if (q === 'bola') { this.bolas.clear(); this.asoma = 1.3 }
    else if (q === 'farol') { this.punto(n, d.x, ALZA + 30, d.y); this.lluvia(d.x, ALZA + 8, d.y, 12, 130, FAROL) }
    else if (q === 'feria') { dest(0.9, '#ff9ad8'); this.papel(140); this.cohete(5) }
    else if (q === 'noria') { this.punto(n, d.x, ALZA + 120, d.y, true); this.lluvia(d.x, ALZA + 16, -176, 14, 150, FAROL) }
    else if (q === 'martillo') this.punto(n, d.x, ALZA + 12 + (MARTILLO.y - 4 - d.y) * 0.85, -296, d.k > 3)
    else if (q === 'campana') { this.tocado = 1; this.punto(n, d.x, ALZA + 158, -298, true); dest(0.6); this.empuja(40, 60); this.lluvia(d.x, ALZA + 136, -298, 30, 240, oro); this.tira(d.x, ALZA + 130, -298, 8); this.cohete(2) }
    else if (q === 'rebujito') { dest(0.9, '#8affc8'); this.papel(90); this.tira(d.x, ALZA + 40, d.y, 14); this.cohete(4) }
    else if (q === 'caseta') { this.punto(n, d.x, ALZA + 66, d.y); this.lluvia(d.x, ALZA + 20, -280, 14, 150, ['#8affc8', '#fff', '#ffd45a']) }
    else if (q === 'petardo') { this.punto(n, 60, 60, 220); this.empuja(0, 110); dest(0.4, '#ff9a3c'); this.lluvia(30, 12, 232, 34, 250, ['#ff9a3c', '#ffd45a', '#fff']) }
    else if (q === 'mision') { dest(0.7, '#8affc8'); this.tira(196, (this.piso ? ALZA : 0) + 30, this.piso ? -240 : 430, 14); this.cohete(3) }
    else if (q === 'extra') this.cohete(3)
    else if (q === 'todas') { dest(1.4); this.empuja(0, 170); this.tira(196, 60, this.piso ? -240 : 430, 40); this.papel(140, this.piso ? -560 : 100, this.piso ? 0 : 760, this.piso ? ALZA + 230 : 260); this.cohete(6) }
    else if (q === 'escupe') this.lluvia(d.x, 10, d.y, 10, 140, oro)
    else if (q === 'lanza') { this.empuja(0, 40 + 60 * (d.f || 0)) }
    else if (q === 'barco') this.lluvia(d.x, 4, d.y, 26, 170, ['#bfe9ff', '#7fd6ff', '#fff'], { dura: 0.7 })
    else if (q === 'barcotoca') { this.punto(n, d.x, 52, d.y, true); this.empuja((Math.random() - 0.5) * 80, 60); this.lluvia(d.x, 14, d.y, 20, 200, ['#fff', '#7fd6ff', '#ffd45a']) }
    else if (q === 'barcofin') { this.punto(n, d.x, 64, d.y, true, '#8affc8'); dest(0.8, '#8fd8ff'); this.empuja(0, 130); this.lluvia(d.x, 14, d.y, 46, 270, ['#bfe9ff', '#fff', '#ffd45a'], { dura: 0.9 }); this.tira(d.x, 24, d.y, 16); this.cohete(2) }
    else if (q === 'empuja') this.empuja(d.x * 260, d.y * 260, 1)
    else if (q === 'falta') { dest(0.9, '#ff2a2a'); this.empuja(260, 120) }
  }

  viste(o) { // la bola que ha elegido quien juega
    if (o.k === this.tipo.k) return
    const q = this.tipo, u = o.b.material.uniforms; o.k = q.k; u.tA.value.set(q.a); u.tB.value.set(q.b); u.dib.value = q.d; u.propia.value = q.propia; o.s.material.color.set(q.luz)
  }
  // Por dónde va cada bola en el aire
  situa(b, m, dt) {
    let s = this.bolas.get(b.id); if (!s) this.bolas.set(b.id, (s = { h: suelo(b.x, b.y) + R, vh: 0, mez: 0, est: 'm', rot: new Quaternion(), ras: [], x: b.x - X0, z: b.y }))
    let est = 'libre', x = b.x - X0, z = b.y, h = null, ve = true
    if (b.muelle) { est = 'muelle'; z = b.y + (b.auto ? 0 : m.tirador * 26) + 4; h = R } else if (b.rail != null) { est = b.via; h = altura(b.via, b.rail) + R * 0.8; ve = b.via !== 'torre' || b.rail < 18 || b.rail > 84 } else if (b.noria) { est = 'noria'; const a = b.noria.a; x = NORIA.x - X0 + Math.sin(a) * R_NORIA * b.noria.s; h = ALZA + 60 - Math.cos(a) * R_NORIA - 1; z = NORIA.y + 6 } else if (b.golpe != null) { est = 'golpe'; h = ALZA + R + b.golpe * 0.82; z = -296 } else if (b.hoyo != null) { est = 'hoyo'; ve = false; z = b.y - 12; h = suelo(b.x, b.y) + R }
    if (est !== s.est) { s.fx = s.x; s.fh = s.h; s.fz = s.z; s.mez = est === 'libre' || s.est === 'm' ? 0 : 1; s.est = est; s.vh = 0 }
    const piso = suelo(b.x, b.y) + R
    if (h == null) { // suelta: cae hasta el suelo que tenga debajo y bota un poco
      s.vh -= 1000 * dt; s.h += s.vh * dt; if (s.h <= piso || (piso - s.h > -3 && b.x > 378)) { s.h = piso; s.vh = s.vh < -90 ? -s.vh * 0.28 : 0 } h = s.h
    } else s.h = h
    if (s.mez > 0) { s.mez = Math.max(0, s.mez - dt * 7); const k = suave(s.mez); x += (s.fx - x) * k; h += (s.fh - h) * k; z += (s.fz - z) * k }
    const dx = x - s.x, dz = z - s.z, dd = Math.hypot(dx, dz); if (dd > 0.01 && dd < 80) s.rot.premultiply(Q.setFromAxisAngle(V.set(dz / dd, 0, -dx / dd), dd / R))
    s.x = x; s.z = z; s.h = h; s.ve = ve; s.piso = piso - R; s.ras.unshift([x + X0, h, z]); if (s.ras.length > 9) s.ras.pop(); return s
  }

  pinta(m, dt) {
    if (!this.R || !this.w) return
    this.t += dt; const t = this.t, late = (v = 5, f = 0) => 0.5 + 0.5 * Math.sin(t * v + f), fiesta = m.multi && !m.enMuelle ? 1 : 0, L = this.luz, feria = m.feria > 0
    comun.reloj.value = t; this.kB = 0; this.focos = []; this.destello = Math.max(0, this.destello - dt * 1.7); this.camara(m, dt)
    // luz general: baja con ??? en la mesa, sube con la fiesta
    const malo3 = m.malo ? 1 : 0, falta = m.falta ? 1 : 0, T = comun.tono.value; this.calma += ((falta ? 0.3 : m.video ? 0.4 : malo3 ? 0.62 : 1) - this.calma) * Math.min(1, dt * 4); if (this.t < 0.2) this.calma = 1
    const k0 = this.calma, d0 = this.destello * 0.3 * Math.min(1, (t - this.fogon) / 0.12), cd = this.colorDestello; T.set(k0 * (malo3 ? 1.05 : 1) + cd.r * d0, k0 * (malo3 ? 0.82 : 1) + cd.g * d0, k0 * (malo3 ? 0.95 : 1) + cd.b * d0)
    if (feria) T.multiply(V.set(1.08, 0.98 + 0.06 * late(8), 1.04))

    // palas
    m.palas.forEach((p, i) => { const im = i < 2 ? this.palasT : this.palasF, a = p.lado > 0 ? p.a : PI - p.a; M.compose(V.set(p.x - X0, i < 2 ? 0 : ALZA, p.y), Q.setFromAxisAngle(EY, -a), S.set(p.l / 62, 1, 1)); im.setMatrixAt(i % 2, M) }); this.palasT.instanceMatrix.needsUpdate = this.palasF.instanceMatrix.needsUpdate = true

    // topes y coches, con sus caras mirando a quien juega
    m.topes.forEach((p, i) => {
      const { x, y } = TOPES[i], l = Math.max(0, p.luz), s = (this.topeSube[i] = Math.max(0, this.topeSube[i] - dt * 6)), q = p.amigo
      M.compose(V.set(x - X0, 24 - s * 7, y), Q.setFromAxisAngle(EX, 0.2), S.set(23 + l * 2.5, 23, 23 + l * 2.5)); this.discosT.setMatrixAt(i, M); this.trT.setXYZW(i, ...(q == null ? this.A.r.moneda : this.A.r[`${l > 0.05 ? 'f' : 'c'}${q}`]))
      this.brillo(x, 12, y, 40 + l * 46, NEON[i], 0.22 + l * 0.9); this.foco(x, 14, y, 74 + l * 70, NEON[i], 0.5 + l * 2.6)
      if (q != null) for (let j = 0; j < GOLPES; j++) { const a = -PI / 2 + (j / GOLPES) * TAU + 0.26, on = j < p.golpes; this.brillo(x + Math.cos(a) * 26.500, 4, y + Math.sin(a) * 26.500, on ? 7 : 3.5, on ? '#8affc8' : '#5a6ab0', on ? 1 : 0.5, 0.9) }
    }); this.discosT.instanceMatrix.needsUpdate = this.trT.needsUpdate = true
    m.coches.forEach((c, i) => {
      const l = Math.max(0, c.luz), h = ALZA + Math.sin(l * PI) * 5, inc = Math.max(-0.5, Math.min(0.5, (c.vx || 0) * 0.004)); M.compose(V.set(c.x - X0, h, c.y), Q.setFromAxisAngle(EY, -inc), S.setScalar(1 + l * 0.06)); this.coches.setMatrixAt(i, M); co.set(COCHE[i]); this.coches.instanceColor.setXYZ(i, co.r + l * 0.6, co.g + l * 0.6, co.b + l * 0.6)
      M.compose(V.set(c.x - X0, h + 24, c.y + 1), Q.setFromAxisAngle(EX, 0.62), S.setScalar(13.5)); this.discosF.setMatrixAt(i, M); this.trF.setXYZW(i, ...this.A.r[`${l > 0.05 ? 'f' : 'c'}${c.amigo}`])
      this.brillo(c.x + 7, h + 47, c.y - 15, 9 + l * 16 + (Math.random() < 0.05 ? 9 : 0), '#bfe9ff', 0.8, 1); this.foco(c.x, ALZA + 20, c.y, 60 + l * 60, COCHE[i], 0.3 + l * 2.4)
    }); this.discosF.instanceMatrix.needsUpdate = this.trF.needsUpdate = this.coches.instanceMatrix.needsUpdate = this.coches.instanceColor.needsUpdate = true

    // letras, molinillo, muelle, noria
    LETRAS.forEach((l, i) => { const v = (this.letra[i] += ((m.letras[i] && !m.malo ? 0 : 1) - this.letra[i]) * Math.min(1, dt * 16)); M.makeTranslation(l.x - X0, -v * 27, l.y); this.letras.setMatrixAt(i, M) }); this.letras.instanceMatrix.needsUpdate = true
    this.molino.rotation.x = -m.molino.a; if (Math.abs(m.molino.w) > 3) this.brillo(MOLINO.x, 14, MOLINO.y, 30, '#ff6f91', 0.5)
    const tr = m.enMuelle && !m.enMuelle.auto ? m.tirador : 0; this.tirador.position.z = 700 + tr * 26 + 2; this.resorte.position.z = 708 + tr * 26; this.resorte.scale.z = 52 - tr * 26; if (tr > 0.02) this.brillo(392, 12, 690 + tr * 26, 30 + tr * 20, tr > 0.85 ? '#ff5a3a' : '#ffd45a', tr)
    this.rueda.rotation.z = m.noria.a; const quien = m.bolas.find((b) => b.noria)
    for (let i = 0; i < 8; i++) { const a = m.noria.a + (i / 8) * TAU; M.makeTranslation(NORIA.x - X0 + Math.cos(a) * R_NORIA, ALZA + 60 + Math.sin(a) * R_NORIA, NORIA.y + 6); this.cabinas.setMatrixAt(i, M); for (const z of [-9, 9]) { const on = (i + Math.floor(t * (quien ? 5 : 3))) % 2; this.brillo(NORIA.x + Math.cos(a + 0.39) * 43, ALZA + 60 + Math.sin(a + 0.39) * 43, NORIA.y + 6 + z, on ? 7 : 4, CAB[i % 4], on ? 0.9 : 0.4, 0.9) } } this.cabinas.instanceMatrix.needsUpdate = true
    this.foco(NORIA.x, ALZA + 50, NORIA.y + 30, 110, ['#ff5a8a', '#ffd45a', '#5ad1ff'][Math.floor(t * 1.2) % 3], quien ? 1.3 : 0.5); this.brillo(NORIA.x, ALZA + 60, NORIA.y + 20, 13, '#fff0c0', 0.8)
    // campana y escala del martillo
    this.tocado = Math.max(0, this.tocado - dt * 1.1); this.campana.rotation.z = Math.sin(t * 26) * 0.45 * this.tocado; if (this.tocado) { this.brillo(MARTILLO.x, ALZA + 138, -298, 70 * this.tocado, '#ffe27a', this.tocado); this.foco(MARTILLO.x, ALZA + 130, -280, 190, '#ffd45a', this.tocado * 2) }
    const sube = m.bolas.find((b) => b.golpe != null), nivel = sube ? Math.max(m.marca, sube.golpe / MARTILLO.largo) : 0; for (let i = 0; i < 9; i++) { const on = nivel > (i + 0.5) / 9 || (!sube && Math.floor(t * 5) % 12 === i); for (const s of [-1, 1]) this.brillo(MARTILLO.x + s * 19.5, ALZA + 34 + i * 11, -311, on ? 9 : 4, ['#5ad1ff', '#8affc8', '#ffd45a', '#ff6a3a'][Math.min(3, i >> 1)], on ? 1 : 0.35, 0.9) }

    // la tragaperras
    const g = this.gira; let giro = [0, 0, 0]
    if (g) { g.t += dt; const k = TIRA.indexOf({ mil: 'pina', diezmil: 'estrella', multi: 'campana', doble: 'regalo', salva: 'bonus', amigo: 'cara', video: 'video' }[g.k] || 'pina'); giro = [0, 1, 2].map((i) => { const fin = 0.85 + i * 0.32, meta = ((k + 0.5) / TIRA.length) * TAU, q = Math.max(0, fin - g.t); return meta + q * q * 9 + q * 7 }); this.g0 = giro; if (g.t > 3) this.gira = null } else giro = this.g0 || [0.52, 1.57, 2.62]
    giro.forEach((a, i) => { M.compose(V.set(TRAGA.x - X0 + (i - 1) * 13.2, MURO + 27.500, 272), Q.setFromAxisAngle(EX, -a + 0.75), S.setScalar(1)); this.carretes.setMatrixAt(i, M) }); this.carretes.instanceMatrix.needsUpdate = true
    const tira = g && g.t < 0.7 ? Math.sin((g.t / 0.7) * PI) : 0; this.palanca.rotation.x = tira * 1.5; if (g) { this.foco(TRAGA.x, 70, 310, 130, '#ffd45a', 1.5 + 0.5 * late(9)); this.brillo(TRAGA.x, 62, 296, 46, '#ffe9a0', 0.35 + 0.25 * late(9)) } else this.foco(TRAGA.x, 60, 312, 74, '#ff5a8a', 0.6)
    const sb = m.bolas.find((b) => b.via === 'torre' && b.rail != null && b.rail < 120); this.foco(TORRE.x, sb ? 70 : 12, 326, sb ? 130 : 60, '#ffc45a', sb ? 1.9 : 0.6 + fiesta * late(12)); if (sb || fiesta) for (const h of [30, 42]) this.brillo(TORRE.x, MURO + h, 290, 26, '#ffd45a', sb ? 0.9 : 0.5 * late(12, h))
    this.brillo(TORRE.x, MURO + 62, 284, 24, '#ffcf6a', 0.4)

    // ???
    const en = m.malo; this.malo.visible = !!en || this.sale > 0.02
    if (en) { this.sale = Math.min(1, this.sale + dt * 2.6); this.mx = en.x; this.md = Math.max(0, en.daño) } else { this.sale = Math.max(0, this.sale - dt * 3); this.md = 0 }
    if (this.malo.visible) { const s = this.sale, e = s < 1 ? 1 - (1 - s) ** 3 + Math.sin(s * PI) * 0.16 : 1, d = this.md || 0; this.malo.position.set((this.mx ?? JEFE.x) - X0 + (d ? Math.sin(t * 60) * 5 * d : 0), (e - 1) * 72, JEFE.y); this.malo.scale.set(1 + d * 0.16, 1 - d * 0.18, 1 + d * 0.16); this.malo.rotation.set(0, Math.sin(t * 1.3) * 0.22, Math.sin(t * 2.6) * 0.06); if (en) { const X = en.x; this.foco(X, 46, JEFE.y + 24, 150, '#ff3a26', 1.5 + late(5) + d * 3); for (const o of [-5.2, 5.2]) this.brillo(X + o, 52, JEFE.y + 20, 9 + d * 10, '#ff3a26', 0.9); this.brillo(X, 30, JEFE.y + 10, 70, '#ff2a1a', 0.16 + 0.1 * late(5) + d * 0.5); for (let i = 0; i < JEFE.vidas; i++) this.brillo(X - 18 + i * 12, 4, JEFE.y + 33, i < en.vidas ? 9 : 4, i < en.vidas ? '#ff4a3a' : '#5a3a4a', 1, 0.9) } }

    // el barco: asoma del agua, cruza cabeceando y, a la tercera, se hunde de popa
    const ba = m.barco; this.barco.visible = !!ba; if (ba) {
      const u = ba.hundido || 0, sale = suave(ba.t / 0.7), va = suave((ba.s > 0 ? BARCO.a - ba.x : ba.x - BARCO.de) / 12), to = Math.max(0, ba.toque || 0), X = ba.x - X0
      this.barco.position.set(X - ba.s * u * 7, -34 * (1 - Math.min(sale, va)) + Math.sin(t * 2.6) * 1.1 - u * u * 13, BARCO.y); this.barco.rotation.set(Math.sin(t * 2) * 0.05 + to * Math.sin(t * 40) * 0.2, ba.s > 0 ? 0 : PI, Math.sin(t * 1.7) * 0.04 + u * 0.42); this.barco.scale.setScalar(1.06 + to * 0.06)
      if (!u) { for (let i = 0; i < 3; i++) this.brillo(ba.x - 9 + i * 9, 5, BARCO.y + 14, i < ba.vidas ? 9 : 4, i < ba.vidas ? '#8affc8' : '#2a5a4a', 1, 0.9); for (let i = 0; i < 5; i++) { const q = (t * 0.9 + i / 5) % 1; this.brillo(ba.x - ba.s * (30 + q * 26), 1.5, BARCO.y + (i % 2 ? 1 : -1) * (4 + q * 11), 7 + q * 8, '#bfe9ff', 0.4 * (1 - q)); this.brillo(ba.x - ba.s * (12 + q * 20), 38 + q * 30, BARCO.y - q * 6, 8 + q * 16, '#8a86a8', 0.34 * (1 - q)) } this.foco(ba.x, 30, BARCO.y + 20, 90, '#ffe2a0', 0.8 + to * 2) } else if (Math.random() < 0.5) this.lluvia(ba.x + (Math.random() - 0.5) * 44, 2, BARCO.y + (Math.random() - 0.5) * 18, 1, 90, ['#bfe9ff', '#fff'], { dura: 0.6 })
    }

    // gomas, dianas, farolillos
    GOMAS.forEach(([a, , c], i) => { const v = m.gomas[i]; if (v > 0) { const x = (a[0] + c[0]) / 2, y = (a[1] + c[1]) / 2; for (let j = 0; j < 7; j++) { const u = j / 6, e = Math.sin(u * PI) * 8 * v * (i ? -1 : 1); this.brillo(a[0] + (c[0] - a[0]) * u + e, 9, a[1] + (c[1] - a[1]) * u - Math.abs(e) * 0.4, 9, '#fff', v, 0.9) } this.foco(x, 16, y, 130, '#ff6f8f', v * 3) } })
    DIANAS.forEach((d, i) => { const on = m.dianas[i] || m.red; if (on) { this.brillo(d.x + (i ? -3 : 3), 12, d.y, 26, '#8affc8', 0.8); this.foco(d.x, 14, d.y, 70, '#8affc8', 1.2) } })

    // luces del tablero
    const saca = m.bolas.some((b) => (b.muelle && !b.auto) || b.sale) && !m.multi, on = (id, v, c) => { const l = L[id]; l.a += (v - l.a) * Math.min(1, dt * 14); if (c) l.c.set(c) }
    CIFRAS.forEach((_, i) => on(`cifra${i}`, m.cifras[i] ? 1 : 0.06)); GRITO.forEach((_, i) => { const b = saca && m.objetivo === i; on(`ole${i}`, m.ole[i] ? 1 : b ? late(9) * 1.1 : 0.06, b ? '#7dffc0' : '#ffe27a') }); LETRAS.forEach((_, i) => on(`letra${i}`, m.letras[i] && !en ? 0.08 : 1))
    FAROLES.forEach((f, i) => { const v = m.faroles[i] || (feria && late(10, i * 1.3) > 0.4) ? 1 : 0.1; on(`farol${i}`, v); if (L[`farol${i}`].a > 0.3) this.foco(f.x, ALZA + 12, f.y, 70, FAROL[i], L[`farol${i}`].a * 1.1) })
    const pide = m.mision?.k, MI = { torre: 1, tragaperras: 2, noria: 5, campana: 6 }; FLECHAS.forEach((_, i) => { const es = MI[pide] === i, gordo = fiesta && (i === 1 || i === 2 || i === 4); on(`flecha${i}`, es ? 0.3 + late(10) : gordo ? late(12, i) * 1.1 : 0.25 + 0.3 * late(3, i), es ? '#7dffc0' : FLECHAS[i][3]) })
    const juntos = new Set(m.juntos), dentro = new Set(m.topes.map((x) => x.amigo)); let cambia = 0
    SITIOS.forEach((_, i) => { const si = juntos.has(i), l = L[`cara${i}`]; on(`cara${i}`, si ? 0.34 : dentro.has(i) ? 0.1 + 0.12 * late(4, i) : 0.0); if (l.si !== si) { l.si = si; this.Lt.setXYZW(this.L.indexOf(l), ...this.A.r[`${si ? 'f' : 'c'}${i}`]); cambia = 1 } if (si) for (let j = 0; j < 8; j++) this.brillo(l.x + Math.cos(j * 0.785 + t) * 14.5, 2, l.y + Math.sin(j * 0.785 + t) * 14.5, 4, '#ffd45a', 0.7, 1) }); if (cambia) this.Lt.needsUpdate = true
    on('salvo', m.salva > 0 && !m.enMuelle ? (m.salva < 2.5 ? late(11) : 1) : 0); for (const k of [0, 1]) for (const s of [0, 1]) on(`pasillo${k}${s}`, k ? 0.3 + 0.2 * late(2, s) : m.salva > 0 ? 1 : 0.12)
    this.L.forEach((l, i) => this.Lc.setXYZW(i, l.c.r, l.c.g, l.c.b, l.id === 'salvo' && l.a < 0.03 ? 0.0 : l.a)); this.Lc.needsUpdate = true; this.placa(m)

    // bombillas: corren por la portada y los arcos
    let kb = 0; const rap = fiesta || feria ? 7 : 3; this.bom.forEach((l, j) => l.forEach((p, i) => { const e = j === 3 && g ? 8 : rap, o = Math.max(0, 1 - Math.abs(((i + t * e) % (j ? 3 : 4)) - 1)); // cada una se enciende y se apaga poco a poco
      co.set(j === 4 ? '#ffe9b0' : ['#ffd98a', '#ffd98a', '#ffd98a', '#fff0b0'][j]).multiplyScalar(falta ? 0.15 : 0.34 + 0.81 * o); this.bombi.setColorAt(kb++, co); if (!falta && (j || i % 2 === 0)) this.brillo(p[0] + X0, p[1], p[2] + 2, j ? 9 : 11, '#ffc95a', 0.55 * o) })); this.bombi.instanceColor.needsUpdate = true
    for (const x of [-160, -112, 84, 146]) this.brillo(x + X0, 45, 728, 24, '#ffdf9a', 0.6)
    this.foco(196, ALZA + 90, -520, 260, feria ? ['#ff5a8a', '#ffd45a', '#5ad1ff'][Math.floor(t * 1.2) % 3] : '#ffb45a', feria ? 1.1 : 0.55)

    // la bola
    let si = 0; const sombra = (x, h, y, w, d, a) => { if (si > 11) return; M.makeScale(w, 1, d).setPosition(x, h + 0.7, y).toArray(this.So.array, si * 16); this.Sc.setW(si++, a) }
    m.coches.forEach((c) => sombra(c.x - X0 + 5, ALZA, c.y + 5, 54, 48, 0.62)); if (this.malo.visible) sombra(this.malo.position.x + 9, 0, JEFE.y + 9, 74, 62, 0.6 * this.sale); if (ba && !ba.hundido) sombra(ba.x - X0 + 5, 0, BARCO.y + 6, 92, 42, 0.6 * suave(ba.t / 0.7))
    const vivas = new Set(m.bolas.map((b) => b.id)); for (const k of this.bolas.keys()) if (!vivas.has(k)) this.bolas.delete(k)
    this.bolaM.forEach((o) => (o.b.visible = o.s.visible = false))
    m.bolas.slice(0, 4).forEach((b, i) => {
      const s = this.situa(b, m, dt), o = this.bolaM[i], lz = this.tipo.luz, v = Math.hypot(b.vx || 0, b.vy || 0), ar = s.h > ALZA * 0.9 + R; o.b.visible = o.s.visible = s.ve; if (!s.ve) return
      o.b.position.set(s.x, s.h + (GORDA - 1) * R, s.z); o.b.quaternion.copy(s.rot); this.viste(o); o.s.position.copy(o.b.position); const u = o.b.material.uniforms; u.alto.value = s.piso; u.arriba.value = b.y < 10 ? 1 : 0; u.calor.value.set(0, 0, 0); if (m.salva > 0 && !b.muelle) u.calor.value.set(0.02, 0.16 + 0.1 * late(8), 0.1)
      const al = Math.max(0, s.h - R - s.piso); sombra(s.x + 3 + al * 0.42, s.piso, s.z + 3 + al * 0.38, 35 + al * 0.25, 32 + al * 0.25, 1 / (1 + al * 0.03)); this.brillo(s.x + X0, s.h, s.z, 31, lz, 0.3); void ar
      if (v > 200 || b.via === 'petardo') s.ras.forEach((p, j) => j > 1 && this.brillo(p[0], p[1], p[2], (R + 4) * (1 - j / 12), b.via === 'petardo' && b.rail != null ? '#ffb04a' : lz, (b.rail != null ? 0.6 : 0.42) * (1 - j / 10) * Math.min(1, v / 800 + 0.3)))
      if (b.via === 'petardo' && b.rail != null) { this.foco(b.x, s.h, b.y, 120, '#ff9a3c', 2); if (!this.quieto && this.chispas.length < 220) this.chispas.push({ x: b.x, h: s.h, y: b.y + 6, vx: (Math.random() - 0.5) * 90, vh: 30 + Math.random() * 60, vy: 120, t: 0, d: 0.5, c: ['#ff9a3c', '#ffd45a', '#fff'][Math.floor(Math.random() * 3)], r: 3.4, g: 300 }) }
    }); this.sombras.geometry.instanceCount = si; this.So.needsUpdate = this.Sc.needsUpdate = true

    // la flecha que dice a qué hay que darle
    const A3 = this.apunta(m); this.guia.visible = !!A3 && !this.quieta && !falta; if (this.guia.visible) { const bo = Math.abs(Math.sin(t * 4.2)) * 11; this.guia.position.set(A3[0] - X0, A3[1] + bo, A3[2]); this.guia.rotation.y = Math.sin(t * 2.1) * 0.5; const e = A3[3] || 1; this.guia.scale.setScalar(e); this.brillo(A3[0], A3[1] + 14 * e + bo, A3[2], 24 * e, '#5affb0', 0.4) }

    // chispas, monedas, papelillos, cohetes y puntos
    for (const f of this.fuegos) if (f.en > 0 && (f.en -= dt) <= 0) { this.lluvia(f.x, f.h, f.y, 42, 190, [f.c, '#fff', f.c], { dura: 1.3, r: 5, g: 110 }) } this.fuegos = this.fuegos.filter((f) => f.en > 0)
    this.chispas = this.chispas.filter((p) => (p.t += dt) < p.d); for (const p of this.chispas) { p.vh -= p.g * dt; p.x += p.vx * dt; p.h += p.vh * dt; p.y += p.vy * dt; const s0 = p.y < 10 && p.y > -560 ? ALZA + 1 : 1; if (p.h < s0 && p.y > -560) { p.h = s0; p.vh *= -0.4 } const a = 1 - p.t / p.d; this.brillo(p.x, p.h, p.y, p.r * (0.6 + a), p.c, a * 1.2, 1) }
    this.monedas = this.monedas.filter((p) => (p.t += dt) < 1.9); this.monedas.forEach((p, i) => { p.vh -= 560 * dt; p.x += p.vx * dt; p.h += p.vh * dt; p.y += p.vy * dt; const s0 = (p.y < 10 ? ALZA : 0) + 3; if (p.h < s0) { p.h = s0; p.vh = Math.abs(p.vh) * 0.45; p.vx *= 0.7; p.vy *= 0.7; p.w *= 0.6 } M.compose(V.set(p.x, p.h, p.y), Q.setFromAxisAngle(S.set(0.8, 0.3, 0.52).normalize(), p.a + p.t * p.w), S.setScalar(Math.min(1, (1.9 - p.t) * 4))); this.mon.setMatrixAt(i, M) }); this.mon.count = this.monedas.length; this.mon.instanceMatrix.needsUpdate = true
    this.papeles = this.papeles.filter((p) => (p.t += dt) < 4 && p.h > (p.y < 10 ? ALZA : 0) + 1); this.papeles.forEach((p, i) => { p.h -= (70 + 20 * Math.sin(p.a)) * dt; p.x += Math.sin(p.t * 3 + p.a) * 34 * dt; M.compose(V.set(p.x, p.h, p.y), Q.setFromAxisAngle(S.set(Math.sin(p.a), 0.4, Math.cos(p.a)).normalize(), p.t * p.w), S.setScalar(1.5)); this.pap.setMatrixAt(i, M); co.set(p.c); this.pap.instanceColor.setXYZ(i, co.r, co.g, co.b) }); this.pap.count = this.papeles.length; this.pap.instanceMatrix.needsUpdate = this.pap.instanceColor.needsUpdate = true
    for (const r of this.rot) { const v = r.v; if (!v) continue; v.t += dt; if (v.t > 1) { r.v = null; r.s.visible = false; continue } const e = v.g * (v.t < 0.12 ? 0.4 + v.t * 6 : 1.12 - Math.min(0.12, (v.t - 0.12) * 0.8)); r.s.position.set(v.x, v.h + v.t * 34, v.y); r.s.scale.set(74 * e, 20.8 * e, 1); r.s.material.opacity = Math.min(1, (1 - v.t) * 4) }
    this.reparte(); this.br.instanceCount = this.kB; this.Bs.needsUpdate = this.Bc.needsUpdate = true

    // reflejo en el suelo y la imagen
    this.R.info.reset(); const ref = this.espejo ? 1 : 0; this.sT.uniforms.refleja.value = ref && !this.piso ? 1 : 0; this.sF.uniforms.refleja.value = ref && this.piso ? 1 : 0
    if (ref) this.refleja(this.piso ? ALZA : 0, this.piso ? 2 : 1)
    this.R.render(this.esc, this.cam)
  }
  refleja(h, capa) { // la misma escena vista desde debajo del suelo
    const a = this.cam, b = this.cam2; a.updateMatrixWorld(); M.set(1, 0, 0, 0, 0, -1, 0, 2 * h, 0, 0, 1, 0, 0, 0, 0, 1); b.projectionMatrix.copy(a.projectionMatrix); b.projectionMatrixInverse.copy(a.projectionMatrixInverse); b.matrixWorldInverse.copy(a.matrixWorldInverse).multiply(M); b.matrixWorld.copy(b.matrixWorldInverse).invert(); b.layers.set(capa)
    const f = this.esc.background; this.esc.background = null; this.R.setRenderTarget(this.esp); this.R.setClearColor(0x050208, 1); this.R.clear(); comun.enEspejo.value = 1; this.R.render(this.esc, b); comun.enEspejo.value = 0; this.R.setRenderTarget(null); this.esc.background = f
  }
  placa(m) { // el centro del óvalo
    const s = m.por > 1 ? `x${m.por}` : '', q = `${s}|${m.juntos.length}|${m.doble > 0 ? Math.ceil(m.doble) : 0}`; if (q === this.placaV) return
    this.placaV = q; const g = this.medC.getContext('2d'); g.clearRect(0, 0, 384, 224); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; const tx = (t, y, z, c) => { g.font = `400 ${z}px ${LETRA}`; g.lineWidth = z * 0.16; g.strokeStyle = '#050a24'; g.strokeText(t, 192, y); g.fillStyle = c; g.fillText(t, 192, y) }
    if (s) { tx(s, 92, 150, m.doble > 0 ? '#ff8fb0' : '#8affc8'); tx(m.doble > 0 ? `${Math.ceil(m.doble)} s` : `${m.juntos.length} de ${AMIGOS}`, 190, 42, '#fff') } else { tx(String(m.juntos.length), 84, 130, '#ffe27a'); tx(`de ${AMIGOS} en la foto`, 178, 40, '#cfd8ff') } this.medT.needsUpdate = true
  }
  apunta(m) { // dónde se cumple la misión que toca: [x, altura, y, tamaño]
    if (m.multi || m.enMuelle) return null
    const k = m.mision?.k, f = k === 'feria' ? FAROLES[m.faroles.findIndex((x) => !x)] : null, arriba = ['noria', 'coche', 'campana', 'feria'].includes(k)
    if (arriba && !this.piso) return [30, 30, 330, 0.75]; if (!arriba && this.piso) return null // si es en la Feria y la bola está abajo, por el carril del petardo
    if (k === 'tope') return [204, 62, 214]; if (k === 'noria') return [196, ALZA + 12, -156, 0.8]; if (k === 'torre') return [91, 34, 330, 0.8]; if (k === 'coche') return [196, ALZA + 62, -356]; if (k === 'campana') return [318, ALZA + 30, -262, 0.8]; if (k === 'tragaperras') return [301, 34, 330, 0.8]
    if (k === 'vencido') return m.malo ? [m.malo.x, 88, JEFE.y, 0.9] : [LETRAS[Math.max(0, m.letras.findIndex(Boolean))].x, 34, 347, 0.7]
    if (k === 'barcofin') return m.barco && !m.barco.hundido ? [m.barco.x, 52, BARCO.y, 0.8] : null
    return f ? [f.x, ALZA + 22, f.y, 0.8] : null
  }
}
export const VISTAS = { COCHES, H }
