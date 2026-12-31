// Dibujos de «Andrea entre dos tierras»: los ocho que persiguen, los platos y las dos ciudades. Todo propio, por código.
import { svgUri } from './portadaArt'

const TINTA = '#2a1a10', B = `stroke="${TINTA}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"`
const svg = (b, w = 120, h = 130) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w * 2}" height="${h * 2}">${b}</svg>`
const P = (d, f, x = B) => `<path d="${d}" fill="${f}" ${x}/>`
const L = (d, c = TINTA, w = 4) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`
const C = (x, y, r, f, e = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${e}/>`
// ojos según el ánimo: a por ti · z dormido · m mareado por la anestesia · g de bronca · f feliz
const ojos = (x1, x2, y, m, r = 6.5) => [x1, x2].map((x, i) => {
  if (m === 'z') return L(`M${x - r} ${y} q${r} ${r} ${r * 2} 0`, TINTA, 4)
  if (m === 'f') return L(`M${x - r} ${y + 2} q${r} -${r * 1.3} ${r * 2} 0`, TINTA, 4)
  if (m === 'm') return C(x, y, r + 1.5, '#fff', `stroke="${TINTA}" stroke-width="2.5"`) + L(`M${x} ${y} q3 -3 4 1 q-1 5 -6 3 q-4 -5 1 -9`, '#5a3fa0', 2.6)
  return C(x, y, r + 1, '#fff', `stroke="${TINTA}" stroke-width="2.5"`) + C(x + (i ? -1 : 1), y + 1, r * 0.55, TINTA) + (m === 'g' ? L(`M${x - r - 2} ${y - r - (i ? 1 : 7)} L${x + r + 2} ${y - r - (i ? 7 : 1)}`, TINTA, 4.5) : '')
}).join('')
const boca = (x, y, m, s = 1) => (m === 'g' ? P(`M${x - 10 * s} ${y} q${10 * s} -7 ${20 * s} 0 q-2 ${13 * s} -${10 * s} ${13 * s} q-${8 * s} 0 -${10 * s} -${13 * s}z`, '#a3243a', `stroke="${TINTA}" stroke-width="3"`)
  : m === 'z' || m === 'm' ? C(x, y + 3, 4 * s, '#a3243a', `stroke="${TINTA}" stroke-width="2.5"`) : L(`M${x - 9 * s} ${y} q${9 * s} ${9 * s} ${18 * s} 0`, TINTA, 3.6))
const colorete = (a, b, y) => `<g fill="#f2776b" opacity=".5"><ellipse cx="${a}" cy="${y}" rx="6" ry="4"/><ellipse cx="${b}" cy="${y}" rx="6" ry="4"/></g>`
const PIEL = '#f6cfac', MORENA = '#e8b48c'
const barretina = (x, y, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})">${P('M-32 4 Q-34 -30 0 -34 Q38 -36 44 -12 Q46 2 36 4 Q34 -10 26 -10 L30 4Z', '#d6263a')}${P('M-34 4 Q0 -12 32 4 L32 12 Q0 -3 -34 12Z', '#2b2b33')}</g>`

const DIBUJO = {
  gegant: (m) => P('M22 124 L34 74 Q60 62 86 74 L98 124Z', '#8a2440') + P('M50 72 H70 L74 124 H46Z', '#ffd45a') + P('M28 104 q32 10 64 0', 'none')
    + P('M30 46 Q30 16 60 16 Q90 16 90 46 Q90 82 60 84 Q30 82 30 46Z', PIEL) + P('M30 48 Q30 92 60 98 Q90 92 90 48 Q82 62 60 60 Q38 62 30 48Z', '#5a3420') + P('M42 64 Q60 54 78 64 Q60 71 42 64Z', '#7a4a2c')
    + ojos(47, 73, 44, m) + (m === 'a' ? L('M38 33 l14 5 M82 33 l-14 5', '#5a3420', 5) : '') + P('M28 28 L26 2 L42 14 L60 -1 L78 14 L94 2 L92 28 Q60 18 28 28Z', '#ffc93a') + C(60, 15, 4, '#d6263a') + C(38, 18, 3, '#2f9bd6') + C(82, 18, 3, '#2f9bd6'),
  drac: (m) => P('M30 100 Q2 96 6 66 Q20 74 34 70Z M90 100 Q118 96 114 66 Q100 74 86 70Z', '#2a7a3c') + P('M28 124 Q22 76 60 74 Q98 76 92 124Z', '#3fae58') + P('M44 124 Q42 88 60 88 Q78 88 76 124Z', '#ffe27a')
    + P('M34 24 L22 0 L46 14Z M86 24 L98 0 L74 14Z', '#ffb03a') + P('M26 46 Q26 12 60 12 Q94 12 94 46 Q98 82 60 82 Q22 82 26 46Z', '#48c268') + P('M34 60 Q60 46 86 60 Q88 80 60 80 Q32 80 34 60Z', '#8fe39b')
    + C(50, 62, 2.8, TINTA) + C(70, 62, 2.8, TINTA) + ojos(45, 75, 40, m, 7.5) + L('M44 71 q16 8 32 0', TINTA, 3.6) + (m === 'z' ? '' : P('M50 73 l4 8 l4 -7z M62 74 l4 7 l4 -8z', '#fff', `stroke="${TINTA}" stroke-width="2"`)) + P('M54 13 l6 -12 l6 12z', '#ffb03a'),
  tio: (m) => P('M24 118 l-8 8 M96 118 l8 8', 'none', `stroke="#7a4a2c" stroke-width="9" stroke-linecap="round"`) + P('M16 70 Q16 44 60 44 Q104 44 104 70 V96 Q104 120 60 120 Q16 120 16 96Z', '#a4693c') + P('M18 88 Q60 104 102 88 L104 100 Q104 122 60 122 Q16 122 16 100Z', '#d6263a') + L('M22 100 q38 14 76 0 M22 110 q38 14 76 0', '#ffd45a', 3)
    + `<ellipse cx="60" cy="70" rx="37" ry="24" fill="#e6bd86" stroke="${TINTA}" stroke-width="4"/>` + L('M34 60 q26 -14 52 0', '#c79a62', 2.6) + ojos(47, 73, 66, m) + colorete(38, 82, 76) + boca(60, 79, m, 0.8) + barretina(58, 44, 1),
  caganer: (m) => P('M18 116 Q12 86 40 84 L52 112Z M102 116 Q108 86 80 84 L68 112Z', '#2c3f6e') + `<ellipse cx="28" cy="121" rx="15" ry="7" fill="#5a3420" ${B}/><ellipse cx="92" cy="121" rx="15" ry="7" fill="#5a3420" ${B}/>` + P('M34 108 Q30 70 60 70 Q90 70 86 108 Q60 116 34 108Z', '#fff') + P('M34 98 Q60 106 86 98 L86 109 Q60 117 34 109Z', '#d6263a')
    + P('M31 48 Q31 20 60 20 Q89 20 89 48 Q89 78 60 78 Q31 78 31 48Z', PIEL) + ojos(48, 72, 50, m) + colorete(40, 80, 60) + (m === 'para' ? L('M52 66 h16', TINTA, 4) + L('M40 40 l10 4 M80 40 l-10 4', TINTA, 4) : boca(60, 64, m)) + barretina(58, 32, 1.02),
  costalero: (m) => P('M20 124 Q14 80 60 76 Q106 80 100 124Z', '#fdfdf8') + P('M22 106 Q60 116 98 106 L100 124 H20Z', '#2b2b33') + L('M36 92 q8 8 20 6 M84 92 q-8 8 -20 6', '#cfcfc4', 3) + P('M29 50 Q29 18 60 18 Q91 18 91 50 Q91 84 60 84 Q29 84 29 50Z', MORENA) + `<path d="M34 64 Q60 88 86 64 Q84 84 60 84 Q36 84 34 64Z" fill="#5a3a28" opacity=".35"/>`
    + ojos(47, 73, 50, m) + (m === 'a' ? L('M37 39 l14 5 M83 39 l-14 5', '#2a1a10', 5) : '') + boca(60, 67, m) + P('M24 42 Q18 4 60 2 Q102 4 96 42 Q92 28 60 27 Q28 28 24 42Z', '#f3ead6') + P('M25 34 Q60 14 95 34 L97 44 Q60 26 23 44Z', '#fffaf0') + P('M92 34 Q112 46 104 76 L94 72 Q98 54 88 42Z', '#f3ead6'),
  caballo: (m) => P('M26 124 Q18 82 60 78 Q102 82 94 124Z', '#8a5230') + P('M38 26 L34 0 L54 16Z M82 26 L86 0 L66 16Z', '#8a5230') + P('M34 36 Q34 12 60 12 Q86 12 86 36 L84 66 Q88 98 60 98 Q32 98 36 66Z', '#a8683c') + P('M52 12 Q60 2 68 12 L66 50 L60 58 L54 50Z', '#33211a') + P('M36 74 Q60 64 84 74 Q86 98 60 98 Q34 98 36 74Z', '#f0cda4') + C(51, 80, 3.4, TINTA) + C(69, 80, 3.4, TINTA)
    + ojos(43, 77, 46, m) + L('M50 89 q10 6 20 0', TINTA, 3.4) + L('M35 64 Q60 56 85 64', '#c2263c', 6) + [36, 48, 60, 72, 84].map((x, i) => C(x, 24 - Math.abs(i - 2) * -3, 5.5, ['#ffd45a', '#d6263a'][i % 2], `stroke="${TINTA}" stroke-width="2.4"`)).join(''),
  senora: (m) => P('M20 124 Q22 80 60 78 Q98 80 100 124Z', '#d6263a') + [[36, 100], [52, 92], [70, 96], [86, 104], [44, 114], [64, 112], [80, 118], [30, 116]].map(([x, y]) => C(x, y, 4, '#fff')).join('') + P('M34 80 Q60 104 86 80 Q74 74 60 75 Q46 74 34 80Z', '#ffd45a') + C(60, 10, 14, '#2a1a1c', B) + P('M28 50 Q28 16 60 16 Q92 16 92 50 Q92 82 60 82 Q28 82 28 50Z', MORENA) + P('M27 52 Q24 14 60 14 Q96 14 93 52 Q86 32 60 30 Q34 32 27 52Z', '#2a1a1c')
    + ojos(47, 73, 50, m) + colorete(39, 81, 61) + (m === 'a' ? P('M50 65 q10 -5 20 0 q-10 10 -20 0z', '#c2263c', `stroke="${TINTA}" stroke-width="2"`) : boca(60, 66, m)) + C(30, 66, 5, '#ffc93a', `stroke="${TINTA}" stroke-width="2"`) + C(90, 66, 5, '#ffc93a', `stroke="${TINTA}" stroke-width="2"`) + C(82, 20, 9, '#ff5a7a', B) + C(82, 20, 3.5, '#a3243a')
    + `<g transform="translate(98 104) rotate(16)">${P('M0 10 L-24 -20 Q0 -42 24 -20Z', '#ffe9c4')}${L('M0 10 L-12 -28 M0 10 L0 -32 M0 10 L12 -28', '#c2263c', 3)}</g>`,
  cunado: (m) => P('M18 124 Q14 80 60 78 Q106 80 102 124Z', '#3a7ac2') + P('M44 79 L60 100 L76 79 L68 74 H52Z', '#fff') + P('M20 100 Q34 82 42 80 L46 124 H20Z M100 100 Q86 82 78 80 L74 124 H100Z', '#5a7a3c') + P('M29 48 Q29 16 60 16 Q91 16 91 48 Q91 82 60 82 Q29 82 29 48Z', PIEL) + P('M29 44 Q24 14 58 12 Q92 10 91 42 Q82 28 70 26 Q44 34 29 44Z', '#4a2c1c')
    + (m === 'a' || m === 'para' ? P('M34 42 h23 v8 q-2 9 -11 9 t-12 -9z M63 42 h23 v8 q-2 9 -11 9 t-12 -9z', '#1d1d24') + L('M56 45 h8', TINTA, 4) + L('M39 46 h7 M68 46 h7', '#8fa0c0', 2.6) : ojos(47, 73, 49, m)) + colorete(38, 82, 63) + (m === 'a' ? P('M46 64 q14 14 28 0z', '#fff', `stroke="${TINTA}" stroke-width="3"`) : boca(60, 66, m))
    + `<g transform="translate(20 96)">${P('M-14 -20 H14 L11 18 H-11Z', '#dff6b8')}${P('M-12 -8 H12 L10 16 H-10Z', '#b8e06a', '')}${L('M4 -20 L10 -34', '#e0506a', 4)}${P('M-10 -20 q-6 -14 6 -14 q2 10 2 14z', '#3fae58', `stroke="${TINTA}" stroke-width="2"`)}</g>`,
}
export const genteSrc = (k, m = 'a') => svgUri(`lb-${k}-${m}`, () => svg(DIBUJO[k](m)))

const pinita = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">${P('M0 -8 Q-16 -26 -6 -30 Q-2 -22 0 -36 Q2 -22 6 -30 Q16 -26 0 -8Z', '#3fae58')}${P('M-15 6 Q-15 -12 0 -12 Q15 -12 15 6 Q15 26 0 26 Q-15 26 -15 6Z', '#ffc93a')}${L('M-10 -4 L10 18 M10 -4 L-10 18', '#c98a12', 3)}</g>`
const COSAS = {
  pina: () => svg(pinita(60, 68, 2), 120, 130),
  jeringa: () => svg(`<g transform="rotate(38 60 65)">${P('M52 -2 H68 V8 H52Z M57 8 H63 V28 H57Z', '#cfd8e6')}${P('M42 26 H78 V34 H42Z', '#8fa0c0')}${P('M46 34 H74 V92 H46Z', '#f4fbff')}${P('M48 54 H72 V90 H48Z', '#4fd6c4', '')}${L('M64 46 h9 M64 58 h9 M64 70 h9 M64 82 h9', TINTA, 3)}${P('M54 92 H66 V100 H54Z', '#8fa0c0')}${L('M60 101 V126', '#6c7a94', 4)}</g>`),
  // platos: 0 y 2 de una tierra, 1 de la otra según la ciudad (ver PLATOS)
  tomaquet: () => svg(P('M10 84 Q8 44 60 40 Q112 44 110 84 Q110 100 60 100 Q10 100 10 84Z', '#d99a52') + P('M18 80 Q18 50 60 47 Q102 50 102 80 Q102 90 60 90 Q18 90 18 80Z', '#f08a5a', '') + [[36, 66], [56, 60], [78, 66], [46, 78], [68, 80], [90, 76]].map(([x, y]) => C(x, y, 5, '#d6362a')).join('') + L('M30 58 q8 -5 14 -5', '#ffd9b8', 4)),
  crema: () => svg(P('M8 66 H112 Q108 104 60 104 Q12 104 8 66Z', '#b3541e') + `<ellipse cx="60" cy="66" rx="52" ry="19" fill="#e8a83a" ${B}/>` + `<ellipse cx="60" cy="66" rx="42" ry="13" fill="#b86a1c"/>` + L('M34 62 q10 -6 18 0 t18 0 t16 0', '#ffd45a', 4)),
  calsots: () => svg([28, 46, 64, 82].map((x, i) => P(`M${x} 112 L${x + 4} 58 Q${x - 6} 30 ${x + 2 + i * 3} 10 Q${x + 16} 32 ${x + 14} 58 L${x + 14} 112Z`, i % 2 ? '#f6f3dc' : '#fffbe6')).join('') + [28, 46, 64, 82].map((x, i) => P(`M${x + 4} 56 Q${x - 6} 30 ${x + 2 + i * 3} 10 Q${x + 16} 32 ${x + 14} 56Z`, '#58b04c', '')).join('') + P('M20 84 H104 V96 H20Z', '#d6263a')),
  salmorejo: () => svg(P('M8 62 H112 Q108 108 60 108 Q12 108 8 62Z', '#fffaf0') + `<ellipse cx="60" cy="62" rx="52" ry="20" fill="#f0703c" ${B}/>` + P('M36 58 q10 -10 20 0 q-2 9 -10 9 q-9 0 -10 -9z', '#fff', `stroke="${TINTA}" stroke-width="2"`) + C(46, 60, 4.5, '#ffc93a') + [[66, 56], [76, 62], [70, 68], [84, 58]].map(([x, y]) => `<rect x="${x}" y="${y}" width="9" height="6" rx="2" fill="#a3243a"/>`).join('')),
  jamon: () => svg(P('M16 74 Q14 34 56 30 Q96 30 100 62 Q100 98 58 100 Q20 100 16 74Z', '#c2413a') + P('M16 74 Q14 34 56 30 Q66 30 74 32 Q40 40 38 70 Q38 88 46 99 Q20 94 16 74Z', '#f4c9a4') + C(74, 66, 10, '#f7e6cf', `stroke="${TINTA}" stroke-width="3"`) + L('M96 50 L114 32', '#f7e6cf', 11) + L('M52 52 q12 -8 24 -6', '#f0a08a', 4)),
  espeto: () => svg(L('M12 118 L108 12', '#c9a468', 8) + [[34, 94], [56, 70], [78, 46]].map(([x, y]) => `<g transform="translate(${x} ${y}) rotate(-138)">${P('M-24 0 Q0 -14 22 0 L34 -9 V9 L22 0 Q0 14 -24 0Z', '#9fb4c8')}${C(-13, -2, 2.6, TINTA)}</g>`).join('')),
  turron: () => svg(P('M16 44 L78 30 L106 48 V84 L44 102 L16 80Z', '#e6bd86') + P('M16 44 L78 30 L106 48 L44 66Z', '#f7e0b4') + [[44, 48], [66, 42], [84, 48], [56, 56], [28, 66], [62, 82], [84, 74]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="6" ry="4" fill="#a4693c"/>`).join('')),
  caca: () => svg(P('M20 108 Q8 84 32 80 Q22 60 46 58 Q42 36 66 26 Q64 44 78 56 Q96 60 88 80 Q112 86 100 108 Q60 118 20 108Z', '#8a5230') + ojos(46, 74, 82, 'a', 6) + boca(60, 94, 'a', 0.8)),
  rebujito: () => svg(P('M8 92 Q14 70 40 76 Q56 58 78 74 Q110 72 112 94 Q104 116 60 114 Q14 114 8 92Z', '#cfe97a') + P('M30 88 q14 -8 26 -2', 'none', `stroke="#fff" stroke-width="5" stroke-linecap="round"`) + P('M66 84 q-4 -16 10 -14 q4 10 -2 16z', '#3fae58')),
}
export const cosaSrc = (k) => svgUri('lb-c-' + k, COSAS[k])
export const PLATOS = [['tomaquet', 'crema', 'calsots'], ['salmorejo', 'jamon', 'espeto'], ['tomaquet', 'jamon', 'crema']]
export const NOMBRE = { tomaquet: '¡Pan con tomate!', crema: '¡Crema catalana!', calsots: '¡Calçots!', salmorejo: '¡Salmorejo!', jamon: '¡Jamón!', espeto: '¡Espeto!' }

// ---------- ciudades ----------
const CIELO = [['#ffb27a', '#ff7f92', '#6a4fb0'], ['#57b7f0', '#a8def7', '#ffe9b8'], ['#0d1440', '#3a2a7a', '#a8486e']]
function agujas(g, x, y, s, c) { // la Sagrada Familia, de lejos
  g.fillStyle = c
  for (const [dx, h, w] of [[-30, 60, 9], [-18, 78, 9], [18, 78, 9], [30, 60, 9], [0, 104, 13]]) {
    g.beginPath(); g.moveTo(x + (dx - w) * s, y); g.quadraticCurveTo(x + (dx - w * 0.8) * s, y - h * 0.6 * s, x + dx * s, y - h * s); g.quadraticCurveTo(x + (dx + w * 0.8) * s, y - h * 0.6 * s, x + (dx + w) * s, y); g.fill()
    g.beginPath(); g.arc(x + dx * s, y - h * s, 2.8 * s, 0, 7); g.fill()
  }
  g.fillRect(x - 40 * s, y - 26 * s, 80 * s, 26 * s)
}
function giralda(g, x, y, s, c, luz) {
  g.fillStyle = c; g.fillRect(x - 13 * s, y - 84 * s, 26 * s, 84 * s); g.fillRect(x - 16 * s, y - 88 * s, 32 * s, 6 * s); g.fillRect(x - 9 * s, y - 104 * s, 18 * s, 18 * s); g.fillRect(x - 5 * s, y - 116 * s, 10 * s, 14 * s)
  g.beginPath(); g.moveTo(x - 6 * s, y - 115 * s); g.lineTo(x, y - 128 * s); g.lineTo(x + 6 * s, y - 115 * s); g.fill(); g.fillRect(x - 1 * s, y - 136 * s, 2 * s, 10 * s)
  g.fillRect(x + 13 * s, y - 34 * s, 62 * s, 34 * s); g.fillStyle = luz
  for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(x, y - (16 + i * 19) * s, 3.4 * s, Math.PI, 0); g.rect(x - 3.4 * s, y - (16 + i * 19) * s, 6.8 * s, 7 * s); g.fill() }
}
function casas(g, W, y, c, h, k) { g.fillStyle = c; for (let x = -10, i = 0; x < W; i++) { const w = 22 + ((i * 37 + k) % 24), a = h * (0.5 + ((i * 53 + k * 7) % 50) / 100); g.fillRect(x, y - a, w + 1, a + 2); x += w } }
export function farolillos(g, W, y, n, cae = 12) {
  g.strokeStyle = 'rgba(255,240,210,.7)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, y); g.quadraticCurveTo(W / 2, y + cae * 2, W, y); g.stroke()
  for (let i = 0; i < n; i++) { const a = (i + 0.5) / n, x = a * W, h = y + 4 * a * (1 - a) * cae + 5; g.fillStyle = ['#ff5a6e', '#ffd45a', '#4fc48a', '#5ab4f0'][i % 4]; g.beginPath(); g.ellipse(x, h + 4, 6, 6.5, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.45)'; g.fillRect(x - 6, h + 3, 12, 1.6) }
}
export function cielo(g, W, H, n, y) { // y: dónde acaban las casas del fondo
  const [a, b, c] = CIELO[n], gr = g.createLinearGradient(0, 0, 0, Math.max(60, y)); gr.addColorStop(0, n === 0 ? c : a); gr.addColorStop(0.6, b); gr.addColorStop(1, n === 0 ? a : c); g.fillStyle = gr; g.fillRect(0, 0, W, H)
  if (n === 2) { g.fillStyle = '#fff'; for (let i = 0; i < 40; i++) { g.globalAlpha = 0.3 + (i % 5) * 0.14; g.fillRect((i * 97) % W, (i * 41) % Math.max(30, y * 0.7), 2, 2) } g.globalAlpha = 1 } else { g.fillStyle = 'rgba(255,246,206,.9)'; g.beginPath(); g.arc(n ? W * 0.2 : W * 0.84, Math.max(24, y * 0.42), 18, 0, 7); g.fill() }
  const s = Math.min(1.7, Math.max(0.42, y / 165))
  if (n !== 1) { casas(g, n ? W / 2 : W, y, n ? '#2a1f5e' : '#8a4a8c', 40 * s, 3); agujas(g, W * (n ? 0.2 : 0.3), y, s, n ? '#4b3a8c' : '#5a3476') }
  if (n !== 0) { g.save(); if (n === 2) { g.beginPath(); g.rect(W / 2, 0, W, H); g.clip() } casas(g, W, y, n === 2 ? '#3a2358' : '#fff3da', 34 * s, 11); giralda(g, W * (n === 2 ? 0.74 : 0.66), y, s, n === 2 ? '#7a4668' : '#d9935a', n === 2 ? '#ffd77a' : '#8a4a2c'); g.restore() }
}
// Las manzanas: bloque con altura, tejado y patio. Barcelona, con las esquinas cortadas; Sevilla, encalada y con tejas
const TIERRA = [{ calle: '#4a4668', lado: '#8c4a3c', pared: '#e89a62', techo: '#f7c98c', borde: '#fff0cf' }, { calle: '#d9a65a', lado: '#b9b2a4', pared: '#fffdf4', techo: '#c9623a', borde: '#ffe9b0' }]
export function pintaMapa(g, m, T, x0, y0, n) {
  const COLS = m[0].length, ROWS = m.length, es = (c, r) => r < 0 || r >= ROWS || c < 0 || c >= COLS || m[r][c] === '#'
  const lado = (c) => (n < 2 ? n : c < COLS / 2 ? 0 : 1)
  for (let c = 0; c < COLS; c++) { g.fillStyle = TIERRA[lado(c)].calle; g.fillRect(x0 + c * T, y0, T + 1, ROWS * T) }
  const forma = (i, mete, dy) => { // silueta de todas las casas de ese lado, metida `mete` px por los bordes que dan a la calle
    const k = i ? T * 0.34 : T * 0.42
    g.beginPath()
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (es(c, r) && lado(c) === i) {
      const u = es(c, r - 1), d = es(c, r + 1), l = es(c - 1, r), q = es(c + 1, r), X = x0 + c * T, Y = y0 + r * T + dy
      const a = X + (l ? 0 : mete), b = X + T - (q ? 0 : mete), t = Y + (u ? 0 : mete), f = Y + T - (d ? 0 : mete)
      const esq = [!u && !l, !u && !q, !d && !q, !d && !l].map((z) => (z ? Math.max(1, k - mete * 0.4) : 0)), [e1, e2, e3, e4] = esq
      const curva = (cx, cy, x2, y2) => (i ? g.quadraticCurveTo(cx, cy, x2, y2) : g.lineTo(x2, y2))
      // donde la pared dobla hacia dentro, el borde también tiene que doblar: se quita un cuadradito de esa esquina
      const mu = (dc, dr) => (es(c + dc, r) && es(c, r + dr) && !es(c + dc, r + dr) ? mete : 0), n1 = mu(-1, -1), n2 = mu(1, -1), n3 = mu(1, 1), n4 = mu(-1, 1)
      if (n1) { g.moveTo(a, t + n1); g.lineTo(a + n1, t + n1); g.lineTo(a + n1, t) } else g.moveTo(a + e1, t)
      if (n2) { g.lineTo(b - n2, t); g.lineTo(b - n2, t + n2); g.lineTo(b, t + n2) } else { g.lineTo(b - e2 + (q ? 0.6 : 0), t); curva(b, t, b, t + e2) }
      if (n3) { g.lineTo(b, f - n3); g.lineTo(b - n3, f - n3); g.lineTo(b - n3, f) } else { g.lineTo(b, f - e3 + (d ? 0.6 : 0)); curva(b, f, b - e3, f) }
      if (n4) { g.lineTo(a + n4, f); g.lineTo(a + n4, f - n4); g.lineTo(a, f - n4) } else { g.lineTo(a + e4, f); curva(a, f, a, f - e4) }
      if (!n1) { g.lineTo(a, t + e1); curva(a, t, a + e1, t) }
      g.closePath()
    }
  }
  for (const i of n < 2 ? [n] : [0, 1]) {
    const K = TIERRA[i], gr = T * 0.13
    g.fillStyle = 'rgba(20,10,30,.28)'; forma(i, T * 0.1, T * 0.2); g.fill()
    g.fillStyle = K.lado; forma(i, T * 0.1, T * 0.08); g.fill()
    g.fillStyle = K.borde; forma(i, T * 0.1, -T * 0.06); g.fill()
    g.fillStyle = K.pared; forma(i, T * 0.1 + gr * 0.55, -T * 0.06); g.fill()
    g.fillStyle = K.techo; forma(i, T * 0.1 + gr * 1.6, -T * 0.06); g.fill()
  }
  const mismo = (c, r, i) => c > 0 && r > 0 && c < COLS - 1 && r < ROWS - 1 && es(c, r) && lado(c) === i
  // patios con árboles, claraboyas y macetas donde hay sitio
  for (let r = 1; r < ROWS - 1; r++) for (let c = 1; c < COLS - 1; c++) {
    if (!es(c, r)) continue
    const i = lado(c), X = x0 + c * T, Y = y0 + r * T, z = (c * 7 + r * 13) % 5
    if (mismo(c + 1, r, i) && mismo(c, r + 1, i) && mismo(c + 1, r + 1, i) && !mismo(c - 1, r, i) && !mismo(c, r - 1, i)) {
      let w = 2, h = 2; while (mismo(c + w, r, i) && mismo(c + w, r + 1, i)) w++; while (mismo(c, r + h, i) && mismo(c + 1, r + h, i)) h++
      const kx = w >> 1, ky = h >> 1, q = T * 0.36
      for (let v = 0; v < kx * ky; v++) {
      const cx = X + (T * w * ((v % kx) + 0.5)) / kx, cy = Y + (T * h * (((v / kx) | 0) + 0.5)) / ky - T * 0.06
      g.fillStyle = i ? '#fff6e0' : '#d98a56'; g.fillRect(cx - q - 1.5, cy - q - 1.5, q * 2 + 3, q * 2 + 3); g.fillStyle = i ? '#5ab4e0' : '#5aa856'; g.fillRect(cx - q, cy - q, q * 2, q * 2)
      if (i) { g.fillStyle = '#2f7ab8'; for (let a = 0; a < 4; a++) g.fillRect(cx - q + ((a % 2) * q), cy - q + (a >> 1) * q + (a % 2 ? 0 : 0), q * 0.5, q * 0.5); g.fillStyle = '#fff'; g.beginPath(); g.arc(cx, cy, q * 0.34, 0, 7); g.fill(); g.fillStyle = '#7fd3ff'; g.beginPath(); g.arc(cx, cy, q * 0.2, 0, 7); g.fill() } else { g.fillStyle = '#2f7a3c'; for (const [a, b] of [[-0.4, -0.3], [0.35, -0.1], [-0.1, 0.42]]) { g.beginPath(); g.arc(cx + a * q, cy + b * q, q * 0.4, 0, 7); g.fill() } }
    }} else if (z === 1 && i) { g.fillStyle = '#fff3d0'; g.fillRect(X + T * 0.38, Y + T * 0.3, T * 0.24, T * 0.24) } else if (z === 3 && i) { g.fillStyle = '#3f8a3c'; g.beginPath(); g.arc(X + T / 2, Y + T * 0.44, T * 0.2, 0, 7); g.fill(); g.fillStyle = '#ff9a2e'; for (const [a, b] of [[-3, -2], [3, 0], [0, 4]]) { g.beginPath(); g.arc(X + T / 2 + a, Y + T * 0.44 + b, 1.8, 0, 7); g.fill() } }
  }
}
