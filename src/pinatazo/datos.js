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
  carbon: { n: 'Carbón dulce', t: 'Al romperse tizna a quien tenga más cerca, que se pasa dos segundos tosiendo. Dentro, un pez.', vida: 2, v: 96, r: 21, dentro: [['pez', 1]], roba: 3, peso: 3, tizna: 1, papel: ['#4a4157', '#6f6480', '#2c2436'] },
  topo: { n: 'Topo', t: 'Se mete bajo tierra a ratos, y ahí abajo no le da nadie. Dentro, una estrella.', vida: 4, v: 92, r: 22, dentro: [['estrella', 1]], roba: 5, peso: 5, cava: 1, papel: ['#8a6450', '#b98f78', '#5f4232'] },
  espejo: { n: 'Bola de espejos', t: 'Lo que se tira recto le rebota, y tapa a las de detrás. Hace falta alguien que pegue en zona.', vida: 6, v: 80, r: 23, dentro: [['cactus', 2]], roba: 7, peso: 5, espejo: 1, papel: ['#9fb8d8', '#eaf4ff', '#6f86b0'] },
  saco: { n: 'Saco roto', t: 'Va despacio y aguanta poco, pero dentro lleva quince bolas.', vida: 9, v: 66, r: 27, dentro: [['bola', 15]], roba: 12, peso: 5, papel: ['#c39155', '#e3bd85', '#96692f'] },
  hucha: { n: 'Hucha', t: 'No quiere regalos, quiere escaparse. Si la rompes antes, los caramelos son tuyos.', vida: 16, v: 104, r: 23, dentro: [], roba: 0, peso: 6, premio: 1, papel: ['#ff9ec4', '#ffd0e2', '#e8699b'] },
  camello: { n: 'Camello de los Reyes', t: 'Escupe al que tiene más cerca y lo deja pringado un rato. Dentro, tres sacos.', vida: 190, v: 42, r: 50, dentro: [['saco', 3]], roba: 20, peso: 7, grande: 1, papel: ['#e0b06a', '#ffe3b0', '#b17c36'] },
  trineo: { n: 'Trineo', t: 'De las grandes: ni se duerme del todo ni se la puede echar. Dentro, cuatro burros.', vida: 105, v: 46, r: 44, dentro: [['burro', 4]], roba: 14, peso: 7, grande: 1, papel: ['#d3283f', '#ffe27a', '#7a1020'] },
  reno: { n: 'Renazo', t: 'Un reno de tres pisos con tres trineos dentro.', vida: 300, v: 35, r: 56, dentro: [['trineo', 3]], roba: 30, peso: 8, grande: 1, papel: ['#a8642c', '#ffd9a0', '#6b3a16'] },
  roscon: { n: 'Rosconazo', t: 'Rueda despacio y lo arrasa todo. Dentro lleva dos renazos.', vida: 820, v: 27, r: 66, dentro: [['reno', 2]], roba: 60, peso: 9, grande: 1, papel: ['#e0953c', '#ffe0a3', '#a85a16'] },
  // Estas solo salen como jefes (más abajo), que es donde tienen la vida
  bombo: { n: 'El Bombo', t: 'Un bombo de la lotería con patas.', vida: 95, v: 33, r: 45, dentro: [['bola', 18]], roba: 20, peso: 8, grande: 1, papel: ['#ffc93a', '#fff3b0', '#d3283f'] },
  pavo: { n: 'El Pavo', t: 'Un pavo de tres palmos de cola.', vida: 200, v: 40, r: 45, dentro: [['estrella', 6]], roba: 25, peso: 8, grande: 1, papel: ['#a8561f', '#ffb347', '#d3283f'] },
  cunado: { n: 'El Cuñado', t: 'Viene a cenar. Y se queda.', vida: 420, v: 34, r: 44, dentro: [['elfo', 3], ['burro', 3]], roba: 30, peso: 8, grande: 1, papel: ['#3f9bff', '#eaf4ff', '#d3283f'] },
  zepelin: { n: 'El Zepelín', t: 'Reparte piñatas a domicilio.', vida: 1500, v: 13, r: 58, dentro: [['globo', 6]], roba: 45, peso: 9, grande: 1, vuela: 1, papel: ['#7a4bd0', '#ffd23f', '#5a2fb0'] },
  nieve: { n: 'La Bola de Nieve', t: 'Crece según rueda.', vida: 900, v: 30, r: 58, dentro: [['turron', 6]], roba: 70, peso: 9, grande: 1, papel: ['#ffffff', '#dff1ff', '#b5dbfa'] },
  turronazo: { n: 'El Turronazo', t: 'Del duro, del que rompe muelas.', vida: 1800, v: 25, r: 60, dentro: [['turron', 8]], roba: 80, peso: 9, grande: 1, duro: 1, papel: ['#c98a4b', '#f3dcb4', '#8a5526'] },
  malo: { n: '??? en persona', t: 'Ha venido a por los regalos que quedan. Les pega las manos con celo a los tuyos.', vida: 1500, v: 23, r: 74, dentro: [['reno', 1], ['trineo', 4]], roba: 999, peso: 9, grande: 1, papel: ['#ffc93a', '#fff3b0', '#b97a06'] },
}
export const ORDEN = ['bola', 'pez', 'cactus', 'estrella', 'carbon', 'burro', 'topo', 'globo', 'zambomba', 'espejo', 'saco', 'turron', 'elfo', 'celo', 'hucha', 'trineo', 'camello', 'reno', 'roscon', 'malo']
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
    que: 'No pega: hace campaña. Al acabar cada oleada, 10 caramelos por cada compañero que tengas en el mapa.', s: { forma: 'nada', cad: 9, rango: 110, paga: 10 },
    frases: ['¿Lo subimos a historias?', 'Esto pide un sorteo.', 'Jajajajaja.'],
    a: [
      { n: 'Influencer', t: '18 caramelos por compañero en cada oleada.', $: 480, f: (s) => { s.paga = 18 } },
      { n: 'Viral', t: '30 por compañero en cada oleada.', $: 1100, f: (s) => { s.paga = 30 } },
      { n: 'Campaña de Reyes', t: '55 por compañero: con los 14, son 715 por oleada.', $: 3200, f: (s) => { s.paga = 55 } }],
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
  normal: { n: 'Normal', t: '100 regalos', vidas: 100, $: 600, precio: 1, vida: 1, v: 1 },
  bestia: { n: 'Bestia', t: '30 regalos y piñatas con prisa', vidas: 30, $: 600, precio: 1.06, vida: 1.08, v: 1.05 },
}
export const FINAL = 40 // después se puede seguir sin fin
// Piñitas del casino al superar cada oleada, en Normal. luego: lo que dan cada cinco oleadas pasada la última. por: lo que cambia en cada dificultad. tope: por día de juego.
// Las de verdad las manda el servidor con el ranking (pz_premios, en 260_pinatazo_paga_mas.sql), y para cambiarlas basta con tocarlas allí. Estas son las del ensayo.
export const PREMIOS = { olas: [[5, 10], [10, 20], [15, 20], [20, 30], [25, 30], [30, 40], [35, 40], [40, 60], [45, 60], [50, 70], [55, 80], [60, 100]], luego: 100, por: { tranqui: 0.5, normal: 1, bestia: 1.5 }, tope: 500 }
export const premioDe = (P, n, dif) => { const u = P.olas[P.olas.length - 1][0], $ = P.olas.find((q) => q[0] === n)?.[1] ?? (n > u && (n - u) % 5 === 0 ? P.luego : 0); return Math.round($ * (P.por[dif] ?? 1)) }

// ---------- oleadas ----------
// «qué*cuántas/cada cuánto@cuándo empieza», separados por espacios. ~ delante: de incógnito
export const OLEADAS = [
  'bola*16/.75', 'bola*26/.45 pez*5/1.2@4', 'bola*20/.36 pez*16/.55@4', 'pez*28/.36 bola*22/.24@4', 'cactus*12/.7 bola*56/.16@3',
  'cactus*20/.5 pez*30/.28@3', 'elfo*7/1.3 pez*36/.28 cactus*10/.55@6', 'estrella*14/.5 cactus*28/.36@3', '~bola*24/.4 ~pez*12/.5@4 cactus*28/.32@3', 'carbon*10/1@1 estrella*26/.4@2 pez*44/.17@4',
  'zambomba*3/3.5@1 cactus*52/.21', '~pez*14/.7 estrella*36/.27@4 carbon*10/.8@3 pez*24/.3@6', 'globo*7/1.6 cactus*38/.25@3 carbon*10/.6@6', 'estrella*76/.16 topo*8/1.2@3', 'burro*22/.6 topo*10/.9@4 estrella*32/.23@5',
  'espejo*9/1.1@1 cactus*56/.19@2 burro*16/.55@6', 'turron*4/2.2 estrella*60/.18@3 saco*4/2@5', 'burro*48/.28 elfo*18/.4@4 espejo*9/.9@6', 'globo*16/.85 zambomba*6/2@2 cactus*84/.13@4 topo*16/.55@6', 'trineo*2/5@1 burro*32/.3@4 estrella*56/.19@8',
  'turron*12/1 burro*38/.26@5 saco*7/1.4@3', '~estrella*96/.12 espejo*15/.65@4 burro*42/.23@6', 'burro*96/.15 celo*6/1.8@4 topo*18/.45@6', 'turron*18/.7 elfo*26/.3@4 carbon*34/.28@2', 'camello*1/1 espejo*17/.6@5 ~burro*48/.24@3',
  'estrella*175/.08 zambomba*9/1.2@3 turron*22/.5@6', 'globo*34/.42 trineo*5/2.4@3 saco*13/.85@6', '~burro*66/.18 turron*34/.32@5 topo*26/.38@3', 'turron*38/.36 elfo*32/.24@4 celo*6/1.6@3 espejo*22/.5@6', 'reno*1/1 trineo*4/3@8 burro*74/.17@6',
  'camello*2/6 trineo*9/1.5@3 estrella*150/.075@3', '~turron*38/.32 burro*90/.13@6 espejo*24/.45@4', 'globo*55/.27 zambomba*14/.9@2 burro*80/.15@6 saco*14/.8@4', 'reno*2/6 trineo*8/2@4 celo*6/1.8@5 topo*40/.25@4', 'burro*240/.065 elfo*44/.2@3',
  'trineo*15/1.2 ~turron*44/.27@5 camello*2/5@3', 'reno*3/5 turron*52/.26@6 globo*22/.45@8 espejo*28/.4@4', 'roscon*1/1 celo*6/2@4 zambomba*10/1.2@5 burro*90/.15@8', 'reno*4/4.5 trineo*11/1.5@5 ~burro*70/.2@10', 'malo*1/1 trineo*5/3.6@12 ~burro*60/.28@8 globo*24/.6@15',
]
export const AVISOS = { // al empezar la oleada
  9: 'Ojo: llegan piñatas de incógnito. Solo las ven Esther, Pablo y quien tenga la mejora.', 11: 'Zambomba va: las que tiene cerca corren mucho más.',
  13: '¡Globeras! Vuelan derechas al árbol, sin pisar el camino.', 17: 'Llega el turrón del duro. Necesitas a alguien que lo rompa.',
  20: 'Esa no cabe por la puerta…', 30: '¿Eso es un reno?', 38: 'Algo muy grande viene rodando.', 40: '??? ha venido en persona.',
}

// ---------- jefes ----------
// Uno cada cinco oleadas, con su cartel, su barra de vida arriba y lo suyo que hacer (jefe() en motor.js). lema: lo que pone su cartel al entrar; adios: al caer. k: qué dibujo usa, si no es el de su nombre.
// x: su vida respecto a la que toca en esa oleada (vidaJefe). Lo demás que ponga aquí manda sobre lo de PINATAS
export const JEFES_DESDE = Date.parse('2027-01-02T22:00:00+01:00') // hasta esa hora salen las oleadas de siempre; en el ensayo, jefes desde el principio
export const JEFES = {
  bombo: { n: 'El Bombo', lema: '¡Y la siguiente bola… para ti!', adios: '¡Ha salido el Gordo!', t: 'Cada poco suelta tres bolas. Pon cerca a alguien que pegue a muchas a la vez.', x: 1 },
  pavo: { n: 'El Pavo', lema: 'Nadie le había avisado de la cena', adios: '¡Pavo al horno!', t: 'A media vida se entera del menú y echa a correr. Que te pille con gente cerca del árbol.', x: 0.9 },
  cunado: { n: 'El Cuñado', lema: '«Eso te lo arreglo yo en dos minutos»', adios: '¡El cuñado, a su casa!', t: 'Los que tiene cerca se quedan escuchándole y atacan a la mitad de velocidad.', x: 1 },
  camello: { n: 'El Camello Real', lema: 'Viene de Oriente y con mucha saliva', adios: '¡Camello desinflado!', t: 'Escupe a dos a la vez y va soltando sacos por el camino.', x: 1, v: 38, r: 56, z: 1.12, dentro: [['saco', 3]] },
  reno: { n: 'El Renazo', lema: 'Cuando escarba, es que va a embestir', adios: '¡Renazo, al Polo!', t: 'Se para, escarba y embiste. Si alguien lo duerme mientras escarba, se le olvida.', x: 1, v: 29, r: 62, z: 1.12, dentro: [['trineo', 2], ['burro', 4]] },
  roscon: { n: 'El Rosconazo', lema: 'Cuanto más rueda, más corre', adios: '¡Nos lo comemos!', t: 'Coge carrerilla él solo. Si alguien lo frena, lo duerme o lo empuja, la pierde.', x: 1, v: 29, dentro: [['reno', 1], ['trineo', 2]] },
  malo: { n: '???', lema: 'Ha venido en persona', adios: '¡??? sale por patas!', t: 'Os pega las manos con celo y, cuando le va mal, tira una bomba de humo y aparece más adelante.', x: 1 },
  zepelin: { n: 'El Zepelín de ???', lema: 'Reparto a domicilio', adios: '¡Zepelín pinchado!', t: 'Vuela derecho al árbol y va dejando caer piñatas encima del camino.', x: 1 },
  nieve: { n: 'La Bola de Nieve', lema: 'Ahora es pequeña. Ahora', adios: '¡Derretida!', t: 'Crece según rueda, y su vida también. A por ella en cuanto asome.', x: 1, crece: 1 },
  turronazo: { n: 'El Turronazo', lema: 'Del duro, del que rompe muelas', adios: '¡Turrón partido!', t: 'Solo le hacen daño los que pueden con el turrón 🔨, y se le van cayendo trozos con patas.', x: 1 },
  revancha: { k: 'malo', n: '??? otra vez', lema: 'Y esta vez ha traído un saco', adios: '¡Y no vuelvas!', t: 'Mete en el saco a quien tenga más cerca. Para que lo suelte hay que darle fuerte.', x: 1, v: 24 },
}
// A quién le toca. Pasada la 60 vuelven de dos en dos, y ??? cada veinte
const TURNOS = { 10: 'bombo', 15: 'pavo', 20: 'cunado', 25: 'camello', 30: 'reno', 35: 'roscon', 40: 'malo', 45: 'zepelin', 50: 'nieve', 55: 'turronazo', 60: 'revancha' }, VUELVEN = ['pavo', 'zepelin', 'cunado', 'turronazo', 'bombo', 'roscon', 'camello', 'nieve', 'reno']
export const ULTIMO = 60 // el último jefe nuevo
export const jefesDe = (n) => { if (n % 5 || n < 10) return []; if (n <= ULTIMO) return [TURNOS[n]]; const i = (n - ULTIMO) / 5, q = VUELVEN[(i * 2) % 9]; return [q, i % 4 ? VUELVEN[(i * 2 + 1) % 9] : 'revancha'] }
// Las oleadas con jefe van en lugar de las de arriba. Con menos gente alrededor, para que la dificultad sea la misma. El jefe se pone solo
export const CON_JEFE = {
  10: 'carbon*8/1.1@4 estrella*16/.55@6 pez*26/.26@10',
  15: 'burro*14/.8@4 topo*8/1.1@6 estrella*22/.3@9',
  20: 'trineo*1/1@9 burro*26/.35@5 estrella*40/.22@12',
  25: 'espejo*14/.7@6 ~burro*36/.28@5',
  30: 'trineo*3/4@10 burro*56/.2@6',
  35: 'celo*5/2.2@4 zambomba*8/1.3@6 burro*64/.18@9',
  38: 'burro*260/.06 elfo*44/.2@3 globo*10/1@6', // la estampida de la 35, que ahora tiene jefe
  40: 'trineo*5/3.6@12 ~burro*60/.28@8 globo*24/.6@15',
}
// Pasada la 40, cada oleada sin jefe es de un tema. Dan la vuelta cada vez más duras, pero con poca gente de más: cientos de piñatas a la vez no caben en un móvil
export const TEMAS = [
  ['La zambombada', 'reno*4/3@1 camello*3/4@3 burro*36/.24@6 zambomba*6/1.6@4'],
  ['Nubes y globos', 'globo*36/.4@1 trineo*12/1.1@5 zambomba*5/2@3 ~burro*20/.3@8'],
  ['La turronería', 'turron*40/.32@1 celo*6/1.7@3 reno*3/5@5 ~turron*12/.5@10'],
  ['La discoteca', 'espejo*30/.42@1 ~estrella*60/.14@5 reno*4/3.4@3 celo*5/2@6'],
  ['Calle en obras', 'topo*44/.28@1 reno*4/3.6@3 elfo*22/.35@6 turron*16/.6@8'],
  ['La mudanza', 'saco*16/.55@1 trineo*14/.9@4 elfo*18/.4@6 camello*3/5@8'],
  ['Cuesta abajo', 'roscon*1/1@1 reno*2/5@6 celo*6/1.8@4 burro*40/.2@7 zambomba*5/2@5'],
  ['La mina', 'carbon*54/.22@1 topo*22/.45@4 reno*4/3.4@5 ~burro*30/.25@9'],
]
export const temaDe = (n) => { const i = n - FINAL - 1; return (i - Math.floor(i / 5)) % TEMAS.length }
const ESCOLTA = ['burro*34/.28@6 trineo*5/2.4@10', 'estrella*50/.18@5 turron*16/.7@9 celo*4/3@4', '~burro*30/.3@6 globo*14/.9@9', 'espejo*16/.7@6 elfo*18/.5@5 saco*6/1.8@9']
export const escoltaDe = (n) => ESCOLTA[(n / 5) % ESCOLTA.length]
const VIDA_JEFE = { 10: 85, 15: 115, 20: 180, 25: 320, 30: 800, 35: 1600, 40: 3800, 45: 3000, 50: 7200, 55: 15000, 60: 20000 }
export const vidaJefe = (n) => VIDA_JEFE[n] ?? VIDA_JEFE[ULTIMO] * 0.7 * 1.1 ** (n - ULTIMO)
export const PREMIO_JEFE = { base: 120, ola: 12, cura: 5 } // lo que deja al caer: caramelos y regalos que se recuperan
// Lo que va diciendo el cuñado
export const ROLLO = ['Eso te lo arreglo yo en dos minutos.', '¿Cuánto te ha costado? Te han engañado.', 'Yo conozco a uno que te lo deja a mitad de precio.', 'El jamón bueno es el que compro yo.', 'Así no. Trae, que te enseño.', 'En mis tiempos esto se hacía con una cuerda.', 'Lo tuyo tiene salida, pero en el extranjero.']

// ---------- eventos ----------
// Cosas que pasan en algunas oleadas. Se avisan en la pausa de antes y son las mismas para todos, que hay ranking. bueno: a favor
export const EVENTOS = {
  lluvia: { n: 'Lluvia de caramelos', t: 'Cada capa que rompáis da el doble de caramelos.', ic: '🍬', bueno: 1, x: 2 },
  estampida: { n: 'Estampida', t: 'Salen más juntas y corren un 25 % más.', ic: '💨', v: 1.25, junta: 0.75 },
  apagon: { n: 'Apagón', t: '??? ha cortado la luz: todos alcanzan un 20 % menos.', ic: '💡', alcance: 0.8 },
  hucha: { n: 'Hucha suelta', t: 'Por ahí corre una hucha. Rompedla antes de que se escape y son caramelos.', ic: '🐷', bueno: 1 },
  guardia: { n: 'Falta uno', t: 'Esta oleada se juega con uno menos.', ic: '📞' },
  frio: { n: 'Ola de frío', t: 'Con las manos heladas, todos atacan un 20 % más despacio.', ic: '🥶', ritmo: 0.8 },
  rebajas: { n: 'Rebajas de enero', t: 'Hasta que empiece la oleada, todo cuesta un 25 % menos.', ic: '🏷️', bueno: 1, rebaja: 0.25 },
}
export const EVENTOS_EN = {
  pinos: { 6: 'lluvia', 8: 'estampida', 12: 'apagon', 14: 'hucha', 15: 'guardia', 19: 'rebajas', 22: 'frio', 24: 'estampida', 26: 'hucha', 28: 'apagon', 31: 'guardia', 33: 'lluvia', 35: 'frio', 39: 'rebajas' },
  playa: { 5: 'estampida', 7: 'lluvia', 10: 'guardia', 14: 'apagon', 16: 'hucha', 18: 'estampida', 20: 'rebajas', 23: 'frio', 25: 'hucha', 27: 'guardia', 29: 'apagon', 31: 'lluvia', 33: 'estampida', 37: 'rebajas' },
  feria: { 5: 'lluvia', 8: 'guardia', 10: 'hucha', 13: 'estampida', 15: 'apagon', 18: 'rebajas', 21: 'lluvia', 24: 'guardia', 26: 'estampida', 28: 'hucha', 31: 'frio', 33: 'apagon', 36: 'guardia', 38: 'rebajas' },
}
// Por qué falta cada uno cuando le toca
export const EXCUSA = { miguel: 'tiene claustro', carmen: 'tiene una visita a domicilio', michel: 'está acabando un capítulo', camille: 'ha ido a por pan', cristina: 'tiene un parto', antonio: 'ha salido a un aviso', andrea: 'está en quirófano', mabel: 'tiene guardia en la farmacia', paula: 'tiene exámenes orales', mario: 'está de maniobras', esther: 'tiene un vuelo', alvarito: 'ha ido a cambiar un fusible', claudia: 'tiene una campaña', pablo: 'está pasando consulta' }
// Cambiar de sitio a alguien: una vez por persona, y se paga una parte de lo que lleva gastado
export const MUDANZA = { parte: 0.2, min: 50, max: 600 }

// ---------- mapas ----------
// vias: por dónde van las piñatas (la última parte acaba en el árbol). aire: por dónde van las que vuelan. estorbo: círculos donde no cabe nadie
export const MAPAS = {
  pinos: {
    n: 'Parque de los Pinos', t: 'Montequinto nevado. El mejor para empezar.', nivel: 'Fácil', musica: 'nicolas', vida: 0.78, v: 0.94,
    vias: [[[-50, 150], [120, 150], [360, 130], [560, 160], [630, 265], [550, 350], [330, 345], [130, 375], [85, 490], [180, 570], [400, 545], [590, 575], [640, 690], [540, 770], [340, 755], [150, 790], [110, 890], [250, 925], [470, 905]]],
    aire: [[[330, -60], [345, 200], [300, 430], [420, 660], [560, 872]]],
    arbol: [560, 890], estorbo: [[330, 240, 52], [60, 260, 34], [680, 440, 30], [330, 455, 30], [60, 660, 32], [385, 655, 36], [690, 60, 34], [250, 50, 30], [460, 62, 30], [60, 40, 30], [690, 800, 28], [40, 970, 30]],
  },
  playa: {
    n: 'Matalascañas', t: 'Por la pasarela de madera, que se cruza consigo misma.', nivel: 'Medio', musica: 'jingle', vida: 1.1, v: 1.05, tarde: 1.6, // tarde: lo que se multiplica la vida de los jefes pasada la 40, que aquí el camino se cruza y reciben el doble
    vias: [[[160, -50], [165, 90], [230, 210], [390, 255], [510, 320], [530, 440], [420, 530], [285, 490], [245, 350], [330, 200], [490, 105], [640, 165], [665, 400], [645, 620], [500, 690], [300, 660], [170, 720], [200, 850], [380, 890]]],
    aire: [[[-60, 330], [140, 420], [400, 520], [430, 730], [480, 872]]],
    arbol: [480, 890], estorbo: [[40, 100, 80], [20, 260, 80], [20, 430, 80], [30, 600, 80], [20, 770, 80], [40, 930, 80], [388, 400, 44], [620, 820, 36], [350, 60, 28], [330, 790, 26]],
  },
  feria: {
    n: 'La Feria de noche', t: 'Entran por las dos puertas a la vez.', nivel: 'Difícil', musica: 'tablao', vida: 0.76, v: 0.92,
    vias: [
      [[-50, 190], [110, 190], [250, 240], [290, 370], [190, 470], [110, 580], [190, 690], [360, 700], [530, 690], [610, 780], [520, 880], [380, 900], [240, 900]],
      [[770, 190], [610, 190], [470, 240], [430, 370], [530, 470], [610, 580], [530, 690], [360, 700], [190, 690], [110, 780], [130, 870], [240, 900]],
    ],
    aire: [[[360, -60], [360, 250], [360, 470], [300, 720], [180, 905]]],
    arbol: [175, 930], estorbo: [[360, 60, 62], [200, 50, 62], [520, 50, 62], [60, 60, 62], [660, 60, 62], [360, 560, 60], [50, 390, 36], [670, 390, 36], [360, 800, 44], [690, 930, 40]],
  },
}
