// La tinta de «La venganza de ???»: un solo sombreador para todo (gente, decorado y el malo), con luz de luna en tres tonos, contraluz,
// la linterna y la niebla. Así la luz cambia igual en todas partes tocando LUZ. Encima, las variantes: tela, coágulo y cara.
import { AdditiveBlending, BackSide, BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, CatmullRomCurve3, Color, ConeGeometry, CylinderGeometry, DoubleSide, DynamicDrawUsage, Euler, InstancedBufferAttribute, InstancedMesh, LatheGeometry, Matrix4, Mesh, Quaternion, RepeatWrapping, ShaderMaterial, SphereGeometry, SRGBColorSpace, TorusGeometry, TubeGeometry, Vector2, Vector3 } from 'three'

const C = (c) => ({ value: new Color(c) })
// Lo que comparten todos los materiales. sol: hacia dónde está la luz; lin: la linterna (sitio, dirección, [dentro, fuera, fuerza] del cono)
export const LUZ = {
  uT: { value: 0 }, uSol: { value: new Vector3(-0.45, 0.7, 0.55).normalize() }, uSolC: C('#b9b4ff'), uCielo: C('#2a2a66'), uSuelo: C('#3a1530'), uRim: C('#ff5a3c'), uRimD: { value: new Vector3(0.6, 0.25, -0.7).normalize() }, uRimK: { value: 1 }, uRim2: C('#7f8cff'), uRimD2: { value: new Vector3(-0.75, 0.35, -0.5).normalize() },
  uLinP: { value: new Vector3() }, uLinD: { value: new Vector3(0, 0, -1) }, uLinK: { value: new Vector3(0.97, 0.9, 0) }, uLinC: C('#fff0c4'), uNieC: C('#1a1440'), uNieD: { value: new Vector3(14, 60, 1) }, uFlash: { value: 0 }, uCurva: { value: new Vector2() }, // uCurva: el mundo se dobla a lo lejos (la arteria)
}
export const RUIDO = `
vec3 h3(vec3 p){ p = fract(p * vec3(.1031,.1030,.0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
vec4 nd(vec3 x){ vec3 i = floor(x), f = fract(x), u = f*f*(3.-2.*f), du = 6.*f*(1.-f);
  float a=h3(i).x,b=h3(i+vec3(1,0,0)).x,c=h3(i+vec3(0,1,0)).x,d=h3(i+vec3(1,1,0)).x,e=h3(i+vec3(0,0,1)).x,g=h3(i+vec3(1,0,1)).x,h=h3(i+vec3(0,1,1)).x,k=h3(i+vec3(1,1,1)).x;
  float k0=a,k1=b-a,k2=c-a,k3=e-a,k4=a-b-c+d,k5=a-c-e+h,k6=a-b-e+g,k7=-a+b+c-d+e-g-h+k;
  return vec4(k0+k1*u.x+k2*u.y+k3*u.z+k4*u.x*u.y+k5*u.y*u.z+k6*u.z*u.x+k7*u.x*u.y*u.z, du*vec3(k1+k4*u.y+k6*u.z+k7*u.y*u.z, k2+k5*u.z+k4*u.x+k7*u.z*u.x, k3+k6*u.x+k5*u.y+k7*u.x*u.y)); }`
const VERT = (pre, def) => `attribute vec3 ns; attribute float tin; varying vec3 vN, vW, vC, vO; varying vec2 vU; varying float vE; uniform float uT; uniform vec2 uCurva; ${pre}
#ifdef USE_INSTANCING
attribute float luz;
#endif
varying float vL;
void main(){ vec3 p = position, n = normal; vO = position; vU = uv; vE = tin; vL = 0.0; vC = vec3(1.0);
#ifdef USE_COLOR
 vC = color;
#endif
 ${def}
 vec4 w = vec4(p, 1.0);
#ifdef USE_INSTANCING
 w = instanceMatrix * w; n = mat3(instanceMatrix) * n; vL = luz;
#endif
#ifdef USE_INSTANCING_COLOR
 vC *= instanceColor;
#endif
 w = modelMatrix * w; vW = w.xyz; vN = normalize(mat3(modelMatrix) * n); vec4 q = viewMatrix * w; q.xy += uCurva * q.z * q.z; gl_Position = projectionMatrix * q; }`
const FRAG = (pre, color, extra) => `uniform float uT, uRimK, uFlash, uBlanco, uAlfa; uniform vec3 uSol, uSolC, uCielo, uSuelo, uRim, uRimD, uRim2, uRimD2, uLinP, uLinD, uLinK, uLinC, uNieC, uNieD; varying vec3 vN, vW, vC, vO; varying vec2 vU; varying float vE, vL;
#ifdef CON_MAPA
uniform sampler2D map; uniform vec2 uRep;
#endif
${pre}
void main(){ vec3 N = normalize(vN), V = normalize(cameraPosition - vW); if (!gl_FrontFacing) N = -N; vec3 base = vC, brilla = vec3(0.0); float e = vE, alfa = uAlfa, lustre = 0.0, rimK = 1.0;
#ifdef CON_MAPA
 vec4 tx = texture2D(map, vU * uRep); base *= tx.rgb; alfa *= tx.a; if (alfa < CORTE) discard;
#endif
 ${color}
 float nl = dot(N, uSol), to = smoothstep(-0.12, -0.02, nl) * 0.42 + smoothstep(0.38, 0.48, nl) * 0.58;
 vec3 l = mix(uSuelo, uCielo, N.y * 0.5 + 0.5) + uSolC * to;
 vec3 o = base * l;
 float fr = 1.0 - max(dot(N, V), 0.0), lado = smoothstep(-0.25, 0.75, dot(N, uRimD)); o += (uRim * (base * 0.8 + 0.1) * smoothstep(0.52, 0.72, fr) * lado + uRim2 * (base * 0.7 + 0.07) * smoothstep(0.58, 0.7, fr) * smoothstep(0.0, 0.7, dot(N, uRimD2))) * uRimK * rimK;
 if (uLinK.z > 0.001) { vec3 d = vW - uLinP; float di = length(d); d /= di; float c = dot(d, uLinD), co = smoothstep(uLinK.y, uLinK.x, c); float a = uLinK.z / (1.0 + di * di * 0.0045), f = max(dot(N, -d), 0.0); o += (base * 0.94 + 0.012) * uLinC * co * a * (0.3 + 0.35 * smoothstep(0.02, 0.1, f) + 0.5 * smoothstep(0.42, 0.52, f)); }
 if (lustre > 0.0) { vec3 H = normalize(uSol + V); float s = pow(max(dot(N, H), 0.0), 60.0); o += (vec3(1.0, 0.72, 0.76) * smoothstep(0.5, 0.62, s) + base * 1.6 * smoothstep(0.08, 0.16, s)) * lustre; }
 o = mix(o, base, clamp(e, 0.0, 1.0)) + brilla; ${extra}
 float ni = smoothstep(uNieD.x, uNieD.y, distance(vW, cameraPosition)) * uNieD.z; o = mix(o, uNieC, ni * (1.0 - 0.45 * clamp(e, 0.0, 1.0))); o += uFlash * vec3(0.75, 0.8, 1.0) * (0.35 + 0.65 * max(nl, 0.0)) * (base * 0.7 + 0.1) ; o = mix(o, vec3(1.25, 1.1, 1.05), clamp(uBlanco + vL, 0.0, 0.94));
 gl_FragColor = vec4(o, alfa);
#include <colorspace_fragment>
}`
// mapa: textura · corte: recorta por transparencia · lustre: brillo mojado · doble: por las dos caras · vp/v: trozos de sombreador para deformar · fp/f: para colorear · x: al final
export function tinta({ mapa = null, corte = 0.5, doble, lustre = 0, transp, vp = '', v = '', fp = '', f = '', x = '', u = {}, alfa = 1, color = true, suma } = {}) {
  const m = new ShaderMaterial({ vertexColors: color, side: doble ? DoubleSide : 0, transparent: !!transp, depthWrite: !transp, uniforms: { ...LUZ, uBlanco: { value: 0 }, uAlfa: { value: alfa }, ...(mapa ? { map: { value: mapa }, uRep: { value: mapa.repeat } } : {}), ...u }, vertexShader: VERT(vp, v), fragmentShader: FRAG(fp, (lustre ? `lustre = ${lustre.toFixed(2)};` : '') + f, x) })
  if (mapa) m.defines = { CON_MAPA: 1, CORTE: corte.toFixed(3) }
  if (suma) m.blending = AdditiveBlending
  return m
}
// La línea de tinta: la misma malla, del revés y un poco más gorda. Con vp/v se deforma igual que el dibujo que bordea
export const borde = (g = 1, c = '#0a0410', { vp = '', v = '', u = {} } = {}) => new ShaderMaterial({
  side: BackSide, uniforms: { ...LUZ, c: C(c), g: { value: g }, ...u },
  vertexShader: `attribute vec3 ns; uniform float g, uT; uniform vec2 uCurva; varying vec3 vW; ${vp} void main(){ vec3 p = position, n = ns; ${v} vec4 w = vec4(p, 1.0);
#ifdef USE_INSTANCING
 w = instanceMatrix * w; n = mat3(instanceMatrix) * n;
#endif
 w = modelMatrix * w; vW = w.xyz; vec4 q = viewMatrix * w; q.xy += uCurva * q.z * q.z; vec3 k = normalize(mat3(viewMatrix) * mat3(modelMatrix) * n); q.xyz += k * g * clamp(0.004 + 0.0021 * -q.z, 0.0, 0.12); gl_Position = projectionMatrix * q; }`,
  fragmentShader: `uniform vec3 c, uNieC, uNieD; varying vec3 vW; void main(){ gl_FragColor = vec4(mix(c, uNieC, smoothstep(uNieD.x, uNieD.y, distance(vW, cameraPosition)) * uNieD.z), 1.0);
#include <colorspace_fragment>
}`,
})
export const malla = (geo, mat, b) => { const m = new Mesh(geo, mat); if (b) { const q = new Mesh(geo, b); q.raycast = () => {}; m.add(q); m.borde = q } return m }

export const textura = (w, h, f, rep) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 4; if (rep) { t.wrapS = t.wrapT = RepeatWrapping; t.repeat.set(...rep) } return t }

// Muchas copias de una misma pieza en un solo dibujo; con luz (golpe en blanco) por copia
export class Tropel {
  constructor(padre, geo, mat, max, b) {
    this.max = max; this.n = 0; this.g = geo.clone(); this.luz = new InstancedBufferAttribute(new Float32Array(max), 1); this.g.setAttribute('luz', this.luz); this.m = new InstancedMesh(this.g, mat, max); this.m.setColorAt(0, new Color('#fff')); this.m.frustumCulled = false; this.m.count = 0; for (const a of [this.luz, this.m.instanceMatrix, this.m.instanceColor]) a.setUsage(DynamicDrawUsage); padre.add(this.m)
    if (b) { this.b = new InstancedMesh(this.g, b, max); this.b.instanceMatrix = this.m.instanceMatrix; this.b.frustumCulled = false; this.b.count = 0; padre.add(this.b) }
  }
  mete(M, c, luz = 0) { if (this.n >= this.max) return; this.m.setMatrixAt(this.n, M); this.m.setColorAt(this.n, c || BLANCO); this.luz.array[this.n++] = luz }
  fin() { const n = this.n; this.m.count = n; if (this.b) this.b.count = n; this.n = 0; if (n) for (const a of [this.m.instanceMatrix, this.m.instanceColor, this.luz]) a.needsUpdate = true }
}
const BLANCO = new Color('#fff')

// Una superficie hecha con una función (u, v) → [x, y, z]; color y «e» (brilla solo) pueden ser funciones también. Cierra en u si se pide
export function manto(nu, nv, f, color = '#fff', { cierra, inv, e = 0 } = {}) {
  const n = (nu + 1) * (nv + 1), p = new Float32Array(n * 3), c = new Float32Array(n * 3), t = new Float32Array(n), uv = new Float32Array(n * 2), ix = [], q = new Color(); let i = 0
  for (let b = 0; b <= nv; b++) for (let a = 0; a <= nu; a++, i++) { const u = a / nu, v = b / nv; p.set(f(u, v), i * 3); q.set(typeof color === 'function' ? color(u, v, p[i * 3], p[i * 3 + 1], p[i * 3 + 2]) : color); c.set([q.r, q.g, q.b], i * 3); t[i] = typeof e === 'function' ? e(u, v) : e; uv.set([u, v], i * 2); if (a < nu && b < nv) { const o = i, w = i + nu + 1; ix.push(o, w, o + 1, w, w + 1, o + 1) } }
  if (cierra && !inv) { // que mire hacia fuera: si el volumen sale negativo, se le da la vuelta
    let vo = 0, m = [0, 0, 0]; for (let j = 0; j < n * 3; j++) m[j % 3] += p[j] / n; for (let j = 0; j < ix.length; j += 3) { const [a, b2, d] = [ix[j], ix[j + 1], ix[j + 2]].map((k) => [p[k * 3] - m[0], p[k * 3 + 1] - m[1], p[k * 3 + 2] - m[2]]); vo += a[0] * (b2[1] * d[2] - b2[2] * d[1]) + a[1] * (b2[2] * d[0] - b2[0] * d[2]) + a[2] * (b2[0] * d[1] - b2[1] * d[0]) } if (vo < 0) for (let j = 0; j < ix.length; j += 3) [ix[j], ix[j + 1]] = [ix[j + 1], ix[j]]
  }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(p, 3)); g.setAttribute('color', new BufferAttribute(c, 3)); g.setAttribute('tin', new BufferAttribute(t, 1)); g.setAttribute('uv', new BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals()
  const m = g.attributes.normal; if (cierra) for (let b = 0; b <= nv; b++) { const o = b * (nu + 1), w = o + nu, s = [0, 1, 2].map((k) => m.array[o * 3 + k] + m.array[w * 3 + k]), l = Math.hypot(...s) || 1; for (const j of [o, w]) m.setXYZ(j, s[0] / l, s[1] / l, s[2] / l) }
  g.setAttribute('ns', m.clone()); return g
}
// Una pieza suelta de three (esfera, cono, tubo…) con su color y colocada con su matriz; c2 = color de abajo
const A0 = new Color(), B0 = new Color()
export function prim(g, c, { M, c2, e = 0, f } = {}) {
  if (!g.index) g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i)); const p = g.attributes.position, n = p.count, v = new Vector3(); if (f) { for (let i = 0; i < n; i++) { v.fromBufferAttribute(p, i); f(v); p.setXYZ(i, v.x, v.y, v.z) } g.computeVertexNormals() }
  g.computeBoundingBox(); const y0 = g.boundingBox.min.y, dy = g.boundingBox.max.y - y0 || 1, co = new Float32Array(n * 3); A0.set(c); B0.set(c2 || c)
  for (let i = 0; i < n; i++) { const k = (p.getY(i) - y0) / dy; co[i * 3] = B0.r + (A0.r - B0.r) * k; co[i * 3 + 1] = B0.g + (A0.g - B0.g) * k; co[i * 3 + 2] = B0.b + (A0.b - B0.b) * k }
  g.setAttribute('color', new BufferAttribute(co, 3)); g.setAttribute('tin', new BufferAttribute(new Float32Array(n).fill(e), 1)); if (M) g.applyMatrix4(M); return g
}
// Funde varias piezas en una malla y guarda en cada esquina la normal redondeada, para que la línea de tinta no se abra
export function junta(...l) {
  const g = new BufferGeometry(), A = { position: 3, normal: 3, color: 3, tin: 1 }, d = { position: [], normal: [], color: [], tin: [] }, ix = [], uv = []; let b = 0
  for (const q of l.flat()) { for (const k in A) { const a = q.attributes[k].array; for (let i = 0; i < a.length; i++) d[k].push(a[i]) } const u = q.attributes.uv?.array, n = q.attributes.position.count; for (let i = 0; i < n * 2; i++) uv.push(u ? u[i] : 0); for (let i = 0; i < q.index.count; i++) ix.push(b + q.index.getX(i)); b += n }
  const P = d.position, N = d.normal, m = new Map(), k = (i) => `${Math.round(P[i] * 900)},${Math.round(P[i + 1] * 900)},${Math.round(P[i + 2] * 900)}`, ns = new Float32Array(P.length); for (let i = 0; i < P.length; i += 3) { const q = k(i), a = m.get(q) || [0, 0, 0]; a[0] += N[i]; a[1] += N[i + 1]; a[2] += N[i + 2]; m.set(q, a) } for (let i = 0; i < P.length; i += 3) { const a = m.get(k(i)), s = Math.hypot(...a) || 1; ns[i] = a[0] / s; ns[i + 1] = a[1] / s; ns[i + 2] = a[2] / s }
  for (const q in A) g.setAttribute(q, new BufferAttribute(new Float32Array(d[q]), A[q])); g.setAttribute('ns', new BufferAttribute(ns, 3)); g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2)); g.setIndex(ix); return g
}

// Un andamio para montar decorado a base de piezas sueltas: o.caja(…).bola(…)… y o.fin() da la malla fundida
const mM = (x, y, z, { rx = 0, ry = 0, rz = 0, s = 1, sx = s, sy = s, sz = s } = {}) => new Matrix4().compose(new Vector3(x, y, z), new Quaternion().setFromEuler(new Euler(rx, ry, rz)), new Vector3(sx, sy, sz))
export function obra() {
  const l = []; let base = null; const pon = (g, c, x, y, z, o = {}) => { const M = mM(x, y, z, o); l.push(prim(g, c, { ...o, M: base ? base.clone().multiply(M) : M })); return O }
  const O = {
    l, caja: (w, h, d, c, x = 0, y = 0, z = 0, o) => pon(new BoxGeometry(w, h, d), c, x, y, z, o), bola: (r, c, x = 0, y = 0, z = 0, o = {}) => pon(new SphereGeometry(r, o.g || 14, o.h || 10), c, x, y, z, o), tubo: (a, b, h, c, x = 0, y = 0, z = 0, o = {}) => pon(new CylinderGeometry(a, b, h, o.g || 14, o.n || 1, !!o.hueco), c, x, y, z, o), cono: (r, h, c, x = 0, y = 0, z = 0, o = {}) => pon(new ConeGeometry(r, h, o.g || 10, o.n || 1), c, x, y, z, o), aro: (r, k, c, x = 0, y = 0, z = 0, o = {}) => pon(new TorusGeometry(r, k, o.h || 7, o.g || 20, o.arco || Math.PI * 2), c, x, y, z, o), torno: (p, c, x = 0, y = 0, z = 0, o = {}) => pon(new LatheGeometry(p.map(([a, b]) => new Vector2(a, b)), o.g || 18), c, x, y, z, o),
    cuerda: (p, r, c, o = {}) => { l.push(prim(new TubeGeometry(new CatmullRomCurve3(p.map((q) => new Vector3(...q))), o.n || 16, r, o.g || 6), c, { ...o, M: base })); return O }, mete: (g, M) => { l.push(M ? g.clone().applyMatrix4(M) : g); return O }, en: (x, y, z, o) => { base = x == null ? null : mM(x, y, z, o); return O }, fin: () => junta(l),
  }
  return O
}
export const matriz = mM
