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
// La Regla de Oro (de Miguel): solo mujeres, todas guapas. Con estudios, fuera; muy guapa y sin bachillerato, PERFECTA.
export const GUAPAS = ['Vanesa, 34', 'Leticia, 38', 'Noelia, 29', 'Yolanda, 45', 'Maite, 40', 'Sonia, 31', 'Tamara, 35', 'Lorena, 42', 'Begoña, 47', 'Irene, 32', 'Yésica, 28', 'Saray, 27', 'Rocío, 36', 'Macarena, 33', 'Triana, 26', 'Nerea, 30', 'Susana, 44', 'Raquel, 39', 'Estefanía, 37', 'Miriam, 31', 'Desirée, 29', 'Ainhoa, 34', 'Sheila, 32', 'Verónica, 41']
export const PERFECTAS = [
  'No se sacó bachillerato', 'Repitió hasta el recreo', 'Suspendió plástica', 'Escribe «kamarera» con K', 'Cree que la ESO es una marca de ropa', 'Dejó el instituto por la siesta',
  'Copió en el examen y suspendieron las dos', 'Suma con los dedos y le faltan', 'Piensa que Portugal es un barrio de Ayamonte', 'Se perdió el examen: no encontró el aula', 'Lo último que leyó fue la carta de un bar', 'Buscó en internet la receta del hielo', 'Va por el intento 11 del teórico', 'Cree que Wifi es un señor',
]
export const LISTAS = [
  'Ingeniera de cohetes en la NASA', 'Dos premios Nobel', 'Neurocirujana por las mañanas', 'Traductora de 11 idiomas', 'Tres carreras y un máster', 'Notaria a los 24', 'Catedrática de Historia', 'Se sacó las opos a la primera',
  'Doctora en espuma de cerveza', 'Matrícula de honor hasta en gimnasia', 'Tiene un máster en coctelería', 'Ingeniera y arquitecta a la vez', 'Cum laude en Física Cuántica', 'Jueza, y en sus ratos libres, astronauta',
]
// con trampa: hay que leer hasta el final
export const PERFECTAS_TRAMPA = ['Tiene un máster… en selfis', 'Doctora… según su perfil de Instagram', 'Fue a la universidad. A la cafetería', 'Trabajó en la NASA: el kebab de su barrio', 'Habla tres idiomas, los tres mal', 'Sacó un diez. En dos exámenes, sumando', 'Número uno de su promoción: solo iba ella', 'Estudió Derecho, porque sentada se dormía']
export const LISTAS_TRAMPA = ['No se sacó bachillerato: se lo regaló Harvard', 'Dejó el instituto a los 12. Ya era médica', 'Suspendió una vez, para ver qué se sentía', 'Cree que la ESO es fácil: la escribió ella', 'No sabe sumar sin decir también la raíz cuadrada', 'Repitió curso… de profesora', 'Se durmió en clase. La daba ella', 'No tiene un título: tiene catorce']
export const PASA = ['¡Esa, esa!', '¡Contratada!', '¡Santuario puro!', '¡Empiezas ya!', '¿Qué pasa, prim?']
export const NOPASA = ['Pues me vuelvo a la NASA.', '¿Por saber leer?', 'Ya, ya… «te llamamos».', 'Con lo que me costó el máster.', 'Os arrepentiréis.']

// ---------- Operación Resaca ----------
export const EXCUSA = {
  antonio: 'Me pesa hasta el casco', pablo: '¿Ha sonado la alarma?', michel: '¿Es la prueba 1 de la gimkana?', alvarito: 'Me he quedado en la Madrugá', miguel: 'Eso no entra en el examen', esther: 'Señores pasajeros, me mareo',
  claudia: '¡Espera, que lo grabo!', mabel: '¡Que son las 7!', cristina: '¿Quién se ha peído?', andrea: 'Me he anestesiado sola', carmen: 'Yo libro los festivos', camille: 'Pardon, mon capitaine',
}
export const AYES = ['¡Mi cabeza!', '¡El turrón, que sube!', '¡Llamad a Andrea!', '¡Socorro, prim!', '¡Barro en festivo!']
