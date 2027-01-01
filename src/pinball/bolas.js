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
