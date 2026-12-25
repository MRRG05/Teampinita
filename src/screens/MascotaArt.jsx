// El cuarto de la mascota y la calle por la que pasea. orden: de 0 (leonera) a 100
const INK = '#33211a', O = { stroke: INK, strokeWidth: 3, strokeLinejoin: 'round', strokeLinecap: 'round' }, T = { ...O, fill: 'none' }

// Trastos por el suelo: dónde caen (en % del cuarto) y su dibujo, en 60×60
export const TRASTOS = [
  { x: 13, y: 84, d: <><path d="M14 20 L40 10 L50 42 L24 52Z" fill="#7de04a" {...O} /><path d="M17 30 L43 20 M21 43 L47 33" {...T} /><path d="M27 34 l8 -12 l0 9 l6 -2 l-9 13 l1 -9z" fill={INK} /></> },
  { x: 86, y: 90, d: <><path d="M18 8 H36 V32 Q52 36 52 46 Q50 54 40 52 L20 48 Q14 46 16 38Z" fill="#ff7f9f" {...O} /><path d="M18 16 H36" {...T} stroke="#fff" /></> },
  { x: 76, y: 78, d: <><circle cx="30" cy="34" r="18" fill="#d6283b" {...O} /><path d="M24 12 h12 v6 h-12z" fill="#f4b81f" {...O} /><path d="M20 26 l8 8 l-6 6 l10 8" {...T} /></> },
  { x: 24, y: 94, d: <><path d="M12 22 L26 10 L46 14 L52 34 L38 50 L16 44Z" fill="#fff" {...O} /><path d="M22 22 l10 6 l12 -4 M20 34 l14 2" {...T} strokeWidth="2" /></> },
  { x: 93, y: 74, d: <><path d="M10 40 Q30 58 52 34 L48 26 Q30 42 14 30Z" fill="#ffd43b" {...O} /><path d="M24 40 Q16 52 8 50 M34 42 Q38 54 48 54" {...T} stroke="#ffd43b" strokeWidth="9" /><path d="M24 40 Q16 52 8 50 M34 42 Q38 54 48 54" {...T} strokeWidth="1.500" /></> },
  { x: 6, y: 74, d: <><path d="M12 30 Q30 14 50 30 L46 50 Q30 56 16 50Z" fill="#8a5bd0" {...O} /><path d="M22 28 q8 12 18 2" {...T} /></> },
]
export const cuantos = (orden) => Math.max(0, Math.min(TRASTOS.length, Math.round((88 - orden) / 13)))
export const Trasto = ({ i }) => <svg viewBox="0 0 60 60" aria-hidden="true">{TRASTOS[i].d}</svg>

export function Cuarto({ orden, noche }) {
  const mal = orden < 35, fatal = orden < 18
  return (
    <svg className="mc-fondo" viewBox="0 0 400 360" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <rect x="-200" width="800" height="262" fill={noche ? '#3b2a45' : '#c98a55'} />
      {Array.from({ length: 17 }, (_, i) => <path key={i} d={`M${-190 + i * 50} 0 V262`} stroke={noche ? '#2c1e36' : '#a96c3c'} strokeWidth="3" />)}
      <rect x="-200" y="254" width="800" height="110" fill={noche ? '#241a30' : '#7a4a2b'} /><path d="M-200 254 H600" {...T} />
      <path d="M-200 288 H600 M-200 324 H600" stroke={noche ? '#1b1324' : '#64391f'} strokeWidth="3" />
      {/* ventana con nieve */}
      <g><rect x="22" y="52" width="92" height="94" rx="6" fill={noche ? '#16224a' : '#a9d8f5'} {...O} strokeWidth="4" />{noche ? <circle cx="88" cy="78" r="11" fill="#ffefb5" /> : <circle cx="88" cy="76" r="12" fill="#ffd45a" />}
        <path d="M24 128 Q46 112 68 126 Q92 114 112 130 V144 H24Z" fill="#fff" /><g className="mc-nieve" fill="#fff"><circle cx="40" cy="66" r="2.500" /><circle cx="60" cy="84" r="2" /><circle cx="78" cy="100" r="2.500" /><circle cx="98" cy="94" r="2" /><circle cx="50" cy="104" r="2" /></g>
        <path d="M68 52 V146 M22 98 H114" {...T} strokeWidth="4" /><path d="M14 146 H122 V157 H14Z" fill="#f7ead2" {...O} /></g>
      {/* guirnalda, que cuelga si el cuarto está fatal */}
      <path d={mal ? 'M-40 20 Q60 60 140 22 Q180 6 196 150' : 'M-40 20 Q60 60 140 22 Q240 60 330 20 Q400 44 470 14'} fill="none" stroke="#2f9a63" strokeWidth="9" strokeDasharray="7 3" />
      {(mal ? [[10, 34], [62, 41], [112, 32], [176, 46], [192, 110]] : [[10, 34], [62, 41], [112, 32], [180, 36], [238, 41], [296, 33], [360, 31]]).map(([x, y], i) => <circle key={x} cx={x} cy={y + 6} r="6.500" fill={['#ff5a4d', '#ffc93c', '#58b7ff'][i % 3]} stroke={INK} strokeWidth="2" />)}
      {/* balda del botín */}
      <path d="M278 140 H392 V150 H278Z" fill="#f0c98e" {...O} /><path d="M292 150 v12 M378 150 v12" {...T} />
      {/* cama de paja */}
      <g><path d="M262 214 H398 V268 H262Z" fill="#8b5a33" {...O} /><path d="M258 206 H274 V280 H258Z M388 206 H404 V280 H388Z" fill="#a9713f" {...O} />
        <path d={mal ? 'M270 220 Q282 194 300 212 Q316 190 334 210 Q352 198 362 214 Q380 200 392 222 L384 236 L372 228 L356 240 L338 226 L316 238 L298 226 L282 236Z' : 'M270 222 Q282 202 300 208 Q330 200 362 208 Q384 204 392 222 V230 H270Z'} fill="#f2c14e" {...O} />
        <path d={fatal ? 'M250 262 Q268 236 304 252 Q330 262 326 290 Q290 300 262 288Z' : mal ? 'M300 232 Q340 220 392 236 L396 276 Q350 262 306 282Z' : 'M322 214 H392 V262 H322Z'} fill="#c8354a" {...O} />{!mal && <path d="M322 230 H392 M322 246 H392 M344 214 V262 M368 214 V262" stroke="#8f1f33" strokeWidth="3" />}</g>
      {/* alfombra */}
      <ellipse cx="196" cy="318" rx="150" ry="28" fill="#1f6b5a" {...O} /><ellipse cx="196" cy="318" rx="124" ry="20" fill="none" stroke="#ffd45a" strokeWidth="4" strokeDasharray="10 8" />
      {fatal && <><path d="M150 60 l16 26 l-12 8 l18 30 M230 190 l14 10 l-6 14 l16 12" {...T} strokeWidth="3.500" /><g fill="#5a3a24" opacity=".5">{[[136, 206], [160, 190], [214, 172], [238, 150]].map(([x, y]) => <path key={x} d={`M${x} ${y}q-7 9 -2 15q5 0 5 -6q2 7 7 5q4 -7 -3 -14z`} />)}</g></>}
    </svg>
  )
}

// La calle: Sevilla en Navidad, que pasa por detrás
export function Calle({ noche }) {
  const cielo = noche ? '#1a2454' : '#8fd0f3'
  const tramo = (x) => (
    <g key={x} transform={`translate(${x} 0)`}>
      <g opacity=".9"><path d="M70 230 V96 H112 V230Z" fill="#d9a066" {...O} /><path d="M76 96 V70 H106 V96Z M82 70 V50 H100 V70Z" fill="#e6b57d" {...O} /><path d="M82 50 L91 30 L100 50Z" fill="#c98444" {...O} /><path d="M91 30 V18" {...T} /><path d="M80 112 h8 v18 h-8z M94 112 h8 v18 h-8z M80 146 h8 v18 h-8z M94 146 h8 v18 h-8z M80 180 h8 v18 h-8z M94 180 h8 v18 h-8z" fill="#8a5528" /></g>
      <path d="M140 240 V140 H236 V240Z" fill="#fff6e6" {...O} /><path d="M132 140 L188 108 L244 140Z" fill="#c4552f" {...O} /><path d="M156 160 h22 v30 h-22z M198 160 h22 v30 h-22z" fill={noche ? '#ffd45a' : '#6db4dd'} {...O} /><path d="M152 192 h30 M194 192 h30" {...T} strokeWidth="5" /><g fill="#ff5a6e">{[156, 166, 176, 200, 210, 220].map((q) => <circle key={q} cx={q} cy="189" r="4" />)}</g>
      <path d="M262 240 V160 H352 V240Z" fill="#f4c04e" {...O} /><path d="M256 160 H358 V148 H256Z" fill="#fff" {...O} /><path d="M286 240 V192 Q306 172 326 192 V240Z" fill="#1f6b45" {...O} />
      <path d="M392 240 Q388 180 398 126" fill="none" stroke="#7a4a2b" strokeWidth="12" /><g fill="#2f9a63" {...O} strokeWidth="2.500"><path d="M398 128 Q360 100 348 132 Q374 118 398 128Z M398 128 Q436 98 450 132 Q424 118 398 128Z M398 128 Q380 82 352 92 Q382 100 398 128Z M398 128 Q416 82 444 92 Q414 100 398 128Z" /></g><path d="M390 200 q8 6 14 0 M389 170 q8 6 14 0" stroke="#ff5a4d" strokeWidth="4" fill="none" />
      <path d="M0 74 Q60 100 120 72 Q200 110 300 74 Q390 104 480 74" fill="none" stroke="#24423a" strokeWidth="2.500" />{[30, 60, 92, 150, 190, 230, 270, 330, 370, 410, 450].map((q, i) => <circle key={q} cx={q} cy={i % 2 ? 91 : 88} r="6" fill={['#ff5a4d', '#ffc93c', '#5fd38d', '#58b7ff'][i % 4]} stroke={INK} strokeWidth="2" />)}
    </g>
  )
  return (
    <svg className="mc-fondo" viewBox="0 0 400 360" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <rect x="-200" y="-100" width="900" height="400" fill={cielo} />{noche ? <circle cx="330" cy="40" r="17" fill="#ffefb5" /> : <circle cx="330" cy="40" r="19" fill="#ffe27a" />}
      <g className="mc-calle">{[-480, 0, 480, 960].map(tramo)}</g>
      <rect x="-200" y="240" width="900" height="130" fill="#b9a48f" /><path d="M-200 240 H700" {...T} strokeWidth="4" /><g className="mc-suelo" stroke="#9a8570" strokeWidth="4" fill="none">{Array.from({ length: 16 }, (_, i) => <path key={i} d={`M${-300 + i * 80} 244 l-34 120`} />)}</g><path d="M-200 292 H700" stroke="#9a8570" strokeWidth="4" />
    </svg>
  )
}
export const Lata = () => <svg viewBox="0 0 60 80" aria-hidden="true"><path d="M10 14 Q30 6 50 14 L52 66 Q30 76 8 66Z" fill="#7de04a" {...O} /><path d="M10 14 Q30 22 50 14 M8 66 Q30 58 52 66" {...T} /><path d="M34 22 L18 44 H28 L24 60 L42 38 H31Z" fill={INK} /><path d="M26 11 h10" {...T} strokeWidth="4" /></svg>
