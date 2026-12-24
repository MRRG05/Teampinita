// Contenido de muestra. Las zonas de verdad y lo que se dice de cada persona no van en el repositorio (es público).
// Zona: n nombre, a artículo (si lo lleva), t recurso que da, v puntos por turno, d estampa (scripts/tablero/zonas.js), x/y centro en el mapa (400×700), de equipo que empieza con ella.
// Al cambiar sitios o estampas hay que volver a pintar la maqueta: node scripts/tablero/pinta.mjs
const Z = (n, a, d, t, v, x, y, de) => ({ n, a, d, t, v, x, y, ...(de == null ? {} : { de }) })
export default {
  titulo: ['La conquista', 'de la ciudad'], lugar: 'la ciudad',
  zonas: [
    { n: 'Casa de ellas', a: 'la', base: 0, d: 'casa0', x: 200, y: 52 },
    Z('Hamburguesería', 'la', 'burger', 'comida', 1, 64, 48, 0), Z('Gimnasio', 'el', 'gym', 'energia', 2, 337, 50, 0),
    Z('Pizzería', 'la', 'pizza', 'comida', 1, 50, 150, 0), Z('Pub', 'el', 'pub', 'alcohol', 1, 151, 156), Z('Autobuses', 'los', 'bus', 'transporte', 1, 252, 152), Z('Skatepark', 'el', 'skate', 'energia', 1, 352, 153, 0),
    Z('Discoteca', 'la', 'disco', 'alcohol', 1, 49, 251), Z('Centro comercial', 'el', 'super', 'comida', 2, 149, 256), Z('Metro', 'el', 'metro', 'transporte', 2, 252, 252), Z('Lago', 'el', 'lago', 'energia', 1, 351, 254),
    Z('Gasolinera', 'la', 'gasolinera', 'transporte', 1, 50, 351), Z('Azotea', 'la', 'hotel', 'alcohol', 1, 150, 354), Z('Cervecera', 'la', 'nave', 'alcohol', 1, 250, 346), Z('Taller', 'el', 'taller', 'transporte', 1, 350, 349),
    Z('Colegio', 'el', 'cole', 'energia', 1, 49, 446), Z('Estación', 'la', 'tren', 'transporte', 2, 148, 448), Z('Mercadillo', 'el', 'mercadillo', 'comida', 2, 251, 444), Z('Karaoke', 'el', 'karaoke', 'alcohol', 1, 351, 449),
    Z('Parque', 'el', 'parque', 'energia', 1, 48, 547, 1), Z('Aeropuerto', 'el', 'aeropuerto', 'transporte', 1, 148, 548), Z('Terraza', 'la', 'terraza', 'alcohol', 1, 249, 544), Z('Heladería', 'la', 'helado', 'comida', 1, 350, 550, 1),
    Z('Estadio', 'el', 'estadio', 'energia', 2, 63, 650, 1), Z('Bar de tapas', 'el', 'tapas', 'comida', 1, 336, 652, 1),
    { n: 'Casa de ellos', a: 'la', base: 1, d: 'casa1', x: 200, y: 648 },
  ],
  // eq 0 niñas, 1 niños. Los equipos y las parejas de ventajas los tiene que confirmar Miguel
  gente: [
    ['Paula', 0, 'carga'], ['Andrea Zapico', 0, 'escudo'], ['Camille', 0, 'repite'], ['Carmen', 0, 'desempate'], ['Esther', 0, 'salta'], ['Claudia', 0, 'cosecha'], ['Mabel', 0, 'cura'], ['Cristi', 0, 'minimo'],
    ['Mario', 1, 'carga'], ['Antonio', 1, 'escudo'], ['Michel', 1, 'repite'], ['Alvarito', 1, 'desempate'], ['Pablo', 1, 'salta'], ['Miguel', 1, 'cosecha'],
  ],
  motes: {},
}
