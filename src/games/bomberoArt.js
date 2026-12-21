// Dibujos del juego del bombero (Antonio). Todo en canvas, estilo chibi; los personajes se guardan en caché.
import { drawHead, rr } from './paritorioArt'

const LINE = '#4a2f1d'
const circ = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fill() }
const ell = (g, x, y, a, b, rot = 0) => { g.beginPath(); g.ellipse(x, y, a, b, rot, 0, 6.2832) }
const blob = (g, x, y, a, b, fill, rot = 0, lw = 2.4) => { ell(g, x, y, a, b, rot); g.lineWidth = lw; g.strokeStyle = LINE; g.stroke(); g.fillStyle = fill; g.fill() }

function antlers(g, col, fake) {
  g.lineCap = 'round'; g.lineJoin = 'round'
  for (const [c, w] of [[LINE, 7.5], [col, 4.2]]) {
    g.strokeStyle = c; g.lineWidth = w
    for (const s of [-1, 1]) {
      g.beginPath(); g.moveTo(s * 8, -22); g.quadraticCurveTo(s * 13, -32, s * 19, -42)
      g.moveTo(s * 12.5, -31); g.lineTo(s * 23, -31); g.moveTo(s * 15.5, -37); g.lineTo(s * 10, -45); g.stroke()
    }
  }
  if (fake) { // diadema de bazar, con su etiqueta
    g.strokeStyle = '#e0283f'; g.lineWidth = 4; g.beginPath(); g.arc(0, -8, 19, Math.PI * 1.17, Math.PI * 1.83); g.stroke()
    g.save(); g.translate(23, -29); g.rotate(0.35); g.fillStyle = '#fff'; g.strokeStyle = LINE; g.lineWidth = 1.2
    rr(g, -2, 0, 15, 10, 2); g.fill(); g.stroke(); g.fillStyle = '#c4202f'; g.font = '900 8px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('1€', 5.5, 5.5); g.restore()
  }
}
function legs(g, col) {
  g.fillStyle = col; g.strokeStyle = LINE; g.lineWidth = 2
  for (const x of [-11, -4, 4, 11]) { rr(g, x - 3, 18, 6, 13, 2.5); g.stroke(); g.fill(); }
  g.fillStyle = '#3a2416'; for (const x of [-11, -4, 4, 11]) g.fillRect(x - 3, 28, 6, 3)
}
function scarf(g, a, b) {
  g.fillStyle = a; g.strokeStyle = LINE; g.lineWidth = 1.8; rr(g, -14, 3, 28, 7, 3.5); g.stroke(); g.fill()
  rr(g, 5, 7, 7, 13, 2.5); g.stroke(); g.fill(); g.fillStyle = b; for (const x of [-9, -1]) g.fillRect(x, 3.5, 4, 6); g.fillRect(5, 13, 7, 3)
}
const SCARF = [['#d8263c', '#fff'], ['#2f9a63', '#ffe066'], ['#2f6bd6', '#fff']]

function deer(g, v, mood) {
  const gold = v === 3, fur = gold ? '#f0b429' : ['#b97a42', '#a86a38', '#c98d55'][v % 3], light = gold ? '#fff0b8' : '#f3d9b4'
  legs(g, fur); blob(g, 0, 14, 17, 13, fur); g.fillStyle = light; ell(g, 0, 18, 9, 8); g.fill()
  antlers(g, gold ? '#fff0a0' : '#8a5a30')
  for (const s of [-1, 1]) { blob(g, s * 20, -13, 8, 4.6, fur, s * -0.35, 2); g.fillStyle = '#f5b9a8'; ell(g, s * 20, -13, 4.6, 2.3, s * -0.35); g.fill() }
  blob(g, 0, -9, 18.5, 16.5, fur)
  g.fillStyle = light; ell(g, 0, -1, 12, 8); g.fill()
  g.fillStyle = 'rgba(255,255,255,.18)'; ell(g, -6, -18, 7, 4, -0.4); g.fill()
  // ojos
  if (mood === 'happy') { g.strokeStyle = '#2a1a14'; g.lineWidth = 2.4; for (const s of [-1, 1]) { g.beginPath(); g.arc(s * 8, -10, 3.4, Math.PI * 1.1, Math.PI * 1.9); g.stroke() } }
  else {
    for (const s of [-1, 1]) {
      g.fillStyle = '#fff'; ell(g, s * 8, -12, 4.8, 5.6); g.fill(); g.fillStyle = '#2a1a14'; ell(g, s * 7.4, -11.4, 3.2, 4); g.fill(); g.fillStyle = '#fff'; circ(g, s * 7.4 - 1.1, -13, 1.3)
      g.strokeStyle = '#5a3a20'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(s * 5, -20); g.lineTo(s * 12, -18); g.stroke()
    }
  }
  g.fillStyle = '#ff3b4e'; circ(g, 0, -4, 4.4); g.fillStyle = 'rgba(255,255,255,.8)'; circ(g, -1.4, -5.4, 1.3)
  g.strokeStyle = '#6b3a22'; g.lineWidth = 1.8; g.beginPath()
  if (mood === 'happy') g.arc(0, 1, 3.6, 0.2, Math.PI - 0.2); else { g.moveTo(-4, 4); g.quadraticCurveTo(-2, 1.6, 0, 4); g.quadraticCurveTo(2, 6, 4, 3.6) }
  g.stroke()
  g.fillStyle = 'rgba(255,120,120,.4)'; ell(g, -12, -3, 3, 2); g.fill(); ell(g, 12, -3, 3, 2); g.fill()
  const sc = gold ? ['#fff', '#ffd23f'] : SCARF[v % 3]; scarf(g, sc[0], sc[1])
}

function wolf(g, sneaky) {
  const fur = sneaky ? '#a87245' : '#8791a3', light = sneaky ? '#ecd0a8' : '#dfe4ec'
  legs(g, fur); blob(g, 0, 14, 17, 13, fur); g.fillStyle = light; ell(g, 0, 18, 9, 8); g.fill()
  // orejas de pico (grises siempre: es la pista)
  for (const s of [-1, 1]) {
    g.beginPath(); g.moveTo(s * 9, -19); g.lineTo(s * 20, -34); g.lineTo(s * 20, -11); g.closePath(); g.lineJoin = 'round'; g.lineWidth = 4.4; g.strokeStyle = LINE; g.stroke(); g.fillStyle = '#6f7889'; g.fill()
    g.fillStyle = '#c98f98'; g.beginPath(); g.moveTo(s * 13, -20); g.lineTo(s * 18, -28); g.lineTo(s * 18, -14); g.fill()
  }
  g.save(); g.rotate(sneaky ? 0.05 : 0.16); antlers(g, '#b98a55', true); g.restore()
  blob(g, 0, -9, 18.5, 16.5, fur)
  g.beginPath(); g.moveTo(-15, -4); g.quadraticCurveTo(0, -16, 15, -4); g.quadraticCurveTo(10, 9, 0, 9); g.quadraticCurveTo(-10, 9, -15, -4); g.fillStyle = light; g.fill()
  for (const s of [-1, 1]) {
    g.fillStyle = '#ffe04a'; g.beginPath(); g.moveTo(s * 3.5, -9); g.quadraticCurveTo(s * 9, -17, s * 14, -13); g.quadraticCurveTo(s * 9, -7, s * 3.5, -9); g.fill()
    g.fillStyle = '#1c1210'; ell(g, s * 8.2, -11.2, 1.5, 3); g.fill()
    g.strokeStyle = '#2a2a33'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(s * 3, -13); g.lineTo(s * 14.5, -17.5); g.stroke()
  }
  // nariz de payaso con goma
  g.strokeStyle = 'rgba(40,20,20,.55)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-18, -6); g.lineTo(18, -6); g.stroke()
  g.fillStyle = '#ff3b4e'; circ(g, 0, -4.5, 4.8); g.fillStyle = 'rgba(255,255,255,.8)'; circ(g, -1.5, -6, 1.3)
  // sonrisa con colmillos
  g.fillStyle = '#4a1218'; g.beginPath(); g.moveTo(-9, 1.5); g.quadraticCurveTo(0, 11, 9, 1.5); g.quadraticCurveTo(0, 4.5, -9, 1.5); g.fill()
  g.fillStyle = '#fff'; for (const x of [-6, -2, 2, 6]) { g.beginPath(); g.moveTo(x - 1.7, 2.7); g.lineTo(x + 1.7, 2.7); g.lineTo(x, 7); g.fill() }
}

function boar(g, sneaky) {
  const fur = sneaky ? '#9c6338' : '#5f4636'
  legs(g, fur); blob(g, 0, 14, 19, 14, fur)
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 8, -20); g.lineTo(s * 19, -29); g.lineTo(s * 19, -11); g.closePath(); g.lineWidth = 4; g.strokeStyle = LINE; g.lineJoin = 'round'; g.stroke(); g.fillStyle = '#4b3528'; g.fill() }
  g.save(); g.rotate(-0.12); antlers(g, '#b98a55', true); g.restore()
  blob(g, 0, -8, 19, 16, fur)
  g.strokeStyle = '#2d1e15'; g.lineWidth = 2; for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(k * 4, -22); g.lineTo(k * 5, -28); g.stroke() }
  for (const s of [-1, 1]) { g.fillStyle = '#fff'; circ(g, s * 9, -11, 3.4); g.fillStyle = '#1c1210'; circ(g, s * 8.2, -10.6, 2) }
  g.strokeStyle = '#1c1210'; g.lineWidth = 3.4; g.beginPath(); g.moveTo(-14, -17); g.quadraticCurveTo(0, -12, 14, -17); g.stroke()
  blob(g, 0, 0, 10.5, 7.5, '#d79a8c'); g.fillStyle = '#5a2a26'; ell(g, -3.6, 0, 1.8, 2.8); g.fill(); ell(g, 3.6, 0, 1.8, 2.8); g.fill()
  g.fillStyle = '#fffbe9'; g.strokeStyle = LINE; g.lineWidth = 1.4
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 8, 6); g.quadraticCurveTo(s * 16, 5, s * 14, -5); g.quadraticCurveTo(s * 11, 1, s * 6, 2); g.closePath(); g.fill(); g.stroke() }
}

function elf(g, frame, boss) {
  const cloth = boss ? '#7a1530' : '#2f8a4e', dark = boss ? '#4d0c1e' : '#1f6338'
  g.strokeStyle = LINE; g.lineWidth = 2
  const k = frame ? 5 : -5
  for (const s of [-1, 1]) { // piernas a rayas y zapatos de punta
    const dx = s * 5 + (s * k) / 2
    g.fillStyle = '#fff'; rr(g, dx - 3, 14, 6, 13, 2); g.stroke(); g.fill(); g.fillStyle = '#d8263c'; g.fillRect(dx - 3, 17, 6, 3); g.fillRect(dx - 3, 23, 6, 3)
    g.fillStyle = dark; g.beginPath(); g.moveTo(dx - 4, 26); g.lineTo(dx + 9, 26); g.quadraticCurveTo(dx + 14, 24, dx + 12, 20); g.quadraticCurveTo(dx + 14, 32, dx - 4, 31); g.closePath(); g.stroke(); g.fill()
  }
  g.fillStyle = cloth; g.beginPath(); g.moveTo(-10, 1); g.lineTo(10, 1); g.lineTo(14, 18); g.lineTo(-14, 18); g.closePath(); g.stroke(); g.fill()
  g.fillStyle = '#3a2416'; g.fillRect(-12.5, 10, 25, 4); g.fillStyle = '#ffd23f'; g.fillRect(-3, 9, 6, 6)
  // antorcha
  g.strokeStyle = LINE; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(9, 5); g.lineTo(19, -3); g.stroke(); g.strokeStyle = cloth; g.lineWidth = 4.5; g.stroke()
  g.strokeStyle = '#6b4322'; g.lineWidth = 4; g.beginPath(); g.moveTo(18, 4); g.lineTo(23, -15); g.stroke()
  for (const s of [-1, 1]) { g.fillStyle = '#ffd9be'; g.beginPath(); g.moveTo(s * 13, -14); g.quadraticCurveTo(s * 27, -19, s * 26, -8 - 14); g.quadraticCurveTo(s * 24, -6, s * 13, -7); g.closePath(); g.lineWidth = 2; g.strokeStyle = LINE; g.stroke(); g.fill() }
  drawHead(g, 0, -11, 15, { hair: boss ? '#2a1a1a' : '#d9702b', style: 'short', eyes: 'angry', mouth: 'grit' })
  // gorro
  g.fillStyle = cloth; g.strokeStyle = LINE; g.lineWidth = 2; g.beginPath(); g.moveTo(-15.5, -18); g.quadraticCurveTo(-10, -38, 4, -40); g.quadraticCurveTo(18, -42, 20, -30); g.quadraticCurveTo(12, -34, 15.5, -18); g.closePath(); g.stroke(); g.fill()
  g.fillStyle = '#fff'; rr(g, -17, -22, 34, 7, 3.5); g.stroke(); g.fill(); g.fillStyle = '#ffd23f'; circ(g, 20, -29, 3.6)
  if (boss) { // corona de velas y bigotón
    for (const x of [-10, 0, 10]) { g.fillStyle = '#fffbe9'; g.fillRect(x - 2, -31, 4, 10); g.fillStyle = '#ff9a2b'; ell(g, x, -34, 2.6, 4.4); g.fill(); g.fillStyle = '#ffe98a'; ell(g, x, -33, 1.3, 2.4); g.fill() }
    g.strokeStyle = '#2a1a1a'; g.lineWidth = 3.4; g.beginPath(); g.moveTo(-10, -7); g.quadraticCurveTo(-4, -4, 0, -8); g.quadraticCurveTo(4, -4, 10, -7); g.stroke()
  }
}

const GIFT = [['#e0283f', '#ffe066'], ['#2f8a4e', '#fff'], ['#2f6bd6', '#ffd23f'], ['#8a4fd0', '#ffe066'], ['#f08a24', '#fff'], ['#e8518f', '#fff']]
function gift(g, i) {
  const [a, b] = GIFT[i % 6]
  g.strokeStyle = LINE; g.lineWidth = 2.2; g.fillStyle = a; rr(g, -15, -8, 30, 25, 3); g.stroke(); g.fill()
  g.fillStyle = 'rgba(0,0,0,.13)'; g.fillRect(5, -7, 9.5, 23)
  g.fillStyle = a; rr(g, -17.5, -14, 35, 9, 3); g.stroke(); g.fill(); g.fillStyle = 'rgba(255,255,255,.25)'; rr(g, -16, -13, 32, 3, 1.5); g.fill()
  g.fillStyle = b; g.fillRect(-3.4, -14, 6.8, 31)
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(0, -14); g.bezierCurveTo(s * 4, -27, s * 17, -26, s * 13, -17); g.quadraticCurveTo(s * 9, -13, 0, -14); g.stroke(); g.fillStyle = b; g.fill() }
  circ(g, 0, -15, 3.2)
}
function ash(g) {
  g.fillStyle = '#3a3440'; g.beginPath(); g.moveTo(-17, 17); g.quadraticCurveTo(-9, 4, 0, 9); g.quadraticCurveTo(9, 2, 17, 17); g.fill()
  g.fillStyle = '#57505f'; ell(g, -5, 13, 6, 3); g.fill(); g.fillStyle = '#ff7a2b'; circ(g, 4, 13, 1.4); circ(g, -9, 15, 1.1)
}
function logs(g) {
  g.strokeStyle = LINE; g.lineWidth = 2
  for (const [x, y, r] of [[-7, 2, 0.35], [7, 2, -0.35], [0, 4, 0]]) { g.save(); g.translate(x, y); g.rotate(r); g.fillStyle = '#5c3a20'; rr(g, -14, -4, 28, 8, 4); g.stroke(); g.fill(); g.fillStyle = '#c99a62'; circ(g, 12, 0, 3); g.restore() }
}
function truck(g) {
  g.strokeStyle = LINE; g.lineWidth = 2.4; g.lineJoin = 'round'
  g.fillStyle = '#c8202f'; rr(g, -58, -22, 116, 38, 6); g.stroke(); g.fill()
  rr(g, 24, -38, 34, 40, 7); g.stroke(); g.fill()
  g.fillStyle = '#bfe6ff'; rr(g, 30, -32, 22, 15, 4); g.stroke(); g.fill(); g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.moveTo(35, -32); g.lineTo(41, -32); g.lineTo(34, -17); g.lineTo(30, -17); g.fill()
  g.fillStyle = '#fff'; g.fillRect(-57, -4, 114, 6); g.fillStyle = '#ffd23f'; g.fillRect(-57, 2, 114, 3)
  g.fillStyle = '#9a1522'; for (const x of [-52, -28]) { rr(g, x, -18, 20, 11, 2); g.fill() }
  g.strokeStyle = '#e8edf5'; g.lineWidth = 3; g.beginPath(); g.moveTo(-54, -34); g.lineTo(20, -34); g.moveTo(-54, -27); g.lineTo(20, -27); for (let x = -50; x < 20; x += 11) { g.moveTo(x, -34); g.lineTo(x, -27) } g.stroke()
  for (const x of [-36, 36]) { g.fillStyle = '#2a2230'; circ(g, x, 17, 11); g.fillStyle = '#c9ced8'; circ(g, x, 17, 5) }
}

const DRAW = {
  deer0: (g) => deer(g, 0), deer1: (g) => deer(g, 1), deer2: (g) => deer(g, 2), gold: (g) => deer(g, 3),
  happy0: (g) => deer(g, 0, 'happy'), happy1: (g) => deer(g, 1, 'happy'), happy2: (g) => deer(g, 2, 'happy'), happyg: (g) => deer(g, 3, 'happy'),
  wolf: (g) => wolf(g, false), wolf2: (g) => wolf(g, true), boar: (g) => boar(g, false), boar2: (g) => boar(g, true),
  elf0: (g) => elf(g, 0), elf1: (g) => elf(g, 1), boss0: (g) => elf(g, 0, true), boss1: (g) => elf(g, 1, true),
  ash, logs, truck,
}
for (let i = 0; i < 6; i++) DRAW['gift' + i] = (g) => gift(g, i)

// Personajes en caché: se dibujan una vez en un lienzo aparte y luego se copian
export function makeSprites(dpr) {
  const cache = {}, k = dpr * 1.5
  return function sprite(ctx, name, x, y, s = 1, o = {}) {
    let c = cache[name]
    if (!c) {
      c = document.createElement('canvas'); c.width = 132 * k; c.height = 110 * k
      const g = c.getContext('2d'); g.scale(k, k); g.translate(66, 60)
      if (DRAW[name]) DRAW[name](g)
      else { g.font = '50px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#000'; g.fillText(name, 0, 0) }
      cache[name] = c
    }
    ctx.save(); ctx.translate(x, y); if (o.rot) ctx.rotate(o.rot); ctx.scale(s * (o.flip ? -1 : 1) * (o.sx || 1), s * (o.sy || 1))
    if (o.a != null) ctx.globalAlpha = Math.max(0, o.a)
    ctx.drawImage(c, -66, -60, 132, 110); ctx.restore()
  }
}

// Llama viva: tres capas que ondulan
export function drawFlame(ctx, x, y, h, t, seed = 0, loop = null) {
  const w = h * 0.62
  for (const [c, k] of [['#f2421b', 1], ['#ff8f1f', 0.74], ['#ffe066', 0.46]]) {
    const hh = h * k * (1 + 0.09 * Math.sin((loop == null ? t * 13 + seed : loop * 3) + k * 4)), ww = w * k, sw = Math.sin((loop == null ? t * 9 + seed * 2 : loop * 2) + k * 3) * ww * 0.2
    ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(x - ww * 0.5, y)
    ctx.bezierCurveTo(x - ww * 0.85, y - hh * 0.35, x - ww * 0.3 + sw * 0.4, y - hh * 0.5, x - ww * 0.28 + sw, y - hh * 0.78)
    ctx.quadraticCurveTo(x - ww * 0.1 + sw * 0.6, y - hh * 0.62, x + sw * 1.3, y - hh)
    ctx.quadraticCurveTo(x + ww * 0.18 + sw * 0.5, y - hh * 0.68, x + ww * 0.3 + sw * 0.8, y - hh * 0.72)
    ctx.bezierCurveTo(x + ww * 0.35 + sw * 0.4, y - hh * 0.45, x + ww * 0.85, y - hh * 0.35, x + ww * 0.5, y)
    ctx.quadraticCurveTo(x, y + hh * 0.12, x - ww * 0.5, y); ctx.fill()
  }
}

// La misma llama en 20 fotogramas ya pintados: con diez fuegos a la vez, dibujarla a trazos hundía los FPS en el móvil
export function makeFlames(dpr) {
  const N = 20, H0 = 90, CW = 112, CH = 114, c = document.createElement('canvas'); c.width = CW * 5 * dpr; c.height = CH * 4 * dpr
  const g = c.getContext('2d'); g.scale(dpr, dpr)
  for (let i = 0; i < N; i++) { g.save(); g.beginPath(); g.rect((i % 5) * CW, Math.floor(i / 5) * CH, CW, CH); g.clip(); drawFlame(g, (i % 5) * CW + CW / 2, Math.floor(i / 5) * CH + CH - 13, H0, 0, 0, i / N * Math.PI * 2); g.restore() }
  return (ctx, x, y, h, t, seed = 0) => {
    const i = ((Math.floor(t * 13 + seed * 3.7) % N) + N) % N, k = h / H0
    ctx.drawImage(c, (i % 5) * CW * dpr, Math.floor(i / 5) * CH * dpr, CW * dpr, CH * dpr, x - CW / 2 * k, y - (CH - 13) * k, CW * k, CH * k)
  }
}

// Antonio con su manguera. aim = ángulo de la boquilla
export function drawAntonio(ctx, x, y, s, o) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s)
  ctx.strokeStyle = LINE; ctx.lineWidth = 2.4; ctx.lineJoin = 'round'
  // manguera que sale del camión
  ctx.lineCap = 'round'
  for (const [c, w] of [['#5a3d10', 9], ['#e9b23a', 6]]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(-46, 32); ctx.bezierCurveTo(-34, 44, -26, 14, -4, 20); ctx.stroke() }
  ctx.strokeStyle = LINE; ctx.lineWidth = 2.4
  ctx.fillStyle = '#26324d'; for (const k of [-8, 8]) { rr(ctx, k - 6, 22, 12, 16, 3); ctx.stroke(); ctx.fill() }
  ctx.fillStyle = '#e0a92e'; ctx.fillRect(-14, 30, 12, 3); ctx.fillRect(2, 30, 12, 3)
  ctx.fillStyle = '#2f3f63'; ctx.beginPath(); ctx.moveTo(-19, 2); ctx.quadraticCurveTo(0, -5, 19, 2); ctx.lineTo(16, 27); ctx.lineTo(-16, 27); ctx.closePath(); ctx.stroke(); ctx.fill()
  ctx.fillStyle = '#ffe066'; ctx.fillRect(-17.4, 12, 34.8, 4); ctx.fillStyle = '#dfe6f0'; ctx.fillRect(-17, 16, 34, 2.4)
  ctx.fillStyle = '#ffe066'; ctx.fillRect(-2, 1, 4, 25)
  // brazos y boquilla
  ctx.save(); ctx.translate(0, 9); ctx.rotate(o.aim + Math.PI / 2)
  for (const k of [-1, 1]) {
    ctx.strokeStyle = LINE; ctx.lineWidth = 13; ctx.beginPath(); ctx.moveTo(k * 15, 0); ctx.quadraticCurveTo(k * 17, -14, k * 4, -20); ctx.stroke()
    ctx.strokeStyle = '#2f3f63'; ctx.lineWidth = 9.5; ctx.stroke()
  }
  ctx.strokeStyle = LINE; ctx.lineWidth = 2; ctx.fillStyle = '#c9ced8'; rr(ctx, -4.5, -42, 9, 24, 3); ctx.stroke(); ctx.fill(); ctx.fillStyle = '#e0283f'; rr(ctx, -6.5, -47, 13, 9, 3); ctx.stroke(); ctx.fill()
  ctx.fillStyle = '#ffd9be'; for (const k of [-1, 1]) { ctx.beginPath(); ctx.arc(k * 4, -21, 5, 0, 6.2832); ctx.stroke(); ctx.fill() }
  ctx.restore()
  drawHead(ctx, 0, -17, 19, { hair: '#2e1c12', style: 'short', acc: ['helmet'], eyes: o.eyes || 'open', mouth: o.mouth || 'smile', sweat: o.sweat, now: o.now })
  ctx.restore()
}

// Pueblo nevado de noche (se pinta una sola vez)
export function paintVillage(g, W, H, hz, giftsY) {
  let gr = g.createLinearGradient(0, 0, 0, hz + 20); gr.addColorStop(0, '#0a1236'); gr.addColorStop(0.6, '#22306b'); gr.addColorStop(1, '#5a5596')
  g.fillStyle = gr; g.fillRect(0, 0, W, hz + 30)
  for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(255,255,255,${0.25 + ((i * 37) % 60) / 100})`; const s = i % 9 ? 1 : 2; g.fillRect((i * 97.3) % W, (i * 41.7) % hz, s, s) }
  // luna
  const mx = W * 0.84, my = hz - 34
  gr = g.createRadialGradient(mx, my, 6, mx, my, 60); gr.addColorStop(0, 'rgba(255,248,214,.55)'); gr.addColorStop(1, 'rgba(255,248,214,0)'); g.fillStyle = gr; g.fillRect(mx - 60, my - 60, 120, 120)
  g.fillStyle = '#fff6d6'; circ(g, mx, my, 15); g.fillStyle = 'rgba(214,196,150,.5)'; circ(g, mx - 5, my - 3, 3); circ(g, mx + 5, my + 5, 2.2)
  // montañas
  g.fillStyle = '#39427f'; g.beginPath(); g.moveTo(0, hz + 10)
  for (const [x, y] of [[0, -14], [0.14, -46], [0.26, -20], [0.42, -58], [0.58, -22], [0.72, -44], [0.88, -16], [1, -34]]) g.lineTo(x * W, hz + y)
  g.lineTo(W, hz + 10); g.fill()
  g.fillStyle = '#cfd8f5'; for (const [x, y] of [[0.14, -46], [0.42, -58], [0.72, -44]]) { g.beginPath(); g.moveTo(x * W, hz + y); g.lineTo(x * W + 14, hz + y + 15); g.lineTo(x * W + 5, hz + y + 11); g.lineTo(x * W - 3, hz + y + 17); g.lineTo(x * W - 12, hz + y + 13); g.fill() }
  // bosque del fondo
  for (let i = 0; i < 26; i++) { const x = (i / 25) * W, h = 20 + ((i * 53) % 17); g.fillStyle = i % 2 ? '#1c3a4a' : '#234a55'; g.beginPath(); g.moveTo(x, hz + 6 - h); g.lineTo(x + 10, hz + 10); g.lineTo(x - 10, hz + 10); g.fill(); g.fillStyle = 'rgba(235,244,255,.7)'; g.beginPath(); g.moveTo(x, hz + 6 - h); g.lineTo(x + 4, hz + 15 - h); g.lineTo(x - 4, hz + 15 - h); g.fill() }
  // suelo nevado
  gr = g.createLinearGradient(0, hz, 0, H); gr.addColorStop(0, '#5566ac'); gr.addColorStop(0.4, '#7d92cf'); gr.addColorStop(1, '#b4c5ec')
  g.fillStyle = gr; g.beginPath(); g.moveTo(0, hz + 6); g.bezierCurveTo(W * 0.3, hz - 8, W * 0.6, hz + 14, W, hz + 2); g.lineTo(W, H); g.lineTo(0, H); g.fill()
  for (let i = 0; i < 7; i++) { const y = hz + 34 + i * (giftsY - hz) / 7.2; g.fillStyle = `rgba(255,255,255,${0.1 + i * 0.025})`; ell(g, ((i * 0.37 + 0.12) % 1) * W, y, W * 0.24, 9 + i); g.fill(); g.fillStyle = 'rgba(70,90,150,.09)'; ell(g, ((i * 0.61 + 0.5) % 1) * W, y + 16, W * 0.2, 7); g.fill() }
  // cabañas
  const cabin = (x, y, s, col) => {
    g.save(); g.translate(x, y); g.scale(s, s)
    g.fillStyle = 'rgba(40,50,100,.25)'; ell(g, 0, 17, 34, 6); g.fill()
    g.fillStyle = col; g.strokeStyle = '#3a2416'; g.lineWidth = 2; rr(g, -24, -12, 48, 28, 2); g.stroke(); g.fill()
    g.strokeStyle = 'rgba(0,0,0,.18)'; for (const k of [-4, 4, 11]) { g.beginPath(); g.moveTo(-24, k); g.lineTo(24, k); g.stroke() }
    g.fillStyle = '#5c3a20'; g.fillRect(10, -38, 9, 14); g.fillStyle = '#fff'; g.fillRect(8.5, -40, 12, 4)
    g.fillStyle = '#f4f8ff'; g.strokeStyle = '#7b8cc0'; g.beginPath(); g.moveTo(-31, -10); g.lineTo(0, -36); g.lineTo(31, -10); g.quadraticCurveTo(24, -5, 17, -10); g.quadraticCurveTo(9, -4, 1, -10); g.quadraticCurveTo(-8, -4, -15, -10); g.quadraticCurveTo(-24, -5, -31, -10); g.fill(); g.stroke()
    g.shadowColor = '#ffc845'; g.shadowBlur = 10; g.fillStyle = '#ffd66b'; g.fillRect(-18, -5, 11, 10); g.fillRect(8, -5, 11, 10); g.shadowBlur = 0
    g.strokeStyle = '#5c3a20'; g.lineWidth = 1.4; for (const k of [-12.5, 13.5]) { g.beginPath(); g.moveTo(k, -5); g.lineTo(k, 5); g.moveTo(k - 5.5, 0); g.lineTo(k + 5.5, 0); g.stroke() }
    g.fillStyle = '#7a3b1e'; rr(g, -5, 0, 10, 16, 3); g.fill(); g.fillStyle = '#ffd23f'; circ(g, 3, 9, 1)
    const L = ['#ff5a6e', '#ffe066', '#7dffb0', '#7fd3ff']; for (let k = 0; k < 9; k++) { g.fillStyle = L[k % 4]; circ(g, -26 + k * 6.5, -8 + (k % 2) * 2, 1.6) }
    g.restore()
  }
  cabin(W * 0.17, hz + 14, 0.95, '#a8643a'); cabin(W * 0.55, hz + 6, 0.72, '#8f5230')
  // pinos en los bordes
  const pine = (x, y, s) => {
    g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = 'rgba(40,50,100,.2)'; ell(g, 0, 2, 18, 5); g.fill()
    g.fillStyle = '#5c3a20'; g.fillRect(-3, -8, 6, 10)
    for (let k = 0; k < 3; k++) { const yy = -8 - k * 13, w = 20 - k * 5; g.fillStyle = k % 2 ? '#2c7a55' : '#256b4a'; g.beginPath(); g.moveTo(0, yy - 22); g.lineTo(w, yy); g.quadraticCurveTo(0, yy + 5, -w, yy); g.fill(); g.fillStyle = 'rgba(245,250,255,.9)'; g.beginPath(); g.moveTo(0, yy - 22); g.lineTo(w * 0.42, yy - 13); g.quadraticCurveTo(0, yy - 9, -w * 0.42, yy - 13); g.fill() }
    g.restore()
  }
  const mid = (hz + giftsY) / 2
  pine(W * 0.03, hz + 44, 0.8); pine(W * 0.97, hz + 50, 0.85); pine(W * 0.985, mid + 34, 1.05); pine(W * 0.012, mid + 52, 1.1)
  // charca helada, valla y muñeco de nieve
  { const x = W * 0.36, y = hz + (giftsY - hz) * 0.46; g.fillStyle = 'rgba(225,240,255,.55)'; ell(g, x, y, W * 0.17, 15); g.fill(); g.fillStyle = '#8fc4ee'; ell(g, x, y + 1, W * 0.155, 12); g.fill(); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x - 30, y - 1); g.lineTo(x - 12, y - 5); g.moveTo(x - 4, y + 5); g.lineTo(x + 24, y); g.stroke() }
  g.strokeStyle = '#5a3a24'; g.lineWidth = 3; g.lineCap = 'round'
  for (const [x0, x1, y] of [[W * 0.66, W * 0.9, hz + 24]]) { g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y + 3); g.moveTo(x0, y - 8); g.lineTo(x1, y - 5); g.stroke(); for (let x = x0; x <= x1 + 1; x += (x1 - x0) / 5) { g.beginPath(); g.moveTo(x, y - 13); g.lineTo(x, y + 7); g.stroke(); g.fillStyle = '#fff'; circ(g, x, y - 14, 3) } }
  { const x = W * 0.8, y = giftsY - 58; g.save(); g.translate(x, y); g.fillStyle = 'rgba(40,50,100,.2)'; ell(g, 0, 16, 18, 5); g.fill(); g.fillStyle = '#f7fbff'; g.strokeStyle = '#8fa3d6'; g.lineWidth = 1.5; for (const [yy, r] of [[4, 14], [-15, 10]]) { g.beginPath(); g.arc(0, yy, r, 0, 6.2832); g.fill(); g.stroke() }
    g.fillStyle = '#2a2230'; circ(g, -3.5, -17, 1.5); circ(g, 3.5, -17, 1.5); circ(g, 0, 1, 1.5); circ(g, 0, 7, 1.5); g.fillRect(-9, -26, 18, 3); g.fillRect(-6, -35, 12, 10); g.fillStyle = '#ff8a2b'; g.beginPath(); g.moveTo(0, -15); g.lineTo(9, -12.5); g.lineTo(0, -12); g.fill(); g.fillStyle = '#d8263c'; g.fillRect(-9, -8, 18, 4); g.restore() }
  // zona de los regalos: alfombra y cartel
  g.fillStyle = 'rgba(60,80,140,.16)'; ell(g, W / 2, giftsY + 18, W * 0.52, 15); g.fill()
  g.fillStyle = '#b3162a'; rr(g, 8, giftsY + 11, W - 16, 13, 6); g.fill(); g.strokeStyle = '#ffd66b'; g.lineWidth = 1.6; rr(g, 11, giftsY + 13.5, W - 22, 8, 4); g.stroke()
}
