// Cómo se pinta cada cosa de la mesa: un solo juego de luces para todo, hecho a medida para que vaya ligero en el móvil.
import { AdditiveBlending, Color, DoubleSide, ShaderMaterial, Vector3, Vector4 } from 'three'

export const LUCES = 8
// Lo que comparten todos: el reloj, el cielo que se refleja, la luz general y ocho luces que se encienden y apagan con la partida
export const comun = {
  reloj: { value: 0 }, enEspejo: { value: 0 }, cielo: { value: null }, tono: { value: new Vector3(1, 1, 1) }, luzP: { value: Array.from({ length: LUCES }, () => new Vector4(0, 0, 0, 1)) }, luzC: { value: Array.from({ length: LUCES }, () => new Vector3()) },
}
const BASE = `
uniform samplerCube cielo; uniform vec3 tono; uniform float enEspejo; uniform vec4 luzP[${LUCES}]; uniform vec3 luzC[${LUCES}];
vec3 alCielo(vec3 d, float borroso) { return textureLod(cielo, d, borroso).rgb; }
const vec3 SOL = normalize(vec3(-.42, 1., -.38));
vec3 difusa(vec3 n) { return tono * (mix(vec3(.16, .15, .3), vec3(.62, .58, .72), n.y * .5 + .5) + vec3(1.25, 1.08, .86) * max(dot(n, SOL), 0.)); }
vec3 lucesEn(vec3 p, vec3 n) { vec3 s = vec3(0.); for (int i = 0; i < ${LUCES}; i++) { vec3 d = luzP[i].xyz - p; float q = dot(d, d) * luzP[i].w; if (q < 1.) { float k = 1. - q; s += luzC[i] * k * k * (.35 + .65 * max(dot(n, normalize(d)), 0.)); } } return s; }
vec3 chispazo(vec3 p, vec3 r, float fino) { vec3 s = vec3(0.); for (int i = 0; i < ${LUCES}; i++) { vec3 d = luzP[i].xyz - p; s += luzC[i] * pow(max(dot(r, normalize(d)), 0.), fino); } return s; }
// las dos cosas de una pasada: lo que alumbran las ocho luces (k) y lo que brillan en lo pulido (s). exp2 en vez de pow: sale igual y cuesta menos
void ochoLuces(vec3 p, vec3 n, vec3 r, float fino, out vec3 k, out vec3 s) { k = s = vec3(0.); for (int i = 0; i < ${LUCES}; i++) { vec3 d = luzP[i].xyz - p; float q = dot(d, d), e = max(1. - q * luzP[i].w, 0.); d *= inversesqrt(q); k += luzC[i] * (e * e * (.35 + .65 * max(dot(n, d), 0.))); s += luzC[i] * exp2(fino * 1.4427 * (dot(r, d) - 1.)); } }`
const SALE = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n'
const INST = `mat4 M = modelMatrix;
#ifdef USE_INSTANCING
 M = modelMatrix * instanceMatrix;
#endif
vec4 w = M * vec4(position, 1.);`

// Todo lo que tiene bulto. Con atlas, los dibujos (uv < 0: sin dibujo)
export const bulto = (extra = {}, o = {}) => new ShaderMaterial({
  side: DoubleSide, ...o,
  uniforms: { ...comun, atlas: { value: null }, brilla: { value: 0 }, ...extra },
  vertexShader: `attribute vec3 tinte, acabado; varying vec3 vN, vP, vC, vK; varying vec2 vU;
void main() { ${INST} vP = w.xyz; vN = normalize(mat3(M) * normal); vC = tinte; vK = acabado;
#ifdef USE_INSTANCING_COLOR
 vC *= instanceColor;
#endif
 vU = uv; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: `varying vec3 vN, vP, vC, vK; varying vec2 vU; uniform sampler2D atlas; uniform float brilla; ${BASE}
void main() {
  vec3 n = normalize(vN), v = normalize(cameraPosition - vP), a = vC; if (dot(n, v) < 0. && !gl_FrontFacing) n = -n;
  if (vU.x >= 0.) { vec4 t = texture2D(atlas, vU); if (t.a < .35) discard; a *= t.rgb; }
  if (enEspejo > .5) { gl_FragColor = vec4(a * ((difusa(n) + lucesEn(vP, n)) * (1. - .5 * vK.x) + vK.z * (1. + brilla)), 1.); ${SALE} return; } // lo que se refleja en el suelo se ve tan flojo que sobra con esto
  vec3 r = reflect(-v, n), k, s; float f = 1. - max(dot(n, v), 0.); f = f * f * f * f * f * (1. - vK.y * .8);
  ochoLuces(vP, n, r, mix(70., 8., vK.y), k, s);
  vec3 c = a * (1. - vK.x) * (difusa(n) + k);
  vec3 e = alCielo(r, vK.y * 6.5) * (1.1 - .4 * vK.y) * tono + s * .8;
  c += e * mix(vec3(.045 + .9 * f), a * (.95 + .35 * f), vK.x) + a * (vK.z * (1. + brilla));
  gl_FragColor = vec4(c, 1.); ${SALE} }`,
})

// El suelo: dibujo impreso bajo barniz, con el río moviéndose y el reflejo de lo que tiene encima
export const sueloMat = (mapa, extra = {}) => new ShaderMaterial({
  side: DoubleSide,
  uniforms: { ...comun, mapa: { value: mapa }, espejo: { value: null }, pantalla: { value: new Vector4(1, 1, 0, 0) }, refleja: { value: 0 }, rio: { value: 0 }, ...extra },
  vertexShader: `varying vec3 vP; varying vec2 vU; void main() { vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vU = uv; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: `varying vec3 vP; varying vec2 vU; uniform sampler2D mapa, espejo; uniform float reloj, refleja, rio; uniform vec4 pantalla; ${BASE}
void main() {
  vec2 u = vU; float agua = rio * smoothstep(446., 470., vP.z) * step(vP.x, 167.), ola = 0.;
  if (agua > 0.) { float z = vP.z * .16; ola = sin(z * 1.5 + reloj * 1.7 + sin(vP.x * .05 + reloj) * 1.6) * .65 + sin(z * 3.3 - reloj * 2.3 + vP.x * .07) * .35; u.x += ola * agua * .0066; u.y += sin(vP.x * .08 + reloj * 1.3) * agua * .0016; }
  vec3 a = texture2D(mapa, u).rgb, n = vec3(0., 1., 0.), v = normalize(cameraPosition - vP);
  if (agua > 0.) { float g = pow(max(0., sin(vP.x * .11 + ola * 2.2 + reloj * .7) * sin(vP.z * .33 - reloj * 1.5 + ola)), 9.); a += agua * g * vec3(.5, .42, .2) * (.35 + a * 3.); }
  vec3 r = reflect(-v, vec3(ola * .05 * agua, 1., 0.)), k, s; ochoLuces(vP, n, r, 240., k, s);
  vec3 c = a * (tono * 1.32 + k * 1.25) + s * .25;
  float f = 1. - max(v.y, 0.); f = .05 + .7 * f * f * f * f;
  if (refleja > 0.) { vec3 e = texture2D(espejo, gl_FragCoord.xy * pantalla.xy + vec2(ola * agua * .006, 0.)).rgb; c += e * refleja * (f + .1); } else c += alCielo(r, 3.) * f * .5;
  gl_FragColor = vec4(c, 1.); ${SALE} }`,
})

// La bola: cromo, que por debajo refleja el dibujo del suelo de verdad, o pintada con uno de los dibujos de ../bolas.js
export const bolaMat = (a, b) => new ShaderMaterial({
  transparent: true, // tapa del todo, pero así se pinta después de los resplandores y no le quitan el color
  uniforms: { ...comun, mapaA: { value: a }, mapaB: { value: b }, alto: { value: 0 }, arriba: { value: 0 }, calor: { value: new Vector3() }, tA: { value: new Color('#fff') }, tB: { value: new Color('#fff') }, dib: { value: -1 }, propia: { value: 0 } },
  vertexShader: `varying vec3 vN, vP, vL; void main() { vL = position; vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: `varying vec3 vN, vP, vL; uniform sampler2D mapaA, mapaB; uniform float alto, arriba, dib, propia; uniform vec3 calor, tA, tB; ${BASE}
float pinta(vec3 q) {
  if (dib < .5) return 0.;
  if (dib < 1.5) return 1. - smoothstep(.07, .13, abs(q.z - 2.4 * q.x * q.y));
  if (dib < 2.5) { vec3 a = abs(q); return smoothstep(.925, .945, max(dot(a, vec3(0., .5257, .8507)), max(dot(a, vec3(.5257, .8507, 0.)), dot(a, vec3(.8507, 0., .5257))))); }
  vec2 g = vec2(atan(q.z, q.x) * 1.27324, q.y * 2.8), e = abs(fract(vec2(g.x + g.y, g.x - g.y)) - .5); return smoothstep(.42, .48, max(e.x, e.y));
}
void main() {
  vec3 n = normalize(vN), v = normalize(cameraPosition - vP), r = reflect(-v, n), c; float cerca = max(0., -n.y);
  if (dib > -.5) { // pintada: con luz propia, para que no se pierda ni con la mesa a oscuras, y un cerco oscuro que la separa del suelo
    vec3 a = mix(tA, tB, pinta(normalize(vL))); float nv = max(dot(n, v), 0.), f = pow(1. - nv, 4.);
    c = a * (propia * (.62 + .5 * n.y) + (1. - propia) * (difusa(n) * .8 + lucesEn(vP, n) * .5)) * mix(.3, 1., smoothstep(.08, .46, nv));
    c += alCielo(r, 2.5) * tono * (.05 + .35 * f) + calor * .6 + vec3(1.6) * pow(max(dot(n, normalize(vec3(-.28, 1., .42))), 0.), 60.);
    gl_FragColor = vec4(c, 1.); ${SALE} return;
  }
  vec3 arr = alCielo(r, 1.) * 1.3 * tono;
  if (r.y < .02) {
    float t = (vP.y - alto) / max(.02, -r.y); vec2 q = vP.xz + r.xz * t, u; vec3 s;
    if (arriba > .5) { u = vec2((q.x + 226.) / 452., (q.y + 600.) / 612.); s = texture2D(mapaB, vec2(u.x, 1. - u.y)).rgb; } else { u = vec2((q.x + 226.) / 452., (q.y - 12.) / 778.); s = texture2D(mapaA, vec2(u.x, 1. - u.y)).rgb; }
    s = s * (1.1 * tono + lucesEn(vec3(q.x, alto, q.y), vec3(0., 1., 0.)));
    c = mix(s, alCielo(vec3(r.x, .05, r.z), 2.) * .6, smoothstep(60., 420., t)) * mix(1., .2, smoothstep(.35, 1., cerca)); c = mix(c, arr, smoothstep(-.05, .02, r.y));
  } else c = arr;
  // cromo: plata arriba, casi negro hacia el borde de abajo, y el brillo del foco
  float ar = n.y * .5 + .5, nv = max(dot(n, v), 0.); c = c * .75 * vec3(.94, .97, 1.) + vec3(.5, .54, .62) * tono * smoothstep(.45, 1., ar) * .55;
  c *= mix(.35, 1., smoothstep(.0, .5, nv)); c += chispazo(vP, r, 42.) * 1.1 + calor;
  c += vec3(3.) * pow(max(dot(n, normalize(vec3(-.28, 1., .42))), 0.), 46.);
  gl_FragColor = vec4(c, 1.); ${SALE} }`,
})

// Luces del tablero (letras, flechas, caras): apagadas se adivinan; encendidas, deslumbran
export const luzMat = () => new ShaderMaterial({
  transparent: true, depthWrite: false, side: DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  uniforms: { ...comun, atlas: { value: null } },
  vertexShader: `attribute vec4 trozo; attribute vec4 color; varying vec2 vU; varying vec4 vC; varying vec3 vP; void main() { vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.); vP = w.xyz; vU = mix(trozo.xy, trozo.zw, uv); vC = color; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: `varying vec2 vU; varying vec4 vC; varying vec3 vP; uniform sampler2D atlas; ${BASE}
void main() { vec4 t = texture2D(atlas, vU); if (t.a < .02) discard; float on = vC.a; vec3 a = t.rgb * vC.rgb, c = a * (tono * .34 + lucesEn(vP, vec3(0., 1., 0.)) * .5) * (1. - min(1., on)) + a * on * 1.9 + t.rgb * t.rgb * vC.rgb * max(0., on - .6) * .8; gl_FragColor = vec4(c, t.a); ${SALE} }`,
})

// Resplandores: siempre de cara a la cámara y sumando luz
export const brilloMat = () => new ShaderMaterial({
  transparent: true, depthWrite: false, blending: AdditiveBlending,
  uniforms: {},
  vertexShader: `attribute vec4 sitio; attribute vec4 color; varying vec2 vU; varying vec4 vC; void main() { vU = position.xy * 2.; vC = color; vec4 p = viewMatrix * vec4(sitio.xyz, 1.); p.xy += position.xy * sitio.w * 2.; p.z += min(sitio.w * .5, 14.); gl_Position = projectionMatrix * p; }`,
  fragmentShader: `varying vec2 vU; varying vec4 vC; void main() { float d = length(vU); if (d > 1.) discard; float k = 1. - d, a = k * k * (.45 + .9 * k * k) + smoothstep(.16, .0, d) * vC.a; gl_FragColor = vec4(vC.rgb * a, 1.); \n#include <colorspace_fragment>\n }`,
})
