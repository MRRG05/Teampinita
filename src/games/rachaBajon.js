// Última parte de «Que no se rompa la racha»: la batalla contra El Bajón. Miguel y Claudia llevan una manta entre los dos y se mueven arrastrando el dedo.
// Los vídeos en llamas rebotan en la manta: hay que romper las excusas que lo tapan y darle a él. Los bostezos que tira se esquivan y los regalos se cogen.
// Vencido, llueve dopamina y se recoge con la misma manta hasta que dan las doce.
import { rr, FONT, TIERS, drawBajon } from './rachaArt'
import { BAJON, EXCUSITAS } from './rachaDatos'
import { sfx, synth } from './sfx'

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), TAU = 6.2832, any = (l) => l[Math.floor(Math.random() * l.length)]
export const HP = 90
const GOLPE = 9, BUENOS = ['🎬', '😂', '❤️', '🔥', '🍍']

// fin: el segundo en el que dan las doce
export function makeBajon(j, { rng, fin, alKO }) {
  const { ctx, W, H, K, G, duo, gana, float, burst, txt, bocadillo, caja, sheet } = j
  const my = H - 92 * K, gy = my + 38 * K, E = 1.02 * K, ANCHO = Math.min(124 * K, W * 0.36), R = 13 * K, BY = 74 * K, BR = 50 * K, fila = 27 * K, y0 = BY + 78 * K
  const M = { x: W / 2, meta: W / 2, w: ANCHO, sueno: 0, ancha: 0, bota: -9999, dir: 0 }
  let bolas = [], ladrillos = [], caen = [], sig = 0, tanda = 0, nBolas = 0, lluvia = 0, combo = 0
  const bajo = () => W / 2 + Math.sin((G.now - (G.bajon?.at || 0)) / 1000 * 0.75) * W * 0.25
  const vel = () => clamp(395 + nBolas * 5, 395, 540) * K

  const pared = (n) => { const ex = rng.shuffle(EXCUSITAS), w = (W - 16 * K) / 3; for (let i = 0; i < n; i++) ladrillos.push({ x: 8 * K + (i % 3) * w + 2, y: y0 + Math.floor(i / 3) * (fila + 5 * K), w: w - 4, h: fila, t: ex[i % ex.length], at: G.now + i * 60 }) }
  const saca = (ms = 700) => bolas.push({ x: M.x, y: my - R, vx: 0, vy: 0, sale: G.now + ms })
  function entra(directo) {
    G.bajon = { hp: HP, at: G.now, hit: -9999, say: { t: BAJON.hola, until: G.now + 3000 }, ko: 0, soplo: 0, negro: 0 }; G.hp = 100
    Object.assign(M, { x: W / 2, meta: W / 2, w: ANCHO, sueno: 0, ancha: 0 }); bolas = []; ladrillos = []; caen = []; tanda = 0; nBolas = 0; combo = 0; sig = G.now + 5200
    if (directo) return vence(true)
    pared(3); saca(1300)
  }
  function vence(directo) {
    const B = G.bajon; B.hp = 0; B.ko = G.now; ladrillos.forEach((l) => burst(l.x + l.w / 2, l.y, ['#b9a4e8', '#fff'], 5)); ladrillos = []; caen = []; bolas = []; combo = 0; lluvia = G.now + 1700; M.sueno = 0; M.ancha = 0; B.say = { t: BAJON.ko, until: G.now + 2600 }
    if (!directo) { const p = 600 + Math.round(Math.max(0, fin - G.now / 1000) * 20); G.score += p; float(W / 2, H * 0.42, `+${p} ¡BAJÓN DERROTADO!`, '#7dffb0', 23) }
    sfx.level(); sfx.boom(); G.shake = 20; G.flash = 1; alKO()
  }
  function golpe(b) {
    const B = G.bajon; if (G.now - B.hit < 260) return; B.hp -= GOLPE; B.hit = G.now; combo++; G.shake = 9; G.pop = 1; burst(b.x, b.y, ['#b9a4e8', '#fff', '#ffe066'], 18, 1.3); synth.tone(200, 0.25, 'sawtooth', 0.09, 90); sfx.boom(); gana(110, B.x + 40 * K, BY + 40 * K, '¡Toma!')
    if (B.hp <= 0) return vence()
    if (Math.random() < 0.7) B.say = { t: any(BAJON.dolor), until: G.now + 1200 }
    const toca = B.hp <= HP * 0.36 ? 2 : B.hp <= HP * 0.7 ? 1 : 0; if (tanda < toca) { tanda = toca; ladrillos = []; pared(6); B.say = { t: toca === 2 ? '¡Tengo más excusas!' : '¿Y si lo dejamos…?', until: G.now + 1700 }; synth.tone(400, 0.6, 'sawtooth', 0.07, 90) }
  }
  function cae(x, y, k) { caen.push({ x, y, k, vx: k === 'z' ? clamp((M.x - x) * 0.32, -70 * K, 70 * K) : 0, vy: (k === 'z' ? 165 : 130) * K, at: G.now }) }

  function mueve(dx) { M.meta = clamp(M.meta + dx, M.w / 2 + 6 * K, W - M.w / 2 - 6 * K) }
  function rompe() { G.rotas++; G.hp = 60; G.score = Math.max(0, G.score - 250); G.shake = 18; float(W / 2, H * 0.5, '¡SE HA APAGADO! −250', '#ff6a7c', 23); synth.tone(300, 0.9, 'sawtooth', 0.1, 60) }
  function update(dt) {
    const now = G.now, B = G.bajon; B.x = B.ko ? B.x ?? bajo() : bajo()
    const w = ANCHO * (now < M.ancha ? 1.45 : 1) * (now < M.sueno ? 0.72 : 1); M.w += (w - M.w) * Math.min(1, dt * 9); mueve(0); const ax = M.x; M.x += (M.meta - M.x) * Math.min(1, dt * (now < M.sueno ? 5 : 24)); M.dir = (M.x - ax) / Math.max(dt, 0.001)
    // las bolas
    for (const b of [...bolas]) {
      if (b.sale) { b.x = M.x; b.y = my - R - 2; if (now > b.sale) { b.sale = 0; const a = (Math.random() - 0.5) * 0.7; b.vx = Math.sin(a) * vel(); b.vy = -Math.cos(a) * vel(); sfx.flip() } continue }
      const pasos = Math.ceil((vel() * dt) / (R * 0.7)); for (let i = 0; i < pasos; i++) {
        const q = dt / pasos; b.x += b.vx * q; b.y += b.vy * q
        if (b.x < R) { b.x = R; b.vx = Math.abs(b.vx) } if (b.x > W - R) { b.x = W - R; b.vx = -Math.abs(b.vx) } if (b.y < R) { b.y = R; b.vy = Math.abs(b.vy) }
        const l = ladrillos.find((l) => now > l.at && b.x > l.x - R && b.x < l.x + l.w + R && b.y > l.y - R && b.y < l.y + l.h + R)
        if (l) { const dx = Math.min(b.x - l.x + R, l.x + l.w + R - b.x), dy = Math.min(b.y - l.y + R, l.y + l.h + R - b.y); if (dx < dy) b.vx = Math.abs(b.vx) * (b.x < l.x + l.w / 2 ? -1 : 1); else b.vy = Math.abs(b.vy) * (b.y < l.y + l.h / 2 ? -1 : 1); ladrillos.splice(ladrillos.indexOf(l), 1); G.excusas++; gana(40, l.x + l.w / 2, l.y); burst(l.x + l.w / 2, l.y + l.h / 2, ['#b9a4e8', '#fff', '#6d6296'], 12); sfx.good(); const r = rng.next(); if (r < 0.26 && bolas.length < 3) cae(l.x + l.w / 2, l.y, 'video'); else if (r < 0.5) cae(l.x + l.w / 2, l.y, 'pila') }
        const dx = b.x - B.x, dy = (b.y - BY) * 1.1, d = Math.hypot(dx, dy); if (d < BR + R) { const n = Math.hypot(b.vx, b.vy); b.vx = (dx / d) * n * 0.75; b.vy = Math.abs((dy / d) * n) + n * 0.35; const m = n / Math.hypot(b.vx, b.vy); b.vx *= m; b.vy *= m; golpe(b); if (B.ko) return }
        if (b.vy > 0 && b.y > my - R && b.y < my + 20 * K && Math.abs(b.x - M.x) < M.w / 2 + 26 * K) { const r = clamp((b.x - M.x) / (M.w / 2), -1.15, 1.15), a = r * 0.86 + clamp(M.dir / (900 * K), -0.2, 0.2); nBolas++; b.y = my - R; b.vx = Math.sin(a) * vel(); b.vy = -Math.cos(a) * vel(); M.bota = now; synth.tone(320, 0.12, 'triangle', 0.12, 620); burst(b.x, my, ['#ffe066', '#ff8f1f'], 5, 0.7); G.pop = 0.4 }
      }
      if (Math.abs(b.vy) < vel() * 0.22) b.vy = vel() * 0.3 * Math.sign(b.vy || 1)
      if (b.y > H + R) {
        bolas.splice(bolas.indexOf(b), 1)
        if (!bolas.length) { combo = 0; G.streak = 0; G.hp -= 25; G.perdidas++; G.score = Math.max(0, G.score - 50); G.shake = 9; float(M.x, my - 70 * K, '¡Se ha caído! −50', '#ff8a98', 19); sfx.bad(); if (G.hp <= 0) rompe(); saca(900) }
      }
    }
    // bostezos y regalos
    if (!B.ko && now > sig && now / 1000 < fin - 2) { sig = now + (B.hp > 60 ? 3900 : B.hp > 30 ? 3100 : 2500) * (0.85 + rng.next() * 0.3); B.soplo = now + 500; cae(B.x, BY + 40 * K, 'z'); synth.tone(240, 0.5, 'triangle', 0.07, 110) }
    if (B.ko && now > lluvia && now / 1000 < fin - 1.6) { lluvia = now + 330; const k = rng.next() < 0.2 ? 'pub' : any(BUENOS); caen.push({ x: (0.07 + rng.next() * 0.86) * W, y: -20, k, vx: 0, vy: (215 + rng.next() * 95) * K, at: now }) }
    for (const c of [...caen]) {
      c.y += c.vy * dt; c.x += c.vx * dt
      if (c.y > my - 14 * K && c.y < my + 24 * K && Math.abs(c.x - M.x) < M.w / 2 + 20 * K) {
        caen.splice(caen.indexOf(c), 1); M.bota = now
        if (c.k === 'z') { M.sueno = now + 2400; G.streak = 0; G.hp -= 12; G.score = Math.max(0, G.score - 30); float(M.x, my - 78 * K, '¡Qué sueño! −30', '#c9b6ff', 19); synth.tone(330, 0.6, 'triangle', 0.1, 130); if (G.hp <= 0) rompe() }
        else if (c.k === 'pila') { M.ancha = now + 9000; gana(40, M.x, my - 60 * K, '¡Manta grande!'); sfx.star() }
        else if (c.k === 'video') { bolas.push({ x: M.x, y: my - R - 2, vx: 0, vy: 0, sale: now + 60 }); gana(40, M.x, my - 60 * K, '¡Otro vídeo!'); sfx.star() }
        else if (c.k === 'pub') { G.streak = 0; G.mal++; G.score = Math.max(0, G.score - 50); G.shake = 6; float(c.x, my - 50 * K, '¡Publicidad! −50', '#ff8a98', 17); sfx.bad() }
        else { G.videos++; combo++; gana(32, c.x, my - 46 * K); G.pop = 0.5; synth.tone(560 + Math.min(14, combo) * 40, 0.09, 'triangle', 0.09); burst(c.x, my - 6 * K, ['#ffe066', '#ff5a6e', '#7dffb0'], 6, 0.8) }
      } else if (c.y > H + 30) caen.splice(caen.indexOf(c), 1)
    }
    if (G.hp < 100) G.hp = Math.min(100, G.hp + dt * 1.2)
  }

  function manta(t) {
    const now = G.now, x0 = M.x - M.w / 2, x1 = M.x + M.w / 2, q = clamp(1 - (now - M.bota) / 320, 0, 1), hunde = (9 + Math.sin(q * 9) * q * 16) * K, g = 11 * K
    const forma = () => { ctx.beginPath(); ctx.moveTo(x0, my - 2 * K); ctx.quadraticCurveTo(M.x, my + hunde * 1.7, x1, my - 2 * K); ctx.lineTo(x1, my + g); ctx.quadraticCurveTo(M.x, my + g + hunde * 1.9, x0, my + g); ctx.closePath() }
    ctx.lineJoin = 'round'; forma(); ctx.lineWidth = 5 * K; ctx.strokeStyle = '#3a1020'; ctx.stroke(); ctx.fillStyle = now < M.sueno ? '#7a6fb0' : now < M.ancha ? '#ff9a2e' : '#e0405a'; ctx.fill(); ctx.save(); ctx.clip(); ctx.fillStyle = 'rgba(255,240,210,.85)'; for (let i = 0; i < 7; i++) { const x = x0 + ((i + 0.5) / 7) * M.w; ctx.fillRect(x - 3.5 * K, my - 8 * K, 7 * K, 44 * K) } ctx.restore()
  }
  function draw(t) {
    const now = G.now, B = G.bajon; ctx.drawImage(sheet('azotea', gy - 8 * K), 0, 0, W, H)
    ctx.fillStyle = '#dfe8ff'; for (let i = 0; i < 22; i++) { const y = (i * 83 + t * (24 + (i % 5) * 11)) % (gy + 20), x = (i * 57.7 + Math.sin(t * 0.9 + i) * 16 + W) % W; ctx.beginPath(); ctx.arc(x, y, 1.6 + (i % 3) * 0.6, 0, TAU); ctx.fill() }
    // reloj y llama
    const s = Math.max(0, fin - t), hp = G.hp / 100, bw = 74 * K, bx = W - bw - 9 * K; txt(`23:59:${String(clamp(59 - Math.ceil(s), 0, 59)).padStart(2, '0')}`, 46 * K, 17 * K, 18 * K, s < 11 && Math.sin(t * 12) > 0 ? '#ff5a6e' : '#ffe9b0', 'rgba(20,10,40,.9)', 5)
    if (!B.ko) { ctx.fillStyle = 'rgba(16,10,36,.8)'; rr(ctx, bx - 3, 7 * K, bw + 6, 15 * K + 6, 10); ctx.fill(); ctx.fillStyle = hp < 0.4 ? '#ff4d5e' : '#ff9a2e'; rr(ctx, bx, 7 * K + 3, Math.max(12 * K, bw * hp), 15 * K, 8 * K); ctx.fill(); caja('🔥', bx - 2 * K, 7 * K + 10 * K, 19 * K, 1) }
    // El Bajón, su vida y las excusas
    const ko = B.ko ? (now - B.ko) / 1000 : 0, BX = B.x ?? W / 2
    if (!B.ko || ko < 3.2) drawBajon(ctx, BX + (ko > 1.6 ? (ko - 1.6) ** 2 * W * 0.5 : 0), BY + 6 * K - (ko > 1.6 ? (ko - 1.6) ** 2 * 90 : 0), K * 0.86, t, { mood: B.ko ? 'ko' : now - B.hit < 420 ? 'dolor' : 'ok', soplo: now < B.soplo ? 1 : 0 })
    if (!B.ko) { const w = 116 * K, y = BY + 54 * K; ctx.fillStyle = 'rgba(16,10,36,.85)'; rr(ctx, BX - w / 2 - 3, y - 3, w + 6, 13 * K + 6, 10); ctx.fill(); ctx.fillStyle = B.hp < 34 ? '#ff9d2e' : '#a98bff'; rr(ctx, BX - w / 2, y, Math.max(10, (w * B.hp) / HP), 13 * K, 7); ctx.fill(); ctx.font = `900 ${10.5 * K}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff'; ctx.fillText('EL BAJÓN', BX, y + 7 * K) }
    for (const l of ladrillos) { const a = clamp((now - l.at) / 220, 0, 1); if (a <= 0) continue; const y = l.y - (1 - a) * 30 * K + Math.sin(t * 2 + l.x) * 1.5; ctx.globalAlpha = a; ctx.fillStyle = '#2f2850'; rr(ctx, l.x, y, l.w, l.h + 3, 9 * K); ctx.fill(); ctx.fillStyle = '#8a7cc4'; rr(ctx, l.x + 1.5, y + 1.5, l.w - 3, l.h - 2, 8 * K); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.18)'; rr(ctx, l.x + 4, y + 3, l.w - 8, l.h * 0.36, 6 * K); ctx.fill(); ctx.font = `800 ${12.5 * K}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff'; ctx.fillText(l.t, l.x + l.w / 2, y + l.h / 2, l.w - 10) } ctx.globalAlpha = 1
    // lo que cae
    for (const c of caen) {
      if (c.k === 'z') { ctx.fillStyle = 'rgba(150,130,230,.45)'; ctx.beginPath(); ctx.arc(c.x, c.y, 21 * K, 0, TAU); ctx.fill(); caja('🥱', c.x, c.y, 25 * K, 1); txt('Z', c.x + 17 * K, c.y - 17 * K, 15 * K, '#cfe0ff', 'rgba(20,20,60,.9)', 4) }
      else if (c.k === 'pub') { ctx.fillStyle = '#d61f3a'; rr(ctx, c.x - 22 * K, c.y - 13 * K, 44 * K, 26 * K, 7 * K); ctx.fill(); ctx.strokeStyle = '#ffe600'; ctx.lineWidth = 2.5 * K; ctx.stroke(); ctx.font = `900 ${15 * K}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#ffe600'; ctx.fillText('PUBLI', c.x, c.y + 1, 38 * K) }
      else { const gr = c.k === 'pila' || c.k === 'video'; if (gr) { ctx.fillStyle = `rgba(125,255,176,${0.4 + Math.sin(t * 9) * 0.12})`; ctx.beginPath(); ctx.arc(c.x, c.y, 21 * K, 0, TAU); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2 * K; ctx.stroke() } caja(c.k === 'pila' ? '🔋' : c.k === 'video' ? '🎬' : c.k, c.x, c.y, (gr ? 23 : 29) * K, 1) }
    }
    // Miguel y Claudia con la manta
    const anda = Math.abs(M.dir) > 40 * K, paso = anda && Math.floor(M.x / (17 * K)) % 2 ? 'manta2' : 'manta', cara = now < M.sueno ? 'oops' : B.ko || now - M.bota < 500 ? 'happy' : 'idle', brinca = B.ko ? Math.abs(Math.sin(t * 8)) * 5 * K : 0, sep = M.w / 2 + 32 * E
    for (const [k, s] of [['miguel', -1], ['claudia', 1]]) { const x = M.x + s * sep; ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(x, gy, 18 * E, 4.6 * E, 0, 0, TAU); ctx.fill(); duo(ctx, k, paso, cara, x, gy - brinca, E, { flip: s > 0 }) }
    manta(t)
    // los vídeos en llamas
    for (const b of bolas) {
      const n = Math.hypot(b.vx, b.vy) || 1; if (!b.sale) for (let i = 5; i > 0; i--) { ctx.fillStyle = `rgba(${TIERS[i > 3 ? 1 : 0][3]},${0.5 - i * 0.08})`; ctx.beginPath(); ctx.arc(b.x - (b.vx / n) * i * 9 * K, b.y - (b.vy / n) * i * 9 * K, (13 - i * 1.7) * K, 0, TAU); ctx.fill() }
      ctx.fillStyle = '#ff7a1f'; ctx.beginPath(); ctx.arc(b.x, b.y, R + 3 * K, 0, TAU); ctx.fill(); ctx.fillStyle = '#ffe066'; ctx.beginPath(); ctx.arc(b.x, b.y, R, 0, TAU); ctx.fill(); ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(t * 5); ctx.fillStyle = '#d81b4a'; ctx.beginPath(); ctx.moveTo(-4 * K, -7 * K); ctx.lineTo(8 * K, 0); ctx.lineTo(-4 * K, 7 * K); ctx.fill(); ctx.restore()
    }
    if (B.say && now < B.say.until) bocadillo(BX, BY + 74 * K, B.say.t, { s: 14 * K, up: true, bg: '#e6dcff', a: (B.say.until - now) / 200 })
    if (nBolas < 1 && !B.ko && now - B.at < 6000) { const a = Math.sin(t * 3); caja('👆', W / 2 + a * W * 0.2, H - 22 * K, 34 * K, 1); txt('Arrastra para mover la manta', W / 2, my - 70 * K, 19 * K, '#fff', '#3a1246', 6) }
    if (B.ko && ko > 1.2 && ko < 4) txt('¡Recoge la dopamina!', W / 2, H * 0.36, 25 * K, '#ffe066', '#7a1a1f', 7)
  }
  return { entra, update, draw, mueve, M, bolas: () => bolas, caen: () => caen, my }
}
