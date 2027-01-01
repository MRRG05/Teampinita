// «Cosas de Mario», la noche: la muletilla definitiva.
import { bajaVoces, claveDe } from './marioVoz'
import { paintDespacho, paintMesa, drawPinaca, drawPapel, rayos, GOTICA } from './marioArt'
import { rr, ell, poly, line, TROPA, makeTropa } from './cuartelArt'
import { MULETILLAS, COMBOS, RELLENO, RODILLOS, DRAMA, VISITAS_P } from './marioDatos'
import { sfx, synth } from './sfx'

const box = (g, x, y, w, h, r, c) => { g.fillStyle = c; rr(g, x, y, w, h, r); g.fill() }
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const frase = (l) => { const s = l.join('').toLowerCase(); return s[0].toUpperCase() + s.slice(1) }

// ---------- 1. LA MULETILLA DEFINITIVA ----------
// Se ve la muletilla un momento y hay que juntarla con los trozos, en orden. Cuanto más rápido, a más gente se le pega.
// Dos veces se asoma P, el detective: mientras mira, no hay que tocar nada.
// A mitad, el polvorón (tocar cuando el aro se cierra) y al final tres rodillos de los que sale la muletilla del jugador.
export function muletilla(K) {
  const { ctx, W, H, G } = K, r = K.rng(1), k = clamp(Math.min(H / 600, W / 370), 0.74, 1.25), dy = H * 0.46, m = { W, H, dy, K: k }
  const fondo = K.hoja((g) => paintDespacho(g, m)), fondoR = K.hoja((g) => paintDespacho(g, m, true)), mesa = K.hoja((g) => paintMesa(g, m), true), mesaR = K.hoja((g) => paintMesa(g, m, true), true)
  const pocas = MULETILLAS.length < 7, base = pocas ? MULETILLAS : r.shuffle(MULETILLAS)
  const lista = [...base].sort((a, b) => a.p.length - b.p.length).concat(pocas ? r.shuffle(COMBOS) : [])
  const S = { st: 'nada', at: 0, i: 0, trozos: [], puestos: [], fallo: 0, polvo: false, visita: 0, pillado: 0, drama: DRAMA[0], rod: null }
  const dur = 68, grande = makeTropa(K.dpr, 2.8), y0 = dy + 66 * k, y1 = H - 14
  const rotulo = (s, x, y, max, c, o, lw, z = 1, f = 1.55) => { // en una línea o, si se queda enana, en dos
    let i = 0; if ((W * f) / s.length < 24 * k) for (let j = 0; j < s.length; j++) if (s[j] === ' ' && Math.abs(j - s.length * 0.42) < Math.abs(i - s.length * 0.42)) i = j
    const l = i ? [s.slice(0, i), s.slice(i + 1)] : [s], p = Math.min((i ? 0.8 : 1) * max * k, (W * f) / Math.max(...l.map((q) => q.length))) * z; l.forEach((q, j) => K.txt(q, x, y + (j - (l.length - 1) / 2) * p * 0.96, p, c, o, lw))
  }
  const papel = (n) => clamp(Math.min((y1 - y0) / (Math.ceil(n / 3) * 48), W / 330), 0.7, 1.3)
  function ronda(t) {
    const q = lista[S.i % lista.length], extra = Math.min(5, 9 - q.p.length, 2 + Math.floor(S.i * 0.6)); S.q = q; S.st = 'vision'; S.at = t; S.puestos = []; S.fallo = 0
    const sobran = r.shuffle([...RELLENO, ...MULETILLAS.flatMap((x) => x.p)].filter((x, i, l) => l.indexOf(x) === i && !q.p.includes(x))).slice(0, extra)
    const all = r.shuffle([...q.p, ...sobran]), cols = 3, rows = Math.ceil(all.length / cols), hc = (y1 - y0) / rows
    S.trozos = all.map((tx, i) => { const f = Math.floor(i / cols), n = f === rows - 1 ? all.length - f * cols : cols; return { t: tx, x: (W * ((i % cols) + 0.5)) / n + (r.next() - 0.5) * 14, y: y0 + hc * (f + 0.5), rot: (r.next() - 0.5) * 0.3, f: r.next() * 6, usado: false } })
    // que no se pisen ni se salgan: cada fila se reparte según lo que mide cada papel
    ctx.font = '900 25px Lilita, system-ui'; const an = S.trozos.map((p) => Math.max(56, Math.min(84, ctx.measureText(p.t).width) + 26) / 2), filas = Array.from({ length: rows }, (_, f) => S.trozos.map((p, i) => [p, an[i]]).slice(f * cols, f * cols + cols))
    S.ps = Math.min(papel(all.length), ...filas.map((l) => (W - 16 - 5 * l.length) / l.reduce((a, [, w]) => a + w * 2, 0)))
    for (const l of filas) { let x = 8; for (const [p, w] of l) { p.x = Math.max(p.x, x + w * S.ps); x = p.x + w * S.ps + 5 } x = W - 8; for (const [p, w] of l.reverse()) { p.x = Math.min(p.x, x - w * S.ps); x = p.x - w * S.ps - 5 } } S.drama = DRAMA[S.i % DRAMA.length]; S.i++
    synth.tone(110, 0.5, 'sawtooth', 0.08, 220); synth.noise(0.4, 0.18, 5000, 300)
  }
  const visto = () => 0.95 + S.q.p.length * 0.17 - Math.min(0.35, S.i * 0.04)
  function completa(t) {
    const n = S.q.p.length, el = t - S.at - visto(), justo = 0.62 * n, rap = clamp(1 - (el - justo) / 5, 0, 1); S.pega = Math.max(3, Math.round(12 * rap)); G.pegados += S.pega; G.muletillas++
    K.hit(50 + 20 * n + Math.round(rap * 130) + (S.fallo ? 0 : 40), W / 2, dy - 4, S.fallo ? '' : '¡limpia!'); S.st = 'escribe'; S.at = t; S.quien = r.shuffle(TROPA); K.voz.di(claveDe(S.q.t), { tarda: 0.1 }); K.shake(10); sfx.boom(); synth.tone(220, 0.5, 'sawtooth', 0.09, 440)
    for (let i = 0; i < S.pega; i++) synth.tone(500 + i * 55, 0.09, 'square', 0.03, null, 0.35 + i * 0.05)
  }
  function rodillos(t) { S.st = 'rod'; S.at = t; S.rod = RODILLOS.map((l, i) => ({ l, pos: r.next() * 6, v: 4.6 + i * 1.4, oro: r.int(0, l.length - 1), stop: null })); sfx.level(); S.drama = 'Aquí está. Nace una leyenda.' }
  function para(t) {
    const R = S.rod.find((x) => x.stop == null); if (!R) return; R.stop = Math.round(R.pos) % R.l.length; R.pos = R.stop; const i = S.rod.indexOf(R), oro = R.stop === R.oro
    K.hit(oro ? 220 : 50, W * (0.2 + i * 0.3), dy + 60 * k, oro ? '¡de oro!' : ''); K.shake(oro ? 10 : 5); oro ? sfx.star() : sfx.good(); synth.noise(0.12, 0.3, 1500, 200)
    if (!i) bajaVoces(frase([R.l[R.stop], RODILLOS[1][0], RODILLOS[2][0]])); if (i === 2) { G.mule = frase(S.rod.map((x) => x.l[x.stop])); K.voz.di(claveDe(G.mule), { v: 1.2, tarda: 0.12 }); S.fin = t; G.oros = S.rod.filter((x) => x.stop === x.oro).length; if (G.oros === 3) K.hit(400, W / 2, H * 0.3, '¡PERFECTA!'); K.shake(18); sfx.boom(); K.burst(W / 2, H * 0.3, ['#ffe066', '#ff5a6e', '#7fd3ff', '#fff'], 40, 1.8) }
  }
  const PT = 2.35, PV = 2.7, VISITA = [11, 36, 999] // PV: lo que mira P; VISITA: a partir de qué segundo
  return {
    id: 'muletilla', dur, S, musica: 'cuaderno', tino: () => [W - 20 * k, dy - 4, 0.85 * k],
    banner: { tag: 'LAS 3 DE LA MADRUGADA', name: 'La muletilla definitiva', desc: 'Memorízala y junta los trozos en orden' },
    update(dt, t) {
      if (S.st === 'nada') ronda(t)
      if (S.st === 'vision' && t - S.at > visto()) { S.st = 'juego'; sfx.flip() }
      if (S.st === 'juego' && t - S.at > visto() + 9) { K.float(W / 2, dy, 'Se te ha ido la idea…', '#ffb3b8', 19); K.falla(0); S.st = 'pausa'; S.at = t }
      if (S.st === 'juego' && S.puestos.length && t > VISITA[S.visita]) { S.st = 'p'; S.pt = t; S.pillado = 0; K.voz.di(`visita.${Math.min(1, S.visita)}`, { tarda: 0.35 }); S.visita++; synth.noise(0.35, 0.2, 3000, 900); synth.tone(98, 1.4, 'triangle', 0.13, 92); sfx.flip() }
      if (S.st === 'p' && t - S.pt > PV) { S.st = 'juego'; S.at += t - S.pt; if (!S.pillado) K.hit(80, W / 2, dy + 10 * k, '¡disimulas de lujo!') }
      const libre = (S.st === 'pausa' && t - S.at > 0.5) || (S.st === 'escribe' && t - S.at > 1.35) || (S.st === 'polvo' && t - S.at > PT + 1.15)
      if ((libre || S.st === 'vision' || S.st === 'juego') && t > dur - 11.5) rodillos(t)
      else if (libre) { if (!S.polvo && t > 24) { S.polvo = true; S.st = 'polvo'; S.at = t; S.come = null; synth.tone(98, 1.8, 'sawtooth', 0.07, 392) } else ronda(t) }
      if (S.st === 'polvo' && !S.come && t - S.at > PT + 0.4) { S.come = 'Se te ha deshecho…'; S.at = t - PT; sfx.bad() }
      if (S.st === 'rod') { for (const R of S.rod) if (R.stop == null) R.pos = (R.pos + dt * R.v) % R.l.length; if (S.fin == null && t > dur - 3.2) para(t); if (S.fin != null && t - S.fin > 2.7) this.done = true }
    },
    down(x, y, id, t) {
      if (S.st === 'rod') return para(t)
      if (S.st === 'polvo') { if (S.come) return; const d = Math.abs(t - S.at - PT); if (t - S.at < 1) return; if (d < 0.13) { S.come = '¡¡Y ME LO COMO!!'; K.voz.di('polvo.1'); K.hit(300, W / 2, dy, '¡épico!'); sfx.star(); K.shake(16) } else if (d < 0.32) { S.come = '¡Y me lo como!'; K.voz.di('polvo.0'); K.hit(130, W / 2, dy); sfx.good() } else { S.come = 'Se te ha deshecho…'; K.falla(0); sfx.bad() } K.burst(W / 2, dy + 50 * k, ['#fff', '#f3e2c0', '#e8c890'], 26, 1.4); S.at = t - PT; return }
      if (S.st === 'p') { if (t - S.pt > 0.65 && !S.pillado) { S.pillado = t; K.falla(60, W / 2, dy + 10 * k, '¡Te ha visto!'); sfx.bad(); K.shake(8) } return }
      if (S.st !== 'juego') return
      const p = S.trozos.filter((q) => !q.usado && Math.abs(q.x - x) < 56 * S.ps && Math.abs(q.y - y) < 32 * S.ps).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0]; if (!p) return
      if (p.t === S.q.p[S.puestos.length]) { p.usado = t; S.puestos.push(p.t); K.puntos(25, p.x, p.y - 26); synth.noise(0.09, 0.22, 7000, 2200); synth.tone(520 + S.puestos.length * 90, 0.1, 'triangle', 0.1); if (S.puestos.length === S.q.p.length) completa(t) } else { p.mal = t; S.fallo++; K.falla(30, p.x, p.y - 26); sfx.bad() }
    },
    draw(t) {
      const rojo = S.st === 'escribe' || (S.st === 'polvo' && S.come) || S.fin != null; ctx.drawImage(rojo ? fondoR : fondo, 0, 0, W, H)
      if (rojo) rayos(ctx, W / 2, dy - 60 * k, Math.max(W, H) * 0.75, t, 'rgba(255,255,255,.34)')
      drawPinaca(ctx, W * 0.17, Math.max(dy * 0.42, K.top + 66 * k), 0.95 * k, t)
      const esc = S.st === 'escribe', cara = esc ? 'shout' : S.st === 'polvo' ? (S.come ? 'happy' : 'naughty') : S.fin != null ? 'shout' : S.st === 'vision' || S.st === 'p' ? 'oops' : 'naughty', pose = S.fin != null ? 'arriba' : S.st === 'p' ? 'firmes' : 'idle'
      K.tropa(ctx, 'mario', pose, cara, W / 2 + (esc ? Math.sin(t * 50) * 2 : 0), dy + 33 * k, 1.52 * k, { rot: Math.sin(t * 1.6) * 0.02 })
      ctx.drawImage(rojo ? mesaR : mesa, 0, 0, W, H)
      if (t < 0) return
      // el boli echa humo
      const bx = W / 2 + 14 * k + (esc ? Math.sin(t * 38) * 26 * k : Math.sin(t * 2) * 3), by = dy + 16 * k + (esc ? Math.cos(t * 27) * 5 * k : 0); line(ctx, bx, by, bx + 13 * k, by - 25 * k, '#d6283b', 5 * k); line(ctx, bx, by, bx + 3 * k, by - 6 * k, '#f2d9a0', 4 * k)
      const top = K.top + 21 * k
      if (S.st === 'vision') { // la idea
        const a = clamp((t - S.at) / 0.18, 0, 1), z = 1.5 - 0.5 * a; ctx.globalAlpha = 0.18 * (1 - clamp((t - S.at) / 0.35, 0, 1)); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1
        K.txt('¡Una idea!', W / 2, y0 + (y1 - y0) * 0.2, 17 * k, '#cfc4ff', '#1a1030', 5); rotulo(S.q.t, W / 2, y0 + (y1 - y0) * 0.5, 46, '#ffe066', '#3a0a2a', 9, z)
        const q = 1 - (t - S.at) / visto(); box(ctx, W / 2 - 60 * k, y0 + (y1 - y0) * 0.78, 120 * k, 6, 3, 'rgba(255,255,255,.2)'); box(ctx, W / 2 - 60 * k, y0 + (y1 - y0) * 0.78, Math.max(6, 120 * k * q), 6, 3, '#ffe066')
      }
      if (S.st === 'juego' || S.st === 'pausa' || S.st === 'vision' || S.st === 'p') { // huecos
        const n = S.q.p.length, w = Math.min(Math.max(62, ...S.q.p.map((s) => s.length * 9.2)) * k, (W - 24) / n - 6); for (let i = 0; i < n; i++) { const x = W / 2 + (i - (n - 1) / 2) * (w + 6), p = S.puestos[i], sig = i === S.puestos.length && S.st === 'juego'; box(ctx, x - w / 2, top - 19 * k, w, 38 * k, 7, p ? '#fffaf0' : 'rgba(10,6,26,.62)'); ctx.lineWidth = 2.4; ctx.strokeStyle = p ? '#ffd23f' : sig ? `rgba(255,224,102,${0.6 + 0.4 * Math.sin(t * 8)})` : 'rgba(255,255,255,.35)'; rr(ctx, x - w / 2, top - 19 * k, w, 38 * k, 7); ctx.stroke(); if (p) { const s = Math.min(20 * k, (w * 1.45) / Math.max(2, p.length)); K.txt(p, x, top + 1, s, '#1b1638', '#fffaf0', 0) } }
      }
      if (S.st === 'juego' || S.st === 'pausa') for (const p of S.trozos) if (!p.usado) { const mal = p.mal && t - p.mal < 0.4; drawPapel(ctx, p.x + Math.sin(t * 1.3 + p.f) * 7 + (mal ? Math.sin(t * 60) * 5 : 0), p.y + Math.cos(t * 1.7 + p.f) * 5, S.ps, p.t, p.rot + Math.sin(t * 1.1 + p.f) * 0.05, mal ? 'mal' : '') }
      if (esc && t - S.at < 0.62) { // viñeta: la cara de loco, media en rojo y media en sombra
        const a = t - S.at, q = clamp(a / 0.1, 0, 1), h = 128 * k * q, y = dy * 0.66, f = 14 * k; ctx.save(); ctx.beginPath(); ctx.moveTo(0, y - h / 2 + f); ctx.lineTo(W, y - h / 2 - f); ctx.lineTo(W, y + h / 2 - f); ctx.lineTo(0, y + h / 2 + f); ctx.closePath(); ctx.clip(); ctx.fillStyle = '#c4102c'; ctx.fillRect(0, 0, W, dy * 1.4); ctx.fillStyle = '#14060e'; ctx.fillRect(0, 0, W / 2, dy * 1.4); rayos(ctx, W / 2, y, W, t, 'rgba(255,255,255,.16)')
        grande(ctx, 'mario', 'idle', 'shout', W / 2 + (0.5 - a) * 14, y + 176 * k, 3.5 * k); ctx.fillStyle = 'rgba(10,0,8,.5)'; ctx.fillRect(0, 0, W / 2, dy * 1.4); ctx.restore(); line(ctx, 0, y - h / 2 + f, W, y - h / 2 - f, '#fff', 3); line(ctx, 0, y + h / 2 + f, W, y + h / 2 - f, '#fff', 3)
      }
      if (esc) { // ¡lo escribe! y se le pega al grupo
        const a = t - S.at, z = a < 0.15 ? 2.2 - a * 8 : 1; ctx.save(); ctx.translate(W / 2, K.top + 26 * k); ctx.rotate(-0.07); rotulo(`¡${S.q.t.replace(/^¿|\?$/g, '')}!`, 0, 0, 48, '#fff', '#5a0416', 10, z, 1.45); ctx.restore()
        const cols = 6, R = Math.min(24 * k, W / 15), d0 = S.q.p[0].replace(/[¿,]/g, '').toLowerCase(), dicho = d0.length > 8 ? d0.split(' ').pop() : d0; for (let i = 0; i < 12; i++) { const x = W / 2 + ((i % cols) - 2.5) * (W / 6.4), y = y0 + 22 * k + Math.floor(i / cols) * (R * 2 + 26 * k), on = i < S.pega && a > 0.25 + i * 0.05, p = on ? 1 + Math.max(0, 0.35 - (a - 0.25 - i * 0.05)) : 1; if (!on) ctx.globalAlpha = 0.35; K.caras.face(ctx, S.quien[i], x, y + (on ? Math.sin(t * 12 + i) * 3 : 0), R * p, { at: R, mood: on ? 'happy' : 'idle', ring: on ? '#ffe066' : '#8a7a9a' }); ctx.globalAlpha = 1; if (on) { box(ctx, x - R * 1.05, y - R - 15 * k, R * 2.1, 14 * k, 6, '#fff'); K.txt(dicho + '…', x, y - R - 8 * k, 10.5 * k, '#1b1638', '#fff', 0) } }
        K.txt(`A los 40 segundos la dicen ${S.pega} de 12`, W / 2, Math.min(H - 18, y0 + 22 * k + R * 4 + 62 * k), 19 * k, '#ffe066', '#3a0a2a', 6)
      }
      if (S.st === 'p') { // la pantalla de P tapa los papeles
        const a = t - S.pt, q = clamp(a / 0.22, 0, 1) * clamp((PV - a) / 0.18, 0, 1), v = VISITAS_P[S.visita - 1], x = 10, y = y0 - 26 * k, w = W - 20, h = H - y - 8, c = y + h / 2; ctx.save(); ctx.translate(W / 2, c); ctx.scale(1, Math.max(0.02, q)); ctx.translate(-W / 2, -c); box(ctx, x, y, w, h, 10, '#17151d'); box(ctx, x + 7, y + 7, w - 14, h - 14, 5, '#fbfbfd')
        const gz = Math.min(h * 0.62, W * 0.42), gy = y + h * 0.36; ctx.fillStyle = '#17151d'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; if (S.visita === 1) { ctx.font = `700 ${gz}px ${GOTICA}`; ctx.fillText('P', W / 2, gy) } else K.tropa(ctx, 'pablo', 'tierra', S.pillado ? 'oops' : 'sleep', W / 2, y + h * 0.62, Math.min(1.5 * k, (h * 0.5) / 82))
        K.txt(v[0], W / 2, y + h * 0.7, 21 * k, '#17151d', '#fff', 0); K.txt(S.pillado ? v[2] : v[1], W / 2, y + h * 0.7 + 21 * k, Math.min(14.5 * k, W / 24), S.pillado ? '#c2262e' : '#4a4658', '#fff', 0, 'system-ui'); ctx.restore()
        if (q === 1) { box(ctx, W / 2 - 128 * k, dy - 2, 256 * k, 32 * k, 16, '#c2262e'); K.txt('¡DISIMULA! No toques nada', W / 2, dy + 14.5 * k, 17 * k, '#fff', '#5a0416', 3) }
      }
      if (S.st === 'polvo') { // cojo un polvorón…
        const a = t - S.at, cy = y0 + (y1 - y0) * 0.5; if (!S.come) { K.txt(a < 1.1 ? 'Cojo un polvorón…' : '…y…', W / 2, K.top + 18 * k, 29 * k, '#fff', '#1a0a2a', 8); const q = Math.max(0, (PT - a) / PT); ctx.lineWidth = 6; ctx.strokeStyle = q < 0.14 ? '#7dffb0' : '#ffe066'; ctx.beginPath(); ctx.arc(W / 2, cy, (44 + q * 125) * k, 0, 6.2832); ctx.stroke(); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.setLineDash([7, 6]); ctx.beginPath(); ctx.arc(W / 2, cy, 44 * k, 0, 6.2832); ctx.stroke(); ctx.setLineDash([]); drawEnvuelto(ctx, W / 2, cy, 2 * k, Math.sin(t * 20) * 0.05); K.txt('Toca cuando el aro se cierre', W / 2, H - 20, 15 * k, '#fff', '#1a0a2a', 5) } else { ctx.save(); ctx.translate(W / 2, K.top + 26 * k); ctx.rotate(-0.06); K.txt(S.come, 0, 0, Math.min(40 * k, W / 9.5), '#ffe066', '#5a0416', 10); ctx.restore(); for (let i = 0; i < 9; i++) ell(ctx, W / 2 + Math.cos(i * 1.9) * (20 + i * 4) * k, cy + Math.sin(i * 2.3) * 18 * k, 7 * k, 5 * k, ['#f3e2c0', '#e8c890', '#fff'][i % 3], i) }
      }
      if (S.st === 'rod') {
        const w = Math.min(104 * k, W * 0.29), h = 50 * k, cy = y0 + (y1 - y0) * 0.44, sig = S.rod.findIndex((x) => x.stop == null)
        if (S.fin == null) { K.txt('LA MULETILLA DEFINITIVA', W / 2, K.top + 16 * k, Math.min(27 * k, W / 14), '#ffe066', '#3a0a2a', 8); K.txt('Toca para parar cada rodillo. ¡Busca la de oro!', W / 2, H - 16, 14.5 * k, '#fff', '#1a0a2a', 5) }
        S.rod.forEach((R, i) => {
          const x = W / 2 + (i - 1) * (w + 9); box(ctx, x - w / 2 - 4, cy - h * 1.5 - 4, w + 8, h * 3 + 8, 12, i === sig ? '#ffe066' : '#6a4a2c'); ctx.save(); rr(ctx, x - w / 2, cy - h * 1.5, w, h * 3, 9); ctx.clip(); ctx.fillStyle = '#fffaf0'; ctx.fillRect(x - w / 2, cy - h * 1.5, w, h * 3)
          const f = R.pos - Math.floor(R.pos); for (let j = -2; j <= 2; j++) { const n = (Math.floor(R.pos) + j + R.l.length * 2) % R.l.length, y = cy + (j - f) * h; if (n === R.oro) { ctx.fillStyle = '#ffd23f'; ctx.fillRect(x - w / 2, y - h / 2, w, h) } K.txt(R.l[n], x, y + 1, Math.min(27 * k, (w * 1.45) / R.l[n].length), n === R.oro ? '#8a1c2a' : '#1b1638', '#fff', 0) }
          const s = ctx.createLinearGradient(0, cy - h * 1.5, 0, cy + h * 1.5); s.addColorStop(0, 'rgba(20,8,30,.8)'); s.addColorStop(0.3, 'rgba(20,8,30,0)'); s.addColorStop(0.7, 'rgba(20,8,30,0)'); s.addColorStop(1, 'rgba(20,8,30,.8)'); ctx.fillStyle = s; ctx.fillRect(x - w / 2, cy - h * 1.5, w, h * 3); ctx.restore()
          ctx.lineWidth = 3; ctx.strokeStyle = R.stop === R.oro ? '#ffd23f' : R.stop != null ? '#7dffb0' : 'rgba(214,40,59,.8)'; rr(ctx, x - w / 2 + 1, cy - h / 2, w - 2, h, 6); ctx.stroke()
        })
        if (S.fin != null) { const a = t - S.fin, z = a < 0.2 ? 2 - a * 5 : 1 + Math.sin(t * 9) * 0.03, s = `¡¡${G.mule.toUpperCase()}!!`; ctx.save(); ctx.translate(W / 2, K.top + 28 * k); ctx.rotate(-0.06); K.txt(s, 0, 0, Math.min(52 * k, (W * 1.45) / s.length) * z, '#ffe066', '#5a0416', 12); ctx.restore(); K.txt('Se queda en el grupo para siempre', W / 2, H - 18, 17 * k, '#fff', '#3a0a2a', 6) }
      }
      if (S.st === 'juego' && t - S.at < visto() + 2.2) K.bocadillo(W / 2 + (W > H * 1.3 ? 150 : 30) * k, dy - (W > H * 1.3 ? 20 : 74) * k, S.drama, { s: 12.5 * k, bg: '#efeaff' })
    },
  }
}
function drawEnvuelto(g, x, y, s, rot) { g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s); poly(g, [[-20, -8], [-9, 0], [-20, 8]], '#f3f6fb'); poly(g, [[20, -8], [9, 0], [20, 8]], '#f3f6fb'); box(g, -11, -8, 22, 16, 4, '#fff'); g.fillStyle = '#d6283b'; g.fillRect(-11, -2.5, 22, 5); g.font = '900 5px system-ui'; g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('PIÑA', 0, 0.3); g.restore() }
