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

const hand = (x, y) => `<circle cx="${x}" cy="${y}" r="10" fill="${SKIN}"/>`
const HANDS = { happy: hand(17, 88) + hand(103, 88), calm: hand(27, 114) + hand(93, 114), fussy: hand(21, 100) + hand(99, 100), cry: hand(15, 92) + hand(105, 92), sleep: hand(38, 112) + hand(82, 112) }
function baby(mood) {
  const tears = mood === 'cry'
    ? `<g fill="#8fd8ff" stroke="none"><path d="M44 70 q-4 9 0 13 q4 -4 0 -13"><animateTransform attributeName="transform" type="translate" values="0 0;-1 10" dur=".6s" repeatCount="indefinite"/><animate attributeName="opacity" values="1;0" dur=".6s" repeatCount="indefinite"/></path><path d="M76 70 q-4 9 0 13 q4 -4 0 -13"><animateTransform attributeName="transform" type="translate" values="0 0;1 10" dur=".6s" begin=".3s" repeatCount="indefinite"/><animate attributeName="opacity" values="1;0" dur=".6s" begin=".3s" repeatCount="indefinite"/></path></g>`
    : ''
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 140">
  <g stroke="${INK}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none">
    <path d="M24 142 q0 -44 36 -44 q36 0 36 44 z" fill="#7cc8f2"/>
    <path d="M31 118 q29 8 58 0 M27 130 q33 8 66 0" stroke="#fff" stroke-width="4"/>
    <path d="M44 101 q16 11 32 0" stroke="#fff" stroke-width="5"/>
    <path d="M55 113 l5 4 5 -4 v8 l-5 -3 -5 3z" fill="#e23b4a" stroke-width="2"/>
    ${HANDS[mood]}
    <circle cx="23" cy="68" r="8" fill="#ffcfae"/><circle cx="97" cy="68" r="8" fill="#ffcfae"/>
    <ellipse cx="60" cy="67" rx="37" ry="35" fill="${SKIN}"/>
    <path d="M27 50 q-2 -30 32 -34 q28 -2 44 14 q8 8 6 16 q-10 -8 -16 4 q-32 -10 -66 0 z" fill="#e23b4a"/>
    <path d="M40 34 q8 -10 20 -11" stroke="#ff8a94" stroke-width="4"/>
    <circle cx="108" cy="49" r="7.5" fill="#fff"/>
    <rect x="23" y="42" width="74" height="13" rx="6.5" fill="#fff"/>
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
  <g stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"><path d="M10 18 q110 -20 220 0 v24 h-220 z" fill="none"/>
  <rect x="4" y="34" width="232" height="14" rx="7" fill="#e9b07a"/>
  <g fill="#f3c792">${Array.from({ length: 10 }, (_, i) => `<rect x="${16 + i * 22.5}" y="44" width="10" height="50" rx="5"/>`).join('')}</g>
  <rect x="0" y="88" width="240" height="16" rx="8" fill="#d59a62"/>
  <rect x="4" y="28" width="16" height="82" rx="8" fill="#d59a62"/><rect x="220" y="28" width="16" height="82" rx="8" fill="#d59a62"/>
  <circle cx="12" cy="28" r="9" fill="#ffd23f"/><circle cx="228" cy="28" r="9" fill="#ffd23f"/></g>
  <text x="120" y="102" text-anchor="middle" font-family="system-ui,sans-serif" font-size="13" font-weight="900" fill="#fff" letter-spacing="3">LEO</text>
</svg>`)

// Mario y Paula en su cama: duermen, o miran al techo si Leo no les deja
const parents = (awake) => uri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 84">
  <g stroke="${INK}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" fill="none">
    <path d="M6 56 V18 Q6 6 20 6 Q50 10 80 3 Q110 10 140 6 Q154 6 154 18 V56z" fill="#b87840"/><path d="M80 12 q-9 -7 -9 0 q0 5 9 10 q9 -5 9 -10 q0 -7 -9 0z" fill="#ff7a94"/>
    <rect x="14" y="30" width="60" height="24" rx="11" fill="#fff"/><rect x="86" y="30" width="60" height="24" rx="11" fill="#fff"/>
    <circle cx="44" cy="39" r="17" fill="#f6c9a6"/>
    <path d="M27 34 q-1 -18 17 -19 q18 1 17 19 q-17 -9 -34 0z" fill="#5f7a3c"/><path d="M25 33 q19 -11 38 0 l-3 5 q-16 -7 -32 0z" fill="#4c632e"/><rect x="38" y="19" width="12" height="7.6" rx="1.5" fill="#c60b1e" stroke-width="1.4"/><path d="M39 22.8h10" stroke="#ffc400" stroke-width="2.6"/>
    <path d="M97 57 q-7 -1 -4 -8 q-6 -5 -1 -10 q-4 -7 3 -10 q1 -9 10 -10 q11 -7 22 0 q9 1 10 10 q7 3 3 10 q5 5 -1 10 q3 7 -4 8z" fill="#2f1a12"/><circle cx="116" cy="40" r="16" fill="#f8d2b4"/><path d="M100 38 q-2 -6 2 -9 q2 -8 10 -7 q6 -4 11 1 q8 0 8 8 q4 3 1 8 q-2 -5 -6 -5 q-3 -6 -9 -4 q-5 4 -9 2 q-5 1 -8 6z" fill="#2f1a12"/>
    ${awake ? `<g fill="#fff" stroke-width="1.8"><circle cx="38" cy="42" r="4.4"/><circle cx="51" cy="42" r="4.4"/><circle cx="110" cy="42" r="4.4"/><circle cx="123" cy="42" r="4.4"/></g><g fill="${INK}" stroke="none"><circle cx="38" cy="41" r="1.8"/><circle cx="51" cy="41" r="1.8"/><circle cx="110" cy="41" r="1.8"/><circle cx="123" cy="41" r="1.8"/></g><path d="M34 48q4 2 8 0M47 48q4 2 8 0M106 48q4 2 8 0M119 48q4 2 8 0" stroke="#a98ab8" stroke-width="2"/><path d="M41 53q4 -3 7 0M113 53q4 -3 7 0"/>`
    : `<path d="M34 42q4 4 8 0M47 42q4 4 8 0M106 42q4 4 8 0M119 42q4 4 8 0"/><ellipse cx="45" cy="50" rx="2.6" ry="2" fill="#b0505a" stroke="none"/><ellipse cx="117" cy="50" rx="2.6" ry="2" fill="#b0505a" stroke="none"/>`}
    <path d="M4 58 q38 -10 76 -2 q38 -8 76 2 v18 q0 6 -6 6 h-140 q-6 0 -6 -6z" fill="#4fae8c"/><path d="M4 59 q38 -10 76 -2 q38 -8 76 2 v7 q-38 -9 -76 -2 q-38 -7 -76 2z" fill="#fff"/>
    <g fill="#ffe27a" stroke="none">${[[22, 74], [46, 71], [70, 75], [94, 72], [118, 74], [142, 72]].map(([x, y]) => `<path d="M${x} ${y - 4}l1.2 2.7 2.8 .4 -2 2 .5 2.9 -2.5 -1.4 -2.5 1.4 .5 -2.9 -2 -2 2.8 -.4z"/>`).join('')}</g>
  </g>
</svg>`)
export const PARENTS = parents(false), PARENTS_BAD = parents(true)

// Móvil de cuna (luna, estrella, piña y nube)
export const MOBILE = uri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 140 92">
  <g stroke="${INK}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round" fill="none"><path d="M70 0 v14"/><path d="M12 24 q58 -20 116 0" stroke-width="6"/><path d="M12 24 q58 -20 116 0" stroke="#f3c792" stroke-width="3"/><path d="M20 22 v22 M52 16 v30 M88 16 v18 M120 22 v26"/>
  <path d="M22 42 a11 11 0 1 0 9 17 a9 9 0 1 1 -9 -17z" fill="#ffe27a"/><path d="M52 44 l4.6 9.4 10.4 1.6 -7.6 7.4 1.8 10.4 -9.2 -5 -9.2 5 1.8 -10.4 -7.6 -7.4 10.4 -1.6z" fill="#ffd23f"/>
  <ellipse cx="88" cy="47" rx="8.6" ry="11" fill="#ffc93c"/><path d="M82 37l-4 -7 6 3 4 -7 4 7 6 -3 -4 7z" fill="#3fae6b"/><path d="M85 47v1M91 47v1M86 52q2 2 4 0" stroke-width="1.8"/>
  <path d="M108 62 a7 7 0 0 1 2 -13 a9 9 0 0 1 17 0 a7 7 0 0 1 2 13z" fill="#fff"/></g>
</svg>`)

const L = 'stroke="#3a2a4a" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"'
const ico = (body) => uri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-26 -26 52 52"><g ${L}>${body}</g></svg>`)
// herramientas y lo que pide Leo
export const TOOL = {
  bibe: ico('<g transform="rotate(24)"><path d="M-9 -8h18v24q0 6 -6 6h-6q-6 0 -6 -6z" fill="#fff"/><path d="M-9 2h18v14q0 6 -6 6h-6q-6 0 -6 -6z" fill="#fff3c4"/><path d="M-9 2h6M-9 8h4M-9 14h6" stroke-width="1.8"/><rect x="-11" y="-13" width="22" height="7" rx="2.5" fill="#4a97ff"/><path d="M-6 -13q0 -5 3 -6q-1 -6 3 -6t3 6q3 1 3 6z" fill="#ffb27a"/></g>'),
  panal: ico('<path d="M-22 -12h44v9q-14 2 -14 17q0 4 -8 4t-8 -4q0 -15 -14 -17z" fill="#fff"/><path d="M-22 -12h9v8h-9zM13 -12h9v8h-9z" fill="#7cc8f2"/><path d="M0 0q-6 -5 -6 0q0 3 6 7q6 -4 6 -7q0 -5 -6 0z" fill="#ff8aa6" stroke-width="1.8"/>'),
  nana: ico('<path d="M-8 13V-16L16 -21V8" fill="none" stroke-width="7.6"/><path d="M-8 13V-16L16 -21V8" fill="none" stroke="#a873f0" stroke-width="3"/><ellipse cx="-13" cy="13" rx="7.6" ry="6" fill="#a873f0"/><ellipse cx="11" cy="8" rx="7.6" ry="6" fill="#a873f0"/>'),
  juguete: ico('<circle cx="-11" cy="-15" r="6" fill="#b97a42"/><circle cx="11" cy="-15" r="6" fill="#b97a42"/><ellipse cy="13" rx="14" ry="11" fill="#b97a42"/><circle cy="-5" r="15" fill="#c98d55"/><ellipse cy="1" rx="7.4" ry="5.6" fill="#f3d9b4" stroke-width="1.6"/><path d="M-6 -8v1M6 -8v1" stroke-width="4"/><path d="M-2 -1h4l-2 2zM-3 4q3 2 6 0" stroke-width="1.6"/><path d="M0 12l-7 -4v8zM0 12l7 -4v8z" fill="#e23b4a" stroke-width="1.8"/>'),
  palmas: ico('<path d="M-13 20q-7 -8 -7 -16q0 -4 3 -4t4 4v-13q0 -4 3.4 -4t3.4 4v-4q0 -4 3.6 -4t3.6 4v3q0 -4 3.6 -4t3.6 4v5q0 -4 3.4 -4t3.4 4v12q0 9 -6 13z" fill="#ffdcc2"/><path d="M15 -20l5 -4M20 -13l6 -2M8 -24l1 -2" stroke="#ff9d2e" stroke-width="3"/>'),
}
export const NEED = {
  hambre: ico('<circle r="20" fill="#ffdcc2"/><path d="M-12 -6q4 -4 8 0M4 -6q4 -4 8 0" fill="none"/><path d="M-9 3h18q-2 10 -9 10t-9 -10z" fill="#b8344e"/><path d="M2 9q6 0 6 7q-1 5 -4 4t-4 -5z" fill="#ff8aa0" stroke-width="2"/>'),
  panal: ico('<path d="M-22 -4h44v8q-14 2 -14 14q0 4 -8 4t-8 -4q0 -12 -14 -14z" fill="#fff"/><path d="M-9 1q-4 -8 3 -8q-3 -7 4 -8q1 -5 6 -7q-1 5 2 6q6 3 2 8q6 1 2 9z" fill="#9a6a3a"/><path d="M-3 -5v1M4 -5v1" stroke-width="3"/><path d="M-19 -13q-4 -4 0 -8M18 -13q4 -4 0 -8" fill="none" stroke="#8fae3a"/>'),
  sueno: ico('<path d="M4 -20a20 20 0 1 0 15 27a16 16 0 1 1 -15 -27z" fill="#ffe27a"/><path d="M6 -8h9l-9 9h9M14 -21h7l-7 7h7" fill="none" stroke="#5a6ad8" stroke-width="3.4"/>'),
  aburrido: ico('<circle r="20" fill="#ffdcc2"/><path d="M-13 -7h10M3 -7h10" stroke-width="3.4"/><circle cx="-7" cy="-3" r="2.4" fill="#3a2a4a" stroke="none"/><circle cx="9" cy="-3" r="2.4" fill="#3a2a4a" stroke="none"/><path d="M-6 9q6 -4 12 -1" fill="none"/>'),
  gases: ico('<circle cx="-6" cy="4" r="14" fill="#bfeaff"/><circle cx="12" cy="-9" r="9" fill="#d6f3ff"/><circle cx="13" cy="13" r="6" fill="#d6f3ff"/><path d="M-13 -1q2 -5 6 -5M8 -13q2 -2 4 -2" fill="none" stroke="#fff" stroke-width="3.4"/>'),
  llanto: ico('<circle r="20" fill="#ffc9b0"/><path d="M-13 -7l8 3l-8 3M13 -7l-8 3l8 3" fill="none"/><path d="M-8 6q8 -6 16 0q0 10 -8 10t-8 -10z" fill="#a83250"/><path d="M-15 3q-5 8 0 11q5 -3 0 -11zM15 3q-5 8 0 11q5 -3 0 -11z" fill="#6cc8ff" stroke-width="1.8"/>'),
}

// habitación (el suelo queda siempre abajo)
export const ROOM = uri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 390 640" preserveAspectRatio="xMidYMax slice">
  <defs><linearGradient id="w" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#3a3478"/><stop offset="1" stop-color="#6a5ab0"/></linearGradient><radialGradient id="l"><stop offset="0" stop-color="#ffdf8a" stop-opacity=".75"/><stop offset="1" stop-color="#ffcf6a" stop-opacity="0"/></radialGradient></defs>
  <rect width="390" height="470" fill="url(#w)"/>
  <g fill="#fff" opacity=".13">${Array.from({ length: 48 }, (_, i) => { const x = 24 + (i % 6) * 68 + (Math.floor(i / 6) % 2) * 34, y = 26 + Math.floor(i / 6) * 56; return i % 3 ? `<path d="M${x} ${y - 7}l2 4.6 5 .7 -3.6 3.5 .9 5 -4.3 -2.4 -4.3 2.4 .9 -5 -3.6 -3.5 5 -.7z"/>` : `<path d="M${x - 11} ${y + 5}a5 5 0 0 1 1 -9 a7 7 0 0 1 13 0 a5 5 0 0 1 1 9z"/>` }).join('')}</g>
  <rect y="398" width="390" height="74" fill="#8f7fd0"/><rect y="392" width="390" height="9" rx="4" fill="#e9defc"/>${Array.from({ length: 9 }, (_, i) => `<rect x="${6 + i * 43}" y="410" width="33" height="52" rx="5" fill="#a294de"/>`).join('')}
  <rect y="470" width="390" height="170" fill="#b98052"/>${[492, 520, 552, 590].map(y => `<path d="M0 ${y}H390" stroke="#8f5d38" stroke-width="2" opacity=".55"/>`).join('')}${[[60, 470, 22], [190, 470, 22], [320, 470, 22], [120, 492, 28], [260, 492, 28], [40, 520, 32], [200, 520, 32], [350, 520, 32], [110, 552, 38], [290, 552, 38]].map(([x, y, h]) => `<path d="M${x} ${y}v${h}" stroke="#8f5d38" stroke-width="2" opacity=".55"/>`).join('')}
  <g ${L}>
    <!-- cómoda con lámpara y peluches -->
    <rect x="-10" y="394" width="92" height="92" rx="6" fill="#f3c792"/><rect x="0" y="406" width="72" height="30" rx="4" fill="#ffe3bd"/><rect x="0" y="444" width="72" height="30" rx="4" fill="#ffe3bd"/><circle cx="36" cy="421" r="3.4" fill="#e23b4a"/><circle cx="36" cy="459" r="3.4" fill="#e23b4a"/><rect x="-14" y="388" width="102" height="9" rx="4" fill="#e0a866"/>
    <path d="M18 388q-6 -14 6 -20q12 6 6 20z" fill="#7cc8f2"/><path d="M6 370L14 342H34L42 370Z" fill="#ffe27a"/>
    <!-- abeto y regalos -->
    <rect x="340" y="466" width="12" height="16" fill="#8b5a34"/><path d="M346 356L372 404H362L382 438H370L392 472H300L322 438H310L330 404H320Z" fill="#2f9a62"/><path d="M346 344l4 9 10 1 -7 7 2 10 -9 -5 -9 5 2 -10 -7 -7 10 -1z" fill="#ffd23f"/>
    <circle cx="338" cy="400" r="4.6" fill="#ff5d6c"/><circle cx="356" cy="418" r="4.6" fill="#ffd23f"/><circle cx="334" cy="436" r="4.6" fill="#4dc8ff"/><circle cx="364" cy="452" r="4.6" fill="#ff8be0"/><circle cx="326" cy="462" r="4.6" fill="#ffd23f"/>
    <rect x="286" y="470" width="30" height="24" rx="2" fill="#e23b4a"/><path d="M301 470v24" stroke="#ffe27a" stroke-width="6"/><rect x="354" y="476" width="34" height="26" rx="2" fill="#4a97ff"/><path d="M371 476v26" stroke="#fff" stroke-width="6"/>
    <!-- cubos ABC y pelota -->
    <rect x="22" y="488" width="24" height="24" rx="3" fill="#ff8aa6"/><rect x="50" y="494" width="24" height="24" rx="3" fill="#7dd8a0"/><circle cx="14" cy="528" r="13" fill="#ffd23f"/><path d="M2 524q12 8 24 0" fill="none"/>
  </g>
  <g font-family="system-ui,sans-serif" font-weight="900" font-size="16" fill="#fff" text-anchor="middle"><text x="34" y="506">L</text><text x="62" y="512">E</text></g>
  <circle cx="24" cy="356" r="72" fill="url(#l)"/>
  <ellipse cx="195" cy="566" rx="170" ry="46" fill="#3a2a4a" opacity=".25"/><ellipse cx="195" cy="560" rx="168" ry="44" fill="#fff"/><ellipse cx="195" cy="560" rx="160" ry="40" fill="#ff9fb8"/><ellipse cx="195" cy="560" rx="132" ry="31" fill="none" stroke="#fff" stroke-width="5" stroke-dasharray="3 12" stroke-linecap="round"/><ellipse cx="195" cy="560" rx="106" ry="23" fill="#ffc4d4"/>
</svg>`)
// ventana con la costa de Vélez: de noche y amaneciendo
const win = (day) => uri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 118"><defs><linearGradient id="s" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${day ? '#6ec6ff' : '#101a4a'}"/><stop offset="1" stop-color="${day ? '#ffd9a0' : '#4a4a9a'}"/></linearGradient><clipPath id="c"><path d="M10 104V48Q10 8 50 8Q90 8 90 48V104Z"/></clipPath></defs>
  <g clip-path="url(#c)"><rect width="100" height="118" fill="url(#s)"/>${day ? '<circle cx="62" cy="72" r="26" fill="#fff3b0" opacity=".6"/><circle cx="62" cy="72" r="15" fill="#ffd23f"/>' : '<circle cx="68" cy="34" r="17" fill="#fff6d5" opacity=".25"/><circle cx="68" cy="34" r="10" fill="#fff6d5"/><g fill="#fff"><circle cx="28" cy="30" r="1.4"/><circle cx="40" cy="20" r="1.2"/><circle cx="24" cy="50" r="1.3"/><circle cx="48" cy="44" r="1.3"/><circle cx="80" cy="58" r="1.2"/></g>'}
  <rect y="78" width="100" height="30" fill="${day ? '#3fa3d8' : '#22337a'}"/><path d="M50 84h24M56 91h14M20 88h14" stroke="#fff" stroke-width="2" opacity=".55"/><path d="M0 84Q14 74 34 82L36 108H0Z" fill="${day ? '#8fbf72' : '#1a1f4e'}"/><path d="M15 80l2 -24h8l2 24z" fill="${day ? '#fff' : '#cfd6f4'}"/><rect x="16" y="49" width="10" height="7" fill="#ffd23f"/><path d="M14 49l7 -7 7 7z" fill="#e23b4a"/></g>
  <g fill="none" stroke="#3a2a4a" stroke-linejoin="round"><path d="M10 104V48Q10 8 50 8Q90 8 90 48V104Z" stroke-width="12"/><path d="M50 8V104M10 58H90" stroke-width="7"/></g><g fill="none" stroke="#fff3dc" stroke-linejoin="round"><path d="M10 104V48Q10 8 50 8Q90 8 90 48V104Z" stroke-width="7.6"/><path d="M50 8V104M10 58H90" stroke-width="3.4"/></g><rect x="2" y="102" width="96" height="11" rx="4" fill="#fff3dc" stroke="#3a2a4a" stroke-width="2.4"/>
</svg>`)
export const NIGHT = win(false), DAY = win(true)
