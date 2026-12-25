// Más estampas: locales y rincones con algo propio que se reconozca de lejos. Mismas medidas que zonas.js (unos 80 de ancho por 85 de fondo, con el frente despejado).
import { arbol, aro, az, azotea, bandera, banco, bloque, bola, caja, cartel, chimenea, cil, coche, cono, en, farola, gente, guirnalda, humo, lamina, losa, mesa, pino, piramide, puerta, regalo, roca, seto, sombrilla, tejado, toldo, torno, tubo, valla, ventana } from './piezas.js'
const G = Math.PI / 4, ACOSTADO = { r: [1.57, 0, 0] }
const casita = (x, z, r, w, h, d, c, t, plantas = 2) => en(x, 0, z, r, () => { bloque(w, h, d, c, { plantas, vw: 2, vh: 2.8, paso: 5.6 }); if (t) tejado(0, h + 0.8, 0, w + 1, 6, d + 2, t, { muro: c }); else azotea(w, h, d, { trastos: 1 }) })
const elipse = (a, b, k = 32) => Array.from({ length: k }, (_, i) => [Math.cos((i / k) * 6.2832) * a, Math.sin((i / k) * 6.2832) * b])
const jarra = (x, y, z, s = 1, r = 0) => en(x, y, z, r, () => {
  cil(0, 0, 0, 5.4, 5.4, 1.2, '#fff3d6', {}, 20); cil(0, 1.2, 0, 5, 5.4, 11, '#f5a81c', { e: 0.4, v: 0 }, 20); for (let i = 0; i < 9; i++) { const a = i * 0.698; caja(Math.cos(a) * 5.2, 1.2, Math.sin(a) * 5.2, 0.7, 11, 0.7, '#ffd873', { e: 0.5, r: [0, -a, 0] }) }
  cil(0, 12.2, 0, 5.8, 5.8, 1.6, '#fffaf0', { e: 0.25 }, 20); for (let i = 0; i < 9; i++) { const a = i * 0.7; bola(Math.cos(a) * 3.9, 14, Math.sin(a) * 3.9, 2.2, '#fffaf0', { e: 0.25 }) } bola(0, 15, 0, 3, '#fffaf0', { e: 0.25 }); bola(4.2, 11.8, 4, [1.3, 2.4, 1.3], '#fffaf0', { e: 0.25 }); aro(7, 6.8, 0, 3.4, 0.95, '#ffe6ac')
}, s)
const taza = (x, y, z, s = 1, r = 0.4) => en(x, y, z, r, () => { cil(0, 0, 0, 6.4, 7, 0.8, '#fffaf0', {}, 24); torno(0, 0.8, 0, [[0, 0], [2.8, 0], [4.6, 2.4], [5.2, 6.4], [4.6, 6.4], [0, 6]], '#d9573f', {}, 24); cil(0, 6.3, 0, 4.7, 4.7, 0.6, '#7a4a28', {}, 24); aro(0, 7, 0, 4.9, 0.4, '#fffaf0', ACOSTADO); aro(0, 7, 0, 1.8, 0.7, '#f0d9b5', ACOSTADO); aro(6, 4.2, 0, 1.9, 0.6, '#d9573f'); humo(0, 9.5, 0, 0.7) }, s)
const libro = (x, y, z, w, h, d, c, r = 0) => en(x, y, z, r, () => { caja(0, 0, 0, w, h, d, '#fff6df'); caja(0, 0, 0, w + 0.8, h * 0.2, d + 0.8, c); caja(0, h * 0.82, 0, w + 0.8, h * 0.2, d + 0.8, c, { n: 0.2 }); caja(-w / 2, 0, 0, 0.9, h, d + 0.8, c); caja(-w / 2 - 0.3, h * 0.35, 0, 0.7, h * 0.3, d * 0.5, '#f0c247') })
const corona = (x, y, z, s = 1) => en(x, y, z, 0.2, () => { cil(0, 0, 0, 5, 5.4, 2.6, '#f2b92c', { e: 0.25 }, 20); aro(0, 0.3, 0, 5.1, 0.5, '#fff0bf', ACOSTADO); for (let i = 0; i < 8; i++) { const a = i * 0.7854; cono(Math.cos(a) * 4.7, 2.2, Math.sin(a) * 4.7, 1.9, 5, '#f2b92c', { e: 0.25 }, 4); bola(Math.cos(a) * 4.7, 7.6, Math.sin(a) * 4.7, 0.95, ['#e23b4e', '#fff6df'][i % 2], { e: 0.3 }, 8) } cil(0, 1.6, 0, 4.4, 4.4, 0.8, '#b8263c') }, s)
const seis = (x, y, z, s, c) => en(x, y, z, 0, () => { for (const [a, b, w, h] of [[-1.5, 0, 1.1, 7], [0, 0, 4, 1.1], [0, 3, 4, 1.1], [0, 6, 4, 1.1], [1.5, 0, 1.1, 4]]) caja(a, b, 0, w, h, 0.5, c, { v: 0 }) }, s)
const moto = (x, z, r, c, s = 1) => en(x, 0, z, r, () => { for (const k of [-3, 3]) { aro(k, 1.8, 0, 1.45, 0.55, '#2b2a2c'); cil(k, 1.8, -0.2, 0.7, 0.7, 0.4, '#c9d0d6', ACOSTADO, 10) } caja(0, 1.4, 0, 3.2, 1.7, 1.3, '#aeb7bd'); bola(0.9, 3.8, 0, [1.9, 1, 1], c); caja(-1.6, 3.3, 0, 2.9, 0.7, 1.4, '#2b2a2c'); caja(2.5, 1.8, 0, 0.4, 4, 0.5, '#c9d0d6', { r: [0, 0, 0.4] }); cil(1.5, 5.6, -1.8, 0.25, 0.25, 3.6, '#c9d0d6', ACOSTADO, 6); bola(2.6, 4.7, 0, 0.7, '#fff0b8', { e: 1 }, 8); cil(-3.5, 1.2, 1, 0.35, 0.35, 4, '#c9d0d6', { r: [0, 0, -1.57] }, 8) }, s)
const pinon = (x, z, s = 1) => en(x, 0, z, az(6), () => { cil(0, 0, 0, 0.9, 0.6, 11, '#8a5a3a', {}, 8); for (let i = 0; i < 8; i++) { const a = i * 0.9, r = i ? 3.4 : 0; roca(Math.cos(a) * r, 11.5 + (i ? 0 : 1.2), Math.sin(a) * r, [3, 1.7, 3], '#3f7f4a', { n: 0.36, v: 0.12 }) } }, s)
const naranjo = (x, z, s = 0.9) => { arbol(x, z, s, '#4f8a45'); for (let i = 0; i < 7; i++) { const a = i * 0.9; bola(x + Math.cos(a) * 3.6 * s, (5.6 + (i % 3)) * s, z + Math.sin(a) * 3.6 * s, 0.7 * s, '#f28a1e', {}, 6) } }
const entrada = (c) => { for (const k of [-1, 1]) { valla(k * 35, 20, k * 8, 26); seto(k * 20, 21, 16); pino(k * 32, 5, 1, { luces: true }) } losa([[-5, 2], [5, 2], [6, 34], [-6, 34]], 0, 0.5, c, { n: 0.25 }); farola(-9, 27); farola(9, 27) }

const asador = (x, y, z, s) => en(x, y, z, 0, () => { cil(0, 0, 0, 8, 8, 1.4, '#c9d0d6', {}, 24); cil(0, 1.4, 0, 6.6, 6.6, 0.6, '#8f6a3c', {}, 24); cil(0, 0, 0, 0.6, 0.6, 27, '#dfe6ea', {}, 8); const capas = 13; for (let i = 0; i < capas; i++) { const t = i / (capas - 1), r = 3 + 4.2 * Math.sin(0.35 + t * 1.5); cil(az(-0.3, 0.3), 2.2 + i * 1.5, az(-0.3, 0.3), r - 0.5, r, 1.5, ['#a8542a', '#c26a33', '#8f431f', '#d07f3d'][i % 4], { v: 0.1 }, 18) } cil(0, 21.7, 0, 6.2, 4.5, 1, '#e8b45a', {}, 18); bola(0, 24, 0, [2.2, 1.8, 2.2], '#d8382f'); bola(0, 27.5, 0, 0.9, '#f0c247', {}, 8)
        for (const a of [2.5, 3.14, 3.78]) en(Math.sin(a) * 9.5, 0, Math.cos(a) * 9.5, a, () => { caja(0, 1, 0, 5.4, 19, 1.2, '#4a4f55'); for (let i = 0; i < 5; i++) caja(0, 2.5 + i * 3.5, 0.6 * -1, 4.2, 2, 0.8, '#ff6a2a', { e: 1.2 }) }); caja(9, 0.4, 5, 1, 0.5, 8, '#dfe6ea', { r: [0, 0.6, 0] }) }, s)

export const SUELO2 = { padel: 'cesped', fitness: 'cesped', campus: 'cesped', torre: 'plaza', iglesia: 'plaza', pasteleria: 'nevado', taberna: 'nevado' }
export const E2 = {
  // Obrador de tartas con corona: la base de ellas
  pasteleria() {
    en(0, 0, -12, 0, () => {
      for (const k of [-1, 1]) en(k * 19, 0, 1, k * 0.25, () => { bloque(17, 13, 14, '#fbe3dc', { plantas: 2, marco: '#fff', vw: 2.4, vh: 3 }); tejado(0, 13.8, 0, 18, 6, 16, '#c4496a', { muro: '#fbe3dc' }) })
      bloque(26, 15, 18, '#f7c9cf', { plantas: 2, marco: '#fff', deja: 1 }); azotea(26, 15, 18, { trastos: 0, c: '#fff' }); toldo(0, 9.4, 9.2, 26, 5, '#d63a63'); for (const x of [-8, 8]) { ventana(x, 1.6, 9.2, 6.4, 5.6, { e: 0.9 }); for (const q of [-1.8, 1.8]) { cil(x + q, 2.2, 10, 1.4, 1.2, 1.4, q > 0 ? '#ff9dbb' : '#8a5236'); bola(x + q, 4, 10, 0.45, '#d32f3f', {}, 6) } } puerta(0, 9.4, '#d63a63', 4.6, 7)
      en(0, 16.2, 0, 0, () => { cil(0, 0, 0, 11, 11, 1, '#fff'); for (const [y, r, h, c, g] of [[1, 9.4, 5.6, '#ff9dbb', '#fff7ee'], [6.6, 6.8, 5, '#fff1df', '#8a5236'], [11.6, 4.3, 4.4, '#ff9dbb', '#fff7ee']]) { cil(0, y, 0, r, r, h, c, {}, 28); cil(0, y + h - 1.1, 0, r + 0.35, r + 0.35, 1.3, g, {}, 28); const n = Math.round(r * 2.2); for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832; bola(Math.cos(a) * r, y + h - 1.4, Math.sin(a) * r, [0.9, az(1, 2.2), 0.9], g, {}, 7); if (i % 2) bola(Math.cos(a) * (r - 1), y + h + 0.8, Math.sin(a) * (r - 1), 0.75, '#d32f3f', {}, 7) } } corona(0, 16.2, 0, 0.72) })
    })
    bandera(-31, 0, -8, 21, '#d63a63'); bandera(28, 0, -10, 21, '#d63a63'); entrada('#f0d3c4'); for (const [x, c] of [[-14, '#ff9dbb'], [14, '#fff1df']]) { cil(x, 0, 12, 2.2, 2.2, 3, '#fff'); cil(x, 3, 12, 1.7, 1.7, 1.8, c); bola(x, 5.3, 12, 0.6, '#d32f3f', {}, 7) }
  },
  // Bar de copas con un vaso ancho con hielo: la base de ellos
  taberna() {
    en(0, 0, -12, 0, () => {
      for (const k of [-1, 1]) en(k * 19, 0, 1, k * 0.25, () => { bloque(17, 13, 14, '#e6d6b8', { plantas: 2, marco: '#fff', vw: 2.4, vh: 3 }); tejado(0, 13.8, 0, 18, 6, 16, '#3a6ba8', { muro: '#e6d6b8' }) })
      caja(0, 0, 0, 27, 9, 19, '#24517f'); en(0, 9, 0, 0, () => bloque(26, 8, 18, '#e9d8b4', { plantas: 1, marco: '#fff', vh: 4 })); azotea(26, 17, 18, { trastos: 0, c: '#24517f' }); toldo(0, 9.6, 9.6, 26, 4.6, '#2b6fc2'); for (const x of [-8.5, 8.5]) ventana(x, 1.6, 9.7, 6, 5.4, { e: 1, marco: '#d9a441' }); caja(0, 0, 9.8, 6, 8, 0.8, '#5a3420'); for (const x of [-1.4, 1.4]) caja(x, 2.4, 10.2, 1.9, 4.4, 0.5, '#ffd27a', { e: 0.9 })
      en(0, 18.4, 0, 0.3, () => { cil(0, 0, 0, 9.4, 9.4, 1.2, '#7a4a28', {}, 28); cil(0, 1.2, 0, 7.6, 8.2, 2.6, '#e8f4f8', {}, 28); cil(0, 3.8, 0, 7.8, 8.4, 6, '#d98324', { e: 0.45, v: 0 }, 28); for (let i = 0; i < 12; i++) { const a = i * 0.5236; caja(Math.cos(a) * 8, 1.2, Math.sin(a) * 8, 0.6, 11.2, 0.6, '#ffc873', { e: 0.45, r: [0, -a, 0] }) } aro(0, 12.6, 0, 8.4, 0.55, '#f4fbfd', { ...ACOSTADO, e: 0.4 }); for (const [x, z, r] of [[-2.6, -1.4, 0.4], [2.8, 0.6, 1], [-0.6, 3.4, 0.1]]) caja(x, 8.2, z, 4.6, 4.4, 4.6, '#e3f3fa', { e: 0.4, r: [0.2, r, 0.12] }); cil(6.5, 11, 3, 2.9, 2.9, 0.7, '#f28a1e', { r: [1.2, 0.5, 0.3] }, 20); cil(6.5, 11.3, 3.3, 2.3, 2.3, 0.7, '#ffd08a', { r: [1.2, 0.5, 0.3] }, 20) })
    })
    // Cartel sobre el toldo y tablón en el césped: solo salen si se pasan sus rótulos
    en(0, 17, 8.6, [-0.42, 0, 0], () => { if (lamina('taberna-cartel', 0, 0.3, 0.9, 27, { e: 0.6 })) caja(0, 0, 0, 28, 8.6, 1.4, '#d9a441', { e: 0.3 }) })
    en(20.5, 0, 17.5, [-0.35, -0.08, 0], () => { if (lamina('taberna-tablon', 0, 3, 0, 15, { e: 0.6 })) for (const x of [-5, 5]) caja(x, 0, -0.6, 0.9, 5, 0.9, '#5a3420') })
    bandera(-31, 0, -8, 21, '#2b6fc2'); bandera(28, 0, -10, 21, '#2b6fc2'); entrada('#d8c7a3'); for (const x of [-14, 14]) { cil(x, 0, 12, 1.8, 1.8, 4, '#8a5a34'); for (const y of [0.8, 3]) aro(x, y, 12, 1.85, 0.2, '#4a4038', ACOSTADO) }
  },
  // Italiano: toldo tricolor y un plato de espaguetis en el tejado
  trattoria() {
    casita(26, -31, 0, 16, 21, 13, '#e8c08e', '#a8543a', 3)
    en(-4, 0, -10, G * 0.6, () => {
      bloque(31, 14, 20, '#f6dfb0', { plantas: 2, deja: 1 }); azotea(31, 14, 20, { trastos: 0, c: '#c0633d' }); puerta(-8, 10.2, '#2f6b3d', 4, 7); for (const x of [0, 8]) ventana(x, 2, 10.1, 5.4, 5)
      for (let i = 0; i < 9; i++) { const c = ['#2f8f4b', '#fffaf0', '#cf2e35'][Math.floor(i / 3)]; caja(-13 + i * 3.25, 9.2, 12.4, 3.25, 0.5, 5.2, c, { r: [0.42, 0, 0], n: 0.2 }); caja(-13 + i * 3.25, 6.9, 14.7, 3.25, 1.4, 0.4, c) }
      en(1, 15.4, 0, 0.3, () => { torno(0, 0, 0, [[0, 0], [5, 0], [11.4, 3.4], [12.2, 4.2], [10.8, 4.2], [0, 2]], '#fffaf0', {}, 30); aro(0, 4.1, 0, 11.6, 0.5, '#cf2e35', ACOSTADO); for (let i = 0; i < 46; i++) { const a = i * 2.4, r = Math.sqrt(i) * 1.02; aro(Math.cos(a) * r, 4.3 + (7 - r) * 0.5 + az(0.6), Math.sin(a) * r, az(2.2, 3.6), 0.5, i % 3 ? '#ffd45e' : '#f7bd3a', { r: [1.57 + az(-0.4, 0.4), az(-0.4, 0.4), 0], v: 0.08 }) } for (let i = 0; i < 9; i++) { const a = i * 0.8; bola(Math.cos(a) * (i % 3), 8.4, Math.sin(a) * (i % 3), [2, 0.9, 2], '#cf3b22') } for (const [x, z] of [[-2, 1.6], [2.4, 0.6], [0, -2]]) bola(x, 9.8, z, 1.7, '#7d4326'); for (const r of [0, 2, 4]) bola(Math.cos(r) * 1.4, 11.2, Math.sin(r) * 1.4 + 0.8, [1.5, 0.4, 0.8], '#3f9a4a', { r: [0, r, 0] })
        en(7, 6, -4, 0.6, () => { cil(0, 0, 0, 0.6, 0.6, 16, '#d5dce0', { r: [0, 0, -0.5] }); for (const k of [-1.2, 0, 1.2]) caja(-0.6, -1.5, k, 0.5, 4, 0.5, '#d5dce0') }) })
    })
    mesa(-27, 18, '#2f8f4b'); mesa(-12, 24, '#cf2e35'); mesa(15, 21, '#2f8f4b'); sombrilla(-27, 18, '#2f8f4b'); sombrilla(15, 21, '#cf2e35'); farola(31, 12); cil(-34, 0, -6, 0.4, 0.3, 20, '#7a5a3a', {}, 6); for (const [i, c] of [[0, '#2f8f4b'], [1, '#fffaf0'], [2, '#cf2e35']]) caja(-32.5 + i * 2.3, 14.5, -6, 2.3, 4.8, 0.4, c)
  },
  // Kebab en los bajos de una esquina: toldos negros, rótulo iluminado, cristaleras y las mesas blancas apiladas
  kebab() {
    const P = '#efe8dc', Z = '#c9c3bb', N = '#24262d', LUZ = '#ffdc94', MAD = '#c4935a'
    losa([[-32, -12], [31, -17], [32, 15], [-33, 20]], 0, 0.35, '#c08d82', { n: 0.12 }); for (let i = 0; i < 5; i++) caja(-0.5, 0.35, -8 + i * 6.2, 63, 0.12, 0.7, '#e2cdbf', { r: [0, 0.082, 0] })
    en(-2, 0, -11, -0.6, () => {
      const W = 34, D = 25, H = 13, f = D / 2, l = W / 2
      caja(0, 0, 0, W, H, D, P, { v: 0.01 }); caja(0, 0, 0, W + 0.8, 3.2, D + 0.8, Z); caja(-1, H, -4.5, W + 1.5, 1.4, D - 8, '#dcd2c2', { n: 0.3 })
      en(-1, H + 1.4, -5.5, 0, () => { caja(0, 0, 0, W, 9, D - 12, '#e2d8c8'); for (const x of [-11, 0, 11]) ventana(x, 2.4, (D - 12) / 2, 5, 4.4, { marco: '#fff' }); for (const z of [-2]) ventana(l, 2.4, z, 5, 4.4, { marco: '#fff', r: Math.PI / 2 }); azotea(W, 9, D - 12, { trastos: 2, c: '#fff' }) })
      // Fachada del rótulo: ventanal, hueco de madera y puertas de cristal
      const hoja = (x, z, w, y = 0.6, h = 8.4) => { caja(x, y, z, w, h, 0.5, N); const n = Math.max(1, Math.round(w / 3.4)), p = (w - 0.7) / n; for (let i = 0; i < n; i++) caja(x - w / 2 + 0.35 + p * (i + 0.5), y + 0.5, z + 0.15, p - 0.55, h - 1, 0.5, LUZ, { e: 0.8 }) }
      hoja(-13.4, f + 0.3, 5, 3.4, 5.6); caja(-5.6, 0.5, f + 0.1, 8, 8.6, 0.9, MAD); for (let i = 0; i < 6; i++) caja(-9 + i * 1.35, 0.5, f + 0.5, 0.3, 8.6, 0.5, '#a87843'); hoja(3.2, f + 0.3, 9.5); caja(-1, 0, f + 1.6, 18.5, 0.7, 3.4, '#8f8a86')
      const toldo2 = (x, w, r) => en(0, 0, 0, r, () => { const z = r ? l : f; caja(x, 11.2, z + 0.5, w + 0.6, 0.9, 1.4, '#fff'); caja(x, 9.9, z + 2.6, w, 0.5, 5.4, N, { r: [0.42, 0, 0] }); caja(x, 6.2, z + 4.9, w, 3, 0.4, N); lamina('kebab-toldo', x, 6.4, z + 5.2, Math.min(w, 21)) })
      toldo2(-1, 20, 0); en(0, 0, 0, Math.PI / 2, () => { hoja(-6, l + 0.3, 8.5, 3.4, 5.6); hoja(5.5, l + 0.3, 9.5, 3.4, 5.6) }); toldo2(-6, 10.5, Math.PI / 2); toldo2(5.8, 10.5, Math.PI / 2)
      en(-2.5, H - 1.4, f + 1, [-0.42, 0, 0], () => { caja(0, 0, 0, 27, 8.2, 1.4, '#fff', { e: 0.35 }); lamina('kebab-cartel', 0, 0.2, 0.8, 26.4, { e: 0.55 }) })
      asador(13.4, H + 1.2, 6.4, 0.68)
    })
    // Mesas y sillas blancas: unas apiladas, otras puestas
    en(25, 0, 6, 0.5, () => { for (let i = 0; i < 6; i++) { caja(i * 0.25, 1.6 + i * 1.05, 0, 3, 0.45, 3, '#fbfbf9', { v: 0.02 }); caja(i * 0.25 - 1.4, 2 + i * 1.05, 0, 0.45, 3, 3, '#fbfbf9', { v: 0.02 }) } for (const a of [-1.2, 1.2]) for (const b of [-1.2, 1.2]) caja(a, 0, b, 0.35, 1.8, 0.35, '#d7dadd'); for (let i = 0; i < 4; i++) caja(5, 2.6 + i * 0.8, 1, 4, 0.4, 4, '#fbfbf9', { v: 0.02 }); for (const a of [-1.7, 1.7]) for (const b of [-1.7, 1.7]) caja(5 + a, 0, 1 + b, 0.35, 2.8, 0.35, '#d7dadd') })
    for (const [x, z] of [[-25, 21], [-9, 25], [10, 23], [26, 20]]) { mesa(x, z, '#fbfbf9') } for (const [x, z] of [[-30, 9], [-17, 15.5], [1, 14.5], [19, 12]]) { cil(x, 0, z, 0.8, 0.8, 5, N, {}, 10); cil(x, 3.4, z, 0.85, 0.85, 0.8, '#f5b81f', {}, 10) } gente(-19, 20, '#3f6b9c'); gente(3, 20, '#e4503c')
  },
  // Pizzería familiar vista por dentro: suelo de baldosas, mesas en dos hileras, la carta roja al fondo, y delante la de medio metro
  pizzalarga() {
    en(0, 0, -11, -0.1, () => {
      const W = 58, D = 27, l = W / 2, f = D / 2, C = '#f6edc6', A = '#cbb088', B = ['#a8845a', '#c4a26c', '#8a8769', '#d0b37f', '#7d7663', '#b28d67', '#989a80']
      losa([[-l - 1, -f - 1], [l + 1, -f - 1], [l + 1, f + 1], [-l - 1, f + 1]], 0, 0.6, '#d9ccb0'); for (let i = 0; i < 20; i++) for (let k = 0; k < 9; k++) caja(-l + 1.45 + i * 2.9, 0.6, -f + 1.5 + k * 3, 2.7, 0.25, 2.8, B[Math.floor(az(7))], { v: 0.05 })
      caja(0, 0, -f, W + 1.4, 13, 1.4, C); caja(0, 0, -f + 0.8, W, 4.6, 0.6, A); for (const k of [-1, 1]) { caja(k * l, 0, 0, 1.4, 9, D, C); caja(k * (l - 0.8), 0, 0, 0.5, 4.6, D, A) } caja(0, 13, -f, W + 2, 0.8, 2, '#fff', { n: 0.7 }); for (const k of [-1, 1]) { caja(k * l, 9, 0, 2, 0.8, D + 1, '#fff', { n: 0.7 }); caja(k * (l - 8.5), 0, f, 17, 2.8, 1.2, C); caja(k * (l - 8.5), 2.8, f, 17.3, 0.6, 1.6, '#d8232a', { n: 0.2 }) }
      lamina('pizza-carta', 6, 1.6, -f + 1.3, 30, { e: 0.35 }); for (const [k, x] of [['pizza-cuadro1', -24], ['pizza-cuadro2', -16]]) if (lamina(k, x, 5.6, -f + 0.95, 6.8, { e: 0.1 })) caja(x, 5.3, -f + 0.6, 7.4, 5.6, 0.5, '#fff')
      for (const x of [-21, -9, 9, 21]) for (let k = 0; k < 3; k++) { const z = -6.5 + k * 7.6; caja(x, 3, z, 6.4, 0.5, 3.4, '#fbfaf6', { v: 0.01 }); caja(x, 0.8, z, 0.7, 2.3, 0.7, '#3c3a3b'); for (const a of [-1.7, 1.7]) for (const b of [-1, 1]) { caja(x + a, 2, z + b * 2.5, 1.9, 0.4, 1.6, '#575150'); caja(x + a, 2.3, z + b * 3.3, 1.9, 2.1, 0.35, '#575150') } }
      ventana(25.5, 5.6, -f + 0.8, 5, 5, { marco: '#fff', luz: '#f4f1e6' })
    })
    // La de medio metro, en su pala
    en(13, 1.5, 15.5, [0.12, -0.08, 0], () => { caja(0, 0, 0, 33, 1.2, 13.4, '#a5672f'); caja(19, 0, 0, 7, 1.2, 3.6, '#a5672f'); caja(0, 1.2, 0, 30.5, 1.4, 11.4, '#d58c3f'); caja(0, 1.8, 0, 28.8, 1.2, 9.8, '#ffcb4a', { e: 0.2 }); for (let i = 0; i < 21; i++) { const x = -12.6 + (i % 7) * 4.2 + az(-0.5, 0.5), z = [-3.1, 0, 3.1][Math.floor(i / 7)] + az(-0.4, 0.4); if (i % 4 === 3) bola(x, 3.2, z, [1.4, 0.4, 0.75], '#3f9a4a', { r: [0, i, 0] }, 8); else cil(x, 2.7, z, 1.4, 1.4, 0.7, '#c8382b', {}, 12) } for (const x of [-9.6, 0, 9.6]) caja(x, 1.9, 0, 0.3, 1.3, 11, '#b5702f') })
    en(-8.5, 0, 21, 0.3, () => { cil(0, 0, 0, 3.6, 5, 8, '#1f3fae', {}, 18); cil(0, 5, 0, 4.5, 4.7, 1.3, '#fff', {}, 18); for (let i = 0; i < 20; i++) { const a = i * 2.4, r = Math.sqrt(i) * 0.9; caja(Math.cos(a) * r, 6.5, Math.sin(a) * r, 1.1, az(5, 7), 1.1, '#ffd35a', { r: [Math.sin(a) * 0.18, 0, -Math.cos(a) * 0.18], v: 0.08 }) } for (let i = 0; i < 6; i++) bola(Math.cos(i) * 2.2, 12, Math.sin(i) * 2.2, [1.7, 0.8, 1.7], '#ffb52e', { e: 0.2 }) }, 0.6)
    en(-21.5, 0, 12.5, [-0.35, 0.06, 0], () => { for (const x of [-6, 6]) caja(x, 0, -0.6, 0.9, 6, 0.9, '#3c3a3b'); lamina('pizza-cartel', 0, 3, 0, 26, { e: 0.5 }) })
    farola(35, 6); gente(-20, 20, '#d8232a', false); gente(-17, 21, '#1f3fae', false)
  },
  // Casco antiguo: iglesia blanca con remates de albero, casas bajas y dos figuras de la mano
  iglesia() {
    casita(28, -30, -0.1, 15, 12, 13, '#fdf8ec', '#b85a38'); casita(31, -8, -0.2, 12, 11, 11, '#fbe9c4', '#b85a38')
    en(-2, 0, -14, 0.12, () => {
      const O = '#e0ab3e', B = '#fffaf0'; bloque(24, 17, 26, B, { plantas: 1, deja: 1, vw: 2.6, vh: 6, marco: O }); en(0, 17.8, 0, Math.PI / 2, () => tejado(0, 0, 0, 27, 8, 24, '#c0633d', { muro: B })); for (const x of [-12, 12]) caja(x, 0, 13.4, 1.8, 18, 1.4, O, { n: 0.3 }); caja(0, 17.3, 13.4, 25.5, 1.2, 1.5, O, { n: 0.6 }); caja(0, 0, 13.3, 9.5, 12.5, 1.3, O); caja(0, 0, 13.9, 6.5, 9, 1.2, '#6b3a20'); cil(0, 9, 13.7, 3.25, 3.25, 1.3, '#6b3a20', ACOSTADO, 20); cil(0, 20.6, 12.6, 2, 2, 0.8, '#5a7f9c', ACOSTADO, 18)
      en(-18, 0, 7, 0, () => { caja(0, 0, 0, 11, 26, 11, B); for (const y of [9, 17.5, 26]) caja(0, y, 0, 12.4, 1.2, 12.4, O, { n: 0.6 }); caja(0, 27.2, 0, 9, 8, 9, B); for (const r of [0, Math.PI / 2, -Math.PI / 2]) en(0, 0, 0, r, () => { caja(0, 18.7, 5.6, 4.2, 6, 0.6, '#4a3a30'); bola(0, 21.6, 6, 1.5, O, {}, 10); caja(0, 28.5, 4.6, 3, 5, 0.5, '#4a3a30') }); caja(0, 35.2, 0, 10.3, 1.1, 10.3, O, { n: 0.6 }); piramide(0, 36.3, 0, 9.5, 8, 9.5, '#2f77a8', { n: 0.25 }); caja(0, 44, 0, 0.7, 4.5, 0.7, '#4a4038'); caja(0, 46, 0, 2.8, 0.7, 0.7, '#4a4038') })
      en(3, 18, -9, 0, () => { cil(0, 0, 0, 6.5, 6.5, 6, B, {}, 10); bola(0, 6, 0, [6.7, 6, 6.7], '#2f77a8', { n: 0.35 }, 18); cil(0, 11.5, 0, 0.9, 0.7, 2.5, O) })
    })
    en(12, 0, 16, -0.05, () => { cil(0, 0, 0, 5.6, 5, 1.8, '#e6dcc6', { n: 0.3 }, 20); for (const [x, c, p] of [[-2.5, '#d63a63', '#4a2c1c'], [2.5, '#2f77a8', '#b06a2a']]) { cono(x, 1.8, 0, 2, 7, c, {}, 14); cil(x, 5.4, 0, 0.9, 0.7, 1.6, c, {}, 10); bola(x, 8, 0.3, 1.15, '#efc39c', {}, 10); bola(x, 8.5, -0.4, [1.35, 1.2, 1.1], p, {}, 10); bola(x, 6.6, -1.1, [0.8, 1.9, 0.6], p, {}, 8); for (const k of [-1, 1]) tubo([[x + k * 0.7, 6.4, 0.2], [x + k * 1.5, 5.2, 0.6], [x + k * 2.5, 4.8, 0.7]], 0.4, '#efc39c') } }, 1.45); naranjo(-33, 10); naranjo(-20, 22, 0.8); naranjo(33, 20); banco(-6, 23, 0.1); farola(24, 9)
  },
  // Barrio nuevo: torre ovalada, bloques blancos, rotonda y una grúa
  torre() {
    en(25, 0, -28, -0.1, () => { bloque(18, 23, 13, '#fbfaf5', { plantas: 4, marco: '#4a5a64', paso: 5 }); azotea(18, 23, 13, { trastos: 2, c: '#e98a3a' }); for (let i = 0; i < 4; i++) caja(0, 3 + i * 5.7, 7.5, 18, 1.8, 2, '#e98a3a', { n: 0.3 }) }); en(27, 0, -4, -0.15, () => { bloque(16, 17, 12, '#fbfaf5', { plantas: 3, marco: '#4a5a64', paso: 5 }); azotea(16, 17, 12, { trastos: 1, c: '#2f9aa0' }); for (let i = 0; i < 3; i++) caja(0, 3 + i * 5.5, 6.9, 16, 1.8, 2, '#2f9aa0', { n: 0.3 }) })
    en(-6, 0, -14, 0.25, () => { losa(elipse(17, 12.5), 0, 0.8, '#efe6d0', { n: 0.25 }); const n = 13; for (let i = 0; i < n; i++) { losa(elipse(9, 6), 0.8 + i * 2.8, 2.1, '#7fc0dc', { e: i % 3 === 1 ? 0.5 : 0.2, v: 0.09 }); losa(elipse(10, 7), 2.9 + i * 2.8, 0.7, '#fffdf6', { n: 0.2 }) } losa(elipse(7, 4.6), 37.2, 2.5, '#fffdf6', { n: 0.7 }); cil(0, 39, 0, 0.35, 0.2, 7, '#8c949b', {}, 6); bola(0, 46, 0, 0.8, '#ff4a3a', { e: 1.5 }, 6) })
    en(-33, 0, -26, 0.5, () => { for (let i = 0; i < 9; i++) { for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) caja(x, i * 4, z, 0.45, 4, 0.45, '#f2b01e'); caja(0, i * 4, 0, 2.6, 0.4, 2.6, '#f2b01e') } caja(0, 36, 0, 3.5, 3, 3.5, '#f2b01e'); caja(8, 37.5, 0, 27, 1.1, 1.3, '#f2b01e'); caja(-6, 34.8, 0, 3, 3, 2.5, '#8c949b'); cil(18, 27, 0, 0.12, 0.12, 10.5, '#333', {}, 5); caja(18, 25, 0, 3.5, 2, 2, '#b5614a') })
    en(-14, 0, 17, 0, () => { losa(elipse(12, 8.5), 0, 0.3, '#77736f', { n: 0.1 }); losa(elipse(6.5, 4.6), 0.3, 1, '#8fb56a', { n: 0.5 }); pino(0, 0, 0.8, { luces: true, y: 1 }); coche(-9, 2.5, 1.2, '#d94a3d') }); arbol(33, 17, 0.8); arbol(20, 14, 0.7, '#cf8a35'); farola(6, 20); gente(12, 21, '#3f6b9c')
  },
  // Pistas de pádel: tres de cristal al aire libre y dos bajo techo, con la pala gigante
  padel() {
    const pista = (x, z, w, d, c, techo) => en(x, 0, z, 0, () => { caja(0, 0, 0, w + 2, 0.8, d + 2, '#dfe6ea', { n: 0.2 }); caja(0, 0.8, 0, w, 0.3, d, c, { v: 0.02 }); for (const k of [-0.3, 0.3]) caja(0, 1.1, k * d, w, 0.12, 0.5, '#fff'); caja(0, 1.1, 0, 0.5, 0.12, d * 0.6, '#fff'); caja(0, 1.1, 0, w, 2.2, 0.35, '#2b2f36'); caja(0, 3.1, 0, w, 0.45, 0.5, '#fff')
      caja(0, 1, -d / 2, w, 7, 0.4, '#bfe6f2', { e: 0.15 }); for (const k of [-1, 1]) { caja((k * w) / 2, 1, -d * 0.36, 0.4, 7, d * 0.28, '#bfe6f2', { e: 0.15 }); caja((k * w) / 2, 1, d * 0.36, 0.4, 3, d * 0.28, '#bfe6f2', { e: 0.15 }) } caja(0, 1, d / 2, w, 2.2, 0.4, '#bfe6f2', { e: 0.15 }); for (const a of [-0.5, 0, 0.5]) for (const b of [-0.5, 0.5]) caja(a * w, 1, b * d, 0.55, b < 0 ? 8 : 3, 0.55, '#2b2f36'); if (!techo) for (const k of [-1, 1]) { cil((k * w) / 2, 0, 0, 0.35, 0.35, 11, '#2b2f36', {}, 6); caja((k * w) / 2 - k, 10.6, 0, 2.6, 0.9, 1.5, '#fff6d0', { e: 1.1 }) } })
    pista(-17, -30, 29, 15, '#2f6fc0', true); pista(17, -30, 29, 15, '#2f6fc0', true); for (const x of [-33, 0, 33]) for (const z of [-39, -21]) cil(x, 0, z, 0.7, 0.7, 14, '#4a5a64', {}, 8); for (let i = 0; i < 8; i++) { const t = (i + 0.5) / 8 - 0.5; caja(0, 14 + Math.cos(t * 3) * 3.2, -31 + t * 17, 70, 0.8, 2.7, i % 2 ? '#f4f6f7' : '#e3e9ec', { r: [t * 1.1, 0, 0], n: 0.5 }) }
    for (const [x, c] of [[-24, '#2f8f5b'], [0, '#2f6fc0'], [24, '#2f8f5b']]) pista(x, -3, 18, 25, c); for (const [x, z, c] of [[-27, -9, '#d94a3d'], [-21, 5, '#e4b53c'], [-3, 4, '#fff'], [4, -9, '#d94a3d'], [22, 5, '#7a4a9c'], [28, -8, '#e4b53c']]) en(x, 1, z, 0, () => gente(0, 0, c)); bola(-24, 6, 1, 0.8, '#d9f03c', { e: 0.7 }, 8); bola(1, 6.5, 0, 0.8, '#d9f03c', { e: 0.7 }, 8)
    en(25, 0, 21, -0.2, () => { caja(0, 0, 0, 1.9, 9, 1.7, '#2b2f36'); caja(0, 0, 0, 5, 1, 5, '#cfcac0'); cil(0, 15, -0.8, 6.2, 6.2, 1.8, '#23262b', { r: [1.57, 0, 0] }, 26); caja(0, 7.5, 0, 4.5, 4, 1.7, '#23262b'); cil(0, 15, 0.3, 5.2, 5.2, 1, '#1fb0b6', { r: [1.57, 0, 0] }, 26); for (let i = 0; i < 14; i++) { const a = i * 2.4, r = Math.sqrt(i) * 1.15; cil(Math.cos(a) * r, 15 + Math.sin(a) * r, 0.7, 0.45, 0.45, 0.8, '#0f4f58', ACOSTADO, 7) } bola(-9, 2.5, 1, 2.5, '#d9f03c', { e: 0.35 }) })
    seto(-24, 17, 20); farola(-34, 21); banco(-8, 23, 0.1)
  },
  // Campus: pabellones en peine a los lados de un pasaje cubierto y la torre mirador
  campus() {
    const T = ['#c9704c', '#e0b064', '#d98f5c', '#efe0c0', '#b9604a', '#e6c07a']
    for (let f = 0; f < 3; f++) for (const k of [-1, 1]) { const c = T[f * 2 + (k > 0 ? 1 : 0)]; if (f === 0 && k > 0) continue; en(k * 20.5, 0, -33 + f * 17, 0, () => { bloque(28, 10, 9, c, { plantas: 2, marco: '#fff', vw: 2.4, vh: 2.5, paso: 4.6 }); caja(0, 10.6, 0, 28.6, 0.9, 9.6, f % 2 ? '#d98f5c' : '#c9704c', { n: 0.4 }); for (let i = 0; i < 6; i++) caja(-11.5 + i * 4.6, 0, 5.2, 0.6, 10, 1.5, '#fff6e4') }) }
    caja(0, 0, -16, 9, 0.6, 52, '#e6d6b2'); for (let i = 0; i < 9; i++) for (const k of [-4, 4]) cil(k, 0.5, -40 + i * 6, 0.6, 0.6, 9, '#fffaf0', {}, 8); caja(0, 9.5, -16, 11, 1.2, 52, '#fffaf0', { n: 0.35 }); for (let i = 0; i < 6; i++) caja(0, 10.7, -38 + i * 8.8, 5, 0.6, 4.5, '#9fd3e0', { e: 0.35 })
    en(22, 0, -29, 0, () => { caja(0, 0, 0, 16, 1, 14, '#e6d6b2'); for (const [x, z] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) caja(x, 0, z, 1.8, 34, 1.8, '#efe6d2'); caja(0, 0, 0, 5, 27, 5, '#c9704c'); for (let i = 1; i < 6; i++) caja(0, i * 5.5, 0, 8, 0.9, 8, '#fffaf0'); caja(0, 28, 0, 9.5, 1.2, 9.5, '#fffaf0', { n: 0.4 }); caja(0, 34, 0, 9.5, 1.3, 9.5, '#fffaf0', { n: 0.6 }); cil(0, 35, 0, 0.35, 0.25, 7, '#4a4038', {}, 6); caja(1.2, 40, 0, 4.5, 1.2, 0.4, '#e4b53c'); for (const k of [-2.3, 2.3]) caja(k, 30, 3.2, 0.3, 2.5, 0.3, '#8c949b') })
    losa([[-5, 10], [5, 10], [9, 30], [-9, 30]], 0, 0.5, '#e6d6b2', { n: 0.2 }); for (const [x, z, o] of [[-33, 15, 0], [-21, 19, 1], [23, 18, 0], [34, 13, 1]]) arbol(x, z, 1, o ? '#cf8a35' : '#6c9a4a'); farola(-12, 24); farola(12, 24); gente(-3, 20, '#3f6b9c'); gente(1, 22, '#d94a3d'); gente(4, 19, '#e4b53c')
  },
  // Gimnasio grande con zona al aire libre
  fitness() {
    losa([[-38, -34], [-8, -40], [-5, -20], [-35, -12]], 0, 0.5, '#4aa36a', { n: 0.15 }); en(-22, 0.5, -27, 0.2, () => { for (const x of [-9, -3, 3, 9]) cil(x, 0, -4, 0.45, 0.45, 9, '#2b2f36', {}, 6); for (const [a, y] of [[-6, 9], [0, 7.5], [6, 9]]) caja(a, y, -4, 6.4, 0.5, 0.5, '#f2b01e'); for (const [x, c] of [[-8, '#e2483d'], [-2.5, '#3f8fc0'], [3, '#e4b53c'], [8.5, '#e2483d']]) { caja(x, 0, 4, 3.5, 0.3, 7, c); gente(x, 4, '#fff6df') } })
    en(6, 0, -7, -G * 0.4, () => { caja(0, 0, 0, 40, 14, 23, '#3a424b'); caja(0, 2.5, 0, 40.7, 7.5, 23.7, '#9ed2e6', { e: 0.4 }); for (let i = -4; i <= 4; i++) caja(i * 4.8, 2.5, 0, 0.7, 7.5, 24, '#f4f6f7'); for (let i = -2; i <= 2; i++) caja(0, 2.5, i * 5, 41, 7.5, 0.7, '#f4f6f7'); caja(0, 10.5, 0, 41.5, 3.5, 24.5, '#f28a1e'); caja(0, 14, 0, 42, 1.2, 25, '#3a424b', { n: 0.5 }); caja(-10, 0, 12.2, 9, 9, 1, '#f28a1e'); caja(-10, 0.6, 12.5, 6.5, 7, 1, '#ffe3a0', { e: 0.7 }); for (const x of [2, 7, 12, 17]) { caja(x, 2, 12.3, 3, 1.2, 1, '#2b2f36'); caja(x + 1, 3, 12.3, 0.5, 3, 1, '#2b2f36') }
      en(0, 21, 0, 0.3, () => { cil(-12, 0, 0, 1, 1, 24, '#d5dce0', { r: [0, 0, -1.5708] }); for (const k of [-1, 1]) { cil(k * 10 - 1.1, 0, 0, 6, 6, 2.2, '#2f363e', { r: [0, 0, -1.5708] }, 26); cil(k * 10 - 1.2, 0, 0, 3, 3, 2.5, '#f28a1e', { r: [0, 0, -1.5708] }, 22); cil(k * 12.9 - 0.9, 0, 0, 4.3, 4.3, 1.9, '#4c5864', { r: [0, 0, -1.5708] }, 24) } cil(0, -5.2, 0, 0.9, 0.9, 4.6, '#777') }) })
    arbol(-32, 3); arbol(-24, 15, 0.9); arbol(34, 14, 0.9, '#d98a2c'); banco(-10, 24, 0.2); gente(12, 23, '#f28a1e'); gente(16, 21, '#3f8fc0'); farola(30, 24)
  },
  // Café con libros: el libro abierto y la taza en el tejado, y libros apilados a los lados
  libros() {
    casita(-28, -32, 0, 13, 21, 12, '#e3c79c', null, 3); casita(28, -31, 0, 14, 17, 12, '#f1ddb4', '#a8543a')
    en(0, 0, -10, G * 0.35, () => {
      bloque(29, 13, 18, '#f4ead4', { plantas: 1, deja: 1, vh: 5 }); caja(0, 0, 9.3, 29.5, 9.5, 0.7, '#3f5f4a'); for (const x of [-8.5, 8.5]) { caja(x, 1.5, 9.7, 9, 6.5, 0.6, '#ffdf9a', { e: 0.8 }); for (const y of [1.5, 4.7]) { caja(x, y, 10.2, 9, 0.4, 1.3, '#8a5a34'); for (let i = 0; i < 9; i++) caja(x - 3.9 + i * 0.98, y + 0.4, 10.3, 0.8, az(1.7, 2.5), 1, ['#d8473a', '#2f77a8', '#e4b53c', '#7a4a9c', '#3f9a5a', '#fff6df'][Math.floor(az(6))]) } } puerta(0, 9.7, '#8a5a34', 4, 7.2); toldo(0, 9.6, 9.5, 28, 4, '#3f5f4a', '#f4ead4'); azotea(29, 13, 18, { trastos: 0, c: '#3f5f4a' })
      en(-3, 15, 0, -0.1, () => { for (const k of [-1, 1]) { caja(k * 6.2, 1.2, 0, 12.6, 1, 15.5, '#a8342f', { r: [0, 0, k * 0.24] }); for (let i = 0; i < 4; i++) caja(k * (6 - i * 0.15), 2 + i * 0.7, 0, 12 - i * 0.5, 0.75, 14.5, i % 2 ? '#f3e6c8' : '#fffaf0', { r: [0, 0, k * (0.24 - i * 0.03)] }); for (let i = 0; i < 6; i++) en(k * 6.2, 5.2, -5 + i * 1.95, 0, () => caja(0, 0, 0, 8.5 - (i % 3), 0.16, 0.55, '#6b5a4a', { r: [0, 0, k * 0.15] })) } caja(0, 0, 0, 1.6, 2.2, 15.5, '#a8342f'); caja(1.8, 3.9, 8, 1.4, 0.4, 5, '#e4b53c', { r: [0.5, 0, 0] }) })
      taza(11.5, 14, 3.5, 0.95)
    })
    for (const [x, z] of [[-29, 2], [29, 1]]) { let y = 0; for (const [w, h, c, r] of [[10, 2.6, '#2f77a8', 0.2], [9, 2.2, '#d8473a', -0.15], [8, 2.6, '#e4b53c', 0.4], [7, 2, '#3f9a5a', 0]]) { libro(x, y, z, w, h, w * 0.72, c, r); y += h } }
    mesa(-17, 21, '#8a5a34'); mesa(0, 25, '#8a5a34'); mesa(18, 21, '#8a5a34'); guirnalda([-34, 9.5, 14], [34, 9.5, 14], 18, 1.5); farola(-34, 14); farola(34, 14)
  },
  // Cervecería con mucha terraza, la caña gigante y el partido puesto fuera
  cerveceria() {
    casita(27, -32, 0, 15, 19, 12, '#d8a98a', null)
    en(-3, 0, -17, G * 0.2, () => { bloque(38, 12, 16, '#f6e2b4', { plantas: 1, deja: 1, vh: 5 }); azotea(38, 12, 16, { trastos: 0, c: '#b8432f' }); toldo(-6, 8.8, 8.2, 25, 5, '#e4a21f'); caja(-6, 1.6, 8.3, 18, 5, 0.6, '#ffd98a', { e: 0.9 }); caja(-6, 0, 9.3, 19, 3, 2.6, '#8a4f2a'); for (const x of [-11, -6, -1]) { cil(x, 3, 9.3, 0.45, 0.45, 2.2, '#e4b53c', {}, 8); caja(x, 5, 9.9, 0.5, 1.5, 0.5, '#2b2a2c') }
      en(13, 0, 8.6, 0, () => { caja(0, 2, 0, 12, 8, 0.8, '#23262b'); caja(0, 2.7, 0.4, 10.7, 6.6, 0.6, '#4fae52', { e: 0.7 }); caja(0, 2.7, 0.8, 0.3, 6.6, 0.3, '#fff', { e: 0.6 }); aro(0, 6, 0.9, 1.6, 0.15, '#fff', { e: 0.6 }) }); jarra(-9, 13.4, 0, 1.25, 0.5) })
    const P = [[-28, 3], [-13, 5], [3, 4], [19, 6], [-21, 20], [-4, 22], [13, 21], [30, 19]]; P.forEach(([x, z], i) => { mesa(x, z, '#e4a21f'); if (i % 3 !== 2) sombrilla(x, z, i % 2 ? '#b8432f' : '#e4a21f', '#fffaf0'); if (i % 2) gente(x + 3.5, z + 1.5, ['#3f6b9c', '#7a4a9c', '#2f8f5b', '#d94a3d'][i >> 1]) }); farola(-35, 13); farola(35, 6); guirnalda([-35, 9.5, 13], [35, 9.5, 6], 18, 2)
  },
  // Bar de carretera americano: escudo de carretera, motos en la puerta y surtidor antiguo
  motero() {
    losa([[-40, 9], [40, 5], [40, 20], [-40, 24]], 0, 0.3, '#55534f', { n: 0.08 }); for (let i = 0; i < 9; i++) caja(-35 + i * 9, 0.3, 16.2 - i * 0.45, 5, 0.15, 0.8, '#ffd23f', { r: [0, 0.05, 0] })
    en(4, 0, -15, -0.16, () => { caja(0, 0, 0, 46, 11, 20, '#8f2a26'); caja(0, 0, 0, 46.6, 2.4, 20.6, '#c9d0d6'); caja(0, 3.4, 0, 46.5, 4.6, 20.5, '#ffd98a', { e: 0.85 }); for (let i = -5; i <= 5; i++) caja(i * 4.5, 3.4, 0, 0.7, 4.6, 21, '#f4f6f7'); for (let i = -2; i <= 2; i++) caja(0, 3.4, i * 4.8, 47, 4.6, 0.7, '#f4f6f7'); caja(0, 8.6, 0, 48, 1, 22, '#ff4a3a', { e: 0.9 }); caja(0, 11, 0, 48, 1.2, 22, '#f4f6f7', { n: 0.4 }); caja(0, 0, 10.6, 6, 8, 0.9, '#23262b'); caja(0, 1, 11, 4, 6, 0.6, '#ffd98a', { e: 0.8 })
      for (const [x, z] of [[14, -3], [18, 3]]) caja(x, 12, z, 5, 2.6, 4, '#a9b0b2', { n: 0.8 }) })
    // El escudo va de pie, con sus dos cifras
    en(-1, 12.5, -9, -0.12, () => { const esc = (k, z, c, e) => losa([[0, 0], [5, 2], [9.5, 5.5], [11, 10], [9.6, 14.5], [11, 19], [8, 21.5], [4, 20], [0, 21.5], [-4, 20], [-8, 21.5], [-11, 19], [-9.6, 14.5], [-11, 10], [-9.5, 5.5], [-5, 2]].map(([x, y]) => [x * k, -(11 + (y - 11) * k)]), 0, 1, c, { r: [Math.PI / 2, 0, 0], e, v: 0 }); en(0, 0, 0, 0, () => esc(1.08, 0, '#23262b')); en(0, 0, 0.8, 0, () => esc(0.97, 0, '#fffdf6', 0.45)); caja(0, 13.6, 1.9, 19.5, 0.8, 0.6, '#23262b', { v: 0 }); caja(0, 15.4, 1.9, 12, 2.2, 0.6, '#d8382f', { v: 0, e: 0.3 }); seis(-3.6, 4, 2.2, 1.25, '#23262b'); seis(3.6, 4, 2.2, 1.25, '#23262b'); for (const x of [-5, 5]) caja(x, -1, -1.4, 0.9, 12, 0.9, '#4a4f55') })
    en(-31, 0, -1, 0.3, () => { cil(0, 0, 0, 2.6, 2.6, 1, '#cfcac0'); caja(0, 1, 0, 3.6, 8, 3, '#d8382f'); caja(0, 6, 1.4, 2.5, 2.2, 0.6, '#fffaf0', { e: 0.5 }); cil(0, 9, 0, 1.6, 1.2, 1.2, '#fffaf0'); bola(0, 12, 0, 2.2, '#fff3cf', { e: 0.8 }) })
    moto(-20, 4, 0.9, '#d8382f', 1.25); moto(-9, 4, 0.9, '#2f77a8', 1.25); moto(13, 2, 0.9, '#e4a21f', 1.25); moto(25, 1, 0.9, '#2b2a2c', 1.25); for (const [x, z] of [[-25, 28], [30, 26]]) { cil(x, 0, z, 1.7, 1.7, 4, '#3f6b9c'); for (const y of [0.9, 2.8]) aro(x, y, z, 1.75, 0.2, '#c9d0d6', ACOSTADO) } farola(-36, 27); casita(-29, -33, 0.1, 13, 15, 12, '#d8b08a', null)
  },
}
// Los pinos de copa ancha, para la estación
export const pinares = () => { for (const [x, z, s] of [[-34, -14, 1.15], [35, -13, 1.25], [-35, 8, 1], [35, 9, 1.05]]) pinon(x, z, s) }
