// La recogida de un recurso, también en su sitio y con quienes están allí. Cada uno tiene su manera de salir, y al final vuela al almacén de abajo.
import { asador, autobus, barril, billete, bola, cinta, copos, cuchillo, en, espagueti, frena, grifo, jarra, mezcla, olla, ovalo, persona, pila, porcion, pum, rollito, rueda, sombra, suave, tablon, tramo, traza } from './dibujos'

const { sin, abs, PI, min } = Math
const HUECO = { comida: 50, alcohol: 150, energia: 250, transporte: 350 } // x de cada uno en el almacén

// tipo: recurso. n: cuántos se guardan. d: estampa del sitio. gente: quienes lo recogen (1 a 3). cartel: lo que pone el autobús
export function recogida({ tipo, n, d, gente, cartel, son }) {
  const trabajo = tipo === 'transporte' ? 1.05 : 0.95, cada = 0.3, dur = trabajo + (n - 1) * cada + 1.15, evs = [[0.05, son.cartel]], di = (t, f) => evs.push([t, f])
  const modo = tipo !== 'comida' ? tipo : d === 'kebab' ? 'kebab' : d.startsWith('pizza') ? 'pizza' : 'pasta', cosa = { kebab: rollito, pizza: porcion, pasta: espagueti, alcohol: (c) => jarra(c, 1, 0), energia: (c) => pila(c, 1), transporte: billete }[modo]
  if (modo === 'kebab' || modo === 'pizza') for (let i = 0; i < 4; i++) di(0.2 + i * 0.22, () => son.corta(i)); if (modo === 'pasta' || modo === 'alcohol') di(0.25, son.sirve); if (modo === 'energia') di(0.05, son.cinta); if (modo === 'transporte') { di(0, son.motor); di(0.75, son.freno); di(1, son.claxon) }
  for (let i = 0; i < n; i++) di(trabajo + i * cada + 0.62, () => son.moneda(i * 2))
  const yo = gente[0], otros = gente.slice(1, 3)
  function pinta(c, t, { H, G: G0 }) {
    const G = min(G0 + 34, H - 74), sigue = t < dur - 0.45; let boca = [200, G - 40]; copos(c, t, 400, H)
    const animan = (xs) => otros.forEach((f, i) => persona(c, f, { t, x: xs[i], y: G - 26 - i * 6, s: 0.86, dir: xs[i] < 200 ? 1 : -1, feliz: 1, brazo: 2.6 + sin(t * 9 + i) * 0.3, otro: -2.6, alto: abs(sin(t * 6 + i)) * 10 }))
    if (modo === 'kebab') {
      animan([52, 350]); en(c, 252, G, 1.25, 0, () => asador(c, t, 1 - 0.3 * tramo(t, 0.2, dur - 1))); const g = sin(t * 14)
      persona(c, yo, { t, x: 150, y: G + 6, s: 1.2, dir: 1, brazo: 1.9 + g * 0.35, otro: -0.7, feliz: 1, algo: () => en(c, 5, -4, 0.95, 0.5, () => cuchillo(c)) })
      if (sigue) for (let i = 0; i < 5; i++) { const u = (t * 2.2 + i / 5) % 1; en(c, 218 - u * 22, G - 118 + i * 7 + u * u * 110, 1, u * 8 + i, () => traza(c, 'M-8 -2Q0 -7 8 -1Q0 3 -8 -2z', '#a55a2a', '#5a2a12', 1.500)) }
      ovalo(c, 198, G + 6, 34, 9, '#c9d2d6', '#33241c', 2); for (let i = 0; i < 7; i++) ovalo(c, 180 + i * 6, G + 2 - (i % 3) * 3, 7, 3, i % 2 ? '#a55a2a' : '#c47a3e', '#5a2a12', 1); boca = [200, G - 6]
    } else if (modo === 'pizza') {
      animan([60, 344]); const k = tramo(t, 0.1, 0.9), x = 206 + mezcla(-64, 72, suave(k)) * 1.2; persona(c, yo, { t, x: x - 44, y: G - 20, s: 1.15, dir: 1, paso: k < 1 ? t * 13 : null, brazo: 1.15, otro: -0.5, feliz: 1 }); en(c, 206, G + 14, 1.2, 0, () => tablon(c, (x - 206) / 1.2)); en(c, x, G - 48, 1.15, 0, () => rueda(c, t * 14)); boca = [206, G - 44]
    } else if (modo === 'pasta') {
      animan([60, 348]); persona(c, yo, { t, x: 136, y: G, s: 1.2, dir: 1, brazo: 1.5 + sin(t * 8) * 0.25, otro: -0.5, feliz: 1, algo: () => en(c, 14 + sin(t * 8) * 8, 4, 1, 0.5, () => traza(c, 'M-3 -26H3V26Q0 36 -3 26z', '#b8743d')) }); en(c, 238, G + 6, 1.35, 0, () => olla(c, t)); boca = [238, G - 96]
    } else if (modo === 'alcohol') {
      animan([54, 352]); sombra(c, 246, G + 2, 56); en(c, 246, G - 42, 1.55, 0, () => barril(c, 0)); persona(c, yo, { t, x: 158, y: G + 4, s: 1.2, dir: 1, brazo: 1.55, otro: -0.4, feliz: 1 }); en(c, 246, G - 34, 1.3, 0, () => grifo(c, sigue ? 1 : 0))
      const i = min(n - 1, Math.floor(Math.max(0, t - 0.2) / cada)), k = tramo(t, 0.15, trabajo - 0.1), ult = t < trabajo + (n - 1) * cada; if (ult && t > 0.15) traza(c, `M246 ${G - 16}V${G + 40}`, null, '#f6a81c', 7); if (ult) en(c, 246, G + 44, 1.05, 0, () => jarra(c, t < trabajo ? k : ((t - trabajo) % cada) / cada, t)); boca = [246, G + 40]
    } else if (modo === 'energia') {
      animan([46, 352]); en(c, 168, G + 6, 1.15, 0, () => cinta(c, t, sigue ? 1 : 0)); persona(c, yo, { t, x: 160, y: G - 4, s: 1.15, dir: 1, paso: sigue ? t * 19 : null, brazo: sin(t * 19) * 1.1 + 0.4, otro: -sin(t * 19) * 1.1 - 0.2, feliz: 1 })
      c.beginPath(); c.moveTo(236, G); c.bezierCurveTo(250, G + 26, 262, G + 20, 284, G + 4); c.strokeStyle = '#33241c'; c.lineWidth = 6; c.stroke(); c.strokeStyle = '#ffd21f'; c.lineWidth = 3; c.setLineDash([8, 8]); c.lineDashOffset = -t * 90; c.stroke(); c.setLineDash([])
      const k = t < trabajo ? suave(tramo(t, 0.05, trabajo - 0.1)) : t < trabajo + (n - 1) * cada ? ((t - trabajo) % cada) / cada : 0; sombra(c, 296, G + 10, 30); en(c, 296, G - 34, [1.7, 1.6], sin(t * 50) * 0.02 * k, () => pila(c, k)); if (sigue) for (let i = 0; i < 4; i++) { const u = (t * 3 + i / 4) % 1; en(c, 296 + (i - 1.5) * 26, G - 92 - u * 24, 1.1 - u * 0.8, 0, () => traza(c, 'M4 -11L-7 2H-1L-3 12L8 -2H1z', '#ffd21f', '#8a5a12', 2)) } boca = [296, G - 40]
    } else {
      const k = frena(tramo(t, 0, 0.95)), va = suave(tramo(t, dur - 0.4, 0.75)), x = mezcla(-190, 190, k) + va * 420
      en(c, x, G + 14, 1.18, 0, () => autobus(c, t, k < 1 || va > 0, tramo(t, 0.95, 0.2) * (1 - tramo(t, dur - 0.5, 0.15)), gente.map((f) => f.cara[1] || f.cara[0]), cartel)); if (k < 1) for (let i = 0; i < 5; i++) { const u = (t * 2.4 + i / 5) % 1; bola(c, x - 150 - u * 40, G - 4 - u * 16, 5 + u * 9, `rgba(240,240,245,${0.7 * (1 - u)})`, null) } boca = [246, G - 60]
    }
    // Lo recogido sale y cae en su hueco del almacén
    for (let i = 0; i < n; i++) { const k = tramo(t, trabajo + i * cada, 0.62); if (k <= 0 || k >= 1) continue; const u = suave(k), x = mezcla(boca[0], HUECO[tipo], u), y = mezcla(boca[1], H + 16, u * u) - sin(min(1, k * 1.25) * PI) * (modo === 'kebab' ? 26 : 88); for (let m = 1; m < 5; m++) bola(c, x - (x - boca[0]) * m * 0.05, y + m * 7 - 6, 5 - m, 'rgba(255,226,120,.75)', null); en(c, x, y, 1.25 * pum(min(1, k * 3)), sin(k * 7) * 0.5, () => cosa(c)) }
  }
  return { dur, evs: evs.sort((a, b) => a[0] - b[0]), pinta, cuenta: (t) => Array.from({ length: n }, (_, i) => t >= trabajo + i * cada + 0.6).filter(Boolean).length, cam: (t) => ({ z: 1 + 0.12 * (1 - suave(tramo(t, 0, 0.5))), x: 0, y: 0 }) }
}
