// Ranking de cada juego ya cerrado (get_marcas): la mejor marca de cada uno, entre la liga y lo que juegue después en el Salón.
export const deJuego = (marcas, day, slot) => (marcas || []).filter((m) => m.day === day && m.slot === slot)
export const num = (n) => n.toLocaleString('es-ES')

// Dónde estoy en un juego, a quién tengo por delante y cuánto me falta para alcanzarle
export function puesto(marcas, day, slot, id) {
  const l = deJuego(marcas, day, slot), yo = l.find((m) => m.id === id)
  if (!yo) return null
  const antes = l.filter((m) => m.score > yo.score).pop()
  return { ...yo, empate: l.some((m) => m.id !== id && m.score === yo.score), antes, falta: antes ? antes.score - yo.score : 0 }
}
