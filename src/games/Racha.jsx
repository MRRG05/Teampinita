import { useEffect, useRef, useState } from 'react'
import { makeRng } from './rng'
import { Ready, HUD, Summary } from './common'
import { sfx, synth } from './sfx'
import { musica } from './musica'
import { rr, FONT, paintEsc, drawLlama, drawBajon, paintMovil, makeCarta } from './rachaArt'
import { cargarDuo, makeCaras, makeDuo, portadaDuo } from './rachaGente'
import { MOVILES, VIDEOS, PIOS, GRUPO, PUBLI, TODOS, rachaDeHoy, diaDe } from './rachaDatos'
import { makeGrupo, LOS13 } from './rachaGrupo'
import { makeCarrera } from './rachaCarrera'
import { makeBajon } from './rachaBajon'
import { loadSession } from '../api'
import './racha.css'

// Que no se rompa la racha. Miguel y Claudia llevan más de un año mandándose un vídeo al día: esta es la historia de esa racha.
// Cuatro partes, y cada una se juega de una manera:
//  1 repartir: se lanza cada tarjeta del móvil de Miguel hacia quien le toca. La dirección del dedo decide el destino (no hay zonas muertas).
//    Cada «día» hay que mandarle un vídeo a Claudia: si no, sale el reloj de arena y, si tampoco, se rompe la racha y se restaura (−250).
//  2 cazar: en Team Piñita se toca a quien esté «escribiendo…» (rachaGrupo.js).
//  3 correr y saltar: Claudia y Miguel se relevan con la llama por todo el año (rachaCarrera.js).
//  4 rebotar: entre los dos llevan una manta con la que devuelven vídeos en llamas a El Bajón (rachaBajon.js).
// Antes de cada parte se para el reloj y se explica cómo se juega.
const PH = [0, 46, 88, 142], TIME = 200, CENA = PH[2] - 5.5 // CENA: cuando Miguel pregunta en el grupo
const PARTES = [0, PH[1], CENA - 0.6, PH[2], PH[3], PH[3] + 1, TIME - 2] // segundo en el que empieza cada parte del ensayo (nombres en games/index.js); la 5 es con El Bajón ya vencido
const faseDe = (s) => (s < PH[1] ? 0 : s < PH[2] ? 1 : s < PH[3] ? 2 : 3)
const FASES = [
  { tag: 'EL MÓVIL DE MIGUEL', name: 'Rula la dopamina', icono: '👆', mov: 'lanza', lineas: ['**Lanza cada tarjeta** hacia quien le gusta.', 'Los vídeos, **para Claudia**: al menos uno al día.', 'Publicidad y repetidos, **hacia abajo**.'] },
  { tag: 'TE HAN DEJADO EN VISTO', name: 'Activa el grupo', icono: '✍️', mov: 'toca', lineas: ['Miguel no para de mandar cosas a Team Piñita.', '**Toca a quien esté escribiendo** antes de que se arrepienta.', 'Y a quien saque la **🔕**, antes de que lo silencie.'] },
  { tag: 'UN AÑO ENTERO', name: 'La carrera de la llama', icono: '🏃‍♀️', mov: 'salta', lineas: ['**Toca para saltar.** Otro toque en el aire, y saltas más.', 'Coge **vídeos** para que la llama no se apague.', 'Ojo: el **modo avión ✈️** solo te da si saltas.'] },
  { tag: 'QUEDA UN MINUTO', name: '¡El Bajón!', icono: '👆', mov: 'arrastra', lineas: ['**Arrastra** para mover la manta y que el vídeo rebote.', 'Rompe las **excusas** y dale a El Bajón.', 'Coge los regalos y **esquiva los bostezos 🥱**.'] },
]
const DIA = 10.5, ARENA = 5, SECA = 28 // segundos de cada día, del reloj de arena y de lo que dura la dopamina
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), any = (l) => l[Math.floor(Math.random() * l.length)], ease = (a) => 1 - (1 - a) ** 3
const tierDe = (n) => (n >= 365 ? 3 : n >= 200 ? 2 : n >= 100 ? 1 : 0)

const quienEs = (n) => { const p = String(n || '').trim().toLowerCase().split(/\s+/)[0]; return p.length > 3 ? LOS13.find((k) => k.startsWith(p) || p.startsWith(k)) : null }

const PORTADA = { bg: (g, w, h) => paintEsc(g, 'navidad', w, h, h * 0.6, Math.min(1.25, w / 330)), tint: ['#ffd45a', '#c23a5e'], time: '3:30 min', props: ['🔥', '🎬', '😂'] }

export default function Racha({ seed, theme = {}, onFinish, onParte }) {
  const canvasRef = useRef(null), N = useRef(rachaDeHoy(theme.racha)).current
  const yo = quienEs(theme.yo || loadSession()?.name) // a quien juega, el grupo le señala con el dedo
  const [started, setStarted] = useState(!!theme.directo) // directo y desde: solo en el ensayo, para entrar sin portada en la parte elegida
  const [hud, setHud] = useState({ left: TIME, score: 0, mult: 1 })
  const [banner, setBanner] = useState(null)
  const [guia, setGuia] = useState(null) // cómo se juega la parte que empieza; mientras se lee, el reloj está parado
  const sigue = useRef(null)
  const [fin, setFin] = useState(false)
  const [end, setEnd] = useState(null)
  useEffect(() => { cargarDuo() }, [])

  useEffect(() => {
    if (!started) return
    const cv = canvasRef.current, ctx = cv.getContext('2d', { alpha: false }), dpr = Math.min(2, window.devicePixelRatio || 1)
    const W = cv.clientWidth, H = cv.clientHeight; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); ctx.scale(dpr, dpr)
    const K = clamp(Math.min(H / 640, W / 380), 0.68, 1.3), MW = 236 * K, MH = 236 * K, my = H - MH, cx = W / 2, cy = my + 122 * K // móvil y centro de la tarjeta
    const R0 = 29 * K, top = 8 * K + R0, gy = my - 26 * K, FR = clamp((my - 210 * K) * 0.2 + 26 * K, 27 * K, 44 * K), fx = W / 2, fy = gy - FR * 0.95 // llama
    const b5 = gy - 74 * K, m5 = top + (b5 - top) * 0.4, SITIO = [[W * 0.11, b5], [W * 0.18, m5], [W * 0.5, top], [W * 0.82, m5], [W * 0.89, b5]] // en arco, de izquierda a derecha
    const F3 = { miguel: [W * 0.17, gy + 4 * K], claudia: [W * 0.83, gy + 4 * K] }, BJ = [W / 2, 80 * K], DS = clamp((gy - BJ[1]) / 150, 0.9, 1.6) // los dos, El Bajón y sus tamaños en el final
    const cache = {}, sheet = (k, suelo = gy) => { const id = k + suelo; if (!cache[id]) { const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; const g = c.getContext('2d', { alpha: false }); g.scale(dpr, dpr); paintEsc(g, k, W, H, suelo, K); cache[id] = c } return cache[id] }
    const phone = document.createElement('canvas'); { phone.width = Math.ceil((MW + 30) * dpr); phone.height = Math.ceil((MH + 14) * dpr); const g = phone.getContext('2d'); g.scale(dpr, dpr); g.translate(15, 12); paintMovil(g, 0, 0, MW, MH, MOVILES[0].caso) }
    const faces = makeCaras(dpr), duo = makeDuo(dpr, Math.max(1.3 * K, K * DS)); faces.preload([...TODOS, 'miguel', 'claudia'], ['happy', 'idle', 'oops', 'sleep'])

    // ---------- guion (igual para todos con la misma semilla) ----------
    const rD = makeRng(seed + 1), rC = makeRng(seed + 2), rB = makeRng(seed + 3), rR = makeRng(seed + 6), rS = makeRng(seed + 4), rG = makeRng(seed + 5)
    const G = {
      now: 0, ph: -1, score: 0, streak: 0, best: 0, sent: 0, videos: 0, choques: 0, excusas: 0, perdidas: 0, rotas: 0, mal: 0, vistos: 0, contestan: 0, shown: 1, pausa: false,
      gente: [], cards: [], q: [], day: 0, hoy: false, glass: 0, roto: 0, hp: 100, alarma: 0, vuelan: [], floats: [], parts: [], shake: 0, flash: 0, pop: 0, bajon: null, fin: 0, espera: 0, duo: { miguel: 'idle', claudia: 'idle', until: 0 }, esc: 'navidad', escAnt: null, escAt: 0,
    }
    const drag = { id: null, x0: 0, y0: 0, dx: 0, dy: 0, hist: [] }
    const timers = [], later = (f, ms) => timers.push(setTimeout(f, ms))
    const mult = () => (G.streak >= 20 ? 2 : G.streak >= 8 ? 1.5 : 1)
    const float = (x, y, t, c = '#ffe066', s = 17) => G.floats.push({ x, y, t, c, s, at: G.now })
    const burst = (x, y, cols, n = 10, pw = 1) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = (40 + Math.random() * 110) * pw; G.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 50 * pw, g: 240, r: 2 + Math.random() * 2.6, c: cols[i % cols.length], at: G.now, life: 550 + Math.random() * 450 }) } }
    const gana = (pts, x, y, txt = '') => { const b = mult(), p = Math.round(pts * b); G.streak++; G.best = Math.max(G.best, G.streak); G.score += p; float(x, y, `+${p}${txt ? ' ' + txt : ''}`); if (mult() > b) { float(W / 2, H * 0.3, `¡Combo ×${String(mult()).replace('.', ',')}!`, '#7dffb0', 25); sfx.level() } }
    const pierde = (pts, x, y, txt) => { G.streak = 0; G.espera = G.now + 650; G.score = Math.max(0, G.score - pts); float(x, y, txt, '#ff6a7c', 17) }
    const pose = (m, c, ms = 700) => { G.duo = { miguel: m, claudia: c, until: G.now + ms } }

    // ---------- tarjetas ----------
    let bolsas = {}
    const saca = (id, lista) => { if (!bolsas[id]?.length) bolsas[id] = rC.shuffle(lista); return bolsas[id].pop() }
    const video = (de) => { const [e, txt, c1, c2] = saca('v' + de, VIDEOS[de]); return { t: 'v', e, txt, c1, c2 } }
    const pioGrupo = (to) => { const [i, u, txt] = saca('grupo', GRUPO); return { t: 'p', to, e: ['🍍', '📣'][i], u, txt, col: '#ffe9a0' } }
    function hazCarta(tipo) {
      const sec = G.now / 1000, m = MOVILES[0], racha = m.gente[0]; let d
      if (tipo === 'pub') { const [e, txt, sub] = saca('b', PUBLI); d = { t: 'b', to: 'no', e, txt, sub } }
      else if (tipo === 'racha') d = { ...video(racha.k), to: racha.k, racha: true }
      else {
        const p = m.gente.find((q) => q.k === tipo.replace('*', ''))
        if (p.grupo) d = pioGrupo(p.k); else { const [i, u, txt] = saca('p' + p.k, PIOS[p.k]); d = { t: 'p', to: p.k, e: p.temas[i], u, txt, col: p.c + '55' } }
        if (tipo.endsWith('*')) { d.rep = true; d.para = d.to; d.to = 'no' }
      }
      if (sec < 24 && d.to !== 'no') d.marco = m.gente.find((q) => q.k === d.to).c // al principio, el borde lleva el color del amigo
      const z = K * (d.t === 'v' ? 1 : 1.02); return { ...d, img: makeCarta(d, dpr, z), z, at: G.now }
    }
    function bloque() {
      const [, ...l] = MOVILES[0].gente.map((p) => p.k), sec = G.now / 1000
      if (sec < 1) return ['racha', ...l, 'racha', 'pinita', 'pub', 'afpv', 'pinita']
      const x = rD.next(), extra = x < 0.34 ? 'pub' : x < 0.62 && sec > 26 ? rD.pick(l) + '*' : x < 0.8 ? 'racha' : rD.pick(l); return rD.shuffle(['racha', ...l, extra])
    }
    function rellena() { while (G.cards.length < 2) { if (!G.q.length) G.q = bloque(); G.cards.push(hazCarta(G.q.shift())) } G.cards[0].top ??= G.now }
    // si el día se acaba y no viene ningún vídeo, se cuela uno: que nunca se rompa por mala suerte
    function cuelaVideo() { if (G.cards.some((c) => c.racha && c.to !== 'no') || G.q[0] === 'racha') return; G.cards[1] = hazCarta('racha') }

    // ---------- fases ----------
    function entra(ph, conGuia) {
      if (G.ph === 0 && G.gente.every((p) => !p.out)) { G.score += 200; float(W / 2, H * 0.4, '¡Todos los chats activos! +200', '#7dffb0', 20) }
      G.ph = ph; if (ph) sfx.level(); blur(); G.glass = 0; G.roto = 0; G.gente = []; G.vuelan = []; G.pop = 0
      if (ph === 0) {
        G.cards = []; G.q = []; G.day = G.now; G.hoy = false
        G.gente = MOVILES[0].gente.map((p, i) => ({ ...p, i, sitio: i, x: SITIO[i][0], y: SITIO[i][1], d: p.racha ? 1 : 0.62 + rS.next() * 0.25, say: null, hit: -9999, out: false })); rellena()
      } else if (ph === 1) grupo.entra()
      else if (ph === 2) { G.shown = Math.max(G.shown, 60); carrera.entra(); musica.play('aventura', 1) }
      else { G.shown = N - 1; bajon.entra(theme.desde === 5); musica.play(theme.desde === 5 ? 'aventura' : 'misterio', 1) }
      if (conGuia) { G.pausa = true; setGuia({ i: ph, ...FASES[ph] }) }
    }
    sigue.current = () => { G.pausa = false; setGuia(null); sfx.start() }
    function escena(k) { if (G.esc === k) return; G.escAnt = G.esc; G.esc = k; G.escAt = G.now }

    // ---------- lanzar ----------
    const destino = (dx, dy) => { // el ángulo del gesto decide; siempre cae en alguien
      const a = Math.atan2(dx, -dy) // 0 = arriba
      if (Math.abs(a) > 1.95) return 'no'
      const s = G.gente.map((p) => [p, Math.atan2(SITIO[p.sitio][0] - cx, cy - SITIO[p.sitio][1])]).sort((p, q) => p[1] - q[1]); let best = s[0]; for (const q of s) if (Math.abs(q[1] - a) < Math.abs(best[1] - a)) best = q; return best[0].k
    }
    const punto = (k) => { if (k === 'no') return [cx, H + 120 * K]; const p = G.gente.find((q) => q.k === k); return [p.x, p.y] }
    function lanza(k) {
      if (G.now < G.espera) return // tras un fallo, medio segundo de castigo: a lo loco no compensa
      const c = G.cards.shift(), [x1, y1] = punto(k), x0 = cx + drag.dx, y0 = cy + drag.dy, bien = k === c.to, rapido = clamp(1 - (G.now - c.top - 700) / 2600, 0, 1)
      G.vuelan.push({ c, k, bien, x0, y0, x1, y1, at: G.now, ms: k === 'no' ? 240 : 300 }); synth.noise(0.12, 0.12, 5200, 1200); rellena(); G.cards[0].at = G.now
      const p = G.gente.find((q) => q.k === k)
      if (k === 'no') { if (bien) { gana(35 + rapido * 15, cx, my - 14 * K, c.rep ? '¡Ya lo tenía!' : '¡Fuera!'); sfx.tap() } else { float(cx, my - 14 * K, '¡Ese era bueno!', '#fff', 15); G.streak = 0; if (c.racha) sfx.bad() } return }
      p.hit = G.now
      if (!bien) { G.mal++; p.say = { t: c.rep && c.para === k ? '¡Ese ya me lo mandaste!' : c.t === 'b' ? '¿Me mandas PUBLI?' : any(p.no), until: G.now + 1500, no: true }; pierde(50, x1, y1 + 10, '−50'); sfx.bad(); pose('oops', 'oops'); G.shake = 5; return }
      G.sent++; p.say = { t: any(p.ok), until: G.now + 1300 }
      if (p.grupo) { // Team Piñita: visto, visto… y a la tercera alguien contesta
        p.out = false; p.d = Math.min(1, p.d + 0.62); p.n = (p.n || 0) + 1
        if (p.n % 3) { G.vistos++; p.say = { t: '✓✓ Visto por 13', until: G.now + 1500, gris: true }; gana(30 + rapido * 20, x1, y1 + 44 * K); sfx.flip(); pose('idle', 'idle') } else { G.contestan++; gana(160, x1, y1 + 44 * K, '¡HAN CONTESTADO!'); burst(x1, y1, ['#ffe066', '#25d366', '#ff5a6e', '#fff'], 28, 1.6); sfx.star(); pose('salta', 'salta', 900) }
        return
      }
      if (c.racha) {
        G.videos++; G.pop = 1; G.hp = Math.min(100, G.hp + 14); pose('salta', 'salta', 800); sfx.star()
        if (G.glass) { G.glass = 0; G.day = G.now; G.hoy = false; gana(130, x1, y1 + 44 * K, '¡POR LOS PELOS!'); burst(fx, fy, ['#ffe066', '#ff8f1f', '#fff'], 22, 1.4) }
        else { gana(50 + rapido * 30, x1, y1 + 44 * K, G.hoy ? '' : '¡Día salvado!'); G.hoy = true }
      } else { const bajo = p.out || p.d < 0.27; gana(50 + rapido * 30 + (bajo ? 40 : 0), x1, y1 + 44 * K, p.out ? '¡Ha vuelto!' : bajo ? '¡Justo a tiempo!' : ''); p.out = false; p.d = Math.min(1, p.d + 0.62); sfx.good(); pose('salta', 'idle', 450) }
      burst(x1, y1, [p.c, '#fff', '#ffe066'], 9)
    }
    function romper(txt) {
      G.rotas++; G.roto = G.now + 2300; G.glass = 0; G.streak = 0; G.score = Math.max(0, G.score - 250); G.shake = 16; float(W / 2, fy - FR * 2.2, txt, '#ff6a7c', 22); pose('susto', 'susto', 2300); sfx.boom(); synth.tone(300, 0.9, 'sawtooth', 0.1, 60); burst(fx, fy, ['#5a5f78', '#8a90a8', '#c5cad8'], 26, 1.3); drag.id = null; drag.dx = drag.dy = 0
    }

    // ---------- entrada ----------
    const pos = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] }
    const down = (e) => {
      e.preventDefault(); if (G.pausa) return; if (G.fin) { if (G.now - G.fin > 1500) termina(); return }
      const [x, y] = pos(e); if (G.ph === 1) return void grupo.toca(x, y)
      if (G.ph === 2) { drag.id = e.pointerId; return carrera.salta() }
      if (G.roto) return
      if (drag.id != null) return
      drag.id = e.pointerId; drag.x0 = x; drag.y0 = y; drag.dx = drag.dy = 0; drag.hist = [[G.now, x, y]]; try { cv.setPointerCapture(e.pointerId) } catch {}
    }
    const move = (e) => { if (e.pointerId !== drag.id) return; const [x, y] = pos(e); if (G.ph === 3) { bajon.mueve((x - drag.x0) * 1.25); drag.x0 = x; return } if (G.ph !== 0) return; drag.dx = x - drag.x0; drag.dy = y - drag.y0; drag.hist.push([G.now, x, y]); if (drag.hist.length > 24) drag.hist.shift() }
    const vel = () => { const h = drag.hist, n = performance.now() - t0, a = h.find((q) => n - q[0] < 90), b = h[h.length - 1]; if (!a || a === b) return [0, 0]; const d = Math.max(16, b[0] - a[0]) / 1000; return [(b[1] - a[1]) / d, (b[2] - a[2]) / d] }
    const up = (e) => {
      if (e.pointerId !== drag.id) return; drag.id = null; if (G.ph === 2) return carrera.suelta(); if (G.ph !== 0) return; const [vx, vy] = vel(), gx = drag.dx + vx * 0.08, gyy = drag.dy + vy * 0.08
      if (e.type === 'pointerup' && Math.hypot(gx, gyy) > 34 * K && !G.roto && !G.fin && G.cards[0]) lanza(destino(gx, gyy))
      drag.dx = drag.dy = 0
    }
    const blur = () => { drag.id = null; drag.dx = drag.dy = 0 }
    const key = (e) => { // en ordenador: 1-5 los chats de izquierda a derecha y flecha abajo para descartar; espacio para saltar; flechas para la manta
      if (G.pausa) { if (e.key === 'Enter') sigue.current(); return } if (G.fin || G.roto) return
      if (G.ph === 3) { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); bajon.mueve(d * 34 * K) } return }
      if (e.repeat) return
      if (G.ph === 2) { if (e.key === ' ' || e.key === 'ArrowUp') { e.preventDefault(); carrera.salta() } return }
      if (G.ph !== 0 || !G.cards[0]) return
      if (e.key === 'ArrowDown') { e.preventDefault(); return lanza('no') } const p = G.gente.find((q) => q.sitio === +e.key - 1); if (p) lanza(p.k)
    }
    cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', move); cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); window.addEventListener('blur', blur); window.addEventListener('keydown', key)

    // ---------- lógica ----------
    function update(dt) {
      const now = G.now, sec = now / 1000, ph = faseDe(sec); if (ph !== G.ph) { entra(ph, theme.desde == null ? true : ph !== faseDe(PARTES[theme.desde]) || PH.includes(PARTES[theme.desde])); if (G.pausa) return }
      if (sec >= TIME) return empiezaFin()
      if (ph === 1) return grupo.update()
      if (ph === 2) return carrera.update(dt)
      if (ph === 3) return bajon.update(dt)
      if (G.roto) { if (now > G.roto) { G.roto = 0; G.hp = 100; G.day = now; G.hoy = false; G.pop = 1.5; float(fx, fy - FR * 2, '¡Racha restaurada!', '#7dffb0', 19); sfx.star() } return }
      // el número sube con el tiempo y se para si la racha está en peligro
      const meta = 1 + 58 * clamp(sec / (PH[1] - 1), 0, 1); if (!G.glass) G.shown += (meta - G.shown) * Math.min(1, dt * 2.2); escena(diaDe(Math.floor(G.shown), N).esc)
      const t = (now - G.day) / 1000
      if (G.glass) { cuelaVideo(); if (now > G.glass) romper('¡SE HA ROTO! −250'); else if (now > G.alarma) { G.alarma = now + 620; synth.tone(880, 0.09, 'square', 0.06); synth.tone(660, 0.09, 'square', 0.06, null, 0.12) } }
      else if (t > DIA) { if (G.hoy) { G.day = now; G.hoy = false } else { G.glass = now + ARENA * 1000; float(fx, fy - FR * 2.2, '⌛ ¡Falta el vídeo de hoy!', '#ff9aa6', 19); pose('susto', 'susto', 1400) } }
      else if (!G.hoy && t > DIA * 0.5) cuelaVideo()
      for (const p of G.gente) if (!p.racha && !p.out) { p.d -= dt / SECA; if (p.d <= 0) { p.d = 0; p.out = true; G.score = Math.max(0, G.score - 60); float(p.x, p.y + 52 * K, '−60', '#ff6a7c', 15); p.say = { t: '…sin dopamina…', until: now + 1500, no: true }; synth.tone(300, 0.4, 'triangle', 0.08, 120) } }
    }

    // ---------- final: las doce ----------
    const FT = { doce: 3.1, titulo: 4.6, ella: 6.4, el: 8, grupo: 10.6, visto: 12, jaja: 15.2, end: 19 }
    let beat = {}
    const once = (k, t, f) => { if (!beat[k] && (G.now - G.fin) / 1000 >= t) { beat[k] = 1; f() } }
    function empiezaFin() { G.fin = G.now; blur(); G.vuelan = []; G.roto = 0; G.hp = Math.max(40, G.hp); G.esc = 'azotea'; G.escAnt = null; G.duo.until = 0; musica.stop(0.3); setBanner(null); setFin(true) }
    function updFin() {
      for (let i = 0; i < 3; i++) once('tic' + i, i, () => { synth.tone(880, 0.12, 'square', 0.08); synth.tone(110, 0.25, 'sine', 0.2, 60) })
      once('doce', FT.doce, () => { G.flash = 1; G.shake = 22; G.pop = 2; sfx.boom(); sfx.start(); G.shown = N; if (!G.bajon.ko) { G.bajon.ko = G.now; burst(BJ[0], BJ[1], ['#b9a4e8', '#fff'], 30, 2) } for (let i = 0; i < 4; i++) synth.tone([523, 659, 784, 1047][i], 0.9, 'triangle', 0.09, null, i * 0.09) })
      once('mus', FT.doce + 0.7, () => musica.play('jingle', 1))
      for (let i = 0; i < 14; i++) once('conf' + i, FT.doce + 0.1 + i * 0.5, () => { burst(W * (0.1 + Math.random() * 0.8), gy * (0.15 + Math.random() * 0.6), ['#ffe066', '#ff5a6e', '#7dffb0', '#7fd3ff', '#fff'], 26, 1.8); if (i < 6) synth.noise(0.25, 0.1, 3000, 300) })
      once('ella', FT.ella, () => sfx.flip()); once('el', FT.el, () => sfx.flip())
      once('grupo', FT.grupo, () => { sfx.flip(); musica.volume(0.15) }); once('visto', FT.visto, () => synth.tone(300, 0.5, 'triangle', 0.08, 120)); for (let i = 0; i < 3; i++) once('gri' + i, FT.visto + 0.7 + i * 0.75, () => { for (const k of [0, 0.07, 0.14]) synth.tone(4300, 0.04, 'sine', 0.025, null, k) })
      once('jaja', FT.jaja, () => { sfx.star(); musica.volume(1) })
      if ((G.now - G.fin) / 1000 > FT.end) termina()
    }
    function termina() {
      if (G.done) return; G.done = true; if (!G.rotas) G.score += 400; const total = Math.round(G.score)
      setEnd({ total, title: G.rotas ? '¡Racha salvada!' : '¡Racha intacta!', rows: [['🔥 Racha', `${N} días`], ['🎬 Vídeos entre los dos', G.videos], ['👀 Te dejaron en visto', `${G.vistos} veces`], ['💬 Contestaron', G.contestan], ['💥 Tropezones', G.choques + G.perdidas], ['😳 Fallos', G.mal], G.rotas ? ['💔 Veces restaurada', G.rotas] : ['💖 Sin romperla ni una vez', '+400'], ['⚡ Mejor combo', G.best]] })
    }

    // ---------- dibujo ----------
    const txt = (t, x, y, s, c = '#fff', o = 'rgba(20,10,40,.9)', lw = 5, font = 'Lilita, system-ui') => { ctx.font = `900 ${s}px ${font}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.lineWidth = lw; ctx.strokeStyle = o; ctx.strokeText(t, x, y); ctx.fillStyle = c; ctx.fillText(t, x, y) }
    function bocadillo(x, y, t, { s = 13, bg = '#fff', c = '#2a2140', a = 1, up = false } = {}) { // y = punta
      ctx.save(); ctx.globalAlpha = clamp(a, 0, 1); ctx.font = `800 ${s}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const w = Math.min(W - 12, ctx.measureText(t).width + 20), h = s + 14, bx = clamp(x - w / 2, 5, W - w - 5), by = up ? y + 7 : y - 7 - h, tx = clamp(x, bx + 13, bx + w - 13)
      ctx.fillStyle = 'rgba(0,0,0,.28)'; rr(ctx, bx, by + 3, w, h, h / 2.3); ctx.fill(); ctx.fillStyle = bg; rr(ctx, bx, by, w, h, h / 2.3); ctx.fill(); ctx.beginPath(); ctx.moveTo(tx - 6, up ? by + 1 : by + h - 1); ctx.lineTo(tx, y); ctx.lineTo(tx + 6, up ? by + 1 : by + h - 1); ctx.fill(); ctx.fillStyle = c; ctx.fillText(t, bx + w / 2, by + h / 2 + 0.5, w - 12); ctx.restore()
    }
    function dibCarta(c, x, y, s, rot, a, t) {
      const { c: im, w, h, M } = c.img, z = c.z * s; ctx.save(); if (a < 1) ctx.globalAlpha = Math.max(0, a); ctx.translate(x, y); if (rot) ctx.rotate(rot); ctx.drawImage(im, -(w / 2 + M) * z, -(h / 2 + M) * z, (w + M * 2) * z, (h + M * 2) * z)
      if (c.de) faces.face(ctx, c.de, (-w / 2 + 23) * z, (-h / 2 + 21.5) * z, 15 * z, { mood: 'happy', at: 15 * K, back: '#fff3dc' })
      if (c.t === 'v') { ctx.font = `${62 * z}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff'; ctx.translate(-6 * z, (-h / 2 + (c.de ? 88 : 84) + Math.abs(Math.sin(t * 5)) * -9) * z); ctx.rotate(Math.sin(t * 5) * 0.11); ctx.fillText(c.e, 0, 0) }
      ctx.restore()
    }
    function dibContacto(p, t, apunta) {
      const hot = clamp(1 - (G.now - p.hit) / 380, 0, 1), urge = p.racha && !G.hoy && (G.glass || G.now - G.day > DIA * 650), q = (apunta ? 1.16 : 1) + hot * 0.18 + (urge ? Math.sin(t * 13) * 0.05 : 0), x = p.x, y = p.y, r = R0 * q
      if (apunta || urge) { ctx.fillStyle = apunta ? 'rgba(255,255,255,.4)' : 'rgba(255,90,60,.38)'; ctx.beginPath(); ctx.arc(x, y, r + 11 * K, 0, 6.2832); ctx.fill() }
      ctx.fillStyle = 'rgba(16,12,40,.8)'; ctx.beginPath(); ctx.arc(x, y, r + 5 * K, 0, 6.2832); ctx.fill(); ctx.lineWidth = 5 * K; ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.beginPath(); ctx.arc(x, y, r + 1.5 * K, 0, 6.2832); ctx.stroke()
      if (p.racha || p.d > 0.01) { ctx.strokeStyle = p.racha ? '#ff9a2e' : p.d < 0.27 ? (Math.sin(t * 12) > 0 ? '#ff3d55' : '#ff9aa6') : p.d < 0.5 ? '#ffd23f' : '#5fe08f'; ctx.beginPath(); ctx.arc(x, y, r + 1.5 * K, -1.5708, -1.5708 + 6.2832 * (p.racha ? 1 : p.d)); ctx.stroke() }
      const mood = p.out ? 'sleep' : p.say && G.now < p.say.until ? (p.say.no ? 'oops' : 'happy') : p.d < 0.27 ? 'oops' : 'idle', back = p.out ? '#7d86a0' : p.c, ri = r - 2.5 * K
      if (p.grupo) { ctx.fillStyle = back; ctx.beginPath(); ctx.arc(x, y, ri, 0, 6.2832); ctx.fill(); ctx.lineWidth = 2.5 * K; ctx.strokeStyle = '#fff'; ctx.stroke(); caja('🍍', x, y + 1, ri * 1.35, p.out ? 0.5 : 1) }
      else if (p.faces.length === 1) faces.face(ctx, p.faces[0], x, y, ri, { mood, ring: '#fff', back, at: R0 })
      else { ctx.fillStyle = back; ctx.beginPath(); ctx.arc(x, y, ri, 0, 6.2832); ctx.fill(); [[0, -0.4], [-0.44, 0.28], [0.44, 0.28]].forEach(([a, b], i) => faces.face(ctx, p.faces[i], x + a * ri, y + b * ri, ri * 0.52, { mood, ring: '#fff', back: '#fff3dc', at: R0 * 0.52 })) }
      if (p.out) txt('Z', x + r * 0.8, y - r * 0.8 - Math.sin(t * 3) * 3, 17 * K, '#cfe0ff', 'rgba(20,20,60,.8)', 3)
      const ny = y + R0 + 16 * K; ctx.font = `900 ${13.5 * K}px ${FONT}`; const nw = Math.max(58 * K, ctx.measureText(p.name).width + 16 * K); ctx.fillStyle = p.c; rr(ctx, x - nw / 2, ny - 9 * K, nw, 18 * K, 9 * K); ctx.fill(); ctx.fillStyle = '#1a1430'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(p.name, x, ny + 0.5)
      ctx.fillStyle = 'rgba(16,12,40,.78)'; rr(ctx, x - 25 * K, ny + 11 * K, 50 * K, 23 * K, 11 * K); ctx.fill(); ctx.font = `${15.5 * K}px ${FONT}`; ctx.fillStyle = '#fff'; if (p.app) { ctx.font = `900 ${11 * K}px ${FONT}`; ctx.fillText(p.app, x, ny + 23 * K, 46 * K) } else { ctx.fillText(p.temas[0], x - 11 * K, ny + 23 * K); ctx.fillText(p.temas[1], x + 11 * K, ny + 23 * K) }
    }
    const caja = (e, x, y, s, a) => { ctx.globalAlpha = a; ctx.font = `${s}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff'; ctx.fillText(e, x, y); ctx.globalAlpha = 1 }

    const apunta = (f) => (drag.id != null && Math.hypot(drag.dx, drag.dy) > 16 * K && f < 0 ? destino(drag.dx, drag.dy) : null)
    let ly = gy // centro de la llama
    function escenaYLlama(now, t, f, B) {
      const ea = clamp((now - G.escAt) / 900, 0, 1); if (G.escAnt && ea < 1) { ctx.drawImage(sheet(G.escAnt), 0, 0, W, H); ctx.globalAlpha = ea; ctx.drawImage(sheet(G.esc), 0, 0, W, H); ctx.globalAlpha = 1 } else ctx.drawImage(sheet(G.esc), 0, 0, W, H)
      // cosas que caen según la época: nieve, azahar, papelillos, hojas
      const cae = { navidad: ['#fff', 26], azotea: ['#dfe8ff', 24], primavera: ['#fff3f8', 14], feria: ['#ffe066', 12], otono: ['#ffb43c', 16] }[G.esc]; if (cae) { ctx.fillStyle = cae[0]; for (let i = 0; i < cae[1]; i++) { const v = 24 + (i % 5) * 11, y = (i * 83 + t * v) % (gy + 20), x = (i * 57.7 + Math.sin(t * 0.9 + i) * 16 + W) % W; ctx.beginPath(); ctx.ellipse(x, y, G.esc === 'otono' ? 4 : 2 + (i % 3) * 0.6, G.esc === 'otono' ? 2.2 : 2 + (i % 3) * 0.6, t + i, 0, 6.2832); ctx.fill() } }

      const goal = apunta(f)
      // El Bajón, si ha aguantado hasta las doce
      const f3 = f >= 0; if (f3 && B) {
        const dol = now - B.hit < 420, ko = B.ko ? (now - B.ko) / 1000 : 0
        if (!B.ko || ko < 3.2) drawBajon(ctx, BJ[0] + (ko > 1.6 ? (ko - 1.6) ** 2 * W * 0.5 : 0), BJ[1] - (ko > 1.6 ? (ko - 1.6) ** 2 * 90 : 0), K * 0.92 * (f >= 0 && f < FT.doce ? 1.15 : 1), t, { mood: B.ko ? 'ko' : dol ? 'dolor' : 'ok', soplo: f < FT.doce ? 1 : 0 })
      }
      // la llama y su día
      const epica = f >= FT.doce, n = Math.floor(G.shown), hp = G.hp / 100, tier = epica ? 4 : f3 ? 3 : tierDe(n), fr = FR * (epica ? 1.25 + Math.min(0.2, (f - FT.doce) * 0.3) : f >= 0 ? 0.7 + Math.sin(t * 30) * 0.03 : (0.72 + hp * 0.28) * (f3 ? 1.12 : 0.92 + tier * 0.05)), mood = G.roto ? 'off' : G.glass ? 'glass' : f >= 0 && !epica ? 'susto' : epica || G.pop > 0.15 ? 'risa' : hp < 0.45 ? 'susto' : 'ok'; ly = gy - fr * 0.93
      if (!G.roto || G.roto - now < 500) drawLlama(ctx, fx, ly, G.roto ? fr * 0.6 : fr, t, { mood, tier, pop: G.pop })
      else { for (let i = 0; i < 5; i++) { const a = (t * 0.8 + i / 5) % 1; ctx.fillStyle = `rgba(190,195,215,${0.5 * (1 - a)})`; ctx.beginPath(); ctx.arc(fx + Math.sin(a * 6 + i) * 10, gy - 8 - a * FR * 2.4, (6 + a * 13) * K, 0, 6.2832); ctx.fill() } caja('💔', fx, gy - 14 * K, 34 * K, 1); txt('RESTAURANDO…', fx, gy - 48 * K, 17 * K, '#fff') }
      // Miguel y Claudia
      const po = now < G.duo.until ? G.duo : null, susto = G.glass || G.roto || (f >= 0 && f < FT.doce)
      for (const [k, s] of [['miguel', -1], ['claudia', 1]]) {
        const p = f >= FT.doce ? 'salta' : (po && po[k] !== 'oops' && po[k]) || (susto ? 'susto' : 'idle'), m = f >= FT.doce || p === 'salta' ? 'happy' : p === 'susto' || (po && po[k] === 'oops') ? 'oops' : 'idle', e = f3 ? DS * K : K * 0.93
        const [bx, by] = f3 ? F3[k] : [fx + s * (FR + 25 * K), gy + 3 * K], up = p === 'salta' ? Math.abs(Math.sin(t * 9 + (s > 0 ? 0.8 : 0))) * 13 * K : 0, sq = p === 'idle' ? 1 + Math.sin(t * 3 + s) * 0.018 : 1
        ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(bx, by, 17 * e, 4.6 * e, 0, 0, 6.2832); ctx.fill(); duo(ctx, k, p, m, bx, by - up, e, { flip: s > 0, sy: sq })
      }
      // número de la racha: lo más importante de la pantalla
      if (f < 0 && !G.roto) {
        const y = ly - fr * 1.72 - 40 * K, s = 38 * K * (1 + G.pop * 0.12)
        const q = clamp((now - G.day) / 1000 / DIA, 0, 1), bw = 122 * K, by = y + 21 * K; txt(String(n), fx, y - 2 * K, s, G.glass ? '#c5cad8' : '#fff', G.glass ? '#3a3f58' : '#7a1a1f', 8)
        ctx.fillStyle = 'rgba(16,10,36,.85)'; rr(ctx, fx - bw / 2, by, bw, 18 * K, 9 * K); ctx.fill(); if (G.glass) { ctx.fillStyle = Math.sin(t * 16) > 0 ? '#ff3d55' : '#a01f38'; rr(ctx, fx - bw / 2, by, Math.max(14, bw * clamp((G.glass - now) / (ARENA * 1000), 0, 1)), 18 * K, 9 * K); ctx.fill() } else { ctx.fillStyle = G.hoy ? '#2fa868' : q > 0.6 ? '#e8503a' : '#b8722a'; rr(ctx, fx - bw / 2, by, Math.max(18 * K, bw * (1 - q)), 18 * K, 9 * K); ctx.fill() }
        ctx.font = `900 ${10.5 * K}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff'; ctx.fillText(G.glass ? '⌛ ¡VÍDEO YA!' : G.hoy ? '✓ vídeo de hoy' : '🎬 falta el de hoy', fx, by + 9.5 * K)
      }
      if (!f3 && f < 0) { ctx.font = `800 ${11.5 * K}px ${FONT}`; const d = diaDe(Math.max(1, n), N).txt, w = ctx.measureText(d).width + 18; ctx.fillStyle = 'rgba(16,10,36,.7)'; const x = 6 + w / 2; rr(ctx, x - w / 2, 7 * K, w, 19 * K, 9 * K); ctx.fill(); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(d, x, 17 * K) }
      for (const p of G.gente) if (f < 0) dibContacto(p, t, goal === p.k)
    }
    function draw(dt) {
      const now = G.now, t = now / 1000, f = G.fin ? (now - G.fin) / 1000 : -1, B = G.bajon, movil = G.ph === 0 && f < 0; G.pop = Math.max(0, G.pop - dt * 2.6)
      ctx.save(); if (G.shake > 0.5) ctx.translate((Math.random() - 0.5) * G.shake, (Math.random() - 0.5) * G.shake)
      if (movil || f >= 0) escenaYLlama(now, t, f, B)
      else if (G.ph === 1) grupo.draw(t)
      else if (G.ph === 2) carrera.draw(t)
      else if (G.ph === 3) bajon.draw(t)
      const goal = apunta(f)
      // móvil y tarjetas
      if (movil) {
        ctx.drawImage(phone, cx - MW / 2 - 15, my - 12, MW + 30, MH + 14)
        { const no = goal === 'no'; caja('🗑️', cx + MW / 2 + (W / 2 - MW / 2) / 2 + 2, H - 30 * K, (no ? 34 : 24) * K, no ? 1 : 0.8); ctx.font = `800 ${10.5 * K}px ${FONT}`; ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.fillText('⬇ abajo', cx + MW / 2 + (W / 2 - MW / 2) / 2 + 2, H - 8 * K) }
        const c1 = G.cards[1], c0 = G.cards[0]
        if (c1 && !G.roto && now >= G.espera) dibCarta(c1, cx, cy + 7 * K, 0.86, 0.045, 0.75, 0)
        if (c0) { const a = clamp((now - c0.at) / 170, 0, 1), dx = drag.dx, dy = drag.dy; dibCarta(c0, cx + dx + (now < G.espera ? Math.sin(t * 60) * 5 : 0), cy + dy + (1 - ease(a)) * 16, (0.86 + 0.14 * ease(a)) * (goal ? 0.9 : 1), dx * 0.0016, G.roto || now < G.espera ? 0.45 : 1, t) }
        if (goal && goal !== 'no') { const [gx, gyy] = punto(goal), x0 = cx + drag.dx, y0 = cy + drag.dy; ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 3.5; ctx.setLineDash([2, 11]); ctx.lineDashOffset = -t * 60; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x0, y0 - 60 * K); ctx.lineTo(gx, gyy + R0); ctx.stroke(); ctx.setLineDash([]) }
        if (G.sent === 0 && drag.id == null && t > 2.4) { const a = (t * 0.7) % 1, [px, py] = punto('claudia'); caja('👆', cx + (px - cx) * a * 0.75 + 10, cy + (py - cy) * a * 0.75 + 20, 40 * K, Math.sin(a * Math.PI)) } // manita de ayuda hasta el primer envío
      }
      G.vuelan = G.vuelan.filter((v) => now - v.at < v.ms); for (const v of G.vuelan) { const a = (now - v.at) / v.ms, q = a * (2 - a); dibCarta(v.c, v.x0 + (v.x1 - v.x0) * q, v.y0 + (v.y1 - v.y0) * q - Math.sin(a * Math.PI) * 26 * K, 0.9 - q * 0.62, (v.x1 - v.x0) * 0.0012 + a * 0.5 * Math.sign(v.x1 - v.x0), v.bien ? 1.5 - a * 0.6 : 1, t) }
      for (const p of G.gente) if (p.say && now < p.say.until && f < 0) { const lo = p.sitio === 0 || p.sitio === SITIO.length - 1; bocadillo(p.x, lo ? p.y - R0 - 7 * K : p.y + R0 + 52 * K, p.say.t, { s: 13 * K, up: !lo, bg: p.say.no ? '#ffd9de' : p.say.gris ? '#dfe6ea' : '#fff', c: p.say.no ? '#a3152b' : p.say.gris ? '#2f86bd' : '#2a2140', a: (p.say.until - now) / 200 }) } else if (p.out && f < 0) { const lo = p.sitio === 0 || p.sitio === SITIO.length - 1; bocadillo(p.x, lo ? p.y - R0 - 7 * K : p.y + R0 + 52 * K, MOVILES[0].gente[p.i].out, { s: 11.5 * K, up: !lo, bg: '#cfd6e6' }) }

      for (const p of G.parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; ctx.globalAlpha = clamp((1 - (now - p.at) / p.life) * 1.6, 0, 1); ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.2832); ctx.fill() } G.parts = G.parts.filter((p) => now - p.at < p.life); ctx.globalAlpha = 1
      G.floats = G.floats.filter((q) => now - q.at < 1200); for (const q of G.floats) { const a = (now - q.at) / 1200; ctx.globalAlpha = Math.min(1, (1 - a) * 2.4); const s = q.s * Math.max(0.85, K) * (a < 0.1 ? 0.7 + a * 4 : 1.1); ctx.font = `900 ${s}px ${FONT}`; const hw = Math.min(W / 2, ctx.measureText(q.t).width / 2 + 7); txt(q.t, clamp(q.x, hw, W - hw), Math.max(16, q.y - a * 30), s, q.c, 'rgba(25,12,45,.9)', 4.6, FONT) } ctx.globalAlpha = 1
      ctx.restore()
      if (G.glass && f < 0) { ctx.strokeStyle = `rgba(255,60,70,${0.5 + 0.35 * Math.sin(t * 14)})`; ctx.lineWidth = 7; ctx.strokeRect(3, 3, W - 6, H - 6) }
      if (f >= 0) drawFin(f, t)
      if (G.flash > 0) { ctx.fillStyle = `rgba(255,255,255,${G.flash * 0.85})`; ctx.fillRect(0, 0, W, H); G.flash = Math.max(0, G.flash - dt * 2) }
    }
    function drawFin(f, t) {
      const abajo = my + MH * 0.34
      if (f < FT.doce) { const i = Math.min(2, Math.floor(f)), q = clamp((f - i) / 0.2, 0, 1); txt(`23:59:${57 + i}`, W / 2, abajo, 58 * K * (1.4 - 0.4 * q), i === 2 ? '#ff6a7c' : '#ffe066', '#3a1246', 11); txt('Que no se apague…', W / 2, abajo + 52 * K, 20 * K, '#fff', '#3a1246', 6); return }
      const g = f - FT.doce, q = clamp(g / 0.35, 0, 1), todos = TODOS, callan = f > FT.visto && f < FT.jaja // el grupo entero se suma por los lados
      todos.forEach((k, i) => { const a = clamp((g - 0.4 - i * 0.09) / 0.45, 0, 1); if (a <= 0) return; const col = i % 6, fila = Math.floor(i / 6), x = W * (0.1 + col * 0.16), y = H - (106 - fila * 53) * K - (callan ? 0 : Math.abs(Math.sin(t * 6 + i)) * 7 * K); faces.face(ctx, k, x, y + (1 - ease(a)) * 130, 24 * K, { mood: callan ? 'idle' : 'happy', ring: '#fff', back: callan ? '#9aa8b8' : '#ffe9c4', at: 24 * K }) })
      txt(String(N), W / 2, gy * 0.22, 92 * K * (1.9 - 0.9 * ease(q)) * (1 + Math.sin(t * 6) * 0.015), '#fff', '#c2261f', 14)
      if (f > FT.titulo - 1) txt('DÍAS DE RACHA', W / 2, gy * 0.22 + 58 * K, 29 * K, '#ffe066', '#7a1a1f', 8)
      const y = gy - 116 * K * DS
      if (f > FT.ella && f < FT.grupo) bocadillo(F3.claudia[0], y, '¿Mañana empiezas tú?', { s: 14 * K, a: (f - FT.ella) * 5 })
      if (f > FT.el && f < FT.grupo) bocadillo(F3.miguel[0], y - 34 * K, '¡Ya te lo he mandado! 🔥', { s: 14 * K, bg: '#ffe066', a: (f - FT.el) * 5 })
      if (f > FT.titulo) txt(f > FT.jaja + 0.8 ? 'Un «jaja» no cuesta nada' : 'Basado en una racha real', W / 2, my + 26 * K, 21 * K, f > FT.jaja + 0.8 ? '#ffe066' : '#fff', '#3a1246', 6)
      // y la última: Miguel lo cuenta en el grupo
      if (f > FT.grupo) bocadillo(F3.miguel[0], y, `¡${N} días, Team Piñita! ¿Qué os parece?`, { s: 14 * K, bg: '#d9fdd3', a: (f - FT.grupo) * 5 })
      if (f > FT.visto && f < FT.jaja) txt('✓✓ Visto por 13', W / 2, my + 62 * K, 24 * K, '#7fd0ff', '#10263c', 7)
      if (f > FT.jaja) { const i = todos.indexOf(yo && todos.includes(yo) ? yo : 'pablo'); bocadillo(W * (0.1 + (i % 6) * 0.16), H - (106 - Math.floor(i / 6) * 53) * K - 27 * K, 'jaja', { s: 16 * K, a: (f - FT.jaja) * 5 }) }
    }

    const presta = { ctx, W, H, K, dpr, G, faces, duo, gana, float, burst, bocadillo, caja, txt, sheet, escena }
    const grupo = makeGrupo(presta, { yo, rng: rG, ini: PH[1], fin: CENA }), carrera = makeCarrera(presta, { rng: rR, T: PH[3] - PH[2], ini: PH[2], N })
    const bajon = makeBajon(presta, { rng: rB, fin: TIME, alKO: () => { if (theme.desde !== 5) musica.play('aventura', 1); later(() => { const b = { i: 9, tag: '¡A LO LOCO!', name: 'Lluvia de dopamina', desc: 'Recógela con la manta. ¡La publi no!' }; setBanner(b); later(() => setBanner((q) => (q === b ? null : q)), 2300) }, 900) } })
    if (new URLSearchParams(location.search).has('bot')) window.__rc = { G, W, H, K, cx, cy, my, punto, grupo, carrera, bajon, sigue: () => sigue.current(), saltar: (s) => { t0 -= s * 1000 } } // solo para pruebas automáticas
    const ini = PARTES[theme.desde] || 0; let parte = -1
    let t0 = performance.now() - ini * 1000, last = ini * 1000, raf, lastHud = ''
    if (theme.directo) musica.play('nicolas', 1)
    if (ini) G.shown = ini < PH[2] ? 60 : ini < PH[3] ? 60 : N - 1
    const loop = () => {
      const now = performance.now() - t0, dt = clamp((now - last) / 1000, 0, 0.1); if (G.pausa) { t0 += now - last; draw(0); raf = requestAnimationFrame(loop); return } last = now; G.now = now; G.shake = Math.max(0, G.shake - dt * 34)
      if (G.fin) { if (!G.done) updFin() } else update(dt)
      { const n = G.fin ? 6 : G.ph === 3 ? (G.bajon.ko ? 5 : 4) : PARTES.filter((s) => s <= now / 1000).length - 1; if (n !== parte) { parte = n; onParte?.(n) } }
      draw(dt)
      const h = { left: Math.max(0, TIME - (G.fin || now) / 1000), score: Math.round(G.score), mult: mult() }, id = [Math.ceil(h.left * 2), h.score, h.mult].join(); if (id !== lastHud) { lastHud = id; setHud(h) }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => { cancelAnimationFrame(raf); timers.forEach(clearTimeout); window.removeEventListener('blur', blur); window.removeEventListener('keydown', key); cv.removeEventListener('pointerdown', down); cv.removeEventListener('pointermove', move); cv.removeEventListener('pointerup', up); cv.removeEventListener('pointercancel', up) }
  }, [started])

  if (!started) return (
    <Ready title={theme.gameName || 'Que no se rompa la racha'} icon="🔥" music="nicolas" cover={{ ...PORTADA, by: `Basado en una racha real de ${N} días`, heroes: [{ src: portadaDuo(), h: 100 }] }} onGo={() => setStarted(true)}>
      <p>Miguel y Claudia llevan <b>{N} días</b> mandándose un vídeo diario. Que no se rompa hoy.</p>
      <p><b>Cuatro partes, y cada una se juega distinto</b>: reparte vídeos y tuits, despierta a Team Piñita, corre un año entero con la llama y, al final, planta cara a <b>El Bajón</b>.</p>
      <p>Antes de cada parte te explicamos cómo se juega, <b>con el reloj parado</b>.</p>
    </Ready>
  )
  return (
    <div className="rc-wrap">
      <div className="rc-hud"><HUD left={fin ? null : hud.left} total={TIME} score={hud.score} extra={<span className={`pill ${hud.mult > 1 ? 'hot' : ''}`}>⚡ ×{String(hud.mult).replace('.', ',')}</span>} /></div>
      <canvas ref={canvasRef} className="rc-canvas" />
      {fin && !end && <div className="rc-skip">Toca para saltar</div>}
      {banner && !end && <div className="phase-banner" key={banner.i}><small>{banner.tag}</small>{banner.name}<span>{banner.desc}</span></div>}
      {guia && !end && (
        <div className="rc-guia"><div className="rc-carta" key={guia.i}>
          <small>{guia.tag}</small><h2>{guia.name}</h2><div className={`rc-gesto ${guia.mov}`}><i>{guia.icono}</i></div>
          <ul>{guia.lineas.map((l) => <li key={l}>{l.split('**').map((x, i) => (i % 2 ? <b key={i}>{x}</b> : x))}</li>)}</ul>
          <button className="btn primary big" onClick={() => sigue.current()}>¡Vamos!</button>
        </div></div>
      )}
      {end && <Summary title={end.title} rows={end.rows} total={end.total} onDone={() => onFinish(end.total)} />}
    </div>
  )
}
