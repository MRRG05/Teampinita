import { APUESTA, MAX_APUESTAS, PAGO, PREMIO_MAX, SALIDA, TURNO, acierta, azar, premio } from './carreras'

// Servidor de mentira para el ensayo (/?carreras=1): las mismas cuentas que supabase/060_carreras.sql, en la memoria del móvil. No guarda nada.
export function servidorCarreras({ gente, ME }) {
  const base = Math.floor(Math.random() * 1e6) * 2 + 1, inicio = Date.now()
  let adelanto = 0, saldo = 500, id = 0
  const T = () => Date.now() + adelanto, slotDe = (t) => base + Math.floor((t - inicio) / 1000 / TURNO), abre = (s) => inicio + (s - base) * TURNO * 1000
  const carreras = {}, mias = []
  const cuota = (p) => { const c = Math.floor((0.9 / p) * 10 + 1e-9) / 10; return c < 1.1 ? null : Math.min(40, c) }
  function carrera(s) {
    if (carreras[s]) return carreras[s]
    const r = azar(s * 131 + 17), coches = s % 2 === 1, N = coches ? 8 : 6
    const quienes = (coches ? gente.map((p) => p.id) : Array.from({ length: 12 }, (_, i) => i)).map((x) => [r(), x]).sort((a, b) => a[0] - b[0]).slice(0, N).map((x) => x[1])
    const f = quienes.map(() => Math.exp(2.1 * r())), W = f.reduce((a, b) => a + b, 0), w = f.map((x) => x / W), I = w.map((_, i) => i)
    const dos = (i, j) => (w[i] * w[j]) / (1 - w[i]), menos = (...x) => I.filter((i) => !x.includes(i)), suma = (a) => a.reduce((x, y) => x + y, 0)
    const corren = I.map((i) => ({ n: i + 1, quien: quienes[i], gana: cuota(w[i]), podio: cuota(w[i] + suma(menos(i).map((j) => dos(j, i))) + (coches ? suma(menos(i).flatMap((j) => menos(i, j).map((k) => (dos(j, k) * w[i]) / (1 - w[j] - w[k])))) : 0)) }))
    const parejas = I.flatMap((i) => I.filter((j) => j > i).map((j) => [i + 1, j + 1, cuota(dos(i, j) + dos(j, i))]))
    const orden = I.map((i) => [-Math.log(r() + 1e-12) / w[i], i + 1]).sort((a, b) => a[0] - b[0]).map((x) => x[1])
    // el resto del grupo va apostando
    const ap = gente.filter((p) => p.id !== ME && r() < 0.6).map((p) => { const kind = ['gana', 'gana', 'podio', 'pareja'][Math.floor(r() * 4)], c = corren[Math.floor(r() * N)], q = parejas[Math.floor(r() * parejas.length)], st = [10, 10, 20, 50][Math.floor(r() * 4)]; return kind === 'pareja' ? { who: p.id, kind, a: q[0], b: q[1], odds: q[2], stake: Math.min(20, st), x: r() * 80 } : { who: p.id, kind, a: c.n, b: null, odds: c[kind], stake: st, x: r() * 80 } }).filter((b) => b.odds)
    return (carreras[s] = { tipo: coches ? 'coches' : 'renos', corren, parejas, orden, semilla: Math.floor(r() * 2147483647), ap })
  }
  const pagar = () => mias.forEach((b) => { if (b.payout == null && T() >= abre(b.slot) + PAGO * 1000) { const c = carrera(b.slot); b.payout = acierta(c.tipo, b, c.orden) ? premio(b) : 0; saldo += b.payout } })
  const iso = (t) => new Date(t).toISOString(), apuestas = (s) => { const x = (T() - abre(s)) / 1000; return [...carrera(s).ap.filter((b) => b.x < x), ...mias.filter((b) => b.slot === s)].map(({ who, kind, a, b, stake, odds }) => ({ who, kind, a, b, stake, odds })) }
  const de = (s, n) => (n ? carrera(s).corren[n - 1].quien : null)
  return {
    saldo: () => saldo,
    // Para no esperar: a dos segundos de que se cierre, o a la siguiente si ya ha acabado
    saltar() { const s = slotDe(T()), x = (T() - abre(s)) / 1000; adelanto += (x < APUESTA - 2 ? APUESTA - 2 - x : x > SALIDA ? TURNO - x + 0.05 : 0) * 1000; pagar() },
    A: {
      carreras: async () => {
        pagar(); const s = slotDe(T()), c = carrera(s), a = abre(s)
        return structuredClone({ on: true, now: iso(T()), slot: s, tipo: c.tipo, abre: iso(a), cierra: iso(a + APUESTA * 1000), sale: iso(a + SALIDA * 1000), fin: iso(a + TURNO * 1000), corren: c.corren, parejas: c.parejas, apuestas: apuestas(s),
          res: T() >= a + APUESTA * 1000 ? { orden: c.orden, semilla: c.semilla } : null, ultimas: [1, 2, 3, 4, 5, 6].map((k) => ({ slot: s - k, quien: de(s - k, carrera(s - k).orden[0]) })),
          mias: mias.filter((b) => b.payout != null).slice(-5).reverse().map((b) => ({ slot: b.slot, kind: b.kind, stake: b.stake, payout: b.payout, a: de(b.slot, b.a), b: de(b.slot, b.b) })) })
      },
      carrerasApostar: async (s, kind, a, b, stake) => {
        const c = carrera(s), [x, y] = kind === 'pareja' ? [Math.min(a, b), Math.max(a, b)] : [a, null], odds = kind === 'pareja' ? c.parejas.find((p) => p[0] === x && p[1] === y)?.[2] : c.corren[a - 1][kind]
        if (T() >= abre(s) + APUESTA * 1000) throw new Error('Ya no se admiten apuestas en esta carrera')
        if (stake > saldo) throw new Error('No te llegan las piñitas')
        if (stake * odds > PREMIO_MAX) throw new Error('El premio máximo es de 1.000 piñitas: apuesta un poco menos')
        const ya = mias.filter((m) => m.slot === s)
        if (ya.length >= MAX_APUESTAS) throw new Error('Como mucho, 3 apuestas por carrera')
        if (ya.some((m) => m.kind === kind && m.a === x && m.b === y)) throw new Error('Esa ya la tienes apostada')
        saldo -= stake; mias.push({ id: ++id, slot: s, who: ME, kind, a: x, b: y, stake, odds, payout: null }); return { odds, saldo, apuestas: apuestas(s) }
      },
    },
  }
}
