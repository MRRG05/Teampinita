// «Cosas de Mario», 1 de enero: Operación Resaca. Instrucción, pista americana, asalto al tanque de cartón, bandera y Leo.
import { TROPA, NOMBRE, OBST, PIEZAS, rr, circ, ell, line, bandera, paintCuartel, paintMonte, paintCalle, drawObst, drawChurro, paintBatalla, sacos, drawCanon, drawPolvoron, drawElfo, drawBola, drawBecario, makeTanque, drawDiana, paintCasa, drawLeo } from './cuartelArt'
import { EXCUSA, AYES } from './marioDatos'
import { sfx, synth } from './sfx'

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, q) => a + (b - a) * q
const box = (g, x, y, w, h, r, c) => { g.fillStyle = c; rr(g, x, y, w, h, r); g.fill() }

// ---------- 3a. LA INSTRUCCIÓN ----------
// Mario da una orden; hay que tocar a quien la hace mal. Sin «¡AR!» no se mueve nadie: entonces falla quien se mueve.
const ORDEN = { saludo: '¡Saluden', arriba: '¡Brazos arriba', dcha: '¡A la derecha', izda: '¡A la izquierda', tierra: '¡Cuerpo a tierra', firmes: '¡Firmes' }
export function instruccion(K) {
  const { ctx, W, H } = K, r = K.rng(4), k = clamp(Math.min(H / 600, W / 370), 0.72, 1.25), hy = H * 0.33, fondo = K.hoja((g) => paintCuartel(g, { W, H, hy, pole: [W * 0.9, hy * 0.2, hy + 16 * k] }))
  const oy = Math.max(hy * 0.42, K.top + 26 * k), dur = 42, orden = r.shuffle(TROPA), AR = 15, S = { st: 'nada', at: 0, pose: 'firmes', gente: [], n: 0, ronda: 0 }
  const s = clamp(Math.min((H - hy) / 330, W / 370), 0.7, 1.25)
  function sitio(n, t) { // 6, 8 y luego los 12
    if (S.n === n) return; const cols = n === 6 ? 3 : 4, rows = n / cols, y0 = hy + 112 * s, y1 = H - 16
    for (let i = 0; i < n; i++) { const f = Math.floor(i / cols), x = W * ((i % cols) + 0.5) / cols * 0.94 + W * 0.03, y = rows > 1 ? lerp(rows === 2 ? y0 + 22 * s : y0, y1 - (rows === 2 ? 22 * s : 0), f / (rows - 1)) : y1, g = S.gente[i] || { who: orden[i], pose: S.pose, x: x < W / 2 ? -40 : W + 40, y, mal: false }; g.tx = x; g.ty = y; S.gente[i] = g } S.n = n; if (S.ronda) { S.st = 'entra'; S.at = t; sfx.level() }
  }
  function ronda(t) {
    const otras = Object.keys(ORDEN).filter((o) => o !== S.pose); S.nueva = r.pick(otras); S.ar = t < AR || r.next() > 0.36; if (t >= AR && !S.aviso) { S.aviso = t; S.ar = false }
    S.malos = Math.min(S.n - 2, t < 9 ? 1 + (S.ronda > 1 ? 1 : 0) : t < 24 ? r.int(1, 3) : r.int(2, 4)); S.quien = r.shuffle(S.gente.map((_, i) => i)).slice(0, S.malos); S.otra = S.quien.map(() => (S.ar ? (r.next() < 0.45 ? S.pose : r.pick(otras.filter((o) => o !== S.nueva))) : S.nueva)); S.ronda++
    S.st = 'orden'; S.at = t; S.lim = lerp(3.9, 2.5, clamp(t / dur, 0, 1)) + S.malos * 0.22; synth.tone(330, 0.12, 'square', 0.05, 392); synth.tone(392, 0.16, 'square', 0.05, 330, 0.14)
  }
  function ejecuta(t) {
    S.st = 'busca'; S.t0 = t; for (const g of S.gente) { g.mal = false; g.ok = 0; g.pose2 = S.ar ? S.nueva : S.pose; g.gira = t + r.next() * 0.12 } S.quien.forEach((i, j) => { S.gente[i].mal = true; S.gente[i].pose2 = S.otra[j] }); S.quedan = S.quien.length; S.fallos = 0
    if (S.ar) { synth.noise(0.12, 0.4, 2600, 300); synth.tone(262, 0.2, 'sawtooth', 0.12, 196); K.shake(5) } else synth.tone(196, 0.25, 'triangle', 0.08, 150)
  }
  const cierra = (t, bien) => { S.pose = S.ar ? S.nueva : S.pose; for (const g of S.gente) { if (g.mal) g.pose2 = S.pose; g.mal = false } S.st = 'fin'; S.at = t; if (bien) { K.puntos(S.fallos ? 20 : 50, W / 2, hy + 24 * k, S.fallos ? '' : '¡Formación perfecta!'); sfx.star() } else { K.falla(0, W / 2, hy + 24 * k, S.quedan > 1 ? `Se te escapan ${S.quedan}` : 'Se te escapa uno'); sfx.bad() } }
  return {
    id: 'instruccion', dur, S, musica: 'diana', tino: () => [W * 0.62, hy + 4, 0.62 * k],
    banner: { tag: '1 DE ENERO, 7:00 · OPERACIÓN RESACA', name: 'La instrucción', desc: 'Toca a quien haga mal la orden' },
    empieza() { [523, 659, 784, 659, 784, 1047].forEach((f, i) => synth.tone(f, 0.17, 'square', 0.055, null, i * 0.15)) },
    update(dt, t) {
      sitio(t < 9 ? 6 : t < 22 ? 8 : 12, t); for (const g of S.gente) { const q = Math.min(1, dt * 7); g.x += (g.tx - g.x) * q; g.y += (g.ty - g.y) * q; if (g.pose2 && t > (g.gira || 0)) { g.pose = g.pose2; g.pose2 = null } }
      if (S.st === 'nada') ronda(t); else if (S.st === 'orden' && t - S.at > 0.72) ejecuta(t); else if (S.st === 'busca' && t - S.t0 > S.lim) cierra(t, false); else if ((S.st === 'fin' && t - S.at > (S.quedan ? 0.75 : 0.42)) || (S.st === 'entra' && t - S.at > 0.5)) { if (t < dur - 2.2) ronda(t); else S.st = 'espera' }
    },
    down(x, y, id, t) {
      if (S.st !== 'busca' || t - S.t0 < 0.14) return; const g = S.gente.map((q) => [q, Math.hypot(q.x - x, (q.y - 40 * s - y) * 0.8)]).sort((a, b) => a[1] - b[1])[0]; if (!g || g[1] > 52 * s) return; const q = g[0]; if (q.ok) return
      if (q.mal) { q.ok = t; q.mal = false; S.quedan--; const rap = clamp(1 - (t - S.t0 - 0.5) / (S.lim - 0.5), 0, 1); K.hit(50 + Math.round(rap * 60), q.x, q.y - 22 * s); K.G.pillados++; sfx.good(); q.dice = r.next() < 0.5 ? EXCUSA[q.who] : null; q.pose2 = S.ar ? S.nueva : S.pose; q.gira = t + 0.25; if (!S.quedan) cierra(t, true) } else { q.ok = t; q.injusto = t; S.fallos++; K.falla(40, q.x, q.y - 92 * s); sfx.bad() }
    },
    draw(t) {
      ctx.drawImage(fondo, 0, 0, W, H); bandera(ctx, W * 0.9, hy * 0.2 + 5, -Math.min(52 * k, W * 0.15), 34 * k, t)
      K.tropa(ctx, 'mario', S.st === 'orden' || S.st === 'busca' && t - S.t0 < 0.5 ? 'grito' : 'jarras', S.st === 'orden' || S.st === 'busca' && t - S.t0 < 0.5 ? 'shout' : 'angry', W * 0.13, hy + 42 * k, 1.02 * k)
      const L = [...S.gente].sort((a, b) => a.y - b.y); for (const g of L) { ell(ctx, g.x, g.y, 20 * s, 5 * s, 'rgba(60,30,50,.28)'); const a = g.ok ? t - g.ok : 9, bote = a < 0.3 && !g.injusto ? Math.sin((a / 0.3) * Math.PI) * 13 : 0; const mood = g.injusto && t - g.injusto < 1 ? 'sad' : a < 0.6 ? 'oops' : ['mabel', 'pablo', 'esther', 'andrea'].includes(g.who) && Math.sin(t * 0.9 + g.tx) > 0.35 ? 'sleep' : 'idle'; K.tropa(ctx, g.who, Math.abs(g.tx - g.x) > 6 ? 'r' + (Math.floor(t * 9) % 2) : g.pose, mood, g.x + (g.injusto && t - g.injusto < 0.4 ? Math.sin(t * 50) * 3 : 0), g.y - bote, s); if (a < 0.45 && !g.injusto) { ctx.lineWidth = 4; ctx.strokeStyle = `rgba(125,255,176,${1 - a / 0.45})`; ctx.beginPath(); ctx.arc(g.x, g.y - 45 * s, (30 + a * 60) * s, 0, 6.2832); ctx.stroke() } if (g.injusto && t - g.injusto > 1) g.injusto = 0 }
      for (const g of L) if (g.ok && g.dice && t - g.ok < 1.1) K.bocadillo(g.x, g.y - 90 * s, g.dice, { s: 12 * k })
      if (t < 0) return
      if (S.st === 'orden' || S.st === 'busca') { const ya = S.st === 'busca', a = t - S.at, y = oy, base = ORDEN[S.nueva], z = a < 0.12 ? 0.7 + a * 2.5 : 1, fz = Math.min(31 * k, W / 11.5); ctx.save(); ctx.translate(W * 0.5, y); ctx.scale(z, z); if (!ya) K.txt(base + '…', 0, 0, fz, '#fff', '#3a1a2a', 8); else if (S.ar) { K.txt(base + '…', 0, -fz * 0.45, fz * 0.86, '#fff', '#3a1a2a', 7); const b = t - S.t0, q = b < 0.15 ? 2 - b * 6.6 : 1; ctx.rotate(-0.06); K.txt('¡AR!', 0, fz * 0.62, fz * 1.35 * q, '#ffe066', '#a5122c', 9) } else { K.txt(base + '!', 0, -fz * 0.3, fz, '#fff', '#3a1a2a', 7); K.txt('(no ha dicho «AR»)', 0, fz * 0.62, fz * 0.55, '#ffd0d6', '#3a1a2a', 5) } ctx.restore()
        if (ya) { const q = clamp(1 - (t - S.t0) / S.lim, 0, 1); box(ctx, W / 2 - 60 * k, oy + fz * 1.45, 120 * k, 6, 3, 'rgba(40,15,40,.5)'); if (q > 0.04) box(ctx, W / 2 - 60 * k, oy + fz * 1.45, 120 * k * q, 6, 3, q < 0.3 ? '#ff5a6e' : '#ffe066') } }
      if (S.aviso && t - S.aviso < 3.6) { const a = clamp((t - S.aviso) / 0.2, 0, 1) * clamp((3.6 - t + S.aviso) / 0.3, 0, 1); ctx.globalAlpha = a; box(ctx, W / 2 - 158 * k, H - 44 * k, 316 * k, 34 * k, 17, 'rgba(120,12,34,.94)'); K.txt('¡Ojo! Sin «¡AR!» no se mueve nadie', W / 2, H - 26.5 * k, 15.5 * k, '#ffe066', '#5a0416', 3); ctx.globalAlpha = 1 }
    },
  }
}

// ---------- 3b. LA PISTA AMERICANA ----------
// Una calle por recluta: tocar su calle = saltar; deslizar hacia abajo (y mantener) = arrastrarse bajo la alambrada.
export function pista(K) {
  const { ctx, W, H, dpr, G } = K, r = K.rng(5), k = clamp(Math.min(H / 600, W / 370), 0.72, 1.25), top = Math.max(K.top + 14, H * 0.17), dur = 44, tw = Math.ceil(W * 1.15), monte = K.hoja((g) => paintMonte(g, W, top))
  const LN = [[0, 2], [9, 3], [25, 4]], n0 = (t) => LN.filter(([a]) => t >= a).at(-1)[1], calles = {}, calle = (n, i) => (calles[n + '-' + i] ||= paintCalle(tw, (H - top) / n, dpr, i)); for (const n of [2, 3, 4]) for (let i = 0; i < n; i++) calle(n, i)
  const V0 = W * 0.5, V1 = W * 0.86, dist = (t) => { const q = Math.max(0, t); return V0 * q + ((V1 - V0) * q * q) / (2 * dur) }, vel = (t) => V0 + ((V1 - V0) * Math.max(0, t)) / dur, rx = W * 0.22
  const cola = r.shuffle(TROPA), S = { obs: [], n: 2, i: 0, L: [] }, JT = 0.66, RADIO = 11
  const nuevo = (t) => ({ who: cola[S.i++ % cola.length], salto: -9, rep: 0, down: null, caido: -9, pasa: 0, entra: t, sale: 0 })
  for (let i = 0; i < 4; i++) S.L.push(nuevo(i < 2 ? -9 : LN[i - 1][0]))
  // guion de obstáculos: igual para todos. tm = cuándo llega a la altura del recluta
  { let tm = 1.9; const last = [0, 0, 0, 0], tipos = ['valla', 'tronco', 'charco', 'ruedas', 'cotillon']; while (tm < dur - 1.2) { const n = n0(tm - 1.4), q = tm / dur, libres = [0, 1, 2, 3].filter((l) => l < n && tm - last[l] > 1.25); if (libres.length) { const l = r.pick(libres), al = tm > 13 && r.next() < 0.27; S.obs.push({ l, k: al ? 'alambre' : r.pick(tipos), tm, d: dist(tm) }); last[l] = tm + (al ? 0.35 : 0) } else if (r.next() < 0.5) { /* respiro */ } tm += lerp(1.02, 0.5, q) + r.next() * 0.22 }
    for (let l = 0; l < 4; l++) { const de = S.obs.filter((o) => o.l === l); for (let i = 1; i < de.length; i++) if (de[i].tm - de[i - 1].tm > 2.7 && r.next() < 0.7) { const c = (de[i].tm + de[i - 1].tm) / 2; S.obs.push({ l, k: 'churro', tm: c, d: dist(c) }) } } }
  const lane = (y) => clamp(Math.floor(((y - top) / (H - top)) * S.n), 0, S.n - 1)
  const alto = (L, t) => { const q = (t - L.salto) / JT; return q > 0 && q < 1 ? 4 * q * (1 - q) : 0 }, repta = (L, t) => (L.down && L.down.rep) || t < L.rep
  const salta = (L, t) => { if (t - L.salto > JT && t - L.caido > 0.85) { L.salto = t; synth.tone(330, 0.13, 'square', 0.045, 660); return true } }
  const cae = (L, o, x, y, t) => { o.hecho = true; L.caido = t; L.down = null; L.rep = 0; K.falla(0, x, y, AYES[Math.floor(Math.random() * AYES.length)]); synth.noise(0.2, 0.35, 900, 200); sfx.bad(); K.shake(5) }
  return {
    id: 'pista', dur, S, musica: 'diana', tino: () => [W * 0.44, top + 3, 0.55 * k],
    banner: { tag: 'OPERACIÓN RESACA', name: 'La pista americana', desc: 'Toca una calle y su recluta salta' },
    lane, rx, vel, alto,
    update(dt, t) {
      const n = n0(t); if (n !== S.n) { S.n = n; sfx.level(); S.aviso2 = t } const s = dist(t), h = (H - top) / S.n, z = Math.min(1.15 * k, h / 112), v = vel(t)
      for (const o of S.obs) {
        if (o.hecho || o.l >= S.n) continue; const x = rx + o.d - s, L = S.L[o.l], y = top + h * (o.l + 0.5) - 6; if (x > rx + 90 * z || L.sale) continue
        const w = o.k === 'churro' ? 20 : OBST[o.k].w * 0.5 * z * 0.82, a = alto(L, t) * 54 * z
        if (o.k === 'churro') { if (Math.abs(x - rx) < 26 * z && a > 20 * z) { o.hecho = true; K.hit(45, rx, y - 50 * z, '¡churro!'); G.churros++; sfx.good() } else if (x < rx - 40 * z) o.hecho = true; continue }
        const dentro = Math.abs(x - rx) < w + RADIO * z
        if (dentro && t - L.caido > 1.5) { if (o.k === 'alambre' ? !repta(L, t) : a < OBST[o.k].h * 0.72 * z + 2) { cae(L, o, rx + 30, y - 60 * z, t); L.pasa = Math.max(0, L.pasa - 1); continue } }
        if (x < rx - w - RADIO * z) { o.hecho = true; if (t - L.caido > 1.5) { L.pasa++; K.hit(o.k === 'alambre' ? 50 : 35, rx, y - 62 * z); G.obst++; synth.tone(880, 0.06, 'sine', 0.07) } if (L.pasa >= 6) { L.sale = t; K.puntos(100, W * 0.5, y - 30 * z, `¡${NOMBRE[L.who]}: APTO!`); G.aptos++; sfx.star() } }
      }
      S.L.forEach((L, i) => { if (L.sale && t - L.sale > 0.75) S.L[i] = nuevo(t); if (L.cola && t - L.salto > JT) { if (t - L.cola < 0.2) salta(L, t); L.cola = 0 } })
      // aviso de la primera alambrada
      const al = S.obs.find((o) => o.k === 'alambre'); if (al && !S.vio && al.tm - t < 2.1) S.vio = t
    },
    down(x, y, id, t) { if (y < top) return; const L = S.L[lane(y)]; if (L.sale) return; L.down = { id, y, t, rep: false }; if (!salta(L, t)) L.cola = t },
    move(x, y, id, t) { for (const L of S.L) if (L.down?.id === id && !L.down.rep && y - L.down.y > 13) { L.down.rep = true; L.salto = -9; L.cola = 0; L.rep = t + 0.62; synth.noise(0.14, 0.16, 1200, 300) } },
    up(id) { for (const L of S.L) if (L.down?.id === id) L.down = null },
    draw(t) {
      ctx.drawImage(monte, 0, 0, W, H); const s = dist(t), h = (H - top) / S.n, z = Math.min(1.15 * k, h / 112)
      for (let i = 0; i < S.n; i++) { const y = top + h * i, c = calle(S.n, i), off = Math.round((s % tw) * dpr) / dpr; ctx.drawImage(c, -off, y, tw, h); if (off > tw - W) ctx.drawImage(c, tw - off, y, tw, h) }
      for (let i = 0; i < S.n; i++) {
        const gy = top + h * i + h * 0.76, L = S.L[i], a = alto(L, t), cd = t - L.caido < 0.85, rp = repta(L, t) && !cd, ent = clamp((t - L.entra) / 0.4, 0, 1), x = rx + (L.sale ? ((t - L.sale) / 0.7) ** 2 * W : -(1 - ent) * W * 0.4)
        for (const o of S.obs) if (o.l === i && !(o.hecho && o.k === 'churro')) { const ox = rx + o.d - s; if (ox < -70 || ox > W + 70) continue; if (o.k === 'churro') drawChurro(ctx, ox, gy - 66 * z, z, t); else if (o.k !== 'alambre') drawObst(ctx, o.k, ox, gy + 2, z, t) }
        ell(ctx, x, gy, (20 - a * 8) * z, (5 - a * 2) * z, 'rgba(60,35,20,.35)'); const tocado = t - L.caido < 1.5 && !cd
        K.tropa(ctx, L.who, cd ? 'caida' : rp ? 'repta' : a > 0 ? 'salto' : 'r' + (Math.floor(t * 10 + i) % 2), cd ? 'dizzy' : a > 0 || L.sale ? 'happy' : 'idle', x, gy - a * 54 * z, z, { a: tocado ? 0.7 : 1 })
        if (!cd && a === 0 && !rp && Math.floor(t * 10 + i) % 2) for (const q of [0, 1]) ell(ctx, x - (18 + q * 11) * z, gy - 1 - q * 3, (5 + q * 2) * z, (3 + q) * z, `rgba(240,215,180,${0.5 - q * 0.2})`)
        for (const o of S.obs) if (o.l === i && o.k === 'alambre') { const ox = rx + o.d - s; if (ox > -90 && ox < W + 90) drawObst(ctx, 'alambre', ox, gy + 6 * z, z, t) } // por delante: se pasa por debajo
        for (let j = 0; j < 6; j++) circ(ctx, 12 + j * 9, top + h * i + 11, 3.1, j < L.pasa ? '#ffe066' : 'rgba(30,50,30,.35)')
      }
      if (S.vio && t - S.vio < 3.4) K.pildora('Alambrada: ¡desliza hacia abajo en su calle!', H - 24, (t - S.vio) / 3.4)
    },
  }
}

// ---------- 3c. EL ASALTO ----------
// Tocar = cañonazo (el polvorón tarda en llegar: hay que apuntar por delante). La diana pega el triple. ¡AL SUELO! cubre a la tropa.
export function asalto(K) {
  const { ctx, W, H, dpr, G } = K, r = K.rng(6), k = clamp(Math.min(H / 600, W / 370), 0.72, 1.25), hz = Math.max(H * 0.24, K.top + 72 * k), tr = H - 92 * k, ty = hz + (tr - hz) * 0.4, dur = 60, TS = 1.18 * k, VIDA = 230
  const fondo = K.hoja((g) => paintBatalla(g, { W, H, hz, tr, ty })), par = K.hoja((g) => sacos(g, W, tr, H, k), true), tanque = makeTanque(dpr, TS), tropa = r.shuffle(TROPA).slice(0, 6), MON = [[0.14, 0.72], [0.86, 0.74], [0.32, 0.9], [0.7, 0.92]].map(([a, b]) => ({ x: W * a, y: ty + (tr - ty) * b - 14, up: 0, st: 0, i: 0 }))
  const S = { vida: VIDA, tx: W / 2, vx: 0, tiros: [], bolas: [], carga: 0.3, retro: 0, ang: 0, abajo: -9, diana: 0, dAt: 0, next: 6, elfo: 0.6, seguidos: 0, golpe: 0, cana: 0, hielo: 0, entra: 5, dano: 0, roscon: false }
  const bt = { x: W - 54 * k, y: H - 46 * k, r: 41 * k }, cx = W * 0.42, cy = H - 30 * k, TV = 0.52
  const boca = () => [cx + Math.sin(S.ang) * 60 * k, cy - 12 * k - Math.cos(S.ang) * 60 * k], cubierto = (t) => t - S.abajo < 0.8
  const pieza = () => { const p = PIEZAS[S.diana]; return [S.tx + p[0] * TS, ty + p[1] * TS] }
  function impacta(q, t) {
    const { x, y } = q; synth.noise(0.12, 0.28, 2400, 300); K.burst(x, y, q.ros ? ['#ffb14a', '#e0283f', '#4fd08a', '#fff'] : ['#f3e2c0', '#fff', '#e8c890'], q.ros ? 34 : 9, q.ros ? 1.7 : 1); let dio = false
    for (const e of MON) if (e.st === 1 && e.up > 0.5 && Math.abs(e.x - x) < (q.ros ? 60 : 27) * k && y > e.y - 80 * k && y < e.y + 8 * k) { e.st = 2; e.at = t; dio = true; K.hit(e.cinta ? 100 : 60, e.x, e.y - 70 * k, e.cinta ? '¡sin cinta!' : ''); G.elfos++; synth.tone(700, 0.12, 'square', 0.05, 250) }
    if (t > S.entra && !S.fin && !dio) { const dx = (x - S.tx) / TS, dyy = (y - ty) / TS, [px, py] = pieza(), enD = Math.hypot(px - x, py - y) < (q.ros ? 60 : 25) * k, bec = Math.abs(dx) < 27 && dyy < -92 && dyy > -165
      if (enD || bec || (Math.abs(dx) < 82 && dyy < 6 && dyy > -56) || (Math.abs(dx) < 38 && dyy < -50 && dyy > -100)) { dio = true; const d = (enD ? 9 : bec ? 6 : 3) + (q.ros ? 16 : 0); S.vida -= d; S.golpe = 1; K.hit(enD ? 90 : bec ? 70 : 30, x, y - 16, enD ? '¡diana!' : bec ? '¡en la gorra!' : ''); enD ? sfx.good() : synth.tone(150, 0.1, 'square', 0.08, 80); if (enD) { S.diana = (S.diana + 1 + r.int(0, PIEZAS.length - 2)) % PIEZAS.length; S.dAt = t; G.dianas++ } if (bec) S.mareo = t + 0.8
        const dn = S.vida < VIDA * 0.17 ? 3 : S.vida < VIDA * 0.4 ? 2 : S.vida < VIDA * 0.7 ? 1 : 0; if (dn > S.dano) { S.dano = dn; K.shake(14); sfx.boom(); K.burst(S.tx, ty - 40 * k, ['#d3a066', '#ecc48e', '#b98449'], 30, 1.5); S.grito = [t, ['', '¡Que es cartón del bueno!', '¡Más cinta! ¡MÁS CINTA!', '¡Que hoy cobro doble, eh!'][dn]] } if (S.vida <= 0) vence(t) } }
    if (dio) { S.seguidos++; if (S.seguidos >= 9 && !S.roscon) { S.roscon = true; S.seguidos = 0; K.float(W / 2, tr - 46 * k, '¡ROSCÓN CARGADO!', '#ffe066', 23); sfx.level() } } else { S.seguidos = 0; G.racha = 0 }
  }
  function vence(t) { S.fin = t; S.vida = 0; S.bolas = []; const b = Math.round(Math.max(0, dur - t) * 25); K.puntos(500 + b, W / 2, hz + 40 * k, '¡TANQUE DESTRUIDO!'); G.tanque = 1; K.shake(26); sfx.boom(); synth.noise(1, 0.5, 1800, 80); for (let i = 0; i < 4; i++) K.burst(S.tx + (i - 1.5) * 34 * k, ty - 50 * k, ['#d3a066', '#ffb14a', '#e0283f', '#fff', '#ffe066'], 26, 2) }
  return {
    id: 'asalto', dur, S, musica: 'aventura', tino: () => [W * 0.5, hz + 10, 0.55 * k], MON, pieza, ty, tr, TV, bt,
    banner: { tag: 'OPERACIÓN RESACA', name: 'El asalto', desc: '¡El becario viene con su tanque de cartón!' },
    update(dt, t) {
      S.retro = Math.max(0, S.retro - dt * 5); S.golpe = Math.max(0, S.golpe - dt * 5); S.carga -= dt * (t < S.hielo ? 0.5 : 1)
      if (!S.vino && t > S.entra - 0.6) { S.vino = 1; K.shake(16); sfx.boom(); S.grito = [t + 0.7, '¡Nadie me quita el festivo!'] }
      // el tanque
      const dn = S.dano, q = Math.max(0, t - S.entra); if (!S.fin) { const w = 0.55 + dn * 0.2; S.fase = (S.fase || 0) + dt * w * (q > 0 ? 1 : 0); S.tx = W / 2 + Math.sin(S.fase * 1.7) * Math.cos(S.fase * 0.63) * (W / 2 - 92 * TS * 0.86) }
      if (t - S.dAt > 3.4) { S.dAt = t; S.diana = (S.diana + 1 + r.int(0, PIEZAS.length - 2)) % PIEZAS.length }
      // elfos de refuerzo; con cinta, arreglan el tanque
      S.elfo -= dt; if (S.elfo < 0 && !S.fin) { const l = MON.filter((e) => !e.st); if (l.length) { const e = r.pick(l); e.st = 1; e.at = t; e.i = r.int(0, 2); e.cinta = dn > 0 && r.next() < 0.5 } S.elfo = t < S.entra ? 0.65 : 2.3 - dn * 0.25 + r.next() }
      for (const e of MON) { const a = t - (e.at || 0); if (e.st === 1) { e.up = Math.min(1, e.up + dt * 6); if (a > (e.cinta ? 2.9 : 2.4)) { e.st = 3; e.at = t; if (e.cinta) { S.vida = Math.min(VIDA, S.vida + 12); K.float(S.tx, ty - 120 * k, '¡Remendado!', '#ffb3b8', 17); synth.noise(0.3, 0.2, 6000, 3000) } else if (t > 2 && !S.fin) S.bolas.push({ x0: e.x, y0: e.y - 45 * k, at: t, T: 1.25, tx: W * (0.12 + r.next() * 0.6), r: 13 * k }) } } else if (e.st) { if (a > (e.st === 2 ? 0.35 : 0.1)) e.up = Math.max(0, e.up - dt * 6); if (!e.up) e.st = 0 } }
      // disparos del becario
      if (!S.fin && t > S.next - 0.75 && !S.cargando) { S.cargando = t; synth.tone(180, 0.7, 'sawtooth', 0.05, 520) }
      if (!S.fin && t > S.next) { S.cargando = 0; const n = dn > 1 ? 2 : 1; for (let i = 0; i < n; i++) S.bolas.push({ x0: S.tx, y0: ty - 38 * TS, at: t + i * 0.3, T: 1.3, tx: W * (0.12 + r.next() * 0.6), r: 23 * k, gorda: 1 }); S.cana = 1; S.next = t + 4 - dn * 0.45 + r.next() * 0.7; synth.noise(0.3, 0.4, 1200, 120) } S.cana = Math.max(0, S.cana - dt * 3)
      for (const b of S.bolas) { const a = (t - b.at) / b.T; if (a < 0) continue; const e = Math.min(1, a); b.x = lerp(b.x0, b.tx, e); b.y = lerp(b.y0, tr - 6 * k, e) - Math.sin(e * Math.PI) * 46 * k; b.R = b.r * (0.55 + e * 0.75); if (a >= 1) { b.fuera = 1; K.burst(b.x, tr, ['#fff', '#dfeaf8', '#b4c8e6'], 14, 1.2); synth.noise(0.16, 0.3, 3000, 500); if (cubierto(t)) { K.hit(b.gorda ? 60 : 30, b.x, tr - 34 * k, '¡A cubierto!'); G.cubiertos++ } else { S.hielo = t + 2.2; S.tocado = t; K.falla(50, b.x, tr - 34 * k); sfx.bad(); K.shake(9) } } }
      S.bolas = S.bolas.filter((b) => !b.fuera)
      for (const p of S.tiros) { const a = (t - p.at) / TV; p.px = lerp(p.x0, p.x, a); p.py = lerp(p.y0, p.y, a) - Math.sin(Math.min(1, a) * Math.PI) * 58 * k; p.R = (15 - 6.5 * a) * k * (p.ros ? 1.9 : 1); for (const b of S.bolas) if (b.R && Math.hypot(b.x - p.px, b.y - p.py) < b.R + p.R + 5 * k) { b.fuera = 1; p.fuera = 1; K.hit(50, b.x, b.y, '¡interceptada!'); K.burst(b.x, b.y, ['#fff', '#cfe0f5', '#f3e2c0'], 16, 1.2); synth.noise(0.12, 0.3, 4000, 600) } if (a >= 1 && !p.fuera) { p.fuera = 1; impacta(p, t) } }
      S.tiros = S.tiros.filter((p) => !p.fuera); S.bolas = S.bolas.filter((b) => !b.fuera)
      if (S.fin && t - S.fin > 3.4) this.done = true
    },
    down(x, y, id, t) {
      if (S.fin) return; if (Math.hypot(x - bt.x, y - bt.y) < bt.r * 1.25) { if (t - S.abajo > 0.95) { S.abajo = t; synth.tone(520, 0.12, 'square', 0.07, 260); synth.noise(0.12, 0.12, 900, 200) } return }
      if (y > tr + 4 || S.carga > 0 || cubierto(t)) return; S.carga = 0.4; const yy = Math.max(hz * 0.5, y), [bx, by] = [cx, cy - 12 * k]; S.ang = clamp(Math.atan2(x - bx, by - yy), -0.95, 0.95); S.retro = 1; const [a, b] = boca(); S.tiros.push({ x0: a, y0: b, x, y: yy, at: t, ros: S.roscon }); S.roscon = false; synth.noise(0.14, 0.34, 900, 90); synth.tone(110, 0.16, 'sine', 0.24, 48); G.tiros++
    },
    draw(t) {
      ctx.drawImage(fondo, 0, 0, W, H); const cub = cubierto(t)
      // tanque
      if (t > S.entra - 0.6 || S.fin) { const e = clamp((t - S.entra + 0.6) / 0.6, 0, 1), y = ty - (1 - e) * 60 * k, sc = TS * (0.6 + 0.4 * e)
        if (!S.fin) { const [px] = pieza(); tanque(ctx, S.tx, y, sc, t, { d: S.dano, tubo: clamp((cx - S.tx) / W, -0.4, 0.4) * -1, carga: S.cargando ? clamp((t - S.cargando) / 0.75, 0, 1) : 0, retro: S.cana, golpe: S.golpe, mood: t < (S.mareo || 0) ? 'mareo' : S.dano > 1 || S.cargando ? 'furia' : 'risa' }); if (e >= 1) { const [a, b] = pieza(); drawDiana(ctx, a, b, 0.95 * k, t) } if (S.grito && t > S.grito[0] && t - S.grito[0] < 1.7) K.bocadillo(S.tx, Math.max(ty - 158 * TS, K.top + 58), S.grito[1], { s: 13 * k, bg: '#ffe9ec' }); void px } else {
          const a = t - S.fin; ctx.globalAlpha = clamp(1.6 - a * 1.2, 0, 1); for (let i = 0; i < 7; i++) { ctx.save(); ctx.translate(S.tx + (i - 3) * (18 + a * 46) * k, ty - 28 * k - Math.sin(Math.min(1, a / 0.8) * Math.PI) * (60 + (i % 3) * 30) * k); ctx.rotate(a * (i - 3) * 1.6); box(ctx, -15 * k, -11 * k, 30 * k, 22 * k, 2, ['#d3a066', '#ecc48e', '#b98449'][i % 3]); ctx.restore() } ctx.globalAlpha = 1
          drawBecario(ctx, S.tx, ty + 4 * k, 1.12 * k, t, a < 0.9 ? 'mareo' : 'llanto', { calzon: a > 0.9 }); if (a > 0.9) K.bocadillo(S.tx, ty - 96 * k, '¡Me rindo! ¡Y encima en festivo!', { s: 14 * k, bg: '#ffe9ec' }) } }
      for (const e of MON) if (e.st || t < S.entra + 40) drawElfo(ctx, e.x, e.y, 0.95 * k, e.up, t, { cinta: e.cinta, mal: e.st === 2, i: e.i })
      for (const e of MON) if (e.st === 1 && e.cinta) K.txt('¡Cinta!', e.x, e.y - 88 * k, 13 * k, '#ffe066', '#5a0416', 4)
      // la tropa y Mario
      tropa.forEach((w, i) => { const x = W * (0.07 + i * 0.148) + (i > 2 ? W * 0.03 : -W * 0.01), hel = S.tocado && t - S.tocado < 1.6; K.tropa(ctx, w, S.fin ? 'arriba' : 'idle', hel ? 'dizzy' : cub ? 'oops' : S.fin ? 'happy' : 'idle', x, tr + (cub ? 74 : 44) * k - (S.fin ? Math.abs(Math.sin(t * 8 + i)) * 12 * k : 0), 0.86 * k) })
      ctx.drawImage(par, 0, 0, W, H)
      if (S.tocado && t - S.tocado < 1.6) { ctx.globalAlpha = 1 - (t - S.tocado) / 1.6; for (let i = 0; i < 9; i++) ell(ctx, W * (i + 0.5) / 9, tr - 4 * k, 27 * k, 13 * k, '#fff'); ctx.globalAlpha = 1 }
      drawCanon(ctx, cx, cy, k, S.ang, S.retro, S.roscon)
      K.tropa(ctx, 'mario', cub ? 'tierra' : S.fin ? 'arriba' : S.retro > 0.3 ? 'grito' : 'jarras', S.fin ? 'happy' : S.retro > 0.3 ? 'shout' : 'angry', W * 0.115, H - 8 * k, 0.88 * k)
      for (const p of S.tiros) drawPolvoron(ctx, p.px, p.py, p.R, (t - p.at) * 11, p.ros)
      for (const b of S.bolas) if (b.R && t > b.at) drawBola(ctx, b.x, b.y, b.R, t)
      // botón ¡al suelo!
      const viene = S.bolas.some((b) => (t - b.at) / b.T > 0.55), z = viene ? 1 + Math.sin(t * 22) * 0.06 : 1; if (!S.fin) { circ(ctx, bt.x, bt.y + 4, bt.r * z, '#6a0f1e'); circ(ctx, bt.x, bt.y + (cub ? 3 : 0), bt.r * z, viene ? '#ff3b52' : '#c2262e'); ctx.lineWidth = 3; ctx.strokeStyle = viene ? '#ffe066' : 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.arc(bt.x, bt.y + (cub ? 3 : 0), bt.r * z - 4, 0, 6.2832); ctx.stroke(); K.txt('¡AL', bt.x, bt.y - 9 * k, 17 * k, '#fff', '#6a0f1e', 4); K.txt('SUELO!', bt.x, bt.y + 9 * k, 17 * k, '#fff', '#6a0f1e', 4) }
      // vida del tanque
      if (t > S.entra && !S.fin) { const w = Math.min(230 * k, W * 0.62), q = S.vida / VIDA; box(ctx, W / 2 - w / 2 - 3, K.top - 3, w + 6, 17, 8, 'rgba(20,10,30,.75)'); if (q > 0.03) box(ctx, W / 2 - w / 2, K.top, w * q, 11, 5, q < 0.25 ? '#ff5a6e' : '#e0a24c'); K.txt('TANQUE «MUY FRÁGIL»', W / 2, K.top + 6, 10.5, '#fff', 'rgba(60,30,10,.8)', 3, 'system-ui') }
      if (t > 0 && t < 3.6) K.pildora('Toca para disparar polvorones', tr - 26 * k, t / 3.6); if (S.next < 9 && t > 5.8 && t < 9.2) K.pildora('¡Si dispara, pulsa «¡Al suelo!»!', tr - 26 * k, (t - 5.8) / 3.4)
    },
  }
}

// ---------- la bandera ----------
export function izada(K) {
  const { ctx, W, H, G } = K, k = clamp(Math.min(H / 600, W / 370), 0.72, 1.25), hy = H * 0.46, px = W * 0.5, y0 = H * 0.08, y1 = H * 0.66, fondo = K.hoja((g) => paintCuartel(g, { W, H, hy, pole: [px, y0, y1] })), S = { p: 0, fin: 0 }
  return {
    id: 'izada', dur: 9, escena: true, manual: true, musica: 'diana', S,
    update(dt, t) { if (t > 0.9) S.p = Math.min(1, S.p + dt * 0.13); if (S.p >= 1 && !S.fin) { S.fin = t; sfx.star(); K.shake(6); for (let i = 0; i < 4; i++) K.burst(W * (0.14 + i * 0.24), H * (0.12 + (i % 2) * 0.1), ['#c60b1e', '#ffc400', '#fff', '#ffe066'], 26, 1.7) } if (S.fin && t - S.fin > 2.6) this.done = true },
    down(x, y, id, t) { if (S.fin) { if (t - S.fin > 0.9) this.done = true; return } if (t < 0.4) return; S.p = Math.min(1, S.p + 0.055); K.puntos(10, px + 40 * k, lerp(y1 - 50 * k, y0, S.p)); synth.tone(392 * 2 ** (S.p * 1), 0.12, 'triangle', 0.1) },
    draw(t) {
      ctx.drawImage(fondo, 0, 0, W, H); const hh = 54 * k, y = lerp(y1 - 78 * k, y0 + 3, 1 - (1 - S.p) ** 1.3); bandera(ctx, px, y, 82 * k, hh, t); line(ctx, px + 3, y + hh, px + 3, y1 - 16, 'rgba(255,255,255,.7)', 1.2)
      TROPA.forEach((w, i) => { const f = i < 6 ? 0 : 1, q = i % 6, x = W * (q < 3 ? 0.07 + q * 0.135 : 0.255 + q * 0.135) + (f ? (q < 3 ? 12 : -12) : 0) * k; K.tropa(ctx, w, S.fin ? 'arriba' : 'saludo', S.fin ? 'happy' : 'idle', x, y1 + (f ? 74 : 14) * k - (S.fin ? Math.abs(Math.sin(t * 7 + i)) * 10 : 0), 0.82 * k) })
      K.tropa(ctx, 'mario', 'saludo', S.fin ? 'happy' : 'idle', W * 0.4, H - 26 * k, 1.12 * k); drawBecario(ctx, W * 0.68, H - 22 * k, 0.9 * k, t, 'llanto', { calzon: true })
      if (!S.fin) { K.cartel('¡Iza la bandera!', 'Toca lo más rápido que puedas', Math.max(0, t), H * 0.3); for (let i = 0; i < 3; i++) { ctx.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(t * 5 - i * 0.7)); K.txt('▲', px - 34 * k, y1 - (30 + i * 22) * k, 20 * k, '#ffe066', '#5a2a1a', 4) } ctx.globalAlpha = 1 } else K.cartel(`¡${G.mule || 'Tinotaki'}!`, 'grita toda la compañía', t - S.fin, H * 0.3)
    },
  }
}

// ---------- el que manda de verdad ----------
export function casa(K) {
  const { ctx, W, H, G } = K, k = clamp(Math.min(H / 600, W / 370), 0.72, 1.3), fy = H * 0.6, fondo = K.hoja((g) => paintCasa(g, W, H, fy)), beat = {}, once = (id, t, a, f) => { if (!beat[id] && t > a) { beat[id] = 1; f() } }
  return {
    id: 'casa', dur: 12, escena: true, musica: 'abeto',
    update(dt, t) { once('p', t, 0.5, () => synth.noise(0.12, 0.2, 700, 200)); once('l', t, 3, () => { synth.tone(700, 0.2, 'sine', 0.09, 1100); synth.tone(900, 0.24, 'sine', 0.09, 1400, 0.24) }); once('s', t, 5, () => { sfx.star(); K.burst(W * 0.52, fy - 40 * k, ['#ff8fa3', '#ffe066', '#fff', '#7cc8f2'], 22, 1.1) }) },
    draw(t) {
      ctx.drawImage(fondo, 0, 0, W, H); const mx = lerp(-60, W * 0.2, clamp(t / 1.6, 0, 1)), anda = t < 1.6, gy = fy + (H - fy) * 0.46
      const des = t > 3, sal = clamp((t - 4.6) / 0.35, 0, 1); K.tropa(ctx, 'paula', 'idle', t > 5 ? 'happy' : 'idle', W * 0.8, fy + (H - fy) * 0.28, 1.12 * k)
      drawLeo(ctx, W * 0.54, gy, 1.12 * k, des ? (t > 4.6 ? 'happy' : 'calm') : 'sleep', sal)
      K.tropa(ctx, 'mario', anda ? 'r' + (Math.floor(t * 8) % 2) : t > 3.5 ? 'saludo' : 'firmes', t > 5 ? 'happy' : t > 3 && t < 3.7 ? 'oops' : 'idle', mx, gy + 16 * k, 1.24 * k)
      if (t > 1.7 && t < 3) K.bocadillo(mx + 10 * k, gy - 100 * k, 'Shhh… que duerme el jefe', { s: 14 * k }); if (t > 3.6 && t < 7) K.bocadillo(mx + 14 * k, gy - 100 * k, '¡Sin novedad, mi general!', { s: 14.5 * k }); if (t > 7.2 && t < 10.4) K.bocadillo(W * 0.54, gy - 126 * k, `¡${G.mule || 'Tinotaki'}!`, { s: 19 * k, bg: '#ffe066' }); if (t > 8.2 && t < 11.6) K.bocadillo(W * 0.8, fy - 78 * k, 'Mario… ¿su primera palabra es ESA?', { s: 13.5 * k, bg: '#ffe9ec' })
      if (!des) K.txt('z z z', W * 0.54, gy - 130 * k - Math.sin(t * 2) * 4, 17 * k, '#fff', '#3a6a80', 4); K.cartel('El único que manda más que el capitán', 'Leo, general de la casa', t - 4.8, Math.max(H * 0.17, K.top + 14))
    },
  }
}
