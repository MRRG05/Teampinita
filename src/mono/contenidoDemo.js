// Nombres y tarjetas de mentira para probar el tablero. Los del grupo no van en el código (el repositorio es público): los trae la base de datos.
// c: por casilla { d: dibujo, n: nombre corto, t: nombre entero, f: frase }. mazos: { e: efecto, n: cuánto, c: casilla, t: lo que se lee }.
const calle = (d, n) => ({ d, n, t: n, f: '' })
export default {
  c: {
    0: { d: 'salida', n: 'Salida', t: 'La comida de Navidad', f: 'Cada vez que pasas, cobras.' }, 6: { d: 'fuera', n: 'Fuera', t: 'Fuera del grupo', f: 'Si caes aquí al pasar, estás solo de visita.' },
    18: { d: 'bote', n: 'El bote', t: 'El bote de la cena', f: 'Quien cae aquí se lo lleva entero.' }, 24: { d: 'echado', n: 'Echado', t: 'Te echan del grupo', f: 'Derecho a la calle.' },
    2: { d: 'sorpresa', n: 'Sorpresa', t: 'Sorpresa', f: 'Se abre un regalo.' }, 8: { d: 'mensaje', n: 'Mensaje', t: 'Mensaje del grupo', f: 'Alguien ha escrito.' }, 4: { d: 'cena', n: 'La cena', t: 'Te toca pagar la cena', f: 'Va todo al bote.' }, 34: { d: 'cuesta', n: 'Cuesta', t: 'La cuesta de enero', f: 'Va todo al bote.' },
    13: { d: 'sorpresa', n: 'Sorpresa', t: 'Sorpresa', f: 'Se abre un regalo.' }, 26: { d: 'sorpresa', n: 'Sorpresa', t: 'Sorpresa', f: 'Se abre un regalo.' }, 20: { d: 'mensaje', n: 'Mensaje', t: 'Mensaje del grupo', f: 'Alguien ha escrito.' }, 32: { d: 'mensaje', n: 'Mensaje', t: 'Mensaje del grupo', f: 'Alguien ha escrito.' },
    1: calle('castillo', 'El castillo'), 3: calle('fuente', 'La fuente'), 5: calle('torre', 'La torre'), 7: calle('playa', 'La playa'), 9: calle('montes', 'El monte'), 10: calle('vaca', 'El prado'), 11: calle('metro', 'El metro'),
    12: calle('megafono', 'La plaza'), 14: calle('croissant', 'El horno'), 15: calle('pizarra', 'La escuela'), 16: calle('libros', 'La librería'), 17: calle('sello', 'La oficina'), 19: calle('portatil', 'El taller'), 21: calle('cercanias', 'El tren'),
    22: calle('cuartel', 'El cuartel'), 23: calle('bomberos', 'El parque'), 25: calle('avion', 'La pista'), 27: calle('pinos', 'Los pinos'), 28: calle('barca', 'El puerto'), 29: calle('farolillo', 'La feria'), 30: calle('ave', 'El rápido'),
    31: calle('botica', 'La botica'), 33: calle('ciguena', 'El nido'), 35: calle('jeringa', 'La clínica'),
  },
  casas: {},
  barrios: { A: 'Marrón', B: 'Celeste', C: 'Rosa', D: 'Naranja', E: 'Rojo', F: 'Amarillo', G: 'Azul', T: 'Trenes' },
  echado: 'Te han echado del grupo.',
  mazos: {
    sorpresa: [{ e: 'din', n: 100, t: 'Te toca la pedrea.' }, { e: 'vacuna', t: 'Una vacuna: el próximo alquiler no lo pagas.' }, { e: 'pase', t: 'Un pase para volver al grupo. Guárdalo.' }, { e: 'din', n: -50, t: 'Se te rompe una bola del árbol. Pagas 50.' }, { e: 'ir', c: 0, t: 'Vas derecho a la Salida.' }, { e: 'rico', n: 80, t: 'Quien más tiene te da 80.' }, { e: 'casitas', n: 25, t: 'Arreglas tejados: 25 por casita.' }, { e: 'casita', n: 60, t: 'Una casita gratis, o 60 si no te cabe.' }],
    mensaje: [{ e: 'todos', n: 10, t: 'Cada uno te da 10.' }, { e: 'todos', n: -10, t: 'Invitas a churros: 10 a cada uno.' }, { e: 'fuera', t: 'Un audio de nueve minutos. A la calle.' }, { e: 'atras', n: 3, t: 'Retrocedes 3 casillas.' }, { e: 'calles', n: 20, t: 'Cobras 20 por cada calle.' }, { e: 'malo', t: 'El malo se planta en tu mejor calle.' }, { e: 'tirada', t: 'Una tirada extra.' }],
  },
}
