import { useEffect, useMemo, useState } from 'react'
import { Avatar } from '../caras'
import { ANYO, LUJO, MERITOS, piezasDe, TIRADAS, GRATIS, RODILLO, RODILLO_B, TIENDA, acierta, cobra, corto, cuotaDuelo, abreAnyo, enEnsayo, paga, premioTraga } from '../casino'
import { ajedrezDemo } from '../ajedrezDemo'
import { blackjackDemo } from '../blackjackDemo'
import { servidorCarreras } from '../carrerasDemo'
import { mesaDemo } from '../pokerDemo'
import { DialogHost, notify } from '../ui'
import { fmtShort } from '../util'
import munecos from '../../supabase/022_munecos.sql?raw'
import rasgos from '../../supabase/066_rasgos.sql?raw'
import adornos from '../../supabase/089_titulos_marcos.sql?raw'
import barajas from '../../supabase/090_barajas.sql?raw'
import tableros from '../../supabase/115_ajedrez.sql?raw'
import atuendos from '../../supabase/067_atuendos_lujo.sql?raw'
import monedas from '../../supabase/028_monedas.sql?raw'
import lujo from '../../supabase/035_lujo.sql?raw'
import anyo from '../../supabase/190_anyo.sql?raw'
import meritos from '../../supabase/210_meritos.sql?raw'
import AnuncioCasino from './AnuncioCasino'
import AnuncioExtras from './AnuncioExtras'
import Novedades from './Novedades'
import Casino from './Casino'
import { MeritoGanado } from './Meritos'
import { AvisoBroma, CasinoHoy, casinoDot, useCasino } from './CasinoHoy'
import Wall from './Wall'

// Ensayo del casino con un servidor de mentira en la memoria del móvil: /?casino=1. No lee ni guarda nada en la liga; al recargar, empieza de cero.
const NAMES = ['Alvarito', 'Andrea Zapico', 'Antonio', 'Camille', 'Carmen', 'Claudia', 'Cristi', 'Esther', 'Mabel', 'Mario', 'Michel', 'Miguel', 'Pablo', 'Paula']
const ICONS = ['⚡', '💉', '🚒', '🥐', '🏖️', '📣', '👶', '✈️', '💊', '🪖', '📜', '💻', '🧠', '🍎']
const PRECIO = { santa: 50, reno: 50, cotillon: 60, elfo: 80, gafas: 100, cordobes: 130, pina: 200, corona: 400, nieve: 40, espumillon: 70, luces: 110, fuego: 180, oro: 300, polvoron: 30, cunado: 40, siesta: 40, gambas: 50, vip: 60, ludopata: 70, leyenda: 80, jeque: 150, lobo: 250, caramelo: 60, nevada: 60, noche: 100, neon: 140, dorado: 250, beso: 15, carbon: 25, tomate: 25, payaso: 30, rotulador: 40, limpiar: 10 }
for (const [, id, precio] of (munecos + barajas + tableros + rasgos + atuendos + adornos + monedas + lujo + anyo + meritos).matchAll(/\('([a-z]+(?:-[a-z]+)?)','[a-z]+',(\d+)\)/g)) PRECIO[id] = +precio // las piezas del muñeco y las monedas, con los precios de verdad
const ME = 12, dia = (i) => new Date(Date.UTC(2026, 11, 23 + i)).toISOString().slice(0, 10)
const rnd = (n) => Math.floor(Math.random() * n), de = (a) => a[rnd(a.length)], hace = (m) => new Date(Date.now() - m * 60000).toISOString(), en = (h) => new Date(Date.now() + h * 3600000).toISOString()
const medianoche = () => { const d = new Date(); d.setHours(24, 0, 0, 0); return new Date(d - Date.now() < 600000 ? +d + 86400000 : +d).toISOString() }
const fallo = (t) => { throw new Error(t) }
const red1 = (x) => Math.round(x * 10) / 10

function servidor(limpio, vivo, ganados = []) {
  let id = 100, hoy = 1
  const skill = NAMES.map((_, i) => 18 + ((i * 7) % 13) * 2.6), w = skill.map((x) => x ** 1.5), W = w.reduce((a, x) => a + x, 0), I = w.reduce((a, x) => a + 1 / x, 0), cap = (x, m) => red1(Math.min(m, Math.max(1.2, x)))
  const gente = NAMES.map((name, i) => { const p = w[i] / W; return { id: i + 1, name, emoji: ICONS[i], w: w[i], gana: cap(0.9 / p, 25), podio: cap(0.9 / (1 - (1 - p) ** 3), 12), ultimo: cap(0.9 / (1 / w[i] / I), 25), olvida: cap(0.9 / ((1 + (i % 4 === 1)) / 7), 15) } })
  const yo = { paga: 60, juegos: 40, trivial: 20, apuestas: 320, retos: 0, mesas: 0, gastado: 0, en_juego: 0 }
  const saldo = () => 100 + yo.paga + yo.juegos + yo.trivial + yo.apuestas + yo.retos + yo.mesas - yo.gastado - yo.en_juego
  const otros = Object.fromEntries(gente.map((p) => [p.id, { total: 120 + rnd(260), net: rnd(160) - 80 }]))
  const looks = { Pablo: { pelo: 'pelo-verde', corte: 'corte-cresta', titulo: 'siesta', muro: 'neon', broma: { id: 1, item: 'tomate', de: 'Antonio', hasta: en(20) } }, Mabel: { gorro: 'diamantes', marco: 'ventisca', titulo: 'magnate', muro: 'dorado', tapete: 'tapete', entrada: 'alfombra', trono: 'trono' }, Claudia: { pelo: 'pelo-rosa', corte: 'corte-princesa', marco: 'luces', muro: 'caramelo' }, Antonio: { titulo: 'lobo', marco: 'fuego', muro: 'noche', compcol: 'compcol-oro' }, Esther: { gorro: 'reno', marco: 'nieve', muro: 'nevada' }, Mario: { gorro: 'gafas', titulo: 'cunado' }, Miguel: { broma: { id: 2, item: 'rotulador', de: 'Pablo', hasta: en(22) } } }
  if (limpio) delete looks.Miguel // sin la broma de Pablo tapando la cara
  const tengo = ganados.flatMap(piezasDe)
  const bromas = [{ id: 2, de: 13, a: ME, item: 'rotulador', at: hace(90) }, { id: 1, de: 3, a: 13, item: 'tomate', at: hace(200) }]
  const azar = (who, day) => { const kind = de(['gana', 'gana', 'podio', 'podio', 'duelo', 'ultimo', 'olvida']), t = de(gente.filter((p) => p.id !== who)), r = de(gente.filter((p) => p !== t && p.id !== who)); return { id: ++id, day, who, kind, target: t.id, rival: kind === 'duelo' ? r.id : null, stake: de([5, 10, 10, 20, 25, 50]), odds: kind === 'duelo' ? cuotaDuelo(t, r) : t[kind], payout: null } }
  const mesaDe = (day) => gente.filter((p) => p.id !== ME && Math.random() < 0.6).map((p) => azar(p.id, day))
  const mia = (kind, target, rival, stake, day) => { const t = gente[target - 1]; yo.en_juego += stake; return { id: ++id, day, who: ME, kind, target, rival, stake, odds: rival ? cuotaDuelo(t, gente[rival - 1]) : t[kind], payout: null } }
  let abiertas = [], ocultas = mesaDe(dia(2)), vivas = [...mesaDe(dia(1)), mia('gana', 9, null, 10, dia(1)), mia('podio', 3, null, 20, dia(1)), mia('duelo', 12, 13, 10, dia(1))], pagadas = null
  const quedo = (r) => { r.hasta = en(23); return r }
  let retos = [quedo({ id: ++id, a: 13, b: ME, game: 'ppt', stake: 20, ma: 'pta' }), quedo({ id: ++id, a: 3, b: ME, game: 'dado', stake: 15, ma: '' }), quedo({ id: ++id, a: 9, b: null, game: 'pares', stake: 25, ma: 'p3' })]
  const jugados = [{ id: ++id, a: 10, b: 8, game: 'moneda', stake: 30, ma: 'c', mb: '', result: { sale: 'x' }, winner: 8, at: hace(40) }, { id: ++id, a: 6, b: 11, game: 'dado', stake: 10, ma: '', mb: '', result: { a: [6, 5], b: [2, 2] }, winner: 6, at: hace(95) }]
  const tiradas = [7, 32, 0, 15, 22].map((n, i) => ({ id: ++id, who: [1, 9, 4, 13, 6][i], n, amount: [-10, 25, -50, 10, -5][i] })).reverse()
  let boletos = 3, palancas = TIRADAS
  const extra = { rasca: 0, traga: 0, dorado: 0, juegos: 2, dejuegos: 2, marcas: 1, racha: 1, rescate: false, ult: [] } // lo ganado usando la app; cada noche del ensayo cuenta como un día jugado entero
  const dar = (what, n, why) => { extra[what] += n; extra.ult.unshift({ id: ++id, what, n, why, at: new Date().toISOString() }) }
  const jugado = () => { dar('rasca', 2, 'juego'); dar('traga', 10, 'juego'); if (extra.racha % 5 === 3) dar('traga', 10, 'racha'); if (extra.racha % 5 === 0) dar('dorado', 1, 'racha') }
  jugado(); dar('rasca', 1, 'marca')
  let lleva = 26 // la barra del cofre
  const bote = { hay: +new URLSearchParams(location.search).get('bote') || 1240, minimo: 1000, apuesta: 20, uno: 150, quedan: 20, ult: [{ id: 1, who: 7, n: 1128, at: hace(90) }], parte: 4, diario: 200, regalo: 0 }, alBote = (p) => { bote.hay += Math.floor(p / bote.parte); bote.uno = bote.hay < bote.minimo ? null : 150 } // en el ensayo salta mucho más que de verdad
  const premios = [{ id: ++id, who: 8, r: ['pina', 'pina', 'pina'], pays: 250 }, { id: ++id, who: 13, r: ['cara', 'cara', 'cara'], pays: 200 }, { id: ++id, who: 3, r: ['campana', 'campana', 'campana'], pays: 160 }]
  // «¿Quién es más probable que…?»: preguntas solo para el ensayo; las de verdad son sorpresa
  const PREG = ['se coma el turrón que era para las visitas', 'se pierda yendo a un sitio que ya conoce', 'mande un mensaje al grupo que no era', 'diga «la última» y se quede tres horas más']
  const votan = () => { const fav = [de(gente).id, de(gente).id, de(gente).id]; return gente.filter((p) => p.id !== ME && Math.random() < 0.8).map((p) => ({ who: p.id, vote: Math.random() < 0.7 ? de(fav) : de(gente).id, bet: Math.random() < 0.4 ? de(fav) : null })) }
  let votos = votan(), miVoto = null, salio = null
  const destapar = () => {
    const n = {}; [...votos, ...(miVoto ? [{ vote: miVoto.vote }] : [])].forEach((v) => { n[v.vote] = (n[v.vote] || 0) + 1 })
    const top = Object.entries(n).map(([i, k]) => ({ id: +i, n: k, pos: 1 + Object.values(n).filter((x) => x > k).length })).sort((x, y) => x.pos - y.pos), ok = (b) => top.some((t) => t.pos === 1 && t.id === b)
    const neto = !miVoto?.stake ? 0 : ok(miVoto.bet) ? 2 * miVoto.stake : -miVoto.stake
    if (miVoto) { yo.en_juego -= miVoto.stake; yo.apuestas += neto }
    salio = { day: dia(hoy), q: PREG[(hoy - 1) % PREG.length], total: votos.length + !!miVoto, top: top.filter((t) => t.pos <= 3).slice(0, 6), aciertan: [...(neto > 0 ? [ME] : []), ...votos.filter((v) => v.bet && ok(v.bet)).map((v) => v.who)], yo: miVoto && { ...miVoto, neto } }
    votos = votan(); miVoto = null
  }
  const msgs = [['Pablo', '¿QUIÉN HA SIDO EL DEL TOMATE?'], ['Antonio', 'Yo solo pasaba por allí 🍅'], ['Mabel', 'Las que tenemos corona no hablamos de esas cosas'], ['Esther', 'He puesto 50 a que Pablo se olvida de jugar mañana'], ['Claudia', '¡Yo también! 😂'], ['Mario', 'Esto es la ruina del grupo']].map(([name, body], i) => ({ id: i + 1, name, emoji: ICONS[NAMES.indexOf(name)], body, mine: false, created_at: hace(60 - i * 7) }))

  function resolver(r, mb) {
    const x = { ...r, mb, at: new Date().toISOString() }, g = r.game
    if (g === 'dado') { let a, b; do { a = [1 + rnd(6), 1 + rnd(6)]; b = [1 + rnd(6), 1 + rnd(6)] } while (a[0] + a[1] === b[0] + b[1]); x.result = { a, b }; x.winner = a[0] + a[1] > b[0] + b[1] ? r.a : r.b }
    if (g === 'ppt') { const B = { p: 't', a: 'p', t: 'a' }, n = (u, v) => [0, 1, 2].filter((i) => B[u[i]] === v[i]).length, a = n(r.ma, mb), b = n(mb, r.ma); x.result = { a, b }; x.winner = a > b ? r.a : b > a ? r.b : null }
    if (g === 'pares') { const s = +r.ma[1] + +mb; x.result = { suma: s }; x.winner = (s % 2 === 0) === (r.ma[0] === 'p') ? r.a : r.b }
    if (g === 'moneda') { x.result = { sale: de(['c', 'x']) }; x.winner = x.result.sale === r.ma ? r.a : r.b }
    retos = retos.filter((y) => y.id !== r.id); jugados.unshift(x)
    if (x.winner && (r.a === ME || r.b === ME)) yo.retos += x.winner === ME ? r.stake : -r.stake
    return x
  }
  // Los que he lanzado los contesta alguien a los pocos segundos (en la app de verdad, cuando entre)
  const contesta = (r) => setTimeout(() => {
    if (!retos.includes(r)) return
    r.b ||= de(gente.filter((p) => p.id !== ME)).id; yo.en_juego -= r.stake
    resolver(r, r.game === 'ppt' ? de(['ppa', 'tap', 'aat', 'ptt', 'apt']) : r.game === 'pares' ? String(rnd(6)) : '')
  }, 6000)
  const cobrarme = (n) => (n > saldo() ? fallo('No te llegan las piñitas') : n)
  const poker = mesaDemo({ ME, saldo, fallo, mover: (aparta, gana) => { yo.en_juego += aparta; yo.mesas += gana } })
  const blackjack = blackjackDemo({ ME, saldo, fallo, cuantos: +new URLSearchParams(location.search).get('gente') || 7, mover: (n) => { yo.mesas += n } })
  // La mesa VIP: /?blackjack=vip la enseña abierta /?blackjack=anuncio, con su anuncio, y /?blackjack=1, cerrada. &cierra=40 la cierra a los 40 segundos
  const q = new URLSearchParams(location.search), vipOn = ['vip', 'anuncio'].includes(q.get('blackjack')), cierraVip = Date.now() + (+q.get('cierra') || 5400) * 1000
  const vip = blackjackDemo({ ME, saldo, fallo, vip: true, cierra: cierraVip, cuantos: +q.get('gente') || 4, mover: (n) => { yo.mesas += n } }), enBj = (f) => (...a) => (vip.estoy() ? vip : blackjack)[f](...a)
  const bjTodo = {
    blackjack: async (v = null) => { if (v === -1) vip.blackjack(-1); const r = await blackjack.blackjack(v), abierta = vipOn && Date.now() < cierraVip; if (v == null) r.vip = { on: abierta, left: abierta ? (cierraVip - Date.now()) / 1000 : 12240, estreno: !vipOn, gente: abierta ? (await vip.blackjack()).gente : [] }; return r },
    blackjackVip: vip.blackjack, blackjackVipBet: vip.blackjackBet, blackjackBet: blackjack.blackjackBet, blackjackPlay: enBj('blackjackPlay'), blackjackSay: enBj('blackjackSay'), blackjackCall: enBj('blackjackCall'),
  }
  // El casino vivo (/?casino=vivo, y con &calma=1 no pasa nada nuevo, para ver los avisos de antes): lo que va pasando en las mesas, cómo va hoy cada uno y el golpe del día.
  const ult = [[13, 'blackjack', 'mal', 300, 2], [8, 'traga', 'gana', 250, 6], [13, 'blackjack', 'racha', 5, 11], [4, 'ruleta', 'pierde', 100, 19], [10, 'blackjack', 'bien', 500, 34], [9, 'ruleta', 'pierde', 200, 95], [3, 'traga', 'racha', 4, 150], [12, 'ruleta', 'gana', 340, 210], [13, 'ruleta', 'pierde', 500, 260], [6, 'blackjack', 'mal', 300, 330], [1, 'ruleta', 'bote', 1240, 400]].map(([who, juego, tipo, n, m]) => ({ id: 1000 - m, who, juego, tipo, n, at: hace(m) }))
  const van = { 10: 500, 8: 235, 1: 60, 6: -45, 4: -120, 13: -300 }
  let golpe = { who: 8, juego: 'traga', n: 250, at: hace(6), antes: 13 }, idv = 1000, mano = null
  const pasa = (who, juego, n, tipo = 'gana') => {
    const x = { id: ++idv, who, juego, tipo, n: Math.abs(n), at: new Date().toISOString() }
    let g = null
    if (['gana', 'bote'].includes(tipo) && n > golpe.n) { g = { antes: golpe.who === who ? null : golpe.who }; golpe = { who, juego, n, at: x.at, antes: g.antes } }
    if (!['racha', 'mal', 'bien'].includes(tipo)) van[who] = (van[who] || 0) + n
    if (Math.abs(n) >= 100 || tipo === 'racha') { ult.unshift(x); ult.length = Math.min(ult.length, 40) }
    return g
  }
  const pasaba = [[13, 'blackjack', -200, 'pierde'], [10, 'blackjack', 340], [13, 'blackjack', -500, 'mal'], [1, 'traga', 4, 'racha'], [3, 'ruleta', 175], [6, 'blackjack', -150, 'pierde'], [13, 'traga', 490], [9, 'ruleta', 895, 'bote']]
  if (vivo && !new URLSearchParams(location.search).has('calma')) setInterval(() => { const x = pasaba.shift(); if (x) { pasa(...x); pasaba.push(x) } }, 16000)
  // Las carreras, con su servidor de mentira. El fútbol y el bingo están de vacaciones, como en la app. Lo que se gana o se pierde ahí pasa al saldo de aquí
  const otro = (S) => { let prev = S.saldo(); const cuadra = () => { yo.mesas += S.saldo() - prev; prev = S.saldo() }; return (f) => async (...a) => { const r = await f(...a); cuadra(); return r?.saldo != null ? { ...r, saldo: saldo() } : r } }
  const anexo = () => Object.assign({}, ...[servidorCarreras({ gente, ME })].map((S) => { const pon = otro(S); return Object.fromEntries(Object.entries(S.A).map(([k, f]) => [k, pon(f)])) }))
  const ajedrez = ajedrezDemo({ ME, gente, saldo, fallo, mover: (n) => { yo.mesas += n } })
  const get = () => structuredClone({
    vivo: vivo ? { golpe, ult, hoy: Object.entries(van).filter((x) => x[1]).map(([i, n]) => ({ id: +i, n })) } : undefined, on: true, rasca: boletos + extra.rasca, extra, bote, poker: poker.gente(), now: new Date().toISOString(), next: hoy < 10 ? { day: dia(hoy + 1), closes_at: medianoche() } : null, mesa: new Set(ocultas.map((b) => b.who)).size + (abiertas.length > 0),
    yo: { ...yo, saldo: saldo() }, gente, mias: abiertas,
    mesas: [{ day: dia(hoy), reveal_at: medianoche(), done: false, bets: vivas }, ...(pagadas ? [{ day: dia(hoy - 1), reveal_at: hace(300), done: true, bets: pagadas }] : [])].filter((m) => m.bets.length),
    ricos: gente.map((p) => (p.id === ME ? { id: ME, total: saldo() + yo.en_juego, apuestas: yo.apuestas + yo.retos + yo.mesas } : { id: p.id, total: otros[p.id].total, apuestas: otros[p.id].net })).sort((x, y) => y.total - x.total),
    retos: retos.map(({ ma, ...r }) => ({ ...r, lado: ['pares', 'moneda'].includes(r.game) ? ma[0] : null, move: r.a === ME ? ma : null })), jugados,
    traga: { quedan: palancas + extra.traga, premios: premios.slice(0, 8), bonus: pronto ? null : { lleva, tope: 30 } }, ruleta: { ultimas: tiradas.slice(0, 10) }, items: PRECIO, tengo, looks, bromas: bromas.slice(0, 8),
  })
  const estrenos = vivo ? ['traga', 'blackjack'] : vipOn ? ['blackjack'] : [], pronto = new URLSearchParams(location.search).has('pronto') // ?casino=1&pronto=1: la tragaperras aún sin su bonus
  const A = {
    ...poker, ...bjTodo, ...ajedrez,
    casino: async () => get(),
    bingo: async () => ({ on: false }), carreras: async () => ({ on: false }), futbol: async () => ({ on: false }), ...(vivo ? anexo() : {}),
    estreno: async (juego) => { if (estrenos.includes(juego)) return 0; estrenos.push(juego); yo.mesas += 50; return 50 },
    quien: async () => structuredClone({ hoy: { day: dia(hoy), q: PREG[(hoy - 1) % PREG.length], closes_at: medianoche(), votos: votos.length + !!miVoto, yo: miVoto }, res: salio }),
    traga: async (stake) => {
      cobrarme(stake); if (palancas + extra.traga < 1) fallo('No te quedan tiradas. Gana más jugando, o espera a mañana.')
      const r = Math.random() < 0.12 ? ['bonus', 'bonus', 'bonus'] : [de(RODILLO_B), de(RODILLO_B), de(RODILLO_B)], ronda = r.every((k) => k === 'bonus') ? Array.from({ length: GRATIS }, () => { const g = [de(RODILLO), de(RODILLO), de(RODILLO)]; return { r: g, pays: 2 * stake * premioTraga(g).veces } }) : undefined // en el ensayo sale mucho más
      const pays = stake * premioTraga(r).veces + (ronda || []).reduce((a, x) => a + x.pays, 0), cofre = ++lleva >= 30 ? stake * de([2, 2, 2, 4, 4, 6, 10]) : undefined
      if (cofre) { lleva = 0; yo.mesas += cofre }
      palancas ? palancas-- : extra.traga--; yo.mesas += pays - stake; if (pays < stake) alBote(stake - pays); if (pays >= 8 * stake) premios.unshift({ id: ++id, who: ME, r, pays })
      mano = vivo && pays > stake && !ronda ? { hay: pays, van: 0 } : null
      const g = vivo ? pasa(ME, 'traga', pays + (cofre || 0) - stake, pays + (cofre || 0) >= stake ? 'gana' : 'pierde') : null
      return { r, stake, pays, ronda, cofre, doble: !!mano || undefined, golpe: g || undefined }
    },
    doble: async (color) => {
      if (!mano) fallo('Eso ya no se puede doblar')
      const c = rnd(52), gana = (color === 'rojo') === (((c / 13) | 0) % 2 === 1)
      yo.mesas += gana ? mano.hay : -mano.hay; mano = gana ? { hay: mano.hay * 2, van: mano.van + 1 } : null
      const r = { c, gana, hay: mano?.hay || 0, van: mano?.van || 0 }; if (mano?.van >= 3) mano = null
      return r
    },
    rasca: async () => {
      if (boletos + extra.rasca < 1) fallo('No te quedan boletos. Gana más jugando, o espera a mañana.')
      const r = Math.random(), premio = saldo() < 20 ? (r < 0.6 ? 30 : r < 0.9 ? 50 : 100) : r < 0.4 ? 0 : r < 0.7 ? 10 : r < 0.88 ? 20 : r < 0.98 ? 50 : 100
      yo.juegos += premio; boletos ? boletos-- : extra.rasca--; return { premio, quedan: boletos + extra.rasca }
    },
    dorado: async () => { const premio = de([100, 100, 150, 200, 500]); yo.juegos += premio; extra.dorado--; return { premio, quedan: extra.dorado } },
    playQuien: async (day, vote, bet, stake) => { const antes = miVoto?.stake || 0; if (stake > saldo() + antes) fallo('No te llegan las piñitas'); if (!miVoto) yo.juegos += 5; yo.en_juego += stake - antes; miVoto = { vote, bet, stake } },
    bet: async (day, kind, target, rival, stake) => { cobrarme(stake); if (abiertas.some((b) => b.kind === kind && b.target === target && b.rival === rival)) fallo('Esa ya la tienes apostada'); abiertas.push(mia(kind, target, rival, stake, day)) },
    unbet: async (b) => { const x = abiertas.find((y) => y.id === b); yo.en_juego -= x.stake; abiertas = abiertas.filter((y) => y !== x) },
    buy: async (item, target) => {
      cobrarme(PRECIO[item]); yo.gastado += PRECIO[item]
      if (item === 'limpiar') return void (looks.Miguel = { ...looks.Miguel, broma: null })
      if (target) { const n = NAMES[target - 1]; bromas.unshift({ id: ++id, de: ME, a: target, item, at: new Date().toISOString() }); looks[n] = { ...looks[n], broma: { id, item, de: 'Miguel', hasta: en(24) } }; return }
      tengo.push(item); A.wear(LUJO[item] || ANYO[item] || Object.keys(TIENDA).find((k) => TIENDA[k].items[item]), item)
    },
    wear: async (kind, item) => { looks.Miguel = { ...looks.Miguel, [kind]: item } },
    saveLook: async (look) => {
      const falta = Object.values(look).filter((k) => k && !tengo.includes(k)), total = falta.reduce((a, k) => a + PRECIO[k], 0)
      cobrarme(total); yo.gastado += total; tengo.push(...falta)
      const { gorro, marco, titulo, muro, broma, moneda, tapete, entrada, trono, baraja, piezas, tablero } = looks.Miguel || {}; looks.Miguel = { gorro, marco, titulo, muro, broma, moneda, tapete, entrada, trono, baraja, piezas, tablero, ...look }
    },
    spin: async (bets) => {
      const stake = cobrarme(Object.values(bets).reduce((a, x) => a + x, 0)), n = rnd(37), pays = Object.entries(bets).reduce((a, [k, v]) => a + (acierta(k, n) ? v * paga(k) : 0), 0)
      yo.mesas += pays - stake; tiradas.unshift({ id: ++id, who: ME, n, amount: pays - stake })
      if (pays < stake) alBote(stake - pays)
      let gana = 0; if (stake >= 20 && bote.quedan > 0) { bote.quedan--; if (bote.hay >= bote.minimo && Math.random() < 0.2) { gana = bote.hay; yo.mesas += gana; bote.hay = 0; bote.uno = null; bote.regalo = 0; bote.ult = [{ id: ++id, who: ME, n: gana, at: new Date().toISOString() }] } }
      const g = vivo ? pasa(ME, 'ruleta', pays + gana - stake, gana ? 'bote' : pays >= stake ? 'gana' : 'pierde') : null
      return { n, stake, pays, bote: gana, golpe: g || undefined }
    },
    reto: async (game, to, stake, move) => { cobrarme(stake); yo.en_juego += stake; const r = quedo({ id: ++id, a: ME, b: to, game, stake, ma: move }); retos.unshift(r); contesta(r) },
    playReto: async (rid, move) => { const r = retos.find((x) => x.id === rid); cobrarme(r.stake); r.b = ME; return structuredClone(resolver(r, move)) },
    dropReto: async (rid) => { const r = retos.find((x) => x.id === rid); if (!r) fallo('Ese reto ya no está'); if (r.a === ME) yo.en_juego -= r.stake; retos = retos.filter((x) => x !== r) },
    // Marcas inventadas, para ver la vitrina. Con ganados, como quedaría después de la entrega
    meritos: async () => {
      const top = (...ids) => ({ top: ids.map(([id, n]) => ({ id, n })) })
      if (ganados.length) return { cerrado: true, m: Object.fromEntries([['campeon', [2]], ['plata', [9]], ['bronce', [5]], ['pleno', [2, 3, 5, 6, 9, 10, 11]], ['poker', [1]], ['bj', [6]], ['ruleta', [10]], ['oraculo', [4]], ['salon', [14]], ['ruina', [13]]].map(([k, ids]) => [k, top(...(ganados.includes(k) ? (k === 'pleno' ? [...ids, ME] : [ME]) : ids).map((i) => [i, 0]))])) }
      return { cerrado: false, m: { pleno: { yo: 16, de: 16, puede: true }, poker: { ...top([1, 640]), yo: -85 }, bj: { ...top([6, 310]), yo: 120 }, ruleta: { ...top([10, 1450]), yo: -60 }, oraculo: { ...top([4, 505]), yo: null }, salon: { ...top([14, 38]), yo: 12 }, ruina: { ...top([13, -1230]), yo: -25 } } }
    },
    visto: () => null, frase: async () => null, pollVotes: async () => [], votePoll: async () => {}, messages: async () => msgs.slice(), reactions: async () => [], react: async () => {},
    post: async (body) => { msgs.push({ id: msgs.length + 1, name: 'Miguel', emoji: '💻', body, mine: true, created_at: new Date().toISOString() }) },
  }
  // Pasa una noche: se paga lo que estaba en juego, se destapa lo apostado y se abre la mesa del día siguiente
  function noche() {
    if (hoy >= 10) return
    destapar()
    const R = gente.map((p, i) => ({ id: p.id, jugo: Math.random() > (i % 4 === 1 ? 0.25 : 0.1), total: Math.round(skill[i] * (0.5 + Math.random() * 1.1)) })).map((r) => (r.jugo ? r : { ...r, total: 0 })), J = R.filter((r) => r.jugo)
    const top = Math.max(...J.map((r) => r.total)), bot = Math.min(...J.map((r) => r.total))
    vivas.forEach((b) => {
      const x = R[b.target - 1], y = b.rival && R[b.rival - 1]
      const ok = { gana: x.jugo && x.total === top, podio: x.jugo && J.filter((r) => r.total > x.total).length < 3, ultimo: x.jugo && x.total === bot, olvida: !x.jugo, duelo: y && x.total > y.total }[b.kind]
      b.payout = y && x.total === y.total ? b.stake : ok ? cobra(b.stake, b.odds) : 0
      if (b.who === ME) { yo.en_juego -= b.stake; yo.apuestas += b.payout - b.stake } else { otros[b.who].total += b.payout - b.stake; otros[b.who].net += b.payout - b.stake }
    })
    pagadas = vivas.sort((x, y) => y.payout - x.payout); vivas = [...ocultas, ...abiertas]; abiertas = []; hoy++; ocultas = mesaDe(dia(hoy + 1)); boletos = 3; palancas = TIRADAS
    bote.hay += 60 + rnd(160); bote.uno = bote.hay < bote.minimo ? null : 150; bote.quedan = 20; if (bote.hay > 2200) { bote.ult = [{ id: ++id, who: 7, n: bote.hay, at: new Date().toISOString() }]; bote.hay = 35; bote.regalo = 0 }
    extra.racha++; extra.marcas = 0; dar('rasca', 1 + rnd(3), 'trivial'); if (Math.random() < 0.4) dar('rasca', 1 + rnd(3), 'podio'); jugado()
    yo.paga += 20; yo.juegos += 20; yo.trivial += 10; gente.forEach((p) => { otros[p.id].total += 50 })
  }
  return { A, noche, hoy: () => dia(hoy) }
}

export default function CasinoDemo({ muneco = false, sala = 'apuestas', vivo = false, anyo = false, merito = false }) {
  const ganados = useMemo(() => (merito && merito !== '1' ? (merito === 'todos' ? Object.keys(MERITOS) : merito.split(',')).filter((k) => MERITOS[k]) : []), [])
  const S = useMemo(() => servidor(vivo || muneco || anyo || sala !== 'apuestas', vivo, ganados), []), { A } = S
  const [me] = useState(() => { enEnsayo(); abreAnyo(); return { id: ME, name: 'Miguel', emoji: '💻' } })
  const [tab, setTab] = useState('casino')
  const [ir, setIr] = useState(merito ? { sala: 'tienda', seccion: 'merito' } : anyo ? { sala: 'tienda', seccion: 'anyo' } : muneco ? { sala: 'tienda', editor: true } : vivo ? null : { sala, vip: new URLSearchParams(location.search).get('blackjack') === 'vip' })
  const [n, setN] = useState(0)
  const [d, load] = useCasino(A, `${tab}${n}`)
  useEffect(() => { const i = setInterval(load, 4000); return () => clearInterval(i) }, [load])
  useEffect(() => { if (sala !== 'apuestas' && !muneco && d) setTimeout(() => document.querySelector('.cs-tabs')?.scrollIntoView(), 150) }, [!!d])
  function pasar() { S.noche(); setN(n + 1); setIr({ sala: 'apuestas' }); setTab('casino'); scrollTo(0, 0) }
  return (
    <div className="app">
      <header className="top"><img src="/logo.svg" alt="" /><span>Ensayo del casino</span><span className="who-mini"><Avatar name="Miguel" emoji="💻" size={28} mood="happy" /> Miguel</span></header>
      <main>
        <div className="panel tr-demo">
          <p className="hint" style={{ marginTop: 0 }}>Todo inventado: no se guarda nada y los demás juegan solos. Hoy es {fmtShort(S.hoy())}.</p>
          <button className="btn small primary" onClick={pasar}>🌙 Pasar la noche y ver quién cobra</button>
        </div>
        {!d ? <div className="loading">Cargando…</div> : <>
          <AvisoBroma d={d} me={me} onOpen={(x) => { setIr(x); setTab('casino') }} />
          {tab === 'hoy' && <><CasinoHoy d={d} me={me} onOpen={() => setTab('casino')} /><div className="panel center"><p>Aquí iría lo de siempre: el juego del día, el trivial y quién ha jugado. La tira verde es el acceso al casino.</p></div></>}
          {tab === 'casino' && <Casino key={`${n}${ir?.victima}`} A={A} me={me} d={d} reload={load} ir={ir} />}
          {tab === 'muro' && <Wall A={A} />}
        </>}
      </main>
      <nav className="tabs">{[['hoy', '🎮', 'Hoy'], ['casino', '🎰', 'Casino'], ['muro', '💬', 'Muro']].map(([k, i, l]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => { setTab(k); scrollTo(0, 0) }}><span>{i}{k === 'casino' && tab !== k && casinoDot(d, me) && <i className="tab-dot" />}</span>{l}</button>)}</nav>
      {!muneco && !vivo && !anyo && sala === 'apuestas' && <><AnuncioCasino d={d} me={me} onOpen={() => setTab('casino')} /><AnuncioExtras d={d} me={me} onOpen={() => setTab('casino')} /></>}
      {ganados.length > 0 && d && <MeritoGanado A={A} d={d} me={me} reload={load} prueba={ganados} />}
      {!vivo && !merito && <Novedades d={d} me={me} prueba={new URLSearchParams(location.search).get('novedad') || (new URLSearchParams(location.search).get('blackjack') === 'anuncio' ? 'mesavip' : new URLSearchParams(location.search).get('poker') === 'anuncio' ? 'votar-ciega' : anyo === 'anuncio' ? 'anyo' : undefined)} pausa={tab !== 'hoy'} onOpen={(x) => { const salon = x.impostor || x.lobo; setIr(salon ? null : x); setTab(salon ? 'muro' : 'casino') }} />}
      <DialogHost />
    </div>
  )
}
