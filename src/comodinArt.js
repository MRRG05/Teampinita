// La carta del comodín: una piña con gorro de bufón. Va como imagen (no como SVG suelto) porque el modo oscuro forzado de algunos móviles la oscurecería
const uri = (s) => `data:image/svg+xml,${encodeURIComponent(s)}`
const cascabel = (x, y) => `<circle cx="${x}" cy="${y}" r="9" fill="url(#o)" stroke="#8a5200" stroke-width="2.5"/><path d="M${x - 5} ${y + 1}h10M${x} ${y + 1}v5" stroke="#8a5200" stroke-width="2" stroke-linecap="round"/>`
const rayas = [-60, -36, -12, 12, 36, 60, 84].map((d) => `<path d="M${60 + d} 250L${150 + d} 130M${140 + d} 250L${50 + d} 130"/>`).join('')
const esquina = '<g transform="translate(25 40)"><path d="M0-15l4.4 9.3 10.2 1.3-7.5 7 1.9 10.1L0 7.7l-9 5 1.9-10.1-7.5-7 10.2-1.3z" fill="#b3172e"/></g>'
export const COMODIN = uri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 280"><defs>
<linearGradient id="c" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fffdf5"/><stop offset="1" stop-color="#fdebc4"/></linearGradient>
<radialGradient id="o" cx=".35" cy=".3" r=".8"><stop stop-color="#fff2ae"/><stop offset=".6" stop-color="#f4bd36"/><stop offset="1" stop-color="#c47a0c"/></radialGradient>
<radialGradient id="p" cx=".38" cy=".3" r=".85"><stop stop-color="#ffe88a"/><stop offset=".6" stop-color="#f6b82e"/><stop offset="1" stop-color="#d07c10"/></radialGradient>
<clipPath id="k"><ellipse cx="100" cy="190" rx="49" ry="57"/></clipPath></defs>
<rect x="3" y="3" width="194" height="274" rx="20" fill="url(#c)" stroke="#d99a1c" stroke-width="6"/><rect x="13" y="13" width="174" height="254" rx="12" fill="none" stroke="#b3172e" stroke-width="2" opacity=".55"/>
${esquina}<g transform="rotate(180 100 140)">${esquina}</g>
<ellipse cx="100" cy="190" rx="49" ry="57" fill="url(#p)"/><g clip-path="url(#k)" stroke="#b9650a" stroke-width="2.6" opacity=".42" fill="none">${rayas}</g><ellipse cx="100" cy="190" rx="49" ry="57" fill="none" stroke="#7d4306" stroke-width="4"/>
<path d="M52 158C40 128 26 118 27 90c22 2 36 12 45 28 2-26 12-46 28-60 16 14 26 34 28 60 9-16 23-26 45-28 1 28-13 38-25 68-30-14-66-14-96 0z" fill="#b3172e" stroke="#5f0a18" stroke-width="4" stroke-linejoin="round"/>
<path d="M72 118c2-26 12-46 28-60 16 14 26 34 28 60 1 10-2 20-7 30-14-3-28-3-42 0-5-10-8-20-7-30z" fill="#1f7a48" stroke="#0c3d25" stroke-width="4" stroke-linejoin="round"/>
<path d="M50 160c32-16 68-16 100 0l-3 13c-30-14-64-14-94 0z" fill="url(#o)" stroke="#8a5200" stroke-width="3.5" stroke-linejoin="round"/>
${cascabel(27, 88)}${cascabel(173, 88)}${cascabel(100, 54)}
<ellipse cx="82" cy="192" rx="9" ry="11" fill="#fff" stroke="#3a1c05" stroke-width="3"/><circle cx="84" cy="194" r="5" fill="#3a1c05"/><circle cx="86" cy="191" r="1.8" fill="#fff"/>
<path d="M109 193q9-9 18 0" stroke="#3a1c05" stroke-width="4.5" fill="none" stroke-linecap="round"/>
<circle cx="70" cy="211" r="7" fill="#ff6b5e" opacity=".5"/><circle cx="130" cy="211" r="7" fill="#ff6b5e" opacity=".5"/>
<path d="M80 211q20 24 42-2-3 28-22 28-16 0-20-26z" fill="#7a1020" stroke="#3a1c05" stroke-width="3.5" stroke-linejoin="round"/><path d="M90 229q10-7 19 0-9 9-19 0z" fill="#ff7d8b"/>
</svg>`)
