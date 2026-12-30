import { useEffect, useRef, useState } from 'react'
import { Ready, HUD, Summary } from './common'
import { sfx, synth } from './sfx'
import { musica } from './musica'
import { bubble } from './paritorioArt'
import { faceSrc } from '../caras'
import { COLS, DIRS, GENTE, RONDAS, ROWS, donde, gira, nueva, paso } from './laberintoReglas'
import { NOMBRE, PLATOS, cielo, cosaSrc, farolillos, genteSrc, pintaMapa } from './laberintoArt'
import './laberinto.css'

// Andrea entre dos tierras (día de Andrea, 1 de enero). Laberinto: recoge piñitas mientras la persiguen. 3 rondas, unos 3 min.
//  1) Barcelona: el gigante, el dragón, el tió y el caganer.  2) Sevilla: el costalero, el caballo de Feria, la señora y el cuñado.
//  3) Los ocho juntos: si un catalán y un andaluz se cruzan, discuten; pasa por en medio y haces las paces. Las reglas, en laberintoReglas.js.
const FASES = [
  { tag: 'RONDA 1/3', name: 'Barcelona', desc: 'Recoge las piñitas y que no te pillen' },
  { tag: 'RONDA 2/3', name: 'Sevilla', desc: 'Estos corren un poco más' },
  { tag: 'RONDA 3/3', name: 'Catalanes contra andaluces', desc: 'Cuando discutan, pasa por en medio y pon paz' },
]
const MUSICA = ['aventura', 'nicolas', 'cancan']
const DICEN = {
  gegant: ['Pas a la colla!', 'On vas, noia?', 'Que surt el gegant!'], drac: ['Et tinc!', 'Que ve el drac!'], tio: ['Caga, tió!', 'Jo només regalo torró'], caganer: ['Un momentet…', 'Ja surto, ja surto'],
  costalero: ['¡A esta es!', '¡Al cielo con ella!', 'Poquito a poco, niña'], caballo: ['¡Arsa!', '¡Que voy, que voy!'], senora: ['Niña, ¿tú has comido?', '¡Uy, qué delgada!', '¡Ven aquí, mi alma!'], cunado: ['¡Quilla, un rebujito!', 'Eso te lo arreglo yo'],
}
const PELEAS = [['Pa amb tomàquet!', '¡Salmorejo!'], ['Calçots!', '¡Espetos!'], ['Sardana!', '¡Sevillanas!'], ['Cava!', '¡Manzanilla!'], ['La Mercè!', '¡La Feria!'], ['Escudella!', '¡Puchero!']]
const ANDREA = {
  pillada: ['¡Que yo solo iba a por un café!', '¡Si soy de los dos sitios!', '¡Ay, qué susto!', 'Esto con anestesia no pasa'], jeringa: ['Cuenta hasta diez…', '¡A dormir todo el mundo!', '¡Dulces sueños!'],
  caca: '¡Puaj! ¡El caganer!', rebujito: '¡Que resbala!', paz: ['¡A comer juntos!', '¡Los dos están buenísimos!', '¡Venga, un abrazo!', '¡Todos a la mesa!'],
}
const azar = (a) => a[Math.floor(Math.random() * a.length)]

const PORTADA = {
  bg: (g, w, h) => { cielo(g, w, h, 2, h * 0.44); g.fillStyle = '#2a1a3c'; g.fillRect(0, h * 0.44, w, h); g.fillStyle = '#4a4668'; g.fillRect(0, h * 0.44, w / 2, h); g.fillStyle = '#d9a65a'; g.fillRect(w / 2, h * 0.44, w / 2, h); farolillos(g, w, h * 0.12, 11, 16) },
  heroes: [{ get src() { return genteSrc('gegant') }, h: 74, x: -36, z: 1 }, { get src() { return genteSrc('drac') }, h: 60, x: -21, z: 2 }, { get src() { return faceSrc('Andrea', 'happy') }, h: 92, z: 4 }, { get src() { return genteSrc('senora') }, h: 62, x: 22, z: 2 }, { get src() { return genteSrc('costalero') }, h: 74, x: 37, z: 1 }],
  tint: ['#ffd98a', '#a83a5c'], time: '3 min', props: ['🍅', '🍍', '💉'],
}

export default function Laberinto({ seed, theme, onFinish, onParte }) {
  const cvRef = useRef(null)
  const [started, setStarted] = useState(!!theme.directo) // directo y desde: solo en los ensayos, para entrar en una ronda concreta
  const [hud, setHud] = useState({ left: RONDAS[0].dur, total: RONDAS[0].dur, score: 0, paz: null })
  const [banner, setBanner] = useState(null)
  const [end, setEnd] = useState(null)

  useEffect(() => {
    if (!started) return
    const cv = cvRef.current, ctx = cv.getContext('2d', { alpha: false }), dpr = Math.min(2, window.devicePixelRatio || 1)
    const W = cv.clientWidth, H = cv.clientHeight
    cv.width = W * dpr; cv.height = H * dpr; ctx.scale(dpr, dpr)
    const TOP = 54, T = Math.floor(Math.min(W / COLS, (H - TOP - 6) / ROWS) * dpr) / dpr
    const x0 = Math.round((W - T * COLS) / 2), y0 = Math.round(H - T * ROWS - Math.min(30, (H - TOP - T * ROWS) * 0.3))
    const px = (c) => x0 + (c + 0.5) * T, py = (r) => y0 + (r + 0.5) * T
    const S = nueva(seed, theme.directo ? Math.min(2, theme.desde || 0) : 0)
    const F = { floats: [], parts: [], dice: null, bocas: [], peleas: {}, cine: 0, listo: false, susto: 0 }
    if (new URLSearchParams(location.search).has('bot')) window.__lb = { S, F, gira: (d) => gira(S, d), donde, T, x0, y0 } // solo para pruebas automáticas

    // cada dibujo se pasa una vez a su tamaño en un canvas: pintar un SVG en cada fotograma hace caer los FPS
    const hojas = new Map()
    const hoja = (src, w, h) => {
      let q = hojas.get(src); if (!q) hojas.set(src, (q = { im: Object.assign(new Image(), { src }), w: {} }))
      if (q.w[w]) return q.w[w]
      if (!q.im.complete || !q.im.naturalWidth) return null
      const c = document.createElement('canvas'); c.width = Math.ceil(w * dpr); c.height = Math.ceil(h * dpr); c.getContext('2d').drawImage(q.im, 0, 0, c.width, c.height); return (q.w[w] = c)
    }
    const TG = T * 1.62, TA = T * 1.9
    const gente = (k, m) => genteSrc(k, m), cara = { a: faceSrc('Andrea', 'idle'), f: faceSrc('Andrea', 'happy') }
    for (const k in GENTE) for (const m of ['a', 'm', 'z', 'g', 'f', 'para']) hoja(gente(k, m), TG, TG * 1.083)
    hoja(cara.a, TA, TA); hoja(cara.f, TA, TA)
    const pinta = (src, x, y, w, h, { flip, rot = 0, sy = 1, a = 1 } = {}) => { const c = hoja(src, w, h); if (!c) return; ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot); ctx.scale(flip ? -1 : 1, sy); if (a < 1) ctx.globalAlpha = a; ctx.drawImage(c, -w / 2, -h, w, h); ctx.restore() }

    // fondo de cada ronda, pintado una vez
    const fondos = []
    const fondo = (n) => {
      if (fondos[n]) return fondos[n]
      const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height
      const g = c.getContext('2d', { alpha: false }); g.scale(dpr, dpr); cielo(g, W, H, n, y0 + 1)
      g.fillStyle = n === 1 ? '#c9623a' : '#f7c98c'; g.fillRect(0, y0, W, H); if (n === 2) { g.fillStyle = '#c9623a'; g.fillRect(x0 + 8 * T, y0, W, H) }
      pintaMapa(g, S.ronda === n ? S.m : nueva(1, n).m, T, x0, y0, n)
      if (n && y0 > TOP + 26) farolillos(g, W, TOP + 6, 12, 9)
      return (fondos[n] = c)
    }
    fondo(S.ronda)

    const float = (x, y, t, col = '#ffe066', s = 17) => F.floats.push({ x, y, t, col, s, at: S.t2 })
    const chispas = (x, y, cols, n = 12, v = 110) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, q = v * (0.4 + Math.random()); F.parts.push({ x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q - 40, c: cols[i % cols.length], r: 1.6 + Math.random() * 2.4, at: S.t2, life: 0.45 + Math.random() * 0.4 }) } }
    const dice = (quien, t, ms = 1.7) => { F.dice = { quien, t, at: S.t2, hasta: S.t2 + ms } } // un bocadillo cada vez
    const timers = [], luego = (f, ms) => timers.push(setTimeout(f, ms))
    let nota = 0, bi = 0

    function cuenta(e) { // lo que ha pasado en las reglas, con ruido y dibujo
      const [k, a, b, c, d] = e, P = S.P, [ax, ay] = donde(P), X = px(ax), Y = py(ay)
      if (k === 'ronda') {
        const n = a; fondo(n); musica.play(MUSICA[n], 0.5); onParte?.(n); setBanner({ i: ++bi, ...FASES[n] }); luego(() => setBanner(null), 2300); if (n) sfx.level()
        F.vis = {}; F.dice = null
      } else if (k === 'pina') { nota = (nota + 1) % 8; synth.tone([523, 587, 659, 784, 880, 784, 659, 587][nota], 0.06, 'triangle', 0.06); F.parts.push({ x: px(a), y: py(b), vx: 0, vy: -30, c: '#ffe066', r: 2.4, at: S.t2, life: 0.3 }) }
      else if (k === 'pts') { if (d) float(px(b), py(c) - T * 1.5, d, '#7dffb0', 19); float(px(b), py(c) - T * 0.7, `+${a}`) }
      else if (k === 'jeringa') { sfx.star(); dice('yo', azar(ANDREA.jeringa)); chispas(X, Y, ['#4fd6c4', '#fff', '#a8f0e4'], 22, 170); F.onda = { x: X, y: Y, at: S.t2 } }
      else if (k === 'duerme') { const m = S.M[a]; sfx.good(); synth.tone(330, 0.5, 'sine', 0.1, 110); chispas(px(m.c), py(m.r), ['#bfa8ff', '#fff'], 10) }
      else if (k === 'despiertan') synth.tone(700, 0.12, 'square', 0.04, 900)
      else if (k === 'plato') synth.tone(988, 0.12, 'sine', 0.08, 1318)
      else if (k === 'come') { sfx.star(); float(X, Y - T * 1.9, NOMBRE[PLATOS[S.ronda][a]], '#fff', 17); chispas(X, Y, ['#ffd45a', '#ff8a5a', '#fff'], 16) }
      else if (k === 'turron') sfx.good()
      else if (k === 'pisa') { sfx.splash(); dice('yo', ANDREA[a], 1.4); chispas(X, Y, a === 'caca' ? ['#8a5230', '#6a3a1c'] : ['#cfe97a', '#fff'], 14) }
      else if (k === 'suelta') { if (!F.dice) dice(b, azar(DICEN[a]), 1.3) }
      else if (k === 'corre') { if (!F.dice) dice(b, azar(DICEN[a]), 1.3); synth.tone(180, 0.18, 'sawtooth', 0.03, 260) }
      else if (k === 'pelea') { sfx.flip(); synth.tone(240, 0.2, 'square', 0.05, 180); F.peleas[a] = azar(PELEAS); F.dice = null; const m = S.M[a]; chispas(px(m.c), py(m.r) - T * 0.6, ['#ff5a6e', '#ffd45a', '#fff'], 12) }
      else if (k === 'paz') { sfx.star(); dice('yo', ANDREA.paz[a - 1], 1.6); chispas(X, Y - T * 0.4, ['#ff8fb0', '#ffd45a', '#fff', '#7dffb0'], 30, 170) }
      else if (k === 'limpio') sfx.level()
      else if (k === 'pillada') { sfx.bad(); F.susto = 1; F.dice = null; dice('yo', azar(ANDREA.pillada), 1.5); float(px(c), py(d) + T * 1.3, '−150', '#ff5a6e', 20); chispas(px(c), py(d), ['#ff5a6e', '#fff'], 18, 160) }
      else if (k === 'acaba') { if (a < 2) { sfx.level(); setBanner({ i: ++bi, tag: b === 'limpio' ? '¡CALLES LIMPIAS!' : '¡TIEMPO!', name: a ? 'Y ahora, los dos a la vez' : 'Billete de vuelta', desc: a ? 'Esto va a acabar en discusión' : 'Barcelona → Sevilla en AVE 🚄' }) } }
      else if (k === 'fin') { F.cine = S.t2; setBanner(null); F.dice = null; musica.play('alegria', 0.6); sfx.end(); luego(cierra, S.paz === 4 || theme.fin ? 6500 : 5200) }
    }
    const cierra = () => {
      if (F.listo) return; F.listo = true
      setEnd({ total: Math.round(S.score), title: S.paz === 4 ? '¡Todos a la mesa!' : '¡Se acabó!', rows: [['🍍 Piñitas recogidas', S.pinas], ['💤 Dormidos con la jeringa', S.dormidos], ['🍅 Platos probados', S.platos], ['🤝 Parejas en paz', `${S.paces}/4`], ['😱 Veces que te pillan', S.pilladas]] })
    }

    // ---------- el dedo: deslizar en cualquier sitio, sin levantarlo si no se quiere ----------
    let id = null, ox = 0, oy = 0
    const abajo = (e) => { e.preventDefault(); if (F.cine) { if (S.t2 - F.cine > 1.2) cierra(); return } if (id != null) return; id = e.pointerId; ox = e.clientX; oy = e.clientY; try { cv.setPointerCapture(id) } catch {} }
    const mueve = (e) => {
      if (e.pointerId !== id) return
      const dx = e.clientX - ox, dy = e.clientY - oy; if (Math.max(Math.abs(dx), Math.abs(dy)) < 13) return
      gira(S, Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'r' : 'l') : dy > 0 ? 'd' : 'u'); ox = e.clientX; oy = e.clientY
    }
    const arriba = (e) => { if (e.pointerId === id) id = null }
    const tecla = (e) => { const d = { ArrowLeft: 'l', ArrowRight: 'r', ArrowUp: 'u', ArrowDown: 'd', a: 'l', d: 'r', w: 'u', s: 'd' }[e.key]; if (d) { e.preventDefault(); gira(S, d) } }
    cv.addEventListener('pointerdown', abajo); cv.addEventListener('pointermove', mueve); cv.addEventListener('pointerup', arriba); cv.addEventListener('pointercancel', arriba); window.addEventListener('keydown', tecla)

    // ---------- dibujo ----------
    const texto = (t, x, y, s, col, a = 1) => { ctx.globalAlpha = a; ctx.font = `900 ${s}px system-ui`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; let w = ctx.measureText(t).width / 2 + 6; if (w * 2 > W) { s *= W / (w * 2); ctx.font = `900 ${s}px system-ui`; w = W / 2 } x = Math.max(w, Math.min(W - w, x)); ctx.lineWidth = s * 0.28; ctx.strokeStyle = 'rgba(30,15,45,.88)'; ctx.strokeText(t, x, y); ctx.fillStyle = col; ctx.fillText(t, x, y); ctx.globalAlpha = 1 }
    const sombra = (x, y, r) => { ctx.fillStyle = 'rgba(20,10,30,.3)'; ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.36, 0, 0, 6.283); ctx.fill() }
    function suave(key, c, r, dt) { // posición en pantalla, sin saltos al perdonar una esquina
      const V = (F.vis ||= {}), v = V[key], X = px(c), Y = py(r)
      if (!v || Math.abs(v.x - X) > T * 2 || Math.abs(v.y - Y) > T * 2) return (V[key] = { x: X, y: Y })
      const k = Math.min(1, dt * 26); v.x += (X - v.x) * k; v.y += (Y - v.y) * k; return v
    }
    function andrea(x, y, t, { feliz, anda, cae } = {}) {
      const paso = anda ? Math.sin(t * 17) : 0, bote = anda ? Math.abs(Math.sin(t * 17)) * T * 0.08 : 0, s = TA
      sombra(x, y + T * 0.42, T * 0.42)
      if (!cae) for (const k of [-1, 1]) { ctx.fillStyle = '#fff'; ctx.strokeStyle = '#2a1a10'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.ellipse(x + k * T * 0.2, y + T * 0.36 - Math.max(0, paso * k) * T * 0.18, T * 0.17, T * 0.12, 0, 0, 6.283); ctx.fill(); ctx.stroke() }
      pinta(feliz ? cara.f : cara.a, x, y + T * 0.36 - bote, s, s, { flip: S.P.cara === 'l', rot: cae ? Math.sin(t * 18) * 0.25 : paso * 0.05 })
    }
    function escena(dt) {
      const t = S.t2, P = S.P
      ctx.drawImage(fondo(S.ronda), 0, 0, W, H)
      ctx.save(); ctx.beginPath(); ctx.rect(x0, y0 - T, T * COLS, T * (ROWS + 1)); ctx.clip()
      // piñitas y jeringas
      const pi = hoja(cosaSrc('pina'), T * 0.56, T * 0.6)
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
        const q = S.suelo[r][c]; if (!q) continue
        if (q === 1) { if (pi) ctx.drawImage(pi, px(c) - T * 0.28, py(r) - T * 0.31, T * 0.56, T * 0.6) }
        else { const k = 1 + Math.sin(t * 5 + c) * 0.07, w = T * 1.15 * k; ctx.fillStyle = 'rgba(130,255,235,.3)'; ctx.beginPath(); ctx.arc(px(c), py(r), T * 0.52 * k, 0, 6.283); ctx.fill(); const j = hoja(cosaSrc('jeringa'), T * 1.15, T * 1.24); if (j) ctx.drawImage(j, px(c) - w / 2, py(r) - w * 0.54, w, w * 1.08) }
      }
      for (const x of S.cosas) {
        const src = x.k === 'plato' ? cosaSrc(PLATOS[S.ronda][x.v]) : cosaSrc(x.k), w = T * (x.k === 'plato' ? 1.35 : 0.95), fin = x.hasta - S.t, y = py(x.r) + (x.k === 'plato' ? Math.sin(t * 4) * T * 0.07 : 0)
        if (x.k === 'plato') { ctx.fillStyle = `rgba(255,240,170,${0.38 * Math.max(0, Math.min(1, fin / 1.5))})`; ctx.beginPath(); ctx.arc(px(x.c), y, T * 0.72, 0, 6.283); ctx.fill() }
        pinta(src, px(x.c), y + w * 0.54, w, w * 1.083, { a: Math.max(0, Math.min(1, fin / 1.5)) })
      }
      if (F.onda) { const a = (t - F.onda.at) / 0.6; if (a < 1) { ctx.strokeStyle = `rgba(130,255,235,${1 - a})`; ctx.lineWidth = 5 * (1 - a) + 1; ctx.beginPath(); ctx.arc(F.onda.x, F.onda.y, a * W * 0.7, 0, 6.283); ctx.stroke() } else F.onda = null }
      // todos, de atrás adelante
      const cola = [], globos = []
      for (const e of S.M) {
        if (e.est === 'mesa') continue
        const [c, r] = donde(e), v = suave('m' + e.i, c, r, dt), pelea = e.est === 'pelea', mare = S.jeringa > 0 && e.est === 'normal'
        cola.push([v.y, () => {
          let x = v.x, y = v.y + T * 0.4
          if (pelea) x += (e.b ? 1 : -1) * T * 0.62
          const m = e.est === 'dormido' ? 'z' : pelea ? 'g' : e.est === 'para' ? (e.k === 'caganer' || e.k === 'cunado' ? 'para' : 'f') : mare ? 'm' : 'a'
          const quieto = e.est !== 'normal' || S.t < e.sale, bote = quieto ? 0 : Math.abs(Math.sin(t * 9 + e.i)) * T * 0.12
          sombra(x, y + T * 0.03, T * 0.46)
          pinta(gente(e.k, m), x, y - bote, TG, TG * 1.083, { flip: pelea ? !!e.b : e.d === 'l', rot: pelea ? Math.sin(t * 22 + e.b * 2) * 0.09 : mare ? Math.sin(t * 6 + e.i) * 0.13 : quieto ? 0 : Math.sin(t * 9 + e.i) * 0.06, sy: e.est === 'dormido' ? 0.86 + Math.sin(t * 3) * 0.03 : e.est === 'para' ? 0.86 : 1 })
          if (e.est === 'dormido') for (let k = 0; k < 2; k++) { const a = (t * 0.7 + k * 0.5) % 1; texto('z', x + T * (0.45 + a * 0.3), y - T * (1.2 + a * 0.8), T * (0.5 + a * 0.25), '#e6dcff', 1 - a) }
          if (mare && S.jeringa < 1.6) texto('!', x, y - T * 1.75, T * 0.7, '#ff8a5a')
          if (pelea && !e.b) globos.push([x, y, F.peleas[e.i], e.hasta - S.t])
        }])
      }
      const [ac, ar] = donde(P), v = suave('yo', ac, ar, dt), par = P.inv > 0
      cola.push([v.y + 0.5, () => {
        if (par) { ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 2; ctx.fillStyle = 'rgba(170,240,255,.25)'; ctx.beginPath(); ctx.arc(v.x, v.y - T * 0.3, T * 0.98, 0, 6.283); ctx.fill(); ctx.stroke() }
        andrea(v.x, v.y, t, { anda: !!P.d && S.fase === 'juego', feliz: S.jeringa > 0 || S.fase === 'acaba', cae: S.fase === 'pillada' })
      }])
      cola.sort((a, b) => a[0] - b[0]).forEach((q) => q[1]())
      for (const p of F.parts) { const a = 1 - (t - p.at) / p.life; ctx.globalAlpha = Math.max(0, Math.min(1, a * 1.6)); ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (0.5 + a * 0.5), 0, 6.283); ctx.fill() } ctx.globalAlpha = 1
      ctx.restore()
      // la bronca: un grito por cabeza y el tiempo que queda para poner paz
      for (const [x, y, q, queda] of globos) {
        if (!q) continue
        const s = Math.max(12, T * 0.56), alto = y - T * 2.1
        texto(q[0], x - T * 0.5, alto - T * 0.55 + Math.sin(t * 12) * 1.5, s, '#ffe27a'); texto(q[1], x + T * 1.6, alto + T * 0.15 + Math.cos(t * 12) * 1.5, s, '#9ff2b8')
        ctx.fillStyle = 'rgba(20,10,30,.7)'; ctx.fillRect(x - T * 0.5, y + T * 0.2, T * 2.2, 5); ctx.fillStyle = '#7dffb0'; ctx.fillRect(x - T * 0.5 + 1, y + T * 0.2 + 1, (T * 2.2 - 2) * Math.max(0, queda / 6), 3)
      }
      const D = F.dice; if (D && t < D.hasta) { const q = D.quien === 'yo' ? v : F.vis['m' + D.quien]; if (q) bubble(ctx, q.x, q.y - T * 1.35, D.t, W, Math.min(1, (D.hasta - t) / 0.2, (t - D.at) / 0.1)) } else F.dice = null
      if (S.jeringa > 0) { const w = Math.min(150, W * 0.4); ctx.fillStyle = 'rgba(20,10,30,.65)'; ctx.fillRect(W / 2 - w / 2 - 2, y0 + T * 0.25, w + 4, 9); ctx.fillStyle = S.jeringa < 1.6 ? '#ff8a5a' : '#4fd6c4'; ctx.fillRect(W / 2 - w / 2, y0 + T * 0.25 + 2, w * (S.jeringa / S.R.dormida), 5) }
      const velo = S.fase === 'intro' ? Math.min(1, S.fT / 0.5) : S.fase === 'acaba' ? 1 : 0; if (velo > 0) { ctx.fillStyle = `rgba(26,18,48,${0.55 * velo})`; ctx.fillRect(0, y0, W, H - y0) } // para que se lea el cartel
      if (F.susto > 0) { F.susto -= dt * 1.6; ctx.fillStyle = `rgba(220,30,60,${Math.max(0, F.susto) * 0.22})`; ctx.fillRect(0, 0, W, H) }
      floats(t)
    }
    const floats = (t) => { for (const f of F.floats) { const a = (t - f.at) / 1.1; texto(f.t, f.x, f.y - a * 30, f.s * (a < 0.12 ? 0.7 + a * 3 : 1.05), f.col, Math.max(0, Math.min(1, (1 - a) * 2.2))) } }

    // Final: la mesa larga. Se sientan los que han hecho las paces; los demás llegan discutiendo, pero llegan
    function mesa(dt) {
      const t = S.t2, a = t - F.cine, y = H * 0.66, n = 8, orden = ['gegant', 'costalero', 'drac', 'caballo', 'caganer', 'senora', 'tio', 'cunado'], u = Math.min(W / 5.4, H / 8.6)
      if (!F.fondoMesa) { const c = (F.fondoMesa = document.createElement('canvas')); c.width = cv.width; c.height = cv.height; const g = c.getContext('2d', { alpha: false }); g.scale(dpr, dpr); cielo(g, W, H, 2, H * 0.44); g.fillStyle = '#3c2a4e'; g.fillRect(0, H * 0.44, W, H); g.fillStyle = '#d9a65a'; g.fillRect(0, y + u * 0.4, W, H); farolillos(g, W, H * 0.13, 11, 18); farolillos(g, W, H * 0.24, 9, 14) }
      ctx.drawImage(F.fondoMesa, 0, 0, W, H)
      if (Math.floor(a / 0.55) !== Math.floor((a - dt) / 0.55) && a < 5.5) { chispas(W * (0.1 + Math.random() * 0.8), H * (0.12 + Math.random() * 0.22), azar([['#ffd45a', '#fff'], ['#ff6f9c', '#fff'], ['#7df0c0', '#fff'], ['#7fc8ff', '#fff']]), 30, 190); synth.noise(0.3, 0.12, 2600, 300) }
      for (const p of F.parts) { const q = 1 - (t - p.at) / p.life; ctx.globalAlpha = Math.max(0, q); ctx.fillStyle = p.c; ctx.fillRect(p.x - p.r, p.y - p.r, p.r * 2, p.r * 2) } ctx.globalAlpha = 1
      orden.forEach((k, i) => {
        const fila = i < 4 ? 0 : 1, j = i % 4, X = W * (0.14 + j * 0.24), llega = Math.min(1, Math.max(0, (a - i * 0.13) / 0.5)), Y = y - (fila ? 0 : u * 0.92) + (1 - llega) ** 2 * u * 4, w = u * 1.12
        if (fila) return
        pinta(gente(k, 'f'), X, Y - Math.abs(Math.sin(t * 5 + i)) * 5, w, w * 1.083, { flip: j > 1, rot: Math.sin(t * 4 + i) * 0.05 })
      })
      const s = u * 1.9, L = Math.min(1, a / 0.6); pinta(cara.f, W / 2, y + u * 0.12 + (1 - L) ** 2 * u * 4 - Math.abs(Math.sin(t * 4)) * 5, s, s)
      orden.slice(4).forEach((k, j) => { const X = W * [0.11, 0.29, 0.71, 0.89][j], llega = Math.min(1, Math.max(0, (a - 0.5 - j * 0.13) / 0.5)), w = u * 1.12; pinta(gente(k, 'f'), X, y + u * 0.16 + (1 - llega) ** 2 * u * 4 - Math.abs(Math.sin(t * 5 + j + 2)) * 5, w, w * 1.083, { flip: j > 1, rot: Math.sin(t * 4 + j) * 0.05 }) })
      ctx.fillStyle = '#2a1a10'; ctx.fillRect(W * 0.02, y, W * 0.96, u * 0.62); ctx.fillStyle = '#fffaf0'; ctx.fillRect(W * 0.02 + 2, y + 2, W * 0.96 - 4, u * 0.62 - 4)
      for (let i = 0; i * 14 < W; i++) { ctx.fillStyle = i % 2 ? '#d6263a' : '#2f8a4a'; ctx.beginPath(); ctx.arc(W * 0.02 + 9 + i * 14, y + u * 0.62 - 4, 4, 0, 6.283); if (9 + i * 14 < W * 0.96 - 6) ctx.fill() }
      ;['tomaquet', 'salmorejo', 'calsots', 'jamon', 'crema', 'espeto'].forEach((k, i) => pinta(cosaSrc(k), W * (0.1 + i * 0.16), y + u * 0.42, u * 0.66, u * 0.715))
      if (a > 0.9) { const k = Math.min(1, (a - 0.9) / 0.25), g = Math.min(26, W * 0.066); texto(S.paz === 4 ? '¡Pan con tomate… y jamón!' : 'Donde comen dos, comen nueve', W / 2, y + u * 1.15, g * k, '#fff'); if (a > 1.7) texto('¡Feliz 2027! · Bon any nou!', W / 2, y + u * 1.15 + g * 1.35, g * 0.8, '#ffe066', Math.min(1, (a - 1.7) * 3)) }
      floats(t)
    }

    let raf, last = performance.now(), prev = ''
    S.t2 = 0
    const loop = () => {
      const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now; S.t2 += dt
      for (let q = dt; q > 0; q -= 1 / 60) paso(S, Math.min(q, 1 / 60))
      for (const e of S.ev.splice(0)) cuenta(e)
      for (const p of F.parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 220 * dt }
      F.parts = F.parts.filter((p) => S.t2 - p.at < p.life); F.floats = F.floats.filter((f) => S.t2 - f.at < 1.1)
      if (F.cine) mesa(dt); else escena(dt)
      const h = { left: S.left, total: S.R.dur, score: S.score, paz: S.ronda === 2 ? S.paz : null, quedan: S.quedan, fin: !!F.cine }, k = [Math.ceil(h.left * 2), h.score, h.paz, h.quedan, h.fin].join()
      if (k !== prev) { prev = k; setHud(h) }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => { cancelAnimationFrame(raf); timers.forEach(clearTimeout); cv.removeEventListener('pointerdown', abajo); cv.removeEventListener('pointermove', mueve); cv.removeEventListener('pointerup', arriba); cv.removeEventListener('pointercancel', arriba); window.removeEventListener('keydown', tecla) }
  }, [started])

  if (!started) return (
    <Ready title={theme.gameName || 'Andrea entre dos tierras'} music="aventura" cover={{ ...PORTADA, by: 'El juego de Andrea' }} onGo={() => setStarted(true)}>
      <p><b>👆 Desliza el dedo</b> hacia donde quieras girar. Recoge las <b>🍍 piñitas</b> y que no te pillen (<b>−150</b>).</p>
      <p><b>💉 La jeringa</b> los marea a todos unos segundos: <b>tócalos y se duermen</b>. Cada uno vale más que el anterior.</p>
      <p><b>🍅 Los platos</b> de cada tierra dan <b>+300</b>, pero duran poco. Y ojo con lo que deja el caganer por el suelo.</p>
      <p><b>🤝 Catalanes contra andaluces:</b> en la última ronda, si se cruzan, discuten. <b>Pasa por en medio y pon paz</b> (<b>+500</b> o más).</p>
    </Ready>
  )
  return (
    <div className="lb-wrap">
      <div className={`pz-hud ${hud.fin ? 'cine' : ''}`}><HUD left={hud.left} total={hud.total} score={hud.score} extra={<span className="pill">{hud.paz == null ? `🍍 ${hud.quedan ?? ''}` : `🤝 ${hud.paz}/4`}</span>} /></div>
      <canvas ref={cvRef} className="lb-canvas" />
      {banner && !end && <div className="phase-banner" key={banner.i}><small>{banner.tag}</small>{banner.name}<span>{banner.desc}</span></div>}
      {end && <Summary title={end.title} rows={end.rows} total={end.total} onDone={() => onFinish(end.total)} />}
    </div>
  )
}
