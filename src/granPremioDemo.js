import { MAX_APUESTAS, PAGO, PREMIO_MAX, REGALOS, TURNO, acierta, premio, tiempos } from './carreras'
import { azar } from './carrerasPista'
import { PASAN, PUNTOS, RONDAS } from './granPremio'

// Servidor de mentira para el ensayo del Gran Premio (/?carreras=gp), en la memoria del móvil. No guarda nada.
const I = (n) => Array.from({ length: n }, (_, i) => i), cuota = (p) => { const k = p > 0.1 ? 100 : 10; return p * 1.1 > 1 ? null : Math.min(100, Math.floor(k / p + 1e-9) / k) }
// Todas las formas de quedar los m primeros, con lo probable que es cada una: se va eligiendo por su fuerza entre quienes faltan
function primeros(w, m, f, ya = [], p = 1, queda = w.reduce((a, b) => a + b, 0)) { if (ya.length === m) return f(ya, p); w.forEach((x, i) => { if (!ya.includes(i)) primeros(w, m, f, [...ya, i], (p * x) / queda, queda - x) }) }
const llegan = (w, r) => w.map((x, i) => [-Math.log(r() + 1e-12) / x, i + 1]).sort((a, b) => a[0] - b[0]).map((x) => x[1])

export function servidorGP({ gente, ME }) {
  const suerte = Math.floor(Math.random() * 1e6), HORA = 15.25 * 36e5, hoy0 = Math.floor(Date.now() / 864e5) * 864e5 + HORA // las 16:15 de Madrid en invierno
  let dia = 0, saldo = 500, id = 0, adelanto = hoy0 - 4.6 * 36e5 - Date.now()
  const T = () => Date.now() + adelanto, mias = [], dias = {}, iso = (t) => new Date(t).toISOString()
  function delDia(n) {
    if (dias[n]) return dias[n]
    const r = azar(suerte + n * 7919), base = (hoy0 + n * 864e5) / 1000 / TURNO, baraja = (a) => a.map((x) => [r(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1])
    const fuerza = Object.fromEntries(gente.map((p) => [p.id, Math.exp(1.7 * r())])), todos = baraja(gente.map((p) => p.id)), semis = [todos.slice(0, 7), todos.slice(7)]
    const monta = (i, quienes, w) => {
      const coches = i % 2 === 0, m = RONDAS[i].semi ? PASAN : coches ? 3 : 2, W = w.reduce((a, b) => a + b, 0), top = w.map(() => 0); primeros(w, m, (o, p) => o.forEach((j) => { top[j] += p }))
      const dos = (a, b) => ((w[a] / W) * w[b]) / (W - w[a]), corren = w.map((x, j) => ({ n: j + 1, quien: quienes[j], gana: cuota(x / W), podio: cuota(top[j]) })), parejas = I(w.length).flatMap((a) => I(w.length).filter((b) => b > a).map((b) => [a + 1, b + 1, cuota(dos(a, b) + dos(b, a))]))
      // el resto del grupo va apostando: unos por la mañana y otros con la pista delante
      const ap = gente.filter((p) => p.id !== ME && r() < 0.6).map((p) => { const kind = ['gana', 'gana', 'podio', 'pareja'][Math.floor(r() * 4)], c = corren[Math.floor(r() * w.length)], q = parejas[Math.floor(r() * parejas.length)], stake = kind === 'pareja' ? 10 : [10, 10, 20, 50][Math.floor(r() * 4)], x = i < 4 && r() < 0.4 ? -36e3 * r() : 70 * r(); return kind === 'pareja' ? { who: p.id, kind, a: q[0], b: q[1], odds: q[2], stake, x } : { who: p.id, kind, a: c.n, b: null, odds: c[kind], stake, x } }).filter((b) => b.odds)
      return { slot: base + i, tipo: coches ? 'coches' : 'renos', corren, parejas, orden: llegan(w, r), semilla: Math.floor(r() * 2147483647), ap }
    }
    const semi = (i, q) => monta(i, q, q.map((x) => fuerza[x])), renos = (i) => monta(i, baraja(I(12)).slice(0, 6), I(6).map(() => Math.exp(2.1 * r())))
    const c = []; c[0] = semi(0, semis[0]); c[1] = renos(1); c[2] = semi(2, semis[1]); c[3] = renos(3)
    const pasan = [c[0], c[2]].map((x) => x.orden.slice(0, PASAN).map((j) => x.corren[j - 1].quien)), fin = I(PASAN).flatMap((j) => [pasan[0][j], pasan[1][j]]); c[4] = semi(4, fin)
    // Quién gana el Gran Premio, visto antes de empezar: todas las finales posibles, cada una con lo probable que es
    const grupos = semis.map((s) => { const m = {}; primeros(s.map((x) => fuerza[x]), PASAN, (o, p) => { const k = [...o].sort().join(); m[k] = (m[k] || 0) + p }); return Object.entries(m).map(([k, p]) => ({ q: k.split(',').map((j) => s[j]), p })) }), p = Object.fromEntries(todos.map((x) => [x, 0]))
    for (const a of grupos[0]) for (const b of grupos[1]) { const q = [...a.q, ...b.q], W = q.reduce((s, x) => s + fuerza[x], 0); q.forEach((x) => { p[x] += (a.p * b.p * fuerza[x]) / W }) }
    const campeon = gente.map((x) => ({ quien: x.id, odds: cuota(p[x.id]) })), apC = gente.filter((x) => x.id !== ME && r() < 0.5).map((x) => { const e = campeon[Math.floor(r() * 14)]; return { who: x.id, kind: 'campeon', a: r() < 0.4 ? x.id : e.quien, stake: 10, x: -36e3 * r() } }).map((b) => ({ ...b, odds: campeon.find((e) => e.quien === b.a).odds }))
    return (dias[n] = { base, c, campeon, apC, tabla: c[4].orden.map((j) => c[4].corren[j - 1].quien) })
  }
  const abre = (s) => s * TURNO * 1000, cierra = (x) => abre(x.slot) + tiempos(x.tipo).APUESTA * 1000, pagada = (s) => T() >= abre(s) + PAGO * 1000
  const de = (s) => { const n = Math.round((abre(s) - hoy0) / 864e5 - 0.005), g = delDia(n); return { g, i: s - g.base, x: g.c[s - g.base] } }
  const pagar = () => mias.forEach((b) => { if (b.payout != null || !pagada(b.slot)) return; const { g, i, x } = de(b.slot); b.payout = (b.kind === 'campeon' ? g.tabla[0] === b.a : acierta(RONDAS[i].semi ? 'semi' : x.tipo, b, x.orden)) ? premio(b) : 0; saldo += b.payout })
  const quedan = () => Math.max(0, REGALOS - mias.filter((b) => b.dia === dia).length), limpia = ({ who, kind, a, b = null, stake, odds, regalo = false, payout = null }) => ({ who, kind, a, b, stake, odds, regalo, payout })
  // El Mundial: lo de hoy cuenta cuando acaba la final. Se inventan dos días anteriores
  function mundial() { const m = Object.fromEntries(gente.map((p) => [p.id, { quien: p.id, puntos: 0, copas: 0 }])); for (let n = -2; n <= dia; n++) { const g = delDia(n); if (pagada(g.base + 4)) g.tabla.forEach((q, i) => { m[q].puntos += PUNTOS[i]; if (!i) m[q].copas++ }) } return Object.values(m).sort((a, b) => b.puntos - a.puntos || b.copas - a.copas) }
  const ver = () => {
    pagar(); const g = delDia(dia), t = T(), fin = abre(g.base + 5), suyas = (s, c) => mias.filter((b) => b.slot === s && (b.kind === 'campeon') === c).map(limpia)
    return structuredClone({ on: true, now: iso(t), abre: iso(abre(g.base)), fin: iso(fin), quedan: quedan(), mundial: mundial(),
      carreras: g.c.map((x, i) => { const se = i < 4 || pagada(g.base + 2); return { slot: x.slot, tipo: x.tipo, abre: iso(abre(x.slot)), cierra: iso(cierra(x)), corren: se ? x.corren : null, parejas: se ? x.parejas : null, apuestas: se ? [...x.ap.filter((b) => abre(x.slot) + b.x * 1000 < t).map(limpia), ...suyas(x.slot, false)] : [], res: t >= cierra(x) ? { orden: x.orden, semilla: x.semilla } : null } }),
      campeon: { cuotas: g.campeon, apuestas: [...g.apC.filter((b) => abre(g.base) + b.x * 1000 < t).map(limpia), ...suyas(g.base + 4, true)] } })
  }
  return {
    saldo: () => { pagar(); return saldo },
    // Para no esperar, dentro de una carrera: a dos segundos de que se cierre, o a la siguiente si ya ha acabado
    saltar() { const s = Math.floor(T() / 1000 / TURNO), { APUESTA, SALIDA } = tiempos(s % 2 ? 'coches' : 'renos'), x = (T() - abre(s)) / 1000; adelanto += (x < APUESTA - 2 ? APUESTA - 2 - x : x > SALIDA ? TURNO - x + 0.05 : 0) * 1000 },
    // Los momentos del día. Volver a la mañana, o a algo que ya ha pasado, es empezar otro día
    ir(k) { const d = { manana: -4.6 * 3600, directo: -3, final: 4 * TURNO, tarde: 5 * TURNO + 900 }[k]; if (T() > abre(delDia(dia).base) + d * 1000) dia++; adelanto = abre(delDia(dia).base) + d * 1000 - Date.now(); pagar() },
    A: {
      granPremio: async () => ver(),
      carrerasApostar: async (s, kind, a, b, stake) => {
        const { g, i, x } = de(s), camp = kind === 'campeon', [p, q] = kind === 'pareja' ? [Math.min(a, b), Math.max(a, b)] : [a, null]
        const odds = camp ? g.campeon.find((e) => e.quien === a).odds : kind === 'pareja' ? x.parejas.find((y) => y[0] === p && y[1] === q)?.[2] : x.corren[a - 1][kind]
        if (T() >= (camp ? abre(g.base) : cierra(x)) || (i === 4 && !camp && !pagada(g.base + 2))) throw new Error('Ya no se admiten apuestas en esta carrera')
        if (stake > saldo) throw new Error('No te llegan las piñitas')
        if (stake * odds > PREMIO_MAX) throw new Error('El premio máximo es de 1.000 piñitas: apuesta un poco menos')
        const ya = mias.filter((m) => m.slot === s && (m.kind === 'campeon') === camp)
        if (ya.length >= MAX_APUESTAS) throw new Error('Como mucho, 3 apuestas por carrera')
        if (ya.some((m) => m.kind === kind && m.a === p && m.b === q)) throw new Error('Esa ya la tienes apostada')
        saldo -= stake; mias.push({ id: ++id, dia, slot: s, who: ME, kind, a: p, b: q, stake, odds, regalo: quedan() > 0, payout: null })
        return { odds, saldo, quedan: quedan(), apuestas: camp ? [] : ver().carreras[i].apuestas }
      },
    },
  }
}
