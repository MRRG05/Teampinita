// Piñatazo: todo lo que se ajusta sin tocar las reglas. Las reglas están en motor.js y los dibujos en arte.js y fondo.js.
// Medidas: el mapa mide 720 × 1000. Velocidades en unidades por segundo; cad, segundos entre ataques.

// ---------- piñatas y secuaces ----------
// vida: golpes que aguanta. dentro: lo que sale al romperla. roba: regalos que se lleva si llega al árbol. peso: 1 a 9, para «la más dura» y para lo que no afecta a las grandes
export const PINATAS = {
  bola: { n: 'Bola', t: 'La de toda la vida. Un golpe y fuera.', vida: 1, v: 62, r: 19, dentro: [], roba: 1, peso: 1, papel: ['#ff4f97', '#ffc2da', '#e0266f'] },
  pez: { n: 'Pez', t: 'Dentro lleva una bola.', vida: 1, v: 84, r: 20, dentro: [['bola', 1]], roba: 2, peso: 2, papel: ['#1fb6d9', '#b9f0ff', '#0f7fb0'] },
  cactus: { n: 'Cactus', t: 'Aguanta dos golpes y dentro lleva un pez.', vida: 2, v: 74, r: 21, dentro: [['pez', 1]], roba: 3, peso: 3, papel: ['#37b24d', '#c5f2b8', '#1d7a35'] },
  estrella: { n: 'Estrella', t: 'Corre que se las pela. Dentro, un cactus.', vida: 1, v: 158, r: 21, dentro: [['cactus', 1]], roba: 4, peso: 4, papel: ['#ffc21a', '#fff0ab', '#f08a00'] },
  burro: { n: 'Burro', t: 'Duro de pelar. Dentro van dos estrellas.', vida: 4, v: 100, r: 26, dentro: [['estrella', 2]], roba: 6, peso: 5, papel: ['#ff5d5d', '#ffd23f', '#3fbf6a', '#3f9bff', '#a45cf0'] },
  turron: { n: 'Turrón del duro', t: 'Tizas, jeringas y gambas le rebotan. Hace falta algo fuerte.', vida: 8, v: 70, r: 25, dentro: [['burro', 2]], roba: 11, peso: 6, duro: 1, papel: ['#c98a4b', '#f3dcb4', '#8a5526'] },
  globo: { n: 'Globera', t: 'No sigue el camino: vuela derecha al árbol. Si la pinchas, lo de dentro cae a tierra.', vida: 4, v: 46, r: 23, dentro: [['cactus', 2]], roba: 5, peso: 5, vuela: 1, papel: ['#ff6fae', '#fff0ab', '#3f9bff'] },
  zambomba: { n: 'Zambomba', t: 'Mete prisa a todas las que lleva alrededor. A por ella lo primero.', vida: 6, v: 82, r: 24, dentro: [['pez', 2]], roba: 6, peso: 5, prisa: 0.4, papel: ['#d3763a', '#ffe0a3', '#2f9a55'] },
  elfo: { n: 'Secuaz', t: 'Si llega al árbol, además de un regalo te roba 40 caramelos.', vida: 7, v: 122, r: 20, dentro: [], roba: 1, peso: 4, roba$: 40, elfo: 1, paga: 4, papel: ['#2f9a55', '#d3283f', '#ffcfa6'] },
  celo: { n: 'Secuaz del celo', t: 'Va remendando con celo a las que tiene cerca. Quítalo de en medio.', vida: 22, v: 64, r: 21, dentro: [], roba: 3, peso: 5, elfo: 1, paga: 8, papel: ['#7a4bd0', '#ffe27a', '#ffcfa6'] },
  trineo: { n: 'Trineo', t: 'De las grandes: ni se duerme del todo ni se la puede echar. Dentro, cuatro burros.', vida: 105, v: 46, r: 44, dentro: [['burro', 4]], roba: 14, peso: 7, grande: 1, papel: ['#d3283f', '#ffe27a', '#7a1020'] },
  reno: { n: 'Renazo', t: 'Un reno de tres pisos con tres trineos dentro.', vida: 300, v: 35, r: 56, dentro: [['trineo', 3]], roba: 30, peso: 8, grande: 1, papel: ['#a8642c', '#ffd9a0', '#6b3a16'] },
  roscon: { n: 'Rosconazo', t: 'Rueda despacio y lo arrasa todo. Dentro lleva dos renazos.', vida: 820, v: 27, r: 66, dentro: [['reno', 2]], roba: 60, peso: 9, grande: 1, papel: ['#e0953c', '#ffe0a3', '#a85a16'] },
  malo: { n: '??? en persona', t: 'Ha venido a por los regalos que quedan. Les pega las manos con celo a los tuyos.', vida: 1500, v: 23, r: 74, dentro: [['reno', 1], ['trineo', 4]], roba: 999, peso: 9, grande: 1, papel: ['#ffc93a', '#fff3b0', '#b97a06'] },
}
export const ORDEN = ['bola', 'pez', 'cactus', 'estrella', 'burro', 'globo', 'zambomba', 'turron', 'elfo', 'celo', 'trineo', 'reno', 'roscon', 'malo']
// Capas que lleva una piñata, contando las de dentro
export const capasDe = (k) => PINATAS[k].vida + PINATAS[k].dentro.reduce((a, [h, n]) => a + n * capasDe(h), 0)

// ---------- el equipo ----------
// De cada uno hay UNO: no se puede repetir. forma: por dónde pega (formas.js). tipo: cómo lo hace (motor.js). fuerte: rompe el turrón. ve: descubre a las que van de incógnito.
// Dos ramas de tres mejoras; la tercera solo se puede coger en una. f cambia los números de la ficha.
const { PI } = Math, CRUZ = [0, PI / 2, PI, -PI / 2], ASPA = CRUZ.map((g) => g + PI / 4)
export const EQUIPO = {
  miguel: {
    name: 'Miguel', pie: 'Profe de informática', $: 170, color: '#2f6fb0', tipo: 'recta', bala: 'tiza', dice: 'Saca un papel y un boli.',
    que: 'Tira tizas en línea recta. Apúntalo a una recta del camino y limpia la fila.', s: { forma: 'linea', rango: 250, ancho: 15, dano: 1, cad: 0.85, perf: 3, vel: 640 },
    frases: ['¿Lo habéis guardado?', 'Eso entra en el examen.', 'Apágalo y enciéndelo.'],
    a: [
      { n: 'Puntería de profe', t: 'Línea mucho más larga, y la tiza atraviesa 6.', $: 110, f: (s) => { s.rango += 130; s.perf = 6 } },
      { n: 'Ojos en la nuca', t: 'Tira también hacia atrás, y ve a las de incógnito.', $: 260, f: (s) => { s.brazos = [0, PI]; s.ve = 1 } },
      { n: 'Examen sorpresa', t: 'Tres filas de tizas que pegan doble, rompen el turrón y las dejan en blanco un momento.', $: 2100, f: (s) => { s.filas = 3; s.ancho = 44; s.dano += 1; s.perf = 7; s.para = 0.4; s.fuerte = 1 } }],
    b: [
      { n: 'Atajos de teclado', t: 'Ataca un 35 % más rápido.', $: 140, f: (s) => { s.cad *= 0.65 } },
      { n: 'Copiar y pegar', t: 'Otro 35 % más rápido y doble golpe.', $: 380, f: (s) => { s.cad *= 0.65; s.dano += 1 } },
      { n: 'Ctrl + Z', t: 'Botón: deshace los últimos pasos de todas las piñatas del mapa.', $: 2100, f: (s) => { s.dano += 2; s.activa = 'ctrlz' } }],
  },
  carmen: {
    name: 'Carmen', pie: 'Trabajadora social de Ayamonte', $: 250, color: '#f4a259', tipo: 'abanico', bala: 'gamba', dice: '¡Gambas de Ayamonte, oiga!',
    que: 'Tres gambas en abanico, hacia donde mire. De cerca es un peligro.', s: { forma: 'abanico', rango: 145, abre: 0.62, dano: 1, cad: 0.85, perf: 1, n: 3, reparte: 0.42, vel: 600 },
    frases: ['Esto en Ayamonte no pasa.', 'Ven, que hablamos.', 'Con tomillo están mejor.'],
    a: [
      { n: 'Ración doble', t: 'Cinco gambas por tirada y un abanico más abierto.', $: 190, f: (s) => { s.n = 5; s.abre = 0.95; s.reparte = 0.7 } },
      { n: 'Gamba blanca de Huelva', t: 'Cada gamba atraviesa 3 y llega más lejos.', $: 420, f: (s) => { s.perf = 3; s.rango += 32 } },
      { n: 'Mariscada', t: 'Doce piezas en redondo, a toda velocidad, que revientan hasta el turrón.', $: 2400, f: (s) => { s.n = 12; s.abre = PI; s.reparte = PI * 2; s.dano = 2; s.cad *= 0.5; s.fuerte = 1; s.bala = 'langosta' } }],
    b: [
      { n: 'Ayuda a domicilio', t: 'Ataca un 30 % más rápido.', $: 160, f: (s) => { s.cad *= 0.7 } },
      { n: 'Reinserción', t: 'Una de cada ocho que rompe cambia de bando y vuelve por el camino dando topetazos.', $: 560, f: (s) => { s.cambia = 0.125 } },
      { n: 'Cooperativa de elfos', t: 'Cambian de bando muchas más, y cada una aguanta 30 topetazos.', $: 2300, f: (s) => { s.cambia = 0.3; s.topes = 30; s.dano = 2 } }],
  },
  michel: {
    name: 'Michel', pie: 'Historiador y escritor', $: 340, color: '#8a3b3b', tipo: 'recta', bala: 'libro', dice: 'Esto viene en el tema 14.',
    que: 'Su tocho de Historia cruza el mapa entero en línea recta y se lleva la fila.', s: { forma: 'pasillo', rango: 1500, ancho: 20, dano: 1, cad: 1.9, perf: 9, vel: 340 },
    frases: ['Todo esto empezó en 1492.', 'Te lo resumo en tres horas.', 'Hay bibliografía.'],
    a: [
      { n: 'Tapa dura', t: 'Golpea el doble y rompe el turrón.', $: 300, f: (s) => { s.dano = 2; s.fuerte = 1 } },
      { n: 'Enciclopedia', t: 'El tocho ocupa casi el doble y atraviesa 15.', $: 620, f: (s) => { s.perf = 15; s.ancho = 33 } },
      { n: 'Tesis doctoral', t: '800 páginas: golpe de 9 que atraviesa 50, a todo lo ancho.', $: 3000, f: (s) => { s.dano = 9; s.perf = 50; s.ancho = 46; s.cad *= 0.8 } }],
    b: [
      { n: 'Lectura rápida', t: 'Lanza un 35 % más rápido.', $: 220, f: (s) => { s.cad *= 0.65 } },
      { n: 'Te cuento una cosa', t: 'Las que pisan su pasillo van un 30 % más lentas.', $: 540, f: (s) => { s.charla = 0.3 } },
      { n: 'La charla completa', t: 'Tocho hacia los dos lados. En el pasillo van a la mitad y el aburrimiento les quita capas.', $: 2200, f: (s) => { s.brazos = [0, PI]; s.charla = 0.5; s.tedio = 2; s.ancho += 8 } }],
  },
  camille: {
    name: 'Camille', pie: 'La francesa de Sevilla', $: 330, color: '#3a5a9a', tipo: 'vuelta', bala: 'baguette', dice: 'Voilà, recién hecha.',
    que: 'Su baguette hace un lazo: va por un lado, vuelve por el otro y pega en los dos viajes.', s: { forma: 'lazo', rango: 205, ancho: 46, dano: 1, cad: 1.15, perf: 6, vel: 430, gordo: 24 },
    frases: ['Oh là là.', 'Eso no es queso, mi amor.', 'Con mantequilla, siempre.'],
    a: [
      { n: 'Pan de masa madre', t: 'Atraviesa 14 y descubre a las de incógnito.', $: 230, f: (s) => { s.perf = 14; s.ve = 1 } },
      { n: 'Baguette del día anterior', t: 'Dura como una piedra: golpe doble y rompe el turrón.', $: 560, f: (s) => { s.dano = 2; s.fuerte = 1 } },
      { n: 'Oh là là!', t: 'Golpe de 5. Botón: todo el equipo ataca al doble de velocidad 10 segundos.', $: 2700, f: (s) => { s.dano = 5; s.activa = 'ohlala' } }],
    b: [
      { n: 'Dos baguettes', t: 'Otro lazo por detrás, a la vez.', $: 280, f: (s) => { s.brazos = [0, PI] } },
      { n: 'Queso con carácter', t: 'Las que toca huelen tanto que siguen perdiendo capas.', $: 520, f: (s) => { s.dot = 1; s.dotC = 0.8; s.dotT = 4 } },
      { n: 'Panadería abierta', t: 'Cuatro lazos en flor y el doble de rápido.', $: 2600, f: (s) => { s.brazos = CRUZ; s.cad *= 0.5; s.dano += 1 } }],
  },
  cristina: {
    name: 'Cristi', pie: 'Matrona', $: 350, color: '#ffb3c7', tipo: 'pulso', bala: 'empuja', dice: '¡Venga, que ya está aquí!',
    que: 'Grita «¡empuja!» en redondo y las manda camino atrás.', s: { forma: 'circulo', rango: 112, dano: 1, cad: 1.9, perf: 14, empuja: 26 },
    frases: ['¡Empuja, empuja!', 'Respira hondo.', 'Otro más, y van cuatro hoy.'],
    a: [
      { n: 'Con más ganas', t: 'Empuja el doble de lejos.', $: 220, f: (s) => { s.empuja = 54 } },
      { n: 'Turno doble', t: 'Un 35 % más rápido y con más alcance.', $: 480, f: (s) => { s.cad *= 0.65; s.rango += 22 } },
      { n: '¡EMPUJA!', t: 'Golpe de 4 a todas las que alcance, y mueve hasta a las grandes.', $: 2600, f: (s) => { s.dano = 4; s.perf = 80; s.empuja = 80; s.mueve = 1; s.fuerte = 1 } }],
    b: [
      { n: 'Manos calientes', t: 'Golpe doble.', $: 260, f: (s) => { s.dano = 2 } },
      { n: 'La cigüeña', t: 'Además, una cigüeña suelta bebés que gatean por el camino en dirección contraria.', $: 640, f: (s) => { s.carro = { k: 'bebe', cada: 5, n: 1, perf: 10, dano: 1, v: 78 } } },
      { n: 'Guardería en marcha', t: 'Tres bebés cada vez, mucho más fuertes. Nadie les dice que no.', $: 2500, f: (s) => { s.carro = { k: 'bebe', cada: 4, n: 3, perf: 30, dano: 3, v: 86, fuerte: 1 } } }],
  },
  antonio: {
    name: 'Antonio', pie: 'Bombero', $: 380, color: '#d6283b', tipo: 'chorro', bala: 'agua', dice: 'Apártate, que voy.',
    que: 'Un chorro continuo que barre por delante: moja y echa para atrás.', s: { forma: 'barrido', rango: 165, abre: 1.35, ancho: 11, dano: 1, cad: 0.34, perf: 2, empuja: 5, giro: 3.4 },
    frases: ['Peores incendios he visto.', '¿Esto arde o es cosa mía?', 'Me has caído fatal, piñata.'],
    a: [
      { n: 'A toda presión', t: 'El chorro atraviesa 5 y llega mucho más lejos.', $: 240, f: (s) => { s.perf = 5; s.rango += 50 } },
      { n: 'El hacha', t: 'Golpe doble y rompe el turrón.', $: 620, f: (s) => { s.dano = 2; s.fuerte = 1 } },
      { n: 'El camión', t: 'Tres chorros a la vez con golpe triple. Aquí no arde nada.', $: 3200, f: (s) => { s.brazos = [0, -0.34, 0.34]; s.dano = 3; s.perf = 7; s.ancho = 14 } }],
    b: [
      { n: 'Agua del grifo de enero', t: 'Helada: las deja un 35 % más lentas un rato.', $: 260, f: (s) => { s.lento = 0.35; s.lentoT = 1.6 } },
      { n: 'Humor ácido', t: 'Cada comentario les sigue quitando capas.', $: 560, f: (s) => { s.dot = 1; s.dotC = 0.7; s.dotT = 3; s.bala = 'acido' } },
      { n: 'Se ha pasado tres pueblos', t: 'El ácido quita 8 por segundo, también a las grandes y al turrón.', $: 2800, f: (s) => { s.dot = 4; s.dotC = 0.5; s.dotT = 4; s.dotDuro = 1; s.perf += 2 } }],
  },
  andrea: {
    name: 'Andrea', pie: 'Anestesista', $: 420, color: '#35b0a3', tipo: 'gas', bala: 'jeringa', dice: 'Cuenta hacia atrás desde diez.',
    que: 'Coge vía en su tramo de camino y va durmiendo a las que pasan. Tiene que estar al lado.', s: { forma: 'tramo', largo: 95, dano: 1, cad: 1.4, perf: 3, para: 1.3 },
    frases: ['Esto ni lo vas a notar.', 'Dulces sueños.', '¿Alergias conocidas?'],
    a: [
      { n: 'Vía buena', t: 'Duerme a cinco cada vez, y casi el doble de rato.', $: 260, f: (s) => { s.para = 2.3; s.perf = 5 } },
      { n: 'Gas de la risa', t: 'Un tramo el doble de largo, y se duermen todas las que estén dentro.', $: 680, f: (s) => { s.largo = 190; s.perf = 60 } },
      { n: 'Anestesia general', t: 'Un tramo enorme. Botón: se duerme el mapa entero 6 segundos.', $: 2600, f: (s) => { s.largo = 290; s.cad *= 0.8; s.activa = 'general' } }],
    b: [
      { n: 'Pulso firme', t: 'Golpe doble y descubre a las de incógnito.', $: 300, f: (s) => { s.dano = 2; s.ve = 1 } },
      { n: 'Dormidas no se quejan', t: 'Todo el equipo les pega 2 más a las dormidas.', $: 620, f: (s) => { s.sueno = 2 } },
      { n: 'Dosis para un reno', t: 'Golpe de 25 a las grandes, y las frena a la mitad.', $: 2700, f: (s) => { s.caza = 25; s.epidural = 0.5; s.cad *= 0.6; s.fuerte = 1 } }],
  },
  mabel: {
    name: 'Mabel', pie: 'Farmacéutica', $: 440, color: '#e63946', tipo: 'frascos', bala: 'jarabe', dice: 'Una cucharada y como nuevas.',
    que: 'En cruz, como su farmacia: un frasco a cada brazo. El charco les va quitando capas.', s: { forma: 'cruz', rango: 150, ancho: 30, brazos: CRUZ, dano: 0, cad: 2.6, perf: 6, radio: 38, charco: 2, vel: 340, dot: 1, dotC: 0.9, dotT: 3 },
    frases: ['¿Con receta o sin receta?', 'Agitar antes de usar.', 'Cada ocho horas, sin falta.'],
    a: [
      { n: 'Dosis doble', t: 'El jarabe actúa casi el doble de rápido.', $: 300, f: (s) => { s.dotC = 0.5 } },
      { n: 'Frasco familiar', t: 'Cruz más larga, charcos más grandes y un 25 % más lentas.', $: 560, f: (s) => { s.rango = 215; s.radio = 54; s.perf = 11; s.charco = 2.6; s.lento = 0.25; s.lentoT = 3 } },
      { n: 'Fórmula magistral', t: 'Ocho brazos, y 10 capas por segundo también a las grandes y al turrón.', $: 3100, f: (s) => { s.brazos = [...CRUZ, ...ASPA]; s.dot = 5; s.dotC = 0.5; s.dotT = 6; s.dotDuro = 1; s.perf += 6 } }],
    b: [
      { n: 'Vitaminas', t: 'Los compañeros que tenga cerca atacan un 12 % más rápido.', $: 340, f: (s) => { s.anima = 0.12 } },
      { n: 'Botiquín', t: 'Recuperas 2 regalos al acabar cada oleada.', $: 620, f: (s) => { s.cura = 2 } },
      { n: 'Farmacia de guardia', t: 'Los de cerca atacan un 30 % más rápido. Y +5 regalos por oleada.', $: 2400, f: (s) => { s.anima = 0.3; s.cura = 5; s.rango += 40 } }],
  },
  paula: {
    name: 'Paula', pie: 'Profe de inglés', $: 470, color: '#f4c430', tipo: 'pulso', bala: 'voz', dice: 'Silence, please!',
    que: 'Dos altavoces, uno a cada lado. Las que oyen su «listening» reciben un golpe más de todos.', s: { forma: 'pajarita', rango: 175, abre: 0.42, brazos: [0, PI], dano: 1, cad: 1.6, perf: 9, marca: 1, marcaT: 4 },
    frases: ['Repeat after me.', 'Open your books!', 'In English, please.'],
    a: [
      { n: 'Speaking', t: 'Alcanza a 18 y dura más.', $: 300, f: (s) => { s.perf = 18; s.marcaT = 7 } },
      { n: 'Phrasal verbs', t: 'No los entiende nadie: 2 golpes más de todo el mundo, y rompe el turrón.', $: 720, f: (s) => { s.marca = 2; s.fuerte = 1 } },
      { n: 'Examen oral', t: '5 golpes más de todo el mundo, grandes incluidas.', $: 3300, f: (s) => { s.marca = 5; s.dano = 3; s.cad *= 0.7 } }],
    b: [
      { n: 'Espetos', t: 'De Vélez-Málaga para el mundo: golpe doble.', $: 280, f: (s) => { s.dano = 2 } },
      { n: 'Chiringuito en marcha', t: 'Cuatro altavoces, en cruz, y un 25 % más rápido.', $: 640, f: (s) => { s.brazos = CRUZ; s.cad *= 0.75 } },
      { n: 'Moraga en la playa', t: 'Fiesta hasta las tantas: golpe de 5, llega más lejos y rompe el turrón.', $: 2900, f: (s) => { s.dano = 5; s.rango += 50; s.perf = 30; s.fuerte = 1 } }],
  },
  mario: {
    name: 'Mario', pie: 'Capitán del Ejército', $: 520, color: '#4f6b34', tipo: 'obus', bala: 'bomba', dice: '¿Qué pasa, prim?',
    que: 'Mortero: llega muy lejos y explota en grupo, pero a las que tiene pegadas no les da.', s: { forma: 'anillo', hueco: 110, rango: 255, dano: 1, cad: 1.75, perf: 18, radio: 56, vel: 360, fuerte: 1 },
    frases: ['¿Qué pasa, prim?', 'Qué dice mi pana.', 'Huele a Pila Alcalina.'],
    a: [
      { n: 'Más pólvora', t: 'Explosión más grande.', $: 320, f: (s) => { s.radio = 78; s.perf = 30 } },
      { n: 'Calibre gordo', t: 'Golpe triple.', $: 760, f: (s) => { s.dano = 3 } },
      { n: 'Este es mi humilde estándar', t: 'Un pepinazo de 12 en una zona enorme.', $: 3600, f: (s) => { s.dano = 12; s.radio = 122; s.perf = 90 } }],
    b: [
      { n: 'Prismáticos', t: 'Llega casi a cualquier sitio y descubre a las de incógnito.', $: 260, f: (s) => { s.rango += 130; s.ve = 1 } },
      { n: '¡A formar!', t: 'Dispara un 40 % más rápido, y los de cerca un 10 %.', $: 720, f: (s) => { s.cad *= 0.6; s.anima = 0.1 } },
      { n: 'Apoyo aéreo', t: 'Golpe doble. Botón: bombardeo de 40 por todo el camino.', $: 3000, f: (s) => { s.dano += 1; s.activa = 'aereo' } }],
  },
  esther: {
    name: 'Esther', pie: 'Azafata', $: 480, color: '#20366e', tipo: 'busca', bala: 'avion', dice: 'Bienvenidos a bordo.',
    que: 'Aviones de papel que llegan a todo el mapa y persiguen a la piñata hasta donde sea.', s: { forma: 'todo', dano: 1, cad: 0.95, perf: 3, n: 1, vel: 330, gordo: 15, ve: 1 },
    frases: ['Mesitas plegadas.', '¿Pollo o pasta?', 'Salidas de emergencia, aquí y aquí.'],
    a: [
      { n: 'Vuelo directo', t: 'Más rápidos y atraviesan 5.', $: 320, f: (s) => { s.vel = 460; s.perf = 5 } },
      { n: 'Overbooking', t: 'Salen tres aviones cada vez.', $: 820, f: (s) => { s.n = 3 } },
      { n: 'Primera clase', t: 'Golpe de 5, rompen el turrón y salen el doble de rápido.', $: 3500, f: (s) => { s.dano = 5; s.fuerte = 1; s.cad *= 0.5 } }],
    b: [
      { n: 'Carrito del pasillo', t: 'Además, un carrito baja por el camino llevándose a las que pilla.', $: 420, f: (s) => { s.carro = { k: 'carrito', cada: 7, n: 1, perf: 22, dano: 1, v: 150 } } },
      { n: 'Duty free', t: 'El carrito sale más a menudo, pega el triple y rompe el turrón.', $: 860, f: (s) => { s.carro = { k: 'carrito', cada: 5, n: 1, perf: 45, dano: 3, v: 165, fuerte: 1 } } },
      { n: 'Abróchense los cinturones', t: 'Carrito de 12. Botón: turbulencias, todas paradas 4 segundos.', $: 3000, f: (s) => { s.carro = { k: 'carrito', cada: 4.5, n: 1, perf: 90, dano: 12, v: 175, fuerte: 1 }; s.activa = 'cinturones' } }],
  },
  alvarito: {
    name: 'Alvarito', pie: 'Ingeniero electrónico', $: 560, color: '#6b1f5a', tipo: 'rayo', bala: 'rayo', dice: 'Esto aguanta. Creo.',
    que: 'Cables en aspa. La que pisa uno suelta una chispa que va saltando a las demás.', s: { forma: 'aspa', rango: 165, ancho: 16, brazos: ASPA, dano: 1, cad: 1, perf: 7, salto: 100, fuerte: 1 },
    frases: ['¿Quién ha tocado el diferencial?', '¡Al cielo con ella!', 'Con un cable y un ladrón, lo apaño.'],
    a: [
      { n: 'Más voltios', t: 'La chispa salta a 12.', $: 360, f: (s) => { s.perf = 12; s.salto = 122 } },
      { n: 'Trifásica', t: 'Golpe triple.', $: 880, f: (s) => { s.dano = 3 } },
      { n: 'El alumbrado', t: 'Golpe de 6. Botón: enciende la Feria y cae un calambrazo de 30 a todas.', $: 3600, f: (s) => { s.dano = 6; s.perf = 20; s.activa = 'alumbrado' } }],
    b: [
      { n: 'Alargadores', t: 'Cables mucho más largos.', $: 320, f: (s) => { s.rango += 110 } },
      { n: 'Calambre', t: 'Las deja un 40 % más lentas y descubre a las de incógnito.', $: 760, f: (s) => { s.lento = 0.4; s.lentoT = 1.5; s.ve = 1; s.cad *= 0.8 } },
      { n: 'Costalero', t: 'Un paso a hombros: cada rato avanza camino arriba y lo aplasta todo con golpe de 25.', $: 3200, f: (s) => { s.dano += 1; s.carro = { k: 'paso', cada: 11, n: 1, perf: 70, dano: 25, v: 58, fuerte: 1, r: 42 } } }],
  },
  claudia: {
    name: 'Claudia', pie: 'Marketing', $: 600, color: '#ff8fb5', tipo: 'caja', bala: 'risa', dice: '¡Esto lo petamos!',
    que: 'No pega: hace campaña. Ganas caramelos al acabar cada oleada.', s: { forma: 'nada', cad: 9, rango: 110, paga: 75 },
    frases: ['¿Lo subimos a historias?', 'Esto pide un sorteo.', 'Jajajajaja.'],
    a: [
      { n: 'Influencer', t: '135 caramelos por oleada.', $: 480, f: (s) => { s.paga = 135 } },
      { n: 'Viral', t: '260 por oleada.', $: 1100, f: (s) => { s.paga = 260 } },
      { n: 'Campaña de Reyes', t: '620 por oleada.', $: 3200, f: (s) => { s.paga = 620 } }],
    b: [
      { n: 'Risa contagiosa', t: 'Su risa ahora pega a las de cerca, en forma de corazón.', $: 300, f: (s) => { s.forma = 'corazon'; s.rango = 128; s.tipo = 'pulso'; s.cad = 1.4; s.dano = 1; s.perf = 14 } },
      { n: 'Cupón del 10 %', t: 'Todo cuesta un 10 % menos.', $: 700, f: (s) => { s.rebaja = 0.1 } },
      { n: 'Black Friday', t: 'Todo cuesta un 20 % menos y su risa pega 5.', $: 3000, f: (s) => { s.rebaja = 0.2; s.dano = 5; s.perf = 40; s.fuerte = 1; s.rango += 24 } }],
  },
  pablo: {
    name: 'Pablo', pie: 'El que manda en el grupo', $: 850, color: '#7a8a9a', tipo: 'expulsa', bala: 'sello', dice: 'Aquí no entra cualquiera.',
    que: 'Pone una puerta en el camino y expulsa a una entera cada vez, con todo lo de dentro.', s: { forma: 'puerta', largo: 62, dano: 30, cad: 2.5, n: 1, ve: 1, fuerte: 1 },
    frases: ['Fuera del grupo.', '¿Y tú quién eres?', 'Has sido eliminada.'],
    a: [
      { n: 'El carné, por favor', t: 'Una puerta más ancha, y los que tenga cerca también ven a las de incógnito.', $: 300, f: (s) => { s.chiva = 1; s.largo = 105 } },
      { n: 'Sin avisar', t: 'Expulsa un 45 % más rápido.', $: 950, f: (s) => { s.cad *= 0.55 } },
      { n: 'Lista negra', t: 'Cuatro a la calle de una vez, y golpe de 120 a las grandes.', $: 4200, f: (s) => { s.n = 4; s.dano = 120; s.largo += 30 } }],
    b: [
      { n: 'Solo administradores', t: 'Golpe de 80 a las grandes.', $: 480, f: (s) => { s.dano = 80 } },
      { n: '¿Y eso cómo te hace sentir?', t: 'Una sesión con el psicólogo: en la puerta se lo piensan y dan media vuelta.', $: 1000, f: (s) => { s.duda = 2.2; s.dudaC = 6 } },
      { n: 'Terapia de grupo', t: 'Dudan el doble de tiempo y más a menudo, y las grandes también.', $: 3400, f: (s) => { s.duda = 4; s.dudaC = 5; s.dudaG = 1; s.dano = 160; s.largo += 40 } }],
  },
}
export const QUIEN = Object.keys(EQUIPO)
// Un café: cuando alguien ya tiene su tercera mejora, se le puede invitar a cafés sin fin. Cada uno, un 15 % más de golpe y un 5 % más rápido
export const CAFE = { $: 900, sube: 1.3 }

// Juntos funcionan mejor: los dos a menos de CERCA
export const CERCA = 165
export const PAREJAS = [
  { q: ['michel', 'camille'], t: 'Michel y Camille, juntos: atacan un 20 % más rápido' },
  { q: ['mario', 'paula'], t: 'Mario y Paula, juntos: atacan un 20 % más rápido' },
  { q: ['alvarito', 'carmen'], t: 'Alvarito y Carmen, juntos: atacan un 20 % más rápido' },
]
// La racha de Miguel y Claudia: con los dos en el mapa, caramelos de más por cada oleada seguida sin que se escape nada
export const RACHA = { q: ['miguel', 'claudia'], por: 8, tope: 120 }
// Con los 14 en el mapa se carga el ataque de todo el grupo
export const TODOS = { oleadas: 3, dano: 400, quieta: 3 }

// Lo que se pone en el camino
export const COSAS = {
  petardos: { n: 'Petardos', t: 'Una ristra en el camino: revienta 14 capas, turrón incluido.', $: 45, perf: 14, r: 26, dura: 999 },
  polvoron: { n: 'Polvorones', t: 'Con la boca llena no se corre: a mitad de velocidad mientras dure el montón.', $: 60, r: 62, dura: 22, lento: 0.5 },
}

export const ACTIVAS = {
  ctrlz: { n: 'Ctrl + Z', cada: 45 }, ohlala: { n: 'Oh là là!', cada: 50 }, general: { n: 'Anestesia', cada: 55 }, aereo: { n: 'Apoyo aéreo', cada: 45 },
  cinturones: { n: 'Cinturones', cada: 50 }, alumbrado: { n: 'Alumbrado', cada: 50 },
}

// ---------- dificultad ----------
export const DIFICULTAD = {
  tranqui: { n: 'Tranqui', t: '150 regalos y precios de amigo', vidas: 150, $: 800, precio: 0.88, vida: 0.8, v: 0.9 },
  normal: { n: 'Normal', t: '100 regalos', vidas: 100, $: 650, precio: 1, vida: 1, v: 1 },
  bestia: { n: 'Bestia', t: '30 regalos y piñatas con prisa', vidas: 30, $: 650, precio: 1.06, vida: 1.08, v: 1.05 },
}
export const FINAL = 40 // después se puede seguir sin fin
export const PREMIOS = [[10, 10], [20, 20], [30, 30], [40, 40]] // piñitas del casino al superar cada oleada. Solo para el cartel: lo que cae lo decide el servidor (pz_vale)

// ---------- oleadas ----------
// «qué*cuántas/cada cuánto@cuándo empieza», separados por espacios. ~ delante: de incógnito
export const OLEADAS = [
  'bola*14/.9', 'bola*24/.6', 'bola*16/.5 pez*10/.8@5', 'pez*22/.5 bola*16/.35@5', 'bola*50/.2 pez*14/.5@5',
  'cactus*14/.8 bola*24/.35@4', 'elfo*4/2 pez*28/.42', 'cactus*26/.5 pez*18/.45@5', '~bola*16/.7 cactus*22/.42@3', 'estrella*18/.65 pez*34/.25@4',
  'zambomba*2/5@1 cactus*40/.3', '~pez*26/.4 estrella*26/.36@5', 'globo*5/2.2 cactus*34/.32@3', 'estrella*56/.24', 'burro*14/.9 estrella*26/.3@5',
  '~cactus*44/.26 burro*16/.55@6', 'turron*3/3 estrella*50/.24@3', 'burro*42/.34 elfo*14/.5@5', 'globo*12/1.1 zambomba*5/2.4@2 cactus*70/.16@4', 'trineo*1/1 burro*24/.38@4 estrella*40/.25@8',
  'turron*7/1.5 burro*30/.33@5', '~estrella*80/.15 burro*40/.26@6', 'burro*90/.17 celo*5/2@4', 'turron*13/.85 elfo*20/.36@4', 'trineo*4/3 ~burro*45/.27@3',
  'estrella*170/.085 zambomba*8/1.4@3 turron*18/.55@6', 'globo*30/.5 trineo*5/2.6@3 burro*40/.25@6', '~burro*60/.2 turron*32/.34@5', 'turron*36/.38 elfo*30/.24@4 celo*5/1.8@3', 'reno*1/1 trineo*4/3@8 burro*70/.18@6',
  'trineo*12/1.3 estrella*160/.07@3', '~turron*38/.32 burro*90/.13@6', 'globo*55/.27 zambomba*14/.9@2 burro*90/.14@6', 'reno*2/6 trineo*8/2@4 celo*6/1.8@5', 'burro*240/.065 elfo*44/.2@3',
  'trineo*17/1.1 ~turron*48/.25@5', 'reno*3/5 turron*56/.25@6 globo*22/.45@8', 'roscon*1/1 celo*6/2@4 zambomba*10/1.2@5 burro*90/.15@8', 'reno*4/4.5 trineo*12/1.5@5 ~burro*70/.2@10', 'malo*1/1 trineo*5/3.6@12 ~burro*60/.28@8 globo*24/.6@15',
]
export const AVISOS = { // al empezar la oleada
  9: 'Ojo: llegan piñatas de incógnito. Solo las ven Esther, Pablo y quien tenga la mejora.', 11: 'Zambomba va: las que tiene cerca corren mucho más.',
  13: '¡Globeras! Vuelan derechas al árbol, sin pisar el camino.', 17: 'Llega el turrón del duro. Necesitas a alguien que lo rompa.',
  20: 'Esa no cabe por la puerta…', 30: '¿Eso es un reno?', 38: 'Algo muy grande viene rodando.', 40: '??? ha venido en persona.',
}

// ---------- mapas ----------
// vias: por dónde van las piñatas (la última parte acaba en el árbol). aire: por dónde van las que vuelan. estorbo: círculos donde no cabe nadie
export const MAPAS = {
  pinos: {
    n: 'Parque de los Pinos', t: 'Montequinto nevado. El mejor para empezar.', nivel: 'Fácil', musica: 'nicolas', vida: 0.74, v: 0.92,
    vias: [[[-50, 150], [120, 150], [360, 130], [560, 160], [630, 265], [550, 350], [330, 345], [130, 375], [85, 490], [180, 570], [400, 545], [590, 575], [640, 690], [540, 770], [340, 755], [150, 790], [110, 890], [250, 925], [470, 905]]],
    aire: [[[330, -60], [345, 200], [300, 430], [420, 660], [560, 872]]],
    arbol: [560, 890], estorbo: [[330, 240, 52], [60, 260, 34], [680, 440, 30], [330, 455, 30], [60, 660, 32], [385, 655, 36], [690, 60, 34], [250, 50, 30], [460, 62, 30], [60, 40, 30], [690, 800, 28], [40, 970, 30]],
  },
  playa: {
    n: 'Matalascañas', t: 'Por la pasarela de madera, que se cruza consigo misma.', nivel: 'Medio', musica: 'jingle', vida: 1, v: 1,
    vias: [[[160, -50], [165, 90], [230, 210], [390, 255], [510, 320], [530, 440], [420, 530], [285, 490], [245, 350], [330, 200], [490, 105], [640, 165], [665, 400], [645, 620], [500, 690], [300, 660], [170, 720], [200, 850], [380, 890]]],
    aire: [[[-60, 330], [140, 420], [400, 520], [430, 730], [480, 872]]],
    arbol: [480, 890], estorbo: [[40, 100, 80], [20, 260, 80], [20, 430, 80], [30, 600, 80], [20, 770, 80], [40, 930, 80], [388, 400, 44], [620, 820, 36], [350, 60, 28], [330, 790, 26]],
  },
  feria: {
    n: 'La Feria de noche', t: 'Entran por las dos puertas a la vez.', nivel: 'Difícil', musica: 'tablao', vida: 0.87, v: 0.96,
    vias: [
      [[-50, 190], [110, 190], [250, 240], [290, 370], [190, 470], [110, 580], [190, 690], [360, 700], [530, 690], [610, 780], [520, 880], [380, 900], [240, 900]],
      [[770, 190], [610, 190], [470, 240], [430, 370], [530, 470], [610, 580], [530, 690], [360, 700], [190, 690], [110, 780], [130, 870], [240, 900]],
    ],
    aire: [[[360, -60], [360, 250], [360, 470], [300, 720], [180, 905]]],
    arbol: [175, 930], estorbo: [[360, 60, 62], [200, 50, 62], [520, 50, 62], [60, 60, 62], [660, 60, 62], [360, 560, 60], [50, 390, 36], [670, 390, 36], [360, 800, 44], [690, 930, 40]],
  },
}
