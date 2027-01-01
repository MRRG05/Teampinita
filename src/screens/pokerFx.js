import { useEffect, useRef } from 'react'
import { fanfarria } from '../fanfarria'
import { synth } from '../games/sfx'
import { HECHO, TIROS, esFarol, nombreMano } from '../poker'
import { aQuien, CARAS, caraSrc, DIRIGIDAS, GRITOS } from '../pokerGritos'
import { PINITA } from '../tiendaArt'

// Animaciones de la mesa de póker. Compara cada foto de la mesa con la anterior y pinta encima lo que ha pasado; no manda nada ni cambia el juego.
const quieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const viva = (s) => s.status === 'in' || s.status === 'allin'
export const son = {
  carta: () => synth.noise(0.07, 0.13, 6000, 1400),
  ficha: (i = 0) => { synth.tone(2500 + (i % 3) * 320, 0.05, 'triangle', 0.05); synth.tone(4100, 0.03, 'sine', 0.025, null, 0.015) },
  turno: () => { synth.tone(784, 0.22, 'triangle', 0.13); synth.tone(1175, 0.5, 'triangle', 0.12, null, 0.13); synth.tone(2350, 0.4, 'sine', 0.03, null, 0.13) },
  // Lo que se tira: silba al volar y chafa al llegar
  tiro: () => synth.tone(900, 0.35, 'sine', 0.06, 320),
  chof: () => { synth.noise(0.22, 0.34, 1500, 160); synth.tone(170, 0.16, 'sine', 0.26, 60) },
  toc: () => { synth.tone(240, 0.09, 'square', 0.12, 130); synth.tone(180, 0.12, 'square', 0.08, 90, 0.16) },
  chinchin: () => [2093, 2637, 3136].forEach((f, i) => synth.tone(f, 0.7, 'sine', 0.07, null, i * 0.05)),
  muac: () => { synth.tone(500, 0.12, 'sine', 0.16, 1300); synth.noise(0.05, 0.12, 5000, 2500) },
  trueno: () => { synth.noise(1.3, 0.42, 3000, 80); synth.tone(64, 1.2, 'sine', 0.36, 30) },
  jaja: () => [660, 590, 660, 590, 494].forEach((f, i) => synth.tone(f, 0.12, 'sawtooth', 0.05, f * 0.9, i * 0.13)),
  coco: () => [0, 0.14, 0.28].forEach((d, i) => synth.tone(i < 2 ? 620 : 700, i < 2 ? 0.08 : 0.3, 'sawtooth', 0.07, i < 2 ? 520 : 480, d)),
  chas: () => { synth.noise(0.06, 0.5, 4200, 700); synth.tone(320, 0.08, 'square', 0.12, 120) },
  suben: () => [392, 523, 659, 784].forEach((f, i) => synth.tone(f, 0.3, 'triangle', 0.1, null, i * 0.11)),
  pasada: (i) => synth.tone(523 * 2 ** ([0, 2, 4, 5, 7][i] / 12), 0.3, 'triangle', 0.12),
  todo: () => { synth.noise(0.7, 0.32, 7000, 300); synth.tone(82, 0.7, 'sine', 0.34, 40); [220, 277, 330].forEach((f, i) => synth.tone(f, 0.6, 'sawtooth', 0.03, f * 1.5, 0.05 * i)) },
}
// Segundos que tarda en llegarle la segunda carta a cada uno, empezando por la izquierda de quien reparte
const orden = (t) => t.seats.filter(viva).sort((a, b) => ((a.seat - t.button + 99) % 100) - ((b.seat - t.button + 99) % 100))
const paso = (n) => (n > 8 ? 0.05 : 0.085), VUELO = 0.38 // con la mesa grande llena se reparte más deprisa
export const llega = (t, seat, segunda = 1) => { const o = orden(t), i = o.findIndex((s) => s.seat === seat); return i < 0 ? 0 : (i + segunda * o.length) * paso(o.length) + VUELO }

// Lo que se pinta encima de una mesa: capa es donde se dibuja y tapete, lo que tiembla. La usan el póker y el blackjack
export function crearFx(capa, tapete) {
  const F = {
    // Algo que va de un punto a otro de la mesa (en %)
    vuela(src, cls, [x1, y1], [x2, y2], { ms = 420, delay = 0, giro = 0, alFinal = 1, arco = 0, fin } = {}) {
      const c = capa.current
      if (!c || quieto()) return fin && setTimeout(fin, delay)
      const e = document.createElement('img'), w = c.clientWidth / 100, h = c.clientHeight / 100
      e.src = src; e.alt = ''; e.className = cls; e.style.left = `${x1}%`; e.style.top = `${y1}%`; c.append(e)
      const X = (x2 - x1) * w, Y = (y2 - y1) * h, T = (x, y, g, s) => `translate(-50%, -50%) translate(${x}px, ${y}px) rotate(${g}deg) scale(${s})`
      const a = e.animate([{ transform: T(0, 0, 0, 0.75), opacity: 0 }, { opacity: 1, offset: 0.12 }, { transform: T(X * 0.55, Y * 0.55 - arco, giro * 0.6, 1.12), offset: 0.55 }, { transform: T(X, Y, giro, 1), opacity: alFinal }], { duration: ms, delay, easing: 'cubic-bezier(.3,.6,.35,1)', fill: 'backwards' })
      a.onfinish = () => { e.remove(); fin?.() }; a.oncancel = () => e.remove()
    },
    fichas(n, de, a, o = {}) {
      const k = Math.max(1, Math.min(o.max || 7, Math.ceil(Math.log2(n + 1))))
      for (let i = 0; i < k; i++) F.vuela(PINITA, 'fx-ficha', de, [a[0] + ((i * 7) % 5) - 2, a[1] + ((i * 5) % 3) - 1], { ms: 430, arco: 26 + i * 4, giro: 200, ...o, delay: (o.delay || 0) + i * 55, fin: () => son.ficha(i) })
    },
    // Letrero grande en medio de la mesa; el nuevo quita al anterior
    cartel(txt, cls = '', ms = 1500) {
      const c = capa.current; if (!c) return
      c.querySelectorAll('.fx-cartel').forEach((x) => x.remove())
      const e = document.createElement('div'); e.className = `fx-cartel ${cls}`; e.style.animationDuration = `${ms}ms`
      const b = document.createElement('b'); b.textContent = txt; e.append(b); c.append(e); setTimeout(() => e.remove(), ms)
    },
    // Lo que acaba de hacer alguien, flotando sobre su sitio
    flota(txt, cls, [x, y]) {
      const c = capa.current; if (!c) return
      const e = document.createElement('div'); e.className = `fx-flota ${cls}`; e.textContent = txt; e.style.left = `${Math.max(15, Math.min(85, x))}%`; e.style.top = `${y}%`; c.append(e); setTimeout(() => e.remove(), 1500)
    },
    // Caen cosas por toda la mesa: picas, piñitas…
    lluvia(srcs, n = 22, ms = 1500) {
      const c = capa.current; if (!c || quieto()) return
      const h = c.clientHeight
      for (let i = 0; i < n; i++) {
        const e = document.createElement('img'), s = 16 + Math.random() * 20
        e.src = srcs[i % srcs.length]; e.alt = ''; e.className = 'fx-cae'; e.style.width = `${s}px`; e.style.left = `${Math.random() * 96}%`; c.append(e)
        const g = Math.random() * 360, a = e.animate([{ transform: `translateY(-50px) rotate(${g}deg)`, opacity: 0 }, { opacity: 1, offset: 0.12 }, { opacity: 1, offset: 0.8 }, { transform: `translateY(${h}px) rotate(${g + (Math.random() - 0.5) * 500}deg)`, opacity: 0 }], { duration: ms * (0.8 + Math.random() * 0.5), delay: Math.random() * ms * 0.6, easing: 'cubic-bezier(.4,.1,.8,.7)', fill: 'backwards' })
        a.onfinish = a.oncancel = () => e.remove()
      }
    },
    destello(color = '#fff', veces = 1) {
      const c = capa.current; if (!c || quieto()) return
      const e = document.createElement('div'); e.className = 'fx-destello'; e.style.background = color; c.append(e)
      e.animate([{ opacity: 0 }, { opacity: 0.5, offset: 0.12 }, { opacity: 0 }], { duration: 480, iterations: veces }).onfinish = () => e.remove()
    },
    // Tira algo de un sitio a otro. mio: me ha caído a mí, y la mancha es más grande
    tira(k, de, a, seat, mio) {
      const x = TIROS[k], c = capa.current; if (!x || !c) return
      son.tiro()
      F.vuela(x.src, 'fx-tiro', de, a, { ms: 620, arco: 90, giro: x.suave ? 0 : 540, fin: () => {
        ({ beso: son.muac, brindis: son.chinchin, pina: son.toc, carbon: son.toc, chancla: son.chas, gallina: son.coco, abrazo: son.muac, billetes: () => son.ficha(1) })[k]?.() ?? son.chof()
        if (mio) navigator.vibrate?.(x.suave ? 30 : [50, 30, 50])
        if (!x.suave && !quieto()) (mio ? tapete.current : tapete.current?.querySelector(`[data-s="${seat}"] .pk-cara`))?.animate([0, -9, 8, -5, 3, 0].map((d) => ({ transform: `translate(${d}px, ${-d / 3}px) rotate(${d}deg)` })), { duration: 380 })
        const e = document.createElement('img'); e.src = x.mancha || x.src; e.alt = ''; e.className = `fx-mancha ${x.rebota ? 'bota' : ''} ${mio ? 'mia' : ''}`; e.style.left = `${a[0]}%`; e.style.top = `${a[1]}%`; c.append(e); setTimeout(() => e.remove(), x.rebota ? 900 : 2600)
      } })
    },
    // Caritas que salen de alguien y suben
    burbujas(src, [x, y], n = 6) {
      const c = capa.current; if (!c || quieto()) return
      for (let i = 0; i < n; i++) {
        const e = document.createElement('img'), lado = (i % 2 ? 1 : -1) * (6 + i * 5), s = 20 + ((i * 7) % 14)
        e.src = src; e.alt = ''; e.className = 'fx-sube'; e.style.width = `${s}px`; e.style.left = `${x}%`; e.style.top = `${y}%`; c.append(e)
        const a = e.animate([{ transform: 'translate(-50%, -50%) scale(.3)', opacity: 0 }, { transform: `translate(calc(-50% + ${lado}px), -90%) scale(1)`, opacity: 1, offset: 0.2 }, { transform: `translate(calc(-50% + ${lado * 1.6}px), -${260 + i * 40}%) rotate(${lado}deg) scale(1.1)`, opacity: 0 }], { duration: 1500 + i * 90, delay: i * 90, easing: 'cubic-bezier(.2,.7,.5,1)', fill: 'backwards' })
        a.onfinish = a.oncancel = () => e.remove()
      }
    },
    // Alguien pega un grito; n son los que ya se han sumado
    grito(g, [x, y], n, todos) {
      const c = capa.current; if (!c) return
      g.son(n)
      const e = document.createElement('img'); e.src = g.src; e.alt = ''; e.className = 'fx-grito'; e.style.left = `${Math.max(14, Math.min(86, x))}%`; e.style.top = `${Math.max(12, Math.min(88, y))}%`; e.style.setProperty('--t', Math.min(1.5, 1 + n * 0.08)); c.append(e); setTimeout(() => e.remove(), 1900)
      if (n < 2) return
      F.cartel(g.junta(n, todos), g.cls, 1900); F.tiembla(); navigator.vibrate?.([30, 40, 30])
      if (n > 3) F.lluvia([g.src], 8 + n * 2, 1700)
    },
    tiembla() { if (!quieto()) tapete.current?.animate([0, -7, 6, -5, 4, -2, 0].map((x) => ({ transform: `translate(${x}px, ${x / 2}px)` })), { duration: 420 }) },
  }
  return F
}

export function usePokerFx(t, { capa, tapete, sitio, meId, nombre, alfombra, mazo: suyo, dorso }) {
  const prev = useRef(null), visto = useRef(0), tirado = useRef({}), coro = useRef({})
  const C = useRef(null)
  C.current = { sitio, nombre, alfombra, suyo, dorso }
  const api = useRef(null)
  api.current ||= crearFx(capa, tapete)

  useEffect(() => {
    if (!t) return
    const p = prev.current, F = api.current, { sitio, nombre, alfombra, suyo, dorso } = C.current, hueco = Date.now() - visto.current
    prev.current = t; visto.current = Date.now()
    const antes = (s) => p.seats.find((x) => x.seat === s.seat && x.id === s.id)
    // Quien tenga la alfombra roja entra anunciándose; al llegar yo, me la veo si aún no he jugado ninguna mano
    const vip = t.seats.find((s) => alfombra(s) && (p?.id === t.id ? !antes(s) && hueco <= 9000 : s.id === meId && ['out', 'wait'].includes(s.status) && !s.act))
    if (vip) { F.cartel(`¡Abran paso a ${nombre(vip)}!`, 'gala', 2600); fanfarria.tachan(false) }
    if (!p || p.id !== t.id || hueco > 9000) return // recién llegado, o el móvil estaba en otra cosa: no se repasa lo perdido
    const S = (s) => sitio(s.seat), BOTE = [50, 30], juega = !['wait', 'show'].includes(t.stage), otra = t.hand !== p.hand
    // Lo que ha tirado cada uno, una sola vez
    t.seats.forEach((s) => {
      if (!s.tiro || tirado.current[s.id] === s.tiro.n) return
      tirado.current[s.id] = s.tiro.n
      const a = t.seats.find((x) => x.seat === s.tiro.a); if (!a) return
      const mio = a.id === meId, P = (q) => (q.id === meId ? [50, 88] : S(q).cara)
      F.tira(s.tiro.k, P(s), P(a), a.seat, mio)
      if (mio) setTimeout(() => F.flota(`De ${nombre(s)}`, 'no', [50, 74]), 640)
    })
    // Lo que acaba de decir cada uno: caritas, gritos a coro y lo que va para alguien
    t.seats.forEach((s) => {
      const a = antes(s); if (!s.say || !a || a.say === s.say) return
      const sitioDe = s.id === meId ? [50, 84] : S(s).cara, g = GRITOS[s.say]
      if (g) {
        const ya = Date.now(), c = (coro.current[s.say] ||= {}); c[s.id] = ya
        const n = Object.values(c).filter((x) => ya - x < 9000).length
        F.grito(g, sitioDe, n, n >= t.seats.length)
      } else if (CARAS.includes(s.say)) F.burbujas(caraSrc(s.say), sitioDe)
      else if (DIRIGIDAS.some((f) => s.say.startsWith(`${f}, `))) {
        const otro = t.seats.find((x) => x !== s && aQuien(s.say, nombre(x))); if (!otro) return
        const mio = otro.id === meId
        if (mio) { F.flota(`${nombre(s)}: para ti`, 'sube', [50, 74]); synth.tone(880, 0.14, 'triangle', 0.09, 1175); navigator.vibrate?.([40, 40, 40]) }
      }
    })
    if (t.bb > p.bb) { F.cartel(`¡Suben las ciegas! ${t.sb} y ${t.bb}`, 'gala', 2600); son.suben() }
    else if (p.voto && !t.voto && t.bb === p.bb && t.hand === p.hand + 1) F.flota(`La ciega se queda en ${t.sb} y ${t.bb}`, 'no', [50, 74])
    // Alguien enseña sus cartas sin tener por qué
    if (!otra && t.last?.ensena) for (const [seat, x] of Object.entries(t.last.ensena)) {
      if (p.last?.ensena?.[seat]) continue
      const gano = t.last.solo && t.last.seats.some((y) => y.seat === +seat && y.win > 0), s = { seat: +seat, id: x.id }, mio = x.id === meId
      if (gano && esFarol(x.cards, t.last.board)) { F.cartel(mio ? '¡Les has colado un farol!' : `¡${nombre(s)} iba de farol!`, 'farol', 2600); son.jaja(); F.tiembla() }
      else { son.carta(); F.flota(nombreMano([...x.cards, ...t.last.board]), gano ? 'sube' : '', mio ? [50, 84] : S(s).cara) }
    }
    if (otra && juega) {
      const o = orden(t), mazo = suyo || (t.seats.some((s) => s.seat === t.button) ? S({ seat: t.button }).cara : [50, 30])
      for (let v = 0; v < 2; v++) o.forEach((s, i) => F.vuela(dorso, 'fx-carta', mazo, S(s).cara, { ms: VUELO * 1000, delay: (i + v * o.length) * paso(o.length) * 1000, giro: 360, fin: son.carta }))
      t.seats.forEach((s) => s.bet > 0 && F.fichas(s.bet, S(s).cara, S(s).apuesta, { delay: 300, max: 2 }))
      return
    }
    if (otra) return
    const cambia = t.stage !== p.stage
    t.seats.forEach((s) => {
      const a = antes(s); if (!a) return
      const { cara, apuesta } = S(s), puso = a.stack - s.stack, mio = s.id === meId, alto = [cara[0], mio ? 74 : cara[1] - 9]
      if (!cambia && s.bet > a.bet) F.fichas(s.bet - a.bet, cara, apuesta)
      if (cambia) { if (a.bet > 0) F.fichas(a.bet, apuesta, BOTE, { max: 4, delay: 120 }); if (puso > 0) F.fichas(puso, cara, BOTE) }
      if (s.status === 'fold' && viva(a)) { for (const i of [0, 1]) F.vuela(dorso, 'fx-carta', cara, [47 + i * 6, 44], { ms: 560, delay: i * 60, giro: 260 + i * 90, alFinal: 0 }); son.carta(); F.flota('No va', 'no', alto) }
      else if (s.status === 'allin' && a.status !== 'allin') { F.cartel(mio ? '¡Vas con todo!' : `¡${nombre(s)} va con todo!`, 'todo', 1700); F.tiembla(); son.todo(); navigator.vibrate?.([40, 40, 90]) }
      else if (s.act && !cambia && !['sb', 'bb', 'fold', 'allin'].includes(s.act) && (s.act !== a.act || s.bet !== a.bet)) {
        F.flota(s.act === 'raise' ? `Sube a ${s.bet}` : s.act === 'bet' ? `Apuesta ${s.bet}` : HECHO[s.act], s.act === 'check' ? 'pasa' : s.act === 'call' ? 'va' : 'sube', alto)
        if (s.act === 'check') { synth.tone(170, 0.07, 'square', 0.07, 110); synth.tone(170, 0.07, 'square', 0.06, 110, 0.12) } // los nudillos en la mesa
      }
    })
  }, [t])
  return api.current
}

// El latido de las cartas finales cuando van todos con todo
export const suspense = () => fanfarria.latido(4)
