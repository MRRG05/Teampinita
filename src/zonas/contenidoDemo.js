// Contenido de muestra. Las zonas de verdad y lo que se dice de cada persona no van en el repositorio (es público).
// Zona: n nombre, a artículo (si lo lleva), d estampa (scripts/tablero/zonas.js), t recurso que da, di distrito, v puntos por turno (2 = VIP), x/y centro en el mapa.
// El mapa es igual al darle la vuelta, y cada base tiene al lado los cuatro recursos. Si se cambia, volver a simular.
// Al cambiar sitios o estampas hay que volver a pintar la maqueta: node scripts/tablero/pinta.mjs
const Z = (n, a, d, t, di, v, x, y) => ({ n, a, d, t, di, v, x, y })
export default {
  titulo: ['La conquista', 'de la ciudad'], lugar: 'la ciudad',
  distritos: [{ n: 'Restaurantes', a: 'los', c: '#a8501c' }, { n: 'Ciudad', a: 'la', c: '#0f6b78' }, { n: 'Deporte', a: 'el', c: '#3d7424' }, { n: 'Alcohol', a: 'el', c: '#6b3fa0' }],
  zonas: [ // cada distrito es una columna y da un solo recurso
    { n: 'Pastelería', a: 'la', base: 0, d: 'pasteleria', x: 200, y: 46 },
    Z('Trattoria', 'la', 'trattoria', 'comida', 0, 1, 52, 134), Z('Casco antiguo', 'el', 'iglesia', 'transporte', 1, 1, 150, 156), Z('Pádel', 'el', 'padel', 'energia', 2, 1, 250, 149), Z('Café con libros', 'el', 'libros', 'alcohol', 3, 1, 349, 138),
    Z('Kebab', 'el', 'kebab', 'comida', 0, 1, 50, 276), Z('Metro', 'el', 'estacion', 'transporte', 1, 2, 151, 284), Z('Campus', 'el', 'campus', 'energia', 2, 2, 249, 276), Z('Cervecería', 'la', 'cerveceria', 'alcohol', 3, 1, 350, 284),
    Z('Pizzería', 'la', 'pizzalarga', 'comida', 0, 1, 51, 422), Z('Barrio nuevo', 'el', 'torre', 'transporte', 1, 1, 150, 411), Z('Gimnasio', 'el', 'fitness', 'energia', 2, 1, 250, 404), Z('Bar de carretera', 'el', 'motero', 'alcohol', 3, 1, 348, 426),
    { n: 'Taberna', a: 'la', base: 1, d: 'taberna', x: 200, y: 514 },
  ],
  // eq 0 niñas, 1 niños. Las parejas de ventajas, en PODER (reglas.js)
  gente: [
    ['Paula', 0, 'carga'], ['Andrea Zapico', 0, 'escudo'], ['Camille', 0, 'repite'], ['Carmen', 0, 'desempate'], ['Esther', 0, 'salta'], ['Claudia', 0, 'cosecha'], ['Mabel', 0, 'cura'], ['Cristi', 0, 'minimo'],
    ['Mario', 1, 'carga'], ['Antonio', 1, 'escudo'], ['Michel', 1, 'repite'], ['Alvarito', 1, 'desempate'], ['Pablo', 1, 'salta'], ['Miguel', 1, 'cosecha'],
  ],
  motes: {},
}
