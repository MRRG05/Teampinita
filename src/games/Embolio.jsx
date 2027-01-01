import { useEffect, useRef, useState } from 'react'
import { makeFaces } from './caras'
import { paintEmbolio } from './escenarios'
import { makeRng } from './rng'
import { Ready, HUD, Summary } from './common'
import { sfx, synth, isMusicOff } from './sfx'
import { capuchaSVG, emboliomanSVG, loadEmbolioArt } from './emboliomanArt'
import { CAIDA, GOLPES, caida, creditos } from './creditos'
import { pinaSVG, miguelSVG } from './jefeArt'
import { bustSrc } from './paulaArt'

// Batalla contra el malo de la liga: LA VENGANZA DE EMBOLIOMAN.
// Con `tapado` (Malo.jsx) sale encapuchado y como «???» hasta que se le gana la primera fase, y al acabar no hay créditos de la liga.
// El malo del día de Esther vuelve y roba los regalos del podio. Piñita va a por él… y no va sola:
// cada amigo del Team Piñita cae como ayuda (manguera de Antonio, anestesia de Andrea, cigüeñas de Cristina…).
// Arrastra la piñita por abajo; dispara sola, pero las bolas de nieve apenas le hacen nada: el daño de verdad
// son las habilidades de los 14 del Team Piñita, que hay que ir coleccionando. Embolioman no baja del 8 %
// hasta que Piñita los tiene a todos; entonces se desbloquea el SÚPER ATAQUE TEAM PIÑITA, que lo derrota.
// 3 fases: tejados de Sevilla → dentro de una arteria → la cima del árbol, y al final MODO TROMBO TOTAL.
// Puntos: 12 por punto de daño × racha sin recibir golpes (hasta x3, x2 extra con Mabel), +200 por amigo nuevo,
// −100 por golpe, +750 por fase sin un rasguño y, con el súper ataque, +5000 y 40 por segundo sobrante.
const TIME = 240
const HP = 1000
const FLOOR = 0.08 // escudo: no baja de aquí sin el Team Piñita al completo
const SNOW = 0.3 // daño de cada bola de nieve
const PHASES = [
  { name: 'El ladrón de regalos', desc: 'Sobre los tejados de Sevilla', hp: 1, t: 0 },
  { name: 'El trombo', desc: 'Se ha metido en una arteria', hp: 2 / 3, t: 85 },
  { name: 'EMBOLIOMAN FINAL', desc: 'En lo alto del árbol del Team Piñita', hp: 1 / 3, t: 165 },
]
const SAY = {
  intro: '¡Me salí del grupo... y me llevo los regalos del podio! 😤',
  phase: [null, 'Me meto en vuestras arterias... ¡a ver quién me pilla! 🩸', '¡Desde lo alto del árbol se ve todo vuestro podio!'],
  rage: '¡MODO TROMBO TOTAL! ¡Nadie para a Embolioman!',
  giftbomb: '¡Regalitos explosivos para todos!',
  coal: 'Carbón para los que juegan mal 🪨',
  hat: '¡El gorro de Papá Noel vuelve solo!',
  cells: '¡Ola de glóbulos rojos!',
  clones: '¡Hijos míos, atacad!',
  clot: '¡Os tapono el paso!',
  laser: '¡Rayo de antifaz!',
  suction: '¡Succión de émbolo! Ven aquí, piñita...',
  bucket: '¡Cubo de fregona con lejía, como aquel día en el césped! 🪣',
  taunt: ['¡Ja! ¡Torpe!', 'Ese regalo es mío', '¡Sin podio para ti!', 'Embolioman 1 – Piñita 0', '¡Al carbón!', '¿Ya no me invitáis a nada? ¡Pues sin Navidad!'],
  ouch: ['¡Mi antifaz!', '¡Eso es anticoagulante!', '¡Ay, que me disuelvo!', '¡No vale, sois muchos!', '¡Mi botín!', '¡Me salí del grupo y nadie dijo nada!', '¡Esto duele más que salirse del WhatsApp!'],
  snow: ['¿Bolitas de nieve? ¡Qué cosquillas! 😂', 'Así no me haces nada. ¿Dónde están tus amiguitos?', 'Sola no puedes conmigo, piñita'],
  barrier: '¡JA! Sin el Team Piñita al completo no podéis conmigo 🛡️',
  ready: '¿Los 14? Ay, no... ¡eso no vale!',
  win: 'Vale, vale... ¿me guardáis un sitio en la comida del año que viene? 🥲',
  lose: '¡JAJAJA! El podio es mío. ¡Hasta el año que viene!',
}
// Mientras lleva la capucha no dice quién es
const TAPADO = {
  intro: '¿Que quién soy? Quitadme la capucha... si podéis. Los regalos del podio, ¡míos! 😈',
  bucket: '¡Cubo de fregona con lejía! ¿No os suena de nada? 🪣',
  taunt: ['¡Ja! ¡Torpe!', 'Ese regalo es mío', '¡Sin podio para ti!', '??? 1 – Piñita 0', '¡Al carbón!', '¿Aún no sabéis quién soy? ¡Qué poca memoria!'],
  ouch: ['¡La capucha no!', '¡Ay! ¡Que se me ve!', '¡No vale, sois muchos!', '¡Mi botín!', '¡Eh, sin tirar de la tela!'],
}
const AL_AIRE = '¡Mi capucha! Pues sí, ¡soy yo, Embolioman! ¿Contentos? ¡A ver quién me pilla ahora! 🩸'
// Los amigos que caen como ayuda
const ALLIES = [
  { k: 'hose', who: 'Antonio', ico: '🚒', txt: '¡Manguerazo de bombero!' },
  { k: 'slow', who: 'Andrea', ico: '💉', txt: 'Anestesia: todo lento y daño x3' },
  { k: 'army', who: 'Mario', ico: '🎖️', txt: '¡Artillería y escudo del capitán!' },
  { k: 'smoke', who: 'Pablo', ico: '💨', txt: 'Humo: limpia la pantalla y lo ahoga' },
  { k: 'magic', who: 'Mabel', ico: '✨', txt: 'Magia Disney: fuegos y puntos x2' },
  { k: 'storks', who: 'Cristina', ico: '🍼', txt: '¡Cigüeñas al ataque!' },
  { k: 'plane', who: 'Esther', ico: '✈️', txt: 'Bombardeo desde el avión' },
  { k: 'zap', who: 'Alvarito', ico: '⚡', txt: 'Descarga de ingeniero' },
  { k: 'talk', who: 'Carmen', ico: '🤝', txt: 'Mediación: "¡Hablemos las cosas!"' },
  { k: 'quill', who: 'Michel', ico: '✒️', txt: 'Plumas del escritor teledirigidas' },
  { k: 'croissant', who: 'Camille', ico: '🥐', txt: 'Oh là là! Sus balas son cruasanes' },
  { k: 'triple', who: 'Claudia', ico: '📣', txt: 'Campaña viral: triple disparo' },
  { k: 'stun', who: 'Paula', ico: '🍎', txt: '"STOP! Sit down, please!"' },
  { k: 'mega', who: 'Miguel', ico: '👑', txt: 'Rayo del putísimo amo' },
]

// Música: "God Rest Ye Merry Gentlemen" (tradicional), más rápida en cada fase
function makeMusic() {
  let tm = null, bar = 0, level = 0, on = true
  const mel = [[329.63, 329.63, 493.88, 493.88], [440, 392, 369.99, 329.63], [293.66, 329.63, 369.99, 392], [440, 493.88, 440, 392]]
  const bass = [82.41, 65.41, 73.42, 61.74]
  const play = () => {
    if (!on) return
    if (isMusicOff()) { tm = setTimeout(play, 500); return } // solo efectos
    const q = [0.3, 0.26, 0.225, 0.19][level]
    mel[bar % 4].forEach((f, i) => {
      synth.tone(f, q * 0.85, 'square', 0.03, null, i * q)
      if (level >= 1) synth.tone(f / 2, q * 0.7, 'triangle', 0.04, null, i * q)
    })
    synth.tone(bass[bar % 4], q * 3.6, 'sawtooth', 0.03)
    if (level >= 2) { synth.noise(0.1, 0.22, 500, 60); synth.noise(0.1, 0.22, 500, 60); synth.noise(0.06, 0.08, 4000, 1200) }
    if (level >= 3) synth.tone(bass[bar % 4] * 4, q * 1.8, 'sawtooth', 0.02, null, 2 * q)
    bar++
    tm = setTimeout(play, q * 4 * 1000)
  }
  tm = setTimeout(play, 200)
  return { set: (l) => { level = l }, stop: () => { on = false; clearTimeout(tm) } }
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath() }
function wrap(ctx, text, maxW) {
  const words = text.split(' '), lines = []
  let cur = ''
  for (const w of words) { const t = cur ? cur + ' ' + w : w; if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w } else cur = t }
  if (cur) lines.push(cur)
  return lines
}
const toImg = (svg) => { const i = new Image(); i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); return i }

const svgSrc = (s) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s)
const PORTADA = {
  bg: (g, w, h) => paintEmbolio(g, 0, { W: w, H: h, barY: 30, ground: h * 0.52, minPY: h * 0.56, maxPY: h - 40 }),
  heroes: [{ src: svgSrc(emboliomanSVG(1, 'normal')), h: 100, z: 1 }, { src: svgSrc(pinaSVG()), h: 46, z: 4 }, ...['antonio', 'mabel', 'mario', 'andrea'].map((k, i) => ({ src: bustSrc(k, 'happy'), h: 40, x: [-38, -20, 38, 20][i], z: 2 + (i % 2) }))],
  tint: ['#ffd9a0', '#a01a3c'], by: 'El jefe final', time: '4 min', props: ['🎁', '⚡', '❄️'],
}
const PORTADA_TAPADO = { ...PORTADA, heroes: PORTADA.heroes.map((h, i) => (i ? h : { ...h, src: svgSrc(capuchaSVG()) })), tint: ['#c9b8ff', '#3a1a5a'], by: 'El malo de la liga' }

// Ensayo por partes: en qué segundo, fase, vida y con cuántos amigos se empieza
const INICIO = [{ t: 0, phase: 0, hp: 1, got: 0 }, { t: 81, phase: 0, hp: 0.7, got: 5 }, { t: 165, phase: 2, hp: 0.33, got: 10 }, { t: 205, phase: 2, hp: FLOOR, got: 14, rage: true }, { t: 205, phase: 2, hp: FLOOR, got: 14, rage: true, final: true }]

export default function Embolio({ seed, theme, onFinish, onParte, tapado = false }) {
  const canvasRef = useRef(null)
  const [started, setStarted] = useState(!!theme.directo)
  const [hud, setHud] = useState({ score: 0, mult: 1 })
  const [banner, setBanner] = useState(null)
  const [end, setEnd] = useState(null)
  const [superReady, setSuperReady] = useState(false)
  const superRef = useRef(null)
  const [left, setLeft] = useState(TIME)
  const ini = INICIO[theme.desde] || INICIO[0]

  useEffect(() => {
    if (!started) return
    const cv = canvasRef.current
    const ctx = cv.getContext('2d')
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    const W = cv.clientWidth, H = cv.clientHeight
    cv.width = W * dpr; cv.height = H * dpr; ctx.scale(dpr, dpr)
    const art = loadEmbolioArt()
    const pina = toImg(pinaSVG()), miguel = toImg(miguelSVG(2, 'normal'))
    const caras = makeFaces(dpr); caras.preload(ALLIES.map((a) => a.who.toLowerCase()))
    const cara = (a, x, y, rad, o) => caras.face(ctx, a.who.toLowerCase(), x, y, rad, o)
    const rng = makeRng(seed)
    const fx = makeRng(seed + 99)
    const music = makeMusic()
    { const q = PHASES[ini.phase]; setBanner({ i: ini.phase, name: q.name, desc: q.desc }) }; const b0 = setTimeout(() => setBanner(null), 2300)
    const sp = clamp(H / 640, 0.8, 1.25)
    const bw = Math.min(150, W * 0.38), bh = bw
    const barY = 68
    const stripY = barY + 30 // tira con los 14 amigos
    const baseY = stripY + 22 + bh / 2
    const minPY = Math.max(baseY + bh / 2 + 54, H * 0.5), maxPY = H - 34
    const PR = 9

    const T0 = ini.t, S = { t: T0, hp: HP * ini.hp, phase: ini.phase, rage: !!ini.rage, oculto: tapado && ini.phase === 0, capa: null, score: 0, hits: 0, phaseHits: 0, lastHit: 0, mult: 1, dmg: 0, shield: false, inv: 0, bossInv: T0 ? T0 + 0.6 : 3, done: false, won: false, shake: 0, flash: 0, sayText: '', sayUntil: 0, hurtFace: 0, lastOuch: 0, nextAttack: T0 + 3.4, lastPat: '', patSeen: {}, lastTick: 0, endAt: 0, bonus: 0, noHit: 0, morph: null, bump: -1, moved: false, hose: 0, slow: 0, double: 0, triple: 0, quill: 0, croissant: 0, smoke: 0, stun: 0, mega: 0, toast: null, got: {}, newAt: {}, used: 0, pull: 0, nextDropAt: T0 + (T0 ? 2.5 : 7), lastBarrier: 0, lastBarrierSay: 0, barrierOn: false, superReady: false, superAt: 0, lastSnowSay: 0 }
    const P = { x: W / 2, y: H * 0.84, tx: W / 2, ty: H * 0.84 }
    const B = { x: W / 2, y: T0 ? baseY : -bh }
    const shots = [], bullets = [], beams = [], walls = [], zones = [], drops = [], parts = [], floats = [], queue = [], helpers = []
    const dropQ = [...rng.shuffle(ALLIES.filter((a) => a.k !== 'mega')), ALLIES.find((a) => a.k === 'mega')]
    const snow = Array.from({ length: 40 }, () => ({ x: fx.next() * W, y: fx.next() * H, r: 1 + fx.next() * 2.2, v: 18 + fx.next() * 30, w: fx.next() * 6 }))
    const cells = Array.from({ length: 16 }, () => ({ x: fx.next() * W, y: fx.next() * H, r: 9 + fx.next() * 9, v: 30 + fx.next() * 50, a: fx.next() * 6 }))
    let lastHud = '', lastSec = TIME, nextShot = 0

    dropQ.slice(0, ini.got).forEach((a) => { S.got[a.k] = true; S.newAt[a.k] = -9 }); music.set(S.rage ? 3 : S.phase)
    const frase = (k) => (S.oculto && TAPADO[k]) || SAY[k]
    const say = (txt, dur = 2.4) => { S.sayText = txt; S.sayUntil = S.t + dur }
    const float = (x, y, txt, col = '#ffe066', size = 18) => floats.push({ x, y, txt, col, size, at: S.t })
    const burst = (x, y, cols, n = 10, pow = 1) => { for (let k = 0; k < n; k++) { const a = fx.next() * 6.28, v = (60 + fx.next() * 160) * pow; parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, at: S.t, life: 0.5 + fx.next() * 0.5, c: cols[k % cols.length], r: 2 + fx.next() * 3 }) } }
    const at = (dt, fn) => queue.push({ at: S.t + dt, fn })
    const shoot = (o) => bullets.push({ r: 10, rot: 0, vr: 0, ...o })
    const aim = (x, y, speed, off = 0) => { const a = Math.atan2(P.y - y, P.x - x) + off; return { vx: Math.cos(a) * speed, vy: Math.sin(a) * speed } }
    const warnBeep = () => { synth.tone(880, 0.09, 'square', 0.045); synth.tone(880, 0.09, 'square', 0.045, null, 0.16) }
    const fast = () => (S.rage ? 1.18 : 1)
    const slowK = () => (S.slow > S.t ? 0.45 : 1)

    // ---------- ataques de Embolioman ----------
    const PAT = {
      giftbomb() { // regalos que vuelan en parábola y explotan en metralla
        const n = 4
        for (let i = 0; i < n; i++) at(i * 0.6, () => {
          const tx = i % 2 === 0 ? P.x : 30 + rng.next() * (W - 60), ty = minPY + (maxPY - minPY) * (0.2 + rng.next() * 0.4)
          const T = 1.05
          shoot({ kind: 'gift', x: B.x, y: B.y, vx: (tx - B.x) / T, vy: (ty - B.y) / T - 0.5 * 300 * T, ay: 300, r: 13, fuse: S.t + T, rot: 0, vr: 4, col: ['#ff5a6e', '#7fd3ff', '#7dffb0', '#ffd23f'][i % 4] })
          sfx.flip()
        })
        return n * 0.6 + 1.6
      },
      coal() { // lluvia de carbón con un hueco que serpentea
        const n = 24, g0 = rng.next()
        for (let i = 0; i < n; i++) at(i * 0.14, () => {
          let x = 14 + rng.next() * (W - 28)
          const gx = (0.2 + 0.6 * ((g0 + Math.sin(i / 4) * 0.35 + 1) % 1)) * W
          if (Math.abs(x - gx) < 50) x = (x + W / 2) % W
          shoot({ kind: 'coal', x, y: B.y + bh * 0.3, vx: 0, vy: (190 + rng.next() * 90) * sp * fast(), r: 10, rot: rng.next() * 6, vr: (rng.next() - 0.5) * 6 })
        })
        return n * 0.14 + 1
      },
      hat() { // gorros que bajan hacia ti y vuelven como un bumerán
        for (let i = 0; i < 3; i++) at(i * 0.55, () => {
          const tx = clamp(P.x + (i - 1) * 70, 30, W - 30), ty = clamp(P.y, minPY, maxPY)
          shoot({ kind: 'hat', x: B.x, y: B.y, sx: B.x, sy: B.y, tx, ty, born: S.t, dur: 2.2, r: 13, rot: 0, vr: 10, vx: 0, vy: 0, path: true })
          synth.tone(500, 0.2, 'sawtooth', 0.03, 900)
        })
        return 3.2
      },
      cells() { // oleadas de glóbulos rojos que bajan haciendo eses
        for (let v = 0; v < 3; v++) at(v * 0.8, () => {
          const n = 7, off = rng.next() * 40
          for (let k = 0; k < n; k++) if (k !== (v * 2 + 3) % n) shoot({ kind: 'cell', x: off + (k + 0.5) * (W - off) / n, y: B.y + 20, vx: 0, vy: 140 * sp * fast(), wob: rng.next() * 6, r: 12 })
        })
        return 3.2
      },
      clones() { // mini-embolios que te persiguen (se pueden destruir)
        for (let i = 0; i < 4; i++) at(i * 0.5, () => {
          shoot({ kind: 'clone', x: B.x + (i - 1.5) * 30, y: B.y + 20, vx: (i - 1.5) * 60, vy: 40, r: 12, hp: 2, homing: true, life: S.t + 6 })
        })
        return 3.4
      },
      clot() { // paredes de trombo con un hueco
        for (let v = 0; v < 3; v++) at(v * 1.25, () => {
          const gw = Math.max(92, W * 0.27) / (S.rage ? 1.1 : 1)
          walls.push({ y: B.y + bh * 0.45, vy: 145 * sp * fast(), gx: gw / 2 + 10 + rng.next() * (W - gw - 20), gw, ph: rng.next() * 10 })
          synth.tone(180, 0.15, 'sawtooth', 0.05, 120)
        })
        return 3.2
      },
      laser() { // rayos del antifaz: aviso y columna
        const n = 2 + (S.rage ? 1 : 0)
        for (let k = 0; k < n; k++) at(k * 0.7, () => {
          const w = W * 0.22, x = k === 0 ? clamp(P.x, w / 2, W - w / 2) : w / 2 + rng.next() * (W - w)
          beams.push({ x, w, warn: S.t + 0.95, end: S.t + 1.6 }); warnBeep()
        })
        return n * 0.7 + 1.5
      },
      bucket() { // cubos de fregona con lejía: caen donde estás y dejan un charco que quema
        for (let i = 0; i < 3; i++) at(i * 0.75, () => {
          const r = Math.min(58, W * 0.16)
          const x = i === 1 ? r + rng.next() * (W - 2 * r) : clamp(P.x, r, W - r), y = i === 1 ? minPY + rng.next() * (maxPY - minPY) : clamp(P.y, minPY + 10, maxPY)
          zones.push({ x, y, r, sx: B.x, sy: B.y, land: S.t + 1.1, end: S.t + 2.9, hit: false })
          synth.tone(300, 0.3, 'triangle', 0.04, 700)
        })
        return 4.2
      },
      suction() { // te aspira hacia arriba mientras escupe glóbulos
        S.pull = S.t + 3
        synth.noise(1.5, 0.12, 1200, 300)
        for (let i = 0; i < 12; i++) at(0.3 + i * 0.22, () => { shoot({ kind: 'cell', x: B.x, y: B.y + 20, ...aim(B.x, B.y, 170 * sp * fast(), (rng.next() - 0.5) * 0.9), r: 11, wob: 0 }) })
        return 3.6
      },
    }
    const LIST = [['giftbomb', 'coal', 'bucket', 'hat'], ['cells', 'clones', 'clot', 'bucket'], ['laser', 'suction', 'giftbomb', 'clones', 'clot']]
    const RAGE = ['laser', 'suction', 'giftbomb', 'clones', 'clot', 'cells', 'hat', 'bucket']
    const GAP = [1.05, 0.85, 0.7]

    function nextAttack() {
      if (S.stun > S.t) { S.nextAttack = S.stun + 0.3; return }
      const list = S.rage ? RAGE : LIST[S.phase]
      let k = rng.pick(list)
      if (k === S.lastPat) k = rng.pick(list)
      const fresh = LIST[S.phase].find((x) => !S.patSeen[x])
      if (fresh && !S.rage) k = fresh
      S.lastPat = k
      if (!S.patSeen[k] || rng.next() < 0.3) say(frase(k))
      S.patSeen[k] = true
      let dur = PAT[k]()
      if (S.rage && rng.next() < 0.45) { const k2 = rng.pick(['coal', 'hat', 'cells']); dur = Math.max(dur, PAT[k2]()) }
      S.nextAttack = S.t + dur + (S.rage ? 0.55 : GAP[S.phase]) + (S.slow > S.t ? 1.5 : 0)
    }
    function clearField(points) {
      for (const b of bullets) if (points) burst(b.x, b.y, ['#fff', '#ffe066'], 2, 0.5)
      bullets.length = 0; beams.length = 0; walls.length = 0; zones.length = 0; queue.length = 0
    }
    function phaseBonus() {
      if (S.phaseHits === 0) { S.score += 750; S.noHit++; float(W / 2, H * 0.55, '¡Fase sin un rasguño! +750', '#7dffb0', 20) }
      S.phaseHits = 0
    }
    function enterPhase(p) {
      phaseBonus(); S.morph = { at: S.t, from: S.phase, rage: false }
      S.phase = p; S.bossInv = S.t + 2.8; S.nextAttack = S.t + 3.2; S.flash = 0.5; S.shake = 14; S.pull = 0
      clearField(true); sfx.boom(); setTimeout(() => sfx.level(), 350)
      burst(B.x, B.y, ['#ffe066', '#fff', '#ff5a6e'], 30, 1.6)
      music.set(p)
      if (S.oculto) { // cae la capucha
        S.oculto = false; S.capa = { at: S.t, x: B.x, y: B.y }; S.bossInv += 1; S.nextAttack += 2.4; S.sayUntil = 0; at(2.9, () => say(AL_AIRE, 3.4)) // cuando se va el rótulo
        setBanner({ i: p, name: '¡ERA EMBOLIOMAN!', desc: 'El ex del grupo... ¡y se mete en una arteria!' }); setTimeout(() => setBanner(null), 3200)
      } else { say(SAY.phase[p], 3); setBanner({ i: p, name: PHASES[p].name, desc: PHASES[p].desc }); setTimeout(() => setBanner(null), 2300) }
      onParte?.(p)
    }
    function enterRage() {
      S.morph = { at: S.t, from: 2, rage: false }; S.rage = true; S.bossInv = S.t + 2.2; S.nextAttack = S.t + 2.6; S.flash = 0.6; S.shake = 18
      clearField(true); sfx.boom(); say(SAY.rage, 2.6); music.set(3)
      setBanner({ i: 3, name: '¡MODO TROMBO TOTAL!', desc: allGot() ? '¡Ya tienes a los 14! Bájalo al escudo' : 'Reúne a todo el Team Piñita' }); setTimeout(() => setBanner(null), 2300)
    }
    function playerHit() {
      if (S.t < S.inv || S.done || S.croissant > S.t) return
      if (S.shield) { S.shield = false; S.inv = S.t + 1; float(P.x, P.y - 40, '¡Escudo!', '#7fd3ff'); burst(P.x, P.y, ['#7fd3ff', '#fff'], 14); sfx.flip(); return }
      S.score = Math.max(0, S.score - 100); S.hits++; S.phaseHits++; S.lastHit = S.t; S.inv = S.t + 1.4; S.shake = 10; S.triple = 0
      float(P.x, P.y - 40, '−100', '#ff6b6b', 22); burst(P.x, P.y, ['#ff6b6b', '#ffd23f'], 14); sfx.bad()
      if (S.sayUntil < S.t + 0.5) say(rng.pick(frase('taunt')), 1.6)
    }
    const allGot = () => Object.keys(S.got).length >= ALLIES.length
    // Daño (puede ser decimal). Sin los 14, Embolioman no baja del escudo del 8 %.
    function hurt(amount, x, y, big = false) {
      if (S.done || S.t < S.bossInv || S.superAt) return 0
      const floor = HP * FLOOR
      const before = S.hp
      S.hp = Math.max(floor, S.hp - amount)
      const d = before - S.hp
      if (d <= 0) { // contra el escudo
        if (S.t - S.lastBarrier > 0.25) { S.lastBarrier = S.t; burst(x, y, ['#7fd3ff', '#fff'], 3, 0.5); synth.tone(1400, 0.05, 'sine', 0.03) }
        if (!allGot() && S.sayUntil < S.t && S.t - S.lastBarrierSay > 7) { S.lastBarrierSay = S.t; say(SAY.barrier, 2.4) }
        return 0
      }
      S.dmg += d; S.bump = S.t
      S.score += d * 12 * S.mult * (S.double > S.t ? 2 : 1)
      if (S.t - S.lastTick > 0.09) { S.lastTick = S.t; synth.tone(220 + fx.next() * 60, 0.05, 'triangle', 0.05, 140) }
      burst(x, y, big ? ['#ffd23f', '#fff', '#ff5a6e'] : ['#fff', '#ffb0b8'], big ? 8 : 2, big ? 1 : 0.6)
      if (Math.floor(S.dmg / 40) !== Math.floor((S.dmg - d) / 40)) { S.hurtFace = S.t + 0.45; if (S.t - S.lastOuch > 6 && S.sayUntil < S.t) { S.lastOuch = S.t; say(rng.pick(frase('ouch')), 1.8) } }
      if (S.phase === 0 && S.hp <= HP * PHASES[1].hp) enterPhase(1)
      else if (S.phase === 1 && S.hp <= HP * PHASES[2].hp) enterPhase(2)
      else if (S.phase === 2 && !S.rage && S.hp <= HP * 0.2) enterRage()
      if (S.hp <= floor + 0.01 && !S.barrierOn) { S.barrierOn = true; if (!allGot()) { say(SAY.barrier, 2.6); S.nextDropAt = Math.min(S.nextDropAt, S.t + 1.5) } }
      checkSuper()
      return d
    }
    function checkSuper() {
      if (S.superReady || S.done || !allGot() || S.hp > HP * FLOOR + 0.01) return
      S.superReady = true; setSuperReady(true); say(SAY.ready, 3); sfx.level()
    }
    // El súper ataque: cinemática final (unos 16 s). Etapas, en segundos desde que se pulsa:
    // 0-0.6 oscurece · 0.6-2.6 llegan los 14 · 2.6-5.6 carga a toques · 5.6-7.8 choque de rayos · 7.8 ¡BOOM!
    // 7.8-11.5 la estrella vuelve al árbol y llueven regalos al podio · 11.5-16 créditos
    const CINE = { fly: 0.6, charge: 2.6, clash: 5.6, boom: 7.8, credits: 11.5, end: tapado ? 11.5 + CAIDA : 16.5 }
    const NOTES = [523.25, 587.33, 659.25, 698.46, 783.99, 880, 987.77, 1046.5, 1174.66, 1318.51, 1396.91, 1567.98, 1760, 1975.53]
    superRef.current = () => {
      if (!S.superReady || S.superAt || S.done) return
      S.superAt = S.t; onParte?.(4); S.superReady = false; setSuperReady(false); S.sayUntil = 0
      S.superSecs = Math.max(0, TIME - S.t); S.taps = 0; S.charge = 0; S.boomed = false
      clearField(true); S.stun = S.t + 60; S.shake = 10; music.stop(); drops.length = 0; helpers.length = 0
      S.hose = S.mega = S.triple = S.quill = S.slow = S.croissant = 0
      for (let i = 0; i < 10; i++) setTimeout(() => synth.noise(0.08, 0.18 + i * 0.02, 900, 120), i * 60)
      say('¿Qué...? ¿Los 14 a la vez? ¡NO, NO, NO!', 2.4)
      ALLIES.forEach((a, i) => setTimeout(() => { synth.tone(NOTES[i], 0.35, 'triangle', 0.07); synth.tone(NOTES[i] / 2, 0.35, 'sine', 0.05) }, (CINE.fly + i * 0.14 + 0.35) * 1000))
      setTimeout(() => { sfx.level(); S.flash = 0.4 }, CINE.charge * 1000)
      setTimeout(() => { say('¡NOOOOOOOOO! 😱', 2.2); S.shake = 12 }, CINE.clash * 1000)
      setTimeout(() => boom(), CINE.boom * 1000)
    }
    function boom() {
      S.boomed = true; S.boomAt = S.t
      S.done = true; S.won = true; S.hp = 0
      phaseBonus()
      S.bonus = 5000 + Math.round(S.superSecs * 40); S.score += S.bonus
      S.flash = 1.2; S.shake = 32; sfx.boom(); synth.noise(1.2, 0.5, 2500, 40)
      for (let k = 0; k < 8; k++) setTimeout(() => { sfx.boom(); burst(B.x + (fx.next() - 0.5) * bw * 1.4, B.y + (fx.next() - 0.5) * bh, ['#ff5a6e', '#ffe066', '#7dffb0', '#7fd3ff', '#b48cff', '#fff'], 30, 1.8) }, 120 + k * 180)
      setTimeout(() => say(SAY.win, 3.4), 900)
      // fanfarria: "Joy to the World" (tradicional)
      const jt = [[587.33, 1], [554.37, 0.75], [493.88, 0.25], [440, 1.5], [392, 0.5], [369.99, 1], [329.63, 1], [293.66, 2]]
      let at0 = 1.4
      for (const [f, d] of jt) { const q = 0.3; synth.tone(f, d * q * 0.95, 'square', 0.05, null, at0); synth.tone(f * 0.75, d * q * 0.95, 'triangle', 0.05, null, at0); at0 += d * q }
      for (let k = 0; k < 12; k++) setTimeout(() => { const x = 30 + fx.next() * (W - 60), y = barY + 40 + fx.next() * H * 0.35; burst(x, y, [['#ff5a6e', '#ffe066'], ['#7dffb0', '#7fd3ff'], ['#b48cff', '#ff9de2']][k % 3], 26, 1.6); synth.noise(0.2, 0.15, 4000, 300) }, 1500 + k * 280)
      S.endAt = S.superAt + CINE.end
    }

    function timeUp() { S.done = true; phaseBonus(); clearField(false); music.stop(); say(SAY.lose, 9); S.endAt = S.t + 2.4; sfx.bad(); setSuperReady(false) }

    // ---------- los amigos: se coleccionan y cada uno tiene su habilidad ----------
    function spawnDrop() {
      let a
      if (!allGot()) { const missing = dropQ.filter((x) => !S.got[x.k]); a = missing[0]; dropQ.push(dropQ.splice(dropQ.indexOf(a), 1)[0]) }
      else a = rng.pick(ALLIES)
      const x = clamp(P.x + (fx.next() - 0.5) * W * 0.6, 34, W - 34)
      drops.push({ x: B.x, tx: x, y: B.y + bh * 0.3, ally: a, vx: 0, vy: -70 })
    }
    function useAlly(a) {
      const t = S.t
      S.used++
      if (!S.got[a.k]) {
        S.got[a.k] = true
        const n = Object.keys(S.got).length
        const p = Math.round(200 * S.mult); S.score += p
        float(W / 2, minPY - 8, `¡${a.who} se une! ${n}/${ALLIES.length}  +${p}`, '#7dffb0', 16)
        S.newAt[a.k] = t
        if (n === ALLIES.length) { setTimeout(() => { setBanner({ i: 5, name: '¡TEAM PIÑITA AL COMPLETO!', desc: 'Bájalo al escudo y lanza el súper ataque' }); sfx.level(); setTimeout(() => setBanner(null), 2600) }, 900) }
      }
      S.toast = { a, at: t }
      sfx.star()
      switch (a.k) {
        case 'hose': S.hose = t + 6; break
        case 'slow': S.slow = t + 6; say('Zzz... qué sueño me está entrando...', 2); break
        case 'army':
          S.shield = true
          for (let i = 0; i < 6; i++) helpers.push({ k: 'shell', born: t + i * 0.3, x: 20 + fx.next() * (W - 40) }); break
        case 'smoke':
          for (const b of bullets) burst(b.x, b.y, ['#c9c9c9', '#eee'], 3, 0.6)
          bullets.length = 0; beams.length = 0; walls.length = 0; zones.length = 0
          S.smoke = t + 2.5; S.stun = Math.max(S.stun, t + 2.5); queue.length = 0
          helpers.push({ k: 'cough', born: t }); say('¡Cof, cof! ¡Que alguien abra una ventana!', 2.2); break
        case 'magic': S.double = t + 10; for (let i = 0; i < 8; i++) helpers.push({ k: 'firework', born: t + i * 0.22, x: 20 + fx.next() * (W - 40) }); break
        case 'storks': for (let i = 0; i < 4; i++) helpers.push({ k: 'stork', x: i % 2 ? W + 40 : -40, y: minPY - 20 - i * 24, born: t + i * 0.35, dir: i % 2 ? -1 : 1 }); break
        case 'plane': helpers.push({ k: 'plane', x: -60, y: Math.max(barY + 40, B.y - bh * 0.55), born: t, bombs: 0 }); break
        case 'zap': for (let i = 0; i < 4; i++) helpers.push({ k: 'zap', born: t + i * 0.4 }); break
        case 'talk':
          S.stun = Math.max(S.stun, t + 4); queue.length = 0; bullets.length = 0
          helpers.push({ k: 'talk', born: t }); say('Bueno... vale... igual me pasé con lo del cubo 😔', 3); break
        case 'quill': S.quill = t + 7; break
        case 'croissant': S.croissant = t + 6; beams.length = 0; walls.length = 0; zones.length = 0; say('Mais... ¿qué es esto? 🥐', 2); break
        case 'triple': S.triple = t + 10; break
        case 'stun': S.stun = Math.max(S.stun, t + 4); queue.length = 0; say('Sorry, teacher... 😳', 2.5); break
        case 'mega': S.mega = t + 5; break
      }
    }

    // ---------- control ----------
    let drag = null
    const onDown = (e) => {
      if (S.superAt) { const a = S.t - S.superAt; if (a >= CINE.charge && a < CINE.clash) { S.taps++; S.charge = Math.min(1, S.taps / 35); if (S.taps <= 60) S.score += 30 * S.mult; synth.tone(300 + Math.min(60, S.taps) * 18, 0.06, 'square', 0.05); burst(P.x + (fx.next() - 0.5) * 60, P.y - 20, ['#ffe066', '#fff', '#7fd3ff'], 4, 0.8) } return }
      if (drag) return; drag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, px: P.tx, py: P.ty }; try { cv.setPointerCapture(e.pointerId) } catch {} }
    const onMove = (e) => {
      if (!drag || e.pointerId !== drag.id) return
      if (Math.abs(e.clientX - drag.sx) + Math.abs(e.clientY - drag.sy) > 12) S.moved = true
      P.tx = clamp(drag.px + (e.clientX - drag.sx) * 1.2, 22, W - 22)
      P.ty = clamp(drag.py + (e.clientY - drag.sy) * 1.2, minPY, maxPY)
    }
    const onUp = (e) => { if (drag && e.pointerId === drag.id) drag = null }
    cv.addEventListener('pointerdown', onDown); cv.addEventListener('pointermove', onMove)
    cv.addEventListener('pointerup', onUp); cv.addEventListener('pointercancel', onUp)

    // ---------- escenarios ----------
    const scenes = {}
    function scene(p) {
      if (!scenes[p]) { const c = document.createElement('canvas'); c.width = W * dpr; c.height = H * dpr; const g = c.getContext('2d'); g.scale(dpr, dpr); paintEmbolio(g, p, { W, H, barY, ground: minPY - 26, minPY, maxPY }); scenes[p] = c }
      return scenes[p]
    }
    function drawBg(dt) {
      const g = ctx.createLinearGradient(0, 0, 0, H)
      const C = S.rage ? ['#2a0505', '#5a0a0a'] : [['#0b1433', '#2a1d55'], ['#3a0410', '#7a1024'], ['#071a2e', '#173d4f']][S.phase]
      g.addColorStop(0, C[0]); g.addColorStop(1, C[1]); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H)
      if (S.phase === 1) { // glóbulos de fondo
        for (const c of cells) {
          c.y += c.v * dt * slowK(); c.x += Math.sin(S.t + c.a) * 0.4; if (c.y > H + 20) { c.y = -20; c.x = fx.next() * W }
          ctx.fillStyle = 'rgba(200,30,50,.45)'; ctx.beginPath(); ctx.ellipse(c.x, c.y, c.r, c.r * 0.75, c.a, 0, 6.28); ctx.fill()
          ctx.fillStyle = 'rgba(120,0,20,.35)'; ctx.beginPath(); ctx.ellipse(c.x, c.y, c.r * 0.45, c.r * 0.3, c.a, 0, 6.28); ctx.fill()
        }
      }
      ctx.drawImage(scene(S.phase), 0, 0, W, H)
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
      if (S.rage) {
        ctx.save(); ctx.translate(B.x, B.y); ctx.rotate(S.t * 0.6); ctx.fillStyle = 'rgba(255,60,40,.12)'
        for (let i = 0; i < 12; i++) { ctx.rotate(Math.PI / 6); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-30, -H); ctx.lineTo(30, -H); ctx.fill() }
        ctx.restore()
      }
      if (S.phase !== 1) {
        ctx.fillStyle = 'rgba(255,255,255,.75)'
        for (const f of snow) { f.y += f.v * dt; f.x += Math.sin(S.t + f.w) * 0.3; if (f.y > H) { f.y = -4; f.x = fx.next() * W } ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.28); ctx.fill() }
      }
      if (S.slow > S.t) { ctx.fillStyle = 'rgba(127,211,255,.12)'; ctx.fillRect(0, 0, W, H) }
      if (S.pull > S.t) { // remolino de succión
        ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.lineWidth = 2
        for (let i = 0; i < 6; i++) { const yy = B.y + bh * 0.5 + ((S.t * 220 + i * 60) % (H - B.y)); ctx.beginPath(); ctx.moveTo(W * 0.2, yy); ctx.quadraticCurveTo(B.x, yy - 50, W * 0.8, yy); ctx.stroke() }
      }
    }
    function drawBoss() {
      const blink = S.t < S.bossInv && S.t > 3 && Math.floor(S.t * 12) % 2 === 0
      let set = art.boss[S.phase], rageImg = S.rage, sx = 1
      const m = S.morph, mk = m ? (S.t - m.at) / 1.2 : 2
      if (mk < 1) {
        sx = Math.cos(mk * Math.PI * 6); if (Math.abs(sx) < 0.06) sx = 0.06
        if (mk < 0.5) { set = art.boss[m.from]; rageImg = m.rage }
        ctx.fillStyle = `rgba(255,255,255,${0.35 * (1 - Math.abs(mk - 0.5) * 2)})`; ctx.beginPath(); ctx.arc(B.x, B.y, bw * (0.4 + mk * 0.5), 0, 6.28); ctx.fill()
      }
      if (S.oculto || (S.capa && mk < 0.5)) set = { normal: art.capucha.normal, hurt: art.capucha.hurt, rage: art.capucha.normal }
      const img = S.won ? set.hurt : rageImg ? set.rage : S.t < S.hurtFace ? set.hurt : set.normal
      let x = B.x, y = B.y, sc = 1
      const bump = 1 + 0.05 * Math.max(0, 1 - (S.t - S.bump) / 0.08)
      if (S.superAt && !S.boomed) { B.x += (W / 2 - B.x) * 0.06; const a = S.t - S.superAt; if (a > CINE.clash) { x += (fx.next() - 0.5) * 8; y += (fx.next() - 0.5) * 6 } if (a > CINE.charge) sc = 1 + Math.min(0.25, (a - CINE.charge) * 0.06) }
      if (S.boomed) { // se queda en una gotita llorona
        const k = Math.min(1, (S.t - S.boomAt) / 0.6); sc = 1 - k * 0.7; y += k * bh * 0.2 + Math.sin(S.t * 3) * 3
        if (k >= 1) { ctx.font = '14px system-ui'; ctx.fillText('💧', x + bw * 0.12, y + 4 + ((S.t * 40) % 20)) }
      }
      if (S.stun > S.t) { y += Math.sin(S.t * 20) * 2; ctx.font = '20px system-ui'; for (let i = 0; i < 3; i++) ctx.fillText('⭐', x + Math.cos(S.t * 4 + i * 2.1) * bw * 0.4, y - bh * 0.5 + Math.sin(S.t * 4 + i * 2.1) * 8) }
      const sheet = caras.sheet(img, bw * 1.2, bh * 1.2)
      if (sheet) {
        if (blink) ctx.globalAlpha = 0.5
        ctx.save(); ctx.translate(x, y); ctx.scale(sx * bump * sc, bump * sc); ctx.drawImage(sheet, -bw / 2, -bh / 2, bw, bh); ctx.restore()
      }
      ctx.globalAlpha = 1
      if (S.capa) { // la capucha sale volando
        const k = S.t - S.capa.at - 0.6, tela = caras.sheet(art.capucha.vacia, bw * 1.2, bh * 1.2)
        if (k > 2) S.capa = null
        else if (k > 0 && tela) { ctx.save(); ctx.globalAlpha = Math.min(1, (2 - k) * 1.5); ctx.translate(S.capa.x + k * W * 0.3, S.capa.y - Math.sin(Math.min(1, k) * Math.PI) * bh * 0.35 + k * k * H * 0.2); ctx.rotate(k * 2.6); ctx.scale(1 - k * 0.2, 1 - k * 0.2); ctx.drawImage(tela, -bw / 2, -bh / 2, bw, bh); ctx.restore() }
      }
      if (S.barrierOn && !S.won && !S.superAt) { // escudo del 8 %
        ctx.strokeStyle = `rgba(127,211,255,${0.6 + Math.sin(S.t * 6) * 0.2})`; ctx.lineWidth = 3; ctx.fillStyle = 'rgba(127,211,255,.12)'
        ctx.beginPath(); ctx.ellipse(x, y, bw * 0.62, bh * 0.6, 0, 0, 6.28); ctx.fill(); ctx.stroke()
        if (!allGot()) { ctx.font = '900 10px system-ui'; ctx.fillStyle = '#bfe9ff'; ctx.fillText(`ESCUDO · faltan ${ALLIES.length - Object.keys(S.got).length} amigos`, x, y - bh * 0.62) }
      }
    }
    function drawStrip() {
      const n = ALLIES.length, gap = 2, w = Math.min(26, (W - 28 - gap * (n - 1)) / n), x0 = (W - (w * n + gap * (n - 1))) / 2
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
      ALLIES.forEach((a, i) => {
        const x = x0 + i * (w + gap) + w / 2, got = S.got[a.k], pop = got ? Math.max(0, 1 - (S.t - S.newAt[a.k]) / 0.5) : 0
        ctx.fillStyle = got ? (allGot() ? `hsl(${(S.t * 120 + i * 25) % 360},80%,60%)` : 'rgba(125,255,176,.85)') : 'rgba(0,0,0,.45)'
        rr(ctx, x - w / 2, stripY - w / 2 - pop * 4, w, w, 6); ctx.fill()
        ctx.globalAlpha = got ? 1 : 0.28; cara(a, x, stripY - pop * 4, (w / 2 - 1.5) * (1 + pop * 0.6), { at: w / 2 - 1.5, ring: 'rgba(0,0,0,0)', back: got ? '#ffe9c4' : '#b9c3dd' }); ctx.globalAlpha = 1
      })
    }
    const ringPos = (i, a) => { const ang = -Math.PI / 2 + i * Math.PI * 2 / ALLIES.length + a * 0.8; return [P.x + Math.cos(ang) * Math.min(W * 0.4, 120), P.y - 26 + Math.sin(ang) * 58] }
    function drawSuperDim() { // oscurece el fondo durante la cinemática
      if (!S.superAt) return
      const a = S.t - S.superAt
      ctx.fillStyle = `rgba(5,0,15,${Math.min(0.55, a * 0.9) * (S.boomed ? Math.max(0, 1 - (S.t - S.boomAt) / 1.5) : 1)})`; ctx.fillRect(0, 0, W, H)
    }
    function drawSuper() {
      if (!S.superAt) return
      const t = S.t, a = t - S.superAt
      const spin = Math.max(0, a - CINE.charge)
      // aura de Piñita según la carga
      if (a > CINE.fly && !S.boomed) {
        const g = ctx.createRadialGradient(P.x, P.y - 10, 4, P.x, P.y - 10, 50 + S.charge * 50)
        g.addColorStop(0, 'rgba(255,240,150,.9)'); g.addColorStop(1, 'rgba(255,200,60,0)')
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(P.x, P.y - 10, 50 + S.charge * 50, 0, 6.28); ctx.fill()
      }
      // los 14 llegan volando y se colocan en corro
      ALLIES.forEach((al, i) => {
        const t0 = CINE.fly + i * 0.14, k = Math.min(1, (a - t0) / 0.35)
        if (k <= 0 || (S.boomed && t - S.boomAt > 3)) return
        const [rx, ry] = ringPos(i, spin)
        const ang = -Math.PI / 2 + i * Math.PI * 2 / ALLIES.length, sx = P.x + Math.cos(ang) * W, sy = P.y + Math.sin(ang) * H * 0.6
        const e = 1 - Math.pow(1 - k, 3), x = sx + (rx - sx) * e, y = sy + (ry - sy) * e
        cara(al, x, y, 18, { ring: `hsl(${i * 26},85%,55%)` })
        const age = a - t0 - 0.35
        if (age > 0 && age < 0.9) { ctx.globalAlpha = 1 - age / 0.9; ctx.font = '900 11px system-ui'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.7)'; ctx.fillStyle = '#fff'; ctx.strokeText(al.who, x, y - 24); ctx.fillText(al.who, x, y - 24); ctx.globalAlpha = 1 }
        if (a > CINE.clash && !S.boomed) { ctx.strokeStyle = `hsla(${i * 26},90%,60%,.5)`; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(P.x, P.y - 30); ctx.stroke() }
      })
      const big = (txt, y, col = '#ffe066', size = 20, x = W / 2) => { ctx.font = `900 ${size}px system-ui`; ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(0,0,0,.7)'; ctx.fillStyle = col; ctx.strokeText(txt, x, y); ctx.fillText(txt, x, y) }
      const ringTop = P.y - 26 - 58 - 18
      if (a > CINE.fly && a < CINE.charge) big('¡TEAM PIÑITA, AL COMPLETO!', ringTop - 16, '#7dffb0', 19)
      // carga a toques
      if (a >= CINE.charge && a < CINE.clash) {
        const pulse = 1 + Math.sin(t * 18) * 0.06
        ctx.save(); ctx.translate(W / 2, ringTop - 40); ctx.scale(pulse, pulse); big('👆 ¡TOCA SIN PARAR! 👆', 0, '#fff', 20, 0); ctx.restore()
        const bwid = Math.min(260, W - 60), bx = (W - bwid) / 2, by = ringTop - 22
        ctx.fillStyle = 'rgba(0,0,0,.6)'; rr(ctx, bx, by, bwid, 14, 7); ctx.fill()
        const gr = ctx.createLinearGradient(bx, 0, bx + bwid, 0); ['#ff5a6e', '#ffe066', '#7dffb0', '#7fd3ff', '#b48cff'].forEach((c, k) => gr.addColorStop(k / 4, c))
        ctx.fillStyle = gr; rr(ctx, bx + 2, by + 2, Math.max(10, (bwid - 4) * S.charge), 10, 5); ctx.fill()
        ctx.font = '900 10px system-ui'; ctx.fillStyle = '#1a1414'; ctx.fillText(`CARGA ${Math.min(100, Math.round(S.charge * 100))} %`, W / 2, by + 7.5)
      }
      // choque de rayos
      if (a >= CINE.clash && !S.boomed) {
        const k = Math.min(1, (a - CINE.clash) / (CINE.boom - CINE.clash))
        const top = B.y + bh * 0.25, mid = (P.y - 30 + top) / 2
        const cy = mid + (top - mid) * Math.pow(k, 1.5) * (0.6 + S.charge * 0.4) + Math.sin(t * 25) * 8 * (1 - k)
        const w = 26 + S.charge * 46
        ctx.fillStyle = 'rgba(255,30,40,.75)'; ctx.fillRect(B.x - 14, top, 28, cy - top) // rayo rojo de Embolioman
        ctx.fillStyle = 'rgba(255,200,200,.9)'; ctx.fillRect(B.x - 5, top, 10, cy - top)
        for (let j = 0; j < 6; j++) { ctx.fillStyle = `hsla(${(j * 60 + t * 500) % 360},90%,60%,.7)`; ctx.fillRect(P.x - w / 2 + j * w / 6, cy, w / 6, P.y - 30 - cy) }
        ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.fillRect(P.x - w / 6, cy, w / 3, P.y - 30 - cy)
        const g = ctx.createRadialGradient(P.x, cy, 2, P.x, cy, 40 + S.charge * 30); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,220,120,0)')
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(P.x, cy, 40 + S.charge * 30, 0, 6.28); ctx.fill()
        burst(P.x, cy, ['#fff', '#ffe066', '#ff5a6e', '#7fd3ff'], 2, 1.2)
        if (Math.floor(a * 8) !== S.clashTick) { S.clashTick = Math.floor(a * 8); synth.noise(0.12, 0.12, 3000 + k * 3000, 500); S.shake = Math.max(S.shake, 4 + k * 8) }
      }
      // tras la explosión: ondas, estrella de vuelta al árbol y regalos al podio
      if (S.boomed) {
        const b = t - S.boomAt
        for (let r = 0; r < 3; r++) { const k = (b - r * 0.15) / 0.9; if (k > 0 && k < 1) { ctx.strokeStyle = `rgba(255,255,255,${1 - k})`; ctx.lineWidth = 6 * (1 - k); ctx.beginPath(); ctx.arc(B.x, B.y, k * W, 0, 6.28); ctx.stroke() } }
        const sk = Math.min(1, Math.max(0, (b - 0.8) / 1.4)), e = sk * sk * (3 - 2 * sk)
        const sx = B.x, sy = B.y - bh * 0.4, tx = W / 2, ty = stripY + 30
        const x = sx + (tx - sx) * e, y = sy + (ty - sy) * e - Math.sin(e * Math.PI) * 40
        if (sk >= 1) { ctx.save(); ctx.translate(tx, ty); ctx.rotate(t * 0.8); ctx.fillStyle = 'rgba(255,224,102,.25)'; for (let i = 0; i < 10; i++) { ctx.rotate(Math.PI / 5); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-10, -70); ctx.lineTo(10, -70); ctx.fill() } ctx.restore() }
        ctx.font = `${28 + (sk >= 1 ? Math.sin(t * 6) * 3 : 0)}px system-ui`; ctx.fillText('⭐', x, y)
        if (sk >= 1 && !S.starSaid) { S.starSaid = true; sfx.star(); float(W / 2, ty + 30, '⭐ ¡La estrella vuelve al árbol!', '#ffe066', 15) }
        const pw = Math.min(46, W * 0.12), py = maxPY + 10
        for (let i = 0; i < 9; i++) {
          const k = Math.min(1, Math.max(0, (b - 1.6 - i * 0.18) / 0.9)); if (k <= 0) continue
          const px = W / 2 + [-pw, 0, pw][i % 3] + (Math.floor(i / 3) - 1) * 10, ph = [26, 38, 18][i % 3]
          const gx = B.x + (px - B.x) * k, gy = B.y + (py - ph - 12 - Math.floor(i / 3) * 12 - B.y) * k - Math.sin(k * Math.PI) * 80
          ctx.font = '20px system-ui'; ctx.fillText(['🎁', '🎀', '🎁'][i % 3], gx, gy)
        }
      }
    }
    function drawCredits() {
      if (!S.superAt) return
      const c = S.t - S.superAt - CINE.credits
      if (c < 0) return
      if (tapado) {
        caida(ctx, { W, H, c, barY, malo: art.vencido })
        const n = S.golpe || 0
        if (c >= GOLPES[n]) {
          S.golpe = n + 1
          if (n === 0) { synth.tone(220, 0.18, 'square', 0.05); synth.tone(165, 0.3, 'square', 0.05, null, 0.18) }
          if (n === 1) { synth.noise(1.6, 0.4, 260, 40); synth.tone(70, 1.6, 'sawtooth', 0.07); synth.tone(74, 1.6, 'sawtooth', 0.05) }
          if (n === 2) { synth.tone(1318, 0.12, 'triangle', 0.06); synth.tone(1760, 0.35, 'triangle', 0.06, null, 0.12) }
          if (n === 3) for (let i = 0; i < 6; i++) synth.noise(0.05, 0.14, 1400, 300, i * 0.11)
        }
      }
      else creditos(ctx, { W, H, c, barY, gente: ALLIES.map((a) => a.who), caras })
    }

    function drawBossBar() {
      const x = 14, w = W - 28
      ctx.font = '900 11px system-ui'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'
      ctx.fillStyle = S.rage ? '#ff8a6a' : '#fff'
      ctx.fillText(S.rage ? 'EMBOLIOMAN · ¡¡TROMBO TOTAL!!' : `${S.oculto ? '???' : 'EMBOLIOMAN'} · LADRÓN DEL PODIO`, x, barY + 1)
      ctx.textAlign = 'right'; ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillText(`FASE ${S.phase + 1}/3`, x + w, barY + 1)
      ctx.fillStyle = 'rgba(0,0,0,.5)'; rr(ctx, x, barY + 5, w, 10, 5); ctx.fill()
      const k = Math.max(0, S.hp / HP)
      ctx.fillStyle = S.rage ? (Math.floor(S.t * 8) % 2 ? '#ff3b3b' : '#ff9a6a') : ['#b48cff', '#ff5a6e', '#ffd23f'][S.phase]
      if (k > 0) { rr(ctx, x + 1, barY + 6, Math.max(8, (w - 2) * k), 8, 4); ctx.fill() }
      ctx.fillStyle = 'rgba(255,255,255,.55)'
      for (const m of [2 / 3, 1 / 3]) ctx.fillRect(x + w * m, barY + 5, 2, 10)
      ctx.fillStyle = '#7fd3ff'; ctx.fillRect(x + w * FLOOR, barY + 3, 2, 14)
    }
    function drawCroissant(x, y, a) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.lineCap = 'round'
      ctx.strokeStyle = '#a5601c'; ctx.lineWidth = 11; ctx.beginPath(); ctx.arc(0, 5, 9, 3.5, 5.92); ctx.stroke()
      ctx.strokeStyle = '#f0b25a'; ctx.lineWidth = 8; ctx.stroke()
      ctx.strokeStyle = '#b8701f'; ctx.lineWidth = 1.6; for (const q of [3.9, 4.45, 4.97, 5.5]) { ctx.beginPath(); ctx.moveTo(Math.cos(q) * 5, 5 + Math.sin(q) * 5); ctx.lineTo(Math.cos(q) * 13, 5 + Math.sin(q) * 13); ctx.stroke() }
      ctx.restore()
    }
    function drawBomb(x, y) {
      ctx.fillStyle = '#20202c'; ctx.beginPath(); ctx.arc(x, y, 9, 0, 6.28); ctx.fill(); ctx.fillRect(x - 3, y - 12, 6, 5)
      ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.arc(x - 3, y - 3, 2.4, 0, 6.28); ctx.fill()
      ctx.strokeStyle = '#d9b27a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y - 12); ctx.quadraticCurveTo(x + 2, y - 18, x + 6, y - 17); ctx.stroke()
      ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(x + 7, y - 17, 3 + Math.sin(S.t * 40), 0, 6.28); ctx.fill()
    }
    function drawPlane(x, y) { // el avión de Esther, con ella en la ventanilla
      ctx.save(); ctx.translate(x, y + Math.sin(S.t * 6) * 2)
      ctx.fillStyle = '#c8303f'; ctx.beginPath(); ctx.moveTo(-34, -4); ctx.lineTo(-46, -26); ctx.lineTo(-34, -26); ctx.lineTo(-20, -8); ctx.fill()
      ctx.fillStyle = '#f4f7ff'; ctx.beginPath(); ctx.moveTo(-42, -2); ctx.quadraticCurveTo(-20, -15, 18, -14); ctx.quadraticCurveTo(42, -12, 46, 1); ctx.quadraticCurveTo(38, 12, 10, 12); ctx.quadraticCurveTo(-24, 12, -42, -2); ctx.fill()
      ctx.fillStyle = '#c8303f'; ctx.fillRect(-26, 4, 60, 3); ctx.fillStyle = '#7fb6e8'; for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.arc(-22 + k * 9, -4, 2.6, 0, 6.28); ctx.fill() }
      ctx.fillStyle = '#b9c6da'; ctx.beginPath(); ctx.moveTo(-6, 5); ctx.lineTo(-22, 24); ctx.lineTo(-10, 24); ctx.lineTo(14, 6); ctx.fill()
      caras.face(ctx, 'esther', 25, -6, 12)
      ctx.restore()
    }
    function drawBullet(b) {
      if (S.croissant > S.t) { drawCroissant(b.x, b.y, b.rot || 0); return }
      ctx.save(); ctx.translate(b.x, b.y)
      switch (b.kind) {
        case 'gift': {
          ctx.rotate(b.rot); const blink = b.fuse - S.t < 0.35 && Math.floor(S.t * 20) % 2
          ctx.fillStyle = blink ? '#fff' : b.col; ctx.fillRect(-11, -9, 22, 18); ctx.fillStyle = '#fff'; ctx.fillRect(-2, -9, 4, 18); ctx.fillRect(-11, -2, 22, 4)
          ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(-4, -12, 4, 3, -0.5, 0, 6.28); ctx.ellipse(4, -12, 4, 3, 0.5, 0, 6.28); ctx.stroke(); break
        }
        case 'shard': ctx.fillStyle = b.col; ctx.beginPath(); ctx.arc(0, 0, 5, 0, 6.28); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-1.5, -1.5, 1.8, 0, 6.28); ctx.fill(); break
        case 'coal':
          ctx.rotate(b.rot); ctx.fillStyle = '#1c1c22'; ctx.beginPath(); ctx.moveTo(-10, -4); ctx.lineTo(-3, -10); ctx.lineTo(8, -7); ctx.lineTo(10, 4); ctx.lineTo(2, 10); ctx.lineTo(-8, 7); ctx.closePath(); ctx.fill()
          ctx.fillStyle = 'rgba(255,120,40,.7)'; ctx.beginPath(); ctx.arc(2, 1, 2.5, 0, 6.28); ctx.fill(); break
        case 'hat':
          ctx.rotate(b.rot); ctx.fillStyle = '#e0303f'; ctx.beginPath(); ctx.moveTo(-12, 6); ctx.lineTo(0, -14); ctx.lineTo(12, 6); ctx.fill()
          ctx.fillStyle = '#fff'; rr(ctx, -14, 4, 28, 7, 3); ctx.fill(); ctx.beginPath(); ctx.arc(0, -14, 4, 0, 6.28); ctx.fill(); break
        case 'cell': {
          const w = Math.sin(S.t * 5 + (b.wob || 0)) * 0.2
          ctx.rotate(w); ctx.fillStyle = '#d0182e'; ctx.beginPath(); ctx.ellipse(0, 0, 12, 9, 0, 0, 6.28); ctx.fill()
          ctx.fillStyle = '#8a0016'; ctx.beginPath(); ctx.ellipse(0, 0, 5.5, 3.5, 0, 0, 6.28); ctx.fill()
          ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.ellipse(-5, -4, 3, 1.6, -0.4, 0, 6.28); ctx.fill(); break
        }
        case 'clone': {
          ctx.fillStyle = b.flash > S.t ? '#fff' : '#c8102e'; ctx.beginPath(); ctx.arc(0, 0, 12, 0, 6.28); ctx.fill()
          ctx.fillStyle = '#111'; ctx.fillRect(-11, -5, 22, 6); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(-8, -3); ctx.lineTo(-2, -1); ctx.lineTo(-8, 0); ctx.fill(); ctx.beginPath(); ctx.moveTo(8, -3); ctx.lineTo(2, -1); ctx.lineTo(8, 0); ctx.fill()
          ctx.fillStyle = '#2a0008'; ctx.beginPath(); ctx.arc(0, 5, 3.5, 0, Math.PI); ctx.fill(); break
        }
      }
      ctx.restore()
    }
    function drawHazards() {
      for (const b of beams) {
        if (S.t < b.warn) {
          ctx.fillStyle = `rgba(255,60,80,${0.12 + 0.1 * Math.sin(S.t * 30)})`; ctx.fillRect(b.x - b.w / 2, 0, b.w, H)
          ctx.strokeStyle = 'rgba(255,90,110,.7)'; ctx.setLineDash([8, 6]); ctx.strokeRect(b.x - b.w / 2, barY + 20, b.w, H); ctx.setLineDash([])
          ctx.fillStyle = '#ff5a6e'; ctx.font = '900 30px system-ui'; ctx.fillText('⚠', b.x, minPY + 20)
        } else {
          const gr = ctx.createLinearGradient(b.x - b.w / 2, 0, b.x + b.w / 2, 0)
          gr.addColorStop(0, 'rgba(255,40,60,.2)'); gr.addColorStop(0.5, 'rgba(255,230,230,.95)'); gr.addColorStop(1, 'rgba(255,40,60,.2)')
          ctx.fillStyle = gr; ctx.fillRect(b.x - b.w / 2, B.y, b.w, H)
          ctx.fillStyle = '#ff2b3d'; ctx.fillRect(b.x - b.w / 2, B.y, 3, H); ctx.fillRect(b.x + b.w / 2 - 3, B.y, 3, H)
        }
      }
      for (const w of walls) {
        const seg = (x0, x1) => {
          if (x1 - x0 < 2) return
          ctx.fillStyle = '#7a0a1c'; rr(ctx, x0, w.y - 8, x1 - x0, 16, 8); ctx.fill()
          ctx.fillStyle = '#c8102e'; for (let x = x0 + 8; x < x1 - 4; x += 14) { ctx.beginPath(); ctx.arc(x, w.y + Math.sin(x + w.ph) * 2, 6, 0, 6.28); ctx.fill() }
          ctx.strokeStyle = 'rgba(255,220,220,.5)'; ctx.lineWidth = 1.5; ctx.beginPath(); for (let x = x0; x < x1; x += 10) { ctx.moveTo(x, w.y - 7); ctx.lineTo(x + 8, w.y + 7) } ctx.stroke()
        }
        seg(0, w.gx - w.gw / 2); seg(w.gx + w.gw / 2, W)
        ctx.font = '18px system-ui'; ctx.fillText('💨', w.gx, w.y)
      }
    }
    function drawZones() {
      for (const z of zones) {
        if (S.t < z.land) { // el cubo vuela hacia el sitio; abajo, el aviso
          const k = clamp(1 - (z.land - S.t) / 1.1, 0, 1)
          ctx.strokeStyle = 'rgba(190,255,250,.85)'; ctx.lineWidth = 3; ctx.setLineDash([7, 6]); ctx.beginPath(); ctx.ellipse(z.x, z.y, z.r, z.r * 0.6, 0, 0, 6.28); ctx.stroke(); ctx.setLineDash([])
          ctx.fillStyle = 'rgba(190,255,250,.18)'; ctx.beginPath(); ctx.ellipse(z.x, z.y, z.r * k, z.r * 0.6 * k, 0, 0, 6.28); ctx.fill()
          const bx = z.sx + (z.x - z.sx) * k, by = z.sy + (z.y - z.sy) * k - Math.sin(k * Math.PI) * 90
          ctx.save(); ctx.translate(bx, by); ctx.rotate(k * 7)
          ctx.fillStyle = '#3a7bd5'; ctx.beginPath(); ctx.moveTo(-11, -10); ctx.lineTo(11, -10); ctx.lineTo(8, 10); ctx.lineTo(-8, 10); ctx.fill()
          ctx.strokeStyle = '#ccd'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, -10, 10, Math.PI, 0); ctx.stroke()
          ctx.fillStyle = '#e8fffb'; ctx.fillRect(-9, -10, 18, 4); ctx.restore()
        } else {
          if (!z.hit) { z.hit = true; burst(z.x, z.y, ['#e8fffb', '#bff', '#7fd3ff'], 18, 1.1); synth.noise(0.3, 0.35, 5000, 600); S.shake = Math.max(S.shake, 5) }
          const fade = Math.min(1, (z.end - S.t) / 0.4)
          ctx.globalAlpha = fade
          ctx.fillStyle = 'rgba(200,255,245,.55)'; ctx.beginPath(); ctx.ellipse(z.x, z.y, z.r, z.r * 0.6, 0, 0, 6.28); ctx.fill()
          ctx.fillStyle = 'rgba(255,255,255,.7)'; for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.arc(z.x + Math.cos(S.t * 3 + k * 1.3) * z.r * 0.5, z.y + Math.sin(S.t * 4 + k) * z.r * 0.25, 3 + (k % 2) * 2, 0, 6.28); ctx.fill() }
          ctx.font = '900 10px system-ui'; ctx.fillStyle = '#0b4a44'; ctx.fillText('LEJÍA', z.x, z.y)
          ctx.globalAlpha = 1
        }
      }
    }
    function drawStork(x, y, dir, flap) {
      ctx.save(); ctx.translate(x, y); ctx.scale(dir * 0.8, 0.8)
      const a = Math.sin(flap) * 0.9
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(-4, 0, 20, 10, 0, 0, 6.28); ctx.fill()
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(12, -4); ctx.quadraticCurveTo(22, -10, 22, -18); ctx.stroke()
      ctx.beginPath(); ctx.arc(23, -20, 6, 0, 6.28); ctx.fill()
      ctx.fillStyle = '#ff8a3d'; ctx.beginPath(); ctx.moveTo(28, -22); ctx.lineTo(44, -17); ctx.lineTo(28, -17); ctx.fill()
      ctx.fillStyle = '#20202a'; ctx.beginPath(); ctx.moveTo(-8, -2); ctx.quadraticCurveTo(-6, -32 * a, 10, -38 * a); ctx.quadraticCurveTo(4, -14, 4, 0); ctx.fill()
      ctx.fillStyle = '#ffb3cf'; ctx.beginPath(); ctx.arc(30, 0, 7, 0, 6.28); ctx.fill()
      ctx.restore()
    }
    function drawHelpers() {
      const t = S.t
      for (let i = helpers.length - 1; i >= 0; i--) {
        const h = helpers[i], a = t - h.born
        if (a < 0) continue
        if (h.k === 'shell') { // artillería del capitán Mario: obús que cae en parábola sobre él
          const k = Math.min(1, a / 0.9), x = h.x + (B.x - h.x) * k, y = H + 20 + (B.y - H - 20) * k - Math.sin(k * Math.PI) * 120
          ctx.fillStyle = '#4a5a3a'; ctx.beginPath(); ctx.ellipse(x, y, 5, 9, Math.atan2(B.y - y, B.x - x) + Math.PI / 2, 0, 6.28); ctx.fill()
          ctx.fillStyle = 'rgba(255,200,80,.6)'; ctx.beginPath(); ctx.arc(x, y + 8, 3, 0, 6.28); ctx.fill()
          if (k >= 1) { helpers.splice(i, 1); hurt(9, B.x, B.y, true); burst(B.x + (fx.next() - 0.5) * bw * 0.5, B.y, ['#ffd23f', '#ff7a18', '#fff'], 12, 1.1); sfx.boom(); S.shake = Math.max(S.shake, 6); if (!h.said) float(B.x, B.y - 40, '🎖️ ¡Fuego!', '#c9e68a') }
          continue
        }
        if (h.k === 'firework') { // magia Disney de Mabel
          const k = Math.min(1, a / 0.7), x = h.x + (B.x - h.x) * k, y = H - (H - B.y) * k
          ctx.fillStyle = ['#ff9de2', '#ffe066', '#7fd3ff', '#b48cff'][i % 4]; ctx.beginPath(); ctx.arc(x, y, 4, 0, 6.28); ctx.fill()
          ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fillRect(x - 1, y + 4, 2, 14)
          if (k >= 1) { helpers.splice(i, 1); hurt(6, B.x, B.y, true); burst(x, y, ['#ff9de2', '#ffe066', '#7fd3ff', '#fff', '#b48cff'], 22, 1.4); synth.tone(1200 + fx.next() * 600, 0.2, 'sine', 0.05) }
          continue
        }
        if (h.k === 'cough') { // humo de Pablo alrededor de Embolioman
          if (a > 2.5) { helpers.splice(i, 1); continue }
          if (Math.floor(a * 4) !== h.n) { h.n = Math.floor(a * 4); hurt(3, B.x, B.y) }
          for (let k = 0; k < 7; k++) { const r = 18 + ((a * 30 + k * 13) % 30); ctx.fillStyle = `rgba(210,210,215,${0.55 - (r - 18) / 70})`; ctx.beginPath(); ctx.arc(B.x + Math.cos(k * 0.9 + a) * bw * 0.35, B.y + Math.sin(k * 1.3 + a) * bh * 0.3, r, 0, 6.28); ctx.fill() }
          continue
        }
        if (h.k === 'talk') { // Carmen media: corazones y daño mientras él reflexiona
          if (a > 4) { helpers.splice(i, 1); continue }
          if (Math.floor(a * 2) !== h.n) { h.n = Math.floor(a * 2); hurt(5, B.x, B.y, true); float(B.x + (fx.next() - 0.5) * bw, B.y - bh * 0.4, ['💬', '🤝', '❤️‍🩹'][h.n % 3], '#fff', 20) }
          continue
        }
        if (h.k === 'stork') { // vuelan hacia Embolioman y lo golpean
          const k = Math.min(1, a / 1.1), sx = h.dir > 0 ? -40 : W + 40
          const x = sx + (B.x - sx) * k, y = h.y + (B.y - h.y) * k - Math.sin(k * Math.PI) * 60
          drawStork(x, y, h.dir, t * 12 + i)
          if (k >= 1) { helpers.splice(i, 1); hurt(18, B.x, B.y, true); burst(B.x, B.y, ['#ffb3cf', '#a9d8ff', '#fff'], 16, 1.2); sfx.boom(); float(B.x, B.y - 30, '🍼 ¡Cigüeña!', '#ffb3cf') }
        } else if (h.k === 'plane') { // pasa por arriba y suelta bombas sobre él
          h.x = -60 + a * 260
          drawPlane(h.x, h.y)
          ctx.font = '700 9px system-ui'; ctx.fillStyle = '#fff'; ctx.fillText('ESTHER AIR', h.x, h.y + 34)
          if (h.bombs < 5 && Math.abs(h.x - B.x) < bw * 0.6 && a > h.bombs * 0.12) { h.bombs++; helpers.push({ k: 'bomb', x: h.x, y: h.y + 10, born: t }) }
          if (h.x > W + 60) helpers.splice(i, 1)
        } else if (h.k === 'bomb') {
          const y = h.y + a * a * 600
          drawBomb(h.x, y)
          if (y >= B.y - bh * 0.2) { helpers.splice(i, 1); hurt(12, h.x, y, true); burst(h.x, y, ['#ffd23f', '#ff7a18', '#fff'], 14, 1.2); sfx.boom(); S.shake = 8 }
        } else if (h.k === 'zap') {
          if (!h.hit) { h.hit = true; hurt(14, B.x, B.y, true); S.flash = 0.35; synth.noise(0.35, 0.3, 9000, 500); float(B.x, B.y - 40, '⚡ ¡Zas!', '#ffe066') }
          if (a > 0.25) { helpers.splice(i, 1); continue }
          ctx.strokeStyle = '#fff7a8'; ctx.lineWidth = 4; ctx.beginPath(); let x = B.x + (fx.next() - 0.5) * 40, y = 0; ctx.moveTo(x, y)
          while (y < B.y) { y += 24; x += (fx.next() - 0.5) * 30; ctx.lineTo(x, Math.min(y, B.y)) } ctx.stroke()
        }
      }
    }
    function drawPlayer() {
      const t = S.t, inv = t < S.inv && Math.floor(t * 14) % 2 === 0
      const pw = 46, ph = pw * 1.24
      const aligned = Math.abs(P.x - B.x) < bw * 0.42
      if (S.hose > t) { // chorro de la manguera de Antonio
        const top = aligned ? B.y + bh * 0.3 : 0
        ctx.strokeStyle = 'rgba(120,200,255,.85)'; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(P.x, P.y - 30)
        for (let y = P.y - 30; y > top; y -= 12) ctx.lineTo(P.x + Math.sin(y / 14 + t * 20) * 4, y); ctx.stroke()
        ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 3; ctx.stroke()
        caras.face(ctx, 'antonio', P.x - 36, P.y + 4, 15)
      }
      if (S.mega > t) { // rayo dorado de Miguel
        const top = aligned || Math.abs(P.x - B.x) < bw * 0.6 ? B.y : 0
        ctx.fillStyle = `rgba(255,210,63,${0.55 + Math.sin(t * 30) * 0.15})`; ctx.fillRect(P.x - 18, top, 36, P.y - 30 - top)
        ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.fillRect(P.x - 6, top, 12, P.y - 30 - top)
        const mg = caras.sheet(miguel, 54, 62); if (mg) ctx.drawImage(mg, P.x + 22, P.y - 70, 54, 62)
      }
      if (S.triple > t || S.double > t) { ctx.fillStyle = S.double > t ? 'rgba(255,157,226,.22)' : 'rgba(255,190,80,.22)'; ctx.beginPath(); ctx.arc(P.x, P.y, 34 + Math.sin(t * 12) * 3, 0, 6.28); ctx.fill() }
      const pi = caras.sheet(pina, pw, ph); if (!inv && pi) ctx.drawImage(pi, P.x - pw / 2, P.y - ph * 0.62, pw, ph)
      if (S.shield) { ctx.strokeStyle = 'rgba(127,211,255,.9)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(P.x, P.y, 34, 0, 6.28); ctx.stroke(); ctx.fillStyle = 'rgba(127,211,255,.15)'; ctx.fill() }
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(P.x, P.y + 4, 4, 0, 6.28); ctx.fill()
      ctx.strokeStyle = '#ff3b5c'; ctx.lineWidth = 2; ctx.stroke()
    }
    function drawToast() {
      const tt = S.toast; if (!tt || S.t - tt.at > 2.4) return
      const a = Math.min(1, (S.t - tt.at) * 6) * Math.min(1, (2.4 - (S.t - tt.at)) * 4)
      ctx.globalAlpha = a
      const w = Math.min(W - 24, 300), x = (W - w) / 2, y = barY + 20
      ctx.fillStyle = tt.a.k === 'mega' ? '#ffd23f' : '#fff'; rr(ctx, x, y, w, 40, 12); ctx.fill()
      cara(tt.a, x + 22, y + 20, 17, { ring: '#ffb3cf' }); ctx.textAlign = 'left'
      ctx.fillStyle = '#1a1414'; ctx.font = '900 13px system-ui'; ctx.fillText(`¡${tt.a.who} al rescate!`, x + 44, y + 13)
      ctx.font = '700 11px system-ui'; ctx.fillStyle = '#5a4a5a'; ctx.fillText(tt.a.txt, x + 44, y + 29)
      ctx.textAlign = 'center'; ctx.globalAlpha = 1
    }
    function drawHint() {
      if (S.moved || S.t < 2.8 || S.t > 12 || S.done) return
      const a = Math.min(1, (S.t - 2.8) * 2), x = P.x + Math.sin(S.t * 3) * 60
      ctx.globalAlpha = a * 0.9; ctx.font = '34px system-ui'; ctx.fillText('👆', x, P.y + 48)
      ctx.font = '900 14px system-ui'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.fillStyle = '#fff'
      const ty = Math.min(P.y + 86, H - 12); ctx.strokeText('Arrastra para moverte', W / 2, ty); ctx.fillText('Arrastra para moverte', W / 2, ty)
      ctx.globalAlpha = 1
    }
    function drawSpeech() {
      if (S.t > S.sayUntil || !S.sayText) return
      ctx.font = '800 13px system-ui'
      const maxW = Math.min(250, W * 0.7)
      const lines = wrap(ctx, S.sayText, maxW - 20)
      const w = Math.min(maxW, Math.max(...lines.map((l) => ctx.measureText(l).width)) + 22), h = lines.length * 17 + 14
      const x = clamp(B.x - w / 2, 8, W - w - 8), y = B.y + bh / 2 + 8
      ctx.fillStyle = S.rage ? '#ffb0a0' : '#fff'; rr(ctx, x, y, w, h, 12); ctx.fill()
      ctx.beginPath(); const tx = clamp(B.x, x + 16, x + w - 16); ctx.moveTo(tx - 8, y + 1); ctx.lineTo(tx, y - 10); ctx.lineTo(tx + 8, y + 1); ctx.fill()
      ctx.fillStyle = '#1a1414'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
      lines.forEach((l, i) => ctx.fillText(l, x + w / 2, y + 7 + 8.5 + i * 17))
    }

    if (T0) checkSuper()
    // ---------- bucle ----------
    let raf, last = performance.now()
    const loop = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now
      S.t += dt
      const t = S.t, sk = slowK()
      const secLeft = Math.max(0, TIME - t)
      if (Math.ceil(secLeft) !== lastSec && !S.done) { lastSec = Math.ceil(secLeft); setLeft(secLeft) }

      const amp = (W - bw) / 2 - 6
      const tx = W / 2 + Math.sin(t * (0.55 + S.phase * 0.12) * (S.rage ? 1.35 : 1) * (S.stun > t ? 0 : sk)) * amp * (0.55 + S.phase * 0.15)
      const ty = baseY + Math.sin(t * 1.7) * 6
      if (ini.final && !S.superAt && t > T0 + 1.2) superRef.current()
      if (t < 2.6 && !T0) { B.y = -bh + (baseY + bh) * Math.min(1, t / 2.2); B.x = W / 2 } else if (!S.won && S.stun < t) { B.x += (tx - B.x) * Math.min(1, dt * 3 * sk); B.y += (ty - B.y) * Math.min(1, dt * 3) }
      if (t > 0.6 && t < 0.7 && !S.sayText) say(frase('intro'), 3.2)

      if (!S.done) {
        if (S.phase === 0 && t >= PHASES[1].t) enterPhase(1)
        else if (S.phase === 1 && t >= PHASES[2].t) enterPhase(2)
        if (t >= S.nextAttack && t > S.bossInv - 0.4) nextAttack()
        for (let i = queue.length - 1; i >= 0; i--) if (queue[i].at <= t) { const q = queue[i]; queue.splice(i, 1); q.fn() }
        const since = t - S.lastHit
        S.mult = since >= 50 ? 3 : since >= 35 ? 2.5 : since >= 20 ? 2 : since >= 10 ? 1.5 : 1
        if (S.pull > t && !drag) P.ty = Math.max(minPY, P.ty - 70 * dt)
        if (S.pull > t && drag) P.ty = Math.max(minPY, P.ty - 45 * dt)
        P.x += (P.tx - P.x) * Math.min(1, dt * 16); P.y += (P.ty - P.y) * Math.min(1, dt * 16)
        if (S.superAt) { P.tx = W / 2; P.ty = maxPY - 14 }
        if (t > 2.6 && t >= nextShot && !S.superAt) {
          const tri = S.triple > t
          nextShot = t + (tri ? 0.12 : 0.14)
          for (const o of tri ? [-0.16, 0, 0.16] : [0]) shots.push({ x: P.x + o * 30, y: P.y - 30, vx: Math.sin(o) * 560 * sp, vy: -Math.cos(o) * 560 * sp, quill: S.quill > t, power: S.triple > t || S.quill > t })
        }
        // manguera y rayo dorado: daño continuo si estás debajo
        const dx = Math.abs(P.x - B.x)
        if (S.hose > t && dx < bw * 0.42) hurt(dt * 13, B.x, B.y + bh * 0.3)
        if (S.mega > t && dx < bw * 0.6) hurt(dt * 24, B.x, B.y + bh * 0.3, true)
        // amigos: cada pocos segundos cae uno (primero los que faltan; si se te escapa, vuelve luego)
        if (t >= S.nextDropAt && !S.superAt) { spawnDrop(); S.nextDropAt = t + (allGot() ? 13 : S.barrierOn ? 5 : 10.5) }
      }

      for (let i = shots.length - 1; i >= 0; i--) {
        const s = shots[i]
        if (s.quill) { const a = Math.atan2(B.y - s.y, B.x - s.x), sp2 = Math.hypot(s.vx, s.vy); s.vx += (Math.cos(a) * sp2 - s.vx) * Math.min(1, dt * 6); s.vy += (Math.sin(a) * sp2 - s.vy) * Math.min(1, dt * 6) }
        s.x += s.vx * dt; s.y += s.vy * dt
        if (s.y < -10 || s.x < -10 || s.x > W + 10) { shots.splice(i, 1); continue }
        // los clones se pueden destruir
        let hitClone = false
        for (const b of bullets) if (b.kind === 'clone' && Math.hypot(b.x - s.x, b.y - s.y) < b.r + 5) { b.hp--; b.flash = S.t + 0.08; hitClone = true; if (b.hp <= 0) { b.dead = true; S.score += 50 * S.mult; float(b.x, b.y - 16, `+${50 * S.mult}`); burst(b.x, b.y, ['#c8102e', '#fff'], 10) } break }
        if (hitClone) { shots.splice(i, 1); continue }
        const ex = (s.x - B.x) / (bw * 0.42), ey = (s.y - B.y) / (bh * 0.45)
        if (!S.done && ex * ex + ey * ey < 1) {
          shots.splice(i, 1)
          if (t < S.bossInv) { burst(s.x, s.y, ['#9fb8d8'], 2, 0.4); continue }
          const k = (S.slow > t || S.stun > t ? 3 : 1) * (s.power ? 3 : 1)
          hurt(SNOW * k, s.x, s.y)
          if (k === 1 && !S.got.mega && S.t - S.lastSnowSay > 14 && S.sayUntil < S.t && S.t > 6) { S.lastSnowSay = S.t; say(rng.pick(SAY.snow), 2) }
        }
      }
      for (let i = bullets.length - 1; i >= 0; i--) {
        const b = bullets[i]
        if (b.dead || (b.life && t > b.life)) { bullets.splice(i, 1); continue }
        const bd = dt * sk
        if (b.path) { // bumerán: va y vuelve
          const k = (t - b.born) / b.dur
          if (k >= 1) { bullets.splice(i, 1); continue }
          const e = Math.sin(k * Math.PI)
          b.x = b.sx + (b.tx - b.sx) * e + Math.sin(k * Math.PI * 2) * 60; b.y = b.sy + (b.ty - b.sy) * e
        } else {
          if (b.homing) { const a = Math.atan2(P.y - b.y, P.x - b.x); b.vx += Math.cos(a) * 160 * bd; b.vy += Math.sin(a) * 160 * bd; const v = Math.hypot(b.vx, b.vy), mx = 120 * sp * fast(); if (v > mx) { b.vx *= mx / v; b.vy *= mx / v } }
          if (b.ay) b.vy += b.ay * bd
          if (b.wob != null && b.kind === 'cell') b.x += Math.sin(t * 3 + b.wob) * 40 * bd
          b.x += b.vx * bd; b.y += b.vy * bd
        }
        b.rot += b.vr * bd
        if (b.kind === 'gift' && t >= b.fuse) { // explota en metralla
          bullets.splice(i, 1); burst(b.x, b.y, [b.col, '#fff'], 10); synth.noise(0.25, 0.3, 3000, 200)
          for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; bullets.push({ kind: 'shard', x: b.x, y: b.y, vx: Math.cos(a) * 150 * sp, vy: Math.sin(a) * 150 * sp, r: 6, rot: 0, vr: 0, col: b.col }) }
          continue
        }
        if (b.y > H + 30 || b.y < -80 || b.x < -40 || b.x > W + 40) { bullets.splice(i, 1); continue }
        if (S.croissant > t && Math.hypot(b.x - P.x, b.y - P.y) < b.r + 26) { bullets.splice(i, 1); const p = 20 * S.mult; S.score += p; float(b.x, b.y - 12, `🥐 +${p}`, '#ffd28a', 14); sfx.tap(); continue }
        if (Math.hypot(b.x - P.x, b.y - (P.y + 4)) < b.r + PR * 0.8) { bullets.splice(i, 1); playerHit() }
      }
      for (let i = beams.length - 1; i >= 0; i--) { const b = beams[i]; if (t > b.end) { beams.splice(i, 1); continue } if (t >= b.warn && Math.abs(P.x - b.x) < b.w / 2 + PR * 0.4) playerHit() }
      for (let i = walls.length - 1; i >= 0; i--) {
        const w = walls[i]; w.y += w.vy * dt * sk
        if (w.y > H + 20) { walls.splice(i, 1); continue }
        if (Math.abs(P.y + 4 - w.y) < 8 + PR && Math.abs(P.x - w.gx) > w.gw / 2 - PR * 0.6) playerHit()
      }
      for (let i = zones.length - 1; i >= 0; i--) {
        const z = zones[i]; if (t > z.end) { zones.splice(i, 1); continue }
        if (t >= z.land) { const dx = (P.x - z.x) / z.r, dy = (P.y + 4 - z.y) / (z.r * 0.6); if (dx * dx + dy * dy < 1) playerHit() }
      }
      for (let i = drops.length - 1; i >= 0; i--) {
        const d = drops[i]; d.vy = Math.min(d.vy + 160 * dt, 80 * sp); d.x = clamp(d.tx != null ? d.x + (d.tx - d.x) * Math.min(1, dt * 2.5) : d.x + d.vx * dt, 28, W - 28); d.y += d.vy * dt
        if (d.y > H + 20) { drops.splice(i, 1); continue }
        if (!S.done && Math.hypot(d.x - P.x, d.y - P.y) < 36) { drops.splice(i, 1); useAlly(d.ally) }
      }

      // pintar
      ctx.save()
      if (S.shake > 0.3) { ctx.translate((fx.next() - 0.5) * S.shake, (fx.next() - 0.5) * S.shake); S.shake *= Math.pow(0.02, dt) }
      drawBg(dt)
      drawSuperDim()
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
      drawHazards()
      drawZones()
      drawBoss()
      for (const s of shots) {
        if (s.quill) { ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(Math.atan2(s.vy, s.vx) + Math.PI / 4); ctx.font = '16px system-ui'; ctx.fillText('✒️', 0, 0); ctx.restore(); continue }
        ctx.fillStyle = S.triple > t ? '#ffd28a' : '#fff'; ctx.beginPath(); ctx.arc(s.x, s.y, 5, 0, 6.28); ctx.fill(); ctx.fillStyle = 'rgba(160,200,255,.5)'; ctx.beginPath(); ctx.arc(s.x + 1.5, s.y + 1.5, 2.5, 0, 6.28); ctx.fill()
      }
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
      for (const b of bullets) drawBullet(b)
      drawHelpers()
      for (const d of drops) {
        const pulse = Math.sin(t * 8) * 2
        ctx.fillStyle = d.ally.k === 'mega' ? 'rgba(255,210,63,.55)' : 'rgba(255,255,255,.3)'; ctx.beginPath(); ctx.arc(d.x, d.y, 25 + pulse, 0, 6.28); ctx.fill()
        cara(d.ally, d.x, d.y, 20)
        ctx.fillStyle = 'rgba(20,10,40,.8)'; ctx.beginPath(); ctx.arc(d.x + 17, d.y - 15, 9.5, 0, 6.28); ctx.fill(); ctx.font = '12px system-ui'; ctx.fillStyle = '#fff'; ctx.fillText(d.ally.ico, d.x + 17, d.y - 14)
        ctx.font = '900 10px system-ui'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.7)'; ctx.fillStyle = '#fff'; ctx.strokeText(d.ally.who, d.x, d.y + 32); ctx.fillText(d.ally.who, d.x, d.y + 32)
      }
      drawPlayer()
      drawSuper()
      drawHint()
      for (let i = parts.length - 1; i >= 0; i--) {
        const q = parts[i], a = (t - q.at) / q.life
        if (a > 1) { parts.splice(i, 1); continue }
        ctx.globalAlpha = 1 - a; ctx.fillStyle = q.c; ctx.beginPath(); ctx.arc(q.x + q.vx * (t - q.at), q.y + q.vy * (t - q.at) + 120 * (t - q.at) ** 2, q.r, 0, 6.28); ctx.fill()
      }
      ctx.globalAlpha = 1
      if (S.boomed && S.t - S.boomAt > 1.2 && fx.next() < 0.35) parts.push({ x: fx.next() * W, y: -5, vx: 0, vy: 80, at: t, life: 3, c: ['#ffd23f', '#ff5a6e', '#7dffb0', '#7fd3ff'][Math.floor(fx.next() * 4)], r: 4 })
      for (let i = floats.length - 1; i >= 0; i--) {
        const f = floats[i], a = (t - f.at) / 1.1
        if (a > 1) { floats.splice(i, 1); continue }
        ctx.globalAlpha = 1 - a * a; ctx.font = `900 ${f.size}px system-ui`; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.fillStyle = f.col
        ctx.strokeText(f.txt, f.x, f.y - a * 36); ctx.fillText(f.txt, f.x, f.y - a * 36)
      }
      ctx.globalAlpha = 1
      ctx.restore()
      drawBossBar()
      drawStrip()
      drawSpeech()
      drawToast()
      drawCredits()
      if (S.flash > 0) { ctx.fillStyle = `rgba(255,255,255,${Math.min(0.8, S.flash)})`; ctx.fillRect(0, 0, W, H); S.flash -= dt * 1.6 }

      const h = `${Math.round(S.score)}|${S.mult}`
      if (h !== lastHud) { lastHud = h; setHud({ score: S.score, mult: S.mult }) }

      if (!S.done && !S.superAt && t >= TIME) timeUp()
      if (S.done && t >= S.endAt) {
        const friends = Object.keys(S.got)
        setEnd({
          total: Math.round(S.score), won: S.won,
          rows: [
            ['💥 Daño a Embolioman', `${Math.round(S.won ? HP : S.dmg)} / ${HP}`],
            ['🤕 Golpes recibidos', S.hits],
            ['🛡️ Fases sin un rasguño', S.noHit],
            ['🍍 Team Piñita reunido', `${friends.length} / ${ALLIES.length}`],
            ['🌟 Súper ataque', S.won ? '¡Sí!' : 'No'],
            S.won ? ['🎁 Bonus: podio recuperado', `+${S.bonus}`] : ['😈 Vida que le queda', `${Math.ceil((S.hp / HP) * 100)}%`],
          ],
        })
        return
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(raf); music.stop(); clearTimeout(b0)
      cv.removeEventListener('pointerdown', onDown); cv.removeEventListener('pointermove', onMove)
      cv.removeEventListener('pointerup', onUp); cv.removeEventListener('pointercancel', onUp)
    }
  }, [started])

  if (!started) return (
    <Ready title={theme.gameName || `La venganza de ${tapado ? '???' : 'Embolioman'}`} icon={theme.icon || '🦹'} variant="night" music="mangas" stay={false} cover={tapado ? PORTADA_TAPADO : PORTADA} onGo={() => setStarted(true)}>
      {tapado ? <p><b>???</b> se ha llevado <b>los regalos del podio</b>. Gánale la primera fase y <b>verás quién hay debajo de la capucha</b>. Piñita sola no puede con él…</p>
        : <p><b>Embolioman</b>, el ex del grupo, ha vuelto y se ha llevado <b>los regalos del podio</b>. Piñita sola no puede con él…</p>}
      <p><b>Arrastra el dedo</b> para moverte. Tus bolas de nieve casi no le hacen nada: <b>coge a los 14 del Team Piñita</b> cuando caigan. Cada uno tiene su habilidad.</p>
      <p>Con los 14 reunidos y él al borde, se desbloquea el <b>SÚPER ATAQUE TEAM PIÑITA</b>. {tapado ? '¡Recupera los regalos!' : '¡Salva la Navidad!'}</p>
      <p><b>3 fases · 4 min.</b> Solo te daña lo que toque el <b>puntito</b> del centro.</p>
    </Ready>
  )
  return (
    <div className="pt-wrap">
      <div className="pt-hud"><HUD left={end ? 0 : left} total={TIME} score={hud.score} extra={<span className={`pill ${hud.mult > 1 ? 'fire' : ''}`}>🔥 x{hud.mult}</span>} /></div>
      <canvas ref={canvasRef} className="pt-canvas" />
      {banner && !end && <div className="phase-banner" key={banner.i}><small>{banner.i < 3 ? `FASE ${banner.i + 1}/3` : 'ÚLTIMO ESFUERZO'}</small>{banner.name}<span>{banner.desc}</span></div>}
      {superReady && !end && <button className="emb-super" onPointerDown={(e) => { e.stopPropagation(); superRef.current?.() }}>🌟 ¡SÚPER ATAQUE TEAM PIÑITA! 🌟</button>}
      {end && <Summary title={end.won ? (tapado ? '¡Embolioman ha caído! 🎉' : '¡Navidad salvada! 🎄') : 'Embolioman se escapa 😈'} rows={end.rows} total={end.total} onDone={() => onFinish(end.total)} />}
    </div>
  )
}
