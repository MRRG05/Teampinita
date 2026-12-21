import { renderToStaticMarkup } from 'react-dom/server'

// Dibujos (SVG) para "Dosis perfecta", el juego de Andrea (anestesista en Barcelona). Sin fotos: chibis por rasgos.
// Se pintan como <img> (data URI) para que el modo oscuro forzado de algunos móviles no los oscurezca.

const SKIN = '#f3cba5', SKIN_D = '#e2ad85', INK = '#2a1a10'

// ---------- caras ----------
// mood: awake | sleep | wide (se entera) | snore (se ha pasado) | hurt (fase 3, le duele)
function Eyes({ mood, x = 100, y = 50, color = INK, dx = 11 }) {
  const L = x - dx, R = x + dx
  if (mood === 'sleep') return <g stroke={color} strokeWidth="2.6" fill="none" strokeLinecap="round"><path d={`M${L - 5} ${y} q5 4 10 0`} /><path d={`M${R - 5} ${y} q5 4 10 0`} /></g>
  if (mood === 'laugh') return <g stroke={color} strokeWidth="2.6" fill="none" strokeLinecap="round"><path d={`M${L - 6} ${y + 1} q6 -6 12 0`} /><path d={`M${R - 6} ${y + 1} q6 -6 12 0`} /></g>
  if (mood === 'snore') return <g stroke={color} strokeWidth="2.6" strokeLinecap="round"><path d={`M${L - 5} ${y + 1} h10`} /><path d={`M${R - 5} ${y + 1} h10`} /></g>
  if (mood === 'hurt') return <g stroke={color} strokeWidth="2.6" fill="none" strokeLinecap="round"><path d={`M${L - 5} ${y - 4} l9 4 l-9 4`} /><path d={`M${R + 5} ${y - 4} l-9 4 l9 4`} /></g>
  if (mood === 'wide') return <g><circle cx={L} cy={y} r="6.5" fill="#fff" stroke={color} strokeWidth="1.5" /><circle cx={R} cy={y} r="6.5" fill="#fff" stroke={color} strokeWidth="1.5" /><circle cx={L} cy={y} r="2.2" fill={color} /><circle cx={R} cy={y} r="2.2" fill={color} /></g>
  return <g><ellipse cx={L} cy={y} rx="3.6" ry="4.4" fill={color} /><ellipse cx={R} cy={y} rx="3.6" ry="4.4" fill={color} /><circle cx={L + 1.3} cy={y - 1.6} r="1.3" fill="#fff" /><circle cx={R + 1.3} cy={y - 1.6} r="1.3" fill="#fff" /></g>
}
function Mouth({ mood, x = 100, y = 64, color = '#7a2e1e' }) {
  if (mood === 'wide') return <ellipse cx={x} cy={y + 1} rx="5" ry="6" fill="#7a1f2a" />
  if (mood === 'laugh') return <path d={`M${x - 9} ${y - 3} q9 13 18 0z`} fill="#c8455a" stroke={color} strokeWidth="1.2" />
  if (mood === 'snore') return <ellipse cx={x} cy={y + 1} rx="7" ry="5" fill="#7a1f2a" />
  if (mood === 'hurt') return <path d={`M${x - 8} ${y + 2} q4 -4 8 0 q4 4 8 0`} stroke={color} strokeWidth="2.4" fill="none" strokeLinecap="round" />
  if (mood === 'sleep') return <path d={`M${x - 4} ${y} q4 3 8 0`} stroke={color} strokeWidth="2.2" fill="none" strokeLinecap="round" />
  return <path d={`M${x - 6} ${y - 1} q6 5 12 0`} stroke={color} strokeWidth="2.4" fill="none" strokeLinecap="round" />
}
const Cheeks = ({ x = 100, y = 58, o = 0.45 }) => <g fill="#f59a9a" opacity={o}><ellipse cx={x - 19} cy={y} rx="5" ry="3" /><ellipse cx={x + 19} cy={y} rx="5" ry="3" /></g>
const Sweat = ({ x = 126, y = 40 }) => <path d={`M${x} ${y} q-5 8 0 10 q5 -2 0 -10z`} fill="#8fd3ff" stroke="#4aa3d8" strokeWidth="1" />
const Bubble = ({ x = 108, y = 58 }) => <g><circle cx={x + 8} cy={y} r="8" fill="#bfe6ff" opacity=".8" stroke="#7cc4f0" /><circle cx={x + 5} cy={y - 3} r="2" fill="#fff" /></g>

function Face({ mood, skin = SKIN, eye = INK }) {
  return <g>
    <ellipse cx="100" cy="50" rx="29" ry="28" fill={skin} />
    <Eyes mood={mood} color={eye} />
    <Cheeks />
    <Mouth mood={mood} />
    {mood === 'wide' && <Sweat />}
    {mood === 'snore' && <Bubble />}
  </g>
}
const Ears = ({ skin = SKIN_D }) => <g fill={skin}><ellipse cx="71" cy="52" rx="5" ry="7" /><ellipse cx="129" cy="52" rx="5" ry="7" /></g>
const HairShort = ({ c }) => <path d="M70 48 Q66 20 98 18 Q132 18 130 46 Q126 34 112 32 Q104 38 92 33 Q80 36 74 50Z" fill={c} />

// ---------- cabezas de los pacientes (centradas en 100,50) ----------
const HEADS = {
  santa: (m) => <g>
    <Ears /><Face mood={m} />
    {/* barba y bigote */}
    <path d="M72 54 Q72 92 100 96 Q128 92 128 54 Q120 70 100 70 Q80 70 72 54Z" fill="#fff" stroke="#e5e9f0" />
    <path d="M100 60 q-10 -6 -20 2 q8 6 20 0 q12 6 20 0 q-10 -8 -20 -2z" fill="#fff" stroke="#e5e9f0" />
    <Mouth mood={m} y={68} />
    {/* gorro */}
    <path d="M70 34 Q80 4 112 8 Q138 14 146 40 L132 36 Q120 22 100 22 Q82 22 74 36Z" fill="#d6283b" />
    <rect x="68" y="28" width="64" height="11" rx="5.5" fill="#fff" />
    <circle cx="146" cy="42" r="7" fill="#fff" />
  </g>,
  reno: (m) => <g>
    <g stroke="#7a4a22" strokeWidth="4.5" strokeLinecap="round" fill="none">
      <path d="M84 26 Q76 12 66 4 M74 14 L62 16 M79 19 L72 8" /><path d="M116 26 Q124 12 134 4 M126 14 L138 16 M121 19 L128 8" />
    </g>
    <ellipse cx="68" cy="36" rx="10" ry="5" fill="#9a6232" transform="rotate(-25 68 36)" /><ellipse cx="132" cy="36" rx="10" ry="5" fill="#9a6232" transform="rotate(25 132 36)" />
    <ellipse cx="100" cy="50" rx="27" ry="28" fill="#b07440" />
    <ellipse cx="100" cy="64" rx="18" ry="13" fill="#e8c49a" />
    <Eyes mood={m} y={46} />
    <circle cx="100" cy="58" r="7.5" fill="#ff2f45" /><circle cx="97" cy="55.5" r="2.2" fill="#ffb3bd" />
    <Mouth mood={m} y={70} />
    {m === 'wide' && <Sweat />}{m === 'snore' && <Bubble x={106} y={62} />}
    {/* bufanda */}
    <path d="M76 76 Q100 86 124 76 L124 84 Q100 94 76 84Z" fill="#2f9a63" />
  </g>,
  elfo: (m) => <g>
    <path d="M70 50 L54 36 L72 44Z M130 50 L146 36 L128 44Z" fill={SKIN} stroke={SKIN_D} />
    <Face mood={m} />
    <g fill="#c96a2b"><circle cx="90" cy="58" r="1" /><circle cx="86" cy="60" r="1" /><circle cx="110" cy="58" r="1" /><circle cx="114" cy="60" r="1" /></g>
    <path d="M74 30 Q78 24 86 26 Q80 34 76 40Z M126 30 Q122 24 114 26 Q120 34 124 40Z" fill="#e07a2e" />
    <path d="M70 32 Q90 -4 132 6 Q118 16 128 32Z" fill="#2f9a63" />
    <rect x="68" y="27" width="64" height="9" rx="4.5" fill="#d6283b" />
    <circle cx="133" cy="7" r="5" fill="#f4c430" stroke="#b8902a" />
  </g>,
  muneco: (m) => <g>
    <circle cx="100" cy="52" r="29" fill="#f6f9ff" stroke="#cfdbe8" strokeWidth="2" />
    {m === 'sleep' || m === 'snore' || m === 'hurt' ? <Eyes mood={m} y={46} /> : <g fill="#1c1c24"><circle cx="89" cy="46" r={m === 'wide' ? 5 : 3.6} /><circle cx="111" cy="46" r={m === 'wide' ? 5 : 3.6} /></g>}
    <path d="M100 52 L124 57 L100 59Z" fill="#ff8a1f" />
    {m === 'wide' || m === 'snore' ? <ellipse cx="100" cy="68" rx="6" ry="5" fill="#1c1c24" /> : <g fill="#1c1c24">{[-10, -5, 0, 5, 10].map((d, i) => <circle key={i} cx={100 + d} cy={67 + Math.abs(d) * -0.25 + (m === 'sleep' ? 0 : 1)} r="1.8" />)}</g>}
    <Cheeks y={58} o={0.35} />
    {m === 'wide' && <g><Sweat x={128} y={36} /><Sweat x={72} y={40} /></g>}
    <rect x="76" y="20" width="48" height="8" rx="3" fill="#1c1c24" /><rect x="84" y="-6" width="32" height="28" rx="3" fill="#1c1c24" /><rect x="84" y="13" width="32" height="5" fill="#d6283b" />
  </g>,
  antonio: (m) => <g>
    <rect x="84" y="70" width="32" height="14" fill={SKIN_D} />
    <Ears /><Face mood={m} />
    <path d="M86 61 q14 6 28 0" stroke={SKIN_D} strokeWidth="1.4" fill="none" opacity=".6" />
    {/* casco de bombero */}
    <path d="M66 38 Q66 10 100 9 Q134 10 134 38Z" fill="#f2c230" stroke="#c49a16" strokeWidth="1.5" />
    <path d="M60 38 H140 Q142 44 134 44 H66 Q58 44 60 38Z" fill="#e0ad1c" />
    <path d="M100 11 V38" stroke="#c49a16" strokeWidth="3" />
    <path d="M90 18 h20 l-3 14 h-14z" fill="#d6283b" stroke="#fff" strokeWidth="1.2" /><text x="100" y="29" fontSize="8" fontWeight="900" fill="#fff" textAnchor="middle" fontFamily="sans-serif">21</text>
  </g>,
  pablo: (m) => <g>
    <Ears /><Face mood={m} />
    <path d="M78 62 Q80 80 100 82 Q120 80 122 62 Q114 72 100 72 Q86 72 78 62Z" fill="#6b4a2e" opacity=".35" />
    <path d="M70 46 Q62 18 96 16 Q130 14 132 42 Q128 38 124 40 Q122 30 110 30 Q112 36 104 34 Q98 26 90 32 Q86 28 80 34 Q74 36 74 48Z" fill="#5a3a22" />
    {m === 'awake' && <g><rect x="108" y="64" width="20" height="4" rx="1" fill="#fff" transform="rotate(-12 108 64)" /><rect x="125" y="60" width="4" height="4" fill="#ff7a2a" transform="rotate(-12 125 60)" /><path d="M132 56 q4 -6 0 -12 q-4 -6 2 -12" stroke="#cfd6de" strokeWidth="2" fill="none" opacity=".8" /></g>}
  </g>,
  michel: (m) => <g>
    <Ears /><Face mood={m} />
    <path d="M70 46 Q66 16 96 16 Q128 14 132 40 Q130 46 128 44 Q122 28 106 30 Q98 36 84 32 Q76 34 74 48Z" fill="#2e1b10" />
    <path d="M100 62 C95 59 88 59 83 63 C79 66 74 66 72 62 C70 58 73 55 76 57 C75 60 78 61 81 59 C87 55 95 56 100 59 C105 56 113 55 119 59 C122 61 125 60 124 57 C127 55 130 58 128 62 C126 66 121 66 117 63 C112 59 105 59 100 62Z" fill="#24140a" />
  </g>,
  mario: (m) => <g>
    <Ears /><Face mood={m} />
    <path d="M72 40 Q72 30 100 30 Q128 30 128 40Z" fill="#4a3220" />
    {/* gorra de plato del ejército */}
    <ellipse cx="100" cy="24" rx="36" ry="12" fill="#3f5a2a" />
    <path d="M70 26 Q70 34 100 34 Q130 34 130 26 L130 32 Q130 40 100 40 Q70 40 70 32Z" fill="#2f451f" />
    <path d="M78 38 Q100 48 122 38 L118 34 Q100 40 82 34Z" fill="#1d1d1d" />
    <rect x="78" y="31" width="44" height="3" fill="#f4c430" />
    <circle cx="100" cy="22" r="6" fill="#f4c430" stroke="#b8902a" />
    <rect x="114" y="18" width="10" height="2.4" fill="#c60b1e" /><rect x="114" y="20.4" width="10" height="2.4" fill="#ffc400" /><rect x="114" y="22.8" width="10" height="2.4" fill="#c60b1e" />
  </g>,
  alvarito: (m) => <g>
    <Ears /><Face mood={m} />
    {/* costal de costalero */}
    <path d="M68 46 Q64 14 100 12 Q136 14 132 46 Q128 30 100 28 Q72 30 68 46Z" fill="#f3ead6" stroke="#d6c8a6" strokeWidth="1.5" />
    <path d="M70 34 Q100 24 130 34" stroke="#d6c8a6" strokeWidth="2" fill="none" />
    <path d="M128 36 Q146 50 140 84 L130 82 Q134 56 124 42Z" fill="#f3ead6" stroke="#d6c8a6" strokeWidth="1.5" />
    <path d="M74 32 Q100 22 126 32" stroke="#6b1f5a" strokeWidth="3" fill="none" />
  </g>,
  miguel: (m) => <g>
    <Ears /><Face mood={m} />
    <path d="M70 44 Q66 16 98 16 Q130 16 130 42 Q126 30 114 28 Q106 34 96 30 Q84 34 78 30 Q72 34 72 46Z" fill="#3a2416" />
    <g fill="none" stroke="#1d1d24" strokeWidth="2.4"><circle cx="89" cy="50" r="8" /><circle cx="111" cy="50" r="8" /><path d="M97 50 h6 M81 48 l-10 -3 M119 48 l10 -3" /></g>
    <path d="M80 64 Q84 80 100 82 Q116 80 120 64 Q112 74 100 74 Q88 74 80 64Z" fill="#3a2416" opacity=".3" />
  </g>,
  esther: (m) => <g>
    <circle cx="100" cy="16" r="11" fill="#c99a5b" />
    <path d="M70 52 Q66 20 100 20 Q134 20 130 52 Q126 36 114 34 Q100 40 86 34 Q74 38 70 52Z" fill="#c99a5b" />
    <Face mood={m} />
    <path d="M71 50 Q68 28 82 26 Q76 36 76 52Z M129 50 Q132 28 118 26 Q124 36 124 52Z" fill="#c99a5b" />
    {/* antifaz de dormir en la frente (jet lag) y gorrito de azafata */}
    <path d="M76 32 Q88 26 100 32 Q112 26 124 32 Q124 40 112 40 Q100 36 88 40 Q76 40 76 32Z" fill="#ff8fb5" stroke="#e0628f" strokeWidth="1" />
    <path d="M86 24 Q100 10 118 16 L118 22 Q100 18 86 26Z" fill="#20366e" /><rect x="104" y="15" width="7" height="3" fill="#f4c430" />
  </g>,
  claudia: (m) => <g>
    <path d="M70 52 Q64 18 100 16 Q136 18 130 52 Q134 82 122 86 L78 86 Q66 82 70 52Z" fill="#6b3d22" />
    <Face mood={m === 'awake' ? 'laugh' : m} />
    <path d="M72 46 Q74 22 100 22 Q126 22 128 46 Q120 34 108 32 Q100 40 88 34 Q78 38 72 46Z" fill="#6b3d22" />
    <rect x="118" y="62" width="18" height="22" rx="2" fill="#2f6fb0" transform="rotate(14 118 62)" /><text x="126" y="76" fontSize="6" fill="#fff" fontWeight="900" textAnchor="middle" fontFamily="sans-serif" transform="rotate(14 126 76)">TEMA</text>
  </g>,
  cunao: (m) => <g>
    <Ears /><Face mood={m} />
    <path d="M72 40 Q76 30 84 34 Q96 22 124 30 Q130 36 128 44 Q120 32 104 32 Q92 30 80 38Z" fill="#5c4030" />
    {/* corona del roscón */}
    <path d="M78 28 L78 10 L88 20 L100 6 L112 20 L122 10 L122 28Z" fill="#f4c430" stroke="#c49a16" strokeWidth="1.5" />
    <circle cx="100" cy="20" r="2.4" fill="#d6283b" /><circle cx="86" cy="23" r="2" fill="#2f9a63" /><circle cx="114" cy="23" r="2" fill="#2f6fb0" />
  </g>,
}

const BLANKETS = { santa: '#d6283b', reno: '#8b5a2b', elfo: '#2f9a63', muneco: '#7fb8e6', antonio: '#d6283b', pablo: '#7a8a9a', michel: '#8a3b3b', mario: '#4f6b34', alvarito: '#6b1f5a', miguel: '#2f6fb0', esther: '#20366e', claudia: '#ff8fb5', cunao: '#c28a2c' }

function PatientSvg({ k, mood }) {
  const blanket = BLANKETS[k] || '#5a8fb8'
  const head = HEADS[k] || HEADS.cunao
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="200" height="180" viewBox="0 -20 200 180">
      {/* camilla */}
      <ellipse cx="100" cy="156" rx="86" ry="6" fill="#000" opacity=".25" />
      <g stroke="#9aa6b4" strokeWidth="5" strokeLinecap="round"><path d="M34 118 V146 M166 118 V146" /><path d="M34 140 H166" strokeWidth="3" /></g>
      <g fill="#3c4652"><circle cx="34" cy="149" r="6" /><circle cx="166" cy="149" r="6" /></g>
      <rect x="12" y="84" width="176" height="40" rx="10" fill="#e9eef4" stroke="#b8c4d2" strokeWidth="2" />
      <rect x="10" y="112" width="180" height="10" rx="5" fill="#9aa6b4" />
      {/* almohada */}
      <ellipse cx="100" cy="70" rx="52" ry="20" fill="#fff" stroke="#d5dde8" strokeWidth="2" />
      {/* cabeza */}
      <g transform="translate(100 60) scale(1.3) translate(-100 -50)">{head(mood)}</g>
      {/* manta con dibujitos */}
      <path d="M18 96 Q100 82 182 96 L184 118 Q100 126 16 118Z" fill={blanket} />
      <path d="M18 96 Q100 82 182 96 L182 104 Q100 92 18 104Z" fill="#fff" opacity=".9" />
      <g fill="#fff" opacity=".55">{[40, 70, 100, 130, 160].map((x, i) => <path key={i} d={`M${x} ${110 - (i % 2) * 3} l2 4 l4 1 l-3 3 l1 4 l-4 -2 l-4 2 l1 -4 l-3 -3 l4 -1z`} />)}</g>
      {/* manos encima de la manta */}
      <ellipse cx="78" cy="101" rx="7" ry="5" fill={k === 'reno' ? '#b07440' : k === 'muneco' ? '#7a4a22' : SKIN} /><ellipse cx="122" cy="101" rx="7" ry="5" fill={k === 'reno' ? '#b07440' : k === 'muneco' ? '#7a4a22' : SKIN} />
      {/* pulsera de hospital */}
      <rect x="116" y="98" width="12" height="3.5" rx="1.5" fill="#fff" stroke="#9aa6b4" strokeWidth=".8" />
    </svg>
  )
}

// ---------- Andrea ----------
function AndreaSvg({ mood }) {
  const eyes = mood === 'happy'
    ? <g stroke={INK} strokeWidth="3" fill="none" strokeLinecap="round"><path d="M41 54 q6 -6 12 0" /><path d="M67 54 q6 -6 12 0" /></g>
    : mood === 'oops'
      ? <g><circle cx="47" cy="54" r="6" fill="#fff" stroke={INK} strokeWidth="1.6" /><circle cx="73" cy="54" r="6" fill="#fff" stroke={INK} strokeWidth="1.6" /><circle cx="47" cy="55" r="2.6" fill={INK} /><circle cx="73" cy="55" r="2.6" fill={INK} /></g>
      : <g><ellipse cx="47" cy="54" rx="4" ry="5" fill={INK} /><ellipse cx="73" cy="54" rx="4" ry="5" fill={INK} /><circle cx="48.5" cy="52.2" r="1.5" fill="#fff" /><circle cx="74.5" cy="52.2" r="1.5" fill="#fff" />
          <path d="M41 48 l-3 -3 M43 47 l-1.5 -3.5 M79 48 l3 -3 M77 47 l1.5 -3.5" stroke={INK} strokeWidth="1.5" strokeLinecap="round" /></g>
  const mouth = mood === 'oops' ? <ellipse cx="60" cy="70" rx="4.5" ry="5" fill="#a3283a" />
    : mood === 'angry' ? <path d="M54 71 q6 -5 12 0" stroke="#a3283a" strokeWidth="2.6" fill="none" strokeLinecap="round" />
    : <path d="M53 67 q7 8 14 0z" fill="#c8455a" />
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="120" height="180" viewBox="0 0 120 180">
      <ellipse cx="60" cy="176" rx="34" ry="4" fill="#000" opacity=".25" />
      {/* coleta */}
      <path d="M86 44 Q112 52 104 92 Q100 104 92 96 Q100 70 84 56Z" fill="#2e1d14" />
      {/* piernas y zuecos */}
      <rect x="42" y="136" width="15" height="34" rx="5" fill="#2a8f86" /><rect x="63" y="136" width="15" height="34" rx="5" fill="#2a8f86" />
      <ellipse cx="49" cy="172" rx="11" ry="5" fill="#ff6fa3" /><ellipse cx="71" cy="172" rx="11" ry="5" fill="#ff6fa3" />
      {/* pijama de quirófano */}
      <path d="M30 98 Q32 86 60 84 Q88 86 90 98 L94 142 H26Z" fill="#35b0a3" />
      <path d="M50 86 L60 100 L70 86" fill="none" stroke="#1f7f75" strokeWidth="2.5" />
      <rect x="66" y="112" width="16" height="12" rx="2" fill="#2a9a8e" />
      <rect x="69" y="108" width="2" height="8" fill="#2a6fd6" /><rect x="74" y="108" width="2" height="8" fill="#d6283b" />
      {/* tarjeta */}
      <rect x="36" y="108" width="20" height="13" rx="2" fill="#fff" /><text x="46" y="117" fontSize="5.4" fontWeight="900" fill="#1f7f75" textAnchor="middle" fontFamily="sans-serif">ANESTE</text>
      {/* fonendo */}
      <path d="M44 88 Q40 112 54 116 Q66 116 70 104" stroke="#2b2b35" strokeWidth="2.4" fill="none" />
      <circle cx="70" cy="102" r="4" fill="#c8ccd6" stroke="#2b2b35" strokeWidth="1.5" />
      {/* brazo izquierdo */}
      <path d="M32 98 Q20 118 28 132" stroke="#35b0a3" strokeWidth="11" fill="none" strokeLinecap="round" />
      <circle cx="29" cy="134" r="6" fill={SKIN} />
      {/* brazo derecho con jeringa */}
      <path d="M88 98 Q102 108 104 120" stroke="#35b0a3" strokeWidth="11" fill="none" strokeLinecap="round" />
      <g transform="translate(104 122) rotate(-35)">
        <rect x="-4" y="-34" width="8" height="30" rx="2" fill="#e8f6ff" stroke="#6aa9d0" strokeWidth="1.4" />
        <rect x="-3" y="-20" width="6" height="15" fill="#ffe066" opacity=".85" />
        <rect x="-7" y="-36" width="14" height="3" rx="1" fill="#6aa9d0" /><rect x="-1.5" y="-46" width="3" height="10" fill="#6aa9d0" /><rect x="-5" y="-48" width="10" height="3" rx="1" fill="#6aa9d0" />
        <path d="M0 -4 V10" stroke="#8a94a2" strokeWidth="1.4" />
      </g>
      <circle cx="104" cy="122" r="6" fill={SKIN} />
      {/* cabeza */}
      <ellipse cx="60" cy="52" rx="34" ry="32" fill={SKIN} />
      <ellipse cx="27" cy="56" rx="5" ry="7" fill={SKIN_D} /><ellipse cx="93" cy="56" rx="5" ry="7" fill={SKIN_D} />
      {/* flequillo */}
      <path d="M28 50 Q28 30 60 28 Q92 30 92 50 Q84 40 72 38 Q64 46 52 40 Q40 44 28 50Z" fill="#2e1d14" />
      {/* gorro de quirófano navideño */}
      <path d="M24 44 Q22 10 60 8 Q98 10 96 44 Q86 32 60 32 Q34 32 24 44Z" fill="#3fa7d6" stroke="#2a83ad" strokeWidth="1.5" />
      <g fill="#fff" opacity=".9">{[[38, 22], [54, 15], [72, 17], [86, 28], [46, 30], [64, 26], [30, 34]].map(([x, y], i) => <path key={i} d={`M${x} ${y - 3.5} V${y + 3.5} M${x - 3} ${y - 2} L${x + 3} ${y + 2} M${x + 3} ${y - 2} L${x - 3} ${y + 2}`} stroke="#fff" strokeWidth="1.3" />)}</g>
      <path d="M94 34 q10 2 12 10 M94 36 q6 8 4 16" stroke="#2a83ad" strokeWidth="3" fill="none" strokeLinecap="round" />
      <g transform="translate(36 18)"><path d="M0 0 q-6 -6 -10 0 q4 4 10 0z M0 0 q6 -6 10 0 q-4 4 -10 0z" fill="#2f9a63" /><circle cx="0" cy="2" r="2.6" fill="#d6283b" /></g>
      {eyes}
      {mood === 'angry' && <path d="M40 45 l12 4 M80 45 l-12 4" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />}
      <ellipse cx="38" cy="64" rx="6" ry="3.4" fill="#f58a9a" opacity=".5" /><ellipse cx="82" cy="64" rx="6" ry="3.4" fill="#f58a9a" opacity=".5" />
      {mouth}
      {/* mascarilla bajada */}
      <path d="M40 80 Q60 92 80 80 L78 88 Q60 98 42 88Z" fill="#a9d8ff" stroke="#7ab8e6" strokeWidth="1" />
      <path d="M40 80 L28 66 M80 80 L92 66" stroke="#7ab8e6" strokeWidth="1.2" />
    </svg>
  )
}

// ---------- fondo: quirófano de noche en Barcelona ----------
function BackdropSvg() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300" preserveAspectRatio="xMidYMax slice">
      <defs>
        <linearGradient id="w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#123a42" /><stop offset="1" stopColor="#2a6b6f" /></linearGradient>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0b1433" /><stop offset="1" stopColor="#3a3a7a" /></linearGradient>
        <radialGradient id="cone" cx=".5" cy="0" r="1"><stop offset="0" stopColor="#fff6c8" stopOpacity=".55" /><stop offset="1" stopColor="#fff6c8" stopOpacity="0" /></radialGradient>
        <pattern id="tiles" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M24 0 H0 V24" fill="none" stroke="#ffffff" strokeOpacity=".06" strokeWidth="1.2" /></pattern>
      </defs>
      <rect width="400" height="300" fill="url(#w)" />
      <rect width="400" height="236" fill="url(#tiles)" />
      {/* ventana con la Sagrada Família */}
      <g transform="translate(36 64) scale(1.2)">
        <rect x="-6" y="-6" width="132" height="98" rx="6" fill="#0f2a30" />
        <rect width="120" height="86" rx="3" fill="url(#sky)" />
        <circle cx="98" cy="18" r="9" fill="#fff6d0" />
        {[[12, 12], [30, 24], [60, 8], [78, 30], [108, 40], [46, 34]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="1.1" fill="#fff" />)}
        <g fill="#141a33">
          {[[22, 44], [32, 30], [42, 22], [52, 14], [62, 8], [72, 16], [82, 26], [92, 38]].map(([x, top], i) => <path key={i} d={`M${x - 4} 86 V${top + 10} Q${x} ${top - 4} ${x + 4} ${top + 10} V86Z`} />)}
          <path d="M14 86 V62 H100 V86Z" />
          {[[32, 30], [52, 14], [72, 16]].map(([x, t], i) => <circle key={i} cx={x} cy={t + 1} r="2.4" fill="#f4c430" />)}
        </g>
        {/* la grúa de siempre */}
        <g stroke="#e0a43a" strokeWidth="1.6"><path d="M104 86 V20 M88 22 H118 M104 22 L96 30 M104 22 L112 30" /><path d="M116 22 V36" strokeWidth="1" /></g>
        <path d="M60 0 V86 M0 43 H120" stroke="#0f2a30" strokeWidth="4" />
      </g>
      {/* guirnalda */}
      <path d="M0 18 Q100 46 200 22 T400 20" stroke="#2f7a3a" strokeWidth="6" fill="none" />
      {[20, 60, 100, 140, 180, 220, 260, 300, 340, 380].map((x, i) => <circle key={i} cx={x} cy={i % 2 ? 30 : 26} r="4.5" fill={['#ff5a6e', '#ffe066', '#7fd3ff', '#7dffb0'][i % 4]} />)}
      {/* lámpara de quirófano */}
      <path d="M262 0 V30" stroke="#8aa0ae" strokeWidth="5" />
      <path d="M216 66 L308 66 L396 300 L176 300Z" fill="url(#cone)" />
      <ellipse cx="262" cy="56" rx="54" ry="16" fill="#b9c8d4" stroke="#8aa0ae" strokeWidth="3" />
      {[-30, -10, 10, 30].map((d) => <circle key={d} cx={262 + d} cy="58" r="7" fill="#fffbe0" />)}
      {/* gotero */}
      <g stroke="#9aa6b4" strokeWidth="3"><path d="M372 90 V236 M360 90 H384" /></g>
      <rect x="364" y="92" width="16" height="26" rx="4" fill="#d8f0ff" stroke="#9aa6b4" />
      <rect x="366" y="102" width="12" height="14" rx="2" fill="#ffe066" opacity=".7" />
      {/* arbolito */}
      <g transform="translate(26 236)"><path d="M0 0 L16 -46 L32 0Z" fill="#2f7a3a" /><path d="M4 -16 L16 -54 L28 -16Z" fill="#3a9a4a" /><path d="M16 -60 l3 6 h6 l-5 4 l2 6 l-6 -4 l-6 4 l2 -6 l-5 -4 h6z" fill="#ffe066" /><circle cx="10" cy="-10" r="2.5" fill="#ff5a6e" /><circle cx="22" cy="-24" r="2.5" fill="#7fd3ff" /></g>
      {/* suelo */}
      <rect y="236" width="400" height="64" fill="#1c3f4a" />
      <path d="M0 236 H400" stroke="#4d8f96" strokeWidth="3" />
      <g stroke="#ffffff" strokeOpacity=".05">{[40, 100, 160, 220, 280, 340].map((x) => <path key={x} d={`M${x} 236 L${x - 60} 300`} />)}</g>
    </svg>
  )
}

const cache = new Map()
function uri(key, el) {
  let u = cache.get(key)
  if (!u) { u = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(renderToStaticMarkup(el))}`; cache.set(key, u) }
  return u
}

export const patientSrc = (k, mood) => uri(`p-${k}-${mood}`, <PatientSvg k={k} mood={mood} />)
export const andreaSrc = (mood) => uri(`a-${mood}`, <AndreaSvg mood={mood} />)
export const backdropSrc = () => uri('bd', <BackdropSvg />)
