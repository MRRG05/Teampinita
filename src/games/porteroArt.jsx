import { renderToStaticMarkup } from 'react-dom/server'
import { miguelHead } from './miguelArt'

// Dibujos (SVG) para "El portero del grupo", el juego de Pablo. Sin fotos: chibis por rasgos.
// Se pintan como <img> (data URI) para que el modo oscuro forzado de algunos móviles no los oscurezca.

const INK = '#2a1a10'

// look: { skin, hair, style (short|buzz|long|bob|bun|pony|curly|bald), shirt, acc, beard, stache, glasses, cig }
export function PersonSvg({ look: L, mood = 'ok' }) {
  const skin = L.skin || '#f6d2b0', hair = L.hair || '#4a3426', style = L.style || 'short'
  const long = style === 'long', bob = style === 'bob'
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100">
      {/* pelo de atrás */}
      {long && <path d="M20 44 Q16 88 28 92 H72 Q84 88 80 44Z" fill={hair} />}
      {style === 'wavy' && <path transform="translate(0 -5)" d="M50 13 Q23 11 19 33 Q11 39 15 49 Q7 57 14 66 Q8 76 17 83 Q17 95 30 93 Q37 99 45 94 H55 Q63 99 70 93 Q83 95 83 83 Q92 76 86 66 Q93 57 85 49 Q89 39 81 33 Q77 11 50 13Z" fill={hair} />}
      {bob && <path d="M19 44 Q17 72 26 74 H74 Q83 72 81 44Z" fill={hair} />}
      {style === 'pony' && <path d="M72 30 Q94 44 84 76 Q78 60 72 46Z" fill={hair} />}
      {style === 'bun' && <circle cx="50" cy="14" r="11" fill={hair} />}
      {/* cuerpo */}
      <path d="M12 100 Q12 74 50 72 Q88 74 88 100Z" fill={L.shirt || '#3c4b6e'} />
      {L.stripes && <g stroke="#fff" strokeWidth="3" opacity=".85"><path d="M16 88 H84" /><path d="M13 96 H87" /><path d="M22 80 H78" /></g>}
      {L.collar && <path d="M40 73 L50 86 L60 73" fill="#fff" />}
      {L.medal && <g><path d="M30 80 l4 8 l4 -8z" fill="#d0263d" /><circle cx="34" cy="90" r="3.5" fill="#f4c430" /></g>}
      {L.badge && <circle cx="66" cy="86" r="4.5" fill="#f4c430" stroke="#b8860b" />}
      <rect x="43" y="62" width="14" height="12" rx="4" fill={skin} />
      {/* cabeza (la de Miguel es propia) */}
      {L.face === 'miguel' && <g transform="translate(3 0) scale(.94)" dangerouslySetInnerHTML={{ __html: miguelHead(mood === 'ok' ? 'idle' : mood, { hair, glasses: !!L.glasses, hat: !!L.acc }) }} />}
      {L.face !== 'miguel' && <g>
      <ellipse cx="50" cy="45" rx="28" ry="27" fill={skin} />
      <ellipse cx="22.5" cy="48" rx="4" ry="5.5" fill={skin} />
      <ellipse cx="77.5" cy="48" rx="4" ry="5.5" fill={skin} />
      {/* pelo de arriba */}
      {style === 'short' && <path d="M22 44 Q20 15 50 15 Q80 15 78 44 Q74 30 62 28 Q50 22 38 28 Q26 30 22 44Z" fill={hair} />}
      {style === 'buzz' && <path d="M23 40 Q23 17 50 17 Q77 17 77 40 Q70 28 50 27 Q30 28 23 40Z" fill={hair} opacity=".92" />}
      {style === 'curly' && <g fill={hair}>{[[28, 30], [36, 22], [46, 18], [56, 18], [66, 22], [73, 31], [24, 40], [77, 40]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="9" />)}</g>}
      {(long || bob || style === 'bun' || style === 'pony') && <path d="M21 46 Q22 16 50 16 Q78 16 79 46 Q70 30 56 32 Q44 24 32 34 Q26 38 21 46Z" fill={hair} />}
      {style === 'wavy' && <path transform="translate(0 -5)" d="M21 51 Q14 43 20 35 Q18 23 32 20 Q40 11 52 15 Q65 10 71 20 Q82 23 80 35 Q86 43 79 51 Q79 42 73 41 Q74 34 66 34 Q60 28 53 32 Q48 37 41 35 Q33 35 32 41 Q25 42 21 51Z" fill={hair} />}
      {style === 'bald' && <path d="M30 26 Q50 14 70 26" stroke={hair} strokeWidth="3" fill="none" opacity=".5" />}
      {/* ojos */}
      <Eyes mood={mood} />
      <circle cx="32" cy="56" r="4.5" fill="#ff8fa3" opacity=".45" /><circle cx="68" cy="56" r="4.5" fill="#ff8fa3" opacity=".45" />
      </g>}
      {/* boca */}
      {L.stache
        ? <path d="M33 58 Q40 52 50 57 Q60 52 67 58 Q64 64 56 61 Q50 60 44 61 Q36 64 33 58Z" fill={L.stacheColor || hair} />
        : null}
      {L.beard && L.face !== 'miguel' && <path d="M24 51 Q25 73 50 76 Q75 73 76 51 Q72 61 64 62 Q57 57 50 59 Q43 57 36 62 Q28 61 24 51Z" fill={hair} opacity=".92" />}
      {L.face !== 'miguel' && <Mouth mood={mood} y={L.stache ? 64 : 61} />}
      {L.grey && L.face !== 'miguel' && <g stroke="#cfcfcf" strokeWidth="1.6" strokeLinecap="round" opacity=".9"><path d="M30 30 q4 -4 8 -5" /><path d="M64 27 q5 2 8 6" /><path d="M24 40 q1 -4 3 -6" /></g>}
      {L.grumpy && <g stroke={INK} strokeWidth="2.6" strokeLinecap="round"><path d="M32 38 l10 3" /><path d="M68 38 l-10 3" /></g>}
      {L.gold && <path d="M36 74 Q50 84 64 74" stroke="#f4c430" strokeWidth="2.6" fill="none" />}
      {L.glasses && L.face !== 'miguel' && <g stroke="#222" strokeWidth="2.2" fill="rgba(255,255,255,.18)"><circle cx="39" cy="47" r="7.5" /><circle cx="61" cy="47" r="7.5" /><path d="M46.5 47 h7" /><path d="M31.5 46 l-8 -2 M68.5 46 l8 -2" /></g>}
      {L.cig && <g transform="rotate(-10 58 62)"><rect x="56" y="60.5" width="20" height="3.6" rx="1" fill="#fff" /><rect x="56" y="60.5" width="5" height="3.6" fill="#e0a35a" /><circle cx="76.5" cy="62.3" r="2.1" fill="#ff6a2a" /></g>}
      {L.pacifier && <g><circle cx="50" cy="62" r="6" fill="#7fd3ff" /><circle cx="50" cy="62" r="2.5" fill="#fff" /></g>}
      <Acc acc={L.acc} hair={hair} />
    </svg>
  )
}

function Eyes({ mood }) {
  if (mood === 'happy') return <g stroke={INK} strokeWidth="2.8" fill="none" strokeLinecap="round"><path d="M33 48 q6 -7 12 0" /><path d="M55 48 q6 -7 12 0" /></g>
  if (mood === 'sad') return <g><g stroke={INK} strokeWidth="2.4" strokeLinecap="round"><path d="M32 39 l9 3" /><path d="M68 39 l-9 3" /></g><ellipse cx="39" cy="48" rx="3.4" ry="4" fill={INK} /><ellipse cx="61" cy="48" rx="3.4" ry="4" fill={INK} /><path d="M66 53 q2 5 0 7 q-2 -2 0 -7z" fill="#7fd3ff" /></g>
  if (mood === 'angry') return <g><g stroke={INK} strokeWidth="2.8" strokeLinecap="round"><path d="M31 39 l11 5" /><path d="M69 39 l-11 5" /></g><ellipse cx="39" cy="49" rx="3.4" ry="3.6" fill={INK} /><ellipse cx="61" cy="49" rx="3.4" ry="3.6" fill={INK} /></g>
  if (mood === 'sly') return <g><g stroke={INK} strokeWidth="2.6" strokeLinecap="round"><path d="M32 47 h12" /><path d="M56 47 h12" /></g><circle cx="41" cy="49" r="2.6" fill={INK} /><circle cx="65" cy="49" r="2.6" fill={INK} /></g>
  return <g><ellipse cx="39" cy="48" rx="3.8" ry="4.8" fill={INK} /><ellipse cx="61" cy="48" rx="3.8" ry="4.8" fill={INK} /><circle cx="40.4" cy="46.2" r="1.4" fill="#fff" /><circle cx="62.4" cy="46.2" r="1.4" fill="#fff" /></g>
}
function Mouth({ mood, y }) {
  if (mood === 'happy') return <path d={`M42 ${y - 1} Q50 ${y + 9} 58 ${y - 1}Z`} fill="#c8455a" stroke="#7a2a2a" strokeWidth="1.6" strokeLinejoin="round" />
  if (mood === 'sad' || mood === 'angry') return <path d={`M43 ${y + 3} Q50 ${y - 3} 57 ${y + 3}`} stroke="#7a2a2a" strokeWidth="2.4" fill="none" strokeLinecap="round" />
  if (mood === 'sly') return <path d={`M43 ${y} Q52 ${y + 4} 58 ${y - 2}`} stroke="#7a2a2a" strokeWidth="2.4" fill="none" strokeLinecap="round" />
  return <path d={`M44 ${y} Q50 ${y + 5} 56 ${y}`} stroke="#7a2a2a" strokeWidth="2.4" fill="none" strokeLinecap="round" />
}

function Acc({ acc, hair }) {
  switch (acc) {
    case 'mickey': return <g><circle cx="24" cy="16" r="10" fill="#1b1b1b" /><circle cx="76" cy="16" r="10" fill="#1b1b1b" /><path d="M41 20 l9 5 l9 -5 v10 l-9 -5 l-9 5z" fill="#e63946" /></g>
    case 'bow': return <path d="M62 20 l12 -8 v16z M62 20 l-11 -8 v16z" fill="#ff70a6" />
    case 'scrub': return <path d="M20 38 Q22 8 50 8 Q78 8 80 38 Q66 28 50 28 Q34 28 20 38Z" fill="#3fa7d6" stroke="#2a83ad" strokeWidth="1.5" />
    case 'flower': return <g transform="translate(74 28)"><circle r="7" fill="#d62839" /><circle r="7" cx="-7" cy="4" fill="#e63946" /><circle r="7" cx="4" cy="7" fill="#c1121f" /><circle r="2.6" cx="-1" cy="4" fill="#ffd166" /></g>
    case 'beret': return <g><path d="M22 28 Q28 6 56 8 Q82 10 76 24 Q50 18 22 28Z" fill="#1d2d50" /><path d="M52 8 l2 -5" stroke="#1d2d50" strokeWidth="3" strokeLinecap="round" /></g>
    case 'flight': return <g transform="rotate(-12 58 18)"><path d="M42 22 Q44 10 60 10 Q76 10 78 22Z" fill="#1d3557" /><path d="M40 22 H80" stroke="#11223a" strokeWidth="3.4" strokeLinecap="round" /><path d="M44 17 H76" stroke="#f4c430" strokeWidth="2.2" /><path d="M56 12 l4 -3 l4 3" stroke="#f4c430" strokeWidth="1.6" fill="none" /></g>
    case 'helmet': return <g><path d="M18 36 Q18 6 50 6 Q82 6 82 36Z" fill="#f2b705" stroke="#c98f00" strokeWidth="2" /><path d="M12 36 H88" stroke="#c98f00" strokeWidth="6" strokeLinecap="round" /><rect x="43" y="12" width="14" height="14" rx="3" fill="#d0263d" /><path d="M50 14 v10 M45 19 h10" stroke="#fff" strokeWidth="2" /></g>
    case 'army': return <g><path d="M20 30 Q24 8 50 8 Q78 8 80 30Z" fill="#4b5d33" /><path d="M16 30 H84 l-6 6 H22z" fill="#2f3b1f" /><circle cx="50" cy="20" r="4.5" fill="#f4c430" /></g>
    case 'cordobes': return <g><ellipse cx="50" cy="24" rx="40" ry="7" fill="#1b1b1b" /><path d="M28 24 V10 Q50 4 72 10 V24Z" fill="#1b1b1b" /><path d="M28 19 H72" stroke="#6b1a1a" strokeWidth="3" /></g>
    case 'phones': return <g><path d="M20 46 Q20 10 50 10 Q80 10 80 46" fill="none" stroke="#333" strokeWidth="5" /><rect x="14" y="40" width="10" height="16" rx="4" fill="#e63946" /><rect x="76" y="40" width="10" height="16" rx="4" fill="#e63946" /></g>
    case 'santa': return <g><path d="M20 30 Q28 4 60 6 Q78 8 84 26 Q70 16 62 22 L66 30Z" fill="#e0283f" /><rect x="16" y="26" width="58" height="10" rx="5" fill="#fff" /><circle cx="84" cy="27" r="6" fill="#fff" /></g>
    case 'crown': return <g><path d="M28 24 L32 6 L42 18 L50 4 L58 18 L68 6 L72 24Z" fill="#f4c430" stroke="#b8860b" strokeWidth="1.5" /><circle cx="50" cy="16" r="3" fill="#e63946" /></g>
    case 'elf': return <g><path d="M22 30 Q40 -4 74 2 Q60 10 78 30Z" fill="#1f8a4c" /><rect x="20" y="26" width="60" height="8" rx="4" fill="#e0283f" /><circle cx="75" cy="3" r="4" fill="#f4c430" /></g>
    case 'cap': return <g><path d="M22 32 Q24 10 50 10 Q76 10 78 32Z" fill="#2f6fe8" /><path d="M22 32 H92 Q86 26 76 28" fill="#2a5ac0" /></g>
    case 'bandana': return <g><path d="M20 32 Q22 12 50 12 Q78 12 80 32 Q50 24 20 32Z" fill="#e63946" />{[30, 42, 54, 66].map(x => <circle key={x} cx={x} cy="22" r="1.8" fill="#fff" />)}</g>
    case 'curlers': return <g>{[30, 44, 58, 72].map((x, i) => <rect key={x} x={x - 6} y={14 + (i % 2) * 4} width="12" height="8" rx="4" fill={['#ff70a6', '#7fd3ff', '#ffd166', '#7dffb0'][i]} />)}</g>
    case 'train': return <g><path d="M22 32 Q24 12 50 12 Q76 12 78 32Z" fill="#1d2d50" /><path d="M18 32 H82 l-4 5 H22z" fill="#11182e" /><rect x="40" y="18" width="20" height="7" rx="2" fill="#f4c430" /></g>
    case 'babyhat': return <g><path d="M22 36 Q22 10 50 10 Q78 10 78 36 Q64 28 50 28 Q36 28 22 36Z" fill="#7fc8ff" /><path d="M22 36 Q50 26 78 36" stroke="#fff" strokeWidth="5" fill="none" /><circle cx="50" cy="9" r="7" fill="#fff" /></g>
    case 'laugh': return null
    default: return null
  }
}

// Sello de Pablo (bueno) y los falsos
export function StampSvg({ kind = 'ok' }) {
  const fake = kind !== 'ok'
  const col = kind === 'ok' || kind === 'typo' ? '#1f8a4c' : kind === 'red' ? '#d0263d' : '#2f6fe8'
  const txt = kind === 'ok' ? 'PABLO · ADMIN' : kind === 'typo' ? 'PALBO · ADMIN' : kind === 'red' ? 'PABLITO · ADMIN' : 'ADMIN ¿?'
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100">
      <g transform="rotate(-14 50 50)" opacity=".9">
        <circle cx="50" cy="50" r="44" fill="none" stroke={col} strokeWidth="5" />
        <circle cx="50" cy="50" r="35" fill="none" stroke={col} strokeWidth="2" strokeDasharray={fake && kind === 'blue' ? '4 3' : '0'} />
        <path id="arc" d="M14 50 A36 36 0 0 1 86 50" fill="none" />
        <text fontSize="10" fontWeight="900" fill={col} fontFamily="Arial, sans-serif" letterSpacing="1"><textPath href="#arc" startOffset="50%" textAnchor="middle">{txt}</textPath></text>
        {/* piñita */}
        <g transform="translate(50 60)">
          <path d="M-4 -14 l4 -8 l4 8 M-9 -12 l5 -2 M9 -12 l-5 -2" stroke={col} strokeWidth="3" fill="none" strokeLinecap="round" />
          <ellipse rx="10" ry="12" fill={col} />
          <path d="M-7 -6 l14 12 M7 -6 l-14 12 M-9 2 l9 8 M9 2 l-9 8" stroke="#fff" strokeWidth="1.4" opacity=".6" />
        </g>
      </g>
    </svg>
  )
}

// Fondo de la ventanilla: calle nevada de noche con la cola de gente y el cartel del grupo
export function BoothSvg() {
  const queue = [[22, '#5a4a6e'], [40, '#4a5a7e'], [300, '#6a4a4e'], [322, '#4e5a4a'], [344, '#5a5a6e']]
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 150" width="360" height="150" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0b1a3a" /><stop offset="1" stopColor="#2c5d8f" /></linearGradient>
        <linearGradient id="wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7a2e2e" /><stop offset="1" stopColor="#5a1f22" /></linearGradient>
      </defs>
      <rect width="360" height="150" fill="url(#sky)" />
      {[[30, 18], [80, 32], [140, 12], [210, 26], [262, 14], [330, 30], [180, 44], [110, 50]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="1.4" fill="#fff" opacity=".8" />)}
      {/* edificios */}
      <path d="M0 70 h40 v-26 h30 v26 h24 v-40 h36 v40 H230 v-30 h34 v30 h20 v-22 h40 v22 h36 V150 H0Z" fill="#14243f" />
      {[[50, 54], [58, 54], [104, 42], [116, 42], [104, 58], [240, 50], [252, 50], [300, 58]].map(([x, y], i) => <rect key={i} x={x} y={y} width="6" height="7" fill="#ffd166" opacity=".75" />)}
      {/* cola de gente esperando */}
      {queue.map(([x, c], i) => <g key={i} opacity=".9"><circle cx={x} cy={104} r="10" fill={c} /><path d={`M${x - 14} 150 Q${x - 14} 116 ${x} 116 Q${x + 14} 116 ${x + 14} 150Z`} fill={c} /></g>)}
      {/* suelo nevado */}
      <path d="M0 132 Q90 124 180 132 T360 130 V150 H0Z" fill="#eef4fb" />
      {/* pared de la garita con la ventanilla */}
      <path d="M0 0 H360 V150 H0Z M86 22 H274 V150 H86Z" fill="url(#wall)" fillRule="evenodd" />
      <g stroke="#4a1418" strokeOpacity=".5">{[20, 44, 68, 92, 116, 140].map(y => <path key={y} d={`M0 ${y} H86 M274 ${y} H360`} />)}</g>
      <rect x="80" y="16" width="200" height="8" rx="3" fill="#c9a24a" />
      <rect x="80" y="16" width="8" height="134" fill="#c9a24a" /><rect x="272" y="16" width="8" height="134" fill="#c9a24a" />
      {/* guirnalda */}
      <path d="M86 24 Q130 44 180 28 T274 24" fill="none" stroke="#1f8a4c" strokeWidth="7" strokeLinecap="round" />
      {[[100, 30, '#ff4d5e'], [130, 36, '#ffd23d'], [160, 33, '#4dd4ff'], [200, 30, '#62e88a'], [232, 33, '#ff4d5e'], [258, 28, '#ffd23d']].map(([x, y, c], i) => <circle key={i} cx={x} cy={y} r="4" fill={c} />)}
      {/* corona en la pared */}
      <g transform="translate(40 70)"><circle r="18" fill="none" stroke="#1f8a4c" strokeWidth="9" /><circle r="18" fill="none" stroke="#2f9a5c" strokeWidth="3" strokeDasharray="3 5" /><path d="M-6 14 l6 -6 l6 6 l-2 8 l-4 -4 l-4 4z" fill="#d0263d" /></g>
    </svg>
  )
}

const cache = new Map()
function uri(key, el) {
  let u = cache.get(key)
  if (!u) { u = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(renderToStaticMarkup(el))}`; cache.set(key, u) }
  return u
}
export const personSrc = (look, mood = 'ok') => uri(`p-${JSON.stringify(look)}-${mood}`, <PersonSvg look={look} mood={mood} />)
export const stampSrc = (kind) => uri(`s-${kind}`, <StampSvg kind={kind} />)
export const boothSrc = () => uri('booth', <BoothSvg />)
