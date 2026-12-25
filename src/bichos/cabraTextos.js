// Todo lo que dice y hace la cabra. {q}: quien está con ella; {n}: su nombre. En cada lista, las 3 primeras son cuando
// se deja (más o menos) y las 3 últimas cuando le sale la vena; el servidor manda el número.
export const equipo = 'Team Cabrita', tono = 430

export const PASA = {
  'comer:heno': ['{q} le ha puesto heno. Lo ha mirado como quien mira una multa y se lo ha comido.', '{q} le ha dado heno. De primero. Ahora espera el segundo.', '{q} le ha dado heno. Se ha dejado los bordes.', '{q} le ha puesto heno. Se ha comido el cubo.', '{q} le ha puesto heno. Lo ha escupido y se ha comido el mantel.', '{q} le ha dado heno en la mano. Le ha devuelto la mano, que ya es algo.'],
  'comer:turron': ['{q} le ha dado turrón del duro. Ha sonado a obra.', '{q} le ha dado turrón. Del blando, y con el papel puesto.', '{q} le ha dado turrón. Está de lágrima, dice. La lágrima es de {q}.', '{q} ha abierto el turrón. {n} se ha comido la caja y ha dejado el turrón.', '{q} le ha ofrecido un trocito. Se ha llevado la bandeja de las visitas.', '{q} le ha dado turrón. Ha preguntado si no había del bueno.'],
  'comer:calcetin': ['{q} le ha dado un calcetín. Le ha notado matices.', '{q} le ha dado un calcetín usado. Cinco estrellas.', '{q} le ha dado un calcetín. Ha pedido la pareja.', '{q} le ha dado un calcetín. Se ha comido también el zapato.', '{q} le ha dado un calcetín y ahora solo quiere calcetines. Enhorabuena.', '{q} le ha dado un calcetín. No era de {q}, por cierto.'],
  duchar: ['{q} la ha duchado. Huele a champú y a rencor.', '{q} la ha duchado. Ha usado todo el gel del grupo.', '{q} la ha dejado como los chorros del oro. Le va a durar un rato.', '{q} la ha duchado. Se ha sacudido encima, así que se han duchado los dos.', '{q} la ha enjabonado y se le ha escapado. Hay espuma hasta en el pasillo.', '{q} la ha duchado. Se ha comido la esponja.'],
  cuarto: ['{q} le ha arreglado el cuarto. {n} no encuentra nada.', '{q} le ha hecho la cama. Le ha dado las gracias con un eructo.', '{q} le ha recogido el cuarto. Ha aparecido un táper de 2019.', '{q} le ha recogido el cuarto y ella ha ido detrás descolocándolo.', '{q} ha ordenado media habitación. La otra media se la estaba comiendo ella.', '{q} le ha doblado la ropa. {n} no tiene ropa. ¿De quién era?'],
  jugar: ['{q} ha jugado con ella. Han empatado a cabezazos.', '{q} la ha toreado con arte. {n} pide la revancha.', '{q} ha jugado con ella un rato. Se le ha escapado una sonrisa y lo niega.', '{q} ha jugado con ella. Se ha comido la pelota y la partida ha acabado ahí.', '{q} ha jugado con ella. Ha hecho trampas y encima ha ganado.', '{q} ha acabado encima del armario. Ella dice que ha sido jugando.'],
  lata: ['{q} le ha dado una Cabra Loca bien fría. Ha dado cuarenta vueltas al cuarto. Las ha contado.', '{q} le ha dado una lata. Ahora habla en estéreo.', '{q} le ha dado una lata. Le tiembla una oreja sí y otra también.', '{q} le ha dado una lata. Se ha bebido el contenido y se ha comido el continente.', '{q} le ha dado una lata. Lleva diez minutos sin pestañear y sin explicar por qué.', '{q} le ha dado una lata. Ha intentado pagar otra con las piñitas de {q}.'],
  musica: ['{q} le ha puesto reguetón. Perrea, pero a cuatro patas.', '{q} le ha puesto reguetón. Se sabe la letra, y mejor que no se la supiera.', '{q} le ha puesto reguetón. Los vecinos ya preguntan por {q}.', '{q} le ha puesto música y {n} ha subido el volumen con los cuernos.', '{q} le ha puesto un villancico. Ella ha puesto lo que ha querido.', '{q} le ha puesto música. Se ha comido el altavoz y ahora suena desde dentro.'],
  guerra: ['{q} ha montado una guerra de almohadas. Quedan cero almohadas.', '{q} y ella se han liado a almohadazos. El cuarto pide auxilio.', '{q} ha empezado una guerra de almohadas. {n} la ha terminado.', '{q} ha montado una guerra de almohadas. Ella ha venido con el colchón.', '{q} ha sacado una almohada. {n} ha sacado la lámpara.', '{q} ha perdido una guerra de almohadas contra una cabra. Queda por escrito.'],
  calma: ['{q} le ha rascado la barbilla. Ha bajado de tono medio tono.', '{q} le ha hablado bajito. Ha funcionado, y nadie sabe qué le ha dicho.', '{q} le ha cantado una nana. Se ha calmado para que parase.'],
}

// Con quién se topan en el paseo: [qué pasa, tirar de la correa (bien), tirar de la correa (rebelde), soltarla]
export const PASEO = [
  ['Una terraza llena, con las gambas recién servidas.', '{q} ha pasado con ella por delante de una terraza y no ha faltado ninguna gamba. Casi ninguna.', '{q} ha tirado de la correa en plena terraza. Se ha venido la correa, la mesa y un señor de Cuenca.', '{q} la ha soltado en una terraza. Se han ido sin pagar, y con el servilletero.'],
  ['Un coche de caballos. El caballo la ha mirado mal.', '{q} la ha apartado a tiempo de un coche de caballos. Se han quedado en los insultos.', '{q} no ha podido sujetarla: {n} y el caballo ya se siguen en redes.', '{q} la ha soltado delante de un coche de caballos. Ahora lo lleva ella, y cobra suplemento.'],
  ['Un belén viviente. Buscan una cabra.', '{q} ha dicho que no, gracias, que ya tiene bastante con lo suyo.', '{q} ha tirado de la correa, pero {n} ya estaba dentro del pesebre exigiendo un camerino.', '{q} la ha soltado en un belén viviente. Ha durado un rato. El portal, no.'],
  ['Una despedida de soltero con diademas de cuernos.', '{q} se la ha llevado de allí antes de que la hicieran madrina.', '{q} ha tirado, pero ella ya llevaba puesta la banda de «novio».', '{q} la ha soltado con una despedida de soltero. Se casa en abril.'],
  ['Un parque con un cartel de «No pisar el césped».', '{q} la ha llevado por el camino. Ha pisado el césped con la mirada.', '{q} ha tirado de la correa. No ha pisado el césped: se lo ha comido. Y el cartel.', '{q} la ha soltado en un parque. Donde había césped ahora hay un solar con vistas.'],
  ['Una señora que dice: «¡Uy, qué perrito más mono!».', '{q} le ha explicado a una señora que no es un perrito. La señora sigue dudando.', '{q} ha pedido perdón a una señora mientras {n} se comía el bolso.', '{q} la ha soltado con una señora. Se han hecho íntimas y meriendan los jueves.'],
]

// El gesto de cada uno, que solo puede hacer esa persona, y lo que ella le roba cuando la lía
export const PROPIO = {
  mabel: { i: '🍓', t: 'Darle un jarabe', r: ['{q} le ha dado un jarabe de fresa. Ha preguntado si hace falta receta para repetir.', '{q} le ha dado un jarabe. Se ha tomado también la cuchara y el prospecto.'], ri: '🥼', robo: 'la bata' },
  cristina: { i: '🍼', t: 'Mecerla', r: ['{q} la ha mecido como a un bebé. Se ha dormido treinta segundos.', '{q} la ha envuelto en una toquilla. La toquilla ya no está.'], ri: '🧸', robo: 'el peluche' },
  antonio: { i: '🚒', t: 'Manguerazo', r: ['{q} ha sacado la manguera. Ella ha abierto la boca y se ha bebido medio camión.', '{q} ha sacado la manguera y ella la ha mordido. Ahora hay fuente.'], ri: '⛑️', robo: 'el casco' },
  claudia: { i: '📣', t: 'Hacerle un anuncio', r: ['{q} le ha hecho un anuncio: «{n}, pura lana». Ya no saluda a nadie.', '{q} le ha hecho un cartel. Se ha comido su propia cara.'], ri: '📝', robo: 'los apuntes de la Junta' },
  esther: { i: '✈️', t: 'Demostración de seguridad', r: ['{q} le ha enseñado las salidas de emergencia. Las ha usado todas.', '{q} le ha explicado el chaleco salvavidas. Sabe a naranja, por lo visto.'], ri: '🧳', robo: 'la maleta' },
  andrea: { i: '💤', t: 'Contar hacia atrás', r: ['{q} le ha pedido que cuente de diez a cero. Ha llegado al siete.', '{q} le ha pedido que cuente de diez a cero. Ha llegado al cero y quería otra ronda.'], ri: '😷', robo: 'la mascarilla' },
  michel: { i: '📜', t: 'Leerle historia', r: ['{q} le ha leído la Reconquista. Ha ido todo el rato con las cabras.', '{q} le ha dejado un libro de historia. Se ha comido del siglo XV al XVIII.'], ri: '📚', robo: 'un tomo de historia' },
  camille: { i: '🥐', t: 'Darle un cruasán', r: ['{q} le ha dado un cruasán. Ha dicho «bêêêh», con acento y todo.', '{q} le ha dado un cruasán. Lo ha mojado en el cubo. En Francia eso es delito.'], ri: '🥖', robo: 'la baguette' },
  mario: { i: '🪖', t: 'Mandarle firmes', r: ['{q} le ha mandado ponerse firmes y ha obedecido. Se investiga.', '{q} le ha mandado firmes. Ahora desfila ella delante y {q} detrás.'], ri: '🎖️', robo: 'las medallas' },
  paula: { i: '🍎', t: 'Clase de inglés', r: ['{q} le ha dado clase de inglés. Ya sabe decir «no».', '{q} le ha preguntado qué tal en inglés. «Baaad», ha dicho.'], ri: '🖍️', robo: 'los rotuladores' },
  alvarito: { i: '🎺', t: 'Ponerle una marcha', r: ['{q} le ha puesto una marcha de Semana Santa. Ha levantado la mesa al cielo, de costalera.', '{q} le ha puesto una marcha de Semana Santa y se ha arrancado por sevillanas. Se ha equivocado de semana.'], ri: '🔌', robo: 'el cargador' },
  carmen: { i: '🫂', t: 'Preguntarle qué tal', r: ['{q} le ha preguntado qué tal en casa. Llevan una hora y ya se cuentan todo.', '{q} le ha abierto un expediente. Se lo ha comido.'], ri: '🔑', robo: 'las llaves de casa' },
  pablo: { i: '🛋️', t: 'Hacerle terapia', r: ['{q} le ha preguntado cómo le hace sentir eso. «Beeeh», ha dicho. Es un avance.', '{q} le ha hecho terapia. La factura se la ha pasado ella.'], ri: '⏰', robo: 'el despertador' },
  miguel: { i: '💾', t: 'Actualizarla', r: ['{q} le ha instalado una actualización. Ahora tarda más en arrancar.', '{q} la ha actualizado. Se ha comido el cable, así que es la versión definitiva.'], ri: '⌨️', robo: 'el teclado' },
  otro: { i: '🫶', t: 'Hacerle un mimo', r: ['{q} le ha hecho un mimo. Ha mirado alrededor por si lo había visto alguien.', '{q} le ha hecho un mimo. Le ha mordido, pero flojito.'], ri: '🎁', robo: 'el regalo' },
}

// Lo que suelta según cómo esté
export const DICE = {
  chula: ['¿Tú qué miras?', 'No he sido yo. Y si he sido, no hay pruebas.', 'Aquí mando yo. Lo demás es decoración.', 'Me porto bien cuando me pagan.', 'He mordido algo tuyo. No te digo qué.', 'Las normas me las como. Literalmente.', 'Estoy pensando una cosa y no te va a gustar.', 'Tengo cuernos y tiempo libre.'],
  feliz: ['Estoy bien cuidada. Que no se te suba.', 'Hoy no he roto nada. El día es largo.', 'Te lo agradezco. No se lo cuentes a nadie.', 'Vale, sois majos. Lo retiro si insistes.'],
  hambre: ['O me das de comer o empiezo por el sofá.', 'Ese cable tiene una pinta…', 'Llevo sin comer desde el último mueble.', 'Tu chaqueta. ¿La estás usando?'],
  aburrida: ['Me aburro. Y yo aburrida soy peor.', 'O me sacas o me saco yo.', 'He contado las tablas. Sobran tres.', 'Qué ilusión, otra vez este cuarto.'],
  sucia: ['Huelo a carácter.', 'No es mugre, es pátina.', '¿Ducha? Atrévete.', 'Las moscas son amigas mías.'],
  cuarto: ['No está desordenado, está a mi gusto.', 'Pisa con cuidado. Yo ya no sé qué hay ahí.', 'Sé dónde está todo: en el suelo.', 'Si recoges, te miro. Ayudar, no.'],
  cabreo: ['Uy, uy, uy. Que me conozco.', 'Me estoy calentando y no es la calefacción.', 'Una tontería más y la lío.', 'Aparta lo que aprecies.'],
  turbo: ['VEO LOS COLORES. TODOS. A LA VEZ.', '¿HE GRITADO? NO HE GRITADO.', 'PUEDO OÍR EL WIFI.', '¿ECHAMOS UNA CARRERA? YA HE VUELTO.'],
  liandola: ['¡Mío! ¡Mío! ¡Y esto también es mío!', 'Que me calme, dice. Ven a calmarme.', '¿Que qué he hecho? ¿Hoy o en general?', 'Se me ha ido de las pezuñas.'],
  dormida: ['Zzz… ese sofá era así… zzz…', 'Zzz… yo no he sido… zzz…'],
}
// Cómo saluda según el cariño que le tenga a cada uno (de menos a más) y a su persona favorita
export const SALUDO = [
  ['¿Y tú quién eres? ¿El del gas?', 'Tu cara me suena. De nada bueno.', 'Otra visita sin comida. Qué bien.'],
  ['Ah, {q}. Había olido algo.', '{q}, no te acerques mucho, que muerdo.', 'Hombre, {q}. ¿Traes algo o vienes a mirar?'],
  ['{q}. Bueno. Pasa.', 'Eres de los que menos me molestan, {q}.', 'A ti te pisaría flojito, {q}.'],
  ['{q}, siéntate donde quieras. Menos ahí.', 'Por ti, {q}, rompería cosas. Más.', '{q}, si alguien te molesta, me dices.'],
  ['¡{q}! Digo… ah, hola. Eres tú.', 'A los demás les robo, {q}. A ti te lo enseño.', '{q}, te he guardado medio calcetín. Medio.'],
]
export const NIVEL = [[0, 'Ni idea de quién es'], [6, 'Le suena la cara'], [25, 'Se deja tocar'], [60, 'De los suyos']]
export const FAVORITA = 'Su ojito derecho'
// La manera de cada uno, según lo que más hace con ella
export const ESTILO = { comer: 'La gana por el estómago', duchar: 'A duchas y sin piedad', cuarto: 'Le recoge el cuarto', jugar: 'Siempre de juegos', pasear: 'De paseo en paseo', lata: 'Le pasa latas', musica: 'Le pone la música', guerra: 'A almohadazos' }
export const TOCAR = ['¡Beeeh!', 'Quita.', 'Otra vez no.', 'Que muerdo.', '¿Te toco yo a ti?', 'Eso es un cuerno. Cuidado.', 'Un dedo más y me lo como.']
