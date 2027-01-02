// Sonidos de Piñatazo. Los de romper salen a puñados, así que se hacen con ruidos ya preparados y nunca más de unos pocos a la vez.
import { audioCtx, isMuted, sfx, synth } from '../games/sfx'
import { PINATAS } from './datos'

let AC = null, ruido = null, vivos = 0
const ult = {}
function pon(k, cada) { const t = performance.now(); if (isMuted() || document.hidden || t - (ult[k] || 0) < cada) return false; ult[k] = t; return true }
function golpe(f0, f1, d, v, q = 1, tipo = 'bandpass') {
  const c = audioCtx(); if (!c || vivos > 9) return
  if (AC !== c || !ruido) { AC = c; ruido = c.createBuffer(1, c.sampleRate * 0.6, c.sampleRate); const a = ruido.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1 }
  const t = c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = ruido; f.type = tipo; f.Q.value = q
  f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d)
  s.connect(f).connect(g).connect(c.destination); vivos++; s.onended = () => { vivos-- }; s.start(t, Math.random() * 0.2); s.stop(t + d + 0.02)
}
const { tone } = synth, al = (a, b) => a + Math.random() * (b - a)
const NOTAS = { bola: 1, pez: 1.12, cactus: 0.9, estrella: 1.34, burro: 0.8, turron: 0.62, elfo: 1.5, celo: 1.4, globo: 1.6, zambomba: 0.7, carbon: 0.74, topo: 0.86, espejo: 1.75, saco: 0.66, hucha: 1.45 }
export const son = {
  rompe(k) { // papel que revienta y un «pop»
    if (PINATAS[k]?.grande) { if (pon('grande', 90)) { golpe(1800, 120, 0.5, 0.5, 0.6, 'lowpass'); tone(150, 0.4, 'sine', 0.26, 46); [784, 988, 1175].forEach((f, i) => tone(f, 0.14, 'triangle', 0.06, null, 0.05 + i * 0.05)) } return }
    if (!pon('rompe', 50)) return
    const n = (NOTAS[k] || 1) * al(0.93, 1.08); golpe(3200 * n, 900, 0.07, 0.3, 0.8); tone(520 * n, 0.07, 'triangle', 0.1, 190 * n)
  },
  toca() { if (pon('toca', 70)) golpe(900, 400, 0.05, 0.16, 1.2) },
  clonc() { if (pon('clonc', 110)) { tone(al(1500, 1700), 0.05, 'square', 0.022, 1100); tone(420, 0.06, 'triangle', 0.05, 300) } },
  tiro(b) {
    if (!pon(b, 70) || !pon('tiros', 40)) return
    if (b === 'agua' || b === 'acido') golpe(2600, 1500, 0.09, 0.05, 0.7); else if (b === 'bomba') { tone(140, 0.16, 'sine', 0.13, 60); golpe(700, 200, 0.12, 0.12, 0.7, 'lowpass') } else if (b === 'voz') tone(al(520, 580), 0.12, 'triangle', 0.035, 660)
    else if (b === 'avion') golpe(1500, 3200, 0.14, 0.05, 2); else if (b === 'jeringa') tone(1900, 0.04, 'sine', 0.03, 1200)
    else if (b === 'libro') { golpe(420, 120, 0.3, 0.2, 0.7, 'lowpass'); tone(110, 0.16, 'sine', 0.1, 70) } else if (b === 'baguette') golpe(500, 1700, 0.3, 0.09, 2.5); else if (b === 'jarabe') tone(620, 0.1, 'sine', 0.05, 1100); else if (b === 'tiza') golpe(3600, 2200, 0.045, 0.07, 1.4); else golpe(1400, 700, 0.06, 0.06, 1)
  },
  bum() { if (pon('bum', 70)) { golpe(1100, 80, 0.34, 0.42, 0.5, 'lowpass'); tone(95, 0.26, 'sine', 0.2, 42) } },
  rayo() { if (pon('rayo', 90)) { golpe(5200, 1800, 0.1, 0.09, 3); tone(al(900, 1300), 0.06, 'sawtooth', 0.022, 200) } },
  charco() { if (pon('charco', 90)) golpe(1300, 300, 0.14, 0.12, 1.5) },
  pulso(b) { if (pon('pulso', 120)) { if (b === 'risa') [660, 740, 620, 700].forEach((f, i) => tone(f, 0.05, 'triangle', 0.035, null, i * 0.055)); else { tone(300, 0.16, 'triangle', 0.08, 170); golpe(600, 1400, 0.12, 0.08, 1) } } },
  sello() { if (pon('sello', 90)) { tone(170, 0.1, 'square', 0.07, 80); golpe(900, 200, 0.08, 0.22, 0.7, 'lowpass') } },
  escapa() { if (pon('escapa', 130)) { tone(330, 0.16, 'sawtooth', 0.06, 180); tone(220, 0.22, 'square', 0.035, 110, 0.06) } },
  pon() { tone(240, 0.09, 'sine', 0.16, 420); golpe(800, 300, 0.08, 0.12, 0.8); try { navigator.vibrate?.(18) } catch { /* sin vibración */ } },
  mejora(tope) { if (tope) { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.3, 'triangle', 0.09, null, i * 0.07)) } else [587, 880].forEach((f, i) => tone(f, 0.14, 'triangle', 0.1, null, i * 0.07)) },
  moneda() { if (pon('moneda', 60)) { tone(1320, 0.07, 'square', 0.03); tone(1760, 0.12, 'square', 0.03, null, 0.06) } },
  no() { if (pon('no', 150)) tone(190, 0.1, 'square', 0.04, 140) },
  ola() { tone(392, 0.12, 'square', 0.045); tone(523, 0.12, 'square', 0.045, null, 0.1); tone(659, 0.2, 'square', 0.045, null, 0.2) },
  evento(k) { // detrás de la entrada de la oleada, cada uno con lo suyo
    const t = 0.42
    if (k === 'guardia') [0, 0.5].forEach((d) => { for (let i = 0; i < 6; i++) tone(i % 2 ? 1420 : 1180, 0.05, 'square', 0.03, null, t + d + i * 0.055) }) // un teléfono
    else if (k === 'apagon') { tone(620, 0.75, 'sawtooth', 0.07, 42, t); tone(310, 0.75, 'square', 0.03, 30, t) }
    else if (k === 'frio') [2093, 1760, 1568, 1319].forEach((f, i) => tone(f, 0.4, 'sine', 0.06, f * 0.97, t + i * 0.1))
    else if (k === 'estampida') for (let i = 0; i < 12; i++) tone(i % 3 ? 82 : 110, 0.1, 'triangle', 0.16, 48, t + i * 0.075)
    else [1047, 1319, 1568, 2093].forEach((f, i) => tone(f, 0.16, 'triangle', 0.07, null, t + i * 0.07))
  },
  finOla() { [659, 784, 1047].forEach((f, i) => tone(f, 0.18, 'triangle', 0.08, null, i * 0.08)) },
  grande() { tone(98, 0.9, 'sawtooth', 0.09, 58); tone(73, 1.1, 'sine', 0.24, 40); golpe(300, 90, 0.5, 0.3, 0.8, 'lowpass') },
  // los jefes
  jefe() { [[110, 0], [110, 0.22], [110, 0.44], [147, 0.66]].forEach(([f, t], i) => { tone(f, i > 2 ? 0.9 : 0.18, 'sawtooth', 0.085, i > 2 ? f * 0.97 : null, t); tone(f / 2, i > 2 ? 1 : 0.2, 'sine', 0.2, null, t) }); tone(587, 0.9, 'square', 0.025, 554, 0.66); golpe(260, 70, 0.55, 0.3, 0.8, 'lowpass') },
  caeJefe() { tone(70, 0.9, 'sine', 0.3, 32); golpe(1400, 60, 0.6, 0.55, 0.5, 'lowpass'); [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, i > 4 ? 0.6 : 0.16, 'triangle', 0.1, null, 0.25 + i * 0.09)); for (let i = 0; i < 9; i++) tone(al(1500, 2600), 0.06, 'square', 0.018, null, 0.7 + i * 0.06) },
  reparte() { if (pon('reparte', 200)) [330, 415, 523].forEach((f, i) => tone(f, 0.08, 'triangle', 0.09, f * 1.4, i * 0.07)) },
  pavo() { for (let i = 0; i < 9; i++) tone(al(520, 760), 0.07, 'sawtooth', 0.05, al(300, 420), i * 0.07) }, // gluglutea
  rollo() { if (pon('rollo', 1500)) for (let i = 0; i < 8; i++) tone(al(120, 190), 0.09, 'sawtooth', 0.045, al(100, 170), i * 0.11) }, // bla, bla, bla
  escarba() { [0, 0.34, 0.68].forEach((t) => tone(95, 0.16, 'triangle', 0.18, 50, t)); golpe(700, 200, 0.3, 0.2, 0.8) },
  embiste() { golpe(300, 1500, 0.5, 0.3, 0.9); tone(170, 0.5, 'sawtooth', 0.08, 320) },
  puf() { golpe(2400, 200, 0.5, 0.4, 0.6, 'lowpass'); tone(880, 0.35, 'sine', 0.06, 220) },
  paquete() { if (pon('paquete', 300)) tone(1250, 0.62, 'sine', 0.045, 380) },
  trozo() { golpe(900, 120, 0.3, 0.45, 0.6, 'lowpass'); tone(240, 0.12, 'square', 0.06, 90) },
  activa() { [392, 523, 659, 784].forEach((f, i) => tone(f, 0.24, 'sawtooth', 0.035, null, i * 0.05)); golpe(400, 4200, 0.4, 0.14, 0.8) },
  tap: () => sfx.tap(), gana: () => sfx.end(), pierde() { [392, 370, 349, 262].forEach((f, i) => tone(f, 0.32, 'triangle', 0.11, null, i * 0.24)) },
}
