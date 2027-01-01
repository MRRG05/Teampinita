// Cuentas sobre lo que devuelve get_board (días revelados, el más reciente primero)

// Puesto con empates: mismo total, mismo número
export const withPlace = (list) => list.map((r) => ({ ...r, place: 1 + list.filter((x) => x.total > r.total).length }))
export const dayPodium = (day) => withPlace((day?.results || []).filter((r) => r.total > 0)).slice(0, 5)
export const leaguePodium = (b) => withPlace(b.ranking.filter((r) => r.total > 0)).slice(0, 5)
// Quién está en el podio y en qué puesto, para saber si ha cambiado
export const podiumSig = (pod) => pod.map((p) => `${p.place}:${p.name}`).sort().join('|')

const orden = (x, y) => y.total - x.total || y.wins - x.wins || x.name.localeCompare(y.name, 'es')

// Comodines que se sumaron en la gala de un día
export const comodinesDe = (b, day) => (b?.comodines || []).filter((x) => x.gala === day?.day)
// Cómo estaba la clasificación antes de sumar una jornada (list: la de después, ya ordenada; extra: los comodines que entraron con ella)
export function previa(list, day, extra = []) {
  const gain = Object.fromEntries((day.results || []).map((r) => [r.name, r]))
  return list.map((p) => { const r = gain[p.name]; return { ...p, total: p.total - (r?.total || 0) - extra.reduce((a, x) => a + (x.name === p.name ? x.points : 0), 0), wins: p.wins - ((r?.played && r.rank === 1 ? 1 : 0) + (r?.played2 && r.rank2 === 1 ? 1 : 0)) } })
    .sort(orden)
}
// De qué puesto a cuál lleva a alguien lo que ha ganado con sus comodines (los de los demás se quedan como están)
export function efecto(list, name, pts) {
  const sin = list.map((p) => (p.name === name ? { ...p, total: p.total - pts } : p)).sort(orden), en = (l) => l.findIndex((p) => p.name === name) + 1
  return { de: en(sin), a: en(list) }
}
// Cuántos puestos ha subido (+) o bajado (−) cada uno con la última jornada. Vacío el primer día.
export function moves(b) {
  if (b.days.length < 2) return {}
  const pos = Object.fromEntries(previa(b.ranking, b.days[0], comodinesDe(b, b.days[0])).map((p, i) => [p.name, i]))
  return Object.fromEntries(b.ranking.map((p, i) => [p.name, pos[p.name] - i]))
}
export const listNames = (a) => (a.length > 1 ? `${a.slice(0, -1).join(', ')} y ${a[a.length - 1]}` : a[0] || '')
