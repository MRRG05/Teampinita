import { Chess } from 'chess.js'
import { piezas } from './ajedrez'

// Ajedrez de mentira para el ensayo (/?ajedrez=1): mismas respuestas que supabase/115_ajedrez.sql, y los demás juegan solos.
// chess.js solo se usa aquí; en la app de verdad las reglas las lleva el servidor.
const VALE = { p: 100, n: 310, b: 320, r: 500, q: 900, k: 0 }
const uci = (m) => m.from + m.to + (m.promotion || '')
const valor = (c) => c.board().flat().reduce((a, x) => { if (!x) return a; const f = +x.square[1], centro = 3.5 - Math.abs(x.square.charCodeAt(0) - 100.5), v = VALE[x.type] + (x.type === 'p' ? (x.color === 'w' ? f - 2 : 7 - f) * 6 + centro * 3 : x.type === 'k' ? 0 : centro * 6 + (3.5 - Math.abs(f - 4.5)) * 4); return a + (x.color === 'w' ? v : -v) }, 0)
// Mira su jugada y la mejor respuesta: juega decente, pero se le puede ganar
function piensa(c) {
  const s = c.turn() === 'w' ? 1 : -1
  let mejor = null, top = -1e9
  for (const m of c.moves({ verbose: true })) {
    c.move(m)
    let v = c.isCheckmate() ? 1e6 : c.isDraw() ? 0 : 1e9
    if (v === 1e9) for (const r of c.moves({ verbose: true })) { if (v <= top - 40) break; const q = r.captured || r.promotion || r.san.includes('#'); if (!q && v < 1e9) continue; c.move(r); v = Math.min(v, c.isCheckmate() ? -1e6 : s * valor(c)); c.undo() }
    c.undo()
    v += Math.random() * 40
    if (v > top) { top = v; mejor = m }
  }
  return mejor && uci(mejor)
}

export function ajedrezDemo({ ME, gente, saldo, fallo, mover }) {
  let id = 0
  const P = [], en = (ms) => Date.now() + ms, iso = (t) => t && new Date(t).toISOString()
  const juega = (c, m) => c.move({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] })
  const nueva = (x) => { const g = { id: ++id, stake: 10, ritmo: 'calma', status: 'juego', jugadas: [], tablas: null, ganador: null, motivo: null, ms_w: 6e5, ms_b: 6e5, movido: Date.now(), v: 1, c: new Chess(), creado: Date.now(), ...x }; g.jugadas.forEach((m) => juega(g.c, m)); if (!g.hasta) g.hasta = en(plazo(g)); P.unshift(g); return g }
  const plazo = (g) => (g.ritmo === 'calma' ? 864e5 : g.jugadas.length < 2 ? 6e5 : g[`ms_${g.c.turn()}`])
  const toca = (g) => ((g.c.turn() === 'w') === (g.blancas === g.a) ? g.a : g.b), otro = (g, q) => (q === g.a ? g.b : g.a)
  const cierra = (g, gana, motivo) => { if (g.status !== 'juego') return; Object.assign(g, { status: 'fin', ganador: gana, motivo, fin: Date.now(), hasta: null, tablas: null }); g.v++; if ((g.a === ME || g.b === ME) && (!gana || gana === ME)) mover(gana ? 2 * g.stake : g.stake) }
  const alDia = () => P.forEach((g) => { if (g.status === 'juego' && g.hasta < Date.now()) g.jugadas.length < 2 ? cierra(g, null, 'anulada') : cierra(g, otro(g, toca(g)), 'tiempo') })
  function pon(g, m) {
    const q = toca(g), w = g.c.turn()
    juega(g.c, m)
    if (g.ritmo === 'rapida' && g.jugadas.length >= 2) g[`ms_${w}`] = Math.min(6e5, g[`ms_${w}`] - (Date.now() - g.movido) + 5000)
    g.jugadas.push(m); g.movido = Date.now(); g.hasta = en(plazo(g)); g.v++; if (g.tablas !== q) g.tablas = null
    const c = g.c
    if (c.isCheckmate()) cierra(g, q, 'mate'); else if (c.isStalemate()) cierra(g, null, 'ahogado'); else if (c.isInsufficientMaterial()) cierra(g, null, 'material'); else if (c.isThreefoldRepetition()) cierra(g, null, 'repite'); else if (c.isDraw()) cierra(g, null, 'cincuenta')
    else solo(g)
  }
  // Mueve quien no es la persona que prueba, a los dos o tres segundos
  const solo = (g) => { if (toca(g) !== ME) setTimeout(() => { if (g.status === 'juego' && toca(g) !== ME) pon(g, piensa(g.c)) }, 1600 + Math.random() * 1800) }
  const breve = (g) => ({ id: g.id, a: g.a, b: g.b, stake: g.stake, ritmo: g.ritmo, status: g.status, blancas: g.blancas, tablero: piezas(g.jugadas).T.map((x) => x?.p || '.').join(''), turno: g.c.turn(), toca: g.status === 'juego' ? toca(g) : null, n: g.jugadas.length, ult: g.jugadas.at(-1), hasta: iso(g.status === 'open' ? g.creado + 864e5 : g.hasta), tablas: g.tablas, ganador: g.ganador, motivo: g.motivo, fin_at: iso(g.fin), v: g.v })
  const ver = (g) => ({ ...breve(g), now: iso(Date.now()), jugadas: [...g.jugadas], ms_w: g.ms_w, ms_b: g.ms_b, corre: g.jugadas.length >= 2, jaque: g.c.inCheck(), legales: g.status === 'juego' && toca(g) === ME ? g.c.moves({ verbose: true }).map(uci) : [] })
  const busca = (i) => P.find((g) => g.id === i) || fallo('Esa partida ya no está')
  const empieza = (g, b) => { Object.assign(g, { b, status: 'juego', blancas: Math.random() < 0.5 ? ME : g.a === ME ? b : g.a, movido: Date.now() }); g.hasta = en(plazo(g)); g.v++; mover(-g.stake); solo(g) }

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
      const m = {}; P.filter((g) => g.status === 'fin' && g.motivo !== 'anulada').forEach((g) => [g.a, g.b].forEach((q) => { const x = (m[q] ||= { id: q, g: 0, t: 0, p: 0 }); x[!g.ganador ? 't' : g.ganador === q ? 'g' : 'p']++ }))
      return { on: true, now: iso(Date.now()), vivas: P.filter((g) => g.status === 'juego').map(breve), retos: P.filter((g) => g.status === 'open' && (g.a === ME || !g.b || g.b === ME)).map(breve), ultimas: P.filter((g) => g.status === 'fin' && g.motivo !== 'anulada').sort((a, b) => b.fin - a.fin).map(breve), marca: Object.values(m).sort((a, b) => b.g - a.g || b.t - a.t || a.p - b.p) }
    },
    ajedrezVer: async (i, v) => { alDia(); const g = busca(i); return g.v === v ? { v } : ver(g) },
    ajedrezRetar: async (to, stake, ritmo) => {
      if (stake > saldo()) fallo('No te llegan las piñitas')
      if (P.filter((g) => g.status === 'open' && g.a === ME).length >= 3) fallo('Máximo 3 retos esperando respuesta')
      const g = nueva({ a: ME, b: to, stake, ritmo, status: 'open' }), r = to || gente[Math.floor(Math.random() * 11)].id
      setTimeout(() => { if (g.status === 'open' && stake <= saldo()) empieza(g, r) }, 5000) // en la app de verdad, cuando entre
    },
    ajedrezAceptar: async (i) => { const g = busca(i); if (g.stake > saldo()) fallo('No te llegan las piñitas'); empieza(g, ME); return ver(g) },
    ajedrezQuitar: async (i) => { busca(i).status = 'no' },
    ajedrezMover: async (i, n, m) => { alDia(); const g = busca(i); if (g.status === 'juego' && g.jugadas.length === n) pon(g, m); return ver(g) },
    // Aquí el rival acepta las tablas si va perdiendo
    ajedrezTablas: async (i, si) => { const g = busca(i); if (si) { g.tablas = ME; g.v++; setTimeout(() => { if (g.status !== 'juego') return; const v = valor(g.c) * (g.blancas === ME ? 1 : -1); if (v > 150) cierra(g, null, 'pacto'); else { g.tablas = null; g.v++ } }, 2500) } return ver(g) },
    ajedrezRendirse: async (i) => { const g = busca(i); g.jugadas.length < 2 ? cierra(g, null, 'anulada') : cierra(g, otro(g, ME), 'rinde'); return ver(g) },
  }
}
