import { isMusicOff, isMuted, rawCtx, synth } from './games/sfx'

// Sonido del fútbol, todo sintetizado: el murmullo de la grada, que crece cuando la pelota se acerca a una portería, los bombos y palmas de la afición,
// el silbato, los chuts y, al marcar, el rugido con el galop del can-can (Offenbach, 1858, de dominio público).
const M = (n) => 440 * 2 ** ((n - 69) / 12)
const CANCAN = [[67, 4], [69, 1], [72, 1], [71, 1], [69, 1], [74, 2], [74, 2], [74, 1], [76, 1], [71, 1], [72, 1], [69, 2], [69, 2], [69, 1], [72, 1], [71, 1], [69, 1], [67, 1], [79, 1], [77, 1], [76, 1], [74, 1], [72, 1], [71, 1], [69, 1], [67, 4]]
const on = () => rawCtx()?.state === 'running' && !isMuted()
let viva = null

function monta(ac) {
  const master = ac.createGain(); master.connect(ac.destination)
  const n = Math.floor(ac.sampleRate * 3), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); let p = 0
  for (let i = 0; i < n; i++) { p = p * 0.93 + (Math.random() * 2 - 1) * 0.3; d[i] = p * (0.76 + 0.24 * Math.sin((i / n) * Math.PI * 12)) }
  const gente = ac.createBufferSource(); gente.buffer = b; gente.loop = true
  const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 850; f.Q.value = 0.5
  const publico = ac.createGain(); publico.gain.value = 0; gente.connect(f).connect(publico).connect(master); gente.start()
  return { master, publico, f, gente, bombo: null, i: 0 }
}
function golpe(ac, out, t, v, f0, d) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f0 * 0.45, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(out); o.start(t); o.stop(t + d + 0.02) }
let ruido = null
function palma(ac, out, t, v) {
  if (!ruido) { ruido = ac.createBuffer(1, ac.sampleRate * 0.08, ac.sampleRate); const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3 }
  const x = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); x.buffer = ruido; b.type = 'bandpass'; b.frequency.value = 1500; g.gain.value = v; x.connect(b).connect(g).connect(out); x.start(t)
}
// ta, ta, ta-ta-ta, ta-ta-ta-ta, ¡ta-ta!
const PALMAS = [0, 2, 4, 5, 6, 8, 9, 10, 11, 13, 14]

export const campoSon = {
  // Se llama en cada fotograma. tension: de 0 (centro del campo) a 1 (gol)
  marca(tension, juega) {
    const ac = rawCtx(); if (!ac || ac.state !== 'running') return
    if (isMuted()) return campoSon.para()
    const v = (viva ||= monta(ac)), a = ac.currentTime
    v.publico.gain.setTargetAtTime(0.012 + tension * 0.085, a, tension > 0.8 ? 0.08 : 0.5); v.f.frequency.setTargetAtTime(760 + tension * 520, a, 0.3)
    if (!juega || isMusicOff()) { v.bombo = null; return }
    if (v.bombo == null) { v.bombo = a + 0.1; v.i = 0 }
    while (v.bombo < a + 0.25) { const k = v.i % 32; if (k < 16 && PALMAS.includes(k)) { golpe(ac, v.master, v.bombo, 0.1, 105, 0.16); palma(ac, v.master, v.bombo, 0.07) } v.bombo += 0.19; v.i++ }
  },
  para() { const v = viva; if (!v) return; viva = null; try { v.master.gain.setTargetAtTime(0, rawCtx().currentTime, 0.12); setTimeout(() => { v.gente.stop(); v.master.disconnect() }, 700) } catch { /* el móvil ya había soltado el sonido */ } },
  pito(n = 1) { if (!on()) return; for (let i = 0; i < n; i++) { const w = i * 0.42, d = i === n - 1 && n > 1 ? 0.9 : 0.3; for (let k = 0; k < d / 0.04; k++) synth.tone(k % 2 ? 2650 : 2380, 0.045, 'square', 0.03, null, w + k * 0.04) } },
  chut(fuerte) { if (!on()) return; synth.tone(fuerte ? 170 : 210, 0.1, 'sine', fuerte ? 0.26 : 0.1, 60); synth.noise(0.05, fuerte ? 0.16 : 0.05, 2200, 400) },
  palo() { if (!on()) return; synth.tone(1240, 0.7, 'triangle', 0.16, 1200); synth.tone(2480, 0.4, 'sine', 0.06) },
  guante() { if (!on()) return; synth.noise(0.12, 0.34, 1500, 250); synth.tone(150, 0.12, 'sine', 0.16, 70) },
  uy() { if (!on()) return; synth.tone(420, 0.7, 'triangle', 0.05, 210); synth.tone(330, 0.75, 'triangle', 0.05, 170) },
  gol() {
    if (!on()) return; synth.noise(2.6, 0.42, 1700, 500); synth.tone(98, 0.6, 'sine', 0.3, 44)
    if (isMusicOff()) return; let t = 0.25; for (const [n, d] of CANCAN) { synth.tone(M(n + 5), d * 0.1, 'square', 0.028, null, t); synth.tone(M(n - 7), d * 0.1, 'triangle', 0.07, null, t); t += d * 0.105 }
  },
}
