// Los catorce (y Piñita), como recortables de papel dentro del mundo en 3D: el mismo dibujo de la app, con su línea de tinta y su borde blanco.
import { Mesh, PlaneGeometry, CanvasTexture, SRGBColorSpace } from 'three'
import { headSrc, maneSrc, shirtOf } from '../paulaArt'
import { pinaSVG } from '../jefeArt'
import { drawBecario } from '../cuartelArt'
import { junta, LUZ, prim, tinta } from './tinta'

const TAU = Math.PI * 2, PIEL = '#f6cfac'
export const PANDA = ['antonio', 'paula', 'mario', 'pablo', 'claudia', 'miguel', 'carmen', 'alvarito', 'andrea', 'esther', 'cristina', 'mabel', 'michel', 'camille']
export const NOMBRE = { antonio: 'Antonio', paula: 'Paula', mario: 'Mario', pablo: 'Pablo', claudia: 'Claudia', miguel: 'Miguel', carmen: 'Carmen', alvarito: 'Alvarito', andrea: 'Andrea', esther: 'Esther', cristina: 'Cristina', mabel: 'Mabel', michel: 'Michel', camille: 'Camille', pina: 'Piñita', becario: 'El becario', malo: '???', profe: 'Un señor del metro' }
const PANT = { antonio: '#2f3a5c', michel: '#3c3550', mario: '#33491f', alvarito: '#2b4570', miguel: '#3a3f52', esther: '#22315e', claudia: '#6a3a7a', cristina: '#4b6fa8', andrea: '#3a8a8a', carmen: '#5c3a30', camille: '#2a2a3a', paula: '#4a5aa0', pablo: '#3b4a3b', mabel: '#8a4a6a' }
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath() }
const circ = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill() }, ell = (g, x, y, a, b, c, rot = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, a, b, rot, 0, TAU); g.fill() }
const raya = (g, l, c, w) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); l.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke() }

const IM = {}; const im = (src) => { if (!IM[src]) { IM[src] = new Image(); IM[src].src = src } return IM[src] }, ok = (i) => i.complete && i.naturalWidth > 0
const PINA = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(pinaSVG('normal')), esPina = (k) => k === 'pina'
export const CARAS = ['idle', 'happy', 'shout']
export const cargaGente = (moods = CARAS) => { im(PINA); for (const k of PANDA) { for (const m of moods) im(headSrc(k, m)); const s = maneSrc(k); if (s) im(s) } }
export const genteLista = (moods = CARAS) => ok(im(PINA)) && PANDA.every((k) => moods.every((m) => ok(im(headSrc(k, m)))) && (!maneSrc(k) || ok(im(maneSrc(k)))))

// Posturas: brazos [codo, mano] y piernas [rodilla, pie] en unidades del muñeco (los pies en 0, la cabeza en −48). Simétricas si solo se da un lado
const P = {
  pie: { b: [[-15, -24], [-16, -14]], p: [[-6, -8], [-7, -2]] },
  brazos: { b: [[-18, -38], [-22, -54]], p: [[-6, -8], [-7, -2]] },
  cuelga: { b: [[-15, -40], [-12, -62]], b2: [[15, -40], [12, -62]], p: [[-5, -6], [-8, 2]], p2: [[7, -7], [5, 3]] },
  susto: { b: [[-19, -32], [-14, -46]], p: [[-8, -8], [-10, -2]] },
  bocabajo: { b: [[-17, -36], [-20, -52]], p: [[-9, -9], [-5, -1]] },
  sienta: { b: [[-16, -24], [-20, -16]], p: [[-12, -12], [-15, -3]] },
  bola: { b: [[-13, -22], [-4, -15]], p: [[-13, -16], [-5, -7]] },
  golpe: { b: [[-17, -30], [-10, -38]], b2: [[18, -34], [34, -42]], p: [[-8, -9], [-14, -2]], p2: [[10, -12], [18, -6]] },
  vuela: { b: [[-12, -44], [-8, -64]], b2: [[17, -30], [22, -18]], p: [[-5, -4], [-9, 6]], p2: [[5, -4], [3, 7]] },
  senala: { b: [[-15, -24], [-16, -14]], b2: [[20, -34], [33, -40]], p: [[-6, -8], [-7, -2]] },
}
const esp = (l) => l.map(([x, y]) => [-x, y])
function cuerpo(g, k, q, rem) { // rem: null lo dibuja; si no, pinta la silueta de ese color y grosor (para el borde)
  const c = rem?.c || shirtOf(k), pa = rem?.c || PANT[k] || '#2f3a5c', za = rem?.c || '#241a1e', pi = rem?.c || PIEL, w = rem?.w || 0, b1 = q.b, b2 = q.b2 || esp(q.b), p1 = q.p, p2 = q.p2 || esp(q.p)
  for (const [l, s] of [[p1, -1], [p2, 1]]) { raya(g, [[s * 5, -14], l[0], l[1]], pa, 7.5 + w); ell(g, l[1][0] + s * 1.5, l[1][1], 6 + w / 2, 3.8 + w / 2, za) }
  g.fillStyle = c; rr(g, -12 - w / 2, -35 - w / 2, 24 + w, 25 + w, 8); g.fill(); if (rem) { if (k === 'paula') ell(g, 1, -18, 14 + w / 2, 11 + w / 2, c) } else adorno(g, k, c)
  for (const [l, s] of [[b1, -1], [b2, 1]]) { raya(g, [[s * 10.5, -30], l[0], l[1]], c, 7 + w); if (k === 'antonio' && !rem) raya(g, [l[0], l[1]], pi, 7.6); circ(g, l[1][0], l[1][1], 4 + w / 2, pi) }
}
function adorno(g, k, c) { // lo que lleva cada uno en la camiseta
  const t = (s, z, col) => { g.fillStyle = col; g.font = `900 ${z}px system-ui`; g.textAlign = 'center'; g.fillText(s, 0, -20) }
  if (k === 'paula') { ell(g, 1, -18, 14, 11, c); ell(g, 4, -21, 5, 3, 'rgba(255,255,255,.3)') } else if (k === 'camille') for (const y of [-30, -25, -20, -15]) raya(g, [[-10, y], [10, y]], '#fff', 1.8); else if (k === 'mario') for (const [a, b, r] of [[-6, -28, 3.6], [5, -23, 4], [-4, -17, 3]]) circ(g, a, b, r, '#33491f')
  else if (k === 'antonio') { raya(g, [[-11, -20], [11, -20]], '#ffe066', 3); raya(g, [[-11, -17], [11, -17]], '#dfe6ee', 1.6) } else if (k === 'michel') { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-4, -35); g.lineTo(0, -25); g.lineTo(4, -35); g.fill(); raya(g, [[0, -32], [0, -22]], '#1d1a22', 2.4) } else if (k === 'alvarito') { g.strokeStyle = '#ffd45a'; g.lineWidth = 1.6; g.beginPath(); g.arc(0, -33, 7, 0.4, 2.7); g.stroke(); circ(g, 0, -25, 2, '#ffd45a') }
  else if (k === 'miguel') t('PROFE', 6, '#ffe066'); else if (k === 'pablo') t('</>', 8, '#d7f5dd'); else if (k === 'andrea') raya(g, [[-4, -34], [0, -26], [4, -34]], '#fff', 2); else if (k === 'esther') { circ(g, 6, -27, 2, '#ffd45a'); raya(g, [[1, -27], [10, -27]], '#ffd45a', 1.4) } else if (k === 'carmen') for (const [a, b] of [[-6, -28], [3, -25], [-3, -18], [7, -16]]) circ(g, a, b, 1.7, '#fff')
  else if (k === 'cristina') { circ(g, -1.6, -22, 2.4, '#ff5a8a'); circ(g, 1.6, -22, 2.4, '#ff5a8a'); g.fillStyle = '#ff5a8a'; g.beginPath(); g.moveTo(-3.8, -21.4); g.lineTo(3.8, -21.4); g.lineTo(0, -16.6); g.fill() } else if (k === 'mabel') { raya(g, [[0, -28], [0, -18]], '#fff', 3.4); raya(g, [[-5, -23], [5, -23]], '#fff', 3.4) }
}
// Un recortable: canvas de BW×BH unidades con los pies en (OX, OY)
const BW = 92, BH = 128, OX = 46, OY = 114, done = new Map()
export function recorte(k, postura = 'pie', cara = 'idle', z = 3) {
  const id = `${k}|${postura}|${cara}|${z}`; if (done.has(id)) return done.get(id); const c = document.createElement('canvas'); c.width = BW * z; c.height = BH * z; const g = c.getContext('2d'); g.scale(z, z); g.translate(OX, OY)
  const hd = esPina(k) ? im(PINA) : im(headSrc(k, cara)), ms = !esPina(k) && maneSrc(k), mn = ms && im(ms); if (!ok(hd) || (mn && !ok(mn))) return null
  const q = P[postura], pinta = (gg) => { if (esPina(k)) { const h = 78, w = (h * hd.naturalWidth) / hd.naturalHeight; gg.drawImage(hd, -w / 2, -h + 2, w, h); return } const cab = (i) => gg.drawImage(i, -43, -85, 86, 86); if (mn) cab(mn); cuerpo(gg, k, q); cab(hd) }
  // borde blanco y línea de tinta: la silueta, estampada alrededor
  const t = document.createElement('canvas'); t.width = c.width; t.height = c.height; const gt = t.getContext('2d'); gt.scale(z, z); gt.translate(OX, OY); pinta(gt); const sil = (col) => { const s = document.createElement('canvas'); s.width = c.width; s.height = c.height; const h = s.getContext('2d'); h.drawImage(t, 0, 0); h.globalCompositeOperation = 'source-in'; h.fillStyle = col; h.fillRect(0, 0, s.width, s.height); return s }, neg = sil('#120a1c'), bla = sil('#fffaf0')
  g.setTransform(1, 0, 0, 1, 0, 0); for (const [s, r] of [[neg, 3.1], [bla, 2.1]]) for (let i = 0; i < 20; i++) { const a = (i / 20) * TAU; g.drawImage(s, Math.cos(a) * r * z, Math.sin(a) * r * z) } g.drawImage(t, 0, 0); done.set(id, c); return c
}
// Un señor del metro, con su cartera y su abono: profesor, a la vista está. Solo pasa por aquí. (0, 0) = los pies; mide unas 100 unidades
export function pintaProfe(g, mood = 'serio') {
  const T = '#8a6a44', O = '#6b4f30', L = '#1c1420'; for (const d of [-1, 1]) { raya(g, [[d * 6, -22], [d * 6.5, -4]], '#4a4a5c', 9); ell(g, d * 8.5, -2, 8, 4, L) } g.fillStyle = T; rr(g, -17, -54, 34, 36, 9); g.fill(); g.fillStyle = '#f4f0e6'; g.beginPath(); g.moveTo(-6, -54); g.lineTo(0, -38); g.lineTo(6, -54); g.fill(); raya(g, [[0, -52], [0, -40]], '#7a1f2e', 3.4); g.strokeStyle = O; g.lineWidth = 2; g.beginPath(); g.moveTo(-7, -54); g.lineTo(0, -35); g.lineTo(7, -54); g.moveTo(0, -35); g.lineTo(0, -19); g.stroke()
  raya(g, [[-15, -48], [-22, -35], [-21, -22]], T, 8.5); ell(g, -22, -35, 4.6, 5.4, O); circ(g, -21, -19, 4.6, PIEL); g.fillStyle = '#5a3a22'; rr(g, -35, -17, 27, 18, 3); g.fill(); g.fillStyle = '#d9a441'; g.fillRect(-23, -12, 4, 4); raya(g, [[-26, -17], [-24, -21], [-19, -21], [-17, -17]], '#5a3a22', 2.4); raya(g, [[15, -48], [25, -44], [27, -60]], T, 8.5); ell(g, 24, -45, 4.6, 5.4, O); circ(g, 27, -64, 4.6, PIEL); raya(g, [[27, -66], [27, -75]], PIEL, 3.8)
  circ(g, -17, -74, 4.6, '#eec09a'); circ(g, 17, -74, 4.6, '#eec09a'); ell(g, 0, -76, 18, 19, PIEL); g.fillStyle = '#b9bcc6'; for (const d of [-1, 1]) { g.beginPath(); g.ellipse(d * 16, -80, 5.5, 9, d * 0.25, 0, TAU); g.fill() } raya(g, [[-12, -93], [-2, -95.5], [9, -94]], '#b9bcc6', 2.2); ell(g, -5, -90, 7, 3, 'rgba(255,255,255,.35)', -0.3); g.strokeStyle = L; g.lineWidth = 2; for (const d of [-1, 1]) { g.fillStyle = 'rgba(220,240,255,.75)'; g.beginPath(); g.arc(d * 7.5, -76, 6, 0, TAU); g.fill(); g.stroke(); circ(g, d * 7, -75, 2, L); raya(g, [[d * 13, mood === 'serio' ? -86.5 : -87], [d * 3.5, mood === 'serio' ? -84 : -88]], '#8f929e', 2.8) } raya(g, [[-1.5, -77], [1.5, -77]], L, 1.8)
  ell(g, 0, -69.5, 3.6, 2.8, '#eeb890'); g.fillStyle = '#a4a7b3'; g.beginPath(); g.moveTo(0, -67.5); g.quadraticCurveTo(10, -69, 12, -62); g.quadraticCurveTo(6, -61.5, 0, -64); g.quadraticCurveTo(-6, -61.5, -12, -62); g.quadraticCurveTo(-10, -69, 0, -67.5); g.fill(); if (mood === 'habla') ell(g, 0, -60, 4.4, 2.8, '#5a1a22'); else raya(g, [[-4, -59.5], [4, -59.5]], '#5a1a22', 1.8)
}
export function profe({ alto = 1.5 } = {}) { // recortable: se le cambia el gesto con m.habla(si)
  const z = 3, tx = (mood) => { const id = `profe|${mood}`; let t = tex.get(id); if (t) return t; const c = document.createElement('canvas'), m = document.createElement('canvas'); c.width = m.width = 90 * z; c.height = m.height = 110 * z; const g = m.getContext('2d'); g.scale(z, z); g.translate(44, 104); pintaProfe(g, mood); const h = c.getContext('2d'), s = (col) => { const q = document.createElement('canvas'); q.width = c.width; q.height = c.height; const e = q.getContext('2d'); e.drawImage(m, 0, 0); e.globalCompositeOperation = 'source-in'; e.fillStyle = col; e.fillRect(0, 0, q.width, q.height); return q }; for (const [q, r] of [[s('#120a1c'), 3], [s('#fffaf0'), 2]]) for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU; h.drawImage(q, Math.cos(a) * r * z, Math.sin(a) * r * z) } h.drawImage(m, 0, 0); t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; tex.set(id, t); return t }
  const g = new PlaneGeometry(0.9, 1.1); g.translate(0.01, 0.49, 0); const o = new Mesh(junta(prim(g, '#ffffff')), tinta({ mapa: tx('serio'), corte: 0.5, doble: true, f: 'e = 0.22;' })); tx('habla'); o.scale.setScalar(alto); o.habla = (si) => { o.material.uniforms.map.value = tx(si ? 'habla' : 'serio') }; return o
}
// El becario, también recortado
export function becario(mood = 'risa', { alto = 1.2, calzon } = {}) { const id = `becario|${mood}|${!!calzon}`; let t = tex.get(id); if (!t) { const z = 2.6, c = document.createElement('canvas'), m = document.createElement('canvas'); c.width = m.width = 130 * z; c.height = m.height = 130 * z; const g = m.getContext('2d'); g.scale(z, z); drawBecario(g, 55, 124, 1.15, 0.4, mood, { calzon }); const s = (col) => { const q = document.createElement('canvas'); q.width = c.width; q.height = c.height; const h = q.getContext('2d'); h.drawImage(m, 0, 0); h.globalCompositeOperation = 'source-in'; h.fillStyle = col; h.fillRect(0, 0, q.width, q.height); return q }, h = c.getContext('2d'); for (const [q, r] of [[s('#120a1c'), 3], [s('#fffaf0'), 2]]) for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU; h.drawImage(q, Math.cos(a) * r * z, Math.sin(a) * r * z) } h.drawImage(m, 0, 0); t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; tex.set(id, t) } const g = new PlaneGeometry(1.3, 1.3); g.translate(0.1, 0.61, 0); const o = new Mesh(junta(prim(g, '#ffffff')), tinta({ mapa: t, corte: 0.5, doble: true })); o.scale.setScalar(alto); return o }
// El recortable, en el mundo: mide «alto» metros y mira a la cámara (gira solo en vertical) salvo que se pida fijo
const geo = (() => { let g = null; return () => { if (!g) { const p = new PlaneGeometry(BW / 100, BH / 100); p.translate(0, BH / 200 - (BH - OY) / 100, 0); g = junta(prim(p, '#ffffff')) } return g } })()
const tex = new Map()
export function munecoTex(k, po, ca, z) { const id = `${k}|${po}|${ca}|${z}`; if (tex.has(id)) return tex.get(id); const c = recorte(k, po, ca, z); if (!c) return null; const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 4; tex.set(id, t); return t }
export function persona(k, po = 'pie', ca = 'idle', { alto = 1.5, fijo, z = 3, luz = 0, mate = 1 } = {}) {
  const t = munecoTex(k, po, ca, z), m = new Mesh(geo(), tinta({ mapa: t, corte: 0.5, doble: true, f: `e = ${luz.toFixed(2)}; base *= ${mate.toFixed(2)};` })); m.scale.setScalar(alto / 0.9); m.k = k
  m.cara = (p2, c2 = 'idle') => { const n = munecoTex(k, p2, c2, z); if (n) m.material.uniforms.map.value = n }
  if (!fijo) m.onBeforeRender = (r, e, cam) => { const ry = Math.atan2(cam.position.x - m.matrixWorld.elements[12], cam.position.z - m.matrixWorld.elements[14]); m.rotation.y = ry; m.updateMatrixWorld() }
  return m
}
export const sueltaGente = () => { for (const t of tex.values()) t.dispose(); tex.clear(); done.clear() }
void LUZ
