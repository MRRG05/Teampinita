// Los tres mapas, pintados una vez por tamaño de pantalla. El dibujo sigue más allá del tablero (720 × 1000) para llenar cualquier pantalla.
import { MAPAS } from './datos'
import { INK, cad, el, ll, tr } from './arte'
import { camino } from './motor'

const { PI, sin, cos, hypot, max } = Math, TAU = PI * 2
const azar = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647 }
const AX = 620, AY = 420 // lo que se pinta de más por cada lado
const mancha = (c, x, y, rx, ry, col, a = 1) => { c.save(); c.translate(x, y); c.scale(1, ry / rx); const g = c.createRadialGradient(0, 0, 0, 0, 0, rx); g.addColorStop(0, col); g.addColorStop(1, `${col.slice(0, 7)}00`); c.globalAlpha = a; c.fillStyle = g; c.fillRect(-rx, -rx, rx * 2, rx * 2); c.restore() }
const sombra = (c, x, y, rx, ry, a = 0.24) => { el(c, x, y, rx, ry); c.fillStyle = `rgba(20,16,50,${a})`; c.fill() }
const lineas = (c, mapa, w, col, dash) => { c.strokeStyle = col; c.lineWidth = w; c.setLineDash(dash || []); for (const v of camino(mapa)) { c.beginPath(); v.xs.forEach((x, i) => c[i ? 'lineTo' : 'moveTo'](x, v.ys[i])); c.stroke() } c.setLineDash([]) }
const lejos = (mapa, x, y, l) => camino(mapa).every((v) => { for (let i = 0; i < v.xs.length; i += 4) if (hypot(v.xs[i] - x, v.ys[i] - y) < l) return false; return true })
const reparte = (r, n, f) => { for (let i = 0; i < n; i++) f(-AX + r() * (720 + AX * 2), -AY + r() * (1000 + AY * 2), i) }

// ---------- cosas sueltas ----------
function pino(c, x, y, k = 1, nieve = 1) {
  c.save(); c.translate(x, y); c.scale(k, k); cad(c); sombra(c, 8, 4, 34, 12); c.beginPath(); c.roundRect(-5, -10, 10, 16, 2); ll(c, '#6b4224', INK, 2.200)
  for (const [yy, w, h, q] of [[-4, 32, 34, '#1d6b45'], [-22, 26, 32, '#23805a'], [-40, 19, 32, '#2b9468']]) {
    const d = `M0 ${yy - h}L${w} ${yy}Q${w * 0.72} ${yy + 6} ${w * 0.45} ${yy + 1}Q${w * 0.2} ${yy + 8} 0 ${yy + 2}Q${-w * 0.2} ${yy + 8} ${-w * 0.45} ${yy + 1}Q${-w * 0.72} ${yy + 6} ${-w} ${yy}z`; tr(c, d, q, INK, 2.200)
    c.save(); c.clip(new Path2D(d)); c.fillStyle = 'rgba(0,20,40,.2)'; c.fillRect(4, yy - h, w, h + 12); c.restore()
    if (nieve) tr(c, `M0 ${yy - h + 1}L${w * 0.56} ${yy - h * 0.45}Q${w * 0.36} ${yy - h * 0.33} ${w * 0.24} ${yy - h * 0.47}Q${w * 0.06} ${yy - h * 0.25} ${-w * 0.12} ${yy - h * 0.45}Q${-w * 0.34} ${yy - h * 0.28} ${-w * 0.56} ${yy - h * 0.45}z`, '#fff')
  }
  c.restore()
}
function farola(c, x, y) { c.save(); c.translate(x, y); cad(c); sombra(c, 4, 2, 12, 4); tr(c, 'M0 0V-46', null, INK, 6); tr(c, 'M0 0V-46', null, '#3c4658', 3); c.beginPath(); c.roundRect(-7, -62, 14, 17, 4); ll(c, '#ffe9a0', INK, 2.200); tr(c, 'M-9 -62L0 -70L9 -62z', '#3c4658', INK, 1.800); c.restore(); mancha(c, x, y - 54, 46, 46, '#ffe59a', 0.5) }
function banco(c, x, y) { c.save(); c.translate(x, y); sombra(c, 2, 8, 30, 7); for (const s of [-20, 20]) { c.beginPath(); c.roundRect(s - 3, -4, 6, 13, 1); ll(c, '#3c4658', INK, 1.600) } for (const [yy, q] of [[-16, '#c98a4b'], [-9, '#b87838'], [-1, '#d9a066']]) { c.beginPath(); c.roundRect(-27, yy, 54, 6, 2); ll(c, q, INK, 1.700) } c.beginPath(); c.roundRect(-25, -19, 50, 5, 2.500); ll(c, '#fff', INK, 1.400); c.restore() }
function muneco(c, x, y, k = 1) { c.save(); c.translate(x, y); c.scale(k, k); cad(c); sombra(c, 4, 4, 26, 9); el(c, 0, -10, 21, 18); ll(c, '#fff', INK, 2.200); el(c, 0, -36, 15, 14); ll(c, '#fff', INK, 2.200); mancha(c, 8, -8, 14, 14, '#a9c3ea', 0.6); for (const s of [-1, 1]) { el(c, s * 5, -38, 1.900); ll(c, INK) } tr(c, 'M0 -35L12 -32L0 -31z', '#ff8a2b', INK, 1.300); tr(c, 'M-14 -25Q0 -17 14 -25L13 -19Q0 -12 -13 -19z', '#d3283f', INK, 1.700); tr(c, 'M8 -21L13 -4L5 -5L3 -19z', '#b3172e', INK, 1.500); tr(c, 'M-12 -47H12M-9 -48V-62H9V-48z', '#2b2430', INK, 3); tr(c, 'M-20 -14L-34 -26M20 -14L34 -28', null, '#6b4224', 3); c.restore() }
function roca(c, x, y, k = 1, q = '#a9b2c2') { c.save(); c.translate(x, y); c.scale(k, k); sombra(c, 3, 6, 20, 7); tr(c, 'M-17 6Q-20 -6 -8 -11Q4 -17 13 -8Q21 0 16 7Q0 12 -17 6z', q, INK, 2); tr(c, 'M-12 -3Q-6 -11 4 -10', null, 'rgba(255,255,255,.75)', 3); c.restore() }
function mata(c, x, y, k, q, flor) { c.save(); c.translate(x, y); c.scale(k, k); cad(c); tr(c, 'M0 0Q-3 -7 -8 -9M0 0V-12M0 0Q3 -7 8 -9', null, q, 2.600); if (flor) for (const [a, b] of [[-8, -10], [0, -13], [8, -10]]) { el(c, a, b, 2.300); ll(c, flor) } c.restore() }
function letrero(c, x, y, t, k = 1, q = '#c98a4b') { c.save(); c.translate(x, y); c.scale(k, k); c.font = '400 15px Lilita, system-ui'; const ls = t.split('|'), w = max(...ls.map((s) => c.measureText(s).width)) + 20, h = ls.length * 16 + 10; sombra(c, 2, 4, 26, 6); for (const s of [-1, 1]) { c.beginPath(); c.roundRect(s * w * 0.32 - 3, -12, 6, 16, 1); ll(c, '#8a5a2b', INK, 1.800) } c.beginPath(); c.roundRect(-w / 2, -12 - h, w, h, 4); ll(c, q, INK, 2.400); c.fillStyle = '#fff6df'; c.textAlign = 'center'; c.textBaseline = 'middle'; ls.forEach((s, i) => c.fillText(s, 0, -h - 4 + i * 16 + 2)); c.restore() }
function farolillo(c, x, y, q, k = 1) { c.save(); c.translate(x, y); c.scale(k, k); tr(c, 'M0 -11V-7', null, '#3a2010', 1.400); el(c, 0, 0, 8, 7.500); const g = c.createRadialGradient(0, 0, 0, 0, 0, 9); g.addColorStop(0, '#fff8d8'); g.addColorStop(1, q); ll(c, g, 'rgba(40,10,20,.7)', 1.200); tr(c, 'M-5 -5.500Q-2.500 0 -5 5.500M5 -5.500Q2.500 0 5 5.500M0 -7.500V7.500', null, 'rgba(120,30,20,.28)', 1); c.restore() }
const tira = (c, x0, y0, x1, y1, cae, n) => { c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + cae * 2, x1, y1); c.strokeStyle = 'rgba(40,16,20,.75)'; c.lineWidth = 1.600; c.stroke(); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, u = 1 - t; farolillo(c, u * u * x0 + 2 * u * t * (x0 + x1) / 2 + t * t * x1, u * u * y0 + 2 * u * t * ((y0 + y1) / 2 + cae * 2) + t * t * y1 + 10, ['#ff5d5d', '#ffc93a', '#4fc46a', '#4fa5ff', '#ff86c0'][i % 5]) } }

// ---------- Parque de los Pinos ----------
function pinos(c, r) {
  const g = c.createLinearGradient(0, -AY, 0, 1000 + AY); g.addColorStop(0, '#dfeefa'); g.addColorStop(0.5, '#cfe3f3'); g.addColorStop(1, '#bcd5ec'); c.fillStyle = g; c.fillRect(-AX, -AY, 720 + AX * 2, 1000 + AY * 2)
  reparte(r, 90, (x, y) => mancha(c, x, y, 60 + r() * 90, 30 + r() * 40, r() < 0.5 ? '#ffffff' : '#9fc0e2', 0.5)); reparte(r, 46, (x, y) => mancha(c, x, y, 40 + r() * 50, 20 + r() * 20, '#8fbf77', 0.5))
  reparte(r, 190, (x, y) => mata(c, x, y, 0.6 + r() * 0.5, r() < 0.5 ? '#5e9a5a' : '#7fae6a')); reparte(r, 500, (x, y) => { el(c, x, y, 1.300 + r() * 1.600); c.fillStyle = 'rgba(255,255,255,.9)'; c.fill() })
  cad(c); c.save(); c.translate(0, 6); lineas(c, 'pinos', 82, 'rgba(50,70,120,.22)'); c.restore(); lineas(c, 'pinos', 84, '#ffffff'); lineas(c, 'pinos', 74, '#8a6440'); lineas(c, 'pinos', 68, '#c69a68'); lineas(c, 'pinos', 50, '#d3a977'); lineas(c, 'pinos', 24, 'rgba(255,233,196,.28)')
  for (const v of camino('pinos')) for (let i = 8; i < v.xs.length; i += 5) { const o = (r() - 0.5) * 54, x = v.xs[i] - sin(v.as[i]) * o, y = v.ys[i] + cos(v.as[i]) * o; el(c, x, y, 1.500 + r() * 2.600, 1.200 + r() * 1.600); c.fillStyle = r() < 0.5 ? 'rgba(110,72,36,.4)' : 'rgba(255,240,214,.55)'; c.fill() }
  for (const v of camino('pinos')) for (let i = 4; i < v.xs.length; i += 11) for (const s of [-1, 1]) { const o = s * (38 + r() * 3), x = v.xs[i] - sin(v.as[i]) * o, y = v.ys[i] + cos(v.as[i]) * o; if (lejos('pinos', x, y, 35)) { el(c, x, y, 6 + r() * 3, 4 + r() * 2); ll(c, '#fff', 'rgba(110,140,190,.55)', 1.200) } }
  // el estanque helado
  sombra(c, 336, 250, 62, 42, 0.15); el(c, 330, 242, 60, 42); ll(c, '#fff', '#8fb0d2', 2); el(c, 330, 242, 50, 33); const a = c.createLinearGradient(290, 210, 370, 275); a.addColorStop(0, '#a9dcf5'); a.addColorStop(1, '#5fb0dd'); ll(c, a, '#3d86b8', 2); cad(c); tr(c, 'M300 236L322 228M318 256L352 244M346 228L362 224', null, 'rgba(255,255,255,.85)', 3); tr(c, 'M330 262L338 250L332 240L342 232', null, 'rgba(255,255,255,.5)', 1.400)
}
const pinosAlto = [[60, 275, 1], [680, 456, 0.95], [330, 470, 0.95], [60, 676, 1.02], [690, 76, 1.05], [60, 54, 0.95], [690, 814, 0.92], [40, 985, 0.95]]
function pinosEncima(c, r) {
  const t = pinosAlto.map(([x, y, k]) => [y, () => pino(c, x, y, k)]); t.push([72, () => banco(c, 250, 60)], [74, () => farola(c, 462, 82)], [672, () => muneco(c, 385, 672, 0.98)], [660, () => 0])
  for (let i = 0; i < 150; i++) { const x = -AX + r() * (720 + AX * 2), y = -AY + r() * (1000 + AY * 2); if (x > -34 && x < 754 && y > -10 && y < 1050) continue; if (!lejos('pinos', x, y, 62)) continue; t.push([y, () => (r() < 0.86 ? pino(c, x, y, 0.85 + r() * 0.5) : roca(c, x, y, 1 + r() * 0.4, '#b9c4d6'))]) }
  t.push([104, () => letrero(c, 92, 100, 'Parque de|los Pinos', 0.92)]); t.sort((a, b) => a[0] - b[0]).forEach((q) => q[1]())
}

// ---------- Matalascañas ----------
function playa(c, r) {
  const g = c.createLinearGradient(0, -AY, 720, 1000 + AY); g.addColorStop(0, '#ffe9bd'); g.addColorStop(0.55, '#f8d89a'); g.addColorStop(1, '#efc680'); c.fillStyle = g; c.fillRect(-AX, -AY, 720 + AX * 2, 1000 + AY * 2)
  reparte(r, 90, (x, y) => mancha(c, x, y, 70 + r() * 80, 18 + r() * 24, r() < 0.5 ? '#fff3d2' : '#d9a860', 0.45)); cad(c)
  reparte(r, 190, (x, y) => { const w = 14 + r() * 22; tr(c, `M${x} ${y}q${w / 2} -5 ${w} 0t${w} 0`, null, 'rgba(190,140,70,.28)', 2) }); reparte(r, 500, (x, y) => { el(c, x, y, 1 + r() * 1.300); c.fillStyle = r() < 0.5 ? 'rgba(150,100,50,.35)' : 'rgba(255,255,255,.7)'; c.fill() })
  // el mar, con las olas que llegan
  const orilla = (o, k) => { const p = new Path2D(); p.moveTo(-AX, -AY); for (let y = -AY; y <= 1000 + AY; y += 12) p.lineTo(62 + o + sin(y / 62 + k) * 11 + sin(y / 23 + k * 2) * 4, y); p.lineTo(-AX, 1000 + AY); p.closePath(); return p }
  tr(c, orilla(34, 0.4), 'rgba(176,128,66,.3)'); tr(c, orilla(22, 0.2), '#ffffff'); const m = c.createLinearGradient(-260, 0, 84, 0); m.addColorStop(0, '#0e6fae'); m.addColorStop(0.6, '#1f9ccb'); m.addColorStop(1, '#7fe0e0'); tr(c, orilla(12, 0), m); tr(c, orilla(-14, 1.2), null, 'rgba(255,255,255,.55)', 3.500); tr(c, orilla(-48, 2.6), null, 'rgba(255,255,255,.32)', 3)
  for (let i = 0; i < 120; i++) { const x = -AX + r() * (AX + 40), y = -AY + r() * (1000 + AY * 2), w = 8 + r() * 16; tr(c, `M${x} ${y}q${w / 2} -4 ${w} 0`, null, 'rgba(255,255,255,.4)', 2.200) }
  // la pasarela de tablas
  c.save(); c.translate(3, 7); lineas(c, 'playa', 74, 'rgba(110,70,30,.35)'); c.restore(); lineas(c, 'playa', 76, INK); lineas(c, 'playa', 72, '#8a5a30')
  const v = camino('playa')[0]
  for (let i = 0; i < v.xs.length; i += 3) { c.save(); c.translate(v.xs[i], v.ys[i]); c.rotate(v.as[i]); c.beginPath(); c.roundRect(-5.600, -33, 11.200, 66, 1.500); const k = r(); c.fillStyle = k < 0.3 ? '#d9a468' : k < 0.65 ? '#cf9657' : '#e3b47c'; c.fill(); c.strokeStyle = 'rgba(90,52,20,.55)'; c.lineWidth = 1.200; c.stroke(); c.fillStyle = 'rgba(80,45,18,.6)'; for (const y of [-28, 28]) { el(c, 0, y, 1.300); c.fill() } if (k < 0.16) tr(c, `M-1 -14q3 8 0 16`, null, 'rgba(110,64,26,.45)', 1.200); c.restore() }
}
function sombrilla(c, x, y, a, b, k = 1) { c.save(); c.translate(x, y); c.scale(k, k); sombra(c, 10, 8, 34, 14); el(c, 0, -6, 32, 27); ll(c, a, INK, 2.400); c.save(); el(c, 0, -6, 32, 27); c.clip(); c.fillStyle = b; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(0, -12); c.arc(0, -12, 50, (i * TAU) / 4, (i * TAU) / 4 + TAU / 8); c.closePath(); c.fill() } mancha(c, -10, -18, 24, 18, '#ffffff', 0.5); c.restore(); el(c, 0, -12, 3.400); ll(c, '#fff', INK, 1.500); c.restore() }
function toalla(c, x, y, g, a, b) { c.save(); c.translate(x, y); c.rotate(g); c.beginPath(); c.roundRect(-13, -25, 26, 50, 3); ll(c, a, 'rgba(60,30,20,.6)', 1.600); c.fillStyle = b; for (const q of [-18, -6, 6, 18]) c.fillRect(-12, q - 2, 24, 4); c.restore() }
function playaEncima(c, r) {
  const t = []
  // la torre almenara caída, El Tapón, en el agua
  t.push([440, () => { c.save(); c.translate(6, 440); el(c, 4, 6, 50, 14); ll(c, 'rgba(255,255,255,.75)'); c.rotate(-0.08); tr(c, 'M-34 2Q-31 -38 -23 -64H21Q31 -36 35 2Q0 14 -34 2z', '#c99a68', INK, 2.800); tr(c, 'M-27 -46H-4M4 -52H25M-31 -28H-10M0 -30H29M-32 -12H4M14 -12H33', null, 'rgba(90,52,24,.5)', 2.200); tr(c, 'M-23 -64Q0 -72 21 -64Q0 -56 -23 -64z', '#e6c08e', INK, 2.400); mancha(c, 18, -20, 26, 46, '#5a3218', 0.4); tr(c, 'M-34 3Q-18 10 0 8T35 2', null, '#fff', 3.400); c.restore() }])
  t.push([405, () => { sombra(c, 391, 414, 42, 14); c.save(); c.translate(388, 404); for (const [x, h] of [[-26, 30], [26, 30], [0, 44]]) { c.beginPath(); c.roundRect(x - 13, -h, 26, h + 6, 2); ll(c, '#eec07a', INK, 2.200); for (const q of [-9, 0, 9]) { c.beginPath(); c.roundRect(x + q - 3, -h - 6, 6, 8, 1); ll(c, '#eec07a', INK, 1.600) } } c.beginPath(); c.arc(0, 4, 8, PI, 0); c.closePath(); ll(c, '#8a5a30', INK, 1.800); tr(c, 'M0 -50V-68L16 -62L0 -56', '#d3283f', INK, 1.800); c.restore() }])
  t.push([62, () => sombrilla(c, 350, 62, '#ff5d5d', '#fff', 0.84)], [792, () => sombrilla(c, 330, 792, '#2f9a55', '#fff', 0.8)], [826, () => { sombra(c, 628, 846, 52, 16); c.save(); c.translate(622, 838); c.beginPath(); c.roundRect(-36, -34, 72, 36, 3); ll(c, '#eef6ff', INK, 2.400); c.fillStyle = '#58b8e0'; c.fillRect(-35, -12, 70, 12); tr(c, 'M-44 -34L-34 -58H34L44 -34z', '#e0a94e', INK, 2.400); cad(c); for (let x = -36; x <= 36; x += 9) tr(c, `M${x} -35L${x * 0.85} -56`, null, 'rgba(120,76,20,.5)', 1.600); c.fillStyle = '#20366e'; c.font = '400 13px Lilita, system-ui'; c.textAlign = 'center'; c.fillText('Chiringuito', 0, -18); c.restore() }])
  for (const [x, y, k] of [[700, 300, 1], [706, 545, 0.8], [90, 985, 0.9], [560, 975, 0.9], [300, 985, 1]]) t.push([y, () => mata(c, x, y, k * 1.900, '#8a9a4a', '#ffe27a')])
  t.push([0, () => { toalla(c, 400, 92, 0.5, '#58b8e0', '#fff'); toalla(c, 372, 816, -0.6, '#ff8fb5', '#fff'); toalla(c, 690, 748, 0.2, '#ffc93a', '#d3283f') }], [700, () => { c.save(); c.translate(418, 612); sombra(c, 3, 9, 12, 4); el(c, 0, 0, 11); ll(c, '#fff', INK, 1.800); c.save(); el(c, 0, 0, 10); c.clip(); for (const [a, q] of [[0, '#ff5d5d'], [2.1, '#3f9bff'], [4.2, '#ffc93a']]) { c.beginPath(); c.moveTo(0, -2); c.arc(0, -2, 16, a, a + 1.05); c.fillStyle = q; c.fill() } c.restore(); c.restore() }])
  for (let i = 0; i < 46; i++) { const x = 780 + r() * (AX - 80), y = -AY + r() * (1000 + AY * 2); t.push([y, () => (r() < 0.5 ? mata(c, x, y, 1.500 + r(), '#8a9a4a') : r() < 0.6 ? pino(c, x, y, 1.100, 0) : sombrilla(c, x, y, ['#ff5d5d', '#3f9bff', '#ffc93a'][i % 3], '#fff'))]) }
  t.push([1040, () => letrero(c, 585, 64, 'Matalascañas', 1, '#3a86b8')]); t.sort((a, b) => a[0] - b[0]).forEach((q) => q[1]())
}

// ---------- la Feria de noche ----------
function feria(c, r) {
  const g = c.createLinearGradient(0, -AY, 0, 1000 + AY); g.addColorStop(0, '#d98f3e'); g.addColorStop(1, '#c47a30'); c.fillStyle = g; c.fillRect(-AX, -AY, 720 + AX * 2, 1000 + AY * 2)
  reparte(r, 110, (x, y) => mancha(c, x, y, 50 + r() * 90, 24 + r() * 34, r() < 0.5 ? '#f0b562' : '#a35f22', 0.5)); reparte(r, 700, (x, y) => { el(c, x, y, 1 + r() * 1.500); c.fillStyle = r() < 0.5 ? 'rgba(90,46,14,.4)' : 'rgba(255,226,160,.5)'; c.fill() })
  cad(c); lineas(c, 'feria', 82, 'rgba(70,30,10,.35)'); lineas(c, 'feria', 78, '#efe2cf'); lineas(c, 'feria', 70, '#6d6478'); lineas(c, 'feria', 66, '#857b92')
  for (const v of camino('feria')) for (let i = 0; i < v.xs.length; i += 3) for (let j = -2; j <= 2; j++) { const o = j * 12.500 + ((i / 3) % 2 ? 3 : -3), x = v.xs[i] - sin(v.as[i]) * o, y = v.ys[i] + cos(v.as[i]) * o; c.save(); c.translate(x, y); c.rotate(v.as[i]); c.beginPath(); c.roundRect(-5, -5.400, 10, 10.800, 2.600); c.fillStyle = ['#9b91a8', '#8f859d', '#a89db4', '#837a92'][(i * 7 + j * 3 + 20) % 4]; c.fill(); c.restore() }
  reparte(r, 260, (x, y) => { c.save(); c.translate(x, y); c.rotate(r() * 6); c.fillStyle = ['#ff5d5d', '#ffc93a', '#4fc46a', '#4fa5ff', '#ff86c0'][Math.floor(r() * 5)]; c.globalAlpha = 0.8; c.fillRect(-2, -1, 5, 2.600); c.restore() })
}
function caseta(c, x, y, q, n, k = 1) {
  c.save(); c.translate(x, y); c.scale(k, k); sombra(c, 4, 6, 72, 12, 0.35); c.beginPath(); c.rect(-62, -54, 124, 58); ll(c, '#fff3da', INK, 2.600); c.save(); c.beginPath(); c.rect(-61, -53, 122, 56); c.clip(); c.fillStyle = q; for (let i = -60; i < 62; i += 20) c.fillRect(i, -54, 10, 60); c.restore()
  c.beginPath(); c.moveTo(-27, 4); c.lineTo(-27, -34); c.quadraticCurveTo(0, -50, 27, -34); c.lineTo(27, 4); c.closePath(); const g = c.createLinearGradient(0, -46, 0, 4); g.addColorStop(0, '#fff2b8'); g.addColorStop(1, '#ffb347'); ll(c, g, INK, 2.400); tr(c, 'M-27 -34Q-20 -12 -27 2M27 -34Q20 -12 27 2', null, q, 6)
  tr(c, 'M-70 -52L0 -92L70 -52z', '#fff3da', INK, 2.600); c.save(); c.clip(new Path2D('M-70 -52L0 -92L70 -52z')); c.fillStyle = q; for (let i = -70; i < 72; i += 20) { c.beginPath(); c.moveTo(0, -94); c.lineTo(i, -50); c.lineTo(i + 10, -50); c.closePath(); c.fill() } c.restore(); tr(c, 'M-70 -52L0 -92L70 -52z', null, INK, 2.600)
  c.beginPath(); c.roundRect(-34, -66, 68, 15, 4); ll(c, '#7a1020', INK, 2); c.fillStyle = '#ffe27a'; c.font = '400 11.500px Lilita, system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(n, 0, -58); c.restore()
}
const LUCES = []
function feriaEncima(c, r) {
  LUCES.length = 0
  const filas = [[-90, '#d3283f', 'El Albero'], [60, '#2f9a55', 'Los Trece'], [200, '#3f7fd0', 'La Racha'], [520, '#d3283f', 'El Costal'], [660, '#2f9a55', 'La Gamba'], [810, '#3f7fd0', 'El Tema 14']]
  for (const [x, q, n] of filas) { caseta(c, x, 104, q, n, 0.98); LUCES.push([x, 84, 92, '#ffb85a']) } for (let i = -3; i < 9; i++) { const x = i * 148 - 20; caseta(c, x, -70, ['#d3283f', '#2f9a55', '#3f7fd0'][(i + 9) % 3], 'Team Piñita', 0.98); LUCES.push([x, -92, 90, '#ffb85a']) }
  // la portada
  c.save(); c.translate(360, 112); sombra(c, 0, 6, 80, 12, 0.35); for (const s of [-1, 1]) { c.beginPath(); c.roundRect(s * 50 - 15, -86, 30, 90, 3); ll(c, '#fff3da', INK, 2.600); c.fillStyle = '#d3283f'; for (const y of [-78, -56, -34, -12]) c.fillRect(s * 50 - 13, y, 26, 9); tr(c, `M${s * 50 - 18} -86L${s * 50} -116L${s * 50 + 18} -86z`, '#2f9a55', INK, 2.400) } tr(c, 'M-36 -40Q-34 -76 0 -78Q34 -76 36 -40L28 -40Q26 -66 0 -67Q-26 -66 -28 -40z', '#ffc93a', INK, 2.400); tr(c, 'M-35 -86Q0 -126 35 -86z', '#fff3da', INK, 2.600); c.fillStyle = '#7a1020'; c.font = '400 16px Lilita, system-ui'; c.textAlign = 'center'; c.fillText('FERIA', 0, -91); for (let i = 0; i < 15; i++) { const a = PI + (i / 14) * PI; el(c, cos(a) * 33, -44 + sin(a) * 34, 2.600); ll(c, '#fffbe0', '#b97a06', 0.800) } c.restore(); LUCES.push([360, 50, 130, '#ffd27a'])
  // la noria
  c.save(); c.translate(360, 548); sombra(c, 0, 54, 52, 12, 0.4); cad(c); tr(c, 'M0 0L-30 56M0 0L30 56', null, INK, 9); tr(c, 'M0 0L-30 56M0 0L30 56', null, '#e9eef5', 5); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + 0.2; c.beginPath(); c.moveTo(0, 0); c.lineTo(cos(a) * 46, sin(a) * 46); c.strokeStyle = INK; c.lineWidth = 4; c.stroke(); c.strokeStyle = '#fff3da'; c.lineWidth = 2; c.stroke() } el(c, 0, 0, 46); ll(c, null, INK, 7); el(c, 0, 0, 46); ll(c, null, '#ff86c0', 3.600); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + 0.2, x = cos(a) * 46, y = sin(a) * 46; c.beginPath(); c.roundRect(x - 8, y - 2, 16, 13, 4); ll(c, ['#ff5d5d', '#ffc93a', '#4fc46a', '#4fa5ff'][i % 4], INK, 2); tr(c, `M${x - 9} ${y - 2}Q${x} ${y - 13} ${x + 9} ${y - 2}z`, '#fff3da', INK, 1.800) } el(c, 0, 0, 7); ll(c, '#ffc93a', INK, 2.200); c.restore(); LUCES.push([360, 548, 130, '#ff9fd0'])
  for (const [x, y] of [[50, 400], [670, 400]]) { c.save(); c.translate(x, y); sombra(c, 2, 4, 30, 8, 0.35); for (const s of [-20, 20]) { c.beginPath(); c.roundRect(s - 2.500, -34, 5, 38, 1); ll(c, '#8a5a2b', INK, 1.600) } c.beginPath(); c.roundRect(-28, -16, 56, 20, 2); ll(c, '#fff3da', INK, 2); c.fillStyle = '#d3283f'; for (let i = -26; i < 27; i += 13) c.fillRect(i, -15, 6, 18); tr(c, 'M-34 -32L-26 -50H26L34 -32z', x < 300 ? '#4fa5ff' : '#4fc46a', INK, 2.200); c.fillStyle = '#fff'; c.font = '400 11px Lilita, system-ui'; c.textAlign = 'center'; c.fillText(x < 300 ? 'Buñuelos' : 'Rebujito', 0, -37); c.restore(); LUCES.push([x, y - 20, 70, '#ffcf7a']) }
  farola(c, 360, 826); LUCES.push([360, 772, 110, '#ffe59a']); roca(c, 690, 944, 1.300, '#c98a4b'); for (const [x, y] of [[684, 926], [700, 930], [692, 914]]) { c.beginPath(); c.roundRect(x - 9, y - 8, 18, 18, 3); ll(c, '#b46a22', INK, 2); tr(c, `M${x - 9} ${y}H${x + 9}`, null, '#ffc93a', 2) }
  for (const [x, y] of [[-160, 300], [-170, 620], [-150, 920], [880, 300], [890, 620], [870, 920], [-420, 450], [1140, 450], [-420, 800], [1140, 800]]) { caseta(c, x, y, r() < 0.5 ? '#d3283f' : '#2f9a55', 'Team Piñita', 1.100); LUCES.push([x, y - 20, 110, '#ffb85a']) }
  for (const [x0, y0, x1, y1, k, n] of [[-60, 136, 250, 128, 12, 11], [470, 128, 780, 136, 12, 11], [-60, 300, 190, 285, 14, 8], [530, 285, 780, 300, 14, 8], [-40, 660, 70, 640, 8, 4], [650, 640, 760, 660, 8, 4], [-60, 990, 780, 990, 16, 26]]) { tira(c, x0, y0, x1, y1, k, n); for (let i = 0; i < n; i += 3) { const t = (i + 0.5) / n; LUCES.push([x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + 14, 62, '#ffc06a']) } }
}
// Se hace de noche, y las luces la abren
function noche(c, w, h, S, ox, oy) {
  const l = document.createElement('canvas'); l.width = Math.ceil(w / 4); l.height = Math.ceil(h / 4); const q = l.getContext('2d'); q.fillStyle = '#625a98'; q.fillRect(0, 0, l.width, l.height); q.globalCompositeOperation = 'lighter'; q.scale(S / 4, S / 4); q.translate(ox, oy)
  for (const [x, y, r, k] of LUCES) mancha(q, x, y, r * 1.5, r * 1.3, k, 0.75); for (const v of camino('feria')) for (let i = 0; i < v.xs.length; i += 22) mancha(q, v.xs[i], v.ys[i], 78, 70, '#8d7a5c', 0.34)
  mancha(q, 360, 520, 560, 640, '#5a4a4a', 0.7); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'multiply'; c.imageSmoothingQuality = 'high'; c.drawImage(l, 0, 0, w, h); c.globalCompositeOperation = 'lighter'; c.setTransform(S, 0, 0, S, ox * S, oy * S); for (const [x, y, r, k] of LUCES) mancha(c, x, y, r * 0.8, r * 0.7, k, 0.2); c.restore()
}
// Flechas de por dónde entran
function entradas(c, mapa) { for (const v of camino(mapa)) for (const d of [22, 29, 36]) { const i = d; c.save(); c.translate(v.xs[i], v.ys[i]); c.rotate(v.as[i]); cad(c); tr(c, 'M-5 -9L4 0L-5 9', null, 'rgba(60,20,30,.5)', 8); tr(c, 'M-5 -9L4 0L-5 9', null, '#ffe27a', 4); c.restore() } }

// w, h: píxeles del lienzo. S: píxeles por unidad. ox, oy: dónde cae la esquina del tablero, en unidades
export function pintaFondo(mapa, w, h, S, ox, oy) {
  const l = document.createElement('canvas'); l.width = w; l.height = h; const c = l.getContext('2d', { alpha: false }); c.scale(S, S); c.translate(ox, oy); cad(c)
  const r = azar({ pinos: 11, playa: 23, feria: 37 }[mapa])
  if (mapa === 'pinos') { pinos(c, r); entradas(c, mapa); pinosEncima(c, r) } else if (mapa === 'playa') { playa(c, r); entradas(c, mapa); playaEncima(c, r) } else { feria(c, r); entradas(c, mapa); feriaEncima(c, r); noche(c, w, h, S, ox, oy) }
  return l
}
export const MAPAS_LISTA = Object.keys(MAPAS)
