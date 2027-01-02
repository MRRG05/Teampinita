// Taller 3D del asalto de «Cosas de Mario»: aquí se modela con piezas sencillas (esferas, cajas, tubos…) que se funden en una sola
// geometría con el color en cada vértice, y se pintan por lotes: un dibujo por pieza, haya un elfo o veinte.
import {
  AdditiveBlending, BackSide, BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, Color, CylinderGeometry, DataTexture, DynamicDrawUsage, Euler, InstancedBufferAttribute, InstancedMesh, LatheGeometry,
  Matrix3, Matrix4, MeshLambertMaterial, MeshToonMaterial, NearestFilter, NormalBlending, Quaternion, RedFormat, RepeatWrapping, ShaderMaterial, SphereGeometry, SRGBColorSpace, TorusGeometry, Vector2, Vector3,
} from 'three'

const TAU = Math.PI * 2
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, q) => a + (b - a) * q, suave = (q) => q * q * (3 - 2 * q)
export const giro = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d } // de a hacia b, por el lado corto
export const azar = (n) => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5; return v - Math.floor(v) }

// ---------- modelar ----------
// Cada pieza admite: x y z (sitio), rx ry rz (giro), s o sx sy sz (tamaño), t (1 = se tiñe del color del lote), c2 (color de abajo, en degradado) y f (deforma cada punto)
export function pieza() {
  const pos = [], nor = [], col = [], tin = [], idx = [], M = new Matrix4(), N = new Matrix3(), v = new Vector3(), n = new Vector3(), A = new Color(), B = new Color()
  const P = {
    mete(geo, color, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1, sx = s, sy = s, sz = s, t = 0, c2, f } = {}) {
      const p = geo.attributes.position, q = geo.attributes.normal, base = pos.length / 3; if (f) { for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); f(v); p.setXYZ(i, v.x, v.y, v.z) } geo.computeVertexNormals() }
      geo.computeBoundingBox(); const y0 = geo.boundingBox.min.y, dy = Math.max(1e-5, geo.boundingBox.max.y - y0)
      M.compose(new Vector3(x, y, z), new Quaternion().setFromEuler(new Euler(rx, ry, rz)), new Vector3(sx, sy, sz)); N.getNormalMatrix(M); A.set(color); if (c2) B.set(c2)
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = 1 - (v.y - y0) / dy; v.applyMatrix4(M); n.fromBufferAttribute(q, i).applyMatrix3(N).normalize(); pos.push(v.x, v.y, v.z); nor.push(n.x, n.y, n.z); col.push(c2 ? lerp(A.r, B.r, k) : A.r, c2 ? lerp(A.g, B.g, k) : A.g, c2 ? lerp(A.b, B.b, k) : A.b); tin.push(t) }
      if (geo.index) for (let i = 0; i < geo.index.count; i++) idx.push(base + geo.index.getX(i)); else for (let i = 0; i < p.count; i++) idx.push(base + i)
      geo.dispose(); return P
    },
    bola: (r, c, o = {}) => P.mete(new SphereGeometry(r, o.g || 14, o.h || 10), c, o),
    caja: (w, h, d, c, o = {}) => P.mete(o.b === 0 ? new BoxGeometry(w, h, d) : biselada(w, h, d, o.b ?? Math.min(w, h, d) * 0.12), c, o),
    tubo: (r1, r2, h, c, o = {}) => P.mete(new CylinderGeometry(r1, r2, h, o.g || 14, o.h || 1, !!o.hueco), c, o),
    aro: (r, g, c, o = {}) => P.mete(new TorusGeometry(r, g, o.h || 7, o.g || 18, o.arco || TAU), c, o),
    torno: (pts, c, o = {}) => P.mete(new LatheGeometry(pts.map(([a, b]) => new Vector2(a, b)), o.g || 16), c, o),
    fin() { // además de la normal, guarda la «redondeada» (la media en cada esquina) para que el contorno no se abra en los cantos
      const g = new BufferGeometry(), m = new Map(), k = (i) => `${Math.round(pos[i] * 800)},${Math.round(pos[i + 1] * 800)},${Math.round(pos[i + 2] * 800)}`, ns = new Float32Array(pos.length)
      for (let i = 0; i < pos.length; i += 3) { const q = k(i), a = m.get(q) || [0, 0, 0]; a[0] += nor[i]; a[1] += nor[i + 1]; a[2] += nor[i + 2]; m.set(q, a) }
      for (let i = 0; i < pos.length; i += 3) { const a = m.get(k(i)), l = Math.hypot(...a) || 1; ns[i] = a[0] / l; ns[i + 1] = a[1] / l; ns[i + 2] = a[2] / l }
      g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3)); g.setAttribute('color', new BufferAttribute(new Float32Array(col), 3)); g.setAttribute('tin', new BufferAttribute(new Float32Array(tin), 1)); g.setAttribute('ns', new BufferAttribute(ns, 3)); g.setIndex(idx); return g
    },
  }
  return P
}
export function biselada(w, h, d, b) { // caja con los cantos matados: coge brillo en las aristas y parece de verdad
  const g = new BoxGeometry(w, h, d, 3, 3, 3), p = g.attributes.position, L = [w / 2, h / 2, d / 2], v = [0, 0, 0]
  for (let i = 0; i < p.count; i++) { v[0] = p.getX(i); v[1] = p.getY(i); v[2] = p.getZ(i); let n = 0; for (let j = 0; j < 3; j++) { const e = L[j] - b; if (Math.abs(v[j]) < L[j] - 1e-6) v[j] = Math.sign(v[j]) * e; else n++ } if (n > 1) for (let j = 0; j < 3; j++) if (Math.abs(v[j]) > L[j] - 1e-6) v[j] = Math.sign(v[j]) * (L[j] - b * (n > 2 ? 0.42 : 0.29)); p.setXYZ(i, ...v) }
  const u = g.attributes.uv, n = p.count / 6; for (let i = 0; i < p.count; i++) { const f = Math.floor(i / n), x = p.getX(i) / w, y = p.getY(i) / h, z = p.getZ(i) / d; u.setXY(i, ...(f === 0 ? [0.5 - z, y + 0.5] : f === 1 ? [z + 0.5, y + 0.5] : f === 2 ? [x + 0.5, 0.5 - z] : f === 3 ? [x + 0.5, z + 0.5] : f === 4 ? [x + 0.5, y + 0.5] : [0.5 - x, y + 0.5])) } // el dibujo, sin deformarse en los cantos
  g.computeVertexNormals(); return g
}

export function conCantos(g, color = null) { // prepara una geometría con textura para los lotes: color liso, tinte y normal redondeada
  const p = g.attributes.position, q = g.attributes.normal, n = p.count, m = new Map(), k = (i) => `${Math.round(p.getX(i) * 800)},${Math.round(p.getY(i) * 800)},${Math.round(p.getZ(i) * 800)}`, ns = new Float32Array(n * 3), co = new Float32Array(n * 3).fill(1), ti = new Float32Array(n).fill(1)
  for (let i = 0; i < n; i++) { const a = m.get(k(i)) || [0, 0, 0]; a[0] += q.getX(i); a[1] += q.getY(i); a[2] += q.getZ(i); m.set(k(i), a) } for (let i = 0; i < n; i++) { const a = m.get(k(i)), l = Math.hypot(...a) || 1; ns.set([a[0] / l, a[1] / l, a[2] / l], i * 3); if (color) { const c = color(p.getX(i), p.getY(i), p.getZ(i)); co.set(typeof c === 'number' ? [c, c, c] : c, i * 3) } }
  g.setAttribute('ns', new BufferAttribute(ns, 3)); g.setAttribute('color', new BufferAttribute(co, 3)); g.setAttribute('tin', new BufferAttribute(ti, 1)); return g
}

// ---------- materiales de dibujo animado ----------
const niebla = { fogColor: { value: new Color('#2b1c33') }, fogNear: { value: 9 }, fogFar: { value: 44 } } // la comparten los sombreadores propios (el color, ya en sRGB: la niebla se mezcla al final)
export const NIEBLA = niebla
let escala = null
const tonos = () => { if (escala) return escala; escala = new DataTexture(new Uint8Array([118, 118, 178, 236, 255, 255, 255, 255]), 8, 1, RedFormat); escala.minFilter = escala.magFilter = NearestFilter; escala.needsUpdate = true; return escala }
// tinta el lote solo donde la pieza lo pide, y «luz» lo pone blanco al recibir un golpe
function parche(m, { lote = true, borde = 0.5 } = {}) {
  m.onBeforeCompile = (s) => {
    if (lote) s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float tin;\nattribute float luz;\nvarying float vLuz;').replace('#include <color_vertex>', 'vColor = vec4(color * mix(vec3(1.0), instanceColor.rgb, tin), 1.0); vLuz = luz;')
    else s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vLuz;').replace('#include <color_vertex>', '#include <color_vertex>\nvLuz = 0.0;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vLuz;').replace('#include <opaque_fragment>', `float bor = pow(1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0), 3.0); outgoingLight += diffuseColor.rgb * bor * ${borde.toFixed(2)} + bor * ${(borde * 0.12).toFixed(3)}; outgoingLight = mix(outgoingLight, vec3(1.15, 1.12, 1.05), clamp(vLuz, 0.0, 0.92));\n#include <opaque_fragment>`)
  }
  m.customProgramCacheKey = () => 'mr' + lote + borde
  return m
}
export const toon = (o = {}) => { const { lote, borde, ...r } = o; return parche(new MeshToonMaterial({ vertexColors: true, gradientMap: tonos(), ...r }), { lote, borde }) }
export const contorno = (grueso = 1, color = '#2a1022') => new ShaderMaterial({
  side: BackSide, uniforms: { ...niebla, c: { value: new Color(color) }, g: { value: grueso } },
  vertexShader: 'attribute vec3 ns; uniform float g; varying float d; void main() { vec4 p = vec4(position, 1.0); vec3 n = ns;\n#ifdef USE_INSTANCING\n p = instanceMatrix * p; n = mat3(instanceMatrix) * n;\n#endif\n vec4 m = modelViewMatrix * p; vec3 q = normalize(normalMatrix * n); m.xyz += q * g * clamp(0.006 + 0.0021 * -m.z, 0.0, 0.05); d = -m.z; gl_Position = projectionMatrix * m; }',
  fragmentShader: 'uniform vec3 c, fogColor; uniform float fogNear, fogFar; varying float d; void main() { gl_FragColor = vec4(c, 1.0);\n#include <colorspace_fragment>\n gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, smoothstep(fogNear, fogFar, d)); }',
})

// ---------- lotes: cada fotograma se vuelve a llenar con lo que haya ----------
const BLANCO = new Color('#fff')
export class Lote {
  constructor(padre, geo, mat, max, { borde = null } = {}) {
    this.max = max; this.n = 0; this.g = geo.clone(); this.luz = new InstancedBufferAttribute(new Float32Array(max), 1); this.luz.setUsage(DynamicDrawUsage); this.g.setAttribute('luz', this.luz)
    this.m = new InstancedMesh(this.g, mat, max); this.m.instanceMatrix.setUsage(DynamicDrawUsage); this.m.setColorAt(0, BLANCO); this.m.instanceColor.setUsage(DynamicDrawUsage); this.m.frustumCulled = false; this.m.count = 0; padre.add(this.m)
    if (borde) { this.b = new InstancedMesh(this.g, borde, max); this.b.instanceMatrix = this.m.instanceMatrix; this.b.frustumCulled = false; this.b.count = 0; padre.add(this.b) }
  }
  mete(M, color = BLANCO, luz = 0) { if (this.n >= this.max) return; this.m.setMatrixAt(this.n, M); this.m.setColorAt(this.n, color); this.luz.array[this.n++] = luz }
  fin() {
    const n = this.n; this.m.count = n; if (this.b) this.b.count = n; this.n = 0; if (!n) return
    for (const [a, k] of [[this.m.instanceMatrix, 16], [this.m.instanceColor, 3], [this.luz, 1]]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * k); a.needsUpdate = true }
  }
}

// ---------- texturas ----------
export const textura = (w, h, f, rep) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 4; if (rep) { t.wrapS = t.wrapT = RepeatWrapping; t.repeat.set(...rep) } return t }
export const pared = (map, o = {}) => new MeshLambertMaterial({ map, ...o })
export { AdditiveBlending, NormalBlending }
