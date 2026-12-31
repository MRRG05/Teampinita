// Reglas de «Andrea entre dos tierras»: los tres laberintos, cómo persigue cada uno y qué pasa cuando se cruzan. Sin dibujos ni sonidos:
// lo que ocurre se apunta en S.ev y lo cuenta Laberinto.jsx. Así se puede jugar solo, a toda velocidad, para ajustar la dificultad.
import { makeRng } from './rng.js'

export const COLS = 15, ROWS = 18
// '#' casa · '.' piñita · 'o' jeringa · ' ' calle sin nada. La fila 7 u 8, abierta por los lados: se sale por un lado y se entra por el otro.
const espejo = (l) => l + [...l].slice(0, 7).reverse().join('')
const EIXAMPLE = ['########', '#.......', '#.##.###', '#.##.###', '#o......', '#.#####.', '#.#####.', ' .......', '#.##.##.', '#.##.##.', '####....', '#..#.###', '#.##.###', '#o......', '#.#####.', '#.#####.', '#.......', '########']
const TRIANA = ['########', '#......#', '#.#.##..', '#.#.##.#', '#o......', '##.##.#.', '#..#..#.', '#.##.##.', ' .......', '##.#.###', '#..#....', '#.##.###', '#o.....#', '#.##.#.#', '#.#.....', '#.#.##.#', '#.......', '########']
EIXAMPLE[10] = '#.##....'; EIXAMPLE[11] = '#.##.###'
const cierra = (l) => l.replace(/^ /, '#')
export const MAPAS = [EIXAMPLE.map(espejo), TRIANA.map(espejo), EIXAMPLE.map((l, r) => cierra(l) + [...cierra(TRIANA[r])].slice(0, 7).reverse().join('')).map((l, r) => (r === 14 || r === 15 ? l.slice(0, 7) + '#' + l.slice(8) : l))]

export const DIRS = { l: [-1, 0], r: [1, 0], u: [0, -1], d: [0, 1] }
const OPP = { l: 'r', r: 'l', u: 'd', d: 'u' }
const KD = ['u', 'l', 'd', 'r']
const wrap = (c) => (c + COLS) % COLS
export const abierta = (m, c, r) => r >= 0 && r < ROWS && m[r][wrap(c)] !== '#'

// caza: recto (a por ti) · corta (se te adelanta) · corre (si te ve en línea recta, acelera) · paseo (va a su aire)
export const GENTE = {
  gegant: { b: 0, n: 'El gigante', caza: 'recto', v: 0.94 }, drac: { b: 0, n: 'El dragón', caza: 'corre', v: 0.9 },
  tio: { b: 0, n: 'El tió', caza: 'paseo', v: 0.82, deja: 'turron' }, caganer: { b: 0, n: 'El caganer', caza: 'corta', v: 0.9, deja: 'caca' },
  costalero: { b: 1, n: 'El costalero', caza: 'recto', v: 0.94 }, caballo: { b: 1, n: 'El caballo de Feria', caza: 'corre', v: 0.92 },
  senora: { b: 1, n: 'La señora del abanico', caza: 'corta', v: 0.92 }, cunado: { b: 1, n: 'El cuñado', caza: 'paseo', v: 0.85, deja: 'rebujito' },
}
export const RONDAS = [
  { dur: 60, quien: ['gegant', 'drac', 'caganer', 'tio'], v: 3.8, dormida: 7 },
  { dur: 60, quien: ['costalero', 'caballo', 'senora', 'cunado'], v: 4.2, dormida: 6.5 },
  { dur: 75, quien: ['gegant', 'costalero', 'drac', 'caballo', 'caganer', 'senora', 'tio', 'cunado'], v: 3.7, dormida: 6 },
]
const VA = 5.6 // casillas por segundo de Andrea
const PLAZA = [[[7, 7], [4, 7], [10, 7], [7, 10]], [[7, 8], [4, 8], [10, 8], [7, 10]], [[1, 1], [13, 1], [4, 4], [10, 4], [1, 7], [13, 8], [4, 10], [10, 10]]]
const SALIDA = [7, 16]
export const PTS = { pina: 10, jeringa: 50, duerme: 150, plato: 300, turron: 60, paz: 500, limpio: 400, pillada: 150 }

export function distancias(m, c, r) { // casillas hasta (c, r) desde todas partes
  const D = new Int16Array(COLS * ROWS).fill(999), q = [[wrap(c), r]]; D[r * COLS + wrap(c)] = 0
  for (let i = 0; i < q.length; i++) { const [x, y] = q[i], k = D[y * COLS + x] + 1; for (const d of KD) { const a = wrap(x + DIRS[d][0]), b = y + DIRS[d][1]; if (abierta(m, a, b) && D[b * COLS + a] > k) { D[b * COLS + a] = k; q.push([a, b]) } } }
  return D
}
export const donde = (e) => { const [x, y] = e.d ? DIRS[e.d] : [0, 0]; return [e.c + x * e.f, e.r + y * e.f] }
const casilla = (e) => (e.d && e.f > 0.5 ? [wrap(e.c + DIRS[e.d][0]), e.r + DIRS[e.d][1]] : [e.c, e.r])
const lejos = (a, b) => { const [x, y] = donde(a), [u, v] = donde(b); let dx = Math.abs(x - u); dx = Math.min(dx, COLS - dx); return Math.hypot(dx, y - v) }

export function nueva(seed, ronda = 0) {
  const S = { rng: makeRng(seed), t: 0, score: 0, ev: [], ronda: -1, pilladas: 0, dormidos: 0, platos: 0, paces: 0, pinas: 0, fin: false }
  empieza(S, ronda); return S
}
function empieza(S, n) {
  const R = RONDAS[n], m = MAPAS[n]
  Object.assign(S, { ronda: n, R, m, left: R.dur, fase: 'intro', fT: 2.4, jeringa: 0, combo: 0, paz: 0, cosas: [], quedan: 0, caidas: 0, plato: 0, limpia: false })
  S.suelo = m.map((l) => [...l].map((x) => (x === '.' ? 1 : x === 'o' ? 2 : 0))); S.suelo[SALIDA[1]][SALIDA[0]] = 0
  S.quedan = S.suelo.flat().filter((x) => x === 1).length; S.total = S.quedan
  S.P = { c: SALIDA[0], r: SALIDA[1], d: null, f: 0, want: null, inv: 0, lento: 0, cara: 'r' }
  S.M = R.quien.map((k, i) => ({ k, ...GENTE[k], i, casa: PLAZA[n][i] })); coloca(S, true)
  S.ev.push(['ronda', n])
}
function coloca(S, primera) {
  S.M.forEach((e, i) => { if (e.est === 'mesa') return; Object.assign(e, { c: e.casa[0], r: e.casa[1], d: null, f: 0, est: 'normal', hasta: 0, sale: S.t + (primera ? 2.4 : 0) + (S.ronda === 2 ? 0.5 + (i >> 1) * 1.6 : 0.4 + i * 2.6), cool: 0, deja_: S.t + 7 + i * 2, con: null }) })
}

export function gira(S, d) { // el dedo pide un giro
  const P = S.P; P.want = d; if (!P.d) return
  if (d === OPP[P.d] && P.f > 0) { P.c = wrap(P.c + DIRS[P.d][0]); P.r += DIRS[P.d][1]; P.f = 1 - P.f; P.d = d } // media vuelta en el acto
  else if (d !== P.d && P.f > 0 && P.f < 0.34 && abierta(S.m, P.c + DIRS[d][0], P.r + DIRS[d][1])) { P.f = 0; P.d = d } // se le ha pasado la esquina por poco: se le perdona
}
function anda(S, e, dist, elige) {
  for (let g = 0; dist > 1e-6 && g < 6; g++) {
    if (e.f === 0) { const d = elige(e); if (!d) { e.d = null; return } e.d = d }
    const q = Math.min(dist, 1 - e.f); e.f += q; dist -= q
    if (e.f > 0.9999) { e.c = wrap(e.c + DIRS[e.d][0]); e.r += DIRS[e.d][1]; e.f = 0 }
  }
}
const libres = (S, e) => KD.filter((d) => abierta(S.m, e.c + DIRS[d][0], e.r + DIRS[d][1]))

function rumbo(S, e) { // hacia dónde tira cada uno al llegar a una esquina
  let op = libres(S, e); if (op.length > 1 && e.d) op = op.filter((d) => d !== OPP[e.d])
  if (op.length === 1) return op[0]
  const P = S.P, val = (D) => (d) => D[(e.r + DIRS[d][1]) * COLS + wrap(e.c + DIRS[d][0])]
  const mejor = (f, s = 1) => op.reduce((a, d) => (s * f(d) < s * f(a) ? d : a))
  if (S.jeringa > 0) return S.rng.next() < 0.3 ? S.rng.pick(op) : mejor(val(S.dP), -1)
  const calma = (S.t + e.i * 1.7) % 12 < 4.2 || P.inv > 0
  if (calma) return S.rng.next() < 0.5 ? S.rng.pick(op) : mejor(val(distancias(S.m, ...e.casa)))
  if (e.caza === 'paseo' && S.rng.next() < 0.6) return S.rng.pick(op)
  if (S.rng.next() < 0.18) return S.rng.pick(op)
  if (e.caza === 'corta' && P.d && S.dP[e.r * COLS + e.c] > 4) {
    let c = P.c, r = P.r; for (let i = 0; i < 4 && abierta(S.m, c + DIRS[P.d][0], r + DIRS[P.d][1]); i++) { c = wrap(c + DIRS[P.d][0]); r += DIRS[P.d][1] }
    return mejor(val(distancias(S.m, c, r)))
  }
  return mejor(val(S.dP))
}
function enLinea(S, e) { // ¿ve a Andrea calle abajo?
  if (!e.d) return false; const [pc, pr] = casilla(S.P)
  let c = e.c, r = e.r; for (let i = 0; i < 7; i++) { if (c === pc && r === pr) return true; c = wrap(c + DIRS[e.d][0]); r += DIRS[e.d][1]; if (!abierta(S.m, c, r)) return false }
  return false
}
const suma = (S, p, e, txt) => { S.score += p; S.ev.push(['pts', p, ...donde(e), txt]) }

export function paso(S, dt) {
  if (S.fin) return
  S.t += dt
  if (S.fase !== 'juego') {
    S.fT -= dt; if (S.fT > 0) return
    if (S.fase === 'intro' || S.fase === 'pillada') { if (S.fase === 'pillada') { Object.assign(S.P, { c: SALIDA[0], r: SALIDA[1], d: null, f: 0, want: null, inv: 2.4, lento: 0 }); coloca(S) } S.fase = 'juego'; return }
    if (S.ronda < 2 && !S.solo) empieza(S, S.ronda + 1); else { S.fin = true; S.ev.push(['fin']) }
    return
  }
  const { P, R, m } = S
  S.left = Math.max(0, S.left - dt); P.inv = Math.max(0, P.inv - dt); P.lento = Math.max(0, P.lento - dt)
  if (S.jeringa > 0) { S.jeringa = Math.max(0, S.jeringa - dt); if (!S.jeringa) { S.combo = 0; S.ev.push(['despiertan']) } }
  // Andrea
  const antes = P.c * 99 + P.r
  anda(S, P, VA * (P.lento ? 0.55 : 1) * dt, (e) => { const op = libres(S, e); return op.includes(e.want) ? e.want : op.includes(e.d) ? e.d : null })
  if (P.d === 'l' || P.d === 'r') P.cara = P.d
  if (!S.dP || S.dm !== m || antes !== P.c * 99 + P.r) { S.dP = distancias(m, P.c, P.r); S.dm = m }
  const [pc, pr] = casilla(P), q = S.suelo[pr][pc]
  if (q) {
    S.suelo[pr][pc] = 0
    if (q === 1) { S.score += PTS.pina; S.pinas++; S.quedan--; S.ev.push(['pina', pc, pr]) }
    else { S.jeringa = R.dormida; S.combo = 0; suma(S, PTS.jeringa, P); S.ev.push(['jeringa']); for (const e of S.M) if (e.est === 'normal' && e.d && e.f > 0) { e.c = wrap(e.c + DIRS[e.d][0]); e.r += DIRS[e.d][1]; e.f = 1 - e.f; e.d = OPP[e.d] } }
  }
  if (!S.quedan) { // calle limpia: premio y se vuelve a llenar
    suma(S, PTS.limpio + (S.ronda < 2 ? Math.round(S.left) * 15 : 0), P, '¡Todo recogido!'); S.ev.push(['limpio']); S.limpia = true
    if (S.ronda < 2) return acaba(S, 'limpio')
    m.forEach((l, r) => [...l].forEach((x, c) => { if (x === '.') { S.suelo[r][c] = 1; S.quedan++ } }))
  }
  // platos de cada tierra
  if (S.plato < 3 && R.dur - S.left > [9, 26, 44][S.plato]) { const [c, r] = S.rng.pick([[4, 4], [10, 4], [7, 7], [4, 13], [10, 13]].filter(([c, r]) => abierta(m, c, r) && Math.hypot(c - P.c, r - P.r) > 3)); S.cosas.push({ k: 'plato', v: S.plato, c, r, hasta: S.t + 10 }); S.plato++; S.ev.push(['plato']) }
  for (const x of [...S.cosas]) {
    if (S.t > x.hasta) { S.cosas.splice(S.cosas.indexOf(x), 1); continue }
    if (x.c !== pc || x.r !== pr) continue
    if (x.k === 'plato') { S.platos++; suma(S, PTS.plato, P); S.ev.push(['come', x.v]) } else if (x.k === 'turron') { suma(S, PTS.turron, P); S.ev.push(['turron']) } else if (P.inv || S.jeringa) continue; else { P.lento = 1.5; S.ev.push(['pisa', x.k]) }
    S.cosas.splice(S.cosas.indexOf(x), 1)
  }
  // los que persiguen
  for (const e of S.M) {
    if (e.est === 'mesa') continue
    if ((e.est === 'dormido' || e.est === 'pelea' || e.est === 'para') && S.t >= e.hasta) { if (e.est === 'pelea') { e.cool = S.t + 3.5; e.con = null } e.est = 'normal'; if (e.par) { S.cosas.push({ k: e.par, c: e.c, r: e.r, hasta: S.t + 12 }); e.par = null } }
    if (e.est !== 'normal' || S.t < e.sale) continue
    if (e.deja && S.t > e.deja_ && e.f === 0 && !S.jeringa) { e.deja_ = S.t + 8 + S.rng.next() * 3; e.est = 'para'; e.hasta = S.t + 0.9; e.par = e.deja; S.ev.push(['suelta', e.k, e.i]); continue }
    const ve = e.caza === 'corre' && !S.jeringa && enLinea(S, e); if (ve && !e.ve) S.ev.push(['corre', e.k, e.i]); e.ve = ve
    const prisa = 1 + 0.1 * (1 - S.left / R.dur) - Math.min(0.2, S.caidas * 0.05) // van apretando, pero a quien pillan mucho le aflojan
    anda(S, e, R.v * e.v * prisa * (S.jeringa ? 0.55 : ve ? 1.24 : 1) * dt, (z) => rumbo(S, z))
  }
  // catalanes contra andaluces: si se cruzan, discuten
  if (S.ronda === 2) for (const a of S.M) for (const b of S.M) if (a.b < b.b && a.est === 'normal' && b.est === 'normal' && !S.jeringa && S.t > a.cool && S.t > b.cool && S.t > a.sale && S.t > b.sale && lejos(a, b) < 0.75) {
    Object.assign(b, { c: a.c, r: a.r, d: a.d, f: a.f }); a.est = b.est = 'pelea'; a.hasta = b.hasta = S.t + 6; a.con = b.i; b.con = a.i; S.ev.push(['pelea', a.i, b.i])
  }
  for (const e of S.M) {
    if (e.est === 'mesa' || e.est === 'dormido' || lejos(e, P) > (e.est === 'pelea' || S.jeringa ? 0.8 : 0.6)) continue
    if (e.est === 'pelea') { // Andrea pone paz: esos dos se sientan a la mesa
      const o = S.M[e.con]; S.paz++; S.paces++; e.est = o.est = 'mesa'; suma(S, PTS.paz + (S.paz - 1) * 100, P, '¡Haya paz!'); S.ev.push(['paz', S.paz, e.i, o.i])
      if (S.paz === 4) { suma(S, 1000 + Math.round(S.left) * 20, P, '¡Todos a la mesa!'); return acaba(S, 'mesa') }
    } else if (S.jeringa > 0) { S.combo++; S.dormidos++; e.est = 'dormido'; e.hasta = S.t + 6; suma(S, PTS.duerme * S.combo, e); S.ev.push(['duerme', e.i, S.combo]) }
    else if (!P.inv && S.t > e.sale) { S.score = Math.max(0, S.score - PTS.pillada); S.pilladas++; S.caidas++; S.ev.push(['pillada', e.k, e.i, ...donde(P)]); S.fase = 'pillada'; S.fT = 1.3; return }
  }
  if (S.left <= 0) acaba(S, 'tiempo')
}
function acaba(S, por) { S.fase = 'acaba'; S.fT = S.ronda === 2 ? 0.6 : 2; S.por = por; S.ev.push(['acaba', S.ronda, por]) }
