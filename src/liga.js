// Cuentas sobre lo que devuelve get_board (días revelados, el más reciente primero)

// Puesto con empates: mismo total, mismo número
export const withPlace = (list) => list.map((r) => ({ ...r, place: 1 + list.filter((x) => x.total > r.total).length }))
export const dayPodium = (day) => withPlace((day?.results || []).filter((r) => r.total > 0)).slice(0, 5)
export const leaguePodium = (b) => withPlace(b.ranking.filter((r) => r.total > 0)).slice(0, 5)
// Quién está en el podio y en qué puesto, para saber si ha cambiado
export const podiumSig = (pod) => pod.map((p) => `${p.place}:${p.name}`).sort().join('|')

// Cuántos puestos ha subido (+) o bajado (−) cada uno con la última jornada. Vacío el primer día.
export function moves(b) {
  const last = b.days[0]
  if (!last || b.days.length < 2) return {}
  const gain = Object.fromEntries((last.results || []).map((r) => [r.name, r]))
  const before = b.ranking.map((p) => { const r = gain[p.name]; return { name: p.name, total: p.total - (r?.total || 0), wins: p.wins - ((r?.played && r.rank === 1 ? 1 : 0) + (r?.played2 && r.rank2 === 1 ? 1 : 0)) } })
    .sort((x, y) => y.total - x.total || y.wins - x.wins || x.name.localeCompare(y.name, 'es'))
  const pos = Object.fromEntries(before.map((p, i) => [p.name, i]))
  return Object.fromEntries(b.ranking.map((p, i) => [p.name, pos[p.name] - i]))
}
export const listNames = (a) => (a.length > 1 ? `${a.slice(0, -1).join(', ')} y ${a[a.length - 1]}` : a[0] || '')
