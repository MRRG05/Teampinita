// Contenido de muestra. Las zonas de verdad y lo que se dice de cada persona no van en el repositorio (es público).
// Zona: n nombre, a artículo (si lo lleva), t recurso que da, v puntos por turno, d dibujo, x/y sitio en el mapa (360 de ancho por 420 de alto), de equipo que empieza con ella.
export default {
  titulo: 'La conquista',
  equipos: ['Niñas', 'Niños'],
  zonas: [
    { n: 'Casa de ellas', a: 'la', base: 0, d: 'base', x: 184, y: 46 },
    { n: 'Hamburguesería', a: 'la', t: 'comida', v: 1, d: 'burger', x: 62, y: 62, de: 0 },
    { n: 'Gimnasio', a: 'el', t: 'energia', v: 1, d: 'gym', x: 302, y: 58, de: 0 },
    { n: 'Pub', a: 'el', t: 'alcohol', v: 1, d: 'pub', x: 62, y: 166 },
    { n: 'Metro', a: 'el', t: 'transporte', v: 2, d: 'metro', x: 186, y: 152 },
    { n: 'Ferretería', a: 'la', t: 'material', v: 1, d: 'tienda', x: 300, y: 158 },
    { n: 'Polígono', a: 'el', t: 'material', v: 1, d: 'nave', x: 60, y: 262 },
    { n: 'Estación', a: 'la', t: 'transporte', v: 2, d: 'tren', x: 174, y: 268 },
    { n: 'Terraza', a: 'la', t: 'alcohol', v: 1, d: 'terraza', x: 298, y: 254 },
    { n: 'Parque', a: 'el', t: 'energia', v: 1, d: 'parque', x: 58, y: 362, de: 1 },
    { n: 'Bar de tapas', a: 'el', t: 'comida', v: 1, d: 'tapas', x: 298, y: 358, de: 1 },
    { n: 'Casa de ellos', a: 'la', base: 1, d: 'base', x: 176, y: 374 },
  ],
  // eq 0 niñas, 1 niños. Los equipos y las parejas de ventajas los tiene que confirmar Miguel
  gente: [
    ['Paula', 0, 'carga'], ['Andrea Zapico', 0, 'escudo'], ['Camille', 0, 'repite'], ['Carmen', 0, 'desempate'], ['Esther', 0, 'salta'], ['Claudia', 0, 'cosecha'], ['Mabel', 0, 'cura'], ['Cristi', 0, 'minimo'],
    ['Mario', 1, 'carga'], ['Antonio', 1, 'escudo'], ['Michel', 1, 'repite'], ['Alvarito', 1, 'desempate'], ['Pablo', 1, 'salta'], ['Miguel', 1, 'cosecha'],
  ],
  motes: {},
}
