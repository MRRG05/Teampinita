// Cantero de Piñaball: junta piezas (paredes, torres, tubos…) en una sola malla, con su color y su acabado en cada vértice,
// para que toda la máquina se pinte de una vez. La mesa (x, y) pasa a ser (X = x - 210, Z = y) y Y es la altura.
import { BufferAttribute, BufferGeometry, Color, Matrix4, ShapeUtils, Vector2, Vector3 } from 'three'

export const X0 = 210
const co = new Color(), v = new Vector3()
const resta = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const uni = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l] }

export class Obra {
  constructor() { this.P = []; this.N = []; this.U = []; this.C = []; this.K = []; this.M = new Matrix4(); this.pila = []; this.de('#ffffff') }
  // color y acabado de lo que venga: metal (0 a 1), rugosidad (0 espejo, 1 mate) y luz propia
  de(color, { metal = 0, rug = 0.45, luz = 0 } = {}) { co.set(color); this.c = [co.r, co.g, co.b]; this.k = [metal, rug, luz]; return this }
  en(x, y, z, ry = 0, f) { // pone piezas en otro sitio, giradas
    this.pila.push(this.M.clone()); this.M.multiply(new Matrix4().makeRotationY(ry).setPosition(x, y, z)); f(this); this.M = this.pila.pop(); return this
  }
  con(m, f) { this.pila.push(this.M.clone()); this.M.multiply(m); f(this); this.M = this.pila.pop(); return this }
  vert(p, n, u) {
    v.set(...p).applyMatrix4(this.M); this.P.push(v.x, v.y, v.z); v.set(...n).transformDirection(this.M); this.N.push(v.x, v.y, v.z)
    this.U.push(u ? u[0] : -1, u ? u[1] : -1); this.C.push(...this.c); this.K.push(...this.k)
  }
  tri(a, b, c, n, ua, ub, uc) { const m = n || uni(cruz(resta(b, a), resta(c, a))), t = Array.isArray(m[0]) ? m : [m, m, m]; this.vert(a, t[0], ua); this.vert(b, t[1], ub); this.vert(c, t[2], uc); return this }
  cara(a, b, c, d, n, r) { // cuadrilátero; r = trozo del atlas [u0, v0, u1, v1], con a abajo a la izquierda y c arriba a la derecha
    const q = r ? [[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]] : []; const m = n || uni(cruz(resta(b, a), resta(d, a))), t = Array.isArray(m[0]) ? m : [m, m, m, m]
    this.tri(a, b, c, [t[0], t[1], t[2]], q[0], q[1], q[2]); return this.tri(a, c, d, [t[0], t[2], t[3]], q[0], q[2], q[3])
  }
  caja(x, y, z, w, h, d, r = {}) { // centrada en x y z, apoyada en y. r: dibujo de cada cara
    const a = x - w / 2, b = x + w / 2, e = y + h, f = z - d / 2, g = z + d / 2
    this.cara([a, y, g], [b, y, g], [b, e, g], [a, e, g], [0, 0, 1], r.frente || r.todo); this.cara([b, y, f], [a, y, f], [a, e, f], [b, e, f], [0, 0, -1], r.detras || r.todo)
    this.cara([a, y, f], [a, y, g], [a, e, g], [a, e, f], [-1, 0, 0], r.lado || r.todo); this.cara([b, y, g], [b, y, f], [b, e, f], [b, e, g], [1, 0, 0], r.lado || r.todo)
    return this.cara([a, e, g], [b, e, g], [b, e, f], [a, e, f], [0, 1, 0], r.tapa)
  }
  // Polígono [x, z] levantado de y0 a y1, con el canto de arriba matado (b). tapa: cómo se pinta lo de arriba; uv: con qué trozo del dibujo
  prisma(pts, y0, y1, { b = 1.2, tapa, uv, suave = 0.75, lados = true, encima = true } = {}) {
    let p = pts.map((q) => [q[0], q[1]]), area = 0
    p.forEach((q, i) => { const r = p[(i + 1) % p.length]; area += q[0] * r[1] - r[0] * q[1] }); if (area < 0) p.reverse()
    const n = p.length, al = (q) => (Array.isArray(y1) ? y1[0] + (y1[1] - y1[0]) * Math.max(0, Math.min(1, (q[1] - y1[2]) / (y1[3] - y1[2]))) : y1)
    const no = p.map((q, i) => { const r = p[(i + 1) % n], dx = r[0] - q[0], dz = r[1] - q[1], l = Math.hypot(dx, dz) || 1; return [dz / l, -dx / l] })
    const esquina = p.map((_, i) => { const a = no[(i + n - 1) % n], c = no[i], d = a[0] * c[0] + a[1] * c[1], s = [a[0] + c[0], a[1] + c[1]], l = Math.hypot(...s) || 1, m = 1 / Math.max(0.4, Math.sqrt((1 + d) / 2)); return { d, n: [s[0] / l, s[1] / l], m } })
    const dentro = p.map((q, i) => [q[0] - esquina[i].n[0] * esquina[i].m * b, q[1] - esquina[i].n[1] * esquina[i].m * b])
    if (lados) for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, na = esquina[i].d > suave ? esquina[i].n : no[i], nb = esquina[j].d > suave ? esquina[j].n : no[i], A = [na[0], 0, na[1]], B = [nb[0], 0, nb[1]], a = p[i], c = p[j], ha = al(a) - b, hc = al(c) - b
      this.cara([a[0], y0, a[1]], [c[0], y0, c[1]], [c[0], hc, c[1]], [a[0], ha, a[1]], [A, B, B, A])
      if (b) { const e = dentro[i], f = dentro[j], q = (m) => uni([m[0], 1, m[1]]); this.cara([a[0], ha, a[1]], [c[0], hc, c[1]], [f[0], hc + b, f[1]], [e[0], ha + b, e[1]], [q(na), q(nb), q(nb), q(na)]) }
    }
    if (!encima) return this
    const g = [this.c, this.k]; if (tapa) this.de(...tapa)
    const t = b ? dentro : p
    for (const [i, j, k] of ShapeUtils.triangulateShape(t.map((q) => new Vector2(...q)), [])) this.tri(...[i, j, k].map((q) => [t[q][0], al(p[q]), t[q][1]]), [0, 1, 0], ...(uv ? [i, j, k].map((q) => uv(t[q])) : []))
    ;[this.c, this.k] = g; return this
  }
  // Pared de un punto a otro, con los extremos redondos
  tabique(a, b, g, y0, y1, o = {}) {
    const dx = b[0] - a[0], dz = b[1] - a[1], w = Math.atan2(dz, dx), p = [], K = o.n || 5
    for (let i = 0; i <= K; i++) { const t = w + Math.PI / 2 + (Math.PI * i) / K; p.push([a[0] + Math.cos(t) * g, a[1] + Math.sin(t) * g]) }
    for (let i = 0; i <= K; i++) { const t = w - Math.PI / 2 + (Math.PI * i) / K; p.push([b[0] + Math.cos(t) * g, b[1] + Math.sin(t) * g]) }
    return this.prisma(p, y0, y1, { b: Math.min(0.9, g * 0.4), suave: 0.3, ...o })
  }
  torno(perfil, x = 0, z = 0, n = 18, { uvTapa } = {}) { // perfil [radio, altura] girado; los picos se respetan
    const seg = perfil.slice(1).map((q, i) => { const a = perfil[i], dr = q[0] - a[0], dh = q[1] - a[1], l = Math.hypot(dr, dh) || 1; return [dh / l, -dr / l] })
    const nor = (i, k) => { const a = seg[i], o = seg[i + (k ? 1 : -1)]; if (!o || a[0] * o[0] + a[1] * o[1] < 0.6) return a; const s = [a[0] + o[0], a[1] + o[1]], l = Math.hypot(...s); return [s[0] / l, s[1] / l] }
    for (let i = 0; i < seg.length; i++) for (let j = 0; j < n; j++) {
      const [a, b] = [j, j + 1].map((q) => (q / n) * Math.PI * 2), A = [Math.cos(a), Math.sin(a)], B = [Math.cos(b), Math.sin(b)], [r0, h0] = perfil[i], [r1, h1] = perfil[i + 1], n0 = nor(i, 0), n1 = nor(i, 1)
      const q = (C, r, h) => [x + C[0] * r, h, z + C[1] * r], w = (C, m) => [C[0] * m[0], m[1], C[1] * m[0]]
      const t = uvTapa && i === seg.length - 1 ? (C, r) => [uvTapa[0] + ((C[0] * r) / perfil[i][0] + 1) / 2 * (uvTapa[2] - uvTapa[0]), uvTapa[1] + (1 - (C[1] * r) / perfil[i][0]) / 2 * (uvTapa[3] - uvTapa[1])] : () => null
      if (r0 > 0.01) this.tri(q(B, r0, h0), q(A, r0, h0), q(A, r1, h1), [w(B, n0), w(A, n0), w(A, n1)], t(B, r0), t(A, r0), t(A, r1))
      if (r1 > 0.01) this.tri(q(B, r0, h0), q(A, r1, h1), q(B, r1, h1), [w(B, n0), w(A, n1), w(B, n1)], t(B, r0), t(A, r1), t(B, r1))
    }
    return this
  }
  // Silueta de frente [x, altura] con fondo de z0 a z1
  frontal(pts, z0, z1, o = {}) { return this.con(new Matrix4().makeRotationX(Math.PI / 2), (q) => q.prisma(pts.map(([x, h]) => [x, -h]), z0, z1, { ...o, uv: o.uv && ((q) => o.uv([q[0], -q[1]])) })) }
  cilindro(x, z, y0, y1, r0, r1 = r0, n = 14, tapa = true) { return this.torno([[r0, y0], [r1, y1], ...(tapa ? [[0, y1]] : [])], x, z, n) }
  bola(x, y, z, r, n = 10) { const p = []; for (let i = 0; i <= n / 2; i++) { const a = -Math.PI / 2 + (i / (n / 2)) * Math.PI; p.push([Math.max(0, Math.cos(a) * r), y + Math.sin(a) * r]) } return this.torno(p, x, z, n) }
  tubo(pts, r, n = 6) { // por una lista de puntos [x, y, z]
    const P = pts.map((q) => new Vector3(...q)), ani = []
    let lado = null
    P.forEach((q, i) => {
      const t = P[Math.min(P.length - 1, i + 1)].clone().sub(P[Math.max(0, i - 1)]).normalize()
      if (!lado) lado = Math.abs(t.y) > 0.9 ? new Vector3(1, 0, 0) : new Vector3(0, 1, 0)
      const a = lado.clone().addScaledVector(t, -lado.dot(t)).normalize(), b = t.clone().cross(a); lado = a
      ani.push(Array.from({ length: n }, (_, j) => { const w = (j / n) * Math.PI * 2, d = a.clone().multiplyScalar(Math.cos(w)).addScaledVector(b, Math.sin(w)); return [q.clone().addScaledVector(d, r).toArray(), d.toArray()] }))
    })
    for (let i = 1; i < ani.length; i++) for (let j = 0; j < n; j++) { const a = ani[i - 1][j], b = ani[i - 1][(j + 1) % n], c = ani[i][(j + 1) % n], d = ani[i][j]; this.cara(a[0], b[0], c[0], d[0], [a[1], b[1], c[1], d[1]]) }
    return this
  }
  // de lo más cercano a la cámara a lo más lejano, que lo tapado ya no se pinta
  ordena() {
    const n = this.P.length / 9, c = new Float32Array(n), P = this.P; for (let i = 0; i < n; i++) { const o = i * 9; c[i] = (P[o + 1] + P[o + 4] + P[o + 7]) * 0.85 + (P[o + 2] + P[o + 5] + P[o + 8]) * 0.53 }
    const l = Array.from({ length: n }, (_, i) => i).sort((a, b) => c[b] - c[a]), pon = (a, k) => { const q = new Float32Array(a.length); l.forEach((i, j) => { for (let e = 0; e < k * 3; e++) q[j * k * 3 + e] = a[i * k * 3 + e] }); return q }
    this.P = pon(this.P, 3); this.N = pon(this.N, 3); this.U = pon(this.U, 2); this.C = pon(this.C, 3); this.K = pon(this.K, 3); return this
  }
  geometria() {
    const g = new BufferGeometry(), f = (a, n) => new BufferAttribute(new Float32Array(a), n)
    g.setAttribute('position', f(this.P, 3)); g.setAttribute('normal', f(this.N, 3)); g.setAttribute('uv', f(this.U, 2)); g.setAttribute('tinte', f(this.C, 3)); g.setAttribute('acabado', f(this.K, 3))
    g.computeBoundingSphere(); this.P = this.N = this.U = this.C = this.K = null; return g
  }
}
export const arco = (cx, cy, r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r] })
