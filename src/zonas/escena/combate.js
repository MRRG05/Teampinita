// Una batalla contada como escena: entran, comen o beben lo que se haya puesto, tiran los dados, se pelean a bolas de nieve y alguien planta su bandera.
// Es una función del tiempo: pinta(c, t) dibuja siempre lo mismo para el mismo segundo, así que saltársela es ir al final.
import { vale } from '../reglas'
import { DUELO, cartela, cristal, duelo, elastico, estela, foco, fogonazo, fuegos, fuerza, grito, luz, metralla, onda, rayos, velocidad } from './efectos'
import { EQ, azar, bandera, barril, bola, canon, confeti, copos, dado, en, estrella, frena, grifo, humo, jarra, letra, mezcla, nieve, ovalo, persona, pum, rayo, rebota, rollito, salpica, suave, tramo, vecina, zapatilla } from './dibujos'

const { sin, cos, min, max, abs, PI } = Math
const FRENTE = { 1: [[88, 4]], 2: [[66, 6], [124, -6]], 3: [[58, 8], [108, -10], [156, 8]], 4: [[34, -14], [72, 12], [118, -8], [164, 10]] }
const DETRAS = [[92, -74], [146, -80], [184, -62], [60, -96], [118, -110], [166, -114], [84, -128], [190, -100]]

// b: la batalla de resuelve(). quien(j): { eq, color, cara, extra, picaro, n }. mio: equipo de quien mira. son: sonidos
export function combate({ b, quien, mio, son }) {
  const bandos = [[b.A, b.eq, b.ap || {}], [b.D, 1 - b.eq, b.apD || {}]].map(([l, eq, ap], q) => {
    const s = q ? 1 : -1, main = l.filter((t) => t.j != null && !t.apoya), apo = l.filter((t) => t.apoya)
    const F = main.map((t, i) => { const [x, y] = FRENTE[min(4, main.length)][i] || [30, -30]; return { t, x, y, s: 1 } }).concat(apo.map((t, k) => [t, k + (main.length ? 0 : 1)]).map(([t, i]) => ({ t, x: DETRAS[i % 8][0], y: DETRAS[i % 8][1], s: 0.8 - (i > 3 ? 0.08 : 0) })))
    for (const t of l) if (t.barrio) F.push(main.length ? { t, x: 36, y: -56, s: 0.86 } : { t, x: 88, y: 0, s: 1.05 }); else if (t.copa) F.push({ t, x: 174, y: main.length > 2 ? -84 : -34, s: 0.74 }); else if (t.remonta) F.push({ t, x: 26, y: 30, s: 0.9 })
    return { q, s, eq, ap, l, F: F.map((f) => ({ ...f, x: 200 + s * f.x, q, dir: -s, F: f.t.j != null ? quien(f.t.j) : null, i: l.indexOf(f.t) })) }
  })
  const todos = bandos.flatMap((B) => B.F), gente = todos.filter((f) => f.F), hayPic = gente.some((f) => f.F.picaro && f.F.entra)
  // Guion
  const T = { dentro: 1.5 + (hayPic ? 0.7 : 0) }, evs = [], di = (t, f) => evs.push([t, f])
  const zampa = bandos.some((B) => B.ap.comida || B.ap.alcohol); T.dados = T.dentro + (zampa ? 1.05 : 0); T.caen = T.dados + 1
  const repite = todos.some((f) => f.t.energia != null || f.t.antes); T.lucha = T.caen + (repite ? 1 : 0) + 0.25
  const turnos = [], cola = bandos.map((B) => B.F.slice().sort((x, y) => x.i - y.i)); for (let i = 0; i < max(cola[0].length, cola[1].length); i++) for (const q of [0, 1]) if (cola[q][i]) turnos.push(cola[q][i])
  const paso = turnos.length > 9 ? 0.3 : 0.38
  turnos.forEach((f, i) => { f.tira = T.lucha + i * paso; f.da = f.tira + 0.34; const l = bandos[1 - f.q].F.filter((x) => x.F || x.t.barrio); f.a = l[(i >> 1) % l.length]; f.v = vale(f.t) })
  T.remate = T.lucha + turnos.length * paso + 0.45; T.bandera = T.remate + 1.35; const dur = T.bandera + 0.75
  // El reloj va despacio donde hay emoción: un instante en los golpes de 6 o más, el último lanzamiento y cuando la bola arrolla
  const fuertes = turnos.filter((f) => f.v >= 6), ultimo = turnos.filter((f) => f.v).at(-1), R = elastico(DUELO, [...fuertes.map((f) => [f.da, f.da + 0.015, 0.14]), ...(ultimo ? [[ultimo.tira + 0.1, ultimo.da, 0.34]] : []), [T.remate + 0.42, T.remate + 0.56, 0.36]])
  const gana = b.empate ? null : b.gana ? 0 : 1, W = gana != null && bandos[gana], zapaton = W && !W.F.some((f) => f.F)
  // Sonidos
  di(0.6, son.corre); if (hayPic) di(T.dentro - 0.75, son.humo)
  if (bandos.some((B) => B.ap.comida)) di(T.dentro + 0.2, son.come); if (bandos.some((B) => B.ap.alcohol)) di(T.dentro + 0.35, son.sirve)
  di(T.dados, son.dados); if (todos.some((f) => f.t.energia != null)) di(T.caen + 0.15, son.rayo); if (todos.some((f) => f.t.pedo)) di(T.caen + 0.4, son.hipo)
  turnos.forEach((f) => { if (f.v) { di(f.tira + 0.1, son.tira); di(f.da, () => (f.v >= 6 ? son.bestial() : son.da(f.v))) } }); if (ultimo) di(ultimo.tira + 0.02, son.suspense); di(T.remate, son.bolon); di(T.remate + 0.55, son.golpe); di(T.bandera + 0.2, b.empate ? son.nada : W.eq === mio ? son.gana : son.pierde); if (W?.eq === mio) { di(T.bandera + 0.25, son.publico); di(T.bandera + 0.55, son.cohete) }

  // Los dados aterrizan en fila delante de los suyos
  const hueco = (B, i) => { const n = B.l.length, fila = n > 4 ? Math.ceil(n / 2) : n, r = i >= fila ? 1 : 0, m = r ? n - fila : fila; return [200 + B.s * 100 + ((r ? i - fila : i) - (m - 1) / 2) * 46, 42 + r * 58 + (n > 4 ? 0 : 8)] }
  function pintaDado(c, f, t, G) {
    const B = bandos[f.q], k = tramo(t, T.dados + f.i * 0.05, 0.85); if (k <= 0) return
    const [hx, hy] = hueco(B, f.i), y1 = G + hy, x0 = f.x, y0 = G + f.y - 60 * f.s, tipo = f.t.barrio ? 'barrio' : f.t.copa ? 'copa' : f.t.remonta ? 'nieve' : f.F.picaro ? 'picaro' : B.eq
    const re = f.t.energia != null || f.t.antes, k2 = re ? tramo(t, T.caen + 0.2, 0.65) : 0, cara = re && k2 < 0.25 ? f.t.energia ?? f.t.antes : f.t.d, e = frena(k), g = (1 - e) * (9 + f.i) + (re ? (1 - frena(max(0.001, k2))) * (k2 > 0 ? 8 : 0) : 0)
    const x = mezcla(x0, hx, suave(min(1, k * 1.2))), y = k < 0.55 ? mezcla(y0, y1, k / 0.55) - sin((k / 0.55) * PI) * 70 : y1 - (1 - rebota((k - 0.55) / 0.45)) * 0 - abs(sin(((k - 0.55) / 0.45) * PI * 2)) * (1 - k) * 34, salto = k2 > 0 && k2 < 1 ? sin(k2 * PI) * 34 : 0
    const da = t > f.tira - 0.08 && t < f.da, l = 31 * (da ? 1.18 : 1), gris = f.t.pedo && t > T.caen + 0.4
    ovalo(c, x, y1 + 15, 17, 5, 'rgba(40,30,60,.28)'); if (da) bola(c, x, y, 25, 'rgba(255,216,74,.55)', null)
    dado(c, x, y - salto, l, cara, -0.34 + g * 0.9, 0.36 + g * 0.7, g * 0.5, tipo, gris ? 0.4 : 1)
    if (k >= 1) { const m = f.t.mas, n = f.F ? f.F.n : f.t.barrio ? 'El barrio' : f.t.copa ? 'La copa' : 'Remontada'; letra(c, gris ? '¡pedo!' : n, x, y1 + 25, 11.5, gris ? '#ffd0a0' : '#fff', '#2b1a0e', 3.6, "'Alegreya Sans', sans-serif", 800); if (m && !gris) en(c, x + 15, y - 15 - salto, pum(tramo(t, T.caen - 0.1, 0.3)), 0, () => { bola(c, 0, 0, 9.5, m > 0 ? '#2c7a3f' : '#a3202c', '#fff', 1.6); letra(c, m > 0 ? `+${m}` : `−${-m}`, 0, 0.8, 11.5, '#fff', null, 0, "'Alegreya Sans', sans-serif", 800) }) }
  }
  function pintaFigura(c, f, t, G, i) {
    const B = bandos[f.q], y = G + f.y, dir = f.dir, tira = tramo(t, f.tira, 0.3), carga = t > f.tira - 0.12 && t < f.da, gano = gana === f.q && t > T.remate, pierde = gana != null && gana !== f.q
    const golpe = turnos.reduce((m, o) => (o.a === f && o.v && t > o.da ? max(m, 1 - (t - o.da) / 0.3) : m), 0), retro = golpe * 9 * -dir
    if (f.t.copa) { const k = frena(tramo(t, T.dentro, 0.55)); if (k <= 0) return; const ex = B.s * (1 - k) * 120; sombra2(c, f.x + ex, y + 17, 26); return en(c, f.x + ex, y, f.s, 0, () => { barril(c, (1 - k) * 8 * B.s); en(c, -B.s * 0, 4, 0.8, 0, () => grifo(c, tramo(t, T.dentro + 0.6, 0.2))) }) }
    if (f.t.remonta) { const k = frena(tramo(t, 0.7, 0.7)); return en(c, f.x - (1 - k) * 120, y, [dir, 1], 0, () => canon(c, -0.25, tira > 0 && tira < 1 ? sin(tira * PI) : 0)) }
    const alza = -2.6 + (tira > 0 ? frena(tira) * 3.4 : 0), brazo = carga ? -alza : gano ? 2.7 + sin(t * 11 + i) * 0.3 : null
    const fest = gano ? abs(sin((t - T.remate) * 5.5 + i * 1.3)) * 15 : 0
    if (f.t.barrio) {
      const kr = tramo(t, T.remate, 1.2), esq = pierde ? sin(tramo(kr, 0.3, 0.45) * PI) * 125 : 0, sale = pum(tramo(t, 0.35, 0.45))
      return en(c, 0, 0, 1, 0, () => vecina(c, { x: f.x + retro, y, s: f.s * max(0.01, sale), dir, t, brazo: carga ? 2.6 - (tira > 0 ? frena(tira) * 2.6 : 0) : gano ? 2.6 + sin(t * 10) * 0.3 : 1.3 + sin(t * 3) * 0.12, zapa: !(tira > 0 && tira < 1), alto: esq + fest, gira: esq ? sin(kr * 9) * 0.15 : 0, triste: pierde && kr > 0.3 }))
    }
    const brinca = tira > 0 && tira < 1 ? sin(tira * PI) * (4 + f.v * 2.2) : 0
    const o = { t: t + i, x: f.x + retro, y, s: f.s, dir, brazo: brazo ?? 0.35 + sin(t * 2.4 + i) * 0.08, otro: gano ? -2.6 : -0.35, alto: fest + brinca, feliz: gano, gira: golpe * -dir * 0.14 }
    // Entrada: el pícaro sale del humo y los demás llegan corriendo; quien defiende ya estaba
    if (f.F.picaro && f.F.entra) { const k = tramo(t, T.dentro - 0.7, 0.8); if (k > 0.22) persona(c, f.F, { ...o, s: f.s * pum(tramo(k, 0.2, 0.4)) }); humo(c, f.x, y - 48, k, 56); if (k > 0.3 && t < T.dentro + 0.9) en(c, f.x, y - 146, pum(tramo(k, 0.3, 0.4)), -0.05, () => letra(c, `¡El pícaro ${B.eq ? 'de ellos' : 'de ellas'}!`, max(96 - f.x, min(304 - f.x, 0)), 0, 17, '#e6d6ff', '#1f1633', 5)); if (k < 1) return } else if (!f.q || b.choque || f.t.apoya) { const k = tramo(t, 0.55 + i * 0.07, 0.75); if (k <= 0) return; if (k < 1) { for (let n = 0; n < 3; n++) { const u = (t * 4 + n / 3 + i * 0.3) % 1; c.globalAlpha = 1 - u; bola(c, f.x + (1 - frena(k)) * 210 * -dir - dir * (12 + u * 26), y - u * 15, 4 + u * 5, '#fff', null); c.globalAlpha = 1 } o.x += (1 - frena(k)) * 210 * -dir; o.paso = t * 17 + i; o.brazo = sin(t * 17) * 0.9; o.otro = -o.brazo } }
    // Lo que se haya puesto en la zona
    if (B.ap.comida) { const k = tramo(t, T.dentro + 0.05, 0.95); if (k > 0 && k < 1) { o.brazo = mezcla(0.6, 2.05, suave(min(1, k * 2.5))); o.algo = () => en(c, dir * 2, -8, 0.95, dir * -0.35, () => rollito(c, Math.floor(k * 4) / 3)); o.aplasta = abs(sin(k * 16)) * 0.16; o.feliz = 1 } }
    const pedo = f.t.pedo && t > T.caen + 0.4; if (pedo) { o.mareo = 1; o.gira = sin(t * 3.4) * 0.13; o.x += sin(t * 2.3) * 5; o.brazo = 1.2 + sin(t * 5) * 0.4; o.algo = () => en(c, 3, -6, 0.52, sin(t * 4) * 0.4, () => jarra(c, 0.35, t)) }
    const re = f.t.energia != null, kr = tramo(t, T.caen, 0.75); if (re && kr > 0 && kr < 1) { o.gira = sin(t * 60) * 0.07; o.brazo = 1.6; o.otro = -1.6; o.aplasta = 0.1 }
    // Remate
    const k = t - T.remate
    if (pierde && k > 0) {
      if (f.t.apoya) { const h = tramo(k, 0.35, 0.8); if (h >= 1) return; o.x += h * 230 * -dir; o.paso = t * 19; o.dir = -dir; o.brazo = 2.6; o.otro = -2.6 } else if (zapaton) { const h = tramo(k, 0.45 + abs(f.x - 200) / 500, 0.8); if (h >= 1) return; if (h > 0) { o.x += h * 260 * -dir; o.alto = sin(h * 2.2) * 260; o.gira = h * 11 * -dir; o.sinSombra = 1; o.brazo = 2.4; o.otro = -2.4 } } else { const X = bolon(k, W); if (!W || (X.x - f.x) * W.dir > -X.r * 0.7) return } // ya va dentro de la bola
    }
    if (b.empate && k > 0.5) { persona(c, f.F, { ...o, brazo: 1.9, otro: -1.9 }); return en(c, f.x, y, f.s, 0, () => { ovalo(c, 0, -4, 38, 24, '#fbfdff', '#8fb0d0', 2); ovalo(c, 0, -119, 17, 8, '#fbfdff', '#8fb0d0', 2) }) }
    persona(c, f.F, o)
    if (re && kr > 0) rayo(c, f.x, y - 105 * f.s, kr, 260)
    if (t > T.dentro && f.t.exprime && t < T.dados) letra(c, 'exprimiendo: −1', f.x, y - 134, 13, '#ffe066', '#33210f', 4)
    if (pedo) for (let n = 0; n < 3; n++) { const u = (t * 0.6 + n / 3) % 1; c.globalAlpha = 1 - u; bola(c, f.x + dir * 24 + sin(u * 9 + n) * 6, y - 96 - u * 38, 2.5 + n + u * 3, 'rgba(255,200,80,.7)', '#a86a10', 1.2); c.globalAlpha = 1 }
  }
  const sombra2 = (c, x, y, a) => ovalo(c, x, y, a, a * 0.27, 'rgba(40,30,60,.26)')
  const bolon = (k, B) => { const u = max(0, k - 0.12), r = 26 + min(46, u * 62); return { x: 200 + B.s * 150 + B.dir * u * 440, r } }
  for (const B of bandos) B.dir = -B.s

  function pinta(c, t, { H, G }) {
    copos(c, t, 400, H)
    if (W && t > T.bandera - 0.2) rayos(c, 200, G - 130, tramo(t, T.bandera - 0.2, 0.6), t, EQ[W.eq].l)
    if (W?.eq === mio) fuegos(c, t - T.bandera - 0.15, H, [EQ[W.eq].c, EQ[W.eq].l, '#ffd84a', '#7be08a'])
    const orden = todos.map((f, i) => [f, i]).sort((a, z) => a[0].y - z[0].y), kb = tramo(t, T.bandera, 0.45)
    let puesta = kb <= 0 || b.empate
    for (const [f, i] of orden) { if (!puesta && f.y > -4) { puesta = true; plantada(c, t, G, kb) } pintaFigura(c, f, t, G, i) } if (!puesta) plantada(c, t, G, kb)
    if (b.ap.alcohol || b.apD?.alcohol) for (const B of bandos) if (B.ap.alcohol) { const k = tramo(t, T.dentro + 0.55, 0.5); if (k > 0 && t < T.dados + 0.1) en(c, 200 + B.s * 100, G + 46, 0.95 * pum(min(1, k * 2)), 0, () => jarra(c, k, t)) }
    for (const B of bandos) if (B.ap.comida) { const k = tramo(t, T.dentro + 0.75, 0.6); if (k > 0 && k < 1) for (const f of B.F) if (f.F) letra(c, '+1', f.x, G + f.y - 128 * f.s - k * 16, 20 * pum(min(1, k * 2)), '#9bea7a', '#1d4a22', 5) }
    for (const f of todos) pintaDado(c, f, t, G)
    // Bolas de nieve en el aire y golpes
    for (const f of turnos) {
      if (!f.v) continue; const k = (t - f.tira - 0.1) / 0.24, x0 = f.x + f.dir * 20, y0 = G + f.y - 82 * f.s, x1 = f.a ? f.a.x : 200 - bandos[f.q].s * 90, y1 = G + (f.a ? f.a.y : 0) - 62, r = 6 + f.v * 1.7, e = bandos[f.q].eq, arco = 30 + f.v * 7, va = (q) => [mezcla(x0, x1, q), mezcla(y0, y1, q) - sin(q * PI) * arco]
      if (k > 0 && k < 1) { const [x, y] = va(k); estela(c, va, k, r * 0.8, EQ[e].l, f.v >= 5, t); if (f.t.barrio) en(c, x, y, 0.95, t * 22 * f.dir, () => zapatilla(c)); else if (f.t.copa) en(c, x, y, 0.7, t * 14 * f.dir, () => jarra(c, 0.8, t)); else { nieve(c, x, y, r * (f.t.remonta ? 1.5 : 1), t * 12) } }
      const g = tramo(t, f.da, 0.55); if (g > 0 && g < 1) { if (g < 0.5) luz(c, x1, y1, 40 + f.v * 9, f.v >= 5 ? '#ffb347' : EQ[e].l, 0.9 * (1 - g * 2)); onda(c, x1, G + (f.a ? f.a.y : 0) + 2, g, 34 + f.v * 9, '#ffffff', 4 + f.v); salpica(c, x1, y1, g, 20 + f.v * 5, 10 + f.v, f.t.copa ? '#ffd46a' : '#fff'); en(c, x1, y1 - 30 - frena(g) * 34, pum(min(1, g * 3)), 0, () => { c.globalAlpha = 1 - max(0, g - 0.6) * 2.5; letra(c, `+${f.v}`, 0, 0, 20 + f.v * 2.6, EQ[bandos[f.q].eq].l, EQ[bandos[f.q].eq].o); c.globalAlpha = 1 }) }
    }
    fuertes.forEach((f, i) => { const x = f.a ? f.a.x : 200, y = G + (f.a ? f.a.y : 0) - 118; metralla(c, x, y + 60, (t - f.da) * 1.1, 12, 230, -bandos[f.q].s); grito(c, x + bandos[f.q].s * -14, y, tramo(t, f.da, 0.75), i + f.v, bandos[f.q].eq) })
    // Remate
    const k = t - T.remate
    if (k > 0.3 && !zapaton) { const u = k - 0.45, x = b.empate ? 200 : 200 + W.dir * 95; onda(c, x, G + 6, tramo(u, 0, 0.7), 260, '#ffffff', 16); onda(c, x, G + 6, tramo(u, 0.12, 0.8), 330, b.empate ? '#ffe066' : EQ[W.eq].l, 12); metralla(c, x, G - 6, u, 34, 420, b.empate ? 0 : W.dir) }
    if (k > 0 && k < 1.6) {
      if (b.empate) { for (const B of bandos) if (k < 0.5) nieve(c, 200 + B.s * (150 - k * 270), G - 30, 24 + k * 50, k * 9 * B.dir); salpica(c, 200, G - 40, tramo(k, 0.48, 1), 190, 46); salpica(c, 201, G - 60, tramo(k, 0.5, 0.8), 120, 30) } else if (zapaton) { const u = tramo(k, 0.1, 1), x = 200 + W.s * 60 + W.dir * u * 330; en(c, x, G - 62 - sin(u * PI) * 70, 1 + u * 2.4, t * 13 * W.dir, () => zapatilla(c)) } else {
        const X = bolon(k, W), y = G + 14 - X.r; if (k > 0.1) { ovalo(c, X.x, G + 15, X.r * 0.95, X.r * 0.2, 'rgba(40,30,60,.3)'); const L = bandos[1 - gana].F.filter((f) => f.F && !f.t.apoya && (X.x - f.x) * W.dir > -X.r * 0.7), g = (k * 440) / max(30, X.r)
          L.forEach((f, i) => { const a = g * W.dir + (i / L.length) * PI * 2, d = X.r * 0.62; if (sin(a) < 0.75) persona(c, f.F, { t, x: X.x + cos(a) * d, y: y + sin(a) * d + 48 * 0.7, s: 0.7, dir: f.dir, gira: a + PI / 2, brazo: 2.2, otro: -2.2, sinSombra: 1 }) })
          c.globalAlpha = L.length ? 0.9 : 1; nieve(c, X.x, y, X.r, g * W.dir); c.globalAlpha = 1
          L.forEach((f, i) => { const a = g * W.dir + (i / L.length) * PI * 2 + 0.3, cara = f.F.cara[0]; if (cara) en(c, X.x + cos(a) * X.r * 0.55, y + sin(a) * X.r * 0.55, 0.62, a + PI / 2, () => { c.save(); c.beginPath(); c.arc(0, 0, 31, 0, 7); c.clip(); c.drawImage(cara, -42, -36, 84, 84); c.restore() }) })
          for (let i = 0; i < 6; i++) { const u = (t * 3 + i / 6) % 1; bola(c, X.x - W.dir * (X.r * 0.7 + u * 40), G + 10 - sin(u * PI) * 24, 4.500 * (1 - u) + 1, '#fff', '#8fb0d0', 1) } }
      }
    }
    if (t > T.bandera && !b.empate) { if (W.eq === mio) confeti(c, t - T.bandera, 400, H, [EQ[W.eq].c, EQ[W.eq].l, '#ffd84a', '#fff', '#59b56c']); else for (let i = 0; i < 5; i++) { const a = t * 1.5 + i * 1.257; estrella(c, 200 + cos(a) * 46, G - 116 + sin(a) * 9, 5) } }
  }
  const plantada = (c, t, G, k) => { bandera(c, 200, G - 4 - (1 - rebota(k)) * 190, 116, W.eq, t, 1); if (k > 0.35) salpica(c, 200, G - 4, tramo(t, T.bandera + 0.16, 0.5), 42, 14) }
  return {
    dur: R.reloj(dur), T: Object.fromEntries(Object.entries(T).map(([k, x]) => [k, R.reloj(x)])), evs: [[0.02, son.duelo], ...evs.map(([t, f]) => [R.reloj(t), f])].sort((a, z) => a[0] - z[0]),
    pinta: (c, r, V) => { if (r > DUELO - 0.32) pinta(c, R.guion(r), V) },
    // Lo que va pegado al cristal, sin moverse con la cámara
    encima: (c, r, { H, G }) => {
      const t = R.guion(r), k = t - T.remate, golpe = fuertes.reduce((m, f) => (t > f.da ? max(m, 1 - (t - f.da) / 0.3) : m), 0), tenso = ultimo ? tramo(t, ultimo.tira, 0.15) * (1 - tramo(t, ultimo.da, 0.12)) : 0
      foco(c, H, G, 0.5 * tramo(t, T.lucha - 0.3, 0.4) * (1 - tramo(t, T.bandera - 0.3, 0.4)) + 0.35 * tenso)
      velocidad(c, 200, G - 70, max(golpe * 0.5, tenso * 0.4, k > 0.1 && k < 0.95 ? 0.75 : 0), H, t)
      fogonazo(c, tramo(t, T.remate + 0.44, 0.35), H, 0.85); if (golpe > 0.6) fogonazo(c, 1 - golpe, H, 0.35, '255,220,140')
      if (!zapaton) cristal(c, k - 0.5, H, turnos.length)
      const de = (q) => turnos.reduce((n, f) => n + (f.q === q ? f.v * frena(tramo(t, f.da, 0.25)) : 0), 0), late = turnos.reduce((m, f) => (f.v && t > f.da ? max(m, 1 - (t - f.da) / 0.25) : m), 0)
      fuerza(c, de(0), de(1), tramo(t, T.lucha - 0.35, 0.3) * (1 - tramo(t, T.bandera - 0.1, 0.25)), 66, bandos.map((B) => B.eq), late)
      if (t > T.bandera) cartela(c, t - T.bandera - 0.12, 104, b.empate ? '¡Empate!' : b.dueno === W.eq ? '¡Aguantan!' : '¡Conquistada!', b.empate ? '#7a6a58' : EQ[W.eq].c, b.empate ? '#3d342a' : EQ[W.eq].o)
      duelo(c, r, H, bandos.map((B) => ({ eq: B.eq, nombre: B.eq ? 'Niños' : 'Niñas', dados: B.l.length ? `${B.l.length} ${B.l.length > 1 ? 'dados' : 'dado'}` : 'Sin nadie', caras: [...B.F.filter((f) => f.F && !f.t.apoya), ...B.F.filter((f) => f.F && f.t.apoya), ...B.F.filter((f) => f.t.barrio)].map((f) => (f.F ? f.F.cara[0] : 'barrio')) })))
    },
    cuenta: (r) => [0, 1].map((q) => turnos.reduce((n, f) => n + (f.q === q && R.guion(r) >= f.da ? f.v : 0), q && R.guion(r) >= T.lucha ? b.bono : 0)),
    // cámara: empieza en el letrero del sitio y se abre; con cada golpe tiembla, y se acerca al último lanzamiento y al remate
    cam: (r) => {
      const t = R.guion(r), k = suave(tramo(t, 0.05, 0.8)), q = tramo(t, T.remate + 0.44, 0.6), g = turnos.reduce((m, f) => (f.v && t > f.da ? max(m, (1 - (t - f.da) / 0.2) * f.v * (f.v >= 6 ? 0.95 : 0.4)) : m), 0) + (q > 0 && q < 1 ? (1 - q) * 13 : 0)
      const u = ultimo ? suave(tramo(t, ultimo.tira - 0.1, 0.3)) * (1 - suave(tramo(t, ultimo.da + 0.12, 0.3))) : 0, w = suave(tramo(t, T.remate + 0.15, 0.3)) * (1 - suave(tramo(t, T.remate + 0.75, 0.4))), fx = ultimo ? mezcla(ultimo.x, ultimo.a ? ultimo.a.x : 200, tramo(t, ultimo.tira + 0.1, 0.24)) : 200
      const z = mezcla(1.3, 1, k) + u * 0.34 + w * 0.12; return { z, k, x: (fx - 200) * u * (1 - z) + sin(r * 83) * g, y: cos(r * 71) * g }
    },
  }
}
