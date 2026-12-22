import { rawCtx, synth } from './games/sfx'

// Sonidos de la cuenta atrás, la portada y la gala. Si el móvil aún no deja sonar nada (no se ha tocado la pantalla), no
// se encola: si no, sonaría todo de golpe con el primer toque.
const on = () => rawCtx()?.state === 'running'
const vib = (p) => { try { navigator.vibrate?.(p) } catch {} }
export const fanfarria = {
  // 10, 9, 8… cada número un poco más agudo
  latido(n) {
    vib(n <= 3 ? [40, 40, 40] : 25); if (!on()) return
    synth.tone(118, 0.34, 'sine', 0.34, 46); synth.noise(0.05, 0.14, 900, 200)
    synth.tone(392 * 2 ** ((10 - n) / 12), 0.32, 'triangle', n <= 3 ? 0.13 : 0.08)
  },
  redoble(secs) {
    if (!on()) return
    const n = Math.round(secs * 17)
    for (let i = 0; i < n; i++) synth.tone(196 + (i % 2) * 14, 0.05, 'triangle', 0.025 + 0.09 * (i / n) ** 1.5, 120, i / 17)
  },
  tachan(big = true) {
    vib(big ? [60, 40, 120] : 30); if (!on()) return
    synth.noise(big ? 0.9 : 0.4, big ? 0.3 : 0.16, 9000, 700); synth.tone(98, 0.5, 'sine', 0.32, 46)
    ;(big ? [523, 659, 784, 1047, 1319] : [523, 659, 784]).forEach((f, i) => { synth.tone(f, big ? 0.9 : 0.45, 'triangle', 0.075, null, i * 0.06); if (big) synth.tone(f, 0.5, 'sawtooth', 0.018, null, 0.42 + i * 0.03) })
    if (big) [1568, 2093, 2637, 3136].forEach((f, i) => synth.tone(f, 0.25, 'sine', 0.035, null, 0.3 + i * 0.08))
  },
}
