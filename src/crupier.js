// El crupier del póker: una piñita de esmoquin que reparte y suelta frases entre James Bond y Clint Eastwood. Solo está en estas mesas, por su número: la Gran Mesa Piñita y la Jamón.
// No sabe nada que no se vea en la mesa, y dice lo mismo en todos los móviles: la frase sale del número de la mano, no al azar.
export const CON_CRUPIER = [3, 4]

// { n } es la persona de la que habla. Las del Oeste llevan w: se pone el sombrero para decirlas
const FRASES = {
  saludo: ['Mi nombre es Piña. Don Piña.', 'Un martini de piña y empezamos.', { w: 'Forasteros en la mesa. Esto se anima.' }],
  mesa: ['Barajadas, no agitadas.', 'Solo se reparte dos veces.', 'El mundo nunca es suficiente. El bote, tampoco.', { w: 'Carta a la mesa. Silencio en el pueblo.' }, { w: 'Aquí huele a farol.' }, { w: 'Me gusta esta carta. No diré por qué.' }],
  lento: [{ w: 'Alégrame el día, {n}. Haz algo.' }, 'Tranquilidad, {n}. Yo solo vivo dos veces.', { w: 'Dos clases de gente, {n}: quien juega y quien se lo piensa.' }, 'Tengo licencia para repartir, {n}. No para esperar.', { w: 'Hasta el caballo se ha dormido, {n}.' }, 'Se me calienta el martini, {n}.'],
  todo: [{ w: '¿Crees que hoy es tu día de suerte, {n}?' }, 'Todo dentro. Esto sí es un casino royale.', { w: 'Anda, {n}. Alégrame el día.' }, 'Que nadie toque el cable rojo.', { w: 'Cuando hay que ir, se va. No se habla.' }],
  gana: ['{n}: licencia para desplumar.', { w: 'Aquí hay gente buena, fea y mala. Y luego está {n}.' }, 'Los diamantes son para siempre. Lo de {n}, ya veremos.', { w: 'Por un puñado de piñitas… y se las lleva {n}.' }, 'Con elegancia, {n}. Con mucha elegancia.', { w: '{n} dispara y luego pregunta.' }],
  solo: [{ w: '{n} no ha tenido ni que desenfundar.' }, 'Nadie quiso mirar. Alto secreto.', { w: 'Todo el pueblo ha cerrado las ventanas.' }, 'Se han esfumado. Muy de espías.', { w: 'Este pueblo es demasiado pequeño para {n}.' }],
  empate: [{ w: 'Empate. En el pueblo cabéis todos.' }, 'Empate. Agente doble.'],
  farol: ['Eso no lo vio venir ni el servicio secreto.', { w: 'La muerte tenía un precio. El farol de {n}, también.' }],
  pelado: [{ w: 'Sin perdón, {n}. Y sin fichas.' }, 'Misión fallida, {n}. Se recarga y se vuelve.'],
  suben: [{ w: 'Suben las ciegas. El pueblo se pone serio.' }, 'Suben las ciegas. Esto ya es alta sociedad.'],
  espera: ['Un martini de piña mientras llega alguien.', { w: 'Demasiado pueblo para tan poca gente.' }, 'Os espero. Tengo todo el tiempo del mundo.', { w: 'Solo se oye el viento. Y mi barriga.' }],
}
export const TRAMAIS = '¿Qué tramáis, morenos?'
const CARA = { todo: 'ojos', gana: 'guino', solo: 'guino', farol: 'ojos', saludo: 'guino' }
export function frase(que, semilla, n = '') {
  if (que === 'tramais') return { txt: TRAMAIS, cara: 'normal' }
  const l = FRASES[que], x = l[Math.abs(semilla) % l.length]
  return { txt: (x.w || x).replace('{n}', n), w: !!x.w, cara: x.w ? 'duro' : CARA[que] || 'normal' }
}

// El dibujo va como imagen para que el modo oscuro forzado de algunos móviles no le cambie los colores
const uri = (s) => `data:image/svg+xml,${encodeURIComponent(s)}`
const T = 'stroke="#2b1608" stroke-linecap="round" stroke-linejoin="round"'
const CARAS = {
  // La ceja levantada de siempre
  normal: `<g fill="#fff" ${T} stroke-width="2"><ellipse cx="47" cy="62" rx="7" ry="6"/><ellipse cx="73" cy="62" rx="7" ry="6"/></g><circle cx="49" cy="63" r="3.400" fill="#2b1608"/><circle cx="75" cy="63" r="3.400" fill="#2b1608"/><path d="M39.500 60q7.500-5 15 0v-6h-15ZM65.500 58q7.500-4 15 0v-5h-15Z" fill="#f2b322"/><path d="M39 57q8-3 16 1M65 51q8-8 17-1" fill="none" ${T} stroke-width="4"/><path d="M51 78q11 5 20-4" fill="none" ${T} stroke-width="3.200"/>`,
  guino: `<ellipse cx="47" cy="62" rx="7" ry="6.500" fill="#fff" ${T} stroke-width="2"/><circle cx="49" cy="62" r="3.600" fill="#2b1608"/><path d="M39 53q8-6 16-1M66 54q8-2 15 2" fill="none" ${T} stroke-width="4"/><path d="M66 64q7-6 15 0" fill="none" ${T} stroke-width="3.400"/><path d="M48 76q13 4 24-3-1 13-12 13-10 0-12-10Z" fill="#7a1224" ${T} stroke-width="2.400"/><path d="M50 77.500q11 3 20-2l-1 4q-9 3-18 1Z" fill="#fff"/>`,
  ojos: `<g fill="#fff" ${T} stroke-width="2.200"><circle cx="47" cy="62" r="9"/><circle cx="73" cy="62" r="9"/></g><circle cx="47" cy="63" r="3.200" fill="#2b1608"/><circle cx="73" cy="63" r="3.200" fill="#2b1608"/><path d="M38 48q8-6 16-2M66 46q8-4 16 2" fill="none" ${T} stroke-width="3.600"/><ellipse cx="60" cy="82" rx="5" ry="6" fill="#7a1224" ${T} stroke-width="2.400"/>`,
  // Ojos entornados y una espiga entre los dientes
  duro: `<path d="M38 62q9-5 17 1-8 5-17-1ZM65 63q8-6 17-1-9 6-17 1Z" fill="#fff" ${T} stroke-width="2.200"/><circle cx="48" cy="62.500" r="2.400" fill="#2b1608"/><circle cx="73" cy="62.500" r="2.400" fill="#2b1608"/><path d="M37 56l18 4M83 56l-18 4" fill="none" ${T} stroke-width="4.400"/><path d="M50 80h20" fill="none" ${T} stroke-width="3.400"/><path d="M68 80l22 7" fill="none" stroke="#b98324" stroke-width="2.600" stroke-linecap="round"/><path d="M86 82l10 5-9 4Z" fill="#e8bd55" stroke="#8a5a12" stroke-width="1.400" stroke-linejoin="round"/>`,
}
const HOJAS = '<path d="M60 40C46 34 38 22 40 8c8 4 13 9 15 15C53 13 56 5 60 0c4 5 7 13 5 23 2-6 7-11 15-15 2 14-6 26-20 32Z" fill="#2f9a4f" stroke="#17602c" stroke-width="2.600" stroke-linejoin="round"/>'
const SOMBRERO = '<path d="M36 40c0-22 8-28 15-24 5 3 13 3 18 0 7-4 15 2 15 24Z" fill="#8a5a2c" stroke="#3a2110" stroke-width="2.600" stroke-linejoin="round"/><path d="M36 33q24 8 48 0v9H36Z" fill="#3a2110"/><path d="M6 40c8-4 18 0 30 1 16 2 32 2 48 0 12-1 22-5 30-1-6 11-26 15-54 15S12 51 6 40Z" fill="#a06a35" stroke="#3a2110" stroke-width="2.600" stroke-linejoin="round"/>'
const memo = {}
export const crupierSrc = (cara = 'normal', w = false) => (memo[cara + w] ||= uri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 136"><defs><linearGradient id="p" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe27a"/><stop offset=".55" stop-color="#ffc52e"/><stop offset="1" stop-color="#e2930f"/></linearGradient><linearGradient id="t" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#34303f"/><stop offset="1" stop-color="#121018"/></linearGradient></defs>
${w ? '' : HOJAS}
<path d="M10 136c0-24 16-34 50-34s50 10 50 34Z" fill="url(#t)" stroke="#000" stroke-width="2.600"/><path d="M42 103 60 136 78 103Z" fill="#fff" stroke="#000" stroke-width="1.600"/><path d="M42 102 32 113l10 4-3 6 19 13ZM78 102l10 11-10 4 3 6-19 13Z" fill="#0b0a10" stroke="#4d4860" stroke-width="1.400" stroke-linejoin="round"/>
<ellipse cx="60" cy="68" rx="33" ry="38" fill="url(#p)" stroke="#a96c00" stroke-width="2.800"/><g stroke="#d08a08" stroke-width="2" fill="none" opacity=".5"><path d="M30 52l46 50M46 34l44 48M28 72l28 32M90 52l-46 50M74 34 30 82M92 72l-28 32"/></g>
${CARAS[cara]}${w ? SOMBRERO : ''}
<path d="M60 111 45 103v17ZM60 111l15-8v17Z" fill="#1a1622" stroke="#000" stroke-width="1.600" stroke-linejoin="round"/><circle cx="60" cy="111" r="4" fill="#ffd45a" stroke="#000" stroke-width="1.400"/><g transform="translate(89 119)"><circle r="6.500" fill="#d3283f" stroke="#7a1224" stroke-width="1.600"/><path d="M-3-1q3-4 6 0-1 4-5 3" fill="none" stroke="#ffb3bd" stroke-width="1.500" stroke-linecap="round"/></g></svg>`))
