// Música y pitidos del quirófano de "Dosis perfecta" (WebAudio, sin archivos). Respeta el silencio común de sfx.js.
// Melodías de dominio público (Jingle Bells) o patrones genéricos de cada estilo.
import { isMuted } from './sfx'

let AC = null, OUT = null
export function audio() {
  try {
    if (!AC) { AC = new (window.AudioContext || window.webkitAudioContext)(); OUT = AC.createGain(); OUT.gain.value = 1; OUT.connect(AC.destination) }
    if (AC.state === 'suspended') AC.resume().catch(() => {})
  } catch { AC = null }
  return AC
}
// Desbloquear el audio en el primer toque (iOS lo exige)
if (typeof window !== 'undefined') {
  const unlock = () => { audio(); window.removeEventListener('pointerdown', unlock) }
  window.addEventListener('pointerdown', unlock)
}
const midi = (m) => 440 * Math.pow(2, (m - 69) / 12)
function tone(f, d, type = 'sine', v = 0.06, f2 = null, at = 0) {
  if (isMuted() || !AC) return
  try {
    const t = at || AC.currentTime, o = AC.createOscillator(), g = AC.createGain()
    o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d)
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + d)
    o.connect(g).connect(OUT); o.start(t); o.stop(t + d + 0.03)
  } catch {}
}
let NB = null
function noise(d, v, at, hp = 2000) {
  if (isMuted() || !AC) return
  try {
    if (!NB) { const n = AC.sampleRate; NB = AC.createBuffer(1, n, n); const c = NB.getChannelData(0); for (let i = 0; i < n; i++) c[i] = Math.random() * 2 - 1 }
    const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain()
    s.buffer = NB; f.type = 'highpass'; f.frequency.value = hp
    g.gain.setValueAtTime(v, at); g.gain.exponentialRampToValueAtTime(0.0001, at + d)
    s.connect(f).connect(g).connect(OUT); s.start(at, Math.random() * 0.5); s.stop(at + d + 0.02)
  } catch {}
}
export const beep = (hi) => tone(hi ? 1180 : 980, 0.08, 'sine', 0.045)
export const snore = () => { tone(110, 0.45, 'sawtooth', 0.07, 70); setTimeout(() => tone(90, 0.5, 'sawtooth', 0.06, 140), 500) }
export const scratch = () => { tone(900, 0.25, 'sawtooth', 0.05, 120); if (AC) noise(0.2, 0.08, AC.currentTime, 800) }
export const click = () => tone(520, 0.04, 'square', 0.04, 760)

const strum = (notes, at, v = 0.035, type = 'triangle', d = 0.35) => notes.forEach((m, i) => tone(midi(m), d, type, v, null, at + i * 0.012))
const clap = (at, v = 0.09) => { noise(0.06, v, at, 1500); noise(0.05, v * 0.7, at + 0.012, 1800) }

// Jingle Bells (estribillo), en corcheas: [nota midi, duración]
const JB = [[64, 2], [64, 2], [64, 4], [64, 2], [64, 2], [64, 4], [64, 2], [67, 2], [60, 3], [62, 1], [64, 8],
  [65, 2], [65, 2], [65, 3], [65, 1], [65, 2], [64, 2], [64, 2], [64, 1], [64, 1], [64, 2], [62, 2], [62, 2], [64, 2], [62, 4], [67, 4]]
const JB_STEPS = []
JB.forEach(([m, d]) => { JB_STEPS.push([m, d]); for (let i = 1; i < d; i++) JB_STEPS.push(null) })

// Cada emisora: duración de paso (s) y qué suena en el paso i
export const STATIONS = {
  villancicos: { e: '🎄', name: 'Villancicos', step: 0.2, play(i, t) {
    const n = JB_STEPS[i % JB_STEPS.length]
    if (n) tone(midi(n[0] + 12), Math.min(0.5, n[1] * 0.2), 'sine', 0.05, null, t)
    if (i % 4 === 0) tone(midi(Math.floor(i / 8) % 2 ? 43 : 48), 0.3, 'triangle', 0.06, null, t)
    if (i % 2 === 0) noise(0.05, 0.025, t, 6000)
  } },
  rumba: { e: '💃', name: 'Rumba catalana', step: 0.145, play(i, t) {
    const ch = [[57, 60, 64], [55, 59, 62], [53, 57, 60], [52, 56, 59]][Math.floor(i / 8) % 4], s = i % 8
    if ([0, 2, 3, 5, 6].includes(s)) strum(s === 0 ? ch : [...ch].reverse(), t, s === 0 ? 0.045 : 0.03)
    if (s === 0 || s === 4) tone(midi(ch[0] - 12), 0.3, 'triangle', 0.07, null, t)
    if (s === 2 || s === 6) clap(t)
  } },
  sevillanas: { e: '🌼', name: 'Sevillanas', step: 0.17, play(i, t) {
    const ch = [[52, 56, 59], [53, 57, 60], [55, 59, 62], [53, 57, 60]][Math.floor(i / 6) % 4], s = i % 6
    if (s % 2 === 0) strum(ch, t, s === 0 ? 0.05 : 0.03)
    if (s === 0) tone(midi(ch[0] - 12), 0.4, 'triangle', 0.07, null, t)
    if (s === 0 || s === 4) clap(t, s === 0 ? 0.11 : 0.07)
  } },
  disney: { e: '🏰', name: 'Vals Disney', step: 0.36, play(i, t) {
    const b = Math.floor(i / 3) % 4, s = i % 3
    const ch = [[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 65]][b]
    const mel = [[76, 79, 84], [76, 81, 84], [77, 81, 84], [74, 79, 83]][b]
    if (s === 0) tone(midi(ch[0] - 12), 0.5, 'triangle', 0.06, null, t); else strum(ch, t, 0.022, 'sine', 0.3)
    tone(midi(mel[s]), 0.5, 'sine', 0.04, null, t)
  } },
  reggaeton: { e: '📢', name: 'Reggaetón a tope', step: 0.158, play(i, t) {
    const s = i % 16
    if (s % 4 === 0) tone(150, 0.18, 'sine', 0.16, 45, t)
    if ([3, 6, 11, 14].includes(s)) noise(0.09, 0.12, t, 1200)
    if (s === 0 || s === 8) tone(midi(33 + (Math.floor(i / 16) % 2) * 3), 0.4, 'sawtooth', 0.04, null, t)
  } },
  off: { e: '🔇', name: 'Sin música', step: 0.25, play() {} },
}
export const GOOD = ['villancicos', 'rumba', 'sevillanas', 'disney']

// Reproductor: va programando los pasos de la emisora actual un poco por delante
export function makeRadio() {
  let st = 'villancicos', i = 0, next = 0, timer = null
  const tick = () => {
    if (!AC || isMuted()) { if (AC) next = AC.currentTime + 0.05; return }
    if (next < AC.currentTime) next = AC.currentTime + 0.03
    while (next < AC.currentTime + 0.18) { const S = STATIONS[st]; S.play(i++, next); next += S.step }
  }
  return {
    start() { audio(); if (!timer) timer = setInterval(tick, 40) },
    set(k) { if (k !== st) { st = k; i = 0 } },
    stop() { clearInterval(timer); timer = null },
  }
}
