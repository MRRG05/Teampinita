// Pinta la maqueta del tablero: muchas pasadas con la luz movida (sol y cielo) para tener sombras suaves de verdad, y encima la tinta de los contornos.
import { AddEquation, BufferGeometry, CustomBlending, DepthTexture, Float32BufferAttribute, FloatType, GLSL3, HalfFloatType, Mesh, NearestFilter, NoBlending, OneFactor, OrthographicCamera, PerspectiveCamera, PlaneGeometry, RawShaderMaterial, Scene, Vector2, Vector3, WebGLRenderTarget, WebGLRenderer } from 'three'
import { H, VISTA, W, creaMapa } from '../../src/zonas/mapa.js'
import { E, SUELO } from './zonas.js'
import * as P from './piezas.js'

const EL = (50 * Math.PI) / 180, SE = Math.sin(EL), CE = Math.cos(EL), g = (y) => y / SE
const TIERRA = { nevado: ['#a9c48a', 0.47], cesped: ['#93b668', 0.36], plaza: ['#dcc39a', 0.2], calle: ['#aba298', 0.22] }

const BARRIO = ['#d3b18c', '#a8bcc4', '#b7c295', '#c0b0ca'] // el suelo de cada distrito, para distinguirlos de un vistazo

function monta(zonas, solo) {
  const M = creaMapa(zonas), { caja, cil, bola, losa, pon, en, az } = P
  M.zonas.forEach((z, i) => {
    if (solo && !solo.includes(z.d)) return
    P.siembra(i * 97 + 11); const vip = z.v > 1, s0 = SUELO[z.d] || 'calle', suelo = s0 === 'cesped' && z.di != null && z.di !== 2 ? 'plaza' : s0, [c0, n] = TIERRA[suelo], c = suelo === 'calle' || (suelo === 'plaza' && z.di != null) ? BARRIO[z.di ?? 0] : c0, b = M.borde[i].map((p) => [p[0], g(p[1])])
    losa(b, 0, 1.3, vip ? '#e8ae2e' : '#efe6d0', { n: 0.2, v: 0 }); const cx = z.x, cz = g(z.y); losa(b.map((p) => [cx + (p[0] - cx) * (vip ? 0.93 : 0.968), cz + (p[1] - cz) * (vip ? 0.93 : 0.968)]), 1.1, 0.5, c, { n, v: 0, e: suelo === 'calle' || suelo === 'plaza' ? -4 : 0 })
    const corte = (y) => { const X = b.flatMap((p, k) => { const q = b[(k + 1) % b.length], t = (y - p[1]) / (q[1] - p[1]); return t >= 0 && t <= 1 ? [p[0] + (q[0] - p[0]) * t] : [] }); return Math.min(cx - Math.min(...X), Math.max(...X) - cx) }
    const mx = Math.min(corte(cz - 28), corte(cz + 20), corte(cz)), mz = Math.min(cz - Math.min(...b.map((p) => p[1])), Math.max(...b.map((p) => p[1])) - cz)
    const s = Math.min(1.45, mx / 35.5, mz / 39); en(cx, 1.6, cz + 5 * s, 0, E[z.d] || E.taller, s)
    // Si sobra terreno por arriba o por abajo, arbolado
    if (z.base == null) for (let y = 14; y < H; y += 21) for (let x = 14 + (y % 2) * 9; x < W; x += 23) { const px = x + az(-4, 4), py = y + az(-4, 4); if (Math.abs(py - z.y) < 56) continue; let dentro = true; b.forEach((p, k) => { const q = b[(k + 1) % b.length], t = Math.max(0, Math.min(1, ((px - p[0]) * (q[0] - p[0]) + (g(py) - p[1]) * (q[1] - p[1])) / ((q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2 || 1))); if (Math.hypot(px - p[0] - t * (q[0] - p[0]), g(py) - p[1] - t * (q[1] - p[1])) < 9) dentro = false }); if (!dentro || !b.reduce((c, p, k) => { const q = b[(k + 1) % b.length]; return (p[1] > g(py)) !== (q[1] > g(py)) && px < ((q[0] - p[0]) * (g(py) - p[1])) / (q[1] - p[1]) + p[0] ? !c : c }, false)) continue; const h = az(4); if (h < 2.6) en(px, 1.6, g(py), 0, () => P.pino(0, 0, az(0.9, 1.35), { luces: h < 1, y: 0 })); else if (h < 3.4) en(px, 1.6, g(py), 0, () => P.muneco(0, 0, 1.1)) }
    // Jardín nevado a los lados de las casas
    if (z.base != null) for (const k of [-1, 1]) for (const [x, y, q] of [[62, -16, 0], [84, 16, 1], [104, -20, 0], [92, -8, 3], [66, 26, 2]]) en(cx + k * x, 1.6, cz + y, 0, () => { if (q === 1) P.muneco(0, 0, 1.5); else if (q === 2) { P.farola(0, 0, 1.5); P.regalo(4, 2, 3.2, z.base ? '#2b6fc2' : '#d63a63', '#ffd23f', 2) } else if (q === 3) { P.regalo(0, 0, 4, '#d94a3d', '#ffd23f', 3); P.regalo(4.5, 2, 3, '#2f8f5b', '#fff3cf', 2) } else P.pino(0, 0, 1.75, { luces: true, y: 0 }) })
  })
  // Calles, con un detalle en cada cruce
  losa([[0, 0], [W, 0], [W, g(H)], [0, g(H)]], -1, 1, '#a89d8e', { n: 0.2, v: 0 })
  M.cruces.forEach(([x, y], i) => { P.siembra(i * 31 + 3); en(x, 0, g(y), 0, () => { cil(0, 0, 0, 6.5, 6.5, 1, '#efe6d0', { n: 0.3 }, 20); cil(0, 0.9, 0, 5.4, 5.4, 0.5, '#8fb56a', { n: 0.6 }, 20); const k = i % 3; if (k === 0) P.pino(0, 0, 1.05, { luces: true, y: 1 }); else if (k === 1) { P.farola(0, 0, 1.2); P.regalo(2.6, 1.5, 2.2, '#d94a3d', '#ffd23f', 1.2) } else P.muneco(0, 0.5, 1.05) }) })
  // Marco de madera con molduras y cantoneras doradas
  const h = g(H), m = 11
  for (const [x, z, w, d, e] of [[W / 2, -m / 2, W + 2 * m, m, -2], [W / 2, h + m / 2, W + 2 * m, m, -2], [-m / 2, h / 2, m, h, -3], [W + m / 2, h / 2, m, h, -3]]) { caja(x, -7, z, w, 9.5, d, '#8a4f2a', { e, v: 0 }); const hor = w > d; for (const k of [-0.42, 0.42]) caja(x + (hor ? 0 : k * m), 2.3, z + (hor ? k * m : 0), hor ? w : 1.5, 1, hor ? 1.5 : d, '#d9a441', { v: 0 }) }
  for (const x of [-m / 2, W + m / 2]) for (const z of [-m / 2, h + m / 2]) { cil(x, 2, z, 8, 8, 1.6, '#e0ae45', {}, 24); cil(x, 3.4, z, 5.6, 5, 1.6, '#b3202f', {}, 20); bola(x, 5, z, [3.2, 1.5, 3.2], '#e0ae45') ; for (let i = 0; i < 8; i++) bola(x + Math.cos(i * 0.785) * 6.8, 3.7, z + Math.sin(i * 0.785) * 6.8, 0.8, '#fff0bf', {}, 7) }
  // Mesa
  caja(W / 2, -8, h / 2, 900, 1, 1700, '#7a4a2b', { e: -1, v: 0 })
  // Rótulo de madera con nieve y acebo
  const rz = g(-47)
  en(W / 2, -7, rz, 0, () => {
    P.losa([[-168, -20], [168, -20], [178, 0], [168, 20], [-168, 20], [-178, 0]], 0, 8, '#9a5b30', { e: -2, b: 1.2, v: 0 }); P.losa([[-158, -14.500], [158, -14.500], [165, 0], [158, 14.500], [-158, 14.500], [-165, 0]], 8.6, 1, '#6b3a1e', { e: -2, v: 0 })
    for (const z of [-17.500, 17.500]) caja(0, 9, z, 330, 1.300, 1.600, '#e0ae45', { v: 0 })
    for (let i = 0; i < 44; i++) { const x = -164 + i * 7.6; bola(x, 9.600, -20 + az(-1, 1), [az(4, 6), az(1.600, 2.800), az(2.600, 3.800)], '#fdfdfb', { v: 0.01 }) }
    for (const k of [-1, 1]) en(k * 168, 9, 2, 0, () => { for (let i = 0; i < 9; i++) { const a = i * 0.7; bola(Math.cos(a) * 7, 1, Math.sin(a) * 7, [5, 0.700, 2.200], ['#2c6b43', '#38875a'][i % 2], { r: [0, -a, 0], n: 0.15 }, 10) } for (const [x, z] of [[0, 0], [3, 2.500], [-2.600, 2.800]]) bola(x, 2.600, z, 2.300, '#d4283a') })
  })
  // Cosas sueltas en la mesa
  const dado = (x, y, r, c = '#e9c793', p = '#3b2416') => en(x, -7, g(y), r, () => { pon(new P_Caja(9, 9, 9), 0, 4.500, 0, c, { v: 0.02 }); const q = (a, b) => cil(a, 9, b, 0.95, 0.95, 0.15, p, {}, 10); for (const [a, b] of [[-2.400, -2.400], [2.400, 2.400], [0, 0], [2.400, -2.400], [-2.400, 2.400]].slice(0, 1 + Math.floor(az(5)))) q(a, b); for (const b of [-1.800, 1.800]) cil(b, 4.500 + b, 4.500, 0.900, 0.900, 0.150, p, { r: [1.57, 0, 0] }, 10) })
  const ramo = (x, y, r, l = 30) => en(x, -7, g(y), r, () => { P.tubo([[0, 1, 0], [l / 2, 1.600, 2], [l, 1, 0]], 0.7, '#6b4327'); for (let i = 0; i < 90; i++) { const t = az(l), a = az(6.28), k = az(4, 7); caja(t, 1.300 + Math.sin(a) * 0.6, 0, 0.500, 0.500, k, ['#2c6b43', '#38875a', '#25593a'][i % 3], { r: [0, az(-0.9, 0.9) + (i % 2 ? Math.PI : 0), 0], n: 0.250 }); } for (const t of [0.3, 0.55, 0.75]) bola(l * t, 3, az(-2, 3), 2.200, '#d4283a') })
  ramo(-14, 24, 1.4, 34); ramo(412, H, -1.7, 34); ramo(120, H + 24, 0.1, 40); ramo(-18, -78, -0.35, 40); ramo(386, -84, 0.35, 40)
  for (const [x, y, r] of [[30, H + 27, 0.4], [46, H + 22, 1.1], [330, H + 26, 0.7]]) dado(x, y, r)
  const M2 = (x, y, r, c) => en(x, -7, g(y), r, () => { losa([[-4.500, 0], [4.500, 0], [2.600, -5.500], [5.200, -7.600], [4.300, -9.600], [1.800, -9.200], [2.400, -12], [0, -13.800], [-2.400, -12], [-1.800, -9.200], [-4.300, -9.600], [-5.200, -7.600], [-2.600, -5.500]], 0, 3.500, c, { b: 0.4, v: 0 }) })
  M2(-18, 300, 0.5, '#d63a63'); M2(-17, 330, -0.7, '#d63a63'); M2(419, 420, 0.4, '#2b6fc2'); M2(418, 452, -0.5, '#2b6fc2'); M2(270, H + 31, 1.4, '#2b6fc2'); M2(292, H + 26, 0.3, '#d63a63')
  for (const [x, y, c] of [[-18, 470, '#e4b53c'], [-16, 482, '#d94a3d'], [418, 220, '#e4b53c'], [417, 234, '#2f8f5b'], [212, H + 27, '#e4b53c'], [224, H + 31, '#3f6b9c']]) en(x, -7, g(y), 0, () => { cil(0, 0, 0, 6, 6, 1.800, c, {}, 24); cil(0, 1.700, 0, 4.500, 4.500, 0.400, '#fff3cf', {}, 24) })
}
// El sitio de una batalla, visto desde la calle: el mismo edificio, una plaza despejada delante y el barrio detrás
function montaEscena(z, i) {
  const { caja, losa, en, az } = P, piso = z.base != null ? '#dcc39a' : ['#d8bd9b', '#b3c3c9', '#c3cda6', '#c8bad0'][z.di]
  P.siembra(i * 53 + 7)
  losa([[-400, -170], [400, -170], [400, 160], [-400, 160]], -1, 1, piso, { n: 0.3, v: 0, e: -4 })
  losa([[-400, 52], [-60, 40], [0, 46], [70, 39], [400, 54], [400, 160], [-400, 160]], 0, 0.3, piso, { n: 0.45, v: 0, e: -4 }); losa([[-400, -170], [400, -170], [400, -44], [-400, -44]], 0, 0.3, piso, { n: 0.8, v: 0 })
  en(0, 0, -6, 0, E[z.d], 1.12)
  // Detrás, casas con luces y pinos
  const C = ['#e3cfae', '#d9a98c', '#c9d2c4', '#e6d9c8', '#c7b9d4', '#dfc08e']
  for (let k = -6; k <= 6; k++) { const w = az(24, 32), h = az(24, 46), x = k * 33 + az(-3, 3), c = C[Math.floor(az(6))]; en(x, 0, -92 + az(-6, 6), 0, () => { caja(0, 0, 0, w, h, 24, c, { v: 0.01 }); caja(0, h, 0, w + 2, 2.4, 26, '#fbfbfa', { n: 1 }); for (let a = 0; a < 3; a++) for (let b = 0; b * 10 + 13 < h; b++) P.ventana((a - 1) * w * 0.29, 6 + b * 10, 12, 4.6, 5.4, { marco: '#fff' }) }) }
  for (let k = 0; k < 26; k++) { const x = (k - 13) * 13 + az(-4, 4); if (Math.abs(x) < 40) continue; P.pino(x, az(-66, -48), az(1.2, 1.9), { luces: k % 3 === 0, y: 0 }) }
  for (const x of [-1, 1]) { P.farola(x * 50, 6, 1.5); P.pino(x * 62, 22, 1.7, { luces: true, y: 0 }); P.muneco(x * 72, 40, 1.4) }
}
import { BoxGeometry } from 'three'
class P_Caja extends BoxGeometry { constructor(...a) { super(...a); return this.toNonIndexed() } }

const VS = `precision highp float; in vec3 position,normal,color; in vec2 aux; uniform mat4 PV; out vec3 vN,vC,vP; out vec2 vA; void main(){vN=normal;vC=color;vP=position;vA=aux;gl_Position=PV*vec4(position,1.);}`
const RUIDO = `float h1(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){return .5*vn(p)+.27*vn(p*2.1+3.)+.15*vn(p*4.3+7.)+.08*vn(p*9.+1.);}
vec3 base(vec3 c,vec3 p,vec3 n,vec2 a){
 float losa=0.; if(a.x<-3.5){ vec2 u=p.xz/vec2(5.2,5.2); u.x+=.5*mod(floor(u.y),2.); vec2 f=abs(fract(u)-.5); losa=smoothstep(.455,.49,max(f.x,f.y)); c*=(.93+.13*h1(vec3(floor(u),3.)))*(1.-.15*losa); }
 else if(a.x<-.5){ vec2 u=a.x<-2.5?p.zx:p.xz; float an=a.x>-1.5?64.:9999.; float t=floor(u.y/an); float g=fbm(vec3(u.x*.018+t*9.,u.y*.22+t*31.,t)); float v=vn(vec3(u.x*.05,u.y*1.4,t*3.)); c*=.62+.75*g+.16*(v-.5); if(a.x>-1.5){float j=abs(fract(u.y/an)-.5)*an; c*=1.-.6*smoothstep(1.6,.2,an*.5-j); c*=.86+.28*h1(vec3(t,2.,5.));} return c; }
 c*=.9+.2*fbm(p*.35); float s=a.y*smoothstep(.3,.75,n.y); float k=fbm(vec3(p.x*.13,p.y*.3,p.z*.13)); float m=smoothstep(-.09,.09,s-k*1.02+.02); return mix(c,vec3(.93,.95,.98),m*step(.001,a.y)); }`
const mat = (fragmentShader, uniforms, o = {}) => new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: o.vs || VS, fragmentShader, uniforms, blending: NoBlending, ...o })
const VQ = `precision highp float; in vec3 position; out vec2 u; void main(){u=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}`

window.pinta = async ({ prueba, zonas, solo, rotulos = {}, k = 1, pasadas = 24, sombra = 2048, zona, escena, semilla = 1 }) => {
  P.pos.length = P.nor.length = P.col.length = P.aux.length = 0; await P.carga(rotulos); escena ? montaEscena(zonas[zona], zona) : monta(zonas, solo)
  let V = VISTA; if (zona != null) { const z = zonas[zona]; V = { x: z.x - 62, y: z.y - 62, w: 124, h: 124 } }
  if (escena) V = { x: -50, y: 0, w: 100, h: 154 }
  const w = Math.round(V.w * k), h = Math.round(V.h * k), R = new WebGLRenderer({ antialias: false, preserveDrawingBuffer: true }); R.setSize(w, h, false); R.autoClear = true
  const geo = new BufferGeometry(); for (const [n, a, s] of [['position', P.pos, 3], ['normal', P.nor, 3], ['color', P.col, 3], ['aux', P.aux, 2]]) geo.setAttribute(n, new Float32BufferAttribute(a, s))
  const malla = new Mesh(geo); malla.frustumCulled = false; const esc = new Scene(); esc.add(malla)
  let cam = new OrthographicCamera(-V.w / 2, V.w / 2, V.h / 2, -V.h / 2, 1, 6000), cx = V.x + V.w / 2, cz = g(V.y + V.h / 2); cam.position.set(cx, 2000 * SE, cz + 2000 * CE); cam.lookAt(cx, 0, cz); cam.updateMatrixWorld()
  if (escena) { cam = new PerspectiveCamera(34.4, w / h, 20, 1200); cam.position.set(0, 88, 214); cam.lookAt(0, 0, 12); cam.updateMatrixWorld() }
  const F = escena ? cam.position.clone().sub(new Vector3(0, 0, 12)).normalize() : new Vector3(0, SE, CE)
  const rt = (o = {}) => new WebGLRenderTarget(w, h, { type: HalfFloatType, minFilter: NearestFilter, magFilter: NearestFilter, ...o })
  const suma = rt({ type: FloatType, depthBuffer: false }), pasa = rt(), gb = rt({ type: FloatType }), tinta = rt({ type: FloatType, depthBuffer: false }), som = new WebGLRenderTarget(sombra, sombra, { depthTexture: new DepthTexture(sombra, sombra, FloatType) })
  const PV = cam.projectionMatrix.clone(), jit = (i, n) => { const a = ((i * 0.7548776662 + 0.13) % 1) - 0.5, b = ((i * 0.5698402909 + 0.37) % 1) - 0.5; cam.setViewOffset(w, h, a, b, w, h); return PV.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse) }
  const lc = new OrthographicCamera(-1, 1, 1, -1, 1, 4000), LPV = PV.clone()
  const mS = mat('precision highp float; out vec4 o; void main(){o=vec4(1.);}', { PV: { value: LPV } }), mB = mat(`precision highp float; in vec3 vN,vC,vP; in vec2 vA; uniform vec3 L,Lc; uniform mat4 S; uniform highp sampler2D sm; uniform float bias; out vec4 o; ${RUIDO}
    void main(){vec3 n=normalize(vN); vec3 a=base(vC,vP,n,vA); float d=max(0.,dot(n,L)); vec4 q=S*vec4(vP+n*.25,1.); vec3 u=q.xyz*.5+.5; float z=texture(sm,u.xy).r; float vis=step(u.z-bias,z); vec3 e=vA.x>0.?vC*vA.x*1.25:vec3(0.); o=vec4(a*(Lc*d*vis+vec3(.2,.17,.15)*(.75-.35*n.y))+e,1.);}`, { PV: { value: PV }, L: { value: new Vector3() }, Lc: { value: new Vector3() }, S: { value: LPV }, sm: { value: som.depthTexture }, bias: { value: 0.0006 } })
  const mG = mat(`precision highp float; in vec3 vN,vC,vP; in vec2 vA; out vec4 o; uniform vec3 F; void main(){vec3 n=normalize(vN),c=vA.y<-.5?vec3(.9):vC; o=vec4(n.x*.5+.5+floor(c.r*40.),n.y*.5+.5+floor(c.g*40.),floor(c.b*40.)+(vA.x<-.5&&vA.x>-3.5?.5:0.),dot(vP,F));}`, { PV: { value: PV }, F: { value: F } })
  const q = new Mesh(new PlaneGeometry(2, 2)); q.frustumCulled = false; const eq = new Scene(); eq.add(q)
  const add = { vs: VQ, blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneFactor, depthTest: false, depthWrite: false, transparent: true }
  const mA = mat(`precision highp float; in vec2 u; uniform sampler2D t; uniform float f; out vec4 o; void main(){o=texture(t,u)*f;}`, { t: { value: pasa.texture }, f: { value: 1 / pasadas } }, add)
  const nt = 8, mT = mat(`precision highp float; in vec2 u; uniform sampler2D t; uniform vec2 px; uniform float K; out vec4 o; void main(){vec4 c=texture(t,u); float e=0.; for(int i=0;i<4;i++){vec2 d=i==0?vec2(1,0):i==1?vec2(0,1):i==2?vec2(.7,.7):vec2(.7,-.7); vec4 a=texture(t,u+d*px),b=texture(t,u-d*px); float z=abs(a.w+b.w-2.*c.w); e=max(e,smoothstep(1.1,3.,z)); vec3 fa=vec3(fract(a.xy),0.),fb=vec3(fract(b.xy),0.); e=max(e,.62*smoothstep(.22,.6,length(fa-fb))); e=max(e,.5*smoothstep(1.5,7.,length(floor(a.xyz)-floor(b.xyz))));} o=vec4(vec3(e/${nt}.),1.);}`, { t: { value: gb.texture }, px: { value: new Vector2(0.62 / w, 0.62 / h).multiplyScalar(Math.max(1, k / 4)) }, K: { value: k } }, add)
  R.setClearColor(0x000000, 0); for (const t of [suma, tinta]) { R.setRenderTarget(t); R.clear() } R.autoClear = false
  const dib = (e, m, t, limpia = true) => { R.setRenderTarget(t); if (limpia) R.clear(); e.children[0].material = m; R.render(e, cam) }
  const L = new Vector3(), centro = escena ? new Vector3(0, 0, -20) : zona != null ? new Vector3(cx, 0, cz) : new Vector3(W / 2, 0, g(H / 2)), rad = escena ? 230 : zona != null ? 120 : 640
  for (let i = 0; i < pasadas; i++) {
    const s = i + semilla * 7919, a = (s * 0.7548776662) % 1, b = (s * 0.5698402909) % 1, sol = i % 3 === 0
    if (sol) { L.set(-0.62 + (a - 0.5) * 0.12, 0.95, -0.12 + 0.5 + (b - 0.5) * 0.12).normalize(); mB.uniforms.Lc.value.set(1, 0.87, 0.66).multiplyScalar(3 * 1.12) } else { const y = 0.12 + 0.88 * a, r = Math.sqrt(1 - y * y), f = b * 6.2832; L.set(r * Math.cos(f), y, r * Math.sin(f)); mB.uniforms.Lc.value.set(0.78, 0.88, 1.06).multiplyScalar(1.5 * 0.86) }
    lc.left = lc.bottom = -rad; lc.right = lc.top = rad; lc.position.copy(centro).addScaledVector(L, 1500); lc.up.set(0, 0, 1); lc.lookAt(centro); lc.updateMatrixWorld(); lc.updateProjectionMatrix(); LPV.multiplyMatrices(lc.projectionMatrix, lc.matrixWorldInverse); mB.uniforms.L.value.copy(L)
    dib(esc, mS, som); jit(i + 1); dib(esc, mB, pasa); dib(eq, mA, suma, false)
  }
  for (let i = 0; i < nt; i++) { jit(i * 3 + 1); dib(esc, mG, gb); dib(eq, mT, tinta, false) }
  // A la pantalla: color ya con la tinta y un poco de contraste
  const mF = mat(`precision highp float; in vec2 u; uniform sampler2D c,t; out vec4 o; void main(){vec3 a=texture(c,u).rgb; a=a*(1.+a*.18)/(1.+a*.42); a=pow(max(a,0.),vec3(1./2.2)); float e=texture(t,u).r, y=texture(c,u).a; a=mix(a,a*vec3(.36,.25,.2),clamp(e,0.,1.)*.85); o=vec4(mix(mix(vec3(.98,.86,.72),vec3(.55,.72,.88),smoothstep(.68,1.,u.y)),a,clamp(y,0.,1.)),1.);}`, { c: { value: suma.texture }, t: { value: tinta.texture } }, { vs: VQ, depthTest: false })
  if (prueba) { const q1 = new Uint8Array(4); R.setRenderTarget(null); const mz = mat(`precision highp float; in vec2 u; uniform highp sampler2D t; out vec4 o; void main(){o=vec4(vec3(texture(t,u).r),1.);}`, { t: { value: som.depthTexture } }, { vs: VQ, depthTest: false }); dib(eq, mz, null); return R.domElement.toDataURL('image/png') }
  dib(eq, mF, null); window.tri = P.pos.length / 9; return R.domElement.toDataURL('image/png')
}
