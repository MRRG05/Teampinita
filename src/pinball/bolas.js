// Las bolas que se pueden elegir. Solo cambia cómo se ven: todas pesan y ruedan igual.
// a y b, los dos colores; d, el dibujo; luz, la estela y el resplandor; propia, cuánto brilla aunque la mesa esté a oscuras
export const TIPOS = [
  { k: 'tenis', n: 'Tenis', a: '#c4ff22', b: '#ffffff', d: 1, luz: '#c4ff3a', propia: 0.6 },
  { k: 'perla', n: 'Perla', a: '#ffffff', b: '#ffffff', d: 0, luz: '#e4f0ff', propia: 0.75 },
  { k: 'lunares', n: 'Lunares', a: '#ff2f96', b: '#ffffff', d: 2, luz: '#ff7cc0', propia: 0.5 },
  { k: 'furbo', n: 'Furbo', a: '#ffffff', b: '#15121c', d: 2, luz: '#e4f0ff', propia: 0.68 },
  { k: 'pina', n: 'Piña', a: '#ffe03a', b: '#9a5200', d: 3, luz: '#ffdc4a', propia: 0.66 },
  { k: 'cromo', n: 'Cromo', a: '#ffffff', b: '#ffffff', d: -1, luz: '#cfe2ff', propia: 0 },
]
const CLAVE = 'tp_pb_bola'
export const tipoDe = (k) => TIPOS.find((t) => t.k === k) || TIPOS[0]
export const lee = () => { try { return tipoDe(localStorage.getItem(CLAVE)).k } catch { return TIPOS[0].k } }
export const guarda = (k) => { try { localStorage.setItem(CLAVE, k) } catch { /* sin almacenamiento */ } }

// El dibujo de cada bola en el punto (x, y, z) de la esfera: 0, el color de fondo; 1, el otro. El mismo que el de bolaMat, en tres/sombra.js
const dibujo = (d, x, y, z) => {
  if (d === 1) return Math.abs(z - 2.4 * x * y) < 0.1 ? 1 : 0
  if (d === 2) { const a = Math.abs(x), b = Math.abs(y), c = Math.abs(z); return Math.max(0.5257 * b + 0.8507 * c, 0.5257 * a + 0.8507 * b, 0.8507 * a + 0.5257 * c) > 0.935 ? 1 : 0 }
  if (d === 3) { const u = (Math.atan2(z, x) * 4) / Math.PI, v = y * 2.8, e = (q) => Math.abs(q - Math.floor(q) - 0.5); return Math.max(e(u + v), e(u - v)) > 0.45 ? 1 : 0 }
  return 0
}
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), hechas = {}
// La bola pintada en un lienzo, para elegirla y para la mesa plana
export function pintada(k) {
  if (hechas[k]) return hechas[k]
  const N = 96, t = tipoDe(k), A = rgb(t.a), B = rgb(t.b), c = (hechas[k] = document.createElement('canvas')); c.width = c.height = N
  const g = c.getContext('2d'), im = g.createImageData(N, N)
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    let s = 0; const q = [0, 0, 0]
    for (const [a, b] of [[0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]]) {
      const x = ((i + a) * 2) / N - 1, y = 1 - ((j + b) * 2) / N, r2 = (x * x + y * y) / 0.94; if (r2 > 1) continue
      const z = Math.sqrt(1 - r2), u = 0.82 * x + 0.57 * z, w = 0.82 * z - 0.57 * x, v = 0.9 * y + 0.43 * w, l = 0.9 * w - 0.43 * y // un poco girada, que se vea el dibujo
      const sol = Math.max(0, -0.42 * x + 0.66 * y + 0.62 * z), br = Math.pow(Math.max(0, -0.36 * x + 0.5 * y + 0.79 * z), 60), ca = 0.35 + 0.65 * Math.min(1, z * 2.2)
      let col; if (t.d < 0) { const h = y > -0.05 ? 110 + 130 * y : 60 + 170 * Math.max(0, -y - 0.25); col = [h * 0.95, h, Math.min(255, h * 1.14)] } else { const m = dibujo(t.d, u, v, l); col = A.map((p, e) => (p + (B[e] - p) * m) * (0.5 + 0.55 * sol)) }
      s++; for (let e = 0; e < 3; e++) q[e] += Math.min(255, col[e] * ca + 255 * br)
    }
    if (s) { const o = (j * N + i) * 4; for (let e = 0; e < 3; e++) im.data[o + e] = q[e] / s; im.data[o + 3] = (s * 255) / 4 }
  }
  g.putImageData(im, 0, 0); return c
}
export const dibujoDe = (k) => pintada(k).toDataURL()

// La bola rodando de verdad, para la mesa en 2D: el dibujo le da la vuelta a la esfera según avanza
const NB = 64
let ESF = null
const esfera = () => (ESF ||= (() => { // de cada punto de la bola: dónde cae en la esfera, cuánta luz le da y su brillo
  const l = []
  for (let j = 0; j < NB; j++) for (let i = 0; i < NB; i++) {
    const x = ((i + 0.5) * 2) / NB - 1, y = 1 - ((j + 0.5) * 2) / NB, r = Math.hypot(x, y) / 0.97; if (r > 1.03) continue
    const z = Math.sqrt(Math.max(0, 1 - r * r)), sol = Math.max(0, -0.42 * x + 0.66 * y + 0.62 * z), br = Math.pow(Math.max(0, -0.36 * x + 0.5 * y + 0.79 * z), 50), ca = 0.35 + 0.65 * Math.min(1, z * 2.2)
    l.push(x / 0.97, y / 0.97, z, (0.5 + 0.55 * sol) * ca, 255 * br, 255 * Math.min(1, Math.max(0, (1.03 - r) * 20)), (j * NB + i) * 4)
  }
  return new Float32Array(l)
})())
export class Rodante {
  constructor() { this.c = document.createElement('canvas'); this.c.width = this.c.height = NB; this.g = this.c.getContext('2d'); this.im = this.g.createImageData(NB, NB); this.m = [1, 0, 0, 0, 0.9, -0.43, 0, 0.43, 0.9]; this.k = null; this.va = 1; this.n = 0 }
  rueda(dx, dy) { // lo que ha avanzado, en radios
    const d = Math.hypot(dx, dy); if (d < 1e-3) return
    const a = Math.min(0.8, d), s = Math.sin(a), c = Math.cos(a), x = dy / d, y = dx / d, C = 1 - c, M = this.m, R = [c + x * x * C, x * y * C, y * s, x * y * C, c + y * y * C, -x * s, -y * s, x * s, c]
    this.m = [0, 1, 2].flatMap((i) => [0, 1, 2].map((j) => R[i * 3] * M[j] + R[i * 3 + 1] * M[3 + j] + R[i * 3 + 2] * M[6 + j])); this.va += a
    if (++this.n % 120 === 0) { const q = this.m, n = (v) => { const h = Math.hypot(...v); return v.map((w) => w / h) }, u = n(q.slice(0, 3)), p = u[0] * q[3] + u[1] * q[4] + u[2] * q[5], v = n([0, 1, 2].map((i) => q[3 + i] - p * u[i])); this.m = [...u, ...v, u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]] } // que no se deforme con tanta vuelta
  }
  dibuja(t) {
    if (t.d <= 0) return pintada(t.k)
    if (this.k === t.k && this.va < 0.04) return this.c
    this.k = t.k; this.va = 0; const E = esfera(), D = this.im.data, M = this.m, A = rgb(t.a), B = rgb(t.b)
    for (let n = 0; n < E.length; n += 7) {
      const x = E[n], y = E[n + 1], z = E[n + 2], q = dibujo(t.d, M[0] * x + M[3] * y + M[6] * z, M[1] * x + M[4] * y + M[7] * z, M[2] * x + M[5] * y + M[8] * z) ? B : A, s = E[n + 3], b = E[n + 4], o = E[n + 6]
      D[o] = q[0] * s + b; D[o + 1] = q[1] * s + b; D[o + 2] = q[2] * s + b; D[o + 3] = E[n + 5]
    }
    this.g.putImageData(this.im, 0, 0); return this.c
  }
}
