// Efectos de sonido sintetizados (WebAudio) + vibración. Sin archivos de audio.
let AC = null
export const isMuted = () => localStorage.getItem('tp_mute') === '1'
export const setMuted = (m) => { localStorage.setItem('tp_mute', m ? '1' : '0'); sesion(); avisa() }
// Música de fondo aparte: se puede dejar solo con los efectos
export const isMusicOff = () => localStorage.getItem('tp_music') === '0'
export const setMusicOff = (m) => { localStorage.setItem('tp_music', m ? '0' : '1'); avisa() }
// Quien pinte un botón de sonido escucha 'tp-sonido' para enterarse de los cambios hechos en otro sitio
const avisa = () => window.dispatchEvent(new Event('tp-sonido'))
// iPhone: por defecto lo sintetizado se calla con el interruptor de silencio del móvil, aunque los vídeos sí suenen. Como 'playback'
// suena siempre. Con la app en silencio se deja en 'ambient' para no cortar la música que lleve puesta cada uno.
function sesion() { try { if (navigator.audioSession) navigator.audioSession.type = isMuted() ? 'ambient' : 'playback' } catch {} }
function ctx() {
  try {
    if (!AC) { sesion(); AC = new (window.AudioContext || window.webkitAudioContext)() }
    // no solo 'suspended': tras una llamada, un aviso o bloquear el móvil, el iPhone lo deja en 'interrupted'
    if (AC.state !== 'running' && !document.hidden) AC.resume().catch(() => {})
  } catch { AC = null }
  return AC
}
// El móvil solo deja arrancar el sonido con un toque, y para eso cuenta levantar el dedo, no ponerlo ('pointerdown' no vale con
// pantallas táctiles). Se escucha siempre, no solo la primera vez, porque el sonido se puede volver a parar a mitad.
// Lo mismo está en public/alumnos/sonido.js para los juegos de los alumnos.
if (typeof window !== 'undefined') {
  let t = -1, visto = 0
  const toque = () => {
    if (!ctx()) return
    // A veces el iPhone dice 'running' con el reloj del sonido parado: solo se arregla parándolo y volviendo a arrancar
    const ya = performance.now()
    if (AC.state === 'running' && AC.currentTime === t) { if (ya - visto > 400) { visto = ya; AC.suspend().then(() => AC.resume()).catch(() => {}) } } else { t = AC.currentTime; visto = ya }
  }
  for (const e of ['pointerup', 'touchend', 'click', 'keydown']) window.addEventListener(e, toque, { capture: true, passive: true })
  window.tpSonido = toque // los juegos de los alumnos avisan de sus toques, que aquí no llegan
  document.addEventListener('visibilitychange', () => {
    if (!AC) return
    if (document.hidden) AC.suspend().catch(() => {}); else AC.resume().catch(() => {})
  })
}
function tone(f, d, type = 'sine', v = 0.15, f2 = null, delay = 0) {
  if (isMuted() || document.hidden || !ctx()) return // con la app tapada no se encola nada: sonaría todo de golpe al volver
  try {
    const t = AC.currentTime + delay, o = AC.createOscillator(), g = AC.createGain()
    o.type = type; o.frequency.setValueAtTime(f, t)
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d)
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.01)
    g.gain.exponentialRampToValueAtTime(0.0001, t + d)
    o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d + 0.03)
  } catch {}
}
function noise(d, v = 0.35, from = 2200, to = 150, at = 0) {
  if (isMuted() || document.hidden || !ctx()) return
  try {
    const n = Math.floor(AC.sampleRate * d), buf = AC.createBuffer(1, n, AC.sampleRate), data = buf.getChannelData(0)
    for (let i = 0; i < n; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2)
    const src = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(), t = AC.currentTime + at
    src.buffer = buf; f.type = 'lowpass'; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + d)
    g.gain.value = v; src.connect(f).connect(g).connect(AC.destination); src.start(t)
  } catch {}
}
const vib = (p) => { try { navigator.vibrate?.(p) } catch {} }
let combo = 0, comboAt = 0
export const sfx = {
  tap: () => tone(660, 0.05, 'square', 0.04, 900),
  flip: () => tone(420, 0.07, 'triangle', 0.08, 640),
  good: (v = 15) => { // v: 0 si quien llama pone su propia vibración
    const now = performance.now(); combo = now - comboAt < 1500 ? Math.min(combo + 1, 8) : 0; comboAt = now
    const k = Math.pow(2, combo / 12)
    tone(880 * k, 0.1, 'sine', 0.12); tone(1320 * k, 0.16, 'sine', 0.09, null, 0.06); if (v) vib(v)
  },
  star: () => { [1046, 1318, 1568, 2093].forEach((f, i) => tone(f, 0.18, 'sine', 0.1, null, i * 0.06)); vib(25) },
  bad: (v = [50, 30, 50]) => { combo = 0; tone(200, 0.2, 'sawtooth', 0.09, 110); tone(150, 0.25, 'square', 0.04, 90, 0.04); if (v) vib(v) },
  boom: () => { noise(0.5, 0.5); tone(120, 0.4, 'sine', 0.2, 50); vib([80, 40, 80]) },
  splash: () => { noise(0.18, 0.25, 6000, 900); vib(10) },
  go: () => { tone(1046, 0.12, 'square', 0.07); vib(25) },
  // cuenta atrás: timbal + campana que sube en cada número y cascabeles
  count: (n = 3) => {
    const f = [0, 1047, 784, 659][n] || 659
    tone(130, 0.32, 'sine', 0.32, 52); noise(0.05, 0.16, 900, 200)
    tone(f, 0.5, 'triangle', 0.11); tone(f * 2, 0.35, 'sine', 0.05); tone(f * 3.01, 0.16, 'sine', 0.025)
    ;[0.4, 0.5, 0.6].forEach((d) => tone(6200, 0.04, 'square', 0.008, null, d)); vib(25)
  },
  start: () => {
    noise(0.7, 0.3, 9000, 700); tone(98, 0.5, 'sine', 0.34, 46)
    ;[523, 659, 784, 1047].forEach((f, i) => tone(f, 0.6 - i * 0.05, 'triangle', 0.075, null, i * 0.035)); [1568, 2093, 2637].forEach((f, i) => tone(f, 0.2, 'sine', 0.04, null, 0.16 + i * 0.07)); vib([30, 30, 60])
  },
  level: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.16, 'triangle', 0.12, null, i * 0.09)),
  end: () => [784, 659, 523, 659, 784, 1046].forEach((f, i) => tone(f, 0.2, 'triangle', 0.12, null, i * 0.12)),
}
// Contexto de audio compartido para juegos con sonidos propios (null si está en silencio)
export const rawCtx = ctx
export const audioCtx = () => (isMuted() ? null : ctx())
// Acceso a los generadores para juegos con sonidos o música propios (respetan el silencio)
export const synth = { tone, noise }
