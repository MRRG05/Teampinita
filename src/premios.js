// Premios Team Piñita 2026: las 25 preguntas acordadas con Miguel (30-dic). Lo que pide cada una lo repite tp_premios_forma (supabase/180_premios.sql): si se cambia, en los dos sitios.
// voto: se elige a alguien del grupo tocando su cara. ops: se elige una opción. t: los textos, cada uno [etiqueta, ejemplo, largo].
// Los ejemplos ayudan a saber qué poner, sin dar ideas que se copien.
const L = 'largo'
const POR = [['¿Por qué?', 'Cuéntalo en una frase', L]]
export const BLOQUES = [
  { name: 'Votaciones', icon: '🗳️', sub: 'Elige a alguien del grupo y di por qué', q: [
    { q: 'El que nos vendería por dinero', voto: true, t: POR },
    { q: 'El más sabio, o el que se lo cree', voto: true, t: POR },
    { q: 'El más picado cuando pierde', voto: true, t: POR },
    { q: 'El que sobreviviría a un apocalipsis', voto: true, t: POR },
    { q: 'El primero en caer en ese apocalipsis', voto: true, t: POR },
    { q: 'El que acabaría siendo jefe de una multinacional', voto: true, t: POR },
    { q: 'Con quién harías equipo para cualquier cosa', voto: true, t: POR },
    { q: 'A quién querrías siempre de rival', voto: true, t: POR },
  ] },
  { name: 'Sobre ti', icon: '🍍', q: [
    { q: 'Tu frase más repetida', t: [['', 'Tal y como la dices', L]] },
    { q: '¿Qué dices o haces cuando ganas? ¿Y cuando pierdes?', t: [['Cuando gano', '', L], ['Cuando pierdo', '', L]] },
    { q: 'Tu look de siempre, y lo que nunca te quitas o siempre llevas encima', t: [['Mi look de siempre', 'Pelo, ropa, colores…', L], ['Lo que nunca me quito o siempre llevo', '']] },
    { q: 'Tu canción para entrar a los sitios', t: [['', 'Canción y artista']] },
    { q: '¿Qué te deja KO?', sub: 'Sueño, hambre, calor, madrugar…', t: [['', '', L]] },
    { q: '¿Qué te recarga las pilas?', sub: 'Una comida, una bebida o un plan', t: [['', '', L]] },
    { q: 'Tu talento oculto', t: [['', '', L]] },
  ] },
  { name: 'Gustos', icon: '🎮', q: [
    { q: 'Tus 3 videojuegos favoritos', t: [['1', ''], ['2', ''], ['3', '']] },
    { q: 'Tus 3 series, pelis o animes favoritos', t: [['1', ''], ['2', ''], ['3', '']] },
    { q: 'Tu personaje de ficción favorito, y qué haría si apareciera en tu ciudad', t: [['Mi personaje', ''], ['Qué haría en mi ciudad', '', L]] },
    { q: 'Si tuvieras un superpoder, ¿sobre qué mandarías?', ops: [['🔥', 'Fuego'], ['💧', 'Agua'], ['🌿', 'Naturaleza'], ['⚡', 'Electricidad'], ['❄️', 'Hielo'], ['⛰️', 'Tierra'], ['🌪️', 'Viento'], ['⚙️', 'Metal'], ['🌑', 'Oscuridad'], ['☀️', 'Luz'], ['🧠', 'La mente'], ['⏳', 'El tiempo']] },
  ] },
  { name: 'Tu ciudad', icon: '🏙️', q: [
    { q: '¿En qué ciudad vives y a qué sitio nos llevarías sí o sí?', t: [['Mi ciudad', ''], ['El sitio al que os llevaría', '', L]] },
    { q: 'El personaje mítico de tu barrio', t: [['', 'Quién es y por qué lo conoce todo el mundo', L]] },
    { q: 'Si para entrar en tu casa hubiera que pasar una prueba, ¿cuál sería?', t: [['', '', L]] },
  ] },
  { name: 'El grupo', icon: '🎄', q: [
    { q: '¿Cómo conociste al grupo, o cuál es tu primer recuerdo con ellos?', t: [['', '', L]] },
    { q: 'El viaje que no se olvida, y el que está pendiente', t: [['El que no se olvida', '', L], ['El que está pendiente', '', L]] },
    { q: 'La mejor anécdota del año y la broma interna que nunca muere', t: [['La mejor anécdota del año', '', L], ['La broma interna que nunca muere', '', L]] },
  ] },
]
export const PREGUNTAS = BLOQUES.flatMap((b, i) => b.q.map((x, j) => ({ ...x, b: i, bi: j }))).map((x, i) => ({ ...x, n: i + 1 }))
export const TOTAL = PREGUNTAS.length
export const LARGO = 500 // lo mismo que recorta el servidor
// Marco y título que se llevan al entregar. No se venden: en la tienda solo los ve quien ya los tiene
export const PREMIO = { marco: 'marco-gala', titulo: 't-jurado' }

export const entera = (p, r) => !!r && (!p.voto || r.a != null) && (!p.ops || r.o != null) && (p.t || []).every((_, i) => (r.t?.[i] || '').trim())

// Lo que se está escribiendo se guarda en el móvil hasta que llega al servidor
const clave = (id) => `tp_premios_${id}`
export const borrador = (id) => { try { return JSON.parse(localStorage.getItem(clave(id))) || {} } catch { return {} } }
export const guardaBorrador = (id, b) => { try { if (Object.keys(b).length) localStorage.setItem(clave(id), JSON.stringify(b)); else localStorage.removeItem(clave(id)) } catch { /* sin almacenamiento */ } }

// Una respuesta en texto, para leerla o copiarla desde Admin
export function enTexto(p, r, nombre) {
  if (!r) return '(sin contestar)'
  const s = []
  if (p.voto) s.push(nombre(r.a))
  if (p.ops) s.push(p.ops[r.o]?.[1] || '¿?')
  const t = (p.t || []).map(([et], i) => (et && !p.voto ? `${et}: ${r.t?.[i] || ''}` : r.t?.[i] || ''))
  return [...s, ...(t.length ? [t.join(' / ')] : [])].join(': ')
}
