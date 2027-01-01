// Los sonidos de Pólvora y polvorones, hechos al momento. Uno por suceso de la partida, y una musiquilla de fondo.
import { audioCtx, isMuted, isMusicOff, sfx, synth } from '../games/sfx'

const { tone, noise } = synth, al = (a, b) => a + Math.random() * (b - a), ult = {}
const cada = (k, ms) => { const t = performance.now(); if (t - (ult[k] || -1e9) < ms) return false; ult[k] = t; return true }
const voz = { // un gritito distinto para cada uno
  miguel: 190, pablo: 170, antonio: 160, mario: 150, michel: 200, alvarito: 180, mabel: 330, andrea: 310, cristina: 340, paula: 320, camille: 350, carmen: 300, esther: 335, claudia: 360,
}
export function suena(e) {
  switch (e.t) {
    case 'bum': if (!cada('bum', 45)) return; if (e.r < 8) return tone(170, 0.1, 'square', 0.08, 80); { const k = Math.min(1, e.r / 90); noise(0.25 + k * 0.5, 0.22 + k * 0.34, 900 + 1400 * (1 - k), 70); tone(120 - k * 40, 0.25 + k * 0.3, 'sine', 0.16 + k * 0.12, 38) } if (e.oro) [988, 1319, 1568, 2093].forEach((f, i) => tone(f, 0.14, 'triangle', 0.05, null, 0.06 + i * 0.05)); if (e.jarabe) [660, 880, 1100].forEach((f, i) => tone(f, 0.16, 'sine', 0.08, null, i * 0.06)); break
    case 'tira': noise(0.16, 0.14, 500, 3200); tone(260, 0.14, 'sine', 0.1, 640); break
    case 'pupa': if (cada('pupa' + e.c.id, 240) && e.n > 2) { const f = voz[e.c.k] * al(0.95, 1.08); tone(f * 1.7, 0.13, 'sawtooth', 0.045, f * 2.3); tone(f * 2.2, 0.16, 'triangle', 0.07, f * 1.1, 0.1) } break
    case 'cura': [523, 659, 784].forEach((f, i) => tone(f, 0.14, 'sine', 0.08, null, i * 0.07)); break
    case 'bota': if (cada('bota', 70)) tone(Math.min(520, 180 + e.v * 0.5), 0.07, 'sine', Math.min(0.14, e.v / 3200 + 0.03), 130); break
    case 'agua': noise(0.5, 0.34, 2600, 260); tone(300, 0.35, 'sine', 0.12, 70); [420, 560, 700].forEach((f, i) => tone(f, 0.07, 'sine', 0.06, f * 1.4, 0.35 + i * 0.1)); break
    case 'chof': noise(0.25, 0.2, 2200, 300); break
    case 'salta': tone(260, 0.13, 'sine', 0.08, 560); break
    case 'pisa': if (cada('pisa', 120)) { noise(0.07, 0.12, 500, 120) } break
    case 'golpe': if (e.v > 260 && cada('golpe', 120)) { noise(0.1, 0.2, 700, 110); tone(110, 0.1, 'sine', 0.12, 60) } break
    case 'turno': [659, 880].forEach((f, i) => tone(f, 0.13, 'triangle', 0.08, null, i * 0.1)); break
    case 'baja': [392, 370, 349, 262].forEach((f, i) => tone(f, 0.24, 'triangle', 0.09, null, i * 0.19)); break
    case 'caja': [1047, 1319, 1568].forEach((f, i) => tone(f, 0.18, 'sine', 0.05, null, i * 0.09)); break
    case 'coge': sfx.star(); break
    case 'mina': for (let i = 0; i < 6; i++) tone(1600, 0.05, 'square', 0.035, null, i * 0.15); break
    case 'zas': noise(0.08, 0.4, 5200, 700); tone(210, 0.12, 'square', 0.07, 90); break
    case 'aire': noise(0.16, 0.12, 700, 2600); break
    case 'pasa': if (e.quien === 'trineo') for (let i = 0; i < 16; i++) tone(al(2400, 2900), 0.05, 'square', 0.014, null, i * 0.13); else [480, 460, 480, 440].forEach((f, i) => tone(f, 0.07, 'square', 0.035, null, i * 0.11)); break
    case 'gordo': for (let i = 0; i < 9; i++) tone(700 - i * 45, 0.08, 'triangle', 0.06, null, i * 0.07); break
    case 'glu': if (cada('glu', 260)) [620, 540, 660, 500, 640].forEach((f, i) => tone(f, 0.05, 'sawtooth', 0.045, f * 0.8, i * 0.055)); break
    case 'haba': [392, 330, 262, 196].forEach((f, i) => tone(f, 0.2, 'square', 0.05, f * 0.94, i * 0.17)); break
    case 'deshace': for (let i = 0; i < 12; i++) tone(1200 - i * 70, 0.06, 'triangle', 0.06, null, i * 0.05); break
    case 'grito': tone(420, 0.5, 'sawtooth', 0.12, 620); tone(840, 0.5, 'square', 0.05, 1100); noise(0.4, 0.16, 3000, 800); break
    case 'chorro': noise(0.26, 0.1, 4200, 1800); break
    case 'obus': noise(0.14, 0.26, 900, 160); tone(150, 0.16, 'sine', 0.16, 60); break
    case 'rayo': for (let i = 0; i < 7; i++) { noise(0.05, 0.22, 7000, 2600, i * 0.07); tone(al(900, 1900), 0.05, 'sawtooth', 0.04, 200, i * 0.07) } break
    case 'duerme': [523, 494, 440, 392, 330].forEach((f, i) => tone(f, 0.28, 'sine', 0.07, null, i * 0.15)); break
    case 'peste': tone(120, 0.32, 'sawtooth', 0.07, 70); break
    case 'rebaja': [1568, 2093].forEach((f, i) => tone(f, 0.16, 'square', 0.04, null, i * 0.08)); break
    case 'expulsa': tone(330, 0.12, 'square', 0.07, 300); tone(220, 0.28, 'square', 0.07, 150, 0.12); break
    case 'sale': case 'llega': noise(0.3, 0.14, 600, 3600); tone(880, 0.16, 'sine', 0.07, null, 0.1); tone(660, 0.2, 'sine', 0.07, null, 0.26); break
    case 'marea': noise(1.2, 0.3, 400, 1500); tone(98, 0.9, 'sawtooth', 0.07, 130); break
    case 'tiempo': tone(220, 0.3, 'square', 0.06, 160); break
    case 'no': tone(190, 0.1, 'square', 0.045, 140); break
    case 'tabla': noise(0.08, 0.26, 700, 200); tone(190, 0.1, 'triangle', 0.12, 120); break
    case 'fin': sfx.end(); break
  }
}
export const tic = () => tone(1300, 0.04, 'square', 0.035), tensa = (k) => { if (cada('tensa', 55)) tone(180 + k * 420, 0.04, 'triangle', 0.035) }, tap = () => sfx.tap()

// Jingle Bells (1857, de dominio público), con contrabajo de chiste. Se encola de poco en poco para que no se acumule nada
const S = [[76, 1], [76, 1], [76, 2], [76, 1], [76, 1], [76, 2], [76, 1], [79, 1], [72, 1.5], [74, 0.5], [76, 4], [77, 1], [77, 1], [77, 1.5], [77, 0.5], [77, 1], [76, 1], [76, 1], [76, 0.5], [76, 0.5], [76, 1], [74, 1], [74, 1], [76, 1], [74, 2], [79, 2],
  [76, 1], [76, 1], [76, 2], [76, 1], [76, 1], [76, 2], [76, 1], [79, 1], [72, 1.5], [74, 0.5], [76, 4], [77, 1], [77, 1], [77, 1.5], [77, 0.5], [77, 1], [76, 1], [76, 1], [76, 0.5], [76, 0.5], [79, 1], [79, 1], [77, 1], [74, 1], [72, 4]]
const B = [48, 55, 48, 55, 48, 55, 48, 55, 53, 48, 48, 55, 50, 57, 55, 43, 48, 55, 48, 55, 48, 55, 48, 55, 53, 48, 48, 55, 55, 43, 48, 48], hz = (n) => 440 * 2 ** ((n - 69) / 12)
export class Musica {
  constructor() { this.i = 0; this.b = 0; this.hasta = 0 }
  tick() { // se llama a menudo; solo pone lo que va a sonar en el próximo cuarto de segundo
    const c = audioCtx(); if (!c || isMuted() || isMusicOff() || c.state !== 'running') { this.hasta = 0; return }
    const t = c.currentTime, N = 0.25; if (this.hasta < t) { this.hasta = this.bajo = t + 0.1; this.i = this.b = 0 }
    while (this.hasta < t + 0.3) { const [n, d] = S[this.i % S.length], a = this.hasta - t; tone(hz(n - 12), 0.2 * d, 'triangle', 0.018, null, a); tone(hz(n), 0.1, 'sine', 0.007, null, a); this.hasta += d * N; this.i++ }
    while (this.bajo < t + 0.3) { const a = this.bajo - t; tone(hz(B[this.b % B.length]), 0.22, 'triangle', 0.045, null, a); noise(0.03, 0.018, 7000, 4000, a + N); this.bajo += N * 2; this.b++ }
  }
}
