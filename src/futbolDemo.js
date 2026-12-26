import { COMIENZA, EN_COPA, MAX_APUESTAS, PREMIO_MAX, PREVIA, REGALOS, TURNO, acierta, esCopa, horario, premio, sinPartido } from './futbol'
import { azar } from './carrerasPista'

// Servidor de mentira para los ensayos (/?futbol=1 y, con la liga y la copa, /?futbol=champions): las mismas cuentas que supabase/095_futbol.sql y
// 098_futbol_copa.sql, en la memoria del móvil. No guarda nada. copa: con clubes; el reloj es entonces el de verdad (hora de Madrid en invierno).
const HORA = 3600e3, DIA = 24 * HORA, T0 = TURNO * 1000
const suma = (l) => l.reduce((a, b) => a + b, 0), cuota = (p) => { const k = p > 0.1 ? 100 : 10; return p * 1.1 > 1 ? null : Math.min(100, Math.floor(k / p + 1e-9) / k) }
const FACT = [1, 1, 2, 6, 24, 120]
function goles(d) { // probabilidad de cada marcador si un equipo le saca d al otro
  const la = 1.95 * Math.exp(d), lb = 1.95 * Math.exp(-d), G = []
  for (let i = 0; i <= 5; i++) for (let j = 0; j <= 5; j++) if (i + j <= 7) G.push([i, j, (la ** i / FACT[i]) * (lb ** j / FACT[j])])
  const Z = suma(G.map((x) => x[2])); return G.map(([i, j, p]) => [i, j, p / Z])
}
export function servidorFutbol({ gente, ME, copa = false }) {
  const raiz = Math.floor(Math.random() * 1e6), inicio = Date.now(), partidos = {}, mias = [], N = gente.length
  let adelanto = 0, saldo = 500, id = 0
  const T = () => Date.now() + adelanto, slotDe = (t) => (copa ? Math.floor(t / T0) : raiz + Math.floor((t - inicio) / T0)), abre = (s) => (copa ? s * T0 : inicio + (s - raiz) * T0)
  const quedan = () => Math.max(0, REGALOS - mias.length), iso = (t) => new Date(t).toISOString(), dado = (...n) => azar(n.reduce((a, b) => (Math.imul(a, 31) + b) | 0, raiz + 7))

  // ---------- la liga y la copa ----------
  const fase = (s) => { if (!copa) return { comp: null }; const dia = Math.floor((s * T0 + HORA) / DIA), h = (dia * DIA + 20 * HORA + 20 * 60e3) / T0, o = s - h; return { dia, h, comp: o >= -COMIENZA && o < -PREVIA ? 'liga' : o >= -PREVIA && o < 0 ? 'previa' : o >= 0 && o < 4 ? 'cuartos' : o === 4 || o === 5 ? 'semis' : o === 6 ? 'final' : o === 7 ? 'gala' : 'amistoso', j: o >= -COMIENZA && o < -PREVIA ? o + COMIENZA : o >= 0 && o <= 7 ? o : null } }
  const forma = (dia, e) => dado(dia, e, 5)(), ventaja = (dia, a, b) => 0.65 * (forma(dia, a) - forma(dia, b)), nota = (f) => ({ ...f, fecha: new Date(f.dia * DIA).toISOString().slice(0, 10) })
  const orden = (dia) => { const r = dado(dia, 99); return gente.map((_, i) => [r(), i + 1]).sort((a, b) => a[0] - b[0]).map((x) => x[1]) }
  const par = (o, j) => { const J = Math.floor(j / 7), p = j % 7; return p ? [o[(J + p) % 13], o[(J - p + 13) % 13]] : [o[13], o[J]] }
  const jugados = (f, s) => Math.max(0, Math.min(91, s - (f.h - COMIENZA)))
  function tabla(f, n) {
    const o = orden(f.dia), t = gente.map((_, i) => [i + 1, 0, 0, 0, 0, 0, 0, 0])
    for (let j = 0; j < n; j++) { const p = par(o, j), { a, b } = partido(f.h - COMIENZA + j).res, g = [a.length, b.length]; p.forEach((e, i) => { const x = t[e - 1], y = g[i], z = g[1 - i]; x[1]++; x[y > z ? 2 : y === z ? 3 : 4]++; x[5] += y; x[6] += z; x[7] += y > z ? 3 : y === z ? 1 : 0 }) }
    return t.sort((a, b) => b[7] - a[7] || b[5] - b[6] - a[5] + a[6] || b[5] - a[5] || o.indexOf(a[0]) - o.indexOf(b[0]))
  }
  const dias = {}
  const ocho = (f) => (dias[f.dia] ||= (() => {
    const t = tabla(f, 91).slice(0, EN_COPA).map((x) => x[0]), q = [0, 7, 3, 4, 1, 6, 2, 5].map((i) => t[i]), P = q.map((a) => q.map((b) => suma(goles(ventaja(f.dia, a, b)).map(([i, j, p]) => (i > j ? p : i === j ? p / 2 : 0)))))
    const v1 = q.map((_, i) => P[i][i ^ 1]), v2 = q.map((_, i) => v1[i] * suma(q.map((_, j) => (j >> 2 === i >> 2 && j >> 1 !== i >> 1 ? v1[j] * P[i][j] : 0)))), v3 = q.map((_, i) => v2[i] * suma(q.map((_, j) => (j >> 2 !== i >> 2 ? v2[j] * P[i][j] : 0))))
    return { cuartos: q, cuotas: v3.map(cuota), liga: t[0] }
  })())
  function cuadro(f, s = slotDe(T())) {
    if (s < f.h - PREVIA) return null; const res = []
    for (let i = 0; i < 7 && T() >= abre(f.h + i) + horario('final').pago * 1000; i++) { const { a, b, pasa } = partido(f.h + i).res; res.push([a.length, b.length, cruce(f.h + i)[pasa - 1]]) }
    return { dia: nota(f).fecha, h: f.h, ...ocho(f), copa: res[6]?.[2] ?? null, res, cierra: iso(abre(f.h) + 80000), apuestas: apuestas(f.h + 7) }
  }
  function cruce(s) {
    const f = fase(s); if (f.comp === 'liga') return par(orden(f.dia), f.j); if (f.comp === 'amistoso') { const r = dado(s, 3), a = 1 + Math.floor(r() * N); return [a, 1 + ((a + Math.floor(r() * (N - 1))) % N)] }
    if (!esCopa(f.comp)) return null; const q = (i) => cruce(f.h + i)[partido(f.h + i).res.pasa - 1]
    return f.comp === 'cuartos' ? ocho(f).cuartos.slice(f.j * 2, f.j * 2 + 2) : f.comp === 'semis' ? [q((f.j - 4) * 2), q((f.j - 4) * 2 + 1)] : [q(4), q(5)]
  }

  // ---------- un partido ----------
  function partido(s) {
    if (partidos[s]) return partidos[s]
    const F = fase(s), eq = cruce(s), caps = eq?.map((e) => gente[e - 1].id), r = azar(s * 97 + 41 + (copa ? raiz : 0)), f = [], quienes = gente.filter((p) => !caps?.includes(p.id)).map((p) => [r(), p.id]).sort((a, b) => a[0] - b[0]).slice(0, caps ? 8 : 10).map((x) => x[1])
    if (caps) { quienes.splice(4, 0, caps[0]); quienes.push(caps[1]) } for (let i = 0; i < 10; i++) f.push(r()); if (caps && F.comp !== 'amistoso') { f[4] = forma(F.dia, eq[0]); f[9] = forma(F.dia, eq[1]) }
    const w = f.map((x, i) => [0.06, 0.55, 1, 1, 1.9][i % 5] * Math.exp(1.2 * (x - 0.5))), W = [suma(w.slice(0, 5)), suma(w.slice(5))], sh = w.map((x, i) => x / W[i < 5 ? 0 : 1]), esC = esCopa(F.comp)
    const G = goles(esC ? ventaja(F.dia, ...eq) : (1.9 * (suma(f.slice(0, 5)) - suma(f.slice(5)))) / 5 + (F.comp === 'liga' ? 0.4 * ventaja(F.dia, ...eq) : 0))
    const p = (q) => suma(G.filter(q).map((x) => x[2])), x0 = p((x) => x[0] === x[1]), mas = esC ? x0 / 2 : 0, gana = [esC ? null : cuota(x0), cuota(p((x) => x[0] > x[1]) + mas), cuota(p((x) => x[0] < x[1]) + mas)]
    const juegan = quienes.map((quien, i) => ({ n: i + 1, quien, f: 1 + Math.floor(f[i] * 5), gol: cuota(1 - suma(G.map((x) => x[2] * (1 - sh[i]) ** x[i < 5 ? 0 : 1]))) })), marcadores = G.map(([a, b, q]) => [a, b, cuota(q)])
    let z = r(); const [ga, gb] = G.find((x) => (z -= x[2]) < 0) || G[0], mete = (o) => { let y = r(); for (let i = 0; i < 5; i++) if ((y -= sh[o + i]) < 0) return o + i + 1; return o + 5 }
    const res = { a: Array.from({ length: ga }, () => mete(0)), b: Array.from({ length: gb }, () => mete(5)), semilla: Math.floor(r() * 2147483647) }; if (esC) res.pasa = ga > gb ? 1 : ga < gb ? 2 : r() < 0.5 ? 1 : 2
    // el resto del grupo va apostando
    const ap = gente.filter((q) => q.id !== ME && r() < 0.6).map((q) => { const kind = ['gana', 'gana', 'gol', 'gol', 'marcador'][Math.floor(r() * 5)], a = Math.floor(r() * 3), m = marcadores[Math.floor(r() * marcadores.length)], j = juegan[[1, 2, 3, 4, 6, 7, 8, 9][Math.floor(r() * 8)]], st = [10, 10, 20, 50][Math.floor(r() * 4)], x = r() * 70; return kind === 'gana' ? { who: q.id, kind, a, b: null, odds: gana[a], stake: st, x } : kind === 'gol' ? { who: q.id, kind, a: j.n, b: null, odds: j.gol, stake: st, x } : { who: q.id, kind, a: m[0], b: m[1], odds: m[2], stake: 10, x } }).filter((b) => b.odds && b.odds < 40)
    return (partidos[s] = { eq, juegan, gana, marcadores, res, ap })
  }
  // Las largas del resto: las de la liga van en el turno de la previa y las de la copa en el de la entrega
  const largas = {}
  const deLargas = (s) => (largas[s] ||= (() => { const f = fase(s), r = dado(s, 21), q = f.comp === 'gala' && ocho(f); return gente.filter((p) => p.id !== ME && r() < 0.55).map((p) => { const i = Math.floor(r() * (q ? 8 : N)); return { who: p.id, kind: q ? 'copa' : 'liga', a: q ? q.cuartos[i] : i + 1, b: null, stake: [10, 10, 20][Math.floor(r() * 3)], odds: q ? q.cuotas[i] : 14, x: q ? -1200 + r() * 1100 : -1e9 } }).filter((b) => b.odds && b.odds < 60) })())
  const pagar = () => mias.forEach((b) => {
    const f = fase(b.slot), larga = b.kind === 'liga' || b.kind === 'copa'; if (b.payout != null || T() < abre(b.slot) + (larga ? 8 : horario(f.comp).pago) * 1000) return
    b.payout = (larga ? b.a === cuadro(f, f.h + 9)[b.kind] : acierta(b, partido(b.slot).res)) ? premio(b) : 0; saldo += b.payout
  })
  const apuestas = (s) => { const x = (T() - abre(s)) / 1000, f = fase(s), l = sinPartido(f.comp) ? deLargas(s).filter((b) => b.kind === 'liga' || b.x < (T() - abre(f.h)) / 1000) : partido(s).ap.filter((b) => b.x < x); return [...l, ...mias.filter((b) => b.slot === s)].map(({ who, kind, a, b, stake, odds, regalo = false }) => ({ who, kind, a, b, stake, odds, regalo })) }
  return {
    saldo: () => saldo,
    // Para no esperar: a dos segundos de que se cierre, o al siguiente si ya ha acabado
    saltar() { const s = slotDe(T()), x = (T() - abre(s)) / 1000, H = horario(fase(s).comp); adelanto += (!sinPartido(fase(s).comp) && x < H.apuesta - 2 ? H.apuesta - 2 - x : x > H.saque || sinPartido(fase(s).comp) ? TURNO - x + 0.05 : 0) * 1000; pagar() },
    // Solo con copa: al partido o de hoy (los turnos contados desde que empieza la copa)
    ir(o, seg = 0.05) { const f = fase(slotDe(T())); adelanto += abre(f.h + o) + seg * 1000 - T(); pagar() },
    // A los penaltis de la primera eliminatoria que los tenga; si hoy no hay ninguna, prueba con otro día
    aPenaltis() { for (let i = 0; i < 30; i++) { const f = fase(slotDe(T())); for (let j = 0; j < 7; j++) { const { a, b } = partido(f.h + j).res; if (a.length === b.length) return this.ir(j, horario('final').saque + 104) } adelanto += DIA } },
    A: {
      futbol: async () => {
        pagar(); const s = slotDe(T()), f = fase(s), sin = sinPartido(f.comp), c = sin ? {} : partido(s)
        return structuredClone({ on: true, now: iso(T()), slot: s, abre: iso(abre(s)), quedan: quedan(), comp: f.comp, j: f.j, h: f.h, eq: c.eq, clubes: copa ? gente.map((p) => p.id) : null, cuadro: sin || esCopa(f.comp) ? cuadro(f) : null,
          juegan: c.juegan, gana: c.gana, marcadores: c.marcadores, apuestas: apuestas(s), res: !sin && T() >= abre(s) + horario(f.comp).apuesta * 1000 ? c.res : null,
          ultimos: [1, 2, 3, 4].map((k) => s - k).filter((x) => !sinPartido(fase(x).comp)).map((x) => { const { eq, res: { a, b, pasa } } = partido(x); return [x, a.length, b.length, eq?.[0], eq?.[1], pasa || (a.length > b.length ? 1 : a.length < b.length ? 2 : 0)] }),
          mias: mias.filter((b) => b.payout != null).slice(-5).reverse().map((b) => ({ slot: b.slot, kind: b.kind, stake: b.stake, payout: b.payout, a: b.a, b: b.b, copa: esCopa(fase(b.slot).comp), eq: b.kind === 'liga' || b.kind === 'copa' ? null : partido(b.slot).eq, quien: b.kind === 'gol' ? partido(b.slot).juegan[b.a - 1].quien : null })) })
      },
      liga: async () => {
        const s = slotDe(T()), f = fase(s), n = jugados(f, s), o = orden(f.dia), m = s < f.h - COMIENZA ? f : fase(f.h + 360), g = {}, ayer = [1, 2, 3].map((i) => fase(f.h - 360 * i))
        for (let j = 0; j < n; j++) { const p = partido(f.h - COMIENZA + j); [...p.res.a, ...p.res.b].forEach((d) => { const q = p.juegan[d - 1].quien; g[q] = (g[q] || 0) + 1 }) }
        return structuredClone({ on: true, now: iso(T()), dia: nota(f).fecha, h: f.h, slot: s, clubes: gente.map((p) => p.id), pares: Array.from({ length: 91 }, (_, j) => par(o, j)), res: Array.from({ length: n }, (_, j) => { const { a, b } = partido(f.h - COMIENZA + j).res; return [a.length, b.length] }), tabla: tabla(f, n),
          goles: Object.entries(g).map(([q, x]) => [+q, x]).sort((a, b) => b[1] - a[1]).slice(0, 5), cuadro: cuadro(f), larga: { slot: m.h - PREVIA, dia: nota(m).fecha, cierra: iso(abre(m.h - COMIENZA)), cuota: cuota(1 / N), apuestas: apuestas(m.h - PREVIA) }, enjuego: s >= f.h - COMIENZA && s < f.h ? apuestas(f.h - PREVIA) : null,
          historia: [f, ...ayer].filter((x) => s >= x.h - PREVIA).map((x) => { const c = cuadro(x, x.h + 9); return [nota(x).fecha, c.liga, x === f ? c.copa : partido(x.h + 6).eq[partido(x.h + 6).res.pasa - 1]] }) })
      },
      futbolApostar: async (s, kind, a, b, stake) => {
        const f = fase(s), larga = kind === 'liga' || kind === 'copa', c = larga ? null : partido(s), y = kind === 'marcador' ? b : null, q = kind === 'copa' && ocho(f), ya = mias.filter((m) => m.slot === s)
        const odds = kind === 'liga' ? cuota(1 / N) : q ? q.cuotas[q.cuartos.indexOf(a)] : kind === 'gana' ? c.gana[a] : kind === 'gol' ? c.juegan[a - 1].gol : c.marcadores.find((m) => m[0] === a && m[1] === b)?.[2]
        if (T() >= (kind === 'liga' ? abre(f.h - COMIENZA) : kind === 'copa' ? abre(f.h) + 80000 : abre(s) + horario(f.comp).apuesta * 1000)) throw new Error('Ya no se admiten apuestas en este partido')
        if (stake > saldo) throw new Error('No te llegan las piñitas')
        if (stake * odds > PREMIO_MAX) throw new Error('El premio máximo es de 1.000 piñitas: apuesta un poco menos')
        if (ya.length >= MAX_APUESTAS) throw new Error('Como mucho, 3 apuestas')
        if (ya.some((m) => m.kind === kind && m.a === a && m.b === y)) throw new Error('Esa ya la tienes apostada')
        saldo -= stake; mias.push({ id: ++id, slot: s, who: ME, kind, a, b: y, stake, odds, regalo: quedan() > 0, payout: null }); return { odds, saldo, quedan: quedan(), apuestas: apuestas(s) }
      },
    },
  }
}
