// Todo lo que salta, humea, brilla o se rompe en el asalto: nubes, trozos, estelas, manchas, aros, bolas de nieve y lo que cae al suelo.
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, Color, CustomBlending, DynamicDrawUsage, Euler, InstancedBufferAttribute, InstancedBufferGeometry, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, OneFactor, OneMinusSrcAlphaFactor,
  PlaneGeometry, Points, PointsMaterial, Quaternion, RingGeometry, ShaderMaterial, Vector3,
} from 'three'
import { azar, clamp, contorno, lerp, Lote, NIEBLA, pieza, textura, toon } from './piezas'
import { circ, ell } from '../cuartelArt'

const TAU = Math.PI * 2, M = new Matrix4(), Q = new Quaternion(), E = new Euler(), V = new Vector3(), U = new Vector3(), Z = new Vector3(0, 0, 1), C = new Color()
export const CARTON = ['#dcab6e', '#ecc48e', '#b98449', '#fff3d6'], FIESTA = ['#ff5a6e', '#ffe066', '#7dffb0', '#7fd3ff', '#ffffff', '#e08aff'], NIEVE = ['#ffffff', '#e6eeff', '#cdd8fb']
const lin = (c) => { C.set(c); return [C.r, C.g, C.b] }

export function creaEfectos(esc, m, movil) {
  // ---------- nubes: láminas que miran a la cámara ----------
  // dibujos: 0 nube de tebeo · 1 brillo · 2 chispa · 3 pegote
  const at = textura(512, 128, (g) => {
    circ(g, 64, 64, 58, '#c9c9d8'); circ(g, 62, 58, 53, '#f1f1f8'); circ(g, 58, 52, 42, '#ffffff')
    const q = g.createRadialGradient(192, 64, 2, 192, 64, 62); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.3, 'rgba(255,255,255,.55)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(128, 0, 128, 128)
    g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU, r = i % 2 ? 9 : i % 4 ? 34 : 62; g.lineTo(320 + Math.cos(a) * r, 64 + Math.sin(a) * r) } g.fill()
    g.beginPath(); for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU, r = i % 2 ? 30 + azar(i) * 9 : 44 + azar(i) * 17; g.lineTo(448 + Math.cos(a) * r, 64 + Math.sin(a) * r) } g.closePath(); g.fill(); for (let i = 0; i < 9; i++) { const a = azar(i + 40) * TAU, d = 48 + azar(i + 50) * 12; ell(g, 448 + Math.cos(a) * d, 64 + Math.sin(a) * d, 3 + azar(i) * 4, 3 + azar(i) * 4, '#fff') }
  }); at.generateMipmaps = false; at.minFilter = 1006
  const NN = movil ? 170 : 260, g = new InstancedBufferGeometry(), pl = new PlaneGeometry(1, 1); g.index = pl.index; g.setAttribute('position', pl.attributes.position); g.setAttribute('uv', pl.attributes.uv); const ip = new InstancedBufferAttribute(new Float32Array(NN * 3), 3), id = new InstancedBufferAttribute(new Float32Array(NN * 4), 4), ic = new InstancedBufferAttribute(new Float32Array(NN * 4), 4); for (const a of [ip, id, ic]) a.setUsage(DynamicDrawUsage); g.setAttribute('ip', ip); g.setAttribute('idt', id); g.setAttribute('ic', ic)
  const nm = new Mesh(g, new ShaderMaterial({
    transparent: true, depthWrite: false, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, uniforms: { ...NIEBLA, t: { value: at } },
    vertexShader: 'attribute vec3 ip; attribute vec4 idt, ic; varying vec2 vu; varying vec4 vc; varying float va, d; void main() { float c = cos(idt.y), s = sin(idt.y); vec4 p = modelViewMatrix * vec4(ip, 1.0); p.xy += mat2(c, s, -s, c) * position.xy * idt.x; vu = vec2((uv.x + idt.z) / 4.0, uv.y); vc = ic; va = idt.w; d = -p.z; gl_Position = projectionMatrix * p; }',
    fragmentShader: 'uniform sampler2D t; uniform vec3 fogColor; uniform float fogNear, fogFar; varying vec2 vu; varying vec4 vc; varying float va, d; void main() { vec4 q = texture2D(t, vu); float a = q.a * vc.a; if (a < 0.01) discard; vec3 c = q.rgb * vc.rgb; gl_FragColor = vec4(c, a);\n#include <colorspace_fragment>\n float f = smoothstep(fogNear, fogFar, d); gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, f * (1.0 - va)); gl_FragColor.rgb *= a * (1.0 - va * f * 0.7); gl_FragColor.a = a * (1.0 - va); }',
  })); nm.frustumCulled = false; nm.renderOrder = 5; esc.add(nm)
  const nubes = []
  function nube(x, y, z, { n = 1, c = '#fff', v = 0, vy = 0, s = 0.4, s1 = s * 0.3, T = 0.5, g: gr = 0, d = 0, f = 0, add = 0, a = 1, dir, abre = 0, roz = 2.2, az = 0.35 } = {}) { // d: dispersión al nacer; dir: hacia dónde sale; abre: apertura
    const co = (Array.isArray(c) ? c : [c]).map((q) => (typeof q === 'string' ? lin(q) : q)); for (let i = 0; i < n; i++) {
      if (nubes.length >= NN) nubes.shift(); let ax = Math.random() - 0.5, ay = Math.random() - 0.5, azz = Math.random() - 0.5; const l = Math.hypot(ax, ay, azz) || 1; ax /= l; ay /= l; azz /= l; const w = v * (0.35 + Math.random() * 0.65), k = 1 + (Math.random() - 0.5) * az * 2
      nubes.push({ x: x + ax * d, y: y + ay * d, z: z + azz * d, vx: dir ? (dir[0] + ax * abre) * w : ax * w, vy: (dir ? (dir[1] + ay * abre) * w : ay * w) + vy, vz: dir ? (dir[2] + azz * abre) * w : azz * w, t: 0, T: T * (0.7 + Math.random() * 0.6), s0: s * k, s1: s1 * k, r: Math.random() * TAU, vr: (Math.random() - 0.5) * 3, f, c: co[i % co.length], add, a, gr, roz })
    }
  }

  // ---------- trozos: cartón, confeti, papelillos ----------
  const gt = pieza(); gt.caja(0.26, 0.19, 0.022, '#ffffff', { t: 1, b: 0 }); const gp = pieza(); gp.tubo(0.03, 0.03, 0.05, '#fffdf4', { rz: 1.57, g: 6 }); for (const d of [-1, 1]) gp.tubo(0.012, 0.045, 0.05, '#ffe9ec', { x: d * 0.05, rz: d * 1.57, g: 6 }) // papelillo de polvorón
  const mPieza = toon({ side: 2, borde: 0.1 }), lT = new Lote(esc, gt.fin(), mPieza, movil ? 110 : 170), lP = new Lote(esc, gp.fin(), mPieza, 30), trozos = [], papeles = []
  function trozo(x, y, z, n, cols = CARTON, f = 1, dir = null) { for (let i = 0; i < n; i++) { if (trozos.length >= lT.max) trozos.shift(); const a = Math.random() * TAU, v = (1 + Math.random() * 3.2) * f; trozos.push({ x: x + (Math.random() - 0.5) * 0.5, y: y + (Math.random() - 0.5) * 0.5, z: z + (Math.random() - 0.5) * 0.5, vx: Math.cos(a) * v + (dir ? dir[0] * 3.4 * f : 0), vy: (1.6 + Math.random() * 3.6) * f, vz: Math.sin(a) * v + (dir ? dir[2] * 3.4 * f : 0), r: Math.random() * 6, vr: 4 + Math.random() * 12, s: 0.45 + Math.random() * 0.95, t: 0, T: 1.2 + Math.random() * 1.1, c: new Color(cols[i % cols.length]), e: [Math.random(), Math.random(), Math.random()] }) } }
  function papel(x, y, z, vx, vy, vz) { if (papeles.length >= 30) papeles.shift(); papeles.push({ x, y, z, vx, vy, vz, r: Math.random() * 6, vr: 14, t: 0, T: 2.4, s: 0.44 }) }
  const fisica = (l, dt, lote, frena) => { for (let i = l.length - 1; i >= 0; i--) { const o = l[i]; o.t += dt; if (o.t > o.T) { l.splice(i, 1); continue } o.vy -= 10.5 * dt; if (frena) { o.vx *= 1 - dt * 0.8; o.vz *= 1 - dt * 0.8 } o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; o.r += o.vr * dt; if (o.y < 0.03 && (!m.aire || (o.y > -0.7 && m.sobre(o.x, o.z)))) { o.y = 0.03; o.vy = Math.abs(o.vy) > 1.2 ? Math.abs(o.vy) * 0.34 : 0; o.vx *= 0.6; o.vz *= 0.6; o.vr *= 0.5 } const s = o.s * Math.min(1, (o.T - o.t) * 3); E.set(o.r, o.r * 0.7, o.r * 0.4); lote.mete(M.compose(V.set(o.x, o.y, o.z), Q.setFromEuler(E), U.setScalar(s)), o.c) } lote.fin() }

  // ---------- estelas: lo que dispara Mario ----------
  const gl = new MeshBasicMaterial({ color: '#fff', transparent: true, blending: AdditiveBlending, depthWrite: false, fog: false }), ga = pieza(); ga.tubo(0.5, 0.06, 1, '#ffffff', { rx: Math.PI / 2, y: 0, g: 6, hueco: 1 }); const gEst = ga.fin(), lE = new InstancedMesh(gEst, gl, 40); lE.frustumCulled = false; lE.setColorAt(0, C.set('#fff')); esc.add(lE); lE.count = 0
  const est = [], gPol = pieza(); gPol.tubo(0.055, 0.055, 0.07, '#f7e8c8', { rx: Math.PI / 2, t: 1, g: 9, c2: '#d9b98a' }); const lPol = new Lote(esc, gPol.fin(), mPieza, 40)
  function estela(x0, y0, z0, x1, y1, z1, { c = '#ffdf9a', w = 0.05, v = 95, bola = '#f7e8c8', largo = 1.7 } = {}) { const l = Math.hypot(x1 - x0, y1 - y0, z1 - z0) || 1; if (est.length > 36) est.shift(); est.push({ x: x0, y: y0, z: z0, dx: (x1 - x0) / l, dy: (y1 - y0) / l, dz: (z1 - z0) / l, l, v, d: 0, w, largo, c: new Color(c), bola: bola && new Color(bola) }) }

  // ---------- manchas en cajas, paredes y suelo ----------
  const gm = new PlaneGeometry(1, 1), u = gm.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, 0.75 + u.getX(i) * 0.25); const lM = new InstancedMesh(gm, new MeshBasicMaterial({ map: at, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, opacity: 0.92 }), 56), manchas = []; lM.frustumCulled = false; lM.setColorAt(0, C.set('#fff')); lM.count = 56; for (let i = 0; i < 56; i++) lM.setMatrixAt(i, M.makeScale(0, 0, 0)); esc.add(lM); let km = 0
  function mancha(x, y, z, n, s = 0.3, c = '#fff3d6', celda = -1) { const i = km++ % 56; manchas[i] = celda; Q.setFromUnitVectors(Z, V.set(...n)); Q.multiply(new Quaternion().setFromAxisAngle(Z, Math.random() * TAU)); lM.setMatrixAt(i, M.compose(V.set(x + n[0] * 0.03, y + n[1] * 0.02, z + n[2] * 0.03), Q, U.setScalar(s * (0.8 + Math.random() * 0.5)))); lM.setColorAt(i, C.set(c)); lM.instanceMatrix.needsUpdate = lM.instanceColor.needsUpdate = true }
  function limpia(celda) { for (let i = 0; i < 56; i++) if (manchas[i] === celda) { manchas[i] = -1; lM.setMatrixAt(i, M.makeScale(0, 0, 0)); lM.instanceMatrix.needsUpdate = true } }

  // ---------- aros de onda ----------
  const gA = new RingGeometry(0.82, 1, 40), aros = Array.from({ length: 6 }, () => { const o = new Mesh(gA, new MeshBasicMaterial({ transparent: true, depthWrite: false, side: 2, blending: AdditiveBlending, fog: false })); o.visible = false; o.rotation.x = -Math.PI / 2; esc.add(o); return { o, t: 9, T: 1, R: 1 } }); let ka = 0
  function aro(x, y, z, R, T = 0.5, c = '#fff', plano = true) { const a = aros[ka++ % 6]; a.o.position.set(x, y, z); a.o.material.color.set(c); a.t = 0; a.T = T; a.R = R; a.plano = plano; a.o.rotation.x = plano ? -Math.PI / 2 : 0; a.o.visible = true; return a }

  // ---------- nieve que cae y polvo en el aire ----------
  const NC = movil ? 200 : 320, pn = new Float32Array(NC * 3); for (let i = 0; i < NC; i++) { pn[i * 3] = (azar(i) - 0.5) * 24; pn[i * 3 + 1] = azar(i + 400) * 9; pn[i * 3 + 2] = (azar(i + 800) - 0.5) * 24 } const gn = new BufferGeometry(); gn.setAttribute('position', new BufferAttribute(pn, 3)); const copos = new Points(gn, new PointsMaterial({ map: textura(32, 32, (g2) => circ(g2, 16, 16, 14, '#fff')), color: '#fff', size: 0.085, transparent: true, depthWrite: false, opacity: 0.9 })); copos.frustumCulled = false; esc.add(copos)

  // ---------- bolas de nieve de los elfos ----------
  const gb = pieza(); gb.bola(0.5, '#ffffff', { t: 1, g: 12, h: 9, c2: '#b9c9f5' }); gb.bola(0.2, '#ffffff', { x: 0.3, y: 0.25, z: 0.2, g: 6, h: 5 }); const lB = new Lote(esc, gb.fin(), mPieza, 60, { borde: contorno(0.8) })
  // sombras redondas de todo lo que se mueve
  const lS = new InstancedMesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ map: textura(64, 64, (g2) => { const q = g2.createRadialGradient(32, 32, 4, 32, 32, 31); q.addColorStop(0, 'rgba(24,10,50,.62)'); q.addColorStop(0.6, 'rgba(24,10,50,.42)'); q.addColorStop(1, 'rgba(24,10,50,0)'); g2.fillStyle = q; g2.fillRect(0, 0, 64, 64) }), transparent: true, depthWrite: false }), 80); lS.frustumCulled = false; lS.renderOrder = 1; esc.add(lS); let ns = 0; const QS = new Quaternion().setFromEuler(new Euler(-Math.PI / 2, 0, 0))

  return {
    nube, trozo, papel, estela, mancha, limpia, aro, nubes, trozos,
    bola(x, y, z, r, giro = 0, c) { E.set(giro, giro * 0.6, 0); lB.mete(M.compose(V.set(x, y, z), Q.setFromEuler(E), U.setScalar(r * 2)), c) },
    sombra(x, z, w, y = 0.022, d = w) { if (ns < 80 && (!m.aire || m.sobre(x, z))) lS.setMatrixAt(ns++, M.compose(V.set(x, y, z), QS, U.set(w, d, 1))) },
    explosion(x, y, z, R = 3, cols = ['#ffe066', '#ff9a3c', '#ff5a6e'], fiesta = true) {
      nube(x, y, z, { n: 1, c: '#fff6d8', s: R * 2.2, s1: R * 2.9, T: 0.14, f: 1, add: 1, az: 0 }); nube(x, y, z, { n: 13, c: cols, v: R * 2.7, s: R * 0.42, s1: R * 0.12, T: 0.42, d: 0.3, roz: 3.4 }); nube(x, y + 0.2, z, { n: 9, c: ['#fff', '#e8e2f0', '#cfc6dc'], v: R * 1.7, vy: 0.8, s: R * 0.3, s1: R * 0.5, T: 0.75, d: 0.4, a: 0.85, roz: 3 }); nube(x, y, z, { n: 12, c: ['#fff', '#ffe066'], v: R * 5, s: 0.42, s1: 0.05, T: 0.4, f: 2, add: 1, roz: 1.6 })
      trozo(x, y, z, movil ? 16 : 24, fiesta ? FIESTA : CARTON, 0.9 + R * 0.24); aro(x, 0.08, z, R * 1.15, 0.38, cols[0]); mancha(x, 0.012, z, [0, 1, 0], R * 0.9, m.aire ? '#7d6a9c' : '#4a2a4a')
    },
    pinta(dt, t, cam, fuera) {
      let n = 0; for (let i = nubes.length - 1; i >= 0; i--) { const o = nubes[i]; o.t += dt; if (o.t >= o.T) { nubes.splice(i, 1); continue } const fr = Math.max(0, 1 - o.roz * dt); o.vx *= fr; o.vy = o.vy * fr - o.gr * dt; o.vz *= fr; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; if (o.y < 0.02 && o.gr && !(m.aire && !m.sobre(o.x, o.z))) { o.y = 0.02; o.vy *= -0.3 } o.r += o.vr * dt }
      for (const o of nubes) { const q = o.t / o.T, s = lerp(o.s0, o.s1, o.s1 > o.s0 ? 1 - (1 - q) ** 2 : q * q); ip.setXYZ(n, o.x, o.y, o.z); id.setXYZW(n, s, o.r, o.f, o.add); ic.setXYZW(n, o.c[0], o.c[1], o.c[2], o.a * (o.s1 >= o.s0 ? 1 - q : Math.min(1, (1 - q) * 3))); n++ } g.instanceCount = n; for (const a of [ip, id, ic]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true } nm.visible = n > 0
      fisica(trozos, dt, lT, 1); fisica(papeles, dt, lP)
      let k = 0; for (let i = est.length - 1; i >= 0; i--) { const o = est[i]; o.d += o.v * dt; if (o.d - o.largo > o.l) { est.splice(i, 1); continue } const b = Math.min(o.d, o.l), a = Math.max(0, o.d - o.largo), L = b - a; if (L <= 0) continue; V.set(o.dx, o.dy, o.dz); Q.setFromUnitVectors(Z, V); const p = (a + b) / 2; lE.setMatrixAt(k, M.compose(V.set(o.x + o.dx * p, o.y + o.dy * p, o.z + o.dz * p), Q, U.set(o.w * 2, o.w * 2, L))); lE.setColorAt(k++, o.c); if (o.bola && o.d < o.l) lPol.mete(M.compose(V.set(o.x + o.dx * b, o.y + o.dy * b, o.z + o.dz * b), Q, U.setScalar(1.5)), o.bola) } lE.count = k; lE.visible = k > 0; if (k) { lE.instanceMatrix.needsUpdate = true; lE.instanceColor.needsUpdate = true } lPol.fin(); lB.fin()
      for (const a of aros) if (a.o.visible) { a.t += dt; const q = a.t / a.T; if (q >= 1) { a.o.visible = false; continue } const s = a.R * (1 - (1 - q) ** 3); a.o.scale.set(s, s, 1); a.o.material.opacity = (1 - q) * 0.9; if (!a.plano) a.o.quaternion.copy(cam.quaternion) }
      copos.visible = true; copos.material.opacity = fuera ? 0.95 : 0.32; copos.material.size = fuera ? 0.085 : 0.03; const p = gn.attributes.position, vy = fuera ? 1 : 0.08; for (let i = 0; i < NC; i++) { let x = p.getX(i) + Math.sin(t * 0.7 + i) * dt * 0.3, y = p.getY(i) - dt * vy * (0.8 + (i % 5) * 0.16), zz = p.getZ(i); const rx = x - cam.position.x, rz = zz - cam.position.z; if (y < 0) y += 9; if (rx > 12) x -= 24; else if (rx < -12) x += 24; if (rz > 12) zz -= 24; else if (rz < -12) zz += 24; p.setXYZ(i, x, y, zz) } p.needsUpdate = true
      lS.count = ns; lS.visible = ns > 0; lS.instanceMatrix.needsUpdate = true; ns = 0
    },
  }
}
void clamp
