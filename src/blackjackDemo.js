import { MAX, MIN, VIP, suma, vale } from './blackjack'

// Mesa de blackjack de mentira para el ensayo (/?blackjack=1): las mismas reglas que supabase/065_blackjack.sql, en la memoria del móvil y con gente que juega sola.
const rnd = (n) => Math.floor(Math.random() * n), de = (a) => a[rnd(a.length)], carta = () => rnd(52)
const GENTE = [13, 9, 3, 6, 8, 1, 10, 14, 4, 11, 2, 7, 5]

// vip: la mesa VIP. cierra: a qué hora cierra (ms)
export function blackjackDemo({ ME, saldo, mover, fallo, cuantos = 7, vip = false, cierra = null }) {
  const lim = vip ? VIP : { min: MIN, max: MAX }, puede = () => !cierra || Date.now() < cierra
  const m = { v: 1, ronda: 0, estado: 'apuestas', ends: 0, banca: [], neto: vip ? 1250 : -340, manos: [] }
  const bots = GENTE.slice(0, cuantos).map((id, i) => ({ id, racha: [0, 3, -1, 1, 0, -4, 2][i % 7], loco: [0.3, 0.02, 0.15, 0.05][i % 4], di: 0, say: null, hoy: [-997, 120, -65, 35, -310, -185, -620][i % 7], rondas: 9 + i, mejor: [1, 4, 1, 2, 1, 2, 3][i % 7], golpe: [25, 75, 10, 37, 25, 50, 50][i % 7] }))
  const yo = { id: ME, racha: 0, say: null, di: 0, hoy: 0, rondas: 0, mejor: 0, golpe: 0 }
  let viendo = 0, avisado = false, dentro = false
  const cambia = () => { m.v++ }
  const mias = () => m.manos.filter((x) => x.p === ME)
  const dice = (g, t) => { g.say = t; g.di = Date.now(); cambia() }
  const vuelve = (x) => { // lo mismo que bj_banca: cuánto cobra cada mano
    const b = suma(m.banca), s = suma(x.cards)
    return x.est === 'pasa' ? 0 : m.banca.length === 2 && b === 21 ? (x.est === 'bj' ? x.bet : 0) : x.est === 'bj' ? 3 * x.bet : b > 21 || s > b ? 2 * x.bet : s === b ? x.bet : 0
  }
  function banca() {
    m.manos.forEach((x) => { if (x.est === 'juega') x.est = 'planta' })
    if (suma(m.banca) !== 21 && m.manos.some((x) => x.est === 'planta')) while (suma(m.banca) < 17) m.banca.push(carta())
    m.manos.forEach((x) => { x.pago = vuelve(x) })
    for (const g of [yo, ...bots]) {
      const h = m.manos.filter((x) => x.p === g.id); if (!h.length) continue
      const net = h.reduce((a, x) => a + x.pago - x.bet, 0)
      g.racha = net > 0 ? Math.max(g.racha, 0) + 1 : net < 0 ? Math.min(g.racha, 0) - 1 : g.racha; m.neto -= net
      g.hoy += net; g.rondas++; g.mejor = Math.max(g.mejor, g.racha); g.golpe = Math.max(g.golpe, net)
      if (g !== yo && Math.random() < 0.22) setTimeout(() => dice(g, de(net > 0 ? ['😎', '🤣', '🍍', 'Hoy ceno gratis'] : ['😭', '😱', 'Qué robo'])), 3200 + 900 * m.banca.length)
    }
    m.estado = 'banca'; m.ends = Date.now() + (7 + m.banca.length - 2) * 1000; cambia()
  }
  function reparte() {
    m.manos.forEach((x) => { x.cards = [carta(), carta()]; x.est = suma(x.cards) === 21 ? 'bj' : 'juega' })
    m.banca = [carta(), carta()]; m.estado = 'juego'; m.ronda++; m.ends = Date.now() + 22000; cambia()
    bots.forEach((b, i) => { b.piensa = Date.now() + 2600 + rnd(2500) + i * 150 })
    if (suma(m.banca) === 21 || m.manos.every((x) => x.est === 'bj')) banca()
  }
  function pide(x) { x.cards.push(carta()); const s = suma(x.cards); x.est = s > 21 ? 'pasa' : s === 21 ? 'planta' : 'juega' }
  function juega(id, n, act) {
    const h = m.manos.filter((x) => x.p === id), x = h.find((y) => y.n === n)
    if (m.estado !== 'juego' || x?.est !== 'juega') fallo('Esa mano ya está cerrada')
    if (act === 'planto') x.est = 'planta'
    else if (act === 'otra') pide(x)
    else {
      if (x.cards.length !== 2 || h.length > 1) fallo('Eso solo se puede con las dos primeras cartas')
      if (id === ME) { if (x.bet > saldo()) fallo('No te llegan las piñitas'); mover(-x.bet) }
      if (act === 'doblo') { x.bet *= 2; x.doble = true; pide(x); if (x.est === 'juega') x.est = 'planta' } else {
        const as = vale(x.cards[0]) === 11, y = { ...x, n: 2, cards: [x.cards[1], carta()] }
        x.cards = [x.cards[0], carta()]; m.manos.splice(m.manos.indexOf(x) + 1, 0, y)
        for (const z of [x, y]) if (as || suma(z.cards) === 21) z.est = 'planta'
      }
    }
    if (act === 'otra' || act === 'separo') m.ends = Math.max(m.ends, Date.now() + 9000)
    cambia()
    if (!m.manos.some((y) => y.est === 'juega')) banca()
  }
  function bot(b) {
    const x = m.manos.find((y) => y.p === b.id && y.est === 'juega'); if (!x) return
    const s = suma(x.cards), up = vale(m.banca[0]), solo = x.cards.length === 2 && m.manos.filter((y) => y.p === b.id).length === 1
    b.piensa = Date.now() + 900 + rnd(2200)
    if (solo && vale(x.cards[0]) === vale(x.cards[1]) && [8, 11].includes(vale(x.cards[0]))) return juega(b.id, x.n, 'separo')
    if (solo && s === 11 && up < 11) return juega(b.id, x.n, 'doblo')
    juega(b.id, x.n, Math.random() < b.loco || s < (up >= 7 ? 17 : 13) ? 'otra' : 'planto')
  }
  function avanza() {
    const ya = Date.now()
    if (m.estado === 'apuestas') {
      if (!m.ends && !m.manos.length && !m.espera) m.espera = ya + 4000
      if (puede()) bots.forEach((b) => { if (ya > (b.piensa || 0) && !m.manos.some((x) => x.p === b.id) && (m.manos.some((x) => x.p === ME) || (m.ends && Math.random() < 0.12) || (!m.ends && ya > m.espera && Math.random() < 0.03))) { m.manos.push({ p: b.id, n: 1, cards: [], bet: de(vip ? [50, 100, 100, 200, 300, 500] : [5, 10, 10, 25, 25, 50, 100]), est: 'apuesta', doble: false, pago: null }); if (!m.ends) m.ends = ya + 12000; b.piensa = ya + 500; if (m.manos.some((x) => x.p === ME) && m.manos.length === bots.length + 1) m.ends = Math.min(m.ends, ya + 1500); cambia() } })
      if (m.ends && ya > m.ends) reparte()
    } else if (m.estado === 'juego') {
      if (ya > m.ends + 1000) return banca()
      for (const b of bots) if (ya > b.piensa && m.estado === 'juego') bot(b)
    } else if (ya > m.ends) { m.manos.filter((x) => x.p === ME).forEach((x) => { if (!x.dado) { x.dado = true; mover(x.pago) } }); m.manos = []; m.banca = []; m.estado = 'apuestas'; m.ends = 0; m.espera = ya + 5000; bots.forEach((b) => { b.piensa = ya + 700 + rnd(4500) }); cambia() }
  }
  setInterval(() => { if (Date.now() - viendo < 9000) { try { avanza() } catch { /* un jugador de mentira que ya había acabado */ } } }, 250)
  const left = () => (m.ends ? Math.max(0, (m.ends - Date.now()) / 1000) : 0)
  const ver = (conSaldo) => {
    viendo = Date.now()
    return structuredClone({ on: true, cierra: cierra && Math.max(0, (cierra - Date.now()) / 1000), v: m.v, ronda: m.ronda, estado: m.estado, left: left(), neto: m.neto, banca: m.estado === 'juego' ? m.banca.slice(0, 1) : m.banca, avisable: !avisado, saldo: conSaldo ? saldo() : null, manos: m.manos, gente: [...(dentro ? [yo] : []), ...bots].map((g) => ({ id: g.id, racha: g.racha, say: Date.now() - g.di < 6000 ? g.say : null, at: g.di })) })
  }
  return {
    estoy: () => dentro,
    blackjack: async (v = null) => {
      if (v == null) return { on: true, estado: m.estado, neto: m.neto, gente: bots.map((b) => b.id), hoy: [yo, ...bots].filter((g) => g.rondas).sort((a, b) => b.hoy - a.hoy).map((g) => ({ id: g.id, n: g.hoy, rondas: g.rondas, mejor: g.mejor, golpe: g.golpe })) }
      if (v === -1) { dentro = false; return null }
      if (!dentro) { dentro = true; cambia() }
      viendo = Date.now()
      return v === m.v ? { v, left: left() } : ver(v === 0)
    },
    blackjackBet: async (n) => {
      if (m.estado !== 'apuestas') fallo('Ya se han repartido las cartas. Entras en la siguiente')
      if (n && !puede()) fallo('La mesa VIP abre de 22:00 a 00:00')
      if (n && (n < lim.min || n > lim.max)) fallo(`Se apuesta de ${lim.min} a ${lim.max} piñitas`)
      const antes = mias()[0]
      if (n - (antes?.bet || 0) > saldo()) fallo('No te llegan las piñitas')
      mover((antes?.bet || 0) - n)
      if (!n) m.manos = m.manos.filter((x) => x !== antes); else if (antes) antes.bet = n; else { m.manos.push({ p: ME, n: 1, cards: [], bet: n, est: 'apuesta', doble: false, pago: null }); m.ends ||= Date.now() + 12000 }
      if (!m.manos.length) m.ends = 0
      else if (m.manos.length === bots.length + 1) m.ends = Math.min(m.ends, Date.now() + 1500)
      cambia(); return ver(true)
    },
    blackjackPlay: async (ronda, n, act) => { if (ronda !== m.ronda) fallo('Esa mano ya está cerrada'); juega(ME, n, act); return ver(act === 'doblo' || act === 'separo') },
    blackjackSay: async (t) => dice(yo, t),
    blackjackCall: async () => { avisado = true; cambia() },
  }
}
