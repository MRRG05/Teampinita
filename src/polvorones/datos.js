// Pólvora y polvorones: todo lo que se ajusta sin tocar las reglas. Reglas en motor.js, mapas en mapas.js y dibujos en arte.js, fondo.js y pinta.js.
// El mapa mide 2000 × 1000 y los pies de cada uno son su posición. Velocidades en unidades por segundo.
export const W = 2000, H = 1000
export const REGLAS = { vida: 100, turno: 45, marea: 7, sube: 34, empuje: 1, caja: 0.42 } // marea: a partir de qué ronda sube el agua

// modo: 'tira' se apunta estirando del muñeco, 'punto' se toca el sitio del mapa y 'boton' se hace y ya está.
// bala: vel a tope de fuerza (fija: siempre a tope), g y viento cuánto le afectan, r lo que abarca, dano en el centro, kick lo que empuja,
// bote lo que rebota, mecha segundos hasta que revienta, cava: false si no rompe el suelo. sigue: no gasta el turno.
export const ARMAS = {
  polvoron: { n: 'Polvorón', t: 'El de toda la vida. Estalla donde cae. Hay de sobra.', modo: 'tira', n0: Infinity, bala: { vel: 1120, g: 1, viento: 1, r: 54, dano: 45, kick: 430 } },
  mandarina: { n: 'Mandarina', t: 'Rebota y revienta a los 3 segundos. El viento ni la toca.', modo: 'tira', n0: 4, bala: { vel: 980, g: 1, viento: 0, r: 60, dano: 50, kick: 480, bote: 0.52, mecha: 3 } },
  turron: { n: 'Turrón del duro', t: 'Sale casi recto y empuja una barbaridad. Ideal para tirar a alguien al agua.', modo: 'tira', n0: 3, bala: { vel: 1500, fija: 1, g: 0.18, viento: 0, r: 32, dano: 32, kick: 860 } },
  peladillas: { n: 'Peladillas', t: 'La bolsa se abre al caer y salen seis peladillas botando.', modo: 'tira', n0: 2, bala: { vel: 1080, g: 1, viento: 1, r: 30, dano: 18, kick: 240, tipo: 'racimo' } },
  roscon: { n: 'Roscón', t: 'Rueda cuesta abajo y pega un petardazo. Ojo: si te toca el haba, no explota.', modo: 'tira', n0: 1, bala: { vel: 760, g: 1.1, viento: 0, r: 92, dano: 68, kick: 620, bote: 0.28, roce: 0.995, mecha: 4, tipo: 'roscon', rad: 13 } },
  pavo: { n: 'Pavo a la fuga', t: 'Corre y salta hacia donde mires. Vuelve a darle al botón para que reviente.', modo: 'boton', boton: '¡Corre, pavo!', n0: 1, bala: { r: 70, dano: 58, kick: 560, tipo: 'pavo', mecha: 9, rad: 12 } },
  colleja: { n: 'Colleja', t: 'De cerca, con cariño. Manda a volar al que tengas delante.', modo: 'boton', boton: '¡Toma!', n0: Infinity },
  cava: { n: 'Tapón de cava', t: 'Sales volando tú. No gasta el turno: aterriza y dispara.', modo: 'tira', n0: 2, sigue: 1, bala: { vel: 760, g: 1, viento: 0 } },
  tableta: { n: 'Tableta de turrón', t: 'Pone un puente donde toques, cerca de ti. No gasta el turno.', modo: 'punto', alcance: 380, n0: 2, sigue: 1 },
  trineo: { n: 'El trineo', t: 'Papá Noel pasa volando y suelta cinco regalos donde toques.', modo: 'punto', n0: 1, bala: { g: 1, viento: 0.25, r: 42, dano: 28, kick: 340, tipo: 'regalo' } },
  gordo: { n: 'El Gordo', t: 'Cae la bola del Gordo de Navidad donde toques, y bota. Solo sale en las cajas.', modo: 'punto', n0: 0, bala: { g: 1.2, viento: 0, r: 84, dano: 46, kick: 560, tipo: 'gordo', rad: 20 } },
}
export const ORDEN = ['polvoron', 'mandarina', 'turron', 'peladillas', 'roscon', 'pavo', 'colleja', 'cava', 'tableta', 'trineo', 'gordo']
export const EN_CAJAS = ['gordo', 'gordo', 'trineo', 'roscon', 'pavo', 'turron', 'peladillas', 'cava', 'tableta']

// Los catorce. Cada uno trae un arma que solo tiene él y solo puede usar una vez
export const GENTE = {
  miguel: { name: 'Miguel', color: '#2f6fb0', arma: { n: 'Ctrl + Z', t: 'Deshace lo último: tu equipo recupera la vida que tenía antes del turno del rival, y vuelve quien hubiera caído.', modo: 'boton', boton: 'Deshacer' }, frases: ['¿Lo habéis guardado?', 'Eso entra en el examen.', 'Apágalo y enciéndelo.'], ay: 'Error 404.' },
  pablo: { name: 'Pablo', color: '#7a8a9a', arma: { n: 'Expulsado del grupo', t: 'Sello de admin en línea recta. A quien le dé, sale del grupo. Volando.', modo: 'tira', bala: { vel: 1450, fija: 1, g: 0.06, viento: 0, r: 26, dano: 22, kick: 1, tipo: 'expulsa', rad: 11 } }, frases: ['Aquí no entra cualquiera.', 'Fuera del grupo.', '¿Y tú quién eres?'], ay: '¡Que soy el admin!' },
  antonio: { name: 'Antonio', color: '#d6283b', arma: { n: 'Manguera', t: 'Un chorro de bombero. Quita poco, pero se lleva a la gente por delante.', modo: 'tira', bala: { vel: 1050, fija: 1, g: 0.7, viento: 0, tipo: 'agua', rad: 5 } }, frases: ['Apártate, que voy.', 'Peores incendios he visto.', '¿Esto arde o es cosa mía?'], ay: 'Me has caído fatal.' },
  mabel: { name: 'Mabel', color: '#e63946', arma: { n: 'Jarabe milagroso', t: 'A los tuyos les da 40 de vida. A los otros les sienta como un tiro.', modo: 'tira', bala: { vel: 1000, g: 1, viento: 1, r: 105, tipo: 'jarabe' } }, frases: ['¿Con receta o sin receta?', 'Agitar antes de usar.', 'Cada ocho horas, sin falta.'], ay: 'Esto lo llevo en el bolso.' },
  andrea: { name: 'Andrea', color: '#35b0a3', arma: { n: 'Anestesia', t: 'Un dardo casi recto. Al que le dé se queda frito y pierde su próximo turno.', modo: 'tira', bala: { vel: 1350, fija: 1, g: 0.25, viento: 0, tipo: 'dardo' } }, frases: ['Cuenta hacia atrás desde diez.', 'Esto ni lo vas a notar.', '¿Alergias conocidas?'], ay: '¡Ay! Y sin anestesia.' },
  cristina: { name: 'Cristi', color: '#ff8fb0', arma: { n: 'Cigüeña a domicilio', t: 'Suelta tres pañales usados donde toques. Quien los huela pierde vida tres turnos.', modo: 'punto', bala: { g: 0.8, viento: 0.2, r: 66, dano: 16, kick: 200, cava: false, tipo: 'panal' } }, frases: ['¡Empuja, empuja!', 'Respira hondo.', '¡Venga, que ya está aquí!'], ay: '¡Respira, respira!' },
  mario: { name: 'Mario', color: '#4f6b34', arma: { n: 'Mortero del capitán', t: 'Tres obuses seguidos con la misma puntería, más o menos.', modo: 'tira', bala: { vel: 1150, g: 1, viento: 1, r: 46, dano: 27, kick: 360, tipo: 'obus' } }, frases: ['¿Qué pasa, prim?', 'Qué dice mi pana.', 'Este es mi humilde estándar.'], ay: 'Huele a Pila Alcalina.' },
  paula: { name: 'Paula', color: '#e0a000', arma: { n: 'Listening', t: 'Grita por el megáfono y aparta a todos los rivales que tenga cerca.', modo: 'boton', boton: 'Listen!', alcance: 250 }, frases: ['Repeat after me.', 'Open your books!', 'In English, please.'], ay: 'Oh my God!' },
  michel: { name: 'Michel', color: '#8a3b3b', arma: { n: 'Historia en tres tomos', t: 'Un tocho que atraviesa el suelo y estalla tres veces: tomo I, tomo II y tomo III.', modo: 'tira', bala: { vel: 980, g: 1.1, viento: 0.4, r: 50, dano: 28, kick: 330, tipo: 'tomo', rad: 11 } }, frases: ['Esto viene en el tema 14.', 'Te lo resumo en tres horas.', 'Hay bibliografía.'], ay: 'Esto pasará a la historia.' },
  camille: { name: 'Camille', color: '#3a5a9a', arma: { n: 'Baguette bumerán', t: 'Va recta, le da a todo el que pille y vuelve a casa dando otra vez.', modo: 'tira', bala: { vel: 760, fija: 1, g: 0, viento: 0, dano: 26, kick: 300, tipo: 'baguette', rad: 10 } }, frases: ['Voilà, recién hecha.', 'Oh là là.', 'Con mantequilla, siempre.'], ay: 'Mais non!' },
  alvarito: { name: 'Alvarito', color: '#7a3a9a', arma: { n: 'Calambrazo', t: 'Suelta un cable pelado: el chispazo salta hasta a tres rivales cercanos.', modo: 'tira', bala: { vel: 1100, g: 0.8, viento: 0, r: 290, dano: 27, tipo: 'rayo' } }, frases: ['Esto aguanta. Creo.', '¿Quién ha tocado el diferencial?', 'Con un cable y un ladrón, lo apaño.'], ay: '¡Ha saltado el automático!' },
  carmen: { name: 'Carmen', color: '#f4a259', arma: { n: 'Gambas de Ayamonte', t: 'Una ración de ocho gambas en abanico. De cerca es un peligro.', modo: 'tira', bala: { vel: 1100, fija: 1, g: 0.35, viento: 0, r: 20, dano: 9, kick: 170, tipo: 'gamba' } }, frases: ['¡Gambas de Ayamonte, oiga!', 'Esto en Ayamonte no pasa.', 'Ven, que hablamos.'], ay: '¡Con lo a gusto que estaba!' },
  esther: { name: 'Esther', color: '#20366e', arma: { n: 'Vuelo directo', t: 'Aparece donde toques y deja en su sitio una maleta que explota.', modo: 'punto' }, frases: ['Bienvenidos a bordo.', '¿Pollo o pasta?', 'Mesitas plegadas.'], ay: 'Hay turbulencias.' },
  claudia: { name: 'Claudia', color: '#ff6fa5', arma: { n: 'Rebajas', t: 'Al rival que le dé, la vida se le queda al 50 %. Oferta limitada.', modo: 'tira', bala: { vel: 1080, g: 1, viento: 1, r: 70, tipo: 'rebajas' } }, frases: ['¡Esto lo petamos!', '¿Lo subimos a historias?', 'Esto pide un sorteo.'], ay: 'Esto no estaba en el plan.' },
}
export const TODOS = Object.keys(GENTE)
export const armaDe = (k, quien) => (k === 'especial' ? GENTE[quien].arma : ARMAS[k])

export const EQUIPOS = [{ n: 'Los Mazapanes', c: '#ff4f6a', o: '#8f1230', l: '#ffd0d8' }, { n: 'Los Turrones', c: '#2f8bff', o: '#123f8a', l: '#cfe3ff' }]
export const MAPAS = {
  pinos: { n: 'Parque de los Pinos', t: 'Montequinto nevado', agua: 'agua helada', cae: ['¡Al agua, pato!', '¡Agua helada!', 'Ha ido a por hielo.'], sube: '¡Se derrite la nieve! Sube el agua.' },
  mesa: { n: 'La mesa de Nochebuena', t: 'Tartas y chocolate caliente', agua: 'chocolate', cae: ['¡Mojado como un churro!', '¡Al chocolate!', 'Se ha puesto perdido.'], sube: '¡Otra ronda de chocolate! Sube el nivel.' },
  playa: { n: 'Matalascañas', t: 'Dunas, tablas y el Tapón', agua: 'mar', cae: ['¡Al agua, pato!', '¡Bandera roja!', 'Se ha ido a por coquinas.'], sube: '¡Sube la marea!' },
}
export const NIVELES = { facil: { n: 'Tranqui', ang: 0.085, pot: 0.075, mira: 90 }, normal: { n: 'Normal', ang: 0.032, pot: 0.03, mira: 200 }, dificil: { n: 'Bestia', ang: 0.006, pot: 0.006, mira: 420 } }
