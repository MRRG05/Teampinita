import { diaJuego } from './util'

// Casino Piñita: monedas de mentira. Aquí, los nombres y las cuentas que comparten las pantallas; los precios y las cuotas los manda el servidor.
// Cómo se ganan más rascas y tiradas. Los da el servidor (tp_ganar); aquí, cómo se cuentan y cómo va cada uno hoy
const veces = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`
export const boletos = (x) => (x.what === 'dorado' ? 'un rasca dorado' : x.what === 'traga' ? veces(x.n, 'tirada', 'tiradas') : veces(x.n, 'rasca', 'rascas'))
export const PORQUE = { juego: 'por jugar a los juegos del día', trivial: 'por tus aciertos en el trivial', marca: 'por batir tu marca en el Salón', racha: 'por tu racha de días jugando', podio: 'por quedar en el podio', rescate: 'porque te has quedado a dos velas' }
export const GANAR = [
  { k: 'juego', icon: '🎮', da: Date.now() < Date.parse('2026-12-31T22:00:00+01:00') ? '1 rasca y 5 tiradas' : '50 piñitas, 1 rasca y 5 tiradas', por: 'por cada juego del día que juegues', va: (e) => (e.dejuegos ? `Hoy llevas ${e.juegos} de ${e.dejuegos}` : null) },
  { k: 'marca', icon: '🕹️', da: '1 rasca', por: 'cada vez que batas tu marca en un juego del Salón', va: (e) => `Hoy llevas ${e.marcas} de 3` },
  { k: 'trivial', icon: '🧠', da: '1 rasca', por: 'por cada acierto en el trivial, cuando salen los resultados' },
  { k: 'racha', icon: '🔥', da: '10 tiradas y un rasca dorado', por: 'si juegas todos los juegos 3 días seguidos, y el dorado a los 5', va: (e) => `Llevas ${veces(e.racha, 'día', 'días')}` },
  { k: 'podio', icon: '🏆', da: '3, 2 y 1 rascas', por: 'para los tres primeros de cada día' },
  { k: 'rescate', icon: '🛟', da: '1 rasca', por: 'al día si te quedas con menos de 20 piñitas, y con tan pocas toca siempre', va: (e) => (e.rescate ? 'Hoy ya lo tienes' : null) },
]

export const APUESTAS = [
  { k: 'gana', icon: '👑', name: 'Gana el día', ask: '¿Quién suma más puntos el próximo día?', say: (a) => `${a} gana el día` },
  { k: 'podio', icon: '🏆', name: 'Top 3', ask: '¿Quién acaba entre los 3 primeros?', say: (a) => `${a}, entre los 3 primeros` },
  { k: 'duelo', icon: '⚔️', name: 'Duelo', ask: 'Elige a dos: el primero que toques queda por delante', say: (a, b) => `${a} queda por delante de ${b}` },
  { k: 'ultimo', icon: '🥔', name: 'Último', ask: '¿Quién juega y queda el último?', say: (a) => `${a} queda el último` },
  { k: 'olvida', icon: '😴', name: 'Se olvida', ask: '¿A quién se le pasa jugar?', say: (a) => `A ${a} se le olvida jugar` },
]
export const corto = (n) => (n || '¿?').split(' ')[0]
export const quien = (d, id) => d.gente.find((p) => p.id === id) || { id, name: 'Modo pruebas', emoji: '🕵️' }
export const decir = (d, b) => APUESTAS.find((x) => x.k === b.kind).say(corto(quien(d, b.target).name), b.rival && corto(quien(d, b.rival).name))
// La misma cuenta que tp_cuota_duelo en la base de datos
export const cuotaDuelo = (a, b) => Math.round(Math.min(6, Math.max(1.1, (0.95 * (a.w + b.w)) / a.w)) * 10) / 10
export const cobra = (stake, odds) => Math.round(stake * odds)
export const fmtCuota = (n) => `x${String(n).replace('.', ',')}`

// Colección 2027: cada cosa, en qué hueco va. Se vende solo entre estas dos horas; lo comprado es para siempre y sale también en su sección de toda la vida
export const ANYO_DESDE = Date.parse('2026-12-30T22:00:00+01:00'), ANYO_HASTA = Date.parse('2027-01-06T22:00:00+01:00')
export const ANYO = { 'gorro-diadema': 'gorro', 'gorro-cava': 'gorro', 'gorro-reloj': 'gorro', 'ropa-uvas': 'ropa', 'ropa-campanadas': 'ropa', 'ropa-discoteca': 'ropa', 'trono-fuegos': 'trono', 'marco-uvas': 'marco', 'marco-anyo': 'marco', 'marco-fuegos': 'marco', 't-gimnasio': 'titulo', 't-tercera': 'titulo', 't-veintiseis': 'titulo', 't-mismacara': 'titulo', 't-churros': 'titulo', 't-anazo': 'titulo', 'muro-cava': 'muro', 'muro-fuegos': 'muro', 'baraja-nochevieja': 'baraja', 'moneda-anyo': 'moneda' }
export const ANYO_GRUPOS = [['Para tu muñeco', ['gorro', 'ropa', 'trono']], ['Marcos', ['marco']], ['Títulos', ['titulo']], ['Mensajes del muro', ['muro']], ['Para jugar', ['baraja', 'moneda']]]
let ensayoAnyo = false
export const abreAnyo = () => { ensayoAnyo = true } // en los ensayos se ve a cualquier hora
export const enVenta = (id) => !(ANYO[id] || id === 'corchazo') || ensayoAnyo || (Date.now() >= ANYO_DESDE && Date.now() < ANYO_HASTA)

export const TIENDA = {
  merito: { name: 'Se ganan', icon: '🏅', items: {} },
  anyo: { name: '2027', icon: '🎆', items: { 'gorro-diadema': 'Diadema de 2027', 'gorro-cava': 'Botella descorchada', 'gorro-reloj': 'Reloj de las campanadas', 'ropa-uvas': 'Racimo de uvas', 'ropa-campanadas': 'Capa de las campanadas', 'ropa-discoteca': 'Bola de discoteca', 'trono-fuegos': 'Medianoche en Sevilla', 'marco-uvas': 'Las doce uvas', 'marco-anyo': 'Globos de 2027', 'marco-fuegos': 'Fuegos artificiales', 't-gimnasio': 'Me apunto al gimnasio', 't-tercera': 'Cayó en la tercera uva', 't-veintiseis': 'Sigue en 2026', 't-mismacara': 'Año nuevo, misma cara', 't-churros': 'Del cotillón al churro', 't-anazo': 'Se viene añazo', 'muro-cava': 'Burbujas de cava', 'muro-fuegos': 'Cielo de fuegos', 'baraja-nochevieja': 'Nochevieja 2027', 'moneda-anyo': 'Moneda de 2027' } },
  lujo: { name: 'Lujo', icon: '💎', items: { ventisca: 'Marco de ventisca', tapete: 'Tapete de póker propio', magnate: 'Magnate de la piñita', 'marco-aurora': 'Marco de aurora boreal', 't-mito': 'Leyenda de Team Piñita', alfombra: 'Alfombra roja', diamantes: 'Corona de diamantes', trono: 'Trono de oro', 'trono-fuegos': 'Medianoche en Sevilla', 'marco-dragon': 'Marco del dragón de oro', 'trono-campeon': 'Trono de la liga' } },
  baraja: { name: 'Barajas', icon: '🃏', items: { 'baraja-elegante': 'Royal elegante', 'baraja-retro': 'Retro Casino', 'baraja-neon': 'Neón Casino', 'baraja-fiesta': 'Piñita Fiesta', 'baraja-lujosa': 'Royal lujosa', 'baraja-barroca': 'Royal barroca', 'baraja-nochevieja': 'Nochevieja 2027' } },
  piezas: { name: 'Piezas', icon: '♟️', items: { 'piezas-navidad': 'De Navidad', 'piezas-neon': 'Tubos de neón', 'piezas-careto': 'Con tu careto', 'piezas-oro': 'Oro y obsidiana' } },
  tablero: { name: 'Tableros', icon: '🏁', items: { 'tablero-verde': 'De torneo', 'tablero-hielo': 'Pista de hielo', 'tablero-caramelo': 'Bastón de caramelo', 'tablero-neon': 'Discoteca', 'tablero-marmol': 'Mármol y oro' } },
  gorro: { name: 'Gorros', icon: '🎩', items: { santa: 'Papá Noel', reno: 'Rodolfo', cotillon: 'Cotillón', elfo: 'Elfo currante', gafas: 'Me da igual', cordobes: 'Señorito', pina: 'Piña entera', corona: 'Corona', 'gorro-diadema': 'Diadema de 2027', 'gorro-cava': 'Botella descorchada', 'gorro-reloj': 'Reloj de las campanadas', 'gorro-campeon': 'Corona de la liga' } },
  marco: { name: 'Marcos', icon: '⭕', items: { nieve: 'Nevada', espumillon: 'Espumillón', luces: 'Lucecitas', fuego: 'En llamas', oro: 'Oro macizo',
    'marco-caramelo': 'Bastón de caramelo', 'marco-bolas': 'Bolas del árbol', 'marco-acebo': 'Corona de acebo', 'marco-lunares': 'De lunares', 'marco-pina': 'Hecho una piña', 'marco-palos': 'Baraja', 'marco-azulejo': 'Azulejo de Triana', 'marco-rosco': 'Rosco de Reyes', 'marco-fichas': 'Fichas de casino', 'marco-neon': 'Neón', 'marco-galaxia': 'Galaxia', 'marco-gala': 'De gala', 'marco-uvas': 'Las doce uvas', 'marco-anyo': 'Globos de 2027', 'marco-fuegos': 'Fuegos artificiales', 'marco-plata': 'Laurel de plata', 'marco-bronce': 'Laurel de bronce', 'marco-pleno': 'Quince de quince', 'marco-poker': 'Escalera de color', 'marco-bj': 'Veintiuno', 'marco-ruleta': 'Ruleta en marcha', 'marco-oraculo': 'Bola de cristal', 'marco-salon': 'Máquina recreativa' } },
  titulo: { name: 'Títulos', icon: '🏷️', items: { polvoron: 'Come polvorones', cunado: 'Cuñado del año', siesta: 'Siesta de oro', gambas: 'Pelagambas oficial', vip: 'VIP del Mercadona', ludopata: 'Ludópata oficial', leyenda: 'Leyenda en su casa', jeque: 'Jeque de Triana', lobo: 'El lobo de Sierpes',
    't-turron': 'Turrón del duro', 't-pijama': 'En pijama desde ayer', 't-taper': 'Se lleva el táper', 't-llegando': 'Ya estoy llegando', 't-visto': 'Lee y no contesta', 't-torrija': 'Cara de torrija', 't-bizum': 'Te hago un bizum', 't-villancico': 'Voz de villancico', 't-rebujito': 'Sangre de rebujito', 't-suerte': 'Suerte del novato', 't-farol': 'Vive de farol', 't-revancha': 'Exijo la revancha', 't-sofa': 'Medalla de sofá', 't-giralda': 'Vistas a la Giralda', 't-caseta': 'Con caseta propia', 't-gordo': 'Le tocó el Gordo', 't-nervion': 'Realeza de Nervión', 't-banca': 'La banca soy yo', 't-jurado': 'Jurado Piñita 2026', 't-gimnasio': 'Me apunto al gimnasio', 't-tercera': 'Cayó en la tercera uva', 't-veintiseis': 'Sigue en 2026', 't-mismacara': 'Año nuevo, misma cara', 't-churros': 'Del cotillón al churro', 't-anazo': 'Se viene añazo', 't-campeon': 'N.º 1 de la liga', 't-plata': 'N.º 2 de la liga', 't-bronce': 'N.º 3 de la liga', 't-pleno': 'No falla ni una', 't-poker': 'Manda en el póker', 't-bj': 'Puede con la banca', 't-ruleta': 'Manda en la ruleta', 't-oraculo': 'Lo vio venir', 't-salon': 'Vive en el Salón', 't-ruina': 'Ruina ilustre' } },
  muro: { name: 'Mensajes', icon: '💬', items: { caramelo: 'Bastón de caramelo', nevada: 'Nevada', noche: 'Noche estrellada', neon: 'Neón', dorado: 'Lingote', 'muro-cava': 'Burbujas de cava', 'muro-fuegos': 'Cielo de fuegos' } },
  moneda: { name: 'Monedas', icon: '🪙', items: { 'moneda-duro': 'Veinte duros', 'moneda-euro': 'El euro del carro', 'moneda-choco': 'De chocolate', 'moneda-jengibre': 'Jengibre', 'moneda-jamon': 'Loncha de jamón', 'moneda-copo': 'Copo de hielo', 'moneda-pirata': 'Doblón pirata', 'moneda-careto': 'Tu careto', 'moneda-diamante': 'Diamante', 'moneda-anyo': 'Moneda de 2027' } },
  broma: { name: 'Bromas', icon: '🤡', items: { beso: 'Beso de la abuela', carbon: 'Saco de carbón', tomate: 'Tomatazo', payaso: 'Kit de payaso', rotulador: 'Rotulador en la siesta', corchazo: 'Corchazo en el ojo' } },
}
// Lo de lujo va junto en su sección, pero cada cosa se lleva puesta en su sitio
export const LUJO = { 'trono-campeon': 'trono', ventisca: 'marco', tapete: 'tapete', magnate: 'titulo', alfombra: 'entrada', diamantes: 'gorro', trono: 'trono', 'trono-fuegos': 'trono', 'marco-aurora': 'marco', 't-mito': 'titulo', 'marco-dragon': 'marco' }
export const LUCE = { ventisca: 'En tu cara, en toda la app', tapete: 'Lo ves siempre, y toda la mesa cuando repartes tú', magnate: 'Título negro y oro junto a tu nombre', 'marco-aurora': 'Se mueve alrededor de tu cara, en toda la app', 't-mito': 'Título de aurora junto a tu nombre', 'marco-dragon': 'Un dragón enroscado en tu cara, en toda la app', alfombra: 'Te anuncian al sentarte al póker y tu placa va de rojo y oro', diamantes: 'Brilla en tu cara, en toda la app', trono: 'Detrás de ti en el podio, los duelos y tu perfil', 'trono-fuegos': 'Fuegos y la Giralda detrás de ti en el podio, los duelos y tu perfil', 'gorro-cava': 'Se descorcha sola', 'gorro-reloj': 'La bola baja y da las doce', 'gorro-diadema': 'Con muelles', 'marco-uvas': 'Una por campanada', 'marco-fuegos': 'Estallan alrededor de tu cara', 'baraja-nochevieja': 'La uva, la copa y el reloj', 'moneda-anyo': 'Para rascar', 'ropa-campanadas': 'Con broches de reloj', 'ropa-discoteca': 'Brilla sola' }
// Premios por méritos (supabase/210_meritos.sql): no se venden. Quién se lleva cada uno lo dice el servidor; aquí, qué se gana y cómo se cuenta.
// Los nombres y los títulos valen para cualquiera, sea chico o chica. dinero: la marca son piñitas; liga: no se sabe hasta la gala final
export const MERITOS = {
  campeon: { name: 'La corona de la liga', como: 'Para quien gane la liga', liga: true, piezas: { trono: 'trono-campeon', gorro: 'gorro-campeon', titulo: 't-campeon' }, trae: 'Trono, corona y título' },
  plata: { name: 'La plata', como: 'Para el segundo puesto de la liga', liga: true, piezas: { marco: 'marco-plata', titulo: 't-plata' }, trae: 'Marco y título' },
  bronce: { name: 'El bronce', como: 'Para el tercer puesto de la liga', liga: true, piezas: { marco: 'marco-bronce', titulo: 't-bronce' }, trae: 'Marco y título' },
  pleno: { name: 'Sin fallar ni una', como: 'Para quien juegue todos los juegos de la liga', piezas: { marco: 'marco-pleno', titulo: 't-pleno' }, trae: 'Marco y título' },
  poker: { name: 'El póker', como: 'Para quien más gane en las mesas', min: 'Hay que sentarse al menos 5 veces', dinero: true, piezas: { marco: 'marco-poker', titulo: 't-poker' }, trae: 'Marco y título' },
  bj: { name: 'El blackjack', como: 'Para quien más le gane a la banca', min: 'Hay que jugar al menos 30 rondas', dinero: true, piezas: { marco: 'marco-bj', titulo: 't-bj' }, trae: 'Marco y título' },
  ruleta: { name: 'La ruleta', como: 'Para quien más gane girando, bote incluido', min: 'Hay que girar al menos 30 veces', dinero: true, piezas: { marco: 'marco-ruleta', titulo: 't-ruleta' }, trae: 'Marco que gira y título' },
  oraculo: { name: 'El ojo de la liga', como: 'Para quien más gane apostando a la liga', min: 'Hay que hacer al menos 5 apuestas', dinero: true, piezas: { marco: 'marco-oraculo', titulo: 't-oraculo' }, trae: 'Marco y título' },
  salon: { name: 'El Salón', como: 'Para quien más partidas juegue en el Salón', piezas: { marco: 'marco-salon', titulo: 't-salon' }, trae: 'Marco y título' },
  ruina: { name: 'La ruina ilustre', como: 'Para quien más haya perdido en todo el casino', dinero: true, piezas: { ropa: 'ropa-barril', titulo: 't-ruina' }, trae: 'Barril y título' },
}
export const piezasDe = (k) => Object.values(MERITOS[k].piezas)
// Lo que no se vende: se gana. En la tienda solo le sale a quien ya lo tiene
export const GANADO = ['marco-gala', 't-jurado', ...Object.keys(MERITOS).flatMap(piezasDe)]
export const tituloDe = (k) => TIENDA.titulo.items[k] || (LUJO[k] === 'titulo' ? TIENDA.lujo.items[k] : undefined)
export const BROMA = { beso: 'te ha plantado los besos de la abuela', carbon: 'te ha echado un saco de carbón encima', tomate: 'te ha estampado un tomatazo', payaso: 'te ha vestido de payaso', rotulador: 'te ha pintado la cara mientras dormías', corchazo: 'te ha dado un corchazo en el ojo' }

export const RETOS = [
  { k: 'dado', icon: '🎲', name: 'Dados', how: 'Dos dados cada uno. Quien más saque se lo lleva.' },
  { k: 'ppt', icon: '✊', name: 'Piedra, papel, tijera', how: 'Tres manos. Las eliges ahora y no las ve nadie hasta que conteste.' },
  { k: 'pares', icon: '🖐️', name: 'Pares o nones', how: 'Escoge lado y cuántos dedos sacas. Se suman los de los dos.' },
  { k: 'moneda', icon: '🪙', name: 'Cara o cruz', how: 'Tú eliges lado y la piñita vuela cuando te contesten.' },
]
export const MANO = { p: ['✊', 'Piedra'], a: ['✋', 'Papel'], t: ['✌️', 'Tijera'] }
export const DEDOS = ['✊', '☝️', '✌️', '🤟', '🖖', '🖐️']

// Bote de la Ruleta calentita: el servidor lo llena, decide cuándo salta y manda el mínimo; aquí solo cómo de caliente se pinta
export const NIVELES = ['Bote frío', 'Bote calentito', 'Echando humo', 'Ardiendo', 'A punto de reventar']
// Sube de nivel al llegar al mínimo para ganarlo, y luego a vez y media, al doble y al triple. Los mismos saltos que tp_bote_uno en la base de datos
export const nivelBote = (n, minimo) => [1, 1.5, 2, 3].filter((x) => n >= x * minimo).length

export const RUEDA = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26]
const ROJOS = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36])
export const colorDe = (n) => (n === 0 ? 'verde' : ROJOS.has(n) ? 'rojo' : 'negro')
export const FUERA = [['d1', '1.ª docena'], ['d2', '2.ª docena'], ['d3', '3.ª docena'], ['rojo', 'Rojo'], ['negro', 'Negro'], ['par', 'Par'], ['impar', 'Impar'], ['baja', '1 a 18'], ['alta', '19 a 36']]
// ¿Entra la casilla k si sale n?
export const acierta = (k, n) => (/^\d+$/.test(k) ? +k === n : n > 0 && (k[0] === 'd' ? Math.ceil(n / 12) === +k[1] : { rojo: ROJOS.has(n), negro: !ROJOS.has(n), par: n % 2 === 0, impar: n % 2 === 1, baja: n <= 18, alta: n > 18 }[k]))
// Veces que se multiplica lo apostado (la base de datos hace la misma cuenta)
export const paga = (k) => (/^\d+$/.test(k) ? 36 : k[0] === 'd' ? 3 : 2)

// Tragaperras: [símbolo, cuántas veces se cobra lo apostado con tres iguales, con dos, cuántas casillas ocupa en cada rodillo de 20]
export const TRAGA = [['pina', 50, 5, 2], ['cara', 20, 3, 3], ['estrella', 12, 2, 4], ['regalo', 10, 2, 4], ['campana', 8, 1, 4], ['carbon', 0, 0, 3]]
// Desde el 31-dic a las 22:00, dos estrellas y dos campanas pagan una vez más (201_ganar_mas.sql)
export const GANAR_MAS = Date.parse('2026-12-31T22:00:00+01:00')
export const tragaPremios = () => (Date.now() < GANAR_MAS ? TRAGA : TRAGA.map(([k, tres, dos, n]) => [k, tres, dos + (k === 'estrella' || k === 'campana'), n]))
export const TIRADAS = 25 // al día; el tope de verdad lo pone tp_traga en la base de datos
export const RODILLO = TRAGA.flatMap(([k, , , n]) => Array(n).fill(k))
// Con la ronda bonus encendida: tres BONUS abren la ronda y dos devuelven lo puesto (mismas cuentas que play_tragaperras)
export const RODILLO_B = [['pina', 2], ['cara', 2], ['estrella', 3], ['regalo', 3], ['campana', 3], ['carbon', 2], ['bonus', 5]].flatMap(([k, n]) => Array(n).fill(k))
export const GRATIS = 6
// La misma cuenta que tp_traga_paga en la base de datos: { veces, k: el símbolo que paga, n: cuántos hay }
export function premioTraga(r) {
  const k = r[0] === r[1] || r[0] === r[2] ? r[0] : r[1] === r[2] ? r[1] : null, n = r.filter((x) => x === k).length, t = k === 'bonus' ? [k, 0, 1] : tragaPremios().find((x) => x[0] === k)
  return { veces: t ? t[n === 3 ? 1 : 2] : 0, k, n }
}

// Cosas ya vistas en este móvil (duelos contestados, bromas, mesas pagadas)
let clave = 'tp_casino_'
export const enEnsayo = () => { clave = 'tp_ensayo_'; Object.keys(localStorage).filter((k) => k.startsWith(clave)).forEach((k) => localStorage.removeItem(k)) } // para no mezclar lo visto con la app de verdad
export const vistos = (id) => { try { return JSON.parse(localStorage.getItem(`${clave}${id}`)) || {} } catch { return {} } }
export const marcar = (id, k, v) => localStorage.setItem(`${clave}${id}`, JSON.stringify({ ...vistos(id), [k]: v }))
// Anuncios a pantalla completa (casino, rascas y novedades): como mucho uno por día de juego. El siguiente espera al día siguiente
export const avisadoHoy = (id) => vistos(id).avisado === diaJuego(Date.now())
export const marcarAviso = (id, k, v) => { marcar(id, k, v); marcar(id, 'avisado', diaJuego(Date.now())) }
// Lo que pide atención: retos para mí, duelos míos que ya han contestado
export const meRetan = (d, me) => d.retos.filter((r) => r.b === me.id)
export const contestados = (d, me) => { const v = vistos(me.id).retos || []; return d.jugados.filter((r) => r.a === me.id && !v.includes(r.id)) }
export const verReto = (me, id) => marcar(me.id, 'retos', [...(vistos(me.id).retos || []).slice(-60), id])
