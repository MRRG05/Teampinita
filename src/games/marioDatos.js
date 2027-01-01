// Textos de «Cosas de Mario». Todo lo que se puede cambiar sin tocar el juego está aquí.

// Muletillas de Mario que se han quedado en el grupo (dichas por Miguel). t = entera, p = en trozos, en orden.
// Para añadir una, basta con otra línea: en cuanto haya 7 o más, dejan de salir los COMBOS.
export const MULETILLAS = [
  { t: 'Tsuneo', p: ['TSU', 'NEO'] },
  { t: 'Minitas', p: ['MI', 'NI', 'TAS'] },
  { t: '¿Qué pasa, prim?', p: ['¿QUÉ', 'PASA,', 'PRIM?'] },
  { t: 'Tinotaki', p: ['TI', 'NO', 'TA', 'KI'] },
  { t: '¿Qué pasa, Pollasucia?', p: ['¿QUÉ', 'PASA,', 'POLLA', 'SUCIA?'] },
  { t: '¿Qué dice mi pana?', p: ['¿QUÉ', 'DICE', 'MI', 'PANA?'] },
  { t: 'Pastorear a las niñas', p: ['PASTO', 'REAR', 'A LAS', 'NIÑAS'] },
  { t: 'Huele a Pila Alcalina', p: ['HUELE', 'A', 'PILA', 'ALCA', 'LINA'] },
  { t: 'Quiet Poberty', p: ['QUIET', 'PO', 'BERTY'] }, // por el «Quiet Luxury», pero en cutre (Miguel, 1-ene; se escribe así)
  { t: 'Este es mi humilde estándar', p: ['ESTE ES', 'MI HUMILDE', 'ESTÁNDAR'] }, // cuando algo es muy tocho
  { t: 'TESLA he explicado', p: ['TESLA', 'HE EXPLI', 'CADO'] }, // «te la he explicado» (Miguel, 1-ene; con TESLA en mayúsculas)
  { t: 'La España que nos robaron', p: ['LA ESPAÑA', 'QUE NOS', 'ROBARON'] },
]
export const COMBOS = [
  { t: '¿Qué pasa, Tsuneo?', p: ['¿QUÉ', 'PASA,', 'TSU', 'NEO?'] },
  { t: 'Tinotaki, prim', p: ['TI', 'NO', 'TA', 'KI,', 'PRIM'] },
  { t: 'Prim, prim, Tsuneo', p: ['PRIM,', 'PRIM,', 'TSU', 'NEO'] },
  { t: 'Tsuneo Tinotaki', p: ['TSU', 'NEO', 'TI', 'NO', 'TA', 'KI'] },
]
export const RELLENO = ['TA', 'NI', 'TO', 'KA', 'NEA', 'PRIN', 'PASO', 'TSO', 'KE', 'TAKO', 'PRI', 'NU', 'TIKI', 'PISA', 'SU', 'NOTA'] // trozos que sobran
// Los tres rodillos de la muletilla definitiva: sale una de 216
export const RODILLOS = [['TINO', 'TSU', 'PRIMO', 'CHU', 'PIÑA', 'TAKA'], ['TA', 'NE', 'RRI', 'TO', 'KI', 'ÑO'], ['KI', 'NEO', 'PRIM', 'TAKO', 'ÑITO', 'ZUKI']]

export const DRAMA = ['Todo sale según el plan.', 'Tal y como lo había planeado.', 'Seré el dios del nuevo grupo.', 'P está cerca. Lo noto.', 'Esta… esta es buena.', 'Jeje… jejeje… ¡JAJAJA!', 'Paula, no enciendas la luz. Estoy creando.', 'Mañana lo dirá hasta Pablo.']
// El cuaderno: sus reglas, lo que dice el espíritu (Piñita) y las dos visitas de P, el detective
export const REGLAS_CUADERNO = ['La muletilla que se escriba en este cuaderno se le pegará a todo el grupo.', 'No hará efecto si quien la escribe no pone cara de loco.', 'A los 40 segundos la dirá hasta quien juró que no la diría jamás.']
export const VISITAS_P = [['Soy P.', 'Sé que la muletilla es cosa tuya.', 'P sospecha de Mario al 5 %'], ['Vale, soy Pablo.', 'Que son las tres. ¡Duérmete ya!', 'Mario sospechaba de P al 100 %']]

// ---------- el Santuario ----------
// OJO: en el juego la Regla de Oro ni se explica ni se insinúa. Solo «RECUERDA LA REGLA DE ORO» (Miguel, 31-dic): la sabe todo el grupo.
// Para quien programe: puntúan las mujeres guapas, aunque no sepan hacer la o con un canuto. Da igual que quien venga, hombre o mujer,
// lleve 20 años en la hostelería. La gracia es lo absurdo de la norma: en la inauguración se ve lo que pasa.
export const GUAPAS = ['Vanesa, 34', 'Leticia, 38', 'Noelia, 29', 'Yolanda, 45', 'Maite, 40', 'Sonia, 31', 'Tamara, 35', 'Lorena, 42', 'Begoña, 47', 'Irene, 32', 'Yésica, 28', 'Saray, 27', 'Rocío, 36', 'Macarena, 33', 'Triana, 26', 'Nerea, 30', 'Raquel, 39', 'Estefanía, 37', 'Desirée, 29', 'Sheila, 32']
export const BARRA_ELLAS = ['Remedios, 61', 'Pilar, 55', 'Conchi, 52', 'Charo, 49', 'Puri, 57', 'Encarni, 60', 'Loli, 54', 'Merche, 43', 'Sandra, 36', 'Inma, 38', 'Toñi, 46', 'Noe, 38']
export const BARRA_ELLOS = ['Ramiro, 52', 'Bruno, 41', 'Eusebio, 58', 'Fermín, 47', 'Julián, 63', 'Óscar, 44', 'Curro, 49', 'Rafa, 50', 'Marcos, 39', 'Gonzalo, 46', 'Paco, 55', 'Adrián, 39']
// Lo que dice cada cual, de viva voz, y lo que trae en la mano (los dibujos, en santuarioArt.js). La voz va por la posición en la lista
export const CV_GUAPAS = [
  ['No me saqué bachillerato', 'notas'], ['Nunca he entrado en un bar', 'mapa'], ['¿La caña no es para pescar?', 'pesca'], ['Busqué en internet la receta del hielo', 'movil'], ['Camarera se escribe con K, ¿no?', 'kartel'], ['¿El agua lleva gluten?', 'agua'],
  ['La ESO es una marca de ropa, ¿no?', 'bolsa'], ['Sumo con los dedos y me faltan', 'sumas'], ['¿Una tapa? ¿De qué olla?', 'olla'], ['Rebujito es un futbolista, ¿no?', 'movil'], ['Una vez quemé una ensalada', 'sarten'], ['Confundí el grifo con el extintor', 'extintor'],
  ['Portugal es un barrio de Ayamonte', 'mapa'], ['Lo último que leí fue la carta de un bar', 'carta'], ['Pedí la contraseña del wifi en misa', 'movil'], ['Voy por el intento 11 del teórico', 'ele'], ['Metí la vajilla en la lavadora', 'plato'], ['Wifi es un señor muy simpático', 'movil'],
]
export const CV_ELLOS = [['20 años de hostelería', 'bandeja'], ['Monto un barril en 14 segundos', 'barril'], ['Gané el campeonato de España de coctelería', 'trofeo'], ['Atiendo a los guiris en seis idiomas', 'bandeja'], ['Nací detrás de una barra', 'cana'], ['Abrí tres bares y los tres van bien', 'llaves'], ['200 montaditos por hora', 'montaditos'], ['Echo a los pesados sin levantar la voz', 'comandas']]
export const CV_ELLAS = [['Tiro la caña perfecta', 'cana'], ['Llevo doce platos con una mano', 'platos'], ['Me sé 30 comandas de memoria', 'comandas'], ['Cuadro la caja a la primera', 'caja'], ['Una Feria entera en la caseta, sin sentarme', 'farolillo'], ['En 20 años no he roto una copa', 'copas'], ['Sé lo que quieres antes que tú', 'bandeja'], ['Llego una hora antes y friego al irme', 'fregona']]
export const CV_CARETA = { el: ['No es una careta. Lo juro', '¿Bigote? ¿Qué bigote?', 'Soy Vanesa. De toda la vida'], ella: ['La de la foto soy yo. Casi', 'Hoy me noto un poco plana', 'Ni caso a la goma de las orejas'] }
export const BECARIA = { nom: 'Becaria, 19', cv: 'Una camarera normal y corriente', cae: '¡Me las pagaréis! ¡Donde más os duele!' } // el becario, con peluca: por esto roba luego los churros
export const PASA = ['¡Esa, esa!', '¡Contratada!', '¡Santuario puro!', '¡Empiezas ya!', '¿Qué pasa, prim?']
export const RECHAZA = ['Ya te llamamos.', 'El lunes te digo.', '¡Siguiente!']
export const NOPASA = { el: ['¿Y mis 20 años de barra?', 'Os vais a enterar.', '¿Tú me has mirado bien?'], ella: ['Ya, ya… «te llamamos».', '¿Ni leerlo siquiera?', 'Volveréis llorando.'] }
// El Dr. Daniels, desde su retrato
export const DANIELS = { ini: 'Recuerda la Regla de Oro…', mal: ['¡La Regla de Oro!', '¿Tú has leído el testamento?', 'Mira que me levanto…'], truco: 'Ojo, que ahora vienen con truco', voz: '¡Se ha corrido la voz!', llena: 'Así se hace, muchacho', ay: 'Mi pub…' }

// ---------- Operación Resaca ----------
// La radio: [quién, qué dice, cara]. Se pasa tocando
export const RADIO = [
  ['paula', 'Mario, ¿me recibes? Aquí Paula, desde casa.', 'happy'],
  ['mario', 'Aquí el capitán. La tropa tiene una resaca que no se tiene en pie.', 'idle'],
  ['paula', 'Pues la cosa está peor. El becario ha robado LOS CHURROS.', 'oops'],
  ['mario', '¿¿Los churros del 1 de enero??', 'shout'],
  ['paula', 'Y a media compañía, de rehén, en su base de cartón. Sigue picado por lo del pub.', 'idle'],
  ['mario', 'Entro solo. Sin hacer ruido. No sabrán ni que he estado.', 'angry'],
  ['paula', 'Mario, tú no has entrado callado en un sitio en tu vida.', 'happy'],
]
// Las tres salas de la infiltración. # cajas · = muro · T pino · o barril (se ve por encima) · E salida. Guardias: p = ronda (casillas),
// tipo 0-2 o 'v' (muñeco vigía, no se le puede tumbar); mira = hacia dónde mira en grados (0 derecha, 90 abajo, 180 izquierda, 270 arriba)
export const SALAS = [
  { nombre: 'El patio', nota: '', letrero: 'BASE SECRETA', tema: 'patio', inicio: [5, 16], churros: [[1, 10], [9, 5], [2, 2]], faroles: [[0.72, 3.4, 2.9], [10.28, 7, 2.9], [0.72, 9.2, 2.7], [10.28, 12.2, 2.9], [0.72, 15.6, 2.9]],
    mapa: ['====EEE====', '=.........=', '=.......#.=', '=.##....#.=', '=.##..##..=', '=.....##..=', '=..T......=', '=......T..=', '=##....###=', '=.........=', '=...##....=', '=...##..T.=', '=.........=', '=.T....##.=', '=......##.=', '=.........=', '=.........=', '==========='],
    guardias: [{ p: [[5, 13]], mira: [270] }, { p: [[1, 9], [9, 9]], espera: 0.9 }, { p: [[5, 7], [5, 2]], espera: 0.8, tipo: 2 }] },
  { nombre: 'El almacén', nota: 'Cuidado con el plástico de burbujas', letrero: 'NO PASAR (PORFA)', tema: 'almacen', inicio: [5, 17], burbujas: [[4, 11], [5, 11], [6, 11], [5, 10], [9, 4], [9, 5], [1, 6], [1, 7], [4, 5], [5, 5], [6, 5]], churros: [[9, 3], [1, 8], [5, 12]], faroles: [[5.5, 1.6, 3], [5.5, 5.6, 3.4], [1.8, 9.5, 3], [9.2, 9.5, 3], [5.5, 14.4, 3.6], [5.5, 17.4, 2.6]],
    mapa: ['=====E=====', '=.........=', '=.##.#.##.=', '=.##.#.##.=', '=.##.#.##.=', '=.........=', '=.##.o.##.=', '=.##.#.##.=', '=.##.#.##.=', '=.........=', '=o###.###o=', '=.........=', '=.##...##.=', '=.##.#.##.=', '=.........=', '=##.....##=', '=.........=', '=.........=', '==========='],
    guardias: [{ p: [[1, 14], [9, 14]], espera: 0.7, tipo: 1 }, { p: [[9, 9], [1, 9]], espera: 0.7 }, { p: [[4, 5], [4, 1], [6, 1], [6, 5]], espera: 0.4, tipo: 2 }, { p: [[9, 6]], mira: [270, 90], cada: 2.6 }] },
  { nombre: 'El fuerte de cartón', nota: 'Cuidado con las luces: hacen de alarma', letrero: 'CHURROS. NO TOCAR', tema: 'fuerte', inicio: [5, 17], churros: [[1, 14], [5, 8], [9, 3]], faroles: [[0.72, 2.2, 2.8], [10.28, 5.4, 2.9], [0.72, 7.6, 2.9], [10.28, 10.8, 2.9], [0.72, 13.4, 2.9], [10.28, 17, 2.9]],
    mapa: ['=====E=====', '=.........=', '=.###.###.=', '=.#.....#.=', '=.........=', '=.........=', '=##.###.##=', '=.........=', '=.T.....T.=', '=.#.###.#.=', '=.........=', '=.........=', '=###.#.###=', '=.........=', '=..##.##..=', '=.........=', '=.........=', '=.........=', '==========='],
    luces: [{ y: 15, x0: 1, x1: 10, on: 1.5, off: 1.9, fase: 0 }, { y: 4, x0: 1, x1: 10, on: 1.4, off: 1.8, fase: 1 }],
    guardias: [{ p: [[1, 13], [9, 13]], espera: 0.6, tipo: 1 }, { p: [[5, 10]], tipo: 'v', mira: [90, 0, 90, 180], cada: 1.9 }, { p: [[2, 7], [8, 7]], espera: 0.7, tipo: 2 }, { p: [[3, 3]], tipo: 'v', mira: [0, 90], cada: 2.4 }, { p: [[9, 1], [1, 1]], espera: 0.8 }] },
]
export const PILLADO = ['¿A dónde vas con esos galones?', '¡Eh! ¡Esa caja tiene patas!', 'El de los churros. Fuera.', 'Te he oído pensar desde aquí.', '¡Que venga el becario!']
export const MI_CAJA = 'Quiet Poberty…' // Mario, la primera vez que se mete en la caja
export const MI_CHURRO = 'La España que nos robaron…' // y cuando recupera el primer churro
export const CAJA_DICE = ['¿Esta caja estaba aquí?', 'Pone que no hay nadie.', 'Bah, será del becario.', 'Qué caja más guapa.']
// cuando Mario silba van a mirar, y si no encuentran nada se vuelven; DORMIR y ENTRO los dice él por lo bajo
export const SILBO = ['¿Quién silba?', '¿Eso ha sido un pájaro?', '¿Hola? ¿Hay alguien?', 'Voy a mirar…']
export const NADA = ['Nada. El viento.', 'Me lo habré imaginado.', 'Necesito vacaciones.', 'Bah, no me pagan tanto.']
export const INTRUSO = ['¡Intruso!', '¡Eh, tú!', '¡El de los churros!']
export const DORMIR = ['A dormir, pana.', 'Buenas noches, prim.', 'Uno menos.', 'Descansa, criatura.']
// siguen las huellas de la nieve, oyen reventar el plástico de burbujas y se pierden por un churro (TOMA lo dice Mario al tirarlo; OTRO, ellos al acabárselo)
export const HUELLA = ['¿Y estas huellas?', 'Huellas frescas…', 'Un cuarenta y cuatro. Buen pie.']
export const POMPA = ['¿Quién pisa las burbujas?', '¡Que no juguéis con el plástico!']
export const RICO = ['¡Un churro!', '¡Madre mía, un churro!', '¿Eso es un churro?']
export const OTRO = ['¿No habrá otro?', 'Le faltaba chocolate.']
export const TOMA = ['Toma, prim.', 'Invita la casa.', 'Corre, que se enfría.']
// cómo te ha salido cada sala
export const RANGOS = [
  { id: 'fantasma', n: 'FANTASMA', d: 'Nadie sabe que has estado aquí', c: '#7dffe0', p: 650 },
  { id: 'nana', n: 'NANA', d: 'Los has acostado a todos', c: '#c3b0ff', p: 650 },
  { id: 'zorro', n: 'ZORRO', d: 'Ni te han olido', c: '#ffb648', p: 500 },
  { id: 'elefante', n: 'ELEFANTE', d: 'Te ha oído medio barrio', c: '#ff94a2', p: 200 },
  { id: 'pollo', n: 'POLLO SIN CABEZA', d: 'Pero has llegado', c: '#ffe066', p: 200 },
]
export const ENTRO = ['Estoy dentro.', 'Huele a churro.', 'Ya los huelo.']
