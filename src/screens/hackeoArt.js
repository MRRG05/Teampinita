// Dibujos del hackeo (los mismos personajes que en los vídeos del malo). Todo en coordenadas de 1080 de ancho.
export const lerp = (a, b, k) => a + (b - a) * k
export const hoja = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); return c }
export const parpadeo = (t, cada, o = 0) => { const u = (t + o) % cada; return u < 0.16 ? Math.abs(u - 0.08) / 0.08 : 1 }

export function brillo(g, x, y, r, rgb, a) {
  const l = g.createRadialGradient(x, y, 0, x, y, r)
  l.addColorStop(0, `rgba(${rgb},${a})`); l.addColorStop(0.35, `rgba(${rgb},${a * 0.42})`); l.addColorStop(1, `rgba(${rgb},0)`)
  g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = l; g.fillRect(x - r, y - r, 2 * r, 2 * r); g.restore()
}

// Fondo y capa del malo, a un tercio de resolución: es todo difuso y así no pesa
const FONDO_H = 2400
const fondo = () => hoja(360, FONDO_H / 3, (g) => {
  g.scale(1 / 3, 1 / 3)
  g.fillStyle = '#02030a'; g.fillRect(0, 0, 1080, FONDO_H)
  brillo(g, 150, 500, 900, '70,95,190', 0.3); brillo(g, 980, 620, 700, '60,80,170', 0.22)
  g.shadowColor = 'rgba(150,185,255,.7)'; g.shadowBlur = 14; g.fillStyle = '#010208'
  g.beginPath(); g.moveTo(90, FONDO_H); g.lineTo(110, 700); g.quadraticCurveTo(90, 330, 350, 290); g.quadraticCurveTo(440, 170, 540, 170)
  g.quadraticCurveTo(640, 170, 730, 290); g.quadraticCurveTo(990, 330, 970, 700); g.lineTo(990, FONDO_H); g.fill()
})

export function ojos(g, x, y, s, { abre = 1, mira = 0, ira = 0, pupila = 1 }) {
  if (abre <= 0.02) return
  g.save(); g.translate(x, y); g.scale(s, s)
  for (const d of [-1, 1]) {
    g.save(); g.translate(d * 52, 0); g.scale(d, 1); g.rotate(0.26 + ira)
    brillo(g, 0, 0, 120, '255,20,20', 0.6 * abre)
    g.fillStyle = '#ff2b22'; g.beginPath(); g.moveTo(-40, -2); g.quadraticCurveTo(0, -22 * abre, 40, -4); g.quadraticCurveTo(6, 25 * abre, -40, -2); g.fill()
    g.fillStyle = '#ffd9a0'; g.beginPath(); g.ellipse(mira * d * 12, 1, 5 * pupila, Math.min(11 * abre * (pupila > 1 ? 1.15 : 1), 14), 0, 0, 7); g.fill()
    g.restore()
  }
  g.restore()
}

const tinta = (g, x0, y0, x1, y1, cs) => { const l = g.createLinearGradient(x0, y0, x1, y1); cs.forEach((c, i) => l.addColorStop([0, 0.6, 1][i], c)); return l }
export function becario(g, x, y, s, t, { boca = 0, susto = 0, mira = 0, cable = false }) {
  const borde = 'rgba(175,203,255,.8)'
  g.save(); g.translate(x, y); g.scale(s, s); g.lineWidth = 5; g.lineJoin = 'round'; g.lineCap = 'round'; g.strokeStyle = borde
  // cuerpo
  g.fillStyle = tinta(g, -90, 0, 100, -60, ['#0a1420', '#12283a', '#2a5568'])
  g.beginPath(); g.moveTo(-46, -150); g.quadraticCurveTo(-92, -70, -84, 60); g.lineTo(84, 60); g.quadraticCurveTo(92, -70, 46, -150); g.closePath(); g.stroke(); g.fill()
  if (cable) { // el cable rojo que no hay que tocar
    const tira = susto * 26
    for (const [w, c] of [[17, '#3a0508'], [11, '#ff3b30']]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(-460, 40); g.bezierCurveTo(-330, 150, -210, 30 - tira, -118, -92 - tira); g.stroke() }
    g.fillStyle = '#d9dbe6'; g.fillRect(-122, -142 - tira, 9, 26); g.fillRect(-104, -142 - tira, 9, 26)
    g.fillStyle = '#2b2d3a'; g.beginPath(); g.roundRect(-134, -122 - tira, 50, 40, 9); g.fill()
    g.strokeStyle = borde; g.lineWidth = 30; g.beginPath(); g.moveTo(-58, -86); g.lineTo(-100, -74 - tira); g.stroke()
    g.strokeStyle = '#1d3f50'; g.lineWidth = 23; g.beginPath(); g.moveTo(-52, -86); g.lineTo(-100, -74 - tira); g.stroke()
    g.lineWidth = 5; g.strokeStyle = borde
  }
  g.translate(0, Math.sin(t * 2.1) * 3 - boca * 4 - susto * 16)
  const punta = Math.sin(t * 2.3) * 6 + susto * 14, piel = tinta(g, -110, -200, 130, -300, ['#12271f', '#234a38', '#4f8a68'])
  g.fillStyle = piel
  for (const d of [-1, 1]) { g.beginPath(); g.moveTo(d * 74, -236); g.quadraticCurveTo(d * 128, -290 - susto * 14, d * 156, -272 - susto * 22); g.quadraticCurveTo(d * 134, -216, d * 78, -196); g.closePath(); g.stroke(); g.fill() }
  g.beginPath(); g.ellipse(0, -222, 92, 84, 0, 0, 7); g.stroke(); g.fill()
  // gorro
  g.beginPath(); g.moveTo(-98, -262); g.quadraticCurveTo(-70, -400, 20, -436); g.quadraticCurveTo(92, -444, 128, -372 + punta); g.quadraticCurveTo(80, -396, 58, -372); g.quadraticCurveTo(92, -320, 98, -262); g.closePath()
  g.stroke(); g.fillStyle = tinta(g, -100, 0, 120, -60, ['#3a0a14', '#6d1220', '#b3263a']); g.fill()
  g.fillStyle = '#7f8fb8'; g.beginPath(); g.roundRect(-108, -284, 216, 40, 20); g.stroke(); g.fill()
  g.fillStyle = '#c9952e'; g.beginPath(); g.arc(132, -360 + punta, 15, 0, 7); g.fill()
  // cara
  const b = parpadeo(t, 2.9, 1.1), r = 1 + susto * 0.28
  for (const d of [-1, 1]) {
    g.save(); g.translate(d * 36, -212)
    g.fillStyle = '#fffdf2'; g.beginPath(); g.ellipse(0, 0, 25 * r, 31 * r * Math.max(0.06, b), 0, 0, 7); g.fill()
    if (b > 0.3) { g.fillStyle = '#0a0a12'; g.beginPath(); g.arc(mira * 10, 3, susto ? 6 : 10, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(mira * 10 + 4, -2, 3, 0, 7); g.fill() }
    g.restore()
  }
  if (boca > 0.12) { g.fillStyle = '#0a1410'; g.beginPath(); g.ellipse(0, -164, 15 + boca * 4, 2 + boca * 12, 0, 0, 7); g.fill(); g.fillStyle = '#a03a48'; g.beginPath(); g.ellipse(0, -160 + boca * 5, 8 + boca * 2, boca * 5, 0, 0, 7); g.fill() }
  else { g.strokeStyle = '#0a1410'; g.beginPath(); g.moveTo(-14, -162); g.quadraticCurveTo(0, -156, 14, -164); g.stroke() }
  g.fillStyle = '#5f9a78'; g.beginPath(); g.ellipse(0, -184, 11, 9, 0, 0, 7); g.fill()
  g.restore()
}

const grano = () => hoja(128, 128, (g) => {
  const d = g.createImageData(128, 128)
  for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 255; d.data.set([v, v, v, 255], i) }
  g.putImageData(d, 0, 0)
})

// Devuelve pintar(t, estado). estado: { quien: 'm'|'b'|null, cable, susto, abre }
export function crearEscena(canvas) {
  const g = canvas.getContext('2d'), capa = fondo(), ruido = grano()
  const copia = document.createElement('canvas'), gc = copia.getContext('2d')
  let sale = 0, antes = 0
  return (t, e) => {
    const dpr = Math.min(2, window.devicePixelRatio || 1), w = canvas.clientWidth, h = canvas.clientHeight
    if (!w || !h) return
    const W = Math.round(w * dpr), H = Math.round(h * dpr)
    if (canvas.width !== W || canvas.height !== H) { canvas.width = copia.width = W; canvas.height = copia.height = H }
    const dt = Math.min(0.1, t - antes); antes = t
    const s = W / 1080, alto = H / s // alto de la pantalla en unidades del dibujo
    const habla = (q) => (e.quien === q ? Math.max(0, Math.sin(t * 17) * 0.6 + Math.sin(t * 29 + 1) * 0.5) : 0)
    g.setTransform(s, 0, 0, s, 0, 0)
    g.fillStyle = '#02030a'; g.fillRect(0, 0, 1080, alto)
    const sube = Math.min(0, (alto - 1700) * 0.4), z = 1 + Math.min(0.09, t * 0.005)
    g.save(); g.translate(540, 800 + sube); g.scale(z, z); g.translate(-540, -800)
    g.drawImage(capa, 0, 0, 1080, FONDO_H)
    const m = habla('m'), rabia = e.susto ? Math.sin(t * 50) * 6 : 0
    ojos(g, 540 + rabia, 640, 2.05 + m * 0.05, { abre: e.abre * parpadeo(t, 3.7, 1) * (0.92 + m * 0.2 + (e.susto ? 0.25 : 0)), mira: e.quien === 'b' || e.cable ? 0.9 : Math.sin(t * 0.7) * 0.35, ira: e.susto ? 0.1 : 0.02, pupila: e.susto ? 0.6 : 1 })
    g.restore()
    // el becario asoma por abajo a la derecha, por encima del cuadro de texto
    sale += ((e.becario ? 1 : 0) - sale) * Math.min(1, dt * 9)
    if (sale > 0.01) becario(g, 800, lerp(alto + 620, alto - e.caja / (w / 1080) + 20, sale), 1.2, t, { boca: habla('b'), susto: e.susto ? 1 : 0, mira: e.susto ? 0 : -0.7, cable: e.cable })
    // interferencias: rayas desplazadas de vez en cuando y grano
    g.setTransform(1, 0, 0, 1, 0, 0)
    if (!e.quieto && (t < 0.5 || Math.sin(t * 1.9) + Math.sin(t * 5.3) > 1.55)) {
      gc.drawImage(canvas, 0, 0)
      for (let i = 0; i < 5; i++) { const y = Math.random() * H, a = (0.01 + Math.random() * 0.05) * H; g.drawImage(copia, 0, y, W, a, (Math.random() - 0.5) * W * 0.14, y, W, a) }
    }
    g.globalAlpha = 0.07; const o = Math.floor(t * 14) * 37
    for (let y = -(o % 256); y < H; y += 256) for (let x = -((o * 3) % 256); x < W; x += 256) g.drawImage(ruido, x, y, 256, 256)
    g.globalAlpha = 1
  }
}
