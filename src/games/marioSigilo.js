// «Cosas de Mario», Operación Resaca: la llamada por radio y la infiltración en la base del becario, vista desde arriba.
// Se arrastra el dedo por cualquier sitio para moverse. A la guardia se la tumba por la espalda; dentro de la caja no te ven si estás quieto,
// y si silbas van a mirar. Es de noche: una capa oscura con agujeros de luz (farolillos, linternas y la puerta).
import { rr, circ, ell, poly, line, drawChurro, makeTropa } from './cuartelArt'
import { makeSellos, drawCaja, drawMarioEspalda } from './resacaArt'
import { sfx, synth } from './sfx'
import { musica } from './musica'
import { RADIO, SALAS, PILLADO, CAJA_DICE, SILBO, NADA, INTRUSO, DORMIR, ENTRO } from './marioDatos'

const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, q) => a + (b - a) * q
const box = (g, x, y, w, h, r, c) => { g.fillStyle = c; rr(g, x, y, w, h, Math.min(r, w / 2, h / 2)); g.fill() }
const giro = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d } // lo que falta para ir de a hasta b

// ---------- la radio ----------
export function radio(K) {
  const { ctx, W, H } = K, k = clamp(Math.min(H / 600, W / 370), 0.74, 1.25), top = K.top, grande = makeTropa(K.dpr, 2.6), S = { n: 0, at: 0 }
  // el plano de la base, que se va encendiendo con lo que cuentan: los churros, los rehenes y por dónde va a entrar
  const NAVES = [[0.02, 0.56, 0.24, 0.4, 'PATIO'], [0.02, 0.06, 0.24, 0.42, 'ALMACÉN'], [0.31, 0.06, 0.3, 0.42, 'FUERTE'], [0.31, 0.56, 0.3, 0.4, 'CADENA'], [0.66, 0.06, 0.32, 0.9, 'PLAZA']], RUTA = [[0.14, 1.1], [0.14, 0.78], [0.14, 0.3], [0.44, 0.3], [0.46, 0.76], [0.8, 0.62]]
  function planoBase(t, a, y0, V, V2) {
    const y1 = H - 42 * k, h = y1 - y0, w = Math.min(W * 0.88, h * 2.1), x0 = (W - w) / 2, n = S.n, q = clamp((t - 0.5) / 0.7, 0, 1); if (h < 84 * k) return; const X = (u) => x0 + u * w, Y = (v) => y0 + v * h, late = 0.5 + 0.5 * Math.sin(t * 7)
    ctx.save(); ctx.beginPath(); ctx.rect(x0 - 8, y0 - 8, w + 16, (h + 16) * q); ctx.clip(); ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(31,107,85,.45)'; ctx.beginPath(); for (let i = 0; i <= 14; i++) { ctx.moveTo(X(i / 14), y0); ctx.lineTo(X(i / 14), y1) } for (let i = 0; i <= 7; i++) { ctx.moveTo(x0, Y(i / 7)); ctx.lineTo(x0 + w, Y(i / 7)) } ctx.stroke()
    for (const [i, [u, v, b, c, s]] of NAVES.entries()) { const on = (n >= 4 && i === 3) || (n >= 2 && i === 2) || i === 4; ctx.fillStyle = `rgba(89,224,176,${on ? 0.1 + 0.07 * late : 0.05})`; ctx.fillRect(X(u), Y(v), b * w, c * h); ctx.lineWidth = 2; ctx.strokeStyle = on ? V : V2; ctx.strokeRect(X(u), Y(v), b * w, c * h); K.txt(s, X(u + b / 2), Y(v) + 10 * k, Math.min(10.5 * k, w / 34), on ? V : V2, '#000', 0, 'system-ui') }
    ctx.fillStyle = '#06120f'; for (const [u, v, b, c] of [[0.11, 0.46, 0.06, 0.12], [0.245, 0.26, 0.08, 0.1], [0.43, 0.46, 0.06, 0.12], [0.6, 0.68, 0.07, 0.12]]) ctx.fillRect(X(u), Y(v), b * w, c * h) // las puertas
    if (n >= 2) { ctx.save(); ctx.globalAlpha = n === 2 || n === 3 ? 0.55 + 0.45 * late : 0.9; for (const [d, g] of [[-9, -0.5], [0, 0.1], [9, 0.55]]) { ctx.save(); ctx.translate(X(0.46) + d * k, Y(0.3)); ctx.rotate(g); ctx.lineWidth = 5 * k; ctx.lineCap = 'round'; ctx.strokeStyle = '#ffd98a'; ctx.beginPath(); ctx.moveTo(0, -10 * k); ctx.lineTo(0, 10 * k); ctx.stroke(); ctx.restore() } ctx.restore() }
    if (n >= 4) for (let i = 0; i < 6; i++) { const x = X(0.36 + i * 0.04), y = Y(0.84) - (i % 2) * 6 * k; ctx.globalAlpha = n === 4 ? 0.5 + 0.5 * Math.abs(Math.sin(t * 5 + i)) : 0.9; circ(ctx, x, y - 6 * k, 3.2 * k, '#ffe9a8'); box(ctx, x - 3.4 * k, y - 2 * k, 6.8 * k, 7 * k, 2, '#ffe9a8') } ctx.globalAlpha = 1
    K.txt('¿?', X(0.82), Y(0.44), 26 * k, n >= 4 ? '#ff8a7a' : V2, '#000', 0) // lo que hay en la plaza no lo sabe nadie
    const lar = n < 5 ? 0 : n === 5 ? clamp((a - 0.4) / 2.4, 0, 1) : 1; if (lar) { const L = RUTA.map(([u, v]) => [X(u), Y(v)]), d = L.slice(1).map((p, i) => Math.hypot(p[0] - L[i][0], p[1] - L[i][1])), tot = d.reduce((x, y) => x + y, 0); let r = lar * tot; ctx.lineWidth = 3 * k; ctx.setLineDash([7 * k, 5 * k]); ctx.lineDashOffset = -t * 22; ctx.strokeStyle = '#ffe066'; ctx.beginPath(); ctx.moveTo(...L[0]); let fin = L[0]; for (let i = 0; i < d.length && r > 0; i++) { const f = Math.min(1, r / d[i]); fin = [lerp(L[i][0], L[i + 1][0], f), lerp(L[i][1], L[i + 1][1], f)]; ctx.lineTo(...fin); r -= d[i] } ctx.stroke(); ctx.setLineDash([]); circ(ctx, fin[0], fin[1], (6 + late * 2) * k, '#ffe066'); circ(ctx, fin[0], fin[1], 3 * k, '#5a2a1a') } else { circ(ctx, X(0.14), Y(1.0) + 4, (5 + late * 2) * k, '#ffe066') }
    const b = (t * 0.32) % 1; ctx.fillStyle = 'rgba(89,224,176,.1)'; ctx.fillRect(x0, Y(b) - 16, w, 16); ctx.fillStyle = 'rgba(89,224,176,.4)'; ctx.fillRect(x0, Y(b), w, 1.4); ctx.restore()
  }
  const habla = () => { S.dura = 0; const n = S.n; K.voz.di(`radio.${n}`, { v: 1.05, tarda: 0.12 }).then((d) => { if (S.n === n) S.dura = d }) }
  const pasa = (t, esc) => { if (S.n >= RADIO.length - 1) { esc.done = true; return } S.n++; S.at = t; habla(); synth.tone(1180, 0.05, 'square', 0.03); synth.tone(1480, 0.05, 'square', 0.03, null, 0.06) }
  return {
    id: 'radio', dur: 999, escena: true, manual: true, musica: 'sigilo', S,
    empieza() { for (const d of [0, 0.16, 0.5, 0.66]) synth.tone(1480, 0.09, 'square', 0.045, 1320, d) },
    update(dt, t) { if (!S.va && t > 0.85) { S.va = 1; habla() } if (t - S.at > Math.max(4.4, (S.dura || 0) + 0.8)) pasa(t, this) },
    down(x, y, id, t) { if (t < 0.6) return; if (y < top + 44 * k && x > W * 0.6) { this.done = true; return } const l = RADIO[S.n][1].length / 42; if (t - S.at < l) S.at = t - l; else pasa(t, this) },
    draw(t) {
      ctx.fillStyle = '#06120f'; ctx.fillRect(0, 0, W, H); const [quien, txt, cara] = RADIO[S.n], a = t - S.at, n = Math.min(txt.length, Math.floor(a * 42)), hab = n < txt.length
      const pw = Math.min(W * 0.35, 150 * k), ph = pw * 1.22, py = top + 48 * k + Math.max(0, H - 560 * k) * 0.2 + 10 * k, abre = clamp(t / 0.35, 0, 1), V = '#59e0b0', V2 = '#1f6b55'
      K.txt('◀ OPERACIÓN RESACA ▶', W * 0.33, top + 22 * k, 13 * k, V, '#000', 0, 'system-ui'); box(ctx, W - 96 * k, top + 8 * k, 84 * k, 28 * k, 14, 'rgba(89,224,176,.16)'); K.txt('Saltar ▸▸', W - 54 * k, top + 22.5 * k, 13 * k, V, '#000', 0, 'system-ui')
      for (const [who, x, m] of [['paula', W * 0.04, 'happy'], ['mario', W * 0.96 - pw, 'idle']]) { // los dos retratos, en verde
        const yo = quien === who, y = py + ph * 0.5 * (1 - abre); ctx.save(); rr(ctx, x, y, pw, ph * abre, 6); ctx.clip(); ctx.fillStyle = '#0b2a22'; ctx.fillRect(x, py, pw, ph); grande(ctx, who, who === 'mario' && yo ? 'grito' : 'idle', yo ? cara : m === 'happy' ? 'idle' : m, x + pw / 2 + (yo && hab ? Math.sin(t * 19) * 1.2 : 0), py + ph * 0.56 + (pw / 68) * 52, pw / 68)
        ctx.globalCompositeOperation = 'color'; ctx.fillStyle = '#1f9f78'; ctx.fillRect(x, py, pw, ph); ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = 'rgba(4,20,15,.26)'; for (let i = 0; i < ph; i += 4) ctx.fillRect(x, py + i, pw, 1.6); if (!yo) { ctx.fillStyle = 'rgba(3,14,11,.45)'; ctx.fillRect(x, py, pw, ph) } ctx.restore()
        ctx.lineWidth = 2.4; ctx.strokeStyle = yo ? V : V2; rr(ctx, x, y, pw, ph * abre, 6); ctx.stroke(); K.txt(who === 'mario' ? 'CAPITÁN MARIO' : 'PAULA (EN CASA)', x + pw / 2, py + ph + 14 * k, Math.min(11.5 * k, pw / 10), yo ? V : V2, '#000', 0, 'system-ui') }
      // la frecuencia y las barras de señal
      const cx = W / 2, cw = W * 0.92 - pw * 2 - 18; K.txt('PTT', cx, py + 14 * k, 11 * k, V2, '#000', 0, 'system-ui'); K.txt('31.12', cx, py + ph * 0.36, Math.min(30 * k, cw / 2.5), V, '#04140f', 4); for (let i = 0; i < 9; i++) { const q = hab ? 0.35 + 0.65 * Math.abs(Math.sin(t * 9 + i * 1.7)) : 0.18, h = ph * 0.3 * q; ctx.fillStyle = i < 6 ? V : V2; ctx.fillRect(cx - cw / 2 + (i * cw) / 9 + 1, py + ph * 0.86 - h, cw / 9 - 3, h) }
      // lo que dicen
      const fs = Math.min(23 * k, W / 16.5), y0 = py + ph + 46 * k; ctx.font = `700 ${fs}px system-ui`; const L = ['']; for (const p of txt.split(' ')) { const q = L.at(-1), z = q ? q + ' ' + p : p; if (q && ctx.measureText(z).width > W * 0.86) L.push(p); else L[L.length - 1] = z }
      let q = n; L.forEach((l, i) => { const s = l.slice(0, Math.max(0, q)); q -= l.length + 1; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = quien === 'mario' ? '#eafff6' : '#ffe9a8'; ctx.fillText(s, W * 0.07, y0 + i * fs * 1.36) })
      planoBase(t, a, py + ph + 46 * k + fs * 1.36 * 3.4, V, V2)
      if (!hab) { ctx.globalAlpha = 0.6 + 0.4 * Math.sin(t * 4); K.txt('Toca para seguir ▸', W / 2, H - 22, 14, V, '#000', 0, 'system-ui'); ctx.globalAlpha = 1 }
    },
  }
}

// ---------- la infiltración ----------
const SOLIDO = '=#To', TAPA = '=#T', N = 11 // o = barril: no se pasa, pero se ve por encima
export function sigilo(K) {
  const { ctx, W, H, dpr, G } = K, r = K.rng(21), T = Math.min(W / N, 54), k = T / 34, ox = (W - T * N) / 2, dur = 115, u = 0.45 * k, sel = makeSellos(dpr, u * 1.04), bt = { x: W - 48 * k, y: H - 50 * k, r: 37 * k }, bs = { x: W - 41 * k, y: H - 130 * k, r: 28 * k }, SILBA = 3, pc = !!window.matchMedia?.('(pointer: fine)').matches
  const S = { n: -1, at: -9, m: { x: 5.5, y: 15, d: -Math.PI / 2, v: 0 }, g: [], caja: false, joy: null, camY: 0, vistos: 0, pillado: 0, alerta: 0, sale: 0, churros: 0, dentro: 0, tut: {}, silba: -9, pasos: [] }, teclas = new Set()
  const salas = SALAS.map((s) => ({ ...s, filas: s.mapa.length })), fondos = []
  const cel = (x, y) => { const f = salas[S.n].mapa[y]; return f ? f[x] || '=' : '=' }, solido = (x, y) => SOLIDO.includes(cel(Math.floor(x), Math.floor(y)))
  // ¿se ve b desde a? paso corto por la cuadrícula
  const rayo = (x, y, a, R) => { const c = Math.cos(a) * 0.12, s = Math.sin(a) * 0.12; let d = 0; while (d < R) { x += c; y += s; d += 0.12; if (TAPA.includes(cel(Math.floor(x), Math.floor(y)))) return d } return R }
  const libre = (a, b) => { const d = Math.hypot(b.x - a.x, b.y - a.y); return rayo(a.x, a.y, Math.atan2(b.y - a.y, b.x - a.x), d) >= d - 0.05 }
  const camino = (a, b) => { // por el pasillo más corto (a, b en casillas)
    const sx = Math.floor(a.x), sy = Math.floor(a.y), tx = Math.floor(b.x), ty = Math.floor(b.y), id = (x, y) => y * N + x, de = new Map([[id(tx, ty), null]]), q = [[tx, ty]]
    while (q.length) { const [x, y] = q.shift(); if (x === sx && y === sy) { const p = de.get(id(x, y)); return p ? { x: p[0] + 0.5, y: p[1] + 0.5 } : { x: b.x, y: b.y } } for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!de.has(id(x + i, y + j)) && !SOLIDO.includes(cel(x + i, y + j))) { de.set(id(x + i, y + j), [x, y]); q.push([x + i, y + j]) } }
    return null
  }
  const anda = (o, dx, dy) => { const R = 0.3, choca = (x, y) => solido(x - R, y - R) || solido(x + R, y - R) || solido(x - R, y + R) || solido(x + R, y + R); if (!choca(o.x + dx, o.y)) o.x += dx; else if (dx) { const c = Math.floor(o.y) + 0.5 - o.y; if (!solido(o.x + Math.sign(dx) * 0.6, o.y) && Math.abs(c) > 0.02) o.y += Math.sign(c) * Math.min(Math.abs(c), Math.abs(dx)) } if (!choca(o.x, o.y + dy)) o.y += dy; else if (dy) { const c = Math.floor(o.x) + 0.5 - o.x; if (!solido(o.x, o.y + Math.sign(dy) * 0.6) && Math.abs(c) > 0.02) o.x += Math.sign(c) * Math.min(Math.abs(c), Math.abs(dy)) } } // y resbala hacia el hueco en las esquinas

  function entra(n, t, otra) {
    const s = salas[n]; S.n = n; S.at = t; S.caja = false; S.m = { x: s.inicio[0] + 0.5, y: s.inicio[1] + 0.5, d: -Math.PI / 2, v: 0 }; S.alerta = 0; S.pillado = 0; S.pasos = []; S.dice2 = null; musica.hurry(false); if (n && !otra) K.voz.di(`entro.${n}`, { v: 1.1, tarda: 0.35 }); if (!otra) { S.visto = false; S.veces = 0; S.relevo = 0; S.k = s.churros.map(([x, y]) => ({ x: x + 0.5, y: y + 0.5 })); S.dormidos = new Set() }
    S.g = s.guardias.map((q, i) => ({ ...q, i, d0: S.veces % q.p.length })).map((q) => ({ ...q, x: q.p[q.d0][0] + 0.5, y: q.p[q.d0][1] + 0.5, w: (q.d0 + 1) % q.p.length, d: q.mira ? (q.mira[0] * Math.PI) / 180 : 0, st: S.dormidos.has(q.i) ? 'ko' : 'ronda', ve: 0, pausa: 0, at: t })); if (!fondos[n]) fondos[n] = pintaSala(s, T, dpr); S.joy = null; S.camY = clamp(S.m.y - (H / T) * 0.62, -K.top / T - 1.05, s.filas - H / T + 1.6)
  }
  const alcance = (g) => (g.st === 'alerta' ? 5 : (g.tipo === 'v' ? 4.6 : 3.7) * (1 - Math.min(3, S.veces) * 0.11)) // si te pillan mucho en una sala, ven un poco menos
  const suelta = (g, lista, id, t, v = 0.85) => { const l = r.pick(lista); g.dice = [t, l]; K.voz.di(`${id}.${lista.indexOf(l)}`, { v }) } // lo dice en voz alta y con su bocadillo
  function silba(t) { // van a ver qué ha sido eso; quien ya te persigue, ni caso
    if (S.fin || S.pillado || S.sale || t < 0 || t - S.silba < SILBA) return; S.silba = t; S.tut.silba = 1; synth.tone(1750, 0.13, 'sine', 0.1, 2350); synth.tone(2350, 0.26, 'sine', 0.1, 1500, 0.17)
    const van = S.g.filter((g) => g.st !== 'ko' && g.st !== 'alerta' && g.tipo !== 'v' && Math.hypot(g.x - S.m.x, g.y - S.m.y) < 6.2).sort((a, b) => Math.hypot(a.x - S.m.x, a.y - S.m.y) - Math.hypot(b.x - S.m.x, b.y - S.m.y)); van.forEach((g, i) => { g.st = 'ruido'; g.at = t + i * 0.25; g.duda = 0; g.busca = 0; g.chiste = 0; g.meta = { x: S.m.x, y: S.m.y } }); if (van[0]) setTimeout(() => { if (van[0].st === 'ruido') suelta(van[0], SILBO, 'silbo', S.t) }, 420)
  }
  const oye = (g, t) => { if (g.st !== 'alerta') { g.st = 'alerta'; g.at = t; g.pierde = 0; g.meta = { x: S.m.x, y: S.m.y }; g.dice = null } }
  const v0 = (g) => g.tipo === 'v' // los muñecos de nieve no hablan
  function alerta(g, t) { if (g.tipo !== 'v') oye(g, t); for (const o of S.g) if (o !== g && o.st !== 'ko' && o.tipo !== 'v' && Math.hypot(o.x - g.x, o.y - g.y) < (g.tipo === 'v' ? 9 : 4)) oye(o, t); if (!S.alerta) { S.vistos++; K.falla(0); K.shake(7); musica.hurry(true); if (!v0(g)) suelta(g, INTRUSO, 'intruso', t, 1); synth.tone(1245, 0.5, 'square', 0.07); synth.tone(1865, 0.5, 'sawtooth', 0.05); synth.tone(988, 0.5, 'square', 0.05) } S.alerta = t; S.visto = true }
  const cae = (t, g) => { S.pillado = t; if (S.veces >= 2 && g) { S.dormidos.add(g.i); S.relevo = t } // a la tercera, quien te pilla se queda frito: nadie se atasca
    S.joy = null; S.dice = r.pick(PILLADO); K.voz.di(`pillado.${PILLADO.indexOf(S.dice)}`, { tarda: 0.25 }); S.veces++; K.falla(40, ox + S.m.x * T, (S.m.y - S.camY) * T - 50 * k); sfx.bad(); K.shake(10) }

  function guardia(g, dt, t) {
    if (g.st === 'ko') return; const s = salas[S.n], v = g.tipo === 'v', R = alcance(g), dx = S.m.x - g.x, dy = S.m.y - g.y, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx), oculto = S.caja && (S.m.v < 0.05 || S.quieto > 0.12)
    const ve = t - S.at > 0.8 && !S.sale && !oculto && d < R && Math.abs(giro(g.d, a)) < (g.st === 'alerta' ? 0.95 : 0.56) && libre(g, S.m)
    if (g.st !== 'alerta') {
      g.ve = clamp(g.ve + (ve ? dt / (0.3 + 0.55 * (d / R) + Math.min(3, S.veces) * 0.12) * (S.caja ? 0.55 : 1) : -dt * 0.7), 0, 1); if (ve && g.ve > 0.3 && !g.duda) { g.duda = t; synth.tone(520, 0.12, 'triangle', 0.07, 700) } if (g.duda && !ve && t - g.duda > 1.2) g.duda = 0
      if (g.ve >= 1) { g.duda = 0; alerta(g, t); if (v) g.ve = 0.6; return }
      if (d < 0.66 && !S.caja && !v && !S.sale) { if (Math.cos(giro(g.d, a)) < 0.25) { g.st = 'ko'; g.at = t; g.duda = 0; S.dormidos.add(g.i); K.hit(110, ox + g.x * T, (g.y - S.camY) * T - 56 * k, '¡a dormir!'); sfx.good(); synth.noise(0.12, 0.25, 700, 200); G.dormidos = (G.dormidos || 0) + 1; g.dice = null; { const l = r.pick(DORMIR); S.dice2 = [t, l]; K.voz.di(`dormir.${DORMIR.indexOf(l)}`, { v: 1.2, tarda: 0.1 }) }; return } if (d < 0.5) return cae(t, g) }
      if (oculto && d < 1.06 && !g.chiste) { g.chiste = t; g.frase = r.pick(CAJA_DICE); K.voz.di(`caja.${CAJA_DICE.indexOf(g.frase)}`, { v: 0.8 }); g.pausa = 1.5 }
    }
    let meta = null, vel = 1.5
    if (g.st === 'alerta') {
      if (ve) { g.pierde = 0; g.meta = { x: S.m.x, y: S.m.y }; S.alerta = t } else { g.pierde += dt; if (g.pierde < 0.7 && !oculto) g.meta = { x: S.m.x, y: S.m.y } }
      if (d < 0.52 && !S.sale) return cae(t, g); if (g.pierde > 2.8) { g.st = 'vuelve'; g.ve = 0; g.duda = t; g.chiste = 0; S.alerta = 0; if (!v0(g)) suelta(g, NADA, 'nada', t); return } vel = 2.75; meta = Math.hypot(g.meta.x - g.x, g.meta.y - g.y) > 0.25 ? camino(g, g.meta) : null; if (!meta) g.d += dt * 3; if (t - g.at < 0.45) meta = null
    } else if (g.duda) { g.d += giro(g.d, a) * Math.min(1, dt * (ve ? 5 : 0)); return } else if (g.st === 'ruido') { // va a ver quién ha silbado, mira a un lado y a otro y se vuelve
      const q = Math.hypot(g.meta.x - g.x, g.meta.y - g.y); if (t < g.at + 0.4) { g.d += giro(g.d, Math.atan2(g.meta.y - g.y, g.meta.x - g.x)) * Math.min(1, dt * 7); return }
      if (!g.busca && q > (oculto ? 0.95 : 0.5) && t - g.at < 9) { vel = 1.95; meta = camino(g, g.meta) } if (!meta) { if (!g.busca) { g.busca = t; g.d0 = g.d } if (t - g.busca > 2.1) { g.st = 'vuelve'; g.pausa = 0; if (!g.chiste) suelta(g, NADA, 'nada', t); return } g.d = g.d0 + Math.sin((t - g.busca) * 3) * 1.15; return }
    } else if (v || g.p.length < 2) { if (g.mira) { const i = Math.floor((t + g.i * 0.7) / (g.cada || 2.2)) % g.mira.length, q = giro(g.d, (g.mira[i] * Math.PI) / 180); g.d += clamp(q, -dt * 2, dt * 2) } if (!v && Math.hypot(g.p[0][0] + 0.5 - g.x, g.p[0][1] + 0.5 - g.y) > 0.15) meta = camino(g, { x: g.p[0][0] + 0.5, y: g.p[0][1] + 0.5 }) } else {
      if (g.pausa > 0) { g.pausa -= dt; return } const [px, py] = g.p[g.w], q = { x: px + 0.5, y: py + 0.5 }; if (Math.hypot(q.x - g.x, q.y - g.y) < 0.08) { g.w = (g.w + 1) % g.p.length; g.pausa = g.espera ?? 0.5; g.st = 'ronda'; return } meta = camino(g, q)
    }
    if (meta) { const aa = Math.atan2(meta.y - g.y, meta.x - g.x), m = Math.min(vel * dt, Math.hypot(meta.x - g.x, meta.y - g.y)); g.d += giro(g.d, aa) * Math.min(1, dt * (g.st === 'alerta' ? 12 : 7)); g.x += Math.cos(aa) * m; g.y += Math.sin(aa) * m; g.anda = t }
    void s
  }

  // en el ordenador, también con el teclado
  const TK = { KeyW: 'w', ArrowUp: 'w', KeyS: 's', ArrowDown: 's', KeyA: 'a', ArrowLeft: 'a', KeyD: 'd', ArrowRight: 'd' }, mete = () => { if (S.fin || S.pillado || S.sale) return; S.caja = !S.caja; S.tut.caja = 1; synth.noise(0.12, 0.25, S.caja ? 900 : 1800, 250) }
  const kd = (e) => { if (e.ctrlKey || e.metaKey) return; if (TK[e.code]) { teclas.add(TK[e.code]); e.preventDefault() } else if (e.code === 'Space' || e.code === 'KeyC') { e.preventDefault(); if (!e.repeat) mete() } else if (e.code === 'KeyE' || e.code === 'KeyF') { if (!e.repeat) silba(S.t ?? -1) } }, ku = (e) => teclas.delete(TK[e.code]), bl = () => teclas.clear()

  // ---------- la noche ----------
  const LZ = 4, som = document.createElement('canvas'), lg = som.getContext('2d'); som.width = Math.ceil(W / LZ); som.height = Math.ceil(H / LZ)
  const mancha = (c) => { const q = document.createElement('canvas'); q.width = q.height = 128; const g = q.getContext('2d'), d = g.createRadialGradient(64, 64, 2, 64, 64, 64); for (const [o, a] of [[0, 1], [0.3, 0.74], [0.65, 0.26], [1, 0]]) d.addColorStop(o, `rgba(${c},${a})`); g.fillStyle = d; g.fillRect(0, 0, 128, 128); return q }, negra = mancha('0,0,0'), calida = mancha('255,170,78'), roja = mancha('255,50,70')
  const traza = (g, L) => { g.beginPath(); L.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill() }
  function noche(t, s, px, py, ec) {
    const alm = s.tema === 'almacen', F = s.faroles.map(([x, y, R], i) => [px(x + (alm ? Math.sin(t * 0.9 + i * 2) * 0.24 : 0)), py(y - (alm ? 0 : 0.55)), R * T * (1 + 0.03 * Math.sin(t * 7 + i * 3))]).filter(([, y, R]) => y > -R && y < H + R)
    lg.setTransform(1, 0, 0, 1, 0, 0); lg.globalCompositeOperation = 'source-over'; lg.globalAlpha = 1; lg.clearRect(0, 0, som.width, som.height); lg.fillStyle = alm ? 'rgba(22,8,46,.6)' : 'rgba(12,20,78,.56)'; lg.fillRect(0, 0, som.width, som.height); lg.scale(1 / LZ, 1 / LZ); lg.globalCompositeOperation = 'destination-out'
    const foco = (x, y, R, a, H2 = R) => { lg.globalAlpha = a; lg.drawImage(negra, x - R, y - H2, R * 2, H2 * 2) }; foco(px(S.m.x), py(S.m.y - 0.3), 2.4 * T, 0.8); foco(ec, py(0.8), 2.6 * T, 0.95); for (const [x, y, R] of F) foco(x, y, R, alm ? 0.95 : 0.74)
    for (const g of S.g) { foco(px(g.x), py(g.y - 0.3), 1.35 * T, g.st === 'ko' ? 0.4 : 0.85); if (g.cono && g.st !== 'ko') { const q = lg.createRadialGradient(px(g.x), py(g.y), 4, px(g.x), py(g.y), alcance(g) * T); q.addColorStop(0, 'rgba(0,0,0,.85)'); q.addColorStop(1, 'rgba(0,0,0,.25)'); lg.globalAlpha = 1; lg.fillStyle = q; traza(lg, g.cono) } }
    for (const l of s.luces || []) if (luzOn(l, t)) foco((px(l.x0) + px(l.x1)) / 2, py(l.y + 0.35), ((l.x1 - l.x0) / 2 + 1) * T, 0.8, 1.1 * T)
    ctx.drawImage(som, 0, 0, som.width * LZ, som.height * LZ); ctx.save(); ctx.globalCompositeOperation = 'lighter'; const brilla = (q, x, y, R, a) => { ctx.globalAlpha = a; ctx.drawImage(q, x - R, y - R, R * 2, R * 2) }
    for (const [x, y, R] of F) { brilla(calida, x, y, R * 0.85, alm ? 0.2 : 0.26); if (!alm) brilla(calida, x, y, T * 0.7, 0.6) } brilla(calida, ec, py(0.7), 1.9 * T, 0.32); for (const g of S.g) if (g.st === 'alerta') brilla(roja, px(g.x), py(g.y - 0.4), 1.7 * T, 0.32 + 0.2 * Math.sin(t * 12)); ctx.restore()
    if (!alm) { ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.beginPath(); const M = W + 20, Q = H + 20; for (let i = 0; i < 48; i++) { const R = (0.8 + (i % 4) * 0.5) * k, x = ((((i * 97.3 + Math.sin(t * 0.8 + i) * 14 - t * (8 + (i % 3) * 6)) % M) + M) % M) - 10, y = ((((i * 61.7 + t * (30 + (i % 5) * 14) - S.camY * T * 0.9) % Q) + Q) % Q) - 10; ctx.moveTo(x + R, y); ctx.arc(x, y, R, 0, TAU) } ctx.fill() }
  }
  const nota = (x, y, z) => { z *= k; ell(ctx, x, y, 4.4 * z, 3.3 * z, '#fff', -0.35); line(ctx, x + 3.8 * z, y - 1 * z, x + 3.8 * z, y - 14 * z, '#fff', 2 * z); line(ctx, x + 3.8 * z, y - 14 * z, x + 9 * z, y - 10 * z, '#fff', 2.6 * z) }
  const farol = (x, y) => { line(ctx, x, y + 3 * k, x, y - 13 * k, '#3a2418', 3 * k); box(ctx, x - 6 * k, y - 26 * k, 12 * k, 14 * k, 3, '#ffd978'); box(ctx, x - 2.5 * k, y - 24 * k, 5 * k, 10 * k, 2, '#fffbe0'); box(ctx, x - 8 * k, y - 29 * k, 16 * k, 4.5 * k, 2, '#5a2a1a'); box(ctx, x - 7 * k, y - 13.5 * k, 14 * k, 3.5 * k, 1, '#5a2a1a') }

  const luzOn = (l, t) => (t + l.fase) % (l.on + l.off) < l.on
  return {
    id: 'sigilo', dur, S, musica: 'sigilo', tino: () => [W - 16 * k, Math.max(K.top + 150 * k, H * 0.42), 0.8 * k], salas, camino, solido, bt,
    banner: { tag: 'OPERACIÓN RESACA · LA BASE DEL BECARIO', name: 'Que no te vean', desc: 'Arrastra el dedo para moverte' },
    empieza() { entra(0, 0); addEventListener('keydown', kd); addEventListener('keyup', ku); addEventListener('blur', bl) },
    fin() { musica.hurry(false); removeEventListener('keydown', kd); removeEventListener('keyup', ku); removeEventListener('blur', bl) },
    update(dt, t) {
      const m = S.m, s = salas[S.n]; if (S.fin) { if (t - S.fin > 2.6) this.done = true; return }
      if (S.pillado) { if (t - S.pillado > 1.5) entra(S.n, t, true); return }
      if (S.sale) { if (t - S.sale > 0.55) { S.sale = 0; if (S.n + 1 < salas.length) entra(S.n + 1, t); else { S.fin = t; musica.hurry(true); K.voz.di('puntillas.0', { v: 1.1, tarda: 0.75 }); const b = Math.round(Math.max(0, dur - t)) * 15; K.puntos(b, W / 2, H * 0.62, 'de tiempo'); G.sigilo = salas.length; K.shake(14); sfx.boom(); for (const d of [0, 0.42, 0.84, 1.26]) synth.tone(740, 0.36, 'sawtooth', 0.06, 520, d) } } return }
      let v = 0; if (S.joy) { const l = Math.hypot(S.joy.dx, S.joy.dy); if (l > 7) { v = clamp((l - 4) / (38 * k), 0.25, 1); m.d = Math.atan2(S.joy.dy, S.joy.dx) } } S.t = t
      if (teclas.size) { const X = (teclas.has('d') ? 1 : 0) - (teclas.has('a') ? 1 : 0), Y = (teclas.has('s') ? 1 : 0) - (teclas.has('w') ? 1 : 0); if (X || Y) { v = 1; m.d = Math.atan2(Y, X) } }
      m.v = v; S.quieto = v ? 0 : (S.quieto || 0) + dt; if (v) { const z = v * dt * (S.caja ? 1.35 : 3.15); anda(m, Math.cos(m.d) * z, Math.sin(m.d) * z); m.paso = (m.paso || 0) + z; if (Math.floor(m.paso / 0.9) !== m.pie) { m.pie = Math.floor(m.paso / 0.9); synth.noise(0.04, 0.05, s.tema === 'almacen' ? 700 : 2600, 300) } const h = Math.floor(m.paso / 0.36); if (h !== m.h) { m.h = h; if (s.tema !== 'almacen' && !S.caja) { const l = h % 2 ? 0.12 : -0.12; S.pasos.push([m.x - Math.sin(m.d) * l, m.y + 0.3 + Math.cos(m.d) * l * 0.7, m.d, t]); if (S.pasos.length > 48) S.pasos.shift() } } }
      S.camY += (clamp(m.y - (H / T) * 0.6, -K.top / T - 1.05, s.filas - H / T + 1.6) - S.camY) * Math.min(1, dt * 6)
      for (const c of S.k) if (!c.ya && Math.hypot(c.x - m.x, c.y - m.y) < 0.65) { c.ya = t; S.churros++; G.churros++; K.hit(120, ox + c.x * T, (c.y - S.camY) * T - 30 * k, '¡churro!'); sfx.star() }
      for (const l of s.luces || []) if (t - S.at > 0.8 && luzOn(l, t) && Math.abs(m.y - (l.y + 0.62)) < 0.26 && m.x > l.x0 && m.x < l.x1 && !(S.caja && !v) && t - (l.toca || -9) > 2) { l.toca = t; for (const g of S.g) if (g.st !== 'ko' && g.tipo !== 'v' && Math.hypot(g.x - m.x, g.y - m.y) < 7) oye(g, t); S.visto = true; S.vistos++; S.alerta = t; K.falla(0, ox + m.x * T, (m.y - S.camY) * T - 60 * k, '¡Las luces!'); synth.tone(1245, 0.4, 'square', 0.06) }
      for (const g of S.g) { guardia(g, dt, t); if (S.pillado) return }
      if (S.alerta && !S.g.some((g) => g.st === 'alerta')) { S.alerta = 0; musica.hurry(false); K.float(W / 2, H * 0.4, 'Los has despistado', '#7dffb0', 19); sfx.good() }
      if (m.y < 0.75 && s.mapa[0][Math.floor(m.x)] === 'E') { S.sale = t; S.joy = null; sfx.level(); K.puntos(S.visto ? 200 : 500, W / 2, H * 0.36, S.visto ? '' : '¡Como un fantasma!'); if (!S.visto) G.fantasma = (G.fantasma || 0) + 1 }
    },
    down(x, y, id, t) { if (S.fin || S.pillado || S.sale) return; if (Math.hypot(x - bt.x, y - bt.y) < bt.r * 1.25) { S.caja = !S.caja; S.tut.caja = 1; synth.noise(0.12, 0.25, S.caja ? 900 : 1800, 250); return } if (Math.hypot(x - bs.x, y - bs.y) < bs.r * 1.25) return silba(t); S.joy = { id, x, y, dx: 0, dy: 0 } },
    move(x, y, id) { const j = S.joy; if (!j || j.id !== id) return; j.dx = x - j.x; j.dy = y - j.y; const l = Math.hypot(j.dx, j.dy), R = 44 * k; if (l > R) { j.x += (j.dx * (l - R)) / l; j.y += (j.dy * (l - R)) / l; j.dx *= R / l; j.dy *= R / l } },
    up(id) { if (S.joy?.id === id) S.joy = null },
    draw(t) {
      if (S.n < 0) entra(0, 0); const s = salas[S.n], F = fondos[S.n], m = S.m, cy = Math.round(-S.camY * T * dpr) / dpr, px = (x) => ox + x * T, py = (y) => cy + y * T
      ctx.fillStyle = s.tema === 'almacen' ? '#1a1220' : '#26304e'; ctx.fillRect(0, 0, W, H); ctx.drawImage(F.suelo, ox, cy, T * N, T * s.filas)
      for (const [x, y, d, at] of S.pasos) { const q = clamp(1 - (t - at) / 13, 0, 1); if (q) ell(ctx, px(x), py(y), 3.6 * k, 2.3 * k, `rgba(64,84,150,${0.42 * q})`, d) }
      // salida
      const ex = s.mapa[0].indexOf('E'), en = s.mapa[0].lastIndexOf('E'), ec = px((ex + en + 1) / 2); ctx.globalAlpha = 0.6 + 0.3 * Math.sin(t * 4); for (let i = 0; i < 2; i++) poly(ctx, [[ec - 9 * k, py(1.75 - i * 0.36)], [ec, py(1.5 - i * 0.36)], [ec + 9 * k, py(1.75 - i * 0.36)], [ec, py(1.58 - i * 0.36)]], '#7dffb0'); ctx.globalAlpha = 1
      // conos de visión
      for (const g of S.g) { if (g.st === 'ko' || S.fin) continue; const al = g.st === 'alerta', R = alcance(g), ab = al ? 0.6 : 0.56, col = al ? '255,60,80' : g.ve > 0.05 ? '255,190,50' : '130,255,190'; const q = ctx.createRadialGradient(px(g.x), py(g.y), 4, px(g.x), py(g.y), R * T); q.addColorStop(0, `rgba(${col},.55)`); q.addColorStop(1, `rgba(${col},.1)`); ctx.fillStyle = q; g.cono = [[px(g.x), py(g.y)]]; for (let i = 0; i <= 14; i++) { const a = g.d - ab + (ab * 2 * i) / 14, d = rayo(g.x, g.y, a, R); g.cono.push([px(g.x + Math.cos(a) * d), py(g.y + Math.sin(a) * d)]) } traza(ctx, g.cono) }
      // tiras de luces que hacen de láser
      for (const l of s.luces || []) { const on = luzOn(l, t), pronto = !on && !luzOn(l, t) && luzOn(l, t + 0.45), y = py(l.y + 0.35), n = Math.round((l.x1 - l.x0) * 3); line(ctx, px(l.x0), y, px(l.x1), y, on ? 'rgba(255,90,110,.5)' : 'rgba(40,50,60,.55)', on ? 7 * k : 1.6); if (on) line(ctx, px(l.x0), y, px(l.x1), y, '#fff0f0', 1.8); for (let i = 0; i <= n; i++) { const x = px(lerp(l.x0, l.x1, i / n)), c = ['#ff5a6e', '#ffe066', '#7dffb0', '#7fd3ff'][i % 4]; circ(ctx, x, y + (i % 2) * 2, (on ? 3.6 : 2.6) * k, on ? c : pronto ? '#c9a45c' : '#4a5568') } for (const x of [l.x0, l.x1]) { box(ctx, px(x) - 4 * k, y - 12 * k, 8 * k, 24 * k, 3, '#3a4460'); circ(ctx, px(x), y - 12 * k, 3 * k, on ? '#ff5a6e' : '#7dffb0') } }
      for (const c of S.k) if (!c.ya) { ell(ctx, px(c.x), py(c.y + 0.28), 10 * k, 3.4 * k, 'rgba(20,20,60,.3)'); drawChurro(ctx, px(c.x), py(c.y - 0.12) + Math.sin(t * 3 + c.x) * 2, 0.86 * k, t) }
      // por filas, de arriba abajo: cajas y personajes
      const vista = (d) => { const c = Math.cos(d), z = Math.sin(d); return Math.abs(c) > Math.abs(z) * 0.95 ? ['l', c < 0 ? -1 : 1] : [z < 0 ? 'e' : 'f', 1] }, L = S.g.map((g) => [g.y, g]); L.push([m.y, m]); L.sort((a, b) => a[0] - b[0]); let i = 0; const y0 = Math.max(0, Math.floor(S.camY) - 1), y1 = Math.min(s.filas - 1, Math.ceil(S.camY + H / T))
      for (let f = 0; f < s.filas; f++) {
        if (f >= y0 && f <= y1 && F.tira[f]) ctx.drawImage(F.objs, 0, f * F.alto * dpr, F.objs.width, F.alto * dpr, ox, py(f) - (F.alto - T), T * N, F.alto)
        while (i < L.length && L[i][0] < f + 1) { const o = L[i++][1], x = px(o.x), y = py(o.y + 0.36); if (o === m) {
          const paso = m.v ? 1 + (Math.floor((m.paso || 0) * 3.4) % 2) : 0, [v, e] = vista(m.d); if (S.caja) drawCaja(ctx, x, y, u * 1.15, { mira: Math.cos(m.d), anda: m.v ? (m.paso || 0) * 9 : 0 }); else { ell(ctx, x, y, 12 * k, 4.4 * k, 'rgba(20,20,60,.35)'); if (S.pillado) K.tropa(ctx, 'mario', 'arriba', 'oops', x, y, u * 1.04); else if (v === 'e') sel.espalda(ctx, x, y, paso); else K.tropa(ctx, 'mario', paso ? 'r' + (paso - 1) : 'idle', 'idle', x, y, u * 1.04, { sx: v === 'l' ? e : 1 }) }
        } else {
          const [v, e] = vista(o.d); if (o.tipo === 'v') { sel.vigia(ctx, x, y, v, { sx: v === 'l' ? e : 1 }) } else { const an = o.anda && t - o.anda < 0.08, ko = o.st === 'ko'; ell(ctx, x, y, 13 * k, 4.6 * k, 'rgba(20,20,60,.35)'); sel.guardia(ctx, x, y, { vista: ko ? 'f' : v, pose: ko ? 'duerme' : an ? 'r' + (Math.floor(t * (o.st === 'alerta' ? 11 : 6) + o.i) % 2) : 'quieto', tipo: o.tipo || 0 }, { sx: v === 'l' && !ko ? e : 1 }) }
          if (o.st === 'ko') { for (let z = 0; z < 2; z++) { const q = (t * 0.6 + z * 0.5) % 1; ctx.globalAlpha = 1 - q; K.txt('z', x + (8 + q * 12) * k, y - (34 + q * 20) * k, (10 + q * 6) * k, '#fff', '#2a3a6a', 3) } ctx.globalAlpha = 1 } else o.signo = o.st === 'alerta' ? '!' : o.duda || o.st === 'ruido' ? '?' : ''
        } }
      }
      if (s.tema !== 'almacen') for (const [x, y] of s.faroles) farol(px(x), py(y)); noche(t, s, px, py, ec)
      const sb = t - S.silba; if (sb < 0.9 && !S.pillado) { for (const d of [0, 0.16]) { const q = clamp((sb - d) / 0.7, 0, 1); if (q > 0 && q < 1) { ctx.globalAlpha = (1 - q) * 0.75; ctx.lineWidth = 3 * k; ctx.strokeStyle = '#ffe066'; ctx.beginPath(); ctx.arc(px(m.x), py(m.y - 0.6), q * 6.2 * T, 0, TAU); ctx.stroke() } } ctx.globalAlpha = 1 - sb / 0.9; nota(px(m.x) + 15 * k, py(m.y - 1.2) - sb * 26 * k, 1); nota(px(m.x) - 14 * k, py(m.y - 1.1) - sb * 34 * k, 0.8); ctx.globalAlpha = 1 }
      for (const g of S.g) { if (g.st === 'ko' || !g.signo) continue; const x = px(g.x), y = py(g.y) - (g.tipo === 'v' ? 52 : 48) * k, al = g.signo === '!', a = t - (al || !g.duda ? g.at : g.duda), z = a < 0.14 ? 1.9 - a * 6.4 : 1; K.txt(g.signo, x, y, 30 * k * z, al ? '#ff3b52' : '#ffe066', al ? '#fff' : '#5a3a08', 6); if (!al) { box(ctx, x - 14 * k, y + 15 * k, 28 * k, 4 * k, 2, 'rgba(20,10,40,.6)'); if (g.ve > 0.08) box(ctx, x - 14 * k, y + 15 * k, 28 * k * g.ve, 4 * k, 2, '#ffb52e') } }
      for (const g of S.g) if (g.chiste && t - g.chiste < 1.7) K.bocadillo(px(g.x), py(g.y) - 44 * k, g.frase, { s: 12.5 * k }); else if (g.dice && t - g.dice[0] < 1.7 && g.st !== 'ko') K.bocadillo(px(g.x), py(g.y) - (g.signo ? 66 : 44) * k, g.dice[1], { s: 12.5 * k })
      if (S.dice2 && t - S.dice2[0] < 1.6 && !S.pillado) K.bocadillo(px(m.x), py(m.y) - 44 * k, S.dice2[1], { s: 13 * k, bg: '#ffe066' })
      if (S.alerta && !S.pillado) { ctx.lineWidth = 7; ctx.strokeStyle = `rgba(255,50,70,${0.45 + 0.2 * Math.sin(t * 6)})`; ctx.strokeRect(3.5, 3.5, W - 7, H - 7) }
      // mandos
      if (S.alerta && !S.pillado && !S.fin) { const q = clamp(1 - Math.min(...S.g.filter((g) => g.st === 'alerta').map((g) => g.pierde), 9) / 2.8, 0, 1), y = K.top + 30 * k, w = 128 * k; box(ctx, W / 2 - w / 2, y - 14 * k, w, 30 * k, 8, '#7a0a1c'); K.txt('ALERTA', W / 2, y - 2 * k, 15 * k, Math.sin(t * 14) > 0 ? '#fff' : '#ffb3bd', '#3a0410', 0); box(ctx, W / 2 - w / 2 + 8 * k, y + 8 * k, w - 16 * k, 4 * k, 2, 'rgba(0,0,0,.4)'); if (q > 0.02) box(ctx, W / 2 - w / 2 + 8 * k, y + 8 * k, (w - 16 * k) * q, 4 * k, 2, '#ff5a6e') } // lo que falta para que se cansen de buscarte
      const j = S.joy; if (j) { ctx.globalAlpha = 0.32; circ(ctx, j.x, j.y, 44 * k, '#0c1230'); ctx.globalAlpha = 0.75; circ(ctx, j.x + j.dx, j.y + j.dy, 19 * k, '#fff'); ctx.globalAlpha = 1 }
      circ(ctx, bt.x, bt.y + 4, bt.r, '#5a3a18'); circ(ctx, bt.x, bt.y + (S.caja ? 3 : 0), bt.r, S.caja ? '#ffe066' : '#d3a066'); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.beginPath(); ctx.arc(bt.x, bt.y + (S.caja ? 3 : 0), bt.r - 4, 0, TAU); ctx.stroke(); if (S.caja) drawMarioEspalda(ctx, bt.x, bt.y + 20 * k, 0.44 * k); else drawCaja(ctx, bt.x, bt.y + 14 * k, 0.72 * k, { ojos: false }); K.txt(S.caja ? 'SALIR' : 'CAJA', bt.x, bt.y + 24 * k, 13 * k, '#fff', '#4a2a10', 4)
      const lista = clamp((t - S.silba) / SILBA, 0, 1), by = bs.y + (lista < 1 ? 2 : 0); circ(ctx, bs.x, bs.y + 4, bs.r, '#2a3a5a'); circ(ctx, bs.x, by, bs.r, lista < 1 ? '#5b6b8c' : '#4f9fd8'); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.arc(bs.x, by, bs.r - 4, 0, TAU); ctx.stroke(); if (lista < 1) { ctx.strokeStyle = '#fff'; ctx.beginPath(); ctx.arc(bs.x, by, bs.r - 4, -Math.PI / 2, -Math.PI / 2 + TAU * lista); ctx.stroke() } nota(bs.x - 6 * k, by - 2 * k, 1.05); nota(bs.x + 9 * k, by - 6 * k, 0.8); K.txt('SILBAR', bs.x, by + 17 * k, 11 * k, '#fff', '#1a2a4a', 4)
      if (pc) for (const [b, c] of [[bt, 'Espacio'], [bs, 'E']]) K.txt(c, b.x - b.r - 6 * k - c.length * 3.4 * k, b.y, 12 * k, '#fff', '#1a1230', 4)
      // rótulos
      const a = t - S.at, pist = H - 186 * k, dentro = t > 0 && !S.pillado && !S.fin; if (dentro && a < 2.4 && S.n) K.cartel(s.nombre, s.nota, a, Math.max(K.top + 40 * k, H * 0.2)); if (t > 0 && S.n === 0 && !S.pillado) { if (a > 0.3 && a < 4.3) K.pildora(pc ? 'Muévete con las flechas o arrastrando' : 'Arrastra el dedo: Mario va hacia ahí', H * 0.5, (a - 0.3) / 4); else if (a > 4.8 && a < 8.8 && !S.tut.silba) K.pildora('Silba y vendrán a mirar', pist, (a - 4.8) / 4); else if (a > 9.3 && a < 13.3) K.pildora('Por la espalda los pones a dormir', pist, (a - 9.3) / 4); else if (a > 13.8 && a < 17.8 && !S.tut.caja) K.pildora('En la caja y quieto, no te ven', pist, (a - 13.8) / 4) }
      if (S.relevo && !S.pillado && a > 0.3 && a < 3.6) K.pildora('Ese guardia se ha quedado frito. ¡Aprovecha!', H * 0.5, (a - 0.3) / 3.3)
      for (let i = 0; i < S.k.length; i++) { ctx.globalAlpha = S.k[i].ya ? 1 : 0.28; drawChurro(ctx, 17 + i * 22 * k, K.top + 13 * k, 0.52 * k, S.k[i].ya ? t : 0); ctx.globalAlpha = 1 }
      if (S.pillado) { const q = clamp((t - S.pillado) / 0.18, 0, 1); ctx.fillStyle = `rgba(60,4,20,${0.6 * q})`; ctx.fillRect(0, 0, W, H); ctx.save(); ctx.translate(W / 2, H * 0.36); ctx.rotate(-0.05); ctx.scale(1.5 - 0.5 * q, 1.5 - 0.5 * q); K.txt('¡PILLADO!', 0, 0, Math.min(52 * k, W / 6.6), '#ff5a6e', '#fff', 9); ctx.restore(); K.bocadillo(W / 2, H * 0.36 + 82 * k, S.dice, { s: 15 * k, bg: '#ffe9ec' }) }
      const tapa = S.sale ? clamp((t - S.sale) / 0.5, 0, 1) : clamp(1 - (t - S.at) / 0.35, 0, 1) * (S.n || S.pillado ? 1 : 0); if (tapa > 0 && !S.fin) { ctx.fillStyle = '#0a0818'; const R = (1 - tapa) * Math.hypot(W, H) * 0.7; ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.arc(px(m.x), py(m.y), Math.max(0.1, R), 0, TAU, true); ctx.fill() }
      if (S.fin) { const b = t - S.fin, q = clamp(b / 0.2, 0, 1); ctx.fillStyle = `rgba(70,4,16,${0.72 + 0.12 * Math.sin(b * 7)})`; ctx.fillRect(0, 0, W, H); const g2 = [[0.14, 0.6, 2], [0.86, 0.62, 0], [0.3, 0.72, 1], [0.7, 0.74, 2]]; g2.forEach(([a1, b1, tp], i) => { const z = 1.9; sel.guardia(ctx, W * a1, H * b1 + (1 - clamp((b - i * 0.08) / 0.2, 0, 1)) * 90, { vista: 'f', pose: 'apunta', tipo: tp }, { sx: z, sy: z }); if (b > 0.3) K.txt('!', W * a1, H * b1 - 122 * k, 34 * k, '#ff3b52', '#fff', 7) }); K.tropa(ctx, 'mario', 'arriba', 'oops', W / 2, H * 0.9, 1.15 * k); ctx.save(); ctx.translate(W / 2, H * 0.27); ctx.scale(1.4 - 0.4 * q, 1.4 - 0.4 * q); K.txt('¡TE HAN VISTO!', 0, 0, Math.min(44 * k, W / 8.6), '#ffe066', '#7a0a1c', 10); if (b > 0.7) K.txt('Se acabó ir de puntillas', 0, 40 * k, 20 * k, '#fff', '#7a0a1c', 6); ctx.restore() }
    },
  }
}

// ---------- los decorados: el suelo de una pieza y, aparte, una tira por fila con lo que tapa a los personajes ----------
function pintaSala(s, T, dpr) {
  const alto = Math.ceil(T * 2.15), w = T * N, h = T * s.filas, mk = (a, b) => { const c = document.createElement('canvas'); c.width = Math.round(a * dpr); c.height = Math.round(b * dpr); const g = c.getContext('2d'); g.scale(dpr, dpr); return [c, g] }
  const [suelo, g] = mk(w, h), [objs, o] = mk(w, alto * s.filas), tira = [], alm = s.tema === 'almacen', z = T / 34, azar = (x, y, n = 1) => { const v = Math.sin(x * 127.1 + y * 311.7 + n * 74.7) * 43758.5; return v - Math.floor(v) }
  // suelo
  if (alm) { g.fillStyle = '#7d6a78'; g.fillRect(0, 0, w, h); for (let y = 0; y < s.filas; y++) for (let x = 0; x < N; x++) { g.fillStyle = (x + y) % 2 ? '#85717e' : '#786472'; g.fillRect(x * T, y * T, T, T); if (azar(x, y) > 0.82) { g.fillStyle = 'rgba(50,34,56,.18)'; g.fillRect(x * T + 4 * z, y * T + 8 * z, 18 * z, 3 * z) } } for (let y = 2; y < s.filas; y += 4) { const q = g.createRadialGradient(w / 2, y * T, 4, w / 2, y * T, T * 4); q.addColorStop(0, 'rgba(255,220,150,.32)'); q.addColorStop(1, 'rgba(255,220,150,0)'); g.fillStyle = q; g.fillRect(0, y * T - T * 4, w, T * 8) } g.fillStyle = 'rgba(255,220,80,.4)'; for (let y = 1; y < s.filas - 1; y++) for (const x of [1, N - 1]) g.fillRect(x * T - 1.5, y * T + 5 * z, 3, T - 10 * z) } else {
    const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, s.tema === 'fuerte' ? '#dfe3f8' : '#cfdcf4'); q.addColorStop(1, '#b9c8ea'); g.fillStyle = q; g.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) ell(g, azar(i, 1) * w, azar(i, 2) * h, (12 + azar(i, 3) * 30) * z, (4 + azar(i, 4) * 7) * z, i % 2 ? 'rgba(255,255,255,.6)' : 'rgba(130,152,205,.2)'); for (let i = 0; i < 26; i++) { const x = azar(i, 7) * w, y = azar(i, 8) * h, a = azar(i, 9) * 6; for (let j = 0; j < 4; j++) ell(g, x + Math.cos(a) * j * 13 * z + (j % 2) * 5 * z, y + Math.sin(a) * j * 13 * z, 2.6 * z, 3.8 * z, 'rgba(110,132,190,.35)', a) } }
  // sombras de lo que hay encima
  for (let y = 0; y < s.filas; y++) for (let x = 0; x < N; x++) { const c = s.mapa[y][x]; if (SOLIDO.includes(c) && c !== '=') { g.fillStyle = 'rgba(30,30,80,.24)'; g.fillRect(x * T + 3 * z, y * T + 5 * z, T + 3 * z, T) } }
  const cajaT = (x, y, v, alto2 = 1) => { // pila de cajas: tapa y frente
    const X = x * T, hh = T * (0.62 + alto2 * 0.18), Y = alto - T, C = [['#dcb07a', '#c08c52'], ['#d3a066', '#b27f48'], ['#e2ba88', '#c79660']][Math.floor(v * 3)]; o.fillStyle = C[1]; o.fillRect(X, Y + T - hh, T, hh); o.fillStyle = 'rgba(70,36,10,.2)'; o.fillRect(X + T * 0.8, Y + T - hh, T * 0.2, hh); o.fillStyle = C[0]; o.fillRect(X, Y - hh + 1, T, T); o.fillStyle = 'rgba(255,246,220,.8)'; o.fillRect(X + T * 0.4, Y - hh + 1, T * 0.2, T); o.fillRect(X + T * 0.4, Y + T - hh, T * 0.2, hh * 0.34); o.strokeStyle = 'rgba(110,64,24,.5)'; o.lineWidth = 1.4; o.strokeRect(X + 0.7, Y - hh + 1.7, T - 1.4, T - 1.4); o.strokeRect(X + 0.7, Y + T - hh, T - 1.4, hh - 0.7); line(o, X + 2, Y + T - hh + 1, X + T - 2, Y + T - hh + 1, '#f2d0a0', 1.6)
    if (v > 0.55) { o.fillStyle = '#8a1c2a'; o.font = `900 ${7 * z}px system-ui`; o.textAlign = 'center'; o.textBaseline = 'middle'; o.fillText(['FRÁGIL', '↑ ARRIBA', 'TURRÓN', 'UVAS'][Math.floor(v * 97) % 4], X + T / 2, Y + T - hh * 0.36, T - 4) } if (!alm) { ell(o, X + T * 0.3, Y - hh + 4 * z, T * 0.3, 4 * z, '#fff'); ell(o, X + T * 0.7, Y - hh + 3 * z, T * 0.26, 3.4 * z, '#fff') } }
  for (let f = 0; f < s.filas; f++) {
    o.save(); o.beginPath(); o.rect(0, f * alto, w, alto); o.clip(); o.translate(0, f * alto); const Y = alto - T
    for (let x = 0; x < N; x++) { const c = s.mapa[f][x], v = azar(x, f, 3), X = x * T; if (c === '.' || c === 'E') { if (c === 'E') { o.fillStyle = alm ? '#ffe9b0' : '#2a1c34'; o.fillRect(X, Y - T * 0.6, T, T * 1.4); o.fillStyle = alm ? 'rgba(255,255,255,.4)' : 'rgba(255,200,110,.35)'; o.fillRect(X, Y + T * 0.2, T, T * 0.6); tira[f] = 1 } continue } tira[f] = 1
      if (c === '#') cajaT(x, f, v, s.mapa[f][x - 1] === '#' && v > 0.6 ? 2 : 1)
      else if (c === '=') { const hh = T * 0.95, abajo = f === s.filas - 1, arr = f === 0; const [a, b, d] = alm ? ['#a4705c', '#7e4e42', '#c49080'] : s.tema === 'fuerte' ? ['#c99860', '#a5743f', '#e8c08c'] : ['#8a6242', '#694626', '#b0845c']; if (arr || (s.mapa[f + 1]?.[x] ?? '=') !== '=') { o.fillStyle = b; o.fillRect(X, Y + T - hh, T, hh); o.strokeStyle = 'rgba(30,14,10,.28)'; o.lineWidth = 1.3; if (alm) for (let i = 0; i < 4; i++) { line(o, X, Y + T - hh + (i * hh) / 4, X + T, Y + T - hh + (i * hh) / 4, 'rgba(30,14,10,.25)', 1.2); const q = X + ((i % 2) * T) / 2 + T * 0.25; line(o, q, Y + T - hh + (i * hh) / 4, q, Y + T - hh + ((i + 1) * hh) / 4, 'rgba(30,14,10,.25)', 1.2) } else for (let i = 0; i < 3; i++) o.strokeRect(X + (i * T) / 3, Y + T - hh, T / 3, hh) } o.fillStyle = a; o.fillRect(X, Y - hh + (arr ? 0 : 0), T, T); o.fillStyle = d; o.fillRect(X, Y - hh, T, 3 * z); if (!alm) { const lat = !arr && (x === 0 || x === N - 1) && f < s.filas - 1; if (lat) { o.fillStyle = '#fff'; o.fillRect(X + (x ? T * 0.4 : 0), Y - hh, T * 0.6, T + 1); ell(o, X + (x ? T * 0.4 : T * 0.6), Y - hh + T * 0.5, T * 0.13, T * 0.42, '#fff') } else ell(o, X + T * 0.5, Y - hh + 5 * z, T * 0.56, 6 * z, '#fff') } void abajo }
      else if (c === 'T') { o.save(); o.translate(X + T / 2, Y + T * 0.86); o.scale(z * 0.98, z * 0.98); ell(o, 0, 1, 17, 5, 'rgba(20,30,70,.3)'); o.fillStyle = '#5a3a28'; o.fillRect(-4, -10, 8, 11); for (let i = 0; i < 3; i++) { const b = -6 - i * 14, q = 20 - i * 5; poly(o, [[-q, b], [0, b - 26], [q, b]], ['#1f5a44', '#2a7355', '#358a66'][i]); poly(o, [[-q * 0.5, b - 13], [0, b - 26], [q * 0.5, b - 13], [q * 0.18, b - 10], [0, b - 14], [-q * 0.2, b - 9]], '#f4f9ff') } o.restore() }
      else if (c === 'o') { const q = X + T / 2; box(o, q - 11 * z, Y + 2 * z, 22 * z, 26 * z, 6, '#8a4a2c'); box(o, q - 11 * z, Y + 2 * z, 9 * z, 26 * z, 6, '#a9623c'); for (const b of [8, 20]) { o.fillStyle = '#c9a45c'; o.fillRect(q - 11 * z, Y + b * z, 22 * z, 3 * z) } ell(o, q, Y + 3 * z, 11 * z, 5 * z, '#c07a4c'); ell(o, q, Y + 3 * z, 8 * z, 3.4 * z, '#6a1c3a') } }
    if (f === 0) { const a = s.mapa[0].indexOf('E'), b = s.mapa[0].lastIndexOf('E') + 1, c = ((a + b) / 2) * T, bw = Math.max(104 * z, (b - a) * T + 14 * z); const sy = Y - T * 0.98; line(o, c - bw / 2 + 8, sy + 16 * z, c - bw / 2 + 8, sy + T, '#4a2a18', 4); line(o, c + bw / 2 - 8, sy + 16 * z, c + bw / 2 - 8, sy + T, '#4a2a18', 4); box(o, c - bw / 2, sy, bw, 22 * z, 4, '#5a0c18'); box(o, c - bw / 2, sy - 2, bw, 21 * z, 4, '#a5212f'); o.fillStyle = '#ffe9a8'; o.font = `900 ${11 * z}px Lilita, system-ui`; o.textAlign = 'center'; o.textBaseline = 'middle'; o.fillText(s.letrero, c, sy + 9.5 * z, bw - 8) }
    o.restore()
  }
  return { suelo, objs, tira, alto }
}
