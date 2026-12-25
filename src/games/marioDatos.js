// Textos de «Cosas de Mario». Todo lo que se puede cambiar sin tocar el juego está aquí.

// Muletillas de Mario que se han quedado en el grupo (dichas por Miguel). t = entera, p = en trozos, en orden.
// Para añadir una, basta con otra línea: en cuanto haya 7 o más, dejan de salir los COMBOS.
export const MULETILLAS = [
  { t: 'Tsuneo', p: ['TSU', 'NEO'] },
  { t: '¿Qué pasa, prim?', p: ['¿QUÉ', 'PASA,', 'PRIM?'] },
  { t: 'Tinotaki', p: ['TI', 'NO', 'TA', 'KI'] },
  { t: '¿Qué pasa, Pollasucia?', p: ['¿QUÉ', 'PASA,', 'POLLA', 'SUCIA?'] },
  { t: '¿Qué dice mi pana?', p: ['¿QUÉ', 'DICE', 'MI', 'PANA?'] },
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

export const DRAMA = ['Nadie sospecha nada…', 'Todo sale según el plan.', 'Mañana lo dirá hasta Pablo.', 'Esta… esta es buena.', 'Dos días y no hablarán de otra cosa.', 'Jeje… jejeje… ¡JAJAJA!', 'Paula, no enciendas la luz. Estoy creando.']

// ---------- el Santuario ----------
export const RASGOS = { gafas: 'gafas de sol', sonrisa: 'sonrisa de anuncio', pajarita: 'pajarita', sombrero: 'sombrero', rosa: 'pelo rosa' }
export const GENTE = ['Vanesa, 34', 'Bruno, 41', 'Leticia, 38', 'Ramiro, 52', 'Noelia, 29', 'Iker, 33', 'Remedios, 61', 'Gonzalo, 36', 'Yolanda, 45', 'Adrián, 28', 'Maite, 40', 'Eusebio, 58', 'Sonia, 31', 'Marcos, 39', 'Pilar, 55', 'Hugo, 30', 'Tamara, 35', 'Fermín, 47', 'Lorena, 42', 'Samuel, 37', 'Begoña, 50', 'Óscar, 44', 'Irene, 32', 'Julián, 63']
export const CURRICULOS = [
  'Ingeniera de cohetes en la NASA', 'Dos premios Nobel. Uno, de repuesto', 'Tira la caña perfecta desde 1998', 'Habla 11 idiomas, incluido el de los guiris',
  'Campeonato mundial de coctelería', 'Lleva 30 mesas de memoria, sin libreta', 'Astronauta. Sirvió cafés sin gravedad', 'Montó un bar en la luna y daba beneficios',
  'Apaga fuegos y monta barriles a la vez', 'Doctorado en espuma de cerveza', 'Recuerda tu nombre y lo que debes', 'Ha cuadrado la caja 20 años seguidos',
  'Neurocirugía por las mañanas', 'Abre botellines con la mirada', 'Echó a 200 pesados sin levantar la voz', 'Inventó el hielo que no se derrite',
  'Friega, sirve y te arregla el wifi', 'Traduce a Mario en tiempo real', 'Ganó Eurovisión. Dos veces', 'Hace la cuenta entre 14 y cuadra',
]
export const PASA = ['¡Dentro!', '¡Qué cara!', '¡Santuario puro!', '¡Empiezas ya!', '¿Qué pasa, prim?']
export const NOPASA = ['Pues me vuelvo a la NASA.', '¿Ni siquiera lo ha leído?', 'Ya, ya… «te llamamos».', 'Con lo que me costó el máster.', 'Se arrepentirán.']

// ---------- Operación Resaca ----------
export const EXCUSA = {
  antonio: 'Me pesa hasta el casco', pablo: '¿Ha sonado la alarma?', michel: '¿Es la prueba 1 de la gimkana?', alvarito: 'Me he quedado en la Madrugá', miguel: 'Eso no entra en el examen', esther: 'Señores pasajeros, me mareo',
  claudia: '¡Espera, que lo grabo!', mabel: '¡Que son las 7!', cristina: '¿Quién se ha peído?', andrea: 'Me he anestesiado sola', carmen: 'Yo libro los festivos', camille: 'Pardon, mon capitaine',
}
export const AYES = ['¡Mi cabeza!', '¡El turrón, que sube!', '¡Llamad a Andrea!', '¡Socorro, prim!', '¡Barro en festivo!']
