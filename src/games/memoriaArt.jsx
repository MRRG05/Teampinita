// Dibujos de «La botica de Mabel» (Memoria). Van como <img> para que el modo oscuro forzado no los toque.
import { renderToStaticMarkup } from 'react-dom/server'

const JAR = ['#ff8fa3', '#7fd3ff', '#ffe066', '#9be28f', '#c9a4ff', '#ffb26b']
function Jar({ x, y, i }) {
  const c = JAR[i % 6], h = 26 + (i % 3) * 5, w = 20 + (i % 2) * 4
  return <g transform={`translate(${x} ${y - h})`}>
    <rect x={-w / 2} width={w} height={h} rx="5" fill="#eaf7ff" opacity=".92" stroke="#5b3a1e" strokeWidth="1.5" />
    <rect x={-w / 2 + 2} y={h * 0.4} width={w - 4} height={h * 0.6 - 2} rx="3" fill={c} />
    <rect x={-w / 2 - 1} y="-6" width={w + 2} height="7" rx="2.5" fill="#b98443" stroke="#5b3a1e" strokeWidth="1.2" />
    <rect x={-w / 2 + 3} y={h * 0.5} width={w - 6} height="7" rx="1.5" fill="#fffbe9" />
  </g>
}
function Bottle({ x, y, i }) {
  const c = ['#2f8a4e', '#8a3b1e', '#3a5a9a'][i % 3]
  return <g transform={`translate(${x} ${y})`}><rect x="-8" y="-26" width="16" height="26" rx="4" fill={c} stroke="#3a2416" strokeWidth="1.5" /><rect x="-4" y="-35" width="8" height="10" fill={c} stroke="#3a2416" strokeWidth="1.5" /><rect x="-7" y="-19" width="14" height="11" fill="#fffbe9" /><path d="M0 -17.5v8M-4 -13.5h8" stroke="#1d9a5b" strokeWidth="2.6" /></g>
}
function Shelf({ y, off }) {
  return <g>
    {Array.from({ length: 11 }, (_, i) => (i + off) % 4 === 3 ? <Bottle key={i} x={22 + i * 36} y={y} i={i + off} /> : <Jar key={i} x={22 + i * 36} y={y} i={i + off} />)}
    <rect x="0" y={y} width="400" height="9" fill="#8b5a2b" /><rect x="0" y={y + 9} width="400" height="4" fill="#4d2f16" />
    <path d={`M0 ${y + 3} Q25 ${y + 18} 50 ${y + 3} T100 ${y + 3} T150 ${y + 3} T200 ${y + 3} T250 ${y + 3} T300 ${y + 3} T350 ${y + 3} T400 ${y + 3}`} fill="none" stroke="#1f6b40" strokeWidth="5" />
    {Array.from({ length: 16 }, (_, i) => <circle key={i} cx={12 + i * 25} cy={y + (i % 2 ? 4 : 11)} r="3" fill={['#ff5a6e', '#ffe066', '#7fd3ff'][i % 3]} />)}
  </g>
}
function BoticaSvg() {
  return <svg xmlns="http://www.w3.org/2000/svg" width="400" height="700" viewBox="0 0 400 700" preserveAspectRatio="xMidYMin slice">
    <defs><linearGradient id="w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3d2414" /><stop offset="1" stopColor="#6b4022" /></linearGradient>
      <radialGradient id="l" cx=".5" cy=".35" r=".7"><stop offset="0" stopColor="#ffcf7a" stopOpacity=".38" /><stop offset="1" stopColor="#ffcf7a" stopOpacity="0" /></radialGradient></defs>
    <rect width="400" height="700" fill="url(#w)" />
    {Array.from({ length: 9 }, (_, i) => <rect key={i} x={i * 50} width="2" height="700" fill="#2a170b" opacity=".45" />)}
    {[150, 246, 342, 438, 534, 630].map((y, i) => <Shelf key={y} y={y} off={i * 2 + 1} />)}
    <rect width="400" height="700" fill="url(#l)" />
    <rect width="400" height="700" fill="#24130a" opacity=".42" />
  </svg>
}
function CounterSvg() {
  return <svg xmlns="http://www.w3.org/2000/svg" width="400" height="40" viewBox="0 0 400 40" preserveAspectRatio="none">
    <rect y="8" width="400" height="32" fill="#7a4a22" /><rect width="400" height="11" rx="3" fill="#c98a4a" /><rect y="11" width="400" height="3" fill="#4d2f16" />
    {Array.from({ length: 8 }, (_, i) => <rect key={i} x={6 + i * 50} y="18" width="38" height="18" rx="3" fill="#8f5a2c" stroke="#4d2f16" />)}
  </svg>
}
const cache = {}
const uri = (k, el) => cache[k] || (cache[k] = 'data:image/svg+xml;utf8,' + encodeURIComponent(renderToStaticMarkup(el)))
export const boticaSrc = () => uri('bg', <BoticaSvg />)
export const counterSrc = () => uri('counter', <CounterSvg />)
