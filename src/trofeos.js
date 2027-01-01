import { faceKey, honorees } from './caras'

// Trofeos: se ganan una vez y son para siempre (las medallas graciosas, en cambio, cambian de dueño cada noche).
// Salen de cuentas sobre datos que ya existen, no dan puntos de la liga y lo que depende de los resultados
// solo cuenta con la jornada cerrada (stats.days[].ok), para no destripar nada antes de la gala.
const s = (n, one, many) => `${n} ${n === 1 ? one : many}`
const H = 3600
export const TIERS = ['', 'bronce', 'plata', 'oro']
export const CATS = [['fiel', 'Constancia'], ['juego', 'Juegos'], ['trivial', 'Trivial y muro'], ['tuyo', 'El tuyo y el gran final'], ['secreto', 'Secretos']]

// goals: lo que hace falta para bronce, plata y oro (si solo hay uno, es de oro directamente). what(n): qué hay que hacer.
export const TROFEOS = [
  { id: 'racha', cat: 'fiel', icon: '🔥', name: 'Racha de turrón', goals: [3, 6, 11], what: (n) => `Juega ${n} días seguidos`, now: (v) => s(v, 'día seguido', 'días seguidos') },
  { id: 'pleno', cat: 'fiel', icon: '📋', name: 'Todo hecho, jefe', goals: [1, 5, 10], what: (n) => `Haz los juegos y el trivial completo ${n === 1 ? 'un día' : `${n} días`}`, now: (v) => s(v, 'día completo', 'días completos') },
  { id: 'estreno', cat: 'fiel', icon: '🍪', name: 'Recién horneado', goals: [1, 3, 6], what: (n) => `Empieza a jugar en el primer cuarto de hora ${n === 1 ? 'un día' : `${n} días`}`, now: (v) => s(v, 'estreno', 'estrenos') },
  { id: 'gallo', cat: 'fiel', icon: '🐓', name: 'Antes que el gallo', goals: [1, 3, 6], what: (n) => `Juega entre las 6 y las 9 de la mañana ${n === 1 ? 'un día' : `${n} días`}`, now: (v) => s(v, 'madrugón', 'madrugones') },

  { id: 'gana', cat: 'juego', icon: '🥇', name: 'Esto lo gano yo', goals: [1, 3, 6], what: (n) => `Gana ${s(n, 'juego', 'juegos')}`, now: (v) => s(v, 'victoria', 'victorias') },
  { id: 'podio', cat: 'juego', icon: '🏆', name: 'Cliente del podio', goals: [1, 5, 10], what: (n) => `Queda entre los 3 primeros en ${s(n, 'juego', 'juegos')}`, now: (v) => s(v, 'podio', 'podios') },
  { id: 'guerra', cat: 'juego', icon: '⚔️', name: 'Dando guerra', goals: [3, 8, 15], what: (n) => `Queda entre los 7 primeros en ${n} juegos`, now: (v) => s(v, 'vez', 'veces') },
  { id: 'segunda', cat: 'juego', icon: '💪', name: 'A la segunda va la vencida', goals: [1, 5, 10], what: (n) => `Mejora tu marca en el segundo intento de ${s(n, 'juego', 'juegos')}`, now: (v) => s(v, 'mejora', 'mejoras') },
  { id: 'noche', cat: 'juego', icon: '🌙', name: 'La noche es mía', goals: [1, 2, 4], what: (n) => `Gana ${n === 1 ? 'una jornada' : `${n} jornadas`} (la que más puntos suma del día)`, now: (v) => s(v, 'jornada', 'jornadas') },
  { id: 'regalo', cat: 'juego', icon: '🎁', name: 'Huele a regalo', goals: [1, 4, 8], what: (n) => `Acaba ${s(n, 'noche', 'noches')} entre los 5 primeros de la liga`, now: (v) => s(v, 'noche', 'noches') },

  { id: 'sabe', cat: 'trivial', icon: '🤓', name: 'Sabelotodo', goals: [5, 15, 25], what: (n) => `Acierta ${n} preguntas del trivial`, now: (v) => s(v, 'acierto', 'aciertos') },
  { id: 'tres', cat: 'trivial', icon: '🎯', name: 'Tres de tres', goals: [1, 3, 6], what: (n) => `Acierta el trivial entero ${n === 1 ? 'un día' : `${n} días`}`, now: (v) => s(v, 'trivial perfecto', 'trivials perfectos') },
  { id: 'muro', cat: 'trivial', icon: '💬', name: 'Alma del muro', goals: [2, 5, 9], what: (n) => `Escribe en el muro ${n} días distintos`, now: (v) => s(v, 'día', 'días') },
  { id: 'fans', cat: 'trivial', icon: '❤️', name: 'Club de fans', goals: [3, 12, 30], what: (n) => `Consigue ${n} reacciones en tus mensajes del muro`, now: (v) => s(v, 'reacción', 'reacciones') },
  { id: 'bola', cat: 'trivial', icon: '🔮', name: 'Bola de cristal', goals: [1, 3, 5], what: (n) => `Adivina de quién es el día siguiente ${s(n, 'vez', 'veces')}`, now: (v) => s(v, 'acierto', 'aciertos') },

  { id: 'mio', cat: 'tuyo', icon: '⭐', name: 'Tu trofeo', goals: [1, 2, 3], own: true, what: (n) => ['', 'Juega a tu propio juego el día que te toque', 'Queda entre los 5 primeros en tu propio juego', 'Gana tu propio juego'][n] },
  { id: 'final', cat: 'tuyo', icon: '🎄', name: 'Regalo bajo el brazo', goals: [1], what: () => 'Acaba la liga entre los 5 primeros' },

  // Secretos: hasta ganarlos solo se ve la pista
  { id: 'zapato', cat: 'secreto', icon: '👠', name: 'Cenicienta', hint: 'El baile se acaba y tú sin zapato…', goals: [1], what: () => 'Empezaste una partida en la última media hora' },
  { id: 'buho', cat: 'secreto', icon: '🦉', name: 'Insomnio navideño', hint: 'A esas horas no hay ni Reyes Magos', goals: [1], what: () => 'Jugaste entre las 3 y las 6 de la madrugada' },
  { id: 'gamba', cat: 'secreto', icon: '🦐', name: 'Escaqueo de Nochebuena', hint: 'Alguien se ha levantado de la mesa', goals: [1], what: () => 'Jugaste en plena cena de Nochebuena' },
  { id: 'resaca', cat: 'secreto', icon: '🥂', name: 'Con las uvas en la boca', hint: 'Año nuevo, vicio viejo', goals: [1], what: () => 'Jugaste antes de las 8 de la mañana del 1 de enero' },
  { id: 'doblete', cat: 'secreto', icon: '👑', name: 'Doblete', hint: 'Avaricia navideña', goals: [1], what: () => 'Ganaste los dos juegos del mismo día' },
  { id: 'pelo', cat: 'secreto', icon: '🦌', name: 'Por un pelo de reno', hint: 'Duele más cuanto más cerca', goals: [1], what: () => 'Te quedaste a menos de un 3 % de ganar un juego' },
  { id: 'fenix', cat: 'secreto', icon: '🐣', name: 'De la basura al podio', hint: 'Lo que baja, a veces sube', goals: [1], what: () => 'Quedaste último en un juego y al día siguiente (o más tarde) entre los 3 primeros' },
  { id: 'fiesta', cat: 'secreto', icon: '😈', name: 'Aguafiestas', hint: 'No era tu día. Era el suyo', goals: [1], what: () => 'Ganaste un juego dejando segundo a su homenajeado' },
  { id: 'patata', cat: 'secreto', icon: '🥔', name: 'Cero patatero', hint: 'También tiene su mérito', goals: [1], what: () => 'Contestaste todo el trivial sin acertar ni una' },
  { id: 'mecenas', cat: 'secreto', icon: '🏦', name: 'Mecenas de la banca', hint: 'La banca te ha puesto una placa con tu nombre', goals: [1], what: () => 'Te dejaste 500 piñitas en un solo día de blackjack' },
]
// El de cada uno
const OWN = {
  antonio: ['🚒', 'Casco de bombero'], mabel: ['💊', 'Mortero de botica'], cristina: ['👶', 'Chupete de honor'], esther: ['✈️', 'Alas de azafata'], andrea: ['💉', 'Jeringa de honor'], michel: ['📜', 'Pluma de escritor'], camille: ['🥐', 'Croissant de honor'],
  mario: ['🪖', 'Galones de capitán'], paula: ['🍎', 'Manzana de la seño'], alvarito: ['⚡', 'Calambrazo de honor'], carmen: ['🏖️', 'Sombrilla de Ayamonte'], claudia: ['📣', 'Megáfono de honor'], pablo: ['🧠', 'Cerebro de honor'], miguel: ['💻', 'Teclado del profe'],
}
// Segundos juegos que también son de alguien (el del hueco 1 lo dice days.honoree)
const GAME2 = { dosis: ['andrea'], uvas: ['alvarito', 'carmen'], paula: ['paula'] }

// Estrellas de cada nivel de trofeo y títulos de la piña
export const STARS = [0, 1, 3, 6]
export const LEVELS = [[0, 'Piña verde'], [4, 'Piña con gorro'], [10, 'Piña con luces'], [18, 'Piña de bronce'], [28, 'Piña de plata'], [42, 'Piña de oro'], [60, 'Piña legendaria']]
export function levelOf(stars) {
  let i = LEVELS.length - 1
  while (stars < LEVELS[i][0]) i--
  const next = LEVELS[i + 1]
  return { n: i + 1, name: LEVELS[i][1], from: LEVELS[i][0], next: next?.[0], nextName: next?.[1], pct: next ? (stars - LEVELS[i][0]) / (next[0] - LEVELS[i][0]) : 1 }
}

// b = get_board, st = get_trophy_stats → { nombre: { list, stars, level, count, wear } }
export function trophies(b, st) {
  const closed = new Set(st.days.filter((d) => d.ok).map((d) => d.d))
  const days = b.days.filter((d) => closed.has(d.day)).sort((x, y) => (x.day < y.day ? -1 : 1))
  const names = b.ranking.map((p) => p.name), V = Object.fromEntries(names.map((n) => [n, Object.fromEntries(TROFEOS.map((t) => [t.id, 0]))]))
  const add = (n, id, k = 1) => { if (V[n]) V[n][id] += k }
  const max = (n, id, v) => { if (V[n]) V[n][id] = Math.max(V[n][id], v) }

  // --- constancia y horas (también cuenta hoy)
  for (const p of st.players) {
    const mine = Object.fromEntries(p.days.map((d) => [d.d, d]))
    let run = 0
    for (const d of st.days) {
      const m = mine[d.d], played = !!m && (m.g1 || m.g2)
      run = played ? run + 1 : 0; max(p.name, 'racha', run)
      if (!m) continue
      if (m.g1 && (!d.two || m.g2) && m.n >= d.nq) add(p.name, 'pleno')
      // t: segundos desde las 00:00 de esa fecha. Del 25 en adelante el día se abre a las 22:00 de la víspera (t = -2 h), y desde el 24 se cierra a las 21:00
      const abre = d.d > '2026-12-24' ? -2 * H : 0, cierra = d.d < '2026-12-24' ? 23 * H : 21 * H
      if (m.t.some((t) => t < abre + H / 4)) add(p.name, 'estreno')
      if (m.t.some((t) => t >= 6 * H && t < 9 * H)) add(p.name, 'gallo')
      if (m.t.some((t) => t >= cierra - H / 2)) max(p.name, 'zapato', 1)
      if (m.t.some((t) => t >= 3 * H && t < 6 * H)) max(p.name, 'buho', 1)
      if ((d.d.endsWith('-12-24') && m.t.some((t) => t >= 20.5 * H)) || (d.d.endsWith('-12-25') && m.t.some((t) => t < -H / 2))) max(p.name, 'gamba', 1)
      if (d.d.endsWith('-01-01') && m.t.some((t) => t >= 0 && t < 8 * H)) max(p.name, 'resaca', 1)
      if (d.ok) add(p.name, 'segunda', m.up)
    }
    max(p.name, 'muro', p.wrote); max(p.name, 'fans', p.likes); max(p.name, 'bola', p.bets)
    if (p.bj >= 500) max(p.name, 'mecenas', 1)
  }

  // --- resultados (solo jornadas cerradas)
  const total = {}, wins = {}, sunk = new Set()
  for (const d of days) {
    const first = {}, sinking = [], nq = (d.trivia || []).length
    const top = Math.max(0, ...d.results.map((r) => r.total))
    for (const [slot, pl, rk, best, key] of [[1, 'played', 'rank', 'best', d.game_key], [2, 'played2', 'rank2', 'best2', d.game2_key]]) {
      if (!key) continue
      const rs = d.results.filter((r) => r[pl]), worst = Math.max(0, ...rs.map((r) => r[rk])), high = Math.max(0, ...rs.map((r) => r[best] || 0))
      const owners = slot === 1 ? honorees(d.honoree).map(faceKey) : GAME2[key] || []
      const seconds = rs.filter((r) => r[rk] === 2 && owners.includes(faceKey(r.name)))
      for (const r of rs) {
        const n = r.name, pos = r[best] > 0 ? r[rk] : 99 // con 0 puntos no hay puesto que valga
        if (pos === 1) { add(n, 'gana'); first[n] = (first[n] || 0) + 1; wins[n] = (wins[n] || 0) + 1 }
        if (pos <= 3) { add(n, 'podio'); if (sunk.has(n)) max(n, 'fenix', 1) }
        if (pos <= 7) add(n, 'guerra')
        if (pos === 2 && r[best] >= high * 0.97) max(n, 'pelo', 1)
        if (pos === 1 && seconds.length && !owners.includes(faceKey(n))) max(n, 'fiesta', 1)
        if (rs.length >= 4 && r[rk] === worst && worst > 3) sinking.push(n)
        if (owners.includes(faceKey(n))) max(n, 'mio', pos === 1 ? 3 : pos <= 5 ? 2 : 1)
      }
    }
    sinking.forEach((n) => sunk.add(n))
    for (const r of d.results) {
      const n = r.name, m = st.players.find((p) => p.name === n)?.days.find((x) => x.d === d.day)
      if (first[n] === 2) max(n, 'doblete', 1)
      if (r.total > 0 && r.total === top) add(n, 'noche')
      add(n, 'sabe', r.q_pts / 2)
      if (nq && r.q_pts === 2 * nq) add(n, 'tres')
      if (nq && !r.q_pts && m?.n >= nq) max(n, 'patata', 1)
      total[n] = (total[n] || 0) + r.total
    }
    const table = names.filter((n) => total[n] > 0).sort((x, y) => total[y] - total[x] || (wins[y] || 0) - (wins[x] || 0))
    table.slice(0, 5).forEach((n) => add(n, 'regalo'))
  }
  if (st.over) b.ranking.slice(0, 5).filter((p) => p.total > 0).forEach((p) => max(p.name, 'final', 1))

  return Object.fromEntries(names.map((n) => {
    const own = OWN[faceKey(n)]
    const list = TROFEOS.filter((t) => !t.own || own).map((t) => {
      const v = V[n][t.id], got = t.goals.filter((g) => v >= g).length, tier = t.goals.length === 1 ? got * 3 : got
      return { ...t, ...(t.own ? { icon: own[0], name: own[1] } : {}), v, tier, next: t.goals[got] ?? null, secret: t.cat === 'secreto' }
    })
    const stars = list.reduce((a, t) => a + (t.secret ? (t.tier ? 3 : 0) : STARS[t.tier]), 0)
    const wear = st.players.find((p) => p.name === n)?.wear
    return [n, { list, stars, level: levelOf(stars), count: list.filter((t) => t.tier).length, wear: list.find((t) => t.id === wear && t.tier) || null }]
  }))
}
// Los que están más cerca de caer, para animar: el que lleva mayor parte del camino hecha
export const closest = (mine) => mine.list.filter((t) => t.next && !t.secret && !t.own && t.goals.length > 1).map((t) => ({ t, left: t.next - t.v, pct: t.v / t.next })).filter((x) => x.pct > 0).sort((x, y) => y.pct - x.pct || x.left - y.left)[0]?.t || null
export const howTo = (t) => (t.secret ? t.what() : t.what(t.next || t.goals[t.goals.length - 1]))
export const tierName = (t) => (t.secret ? 'Trofeo secreto' : t.tier ? `Trofeo de ${TIERS[t.tier]}` : 'Sin conseguir')

// Qué trofeos (o subidas de bronce a plata…) no ha visto todavía en este móvil
const KEY = (id) => `tp_trofeos_${id}`
export const seen = (id) => { try { return JSON.parse(localStorage.getItem(KEY(id))) || {} } catch { return {} } }
export const markSeen = (id, list) => localStorage.setItem(KEY(id), JSON.stringify({ ...seen(id), ...Object.fromEntries(list.map((t) => [t.id, t.tier])) }))
export const fresh = (id, mine) => { const o = seen(id); return mine.list.filter((t) => t.tier > (o[t.id] || 0)).sort((x, y) => y.tier - x.tier) }
