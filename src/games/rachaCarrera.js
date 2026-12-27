// Tercera parte de «Que no se rompa la racha»: el año entero corriendo. Claudia y Miguel se relevan con la llama en la mano.
// Un toque salta, otro en el aire salta más. Se cogen vídeos para que la llama no se apague y se esquivan la batería, el wifi, los charcos y los cubos.
// El modo avión vuela alto: solo da a quien salta. Al pasar por los 100, 200, 300 y 365 días hay un arco.
import { rr, FONT, TIERS, drawLlama, drawPlaga } from './rachaArt'
import { ANTORCHA } from './rachaGente'
import { diaDe } from './rachaDatos'
import { sfx, synth } from './sfx'

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), TAU = 6.2832
const HITOS = [100, 200, 300, 365], RELEVOS = [0.35, 0.68] // en qué momento de la carrera se pasan la llama
const DESDE = 60 // el día por el que empieza
const SUELO = { navidad: ['#f4f9ff', '#b9cdf0', '#8ea8dc'], primavera: ['#f0d3a4', '#d3a56c', '#a8764a'], feria: ['#f6cd80', '#d99a50', '#9c5a3e'], verano: ['#ffeec0', '#f2cd86', '#cf9a5c'], otono: ['#c87c48', '#94503a', '#5e2f3c'] }
const ADORNO = { navidad: ['🎄', '⛄', '🎄'], primavera: ['🌳', '🌷', '🌳'], feria: ['🏮', '🎪', '🏮'], verano: ['🌴', '⛱️', '🌴'], otono: ['🌳', '🍄', '🌳'] } // nada que se confunda con algo que coger
const VIDEO = [['😂', '#ff5a8a', '#7a2be0'], ['🐶', '#23c7b7', '#1b5fd0'], ['🕺', '#ffb52e', '#e0405a'], ['🐱', '#8f6bff', '#e05ab0']]

// j: lo que presta el juego. T: lo que dura, en segundos; ini: en qué segundo del juego empieza
export function makeCarrera(j, { rng, T, ini, N }) {
  const { ctx, W, H, K, dpr, G, duo, gana, float, burst, txt, bocadillo, sheet } = j
  const gy = Math.round(H * 0.79), E = clamp(H / 455, 0.95, 1.3) * K, PX = W * 0.25, V0 = 205 * K, V1 = 305 * K, SALTO = 585 * K, GRAV = 1650 * K
  const recorrido = (s) => V0 * s + ((V1 - V0) * s * s) / (2 * T)
  const P = { y: 0, vy: 0, saltos: 0, aire: false, golpe: 0, inmune: 0, quien: 'claudia', apagada: 0 }
  let L = [], seguidos = 0, sello = {}, tocado = false
  const emoji = (e, s) => { const id = e + Math.round(s); if (!sello[id]) { const c = document.createElement('canvas'), q = Math.ceil(s * 1.35); c.width = c.height = Math.ceil(q * dpr); const g = c.getContext('2d'); g.scale(dpr, dpr); g.font = `${s}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText(e, q / 2, q / 2 + s * 0.05); sello[id] = { c, q } } return sello[id] }
  const pega = (e, x, y, s) => { const { c, q } = emoji(e, s); ctx.drawImage(c, x - q / 2, y - q / 2, q, q) }
  const tarjeta = (i) => { const id = 'v' + i; if (!sello[id]) { const w = 30 * K, h = 38 * K, c = document.createElement('canvas'); c.width = Math.ceil((w + 6) * dpr); c.height = Math.ceil((h + 6) * dpr); const g = c.getContext('2d'), [e, a, b] = VIDEO[i]; g.scale(dpr, dpr); g.translate(3, 3); const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, a); q.addColorStop(1, b); g.fillStyle = q; rr(g, 0, 0, w, h, 7 * K); g.fill(); g.lineWidth = 2.4 * K; g.strokeStyle = '#fff'; g.stroke(); g.fillStyle = '#fff'; g.font = `${19 * K}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(e, w / 2, h / 2 + 1); sello[id] = { c, w: w + 6, h: h + 6 } } return sello[id] }

  function entra() {
    L = []; seguidos = 0; tocado = false; Object.assign(P, { y: 0, vy: 0, saltos: 0, aire: false, golpe: 0, inmune: 0, quien: 'claudia', apagada: 0 }); G.hp = 85
    const pon = (s, o) => L.push({ d: recorrido(s), ...o }), video = (s, y) => pon(s, { t: 'v', y: y * K, i: Math.floor(rng.next() * 4) })
    RELEVOS.forEach((q, i) => pon(T * q, { t: 'relevo', k: i % 2 ? 'claudia' : 'miguel' }))
    HITOS.forEach((h) => { if (h < N) pon((T * (h - DESDE)) / (N - 1 - DESDE), { t: 'arco', h }) })
    const bajo = () => rng.pick(['bat', 'wifi', 'cubo'])
    // tramos sueltos, cada vez más difíciles; alrededor de un relevo, el camino queda libre
    let s = 2.2, ant = ''
    while (s < T - 2.6) {
      const r = RELEVOS.find((q) => s > T * q - 2.6 && s < T * q + 1.1); if (r) { s = T * r + 1.2; continue }
      const dif = s / T, op = ['salto', 'fila', 'salto', ...(dif > 0.1 ? ['charco', 'avion'] : []), ...(dif > 0.22 ? ['alto', 'dos', 'avion'] : []), ...(dif > 0.45 ? ['dos', 'mixto', 'mixto'] : [])].filter((x) => x !== ant), t = (ant = rng.pick(op)), hueco = 1.25 - dif * 0.4
      if (t === 'salto') { pon(s + 0.3, { t: 'x', k: bajo() }); for (const [a, y] of [[0.12, 105], [0.3, 128], [0.48, 105]]) video(s + a, y); s += 0.5 }
      if (t === 'fila') { for (let i = 0; i < 4; i++) video(s + i * 0.2, 42); s += 0.6 }
      if (t === 'charco') { pon(s + 0.32, { t: 'charco' }); video(s + 0.32, 132); s += 0.62 }
      if (t === 'avion') { pon(s + 0.35, { t: 'avion' }); for (let i = 0; i < 3; i++) video(s + 0.12 + i * 0.22, 40); s += 0.7 }
      if (t === 'alto') { for (let i = 0; i < 3; i++) video(s + 0.2 + i * 0.17, 196); pon(s + 0.36, { t: 'x', k: bajo() }); s += 0.75 }
      if (t === 'dos') { pon(s + 0.2, { t: 'x', k: bajo() }); video(s + 0.2, 128); pon(s + 1.12, { t: 'x', k: bajo() }); video(s + 1.12, 128); s += 1.3 }
      if (t === 'mixto') { pon(s + 0.2, { t: 'x', k: bajo() }); video(s + 0.2, 125); pon(s + 1.25, { t: 'avion' }); video(s + 1.15, 40); video(s + 1.35, 40); s += 1.45 }
      s += hueco
    }
  }
  const seg = () => clamp(G.now / 1000 - ini, 0, T), aY = () => gy - P.y
  function salta() {
    tocado = true; if (P.saltos >= 2) return
    P.vy = SALTO * (P.saltos ? 0.88 : 1); P.aire = true; P.saltos++; synth.tone(P.saltos > 1 ? 520 : 380, 0.14, 'triangle', 0.09, P.saltos > 1 ? 860 : 640); burst(PX - 8 * K, aY(), ['rgba(255,255,255,.8)'], 5, 0.5)
  }
  const suelta = () => { if (P.vy > SALTO * 0.45) P.vy = SALTO * 0.45 }

  function golpea(o, txtG) {
    o.fuera = true; P.golpe = G.now + 420; P.inmune = G.now + 1100; G.hp -= 26; G.streak = 0; seguidos = 0; G.score = Math.max(0, G.score - 40); G.choques++; G.shake = 11; sfx.splash()
    float(PX + 20 * K, aY() - 130 * K, `${txtG} −40`, '#ff8a98', 18); burst(PX + 14 * K, aY() - 40 * K, ['#8a90a8', '#4ab4ff', '#fff'], 14)
    if (G.hp <= 0) { G.rotas++; G.hp = 60; P.apagada = G.now + 1500; P.inmune = G.now + 2600; G.score = Math.max(0, G.score - 250); G.shake = 18; float(W / 2, gy - 215 * K, '¡SE HA APAGADO! −250', '#ff6a7c', 23); sfx.boom(); synth.tone(300, 0.9, 'sawtooth', 0.1, 60) }
  }
  function update(dt) {
    const now = G.now, s = seg(), D = recorrido(s)
    G.shown = Math.max(G.shown, Math.min(N - 1, DESDE + ((N - 1 - DESDE) * s) / T)); j.escena(diaDe(Math.floor(G.shown), N).esc)
    if (P.aire) { P.y += P.vy * dt; P.vy -= GRAV * dt; if (P.y <= 0) { P.y = 0; P.aire = false; P.saltos = 0; P.vy = 0; burst(PX, gy, ['rgba(255,255,255,.7)'], 4, 0.4) } }
    if (P.apagada && now > P.apagada) { P.apagada = 0; G.pop = 1.5; sfx.star(); float(PX + 30 * K, aY() - 140 * K, '¡Encendida otra vez!', '#7dffb0', 17) }
    if (!P.apagada) { G.hp -= dt * 3; if (G.hp < 8) G.hp = 8 }
    for (const o of L) {
      if (o.fuera) continue; const x = PX + o.d - D; if (x < -80 * K) { o.fuera = true; if (o.t === 'v') seguidos = 0; continue } if (x > PX + 90 * K) continue
      if (o.t === 'v') { if (Math.hypot(x - PX, o.y - P.y - 46 * K) < 47 * K) { o.fuera = true; G.videos++; seguidos++; G.hp = Math.min(100, G.hp + 7); G.pop = 0.5; synth.tone(620 + Math.min(12, seguidos) * 45, 0.09, 'triangle', 0.09); burst(x, gy - o.y, ['#ffe066', '#ff8f1f', '#fff'], 6, 0.8); gana(26, PX - 14 * K, aY() - 122 * E); if (seguidos % 12 === 0) { G.score += 150; float(W / 2, gy - 200 * K, `¡${seguidos} vídeos seguidos! +150`, '#7dffb0', 21); sfx.level() } } }
      else if (o.t === 'relevo') { if (x < PX + 26 * K) { o.fuera = true; P.quien = o.k; G.score += 150; G.hp = Math.min(100, G.hp + 25); G.pop = 1.4; float(W / 2, gy - 205 * K, `¡RELEVO! Corre ${o.k === 'miguel' ? 'Miguel' : 'Claudia'} +150`, '#7dffb0', 23); burst(PX + 20 * K, gy - 80 * K, ['#ffe066', '#ff5a6e', '#7dffb0', '#fff'], 26, 1.6); sfx.star() } }
      else if (o.t === 'arco') { if (x < PX) { o.fuera2 = true; if (!o.dado) { o.dado = true; G.score += 100; G.pop = 1.6; float(W / 2, gy - 235 * K, o.h === 365 ? '¡UN AÑO DE RACHA! +100' : `¡${o.h} días! +100`, '#ffcf3f', 25); burst(PX, gy - 90 * K, ['#ffe066', '#ff5a6e', '#7dffb0', '#7fd3ff', '#fff'], 34, 2); sfx.level() } } }
      else if (now > P.inmune) {
        if (o.t === 'x' && Math.abs(x - PX) < 27 * K && P.y < 34 * K) golpea(o, { bat: '¡Sin batería!', wifi: '¡Sin wifi!', cubo: '¡Al agua!' }[o.k])
        else if (o.t === 'charco' && Math.abs(x - PX) < 38 * K && P.y < 6 * K) golpea(o, '¡Charco!')
        else if (o.t === 'avion' && Math.abs(x - PX) < 27 * K && P.y > 42 * K && P.y < 205 * K) golpea(o, '¡Modo avión!')
      }
    }
  }

  function draw(t) {
    const now = G.now, s = seg(), D = recorrido(s), esc = SUELO[G.esc] ? G.esc : 'navidad'
    // fondo: el escenario y su reflejo, uno detrás de otro, para que no se vea la junta
    const fondo = (k) => { const im = sheet(k, gy - 14 * K), q = D * 0.22, n = Math.floor(q / W); for (const i of [n, n + 1]) { const x = Math.round((i * W - q) * dpr) / dpr; ctx.save(); if (i % 2) { ctx.translate(x + W, 0); ctx.scale(-1, 1) } else ctx.translate(x, 0); ctx.drawImage(im, 0, 0, W, H); ctx.restore() } }
    const ea = clamp((now - G.escAt) / 900, 0, 1); if (G.escAnt && ea < 1) { fondo(G.escAnt); ctx.globalAlpha = ea; fondo(G.esc); ctx.globalAlpha = 1 } else fondo(G.esc)
    const [c0, c1, c2] = SUELO[esc], paso = 210 * K, n0 = Math.floor((D * 0.8 - PX) / paso) - 1
    for (let i = n0; i < n0 + Math.ceil(W / paso) + 3; i++) { const e = ADORNO[esc][((i % 3) + 3) % 3], x = i * paso - D * 0.8 + PX; pega(e, x, gy - 30 * K, 46 * K) }
    ctx.fillStyle = c1; ctx.fillRect(-20, gy - 10 * K, W + 40, H - gy + 40); ctx.fillStyle = c0; ctx.fillRect(-20, gy - 10 * K, W + 40, 7 * K); ctx.fillStyle = c2; ctx.fillRect(-20, gy + 30 * K, W + 40, H)
    ctx.fillStyle = c2; const lp = 96 * K; for (let i = 0, x = -(D % lp) - lp; x < W + lp; i++, x += lp) { ctx.beginPath(); ctx.ellipse(x, gy + 11 * K, 24 * K, 3.4 * K, 0, 0, TAU); ctx.fill() } ctx.fillStyle = c1; for (let x = -((D * 1.25) % lp) - lp; x < W + lp; x += lp) { ctx.beginPath(); ctx.ellipse(x, gy + 54 * K, 30 * K, 4.5 * K, 0, 0, TAU); ctx.fill() }

    for (const o of L) if (o.t === 'arco') { const x = PX + o.d - D; if (x < -120 * K || x > W + 120 * K) continue; const w = 58 * K, h = 150 * K; ctx.lineCap = 'butt'; for (const [c, q] of [['#7a1a3a', 17], ['#ff5a6e', 12]]) { ctx.strokeStyle = c; ctx.lineWidth = q * K; ctx.beginPath(); ctx.moveTo(x - w, gy); ctx.lineTo(x - w, gy - h + w); ctx.arc(x, gy - h + w, w, Math.PI, 0); ctx.lineTo(x + w, gy); ctx.stroke() } ctx.fillStyle = '#ffd45a'; rr(ctx, x - 50 * K, gy - h - 16 * K, 100 * K, 36 * K, 10 * K); ctx.fill(); ctx.strokeStyle = '#7a1a3a'; ctx.lineWidth = 3 * K; ctx.stroke(); txt(o.h === 365 ? '¡1 AÑO!' : `${o.h} DÍAS`, x, gy - h + 3 * K, 21 * K, '#fff', '#7a1a3a', 5) }
    for (const o of L) {
      if (o.t === 'arco' || (o.fuera && o.t !== 'relevo')) continue; const x = PX + o.d - D; if (x < -60 * K || x > W + 60 * K) continue
      if (o.t === 'v') { const q = tarjeta(o.i), y = gy - o.y + Math.sin(t * 5 + o.d) * 3 * K; ctx.fillStyle = 'rgba(255,230,120,.35)'; ctx.beginPath(); ctx.arc(x, y, 27 * K, 0, TAU); ctx.fill(); ctx.drawImage(q.c, x - q.w / 2, y - q.h / 2, q.w, q.h) }
      else if (o.t === 'charco') { for (const [c, a, b] of [['#1c5f9a', 41, 9], ['#49b7f0', 37, 6.6], ['#c9f0ff', 15, 1.8]]) { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x - (a < 20 ? 9 * K : 0), gy + (a < 20 ? 0 : 3 * K), a * K, b * K, 0, 0, TAU); ctx.fill() } for (let i = 0; i < 3; i++) { const q = (t * 1.6 + i / 3) % 1; ctx.fillStyle = `rgba(160,225,255,${1 - q})`; ctx.beginPath(); ctx.arc(x + (i - 1) * 18 * K, gy - Math.sin(q * 3.14) * 20 * K, 3 * K, 0, TAU); ctx.fill() } }
      else if (o.t === 'avion') { ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 3 * K; ctx.setLineDash([9 * K, 8 * K]); ctx.beginPath(); ctx.moveTo(x + 30 * K, gy - 152 * K); ctx.lineTo(x + 78 * K, gy - 156 * K); ctx.stroke(); ctx.setLineDash([]); drawPlaga(ctx, 'avion', x, gy - 150 * K + Math.sin(t * 6) * 4 * K, 1.3 * K, t) }
      else if (o.t === 'x') { ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(x, gy + 2, 24 * K, 5 * K, 0, 0, TAU); ctx.fill(); drawPlaga(ctx, o.k, x, gy - 23 * K - Math.abs(Math.sin(t * 7 + o.d)) * 5 * K, 1.22 * K, t, 2) }
      else if (o.t === 'relevo' && !o.fuera) { duo(ctx, o.k, 'salta', 'happy', x, gy + 3 * K - Math.abs(Math.sin(t * 8)) * 9 * K, E, { flip: true }); bocadillo(x, gy - 128 * E, '¡Pásamela!', { s: 14 * K }) }
    }
    // quien corre, con la llama en la mano
    const y = aY() + 3 * K, mal = now < P.golpe, ciclo = Math.floor(D / (30 * K)) % 4, pose = mal ? 'golpe' : P.aire ? 'vuela' : ['corre1', 'corre2', 'corre3', 'corre2'][ciclo], parpadea = now < P.inmune && !mal && Math.floor(now / 90) % 2
    ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(PX, gy + 3 * K, 22 * E * (1 - Math.min(0.5, P.y / (300 * K))), 5 * E, 0, 0, TAU); ctx.fill()
    ctx.globalAlpha = parpadea ? 0.55 : 1; duo(ctx, P.quien, pose, mal ? 'oops' : 'happy', PX, y, E); ctx.globalAlpha = 1
    const lx = PX + ANTORCHA[0] * E + 4 * K, ly = y - (P.aire ? -ANTORCHA[1] + 6 : -ANTORCHA[1]) * E - 15 * K, hp = G.hp / 100, tier = G.shown >= 365 ? 3 : G.shown >= 200 ? 2 : G.shown >= 100 ? 1 : 0
    if (P.apagada) { for (let i = 0; i < 4; i++) { const a = (t * 0.9 + i / 4) % 1; ctx.fillStyle = `rgba(190,195,215,${0.6 * (1 - a)})`; ctx.beginPath(); ctx.arc(lx + Math.sin(a * 6 + i) * 7, ly - a * 46 * K, (4 + a * 9) * K, 0, TAU); ctx.fill() } }
    else { for (let i = 1; i < 5; i++) { ctx.fillStyle = `rgba(${TIERS[tier][3]},${0.34 - i * 0.06})`; ctx.beginPath(); ctx.arc(lx - i * 12 * K, ly - Math.sin(t * 12 + i) * 4 * K + i * 2 * K, (11 - i * 1.7) * K, 0, TAU); ctx.fill() } drawLlama(ctx, lx, ly, (11 + hp * 8) * K, t, { mood: mal || hp < 0.35 ? 'susto' : G.pop > 0.15 ? 'risa' : 'ok', tier, pop: G.pop }) }
    if (s < 2.4) txt(P.quien === 'miguel' ? 'Miguel' : 'Claudia', PX, y - 128 * E, 17 * K, '#fff', '#5a1a4a', 5)

    // lo que hay que mirar: los días y lo que le queda a la llama
    const ny = 50 * K; txt(String(Math.floor(G.shown)), W / 2, ny, 50 * K * (1 + G.pop * 0.08), '#fff', '#7a1a1f', 10); txt('DÍAS', W / 2, ny + 31 * K, 14 * K, '#ffe066', '#7a1a1f', 5)
    ctx.font = `800 ${11.5 * K}px ${FONT}`; const d = diaDe(Math.max(1, Math.floor(G.shown)), N).txt, w = ctx.measureText(d).width + 18; ctx.fillStyle = 'rgba(16,10,36,.7)'; rr(ctx, 6, 7 * K, w, 19 * K, 9 * K); ctx.fill(); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(d, 6 + w / 2, 17 * K)
    const bw = 84 * K, bx = W - bw - 10 * K, by = 10 * K; ctx.fillStyle = 'rgba(16,10,36,.8)'; rr(ctx, bx - 3, by - 3, bw + 6, 15 * K + 6, 10); ctx.fill(); ctx.fillStyle = hp < 0.35 ? (Math.sin(t * 14) > 0 ? '#ff4d5e' : '#ff9aa6') : '#ff9a2e'; rr(ctx, bx, by, Math.max(12 * K, bw * hp), 15 * K, 8 * K); ctx.fill(); pega('🔥', bx - 2 * K, by + 7 * K, 20 * K)
    if (!tocado && s < 6) { const a = Math.abs(Math.sin(t * 5)); pega('👆', W * 0.62, gy + 40 * K + a * 8 * K, 34 * K); txt('Toca para saltar', W * 0.62, gy - 78 * K, 21 * K, '#fff', '#5a1a4a', 6) }
  }
  return { entra, update, draw, salta, suelta, P, L: () => L, D: () => recorrido(seg()), PX, V: () => V0 + ((V1 - V0) * seg()) / T }
}
