import { renderToStaticMarkup } from 'react-dom/server'

// Dibujos (SVG) para "Palabras de amor": Michel y Camille en chibi, sin fotos.
// Se pintan como <img> (data URI) para que el modo oscuro forzado de algunos móviles no los oscurezca.
// Michel: historiador con bigotazo estilo Camilo y pluma. Camille: francesa con boina y marinera
// (en Sevilla cambia la boina por un clavel y la marinera por lunares).

const SKIN = '#f3cba5', SKIN_D = '#e2ad85'

function MichelSvg({ mood, quill }) {
  const mouth = mood === 'bad' ? 'M44 70 Q50 66 56 70' : 'M43 68 Q50 75 57 68'
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100">
      {/* cuerpo: chaqueta de profe con coderas */}
      <path d="M18 100 Q20 80 50 78 Q80 80 82 100Z" fill="#7a5233" />
      <path d="M42 79 L50 92 L58 79Z" fill="#f4efe6" />
      <path d="M48 82 L50 94 L52 82Z" fill="#b3172e" />
      {/* cabeza */}
      <ellipse cx="50" cy="48" rx="30" ry="29" fill={SKIN} />
      <ellipse cx="21" cy="50" rx="5" ry="7" fill={SKIN_D} /><ellipse cx="79" cy="50" rx="5" ry="7" fill={SKIN_D} />
      {/* pelo moreno con flequillo */}
      <path d="M19 46 Q16 18 46 16 Q78 14 82 40 Q80 46 78 44 Q72 28 56 30 Q48 36 34 32 Q24 34 22 48Z" fill="#2e1b10" />
      {/* cejas y ojos */}
      <path d={mood === 'bad' ? 'M33 39 L44 42 M56 42 L67 39' : 'M33 41 Q38 37 44 40 M56 40 Q62 37 67 41'} stroke="#2e1b10" strokeWidth="3" strokeLinecap="round" fill="none" />
      <ellipse cx="39" cy="49" rx="3.6" ry="4.4" fill="#1d120b" /><ellipse cx="61" cy="49" rx="3.6" ry="4.4" fill="#1d120b" />
      <circle cx="40.3" cy="47.4" r="1.3" fill="#fff" /><circle cx="62.3" cy="47.4" r="1.3" fill="#fff" />
      <ellipse cx="31" cy="58" rx="5" ry="3" fill="#f59a9a" opacity=".45" /><ellipse cx="69" cy="58" rx="5" ry="3" fill="#f59a9a" opacity=".45" />
      <path d="M50 51 Q53 57 49 59" stroke={SKIN_D} strokeWidth="2" fill="none" strokeLinecap="round" />
      <path d={mouth} stroke="#7a2e1e" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      {/* el bigote (lo más importante) */}
      <path d="M50 60 C45 57 38 57 33 61 C29 64 24 64 22 60 C20 56 23 53 26 55 C25 58 28 59 31 57 C37 53 45 54 50 57 C55 54 63 53 69 57 C72 59 75 58 74 55 C77 53 80 56 78 60 C76 64 71 64 67 61 C62 57 55 57 50 60Z" fill="#24140a" />
      {quill && <g transform="translate(78 62) rotate(25)">
        <path d="M0 0 Q10 -22 4 -36 Q-6 -20 0 0Z" fill="#fffaf0" stroke="#c9b99a" strokeWidth="1" />
        <path d="M0 0 L3 -30" stroke="#c9b99a" strokeWidth="1" />
      </g>}
    </svg>
  )
}

function CamilleSvg({ mood, sevilla }) {
  const mouth = mood === 'bad' ? 'M45 68 Q50 64 55 68' : 'M44 65 Q50 72 56 65'
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100">
      {/* pelo largo por detrás */}
      <path d="M18 50 Q14 20 50 17 Q86 20 82 50 Q86 78 74 86 L26 86 Q14 78 18 50Z" fill="#7a4424" />
      {/* cuerpo: marinera o traje de lunares */}
      {sevilla
        ? <g><path d="M16 100 Q20 80 50 78 Q80 80 84 100Z" fill="#d81f3a" />
            {[[30, 90], [44, 86], [58, 90], [70, 94], [38, 97], [62, 98], [24, 98], [76, 99]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="2.4" fill="#fff" />)}</g>
        : <g><path d="M16 100 Q20 80 50 78 Q80 80 84 100Z" fill="#fff" />
            {[84, 90, 96].map(y => <path key={y} d={`M${y === 84 ? 26 : 19} ${y} H${y === 84 ? 74 : 81}`} stroke="#203a74" strokeWidth="3" />)}</g>}
      {/* cabeza */}
      <ellipse cx="50" cy="48" rx="28" ry="28" fill={SKIN} />
      {/* flequillo */}
      <path d="M22 46 Q22 22 50 21 Q78 22 78 46 Q72 36 62 33 Q56 40 46 34 Q40 40 30 36 Q26 40 22 46Z" fill="#7a4424" />
      {/* ojos con pestañas */}
      <ellipse cx="39" cy="50" rx="3.6" ry="4.6" fill="#1d120b" /><ellipse cx="61" cy="50" rx="3.6" ry="4.6" fill="#1d120b" />
      <circle cx="40.3" cy="48.3" r="1.3" fill="#fff" /><circle cx="62.3" cy="48.3" r="1.3" fill="#fff" />
      <path d="M34 46 L32 43 M36 45 L35 42 M66 46 L68 43 M64 45 L65 42" stroke="#1d120b" strokeWidth="1.5" strokeLinecap="round" />
      <ellipse cx="31" cy="58" rx="5.5" ry="3.2" fill="#f58a9a" opacity=".55" /><ellipse cx="69" cy="58" rx="5.5" ry="3.2" fill="#f58a9a" opacity=".55" />
      <path d={mouth} stroke="#c2304a" strokeWidth="2.6" fill="none" strokeLinecap="round" />
      {sevilla
        ? <g>{/* clavel rojo en el pelo */}
            <circle cx="74" cy="26" r="9" fill="#d81f3a" /><circle cx="70" cy="22" r="5" fill="#ef3b55" /><circle cx="78" cy="23" r="5" fill="#ef3b55" /><circle cx="75" cy="30" r="5" fill="#b5112a" />
            <path d="M66 32 Q62 36 64 40" stroke="#2f7a3a" strokeWidth="2" fill="none" /></g>
        : <g>{/* boina roja */}
            <ellipse cx="44" cy="22" rx="27" ry="10" fill="#c8102e" transform="rotate(-10 44 22)" />
            <path d="M44 12 L46 6" stroke="#8a0a1f" strokeWidth="3" strokeLinecap="round" /></g>}
    </svg>
  )
}

// Fondos de cada capítulo (van detrás del juego, decorativos)
function BackdropSvg({ ch }) {
  if (ch === 0) return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 700" preserveAspectRatio="xMidYMax slice">
      {/* estantería de libros del historiador */}
      {[0, 1, 2, 3].map(row => (
        <g key={row} transform={`translate(0 ${120 + row * 150})`}>
          <rect x="0" y="96" width="400" height="12" fill="#3a2212" />
          {Array.from({ length: 22 }, (_, i) => {
            const h = 60 + ((i * 37 + row * 11) % 34), w = 14 + ((i * 7 + row) % 8)
            const x = i * 19 + ((row * 13) % 9)
            const c = ['#6b1d1d', '#1f3f5b', '#3e5a2a', '#7a5a1d', '#4b2a55', '#8a3a1a'][(i + row * 2) % 6]
            return <g key={i}><rect x={x} y={96 - h} width={w} height={h} rx="2" fill={c} /><rect x={x + 2} y={96 - h + 10} width={w - 4} height="3" fill="#d9b75a" opacity=".6" /></g>
          })}
        </g>
      ))}
    </svg>
  )
  if (ch === 1) return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 700" preserveAspectRatio="xMidYMax slice">
      {Array.from({ length: 40 }, (_, i) => <circle key={i} cx={(i * 97) % 400} cy={(i * 53) % 380} r={(i % 3) * 0.6 + 0.6} fill="#fff" opacity=".7" />)}
      <circle cx="70" cy="90" r="26" fill="#fff6d8" opacity=".9" />
      {/* tejados de París */}
      <path d="M0 610 L0 540 L40 540 L50 520 L90 520 L100 545 L150 545 L150 515 L170 500 L190 515 L190 560 L240 560 L250 535 L300 535 L300 600 L400 600 L400 700 L0 700Z" fill="#141433" />
      {[[20, 560], [64, 545], [120, 570], [168, 530], [214, 580], [262, 556], [350, 620]].map(([x, y], i) => <rect key={i} x={x} y={y} width="9" height="12" fill="#ffd77a" opacity=".85" />)}
      {/* Torre Eiffel */}
      <g fill="#0b0b26" transform="translate(300 250)">
        <path d="M48 0 L52 0 L54 60 L66 160 L80 260 L96 360 L70 360 Q50 300 30 360 L4 360 L20 260 L34 160 L46 60Z" />
        <rect x="30" y="156" width="40" height="8" /><rect x="16" y="256" width="68" height="10" />
      </g>
      <path d="M0 700 L0 640 Q200 620 400 650 L400 700Z" fill="#1f2350" opacity=".8" />
    </svg>
  )
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 700" preserveAspectRatio="xMidYMax slice">
      <circle cx="300" cy="200" r="60" fill="#ffd36b" opacity=".75" />
      {/* Giralda */}
      <g fill="#7a2f3e" transform="translate(40 230)">
        <rect x="20" y="120" width="56" height="300" />
        <rect x="26" y="78" width="44" height="46" />
        <rect x="32" y="44" width="32" height="36" />
        <path d="M36 44 Q48 8 60 44Z" />
        <rect x="46" y="0" width="4" height="14" />
        {[150, 200, 250, 300].map(y => <rect key={y} x="40" y={y} width="16" height="22" rx="8" fill="#5a1e2c" />)}
      </g>
      {/* naranjos */}
      {[[170, 560], [260, 580], [350, 555]].map(([x, y], i) => (
        <g key={i}><rect x={x - 4} y={y} width="8" height="60" fill="#5a3a22" />
          <circle cx={x} cy={y - 8} r="34" fill="#2f6b35" />
          {[[-14, -18], [10, -24], [18, 0], [-6, 4], [-20, 2], [4, -6]].map(([dx, dy], j) => <circle key={j} cx={x + dx} cy={y - 8 + dy} r="4.5" fill="#ff9a1f" />)}
        </g>))}
      <path d="M0 700 L0 620 Q200 600 400 625 L400 700Z" fill="#3f6fa0" opacity=".85" />
      <path d="M0 650 Q100 640 200 652 T400 648" stroke="#9cc6ee" strokeWidth="3" fill="none" opacity=".6" />
    </svg>
  )
}

const cache = new Map()
function uri(key, el) {
  let u = cache.get(key)
  if (!u) { u = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(renderToStaticMarkup(el))}`; cache.set(key, u) }
  return u
}
export function Michel({ size = 64, mood = 'ok', quill = true }) {
  return <img className="amor-chibi" width={size} height={size} alt="" draggable={false} src={uri(`m-${mood}-${quill}`, <MichelSvg mood={mood} quill={quill} />)} />
}
export function Camille({ size = 64, mood = 'ok', sevilla = false }) {
  return <img className="amor-chibi" width={size} height={size} alt="" draggable={false} src={uri(`c-${mood}-${sevilla}`, <CamilleSvg mood={mood} sevilla={sevilla} />)} />
}
export function Backdrop({ ch }) {
  return <img className="amor-bd" alt="" draggable={false} src={uri(`bd-${ch}`, <BackdropSvg ch={ch} />)} />
}

// ===== Decoración =====
// Guirnalda de arriba: luces navideñas (biblioteca), luces cálidas (París) o farolillos de Feria (Sevilla)
function GarlandSvg({ ch }) {
  const xs = Array.from({ length: 11 }, (_, i) => 18 + i * 36.4)
  const yAt = (x) => 12 + 16 * Math.abs(Math.sin((x / 400) * Math.PI * 3))
  const wire = `M0 12 ${xs.map(x => `L${x} ${yAt(x)}`).join(' ')} L400 12`
  if (ch === 2) return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 70">
      <path d={wire} stroke="#3a2a20" strokeWidth="1.5" fill="none" />
      {xs.map((x, i) => {
        const y = yAt(x), c = ['#d81f3a', '#2f8a3a', '#ffffff', '#f2b632'][i % 4], dot = c === '#ffffff' ? '#d81f3a' : '#ffffff'
        return <g key={i}>
          <rect x={x - 3} y={y} width="6" height="4" fill="#3a2a20" />
          <ellipse cx={x} cy={y + 18} rx="11" ry="15" fill={c} />
          <path d={`M${x - 11} ${y + 18} Q${x} ${y + 26} ${x + 11} ${y + 18}`} stroke="rgba(0,0,0,.15)" fill="none" />
          {[[-5, 12], [4, 14], [-2, 22], [6, 24], [-7, 24]].map(([dx, dy], j) => <circle key={j} cx={x + dx} cy={y + dy} r="1.7" fill={dot} />)}
          <rect x={x - 3} y={y + 32} width="6" height="3" fill="#3a2a20" />
        </g>
      })}
    </svg>
  )
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 70">
      <path d={wire} stroke={ch === 0 ? '#1f5a32' : '#c9c2b0'} strokeWidth={ch === 0 ? 5 : 1.5} fill="none" strokeLinecap="round" />
      {ch === 0 && xs.map((x, i) => <g key={'h' + i}><ellipse cx={x + 9} cy={yAt(x + 9) - 2} rx="7" ry="3" fill="#2f7a3a" transform={`rotate(-25 ${x + 9} ${yAt(x + 9)})`} /><circle cx={x - 8} cy={yAt(x - 8) + 1} r="2.6" fill="#d81f3a" /></g>)}
      {xs.map((x, i) => {
        const y = yAt(x), c = ch === 0 ? ['#ff4d5e', '#ffd23f', '#5ee08a', '#5ab4ff'][i % 4] : ['#fff2c4', '#fff2c4', '#cfe0ff', '#ffd0d6'][i % 4]
        return <g key={i}>
          <circle cx={x} cy={y + 12} r="11" fill={c} opacity=".25" />
          <rect x={x - 2.5} y={y + 1} width="5" height="4" rx="1" fill="#555" />
          <ellipse cx={x} cy={y + 11} rx="4.2" ry="6.5" fill={c} />
          <ellipse cx={x - 1.3} cy={y + 9} rx="1.2" ry="2.2" fill="#fff" opacity=".7" />
        </g>
      })}
    </svg>
  )
}
function CandleSvg() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 70">
      <ellipse cx="20" cy="66" rx="17" ry="4" fill="#b08a3a" /><rect x="5" y="62" width="30" height="4" rx="2" fill="#d9b75a" />
      <rect x="12" y="26" width="16" height="37" rx="3" fill="#fff4dc" /><path d="M12 30 Q16 36 15 42 L12 42Z" fill="#f0e0bc" />
      <path d="M20 26 L20 20" stroke="#3a2a1a" strokeWidth="1.5" />
    </svg>
  )
}
function FlameSvg() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 30">
      <ellipse cx="10" cy="17" rx="10" ry="12" fill="#ffcf5a" opacity=".3" />
      <path d="M10 2 Q17 14 14 21 Q10 27 6 21 Q3 14 10 2Z" fill="#ffb02e" /><path d="M10 10 Q13 17 11.5 21 Q10 23 8.5 21 Q7 17 10 10Z" fill="#fff3b0" />
    </svg>
  )
}
function SealSvg() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60">
      <path d="M30 3 Q40 2 45 8 Q55 10 56 21 Q60 30 55 39 Q53 52 40 55 Q30 60 20 55 Q7 52 5 40 Q0 30 5 20 Q8 7 20 5 Q25 2 30 3Z" fill="#a3122a" />
      <circle cx="30" cy="30" r="18" fill="#c21d36" stroke="#7a0d1f" strokeWidth="2" />
      <path d="M30 41 C18 32 19 22 25 21 C28 20.5 30 23 30 25 C30 23 32 20.5 35 21 C41 22 42 32 30 41Z" fill="#7a0d1f" />
      <ellipse cx="22" cy="20" rx="5" ry="2.5" fill="#fff" opacity=".25" transform="rotate(-30 22 20)" />
    </svg>
  )
}

const PROPS = [
  ['candle', '📜', '🌍', '📚', '⏳', 'candle'],
  ['🥖', '🧀', '🍷', '🎄', '🥐', '☕'],
  ['🎸', '💃', '🍊', '🫒', '🍷', '🌹'],
]
const PART = [
  { g: '✦', n: 14, dir: 'up' }, { g: '❄', n: 18, dir: 'down' }, { g: '✿', n: 14, dir: 'down' },
]

export function Deco({ ch }) {
  const P = PART[ch]
  return (
    <div className={`amor-deco amor-deco${ch}`} aria-hidden="true">
      <img className="amor-garland" alt="" src={uri(`g-${ch}`, <GarlandSvg ch={ch} />)} />
      <div className={`amor-parts ${P.dir}`}>
        {Array.from({ length: P.n }, (_, i) => (
          <i key={i} style={{ '--x': `${(i * 37 + 11) % 100}%`, '--d': `${-((i * 1.7) % 9)}s`, '--t': `${7 + (i * 1.3) % 6}s`, '--s': `${0.6 + (i % 4) * 0.25}` }}>{i % 5 === 4 ? '♥' : P.g}</i>
        ))}
      </div>
    </div>
  )
}

export function Desk({ ch }) {
  return (
    <div className={`amor-desk amor-desk${ch}`} aria-hidden="true">
      <div className="amor-desk-items">
        {PROPS[ch].map((p, i) => p === 'candle'
          ? <span key={i} className="amor-candle"><img className="amor-flame" alt="" src={uri('flame', <FlameSvg />)} /><img alt="" src={uri('candle', <CandleSvg />)} /></span>
          : <span key={i} className="amor-prop" style={{ '--d': `${i * 0.35}s` }}>{p}</span>)}
      </div>
      <div className="amor-desk-top" />
    </div>
  )
}

export function Seal({ size = 44 }) {
  return <img className="amor-seal" width={size} height={size} alt="" src={uri('seal', <SealSvg />)} />
}
