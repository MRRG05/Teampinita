// Piñatazo: todo lo que se ajusta sin tocar las reglas. Las reglas están en motor.js y los dibujos en arte.js y fondo.js.
// Medidas: el mapa mide 720 × 1000. Velocidades en unidades por segundo; cad, segundos entre ataques.

// ---------- piñatas y secuaces ----------
// vida: golpes que aguanta. dentro: lo que sale al romperla. roba: regalos que se lleva si llega al árbol. peso: 1 a 9, para «la más dura» y para lo que no afecta a las grandes
export const PINATAS = {
  bola: { n: 'Bola', t: 'La de toda la vida. Un golpe y fuera.', vida: 1, v: 62, r: 19, dentro: [], roba: 1, peso: 1, papel: ['#ff4f97', '#ffc2da', '#e0266f'] },
  pez: { n: 'Pez', t: 'Dentro lleva una bola.', vida: 1, v: 84, r: 20, dentro: [['bola', 1]], roba: 2, peso: 2, papel: ['#1fb6d9', '#b9f0ff', '#0f7fb0'] },
  cactus: { n: 'Cactus', t: 'Aguanta dos golpes y dentro lleva un pez.', vida: 2, v: 74, r: 21, dentro: [['pez', 1]], roba: 3, peso: 3, papel: ['#37b24d', '#c5f2b8', '#1d7a35'] },
  estrella: { n: 'Estrella', t: 'Corre que se las pela. Dentro, un cactus.', vida: 1, v: 158, r: 21, dentro: [['cactus', 1]], roba: 4, peso: 4, papel: ['#ffc21a', '#fff0ab', '#f08a00'] },
  burro: { n: 'Burro', t: 'Duro de pelar. Dentro van dos estrellas.', vida: 4, v: 100, r: 26, dentro: [['estrella', 2]], roba: 9, peso: 5, papel: ['#ff5d5d', '#ffd23f', '#3fbf6a', '#3f9bff', '#a45cf0'] },
  turron: { n: 'Turrón del duro', t: 'Tizas, jeringas y gambas le rebotan. Hace falta algo fuerte.', vida: 8, v: 70, r: 25, dentro: [['burro', 2]], roba: 20, peso: 6, duro: 1, papel: ['#c98a4b', '#f3dcb4', '#8a5526'] },
  elfo: { n: 'Secuaz', t: 'Si llega al árbol, además de un regalo te roba 40 caramelos.', vida: 7, v: 122, r: 20, dentro: [], roba: 1, peso: 4, roba$: 40, elfo: 1, paga: 4, papel: ['#2f9a55', '#d3283f', '#ffcfa6'] },
  celo: { n: 'Secuaz del celo', t: 'Va remendando con celo a las que tiene cerca. Quítalo de en medio.', vida: 22, v: 64, r: 21, dentro: [], roba: 3, peso: 5, elfo: 1, paga: 8, papel: ['#7a4bd0', '#ffe27a', '#ffcfa6'] },
  trineo: { n: 'Trineo', t: 'De las grandes: ni se duerme del todo ni se la puede echar. Dentro, cuatro burros.', vida: 130, v: 46, r: 44, dentro: [['burro', 4]], roba: 40, peso: 7, grande: 1, papel: ['#d3283f', '#ffe27a', '#7a1020'] },
  reno: { n: 'Renazo', t: 'Un reno de tres pisos con tres trineos dentro.', vida: 620, v: 35, r: 56, dentro: [['trineo', 3]], roba: 100, peso: 8, grande: 1, papel: ['#a8642c', '#ffd9a0', '#6b3a16'] },
  roscon: { n: 'Rosconazo', t: 'Rueda despacio y lo arrasa todo. Dentro lleva dos renazos.', vida: 2200, v: 27, r: 66, dentro: [['reno', 2]], roba: 100, peso: 9, grande: 1, papel: ['#e0953c', '#ffe0a3', '#a85a16'] },
  malo: { n: '??? en persona', t: 'Ha venido a por los regalos que quedan. Les pega las manos con celo a los tuyos.', vida: 4400, v: 23, r: 74, dentro: [['reno', 1], ['trineo', 4]], roba: 999, peso: 9, grande: 1, papel: ['#ffc93a', '#fff3b0', '#b97a06'] },
}
export const ORDEN = ['bola', 'pez', 'cactus', 'estrella', 'burro', 'turron', 'elfo', 'celo', 'trineo', 'reno', 'roscon', 'malo']
// Capas que lleva una piñata, contando las de dentro
export const capasDe = (k) => PINATAS[k].vida + PINATAS[k].dentro.reduce((a, [h, n]) => a + n * capasDe(h), 0)

// ---------- el equipo ----------
// De cada uno hay UNO: no se puede repetir. tipo: cómo ataca (motor.js). fuerte: rompe el turrón. ve: descubre a las que van de incógnito.
// Dos ramas de tres mejoras; la tercera solo se puede coger en una. f cambia los números de la ficha.
export const EQUIPO = {
  miguel: {
    name: 'Miguel', pie: 'Profe de informática', $: 170, color: '#2f6fb0', tipo: 'tiro', bala: 'tiza', dice: 'Saca un papel y un boli.',
    que: 'Tira tizas. Barato y para todo.', s: { dano: 1, cad: 0.82, rango: 150, perf: 2, n: 1, vel: 640 },
    frases: ['¿Lo habéis guardado?', 'Eso entra en el examen.', 'Apágalo y enciéndelo.'],
    a: [
      { n: 'Puntería de profe', t: 'Más alcance y la tiza atraviesa 4.', $: 110, f: (s) => { s.rango += 30; s.perf += 2 } },
      { n: 'Dos tizas a la vez', t: 'Una con cada mano, y descubre a las de incógnito.', $: 240, f: (s) => { s.n = 2; s.ve = 1 } },
      { n: 'Examen sorpresa', t: 'Cinco tizas que pegan triple y dejan a las piñatas en blanco un momento.', $: 1900, f: (s) => { s.n = 5; s.dano = 3; s.perf += 2; s.para = 0.5; s.fuerte = 1 } }],
    b: [
      { n: 'Atajos de teclado', t: 'Ataca un 35 % más rápido.', $: 140, f: (s) => { s.cad *= 0.65 } },
      { n: 'Copiar y pegar', t: 'Otro 35 % más rápido y doble golpe.', $: 380, f: (s) => { s.cad *= 0.65; s.dano += 1 } },
      { n: 'Ctrl + Z', t: 'Botón: deshace los últimos pasos de todas las piñatas del mapa.', $: 2100, f: (s) => { s.dano += 2; s.activa = 'ctrlz' } }],
  },
  carmen: {
    name: 'Carmen', pie: 'Trabajadora social de Ayamonte', $: 250, color: '#f4a259', tipo: 'tiro', bala: 'gamba', dice: '¡Gambas de Ayamonte, oiga!',
    que: 'Tres gambas en abanico. De cerca es un peligro.', s: { dano: 1, cad: 1.05, rango: 128, perf: 1, n: 3, vel: 600, abre: 0.3 },
    frases: ['Esto en Ayamonte no pasa.', 'Ven, que hablamos.', 'Con tomillo están mejor.'],
    a: [
      { n: 'Ración doble', t: 'Cinco gambas por tirada.', $: 190, f: (s) => { s.n = 5; s.abre = 0.5 } },
      { n: 'Gamba blanca de Huelva', t: 'Cada gamba atraviesa 3 y llega más lejos.', $: 420, f: (s) => { s.perf = 3; s.rango += 26 } },
      { n: 'Mariscada', t: 'Ocho piezas a toda velocidad que revientan hasta el turrón.', $: 2400, f: (s) => { s.n = 8; s.abre = 0.8; s.dano = 2; s.cad *= 0.5; s.fuerte = 1; s.bala = 'langosta' } }],
    b: [
      { n: 'Ayuda a domicilio', t: 'Ataca un 30 % más rápido.', $: 160, f: (s) => { s.cad *= 0.7 } },
      { n: 'Reinserción', t: 'Una de cada ocho que rompe cambia de bando y vuelve por el camino dando topetazos.', $: 560, f: (s) => { s.cambia = 0.125 } },
      { n: 'Cooperativa de elfos', t: 'Cambian de bando muchas más, y cada una aguanta 30 topetazos.', $: 2300, f: (s) => { s.cambia = 0.3; s.topes = 30; s.dano = 2 } }],
  },
  michel: {
    name: 'Michel', pie: 'Historiador y escritor', $: 310, color: '#8a3b3b', tipo: 'tiro', bala: 'libro', dice: 'Esto viene en el tema 14.',
    que: 'Lanza tochos de Historia que se llevan por delante a toda la fila.', s: { dano: 1, cad: 1.45, rango: 165, perf: 7, n: 1, vel: 380, gordo: 17 },
    frases: ['Todo esto empezó en 1492.', 'Te lo resumo en tres horas.', 'Hay bibliografía.'],
    a: [
      { n: 'Tapa dura', t: 'Golpea el doble y rompe el turrón.', $: 260, f: (s) => { s.dano = 2; s.fuerte = 1 } },
      { n: 'Enciclopedia', t: 'El tocho es más grande y atraviesa 16.', $: 520, f: (s) => { s.perf = 16; s.gordo = 25 } },
      { n: 'Tesis doctoral', t: '800 páginas: golpe de 9 que atraviesa 40.', $: 3000, f: (s) => { s.dano = 9; s.perf = 40; s.gordo = 34; s.cad *= 0.85 } }],
    b: [
      { n: 'Lectura rápida', t: 'Lanza un 35 % más rápido.', $: 220, f: (s) => { s.cad *= 0.65 } },
      { n: 'Te cuento una cosa', t: 'Las piñatas que lo tienen cerca van un 30 % más lentas.', $: 540, f: (s) => { s.charla = 0.3 } },
      { n: 'La charla completa', t: 'Se quedan a la mitad de velocidad y el aburrimiento les quita capas.', $: 2200, f: (s) => { s.charla = 0.5; s.tedio = 2; s.rango += 20 } }],
  },
  camille: {
    name: 'Camille', pie: 'La francesa de Sevilla', $: 330, color: '#3a5a9a', tipo: 'vuelta', bala: 'baguette', dice: 'Voilà, recién hecha.',
    que: 'Lanza una baguette que va y vuelve, y pega en los dos viajes.', s: { dano: 1, cad: 1.2, rango: 165, perf: 5, n: 1, vel: 420, gordo: 20 },
    frases: ['Oh là là.', 'Eso no es queso, mi amor.', 'Con mantequilla, siempre.'],
    a: [
      { n: 'Pan de masa madre', t: 'Atraviesa 12 y descubre a las de incógnito.', $: 230, f: (s) => { s.perf = 12; s.ve = 1 } },
      { n: 'Baguette del día anterior', t: 'Dura como una piedra: golpe doble y rompe el turrón.', $: 560, f: (s) => { s.dano = 2; s.fuerte = 1 } },
      { n: 'Oh là là!', t: 'Golpe de 5. Botón: todo el equipo ataca al doble de velocidad 10 segundos.', $: 2700, f: (s) => { s.dano = 5; s.activa = 'ohlala' } }],
    b: [
      { n: 'Dos baguettes', t: 'Una por cada lado.', $: 280, f: (s) => { s.n = 2 } },
      { n: 'Queso con carácter', t: 'Las que toca huelen tanto que siguen perdiendo capas.', $: 520, f: (s) => { s.dot = 1; s.dotC = 0.8; s.dotT = 4 } },
      { n: 'Panadería abierta', t: 'Cuatro baguettes a la vez y el doble de rápido.', $: 2600, f: (s) => { s.n = 4; s.cad *= 0.5; s.dano += 1 } }],
  },
  cristina: {
    name: 'Cristi', pie: 'Matrona', $: 350, color: '#ffb3c7', tipo: 'pulso', bala: 'empuja', dice: '¡Venga, que ya está aquí!',
    que: 'Grita «¡empuja!» y las manda camino atrás.', s: { dano: 1, cad: 1.9, rango: 112, perf: 14, empuja: 26 },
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
    name: 'Antonio', pie: 'Bombero', $: 380, color: '#d6283b', tipo: 'tiro', bala: 'agua', dice: 'Apártate, que voy.',
    que: 'Manguera sin parar: moja, frena y echa para atrás.', s: { dano: 1, cad: 0.34, rango: 142, perf: 2, n: 1, vel: 560, empuja: 5, abre: 0.1 },
    frases: ['Peores incendios he visto.', '¿Esto arde o es cosa mía?', 'Me has caído fatal, piñata.'],
    a: [
      { n: 'A toda presión', t: 'El chorro atraviesa 4 y llega más lejos.', $: 240, f: (s) => { s.perf = 4; s.rango += 26 } },
      { n: 'El hacha', t: 'Golpe doble y rompe el turrón.', $: 620, f: (s) => { s.dano = 2; s.fuerte = 1 } },
      { n: 'El camión', t: 'Tres chorros a la vez con golpe triple. Aquí no arde nada.', $: 3200, f: (s) => { s.n = 3; s.dano = 3; s.perf = 6; s.abre = 0.3 } }],
    b: [
      { n: 'Agua del grifo de enero', t: 'Helada: las deja un 35 % más lentas un rato.', $: 260, f: (s) => { s.lento = 0.35; s.lentoT = 1.6 } },
      { n: 'Humor ácido', t: 'Cada comentario les sigue quitando capas.', $: 560, f: (s) => { s.dot = 1; s.dotC = 0.7; s.dotT = 3; s.bala = 'acido' } },
      { n: 'Se ha pasado tres pueblos', t: 'El ácido quita 6 por segundo, también a las grandes y al turrón.', $: 2800, f: (s) => { s.dot = 4; s.dotC = 0.5; s.dotT = 4; s.dotDuro = 1; s.perf += 2 } }],
  },
  andrea: {
    name: 'Andrea', pie: 'Anestesista', $: 420, color: '#35b0a3', tipo: 'tiro', bala: 'jeringa', dice: 'Cuenta hacia atrás desde diez.',
    que: 'Duerme a las piñatas donde las pilla.', s: { dano: 1, cad: 1.15, rango: 158, perf: 1, n: 1, vel: 700, para: 1.3 },
    frases: ['Esto ni lo vas a notar.', 'Dulces sueños.', '¿Alergias conocidas?'],
    a: [
      { n: 'Vía buena', t: 'Duermen casi el doble de rato y la jeringa atraviesa 2.', $: 260, f: (s) => { s.para = 2.3; s.perf = 2 } },
      { n: 'Gas de la risa', t: 'La jeringa suelta una nube que duerme a todas las de alrededor.', $: 680, f: (s) => { s.nube = 58 } },
      { n: 'Anestesia general', t: 'Nube más grande. Botón: se duerme el mapa entero 6 segundos.', $: 2600, f: (s) => { s.nube = 84; s.cad *= 0.8; s.activa = 'general' } }],
    b: [
      { n: 'Pulso firme', t: 'Golpe doble y descubre a las de incógnito.', $: 300, f: (s) => { s.dano = 2; s.ve = 1 } },
      { n: 'Dormidas no se quejan', t: 'Todo el equipo les pega 2 más a las dormidas.', $: 620, f: (s) => { s.sueno = 2 } },
      { n: 'Dosis para un reno', t: 'Golpe de 25 a las grandes, y las frena a la mitad.', $: 2700, f: (s) => { s.caza = 25; s.epidural = 0.5; s.cad *= 0.6; s.fuerte = 1 } }],
  },
  mabel: {
    name: 'Mabel', pie: 'Farmacéutica', $: 440, color: '#e63946', tipo: 'obus', bala: 'jarabe', dice: 'Una cucharada y como nuevas.',
    que: 'Frascos que salpican: el jarabe les va quitando capas solo.', s: { dano: 0, cad: 2.2, rango: 150, perf: 9, radio: 50, vel: 340, dot: 1, dotC: 0.9, dotT: 5 },
    frases: ['¿Con receta o sin receta?', 'Agitar antes de usar.', 'Cada ocho horas, sin falta.'],
    a: [
      { n: 'Dosis doble', t: 'El jarabe actúa casi el doble de rápido.', $: 300, f: (s) => { s.dotC = 0.5 } },
      { n: 'Frasco familiar', t: 'Salpica mucho más y las deja un 25 % más lentas.', $: 560, f: (s) => { s.radio = 82; s.perf = 30; s.lento = 0.25; s.lentoT = 4 } },
      { n: 'Fórmula magistral', t: 'Quita 10 por segundo, también a las grandes y al turrón.', $: 3100, f: (s) => { s.dot = 5; s.dotC = 0.5; s.dotT = 6; s.dotDuro = 1 } }],
    b: [
      { n: 'Vitaminas', t: 'Los compañeros que tenga cerca atacan un 12 % más rápido.', $: 340, f: (s) => { s.anima = 0.12 } },
      { n: 'Botiquín', t: 'Recuperas 2 regalos al acabar cada oleada.', $: 620, f: (s) => { s.cura = 2 } },
      { n: 'Farmacia de guardia', t: 'Los de cerca atacan un 30 % más rápido. Y +5 regalos por oleada.', $: 2400, f: (s) => { s.anima = 0.3; s.cura = 5; s.rango += 30 } }],
  },
  paula: {
    name: 'Paula', pie: 'Profe de inglés', $: 470, color: '#f4c430', tipo: 'tiro', bala: 'voz', dice: 'Silence, please!',
    que: 'Las que oyen su «listening» reciben un golpe más de todo el mundo.', s: { dano: 1, cad: 1.6, rango: 150, perf: 9, n: 1, vel: 330, gordo: 26, marca: 1, marcaT: 4 },
    frases: ['Repeat after me.', 'Open your books!', 'In English, please.'],
    a: [
      { n: 'Speaking', t: 'Alcanza a 18 y dura más.', $: 300, f: (s) => { s.perf = 18; s.marcaT = 7 } },
      { n: 'Phrasal verbs', t: 'No los entiende nadie: 2 golpes más de todo el mundo, y rompe el turrón.', $: 720, f: (s) => { s.marca = 2; s.fuerte = 1 } },
      { n: 'Examen oral', t: '5 golpes más de todo el mundo, grandes incluidas.', $: 3300, f: (s) => { s.marca = 5; s.dano = 3; s.cad *= 0.7 } }],
    b: [
      { n: 'Espetos', t: 'De Vélez-Málaga para el mundo: golpe doble.', $: 280, f: (s) => { s.dano = 2 } },
      { n: 'Chiringuito en marcha', t: 'Lanza dos a la vez y un 25 % más rápido.', $: 640, f: (s) => { s.n = 2; s.abre = 0.5; s.cad *= 0.75 } },
      { n: 'Moraga en la playa', t: 'Cuatro espetos con golpe de 5 que rompen el turrón.', $: 2900, f: (s) => { s.n = 4; s.abre = 0.9; s.dano = 5; s.fuerte = 1; s.bala = 'espeto' } }],
  },
  mario: {
    name: 'Mario', pie: 'Capitán del Ejército', $: 520, color: '#4f6b34', tipo: 'obus', bala: 'bomba', dice: '¿Qué pasa, prim?',
    que: 'Mortero: explota en grupo y revienta el turrón.', s: { dano: 1, cad: 1.9, rango: 195, perf: 18, radio: 58, vel: 360, fuerte: 1 },
    frases: ['¿Qué pasa, prim?', 'Qué dice mi pana.', 'Huele a Pila Alcalina.'],
    a: [
      { n: 'Más pólvora', t: 'Explosión más grande.', $: 320, f: (s) => { s.radio = 80; s.perf = 30 } },
      { n: 'Calibre gordo', t: 'Golpe triple.', $: 760, f: (s) => { s.dano = 3 } },
      { n: 'Este es mi humilde estándar', t: 'Un pepinazo de 12 en una zona enorme.', $: 3600, f: (s) => { s.dano = 12; s.radio = 125; s.perf = 90 } }],
    b: [
      { n: 'Prismáticos', t: 'Llega mucho más lejos y descubre a las de incógnito.', $: 260, f: (s) => { s.rango += 80; s.ve = 1 } },
      { n: '¡A formar!', t: 'Dispara un 40 % más rápido, y los de cerca un 10 %.', $: 720, f: (s) => { s.cad *= 0.6; s.anima = 0.1 } },
      { n: 'Apoyo aéreo', t: 'Golpe doble. Botón: bombardeo de 40 por todo el camino.', $: 3000, f: (s) => { s.dano += 1; s.activa = 'aereo' } }],
  },
  esther: {
    name: 'Esther', pie: 'Azafata', $: 480, color: '#20366e', tipo: 'busca', bala: 'avion', dice: 'Bienvenidos a bordo.',
    que: 'Aviones de papel que persiguen a la piñata hasta donde sea.', s: { dano: 1, cad: 0.95, rango: 240, perf: 3, n: 1, vel: 330, gordo: 15, ve: 1 },
    frases: ['Mesitas plegadas.', '¿Pollo o pasta?', 'Salidas de emergencia, aquí y aquí.'],
    a: [
      { n: 'Vuelo directo', t: 'Más rápidos y atraviesan 6.', $: 320, f: (s) => { s.vel = 460; s.perf = 6 } },
      { n: 'Overbooking', t: 'Salen tres aviones cada vez.', $: 820, f: (s) => { s.n = 3 } },
      { n: 'Primera clase', t: 'Golpe de 5, rompen el turrón y salen el doble de rápido.', $: 3500, f: (s) => { s.dano = 5; s.fuerte = 1; s.cad *= 0.5 } }],
    b: [
      { n: 'Carrito del pasillo', t: 'Además, un carrito baja por el camino llevándose a las que pilla.', $: 420, f: (s) => { s.carro = { k: 'carrito', cada: 7, n: 1, perf: 22, dano: 1, v: 150 } } },
      { n: 'Duty free', t: 'El carrito sale más a menudo, pega el triple y rompe el turrón.', $: 860, f: (s) => { s.carro = { k: 'carrito', cada: 5, n: 1, perf: 45, dano: 3, v: 165, fuerte: 1 } } },
      { n: 'Abróchense los cinturones', t: 'Carrito de 12. Botón: turbulencias, todas paradas 4 segundos.', $: 3000, f: (s) => { s.carro = { k: 'carrito', cada: 4.5, n: 1, perf: 90, dano: 12, v: 175, fuerte: 1 }; s.activa = 'cinturones' } }],
  },
  alvarito: {
    name: 'Alvarito', pie: 'Ingeniero electrónico', $: 560, color: '#6b1f5a', tipo: 'rayo', bala: 'rayo', dice: 'Esto aguanta. Creo.',
    que: 'Una chispa que salta de una piñata a otra.', s: { dano: 1, cad: 1.15, rango: 152, perf: 6, salto: 105, fuerte: 1 },
    frases: ['¿Quién ha tocado el diferencial?', '¡Al cielo con ella!', 'Con un cable y un ladrón, lo apaño.'],
    a: [
      { n: 'Más voltios', t: 'La chispa salta a 12.', $: 360, f: (s) => { s.perf = 12; s.salto = 125 } },
      { n: 'Trifásica', t: 'Golpe triple.', $: 880, f: (s) => { s.dano = 3 } },
      { n: 'El alumbrado', t: 'Golpe de 6. Botón: enciende la Feria y cae un calambrazo de 30 a todas.', $: 3600, f: (s) => { s.dano = 6; s.perf = 20; s.activa = 'alumbrado' } }],
    b: [
      { n: 'Buenos reflejos', t: 'Un 35 % más rápido.', $: 340, f: (s) => { s.cad *= 0.65 } },
      { n: 'Calambre', t: 'Las deja un 40 % más lentas y descubre a las de incógnito.', $: 760, f: (s) => { s.lento = 0.4; s.lentoT = 1.5; s.ve = 1 } },
      { n: 'Costalero', t: 'Un paso a hombros: cada rato avanza camino arriba y lo aplasta todo con golpe de 25.', $: 3200, f: (s) => { s.dano += 1; s.carro = { k: 'paso', cada: 11, n: 1, perf: 70, dano: 25, v: 58, fuerte: 1, r: 42 } } }],
  },
  claudia: {
    name: 'Claudia', pie: 'Marketing', $: 600, color: '#ff8fb5', tipo: 'caja', bala: 'risa', dice: '¡Esto lo petamos!',
    que: 'No pega: hace campaña. Ganas caramelos al acabar cada oleada.', s: { cad: 9, rango: 110, paga: 85 },
    frases: ['¿Lo subimos a historias?', 'Esto pide un sorteo.', 'Jajajajaja.'],
    a: [
      { n: 'Influencer', t: '150 caramelos por oleada.', $: 480, f: (s) => { s.paga = 150 } },
      { n: 'Viral', t: '290 por oleada.', $: 1100, f: (s) => { s.paga = 290 } },
      { n: 'Campaña de Reyes', t: '700 por oleada.', $: 3200, f: (s) => { s.paga = 700 } }],
    b: [
      { n: 'Risa contagiosa', t: 'Su risa ahora pega a todas las de cerca.', $: 300, f: (s) => { s.tipo = 'pulso'; s.cad = 1.4; s.dano = 1; s.perf = 14 } },
      { n: 'Cupón del 10 %', t: 'Todo cuesta un 10 % menos.', $: 700, f: (s) => { s.rebaja = 0.1 } },
      { n: 'Black Friday', t: 'Todo cuesta un 20 % menos y su risa pega 5.', $: 3000, f: (s) => { s.rebaja = 0.2; s.dano = 5; s.perf = 40; s.fuerte = 1; s.rango += 20 } }],
  },
  pablo: {
    name: 'Pablo', pie: 'El que manda en el grupo', $: 850, color: '#7a8a9a', tipo: 'expulsa', bala: 'sello', dice: 'Aquí no entra cualquiera.',
    que: 'Expulsa a una piñata entera, con todo lo que lleve dentro. Las grandes se resisten.', s: { dano: 30, cad: 2.5, rango: 175, n: 1, ve: 1, fuerte: 1 },
    frases: ['Fuera del grupo.', '¿Y tú quién eres?', 'Has sido eliminada.'],
    a: [
      { n: 'El carné, por favor', t: 'Los que tenga cerca también descubren a las de incógnito.', $: 300, f: (s) => { s.chiva = 1; s.rango += 20 } },
      { n: 'Sin avisar', t: 'Expulsa un 45 % más rápido.', $: 950, f: (s) => { s.cad *= 0.55 } },
      { n: 'Lista negra', t: 'Cuatro a la calle de una vez, y golpe de 120 a las grandes.', $: 4200, f: (s) => { s.n = 4; s.dano = 120 } }],
    b: [
      { n: 'Solo administradores', t: 'Golpe de 80 a las grandes.', $: 480, f: (s) => { s.dano = 80 } },
      { n: '¿Y eso cómo te hace sentir?', t: 'Una sesión con el psicólogo: las de cerca se lo piensan y dan media vuelta.', $: 1000, f: (s) => { s.duda = 2.2; s.dudaC = 7 } },
      { n: 'Terapia de grupo', t: 'Dudan el doble de tiempo y más a menudo, y las grandes también.', $: 3400, f: (s) => { s.duda = 4; s.dudaC = 6; s.dudaG = 1; s.dano = 160 } }],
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
  tranqui: { n: 'Tranqui', t: '150 regalos y precios de amigo', vidas: 150, $: 800, precio: 0.88, vida: 0.85, v: 0.92 },
  normal: { n: 'Normal', t: '100 regalos', vidas: 100, $: 650, precio: 1, vida: 1, v: 1 },
  bestia: { n: 'Bestia', t: '30 regalos y piñatas con prisa', vidas: 30, $: 650, precio: 1.08, vida: 1.2, v: 1.1 },
}
export const FINAL = 40 // después se puede seguir sin fin

// ---------- oleadas ----------
// «qué*cuántas/cada cuánto@cuándo empieza», separados por espacios. ~ delante: de incógnito
export const OLEADAS = [
  'bola*12/1', 'bola*24/.7', 'bola*16/.6 pez*8/.9@6', 'pez*20/.6 bola*14/.4@6', 'bola*40/.25 pez*14/.5@5',
  'cactus*10/1 bola*20/.4@4', 'elfo*3/2.5 pez*24/.5', 'cactus*22/.6 pez*16/.5@6', '~bola*12/.8 cactus*18/.5@3', 'estrella*14/.8 pez*30/.3@4',
  'cactus*36/.35 elfo*4/2@5', '~pez*20/.5 estrella*16/.5@6', 'estrella*36/.4', 'cactus*45/.26 celo*2/2@4', 'burro*10/1.2 estrella*18/.4@5',
  '~cactus*28/.4 burro*9/.9@6', 'turron*3/3 estrella*32/.4@3', 'burro*24/.6 elfo*8/.8@5', 'estrella*70/.2 celo*3/2@4', 'trineo*1/1 cactus*40/.3@5',
  'turron*8/1.2 burro*16/.6@5', '~estrella*40/.3 burro*20/.5@6', 'burro*45/.35 celo*3/2@4', 'turron*18/.7 elfo*12/.5@4', 'trineo*3/4 ~burro*16/.6@4',
  'estrella*120/.12 turron*12/.8@6', 'trineo*5/3 celo*4/2@3', '~burro*40/.3 turron*18/.5@5', 'turron*36/.4 elfo*16/.4@5', 'reno*1/1 trineo*2/4@10 burro*30/.4@8',
  'trineo*8/2 estrella*70/.15@3', '~turron*24/.5 burro*45/.25@6', 'turron*55/.26 celo*6/2@3', 'reno*2/7 trineo*5/3@4', 'burro*130/.12 elfo*24/.35@3',
  'trineo*14/1.4 ~turron*24/.45@5', 'reno*3/6 turron*45/.3@6', 'roscon*1/1 celo*5/2@4', 'reno*4/5 trineo*10/1.8@5', 'malo*1/1 trineo*5/4@14 ~burro*30/.5@8',
]
export const AVISOS = { // al empezar la oleada
  9: 'Ojo: llegan piñatas de incógnito. Solo las ven Esther, Pablo y quien tenga la mejora.', 17: 'Llega el turrón del duro. Necesitas a alguien que lo rompa.',
  20: 'Esa no cabe por la puerta…', 30: '¿Eso es un reno?', 38: 'Algo muy grande viene rodando.', 40: '??? ha venido en persona.',
}

// ---------- mapas ----------
// vias: por dónde van las piñatas (la última parte acaba en el árbol). estorbo: círculos donde no cabe nadie
export const MAPAS = {
  pinos: {
    n: 'Parque de los Pinos', t: 'Montequinto nevado. El mejor para empezar.', nivel: 'Fácil', musica: 'nicolas', vida: 0.8, v: 0.95,
    vias: [[[-50, 150], [120, 150], [360, 130], [560, 160], [630, 265], [550, 350], [330, 345], [130, 375], [85, 490], [180, 570], [400, 545], [590, 575], [640, 690], [540, 770], [340, 755], [150, 790], [110, 890], [250, 925], [470, 905]]],
    arbol: [560, 890], estorbo: [[330, 240, 52], [60, 260, 34], [680, 440, 30], [330, 455, 30], [60, 660, 32], [385, 655, 36], [690, 60, 34], [250, 50, 30], [460, 62, 30], [60, 40, 30], [690, 800, 28], [40, 970, 30]],
  },
  playa: {
    n: 'Matalascañas', t: 'Por la pasarela de madera, que se cruza consigo misma.', nivel: 'Medio', musica: 'jingle', vida: 1.2, v: 1.14,
    vias: [[[160, -50], [165, 90], [230, 210], [390, 255], [510, 320], [530, 440], [420, 530], [285, 490], [245, 350], [330, 200], [490, 105], [640, 165], [665, 400], [645, 620], [500, 690], [300, 660], [170, 720], [200, 850], [380, 890]]],
    arbol: [480, 890], estorbo: [[40, 100, 80], [20, 260, 80], [20, 430, 80], [30, 600, 80], [20, 770, 80], [40, 930, 80], [388, 400, 44], [620, 820, 36], [350, 60, 28], [330, 790, 26]],
  },
  feria: {
    n: 'La Feria de noche', t: 'Entran por las dos puertas a la vez.', nivel: 'Difícil', musica: 'tablao', vida: 1, v: 1,
    vias: [
      [[-50, 190], [110, 190], [250, 240], [290, 370], [190, 470], [110, 580], [190, 690], [360, 700], [530, 690], [610, 780], [520, 880], [380, 900], [240, 900]],
      [[770, 190], [610, 190], [470, 240], [430, 370], [530, 470], [610, 580], [530, 690], [360, 700], [190, 690], [110, 780], [130, 870], [240, 900]],
    ],
    arbol: [175, 930], estorbo: [[360, 60, 62], [200, 50, 62], [520, 50, 62], [60, 60, 62], [660, 60, 62], [360, 560, 60], [50, 390, 36], [670, 390, 36], [360, 800, 44], [690, 930, 40]],
  },
}
