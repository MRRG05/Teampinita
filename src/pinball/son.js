// Los ruidos de Piñaball y su musiquilla (cadencia andaluza con palmas), todo sintetizado con los de la app: respeta el botón de sonido.
import { fanfarria } from '../fanfarria'
import { isMusicOff, isMuted, rawCtx, sfx, synth } from '../games/sfx'

const { tone, noise } = synth, vib = (p) => { try { navigator.vibrate?.(p) } catch {} }
const sube = (l, tipo = 'triangle', v = 0.1, d = 0.06, dura = 0.2) => l.forEach((f, i) => tone(f, dura, tipo, v, null, i * d))
let ultimo = {}
export function suena(q, d) {
  const ya = performance.now(); if (ya - (ultimo[q] || 0) < (q === 'pared' ? 70 : q === 'molino' ? 35 : 20)) return; ultimo[q] = ya
  const f = {
    pala: () => { noise(0.045, 0.2, 1800, 300); tone(170, 0.05, 'square', 0.05, 90) },
    palazo: () => tone(320, 0.05, 'triangle', Math.min(0.16, d.f / 7000), 160),
    pared: () => tone(900, 0.03, 'triangle', Math.min(0.06, d.f / 14000), 500),
    lanza: () => { noise(0.25, 0.16, 5000, 500); tone(180, 0.3, 'sawtooth', 0.05, 900) },
    flojo: () => tone(260, 0.22, 'triangle', 0.09, 130),
    tope: () => { const n = [392, 494, 587][d.i]; tone(110, 0.1, 'sine', 0.3, 48); tone(n * 2, 0.2, 'square', 0.035, n * 2.02); tone(n * 3, 0.16, 'sine', 0.07); vib(12) },
    goma: () => { tone(210, 0.1, 'sawtooth', 0.07, 520); vib(10) },
    molino: () => tone(1500 + Math.random() * 200, 0.025, 'square', 0.022),
    carril: () => sube([880, 1319], 'triangle', 0.09, 0.05),
    letra: () => { noise(0.06, 0.22, 1400, 200); tone(660 + d.i * 90, 0.16, 'square', 0.045) },
    diana: () => sube([740, 988], 'square', 0.035, 0.05, 0.1),
    malo: () => { [196, 185, 175, 98].forEach((x, i) => tone(x, i === 3 ? 0.9 : 0.24, 'sawtooth', 0.09, x * 0.94, i * 0.2)); noise(0.8, 0.12, 700, 90); vib([60, 40, 60]) },
    daño: () => { sfx.boom(); tone(700, 0.25, 'sawtooth', 0.06, 180) },
    vencido: () => { sfx.boom(); setTimeout(() => fanfarria.tachan(true), 160) },
    multi: () => { sube([523, 659, 784, 1047, 784, 1047, 1319], 'square', 0.045, 0.07, 0.12); vib([30, 30, 30]) },
    amigo: () => { sube([659, 784, 1047, 1319], 'triangle', 0.1, 0.06, 0.24); vib(25) },
    foto: () => { noise(0.12, 0.35, 9000, 3000); setTimeout(() => fanfarria.tachan(true), 200) },
    torre: () => { for (let i = 0; i < 9; i++) tone(520 * 2 ** (i / 9), 0.12, 'triangle', 0.07, null, i * 0.05); [0.5, 0.78].forEach((t) => { tone(784, 0.8, 'sine', 0.12, null, t); tone(1568 * 1.19, 0.5, 'sine', 0.04, null, t) }) },
    gordo: () => fanfarria.tachan(true),
    tragaperras: () => { for (let i = 0; i < 16; i++) tone(420 + (i % 4) * 120, 0.05, 'square', 0.03, null, i * 0.1) },
    premio: () => { sube([784, 988, 1175, 1568], 'square', 0.045, 0.07, 0.16); vib([20, 20, 40]) },
    escupe: () => { tone(120, 0.16, 'sine', 0.3, 420); noise(0.08, 0.16, 2500, 400) },
    mult: () => sube([523, 659, 784, 1047, 1319], 'triangle', 0.1, 0.05, 0.3),
    punteria: () => sube([1047, 1319, 1568, 2093], 'triangle', 0.1, 0.05, 0.2),
    orbita: () => tone(400, 0.35, 'triangle', 0.09, 1300),
    salvabolas: () => sube([587, 880], 'triangle', 0.1, 0.09, 0.3),
    salvada: () => sube([392, 523, 659, 784], 'triangle', 0.1, 0.07, 0.2),
    cae: () => tone(300, 0.5, 'triangle', 0.12, 70),
    pierde: () => { [330, 294, 262, 196].forEach((x, i) => tone(x, i === 3 ? 0.6 : 0.2, 'triangle', 0.1, x * 0.97, 0.1 + i * 0.17)); vib([50, 40, 90]) },
    empujon: () => { noise(0.1, 0.2, 500, 100); vib(40) },
  }[q]
  f?.()
}

// La m, Sol, Fa y Mi: dos compases de palmas por acorde y la melodía de arriba cambia de una vuelta a otra
const ACORDES = [[110, 440, 523, 659], [98, 392, 494, 587], [87.3, 349, 440, 523], [82.4, 330, 415, 494]]
const PUNTEO = ['0.1.2.3.2.1.2.1.', '3.2.1.2.0.1.2.1.', '..3.2.3.1.2.0...', '3321..2210..1...'], PALMAS = 'x..x..x.x.x.x...'
let reloj = 0, paso = 0, cuando = 0
export const musiquilla = {
  marcha: false,
  toca() {
    this.para(); paso = 0; cuando = 0
    reloj = setInterval(() => {
      const A = rawCtx(); if (!A || A.state !== 'running' || isMuted() || isMusicOff() || document.hidden) { cuando = 0; return }
      const dt = this.marcha ? 0.094 : 0.12, ya = A.currentTime
      if (cuando < ya) cuando = ya + 0.05
      while (cuando < ya + 0.3) {
        const e = cuando - ya, i = paso % 16, c = ACORDES[Math.floor(paso / 16) % 4], v = Math.floor(paso / 64) % 4, n = PUNTEO[(v + Math.floor(paso / 16)) % 4][i]
        if (i % 4 === 0) tone(c[0] * (i === 12 ? 1.5 : 1), 0.2, 'triangle', 0.1, null, e)
        if (n !== '.') tone(c[1 + (+n % 3)] * (n === '3' ? 2 : 1), 0.13, 'triangle', 0.034, null, e)
        if (PALMAS[i] === 'x') noise(0.035, this.marcha ? 0.05 : 0.035, 5200, 1700, e)
        cuando += dt; paso++
      }
    }, 110)
  },
  para() { clearInterval(reloj); reloj = 0; this.marcha = false },
}
