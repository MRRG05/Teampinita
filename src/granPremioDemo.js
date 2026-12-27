import { MAX_APUESTAS, PAGO, PREMIO_MAX, REGALOS, TURNO, acierta, premio, tiempos } from './carreras'
import { azar } from './carrerasPista'
import { BOTE, PASAN, PISTA, PUNTOS, RONDAS } from './granPremio'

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
  // Las de fuera de hora: cuando se junta lo que cuesta, sale una de coches en ese momento. Su número va aparte del de los turnos
  const EXTRA = 1e9, extras = [], lejos = 36e5
  let hucha = [{ who: 9, n: 20 }, { who: 13, n: 10 }]; const puesto = [{ t: hoy0 - 6 * lejos, n: PISTA.meta }]
  function abrePista() {
    const r = azar(suerte + 31 * (extras.length + 1)), quienes = gente.map((p) => [r(), p.id]).sort((a, b) => a[0] - b[0]).slice(0, 8).map((x) => x[1]), w = quienes.map(() => Math.exp(1.7 * r())), W = w.reduce((a, b) => a + b, 0), top = w.map(() => 0)
    primeros(w, 3, (o, p) => o.forEach((j) => { top[j] += p })); const dos = (a, b) => ((w[a] / W) * w[b]) / (W - w[a]), corren = w.map((x, j) => ({ n: j + 1, quien: quienes[j], gana: cuota(x / W), podio: cuota(top[j]) }))
    const ap = gente.filter((p) => p.id !== ME && r() < 0.3).map((p) => { const c = corren[Math.floor(r() * 8)]; return { who: p.id, kind: 'gana', a: c.n, b: null, odds: c.gana, stake: 10, x: 5 + 70 * r() } }).filter((b) => b.odds && b.stake * b.odds <= PISTA.premio)
    extras.push({ slot: EXTRA + extras.length * 2 + 1 + 2 * (suerte % 48), t: T(), dia, tipo: 'coches', extra: true, corren, parejas: I(8).flatMap((a) => I(8).filter((b) => b > a).map((b) => [a + 1, b + 1, cuota(dos(a, b) + dos(b, a))])), orden: llegan(w, r), semilla: Math.floor(r() * 2147483647), ap, por: hucha.map((y) => y.who) })
    puesto.push({ t: T(), n: PISTA.meta }); hucha = []
  }
  // El bote de cada día: lo de la casa, lo que se ha puesto desde el Gran Premio anterior y lo que no se llevó nadie. Se reparte por igual entre quienes aciertan quién gana la final
  const deQuien = (n) => { const g = delDia(n), f = g.c[4], ok = [...f.ap.filter((b) => b.kind === 'gana' && f.orden[0] === b.a), ...g.apC.filter((b) => b.a === g.tabla[0]), ...mias.filter((b) => b.slot === f.slot && (b.kind === 'campeon' ? b.a === g.tabla[0] : b.kind === 'gana' && b.a === f.orden[0]))]; return [...new Set(ok.map((b) => b.who))] }
  const bote = (n) => { const a = abre(delDia(n).base), antes = abre(delDia(n - 1).base); return BOTE + puesto.filter((y) => y.t >= antes && y.t < a).reduce((s, y) => s + y.n, 0) + (n > 0 && !deQuien(n - 1).length ? bote(n - 1) : 0) }, cobrados = new Set()
  const abre = (s) => (s >= EXTRA ? extras.find((e) => e.slot === s).t : s * TURNO * 1000), cierra = (x) => abre(x.slot) + tiempos(x.tipo).APUESTA * 1000, pagada = (s) => T() >= abre(s) + PAGO * 1000
  const de = (s) => { if (s >= EXTRA) return { x: extras.find((e) => e.slot === s), i: 5 }
     const n = Math.round((abre(s) - hoy0) / 864e5 - 0.005), g = delDia(n); return { g, i: s - g.base, x: g.c[s - g.base] } }
  const pagar = () => mias.forEach((b) => { if (b.payout != null || !pagada(b.slot)) return; const { g, i, x } = de(b.slot); b.payout = (b.kind === 'campeon' ? g.tabla[0] === b.a : acierta(RONDAS[i].semi ? 'semi' : x.tipo, b, x.orden)) ? premio(b) : 0; saldo += b.payout })
  const reparte = () => { for (let n = 0; n <= dia; n++) if (!cobrados.has(n) && pagada(delDia(n).base + 4)) { cobrados.add(n); const q = deQuien(n); if (q.includes(ME)) saldo += Math.floor(bote(n) / q.length) } }
  const quedan = () => Math.max(0, REGALOS - mias.filter((b) => b.dia === dia && b.slot < EXTRA).length), limpia = ({ who, kind, a, b = null, stake, odds, regalo = false, payout = null }) => ({ who, kind, a, b, stake, odds, regalo, payout })
  // El Mundial: lo de hoy cuenta cuando acaba la final. Se inventan dos días anteriores
  function mundial() { const m = Object.fromEntries(gente.map((p) => [p.id, { quien: p.id, puntos: 0, copas: 0 }])); for (let n = -2; n <= dia; n++) { const g = delDia(n); if (pagada(g.base + 4)) g.tabla.forEach((q, i) => { m[q].puntos += PUNTOS[i]; if (!i) m[q].copas++ }) } return Object.values(m).sort((a, b) => b.puntos - a.puntos || b.copas - a.copas) }
  const ver = (dd = dia) => {
    pagar(); reparte(); const dia = dd, g = delDia(dia), t = T(), ya = pagada(g.base + 4), e = extras.at(-1), va = e && t < e.t + TURNO * 1000 && e, fin = abre(g.base + 5), suyas = (s, c) => mias.filter((b) => b.slot === s && (b.kind === 'campeon') === c).map(limpia)
    return structuredClone({ on: true, dia, ayer: dia ? dia - 1 : null, now: iso(t), abre: iso(abre(g.base)), fin: iso(fin), quedan: quedan(), mundial: mundial(),
      bote: { total: bote(dia), para: ya ? deQuien(dia) : null, sigue: ya ? bote(dia + 1) : null },
      pista: { hucha, quedan: Math.max(0, PISTA.dia - extras.filter((y) => y.dia === dia).length), cerrada: (t > abre(g.base) - 15 * 6e4 && t < fin) || t > fin + 4.5 * lejos,
        va: va ? { slot: va.slot, tipo: va.tipo, extra: true, por: va.por, abre: iso(va.t), cierra: iso(cierra(va)), corren: va.corren, parejas: va.parejas, apuestas: [...va.ap.filter((b) => va.t + b.x * 1000 < t).map(limpia), ...suyas(va.slot, false)], res: t >= cierra(va) ? { orden: va.orden, semilla: va.semilla } : null } : null },
      carreras: g.c.map((x, i) => { const se = i < 4 || pagada(g.base + 2); return { slot: x.slot, tipo: x.tipo, abre: iso(abre(x.slot)), cierra: iso(cierra(x)), corren: se ? x.corren : null, parejas: se ? x.parejas : null, apuestas: se ? [...x.ap.filter((b) => abre(x.slot) + b.x * 1000 < t).map(limpia), ...suyas(x.slot, false)] : [], res: t >= cierra(x) ? { orden: x.orden, semilla: x.semilla } : null } }),
      campeon: { cuotas: g.campeon, apuestas: [...g.apC.filter((b) => abre(g.base) + b.x * 1000 < t).map(limpia), ...suyas(g.base + 4, true)] } })
  }
  return {
    saldo: () => { pagar(); reparte(); return saldo },
    // Para no esperar, dentro de una carrera: a dos segundos de que se cierre, o a la siguiente si ya ha acabado
    saltar() { const e = extras.at(-1); if (e && T() < e.t + TURNO * 1000) { const x = (T() - e.t) / 1000, { APUESTA, SALIDA } = tiempos('coches'); adelanto += (x < APUESTA - 2 ? APUESTA - 2 - x : x > SALIDA ? TURNO - x + 0.05 : 0) * 1000; return }
      const s = Math.floor(T() / 1000 / TURNO), { APUESTA, SALIDA } = tiempos(s % 2 ? 'coches' : 'renos'), x = (T() - abre(s)) / 1000; adelanto += (x < APUESTA - 2 ? APUESTA - 2 - x : x > SALIDA ? TURNO - x + 0.05 : 0) * 1000 },
    // Los momentos del día. Volver a la mañana, o a algo que ya ha pasado, es empezar otro día
    ir(k) { const d = { manana: -4.6 * 3600, directo: -3, final: 4 * TURNO, tarde: 5 * TURNO + 900 }[k]; if (T() > abre(delDia(dia).base) + d * 1000) dia++; adelanto = abre(delDia(dia).base) + d * 1000 - Date.now(); pagar(); reparte() },
    A: {
      granPremio: async () => ver(), granPremioDia: async (n) => ver(n),
      pistaPoner: async (n) => {
        const y = ver().pista, llevan = hucha.reduce((s, x) => s + x.n, 0), pone = Math.min(n, PISTA.meta - llevan)
        if (y.cerrada || y.va || !y.quedan) throw new Error('Ahora mismo no se puede abrir la pista')
        if (pone > saldo) throw new Error('No te llegan las piñitas')
        saldo -= pone; const mio = hucha.find((x) => x.who === ME); if (mio) mio.n += pone; else hucha.push({ who: ME, n: pone })
        if (llevan + pone >= PISTA.meta) abrePista()
        return ver()
      },
      gpApostar: async (s, kind, a, b, stake) => {
        const { g, i, x } = de(s), camp = kind === 'campeon', [p, q] = kind === 'pareja' ? [Math.min(a, b), Math.max(a, b)] : [a, null]
        const odds = camp ? g.campeon.find((e) => e.quien === a).odds : kind === 'pareja' ? x.parejas.find((y) => y[0] === p && y[1] === q)?.[2] : x.corren[a - 1][kind]
        if (T() >= (camp ? abre(g.base) : cierra(x)) || (i === 4 && !camp && !pagada(g.base + 2))) throw new Error('Ya no se admiten apuestas en esta carrera')
        if (stake > saldo) throw new Error('No te llegan las piñitas')
        if (stake * odds > (x.extra ? PISTA.premio : PREMIO_MAX) || (x.extra && stake > PISTA.apuesta)) throw new Error(`El premio máximo es de ${x.extra ? PISTA.premio : '1.000'} piñitas: apuesta un poco menos`)
        const ya = mias.filter((m) => m.slot === s && (m.kind === 'campeon') === camp)
        if (ya.length >= MAX_APUESTAS) throw new Error('Como mucho, 3 apuestas por carrera')
        if (ya.some((m) => m.kind === kind && m.a === p && m.b === q)) throw new Error('Esa ya la tienes apostada')
        saldo -= stake; mias.push({ id: ++id, dia, slot: s, who: ME, kind, a: p, b: q, stake, odds, regalo: !x.extra && quedan() > 0, payout: null })
        return { odds, saldo, quedan: quedan(), apuestas: camp ? [] : x.extra ? ver().pista.va.apuestas : ver().carreras[i].apuestas }
      },
    },
  }
}
