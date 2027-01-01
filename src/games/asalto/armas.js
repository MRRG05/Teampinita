// Las armas de Mario en primera persona: modelos, manos y movimiento (balanceo, retroceso, recarga y cambio).
// Se pintan en su propia escena, encima de todo, para que no atraviesen las paredes.
import { DirectionalLight, Group, HemisphereLight, Mesh, PerspectiveCamera, PointLight, Scene } from 'three'
import { clamp, contorno, lerp, pieza, suave, toon } from './piezas'

const VERDE = '#5f8040', VERDE2 = '#40582a', NEGRO = '#3a3448', PIEL = '#f6cfac', MADERA = '#b0703c', ORO = '#ffcf3a', TAU = Math.PI * 2
// dano: por impacto · cada: segundos entre disparos · carga: cargador · recarga: segundos · abre: dispersión (grados) · patada: retroceso · reserva: munición total (null = infinita)
export const ARMAS = {
  estepa: { nombre: 'LA ESTEPEÑA', corto: 'Polvorones', dano: 1, cada: 0.118, carga: 30, recarga: 1.15, abre: 0.7, patada: 0.55, reserva: null, bola: '#f7e8c8', c: '#ffdf9a' },
  recorta: { nombre: 'LA RECORTÁ', corto: 'Peladillas', dano: 1, bolas: 9, cada: 0.72, carga: 6, recarga: 1.5, abre: 5.2, patada: 2.8, reserva: 24, max: 36, bola: '#ffd9ea', c: '#ffb0d0', empuja: 7 },
  uvas: { nombre: 'LA NOCHEVIEJA', corto: 'Uvas', dano: 0.85, cada: 0.062, carga: 120, recarga: 0, abre: 1.7, patada: 0.32, reserva: 0, max: 240, bola: '#b5e66a', c: '#c8ff8a' },
  roscon: { nombre: 'EL ROSCONAZO', corto: 'Roscones', dano: 9, cada: 0.95, carga: 1, recarga: 0.75, abre: 0, patada: 4, reserva: 5, max: 9, onda: 3.5, vuela: 24 },
}
export const ORDEN = ['estepa', 'recorta', 'uvas', 'roscon']

// ---------- modelos (el cañón hacia -z) ----------
let sinManos = false, remangado = false
function mano(p, x, y, z, d = 1, rx = 0) { // mano de capitán, con la manga de camuflaje
  if (sinManos) return
  p.bola(0.062, PIEL, { x, y, z, sx: 1.05, sy: 0.92, sz: 1.12, g: 12, h: 9, c2: '#e2ab84' }); for (let i = 0; i < 4; i++) p.bola(0.024, PIEL, { x: x - d * 0.046, y: y + 0.03 - i * 0.021, z: z - 0.022, sx: 1.4, g: 8, h: 6 }); p.bola(0.026, PIEL, { x: x + d * 0.02, y: y + 0.05, z: z - 0.03, sz: 1.7, g: 8, h: 6 })
  if (remangado) { // después del momento Rambo: brazos al aire y la cinta del regalo en la muñeca
    p.tubo(0.052, 0.1, 0.34, PIEL, { x: x + d * 0.05, y: y - 0.15, z: z + 0.13, rx: 0.75 + rx, rz: d * 0.2, g: 14, c2: '#dd9f78' }); p.bola(0.093, PIEL, { x: x + d * 0.068, y: y - 0.165, z: z + 0.15, sy: 1.5, rx: 0.75 + rx, rz: d * 0.2, g: 14, h: 10, c2: '#e2ab84' }); p.aro(0.056, 0.02, '#e0283f', { x: x + d * 0.018, y: y - 0.036, z: z + 0.036, rx: 0.75 + Math.PI / 2 + rx, g: 14, h: 6 }); p.bola(0.024, '#ff5468', { x: x + d * 0.05, y: y + 0.012, z: z + 0.072, g: 8, h: 6 }); for (const [a, b] of [[0.5, 0], [-0.1, 0.03]]) p.caja(0.024, 0.1, 0.006, '#b3172e', { x: x + d * (0.074 + b), y: y - 0.022, z: z + 0.1, rx: 0.5, rz: -d * (0.7 + a), b: 0 }); return
  }
  p.tubo(0.062, 0.098, 0.34, VERDE, { x: x + d * 0.05, y: y - 0.15, z: z + 0.13, rx: 0.75 + rx, rz: d * 0.2, g: 12, c2: VERDE2 }); p.aro(0.064, 0.017, VERDE2, { x: x + d * 0.018, y: y - 0.036, z: z + 0.036, rx: 0.75 + Math.PI / 2 + rx, g: 12, h: 6 }); for (const [a, b, c] of [[0.09, -0.12, 0.1], [0.02, -0.2, 0.2], [0.11, -0.2, 0.14]]) p.bola(0.034, VERDE2, { x: x + d * a, y: y + b, z: z + c, sz: 0.7, g: 7, h: 5 })
}
const MOD = {
  estepa(p) {
    p.caja(0.085, 0.105, 0.36, VERDE, { y: 0, z: -0.02, b: 0.016, c2: VERDE2 }); p.caja(0.06, 0.045, 0.3, '#7a9a52', { y: 0.068, z: -0.03, b: 0.01 }); p.tubo(0.03, 0.03, 0.4, NEGRO, { rx: Math.PI / 2, y: 0.018, z: -0.36, g: 12 }); p.tubo(0.052, 0.052, 0.2, VERDE, { rx: Math.PI / 2, y: 0.014, z: -0.27, g: 12, c2: VERDE2 }); for (let i = 0; i < 3; i++) p.tubo(0.0535, 0.0535, 0.014, i === 1 ? '#ffcf3a' : '#d6283b', { rx: Math.PI / 2, y: 0.014, z: -0.3 + i * 0.014, g: 12 })
    p.tubo(0.044, 0.05, 0.075, NEGRO, { rx: -Math.PI / 2, y: 0.018, z: -0.57, g: 12, hueco: 1 }); p.aro(0.045, 0.012, '#d6283b', { y: 0.018, z: -0.605, g: 14, h: 6 }); p.caja(0.012, 0.05, 0.012, ORO, { y: 0.09, z: -0.52, b: 0 }); p.aro(0.02, 0.006, NEGRO, { y: 0.112, z: 0.05, g: 10, h: 5 }); p.caja(0.05, 0.12, 0.06, MADERA, { y: -0.1, z: 0.08, rx: 0.3, b: 0.012 }); p.caja(0.06, 0.09, 0.2, MADERA, { y: -0.012, z: 0.24, b: 0.02 }) // lleva puesta la mira y la culata de madera
    p.tubo(0.1, 0.1, 0.075, '#c9b27e', { rz: Math.PI / 2, y: -0.09, z: -0.07, g: 16 }); p.tubo(0.08, 0.08, 0.085, '#8a1c2a', { rz: Math.PI / 2, y: -0.09, z: -0.07, g: 16 }); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; p.tubo(0.021, 0.021, 0.095, '#fff3d6', { rz: Math.PI / 2, y: -0.09 + Math.sin(a) * 0.052, z: -0.07 + Math.cos(a) * 0.052, g: 8 }) } // tambor de polvorones
    mano(p, 0, -0.1, 0.085, 1); mano(p, 0, -0.045, -0.27, -1, 0.1)
  },
  recorta(p) {
    for (const d of [-1, 1]) { p.tubo(0.034, 0.034, 0.5, '#5b6280', { rx: Math.PI / 2, x: d * 0.036, y: 0.03, z: -0.3, g: 12 }); p.tubo(0.041, 0.041, 0.03, ORO, { rx: Math.PI / 2, x: d * 0.036, y: 0.03, z: -0.545, g: 12 }); p.bola(0.029, '#1c1424', { x: d * 0.036, y: 0.03, z: -0.558, sz: 0.2, g: 8, h: 5 }) } p.caja(0.11, 0.1, 0.24, '#8a92b0', { y: 0.005, z: 0.02, b: 0.02, c2: '#5b6280' }); p.caja(0.12, 0.075, 0.2, MADERA, { y: -0.035, z: -0.27, b: 0.02, c2: '#8a5228' }); for (let i = 0; i < 4; i++) p.caja(0.124, 0.012, 0.014, '#7a4620', { y: -0.05, z: -0.34 + i * 0.045, b: 0 })
    p.caja(0.055, 0.13, 0.07, MADERA, { y: -0.1, z: 0.1, rx: 0.35, b: 0.014 }); p.caja(0.07, 0.1, 0.2, MADERA, { y: -0.02, z: 0.24, b: 0.02, c2: '#8a5228' }); for (let i = 0; i < 4; i++) { p.tubo(0.015, 0.015, 0.055, ['#ff9ed0', '#fff', '#9ad8ff', '#ffe066'][i], { x: 0.062, y: 0.02, z: -0.05 + i * 0.036, g: 8 }); p.tubo(0.016, 0.016, 0.014, ORO, { x: 0.062, y: -0.012, z: -0.05 + i * 0.036, g: 8 }) }
    p.caja(0.014, 0.024, 0.014, '#ff5a6e', { y: 0.078, z: -0.52, b: 0 }); mano(p, 0, -0.105, 0.1, 1); mano(p, 0, -0.085, -0.27, -1, 0.1)
  },
  uvas(p) { // la ametralladora: seis cañones y una canana de uvas colgando
    p.tubo(0.088, 0.088, 0.24, '#7d4fa0', { rx: Math.PI / 2, z: -0.05, g: 18, c2: '#4a2a62' }); for (const z of [-0.175, 0.07]) p.tubo(0.104, 0.104, 0.034, ORO, { rx: Math.PI / 2, z, g: 18, c2: '#c98a10' }); p.tubo(0.09, 0.09, 0.012, '#b48ad2', { rx: Math.PI / 2, z: -0.05, g: 18 }); p.caja(0.12, 0.12, 0.17, NEGRO, { z: 0.15, b: 0.025 }); for (let i = 0; i < 3; i++) p.caja(0.124, 0.014, 0.012, '#5b5474', { y: 0.02, z: 0.11 + i * 0.035, b: 0 }); p.caja(0.05, 0.12, 0.06, NEGRO, { y: -0.11, z: 0.16, rx: 0.3, b: 0.012 })
    for (const z of [-0.13, 0.045]) p.caja(0.026, 0.07, 0.03, NEGRO, { y: 0.115, z, b: 0.006 }); p.tubo(0.017, 0.017, 0.24, MADERA, { rx: Math.PI / 2, y: 0.152, z: -0.045, g: 10 })
    for (let i = 0; i < 10; i++) { const u = i / 9, x = -0.085 - 0.11 * Math.sin(u * 2), y = 0.02 + 0.045 * Math.sin(u * 3) - 0.36 * u * u, z = -0.05 - 0.02 * u; p.caja(0.02, 0.028, 0.075, ORO, { x, y, z, rz: 0.3 + u * 1.3, b: 0.004 }); for (const d of [-1, 0, 1]) p.bola(0.024, (i + d) % 3 ? '#8cc63e' : '#a8dc5c', { x, y, z: z + d * 0.036, g: 9, h: 7, c2: '#5f9a28' }) }
    for (const d of [-1, 1]) { p.bola(0.036, '#e0283f', { x: d * 0.038, y: 0.168, z: -0.14, sx: 1.15, sy: 0.74, sz: 0.55, rz: d * 0.45, g: 10, h: 7 }); p.caja(0.018, 0.08, 0.006, '#b3172e', { x: d * 0.026, y: 0.125, z: -0.155, rz: d * 0.5, b: 0 }) } p.bola(0.018, '#ff5468', { y: 0.166, z: -0.155, g: 9, h: 6 }) // el lazo: es un regalo
    mano(p, 0, -0.12, 0.16, 1); mano(p, -0.01, -0.1, -0.2, -1, 0.1)
  },
  roscon(p) {
    p.tubo(0.095, 0.095, 0.62, '#8a1c2a', { rx: Math.PI / 2, y: 0.03, z: -0.16, g: 18, hueco: 1, c2: '#5e101c' }); p.tubo(0.088, 0.088, 0.6, '#2a0a14', { rx: Math.PI / 2, y: 0.03, z: -0.16, g: 18 }); for (const z of [-0.45, -0.2, 0.1]) p.aro(0.098, 0.016, ORO, { y: 0.03, z, g: 18, h: 6 }); p.tubo(0.135, 0.1, 0.09, '#a52a3a', { rx: -Math.PI / 2, y: 0.03, z: -0.5, g: 18, hueco: 1 }); p.caja(0.05, 0.13, 0.06, MADERA, { y: -0.12, z: 0.06, rx: 0.25, b: 0.012 }); p.caja(0.045, 0.1, 0.05, MADERA, { y: -0.1, z: -0.24, b: 0.012 }); p.caja(0.02, 0.07, 0.05, NEGRO, { x: -0.1, y: 0.13, z: -0.1, b: 0.006 }); p.aro(0.024, 0.006, '#ff5a6e', { x: -0.1, y: 0.18, z: -0.1, g: 12, h: 5 }); mano(p, 0, -0.12, 0.07, 1); mano(p, 0, -0.1, -0.24, -1, 0.1)
  },
}
export const geoArma = (k) => { sinManos = true; const p = pieza(); MOD[k](p); if (k === 'roscon') rosconPieza(p, 1.18, { y: 0.03, z: -0.52 }); if (k === 'uvas') canonesPieza(p, -0.17); sinManos = false; return p.fin() } // para los expositores: el arma suelta
export function canonesPieza(p, z0 = 0) { for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; p.tubo(0.019, 0.019, 0.34, '#aab4d0', { rx: Math.PI / 2, x: Math.cos(a) * 0.05, y: Math.sin(a) * 0.05, z: z0 - 0.17, g: 8 }) } p.tubo(0.076, 0.076, 0.022, NEGRO, { rx: Math.PI / 2, z: z0 - 0.3, g: 14 }); p.tubo(0.076, 0.076, 0.022, NEGRO, { rx: Math.PI / 2, z: z0 - 0.08, g: 14 }) }
export function rosconPieza(p, s = 1, o = {}) { p.aro(0.085 * s, 0.044 * s, '#e8a048', { ...o, g: 18, h: 9, c2: '#b8702a' }); const C = ['#e0283f', '#4fd08a', '#fff6e0', '#ff9a3c', '#e0283f', '#4fd08a', '#fff6e0', '#ffcf3a']; C.forEach((c, i) => { const a = (i / 8) * TAU; p.bola(0.021 * s, c, { x: (o.x || 0) + Math.cos(a) * 0.085 * s, y: (o.y || 0) + Math.sin(a) * 0.085 * s, z: (o.z || 0) - 0.034 * s, sz: 0.7, g: 7, h: 5 }) }) }

export function creaArmas(W, H) {
  const esc = new Scene(), vert = H > W, cam = new PerspectiveCamera(vert ? 52 : 44, W / H, 0.02, 10), mat = toon({ lote: false, borde: 0.45 }), bor = contorno(0.24), hemi = new HemisphereLight('#fff3e4', '#8a78b0', 2), sol = new DirectionalLight('#ffe9c8', 2), fl = new PointLight('#ffcf7a', 0, 3, 1); sol.position.set(-2, 4, 3); fl.position.set(0, 0.1, -0.8); esc.add(hemi, sol, fl)
  const malla = (f, sin) => { const p = pieza(); f(p); const g = p.fin(), o = new Group(); o.add(new Mesh(g, mat)); if (!sin) o.add(new Mesh(g, bor)); return o }
  const raiz = new Group(); esc.add(raiz); const G = {}, GR = {}, dos = (f) => { const a = malla(f); remangado = true; const b = malla(f); remangado = false; return [a, b] } // cada cosa, con mangas y sin ellas
  for (const k in MOD) { [G[k], GR[k]] = dos(MOD[k]); G[k].visible = GR[k].visible = false; raiz.add(G[k], GR[k]) }
  const canones = malla((p) => canonesPieza(p)); canones.position.set(0, 0, -0.18); canones.scale.set(1.28, 1.28, 1.2); G.uvas.add(canones); const canonesR = canones.clone(); GR.uvas.add(canonesR)
  const rosc = malla((p) => rosconPieza(p, 1.18)); rosc.position.set(0, 0.03, -0.52); G.roscon.add(rosc); const roscR = rosc.clone(); GR.roscon.add(roscR)
  const [turron1, turronR] = dos((p) => { p.caja(0.13, 0.42, 0.06, '#e8c890', { y: 0.2, b: 0.012, c2: '#c99a5c' }); for (let i = 0; i < 16; i++) p.bola(0.021, i % 3 ? '#fff6e0' : '#9a5a2c', { x: ((i % 4) - 1.5) * 0.031, y: 0.05 + Math.floor(i / 4) * 0.1 + (i % 2) * 0.03, z: -0.03, sz: 0.5, sx: 1.3, g: 7, h: 5 }); p.caja(0.136, 0.12, 0.066, '#b3172e', { y: 0.02, b: 0.01 }); p.caja(0.138, 0.03, 0.068, ORO, { y: 0.05, b: 0 }); mano(p, 0, -0.04, 0.02, 1) }); turron1.visible = turronR.visible = false; esc.add(turron1, turronR)
  const [lanza1, lanzaR] = dos((p) => { mano(p, 0, 0, 0, -1); p.bola(0.066, '#ff9a2c', { y: 0.07, z: -0.05, sy: 0.86, g: 14, h: 10, c2: '#e87414' }); p.bola(0.02, '#3f8a3a', { x: 0.02, y: 0.135, z: -0.05, sx: 1.8, sy: 0.5, g: 8, h: 6 }) }); lanza1.visible = lanzaR.visible = false; esc.add(lanza1, lanzaR)
  const pata = malla((p) => { p.tubo(0.085, 0.13, 0.62, VERDE, { y: 0.02, z: 0.26, rx: 1.2, g: 14, c2: VERDE2 }); p.bola(0.095, VERDE2, { x: 0.02, y: 0.1, z: 0.1, sz: 0.5, g: 8, h: 6 }); p.tubo(0.1, 0.1, 0.17, '#4a3a34', { y: 0.12, z: -0.04, rx: 1.2, g: 14 }); p.bola(0.12, '#4a3a34', { y: 0.2, z: -0.13, sx: 0.9, sy: 1.7, sz: 0.85, g: 14, h: 10 }); p.caja(0.2, 0.42, 0.05, '#2a2028', { y: 0.21, z: -0.225, b: 0.015 }); for (let i = 0; i < 5; i++) p.caja(0.2, 0.03, 0.03, '#1a1218', { y: 0.05 + i * 0.08, z: -0.255, b: 0 }) }); pata.visible = false; esc.add(pata)
  const S = { arma: 'estepa', baja: 1, patada: 0, giro: 0, vg: 0, sx: 0, sy: 0, paso: 0, rec: 0, golpe: -9, tira: -9, fogo: 0, rambo: false }
  const BASE = vert ? { x: 0.148, y: -0.258, z: -0.64 } : { x: 0.24, y: -0.225, z: -0.62 }, k = vert ? 0.78 : 0.94, AJ = { estepa: [1, 0, 0], recorta: [0.96, 0.004, -0.004], uvas: vert ? [0.92, -0.004, -0.022] : [0.95, 0.0, -0.03], roscon: [0.92, 0.01, -0.012] }
  return {
    esc, cam, S, G, rosc, canones, hemi, sol,
    boca(out) { out[0] = BASE.x * 0.9; out[1] = BASE.y + 0.05; out[2] = -1.05; return out }, // de dónde salen las estelas, en coordenadas de cámara
    dispara(f) { S.patada = Math.min(1.6, S.patada + f); S.fogo = 1; S.vuelta = (Math.random() - 0.5) * 0.06 },
    pinta(dt, t, { vel = 0, gx = 0, gy = 0, arma, baja = 0, rec = 0, roscon = true, luz = 1, apagon = 0, lado = 0, golpe = -9, tira = -9, patea = -9 }) {
      if (arma !== S.arma) { S.baja = Math.min(1, S.baja + dt * 7); if (S.baja >= 1) S.arma = arma } else S.baja = lerp(S.baja, baja, Math.min(1, dt * 11)); for (const q in G) { G[q].visible = q === S.arma && !S.rambo; GR[q].visible = q === S.arma && S.rambo } const turron = S.rambo ? turronR : turron1, lanza = S.rambo ? lanzaR : lanza1
      S.sx += (clamp(-gx * 0.9, -0.09, 0.09) - S.sx) * Math.min(1, dt * 9); S.sy += (clamp(gy * 0.7, -0.06, 0.06) - S.sy) * Math.min(1, dt * 9); S.patada = Math.max(0, S.patada - dt * (5 + S.patada * 7)); S.paso += dt * vel * 1.9; S.fogo = Math.max(0, S.fogo - dt * 14); fl.intensity = S.fogo * 5
      const an = Math.min(1, vel / 4), bx = Math.sin(S.paso) * 0.017 * an, by = -Math.abs(Math.cos(S.paso)) * 0.015 * an + Math.sin(t * 1.7) * 0.0022, r = rec > 0 ? Math.sin(Math.min(1, rec) * Math.PI) : 0, m = t - golpe, g = m < 0.34 ? Math.sin((m / 0.34) * Math.PI) : 0, l = t - tira, tr = l < 0.5 ? Math.sin((l / 0.5) * Math.PI) : 0
      const [ak, ax, ay] = AJ[S.arma]; raiz.position.set(BASE.x + ax + bx + S.sx - g * 0.05 + tr * 0.03, BASE.y + ay + by + S.sy - S.baja * 0.36 - r * 0.13 - g * 0.26 - tr * 0.05, BASE.z + S.patada * 0.055); raiz.rotation.set(S.patada * 0.085 - r * 0.5 - S.baja * 0.7 - S.sy * 1.4, 0.055 + S.sx * 1.6 + r * 0.35, -0.03 + (S.vuelta || 0) * S.patada + lado * 0.05 + r * 0.55); raiz.scale.setScalar(k * ak)
      S.vg += ((S.gira ? 34 : 0) - S.vg) * Math.min(1, dt * 7); canonesR.rotation.z = canones.rotation.z += S.vg * dt; rosc.visible = roscR.visible = roscon
      turron.visible = m < 0.36; if (turron.visible) { const q = suave(clamp(m / 0.2, 0, 1)); turron.position.set(lerp(0.34, -0.2, q), lerp(0.06, -0.12, q) , -0.55); turron.rotation.set(-0.5 - q * 0.9, 0.2, lerp(-0.9, 1.35, q)) }
      lanza.visible = l < 0.42; if (lanza.visible) { const q = suave(clamp(l / 0.3, 0, 1)); lanza.position.set(lerp(-0.24, -0.1, q), lerp(-0.34, 0.02, Math.sin(q * 2.2)), lerp(-0.36, -0.62, q)); lanza.rotation.set(-q * 1.3 + 0.5, 0.2, 0.25) }
      const pa = t - patea; pata.visible = pa > 0 && pa < 0.66; if (pata.visible) { const q = pa < 0.3 ? suave(pa / 0.3) : 1 - suave((pa - 0.3) / 0.36) * 0.9; pata.position.set(0.05, lerp(-0.78, -0.2, q), lerp(-0.25, -0.86, q)); pata.rotation.set(lerp(-0.9, 0.12, q), 0, -0.08) }
      hemi.intensity = lerp(2 * luz, 0.75, apagon); sol.intensity = lerp(2, 0.4, apagon)
    },
  }
}
