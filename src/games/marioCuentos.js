// «Cosas de Mario»: las dos escenas que cuentan de qué va cada parte. Se pasan tocando, sin reloj.
import { paintDespacho, paintMesa, drawPinaca, drawCuaderno, drawPluma, GOTICA } from './marioArt'
import { paintSantuario, drawDaniels } from './santuarioArt'
import { medidas } from './marioSantuario'
import { rr, circ, ell, line, makeTropa } from './cuartelArt'
import { sfx, synth } from './sfx'
import { REGLAS_CUADERNO } from './marioDatos'

const box = (g, x, y, w, h, r, c) => { g.fillStyle = c; rr(g, x, y, w, h, r); g.fill() }
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sale = (t) => 1 - (1 - clamp(t, 0, 1)) ** 3
// parte un texto en líneas que quepan
function lineas(g, s, w) { const l = ['']; for (const p of s.split(' ')) { const q = l[l.length - 1], n = q ? q + ' ' + p : p; if (q && g.measureText(n).width > w) l.push(p); else l[l.length - 1] = n } return l }
// páginas de una escena: se pasa tocando; dur = segundos hasta pasar sola (0 = espera)
const paginas = (durs, alPasar) => ({ n: 0, at: 0, va(t, esc) { this.n++; this.at = t; if (this.n >= durs.length) esc.done = true; else alPasar?.(this.n, t) }, mira(t, esc) { if (durs[this.n] && t - this.at > durs[this.n]) this.va(t, esc) }, toca(t, esc) { if (t - this.at > 0.7) this.va(t, esc) } })
const sigue = (K, t, y, s = 'Toca para seguir') => { if (t < 1.2) return; K.ctx.globalAlpha = clamp((t - 1.2) / 0.4, 0, 1); K.txt(s, K.W / 2, y, 14, '#fff', 'rgba(0,0,0,.6)', 4, 'system-ui'); K.ctx.globalAlpha = 1 }

// ---------- el cuaderno que cayó del cielo ----------
export function cuaderno(K) {
  const { ctx, W, H } = K, r = K.rng(11), k = clamp(Math.min(H / 600, W / 370), 0.74, 1.25), top = K.top, suelo = H * 0.74
  const cielo = K.hoja((g) => {
    const q = g.createLinearGradient(0, 0, 0, suelo); q.addColorStop(0, '#07060f'); q.addColorStop(0.7, '#1c1640'); q.addColorStop(1, '#3a2a5c'); g.fillStyle = q; g.fillRect(0, 0, W, H); for (let i = 0; i < 70; i++) { g.globalAlpha = 0.25 + r.next() * 0.7; circ(g, r.next() * W, r.next() * suelo * 0.8, 0.6 + r.next(), '#fff') } g.globalAlpha = 1
    const lx = W * 0.74, ly = top + 78 * k; for (const [a, b] of [[74, 0.08], [56, 0.14]]) { g.globalAlpha = b; circ(g, lx, ly, a * k, '#fff') } g.globalAlpha = 1; circ(g, lx, ly, 40 * k, '#f4f1ff'); for (const [a, b, c] of [[-12, -8, 8], [11, 9, 10], [-5, 17, 5]]) circ(g, lx + a * k, ly + b * k, c * k, '#d3cfee')
    let x = -4; while (x < W) { const w = (24 + r.next() * 34) * k, h = (40 + r.next() * 90) * k; g.fillStyle = '#120e26'; g.fillRect(x, suelo - h, w - 2, h); g.fillStyle = '#ffdf8a'; for (let i = 0; i < 8; i++) if (r.next() > 0.6) g.fillRect(x + 6 + (i % 2) * 12, suelo - h + 9 + Math.floor(i / 2) * 15, 5, 7); x += w }
    g.fillStyle = '#c9d3ea'; g.fillRect(0, suelo, W, H); g.fillStyle = '#e9effa'; g.beginPath(); g.moveTo(0, suelo + 4); for (let i = 0; i <= 10; i++) g.quadraticCurveTo((W * (i - 0.5)) / 10, suelo - 8 + (i % 2) * 8, (W * i) / 10, suelo + 2); g.lineTo(W, suelo + 26); g.lineTo(0, suelo + 26); g.fill(); for (let i = 0; i < 16; i++) ell(g, r.next() * W, suelo + 20 + r.next() * (H - suelo), 20 + r.next() * 30, 3 + r.next() * 3, i % 2 ? '#e9effa' : '#aebbd8')
  })
  const dy = H * 0.62, m = { W, H, dy, K: k }, rojo = K.hoja((g) => { paintDespacho(g, m, true); paintMesa(g, m, true); const q = g.createRadialGradient(W / 2, dy - 40 * k, 60 * k, W / 2, dy - 40 * k, H * 0.62); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(1, 'rgba(0,0,0,.72)'); g.fillStyle = q; g.fillRect(0, 0, W, H) })
  const plumas = Array.from({ length: 13 }, () => ({ x: r.next() * W, v: 34 + r.next() * 40, f: r.next() * 6, s: 0.5 + r.next() * 0.6, y: r.next() * H })), grande = makeTropa(K.dpr, 2.8), CAE = 1.5
  const P = paginas([4.6, 16, 4.6], (n) => { if (n === 1) synth.noise(0.4, 0.2, 5000, 300); if (n === 2) { sfx.boom(); K.shake(12); synth.tone(110, 1.6, 'sawtooth', 0.08, 440) } K.voz.calla(0.1); S.lee = 0 }), S = { golpe: 0, lee: 0 }, LEE = [[], [[0.5, 'regla.0'], [6.2, 'regla.1'], [10.3, 'regla.2']], [[0.35, 'cuento.2'], [1.45, 'cuento.3']]] // lo que se oye en cada página
  return {
    id: 'cuaderno', dur: 999, escena: true, manual: true, musica: 'cuaderno', S,
    update(dt, t) { P.mira(t, this); const l = LEE[P.n]?.[S.lee]; if (l && t - P.at > l[0]) { S.lee++; K.voz.di(l[1]) } if (!S.golpe && P.n === 0 && t > CAE) { S.golpe = 1; sfx.boom(); K.shake(10); K.burst(W / 2, suelo + 46 * k, ['#fff', '#dfeaf8', '#b4c8e6'], 26, 1.4) } },
    down(x, y, id, t) { P.toca(t, this) },
    draw(t) {
      const a = t - P.at
      if (P.n === 0) {
        ctx.drawImage(cielo, 0, 0, W, H); for (const p of plumas) drawPluma(ctx, p.x + Math.sin(t * 1.3 + p.f) * 24, ((p.y + t * p.v) % (H + 60)) - 30, p.s * k, Math.sin(t * 1.3 + p.f) * 0.9)
        const q = clamp(t / CAE, 0, 1), z = (0.34 + 0.26 * q) * k; if (q >= 1) ell(ctx, W / 2, suelo + 88 * k, 74 * k, 12 * k, 'rgba(60,70,110,.4)'); drawCuaderno(ctx, W / 2 - (1 - q) * 40, -90 + (suelo + 30 * k + 90) * q * q, z, (1 - q) * 5 + 0.12)
        K.cartel('Una noche, un cuaderno cayó del cielo', 'y lo encontró el peor humano posible', t - 1.9, top + 22 * k)
      } else if (P.n === 1) { // las reglas, en letra blanca sobre papel negro
        ctx.fillStyle = '#0b0a10'; ctx.fillRect(0, 0, W, H); for (const p of plumas.slice(0, 6)) drawPluma(ctx, p.x + Math.sin(t + p.f) * 20, ((p.y + t * p.v * 0.6) % (H + 60)) - 30, p.s * k * 1.2, Math.sin(t + p.f))
        const pw = Math.min(W - 26, 360 * k), px = (W - pw) / 2, py = top + 8, ph = H - py - 42; box(ctx, px, py, pw, ph, 5, '#16151c'); ctx.strokeStyle = '#4a4658'; ctx.lineWidth = 1.4; rr(ctx, px + 7, py + 7, pw - 14, ph - 14, 3); ctx.stroke()
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#f4f1ea'; ctx.font = `700 ${36 * k}px ${GOTICA}`; ctx.fillText('Cómo se usa', W / 2, py + 38 * k)
        let y = py + 78 * k; REGLAS_CUADERNO.forEach((s, i) => { const q = clamp((a - 0.5 - i * 1.5) / 0.5, 0, 1); ctx.font = `600 ${19 * k}px system-ui`; const l = lineas(ctx, s, pw - 74 * k), h = Math.max(2, l.length) * 24 * k; ctx.globalAlpha = q; ctx.fillStyle = '#e0283f'; ctx.font = `700 ${34 * k}px ${GOTICA}`; ctx.textAlign = 'center'; ctx.fillText(String(i + 1), px + 31 * k, y + h / 2 - 9 * k); ctx.fillStyle = '#f4f1ea'; ctx.font = `600 ${19 * k}px system-ui`; ctx.textAlign = 'left'; l.forEach((z, j) => ctx.fillText(z, px + 54 * k, y + j * 24 * k)); ctx.globalAlpha = 1; y += h + 18 * k })
        const by = Math.min(H - 84 * k, Math.max(y + 82 * k, H * 0.74)); drawPinaca(ctx, W * 0.24, by, 1.05 * k, t); if (a > 4.4) K.bocadillo(W * 0.24, by - 42 * k, 'Qué graciosos sois los humanos…', { s: 13.5 * k, bg: '#efeaff' }); if (a > 5.6) K.bocadillo(W * 0.62, by + 26 * k, '¿Eso es un polvorón?', { s: 13.5 * k, bg: '#efeaff' })
      } else { // la cara de loco
        ctx.drawImage(rojo, 0, 0, W, H); const z = 3.1 * k * (0.9 + 0.1 * sale(a / 0.4)); ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, dy); ctx.clip(); grande(ctx, 'mario', 'idle', a > 2.4 ? 'shout' : 'naughty', W / 2, dy + 92 * k, z, { rot: Math.sin(t * 1.4) * 0.02 }); const g = ctx.createLinearGradient(0, 0, W, 0); g.addColorStop(0, 'rgba(20,0,10,.72)'); g.addColorStop(0.5, 'rgba(20,0,10,.08)'); g.addColorStop(1, 'rgba(255,40,40,.18)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, dy); ctx.restore()
        ctx.save(); ctx.translate(W / 2, dy + (H - dy) * 0.42); ctx.rotate(-0.05); if (a > 0.4) K.txt('Con este cuaderno…', 0, -26 * k, 22 * k, '#fff', '#3a0a16', 7); if (a > 1.5) K.txt('¡SERÉ EL DIOS', 0, 8 * k, Math.min(36 * k, W / 10), '#ffe066', '#5a0416', 10); if (a > 1.5) K.txt('DEL NUEVO GRUPO!', 0, 44 * k, Math.min(36 * k, W / 10), '#ffe066', '#5a0416', 10); ctx.restore()
      }
      sigue(K, a, H - 18)
    },
  }
}

// ---------- la herencia ----------
// El testamento del Dr. Daniels. Nombra la Regla de Oro, pero no dice cuál es: la sabe todo el grupo.
export function herencia(K) {
  const { ctx, W, H, top } = K, m = medidas(K, 0.8), { k } = m, fondo = K.hoja((g) => { paintSantuario(g, m); g.fillStyle = 'rgba(12,4,28,.62)'; g.fillRect(0, 0, W, H) }), S = { hd: 0 }
  return {
    id: 'herencia', dur: 999, escena: true, manual: true, musica: 'santuario', S,
    empieza() { K.voz.di('bar.d8', { v: 1.1, tarda: 0.6 }).then((d) => { S.hd = d }) },
    update() {}, down(x, y, id, t) { if (t > 0.9) this.done = true },
    draw(t) {
      ctx.drawImage(fondo, 0, 0, W, H); const c = W / 2, pw = Math.min(W - 28, 350 * k), ph = Math.min(H - top - 62, 470 * k), px = c - pw / 2, py = top + 8 + (H - top - 54 - ph) / 2 + (1 - sale(t / 0.45)) * H * 0.7, u = ph / 470
      box(ctx, px + 3, py + 6, pw, ph, 8, 'rgba(0,0,0,.45)'); box(ctx, px, py, pw, ph, 8, '#fbf0d2'); ctx.strokeStyle = '#c9a45c'; ctx.lineWidth = 2; rr(ctx, px + 8, py + 8, pw - 16, ph - 16, 5); ctx.stroke()
      const T = (s, y, z, col, f = 'system-ui') => { ctx.font = `800 ${z * u}px ${f}`; const w = ctx.measureText(s).width; K.txt(s, c, py + y * u, z * u * Math.min(1, (pw - 34) / w), col, '#fff', 0, f) }, habla = S.hd && t > 0.6 && t < S.hd + 0.2 ? Math.abs(Math.sin(t * 12) * Math.sin(t * 4.7)) : 0
      drawDaniels(ctx, c, py + 76 * u, 1.14 * u, t, { mira: Math.sin(t * 0.9) * 0.7, gesto: t > 7 && t < 8.6 ? 'si' : '', habla }); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#5a3a1a'; ctx.font = `700 ${35 * u}px ${GOTICA}`; ctx.fillText('Testamento', c, py + 162 * u)
      T('Yo, el Dr. Daniels, dejo mi pub', 194, 17, '#4a3320'); T('en herencia al capitán MARIO.', 216, 17, '#4a3320'); T('Desde hoy se llama', 246, 14.5, '#7a5a38'); T('EL SANTUARIO', 274, 34, '#b3172e', 'Lilita, system-ui'); line(ctx, px + 40, py + 299 * u, px + pw - 40, py + 299 * u, '#d9bd82', 1.6)
      T('Con una condición sagrada: cumplir la', 320, 15, '#4a3320'); const z = t > 0.9 ? 1 + 0.02 * Math.sin(t * 4) : 1; ctx.save(); ctx.translate(c, py + 361 * u); ctx.scale(z, z); box(ctx, -pw / 2 + 18, -27 * u, pw - 36, 58 * u, 9, '#8a5a12'); box(ctx, -pw / 2 + 18, -29 * u, pw - 36, 58 * u, 9, '#ffd23f'); K.txt('REGLA DE ORO', 0, -10 * u, 28 * u, '#6a1420', '#fff', 0); K.txt('DE LAS CONTRATACIONES EN EL SANTUARIO', 0, 15 * u, Math.min(12.5 * u, (pw - 50) / 23), '#6a1420', '#fff', 0, 'system-ui'); ctx.restore()
      T('Todo el grupo sabe cuál es.', 408, 16, '#4a3320'); circ(ctx, px + pw - 42 * u, py + ph - 34 * u, 20 * u, '#a5122c'); circ(ctx, px + pw - 42 * u, py + ph - 34 * u, 15.4 * u, '#c9213b'); K.txt('DD', px + pw - 42 * u, py + ph - 33 * u, 14 * u, '#ffd9a0', '#fff', 0, GOTICA); ctx.save(); ctx.translate(px + 92 * u, py + ph - 34 * u); ctx.rotate(-0.06); ctx.font = `700 ${22 * u}px ${GOTICA}`; ctx.fillStyle = '#2a3a7a'; ctx.textAlign = 'center'; ctx.fillText('Dr. Daniels', 0, 0); ctx.restore()
      sigue(K, t, H - 20, 'Toca para abrir el pub')
    },
  }
}
