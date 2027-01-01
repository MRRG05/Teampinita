// Embolioman (el malo del día de Esther) para el jefe final: un coágulo gamberro con antifaz, capa y botín robado.
// SVG cargados como <img> para pintarlos en canvas (el modo oscuro del móvil no los toca).

// phase 0 = el ladrón de regalos, 1 = el trombo (dentro de la arteria), 2 = EMBOLIOMAN FINAL (con la estrella del árbol)
export function emboliomanSVG(phase = 0, mood = 'normal', saco = true) {
  const rage = mood === 'rage', hurt = mood === 'hurt'
  const body = rage ? ['#ff9a6a', '#d0180f', '#4a0006'] : phase === 1 ? ['#ff6b7f', '#a50d26', '#3d0010'] : ['#ff7a8a', '#c8102e', '#5e0014']
  const cape = ['#4b1a7a', '#2a1a4a', '#3a0f5c'][phase]
  const trim = ['#b48cff', '#ff5a6e', '#ffd23f'][phase]
  const eyes = hurt
    ? `<path d="M68 86 L80 96 M80 86 L68 96 M120 86 L132 96 M132 86 L120 96" stroke="#fff" stroke-width="4.5" stroke-linecap="round"/>`
    : `<path d="M60 88 L88 94 L64 100 Z" fill="${rage ? '#ffe066' : '#fff'}"/><path d="M140 88 L112 94 L136 100 Z" fill="${rage ? '#ffe066' : '#fff'}"/>`
  const mouth = hurt
    ? `<path d="M78 124 Q86 116 94 124 Q102 132 110 124 Q118 116 124 124" stroke="#2a0008" stroke-width="5" fill="none" stroke-linecap="round"/>`
    : `<path d="M70 116 Q100 ${rage ? 156 : 146} 130 116 Q100 128 70 116 Z" fill="#2a0008"/>
       <path d="M78 119 L83 128 L88 121 L94 131 L100 122 L106 131 L112 121 L117 128 L122 119 Z" fill="#fff"/>`
  const veins = phase === 1 ? `<path d="M52 120 Q62 112 60 100 M148 120 Q140 110 144 98 M88 150 Q96 142 92 134" stroke="#6a0016" stroke-width="3" fill="none" opacity=".6"/>` : ''
  const head = phase === 2
    ? `<path d="M100 2 L111 30 L141 30 L117 47 L126 76 L100 59 L74 76 L83 47 L59 30 L89 30 Z" fill="#ffd23f" stroke="#c98a00" stroke-width="3" stroke-linejoin="round"/>
       <path d="M100 18 L104 32 L96 32 Z" fill="#fff6c0"/>`
    : `<path d="M52 58 Q72 0 138 24 L126 52 Z" fill="#e0303f"/>
       <circle cx="140" cy="22" r="9" fill="#fff"/>
       <rect x="46" y="48" width="92" height="16" rx="8" fill="#fff" transform="rotate(-8 92 56)"/>`
  const lights = phase === 2 ? `<path d="M40 128 Q100 168 160 128" stroke="#2f7a3a" stroke-width="3" fill="none"/>
       ${[[52, 138, '#ff5a6e'], [72, 150, '#ffe066'], [100, 156, '#7fd3ff'], [128, 150, '#7dffb0'], [148, 138, '#ff9de2']].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="5" fill="${c}"/>`).join('')}` : ''
  // botín: saco con los regalos del podio
  const sack = `<g transform="rotate(${phase === 1 ? 14 : -10} 160 150)">
       <path d="M140 132 Q130 176 150 186 L184 186 Q200 176 188 132 Q164 122 140 132 Z" fill="#8a5a2b" stroke="#5c3616" stroke-width="3"/>
       <path d="M142 132 Q164 142 186 132" stroke="#5c3616" stroke-width="4" fill="none"/>
       <circle cx="164" cy="160" r="12" fill="#ffd23f" stroke="#c98a00" stroke-width="2.5"/>
       <text x="164" y="165" text-anchor="middle" font-family="system-ui" font-weight="900" font-size="13" fill="#8a5a00">1</text>
       <rect x="150" y="116" width="14" height="14" rx="2" fill="#ff5a6e"/><rect x="155" y="116" width="4" height="14" fill="#ffe066"/>
       <rect x="166" y="112" width="16" height="18" rx="2" fill="#7fd3ff"/><rect x="172" y="112" width="4" height="18" fill="#fff"/>
     </g>`
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="400" height="400">
  <defs>
    <radialGradient id="eb" cx="38%" cy="32%" r="70%"><stop offset="0" stop-color="${body[0]}"/><stop offset=".55" stop-color="${body[1]}"/><stop offset="1" stop-color="${body[2]}"/></radialGradient>
    <radialGradient id="ea" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffcc33" stop-opacity=".8"/><stop offset=".6" stop-color="#ff4d00" stop-opacity=".35"/><stop offset="1" stop-color="#ff0000" stop-opacity="0"/></radialGradient>
  </defs>
  ${rage ? '<circle cx="100" cy="108" r="98" fill="url(#ea)"/>' : ''}
  <path d="M58 72 Q4 150 22 196 L178 196 Q196 150 142 72 Z" fill="${cape}"/>
  <path d="M22 196 Q100 176 178 196" stroke="${trim}" stroke-width="6" fill="none"/>
  <path d="M46 132 Q26 140 22 120" stroke="${body[1]}" stroke-width="14" fill="none" stroke-linecap="round"/>
  <circle cx="22" cy="118" r="9" fill="${body[1]}"/>
  <path d="M100 40 C150 40 166 78 162 112 C158 150 132 172 100 172 C66 172 40 150 38 112 C36 76 52 40 100 40 Z" fill="url(#eb)"/>
  <path d="M44 102 Q30 98 34 86 M160 104 Q174 98 168 86" stroke="${body[1]}" stroke-width="8" fill="none" stroke-linecap="round"/>
  ${veins}
  <ellipse cx="76" cy="62" rx="16" ry="9" fill="#fff" opacity=".35" transform="rotate(-25 76 62)"/>
  <path d="M42 86 Q100 66 158 86 L154 106 Q100 92 46 106 Z" fill="#111"/>
  ${eyes}
  ${mouth}
  ${lights}
  ${head}
  <path d="M150 150 Q170 150 172 134" stroke="${body[1]}" stroke-width="14" fill="none" stroke-linecap="round"/>
  ${saco ? sack : ''}
  <ellipse cx="80" cy="182" rx="14" ry="7" fill="${body[2]}"/><ellipse cx="120" cy="182" rx="14" ry="7" fill="${body[2]}"/>
</svg>`
}

// Antes de descubrirse: la túnica negra con dos ojos rojos (como en «Equipaje perdido») y el mismo saco. 'vacia' es la capucha suelta, al caerse.
export function capuchaSVG(mood = 'normal') {
  const ojos = mood === 'hurt'
    ? '<path d="M72 74 L88 90 M88 74 L72 90 M112 74 L128 90 M128 74 L112 90" stroke="#ff3b30" stroke-width="5" stroke-linecap="round"/>'
    : `<g fill="#ff2b22" opacity=".28"><ellipse cx="80" cy="82" rx="24" ry="16"/><ellipse cx="120" cy="82" rx="24" ry="16"/></g>
       <path d="M96 90 Q84 68 62 70 Q74 98 96 90 Z M104 90 Q116 68 138 70 Q126 98 104 90 Z" fill="#ff2b22"/><ellipse cx="79" cy="82" rx="3" ry="7" fill="#ffd9a0"/><ellipse cx="121" cy="82" rx="3" ry="7" fill="#ffd9a0"/>`
  const saco = `<g transform="rotate(-10 160 150)"><path d="M140 132 Q130 176 150 186 L184 186 Q200 176 188 132 Q164 122 140 132 Z" fill="#8a5a2b" stroke="#5c3616" stroke-width="3"/>
       <path d="M142 132 Q164 142 186 132" stroke="#5c3616" stroke-width="4" fill="none"/><circle cx="164" cy="160" r="12" fill="#ffd23f" stroke="#c98a00" stroke-width="2.5"/>
       <text x="164" y="165" text-anchor="middle" font-family="system-ui" font-weight="900" font-size="13" fill="#8a5a00">1</text>
       <rect x="150" y="116" width="14" height="14" rx="2" fill="#ff5a6e"/><rect x="155" y="116" width="4" height="14" fill="#ffe066"/><rect x="166" y="112" width="16" height="18" rx="2" fill="#7fd3ff"/><rect x="172" y="112" width="4" height="18" fill="#fff"/></g>`
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="400" height="400">
  <path d="M100 8 C158 12 168 66 168 100 Q176 150 194 186 Q180 172 164 188 Q148 172 132 190 Q116 174 100 190 Q84 174 68 190 Q52 172 36 188 Q20 172 6 186 Q24 150 32 100 C32 66 42 12 100 8 Z" fill="#0b0914" stroke="#8fa6ff" stroke-width="5" stroke-linejoin="round"/>
  <path d="M56 118 Q50 150 40 172 M144 118 Q150 146 158 168 M100 140 L100 178" stroke="#241d3c" stroke-width="5" fill="none" stroke-linecap="round"/>
  <ellipse cx="100" cy="80" rx="46" ry="50" fill="${mood === 'vacia' ? '#1c1730' : '#000'}"/>
  ${mood === 'vacia' ? '' : ojos + saco}
</svg>`
}

const toImg = (svg) => { const i = new Image(); i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); return i }

export function loadEmbolioArt() {
  return { vencido: toImg(emboliomanSVG(0, 'hurt', false)), capucha: { normal: toImg(capuchaSVG()), hurt: toImg(capuchaSVG('hurt')), vacia: toImg(capuchaSVG('vacia')) }, boss: [0, 1, 2].map((p) => ({ normal: toImg(emboliomanSVG(p, 'normal')), hurt: toImg(emboliomanSVG(p, 'hurt')), rage: toImg(emboliomanSVG(p, 'rage')) })) }
}
