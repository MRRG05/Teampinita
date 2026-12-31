import { maloOculto } from '../util'
import { PARAGUAS } from './porteroGente'

// Quién pasa por la ventanilla de «El portero del grupo» y qué dice. Los dibujos, en porteroGente.js.
// hi: al llegar; yay: si entra; bye: si se queda fuera. En los que se fueron, pablo es lo que suelta Pablo al verlos.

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

// ---------- los que se fueron ----------
// Con cariño: la broma es lo que hicieron en el grupo, nunca cómo son. theme.fuera = ['Nombre'] quita a quien haga falta sin publicar nada.
// falla(c, r, t0): lo suyo cuando los papeles vienen mal. sitio: en qué puesto de la cola de su turno llegan.
export const EXES = [
  { k: 'marip', name: 'MariP', job: 'Nutricionista', why: '4.312 mensajes sin leer', turno: 1, sitio: 1,
    hi: '¿Que me echasteis? ¿Cuándo? No me ha llegado nada 📵', pablo: 'La avisé por el grupo de que la echaba. Sigue sin leerlo 🙃', yay: '¡Gracias! ¿Me hace alguien un resumen? 📵', bye: 'Da igual, no lo iba a leer 🍎',
    look: { hair: '#7a4a2a', corte: 'semi', fem: 1, traje: 'bata', c: '#8fce5a', cruz: '#7ab83a', obj: '🍎' },
    falla: (c) => { c.docs.perm.name = '(ponga aquí su nombre)'; c.bad = ['p.name']; c.why = 'No se ha leído ni el impreso: donde iba su nombre no puso nada.' } },
  { k: 'laura', name: 'Laura', job: 'Estuvo un día', why: 'Duró 1 día', turno: 1, sitio: 3,
    hi: 'Estuve un día, al principio del todo. ¿Os acordáis? 👋', pablo: 'Un día estuvo. Pero qué día 🥲', yay: '¡Ya estoy dentro! …Bueno, me tengo que ir', bye: 'Cero días. Récord nuevo 👋',
    look: { hair: '#a8743a', corte: 'medio', fem: 1, traje: 'pegatina', c: '#ff8f5a', peg: '1 DÍA', pose: 'saluda' }, falla: sinSello },
  { k: 'andres', name: 'Andrés', job: 'Lo mismo que Laura', why: 'Lo mismo que Laura', turno: 1, sitio: 4,
    hi: 'Lo mismo que Laura 👋', pablo: 'Otro que duró un día. El mismo día. Estuvimos a tope', yay: 'Lo mismo que Laura 👋', bye: 'Lo mismo que Laura 👋',
    look: { hair: '#3a2618', corte: 'corto', traje: 'pegatina', c: '#4a90d9', peg: 'IGUAL QUE LAURA', pose: 'saluda' }, falla: sinSello },
  { k: 'juan', name: 'Juan', job: 'Millonario (dice)', why: 'Nos flexeó con el dinero y se fue', turno: 1, sitio: 6, bribe: 500,
    hi: 'Mira, te hago un bizum de 500 € y aquí no ha pasado nada 😉', pablo: 'Ojo con la cartera. La tuya 👀', yay: 'Quédate con el cambio 😎', bye: 'Tú no sabes con quién hablas… ¿me dejas para el taxi? 💸',
    look: { hair: '#d8b25a', corte: 'tupe', barba: 'corta', barbaC: '#c49a45', gafas: 'sol', traje: 'lentejuelas', obj: '💸', on: 48 } },
  { k: 'claudiac', name: 'Claudia', apodo: 'Claudia, la de La Coruña', corto: 'Claudia (La Coruña)', job: 'La de La Coruña', why: 'Se mudó a La Coruña y desapareció', turno: 1, sitio: 8, lluvia: true,
    hi: 'Perdón, que vengo de La Coruña y chispeaba un poco ☔', pablo: 'Ojo, que hay dos Claudias. Esta es la de La Coruña y sí necesita permiso', yay: '¡Qué bien, un techo! ☔', bye: 'Me vuelvo a La Coruña. Andando ☔',
    look: { hair: '#8a5a34', corte: 'ondas', fem: 1, traje: 'chubasquero', c: '#ffc524', mesa: '🐙', mn: 46, obj: PARAGUAS },
    falla: (c) => { const m = miembro('claudia'); c.docs.carne.look = m.look; c.docs.carne.job = m.job; c.bad = ['c.photo', 'c.job']; c.why = 'Trae el carné de la otra Claudia, la del grupo. No cuela.' } },
  { k: 'matias', name: 'Matías', get job() { return maloOculto() ? 'Prefiere no decirlo' : 'Embolioman' }, why: 'Se picó con Pablo', turno: 1, sitio: 10,
    hi: 'Vengo en son de paz. ¿Está Pablo? Por saberlo, eh 👀', pablo: '¿Matías? Dile que no estoy. Dile que he salido a fumar 🚬', yay: 'Vale. Pero que no se ponga a mi lado 😤', bye: 'No, si ya me iba. Me iba yo solo 😤',
    look: { hair: '#4a2e1c', corte: 'corto', traje: 'sudadera', c: '#4a6a8a', pose: 'cruzados', serio: 1 },
    falla: (c) => { c.docs.perm.stamp = 'propio'; c.bad = ['p.stamp']; c.why = 'Se lo ha sellado él mismo: pone MATÍAS · ADMIN.' } },
  { k: 'elena', name: 'Elena', job: 'La del hielo', why: 'Bajó a por hielo y hasta hoy', turno: 2, sitio: 1,
    hi: 'Ya traigo el hielo. ¿Sigue la fiesta? 🧊', pablo: 'Bajó a por hielo. Y ha vuelto con el hielo. Respeto 🧊', yay: 'Os lo dejo en el fregadero 🧊', bye: '¿Y qué hago yo con cuatro bolsas de hielo? 🧊',
    look: { hair: '#17120f', corte: 'medio', fem: 1, sube: 1, traje: 'abrigo', c: '#2f8f8a', buf: '#f3f7fb', mesa: '🧊', mn: 50, obj: '🧊' },
    falla: (c) => { c.docs.perm.stamp = 'mojado'; c.bad = ['p.stamp']; c.why = 'Se le ha derretido el hielo encima y el sello se ha borrado. Sin sello no se entra.' } },
  { k: 'marga', name: 'Marga', job: 'Médica', why: 'garabato', turno: 2, sitio: 5,
    hi: '¿Quién está malito por aquí? 🩺', pablo: 'Letra de médico. O pone que la dejes pasar, o paracetamol cada ocho horas', yay: 'Entro cinco minutos, que os conozco 🩺', bye: 'Vale. Pero luego no me mandéis fotos de granos 🩺',
    look: { hair: '#7a4a2a', corte: 'ondas', fem: 1, sube: 1, traje: 'bata', c: '#3f8fd0', cruz: '#e0283f', fonendo: 1, obj: '📋' },
    falla: (c) => { c.docs.perm.stamp = 'medico'; c.bad = ['p.stamp']; c.why = 'Ese sello es el del centro de salud, no el de Pablo.' } },
  { k: 'rosa', name: 'Rosa', job: 'La del silencio', why: 'Silenció el grupo «8 horas»', turno: 2, sitio: 9,
    hi: 'Lo silencié ocho horas y se me fue de las manos 🔕', pablo: 'Ocho horas, dijo. Y yo guardándole el sitio', yay: 'Qué escándalo tenéis aquí montado 🔕', bye: 'Pues mejor, que así descanso 🔕',
    look: { hair: '#17120f', corte: 'rizos', fem: 1, comp: 'cascos', compC: '#ff74ae', traje: 'jersey', c: '#8a3fa0', pose: 'apoya' },
    falla: (c, r, t0) => { c.docs.carne.exp = t0 - r.int(20, 300) * 86400000; c.bad = ['c.exp']; c.why = 'El carné le caducó mientras lo tenía silenciado.' } },
]
// Laura y Andrés: lo que le pase a ella le pasa a él (antes: el caso de Laura)
function sinSello(c, r, t0, antes) {
  const sello = antes ? antes.docs.perm.stamp : r.pick([null, 'typo', 'red', 'blue'])
  c.docs.perm.stamp = sello; c.bad = ['p.stamp']; c.why = (sello ? 'Ese sello no es el de Pablo. ¡Falsificado!' : 'El permiso no lleva el sello de Pablo.') + (antes ? ' Lo mismo que Laura.' : '')
}
// Lo que pasa en el chat del final si han entrado. sys: aviso del grupo; yo: quien vuelve; el resto, la clave del miembro o Pablo
export const EX_CHAT = {
  marip: [['yo', '¿Alguien me hace un resumen? 🙈']],
  laura: [['sys', 'Laura se ha unido al grupo'], ['sys', 'Laura ha salido del grupo'], ['pablo', 'Cuatro segundos. Ha batido su récord 👏']],
  andres: [['sys', 'Andrés se ha unido al grupo'], ['yo', 'Lo mismo que Laura 👋'], ['sys', 'Andrés ha salido del grupo']],
  juan: [['sys', '⚠️ Bizum de 500 € de Juan devuelto: fondos insuficientes'], ['yo', 'Será cosa del banco. ¿Alguien me adelanta 20 €? 💸']],
  claudiac: [['yo', '¡Hola! Aquí sigue chispeando ☔'], ['claudia', 'JAJAJA ¿pero cuántas Claudias somos? 😂']],
  matias: [['sys', 'Matías y Pablo están escribiendo…'], ['yo', 'Hola.'], ['pablo', 'Hola.'], ['yo', '👍'], ['pablo', '👍'], ['sys', 'Paz firmada 🤝']],
  elena: [['yo', 'Os he dejado el hielo en el fregadero 🧊 ¿Quién ha bajado la música?']],
  marga: [['mario', 'Marga, una cosita: me duele aquí 👉'], ['yo', 'Llevo cuarenta segundos en el grupo 🩺']],
  rosa: [['yo', 'Qué ruido hacéis. Lo silencio un ratito 🔕'], ['sys', 'Rosa silenció el grupo durante 8 horas']],
}

// ---------- expedientes ----------
export const CHAINS = ['Si no reenvías esto a 10 grupos, se te caerá el pelo', 'URGENTE: WhatsApp será de pago desde mañana', 'Reenvía esta piña 🍍 y tendrás suerte en la cena', 'Mi primo que es policía dice que…', 'Pon esto en tu estado o te clonan la tarjeta', 'El que no lo reenvíe friega los platos en Reyes']
export const AUDIO_LARGO = ['«Bueno, os lo resumo rápido…»', '«Es que esto por escrito no se entiende…»', '«Espera, que me he perdido. Empiezo otra vez…»', '«Y entonces ella me dice, y yo le digo…»', '«Nada, una cosita…»', '(se oye la tele de fondo todo el rato)']
export const AUDIO_CORTO = ['«Vale»', '«Voy»', '«¿Qué?»', '(solo se oye el coche)', '«Que sí, que voy»', '(risa de Claudia de fondo)']
export const BIZUM_SI = ['«cena 🍤»', '«lo del cadáver»', '«por los servicios prestados»', '«rescate de Pablo»', '«medio riñón»', '«tú ya sabes»', '«croquetas»', '«no preguntes»']
export const BIZUM_NO = ['«mañana sin falta»', '«¿no lo había pagado ya?»', '«es que no tengo cobertura»', '«te lo doy en mano»', '«apúntamelo»', '(visto a las 09:12)']
export const EXCUSAS = ['¿Yo? Pero si soy un amor 😇', '¿Me vas a echar? ¿A mí?', 'Revisa bien, que yo me porto genial', 'Esto es una persecución 😤', 'Yo solo pasaba por aquí 😇', 'Eso no es mío, me lo han metido ahí']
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
    { i: '🔁', t: 'Los que se fueron: permiso de reingreso a su nombre y con el sello de Pablo.', isNew: true },
  ],
  [
    { i: '🎙️', t: 'Expedientes: FUERA si su último audio pasa de 3:00.', isNew: true },
    { i: '🔗', t: 'FUERA si reenvía cadenas.', isNew: true },
    { i: '💸', t: 'FUERA si no ha pagado el bizum de la cena. El concepto da igual.', isNew: true },
  ],
]
export const PHASES = [
  { name: 'Todos fuera', desc: 'Pablo ha echado a todo el grupo sin querer', say: 'Le di a «eliminar» al cambiar la foto del grupo… Tú revisa los carnés, que yo salgo a fumar 🚬', anyo: 'Feliz año. Fui a felicitaros y le di a «eliminar»… a todos. Tú revisa los carnés, que yo salgo a fumar 🚬' },
  { name: 'Los que se fueron', desc: 'Llegan acompañantes… y gente que ya no estaba', say: 'Se ha corrido la voz y viene hasta gente que se fue. Ojo con las invitaciones y con mi sello 👀' },
  { name: 'Limpieza del grupo', desc: 'Además, revisa los expedientes', say: 'Antes de la cena, limpieza. Los audios largos, a la calle 🎙️' },
]
// Tonterías que no dan puntos: tocar a quien está en la ventanilla, el timbre, la bola de nieve o a Pablo, y quedarse pensando
export const COSQUILLAS = ['¡Eh! ¡Las manos quietas! 😳', 'Jajaja, cosquillas no 😂', '¿Me vas a cachear? 🤨', '¡Que me despeinas! 💇', 'Eso cuenta como abrazo 🤗', '¿Tengo monos en la cara? 🐒']
export const TIMBRE = ['Con una vez basta, ¿eh? 🛎️', 'Deja el timbre, que me pones nervioso 🚬', 'Como suene otra vez, lo tiro por la ventana 🛎️']
export const TOCAR_PABLO = ['¿Qué? Estoy fumando 🚬', 'Si es por el carné, mañana lo renuevo', 'Yo solo le di a un botón. Uno 🙄', 'Tengo 1.500 alarmas y ninguna ganas', 'No me toques, que pierdo la cobertura 📱', '¿Has probado a reiniciar el grupo?']
export const LENTO = ['Sin prisa, ¿eh? Que hay cola 🚬', 'Te lo estás aprendiendo de memoria, ¿no? 👀', 'Los de atrás empiezan a hacer amigos 🍻', '¿Llamo a un adulto? 🚬']
export const GOOD = ['Bien visto. Eso es criterio de admin 👌', 'Te nombro coadmin 🍍', 'Así me gusta, orden en el grupo', 'Anoto: «rigurosa capacidad de análisis» ✍️', 'Ni yo lo habría hecho mejor 🚬', 'A este paso me jubilas 🚬']
export const BAD = ['¿Pero qué has hecho? 🤦', 'Esto en terapia lo llamamos «evitación»', 'Me lo apunto para tu evaluación 📝', 'Ya me llenan el grupo de stickers…', 'Respira hondo y lee las normas 📖']
