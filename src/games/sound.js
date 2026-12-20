// Sonido sintetizado con Web Audio (sin archivos), al estilo de los juegos de los alumnos (Noche de Paz).
// sound.unlock() en el primer toque; sound.sfx.<nombre>(); sound.music(notas) para un bucle suave.
let AC = null, master = null, musicGain = null, noiseBuf = null, musicTimer = null
let muted = false
try { muted = localStorage.getItem('tp-mute') === '1' } catch {}

function unlock() {
  try {
    if (!AC) {
      AC = new (window.AudioContext || window.webkitAudioContext)()
      master = AC.createGain(); master.gain.value = muted ? 0 : 0.7; master.connect(AC.destination)
      musicGain = AC.createGain(); musicGain.gain.value = 0.22; musicGain.connect(master)
    }
    if (AC.state === 'suspended') AC.resume().catch(() => {})
  } catch { AC = null }
}

function tone(f, d, type = 'sine', v = 0.15, f2 = null, delay = 0, out = null) {
  if (!AC) return
  const t = AC.currentTime + delay, o = AC.createOscillator(), g = AC.createGain()
  o.type = type; o.frequency.setValueAtTime(f, t)
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d)
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + d)
  o.connect(g).connect(out || master); o.start(t); o.stop(t + d + 0.03)
}
function noise(d, v = 0.3, f0 = 3000, f1 = 300, ftype = 'lowpass', delay = 0) {
  if (!AC) return
  if (!noiseBuf) { noiseBuf = AC.createBuffer(1, AC.sampleRate, AC.sampleRate); const ch = noiseBuf.getChannelData(0); for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1 }
  const t = AC.currentTime + delay, s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain()
  s.buffer = noiseBuf; f.type = ftype; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + d)
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d)
  s.connect(f).connect(g).connect(master); s.start(t, Math.random() * 0.5); s.stop(t + d + 0.02)
}
// nota de caja de música
function box(f, d, v, delay = 0, out = null) { tone(f, d, 'sine', v, null, delay, out); tone(f * 2, d * 0.6, 'sine', v * 0.25, null, delay, out) }

const sfx = {
  ok: () => [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.22, 'triangle', 0.08, null, i * 0.07)),
  wrong: () => { tone(220, 0.2, 'square', 0.07, 130); tone(160, 0.22, 'square', 0.05, 100, 0.08) },
  cry: () => { tone(620, 0.35, 'sawtooth', 0.05, 430); tone(600, 0.45, 'sawtooth', 0.05, 380, 0.38) },
  burp: () => { tone(120, 0.28, 'sawtooth', 0.14, 70); noise(0.25, 0.12, 500, 120) },
  pat: () => { tone(90, 0.1, 'sine', 0.3, 55); noise(0.05, 0.1, 700, 200) },
  giggle: () => [900, 1150, 1000, 1250].forEach((f, i) => tone(f, 0.08, 'sine', 0.06, f * 0.8, i * 0.09)),
  whistle: () => { tone(2100, 0.12, 'sine', 0.1, 2300); tone(2300, 0.25, 'sine', 0.1, 2000, 0.14) },
  bark: () => { tone(380, 0.09, 'sawtooth', 0.12, 220); tone(360, 0.1, 'sawtooth', 0.1, 200, 0.13) },
  drum: () => { for (let i = 0; i < 4; i++) { tone(110, 0.1, 'sine', 0.3, 60, i * 0.12); noise(0.06, 0.15, 1200, 300, 'lowpass', i * 0.12) } },
  trumpet: () => [392, 523, 659, 784].forEach((f, i) => tone(f, 0.14, 'sawtooth', 0.05, null, i * 0.11)),
  knock: () => { noise(0.06, 0.2, 900, 300, 'bandpass'); noise(0.06, 0.2, 900, 300, 'bandpass', 0.16) },
  bells: () => { for (let i = 0; i < 6; i++) tone([2093, 2637, 3136][i % 3], 0.18, 'sine', 0.05, null, i * 0.07) },
  whoosh: () => { noise(1, 0.18, 300, 4000, 'bandpass'); [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.3, 'triangle', 0.06, null, 0.2 + i * 0.1)) },
  tick: () => tone(1400, 0.03, 'square', 0.02),
}

// Bucle de música: notas [[frecuencia, pulsos], ...] (0 = silencio)
function music(notes, bpm = 90) {
  stopMusic()
  if (!AC) return
  const beat = 60 / bpm
  let i = 0, next = AC.currentTime + 0.2
  musicTimer = setInterval(() => {
    if (!AC) return
    while (next < AC.currentTime + 0.3) {
      const [f, b] = notes[i % notes.length]
      if (f) box(f, Math.min(1.6, b * beat * 1.4), 0.12, next - AC.currentTime, musicGain)
      next += b * beat; i++
    }
  }, 60)
}
function stopMusic() { if (musicTimer) clearInterval(musicTimer); musicTimer = null }
// Toca una frase una vez (para la nana)
function phrase(notes, bpm = 120, v = 0.14) {
  if (!AC) return
  let t = 0
  for (const [f, b] of notes) { if (f) box(f, b * 60 / bpm * 1.3, v, t); t += b * 60 / bpm }
}
function setMuted(m) {
  muted = m
  try { localStorage.setItem('tp-mute', m ? '1' : '0') } catch {}
  if (master) master.gain.setTargetAtTime(m ? 0 : 0.7, AC.currentTime, 0.05)
}

export const sound = { unlock, sfx, music, stopMusic, phrase, setMuted, isMuted: () => muted }

// "Noche de paz" (F. X. Gruber, 1818; dominio público), en 6/8
const G4 = 392, A4 = 440, B4 = 493.88, C5 = 523.25, D5 = 587.33, E4 = 329.63, F5 = 698.46, E5 = 659.25, C4 = 261.63
export const NOCHE_DE_PAZ = [
  [G4, 1.5], [A4, 0.5], [G4, 1], [E4, 3],
  [G4, 1.5], [A4, 0.5], [G4, 1], [E4, 3],
  [D5, 2], [D5, 1], [B4, 3],
  [C5, 2], [C5, 1], [G4, 3],
  [A4, 2], [A4, 1], [C5, 1.5], [B4, 0.5], [A4, 1],
  [G4, 1.5], [A4, 0.5], [G4, 1], [E4, 3],
  [A4, 2], [A4, 1], [C5, 1.5], [B4, 0.5], [A4, 1],
  [G4, 1.5], [A4, 0.5], [G4, 1], [E4, 3],
  [D5, 2], [D5, 1], [F5, 1.5], [D5, 0.5], [B4, 1],
  [C5, 3], [E5, 3],
  [C5, 1], [G4, 1], [E4, 1], [G4, 1.5], [F5 / 2, 0.5], [D5 / 2, 1],
  [C4, 6], [0, 3],
]
