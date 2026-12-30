import { useEffect, useRef, useState } from 'react'
import { makeRng } from './rng'
import { Ready, HUD, Summary } from './common'
import { sfx, synth } from './sfx'
import { musica } from './musica'
import { makeFaces } from './caras'
import { bustSrc } from './paulaArt'
import { faceKey } from '../caras'
import { loadSession } from '../api'
import { bubble } from './paritorioArt'
import { pic } from './portadaArt'
import { BOX, X0, X1, eje, lienzo, pintaBar, pintaJamon, pintaHueso, pintaCuchillo, pintaLoncha, pintaPlato, PLATOS } from './jamonArt'

// Loncha a loncha: cortar jamón y emplatarlo. 3 min en 3 partes de 1 min.
//  1. Cortar: se coge el cuchillo por el mango y se sigue la línea. Cerca de la línea, loncha transparente; lejos, un taco. A lo loco, se rompe.
//  2. Emplatar: se arrastra la loncha a un hueco del plato; cuanto más centrada, más puntos. Plato lleno, propina y otro plato.
//  Partes 2 y 3: hueso en medio del corte, amigos que roban del plato (se les da un toque) y, al final, jamonero cojo y plato que gira.
//  Puntos: hasta 100 por corte y 100 por colocarla, × racha (hasta ×1,5). Plato servido: hasta 250. Manotazo: 40.
const FASE = 60, TIME = FASE * 3
const FASES = [
  { name: 'El primer plato', desc: 'Sigue la línea con el cuchillo y coloca cada loncha en su hueco' },
  { name: 'Cerca del hueso', desc: 'Rodea el hueso y dale un manotazo a quien venga a picar' },
  { name: 'El jamonero cojo', desc: 'El jamón se mueve, el plato gira y todos tienen hambre' },
]
const MENU = [['corona', 'corona', 'flor'], ['flor', 'arbol', 'corona'], ['estrella', 'arbol', 'gran']]
const PIVOT = [186, 210], MANGO = [6, 92]
const PUBLICO = ['mario', 'pablo', 'antonio', 'alvarito', 'miguel', 'michel', 'esther', 'claudia', 'mabel', 'cristina', 'andrea', 'carmen', 'camille']
const NOMBRE = { cristina: 'Cristi' }
const HAMBRE = { // lo que dice cada uno al alargar la mano
  mario: '¡Requisado!', pablo: 'Una y me voy', antonio: 'Vengo de guardia…', alvarito: '¡Pa’ la caseta!', miguel: 'Es para corregir', michel: 'Esto es historia', esther: 'Servicio a bordo',
  claudia: 'Solo una, ji ji', mabel: 'Con receta médica', cristina: 'Es para un parto', andrea: 'No te vas a enterar', carmen: 'Se comparte, ¿no?', camille: 'Juste une!',
}
// Quién corta: no es el juego de nadie, así que cada persona se ve a sí misma. Con theme.hero ('camille' o 'alvarito') pasa a ser el juego de esa persona
const TODOS = {
  juego: 'Hoy cortas tú', titulo: 'Loncha a loncha',
  intro: 'Hay un jamón entero, un cuchillo y todo el grupo mirándote con hambre. Que no falte un plato.',
  fina: ['¡Se ve el plato!', '¡Finísima!', 'Esto es arte', '¡Menuda mano!'], gorda: ['Esto es un filete…', 'Con esta calzo la mesa', 'Vaya taco'],
  rota: ['Esta, para mí', 'Nadie ha visto nada'], hueso: ['¡Uy, el hueso!', '¡Ahí hay hueso!'], prisa: ['Despacito…', '¡Que no es un kebab!'], robo: ['¡Al ladrón!', '¡Mi loncha!'], pega: ['¡Esa mano!', '¡Quita, bicho!'], plato: ['¡Marchando!', '¡Plato servido!', '¡El siguiente!'], fin: '¡A la mesa!',
}
const HEROES = {
  camille: {
    name: 'Camille', juego: 'El juego de Camille', titulo: 'Loncha a loncha',
    intro: 'A Camille le han puesto un cuchillo jamonero en la mano y a todo el grupo mirando. Esto no es «jambon», es jamón.',
    fina: ['Oh là là!', '¡Se ve el plato!', 'Magnifique!', '¿Ves, Michel? Fácil', 'Très, très fina'], gorda: ['Esto es un filete…', 'Con esta calzo la mesa', 'Mon Dieu, qué taco'],
    rota: ['Oups… esta, para mí', 'Nadie ha visto nada'], hueso: ['Aïe! ¡El hueso!', '¡Ahí hay hueso!'], prisa: ['Doucement… sin prisa', '¡Que no es un kebab!'], robo: ['¡Al ladrón!', '¡Mi loncha!'], pega: ['¡Esa mano!', 'Non, non, non'], plato: ['Et voilà!', '¡Plato servido!', 'Voilà, ¡el siguiente!'], fin: 'Et voilà! ¡A la mesa!',
  },
  alvarito: {
    name: 'Alvarito', juego: 'El juego de Alvarito', titulo: 'Loncha a loncha',
    intro: 'En la caseta de Alvarito hay un jamón entero y catorce personas con hambre. Que no falte un plato.',
    fina: ['¡Ole ahí!', '¡Se ve el plato!', 'Finísima, miarma', 'Esto es arte'], gorda: ['Esto es un filete…', 'Con esta calzo la mesa', 'Vaya taco'],
    rota: ['Esta, para el cortador', 'Nadie ha visto nada'], hueso: ['¡Uy, el hueso!', '¡Ahí hay hueso!'], prisa: ['¡Al cielo, pero despacio!', '¡Que no es un kebab!'], robo: ['¡Al ladrón!', '¡Mi loncha!'], pega: ['¡Esa mano!', '¡Quita, bicho!'], plato: ['¡Marchando!', '¡Plato servido!', '¡El siguiente!'], fin: '¡Todos por igual, a la mesa!',
  },
}
const nota = (q) => (q * q) / 100 // al cuadrado, para que hacerlo bien rinda más que ir deprisa haciendo tacos
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const ease = (k) => 1 - (1 - clamp(k, 0, 1)) ** 3

// La línea de cada corte sale de la semilla y del número de loncha: la misma para todos
function hazGuia(seed, n, f) {
  const r = makeRng(seed + n * 977 + f * 31)
  const A = [6 + r.next() * 5, 8 + r.next() * 5, 10 + r.next() * 5][f], fr = [0.5 + r.next() * 0.5, 0.7 + r.next() * 0.6, 0.8 + r.next() * 0.6][f], ph = r.next() * 6.28
  const h = f > 0 && r.next() < [0, 0.65, 0.4][f] ? { x: 118 + r.next() * 54, s: r.next() < 0.5 ? -1 : 1, r: 12.5 } : null
  const onda = (x) => { const u = (x - X0) / (X1 - X0); return A * Math.sin(6.283 * fr * u + ph) * Math.min(1, u * 5, (1 - u) * 5) * (h ? 0.55 : 1) }
  const y = (x) => eje(x) + onda(x) + (h ? h.s * 25 * Math.exp(-(((x - h.x) / 23) ** 2)) : 0)
  if (h) h.y = eje(h.x) + onda(h.x) - h.s * 2
  const pts = []; for (let x = X0; x <= X1; x += 4) pts.push([x, y(x)])
  return { y, hueso: h, pts }
}

const portada = (h) => ({
  bg: (g, w, hh) => pintaBar(g, w, hh, hh * 0.62),
  heroes: [
    { src: bustSrc(h, 'happy'), h: 66, x: -17, y: 24, z: 1 },
    { get src() { return pic('jamon', BOX.w, BOX.h, 2, (g) => pintaJamon(g)) }, h: 50, x: 0, y: 2, z: 2 },
  ],
  tint: ['#ffd98a', '#a81f30'], time: '3 min', props: ['🔪', '🍽️', '⭐'],
})

export default function Jamon({ seed, theme, onFinish, onParte }) {
  const heroKey = HEROES[theme.hero] ? theme.hero : faceKey(loadSession()?.name) || PUBLICO[seed % PUBLICO.length], HERO = HEROES[theme.hero] || TODOS
  const cvRef = useRef(null), parteRef = useRef(onParte); parteRef.current = onParte
  const [started, setStarted] = useState(!!theme.directo) // directo y desde: solo en el ensayo, para entrar en una parte concreta
  const [hud, setHud] = useState({ left: TIME, score: 0, mult: 1 })
  const [banner, setBanner] = useState(null)
  const [end, setEnd] = useState(null)

  useEffect(() => { if (theme.directo) musica.play('tablao') }, [])
  useEffect(() => {
    if (!started) return
    const cv = cvRef.current, ctx = cv.getContext('2d', { alpha: false }), dpr = Math.min(2, window.devicePixelRatio || 1)
    const W = cv.clientWidth, H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.scale(dpr, dpr)
    // ---------- medidas ----------
    const zona = Math.round(H * 0.48), K = Math.min(W / BOX.w, (zona - 48) / 200), hx = (W - BOX.w * K) / 2, hy = zona - BOX.h * K + 4
    const R = Math.min((H - zona) / 2 - 12, W * 0.36), pcx = W / 2, pcy = zona + (H - zona) / 2 + 6, U = R / 100
    // ---------- dibujos hechos una vez ----------
    const fondo = document.createElement('canvas'); fondo.width = cv.width; fondo.height = cv.height
    { const g = fondo.getContext('2d'); g.scale(dpr, dpr); pintaBar(g, W, H, zona - 14 * K) }
    const jamones = [0, 1, 2].map((v) => lienzo(BOX.w, BOX.h, K * dpr, (g) => pintaJamon(g, v)))
    const cuchillo = lienzo(40, 170, K * dpr, (g) => { g.translate(20, 44); pintaCuchillo(g) })
    const lonchas = [0, 1, 2, 3].map((t) => [0, 1, 2, 3].map((v) => lienzo(60, 104, U * dpr, (g) => { g.translate(30, 52); pintaLoncha(g, v, t) })))
    const platos = [0, 1, 2, 3].map((v) => lienzo(216, 220, U * dpr, (g) => { g.translate(108, 108); pintaPlato(g, v) }))
    const caras = makeFaces(dpr); caras.preload(PUBLICO, ['idle', 'happy', 'crave', 'sad', 'oops']); caras.preload(['paula'], ['happy'])
    const bustos = Object.fromEntries(['idle', 'happy', 'oops', 'sad', 'angry'].map((m) => { const i = new Image(); i.src = bustSrc(heroKey, m); return [m, i] }))
    const cabe = hy + 108 * K - 50 > 125, hs = cabe ? Math.min(158, hy + 108 * K - 50) : 60, hY = cabe ? hy + 112 * K - hs : 62, hX = cabe ? 96 * K + hx : 34 // quien corta asoma por detrás del jamón
    const lon = (g, l, x, y, a, s = 1) => { const c = lonchas[l.tier][l.v]; g.save(); g.translate(x, y); g.rotate(a); g.drawImage(c, -30 * U * s, -52 * U * s, 60 * U * s, 104 * U * s); g.restore() }

    // ---------- estado ----------
    const r = makeRng(seed + 5), gente = r.shuffle(PUBLICO.filter((k) => k !== heroKey))
    const desde = theme.directo ? clamp(theme.desde || 0, 0, 2) : 0
    const S = {
      t: desde * FASE, now: 0, fase: -1, pausa: 0, score: 0, racha: 0, mejor: 0, n: 0, modo: 'corta', guia: null, corte: null, mano: null, plato: null, ladron: null,
      servidos: [], cortes: [], puestas: [], transp: 0, manotazos: 0, robadas: 0, parts: [], floats: [], say: null, humor: null, fin: 0, nPlato: 0, nLadron: 0, proximo: 0, tutor: { corta: true, pone: true },
    }
    const mult = () => 1 + Math.min(S.racha, 10) * 0.05
    const di = (k, o = {}) => { const a = HERO[k]; S.say = { t: typeof a === 'string' ? a : a[Math.floor(Math.random() * a.length)], at: S.now, until: S.now + 1500 }; S.humor = { m: o.m || 'happy', until: S.now + 1300 } }
    const flota = (t, x, y, col = '#fff', s = 20) => S.floats.push({ t, x, y, col, s, at: S.now })
    const chispas = (x, y, c, n = 10, v = 130) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, q = v * (0.4 + Math.random() * 0.6); S.parts.push({ x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q - 40, g: 320, r: 2 + Math.random() * 2, c: Array.isArray(c) ? c[i % c.length] : c, at: S.now, life: 500 + Math.random() * 300 }) } }
    const bien = (ok) => { if (ok) { S.racha++; S.mejor = Math.max(S.mejor, S.racha) } else S.racha = 0 }

    // ---------- jamón: de pantalla a la caja del jamón y al revés (en la última parte cojea) ----------
    const cojea = () => (S.fase === 2 ? Math.sin(S.now / 620) * 0.045 + Math.sin(S.now / 270) * 0.012 : 0)
    const aPant = (x, y) => { const a = cojea(), c = Math.cos(a), s = Math.sin(a), dx = x - PIVOT[0], dy = y - PIVOT[1]; return [hx + K * (PIVOT[0] + dx * c - dy * s), hy + K * (PIVOT[1] + dx * s + dy * c)] }
    const aCaja = (px, py) => { const a = -cojea(), c = Math.cos(a), s = Math.sin(a), dx = (px - hx) / K - PIVOT[0], dy = (py - hy) / K - PIVOT[1]; return [PIVOT[0] + dx * c - dy * s, PIVOT[1] + dx * s + dy * c] }
    const nuevaGuia = () => { S.guia = hazGuia(seed, S.n, Math.max(0, S.fase)); S.modo = 'corta'; S.corte = null }
    const mangoEn = () => aPant(X0 + MANGO[0], S.guia.y(X0) + MANGO[1])

    // ---------- platos ----------
    const nuevoPlato = () => {
      const f = Math.max(0, S.fase), m = MENU[f], k = m[S.nPlato % m.length]
      S.plato = { k, v: S.nPlato % 4, huecos: PLATOS[k].s.map(([x, y, a]) => ({ x, y, a, l: null })), giro: 0, entra: S.now, sale: 0, quien: gente[S.nPlato % gente.length], robos: 0, humor: 'crave' }
      S.nPlato++
    }
    const pos = (h) => { const a = S.plato.giro, c = Math.cos(a), s = Math.sin(a); return [pcx + U * (h.x * c - h.y * s), pcy + U * (h.x * s + h.y * c)] }
    const listo = () => S.plato && !S.plato.sale && S.now - S.plato.entra > 380
    const libre = (x, y) => { let b = null, d = 1e9; for (const h of S.plato.huecos) { if (h.l) continue; const [a, c] = pos(h), q = Math.hypot(a - x, c - y) / U; if (q < d) { d = q; b = h } } return b && { h: b, d } }
    const foto = (p) => lienzo(200, 204, 0.62 * dpr, (g) => { // el plato tal y como ha quedado, para la mesa del final
      g.translate(100, 100); g.drawImage(platos[p.v], -108, -108, 216, 220)
      for (const h of p.huecos) if (h.l) { g.save(); g.translate(h.l.x, h.l.y); g.rotate(h.l.a); g.drawImage(lonchas[h.l.tier][h.l.v], -30, -52, 60, 104); g.restore() }
    })
    const sirve = () => {
      const p = S.plato, ls = p.huecos.map((h) => h.l), media = ls.reduce((a, l) => a + (l.q + l.p) / 2, 0) / ls.length, pts = Math.round(nota(media) * 2.5)
      p.sale = S.now + 260; p.humor = media >= 60 ? 'happy' : 'idle'; S.score += pts; S.servidos.push({ foto: foto(p), media })
      flota(media >= 85 ? '¡DE CONCURSO!' : media >= 65 ? '¡Plato servido!' : 'Bueno… se come', pcx, pcy - 18, '#ffe066', 25); flota(`+${pts}`, pcx, pcy + 16, '#fff', 24)
      chispas(pcx, pcy, ['#ffe066', '#ff5a6e', '#7dffb0', '#7fd3ff'], 26, 230); sfx.star(); di('plato')
    }

    // ---------- cortar ----------
    const avanza = (px, py) => { // lleva la punta del cuchillo hasta donde dice el dedo y mide lo que se ha separado de la línea
      const c = S.corte; if (!c) return
      let [x, y] = aCaja(px + c.ox, py + c.oy); x -= MANGO[0]; y -= MANGO[1]
      x = Math.min(x, X1); y = clamp(y, eje(clamp(x, X0, X1)) - 48, eje(clamp(x, X0, X1)) + 48)
      if (x <= c.x) { c.y = y; return } // hacia atrás no corta
      const n = Math.max(1, Math.ceil((x - c.x) / 4)), x0 = c.x, y0 = c.y
      for (let i = 1; i <= n; i++) {
        const xx = x0 + (x - x0) * i / n, yy = y0 + (y - y0) * i / n, e = Math.abs(yy - S.guia.y(xx)); c.err += Math.max(0, e - 2.2) * (x - x0) / n; c.e = e
        c.tira.push([xx, yy, e]); c.x = xx; c.y = yy
        const h = S.guia.hueso
        if (h && Math.hypot(xx - h.x, yy - h.y) < h.r + 1) { const [a, b] = aPant(xx, yy); chispas(a, b, ['#fff', '#ffe9a8'], 14, 190); sfx.bad(); return acaba('hueso') }
      }
      if (c.x - c.ruido > 13) { c.ruido = c.x; synth.noise(0.07, 0.07, 5200, 1700) }
      if (c.x >= X1 - 0.5) acaba('ok')
    }
    const acaba = (como) => {
      const c = S.corte, dur = (S.now - c.at) / 1000, hecho = (c.x - X0) / (X1 - X0); S.corte = null
      if (hecho < 0.12) return
      let q = clamp(100 - (c.err / Math.max(20, c.x - X0)) * 7, 5, 100), prisa = false
      if (como === 'ok' && dur < 0.5) { q *= clamp(dur / 0.5, 0.35, 1); prisa = true }
      if (como === 'hueso') q = Math.min(q, 20); if (como === 'suelta') q = Math.min(q, 100 * hecho * 0.4)
      q = Math.round(q)
      const tier = q >= 86 ? 0 : q >= 62 ? 1 : q >= 34 ? 2 : 3; bien(q >= 72)
      const pts = Math.round(nota(q) * mult()); S.score += pts; S.cortes.push(q); if (!tier) S.transp++
      const [x, y] = aPant(170, 100)
      flota(['¡Transparente!', 'Fina', 'Un taco', como === 'hueso' ? '¡Hueso!' : prisa ? '¡Sin prisa!' : 'Se ha roto'][tier], x, y - 14, ['#7dffb0', '#fff', '#ffb35a', '#ff8a8a'][tier], tier ? 20 : 24); flota(`+${pts}`, x, y + 14, '#ffe066', 19)
      if (tier === 0) { sfx.good(); chispas(x, y, ['#7dffb0', '#fff'], 12) } else if (tier === 1) sfx.good(0); else sfx.flip()
      if (como === 'hueso') di('hueso', { m: 'oops' }); else if (prisa && tier) di('prisa', { m: 'oops' }); else if (tier === 0) { if (S.transp % 2) di('fina') } else if (tier === 2) di('gorda', { m: 'oops' }); else if (tier === 3) di('rota', { m: 'sad' })
      S.modo = 'pone'; S.mano = { v: S.n % 4, tier, q, at: S.now, x, y, x0: x, y0: y, a: 1.35, id: null }; S.n++; S.tutor.corta = false
    }
    // ---------- emplatar ----------
    const descanso = [pcx, zona + 6] // donde espera la loncha hasta que se coge
    const coloca = (x, y) => {
      if (!listo() || Math.hypot(x - pcx, y - pcy) > R * 1.02) return false
      const n = libre(x, y); if (!n) return false
      const p = Math.round(100 * (1 - clamp((n.d - 3) / 27, 0, 1))), a = S.plato.giro, dx = (x - pcx) / U, dy = (y - pcy) / U, m = S.mano
      n.h.l = { v: m.v, tier: m.tier, q: m.q, p, x: dx * Math.cos(-a) - dy * Math.sin(-a), y: dx * Math.sin(-a) + dy * Math.cos(-a), a: n.h.a, at: S.now }
      bien(p >= 70); const pts = Math.round(nota(p) * mult()); S.score += pts; S.puestas.push(p)
      flota(p >= 90 ? `¡Clavada! +${pts}` : p >= 60 ? `+${pts}` : p > 0 ? `Regular +${pts}` : 'Fuera de sitio', x, y - 20, p >= 90 ? '#7dffb0' : p >= 60 ? '#fff' : '#ffb35a', p >= 90 ? 20 : 17)
      synth.tone(p >= 90 ? 1568 : 1100, 0.14, 'sine', 0.09, p >= 90 ? 2093 : null); if (p >= 90) chispas(x, y, ['#7dffb0', '#fff'], 7, 90)
      S.mano = null; S.tutor.pone = false; nuevaGuia(); if (S.plato.huecos.every((h) => h.l)) sirve()
      return true
    }
    // ---------- quien viene a picar ----------
    const ladronEn = (L) => [L.lado < 0 ? 24 : W - 24, L.y]
    const manoLadron = (L) => { const [x, y] = ladronEn(L), [a, b] = pos(L.h), k = L.pega ? L.k0 * (1 - ease((S.now - L.pega) / 300)) : L.k; return [x + (a - x) * k, y + 16 + (b - y - 16) * k] }
    const vienen = () => {
      if (S.fase < 1 || S.t < S.proximo) return
      if (!S.ladron && listo()) {
        const con = S.plato.huecos.filter((h) => h.l); if (!con.length) return
        const q = makeRng(seed + 400 + S.nLadron++), otros = gente.filter((k) => k !== S.plato.quien), h = con[q.int(0, con.length - 1)], lado = pos(h)[0] < pcx ? -1 : 1
        S.ladron = { k: 0, quien: otros[(S.nLadron * 5) % otros.length], lado, y: pcy - R * (0.15 + q.next() * 0.5), h, at: S.now, dur: [0, 2700, 2300][S.fase] }
        S.proximo = S.t + [0, 7.5, 6][S.fase] + q.next() * 2.5; synth.tone(300, 0.12, 'triangle', 0.08, 420); synth.tone(420, 0.12, 'triangle', 0.08, 300, 0.13)
      }
    }
    const roba = (L) => { const h = L.h; L.lleva = h.l; h.l = null; L.fuera = S.now; L.k0 = 1; S.robadas++; S.plato.robos++; S.racha = 0; sfx.bad(); const [x, y] = pos(h); flota('¡Te la han quitado!', x, y - 16, '#ff8a8a', 18); di('robo', { m: 'angry' }) }
    const manotazo = (L) => { L.pega = S.now; L.k0 = L.k; S.manotazos++; const pts = 40; S.score += pts; const [x, y] = manoLadron(L); flota(`¡Zas! +${pts}`, x, y - 14, '#ffe066', 22); chispas(x, y, ['#ffe066', '#fff'], 12, 170); synth.noise(0.09, 0.5, 5000, 900); synth.tone(900, 0.07, 'square', 0.07, 300); try { navigator.vibrate?.(25) } catch {} if (Math.random() < 0.5) di('pega') }

    // ---------- dedos ----------
    const dedos = new Map()
    const xy = (e) => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top] }
    const down = (e) => {
      e.preventDefault(); const [x, y] = xy(e)
      if (S.fin) { if (S.now - S.fin > 900) S.saltar = true; return }
      if (S.pausa) return
      try { cv.setPointerCapture(e.pointerId) } catch {}
      const L = S.ladron
      if (L && !L.pega && !L.fuera) { const [a, b] = ladronEn(L), [c, d] = manoLadron(L); if (Math.hypot(x - a, y - b) < 42 || (L.k > 0.05 && Math.hypot(x - c, y - d) < 34)) return manotazo(L) }
      if (S.modo === 'corta' && !S.corte) {
        const [a, b] = mangoEn()
        if (Math.abs(x - a) < 74 && Math.abs(y - b) < 90) { S.corte = { id: e.pointerId, ox: a - x, oy: b - y, x: X0, y: S.guia.y(X0), at: S.now, err: 0, tira: [[X0, S.guia.y(X0), 0]], ruido: X0, e: 0 }; dedos.set(e.pointerId, [x, y]) }
      } else if (S.modo === 'pone' && S.mano.id == null) { S.mano.id = e.pointerId; S.mano.d0 = [x, y, performance.now()]; S.mano.movido = false; dedos.set(e.pointerId, [x, y]) }
    }
    const move = (e) => {
      if (!dedos.has(e.pointerId)) return
      e.preventDefault(); const p = xy(e)
      if (S.corte?.id === e.pointerId) { const l = e.getCoalescedEvents?.() || []; for (const q of l) { const [a, b] = xy(q); if (S.corte) avanza(a, b) } if (S.corte) avanza(...p) }
      if (S.mano?.id === e.pointerId && Math.hypot(p[0] - S.mano.d0[0], p[1] - S.mano.d0[1]) > 9) S.mano.movido = true
      dedos.set(e.pointerId, p)
    }
    const up = (e) => {
      const p = dedos.get(e.pointerId); if (!p) return; dedos.delete(e.pointerId)
      if (S.corte?.id === e.pointerId) acaba((S.corte.x - X0) / (X1 - X0) > 0.9 ? 'ok' : 'suelta')
      else if (S.mano?.id === e.pointerId) {
        const m = S.mano, toque = !m.movido && performance.now() - m.d0[2] < 350 // un toque la pone justo ahí; al arrastrar va por encima del dedo
        m.id = null; m.x0 = m.x; m.y0 = m.y; m.at = S.now
        if (e.type !== 'pointercancel') coloca(p[0], p[1] - (toque ? 0 : 46))
      }
    }
    cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', move); cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up)

    // ---------- partes ----------
    const timers = []
    const cambia = (f) => {
      S.fase = f; S.corte = null; if (S.mano) S.mano.id = null; dedos.clear(); S.ladron = null; S.proximo = S.t + 4; if (S.modo === 'corta') nuevaGuia()
      if (!S.plato || f > 0) { // el plato a medias se queda en la mesa y se empieza otro con la carta nueva
        if (S.plato && !S.plato.sale && S.plato.huecos.some((h) => h.l)) S.servidos.push({ foto: foto(S.plato), medias: true })
        S.nPlato = f * 10; nuevoPlato()
      }
      S.pausa = 2300; setBanner({ i: f, tag: `PARTE ${f + 1} DE 3`, ...FASES[f] }); sfx.level(); parteRef.current?.(f); timers.push(setTimeout(() => setBanner(null), 2300))
    }
    const termina = () => {
      S.t = TIME; S.corte = null; S.mano = null; S.ladron = null; if (S.plato && !S.plato.sale && S.plato.huecos.some((h) => h.l)) S.servidos.push({ foto: foto(S.plato), medias: true })
      S.fin = S.now; dedos.clear(); sfx.star(); di('fin'); S.say.until = S.now + 4200
    }
    const resumen = () => {
      if (S.hecho) return; S.hecho = true
      const med = (a) => (a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : 0), c = med(S.cortes), p = med(S.puestas), m = (c + p) / 2, total = Math.round(S.score)
      const buenos = S.servidos.filter((x) => !x.medias).length
      setEnd({ total, title: m >= 85 ? '🏆 Corte de concurso' : m >= 70 ? '🔪 Buena mano' : m >= 50 ? '🍽️ Para casa, vale' : '🪵 Tacos para picar', rows: [['Lonchas (transparentes)', `${S.cortes.length} (${S.transp})`], ['Corte · Emplatado', `${c} % · ${p} %`], ['Platos servidos', buenos], ['Manotazos / robadas', `${S.manotazos} / ${S.robadas}`], ['Mejor racha 🔥', S.mejor]] })
    }

    const update = (dt) => {
      S.now += dt * 1000
      for (const p of S.parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt } S.parts = S.parts.filter((p) => S.now - p.at < p.life); S.floats = S.floats.filter((f) => S.now - f.at < 1100)
      if (S.fin) {
        if (Math.random() < 0.3) S.parts.push({ x: Math.random() * W, y: -8, vx: (Math.random() - 0.5) * 40, vy: 60, g: 60, r: 3.4, c: ['#ffe066', '#ff5a6e', '#7dffb0', '#7fd3ff'][Math.floor(Math.random() * 4)], at: S.now, life: 3200 })
        if (S.saltar || S.now - S.fin > 5200) resumen(); return
      }
      if (S.pausa) { S.pausa = Math.max(0, S.pausa - dt * 1000); return }
      S.t += dt; if (S.t >= TIME) return termina()
      const f = Math.floor(S.t / FASE); if (f !== S.fase) return cambia(f)
      if (S.fase === 2 && listo()) S.plato.giro += dt * 0.34
      if (S.plato.sale && S.now - S.plato.sale > 380) nuevoPlato()
      if (S.corte) avanza(...dedos.get(S.corte.id)) // aunque el dedo esté quieto, el jamón puede moverse
      const m = S.mano
      if (m) {
        let tx, ty, ta = 1.35
        if (m.id != null) { const [x, y] = dedos.get(m.id), sube = m.movido || performance.now() - m.d0[2] > 350 ? 46 : 0; tx = x; ty = y - sube; if (listo()) { const n = libre(tx, ty); if (n && Math.hypot(tx - pcx, ty - pcy) < R * 1.1) { ta = n.h.a + S.plato.giro; m.n = n } else m.n = null } const k = 1 - Math.exp(-dt * 34); m.x += (tx - m.x) * k; m.y += (ty - m.y) * k } else { m.n = null; const k = ease((S.now - m.at) / 280); m.x = m.x0 + (descanso[0] - m.x0) * k; m.y = m.y0 + (descanso[1] - m.y0) * k - Math.sin(k * Math.PI) * 22 }
        let d = (ta - m.a) % Math.PI; if (d > Math.PI / 2) d -= Math.PI; if (d < -Math.PI / 2) d += Math.PI; m.a += d * (1 - Math.exp(-dt * 16))
      }
      vienen(); const L = S.ladron
      if (L) {
        if (L.fuera || L.pega) { if (S.now - (L.fuera || L.pega) > 620) S.ladron = null } else if (!listo() || !L.h.l) { L.pega = S.now; L.k0 = L.k; L.calla = true } else { const q = (S.now - L.at) / L.dur; L.k = clamp((q - 0.3) / 0.7, 0, 1) ** 1.4; if (q >= 1) roba(L) }
      }
    }

    // ---------- dibujar ----------
    const trazo = (g, pts) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))) }
    const dibujaPlato = () => {
      const p = S.plato, q = p.sale && S.now > p.sale ? ease((S.now - p.sale) / 380) * W : -(1 - ease((S.now - p.entra) / 380)) * W
      ctx.save(); ctx.translate(q, 0)
      ctx.save(); ctx.translate(pcx, pcy); ctx.rotate(p.giro); ctx.scale(U, U); ctx.drawImage(platos[p.v], -108, -108, 216, 220)
      const elegido = S.mano?.n?.h
      for (const h of p.huecos) if (!h.l) {
        const on = h === elegido, late = S.modo === 'pone' ? 0.55 + 0.25 * Math.sin(S.now / 170) : 0.38
        ctx.save(); ctx.translate(h.x, h.y); ctx.rotate(h.a); ctx.beginPath(); ctx.ellipse(0, 0, 20, 42, 0, 0, 6.2832); ctx.fillStyle = on ? 'rgba(80,220,140,.4)' : 'rgba(168,31,48,.1)'; ctx.fill(); ctx.setLineDash([6, 5]); ctx.lineWidth = on ? 3.4 : 2; ctx.strokeStyle = on ? '#14994a' : `rgba(150,30,45,${late})`; ctx.stroke(); ctx.restore()
      }
      ctx.restore()
      for (const h of p.huecos) if (h.l) { const [x, y] = pos(h.l), k = clamp((S.now - h.l.at) / 160, 0, 1); lon(ctx, h.l, x, y, h.l.a + p.giro, 1.16 - 0.16 * k) }
      ctx.restore()
      // quién lo ha pedido
      const cx = 30, cy = H - 40, sale = p.sale ? 0 : 1
      caras.face(ctx, p.quien, cx, cy + (p.humor === 'happy' ? -Math.abs(Math.sin(S.now / 120)) * 5 : 0), 23, { mood: p.humor, ring: '#ffe066' })
      ctx.font = '800 11px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(40,14,4,.85)'; const nom = NOMBRE[p.quien] || PUBLI(p.quien); ctx.strokeText(nom, cx + 4, H - 9); ctx.fillStyle = '#fff'; ctx.fillText(nom, cx + 4, H - 9)
      if (sale && S.now - p.entra < 1900) bubble(ctx, cx + 40, cy - 30, PLATOS[p.k].name, W, Math.min(1, (S.now - p.entra) / 200, (1900 - S.now + p.entra) / 250))
    }
    const dibujaLadron = (L) => {
      const [x, y] = ladronEn(L), sal = L.fuera || L.pega, e = sal ? 1 - ease((S.now - sal) / 600) : ease((S.now - L.at) / 260), fx = x + L.lado * (1 - e) * 70
      const [mx, my] = L.fuera ? [x + (pos(L.h)[0] - x) * (1 - ease((S.now - L.fuera) / 420)), y + 16 + (pos(L.h)[1] - y - 16) * (1 - ease((S.now - L.fuera) / 420))] : manoLadron(L)
      const color = CAMISA[L.quien]
      if (L.k > 0.02 || L.fuera) {
        ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(50,20,10,.8)'; ctx.lineWidth = 19; ctx.beginPath(); ctx.moveTo(fx + L.lado * 26, y + 26); ctx.quadraticCurveTo((fx + mx) / 2, y + 34, mx, my); ctx.stroke()
        ctx.strokeStyle = color; ctx.lineWidth = 15; ctx.stroke()
        if (L.lleva) lon(ctx, L.lleva, mx, my, 0.6)
        ctx.fillStyle = '#f6cfac'; ctx.strokeStyle = '#8a5a3a'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(mx, my, 10.5, 0, 6.2832); ctx.fill(); ctx.stroke()
        const a = Math.atan2(my - y - 16, mx - x); ctx.strokeStyle = '#f6cfac'; ctx.lineWidth = 5; for (const k of [-0.5, 0, 0.5]) { ctx.beginPath(); ctx.moveTo(mx + Math.cos(a + k) * 7, my + Math.sin(a + k) * 7); ctx.lineTo(mx + Math.cos(a + k) * 15, my + Math.sin(a + k) * 15); ctx.stroke() }
      }
      if (!sal) { const q = (S.now - L.at) / L.dur; ctx.strokeStyle = q > 0.6 ? '#ff4040' : '#ffe066'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(fx, y, 30, -1.57, -1.57 + 6.283 * (1 - q)); ctx.stroke() }
      caras.face(ctx, L.quien, fx, y, 25, { mood: L.pega && !L.calla ? 'sad' : L.fuera ? 'happy' : 'crave', ring: '#ff5a5a' })
      if (!sal || L.pega && !L.calla) bubble(ctx, x, y - 34, L.pega ? '¡Ay!' : HAMBRE[L.quien], W, Math.min(1, e * 1.4))
    }
    const dibujaFin = () => {
      const k = (S.now - S.fin) / 1000, todos = ['paula', ...PUBLICO].filter((q) => q !== heroKey)
      ctx.fillStyle = 'rgba(30,8,6,.35)'; ctx.fillRect(0, 0, W, zona)
      const fr = Math.min(26, W / 17), top = 78
      todos.forEach((q, i) => { const fila = i < 7 ? 0 : 1, n = fila ? todos.length - 7 : 7, j = fila ? i - 7 : i, e = ease((k - 0.05 * i) / 0.4); caras.face(ctx, q, W / 2 + (j - (n - 1) / 2) * (W - 24) / 7, top + fila * (fr * 2 + 14) + (1 - e) * 60 - Math.abs(Math.sin(k * 5 + i * 1.7)) * 7, fr * Math.max(0.05, e), { mood: 'happy', at: fr }) })
      const hyy = Math.min(zona - 20, top + fr * 6 + 26), hr = Math.min(46, zona * 0.17); caras.face(ctx, heroKey, W / 2, hyy - Math.abs(Math.sin(k * 4)) * 5, hr, { mood: 'happy', ring: '#ffe066' })
      const ps = S.servidos.slice(-9), cols = ps.length > 4 ? 3 : 2, filas = Math.max(1, Math.ceil(ps.length / cols)), y0 = hyy + hr + 12, alto = H - y0 - 10, d = Math.min((W - 20) / cols, alto / filas) * 0.94
      ps.forEach((q, i) => { const e = ease((k - 0.5 - i * 0.12) / 0.35); if (e <= 0) return; const f = Math.floor(i / cols), n = Math.min(cols, ps.length - f * cols), x = W / 2 + ((i % cols) - (n - 1) / 2) * d * 1.05, y = y0 + (f + 0.5) * (alto / filas), z = d * (1.5 - 0.5 * e); ctx.globalAlpha = e; ctx.drawImage(q.foto, x - z / 2, y - z / 2, z, z * 1.02); ctx.globalAlpha = 1 })
      if (S.say && S.now < S.say.until) bubble(ctx, W / 2, hyy - hr - 6, S.say.t, W, Math.min(1, k * 3))
    }
    const draw = () => {
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(fondo, 0, 0); ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      if (S.fin) dibujaFin()
      else {
        // quien corta, detrás del jamón
        const humor = S.humor && S.now < S.humor.until ? S.humor.m : S.corte ? 'idle' : 'happy'
        if (!cabe) caras.face(ctx, heroKey, hX, hY + 27, 25, { mood: humor, ring: '#ffe066' })
        const im = cabe && (caras.sheet(bustos[humor], hs, hs) || caras.sheet(bustos.happy, hs, hs)); if (im) ctx.drawImage(im, hX - hs / 2, hY - Math.abs(Math.sin(S.now / 420)) * 2, hs, hs)
        // jamón, corte y cuchillo, todo con la misma inclinación
        const g = S.guia, c = S.corte, mango = c ? [c.x, c.y] : [X0, g.y(X0)], corta = S.modo === 'corta'
        ctx.save(); ctx.translate(hx, hy); ctx.scale(K, K); ctx.translate(...PIVOT); ctx.rotate(cojea()); ctx.translate(-PIVOT[0], -PIVOT[1])
        ctx.drawImage(jamones[S.n % 3], 0, 0, BOX.w, BOX.h)
        if (corta) {
          if (g.hueso) pintaHueso(ctx, g.hueso.x, g.hueso.y, g.hueso.r)
          ctx.lineCap = 'round'; ctx.lineJoin = 'round'
          trazo(ctx, g.pts); ctx.strokeStyle = 'rgba(255,255,255,.2)'; ctx.lineWidth = 13; ctx.stroke()
          ctx.setLineDash([7, 7]); ctx.strokeStyle = 'rgba(70,4,12,.75)'; ctx.lineWidth = 5; ctx.stroke(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.6; ctx.stroke(); ctx.setLineDash([])
          const [ex, ey] = g.pts.at(-1); ctx.fillStyle = '#ffe066'; ctx.beginPath(); ctx.arc(ex, ey, 5.5, 0, 6.2832); ctx.fill(); ctx.strokeStyle = '#7a4a08'; ctx.lineWidth = 1.5; ctx.stroke()
          if (c && c.tira.length > 1) { // la loncha se va levantando detrás del cuchillo
            const T = c.tira, n = T.length, sube = (x) => Math.min(10, (c.x - x) * 0.1), ancho = (i) => Math.min(1, 0.35 + i * 0.09)
            const banda = (a, z, m) => { ctx.beginPath(); for (let i = a; i <= z; i++) ctx.lineTo(T[i][0], T[i][1] - sube(T[i][0]) - m * ancho(i)); for (let i = z; i >= a; i--) ctx.lineTo(T[i][0], T[i][1] - sube(T[i][0]) + m * ancho(i)); ctx.closePath() }
            ctx.fillStyle = 'rgba(50,4,10,.4)'; ctx.save(); ctx.translate(-1, 5); banda(0, n - 1, 17); ctx.fill(); ctx.restore()
            banda(0, n - 1, 17); ctx.fillStyle = '#ffeed6'; ctx.fill()
            for (let i = 1; i < n; i++) { const e = T[i][2]; banda(i - 1, i, 13); ctx.fillStyle = ctx.strokeStyle = e < 5 ? '#f08a84' : e < 11 ? '#d9484e' : e < 18 ? '#a82330' : '#6e1420'; ctx.lineWidth = 0.8; ctx.fill(); ctx.stroke() }
          }
        }
        ctx.save(); ctx.globalAlpha = corta ? 1 : 0.35; const vib = c ? Math.sin(S.now / 26) * 1.2 : 0; ctx.translate(mango[0], mango[1] + vib); ctx.drawImage(cuchillo, -20, -44, 40, 170); ctx.restore()
        if (corta && !c && !S.pausa) { const q = 0.5 + 0.5 * Math.sin(S.now / 200); ctx.strokeStyle = `rgba(255,224,102,${0.45 + 0.45 * q})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(X0 + MANGO[0], mango[1] + MANGO[1], 17 + q * 5, 0, 6.2832); ctx.stroke() }
        if (c) { ctx.fillStyle = c.e < 5 ? '#7dffb0' : c.e < 11 ? '#ffe066' : '#ff5a5a'; ctx.beginPath(); ctx.arc(c.x, c.y, 4.2, 0, 6.2832); ctx.fill(); ctx.strokeStyle = '#2a0a10'; ctx.lineWidth = 1.4; ctx.stroke() }
        ctx.restore()
        dibujaPlato()
        if (S.ladron) dibujaLadron(S.ladron)
        // ayuda de la primera vez
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
        if (S.tutor.corta && corta && !c && !S.pausa) { const u = (S.now / 1500) % 1.25, x = X0 + (X1 - X0) * Math.min(1, u), [a, b] = aPant(x + MANGO[0], g.y(x) + MANGO[1]); ctx.font = '32px system-ui'; ctx.fillStyle = '#fff'; ctx.globalAlpha = u > 1 ? (1.25 - u) * 4 : 1; ctx.fillText('👆', a + 4, b + 14); ctx.globalAlpha = 1 }
        const m = S.mano
        if (m) {
          if (m.id == null) { const q = 0.5 + 0.5 * Math.sin(S.now / 180); ctx.strokeStyle = `rgba(255,224,102,${0.4 + 0.5 * q})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(m.x, m.y, 50 * U + q * 4, 28 * U + q * 4, 0, 0, 6.2832); ctx.stroke() }
          ctx.fillStyle = 'rgba(40,10,4,.25)'; ctx.beginPath(); ctx.ellipse(m.x + 4, m.y + 12, 34 * U, 16 * U, m.a + 1.57, 0, 6.2832); ctx.fill()
          lon(ctx, m, m.x, m.y, m.a, 1.08)
          if (S.tutor.pone && m.id == null) bubble(ctx, m.x, m.y - 24, 'Arrástrala a un hueco del plato', W, 1)
        }
        if (S.say && S.now < S.say.until) bubble(ctx, hX + hs * 0.36 + (cabe ? 0 : 96), Math.max(hY + 12, 82), S.say.t, W, Math.min(1, (S.say.until - S.now) / 250, (S.now - S.say.at) / 120))
      }
      if (S.pausa) { ctx.fillStyle = `rgba(24,6,8,${0.62 * Math.min(1, S.pausa / 250)})`; ctx.fillRect(0, 0, W, H) } // para que se lea el cartel de la parte
      for (const p of S.parts) { const a = 1 - (S.now - p.at) / p.life; ctx.globalAlpha = clamp(a * 1.6, 0, 1); ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.2832); ctx.fill() }
      ctx.globalAlpha = 1; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'
      for (const f of S.floats) { const a = (S.now - f.at) / 1100; ctx.globalAlpha = Math.min(1, (1 - a) * 2.2); ctx.font = `900 ${f.s * (a < 0.12 ? 0.7 + a * 3.4 : 1.1)}px system-ui`; const w = ctx.measureText(f.t).width / 2 + 8, x = clamp(f.x, w, W - w); ctx.lineWidth = 4.5; ctx.strokeStyle = 'rgba(45,10,14,.88)'; ctx.strokeText(f.t, x, f.y - a * 30); ctx.fillStyle = f.col; ctx.fillText(f.t, x, f.y - a * 30) }
      ctx.globalAlpha = 1
    }
    let raf, last = performance.now(), prev = ''
    cambia(desde)
    if (new URLSearchParams(location.search).get('bot')) window.__jm = { S, aPant, mangoEn, pos, libre, manoLadron, ladronEn, X0, X1, MANGO, get listo() { return !!listo() } } // pruebas automáticas
    const loop = (n) => {
      const dt = Math.min(0.1, Math.max(0, (n - last) / 1000)); last = n
      update(dt); draw()
      const h = { left: Math.max(0, TIME - S.t), score: S.score, mult: mult() }, key = [Math.ceil(h.left * 2), h.score, h.mult, !!S.fin].join()
      if (key !== prev) { prev = key; setHud({ ...h, fin: !!S.fin }) }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => { cancelAnimationFrame(raf); timers.forEach(clearTimeout); cv.removeEventListener('pointerdown', down); cv.removeEventListener('pointermove', move); cv.removeEventListener('pointerup', up); cv.removeEventListener('pointercancel', up) }
  }, [started])

  if (!started) return (
    <Ready title={theme.gameName || HERO.titulo} icon="🍖" music="tablao" cover={{ ...portada(heroKey), by: HERO.juego }} onGo={() => setStarted(true)}>
      <p>{theme.intro || HERO.intro}</p>
      <p><b>🔪 Corta:</b> coge el cuchillo por el mango y <b>sigue la línea</b>. Cuanto más cerca, más fina la loncha: las mejores salen <b>transparentes</b>. Con prisas, se rompen.</p>
      <p><b>🍽️ Coloca:</b> arrastra cada loncha a <b>un hueco del plato</b>. Cuanto más centrada, más puntos, y cada plato completo lleva propina.</p>
      <p><b>✋ Vigila:</b> rodea el <b>hueso</b> y da un toque a quien venga a <b>picar del plato</b>. Las rachas suben los puntos hasta ×1,5.</p>
    </Ready>
  )
  return (
    <div className="bb-wrap jm-wrap">
      <div className="pz-hud"><HUD left={hud.fin ? null : hud.left} total={TIME} score={hud.score} extra={<span className="pill">{hud.mult > 1 ? '🔥' : '🔪'} ×{hud.mult.toFixed(2).replace(/0$/, '').replace('.', ',')}</span>} /></div>
      <canvas ref={cvRef} className="bb-canvas" />
      {banner && !end && <div className="phase-banner" key={banner.i}><small>{banner.tag}</small>{banner.name}<span>{banner.desc}</span></div>}
      {end && <Summary title={end.title} rows={end.rows} total={end.total} onDone={() => onFinish(end.total)} />}
    </div>
  )
}
const PUBLI = (k) => k[0].toUpperCase() + k.slice(1)
const CAMISA = { antonio: '#d6283b', pablo: '#7a8a9a', michel: '#8a3b3b', mario: '#4f6b34', alvarito: '#6b1f5a', miguel: '#2f6fb0', esther: '#20366e', claudia: '#ff8fb5', mabel: '#e63946', cristina: '#ffb3c7', andrea: '#35b0a3', carmen: '#f4a259', camille: '#3a5a9a' }
