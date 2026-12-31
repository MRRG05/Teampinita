import { rango, TIROS } from './poker'
import { DIRIGIDAS, GRITOS } from './pokerGritos'

// Mesas de póker de mentira para el ensayo (/?casino=1): las mismas reglas que supabase/018_poker.sql, 042_gran_mesa.sql y 075_poker_piques.sql, en la memoria del móvil y con gente que juega sola.
const rnd = (n) => Math.floor(Math.random() * n), de = (a) => a[rnd(a.length)]
const CUATRO = [{ id: 13, seat: 3, loco: 0.5 }, { id: 9, seat: 5, loco: 0.12 }, { id: 3, seat: 7, loco: 0.3 }, { id: 6, seat: 2, loco: 0.22 }]
// Para ver un remate concreto: /?poker=1&mias=12,11&mesa=10,9,8,30,31 (carta = palo * 13 + número)
const PIDE = Object.fromEntries(['mias', 'mesa'].map((k) => [k, (new URLSearchParams(location.search).get(k) || '').split(',').filter(Boolean).map(Number)]))
const viva = (s) => s.status === 'in' || s.status === 'allin'

const TODOS = Array.from({ length: 14 }, (_, i) => ({ id: i + 1, seat: i + 1, loco: [0.12, 0.3, 0.22, 0.5][i % 4] }))

// La sala: la Gran Mesa con los otros 13 ya sentados y las ciegas subiendo cada minuto, la Jamón igual, la Turrón con cuatro, la Mazapán vacía y la Marisco bloqueada
// /?poker=votar enseña la propuesta de votar la ciega (196_votar_ciega.sql), en cada mano en vez de cada diez
export function mesaDemo(x) {
  const VOTA = { votar: 1, anuncio: 10 }[new URLSearchParams(location.search).get('poker')]
  const una = (id, name, cap, secs, bots, mas) => unaMesa({ ...x, id, name, cap, secs, BOTS: bots, sb: 1, bb: 2, desde: 20, hasta: 200, ...mas })
  const mesas = [una(3, 'Gran Mesa Piñita', 14, 20, TODOS.filter((b) => b.id !== x.ME), { escalones: [[1, 2, 200], [2, 4, 300], [3, 6, 400], [5, 10, 500], [10, 20, 600]], cada: 60 }), una(1, 'Mesa Turrón', 8, 30, CUATRO, VOTA && { vota: VOTA, escalones: [[1, 2, 200], [2, 4, 300], [4, 8, 400]] }), una(2, 'Mesa Mazapán', 8, 30, []), una(4, 'Mesa Jamón Ibérico', 14, 20, TODOS.filter((b) => b.id !== x.ME), { sb: 2, bb: 5, desde: 50, hasta: 400, ...(VOTA ? { vota: VOTA, escalones: [[2, 5, 400], [5, 10, 500], [10, 20, 600]] } : { escalones: [[2, 5, 400], [3, 6, 400], [5, 10, 500], [10, 20, 600]], cada: 60 }) }), una(5, 'Gran Mesa Marisco', 14, 20, [], { sb: 5, bb: 10, desde: 100, hasta: 500, bloqueada: true })]
  // La de practicar, solo mía. Aquí los elfos son dos más de los que juegan solos; en la app los lleva el servidor (supabase/085_elfos.sql)
  const elfos = una('elfos', 'Mesa L (prácticas)', 8, 30, [{ id: -1, seat: 4, loco: 0.12 }, { id: -2, seat: 6, loco: 0.5 }], { hasta: 50 }), hoy = () => { const s = elfos.ver().seats.find((y) => y.id === x.ME); return s ? s.stack - s.buyin : 0 }
  const mia = () => mesas.find((m) => m.gente().includes(x.ME))
  return {
    gente: () => mesas.flatMap((m) => m.gente()),
    poker: async (id) => (id ? mesas.find((m) => m.id === id).ver() : { saldo: x.saldo(), mesas: mesas.map((m) => ({ ...m.datos(), gente: m.gente() })) }),
    pokerSit: async (id, n) => {
      const m = mesas.find((y) => y.id === id)
      if (id === 5) x.fallo('Esa mesa todavía está bloqueada')
      if (id === 2) x.fallo('En el ensayo no hay nadie en esa mesa')
      if (mia() && mia() !== m) x.fallo('Ya estás en otra mesa')
      m.sentar(n)
    },
    mesaElfos: () => ({
      estado: async () => ({ sentado: elfos.ver().seats.some((s) => s.id === x.ME), hoy: hoy(), tope: 60 }), hoy,
      poker: async () => ({ ...elfos.ver(), libre: true, hoy: hoy(), tope: 60 }),
      pokerSit: async (_, n) => { elfos.sentar(n); elfos.sigue() }, pokerSigue: async () => elfos.sigue(), pokerAct: async (...a) => elfos.actuar(...a), pokerLeave: async () => elfos.salir(),
    }),
    pokerAct: async (...a) => mia() ? mia().actuar(...a) : x.fallo('Ahora no te toca'),
    pokerLeave: async () => mia()?.salir(),
    pokerSay: async (t) => mia()?.decir(t),
    pokerCall: async () => mia()?.avisar(),
    pokerVota: async (si) => mia()?.votar(si),
    pokerEnsena: async () => mia()?.ensena(x.ME),
    pokerTira: async (seat, k) => mia()?.tira(x.ME, seat, k),
    pokerMarca: async () => Array.from({ length: 14 }, (_, i) => ({ id: i + 1, neto: [220, 77, 41, 20, 16, -6, -8, -22, -33, -67, -88, -109, 12, 5][(i * 5) % 14], hoy: [0, 12, -20, 44][i % 4], manos: 40, ganadas: 3 + ((i * 7) % 11), bote: 60 + ((i * 37) % 180), faroles: (i * 5) % 4 })).sort((a, b) => b.neto - a.neto),
  }
}

function unaMesa({ ME, saldo, mover, fallo, id, name, cap, secs, BOTS, sb, bb, desde, hasta, escalones, cada, vota, bloqueada }) {
  const t = { id, name, sb, bb, hasta, nivel: 0, manos: 0, voto: null, stage: 'wait', hand: 0, board: [], button: 0, turn: null, ends: 0, cur: 0, min: 0, last: null, next: 0, deck: [], seats: [] }
  let avisado = false
  const nuevo = (id, seat, stack) => ({ id, seat, stack, buyin: stack, status: 'out', cards: null, bet: 0, put: 0, acted: false, act: null, say: null, sayAt: 0, misses: 0 })
  const sig = (from, ss) => [...ss].sort((a, b) => ((a.seat - from + 99) % 100) - ((b.seat - from + 99) % 100))[0]
  const yo = () => t.seats.find((s) => s.id === ME), viendo = () => Date.now() - visto < 4000
  let visto = 0

  function turno(s) { t.turn = s.seat; t.ends = Date.now() + secs * 1000; s.piensa = Date.now() + 900 + rnd(cap > 8 ? 900 : 1900) }
  function fin(seguidas) {
    const live = t.seats.filter(viva), win = {}, solo = live.length === 1
    if (solo) win[live[0].seat] = t.seats.reduce((a, s) => a + s.put, 0)
    else {
      let prev = 0, resto = t.seats.reduce((a, s) => a + s.put, 0), arriba
      for (const lv of [...new Set(live.map((s) => s.put))].sort((a, b) => a - b)) {
        const pot = t.seats.reduce((a, s) => a + Math.min(s.put, lv) - Math.min(s.put, prev), 0), el = live.filter((s) => s.put >= lv), best = Math.max(...el.map((s) => rango([...s.cards, ...t.board])))
        const w = el.filter((s) => rango([...s.cards, ...t.board]) === best).sort((a, b) => ((a.seat - t.button + 99) % 100) - ((b.seat - t.button + 99) % 100))
        w.forEach((s, i) => { win[s.seat] = (win[s.seat] || 0) + Math.floor(pot / w.length) + (i < pot % w.length) })
        resto -= pot; prev = lv; arriba = w[0]
      }
      if (resto) win[arriba.seat] += resto
    }
    t.seats.forEach((s) => { s.stack += win[s.seat] || 0 })
    t.stage = 'show'; t.turn = null; t.next = Date.now() + (solo ? 6000 : 8000) + 1300 * seguidas
    t.last = { hand: t.hand, board: t.board, seguidas, solo, seats: t.seats.filter((s) => s.put).map((s) => ({ seat: s.seat, id: s.id, win: win[s.seat] || 0, net: (win[s.seat] || 0) - s.put, cards: !solo && viva(s) ? s.cards : null, rank: !solo && viva(s) ? Math.floor(rango([...s.cards, ...t.board]) / 1e6) : null })) }
    const g = t.last.seats.find((x) => x.net > 0 && x.id !== ME)
    if (solo && live[0].id !== ME && Math.random() < 0.35) setTimeout(() => ensena(live[0].id), 1500)
    const q = t.seats.filter((s) => s.id && s.id !== ME); if (q.length && Math.random() < 0.45) setTimeout(() => { const s = de(q), a = de(t.seats.filter((x) => x !== s && x.id)); if (a && !s.fuera) tira(s.id, a.seat, de(Object.keys(TIROS))) }, 1200 + 1300 * seguidas)
    if (g && Math.random() < 0.5) dice(t.seats.find((s) => s.id === g.id), de(['😎', '🤣', '🍍', '¡Vamos!']))
  }
  const votos = () => { const l = t.seats.filter((s) => s.id && !s.fuera && s.stack + s.put > 0).map((s) => t.voto.v[s.id]); return { de: l.length, si: l.filter((v) => v).length, no: l.filter((v) => v === false).length } }
  const ensena = (id) => { const s = t.seats.find((x) => x.id === id); if (t.stage !== 'show' || !s?.cards || t.last.ensena?.[s.seat] || t.last.seats.find((x) => x.seat === s.seat)?.cards) return; if (!t.last.ensena) t.next = Math.max(t.next, Date.now() + 4500); t.last = { ...t.last, ensena: { ...t.last.ensena, [s.seat]: { id, cards: s.cards } } } }
  const tira = (id, a, k) => { const s = t.seats.find((x) => x.id === id); s.tiro = { a, k, n: (s.tiro?.n || 0) + 1 }; s.tiroAt = Date.now() }
  const dice = (s, x) => { s.say = x; s.sayAt = Date.now() }
  function sigue() {
    for (let seguidas = 0; ;) {
      const live = t.seats.filter(viva), ins = t.seats.filter((s) => s.status === 'in')
      if (live.length <= 1) return fin(0)
      let pend = ins.filter((s) => !s.acted || s.bet < t.cur)
      if (ins.length === 1 && ins[0].bet >= t.cur) pend = []
      if (pend.length) return turno(sig(t.turn, pend))
      if (t.stage === 'river') return fin(seguidas)
      t.seats.forEach((s) => { s.bet = 0; s.acted = false; if (s.status === 'in') s.act = null })
      t.board = [...t.board, ...t.deck.splice(0, t.stage === 'pre' ? 3 : 1)]; t.stage = { pre: 'flop', flop: 'turn', turn: 'river' }[t.stage]; t.cur = 0; t.min = t.bb; t.turn = t.button
      if (ins.length <= 1) { seguidas++; ins.forEach((s) => { s.acted = true }) }
    }
  }
  function juega(s, act, to) {
    const pon = (n) => { s.stack -= n; s.bet += n; s.put += n; if (!s.stack) s.status = 'allin' }
    if (act === 'fold') { s.status = 'fold'; s.act = 'fold' } else if (act === 'check') { if (s.bet < t.cur) fallo('Hay una apuesta: iguala, sube o retírate'); s.act = 'check' } else if (act === 'call') { pon(Math.min(s.stack, t.cur - s.bet)); s.act = s.stack ? 'call' : 'allin' } else {
      if (to <= t.cur || to - s.bet > s.stack || (to < t.cur + t.min && to - s.bet < s.stack)) fallo('Esa subida no vale')
      const era = t.cur
      t.min = Math.max(t.min, to - t.cur); t.cur = to; t.seats.forEach((x) => { x.acted = false }); pon(to - s.bet); s.act = !s.stack ? 'allin' : era ? 'raise' : 'bet'
    }
    s.acted = true; sigue()
  }
  function reparte() {
    if (vota) {
      if (t.voto) { const { si, no, de } = votos(); if (si * 2 > de) { t.nivel++; t.manos = 0; t.voto = null } else if (no * 2 >= de || t.hand > t.voto.mano) { t.manos = 0; t.voto = null } }
      if (!t.voto && t.manos >= vota && t.nivel < escalones.length - 1) { t.voto = { mano: t.hand + 1, v: {} }; const v = t.voto; t.seats.forEach((s) => { if (s.id !== ME) setTimeout(() => { if (Math.random() < 0.8) v.v[s.id] = Math.random() < 0.65 }, 2500 + rnd(14000)) }) }
      t.manos++; [t.sb, t.bb, t.hasta] = escalones[t.nivel]
    } else if (escalones) { t.jugado ||= Date.now(); [t.sb, t.bb, t.hasta] = escalones[t.nivel = Math.min(escalones.length - 1, Math.floor((Date.now() - t.jugado) / 1000 / cada))] }
    t.seats.forEach((s) => Object.assign(s, { cards: null, bet: 0, put: 0, acted: false, act: null, status: 'out' }))
    const ss = t.seats.filter((s) => s.stack > 0), b = sig(t.button, ss), s1 = ss.length === 2 ? b : sig(b.seat, ss), s2 = sig(s1.seat, ss)
    const d = Array.from({ length: 52 }, (_, i) => i); for (let i = 51; i > 0; i--) { const j = rnd(i + 1);[d[i], d[j]] = [d[j], d[i]] }
    if (PIDE.mesa.length || PIDE.mias.length) { const fijas = [...PIDE.mias, ...PIDE.mesa], r = d.filter((c) => !fijas.includes(c)); d.splice(0, 52, ...ss.flatMap((s) => (s.id === ME && PIDE.mias.length ? PIDE.mias : r.splice(0, 2))), ...PIDE.mesa, ...r) }
    ss.forEach((s) => { s.cards = d.splice(0, 2); s.status = 'in'; s.gana = null })
    for (const [s, n, q] of [[s1, t.sb, 'sb'], [s2, t.bb, 'bb']]) { const v = Math.min(n, s.stack); s.stack -= v; s.bet = s.put = v; s.act = q; if (!s.stack) s.status = 'allin' }
    Object.assign(t, { stage: 'pre', hand: t.hand + 1, deck: d, board: [], button: b.seat, turn: s2.seat, cur: t.bb, min: t.bb }); sigue()
  }
  // Lo buena que es una mano (0 a 1), jugando unas cuantas al azar
  function fuerza(s) {
    const usadas = new Set([...s.cards, ...t.board]), libres = Array.from({ length: 52 }, (_, i) => i).filter((c) => !usadas.has(c)), otros = Math.min(3, t.seats.filter(viva).length - 1)
    let g = 0
    for (let k = 0; k < 60; k++) {
      const d = [...libres], saca = () => d.splice(rnd(d.length), 1)[0], b = [...t.board]
      while (b.length < 5) b.push(saca())
      const m = rango([...s.cards, ...b])
      if (Array.from({ length: otros }, () => rango([saca(), saca(), ...b])).every((x) => x <= m)) g++
    }
    return g / 60
  }
  function bot(s) {
    const { loco } = BOTS.find((b) => b.id === s.id), f = fuerza(s) + (Math.random() - 0.5) * 0.16, pide = Math.min(s.stack, t.cur - s.bet), bote = t.seats.reduce((a, x) => a + x.put, 0), farol = Math.random() < loco * 0.25
    const max = s.bet + s.stack, sube = Math.min(max, Math.max(t.cur + t.min, t.cur + Math.round(bote * (0.4 + Math.random() * 0.5))))
    if (Math.random() < 0.09) dice(s, de(['😎', '🤥', 'Me lo huelo', '😱', 'Qué lento…', '🔥', '👀', '¡Tongo!', '¡AUUUUUH!']))
    if ((f > 0.62 || farol) && sube > t.cur && pide < s.stack * 0.5) return juega(s, 'raise', f > 0.8 && Math.random() < loco * 0.5 ? max : sube)
    if (!pide) return juega(s, 'check')
    return juega(s, f + loco * 0.1 > pide / (pide + bote) + (pide > s.stack / 2 ? 0.22 : 0.04) ? 'call' : 'fold')
  }
  const llena = () => { if (!t.seats.length) t.seats = BOTS.map((b) => nuevo(b.id, b.seat, bb * (30 + rnd(60)))) }
  function avanza() {
    if (t.stage === 'wait' || t.stage === 'show') {
      if (id === 'elfos' ? t.next || !yo() : Date.now() < t.next) return // con los elfos, la siguiente mano la pide la persona
      t.seats.forEach((s) => { if (s.id !== ME && s.stack < 5 * t.bb) { s.stack += 50 * t.bb; s.buyin += 50 * t.bb } })
      if (t.seats.filter((s) => s.stack > 0).length > 1) reparte()
      return
    }
    const s = t.seats.find((x) => x.seat === t.turn)
    if (s.id !== ME) { if (Date.now() > s.piensa) bot(s) } else if (Date.now() > t.ends + 1000) juega(s, s.bet < t.cur ? 'fold' : 'check')
  }
  setInterval(() => { if (viendo()) avanza() }, 300)

  return {
    id, name, cap, secs, ensena, tira,
    datos: () => ({ id, name, cap, secs, sb: t.sb, bb: t.bb, desde, hasta: t.hasta, bloqueada: !!bloqueada, tope: (!vota && escalones?.at(-1)) || null, vota }),
    gente: () => (t.seats.length ? t.seats.filter((s) => !s.fuera).map((s) => s.id) : BOTS.map((b) => b.id)),
    ver: () => {
      visto = Date.now(); llena()
      return structuredClone({
        id, name, cap, secs, desde, hasta: t.hasta, sb: t.sb, bb: t.bb, vota, voto: t.voto && { sb: escalones[t.nivel + 1][0], bb: escalones[t.nivel + 1][1], ...votos(), mio: t.voto.v[ME] ?? null }, sube: escalones && !vota && t.jugado && t.nivel < escalones.length - 1 ? { en: Math.max(0, (t.nivel + 1) * cada - (Date.now() - t.jugado) / 1000), sb: escalones[t.nivel + 1][0], bb: escalones[t.nivel + 1][1] } : null, stage: t.stage, hand: t.hand, board: t.board, button: t.button, turn: t.turn, cur: t.cur, min: t.cur + t.min, left: Math.max(0, (t.ends - Date.now()) / 1000), next: Math.max(0, (t.next - Date.now()) / 1000), last: t.stage === 'show' ? t.last : null,
        pot: t.seats.reduce((a, s) => a + s.put, 0), saldo: saldo(), avisable: !avisado,
        seats: t.seats.filter((s) => !s.fuera).map((s) => ({ seat: s.seat, id: s.id, stack: s.stack, buyin: s.buyin, status: s.status, bet: s.bet, act: s.act, leaving: false, lejos: false, cards: s.id === ME ? s.cards : null, say: Date.now() - s.sayAt < 6000 ? s.say : null, tiro: Date.now() - s.tiroAt < 6000 ? s.tiro : null })).sort((a, b) => a.seat - b.seat),
      })
    },
    sentar: (n) => {
      if (n > saldo()) fallo('No te llegan las piñitas')
      llena()
      const s = yo(); mover(n, 0)
      if (s) { s.stack += n; s.buyin += n } else t.seats.push(nuevo(ME, cap > 8 ? ME : 1, n))
    },
    actuar: (hand, act, to) => { const s = yo(); if (!s || t.hand !== hand || t.turn !== s.seat) fallo('Ahora no te toca'); juega(s, act, to) },
    salir: () => {
      const s = yo(); if (!s) return
      if (viva(s) && !['wait', 'show'].includes(t.stage)) { if (t.turn === s.seat) juega(s, 'fold'); else { s.status = 'fold'; if (t.seats.filter(viva).length === 1) fin(0) } }
      mover(-s.buyin, s.stack - s.buyin); s.buyin = s.stack = 0; s.fuera = true
      const quita = () => { t.seats = t.seats.filter((x) => !x.fuera) }
      if (['wait', 'show'].includes(t.stage)) quita(); else { s.id = 0; s.fuera = true; const i = setInterval(() => { if (['wait', 'show'].includes(t.stage)) { quita(); clearInterval(i) } }, 200) }
    },
    sigue: () => { t.next = 0 },
    decir: (x) => {
      const s = yo(); if (!s) return
      dice(s, x)
      const otros = t.seats.filter((q) => q.id && q.id !== ME && !q.fuera), va = DIRIGIDAS.find((f) => x.startsWith(`${f}, `))
      if (GRITOS[x]) otros.sort(() => Math.random() - 0.5).slice(0, 1 + Math.floor(Math.random() * 5)).forEach((q, i) => setTimeout(() => dice(q, x), 900 + i * 700))
      else if (va && otros.length) setTimeout(() => dice(de(otros), de(['😏', '🤣', '🥶', 'Ni de broma'])), 1500)
    },
    avisar: () => { avisado = true },
    votar: (si) => { if (!t.voto) fallo('Esa votación ya ha acabado'); t.voto.v[ME] = si },
  }
}
