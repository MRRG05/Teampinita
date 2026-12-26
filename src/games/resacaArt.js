// Dibujos de la misión de «Operación Resaca»: la guardia del becario (de frente, de lado y de espaldas), Mario visto desde
// arriba, la caja de cartón, el muñeco vigía, el dron de regalo y las armas en primera persona.
import { rr, circ, ell, poly, line } from './cuartelArt'

const TAU = Math.PI * 2, SKIN = '#f6cfac', SOMBRA = '#e3ab84', INK = '#2a1a24', CARTON = '#d3a066', CARTON2 = '#b98449', CARTON3 = '#ecc48e'
const box = (g, x, y, w, h, r, c) => { g.fillStyle = c; rr(g, x, y, w, h, Math.min(r, w / 2, h / 2)); g.fill() }
const word = (g, t, x, y, s, c, font = 'Lilita, system-ui') => { g.font = `900 ${s}px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = c; g.fillText(t, x, y) }
const vert = (g, y0, y1, st) => { const l = g.createLinearGradient(0, y0, 0, y1); st.forEach(([o, c]) => l.addColorStop(o, c)); return l }
const horiz = (g, x0, x1, st) => { const l = g.createLinearGradient(x0, 0, x1, 0); st.forEach(([o, c]) => l.addColorStop(o, c)); return l }

// ---------- la guardia: elfos de cuerpo entero ----------
// (x, y) = pies; ~104 de alto. vista: f (frente) | l (de lado, mirando a la derecha) | e (espaldas)
// pose: quieto | r0 r1 (corre) | apunta | lanza | tocado | duerme | arriba (manos arriba)
// tipo: 0 soldado con tirabolas · 1 con escudo de caja · 2 veterano con casco de caja y tubo · 3 mensajero que corre con petardos
const TRAJE = [['#2f8a4e', '#23693b', '#46a868'], ['#2a7a8a', '#1e5a68', '#3f9aac'], ['#a8324a', '#7e2136', '#c94d66'], ['#7a4fa0', '#5a3879', '#9a6fc0']]
export function drawGuardia(g, x, y, s, { vista = 'f', pose = 'quieto', tipo = 0, escudo = 1, carga = 0 } = {}) {
  const [c, cd, cl] = TRAJE[tipo % 4], run = pose === 'r0' || pose === 'r1', alt = pose === 'r1', L = vista === 'l', E = vista === 'e', mal = pose === 'tocado', zz = pose === 'duerme'
  g.save(); g.translate(x, y); g.scale(s, s); g.lineJoin = 'round'
  if (zz) g.translate(0, 9)
  // piernas a rayas y botas con cascabel
  const pierna = (x1, x2, y2, d) => { const y1 = -23; line(g, x1, y1, x2, y2 - 5, '#f3ead6', 8); g.save(); g.lineCap = 'butt'; g.setLineDash([3.4, 3.4]); g.strokeStyle = '#d6283b'; g.lineWidth = 8; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2 - 5); g.stroke(); g.restore(); g.save(); g.translate(x2, y2); g.scale(d, 1); g.fillStyle = '#5a3420'; g.beginPath(); g.moveTo(-5.5, -9); g.lineTo(5.5, -9); g.quadraticCurveTo(7, -3, 13, -8); g.quadraticCurveTo(13, 2, 5, 1); g.lineTo(-6, 1); g.closePath(); g.fill(); circ(g, 13, -9, 2.1, '#ffd23f'); g.restore() }
  if (zz) { ell(g, -13, -8, 13, 6, '#f3ead6'); ell(g, 13, -8, 13, 6, '#f3ead6'); for (const d of [-1, 1]) { for (const k of [5, 13, 20]) line(g, d * k, -12, d * k, -5, '#d6283b', 3); ell(g, d * 27, -10, 6, 8, '#5a3420') } } else if (L) { pierna(-3, run ? (alt ? -13 : 8) : -4, run && alt ? -5 : 0, 1); pierna(3, run ? (alt ? 10 : -12) : 5, run && !alt ? -5 : 0, 1) } else { pierna(-6, -7, run && alt ? -6 : 0, -1); pierna(6, 7, run && !alt ? -6 : 0, 1) }
  g.save(); if (run) g.translate(0, alt ? -2 : 0); if (mal) { g.rotate(-0.24); g.translate(0, 2) } if (run && L) g.rotate(0.12)
  const brazo = (x1, y1, mx, my, x2, y2) => { line(g, x1, y1, mx, my, cd, 9); line(g, mx, my, x2, y2, c, 8.5); circ(g, x2, y2, 4.8, '#c23a2e') }
  const tubo = (tx, ty, frente) => { g.save(); g.translate(tx, ty); if (frente) { box(g, -9, -8, 18, 17, 8, '#7a4a22'); circ(g, 0, 0, 11.5, CARTON2); circ(g, 0, 0, 9, CARTON3); circ(g, 0, 0, 6.8, '#2a160c'); if (carga) circ(g, 0, 0, 6.4 * Math.min(1, carga), '#eef6ff') } else { box(g, -17, -5.5, 42, 11, 3, CARTON2); box(g, -17, -5.5, 42, 5, 2.5, CARTON3); for (const k of [-9, 4, 17]) box(g, k, -6.5, 4, 13, 1, 'rgba(255,250,225,.9)'); ell(g, 25, 0, 2.6, 5.6, '#2a160c') } g.restore() }
  // brazo de atrás
  if (L && !zz) brazo(-1, -42, run ? (alt ? 8 : -12) : 4, -33, run ? (alt ? 16 : -17) : 14, run ? -30 : -34)
  // cuerpo: casaca con faldón de picos
  g.fillStyle = c; g.beginPath(); g.moveTo(-12, -49); g.quadraticCurveTo(-17, -34, -17, -19); for (let i = 0; i < 5; i++) { g.lineTo(-13.6 + i * 6.8, -13.5); g.lineTo(-10.2 + i * 6.8, -19) } g.lineTo(17, -19); g.quadraticCurveTo(17, -34, 12, -49); g.closePath(); g.fill()
  g.fillStyle = cd; g.globalAlpha = 0.55; g.beginPath(); g.moveTo(5, -49); g.lineTo(12, -49); g.quadraticCurveTo(17, -34, 17, -19); g.lineTo(7, -19); g.closePath(); g.fill(); g.globalAlpha = 1
  box(g, -17, -30, 34, 6, 2, '#3a2418'); if (!E) { box(g, -5 + (L ? 7 : 0), -31.5, 10, 9, 2, '#ffd23f'); box(g, -2.4 + (L ? 7 : 0), -29, 4.8, 4, 1, '#8a5a12') }
  if (!E) { if (!L) { for (const k of [-43, -37]) circ(g, 0, k, 1.7, '#ffd23f') } if (tipo === 2) { box(g, -12, -49, 24, 16, 2, CARTON); box(g, -12, -49, 24, 4, 2, CARTON3); word(g, 'FRÁGIL', 0, -40, 5.6, '#8a1c2a', 'system-ui') } } else { line(g, -11, -48, 11, -22, '#3a2418', 3); if (tipo === 2) { box(g, -12, -47, 24, 15, 2, CARTON2); line(g, 0, -47, 0, -32, CARTON3, 4) } }
  // cuello blanco de pelo
  ell(g, 0, -49, 14, 5, '#fff'); ell(g, 0, -47.5, 12, 3.4, '#dfe6f2')
  // cabeza
  const h = -65 + (zz ? 6 : 0), lx = L ? 5 : 0
  g.save(); if (zz) { g.translate(0, h); g.rotate(0.3); g.translate(0, -h) }
  if (!L) for (const d of [-1, 1]) { g.fillStyle = SKIN; g.beginPath(); g.moveTo(d * 15, h - 6); g.quadraticCurveTo(d * 29, h - 17, d * 33, h - 14); g.quadraticCurveTo(d * 29, h + 3, d * 15, h + 6); g.fill(); if (!E) { g.fillStyle = SOMBRA; g.beginPath(); g.moveTo(d * 17, h - 3); g.quadraticCurveTo(d * 26, h - 11, d * 29, h - 11); g.quadraticCurveTo(d * 26, h, d * 17, h + 3); g.fill() } }
  ell(g, 0, h, 19, 17.5, SKIN); if (!E) ell(g, 0, h + 9, 15, 7, 'rgba(226,150,110,.22)')
  if (L) { g.fillStyle = SKIN; g.beginPath(); g.moveTo(-8, h - 5); g.quadraticCurveTo(-24, h - 16, -28, h - 13); g.quadraticCurveTo(-22, h + 3, -7, h + 6); g.fill(); g.fillStyle = SOMBRA; g.beginPath(); g.moveTo(-10, h - 2); g.quadraticCurveTo(-20, h - 10, -23, h - 10); g.quadraticCurveTo(-18, h, -10, h + 3); g.fill() }
  if (!E) {
    ell(g, -9 + lx, h + 6, 4, 2.6, 'rgba(240,110,100,.4)'); ell(g, 10 + lx, h + 6, 4, 2.6, 'rgba(240,110,100,.4)')
    if (mal) for (const d of L ? [2, 12] : [-7, 7]) { line(g, d - 3.4, h - 3.4, d + 3.4, h + 3.4, INK, 2.4); line(g, d + 3.4, h - 3.4, d - 3.4, h + 3.4, INK, 2.4) } else if (zz) for (const d of [-7, 7]) { g.strokeStyle = INK; g.lineWidth = 2.2; g.beginPath(); g.arc(d, h - 1, 3.6, 0.25, 2.9); g.stroke() } else for (const d of L ? [3, 13] : [-7, 7]) { ell(g, d, h, 4.6, 5.4, '#fffdf6'); circ(g, d + (L ? 1.4 : 0), h + 0.6, 2.8, INK); circ(g, d + (L ? 2.2 : 0.9), h - 0.5, 1, '#fff') }
    if (!mal && !zz) { if (L) { line(g, -1, h - 6.5, 6, h - 5, INK, 2.4); line(g, 17, h - 7.5, 10, h - 5, INK, 2.4) } else { line(g, -12, h - 8, -3.4, h - 4.6, INK, 2.6); line(g, 12, h - 8, 3.4, h - 4.6, INK, 2.6) } }
    circ(g, L ? 18 : 0, h + 4.5, L ? 3.8 : 3.4, '#eda184'); g.lineCap = 'round'; g.strokeStyle = '#7a2e1e'; g.lineWidth = 2
    if (mal) { ell(g, lx, h + 11.5, 4, 3.2, '#5a1a14') } else if (zz) ell(g, 0, h + 10.5, 2.4, 2.8, '#7a2e1e'); else if (pose === 'lanza' || pose === 'arriba') { ell(g, lx, h + 11, 5.4, 4, '#5a1a14'); g.fillStyle = '#fff'; g.fillRect(lx - 3.6, h + 7.6, 7.2, 1.8) } else { g.beginPath(); g.moveTo(lx - 4.5, h + 11.5); g.quadraticCurveTo(lx, h + 9, lx + 4.5, h + 11); g.stroke() }
  } else { ell(g, 0, h, 18.5, 17, '#8a5230'); ell(g, -5, h + 4, 7, 9, '#9c6340'); ell(g, 0, h + 15, 9, 3.5, SKIN) }
  // gorro o casco de caja
  if (tipo === 2) { box(g, -21, h - 25, 42, 18, 3, CARTON); g.fillStyle = CARTON2; g.fillRect(10, h - 25, 11, 18); box(g, -21, h - 25, 42, 4, 2, CARTON3); poly(g, [[-21, h - 24], [-29, h - 32], [-9, h - 33], [-5, h - 24]], CARTON3); poly(g, [[21, h - 24], [28, h - 33], [9, h - 33], [6, h - 24]], CARTON2); if (!E) { word(g, '↑', -13, h - 15, 10, '#7a4a22', 'system-ui'); word(g, '½', 1, h - 15, 10, '#8a1c2a') } else line(g, 0, h - 24, 0, h - 8, 'rgba(255,250,225,.9)', 6) } else {
    const p = run ? (alt ? 3 : -2) : 0; g.fillStyle = c; g.beginPath(); if (L) { g.moveTo(19, h - 9); g.quadraticCurveTo(15, h - 30, -1, h - 38); g.quadraticCurveTo(-14, h - 43, -23, h - 30 + p); g.quadraticCurveTo(-12, h - 31, -13, h - 27); g.quadraticCurveTo(-18, h - 18, -19, h - 9) } else { g.moveTo(-19, h - 9); g.quadraticCurveTo(-15, h - 30, 1, h - 38); g.quadraticCurveTo(14, h - 43, 23, h - 30 + p); g.quadraticCurveTo(12, h - 31, 13, h - 27); g.quadraticCurveTo(18, h - 18, 19, h - 9) } g.closePath(); g.fill(); g.fillStyle = cl; g.globalAlpha = 0.7; g.beginPath(); g.moveTo(-14, h - 12); g.quadraticCurveTo(-10, h - 28, 0, h - 33); g.quadraticCurveTo(-5, h - 22, -6, h - 12); g.fill(); g.globalAlpha = 1
    box(g, -21, h - 15, 42, 9, 4.5, '#fff'); box(g, -19, h - 9.5, 38, 3, 1.5, '#dfe6f2'); circ(g, 23 * (L ? -1 : 1), h - 29 + p, 5, '#fff'); circ(g, 22 * (L ? -1 : 1), h - 30 + p, 2, '#eaf0fa') }
  g.restore()
  // brazos y lo que llevan
  if (!zz) {
    if (pose === 'arriba') { brazo(-13, -44, -23, -52, -24, -70); brazo(13, -44, 23, -52, 24, -70) } else if (mal) { brazo(-13, -44, -24, -44, -30, -56); brazo(13, -44, 24, -40, 31, -30) } else if (E) { brazo(-13, -44, -19, -34, -15, -24); brazo(13, -44, 19, -34, 15, -24) } else if (L) { if (run) brazo(2, -43, alt ? -6 : 10, -33, alt ? -12 : 18, alt ? -26 : -35); else { tubo(16, -37); brazo(2, -43, 5, -32, 14, -33) } } else if (tipo === 3) { brazo(-13, -44, -21, -34, -16, -26); brazo(13, -44, 23, -50, 22, -66); g.save(); g.translate(22, -74); for (const k of [-4, 0, 4]) { box(g, k - 1.9, -9, 3.8, 18, 1.4, '#d6283b'); g.fillStyle = '#ffd23f'; g.fillRect(k - 1.9, -3, 3.8, 2) } line(g, 0, -9, 4, -15, '#5a4a3a', 1.6); circ(g, 4.5, -16, 3, '#ffe066'); circ(g, 4.5, -16, 1.5, '#fff'); g.restore() } else if (pose === 'lanza') { brazo(-13, -44, -22, -36, -13, -34); tubo(-3, -39, true); brazo(13, -44, 20, -36, 8, -34) } else if (pose === 'apunta') { brazo(-13, -44, -21, -35, -9, -32); tubo(0, -37, true); brazo(13, -44, 21, -35, 9, -32) } else { brazo(-13, -44, -21, -34, -10, -29); g.save(); g.translate(0, -31); g.rotate(-0.5); tubo(0, 0); g.restore(); brazo(13, -44, 20, -36, 11, -34) }
    if (tipo === 1 && escudo > 0 && !mal) { const w = 40, a = L ? 20 : 0; if (!E) { g.save(); g.translate(a, -28); if (L) g.scale(0.45, 1); box(g, -w / 2, -20, w, 42, 2, CARTON); g.fillStyle = CARTON2; g.fillRect(w / 2 - 9, -20, 9, 42); box(g, -w / 2, -20, w, 4, 1, CARTON3); g.fillStyle = 'rgba(255,250,225,.85)'; g.fillRect(-5, -20, 10, 42); word(g, escudo > 1 ? 'NO TIRAR' : '¡AY!', 0, 0, escudo > 1 ? 7 : 13, '#8a1c2a', 'system-ui'); if (escudo < 2) { g.fillStyle = '#3a2214'; for (const [a, b, r] of [[-11, -9, 4.4], [10, 9, 5], [-9, 13, 3]]) circ(g, a, b, r, '#3a2214') } g.restore(); if (!L) { circ(g, -w / 2, -26, 4.6, '#c23a2e'); circ(g, w / 2, -26, 4.6, '#c23a2e') } } }
  }
  g.restore(); g.restore()
}

// ---------- Mario en la infiltración ----------
// De frente y de lado se usa la tropa; de espaldas no hay cara: gorra, nuca y mochila
export function drawMarioEspalda(g, x, y, s, paso = 0, agachado = false) {
  g.save(); g.translate(x, y); g.scale(s, s); const P = '#4a6432', B = '#5c7a3e', B2 = '#40582a', b = paso === 1 ? -5 : 0, d = paso === 2 ? -5 : 0
  line(g, -5, -14, -6, -3 + b, P, 8); line(g, 5, -14, 6, -3 + d, P, 8); ell(g, -6, -1 + b, 6.5, 4, '#241c18'); ell(g, 6, -1 + d, 6.5, 4, '#241c18'); if (agachado) g.translate(0, 5)
  line(g, -12, -30, -18, -20 + d, B, 7.5); line(g, 12, -30, 18, -20 + b, B, 7.5); circ(g, -18, -17 + d, 4.2, SKIN); circ(g, 18, -17 + b, 4.2, SKIN)
  g.save(); rr(g, -13, -35, 26, 25, 8); g.fillStyle = B; g.fill(); g.clip(); for (const [a, q, r, z] of [[-8, -30, 6, 4], [8, -24, 7, 4], [-4, -15, 6, 4], [9, -13, 5, 3]]) ell(g, a, q, r, z, B2, a); g.restore()
  box(g, -10, -35, 20, 20, 5, '#3a4d28'); box(g, -8, -26, 16, 10, 3, '#4d6538'); box(g, -10, -37, 20, 5, 2.5, '#8a7a52'); box(g, -2, -24, 4, 4, 1, '#ffd23f') // mochila con la esterilla
  g.fillStyle = '#2a1a12'; ell(g, 0, -53, 21, 19, '#3a2418'); ell(g, -21, -51, 4, 5.5, SOMBRA); ell(g, 21, -51, 4, 5.5, SOMBRA); ell(g, 0, -36.5, 8, 3, SOMBRA); ell(g, -7, -50, 6, 9, '#4d3322')
  ell(g, 0, -63, 26, 14, '#40582a'); ell(g, 0, -66, 26, 13, '#5c7a3e'); ell(g, -6, -70, 13, 5, '#7c9450'); box(g, -23, -61, 46, 6, 3, '#33482a'); g.restore()
}
// La caja: el escondite perfecto. mira = -1..1 hacia dónde asoman los ojos
export function drawCaja(g, x, y, s, { mira = 0, anda = 0, ojos = true } = {}) {
  g.save(); g.translate(x, y); g.scale(s, s); ell(g, 0, 0, 30, 8, 'rgba(20,20,50,.3)'); g.translate(0, -Math.abs(Math.sin(anda)) * 3); g.rotate(Math.sin(anda) * 0.04)
  if (anda) for (const d of [-9, 9]) ell(g, d, 1, 6, 3.6, '#241c18')
  box(g, -27, -42, 54, 43, 2, CARTON); g.fillStyle = CARTON2; g.fillRect(-27, -8, 54, 9); poly(g, [[-27, -42], [-21, -56], [21, -56], [27, -42]], CARTON3); g.fillStyle = 'rgba(255,250,225,.9)'; poly(g, [[-5, -42], [-4, -56], [4, -56], [5, -42]], 'rgba(255,250,225,.9)'); g.fillRect(-5, -42, 10, 12); line(g, -27, -42, 27, -42, '#a8743f', 1.6)
  word(g, 'NO HAY NADIE', 0, -14, 7, '#8a1c2a', 'system-ui'); if (ojos) { box(g, -15, -31, 30, 10, 3, '#2a160c'); for (const d of [-6.5, 6.5]) { ell(g, d + mira * 1.5, -26, 4.2, 3.8, '#fffdf6'); circ(g, d + mira * 3, -25.6, 2, INK) } } g.restore()
}
// Muñeco de nieve vigía, con prismáticos. vista f | l | e
export function drawVigia(g, x, y, s, vista = 'f', roto = 0) {
  g.save(); g.translate(x, y); g.scale(s, s); ell(g, 0, 0, 27, 8, 'rgba(20,30,70,.28)'); const bola = (cy, r) => { circ(g, 0, cy, r, '#c3d2ea'); circ(g, -r * 0.1, cy - r * 0.1, r * 0.92, '#fff'); ell(g, -r * 0.35, cy - r * 0.45, r * 0.32, r * 0.22, '#f3f8ff') }
  bola(-19, 23); if (roto > 1) { g.restore(); return } bola(-49, 17); if (vista !== 'e') for (const k of [-54, -46]) circ(g, vista === 'l' ? 9 : 0, k, 2, INK); line(g, -14, -52, -31, -64, '#6a452b', 3.4); line(g, -26, -60, -33, -57, '#6a452b', 2.4); if (roto > 0) { g.restore(); return }
  bola(-74, 14); ell(g, 0, -62, 14, 4.6, '#d6283b'); poly(g, [[7, -62], [15, -61], [13, -45], [7, -46]], '#b51d30')
  box(g, -13, -100, 26, 15, 2, CARTON); g.fillStyle = CARTON2; g.fillRect(6, -100, 7, 15); ell(g, 0, -85, 20, 4.4, CARTON2); ell(g, 0, -86, 20, 3.6, CARTON3)
  if (vista === 'f') { for (const d of [-6, 6]) { circ(g, d, -76, 6.4, '#2a2a33'); circ(g, d, -76, 4.4, '#ff5a6e'); circ(g, d - 1.4, -77.4, 1.3, '#fff') } poly(g, [[-2.4, -70], [2.4, -70], [1, -63]], '#ff8a2b'); line(g, 14, -52, 9, -72, '#6a452b', 3.4) } else if (vista === 'l') { box(g, 5, -80, 15, 9, 3, '#2a2a33'); ell(g, 20, -75.5, 2.6, 5, '#ff5a6e'); poly(g, [[12, -71], [12, -67], [23, -68]], '#ff8a2b'); line(g, 8, -52, 12, -70, '#6a452b', 3.4) } else line(g, 14, -52, 24, -66, '#6a452b', 3.4)
  g.restore()
}
// Dron de regalo: (x, y) = centro
export function drawDron(g, x, y, s, t, mal) {
  g.save(); g.translate(x, y); g.scale(s, s); if (mal) g.rotate(t * 9); for (const d of [-1, 1]) { line(g, d * 14, -10, d * 33, -20, '#5a4a4a', 4); box(g, d * 33 - 4, -27, 8, 9, 2, '#3a3040'); const w = 21 * Math.abs(Math.cos(t * 23 + d)); g.globalAlpha = 0.6; ell(g, d * 33, -28, 21, 3.6, 'rgba(255,255,255,.55)'); g.globalAlpha = 1; line(g, d * 33 - w, -28, d * 33 + w, -28, '#8a7a90', 2.4) }
  box(g, -20, -15, 40, 34, 4, '#d6283b'); g.fillStyle = '#a81c2e'; g.fillRect(11, -14, 9, 32); g.fillStyle = '#ffd23f'; g.fillRect(-4, -15, 8, 34); g.fillRect(-20, -1, 40, 6); for (const d of [-1, 1]) { ell(g, d * 8, -20, 8, 5, '#ffd23f', d * -0.5); ell(g, d * 8, -20, 4, 2.2, '#c9952e', d * -0.5) } circ(g, 0, -18, 3.6, '#ffe89a')
  circ(g, 0, 9, 7.6, '#1c1420'); circ(g, 0, 9, 5.4, mal ? '#555' : '#ff3b52'); circ(g, -1.6, 7.4, 1.6, '#fff'); g.restore()
}
// Bolsa de churros: lo que han robado
export function drawBolsa(g, x, y, s) { g.save(); g.translate(x, y); g.scale(s, s); for (const [a, r] of [[-9, -0.3], [-3, -0.05], [4, 0.12], [10, 0.34]]) { g.save(); g.translate(a, -26); g.rotate(r); box(g, -3.6, -20, 7.2, 34, 3.6, '#a8641f'); box(g, -2.6, -19, 5.2, 32, 2.6, '#e8a44c'); line(g, -0.6, -16, -0.6, 8, '#ffd592', 1.3); g.restore() } poly(g, [[-17, -28], [17, -28], [13, 0], [-13, 0]], '#fff6df'); poly(g, [[6, -28], [17, -28], [13, 0], [6, 0]], '#e6d5ae'); for (let i = 0; i < 4; i++) poly(g, [[-17 + i * 8.6, -28], [-12.6 + i * 8.6, -23], [-8.4 + i * 8.6, -28]], '#d6283b'); word(g, 'CHURROS', 0, -12, 6.4, '#8a1c2a', 'system-ui'); g.restore() }

// ---------- las armas, vistas desde los ojos de Mario ----------
// (0, 0) = la mano; el cañón va hacia arriba (hacia el fondo). ~150 de alto
const manga = (g, x, y, rot, l = 95) => { g.save(); g.translate(x, y); g.rotate(rot); g.save(); g.beginPath(); g.moveTo(-17, 4); g.lineTo(17, 4); g.lineTo(27, l); g.lineTo(-27, l); g.closePath(); g.fillStyle = '#5c7a3e'; g.fill(); g.clip(); for (const [a, b, r, q, c] of [[-12, 24, 14, 9, '#40582a'], [14, 42, 13, 10, '#40582a'], [-14, 66, 17, 11, '#40582a'], [6, 18, 9, 5, '#7c9450'], [-4, 50, 11, 6, '#7c9450'], [18, 78, 13, 8, '#7c9450']]) ell(g, a, b, r, q, c, a); g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(8, 0, 30, l); g.restore(); box(g, -19, -1, 38, 11, 5, '#40582a'); g.restore() }
const mano = (g, x, y, rot, m = 1) => { g.save(); g.translate(x, y); g.rotate(rot); g.scale(m, 1); box(g, -15, -15, 31, 30, 12, SOMBRA); box(g, -15, -17, 30, 29, 12, SKIN); for (let i = 0; i < 4; i++) { box(g, -17 + i * 0.8, -15 + i * 6.6, 22, 7.4, 3.6, i % 2 ? '#f2c49f' : SKIN); line(g, -14, -8.6 + i * 6.6, 2, -8.6 + i * 6.6, SOMBRA, 1.1) } box(g, 4, -19, 10, 21, 5, '#f2c49f'); g.restore() }
export function drawArma(g, tipo, { giro = 0, retro = 0 } = {}) {
  if (tipo === 'polvoron') {
    manga(g, 12, 26, -0.28); manga(g, -22, 34, 0.5, 80)
    g.save(); g.translate(0, retro * 12); // pistola de aire con tambor de polvorones
    g.fillStyle = horiz(g, -13, 13, [[0, '#2c3f24'], [0.35, '#6d8c50'], [0.6, '#4d6a38'], [1, '#22321b']]); g.beginPath(); g.moveTo(-13, 6); g.lineTo(-9.5, -92); g.lineTo(9.5, -92); g.lineTo(13, 6); g.closePath(); g.fill(); g.fillStyle = '#c60b1e'; g.fillRect(-11.4, -52, 22.8, 9); g.fillStyle = '#ffc400'; g.fillRect(-11.3, -49.6, 22.6, 4.2)
    box(g, -13, -99, 26, 12, 5, '#8aa866'); ell(g, 0, -98, 10, 4.6, '#121a0e'); box(g, -2.4, -110, 4.8, 13, 2, '#ffd23f')
    g.save(); g.translate(0, -14); ell(g, 0, 0, 27, 17, '#22321b'); ell(g, 0, -4, 27, 17, '#7a9658'); ell(g, 0, -4, 21, 12.6, '#3f572c'); for (let i = 0; i < 6; i++) { const a = giro + (i * TAU) / 6; ell(g, Math.cos(a) * 14, -4 + Math.sin(a) * 8, 6, 4.2, '#fff'); ell(g, Math.cos(a) * 14, -4 + Math.sin(a) * 8, 3.4, 2.2, '#d6283b') } ell(g, 0, -4, 5, 3.4, '#ffd23f'); g.restore()
    g.restore(); mano(g, 8, 18 + retro * 8, -0.22); mano(g, -14, 24 + retro * 8, 0.42, -1)
  } else if (tipo === 'uvas') {
    manga(g, 20, 30, -0.36); manga(g, -42, -6, 0.62, 120)
    g.save(); g.translate(0, retro * 7); for (let i = 0; i < 5; i++) { const a = giro + (i * TAU) / 5, x = Math.cos(a) * 9, z = Math.sin(a); if (z < 0) { g.fillStyle = '#4a4458'; g.beginPath(); g.moveTo(x - 4.4, -40); g.lineTo(x * 0.8 - 3.6, -122); g.lineTo(x * 0.8 + 3.6, -122); g.lineTo(x + 4.4, -40); g.fill() } } for (let i = 0; i < 5; i++) { const a = giro + (i * TAU) / 5, x = Math.cos(a) * 9, z = Math.sin(a); if (z >= 0) { g.fillStyle = horiz(g, x - 4.4, x + 4.4, [[0, '#6a6480'], [0.4, '#cfc8e4'], [1, '#6a6480']]); g.beginPath(); g.moveTo(x - 4.4, -40); g.lineTo(x * 0.8 - 3.6, -122); g.lineTo(x * 0.8 + 3.6, -122); g.lineTo(x + 4.4, -40); g.fill(); ell(g, x * 0.8, -122, 3.4, 1.8, '#1a1424') } }
    for (const y of [-104, -66]) box(g, -14, y, 28, 7, 3, '#8a7fb0'); g.fillStyle = horiz(g, -20, 20, [[0, '#3a2a5a'], [0.4, '#8a6fc0'], [1, '#2a1c46']]); rr(g, -20, -44, 40, 58, 9); g.fill(); box(g, -16, -40, 32, 9, 4, '#a78fd8'); word(g, '12', 0, -10, 19, '#ffe066'); g.restore()
    for (const [a, b] of [[-28, -66], [-40, -62], [-34, -54], [-24, -52], [-44, -50], [-31, -41], [-41, -39], [-25, -36], [-35, -29]]) { circ(g, a, b + retro * 5, 8, '#5f8a2e'); circ(g, a - 0.8, b - 1 + retro * 5, 6.8, '#9ccf52'); circ(g, a - 2.6, b - 3 + retro * 5, 2, '#dcf5a8') } line(g, -34, -72, -26, -84, '#6a452b', 3.4)
    mano(g, 15, 22 + retro * 6, -0.3); mano(g, -28, -4 + retro * 6, 0.62, -1)
  } else { // el lanzarroscones, al hombro
    manga(g, 26, 34, -0.42); manga(g, -34, 8, 0.58, 110); g.save(); g.translate(0, retro * 20); g.fillStyle = horiz(g, -27, 27, [[0, '#4a2a16'], [0.35, '#d08a44'], [0.62, '#a5652a'], [1, '#3c2010']]); g.beginPath(); g.moveTo(-27, 60); g.lineTo(-22, -96); g.lineTo(22, -96); g.lineTo(27, 60); g.closePath(); g.fill(); for (const y of [-74, -30, 14]) { box(g, -25.4, y, 50.8, 9, 3, '#ffd23f'); g.fillStyle = '#c9952e'; g.fillRect(-25, y + 6, 50, 2.6) }
    ell(g, 0, -98, 27, 11, '#7a4a1c'); ell(g, 0, -99, 23, 8.6, '#1c0f08'); if (retro < 0.2) { g.strokeStyle = '#9a5a1c'; g.lineWidth = 10; g.beginPath(); g.ellipse(0, -101, 17, 7, 0, 0, TAU); g.stroke(); g.strokeStyle = '#eeb052'; g.lineWidth = 7; g.beginPath(); g.ellipse(0, -102, 17, 7, 0, 0, TAU); g.stroke(); for (let i = 0; i < 7; i++) { const a = i * 0.9; circ(g, Math.cos(a) * 17, -102.6 + Math.sin(a) * 7, 2.3, ['#e0283f', '#4fd08a', '#fff', '#ff9a2b'][i % 4]) } } word(g, 'ROSCÓN', 0, -52, 11, '#5a2a0c'); g.restore(); mano(g, 20, 26 + retro * 12, -0.3); mano(g, -23, -22 + retro * 12, 0.7, -1)
  }
}

// Los dibujos que se repiten, pintados una sola vez en su canvas: sello(id, ancho, alto, ox, oy, pinta) y luego se copia
export function makeSellos(dpr, s) {
  const done = new Map(), z = dpr * s
  const sello = (id, w, h, ox, oy, f) => { let c = done.get(id); if (!c) { c = document.createElement('canvas'); c.width = Math.ceil(w * z); c.height = Math.ceil(h * z); const g = c.getContext('2d'); g.scale(z, z); g.translate(ox, oy); f(g); Object.assign(c, { w, h, ox, oy }); done.set(id, c) } return c }
  const pon = (ctx, c, x, y, { rot = 0, sx = 1, sy = 1 } = {}) => { if (rot || sx !== 1 || sy !== 1) { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(sx, sy); ctx.drawImage(c, -c.ox * s, -c.oy * s, c.w * s, c.h * s); ctx.restore() } else ctx.drawImage(c, x - c.ox * s, y - c.oy * s, c.w * s, c.h * s) }
  return {
    sello, pon,
    guardia: (ctx, x, y, o, m) => pon(ctx, sello(`g${o.vista}${o.pose}${o.tipo}`, 90, 122, 45, 114, (g) => drawGuardia(g, 0, 0, 1, o)), x, y, m),
    espalda: (ctx, x, y, paso, m) => pon(ctx, sello('m' + paso, 64, 96, 32, 88, (g) => drawMarioEspalda(g, 0, 0, 1, paso)), x, y, m),
    vigia: (ctx, x, y, v, m) => pon(ctx, sello('v' + v, 72, 116, 36, 106, (g) => drawVigia(g, 0, 0, 1, v)), x, y, m),
  }
}
