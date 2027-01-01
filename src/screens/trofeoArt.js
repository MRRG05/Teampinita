// Dibujo de un trofeo: una bola de Navidad de cristal sobre su peana. Bronce sin asas, plata con asas y oro con asas y estrella.
// Va como imagen (data URI) porque el modo oscuro forzado de algunos móviles cambia los colores del SVG suelto. El emoji se pone encima.
const METAL = [['#97808c', '#6b5361', '#452f3b'], ['#ffd9b0', '#cf8143', '#7d4117'], ['#ffffff', '#bcc7d6', '#66758a'], ['#fff6bf', '#ffc93a', '#a96c00']]
const GLASS = { fiel: ['#ff9aa2', '#d9213b', '#7d0b1c'], juego: ['#9df5bf', '#1f9d58', '#0b4f29'], trivial: ['#a9dcff', '#2f7fd1', '#123f7a'], tuyo: ['#ffe9a3', '#e8892b', '#8f3f07'], secreto: ['#d9b8ff', '#7a3fc4', '#35126b'] }
const cache = {}
export function trofeoSrc(tier, cat) {
  const k = `${tier}-${tier ? cat : ''}`
  if (cache[k]) return cache[k]
  const [a, b, c] = METAL[tier], [x, y, z] = tier ? GLASS[cat] : ['#6d5663', '#4c3743', '#33212c']
  const asa = (d) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="8.5" stroke-linecap="round"/><path d="${d}" fill="none" stroke="url(#m)" stroke-width="5.5" stroke-linecap="round"/>`
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 118"><defs>
<linearGradient id="m" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset=".5" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>
<linearGradient id="p" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${b}"/><stop offset=".3" stop-color="${a}"/><stop offset="1" stop-color="${c}"/></linearGradient>
<radialGradient id="g" cx="36%" cy="28%" r="80%"><stop offset="0" stop-color="${x}"/><stop offset=".5" stop-color="${y}"/><stop offset="1" stop-color="${z}"/></radialGradient></defs>
${tier > 1 ? asa('M19 38 C0 32 1 64 23 68') + asa('M81 38 C100 32 99 64 77 68') : ''}
<path d="M43 84 h14 l3 14 h-20z" fill="url(#p)"/><rect x="31" y="96" width="38" height="7" rx="3" fill="url(#p)"/><rect x="25" y="102" width="50" height="13" rx="3.5" fill="${tier ? '#5b2a16' : '#3d2932'}"/><rect x="25" y="102" width="50" height="4" rx="2" fill="${tier ? '#8a4a26' : '#533b46'}"/>${tier ? `<rect x="38" y="107" width="24" height="5" rx="1.5" fill="${b}"/>` : ''}
${tier === 3 ? `<path d="M50 -1 l4.3 9 9.9 1.3 -7.2 6.9 1.8 9.8 -8.8 -4.8 -8.8 4.8 1.8 -9.8 -7.2 -6.9 9.9 -1.3z" fill="url(#m)" stroke="${c}" stroke-width="1.6" stroke-linejoin="round"/>` : `<circle cx="50" cy="9" r="4.6" fill="none" stroke="url(#m)" stroke-width="3"/><rect x="43" y="12" width="14" height="8" rx="2.5" fill="url(#p)"/>`}
<circle cx="50" cy="53" r="36" fill="url(#m)" stroke="${c}" stroke-width="1.5"/><circle cx="50" cy="53" r="30" fill="url(#g)" stroke="${c}" stroke-opacity=".7" stroke-width="1.5"/>
<ellipse cx="38" cy="35" rx="12" ry="6.5" transform="rotate(-32 38 35)" fill="#fff" opacity="${tier ? 0.55 : 0.12}"/>
${tier ? '<path d="M50 88 C42 78 32 80 28 87 C36 92 44 92 50 88z M50 88 C58 78 68 80 72 87 C64 92 56 92 50 88z" fill="#23854a" stroke="#0e4a26" stroke-width="1.4"/><circle cx="46.500" cy="87" r="3.700" fill="#ff4456"/><circle cx="53.500" cy="87" r="3.700" fill="#e0203a"/><circle cx="50" cy="82.500" r="3.700" fill="#ff5c6c"/>' : ''}
</svg>`
  return (cache[k] = `data:image/svg+xml,${encodeURIComponent(svg)}`)
}

// Paquete del que sale cada trofeo nuevo: caja y tapa por separado
const svgUri = (t) => `data:image/svg+xml,${encodeURIComponent(t)}`
export const CAJA = svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 130"><defs><linearGradient id="a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f0384f"/><stop offset="1" stop-color="#8f0f24"/></linearGradient><linearGradient id="r" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffe58a"/><stop offset="1" stop-color="#d9971a"/></linearGradient></defs><rect x="18" y="4" width="164" height="122" rx="10" fill="url(#a)"/><g fill="#fff" opacity=".22"><circle cx="46" cy="36" r="6"/><circle cx="60" cy="86" r="6"/><circle cx="142" cy="40" r="6"/><circle cx="158" cy="92" r="6"/><circle cx="38" cy="110" r="4"/><circle cx="136" cy="110" r="4"/></g><rect x="86" y="4" width="28" height="122" fill="url(#r)"/><rect x="18" y="4" width="164" height="12" fill="#000" opacity=".2"/></svg>`)
export const TAPA = svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 90"><defs><linearGradient id="a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff5a6e"/><stop offset="1" stop-color="#c01a33"/></linearGradient><linearGradient id="r" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff0ae"/><stop offset="1" stop-color="#d9971a"/></linearGradient></defs><path d="M100 50 C70 4 26 10 40 36 C50 52 84 52 100 50z M100 50 C130 4 174 10 160 36 C150 52 116 52 100 50z" fill="url(#r)" stroke="#a56a08" stroke-width="3"/><rect x="8" y="48" width="184" height="36" rx="9" fill="url(#a)"/><rect x="84" y="48" width="32" height="36" fill="url(#r)"/><circle cx="100" cy="46" r="12" fill="#ffd45a" stroke="#a56a08" stroke-width="3"/></svg>`)
