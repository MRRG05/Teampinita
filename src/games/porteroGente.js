import { mix, miguelHead } from './miguelArt'
import { PIEZAS } from '../muneco'

// La gente de «El portero del grupo», de cintura para arriba y con manos. La cabeza es la de miguelArt (con sus gestos) y los
// peinados, gorros, gafas y barbas son las piezas de los muñecos de la app, así que a cada uno se le reconoce.
// Se pintan como <img> (data URI) para que el modo oscuro forzado de algunos móviles no los oscurezca.
// look: { hair, corte, comp, compC, gafas, barba, barbaC, piel, fem, traje, c (color de la ropa), pose, obj, mesa, sube, tipo }
const { CORTE, COMP, GAFAS, BARBA, PIEL, ROPA } = PIEZAS
const INK = '#2a1a10', BR = '#3a2418', PIELES = ['#f6cfac', '#e3ad86']
const osc = (c, k = 0.22) => mix(c, '#000000', k), cla = (c, k = 0.4) => mix(c, '#ffffff', k)
const P = (d, f, x = '') => `<path d="${d}" fill="${f}" ${x}/>`
const L = (d, s, w, x = '') => `<path d="${d}" stroke="${s}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round" ${x}/>`
const N = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('')
const C = (x, y, r, f, x2 = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${x2}/>`
const T = (x, y, s, t, f, x2 = '') => `<text x="${x}" y="${y}" font-size="${s}" text-anchor="middle" font-family="system-ui,-apple-system,'Segoe UI',sans-serif" font-weight="900" fill="${f}" ${x2}>${t}</text>`
const BORDE = `stroke="${BR}" stroke-opacity=".55" stroke-width="2.4" stroke-linejoin="round"`
const tono = (c) => ({ f: c, c })

// ---------- cuerpo y ropa (hombros en y=124, mostrador en y=200) ----------
const TORSO = 'M28 204 Q24 142 74 125 Q100 133 126 125 Q176 142 172 204Z'
const PANO = (n, c, o = 0.13) => N(n, (i) => L(`M${46 + i * 22} 208 Q${50 + i * 20} 178 ${54 + i * 19} 160`, c, 3, `opacity="${o}"`))
const chapa = (x, y, t, f = '#f4c430', k = '#3a2400') => `<rect x="${x - 17}" y="${y - 7}" width="34" height="14" rx="3" fill="${f}" stroke="${osc(f, 0.35)}" stroke-width="1.5"/>${T(x, y + 4, 10, t, k)}`
// d: dentro del torso; s: por encima del cuello; b: por detrás; m: color de la manga; r: rayas de la manga
const TRAJES = {
  camiseta: (c) => ({ d: PANO(6, osc(c, 0.4)), s: L('M76 128 Q100 150 124 128', osc(c, 0.22), 5) }),
  bata: (c, k) => ({ m: '#f7f9fd', d: P('M0 100 H200 V210 H0Z', '#f7f9fd') + P('M78 118 L100 176 L122 118Z', c) + L('M100 176 V208', '#c3cede', 2.6) + `<rect x="121" y="166" width="29" height="26" rx="3" fill="#eef2f9" stroke="#c3cede" stroke-width="2"/>` + (k.cruz === 0 ? '' : P('M132 170 h7 v5.500 h5.500 v7 h-5.500 v5.500 h-7 v-5.500 h-5.500 v-7 h5.500z', k.cruz || '#1d9a5b')) + L('M127 160 v9', '#2f6fe8', 3), s: P('M78 121 L100 178 L84 158 L74 150 L70 130Z M122 121 L100 178 L116 158 L126 150 L130 130Z', '#fff', 'stroke="#c3cede" stroke-width="2" stroke-linejoin="round"') + (k.fonendo ? L('M76 124 Q66 158 86 170 M124 124 Q132 150 118 160', '#33415a', 4.4) + C(87, 176, 8, '#8fa0b8', 'stroke="#33415a" stroke-width="3"') : '') }),
  pijama: (c) => ({ d: PANO(6, osc(c, 0.4)) + `<rect x="118" y="164" width="30" height="24" rx="3" fill="${osc(c, 0.08)}" stroke="${osc(c, 0.25)}" stroke-width="2"/>` + L('M126 158 v10 M133 157 v11', '#2f6fe8', 3) + L('M133 157 v11', '#e0283f', 3), s: P('M78 124 L100 158 L122 124 Q100 134 78 124Z', '#fff') + L('M76 124 L100 160 L124 124', osc(c, 0.25), 5) + `<g transform="rotate(4 66 172)"><rect x="54" y="162" width="25" height="30" rx="3" fill="#fff" stroke="#8a93a8" stroke-width="1.500"/><rect x="54" y="162" width="25" height="8" fill="${osc(c, 0.2)}"/><rect x="58" y="173" width="9" height="11" rx="2" fill="#dfe9f5"/>${L('M70 175 h6 M70 179 h5 M58 188 h17', '#8a93a8', 1.8)}</g>` }),
  bombero: (c) => ({ r: ['#ffe14a', '#e8edf5'], d: `<rect y="164" width="200" height="14" fill="#ffe14a"/><rect y="168.500" width="200" height="5" fill="#e8edf5"/>` + L('M100 130 V208', osc(c, 0.4), 3.4) + L('M100 134 V208', '#e8c84a', 1.6, 'stroke-dasharray="2 3"') + chapa(134, 151, 'BOMBEROS').replace('font-size="10"', 'font-size="5.800"'), s: P('M72 124 Q86 142 100 144 Q114 142 128 124 L134 138 Q118 156 100 158 Q82 156 66 138Z', osc(c, 0.2), BORDE) }),
  militar: (c) => ({ d: [[50, 150, 14, 8], [80, 176, 17, 9], [128, 146, 15, 7], [150, 178, 16, 9], [106, 196, 18, 8], [62, 196, 12, 7], [100, 152, 9, 5]].map(([x, y, a, b], i) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${i % 2 ? osc(c, 0.32) : mix(c, '#a08a5a', 0.45)}" opacity=".85" transform="rotate(${i * 23 - 30} ${x} ${y})"/>`).join('') + L('M100 134 V208', osc(c, 0.45), 3) + `<rect x="120" y="160" width="32" height="5" fill="#c60b1e"/><rect x="120" y="165" width="32" height="6" fill="#ffc400"/><rect x="120" y="171" width="32" height="5" fill="#c60b1e"/>` + ['#2f6fe8', '#e0283f', '#f4c430', '#1f8a4c', '#fff'].map((k, i) => `<rect x="${50 + i * 7}" y="162" width="6" height="9" fill="${k}"/>`).join(''), s: P('M76 126 L100 148 L88 160 L66 136Z M124 126 L100 148 L112 160 L134 136Z', osc(c, 0.12), BORDE) + [44, 156].map((x) => C(x, 141, 3.4, '#f4c430')).join('') }),
  azafata: (c) => ({ d: P('M80 120 L100 180 L120 120Z', '#fff') + L('M100 180 V208', osc(c, 0.4), 3) + C(108, 192, 3, '#f4c430') + `<path d="M124 158 q8 -7 14 -1 q6 -6 14 1 q-8 5 -14 3 q-6 2 -14 -3z" fill="#f4c430" stroke="#a87412" stroke-width="1"/>`, s: P('M78 120 L100 182 L82 160 L68 154 L68 130Z M122 120 L100 182 L118 160 L132 154 L132 130Z', osc(c, 0.18), BORDE) + P('M76 124 Q100 142 124 124 L122 138 Q100 152 78 138Z', '#d6283b', BORDE) + P('M106 142 L132 152 L118 162 L104 150Z', '#e8485a', BORDE) }),
  tweed: (c) => ({ d: N(9, (i) => L(`M${28 + i * 18} 120 V208 M20 ${132 + i * 12} H180`, osc(c, 0.3), 1.2, 'opacity=".5"')) + P('M80 120 L100 186 L120 120Z', '#8a2f3a') + L('M100 186 V208', osc(c, 0.45), 3), s: P('M82 122 L100 148 L92 156 L78 134Z M118 122 L100 148 L108 156 L122 134Z', '#fff', BORDE) + P('M76 122 L100 188 L80 166 L64 158 L66 132Z M124 122 L100 188 L120 166 L136 158 L134 132Z', osc(c, 0.12), BORDE), codo: osc(c, 0.4) }),
  marinera: (c) => ({ r: ['#fff', '#fff'], d: N(8, (i) => `<rect y="${132 + i * 11}" width="200" height="5" fill="#fff"/>`), s: P('M74 123 Q100 146 126 123 L124 136 Q112 150 104 152 L110 170 L98 164 L92 172 L94 152 Q82 148 76 136Z', '#d6283b', BORDE) }),
  flamenca: (c) => ({ d: N(16, (i) => C(34 + (i % 6) * 26 + (Math.floor(i / 6) % 2) * 13, 146 + Math.floor(i / 6) * 22, 5.6, '#fff')), s: P('M60 128 Q70 148 82 142 Q90 156 100 148 Q110 156 118 142 Q130 148 140 128 Q152 140 142 152 Q134 164 122 156 Q112 170 100 162 Q88 170 78 156 Q66 164 58 152 Q48 140 60 128Z', cla(c, 0.86), BORDE) + N(6, (i) => C(80 + i * 8, 131 + 5 * Math.sin((Math.PI * (i + 0.5)) / 6), 3.4, '#1d9a5b', 'stroke="#0c5a30" stroke-width="1"')) }),
  blazer: (c) => ({ d: P('M80 120 L100 178 L120 120Z', '#fff') + L('M100 178 V208', osc(c, 0.4), 3) + C(107, 188, 3, osc(c, 0.4)) + `<rect x="124" y="166" width="26" height="4" rx="2" fill="${osc(c, 0.25)}"/>`, s: P('M78 120 L100 180 L82 160 L66 152 L68 130Z M122 120 L100 180 L118 160 L134 152 L132 130Z', cla(c, 0.18), BORDE) + L('M84 126 Q100 150 116 126', '#f4c430', 2) + C(100, 140, 3.4, '#f4c430') }),
  hermano: (c) => ({ d: PANO(6, osc(c, 0.4)) + `<rect y="188" width="200" height="20" fill="#f3ead6"/>` + L('M20 193 H180 M20 199 H180', '#d6c8a6', 1.6), s: L('M78 124 Q82 168 100 172 Q118 168 122 124', '#5a1f6a', 5.4) + L('M78 124 Q82 168 100 172 Q118 168 122 124', '#f4c430', 2.2, 'stroke-dasharray="4 4"') + C(100, 180, 10, '#f4c430', 'stroke="#a87412" stroke-width="2.200"') + P('M98 173 h4 v4.500 h4.500 v4 h-4.500 v6 h-4 v-6 h-4.500 v-4 h4.500z', '#a87412') }),
  polo: (c, k) => ({ d: PANO(6, osc(c, 0.4)) + (k.sinPina ? '' : `<g transform="translate(134 162) scale(.9)">${PINA}</g>`), s: P('M76 122 L100 146 L88 158 L68 134Z M124 122 L100 146 L112 158 L132 134Z', cla(c, 0.16), BORDE) + L('M100 146 V166', osc(c, 0.3), 3) + C(100, 154, 1.8, '#fff') + C(100, 162, 1.8, '#fff') }),
  admin: () => ({ d: P('M0 100 H200 V210 H0Z', '#23252f') + PANO(6, '#fff', 0.05) + L('M100 140 V208', '#0d0e14', 4) + L('M100 142 V208', '#8a93a8', 1.6, 'stroke-dasharray="2 3"') + chapa(136, 160, 'ADMIN'), s: P('M72 123 Q86 142 100 144 Q114 142 128 123 L134 138 Q118 156 100 158 Q82 156 66 138Z', '#15161e', BORDE) + L('M80 124 Q82 158 74 178 M120 124 Q118 158 80 178', '#2f9a63', 3.4) + `<g transform="rotate(-6 77 190)"><rect x="64" y="178" width="27" height="24" rx="3" fill="#fff" stroke="#8a93a8" stroke-width="1.500"/><rect x="64" y="178" width="27" height="7" fill="#2f9a63"/></g>`, m: '#23252f' }),
  abrigo: (c, k) => ({ d: L('M100 140 V208', osc(c, 0.4), 3) + [158, 180].map((y) => C(108, y, 3.6, osc(c, 0.5)) + C(92, y, 3.6, osc(c, 0.5))).join('') + `<rect x="46" y="176" width="26" height="4" rx="2" fill="${osc(c, 0.25)}"/><rect x="128" y="176" width="26" height="4" rx="2" fill="${osc(c, 0.25)}"/>`, s: P('M70 122 Q100 148 130 122 L134 138 Q100 164 66 138Z', k.buf || '#e8b84a', BORDE) + P('M108 146 L126 144 L130 184 L112 186Z', k.buf || '#e8b84a', BORDE) + L('M112 176 l17 -1 M113 181 l17 -1', '#fff', 2.4, 'opacity=".8"') }),
  casa: (c) => ({ d: N(8, (i) => L(`M${30 + i * 20} 120 V208`, osc(c, 0.3), 5, 'opacity=".45"') + L(`M20 ${130 + i * 14} H180`, cla(c, 0.4), 3, 'opacity=".5"')) + P('M84 120 L100 170 L116 120Z', '#fff') + `<rect y="186" width="200" height="11" fill="${osc(c, 0.35)}"/>`, s: P('M78 121 L100 176 L80 160 L66 134Z M122 121 L100 176 L120 160 L134 134Z', osc(c, 0.2), BORDE) }),
  flores: (c) => ({ d: N(14, (i) => { const x = 36 + (i % 5) * 32 + (Math.floor(i / 5) % 2) * 15, y = 148 + Math.floor(i / 5) * 22; return N(5, (j) => C((x + 4.6 * Math.cos(j * 1.257)).toFixed(1), (y + 4.6 * Math.sin(j * 1.257)).toFixed(1), 3.4, ['#ff8fc0', '#ffe066', '#8fd3ff'][i % 3])) + C(x, y, 2.6, '#fff') }), s: L('M76 126 Q100 148 124 126', '#fff', 7) + N(7, (i) => C(82 + i * 6, 134 + 7 * Math.sin((Math.PI * (i + 0.5)) / 7), 3, '#f7f3ea', 'stroke="#b9a88e" stroke-width=".8"')) }),
  elfo: () => ({ d: L('M100 146 V208', '#0f5a30', 3) + `<rect y="184" width="200" height="12" fill="#2a1a10"/><rect x="88" y="181" width="24" height="18" rx="3" fill="#f4c430" stroke="#a87412" stroke-width="2"/>`, s: P('M66 126 L74 152 L86 138 L100 158 L114 138 L126 152 L134 126 Q100 142 66 126Z', '#d6283b', BORDE) + [74, 100, 126].map((x, i) => C(x, i === 1 ? 160 : 154, 4.4, '#ffd45a', 'stroke="#a87412" stroke-width="1.200"')).join('') }),
  dorsal: (c, k) => ({ d: P('M28 208 V140 L58 130 V208Z M172 208 V140 L142 130 V208Z', osc(c, 0.2)) + T(100, 186, 34, k.num || '10', '#fff'), s: L('M76 128 Q100 150 124 128', '#fff', 5) }),
  rebeca: (c) => ({ d: P('M80 120 L100 186 L120 120Z', '#fff') + L('M100 186 V208', osc(c, 0.4), 3) + [192, 202].map((y) => C(106, y, 2.8, '#f4e6c8')).join('') + N(10, (i) => L(`M${30 + i * 15} 200 V208`, osc(c, 0.25), 3)), s: P('M84 122 L100 146 L90 154 L78 132Z M116 122 L100 146 L110 154 L122 132Z', '#fff', BORDE) + L('M78 122 L100 188 M122 122 L100 188', osc(c, 0.2), 4) }),
  reparto: (c) => ({ d: `<rect y="150" width="200" height="16" fill="#fff"/>` + T(100, 163, 12, 'PIZZA YA', osc(c, 0.2)) + L('M100 170 V208', osc(c, 0.4), 3), s: P('M72 124 Q100 148 128 124 L132 136 Q100 158 68 136Z', osc(c, 0.2), BORDE) + L('M52 132 L66 206 M148 132 L134 206', osc(c, 0.45), 6) }),
  banda: (c, k) => ({ d: P('M80 120 L100 180 L120 120Z', '#fff') + L('M100 180 V208', osc(c, 0.4), 3), s: P('M78 120 L100 182 L82 162 L68 154 L68 130Z M122 120 L100 182 L118 162 L132 154 L132 130Z', osc(c, 0.25), BORDE) + P('M48 134 L66 126 L156 200 H124Z', '#ffd45a', BORDE) + `<text transform="translate(101 173) rotate(39)" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="900" font-size="19" fill="#7a1f2e">${k.banda || '2026'}</text>` }),
  tuno: () => ({ d: PANO(6, '#fff', 0.06) + L('M100 150 V208', '#000', 3) + [184, 198].map((y) => C(107, y, 2.6, '#f4c430')).join(''), s: P('M56 131 L100 194 L144 131 L131 126 L100 170 L69 126Z', '#d6283b', BORDE) + L('M62 131 L100 184 L138 131', '#ffd45a', 2.4) + P('M66 124 Q100 138 134 124 L141 137 Q130 148 120 141 Q111 153 100 145 Q89 153 80 141 Q70 148 59 137Z', '#fff', BORDE) + [['#ffd45a', 40], ['#3a86ff', 48], ['#1fae62', 56]].map(([k, x], i) => L(`M${x} ${140 + i} q-7 22 1 46`, k, 5.4) + L(`M${200 - x} ${140 + i} q7 22 -1 46`, k, 5.4)).join('') }),
  fiesta: (c) => ({ d: P('M82 120 L100 190 L118 120Z', '#f6cfac') + PANO(6, osc(c, 0.4)) + [[50, 158, '#ff5a6e'], [64, 180, '#ffe066'], [136, 160, '#7dffb0'], [148, 184, '#7fd3ff'], [126, 196, '#ff9de2'], [44, 190, '#7fd3ff']].map(([x, y, k], i) => `<rect x="${x}" y="${y}" width="7" height="4" fill="${k}" transform="rotate(${i * 40} ${x} ${y})"/>`).join(''), s: P('M80 120 L98 190 L78 160 L64 136Z M120 120 L102 190 L122 160 L136 136Z', cla(c, 0.25), BORDE) + L('M72 126 Q100 176 128 126', '#ff5a9a', 6) + L('M72 126 Q100 176 128 126', '#ffe066', 6, 'stroke-dasharray="1 11"') }),
}
const PINA = `<path d="M0 -8 C-6 -10 -9 -14 -8 -19 C-5 -17 -3 -15 -2 -13 C-3 -18 -2 -21 0 -23 C2 -21 3 -18 2 -13 C3 -15 5 -17 8 -19 C9 -14 6 -10 0 -8Z" fill="#2f9a4f" stroke="#17602c" stroke-width="1.200"/><ellipse cy="2" rx="9" ry="11" fill="#ffc52e" stroke="#a96c00" stroke-width="1.500"/><path d="M-7 -4 L5 11 M-3 -8 L8 5 M7 -4 L-5 11 M3 -8 L-8 5" stroke="#d08a08" stroke-width="1.200" fill="none"/>`
export const pinita = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">${PINA}</g>`

// Los atuendos de la app (rayas, chándal con cadena, esmoquin de oro…) valen tal cual, agrandados a este cuerpo
function traje(L0) {
  const c = L0.c || '#3c6bb0', t = TRAJES[L0.traje]
  if (t) return { m: c, ...t(c, L0) }
  const r = ROPA[L0.traje]; if (!r) return { m: c, ...TRAJES.camiseta(c) }
  const k = tono(L0.c || r.c || c), g = (x) => (x ? `<g transform="translate(100 125) scale(1.86) translate(-60 -71)">${x}</g>` : '')
  return { m: k.c, base: k.c, d: g(r.i?.(k)), s: g(r.e?.(k)), b: g(r.b?.(k)) }
}

// ---------- brazos ----------
const mano = (x, y, s, o, dedos = '') => C(x, y, 10, s, `stroke="${osc(o, 0.18)}" stroke-width="2"`) + dedos
function brazo(d, c, r, w = 25) {
  return L(d, osc(c, 0.42), w + 4) + L(d, c, w) + (r ? L(d, r[0], w, 'stroke-dasharray="6 200" stroke-dashoffset="-24" stroke-linecap="butt"').replace('stroke-linecap="round" ', '') : '')
}
const POSES = {
  apoya: { d: 'M152 152 Q174 182 146 192', h: [142, 192] },
  objeto: { d: 'M152 152 Q190 178 168 150', h: [166, 144] },
  saluda: { d: 'M152 152 Q194 148 182 112', h: [181, 104] },
  firmes: { d: 'M152 150 Q198 118 148 62', h: [141, 56], delante: true },
}
// Cosas que llevan las visitas: un plato de croquetas (al mostrador) y una mancuerna (a la mano)
const croqueta = (x, y, r) => `<g transform="rotate(${r} ${x} ${y})"><rect x="${x - 14}" y="${y - 7.5}" width="28" height="15" rx="7.500" fill="#c98233" stroke="#7a4512" stroke-width="2"/>${[[-8, -2], [-1, 3], [6, -3], [9, 2]].map(([a, b]) => C(x + a, y + b, 1.5, '#f3cb86')).join('')}</g>`
export const CROQUETAS = `<ellipse cx="38" cy="195" rx="46" ry="8" fill="#fff" stroke="#b9c2d0" stroke-width="2"/>` + croqueta(12, 187, -6) + croqueta(40, 189, 5) + croqueta(66, 186, -4) + croqueta(26, 174, 8) + croqueta(53, 173, -9) + croqueta(39, 160, 3)
export const MANCUERNA = `<g transform="rotate(-16 166 140)"><rect x="132" y="135" width="68" height="9" rx="4" fill="#9aa4b6" stroke="#5a6376" stroke-width="1.500"/>${[132, 190].map((x) => `<rect x="${x}" y="119" width="11" height="41" rx="4" fill="#2b2f3f" stroke="#11131b" stroke-width="2"/>`).join('')}${[124, 202].map((x) => `<rect x="${x}" y="126" width="8" height="27" rx="3" fill="#39d98a" stroke="#1a8a52" stroke-width="1.500"/>`).join('')}</g>`
export const GUITARRA = `<g transform="rotate(34 164 146)"><rect x="160" y="66" width="9" height="62" rx="2" fill="#5a3a22" stroke="#2f1c10" stroke-width="1.500"/><rect x="157" y="54" width="15" height="17" rx="3" fill="#3a2418"/><path d="M164.500 116 q-21 0 -19 19 q1 8 -5 14 q-9 13 1 25 q9 11 23 11 q14 0 23 -11 q10 -12 1 -25 q-6 -6 -5 -14 q2 -19 -19 -19z" fill="#e0a04a" stroke="#7a4512" stroke-width="2.600"/><circle cx="164.500" cy="146" r="8.500" fill="#3a2010" stroke="#fff3d6" stroke-width="2"/><rect x="153" y="167" width="23" height="5" rx="2" fill="#5a3a22"/><path d="M162 68 V168 M164.500 68 V168 M167 68 V168" stroke="#fff6e0" stroke-width=".8"/></g>`
const espejo = (d) => `<g transform="translate(200 0) scale(-1 1)">${d}</g>`
function brazos(L0, r, piel, mood) {
  const [s, o] = piel, fiesta = mood === 'happy' && L0.pose !== 'firmes'
  const uno = (k) => { const p = POSES[k]; return brazo(p.d, r.m, r.r) + mano(...p.h, s, o, k === 'saluda' ? L(`M${p.h[0] - 7} ${p.h[1] - 7} l-3 -8 M${p.h[0] - 2} ${p.h[1] - 9} l-1 -9 M${p.h[0] + 4} ${p.h[1] - 8} l2 -9 M${p.h[0] + 8} ${p.h[1] - 4} l6 -6`, s, 5) : k === 'firmes' ? L(`M${p.h[0] - 2} ${p.h[1] - 4} l-9 -9`, s, 9) : '') }
  if (L0.pose === 'cruzados' && !fiesta) return { detras: brazo('M48 152 Q36 186 112 178', r.m, r.r) + brazo('M152 152 Q164 184 92 172', r.m, r.r) + mano(114, 178, s, o), delante: '' }
  const der = fiesta && !L0.obj ? 'saluda' : L0.pose || (L0.obj ? 'objeto' : 'apoya'), izq = fiesta ? 'saluda' : 'apoya'
  // el dibujo que lleva en la mano: un emoji (n, tamaño) o un trozo de SVG propio
  const o1 = L0.obj && (L0.obj.startsWith('<') ? L0.obj : `<text x="${L0.ox ?? 171}" y="${L0.oy ?? 138}" font-size="${L0.on || 46}" text-anchor="middle">${L0.obj}</text>`)
  const derecha = (o1 && (der === 'objeto' || der === 'saluda') ? `<g ${der === 'saluda' ? 'transform="translate(13 -40)"' : ''}>${o1}</g>` : '') + uno(der)
  return POSES[der].delante ? { detras: espejo(uno(izq)), delante: derecha } : { detras: espejo(uno(izq)) + derecha, delante: '' }
}

// ---------- cabeza ----------
const HEAD = 'translate(100 70) scale(1.25) translate(-50 -50)'
const PEST = L('M33.400 47 l-3.600 -1.600 M34.800 44.600 l-2.800 -2.800 M66.600 47 l3.600 -1.600 M65.200 44.600 l2.800 -2.800', INK, 1.6)
const GROUCHO = '<g><path d="M44 50 Q42 64 50 66 Q58 64 56 50Z" fill="#f0a98a" stroke="#b9694e" stroke-width="1.300"/><path d="M50 62 Q42 60 36 66 Q42 72 50 68 Q58 72 64 66 Q58 60 50 62Z" fill="#17120f"/><path d="M30 38 Q38 31 47 37 L46 41 Q38 36 31 42Z M70 38 Q62 31 53 37 L54 41 Q62 36 69 42Z" fill="#17120f"/><g fill="#fff" fill-opacity=".25" stroke="#17120f" stroke-width="3"><circle cx="39" cy="50" r="8.500"/><circle cx="61" cy="50" r="8.500"/></g><path d="M30.500 48 L22 45 M69.500 48 L78 45" stroke="#17120f" stroke-width="3"/></g>'
function extras(L0) { // cosas de la cabeza que no están en las piezas de la app
  const k = L0.extra
  if (k === 'groucho') return GROUCHO
  if (k === 'rulos') return N(4, (i) => `<g transform="translate(${29 + i * 14} ${[24, 15, 15, 24][i]}) rotate(${[-24, -8, 8, 24][i]})"><rect x="-7" y="-6" width="14" height="12" rx="6" fill="${['#ff70a6', '#7fd3ff', '#ffd166', '#7dffb0'][i]}" stroke="#00000033" stroke-width="1.200"/>${L('M-3 -5 V5 M1 -5 V5', '#fff', 1.2, 'opacity=".7"')}</g>`)
  if (k === 'elfo') return P('M20 38 Q36 -6 80 -10 Q66 6 81 38Z', '#1f8a4c', 'stroke="#0f5a30" stroke-width="1.500"') + '<rect x="17" y="31" width="66" height="11" rx="5.500" fill="#d6283b"/>' + C(80, -9, 5.5, '#ffd45a', 'stroke="#a87412" stroke-width="1.200"')
  if (k === 'gorronoel') return P('M20 38 Q22 4 54 0 Q82 2 91 34 L92 46 Q84 24 70 20 Q78 28 80 38Z', '#d6283b', 'stroke="#8a1424" stroke-width="1.500"') + '<rect x="15" y="31" width="70" height="12.500" rx="6.200" fill="#fff" stroke="#d5dbe6" stroke-width="1.200"/>' + C(91, 49, 7.4, '#fff', 'stroke="#d5dbe6" stroke-width="1.200"')
  if (k === 'sombrero') return P('M27 31 Q25 1 41 4 Q50 9 59 4 Q75 1 73 31Z', '#6e5736', 'stroke="#3a2c18" stroke-width="1.600"') + '<path d="M27 23 H73 L73.500 32 H26.500Z" fill="#241a12"/><ellipse cx="50" cy="33" rx="41" ry="7.400" fill="#7d6440" stroke="#3a2c18" stroke-width="1.600"/>' + L('M30 31 Q50 36 70 31', '#5a4629', 1.6)
  if (k === 'corona') return P('M24 36 L20 8 L35 22 L50 2 L65 22 L80 8 L76 36Z', '#ffc93a', 'stroke="#a96c00" stroke-width="1.800" stroke-linejoin="round"') + C(50, 25, 4, '#d6283b') + C(33, 28, 3, '#3a86ff') + C(67, 28, 3, '#1f8a4c') + [[20, 8], [50, 2], [80, 8]].map(([x, y]) => C(x, y, 3.4, '#fff0a8')).join('')
  if (k === 'auriculares') return L('M19 50 Q17 12 50 12 Q83 12 81 50', '#23304a', 4.4) + '<rect x="13" y="43" width="12" height="19" rx="6" fill="#23304a"/><rect x="75" y="43" width="12" height="19" rx="6" fill="#23304a"/>' + L('M20 62 Q24 76 38 74', '#23304a', 3) + C(40, 74, 3.6, '#e0283f')
  if (k === 'pinganillo') return C(79.5, 53, 3.6, '#111') + L('M80 56 q5 4 0 8 q-5 4 0 8 q4 3 0 7', '#cfd6e0', 1.8)
  if (k === 'cotillon') return P('M40 24 L56 -16 L68 20 Q54 14 40 24Z', '#ff5a9a', 'stroke="#a81f58" stroke-width="1.500" stroke-linejoin="round"') + L('M45 12 L64 8 M49 2 L61 -1', '#ffe066', 3) + C(56, -16, 5, '#ffe066') + L('M22 40 Q50 30 78 40', '#23304a', 4) + L('M76 38 q9 6 5 18', '#d6283b', 5)
  return ''
}
export const pielDe = (L0) => { const q = PIEL[L0.piel]; return q?.s ? [q.s, q.o] : Array.isArray(L0.piel) ? L0.piel : L0.miguel ? ['#f3c8a2', '#e2a97f'] : PIELES }
function cabeza(L0, mood) {
  const [s, o] = pielDe(L0), t = tono(L0.hair || '#4a3426'), corte = CORTE[L0.corte], comp = COMP[L0.comp], gafas = GAFAS[L0.gafas]
  if (L0.miguel) return miguelHead(mood, { hair: L0.hair, glasses: L0.gafas !== 'nada', hat: !!L0.comp || !!L0.extra, corte: L0.corte ? corte.f(t) : null }) + (L0.barba ? BARBA[L0.barba].d(tono(L0.barbaC || t.c)) : '') + (comp ? comp.d(tono(L0.compC || comp.c), true) : '') + (gafas ? gafas.d() : '') + extras(L0)
  const sol = L0.gafas === 'sol' || L0.gafas === 'aviador'
  return miguelHead(mood, { hair: t.c, skin: s, skinD: o, beard: false, glasses: false, corte: '' })
    + (L0.fem && !sol && !['hurt', 'dizzy', 'crave'].includes(mood) ? PEST : '')
    + (L0.barba ? `<g ${L0.barba === 'bigote' ? 'transform="translate(0 3.500)"' : ''}>${BARBA[L0.barba].d(tono(L0.barbaC || t.c))}</g>` : '')
    + (L0.delante ? CORTE[L0.delante].f(t) : '') + (corte && !['calvo', 'entradas'].includes(L0.corte) ? L('M22.200 43 Q22.500 20.600 50 20.600 Q77.500 20.600 77.800 43', t.c, 3) : '') + (corte ? corte.f(t) : '')
    + L('M33 27 Q42 20.500 54 21.500', cla(t.c, 0.35), 2.2, `opacity="${L0.comp || L0.extra || L0.corte === 'calvo' ? 0 : 0.5}"`)
    + (comp ? comp.d(tono(L0.compC || comp.c), true) : '') + (gafas ? gafas.d() : '') + extras(L0)
}

// ---------- bichos y casos especiales ----------
function gato(mood) {
  const f = '#f0a04a', k = '#c9742a', ojo = mood === 'happy' ? L('M78 72 q8 -9 16 0 M106 72 q8 -9 16 0', INK, 4) : [86, 114].map((x) => `<ellipse cx="${x}" cy="70" rx="9" ry="10" fill="#d8f56a" stroke="${INK}" stroke-width="1.500"/><ellipse cx="${x}" cy="70" rx="${mood === 'angry' || mood === 'sad' ? 1.8 : 3.4}" ry="8.500" fill="${INK}"/>${C(x + 2, 66, 2, '#fff')}`).join('')
  return P('M52 204 Q44 128 100 122 Q156 128 148 204Z', f, BORDE) + P('M78 204 Q74 146 100 142 Q126 146 122 204Z', '#ffe9cc') + L('M60 160 q12 4 14 -2 M140 160 q-12 4 -14 -2 M57 178 q12 4 14 -2 M143 178 q-12 4 -14 -2', k, 4) + L('M150 196 Q190 186 176 148', osc(f, 0.35), 17) + L('M150 196 Q190 186 176 148', f, 13)
    + P('M56 52 L54 6 L88 30Z M144 52 L146 6 L112 30Z', f, BORDE) + P('M62 42 L61 18 L80 31Z M138 42 L139 18 L120 31Z', '#ffb3c7') + `<ellipse cx="100" cy="70" rx="50" ry="42" fill="${f}" ${BORDE}/>` + L('M100 30 V44 M88 32 l3 11 M112 32 l-3 11', k, 5) + `<ellipse cx="100" cy="90" rx="21" ry="14" fill="#ffe9cc"/>` + ojo
    + (mood === 'angry' || mood === 'sad' ? L('M74 56 l18 7 M126 56 l-18 7', INK, 4) : '') + P('M94 82 h12 l-6 7z', '#ff7a90') + L('M100 89 V94 M100 94 q-7 7 -13 1 M100 94 q7 7 13 1', INK, 2.6) + L('M74 88 L44 82 M74 94 L45 98 M126 88 L156 82 M126 94 L155 98', '#fff', 2) + L('M70 124 Q100 140 130 124', '#d6283b', 8) + C(100, 137, 7, '#f4c430', 'stroke="#a87412" stroke-width="1.500"')
    + `<ellipse cx="74" cy="196" rx="16" ry="10" fill="#ffe9cc" ${BORDE}/><ellipse cx="126" cy="196" rx="16" ry="10" fill="#ffe9cc" ${BORDE}/>`
}
function bebe(mood) {
  return P('M40 204 Q36 138 100 126 Q164 138 160 204Z', '#9fd8ff', BORDE) + P('M56 204 Q60 156 100 150 Q140 156 144 204Z', '#fff') + N(6, (i) => C(52 + (i % 3) * 46, 172 + Math.floor(i / 3) * 20, 4, '#7fc8ff')) + `<g transform="${HEAD}">` + miguelHead(mood === 'idle' ? 'oops' : mood, { hair: '#c99a5b', skin: '#ffdcc0', skinD: '#f2b893', beard: false, glasses: false, corte: '' })
    + P('M20 42 Q18 8 50 7 Q82 8 80 42 Q66 31 50 31 Q34 31 20 42Z', '#7fc8ff', 'stroke="#4a9ad6" stroke-width="1.500"') + L('M21 41 Q50 26 79 41', '#fff', 6.5) + C(50, 5, 8, '#fff', 'stroke="#c9dff0" stroke-width="1.200"') + (mood === 'happy' ? '' : C(50, 70, 8.5, '#ffd45a', 'stroke="#c98a12" stroke-width="1.500"') + C(50, 70, 3.6, '#fff')) + `</g>` + mano(70, 186, '#ffdcc0', '#f2b893') + mano(130, 186, '#ffdcc0', '#f2b893')
}

// La uva número trece, la que sobró en las campanadas
function uva(mood) {
  const f = '#8a4bbd', feliz = mood === 'happy', mal = mood === 'sad' || mood === 'angry', br = (d) => L(d, osc(f, 0.42), 20) + L(d, f, 16)
  const ojos = feliz ? L('M62 90 q12 -15 24 0 M114 90 q12 -15 24 0', INK, 5.4) : [76, 124].map((x) => `<ellipse cx="${x}" cy="86" rx="16" ry="18" fill="#fff" stroke="${INK}" stroke-width="2"/>` + C(x, mal ? 92 : 87, 10, '#3a1f12') + C(x + 3.5, mal ? 87 : 82, 3.6, '#fff') + C(x - 4, mal ? 96 : 92, 2, '#fff')).join('')
  const cejas = feliz ? L('M58 64 q16 -9 28 -2 M142 64 q-16 -9 -28 -2', INK, 5) : mood === 'angry' ? L('M56 58 L88 68 M144 58 L112 68', INK, 5.4) : L('M58 70 Q70 56 88 58 M142 70 Q130 56 112 58', INK, 5)
  const boca = feliz ? P('M80 110 Q100 117 120 110 Q118 138 100 138 Q82 138 80 110Z', '#6d1a26', `stroke="${INK}" stroke-width="2"`) + '<ellipse cx="100" cy="132" rx="10" ry="5" fill="#ff7a8a"/>' : L(mal ? 'M86 126 Q100 112 114 126' : 'M91 118 Q100 125 109 118', INK, 4.8)
  return (feliz ? br('M38 128 Q10 108 16 70') + br('M162 128 Q190 108 184 70') + C(16, 66, 12, f, BORDE) + C(184, 66, 12, f, BORDE) : '')
    + L('M100 18 Q101 0 112 -12', '#6b5a2a', 9) + P('M106 4 Q122 -30 164 -20 Q156 12 124 13 Q111 13 106 4Z', '#5fae3a', BORDE) + L('M112 3 Q134 -4 152 -13', '#3d7a22', 2.6)
    + `<ellipse cx="100" cy="112" rx="77" ry="99" fill="${f}" ${BORDE}/><path d="M160 60 Q196 150 128 206 Q176 140 160 60Z" fill="#5a2a80" opacity=".4"/><ellipse cx="56" cy="50" rx="13" ry="24" fill="#fff" opacity=".34" transform="rotate(32 56 50)"/>` + C(38, 84, 5, '#fff', 'opacity=".28"')
    + `<ellipse cx="54" cy="112" rx="11" ry="7" fill="#ff8fc0" opacity=".6"/><ellipse cx="146" cy="112" rx="11" ry="7" fill="#ff8fc0" opacity=".6"/>` + ojos + cejas + boca + (mood === 'sad' ? P('M58 106 q-9 14 0 19 q9 -5 0 -19z', '#9fdcff', 'stroke="#5fb0e0" stroke-width="1.400"') : '')
    + `<g transform="rotate(-5 100 170)"><rect x="62" y="152" width="76" height="34" rx="8" fill="#fff" stroke="${BR}" stroke-opacity=".5" stroke-width="2"/>${T(100, 177, 24, 'N.º 13', '#6b2f98')}</g>` + (feliz ? '' : br('M34 136 Q14 172 52 188') + br('M166 136 Q186 172 148 188') + C(56, 188, 12, f, BORDE) + C(144, 188, 12, f, BORDE))
}

const cache = new Map()
const uri = (id, fn) => { let u = cache.get(id); if (!u) { u = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(fn()); cache.set(id, u) } return u }
const VB = '-10 -34 220 234'
const svg = (vb, x, w = 330, h = 351) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" width="${w}" height="${h}">${x}</svg>`

function cuerpoEntero(L0, mood, conManos = true) {
  if (L0.tipo === 'gato') return gato(mood)
  if (L0.tipo === 'bebe') return bebe(mood)
  if (L0.tipo === 'uva') return uva(mood)
  const piel = pielDe(L0), r = traje(L0), a = conManos ? brazos(L0, r, piel, mood) : { detras: '', delante: '' }, corte = CORTE[L0.corte]
  const c = r.base || L0.c || '#3c6bb0'
  return `<defs><clipPath id="t"><path d="${TORSO}"/></clipPath><linearGradient id="v" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".16"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".22"/></linearGradient></defs>`
    + (r.b || '') + (L0.fondo || '') + (corte?.b ? `<g transform="${HEAD}">${corte.b(tono(L0.hair))}</g>` : '')
    + P(TORSO, c) + `<g clip-path="url(#t)">${r.d || ''}<path d="${TORSO}" fill="url(#v)"/></g>` + P(TORSO, 'none', BORDE)
    + P('M86 96 h28 v26 q-14 16 -28 0z', piel[1]) + P('M86 106 q14 14 28 0 v7 q-14 12 -28 0z', osc(piel[1], 0.16), 'opacity=".7"') + (r.s || '')
    + a.detras + `<g transform="${HEAD}">${cabeza(L0, mood)}</g>` + a.delante
    + (L0.mesa && conManos ? L0.mesa.startsWith('<') ? L0.mesa : `<text x="${L0.mx ?? 38}" y="198" font-size="${L0.mn || 42}" text-anchor="middle">${L0.mesa}</text>` : '')
}
// Alguien en la ventanilla. mood: idle, happy, sad, angry, sly, oops, boss, sleep, dizzy…
export const genteSrc = (L0, mood = 'idle') => uri(`g|${mood}|${JSON.stringify(L0)}`, () => svg(VB, L0.sube ? `<g transform="translate(100 200) scale(1.045 1.1) translate(-100 -200)">${cuerpoEntero(L0, mood)}</g>` : cuerpoEntero(L0, mood)))
// Foto de carné o avatar: de hombros para arriba, sin manos ni lo que lleve en ellas
export const fotoSrc = (L0, mood = 'idle') => uri(`f|${mood}|${JSON.stringify(L0)}`, () => svg('36 -6 128 142', cuerpoEntero(L0, mood, false), 192, 213))
// Parpadeo y boca abierta, para poner encima del dibujo de la ventanilla
export const parpadoSrc = (L0) => (L0.tipo || L0.gafas === 'sol' || L0.gafas === 'aviador' || L0.extra === 'groucho' ? null : uri(`p|${JSON.stringify([pielDe(L0), !!L0.sube])}`, () => { const s = pielDe(L0)[0]; return svg(VB, `<g transform="${L0.sube ? 'translate(100 200) scale(1.045 1.1) translate(-100 -200) ' : ''}${HEAD}">${[39, 61].map((x) => `<ellipse cx="${x}" cy="49.500" rx="6.300" ry="7" fill="${s}"/>${L(`M${x - 5.4} 51 Q${x} 54.500 ${x + 5.4} 51`, INK, 2.1)}`).join('')}</g>`) }))
export const bocaSrc = (L0) => (L0.tipo === 'gato' || L0.tipo === 'uva' ? null : uri(`b|${!!L0.sube}`, () => svg(VB, `<g transform="${L0.sube ? 'translate(100 200) scale(1.045 1.1) translate(-100 -200) ' : ''}${HEAD}">${P('M41.500 65.500 Q50 67.400 58.500 65.500 Q58 77.500 50 77.500 Q42 77.500 41.500 65.500Z', '#6d1a26')}${P('M42.500 66.400 Q50 68 57.500 66.400 L57 69.400 H43Z', '#fff')}<ellipse cx="50" cy="75" rx="4.200" ry="2.300" fill="#ff7a8a"/></g>`)))
// Pegatina de WhatsApp: la cara recortada en blanco y su frase
export const pegaSrc = (L0, txt) => uri(`s|${txt}|${JSON.stringify(L0)}`, () => svg('10 -34 180 206', `<defs><filter id="w" x="-20%" y="-20%" width="140%" height="140%"><feMorphology in="SourceAlpha" operator="dilate" radius="5" result="d"/><feFlood flood-color="#fff"/><feComposite in2="d" operator="in" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><g filter="url(#w)"><g transform="${HEAD}">${CORTE[L0.corte]?.b?.(tono(L0.hair)) || ''}${cabeza(L0, 'happy')}</g></g><text x="100" y="152" text-anchor="middle" font-family="Lilita,'Arial Black',system-ui,sans-serif" font-weight="900" font-size="${txt.length > 11 ? 21 : txt.length > 8 ? 26 : 32}" fill="#ffe14a" stroke="#1a1210" stroke-width="7" paint-order="stroke" stroke-linejoin="round">${txt}</text>`, 270, 309))
