import { useEffect, useState } from 'react'
import { Avatar } from '../caras'
import { listNames, moves } from '../liga'
import { fmtTime } from '../util'

// Medallas graciosas: salen de las jornadas reveladas. Si empatan más de tres, esa medalla no se da (no tendría gracia).
const hhmm = (s) => `${String(Math.floor(s / 3600) % 24).padStart(2, '0')}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}`
const times = (n, one, many) => `${n} ${n === 1 ? one : many}`

export function medals(b, stats) {
  const tally = Object.fromEntries(b.ranking.map((p) => [p.name, { second: 0, last: 0, missed: 0, ranks: [], right: p.right_answers }]))
  for (const d of b.days) for (const [pl, rk, on] of [['played', 'rank', true], ['played2', 'rank2', !!d.game2_key]]) {
    if (!on) continue
    const worst = Math.max(0, ...d.results.filter((r) => r[pl]).map((r) => r[rk])), n = d.results.filter((r) => r[pl]).length
    for (const r of d.results) {
      const t = tally[r.name]; if (!t) continue
      if (!r[pl]) { t.missed++; continue }
      t.ranks.push(r[rk]); if (r[rk] === 2) t.second++; if (n >= 4 && r[rk] === worst) t.last++
    }
  }
  const mv = moves(b), S = stats || []
  const win = (icon, title, list, min, why, low = false) => { // list: [[nombre, valor]]
    const ok = list.filter(([, v]) => v != null && (low ? v <= min : v >= min)); if (!ok.length) return null
    const top = (low ? Math.min : Math.max)(...ok.map(([, v]) => v)), who = ok.filter(([, v]) => v === top).map(([n]) => n)
    return who.length <= 3 ? { icon, title, who, why: why(top, who[0]) } : null
  }
  const T = (f) => Object.entries(tally).map(([n, t]) => [n, f(t)]), R = (k) => S.map((s) => [s.name, s[k]])
  // first y last cuentan desde que se abre el día (unos a las 00:00 y otros a las 22:00); lo que se enseña es la hora del reloj
  const hora = (n, k) => { const s = S.find((x) => x.name === n); return s[`${k}_at`] ? fmtTime(s[`${k}_at`]) : hhmm(s[k]) }
  return [
    win('⚡', 'Culo inquieto', R('first'), 3 * 3600, (v, n) => `Ya estaba jugando a las ${hora(n, 'first')}`, true),
    win('⏰', 'A última hora', R('last'), 20 * 3600, (v, n) => `Empezó una partida a las ${hora(n, 'last')}`),
    win('🧠', 'Cerebrito', T((t) => t.right), 1, (v) => `${times(v, 'acierto', 'aciertos')} en el trivial`),
    win('🥈', 'Eterno segundón', T((t) => t.second), 1, (v) => `${times(v, 'vez', 'veces')} a un paso de ganar un juego`),
    win('🚀', 'Cohete', Object.entries(mv), 2, (v) => `Ha subido ${v} puestos de golpe`),
    win('🔁', 'Cabezota', R('up'), 5, (v) => `Mejoró un ${v} % en el segundo intento`),
    win('🎢', 'Montaña rusa', T((t) => (t.ranks.length > 1 ? Math.max(...t.ranks) - Math.min(...t.ranks) : null)), 5, (v) => `${v} puestos entre su mejor juego y el peor`),
    win('🪨', 'Carbón de honor', T((t) => t.last), 1, (v) => `${times(v, 'vez', 'veces')} en el último puesto, con la cabeza alta`),
    win('😴', 'Siesta larga', T((t) => t.missed), 1, (v) => `${times(v, 'juego', 'juegos')} sin jugar`),
    win('🏃', 'La espantada', R('quit'), 1, (v) => `${times(v, 'partida', 'partidas')} a medias`),
    win('💬', 'Lengua de oro', R('msgs'), 3, (v) => `${v} mensajes en el muro`),
    win('😂', 'Humorista oficial', R('likes'), 2, (v) => `${v} reacciones en el muro`),
  ].filter(Boolean)
}

export default function Medallas({ A, b, me }) {
  const [stats, setStats] = useState(null)
  useEffect(() => { A.medalStats().then((s) => setStats(Array.isArray(s) ? s : [])).catch(() => setStats([])) }, [])
  if (!b.days.length || !stats) return null
  const list = medals(b, stats), emoji = Object.fromEntries(b.ranking.map((p) => [p.name, p.emoji]))
  if (!list.length) return null
  return (
    <div className="panel">
      <h3>🏅 Medallas graciosas</h3>
      <div className="md-list">
        {list.map((m) => (
          <div key={m.title} className={`md ${m.who.includes(me.name) ? 'me' : ''}`}>
            <span className="md-icon">{m.icon}</span>
            <div><b>{m.title}</b><span>{listNames(m.who)}</span><small>{m.why}</small></div>
            <div className="md-faces">{m.who.map((n) => <Avatar key={n} name={n} emoji={emoji[n]} size={38} mood="happy" />)}</div>
          </div>
        ))}
      </div>
      <p className="hint">No dan puntos y cambian de dueño cada noche.</p>
    </div>
  )
}
