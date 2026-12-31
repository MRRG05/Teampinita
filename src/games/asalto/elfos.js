// Los elfos de la guardia del becario, en 3D: cuerpo por piezas (cabeza, gorro, tronco, brazos y piernas) y posturas que se mezclan solas.
// Aquí solo se dibujan; lo que hacen está en guardia.js. Miran hacia +z y miden 1,5 m sin gorro.
import { Color, Euler, Matrix4, Quaternion, Vector3 } from 'three'
import { pieza, toon, contorno, Lote, clamp, textura } from './piezas'

const PIEL = '#f8cfa8', PIEL2 = '#e8a981', TINTA = '#2a1420', PELO = '#fffdf8', BOTA = '#6b3d22', CARTON = '#dcab6e', CARTON2 = '#b98449', ORO = '#ffcf3a'
export const TRAJE = { soldado: '#2fa356', veterano: '#c4304a', petardero: '#8a55c4', escudo: '#2593ad', tirador: '#3a62c9', cohetero: '#ef7a28', sargento: '#8a1f34' }

// ---------- modelos ----------
function cabeza(ko) { // el cuello está en (0, 0, 0)
  const p = pieza(); p.bola(0.3, PIEL, { y: 0.27, sx: 1.12, sy: 1, sz: 1.02, g: 14, h: 10, c2: '#f0b98f' })
  for (const d of [-1, 1]) {
    p.bola(0.13, PIEL, { x: d * 0.4, y: 0.33, z: -0.02, sx: 1.75, sy: 0.72, sz: 0.4, rz: d * 0.34, g: 9, h: 6, f: (v) => { const q = clamp((v.x * d + 0.13) / 0.26, 0, 1); v.y *= 1 - q * 0.75; v.z *= 1 - q * 0.6 } })
    p.bola(0.075, PIEL2, { x: d * 0.4, y: 0.33, z: 0.03, sx: 1.8, sy: 0.6, sz: 0.3, rz: d * 0.34, g: 6, h: 5 })
    p.bola(0.05, '#ff9c8c', { x: d * 0.19, y: 0.18, z: 0.235, sz: 0.4, sy: 0.7, g: 7, h: 5 })
    if (ko) for (const r of [-1, 1]) p.caja(0.15, 0.035, 0.03, TINTA, { x: d * 0.115, y: 0.3, z: 0.3, rz: r * 0.8, ry: d * 0.3, b: 0 })
    else {
      p.bola(0.082, '#fffef9', { x: d * 0.115, y: 0.29, z: 0.245, sy: 1.18, sz: 0.6, g: 9, h: 6 }); p.bola(0.046, TINTA, { x: d * 0.1, y: 0.285, z: 0.288, sy: 1.1, sz: 0.5, g: 8, h: 5 }); p.bola(0.016, '#fff', { x: d * 0.1 + 0.018, y: 0.305, z: 0.309, g: 5, h: 4 })
      p.caja(0.16, 0.042, 0.05, '#5a2c14', { x: d * 0.125, y: 0.395, z: 0.27, rz: d * 0.42, ry: d * 0.25, b: 0 })
    }
  }
  p.bola(0.055, '#ee9c7c', { y: 0.215, z: 0.32, g: 8, h: 6 })
  if (ko) p.bola(0.075, '#5a1420', { y: 0.095, z: 0.265, sy: 0.95, sz: 0.4, g: 10, h: 8 }); else { p.bola(0.085, '#5a1420', { y: 0.105, z: 0.262, sy: 0.42, sz: 0.4, g: 10, h: 6 }); p.caja(0.11, 0.022, 0.03, '#fff', { y: 0.122, z: 0.288, b: 0 }) }
  return p.fin()
}
const gorro = () => { // va con la cabeza hasta que se lo vuelan
  const p = pieza(), doblez = (v) => { const q = clamp((v.y + 0.27) / 0.54, 0, 1); v.x += q * q * 0.26; v.y -= q * q * q * 0.16; v.z -= q * q * 0.1 }
  p.tubo(0.025, 0.325, 0.54, '#fff', { y: 0.72, h: 5, g: 12, t: 1, c2: '#d8d8d8', f: doblez }); p.aro(0.315, 0.068, PELO, { y: 0.445, rx: Math.PI / 2, g: 14, h: 5 }); p.bola(0.085, PELO, { x: 0.27, y: 0.81, z: -0.1, g: 8, h: 6 }); p.bola(0.035, ORO, { x: 0.27, y: 0.72, z: -0.08, g: 6, h: 4 }); return p.fin()
}
const casco = () => { // el de los veteranos: una caja de cartón
  const p = pieza(); p.caja(0.74, 0.34, 0.66, CARTON, { y: 0.56, c2: CARTON2, b: 0.03 }); p.caja(0.17, 0.345, 0.67, '#fff3d6', { y: 0.562, b: 0.03 }); for (const d of [-1, 1]) { p.caja(0.34, 0.03, 0.62, '#ecc48e', { x: d * 0.47, y: 0.8, rz: d * 0.62, b: 0.01 }); p.caja(0.68, 0.03, 0.26, '#e2b67c', { z: d * 0.4, y: 0.79, rx: -d * 0.7, b: 0.01 }) } p.caja(0.3, 0.1, 0.02, '#b3172e', { x: -0.0, y: 0.5, z: 0.345, rz: -0.06, b: 0 }); p.caja(0.24, 0.03, 0.03, '#fff', { y: 0.5, z: 0.348, rz: -0.06, b: 0 }); return p.fin()
}
const tronco = () => { // la cadera está en (0, 0, 0); los hombros, a 0,5
  const p = pieza(), pico = (v) => { if (v.y < -0.24) { const a = Math.atan2(v.z, v.x); v.y += Math.abs(Math.sin(a * 4)) * 0.09 } }
  p.tubo(0.19, 0.27, 0.56, '#fff', { y: 0.24, h: 3, g: 12, t: 1, c2: '#bdbdbd', f: (v) => { const q = Math.abs(v.y) < 0.2 ? 0.02 : 0; v.x *= 1 + q; v.z *= 0.92 } }); p.tubo(0.26, 0.33, 0.16, '#f2f2f2', { y: -0.09, h: 1, g: 16, t: 1, hueco: 1, f: pico }); p.tubo(0.255, 0.265, 0.09, '#3a2016', { y: 0.06, g: 12, sz: 0.95 }); p.caja(0.13, 0.12, 0.05, ORO, { y: 0.06, z: 0.255, b: 0 }); p.caja(0.06, 0.05, 0.06, '#8a5a12', { y: 0.06, z: 0.258, b: 0 })
  p.aro(0.17, 0.075, PELO, { y: 0.5, rx: Math.PI / 2, g: 12, h: 5 }); for (const y of [0.2, 0.32]) p.bola(0.03, ORO, { y, z: 0.235 - y * 0.07, g: 6, h: 4 }); return p.fin()
}
const brazo = () => { const p = pieza(); p.tubo(0.085, 0.105, 0.3, '#fff', { y: -0.13, t: 1, c2: '#cfcfcf', g: 8 }); p.bola(0.09, '#fff', { t: 1, g: 8, h: 5 }); p.aro(0.09, 0.038, PELO, { y: -0.28, rx: Math.PI / 2, g: 9, h: 4 }); p.bola(0.1, '#d93a2c', { y: -0.36, sy: 1.05, g: 9, h: 6 }); p.bola(0.045, '#d93a2c', { y: -0.34, z: 0.09, g: 5, h: 4 }); return p.fin() }
const pierna = () => { const p = pieza(); for (let i = 0; i < 4; i++) p.tubo(0.083 - i * 0.003, 0.086 - i * 0.003, 0.076, i % 2 ? '#e2364a' : '#fff7ea', { y: -0.05 - i * 0.075, g: 8 }); p.tubo(0.1, 0.095, 0.14, BOTA, { y: -0.37, g: 8 }); p.aro(0.1, 0.028, '#8a5230', { y: -0.31, rx: Math.PI / 2, g: 9, h: 4 }); p.bola(0.12, BOTA, { y: -0.42, z: 0.07, sy: 0.55, sz: 1.45, g: 9, h: 6, f: (v) => { if (v.z > 0.05) v.y += (v.z - 0.05) * 1.3 } }); p.bola(0.036, ORO, { y: -0.335, z: 0.25, g: 5, h: 4 }); return p.fin() }
const tirabolas = () => { const p = pieza(); p.tubo(0.095, 0.095, 0.72, CARTON, { rx: Math.PI / 2, z: 0.16, c2: '#e6bd86', g: 9, hueco: 1 }); p.tubo(0.13, 0.11, 0.1, CARTON2, { rx: Math.PI / 2, z: 0.52, g: 9, hueco: 1 }); p.bola(0.088, '#241008', { z: 0.5, sz: 0.2, g: 8, h: 4 }); for (const z of [-0.08, 0.3]) p.aro(0.098, 0.022, '#fff3d6', { z, g: 9, h: 4 }); p.bola(0.15, '#eef5ff', { y: 0.15, z: -0.02, g: 9, h: 7 }); p.tubo(0.12, 0.05, 0.1, CARTON2, { y: 0.09, z: -0.02, g: 10 }); p.caja(0.05, 0.16, 0.07, '#7a4a22', { y: -0.12, z: 0.02, b: 0 }); p.caja(0.05, 0.12, 0.06, '#7a4a22', { y: -0.1, z: 0.3, b: 0 }); return p.fin() }
const petardos = () => { const p = pieza(), C = ['#e0283f', '#2f6fd0', '#ffd23f', '#2fa356', '#e0283f', '#ef7a28', '#e0283f']; C.forEach((c, i) => { const a = (i / 6) * TAU2, r = i === 6 ? 0 : 0.085; p.tubo(0.044, 0.044, 0.34, c, { x: Math.cos(a) * r, z: Math.sin(a) * r, y: 0.12, g: 8 }); p.tubo(0.012, 0.012, 0.09, '#5a4a3a', { x: Math.cos(a) * r, z: Math.sin(a) * r, y: 0.32, g: 5 }) }); p.aro(0.13, 0.025, '#fff3d6', { y: 0.12, rx: Math.PI / 2, g: 14, h: 5 }); return p.fin() }, TAU2 = Math.PI * 2
const mochila = () => { const p = pieza(); p.caja(0.3, 0.34, 0.14, CARTON, { y: 0.26, z: -0.27, c2: CARTON2, b: 0.02 }); for (const d of [-1, 1]) { p.tubo(0.085, 0.085, 0.44, d > 0 ? '#e0283f' : '#2f6fd0', { x: d * 0.17, y: 0.26, z: -0.33, g: 12 }); p.tubo(0.0, 0.1, 0.16, '#ffd23f', { x: d * 0.17, y: 0.56, z: -0.33, g: 12 }); p.tubo(0.06, 0.09, 0.08, '#3a2a30', { x: d * 0.17, y: 0.0, z: -0.33, g: 10 }) } return p.fin() }
const peto = () => { const p = pieza(); p.caja(0.52, 0.36, 0.14, CARTON, { y: 0.29, z: 0.21, c2: CARTON2, b: 0.025, rx: -0.12 }); p.caja(0.11, 0.365, 0.145, '#fff3d6', { y: 0.29, z: 0.212, b: 0.02, rx: -0.12 }); p.caja(0.52, 0.36, 0.1, CARTON2, { y: 0.29, z: -0.24, b: 0.02 }); return p.fin() }
const bigote = () => { const p = pieza(); for (const d of [-1, 1]) p.bola(0.1, '#4a2412', { x: d * 0.1, y: 0.15, z: 0.31, sx: 1.35, sy: 0.6, sz: 0.55, rz: -d * 0.35, g: 12, h: 8 }); p.tubo(0.34, 0.36, 0.13, '#5a1020', { y: 0.52, g: 18 }); p.bola(0.36, '#8a1f34', { y: 0.57, sy: 0.62, g: 18, h: 10 }); p.bola(0.24, '#2a0a12', { y: 0.49, z: 0.29, sy: 0.16, sz: 0.85, g: 14, h: 6 }); p.bola(0.075, ORO, { y: 0.66, z: 0.29, sz: 0.5, g: 8, h: 6 }); return p.fin() } // gorra de plato y mostacho del sargento
const ametra = () => { const p = pieza(); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU2; p.tubo(0.042, 0.042, 0.8, CARTON, { rx: Math.PI / 2, x: Math.cos(a) * 0.095, y: Math.sin(a) * 0.095, z: 0.45, g: 8 }) } for (const z of [0.1, 0.5, 0.82]) p.aro(0.14, 0.035, '#fff3d6', { z, g: 16, h: 6 }); p.tubo(0.2, 0.22, 0.32, '#8a1f34', { rx: Math.PI / 2, z: -0.1, g: 14 }); p.bola(0.24, '#eef5ff', { y: 0.26, z: -0.1, g: 14, h: 10 }); p.tubo(0.18, 0.1, 0.14, CARTON2, { y: 0.17, z: -0.1, g: 12 }); return p.fin() }

const M = new Matrix4(), M2 = new Matrix4(), R0 = new Matrix4(), TR = new Matrix4(), CA = new Matrix4(), Q = new Quaternion(), E = new Euler(), V = new Vector3(), U = new Vector3(1, 1, 1), Z = new Vector3()
const arma3 = (out, x, y, z, rx, ry, rz, s = 1) => out.compose(V.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), Z.setScalar(s))

// ---------- posturas ----------
// h: altura de la cadera · l: inclinación del tronco · w: giro del tronco · c: cabeceo · cw: giro de cabeza · b1 b2: brazos (atrás-adelante) · s1 s2: cuánto se abren · p1 p2: piernas · q: piernas abiertas · a: arma [x, y, z, rx, ry]
const POSE = {
  firme: { h: 0.45, l: 0.03, b1: -0.75, b2: -0.95, s1: -0.3, s2: -0.32, p1: 0, p2: 0, q: 0.09, ax: 0.02, ay: 0.22, az: 0.3, ar: 0.5, aw: -0.7 },
  apunta: { h: 0.43, l: 0.08, b1: -1.5, b2: -1.42, s1: -0.32, s2: -0.3, p1: -0.3, p2: 0.3, q: 0.1, ax: 0, ay: 0.36, az: 0.32, ar: 0, aw: 0 },
  agacha: { h: 0.25, l: 0.42, c: -0.25, b1: -0.9, b2: -0.8, s1: -0.3, s2: -0.3, p1: -1.15, p2: -0.85, q: 0.22, ax: 0, ay: 0.3, az: 0.3, ar: -0.55, aw: 0.4 },
  corre: { h: 0.45, l: 0.3, b1: -0.9, b2: -0.8, s1: -0.15, s2: -0.2, q: 0.03, ax: 0, ay: 0.26, az: 0.28, ar: 0.35, aw: -0.8 },
  carga: { h: 0.45, l: 0.36, b1: -2.7, b2: -2.6, s1: -0.2, s2: -0.2, q: 0.03, ax: 0, ay: 0.98, az: 0.02, ar: 0, aw: 0 }, // el de los petardos, con los brazos en alto
  lanza: { h: 0.45, l: -0.12, w: 0.5, b1: -0.6, b2: -2.9, s1: 0.5, s2: 0.2, p1: 0.25, p2: -0.3, q: 0.1, ax: 0.1, ay: 0.2, az: 0.25, ar: 0.6, aw: 0.6 },
  dolor: { h: 0.4, l: -0.42, c: -0.3, b1: -0.5, b2: -0.9, s1: 1.1, s2: 1.1, p1: -0.35, p2: 0.1, q: 0.14, ax: 0.25, ay: 0.15, az: 0.3, ar: 0.9, aw: 0.7 },
  vuela: { h: 0.5, l: -0.5, c: -0.5, b1: -2.2, b2: -2.5, s1: 0.8, s2: 0.8, p1: -0.9, p2: 0.4, q: 0.3, ax: 0, ay: 0.2, az: 0.4, ar: 1, aw: 0.6 },
  sienta: { h: 0.13, l: 0.02, b1: 0.25, b2: 0.2, s1: 0.5, s2: 0.5, p1: -1.5, p2: -1.45, q: 0.34, ax: 0.5, ay: -0.1, az: 0.2, ar: 0, aw: 1.4 },
  rinde: { h: 0.45, l: -0.05, b1: -2.9, b2: -2.9, s1: 0.45, s2: 0.45, q: 0.09, ax: 0, ay: -9, az: 0, ar: 0, aw: 0 },
  cuelga: { h: 0.5, l: 0.05, b1: -2.95, b2: -2.95, s1: -0.08, s2: -0.08, p1: -0.25, p2: 0.15, q: 0.05, ax: 0, ay: 0.2, az: -0.28, ar: -1.2, aw: 0.5 },
  jet: { h: 0.45, l: 0.22, c: -0.1, b1: -1.4, b2: -1.35, s1: -0.3, s2: -0.3, p1: 0.45, p2: 0.7, q: 0.08, ax: 0, ay: 0.34, az: 0.3, ar: 0.25, aw: 0 },
}
const CLAVES = ['h', 'l', 'w', 'c', 'cw', 'b1', 'b2', 's1', 's2', 'p1', 'p2', 'q', 'ax', 'ay', 'az', 'ar', 'aw', 'ro']
export const posturaNueva = (n = 'firme') => { const o = {}; for (const k of CLAVES) o[k] = POSE[n][k] || 0; return o }
export function mezcla(p, nombre, dt, t, v = 0, rapidez = 13) { // acerca la postura actual a la pedida; v = velocidad de carrera
  const D = POSE[nombre], q = Math.min(1, dt * rapidez)
  for (const k of CLAVES) p[k] += ((D[k] || 0) - p[k]) * q
  if (nombre === 'corre' || nombre === 'carga') { p.fase = (p.fase || 0) + dt * (4 + v * 2.5); const s = Math.sin(p.fase); p.p1 = s * 1.05; p.p2 = -s * 1.05; p.h = 0.45 + Math.abs(Math.cos(p.fase)) * 0.07; p.w = s * 0.2; if (nombre === 'corre') { p.b1 = -0.9 - s * 0.35; p.b2 = -0.8 + s * 0.35 } } else if (nombre === 'firme' || nombre === 'apunta') p.h += Math.sin(t * 2.6 + (p.f0 || 0)) * 0.0016
  return p
}

export function creaElfos(padre, max = 26) {
  const mat = toon(), bor = contorno(1), L = (g, n = max, o = {}) => new Lote(padre, g, o.mat || mat, n, { borde: o.sin ? null : bor })
  const l = { cabeza: L(cabeza(false)), ko: L(cabeza(true)), gorro: L(gorro(), max + 14), casco: L(casco(), 16), tronco: L(tronco()), brazo: L(brazo(), max * 2), pierna: L(pierna(), max * 2), arma: L(tirabolas(), max + 8), petardos: L(petardos(), 10), mochila: L(mochila(), 8), peto: L(peto(), 12), bigote: L(bigote(), 3), ametra: L(ametra(), 3) }
  const tx = (rota) => textura(256, 256, (g) => {
    const q = g.createLinearGradient(0, 0, 0, 256); q.addColorStop(0, '#dcab6e'); q.addColorStop(1, '#bd8a50'); g.fillStyle = q; g.fillRect(0, 0, 256, 256); for (let k = 0; k < 32; k++) { g.fillStyle = k % 2 ? 'rgba(120,70,25,.08)' : 'rgba(255,240,205,.1)'; g.fillRect(0, k * 8, 256, 4) } g.fillStyle = 'rgba(255,248,224,.85)'; g.fillRect(106, 0, 44, 256)
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#8a1c2a'; g.font = '900 50px Lilita, system-ui'; if (rota < 2) { g.fillText('NO', 128, 96); g.fillText('TIRAR', 128, 152) } else { g.font = '900 96px Lilita, system-ui'; g.fillText('¡AY!', 128, 128) }
    g.fillStyle = '#3a2214'; const H = [[52, 60, 17], [206, 76, 21], [64, 206, 14], [196, 200, 24], [128, 40, 13], [30, 130, 19]]; for (const [x, y, r] of H.slice(0, rota * 3)) { g.beginPath(); for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU2, d = r * (i % 2 ? 0.7 : 1.15); g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d) } g.fill() } g.strokeStyle = '#7a4a1c'; g.lineWidth = 12; g.strokeRect(0, 0, 256, 256)
  }), ge = pieza(); ge.caja(0.92, 1.12, 0.07, '#ffffff', { b: 0.02 }); const geo = ge.fin(), uv = new Float32Array((geo.attributes.position.count) * 2); for (let i = 0; i < geo.attributes.position.count; i++) { uv[i * 2] = geo.attributes.position.getX(i) / 0.92 + 0.5; uv[i * 2 + 1] = geo.attributes.position.getY(i) / 1.12 + 0.5 } geo.setAttribute('uv', new geo.attributes.position.constructor(uv, 2))
  l.escudos = [0, 1, 2].map((r) => L(geo, 5, { mat: toon({ map: tx(r), borde: 0.2 }) }))
  const color = {}; for (const k in TRAJE) color[k] = new Color(TRAJE[k])
  const BL = new Color('#fff')
  return {
    l, color,
    // e: { x, y, z, yaw, que, p (postura), esc, luz, incl, lado, vuelta, ko, singorro, sinpeto, escudo (0-3), esc2 }
    pon(e) {
      const p = e.p, s = e.esc || 1, c = color[e.que] || color.soldado, z = e.luz || 0
      R0.compose(V.set(e.x, e.y, e.z), Q.setFromEuler(E.set(0, e.yaw, 0)), Z.set(s * (e.ancho || 1), s * (e.alto || 1), s * (e.ancho || 1))); if (e.vuelta || e.vira) R0.multiply(arma3(M, 0, 0.55, 0, e.vuelta || 0, 0, e.vira || 0)).multiply(M.makeTranslation(0, -0.55, 0))
      TR.multiplyMatrices(R0, arma3(M, 0, p.h, 0, p.l + (e.golpeX || 0), p.w, (e.golpeZ || 0) + (p.ro || 0))); l.tronco.mete(TR, c, z)
      CA.multiplyMatrices(TR, arma3(M, 0, 0.5, 0, p.c - p.l * 0.6 + (e.mira || 0) + (e.golpeX || 0) * 0.8, p.cw - p.w * 0.7, (e.golpeZ || 0) * 1.2)); (e.ko ? l.ko : l.cabeza).mete(CA, BL, z); const jefe = e.que === 'sargento'; if (jefe) l.bigote.mete(CA, BL, z); else if (!e.singorro) (e.que === 'veterano' ? l.casco : l.gorro).mete(CA, c, z)
      if (e.que === 'veterano' && !e.sinpeto || jefe) l.peto.mete(TR, BL, z); if (e.que === 'cohetero' && !e.sinmochila) l.mochila.mete(TR, BL, z)
      l.brazo.mete(M2.multiplyMatrices(TR, arma3(M, 0.235, 0.41, 0, p.b1, 0, p.s1)), c, z); l.brazo.mete(M2.multiplyMatrices(TR, arma3(M, -0.235, 0.41, 0, p.b2, 0, -p.s2)), c, z)
      l.pierna.mete(M2.multiplyMatrices(R0, arma3(M, 0.115, p.h + 0.02, 0, p.p1, 0, p.q)), BL, z); l.pierna.mete(M2.multiplyMatrices(R0, arma3(M, -0.115, p.h + 0.02, 0, p.p2, 0, -p.q)), BL, z)
      if (!e.sinarma && p.ay > -5) { M2.multiplyMatrices(TR, arma3(M, p.ax, p.ay, p.az, p.ar, p.aw, 0)); (jefe ? l.ametra : e.que === 'petardero' ? l.petardos : l.arma).mete(M2, BL, z) }
      if (e.escudo > 0) l.escudos[3 - e.escudo].mete(M2.multiplyMatrices(R0, arma3(M, 0, 0.62 + (e.escY || 0), 0.5, 0.06, 0, (e.golpeZ || 0) * 0.5)), BL, z)
    },
    suelto(que, m, c) { l[que]?.mete(m, color[c] || BL) }, // piezas que salen volando
    fin() { for (const k in l) Array.isArray(l[k]) ? l[k].forEach((q) => q.fin()) : l[k].fin() },
  }
}
