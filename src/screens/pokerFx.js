import { useEffect, useRef } from 'react'
import { fanfarria } from '../fanfarria'
import { synth } from '../games/sfx'
import { DORSO, HECHO } from '../poker'
import { PINITA } from '../tiendaArt'

// Animaciones de la mesa de póker. Compara cada foto de la mesa con la anterior y pinta encima lo que ha pasado; no manda nada ni cambia el juego.
const quieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const viva = (s) => s.status === 'in' || s.status === 'allin'
export const son = {
  carta: () => synth.noise(0.07, 0.13, 6000, 1400),
  ficha: (i = 0) => { synth.tone(2500 + (i % 3) * 320, 0.05, 'triangle', 0.05); synth.tone(4100, 0.03, 'sine', 0.025, null, 0.015) },
  turno: () => { synth.tone(784, 0.22, 'triangle', 0.13); synth.tone(1175, 0.5, 'triangle', 0.12, null, 0.13); synth.tone(2350, 0.4, 'sine', 0.03, null, 0.13) },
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
    tiembla() { if (!quieto()) tapete.current?.animate([0, -7, 6, -5, 4, -2, 0].map((x) => ({ transform: `translate(${x}px, ${x / 2}px)` })), { duration: 420 }) },
  }
  return F
}

export function usePokerFx(t, { capa, tapete, sitio, meId, nombre, alfombra }) {
  const prev = useRef(null), visto = useRef(0)
  const C = useRef(null)
  C.current = { sitio, nombre, alfombra }
  const api = useRef(null)
  api.current ||= crearFx(capa, tapete)

  useEffect(() => {
    if (!t) return
    const p = prev.current, F = api.current, { sitio, nombre, alfombra } = C.current, hueco = Date.now() - visto.current
    prev.current = t; visto.current = Date.now()
    const antes = (s) => p.seats.find((x) => x.seat === s.seat && x.id === s.id)
    // Quien tenga la alfombra roja entra anunciándose; al llegar yo, me la veo si aún no he jugado ninguna mano
    const vip = t.seats.find((s) => alfombra(s) && (p?.id === t.id ? !antes(s) && hueco <= 9000 : s.id === meId && ['out', 'wait'].includes(s.status) && !s.act))
    if (vip) { F.cartel(`¡Abran paso a ${nombre(vip)}!`, 'gala', 2600); fanfarria.tachan(false) }
    if (!p || p.id !== t.id || hueco > 9000) return // recién llegado, o el móvil estaba en otra cosa: no se repasa lo perdido
    const S = (s) => sitio(s.seat), BOTE = [50, 30], juega = !['wait', 'show'].includes(t.stage), otra = t.hand !== p.hand
    if (otra && juega) {
      const o = orden(t), mazo = t.seats.some((s) => s.seat === t.button) ? S({ seat: t.button }).cara : [50, 30]
      for (let v = 0; v < 2; v++) o.forEach((s, i) => F.vuela(DORSO, 'fx-carta', mazo, S(s).cara, { ms: VUELO * 1000, delay: (i + v * o.length) * paso(o.length) * 1000, giro: 360, fin: son.carta }))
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
      if (s.status === 'fold' && viva(a)) { for (const i of [0, 1]) F.vuela(DORSO, 'fx-carta', cara, [47 + i * 6, 44], { ms: 560, delay: i * 60, giro: 260 + i * 90, alFinal: 0 }); son.carta(); F.flota('No va', 'no', alto) }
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
