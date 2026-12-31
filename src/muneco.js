import { mix, miguelHead } from './games/miguelArt'

// El muñeco de cada uno, por piezas, para poder cambiarle el pelo, los complementos y la ropa. Quien no ha tocado nada
// sigue saliendo con su archivo de assets/caras; esto solo se usa con piezas compradas. Las formas originales son las de games/paulaArt.jsx.
// Cabeza: 100×100 centrada en 50,50. Cuerpo: lienzo 0 -10 120 120.
const INK = '#2a1a10', SKIN = '#f6cfac', SKIN_D = '#e3ad86', BLUSH = '#f59a9a'
const oscuro = (c, k = 0.24) => mix(c, '#000000', k), claro = (c, k = 0.45) => mix(c, '#ffffff', k)
const P = (d, fill, extra = '') => `<path d="${d}" fill="${fill}" ${extra}/>`
const L = (d, stroke, w, extra = '') => `<path d="${d}" stroke="${stroke}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`
const N = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('')
const both = (f) => f(39) + f(61)
const BORDE = 'stroke="#3a2418" stroke-opacity=".45" stroke-width="1.6" stroke-linejoin="round"'

// ---------- colores ----------
// c: el color; g: degradado (de arriba abajo, o en diagonal si dg)
export const COLOR = {
  negro: { n: 'Negro', c: '#1f1a1c' }, castano: { n: 'Castaño', c: '#6b3d22' }, rubio: { n: 'Rubio', c: '#e2b04a' }, pelirrojo: { n: 'Pelirrojo', c: '#c4521f' }, canas: { n: 'Canas', c: '#b9bcc6' }, platino: { n: 'Platino', c: '#f1e6c8' },
  chocolate: { n: 'Castaño oscuro', c: '#42261a' }, avellana: { n: 'Castaño claro', c: '#9c6a3e' }, trigo: { n: 'Rubio oscuro', c: '#b98d4f' }, ceniza: { n: 'Rubio ceniza', c: '#cdbb95' }, caoba: { n: 'Caoba', c: '#7c2a26' }, cobrizo: { n: 'Cobrizo', c: '#a8552c' }, mechas: { n: 'Mechas rubias', c: '#a9743c', g: ['#5a3420', '#a06a38', '#ecc468'] },
  rojo: { n: 'Rojo', c: '#dc2a3f' }, rosa: { n: 'Rosa', c: '#ff74ae' }, naranja: { n: 'Naranja', c: '#ff8a2b' }, amarillo: { n: 'Amarillo', c: '#ffcf33' }, verde: { n: 'Verde', c: '#2fa45a' }, turquesa: { n: 'Turquesa', c: '#22bfb4' }, azul: { n: 'Azul', c: '#2f72d6' }, morado: { n: 'Morado', c: '#8a4bd0' }, blanco: { n: 'Blanco', c: '#f5f1ea' },
  fuego: { n: 'Fuego', c: '#f0601c', g: ['#ffd43b', '#ff7a1c', '#d81e2c'] }, sirena: { n: 'Sirena', c: '#4a86d8', g: ['#ff8fd0', '#8f6bf0', '#22c7c0'] },
  galaxia: { n: 'Galaxia', c: '#4b2a9a', g: ['#0f1440', '#5a2bb0', '#e04fb8', '#25206a'], dg: 1 }, neon: { n: 'Neón', c: '#19d98b', g: ['#c6ff2e', '#19f0a0', '#12c8ff'] },
  oro: { n: 'Oro macizo', c: '#dc9d1c', g: ['#fff3b0', '#ffc93a', '#b97a06'], dg: 1 }, arcoiris: { n: 'Arcoíris', c: '#b04fc0', g: ['#ff4d5e', '#ff9d2e', '#ffe04a', '#3fc46a', '#3f9bff', '#a45cf0'], dg: 1 },
}
export const muestra = (k) => { const x = COLOR[k]; return x.g ? `linear-gradient(${x.dg ? 135 : 180}deg, ${x.g.join(', ')})` : x.c }
// Color listo para pintar: f = relleno, c = tono liso para sacar sombras y luces, defs = el degradado si lo hay
function tinta(k, id, base) {
  const x = COLOR[k]
  if (!x) return { f: base, c: base, defs: '' }
  if (!x.g) return { f: x.c, c: x.c, defs: '' }
  return { f: `url(#${id})`, c: x.c, defs: `<linearGradient id="${id}" x1="0" y1="0" x2="${x.dg || 0}" y2="1">${x.g.map((s, i) => `<stop offset="${(i / (x.g.length - 1)).toFixed(2)}" stop-color="${s}"/>`).join('')}</linearGradient>` }
}

// ---------- peinados ----------
// b: lo que va por detrás del cuerpo; f: lo que cae sobre la frente. t = tinta
const rizo = (d) => L(d, '#fff', 1.8, 'stroke-opacity=".2"')
const LARGO = (t) => P('M20 46 Q16 92 30 96 H70 Q84 92 80 46Z', t.f)
const FLEQUILLO = (t) => P('M21 48 Q22 20 50 20 Q78 20 79 48 Q70 36 50 36 Q30 36 21 48Z', t.f)
const RAYA = (t) => P('M21 50 Q20 20 52 20 Q80 22 79 46 Q66 30 46 34 Q30 38 21 50Z', t.f)
const RAPADO = (t) => P('M22 42 Q22 20 50 19 Q78 20 78 42 Q66 30 50 30 Q34 30 22 42Z', t.f)
const CORTO = (t) => P('M20 46 Q16 18 48 16 Q82 16 80 44 Q76 32 64 30 Q56 36 44 31 Q32 34 24 48Z', t.f)
const CORTINA = (t) => P('M20 55 Q16 19 50 18.500 Q84 19 80 55 Q78 37 50 25 Q22 37 20 55Z', t.f)
const TIRANTE = (t) => P('M21 47 Q20 19 50 18.500 Q80 19 79 47 Q72 31 50 28.500 Q28 31 21 47Z', t.f) + L('M34 28 Q40 21 48 20.500 M66 28 Q61 21 54 20.500', oscuro(t.c), 1.4, 'opacity=".5"')
const goma = (x, y) => `<circle cx="${x}" cy="${y}" r="3.6" fill="#ffd45a" ${BORDE}/>`
const CORTE = {
  rapado: { n: 'Rapado', f: RAPADO }, corto: { n: 'Corto', f: CORTO }, raya: { n: 'De lado', f: RAYA },
  revuelto: { n: 'Recién levantado', f: (t) => P('M20 46 Q12 18 46 14 Q84 12 82 42 Q78 38 74 40 Q72 28 60 28 Q62 34 54 32 Q48 24 40 30 Q36 26 30 32 Q24 34 24 48Z', t.f) },
  calvo: { n: 'Bola de billar', f: () => L('M36 29 Q42 24 50 24', '#fff', 3.4, 'opacity=".75"') },
  melena: { n: 'Melena', b: LARGO, f: (t) => P('M21 50 Q20 22 50 20 Q80 22 79 50 Q72 34 60 32 Q52 40 40 34 Q28 38 21 50Z', t.f) },
  flequillo: { n: 'Con flequillo', b: LARGO, f: FLEQUILLO },
  bob: { n: 'Media melena', b: (t) => P('M19 44 Q17 74 26 76 H74 Q83 74 81 44Z', t.f), f: FLEQUILLO },
  coleta: { n: 'Coleta', b: (t) => P('M74 30 Q98 40 90 74 Q84 62 78 46Z', t.f), f: FLEQUILLO },
  mono: { n: 'Moño', b: (t) => `<circle cx="50" cy="16" r="11" fill="${t.f}"/>`, f: RAYA },
  trenzas: { n: 'Trenzas', b: (t) => [1, -1].map((s) => `<g transform="translate(50 0) scale(${s} 1)">${P('M24 44 Q36 46 34 58 Q39 64 35 71 Q39 78 35 84 Q37 90 32 98 Q26 91 28 84 Q24 78 28 71 Q23 64 27 58Z', t.f, BORDE)}${L('M27 60 q4 3 7 -1 M28 73 q4 3 7 -1 M28 85 q4 3 7 -1', oscuro(t.c), 1.6)}${goma(31.5, 91)}</g>`).join(''), f: FLEQUILLO },
  coletas: { n: 'Dos coletas', b: (t) => [1, -1].map((s) => `<g transform="translate(50 0) scale(${s} 1)">${P('M24 30 Q46 14 47 40 Q50 62 38 76 Q38 58 32 48 Q28 42 24 40Z', t.f)}${goma(26, 32)}</g>`).join(''), f: FLEQUILLO },
  princesa: { n: 'Dos moños', b: (t) => `<g fill="${t.f}"><circle cx="24" cy="21" r="12.500"/><circle cx="76" cy="21" r="12.500"/></g>${L('M18 21 q3 -7 9 -5 M70 17 q6 -3 9 4', oscuro(t.c), 1.8)}`, f: FLEQUILLO },
  rizos: { n: 'Rizos', b: (t) => P('M50 13 Q23 11 19 33 Q11 39 15 49 Q7 57 14 66 Q8 76 17 83 Q17 95 30 93 Q37 99 45 94 H55 Q63 99 70 93 Q83 95 83 83 Q92 76 86 66 Q93 57 85 49 Q89 39 81 33 Q77 11 50 13Z', t.f) + rizo('M18 58 q5 5 0 10 q-3 6 3 11 M82 58 q-5 5 0 10 q3 6 -3 11 M27 82 q5 2 6 7 M73 82 q-5 2 -6 7'), f: (t) => P('M21 51 Q14 43 20 35 Q18 23 32 20 Q40 11 52 15 Q65 10 71 20 Q82 23 80 35 Q86 43 79 51 Q79 42 73 41 Q74 34 66 34 Q60 28 53 32 Q48 37 41 35 Q33 35 32 41 Q25 42 21 51Z', t.f) + rizo('M28 30 q6 -8 15 -7 M57 21 q8 -2 13 6 q5 3 5 9 M24 36 q-3 4 0 8') },
  mullet: { n: 'Mullet', b: (t) => P('M20 42 Q15 74 20 88 L28 81 L34 92 L42 83 L50 93 L58 83 L66 92 L72 81 L80 88 Q85 74 80 42Z', t.f), f: (t) => P('M20 46 Q14 14 50 13 Q86 14 80 46 Q77 38 73 36 L68 41 L62 33 L56 40 L50 32 L44 40 L38 33 L32 41 L27 36 Q23 38 20 46Z', t.f) },
  tupe: { n: 'Tupé', f: (t) => P('M20.500 48 Q16 26 28 21 Q18 4 46 3 Q80 0 84 17 Q83 25 76 27 Q80 34 79.500 48 Q77 37 71 33 Q52 37 30 32 Q23 38 20.500 48Z', t.f) + L('M30 19 Q42 8 68 10 M33 26 Q50 17 74 20', claro(t.c, 0.35), 2, 'opacity=".7"') },
  cresta: { n: 'Cresta', b: (t) => P('M34 30 L26 8 L38 14 L37 -5 L48 8 L54 -7 L60 9 L70 -4 L66 16 L77 11 L66 32Z', t.f, BORDE), f: (t) => `<g opacity=".32">${RAPADO({ f: t.c })}</g>${P('M37 30 Q36 18 50 16 Q64 18 63 30 L58 26 L54 35 L50 27 L46 35 L42 26Z', t.f)}` },
  medio: { n: 'Raya en medio', b: LARGO, f: CORTINA },
  ondas: { n: 'Ondas', b: (t) => P('M50 17 Q20 17 18 42 Q10 51 16 60 Q8 68 15 77 Q9 87 18 92 Q27 99 34 93 H66 Q73 99 82 92 Q91 87 85 77 Q92 68 84 60 Q90 51 82 42 Q80 17 50 17Z', t.f), f: (t) => P('M20.500 52 Q14 19 50 18 Q86 19 79.500 52 Q78 41 69 38 Q58 36 47 26 Q43 37 32 38 Q23 41 20.500 52Z', t.f) + L('M53 23 Q60 31 71 33 M41 24 Q36 32 28 34', claro(t.c, 0.3), 1.8, 'opacity=".6"') },
  alta: { n: 'Coleta alta', b: (t) => P('M52 15 Q64 -8 82 4 Q99 18 91 54 Q88 64 80 68 Q85 46 76 32 Q67 19 54 21Z', t.f), f: (t) => TIRANTE(t) + goma(60, 15) },
  semi: { n: 'Semirrecogido', b: (t) => LARGO(t) + `<circle cx="50" cy="13" r="9" fill="${t.f}"/>`, f: TIRANTE },
  pixie: { n: 'Pixie', f: (t) => P('M20 53 Q13 16 52 15 Q87 17 80 52 L76.500 41 Q74 34 70 31 Q51 41 31 36 L24.500 43Z', t.f) + L('M66 21 Q48 33 30 31', claro(t.c, 0.3), 1.8, 'opacity=".6"') },
  surfero: { n: 'Surfero', b: (t) => P('M18 42 Q12 64 19 72 Q26 78 34 72 H66 Q74 78 81 72 Q88 64 82 42Z', t.f), f: CORTINA },
  ricitos: { n: 'Rizado corto', f: (t) => P('M20 49 Q12 42 17.500 35 Q13 26 23 22 Q25 12 37 13.500 Q44 6 52 11.500 Q62 6 68 13.500 Q79 12 80 23 Q88 28 82.500 36 Q87 43 80 49 Q80 40 74 38.500 Q73 31 66 33 Q60 27 54 32 Q47 27 42 33 Q34 30 31 37 Q23 38 20 49Z', t.f) + rizo('M27 29 q2 -7 9 -6 M44 21 q4 -6 10 -2 M62 22 q8 -2 9 6') },
  degradado: { n: 'Degradado', f: (t) => `<g opacity=".4">${P('M21.500 47 Q19 23 50 21 Q81 23 78.500 47 Q76.500 38 73 32 H27 Q23.500 38 21.500 47Z', t.c)}</g>` + P('M26 33.500 Q22 13 48 13 Q78 11 74 33.500 Q63 27 50 29.500 Q37 27 26 33.500Z', t.f) },
  entradas: { n: 'Entradas', f: (t) => P('M21.500 46 Q18 19 50 18.500 Q82 19 78.500 46 Q77 34 70 28.500 Q64 24 60 27.500 Q56 33 50 33 Q44 33 40 27.500 Q36 24 30 28.500 Q23 34 21.500 46Z', t.f) },
  llamas: { n: 'En llamas', b: (t) => P('M18 50 Q4 34 16 18 Q18 26 23 25 Q18 4 36 -6 Q34 6 42 6 Q46 -4 58 -8 Q54 4 63 6 Q72 4 74 -5 Q88 10 79 24 Q86 24 87 15 Q96 36 82 50Z', t.f, BORDE), f: (t) => P('M20 48 Q18 26 30 20 Q30 28 37 29 Q38 18 50 14 Q50 26 58 28 Q64 26 65 18 Q82 28 80 48 Q74 38 68 38 L60 33 L52 39 L44 33 L35 39 Q25 40 20 48Z', t.f) },
  medusa: { n: 'Medusa', b: (t) => [['M34 28 Q18 22 20 10 Q22 0 12 -2', 12, -2], ['M42 22 Q32 10 38 2 Q42 -4 34 -8', 34, -8], ['M56 22 Q66 10 58 2 Q54 -4 63 -9', 63, -9], ['M66 28 Q84 22 80 10 Q78 0 89 -1', 89, -1], ['M24 42 Q6 44 10 58 Q14 68 4 74', 4, 74], ['M76 42 Q94 44 90 58 Q86 68 96 74', 96, 74]].map(([q, x, y]) => L(q, oscuro(t.c), 9.5) + L(q, t.f, 7) + `<ellipse cx="${x}" cy="${y}" rx="6" ry="5" fill="${t.f}" ${BORDE}/><circle cx="${x - 2}" cy="${y - 1}" r="1.200" fill="#fff"/><circle cx="${x + 2}" cy="${y - 1}" r="1.200" fill="#fff"/>`).join(''), f: FLEQUILLO },
  afro: { n: 'Afro', b: (t) => P(`M50 -5 ${N(13, (i) => { const a = -Math.PI / 2 + ((i + 1) / 13) * 2 * Math.PI, m = a - Math.PI / 13; return `Q${(50 + 48 * Math.cos(m)).toFixed(1)} ${(35 + 45 * Math.sin(m)).toFixed(1)} ${(50 + 41 * Math.cos(a)).toFixed(1)} ${(35 + 40 * Math.sin(a)).toFixed(1)} ` })}Z`, t.f), f: (t) => P('M20 50 Q16 18 50 17 Q84 18 80 50 Q79 42 74 39 Q70 32 63 33 Q57 28 50 32 Q43 28 37 33 Q30 32 26 39 Q21 42 20 50Z', t.f) + rizo('M22 12 q5 -7 12 -7 M58 -1 q9 1 13 7 M14 34 q-2 6 1 11 M85 30 q3 5 1 11') },
}

// ---------- complementos de la cabeza ----------
// c: su color de serie. Los que no llevan nombre son el original de alguien: se pueden teñir, pero no se venden.
const copos = [[32, 22], [48, 15], [64, 18], [74, 30], [40, 28], [58, 26]].map(([x, y]) => `M${x} ${y - 3} V${y + 3} M${x - 3} ${y - 2} L${x + 3} ${y + 2} M${x + 3} ${y - 2} L${x - 3} ${y + 2}`).join(' ')
const COMP = {
  casco: { c: '#f2c230', d: (t) => P('M18 40 Q18 10 50 9 Q82 10 82 40Z', t.f, `stroke="${oscuro(t.c)}" stroke-width="1.5"`) + P('M12 40 H88 Q90 46 82 46 H18 Q10 46 12 40Z', oscuro(t.c, 0.12)) + L('M50 11 V40', oscuro(t.c), 3) + P('M41 18 h18 l-3 13 h-12z', '#d6283b', 'stroke="#fff" stroke-width="1.2"') },
  ejercito: { c: '#3f5a2a', d: (t) => P('M22 40 Q22 30 50 30 Q78 30 78 40Z', '#4a3220') + `<ellipse cx="50" cy="24" rx="35" ry="12" fill="${t.f}"/>` + P('M20 26 Q20 34 50 34 Q80 34 80 26 L80 32 Q80 40 50 40 Q20 40 20 32Z', oscuro(t.c)) + P('M28 38 Q50 48 72 38 L68 34 Q50 40 32 34Z', '#1d1d1d') + '<rect x="28" y="31" width="44" height="3" fill="#f4c430"/><circle cx="50" cy="22" r="6" fill="#f4c430" stroke="#b8902a"/><rect x="63" y="17" width="10" height="2.4" fill="#c60b1e"/><rect x="63" y="19.4" width="10" height="2.4" fill="#ffc400"/><rect x="63" y="21.8" width="10" height="2.4" fill="#c60b1e"/>' },
  costal: { c: '#f3ead6', d: (t) => [P('M18 46 Q14 14 50 12 Q86 14 82 46 Q78 30 50 28 Q22 30 18 46Z', t.f, `stroke="${oscuro(t.c, 0.14)}" stroke-width="1.5"`), P('M78 36 Q96 50 90 84 L80 82 Q84 56 74 42Z', t.f, `stroke="${oscuro(t.c, 0.14)}" stroke-width="1.5"`), L('M24 32 Q50 22 76 32', '#6b1f5a', 3)].join('') },
  mickey: { c: '#1b1b1b', d: (t, own) => `<circle cx="22" cy="18" r="11" fill="${t.f}"/><circle cx="78" cy="18" r="11" fill="${t.f}"/>` + (own ? '' : `<circle cx="22" cy="18" r="6" fill="${claro(t.c)}"/><circle cx="78" cy="18" r="6" fill="${claro(t.c)}"/>`) + P('M40 20 l10 5 l10 -5 v11 l-10 -5 l-10 5z', '#e63946') + '<circle cx="50" cy="25.5" r="2.4" fill="#fff"/>' },
  quirofano: { c: '#3fa7d6', d: (t) => P('M17 44 Q15 10 50 8 Q85 10 83 44 Q74 32 50 32 Q26 32 17 44Z', t.f, `stroke="${oscuro(t.c, 0.2)}" stroke-width="1.5"`) + L(copos, t.c === COLOR.blanco.c ? '#6cb8e0' : '#fff', 1.3, 'opacity=".9"') },
  vuelo: { c: '#20366e', d: (t) => P('M28 24 Q50 10 74 22 L74 30 Q50 22 28 32Z', t.f) + '<rect x="54" y="18" width="9" height="4" rx="1" fill="#f4c430"/>' },
  lazo: { n: 'Lazo', c: '#ff70a6', d: (t) => P('M62 18 l13 -8 v17z M62 18 l-11 -8 v17z', t.f) + `<circle cx="62" cy="18" r="3.5" fill="${oscuro(t.c, 0.16)}"/>` },
  flor: { n: 'Flor', c: '#e63946', d: (t) => `<g transform="translate(74 28)"><circle r="6" fill="${oscuro(t.c, 0.08)}"/><circle r="6" cx="-6" cy="4" fill="${t.f}"/><circle r="6" cx="4" cy="6" fill="${oscuro(t.c, 0.18)}"/><circle r="2.4" cx="-1" cy="3" fill="${t.c === COLOR.amarillo.c ? '#a85f00' : '#ffd166'}"/></g>` },
  boina: { n: 'Boina', c: '#1d2d50', d: (t) => P('M18 30 Q24 8 52 10 Q82 12 78 28 Q50 20 18 30Z', t.f) + L('M50 10 q2 -6 6 -6', oscuro(t.c, 0.1), 3) },
  diadema: { n: 'Diadema', c: '#8a4bd0', d: (t) => L('M21 41 Q24 15 50 15 Q76 15 79 41', oscuro(t.c), 7.5) + L('M21 41 Q24 15 50 15 Q76 15 79 41', t.f, 5) },
  cinta: { n: 'Cinta de correr', c: '#dc2a3f', d: (t) => P('M20.500 43 Q22 34 25 32 Q50 25 75 32 Q78 34 79.500 43 Q50 34 20.500 43Z', t.f, BORDE) + L('M24 38.500 Q50 30.500 76 38.500', '#fff', 1.6, 'opacity=".75"') },
  gorra: { n: 'Gorra', c: '#2f72d6', d: (t) => P('M19 38 Q19 11 50 11 Q81 11 81 38Z', t.f, BORDE) + P('M17 35 Q50 24 83 35 Q93 41 90 44.500 Q50 32 10 44.500 Q7 41 17 35Z', oscuro(t.c, 0.2), BORDE) + `<circle cx="50" cy="12" r="3" fill="${oscuro(t.c, 0.2)}"/>${L('M34 14 Q29 21 28 30 M66 14 Q71 21 72 30', oscuro(t.c, 0.2), 1.4)}` },
  lana: { n: 'Gorro de lana', c: '#2fa45a', d: (t) => `<circle cx="50" cy="5" r="8.500" fill="${claro(t.c, 0.7)}" ${BORDE}/>` + P('M19 36 Q17 9 50 8 Q83 9 81 36Z', t.f, BORDE) + `<rect x="15.500" y="30" width="69" height="12.500" rx="6" fill="${claro(t.c, 0.55)}" ${BORDE}/>` + L(N(8, (i) => `M${23 + i * 7.7} 32.500 v7.500 `), oscuro(t.c, 0.05), 1.5, 'opacity=".55"') },
  gato: { n: 'Orejas de gato', c: '#1f1a1c', d: (t) => L('M22 40 Q25 17 50 17 Q75 17 78 40', oscuro(t.c), 3.4) + [1, -1].map((s) => `<g transform="translate(50 0) scale(${s} 1)">${P('M10 19 L25 -3 L32 28 Q22 19 10 19Z', t.f, BORDE)}${P('M16 17.500 L24 5 L28 22 Q22 18 16 17.500Z', '#ffb3c7')}</g>`).join('') },
  cascos: { n: 'Cascos de música', c: '#ff74ae', d: (t) => L('M18 48 Q15 9 50 9 Q85 9 82 48', oscuro(t.c), 7) + L('M18 48 Q15 9 50 9 Q85 9 82 48', t.f, 4.4) + [18, 82].map((x) => `<rect x="${x - 6.5}" y="40" width="13" height="23" rx="6.500" fill="${t.f}" ${BORDE}/><rect x="${x - 2.5}" y="45" width="5" height="13" rx="2.500" fill="${claro(t.c)}"/>`).join('') },
  aros: { n: 'Pendientes de aro', c: '#ffc93a', d: (t) => [20, 80].map((x) => `<circle cx="${x}" cy="65" r="5.600" fill="none" stroke="${oscuro(t.c, 0.35)}" stroke-width="3.400"/><circle cx="${x}" cy="65" r="5.600" fill="none" stroke="${t.f}" stroke-width="2"/>`).join('') },
  perlas: { n: 'Perlas', c: '#f5f1ea', d: (t) => [20, 80].map((x) => `<circle cx="${x}" cy="61" r="3.800" fill="${t.f}" ${BORDE}/><circle cx="${x - 1.2}" cy="59.800" r="1.100" fill="#fff"/>`).join('') },
  halo: { n: 'Angelito', c: '#ffcf33', d: (t) => `<ellipse cx="50" cy="1" rx="24" ry="6.500" fill="none" stroke="${oscuro(t.c, 0.3)}" stroke-width="6"/><ellipse cx="50" cy="1" rx="24" ry="6.500" fill="none" stroke="${t.f}" stroke-width="3.600"/>` },
  cuernos: { n: 'Diablillo', c: '#dc2a3f', d: (t) => [1, -1].map((s) => `<g transform="translate(50 0) scale(${s} 1)">${P('M12 21 Q26 16 27 -4 Q42 14 28 31 Q21 24 12 21Z', t.f, BORDE)}${L('M29 8 Q31 15 27 22', claro(t.c), 2, 'opacity=".7"')}</g>`).join('') },
  unicornio: { n: 'Unicornio', c: '#ff74ae', d: (t) => P('M43 21 L51 -6 L58 21Z', '#ffd45a', BORDE) + L('M45.500 14 L56 10 M48 6 L54 3', '#b97a06', 1.8) + [1, -1].map((s) => `<g transform="translate(50 0) scale(${s} 1)">${P('M19 20 L31 3 L33 27 Q26 21 19 20Z', '#fff', BORDE)}${P('M23 19 L29.500 9 L30.500 22 Q27 20 23 19Z', t.f)}</g>`).join('') + N(5, (i) => `<circle cx="${30 + i * 10}" cy="${[26, 21, 20, 21, 26][i]}" r="5" fill="${i % 2 ? claro(t.c) : t.f}"/>`) },
  corona: { n: 'Corona de flores', c: '#ff74ae', d: (t) => L('M20 38 Q25 17 50 17 Q75 17 80 38', '#2f8a4a', 3.4) + N(7, (i) => { const a = Math.PI * (1.03 - (i + 0.25) * 0.147), x = 50 - 31 * Math.cos(Math.PI - a) * -1, y = 41 - 25 * Math.sin(a), k = i % 2 ? '#fff6ea' : t.c; return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${i === 3 ? 1.15 : 1})">${N(5, (j) => `<circle cx="${(4 * Math.cos(j * 1.257)).toFixed(1)}" cy="${(4 * Math.sin(j * 1.257)).toFixed(1)}" r="3.500" fill="${k}"/>`)}<circle r="2.600" fill="#ffd166"/></g>` }) },
}

// ---------- cara ----------
const iris = (col) => (x) => `<ellipse cx="${x}" cy="50" rx="5.400" ry="5.800" fill="#fff"/><circle cx="${x}" cy="50.300" r="4.200" fill="${col}"/><circle cx="${x}" cy="50.300" r="2.200" fill="${INK}"/><circle cx="${x + 1.6}" cy="48.500" r="1.400" fill="#fff"/>${L(`M${x - 5.6} 47.500 Q${x} 42.600 ${x + 5.6} 47.500`, INK, 2)}`
const pestanas = (col) => [1, -1].map((s) => `<g transform="translate(50 0) scale(${s} 1)">${iris(col)(11)}${P('M4.500 46.500 Q11 40.800 17.500 46.500 Q11 44 4.500 46.500Z', '#9a5fd0', 'opacity=".75"')}${L('M16 45.500 l4.500 -3 M17 48 l5 -1.200 M13.500 43.700 l3 -4', INK, 1.8)}</g>`).join('')
const OJOS = {
  azules: { n: 'Ojos azules', d: () => both(iris('#3f9bff')) }, verdes: { n: 'Ojos verdes', d: () => both(iris('#35a65c')) }, miel: { n: 'Ojos miel', d: () => both(iris('#c98a2e')) },
  celestes: { n: 'Ojos celestes', d: () => both(iris('#8fd3f5')) }, marinos: { n: 'Azul oscuro', d: () => both(iris('#2450a8')) }, turquesas: { n: 'Verdeazulados', d: () => both(iris('#1fb0a4')) }, marrones: { n: 'Ojos marrones', d: () => both(iris('#7a4526')) }, avellana: { n: 'Avellana', d: () => both(iris('#94803a')) }, grises: { n: 'Ojos grises', d: () => both(iris('#93a1b0')) }, violetas: { n: 'Ojos violetas', d: () => both(iris('#9a5fe0')) },
  dispares: { n: 'Uno de cada', d: () => iris('#3f9bff')(39) + iris('#7a4526')(61) },
  sueno: { n: 'Resaca', d: (parpado) => both((x) => `<ellipse cx="${x}" cy="50.500" rx="5.200" ry="5" fill="#fff"/><circle cx="${x}" cy="52" r="2.700" fill="${INK}"/>${P(`M${x - 5.8} 50.500 Q${x - 5} 44.500 ${x} 44.500 Q${x + 5} 44.500 ${x + 5.8} 50.500Z`, parpado)}${L(`M${x - 5.8} 50.500 H${x + 5.8}`, INK, 1.8)}${L(`M${x - 4} 58 q4 2.400 8 0`, '#a06a8a', 1.6, 'opacity=".7"')}`) },
  pestanas: { n: 'Pestañazas', d: () => pestanas('#6b3d22') }, pestanasazul: { n: 'Pestañazas, ojos azules', d: () => pestanas('#3f9bff') }, pestanasverde: { n: 'Pestañazas, ojos verdes', d: () => pestanas('#35a65c') }, pestanasmiel: { n: 'Pestañazas, ojos miel', d: () => pestanas('#c98a2e') },
  corazones: { n: 'En el amor', d: () => both((x) => P(`M${x} 56.500 l-6.500 -6.500 a3.900 3.900 0 0 1 6.500 -4 a3.900 3.900 0 0 1 6.500 4z`, '#ff3f74')) },
  pinitas: { n: 'Forrado', d: () => both((x) => `<circle cx="${x}" cy="50" r="7" fill="#ffc93a" stroke="#9c6200" stroke-width="1.800"/><ellipse cx="${x}" cy="51.500" rx="2.600" ry="3.200" fill="#fff0a8" stroke="#a96c00" stroke-width="1"/>${L(`M${x} 48 v-2.500 M${x} 48 l-2 -2 M${x} 48 l2 -2`, '#2f9a4f', 1.4)}`) },
  laser: { n: 'Láser', d: () => both((x) => `${L(`M${x} 50 L${x < 50 ? 4 : 96} 76`, '#ff2a3f', 6, 'opacity=".35"')}${L(`M${x} 50 L${x < 50 ? 4 : 96} 76`, '#ff5a6e', 2.6)}<circle cx="${x}" cy="50" r="5.500" fill="#ff2a3f"/><circle cx="${x}" cy="50" r="2.400" fill="#fff"/>`) },
  estrellas: { n: 'Estrellitas', d: () => both((x) => P(`M${N(10, (i) => { const r = i % 2 ? 3.1 : 7.2, a = -Math.PI / 2 + (i * Math.PI) / 5; return `${i ? 'L' : ''}${(x + r * Math.cos(a)).toFixed(1)} ${(50 + r * Math.sin(a)).toFixed(1)} ` })}Z`, '#ffc93a', 'stroke="#a96c00" stroke-width="1.2" stroke-linejoin="round"')) },
}
const patillas = (c) => L('M31.500 48 L22.500 46 M68.500 48 L77.500 46', c, 2)
const montura = (c) => `<g stroke="${c}" stroke-width="3" fill="#fff" fill-opacity=".2"><rect x="30" y="43" width="17" height="14" rx="4"/><rect x="53" y="43" width="17" height="14" rx="4"/></g>${L('M47 48.500 h6', c, 3)}${patillas(c)}`
const GAFAS = {
  redondas: { n: 'Redondas', d: () => `<g stroke="#2a2a2a" stroke-width="2" fill="#fff" fill-opacity=".22"><circle cx="39" cy="50" r="7.5"/><circle cx="61" cy="50" r="7.5"/></g>${L('M46.500 50 h7', '#2a2a2a', 2)}${patillas('#2a2a2a')}` },
  pasta: { n: 'De pasta', d: () => montura('#c22a48') },
  negras: { n: 'De pasta negras', d: () => montura('#1d1d22') }, carey: { n: 'De carey', d: () => montura('#8a5526') }, azules: { n: 'De pasta azules', d: () => montura('#2f62b8') },
  metal: { n: 'Doradas finas', d: () => `<g stroke="#c8922a" stroke-width="1.700" fill="#fff" fill-opacity=".2"><circle cx="38.500" cy="50.500" r="8.600"/><circle cx="61.500" cy="50.500" r="8.600"/></g>${L('M47 49 q3 -2 6 0', '#c8922a', 1.7)}${L('M30 49 L22.500 46.500 M70 49 L77.500 46.500', '#c8922a', 1.7)}` },
  gatunas: { n: 'Ojo de gato', d: () => [1, -1].map((s) => `<g transform="translate(50 0) scale(${s} 1)">${P('M4 46 Q12 42 24 40 Q23 57 13 57.500 Q4 57 4 46Z', '#fff', 'fill-opacity=".22" stroke="#1d1d22" stroke-width="2.400" stroke-linejoin="round"')}${L('M5 45 Q13 42 23.500 40.500', '#1d1d22', 3.4)}</g>`).join('') + L('M46.500 47 h7', '#1d1d22', 2.4) },
  aviador: { n: 'De aviador', d: () => [1, -1].map((s) => `<g transform="translate(50 0) scale(${s} 1)">${P('M3.500 45 Q12 42.500 21 45 Q22.500 60 13 60 Q4 59 3.500 45Z', '#3d4a3a', 'fill-opacity=".82" stroke="#d39a1a" stroke-width="1.800"')}${L('M8 48 l5 0', '#fff', 1.7, 'opacity=".6"')}</g>`).join('') + L('M46 46 h8 M47 43 h6', '#d39a1a', 1.6) + patillas('#d39a1a') },
  sol: { n: 'De sol', d: () => P('M28.500 43.500 h20 v7 q-2 8 -10 8 t-10 -8z M51.500 43.500 h20 v7 q-2 8 -10 8 t-10 -8z', '#17171e') + L('M47 46 h6', '#17171e', 2.6) + patillas('#17171e') + L('M33 47 l5 0 M56 47 l5 0', '#fff', 1.8, 'opacity=".55"') },
  corazon: { n: 'De corazón', d: () => both((x) => P(`M${x} 60 l-8.500 -9 a5.400 5.400 0 0 1 8.500 -6 a5.400 5.400 0 0 1 8.500 6z`, '#ff4f8b', 'stroke="#b01d55" stroke-width="1.8" stroke-linejoin="round" fill-opacity=".92"') + L(`M${x - 5} 49 q.6 -2.400 2.800 -2.400`, '#fff', 1.7)) + L('M47 49 q3 -2 6 0', '#b01d55', 2.2) + patillas('#b01d55') },
  monoculo: { n: 'Monóculo', d: () => '<circle cx="61" cy="50" r="8.500" fill="#dff1ff" fill-opacity=".3" stroke="#d39a1a" stroke-width="2.600"/>' + L('M69 53 Q76 64 70 78', '#d39a1a', 1.5, 'stroke-dasharray="1.500 2.600"') },
  antifaz: { n: 'Antifaz', d: () => P('M20.500 43 Q35 36 50 42 Q65 36 79.500 43 Q80 56 66 59 Q56 59 50 52 Q44 59 34 59 Q20 56 20.500 43Z M33 50 a6 5.200 0 1 0 12 0 a6 5.200 0 1 0 -12 0Z M55 50 a6 5.200 0 1 0 12 0 a6 5.200 0 1 0 -12 0Z', '#17151c', 'fill-rule="evenodd"') },
  tresd: { n: 'De cine 3D', d: () => '<g stroke="#fff" stroke-width="3.400" stroke-linejoin="round"><rect x="29.500" y="43" width="18" height="14" rx="2" fill="#ff2f45" fill-opacity=".75"/><rect x="52.500" y="43" width="18" height="14" rx="2" fill="#2f8fff" fill-opacity=".75"/></g>' + L('M47.500 48 h5', '#fff', 3.4) + patillas('#fff') },
  fiesta: { n: 'De 2027', d: () => '<g stroke="#b97a06" stroke-width="2" fill="#fff6cf" fill-opacity=".35"><circle cx="39" cy="50" r="7.600"/><circle cx="61" cy="50" r="7.600"/></g><g font-family="system-ui,sans-serif" font-weight="900" font-size="19" fill="#ffc93a" stroke="#7d4f00" stroke-width="2.600" paint-order="stroke" stroke-linejoin="round" text-anchor="middle"><text x="25" y="42">2</text><text x="40" y="40">0</text><text x="58" y="40">2</text><text x="74" y="42">7</text></g>' },
}
// Van del color del pelo, menos la de Papá Noel
const BARBA = {
  bigote: { n: 'Bigotón', d: (t) => P('M50 59 C45 56 38 56 33 60 C29 63 24 63 22 59 C20 55 23 52 26 54 C25 57 28 58 31 56 C37 52 45 53 50 56 C55 53 63 52 69 56 C72 58 75 57 74 54 C77 52 80 55 78 59 C76 63 71 63 67 60 C62 56 55 56 50 59Z', t.f) },
  tresdias: { n: 'De tres días', d: (t) => P('M28 60 Q30 80 50 82 Q70 80 72 60 Q64 72 50 72 Q36 72 28 60Z', t.f, 'opacity=".3"') },
  perilla: { n: 'Perilla', d: (t) => P('M43 70 Q50 73 57 70 Q59 82 50 87 Q41 82 43 70Z M40 60 Q50 55 60 60 Q50 59.500 40 60Z', t.f) },
  barba: { n: 'Barbaza', d: (t) => P('M21.500 50 Q21 88 50 93 Q79 88 78.500 50 Q75 63 63 60 Q50 55 37 60 Q25 63 21.500 50Z M41 64 Q50 61.500 59 64 Q57 74 50 74 Q43 74 41 64Z', t.f, 'fill-rule="evenodd"') },
  corta: { n: 'Barba corta', d: (t) => P('M21.500 51 Q21 80 50 83.500 Q79 80 78.500 51 Q75 63 64 61.500 Q57 57 50 59 Q43 57 36 61.500 Q25 63 21.500 51Z M40 63 Q50 60.500 60 63 Q58 74 50 74 Q42 74 40 63Z', t.f, 'fill-rule="evenodd" opacity=".85"') },
  candado: { n: 'Candado', d: (t) => P('M37.500 61 Q43 55.500 50 57.500 Q57 55.500 62.500 61 Q65 73 59 81 Q50 87 41 81 Q35 73 37.500 61Z M40.500 62.500 Q50 60 59.500 62.500 Q58 73.500 50 73.500 Q42 73.500 40.500 62.500Z', t.f, 'fill-rule="evenodd"') },
  fino: { n: 'Bigote fino', d: (t) => P('M50 58.500 Q45 55.500 38 60.500 Q45 60 50 60.500 Q55 60 62 60.500 Q55 55.500 50 58.500Z', t.f, `stroke="${t.c}" stroke-width=".8" stroke-linejoin="round"`) },
  patillas: { n: 'Patillas', d: (t) => [1, -1].map((s) => `<g transform="translate(50 0) scale(${s} 1)">${P('M28.800 42 Q30 60 22 68 Q17 66 18.500 61 Q24 56 23.500 42Z', t.f)}</g>`).join('') },
  vikinga: { n: 'Vikinga', d: (t) => BARBA.barba.d(t) + [42, 58].map((x) => P(`M${x - 4.5} 88 Q${x + 5} 90 ${x + 4} 98 Q${x + 5} 106 ${x} 112 Q${x - 5} 106 ${x - 4} 98Z`, t.f, BORDE) + `<rect x="${x - 4}" y="103" width="8" height="4" rx="1.500" fill="#ffd45a" ${BORDE}/>`).join('') },
  pulpo: { n: 'De pulpo', d: (t) => [['M30 62 Q18 76 28 88 Q34 96 26 100'], ['M39 66 Q32 82 40 94 Q44 102 38 107'], ['M50 70 Q46 86 52 98 Q55 105 50 110'], ['M61 66 Q68 82 60 94 Q56 102 62 107'], ['M70 62 Q82 76 72 88 Q66 96 74 100']].map(([q]) => L(q, oscuro(t.c), 9.5) + L(q, t.f, 7) + L(q, claro(t.c), 1.8, 'stroke-dasharray="0 5"')).join('') + P('M50 59 Q34 54 25 62 Q32 74 41 70 Q50 64 59 70 Q68 74 75 62 Q66 54 50 59Z', t.f) },
  noel: { n: 'Papá Noel', d: () => P('M22 52 Q20 90 34 92 Q38 102 50 99 Q62 102 66 92 Q80 90 78 52 Q74 64 63 61 Q50 57 37 61 Q26 64 22 52Z M42 65.500 Q50 63.500 58 65.500 Q56 74 50 74 Q44 74 42 65.500Z', '#fff', 'fill-rule="evenodd" stroke="#d5dbe6" stroke-width="1.400"') + P('M50 59 q-12 -6 -20 3 q9 6 20 0.500 q11 5.500 20 -0.500 q-8 -9 -20 -3z', '#fff', 'stroke="#d5dbe6" stroke-width="1.200"') },
}
// s: piel, o: orejas y cuello; d: encima de la cara
const PIEL = {
  pecas: { n: 'Pecas', d: () => `<g fill="#b8713f" opacity=".75">${[[28, 55], [32, 58.5], [36.500, 56], [33, 53.500], [63.500, 56], [68, 58.500], [72, 55], [67, 53.500], [48, 55], [52.500, 56]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.150"/>`).join('')}</g>` },
  lunar: { n: 'Un lunar', d: () => '<circle cx="63.500" cy="59" r="1.500" fill="#5a3420"/>' },
  clara: { n: 'Clarita', s: '#fde6d6', o: '#efc3a8' }, dorada: { n: 'Dorada', s: '#eebd8c', o: '#d59c69' }, morena: { n: 'Morena', s: '#b97a4c', o: '#9a6038' }, oscura: { n: 'Oscura', s: '#8d5836', o: '#704327', rubor: 0.3 }, ebano: { n: 'Muy oscura', s: '#704832', o: '#543322', rubor: 0.22 },
  moreno: { n: 'Moreno de playa', s: '#d99a68', o: '#c08050' },
  gamba: { n: 'Gamba a la plancha', s: '#ff9a86', o: '#ec7763', d: () => P('M27 43 H49 V57 H27Z M51 43 H73 V57 H51Z', '#ffd3bf', 'opacity=".75"') + L('M22 47 H28 M48 47 H52 M72 47 H78', '#ffd3bf', 3, 'opacity=".75"') },
  grinch: { n: 'Grinch', s: '#93cf52', o: '#6fae35' }, helado: { n: 'Congelado', s: '#a9dcf7', o: '#79bfe6', d: () => L('M27 40 l4 3 M73 40 l-4 3 M30 68 l3 -2', '#fff', 2) + P('M46.500 57.500 h7 l-1.500 9 l-2 -3 l-2 3z', '#e8f8ff', 'opacity=".9"') },
  zombi: { n: 'Zombi', s: '#a9bd8e', o: '#859a6a', d: () => L('M64 27 l8 9 M64 33 l5 -4 M67 37 l5 -4', '#6b2f3c', 1.8) + '<g fill="#6a5a78" opacity=".45"><ellipse cx="39" cy="53" rx="8" ry="7"/><ellipse cx="61" cy="53" rx="8" ry="7"/></g>' },
  marciano: { n: 'Marciano', s: '#c49bf2', o: '#9a6ad0', d: () => '<g fill="#8a55c8" opacity=".6"><circle cx="30" cy="66" r="2.600"/><circle cx="36" cy="71" r="1.800"/><circle cx="70" cy="66" r="2.600"/><circle cx="64" cy="71" r="1.800"/></g>' },
  oro: { n: 'De oro', s: '#ffd25a', o: '#dba02a', d: () => L('M30 38 Q34 30 42 28 M27 46 Q27 43 28 41', '#fff8d8', 3, 'opacity=".85"') },
}

// ---------- ropa ----------
// i: dentro de la silueta del cuerpo; e: encima del cuello; b: detrás; c: su color si no se elige otro
const CUERPO = 'M22 112 Q20 74 60 70 Q100 74 98 112Z'
const PUNTOS = [[32, 90], [44, 80], [46, 98], [60, 88], [74, 98], [76, 80], [88, 90], [60, 106], [30, 107], [90, 107]]
const ROPA = {
  rayas: { n: 'Marinera', i: (t) => N(5, (i) => `<rect x="10" y="${77 + i * 8}" width="100" height="3.800" fill="${t.c === COLOR.blanco.c ? '#20366e' : '#fff'}"/>`) },
  lunares: { n: 'De feria', i: (t) => PUNTOS.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4" fill="${t.c === COLOR.blanco.c ? '#dc2a3f' : '#fff'}"/>`).join(''), e: (t) => P('M43 71 Q46 80 52 77 Q56 84 60 79 Q64 84 68 77 Q74 80 77 71 Q70 77 60 77 Q50 77 43 71Z', claro(t.c, 0.55), BORDE) },
  camisa: { n: 'Camisa y corbata', e: (t) => P('M60 78 L64 83 L62 88 L66 110 H54 L58 88 L56 83Z', t.c === '#dc2a3f' ? '#20366e' : '#dc2a3f', BORDE) + P('M50 69 L60 79 L49 86 L43 73Z M70 69 L60 79 L71 86 L77 73Z', '#fff', BORDE) },
  sudadera: { n: 'Sudadera', i: (t) => P('M42 96 H78 L83 112 H37Z', oscuro(t.c, 0.12)), e: (t) => P('M41 74 Q44 64 52 66 Q50 76 60 80 Q70 76 68 66 Q76 64 79 74 Q74 86 60 87 Q46 86 41 74Z', oscuro(t.c, 0.1), BORDE) + L('M54 84 V95 M66 84 V93', '#fff', 2.2) },
  pina: { n: 'Team Piñita', i: () => `<g transform="translate(60 97) scale(.92)">${P('M0 -8 C-6 -10 -9 -14 -8 -19 C-5 -17 -3 -15 -2 -13 C-3 -18 -2 -21 0 -23 C2 -21 3 -18 2 -13 C3 -15 5 -17 8 -19 C9 -14 6 -10 0 -8Z', '#2f9a4f', 'stroke="#17602c" stroke-width="1.200"')}<ellipse cy="2" rx="9" ry="11" fill="#ffc52e" stroke="#a96c00" stroke-width="1.500"/>${L('M-7 -4 L5 11 M-3 -8 L8 5 M7 -4 L-5 11 M3 -8 L-8 5', '#d08a08', 1.2)}</g>` },
  jersey: { n: 'Jersey de la abuela', i: (t) => { const b = t.c === COLOR.blanco.c ? '#dc2a3f' : '#fff'; return L(N(11, (i) => `${i ? 'L' : 'M'}${10 + i * 10} ${i % 2 ? 82 : 88} `), b, 2.4) + `<g transform="translate(60 101)">${L('M-6 -5 Q-12 -9 -11 -15 M-9.500 -9 L-15 -11 M6 -5 Q12 -9 11 -15 M9.500 -9 L15 -11', '#6b4324', 2)}<ellipse rx="8" ry="8.500" fill="#a8703f"/><circle cx="-3" cy="-2" r="1.300" fill="${INK}"/><circle cx="3" cy="-2" r="1.300" fill="${INK}"/><circle cy="3" r="2.800" fill="#ff2f45"/></g>${[[32, 101], [88, 101]].map(([x, y]) => L(`M${x} ${y - 5} V${y + 5} M${x - 4.500} ${y - 2.500} L${x + 4.500} ${y + 2.500} M${x + 4.500} ${y - 2.500} L${x - 4.500} ${y + 2.500}`, b, 1.7)).join('')}` }, e: (t) => L('M47.500 72 Q60 82 72.500 72', claro(t.c, 0.55), 5) },
  bufanda: { n: 'Con bufanda', e: () => P('M66 77 L80 79 L82 106 L70 107Z', '#dc2a3f', BORDE) + P('M43 69 Q60 82 77 69 L79 78 Q60 92 41 78Z', '#dc2a3f', BORDE) + L('M49 75 l-1.500 7 M57 78.500 v7 M65 78 l1 7 M73 74.500 l2 6.500 M70.500 88 l10.500 -.5 M71 96 l10.500 -.5', '#fff', 2.6) },
  noel: { n: 'Traje de Papá Noel', c: '#d6283b', i: () => '<rect x="54" y="70" width="12" height="44" fill="#fff"/><rect x="10" y="101" width="100" height="8" fill="#1d1a21"/><rect x="52" y="99.500" width="16" height="11" rx="2" fill="#ffc93a" stroke="#7d4f00" stroke-width="1.500"/><rect x="56.500" y="103" width="7" height="4" fill="#1d1a21"/>', e: () => P('M42 71 Q60 84 78 71 L80 79 Q60 94 40 79Z', '#fff', BORDE) },
  esmoquin: { n: 'Esmoquin', c: '#2b2833', i: (t) => P('M48 68 L60 112 L72 68Z', '#fff') + P('M46 68 L42 84 L49 87 L60 112 H36 L24 70Z M74 68 L78 84 L71 87 L60 112 H84 L96 70Z', oscuro(t.c, 0.22)) + '<circle cx="60" cy="92" r="1.500" fill="#1d1a21"/><circle cx="60" cy="99" r="1.500" fill="#1d1a21"/>', e: () => P('M60 79 L49 73 V86Z M60 79 L71 73 V86Z', '#17151c', BORDE) + '<rect x="57" y="76" width="6" height="6.500" rx="2" fill="#17151c"/>' },
  mago: { n: 'Rey Mago', c: '#6a35b8', b: () => P('M32 73 Q10 86 5 112 H115 Q110 86 88 73Z', '#c71d3a', BORDE), i: () => L('M60 76 V112', '#ffc93a', 5) + '<circle cx="60" cy="96" r="5" fill="#4fc3ff" stroke="#7d4f00" stroke-width="1.500"/>', e: () => P('M40 70 Q60 86 80 70 L85 80 Q60 98 35 80Z', '#fffaf0', BORDE) + '<g fill="#23202b"><ellipse cx="46" cy="82" rx="1.500" ry="2.400"/><ellipse cx="55" cy="86.500" rx="1.500" ry="2.400"/><ellipse cx="66" cy="86" rx="1.500" ry="2.400"/><ellipse cx="75" cy="81" rx="1.500" ry="2.400"/></g>' },
  astronauta: { n: 'Astronauta', c: '#eef1f6', i: () => '<rect x="44" y="89" width="32" height="18" rx="4" fill="#c5ccd8" stroke="#8a93a5" stroke-width="1.500"/><circle cx="52" cy="98" r="3" fill="#ff4d5e"/><circle cx="61" cy="98" r="3" fill="#4dd47f"/><rect x="67" y="94" width="5" height="8" rx="1.500" fill="#4fb8ff"/><rect x="25" y="93" width="12" height="7" fill="#c60b1e"/><rect x="25" y="95" width="12" height="3" fill="#ffc400"/>', e: () => '<ellipse cx="60" cy="74" rx="24" ry="8.500" fill="none" stroke="#8a93a5" stroke-width="7.500"/><ellipse cx="60" cy="74" rx="24" ry="8.500" fill="none" stroke="#dfe4ec" stroke-width="4.600"/>' },
  heroe: { n: 'Superhéroe', b: () => P('M34 72 Q14 86 8 112 H112 Q106 86 86 72Z', '#dc2a3f', BORDE), i: () => P('M60 84 L76 90 Q75 105 60 112 Q45 105 44 90Z', '#ffc93a', 'stroke="#7d4f00" stroke-width="1.800"') + '<text x="60" y="104" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="900" font-size="16" fill="#dc2a3f">P</text>', e: () => P('M44 70 Q60 82 76 70 L79 76 Q60 89 41 76Z', '#dc2a3f', BORDE) },
}

// ---------- atuendos de lujo ----------
// Como los demás, pero con destellos que se mueven solos dentro del dibujo, y quietos si el móvil pide menos movimiento. También se tiñen.
const DESTELLO = '<style>.d{animation:d 2.8s ease-in-out infinite;transform-box:fill-box;transform-origin:center}@keyframes d{0%,55%,100%{opacity:0;transform:scale(.2)}28%{opacity:1;transform:none}}@media(prefers-reduced-motion:reduce){.d{animation:none}}</style>'
const destellos = (...xs) => DESTELLO + xs.map(([x, y, q], i) => `<path class="d" style="animation-delay:-${(i * 0.77) % 2.8}s" d="M${x} ${y - q} Q${x} ${y} ${x + q} ${y} Q${x} ${y} ${x} ${y + q} Q${x} ${y} ${x - q} ${y} Q${x} ${y} ${x} ${y - q}Z" fill="#fff" stroke="#fff" stroke-width=".6"/>`).join('')
const espejo = (d) => [1, -1].map((k) => `<g transform="translate(60 0) scale(${k} 1)">${d}</g>`).join('')
const ROSA = (x, y, k, q = 1) => `<g transform="translate(${x} ${y}) scale(${q})">${P('M-7 2 Q-4 -3 0 0 Q-3 5 -7 2Z M7 2 Q4 -3 0 0 Q3 5 7 2Z', '#2f8a4a')}${N(5, (j) => `<circle cx="${(2.7 * Math.cos(j * 1.257 - 1.571)).toFixed(1)}" cy="${(2.7 * Math.sin(j * 1.257 - 1.571)).toFixed(1)}" r="2.500" fill="${k}"/>`)}<circle r="1.700" fill="#ffd166"/></g>`
// Tallas de diamante: triángulos con los vértices algo movidos, cada uno con su reflejo
const FACETAS = (t) => {
  const tonos = [claro(t.c, 0.9), claro(t.c, 0.55), t.c, oscuro(t.c, 0.3), claro(t.c, 0.3), oscuro(t.c, 0.12), claro(t.c, 0.75)]
  const v = (f, i) => `${(12 + i * 11 + (f % 2) * 5.5 + 2.6 * Math.sin(f * 5.1 + i * 3.7)).toFixed(1)} ${(66 + f * 9.5 + 2.4 * Math.sin(f * 2.3 + i * 4.9)).toFixed(1)}`
  return N(5, (f) => N(9, (i) => { const k = (n) => tonos[Math.floor(Math.abs(Math.sin(f * 12.9 + i * 78.2 + n * 37.7) * 4375.5)) % 7], j = i + (f % 2), b = 'stroke="#fff" stroke-width=".7" stroke-linejoin="round"'; return P(`M${v(f, i)} L${v(f, i + 1)} L${v(f + 1, j)}Z`, k(0), b) + P(`M${v(f, i + 1)} L${v(f + 1, j)} L${v(f + 1, j + 1)}Z`, k(1), b) }))
}
const LUJOSA = {
  chandal: { n: 'Chándal de nuevo rico', c: '#7d1f6a', i: (t) => espejo(P('M10 78 Q26 82 27 112 H18 Q20 92 6 84Z', '#fff', 'opacity=".1"') + L('M27 74 Q36 90 34.500 113 M32 76 Q40.500 92 39 113', '#ffd45a', 2)) + L('M60 78 V112', oscuro(t.c, 0.35), 3.4) + L('M60 78 V112', '#ffd45a', 1.5, 'stroke-dasharray="1.200 2.600"'),
    e: (t) => P('M42 74 Q41 63 50 61 Q50 72 60 80 Q70 72 70 61 Q79 63 78 74 Q73 85 60 88 Q47 85 42 74Z', oscuro(t.c, 0.18), BORDE) + ['#8a5a00', '#ffcf45'].map((c, i) => L('M45 76 Q47 93 60 95 Q73 93 75 76', c, i ? 3.4 : 5.600, i ? 'stroke-dasharray="2.200 4.400"' : '')).join('') + '<circle cx="60" cy="100.500" r="9" fill="#ffcf45" stroke="#8a5a00" stroke-width="1.800"/>' + P('M60 97 L56 94 L59 95 L60 92 L61 95 L64 94Z', '#2f9a4f', 'stroke="#17602c" stroke-width=".7"') + '<ellipse cx="60" cy="101.500" rx="4" ry="5" fill="#f09a12" stroke="#8a5a00" stroke-width="1"/>' + L('M57 99 L62.500 105 M63 99 L57.500 105', '#8a5a00', 0.8) + destellos([53, 95, 5], [74, 84, 4], [67, 105, 4]) },
  manton: { n: 'Mantón de Manila', c: '#c4162f', i: (t) => N(7, (i) => `<circle cx="${24 + i * 12}" cy="${i % 2 ? 108 : 104}" r="2.600" fill="${t.c === COLOR.blanco.c ? '#dc2a3f' : '#fff'}"/>`),
    e: () => L(N(19, (i) => { const x = 24 + i * 4, y = 92 + 13 * Math.sin((Math.PI * (i + 0.5)) / 19); return `M${x} ${y.toFixed(1)} v8 ` }), '#e8c98e', 1.5) + P('M42 71 Q60 92 78 71 Q93 76 97.500 93 Q80 105 60 107 Q40 105 22.500 93 Q27 76 42 71Z', '#fff3da', BORDE) + L('M27 91 Q42 101 60 102.500 Q78 101 93 91', '#d9a441', 1.2, 'stroke-dasharray=".1 2.800"') + L('M33 80 Q36 90 48 95 M87 80 Q84 90 72 95', '#2f8a4a', 1.3) + ROSA(33, 85, '#e0244a', 1.25) + ROSA(87, 85, '#e0244a', 1.25) + ROSA(46, 94, '#8a4bd0', 0.95) + ROSA(74, 94, '#8a4bd0', 0.95) + ROSA(60, 95, '#ff5f8f', 1.4) + N(9, (i) => { const a = Math.PI * (0.1 + i * 0.1); return `<circle cx="${(60 - 13.5 * Math.cos(a)).toFixed(1)}" cy="${(69 + 10.5 * Math.sin(a)).toFixed(1)}" r="1.900" fill="#e8432f" stroke="#8c1a10" stroke-width=".7"/>` }) + destellos([40, 80, 4.5], [82, 97, 4.5], [60, 80, 3.5]) },
  lentejuelas: { n: 'Esmoquin de oro', c: '#e0a526', i: (t) => N(9, (f) => N(17, (i) => `<circle cx="${18 + i * 5.2 + (f % 2) * 2.6}" cy="${72 + f * 5}" r="2.300" fill="${[claro(t.c, 0.62), claro(t.c, 0.22), oscuro(t.c, 0.16), t.c][(i * 5 + f * 3 + ((i * f) % 3)) % 4]}"/>`)) + P('M48 68 L60 112 L72 68Z', '#fff') + espejo(P('M-12 68 L-19 82 L-13 87 L0 112 L-5 112 L-25 90 L-26 74Z', '#17131a')) + '<circle cx="60" cy="92" r="1.700" fill="#e0a526" stroke="#6b4300" stroke-width=".7"/><circle cx="60" cy="100" r="1.700" fill="#e0a526" stroke="#6b4300" stroke-width=".7"/>',
    e: () => P('M60 79 L48 72 V87Z M60 79 L72 72 V87Z', '#17131a', BORDE) + '<rect x="56.500" y="75.500" width="7" height="7.500" rx="2" fill="#ffcf45" stroke="#6b4300" stroke-width="1"/>' + destellos([31, 88, 6], [89, 95, 6], [36, 104, 4.5], [84, 80, 4.5], [93, 107, 4]) },
  manto: { n: 'Manto real', c: '#b0122f', b: (t) => P('M34 72 Q9 82 3 112 H117 Q111 82 86 72Z', oscuro(t.c, 0.22), BORDE) + L('M9 112 Q14 86 34 77 M111 112 Q106 86 86 77', '#ffcf45', 3),
    i: (t) => P('M46 70 H74 L78 112 H42Z', '#fff7e6') + L('M46 80 L42 112 M74 80 L78 112', '#ffcf45', 3) + P('M40 84 L72 112 H62 L36 92Z', '#2458b8', 'stroke="#ffcf45" stroke-width="1.200"') + L('M27 92 q4 3 0 6 q-4 3 0 6 M93 92 q-4 3 0 6 q4 3 0 6', claro(t.c, 0.25), 1.6),
    e: () => P('M41 68 Q60 84 79 68 Q92 72 98 87 Q80 97 60 98 Q40 97 22 87 Q28 72 41 68Z', '#fffdf6', 'stroke="#b9a88e" stroke-width="1.500"') + '<g fill="#23202b">' + [[33, 79], [40, 86], [48, 80], [52, 91], [68, 91], [72, 80], [80, 86], [87, 79], [29, 87], [91, 87]].map(([x, y]) => P(`M${x} ${y - 2.4} l1.500 4.600 l-1.500 -1.200 l-1.500 1.200z`, '#23202b')).join('') + '</g>' + ['#8a5a00', '#ffcf45'].map((c, i) => L('M43 72 Q48 88 60 90 Q72 88 77 72', c, i ? 2.8 : 4.600, i ? 'stroke-dasharray=".1 4.200"' : '')).join('') + P('M60 88 L66 95 L60 104 L54 95Z', '#e0193c', 'stroke="#ffcf45" stroke-width="2.200" stroke-linejoin="round"') + P('M60 90.500 L63 95 L60 96Z', '#ff9db0') + destellos([64, 93, 5], [45, 79, 4], [76, 77, 4]) },
  diamantes: { n: 'Traje de diamantes', c: '#8fd0f7', i: (t) => FACETAS(t) + P('M49 68 L60 94 L71 68Z', '#fff', 'opacity=".7"') + espejo(P('M-10 68 L-15 82 L-10 87 L0 114 L-3 114 L-19 90 L-20 74Z', oscuro(t.c, 0.78)) + L('M-20 74 L-19 90 L-3 114', '#fff', 1)),
    e: (t) => [[43.500, 74, 3.600], [76.500, 74, 3.600], [48.500, 79.500, 4.300], [71.500, 79.500, 4.300], [60, 87, 8.500]].map(([x, y, q]) => P(`M${x - q} ${y - q * 0.3} L${x - q * 0.55} ${y - q * 0.9} H${x + q * 0.55} L${x + q} ${y - q * 0.3} L${x} ${y + q * 1.1}Z`, '#f2fbff', `stroke="${oscuro(t.c, 0.55)}" stroke-width="1.200" stroke-linejoin="round"`) + P(`M${x - q} ${y - q * 0.3} H${x - q * 0.4} L${x} ${y + q * 1.1}Z M${x + q * 0.4} ${y - q * 0.3} H${x + q} L${x} ${y + q * 1.1}Z`, claro(t.c, 0.1)) + L(`M${x - q * 0.8} ${y - q * 0.3} H${x + q * 0.8}`, '#fff', 0.8)).join('') + destellos([57, 83, 7], [30, 86, 7], [90, 90, 7.5], [38, 103, 5.5], [82, 106, 6], [97, 104, 5], [25, 102, 5]) },
}
// ---------- colección 2027 ----------
const ANYO = {
  campanadas: { n: 'Capa de las campanadas', c: '#1d1a24', b: (t) => P('M36 70 Q12 78 3 112 H117 Q108 78 84 70Z', oscuro(t.c, 0.1), BORDE) + espejo(P('M-24 74 Q-42 84 -47 112 H-33 Q-34 90 -20 78Z', '#c4122e')),
    i: (t) => P('M46 68 L60 114 L74 68Z', '#fffdf6') + '<circle cx="60" cy="91" r="1.600" fill="#23202b"/><circle cx="60" cy="98" r="1.600" fill="#23202b"/><circle cx="60" cy="105" r="1.600" fill="#23202b"/>' + espejo(P('M-13 68 L-19 84 L-13 88 L-5 114 H-40 V68Z', t.f) + P('M-13 68 L-20 84 L-13.500 88 L-5 114 H-10 L-20 92 L-27 82 L-21 68Z', '#c4122e')),
    e: (t) => espejo(P('M-8 77 Q-15 74 -16 67 Q-30 68 -39 77 Q-34 88 -20 89 Q-13 85 -8 77Z', t.f, BORDE) + L('M-11 78 Q-22 85 -35 78', '#c4122e', 2.4)) + P('M60 79.500 L50 74 V86Z M60 79.500 L70 74 V86Z', '#17151c', BORDE) + '<rect x="57" y="76.500" width="6" height="6.500" rx="2" fill="#17151c"/>' + L('M40 90 Q60 101 80 90', '#8a5a00', 3.6) + L('M40 90 Q60 101 80 90', '#ffcf45', 2, 'stroke-dasharray="2.400 2"') + [40, 80].map((x) => `<circle cx="${x}" cy="89" r="4.600" fill="#ffcf45" stroke="#8a5a00" stroke-width="1.300"/><path d="M${x} 86.500 V89 L${x + 1.700} 90" stroke="#5a3300" stroke-width="1.100" fill="none"/>`).join('') + destellos([37, 86, 4.500], [83, 92, 4.500], [22, 98, 4]) },
  discoteca: { n: 'Bola de discoteca', c: '#aeb9d6', i: (t) => N(9, (f) => N(17, (i) => { const x = 60 + (i - 8) * (4.200 + f * 0.330), k = Math.floor(Math.abs(Math.sin(i * 12.9 + f * 78.2) * 4375.5)); return `<rect x="${(x - 2).toFixed(1)}" y="${70 + f * 4.900}" width="${(3.700 + f * 0.330).toFixed(1)}" height="4.300" rx=".6" fill="${k % 11 === 0 ? '#ff7ac0' : k % 13 === 0 ? '#5fe0ff' : k % 17 === 0 ? '#ffe06a' : [claro(t.c, 0.85), claro(t.c, 0.4), t.c, oscuro(t.c, 0.22), oscuro(t.c, 0.4), claro(t.c, 0.6)][k % 6]}"/>` })) + P('M22 112 Q20 74 60 70 Q34 84 34 112Z', '#0d0f2a', 'opacity=".22"'),
    e: (t) => L('M44 73 Q60 86 76 73', oscuro(t.c, 0.6), 5.400) + L('M44 73 Q60 86 76 73', '#fff', 3, 'stroke-dasharray=".1 4.200"') + destellos([36, 86, 8], [80, 82, 7], [60, 97, 8.500], [90, 102, 7], [30, 105, 6], [72, 108, 5]) },
  uvas: { n: 'Racimo de uvas', c: '#a3cb3f', b: (t) => N(9, (i) => { const x = 18 + i * 10.500, y = 106 - 22 * Math.sin((Math.PI * i) / 8); return `<circle cx="${x}" cy="${y.toFixed(1)}" r="9.500" fill="${t.f}" stroke="${oscuro(t.c, 0.45)}" stroke-width="1.500"/>` }),
    i: () => P('M0 60 H120 V120 H0Z', '#4f7a14', 'opacity=".55"'),
    e: (t) => N(4, (f) => N([5, 6, 7, 8][f], (i) => { const n = [5, 6, 7, 8][f], x = 60 + (i - (n - 1) / 2) * 11.200, y = 79 + f * 9.300; return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="7.200" fill="${t.f}" stroke="${oscuro(t.c, 0.45)}" stroke-width="1.400"/><ellipse cx="${(x - 2.300).toFixed(1)}" cy="${(y - 2.900).toFixed(1)}" rx="2.200" ry="1.300" transform="rotate(-35 ${(x - 2.300).toFixed(1)} ${(y - 2.900).toFixed(1)})" fill="#fff" opacity=".85"/>` })) + P('M60 73 Q48 66 38 71 Q41 74 39 79 Q46 77 49 82 Q56 80 60 73Z M60 73 Q72 66 82 71 Q79 74 81 79 Q74 77 71 82 Q64 80 60 73Z', '#3fa653', 'stroke="#1b5c2b" stroke-width="1.400" stroke-linejoin="round"') + L('M58 73 Q50 71 43 74 M62 73 Q70 71 77 74', '#1b5c2b', 1) },
}
// ---------- por méritos: no se vende, se gana (src/casino.js, MERITOS) ----------
const GANADA = {
  // Arruinado del todo: un barril con tirantes, su cartel de «se traspasa» y una polilla
  barril: { n: 'Barril de la ruina', c: '#b5763a', b: () => '', i: () => P('M0 60 H120 V120 H0Z', '#f1c9a5') ,
    e: (t) => L('M42 72 L37 90 M78 72 L83 90', '#6b3f1a', 5) + L('M42 72 L37 90 M78 72 L83 90', '#c98a4c', 2.6) + P('M22 87 Q60 80 98 87 Q103 100 101 113 H19 Q17 100 22 87Z', t.f, 'stroke="#4f2a0c" stroke-width="2"') + P('M22 87 Q60 80 98 87 Q60 95 22 87Z', oscuro(t.c, 0.55)) + L('M36 91 Q33 102 34 113 M50 93 Q48 103 49 113 M70 93 Q72 103 71 113 M84 91 Q87 102 86 113', oscuro(t.c, 0.42), 1.5) + L('M20.500 95 Q60 104 99.500 95', '#4d5666', 5) + L('M20.500 95 Q60 104 99.500 95', '#a9b4c4', 2.6)
      + `<g transform="rotate(-5 60 104)"><rect x="37" y="97.500" width="46" height="13" rx="1.500" fill="#fffdf0" stroke="#4f2a0c" stroke-width="1.200"/><text x="60" y="106.500" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="900" font-size="6" fill="#b1122f">SE TRASPASA</text></g>`
      + '<style>@keyframes v{0%,100%{transform:translate(0,0)}25%{transform:translate(5px,-6px)}50%{transform:translate(-2px,-11px)}75%{transform:translate(-6px,-4px)}}@keyframes w{50%{transform:scaleX(.35)}}.v{animation:v 3.6s ease-in-out infinite}.w{animation:w .22s linear infinite;transform-box:fill-box;transform-origin:center}@media(prefers-reduced-motion:reduce){.v,.w{animation:none}}</style><g class="v"><g class="w"><path d="M97 74 Q90 66 89 73 Q90 79 97 76 Q104 79 105 73 Q104 66 97 74Z" fill="#cdbfa6" stroke="#6b5a40" stroke-width="1"/></g><path d="M97 71 V79" stroke="#5a4a32" stroke-width="2" stroke-linecap="round"/></g>' },
}
Object.assign(ROPA, LUJOSA, ANYO, GANADA)

// ---------- cada uno, de serie ----------
const GENTE = {
  antonio: { hair: '#2b1a10', corte: 'rapado', comp: 'casco', ropa: '#d6283b' }, pablo: { hair: '#5a3a22', corte: 'revuelto', barba: 'tresdias', barbaC: '#6b4a2e', ropa: '#7a8a9a' },
  michel: { hair: '#2e1b10', corte: 'raya', barba: 'bigote', barbaC: '#24140a', ropa: '#8a3b3b' }, mario: { hair: '#4a3220', corte: 'rapado', comp: 'ejercito', ropa: '#4f6b34' },
  alvarito: { hair: '#3a2416', corte: 'corto', comp: 'costal', ropa: '#6b1f5a' }, miguel: { hair: '#1b1614', barba: 'suya', gafas: 'suyas', piel: ['#f3c8a2', '#e2a97f'], cuello: '#dfa67c', ropa: '#2f6fb0' },
  esther: { hair: '#c99a5b', corte: 'mono', delante: 'flequillo', comp: 'vuelo', ropa: '#20366e' }, claudia: { hair: '#6b3d22', corte: 'melena', ropa: '#ff8fb5' },
  mabel: { hair: '#5a3420', corte: 'flequillo', comp: 'mickey', ropa: '#e63946' }, cristina: { hair: '#7a4a28', corte: 'mono', comp: 'lazo', ropa: '#ffb3c7' },
  andrea: { hair: '#2e1d14', corte: 'coleta', comp: 'quirofano', ropa: '#35b0a3' }, carmen: { hair: '#1f140e', corte: 'melena', comp: 'flor', ropa: '#f4a259' },
  camille: { hair: '#a8743a', corte: 'bob', comp: 'boina', ropa: '#3a5a9a' }, paula: { hair: '#2a1710', corte: 'rizos', ropa: '#f4c430' },
}

// ---------- catálogo ----------
// Cada pieza se llama hueco-pieza ('pelo-rosa') y así está en la tienda del servidor, que es quien pone el precio.
// Las que aún no tienen precio salen en el editor a oscuras y con candado: para estrenar una, basta con darle precio en shop_items.
const colores = (...ks) => Object.fromEntries(ks.map((k) => [k, COLOR[k].n]))
const nombres = (o, quitar) => ({ ...(quitar ? { nada: quitar } : {}), ...Object.fromEntries(Object.entries(o).filter(([, x]) => x.n).map(([k, x]) => [k, x.n])) })
const TINTES = colores('rojo', 'rosa', 'naranja', 'amarillo', 'verde', 'turquesa', 'azul', 'morado', 'blanco', 'negro', 'oro', 'arcoiris', 'galaxia', 'neon')
export const HUECOS = {
  pelo: { name: 'Color de pelo', color: true, items: colores('negro', 'chocolate', 'castano', 'avellana', 'trigo', 'rubio', 'ceniza', 'platino', 'mechas', 'cobrizo', 'pelirrojo', 'caoba', 'canas', 'blanco', 'rojo', 'rosa', 'naranja', 'verde', 'turquesa', 'azul', 'morado', 'fuego', 'sirena', 'arcoiris', 'galaxia', 'neon') },
  corte: { name: 'Peinado', items: nombres(CORTE) },
  compcol: { name: 'Color del complemento', color: true, items: TINTES },
  comp: { name: 'Complemento', items: nombres(COMP, 'Sin nada') },
  ojos: { name: 'Ojos', items: nombres(OJOS) },
  gafas: { name: 'Gafas', items: nombres(GAFAS, 'Sin gafas') },
  barba: { name: 'Barba y bigote', items: nombres(BARBA, 'Afeitado') },
  piel: { name: 'Piel', items: nombres(PIEL) },
  ropacol: { name: 'Color de la ropa', color: true, items: TINTES },
  ropa: { name: 'Ropa', items: nombres(ROPA) },
}
export const APARTADOS = [['pelo', '💇', 'Pelo', ['pelo', 'corte']], ['ojos', '👀', 'Ojos', ['ojos', 'gafas']], ['cara', '🙂', 'Cara', ['piel', 'barba']], ['comp', '🎀', 'Adornos', ['compcol', 'comp']], ['ropa', '👕', 'Ropa', ['ropacol', 'ropa']]]
export const piezaDe = (id) => { const [h, k] = (id || '').split('-'); return HUECOS[h]?.items[k] ? { hueco: h, k, name: HUECOS[h].items[k] } : null }
export const cambiado = (look) => !!look && Object.keys(HUECOS).some((h) => look[h])
// Lo que lleva alguien de serie en un hueco: quitárselo ('nada') solo tiene sentido si lleva algo
export const deSerie = (key, hueco) => GENTE[key]?.[hueco]
export const esLujo = (id) => !!id && id.startsWith('ropa-') && id.slice(5) in LUJOSA
export const esGanada = (id) => !!id && id.startsWith('ropa-') && id.slice(5) in GANADA
export const esAnyo = (id) => !!id && id.startsWith('ropa-') && id.slice(5) in ANYO
export const llevaComp = (key, look) => { const k = piezaDe(look?.comp)?.k || GENTE[key]?.comp; return !!k && k !== 'nada' }

const cache = new Map()
// cerca: solo la cara, para que en las miniaturas se distingan los ojos y las gafas
export function munecoSrc(key, mood, look, cerca = false) {
  const id = `${key}|${cerca}|${mood}|${Object.keys(HUECOS).map((h) => look[h] || '').join('|')}`
  let u = cache.get(id)
  if (!u) { if (cache.size > 400) cache.clear(); u = `data:image/svg+xml,${encodeURIComponent(cerca ? muneco(key, mood, look).replace('viewBox="0 -10 120 120"', 'viewBox="32 13 56 56"') : muneco(key, mood, look))}`; cache.set(id, u) }
  return u
}

// Las capas de un muñeco, de atrás adelante y ya colocadas en su lienzo: detras (capas y pelo largo), cuerpo y cabeza; defs, los degradados.
// manga y piel son los colores para dibujarle brazos. key puede ser también un muñeco suelto, con los mismos datos que los de GENTE.
// mood: idle, happy y, para QuintoWar, rabia y ay
const GESTO = { rabia: 'boss', ay: 'hurt' } // cómo se llaman esos dos en la cabeza de Miguel
export function capas(key, mood = 'idle', look = {}) {
  const p = GENTE[key] || key, en = (h) => piezaDe(look[h])?.k, happy = mood === 'happy', gesto = mood in GESTO
  const pelo = tinta(en('pelo'), 'pelo', p.hair), corte = CORTE[en('corte') || p.corte], delante = en('corte') ? corte : CORTE[p.delante] || corte
  const kc = en('comp') || p.comp, comp = COMP[kc], cc = comp && tinta(en('compcol'), 'comp', comp.c)
  const piel = PIEL[en('piel')] || {}, s = piel.s || p.piel?.[0] || SKIN, o = piel.o || p.piel?.[1] || SKIN_D, cuello = piel.o || p.cuello || SKIN_D
  const ojos = OJOS[en('ojos')]?.d(piel.o || SKIN_D), gafas = GAFAS[en('gafas') || (key === 'miguel' ? null : p.gafas)], kb = en('barba') || p.barba
  const vello = BARBA[kb]?.d(en('pelo') || !p.barbaC ? pelo : { f: p.barbaC, c: p.barbaC }) || ''
  const kr = en('ropa') || p.traje, ropa = ROPA[kr] || {}, tela = tinta(en('ropacol'), 'ropa', ropa.c || p.ropa)
  const encima = (comp?.d(cc, !en('compcol')) || '') + (gafas?.d() || '')
  let cara
  if (key === 'miguel') {
    cara = miguelHead(GESTO[mood] || mood, { hair: pelo.c, fill: pelo.f, skin: s, skinD: o, ojos: ojos ?? null, beard: kb === 'suya', glasses: !en('gafas'), corte: corte ? corte.f(pelo) : null }) + (piel.d?.() || '') + vello
  } else {
    const vista = ojos || (happy ? L('M33 51 q6 -6 12 0 M55 51 q6 -6 12 0', INK, 2.8) : mood === 'ay' ? L('M34 46.500 L43.500 51 L34 55.500 M66 46.500 L56.500 51 L66 55.500', INK, 2.8) : both((x) => `<ellipse cx="${x}" cy="50" rx="3.6" ry="4.4" fill="${INK}"/><circle cx="${x + 1.3}" cy="48.4" r="1.3" fill="#fff"/>`))
    const boca = happy ? P('M41 61 q9 12 18 0z', '#c8455a', 'stroke="#7a2e1e" stroke-width="1.2"') : mood === 'ay' ? '<ellipse cx="50" cy="65.500" rx="4.800" ry="5.200" fill="#7a2030"/><ellipse cx="50" cy="68" rx="2.900" ry="2" fill="#ff7a8a"/>' : mood === 'rabia' ? P('M41 62.500 Q50 65 60 60.500 Q59 70 50.500 70 Q43.500 70 41 62.500Z', '#7a2030', 'stroke="#7a2e1e" stroke-width="1.200"') + P('M42.500 63.500 Q50 65.500 58.800 61.800 L58 65.500 Q50 67.500 43.800 66.300Z', '#fff') : L('M44 62 q6 5 12 0', '#7a2e1e', 2.4)
    const cejas = gesto ? L(mood === 'ay' ? 'M32 42 Q37 38 44 37.500 M68 42 Q63 38 56 37.500' : 'M32 39.500 L45.500 44.500 M68 39.500 L54.500 44.500', oscuro(pelo.c, 0.3), 3.2) : ''
    cara = `<g fill="${o}"><ellipse cx="21" cy="52" rx="5" ry="7"/><ellipse cx="79" cy="52" rx="5" ry="7"/></g><ellipse cx="50" cy="50" rx="29" ry="28" fill="${s}"/>${piel.d?.() || ''}${vista}<g fill="${BLUSH}" opacity="${piel.rubor || '.45'}"><ellipse cx="31" cy="58" rx="5" ry="3"/><ellipse cx="69" cy="58" rx="5" ry="3"/></g>${boca}${kc ? '' : vello}${delante.f(pelo)}${kc ? vello : ''}${cejas}`
  }
  const cabeza = (x) => `<g transform="translate(60 40) scale(0.86) translate(-50 -50)">${x}</g>`
  return {
    defs: `<defs>${pelo.defs}${cc?.defs || ''}${tela.defs}<clipPath id="cuerpo"><path d="${CUERPO}"/></clipPath></defs>`,
    detras: (ropa.b?.(tela) || '') + (corte?.b ? cabeza(corte.b(pelo)) : ''),
    cuerpo: P(CUERPO, tela.f) + (ropa.i ? `<g clip-path="url(#cuerpo)">${ropa.i(tela)}</g>` : '') + P(CUERPO, 'none', 'stroke="#3a2418" stroke-opacity=".55" stroke-width="2"') + P('M52 58 h16 v13 q-8 8 -16 0z', cuello) + (ropa.e?.(tela) || ''),
    cabeza: cabeza(cara + encima), manga: tela.c, piel: s, traje: kr,
  }
}
export function muneco(key, mood, look) {
  const m = capas(key, mood, look)
  return `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 -10 120 120">${m.defs}${m.detras}${m.cuerpo}${m.cabeza}</svg>`
}
