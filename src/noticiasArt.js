// Dibujos de PiñaNews: la Señorita Piña, el plató y lo que sale en la pantalla. Van como imagen para que el modo oscuro forzado de algunos móviles no les cambie los colores.
const memo = {}
const uri = (k, caja, f) => (memo[k] ||= `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${caja}">${f()}</svg>`)}`)
const T = 'stroke="#3a1508" stroke-linecap="round" stroke-linejoin="round"', CAJA = '0 0 240 260'
const lin = (id, ...c) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${c.map((x, i) => `<stop offset="${i / (c.length - 1)}" stop-color="${x}"/>`).join('')}</linearGradient>`

// La Señorita Piña, por capas del mismo tamaño: cuerpo, cabeza (sin boca), bocas y párpados. Así habla y parpadea sin volver a dibujarse entera.
const hoja = (d, c = 'h') => `<path d="${d}" fill="url(#${c})" stroke="#14532b" stroke-width="2.600" stroke-linejoin="round"/>`
const nervio = (d) => `<path d="${d}" fill="none" stroke="#b9f0a8" stroke-opacity=".55" stroke-width="1.800" stroke-linecap="round"/>`
// Coleta alta de hojas, recogida con una goma rosa; el flequillo y los mechones van aparte, por delante de la cara
const COLETA = [
  hoja('M112 60C92 60 62 52 46 66 46 46 62 32 82 34 66 28 54 32 44 40 48 20 70 10 90 20 104 28 112 42 118 56Z', 'h2'), hoja('M128 60c20 0 50-8 66 6 0-20-16-34-36-32 16-6 28-2 38 6-4-20-26-30-46-20-14 8-22 22-28 36Z', 'h2'),
  hoja('M112 58C92 46 84 24 94 4c6 12 16 18 22 30ZM128 58c20-12 28-34 18-54-6 12-16 18-22 30Z'), hoja('M120 60C104 44 104 20 120 3c16 17 16 41 0 57Z'),
  nervio('M120 16v36M99 20c4 12 10 22 16 30M141 20c-4 12-10 22-16 30M62 26c20-4 38 8 48 26M178 26c-20-4-38 8-48 26'),
].join('')
const FLEQUILLO = [
  hoja('M116 60C90 60 66 78 60 112c-2 16-6 26-14 34 18-2 28-14 30-32 2-16 12-26 24-32Z'), hoja('M124 60c26 0 50 18 56 52 2 16 6 26 14 34-18-2-28-14-30-32-2-16-12-26-24-32Z'),
  hoja('M112 60c28-8 50 0 60 22-22 4-46-2-60-22Z'), hoja('M128 60C104 56 80 64 70 88c26 2 48-6 58-28Z'),
  nervio('M108 66C88 72 72 88 68 114M136 66c16 6 30 18 36 36M118 66c-10 9-22 14-36 16'),
].join('')
const GOMA = `<path d="M98 61q-3-11 8-11 4-6 14-4 10-2 14 4 11 0 8 11-5 9-22 9t-22-9Z" fill="#ff5fa2" stroke="#8d0f4a" stroke-width="2.600" stroke-linejoin="round"/><path d="M108 53q-2 6 1 12M120 50v17M132 53q2 6-1 12" fill="none" stroke="#b81d64" stroke-width="2" stroke-linecap="round"/>`
const FLOR = `<g transform="translate(77 79) rotate(-18) scale(.72)">${[0, 72, 144, 216, 288].map((a) => `<path transform="rotate(${a})" d="M0 0C-10-6-11-18 0-21 11-18 10-6 0 0Z" fill="#fff" stroke="#c2487e" stroke-width="2.600" stroke-linejoin="round"/>`).join('')}<circle r="5.500" fill="#ffd94f" stroke="#a96c00" stroke-width="2"/></g>`
const PIEL = () => { // la rejilla de rombos, con su puntito
  let r = ''; for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) { const cx = 60 + x * 15 + (y % 2) * 7.5, cy = 54 + y * 16; r += `<path d="M${cx} ${cy - 15}l7.500 15-7.500 15-7.500-15Z"/>` }
  return `<g fill="none" stroke="#c77a08" stroke-width="1.700" opacity=".42">${r}</g>`
}
export const pinaCuerpo = () => uri('cuerpo', CAJA, () => `<defs>${lin('ch', '#ff86b8', '#f0468c', '#b81d64')}</defs>
<path d="M36 262c0-40 16-60 52-68h64c36 8 52 28 52 68Z" fill="#fff" stroke="#5c0a33" stroke-width="3.200"/><path d="M91 176v16c4 19 15 27 29 27s25-8 29-27v-16Z" fill="#f7b93a"/><path d="M91 178v14M149 178v14" stroke="#8a4c04" stroke-width="2.600"/><path d="M91 192c4 19 15 27 29 27s25-8 29-27" fill="none" stroke="#c9cfe0" stroke-width="3.400"/>
<path d="M36 262c0-40 16-60 50-68 2 26 6 48 12 68ZM204 262c0-40-16-60-50-68-2 26-6 48-12 68Z" fill="url(#ch)" stroke="#5c0a33" stroke-width="3.200" stroke-linejoin="round"/>
<path d="M86 194 70 214l13 5-5 9 20 32c-6-20-10-42-12-66ZM154 194l16 20-13 5 5 9-20 32c6-20 10-42 12-66Z" fill="#d42f77" stroke="#5c0a33" stroke-width="2.400" stroke-linejoin="round"/>
<path d="M57 262c-1-16 2-28 8-36M183 262c1-16-2-28-8-36" fill="none" stroke="#5c0a33" stroke-width="2.400" stroke-linecap="round" opacity=".6"/>
<path d="M95 196c4 20 14 34 25 38 11-4 21-18 25-38" fill="none" stroke="#c98a10" stroke-width="1.800"/>
<g transform="translate(120 243) scale(.5)"><path d="M0-10C-8-14-10-20-8-27c5 2 7 4 8 8 1-5 3-8 0-12 4 3 5 7 4 12 2-4 4-6 8-8 1 7-3 13-10 17Z" fill="#3fbf62" stroke="#14532b" stroke-width="2.400"/><ellipse cy="3" rx="11" ry="14" fill="#ffd23c" stroke="#8a5600" stroke-width="2.800"/><path d="M-9-3 9 9M9-3-9 9" stroke="#c98a10" stroke-width="2"/></g>
<g stroke="#17131d" stroke-width="1.600"><path d="M160 232v9" stroke-width="3"/><rect x="156.500" y="222" width="7" height="12" rx="3.500" fill="#4a4458"/></g>`)
const CEJAS = { normal: 'M80 95q12-8 26-3M134 92q14-5 26 3', alegre: 'M79 93q13-9 27-4M134 89q14-5 27 4', picara: 'M80 98q13-5 26-1M134 91q14-8 27 1', pena: 'M81 97q13-2 24-9M135 88q11 7 24 9', sorpresa: 'M79 91q13-8 27-4M134 87q14-4 27 4' }
const ojo = (x, cara) => {
  const l = x < 120 ? -1 : 1, mira = cara === 'picara' ? 4 : 0, alto = cara === 'sorpresa' ? 19 : cara === 'picara' ? 14 : 17, y = 121
  if (cara === 'alegre') return `<path d="M${x - 14} 126q14-20 28 0" fill="none" ${T} stroke-width="4.600"/><path d="M${x + l * 13} 123l${l * 7}-5" fill="none" ${T} stroke-width="3.200"/>`
  return `<ellipse cx="${x}" cy="${y}" rx="15" ry="${alto}" fill="#fff"/><circle cx="${x + mira}" cy="${y + 1}" r="11" fill="#2f9a55"/><path d="M${x + mira - 9} ${y + 6}a11 11 0 0 0 18 0q-9-7-18 0Z" fill="#8be08f"/><circle cx="${x + mira}" cy="${y + 1}" r="6.400" fill="#1c0d05"/><circle cx="${x + mira + 4}" cy="${y - 4}" r="4" fill="#fff"/><circle cx="${x + mira - 4}" cy="${y + 6}" r="2" fill="#fff"/>
<path d="M${x - 13} ${y + alto * 0.52}q13 ${alto * 0.66} 26 0" fill="none" ${T} stroke-width="1.800" opacity=".6"/><path d="M${x - 15.5} ${y - 2}C${x - 13} ${y - alto - 4} ${x + 13} ${y - alto - 4} ${x + 15.5} ${y - 2}" fill="none" ${T} stroke-width="4.200"/><path d="M${x + l * 15} ${y - 3}l${l * 7}-6M${x + l * 12.5} ${y - alto * 0.62}l${l * 6}-6" fill="none" ${T} stroke-width="3.200"/>`
}
export const pinaCabeza = (cara = 'normal') => uri(`cab-${cara}`, CAJA, () => `<defs>${lin('h', '#8dec86', '#38b45c', '#178041')}${lin('h2', '#4cc06a', '#219150', '#0f6134')}<radialGradient id="p" cx=".38" cy=".3" r=".85"><stop offset="0" stop-color="#fff6bd"/><stop offset=".55" stop-color="#ffd64f"/><stop offset="1" stop-color="#f0a420"/></radialGradient><clipPath id="c"><ellipse cx="120" cy="126" rx="60" ry="61"/></clipPath></defs>
${COLETA}<ellipse cx="120" cy="126" rx="60" ry="61" fill="url(#p)"/><g clip-path="url(#c)">${PIEL()}</g><ellipse cx="120" cy="126" rx="60" ry="61" fill="none" stroke="#8a4c04" stroke-width="3.200"/>
<ellipse cx="120" cy="129" rx="50" ry="45" fill="#ffe27a" opacity=".8"/>
<g fill="#ff7d8c" opacity=".55"><ellipse cx="80" cy="144" rx="11" ry="7"/><ellipse cx="160" cy="144" rx="11" ry="7"/></g><g fill="#c9780f" opacity=".75">${[[75, 141], [81, 145], [87, 141], [153, 141], [159, 145], [165, 141]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.400"/>`).join('')}</g>${ojo(96, cara)}${ojo(144, cara)}
<path d="M117 142q3 2.500 6 0" fill="none" stroke="#b56a08" stroke-width="2.600" stroke-linecap="round"/>
${FLEQUILLO}<path d="${CEJAS[cara]}" fill="none" stroke="#6b3a12" stroke-width="3.600" stroke-linecap="round"/>${GOMA}${FLOR}${[66, 174].map((x) => `<path d="M${x} 160l2.100 4.400 4.800.6-3.500 3.300.9 4.800-4.300-2.400-4.300 2.400.9-4.800-3.500-3.300 4.800-.6Z" fill="#ffe27a" stroke="#8a5600" stroke-width="1.600" stroke-linejoin="round"/>`).join('')}`)
const LABIO = 'fill="#f2557a" stroke="#8d1f3c" stroke-width="2.200" stroke-linejoin="round" stroke-linecap="round"'
const BOCAS = {
  cerrada: `<path d="M106 154q14 5 28 0-4 9-14 9t-14-9Z" ${LABIO}/><path d="M103 152.500q17 7 34 0" fill="none" stroke="#8d1f3c" stroke-width="2.800" stroke-linecap="round"/>`,
  poco: `<path d="M106 152q14 4 28 0-2 13-14 13t-14-13Z" ${LABIO}/><path d="M108.500 153.500q11.500 3 23 0-2 8.500-11.500 8.500t-11.500-8.500Z" fill="#5c0a1e"/><path d="M109 153.500q11 3 22 0l-1 3q-10 2.500-20 0Z" fill="#fff"/>`,
  mucho: `<path d="M103 150q17 4 34 0-1 24-17 24t-17-24Z" ${LABIO}/><path d="M105.500 152q14.500 3 29 0-2 19-14.500 19t-14.500-19Z" fill="#5c0a1e"/><path d="M106 152q14 3 28 0l-1 4.500q-13 3-26 0Z" fill="#fff"/><path d="M111.500 167q8.500-7 17 0-3.500 4-8.500 4t-8.500-4Z" fill="#ff8f9c"/>`,
  oh: `<ellipse cx="120" cy="160" rx="9" ry="10.500" ${LABIO}/><ellipse cx="120" cy="160" rx="6" ry="7.500" fill="#5c0a1e"/>`,
}
export const pinaBoca = (k) => uri(`boca-${k}`, CAJA, () => BOCAS[k])
export const pinaParpados = () => uri('parp', CAJA, () => [96, 144].map((x) => { const l = x < 120 ? -1 : 1; return `<ellipse cx="${x}" cy="119" rx="17.500" ry="21" fill="#ffe079"/><path d="M${x - 15} 124q15 12 30 0" fill="none" ${T} stroke-width="4.200"/><path d="M${x + l * 14} 125l${l * 7} 3" ${T} stroke-width="3"/>` }).join(''))
// Los guantes sobre los papeles; van delante de la mesa
export const pinaManos = () => uri('manos', '0 0 200 70', () => `<g stroke="#8a93ad" stroke-width="2" stroke-linejoin="round"><path d="M52 14 148 8l8 52-108 6Z" fill="#dfe5f2"/><path d="M50 10l96-4 6 50-100 6Z" fill="#fff"/></g><path d="M64 22l68-3M65 32l70-3M66 42l48-2" stroke="#b9c2d8" stroke-width="3" stroke-linecap="round"/>${[0, 1].map((i) => `<g transform="${i ? 'translate(200 0) scale(-1 1)' : ''}"><path d="M8 66C2 50 8 34 24 32l22-4c8-1 10 8 3 11l-9 4 14 2c8 1 8 11 0 11l-6 .5c4 3 1 10-5 9.500Z" fill="#fff" stroke="#2a2036" stroke-width="2.600" stroke-linejoin="round"/><path d="M40 43c-6 0-11 2-14 6" fill="none" stroke="#9a96a8" stroke-width="2" stroke-linecap="round"/><path d="M0 70C-2 54 4 42 14 38l8 28Z" fill="#f0468c" stroke="#5c0a33" stroke-width="2.600"/></g>`).join('')}`)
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
