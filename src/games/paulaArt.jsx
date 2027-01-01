import { renderToStaticMarkup } from 'react-dom/server'
import { miguelHead } from './miguelArt'

// Dibujos (SVG) para "Miss Paula", el juego de Paula (profe de inglés de Vélez-Málaga, futura mamá).
// Sin fotos: chibis por rasgos. Se pintan como <img> (data URI) para que el modo oscuro forzado de
// algunos móviles no los oscurezca.

const SKIN = '#f6cfac', SKIN_D = '#e3ad86', INK = '#2a1a10', BLUSH = '#f59a9a'

// ---------- caras (centradas en 50,50, radio ~28) ----------
// mood: idle | naughty | sad | hand | happy | angry | oops | crave | dizzy | wait
function Eyes({ mood, y = 50, color = INK }) {
  const L = 39, R = 61
  if (mood === 'happy') return <g stroke={color} strokeWidth="2.8" fill="none" strokeLinecap="round"><path d={`M${L - 6} ${y + 1} q6 -6 12 0`} /><path d={`M${R - 6} ${y + 1} q6 -6 12 0`} /></g>
  if (mood === 'sleep') return <g stroke={color} strokeWidth="2.8" fill="none" strokeLinecap="round"><path d={`M${L - 6} ${y} q6 6 12 0`} /><path d={`M${R - 6} ${y} q6 6 12 0`} /></g>
  if (mood === 'stir') return <g><path d={`M${L - 6} ${y} q6 5 12 0`} stroke={color} strokeWidth="2.8" fill="none" strokeLinecap="round" /><ellipse cx={R} cy={y} rx="5.4" ry="4.6" fill="#fff" stroke={color} strokeWidth="1.4" /><circle cx={R} cy={y + 0.8} r="2.5" fill={color} /><path d={`M${R - 6.4} ${y - 1.6} q6.4 -4.6 12.8 0`} stroke={color} strokeWidth="2.8" fill="none" strokeLinecap="round" /></g>
  if (mood === 'naughty') return <g><path d={`M${L - 6} ${y} q6 -5 12 0`} stroke={color} strokeWidth="2.8" fill="none" strokeLinecap="round" /><ellipse cx={R} cy={y} rx="3.6" ry="4.4" fill={color} /><circle cx={R + 1.3} cy={y - 1.6} r="1.3" fill="#fff" /><path d={`M${L - 7} ${y - 9} l12 3 M${R + 7} ${y - 9} l-12 3`} stroke={color} strokeWidth="2.2" strokeLinecap="round" /></g>
  if (mood === 'sad') return <g><path d={`M${L - 6} ${y - 7} l10 -3 M${R + 6} ${y - 7} l-10 -3`} stroke={color} strokeWidth="2" strokeLinecap="round" /><ellipse cx={L} cy={y} rx="3.4" ry="4" fill={color} /><ellipse cx={R} cy={y} rx="3.4" ry="4" fill={color} /><path d={`M${L - 1} ${y + 5} q-3 6 0 8 q3 -2 0 -8z`} fill="#8fd3ff" /></g>
  if (mood === 'angry' || mood === 'shout') return <g><path d={`M${L - 7} ${y - 8} l12 4 M${R + 7} ${y - 8} l-12 4`} stroke={color} strokeWidth="2.6" strokeLinecap="round" /><ellipse cx={L} cy={y} rx="3.4" ry="3.4" fill={color} /><ellipse cx={R} cy={y} rx="3.4" ry="3.4" fill={color} /></g>
  if (mood === 'oops' || mood === 'hand') return <g><circle cx={L} cy={y} r="6" fill="#fff" stroke={color} strokeWidth="1.5" /><circle cx={R} cy={y} r="6" fill="#fff" stroke={color} strokeWidth="1.5" /><circle cx={L + (mood === 'hand' ? 0 : 0)} cy={y + (mood === 'hand' ? -1.5 : 0.5)} r="2.6" fill={color} /><circle cx={R} cy={y + (mood === 'hand' ? -1.5 : 0.5)} r="2.6" fill={color} /></g>
  if (mood === 'crave') return <g fill="#ff5a8a"><path d={`M${L} ${y + 4} l-5 -5 a3 3 0 0 1 5 -3 a3 3 0 0 1 5 3z`} /><path d={`M${R} ${y + 4} l-5 -5 a3 3 0 0 1 5 -3 a3 3 0 0 1 5 3z`} /></g>
  if (mood === 'dizzy') return <g stroke={color} strokeWidth="2.2" strokeLinecap="round"><path d={`M${L - 4} ${y - 4} l8 8 M${L + 4} ${y - 4} l-8 8`} /><path d={`M${R - 4} ${y - 4} l8 8 M${R + 4} ${y - 4} l-8 8`} /></g>
  return <g><ellipse cx={L} cy={y} rx="3.6" ry="4.4" fill={color} /><ellipse cx={R} cy={y} rx="3.6" ry="4.4" fill={color} /><circle cx={L + 1.3} cy={y - 1.6} r="1.3" fill="#fff" /><circle cx={R + 1.3} cy={y - 1.6} r="1.3" fill="#fff" /></g>
}
function Mouth({ mood, y = 63 }) {
  if (mood === 'happy' || mood === 'naughty') return <path d={`M41 ${y - 2} q9 ${mood === 'naughty' ? 9 : 12} 18 0z`} fill="#c8455a" stroke="#7a2e1e" strokeWidth="1.2" />
  if (mood === 'sad' || mood === 'angry') return <path d={`M44 ${y + 3} q6 -6 12 0`} stroke="#7a2e1e" strokeWidth="2.4" fill="none" strokeLinecap="round" />
  if (mood === 'oops' || mood === 'hand') return <ellipse cx="50" cy={y + 1} rx="4.5" ry="5.5" fill="#7a1f2a" />
  if (mood === 'crave') return <g><path d={`M43 ${y} q7 6 14 0`} stroke="#7a2e1e" strokeWidth="2.2" fill="none" strokeLinecap="round" /><path d={`M55 ${y + 3} q-2 6 1 8 q3 -2 -1 -8z`} fill="#9fdcff" /></g>
  if (mood === 'sleep') return <ellipse cx="50" cy={y + 1} rx="3.6" ry="3" fill="#7a1f2a" />
  if (mood === 'stir') return <path d={`M43 ${y + 1} q4 3 7 0 q3 -3 7 0`} stroke="#7a2e1e" strokeWidth="2.4" fill="none" strokeLinecap="round" />
  if (mood === 'shout') return <g><ellipse cx="50" cy={y + 2} rx="9" ry="8.5" fill="#7a1f2a" /><path d={`M43 ${y - 3} q7 -4 14 0 l-1 2.6 h-12z`} fill="#fff" /><ellipse cx="50" cy={y + 7} rx="5" ry="3" fill="#ff7a86" /></g>
  if (mood === 'dizzy') return <path d={`M42 ${y + 2} q4 -4 8 0 q4 4 8 0`} stroke="#7a2e1e" strokeWidth="2.2" fill="none" strokeLinecap="round" />
  return <path d={`M44 ${y - 1} q6 5 12 0`} stroke="#7a2e1e" strokeWidth="2.4" fill="none" strokeLinecap="round" />
}
const Cheeks = ({ o = 0.45, c = BLUSH }) => <g fill={c} opacity={o}><ellipse cx="31" cy="58" rx="5" ry="3" /><ellipse cx="69" cy="58" rx="5" ry="3" /></g>
const Ears = ({ c = SKIN_D }) => <g fill={c}><ellipse cx="21" cy="52" rx="5" ry="7" /><ellipse cx="79" cy="52" rx="5" ry="7" /></g>

// ---------- peinados ----------
const curls = (d) => <path d={d} stroke="#fff" strokeOpacity=".2" strokeWidth="1.8" fill="none" strokeLinecap="round" />
const HAIR_BACK = {
  wavy: (c) => <g><path d="M50 13 Q23 11 19 33 Q11 39 15 49 Q7 57 14 66 Q8 76 17 83 Q17 95 30 93 Q37 99 45 94 H55 Q63 99 70 93 Q83 95 83 83 Q92 76 86 66 Q93 57 85 49 Q89 39 81 33 Q77 11 50 13Z" fill={c} />{curls('M18 58 q5 5 0 10 q-3 6 3 11 M82 58 q-5 5 0 10 q3 6 -3 11 M27 82 q5 2 6 7 M73 82 q-5 2 -6 7')}</g>,
  long: (c) => <path d="M20 46 Q16 92 30 96 H70 Q84 92 80 46Z" fill={c} />,
  bob: (c) => <path d="M19 44 Q17 74 26 76 H74 Q83 74 81 44Z" fill={c} />,
  pony: (c) => <path d="M74 30 Q98 40 90 74 Q84 62 78 46Z" fill={c} />,
  bun: (c) => <circle cx="50" cy="16" r="11" fill={c} />,
  braids: (c) => <g fill={c}><path d="M22 48 Q16 76 22 92 Q28 92 28 76 Q28 60 28 48Z" /><path d="M78 48 Q84 76 78 92 Q72 92 72 76 Q72 60 72 48Z" /></g>,
}
const HAIR_FRONT = {
  wavy: (c) => <g><path d="M21 51 Q14 43 20 35 Q18 23 32 20 Q40 11 52 15 Q65 10 71 20 Q82 23 80 35 Q86 43 79 51 Q79 42 73 41 Q74 34 66 34 Q60 28 53 32 Q48 37 41 35 Q33 35 32 41 Q25 42 21 51Z" fill={c} />{curls('M28 30 q6 -8 15 -7 M57 21 q8 -2 13 6 q5 3 5 9 M24 36 q-3 4 0 8')}</g>,
  short: (c) => <path d="M20 46 Q16 18 48 16 Q82 16 80 44 Q76 32 64 30 Q56 36 44 31 Q32 34 24 48Z" fill={c} />,
  messy: (c) => <path d="M20 46 Q12 18 46 14 Q84 12 82 42 Q78 38 74 40 Q72 28 60 28 Q62 34 54 32 Q48 24 40 30 Q36 26 30 32 Q24 34 24 48Z" fill={c} />,
  long: (c) => <path d="M21 50 Q20 22 50 20 Q80 22 79 50 Q72 34 60 32 Q52 40 40 34 Q28 38 21 50Z" fill={c} />,
  bangs: (c) => <path d="M21 48 Q22 20 50 20 Q78 20 79 48 Q70 36 50 36 Q30 36 21 48Z" fill={c} />,
  side: (c) => <path d="M21 50 Q20 20 52 20 Q80 22 79 46 Q66 30 46 34 Q30 38 21 50Z" fill={c} />,
  buzz: (c) => <path d="M22 42 Q22 20 50 19 Q78 20 78 42 Q66 30 50 30 Q34 30 22 42Z" fill={c} />,
}

// ---------- complementos (encima de la cabeza) ----------
const ACC = {
  helmet: () => <g>
    <path d="M18 40 Q18 10 50 9 Q82 10 82 40Z" fill="#f2c230" stroke="#c49a16" strokeWidth="1.5" />
    <path d="M12 40 H88 Q90 46 82 46 H18 Q10 46 12 40Z" fill="#e0ad1c" />
    <path d="M50 11 V40" stroke="#c49a16" strokeWidth="3" />
    <path d="M41 18 h18 l-3 13 h-12z" fill="#d6283b" stroke="#fff" strokeWidth="1.2" />
  </g>,
  army: () => <g>
    <path d="M22 40 Q22 30 50 30 Q78 30 78 40Z" fill="#4a3220" />
    <ellipse cx="50" cy="24" rx="35" ry="12" fill="#3f5a2a" />
    <path d="M20 26 Q20 34 50 34 Q80 34 80 26 L80 32 Q80 40 50 40 Q20 40 20 32Z" fill="#2f451f" />
    <path d="M28 38 Q50 48 72 38 L68 34 Q50 40 32 34Z" fill="#1d1d1d" />
    <rect x="28" y="31" width="44" height="3" fill="#f4c430" />
    <circle cx="50" cy="22" r="6" fill="#f4c430" stroke="#b8902a" />
    <rect x="63" y="17" width="10" height="2.4" fill="#c60b1e" /><rect x="63" y="19.4" width="10" height="2.4" fill="#ffc400" /><rect x="63" y="21.8" width="10" height="2.4" fill="#c60b1e" />
  </g>,
  costal: () => <g>
    <path d="M18 46 Q14 14 50 12 Q86 14 82 46 Q78 30 50 28 Q22 30 18 46Z" fill="#f3ead6" stroke="#d6c8a6" strokeWidth="1.5" />
    <path d="M78 36 Q96 50 90 84 L80 82 Q84 56 74 42Z" fill="#f3ead6" stroke="#d6c8a6" strokeWidth="1.5" />
    <path d="M24 32 Q50 22 76 32" stroke="#6b1f5a" strokeWidth="3" fill="none" />
  </g>,
  mickey: () => <g><circle cx="22" cy="18" r="11" fill="#1b1b1b" /><circle cx="78" cy="18" r="11" fill="#1b1b1b" /><path d="M40 20 l10 5 l10 -5 v11 l-10 -5 l-10 5z" fill="#e63946" /><circle cx="50" cy="25.5" r="2.4" fill="#fff" /></g>,
  bow: () => <g><path d="M62 18 l13 -8 v17z M62 18 l-11 -8 v17z" fill="#ff70a6" /><circle cx="62" cy="18" r="3.5" fill="#e0457f" /></g>,
  surgery: () => <g>
    <path d="M17 44 Q15 10 50 8 Q85 10 83 44 Q74 32 50 32 Q26 32 17 44Z" fill="#3fa7d6" stroke="#2a83ad" strokeWidth="1.5" />
    <g stroke="#fff" strokeWidth="1.3" opacity=".9">{[[32, 22], [48, 15], [64, 18], [74, 30], [40, 28], [58, 26]].map(([x, y], i) => <path key={i} d={`M${x} ${y - 3} V${y + 3} M${x - 3} ${y - 2} L${x + 3} ${y + 2} M${x + 3} ${y - 2} L${x - 3} ${y + 2}`} />)}</g>
  </g>,
  flower: () => <g transform="translate(74 28)"><circle r="6" fill="#d62839" /><circle r="6" cx="-6" cy="4" fill="#e63946" /><circle r="6" cx="4" cy="6" fill="#c1121f" /><circle r="2.4" cx="-1" cy="3" fill="#ffd166" /></g>,
  beret: () => <g><path d="M18 30 Q24 8 52 10 Q82 12 78 28 Q50 20 18 30Z" fill="#1d2d50" /><path d="M50 10 q2 -6 6 -6" stroke="#1d2d50" strokeWidth="3" fill="none" strokeLinecap="round" /></g>,
  flight: () => <g><path d="M28 24 Q50 10 74 22 L74 30 Q50 22 28 32Z" fill="#20366e" /><rect x="54" y="18" width="9" height="4" rx="1" fill="#f4c430" /></g>,
  glasses: () => <g stroke="#2a2a2a" strokeWidth="2" fill="rgba(255,255,255,.22)"><circle cx="39" cy="50" r="7.5" /><circle cx="61" cy="50" r="7.5" /><path d="M46.5 50 h7 M31.5 48 l-9 -3 M68.5 48 l9 -3" fill="none" /></g>,
  moustache: () => <path d="M50 59 C45 56 38 56 33 60 C29 63 24 63 22 59 C20 55 23 52 26 54 C25 57 28 58 31 56 C37 52 45 53 50 56 C55 53 63 52 69 56 C72 58 75 57 74 54 C77 52 80 55 78 59 C76 63 71 63 67 60 C62 56 55 56 50 59Z" fill="#24140a" />,
  beard: () => <path d="M26 58 Q28 84 50 86 Q72 84 74 58 Q66 72 50 72 Q34 72 26 58Z" fill="#3a2416" opacity=".55" />,
  stubble: () => <path d="M28 60 Q30 80 50 82 Q70 80 72 60 Q64 72 50 72 Q36 72 28 60Z" fill="#6b4a2e" opacity=".3" />,
  sunhat: () => <g><ellipse cx="50" cy="30" rx="46" ry="10" fill="#f3d98a" stroke="#c9a94a" strokeWidth="1.5" /><path d="M24 30 Q26 6 50 6 Q74 6 76 30Z" fill="#f6e3a3" stroke="#c9a94a" strokeWidth="1.5" /><path d="M25 26 Q50 32 75 26" stroke="#ff7aa8" strokeWidth="5" fill="none" /></g>,
  xmas: () => <g><path d="M20 34 Q28 2 62 6 Q86 12 92 38 L78 34 Q70 22 50 22 Q32 22 26 36Z" fill="#d6283b" /><rect x="17" y="28" width="66" height="10" rx="5" fill="#fff" /><circle cx="92" cy="40" r="7" fill="#fff" /></g>,
  cap: () => <g><path d="M20 38 Q20 12 50 12 Q80 12 80 38Z" fill="#2f6fb0" /><path d="M80 34 Q98 36 100 42 L80 42Z" fill="#245a92" /><circle cx="50" cy="13" r="3" fill="#245a92" /></g>,
  shades: () => <g><path d="M28 44 h18 v8 q-9 6 -18 0z M54 44 h18 v8 q-9 6 -18 0z" fill="#1d1d24" /><path d="M46 46 h8" stroke="#1d1d24" strokeWidth="2.4" /></g>,
  heisen: () => <g>
    <circle cx="20" cy="16" r="11" fill="#1b1b1b" /><circle cx="80" cy="16" r="11" fill="#1b1b1b" />
    <path d="M26 30 Q24 7 34 6 Q50 10 66 6 Q76 7 74 30Z" fill="#26262c" /><path d="M34 6 Q50 14 66 6 Q50 10 34 6Z" fill="#111114" />
    <path d="M26 22 Q50 28 74 22 L74 30 H26Z" fill="#0f0f12" /><ellipse cx="50" cy="31" rx="38" ry="6.5" fill="#1d1d22" /><path d="M13 30 Q50 40 87 30" stroke="#3d3d46" strokeWidth="1.5" fill="none" />
    <path d="M27 44 h19 v6 q-2 7 -9.5 7 q-8 0 -9.5 -7z M54 44 h19 v6 q-2 7 -9.5 7 q-8 0 -9.5 -7z" fill="#141418" /><path d="M46 46.5 h8 M27 46 l-6 -1 M73 46 l6 -1" stroke="#141418" strokeWidth="2.4" /><path d="M31 47 l5 0 M58 47 l5 0" stroke="#fff" strokeOpacity=".55" strokeWidth="2" strokeLinecap="round" />
  </g>,
  santa: () => <g><path d="M26 58 Q24 92 50 96 Q76 92 74 58 Q66 72 50 72 Q34 72 26 58Z" fill="#fff" stroke="#e5e9f0" /><path d="M50 60 q-10 -6 -20 2 q8 6 20 0 q12 6 20 0 q-10 -8 -20 -2z" fill="#fff" stroke="#e5e9f0" /></g>,
}

// La melena va detrás del cuerpo: dibujada encima, por debajo de la barbilla parecía una barba
const Mane = ({ p }) => (p.back ? <g transform="translate(60 40) scale(0.86) translate(-50 -50)">{HAIR_BACK[p.back](p.hair)}</g> : null)
const Neck = ({ c }) => <path d="M52 58 h16 v13 q-8 8 -16 0z" fill={c} />
function Head({ p, mood }) {
  const skin = p.skin || SKIN
  if (p.own) return <g dangerouslySetInnerHTML={{ __html: p.own(mood) }} />
  const mouthHidden = (p.acc || []).includes('santa')
  return <g>
    {p.back && HAIR_BACK[p.back](p.hair)}
    {!p.noEars && <Ears c={p.skinD || SKIN_D} />}
    <ellipse cx="50" cy="50" rx="29" ry="28" fill={skin} />
    {p.burn && <ellipse cx="50" cy="56" rx="22" ry="10" fill="#ff6b5a" opacity=".35" />}
    <Eyes mood={mood} />
    <Cheeks o={p.burn ? 0.8 : 0.45} c={p.burn ? '#ff5a4a' : BLUSH} />
    {!mouthHidden && <Mouth mood={mood} />}
    {p.front && HAIR_FRONT[p.front](p.hair)}
    {(p.acc || []).map((a) => <g key={a}>{ACC[a]()}</g>)}
    {mouthHidden && <Mouth mood={mood} y={68} />}
  </g>
}

// ---------- el grupo (alumnos de Miss Paula) ----------
export const PEOPLE = {
  antonio: { name: 'Antonio', hair: '#2b1a10', front: 'buzz', acc: ['helmet'], shirt: '#d6283b', muscles: true },
  pablo: { name: 'Pablo', hair: '#5a3a22', front: 'messy', acc: ['stubble'], shirt: '#7a8a9a' },
  michel: { name: 'Michel', hair: '#2e1b10', front: 'side', acc: ['moustache'], shirt: '#8a3b3b' },
  mario: { name: 'Mario', hair: '#4a3220', front: 'buzz', acc: ['army'], shirt: '#4f6b34' },
  alvarito: { name: 'Alvarito', hair: '#3a2416', front: 'short', acc: ['costal'], shirt: '#6b1f5a' },
  miguel: { name: 'Miguel', own: miguelHead, skinD: '#dfa67c', shirt: '#2f6fb0' },
  esther: { name: 'Esther', hair: '#c99a5b', back: 'bun', front: 'bangs', acc: ['flight'], shirt: '#20366e' },
  claudia: { name: 'Claudia', hair: '#6b3d22', back: 'long', front: 'long', acc: [], shirt: '#ff8fb5' },
  mabel: { name: 'Mabel', hair: '#5a3420', back: 'long', front: 'bangs', acc: ['mickey'], shirt: '#e63946' },
  cristina: { name: 'Cristina', hair: '#7a4a28', back: 'bun', front: 'side', acc: ['bow'], shirt: '#ffb3c7' },
  andrea: { name: 'Andrea', hair: '#2e1d14', back: 'pony', front: 'bangs', acc: ['surgery'], shirt: '#35b0a3' },
  carmen: { name: 'Carmen', hair: '#1f140e', back: 'long', front: 'long', acc: ['flower'], shirt: '#f4a259' },
  camille: { name: 'Camille', hair: '#a8743a', back: 'bob', front: 'bangs', acc: ['beret'], shirt: '#3a5a9a' },
}

function StudentSvg({ k, mood }) {
  const p = PEOPLE[k]
  const hand = mood === 'hand'
  const skin = p.skin || SKIN
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 -10 120 120">
      {/* silla */}
      <rect x="30" y="62" width="60" height="30" rx="6" fill="#8b5a2b" />
      {/* cuerpo */}
      <Mane p={p} />
      <path d={`M28 110 Q26 74 60 70 Q94 74 92 110Z`} fill={p.shirt} />
      <Neck c={p.skinD || SKIN_D} />
      {p.muscles && <g fill={skin}><ellipse cx="26" cy="88" rx="11" ry="9" /><ellipse cx="94" cy="88" rx="11" ry="9" /></g>}
      {/* brazo levantado */}
      {hand && <g><path d="M86 80 Q100 60 98 18" stroke={p.shirt} strokeWidth="11" fill="none" strokeLinecap="round" /><circle cx="98" cy="12" r="8" fill={skin} /><path d="M92 6 v-6 M97 4 v-8 M102 4 v-7" stroke={skin} strokeWidth="3.4" strokeLinecap="round" /></g>}
      {/* cabeza */}
      <g transform="translate(60 40) scale(0.86) translate(-50 -50)"><Head p={{ ...p, back: null }} mood={mood} /></g>
      {/* pupitre */}
      <rect x="2" y="86" width="116" height="10" rx="3" fill="#c98a4a" stroke="#8b5a2b" strokeWidth="1.5" />
      <rect x="10" y="96" width="100" height="14" fill="#a8733d" />
      {!hand && <g><ellipse cx="36" cy="88" rx="8" ry="5" fill={skin} /><ellipse cx="84" cy="88" rx="8" ry="5" fill={skin} /></g>}
      <rect x="44" y="82" width="22" height="6" rx="1" fill="#fff" stroke="#cfd6de" transform="rotate(-4 55 85)" />
    </svg>
  )
}

// ---------- Paula ----------
const P_HAIR = '#2a1710' // morena, un poco rizada y sin gafas (Miguel, 21-dic)
function PaulaSvg({ mood, outfit }) {
  const top = outfit === 'beach' ? '#ff8fb5' : outfit === 'home' ? '#c8283b' : '#f4c430'
  const top2 = outfit === 'beach' ? '#ffd166' : outfit === 'home' ? '#fff' : '#fff8e6'
  const skirt = outfit === 'beach' ? '#ff8fb5' : outfit === 'home' ? '#2f6f4a' : '#3a5a9a'
  const acc = outfit === 'beach' ? ['sunhat'] : outfit === 'home' ? ['xmas'] : []
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="120" height="180" viewBox="0 0 120 180">
      <ellipse cx="60" cy="176" rx="34" ry="4" fill="#000" opacity=".25" />
      {/* pelo de atrás */}
      <g transform="translate(60 53) scale(1.12 1.24) translate(-50 -50)">{HAIR_BACK.wavy(P_HAIR)}</g>
      {/* piernas */}
      <rect x="44" y="140" width="13" height="30" rx="5" fill={SKIN} /><rect x="63" y="140" width="13" height="30" rx="5" fill={SKIN} />
      <ellipse cx="49" cy="171" rx="10" ry="5" fill={outfit === 'home' ? '#c8283b' : '#7a3b2a'} /><ellipse cx="71" cy="171" rx="10" ry="5" fill={outfit === 'home' ? '#c8283b' : '#7a3b2a'} />
      {/* falda / vestido */}
      <path d="M30 120 Q60 112 90 120 L96 148 Q60 156 24 148Z" fill={skirt} />
      {/* tronco + tripita */}
      <path d="M34 92 Q36 84 60 82 Q84 84 86 92 L88 126 H32Z" fill={top} />
      <ellipse cx="62" cy="118" rx="27" ry="22" fill={top} />
      <ellipse cx="66" cy="112" rx="12" ry="8" fill="#fff" opacity=".22" />
      {outfit === 'teacher' && <path d="M50 84 L60 98 L70 84 Z" fill={top2} />}
      {outfit === 'teacher' && <g fill="#c49a16">{[98, 108, 118].map((y) => <circle key={y} cx="44" cy={y} r="1.8" />)}</g>}
      {outfit === 'beach' && <g><path d="M38 100 Q62 96 86 100 L90 140 Q62 148 34 140Z" fill="#fff" opacity=".9" /><text x="62" y="124" fontSize="7" fontWeight="900" fill="#e0457f" textAnchor="middle" fontFamily="sans-serif">TORRE</text><text x="62" y="132" fontSize="6" fontWeight="900" fill="#3a86ff" textAnchor="middle" fontFamily="sans-serif">DEL MAR</text></g>}
      {outfit === 'home' && <g fill="#fff">{[[48, 100], [74, 98], [56, 126], [80, 122], [42, 118]].map(([x, y], i) => <path key={i} d={`M${x} ${y - 3} V${y + 3} M${x - 3} ${y - 2} L${x + 3} ${y + 2} M${x + 3} ${y - 2} L${x - 3} ${y + 2}`} stroke="#fff" strokeWidth="1.3" />)}<path d="M52 108 q10 -6 20 0 q-10 8 -20 0z" fill="#8b5a2b" /><circle cx="70" cy="108" r="2" fill="#ff2f45" /></g>}
      <text x="64" y="120" fontSize="13" textAnchor="middle" opacity={outfit === 'teacher' ? 1 : 0}>💛</text>
      {/* brazos */}
      <path d="M36 96 Q22 112 30 128" stroke={top} strokeWidth="11" fill="none" strokeLinecap="round" />
      <circle cx="31" cy="130" r="6" fill={SKIN} />
      {outfit === 'teacher' && <g><path d="M84 96 Q100 100 104 84" stroke={top} strokeWidth="11" fill="none" strokeLinecap="round" /><circle cx="104" cy="80" r="6" fill={SKIN} /><path d="M106 78 L118 36" stroke="#8b5a2b" strokeWidth="3" strokeLinecap="round" /><circle cx="118" cy="36" r="2.5" fill="#d6283b" />
        <g transform="translate(18 116) rotate(-10)"><rect width="24" height="30" rx="2" fill="#2f6fb0" /><rect x="3" y="3" width="18" height="24" fill="#3a86ff" /><text x="12" y="14" fontSize="5" fontWeight="900" fill="#fff" textAnchor="middle" fontFamily="sans-serif">ENGLISH</text><text x="12" y="22" fontSize="7" textAnchor="middle">🇬🇧</text></g></g>}
      {outfit === 'beach' && <g><path d="M84 96 Q100 98 104 86" stroke={top} strokeWidth="11" fill="none" strokeLinecap="round" /><ellipse cx="104" cy="80" rx="18" ry="4" fill="#cfd6de" stroke="#8a94a2" /><circle cx="104" cy="84" r="6" fill={SKIN} /><text x="98" y="76" fontSize="12" textAnchor="middle">🐟</text><text x="111" y="77" fontSize="11" textAnchor="middle">🍹</text></g>}
      {outfit === 'home' && <g><path d="M84 96 Q98 108 92 124" stroke={top} strokeWidth="11" fill="none" strokeLinecap="round" /><circle cx="90" cy="126" r="6" fill={SKIN} /></g>}
      {/* cabeza */}
      <g transform="translate(60 52) scale(1.12) translate(-50 -50)">
        <Head p={{ hair: P_HAIR, front: 'wavy', acc }} mood={mood} />
      </g>
    </svg>
  )
}

// ---------- guiris del chiringuito ----------
export const GUIRIS = {
  brit: { name: 'Mr. Smith', hair: '#d9772b', front: 'short', skin: '#ffc4a8', skinD: '#f0a58a', burn: true, shirt: '#fff', flag: 'gb' },
  german: { name: 'Herr Müller', hair: '#e8d27a', front: 'buzz', skin: '#ffd9c0', acc: ['shades'], shirt: '#2fb39a', flag: 'de', hawaii: true },
  nordic: { name: 'Ingrid', hair: '#f4e7b5', back: 'braids', front: 'bangs', skin: '#ffe4d2', burn: true, shirt: '#3a86ff', flag: 'se' },
  yankee: { name: 'Brittany', hair: '#b5652a', back: 'pony', front: 'bangs', acc: ['cap'], shirt: '#ff70a6', flag: 'us' },
  french: { name: 'Pierre', hair: '#3a2416', front: 'side', acc: ['beret', 'moustache'], shirt: '#1d2d50', flag: 'fr', stripes: true },
  santa: { name: 'Papá Noel', hair: '#fff', front: 'buzz', acc: ['santa', 'shades'], shirt: '#d6283b', flag: 'np', hawaii: true },
}
function Flag({ f }) {
  if (f === 'gb') return <g><rect width="18" height="12" fill="#1d3a8a" /><path d="M0 0 L18 12 M18 0 L0 12" stroke="#fff" strokeWidth="3" /><path d="M9 0 V12 M0 6 H18" stroke="#fff" strokeWidth="4" /><path d="M9 0 V12 M0 6 H18" stroke="#d6283b" strokeWidth="2" /></g>
  if (f === 'de') return <g><rect width="18" height="4" fill="#111" /><rect y="4" width="18" height="4" fill="#d6283b" /><rect y="8" width="18" height="4" fill="#f4c430" /></g>
  if (f === 'se') return <g><rect width="18" height="12" fill="#2f6fb0" /><path d="M6 0 V12 M0 6 H18" stroke="#f4c430" strokeWidth="3" /></g>
  if (f === 'us') return <g><rect width="18" height="12" fill="#fff" />{[0, 2, 4, 6, 8, 10].map((y) => <rect key={y} y={y} width="18" height="1" fill="#d6283b" />)}<rect width="8" height="6" fill="#1d3a8a" /></g>
  if (f === 'fr') return <g><rect width="6" height="12" fill="#1d3a8a" /><rect x="6" width="6" height="12" fill="#fff" /><rect x="12" width="6" height="12" fill="#d6283b" /></g>
  return <g><rect width="18" height="12" fill="#fff" /><text x="9" y="10" fontSize="10" textAnchor="middle">🎄</text></g>
}
function GuiriSvg({ k, mood }) {
  const p = GUIRIS[k]
  const m = mood === 'wait' ? 'idle' : mood
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 -10 120 120">
      <path d="M26 110 Q24 72 60 68 Q96 72 94 110Z" fill={p.shirt} />
      {p.hawaii && <g fill="#ffe066" opacity=".9">{[[40, 86], [70, 80], [56, 100], [82, 98], [36, 104]].map(([x, y], i) => <g key={i} transform={`translate(${x} ${y})`}><circle r="3" /><circle cx="4" r="3" /><circle cx="2" cy="3" r="3" /><circle cx="2" cy="1.4" r="1.4" fill="#ff5a6e" /></g>)}</g>}
      {p.stripes && <g stroke="#fff" strokeWidth="3">{[80, 88, 96, 104].map((y) => <path key={y} d={`M28 ${y} H92`} />)}</g>}
      {p.flag === 'gb' && <path d="M60 72 V110 M30 92 H90" stroke="#d6283b" strokeWidth="7" />}
      <g transform="translate(60 40) scale(0.86) translate(-50 -50)"><Head p={p} mood={m} /></g>
      {mood === 'angry' && <path d="M86 10 q6 -8 12 0 q-6 4 -12 0z M92 2 v-6" stroke="#d6283b" strokeWidth="2.5" fill="#ff5a6e" />}
      <g transform="translate(92 78)"><Flag f={p.flag} /></g>
    </svg>
  )
}

// ---------- Mario con la cesta (fase 3) ----------
function MarioSvg({ mood }) {
  const p = PEOPLE.mario
  const m = mood === 'dizzy' ? 'dizzy' : mood === 'happy' ? 'happy' : 'idle'
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="120" height="140" viewBox="0 0 120 140">
      <ellipse cx="60" cy="136" rx="30" ry="4" fill="#000" opacity=".25" />
      <rect x="45" y="106" width="12" height="26" rx="5" fill="#3f5a2a" /><rect x="63" y="106" width="12" height="26" rx="5" fill="#3f5a2a" />
      <ellipse cx="50" cy="133" rx="9" ry="4.5" fill="#1d1d1d" /><ellipse cx="70" cy="133" rx="9" ry="4.5" fill="#1d1d1d" />
      <path d="M36 110 Q34 80 60 78 Q86 80 84 110Z" fill="#4f6b34" />
      <g fill="#3f5a2a" opacity=".6"><circle cx="46" cy="94" r="5" /><circle cx="70" cy="100" r="6" /><circle cx="60" cy="88" r="3" /></g>
      <rect x="42" y="86" width="10" height="4" fill="#c60b1e" /><rect x="42" y="88" width="10" height="1.5" fill="#ffc400" />
      {/* brazos arriba sujetando la cesta */}
      <path d="M40 86 Q22 70 20 30" stroke="#4f6b34" strokeWidth="10" fill="none" strokeLinecap="round" />
      <path d="M80 86 Q98 70 100 30" stroke="#4f6b34" strokeWidth="10" fill="none" strokeLinecap="round" />
      <g transform="translate(60 56) scale(0.66) translate(-50 -50)"><Head p={p} mood={m} /></g>
      {/* cesta */}
      <path d="M8 6 H112 L102 30 H18Z" fill="#c98a4a" stroke="#8b5a2b" strokeWidth="2" />
      <g stroke="#8b5a2b" strokeWidth="1.5" opacity=".7"><path d="M14 14 H106 M16 22 H104" />{[28, 44, 60, 76, 92].map((x) => <path key={x} d={`M${x} 6 L${x - 2} 30`} />)}</g>
      <rect x="4" y="2" width="112" height="7" rx="3.5" fill="#e0a86a" stroke="#8b5a2b" strokeWidth="1.5" />
      <circle cx="20" cy="28" r="6" fill={SKIN} /><circle cx="100" cy="28" r="6" fill={SKIN} />
      {mood === 'dizzy' && <g fill="#ffe066" stroke="#c49a16" strokeWidth=".8">{[[34, 40], [60, 32], [86, 40]].map(([x, y], i) => <path key={i} d={`M${x} ${y - 5} l1.6 3.4 3.6 .4 -2.7 2.5 .8 3.6 -3.3 -1.8 -3.3 1.8 .8 -3.6 -2.7 -2.5 3.6 -.4z`} />)}</g>}
    </svg>
  )
}

// ---------- fondos ----------
function ClassSvg() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300" preserveAspectRatio="xMidYMin slice">
      <defs><pattern id="wl" width="22" height="22" patternUnits="userSpaceOnUse"><rect width="22" height="22" fill="#f7e9c9" /><circle cx="11" cy="11" r="1.4" fill="#e8d4a6" /></pattern></defs>
      <rect width="400" height="300" fill="url(#wl)" />
      <rect y="0" width="400" height="10" fill="#c98a4a" />
      {/* bandera inglesa */}
      <g transform="translate(14 24)"><rect width="46" height="30" fill="#1d3a8a" /><path d="M0 0 L46 30 M46 0 L0 30" stroke="#fff" strokeWidth="6" /><path d="M23 0 V30 M0 15 H46" stroke="#fff" strokeWidth="9" /><path d="M23 0 V30 M0 15 H46" stroke="#d6283b" strokeWidth="5" /><path d="M0 0 V60" stroke="#8b5a2b" strokeWidth="3" /></g>
      {/* guirnalda */}
      <path d="M0 14 Q100 36 200 16 T400 16" stroke="#2f7a3a" strokeWidth="6" fill="none" />
      {[20, 60, 100, 140, 180, 220, 260, 300, 340, 380].map((x, i) => <circle key={i} cx={x} cy={i % 2 ? 24 : 21} r="4.5" fill={['#ff5a6e', '#ffe066', '#7fd3ff', '#7dffb0'][i % 4]} />)}
      {/* suelo */}
      <rect y="150" width="400" height="150" fill="#d9b98a" />
      <g stroke="#c49a66" strokeWidth="2">{[0, 1, 2, 3, 4, 5, 6].map((i) => <path key={i} d={`M0 ${170 + i * 22} H400`} />)}</g>
      <path d="M0 150 H400" stroke="#a8733d" strokeWidth="4" />
    </svg>
  )
}
function BeachSvg() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300" preserveAspectRatio="xMidYMin slice">
      <defs>
        <linearGradient id="sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#5ec8f2" /><stop offset="1" stopColor="#bfeaff" /></linearGradient>
        <linearGradient id="sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1e88c8" /><stop offset="1" stopColor="#4fc3e8" /></linearGradient>
      </defs>
      <rect width="400" height="300" fill="url(#sk)" />
      <circle cx="340" cy="40" r="24" fill="#fff3a0" /><circle cx="340" cy="40" r="34" fill="#fff3a0" opacity=".3" />
      {/* montes de la Axarquía */}
      <path d="M0 96 Q40 60 90 82 T180 70 T260 84 T330 66 T400 80 V110 H0Z" fill="#8fb87a" />
      <path d="M0 104 Q60 84 120 98 T240 92 T400 98 V112 H0Z" fill="#6fa25e" />
      {/* chimenea de la azucarera y faro de Torre del Mar */}
      <g transform="translate(60 40)"><path d="M0 64 L4 0 H12 L16 64Z" fill="#b5653a" /><path d="M3 10 H13 M2 24 H14 M1 40 H15" stroke="#8b4a2a" strokeWidth="2" /></g>
      <g transform="translate(300 50)"><path d="M2 56 L6 8 H16 L20 56Z" fill="#fff" /><path d="M4 22 H18 M3 38 H19" stroke="#d6283b" strokeWidth="6" /><rect x="5" y="0" width="12" height="9" rx="2" fill="#ffe066" stroke="#8a94a2" /></g>
      <rect y="108" width="400" height="56" fill="url(#sea)" />
      <g stroke="#fff" strokeOpacity=".6" strokeWidth="2" fill="none">{[[30, 124], [120, 138], [220, 128], [320, 144], [60, 152], [260, 154]].map(([x, y], i) => <path key={i} d={`M${x} ${y} q8 -5 16 0 q8 5 16 0`} />)}</g>
      {/* barca del espeto */}
      <g transform="translate(150 150)"><path d="M0 0 H70 Q64 16 36 16 Q8 16 0 0Z" fill="#3a86ff" stroke="#1d5fb0" strokeWidth="2" /><text x="35" y="11" fontSize="7" fontWeight="900" fill="#fff" textAnchor="middle" fontFamily="sans-serif">PAULITA</text></g>
      <rect y="160" width="400" height="140" fill="#f3d9a0" />
      <g fill="#e8c785">{[[40, 190], [120, 220], [260, 200], [340, 240], [200, 260], [80, 270]].map(([x, y], i) => <ellipse key={i} cx={x} cy={y} rx="14" ry="3" />)}</g>
      {/* sombrilla */}
      <g transform="translate(370 168)"><path d="M0 0 V60" stroke="#8b5a2b" strokeWidth="3" /><path d="M-40 4 Q0 -30 40 4Z" fill="#ff5a6e" /><path d="M-14 -6 Q0 -30 14 -6" fill="#fff" /></g>
    </svg>
  )
}
function HomeSvg() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300" preserveAspectRatio="xMidYMin slice">
      <defs><linearGradient id="ng" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0b1433" /><stop offset="1" stopColor="#3a3a7a" /></linearGradient></defs>
      <rect width="400" height="300" fill="#7a4a5a" />
      <g fill="#8a5868">{[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => <rect key={i} x={i * 44} y="0" width="20" height="300" />)}</g>
      {/* ventana con la fortaleza de Vélez */}
      <g transform="translate(232 34)">
        <rect x="-6" y="-6" width="142" height="104" rx="6" fill="#5a3a22" />
        <rect width="130" height="92" fill="url(#ng)" />
        <circle cx="108" cy="18" r="9" fill="#fff6d0" />
        {[[12, 12], [30, 26], [60, 8], [84, 32], [46, 36], [120, 46]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="1.1" fill="#fff" />)}
        <path d="M0 92 V70 Q30 50 60 58 Q90 46 130 66 V92Z" fill="#1d2448" />
        <g fill="#2a3160"><rect x="44" y="38" width="26" height="24" /><rect x="40" y="34" width="6" height="6" /><rect x="52" y="34" width="6" height="6" /><rect x="64" y="34" width="6" height="6" /></g>
        <g fill="#ffe066">{[[20, 76], [34, 80], [90, 74], [104, 80], [76, 84], [56, 70]].map(([x, y], i) => <rect key={i} x={x} y={y} width="3" height="3" />)}</g>
        <path d="M65 0 V92 M0 46 H130" stroke="#5a3a22" strokeWidth="4" />
      </g>
      {/* árbol de Navidad */}
      <g transform="translate(58 172)"><rect x="-6" y="0" width="12" height="16" fill="#6b3d22" /><path d="M-44 4 L0 -60 L44 4Z" fill="#2f7a3a" /><path d="M-36 -24 L0 -90 L36 -24Z" fill="#3a9a4a" /><path d="M-26 -54 L0 -112 L26 -54Z" fill="#47b05a" />
        <path d="M0 -122 l4 8 h9 l-7 5 l3 9 l-9 -6 l-9 6 l3 -9 l-7 -5 h9z" fill="#ffe066" />
        {[[-20, -10, '#ff5a6e'], [16, -18, '#7fd3ff'], [-10, -46, '#ffe066'], [14, -56, '#ff5a6e'], [-4, -80, '#7dffb0'], [26, -4, '#ffe066']].map(([x, y, c], i) => <circle key={i} cx={x} cy={y} r="4" fill={c} />)}
      </g>
      <rect y="186" width="400" height="114" fill="#b07a52" />
      <g stroke="#9a6a44" strokeWidth="2">{[0, 1, 2, 3, 4].map((i) => <path key={i} d={`M0 ${200 + i * 22} H400`} />)}</g>
      <path d="M0 186 H400" stroke="#6b3d22" strokeWidth="4" />
    </svg>
  )
}

// espeto: caña con 4 sardinas (el punto se pinta con filtros CSS)
function EspetoSvg() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="44" height="80" viewBox="0 0 44 80">
      <path d="M22 0 V80" stroke="#c98a4a" strokeWidth="3.4" strokeLinecap="round" />
      {[10, 27, 44, 61].map((y, i) => <g key={i} transform={`translate(22 ${y}) rotate(${i % 2 ? 8 : -8})`}>
        <path d="M-17 0 Q-8 -8 8 -5 L15 -10 L13 0 L15 10 L8 5 Q-8 8 -17 0Z" fill="#9fb4c8" stroke="#5a7390" strokeWidth="1.2" />
        <path d="M-12 -1 Q0 -4 8 -2" stroke="#e8f1fa" strokeWidth="1.6" fill="none" strokeLinecap="round" />
        <circle cx="-11" cy="-1.5" r="1.6" fill="#1d2b36" />
      </g>)}
    </svg>
  )
}

const cache = new Map()
function uri(key, el) {
  let u = cache.get(key)
  if (!u) { u = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(renderToStaticMarkup(el))}`; cache.set(key, u) }
  return u
}

export const studentSrc = (k, mood = 'idle') => uri(`s-${k}-${mood}`, <StudentSvg k={k} mood={mood} />)
// Busto de alguien del grupo para otros juegos (con bata de farmacia si se pide)
const EXTRA = { paula: { name: 'Paula', hair: P_HAIR, back: 'wavy', front: 'wavy', acc: [], shirt: '#f4c430' } }
EXTRA.heisen = { ...PEOPLE.mabel, acc: ['heisen'], shirt: '#f2c21c' } // Mabel en plan Breaking Bad (laboratorio): sombrero negro, gafas y mono amarillo
function BustSvg({ k, mood, coat }) {
  const p = PEOPLE[k] || EXTRA[k]
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 -10 120 120">
      <Mane p={p} />
      <path d="M22 112 Q20 74 60 70 Q100 74 98 112Z" fill={coat ? '#fff' : p.shirt} stroke="#3a2418" strokeOpacity=".55" strokeWidth="2" />
      <Neck c={p.skinD || SKIN_D} />
      {coat && <g><path d="M46 72 L60 96 L74 72Z" fill={p.shirt} /><path d="M46 72 L60 96 L56 112 M74 72 L60 96 L64 112" fill="none" stroke="#c9d3e0" strokeWidth="2" /><rect x="74" y="88" width="15" height="13" rx="2" fill="#1d9a5b" /><path d="M81.5 90v9M77 94.5h9" stroke="#fff" strokeWidth="2.6" /></g>}
      <g transform="translate(60 40) scale(0.86) translate(-50 -50)"><Head p={{ ...p, back: null }} mood={mood} /></g>
    </svg>
  )
}
export const bustSrc = (k, mood = 'idle', coat = false) => uri(`b-${k}-${mood}-${coat}`, <BustSvg k={k} mood={mood} coat={coat} />)
// Cabeza suelta y melena suelta (va detrás del cuerpo) para muñecos de cuerpo entero dibujados en canvas
const Solo = ({ children }) => <svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 -10 120 120">{children}</svg>
export const headSrc = (k, mood = 'idle') => uri(`h-${k}-${mood}`, <Solo><g transform="translate(60 40) scale(0.86) translate(-50 -50)"><Head p={{ ...(PEOPLE[k] || EXTRA[k]), back: null }} mood={mood} /></g></Solo>)
export const maneSrc = (k) => ((PEOPLE[k] || EXTRA[k]).back ? uri(`mane-${k}`, <Solo><Mane p={PEOPLE[k] || EXTRA[k]} /></Solo>) : null)
export const shirtOf = (k) => (PEOPLE[k] || EXTRA[k]).shirt
export const paulaSrc = (mood = 'idle', outfit = 'teacher') => uri(`p-${mood}-${outfit}`, <PaulaSvg mood={mood} outfit={outfit} />)
export const guiriSrc = (k, mood = 'wait') => uri(`g-${k}-${mood}`, <GuiriSvg k={k} mood={mood} />)
export const marioSrc = (mood = 'idle') => uri(`m-${mood}`, <MarioSvg mood={mood} />)
export const espetoSrc = () => uri('espeto', <EspetoSvg />)
export const bgSrc = (k) => uri(`bg-${k}`, k === 'beach' ? <BeachSvg /> : k === 'home' ? <HomeSvg /> : <ClassSvg />)
