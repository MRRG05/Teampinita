import { APUESTA, MAX_APUESTAS, PAGO, PREMIO_MAX, REGALOS, SAQUE, TURNO, acierta, premio } from './futbol'
import { azar } from './carrerasPista'

// Servidor de mentira para el ensayo (/?futbol=1): las mismas cuentas que supabase/095_futbol.sql, en la memoria del móvil. No guarda nada.
export function servidorFutbol({ gente, ME }) {
  const base = Math.floor(Math.random() * 1e6), inicio = Date.now(), partidos = {}, mias = []
  let adelanto = 0, saldo = 500, id = 0
  const T = () => Date.now() + adelanto, slotDe = (t) => base + Math.floor((t - inicio) / 1000 / TURNO), abre = (s) => inicio + (s - base) * TURNO * 1000
  const cuota = (p) => { const k = p > 0.1 ? 100 : 10; return p * 1.1 > 1 ? null : Math.min(100, Math.floor(k / p + 1e-9) / k) }, suma = (l) => l.reduce((a, b) => a + b, 0), quedan = () => Math.max(0, REGALOS - mias.length)
  function partido(s) {
    if (partidos[s]) return partidos[s]
    const r = azar(s * 97 + 41), quienes = gente.map((p) => [r(), p.id]).sort((a, b) => a[0] - b[0]).slice(0, 10).map((x) => x[1]), f = quienes.map(() => r())
    const w = f.map((x, i) => [0.06, 0.55, 1, 1, 1.9][i % 5] * Math.exp(1.2 * (x - 0.5))), W = [suma(w.slice(0, 5)), suma(w.slice(5))], sh = w.map((x, i) => x / W[i < 5 ? 0 : 1])
    const d = 1.9 * (suma(f.slice(0, 5)) - suma(f.slice(5))) / 5, la = 1.95 * Math.exp(d), lb = 1.95 * Math.exp(-d), fac = [1, 1, 2, 6, 24, 120], G = []
    for (let i = 0; i <= 5; i++) for (let j = 0; j <= 5; j++) if (i + j <= 7) G.push([i, j, (la ** i / fac[i]) * (lb ** j / fac[j])])
    const Z = suma(G.map((x) => x[2])); G.forEach((x) => { x[2] /= Z })
    const p = (q) => suma(G.filter(q).map((x) => x[2])), gana = [cuota(p((x) => x[0] === x[1])), cuota(p((x) => x[0] > x[1])), cuota(p((x) => x[0] < x[1]))]
    const juegan = quienes.map((quien, i) => ({ n: i + 1, quien, f: 1 + Math.floor(f[i] * 5), gol: cuota(1 - suma(G.map((x) => x[2] * (1 - sh[i]) ** x[i < 5 ? 0 : 1]))) })), marcadores = G.map(([a, b, q]) => [a, b, cuota(q)])
    let z = r(); const [ga, gb] = G.find((x) => (z -= x[2]) < 0) || G[0], mete = (o) => { let y = r(); for (let i = 0; i < 5; i++) if ((y -= sh[o + i]) < 0) return o + i + 1; return o + 5 }
    const res = { a: Array.from({ length: ga }, () => mete(0)), b: Array.from({ length: gb }, () => mete(5)), semilla: Math.floor(r() * 2147483647) }
    // el resto del grupo va apostando
    const ap = gente.filter((q) => q.id !== ME && r() < 0.6).map((q) => { const kind = ['gana', 'gana', 'gol', 'gol', 'marcador'][Math.floor(r() * 5)], a = Math.floor(r() * 3), m = marcadores[Math.floor(r() * marcadores.length)], j = juegan[[1, 2, 3, 4, 6, 7, 8, 9][Math.floor(r() * 8)]], st = [10, 10, 20, 50][Math.floor(r() * 4)], x = r() * 78; return kind === 'gana' ? { who: q.id, kind, a, b: null, odds: gana[a], stake: st, x } : kind === 'gol' ? { who: q.id, kind, a: j.n, b: null, odds: j.gol, stake: st, x } : { who: q.id, kind, a: m[0], b: m[1], odds: m[2], stake: 10, x } }).filter((b) => b.odds && b.odds < 40)
    return (partidos[s] = { juegan, gana, marcadores, res, ap })
  }
  const pagar = () => mias.forEach((b) => { if (b.payout == null && T() >= abre(b.slot) + PAGO * 1000) { b.payout = acierta(b, partido(b.slot).res) ? premio(b) : 0; saldo += b.payout } })
  const iso = (t) => new Date(t).toISOString(), apuestas = (s) => { const x = (T() - abre(s)) / 1000; return [...partido(s).ap.filter((b) => b.x < x), ...mias.filter((b) => b.slot === s)].map(({ who, kind, a, b, stake, odds, regalo = false }) => ({ who, kind, a, b, stake, odds, regalo })) }
  return {
    saldo: () => saldo,
    // Para no esperar: a dos segundos de que se cierre, o al siguiente si ya ha acabado
    saltar() { const s = slotDe(T()), x = (T() - abre(s)) / 1000; adelanto += (x < APUESTA - 2 ? APUESTA - 2 - x : x > SAQUE ? TURNO - x + 0.05 : 0) * 1000; pagar() },
    A: {
      futbol: async () => {
        pagar(); const s = slotDe(T()), c = partido(s)
        return structuredClone({ on: true, now: iso(T()), slot: s, abre: iso(abre(s)), quedan: quedan(), juegan: c.juegan, gana: c.gana, marcadores: c.marcadores, apuestas: apuestas(s), res: T() >= abre(s) + APUESTA * 1000 ? c.res : null,
          ultimos: [1, 2, 3, 4].map((k) => { const { a, b } = partido(s - k).res; return [s - k, a.length, b.length] }),
          mias: mias.filter((b) => b.payout != null).slice(-5).reverse().map((b) => ({ slot: b.slot, kind: b.kind, stake: b.stake, payout: b.payout, a: b.a, b: b.b, quien: b.kind === 'gol' ? partido(b.slot).juegan[b.a - 1].quien : null })) })
      },
      futbolApostar: async (s, kind, a, b, stake) => {
        const c = partido(s), y = kind === 'marcador' ? b : null, odds = kind === 'gana' ? c.gana[a] : kind === 'gol' ? c.juegan[a - 1].gol : c.marcadores.find((m) => m[0] === a && m[1] === b)?.[2], ya = mias.filter((m) => m.slot === s)
        if (T() >= abre(s) + APUESTA * 1000) throw new Error('Ya no se admiten apuestas en este partido')
        if (stake > saldo) throw new Error('No te llegan las piñitas')
        if (stake * odds > PREMIO_MAX) throw new Error('El premio máximo es de 1.000 piñitas: apuesta un poco menos')
        if (ya.length >= MAX_APUESTAS) throw new Error('Como mucho, 3 apuestas por partido')
        if (ya.some((m) => m.kind === kind && m.a === a && m.b === y)) throw new Error('Esa ya la tienes apostada')
        saldo -= stake; mias.push({ id: ++id, slot: s, who: ME, kind, a, b: y, stake, odds, regalo: quedan() > 0, payout: null }); return { odds, saldo, quedan: quedan(), apuestas: apuestas(s) }
      },
    },
  }
}
