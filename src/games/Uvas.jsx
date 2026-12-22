import { useEffect, useRef, useState } from 'react'
import { makeRng } from './rng'
import { Ready, HUD, Summary } from './common'
import { sfx, audioCtx } from './sfx'
import { nochevieja, uva } from './portadaArt'
import { bustSrc } from './paulaArt'

// Las 12 uvas (Nochevieja, día de Alvarito y Carmen). ~2:20 min en 3 fases + final.
// Juego de ritmo a dos carriles: las uvas bajan del reloj y hay que tocar la mitad izquierda (Alvarito)
// o la derecha (Carmen) justo cuando la uva llega al círculo, a la vez que suena la campanada.
// Antes de cada ronda suenan los cuartos (campanitas): ¡no se comen! Uvas dobles = dos dedos.
//  Fase 1 · Feria de Abril: ritmo regular. Fase 2 · La Madrugá: al compás de los costaleros (irregular).
//  Fase 3 · Ayamonte: campanadas en España y, al cruzar el puente, otra vez en Portugal (una hora menos).
//  Final: fuegos artificiales, toca los cohetes antes de que exploten.
const WIN = { perfect: 85, good: 150, ok: 230 }
const PHASES = [
  { tag: 'FASE 1/3', name: 'Feria de Abril', desc: 'Uvas al ritmo de las campanadas 🍇' },
  { tag: 'FASE 2/3', name: 'La Madrugá', desc: 'Al compás de los costaleros' },
  { tag: 'FASE 3/3', name: 'Ayamonte', desc: 'Doble Nochevieja: España… ¡y Portugal!' },
  { tag: 'FINAL', name: '¡Feliz 2027!', desc: 'Toca los cohetes antes de que exploten 🎆' },
]
const ROUNDS = [
  { ph: 0, title: 'Ensayo en la caseta', T: 1300, lead: 1800, mode: 'alt', dbl: 0, gold: 0 },
  { ph: 0, title: 'Con rebujito', T: 1120, lead: 1650, dbl: 0.12, gold: 0 },
  { ph: 1, title: 'Al compás de los costaleros', T: 1050, lead: 1550, dbl: 0.15, gold: 0, irr: true },
  { ph: 1, title: '¡A esta es!', T: 940, lead: 1450, dbl: 0.25, gold: 0.08, irr: true },
  { ph: 2, title: 'Campanadas en España 🇪🇸', T: 870, lead: 1400, dbl: 0.2, gold: 0.15 },
  { ph: 2, title: '¡En Portugal aún son las 11! 🇵🇹', T: 770, lead: 1300, dbl: 0.25, gold: 0.22, irr: true },
]
const FW_TIME = 12500

const LINES = [
  { alv: ['¡Al compás, quillo!', '¡Ole mi Feria! 🎡', 'Con rebujito entran solas'], car: ['¡Qué arte tenemos! 💃', '¡Vamos, que nos las comemos!', 'Desde Ayamonte con salero'] },
  { alv: ['¡Al cielo con ella!', '¡Poquito a poco, valientes!', 'De esta me hago costalero'], car: ['Con mantilla y sin atragantarme', 'Ay, que me emociono 🥹', '¡Qué bonito, Alvarito!'] },
  { alv: ['Pajarita LED a tope ⚡', 'Calculado al milisegundo', '¡Que el año traiga las llaves!'], car: ['¡Para la casa nueva! 🏠', '¡En Portugal, otra vez!', 'En Ayamonte se hace dos veces'] },
]
const MISS = { alv: ['¡Cof! Cortocircuito', '¡Sin batería!', 'Error 404: uva'], car: ['¡Ay, quillo, que me ahogo!', '¡Cof, cof!', '¡Que se me atraganta!'] }
const CUARTO = ['¡Que son los cuartos!', '¡Esa no era!', '¡Los cuartos no!']

function gapsFor(r, R) {
  if (!R.irr) return Array(11).fill(R.T)
  // chicotás: grupos con respiro y algún redoble rápido
  const out = []
  while (out.length < 11) {
    const x = r.next()
    if (x < 0.22 && out.length <= 9) out.push(R.T * 0.5, R.T * 1.5)
    else if (x < 0.4) out.push(R.T * 1.6)
    else out.push(R.T)
  }
  return out.slice(0, 11)
}

function buildPlan(seed) {
  const r = makeRng(seed)
  const notes = [], rounds = [], banners = [], sounds = [], rockets = []
  let t = 500, ph = -1
  ROUNDS.forEach((R, ri) => {
    if (R.ph !== ph) { ph = R.ph; banners.push({ at: t, i: ph }); t += 2300 }
    const rd = { i: ri, ph, title: R.title, at: t, strikes: [], lane: [0, 0] }
    t += 1500
    rd.cuartosAt = t
    for (let k = 0; k < 4; k++) {
      const at = t + k * 620
      notes.push({ t: at, lane: r.next() < 0.5 ? 0 : 1, kind: 'cuarto', round: ri, lead: R.lead })
      sounds.push({ t: at, type: 'cuarto', k })
    }
    t += 3 * 620 + 1300
    rd.first = t
    const gs = gapsFor(r, R)
    let last = -1, run = 0
    for (let k = 0; k < 12; k++) {
      if (k) t += gs[k - 1]
      const dbl = k > 0 && r.next() < R.dbl
      let lane
      if (R.mode === 'alt') lane = last < 0 ? 0 : r.next() < 0.2 ? last : 1 - last
      else { lane = r.next() < 0.5 ? 0 : 1; if (lane === last && run >= 2) lane = 1 - lane }
      run = lane === last ? run + 1 : 0; last = lane
      const kind = !dbl && r.next() < R.gold ? 'gold' : 'grape'
      const ids = []
      for (const ln of dbl ? [0, 1] : [lane]) {
        ids.push(notes.length); rd.lane[ln]++
        notes.push({ t, lane: ln, kind, round: ri, strike: k, lead: R.lead, dbl })
      }
      rd.strikes.push({ t, ids })
      sounds.push({ t, type: 'strike', k, ph })
    }
    rd.last = t
    rd.end = t + 700
    t += 2700
    rounds.push(rd)
  })
  banners.push({ at: t, i: 3 })
  const fwAt = t + 1800
  let rt = fwAt
  while (rt < fwAt + FW_TIME - 1600) {
    rockets.push({ at: rt, x: 0.12 + r.next() * 0.76, apex: 0.14 + r.next() * 0.24, gold: r.next() < 0.18, hue: Math.floor(r.next() * 360) })
    rt += 380 + r.next() * 520
  }
  return { notes, rounds, banners, sounds, rockets, fwAt, total: fwAt + FW_TIME + 400 }
}

// ---------- sonido: campanas sintetizadas ----------
function bell(AC, when, f, v = 0.22, dur = 2.4) {
  const P = [[0.5, 0.45], [1, 1], [1.19, 0.55], [1.5, 0.35], [2, 0.45], [2.51, 0.22], [2.66, 0.18], [3.01, 0.12], [4.1, 0.07]]
  try {
    const master = AC.createGain(); master.gain.value = v; master.connect(AC.destination)
    for (const [k, a] of P) {
      const o = AC.createOscillator(), g = AC.createGain(), d = dur / Math.pow(k, 0.6)
      o.type = 'sine'; o.frequency.value = f * k
      g.gain.setValueAtTime(0.0001, when); g.gain.exponentialRampToValueAtTime(a * 0.3, when + 0.004)
      g.gain.exponentialRampToValueAtTime(0.0001, when + d)
      o.connect(g).connect(master); o.start(when); o.stop(when + d + 0.05)
    }
  } catch {}
}
function chomp(AC) {
  try {
    const t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain()
    o.type = 'triangle'; o.frequency.setValueAtTime(260, t); o.frequency.exponentialRampToValueAtTime(90, t + 0.09)
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.18, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.1)
    o.connect(g).connect(AC.destination); o.start(t); o.stop(t + 0.12)
  } catch {}
}
function pop(AC, big) {
  try {
    const t = AC.currentTime, n = Math.floor(AC.sampleRate * 0.45), buf = AC.createBuffer(1, n, AC.sampleRate), d = buf.getChannelData(0)
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3)
    const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain()
    s.buffer = buf; f.type = 'lowpass'; f.frequency.setValueAtTime(big ? 3000 : 1800, t); f.frequency.exponentialRampToValueAtTime(120, t + 0.4)
    g.gain.value = big ? 0.5 : 0.35; s.connect(f).connect(g).connect(AC.destination); s.start(t)
  } catch {}
}

// ---------- dibujo ----------
function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath() }

function farolillo(ctx, x, y, s, col) {
  ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x, y, s, s * 1.15, 0, 0, 6.28); ctx.fill()
  ctx.fillStyle = 'rgba(255,255,255,.85)'
  for (const [dx, dy] of [[-0.45, -0.4], [0.35, -0.1], [-0.2, 0.45], [0.5, 0.55], [0, -0.85]]) { ctx.beginPath(); ctx.arc(x + dx * s, y + dy * s, s * 0.17, 0, 6.28); ctx.fill() }
  ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, y - s * 1.15); ctx.lineTo(x, y + s * 1.15); ctx.stroke()
}

// Capas fijas de cada fase (se pintan una vez en un lienzo aparte)
function paintStatic(ph, ctx, W, H, rs) {
  const sky = ctx.createLinearGradient(0, 0, 0, H)
  const SK = [['#0d1b3d', '#2b2a6b', '#7a3a63'], ['#07040f', '#22103a', '#4c1d38'], ['#04142a', '#0f3460', '#1f5a85']][ph]
  sky.addColorStop(0, SK[0]); sky.addColorStop(0.55, SK[1]); sky.addColorStop(1, SK[2])
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H)
  ctx.fillStyle = '#fff'
  for (let i = 0; i < 70; i++) { ctx.globalAlpha = 0.2 + rs.next() * 0.6; ctx.fillRect(rs.next() * W, rs.next() * H * 0.55, rs.next() < 0.2 ? 2 : 1, rs.next() < 0.2 ? 2 : 1) }
  ctx.globalAlpha = 1
  if (ph === 0) {
    // casetas con toldos a rayas
    const cy = H * 0.56, ch = H * 0.2, cw = Math.max(64, W / 5)
    for (let i = -1; i * cw < W + cw; i++) {
      const x = i * cw + (i % 2 ? 6 : 0), green = i % 2 === 0
      ctx.fillStyle = '#f7f1e3'; ctx.fillRect(x, cy, cw - 4, ch)
      ctx.fillStyle = green ? '#1f8a4c' : '#d62839'
      for (let s = 0; s < 6; s++) if (s % 2 === 0) ctx.fillRect(x + s * (cw - 4) / 6, cy, (cw - 4) / 6, ch)
      ctx.beginPath(); ctx.moveTo(x - 2, cy); ctx.lineTo(x + (cw - 4) / 2, cy - ch * 0.4); ctx.lineTo(x + cw - 2, cy); ctx.fill()
      ctx.fillStyle = '#f7f1e3'
      for (let s = 0; s < 6; s++) { ctx.beginPath(); ctx.arc(x + (s + 0.5) * (cw - 4) / 6, cy + ch, (cw - 4) / 12, 0, Math.PI); ctx.fill() }
      ctx.fillStyle = 'rgba(255,214,120,.35)'; ctx.fillRect(x + 6, cy + ch * 0.45, cw - 16, ch * 0.5)
    }
    // albero
    const g = ctx.createLinearGradient(0, H * 0.76, 0, H); g.addColorStop(0, '#d9a545'); g.addColorStop(1, '#b9822e')
    ctx.fillStyle = g; ctx.fillRect(0, H * 0.76, W, H * 0.24)
    // guirnaldas de farolillos
    const cols = ['#d62839', '#f4c430', '#2f6fd6', '#ff7aa8']
    ctx.globalAlpha = 0.55
    for (let row = 0; row < 2; row++) {
      const y0 = H * (0.36 + row * 0.07), sag = 10 + row * 5, n = 8 + row
      ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1
      ctx.beginPath(); ctx.moveTo(0, y0); ctx.quadraticCurveTo(W / 2, y0 + sag * 2, W, y0); ctx.stroke()
      for (let k = 0; k < n; k++) {
        const a = (k + 0.5) / n, x = a * W, y = y0 + sag * 4 * a * (1 - a) + 9
        farolillo(ctx, x, y, 6 + row, cols[(k + row) % cols.length])
      }
    }
    ctx.globalAlpha = 1
  } else if (ph === 1) {
    // tejados y la Giralda
    ctx.fillStyle = '#140a1d'
    for (let i = 0; i < 12; i++) { const x = i * W / 10 - 20, h = H * (0.1 + ((i * 53) % 9) / 70); ctx.fillRect(x, H * 0.66 - h, W / 10 + 2, h + 10) }
    const gx = W * 0.84, gw = Math.min(46, W * 0.12), top = H * 0.16
    ctx.fillStyle = '#2a1424'; ctx.fillRect(gx - gw / 2, top + gw * 1.6, gw, H * 0.66 - top - gw * 1.6)
    ctx.fillRect(gx - gw * 0.4, top + gw * 0.7, gw * 0.8, gw)
    ctx.fillRect(gx - gw * 0.26, top + gw * 0.15, gw * 0.52, gw * 0.6)
    ctx.beginPath(); ctx.moveTo(gx - gw * 0.2, top + gw * 0.18); ctx.quadraticCurveTo(gx, top - gw * 0.4, gx + gw * 0.2, top + gw * 0.18); ctx.fill()
    ctx.strokeStyle = '#2a1424'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(gx, top - gw * 0.2); ctx.lineTo(gx, top - gw * 0.75); ctx.stroke()
    ctx.fillStyle = '#d9a54a'; ctx.beginPath(); ctx.arc(gx, top - gw * 0.78, 3, 0, 6.28); ctx.fill()
    ctx.fillStyle = 'rgba(255,180,80,.75)'
    for (let k = 0; k < 3; k++) { rr(ctx, gx - gw * 0.33 + k * gw * 0.24, top + gw * 0.9, gw * 0.14, gw * 0.4, 3); ctx.fill() }
    for (let k = 0; k < 6; k++) { ctx.fillRect(gx - gw * 0.12, top + gw * 2.1 + k * gw * 0.9, gw * 0.24, gw * 0.35) }
    // calle empedrada
    ctx.fillStyle = '#251b2c'; ctx.fillRect(0, H * 0.66, W, H * 0.34)
    ctx.fillStyle = 'rgba(255,255,255,.05)'
    for (let y = H * 0.68; y < H; y += 9) for (let x = (y / 9) % 2 * 7; x < W; x += 14) { ctx.beginPath(); ctx.ellipse(x, y, 5, 3, 0, 0, 6.28); ctx.fill() }
  } else {
    // Guadiana, puente internacional y las dos orillas
    const deck = H * 0.6
    ctx.fillStyle = '#071d38'; ctx.fillRect(0, deck, W, H - deck)
    for (let k = 0; k < 40; k++) { ctx.fillStyle = `rgba(255,${200 + rs.next() * 55},120,${0.08 + rs.next() * 0.15})`; ctx.fillRect(rs.next() * W, deck + 10 + rs.next() * (H - deck), 10 + rs.next() * 30, 2) }
    // casitas blancas de Ayamonte (izq.) y Vila Real (dcha.)
    for (const side of [0, 1]) {
      for (let i = 0; i < 6; i++) {
        const w = W * 0.06, x = side ? W - (i + 1) * w * 1.05 : i * w * 1.05, h = 14 + ((i * 7 + side * 3) % 4) * 6
        ctx.fillStyle = '#e8eef7'; ctx.fillRect(x, deck - h, w, h)
        ctx.fillStyle = '#ffd36b'; ctx.fillRect(x + w * 0.3, deck - h + 5, w * 0.35, 5)
      }
    }
    // pilonos y tirantes
    ctx.strokeStyle = 'rgba(220,232,248,.55)'; ctx.lineWidth = 1
    for (const px of [W * 0.3, W * 0.7]) {
      const ptop = H * 0.3
      for (let k = 1; k <= 7; k++) for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(px, ptop + k * 4); ctx.lineTo(px + s * k * W * 0.028, deck); ctx.stroke() }
      ctx.fillStyle = '#dbe6f4'; ctx.fillRect(px - 3, ptop, 6, deck - ptop + 18)
    }
    ctx.fillStyle = '#c3d1e6'; ctx.fillRect(0, deck - 3, W, 6)
    ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.font = 'bold 10px system-ui'; ctx.textAlign = 'center'
    ctx.fillText('🇪🇸 ESPAÑA', W * 0.3, H * 0.3 - 10); ctx.fillText('PORTUGAL 🇵🇹', W * 0.7, H * 0.3 - 10)
  }
  const v = ctx.createRadialGradient(W / 2, H * 0.45, Math.min(W, H) * 0.35, W / 2, H * 0.45, Math.max(W, H) * 0.8)
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.45)')
  ctx.fillStyle = v; ctx.fillRect(0, 0, W, H)
}

function paintDynamic(ph, ctx, W, H, now, ambient) {
  if (ph === 0) {
    // noria
    const cx = W * 0.13, cy = H * 0.38, R = Math.min(W * 0.2, 80)
    ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.lineWidth = 2
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, 6.28); ctx.stroke()
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx - R * 0.5, H * 0.56); ctx.moveTo(cx, cy); ctx.lineTo(cx + R * 0.5, H * 0.56); ctx.stroke()
    for (let k = 0; k < 12; k++) {
      const a = now / 5000 + k * Math.PI / 6
      ctx.strokeStyle = 'rgba(255,255,255,.12)'; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); ctx.stroke()
      ctx.fillStyle = `hsl(${(k * 30 + now / 20) % 360} 90% 65%)`; ctx.beginPath(); ctx.arc(cx + Math.cos(a) * R, cy + Math.sin(a) * R, 3, 0, 6.28); ctx.fill()
    }
    // portada de la Feria: siluetas de bombillas que parpadean
    const pw = Math.min(W * 0.62, 260), px = W / 2 - pw / 2, pb = H * 0.56, pt = H * 0.2
    const bulbs = (pts, step) => {
      for (let i = 0; i < pts.length - 1; i++) {
        const [x1, y1] = pts[i], [x2, y2] = pts[i + 1], n = Math.max(1, Math.floor(Math.hypot(x2 - x1, y2 - y1) / step))
        for (let k = 0; k < n; k++) {
          const a = k / n, on = (Math.floor(now / 260) + i + k) % 4 !== 0
          ctx.fillStyle = on ? 'rgba(255,226,140,.85)' : 'rgba(255,150,90,.35)'
          ctx.fillRect(x1 + (x2 - x1) * a - 1, y1 + (y2 - y1) * a - 1, 2.2, 2.2)
        }
      }
    }
    const tw = pw / 5
    for (const [cx0, top] of [[px + tw * 0.5, pt + 30], [px + pw / 2, pt], [px + pw - tw * 0.5, pt + 30]]) {
      bulbs([[cx0 - tw * 0.45, pb], [cx0 - tw * 0.45, top + tw], [cx0, top], [cx0 + tw * 0.45, top + tw], [cx0 + tw * 0.45, pb]], 7)
      bulbs([[cx0 - tw * 0.3, top + tw * 1.3], [cx0 + tw * 0.3, top + tw * 1.3]], 7)
    }
    bulbs([[px + tw * 0.95, pb - tw * 1.6], [px + tw * 1.4, pt + tw * 1.4], [px + pw / 2 - tw * 0.45, pt + tw * 1.4]], 7)
    bulbs([[px + pw - tw * 0.95, pb - tw * 1.6], [px + pw - tw * 1.4, pt + tw * 1.4], [px + pw / 2 + tw * 0.45, pt + tw * 1.4]], 7)
  } else if (ph === 1) {
    // paso de palio que cruza despacio por el fondo
    const cyc = 26000, a = (now % cyc) / cyc, pw = 150, x = W + 20 - a * (W + pw + 40), base = H * 0.66
    ctx.save(); ctx.translate(x, base + Math.sin(now / 420) * 1.5)
    ctx.fillStyle = '#3d1352'; ctx.fillRect(0, -26, pw, 26)
    ctx.fillStyle = '#c99a2e'; ctx.fillRect(0, -32, pw, 7); ctx.fillRect(0, -2, pw, 3)
    for (let k = 0; k < 5; k++) { ctx.fillStyle = '#e0b040'; ctx.beginPath(); ctx.arc(14 + k * (pw - 28) / 4, -16, 4, 0, 6.28); ctx.fill() }
    ctx.strokeStyle = '#d9dde6'; ctx.lineWidth = 2
    for (let k = 0; k < 4; k++) { const vx = 8 + k * (pw - 16) / 3; ctx.beginPath(); ctx.moveTo(vx, -32); ctx.lineTo(vx, -100); ctx.stroke() }
    ctx.fillStyle = '#6b1030'; ctx.fillRect(2, -112, pw - 4, 14)
    ctx.fillStyle = '#c99a2e'; for (let k = 0; k < 14; k++) { ctx.beginPath(); ctx.arc(6 + k * (pw - 12) / 13, -97, 3, 0, Math.PI); ctx.fill() }
    ctx.fillRect(2, -114, pw - 4, 3)
    // candelería
    for (let row = 0; row < 3; row++) for (let k = 0; k < 9 - row * 2; k++) {
      const cx = pw / 2 + (k - (8 - row * 2) / 2) * 11, cy = -36 - row * 9, fl = 1 + Math.sin(now / 55 + k * 3 + row) * 0.25
      ctx.fillStyle = '#f2ead8'; ctx.fillRect(cx - 1.5, cy - 8, 3, 8)
      ctx.fillStyle = 'rgba(255,190,80,.3)'; ctx.beginPath(); ctx.arc(cx, cy - 11, 6 * fl, 0, 6.28); ctx.fill()
      ctx.fillStyle = '#ffd36b'; ctx.beginPath(); ctx.ellipse(cx, cy - 11, 1.5, 3 * fl, 0, 0, 6.28); ctx.fill()
    }
    // la Virgen (silueta con manto) bajo el palio
    ctx.fillStyle = '#1b1650'; ctx.beginPath(); ctx.moveTo(pw / 2 - 18, -62); ctx.quadraticCurveTo(pw / 2, -100, pw / 2 + 18, -62); ctx.fill()
    ctx.fillStyle = '#e0b040'; ctx.beginPath(); ctx.arc(pw / 2, -88, 8, Math.PI, 0); ctx.fill()
    ctx.restore()
    // cortejo de nazarenos con cirios
    const y = H * 0.7, sp = 34, off = (now / 40) % sp
    for (let i = -1; i * sp < W + sp; i++) {
      const x = i * sp + off, purple = i % 3 === 0
      ctx.fillStyle = purple ? '#4b1f6b' : '#121016'
      ctx.beginPath(); ctx.moveTo(x - 9, y + 26); ctx.lineTo(x - 6, y - 4); ctx.lineTo(x, y - 30); ctx.lineTo(x + 6, y - 4); ctx.lineTo(x + 9, y + 26); ctx.fill()
      ctx.fillStyle = '#f2ead8'; ctx.fillRect(x + 8, y - 6, 3, 22)
      const fl = 1 + Math.sin(now / 60 + i * 2) * 0.25
      ctx.fillStyle = 'rgba(255,190,80,.35)'; ctx.beginPath(); ctx.arc(x + 9.5, y - 10, 9 * fl, 0, 6.28); ctx.fill()
      ctx.fillStyle = '#ffd36b'; ctx.beginPath(); ctx.ellipse(x + 9.5, y - 10, 2, 4 * fl, 0, 0, 6.28); ctx.fill()
    }
    // incienso
    for (let k = 0; k < 5; k++) {
      const a = ((now / 9000 + k / 5) % 1)
      ctx.fillStyle = `rgba(220,210,240,${0.08 * (1 - a)})`; ctx.beginPath(); ctx.ellipse(W * (0.1 + k * 0.2) + a * 30, H * (0.72 - a * 0.4), 40 + a * 40, 18 + a * 12, 0, 0, 6.28); ctx.fill()
    }
  }
  if (ph === 2) {
    // luna y su reflejo en el Guadiana
    const mx = W * 0.86, my = H * 0.17, deck = H * 0.6
    ctx.fillStyle = 'rgba(255,246,208,.12)'; ctx.beginPath(); ctx.arc(mx, my, 34, 0, 6.28); ctx.fill()
    ctx.fillStyle = '#fff6d0'; ctx.beginPath(); ctx.arc(mx, my, 16, 0, 6.28); ctx.fill()
    ctx.fillStyle = 'rgba(200,190,150,.35)'; ctx.beginPath(); ctx.arc(mx - 5, my - 3, 3, 0, 6.28); ctx.arc(mx + 5, my + 5, 2.4, 0, 6.28); ctx.fill()
    for (let k = 0; k < 9; k++) {
      const y = deck + 14 + k * 11, w = 26 - k * 1.5 + Math.sin(now / 300 + k) * 8
      ctx.fillStyle = `rgba(255,246,208,${0.35 - k * 0.03})`; ctx.fillRect(mx - w / 2 + Math.sin(now / 500 + k * 1.7) * 4, y, w, 2)
    }
  }
  // fuegos de ambiente
  for (const f of ambient) {
    const a = (now - f.at) / 1400; if (a < 0 || a > 1) continue
    for (let k = 0; k < 14; k++) {
      const ang = k / 14 * 6.28, d = f.r * Math.sqrt(a)
      ctx.globalAlpha = (1 - a) * 0.8; ctx.fillStyle = `hsl(${f.hue} 90% 65%)`
      ctx.beginPath(); ctx.arc(f.x * W + Math.cos(ang) * d, f.y * H + Math.sin(ang) * d + a * a * 20, 2, 0, 6.28); ctx.fill()
    }
    ctx.globalAlpha = 1
  }
}

function drawClock(ctx, cx, cy, R, ph, now, strikeAt, cuarto) {
  const frame = ['#f4c430', '#b88a3a', '#dfe8f5'][Math.min(ph, 2)]
  const sw = strikeAt != null ? Math.sin((now - strikeAt) / 70) * Math.exp(-(now - strikeAt) / 300) * (cuarto ? 1.5 : 3) : 0
  cx += sw
  // campanitas a los lados
  for (const s of [-1, 1]) {
    ctx.save(); ctx.translate(cx + s * (R + 12), cy - R * 0.2); ctx.rotate(-s * sw * 0.08)
    ctx.fillStyle = cuarto && strikeAt != null && now - strikeAt < 300 ? '#ffffff' : '#e0b040'
    ctx.beginPath(); ctx.moveTo(-7, 6); ctx.quadraticCurveTo(-6, -8, 0, -8); ctx.quadraticCurveTo(6, -8, 7, 6); ctx.closePath(); ctx.fill()
    ctx.fillStyle = '#7a5a1a'; ctx.beginPath(); ctx.arc(0, 7, 2, 0, 6.28); ctx.fill()
    ctx.restore()
  }
  // esfera
  ctx.fillStyle = frame; ctx.beginPath(); ctx.arc(cx, cy, R + 4, 0, 6.28); ctx.fill()
  ctx.fillStyle = '#fffaf0'; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 6.28); ctx.fill()
  ctx.fillStyle = '#3a2a1a'
  for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; ctx.beginPath(); ctx.arc(cx + Math.sin(a) * R * 0.8, cy - Math.cos(a) * R * 0.8, k % 3 ? 1.3 : 2.4, 0, 6.28); ctx.fill() }
  return frame
}
function drawHands(ctx, cx, cy, R, minuteFrac) {
  ctx.strokeStyle = '#2a1a10'; ctx.lineCap = 'round'
  const am = -minuteFrac * Math.PI / 30, ah = am / 12
  ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.sin(ah) * R * 0.5, cy - Math.cos(ah) * R * 0.5); ctx.stroke()
  ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.sin(am) * R * 0.78, cy - Math.cos(am) * R * 0.78); ctx.stroke()
  ctx.fillStyle = '#d62839'; ctx.beginPath(); ctx.arc(cx, cy, 2.5, 0, 6.28); ctx.fill()
}

function drawGrape(ctx, x, y, s, kind) {
  if (kind === 'cuarto') {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s)
    ctx.fillStyle = 'rgba(207,214,226,.95)'
    ctx.beginPath(); ctx.moveTo(-11, 7); ctx.quadraticCurveTo(-10, -12, 0, -12); ctx.quadraticCurveTo(10, -12, 11, 7); ctx.closePath(); ctx.fill()
    ctx.fillStyle = '#8b93a3'; ctx.beginPath(); ctx.arc(0, 9, 3, 0, 6.28); ctx.fill()
    ctx.strokeStyle = '#ff4d5e'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, -1, 16, 0, 6.28); ctx.moveTo(-11, -12); ctx.lineTo(11, 10); ctx.stroke()
    ctx.restore(); return
  }
  const gold = kind === 'gold', R = 13 * s
  if (gold) { ctx.shadowColor = '#ffd23f'; ctx.shadowBlur = 18 }
  const g = ctx.createRadialGradient(x - R * 0.35, y - R * 0.35, R * 0.1, x, y, R)
  g.addColorStop(0, gold ? '#fff6b0' : '#e9ffb0'); g.addColorStop(0.5, gold ? '#f4c430' : '#a8d84e'); g.addColorStop(1, gold ? '#b8860b' : '#5e9a22')
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, R, 0, 6.28); ctx.fill(); ctx.shadowBlur = 0
  ctx.lineWidth = 2; ctx.strokeStyle = gold ? '#7a5200' : '#2f5410'; ctx.stroke()
  ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.beginPath(); ctx.ellipse(x - R * 0.35, y - R * 0.4, R * 0.25, R * 0.15, -0.6, 0, 6.28); ctx.fill()
  ctx.strokeStyle = '#6b4a1e'; ctx.lineWidth = 2 * s; ctx.beginPath(); ctx.moveTo(x, y - R); ctx.quadraticCurveTo(x + 2 * s, y - R - 5 * s, x + 5 * s, y - R - 6 * s); ctx.stroke()
}

// ---------- chibis ----------
const SKIN = '#ffd9be', LINE = '#5a3a2a'
function drawChibi(ctx, x, y, r, o) {
  const car = o.who === 'car', ph = o.ph, fin = ph === 3, look = Math.min(ph, 2)
  const hair = car ? '#1f140e' : '#3b2618'
  ctx.save(); ctx.translate(x, y + Math.sin(o.now / 300 + (car ? 1.5 : 0)) * 1.5 - (o.bounce || 0) * r * 0.1)
  if (o.choke > 0) ctx.translate(Math.sin(o.now / 25) * 3 * o.choke, 0)
  // --- detrás
  if (car && look === 1) {
    ctx.fillStyle = '#6b3a1e'
    ctx.beginPath(); ctx.moveTo(-r * 0.75, -r * 0.55); ctx.quadraticCurveTo(-r * 0.9, -r * 1.75, 0, -r * 1.85); ctx.quadraticCurveTo(r * 0.9, -r * 1.75, r * 0.75, -r * 0.55); ctx.fill()
    ctx.fillStyle = 'rgba(12,8,14,.88)'
    ctx.beginPath(); ctx.moveTo(0, -r * 1.8); ctx.quadraticCurveTo(-r * 1.5, -r * 1.2, -r * 1.45, r * 2.4); ctx.lineTo(r * 1.45, r * 2.4); ctx.quadraticCurveTo(r * 1.5, -r * 1.2, 0, -r * 1.8); ctx.fill()
    ctx.fillStyle = 'rgba(255,255,255,.12)'
    for (let k = 0; k < 8; k++) { ctx.beginPath(); ctx.arc(-r * 1.2 + k * r * 0.34, r * 0.6 + (k % 2) * 8, 3, 0, 6.28); ctx.fill() }
    ctx.strokeStyle = 'rgba(190,120,70,.8)'; ctx.lineWidth = 2
    ctx.beginPath(); ctx.moveTo(-r * 0.6, -r * 0.7); ctx.quadraticCurveTo(-r * 0.75, -r * 1.6, 0, -r * 1.7); ctx.quadraticCurveTo(r * 0.75, -r * 1.6, r * 0.6, -r * 0.7); ctx.stroke()
    for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.arc(k * r * 0.22, -r * 1.35 + Math.abs(k) * r * 0.1, r * 0.07, 0, 6.28); ctx.stroke() }
  }
  if (car) { ctx.fillStyle = hair; rr(ctx, -r * 1.1, -r * 0.6, r * 2.2, r * 2.0, r * 0.6); ctx.fill() }
  // --- cuerpo
  const body = car ? ['#d62839', '#15121a', '#d4a72c'][look] : ['#3d3d4a', '#16161c', '#1f3a6b'][look]
  ctx.fillStyle = body
  ctx.beginPath(); ctx.moveTo(-r * 0.55, r * 0.78); ctx.quadraticCurveTo(-r * 0.95, r * 0.9, -r * 0.95, r * 1.6); ctx.lineTo(-r * 1.0, r * 2.6); ctx.lineTo(r * 1.0, r * 2.6); ctx.lineTo(r * 0.95, r * 1.6); ctx.quadraticCurveTo(r * 0.95, r * 0.9, r * 0.55, r * 0.78); ctx.closePath(); ctx.fill()
  ctx.save(); ctx.clip()
  if (car && look === 0) { ctx.fillStyle = '#fff'; for (let yy = 0; yy < 5; yy++) for (let xx = 0; xx < 6; xx++) { ctx.beginPath(); ctx.arc(-r + xx * r * 0.4 + (yy % 2) * r * 0.2, r * 0.95 + yy * r * 0.38, r * 0.07, 0, 6.28); ctx.fill() } }
  if (car && look === 2) { for (let k = 0; k < 14; k++) { ctx.fillStyle = `rgba(255,255,255,${0.3 + 0.7 * Math.abs(Math.sin(o.now / 200 + k))})`; ctx.fillRect(-r + ((k * 37) % 20) / 10 * r, r * 0.9 + ((k * 13) % 16) / 10 * r, 2, 2) } }
  if (!car) {
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(-r * 0.3, r * 0.78); ctx.lineTo(0, r * 1.35); ctx.lineTo(r * 0.3, r * 0.78); ctx.fill()
    if (look === 0) { ctx.fillStyle = '#b3172e'; ctx.fillRect(-r, r * 1.75, r * 2, r * 0.22) }
    if (look === 1) { ctx.fillStyle = '#111'; ctx.beginPath(); ctx.moveTo(-r * 0.07, r * 0.85); ctx.lineTo(r * 0.07, r * 0.85); ctx.lineTo(r * 0.1, r * 1.3); ctx.lineTo(0, r * 1.4); ctx.lineTo(-r * 0.1, r * 1.3); ctx.fill() }
    if (look === 2) { ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.lineWidth = 2; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(-r, r * (1.5 + k * 0.18)); ctx.lineTo(r, r * (1.5 + k * 0.18)); ctx.stroke() } }
  }
  ctx.restore()
  if (!car && look === 1) { // medalla de hermandad
    ctx.strokeStyle = '#b3172e'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-r * 0.45, r * 0.85); ctx.lineTo(0, r * 1.45); ctx.lineTo(r * 0.45, r * 0.85); ctx.stroke()
    ctx.strokeStyle = '#e0b040'; ctx.lineWidth = 1; ctx.stroke()
    ctx.fillStyle = '#e0b040'; ctx.beginPath(); ctx.arc(0, r * 1.55, r * 0.13, 0, 6.28); ctx.fill()
  }
  if (!car && look === 2) { // pajarita LED
    const hue = (o.now / 4) % 360
    ctx.shadowColor = `hsl(${hue} 100% 60%)`; ctx.shadowBlur = 12; ctx.fillStyle = `hsl(${hue} 100% 60%)`
    ctx.beginPath(); ctx.moveTo(0, r * 0.88); ctx.lineTo(-r * 0.3, r * 0.74); ctx.lineTo(-r * 0.3, r * 1.04); ctx.closePath(); ctx.moveTo(0, r * 0.88); ctx.lineTo(r * 0.3, r * 0.74); ctx.lineTo(r * 0.3, r * 1.04); ctx.closePath(); ctx.fill()
    ctx.shadowBlur = 0; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, r * 0.88, r * 0.06, 0, 6.28); ctx.fill()
  }
  // brazos
  const sleeve = body
  const arm = (side, raised) => {
    ctx.fillStyle = sleeve
    ctx.save(); ctx.translate(side * r * 0.82, r * 1.05); ctx.rotate(side * (raised ? -2.4 : 0.25))
    rr(ctx, -r * 0.16, 0, r * 0.32, r * 0.6, r * 0.16); ctx.fill()
    ctx.fillStyle = SKIN; ctx.beginPath(); ctx.arc(0, r * 0.62, r * 0.15, 0, 6.28); ctx.fill()
    ctx.restore()
  }
  arm(-1, fin && car); arm(1, fin && !car)
  if (fin) { // copa de cava
    const gx = (car ? -1 : 1) * r * 1.35, gy = r * 0.15
    ctx.fillStyle = 'rgba(255,236,150,.9)'; ctx.beginPath(); ctx.moveTo(gx - 6, gy - 16); ctx.lineTo(gx + 6, gy - 16); ctx.lineTo(gx + 3, gy); ctx.lineTo(gx - 3, gy); ctx.fill()
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx, gy + 9); ctx.moveTo(gx - 4, gy + 9); ctx.lineTo(gx + 4, gy + 9); ctx.stroke()
  }
  if (!car && look === 1) { // cirio
    const cx = r * 1.05
    ctx.fillStyle = '#f2ead8'; ctx.fillRect(cx - r * 0.09, -r * 0.4, r * 0.18, r * 1.95)
    const fl = 1 + Math.sin(o.now / 50) * 0.2
    ctx.fillStyle = 'rgba(255,190,80,.35)'; ctx.beginPath(); ctx.arc(cx, -r * 0.55, r * 0.3 * fl, 0, 6.28); ctx.fill()
    ctx.fillStyle = '#ffcf4a'; ctx.beginPath(); ctx.ellipse(cx, -r * 0.55, r * 0.07, r * 0.16 * fl, 0, 0, 6.28); ctx.fill()
    ctx.fillStyle = SKIN; ctx.beginPath(); ctx.arc(cx, r * 1.2, r * 0.15, 0, 6.28); ctx.fill()
  }
  // --- cabeza + mofletes (contorno y relleno)
  const c = o.cheeks, cR = r * (0.12 + 0.28 * c), cX = r * (0.64 + 0.24 * c), cY = r * 0.34
  const shape = () => {
    ctx.beginPath(); ctx.ellipse(0, 0, r * 1.04, r * 0.98, 0, 0, 6.28)
    if (c > 0.04) { ctx.moveTo(-cX + cR, cY); ctx.arc(-cX, cY, cR, 0, 6.28); ctx.moveTo(cX + cR, cY); ctx.arc(cX, cY, cR, 0, 6.28) }
  }
  shape(); ctx.lineWidth = 3; ctx.strokeStyle = LINE; ctx.stroke(); ctx.fillStyle = SKIN; ctx.fill()
  if (o.choke > 0) { ctx.fillStyle = `rgba(230,60,60,${0.35 * o.choke})`; ctx.fill() }
  // pelo delantero
  ctx.fillStyle = hair
  if (car) {
    ctx.beginPath(); ctx.moveTo(-r * 1.05, r * 0.15); ctx.bezierCurveTo(-r * 1.15, -r * 1.15, r * 1.15, -r * 1.2, r * 1.05, r * 0.2)
    ctx.quadraticCurveTo(r * 0.85, -r * 0.45, r * 0.1, -r * 0.5); ctx.quadraticCurveTo(-r * 0.55, -r * 0.45, -r * 0.8, -r * 0.1); ctx.closePath(); ctx.fill()
  } else {
    ctx.beginPath(); ctx.moveTo(-r * 1.02, -r * 0.05); ctx.bezierCurveTo(-r * 1.1, -r * 1.1, r * 1.1, -r * 1.2, r * 1.03, -r * 0.05)
    ctx.quadraticCurveTo(r * 0.75, -r * 0.3, r * 0.5, -r * 0.48); ctx.quadraticCurveTo(r * 0.25, -r * 0.3, 0, -r * 0.52)
    ctx.quadraticCurveTo(-r * 0.3, -r * 0.32, -r * 0.55, -r * 0.48); ctx.quadraticCurveTo(-r * 0.8, -r * 0.3, -r * 1.02, -r * 0.05); ctx.fill()
    ctx.beginPath(); ctx.moveTo(-r * 0.1, -r * 0.9); ctx.quadraticCurveTo(r * 0.1, -r * 1.35, r * 0.45, -r * 1.05); ctx.quadraticCurveTo(r * 0.2, -r * 1.0, r * 0.15, -r * 0.85); ctx.fill()
  }
  // ojos
  const ex = r * 0.38, ey = r * 0.04
  ctx.fillStyle = '#2a1a14'; ctx.strokeStyle = '#2a1a14'; ctx.lineWidth = 2.5; ctx.lineCap = 'round'
  for (const s of [-1, 1]) {
    const X = s * ex
    if (o.choke > 0.3) { ctx.beginPath(); ctx.moveTo(X - r * 0.12, ey - r * 0.1); ctx.lineTo(X + s * r * 0.02, ey); ctx.lineTo(X - r * 0.12 * 1, ey + r * 0.1); if (s > 0) { ctx.moveTo(X + r * 0.12, ey - r * 0.1); ctx.lineTo(X - r * 0.02, ey); ctx.lineTo(X + r * 0.12, ey + r * 0.1) } ctx.stroke() }
    else if (o.happy) { ctx.beginPath(); ctx.arc(X, ey + r * 0.06, r * 0.12, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke() }
    else if (o.blink) { ctx.beginPath(); ctx.moveTo(X - r * 0.11, ey); ctx.lineTo(X + r * 0.11, ey); ctx.stroke() }
    else {
      ctx.beginPath(); ctx.ellipse(X, ey, r * 0.13, r * 0.17, 0, 0, 6.28); ctx.fill()
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(X - r * 0.04, ey - r * 0.06, r * 0.05, 0, 6.28); ctx.fill(); ctx.fillStyle = '#2a1a14'
      if (car) { ctx.beginPath(); ctx.moveTo(X + s * r * 0.1, ey - r * 0.13); ctx.lineTo(X + s * r * 0.2, ey - r * 0.22); ctx.stroke() }
    }
  }
  // coloretes
  ctx.fillStyle = 'rgba(255,120,140,.45)'
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * r * 0.6, r * 0.3, r * 0.15, r * 0.09, 0, 0, 6.28); ctx.fill() }
  // boca
  const my = r * 0.45, open = Math.max(o.open, o.choke * 0.7)
  if (open > 0.05) {
    ctx.fillStyle = '#6b1a22'; ctx.beginPath(); ctx.ellipse(0, my, r * 0.15 * (0.6 + 0.4 * open), r * 0.2 * open + 1, 0, 0, 6.28); ctx.fill()
    ctx.fillStyle = '#ff8a9a'; ctx.beginPath(); ctx.ellipse(0, my + r * 0.1 * open, r * 0.09, r * 0.06 * open, 0, 0, 6.28); ctx.fill()
  } else if (c > 0.04) {
    const k = Math.abs(Math.sin(o.now / 70))
    ctx.fillStyle = '#6b1a22'; ctx.beginPath(); ctx.ellipse(0, my, r * 0.07, r * 0.03 + r * 0.04 * k, 0, 0, 6.28); ctx.fill()
  } else {
    ctx.strokeStyle = '#6b1a22'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(0, my - r * 0.08, r * 0.14, 0.3, Math.PI - 0.3); ctx.stroke()
  }
  // --- complementos de cabeza
  if (car) {
    ctx.strokeStyle = look === 2 ? '#f4c430' : look === 1 ? '#f5f1e6' : '#f4c430'; ctx.lineWidth = 2.5
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(s * r * 1.02, r * 0.45, r * (look === 1 ? 0.06 : 0.13), 0, 6.28); look === 1 ? (ctx.fillStyle = '#f5f1e6', ctx.fill()) : ctx.stroke() }
    if (look === 0) { // flor de flamenca
      const fx = -r * 0.72, fy = -r * 0.72
      ctx.fillStyle = '#2e8b3e'; ctx.beginPath(); ctx.ellipse(fx - r * 0.25, fy + r * 0.12, r * 0.18, r * 0.08, 0.5, 0, 6.28); ctx.fill()
      ctx.fillStyle = '#e0102a'
      for (let k = 0; k < 6; k++) { const a = k / 6 * 6.28; ctx.beginPath(); ctx.arc(fx + Math.cos(a) * r * 0.15, fy + Math.sin(a) * r * 0.15, r * 0.14, 0, 6.28); ctx.fill() }
      ctx.fillStyle = '#ff5a6e'; ctx.beginPath(); ctx.arc(fx, fy, r * 0.12, 0, 6.28); ctx.fill()
    }
    if (look === 2) { // tiara
      ctx.fillStyle = '#f4c430'; ctx.beginPath(); ctx.moveTo(-r * 0.5, -r * 0.72)
      for (let k = 0; k <= 4; k++) { ctx.lineTo(-r * 0.5 + k * r * 0.25, -r * (k % 2 ? 1.12 : 0.95)); ctx.lineTo(-r * 0.5 + (k + 0.5) * r * 0.25, -r * 0.8) }
      ctx.lineTo(r * 0.5, -r * 0.72); ctx.closePath(); ctx.fill()
      ctx.fillStyle = '#ff5a8e'; ctx.beginPath(); ctx.arc(0, -r * 0.92, r * 0.07, 0, 6.28); ctx.fill()
    }
  } else {
    if (look === 0) { // sombrero cordobés
      ctx.save(); ctx.translate(0, -r * 0.72); ctx.rotate(-0.08)
      ctx.fillStyle = '#1d1d22'; ctx.beginPath(); ctx.ellipse(0, 0, r * 1.3, r * 0.22, 0, 0, 6.28); ctx.fill()
      ctx.fillRect(-r * 0.55, -r * 0.55, r * 1.1, r * 0.55); ctx.beginPath(); ctx.ellipse(0, -r * 0.55, r * 0.55, r * 0.1, 0, 0, 6.28); ctx.fill()
      ctx.fillStyle = '#8a1a1a'; ctx.fillRect(-r * 0.55, -r * 0.18, r * 1.1, r * 0.12)
      ctx.restore()
    }
    if (look === 2) { // gorro de fiesta
      ctx.save(); ctx.translate(r * 0.15, -r * 0.8); ctx.rotate(0.22)
      ctx.fillStyle = '#ff5a8e'; ctx.beginPath(); ctx.moveTo(-r * 0.38, 0); ctx.lineTo(r * 0.38, 0); ctx.lineTo(0, -r * 0.95); ctx.closePath(); ctx.fill()
      ctx.save(); ctx.clip(); ctx.fillStyle = '#ffe066'; for (let k = 0; k < 4; k++) ctx.fillRect(-r, -r * 0.2 - k * r * 0.26, r * 2, r * 0.09); ctx.restore()
      ctx.fillStyle = '#7fd3ff'; ctx.beginPath(); ctx.arc(0, -r * 0.97, r * 0.11, 0, 6.28); ctx.fill()
      ctx.restore()
    }
  }
  ctx.restore()
}

function bubble(ctx, x, y, txt, W, alpha) {
  ctx.font = 'bold 13px system-ui'
  const w = Math.min(W - 12, ctx.measureText(txt).width + 18), h = 26
  const bx = Math.max(6, Math.min(W - 6 - w, x - w / 2))
  ctx.globalAlpha = alpha
  ctx.fillStyle = '#fff'; rr(ctx, bx, y - h, w, h, 12); ctx.fill()
  ctx.beginPath(); ctx.moveTo(x - 6, y - 1); ctx.lineTo(x + 6, y - 1); ctx.lineTo(x, y + 8); ctx.fill()
  ctx.fillStyle = '#2a1a3a'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, bx + w / 2, y - h / 2, w - 10)
  ctx.globalAlpha = 1
}
function card(ctx, W, y, small, big, alpha, col = '#ffe066') {
  ctx.globalAlpha = alpha
  ctx.font = 'bold 21px system-ui'
  const w = Math.min(W - 20, Math.max(200, ctx.measureText(big).width + 36))
  ctx.fillStyle = 'rgba(10,8,30,.6)'; rr(ctx, W / 2 - w / 2, y - 34, w, 68, 16); ctx.fill()
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
  ctx.fillStyle = col; ctx.font = 'bold 12px system-ui'; ctx.fillText(small, W / 2, y - 14)
  ctx.fillStyle = '#fff'; ctx.font = 'bold 21px system-ui'; ctx.fillText(big, W / 2, y + 10, w - 16)
  ctx.globalAlpha = 1
}

// ---------- escena final: de 2026 a 2027 ----------
// Tras el resumen: el 6 tiembla y se cae, entra el 7 de golpe, brindis de los dos, fuegos y deseos.
// Toca para seguir (a partir de 4 s); sigue sola a los 13 s.
const WISHES = ['🏠 Las llaves de la casa nueva', '🍀 Salud y mucha suerte', '🎉 Más planes del Team Piñita', '🍍 ¡Y que Piñita nos dure!']
export function YearEnd({ score, nameL = 'Alvarito', nameR = 'Carmen', onDone }) {
  const ref = useRef(null)
  const doneRef = useRef(false)
  const [canGo, setCanGo] = useState(false)
  const finish = () => { if (!doneRef.current) { doneRef.current = true; onDone() } }
  useEffect(() => {
    const t1 = setTimeout(() => setCanGo(true), 4000), t2 = setTimeout(finish, 13000)
    return () => { clearTimeout(t1); clearTimeout(t2) }
  }, [])
  useEffect(() => {
    const cv = ref.current, ctx = cv.getContext('2d'), dpr = Math.min(2, window.devicePixelRatio || 1)
    const W = cv.clientWidth, H = cv.clientHeight
    cv.width = W * dpr; cv.height = H * dpr; ctx.scale(dpr, dpr)
    const logo = new Image(); logo.src = '/logo.svg'
    const rs = makeRng(2027)
    const stars = Array.from({ length: 90 }, () => ({ x: rs.next(), y: rs.next() * 0.7, s: rs.next() < 0.2 ? 2 : 1, p: rs.next() * 6 }))
    const fw = [], confetti = []
    const t0 = performance.now()
    const DROP = 1500, LAND = 2500
    let boomed = false, clinked = false, bellDone = false, lastFw = 0
    const big = Math.min(W * 0.27, H * 0.17, 110)
    const r = Math.max(30, Math.min(W * 0.12, H * 0.085, 50))
    const firework = (now, x, y, hue, n = 36, R = 90) => fw.push({ at: now, x, y, hue, n, R })
    let raf
    const loop = () => {
      const now = performance.now() - t0
      const AC = audioCtx()
      if (!bellDone) { bellDone = true; if (AC) bell(AC, AC.currentTime + 0.05, 196, 0.3, 2.6) }
      // cielo
      const g = ctx.createLinearGradient(0, 0, 0, H)
      const k = Math.min(1, Math.max(0, (now - LAND) / 1500))
      g.addColorStop(0, '#050b1f'); g.addColorStop(0.6, k ? `rgb(${20 + 40 * k},${20 + 10 * k},${60 + 30 * k})` : '#141a40'); g.addColorStop(1, `rgb(${40 + 80 * k},${25 + 20 * k},${70 + 20 * k})`)
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H)
      for (const st of stars) { ctx.globalAlpha = 0.3 + 0.5 * Math.abs(Math.sin(now / 600 + st.p)); ctx.fillStyle = '#fff'; ctx.fillRect(st.x * W, st.y * H, st.s, st.s) }
      ctx.globalAlpha = 1
      // fuegos
      if (now > LAND && now - lastFw > 380 && now < 12500) { lastFw = now; firework(now, W * (0.12 + rs.next() * 0.76), H * (0.08 + rs.next() * 0.3), rs.next() * 360, 30, 60 + rs.next() * 50); if (AC && rs.next() < 0.6) pop(AC, false) }
      for (const f of fw) {
        const a = (now - f.at) / 1600; if (a < 0 || a > 1) continue
        for (let i = 0; i < f.n; i++) {
          const ang = i / f.n * 6.28, d = f.R * (1 - Math.pow(1 - a, 3))
          ctx.globalAlpha = (1 - a); ctx.fillStyle = `hsl(${(f.hue + i * 4) % 360} 95% ${60 + 20 * (1 - a)}%)`
          ctx.beginPath(); ctx.arc(f.x + Math.cos(ang) * d, f.y + Math.sin(ang) * d + a * a * 30, 2.4 * (1 - a * 0.5), 0, 6.28); ctx.fill()
        }
      }
      ctx.globalAlpha = 1
      // número del año
      const cy = H * 0.36
      ctx.font = `900 ${big}px system-ui`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'
      const wBase = ctx.measureText('202').width, wD = ctx.measureText('7').width, x0 = W / 2 - (wBase + wD) / 2
      const gold = (y) => { const gr = ctx.createLinearGradient(0, y - big / 2, 0, y + big / 2); gr.addColorStop(0, '#fff6b0'); gr.addColorStop(0.5, '#ffd23f'); gr.addColorStop(1, '#e08a1e'); return gr }
      const glow = 18 + (now > LAND ? 14 * Math.abs(Math.sin(now / 300)) : 0)
      ctx.shadowColor = '#ffb300'; ctx.shadowBlur = glow
      ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(80,30,0,.6)'
      ctx.strokeText('202', x0, cy); ctx.fillStyle = gold(cy); ctx.fillText('202', x0, cy)
      // el 6 tiembla y se cae
      if (now < DROP + 1400) {
        const shake = now < DROP ? Math.sin(now / 30) * Math.min(1, now / DROP) * 5 : 0
        const fa = Math.max(0, now - DROP) / 1000
        ctx.save(); ctx.translate(x0 + wBase + wD / 2 + shake + fa * 40, cy + fa * fa * H * 0.9); ctx.rotate(fa * 2.2)
        ctx.globalAlpha = Math.max(0, 1 - fa * 0.6)
        ctx.strokeText('6', -wD / 2, 0); ctx.fillStyle = gold(0); ctx.fillText('6', -wD / 2, 0)
        ctx.restore(); ctx.globalAlpha = 1
      }
      // el 7 entra desde arriba con rebote
      if (now > DROP + 300) {
        const a = Math.min(1, (now - DROP - 300) / (LAND - DROP - 300))
        const e = a < 1 ? a * a : 1
        let y = -big + (cy + big) * e
        if (now > LAND) y = cy - Math.abs(Math.sin((now - LAND) / 90)) * Math.exp(-(now - LAND) / 220) * 22
        const sc = now > LAND ? 1 + Math.exp(-(now - LAND) / 200) * 0.35 : 1
        ctx.save(); ctx.translate(x0 + wBase + wD / 2, y); ctx.scale(sc, sc)
        ctx.strokeText('7', -wD / 2, 0); ctx.fillStyle = gold(0); ctx.fillText('7', -wD / 2, 0)
        ctx.restore()
      }
      ctx.shadowBlur = 0
      if (now > LAND && !boomed) {
        boomed = true; sfx.star(); if (AC) pop(AC, true)
        for (let i = 0; i < 5; i++) firework(now + i * 120, W * (0.2 + i * 0.15), H * (0.15 + (i % 2) * 0.12), i * 70, 40, 100)
        for (let i = 0; i < 90; i++) confetti.push({ x: rs.next() * W, y: -10 - rs.next() * H * 0.5, vy: 80 + rs.next() * 110, vx: (rs.next() - 0.5) * 40, rot: rs.next() * 6, vr: (rs.next() - 0.5) * 10, c: ['#ffe066', '#ff5a6e', '#7dffb0', '#7fd3ff', '#ff9de2', '#fff'][i % 6], at: now })
        setTimeout(() => sfx.end(), 500)
      }
      // destello del aterrizaje
      if (now > LAND && now - LAND < 400) { ctx.fillStyle = `rgba(255,250,220,${0.6 * (1 - (now - LAND) / 400)})`; ctx.fillRect(0, 0, W, H) }
      // textos
      ctx.textAlign = 'center'
      if (now < LAND) {
        ctx.font = 'bold 16px system-ui'; ctx.fillStyle = 'rgba(255,255,255,.85)'
        ctx.fillText(now < DROP ? 'Adiós, 2026…' : '¡Y llega…!', W / 2, cy - big * 0.85)
      } else {
        const a = Math.min(1, (now - LAND) / 500)
        ctx.globalAlpha = a; ctx.font = '900 22px system-ui'; ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(60,10,40,.7)'
        ctx.strokeText('¡FELIZ AÑO NUEVO!', W / 2, cy - big * 0.85); ctx.fillStyle = '#fff'; ctx.fillText('¡FELIZ AÑO NUEVO!', W / 2, cy - big * 0.85)
        ctx.font = 'bold 14px system-ui'; ctx.fillStyle = '#ffe066'; ctx.fillText('Team Piñita 🍍', W / 2, cy + big * 0.68)
        ctx.globalAlpha = 1
        ctx.font = 'bold 14px system-ui'
        WISHES.forEach((w, i) => {
          const t = now - LAND - 800 - i * 550; if (t < 0) return
          const al = Math.min(1, t / 300), dy = (1 - al) * 14
          ctx.globalAlpha = al; ctx.fillStyle = 'rgba(0,0,0,.35)'
          const ww = Math.min(W - 30, ctx.measureText(w).width + 24), yy = cy + big * 0.68 + 30 + i * 28 + dy
          rr(ctx, W / 2 - ww / 2, yy - 11, ww, 22, 11); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillText(w, W / 2, yy + 1)
        })
        ctx.globalAlpha = 1
      }
      // los dos brindando y Piñita en medio
      const headY = H - r * 1.6, near = r * 1.7
      const toast = now > LAND + 400 ? Math.max(0, Math.sin((now - LAND - 400) / 260)) : 0
      const lean = toast * r * 0.12
      drawChibi(ctx, W / 2 - near + lean, headY, r, { who: 'alv', ph: 3, now, cheeks: 0, open: now > LAND ? 0.5 : 0, choke: 0, happy: now > LAND, bounce: 0 })
      drawChibi(ctx, W / 2 + near - lean, headY, r, { who: 'car', ph: 3, now, cheeks: 0, open: now > LAND ? 0.5 : 0, choke: 0, happy: now > LAND, bounce: 0 })
      if (toast > 0.95 && !clinked) { clinked = true; sfx.star() }
      if (toast < 0.3) clinked = false
      if (toast > 0.9) { ctx.fillStyle = '#fff6b0'; for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; ctx.beginPath(); ctx.arc(W / 2 + Math.cos(a) * 12, headY + r * 0.05 + Math.sin(a) * 12, 2, 0, 6.28); ctx.fill() } }
      if (logo.complete && logo.naturalWidth && now > LAND + 300) {
        const a = Math.min(1, (now - LAND - 300) / 400), sz = r * 1.05, hop = Math.abs(Math.sin(now / 250)) * 6
        ctx.globalAlpha = a; ctx.drawImage(logo, W / 2 - sz / 2, H - sz - 8 - hop + (1 - a) * 30, sz, sz); ctx.globalAlpha = 1
      }
      ctx.font = 'bold 12px system-ui'; ctx.fillStyle = 'rgba(0,0,0,.5)'
      for (const [nm, x] of [[nameL, W / 2 - near], [nameR, W / 2 + near]]) { const tw = ctx.measureText(nm).width + 14; rr(ctx, x - tw / 2, H - 22, tw, 18, 9); ctx.fill() }
      ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle'; ctx.fillText(nameL, W / 2 - near, H - 13); ctx.fillText(nameR, W / 2 + near, H - 13)
      // confeti
      for (const q of confetti) {
        const dt = (now - q.at) / 1000, y = q.y + q.vy * dt; if (y > H + 10) continue
        ctx.save(); ctx.translate(q.x + q.vx * dt + Math.sin(dt * 4 + q.rot) * 12, y); ctx.rotate(q.rot + q.vr * dt); ctx.fillStyle = q.c; ctx.fillRect(-4, -2.5, 8, 5); ctx.restore()
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [])
  return (
    <div className="uvas-year" onPointerDown={() => canGo && finish()}>
      <canvas ref={ref} className="uvas-canvas" />
      <div className="uvas-year-score">🍇 {Math.round(score).toLocaleString('es-ES')} pts</div>
      {canGo && <button className="uvas-year-go" onClick={finish}>Continuar ▶</button>}
    </div>
  )
}

export default function Uvas({ seed, theme, onFinish }) {
  const canvasRef = useRef(null)
  const [started, setStarted] = useState(false)
  const [hud, setHud] = useState({ score: 0, ate: 0, mult: 1 })
  const [banner, setBanner] = useState(null)
  const [end, setEnd] = useState(null)
  const [year, setYear] = useState(false)
  const planRef = useRef(null)
  if (!planRef.current) planRef.current = buildPlan(seed)
  const TOTAL = planRef.current.total / 1000
  const [left, setLeft] = useState(TOTAL)
  const nameL = theme.left || 'Alvarito', nameR = theme.right || 'Carmen'

  useEffect(() => {
    if (!started) return
    const cv = canvasRef.current
    const ctx = cv.getContext('2d')
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    const W = cv.clientWidth, H = cv.clientHeight
    cv.width = W * dpr; cv.height = H * dpr; ctx.scale(dpr, dpr)
    const plan = buildPlan(seed), { notes, rounds, banners, sounds, rockets } = plan
    const rs = makeRng(seed + 11), rl = makeRng(seed + 3)
    const layers = [0, 1, 2].map(ph => {
      const c = document.createElement('canvas'); c.width = W * dpr; c.height = H * dpr
      const x = c.getContext('2d'); x.scale(dpr, dpr); paintStatic(ph, x, W, H, rs); return c
    })
    // geometría
    const r = Math.max(32, Math.min(W * 0.13, H * 0.09, 54))
    const headY = H - r * 1.75
    const hitY = headY - r * 1.9 - 22
    const laneX = [W * 0.27, W * 0.73]
    const CR = Math.max(20, Math.min(26, H * 0.045)), clockY = 96 + CR
    const S = { score: 0, combo: 0, mult: 1, ate: 0, grapes: 0, perfect: 0, full: 0, cuartos: 0, rockets: 0, done: false }
    for (const n of notes) if (n.kind !== 'cuarto') S.grapes++
    const who = ['alv', 'car']
    const chars = [0, 1].map(() => ({ ate: 0, openAt: -9e9, chokeAt: -9e9, happyUntil: 0, bubble: null }))
    const floats = [], parts = [], flying = [], ringFlash = [-9e9, -9e9], ambient = []
    let rocketsLive = [], callout = null, flashAt = -9e9
    const confetti = []
    let si = 0, bi = 0, ri = -1, roundIdx = -1, lastStrike = null, lastStrikeCuarto = false, nextBlink = 2000
    const t0 = performance.now()
    if (new URLSearchParams(location.search).has('bot')) window.__uvas = { notes, rockets: () => rocketsLive, t0, laneX, hitY } // solo para pruebas automáticas
    const push = () => setHud({ score: S.score, ate: S.ate, mult: S.mult })
    const multOf = (c) => (c >= 36 ? 3 : c >= 24 ? 2.5 : c >= 14 ? 2 : c >= 6 ? 1.5 : 1)
    const float = (x, y, txt, col, size = 20) => floats.push({ x, y, txt, col, size, at: performance.now() - t0 })
    const burst = (x, y, cols, n = 12, sp = 1) => { const at = performance.now() - t0; for (let k = 0; k < n; k++) { const a = Math.random() * 6.28, v = (1 + Math.random() * 3) * sp; parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1, at, c: cols[k % cols.length] }) } }
    const say = (lane, txt, ms = 1700) => { chars[lane].bubble = { txt, at: performance.now() - t0, until: performance.now() - t0 + ms } }
    const pick = (arr) => arr[Math.floor(rl.next() * arr.length)]
    const breakCombo = () => { if (S.combo) { S.combo = 0; S.mult = 1 } }

    function judge(lane, now) {
      let best = null, bd = 1e9
      for (const n of notes) {
        if (n.res || n.lane !== lane) continue
        const d = Math.abs(now - n.t)
        if (d <= WIN.ok && d < bd) { bd = d; best = n }
        if (n.t - now > WIN.ok) break
      }
      ringFlash[lane] = now
      if (!best) { breakCombo(); S.score = Math.max(0, S.score - 10); float(laneX[lane], hitY - 30, 'fuera de compás', '#ff9aa5', 14); sfx.tap(); push(); return }
      if (best.kind === 'cuarto') {
        best.res = 'cuarto'; S.cuartos++; breakCombo(); S.score = Math.max(0, S.score - 120)
        chars[lane].chokeAt = now; float(laneX[lane], hitY - 30, '−120 ¡cuartos!', '#ff6b6b'); say(lane, pick(CUARTO), 1200); sfx.bad(); push(); return
      }
      const grade = bd <= WIN.perfect ? 'perfect' : bd <= WIN.good ? 'good' : 'ok'
      best.res = grade
      const oldMult = S.mult
      S.combo++; S.mult = multOf(S.combo); S.ate++; chars[lane].ate++
      if (S.mult > oldMult) { callout = { txt: `¡RACHA x${S.mult}!`, at: now }; sfx.level() }
      if (grade === 'perfect') S.perfect++
      const base = { perfect: 100, good: 70, ok: 40 }[grade] * (best.kind === 'gold' ? 2.5 : 1)
      const pts = Math.round(base * S.mult)
      S.score += pts
      const label = { perfect: '¡PERFECTA!', good: '¡BIEN!', ok: 'JUSTITA' }[grade]
      float(laneX[lane], hitY - 30, `${label} +${pts}`, grade === 'perfect' ? '#ffe066' : grade === 'good' ? '#7dffb0' : '#9fd8ff', grade === 'perfect' ? 19 : 16)
      flying.push({ lane, at: now, kind: best.kind })
      burst(laneX[lane], hitY, best.kind === 'gold' ? ['#ffd23f', '#fff6a0'] : ['#b6e35a', '#e9ffb0', '#fff'], best.kind === 'gold' ? 18 : 8)
      const AC = audioCtx(); if (AC) chomp(AC)
      best.kind === 'gold' ? sfx.star() : sfx.good()
      push()
    }
    function onDown(e) {
      if (S.done) return
      const rc = cv.getBoundingClientRect(), px = e.clientX - rc.left, py = e.clientY - rc.top
      const now = performance.now() - t0
      if (now >= plan.fwAt - 300) {
        let best = null, bd = 56
        for (const k of rocketsLive) {
          if (k.boom) continue
          const d = Math.hypot(px - k.x, py - k.y)
          if (d < bd) { bd = d; best = k }
        }
        if (!best) { sfx.tap(); return }
        best.boom = now; best.hit = true; S.rockets++
        const pts = best.gold ? 200 : 80; S.score += pts
        float(best.x, best.y - 20, `+${pts}`, best.gold ? '#ffe066' : '#fff')
        burst(best.x, best.y, best.gold ? ['#ffd23f', '#fff6a0', '#ff9de2'] : [`hsl(${best.hue} 95% 65%)`, `hsl(${(best.hue + 40) % 360} 95% 70%)`, '#fff'], best.gold ? 40 : 28, 2.2)
        const AC = audioCtx(); if (AC) pop(AC, best.gold)
        best.gold && sfx.star(); push(); return
      }
      judge(px < W / 2 ? 0 : 1, now)
    }
    cv.addEventListener('pointerdown', onDown)

    let raf, lastSec = TOTAL
    const loop = () => {
      const now = performance.now() - t0
      const secLeft = Math.max(0, TOTAL - now / 1000)
      if (Math.ceil(secLeft) !== lastSec) { lastSec = Math.ceil(secLeft); setLeft(secLeft) }
      // sonidos programados con antelación (para ir clavados con la animación)
      const AC = audioCtx()
      while (si < sounds.length && sounds[si].t - now < 120) {
        const s = sounds[si++]
        if (AC && s.t - now > -60) {
          const when = AC.currentTime + Math.max(0, (s.t - now) / 1000)
          if (s.type === 'strike') bell(AC, when, [196, 174.6, 220][s.ph], 0.28, 2.6)
          else { bell(AC, when, 784, 0.1, 0.9); bell(AC, when + 0.22, 659, 0.1, 0.9) }
        }
      }
      for (const s of sounds) { if (s.t > now) break; if (s.t > now - 40 && !s.seen) { s.seen = true; lastStrike = s.t; lastStrikeCuarto = s.type === 'cuarto' } }
      while (bi < banners.length && banners[bi].at <= now) {
        const b = banners[bi++]
        setBanner({ ...PHASES[b.i], i: b.i }); if (b.i) sfx.level()
        setTimeout(() => setBanner(null), 2200)
        if (b.i === 3) { chars.forEach(c => (c.happyUntil = now + 15000)); say(0, '¡Feliz año, Team Piñita!', 2600); setTimeout(() => say(1, '¡Por la casa nueva! 🥂', 2600), 900) }
      }
      while (ri + 1 < rounds.length && rounds[ri + 1].at <= now) {
        ri++; roundIdx = ri
        const rd = rounds[ri]; chars.forEach(c => (c.ate = 0))
        const l = rl.next() < 0.5 ? 0 : 1
        say(l, pick(LINES[rd.ph][who[l]]))
      }
      const rd = ri >= 0 ? rounds[ri] : null
      // fallos
      for (const n of notes) {
        if (n.t - now > 0) break
        if (n.res || now - n.t <= WIN.ok) continue
        if (n.kind === 'cuarto') { n.res = 'skip'; S.score += 25; float(laneX[n.lane], hitY - 30, '✓ +25', '#9fd8ff', 14); push() }
        else { n.res = 'miss'; breakCombo(); chars[n.lane].chokeAt = now; float(laneX[n.lane], headY - r * 1.2, pick(MISS[who[n.lane]]), '#ff8a8a', 15); sfx.bad(); push() }
      }
      // cierre de ronda
      if (rd && !rd.closed && now >= rd.end) {
        rd.closed = true
        rd.okCount = rd.strikes.filter(s => s.ids.every(id => ['perfect', 'good', 'ok'].includes(notes[id].res))).length
        if (rd.okCount === 12) {
          S.full++; S.score += 400; push(); sfx.end(); chars.forEach(c => (c.happyUntil = now + 2200)); flashAt = now
          for (let k = 0; k < 70; k++) confetti.push({ x: rl.next() * W, y: -10 - rl.next() * H * 0.4, vy: 90 + rl.next() * 120, vx: (rl.next() - 0.5) * 40, rot: rl.next() * 6, vr: (rl.next() - 0.5) * 10, c: ['#ffe066', '#ff5a6e', '#7dffb0', '#7fd3ff', '#ff9de2', '#fff'][k % 6], at: now })
          for (let k = 0; k < 4; k++) ambient.push({ at: now + k * 250, x: 0.2 + rl.next() * 0.6, y: 0.2 + rl.next() * 0.2, r: 40 + rl.next() * 30, hue: rl.next() * 360 })
        }
      }
      // ---- fondo
      const ph = bi > 0 ? banners[bi - 1].i : 0
      ctx.drawImage(layers[Math.min(ph, 2)], 0, 0, W, H)
      if (ph >= 2 && rl.next() < (ph === 3 ? 0.03 : 0.008)) ambient.push({ at: now, x: 0.1 + rl.next() * 0.8, y: 0.12 + rl.next() * 0.3, r: 30 + rl.next() * 40, hue: rl.next() * 360 })
      paintDynamic(Math.min(ph, 2), ctx, W, H, now, ambient)
      // ---- reloj
      const strikeK = rd ? rd.strikes.filter(s => s.t <= now).length : 0
      drawClock(ctx, W / 2, clockY, CR, ph, now, lastStrike, lastStrikeCuarto)
      let mf = 0
      if (rd && ph < 3) { const a = Math.min(1, Math.max(0, (now - rd.at) / (rd.first - rd.at))); mf = strikeK ? 0 : (1 - a) * 3 }
      drawHands(ctx, W / 2, clockY, CR, mf)
      if (lastStrike != null) {
        const a = (now - lastStrike) / 500
        if (a < 1) { ctx.strokeStyle = lastStrikeCuarto ? `rgba(220,230,255,${1 - a})` : `rgba(255,224,102,${1 - a})`; ctx.lineWidth = 4 * (1 - a) + 1; ctx.beginPath(); ctx.arc(W / 2, clockY, CR + 6 + a * CR * 1.6, 0, 6.28); ctx.stroke() }
      }
      if (rd && ph < 3) {
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = 'bold 13px system-ui'
        const lbl = now < rd.cuartosAt - 200 ? (rd.i === 5 ? '🇵🇹 23:59' : '23:59') : now < rd.first - 150 ? '🔔 cuartos…' : strikeK < 12 ? `🍇 ${strikeK}/12` : (rd.i === 5 ? '¡00:00 en Portugal!' : '¡00:00!')
        ctx.font = 'bold 12px system-ui'
        const lw = ctx.measureText(lbl).width + 16, lx = Math.min(W - 6 - lw, W / 2 + CR + 26)
        ctx.fillStyle = 'rgba(0,0,0,.55)'; rr(ctx, lx, clockY - 10, lw, 20, 10); ctx.fill()
        ctx.fillStyle = '#fff'; ctx.fillText(lbl, lx + lw / 2, clockY)
      }
      // ---- carriles y anillos
      if (ph < 3) {
        for (const l of [0, 1]) {
          const fl = Math.max(0, 1 - (now - ringFlash[l]) / 200)
          const g = ctx.createLinearGradient(0, clockY, 0, hitY)
          g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,.10)')
          ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(W / 2 - 8, clockY + CR + 6); ctx.lineTo(W / 2 + 8, clockY + CR + 6); ctx.lineTo(laneX[l] + 26, hitY); ctx.lineTo(laneX[l] - 26, hitY); ctx.fill()
          ctx.beginPath(); ctx.arc(laneX[l], hitY, 22 + fl * 4, 0, 6.28)
          ctx.fillStyle = fl ? `rgba(255,255,255,${0.15 + fl * 0.25})` : 'rgba(10,8,30,.35)'; ctx.fill()
          ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.stroke()
          ctx.lineWidth = 2.5 + fl * 3; ctx.strokeStyle = `rgba(255,255,255,${0.8 + fl * 0.2})`; ctx.stroke()
        }
      }
      // carteles de ronda
      if (rd && ph < 3) {
        const midY = (clockY + hitY) / 2 + 10
        const ta = now - rd.at
        if (ta < 1700) card(ctx, W, midY, `RONDA ${rd.i + 1}/6`, rd.title, Math.min(1, ta / 200, (1700 - ta) / 300))
        else if (now >= rd.cuartosAt - 300 && now < rd.first - 250) {
          const a = Math.min(1, (now - rd.cuartosAt + 300) / 200, (rd.first - 250 - now) / 250)
          card(ctx, W, midY, '🔔 LOS CUARTOS', '¡Esas no se comen!', a, '#ff8a9a')
        } else if (rd.closed && now - rd.end < 1900) {
          const a = Math.min(1, (now - rd.end) / 200, (1900 - (now - rd.end)) / 300)
          rd.okCount === 12 ? card(ctx, W, midY, '¡12 DE 12! +400', 'Año de suerte 🍀', a, '#7dffb0')
            : card(ctx, W, midY, `${rd.okCount} DE 12`, rd.okCount >= 9 ? 'Casi… ¡año regulero!' : '¡Se os atraganta el año!', a, '#ff8a9a')
        }
      }
      // ---- uvas que bajan
      const y0 = clockY + CR + 6
      let prev = null
      for (const n of notes) {
        const ap = n.t - n.lead
        if (ap > now) break
        if (n.res && n.res !== 'miss') { prev = null; continue }
        const a = (now - ap) / n.lead
        if (n.res === 'miss' && a > 1.35) continue
        const ex = a <= 1 ? 1 - (1 - a) * (1 - a) : 1
        const x = W / 2 + (laneX[n.lane] - W / 2) * ex, y = y0 + (hitY - y0) * a
        if (n.dbl && prev && prev.t === n.t) { ctx.strokeStyle = 'rgba(255,224,102,.55)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(prev.x, prev.y); ctx.lineTo(x, y); ctx.stroke() }
        // anillo de aviso que se cierra sobre el círculo
        if (!n.res && n.t - now < 650 && n.t >= now - 40) {
          const k = Math.max(0, (n.t - now) / 650)
          ctx.strokeStyle = n.kind === 'cuarto' ? `rgba(255,120,130,${0.9 - k * 0.6})` : n.kind === 'gold' ? `rgba(255,210,63,${0.95 - k * 0.6})` : `rgba(190,240,120,${0.95 - k * 0.6})`
          ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(laneX[n.lane], hitY, 22 + k * 34, 0, 6.28); ctx.stroke()
        }
        // estela
        if (!n.res && n.kind !== 'cuarto' && a < 1) {
          for (const [d, al] of [[0.05, 0.22], [0.1, 0.1]]) {
            const b = Math.max(0, a - d), eb = 1 - (1 - b) * (1 - b)
            ctx.fillStyle = n.kind === 'gold' ? `rgba(255,210,63,${al})` : `rgba(190,240,120,${al})`
            ctx.beginPath(); ctx.arc(W / 2 + (laneX[n.lane] - W / 2) * eb, y0 + (hitY - y0) * b, 10 * (0.65 + 0.45 * b), 0, 6.28); ctx.fill()
          }
        }
        ctx.globalAlpha = n.res === 'miss' ? Math.max(0, 1 - (a - 1) * 3) : 1
        drawGrape(ctx, x, y, 0.65 + 0.45 * Math.min(1, a), n.kind)
        ctx.globalAlpha = 1
        prev = { t: n.t, x, y }
      }
      // ---- personajes
      const inFinale = now >= plan.fwAt - 1800
      for (const l of [0, 1]) {
        const c = chars[l]
        const tot = rd ? Math.max(5, rd.lane[l]) : 6
        let ch = Math.min(1, c.ate / tot)
        if (rd && rd.closed) ch *= Math.max(0, 1 - (now - rd.end) / 900)
        if (inFinale) ch = 0
        const open = Math.max(0, 1 - Math.abs(now - c.openAt - 90) / 140)
        const choke = Math.max(0, 1 - (now - c.chokeAt) / 800)
        if (now > nextBlink + 160) nextBlink = now + 1800 + rl.next() * 2500
        drawChibi(ctx, laneX[l], headY, r, { who: who[l], ph, now, cheeks: ch, open, choke, happy: now < c.happyUntil, bounce: lastStrike != null && !lastStrikeCuarto ? Math.max(0, 1 - (now - lastStrike) / 180) : 0, blink: now > nextBlink && now < nextBlink + 140 && l === (Math.floor(nextBlink) % 2) })
        ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.font = 'bold 12px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
        const nm = l ? nameR : nameL, tw = ctx.measureText(nm).width + 14
        rr(ctx, laneX[l] - tw / 2, H - 22, tw, 18, 9); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillText(nm, laneX[l], H - 13)
      }
      // uvas volando a la boca
      for (let i = flying.length - 1; i >= 0; i--) {
        const f = flying[i], a = (now - f.at) / 130
        if (a >= 1) { chars[f.lane].openAt = now - 60; flying.splice(i, 1); continue }
        if (a < 0.6) chars[f.lane].openAt = now - 90 + (0.6 - a) * 100
        drawGrape(ctx, laneX[f.lane], hitY + (headY + r * 0.45 - hitY) * a, 1 - a * 0.4, f.kind)
      }
      // ---- cohetes (final)
      if (now >= plan.fwAt - 300) {
        for (const k of rockets) if (!k.live && k.at <= now) { k.live = true; rocketsLive.push({ ...k, x0: k.x * W, x: k.x * W, y: H * 0.62 }) }
        for (const k of rocketsLive) {
          if (k.boom) continue
          const a = (now - k.at) / 1500
          if (a >= 1) { k.boom = now; burst(k.x, k.y, ['rgba(255,255,255,.6)', 'rgba(180,180,200,.5)'], 8, 0.8); continue }
          const e = 1 - (1 - a) * (1 - a)
          k.x = k.x0 + Math.sin(a * 5 + k.hue) * 6; k.y = H * 0.62 - (H * 0.62 - k.apex * H) * e
          ctx.strokeStyle = `hsla(${k.hue} 90% 70% / .5)`; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(k.x, k.y); ctx.lineTo(k.x0, k.y + 40); ctx.stroke()
          ctx.shadowColor = k.gold ? '#ffd23f' : `hsl(${k.hue} 90% 65%)`; ctx.shadowBlur = 16
          ctx.fillStyle = k.gold ? '#ffd23f' : `hsl(${k.hue} 90% 70%)`; ctx.beginPath(); ctx.arc(k.x, k.y, k.gold ? 9 : 6, 0, 6.28); ctx.fill(); ctx.shadowBlur = 0
          if (k.gold) { ctx.fillStyle = '#fff'; ctx.font = 'bold 10px system-ui'; ctx.textAlign = 'center'; ctx.fillText('2027', k.x, k.y - 16) }
        }
        rocketsLive = rocketsLive.filter(k => !k.boom || now - k.boom < 100)
        const p = 1 + Math.sin(now / 200) * 0.05
        ctx.save(); ctx.translate(W / 2, clockY + CR + 52); ctx.scale(p, p)
        ctx.font = '900 30px system-ui'; ctx.textAlign = 'center'; ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.strokeText('¡FELIZ 2027!', 0, 0)
        ctx.fillStyle = '#ffe066'; ctx.fillText('¡FELIZ 2027!', 0, 0); ctx.restore()
      }
      // ---- confeti, destello y avisos de racha
      for (let i = confetti.length - 1; i >= 0; i--) {
        const q = confetti[i], dt = (now - q.at) / 1000, y = q.y + q.vy * dt
        if (y > H + 10) { confetti.splice(i, 1); continue }
        ctx.save(); ctx.translate(q.x + q.vx * dt + Math.sin(dt * 4 + q.rot) * 12, y); ctx.rotate(q.rot + q.vr * dt)
        ctx.fillStyle = q.c; ctx.fillRect(-4, -2.5, 8, 5); ctx.restore()
      }
      if (now - flashAt < 350) { ctx.fillStyle = `rgba(255,255,255,${0.35 * (1 - (now - flashAt) / 350)})`; ctx.fillRect(0, 0, W, H) }
      if (callout && now - callout.at < 900) {
        const a = (now - callout.at) / 900, sc = a < 0.15 ? 0.6 + a / 0.15 * 0.6 : 1.2 - Math.min(0.2, (a - 0.15))
        ctx.save(); ctx.translate(W / 2, (clockY + hitY) / 2 + 30); ctx.scale(sc, sc); ctx.globalAlpha = Math.min(1, (1 - a) * 3)
        ctx.font = '900 26px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
        ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(120,20,60,.8)'; ctx.strokeText(callout.txt, 0, 0)
        const g = ctx.createLinearGradient(0, -14, 0, 14); g.addColorStop(0, '#fff6a0'); g.addColorStop(1, '#ff9a3d')
        ctx.fillStyle = g; ctx.fillText(callout.txt, 0, 0); ctx.restore(); ctx.globalAlpha = 1
      }
      // ---- partículas y textos
      for (const q of parts) {
        const a = (now - q.at) / 900; if (a > 1) continue
        ctx.globalAlpha = 1 - a; ctx.fillStyle = q.c
        ctx.beginPath(); ctx.arc(q.x + q.vx * a * 40, q.y + q.vy * a * 40 + a * a * 40, 3, 0, 6.28); ctx.fill()
      }
      ctx.globalAlpha = 1
      if (parts.length > 400) parts.splice(0, parts.length - 400)
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
      for (const f of floats) {
        const a = (now - f.at) / 900; if (a > 1) continue
        ctx.font = `bold ${f.size}px system-ui`
        ctx.globalAlpha = 1 - a; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.fillStyle = f.col
        const fx = Math.max(60, Math.min(W - 60, f.x))
        ctx.strokeText(f.txt, fx, f.y - a * 36); ctx.fillText(f.txt, fx, f.y - a * 36)
      }
      ctx.globalAlpha = 1
      // bocadillos
      for (const l of [0, 1]) {
        const b = chars[l].bubble
        if (!b || now > b.until) continue
        const al = Math.min(1, (now - b.at) / 150, (b.until - now) / 250)
        bubble(ctx, laneX[l], hitY - 40, b.txt, W, al)
      }
      if (now >= plan.total && !S.done) {
        S.done = true
        setEnd({ total: S.score, rows: [['🍇 Uvas comidas', `${S.ate}/${S.grapes}`], ['✨ Perfectas', S.perfect], ['🍀 Rondas 12 de 12', `${S.full}/6`], ['🔔 Cuartos comidos', S.cuartos], ['🎆 Cohetes', S.rockets]] })
        return
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => { cancelAnimationFrame(raf); cv.removeEventListener('pointerdown', onDown) }
  }, [started])

  if (!started) return (
    <Ready title={theme.gameName || 'Las 12 uvas'} icon={theme.hero || '🍇'} variant="night" music="jingle" stay={false} cover={{ bg: nochevieja(), heroes: [{ src: bustSrc('alvarito', 'happy'), h: 80, x: -25, z: 1 }, { src: bustSrc('carmen', 'happy'), h: 80, x: 25, z: 1 }, { src: uva(), h: 62, z: 2 }], tint: ['#ffd9f4', '#6a2aa8'], by: `El juego de ${nameL} y ${nameR}`, time: '2:20 min', props: ['🔔', '✨', '🥂'] }} onGo={() => setStarted(true)}>
      <p>Nochevieja con {nameL} y {nameR}. Las uvas bajan del reloj: <b>toca la mitad izquierda ({nameL}) o la derecha ({nameR})</b> justo cuando la uva llegue al círculo, con la campanada.</p>
      <p>🔔 Antes suenan <b>los cuartos</b>: esas campanitas <b>¡no se comen!</b> Si caen dos uvas a la vez, toca con dos dedos.</p>
      <p>Encadena uvas para multiplicar (hasta <b>x3</b>). Ronda de 12 de 12 = <b>año de suerte (+400)</b>.</p>
      <p><b>Feria, Madrugá y doble Nochevieja en Ayamonte · 2:20 min.</b></p>
    </Ready>
  )
  return (
    <div className="uvas-wrap">
      <div className="uvas-hud"><HUD left={left} total={TOTAL} score={hud.score} extra={<span className={`pill ${hud.mult > 1 ? 'fire' : ''}`}>🍇 {hud.ate}{hud.mult > 1 ? ` · x${hud.mult}` : ''}</span>} /></div>
      <canvas ref={canvasRef} className="uvas-canvas" />
      {banner && !end && <div className="phase-banner" key={banner.i}><small>{banner.tag}</small>{banner.name}<span>{banner.desc}</span></div>}
      {end && !year && <Summary rows={end.rows} total={end.total} title="¡Uvas comidas!" onDone={() => setYear(true)} />}
      {year && <YearEnd score={end.total} nameL={nameL} nameR={nameR} onDone={() => onFinish(end.total)} />}
    </div>
  )
}
