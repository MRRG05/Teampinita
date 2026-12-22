import { rango } from './poker'

// Mesas de póker de mentira para el ensayo (/?casino=1): las mismas reglas que supabase/018_poker.sql, en la memoria del móvil y con gente que juega sola.
const rnd = (n) => Math.floor(Math.random() * n), de = (a) => a[rnd(a.length)]
const BOTS = [{ id: 13, seat: 3, loco: 0.5 }, { id: 9, seat: 5, loco: 0.12 }, { id: 3, seat: 7, loco: 0.3 }, { id: 6, seat: 2, loco: 0.22 }]
const viva = (s) => s.status === 'in' || s.status === 'allin'

export function mesaDemo({ ME, saldo, mover, fallo }) {
  const t = { id: 1, name: 'Mesa del Turrón', sb: 1, bb: 2, stage: 'wait', hand: 0, board: [], button: 0, turn: null, ends: 0, cur: 0, min: 0, last: null, next: 0, deck: [], seats: [] }
  let avisado = false
  const nuevo = (id, seat, stack) => ({ id, seat, stack, buyin: stack, status: 'out', cards: null, bet: 0, put: 0, acted: false, act: null, say: null, sayAt: 0, misses: 0 })
  const sig = (from, ss) => [...ss].sort((a, b) => ((a.seat - from + 7) % 8) - ((b.seat - from + 7) % 8))[0]
  const yo = () => t.seats.find((s) => s.id === ME), viendo = () => Date.now() - visto < 4000
  let visto = 0

  function turno(s) { t.turn = s.seat; t.ends = Date.now() + 30000; s.piensa = Date.now() + 900 + rnd(1900) }
  function fin(seguidas) {
    const live = t.seats.filter(viva), win = {}, solo = live.length === 1
    if (solo) win[live[0].seat] = t.seats.reduce((a, s) => a + s.put, 0)
    else {
      let prev = 0, resto = t.seats.reduce((a, s) => a + s.put, 0), arriba
      for (const lv of [...new Set(live.map((s) => s.put))].sort((a, b) => a - b)) {
        const pot = t.seats.reduce((a, s) => a + Math.min(s.put, lv) - Math.min(s.put, prev), 0), el = live.filter((s) => s.put >= lv), best = Math.max(...el.map((s) => rango([...s.cards, ...t.board])))
        const w = el.filter((s) => rango([...s.cards, ...t.board]) === best).sort((a, b) => ((a.seat - t.button + 7) % 8) - ((b.seat - t.button + 7) % 8))
        w.forEach((s, i) => { win[s.seat] = (win[s.seat] || 0) + Math.floor(pot / w.length) + (i < pot % w.length) })
        resto -= pot; prev = lv; arriba = w[0]
      }
      if (resto) win[arriba.seat] += resto
    }
    t.seats.forEach((s) => { s.stack += win[s.seat] || 0 })
    t.stage = 'show'; t.turn = null; t.next = Date.now() + (solo ? 4000 : 8000) + 1300 * seguidas
    t.last = { hand: t.hand, board: t.board, seguidas, solo, seats: t.seats.filter((s) => s.put).map((s) => ({ seat: s.seat, id: s.id, win: win[s.seat] || 0, net: (win[s.seat] || 0) - s.put, cards: !solo && viva(s) ? s.cards : null, rank: !solo && viva(s) ? Math.floor(rango([...s.cards, ...t.board]) / 1e6) : null })) }
    const g = t.last.seats.find((x) => x.net > 0 && x.id !== ME)
    if (g && Math.random() < 0.5) dice(t.seats.find((s) => s.id === g.id), de(['😎', '🤣', '🍍', '¡Vamos!']))
  }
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
    t.seats.forEach((s) => Object.assign(s, { cards: null, bet: 0, put: 0, acted: false, act: null, status: 'out' }))
    const ss = t.seats.filter((s) => s.stack > 0), b = sig(t.button, ss), s1 = ss.length === 2 ? b : sig(b.seat, ss), s2 = sig(s1.seat, ss)
    const d = Array.from({ length: 52 }, (_, i) => i); for (let i = 51; i > 0; i--) { const j = rnd(i + 1);[d[i], d[j]] = [d[j], d[i]] }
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
    if (Math.random() < 0.09) dice(s, de(['😎', '🤥', 'Me lo huelo', '😱', 'Qué lento…']))
    if ((f > 0.62 || farol) && sube > t.cur && pide < s.stack * 0.5) return juega(s, 'raise', f > 0.8 && Math.random() < loco * 0.5 ? max : sube)
    if (!pide) return juega(s, 'check')
    return juega(s, f + loco * 0.1 > pide / (pide + bote) + (pide > s.stack / 2 ? 0.22 : 0.04) ? 'call' : 'fold')
  }
  function avanza() {
    if (!t.seats.length) t.seats = BOTS.map((b) => nuevo(b.id, b.seat, 60 + rnd(120)))
    if (t.stage === 'wait' || t.stage === 'show') {
      if (Date.now() < t.next) return
      t.seats.forEach((s) => { if (s.id !== ME && s.stack < 10) { s.stack += 100; s.buyin += 100 } })
      if (t.seats.filter((s) => s.stack > 0).length > 1) reparte()
      return
    }
    const s = t.seats.find((x) => x.seat === t.turn)
    if (s.id !== ME) { if (Date.now() > s.piensa) bot(s) } else if (Date.now() > t.ends + 1000) juega(s, s.bet < t.cur ? 'fold' : 'check')
  }
  setInterval(() => { if (viendo()) avanza() }, 300)

  return {
    gente: () => (t.seats.length ? t.seats.filter((s) => !s.fuera).map((s) => s.id) : BOTS.map((b) => b.id)),
    poker: async (id) => {
      visto = Date.now(); if (id === 1 && !t.seats.length) avanza()
      const x = id === 1 ? t : { ...t, id: 2, name: 'Mesa del Mazapán', seats: [], stage: 'wait', board: [], last: null }
      return structuredClone({
        id: x.id, name: x.name, sb: 1, bb: 2, stage: x.stage, hand: x.hand, board: x.board, button: x.button, turn: x.turn, cur: x.cur, min: x.cur + x.min, left: Math.max(0, (x.ends - Date.now()) / 1000), next: Math.max(0, (x.next - Date.now()) / 1000), last: x.stage === 'show' ? x.last : null,
        pot: x.seats.reduce((a, s) => a + s.put, 0), saldo: saldo(), avisable: !avisado, mesas: [{ id: 1, name: t.name, gente: t.seats.filter((s) => !s.fuera).map((s) => s.id) }, { id: 2, name: 'Mesa del Mazapán', gente: [] }],
        seats: x.seats.filter((s) => !s.fuera).map((s) => ({ seat: s.seat, id: s.id, stack: s.stack, buyin: s.buyin, status: s.status, bet: s.bet, act: s.act, leaving: false, lejos: false, cards: s.id === ME ? s.cards : null, say: Date.now() - s.sayAt < 6000 ? s.say : null })).sort((a, b) => a.seat - b.seat),
      })
    },
    pokerSit: async (id, n) => {
      if (id !== 1) fallo('En el ensayo solo hay gente en la Mesa del Turrón')
      if (n > saldo()) fallo('No te llegan las piñitas')
      const s = yo(); mover(n, 0)
      if (s) { s.stack += n; s.buyin += n } else t.seats.push(nuevo(ME, 1, n))
    },
    pokerAct: async (hand, act, to) => { const s = yo(); if (!s || t.hand !== hand || t.turn !== s.seat) fallo('Ahora no te toca'); juega(s, act, to) },
    pokerLeave: async () => {
      const s = yo(); if (!s) return
      if (viva(s) && !['wait', 'show'].includes(t.stage)) { if (t.turn === s.seat) juega(s, 'fold'); else { s.status = 'fold'; if (t.seats.filter(viva).length === 1) fin(0) } }
      mover(-s.buyin, s.stack - s.buyin); s.buyin = s.stack = 0; s.fuera = true
      const quita = () => { t.seats = t.seats.filter((x) => !x.fuera) }
      if (['wait', 'show'].includes(t.stage)) quita(); else { s.id = 0; s.fuera = true; const i = setInterval(() => { if (['wait', 'show'].includes(t.stage)) { quita(); clearInterval(i) } }, 200) }
    },
    pokerSay: async (x) => { const s = yo(); if (s) dice(s, x) },
    pokerCall: async () => { avisado = true },
  }
}
