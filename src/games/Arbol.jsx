import { useEffect, useRef, useState } from 'react'
import { makeRng } from './rng'
import { Ready, HUD, Scene, Summary, Burst } from './common'
import { sfx } from './sfx'
import { bustSrc } from './paulaArt'
import { junkSrc, ornSrc, roomSrc, starSrc, treeSrc } from './arbolArt'

// Decorar el árbol con las chicas del Team Piñita (en el grupo decoran ellas; tú eres "el ayudante").
// 150 s en 4 tramos:
//  1) Las bolas (0-50 s): cada chica marca un hueco en el árbol con el adorno que quiere (color y forma).
//     Arrastra (o toca y toca) el adorno de la caja al hueco. Bien +100 (+50 si eres rápido) × racha.
//     Adorno equivocado -40; si el hueco caduca, -30 y bronca.
//  2) Las luces (50-100 s): toca las bombillas en orden 1, 2, 3… para colgar la guirnalda (+20 cada una,
//     +150 al cerrarla y +10 por segundo sobrante). Fuera de orden -30. Si se acaba el tiempo, -50.
//  3) Los chicos "ayudan" (100-136 s): cuelgan chorradas (cirios, disquetes, calcetines…). Quítalas (+80)
//     antes de que tiren una bola. Si cae una bola, tócala al vuelo (+60) o se rompe (-50). Siguen los huecos.
//  4) La estrella (136-150 s): la estrella se balancea; suéltala en la punta. Hasta +500.
//  Al final, +15 por cada adorno que siga en el árbol.
const TIME = 150
const STAR_AT = 136000
const PHASES = [
  { at: 0, tag: 'FASE 1/3', name: 'Las bolas', desc: 'Cuelga lo que te piden las chicas' },
  { at: 50000, tag: 'FASE 2/3', name: 'Las luces', desc: 'Toca las bombillas en orden: 1, 2, 3…' },
  { at: 100000, tag: 'FASE 3/3', name: 'Los chicos "ayudan"', desc: '¡Quita sus chorradas del árbol!' },
  { at: STAR_AT, tag: 'FINAL', name: 'La estrella', desc: 'Suéltala justo en la punta' },
]
const phaseAt = (t) => (t < 50000 ? 0 : t < 100000 ? 1 : t < STAR_AT ? 2 : 3)

const COLORS = {
  roja: '#e63946', dorada: '#f4c430', azul: '#3a86ff', plateada: '#cfd8e3', rosa: '#ff70a6', morada: '#9b5de5',
}
const KINDS = { bola: 'bola', campana: 'campana', baston: 'bastón', copo: 'copo' }
const KIND_LIST = Object.keys(KINDS)
const COLOR_LIST = Object.keys(COLORS)
const fem = { bola: true, campana: true, baston: false, copo: false }
const adj = (k, c) => (fem[k] ? c : c.replace(/a$/, 'o'))
const ornName = (o) => `${fem[o.k] ? 'una' : 'un'} ${KINDS[o.k]} ${adj(o.k, o.c).toUpperCase()}`
const same = (a, b) => a.k === b.k && a.c === b.c

// Las chicas (sin fotos: chibis dibujados por rasgos). hair/style editables desde theme.girls si hace falta.
const GIRLS = [
  { k: 'mabel', name: 'Mabel', hair: '#5a3420', style: 'long', acc: 'mickey',
    ok: ['¡Eso es! Te receto más purpurina ✨', '¡Qué bonito! Ni en Disney 🏰', '¡Así me gusta, ayudante!'],
    bad: ['Uy no, eso no es lo que te he recetado 💊', 'Te voy a dar un colirio para la vista 👀', '¡Esa no, cariño!'] },
  { k: 'cristina', name: 'Cristina', hair: '#7a4a28', style: 'bun', acc: 'bow',
    ok: ['¡Con mimo, como a un recién nacido! 👶', 'Perfecto, un parto sin epidural', '¡Muy bien! Respira y sigue'],
    bad: ['¡Empuja menos y mira más! 😤', 'Así no se coge, que se te cae', 'Ay, que me lo rompes'] },
  { k: 'paula', name: 'Paula', hair: '#2a1710', style: 'wavy', acc: '',
    ok: ['Good job! 👏', 'Excellent! Gold star for you ⭐', 'Very nice, darling!'],
    bad: ['No, no, NO! Wrong! ❌', 'Pay attention, please!', 'Eso en Vélez no pasa 🙄'] },
  { k: 'andrea', name: 'Andrea', hair: '#2e1d14', style: 'pony', acc: 'cap',
    ok: ['Constantes estables. Sigue 💉', 'Bien, no hará falta sedarte', 'Tranquilito y sin sustos, así'],
    bad: ['Como sigas así, te duermo 😴', 'Eso duele más que una vía', 'Te estoy viendo desde Barcelona, ¿eh?'] },
  { k: 'carmen', name: 'Carmen', hair: '#1f140e', style: 'long', acc: 'flower',
    ok: ['¡Con arte, como en Ayamonte! 💃', '¡Olé ahí!', 'Eso Alvarito no lo hace ni en Feria'],
    bad: ['¡Pero qué mal, quillo!', '¿Eso te han enseñado en Sevilla?', 'Ay, que me da algo'] },
  { k: 'camille', name: 'Camille', hair: '#a8743a', style: 'bob', acc: 'beret',
    ok: ['Oh là là, c\'est magnifique! 🇫🇷', 'Très bien, mon ami!', 'Parfait! Como en París'],
    bad: ['Mais non! ¿Qué haces? 🙄', 'Sacrebleu!', 'Michel lo hace mejor… ¡y mira que es difícil!'] },
  { k: 'esther', name: 'Esther', hair: '#c99a5b', style: 'bun', acc: 'flight',
    ok: ['Gracias por volar con Team Piñita ✈️', 'Despegue perfecto 🛫', 'Aterrizaje de diez'],
    bad: ['Señor, ese adorno no está permitido en cabina', 'Turbulencias… 😬', 'Vuelva a su asiento, por favor'] },
  { k: 'claudia', name: 'Claudia', hair: '#6b3d22', style: 'long', acc: 'laugh',
    ok: ['¡Jajaja, qué bien! 😂', '¡Me lo apunto para el temario!', 'Ni en la Junta lo hacen tan bien'],
    bad: ['Jajajaja ¿pero qué haces? 🤣', 'No puedo más, ¡quita eso!', 'Tema 1 del examen: cómo NO decorar'] },
]
// Lo que cuelgan los chicos "para ayudar"
const BOYS = [
  { name: 'Alvarito', k: 'alvarito', j: 'cirio', what: 'un cirio de Semana Santa' },
  { name: 'Pablo', k: 'pablo', j: 'cigarro', what: 'su cigarro' },
  { name: 'Antonio', k: 'antonio', j: 'extintor', what: 'un extintor "por si acaso"' },
  { name: 'Mario', k: 'mario', j: 'medalla', what: 'una medalla del ejército' },
  { name: 'Michel', k: 'michel', j: 'pergamino', what: 'un pergamino de historia' },
  { name: 'Miguel', k: 'miguel', j: 'disquete', what: 'un disquete' },
  { name: 'Alvarito', k: 'alvarito', j: 'noria', what: 'la noria de la Feria' },
  { name: 'Pablo', k: 'pablo', j: 'test', what: 'un test psicotécnico' },
  { name: 'Antonio', k: 'antonio', j: 'calcetin', what: 'un calcetín sudado' },
  { name: 'Mario', k: 'mario', j: 'casco', what: 'su casco' },
  { name: 'Michel', k: 'michel', j: 'bigote', what: 'un bigote postizo' },
  { name: 'Miguel', k: 'miguel', j: 'raton', what: 'un ratón del ordenador' },
]

// Árbol en un lienzo de 100 × 120
const TIERS = [{ top: 10, bot: 44, half: 25 }, { top: 30, bot: 72, half: 35 }, { top: 54, bot: 100, half: 46 }]
const inTree = (x, y, pad = 4) => TIERS.some(t => y >= t.top + 7 && y <= t.bot - 3 && Math.abs(x - 50) <= (y - t.top) / (t.bot - t.top) * t.half - pad)
const BOX_W = 100, BOX_H = 120
const px = (x) => `${(x / BOX_W) * 100}%`
const py = (y) => `${(y / BOX_H) * 100}%`

function freeSpot(r, taken, minD = 11, busy = [], busyD = 16) {
  for (let i = 0; i < 80; i++) {
    const y = 20 + r.next() * 76, x = 8 + r.next() * 84
    if (inTree(x, y) && taken.every(p => Math.hypot(p.x - x, p.y - y) >= minD) && busy.every(p => Math.hypot(p.x - x, p.y - y) >= busyD)) return { x, y }
  }
  return null
}

// ---------- dibujos ----------
const Orn = ({ k, c, size, ghost }) => <img src={ornSrc(k, c)} width={size} height={size} alt="" draggable={false} className={`dt-orn ${ghost ? 'ghost' : ''}`} />
const MOOD = { ok: 'happy', bad: 'angry', ask: 'idle', calm: 'idle' }
const Chica = ({ g, mood = 'ok', size = 52 }) => <img src={bustSrc(g.k, MOOD[mood] || mood)} width={size} height={size} alt="" draggable={false} className="dt-chica" />
// luces del encendido final: se reparten por el árbol y suben de abajo arriba
const FAIRY = (() => {
  const r = makeRng(5), out = []
  for (let k = 0; k < 900 && out.length < 54; k++) { const x = 6 + r.next() * 88, y = 18 + r.next() * 82; if (inTree(x, y, 2) && out.every(p => Math.hypot(p.x - x, p.y - y) > 7)) out.push({ x, y, c: ['#ffe066', '#ff7a8a', '#7fd8ff', '#9dff9a', '#ffb0e6'][out.length % 5] }) }
  return out
})()

// ---------- el juego ----------
export default function Arbol({ seed, theme, onFinish }) {
  const girls = theme.girls?.length ? GIRLS.filter(g => theme.girls.includes(g.k) || theme.girls.includes(g.name)) : GIRLS
  const G = girls.length ? girls : GIRLS
  const boys = BOYS
  const [started, setStarted] = useState(false)
  const [, setTick] = useState(0)
  const [banner, setBanner] = useState(null)
  const [end, setEnd] = useState(null)
  const treeRef = useRef(null)
  const S = useRef(null)
  if (!S.current) {
    S.current = {
      r: makeRng(seed), now: 0, score: 0, done: false, id: 1, combo: 0,
      placed: [], slots: [], tray: [], sel: null, drag: null, fx: [],
      garland: null, lit: [], boys: [], falling: [], star: null,
      nextSlot: 1500, nextGarland: 51500, nextBoy: 102000,
      say: null, nextIdle: 6000, gi: 0,
      st: { ok: 0, bad: 0, miss: 0, bulbs: 0, gar: 0, boys: 0, saved: 0, broken: 0, star: 0 },
    }
  }
  const s = S.current

  const fx = (x, y, text, color = '#ffe066') => s.fx.push({ id: s.id++, x, y, text, color, at: s.now })
  const add = (pts, x, y, text) => {
    s.score = Math.max(0, s.score + pts)
    fx(x, y, text ?? (pts > 0 ? `+${pts}` : `${pts}`), pts >= 0 ? '#ffe066' : '#ff6b6b')
  }
  const say = (g, text, mood = 'ok', force = true) => {
    if (!force && s.say && s.now - s.say.at < 1800) return
    s.say = { g, text, mood, at: s.now, id: s.id++ }
    s.nextIdle = s.now + 7000
  }
  const sayLine = (g, mood) => say(g, s.r.pick(mood === 'bad' ? g.bad : g.ok), mood)

  // la caja siempre trae lo que piden los huecos activos
  function fillTray() {
    const p = phaseAt(s.now)
    const kinds = p === 0 && s.now < 18000 ? ['bola'] : s.now < 32000 ? ['bola', 'campana'] : KIND_LIST
    while (s.tray.length < 5) s.tray.push({ id: s.id++, k: s.r.pick(kinds), c: s.r.pick(COLOR_LIST) })
    for (const sl of s.slots) {
      if (s.tray.some(t => same(t, sl))) continue
      const free = s.tray.map((t, i) => i).filter(i => !s.slots.some(q => same(q, s.tray[i])) && s.tray[i] !== s.sel)
      const i = free.length ? s.r.pick(free) : s.r.int(0, 4)
      s.tray[i] = { id: s.id++, k: sl.k, c: sl.c }
    }
  }

  function spawnSlot() {
    const p = s.r.next()
    const spot = freeSpot(s.r, s.placed, 11, [...s.slots, ...s.boys])
    if (!spot) return
    const kinds = s.now < 18000 ? ['bola'] : s.now < 32000 ? ['bola', 'campana'] : KIND_LIST
    const g = G[s.gi++ % G.length]
    const ttl = s.now < 50000 ? 7500 - s.now / 18 : 6500
    const sl = { id: s.id++, ...spot, k: s.r.pick(kinds), c: s.r.pick(COLOR_LIST), g, born: s.now, ttl }
    s.slots.push(sl)
    if (p < 0.55) say(g, `¿Me pones aquí ${ornName(sl)}?`, 'ask', false)
    fillTray()
  }

  function newGarland() {
    const n = Math.min(9, 5 + s.st.gar)
    const pts = []
    const zig = s.st.gar < 2
    for (let i = 0; i < n; i++) {
      let p = null
      for (let k = 0; k < 40 && !p; k++) {
        const y = zig ? 22 + (i / (n - 1)) * 72 + (s.r.next() - .5) * 6 : 20 + s.r.next() * 76
        const t = TIERS.find(t => y >= t.top + 7 && y <= t.bot - 3) || TIERS[2]
        const half = (y - t.top) / (t.bot - t.top) * t.half - 6
        const x = zig ? 50 + (i % 2 ? 1 : -1) * half * (0.5 + s.r.next() * 0.5) : 50 + (s.r.next() * 2 - 1) * half
        if (inTree(x, y) && pts.every(q => Math.hypot(q.x - x, q.y - y) > 10)) p = { x, y }
      }
      if (p) pts.push(p)
    }
    // (nada de sort con azar: cada navegador ordena distinto y saldrían tableros diferentes)
    s.garland = { id: s.id++, pts: zig ? pts : s.r.shuffle(pts), next: 0, born: s.now, ttl: 4500 + pts.length * 900, hue: s.r.pick(['#ffe066', '#ff9ecb', '#8fe3ff', '#b9ff9e']) }
  }

  function spawnBoy() {
    const spot = freeSpot(s.r, [], 0, [...s.slots, ...s.boys], 16)
    if (!spot) return
    const b = s.r.pick(boys)
    const ttl = 4200 - (s.now - 100000) / 25
    s.boys.push({ id: s.id++, ...spot, b, born: s.now, ttl })
    say(s.r.pick(G), `¡${b.name} ha colgado ${b.what}! ¡Quítalo! 😱`, 'bad', false)
  }

  function knockBall(boy) {
    if (!s.placed.length) { add(-40, boy.x, boy.y); return }
    let best = 0, bd = 1e9
    s.placed.forEach((o, i) => { const d = Math.hypot(o.x - boy.x, o.y - boy.y); if (d < bd) { bd = d; best = i } })
    const o = s.placed.splice(best, 1)[0]
    s.falling.push({ ...o, id: s.id++, vy: 0, vx: (s.r.next() - .5) * 12, rot: 0 })
    sfx.bad()
    say(s.r.pick(G), `¡${boy.b.name} ha tirado ${ornName(o).toLowerCase()}! ¡Cógela!`, 'bad')
  }

  useEffect(() => {
    if (!started) return
    const t0 = performance.now()
    let last = t0, raf
    fillTray()
    const bt = PHASES.map((p, i) => setTimeout(() => {
      setBanner({ ...p, i })
      if (i) sfx.level()
      setTimeout(() => setBanner(null), 2200)
    }, p.at))
    say(G[0], `¡Hola, ayudante! Hoy decoramos nosotras… tú obedece 😌`, 'ok')
    const loop = () => {
      const tnow = performance.now()
      const now = tnow - t0, dt = Math.min(0.05, (tnow - last) / 1000)
      last = tnow
      s.now = now
      const ph = phaseAt(now)
      if (!s.done) {
        // huecos que piden las chicas
        const maxSlots = ph === 0 ? (now < 20000 ? 2 : 3) : ph === 2 ? 2 : 0
        if (now >= s.nextSlot && (ph === 0 || ph === 2)) {
          if (s.slots.length < maxSlots) spawnSlot()
          s.nextSlot = now + (ph === 0 ? 2600 - now / 40 : 4200)
        }
        s.slots = s.slots.filter(sl => {
          if (now - sl.born < sl.ttl) return true
          s.st.miss++; s.combo = 0; add(-30, sl.x, sl.y); sfx.bad(); sayLine(sl.g, 'bad')
          return false
        })
        // guirnaldas
        if (ph === 1) {
          if (!s.garland && now >= s.nextGarland) newGarland()
          const gl = s.garland
          if (gl && now - gl.born > gl.ttl) {
            add(-50, gl.pts[0]?.x ?? 50, gl.pts[0]?.y ?? 50, '-50 ¡se fundió!'); sfx.bad(); s.combo = 0
            sayLine(s.r.pick(G), 'bad'); s.garland = null; s.nextGarland = now + 900
          }
        } else if (s.garland) s.garland = null
        // chicos
        if (ph === 2 && now >= s.nextBoy) {
          if (s.boys.length < 3) spawnBoy()
          s.nextBoy = now + 3000 - (now - 100000) / 30 + s.r.next() * 800
        }
        s.boys = s.boys.filter(b => {
          if (ph !== 2) return false
          if (now - b.born < b.ttl) return true
          knockBall(b)
          return false
        })
        // la estrella
        if (ph === 3 && !s.star) { s.star = { x: 50, placed: false, t: 0 }; s.slots = []; s.boys = []; s.sel = null; s.drag = null }
        if (s.star && !s.star.placed) { s.star.t += dt; s.star.x = 50 + Math.sin(s.star.t * (2.2 + s.star.t * 0.15)) * 36 }
        if (s.star?.placed && s.star.y < 7) s.star.y = Math.min(7, s.star.y + dt * 140)
      }
      // bolas cayendo
      s.falling = s.falling.filter(f => {
        f.vy += 55 * dt; f.y += f.vy * dt; f.x += f.vx * dt; f.rot += f.vx * dt * 20
        if (f.y < 116) return true
        if (!s.done) { s.st.broken++; add(-50, f.x, 112, '-50 💥'); sfx.boom() }
        return false
      })
      if (now >= s.nextIdle && !s.done) sayLine(s.r.pick(G), 'ok')
      s.fx = s.fx.filter(f => now - f.at < 900)
      if (now >= TIME * 1000 && !s.done) {
        s.done = true
        const bonus = s.placed.length * 15
        s.score += bonus
        const st = s.st
        s.finale = now; s.end = {
          total: s.score, rows: [
            ['🎄 Adornos colgados', st.ok], ['🙄 Broncas de las chicas', st.bad + st.miss],
            ['💡 Guirnaldas', `${st.gar} (${st.bulbs} 💡)`], ['🧦 Chorradas quitadas', st.boys],
            ['🫴 Bolas salvadas / rotas', `${st.saved} / ${st.broken}`], ['⭐ Estrella', st.star],
            [`✨ Árbol final (+${bonus})`, `${s.placed.length} adornos`],
          ],
        }
        setBanner(null); sfx.tap(); say(G[0], 'Apagad la luz… ¡y enchufa, ayudante!', 'ok')
      }
      // encendido: se apaga el salón, suben las luces y se ilumina la estrella
      if (s.finale) {
        const f = now - s.finale
        if (f > 900 && !s.on) { s.on = true; sfx.star() }
        if (f > 2300 && !s.cheer) { s.cheer = true; sfx.level(); say(G[s.gi % G.length], '¡¡OOOHHH!! ¡Feliz Navidad, Team Piñita!', 'ok') }
        if (f > 5200) { setEnd(s.end); return }
      }
      setTick(x => x + 1)
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => { cancelAnimationFrame(raf); bt.forEach(clearTimeout) }
  }, [started])

  // ---------- entrada ----------
  const toTree = (cx, cy) => {
    const r = treeRef.current?.getBoundingClientRect()
    if (!r) return null
    return { x: (cx - r.left) / r.width * BOX_W, y: (cy - r.top) / r.height * BOX_H }
  }
  function place(sl, item) {
    if (s.done) return
    s.slots = s.slots.filter(q => q.id !== sl.id)
    s.tray = s.tray.filter(t => t.id !== item.id)
    s.sel = null
    if (same(sl, item)) {
      s.combo++
      const mult = 1 + Math.min(s.combo - 1, 10) * 0.1
      const pts = Math.round((100 + Math.max(0, 50 - (s.now - sl.born) / 60)) * mult)
      s.placed.push({ id: s.id++, x: sl.x, y: sl.y, k: item.k, c: item.c })
      s.st.ok++; add(pts, sl.x, sl.y, s.combo > 2 ? `+${pts} x${mult.toFixed(1)}` : undefined); sfx.good()
      if (s.r.next() < 0.5 || s.combo % 5 === 0) sayLine(sl.g, 'ok')
    } else {
      s.st.bad++; s.combo = 0
      add(-40, sl.x, sl.y); sfx.bad()
      say(sl.g, `¿${ornName(item).replace(/^./, c => c.toUpperCase())}? ¡Te pedí ${ornName(sl).toLowerCase()}! ${s.r.pick(sl.g.bad)}`, 'bad')
    }
    fillTray()
  }
  function trayDown(e, item) {
    e.stopPropagation()
    if (s.done || s.star || s.drag) return
    sfx.tap()
    s.drag = { pid: e.pointerId, item, x0: e.clientX, y0: e.clientY, cx: e.clientX, cy: e.clientY, moved: false }
    s.sel = s.sel?.id === item.id ? null : item
  }
  useEffect(() => {
    const move = (e) => {
      const d = s.drag
      if (!d || e.pointerId !== d.pid) return
      d.cx = e.clientX; d.cy = e.clientY
      if (Math.hypot(d.cx - d.x0, d.cy - d.y0) > 12) { d.moved = true; s.sel = d.item }
    }
    const up = (e) => {
      const d = s.drag
      if (!d || e.pointerId !== d.pid) return
      s.drag = null
      if (!d.moved) return
      const p = toTree(e.clientX, e.clientY)
      let best = null, bd = 13
      if (p) for (const sl of s.slots) { const dd = Math.hypot(sl.x - p.x, sl.y - p.y); if (dd < bd) { bd = dd; best = sl } }
      if (best) place(best, d.item)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    return () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up) }
  }, [])
  function slotDown(e, sl) {
    e.stopPropagation()
    if (s.sel) place(sl, s.sel)
    else say(sl.g, `Primero coge ${ornName(sl).toLowerCase()} de la caja 👇`, 'ask')
  }
  function bulbDown(e, i) {
    e.stopPropagation()
    const gl = s.garland
    if (!gl || s.done) return
    const p = gl.pts[i]
    if (i < gl.next) return
    if (i === gl.next) {
      gl.next++; s.st.bulbs++; add(20, p.x, p.y); sfx.flip()
      if (gl.next === gl.pts.length) {
        const left = Math.max(0, (gl.ttl - (s.now - gl.born)) / 1000)
        const pts = 150 + Math.round(left) * 10
        s.st.gar++; add(pts, 50, 50, `+${pts} 💡`); sfx.star()
        s.lit.push({ id: gl.id, pts: gl.pts, hue: gl.hue }); if (s.lit.length > 3) s.lit.shift()
        if (s.r.next() < 0.7) sayLine(s.r.pick(G), 'ok')
        s.garland = null; s.nextGarland = s.now + 700
      }
    } else {
      add(-30, p.x, p.y); sfx.bad(); s.combo = 0
      say(s.r.pick(G), `¡Que van en orden! Ahora toca la ${gl.next + 1} 🙄`, 'bad')
    }
  }
  function boyDown(e, b) {
    e.stopPropagation()
    if (s.done) return
    s.boys = s.boys.filter(x => x.id !== b.id)
    const pts = 80 + Math.max(0, Math.round(40 - (s.now - b.born) / 50))
    s.st.boys++; add(pts, b.x, b.y, `+${pts} 🗑️`); sfx.splash()
    if (s.r.next() < 0.5) say(s.r.pick(G), s.r.pick([`Gracias. ${b.b.name}, ¡castigado sin turrón!`, `Típico de ${b.b.name}…`, '¡Eso! Fuera chorradas', `${b.b.name}, ¿en serio? 🙄`]), 'ok')
  }
  function fallDown(e, f) {
    e.stopPropagation()
    if (s.done) return
    s.falling = s.falling.filter(x => x.id !== f.id)
    const spot = freeSpot(s.r, [...s.placed, ...s.slots, ...s.boys]) || { x: f.x, y: Math.min(f.y, 90) }
    s.placed.push({ ...f, ...spot })
    s.st.saved++; add(60, f.x, Math.min(f.y, 110), '+60 ¡salvada!'); sfx.good()
  }
  function dropStar() {
    const st = s.star
    if (!st || st.placed || s.done) return
    st.placed = true; st.y = -3
    const diff = Math.abs(st.x - 50)
    const pts = diff < 2.5 ? 500 : Math.max(0, Math.round(500 * (1 - diff / 22)))
    s.st.star = pts
    st.x = diff < 22 ? 50 + (st.x - 50) * 0.3 : st.x
    st.miss = pts === 0
    setTimeout(() => {
      add(pts, 50, 10, pts === 500 ? '+500 ¡PERFECTA!' : pts ? `+${pts}` : '¡Fuera!')
      if (pts >= 350) { sfx.star(); say(s.r.pick(G), pts === 500 ? '¡¡PERFECTA!! Por fin un chico útil 😭✨' : '¡Bien! Un pelín torcida, pero vale', 'ok') }
      else { sfx.bad(); say(s.r.pick(G), pts ? 'Torcida… la colocamos nosotras luego 🙄' : '¡¡Que se ha caído la estrella!! 😱', 'bad') }
    }, 160)
  }

  if (!started) return (
    <Ready title={theme.gameName || 'Ayuda a las chicas a decorar el árbol'} icon={<img src={treeSrc(TIERS)} alt="" width="72" height="86" draggable={false} />} variant="cozy" music="abeto" cover={{ bg: roomSrc(), heroes: [{ src: treeSrc(TIERS), h: 108, z: 1 }, { src: bustSrc('mabel', 'happy'), h: 50, x: -34, z: 2 }, { src: bustSrc('claudia', 'happy'), h: 50, x: 34, z: 2 }, { src: bustSrc('cristina', 'happy'), h: 44, x: -13, z: 3 }, { src: bustSrc('esther', 'happy'), h: 44, x: 13, z: 3 }], tint: ['#ffe066', '#1c7a48'], by: 'El juego de las chicas', time: '2:30 min', props: ['⭐', '🎀', '🔔'] }} onGo={() => setStarted(true)}>
      <p>Aquí decoran <b>ellas</b>; tú eres <b>el ayudante</b>.</p>
      <p><b>1 · Bolas:</b> arrastra cada adorno al hueco que pide cada chica (<b>color y forma</b>).</p>
      <p><b>2 · Luces:</b> toca las bombillas en orden 1, 2, 3…</p>
      <p><b>3 · Los chicos:</b> quita sus chorradas antes de que tiren bolas.</p>
      <p><b>⭐ Final:</b> suelta la estrella en la punta. <b>2:30 min.</b></p>
    </Ready>
  )

  const now = s.now
  const ph = phaseAt(now)
  const sp = s.say
  const drag = s.drag?.moved ? s.drag : null
  const gl = s.garland
  return (
    <Scene variant="cozy" className={`dt-scene ${s.finale ? 'dt-dark' : ''} ${s.on ? 'dt-on' : ''}`}>
      <HUD left={Math.max(0, TIME - now / 1000)} total={TIME} score={s.score}
        extra={s.combo > 2 ? <span className="pill fire">🔥 x{s.combo}</span> : <span className="pill">🎄 {s.placed.length}</span>} />
      <div className="dt-boss">
        {sp && <>
          <div className="dt-face" key={sp.g.k}><Chica g={sp.g} mood={sp.mood} size={54} /><small>{sp.g.name}</small></div>
          <div className={`dt-bubble ${sp.mood}`} key={sp.id}>{sp.text}</div>
        </>}
      </div>
      <div className="dt-field">
        <div className="dt-room" aria-hidden="true">
          <img className="dt-bg" src={roomSrc()} alt="" draggable={false} />
          <i className="dt-fire" />
          {s.finale && <i className="dt-night" />}
          <svg className="dt-wallg" viewBox="0 0 200 24" preserveAspectRatio="none">
            <path d="M0 4 Q25 20 50 6 Q75 20 100 6 Q125 20 150 6 Q175 20 200 4" fill="none" stroke="#1f6b45" strokeWidth="4" />
            {Array.from({ length: 15 }, (_, i) => { const x = 6 + i * 13.2, k = (x % 50) / 50, y = 6 + Math.sin(k * Math.PI) * 9; return <circle key={i} cx={x} cy={y + 3} r="2.3" fill={['#ffe066', '#ff5a6e', '#7fd3ff', '#7dffb0'][i % 4]} className="dt-wb" style={{ animationDelay: `${(i % 3) * .4}s` }} /> })}
          </svg>
          <div className="dt-frame"><img src="/logo.svg" alt="" /><small>Team Piñita</small></div>
        </div>
        <div className={`dt-crowd l ${s.cheer ? 'cheer' : ''}`}>{G.slice(0, Math.ceil(G.length / 2)).map((g, i) => <span key={g.k} className={sp?.g.k === g.k ? 'talk' : ''} style={{ '--i': i }}><Chica g={g} size={62} mood={s.cheer ? 'ok' : sp?.g.k === g.k ? sp.mood : 'calm'} /></span>)}</div>
        <div className={`dt-crowd r ${s.cheer ? 'cheer' : ''}`}>{G.slice(Math.ceil(G.length / 2)).map((g, i) => <span key={g.k} className={sp?.g.k === g.k ? 'talk' : ''} style={{ '--i': i }}><Chica g={g} size={62} mood={s.cheer ? 'ok' : sp?.g.k === g.k ? sp.mood : 'calm'} /></span>)}</div>
        <div className="dt-tree" ref={treeRef}>
          <img className="dt-tree-img" src={treeSrc(TIERS)} alt="" draggable={false} />
          <svg viewBox={`0 0 ${BOX_W} ${BOX_H}`} className="dt-tree-svg">
            <defs><filter id="dt-glow" x="-1" y="-1" width="3" height="3"><feGaussianBlur stdDeviation="1.5" /></filter></defs>
            {[[38, 30], [62, 52], [30, 76], [70, 86], [50, 62], [44, 92]].map(([x, y], i) => <path key={i} className="dt-glint" style={{ animationDelay: `${i * .55}s` }} d={`M${x} ${y - 3} L${x + .7} ${y - .7} L${x + 3} ${y} L${x + .7} ${y + .7} L${x} ${y + 3} L${x - .7} ${y + .7} L${x - 3} ${y} L${x - .7} ${y - .7}Z`} fill="#fff" />)}
            {s.lit.map((g, gi) => (
              <g key={g.id}>
                <polyline points={g.pts.map(p => `${p.x},${p.y}`).join(' ')} fill="none" stroke="#06281a" strokeOpacity=".7" strokeWidth=".7" />
                {g.pts.map((p, i) => <g key={i} className="dt-twinkle" style={{ animationDelay: `${(i * 0.23 + gi * 0.4) % 1.6}s` }}><circle cx={p.x} cy={p.y} r="3.4" fill={g.hue} opacity=".4" /><circle cx={p.x} cy={p.y} r="1.7" fill={g.hue} stroke="#fff" strokeWidth=".5" /></g>)}
              </g>
            ))}
            {gl && gl.next > 0 && <polyline points={gl.pts.slice(0, gl.next).map(p => `${p.x},${p.y}`).join(' ')} fill="none" stroke={gl.hue} strokeWidth="1" opacity=".8" />}
            {s.on && FAIRY.map((p, i) => <g key={i} className="dt-fairy" style={{ animationDelay: `${((100 - p.y) / 82) * 1.3}s` }}><circle cx={p.x} cy={p.y} r="4.2" fill={p.c} opacity=".35" /><circle cx={p.x} cy={p.y} r="1.6" fill="#fff" stroke={p.c} strokeWidth=".9" /></g>)}
            {s.star?.placed ? null : <path d="M50 3 l2 4 h4 l-3 3 l1 4 l-4 -2 l-4 2 l1 -4 l-3 -3 h4z" fill="none" stroke="rgba(255,230,102,.35)" strokeDasharray="1.5 1.5" strokeWidth=".6" />}
          </svg>
          {s.placed.map(o => <div key={o.id} className="dt-put" style={{ left: px(o.x), top: py(o.y), '--d': `${(o.id % 7) * -.4}s` }}><Orn k={o.k} c={o.c} /></div>)}
          {s.slots.map(sl => {
            const a = Math.min(1, (now - sl.born) / sl.ttl)
            return (
              <button key={sl.id} className={`dt-slot ${a > .7 ? 'hurry' : ''} ${s.sel ? 'armed' : ''}`} style={{ left: px(sl.x), top: py(sl.y) }} onPointerDown={(e) => slotDown(e, sl)}>
                <svg className="dt-ring" viewBox="0 0 40 40"><circle cx="20" cy="20" r="18" style={{ strokeDashoffset: 113 * a }} /></svg>
                <Orn k={sl.k} c={sl.c} ghost size={34} />
                <span className="dt-mini"><Chica g={sl.g} size={20} /></span>
              </button>
            )
          })}
          {gl && gl.pts.map((p, i) => (
            <button key={`${gl.id}-${i}`} className={`dt-bulb ${i < gl.next ? 'on' : ''} ${i === gl.next ? 'nxt' : ''}`} style={{ left: px(p.x), top: py(p.y), '--h': gl.hue }} onPointerDown={(e) => bulbDown(e, i)}>
              {i < gl.next ? '' : i + 1}
            </button>
          ))}
          {gl && <div className="dt-gtimer"><div style={{ width: `${Math.max(0, 1 - (now - gl.born) / gl.ttl) * 100}%` }} /></div>}
          {s.boys.map(b => {
            const a = (now - b.born) / b.ttl
            return (
              <button key={b.id} className={`dt-boy ${a > .65 ? 'shake' : ''}`} style={{ left: px(b.x), top: py(b.y) }} onPointerDown={(e) => boyDown(e, b)}>
                <img className="dt-junk" src={junkSrc(b.b.j)} alt="" draggable={false} />
                <img className={`dt-guy ${b.x < 50 ? 'l' : 'r'}`} src={bustSrc(b.b.k, a > 0.65 ? 'naughty' : 'happy')} alt="" draggable={false} /><small>{b.b.name}</small>
              </button>
            )
          })}
          {s.falling.map(f => (
            <button key={f.id} className="dt-fall" style={{ left: px(f.x), top: py(f.y), transform: `translate(-50%,-50%) rotate(${f.rot}deg)` }} onPointerDown={(e) => fallDown(e, f)}><Orn k={f.k} c={f.c} size={44} /></button>
          ))}
          {s.star && (
            <div className={`dt-star ${s.star.placed ? 'placed' : ''} ${s.star.miss ? 'miss' : ''}`} style={{ left: px(s.star.x), top: py(s.star.placed ? s.star.y : -1) }}><img src={starSrc()} alt="" draggable={false} /></div>
          )}
          {s.cheer && <div className="dt-confetti">{Array.from({ length: 34 }, (_, i) => <i key={i} style={{ left: `${(i * 37) % 100}%`, background: ['#ffe066', '#ff7a8a', '#7fd8ff', '#9dff9a', '#ffb0e6'][i % 5], animationDelay: `${(i % 9) * 0.13}s` }} />)}</div>}
          {s.fx.map(f => <Burst key={f.id} x={(f.x / BOX_W) * 100} y={(f.y / BOX_H) * 100} color={f.color} text={f.text} />)}
        </div>
      </div>
      {ph === 3 && s.star
        ? <button className="dt-drop" disabled={s.star.placed || s.done} onPointerDown={(e) => { e.stopPropagation(); dropStar() }}>{s.cheer ? '🎄 ¡Feliz Navidad!' : s.finale ? '🔌 Enchufando…' : s.star.placed ? (s.star.miss ? '¡Ups! 🙈' : '⭐ ¡Colocada!') : '⭐ ¡Soltar la estrella!'}</button>
        : ph === 1
          ? <div className="dt-tray hint">💡 Toca las bombillas en orden: <b>{gl ? gl.next + 1 : '…'}</b> {gl ? `de ${gl.pts.length}` : ''}</div>
          : <div className="dt-tray">
              <small>Caja de adornos</small>
              {s.tray.map(t => (
                <button key={t.id} className={`dt-item ${s.sel?.id === t.id ? 'sel' : ''} ${drag?.item.id === t.id ? 'lifted' : ''}`} onPointerDown={(e) => trayDown(e, t)}>
                  <Orn k={t.k} c={t.c} size={40} />
                </button>
              ))}
            </div>}
      {drag && <div className="dt-ghost" style={{ left: drag.cx, top: drag.cy }}><Orn k={drag.item.k} c={drag.item.c} size={50} /></div>}
      {banner && !end && <div className="phase-banner" key={banner.i}><small>{banner.tag}</small>{banner.name}<span>{banner.desc}</span></div>}
      {end && <Summary title="¡Árbol terminado!" rows={end.rows} total={end.total} onDone={() => onFinish(end.total)} />}
    </Scene>
  )
}
