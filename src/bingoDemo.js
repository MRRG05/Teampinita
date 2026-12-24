import { cuando, nuevoCarton, repaso } from './bingo'

// Servidor de mentira del ensayo del bingo (/?bingo=1): hace lo mismo que 050_bingo.sql, en la memoria del móvil. Los demás se apuntan solos.
export function servidorBingo({ gente, ME, saldo0 = 240 }) {
  let id = 0, g = null, saldo = saldo0, tms = []
  const casa = 10, precio = 20, fallo = (t) => { throw new Error(t) }
  const pone = (p, n) => g.cartas.push({ p, n, nums: nuevoCarton() })
  const bote = () => { const t = g.cartas.reduce((a, c) => a + (c.n === 1 ? casa : precio), 0), l = Math.round(t * 0.25); return { linea: l, bingo: t - l } }
  const paga = () => {
    if (g?.estado !== 'juego' || Date.now() < g.acaba) return
    g.estado = 'fin'; const b = bote()
    g.r.deLinea.concat(g.r.deBingo).forEach((c, i) => { const l = i < g.r.deLinea.length; if (c.p === ME) saldo += Math.ceil((l ? b.linea : b.bingo) / (l ? g.r.deLinea : g.r.deBingo).length) })
  }
  const A = {
    bingo: async (con) => {
      paga(); const b = g && bote(), gs = new Map()
      g?.cartas.forEach((c) => gs.set(c.p, (gs.get(c.p) || 0) + 1))
      const salen = g?.bolas ? Array.from({ length: g.r.bingo }, (_, i) => i + 1).filter((i) => g.estado === 'fin' || g.t0 + cuando(i, g.secs, g.r.linea) * 1000 <= Date.now() + 60000).length : 0
      return structuredClone({ on: true, mando: true, precio, casa, now: new Date().toISOString(), juego: g && { id: g.id, estado: g.estado, opener: ME, secs: g.secs, precio, starts_at: g.t0 && new Date(g.t0).toISOString(), avisado: true, ...b, gente: [...gs].map(([p, n]) => ({ id: p, n })), mios: g.cartas.filter((c) => c.p === ME).map((c) => c.nums), cartas: g.estado !== 'sala' && con !== g.id ? g.cartas : null, bolas: g.bolas?.slice(0, salen) } })
    },
    bingoAbrir: async (secs) => {
      g = { id: ++id, estado: 'sala', secs, cartas: [] }; const q = g
      tms = gente.filter((p) => p.id !== ME).sort(() => Math.random() - 0.5).map((p, i) => setTimeout(() => { if (g !== q || q.estado !== 'sala') return; pone(p.id, 1); if (Math.random() < 0.6) pone(p.id, 2) }, 500 + i * 350))
    },
    bingoCarton: async () => { const n = g.cartas.filter((c) => c.p === ME).length; if (g.estado !== 'sala') fallo('Esta partida ya ha empezado. ¡A la siguiente!'); if (n) { if (saldo < precio) fallo('No te llegan las piñitas'); saldo -= precio } pone(ME, n + 1) },
    bingoEmpezar: async () => {
      g.bolas = Array.from({ length: 90 }, (_, i) => i + 1); for (let i = 89; i; i--) { const k = Math.floor(Math.random() * (i + 1)); [g.bolas[i], g.bolas[k]] = [g.bolas[k], g.bolas[i]] }
      g.r = repaso(g.cartas, g.bolas); g.t0 = Date.now() + 20000; g.acaba = g.t0 + (cuando(g.r.bingo, g.secs, g.r.linea) + 6) * 1000; g.estado = 'juego'; tms.forEach(clearTimeout)
    },
    bingoAnular: async () => { if (g.cartas.some((c) => c.p === ME && c.n === 2)) saldo += precio; g = null },
    bingoAvisar: async () => {},
  }
  return { A, saldo: () => saldo }
}
