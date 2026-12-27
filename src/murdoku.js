// Murdokupiña: las reglas del juego, iguales para la app, el ensayo y el comprobador de casos (scripts/murdoku.mjs).
// Un caso es un plano de n x n con salas y muebles. Hay n personas y ninguna comparte fila ni columna.
// Quien se quedó a solas con la víctima es el malo disfrazado. Las posiciones son un número: fila * n + columna.

export const CHICAS = ['Andrea', 'Camille', 'Carmen', 'Claudia', 'Cristi', 'Esther', 'Mabel', 'Paula']
export const esChica = (p) => CHICAS.includes(p)
const oa = (p, o, a) => (esChica(p) ? a : o)

// Muebles: [con artículo, ¿se puede estar encima?, en plural]
export const COSAS = {
  silla: ['una silla', 1], sofa: ['un sofá', 1], alfombra: ['una alfombra', 1], cama: ['una cama', 1], charco: ['un charco', 1], camilla: ['una camilla', 1], banco: ['un banco', 1],
  mesa: ['una mesa', 0], planta: ['una planta', 0], arbol: ['un árbol de Navidad', 0], estante: ['una estantería', 0], tele: ['una tele', 0], caja: ['una caja', 0], nevera: ['una nevera', 0],
  mostrador: ['un mostrador', 0], camion: ['el camión', 0], manguera: ['una manguera', 0], maleta: ['una maleta', 0], incubadora: ['una incubadora', 0], pizarra: ['una pizarra', 0], ordenador: ['un ordenador', 0],
  pino: ['un pino', 0], fuente: ['la fuente', 0], barril: ['un barril', 0], farolillo: ['un farolillo', 0], ruleta: ['una ruleta', 0], traga: ['una tragaperras', 0], chimenea: ['la chimenea', 0], lona: ['el bulto de la lona', 0], sillon: ['el sillón', 1], jaula: ['una jaula', 0],
}
export const pisable = (k) => !k || !!COSAS[k][1]

// Prepara un caso para poder preguntarle cosas: qué hay en cada casilla, a qué sala pertenece y qué tiene al lado
export function plano(c) {
  const n = c.n, zona = c.salas.join('').split(''), cosa = Array(n * n).fill(null)
  for (const [k, x, y, w = 1] of c.cosas) for (let i = 0; i < w; i++) cosa[y * n + x + i] = k
  const vecinos = zona.map((z, i) => {
    const x = i % n, y = (i / n) | 0, v = []
    if (x > 0) v.push(i - 1)
    if (x < n - 1) v.push(i + 1)
    if (y > 0) v.push(i - n)
    if (y < n - 1) v.push(i + n)
    return v.filter((j) => zona[j] === z) // una pared separa: al otro lado no es «al lado»
  })
  return { n, zona, cosa, vecinos, libre: cosa.map(pisable), gente: c.gente.map((g) => g.p) }
}

const f = (i, n) => (i / n) | 0
// ¿Se cumple una pista? pos: { nombre: casilla } con todo el mundo colocado
export function cumple(m, pos, p, [t, a, b]) {
  const { n, zona, cosa, vecinos } = m, i = pos[p], z = zona[i], q = pos[a]
  const con = m.gente.filter((g) => g !== p && zona[pos[g]] === z)
  switch (t) {
    case 'en': return cosa[i] === a
    case 'junto': return vecinos[i].some((v) => cosa[v] === a)
    case 'lejos': return !vecinos[i].some((v) => cosa[v] === a)
    case 'zona': return z === a
    case 'fuera': return z !== a
    case 'fila': return f(i, n) === a
    case 'col': return i % n === a
    case 'arriba': return b ? f(q, n) - f(i, n) === b : f(i, n) < f(q, n)
    case 'abajo': return b ? f(i, n) - f(q, n) === b : f(i, n) > f(q, n)
    case 'izq': return b ? (q % n) - (i % n) === b : i % n < q % n
    case 'der': return b ? (i % n) - (q % n) === b : i % n > q % n
    case 'con': return con.includes(a)
    case 'solo': return con.length === 0
    case 'gente': return con.length + 1 === a
    case 'chicos': return con.length > 0 && !con.some(esChica)
    case 'chicas': return con.length > 0 && con.every(esChica)
    default: return false
  }
}
// La víctima está a solas con una única persona: el malo
export const aSolas = (m, pos, v) => { const con = m.gente.filter((g) => g !== v && m.zona[pos[g]] === m.zona[pos[v]]); return con.length === 1 ? con[0] : null }
export const sinChoques = (m, pos) => { const v = m.gente.map((g) => pos[g]); return new Set(v.map((i) => f(i, m.n))).size === m.n && new Set(v.map((i) => i % m.n)).size === m.n && v.every((i) => m.libre[i]) }
// Con todo el mundo colocado: quiénes tienen un testimonio que no cuadra
export const fallan = (c, m, pos) => c.gente.filter((g) => g.r.some((r) => !cumple(m, pos, g.p, r))).map((g) => g.p)

const ORD = ['primera', 'segunda', 'tercera', 'cuarta', 'quinta', 'sexta', 'séptima', 'octava', 'novena']
const veces = (b, uno, varios) => `${['', 'una', 'dos', 'tres', 'cuatro'][b]} ${b === 1 ? uno : varios}`
// La pista en palabras
export function dice(c, p, [t, a, b]) {
  const obj = COSAS[a]?.[0], de = (s) => (s.startsWith('el ') ? `del ${s.slice(3)}` : `de ${s}`)
  const sala = c.nombres[a]
  switch (t) {
    case 'en': return a === 'charco' ? 'Pisando un charco' : /silla|sofa|sillon|banco/.test(a) ? `${oa(p, 'Sentado', 'Sentada')} en ${obj}` : /cama|camilla/.test(a) ? `${oa(p, 'Tumbado', 'Tumbada')} en ${obj}` : `Encima ${de(obj)}`
    case 'junto': return `Al lado ${de(obj)}`
    case 'lejos': return `Sin tener al lado ${/^un/.test(obj) ? obj.replace(/^un[a]? /, (s) => (s === 'una ' ? 'ninguna ' : 'ningún ')) : obj}`
    case 'zona': return `En ${sala}`
    case 'fuera': return `No estaba en ${sala}`
    case 'fila': return a === 0 ? 'En la fila de arriba del todo' : a === c.n - 1 ? 'En la fila de abajo del todo' : `En la ${ORD[a]} fila`
    case 'col': return a === 0 ? 'En la columna de la izquierda del todo' : a === c.n - 1 ? 'En la columna de la derecha del todo' : `En la ${ORD[a]} columna`
    case 'arriba': return b ? `Justo ${veces(b, 'fila', 'filas')} más arriba que ${a}` : `Más arriba que ${a}`
    case 'abajo': return b ? `Justo ${veces(b, 'fila', 'filas')} más abajo que ${a}` : `Más abajo que ${a}`
    case 'izq': return b ? `Justo ${veces(b, 'columna', 'columnas')} a la izquierda de ${a}` : `Más a la izquierda que ${a}`
    case 'der': return b ? `Justo ${veces(b, 'columna', 'columnas')} a la derecha de ${a}` : `Más a la derecha que ${a}`
    case 'con': return `En la misma sala que ${a}`
    case 'solo': return `${oa(p, 'Solo', 'Sola')} en su sala`
    case 'gente': return `En una sala con ${a} personas contando a ${p}`
    case 'chicos': return 'Los demás de su sala eran todos chicos'
    case 'chicas': return 'Las demás de su sala eran todas chicas'
    default: return ''
  }
}
export const testimonio = (c, g) => {
  const [x, ...resto] = g.r.map((r) => dice(c, g.p, r))
  return [x, ...resto.map((s) => (/^[A-ZÁÉÍÓÚÑ]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s))].join(' y ')
}
