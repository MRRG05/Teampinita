// La cabeza de Miguel, una sola para todos los juegos (pelo negro con canas, barba corta perfilada y gafas).
// Coordenadas 100×100 con la cara centrada en (50,50). Devuelve texto SVG para incrustarlo en cualquier dibujo.
const HAIR = '#1b1614', INK = '#1a1210'
const hx = (c) => [1, 3, 5].map((i) => parseInt((c.length === 4 ? '#' + [...c.slice(1)].map((q) => q + q).join('') : c).slice(i, i + 2), 16))
export const mix = (a, b, k) => { const A = hx(a), B = hx(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join('') }

const st = (d, c, w, o = 1) => `<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round" opacity="${o}"/>`
const both = (f) => f(39, -1) + f(61, 1)

function eyes(m) {
  if (m === 'happy') return both((x) => st(`M${x - 5} 51.5 Q${x} 45 ${x + 5} 51.5`, INK, 2.6))
  if (m === 'hurt' || m === 'dizzy') return st('M34.5 46.5 L43 50.5 L34.5 54.5 M65.5 46.5 L57 50.5 L65.5 54.5', INK, 2.6)
  if (m === 'sleep') return both((x) => st(`M${x - 5} 50 Q${x} 54.5 ${x + 5} 50`, INK, 2.4))
  if (m === 'crave') return both((x) => `<path d="M${x} 55 l-5 -5 a3 3 0 0 1 5 -3 a3 3 0 0 1 5 3z" fill="#ff5a8a"/>`)
  const rage = m === 'rage', big = m === 'oops' || m === 'hand', low = m === 'sly' || m === 'naughty' || m === 'boss' || m === 'angry' || rage
  return both((x) => {
    const px = x + (m === 'sly' ? 1.4 : 0), py = 50.4 - (m === 'hand' ? 1 : 0)
    return `<ellipse cx="${x}" cy="50" rx="5.3" ry="${big ? 6 : 5.2}" fill="#fff"/><circle cx="${px}" cy="${py}" r="${big ? 2.9 : 3.9}" fill="${rage ? '#ff1f3d' : '#8a5a30'}"/><circle cx="${px}" cy="${py}" r="${big ? 1.6 : 2.2}" fill="${rage ? '#ffe066' : INK}"/><circle cx="${px + 1.5}" cy="${py - 1.7}" r="1.25" fill="#fff"/>`
      + (low ? `<path d="M${x - 5.8} 44 H${x + 5.8} V48 Q${x} 46 ${x - 5.8} 48Z" fill="#e9b78f"/>` : '')
      + st(low ? `M${x - 5.6} 48 Q${x} 46 ${x + 5.6} 48` : `M${x - 5.5} 48 Q${x} ${big ? 42 : 43.4} ${x + 5.5} 48`, INK, 1.9)
  })
}
function brows(m, c) {
  if (m === 'hurt' || m === 'sad' || m === 'dizzy') return st('M32 40 Q38 36.5 45 35 M68 40 Q62 36.5 55 35', c, 3)
  if (m === 'rage' || m === 'angry') return st('M31.5 35.5 L45.5 41 M68.5 35.5 L54.5 41', c, 3.8)
  if (m === 'boss' || m === 'naughty' || m === 'sly') return st('M31.5 38 Q38 36 45.5 40 M54.5 37.5 Q62 32 68.5 36', c, 3.4)
  if (m === 'oops' || m === 'hand') return st('M32 36 Q38 32 45 35 M68 36 Q62 32 55 35', c, 3)
  return st('M31.5 39.5 Q38 35.2 45.5 38 M68.5 39.5 Q62 35.2 54.5 38', c, 3.1)
}
function mouth(m) {
  const smile = (d, t) => `<path d="${d}" fill="#7a1f2a"/><path d="${t}" fill="#fff"/>`
  if (m === 'happy') return smile('M40 65.5 Q50 67.5 60 65.5 Q58 75 50 75 Q42 75 40 65.5Z', 'M41 66.4 Q50 68.2 59 66.4 Q58.4 69.6 57.4 70.2 H42.6 Q41.6 69.6 41 66.4Z')
  if (m === 'rage') return smile('M38.5 65 Q50 67 61.5 65 Q59 76.5 50 76.5 Q41 76.5 38.5 65Z', 'M40 66 Q50 67.6 60 66 L58.6 69.8 H41.4Z')
  if (m === 'hurt' || m === 'oops' || m === 'hand') return '<ellipse cx="50" cy="69" rx="4.4" ry="4.9" fill="#6a1f1f"/><ellipse cx="50" cy="71.4" rx="2.6" ry="1.9" fill="#ff7a8a"/>'
  if (m === 'sad' || m === 'angry') return st('M43.5 70 Q50 65.5 56.5 70', '#b8574a', 2.4)
  if (m === 'dizzy') return st('M42 69 q4 -4 8 0 q4 4 8 0', '#b8574a', 2.3)
  if (m === 'crave') return st('M43 67.5 q7 6 14 0', '#b8574a', 2.3)
  if (m === 'sleep') return '<ellipse cx="51" cy="69" rx="2.6" ry="2.2" fill="#7a2a2a"/>'
  if (m === 'boss' || m === 'sly' || m === 'naughty') return smile('M42 67.5 Q52 69 60.5 64.5 Q59 73 51 73 Q45 73 42 67.5Z', 'M43.4 68 Q52 69.4 59.8 65.6 Q59.2 69.4 57.6 70.4 Q50 71.6 43.4 68Z')
  return smile('M42 66.3 Q50 68 58 66.3 Q56 72.6 50 72.6 Q44 72.6 42 66.3Z', 'M43 67 Q50 68.6 57 67 Q56.2 70.2 50 70.4 Q43.8 70.2 43 67Z')
}

// hat: lleva algo en la cabeza (pelo más bajo para que asome solo el flequillo)
// Lo demás es para el muñeco personalizado (muneco.js): piel, relleno del pelo si no es liso, sin barba, u otro peinado u ojos ya dibujados
export function miguelHead(mood = 'idle', { hair = HAIR, glasses = true, hat = false, shades = false, fill = hair, skin = '#f3c8a2', skinD = '#e2a97f', beard = true, corte = null, ojos = null } = {}) {
  const hi = mix(hair, '#ffffff', 0.2), grey = '#c9ccd2'
  const top = 'M19.5 46 Q15.5 34 20 27 Q18 15 31 12 Q42 1.5 58 5 Q75 3 80 17 Q86.5 28 80.5 46 Q79.5 39 75.5 34 Q70.5 32.5 68.5 26.5 Q58 32.5 46 29.5 Q39 28 35.5 24.5 Q32.5 32.5 25 35 Q21 40 19.5 46Z'
  return `<g>
  <ellipse cx="21" cy="51" rx="4.6" ry="6.4" fill="${skinD}"/><ellipse cx="79" cy="51" rx="4.6" ry="6.4" fill="${skinD}"/>
  <path d="M21.5 42 Q22 20 50 20 Q78 20 78.5 42 V53 Q78 68 64.5 76 Q57 80.5 50 80.5 Q43 80.5 35.5 76 Q22 68 21.5 53Z" fill="${skin}"/>
  ${corte == null ? `<path d="M21.2 34 H26 Q26.5 44 24.6 55 L21.4 52Z M78.8 34 H74 Q73.5 44 75.4 55 L78.6 52Z" fill="${mix(hair, grey, 0.32)}"/>` : ''}
  ${beard ? `<path d="M21.4 48 V54 Q22 69 35.2 77 Q43 82 50 82 Q57 82 64.8 77 Q78 69 78.6 54 V48 L76.4 56 Q74 67.6 65.5 68.4 Q61.5 68.2 60.5 64.6 Q56 61.2 50 63 Q44 61.2 39.5 64.6 Q38.5 68.2 34.5 68.4 Q26 67.6 23.6 56Z" fill="${fill}" opacity=".8"/>
  ${st('M31.5 71.5 q2.5 2.6 5 3.6 M68.5 71.5 q-2.5 2.6 -5 3.6', grey, 1.1, 0.5)}` : ''}
  <ellipse cx="31" cy="59" rx="4.6" ry="2.6" fill="#ff8f86" opacity=".42"/><ellipse cx="69" cy="59" rx="4.6" ry="2.6" fill="#ff8f86" opacity=".42"/>
  ${st('M49 52.5 Q48 56.4 50.6 57.4 Q52 57.4 52.4 56.6', '#d2946a', 1.5)}
  ${mouth(mood)}
  ${shades ? '' : ojos ?? eyes(mood)}
  ${corte ?? `<g${hat ? ' transform="translate(0 15) scale(1 .68)"' : ''}><path d="${top}" fill="${fill}"/>
  ${st('M30 20 Q42 8 60 12 M37 23 Q50 14 66 20 M71 13 Q79 19 78 31', hi, 1.7, 0.75)}
  ${st('M23 34 Q24 26 28.5 22 M76.8 35 Q77 28 74.6 23 M45 25.5 Q52 21 61 24.5 M53 9.6 Q59 8.8 64 11', grey, 1.5, 0.85)}</g>`}
  ${brows(mood, mix(hair, '#000000', 0.1))}
  ${shades ? '<path d="M29 43.5 h19 v7 q-2 7.5 -9.5 7.5 t-9.5 -7.5z M52 43.5 h19 v7 q-2 7.5 -9.5 7.5 t-9.5 -7.5z" fill="#14141a"/><path d="M47 46 h6 M29 46 l-7 -1.5 M71 46 l7 -1.5" stroke="#14141a" stroke-width="2.4"/><path d="M32.5 46.5 l6 0 M55.5 46.5 l6 0" stroke="#fff" stroke-width="1.8" stroke-linecap="round" opacity=".55"/>'
    : glasses ? `<g fill="#dff1ff" fill-opacity=".16" stroke="#15151a" stroke-width="1.6"><rect x="30.3" y="42.6" width="17.2" height="14.8" rx="6"/><rect x="52.5" y="42.6" width="17.2" height="14.8" rx="6"/></g>${st('M47.5 48.5 Q50 46.8 52.5 48.5 M30.3 47.5 L23 46.3 M69.7 47.5 L77 46.3', '#15151a', 1.6)}${st('M33.4 47 L36 45 M55.6 47 L58.2 45', '#fff', 1.3, 0.8)}` : ''}
</g>`
}

// La misma cabeza ya pintada en un canvas, para los juegos que dibujan en canvas (null hasta que carga)
const cabezas = {}
export function miguelCanvas(mood = 'idle', opt) {
  const key = mood + JSON.stringify(opt || '')
  if (key in cabezas) return cabezas[key]
  cabezas[key] = null
  const i = new Image()
  i.onload = () => { const c = document.createElement('canvas'); c.width = c.height = 300; c.getContext('2d').drawImage(i, 0, 0, 300, 300); cabezas[key] = c }
  i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="300" height="300">${miguelHead(mood, opt)}</svg>`)
  return null
}
