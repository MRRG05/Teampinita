// «Cosas de Mario»: la pelea contra el becario y su tanque «MUY FRÁGIL», al final del shooter (marioTiros.js).
// Tres fases y un remate: 1) romperle el blindaje; 2) embiste, y se le para rompiendo los faros; 3) la traca de cohetes; 4) las doce uvas.
// Aquí van las reglas del jefe y lo que se pinta encima de él; las piezas del tanque están en marioTanque3d.js.
import { rr, circ, ell, line, poly, drawBola, drawDiana } from './cuartelArt'
import { drawBolsa } from './resacaArt'
import { ESCALA } from './marioMapa'
import { BECARIO_DICE, BECARIO_EMBISTE, RENDIDO } from './marioDatos'
import { sfx, synth } from './sfx'
import { musica } from './musica'

const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, q) => a + (b - a) * q, suave = (q) => q * q * (3 - 2 * q)
const box = (g, x, y, w, h, r, c) => { g.fillStyle = c; rr(g, x, y, w, h, Math.min(r, w / 2, h / 2)); g.fill() }
const CARTON = ['#d3a066', '#ecc48e', '#b98449'], FIESTA = ['#ff5a6e', '#ffe066', '#7dffb0', '#7fd3ff', '#fff']

const VIDAS = [150, 290, 320] // lo que aguanta cada fase; el polvorón quita 5 en una diana
const PLACAS = [[-1.26, 1.28, 2.1], [1.26, 1.28, 2.1], [-0.98, 3.0, 0.75]] // planchas y altavoz
const FAROS = [[-1.2, 1.5, 1.8], [1.2, 1.5, 1.8]]
const DIANAS = [[-1.2, 1.25, 1.75], [1.2, 1.25, 1.75], [0, 1.05, 1.85], [-0.85, 2.25, 0.95], [0.85, 2.25, 0.95]]
const CICLO = [['canon', 'guardia', 'rafaga'], ['embiste', 'lluvia', 'canon', 'guardia', 'rafaga'], ['cohetes', 'embiste', 'lluvia', 'rafaga', 'guardia', 'canon']]
const FASES = [['¡EL TANQUE DEL BECARIO!', 'Rómpele el blindaje: las tres dianas'], ['¡AHORA EMBISTE!', 'Cuando encienda los faros, rómpelos'], ['¡LA TRACA FINAL!', 'Revienta los cohetes en el aire'], ['¡LAS DOCE UVAS!', 'Una por campanada: tócalas todas']]
const LEJOS = -83.6, UVA = 0.72

export function creaJefe({ K, B, S, C, k, F, r, dur, saca, suelta, herido, cubierto, peligro, enPant, becario, tB }) {
  const { ctx, W, H, G } = K, PT = B.PT, T3 = B.tanque
  let nidos = [24, 25, 26, 27]
  const J = { fase: 0, v: [...VIDAS], placas: [50, 50, 50], faros: [0, 0], x: 0, z: -96, ry: 0, f: 0, entra: 0, golpe: 0, retro: 0, tonto: -9, cambio: -9, sig: 0, prox: 0, diana: 2, dAt: 0, agua: 0, humo: [], acc: null, vuela: 0 }
  const enT = (a, b, c) => { const s = Math.sin(J.ry), o = Math.cos(J.ry); return [J.x + ESCALA * (a * o + c * s), ESCALA * b, J.z + ESCALA * (c * o - a * s)] } // de medidas del tanque a mundo
  const pant = (p) => { const m = enT(...p), [x, y] = B.pantalla(...m); return { x, y, s: (F * ESCALA) / Math.max(0.8, B.dist(...m)) } }
  const dice = (t, s) => { J.dice = [t, s] }, avisa = (t, s, c = '#ffe066', d = 1.8) => { J.aviso = { t, s, c, d } }
  const revienta = (p, n, cols = CARTON, f = 1.4) => { const [x, y, z] = enT(...p); B.revienta(x, y, z, n, cols, f) }
  const libre = (t) => J.entra >= 1 && !J.fin && !J.uvas && t - J.cambio > 2.2 // se le puede hacer daño

  // ---------- puntos débiles ----------
  function blancos(t) {
    if (!libre(t)) return []; const l = []
    if (t < J.tonto) l.push({ que: 'tonto', p: [0.05, 3.2, 0], r: 0.62 })
    if (J.acc?.que === 'embiste' && J.acc.u < 9) J.faros.forEach((v, i) => v > 0 && l.push({ que: 'faro', i, p: FAROS[i], r: 0.42 }))
    if (J.fase === 0) J.placas.forEach((v, i) => v > 0 && l.push({ que: 'placa', i, p: PLACAS[i], r: i > 1 ? 0.42 : 0.55 }))
    else if (!l.some((q) => q.que === 'faro')) l.push({ que: 'diana', p: DIANAS[J.diana], r: 0.36 })
    return l
  }
  function apunta(x, y, t) { // qué parte del tanque hay en ese punto
    if (J.entra < 1 || J.fin || J.uvas) return null; let m = null
    for (const b of blancos(t)) { const p = pant(b.p), d = Math.hypot(x - p.x, y - p.y); if (d < Math.max(27 * k, p.s * b.r) && (!m || d < m.d)) m = { ...b, d } }
    if (m) return m; const a = pant([0, 0, 1.8]); if (Math.abs(x - a.x) < a.s * 2.45 && y < a.y + 6 && y > a.y - a.s * 1.9) return { que: 'chapa' }; if (Math.abs(x - a.x) < a.s * 1.2 && y < a.y && y > a.y - a.s * 3.6) return { que: 'chapa' }; return null
  }
  const dist = () => B.dist(J.x, 1.5, J.z)
  function suma(n, t, x, y, txt) { const z = Math.round(n * (G.racha >= 20 ? 2 : G.racha >= 8 ? 1.5 : 1)); G.score += z; J.junta = (J.junta || 0) + z; if (txt || t - (J.junto || 0) > 0.45) { K.float(clamp(x, 70, W - 70), y - 18, `+${J.junta}${txt ? ' ' + txt : ''}`); J.junta = 0; J.junto = t } }
  function dana(b, n, t, x, y) { // n = fuerza del disparo
    if (!libre(t)) return; J.golpe = 1; const ayuda = 1 + clamp((t - J.t0 - 80) / 80, 0, 1.6), buena = b.que !== 'chapa' // si se atasca, el cartón se va ablandando
    K.burst(x, y, [...CARTON, '#fff'], buena ? 8 : 3, 0.9); S.grito = Math.min(1, S.grito + (buena ? 0.02 : 0.004)); S.marca = [t, x, y, buena]
    if (!buena) { synth.noise(0.05, 0.16, 800, 260); suma(5 * Math.min(1, n), t, x, y); if (J.fase) quita(0.8 * n * ayuda, t); return }
    G.racha++; G.mejor = Math.max(G.mejor, G.racha); G.dianas++; synth.tone(980, 0.07, 'square', 0.05, 1300); suma((b.que === 'tonto' ? 20 : 15) * Math.min(1.6, n), t, x, y)
    if (b.que === 'placa') { const antes = J.placas[b.i]; J.placas[b.i] = Math.max(0, antes - 5 * n * ayuda); J.v[0] = J.placas[0] + J.placas[1] + J.placas[2]; if (!J.placas[b.i]) { PT.placas[b.i].visible = false; revienta(b.p, 14); sfx.boom(); K.shake(13); J.tonto = Math.max(J.tonto, t + 0.9); K.puntos(150, clamp(x, 90, W - 90), y - 44, b.i > 1 ? '¡sin altavoz!' : '¡plancha fuera!'); if (J.v[0] <= 0) cambia(t) } return }
    if (b.que === 'faro') { J.faros[b.i] -= 5 * n * ayuda; if (J.faros[b.i] <= 0) { K.puntos(120, clamp(x, 80, W - 80), y - 40, '¡faro roto!'); revienta(b.p, 8, ['#fff3b0', '#fff', '#aab4c4']); synth.noise(0.2, 0.3, 5200, 900); K.shake(9); if (J.faros[0] <= 0 && J.faros[1] <= 0) derrapa(t) } return quita(2 * n * ayuda, t) }
    if (b.que === 'diana') { J.agua += n; if (J.agua >= 5) { J.agua = 0; mueveDiana(t) } }
    quita((b.que === 'tonto' ? 6 : 5) * n * ayuda, t)
  }
  const mueveDiana = (t) => { J.dAt = t; J.diana = (J.diana + 1 + r.int(0, 3)) % 5 }
  function quita(n, t) { if (J.fase === 0 || J.uvas) return; J.v[J.fase] = Math.max(0, J.v[J.fase] - n); if (!J.v[J.fase]) J.fase < 2 ? cambia(t) : campanadas(t) }
  function cambia(t) {
    J.fase++; J.cambio = t; J.acc = J.aviso = null; J.sig = 0; J.prox = t + 3; J.tonto = t + 1.4; S.bolas = []; K.shake(20); sfx.boom(); synth.noise(0.8, 0.4, 1500, 90); revienta([0, 2, 1.4], 20, CARTON, 1.7); K.puntos(300, W / 2, H * 0.66, '¡FASE SUPERADA!'); dice(t + 2.5, BECARIO_DICE[J.fase]); mueveDiana(t)
    for (const e of S.en) if (peligro(e)) { e.st = 'huye'; e.s0 = t }
    if (J.fase === 1) { PT.solapas[0].visible = false; saca('p', [1.75, 1.7, -78.4], { regalo: 'uvas' }, t) } else { PT.solapas[1].visible = false; PT.traca.visible = true; saca('p', [-1.75, 1.7, -78.4], { regalo: 'roscon' }, t) }
  }
  function derrapa(t) { J.acc = { que: 'derrape', at: t, z: J.z, dir: r.next() < 0.5 ? -1 : 1 }; J.tonto = t + 4.4; K.shake(18); sfx.boom(); synth.tone(900, 0.8, 'sawtooth', 0.08, 180); K.puntos(200, W / 2, H * 0.64, '¡FRENADO EN SECO!'); avisa(t + 0.3, '¡Está mareado! ¡Dale al becario!', '#7dffb0', 2.6); S.vida = Math.min(5, S.vida + 1) }

  // ---------- ataques: cada uno avanza con su reloj u y devuelve true al acabar ----------
  const boca = () => enT(Math.sin(PT.tubo.rotation.y) * 2, 2.25, 2.8)
  const ATAQUES = {
    canon(a, t) { // la bola gorda: se ve cómo carga
      const n = J.fase === 2 ? 2 : 1; if (!a.ini) { a.ini = 1; synth.tone(170, 1.05, 'sawtooth', 0.06, 560) } J.carga = clamp(a.u / 1.05, 0, 1)
      if (a.u > 1.05) { J.carga = 0; for (let i = 0; i < n; i++) suelta({ o: boca(), at: t + i * 0.5, T: 1.5, gorda: 1, hp: 5, dx: i * 0.3 }); J.retro = 1; K.shake(8); synth.noise(0.35, 0.45, 1100, 160); return true }
    },
    rafaga(a, t) { // barrido de bolas pequeñas: no da tiempo a reventarlas todas
      if (!a.ini) { a.ini = 1; a.n = 0; a.d = r.next() < 0.5 ? -1 : 1; avisa(t, '¡Ráfaga! ¡Al suelo!', '#ff8a96', 2.2); synth.tone(300, 0.7, 'square', 0.05, 900) }
      while (a.n < 9 && a.u > 0.95 + a.n * 0.15) { const q = a.n / 8; suelta({ o: enT(a.n % 2 ? 0.5 : -0.5, 2.3, 1.5), at: t, T: 1.15, hp: 1, dx: a.d * (q * 1.5 - 0.75), poco: 1 }); synth.noise(0.06, 0.2, 2600, 300); J.golpe = 0.6; a.n++ } return a.u > 2.6
    },
    lluvia(a, t) { // regalos en paracaídas; uno trae un corazón
      if (!a.ini) { a.ini = 1; a.n = 0; a.c = r.int(1, 3); avisa(t, '¡Llueven regalos! ¡Reviéntalos!', '#ffe066', 2.2) }
      while (a.n < 5 && a.u > 0.6 + a.n * 0.32) { suelta({ que: 'regalo', o: enT(0.92, 3.3, -0.5), at: t, T: 3.1 + a.n * 0.22, hp: 1, dx: ((a.n * 2) % 5) / 2 - 1, premio: a.n === a.c, c: a.n }); synth.tone(220, 0.22, 'square', 0.06, 760); a.n++ } return a.u > 2.6
    },
    cohetes(a, t) { // salen de la traca y vienen haciendo eses
      if (!a.ini) { a.ini = 1; a.n = 0; avisa(t, '¡Cohetes! ¡Dispárales!', '#ffe066', 2) }
      while (a.n < 4 && a.u > 0.8 + a.n * 0.45) { suelta({ que: 'cohete', o: enT((a.n - 1.5) * 0.8, 3.8, -0.8), at: t, T: 2.5, hp: 1, dx: (a.n % 2 ? 0.35 : -0.35), f: a.n * 1.7, c: a.n, cola: [] }); PT.cohetes[a.n + 1].visible = false; synth.noise(0.7, 0.28, 900, 5000); K.shake(4); a.n++ } if (a.u > 3.6) { PT.cohetes.forEach((c) => (c.visible = true)); return true }
    },
    guardia(a, t) { // pide refuerzos
      if (!a.ini) { a.ini = 1; dice(t, '¡A mí la guardia!'); synth.tone(392, 0.16, 'square', 0.06); synth.tone(523, 0.26, 'square', 0.06, 0, 0.18); const l = r.shuffle(nidos).slice(0, J.fase + 1); l.forEach((n, i) => saca('n', n, { tipo: J.fase && !i ? 2 : 0 }, t)); if (J.fase) saca('c', [r.pick([-1.7, 1.7]), -81], {}, t); if (J.fase === 2) saca('d', [0, 3.4, -77.5], {}, t) } return a.u > 1.8
    },
    embiste(a, t) { // recula, enciende los faros y se lanza; se para rompiéndolos
      const T = J.fase === 1 ? 4 : 3.5; if (!a.ini) { a.ini = 1; J.faros = [30, 30]; dice(t, BECARIO_EMBISTE[J.fase - 1]); avisa(t + 0.2, '¡Que embiste! ¡A los faros!', '#ff8a96', 2.6); synth.tone(70, 1.6, 'sawtooth', 0.13, 150); synth.tone(440, 0.4, 'square', 0.06, 440, 0.3); synth.tone(440, 0.4, 'square', 0.06, 440, 0.85) }
      if (a.u < 1.6) { a.z = -88.5; polvo(t, 0.4); return } const q = (a.u - 1.6) / T
      if (q < 1) { J.z = lerp(a.z0 ?? (a.z0 = J.z), -75.4, q ** 1.7); J.vz = 1; polvo(t, 1); K.shake(1.5 + q * 3.5); if (Math.floor(a.u * 7) !== a.p) { a.p = Math.floor(a.u * 7); synth.tone(64 + q * 50, 0.13, 'sawtooth', 0.1, 50) } if (J.z > -80.4 && !J.pasa) { J.pasa = 1; for (const e of S.en) if (e.que === 'p' && e.st !== 'muere') { e.st = 'muere'; e.s0 = t } for (const n of [26, 27]) { S.en.filter((e) => e.nido === n).forEach((e) => { e.st = 'huye'; e.s0 = t }); B.rompeCaja(n) } nidos = [24, 25]; sfx.boom() } return }
      if (!a.choca) { a.choca = t; K.shake(28); sfx.boom(); synth.noise(0.6, 0.5, 900, 60); if (cubierto()) K.hit(120, W / 2, H * 0.6, '¡Por los pelos!'); else herido(t, 2) } a.z = LEJOS; J.vz = 0; return t - a.choca > 1.8
    },
    derrape(a, t) { const q = clamp(a.u / 0.7, 0, 1); J.z = a.z + suave(q) * 0.9; a.z1 = J.z; J.giro = a.dir * 0.62 * suave(q); if (q < 1) polvo(t, 1.4); if (a.u > 4.4) { J.giro = 0; a.z = null; return true } },
  }
  const polvo = (t, n) => { for (const d of [-1, 1]) if (Math.random() < n * 0.5) humo(enT(d * 2, 0.2, 1.9), t, '#fff', 0.5, 0.8) }
  function humo(p, t, c = '#5b5468', v = 1, T = 1.7) { if (J.humo.length < 34) J.humo.push({ x: p[0], y: p[1], z: p[2], t, c, v, T, a: (Math.random() - 0.5) * 0.9, l: p[0] < J.x ? -1.3 : 1.3,  r: 0.24 + Math.random() * 0.22 }) }

  // ---------- las doce uvas ----------
  function campanadas(t) {
    J.uvas = { at: t, n: 0, ok: 0, l: [], z0: J.z }; J.acc = null; J.carga = 0; S.bolas = []; S.fuego = null; S.arma = 'uvas'; S.muni = 80; S.recarga = 0; K.shake(20); sfx.boom(); dice(t - 0.4, BECARIO_DICE[3]); revienta([0, 2, 1.4], 18, CARTON, 1.6); PT.cohetes.forEach((c) => (c.visible = false)); musica.stop(0.4)
    for (const e of S.en) if (peligro(e)) { e.st = 'huye'; e.s0 = t } else if (e.st !== 'muere') { e.st = 'muere'; e.s0 = t }
  }
  function uvas(t) {
    const U = J.uvas, a = t - U.at; if (U.vuelta) { if (t - U.vuelta > 0.6) vence(t); return }
    while (U.n < 12 && a > 3.2 + U.n * UVA) { let x, y, i = 0; do { x = lerp(W * 0.15, W * 0.85, r.next()); y = lerp(K.top + 96 * k, H * 0.66, r.next()) } while (i++ < 12 && U.l.some((u) => t - u.at < 1.6 && Math.hypot(u.x - x, u.y - y) < 92 * k)); U.l.push({ x, y, at: t, i: U.n }); U.n++; for (const [f, v] of [[523, 0.13], [1046, 0.05], [1568, 0.025]]) synth.tone(U.n % 2 ? f : f * 0.84, 1.3, 'sine', v) }
    for (const u of U.l) if (!u.ok && !u.mal && t - u.at > 1.7) u.mal = t
    if (!U.pide && U.n === 12 && U.l.every((u) => u.ok || u.mal)) { U.pide = t; S.grito = 1; if (U.ok === 12) { K.puntos(500, W / 2, H * 0.4, '¡LAS DOCE!'); sfx.level() } } if (U.pide && t - U.pide > 4) grita(t)
  }
  function tocaUva(x, y, t) { // true si las uvas se quedan con el toque
    const U = J.uvas; if (!U || J.fin) return false; if (U.pide) { if (t - U.pide > 0.25) grita(t); return true }
    const u = U.l.filter((q) => !q.ok && !q.mal && Math.hypot(q.x - x, q.y - y) < 46 * k).sort((a, b) => a.at - b.at)[0]; if (u) { u.ok = t; U.ok++; K.hit(60, u.x, u.y - 14, U.ok === 6 ? '¡media docena!' : ''); K.burst(u.x, u.y, ['#9ccf52', '#dcf5a8', '#fff'], 16, 1.3); synth.tone(520 * 2 ** (U.ok / 12), 0.16, 'triangle', 0.14, 520 * 2 ** (U.ok / 12) * 1.5) } return true
  }
  function grita(t) { const U = J.uvas; if (U.vuelta) return; U.vuelta = t; S.voz(t) }

  function vence(t) {
    J.fin = t; J.v = [0, 0, 0]; S.bolas = []; G.tanque = 1; K.puntos(600 + Math.round(Math.max(0, dur - t)) * 10, W / 2, H * 0.3, '¡TANQUE DESTRUIDO!'); K.shake(30); sfx.boom(); synth.noise(1.2, 0.5, 1800, 70); J.golpe = 0; J.vuela = 0.01; PT.placas.forEach((p) => (p.visible = false))
    for (let i = 0; i < 3; i++) revienta([(i - 1) * 1.2, 1.6, 1], 14, [...CARTON, ...FIESTA], 1.9); for (const e of S.en) if (peligro(e)) { e.st = 'muere'; e.s0 = t }
  }

  // ---------- cada fotograma ----------
  return {
    J, blancos, apunta, dana, dist, tocaUva, revienta, pant, libre,
    llega(t) { J.t0 = t; J.prox = t + 6; J.dAt = t; synth.tone(60, 2.4, 'sawtooth', 0.13, 90); K.shake(12); musica.play('jefe', 1) },
    onda(t) { if (!libre(t)) return; J.tonto = t + 2.8; J.acc = J.acc?.que === 'derrape' ? J.acc : null; J.carga = 0; J.vz = 0; J.prox = Math.max(J.prox, t + 3); const [x, y] = B.pantalla(...enT(0, 2, 1)); if (J.fase === 0) { const i = J.placas.findIndex((v) => v > 0); if (i >= 0) dana({ que: 'placa', i, p: PLACAS[i] }, 5, t, x, y) } else dana({ que: 'tonto' }, 3.4, t, x, y) }, // el grito también lo marea
    update(dt, t) {
      const a = t - J.t0; T3.visible = true; J.entra = clamp((a - 0.4) / 2.6, 0, 1); becario.m.visible = J.entra > 0; J.golpe = Math.max(0, J.golpe - dt * 6); J.retro = Math.max(0, J.retro - dt * 3); J.humo = J.humo.filter((h) => t - h.t < h.T)
      if (J.fin) return final(dt, t)
      if (a > 1.1 && !J.hola) { J.hola = 1; dice(t, BECARIO_DICE[0]) } if (J.entra < 1) { polvo(t, 0.7); if (Math.floor(a * 6) !== J.pie) { J.pie = Math.floor(a * 6); synth.tone(58, 0.14, 'sawtooth', 0.08, 46); K.shake(4) } }
      if (J.uvas) uvas(t); else if (t > dur - 26 && J.entra >= 1) campanadas(t) // se acaba el año: a las uvas, como esté
      if (J.fin) return
      const quieto = t < J.tonto || J.uvas || t - J.cambio < 2.2; if (libre(t) && t - J.dAt > 4) mueveDiana(t)
      if (J.acc) { J.acc.u = t - J.acc.at; if (ATAQUES[J.acc.que](J.acc, t)) { J.acc = null; J.vz = 0; J.prox = t + (J.fase === 2 ? 1 : 1.5) + r.next() * 0.6 } } else if (J.entra >= 1 && !quieto && t > J.prox) { const l = CICLO[J.fase]; J.acc = { que: l[J.sig++ % l.length], at: t, u: 0 } }
      // moverse
      const que = J.acc?.que, w = [0.42, 0.52, 0.66][J.fase]; if (!quieto && J.entra >= 1 && !['embiste', 'derrape', 'rafaga'].includes(que)) J.f += dt * w * 1.7; const X = que === 'embiste' || J.uvas ? 0 : Math.sin(J.f) * 2, Z = J.acc?.z ?? (J.uvas ? -82 : LEJOS + Math.sin(J.f * 2) * 0.7)
      if (J.entra < 1) { J.z = lerp(-97, LEJOS, 1 - (1 - J.entra) ** 2); J.x = 0 } else { if (que !== 'derrape') J.x = lerp(J.x, X, Math.min(1, dt * 2.6)); if (!J.vz && que !== 'derrape') J.z = lerp(J.z, Z, Math.min(1, dt * 1.9)) }
      J.ry = lerp(J.ry, que === 'embiste' || J.uvas ? 0 : J.giro || Math.cos(J.f) * -0.3, Math.min(1, dt * (J.giro ? 9 : 3)))
      T3.position.set(J.x + Math.sin(t * 50) * J.golpe * 0.05, Math.abs(Math.sin(t * 9)) * 0.03, J.z); T3.rotation.set(J.vz ? -0.035 : 0, J.ry, 0)
      // piezas
      PT.torre.rotation.z = lerp(PT.torre.rotation.z, J.fase === 2 ? 0.09 : 0, dt * 3); PT.torre.rotation.y = lerp(PT.torre.rotation.y, t < J.tonto ? Math.sin(t * 5) * 0.35 : Math.atan2(C.x - J.x, C.z - J.z) - J.ry, Math.min(1, dt * 5)); PT.tubo.position.z = 0.95 - J.retro * 0.45; PT.traca.position.y = lerp(PT.traca.position.y, J.fase === 2 ? 0.75 : -0.5, dt * 2.4)
      const car = J.carga || 0; PT.bola.visible = car > 0 || !!(J.uvas && !J.uvas.vuelta && t - J.uvas.at > 1); PT.bola.scale.setScalar(J.uvas ? 0.4 + clamp((t - J.uvas.at - 1) / 10, 0, 1) * 1.7 : 0.25 + car * 0.8); PT.banda.offset.y -= dt * (J.vz ? 3 : 0.7); for (const q of PT.ruedas) q.rotateY(dt * (J.vz ? 9 : 2.4)); PT.placas.forEach((p, i) => { if (i < 2) p.rotation.x = -0.12 + (J.placas[i] < 16 ? Math.sin(t * 22) * 0.05 : 0) })
      const luz = que === 'embiste'; PT.faros.forEach((f, i) => f.material.color.set(luz ? (J.faros[i] > 0 ? '#fffbe0' : '#2a1a24') : J.fase ? '#c9b48a' : '#8d7a66')); if (Math.random() < dt * (J.uvas ? 1 : 2 + J.fase * 4)) humo(enT(0.92, 3.4, -0.6), t, J.fase ? '#4a4358' : '#8b8498'); if (J.fase === 2 && !J.uvas && Math.random() < dt * 5) humo(enT(-1.3, 2, 0.4), t)
      const [bx, by, bz] = enT(0.05, 2.62, -0.1); becario.pinta(tB(t < J.tonto ? 'mareo' : car > 0 || luz || J.fase === 2 ? 'furia' : 'risa', false, Math.floor(t * 5) % 2)); becario.pos(bx, by + Math.abs(Math.sin(t * 5)) * 0.05, bz)
    },
    detras(t) { // faros, humo y dianas: por debajo de las bolas y del arma
      for (const h of J.humo) { const q = (t - h.t) / h.T, [x, y, ok] = B.pantalla(h.x + (h.a + (h.c === '#fff' ? 0 : h.v * h.l)) * q, h.y + q * 1.7 * h.v, h.z); if (!ok) continue; const R = (h.r * (1 + q * 2.4) * F) / B.dist(h.x, h.y, h.z); ctx.globalAlpha = (h.c === '#fff' ? 0.7 : 0.3) * (1 - q); circ(ctx, x, y, R, h.c) } ctx.globalAlpha = 1
      if (J.fin || J.entra < 1) return
      if (J.acc?.que === 'embiste') J.faros.forEach((v, i) => { if (v <= 0) return; const p = pant(FAROS[i]), R = p.s * 1.05, q = ctx.createRadialGradient(p.x, p.y, 1, p.x, p.y, R); q.addColorStop(0, 'rgba(255,250,215,.95)'); q.addColorStop(0.3, 'rgba(255,240,170,.5)'); q.addColorStop(1, 'rgba(255,240,170,0)'); ctx.fillStyle = q; ctx.fillRect(p.x - R, p.y - R, R * 2, R * 2) })
      for (const b of blancos(t)) { const p = pant(b.p), s = Math.max(1.05 * k, p.s / 44); if (b.que === 'tonto') { for (let i = 0; i < 5; i++) { const q = t * 4 + (i * TAU) / 5; K.txt('★', p.x + Math.cos(q) * p.s * 0.62, p.y - p.s * 0.75 + Math.sin(q) * p.s * 0.17, 15 * k, '#ffe066', '#5a3a08', 4) } ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(125,255,176,.95)'; ctx.beginPath(); ctx.arc(p.x, p.y - p.s * 0.1, p.s * (0.62 + Math.sin(t * 9) * 0.04), 0, TAU); ctx.stroke() } else drawDiana(ctx, p.x, p.y, Math.min(s, 2.4 * k), t); const v = b.que === 'placa' ? J.placas[b.i] / 50 : b.que === 'faro' ? J.faros[b.i] / 30 : 0; if (v) { ctx.lineWidth = 4.5; ctx.strokeStyle = 'rgba(30,10,40,.65)'; ctx.beginPath(); ctx.arc(p.x, p.y, 24 * Math.min(s, 2.4 * k), 0, TAU); ctx.stroke(); ctx.strokeStyle = v < 0.4 ? '#ff5a6e' : '#7dffb0'; ctx.beginPath(); ctx.arc(p.x, p.y, 24 * Math.min(s, 2.4 * k), -Math.PI / 2, -Math.PI / 2 + TAU * v); ctx.stroke() } }
    },
    encima(t) { // vida, avisos, bocadillos, uvas y el final
      if (J.entra >= 1 && !J.fin) {
        const w = Math.min(250 * k, W * 0.7), by = K.top + 24 * k, x0 = W / 2 - w / 2; if (!J.uvas) { box(ctx, x0 - 3, by - 3, w + 6, 17, 8, 'rgba(20,10,30,.8)'); for (let i = 0; i < 3; i++) { const q = i < J.fase ? 0 : J.v[i] / VIDAS[i], a = w / 3 - 3, x = x0 + (2 - i) * (w / 3) + 1.5; box(ctx, x, by, a, 11, 4, 'rgba(255,255,255,.14)'); if (q > 0.04) box(ctx, x, by, a * q, 11, 4, ['#e0a24c', '#ff8a3c', '#ff4a60'][i]) } K.txt('TANQUE «MUY FRÁGIL»', W / 2, by + 6, 10.5, '#fff', 'rgba(60,30,10,.8)', 3, 'system-ui') }
        const c = t - (J.fase ? J.cambio + 0.3 : J.t0 + 3.4); if (!J.uvas && c > 0 && c < 2.3) K.cartel(...FASES[J.fase], c, H * 0.27)
        const v = J.aviso, q = v && t - v.t; if (v && q > 0 && q < v.d && !J.uvas) { ctx.save(); ctx.globalAlpha = clamp((v.d - q) / 0.3, 0, 1); K.txt(v.s, W / 2, by + 36 * k, Math.min(21 * k, (W * 1.85) / v.s.length) * (q < 0.15 ? 0.7 + q * 2 : 1), v.c, '#3a0a16', 7); ctx.restore() }
      }
      if (J.dice && t > J.dice[0] && t - J.dice[0] < 2.2 && !J.fin) { const p = pant([0, 4.05, 0]); K.bocadillo(clamp(p.x, 90, W - 90), Math.max(p.y, K.top + 118 * k), J.dice[1], { s: 13.5 * k, bg: '#ffe9ec' }) }
      if (J.uvas && !J.fin) pintaUvas(t); if (J.fin) pintaFin(t)
    },
  }

  function uva(x, y, R, a = 1) { ctx.globalAlpha = a; circ(ctx, x, y + R * 0.07, R, '#4f7a22'); circ(ctx, x, y, R * 0.94, '#9ccf52'); ell(ctx, x - R * 0.32, y - R * 0.36, R * 0.3, R * 0.2, '#ecfbc4', -0.6); line(ctx, x, y - R * 0.86, x + R * 0.12, y - R * 1.3, '#6b4526', R * 0.15); poly(ctx, [[x + R * 0.1, y - R * 1.2], [x + R * 0.75, y - R * 1.55], [x + R * 0.62, y - R * 0.95]], '#5f8a2e'); ctx.globalAlpha = 1 }
  function pintaUvas(t) {
    const U = J.uvas, a = t - U.at; if (a < 3.6) K.cartel(...FASES[3], a - 1.8, H * 0.3)
    if (U.vuelta) { const p = pant([0, 2, 2.4]), q = clamp((t - U.vuelta) / 0.6, 0, 1); drawBola(ctx, lerp(W / 2, p.x, q), lerp(H * 0.55, p.y, q), lerp(H * 0.24, p.s * 0.5, suave(q)), t * 3); return }
    const w = Math.min(W - 40, 300 * k); for (let i = 0; i < 12; i++) { const u = U.l[i], x = W / 2 - w / 2 + (i + 0.5) * (w / 12), y = K.top + 34 * k; if (u?.ok) uva(x, y, 10 * k); else { circ(ctx, x, y, 9 * k, 'rgba(20,8,40,.6)'); if (u?.mal) K.txt('×', x, y, 15 * k, '#ff8a96', '#3a0a16', 3) } }
    for (const u of U.l) { const b = t - u.at; if (u.ok) continue; if (u.mal) { const q = (t - u.mal) / 0.35; if (q < 1) uva(u.x, u.y + q * 26, 30 * k * (1 - q * 0.4), 1 - q); continue } const z = b < 0.16 ? b / 0.16 : 1 + Math.sin(b * 11) * 0.04, q = clamp(b / 1.7, 0, 1); uva(u.x, u.y, 31 * k * z); K.txt(u.i + 1, u.x, u.y + 2, 24 * k * z, '#fff', '#3f6a1a', 6); ctx.lineWidth = 5; ctx.strokeStyle = q > 0.65 ? '#ff5a6e' : '#fff'; ctx.beginPath(); ctx.arc(u.x, u.y, 39 * k, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - q)); ctx.stroke() }
    if (U.pide) { const q = t - U.pide, z = 1 + Math.sin(q * 11) * 0.06, y = H * 0.52, R = 66 * k * Math.min(1, q * 6); circ(ctx, W / 2, y + 6, R * z, '#5a3a08'); circ(ctx, W / 2, y, R * z, '#ffd23f'); ctx.save(); ctx.beginPath(); ctx.arc(W / 2, y, Math.max(0, R * z - 5), 0, TAU); ctx.clip(); K.tropa(ctx, 'mario', 'jarras', 'shout', W / 2, y + 80 * k, 1.5 * k); ctx.restore(); ctx.lineWidth = 5; ctx.strokeStyle = '#fff'; ctx.beginPath(); ctx.arc(W / 2, y, Math.max(0, R * z - 4), 0, TAU); ctx.stroke(); K.txt('¡GRITA!', W / 2, y + R * 0.82, 34 * k, '#ffe066', '#8a0f22', 9); K.txt('y devuélvele la bola', W / 2, y + R * 0.82 + 28 * k, 16 * k, '#fff', '#3a1230', 5) }
  }

  // ---------- el final: revienta, la torreta sale volando y asoma el becario ----------
  function final(dt, t) {
    const a = t - J.fin; T3.rotation.set(0, J.ry, 0); T3.position.set(J.x, 0, J.z); PT.bola.visible = false; PT.faros.forEach((f) => f.material.color.set('#2a1a24'))
    for (const [i, s] of [[1, 0.35], [2, 0.75], [3, 1.15]]) if (a > s && J.pum !== i && (J.pum || 0) < i) { J.pum = i; sfx.boom(); K.shake(14); revienta([(i - 2) * 1.3, 1.2, 1.2], 12, [...CARTON, ...FIESTA], 1.6); humo(enT(i - 2, 1.4, 1), t, '#6a6076', 1.2) }
    const y = 1.7 + a * 9 - a * a * 6.2; PT.torre.visible = y > -1; PT.torre.position.y = y; PT.torre.position.x = a * 1.5; PT.torre.rotation.z = -a * 3.4; PT.casco.scale.y = lerp(1, 0.52, suave(clamp((a - 0.2) / 0.5, 0, 1))); PT.casco.rotation.z = 0.05 * clamp(a * 2, 0, 1)
    if (Math.random() < dt * 9) humo(enT((Math.random() < 0.5 ? -1 : 1) * (1.3 + Math.random()), 1, 0.6), t, '#5b5468', 1.1); const q = clamp((a - 1) / 0.5, 0, 1); becario.m.visible = q > 0; becario.pinta(tB('llanto', true, Math.floor(t * 4) % 2)); const [x, , z] = enT(0, 0, 0.5); becario.pos(x, lerp(-1.2, 0.95, suave(q)), z)
    if (a > 1.2 && !J.rinde) { J.rinde = 1; sfx.star(); musica.play('abeto', 1) } if (a > 1.1 && t > (J.fuegos || 0)) { J.fuegos = t + 0.34; const X = lerp(W * 0.12, W * 0.88, Math.random()), Y = lerp(K.top + 40, H * 0.36, Math.random()), c = FIESTA[Math.floor(Math.random() * 4)]; K.burst(X, Y, [c, '#fff', c], 26, 1.7); synth.noise(0.25, 0.14, 2400, 300) }
  }
  function pintaFin(t) {
    const q = t - J.fin - 1.5; if (q < 0) return; const p = pant([0, 2.35, 0.5]); K.bocadillo(clamp(p.x, 110, W - 110), p.y, RENDIDO, { s: 14 * k, bg: '#ffe9ec' }); K.cartel('¡CHURROS RECUPERADOS!', `${J.uvas?.ok || 0} uvas y ${S.rescatados} de la tropa a salvo`, q, H * 0.24)
    drawBolsa(ctx, W / 2, H * 0.94 + (1 - suave(clamp(q / 0.4, 0, 1))) * 160, 3 * k)
  }
}
