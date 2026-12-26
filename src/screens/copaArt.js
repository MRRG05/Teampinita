import { faceKey } from '../caras'
import { mix } from '../games/miguelArt'
import { lookDe } from '../looks'
import { capas } from '../muneco'
import { futbolista } from './estadioArt'

// Lo que se dibuja de la copa fuera del partido: el trofeo, los focos y las dos escenas (la previa y la entrega). Lienzo de 360 x 400, como el estadio.
const W = 360, H = 400, { sin, cos, max, min, abs, PI } = Math, TAU = PI * 2
const PLATA = ['#f8fbff', '#b9c6e6', '#6f7fb0'], TINTA = '#141038'

export function estrella(g, x, y, q, giro = 0, puntas = 5, hondo = 0.45) { g.beginPath(); for (let i = 0; i < puntas * 2; i++) { const a = giro - PI / 2 + (i * PI) / puntas, k = i % 2 ? q * hondo : q; g.lineTo(x + cos(a) * k, y + sin(a) * k) } g.closePath() }
// Focos que barren el cielo. n haces desde y0, abriéndose hacia arriba o hacia abajo
export function focos(g, reloj, { y0 = 0, largo = 260, n = 5, color = '150,170,255', fuerza = 0.16 } = {}) {
  g.save(); g.globalCompositeOperation = 'lighter'
  for (let i = 0; i < n; i++) { const x = ((i + 0.5) / n) * W, a = sin(reloj * 0.55 + i * 1.7) * 0.42, x2 = x + sin(a) * largo, y2 = y0 + cos(a) * largo, l = g.createLinearGradient(x, y0, x2, y2); l.addColorStop(0, `rgba(${i % 2 ? '255,150,240' : color},${fuerza})`); l.addColorStop(1, `rgba(${color},0)`); g.fillStyle = l; g.beginPath(); g.moveTo(x - 3, y0); g.lineTo(x + 3, y0); g.lineTo(x2 + 34, y2); g.lineTo(x2 - 34, y2); g.fill() }
  g.restore()
}
// La Piña de Plata: una piña con dos asas. Los pies en x, y; mide unos 118 de alto con s = 1
export function trofeo(g, x, y, s = 1, reloj = 0, cinta = null) {
  g.save(); g.translate(x, y); g.scale(s, s); g.lineJoin = g.lineCap = 'round'
  const metal = (x0, x1) => { const l = g.createLinearGradient(x0, 0, x1, 0); l.addColorStop(0, PLATA[2]); l.addColorStop(0.28, PLATA[0]); l.addColorStop(0.55, PLATA[1]); l.addColorStop(0.8, PLATA[0]); l.addColorStop(1, PLATA[2]); return l }
  const pinta = (relleno, w = 2.4) => { g.fillStyle = relleno; g.fill(); g.strokeStyle = TINTA; g.lineWidth = w; g.stroke() }
  // asas
  for (const d of [-1, 1]) { for (const [w, c] of [[9.4, TINTA], [5.6, PLATA[1]], [1.8, PLATA[0]]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(d * 21, -72); g.bezierCurveTo(d * 54, -84, d * 50, -34, d * 13, -31); g.stroke() } }
  // peana y tallo
  g.beginPath(); g.roundRect(-23, -10, 46, 10, 3); pinta('#2a1f6b'); g.fillStyle = '#ffd45a'; g.fillRect(-15, -7, 30, 3.4)
  g.beginPath(); g.moveTo(-15, -10); g.quadraticCurveTo(-5, -15, -5, -25); g.lineTo(5, -25); g.quadraticCurveTo(5, -15, 15, -10); g.closePath(); pinta(metal(-15, 15))
  // hojas
  for (const [a, l] of [[-0.95, 22], [0.95, 22], [-0.52, 29], [0.52, 29], [0, 34]]) { g.save(); g.translate(0, -82); g.rotate(a); g.beginPath(); g.moveTo(-6, 4); g.quadraticCurveTo(-7, -l * 0.6, 0, -l); g.quadraticCurveTo(7, -l * 0.6, 6, 4); g.closePath(); pinta(a ? '#cfe0f5' : '#f8fbff', 2); g.restore() }
  // la piña, con su rejilla y un brillo que la recorre
  g.beginPath(); g.ellipse(0, -54, 25, 31, 0, 0, TAU); pinta(metal(-25, 25)); g.save(); g.clip(); g.strokeStyle = 'rgba(70,80,140,.55)'; g.lineWidth = 1.5
  g.beginPath(); for (let i = -5; i < 8; i++) { g.moveTo(-34, -94 + i * 13); g.lineTo(34, -60 + i * 13); g.moveTo(34, -94 + i * 13); g.lineTo(-34, -60 + i * 13) } g.stroke()
  const b = ((reloj * 0.45) % 1.6) * 90 - 46; g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.moveTo(b, -90); g.lineTo(b + 9, -90); g.lineTo(b - 9, -18); g.lineTo(b - 18, -18); g.fill(); g.restore()
  if (cinta) for (const d of [-1, 1]) { g.strokeStyle = d < 0 ? cinta[0] : cinta[1]; g.lineWidth = 4; g.beginPath(); g.moveTo(d * 41, -54); g.quadraticCurveTo(d * (46 + sin(reloj * 3 + d) * 5), -36, d * 40, -18); g.stroke() }
  for (let i = 0; i < 4; i++) { const w = (reloj * 0.7 + i * 0.27) % 1, q = sin(w * PI) * 6.5; if (q > 0.6) { g.fillStyle = '#fff'; estrella(g, [-19, 16, -6, 26][i], [-72, -40, -96, -78][i], q, 0, 4, 0.2); g.fill() } }
  g.restore()
}
const cartel = (g, txt, y, q, color, borde = TINTA, tope = 340) => { g.font = `400 ${q}px 'Lilita', system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = q * 0.24; g.strokeStyle = borde; g.strokeText(txt, W / 2, y, tope); g.fillStyle = color; g.fillText(txt, W / 2, y, tope) }
const vestido = (k, n) => ({ n, name: k.nombre, c: k.c, c2: k.c2, dibujo: k.dibujo, p: k.p, portero: false, piel: capas(faceKey(k.nombre) || 'miguel', 'idle', lookDe(k.nombre) || {}).piel || '#f6cfac' })

// previa: los ocho capitanes alrededor de la copa. gala: quien capitanea al campeón la levanta y el resto del grupo lo celebra.
// clubes: los ocho o el campeón (con nombre completo en «nombre»); gente: los nombres del resto
export function escenaCopa({ modo, clubes, gente = [], escala }) {
  const E = min(3, escala), fondo = document.createElement('canvas'), U = clubes.map((k, i) => vestido(k, i + 1)), otros = gente.map((name, i) => ({ ...vestido({ nombre: name, c: ['#5b2fd6', '#2563d8', '#8a2fb0', '#1c8f8a'][i % 4], c2: '#fff', dibujo: 'liso', p: '#1a1450' }, i + 3) }))
  fondo.width = W * E; fondo.height = H * E; const f = fondo.getContext('2d'); f.scale(E, E)
  const l = f.createLinearGradient(0, 0, 0, H); l.addColorStop(0, '#080430'); l.addColorStop(0.5, '#2a1273'); l.addColorStop(0.72, '#5b2ab8'); l.addColorStop(1, '#0b0636'); f.fillStyle = l; f.fillRect(0, 0, W, H)
  for (let i = 0; i < 90; i++) { const a = (i * 137.5) % 360, y = (i * 53) % 250; f.fillStyle = `rgba(255,255,255,${0.25 + (i % 5) * 0.13})`; if (i % 9) f.fillRect(a, y, 1.3, 1.3); else { estrella(f, a, y, 3.6, 0, 4, 0.25); f.fill() } }
  // público a oscuras, con móviles encendidos
  for (let r = 0; r < 5; r++) for (let x = -4; x < W + 8; x += 11) { const y = 252 + r * 11, z = x + (r % 2) * 5; f.fillStyle = mix('#1a0f56', '#0a0530', r / 6); f.beginPath(); f.arc(z, y, 6.2, 0, TAU); f.fill(); if ((r * 31 + x * 7) % 47 < 4) { f.fillStyle = '#dff2ff'; f.fillRect(z - 1.5, y - 10, 3, 4.4) } }
  // el escenario
  f.fillStyle = '#130a48'; f.beginPath(); f.ellipse(W / 2, 372, 214, 70, 0, 0, TAU); f.fill(); f.fillStyle = '#241578'; f.beginPath(); f.ellipse(W / 2, 362, 204, 62, 0, 0, TAU); f.fill(); f.strokeStyle = '#8fa8ff'; f.lineWidth = 2; f.stroke()
  f.save(); f.translate(W / 2, 362); f.scale(1, 0.3); f.strokeStyle = 'rgba(190,205,255,.4)'; f.lineWidth = 3; for (const q of [70, 130]) { estrella(f, 0, 0, q, 0); f.stroke() } f.restore()
  const papel = Array.from({ length: modo === 'gala' ? 90 : 0 }, (_, i) => ({ x: Math.random() * W, y: Math.random() * H - H, v: 40 + Math.random() * 60, a: Math.random() * 6, w: 2 + Math.random() * 5, c: i % 3 === 0 ? clubes[0].c : i % 3 === 1 ? '#dfe8ff' : '#ffd45a' }))
  let antes = null
  const uno = (g, u, x, y, s, op) => { g.fillStyle = 'rgba(4,2,30,.45)'; g.beginPath(); g.ellipse(x, y, 13 * s, 4.6 * s, 0, 0, TAU); g.fill(); g.save(); g.translate(x, y); g.scale(s, s); futbolista(g, u, op); g.restore() }
  return (g, reloj, quieto) => {
    const dt = antes == null ? 0.016 : max(0, min(0.05, reloj - antes)), R = quieto ? 1.2 : reloj; antes = reloj
    g.drawImage(fondo, 0, 0, W, H); if (!quieto) focos(g, R, { y0: 0, largo: 330, n: 6, fuerza: modo === 'gala' ? 0.3 : 0.2 })
    if (modo === 'previa') {
      const luz = g.createRadialGradient(W / 2, 250, 10, W / 2, 250, 120); luz.addColorStop(0, 'rgba(220,230,255,.55)'); luz.addColorStop(1, 'rgba(120,130,255,0)'); g.fillStyle = luz; g.fillRect(0, 120, W, 260)
      ;[...U.keys()].sort((a, b) => (a % 4) - (b % 4)).forEach((i) => { const d = i < 4 ? -1 : 1, j = i % 4, x = W / 2 + d * (156 - j * 25), y = 318 + (j % 2) * 20 + j * 3, turno = (R * 0.6 + i * 0.63) % 5; uno(g, U[i], x, y, 1.02, { p: turno < 1 ? 'fiesta' : j % 2 ? 'posa' : null, d: -d, reloj: R, mood: turno < 1 ? 'happy' : 'idle' }) })
      g.fillStyle = '#e8edff'; g.strokeStyle = TINTA; g.lineWidth = 2; g.beginPath(); g.roundRect(W / 2 - 33, 332, 66, 34, 5); g.fill(); g.stroke(); g.fillStyle = '#5b2fd6'; estrella(g, W / 2, 349, 10); g.fill()
      trofeo(g, W / 2, 333, 1.32, R)
    } else {
      const salta = quieto ? 0 : abs(sin(R * 4.4)) * 5
      otros.forEach((u, i) => { const fila = i < 6 ? 0 : 1, n = fila ? otros.length - 6 : min(6, otros.length), j = fila ? i - 6 : i, x = W / 2 + ((j + 0.5) / n - 0.5) * (fila ? 344 : 318), y = 306 + fila * 22 + abs(x - W / 2) * 0.1; if (abs(x - W / 2) > 34) uno(g, u, x, y, 0.86, { p: 'fiesta', reloj: R + i * 0.3, d: x < W / 2 ? 1 : -1, mood: 'happy' }) })
      g.fillStyle = '#e8edff'; g.strokeStyle = TINTA; g.lineWidth = 2.4; g.beginPath(); g.roundRect(W / 2 - 46, 346, 92, 30, 6); g.fill(); g.stroke(); g.font = "400 17px 'Lilita', system-ui"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#3a1a86'; g.fillText('CAMPEÓN', W / 2, 361.5)
      const c = clubes[0]; uno(g, U[0], W / 2, 347, 1.75, { p: 'copa', reloj: 0, mood: 'happy' }); trofeo(g, W / 2, 219 - salta * 0.3, 0.95, R, [c.c, c.c2])
      cartel(g, c.name.toUpperCase(), 36, 34, '#ffd45a', TINTA, 262)
      if (!quieto) for (const p of papel) { p.y += p.v * dt; p.a += p.w * dt; p.x += sin(p.a) * 18 * dt; if (p.y > H + 6) { p.y = -8; p.x = Math.random() * W } g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.scale(1, cos(p.a * 2)); g.fillStyle = p.c; g.fillRect(-3, -2, 6, 4); g.restore() }
    }
  }
}
