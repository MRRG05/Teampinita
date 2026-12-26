// Sonidos de las escenas, sintetizados como los demás de la app
import { fanfarria } from '../../fanfarria'
import { sfx, synth } from '../../games/sfx'

const { tone, noise } = synth, serie = (n, d, f) => { for (let i = 0; i < n; i++) f(i, i * d) }
export const son = {
  nada() {}, cartel: () => { tone(196, 0.3, 'triangle', 0.12, 98); [784, 1047].forEach((f, i) => tone(f, 0.25, 'triangle', 0.05, null, 0.05 + i * 0.07)) },
  corre: () => serie(8, 0.09, (i, t) => tone(150 + (i % 2) * 40, 0.05, 'triangle', 0.06, 90, t)), humo: () => { noise(0.6, 0.35, 900, 200); [330, 311, 294, 466].forEach((f, i) => tone(f, 0.16, 'square', 0.035, null, 0.1 + i * 0.1)) },
  come: () => serie(4, 0.18, (_, t) => tone(320, 0.05, 'square', 0.05, 140, t)), sirve: () => { noise(0.6, 0.14, 1800, 3400); tone(300, 0.55, 'sine', 0.06, 760) },
  dados: () => { serie(9, 0.075, (i, t) => tone(900 - i * 40 + (i % 3) * 160, 0.03, 'square', 0.05, 500, 0.12 + t)); tone(120, 0.12, 'sine', 0.2, 70, 0.5) }, rayo: () => { noise(0.5, 0.5, 7000, 300); tone(90, 0.5, 'sawtooth', 0.1, 40); tone(1800, 0.12, 'square', 0.05, 200) },
  hipo: () => { tone(420, 0.09, 'sine', 0.14, 900); tone(300, 0.3, 'triangle', 0.06, 180, 0.2) }, tira: () => noise(0.12, 0.1, 1200, 3800), da: (v) => { noise(0.14, 0.12 + v * 0.03, 5200, 500); tone(150 + v * 26, 0.12, 'sine', 0.16, 60); try { navigator.vibrate?.(8 + v * 3) } catch { /* sin vibración */ } },
  duelo: () => { noise(0.3, 0.2, 700, 4200); tone(98, 0.5, 'sawtooth', 0.12, 49, 0.32); noise(0.35, 0.4, 3800, 120, 0.32); [196, 294, 392].forEach((f) => tone(f, 0.45, 'square', 0.04, null, 0.32)); try { navigator.vibrate?.([0, 320, 60]) } catch { /* sin vibración */ } },
  bestial: () => { noise(0.4, 0.5, 6000, 90); tone(110, 0.4, 'sine', 0.32, 34); tone(660, 0.12, 'square', 0.05, 180); try { navigator.vibrate?.([45, 25, 60]) } catch { /* sin vibración */ } },
  suspense: () => { for (let i = 0; i < 6; i++) tone(74, 0.09, 'sine', 0.2, 52, i * 0.11); tone(220, 0.8, 'triangle', 0.05, 880) }, cohete: () => { tone(500, 0.35, 'sine', 0.035, 1900); noise(0.5, 0.16, 5200, 300); serie(6, 0.05, (_, t) => noise(0.05, 0.07, 6000, 3000, 0.45 + t)) },
  publico: () => { noise(1.3, 0.13, 900, 1700); [523, 659, 784].forEach((f, i) => tone(f * 0.98, 0.9, 'sawtooth', 0.014, f * 1.12, 0.05 * i)) },
  bolon: () => { tone(70, 0.9, 'sawtooth', 0.09, 160); noise(0.9, 0.2, 400, 1400) }, golpe: () => sfx.boom(), gana: () => fanfarria.tachan(true), pierde: () => [392, 370, 349, 262].forEach((f, i) => tone(f, i === 3 ? 0.6 : 0.2, 'triangle', 0.1, i === 3 ? 230 : null, i * 0.19)),
  corta: (i) => { noise(0.1, 0.16, 5000, 2500); tone(520 + i * 60, 0.05, 'square', 0.03) }, moneda: (i = 0) => { tone(988 * 2 ** (i / 12), 0.07, 'square', 0.05); tone(1319 * 2 ** (i / 12), 0.22, 'square', 0.045, null, 0.07) },
  cinta: () => serie(12, 0.12, (i, t) => tone(180 + i * 22, 0.06, 'triangle', 0.07, 120, t)), claxon: () => { for (const d of [0, 0.18]) { tone(415, 0.13, 'sawtooth', 0.06, null, d); tone(523, 0.13, 'sawtooth', 0.06, null, d) } }, motor: () => { tone(62, 0.9, 'sawtooth', 0.09, 46); noise(0.9, 0.09, 500, 160) }, freno: () => { noise(0.35, 0.12, 5000, 6000); tone(1200, 0.3, 'sine', 0.02, 900) },
}
