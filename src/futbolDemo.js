import { CAMPO, COPA_EN, EN_COPA, FINAL, GALA, JORNADAS, MAX_APUESTAS, PARTIDOS, PREMIO_MAX, REGALOS, TURNO, acierta, campoDe, esCopa, horario, idLiga, jLiga, premio, sinPartido, turnoDe } from './futbol'
import { azar } from './carrerasPista'
import { BECARIO, CLAUSULA, JUGADORES, PRECIO, TOPE, TOPE_CLAUSULAS, esGente, nivelDe } from './futbolJugadores'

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
  let adelanto = 0, saldo = copa ? 900 : 500, id = 0
  const T = () => Date.now() + adelanto, slotDe = (t) => (copa ? Math.floor(t / T0) : raiz + Math.floor((t - inicio) / T0)), abre = (s) => (copa ? turnoDe(s) * T0 : inicio + (s - raiz) * T0)
  const quedan = () => Math.max(0, REGALOS - mias.length), iso = (t) => new Date(t).toISOString(), dado = (...n) => azar(n.reduce((a, b) => (Math.imul(a, 31) + b) | 0, raiz + 7)), pasado = (s, seg) => T() >= abre(s) + seg * 1000

  // ---------- la liga y la copa ----------
  const fase = (s) => {
    if (!copa) return { comp: null }
    const v = turnoDe(s), dia = Math.floor((v * T0 + HORA) / DIA), l = (dia * DIA + 15 * HORA + 36 * 60e3) / T0, h = (dia * DIA + 20 * HORA) / T0, o = v - h, i = COPA_EN.indexOf(o)
    if (v >= l && v < l + JORNADAS) return { dia, l, h, comp: 'liga', j: jLiga(l, s, v === l + JORNADAS - 1 ? tele(dia, l) : 3) }
    return { dia, l, h, comp: s !== v ? 'cerrado' : o === 0 ? 'previa' : i >= 0 ? (i < 4 ? 'cuartos' : i < 6 ? 'semis' : i === 6 ? 'tercero' : 'final') : [5, 8, 10, 13].includes(o) ? 'prensa' : o === GALA ? 'gala' : 'cerrado', j: i >= 0 ? i : null }
  }

  // ---------- los equipos propios y el mercado ----------
  // Tres mercados alrededor del día del ensayo: la noche de antes (hasta las 15:00), esta noche y pasado mañana. En los dos últimos se puede robar
  const hoy = Math.floor((Date.now() + HORA) / DIA), VENTANAS = [-1, 0, 2].map((k, i) => ({ n: i + 1, abre: (hoy + k) * DIA + 21 * HORA, cierra: (hoy + k + 1) * DIA + 14 * HORA, robos: i > 0 }))
  const PROPIAS = { Claudia: ['Las Gritonas FC', 'GRI', '📣', '#7a3fc9', '#ffcf33', '#23283a', 'rayas'], Pablo: ['Diván Athletic', 'DIV', '👻', '#23283a', '#ffffff', '#23283a', 'aros'], Carmen: ['Chiringuito Unido', 'CHI', '🦐', '#19b5a5', '#ffcf33', '#ffffff', 'mitad'], Antonio: ['Los Mangueras', 'MAN', '🔥', '#e0243a', '#ffffff', '#23283a', 'banda'], Mabel: ['Paracetamol City', 'PAR', '💀', '#8fe04a', '#ffffff', '#12924f', 'liso'] }
  const equipos = {}, marcas = {}, fichajes = [], onces = {}, visto = {}, dalE = azar(raiz + 12), suma2 = (l) => suma(l.map(nivelDe)), hueco = (id) => 4 - equipos[id].length
  gente.forEach((p, i) => { equipos[p.id] = [gente[(i + 1) % N].id, gente[(i + 4) % N].id, 1001 + i, 1015 + i].map((jug) => ({ jug, clausula: 250 })); const m = PROPIAS[p.name]; if (m) marcas[p.id] = Object.fromEntries(['name', 'abr', 'escudo', 'c', 'c2', 'p', 'dibujo'].map((k, j) => [k, m[j]])) })
  const propios = (t) => copa && t >= VENTANAS[0].abre, ventana = () => VENTANAS.find((v) => T() < v.cierra), sitio = (j) => (esGente(j) ? 1.5 : JUGADORES[j].pos ?? 1.6)
  const once = (id) => [...[...equipos[id].map((f) => f.jug), ...Array(hueco(id)).fill(BECARIO)].sort((a, b) => sitio(a) - sitio(b) || a - b), id]
  const onceDe = (dia, l) => (propios(abre(l)) ? (onces[dia] ||= (mueve(), gente.map((p) => once(p.id)))) : null) // los de cada club ese día, fijados la primera vez que hacen falta
  // Un fichaje, con las mismas reglas que futbol_fichar. Devuelve el error, si lo hay
  function ficha(v, quien, jug, de, por, at = T()) {
    const eq = equipos[quien], suyo = eq.find((f) => f.jug === por), otros = eq.filter((f) => f !== suyo), van = fichajes.filter((f) => f.ventana === v.n)
    if (eq.some((f) => f.jug === jug)) return 'Ya juega en tu equipo'
    if (otros.length >= 4) return 'Tu equipo está completo: elige quién sale'
    if (suma2(otros.map((f) => f.jug)) + nivelDe(jug) > TOPE) return `Te pasas de ${TOPE} estrellas`
    let precio = PRECIO[nivelDe(jug)]
    if (!de) { if (!esGente(jug) && Object.values(equipos).flat().some((f) => f.jug === jug)) return 'Se te han adelantado: ya tiene equipo' }
    else {
      if (!v.robos) return 'En la primera ventana no se roba'
      if (van.some((f) => f.quien === quien && f.de)) return 'Ya has robado a alguien en esta ventana'
      if (van.some((f) => f.de === de)) return 'A ese club ya le han quitado a alguien en esta ventana'
      if (van.some((f) => f.quien === de && f.jug === jug)) return 'Acaba de llegar: en esta ventana no se le puede robar'
      precio = equipos[de].find((f) => f.jug === jug)?.clausula; if (!precio) return 'Se te han adelantado: ya no está en ese club'
    }
    if (quien === ME && saldo < precio) return 'No te llegan las piñitas'
    if (de) equipos[de] = equipos[de].filter((f) => f.jug !== jug); if (quien === ME) saldo -= precio; if (de === ME) saldo += precio
    equipos[quien] = [...otros, { jug, clausula: Math.max(CLAUSULA[0], Math.min(suyo?.clausula ?? 250, TOPE_CLAUSULAS - suma(otros.filter((f) => !esGente(f.jug)).map((f) => f.clausula)))) }]
    fichajes.unshift({ id: fichajes.length + 1, ventana: v.n, quien, jug, de: de || null, por: por || null, precio, at: iso(at) })
    // los días que no han empezado se vuelven a echar con el equipo nuevo
    for (const s of Object.keys(partidos)) if (abre(+s) > T()) delete partidos[s]; for (const x of [onces, dias, teles, largas]) for (const q of Object.keys(x)) { const t = x === largas ? abre(+q) : q * DIA + 15.6 * HORA; if (t > T()) delete x[q] }
  }
  // Los demás también se mueven: unos cuantos al abrir y otro de vez en cuando
  function mueve() {
    const libre = (n) => Object.keys(JUGADORES).map(Number).filter((j) => j !== BECARIO && nivelDe(j) === n && !Object.values(equipos).flat().some((f) => f.jug === j)), de = (l) => l[Math.floor(dalE() * l.length)], resto = gente.filter((p) => p.id !== ME)
    const peor = (id) => [...equipos[id]].sort((a, b) => nivelDe(a.jug) - nivelDe(b.jug))[0]?.jug
    const compra = (v, at) => { const q = de(resto).id, j = de(libre(de([3, 4, 4, 5]))); if (j) ficha(v, q, j, null, hueco(q) ? null : peor(q), at) }
    const roba = (v, at) => { const q = de(resto).id, a = de(resto.filter((p) => p.id !== q)).id, j = de(equipos[a].filter((f) => !esGente(f.jug) && nivelDe(f.jug) > 2)); if (j) ficha(v, q, j.jug, a, hueco(q) ? null : peor(q), at) }
    for (const v of VENTANAS) {
      const t = T(); if (t < v.abre) break; const ya = visto[v.n] || 0, fin = t >= v.cierra; if (fin && ya > 99) continue
      if (!ya) for (let i = 0; i < 7; i++) (v.robos && i > 2 ? roba : compra)(v, v.abre + ((Math.min(t, v.cierra) - v.abre) * (i + 1)) / 9)
      else if (!fin && dalE() < 0.4) (v.robos && dalE() < 0.5 ? roba : compra)(v)
      // y a quien ensaya también le quitan a alguien, para que vea cómo es
      if (v.robos && (ya === 2 || (fin && ya < 3))) { const mio = equipos[ME].find((f) => !esGente(f.jug) && !fichajes.some((y) => y.ventana === v.n && y.jug === f.jug)), l = resto.filter((p) => !fichajes.some((f) => f.ventana === v.n && f.de && f.quien === p.id)); if (mio) for (const p of l) if (!ficha(v, p.id, mio.jug, ME, hueco(p.id) ? null : peor(p.id))) break }
      visto[v.n] = fin ? 100 : ya + 1
    }
  }
  const elClub = () => {
    pagar(); if (!propios(T())) return { on: false }; mueve(); const v = ventana(), abierta = !!v && T() >= v.abre, van = fichajes.filter((f) => f.ventana === v?.n)
    return structuredClone({ on: true, now: iso(T()), saldo, ventana: v ? { n: v.n, abre: iso(v.abre), cierra: iso(v.cierra), abierta, robos: v.robos } : null, clubes: gente.map((p) => p.id), marcas, equipos: Object.fromEntries(gente.map((p) => [p.id, [...equipos[p.id]].sort((a, b) => sitio(a.jug) - sitio(b.jug) || a.jug - b.jug).map((f) => ({ ...f, nuevo: abierta && van.some((y) => y.quien === p.id && y.jug === f.jug) }))])),
      robos: van.filter((f) => f.de).map((f) => [f.quien, f.de]), fichajes: fichajes.slice(0, 20) })
  }
  const abrio = () => { const v = ventana(); return v && T() >= v.abre ? v : null }, pega = (txt) => { if (txt) throw new Error(txt) }
  const cuotasLiga = (f) => { if (!propios(abre(f.l))) return gente.map(() => cuota(1 / N)); if (VENTANAS.some((v) => T() < v.cierra && v.abre < abre(f.l))) return null; mueve(); const w = gente.map((p) => Math.exp(0.55 * suma2(once(p.id)))); return w.map((x) => cuota(x / suma(w))) }

  // ---------- la liga y la copa, por dentro ----------
  const forma = (dia, e) => dado(dia, e, 5)(), estrellas = (dia, e) => { const o = onceDe(dia, (dia * DIA + 15 * HORA + 36 * 60e3) / T0); return o ? suma2(o[e - 1]) : 0 }, fuerza = (dia, a, b) => 0.06 * (estrellas(dia, a) - estrellas(dia, b)), ventaja = (dia, a, b) => 0.65 * (forma(dia, a) - forma(dia, b)) + fuerza(dia, a, b), nota = (f) => ({ ...f, fecha: new Date(f.dia * DIA).toISOString().slice(0, 10) })
  const orden = (dia) => { const r = dado(dia, 99); return gente.map((_, i) => [r(), i + 1]).sort((a, b) => a[0] - b[0]).map((x) => x[1]) }
  const par = (o, j) => { const i = j % 91, J = Math.floor(i / 7), p = i % 7, x = p ? [o[(J + p) % 13], o[(J - p + 13) % 13]] : [o[13], o[J]]; return j < 91 ? x : x.reverse() }
  const jugados = (f) => { let n = 0; while (n < JORNADAS && pasado(f.l + n, 210)) n++; return n * 7 }
  const teles = {}, tele = (dia, l) => (teles[dia] ??= (() => { const o = orden(dia), e = tabla({ dia, l }, PARTIDOS - 7)[0][0]; return [0, 1, 2, 3, 4, 5, 6].find((p) => par(o, PARTIDOS - 7 + p).includes(e)) })()), idDe = (f, j) => idLiga(f.l, j, j >= PARTIDOS - 7 ? tele(f.dia, f.l) : 3)
  function tabla(f, n) {
    const o = orden(f.dia), t = gente.map((_, i) => [i + 1, 0, 0, 0, 0, 0, 0, 0])
    for (let j = 0; j < n; j++) { const p = par(o, j), { a, b } = partido(idDe(f, j)).res, g = [a.length, b.length]; p.forEach((e, i) => { const x = t[e - 1], y = g[i], z = g[1 - i]; x[1]++; x[y > z ? 2 : y === z ? 3 : 4]++; x[5] += y; x[6] += z; x[7] += y > z ? 3 : y === z ? 1 : 0 }) }
    return t.sort((a, b) => b[7] - a[7] || b[5] - b[6] - a[5] + a[6] || b[5] - a[5] || o.indexOf(a[0]) - o.indexOf(b[0]))
  }
  const dias = {}
  const ocho = (f) => (dias[f.dia] ||= (() => {
    const t = tabla(f, PARTIDOS).slice(0, EN_COPA).map((x) => x[0]), q = [0, 7, 3, 4, 1, 6, 2, 5].map((i) => t[i]), P = q.map((a) => q.map((b) => suma(goles(ventaja(f.dia, a, b)).map(([i, j, p]) => (i > j ? p : i === j ? p / 2 : 0)))))
    const v1 = q.map((_, i) => P[i][i ^ 1]), v2 = q.map((_, i) => v1[i] * suma(q.map((_, j) => (j >> 2 === i >> 2 && j >> 1 !== i >> 1 ? v1[j] * P[i][j] : 0)))), v3 = q.map((_, i) => v2[i] * suma(q.map((_, j) => (j >> 2 !== i >> 2 ? v2[j] * P[i][j] : 0))))
    return { cuartos: q, cuotas: v3.map(cuota), liga: t[0] }
  })())
  const deCopa = (f, i) => f.h + COPA_EN[i], jugadosCopa = (f) => { let n = 0; while (n < 8 && pasado(deCopa(f, n), 222)) n++; return n }
  // Quién ha marcado en todo el día, de más a menos
  const goleo = (f) => { const g = {}, ids = [...Array.from({ length: jugados(f) }, (_, j) => idDe(f, j)), ...Array.from({ length: jugadosCopa(f) }, (_, i) => deCopa(f, i))]; ids.forEach((s) => { const p = partido(s); [...p.res.a, ...p.res.b].forEach((d) => { const q = p.juegan[d - 1].quien; g[q] = (g[q] || 0) + 1 }) }); return Object.entries(g).map(([q, n]) => [+q, n]).sort((a, b) => b[1] - a[1] || dado(f.dia, a[0], 8)() - dado(f.dia, b[0], 8)()) }
  function cuadro(f) {
    if (jugados(f) < PARTIDOS) return null; const n = jugadosCopa(f), res = Array.from({ length: n }, (_, i) => { const { a, b, pasa } = partido(deCopa(f, i)).res; return [a.length, b.length, cruce(deCopa(f, i))[pasa - 1]] })
    return { dia: nota(f).fecha, l: f.l, h: f.h, ...ocho(f), copa: res[FINAL]?.[2] ?? null, res, cierra: iso(abre(f.h + 1) + 80000), apuestas: apuestas(f.h + GALA), piques: piques(f.dia), goles: n === 8 ? goleo(f).slice(0, 3) : null,
      antes: pasado(f.h + 4, 80) ? null : [1, 2, 3, 4].map((i) => ({ gana: partido(f.h + i).gana.slice(1), apuestas: apuestas(f.h + i) })) }
  }
  const mio = {}, FRASES = { Alvarito: 'Vengo con las pilas puestas', Claudia: '¡¡QUE TIEMBLE EL ESTADIO!!', Pablo: 'Hoy os analizo a todos', Paula: 'Al que pierda, copia', Carmen: 'Traigo la chancla de los domingos', Mario: 'Ni un paso atrás' }
  const piques = (dia) => ({ ...Object.fromEntries(gente.filter((p) => p.id !== ME && FRASES[p.name]).map((p) => [p.id, FRASES[p.name]])), ...(mio[dia] ? { [ME]: mio[dia] } : {}) })
  function cruce(s) {
    const f = fase(s); if (f.comp === 'liga') return par(orden(f.dia), f.j)
    if (!esCopa(f.comp)) return null; const q = (i) => cruce(deCopa(f, i))[partido(deCopa(f, i)).res.pasa - 1], fuera = (i) => cruce(deCopa(f, i))[2 - partido(deCopa(f, i)).res.pasa]
    return f.comp === 'cuartos' ? ocho(f).cuartos.slice(f.j * 2, f.j * 2 + 2) : f.comp === 'semis' ? [q((f.j - 4) * 2), q((f.j - 4) * 2 + 1)] : f.comp === 'tercero' ? [fuera(4), fuera(5)] : [q(4), q(5)]
  }

  // ---------- un partido ----------
  function partido(s) {
    if (partidos[s]) return partidos[s]
    const F = fase(s), eq = cruce(s), caps = eq?.map((e) => gente[e - 1].id), r = azar(s * 97 + 41 + (copa ? raiz : 0)), f = [], quienes = gente.filter((p) => !caps?.includes(p.id)).map((p) => [r(), p.id]).sort((a, b) => a[0] - b[0]).slice(0, caps ? 8 : 10).map((x) => x[1])
    if (caps) { quienes.splice(4, 0, caps[0]); quienes.push(caps[1]) } for (let i = 0; i < 10; i++) f.push(r()); if (caps) { f[4] = forma(F.dia, eq[0]); f[9] = forma(F.dia, eq[1]) }
    const mios = caps && onceDe(F.dia, F.l); if (mios) quienes.splice(0, 10, ...eq.flatMap((e) => mios[e - 1]))
    const w = f.map((x, i) => [0.06, 0.55, 1, 1, 1.9][i % 5] * Math.exp(1.2 * (x - 0.5) + (esGente(quienes[i]) ? 0 : 0.2 * (nivelDe(quienes[i]) - 3)))), W = [suma(w.slice(0, 5)), suma(w.slice(5))], sh = w.map((x, i) => x / W[i < 5 ? 0 : 1]), esC = esCopa(F.comp)
    const G = goles(esC ? ventaja(F.dia, ...eq) : (1.9 * (suma(f.slice(0, 5)) - suma(f.slice(5)))) / 5 + (F.comp === 'liga' ? 0.4 * ventaja(F.dia, ...eq) + 0.6 * fuerza(F.dia, ...eq) : 0))
    const p = (q) => suma(G.filter(q).map((x) => x[2])), x0 = p((x) => x[0] === x[1]), mas = esC ? x0 / 2 : 0, gana = [esC ? null : cuota(x0), cuota(p((x) => x[0] > x[1]) + mas), cuota(p((x) => x[0] < x[1]) + mas)]
    const juegan = quienes.map((quien, i) => ({ n: i + 1, quien, f: 1 + Math.floor(f[i] * 5), gol: cuota(1 - suma(G.map((x) => x[2] * (1 - sh[i]) ** x[i < 5 ? 0 : 1]))) })), marcadores = G.map(([a, b, q]) => [a, b, cuota(q)])
    let z = r(); const [ga, gb] = G.find((x) => (z -= x[2]) < 0) || G[0], mete = (o) => { let y = r(); for (let i = 0; i < 5; i++) if ((y -= sh[o + i]) < 0) return o + i + 1; return o + 5 }
    const res = { a: Array.from({ length: ga }, () => mete(0)), b: Array.from({ length: gb }, () => mete(5)), semilla: Math.floor(r() * 2147483647) }; if (esC) res.pasa = ga > gb ? 1 : ga < gb ? 2 : r() < 0.5 ? 1 : 2
    // el resto del grupo va apostando
    const ap = gente.filter((q) => q.id !== ME && r() < 0.6).map((q) => { const kind = ['gana', 'gana', 'gol', 'gol', 'marcador'][Math.floor(r() * 5)], a = Math.floor(r() * 3), m = marcadores[Math.floor(r() * marcadores.length)], j = juegan[[1, 2, 3, 4, 6, 7, 8, 9][Math.floor(r() * 8)]], st = [10, 10, 20, 50][Math.floor(r() * 4)], x = r() * 70; return kind === 'gana' ? { who: q.id, kind, a, b: null, odds: gana[a], stake: st, x } : kind === 'gol' ? { who: q.id, kind, a: j.n, b: null, odds: j.gol, stake: st, x } : { who: q.id, kind, a: m[0], b: m[1], odds: m[2], stake: 10, x } }).filter((b) => b.odds && b.odds < 40)
    return (partidos[s] = { eq, juegan, gana, marcadores, res, ap })
  }
  // Las largas del resto: las de la liga van en el turno de después y las de la copa, en el de la entrega
  const largas = {}
  const deLargas = (s) => (largas[s] ||= (() => { const f = fase(s), r = dado(s, 21), q = f.comp === 'gala' && ocho(f), cl = q ? null : cuotasLiga(f); if (!q && !cl) return []; return gente.filter((p) => p.id !== ME && r() < 0.55).map((p) => { const i = Math.floor(r() * (q ? 8 : N)); return { who: p.id, kind: q ? 'copa' : 'liga', a: q ? q.cuartos[i] : i + 1, b: null, stake: [10, 10, 20][Math.floor(r() * 3)], odds: q ? q.cuotas[i] : cl[i], x: -1e9 + (q ? r() * 60 : 0) } }).filter((b) => b.odds && b.odds < 60) })())
  const pagar = () => mias.forEach((b) => {
    const f = fase(b.slot), larga = b.kind === 'liga' || b.kind === 'copa'; if (b.payout != null || T() < abre(b.slot) + (larga ? 8 : horario(f.comp).pago) * 1000) return
    b.payout = (larga ? b.a === (b.kind === 'liga' ? ocho(f).liga : cruce(deCopa(f, FINAL))[partido(deCopa(f, FINAL)).res.pasa - 1]) : acierta(b, partido(b.slot).res)) ? premio(b) : 0; saldo += b.payout
  })
  const apuestas = (s) => { const x = (T() - abre(s)) / 1000, f = fase(s), l = sinPartido(f.comp) ? deLargas(s) : f.comp === 'liga' && campoDe(s) ? partido(s).ap.filter((_, i) => i % 3 === 0 && x >= 0).filter((b) => b.x < x) : partido(s).ap.filter((b) => b.x < x); return [...l, ...mias.filter((b) => b.slot === s)].map(({ who, kind, a, b, stake, odds, regalo = false }) => ({ who, kind, a, b, stake, odds, regalo })) }
  return {
    saldo: () => saldo,
    // Para no esperar: a dos segundos de que se cierre, o al siguiente si ya ha acabado
    saltar() { const s = slotDe(T()), x = (T() - abre(s)) / 1000, H = horario(fase(s).comp); adelanto += (!sinPartido(fase(s).comp) && x < H.apuesta - 2 ? H.apuesta - 2 - x : x > H.saque || sinPartido(fase(s).comp) ? TURNO - x + 0.05 : 0) * 1000; pagar() },
    // Solo con copa: al turno o de la copa de hoy, o de la liga si se dice
    ir(o, seg = 0.05, deLiga = false) { const f = fase(slotDe(T())); adelanto += abre((deLiga ? f.l : f.h) + o) + seg * 1000 - T(); pagar() },
    // A los penaltis de la primera eliminatoria que los tenga; si hoy no hay ninguna, prueba con otro día
    aPenaltis() { for (let i = 0; i < 30; i++) { const f = fase(slotDe(T())); for (let j = 0; j < 8; j++) { const { a, b } = partido(deCopa(f, j)).res; if (a.length === b.length) return this.ir(COPA_EN[j], horario('final').saque + 104) } adelanto += DIA } },
    A: {
      futbol: async (campo = 0) => {
        pagar(); const v = slotDe(T()), s = fase(v).comp === 'liga' ? v + campo * CAMPO : v, f = fase(s), sin = sinPartido(f.comp), c = sin ? {} : partido(s), cerrado = !sin && pasado(s, horario(f.comp).apuesta)
        return structuredClone({ on: true, now: iso(T()), slot: s, abre: iso(abre(s)), quedan: quedan(), comp: f.comp, j: f.j, l: f.l, h: f.h, eq: c.eq, clubes: copa ? gente.map((p) => p.id) : null, marcas: propios(T()) ? marcas : null, cuadro: copa && f.comp !== 'liga' && v >= f.l ? cuadro(f) : null,
          juegan: c.juegan, gana: c.gana, marcadores: c.marcadores, apuestas: sin ? [] : apuestas(s), res: cerrado ? c.res : null,
          campos: f.comp !== 'liga' ? null : [0, 1, 2, 3, 4, 5, 6].map((k) => { const id = v + k * CAMPO, p = partido(id); return { eq: p.eq, van: apuestas(id).length, mia: mias.some((b) => b.slot === id), res: cerrado ? { ...p.res, q: p.juegan.map((x) => x.quien) } : null } }),
          ultimos: copa ? [] : [1, 2, 3, 4].map((k) => s - k).map((x) => { const { res: { a, b } } = partido(x); return [x, a.length, b.length, null, null, a.length > b.length ? 1 : a.length < b.length ? 2 : 0] }),
          mias: mias.filter((b) => b.payout != null).slice(-6).reverse().map((b) => ({ slot: b.slot, kind: b.kind, stake: b.stake, payout: b.payout, a: b.a, b: b.b, copa: esCopa(fase(b.slot).comp), eq: b.kind === 'liga' || b.kind === 'copa' ? null : partido(b.slot).eq, quien: b.kind === 'gol' ? partido(b.slot).juegan[b.a - 1].quien : null })) })
      },
      liga: async () => {
        pagar(); const v = slotDe(T()), hoy = fase(v), f = v < hoy.l ? fase(hoy.l - 360) : hoy, n = jugados(f), o = orden(f.dia), m = v < hoy.l ? hoy : fase(hoy.l + 360), dias = [0, 1, 2, 3].map((i) => fase(f.l - 360 * i)).filter((x) => jugados(x) === PARTIDOS), bota = {}
        const acabados = dias.filter((x) => jugadosCopa(x) === 8); acabados.forEach((x) => goleo(x).forEach(([q, k]) => { bota[q] = (bota[q] || 0) + k }))
        return structuredClone({ on: true, now: iso(T()), slot: v, clubes: gente.map((p) => p.id), hoy: nota(hoy).fecha, hoyl: hoy.l, hoyh: hoy.h, dia: nota(f).fecha, l: f.l, h: f.h, tele: n >= PARTIDOS - 7 ? tele(f.dia, f.l) : 3, pares: Array.from({ length: PARTIDOS }, (_, j) => par(o, j)), res: Array.from({ length: n }, (_, j) => { const { a, b } = partido(idDe(f, j)).res; return [a.length, b.length] }), tabla: tabla(f, n),
          goles: goleo(f), bota: Object.entries(bota).map(([q, k]) => [+q, k]).sort((a, b) => b[1] - a[1]), cuadro: cuadro(f), piques: piques(hoy.dia), larga: { slot: m.l + JORNADAS, dia: nota(m).fecha, cierra: iso(abre(m.l)), cuotas: cuotasLiga(m), apuestas: apuestas(m.l + JORNADAS) }, enjuego: hoy.comp === 'liga' ? apuestas(hoy.l + JORNADAS) : null,
          historia: dias.map((x) => { const ya = jugadosCopa(x) === 8; return [nota(x).fecha, ocho(x).liga, ya ? cruce(deCopa(x, FINAL))[partido(deCopa(x, FINAL)).res.pasa - 1] : null, ya ? goleo(x)[0][0] : null] }) })
      },
      futbolRepe: async (s) => { const f = fase(s), p = partido(s); return structuredClone({ slot: s, comp: f.comp, j: f.j, dia: nota(f).fecha, eq: p.eq, clubes: gente.map((q) => q.id), juegan: p.juegan, apuestas: [], res: p.res }) },
      futbolPique: async (txt) => { const f = fase(slotDe(T())), t = txt.trim().slice(0, 90); if (T() >= abre(f.h)) throw new Error('Ya ha empezado la noche: guárdatelo para mañana'); if (t) mio[f.dia] = t; else delete mio[f.dia]; return piques(f.dia) },
      club: async () => elClub(),
      futbolFichar: async (jug, de, por) => { const v = abrio(); pega(!v && 'El mercado está cerrado'); pega(ficha(v, ME, jug, de, por)); return elClub() },
      futbolClausulas: async (c) => { pega(abrio()?.robos && 'Con el mercado abierto no se tocan las cláusulas'); const eq = equipos[ME].map((f) => ({ ...f, clausula: c[f.jug] ?? f.clausula })); pega(suma(eq.filter((f) => !esGente(f.jug)).map((f) => f.clausula)) > TOPE_CLAUSULAS && 'Entre todos no pueden pasar de 1.000'); equipos[ME] = eq; return elClub() },
      futbolMarca: async (m) => { pega(Object.entries(marcas).some(([k, x]) => +k !== ME && x.name.toLowerCase() === m.name.toLowerCase()) && 'Ese nombre ya lo tiene otro club'); marcas[ME] = m; return elClub() },
      futbolApostar: async (s, kind, a, b, stake) => {
        const f = fase(s), larga = kind === 'liga' || kind === 'copa', c = larga ? null : partido(s), y = kind === 'marcador' ? b : null, q = kind === 'copa' && ocho(f), ya = mias.filter((m) => m.slot === s), juntas = mias.filter((m) => turnoDe(m.slot) === turnoDe(s))
        if (kind === 'liga' && !cuotasLiga(f)) throw new Error('Hasta que cierre el mercado no se puede apostar a la liga')
        const odds = kind === 'liga' ? cuotasLiga(f)[a - 1] : q ? q.cuotas[q.cuartos.indexOf(a)] : kind === 'gana' ? c.gana[a] : kind === 'gol' ? c.juegan[a - 1].gol : c.marcadores.find((m) => m[0] === a && m[1] === b)?.[2]
        if (T() >= (kind === 'liga' ? abre(f.l) : kind === 'copa' ? abre(f.h + 1) + 80000 : abre(s) + horario(f.comp).apuesta * 1000)) throw new Error('Ya no se admiten apuestas en este partido')
        if (stake > saldo) throw new Error('No te llegan las piñitas')
        if (stake * odds > PREMIO_MAX) throw new Error('El premio máximo es de 1.000 piñitas: apuesta un poco menos')
        if (juntas.length >= MAX_APUESTAS) throw new Error('Como mucho, 3 apuestas')
        if (ya.some((m) => m.kind === kind && m.a === a && m.b === y)) throw new Error('Esa ya la tienes apostada')
        saldo -= stake; mias.push({ id: ++id, slot: s, who: ME, kind, a, b: y, stake, odds, regalo: quedan() > 0, payout: null }); return { odds, saldo, quedan: quedan(), apuestas: apuestas(s) }
      },
    },
  }
}
