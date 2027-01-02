// La gente de «Que no se rompa la racha» sale con lo que lleva puesta en la app: pelo, ropa, ojos, adornos y gorro (muneco.js y la tienda).
// Miguel y Claudia, de cuerpo entero y en varias posturas; los demás, en caras redondas. Cada dibujo se pinta una vez y luego solo se copia.
import { faceKey } from '../caras'
import { todosLooks } from '../looks'
import { capas } from '../muneco'
import { gorroSrc } from '../tiendaArt'
import { mix } from './miguelArt'

const TAU = 6.2832, TINTA = '#2a1a10'
// Lo que llevaba cada uno el 27-dic: solo se usa en el ensayo, donde no hay sesión y la app no sabe qué lleva cada cual
export const ENSAYO = {
  claudia: { comp: 'comp-corona', ojos: 'ojos-pestanasazul', pelo: 'pelo-rubio', piel: 'piel-clara', ropacol: 'ropacol-azul' },
  miguel: { ojos: 'ojos-marinos', pelo: 'pelo-sirena', ropa: 'ropa-sudadera', gafas: 'gafas-aviador', gorro: 'santa' },
  alvarito: { comp: 'comp-nada', ropa: 'ropa-jersey', gorro: 'reno' }, antonio: { comp: 'comp-nada', ojos: 'ojos-marrones', piel: 'piel-dorada', ropa: 'ropa-esmoquin', corte: 'corte-ricitos' },
  camille: { ojos: 'ojos-pestanas', pelo: 'pelo-castano', ropa: 'ropa-rayas', corte: 'corte-coleta', ropacol: 'ropacol-negro' }, carmen: { gorro: 'elfo' }, cristina: { ojos: 'ojos-azules', pelo: 'pelo-trigo', ropa: 'ropa-lentejuelas', corte: 'corte-melena' },
  esther: { pelo: 'pelo-chocolate' }, mabel: { pelo: 'pelo-pelirrojo', ropa: 'ropa-noel', ropacol: 'ropacol-rojo' }, mario: { comp: 'comp-nada', pelo: 'pelo-avellana', piel: 'piel-dorada', ropa: 'ropa-manto', barba: 'barba-corta', corte: 'corte-pixie', gorro: 'santa', ropacol: 'ropacol-rojo' },
  michel: { gorro: 'pina' }, pablo: { ropa: 'ropa-lentejuelas', gorro: 'gafas' }, paula: { ojos: 'ojos-pestanas', ropa: 'ropa-jersey' },
}
function losLooks() { const l = Object.entries(todosLooks()); return l.length ? Object.fromEntries(l.map(([n, x]) => [faceKey(n), x])) : ENSAYO }
const GESTO = { oops: 'ay', sad: 'ay', sleep: 'idle' }, gesto = (m) => GESTO[m] || m
const svg = (box, w, h, x) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${box}">${x}</svg>`)}`
const imgs = new Map()
const img = (src) => { let i = imgs.get(src); if (!i) { i = new Image(); i.src = src; imgs.set(src, i) } return i }
const lista = (i) => !i || (i.complete && i.naturalWidth > 0)

// ---------- caras redondas ----------
// La misma forma de usarse que makeFaces (caras.js)
export function makeCaras(dpr) {
  const L = losLooks(), hechas = new Map()
  const trae = (k, mood) => { const look = L[k] || {}, m = capas(k, gesto(mood), look), g = gorroSrc(look.gorro); return [img(svg('0 -10 120 120', 240, 240, m.defs + m.detras + m.cuerpo + m.cabeza)), g ? img(g) : null] }
  return {
    preload: (who, moods = ['happy']) => who.forEach((k) => moods.forEach((m) => trae(k, m))),
    face(ctx, k, x, y, r, { mood = 'happy', ring = '#fff', back = '#ffe9c4', at = r } = {}) {
      const id = `${k}|${gesto(mood)}|${at}|${ring}|${back}`; let c = hechas.get(id)
      if (!c) {
        const [a, b] = trae(k, mood); if (!lista(a) || !lista(b)) return false
        const S = at * 2 + 4, z = at / 45; c = document.createElement('canvas'); c.width = c.height = Math.ceil(S * dpr); const g = c.getContext('2d'); g.scale(dpr, dpr); g.translate(S / 2, S / 2)
        g.fillStyle = back; g.beginPath(); g.arc(0, 0, at, 0, TAU); g.fill(); g.save(); g.beginPath(); g.arc(0, 0, at - 0.6, 0, TAU); g.clip(); g.scale(z, z); g.translate(-60, b ? -38 : -43); g.drawImage(a, 0, -10, 120, 120); if (b) g.drawImage(b, -10, -32, 140, 142); g.restore()
        g.strokeStyle = ring; g.lineWidth = Math.max(1.4, at * 0.11); g.beginPath(); g.arc(0, 0, at, 0, TAU); g.stroke(); hechas.set(id, c)
      }
      const s = (at * 2 + 4) * r / at; ctx.drawImage(c, x - s / 2, y - s / 2, s, s); return true
    },
  }
}

// ---------- Miguel y Claudia de cuerpo entero ----------
// Medidas propias: los pies en 0,0, la barbilla a 59 y la coronilla a unos 118 (con gorro, más). CAB y CUE llevan el lienzo del muñeco a esas medidas.
const CAB = [1.12, 1.12, -67.2, -130.8], CUE = [0.6, 0.86, -36, -115.5], MIO = 0.8 // MIO: para que el conjunto mida unos 100
// a: brazo de delante; b: el de atrás, cada uno [codo, mano]. p: pies [atrás, delante] con lo que sube cada uno. g: inclinación. movil: en qué mano
const POSE = {
  idle: { a: [[23, -36], [9, -31]], b: [[-23, -36], [-5, -30]], movil: [3, -36, 0] },
  lanza: { a: [[32, -48], [45, -60]], b: [[-26, -38], [-27, -26]], p: [[-12, 0], [13, 0]], g: 0.08, movil: [48, -67, 0.4] },
  salta: { a: [[37, -58], [40, -88]], b: [[-37, -58], [-40, -88]], p: [[-17, 5], [17, 5]], movil: [42, -98, 0.2] },
  susto: { a: [[31, -44], [25, -66]], b: [[-31, -44], [-25, -66]], p: [[-8, 0], [8, 0]], encima: true },
  corre1: { a: [[33, -50], [52, -64]], b: [[-31, -44], [-37, -28]], p: [[-20, 11], [18, 1]], g: 0.1 },
  corre2: { a: [[33, -51], [52, -66]], b: [[-26, -38], [-18, -28]], p: [[-7, 2], [6, 9]], g: 0.1 },
  corre3: { a: [[33, -50], [52, -64]], b: [[-24, -38], [-10, -34]], p: [[17, 1], [-19, 12]], g: 0.1 },
  vuela: { a: [[34, -53], [52, -70]], b: [[-35, -52], [-45, -60]], p: [[-19, 9], [15, 15]], g: 0.05 },
  golpe: { a: [[33, -54], [44, -76]], b: [[-34, -56], [-45, -70]], p: [[-6, 0], [20, 9]], g: -0.22 },
  manta: { a: [[28, -42], [43, -46]], b: [[8, -36], [40, -40]], p: [[-13, 0], [9, 0]], g: -0.05 },
  manta2: { a: [[28, -42], [43, -46]], b: [[8, -36], [40, -40]], p: [[-4, 6], [14, 1]], g: -0.05 },
}
export const ANTORCHA = [56 * MIO, -72 * MIO] // dónde queda la mano que lleva la llama al correr
const pieza = (k, mood, look) => {
  const m = capas(k, mood, look), CARA = '-15 -45 150 155'
  return { detras: m.detras ? img(svg(CARA, 450, 465, m.defs + m.detras)) : null, cue: img(svg('0 -10 120 120', 360, 360, m.defs + m.cuerpo)), cab: img(svg(CARA, 450, 465, m.defs + m.cabeza)), gorro: look.gorro && gorroSrc(look.gorro) ? img(gorroSrc(look.gorro)) : null, manga: m.manga, mano: m.piel, traje: m.traje }
}
const ENTERO = { noel: 1, astronauta: 1, heroe: 1, mago: 1, chandal: 1, lentejuelas: 1, esmoquin: 1, diamantes: 1, manto: 1 } // trajes con el pantalón a juego
const CASO = { miguel: '#2f7fd6', claudia: '#ff6fa8' }, ZAPATO = { miguel: '#f4f1ea', claudia: '#ff7ab0' }
const tubo = (g, l, w, c) => { g.lineCap = g.lineJoin = 'round'; for (const [q, col] of [[w + 3.2, TINTA], [w, c]]) { g.strokeStyle = col; g.lineWidth = q; g.beginPath(); g.moveTo(...l[0]); g.quadraticCurveTo(...l[1], ...l[2]); g.stroke() } }
const pon = (g, i, [sx, sy, tx, ty], x, y, w, h) => i && g.drawImage(i, x * sx + tx, y * sy + ty, w * sx, h * sy)
function monta(g, k, F, P) {
  const pies = P.p || [[-10, 0], [10, 0]], pant = ENTERO[F.traje] ? F.manga : mix(F.manga, '#1b1c2e', 0.68)
  pies.forEach(([x, alza], i) => {
    const s = i ? 1 : -1, y = -alza; tubo(g, [[s * 9, -27], [(s * 9 + x) / 2 + 3, -15 - alza * 0.6], [x, y - 7]], 11, pant)
    g.save(); g.translate(x, y); g.rotate(alza > 7 ? (x < 0 ? 0.6 : -0.3) : 0); g.fillStyle = ZAPATO[k]; g.strokeStyle = TINTA; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-8, -7); g.quadraticCurveTo(-1, -12, 5, -7.5); g.quadraticCurveTo(13, -6.5, 13, -1); g.lineTo(13, 0.5); g.lineTo(-8, 0.5); g.closePath(); g.fill(); g.stroke(); g.restore()
  })
  g.save(); g.translate(0, -24); g.rotate(P.g || 0); g.translate(0, 24 - Math.min(pies[0][1], pies[1][1]))
  const brazo = ([codo, mano], s) => { tubo(g, [[s * 16, -49], codo, mano], 9.5, F.manga); g.fillStyle = F.mano; g.strokeStyle = TINTA; g.lineWidth = 1.6; g.beginPath(); g.arc(mano[0], mano[1], 6, 0, TAU); g.fill(); g.stroke() }
  const movil = () => { if (!P.movil) return; const [x, y, r] = P.movil; g.save(); g.translate(x, y); g.rotate(r); g.lineWidth = 1.6; g.strokeStyle = TINTA; g.fillStyle = CASO[k]; g.beginPath(); g.roundRect(-8, -12, 16, 24, 4); g.fill(); g.stroke(); g.fillStyle = '#dff6ff'; g.fillRect(-5.5, -8.5, 11, 16); g.fillStyle = '#ff7a1f'; g.beginPath(); g.arc(0, 0, 3.4, 0, TAU); g.fill(); g.restore() }
  pon(g, F.detras, CAB, -15, -45, 150, 155); brazo(P.b, -1); pon(g, F.cue, CUE, 0, -10, 120, 120); if (P.a[1][0] < 20) brazo(P.b, -1)
  if (!P.encima) { movil(); brazo(P.a, 1) }
  g.save(); g.translate(0, -60); g.rotate((P.g || 0) * -0.4); g.translate(0, 60); pon(g, F.cab, CAB, -15, -45, 150, 155); pon(g, F.gorro, CAB, -10, -32, 140, 142); g.restore()
  if (P.encima) { brazo(P.a, 1); brazo(P.b, -1) }
  g.restore()
}
const MOODS = ['idle', 'happy', 'ay']
export function cargarDuo() { const L = losLooks(); for (const k of ['miguel', 'claudia']) MOODS.forEach((m) => pieza(k, m, L[k] || {})) }
// big: lo más grande que se va a dibujar. Devuelve la función que dibuja a uno con los pies en x, y
export function makeDuo(dpr, big) {
  const L = losLooks(), hechas = {}, BW = 132, BH = 150, OX = 66, OY = 140, z = dpr * big
  const hace = (k, pose, mood) => {
    const F = pieza(k, mood, L[k] || {}); if (![F.detras, F.cue, F.cab, F.gorro].every(lista)) return null
    const c = document.createElement('canvas'); c.width = Math.ceil(BW * z); c.height = Math.ceil(BH * z); const g = c.getContext('2d'); g.scale(z, z); g.translate(OX, OY); g.scale(MIO, MIO); monta(g, k, F, POSE[pose]); return c
  }
  return (ctx, k, pose, mood, x, y, s, { flip = false, rot = 0, sy = 1 } = {}) => {
    const m = gesto(mood), id = k + pose + m, c = hechas[id] || (hechas[id] = hace(k, pose, m)); if (!c) return
    ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot); ctx.scale(flip ? -1 : 1, sy); ctx.drawImage(c, -OX * s, -OY * s, BW * s, BH * s); ctx.restore()
  }
}

// Los dos con la llama en medio, para la portada (SVG)
export function portadaDuo() {
  const L = losLooks(), t = (d, w, c) => `<path d="${d}" stroke="${TINTA}" stroke-width="${w + 3}" fill="none" stroke-linecap="round"/><path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linecap="round"/>`
  const pers = (k, x, s) => {
    const look = L[k] || {}, m = capas(k, 'happy', look), pant = ENTERO[m.traje] ? m.manga : mix(m.manga, '#1b1c2e', 0.68), go = gorroSrc(look.gorro)
    const im = (src, [sx, sy, tx, ty], a, b, w, h) => `<image href="${src.replace(/&/g, '&amp;').replace(/"/g, '&quot;')}" x="${a * sx + tx}" y="${b * sy + ty}" width="${w * sx}" height="${h * sy}" preserveAspectRatio="none"/>`, pie = (px) => `<path d="M${px - 8} -7 Q${px - 1} -12 ${px + 5} -7.500 Q${px + 13} -6.500 ${px + 13} .5 H${px - 8}Z" fill="${ZAPATO[k]}" stroke="${TINTA}" stroke-width="1.600"/>`
    return `<g transform="translate(${x} 264) scale(${1.7 * s} 1.7)">${t('M-9 -27 L-10 -8', 11, pant)}${t('M9 -27 L10 -8', 11, pant)}${pie(-10)}${pie(10)}${m.detras ? im(svg('-15 -45 150 155', 600, 620, m.defs + m.detras), CAB, -15, -45, 150, 155) : ''}${t('M-16 -49 Q-31 -44 -30 -30', 9.5, m.manga)}<circle cx="-30" cy="-29" r="6" fill="${m.piel}" stroke="${TINTA}" stroke-width="1.600"/>${im(svg('0 -10 120 120', 480, 480, m.defs + m.cuerpo), CUE, 0, -10, 120, 120)}${t('M16 -49 Q33 -46 41 -62', 9.5, m.manga)}<circle cx="41" cy="-63" r="6" fill="${m.piel}" stroke="${TINTA}" stroke-width="1.600"/>${im(svg('-15 -45 150 155', 600, 620, m.defs + m.cabeza), CAB, -15, -45, 150, 155)}${go ? im(go, CAB, -10, -32, 140, 142) : ''}</g>`
  }
  const lla = (r, c) => `<path transform="scale(${r})" d="M0 .95C.72 .95 1 .45 .93 -.05C.88 -.42 .7 -.55 .68 -1C.45 -.8 .42 -.7 .36 -.6C.4 -1.02 .18 -1.3 .06 -1.76C-.06 -1.25 -.44 -1.05 -.46 -.6C-.55 -.7 -.62 -.8 -.7 -1.08C-.78 -.6 -.96 -.4 -.95 0C-1 .5 -.72 .95 0 .95Z" fill="${c}"/>`
  return svg('-12 -76 424 346', 848, 692, `<defs><radialGradient id="z"><stop offset="0" stop-color="#ffb43c" stop-opacity=".75"/><stop offset="1" stop-color="#ffb43c" stop-opacity="0"/></radialGradient></defs><circle cx="200" cy="140" r="135" fill="url(#z)"/>
  <g transform="translate(200 176)">${lla(66, '#f0451f')}<g transform="translate(0 11)">${lla(50, '#ff9a2e')}<g transform="translate(0 11)">${lla(34, '#ffe066')}</g></g><g fill="#3a0f1a"><ellipse cx="-21" cy="10" rx="8" ry="11"/><ellipse cx="21" cy="10" rx="8" ry="11"/></g><circle cx="-18" cy="6" r="3.300" fill="#fff"/><circle cx="24" cy="6" r="3.300" fill="#fff"/><path d="M-13 25 A13 13 0 0 0 13 25Z" fill="#8a1a2e"/></g>${pers('miguel', 88, 1)}${pers('claudia', 312, -1)}`)
}
