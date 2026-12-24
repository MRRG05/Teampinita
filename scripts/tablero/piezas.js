// Caja de construcción de la maqueta. Todo va a parar a una sola malla con su color por vértice, más dos datos: luz propia y nieve que admite.
import { BoxGeometry, Color, ConeGeometry, CylinderGeometry, Euler, ExtrudeGeometry, IcosahedronGeometry, LatheGeometry, Matrix4, PlaneGeometry, Quaternion, Shape, SphereGeometry, TorusGeometry, TubeGeometry, CatmullRomCurve3, Vector2, Vector3 } from 'three'

export const pos = [], nor = [], col = [], aux = []
let M = new Matrix4(); const pila = []
let sem = 5
export const az = (a = 1, b) => { sem = (sem + 0x6d2b79f5) | 0; let t = Math.imul(sem ^ (sem >>> 15), 1 | sem); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; const r = ((t ^ (t >>> 14)) >>> 0) / 4294967296; return b == null ? r * a : a + r * (b - a) }
export const siembra = (n) => { sem = n }
export function en(x, y, z, ry, f, s = 1) { pila.push(M); M = M.clone().multiply(new Matrix4().compose(new Vector3(x, y, z), new Quaternion().setFromEuler(new Euler(...(Array.isArray(ry) ? ry : [0, ry || 0, 0]))), new Vector3(s, s, s))); f(); M = pila.pop() }
const cache = {}
const geo = (k, f) => cache[k] || (cache[k] = f().toNonIndexed())
const C = new Color(), v = new Vector3(), N3 = new Matrix4(), L = new Matrix4()
// o: e luz propia, n nieve (0 a 1), r giro [x,y,z], v variación de tono
export function pon(g, x, y, z, c, { e = 0, n = 0, r = [0, 0, 0], s = [1, 1, 1], v: va = 0.05 } = {}) {
  L.compose(new Vector3(x, y, z), new Quaternion().setFromEuler(new Euler(...r)), new Vector3(...s)); const T = M.clone().multiply(L); N3.copy(T).invert().transpose()
  C.set(c); const k = 1 + (az() - 0.5) * 2 * va, p = g.attributes.position, q = g.attributes.normal
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).applyMatrix4(T); pos.push(v.x, v.y, v.z)
    v.fromBufferAttribute(q, i).transformDirection(N3); nor.push(v.x, v.y, v.z); col.push(C.r * k, C.g * k, C.b * k); aux.push(e, n)
  }
}
// Rótulos y cuadros: un SVG pasado a cuadritos de color. Llevan nieve -1, que es la señal para que la tinta de los contornos no los emborrone
const LAM = {}
export async function carga(rotulos, dim = 200) {
  for (const [k, svg] of Object.entries(rotulos)) {
    const im = new Image(); im.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`; await im.decode()
    const a = im.naturalWidth / im.naturalHeight, w = Math.round(a > 1 ? dim : dim * a), h = Math.round(w / a), cv = Object.assign(document.createElement('canvas'), { width: w, height: h }), g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, w, h)
    const d = g.getImageData(0, 0, w, h).data, tiras = []; let u = null
    for (let y = 0; y < h; y++) { u = null; for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; if (d[i + 3] < 128) { u = null; continue } const c = (d[i] >> 4 << 8) | (d[i + 1] >> 4 << 4) | (d[i + 2] >> 4); if (u && u.c === c) u.n++; else tiras.push(u = { x, y, n: 1, c }) } }
    LAM[k] = { w, h, tiras }
  }
}
// Cuelga el rótulo k de ancho w, con su centro abajo en x, y, z. Si no lo hay, no pone nada
export function lamina(k, x, y, z, w, { r = 0, e = 0 } = {}) {
  const l = LAM[k]; if (!l) return 0
  const q = w / l.w; en(x, y, z, r, () => { for (const t of l.tiras) pon(geo('plano', () => new PlaneGeometry(1, 1)), (t.x + t.n / 2 - l.w / 2) * q, (l.h - t.y - 0.5) * q, 0, `#${t.c.toString(16).padStart(3, '0')}`, { e, n: -1, v: 0, s: [t.n * q, q * 1.02, 1] }) })
  return l.h * q
}
const cubo = () => geo('cubo', () => new BoxGeometry(1, 1, 1).translate(0, 0.5, 0))
export const caja = (x, y, z, w, h, d, c, o = {}) => pon(cubo(), x, y, z, c, { ...o, s: [w, h, d] })
export const cil = (x, y, z, r1, r2, h, c, o = {}, k = 14) => pon(geo(`c${k}|${(r2 / (r1 || 1)).toFixed(3)}`, () => new CylinderGeometry(r1 ? r2 / r1 : 1, r1 ? 1 : 0, 1, k).translate(0, 0.5, 0)), x, y, z, c, { ...o, s: [r1 || r2, h, r1 || r2] })
export const cono = (x, y, z, r, h, c, o = {}, k = 14) => pon(geo(`k${k}`, () => new ConeGeometry(1, 1, k).translate(0, 0.5, 0)), x, y, z, c, { ...o, s: [r, h, r] })
export const bola = (x, y, z, r, c, o = {}, k = 14) => pon(geo(`b${k}`, () => new SphereGeometry(1, k, Math.round(k * 0.7))), x, y, z, c, { ...o, s: Array.isArray(r) ? r : [r, r, r] })
export const roca = (x, y, z, r, c, o = {}) => pon(geo('ico', () => new IcosahedronGeometry(1, 1)), x, y, z, c, { ...o, s: Array.isArray(r) ? r : [r, r, r], r: [az(6), az(6), az(6)] })
export const aro = (x, y, z, R, r, c, o = {}, arc = 6.2832) => pon(geo(`t${(r / R).toFixed(3)}|${arc}`, () => new TorusGeometry(1, r / R, 8, 28, arc)), x, y, z, c, { ...o, s: [R, R, R] })
export const torno = (x, y, z, perfil, c, o = {}, k = 20) => pon(geo('l' + perfil + k, () => new LatheGeometry(perfil.map((p) => new Vector2(...p)), k)), x, y, z, c, o)
export const tubo = (pts, r, c, o = {}, cierra = false) => pon(new TubeGeometry(new CatmullRomCurve3(pts.map((p) => new Vector3(...p)), cierra), pts.length * 6, r, 6, cierra).toNonIndexed(), 0, 0, 0, c, o)
// Losa con cualquier contorno; pts en planta [x, z]
export const losa = (pts, y, h, c, o = {}) => { const s = new Shape(pts.map((p) => new Vector2(p[0], -p[1]))); pon(new ExtrudeGeometry(s, { depth: h, bevelEnabled: !!o.b, bevelSize: o.b || 0, bevelThickness: o.b || 0, bevelSegments: 2, curveSegments: 8 }).rotateX(-Math.PI / 2).toNonIndexed(), 0, y, 0, c, o) }
// Tejado a dos aguas: w ancho, d fondo, con la cumbrera a lo largo de x
const prisma = () => geo('prisma', () => { const s = new Shape([new Vector2(-0.5, 0), new Vector2(0.5, 0), new Vector2(0, 1)]); return new ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5).rotateY(Math.PI / 2) })
export function tejado(x, y, z, w, h, d, c, { n = 0.42, teja = true, muro } = {}) {
  if (muro) pon(prisma(), x, y, z, muro, { s: [w * 0.94, h * 0.94, d * 0.94] })
  const a = Math.atan2(h, d / 2), l = Math.hypot(h, d / 2) + 1
  for (const k of [-1, 1]) {
    en(x, y, z, k > 0 ? 0 : Math.PI, () => {
      pon(cubo(), 0, h / 2 - 0.2, d / 4 + 0.3, c, { n, r: [a, 0, 0], s: [w + 2, 1.1, l] })
      if (teja) for (let i = 0; i < w / 1.7; i++) pon(cubo(), -w / 2 + 0.2 + i * 1.7, h / 2 + 0.5, d / 4 + 0.6, c, { n, r: [a, 0, 0], s: [0.7, 0.75, l], v: 0.14 })
    })
  }
  caja(x, y + h - 0.2, z, w + 2.4, 1.3, 1.6, c, { n: n * 1.2 })
}
// Tejado a cuatro aguas
export const piramide = (x, y, z, w, h, d, c, o = {}) => pon(geo('pir', () => new ConeGeometry(Math.SQRT1_2, 1, 4).rotateY(Math.PI / 4).translate(0, 0.5, 0)), x, y, z, c, { n: 0.42, ...o, s: [w, h, d] })

// ---------- edificios ----------
const LUZ = ['#ffd27a', '#ffc65c', '#ffe09a']
export function ventana(x, y, z, w, h, { c, marco = '#f3e8d2', e = 0.75, r = 0 } = {}) {
  en(x, y, z, r, () => { caja(0, 0, 0, w + 0.9, h + 0.9, 0.5, marco); caja(0, 0.45, 0.2, w, h, 0.5, c || LUZ[Math.floor(az(3))], { e: az() < 0.8 ? e : 0.1 }); caja(0, 0.45, 0.35, 0.35, h, 0.5, marco); caja(0, -0.3, 0.4, w + 1.6, 0.5, 1, marco, { n: 1 }) })
}
// Reparte ventanas por las cuatro caras. deja: plantas bajas sin ventanas en la fachada (z+)
export function bloque(w, h, d, c, { plantas = 2, zoc = 0, vw = 2.6, vh = 3.4, deja = 0, marco, cor = '#efe2c8', e, paso = 6.4 } = {}) {
  caja(0, 0, 0, w, h, d, c); caja(0, 0, 0, w + 0.8, 1.2, d + 0.8, '#9b9184'); caja(0, h, 0, w + 1.6, 1, d + 1.6, cor, { n: 1 })
  const ph = (h - zoc) / plantas
  for (let p = 0; p < plantas; p++) for (const [lado, ancho, off, ry] of [['f', w, d / 2, 0], ['t', w, d / 2, Math.PI], ['d', d, w / 2, Math.PI / 2], ['i', d, w / 2, -Math.PI / 2]]) {
    if (lado === 'f' && p < deja) continue
    const n = Math.max(1, Math.floor(ancho / paso))
    en(0, 0, 0, ry, () => { for (let i = 0; i < n; i++) ventana((i - (n - 1) / 2) * (ancho / n), zoc + p * ph + (ph - vh) / 2, off, vw, vh, { marco, e }) })
  }
}
export function azotea(w, h, d, { trastos = 2, c = '#c9bda8' } = {}) {
  for (const [x, z, a, b] of [[0, d / 2, w, 1], [0, -d / 2, w, 1], [w / 2, 0, 1, d], [-w / 2, 0, 1, d]]) caja(x, h, z, a + 1, 2, b + 0.6, c, { n: 1 })
  caja(0, h + 0.7, 0, w - 1, 0.5, d - 1, '#cbbfae', { n: 0.46 })
  for (let i = 0; i < trastos; i++) { const x = az(-w / 3, w / 3), z = az(-d / 3, d / 3); caja(x, h + 1, z, az(2.5, 5), az(1.6, 3.2), az(2.5, 4), '#a9b0b2', { n: 1 }) }
}
export function toldo(x, y, z, w, d, a, b = '#fbf3e2', r = 0) { en(x, y, z, r, () => { const n = Math.max(3, Math.round(w / 2.2)), p = w / n; for (let i = 0; i < n; i++) { const c = i % 2 ? b : a, X = -w / 2 + (i + 0.5) * p; caja(X, 0, d / 2, p, 0.5, d * 1.06, c, { r: [0.42, 0, 0], n: 0.35 }); caja(X, -d * 0.24 - 1.1, d * 0.98, p, 1.3, 0.35, c) } }) }
export const puerta = (x, z, c = '#7a3f22', w = 3.4, h = 6, r = 0) => en(x, 0, z, r, () => { caja(0, 0, 0, w + 1.2, h + 0.8, 0.6, '#efe2c8'); caja(0, 0, 0.3, w, h, 0.5, c); caja(0, h * 0.45, 0.5, w * 0.6, h * 0.38, 0.3, '#ffd27a', { e: 0.8 }); aro(0, h * 0.86, 0.9, 0.9, 0.35, '#2f7a43') })
export const chimenea = (x, y, z, h = 6, c = '#b0563a') => { caja(x, y, z, 2.6, h, 2.6, c); caja(x, y + h, z, 3.4, 0.8, 3.4, '#8d4630', { n: 1 }) }
export function humo(x, y, z, s = 1) { for (let i = 0; i < 5; i++) bola(x + i * i * 0.55 * s, y + i * 2.1 * s, z, (0.8 + i * 0.3) * s, '#f4f1ea', { e: 0.25 }) }
export function cartel(x, y, z, w, h, c, borde = '#f6d27a', r = 0) { en(x, y, z, r, () => { caja(0, 0, 0, w, h, 0.8, borde); caja(0, 0.5, 0.25, w - 1, h - 1, 0.8, c) }) }

// ---------- mobiliario y naturaleza ----------
export function pino(x, z, s = 1, { luces = false, y = 0 } = {}) {
  en(x, y, z, az(6), () => {
    cil(0, 0, 0, 0.9, 0.7, 2.5, '#6b4327')
    for (let i = 0; i < 4; i++) cono(0, 1.8 + i * 2.5, 0, 4.6 - i * 0.95, 4.6, ['#2c6b43', '#2f7549', '#337d4e', '#38875a'][i], { n: 0.4, v: 0.1 }, 10)
    if (luces) { for (let i = 0; i < 22; i++) { const t = i / 22, a = t * 19, r = 4.4 * (1 - t) + 0.5; bola(Math.cos(a) * r, 2.6 + t * 8.6, Math.sin(a) * r, 0.42, ['#ff5a4d', '#ffd23f', '#5cc8ff', '#ff9ad5'][i % 4], { e: 1.3 }, 6) } bola(0, 13.4, 0, 1, '#ffe14d', { e: 1.6 }, 8) }
  }, s)
}
export function arbol(x, z, s = 1, c = '#6c9a4a') { en(x, 0, z, az(6), () => { cil(0, 0, 0, 0.9, 0.6, 5, '#7a5232'); for (let i = 0; i < 7; i++) { const a = i * 1.05, r = i ? 2.1 : 0; roca(Math.cos(a) * r, 6.6 + (i ? az(-0.7, 1) : 1.8), Math.sin(a) * r, az(2.1, 2.9), c, { n: 0.36, v: 0.12 }) } }, s) }
export const seto = (x, z, w, d = 2, h = 2.2) => { const n = Math.ceil(Math.max(w, d) / 1.7); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n - 0.5; roca(x + (w > d ? t * w : 0), h * 0.5, z + (w > d ? 0 : t * d), [1.35, h * 0.62, 1.35], '#4d8248', { n: 0.7, v: 0.12 }) } }
export function farola(x, z, s = 1) { en(x, 0, z, 0, () => { cil(0, 0, 0, 0.9, 0.7, 0.8, '#3a3f45'); cil(0, 0, 0, 0.32, 0.26, 9.5, '#3a3f45', {}, 8); bola(0, 10, 0, 1.05, '#ffe6a3', { e: 1.3 }, 10); cono(0, 10.7, 0, 1.3, 0.9, '#3a3f45', { n: 1 }, 8); aro(0, 7.4, 0.4, 0.9, 0.32, '#2f7a43') }, s) }
export function guirnalda(a, b, n = 12, cae = 2.6) { const pt = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * cae, a[2] + (b[2] - a[2]) * t]; tubo([0, 0.25, 0.5, 0.75, 1].map(pt), 0.12, '#4a3a2e'); for (let i = 1; i < n; i++) { const p = pt(i / n); bola(p[0], p[1] - 0.45, p[2], 0.55, ['#ffd98a', '#ff7a66', '#ffd98a', '#7fd0ff'][i % 4], { e: 1.4 }, 6) } }
export function mesa(x, z, c = '#b8743d', sil = 4) { cil(x, 0, z, 0.3, 0.3, 2.1, '#5a4636', {}, 6); cil(x, 2.3, z, 2.1, 2.1, 0.4, '#f7efe0', { n: 0.15 }); for (let i = 0; i < sil; i++) { const a = (i / sil) * 6.28 + 0.6, X = x + Math.cos(a) * 2.9, Z = z + Math.sin(a) * 2.9; caja(X, 0, Z, 1.1, 1.3, 1.1, c, { r: [0, -a, 0] }); caja(X + Math.cos(a) * 0.55, 1.2, Z + Math.sin(a) * 0.5, 0.25, 1.5, 1.1, c, { r: [0, -a, 0] }) } }
export function sombrilla(x, z, a = '#e2563f', b = '#fbf3e2') { cil(x, 0, z, 0.22, 0.22, 7, '#8a6a48', {}, 6); for (let i = 0; i < 8; i++) { const g = geo('gajo', () => new ConeGeometry(1, 1, 2, 1, true, 0, Math.PI / 4).translate(0, 0.5, 0)); pon(g, x, 5.8, z, i % 2 ? a : b, { s: [4.3, 2, 4.3], r: [0, (i * Math.PI) / 4, 0], n: 0.3, v: 0 }) } bola(x, 7.9, z, 0.4, a, {}, 6) }
export function coche(x, z, r, c, { furgo = false } = {}) { en(x, 0, z, r, () => { caja(0, 0.9, 0, 7.6, 1.9, 3.6, c); if (furgo) { caja(1.1, 2.6, 0, 5.2, 2.9, 3.5, c, { n: 0.7 }); caja(-2.5, 2.6, 0, 1.9, 1.7, 3.2, '#8fb9c9') } else { caja(0.3, 2.8, 0, 4.2, 1.4, 3.1, '#8fb9c9'); caja(0.3, 4.1, 0, 3.7, 0.4, 2.9, c, { n: 0.8 }) } for (const a of [-2.4, 2.4]) for (const b of [-1.7, 1.7]) pon(geo('rueda', () => new CylinderGeometry(1, 1, 0.7, 12).rotateX(Math.PI / 2)), a, 0.95, b, '#2f2c2b', { s: [0.95, 0.95, 1] }); for (const b of [-1.1, 1.1]) caja(-3.85, 1.6, b, 0.3, 0.7, 0.8, '#fff0b8', { e: 0.9 }) }) }
export const banco = (x, z, r = 0) => en(x, 0, z, r, () => { caja(0, 1.2, 0, 4.4, 0.35, 1.5, '#a5672f', { n: 0.5 }); caja(0, 1.7, -0.7, 4.4, 1.5, 0.3, '#a5672f'); caja(-1.7, 0, 0, 0.4, 1.2, 1.3, '#4a4a4a'); caja(1.7, 0, 0, 0.4, 1.2, 1.3, '#4a4a4a') })
export function valla(x1, z1, x2, z2, c = '#fdf6e8', h = 2.6) { const l = Math.hypot(x2 - x1, z2 - z1), n = Math.round(l / 1.7), r = -Math.atan2(z2 - z1, x2 - x1); en(x1, 0, z1, r, () => { for (let i = 0; i <= n; i++) caja((i / n) * l, 0, 0, 0.6, h, 0.4, c, { n: 1 }); caja(l / 2, h * 0.62, 0, l, 0.4, 0.25, c); caja(l / 2, h * 0.25, 0, l, 0.4, 0.25, c) }) }
export function gente(x, z, c, gorro = true) { cil(x, 0, z, 0.75, 0.45, 2, c, {}, 8); bola(x, 2.6, z, 0.72, '#efc39c', {}, 8); if (gorro) { cono(x, 2.95, z, 0.72, 1.3, '#cf2a3a', {}, 8); bola(x, 4.2, z, 0.28, '#fff', {}, 6) } }
export function muneco(x, z, s = 1) { en(x, 0, z, az(-0.5, 0.5), () => { bola(0, 1.7, 0, 2, '#fbfcff'); bola(0, 4.3, 0, 1.4, '#fbfcff'); cono(0, 4.3, 1.3, 0.35, 1.5, '#f08a2a', { r: [1.57, 0, 0] }, 6); for (const k of [-0.45, 0.45]) bola(k, 4.8, 1.25, 0.18, '#222', {}, 5); aro(0, 3.35, 0, 1.15, 0.38, '#cf2a3a', { r: [1.57, 0, 0] }); cil(0, 5.4, 0, 1.6, 1.6, 0.3, '#2c2c34'); cil(0, 5.6, 0, 1, 1, 1.7, '#2c2c34') }, s) }
export const regalo = (x, z, s, a, b, y = 0) => { caja(x, y, z, s, s * 0.85, s, a); caja(x, y, z, s * 1.04, s * 0.89, s * 0.2, b); caja(x, y, z, s * 0.2, s * 0.89, s * 1.04, b); bola(x - s * 0.17, y + s * 0.98, z, s * 0.18, b, {}, 6); bola(x + s * 0.17, y + s * 0.98, z, s * 0.18, b, {}, 6) }
export function bandera(x, y, z, h, c) { cil(x, y, z, 0.28, 0.2, h, '#7a5a3a', {}, 6); bola(x, y + h, z, 0.55, '#f0c247', {}, 8); caja(x + 2.7, y + h - 3.6, z, 5, 3, 0.35, c, { r: [0, 0.25, 0] }) }
export function via(x1, z1, x2, z2) { const l = Math.hypot(x2 - x1, z2 - z1), r = -Math.atan2(z2 - z1, x2 - x1); en(x1, 0, z1, r, () => { caja(l / 2, 0, 0, l, 0.35, 6.4, '#a39584', { n: 0.35 }); for (let i = 0; i < l / 2.4; i++) caja(1.2 + i * 2.4, 0.3, 0, 1, 0.4, 5.4, '#7a5537', { n: 0.35 }); for (const k of [-1.6, 1.6]) caja(l / 2, 0.6, k, l, 0.55, 0.45, '#8c9196') }) }
export function vagon(x, z, r, a, b, morro) { en(x, 0.9, z, r, () => { caja(0, 0.4, 0, 14, 5, 4.6, a, {}); caja(0, 5.4, 0, 13.4, 0.8, 4, '#dfe4e6', { n: 0.7 }); caja(0, 1, 0, 14.1, 1.1, 4.75, b); for (let i = -2; i <= 2; i++) caja(i * 2.7, 2.9, 0, 2, 1.7, 4.75, '#ffe3a0', { e: 0.7 }); if (morro) { caja(-7.4, 0.5, 0, 1.4, 4, 4.3, b); caja(-8, 2.9, 0, 0.5, 1.6, 3.6, '#7fb7cc') } }) }
