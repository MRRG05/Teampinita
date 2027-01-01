// Las figuras de las escenas: el muñeco que cada uno se ha hecho en la app, con sus piezas compradas y su gorro, de cuerpo entero y en varias posturas.
// La cabeza y la ropa son las del muñeco; aquí se le ponen brazos y piernas. Se pinta una hoja por persona al empezar la escena y luego solo se copia.
import { createElement, useEffect, useRef } from 'react'
import { faceKey } from '../caras'
import { bromaDe, lookDe } from '../looks'
import { mix } from '../games/miguelArt'
import { capas } from '../muneco'
import { bromaSrc, gorroSrc } from '../tiendaArt'
import { REFUERZO } from './arte'
import { EQ, bola, nieve, traza, zapatilla } from './escena/dibujos'

const TINTA = '#2a1a10', { PI, max, min, ceil } = Math
// Medidas: los pies en 0,0, la barbilla a 60 y la coronilla a unos 124. CAB y CUE llevan el lienzo del muñeco (120×120, desde 0,-10) a esas medidas
const CAB = [1.12, 1.12, -67.2, -132], CUE = [0.8, 0.92, -48, -121.5], LADO = 720
export const HOJA = 2.5, GRANDE = 5.5 // píxeles por unidad

// ---------- posturas ----------
// a: brazo de delante; b: el de atrás, cada uno [codo, mano]. p: pies [atrás, delante] con lo que sube cada uno. g: inclinación. m: gesto. bola: lleva una en la mano de atrás
const POSE = {
  quieto: { a: [[32, -38], [34, -24]], b: [[-32, -38], [-34, -24]], m: 'idle' },
  carga: { a: [[34, -50], [45, -60]], b: [[-39, -54], [-44, -82]], p: [[-15, 0], [15, 0]], g: -0.12, m: 'rabia', bola: 1 },
  lanza: { a: [[36, -53], [53, -60]], b: [[-36, -44], [-42, -30]], p: [[-19, 2], [16, 0]], g: 0.15, m: 'rabia' },
  golpe: { a: [[38, -56], [48, -72]], b: [[-38, -54], [-49, -68]], p: [[-7, 0], [19, 7]], g: -0.2, m: 'ay' },
  gana: { a: [[45, -60], [46, -92]], b: [[-45, -60], [-46, -92]], p: [[-14, 3], [14, 3]], m: 'happy' },
  corre: { a: [[33, -40], [42, -52]], b: [[-33, -44], [-28, -29]], p: [[-20, 9], [17, 1]], g: 0.11, m: 'rabia' },
  corre2: { a: [[32, -40], [27, -26]], b: [[-35, -46], [-43, -56]], p: [[-13, 1], [13, 11]], g: 0.11, m: 'rabia' },
  usa: { a: [[34, -40], [39, -49]], b: [[-35, -41], [-25, -29]], m: 'happy' },
  reta: { a: [[42, -45], [41, -70]], b: [[-41, -43], [-25, -29]], p: [[-17, 0], [17, 0]], g: 0.05, m: 'rabia' },
}
// ---------- quién es cada cual ----------
// Quienes no tienen muñeco en la app: los refuerzos y la vecina del barrio
const SUELTO = {
  muneco: { tela: '#fbfdff', manga: '#8a6242', mano: '#7a5232', pies: '#fbfdff', bolas: 1 }, reno: { tela: '#b9783f', manga: '#a86a34', mano: '#4a3020', pies: '#4a3020', pierna: '#a86a34', panza: '#e6bd8c' },
  elfo: { tela: '#2f9a56', manga: '#2f9a56', mano: '#f6cfac', pies: '#b3262f', pierna: '#e9e2d0', panza: null }, pinguino: { tela: '#26323f', manga: '#26323f', mano: '#26323f', pies: '#f5a623', pierna: '#f5a623', panza: '#ffffff' },
}
const VECINA = { hair: '#b9a7c9', corte: 'corto', gafas: 'pasta', ropa: '#ef9fc2', traje: 'lunares' }
const RULOS = [[27, 27, -30], [39, 17, -12], [54, 14, 6], [68, 20, 24], [77, 32, 44]].map(([x, y, g]) => `<g transform="translate(${10 + x * 0.86} ${y * 0.86 - 3}) rotate(${g})"><rect x="-7" y="-5" width="14" height="10" rx="4" fill="#ff86b6" stroke="#8c2f5c" stroke-width="1.500"/><path d="M-3 -5v10M2 -5v10" stroke="#8c2f5c" stroke-width="1" opacity=".6"/></g>`).join('')
const ENTERO = { noel: 1, astronauta: 1, heroe: 1, mago: 1, chandal: 1, lentejuelas: 1, esmoquin: 1, diamantes: 1, manto: 1 } // trajes con el pantalón a juego

const pinta = (box, cuerpo, w = LADO, h = LADO) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${box}">${cuerpo}</svg>`)}`
const trae = (src) => new Promise((si) => { if (!src) return si(null); const i = new Image(); i.onload = () => (i.decode ? i.decode().catch(() => {}) : Promise.resolve()).then(() => si(i)); i.onerror = () => si(null); i.src = src })
const BOX = '0 -10 120 120', CARA = '-15 -45 150 155' // la cabeza, con sitio para los peinados que se salen

async function piezas(j) {
  const E = EQ[j.eq] || EQ[0]
  if (SUELTO[j.extra]) {
    const x = SUELTO[j.extra], cuerpo = x.bolas ? null : pinta(BOX, `<path d="M22 112Q20 74 60 70Q100 74 98 112Z" fill="${x.tela}" stroke="${TINTA}" stroke-width="2"/>${x.panza ? `<ellipse cx="60" cy="100" rx="22" ry="19" fill="${x.panza}"/>` : `<path d="M60 74V112" stroke="#1c6b38" stroke-width="2"/><path d="M23 104H97" stroke="#7a4a1c" stroke-width="8"/><rect x="53" y="98" width="14" height="12" rx="2" fill="#ffd21f" stroke="#7a4a1c" stroke-width="2"/>`}`)
    const [cue, cab] = await Promise.all([trae(cuerpo), trae(REFUERZO[j.extra])]); return { ...x, cue, cabs: { idle: cab }, suelta: 1, bufanda: E, E }
  }
  const clave = j.barrio ? VECINA : faceKey(j.name), look = j.barrio ? {} : lookDe(j.name) || {}, broma = bromaDe(look); if (!clave) return null
  const m = capas(clave, 'idle', look), gestos = ['idle', 'rabia', 'ay', 'happy']
  const [detras, cue, gorro, bro, ...cabs] = await Promise.all([m.detras && trae(pinta(CARA, m.defs + m.detras, LADO, LADO * 155 / 150)), trae(pinta(BOX, m.defs + m.cuerpo)), trae(gorroSrc(look.gorro)), trae(broma && bromaSrc(broma.item)), ...gestos.map((g) => { const q = capas(clave, g, look); return trae(pinta(CARA, q.defs + q.cabeza + (j.barrio ? RULOS : ''), LADO, LADO * 155 / 150)) })])
  return { detras, cue, gorro, broma: bro, cabs: Object.fromEntries(gestos.map((g, i) => [g, cabs[i]])), manga: m.manga, mano: m.piel, pierna: j.barrio ? m.piel : ENTERO[m.traje] ? m.manga : mix(E.o, '#1b1c2e', 0.45), pies: j.barrio ? '#c23a4a' : '#2b2430', brazal: j.barrio ? null : E, barrio: j.barrio, E }
}

// ---------- montaje ----------
const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = ceil(w); c.height = ceil(h); return c }
const pon = (c, i, [sx, sy, tx, ty], x, y, w, h) => i && c.drawImage(i, x * sx + tx, y * sy + ty, w * sx, h * sy)
function tubo(c, l, w, color) { c.lineCap = c.lineJoin = 'round'; for (const [g, col] of [[w + 3.4, TINTA], [w, color], [w * 0.3, 'rgba(255,255,255,.28)']]) { c.save(); if (g < w) c.translate(-w * 0.2, -w * 0.14); c.beginPath(); c.moveTo(...l[0]); if (l[2]) c.quadraticCurveTo(...l[1], ...l[2]); else c.lineTo(...l[1]); c.strokeStyle = col; c.lineWidth = g; c.stroke(); c.restore() } }
function brazo(c, F, [codo, mano], s, brazal) {
  const h = [s * 23, -50]; tubo(c, [h, codo, mano], F.bolas ? 5 : 11, F.manga)
  if (brazal && !F.bolas) { const x = h[0] * 0.42 + codo[0] * 0.5 + mano[0] * 0.08, y = h[1] * 0.42 + codo[1] * 0.5 + mano[1] * 0.08, a = Math.atan2(mano[1] - h[1], mano[0] - h[0]); c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.roundRect(-4, -7.2, 8, 14.4, 2); c.fillStyle = brazal.c; c.fill(); c.lineWidth = 1.6; c.strokeStyle = '#fff'; c.stroke(); c.restore() }
  bola(c, mano[0], mano[1], F.bolas ? 6 : 6.8, F.mano, TINTA, 1.8)
}
function pierna(c, F, x, [px, alza], s) { const y = -alza; if (!F.bolas) tubo(c, [[x, -26], [(x + px) / 2 + s * 1.5, -14 - alza * 0.7], [px, y - 7]], 12, F.pierna || F.tela); c.save(); c.translate(px, y); c.rotate(s < 0 && alza > 5 ? 0.5 : alza > 5 ? -0.35 : 0); traza(c, 'M-8 -8Q-1 -12 5 -8Q14 -7 14 -1Q14 1 11 1H-7Q-10 1 -9 -3z', F.pies, TINTA, 1.8); traza(c, 'M-8 -1H13', null, F.barrio ? '#f3d9a0' : 'rgba(255,255,255,.8)', 2); c.restore() }

// Una figura en una postura, con los pies en 0,0 y mirando a la derecha
function monta(c, F, k, picaro) {
  const p = POSE[k], pies = p.p || [[-11, 0], [11, 0]], alza = min(pies[0][1], pies[1][1])
  if (picaro) traza(c, `M-20 -62Q${k.startsWith('corre') || k === 'lanza' ? '-62 -46 -58 -14' : '-46 -34 -42 -4'}Q-22 -12 0 -5Q22 -12 ${k.startsWith('corre') || k === 'lanza' ? 26 : 42} -4Q46 -34 20 -62z`, '#4a3478', TINTA, 2)
  pierna(c, F, -10, pies[0], -1); pierna(c, F, 10, pies[1], 1)
  c.save(); c.translate(0, -24); c.rotate(p.g || 0); c.translate(0, 24 - alza)
  pon(c, F.detras, CAB, -15, -45, 150, 155)
  if (F.bolas) { for (const [y, a, b] of [[-20, 28, 21], [-47, 22, 18]]) { c.beginPath(); c.ellipse(0, y, a, b, 0, 0, PI * 2); c.fillStyle = F.tela; c.fill(); c.strokeStyle = TINTA; c.lineWidth = 2; c.stroke() } for (const y of [-49, -39, -22, -12]) bola(c, 0, y, 2.2, TINTA, null) } else pon(c, F.cue, CUE, 0, -10, 120, 120)
  if (picaro) traza(c, 'M-23 -57Q0 -44 23 -57L25 -47Q0 -31 -25 -47z', '#6a4bb0', TINTA, 1.8); else if (F.bufanda) { traza(c, 'M-10 -52L-22 -30L-12 -27L-2 -48z', F.bufanda.c, TINTA, 1.6); traza(c, 'M-20 -61Q0 -50 20 -61L22 -52Q0 -40 -22 -52z', F.bufanda.c, TINTA, 1.6) }
  brazo(c, F, p.b, -1, picaro ? null : F.brazal); brazo(c, F, p.a, 1, null)
  c.save(); c.translate(0, -62); c.rotate((p.g || 0) * -0.35); c.translate(0, 62)
  const cab = F.cabs[p.m] || F.cabs.idle; if (F.suelta) c.drawImage(cab, -46, -139, 92, 92); else pon(c, cab, CAB, -15, -45, 150, 155)
  if (picaro) { const y = F.suelta ? -93 : -87; c.save(); c.translate(0, y); traza(c, 'M-31 -5Q-15 -13 0 -7Q15 -13 31 -5Q30 8 14 7.500Q4 6 0 0Q-4 6 -14 7.500Q-30 8 -31 -5z', '#1f1633', '#0d0819', 1.4); for (const s of [-1, 1]) { c.beginPath(); c.ellipse(s * 12.300, -1, 6, 4.300, 0, 0, PI * 2); c.fillStyle = '#fff'; c.fill(); bola(c, s * 12.300 + 1.6, -1, 2.600, '#1a1010', null) } c.restore() }
  pon(c, F.gorro, CAB, -10, -32, 140, 142); pon(c, F.broma, CAB, -10, -32, 140, 142); c.restore()
  if (p.bola) { if (F.barrio) { c.save(); c.translate(p.b[1][0], p.b[1][1] - 9); c.rotate(-1.1); c.scale(0.9, 0.9); zapatilla(c); c.restore() } else nieve(c, p.b[1][0] - 1, p.b[1][1] - 9, 10.5) }
  c.restore()
}
// La figura con su reborde, para que se despegue del fondo, dibujada en c a partir de x, y
const ANCHO = 136, ALTO = 188, PX = 68, PY = 176 // el recuadro de una figura y dónde quedan los pies
const aux = [null, null]
function estampa(c, x, y, F, k, picaro, q, bordes) {
  const w = ceil(ANCHO * q), h = ceil(ALTO * q), [a, s] = aux.map((_, i) => (aux[i] ||= lienzo(1, 1))); for (const l of [a, s]) { l.width = w; l.height = h }
  const d = a.getContext('2d'), e = s.getContext('2d'); d.scale(q, q); d.translate(PX, PY); monta(d, F, k, picaro)
  for (const [r, col] of bordes) { e.globalCompositeOperation = 'source-over'; e.drawImage(a, 0, 0); e.globalCompositeOperation = 'source-in'; e.fillStyle = col; e.fillRect(0, 0, w, h); for (let i = 0; i < 16; i++) c.drawImage(s, x + Math.cos((i / 8) * PI) * r * q, y + Math.sin((i / 8) * PI) * r * q) }
  c.drawImage(a, x, y); a.width = s.width = 1
}
const DE_HOJA = ['quieto', 'carga', 'lanza', 'golpe', 'gana', 'corre', 'corre2', 'usa']
function hoja(F, picaro) {
  const w = ceil(ANCHO * HOJA), h = ceil(ALTO * HOJA), l = lienzo(w * 4, h * 2), c = l.getContext('2d'), marcos = {}
  DE_HOJA.forEach((k, i) => { const x = (i % 4) * w, y = (i >> 2) * h; estampa(c, x, y, F, k, picaro, HOJA, [[1.3, TINTA]]); marcos[k] = [x, y, w, h, PX * HOJA, PY * HOJA] }); return { hoja: l, marcos }
}
function grande(F, picaro) { const l = lienzo(ANCHO * GRANDE, ALTO * GRANDE); estampa(l.getContext('2d'), 0, 0, F, 'reta', picaro, GRANDE, [[2.8, '#fff'], [1.2, TINTA]]); return { grande: l, marco: [l.width, l.height, PX * GRANDE, PY * GRANDE] } }

// Se guardan las últimas, para no pintar dos veces a quien sale en varias batallas
const guarda = (tope, f) => { const m = new Map(); return (clave, ...x) => { let p = m.get(clave); if (p) m.delete(clave); else p = f(...x); m.set(clave, p); if (m.size > tope) m.delete(m.keys().next().value); return p } }
const deQuien = (j) => JSON.stringify([j.barrio ? 'barrio' : j.extra || j.name, j.eq, j.barrio || j.extra ? 0 : lookDe(j.name) || 0])
const lasPiezas = guarda(20, piezas), hojas = guarda(12, async (j, pic) => { const F = await lasPiezas(deQuien(j), j); return F ? hoja(F, pic) : {} }), grandes = guarda(14, async (j, pic) => { const F = await lasPiezas(deQuien(j), j); return F ? grande(F, pic) : {} })
// j: { name, eq, extra } de la partida, o { barrio: true }. Da { hoja, marcos, grande, marco }; cada marco es [x, y, ancho, alto, pies x, pies y] y el de la grande, [ancho, alto, pies x, pies y]
export const cargaGrande = (j, picaro = false) => grandes(deQuien(j) + picaro, j, picaro)
export async function carga(j, picaro = false) { const [a, b] = await Promise.all([hojas(deQuien(j) + picaro, j, picaro), cargaGrande(j, picaro)]); return { ...a, ...b } }

// Una tira pequeña con las posturas que se pidan, sin brazalete (Piñatazo). q: píxeles por unidad
export async function mini(j, q, ks) {
  const F = await piezas(j), w = ceil(ANCHO * q), h = ceil(ALTO * q), l = lienzo(w * ks.length, h); if (!F) return null
  ks.forEach((k, i) => estampa(l.getContext('2d'), i * w, 0, { ...F, brazal: null }, k, false, q, [[2.2, TINTA]]))
  return { hoja: l, w, h, px: PX * q, py: PY * q, q, ks }
}

// Las va pintando antes de que hagan falta, de una en una. l: [[quién, si va de pícaro]]; soloGrande, para la entrada
export async function prepara(l, soloGrande) { for (const [j, pic] of l.slice(0, 12)) await (soloGrande ? cargaGrande : carga)(j, !!pic) }

// La figura grande de alguien, suelta en una pantalla
export function Figura({ j }) {
  const ref = useRef(null)
  useEffect(() => { let vivo = true; cargaGrande(j).then(({ grande: g }) => { const l = ref.current; if (!vivo || !l || !g) return; l.width = g.width / 2; l.height = g.height / 2; const c = l.getContext('2d'); c.imageSmoothingQuality = 'high'; c.drawImage(g, 0, 0, l.width, l.height); l.classList.add('ya') }); return () => { vivo = false } }, [j])
  return createElement('canvas', { ref, width: ANCHO * GRANDE / 2, height: ALTO * GRANDE / 2, 'aria-hidden': true })
}
