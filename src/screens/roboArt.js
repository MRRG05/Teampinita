import { PINITA } from '../tiendaArt'
import { becario, brillo, hoja, lerp, ojos, parpadeo } from './hackeoArt'

// El sótano de los vídeos: ladrillo, «lo de la lona», ??? a la izquierda y el becario delante. En coordenadas de 1080 de ancho.
// Nada tiembla al azar en cada fotograma (en algunos móviles parpadea): todo son vaivenes suaves.
const BASE = 1400 // donde la lona toca el suelo, en su propio dibujo
const pared = () => hoja(540, 1200, (g) => {
  g.scale(0.5, 0.5)
  g.fillStyle = '#0b0d1c'; g.fillRect(0, 0, 1080, 2400)
  for (let y = 0, f = 0; y < 2400; y += 62, f++) for (let x = f % 2 ? -70 : 0; x < 1080; x += 140) {
    const v = ((x * 7 + y * 13) % 23) / 23
    g.fillStyle = `rgb(${30 + v * 16},${28 + v * 13},${48 + v * 16})`; g.beginPath(); g.roundRect(x + 4, y + 4, 132, 54, 6); g.fill()
  }
  const l = g.createRadialGradient(600, 900, 100, 560, 900, 1000)
  l.addColorStop(0, 'rgba(0,0,8,.1)'); l.addColorStop(1, 'rgba(0,0,8,.86)'); g.fillStyle = l; g.fillRect(0, 0, 1080, 2400)
})

// Silueta de la lona. gordo: cuánto ha crecido con lo que lleva tragado
function silueta(g, t, gordo) {
  const b = (x) => Math.sin(t * 2.1 + x) * 7, a = gordo * 46
  g.beginPath(); g.moveTo(150 - a, BASE)
  g.bezierCurveTo(190 - a + b(1), 1180, 170 - a + b(2), 980, 250 - a + b(3), 840)
  g.bezierCurveTo(300 - a + b(4), 720, 310 + b(5), 600, 430 + b(6), 540)
  g.bezierCurveTo(480 + b(7), 410, 600 + b(8), 400, 680 + b(9), 500)
  g.bezierCurveTo(800 + b(10), 560, 840 + a + b(11), 720, 890 + a + b(12), 850)
  g.bezierCurveTo(960 + a + b(13), 1000, 960 + a + b(14), 1200, 1010 + a, BASE); g.closePath()
}
const foco = (g, x, y, r, a) => { const l = g.createRadialGradient(x, y, r * 0.04, x, y, r); l.addColorStop(0, `rgba(255,250,210,${a})`); l.addColorStop(0.3, `rgba(255,220,110,${0.95 * a})`); l.addColorStop(0.45, `rgba(255,190,60,${0.42 * a})`); l.addColorStop(1, 'rgba(255,160,40,0)'); g.fillStyle = l; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill() }
function lona(g, t, { boca = 0, traga = 0, gordo = 0, ojo = 1 }) {
  g.fillStyle = 'rgba(0,0,0,.55)'; g.beginPath(); g.ellipse(580, BASE + 4, 520, 46, 0, 0, 7); g.fill()
  g.save(); g.translate(580, BASE); g.scale(1 + traga * 0.035, 1 - traga * 0.03); g.translate(-580, -BASE)
  silueta(g, t, gordo)
  g.lineWidth = 12; g.strokeStyle = 'rgba(255,226,150,.85)'; g.stroke()
  const l = g.createLinearGradient(150, 0, 1010, 0);[[0, '#45533f'], [0.4, '#7d8d66'], [0.65, '#5f6f51'], [1, '#2c3730']].forEach(([k, c]) => l.addColorStop(k, c)); g.fillStyle = l; g.fill()
  g.save(); g.clip()
  for (let i = 0; i < 11; i++) {
    const x = 180 + i * 82
    g.strokeStyle = i % 2 ? 'rgba(20,30,20,.38)' : 'rgba(230,240,200,.13)'; g.lineWidth = i % 2 ? 16 : 10
    g.beginPath(); g.moveTo(560 + (x - 560) * 0.32, 470); g.bezierCurveTo(560 + (x - 560) * 0.5 + Math.sin(t * 1.8 + i) * 8, 760, x + Math.sin(t * 2 + i) * 10, 1060, x + Math.sin(i) * 20, 1420); g.stroke()
  }
  if (gordo > 0) { // las piñitas de dentro, que se transparentan
    const q = g.createRadialGradient(580, 1290, 20, 580, 1290, 520); q.addColorStop(0, `rgba(255,205,70,${0.22 + gordo * 0.4})`); q.addColorStop(1, 'rgba(255,190,50,0)'); g.fillStyle = q; g.fillRect(40, 760, 1080, 660)
  }
  g.save(); g.translate(790, 760); g.rotate(0.12); g.fillStyle = '#a0563a'; g.fillRect(-52, -44, 104, 88); g.strokeStyle = '#ffe0b0'; g.lineWidth = 5; g.setLineDash([12, 9]); g.strokeRect(-44, -36, 88, 72); g.restore()
  g.save(); g.translate(700, 1180); g.rotate(-0.04); g.fillStyle = '#fff3da'; g.font = "70px 'Lilita', system-ui"; g.textAlign = 'center'; g.fillText('NO MIRAR', 0, 0); g.restore()
  for (const d of [-1, 1]) { g.save(); g.translate(570 + d * 96, 650); g.scale(1, Math.max(0.08, ojo * parpadeo(t, 4.3, 0.6) * (1 - traga * 0.45))); foco(g, 0, 0, 150, 0.95); g.restore() }
  g.save(); g.translate(570, 860); g.scale(1, 0.12 + boca * 0.72)
  foco(g, 0, 0, 205, 0.55 + 0.4 * boca)
  if (boca > 0.35) { g.fillStyle = `rgba(60,16,4,${Math.min(0.85, (boca - 0.35) * 2)})`; g.beginPath(); g.ellipse(0, 0, 104, 88, 0, 0, 7); g.fill() }
  g.restore()
  g.restore()
  g.strokeStyle = '#d9a441'; g.lineWidth = 13; g.beginPath(); g.moveTo(196 - gordo * 46, 1045); g.quadraticCurveTo(580, 1130 + Math.sin(t * 2) * 4, 948 + gordo * 46, 1040); g.stroke()
  g.restore()
}

function jefe(g, x, y, s, t, habla) {
  g.save(); g.translate(x, y + Math.sin(t * 1.4) * 5); g.scale(s, s)
  g.beginPath(); g.moveTo(-330, 900); g.quadraticCurveTo(-330, 330, -170, 270); g.quadraticCurveTo(-190, 0, 0, -20); g.quadraticCurveTo(190, 0, 170, 270); g.quadraticCurveTo(330, 330, 330, 900); g.closePath()
  g.lineWidth = 10; g.strokeStyle = 'rgba(150,190,255,.75)'; g.stroke(); g.fillStyle = '#05060f'; g.fill()
  g.fillStyle = '#010208'; g.beginPath(); g.ellipse(0, 170, 118, 140, 0, 0, 7); g.fill()
  g.strokeStyle = '#8f1020'; g.lineWidth = 14; g.beginPath(); g.moveTo(-172, 296); g.quadraticCurveTo(0, 372, 172, 296); g.stroke()
  ojos(g, 0, 165, 0.86 + habla * 0.05, { abre: parpadeo(t, 3.7, 1) * (0.9 + habla * 0.25), mira: 0.6 })
  g.restore()
}

const N = 54, VUELO = 0.85
export const TRAGO = 3.2 // segundos que dura el atraco
const suave = (k) => k * k * (3 - 2 * k)

// Devuelve pintar(t, estado). estado: { quien: 'm'|'b'|'z'|null, come: segundos desde que empezó a tragar (o null), caja: alto en píxeles hasta el cuadro de texto, hucha: { x, y } en píxeles, gordo: de 0 a 1 }
export function crearRobo(canvas) {
  const g = canvas.getContext('2d'), fondo = pared(), coin = new Image()
  coin.src = PINITA
  let boca = 0, sale = 0, gordo = null, antes = 0
  return (t, e) => {
    const dpr = Math.min(2, window.devicePixelRatio || 1), w = canvas.clientWidth, h = canvas.clientHeight
    if (!w || !h) return
    const W = Math.round(w * dpr), H = Math.round(h * dpr)
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H }
    const dt = Math.min(0.1, t - antes); antes = t
    const s = W / 1080, k = 1080 / w, alto = h * k, suelo = (e.caja ?? h - 170) * k + 60 // el pie de la lona queda tapado por el cuadro
    const habla = (q) => (e.quien === q ? Math.max(0, Math.sin(t * 13) * 0.55 + Math.sin(t * 21 + 1) * 0.45) : 0)
    const comiendo = e.come != null && e.come < TRAGO, arriba = e.hucha.y * k + 90
    g.setTransform(s, 0, 0, s, 0, 0)
    g.drawImage(fondo, 0, Math.min(0, alto - 2400) / 2, 1080, 2400)
    const z = Math.min(1.3, (suelo - arriba - 20) / (BASE - 420)), cx = 620
    boca += ((comiendo ? 0.86 + Math.sin(t * 15) * 0.14 : habla('z') * 0.75) - boca) * Math.min(1, dt * 12)
    gordo = gordo == null ? e.gordo : gordo + (e.gordo - gordo) * Math.min(1, dt * 1.1)
    brillo(g, cx, suelo - 700 * z, 760 * z, '255,200,90', 0.2 + 0.25 * boca)
    g.save(); g.translate(cx, suelo); g.scale(z, z); g.translate(-580, -BASE)
    lona(g, t, { boca, gordo, traga: comiendo ? 0.5 + 0.5 * Math.sin(t * 15) : 0 })
    g.restore()
    jefe(g, 170, suelo - 640 * z, 0.82 * Math.min(1, z), t, habla('m'))
    if (comiendo && coin.complete) { // las piñitas salen de la hucha y se cuelan por la boca
      const x0 = e.hucha.x * k, y0 = e.hucha.y * k, x1 = cx - 10 * z, y1 = suelo - (BASE - 860) * z
      for (let i = 0; i < N; i++) {
        const u = (e.come - (i / N) * (TRAGO - VUELO)) / VUELO
        if (u <= 0 || u >= 1) continue
        const lado = Math.sin(i * 2.4) * 330, q = suave(u), r = lerp(46, 20, q) * (0.85 + 0.3 * ((i * 7) % 5) / 5)
        const x = lerp(x0 + Math.sin(i * 5.1) * 120, x1, q) + Math.sin(q * Math.PI) * lado, y = lerp(y0, y1, u * u) - Math.sin(u * Math.PI) * 30
        g.save(); g.translate(x, y); g.rotate(i + u * 5); g.scale(0.35 + 0.65 * Math.abs(Math.cos(u * 9 + i)), 1); g.drawImage(coin, -r, -r, 2 * r, 2 * r); g.restore()
      }
    }
    sale += ((e.quien === 'b' || e.queda ? 1 : 0) - sale) * Math.min(1, dt * 9)
    if (sale > 0.01) becario(g, 850, lerp(alto + 620, suelo - 40, sale), 0.98, t, { boca: habla('b'), mira: -0.7, susto: comiendo ? 0.7 : 0 })
  }
}
