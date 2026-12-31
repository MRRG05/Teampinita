// El 2048 clásico: solo las reglas, sin pantalla. Casillas del 0 al 15, por filas.
// Una partida: { g: su número (la hora a la que empezó), fichas: [{ id, v, p }], restos, puntos, sig: próximo id, gano, fin }
// restos: las fichas que se acaban de juntar. Solo sirven para dibujar cómo se deslizan; en la jugada siguiente ya no están.
const LINEAS = { // para cada dirección, las cuatro líneas empezando por la casilla contra la que se empuja
  izq: (l, i) => l * 4 + i, der: (l, i) => l * 4 + 3 - i, arr: (l, i) => i * 4 + l, aba: (l, i) => (3 - i) * 4 + l,
}
export const mayor = (e) => e.fichas.reduce((m, f) => Math.max(m, f.v), 0)

function nace(e, azar) {
  const libres = [...Array(16).keys()].filter((p) => !e.fichas.some((f) => f.p === p))
  const p = libres[Math.floor(azar() * libres.length)]
  return { ...e, sig: e.sig + 1, fichas: [...e.fichas, { id: e.sig, v: azar() < 0.9 ? 2 : 4, p, nueva: true }] }
}

export function nueva(azar = Math.random, g = Date.now()) {
  return nace(nace({ g, fichas: [], restos: [], puntos: 0, sig: 1, gano: false, fin: false }, azar), azar)
}

export function atascado(fichas) {
  if (fichas.length < 16) return false
  const v = []; fichas.forEach((f) => { v[f.p] = f.v })
  return v.every((x, p) => (p % 4 === 3 || v[p + 1] !== x) && (p > 11 || v[p + 4] !== x))
}

// Devuelve la partida después de empujar, o null si no se mueve nada. `suma` son los puntos de esa jugada
export function mover(e, dir, azar = Math.random) {
  const en = []; e.fichas.forEach((f) => { en[f.p] = f })
  const fichas = [], restos = []
  let sig = e.sig, suma = 0, movido = false
  for (let l = 0; l < 4; l++) {
    const fila = [0, 1, 2, 3].map((i) => en[LINEAS[dir](l, i)]).filter(Boolean)
    for (let i = 0, k = 0; i < fila.length; i++, k++) {
      const p = LINEAS[dir](l, k), a = fila[i], b = fila[i + 1]
      if (b?.v === a.v) { // cada ficha se junta una sola vez por jugada
        restos.push({ id: a.id, v: a.v, p }, { id: b.id, v: b.v, p })
        fichas.push({ id: sig++, v: a.v * 2, p, junta: true })
        suma += a.v * 2; movido = true; i++
      } else { fichas.push({ id: a.id, v: a.v, p }); if (a.p !== p) movido = true }
    }
  }
  if (!movido) return null
  const x = nace({ ...e, fichas, restos, sig, puntos: e.puntos + suma }, azar)
  return { ...x, suma, fin: atascado(x.fichas) }
}

// Lo guardado en el móvil, por si está a medias o estropeado
export function valida(e) {
  return !!e && Number.isSafeInteger(e.g) && Number.isSafeInteger(e.puntos) && Array.isArray(e.fichas) && e.fichas.length > 1 && e.fichas.length <= 16
    && new Set(e.fichas.map((f) => f.p)).size === e.fichas.length && e.fichas.every((f) => f.p >= 0 && f.p < 16 && f.v >= 2 && Number.isInteger(Math.log2(f.v)))
}
