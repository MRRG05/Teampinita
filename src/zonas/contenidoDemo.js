// Contenido de muestra. Las zonas de verdad y lo que se dice de cada persona no van en el repositorio (es público).
// Zona: n nombre, a artículo (si lo lleva), d estampa (scripts/tablero/zonas.js), t recurso que da, di distrito, v puntos por turno (2 = VIP), x/y centro en el mapa.
// El mapa es igual al darle la vuelta, y cada base tiene al lado los cuatro recursos. Si se cambia, volver a simular.
// Al cambiar sitios o estampas hay que volver a pintar la maqueta: node scripts/tablero/pinta.mjs
const Z = (n, a, d, t, di, v, x, y) => ({ n, a, d, t, di, v, x, y })
export default {
  titulo: ['La conquista', 'de la ciudad'], lugar: 'la ciudad',
  distritos: [{ n: 'Restaurantes', a: 'los', c: '#a8501c' }, { n: 'Ciudad', a: 'la', c: '#0f6b78' }, { n: 'Deporte', a: 'el', c: '#3d7424' }, { n: 'Alcohol', a: 'el', c: '#6b3fa0' }],
  zonas: [ // cada distrito es una fila y da un solo recurso
    { n: 'Pastelería', a: 'la', base: 0, d: 'pasteleria', x: 50, y: 200 },
    Z('Trattoria', 'la', 'trattoria', 'comida', 0, 1, 148, 52), Z('Casco antiguo', 'el', 'iglesia', 'transporte', 1, 1, 173, 150), Z('Pádel', 'el', 'padel', 'energia', 2, 1, 165, 250), Z('Café con libros', 'el', 'libros', 'alcohol', 3, 1, 153, 349),
    Z('Kebab', 'el', 'kebab', 'comida', 0, 1, 306, 50), Z('Metro', 'el', 'estacion', 'transporte', 1, 2, 314, 151), Z('Campus', 'el', 'campus', 'energia', 2, 2, 306, 249), Z('Cervecería', 'la', 'cerveceria', 'alcohol', 3, 1, 314, 350),
    Z('Pizzería', 'la', 'pizzalarga', 'comida', 0, 1, 467, 51), Z('Barrio nuevo', 'el', 'torre', 'transporte', 1, 1, 455, 150), Z('Gimnasio', 'el', 'fitness', 'energia', 2, 1, 447, 250), Z('Bar de carretera', 'el', 'motero', 'alcohol', 3, 1, 472, 348),
    { n: 'Taberna', a: 'la', base: 1, d: 'taberna', x: 570, y: 200 },
  ],
  // eq 0 niñas, 1 niños. Las parejas de ventajas, en PODER (reglas.js)
  gente: [
    ['Paula', 0, 'carga'], ['Andrea Zapico', 0, 'escudo'], ['Camille', 0, 'repite'], ['Carmen', 0, 'desempate'], ['Esther', 0, 'salta'], ['Claudia', 0, 'cosecha'], ['Mabel', 0, 'cura'], ['Cristi', 0, 'minimo'],
    ['Mario', 1, 'carga'], ['Antonio', 1, 'escudo'], ['Michel', 1, 'repite'], ['Alvarito', 1, 'desempate'], ['Pablo', 1, 'salta'], ['Miguel', 1, 'cosecha'],
  ],
  motes: {},
}
