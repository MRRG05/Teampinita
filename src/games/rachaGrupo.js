// Segunda parte de «Que no se rompa la racha»: el grupo de Team Piñita, que lee todo lo que manda Miguel y no contesta nadie.
// Se lanza algo hacia arriba y a unos cuantos les sale «escribiendo…»: hay que tocarlos antes de que se arrepientan.
// Acaba siempre igual: con el grupo lleno de vida, Miguel pregunta quién se apunta a cenar… y visto por 13.
import { rr, FONT } from './rachaArt'
import { CONTESTAN, EXCUSAS, JAJAS } from './rachaDatos'
import { sfx, synth } from './sfx'

export const LOS13 = ['antonio', 'pablo', 'michel', 'mario', 'alvarito', 'esther', 'claudia', 'mabel', 'cristina', 'andrea', 'carmen', 'camille', 'paula']
const FONDO = ['🍍', '🔥', '🎬', '📣'], FILAS = [5, 4, 4], DURA = 14500, ESCRIBE = 2300
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), any = (l) => l[Math.floor(Math.random() * l.length)]
const nombre = (k) => k[0].toUpperCase() + k.slice(1)

// j: lo que presta el juego (lienzo, medidas, marcador). yo: el muñeco de quien juega. fin: segundo en el que Miguel hace la pregunta.
export function makeGrupo(j, { yo, rng, fin }) {
  const { ctx, W, H, K, my, G, faces, gana, pierde, float, burst, bocadillo, txt } = j
  const cab = 46 * K, y0 = cab + 58 * K, rh = (my - 12 * K - y0) / 3, R = Math.min(25 * K, rh * 0.31)
  let F = [], ult = null, lleno = false, cae = 0
  const activos = () => F.filter((f) => f.st === 'activo').length
  const di = (f, t, ms = 1300, no) => { f.say = { t, until: G.now + ms, no } }

  const corta = (s) => (s.length > 40 ? s.slice(0, 38).trimEnd() + '…' : s)
  function entra() {
    let i = 0; F = []; lleno = false; cae = 0; ult = null
    const orden = rng.shuffle(LOS13)
    FILAS.forEach((n, r) => { for (let c = 0; c < n; c++) F.push({ k: orden[i++], x: W * ((c + 0.5) / n * 0.96 + 0.02), y: y0 + rh * (r + 0.42), st: 'visto', at: 0, until: 0, say: null, hit: -9999 }) })
    if (G.now > (fin - 1) * 1000) F.forEach((f) => { f.st = 'activo'; f.until = Infinity }) // ensayo que empieza en la pregunta
  }
  function manda(c) { // lo que se lanza hacia arriba
    if (c.to === 'no') { pierde(50, W / 2, y0 + rh, '¿Una cadena? −50'); sfx.bad(); G.mal++; G.shake = 6; F.filter((f) => f.st === 'activo').slice(0, 3).forEach((f) => { f.st = 'visto'; di(f, 'Silencio el grupo', 1400, true) }); return }
    G.vistos++; const libres = rng.shuffle(F.filter((f) => f.st === 'visto')), n = Math.max(0, Math.min(2 + Math.floor(rng.next() * 3), 6 - F.filter((f) => f.st === 'escribe').length, libres.length))
    libres.slice(0, n).forEach((f, i) => { f.st = 'escribe'; f.at = G.now + 350 + i * 260; f.until = f.at + ESCRIBE; f.say = null })
    ult = { t: corta(c.txt), at: G.now, n: 13 - n }; gana(15, W * 0.78, cab + 40 * K); sfx.flip()
  }
  function toca(x, y) { // devuelve true si ha tocado a alguien
    if (cae) return true
    let f = null, bd = R + 13 * K; for (const q of F) { const d = Math.hypot(q.x - x, q.y - y) - (q.st === 'escribe' ? 6 : 0); if (d < bd) { bd = d; f = q } }
    if (!f) return false
    if (f.st === 'escribe' && G.now >= f.at) {
      f.st = 'activo'; f.until = G.now + DURA; f.hit = G.now; G.contestan++; const mia = f.k === yo
      di(f, any([CONTESTAN[f.k], CONTESTAN[f.k], any(JAJAS)])); gana(mia ? 90 : 45, f.x, f.y + R + 26 * K, mia ? '¡Hasta tú!' : ''); burst(f.x, f.y, ['#25d366', '#fff', '#ffe066'], 8); sfx.good()
      if (activos() === 13 && !lleno) { lleno = true; G.score += 600; float(W / 2, y0 + rh, '¡GRUPO ACTIVADO! +600', '#7dffb0', 25); burst(W / 2, y0 + rh, ['#25d366', '#ffe066', '#ff5a6e', '#7fd3ff', '#fff'], 46, 2.2); sfx.level(); G.flash = 0.5; F.forEach((q) => { q.until = G.now + DURA }) }
    } else if (f.st === 'visto' && G.now - f.hit > 700) { f.hit = G.now; di(f, any(EXCUSAS), 1300, true); G.streak = 0; G.score = Math.max(0, G.score - 15); float(f.x, f.y + R + 26 * K, '−15', '#ff9aa6', 14); sfx.tap() }
    return true
  }
  function update() {
    for (const f of F) {
      if (f.st === 'escribe' && G.now > f.until) { f.st = 'visto'; di(f, any(['Ah, no, nada', '…', 'Ha dejado de escribir']), 1200, true); synth.tone(240, 0.12, 'triangle', 0.05, 180) }
      if (f.st === 'activo' && G.now > f.until && !cae) f.st = 'visto'
    }
    if (!cae && G.now > fin * 1000) { // la pregunta
      cae = G.now; G.vistos++; ult = { t: 'Bueno, ¿quién se apunta a cenar el viernes?', at: G.now, n: 13 }; sfx.flip(); F.forEach((f) => { f.say = null; f.until = Infinity })
    }
    if (cae && G.now - cae > 900) F.forEach((f, i) => { if (f.st !== 'visto' && G.now - cae > 900 + i * 45) { f.st = 'visto'; synth.tone(520 - i * 25, 0.06, 'square', 0.03) } })
    if (cae && Math.floor((G.now - cae) / 700) !== Math.floor((G.now - cae - 17) / 700) && G.now - cae > 1700) for (const k of [0, 0.07, 0.14]) synth.tone(4300, 0.04, 'sine', 0.02, null, k) // grillos
  }

  function draw(t, apunta) {
    const now = G.now, n = activos(), esc = F.filter((f) => f.st === 'escribe' && now >= f.at)
    const bg = ctx.createLinearGradient(0, 0, 0, my); bg.addColorStop(0, '#143f3a'); bg.addColorStop(1, '#0f2c33'); ctx.fillStyle = bg; ctx.fillRect(-20, -20, W + 40, H + 40)
    ctx.globalAlpha = 0.07; ctx.font = `${24 * K}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; for (let i = 0; i < 28; i++) ctx.fillText(FONDO[i % 4], ((i * 73) % W) + 10, cab + ((i * 97) % Math.max(60, my - cab))); ctx.globalAlpha = 1
    if (apunta) { ctx.fillStyle = 'rgba(37,211,102,.14)'; ctx.fillRect(0, cab, W, my - cab) }
    // cabecera del chat
    ctx.fillStyle = '#1f6f5c'; ctx.fillRect(-20, -20, W + 40, cab + 20); ctx.fillStyle = '#ffd84d'; ctx.beginPath(); ctx.arc(28 * K, cab / 2, 17 * K, 0, 6.2832); ctx.fill(); ctx.font = `${22 * K}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff'; ctx.fillText('🍍', 28 * K, cab / 2 + 1)
    ctx.textAlign = 'left'; ctx.font = `900 ${16 * K}px ${FONT}`; ctx.fillText('Team Piñita', 53 * K, 16 * K); ctx.font = `700 ${11.5 * K}px ${FONT}`; ctx.fillStyle = '#c9f5e2'
    ctx.fillText(cae && now - cae > 1500 ? 'Nadie está escribiendo…' : esc.length ? (esc.length === 1 ? `${nombre(esc[0].k)} está escribiendo…` : `${esc.length} personas escribiendo…`) : n ? `${n} de 13 han contestado` : '13 en línea. Ninguno contesta', 53 * K, 33 * K, W - 150 * K)
    ctx.font = `900 ${21 * K}px ${FONT}`; ctx.textAlign = 'right'; ctx.fillStyle = n === 13 ? '#ffe066' : '#fff'; ctx.fillText(`${n}/13`, W - 12 * K, cab / 2)
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(0, cab, W, 5 * K); ctx.fillStyle = n === 13 ? '#ffe066' : '#25d366'; ctx.fillRect(0, cab, W * n / 13, 5 * K)
    // lo último que ha mandado Miguel
    if (ult) {
      const a = clamp((now - ult.at) / 200, 0, 1), s = 12 * K, by = cab + 12 * K, v = now - ult.at > 700; ctx.font = `700 ${s}px ${FONT}`; const max = W * 0.88, w = Math.min(max, Math.max(118 * K, ctx.measureText(ult.t).width + 22 * K)), bx = W - w - 10 * K - (1 - a) * 30; ctx.globalAlpha = a
      ctx.fillStyle = '#d9fdd3'; rr(ctx, bx, by, w, 38 * K, 10 * K); ctx.fill(); ctx.beginPath(); ctx.moveTo(bx + w - 8, by); ctx.lineTo(bx + w + 7 * K, by); ctx.lineTo(bx + w - 2, by + 12 * K); ctx.fill()
      ctx.save(); rr(ctx, bx, by, w, 38 * K, 10 * K); ctx.clip(); ctx.fillStyle = '#16302a'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(ult.t, bx + 10 * K, by + 13 * K, cae ? w - 20 * K : undefined); ctx.restore()
      ctx.textAlign = 'right'; ctx.font = `800 ${11 * K}px ${FONT}`; ctx.fillStyle = v ? '#1f93d6' : '#7c948c'; ctx.fillText(v ? `✓✓ Visto por ${ult.n}` : '✓✓', bx + w - 9 * K, by + 28 * K); ctx.globalAlpha = 1
    } else { ctx.font = `800 ${13.5 * K}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#c9f5e2'; ctx.fillText('Lanza algo hacia arriba, a ver si contestan', W / 2, cab + 32 * K, W - 20) }
    // los trece
    for (const f of F) {
      const w = f.st === 'escribe' && now >= f.at, on = f.st === 'activo', hot = clamp(1 - (now - f.hit) / 320, 0, 1) * (on ? 1 : 0.3), r = R * (1 + hot * 0.22 + (w ? Math.sin(t * 14) * 0.045 : 0)), mia = f.k === yo
      if (w) { ctx.lineWidth = 5 * K; ctx.strokeStyle = 'rgba(255,255,255,.2)'; ctx.beginPath(); ctx.arc(f.x, f.y, r + 5 * K, 0, 6.2832); ctx.stroke(); const q = (f.until - now) / ESCRIBE; ctx.strokeStyle = q < 0.35 ? '#ff5a6e' : '#ffe066'; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(f.x, f.y, r + 5 * K, -1.5708, -1.5708 + 6.2832 * clamp(q, 0, 1)); ctx.stroke() }
      else if (mia) { ctx.fillStyle = '#ffd84d'; ctx.beginPath(); ctx.arc(f.x, f.y, r + 4 * K, 0, 6.2832); ctx.fill() }
      faces.face(ctx, f.k, f.x, f.y, r, { mood: on ? 'happy' : 'idle', ring: '#fff', back: on ? '#8ff0b4' : w ? '#ffe9a8' : '#7f959b', at: R })
      if (!on && !w) { ctx.globalAlpha = 0.42; ctx.fillStyle = '#12303a'; ctx.beginPath(); ctx.arc(f.x, f.y, r, 0, 6.2832); ctx.fill(); ctx.globalAlpha = 1; ctx.font = `900 ${13 * K}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#5cc4ff'; ctx.fillText('✓✓', f.x + r * 0.8, f.y + r * 0.72) }
      ctx.font = `800 ${11.5 * K}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = mia ? '#ffd84d' : on ? '#fff' : '#a9c4c4'; ctx.fillText(mia ? 'TÚ' : nombre(f.k), f.x, f.y + R + 12 * K)
      if (w) { const bw = 34 * K, bx = f.x + r * 0.35, by = f.y - r - 9 * K; ctx.fillStyle = '#fff'; rr(ctx, bx, by, bw, 18 * K, 9 * K); ctx.fill(); for (let i = 0; i < 3; i++) { ctx.fillStyle = '#5b7a72'; ctx.beginPath(); ctx.arc(bx + (9 + i * 8) * K, by + 9 * K - Math.max(0, Math.sin(t * 9 - i)) * 3.5 * K, 2.6 * K, 0, 6.2832); ctx.fill() } }
    }
    for (const f of F) if (f.say && now < f.say.until) bocadillo(f.x, f.y - R - 3 * K, f.say.t, { s: 12.5 * K, bg: f.say.no ? '#dfe6ea' : '#fff', c: f.say.no ? '#5a6872' : '#17352d', a: (f.say.until - now) / 200 })
    if (cae && now - cae > 1700) { // la bola del desierto, y a quien juega se le señala
      const g = (now - cae - 1700) / 1000, bx = -30 + g * W * 0.36, by = y0 + rh * 2.86 - Math.abs(Math.sin(g * 5)) * 26 * K
      ctx.save(); ctx.translate(bx, by); ctx.rotate(g * 6); ctx.strokeStyle = '#c99a5b'; ctx.lineWidth = 2; for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.ellipse(0, 0, 17 * K, (4 + i * 2) * K, i * 0.9, 0, 6.2832); ctx.stroke() } ctx.restore()
    }
  }
  function remate(y) { // en la pantalla del móvil, donde estaban las tarjetas
    const g = (G.now - cae - 1700) / 1000; if (g < 0) return
    txt('Visto por 13', W / 2, y, 34 * K, '#fff', '#0c2a33', 9); if (g > 0.9) txt(F.some((q) => q.k === yo) ? `Sí, tú también, ${nombre(yo)}.` : 'Los trece. Ni uno.', W / 2, y + 36 * K, 18 * K, '#ffd84d', '#0c2a33', 6)
  }
  return { entra, manda, toca, update, draw, remate, F: () => F, cerrado: () => !!cae, centro: () => [W * 0.7, cab + 30 * K] }
}
