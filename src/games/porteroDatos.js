import { CROQUETAS, GUITARRA, MANCUERNA } from './porteroGente'

// Quién pasa por la ventanilla de «El portero del grupo» y qué dice. Los dibujos, en porteroGente.js.
// hi: al llegar; yay: si entra; bye: si se queda fuera; pablo: lo que suelta Pablo al ver a alguien.

// ---------- el grupo ----------
export const MEMBERS = [
  { k: 'mabel', name: 'Mabel', job: 'Farmacéutica', look: { hair: '#5a3420', corte: 'flequillo', comp: 'mickey', fem: 1, traje: 'bata', c: '#e63946', obj: '💊' },
    hi: ['¡Holiii! ¿Pablo nos ha echado a todos? 🏰', 'Traigo receta para entrar 💊'], yay: '¡Yupi! Vitaminas para todos 💊', bye: 'Pues no hay ibuprofeno para nadie 😤', msg: '¿Peli de Disney esta noche? 🏰', typo: ['Mabell', 'Maribel', 'Mable'] },
  { k: 'cristina', name: 'Cristina', job: 'Matrona', look: { hair: '#7a4a28', corte: 'mono', comp: 'lazo', fem: 1, traje: 'pijama', c: '#ff9fbb', obj: '🍼' },
    hi: ['Rápido, que tengo un parto a las cinco 👶', 'Vengo de guardia, déjame pasar'], yay: '¡Gracias! Me voy, que ya empuja 👶', bye: '¿Y si te pones tú de parto, qué? 😤', msg: 'Hoy han nacido seis, estoy muerta 😴', typo: ['Cristna', 'Christina', 'Crisitna'] },
  { k: 'paula', name: 'Paula', job: 'Profe de inglés', look: { hair: '#2a1710', corte: 'rizos', fem: 1, traje: 'blazer', c: '#e8b520', obj: '📘' },
    hi: ['Hello! Can I come in, please? 🇬🇧', 'Desde Vélez con amor 💛'], yay: 'Thank you, darling! 💛', bye: 'Excuse me? Suspenso en inglés 📕', msg: 'Happy Christmas, guys! 🎄', typo: ['Paola', 'Pualla', 'Paulla'] },
  { k: 'andrea', name: 'Andrea', job: 'Anestesista', look: { hair: '#2e1d14', corte: 'coleta', comp: 'quirofano', fem: 1, traje: 'pijama', c: '#35b0a3', obj: '💉' },
    hi: ['Vengo desde Barcelona solo para esto 💉', 'Ábreme o te duermo 😴'], yay: 'Te debo una siesta. De las buenas 😴', bye: 'Cuenta hacia atrás desde diez… 💉', msg: 'Os veo dormidos, y no es cosa mía 💉', typo: ['Andra', 'Andreá', 'Adrea'] },
  { k: 'carmen', name: 'Carmen', job: 'Trabajadora social', look: { hair: '#1f140e', corte: 'melena', comp: 'flor', fem: 1, traje: 'flamenca', c: '#d62839', pose: 'saluda' },
    hi: ['¡Quillo, ábreme, que vengo de Ayamonte! 💃', '¿Quién ha cerrado la puerta?'], yay: '¡Olé tú! ¿Dónde está el rebujito? 💃', bye: 'Esto en Ayamonte no pasa 😤', msg: 'Este finde, Ayamonte. ¿Quién se viene?', typo: ['Carmén', 'Cramen', 'Carmela'] },
  { k: 'camille', name: 'Camille', job: 'Francesa', look: { hair: '#a8743a', corte: 'bob', comp: 'boina', fem: 1, traje: 'marinera', c: '#1d2d50', obj: '🥖' },
    hi: ['Bonjour! ¿Es aquí el grupo? 🇫🇷', 'Michel dice que me dejes pasar'], yay: 'Merci beaucoup ! 🥖', bye: 'Oh là là… quel portero 🙄', msg: 'Joyeux Noël à tous ! 🇫🇷', typo: ['Camila', 'Camile', 'Camilla'] },
  { k: 'esther', name: 'Esther', job: 'Azafata', look: { hair: '#c99a5b', corte: 'mono', delante: 'flequillo', comp: 'vuelo', fem: 1, traje: 'azafata', c: '#20366e', obj: '🧳', on: 42 },
    hi: ['Embarque prioritario, por favor ✈️', 'Tengo escala, date prisa'], yay: 'Embarque completado ✈️', bye: 'Las quejas, en el mostrador 14 ✈️', msg: 'Aterrizo a las 22:40 ✈️', typo: ['Ester', 'Eshter', 'Esthel'] },
  { k: 'claudia', name: 'Claudia', job: 'Marketing', look: { hair: '#6b3d22', corte: 'melena', fem: 1, traje: 'blazer', c: '#ff7fae', obj: '📱', on: 40 },
    hi: ['JAJAJA ¿pero cómo nos ha echado? 😂', 'Déjame pasar, que tengo temario 📚'], yay: 'JAJAJA ¡gracias! Qué fuerte 😂', bye: 'JAJAJA… ah, que va en serio 😐', msg: 'JAJAJAJAJAJAJAJA', typo: ['Clauida', 'Cladia', 'Claudía'] },
  { k: 'antonio', name: 'Antonio', job: 'Bombero', look: { hair: '#2b1a10', corte: 'rapado', comp: 'casco', traje: 'bombero', c: '#c9252f', obj: '🪓', on: 50 },
    hi: ['Abre o tiro la puerta con el hacha 🪓', 'Aquí huele a humo… Pablo, ¿eres tú?'], yay: 'Menos mal, que ya cogía carrerilla 🪓', bye: 'Vale. Voy a por la escalera 🚒', msg: '¿Quién entrena mañana? 💪', typo: ['Antoño', 'Antonío', 'Atnonio'] },
  { k: 'michel', name: 'Michel', job: 'Historiador', look: { hair: '#2e1b10', corte: 'raya', barba: 'bigote', barbaC: '#24140a', traje: 'tweed', c: '#7d5c3c', obj: '📜' },
    hi: ['Esto ya pasó en la Toma de la Bastilla 📜', 'Vengo a reclamar mi sitio histórico'], yay: 'Este momento pasará a la historia 📜', bye: 'La historia te juzgará 📜', msg: 'Dato histórico del día: … 📜', typo: ['Michael', 'Mitchel', 'Michell'] },
  { k: 'mario', name: 'Mario', job: 'Capitán', look: { hair: '#4a3220', corte: 'rapado', comp: 'ejercito', traje: 'militar', c: '#5b6f3c', pose: 'firmes' },
    hi: ['¡Permiso para entrar, mi admin! 🎖️', 'A la orden. ¿Por dónde se entra?'], yay: '¡A sus órdenes, portero! 🎖️', bye: 'Esto va a consejo de guerra 🎖️', msg: '¡Buenos días, Team! 🇪🇸', typo: ['Marío', 'Mairo', 'Marco'] },
  { k: 'alvarito', name: 'Alvarito', job: 'Ingeniero electrónico', look: { hair: '#3a2416', corte: 'corto', comp: 'costal', traje: 'hermano', c: '#6b1f5a', obj: '🕯️' },
    hi: ['Vengo de la caseta, no me hagas esperar 🎡', 'Que me pierdo la Madrugá 🕯️'], yay: '¡Al cielo con él! 🕯️', bye: 'Me quedo aquí hasta la Madrugá 🕯️', msg: 'Ya queda menos para la Madrugá 🕯️', typo: ['Albarito', 'Alvaro', 'Alvarrito'] },
  { k: 'miguel', name: 'Miguel', job: 'Profe de informática', look: { miguel: 1, hair: '#1b1614', traje: 'polo', c: '#2f6fb0', obj: '💻' },
    hi: ['Que soy el de la app, ¡déjame pasar! 💻', 'Ya te vale, Pablo… 🙄'], yay: 'Sabia decisión. Los puntos los cuento yo 😏', bye: 'Cuidado, que los puntos los cuento yo 😏', msg: 'Mirad el ranking, que hay sorpresas 🏆', typo: ['Migel', 'Miguél', 'Miquel'] },
]
export const miembro = (k) => MEMBERS.find((m) => m.k === k)
export const PABLO = { name: 'Pablo', job: 'Informático', look: { hair: '#5a3a22', corte: 'revuelto', barba: 'tresdias', barbaC: '#6b4a2e', extra: 'pinganillo', traje: 'admin', c: '#23252f', obj: '🚬', on: 38, ox: 168, oy: 132 } }
export const JOBS = MEMBERS.map((m) => m.job)

// ---------- gente de fuera que intenta colarse ----------
export const STRANGERS = [
  { name: 'Bot Inversiones', job: 'Asesor financiero', hi: '¿Quieres ganar 3.000 € al mes desde casa? 💸', bye: 'Tú te lo pierdes. Le escribo a tu madre 📈', spam: '💸 ¡Últimas plazas! Invierte 100 € y gana 3.000 € al mes 📈', look: { hair: '#1f1a1c', corte: 'degradado', gafas: 'negras', traje: 'camisa', c: '#2b2f3f', obj: '📈' } },
  { name: 'Vecino del 4º', job: 'Presidente de escalera', hi: '¿Esto es el grupo de la comunidad?', bye: 'Esto va a la próxima junta 🏘️', spam: 'Recordad que el jueves hay junta de vecinos 🏘️', look: { hair: '#a7a3a0', corte: 'entradas', barba: 'bigote', traje: 'casa', c: '#7a4a4a', obj: '🧾' } },
  { name: 'Paco', job: 'Comercial de robots de cocina', hi: '¿Os hago una demostración? Sin compromiso 🍲', bye: '¿Ni una croqueta de muestra? 🍲', spam: '¿Quién quiere una demostración gratis el domingo? 🍲', look: { hair: '#5a3a22', corte: 'raya', traje: 'camisa', c: '#2f6fe8', mesa: '🍲', mn: 54, pose: 'saluda' } },
  { name: 'Tía Encarna', job: 'Buenos días con flores', hi: 'Hola, cariño, ¿os llegan mis buenos días? 🌷', bye: 'Bueno, hijo. Os lo mando por privado 🌷', spam: '🌷 ¡Feliz martes! Que Dios os bendiga 🌷🌷🌷', look: { hair: '#c9c2c6', corte: 'ricitos', extra: 'rulos', gafas: 'gatunas', fem: 1, traje: 'flores', c: '#a35fc0', obj: '💐' } },
  { name: 'Elfo Fulgencio', job: 'Elfo de juguetería', hi: '¿Es aquí el taller de Papá Noel? 🎁', bye: 'Con el frío que hace fuera… 🎁', spam: '¿Alguien ha visto a Papá Noel? Llevo 3 horas esperando 🎁', look: { hair: '#c8662a', corte: 'corto', extra: 'elfo', traje: 'elfo', c: '#1f8a4c', obj: '🎁' } },
  { name: 'Joaquín', job: 'Jugador de pádel', hi: '¿Esto es «Pádel Domingos»? 🎾', bye: '¿Y no os falta uno para el domingo? 🎾', spam: '¿Pista a las 10? Somos 3 🎾', look: { hair: '#7a5a3a', corte: 'surfero', comp: 'cinta', traje: 'dorsal', c: '#f0a818', num: '3', obj: '🎾' } },
  { name: 'Baltasar', job: 'Rey Mago', hi: 'Vengo un poco pronto, ¿no? 👑', bye: 'Os traigo carbón. Avisados estáis 👑', spam: 'Id dejando los zapatos en la ventana 👑', look: { hair: '#1b1b1b', corte: 'rapado', extra: 'corona', barba: 'corta', piel: 'oscura', traje: 'mago', c: '#6a35b8', obj: '🎁' } },
  { name: 'La de Física', job: 'Profesora de FyQ', hi: 'Esto lo repetís todos en septiembre 🧪', bye: 'Suspendidos. Todos. Otra vez 🧪', spam: 'Mañana examen sorpresa del tema 5 🧪', look: { hair: '#7a5a8a', corte: 'mono', gafas: 'redondas', fem: 1, traje: 'bata', c: '#5a4a8a', cruz: 0, obj: '🧪' } },
  { name: 'La Franco', job: 'Profesora de Lengua', hi: '¡Silencio! Y sin faltas de ortografía ✍️', bye: '«Denegado» no lleva tilde. Te has librado ✍️', spam: 'He visto tres faltas de ortografía en este grupo ✍️', look: { hair: '#4a4648', corte: 'mono', gafas: 'pasta', fem: 1, traje: 'rebeca', c: '#7a2f3a', obj: '✍️' } },
  { name: 'Curro', job: 'Vecino de Montequinto', hi: '¿Esto es el grupo de Montequinto? 🏘️', bye: 'Pues me voy al bar, que allí no piden carné 🍻', spam: '¿Alguien se viene a Montequinto esta noche? 🍻', look: { hair: '#2a1a10', corte: 'corto', comp: 'gorra', compC: '#1f7a4a', traje: 'sudadera', c: '#2f9a63', obj: '🍺' } },
  { name: 'Rafi', job: 'De Dos Hermanas', hi: 'Vengo en el metro desde Dos Hermanas 🚇', bye: 'Una hora de metro para esto 🚇', spam: 'El metro de Dos Hermanas no pasa, ¿alguien me recoge? 🚇', look: { hair: '#1b1b1b', corte: 'ricitos', traje: 'bufanda', c: '#3a5a9a', obj: '🎫' } },
  { name: 'Manolo', job: 'Cuñado', hi: 'Yo es que de grupos entiendo mucho…', bye: 'Ese sello está mal puesto. Te lo digo yo 🤓', spam: 'Os paso un vídeo de un experto que lo explica todo 📹', look: { hair: '#444', corte: 'entradas', barba: 'candado', traje: 'polo', sinPina: 1, c: '#c9962a', pose: 'cruzados' } },
  { name: 'Vanesa, de su compañía', job: 'Telefonista', hi: '¿Es usted el titular del grupo? 📞', bye: 'Le llamo a la hora de la siesta, entonces 📞', spam: '¿Les pillo en buen momento? Son solo veinte minutos 📞', look: { hair: '#8a4a2a', corte: 'alta', extra: 'auriculares', fem: 1, traje: 'camisa', c: '#8a4bd0', obj: '📋' } },
  { name: 'Kike', job: 'Repartidor', hi: 'Traigo quince pizzas a nombre de un tal Pablo 🍕', bye: 'Pues me las como yo 🍕', spam: 'Estoy abajo con las pizzas. ¿Qué piso era? 🍕', look: { hair: '#3a2416', corte: 'corto', comp: 'gorra', compC: '#d6283b', traje: 'reparto', c: '#d6283b', mesa: '🍕', mn: 52, pose: 'apoya' } },
  { name: 'Miau', job: 'Gato', hi: 'Miau.', bye: 'Miau… 😾', spam: 'asdfghjklñ (se ha sentado en el móvil)', look: { tipo: 'gato' } },
  { name: 'Tú, pero de anoche', job: 'Sin dormir', hi: 'Soy tú, pero de anoche. ¿Dónde es el after? 🎉', bye: 'Mañana me lo vas a agradecer 🕶️', spam: '¿Quién se viene a desayunar churros? 🥴', look: { hair: '#6b3d22', corte: 'revuelto', extra: 'cotillon', gafas: 'sol', traje: 'fiesta', c: '#3a86ff', obj: '🥂' } },
]
// Sale a todo el mundo en el primer turno. Su carné, como él, caduca el 31 de diciembre
export const DOS_MIL_26 = { name: 'Don 2026', job: 'Año viejo', pablo: 'Se acaba de ir y ya quiere volver. Como todos 🎆', exp: Date.UTC(2026, 11, 31), hi: '¿Puedo quedarme un ratito más? Solo un año 🥺', bye: 'No sabéis lo que teníais 👴', spam: 'Propongo repetir 2026 entero. ¿Votamos? 🗳️', look: { hair: '#f1ede4', corte: 'entradas', barba: 'barba', barbaC: '#f1ede4', traje: 'banda', c: '#2b2833', obj: '⌛' } }

// ---------- invitados: los trae alguien del grupo ----------
export const GUESTS = [
  { name: 'Lucía', job: 'Prima de Esther', by: 'Esther', hi: 'Me ha dicho mi prima que venga ✈️', look: { hair: '#d4a25a', corte: 'medio', fem: 1, traje: 'abrigo', c: '#ff70a6', buf: '#fff1f6', pose: 'saluda' } },
  { name: 'Rocío', job: 'Amiga de Ayamonte', by: 'Carmen', hi: '¡Vengo con Carmen, illo! 💃', look: { hair: '#2a1a10', corte: 'coleta', comp: 'flor', compC: '#ffcf33', fem: 1, traje: 'flamenca', c: '#1f8a6a', pose: 'saluda' } },
  { name: 'Jorge', job: 'Compañero del parque', by: 'Antonio', hi: 'Antonio dice que traiga el extintor 🧯', look: { hair: '#3a2a1c', corte: 'rapado', barba: 'corta', traje: 'bombero', c: '#23304a', obj: '🧯' } },
  { name: 'Bea', job: 'Compi de opos', by: 'Claudia', hi: 'Vengo a estudiar con Claudia 📚', look: { hair: '#8a4a2a', corte: 'bob', gafas: 'carey', fem: 1, traje: 'sudadera', c: '#9b5de5', obj: '📚' } },
  { name: 'Pierre', job: 'Primo de Camille', by: 'Camille', hi: 'Bonsoir! Je viens avec Camille 🥐', look: { hair: '#c9a26a', corte: 'corto', comp: 'boina', compC: '#8a2f3a', barba: 'fino', traje: 'marinera', c: '#2f5fa8', obj: '🥐' } },
  { name: 'Nerea', job: 'Compañera de farmacia', by: 'Mabel', hi: 'Me manda Mabel con las vitaminas 💊', look: { hair: '#5a3420', corte: 'mono', fem: 1, traje: 'bata', c: '#7dd0a0', obj: '🍊' } },
  { name: 'Nacho', job: 'Hermano de cofradía', by: 'Alvarito', hi: 'Vengo de parte de Alvarito 🕯️', look: { hair: '#1f140e', corte: 'tupe', traje: 'hermano', c: '#2b2833', pose: 'apoya' } },
  { name: 'Sergio', job: 'Opositor de Historia', by: 'Michel', hi: 'Michel me ha pasado el temario 📜', look: { hair: '#5a3a22', corte: 'ricitos', gafas: 'redondas', traje: 'rebeca', c: '#6b7f4a', obj: '📖' } },
]
export const FAKE_SIGNERS = ['Pablito', 'Jose Luis', 'El Admin', 'Tu primo', 'Paco', 'Manoli']

// Leo, el recién nacido de Mario y Paula: visita especial que sale a todo el mundo y siempre entra
export const LEO = { name: 'Leo', job: 'Recién nacido', look: { tipo: 'bebe' } }

// ---------- visitas raras: no son del grupo, pero pueden traer un permiso de Pablo ----------
// falla(c, r, t0): lo suyo cuando los papeles vienen mal. turno y sitio: cuándo y en qué puesto de la cola llegan.
const DIA = 86400000
export const VISITAS = [
  { k: 'paqui', name: 'Paqui', apodo: 'Paqui, la del quinto', job: 'Vecina del 5.º', why: 'Quejarse del ruido', turno: 1, sitio: 1,
    hi: 'Bajaba a quejarme del ruido, pero… ¿queréis croquetas? 😇', pablo: 'Con croquetas se entra. Pero mírale el sello, que me conozco el truco', yay: 'Hala, todos a la mesa. ¡Y esa música, más alta!', bye: 'Pues llamo a la policía. Y las croquetas se vienen conmigo 😤',
    look: { hair: '#b5533c', corte: 'bob', comp: 'aros', gafas: 'gatunas', fem: 1, traje: 'casa', c: '#d0668c', mesa: CROQUETAS },
    falla: (c) => { c.docs.perm.stamp = 'grasa'; c.bad = ['p.stamp']; c.why = 'Una croqueta se sentó encima del sello: solo queda la mancha de aceite.' } },
  { k: 'uva', name: 'La uva n.º 13', job: 'Uva', why: 'Sobró en las campanadas', turno: 1, sitio: 3,
    hi: 'Soy la uva número trece. En las campanadas no me quiso nadie 🥺', pablo: 'Esto ya es pasarse. …Bueno, si trae permiso 🍇', yay: '¡Por fin! ¿A quién le toco? 🍇', bye: 'Pues acabaré en una macedonia 🍇',
    look: { tipo: 'uva' },
    falla: (c) => { c.docs.perm.name = 'La uva n.º 12'; c.bad = ['p.name']; c.why = 'El permiso es de la uva número doce. Esa sí se la comió alguien.' } },
  { k: 'sobre', name: 'El del sobre', job: 'Asuntos propios', why: 'Prefiere no decirlo', turno: 1, sitio: 5, bribe: 500,
    hi: 'Usted no me ha visto. Le hago un bizum de 500 € y aquí paz 🤫', pablo: 'Ojo con la cartera. La tuya 👀', yay: 'Aquí no ha pasado nada 🤫', bye: 'Pues devuélvame el sobre. Y el bolígrafo ✉️',
    look: { hair: '#2a2420', corte: 'corto', extra: 'sombrero', gafas: 'sol', barba: 'bigote', traje: 'abrigo', c: '#a08457', buf: '#8a6f45', obj: '✉️', on: 44 } },
  { k: 'yoli', name: 'Yoli', job: 'Influencer', why: 'Una colaboración', turno: 1, sitio: 7,
    hi: 'Entro gratis y os menciono en una historia, ¿vale, amores? 🤳', pablo: 'Pregúntale si me sigue 👀', yay: '¡Familiaaa, estamos dentro! 🤳', bye: 'Pues os dejo de seguir. A los catorce 💅',
    look: { hair: '#f0c25a', corte: 'princesa', gafas: 'corazon', fem: 1, traje: 'fiesta', c: '#ff5fa8', obj: '📸', on: 42 },
    falla: (c) => { c.docs.perm.stamp = 'propio'; c.bad = ['p.stamp']; c.why = 'Se lo ha sellado ella misma: pone «YOLI · ADMIN».' } },
  { k: 'izan', name: 'Izan', apodo: 'Izan, de 2.º', job: 'Alumno de Miguel', why: 'Preguntar si entra', turno: 1, sitio: 8,
    hi: 'Profe, ¿esto entra en el examen? 🎒', pablo: 'De vacaciones y todavía preguntando. Pobre Miguel', yay: '¿Y ya están las notas? 🎒', bye: 'Pues lo pongo en la encuesta del profesorado 🎒',
    look: { hair: '#2a1a10', corte: 'ricitos', comp: 'cascos', compC: '#3a86ff', traje: 'sudadera', c: '#ff8f3a', obj: '🎒', on: 48 },
    falla: (c) => { c.docs.perm.stamp = 'typo'; c.bad = ['p.stamp']; c.why = 'Lo ha falsificado él, como las notas: en el sello pone «PAVLO».' } },
  { k: 'noel', name: 'Papá Noel', job: 'Autónomo de temporada', why: 'Recoger devoluciones', turno: 1, sitio: 10,
    hi: '¿Alguien tiene el ticket regalo? Vengo a por las devoluciones 🎅', pablo: 'Trabaja una noche al año. Mi ídolo 🚬', yay: 'Jo, jo, jo. ¿Dónde está el sofá? 🎅', bye: 'A la lista de los malos. De cabeza 🎅',
    look: { hair: '#f6f3ec', corte: 'corto', extra: 'gorronoel', barba: 'noel', barbaC: '#ffffff', traje: 'noel', c: '#d6283b', obj: '🎁' },
    falla: (c) => { c.docs.perm.name = 'Rodolfo (reno)'; c.bad = ['p.name']; c.why = 'El permiso está a nombre del reno, no del suyo.' } },
  { k: 'fermin', name: 'Don Fermín', job: 'Inspector de Hacienda', why: 'Mirar unos bizums', turno: 1, sitio: 12,
    hi: '¿Quién ha cobrado un bizum por «medio riñón»? 🧐', pablo: 'Dile que no estoy. Dile que he salido a fumar 🚬', yay: 'Sigan, sigan. Como si yo no estuviera 🧐', bye: 'Lo anoto. Con recargo 🧐',
    look: { hair: '#5a5552', corte: 'entradas', gafas: 'metal', traje: 'tweed', c: '#56637a', obj: '🧾', on: 44 },
    falla: (c) => { c.docs.perm.stamp = 'hacienda'; c.bad = ['p.stamp']; c.why = 'Ese sello es el de Hacienda, no el de Pablo.' } },
  { k: 'ruben', name: 'Rubén', apodo: 'Rubén, el del gimnasio', job: 'Monitor de gimnasio', why: 'Apuntaros a todos', turno: 2, sitio: 1,
    hi: 'Propósito de año nuevo: empezamos el lunes, ¿no? 💪', pablo: 'Yo ya hago pesas. Con el mechero 🚬', yay: '¡Cien sentadillas para celebrarlo! 💪', bye: 'En febrero no aparece ni uno, os lo digo ya 💪',
    look: { hair: '#1f140e', corte: 'degradado', comp: 'cinta', compC: '#39d98a', barba: 'corta', traje: 'dorsal', c: '#2b2f3f', num: 'GYM', obj: MANCUERNA },
    falla: (c) => { c.docs.perm.name = 'Matrícula gratis'; c.bad = ['p.name']; c.why = 'Eso no es un permiso: es el folleto del gimnasio.' } },
  { k: 'pablo37', name: 'Pablo, de 2037', job: 'Viajero del tiempo', why: 'No puede decirlo', turno: 2, sitio: 5,
    hi: 'Vengo de 2037. Sobre todo, no le des a «eliminar» 🛸', pablo: 'Ese soy yo. Qué bien me conservo 🚬', yay: 'He llegado tarde hasta viajando en el tiempo 🛸', bye: 'En 2037 tampoco me dejas entrar 🛸',
    look: { hair: '#8d8780', corte: 'revuelto', gafas: 'tresd', barba: 'tresdias', barbaC: '#8d8780', extra: 'pinganillo', traje: 'astronauta', c: '#eef1f6', obj: '🛸' },
    falla: (c, r, t0) => { c.docs.carne.exp = t0 - r.int(20, 300) * DIA; c.bad = ['c.exp']; c.why = 'Viene de 2037 y trae el carné caducado. Hay cosas que no cambian.' } },
  { k: 'ramon', name: 'Ramón', apodo: 'Ramón, el tuno', job: 'Tuno desde 1998', why: 'Cantar solo una', turno: 2, sitio: 9,
    hi: 'Una cancioncita y me voy 🎸', pablo: 'Eso dijo en la boda de mi primo. Duró tres días', yay: '🎶 Clavelitooos… 🎶', bye: '¿Y una moneda para la tuna? 🎸',
    look: { hair: '#3a2a22', corte: 'medio', barba: 'candado', traje: 'tuno', c: '#1d1b24', obj: GUITARRA },
    falla: (c, r) => { c.docs.carne.exp = Date.UTC(1998, r.int(0, 11), r.int(1, 28)); c.bad = ['c.exp']; c.why = 'El carné le caducó en 1998. La carrera, ahí sigue.' } },
]
// Lo que pasa en el chat del final si han entrado. sys: aviso del grupo; yo: la visita; el resto, la clave del miembro o Pablo. El tercer dato: es un audio
export const VISITA_CHAT = {
  paqui: [['yo', 'Quedan seis croquetas. Las tengo contadas 👀'], ['antonio', 'Quedan cuatro']],
  uva: [['sys', 'Pablo se ha comido a la uva n.º 13'], ['pablo', 'Estaba ahí, sola, en el plato… 🍇']],
  sobre: [['sys', '⚠️ Bizum de 500 € devuelto: ese señor no existe'], ['pablo', '¿Qué señor? Yo no he visto a ningún señor 🤫']],
  yoli: [['yo', 'Familiaaa, os leo en comentarios 🤳'], ['sys', 'Yoli ha dejado de seguir a 14 personas']],
  izan: [['yo', 'Profe, ¿están ya las notas? 🎒'], ['miguel', 'Izan. Son las doce y media de la noche 🙄']],
  noel: [['yo', '¿Quién pidió «lo que tú quieras»? Eso no se fabrica 🎅'], ['claudia', 'JAJAJA culpable 😂']],
  fermin: [['yo', '¿Quién ha escrito «lo del cadáver» en un bizum? 🧐'], ['sys', 'Pablo eliminó 14 mensajes']],
  ruben: [['yo', 'Mañana a las siete en la puerta del gimnasio 💪'], ['sys', 'Visto por 14. Respuestas: 0']],
  pablo37: [['yo', 'En 2037 seguís sin poner fecha para la cena 🛸'], ['carmen', 'Este finde, Ayamonte 💃']],
  ramon: [['yo', '14:32', true], ['sys', 'Pablo silenció a Ramón, el tuno, para siempre']],
}

// ---------- el cameo ----------
// Al empezar la limpieza asoman un momento los que ya no están en el grupo y Pablo los echa a todos de una patada. Unos segundos y nada más.
// theme.fuera = ['Nombre'] quita a quien haga falta sin publicar nada.
export const COLADOS = [
  ['Marga', { hair: '#7a4a2a', corte: 'ondas', fem: 1, sube: 1, traje: 'abrigo', c: '#3f7fc0', buf: '#f3f7fb' }],
  ['Matías', { hair: '#4a2e1c', corte: 'corto', traje: 'sudadera', c: '#4a6a8a' }],
  ['MariP', { hair: '#7a4a2a', corte: 'semi', fem: 1, traje: 'jersey', c: '#6fae4a' }],
  ['Juan', { hair: '#d8b25a', corte: 'tupe', barba: 'corta', barbaC: '#c49a45', traje: 'camisa', c: '#e8eef8' }],
  ['Elena', { hair: '#17120f', corte: 'medio', fem: 1, sube: 1, traje: 'abrigo', c: '#2f8f8a', buf: '#f0d9a0' }],
  ['Rosa', { hair: '#17120f', corte: 'rizos', fem: 1, traje: 'jersey', c: '#8a3fa0' }],
  ['Andrés', { hair: '#3a2618', corte: 'corto', traje: 'bufanda', c: '#b5533c' }],
  ['Claudia (la otra)', { hair: '#8a5a34', corte: 'ondas', fem: 1, traje: 'abrigo', c: '#e0a526', buf: '#7a4a2a' }],
  ['Laura', { hair: '#a8743a', corte: 'medio', fem: 1, traje: 'rayas', c: '#ff8f5a' }],
]

// ---------- expedientes ----------
export const CHAINS = ['Si no reenvías esto a 10 grupos, se te caerá el pelo', 'URGENTE: WhatsApp será de pago desde mañana', 'Reenvía esta piña 🍍 y tendrás suerte en la cena', 'Mi primo que es policía dice que…', 'Pon esto en tu estado o te clonan la tarjeta', 'El que no lo reenvíe friega los platos en Reyes']
export const AUDIO_LARGO = ['«Bueno, os lo resumo rápido…»', '«Es que esto por escrito no se entiende…»', '«Espera, que me he perdido. Empiezo otra vez…»', '«Y entonces ella me dice, y yo le digo…»', '«Nada, una cosita…»', '(se oye la tele de fondo todo el rato)']
export const AUDIO_CORTO = ['«Vale»', '«Voy»', '«¿Qué?»', '(solo se oye el coche)', '«Que sí, que voy»', '(risa de Claudia de fondo)']
export const BIZUM_SI = ['«cena 🍤»', '«lo del cadáver»', '«por los servicios prestados»', '«rescate de Pablo»', '«medio riñón»', '«tú ya sabes»', '«croquetas»', '«no preguntes»']
export const BIZUM_NO = ['«mañana sin falta»', '«¿no lo había pagado ya?»', '«es que no tengo cobertura»', '«te lo doy en mano»', '«apúntamelo»', '(visto a las 09:12)']
export const EXCUSAS = ['¿Yo? Pero si soy un amor 😇', '¿Me vas a echar? ¿A mí?', 'Revisa bien, que yo me porto genial', 'Esto es una persecución 😤', 'Yo solo pasaba por aquí 😇', 'Eso no es mío, me lo han metido ahí']
// los del grupo que vuelven a la ventanilla en el mismo turno
export const VUELVE = ['Pablo me ha vuelto a echar. Otra vez 🙃', 'Salí a por hielo y ya no me abren 🧊', 'Yo otra vez, que me he dejado el móvil dentro 📱', '¿Otra cola? Si solo he ido a tirar la basura 🗑️', 'Me suena tu cara. ¿Tú no estabas antes? 🤨', 'Pablo le ha dado a «eliminar» sin mirar 🙃', 'Vengo a por la segunda ronda 🍍']
export const FUERA = ['¡Esto lo va a saber mi madre! 😤', '¡Voy a montar otro grupo! 😤', '¡Que era una bromaaa! 😱', '¡No me des tan fuerteee! 🥾']
export const DENTRO = ['Ya te lo decía yo 😇', 'Uf. Qué mal rato 😮‍💨', 'Gracias, portero. Te debo una 🍻']
export const IMPOSTOR_NO = ['Casi cuela 🕵️', 'Vale, vale… ¿hay puerta de atrás? 🕵️', 'Qué ojo tienes, portero 👁️', 'Me dijeron que aquí no miraban 🕵️']

// Lluvia de stickers: quién lo manda y qué pone
export const STICKERS = [['claudia', 'JAJAJA'], ['mario', '¡FIRMES!'], ['antonio', '¿ENTRENAS?'], ['michel', 'DATO'], ['alvarito', '¡OLÉ!'], ['esther', 'AL AIRE'], ['mabel', 'HOLIII'], ['paula', 'HELLO'], ['cristina', '¡EMPUJA!'], ['andrea', 'A DORMIR'], ['carmen', '¡QUILLO!'], ['camille', 'OH LÀ LÀ'], ['miguel', 'RANKING']]

export const RULES = [
  [
    { i: '🍍', t: 'Solo entran los del grupo (mira el censo).' },
    { i: '✍️', t: 'El nombre del carné, bien escrito.' },
    { i: '📅', t: 'Carné en vigor: caduca hoy o más tarde.' },
    { i: '🖼️', t: 'La foto del carné es la persona de la ventanilla.' },
  ],
  [
    { i: '🏷️', t: 'Miembros: la SEÑA del carné cuadra con el censo.', isNew: true },
    { i: '✉️', t: 'Invitados: invitación firmada por un miembro, a su nombre, con su móvil y sin caducar.', isNew: true },
    { i: '🎩', t: 'Visitas raras: permiso a su nombre y con el sello de Pablo.', isNew: true },
  ],
  [
    { i: '🎙️', t: 'Expedientes: FUERA si su último audio pasa de 3:00.', isNew: true },
    { i: '🔗', t: 'FUERA si reenvía cadenas.', isNew: true },
    { i: '💸', t: 'FUERA si no ha pagado el bizum de la cena. El concepto da igual.', isNew: true },
  ],
]
export const PHASES = [
  { name: 'Todos fuera', desc: 'Pablo ha echado a todo el grupo sin querer', say: 'Le di a «eliminar» al cambiar la foto del grupo… Tú revisa los carnés, que yo salgo a fumar 🚬', anyo: 'Feliz año. Fui a felicitaros y le di a «eliminar»… a todos. Tú revisa los carnés, que yo salgo a fumar 🚬' },
  { name: 'Visitas raras', desc: 'Llegan invitados y gente rarísima', say: 'Se ha corrido la voz y viene media ciudad. Ojo con las invitaciones y con mi sello 👀' },
  { name: 'Limpieza del grupo', desc: 'Además, revisa los expedientes', say: 'Antes de la cena, limpieza. Los audios largos, a la calle 🎙️', anyo: 'Año nuevo, grupo limpio. Los audios largos, a la calle 🎙️' },
]
// Tonterías que no dan puntos: tocar a quien está en la ventanilla, el timbre, la bola de nieve o a Pablo, y quedarse pensando
export const COSQUILLAS = ['¡Eh! ¡Las manos quietas! 😳', 'Jajaja, cosquillas no 😂', '¿Me vas a cachear? 🤨', '¡Que me despeinas! 💇', 'Eso cuenta como abrazo 🤗', '¿Tengo monos en la cara? 🐒']
export const TIMBRE = ['Con una vez basta, ¿eh? 🛎️', 'Deja el timbre, que me pones nervioso 🚬', 'Como suene otra vez, lo tiro por la ventana 🛎️']
export const TOCAR_PABLO = ['¿Qué? Estoy fumando 🚬', 'Si es por el carné, mañana lo renuevo', 'Yo solo le di a un botón. Uno 🙄', 'Tengo 1.500 alarmas y ninguna ganas', 'No me toques, que pierdo la cobertura 📱', '¿Has probado a reiniciar el grupo?']
export const LENTO = ['Sin prisa, ¿eh? Que hay cola 🚬', 'Te lo estás aprendiendo de memoria, ¿no? 👀', 'Los de atrás empiezan a hacer amigos 🍻', '¿Llamo a un adulto? 🚬']
export const GOOD = ['Bien visto. Eso es criterio de admin 👌', 'Te nombro coadmin 🍍', 'Así me gusta, orden en el grupo', 'Anoto: «rigurosa capacidad de análisis» ✍️', 'Ni yo lo habría hecho mejor 🚬', 'A este paso me jubilas 🚬']
export const BAD = ['¿Pero qué has hecho? 🤦', 'Esto en terapia lo llamamos «evitación»', 'Me lo apunto para tu evaluación 📝', 'Ya me llenan el grupo de stickers…', 'Respira hondo y lee las normas 📖']
