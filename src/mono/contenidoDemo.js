// Nombres y tarjetas de mentira para probar el tablero. Los del grupo no van en el código (el repositorio es público): los trae la base de datos.
// c: por casilla { d: dibujo, n: nombre corto, t: nombre entero, f: frase }. mazos: 16 tarjetas cada uno, { e: efecto, …, t: lo que se lee }.
const S = { d: 'sorpresa', n: 'Sorpresa', t: 'Sorpresa', f: 'Se abre un regalo.' }, M = { d: 'mensaje', n: 'Mensaje', t: 'Mensaje del grupo', f: 'Alguien ha escrito.' }
const c = Object.fromEntries([['castillo', 'El castillo'], 0, ['fuente', 'La fuente'], 0, ['metro', 'El metro'], ['torre', 'La torre'], 0, ['vaca', 'El prado'], ['montes', 'El monte'], 0, ['playa', 'La playa'], ['luces', 'Las luces'], ['pinos', 'Los pinos'], ['bloques', 'El barrio'], ['cercanias', 'El tren'], ['megafono', 'La plaza'], 0, ['croissant', 'El horno'], ['pizarra', 'La escuela'], 0, ['libros', 'La librería'], 0, ['sello', 'La oficina'], ['portatil', 'El taller'], ['ave', 'El rápido'], ['cuartel', 'El cuartel'], ['bomberos', 'El parque'], ['wifi', 'El wifi'], ['avion', 'La pista'], 0, ['botica', 'La botica'], ['ciguena', 'El nido'], 0, ['jeringa', 'La clínica'], ['bus', 'El autobús'], 0, ['farolillo', 'La feria'], 0, ['barca', 'El puerto']]
  .map((x, i) => [i + 1, x && { d: x[0], n: x[1], t: x[1], f: '' }]))
export default {
  c: {
    ...c, 2: M, 17: M, 33: M, 7: S, 22: S, 36: S,
    0: { d: 'salida', n: 'Salida', t: 'La salida', f: 'Cada vez que pasas, cobras.' }, 10: { d: 'fuera', n: 'Fuera', t: 'Fuera del grupo', f: 'Si caes aquí al pasar, estás solo de visita.' }, 20: { d: 'brasero', n: 'Descanso', t: 'El descanso', f: 'Aquí no pasa nada.' }, 30: { d: 'echado', n: '¡Fuera!', t: 'Te echan del grupo', f: 'Sin pasar por la Salida.' },
    4: { d: 'cena', n: 'La cena', t: 'Te toca pagar la cena', f: 'Otra vez.' }, 38: { d: 'cuesta', n: 'Enero', t: 'La cuesta de enero', f: 'Se ha adelantado.' },
  },
  barrios: { A: 'Marrón', B: 'Celeste', C: 'Rosa', D: 'Naranja', E: 'Rojo', F: 'Amarillo', G: 'Verde', H: 'Azul', T: 'Transportes', U: 'Servicios' },
  carcel: 'Te han echado del grupo.',
  mazos: {
    sorpresa: [['ir', { c: 39 }, 'Vas al puerto.'], ['ir', { c: 0 }, 'Vas a la Salida.'], ['ir', { c: 24 }, 'Vas al taller.'], ['ir', { c: 11 }, 'Vas a la playa.'], ['ir', { c: 5 }, 'Vas al metro.'], ['cerca', { b: 'T' }, 'Al transporte más cercano, por el doble.'], ['cerca', { b: 'T' }, 'Al transporte más cercano, por el doble.'], ['cerca', { b: 'U' }, 'Al servicio más cercano, por diez veces los dados.'], ['din', { n: 50 }, 'Cobras 50.'], ['pase', {}, 'Un pase para volver al grupo.'], ['atras', { n: 3 }, 'Retrocedes 3 casillas.'], ['carcel', {}, 'Te echan del grupo.'], ['obras', { n: 25, h: 100 }, 'Obras: 25 por casa y 100 por hotel.'], ['din', { n: -15 }, 'Multa de 15.'], ['todos', { n: -50 }, 'Pagas 50 a cada uno.'], ['din', { n: 150 }, 'Cobras 150.']].map(([e, x, t]) => ({ e, ...x, t })),
    mensaje: [['ir', { c: 0 }, 'Vas a la Salida.'], ['din', { n: 200 }, 'Cobras 200.'], ['din', { n: -50 }, 'Pagas 50.'], ['din', { n: 50 }, 'Cobras 50.'], ['pase', {}, 'Un pase para volver al grupo.'], ['carcel', {}, 'Te echan del grupo.'], ['din', { n: 100 }, 'Cobras 100.'], ['din', { n: 20 }, 'Cobras 20.'], ['todos', { n: 10 }, 'Cada uno te da 10.'], ['din', { n: 100 }, 'Cobras 100.'], ['din', { n: -100 }, 'Pagas 100.'], ['din', { n: -50 }, 'Pagas 50.'], ['din', { n: 25 }, 'Cobras 25.'], ['obras', { n: 40, h: 115 }, 'Goteras: 40 por casa y 115 por hotel.'], ['din', { n: 10 }, 'Cobras 10.'], ['din', { n: 100 }, 'Cobras 100.']].map(([e, x, t]) => ({ e, ...x, t })),
  },
}
