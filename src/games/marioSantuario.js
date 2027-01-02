// «Cosas de Mario», el Santuario: Mario hereda el Dr Daniels, contrata según la Regla de Oro y abre en Nochevieja.
// La Regla de Oro no se explica: la sabe todo el grupo. Solo se recuerda que existe (Miguel, 31-dic).
import { nuevaCara, nuevaBarra, drawCara, drawCana, drawNeon } from './marioArt'
import { paintSantuario, tablero, guirnalda, gloria, drawRegla, drawDaniels, drawPlantilla, marco, fotoDe, drawCosa, anchoArco, PLAZAS } from './santuarioArt'
import { rr, circ, line, TROPA, drawBecario } from './cuartelArt'
import { GUAPAS, BARRA_ELLAS, BARRA_ELLOS, CV_GUAPAS, CV_ELLOS, CV_ELLAS, CV_CARETA, BECARIA, PASA, RECHAZA, NOPASA, DANIELS } from './marioDatos'
import { sfx, synth } from './sfx'
import { musica } from './musica'

const box = (g, x, y, w, h, r, c) => { g.fillStyle = c; rr(g, x, y, w, h, r); g.fill() }
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, q) => a + (b - a) * q, sale = (t) => 1 - (1 - clamp(t, 0, 1)) ** 3
const bote = (q) => (q >= 1 ? 1 : 1 + 2.2 * (q - 1) ** 3 + 1.2 * (q - 1) ** 2) // llega y se pasa un poco
// Las medidas del pub: k escala, by altura de la barra, y0 dónde acaba el cartel, lado = hueco a cada lado de la vidriera, u = escala del retrato y las fotos
export const medidas = ({ W, H, top }, f = 0.63) => { const k = clamp(Math.min(H / 600, W / 370), 0.72, 1.25), by = H * f, y0 = top + 50 * k, lado = W / 2 - anchoArco(W, k); return { W, H, K: k, k, by, y0, lado, u: clamp(Math.min(lado / 104, (by - y0 - 88 * k) / 124), 0.6, 1.4) } }
const coro = (d = 0) => [523, 659, 784, 1047].forEach((f, i) => { synth.tone(f, 0.75 - i * 0.05, 'sine', 0.05, null, d + i * 0.03); synth.tone(f * 1.006, 0.6, 'triangle', 0.018, null, d + i * 0.03) })
const trampilla = (d = 0) => { synth.noise(0.07, 0.34, 1100, 200, d); synth.tone(640, 0.34, 'triangle', 0.07, 105, d + 0.03); synth.tone(92, 0.16, 'sine', 0.24, 48, d + 0.36) }

// Quien se presenta, sea quien sea. (x, y) = barbilla
function pinta(g, c, x, y, s, t, { mood = '', boca = 0, cosa = true } = {}) {
  if (!c.bec) { if (cosa && c.cosa) drawCosa(g, c.cosa, x, y, s, t, c.cara); return drawCara(g, c.cara, x, y, s, t, { mood, boca }) }
  g.save(); g.translate(x, y + 49 * s); g.scale(s * 1.66, s * 1.66); g.fillStyle = '#d9a92c'; g.beginPath(); g.moveTo(-23, -72); g.bezierCurveTo(-40, -52, -30, -30, -33, -12); g.lineTo(33, -12); g.bezierCurveTo(30, -30, 40, -52, 23, -72); g.fill() // el becario, con su peluca
  drawBecario(g, 0, 0, 1, t, mood === 'triste' ? 'furia' : 'risa'); g.fillStyle = '#f2c84b'; g.beginPath(); g.moveTo(-29, -28); g.bezierCurveTo(-37, -66, -26, -95, 0, -95); g.bezierCurveTo(28, -95, 37, -66, 29, -28); g.quadraticCurveTo(21, -34, 21, -48); g.quadraticCurveTo(17, -60, 5, -62); g.quadraticCurveTo(-8, -54, -20, -58); g.quadraticCurveTo(-20, -38, -29, -28); g.fill(); line(g, -14, -82, 4, -89, 'rgba(255,255,255,.55)', 3)
  for (const d of [-1, 1]) { g.fillStyle = '#ff5a9e'; g.beginPath(); g.moveTo(16, -86); g.lineTo(16 + d * 11, -93); g.lineTo(16 + d * 11, -79); g.fill() } circ(g, 16, -86, 3, '#d6286b'); if (mood !== 'triste') { g.globalAlpha = 0.5; circ(g, -12, -38, 4, '#ff6f86'); circ(g, 12, -38, 4, '#ff6f86'); g.globalAlpha = 1; g.strokeStyle = '#e0283f'; g.lineWidth = 2.4; g.beginPath(); g.arc(0, -38 + boca, 7, 0.1, 3.04); g.stroke() } g.restore()
}
function recorte(c, s, dpr, sombra = 0) { // ya pintado en un lienzo pequeño, para la cola y la avalancha
  const z = s * dpr, A = 66, B = 112, cv = document.createElement('canvas'); cv.width = Math.ceil(A * 2 * z); cv.height = Math.ceil((B + 58) * z); const g = cv.getContext('2d'); g.scale(z, z); pinta(g, c, A, B, 1, 0.3, { cosa: false }); if (sombra) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = `rgba(26,8,48,${sombra})`; g.fillRect(0, 0, A * 2, B + 58) }
  return (ctx, x, y, e = 1) => ctx.drawImage(cv, x - A * s * e, y - B * s * e, A * 2 * s * e, (B + 58) * s * e)
}

// ---------- EL SANTUARIO ----------
// 1) entrevistas de una en una · 2) vienen con truco: caretas, rulos y el becario con peluca · 3) se corre la voz y llega una avalancha
export function santuario(K) {
  const { ctx, W, H, G, dpr } = K, r = K.rng(2), m = medidas(K), { k, by, y0, lado, u } = m, cx = W / 2, fondo = K.hoja((g) => paintSantuario(g, m)), luz = K.hoja((g) => paintSantuario(g, m, true), true)
  const ACTO2 = 13, BEC = 23, ACTO3 = 29, dur = 44, fs = clamp(Math.min((by - y0 - 32 * k) / 152, W / 248), 0.78, 1.66), fy = by - 47 * fs, SQ = Math.min(fs * 0.58, 0.8), px = lado * 0.5, py = y0 + 55 * u + 1 * k, fx = W - lado * 0.5, fyM = y0 + 4 * k
  const Q = [[lado * 0.66, by - 27 * k], [lado * 0.16, by - 31 * k]], mazo = (l) => { let i = 0; const q = r.shuffle(l.map((v, n) => [v, n])); return () => q[i++ % q.length] }
  const saca = { G: mazo(GUAPAS), el: mazo(BARRA_ELLOS), ella: mazo(BARRA_ELLAS), cvG: mazo(CV_GUAPAS), cvel: mazo(CV_ELLOS), cvella: mazo(CV_ELLAS), cel: mazo(CV_CARETA.el), cella: mazo(CV_CARETA.ella), p: mazo(PASA), r: mazo(RECHAZA), nel: mazo(NOPASA.el), nella: mazo(NOPASA.ella) }
  const publico = K.rng(5).shuffle(TROPA).slice(0, 6), S = { n: 0, c: null, cola: [], sal: [], fila: [], fotos: [], acto: 1, seg: 0, sexo: 'el', x: 0, drag: null, next: 0.15, mal: -9, bien: -9, fallos: 0, frase: null, dice: null, hd: 0, nf: 0, sig: 0, puff: [], corre: -9 }

  // ---------- quién viene ----------
  function crea(t) {
    if (t > BEC - 4 && t < ACTO3 && !S.bec) { S.bec = 1; S.seg = -1; S.n++; return { bec: true, ok: false, nom: BECARIA.nom, cv: BECARIA.cv, voz: 'bar.b0' } }
    let ok = r.next() < 0.47; if (S.seg >= 2) ok = false; if (S.seg <= -3) ok = true; S.seg = ok ? Math.max(1, S.seg + 1) : Math.min(-1, S.seg - 1); S.n++
    const raro = t > ACTO2 - 3 && r.next() < 0.42; let cara, nom, cv, voz, cosa
    if (ok) { cara = { ...nuevaCara(r), rulos: raro }; if (raro) cara.corte = 5; nom = saca.G()[0]; const [[a, b], i] = saca.cvG(); cv = a; cosa = b; voz = `bar.g${i}` } else {
      const x = (S.sexo = S.sexo === 'el' && r.next() < 0.8 ? 'ella' : 'el'); cara = nuevaBarra(r, x); nom = saca[x]()[0]; if (parseInt(nom.split(', ')[1]) > 51) cara.pelo = r.pick(['#8a8f9c', '#b9bcc6'])
      if (raro) { cara.careta = { ...nuevaCara(r), corte: 5 }; const [a, i] = saca['c' + x](); cv = a; voz = `bar.c${x === 'el' ? 'e' : 'a'}${i}` } else { const [[a, b], i] = saca['cv' + x](); cv = a; cosa = b; voz = `bar.${x === 'el' ? 'e' : 'a'}${i}` } }
    return { cara, ok, nom, cv, voz, cosa, sexo: ok ? 'ella' : S.sexo }
  }
  const alaCola = (t) => { while (S.cola.length < 2) { const c = crea(t); c.sp = recorte(c, SQ, dpr, 0.46); S.cola.push(c) } }
  function pasa(t) { // el siguiente, al foco
    const c = S.cola.shift(); alaCola(t); S.corre = t; c.at = t; c.lim = 4.8 - Math.min(2.1, S.n * 0.09); c.hab = 0.5 + c.cv.length * 0.055; S.c = c; S.x = 0; S.drag = null; K.voz.di(c.voz, { v: 0.95, tarda: 0.05 }).then((d) => { if (d) c.hab = d }); synth.tone(1318, 0.06, 'sine', 0.035)
  }
  const boca = (c, t) => { const a = t - c.at - 0.1; return a > 0 && a < c.hab ? 0.2 + 0.8 * Math.abs(Math.sin(a * 13) * Math.sin(a * 5.3 + 1)) : 0 }
  const daniels = (t, i, txt) => { S.dice = { t: txt, at: t }; K.voz.di(`bar.d${i}`, { v: 1.1, encima: i > 0 && i < 4 }).then((d) => { S.hd = d }) }

  // ---------- decidir ----------
  function regla(t, x, y) { S.mal = t; const i = S.fallos++ % 3; K.falla(40, x, y); sfx.bad(); K.shake(8); synth.noise(0.55, 0.3, 420, 60); daniels(t, 1 + i, i ? DANIELS.mal[i] : '') }
  function ficha(c, t) { // su foto, a la pared
    const i = S.fotos.length % PLAZAS, nueva = { img: fotoDe(c.cara, u, dpr), at: t + 0.52 }; if (S.fotos.length < PLAZAS) S.fotos.push(nueva); else { S.fotos[S.sig % PLAZAS] = nueva } const n = S.fotos.length < PLAZAS || !S.llena ? i : S.sig % PLAZAS; S.sig++
    G.fichados++; G.plantilla.unshift(c.cara); G.plantilla.length = Math.min(3, G.plantilla.length); S.bien = t; synth.noise(0.05, 0.22, 7000, 2500, 0.5); if (S.fotos.length === PLAZAS && !S.llena) { S.llena = t; K.puntos(150, fx, fyM + 60 * u, '¡Plantilla completa!'); setTimeout(() => sfx.level(), 480); K.burst(fx, fyM + 60 * u, ['#ffd23f', '#ff5a9e', '#7fd3ff', '#fff'], 26, 1.3) } return n
  }
  function decide(si, t) {
    const c = S.c; if (!c || t - c.at < 0.2) return; const bien = si === c.ok, y = fy - 112 * fs, rap = clamp(1 - (t - c.at - 0.6) / (c.lim - 0.8), 0, 1); S.c = null; S.drag = null
    const q = { c, si, bien, at: t, x: S.x, m: si && bien ? 'foto' : 'cae', ini: si && !bien ? 0.34 : 0.1 }; S.sal.push(q); S.next = t + (bien ? 0.42 : 0.8)
    if (bien) { K.hit(45 + Math.round(rap * 50), cx, y); sfx.good(); if (si) { q.n = ficha(c, t); coro(); const [p, i] = saca.p(); S.frase = { t: p, at: t, yo: true }; K.voz.di(`bar.p${i}`, { v: 1 }) } else { G.fichados++; trampilla(); if (c.bec) { S.frase = { t: BECARIA.cae, at: t + 0.1, d: 1.7 }; K.voz.di('bar.b1', { v: 1.1 }); S.next = t + 1.1 } else if (r.next() < 0.5) { const [p, i] = saca['n' + c.sexo](); S.frase = { t: p, at: t, d: 0.86 }; S.next = t + 0.66; K.voz.di(`bar.n${c.sexo === 'el' ? 'e' : 'a'}${i}`) } else { const [p, i] = saca.r(); S.frase = { t: p, at: t, yo: true }; K.voz.di(`bar.r${i}`) } } } else { K.voz.calla(0.05); regla(t, cx, y); trampilla(q.ini) }
    if (!si && !c.ok && !c.bec) G.pro = { ...c.cara, careta: null }
  }

  // ---------- la avalancha ----------
  const sitio = (f, t) => { const q = (t - f.at) / f.T; return { x: lerp(f.d > 0 ? -60 * f.s : W + 60 * f.s, f.d > 0 ? W + 60 * f.s : -60 * f.s, q), y: f.y - Math.abs(Math.sin((t - f.at) * 7.5)) * 5 * k, s: f.s, q } }
  function lanza(t) {
    const c = crea(t), at = S.nf++ % 2, q = (t - ACTO3) / (dur - ACTO3), s = fs * (at ? 0.62 : 0.86); S.fila.push({ c, ok: c.ok, at: t, d: at ? -1 : 1, T: lerp(3, 2, q) * (at ? 1.18 : 1), s, y: at ? by - 112 * fs : by - 36 * fs, sp: recorte(c, s, dpr, at ? 0.12 : 0) })
  }
  function toca(x, y, t) {
    let q = null, n = 1e9; for (const f of S.fila) { if (f.ya) continue; const p = sitio(f, t), dy = y - (p.y - 42 * p.s), d = Math.hypot(x - p.x, dy * 0.72) / p.s; if (d < 62 && d < n) { n = d; q = f } } if (!q) return
    q.ya = t; const p = sitio(q, t); q.x = p.x; q.y1 = p.y; if (q.ok) { K.hit(45, p.x, p.y - 100 * p.s); sfx.good(); K.burst(p.x, p.y - 50 * p.s, ['#ffd23f', '#fff', '#ff8fc0'], 12); q.n = ficha(q.c, t) } else regla(t, p.x, p.y - 100 * p.s)
  }

  const bot = () => { const h = 54 * k, y = H - h - 9 * k; return { h, y, w: W / 2 - 14 } }
  const lineas = (s, w, z) => { ctx.font = `800 ${z}px system-ui`; const l = ['']; for (const p of s.split(' ')) { const q = l.at(-1), n = q ? q + ' ' + p : p; if (q && ctx.measureText(n).width > w) l.push(p); else l[l.length - 1] = n } return l }
  const tecla = (e) => { const s = { ArrowLeft: 0, a: 0, ArrowRight: 1, d: 1 }[e.key]; if (s == null || e.repeat || S.t == null || S.acto > 2) return; decide(!!s, S.t) }
  return {
    id: 'santuario', dur, S, sitio, musica: 'santuario', tino: () => [24 * k, by, 0.8 * k],
    banner: { tag: 'MARIO HEREDA EL DR DANIELS', name: 'El Santuario', desc: 'Recuerda la Regla de Oro' },
    empieza() { addEventListener('keydown', tecla); K.voz.di('bar.d0', { v: 1.1, tarda: 0.45 }).then((d) => { S.hd = d }) }, fin() { removeEventListener('keydown', tecla); musica.hurry(false) },
    update(dt, t) {
      S.t = t; alaCola(t); if (S.acto === 1 && t > ACTO2) { S.acto = 2; S.aviso = { t: '¡Ojo, que ahora vienen con truco!', at: t }; sfx.level() }
      if (S.acto < 3 && t > ACTO3) { S.acto = 3; S.c && S.sal.push({ c: S.c, at: t, x: S.x, m: 'vase', ini: 0 }); S.c = null; S.cola = []; S.sigF = t + 0.75; S.av = t; daniels(t, 5, ''); K.shake(12); sfx.boom(); musica.hurry(true) }
      if (S.acto < 3) { if (!S.c && t > S.next && t < ACTO3 - 1.1) pasa(t); if (S.c && t - S.c.at > S.c.lim) { K.falla(0, cx, fy - 112 * fs, '¡Se ha ido!'); synth.tone(330, 0.2, 'triangle', 0.08, 220); S.sal.push({ c: S.c, at: t, x: S.x, m: 'vase', ini: 0 }); S.c = null; S.next = t + 0.3 } } else {
        if (t > S.sigF && t < dur - 2.4) { lanza(t); S.sigF = t + lerp(0.82, 0.5, (t - ACTO3) / (dur - ACTO3)) } for (const f of S.fila) if (!f.ya && t - f.at > f.T) { f.ya = -1; if (f.ok) { K.falla(0, f.d > 0 ? W - 40 : 40, f.y - 60 * f.s, '¡Se ha ido!'); synth.tone(330, 0.16, 'triangle', 0.06, 220) } } S.fila = S.fila.filter((f) => f.ya !== -1 && !(f.ya && t - f.ya > 0.9)) }
      S.sal = S.sal.filter((q) => t - q.at < 1.1)
    },
    down(x, y, id, t) { if (S.acto > 2) return toca(x, y, t); const b = bot(); if (y > b.y - 8) return decide(x > cx, t); S.drag = { id, x0: x } },
    move(x, y, id) { if (S.drag?.id === id && S.c) S.x = x - S.drag.x0 },
    up(id, t) { if (S.drag?.id !== id) return; S.drag = null; if (S.c && Math.abs(S.x) > 52) decide(S.x > 0, t); else S.x = 0 },
    draw(t) {
      ctx.drawImage(fondo, 0, 0, W, H); const am = t - S.mal, ab = t - S.bien, bril = ab < 0.75 ? Math.sin(clamp(ab / 0.75, 0, 1) * Math.PI) : 0, mal = am < 0.9 ? 1 - am / 0.9 : 0, c = S.c
      if (bril > 0.02) { ctx.globalAlpha = bril; ctx.drawImage(luz, 0, 0, W, H); ctx.globalAlpha = 1 } if (mal) { ctx.fillStyle = `rgba(190,10,40,${mal * 0.34})`; ctx.fillRect(0, 0, W, by) }
      // la fiesta: luces que barren el pub y la guirnalda
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, by); ctx.clip(); for (const [i, q] of [[0, 'rgba(255,90,180,.10)'], [1, 'rgba(90,190,255,.10)'], [2, 'rgba(255,220,110,.09)']]) { const a = Math.sin(t * (S.acto > 2 ? 2.6 : 0.8) + i * 2.1) * 0.55, x = W * (0.2 + i * 0.3), L = by * 1.1; ctx.fillStyle = q; ctx.beginPath(); ctx.moveTo(x - 4, y0 - 20); ctx.lineTo(x + Math.sin(a - 0.13) * L, y0 + Math.cos(a - 0.13) * L); ctx.lineTo(x + Math.sin(a + 0.13) * L, y0 + Math.cos(a + 0.13) * L); ctx.lineTo(x + 4, y0 - 20); ctx.fill() } ctx.restore()
      guirnalda(ctx, W, y0 - 6 * k, k, t); if (bril > 0.02) { ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, by); ctx.clip(); gloria(ctx, cx, fy - 40 * fs, by, t, bril * 0.3); ctx.restore() }
      const hab = S.hd && t - (S.dice?.at ?? -1.6) < S.hd ? Math.abs(Math.sin(t * 12) * Math.sin(t * 5)) : 0
      drawDaniels(ctx, px, py, u, t, { mira: S.acto > 2 ? Math.sin(t * 2.4) : c ? 0.9 + S.x / 90 : S.sal.length ? 1 : -0.4, gesto: am < 1.1 ? 'no' : ab < 0.7 ? 'si' : '', habla: hab }); drawPlantilla(ctx, fx, fyM, u, S.fotos, t); drawRegla(ctx, cx, K.top + 4 * k, Math.min(W - 14, 356 * k), 39 * k, t, mal)
      // detrás de la barra: la cola, quien se presenta y quien se va
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, by); ctx.clip(); const e = sale((t - S.corre) / 0.3)
      if (S.acto < 3) for (let i = S.cola.length - 1; i >= 0; i--) { const a = Q[i], b = Q[i + 1] || [-60 * k, by - 31 * k]; S.cola[i].sp(ctx, lerp(b[0], a[0], e), lerp(b[1], a[1], e) - Math.abs(Math.sin(e * Math.PI * 2)) * 4 * k, 1 - i * 0.1) }
      for (const q of S.sal) { const a = t - q.at, s = Math.max(0, a - q.ini), X = cx + q.x
        if (q.m === 'cae') { if (s < 0.42) { ctx.save(); ctx.translate(X, fy + s * s * 2600 * k); ctx.rotate(s * (q.x < 0 ? -0.7 : 0.7)); pinta(ctx, q.c, 0, -Math.sin(clamp(a / Math.max(0.1, q.ini), 0, 1) * Math.PI) * 8 * k, fs, t, { mood: 'triste', cosa: s < 0.1 }); ctx.restore() } if (s > 0.26 && s < 0.8) { const z = (s - 0.26) / 0.54; ctx.globalAlpha = (1 - z) * 0.8; for (let i = 0; i < 9; i++) circ(ctx, X + (i - 4) * (9 + z * 17) * k + Math.sin(i * 5.3) * 8 * k, by - 3 * k - (4 + 26 * z) * Math.abs(Math.sin(i * 2.3 + 0.8)) * k, (3 + 11 * z * (0.45 + 0.55 * Math.abs(Math.sin(i * 1.7 + 1)))) * k, '#e8dcf0'); ctx.globalAlpha = 1 } } else if (q.m === 'vase') { if (a < 0.6) pinta(ctx, q.c, lerp(X, -80 * fs, sale(a / 0.6) ** 1.4), fy - Math.abs(Math.sin(a * 14)) * 5 * k, fs, t, { cosa: false }) } else if (a < 0.24) pinta(ctx, q.c, X * 1, fy - Math.sin((a / 0.24) * Math.PI) * 20 * k, fs * (1 + a * 0.2), t) }
      if (c) { const a = t - c.at, z = lerp(SQ / fs, 1, bote(clamp(a / 0.26, 0, 1))); ctx.save(); ctx.translate(lerp(Q[0][0], cx, sale(a / 0.24)) + S.x, lerp(Q[0][1], fy, sale(a / 0.24))); ctx.rotate(S.x / 900 + Math.sin(t * (c.ok ? 2.3 : 1.5)) * (c.ok ? 0.035 : 0.015)); pinta(ctx, c, 0, 0, fs * z, t, { boca: boca(c, t) }); ctx.restore() }
      if (S.acto > 2) for (const de of [1, 0]) { if (!de) balcon(t); for (const f of S.fila) if ((f.d < 0 ? 1 : 0) === de) { const p = sitio(f, t), a = f.ya ? t - f.ya : -1; if (a < 0) f.sp(ctx, p.x, p.y); else if (!f.ok && a < 0.7) f.sp(ctx, f.x + Math.sin(a * 60) * (a < 0.25 ? 4 : 0), f.y1 + Math.max(0, a - 0.25) ** 2 * 2400 * k) } }
      ctx.restore(); tablero(ctx, W, by, k)
      // las que entran van volando a su marco
      for (const q of [...S.sal, ...S.fila]) if (q.n != null) { const at = q.ya || q.at, a = t - at - (q.ya ? 0 : 0.2); if (a > 0 && a < 0.34) { const z = a / 0.34, [mx, my] = marco(q.n, fx, fyM, u), s0 = q.ya ? q.s : fs * 1.05, X = lerp(q.ya ? q.x : cx + q.x, mx, z * z), Y = lerp(q.ya ? q.y1 : fy, my + 9 * u, z) - Math.sin(z * Math.PI) * 34 * k; pinta(ctx, q.c, X, Y, lerp(s0, 0.24 * u, z), t, { cosa: false }) } }
      if (S.acto < 3 || t - S.av < 0.3) mesa(t, c); else abajo(t)
      const F = S.frase, da = F ? F.d || 1.05 : 0; K.tropa(ctx, 'mario', am < 0.9 ? 'idle' : ab < 0.7 || S.acto > 2 ? 'arriba' : 'jarras', am < 0.9 ? 'oops' : ab < 0.9 || S.acto > 2 ? 'happy' : 'idle', W - 33 * k, by + (S.acto > 2 ? 2 : -4) * k - (S.acto > 2 ? Math.abs(Math.sin(t * 8)) * 5 * k : 0), 0.84 * k)
      if (F && t > F.at && t - F.at < da && S.acto < 3) { const a = 1 - clamp((t - F.at - da + 0.2) / 0.2, 0, 1); F.yo ? K.bocadillo(W - 40 * k, by - 80 * k, F.t, { s: 13 * k, a }) : K.bocadillo(cx, by - 14 * k, F.t, { s: 13 * k, a, bg: '#ffe9ec' }) }
      if (S.dice?.t && t - S.dice.at < 1.5) subtitulo(S.dice.t, (t - S.dice.at) / 1.5); else if (S.aviso && t - S.aviso.at < 2.2) K.pildora(S.aviso.t, y0 + 20 * k, (t - S.aviso.at) / 2.2)
      if (S.av && t - S.av < 1.9) { const a = t - S.av, z = a < 0.16 ? 2 - a * 6.2 : 1; ctx.save(); ctx.globalAlpha = clamp((1.9 - a) * 4, 0, 1); ctx.translate(cx, by - 86 * fs); ctx.scale(z, z); K.txt('¡SE HA CORRIDO LA VOZ!', 0, 0, Math.min(33 * k, W / 12.4), '#ffe066', '#5a0416', 9); K.txt('Toca a quien contratas', 0, 27 * k, 19 * k, '#fff', '#5a0416', 6); ctx.restore() }
      if (ab < 0.09 && ab >= 0) { ctx.fillStyle = 'rgba(255,255,255,.28)'; ctx.fillRect(0, 0, W, by) }
    },
  }
  function balcon(t) { const q = sale((t - S.av) / 0.35), y = by - 112 * fs + 34 * fs * 0.62, h = 21 * k, x = (q - 1) * W * 1.1; ctx.save(); ctx.translate(x, 0); for (let i = 6 * k; i < W; i += 17 * k) { box(ctx, i, y + 5 * k, 5 * k, h, 2, '#6a4316'); box(ctx, i + 1 * k, y + 5 * k, 1.6 * k, h, 1, '#c9982f') } box(ctx, -4, y + h, W + 8, 7 * k, 2, '#5a3018'); box(ctx, -4, y, W + 8, 7.4 * k, 3, '#8a5228'); ctx.fillStyle = 'rgba(255,226,170,.6)'; ctx.fillRect(0, y + 1, W, 1.6 * k); ctx.restore() }
  function subtitulo(s, q) { ctx.save(); ctx.globalAlpha = clamp(Math.min(q * 14, (1 - q) * 8), 0, 1); const z = 13.5 * k; ctx.font = `italic 800 ${z}px system-ui`; const w = ctx.measureText(s).width + 26 * k, x = clamp(px + 24 * u, w / 2 + 8, W - w / 2 - 8), y = y0 + 16 * k; box(ctx, x - w / 2, y - 15 * k, w, 30 * k, 15 * k, 'rgba(20,8,34,.92)'); ctx.lineWidth = 2; ctx.strokeStyle = '#ffd23f'; rr(ctx, x - w / 2, y - 15 * k, w, 30 * k, 15 * k); ctx.stroke(); ctx.fillStyle = '#ffe9a8'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(s, x, y + 0.5); ctx.restore() }

  // ---------- encima de la barra: el currículum y los dos botones ----------
  function mesa(t, c) {
    const b = bot(), libre = b.y - by - 21 * k, ch = Math.min(116 * k, libre), cy = by + 12 * k + (libre - ch) * 0.42, cw = Math.min(W - 20, 348 * k)
    const hoja = (d, x, a, q) => {
      ctx.save(); ctx.translate(x, cy + ch / 2); ctx.rotate(a); box(ctx, -cw / 2, -ch / 2 + 4, cw, ch, 10, 'rgba(0,0,0,.4)'); box(ctx, -cw / 2, -ch / 2, cw, ch, 10, '#fffdf6'); box(ctx, -cw / 2, -ch / 2, cw, 25 * k, 10, '#2f4a8a'); ctx.fillStyle = '#2f4a8a'; ctx.fillRect(-cw / 2, -ch / 2 + 14 * k, cw, 11 * k)
      ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.font = `900 ${15.5 * k}px Lilita, system-ui`; ctx.fillStyle = '#ffe066'; ctx.fillText(d.nom, -cw / 2 + 13 * k, -ch / 2 + 13.4 * k); ctx.textAlign = 'right'; ctx.font = `800 ${10 * k}px system-ui`; ctx.fillStyle = '#c3d2f4'; ctx.fillText('CURRÍCULUM', cw / 2 - 13 * k, -ch / 2 + 13.4 * k)
      if (d === c) { const o = boca(c, t); if (o) for (let i = 0; i < 4; i++) { const h = (4 + Math.abs(Math.sin(t * 15 + i * 1.7)) * 10) * k; box(ctx, -cw / 2 + (26 + i * 6) * k + ctx.measureText(d.nom).width * 1.62, -ch / 2 + 13 * k - h / 2, 3.4 * k, h, 1.6, '#7fd3ff') } }
      let z = 20 * k, l = lineas(`«${d.cv}»`, cw - 26 * k, z); if (l.length > 2 || (l.length === 2 && ch < 84 * k)) { z = 16.4 * k; l = lineas(`«${d.cv}»`, cw - 22 * k, z) } const ym = -ch / 2 + 25 * k + (ch - 38 * k) / 2; ctx.textAlign = 'center'; ctx.fillStyle = '#1b1638'; ctx.font = `800 ${z}px system-ui`; l.forEach((s, i) => ctx.fillText(s, 0, ym + (i - (l.length - 1) / 2) * z * 1.16, cw - 16 * k))
      box(ctx, -cw / 2 + 12 * k, ch / 2 - 12 * k, cw - 24 * k, 6.4 * k, 3, '#e3e0d4'); if (q > 0.02) box(ctx, -cw / 2 + 12 * k, ch / 2 - 12 * k, Math.max(6, (cw - 24 * k) * q), 6.4 * k, 3, q < 0.3 ? '#e0283f' : '#3fae6a'); ctx.restore() }
    if (c) { const e = sale((t - c.at) / 0.2); ctx.save(); ctx.globalAlpha = e; ctx.translate(0, (1 - e) * 40 * k); hoja(c, cx + S.x * 0.5, S.x / 1600, 1 - (t - c.at) / c.lim); ctx.restore() } else if (t < 0) { ctx.globalAlpha = 0.9; box(ctx, cx - cw / 2, cy, cw, ch, 10, 'rgba(255,253,246,.14)'); K.txt('Se busca personal', cx, cy + ch / 2, 20 * k, 'rgba(255,240,210,.7)', '#000', 0); ctx.globalAlpha = 1 }
    const F = S.sal.at(-1); if (F && F.si != null) { const a = t - F.at, s = clamp((a - (F.bien ? 0.3 : 0.62)) / 0.2, 0, 1); if (s < 1) { const X = cx + (F.si && F.bien ? 1 : F.bien ? -1 : 0) * s * W, Y = F.bien ? 0 : s * H * 0.4; ctx.save(); ctx.translate(0, Y); hoja(F.c, X, 0, 0); const z = a < 0.1 ? 1.9 - a * 9 : 1, w = 232 * k, col = !F.bien ? '#d6283b' : F.si ? '#1f9a4e' : '#c06a12', sel = !F.bien ? '¡LA REGLA!' : F.si ? '¡PERFECTA!' : 'YA TE LLAMAMOS'; ctx.translate(X, cy + ch * 0.56); ctx.rotate(-0.09); ctx.scale(z, z); box(ctx, -w / 2, -23 * k, w, 46 * k, 9, 'rgba(255,253,246,.94)'); ctx.lineWidth = 4.4; ctx.strokeStyle = col; rr(ctx, -w / 2, -23 * k, w, 46 * k, 9); ctx.stroke(); K.txt(sel, 0, 1, (F.bien && !F.si ? 24 : 32) * k, col, '#fff', 0); ctx.restore() } }
    const l = c ? S.x : 0; for (const s of [0, 1]) { const x = s ? cx + 5 : 9, on = (s ? l > 30 : l < -30) || (F && F.si != null && !!s === F.si && t - F.at < 0.14), y = b.y + (on ? 4 : 0); box(ctx, x, b.y + 5, b.w, b.h, 15, s ? '#125a30' : '#6e1220'); box(ctx, x, y, b.w, b.h, 15, s ? '#2fa45a' : '#d6283b'); box(ctx, x + 5, y + 4, b.w - 10, b.h * 0.36, 11, 'rgba(255,255,255,.16)'); K.txt(s ? '¡Al Santuario!' : 'Ya te llamamos', x + b.w / 2 + (s ? -4 : 4) * k, y + b.h * 0.52, Math.min(22 * k, b.w / 8.1), '#fff', 'rgba(0,0,0,.35)', 4); K.txt(s ? '▶' : '◀', s ? x + b.w - 12 * k : x + 12 * k, y + b.h * 0.52, 12 * k, 'rgba(255,255,255,.8)', '#000', 0) }
  }
  function abajo(t) { // en la avalancha, la clientela anima desde el otro lado de la barra
    const a = sale((t - S.av - 0.3) / 0.4), y = H - 10 * k; publico.forEach((w, i) => K.tropa(ctx, w, i % 2 ? 'arriba' : 'saludo', 'happy', W * (0.09 + i * 0.164), y + (i % 2) * 6 * k + (1 - a) * 150 * k - Math.abs(Math.sin(t * 6 + i)) * 8 * k, 1.02 * k))
    const yy = by + 34 * k; box(ctx, cx - 92 * k, yy - 17 * k + 3, 184 * k, 35 * k, 17, 'rgba(0,0,0,.4)'); box(ctx, cx - 92 * k, yy - 17 * k, 184 * k, 35 * k, 17, '#2a1440'); ctx.lineWidth = 2.4; ctx.strokeStyle = '#ff5ab4'; rr(ctx, cx - 92 * k, yy - 17 * k, 184 * k, 35 * k, 17); ctx.stroke(); K.txt(`Plantilla: ${S.sig}`, cx, yy + 1, 19 * k * (t - S.bien < 0.15 ? 1.15 : 1), '#ffe066', '#000', 0)
  }
}

// ---------- la inauguración: nadie sabe tirar una caña ----------
export function apertura(K) {
  const { ctx, W, H, G } = K, r = K.rng(3), m = medidas(K, 0.6), { k, by, lado, u, y0 } = m, fondo = K.hoja((g) => paintSantuario(g, m)), luz = K.hoja((g) => paintSantuario(g, m, true), true), px = lado * 0.5, py = y0 + 55 * u + 1 * k
  const staff = [0, 1, 2].map((i) => G.plantilla[i] || nuevaCara(r)), pro = G.pro || nuevaBarra(r, 'ella'), cl = r.shuffle(TROPA).slice(0, 6), beat = {}, once = (id, t, a, f) => { if (!beat[id] && t > a) { beat[id] = 1; f() } }
  const frases = [[0.5, 1, '¿Esto se enchufa?'], [1.5, 0, '¡Sale todo espuma!'], [2.5, 2, 'Yo solo vine a sonreír']]
  return {
    id: 'apertura', dur: 11.2, escena: true, musica: 'santuario',
    update(dt, t) {
      for (let i = 0; i < 9; i++) once('f' + i, t, 1 + i * 0.36, () => synth.noise(0.35, 0.14, 4000, 900)); once('c1', t, 1.9, () => { sfx.boom(); K.shake(9) }); once('c2', t, 3.3, () => { sfx.boom(); K.shake(12) }); once('n', t, 4.9, () => { sfx.level(); K.shake(6) }); for (let i = 0; i < 6; i++) once('g' + i, t, 6.3 + i * 0.16, () => synth.tone(1200 + i * 130, 0.18, 'sine', 0.08))
      frases.forEach(([a], i) => once(`voz${i}`, t, a, () => K.voz.di(`pub.${i}`))); once('ay', t, 3.85, () => K.voz.di('bar.d7', { v: 1.1 })); once('prim', t, 5.15, () => K.voz.di('pub.3')); once('coro', t, 6.2, () => coro()); once('humilde', t, 8.2, () => K.voz.di('m_tocho.0', { v: 1.1 })); once('fin', t, 7.7, () => { sfx.star(); for (let i = 0; i < 3; i++) K.burst(W * (0.25 + i * 0.25), H * 0.25, ['#ffe066', '#ff5a6e', '#7fd3ff', '#7dffb0', '#fff'], 24, 1.6) })
    },
    draw(t) {
      ctx.drawImage(fondo, 0, 0, W, H); const sal = t > 4.9, ok = t > 6.2, br = ok ? clamp((t - 6.2) / 0.3, 0, 1) : 0; if (br) { ctx.globalAlpha = br * 0.85; ctx.drawImage(luz, 0, 0, W, H); ctx.globalAlpha = 1; ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, by); ctx.clip(); gloria(ctx, W / 2, by - 70 * k, by, t, 0.2 * br); ctx.restore() } guirnalda(ctx, W, y0 - 6 * k, k, t); drawNeon(ctx, W / 2, K.top + 23 * k, k, t)
      const cae = clamp((t - 3.3) / 0.35, 0, 1), vib = t > 1.9 && t < 2.2 ? Math.sin(t * 60) * 0.06 : 0; drawDaniels(ctx, px, py, u, t, { mira: Math.sin(t * 3), gesto: ok ? 'si' : t > 3.3 ? 'ay' : t > 1.4 ? 'no' : '', rot: vib + sale(cae) * (ok ? 0.12 : 0.34), habla: t > 3.85 && t < 4.7 ? Math.abs(Math.sin(t * 14)) : 0 })
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, by); ctx.clip()
      staff.forEach((c, i) => { const x = W * (0.2 + i * 0.3), q = sal ? clamp((t - 4.9 - i * 0.08) / 0.5, 0, 1) : 0, f = frases.find((z) => z[1] === i), h = t > f[0] && t < f[0] + 1 ? 0.3 + 0.7 * Math.abs(Math.sin(t * 13)) : 0; ctx.save(); ctx.translate(x + (i - 1) * q * 26, by - 40 * k + q * 14); ctx.rotate(sal ? 0 : Math.sin(t * 9 + i * 2) * 0.05); drawCara(ctx, c, 0, 0, 0.78 * k, t, { mood: t > 1.4 && !sal && !h ? 'triste' : '', boca: h }); ctx.restore() })
      if (sal) { const q = clamp((t - 4.9) / 0.35, 0, 1); drawCara(ctx, pro, W / 2, by - 34 * k + (1 - q) * 160, 1.15 * k, t, { boca: t > 5.2 && t < 7.2 ? Math.abs(Math.sin(t * 12) * Math.sin(t * 4.7)) : 0 }) } ctx.restore()
      tablero(ctx, W, by, k)
      if (!sal) { for (let i = 0; i < 3; i++) { const q = clamp((t - 0.8 - i * 0.35) / 1.2, 0, 1); drawCana(ctx, W * (0.2 + i * 0.3) + 24 * k, by - 6 * k, 1.05 * k, 0.3 + q * 0.7) } const e = clamp((t - 1.4) / 3, 0, 1); ctx.fillStyle = '#fffdf4'; for (let i = 0; i < 26; i++) { const x = ((i + 0.5) * W) / 26, h = e * (50 + 46 * Math.sin(i * 1.7) ** 2) * k; circ(ctx, x, by - 2 * k - h * 0.35, (6 + 17 * e) * (0.7 + 0.5 * Math.abs(Math.sin(i * 2.7))) * k, '#fffdf4'); if (i % 4 === 1) { ctx.fillStyle = '#fffdf4'; rr(ctx, x - 7 * k, by - 4, 14 * k, 20 * k + h * 1.3, 7 * k); ctx.fill() } } for (const [i, a] of [[0, 1.9], [1, 3.3]]) { const q = t - a; if (q > -0.5 && q < 1) for (let j = 0; j < 4; j++) drawCana(ctx, W * (0.3 + i * 0.42) + j * 15 * k + q * 60 * (i ? -1 : 1), by - 90 * k - Math.sin((q + 0.5) * 2) * 40 * k + q * q * 160, 0.9 * k, 0.5, q * 4 + j) } }
      if (ok) for (let i = 0; i < 6; i++) { const q = clamp((t - 6.2 - i * 0.16) / 0.4, 0, 1); drawCana(ctx, W / 2 + (W * (0.09 + i * 0.164) - W / 2) * q, by - 4 * k - Math.sin(q * Math.PI) * 60 * k, 1.05 * k, 0.24) }
      cl.forEach((c, i) => K.tropa(ctx, c, ok ? 'arriba' : 'idle', ok ? 'happy' : t > 1.6 ? 'oops' : 'idle', W * (0.09 + i * 0.164), H * 0.9 + (i % 2) * 14 * k + (ok ? -Math.abs(Math.sin(t * 7 + i)) * 9 : 0), 0.92 * k))
      K.tropa(ctx, 'mario', t < 1.6 || t > 8.1 ? 'jarras' : ok ? 'arriba' : 'idle', t < 1.6 || ok ? 'happy' : 'dizzy', W * 0.9, by + 50 * k, 0.95 * k)
      if (t < 4.7) for (const [a, i, s] of frases) if (t > a && t < a + 1.35) K.bocadillo(W * (0.2 + i * 0.3), by - 118 * k, s, { s: 13.5 * k })
      if (t > 3.85 && t < 4.8) K.bocadillo(px + 10 * u, py + 12 * u, `«${DANIELS.ay}»`, { s: 13 * k, bg: '#ffe9a8' })
      if (t > 5.1 && t < 7.4) K.bocadillo(W / 2, by - 140 * k, 'Quita, prim. Que llevo 20 años tirando cañas', { s: 14 * k, bg: '#ffe066' })
      if (t > 8.1) { // lo dice Mario, con los brazos en jarras: el bocadillo va a su lado, por debajo de la barra, para no tapar a nadie
        const q = clamp((t - 8.1) / 0.16, 0, 1), z = 15 * k, h = 31 * k, y = by + 9 * k; ctx.save(); ctx.font = `800 ${z}px system-ui`; const s = 'Este es mi humilde estándar', w = ctx.measureText(s).width + 26 * k, x = W * 0.9 - 30 * k; ctx.translate(x, y + h / 2); ctx.scale(q, q); ctx.translate(-x, -y - h / 2)
        for (const [d, c] of [[3, 'rgba(0,0,0,.35)'], [0, '#ffe066']]) { box(ctx, x - w, y + d, w, h, 14 * k, c); ctx.beginPath(); ctx.moveTo(x - 3, y + d + h / 2 - 7 * k); ctx.lineTo(x + 10 * k, y + d + h / 2 - 2 * k); ctx.lineTo(x - 3, y + d + h / 2 + 7 * k); ctx.fillStyle = c; ctx.fill() } ctx.fillStyle = '#2a2140'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(s, x - w / 2, y + h / 2 + 0.5); ctx.restore()
      }
      if (t < 1.4) K.cartel('Nochevieja, 23:40', 'Gran inauguración del Santuario', t, Math.max(H * 0.17, y0 + 24 * k)); if (t > 7.6) K.cartel('Igual la regla no era tan de oro…', 'Moraleja del Santuario', t - 7.6, Math.max(H * 0.17, y0 + 24 * k))
    },
  }
}
