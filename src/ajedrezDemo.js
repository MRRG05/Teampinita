import { INICIO, piezas } from './ajedrez'
import { BOTS, bot } from './ajedrezBots'
import { Pos, azar, elige } from './ajedrezMotor'

// Ajedrez de mentira para el ensayo (/?ajedrez=1): mismas respuestas que supabase/115_ajedrez.sql, y los demás juegan solos.
const RELOJ = { bala: [180000, 2000], rapida: [600000, 5000] }, EMPATA = ['ahogado', 'pacto', 'repite', 'cincuenta', 'material', 'anulada']
const SOLO = '....k...pppppppp................................PPPPPPPP....K...'
const salida = (m) => { if (m === 'peones') return SOLO; if (m !== 'loca') return INICIO; for (;;) { const f = [...'rnbqkbnr'].map((c) => [Math.random(), c]).sort((a, b) => a[0] - b[0]).map((x) => x[1]).join(''); if (f.indexOf('b') % 2 !== f.lastIndexOf('b') % 2) return `${f}pppppppp${'.'.repeat(32)}PPPPPPPP${f.toUpperCase()}` } }
const sube = (yo, otro, n, res) => Math.round((n < 10 ? 60 : 24) * (res - 1 / (1 + 10 ** ((otro - yo) / 400))))

export function ajedrezDemo({ ME, gente, saldo, fallo, mover }) {
  let id = 0
  const P = [], en = (ms) => Date.now() + ms, iso = (t) => t && new Date(t).toISOString()
  // De qué parte cada cual: unas cuantas partidas ya jugadas, para que las tablas no salgan vacías
  const T = { gente: {}, maq: {} }, r = azar(12), pon0 = (t, i, elo, g, e, p, hoy, top) => { T[t][i] = { id: i, elo, n: g + e + p, g, t: e, p, hoy, top } }
  ;[[11, 1184, 7, 1, 2, 31], [3, 1121, 5, 0, 3, 0], [13, 1042, 3, 1, 3, -22], [9, 1015, 2, 0, 2, 15], [6, 968, 2, 1, 3, -9], [ME, 947, 1, 0, 2, -24], [5, 861, 0, 1, 4, -18]].forEach((x) => pon0('gente', ...x))
  ;[[11, 1412, 9, 1, 3, 26, 'cascanueces'], [3, 1105, 5, 0, 4, 0, 'rodolfo'], [ME, 905, 2, 0, 2, 18, 'nieve'], [8, 760, 2, 0, 3, -20, 'elfo']].forEach((x) => pon0('maq', ...x))
  const ficha = (t, i) => (T[t][i] ||= { id: i, elo: 1000, n: 0, g: 0, t: 0, p: 0, hoy: 0 })
  const gane = { elfo: [2, 2], nieve: [1, 2] }
  const nueva = (x) => {
    const g = { id: ++id, b: null, maquina: null, stake: 10, ritmo: 'calma', modo: 'clasico', status: 'juego', jugadas: [], tablas: null, ganador: null, motivo: null, mas: null, movido: Date.now(), v: 1, creado: Date.now(), ...x }
    g.inicio = salida(g.modo); g.c = new Pos(g.inicio, g.modo); g.ms_w = g.ms_b = RELOJ[g.ritmo]?.[0] || 0; g.jugadas.forEach((m) => g.c.juega(m)); if (!g.hasta) g.hasta = en(plazo(g)); P.unshift(g); return g
  }
  const plazo = (g) => (g.ritmo === 'calma' ? (g.maquina ? 3 : 1) * 864e5 : g.jugadas.length < 2 ? 6e5 : g.maquina && toca(g) == null ? 15000 + g[g.blancas === ME ? 'ms_w' : 'ms_b'] : g[`ms_${g.c.turno}`])
  const de = (g, w) => (w ? g.blancas : g.blancas === g.a ? g.b : g.a), toca = (g) => de(g, g.c.turno === 'w'), otro = (g, q) => (q === g.a ? g.b : g.a)
  function cierra(g, gana, motivo) {
    if (g.status !== 'juego') return
    Object.assign(g, { status: 'fin', ganador: gana, motivo, fin: Date.now(), hasta: null, tablas: null }); g.v++
    const empate = EMPATA.includes(motivo)
    if (g.modo === 'clasico' && motivo !== 'anulada') {
      const t = g.maquina ? 'maq' : 'gente', a = ficha(t, g.a), b = g.maquina ? { elo: bot(g.maquina).elo } : ficha(t, g.b), res = empate ? 0.5 : gana === g.a ? 1 : 0
      g.mas = [sube(a.elo, b.elo, a.n, res), g.maquina ? null : sube(b.elo, a.elo, b.n, 1 - res)]
      ;[[a, g.mas[0], res], ...(g.maquina ? [] : [[b, g.mas[1], 1 - res]])].forEach(([x, m, y]) => { x.elo += m; x.hoy += m; x.n++; x[y === 1 ? 'g' : y ? 't' : 'p']++ })
      if (g.maquina) { const y = (gane[g.maquina] ||= [0, 0]); y[1]++; if (res === 1) { y[0]++; if (!a.top || bot(a.top).elo < bot(g.maquina).elo) a.top = g.maquina } }
    }
    if (g.stake && (g.a === ME || g.b === ME) && (empate || gana === ME)) mover(empate ? g.stake : 2 * g.stake)
  }
  const alDia = () => P.forEach((g) => { if (g.status === 'juego' && g.hasta < Date.now()) g.jugadas.length < 2 ? cierra(g, null, 'anulada') : cierra(g, g.maquina ? null : otro(g, toca(g)), 'tiempo') })
  function pon(g, m) {
    const q = toca(g), w = g.c.turno
    if (!g.c.legales().includes(m)) fallo('Esa jugada no vale')
    g.c.juega(m)
    if (g.ritmo !== 'calma' && g.jugadas.length >= 2 && q != null) g[`ms_${w}`] = Math.min(RELOJ[g.ritmo][0], g[`ms_${w}`] - (Date.now() - g.movido) + RELOJ[g.ritmo][1])
    g.jugadas.push(m); g.movido = Date.now(); g.hasta = en(plazo(g)); g.v++; if (g.tablas !== q) g.tablas = null
    const f = g.c.fin()
    if (f) cierra(g, f.gana ? q : null, f.motivo); else solo(g)
  }
  // Mueve quien no es la persona que prueba, a los dos o tres segundos. La máquina la mueve la pantalla, como en la app de verdad
  const solo = (g) => { if (!g.maquina && toca(g) !== ME) setTimeout(() => { if (g.status === 'juego' && toca(g) !== ME) pon(g, elige(g.c, bot('nieve').juega, g.id * 99 + g.jugadas.length)) }, 1600 + Math.random() * 1800) }
  const breve = (g) => ({ id: g.id, a: g.a, b: g.b, maquina: g.maquina, modo: g.modo, stake: g.stake, ritmo: g.ritmo, status: g.status, blancas: g.blancas, tablero: piezas(g.jugadas, undefined, g.inicio).T.map((x) => x?.p || '.').join(''), turno: g.c.turno, toca: g.status === 'juego' ? toca(g) : null, n: g.jugadas.length, ult: g.jugadas.at(-1), mas: g.mas, hasta: iso(g.status === 'open' ? g.creado + 864e5 : g.hasta), tablas: g.tablas, ganador: g.ganador, motivo: g.motivo, fin_at: iso(g.fin), v: g.v })
  const ver = (g) => ({ ...breve(g), now: iso(Date.now()), inicio: g.inicio, jaques: [...g.c.jaques], jugadas: [...g.jugadas], ms_w: g.ms_w, ms_b: g.ms_b, corre: g.jugadas.length >= 2, jaque: g.c.jaque(), legales: g.status === 'juego' && toca(g) === ME ? g.c.legales() : [] })
  const busca = (i) => P.find((g) => g.id === i) || fallo('Esa partida ya no está')
  const empieza = (g, b) => { Object.assign(g, { b, status: 'juego', blancas: Math.random() < 0.5 ? ME : g.a === ME ? b : g.a, movido: Date.now() }); g.hasta = en(plazo(g)); g.v++; mover(-g.stake); solo(g) }
  const tabla = (t) => Object.values(T[t]).filter((x) => x.n).sort((a, b) => b.elo - a.elo).map((x) => ({ ...x }))

  // Con lo que se encuentra quien prueba: una ganada, una a medias a un paso del mate, un reto y otras dos personas jugando
  const L = (t) => t.split(' ')
  nueva({ a: 5, b: 3, blancas: 5, stake: 25, status: 'fin', ganador: 3, motivo: 'mate', fin: Date.now() - 5e6, jugadas: L('f2f3 e7e5 g2g4 d8h4') })
  const otra = nueva({ a: 9, b: 10, blancas: 9, stake: 30, jugadas: L('d2d4 d7d5 c2c4 e7e6 b1c3 g8f6 c1g5 f8e7') })
  nueva({ a: 6, b: ME, blancas: ME, stake: 20, hasta: en(7.2e7), jugadas: L('e2e4 e7e5 f1c4 b8c6 d1h5 g8f6') })
  nueva({ a: 13, b: ME, ritmo: 'rapida', stake: 15, status: 'open' })
  mover(-20); solo(otra)

  return {
    ajedrez: async () => {
      alDia()
      const gentes = P.filter((g) => !g.maquina), hechas = (l) => l.filter((g) => g.status === 'fin' && g.motivo !== 'anulada').sort((a, b) => b.fin - a.fin).map(breve), m = P.find((g) => g.maquina && g.status === 'juego')
      return { on: true, now: iso(Date.now()), vivas: gentes.filter((g) => g.status === 'juego').map(breve), retos: gentes.filter((g) => g.status === 'open' && (g.a === ME || !g.b || g.b === ME)).map(breve), ultimas: hechas(gentes), elo: tabla('gente'), maq: { viva: m ? breve(m) : null, elo: tabla('maq'), ultimas: hechas(P.filter((g) => g.maquina)).slice(0, 6), yo: structuredClone(gane) } }
    },
    ajedrezVer: async (i, v) => { alDia(); const g = busca(i); return g.v === v ? { v } : ver(g) },
    ajedrezRetar: async (to, stake, ritmo, modo) => {
      if (stake > saldo()) fallo('No te llegan las piñitas')
      if (P.filter((g) => g.status === 'open' && g.a === ME).length >= 3) fallo('Máximo 3 retos esperando respuesta')
      const g = nueva({ a: ME, b: to, stake, ritmo, modo, status: 'open' }), q = to || gente[Math.floor(r() * 11)].id
      setTimeout(() => { if (g.status === 'open' && stake <= saldo()) empieza(g, q) }, 5000) // en la app de verdad, cuando entre
    },
    ajedrezMaquina: async (k, ritmo, modo, color) => {
      if (!BOTS.some((x) => x.k === k)) fallo('Elige contra quién')
      if (P.some((g) => g.maquina && g.status === 'juego')) fallo('Ya tienes una a medias contra la máquina. Acábala antes')
      return ver(nueva({ a: ME, maquina: k, stake: 0, ritmo, modo, blancas: (color || (Math.random() < 0.5 ? 'w' : 'b')) === 'w' ? ME : null }))
    },
    ajedrezAceptar: async (i) => { const g = busca(i); if (g.stake > saldo()) fallo('No te llegan las piñitas'); empieza(g, ME); return ver(g) },
    ajedrezQuitar: async (i) => { busca(i).status = 'no' },
    ajedrezMover: async (i, n, m) => { alDia(); const g = busca(i); if (g.status === 'juego' && g.jugadas.length === n) pon(g, m); return ver(g) },
    // Aquí el rival acepta las tablas si va perdiendo
    ajedrezTablas: async (i, si) => { const g = busca(i); if (si) { g.tablas = ME; g.v++; setTimeout(() => { if (g.status !== 'juego') return; const v = g.c.valora() * ((g.blancas === ME) === (g.c.turno === 'w') ? 1 : -1); if (v > 150) cierra(g, null, 'pacto'); else { g.tablas = null; g.v++ } }, 2500) } return ver(g) },
    ajedrezRendirse: async (i) => { const g = busca(i); g.jugadas.length < 2 ? cierra(g, null, 'anulada') : cierra(g, otro(g, ME), 'rinde'); return ver(g) },
  }
}
