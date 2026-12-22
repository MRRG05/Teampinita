// Dibujos de "Ayuda a las chicas a decorar el árbol": salón, abeto, estrella y las chorradas de los chicos.
import { renderToStaticMarkup } from 'react-dom/server'

const cache = {}
const uri = (k, el) => cache[k] || (cache[k] = 'data:image/svg+xml,' + encodeURIComponent(renderToStaticMarkup(el())))
const LINE = '#3b2018'

// ---------- salón ----------
function RoomSvg() {
  const books = ['#c8402f', '#2f6bd6', '#ffd23f', '#2f8a5c', '#8a4fd0', '#f08a24', '#e8518f']
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 390 520" preserveAspectRatio="xMidYMax slice">
      <defs>
        <linearGradient id="w" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#7a2432" /><stop offset="1" stopColor="#a83a3a" /></linearGradient>
        <linearGradient id="n" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#101a4a" /><stop offset=".7" stopColor="#4a4a9a" /><stop offset="1" stopColor="#c98ab0" /></linearGradient>
        <radialGradient id="f" cx=".5" cy=".5" r=".5"><stop offset="0" stopColor="#ffcf70" stopOpacity=".75" /><stop offset="1" stopColor="#ff8a3a" stopOpacity="0" /></radialGradient>
        <clipPath id="c"><path d="M18 326V150Q18 92 66 92Q114 92 114 150V326Z" /></clipPath>
      </defs>
      <rect width="390" height="450" fill="url(#w)" />
      {Array.from({ length: 14 }, (_, i) => <rect key={i} x={i * 30} width="13" height="450" fill="#fff" opacity=".045" />)}
      {Array.from({ length: 60 }, (_, i) => { const x = 22 + (i % 7) * 60 + (Math.floor(i / 7) % 2) * 30, y = 22 + Math.floor(i / 7) * 44; return <path key={i} d={`M${x} ${y - 7}q5 6 0 14q-5 -8 0 -14zM${x - 7} ${y}q7 -4 14 0q-7 5 -14 0z`} fill="#ffd9a0" opacity=".13" /> })}
      {/* zócalo */}
      <rect y="372" width="390" height="78" fill="#7a4526" /><rect y="368" width="390" height="8" rx="3" fill="#a8683a" />
      {Array.from({ length: 7 }, (_, i) => <rect key={i} x={8 + i * 56} y="386" width="44" height="50" rx="3" fill="#8f5530" stroke="#5e3219" strokeWidth="2" />)}
      {/* ventana con Sevilla de noche */}
      <path d="M12 332V150Q12 86 66 86Q120 86 120 150V332Z" fill="#5e3219" />
      <g clipPath="url(#c)">
        <rect x="10" y="80" width="110" height="260" fill="url(#n)" />
        <circle cx="90" cy="136" r="26" fill="#fff6d5" opacity=".25" /><circle cx="90" cy="136" r="14" fill="#fff6d5" />
        {[[30, 130], [44, 112], [60, 134], [36, 168], [72, 108], [58, 164], [100, 176]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="1.3" fill="#fff" />)}
        <g fill="#241a4e"><rect x="40" y="206" width="22" height="120" /><rect x="43" y="188" width="16" height="20" /><rect x="46" y="177" width="10" height="13" /><path d="M45 178l6 -10 6 10z" /><rect x="50" y="160" width="2" height="9" /><path d="M10 326v-52h14v-9h10v9h6v52zM62 326v-46h12v-12l9 -8 9 8v16h12v-9h16v51z" /></g>
        <g fill="#ffd77a">{[[45, 214], [54, 214], [45, 236], [54, 236], [45, 258], [54, 258], [46, 193], [53, 193], [16, 284], [28, 278], [70, 290], [81, 276], [96, 292], [108, 286], [20, 304], [86, 304]].map(([x, y], i) => <rect key={i} x={x} y={y} width="4" height="7" />)}</g>
        <path d="M10 326q26 -14 52 -6t60 -4v20H10z" fill="#e6ecff" />
      </g>
      <path d="M66 92V326M18 178H114M18 252H114" stroke="#8b5a34" strokeWidth="5" /><path d="M18 326V150Q18 92 66 92Q114 92 114 150V326Z" fill="none" stroke="#a8683a" strokeWidth="7" />
      <rect x="4" y="322" width="124" height="13" rx="4" fill="#a8683a" stroke={LINE} strokeWidth="2" /><path d="M6 322q14 -9 30 -4t34 -3 30 3 26 4z" fill="#fff" />
      <path d="M2 82Q36 86 28 190Q24 250 6 262L0 262V82ZM130 82Q98 86 106 190Q110 250 126 262L132 262V82Z" fill="#2f7a55" stroke={LINE} strokeWidth="2" /><path d="M12 90Q24 140 14 240M120 90Q110 140 118 240" stroke="#1f5a3c" strokeWidth="3" fill="none" /><rect x="-4" y="74" width="140" height="9" rx="4" fill="#d9a441" stroke={LINE} strokeWidth="2" />
      {/* balda */}
      <g stroke={LINE} strokeWidth="2">
        <rect x="282" y="288" width="112" height="9" rx="2" fill="#a8683a" />
        {books.map((c, i) => <rect key={i} x={288 + i * 9.4} y={248 + (i * 7) % 11} width="9" height={40 - (i * 7) % 11} rx="1.5" fill={c} />)}
        <rect x="358" y="262" width="11" height="26" rx="2" fill="#fffaf0" /><rect x="373" y="270" width="11" height="18" rx="2" fill="#fffaf0" />
      </g>
      <circle cx="363" cy="254" r="16" fill="url(#f)" /><path d="M363 247q5 7 0 12q-5 -5 0 -12z" fill="#ffb02e" /><circle cx="378" cy="262" r="14" fill="url(#f)" /><path d="M378 255q5 7 0 12q-5 -5 0 -12z" fill="#ffb02e" />
      {/* chimenea encendida */}
      <g stroke={LINE} strokeWidth="2.4">
        <rect x="282" y="342" width="120" height="112" fill="#b4574a" /><rect x="274" y="332" width="130" height="13" rx="3" fill="#e9d3b0" />
        <path d="M304 454V394Q304 370 341 370Q378 370 378 394V454Z" fill="#2a1420" />
      </g>
      {[[288, 352], [360, 352], [288, 376], [286, 400], [384, 380], [384, 404], [288, 426], [384, 430], [324, 352]].map(([x, y], i) => <rect key={i} x={x} y={y} width="20" height="9" rx="2" fill="#8f3f38" opacity=".7" />)}
      <circle cx="341" cy="430" r="58" fill="url(#f)" /><path d="M320 450Q316 426 332 410Q334 422 342 404Q354 422 352 430Q362 424 362 450Z" fill="#ff8a2b" /><path d="M329 450Q328 434 340 422Q350 434 353 450Z" fill="#ffe066" /><path d="M314 450l52 -6M316 444l50 7" stroke="#6b3a1e" strokeWidth="7" strokeLinecap="round" />
      {[['#d8263c', 292], ['#2f8a4e', 316], ['#d8263c', 356]].map(([c, x], i) => <g key={i} stroke={LINE} strokeWidth="1.8"><path d={`M${x} 346h13v18q8 2 8 7t-8 5q-12 0 -13 -9z`} fill={c} /><rect x={x - 2} y="342" width="17" height="8" rx="3" fill="#fff" /></g>)}
      {/* suelo y alfombra */}
      <rect y="450" width="390" height="70" fill="#b87842" />{[466, 484, 503].map((y, i) => <path key={i} d={`M0 ${y}H390`} stroke="#8a5530" strokeWidth="2" opacity=".6" />)}{[[60, 450], [180, 450], [300, 450], [110, 466], [240, 466], [40, 484], [200, 484], [340, 484]].map(([x, y], i) => <path key={i} d={`M${x} ${y}v17`} stroke="#8a5530" strokeWidth="2" opacity=".6" />)}
      <ellipse cx="195" cy="492" rx="172" ry="25" fill="#fff" opacity=".9" /><ellipse cx="195" cy="491" rx="166" ry="22" fill="#2f7a55" /><ellipse cx="195" cy="491" rx="146" ry="17" fill="none" stroke="#ffd98a" strokeWidth="3" strokeDasharray="8 7" /><ellipse cx="195" cy="491" rx="122" ry="13" fill="#c8303c" />
    </svg>
  )
}
export const roomSrc = () => uri('room', RoomSvg)

// ---------- el abeto (lienzo 100 × 120, las mismas alturas que TIERS) ----------
function TreeSvg({ tiers }) {
  // borde de cada piso con ramas en pico
  const edge = (t) => {
    const n = Math.round(t.half / 4.4) * 2, x0 = 50 - t.half, w = (t.half * 2) / n
    let d = `M50 ${t.top - 2} Q${50 + t.half * 0.42} ${t.top + (t.bot - t.top) * 0.55} ${50 + t.half + 1.5} ${t.bot - 1}`
    for (let i = n; i > 0; i--) { const a = x0 + w * i, b = a - w, sag = 3.2 * Math.sin((Math.PI * (i - 0.5)) / n); d += ` Q${(a + b) / 2 + 0.6} ${t.bot + 5.4 + sag} ${b} ${t.bot + (i > 1 ? 0.4 + 3 * Math.sin((Math.PI * (i - 1)) / n) : -1)}` }
    return d + ` Q${50 - t.half * 0.42} ${t.top + (t.bot - t.top) * 0.55} 50 ${t.top - 2}Z`
  }
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 120">
      <defs>
        {[['#2f9a62', '#146043'], ['#38ab6c', '#19704b'], ['#46bd79', '#1f8055']].map(([a, b], i) => <linearGradient key={i} id={'t' + i} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={b} /><stop offset=".45" stopColor={a} /><stop offset="1" stopColor={b} /></linearGradient>)}
        {tiers.map((t, i) => <clipPath key={i} id={'k' + i}><path d={edge(t)} /></clipPath>)}
      </defs>
      <ellipse cx="50" cy="117" rx="40" ry="3.4" fill="#20081a" opacity=".35" />
      <rect x="45" y="98" width="10" height="10" fill="#7a4526" stroke={LINE} strokeWidth="1" />
      {tiers.map((t, i) => ({ t, i })).reverse().map(({ t, i }) => (
        <g key={i}>
          <path d={edge(t)} fill={`url(#t${2 - i})`} stroke="#0c3a28" strokeWidth="1.3" strokeLinejoin="round" />
          <g clipPath={`url(#k${i})`}>
            {Array.from({ length: 46 + i * 26 }, (_, k) => { const y = t.top + 5 + rnd() * (t.bot - t.top - 5), h = ((y - t.top) / (t.bot - t.top)) * t.half, x = 50 + (rnd() * 2 - 1) * h * 0.92, dx = (x - 50) * 0.07; return <path key={k} d={`M${x} ${y}q${dx} 1.4 ${dx * 1.5 + 0.2} 3.6`} stroke={k % 3 ? '#0f5238' : '#7fe0a2'} strokeOpacity={k % 3 ? 0.5 : 0.55} strokeWidth=".8" fill="none" strokeLinecap="round" /> })}
            {i < 2 ? null : null}
            {i > 0 && <path d={edge({ ...tiers[i - 1], bot: tiers[i - 1].bot + 4 })} fill="#06281a" opacity=".35" />}
            <path d={`M50 ${t.top - 2} Q${50 + t.half * 0.55} ${t.top + (t.bot - t.top) * 0.55} ${52 + t.half} ${t.bot + 6} H${50 + t.half * 0.35} Q${50 + t.half * 0.34} ${t.bot - 12} 50 ${t.top - 2}Z`} fill="#04241a" opacity=".22" />
          </g>
          {/* nieve en las puntas */}
          {Array.from({ length: 5 }, (_, k) => { const s = k - 2, x = 50 + s * t.half * 0.43, y = t.bot + 2.4 - Math.abs(s) * 1.1; return <path key={k} d={`M${x - 4.4} ${y - 0.8}q1.4 -3 4.4 -2.6q3.4 -0.6 4.4 2.4q-2 2.4 -4.2 1q-2.6 1.8 -4.6 -0.8z`} fill="#fff" opacity=".95" /> })}
        </g>
      ))}
      {/* cesta de mimbre y regalos */}
      <path d="M33 104H67L63 118H37Z" fill="#c98a4a" stroke={LINE} strokeWidth="1.2" /><path d="M35 108H65M36 112H64M40 104l1.4 14M47 104l.6 14M54 104l-.8 14M61 104l-2 14" stroke="#8b5a2b" strokeWidth="1" /><rect x="31.5" y="101.5" width="37" height="4.6" rx="2.2" fill="#e0a866" stroke={LINE} strokeWidth="1.1" /><path d="M47 107l3 2 3 -2v6l-3 -2 -3 2z" fill="#d8263c" stroke={LINE} strokeWidth=".7" />
      <g stroke={LINE} strokeWidth="1">
        <rect x="6" y="108.5" width="9" height="8.5" rx="1" fill="#ffd23f" /><rect x="14" y="104" width="15" height="13" rx="1.2" fill="#2f7de1" /><rect x="70" y="103" width="16" height="14" rx="1.2" fill="#e8518f" /><rect x="86" y="108.5" width="9" height="8.5" rx="1" fill="#2fae8b" />
      </g>
      <g strokeWidth="2"><path d="M21.5 104v13M14.5 109.5h14" stroke="#ffe066" /><path d="M78 103v14M70.5 109h15" stroke="#fff" /><path d="M10.5 108.5v8.5" stroke="#d8263c" /><path d="M90.5 108.5v8.5" stroke="#ffe066" /></g>
      <path d="M21.5 104q-6 -5 -6 -1t6 1q6 -5 6 -1t-6 1z" fill="#ffe066" stroke={LINE} strokeWidth=".8" /><path d="M78 103q-7 -5 -7 -1t7 1q7 -5 7 -1t-7 1z" fill="#fff" stroke={LINE} strokeWidth=".8" />
    </svg>
  )
}
export const treeSrc = (tiers) => uri('tree', () => <TreeSvg tiers={tiers} />)

// ---------- adornos ----------
const COL = { roja: ['#ff5363', '#a30f28'], dorada: ['#ffd84a', '#b87a0a'], azul: ['#4a97ff', '#1746b0'], plateada: ['#eef3fa', '#8292ab'], rosa: ['#ff86ba', '#c2306f'], morada: ['#a873f0', '#5a259c'] }
function OrnSvg({ k, c }) {
  const [a, b] = COL[c] || [c, LINE]
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="-20 -24 40 44">
      <defs><radialGradient id="o" cx="35%" cy="28%" r="80%"><stop offset="0" stopColor="#fff" /><stop offset=".22" stopColor={a} /><stop offset="1" stopColor={b} /></radialGradient></defs>
      {k === 'bola' && <g stroke={LINE} strokeWidth="2">
        <path d="M0 -19a3 3 0 1 1 .1 0" fill="none" /><rect x="-5" y="-19" width="10" height="6.4" rx="2" fill="#ffd23f" /><circle r="15.4" cy="2" fill="url(#o)" />
        <path d="M-14.6 0Q0 7 14.6 0V6.6Q0 13.6 -14.6 6.6Z" fill="#fff" fillOpacity=".78" stroke="none" /><path d="M-10 5l2.4 2.6M-3 6.6l2.4 2.6M5 7l2.4 2" stroke={b} strokeWidth="1.8" strokeLinecap="round" /><ellipse cx="-5.6" cy="-5.6" rx="4" ry="2.6" transform="rotate(-35 -5.6 -5.6)" fill="#fff" stroke="none" />
      </g>}
      {k === 'campana' && <g stroke={LINE} strokeWidth="2">
        <circle cy="14.4" r="4.2" fill="#ffd23f" /><path d="M0 -17C-10.5 -17 -11 -5 -12 4L-16.5 12.4H16.5L12 4C11 -5 10.5 -17 0 -17Z" fill="url(#o)" strokeLinejoin="round" /><path d="M-13 6.4H13" stroke="#fff" strokeWidth="2.6" opacity=".85" /><path d="M-7 -20q7 6 14 0l1 6q-8 4 -16 0z" fill="#ffd23f" />
      </g>}
      {k === 'baston' && <g fill="none" strokeLinecap="round"><path d="M6 17V-7A8.4 8.4 0 0 0 -11 -7" stroke={LINE} strokeWidth="11.6" /><path d="M6 17V-7A8.4 8.4 0 0 0 -11 -7" stroke="#fff" strokeWidth="7.8" /><path d="M6 17V-7A8.4 8.4 0 0 0 -11 -7" stroke={a} strokeWidth="7.8" strokeDasharray="5.4 5" strokeLinecap="butt" /><path d="M0 4q6 5 12 0" stroke={b} strokeWidth="3.4" /></g>}
      {k === 'copo' && <g strokeLinecap="round" fill="none">
        {[[LINE, 6.4], [a, 3.4]].map(([s, w]) => [0, 60, 120].map(r => <g key={s + r} transform={`rotate(${r})`} stroke={s} strokeWidth={w}><path d="M0 -16V16M-5 -12.4L0 -7.6L5 -12.4M-5 12.4L0 7.6L5 12.4" /></g>))}<circle r="4" fill="#fff" stroke={b} strokeWidth="1.6" />
      </g>}
    </svg>
  )
}
export const ornSrc = (k, c) => uri(`o-${k}-${c}`, () => <OrnSvg k={k} c={c} />)

export const starSrc = () => uri('star', () => {
  const p = Array.from({ length: 10 }, (_, k) => { const a = -Math.PI / 2 + (k * Math.PI) / 5, r = k % 2 ? 19 : 40; return `${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r).toFixed(1)}` }).join(' ')
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="-48 -48 96 96"><defs><linearGradient id="s" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#fff6b8" /><stop offset="1" stopColor="#ffb91f" /></linearGradient></defs>
      <polygon points={p} fill="#8a4a00" stroke="#8a4a00" strokeWidth="14" strokeLinejoin="round" /><polygon points={p} fill="url(#s)" stroke="#ffcf33" strokeWidth="8" strokeLinejoin="round" />
      <ellipse cx="-9" cy="1" rx="3.4" ry="5" fill="#5a3000" /><ellipse cx="9" cy="1" rx="3.4" ry="5" fill="#5a3000" /><circle cx="-8" cy="-1" r="1.3" fill="#fff" /><circle cx="10" cy="-1" r="1.3" fill="#fff" /><path d="M-5 8q5 6 10 0" stroke="#5a3000" strokeWidth="3" fill="none" strokeLinecap="round" /><circle cx="-16" cy="8" r="3.4" fill="#ff8a6a" opacity=".6" /><circle cx="16" cy="8" r="3.4" fill="#ff8a6a" opacity=".6" /><ellipse cx="-10" cy="-14" rx="6" ry="3" transform="rotate(-40 -10 -14)" fill="#fff" opacity=".8" />
    </svg>)
})

// ---------- las chorradas de los chicos ----------
const J = {
  cirio: <><rect x="-6" y="-12" width="12" height="32" rx="3" fill="#7a3fae" /><path d="M-6 -4q3 6 6 1t6 0v-9h-12z" fill="#b58ae0" /><path d="M0 -24q8 9 0 13q-8 -4 0 -13z" fill="#ffb02e" /><rect x="-10" y="17" width="20" height="5" rx="2" fill="#ffd23f" /></>,
  cigarro: <><g transform="rotate(-24)"><rect x="-20" y="-5" width="13" height="11" rx="3" fill="#f08a3a" /><rect x="-8" y="-5" width="24" height="11" fill="#fff" /><rect x="15" y="-5" width="6" height="11" rx="2" fill="#ff5a3a" /></g><path d="M18 -14q-6 -5 0 -10" fill="none" stroke="#cfd6e4" strokeWidth="3.4" strokeLinecap="round" /></>,
  extintor: <><rect x="-9" y="-10" width="18" height="31" rx="7" fill="#e0283f" /><rect x="-4" y="-18" width="8" height="9" fill="#4a4f60" /><path d="M-8 -19h15l6 -4M4 -16q14 0 12 18" fill="none" strokeWidth="3.6" /><rect x="-6" y="0" width="12" height="11" rx="2" fill="#fff" /></>,
  medalla: <><path d="M-10 -22h20l-5 21h-10z" fill="#d8263c" /><path d="M-3 -22h6l-1 21h-4z" fill="#ffd23f" /><circle cy="9" r="12.4" fill="#ffd23f" /><path d="M0 1l2.6 5.4 5.8 .8 -4.2 4 1 5.8 -5.2 -2.8 -5.2 2.8 1 -5.8 -4.2 -4 5.8 -.8z" fill="#fff3b0" strokeWidth="1.2" /></>,
  pergamino: <><rect x="-13" y="-16" width="26" height="32" fill="#f6e3b4" /><rect x="-17" y="-21" width="34" height="9" rx="4.5" fill="#e3c27e" /><rect x="-17" y="12" width="34" height="9" rx="4.5" fill="#e3c27e" /><path d="M-8 -6h16M-8 0h16M-8 6h10" strokeWidth="1.8" /></>,
  disquete: <><path d="M-17 -17h29l6 6v28h-35z" fill="#3f6fd8" /><rect x="-9" y="-17" width="18" height="12" fill="#cfd8e6" /><rect x="2" y="-15" width="4" height="8" fill="#3b2018" stroke="none" /><rect x="-11" y="1" width="23" height="16" fill="#fff" /><path d="M-7 7h15M-7 12h10" strokeWidth="1.8" /></>,
  noria: <><path d="M0 0L-12 21M0 0L12 21" strokeWidth="3.4" /><circle r="15.4" cy="-3" fill="none" strokeWidth="3.4" /><path d="M0 -18V12M-15 -3H15M-11 -14L11 8M11 -14L-11 8" strokeWidth="1.6" />{[0, 1, 2, 3, 4, 5, 6, 7].map(k => <circle key={k} cx={Math.cos(k * Math.PI / 4) * 15.4} cy={-3 + Math.sin(k * Math.PI / 4) * 15.4} r="4" fill={['#ff5363', '#ffd23f', '#4a97ff', '#46bd79'][k % 4]} strokeWidth="1.4" />)}</>,
  test: <><rect x="-14" y="-19" width="28" height="39" rx="3" fill="#fff" /><rect x="-7" y="-23" width="14" height="8" rx="3" fill="#8a94a8" />{[-8, 0, 8].map((y, i) => <g key={y}><circle cx="-7" cy={y + 1} r="2.6" fill={i === 1 ? '#3b2018' : '#fff'} strokeWidth="1.4" /><path d={`M-1 ${y + 1}h10`} strokeWidth="1.8" /></g>)}</>,
  calcetin: <><path d="M-8 -20H7V2Q16 5 17 12T8 20Q-8 21 -9 6Z" fill="#a9b48a" /><path d="M-8 -20H7V-12H-8Z" fill="#fff" /><path d="M-8 -5H7M-9 2H7" stroke="#d8263c" strokeWidth="3" /><path d="M14 -10q4 -4 0 -8M20 -6q4 -4 0 -8" fill="none" stroke="#7da83a" strokeWidth="2.6" strokeLinecap="round" /></>,
  casco: <><path d="M-19 6Q-19 -17 0 -17T19 6Z" fill="#5f7a3c" /><path d="M-22 5H22V11H-22Z" fill="#4c632e" /><path d="M-9 -8q6 -5 10 1M4 -3q6 -2 9 3" fill="none" stroke="#3a4d22" strokeWidth="4" strokeLinecap="round" /></>,
  bigote: <><path d="M0 -3Q-9 -11 -17 -3Q-22 3 -23 -4Q-22 13 -9 10Q-2 8 0 2Q2 8 9 10Q22 13 23 -4Q22 3 17 -3Q9 -11 0 -3Z" fill="#3a2214" /><path d="M-16 1q5 -4 11 -1M16 1q-5 -4 -11 -1" fill="none" stroke="#7a5030" strokeWidth="1.8" /></>,
  raton: <><path d="M0 -14Q0 -24 10 -24" fill="none" strokeWidth="2.6" /><rect x="-12" y="-15" width="24" height="35" rx="12" fill="#eef2f8" /><path d="M-12 -1H12M0 -15V-1" strokeWidth="1.8" /><rect x="-2" y="-11" width="4" height="7" rx="2" fill="#e0283f" strokeWidth="1.2" /></>,
}
export const junkSrc = (k) => uri('j-' + k, () => <svg xmlns="http://www.w3.org/2000/svg" viewBox="-26 -27 52 52"><g stroke={LINE} strokeWidth="2.4" strokeLinejoin="round">{J[k]}</g></svg>)
