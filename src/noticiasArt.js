// Dibujos de PiñaNews: la Señorita Piña, el plató y lo que sale en la pantalla. Van como imagen para que el modo oscuro forzado de algunos móviles no les cambie los colores.
const memo = {}
const uri = (k, caja, f) => (memo[k] ||= `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${caja}">${f()}</svg>`)}`)
const T = 'stroke="#3a1508" stroke-linecap="round" stroke-linejoin="round"', CAJA = '0 0 240 260'
const lin = (id, ...c) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${c.map((x, i) => `<stop offset="${i / (c.length - 1)}" stop-color="${x}"/>`).join('')}</linearGradient>`

// La Señorita Piña, por capas del mismo tamaño: cuerpo, cabeza (sin boca), bocas y párpados. Así habla y parpadea sin volver a dibujarse entera.
const hoja = (d, c = 'h') => `<path d="${d}" fill="url(#${c})" stroke="#14532b" stroke-width="2.600" stroke-linejoin="round"/>`
const nervio = (d) => `<path d="${d}" fill="none" stroke="#b9f0a8" stroke-opacity=".55" stroke-width="1.800" stroke-linecap="round"/>`
const MELENA = [
  // atrás
  hoja('M112 66C84 62 58 44 34 52c10-16 32-24 50-16C66 22 56 12 38 12 62 0 90 8 104 30Z', 'h2'), hoja('M128 66c28-4 54-22 78-14-10-16-32-24-50-16C174 22 184 12 202 12 178 0 150 8 136 30Z', 'h2'),
  hoja('M104 64C88 44 84 18 98-2c4 14 12 22 18 34ZM136 64c16-20 20-46 6-66-4 14-12 22-18 34Z', 'h2'),
  // los rizos de los lados, de peluquería
  hoja('M100 68C76 66 60 72 50 88 40 76 46 58 62 50c-10-2-20 0-28 6 6-18 28-26 46-18 14 6 22 18 26 28Z'), hoja('M140 68c24-2 40 4 50 20 10-12 4-30-12-38 10-2 20 0 28 6-6-18-28-26-46-18-14 6-22 18-26 28Z'),
  hoja('M120 70C102 54 98 26 120-10c22 36 18 64 0 80Z'), hoja('M122 72c-22-4-36-18-40-42 16 4 30 14 38 28 8-14 22-24 38-28-4 24-16 38-36 42Z'),
  nervio('M120 6v52M96 40c8 6 14 12 18 22M144 40c-8 6-14 12-18 22M58 48c14-2 26 4 34 14M182 48c-14-2-26 4-34 14'),
].join('')
const FLOR = `<g transform="translate(72 74) rotate(-18)">${[0, 72, 144, 216, 288].map((a) => `<path transform="rotate(${a})" d="M0 0C-10-6-11-18 0-21 11-18 10-6 0 0Z" fill="#ff3f6e" stroke="#8d0f38" stroke-width="2.200" stroke-linejoin="round"/>`).join('')}<circle r="5" fill="#ffd94f" stroke="#a96c00" stroke-width="1.800"/></g>`
const PIEL = () => { // la rejilla de rombos, con su puntito
  let r = ''; for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) { const cx = 60 + x * 15 + (y % 2) * 7.5, cy = 54 + y * 16; r += `<path d="M${cx} ${cy - 15}l7.500 15-7.500 15-7.500-15Z"/>` }
  return `<g fill="none" stroke="#c77a08" stroke-width="1.700" opacity=".42">${r}</g>`
}
export const pinaCuerpo = () => uri('cuerpo', CAJA, () => `<defs>${lin('ch', '#ff4f86', '#d5165a', '#8e0b3e')}${lin('pa', '#ffffff', '#e8edf7')}</defs>
<path d="M22 262c0-46 20-68 62-74h72c42 6 62 28 62 74Z" fill="url(#ch)" stroke="#4d0522" stroke-width="3.200"/>
<path d="M92 186l28 62 28-62Z" fill="#fff" stroke="#4d0522" stroke-width="2.200"/>
<path d="M88 186 66 206l16 6-6 11 44 39ZM152 186l22 20-16 6 6 11-44 39Z" fill="#b30f4a" stroke="#4d0522" stroke-width="2.600" stroke-linejoin="round"/>
<path d="M46 262c-1-18 3-32 12-42M194 262c1-18-3-32-12-42" fill="none" stroke="#4d0522" stroke-width="2.600" stroke-linecap="round" opacity=".7"/>
<g fill="#fff" stroke="#9aa3bd" stroke-width="1.300">${Array.from({ length: 11 }, (_, i) => { const a = Math.PI * (0.12 + 0.076 * i); return `<circle cx="${(120 - 34 * Math.cos(a)).toFixed(1)}" cy="${(180 + 20 * Math.sin(a)).toFixed(1)}" r="4.400"/>` }).join('')}</g>
<g transform="translate(172 226) scale(.62)"><path d="M0-10C-8-14-10-20-8-27c5 2 7 4 8 8 1-5 3-8 0-12 4 3 5 7 4 12 2-4 4-6 8-8 1 7-3 13-10 17Z" fill="#3fbf62" stroke="#14532b" stroke-width="2"/><ellipse cy="3" rx="11" ry="14" fill="#ffd23c" stroke="#8a5600" stroke-width="2.400"/><path d="M-9-3 9 9M9-3-9 9M-6 12 6 -6M6 12-6-6" stroke="#c98a10" stroke-width="1.600"/></g>`)
const CEJAS = { normal: 'M80 86q14-11 29-3M131 83q15-8 29 3', alegre: 'M79 82q15-13 31-3M130 79q16-10 31 3', picara: 'M80 90q14-7 29-3M131 77q15-14 30 2', pena: 'M80 90q14-4 27-14M133 76q13 10 27 14', sorpresa: 'M78 76q15-14 31-4M131 72q16-10 31 4' }
const ojo = (x, cara) => {
  const l = x < 120 ? -1 : 1, mira = cara === 'picara' ? 4 : 0, alto = cara === 'sorpresa' ? 16.500 : cara === 'picara' ? 12 : 14.500
  if (cara === 'alegre') return `<path d="M${x - 14} 114q14-17 28 0" fill="none" ${T} stroke-width="4.600"/><path d="M${x + l * 13} 111l${l * 8}-6M${x + l * 9} 105l${l * 7}-8" fill="none" ${T} stroke-width="3.200"/>`
  return `<ellipse cx="${x}" cy="112" rx="13.500" ry="${alto}" fill="#fff" ${T} stroke-width="2.400"/><circle cx="${x + mira}" cy="113" r="8" fill="#2f8f4e"/><circle cx="${x + mira}" cy="113" r="4.600" fill="#1c0d05"/><circle cx="${x + mira + 3}" cy="109" r="2.900" fill="#fff"/><circle cx="${x + mira - 3}" cy="117" r="1.500" fill="#fff"/>
<path d="M${x - 15} 108q15-${alto + 6} 30 0-15-${cara === 'picara' ? 2 : 9}-30 0Z" fill="#ff5fa0" ${T} stroke-width="2.400"/><path d="M${x + l * 14} 107l${l * 9}-5M${x + l * 12} 101l${l * 9}-8M${x + l * 7} 96l${l * 6}-9" fill="none" ${T} stroke-width="3.400"/>`
}
export const pinaCabeza = (cara = 'normal') => uri(`cab-${cara}`, CAJA, () => `<defs>${lin('h', '#7be07a', '#2fa352', '#136b34')}${lin('h2', '#3fae5c', '#1b7d40', '#0c4f27')}<radialGradient id="p" cx=".36" cy=".28" r=".85"><stop offset="0" stop-color="#fff3ac"/><stop offset=".5" stop-color="#ffcf3f"/><stop offset="1" stop-color="#e08f12"/></radialGradient><clipPath id="c"><ellipse cx="120" cy="122" rx="59" ry="65"/></clipPath></defs>
<ellipse cx="120" cy="122" rx="59" ry="65" fill="url(#p)"/><g clip-path="url(#c)">${PIEL()}</g><ellipse cx="120" cy="122" rx="59" ry="65" fill="none" stroke="#8a4c04" stroke-width="3.200"/>
<ellipse cx="120" cy="124" rx="48" ry="46" fill="#ffdc63" opacity=".72"/>${MELENA}${FLOR}
<g fill="#ff6f7d" opacity=".5"><ellipse cx="80" cy="139" rx="11" ry="7"/><ellipse cx="160" cy="139" rx="11" ry="7"/></g>${ojo(97, cara)}${ojo(143, cara)}
<path d="${CEJAS[cara]}" fill="none" ${T} stroke-width="4"/><path d="M116 131q4 3 8 0" fill="none" stroke="#b56a08" stroke-width="2.800" stroke-linecap="round"/><circle cx="151" cy="150" r="2.200" fill="#5a2208"/>
${[62, 178].map((x) => `<circle cx="${x}" cy="141" r="3" fill="#ffd45a" stroke="#8a5600" stroke-width="1.400"/><circle cx="${x}" cy="152" r="7.500" fill="#fff" stroke="#9aa3bd" stroke-width="1.600"/><circle cx="${x - 2}" cy="149.500" r="2.200" fill="#dfe6f5"/>`).join('')}`)
const LABIO = 'fill="#e01343" stroke="#7a0a26" stroke-width="2.200" stroke-linejoin="round"'
const BOCAS = {
  cerrada: `<path d="M101 150q8-7 14-4 5 2.500 10 0 6-3 14 4-8 13-19 13t-19-13Z" ${LABIO}/><path d="M103 151q17 6 34 0" fill="none" stroke="#7a0a26" stroke-width="2.400" stroke-linecap="round"/><path d="M112 157q8 3 14 0" fill="none" stroke="#ff8ca6" stroke-width="2" stroke-linecap="round"/>`,
  poco: `<path d="M102 149q8-7 13-4 5 2.500 10 0 5-3 13 4-6 18-18 18t-18-18Z" ${LABIO}/><path d="M107 151q13 4 26 0-4 11-13 11t-13-11Z" fill="#5c0a1e"/><path d="M109 152q11 3 22 0l-1.500 3.500q-9 2-19 0Z" fill="#fff"/>`,
  mucho: `<path d="M100 147q9-7 15-4 5 2.500 10 0 6-3 15 4-4 28-20 28t-20-28Z" ${LABIO}/><path d="M105 149q15 5 30 0-3 21-15 21t-15-21Z" fill="#5c0a1e"/><path d="M107 150q13 4 26 0l-1.500 5q-11 3-23 0Z" fill="#fff"/><path d="M111 166q9-7 18 0-4 4-9 4t-9-4Z" fill="#ff7f8d"/>`,
  oh: `<ellipse cx="120" cy="156" rx="12" ry="13" ${LABIO}/><ellipse cx="120" cy="156" rx="6.500" ry="8" fill="#5c0a1e"/>`,
}
export const pinaBoca = (k) => uri(`boca-${k}`, CAJA, () => BOCAS[k])
export const pinaParpados = () => uri('parp', CAJA, () => [97, 143].map((x) => { const l = x < 120 ? -1 : 1; return `<ellipse cx="${x}" cy="111" rx="15.500" ry="17" fill="#ff5fa0" ${T} stroke-width="2.400"/><path d="M${x - 15} 114q15 11 30 0" fill="none" ${T} stroke-width="4"/><path d="M${x + l * 14} 116l${l * 8} 3" ${T} stroke-width="3.200"/>` }).join(''))
// Los guantes sobre los papeles; van delante de la mesa
export const pinaManos = () => uri('manos', '0 0 200 70', () => `<g stroke="#8a93ad" stroke-width="2" stroke-linejoin="round"><path d="M52 14 148 8l8 52-108 6Z" fill="#dfe5f2"/><path d="M50 10l96-4 6 50-100 6Z" fill="#fff"/></g><path d="M64 22l68-3M65 32l70-3M66 42l48-2" stroke="#b9c2d8" stroke-width="3" stroke-linecap="round"/>${[0, 1].map((i) => `<g transform="${i ? 'translate(200 0) scale(-1 1)' : ''}"><path d="M8 66C2 50 8 34 24 32l22-4c8-1 10 8 3 11l-9 4 14 2c8 1 8 11 0 11l-6 .5c4 3 1 10-5 9.500Z" fill="#fff" stroke="#2a2036" stroke-width="2.600" stroke-linejoin="round"/><path d="M40 43c-6 0-11 2-14 6" fill="none" stroke="#9a96a8" stroke-width="2" stroke-linecap="round"/><path d="M0 70C-2 54 4 42 14 38l8 28Z" fill="#d5165a" stroke="#4d0522" stroke-width="2.600"/></g>`).join('')}`)
// La boca de Don Piña al hablar: se pone encima de su dibujo (src/crupier.js), en el mismo lienzo
export const donBoca = (k) => uri(`don-${k}`, '-16 0 152 136', () => `<ellipse cx="61" cy="79" rx="15" ry="7.500" fill="#ffc93a"/>${k === 'mucho' ? '<path d="M47 75q14 5 27-2-1 18-14 18-12 0-13-16Z" fill="#7a1224" stroke="#2b1608" stroke-width="2.600" stroke-linejoin="round"/><path d="M49 76.500q12 4 23-1.500l-1 4.500q-10 3-21 1Z" fill="#fff"/>' : '<path d="M50 77q11 4 21-2-2 10-11 10-8 0-10-8Z" fill="#7a1224" stroke="#2b1608" stroke-width="2.600" stroke-linejoin="round"/>'}`)

// El fondo del plató: Sevilla de noche, con la Giralda, tras un ventanal
export const CIUDAD = () => uri('ciudad', '0 0 400 260', () => {
  let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647
  const fila = (y, c, luz, alto) => { let o = '', x = -10; while (x < 410) { const w = 18 + r() * 30, h = alto * (0.45 + r() * 0.75); o += `<path d="M${x.toFixed(0)} 260V${(y - h).toFixed(0)}h${w.toFixed(0)}V260Z" fill="${c}"/>`; for (let a = x + 4; a < x + w - 5; a += 7) for (let b = y - h + 6; b < y + 40; b += 9) if (r() < 0.36) o += `<rect x="${a.toFixed(1)}" y="${b.toFixed(1)}" width="3" height="4.500" fill="${luz}" opacity="${(0.35 + r() * 0.6).toFixed(2)}"/>`; x += w + 1 } return o }
  const estrellas = Array.from({ length: 46 }, () => `<circle cx="${(r() * 400).toFixed(0)}" cy="${(r() * 130).toFixed(0)}" r="${(0.5 + r() * 1.1).toFixed(1)}" fill="#fff" opacity="${(0.3 + r() * 0.6).toFixed(2)}"/>`).join('')
  return `<defs>${lin('c', '#1a0b4a', '#5a1577', '#e0457e')}</defs><rect width="400" height="260" fill="url(#c)"/>${estrellas}<circle cx="322" cy="46" r="17" fill="#fff4cf"/><circle cx="329" cy="41" r="15" fill="#2a0f58"/>${fila(196, '#3a1160', '#ffb45a', 60)}
<g fill="#250a47"><path d="M70 260V112h30v148ZM74 112V92h22v20ZM79 92V78h12v14ZM82 78q3-10 6 0Z"/><path d="M84.200 70V58h1.600v12Z"/></g><g fill="#ffd27a" opacity=".85"><path d="M76 122h5v9h-5ZM89 122h5v9h-5ZM76 142h5v9h-5ZM89 142h5v9h-5ZM76 162h5v9h-5ZM89 162h5v9h-5ZM78 98h4v9h-4ZM88 98h4v9h-4Z"/></g>${fila(238, '#1c0838', '#ffd98a', 62)}`
})
// El logo: una piña que hace de globo terráqueo
export const GLOBO = () => uri('globo', '0 0 120 150', () => `<defs>${lin('h', '#8cf08a', '#2fa352', '#136b34')}<radialGradient id="p" cx=".34" cy=".28" r=".9"><stop offset="0" stop-color="#fff6bf"/><stop offset=".5" stop-color="#ffc93a"/><stop offset="1" stop-color="#d97c08"/></radialGradient><clipPath id="c"><circle cx="60" cy="94" r="46"/></clipPath></defs>
${hoja('M56 54C34 50 24 34 24 14c14 4 22 12 27 22ZM64 54c22-4 32-20 32-40-14 4-22 12-27 22Z')}${hoja('M60 56C44 40 44 18 60 0c16 18 16 40 0 56Z')}
<circle cx="60" cy="94" r="46" fill="url(#p)" stroke="#8a4c04" stroke-width="3.400"/><g clip-path="url(#c)" fill="none" stroke="#a85f06" stroke-width="2.400" opacity=".75"><ellipse cx="60" cy="94" rx="16" ry="46"/><ellipse cx="60" cy="94" rx="35" ry="46"/><path d="M12 94h96M16 72q44 14 88 0M16 116q44-14 88 0"/></g><path d="M28 74q8-16 24-20" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".7"/>`)
export const COPA = () => uri('copa', '0 0 120 130', () => `<defs>${lin('o', '#fff8c8', '#ffcb3c', '#b26f05')}</defs><g stroke="#7a4a05" stroke-width="3" stroke-linejoin="round"><path d="M28 24C4 20 4 62 38 62M92 24c24-4 24 38-10 38" fill="none" stroke="#7a4a05" stroke-width="11"/><path d="M28 24C4 20 4 62 38 62M92 24c24-4 24 38-10 38" fill="none" stroke="#ffcb3c" stroke-width="5.500"/><path d="M26 12h68c2 40-10 64-34 66C36 76 24 52 26 12Z" fill="url(#o)"/><path d="M54 78h12l3 22H51Z" fill="url(#o)"/><path d="M34 100h52l5 20H29Z" fill="#5a1230"/></g><path d="M36 20c0 24 5 40 14 48" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".75"/><path d="M44 107h32v7H44Z" fill="#ffd45a"/>`)
// El coche del Gran Premio, de perfil y con el hueco para la cara de quien conduce
export const COCHE = () => uri('coche', '0 0 220 90', () => `<defs>${lin('r', '#ff6b7d', '#e01338', '#8d0520')}</defs><g stroke="#2a0610" stroke-width="3" stroke-linejoin="round"><path d="M6 20h34l4 30H14Z" fill="#8d0520"/><path d="M8 58c4-14 26-18 60-20l20-10h40l12 12c34 2 58 8 72 22 2 6-2 10-8 10H16c-6 0-10-6-8-14Z" fill="url(#r)"/><path d="M186 70h30v8h-34Z" fill="#8d0520"/></g><path d="M26 54q60-10 170 2" fill="none" stroke="#fff" stroke-width="5" opacity=".85"/><circle cx="150" cy="56" r="0" />${[52, 168].map((x) => `<circle cx="${x}" cy="68" r="20" fill="#17131d" stroke="#000" stroke-width="2"/><circle cx="${x}" cy="68" r="9" fill="#d7dced" stroke="#6d7690" stroke-width="2"/><path d="M${x} 60v16M${x - 8} 68h16" stroke="#6d7690" stroke-width="2"/>`).join('')}`)
export const SOFA = () => uri('sofa', '0 0 240 130', () => `<defs>${lin('s', '#7f6bf0', '#4a35b8', '#2b1c80')}</defs><g stroke="#160c4a" stroke-width="3.400" stroke-linejoin="round"><path d="M34 20q0-14 16-14h140q16 0 16 14v60H34Z" fill="url(#s)"/><path d="M10 56q0-16 18-16t18 16v26h148V56q0-16 18-16t18 16v46q0 8-8 8H18q-8 0-8-8Z" fill="url(#s)"/><path d="M46 70h74v24H46ZM120 70h74v24h-74Z" fill="#8d7bff"/><path d="M24 110v12M216 110v12" stroke-width="9"/></g><path d="M58 20h50" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".35"/>`)
