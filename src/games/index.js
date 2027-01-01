import { createElement, lazy, useEffect } from 'react'
import External from './External'
import { musica } from './musica'

// Cada juego se descarga solo cuando se va a jugar (la app abre más rápido).
// Si falla la descarga (p. ej. hay una versión nueva publicada y el archivo viejo ya no está), se recarga la app.
function game(load) {
  let p = null
  const get = () => (p ||= load().catch((e) => { p = null; throw e }))
  const L = lazy(() => get().catch(() => { location.reload(); return new Promise(() => {}) }))
  const C = (props) => { useEffect(() => () => musica.stop(), []); return createElement(L, props) } // al salir del juego se apaga la música
  C.preload = get
  return C
}
const Uvas = game(() => import('./Uvas'))
const Dosis = game(() => import('./Dosis'))
const Reflejos = game(() => import('./Reflejos'))
const Memoria = game(() => import('./Memoria'))
const Punteria = game(() => import('./Punteria'))
const Palabras = game(() => import('./Palabras'))
const Mates = game(() => import('./Mates'))
const Atrapa = game(() => import('./Atrapa'))
const Bombero = game(() => import('./Bombero'))
const Amor = game(() => import('./Amor'))
const Psico = game(() => import('./Psico'))
const Equipaje = game(() => import('./Equipaje'))
const Arbol = game(() => import('./Arbol'))
const Leo = game(() => import('./Leo'))
const Paritorio = game(() => import('./Paritorio'))
const Plaza = game(() => import('./Plaza'))
const Portero = game(() => import('./Portero'))
const Jefe = game(() => import('./Jefe'))
const Embolio = game(() => import('./Embolio'))
const Malo = game(() => import('./Malo'))
const Cabalgata = game(() => import('./Cabalgata'))
const Paula = game(() => import('./Paula'))
const Racha = game(() => import('./Racha'))
const Jamon = game(() => import('./Jamon'))
const Laberinto = game(() => import('./Laberinto'))
const Mario = game(() => import('./Mario'))
const Mabel = game(() => import('./Mabel'))

export const GAMES = {
  cabalgata: { name: 'La cabalgata de Reyes', icon: '👑', C: Cabalgata, unit: 'pts', partes: ['👑 Melchor', '👵 Gaspar y la señora', '☂️ El paraguas gigante', '🎉 Baltasar', '🏁 Los últimos segundos'], how: 'El juego de Alvarito y Carmen: recoge con el paraguas del revés los caramelos que tiran los tres Reyes y esquiva el carbón. 2:30 min.' },
  uvas: { name: 'Las 12 uvas', icon: '🍇', C: Uvas, unit: 'pts', how: 'El juego de Alvarito y Carmen: come las uvas al ritmo de las campanadas tocando su lado de la pantalla, sin comerte los cuartos. Feria, Madrugá y doble Nochevieja en Ayamonte (España y Portugal). Unos 2:20 min.' },
  dosis: { name: 'Dosis perfecta', icon: '💉', C: Dosis, unit: 'pts', how: 'El juego de Andrea: para la aguja en la zona verde para dormir a cada paciente (ni poco ni mucho) y al final mantén dormido a Papá Noel mientras lo operan. 3 fases, 2:30 min.' },
  reflejos: { name: 'Reflejos', icon: '⚡', C: Reflejos, unit: 'pts' },
  memoria: { name: 'Memoria', icon: '🧠', C: Memoria, unit: 'pts' },
  punteria: { name: 'Puntería', icon: '🎯', C: Punteria, unit: 'pts' },
  palabras: { name: 'Palabras revueltas', icon: '🔤', C: Palabras, unit: 'pts' },
  mates: { name: 'Mates rápidas', icon: '➗', C: Mates, unit: 'pts' },
  atrapa: { name: 'Atrapa regalos', icon: '🛷', C: Atrapa, unit: 'pts' },
  bombero: { name: 'Salvar a los renos', icon: '🚒', C: Bombero, unit: 'pts' },
  amor: { name: 'Palabras de amor', icon: '💌', C: Amor, unit: 'pts', how: 'El juego de Michel y Camille: ordena las letras con la pista para escribir la carta de amor. 3 capítulos (historia, francés y Sevilla), racha hasta ×2 y bonus volando. Unos 3 min.' },
  psico: { name: 'El psicotécnico de Pablo', icon: '🧠', C: Psico, unit: 'pts', partes: ['🧩 Series psicotécnicas', '💡 Luces en binario', '🎨 Test de Stroop', '👀 La mesa de Pablo', '📝 Examen final con humo'] },
  equipaje: { name: 'Equipaje perdido', icon: '🧳', C: Equipaje, unit: 'pts' },
  arbol: { name: 'Decorar el árbol', icon: '🎄', C: Arbol, unit: 'pts' },
  leo: { name: 'Cuidar a Leo', icon: '🍼', C: Leo, unit: 'pts' },
  paritorio: { name: 'El paritorio de Cristina', icon: '👶', C: Paritorio, unit: 'pts', how: 'El juego de Cristina: toca para empujar cuando el aro rosa se cierre sobre la barriga (los grises son contracciones falsas) y lleva cada bebé a su incubadora sin equivocarte (primero por color, luego por nombre, y al final los prematuros y los amarillitos a su sitio). Papás nerviosos, gemelos, Leo con Paula y Mario y, al final, Nochebuena en Belén con el Niño Jesús. 3 min.' },
  plaza: { name: 'Persigue la plaza', icon: '📜', C: Plaza, unit: 'pts', partes: ['💃 Claudia por Sevilla', '🏢 Dentro de la Junta', '🪨 Michel y la bola de piedra', '📚 La avalancha del Archivo', '🌙 Los dos juntos', '🤓 El becario', '🖨️ La Fotocopiadora 3000', '🔥 La Fotocopiadora renace'], how: 'El juego de Claudia y Michel: plataformas en 5 niveles por Sevilla, la Junta, las ruinas y el Archivo de Indias, con persecuciones y un jefe final que se guarda una sorpresa. Unos 6 min.' },
  portero: { name: 'El portero del grupo', icon: '🚪', C: Portero, unit: 'pts', partes: ['🚪 Todos fuera', '🎩 Visitas raras', '🧹 Limpieza del grupo', '💬 El chat del final'], how: 'El juego de Pablo, gestor del grupo: nos ha echado a todos sin querer y tú decides quién vuelve a entrar revisando carnés, invitaciones y permisos. Se presenta hasta una uva. Al final, expedientes para echar a los de los audios largos. 3 turnos, unos 6 min.' },
  jefe: { name: 'El examen final de Miguel', icon: '👑', C: Jefe, unit: 'pts' },
  embolio: { name: 'La venganza de Embolioman', icon: '🦹', C: Embolio, unit: 'pts' },
  malo: { name: 'La venganza de ???', icon: '🦹', C: Malo, unit: 'pts', partes: ['🌙 El tejado', '🔦 A oscuras', '🥊 Cara a cara', '🩸 Cae la capucha', '🫀 Por dentro de Antonio', '🏰 TROMBO TOTAL', '🌟 El súper ataque', '🎬 El final'] },
  laberinto: { name: 'Andrea entre dos tierras', icon: '💉', C: Laberinto, unit: 'pts', partes: ['⛪ Barcelona', '💃 Sevilla', '🤝 Catalanes contra andaluces'], how: 'El juego de Andrea: recorre el laberinto deslizando el dedo, recoge las piñitas y que no te pillen. La jeringa los duerme. Barcelona, Sevilla y, al final, los dos bandos a la vez: cuando discutan, pasa por en medio y pon paz. 3 min.' },
  paula: { name: 'Miss Paula', icon: '👩‍🏫', C: Paula, unit: 'pts', how: 'El juego de Paula en 3 fases (3:45 min): pilla las trastadas de sus alumnos sin tocar a los que se portan bien, contesta sus dudas de inglés y haz caso a la pizarra, sirve a los guiris en un chiringuito de Torre del Mar y ayuda a Mario a atrapar los antojos de Paula.' },
  racha: { name: 'Que no se rompa la racha', icon: '🔥', C: Racha, unit: 'pts', partes: ['📱 El móvil de Miguel', '🍍 Activa Team Piñita', '👀 ¿Quién se apunta?', '🏃‍♀️ La carrera de la llama', '😮‍💨 El Bajón', '🌧️ Lluvia de dopamina', '🎬 El final'], how: 'El juego de la racha de Miguel y Claudia, en cuatro partes que se juegan distinto: reparte vídeos y tuits con el dedo, toca a quien esté escribiendo en Team Piñita, corre y salta un año entero con la llama y rebota vídeos con una manta contra El Bajón. Unos 3:30 min.' },
  jamon: { name: 'Loncha a loncha', icon: '🍖', C: Jamon, unit: 'pts', partes: ['🔪 El primer plato', '🦴 Cerca del hueso', '🍽️ El jamonero cojo'], how: 'Corta jamón siguiendo la línea con el cuchillo: cuanto más cerca, más fina sale la loncha. Luego arrastra cada una a su hueco del plato. Rodea el hueso y dale un manotazo a quien venga a picar. 3 partes, 3 min.' },
  mario: { name: 'Cosas de Mario', icon: '🪖', C: Mario, unit: 'pts', partes: ['📓 Cae el cuaderno', '✍️ La muletilla definitiva', '📜 La herencia y la Regla de Oro', '🍺 El Santuario', '🎉 La inauguración', '📻 La radio', '🥷 La infiltración', '🔫 El asalto: el almacén', '🏭 El asalto: la cadena de montaje', '❄️ El asalto: el patio', '🚁 El asalto: el helicóptero', '🪖 El tanque del becario', '🚩 Izar la bandera', '👶 El saludo a Leo'], how: 'El juego de Mario en 3 partes (unos 14 min): junta en orden los trozos de sus muletillas, contrata al personal de su pub (recuerda la Regla de Oro) y, el 1 de enero, cuélate en la base del becario sin que te vean y recupera los churros a tiros de polvorón, en primera persona y moviéndote por donde quieras, hasta dar con su tanque. Si ves un Tinotaki, tócalo.' },
  mabel: { name: 'Que no se despierte Mabel', icon: '😴', C: Mabel, unit: 'pts', partes: ['🍕 El picoteo', '🤫 Callar a los ruidosos', '🛏️ Todos a la cama', '⏰ El final'], how: 'Fiesta en el campo a las tantas y Mabel durmiendo: arrastra para moverte (poco, de puntillas; mucho, corriendo) y suelta para quedarte de estatua cuando se asome. 3 fases: llevar el picoteo a la hoguera, callar a los ruidosos y meter a todos en la cama. 3 min.' },
}

// Juegos cedidos por los alumnos de Miguel (se cargan en un iframe desde /alumnos)
export const STUDENT_GAMES = {
  'regalo-o-carbon': { name: '¡Regalo o Carbón!', icon: '🎁', file: 'regalo-o-carbon.html', how: 'Arrastra cada regalo al árbol y cada saco de carbón a la carbonera antes de que estallen. Si uno explota, se acaba la partida.' },
  'regalo-express': { name: 'Regalo Express', icon: '🏹', file: 'regalo-express.html', landscape: true, turn: true, how: '10 niveles seguidos de tirachinas: arrastra hacia atrás y suelta para colar los regalos por las chimeneas. Cada estrella, 100 puntos. Se juega con el móvil tumbado.' },
  'santa-bros': { name: 'Santa Bros', icon: '🍄', file: 'santa-bros.html', landscape: true, how: 'Plataformas en 5 mundos con 3 vidas. Turrones, enemigos y tiempo sobrante dan puntos. Se acaba al perder las 3 vidas o al vencer al Rey Carbón. Se juega con el móvil tumbado.' },
  'defensa-polo-norte': { name: 'Defensa del Polo Norte', icon: '⛄', file: 'defensa-polo-norte.html', landscape: true, turn: true, how: 'Coloca defensas y aguanta las oleadas de muñecos de nieve zombi (unos 3 min). 100 puntos por zombi derretido, 10 por segundo aguantado y +3000 si salvas el taller.' },
  'ventanilla-del-taller': { name: 'Ventanilla del Taller', icon: '🛂', file: 'ventanilla-del-taller.html', how: 'Eres el elfo de guardia de la ventanilla: revisa los papeles de cada visitante y decide si entra o no, en 3 turnos (unos 10-15 min). 250 puntos por acierto, −100 por fallo y bonus por rapidez.' },
}
// componentes estables (si cambiaran en cada render, el iframe se recargaría)
for (const [key, g] of Object.entries(STUDENT_GAMES)) { g.key = key; g.C = (props) => createElement(External, { ...props, game: g }) }
// El segundo juego suele ser de los alumnos, pero también puede ser uno propio (p. ej. Dosis perfecta el 28)
export function gameFor(key, slot) {
  // si un día tiene un juego que aún no está publicado, sale Reflejos en vez de quedarse la pantalla en blanco
  return (slot === 2 ? STUDENT_GAMES[key] || GAMES[key] : GAMES[key]) || (key ? GAMES.reflejos : undefined)
}
