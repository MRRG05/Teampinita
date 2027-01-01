// La entrada, «El tejado»: ??? sobre la Giralda, chasquea los dedos y apaga Sevilla. Se va volando en el émbolo con los regalos… y con Piñita colgando de la capucha.
import { Color, Group, PerspectiveCamera, Scene, Vector3 } from 'three'
import { creaMalo } from './figura'
import { creaEfectos } from './efectos'
import { becario } from './gente'
import { borde, LUZ, malla, obra } from './tinta'
import { cielo, giralda, LISO, LISO2, panorama, tejados } from './sevilla'
import { creaPina } from './pina'

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, q) => a + (b - a) * q, suave = (q) => q * q * (3 - 2 * q), az = (n) => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5; return v - Math.floor(v) }
export const gSaco = () => { const o = obra(); o.bola(0.85, '#b3243a', 0, 0, 0, { sy: 0.92, c2: '#5e0f22', g: 20, h: 14, f: (v) => { const k = 1 + Math.sin(Math.atan2(v.z, v.x) * 7) * 0.05 * (v.y > 0 ? 1 : 0.3); v.x *= k; v.z *= k } }).tubo(0.3, 0.42, 0.34, '#b3243a', 0, 0.86, 0, { g: 14 }).aro(0.34, 0.06, '#ffd45a', 0, 0.76, 0, { rx: Math.PI / 2, g: 18 }); [['#3ecf7a', -0.32, 1.02, 0.1, 0.4], ['#4f8ff0', 0.26, 1.1, -0.05, -0.3], ['#ffb02e', 0.02, 1.24, 0.12, 0.1]].forEach(([c, x, y, z, a]) => o.caja(0.44, 0.4, 0.4, c, x, y, z, { ry: a, rz: a }).caja(0.46, 0.42, 0.08, '#fff', x, y, z, { ry: a, rz: a }).caja(0.08, 0.42, 0.42, '#fff', x, y, z, { ry: a, rz: a })); return o.fin() }

export function entrada(K) {
  const { W, H, k, son } = K, esc = new Scene(), cam = new PerspectiveCamera(K.fov - 10, W / H, 0.1, 420), ci = cielo({ luna: [0.1, 0.34, -1], tam: 0.26, alto: '#0b0c2e', bajo: '#4a3a92', tinte: '#ff8a5c' }), fx = creaEfectos(esc, { nieve: 220, suelo: null }); esc.add(ci)
  const T = tejados(150, (i) => { const a = az(i) * 6.28, d = 15 + Math.sqrt(az(i + 50)) * 78, w = 5 + az(i + 9) * 4; return [Math.cos(a) * d, 8 + az(i + 3) * 7, Math.sin(a) * d, w, 16, w * 0.9] }), T0 = T.luces.count, p1 = panorama(125, 44), p2 = panorama(125, 44, '#1c1546', '#1c1546'), gi = giralda(); p2.visible = false; esc.add(T, p1, p2, gi)
  const F = creaMalo(), P = creaPina(), saco = malla(gSaco(), LISO2, borde(1, '#0b0614')), bec = becario('susto', { alto: 1.0 }), X = new Group(); X.add(F.R, saco, bec); esc.add(X, P.R); F.emb.position.set(0, 0.95, 0.5); saco.position.set(-1.25, 0.72, -0.5); saco.scale.setScalar(0.85); bec.position.set(-2.1, 0, -0.2); P.R.visible = false
  const AL = 45.35, S = { ev: {}, apa: 0 }, CP = new Vector3(), CL = new Vector3(), V = new Vector3(), C = new Color(); F.pose({ l: -0.05, c: -0.1, b1: [-0.1, 0.35, 0, -0.5], b2: [-0.1, 0.35, 0, -0.5], m1: 'garra', m2: 'garra' }); F.planta(); X.scale.setScalar(1.35); X.position.set(0, AL, 2.2)
  LUZ.uSol.value.set(-0.5, 0.6, 0.62).normalize(); LUZ.uNieD.value.set(40, 170, 0.75); LUZ.uRimK.value = 1.4; LUZ.uLinK.value.z = 0
  const luces = (q) => { LUZ.uSolC.value.set('#9a93ea').lerp(C.set('#3c3a86'), q); LUZ.uCielo.value.set('#302c74').lerp(C.set('#13123c'), q); LUZ.uSuelo.value.set('#5a2a4c').lerp(C.set('#140a24'), q); LUZ.uNieC.value.set('#4a3a92').lerp(C.set('#15123e'), q); T.luces.count = Math.round(T0 * clamp(1 - q * 1.15, 0, 1)); p1.visible = q < 0.6; p2.visible = q >= 0.6; ci.u.b.value.set('#4a3a92').lerp(C.set('#1a1650'), q) }
  const mira = (px, py, pz, lx, ly, lz, v, dt) => { const q = v ? 1 - Math.exp(-dt * v) : 1; CP.lerp(V.set(px, py, pz), q); CL.lerp(V.set(lx, ly, lz), q); cam.position.copy(CP); cam.lookAt(CL) }
  const ph = {
    nombre: null, dur: 20, esc, cam, salta: () => true, alSaltar() { ph.done = true }, bajo: 12, S,
    empieza() { K.musica('mangas', 0.75); son.bucle('viento', 0.5); luces(0) }, fin() { LUZ.uRimK.value = 1 },
    update(dt, t) {
      const ev = (a, f) => { if (t >= a && !S.ev[a]) { S.ev[a] = 1; f() } }, hab = K.hablando === 'malo' ? K.habla : 0; F.habla(hab); F.u.uAire.value.set(0.25 + Math.sin(t * 2) * 0.1, 0.3, -0.3)
      ev(0.9, () => K.di('e1')); ev(4.0, () => { K.di('e2'); F.ojos({ a: 1.35, ang: -0.45, w: 1.1 }) }); ev(8.1, () => F.pose({ l: -0.05, c: -0.05, b1: [-0.1, 0.35, 0, -0.5], b2: [-2.6, 0.35, 0, -0.35], m1: 'garra', m2: 'senala' }, 12)); ev(9.0, () => { son.toca('farol', { v: 1.2 }); son.toca('apagon', { v: 1 }); S.chas = t; K.flash(0.25) }); if (S.chas) luces(suave(clamp((t - S.chas) / 1.5, 0, 1)))
      ev(11.4, () => { S.vuela = t; F.pose({ l: 1.0, c: -0.7, b1: [-1.2, 0.1, -0.4, -0.7], b2: [-1.2, 0.1, 0.4, -0.7], m1: 'coge', m2: 'coge' }, 30); F.planta(); F.conEmbolo(true); F.emb.position.set(0, 0.55, 0.3); F.emb.scale.setScalar(1.5); F.emb.rotation.x = -1.05; P.R.visible = true; P.pose([-2.9, 0.15], [-2.9, 0.15], 30); son.toca('cohete', { v: 0.9 }); X.scale.setScalar(1) })
      if (t < 4) { const q = suave(clamp(t / 4, 0, 1)); mira(lerp(-9, -3.2, q), lerp(34, AL + 0.6, q), lerp(25, 13, q), 0, AL + lerp(-4, 2.2, q), 0, 0) } else if (t < 8.6) { const q = (t - 4) / 4.6; mira(lerp(-1.3, 0.5, q), AL + 3.0, lerp(8.4, 6.6, q), 0, AL + 3.0, 0, 0) } else if (t < 11.4) { const q = suave(clamp((t - 8.6) / 2.8, 0, 1)); mira(2.9, AL + 4.3, -5.6 + q * 0.6, -3, lerp(AL - 8, AL - 13, q), 60, 0) }
      if (S.vuela) { const a = t - S.vuela, loco = a > 4.7 ? clamp((a - 4.7) / 0.6, 0, 1) : 0, x = -30 + a * 9, y = 39 + Math.sin(a * 1.7) * 1.1 - Math.max(0, a - 6.6) ** 2 * 7; X.position.set(x, y, 14); X.rotation.set(0, Math.PI / 2, 0); X.rotateZ(Math.sin(a * 1.3) * 0.1 + loco * Math.sin(a * 13) * 0.35); X.rotateX(a > 6.6 ? (a - 6.6) * 0.9 : 0); saco.position.set(-0.1, 0.1, -2.1); bec.position.set(0, 0.15, -3.1); F.u.uTira.value.set(0, 0.25 + loco * 0.2, -0.75 - Math.sin(a * 6) * 0.12, 0.45); esc.updateMatrixWorld(); const g = F.cab.localToWorld(V.set(0, 0.95, -1.05)); P.R.position.set(g.x - 0.1, g.y - 0.95, g.z); P.R.rotation.set(0, 0.5 + Math.sin(a * 3) * 0.3, -0.5 + Math.sin(a * 5) * 0.2 + loco * Math.sin(a * 17) * 0.4); P.paso(dt, t, { aire: 1, corre: 0.6 }); const em = F.emb.localToWorld(new Vector3(0, 0, -0.35)); for (let i = 0; i < 2; i++) fx.nube(em.x, em.y, em.z, { c: ['#ffe066', '#ff9a3c', '#fff'], v: 7, dir: [-1, -0.1, 0], abre: 0.3, s: 0.55, s1: 0.1, T: 0.4, f: 1, add: 1 }); ev(11.9, () => K.di('e3')); ev(15.1, () => { K.di('e4'); F.ojos({ a: 1, red: 1 }) }); ev(16.1, () => { K.di('e5'); son.toca('tira', { v: 1 }); K.tiembla(3); F.ojos({ a: 1.3, ang: -0.5, w: 1.1 }) }); ev(18.0, () => { son.toca('silba', { v: 1 }); K.callaos() }); mira(x + 0.6, y + 0.9 + Math.max(0, a - 6.6) * 1.5, 22.5, x - 0.7, y + 1.25, 14, a < 0.05 ? 0 : 14, dt) }
      F.paso(dt, t); fx.paso(dt, t, cam); if (t > 19.3) ph.done = true
    },
    draw(g, t) { if (t > 1.0 && t < 3.9) { const q = clamp((t - 1) / 0.25, 0, 1), o = clamp((3.9 - t) * 3, 0, 1); g.save(); g.globalAlpha = q * o; g.translate(W / 2, H * 0.24); g.scale(1.3 - 0.3 * q, 1.3 - 0.3 * q); K.txt('LA VENGANZA DE', 0, -34 * k, K.cabe('LA VENGANZA DE', 34 * k), '#fff', '#12061e', 8); K.txt('???', 0, 26 * k, 92 * k, '#ff2a3a', '#0a0410', 12); g.restore() } },
  }
  void LISO; return ph
}
