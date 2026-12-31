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
// La Regla de Oro (de Miguel): solo valen las mujeres guapas, aunque no sepan hacer la o con un canuto. Da igual que quien
// venga lleve 20 años en la hostelería. La gracia es lo absurdo de la norma: en la inauguración se ve lo que pasa.
export const GUAPAS = ['Vanesa, 34', 'Leticia, 38', 'Noelia, 29', 'Yolanda, 45', 'Maite, 40', 'Sonia, 31', 'Tamara, 35', 'Lorena, 42', 'Begoña, 47', 'Irene, 32', 'Yésica, 28', 'Saray, 27', 'Rocío, 36', 'Macarena, 33', 'Triana, 26', 'Nerea, 30', 'Raquel, 39', 'Estefanía, 37', 'Desirée, 29', 'Sheila, 32']
export const BARRA_ELLAS = ['Remedios, 61', 'Pilar, 55', 'Conchi, 52', 'Charo, 49', 'Puri, 57', 'Encarni, 60', 'Loli, 54', 'Merche, 43', 'Sandra, 36', 'Inma, 38', 'Toñi, 46', 'Noe, 38']
export const BARRA_ELLOS = ['Ramiro, 52', 'Bruno, 41', 'Eusebio, 58', 'Fermín, 47', 'Julián, 63', 'Óscar, 44', 'Curro, 49', 'Rafa, 50', 'Marcos, 39', 'Gonzalo, 46', 'Paco, 55', 'Adrián, 39']
export const CV_GUAPAS = [
  'No se sacó bachillerato', 'Nunca ha entrado en un bar', 'Cree que la caña es para pescar', 'Buscó en internet la receta del hielo', 'Escribe «kamarera» con K', 'Pregunta si el agua lleva gluten',
  'Cree que la ESO es una marca de ropa', 'Suma con los dedos y le faltan', 'Repitió hasta el recreo', 'Confunde el grifo con el extintor', 'Dejó el instituto por la siesta', 'Piensa que Portugal es un barrio de Ayamonte',
  'Lo último que leyó fue la carta de un bar', 'Pide la contraseña del wifi en misa', 'Copió en el examen y suspendieron las dos', 'Va por el intento 11 del teórico', 'Metió la vajilla en la lavadora', 'Cree que Wifi es un señor',
]
export const CV_BARRA = [
  '20 años de hostelería', 'Tira la caña perfecta', 'Lleva 12 platos con una mano', 'Se sabe 30 comandas de memoria', 'Cuadra la caja a la primera', 'Abrió tres bares y los tres van bien', 'Campeonato de España de coctelería', 'Una Feria entera en la caseta, sin sentarse',
  'Monta un barril en 14 segundos', 'Echa a los pesados sin levantar la voz', 'Nació detrás de una barra', '200 montaditos por hora', 'Atiende a los guiris en seis idiomas', 'En 20 años no ha roto una copa', 'Sabe lo que quieres antes que tú', 'Llega una hora antes y friega al irse',
]
export const CV_CARETA = ['No es una careta. Lo juro', 'La de la foto soy yo. Casi', '20 años de barra… digo, ¡guapísima!', 'Hoy vengo guapa. Mirad, mirad', 'Me han dicho que solo cogéis guapas']
export const PASA = ['¡Esa, esa!', '¡Contratada!', '¡Santuario puro!', '¡Empiezas ya!', '¿Qué pasa, prim?']
export const NOPASA = ['¿Y mis 20 años de barra?', 'Ya, ya… «te llamamos».', 'Pues os vais a enterar.', '¿Ni leerlo siquiera?', 'Os arrepentiréis.']

// ---------- Operación Resaca ----------
export const EXCUSA = {
  antonio: 'Me pesa hasta el casco', pablo: '¿Ha sonado la alarma?', michel: '¿Es la prueba 1 de la gimkana?', alvarito: 'Me he quedado en la Madrugá', miguel: 'Eso no entra en el examen', esther: 'Señores pasajeros, me mareo',
  claudia: '¡Espera, que lo grabo!', mabel: '¡Que son las 7!', cristina: '¿Quién se ha peído?', andrea: 'Me he anestesiado sola', carmen: 'Yo libro los festivos', camille: 'Pardon, mon capitaine',
}

// La radio: [quién, qué dice, cara]. Se pasa tocando
export const RADIO = [
  ['paula', 'Mario, ¿me recibes? Aquí Paula, desde casa.', 'happy'],
  ['mario', 'Aquí el capitán. La tropa tiene una resaca que no se tiene en pie.', 'idle'],
  ['paula', 'Pues la cosa está peor. El becario ha robado LOS CHURROS.', 'oops'],
  ['mario', '¿¿Los churros del 1 de enero??', 'shout'],
  ['paula', 'Y a media compañía, de rehén. Están en su base de cartón, vigilada por los elfos.', 'idle'],
  ['mario', 'Entro solo. Sin hacer ruido. No sabrán ni que he estado.', 'angry'],
  ['paula', 'Mario, tú no has entrado callado en un sitio en tu vida.', 'happy'],
]
// Las tres salas de la infiltración. # cajas · = muro · T pino · o barril (se ve por encima) · E salida. Guardias: p = ronda (casillas),
// tipo 0-2 o 'v' (muñeco vigía, no se le puede tumbar); mira = hacia dónde mira en grados (0 derecha, 90 abajo, 180 izquierda, 270 arriba)
export const SALAS = [
  { nombre: 'El patio', nota: '', letrero: 'BASE SECRETA', tema: 'patio', inicio: [5, 16], churros: [[1, 10], [9, 5], [2, 2]], faroles: [[0.72, 3.4, 2.9], [10.28, 7, 2.9], [0.72, 9.2, 2.7], [10.28, 12.2, 2.9], [0.72, 15.6, 2.9]],
    mapa: ['====EEE====', '=.........=', '=.......#.=', '=.##....#.=', '=.##..##..=', '=.....##..=', '=..T......=', '=......T..=', '=##....###=', '=.........=', '=...##....=', '=...##..T.=', '=.........=', '=.T....##.=', '=......##.=', '=.........=', '=.........=', '==========='],
    guardias: [{ p: [[5, 13]], mira: [270] }, { p: [[1, 9], [9, 9]], espera: 0.9 }, { p: [[5, 7], [5, 2]], espera: 0.8, tipo: 2 }] },
  { nombre: 'El almacén', nota: 'Aquí guardan los regalos sin entregar', letrero: 'NO PASAR (PORFA)', tema: 'almacen', inicio: [5, 17], churros: [[9, 3], [1, 8], [5, 12]], faroles: [[5.5, 1.6, 3], [5.5, 5.6, 3.4], [1.8, 9.5, 3], [9.2, 9.5, 3], [5.5, 14.4, 3.6], [5.5, 17.4, 2.6]],
    mapa: ['=====E=====', '=.........=', '=.##.#.##.=', '=.##.#.##.=', '=.##.#.##.=', '=.........=', '=.##.o.##.=', '=.##.#.##.=', '=.##.#.##.=', '=.........=', '=o###.###o=', '=.........=', '=.##...##.=', '=.##.#.##.=', '=.........=', '=##.....##=', '=.........=', '=.........=', '==========='],
    guardias: [{ p: [[1, 14], [9, 14]], espera: 0.7, tipo: 1 }, { p: [[9, 9], [1, 9]], espera: 0.7 }, { p: [[4, 5], [4, 1], [6, 1], [6, 5]], espera: 0.4, tipo: 2 }, { p: [[9, 6]], mira: [270, 90], cada: 2.6 }] },
  { nombre: 'El fuerte de cartón', nota: 'Cuidado con las luces: hacen de alarma', letrero: 'CHURROS. NO TOCAR', tema: 'fuerte', inicio: [5, 17], churros: [[1, 14], [5, 8], [9, 3]], faroles: [[0.72, 2.2, 2.8], [10.28, 5.4, 2.9], [0.72, 7.6, 2.9], [10.28, 10.8, 2.9], [0.72, 13.4, 2.9], [10.28, 17, 2.9]],
    mapa: ['=====E=====', '=.........=', '=.###.###.=', '=.#.....#.=', '=.........=', '=.........=', '=##.###.##=', '=.........=', '=.T.....T.=', '=.#.###.#.=', '=.........=', '=.........=', '=###.#.###=', '=.........=', '=..##.##..=', '=.........=', '=.........=', '=.........=', '==========='],
    luces: [{ y: 15, x0: 1, x1: 10, on: 1.5, off: 1.9, fase: 0 }, { y: 4, x0: 1, x1: 10, on: 1.4, off: 1.8, fase: 1 }],
    guardias: [{ p: [[1, 13], [9, 13]], espera: 0.6, tipo: 1 }, { p: [[5, 10]], tipo: 'v', mira: [90, 0, 90, 180], cada: 1.9 }, { p: [[2, 7], [8, 7]], espera: 0.7, tipo: 2 }, { p: [[3, 3]], tipo: 'v', mira: [0, 90], cada: 2.4 }, { p: [[9, 1], [1, 1]], espera: 0.8 }] },
]
export const PILLADO = ['¿A dónde vas con esos galones?', '¡Eh! ¡Esa caja tiene patas!', 'El de los churros. Fuera.', 'Te he oído pensar desde aquí.', '¡Que venga el becario!']
export const CAJA_DICE = ['¿Esta caja estaba aquí?', 'Pone que no hay nadie.', 'Bah, será del becario.', 'Qué caja más guapa.']
// cuando Mario silba van a mirar, y si no encuentran nada se vuelven; DORMIR y ENTRO los dice él por lo bajo
export const SILBO = ['¿Quién silba?', '¿Eso ha sido un pájaro?', '¿Hola? ¿Hay alguien?', 'Voy a mirar…']
export const NADA = ['Nada. El viento.', 'Me lo habré imaginado.', 'Necesito vacaciones.', 'Bah, no me pagan tanto.']
export const INTRUSO = ['¡Intruso!', '¡Eh, tú!', '¡El de los churros!']
export const DORMIR = ['A dormir, pana.', 'Buenas noches, prim.', 'Uno menos.', 'Descansa, criatura.']
export const ENTRO = ['Estoy dentro.', 'Huele a churro.', 'Ya los huelo.']
