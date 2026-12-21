// Dibujos de "Cuidar a Leo" como SVG en <img> (así el modo oscuro forzado de algunos móviles no los oscurece)
const uri = (svg) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
const INK = '#4a3428'
const SKIN = '#ffdcc2'

const EYES = {
  happy: `<path d="M43 63 q6 -7 12 0" /><path d="M65 63 q6 -7 12 0" />`,
  calm: `<ellipse cx="49" cy="62" rx="4.6" ry="5.4" fill="${INK}" stroke="none"/><ellipse cx="71" cy="62" rx="4.6" ry="5.4" fill="${INK}" stroke="none"/><circle cx="50.6" cy="60" r="1.8" fill="#fff" stroke="none"/><circle cx="72.6" cy="60" r="1.8" fill="#fff" stroke="none"/>`,
  fussy: `<path d="M42 56 l11 3" /><path d="M78 56 l-11 3" /><ellipse cx="49" cy="65" rx="4" ry="4.6" fill="${INK}" stroke="none"/><ellipse cx="71" cy="65" rx="4" ry="4.6" fill="${INK}" stroke="none"/><circle cx="50.4" cy="63.4" r="1.5" fill="#fff" stroke="none"/><circle cx="72.4" cy="63.4" r="1.5" fill="#fff" stroke="none"/>`,
  cry: `<path d="M42 61 l12 4 l-12 3" /><path d="M78 61 l-12 4 l12 3" />`,
  sleep: `<path d="M43 64 q6 5 12 0" /><path d="M65 64 q6 5 12 0" />`,
}
const MOUTH = {
  happy: `<path d="M50 76 q10 14 20 0 z" fill="#d9536b" /><path d="M54 81 q6 4 12 0" fill="#ff9aa8" stroke="none"/>`,
  calm: `<path d="M55 78 q5 5 10 0" fill="none" />`,
  fussy: `<path d="M53 82 q7 -7 14 0" fill="none" />`,
  cry: `<path d="M49 74 q11 -6 22 0 q-1 16 -11 16 q-10 0 -11 -16 z" fill="#a83250" /><path d="M54 86 q6 -4 12 0" fill="#ff8aa0" stroke="none"/>`,
  sleep: `<ellipse cx="60" cy="79" rx="3" ry="2.4" fill="#d9536b" stroke="none" />`,
}

function baby(mood) {
  const tears = mood === 'cry'
    ? `<g fill="#8fd8ff" stroke="none"><path d="M44 70 q-4 9 0 13 q4 -4 0 -13"><animateTransform attributeName="transform" type="translate" values="0 0;-1 10" dur=".6s" repeatCount="indefinite"/><animate attributeName="opacity" values="1;0" dur=".6s" repeatCount="indefinite"/></path><path d="M76 70 q-4 9 0 13 q4 -4 0 -13"><animateTransform attributeName="transform" type="translate" values="0 0;1 10" dur=".6s" begin=".3s" repeatCount="indefinite"/><animate attributeName="opacity" values="1;0" dur=".6s" begin=".3s" repeatCount="indefinite"/></path></g>`
    : ''
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 140">
  <g stroke="${INK}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none">
    <path d="M26 140 q0 -42 34 -42 q34 0 34 42 z" fill="#8fd0f5" stroke="none"/>
    <path d="M44 100 q16 10 32 0" stroke="#fff" stroke-width="4"/>
    <circle cx="27" cy="112" r="10" fill="${SKIN}" stroke="none"/><circle cx="93" cy="112" r="10" fill="${SKIN}" stroke="none"/>
    <circle cx="24" cy="66" r="8" fill="#ffcfae" stroke="none"/><circle cx="96" cy="66" r="8" fill="#ffcfae" stroke="none"/>
    <ellipse cx="60" cy="66" rx="36" ry="34" fill="${SKIN}" stroke="none"/>
    <path d="M30 50 q-2 -26 30 -30 q30 -2 34 30 q-30 -10 -64 0 z" fill="#e23b4a" stroke="none"/>
    <path d="M92 38 q14 -8 14 6" fill="none" stroke="#e23b4a" stroke-width="9"/>
    <circle cx="106" cy="48" r="7" fill="#fff" stroke="none"/>
    <rect x="26" y="42" width="68" height="12" rx="6" fill="#fff" stroke="none"/>
    <path d="M54 54 q4 8 10 2" stroke="#a5683a" stroke-width="3.5"/>
    <ellipse cx="40" cy="74" rx="7" ry="5" fill="#ff8fa3" opacity=".5" stroke="none"/>
    <ellipse cx="80" cy="74" rx="7" ry="5" fill="#ff8fa3" opacity=".5" stroke="none"/>
    ${EYES[mood]}
    ${MOUTH[mood]}
    ${tears}
  </g>
</svg>`
}
export const BABY = Object.fromEntries(Object.keys(EYES).map(m => [m, uri(baby(m))]))

export const CRIB = uri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 110">
  <path d="M10 18 q110 -20 220 0 v30 h-220 z" fill="#b9e3ff"/>
  <g fill="#fff" opacity=".9"><circle cx="40" cy="22" r="3"/><circle cx="90" cy="16" r="2.5"/><circle cx="150" cy="18" r="3"/><circle cx="200" cy="24" r="2.5"/><path d="M118 26 l3 6 6 1 -5 4 1 6 -5 -3 -5 3 1 -6 -5 -4 6 -1z"/></g>
  <rect x="4" y="34" width="232" height="14" rx="7" fill="#e9b07a"/>
  <g fill="#f3c792">${Array.from({ length: 10 }, (_, i) => `<rect x="${16 + i * 22.5}" y="44" width="10" height="50" rx="5"/>`).join('')}</g>
  <rect x="0" y="88" width="240" height="16" rx="8" fill="#d59a62"/>
  <rect x="4" y="28" width="16" height="82" rx="8" fill="#d59a62"/><rect x="220" y="28" width="16" height="82" rx="8" fill="#d59a62"/>
  <circle cx="12" cy="28" r="9" fill="#e9b07a"/><circle cx="228" cy="28" r="9" fill="#e9b07a"/>
  <text x="120" y="102" text-anchor="middle" font-family="system-ui,sans-serif" font-size="13" font-weight="900" fill="#fff" letter-spacing="3">LEO</text>
</svg>`)

// Mario y Paula durmiendo en su cama
export const PARENTS = uri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 74">
  <g stroke="${INK}" stroke-width="2.4" stroke-linecap="round" fill="none">
    <rect x="4" y="6" width="152" height="40" rx="12" fill="#a8743f" stroke="none"/>
    <rect x="16" y="28" width="56" height="20" rx="10" fill="#fff" stroke="none"/><rect x="88" y="28" width="56" height="20" rx="10" fill="#fff" stroke="none"/>
    <circle cx="44" cy="36" r="17" fill="#f6c9a6" stroke="none"/>
    <path d="M27 32 q0 -18 17 -18 q17 0 17 18 q-6 -8 -17 -8 q-11 0 -17 8z" fill="#3b2a20" stroke="none"/>
    <path d="M25 27 q19 -16 38 0 l-2 4 q-17 -8 -34 0z" fill="#556b2f" stroke="none"/>
    <rect x="39" y="17" width="10" height="7" rx="1.5" fill="#c60b1e" stroke="none"/><rect x="39" y="19.3" width="10" height="2.4" fill="#ffc400" stroke="none"/>
    <path d="M36 38 q4 3 7 0"/><path d="M46 38 q4 3 7 0"/>
    <circle cx="116" cy="36" r="17" fill="#f8d2b4" stroke="none"/>
    <path d="M97 40 q-4 -26 19 -26 q23 0 19 26 q-2 -16 -19 -16 q-15 0 -19 16z" fill="#7a4a26" stroke="none"/>
    <path d="M97 40 q-2 14 6 18 M135 40 q2 14 -6 18" stroke="#7a4a26" stroke-width="6"/>
    <path d="M108 38 q4 3 7 0"/><path d="M118 38 q4 3 7 0"/>
    <path d="M4 50 q76 -10 152 0 v16 q0 6 -6 6 h-140 q-6 0 -6 -6z" fill="#7cc4a4" stroke="none"/>
    <path d="M4 52 q76 -10 152 0" stroke="#fff" stroke-width="3" opacity=".7"/>
  </g>
</svg>`)

// Móvil de cuna (luna, estrella y nube)
export const MOBILE = uri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 140 90">
  <g stroke="#e9d9b5" stroke-width="2" fill="none"><path d="M70 0 v14"/><path d="M14 22 q56 -16 112 0"/><path d="M22 20 v26 M70 14 v40 M118 20 v26"/></g>
  <path d="M22 46 a10 10 0 1 0 8 15 a8 8 0 1 1 -8 -15z" fill="#ffe27a"/>
  <path d="M70 54 l5 10 11 2 -8 8 2 11 -10 -5 -10 5 2 -11 -8 -8 11 -2z" fill="#ffd23f"/>
  <g fill="#fff"><circle cx="112" cy="54" r="7"/><circle cx="122" cy="52" r="9"/><circle cx="130" cy="57" r="6"/><rect x="106" y="54" width="28" height="9" rx="4.5"/></g>
</svg>`)
