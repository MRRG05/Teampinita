// Contenido de muestra. Las zonas de verdad y lo que se dice de cada persona no van en el repositorio (es público).
// Zona: n nombre, a artículo (si lo lleva), d estampa (scripts/tablero/zonas.js), t recurso que da, di distrito, v puntos por turno (2 = VIP), x/y centro en el mapa.
// El mapa es igual al darle la vuelta, y cada base tiene al lado los cuatro recursos. Si se cambia, volver a simular.
// Al cambiar sitios o estampas hay que volver a pintar la maqueta: node scripts/tablero/pinta.mjs
const Z = (n, a, d, t, di, v, x, y) => ({ n, a, d, t, di, v, x, y })
export default {
  titulo: ['La conquista', 'de la ciudad'], lugar: 'la ciudad',
  distritos: [{ n: 'Hostelería', a: 'la', c: '#a8501c' }, { n: 'Ocio y deporte', a: 'el', c: '#6b3fa0' }, { n: 'Comercio y metro', a: 'el', c: '#0f6b78' }, { n: 'Parques', a: 'los', c: '#3d7424' }],
  zonas: [
    { n: 'Casa de ellas', a: 'la', base: 0, d: 'casa0', x: 200, y: 46 },
    Z('Pizzería', 'la', 'pizza', 'comida', 0, 1, 52, 134), Z('Cervecera', 'la', 'nave', 'alcohol', 0, 1, 150, 156), Z('Gimnasio', 'el', 'gym', 'energia', 1, 1, 250, 149), Z('Karaoke', 'el', 'karaoke', 'transporte', 1, 1, 349, 138),
    Z('Bar de tapas', 'el', 'tapas', 'alcohol', 0, 1, 50, 276), Z('Metro', 'el', 'metro', 'transporte', 2, 2, 151, 284), Z('Estadio', 'el', 'estadio', 'energia', 1, 2, 249, 276), Z('Lago', 'el', 'lago', 'comida', 3, 1, 350, 284),
    Z('Centro comercial', 'el', 'super', 'transporte', 2, 1, 51, 422), Z('Mercadillo', 'el', 'mercadillo', 'energia', 2, 1, 150, 411), Z('Skatepark', 'el', 'skate', 'alcohol', 3, 1, 250, 404), Z('Parque', 'el', 'parque', 'comida', 3, 1, 348, 426),
    { n: 'Casa de ellos', a: 'la', base: 1, d: 'casa1', x: 200, y: 514 },
  ],
  // eq 0 niñas, 1 niños. Las parejas de ventajas, en PODER (reglas.js)
  gente: [
    ['Paula', 0, 'carga'], ['Andrea Zapico', 0, 'escudo'], ['Camille', 0, 'repite'], ['Carmen', 0, 'desempate'], ['Esther', 0, 'salta'], ['Claudia', 0, 'cosecha'], ['Mabel', 0, 'cura'], ['Cristi', 0, 'minimo'],
    ['Mario', 1, 'carga'], ['Antonio', 1, 'escudo'], ['Michel', 1, 'repite'], ['Alvarito', 1, 'desempate'], ['Pablo', 1, 'salta'], ['Miguel', 1, 'cosecha'],
  ],
  motes: {},
}
