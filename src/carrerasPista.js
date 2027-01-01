// Los circuitos de las carreras de coches: el trazado y las cuentas para moverse por él. Sin dibujo, porque también los usa la simulación.
// Medidas en un lienzo de 360 x 400.
export function azar(semilla) {
  let a = semilla >>> 0
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}
export const W = 360, H = 400, ANCHO = 43 // de la pista

// Seis formas. Puntos por los que pasa cada una, en el sentido de la marcha; el primero es la línea de meta, en la recta de abajo, que lleva los boxes
// por dentro (de ahí que nada más baje de y = 250). Cada carrera la usa del derecho, en espejo o boca abajo, así que hay 24 circuitos distintos.
const RECTA = [[280, 346], [232, 346]], SALE = [[184, 346], [130, 346], [84, 344]]
const FORMAS = [
  { name: 'Circuito del Polvorón', p: [[40, 308], [36, 230], [44, 140], [62, 66], [128, 42], [180, 92], [232, 42], [304, 58], [324, 150], [322, 240], [320, 312]] },
  { name: 'Autódromo de Triana', p: [[42, 312], [36, 250], [62, 184], [130, 190], [190, 236], [252, 200], [232, 134], [146, 122], [62, 104], [56, 48], [150, 38], [286, 40], [326, 106], [324, 220], [320, 312]] },
  { name: 'Gran Premio del Turrón', p: [[38, 306], [34, 220], [36, 120], [70, 52], [170, 40], [276, 42], [326, 92], [300, 156], [206, 160], [168, 200], [214, 240], [296, 238], [326, 272], [318, 320]] },
  { name: 'Ronda del Roscón', p: [[40, 300], [58, 214], [106, 140], [126, 62], [190, 36], [250, 66], [262, 148], [306, 214], [326, 290], [312, 330]] },
  { name: 'Circuito de Montequinto', p: [[40, 312], [44, 256], [104, 236], [200, 238], [262, 200], [200, 156], [100, 158], [40, 116], [86, 54], [190, 38], [292, 44], [326, 116], [324, 230], [320, 312]] },
  { name: 'Curvas de la Zambomba', p: [[42, 308], [50, 244], [116, 208], [116, 140], [50, 106], [60, 46], [150, 36], [214, 70], [226, 146], [288, 168], [324, 224], [320, 312]] },
]
export const AMBIENTES = [{ k: 'noche', name: 'Noche' }, { k: 'dia', name: 'De día' }, { k: 'ventisca', name: 'Nevando' }, { k: 'tarde', name: 'Al atardecer' }]
// El circuito de la carrera número k de coches: nunca dos veces seguidas la misma forma ni el mismo tiempo
export function circuitoDe(k) {
  const forma = (k + 2 * Math.floor(k / 6)) % 6, espejo = (k + Math.floor(k / 4) + Math.floor(k / 6)) % 4, amb = (k + Math.floor(k / 12)) % 4
  return { v: forma + 6 * espejo + 24 * amb, name: FORMAS[forma].name, tiempo: AMBIENTES[amb].name, arriba: espejo > 1 }
}
export const partes = (v) => ({ forma: v % 6, mx: Math.floor(v / 6) % 2 ? -1 : 1, my: Math.floor(v / 12) % 2 ? -1 : 1, amb: AMBIENTES[Math.floor(v / 24) % 4].k })

const N = 720, hechos = {}
// pts: 720 puntos a la misma distancia, con su ángulo (a) y lo que gira la pista ahí (c). boxes: a qué lado están (1 o -1). En los cortos se da una vuelta más
export function trazado(v) {
  const q = v % 24; if (hechos[q]) return hechos[q]
  const { forma, mx, my } = partes(v), P = [...SALE, ...FORMAS[forma].p, ...RECTA], fino = []
  for (let i = 0; i < P.length; i++) {
    const [a, b, c, d] = [-1, 0, 1, 2].map((k) => P[(i + k + P.length) % P.length])
    for (let k = 0; k < 60; k++) { const t = k / 60, f = (x) => 0.5 * (2 * b[x] + (c[x] - a[x]) * t + (2 * a[x] - 5 * b[x] + 4 * c[x] - d[x]) * t * t + (3 * b[x] - a[x] - 3 * c[x] + d[x]) * t ** 3); fino.push([f(0), f(1)]) }
  }
  const L = [0]; for (let i = 1; i <= fino.length; i++) { const p = fino[i % fino.length], o = fino[i - 1]; L.push(L[i - 1] + Math.hypot(p[0] - o[0], p[1] - o[1])) }
  let largo = L[fino.length]; const pts = []
  for (let i = 0, j = 0; i < N; i++) { const s = (largo * i) / N; while (L[j + 1] < s) j++; const k = (s - L[j]) / (L[j + 1] - L[j]), p = fino[j], o = fino[(j + 1) % fino.length]; pts.push({ x: p[0] + (o[0] - p[0]) * k, y: p[1] + (o[1] - p[1]) * k }) }
  // se liman las curvas muy cerradas: por dentro no puede doblar más de lo que mide media pista
  for (let k = 0; k < 340; k++) { const o = pts.map((p) => ({ ...p })); pts.forEach((p, i) => { const a = o[(i + N - 1) % N], b = o[(i + 1) % N]; p.x += (a.x + b.x - 2 * o[i].x) * 0.25; p.y += (a.y + b.y - 2 * o[i].y) * 0.25 }) }
  pts.forEach((p) => { if (mx < 0) p.x = W - p.x; if (my < 0) p.y = H - p.y })
  largo = pts.reduce((a, p, i) => a + Math.hypot(pts[(i + 1) % N].x - p.x, pts[(i + 1) % N].y - p.y), 0)
  pts.forEach((p, i) => { const a = pts[(i + N - 4) % N], b = pts[(i + 4) % N]; p.a = Math.atan2(b.y - a.y, b.x - a.x) })
  pts.forEach((p, i) => { const d = pts[(i + 14) % N].a - pts[(i + N - 14) % N].a; p.c = Math.atan2(Math.sin(d), Math.cos(d)) })
  return (hechos[q] = { pts, largo, boxes: mx * my, vueltas: largo < 1200 ? 5 : 4 })
}
// Punto a s vueltas de la meta y a lado unidades del centro (positivo, a la derecha)
export function punto(tr, s, lado = 0) {
  const u = (((s % 1) + 1) % 1) * N, i = Math.floor(u), k = u - i, p = tr.pts[i], q = tr.pts[(i + 1) % N]
  const a = p.a + Math.atan2(Math.sin(q.a - p.a), Math.cos(q.a - p.a)) * k
  return { x: p.x + (q.x - p.x) * k - Math.sin(a) * lado, y: p.y + (q.y - p.y) * k + Math.cos(a) * lado, a, c: p.c }
}

// La calle de boxes, en unidades desde la línea de meta: dónde se desvía, los cuatro garajes y dónde vuelve a la pista
export const BOX = { entra: -92, dentro: -66, cajas: [-46, -12, 22, 56], fuera: 72, vuelve: 98, calle: 33, caja: 45 }
const suave = (x) => { const k = Math.max(0, Math.min(1, x)); return k * k * (3 - 2 * k) }
// A u unidades de la meta: cuánto está metido en boxes (0 a 1) y a qué distancia del centro de la pista
export function enBoxes(u, caja) {
  const w = suave((u - BOX.entra) / (BOX.dentro - BOX.entra)) * (1 - suave((u - BOX.fuera) / (BOX.vuelve - BOX.fuera))), d = Math.abs(u - BOX.cajas[caja])
  return { w, lado: BOX.calle + (BOX.caja - BOX.calle) * suave(1.55 - d / 14) }
}
