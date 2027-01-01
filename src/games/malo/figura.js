// ???, en 3D. Con capucha: un hueco negro con dos brasas. Sin ella: una cabeza de sangre cuajada, con grietas que arden y una sonrisa que no le cabe.
// Debajo sigue llevando las zapatillas de reno. Mide 2,8 m con la capucha puesta, mira hacia +z y tiene los pies en y = 0.
import { AdditiveBlending, CatmullRomCurve3, ConeGeometry, Color, CylinderGeometry, Euler, Group, LatheGeometry, Matrix4, Mesh, PlaneGeometry, Quaternion, ShaderMaterial, SphereGeometry, TorusGeometry, TubeGeometry, Vector2, Vector3, Vector4 } from 'three'
import { borde, junta, LUZ, malla, manto, prim, RUIDO, tinta } from './tinta'

const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, q) => a + (b - a) * q, sm = (a, b, v) => { const q = clamp((v - a) / (b - a), 0, 1); return q * q * (3 - 2 * q) }, az = (n) => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5; return v - Math.floor(v) }
const TELA = '#1b1426', TELA2 = '#0d0914', FORRO = '#050208', GALON = '#b3182c', GUANTE = '#241a33', ORO = '#d99a2b', ORO2 = '#8a5212', COAG = '#5c0718', COAG2 = '#22020c'
const Mt = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new Matrix4().compose(new Vector3(x, y, z), new Quaternion().setFromEuler(new Euler(rx, ry, rz)), new Vector3(sx, sy, sz))
const perfil = (l, v) => { let i = 0; while (i < l.length - 2 && v > l[i + 1][0]) i++; const a = l[i], b = l[i + 1], q = clamp((v - a[0]) / (b[0] - a[0]), 0, 1); return a.map((n, j) => lerp(n, b[j], j ? q * q * (3 - 2 * q) * 0.5 + q * 0.5 : q)) }

// ---------- ropa ----------
const gTunica = () => manto(96, 26, (u, v) => {
  const a = u * TAU, [, r, y, za] = perfil([[0, 0.2, 1.86, 1], [0.07, 0.36, 1.84, 0.84], [0.17, 0.57, 1.7, 0.68], [0.34, 0.52, 1.34, 0.74], [0.6, 0.6, 0.84, 0.86], [1, 0.84, 0.06, 0.94]], v), pl = sm(0.18, 1, v), f = (Math.abs(Math.sin(a * 6.5 + Math.sin(a * 3) * 0.5)) - 0.5) * 0.17 * pl + Math.sin(a * 3 + 1) * 0.03 * pl
  const jag = sm(0.93, 1, v) * (0.13 * Math.abs(Math.sin(a * 11.5)) + 0.09 * az(Math.round(u * 24))); return [Math.cos(a) * (r + f), y + jag, Math.sin(a) * (r + f) * za]
}, (u, v) => { const a = u * TAU, f = Math.abs(Math.sin(a * 6.5 + Math.sin(a * 3) * 0.5)); return new Color(TELA2).lerp(new Color(TELA), sm(0.1, 0.8, f) * 0.85 + 0.15 * (1 - v)) }, { cierra: 1 })
const gMuceta = () => { // la esclavina de los hombros, con el galón rojo
  const c = (u, v) => { const a = u * TAU, [, r, y, za] = perfil([[0, 0.2, 1.83, 1], [0.3, 0.44, 1.87, 0.86], [0.7, 0.66, 1.72, 0.74], [1, 0.715, 1.5, 0.74]], v), f = Math.sin(a * 9) * 0.016 * v; const caida = (Math.sin(a) > 0 ? 0.2 : 0.12) * Math.abs(Math.sin(a)) ** 2 * v; return [Math.cos(a) * (r + f), y - caida, Math.sin(a) * (r + f) * za] }
  const g = manto(72, 10, c, (u, v) => (v > 0.9 ? GALON : TELA), { cierra: 1 }), b = manto(72, 6, (u, v) => { const p = c(u, 1), a = u * TAU, b2 = v * TAU, k = 0.026; return [p[0] + Math.cos(a) * Math.cos(b2) * k, p[1] + Math.sin(b2) * k, p[2] + Math.sin(a) * Math.cos(b2) * k] }, GALON, { cierra: 1 }); return junta(g, b)
}
const BOCA = 0.83, cap = (fi, th, k = 1) => { // un punto de la capucha: fi da la vuelta a la cara, th va de la frente (0) a la nuca (π)
  let x = Math.sin(th) * Math.cos(fi), y = Math.sin(th) * Math.sin(fi), z = Math.cos(th); const t = Math.max(0, y) ** 3, b = Math.max(0, -y); let X = x * 0.44 * (1 - t * 0.22) * (1 + b * 0.12), Y = y * 0.6 * (1 + t * 0.2) - 0.03, Z = z * 0.48 - t * 0.17 + b * 0.02; if (z > 0) Z += 0.03 * (1 - Math.abs(y)); void k; return [X, Y, Z]
}
const gCapucha = () => {
  const arr = (u, v) => Math.sin(u * TAU * 7 + v * 5) * 0.011 * Math.sin(v * Math.PI), fuera = manto(80, 24, (u, v) => { const p = cap(u * TAU, lerp(BOCA, Math.PI, v)), q = 1 + arr(u, v) * 2; return [p[0] * q, p[1] * q, p[2] * q] }, (u, v) => new Color(TELA).lerp(new Color(TELA2), Math.max(0, Math.sin(u * TAU * 7 + v * 5)) * 0.5), { cierra: 1 })
  const dentro = manto(80, 12, (u, v) => { const p = cap(u * TAU, BOCA), q = 1 - v * v, h = lerp(1, 0.93, sm(0, 0.15, v)); return [p[0] * h * Math.sqrt(q), p[1] * h * Math.sqrt(q), lerp(p[2], -0.3, sm(0, 1, v))] }, FORRO, { cierra: 1, inv: 1 })
  const ribete = manto(80, 7, (u, v) => { const p = cap(u * TAU, BOCA), a = v * TAU, l = Math.hypot(p[0], p[1]) || 1, k = 0.034; return [p[0] + (p[0] / l) * Math.cos(a) * k, p[1] + (p[1] / l) * Math.cos(a) * k, p[2] + Math.sin(a) * k] }, '#2c2140', { cierra: 1 }); return [junta(fuera, ribete), dentro]
}
const gCuello = () => junta(manto(72, 12, (u, v) => { const a = u * TAU, d = Math.max(0, Math.sin(a)), at = Math.max(0, -Math.sin(a)), i = u * 15, pico = Math.abs(i - Math.round(i)) * 2, rot = 0.5 + 0.8 * az(Math.round(i)), w = v * v * (3 - 2 * v), r = 0.33 + 0.27 * w + d * 0.08 * w, y = 1.84 + Math.sin(Math.min(1, v * 1.5) * Math.PI * 0.5) * (0.13 + at * 0.24) - d * 0.03 - Math.max(0, v - 0.55) * (0.2 + 0.5 * (1 - pico) * rot); return [Math.cos(a) * r * 1.04, y, Math.sin(a) * r * 0.9 - 0.04] }, (u, v) => (v > 0.94 ? '#4a3566' : TELA), { cierra: 1, inv: 1 })) // la capucha, ya rota, hecha un cuello

// ---------- la cabeza de sangre cuajada ----------
const gCabeza = () => {
  const cra = manto(56, 44, (u, v) => {
    const a = u * TAU, t = v * Math.PI, x = Math.sin(t) * Math.sin(a), y = Math.cos(t), z = -Math.sin(t) * Math.cos(a); let X = x * 0.272, Y = y * 0.385, Z = z * 0.3; const g = (cx, cy, s) => Math.exp(-((Math.abs(X) - cx) ** 2 + (Y - cy) ** 2) / (s * s)), fr = sm(0, 0.5, z)
    Z += fr * (g(0.125, 0.145, 0.08) * 0.06 - g(0.125, 0.045, 0.075) * 0.06 + g(0, -0.04, 0.045) * 0.02 + g(0.17, -0.045, 0.05) * 0.03 - g(0.2, -0.17, 0.07) * 0.05 + g(0, -0.33, 0.1) * 0.06); X *= 1 - sm(-0.08, -0.36, Y) * 0.34 + g(0.22, -0.03, 0.06) * 0.1 - g(0.22, -0.17, 0.08) * 0.16; if (Y < -0.25) Y -= (-0.25 - Y) * 0.5; if (Y > 0.1) Z -= (Y - 0.1) ** 2 * 0.8; return [X, Y, Z]
  }, '#fff', { cierra: 1 }), l = [cra]
  const pua = (x, y, z, rx, rz, L, r) => l.push(prim(new ConeGeometry(r, L, 9, 6), '#fff', { f: (v) => { const q = (v.y + L / 2) / L; v.z -= q * q * L * 0.5; v.x *= 1 - 0.12 * Math.sin(q * 9) }, M: Mt(x, y, z, rx, 0, rz).multiply(Mt(0, L * 0.42, 0)) })) // la cresta: salpicaduras que se quedaron tiesas
  for (const [x, y, z, rx, rz, L, r] of [[0, 0.33, 0.06, -0.2, 0, 0.44, 0.075], [0.085, 0.31, 0.03, -0.35, -0.34, 0.34, 0.062], [-0.09, 0.31, 0.03, -0.35, 0.36, 0.38, 0.064], [0.165, 0.24, -0.02, -0.5, -0.74, 0.27, 0.054], [-0.17, 0.24, -0.02, -0.5, 0.76, 0.3, 0.056], [0.04, 0.3, -0.12, -0.85, -0.12, 0.4, 0.07], [-0.1, 0.24, -0.17, -1.1, 0.3, 0.32, 0.06], [0.13, 0.2, -0.17, -1.1, -0.44, 0.28, 0.056]]) pua(x, y, z, rx, rz, L, r)
  const cresta = junta(l.splice(1))
  for (const [x, y, z, L, r] of [[0, -0.41, 0.17, 0.2, 0.032], [0.065, -0.38, 0.14, 0.12, 0.024], [-0.07, -0.38, 0.14, 0.15, 0.026], [0.03, -0.42, 0.1, 0.1, 0.02], [-0.11, -0.33, 0.1, 0.09, 0.02]]) { l.push(prim(new ConeGeometry(r, L, 8, 3), '#fff', { M: Mt(x, y - L * 0.32, z, Math.PI) })); l.push(prim(new SphereGeometry(r * 0.72, 8, 6), '#fff', { M: Mt(x, y - L * 0.82, z) })) } // lo que le gotea
  return [junta(l), cresta]
}
const gCuelloCarne = () => junta(manto(28, 8, (u, v) => { const a = u * TAU, r = lerp(0.125, 0.2, v * v) * (1 + Math.sin(a * 7 + v * 3) * 0.07); return [Math.cos(a) * r, lerp(2.02, 1.72, v), Math.sin(a) * r * 0.95 + lerp(0.05, 0, v)] }, '#fff', { cierra: 1 }))
const CARA = `uniform vec4 uOj, uBo; uniform vec3 uMi; uniform float uAsoma, uGrieta, uRed, uHabla; ${RUIDO}
float ojo(vec2 p, float l, float ab){ vec2 q = p - vec2(l * 0.118, 0.045 + uMi.z); q.x *= l; float s = sin(uOj.z), c = cos(uOj.z); q = vec2(c*q.x - s*q.y, s*q.x + c*q.y); float w = 0.088 * uOj.w, h = 0.036 * ab; float b = h * (1.0 - q.x*q.x/(w*w)); float al = max(abs(q.y + 0.25*h) - b, abs(q.x) - w) ; float re = length(q / vec2(1.0, max(ab*0.9, 0.06))) - 0.075; return mix(al, re, uRed); }`
const CARAF = `vec4 r1 = nd(vO * 7.0 + vec3(0.0, uT * 0.06, 0.0)), r2 = nd(vO * 17.0 + 3.1); N = normalize(N - (r1.yzw * 0.34 + r2.yzw * 0.16) * uAsoma); float fr2 = smoothstep(0.02, 0.1, vO.z); vec2 P = vO.xy; 
 base = mix(vec3(0.045, 0.002, 0.008), vec3(0.24, 0.008, 0.03), smoothstep(0.25, 0.75, r1.x * 0.7 + r2.x * 0.3)); float g1 = 1.0 - abs(2.0 * nd(vO * 5.2 + 9.0 + r1.x * 0.5).x - 1.0), gr = smoothstep(0.86, 0.975, g1) * (0.62 + 0.38 * sin(uT * 2.1 + vO.y * 9.0)); float hun = fr2 * (smoothstep(0.1, 0.0, length(vec2((abs(P.x) - 0.185) * 0.9, (P.y + 0.13) * 0.62))) * 0.75 + smoothstep(0.16, 0.0, length(vec2((abs(P.x) - 0.118), (P.y - 0.05)))) * 0.55); base *= 1.0 - hun; brilla += vec3(1.0, 0.1, 0.02) * gr * uGrieta * uAsoma; brilla += vec3(0.5, 0.02, 0.0) * smoothstep(0.72, 0.95, g1) * 0.3 * uGrieta * uAsoma; lustre = 0.85 * uAsoma;
 float mas = fr2 * smoothstep(1.0, 0.82, length(vec2((abs(P.x) - 0.1) / 0.15, (P.y - 0.05 - abs(P.x) * 0.22) / 0.085))); float nar = fr2 * smoothstep(0.004, -0.004, max(abs(abs(P.x) - 0.02 - (P.y + 0.06) * -0.16) - 0.011 - (P.y + 0.085) * -0.1, abs(P.y + 0.075) - 0.028)); mas = max(mas, nar); base = mix(base, vec3(0.006, 0.0, 0.004), mas); brilla *= 1.0 - mas; lustre *= 1.0 - mas;
 float cu = -0.19 + uBo.y * P.x * P.x * 6.0 + uBo.w * P.x, an = uBo.z * 0.215, lx = clamp(1.0 - P.x * P.x / (an * an), 0.0, 1.0), ab = uBo.x + uHabla * 0.07; float di = abs(fract(P.x * 17.0 + 0.5) - 0.5) * 2.0, su = cu + 0.012 * lx + ab * 0.28 * lx, in2 = cu - 0.016 * lx - ab * 0.72 * lx, dt = (0.016 + ab * 0.28) * sqrt(lx); float den = step(in2 + dt * (1.0 - di) , P.y) * step(P.y, su - dt * di) * step(abs(P.x), an) * fr2, hue = step(in2 - 0.009, P.y) * step(P.y, su + 0.009) * step(abs(P.x), an + 0.006) * fr2;
 base = mix(base, vec3(0.008, 0.0, 0.002), hue * uAsoma); brilla *= 1.0 - hue; lustre *= 1.0 - hue; float hi = smoothstep(0.012, 0.0, abs(fract(P.x * 7.3 + 0.2) - 0.5) * 0.06) * step(0.05, ab) ; brilla += mix(vec3(1.0, 0.05, 0.0), vec3(1.0, 0.62, 0.16), smoothstep(0.02, 0.0, abs(P.y - (su + in2) * 0.5) - ab * 0.2)) * den * (1.0 - hi) * 1.15 * uAsoma;
 base = mix(vec3(0.004, 0.0, 0.006), base, uAsoma); rimK = uAsoma; l_k = uAsoma;
 float o1 = ojo(P - uMi.xy * 0.012, 1.0, uOj.x), o2 = ojo(P - uMi.xy * 0.012, -1.0, uOj.y), o0 = min(o1, o2); float den2 = smoothstep(0.003, -0.001, o0) * fr2; vec3 fue = mix(vec3(1.0, 0.03, 0.01), vec3(1.0, 0.72, 0.4), smoothstep(-0.006, -0.03, o0)); if (uRed > 0.5) { vec2 pp = vec2(abs(P.x) - 0.118 - uMi.x * 0.02 * sign(P.x), P.y - 0.045 - uMi.z - uMi.y * 0.02); float pu = length(pp) - 0.03; fue = mix(vec3(1.0, 0.16, 0.08), vec3(1.0, 0.86, 0.72), smoothstep(-0.01, -0.02, o0)); fue = mix(vec3(0.05, 0.0, 0.01), fue, smoothstep(-0.002, 0.002, pu)); fue = mix(fue, vec3(1.0), smoothstep(0.012, 0.008, length(pp - vec2(0.012, 0.014)))); } brilla = mix(brilla, fue * 1.25, den2); base = mix(base, vec3(0.0), den2); brilla += vec3(0.9, 0.04, 0.02) * exp(-max(o0, 0.0) * 26.0) * 0.5 * fr2 * (1.0 - den2);`

// ---------- manos, zapatillas y émbolo ----------
function gMano(l, modo, garra) { // l: 1 izquierda, −1 derecha. La mano cuelga hacia −y, con la palma hacia dentro
  const P = [], c = garra ? '#fff' : GUANTE, cu = garra ? '#fff' : '#f2e9da', E = { abre: [0.28, 0.3, 0.34, 0.2], garra: [0.5, 0.62, 0.5, 0.26], puno: [1.35, 1.5, 1.1, 0.04], senala: [1.4, 1.5, 1.1, 0.04], coge: [0.95, 1.05, 0.9, 0.06] }[modo], G = garra ? 1.45 : 1.08
  P.push(prim(new SphereGeometry(0.1, 14, 10), c, { M: Mt(0, -0.1, 0, 0, 0, 0, 0.62, 1.05, 1.02) })); P.push(prim(new CylinderGeometry(0.062, 0.072, 0.12, 12), c, { M: Mt(0, -0.01, 0) }))
  const dedo = (x, y, z, ab, ry, fl, L, r, tol) => { const M = Mt(x, y, z, 0, ry, 0).multiply(Mt(0, 0, 0, ab, 0, 0)), seg = [L * 0.42, L * 0.33, L * 0.3]; seg.forEach((s, i) => { M.multiply(Mt(0, 0, 0, 0, 0, -l * fl[i])); const r0 = r * (1 - i * 0.16); P.push(prim(new SphereGeometry(r0 * 1.06, 9, 7), c, { M: M.clone() })); if (i < 2) { P.push(prim(new CylinderGeometry(r0, r0 * 0.9, s, 9), c, { M: M.clone().multiply(Mt(0, -s / 2, 0)) })); M.multiply(Mt(0, -s, 0)) } else { const u = s * (garra ? 2.1 : 1.25) * tol; P.push(prim(new ConeGeometry(r0 * 0.98, u, 9, 4), garra ? '#fff' : c, { c2: cu, f: (v) => { const q = (u / 2 - v.y) / u; v.x += l * (1 - q) ** 2 * 0; }, M: M.clone().multiply(Mt(0, -u / 2, 0, Math.PI)) })) } }) }
  const pal = [-0.066, -0.022, 0.024, 0.066]; pal.forEach((z, i) => { const s = modo === 'senala' && i === 3, f = s ? [0.05, 0.04, 0.02] : E.slice(0, 3); dedo(0, -0.17 + Math.abs(i - 1.6) * 0.012, z, -(i - 1.5) * E[3] * 0.9, 0, f, [0.17, 0.2, 0.21, 0.18][i] * G, 0.0265, 1) }); dedo(-l * 0.02, -0.075, 0.082, -0.95, -l * 0.5, [0.25, E[1] * 0.45, E[2] * 0.5], 0.15 * G, 0.03, 0.9); return junta(P)
}
const gZapatilla = () => { // un reno de peluche en cada pie. Nadie le ha preguntado nunca
  const P = [], M1 = '#8a5a34', M2 = '#c79a68'; P.push(prim(new SphereGeometry(0.15, 16, 12), M1, { c2: '#5a3318', M: Mt(0, 0.1, 0.02, 0, 0, 0, 0.92, 0.72, 1.55) })); P.push(prim(new SphereGeometry(0.1, 14, 10), M2, { M: Mt(0, 0.1, 0.2, 0, 0, 0, 1, 0.8, 0.95) })); P.push(prim(new SphereGeometry(0.042, 12, 9), '#ff2a3a', { M: Mt(0, 0.16, 0.285), e: 0.55 }))
  for (const d of [-1, 1]) { P.push(prim(new SphereGeometry(0.036, 10, 8), '#fffdf6', { M: Mt(d * 0.055, 0.205, 0.155) })); P.push(prim(new SphereGeometry(0.017, 8, 6), '#140a10', { M: Mt(d * 0.05, 0.21, 0.187) })); P.push(prim(new SphereGeometry(0.05, 10, 7), M1, { M: Mt(d * 0.13, 0.19, 0.05, 0, 0, d * -0.5, 1.3, 0.5, 0.7) })); const k = new CatmullRomCurve3([[0.045, 0.2, 0.06], [0.08, 0.3, 0.03], [0.14, 0.36, 0.04], [0.15, 0.43, 0.05]].map(([x, y, z]) => new Vector3(d * x, y, z))); P.push(prim(new TubeGeometry(k, 10, 0.015, 6), '#e6c48e')); P.push(prim(new CylinderGeometry(0.011, 0.014, 0.09, 6), '#e6c48e', { M: Mt(d * 0.085, 0.37, 0.035, 0, 0, d * 0.5) })) }
  return junta(P)
}
const gEmbolo = () => { // apunta hacia +z; el asa está en z = 0
  const P = [], giro = Mt(0, 0, 0, Math.PI / 2), L = (pts, c, o = {}) => prim(new LatheGeometry(pts.map(([a, b]) => new Vector2(a, b)), 26), c, { ...o, M: giro.clone() })
  P.push(L([[0.1, 0.74], [0.11, 0.8], [0.13, 0.86], [0.18, 0.93], [0.27, 0.99], [0.285, 1.0], [0.262, 0.985], [0.16, 0.915], [0.1, 0.84], [0.085, 0.76]], ORO, { c2: ORO2 })); for (const [z, r, w] of [[0.72, 0.155, 0.035], [0.1, 0.16, 0.04], [0.42, 0.147, 0.016]]) P.push(prim(new TorusGeometry(r, w * 0.55, 9, 28), ORO, { M: Mt(0, 0, z) })); P.push(prim(new CylinderGeometry(0.15, 0.15, 0.05, 26), ORO2, { M: Mt(0, 0, 0.74, Math.PI / 2) })); P.push(prim(new CylinderGeometry(0.155, 0.155, 0.05, 26), ORO2, { M: Mt(0, 0, 0.08, Math.PI / 2) })); P.push(prim(new CylinderGeometry(0.006, 0.006, 0.02, 6), ORO2))
  for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + 0.5; P.push(prim(new CylinderGeometry(0.012, 0.012, 0.62, 7), ORO2, { M: Mt(Math.cos(a) * 0.158, Math.sin(a) * 0.158, 0.41, Math.PI / 2) })) } return junta(P)
}
const gPiston = () => junta(prim(new CylinderGeometry(0.128, 0.128, 0.06, 22), '#c2203a', { M: Mt(0, 0, 0, Math.PI / 2) }), prim(new CylinderGeometry(0.02, 0.02, 0.62, 9), ORO, { M: Mt(0, 0, -0.33, Math.PI / 2) }), prim(new TorusGeometry(0.085, 0.022, 9, 22), ORO, { M: Mt(0, 0, -0.72, 0, Math.PI / 2) }))
const gManga = (r1, r2, L, puño) => { const P = [manto(26, 9, (u, v) => { const a = u * TAU, r = lerp(r1, r2, v) * (1 + Math.sin(a * 5 + v * 4) * 0.06 * (0.3 + v)); return [Math.cos(a) * r, -v * L, Math.sin(a) * r] }, (u, v) => new Color(TELA).lerp(new Color(TELA2), 0.5 + 0.5 * Math.sin(u * TAU * 5 + v * 4)), { cierra: 1 }), prim(new SphereGeometry(r1 * 1.02, 16, 10), TELA)]; if (puño) { P.push(prim(new TorusGeometry(r2 * 1.0, 0.03, 9, 24), GALON, { M: Mt(0, -L, 0, Math.PI / 2, 0, 0, 1, 1, 1.5) })); P.push(prim(new CylinderGeometry(r2 * 0.97, r2 * 0.97, 0.01, 20), FORRO, { M: Mt(0, -L + 0.02, 0) })) } return junta(P) }

let G = null
const geos = () => (G ||= (() => { const [capu, dentro] = gCapucha(), [cabeza, cresta] = gCabeza(); return { tunica: gTunica(), muceta: gMuceta(), capu, dentro, cuello: gCuello(), cabeza, cresta, carne: gCuelloCarne(), zapatilla: gZapatilla(), embolo: gEmbolo(), piston: gPiston(), m1: gManga(0.125, 0.115, 0.44), m2: gManga(0.115, 0.15, 0.42, 1), mano: {} } })())

// Tela que se mueve: el bajo ondea, y uTira estira la capucha desde la punta
const ROTA = `uniform float uRota; ${RUIDO}`, ROTAF = 'if (uRota > 0.0) { float ro = nd(vO * vec3(5.0, 2.6, 5.0) + 4.0).x + smoothstep(0.1, 0.62, vO.y) * 0.22; if (ro > 1.16 - uRota * 0.42) discard; if (ro > 1.12 - uRota * 0.42) base = vec3(0.09, 0.05, 0.14); }'
const VP = 'uniform vec4 uTira; uniform vec3 uAire; uniform float uCuerpo;', VTELA = 'float ba = clamp(1.0 - p.y / 1.75, 0.0, 1.0); p.x += (sin(uT * 1.7 + p.y * 3.2 + p.z * 2.0) * 0.035 + uAire.x * ba) * ba; p.z += (sin(uT * 1.3 + p.x * 4.0) * 0.03 + uAire.z * ba) * ba; p.y += uAire.y * ba * ba * (0.5 + 0.5 * sin(uT * 7.0 + p.x * 5.0));', VCAP = 'float ti = smoothstep(-0.15, 0.62, p.y); p += uTira.xyz * ti * ti; p.xz *= 1.0 - uTira.w * ti * 0.55;'
const COAGF = `vec4 r1 = nd(vO * ESC + vec3(0.0, uT * 0.05, 0.0)), r2 = nd(vO * ESC * 2.4 + 3.1); N = normalize(N - (r1.yzw * 0.34 + r2.yzw * 0.16)); base = mix(vec3(0.045, 0.002, 0.008), vec3(0.24, 0.008, 0.03), smoothstep(0.25, 0.75, r1.x * 0.7 + r2.x * 0.3)); float g1 = 1.0 - abs(2.0 * nd(vO * ESC * 0.75 + 9.0 + r1.x * 0.5).x - 1.0); brilla += vec3(1.0, 0.1, 0.02) * smoothstep(0.9, 0.985, g1) * (0.55 + 0.45 * sin(uT * 2.1 + vO.y * 9.0)) * uGrieta + vec3(0.5, 0.02, 0.0) * smoothstep(0.72, 0.95, g1) * 0.3 * uGrieta; lustre = 0.85;`
export const coagulo = (esc = 7, u = {}) => tinta({ fp: `uniform float uGrieta; ${RUIDO}`, f: COAGF.replaceAll('ESC', esc.toFixed(2)), u: { uGrieta: { value: 1 }, ...u } })

// ---------- el muñeco entero ----------
// Posturas: y altura · l inclina el tronco · g lo gira · c cabecea · cg gira la cabeza · cl la ladea · b1/b2 [hombro adelante, abre, gira, codo] (1 = su izquierda) · m1/m2 manos
export const POSES = {
  quieto: { l: 0.05, b1: [-0.12, 0.3, 0, -0.42], b2: [-0.12, 0.3, 0, -0.42], m1: 'abre', m2: 'abre' },
  acecha: { y: -0.12, l: 0.3, c: -0.28, b1: [-0.7, 0.35, 0.2, -1.1], b2: [-0.5, 0.4, -0.2, -1.3], m1: 'garra', m2: 'garra' },
  brazos: { l: -0.1, c: 0.05, b1: [-0.5, 1.25, 0, -0.7], b2: [-0.5, 1.25, 0, -0.7], m1: 'garra', m2: 'garra' },
  senala: { l: 0.12, g: 0.25, c: -0.05, b1: [0.15, 0.2, 0, -0.5], b2: [-1.5, 0.1, 0, -0.08], m1: 'puno', m2: 'senala' },
  rie: { l: -0.22, c: -0.35, b1: [-0.35, 0.55, 0.4, -1.5], b2: [-0.35, 0.55, -0.4, -1.5], m1: 'abre', m2: 'abre' },
  embolo: { l: 0.06, g: -0.2, b1: [-1.15, 0.15, -0.5, -0.55], b2: [-0.35, 0.3, 0.5, -1.35], m1: 'coge', m2: 'coge' },
  dolor: { l: -0.3, c: 0.25, cl: 0.3, b1: [-0.9, 0.9, 0, -1], b2: [-0.2, 1.1, 0, -0.5], m1: 'abre', m2: 'abre' },
  tapa: { l: 0.25, c: 0.35, b1: [-2.1, 0.1, 0.5, -1.9], b2: [-2.1, 0.1, -0.5, -1.9], m1: 'abre', m2: 'abre' },
  vuela: { l: 1.05, c: -0.75, b1: [-2.5, 0.3, 0, -0.3], b2: [0.5, 0.35, 0, -0.2], m1: 'garra', m2: 'puno' },
}
export function creaMalo({ tinte = 1, garras = false } = {}) {
  const g = geos(), u = { uTira: { value: new Vector4() }, uAire: { value: new Vector3() }, uCuerpo: { value: 1 }, uRota: { value: 0 } }, cu = { uOj: { value: new Vector4(1, 1, -0.32, 1) }, uBo: { value: new Vector4(0.04, 1, 1, 0) }, uMi: { value: new Vector3() }, uAsoma: { value: 0 }, uGrieta: { value: 1 }, uRed: { value: 0 }, uHabla: { value: 0 } }; void tinte
  const tela = tinta({ vp: VP, v: VTELA, u, doble: true }), bTela = borde(1, '#07030c', { vp: VP, v: VTELA, u }), lisa = tinta({ doble: true }), bLisa = borde(1, '#07030c'), tCap = tinta({ vp: VP, v: VCAP, u, doble: true, fp: ROTA, f: ROTAF }), bCap = borde(1, '#07030c', { vp: VP, v: VCAP, u }), met = tinta({ lustre: 0.9 }), carne = coagulo(7, { uGrieta: cu.uGrieta })
  const cara = tinta({ fp: CARA, f: CARAF.replace('l_k = uAsoma;', ''), u: cu }), bCara = borde(1, '#0a0206')
  const R = new Group(), T = new Group(), cab = new Group(), B = [1, -1].map((l) => { const h = new Group(), c = new Group(), m = new Group(); h.position.set(l * 0.5, 1.66, 0); h.rotation.order = 'YXZ'; c.position.y = -0.43; m.position.y = -0.42; h.add(malla(g.m1, lisa, bLisa)); c.add(malla(g.m2, lisa, bLisa)); h.add(c); c.add(m); return { h, c, m, l, manos: {} } })
  const tun = malla(g.tunica, tela, bTela), muc = malla(g.muceta, lisa, bLisa), cap1 = malla(g.capu, tCap, bCap), cap2 = malla(g.dentro, tinta({ vp: VP, v: VCAP, u, doble: true, fp: ROTA, f: ROTAF })), cue = malla(g.cuello, lisa, bLisa), car = malla(g.cabeza, cara, bCara), cre = malla(g.cresta, carne, bCara), nuca = malla(g.carne, carne)
  T.add(tun, muc, cue, nuca, B[0].h, B[1].h, cab); cab.position.set(0, 2.24, 0.03); cab.add(cap1, cap2, car, cre); cue.visible = nuca.visible = cre.visible = false; R.add(T); car.position.z = cre.position.z = 0.02
  const pies = [1, -1].map((l) => { const p = malla(g.zapatilla, lisa, bLisa); p.position.set(l * 0.27, 0, 0.55); p.rotation.y = l * 0.22; R.add(p); return p })
  // el resplandor de los ojos: dos brasas y el destello a lo ancho
  const halo = new Mesh(new PlaneGeometry(1.9, 0.9), new ShaderMaterial({ transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { ...cu, k: { value: 1 }, uT: LUZ.uT }, vertexShader: 'varying vec2 v; void main(){ v = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform vec4 uOj; uniform vec3 uMi; uniform float k, uT; varying vec2 v; void main(){ float y = v.y - 0.045 - uMi.z; float a = exp(-length(vec2(v.x - 0.118, y) / vec2(0.1, 0.055))) * uOj.x + exp(-length(vec2(v.x + 0.118, y) / vec2(0.1, 0.055))) * uOj.y; float f = exp(-abs(y) * 90.0) * exp(-v.x * v.x * 5.5) * 0.55 * max(uOj.x, uOj.y); float e = (a * 0.5 + f) * k * (0.92 + 0.08 * sin(uT * 3.0)); gl_FragColor = vec4(vec3(1.0, 0.07, 0.03) * e, 1.0); }' })); halo.position.set(0, 0, 0.37); halo.renderOrder = 4; cab.add(halo)
  const emb = new Group(), pis = malla(g.piston, met, bLisa), vid = new Mesh(new CylinderGeometry(0.137, 0.137, 0.6, 26, 1, true), new ShaderMaterial({ transparent: true, depthWrite: false, side: 2, uniforms: { ...LUZ }, vertexShader: 'varying vec3 n, w; void main(){ n = normalize(mat3(modelMatrix) * normal); vec4 q = modelMatrix * vec4(position, 1.0); w = q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }', fragmentShader: 'varying vec3 n, w; void main(){ float f = 1.0 - abs(dot(normalize(n), normalize(cameraPosition - w))); gl_FragColor = vec4(vec3(0.6, 0.75, 1.0) * (0.35 + f), 0.12 + 0.55 * f * f); }' })); vid.rotation.x = Math.PI / 2; vid.position.z = 0.41; emb.add(malla(g.embolo, met, bLisa), pis, vid); emb.visible = false; T.add(emb)
  const mano = (b, k) => { if (b.k === k) return; if (b.manos[b.k]) b.manos[b.k].visible = false; b.k = k; if (!b.manos[k]) { const q = `${k}${b.l}${F.garras}`; b.manos[k] = malla((g.mano[q] ||= gMano(b.l, k, F.garras)), F.garras ? carne : lisa, bLisa); b.m.add(b.manos[k]) } b.manos[k].visible = true }
  const S = { y: 0, l: 0, g: 0, c: 0, cg: 0, cl: 0, b1: [0, 0, 0, 0], b2: [0, 0, 0, 0] }, D = { ...POSES.quieto }; let va = 9
  const F = {
    R, T, cab, emb, pis, u, cu, halo, B, garras, pies, S, cap1, cap2, cue, car, cre, tun,
    pose(p, v = 9) { Object.assign(D, { y: 0, l: 0, g: 0, c: 0, cg: 0, cl: 0 }, typeof p === 'string' ? POSES[p] : p); va = v; mano(B[0], D.m1 || 'abre'); mano(B[1], D.m2 || 'abre') },
    ajusta(o) { Object.assign(D, o) }, // retoca la postura sin cambiarla entera
    planta() { for (const k in S) if (Array.isArray(S[k])) S[k] = [...D[k]]; else S[k] = D[k] || 0 },
    capucha(si) { cap1.visible = cap2.visible = si; cue.visible = nuca.visible = cre.visible = !si; car.scale.setScalar(si ? 1 : 1.16); cre.scale.setScalar(si ? 1 : 1.16) },
    conEmbolo(si) { emb.visible = si },
    ojos({ a = 1, b = a, ang = -0.32, w = 1, red = 0 } = {}) { cu.uOj.value.set(a, b, ang, w); cu.uRed.value = red },
    boca(ab = 0.04, cur = 1, an = 1, lad = 0) { cu.uBo.value.set(ab, cur, an, lad) },
    paso(dt, t) {
      const q = 1 - Math.exp(-va * dt); for (const k in S) if (Array.isArray(S[k])) for (let i = 0; i < 4; i++) S[k][i] += (D[k][i] - S[k][i]) * q; else S[k] += ((D[k] || 0) - S[k]) * q
      const re = Math.sin(t * 1.7) * 0.012; T.position.y = S.y; T.rotation.set(S.l, S.g, 0); T.scale.set(1 + re * 0.3, 1 + re, 1 + re * 0.5); cab.rotation.set(S.c + Math.sin(t * 1.1) * 0.02, S.cg, S.cl + Math.sin(t * 0.8) * 0.02); cab.position.y = 2.24 + re
      B.forEach((b, i) => { const a = i ? S.b2 : S.b1, l = b.l; b.h.rotation.set(a[0] + Math.sin(t * 1.5 + i) * 0.03, l * a[2], l * a[1]); b.c.rotation.set(a[3], 0, 0) })
    },
    fin() {},
  }
  F.pose('quieto'); F.planta(); F.paso(0, 0); return F
}
