import { PENA, nuevoCarton, repaso, saleA, van } from './bingo'

// Servidor de mentira del ensayo del bingo (/?bingo=1): hace lo mismo que 050_bingo.sql, en la memoria del móvil. Los demás se apuntan y cantan solos,
// con sus despistes: unos tardan unas bolas en verlo, otros no se enteran y alguien canta en falso.
export function servidorBingo({ gente, ME, saldo0 = 240 }) {
  let id = 0, g = null, saldo = saldo0, tms = [], sobra = 0
  const casa = 10, precio = 20, fallo = (t) => { throw Object.assign(new Error(t), { code: 'P0001' }) }, iso = (t) => t && new Date(t).toISOString()
  const pone = (p, n) => g.cartas.push({ p, n, nums: nuevoCarton() })
  const bote = () => { const t = g.extra + g.cartas.reduce((a, c) => a + (c.n === 1 ? casa : precio), 0), l = Math.round(t * 0.25); return { linea: l, bingo: t - l } }
  const cobra = (ps, n) => { if (ps.includes(ME)) saldo += Math.ceil(n / ps.length) }
  function alDia() {
    if (g?.estado !== 'juego') return
    const now = Date.now()
    if (!g.para_at) { const lim = +new Date(g.t0) + (Math.max(0, 89 - g.base) * g.secs + 25) * 1000; if (now >= lim) { g.estado = 'fin'; g.base = 90; g.v++; const b = bote(); sobra = b.bingo + (g.dada ? 0 : b.linea) } return }
    const c = g.cantos.at(-1); if (now < +new Date(c.resuelve)) return
    c.bola = van(g, now)
    c.voces.forEach((v) => { const k = g.info.filter((x) => x.p === v.p).sort((a, b) => a[v.que] - b[v.que])[0]; v.ok = k[v.que] <= v.bola; v.nums = k.nums })
    const gana = (que) => { const v = c.voces.filter((x) => x.que === que && x.ok), m = Math.min(...v.map((x) => x.bola)); v.forEach((x) => { x.gana = x.bola === m }); return v.length ? m : null }
    const b = bote(), ml = gana('linea'), mb = gana('bingo'), quien = (que) => c.voces.filter((v) => v.que === que && v.gana).map((v) => v.p)
    if (ml && !g.dada) { g.dada = ml; cobra(quien('linea'), b.linea) }
    if (mb) { g.cantado = mb; cobra(quien('bingo'), b.bingo + (g.dada ? 0 : b.linea)); g.estado = 'fin'; sobra = 0 }
    c.sigue = iso(+new Date(c.resuelve) + (mb ? 0 : ml ? 9000 : 5500)); g.base = c.bola; g.t0 = c.sigue; g.para_at = null; g.v++
  }
  function cantar(p, que, at) {
    alDia(); const now = Date.now()
    if (g.estado !== 'juego') fallo('La partida ya ha terminado')
    if (que === 'linea' && g.dada) fallo('La línea ya está cantada')
    const b = van(g, at + 400), pena = g.cantos.find((c) => c.voces.some((v) => v.p === p && v.ok === false) && Math.min(90, c.bola + PENA) > b)
    if (b < (que === 'linea' ? 5 : 15)) fallo('Todavía es imposible: no han salido bolas suficientes')
    if (pena) fallo(`Por la falsa alarma, no puedes cantar hasta la bola ${Math.min(90, pena.bola + PENA)}`)
    if (!g.para_at) { const k = Math.max(now + 3000, +new Date(g.t0) - 200); g.para_at = iso(k); g.cantos.push({ id: g.cantos.length + 1, para: iso(k), resuelve: iso(k + 4500), sigue: null, bola: null, voces: [] }) }
    else if (at > +new Date(g.para_at)) fallo('Están comprobando otro cartón. Espera a que siga el bombo')
    const vs = g.cantos.at(-1).voces; if (!vs.some((v) => v.p === p && v.que === que)) vs.push({ p, que, bola: b, ok: null, gana: null, nums: null })
    g.v++
  }
  // Lo que harán los demás: { p, que, b: en qué bola cantan }
  function planes() {
    const r = [], los = sinMi(g.info), azar = (n) => Math.floor(Math.random() * n)
    for (const x of los) for (const que of ['linea', 'bingo']) if (Math.random() < 0.75) r.push({ p: x.p, que, b: x[que] + azar(4), off: 900 + Math.random() * 2500 })
    const loco = los.filter((x) => x.linea > 25)[0]; if (loco) r.push({ p: loco.p, que: 'linea', b: 9 + azar(12), off: 2000 })
    return r.sort((a, b) => a.b - b.b)
  }
  const sinMi = (xs) => xs.filter((x) => x.p !== ME)
  setInterval(() => {
    if (g?.estado !== 'juego') return
    alDia(); if (g.estado !== 'juego' || g.para_at) return
    const now = Date.now(), b = van(g, now)
    for (const x of g.planes) if (!x.ya && x.b <= b && now > saleA(g, Math.max(x.b, g.base + 1)) + x.off) { x.ya = true; try { cantar(x.p, x.que, now) } catch { /* tarde o castigado */ } }
  }, 250)
  const A = {
    bingo: async (con) => {
      alDia(); const b = g && bote(), gs = new Map(), now = Date.now()
      g?.cartas.forEach((c) => gs.set(c.p, (gs.get(c.p) || 0) + 1))
      return structuredClone({ on: true, mando: true, precio, casa, now: iso(now), juego: g && { id: g.id, estado: g.estado, opener: ME, secs: g.secs, precio, extra: g.extra, starts_at: g.starts_at, avisado: true, v: g.v, base: g.base, t0: g.t0, para_at: g.para_at, ...b, dada: g.dada, cantado: g.cantado, gente: [...gs].map(([p, n]) => ({ id: p, n })), mios: g.cartas.filter((c) => c.p === ME).map((c) => c.nums), cantos: g.cantos, cartas: g.estado === 'fin' && con !== g.id ? g.cartas : null, bolas: g.estado === 'sala' ? null : g.bolas.slice(0, g.estado === 'fin' ? g.base : van(g, now + 60000)) } })
    },
    bingoPulso: async () => { alDia(); return g.v },
    bingoCantar: async (_, que, at) => cantar(ME, que, +new Date(at)),
    bingoAbrir: async (secs) => {
      g = { id: ++id, estado: 'sala', secs, cartas: [], cantos: [], v: 0, base: 0, t0: null, para_at: null, dada: null, cantado: null, extra: sobra }; const q = g; sobra = 0
      tms = gente.filter((p) => p.id !== ME).sort(() => Math.random() - 0.5).map((p, i) => setTimeout(() => { if (g !== q || q.estado !== 'sala') return; pone(p.id, 1); if (Math.random() < 0.6) pone(p.id, 2) }, 500 + i * 350))
    },
    bingoCarton: async () => { const n = g.cartas.filter((c) => c.p === ME).length; if (g.estado !== 'sala') fallo('Esta partida ya ha empezado. ¡A la siguiente!'); if (n) { if (saldo < precio) fallo('No te llegan las piñitas'); saldo -= precio } pone(ME, n + 1) },
    bingoEmpezar: async () => {
      g.bolas = Array.from({ length: 90 }, (_, i) => i + 1); for (let i = 89; i; i--) { const k = Math.floor(Math.random() * (i + 1)); [g.bolas[i], g.bolas[k]] = [g.bolas[k], g.bolas[i]] }
      g.info = repaso(g.cartas, g.bolas); g.planes = planes(); g.starts_at = iso(Date.now() + 20000); g.t0 = iso(Date.now() + 24000); g.estado = 'juego'; tms.forEach(clearTimeout)
    },
    bingoAnular: async () => { if (g.cartas.some((c) => c.p === ME && c.n === 2)) saldo += precio; sobra = g.extra; g = null },
    bingoAvisar: async () => {},
  }
  // Solo en el ensayo: adelanta hasta 10 bolas, sin saltarse a nadie que vaya a cantar
  const adelanta = () => {
    if (g?.estado !== 'juego' || g.para_at || Date.now() < +new Date(g.t0)) return
    const b = van(g, Date.now()), sig = g.planes.filter((x) => !x.ya && x.b > b && !(x.que === 'linea' && g.dada))[0]?.b ?? 90
    g.t0 = iso(+new Date(g.t0) - Math.max(0, Math.min(10, sig - 1 - b)) * g.secs * 1000); g.v++
  }
  return { A, saldo: () => saldo, adelanta, enJuego: () => g?.estado === 'juego' }
}
