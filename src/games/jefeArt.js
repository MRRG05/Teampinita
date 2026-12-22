// Dibujos del jefe final: Miguel en chibi (3 trajes, normal / dolorido / furioso) y la piñita del grupo.
// Se generan como SVG y se cargan como <img> para pintarlos en el canvas (así el modo oscuro del móvil no los toca).

import { miguelHead } from './miguelArt'

const SKIN = '#f3c8a2'

// phase 0 = profe de informática (sudadera), 1 = opositor con plaza (traje), 2 = ingeniero biomédico (bata y corona)
export function miguelSVG(phase = 0, mood = 'normal', crown = true) {
  const cape = [['#1d4ea3', '#7fb2ff'], ['#9c1b2c', '#ff8a8a'], ['#4b1f7a', '#ffcc33']][phase]
  const top = ['#2b3556', '#2a2c38', '#f4f7fb'][phase]
  const sleeve = ['#2b3556', '#2a2c38', '#e6ebf2'][phase]
  const rage = mood === 'rage'
  let torso = ''
  if (phase === 0) torso = `
    <path d="M74 130 Q100 150 126 130" stroke="#1d2540" stroke-width="7" fill="none" stroke-linecap="round"/>
    <path d="M92 140 v16 M108 140 v16" stroke="#e8ecf5" stroke-width="2.5" stroke-linecap="round"/>
    <text x="100" y="183" text-anchor="middle" font-family="monospace" font-weight="900" font-size="19" fill="#7dffb0">&lt;/&gt;</text>
    <path d="M78 190 Q100 198 122 190" stroke="#1d2540" stroke-width="3" fill="none"/>`
  if (phase === 1) torso = `
    <path d="M86 126 L100 152 L114 126 Z" fill="#fff"/>
    <path d="M100 134 L94 141 L100 176 L106 141 Z" fill="#d32f3f"/>
    <path d="M84 128 L98 160 M116 128 L102 160" stroke="#15161d" stroke-width="3"/>
    <rect x="114" y="156" width="20" height="13" rx="3" fill="#2f9a63"/>
    <text x="124" y="166" text-anchor="middle" font-family="system-ui" font-weight="900" font-size="10" fill="#fff">✓</text>`
  if (phase === 2) torso = `
    <path d="M86 126 L100 150 L114 126 Z" fill="#7fd1c7"/>
    <path d="M84 128 L98 168 L98 206 M116 128 L102 168 L102 206" stroke="#c9d2de" stroke-width="3" fill="none"/>
    <path d="M86 128 Q76 162 96 172 M114 128 Q124 162 104 172" stroke="#4a4f5a" stroke-width="3.5" fill="none"/>
    <circle cx="100" cy="177" r="6.5" fill="#cfd6df" stroke="#5a606b" stroke-width="2"/>
    <rect x="70" y="160" width="20" height="9" rx="2" fill="#fff" stroke="#9aa6b5"/>
    <text x="80" y="167" text-anchor="middle" font-family="system-ui" font-weight="800" font-size="6" fill="#1d4ea3">ING.</text>
    <path d="M118 176 h14 v14 h-14 z" fill="none" stroke="#c9d2de" stroke-width="2"/>
    <path d="M122 172 v8 M127 170 v10" stroke="#d32f3f" stroke-width="2.5" stroke-linecap="round"/>`
  // objeto en la mano derecha
  const prop = [
    `<g transform="rotate(-35 160 120)"><rect x="155" y="92" width="9" height="40" rx="3" fill="#d6202f"/><rect x="155" y="92" width="9" height="9" rx="2" fill="#8a0f19"/><path d="M155 132 L159.5 142 L164 132Z" fill="#f3d9b0"/></g>`,
    `<g transform="rotate(12 160 118)"><rect x="144" y="96" width="34" height="42" rx="4" fill="#b8862b" stroke="#6e4c12" stroke-width="2.5"/><rect x="148" y="100" width="26" height="12" fill="#fff4d6"/><text x="161" y="110" text-anchor="middle" font-family="system-ui" font-weight="900" font-size="9" fill="#9c1b2c">BOE</text><text x="161" y="128" text-anchor="middle" font-family="system-ui" font-weight="800" font-size="7" fill="#fff4d6">TEMARIO</text></g>`,
    `<g transform="rotate(-50 160 120)"><rect x="152" y="96" width="14" height="34" rx="3" fill="#e9f6ff" stroke="#7a8b9c" stroke-width="2"/><rect x="154" y="108" width="10" height="20" fill="#7fffd4" opacity=".8"/><rect x="157" y="84" width="4" height="12" fill="#7a8b9c"/><rect x="151" y="80" width="16" height="5" rx="2" fill="#7a8b9c"/><path d="M158.5 130 v16" stroke="#c0c8d2" stroke-width="2"/></g>`,
  ][phase]
  const hat = !crown ? ''
    : phase < 2
    ? `<path d="M46 56 Q58 6 118 6 Q160 8 176 44 Q160 34 150 48 Z" fill="#d62839"/>
       <path d="M128 8 Q160 6 176 44" stroke="#a51a2a" stroke-width="4" fill="none"/>
       <circle cx="176" cy="48" r="10" fill="#fff"/>
       <path d="M42 58 Q100 36 158 50" stroke="#fff" stroke-width="15" fill="none" stroke-linecap="round"/>`
    : `<path d="M60 44 L66 8 L84 30 L100 0 L116 30 L134 8 L140 44 Z" fill="#ffd23f" stroke="#c98a00" stroke-width="3" stroke-linejoin="round"/>
       <rect x="58" y="40" width="84" height="10" rx="4" fill="#ffcc1a" stroke="#c98a00" stroke-width="3"/>
       <circle cx="100" cy="28" r="5" fill="#e0283f"/><circle cx="76" cy="34" r="4" fill="#2f7bff"/><circle cx="124" cy="34" r="4" fill="#2f9a63"/>`
  const face = { normal: 'boss', hurt: 'hurt', rage: 'rage' }[mood]
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 230" width="400" height="460">
  <defs>
    <radialGradient id="au" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffe066" stop-opacity=".85"/><stop offset=".6" stop-color="#ff8a00" stop-opacity=".35"/><stop offset="1" stop-color="#ff3d00" stop-opacity="0"/></radialGradient>
    <linearGradient id="cp" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${cape[0]}"/><stop offset="1" stop-color="${cape[0]}" stop-opacity=".75"/></linearGradient>
  </defs>
  ${rage ? '<circle cx="100" cy="112" r="108" fill="url(#au)"/>' : ''}
  <path d="M60 130 Q18 186 26 228 L174 228 Q182 186 140 130 Z" fill="url(#cp)"/>
  <path d="M26 228 Q100 210 174 228" stroke="${cape[1]}" stroke-width="5" fill="none"/>
  <rect x="78" y="196" width="18" height="24" rx="6" fill="#20232e"/><rect x="104" y="196" width="18" height="24" rx="6" fill="#20232e"/>
  <ellipse cx="85" cy="222" rx="14" ry="6.5" fill="#111"/><ellipse cx="115" cy="222" rx="14" ry="6.5" fill="#111"/>
  <path d="M66 138 Q50 160 56 182" stroke="${sleeve}" stroke-width="15" fill="none" stroke-linecap="round"/>
  <path d="M134 138 Q154 148 158 124" stroke="${sleeve}" stroke-width="15" fill="none" stroke-linecap="round"/>
  <path d="M64 142 Q64 128 82 126 L118 126 Q136 128 136 142 L139 202 Q100 212 61 202 Z" fill="${top}" stroke="rgba(0,0,0,.18)" stroke-width="2"/>
  ${torso}
  <circle cx="56" cy="184" r="8" fill="${SKIN}"/>
  ${prop}
  <circle cx="158" cy="122" r="8" fill="${SKIN}"/>
  <path d="M86 118 h28 v10 q-14 10 -28 0z" fill="#dfa67c"/>
  <g transform="translate(100 81) scale(1.76) translate(-50 -50)">${miguelHead(face, { hat: crown })}</g>
  ${hat}
  ${mood === 'hurt' ? '<path d="M152 62 Q158 72 152 78 Q146 72 152 62Z" fill="#7fd3ff"/>' : ''}
</svg>`
}

// La piñita del Team Piñita (la jugadora / el jugador)
export function pinaSVG() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 124" width="200" height="248">
  <defs>
    <radialGradient id="pb" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#fff2a0"/><stop offset=".55" stop-color="#ffd23f"/><stop offset="1" stop-color="#f0a500"/></radialGradient>
    <clipPath id="pc"><ellipse cx="50" cy="80" rx="33" ry="38"/></clipPath>
  </defs>
  <path d="M50 46 Q34 22 22 20 Q38 30 42 48 Z" fill="#2fa35f"/>
  <path d="M50 46 Q66 22 78 20 Q62 30 58 48 Z" fill="#2fa35f"/>
  <path d="M50 48 Q40 14 50 2 Q60 14 50 48 Z" fill="#5fd38a"/>
  <path d="M50 48 Q30 30 16 34 Q34 38 44 52 Z M50 48 Q70 30 84 34 Q66 38 56 52 Z" fill="#1f8a4c"/>
  <ellipse cx="50" cy="80" rx="33" ry="38" fill="url(#pb)"/>
  <g clip-path="url(#pc)" stroke="#e09400" stroke-width="2" opacity=".55">
    <path d="M0 60 L60 120 M14 44 L84 114 M30 40 L100 110 M-14 74 L40 128 M70 40 L10 100 M90 48 L28 110 M100 66 L50 116 M54 40 L0 94"/>
  </g>
  <ellipse cx="38" cy="78" rx="5" ry="6.5" fill="#2a1a10"/><ellipse cx="62" cy="78" rx="5" ry="6.5" fill="#2a1a10"/>
  <circle cx="40" cy="75.5" r="2" fill="#fff"/><circle cx="64" cy="75.5" r="2" fill="#fff"/>
  <path d="M42 90 Q50 98 58 90" stroke="#2a1a10" stroke-width="3" fill="none" stroke-linecap="round"/>
  <ellipse cx="29" cy="89" rx="6" ry="4" fill="#ff7a8a" opacity=".6"/><ellipse cx="71" cy="89" rx="6" ry="4" fill="#ff7a8a" opacity=".6"/>
  <path d="M20 100 Q50 112 80 100 L80 108 Q50 120 20 108 Z" fill="#d62839"/>
  <path d="M66 106 L74 122 L64 120 Z" fill="#d62839"/>
  <circle cx="86" cy="70" r="8" fill="#fff" stroke="#bcd3ea" stroke-width="2"/>
  <path d="M80 80 Q84 74 86 76" stroke="#f0a500" stroke-width="5" stroke-linecap="round" fill="none"/>
</svg>`
}

const toImg = (svg) => { const i = new Image(); i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); return i }

export function loadJefeArt() {
  const boss = [0, 1, 2].map((p) => ({ normal: toImg(miguelSVG(p, 'normal')), hurt: toImg(miguelSVG(p, 'hurt')), rage: toImg(miguelSVG(p, 'rage')) }))
  return { boss, beaten: toImg(miguelSVG(2, 'hurt', false)), pina: toImg(pinaSVG()) }
}
