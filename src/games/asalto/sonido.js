// El sonido del asalto: cada ruido se fabrica una vez (sin archivos) y luego se toca con su sitio, a izquierda o derecha y más o menos lejos.
import { rawCtx, isMuted } from '../sfx'

const SR = 24000, TAU = Math.PI * 2, R = () => Math.random() * 2 - 1, ex = Math.exp
// Un ruido = duración y una función que rellena la onda. n: ruido filtrado; s: tono que cae de f0 a f1
const n = (d, f, k, g = 1, at = 0) => (o) => { let y = 0, i0 = at * SR, N = Math.min(o.length, i0 + d * SR * 6); for (let i = i0 | 0; i < N; i++) { const t = (i - i0) / SR, c = 1 - ex((-TAU * (f + (k - f) * Math.min(1, t / d))) / SR); y += c * (R() - y); o[i] += y * g * ex((-t * 4) / d) * Math.min(1, t * 900) } } // ruido sordo
const h = (d, f, g = 1, at = 0) => (o) => { let y = 0, i0 = at * SR, N = Math.min(o.length, i0 + d * SR * 6), c = 1 - ex((-TAU * f) / SR); for (let i = i0 | 0; i < N; i++) { const t = (i - i0) / SR, r = R(); y += c * (r - y); o[i] += (r - y) * g * ex((-t * 4) / d) * Math.min(1, t * 900) } } // ruido agudo
const s = (d, f0, f1, g = 1, at = 0, w = 0) => (o) => { let p = 0, i0 = at * SR, N = Math.min(o.length, i0 + d * SR * 5); for (let i = i0 | 0; i < N; i++) { const t = (i - i0) / SR, f = f1 + (f0 - f1) * ex((-t * 5) / d); p += (TAU * f) / SR; const v = Math.sin(p); o[i] += (w === 1 ? Math.sign(v) * 0.6 : w === 2 ? (((p / TAU) % 1) * 2 - 1) * 0.7 : v) * g * ex((-t * 4) / d) * Math.min(1, t * 700) } } // tono
const u = (d, f0, f1, g = 1, at = 0, w = 0, vib = 0) => (o) => { let p = 0, i0 = at * SR, N = Math.min(o.length, i0 + d * SR); for (let i = i0 | 0; i < N; i++) { const q = (i - i0) / (d * SR), t = q * d; p += (TAU * (f0 * (f1 / f0) ** q) * (1 + vib * Math.sin(t * 60))) / SR; const v = Math.sin(p); o[i] += (w === 1 ? Math.sign(v) * 0.6 : w === 2 ? (((p / TAU) % 1) * 2 - 1) * 0.7 : v) * g * Math.min(1, q * 12, (1 - q) * 6) } } // tono sostenido
const b = (d, f0, f1, res, g = 1, at = 0) => (o) => { let lo = 0, ba = 0, i0 = at * SR, N = Math.min(o.length, i0 + d * SR); for (let i = i0 | 0; i < N; i++) { const q = (i - i0) / (d * SR), f = 2 * Math.sin((Math.PI * (f0 * (f1 / f0) ** q)) / SR), hi = R() - lo - res * ba; ba += f * hi; lo += f * ba; o[i] += ba * g * Math.sin(Math.PI * Math.min(1, q)) } } // soplido que barre
export const RUIDOS = { n, h, s, u, b } // para quien quiera fabricar los suyos (La venganza de ???)
const REC = {
  tiro: [0.26, 2.2, h(0.012, 3000, 0.7), s(0.06, 420, 95, 1), n(0.05, 3200, 500, 1.5), n(0.2, 900, 200, 0.4)],
  escopeta: [0.6, 2.6, h(0.016, 2600, 0.8), s(0.15, 230, 42, 1.2), n(0.1, 2600, 400, 2.2), n(0.42, 1000, 120, 1.2)],
  uva: [0.12, 1.8, s(0.035, 700, 170, 1), h(0.012, 3500, 0.5), n(0.04, 2000, 600, 0.8)],
  roscon: [0.7, 2.2, s(0.22, 190, 40, 1.2), n(0.16, 1500, 200, 1.6), b(0.5, 700, 1700, 0.5, 0.35, 0.03)],
  explosion: [1.5, 2.6, h(0.02, 1800, 0.8), s(0.42, 120, 28, 1.4), n(0.3, 2200, 200, 2), n(1.1, 700, 70, 2.2), n(0.1, 3000, 900, 0.5, 0.12), n(0.09, 3000, 900, 0.4, 0.22), n(0.08, 3000, 900, 0.35, 0.35)],
  carton: [0.12, 1.5, n(0.05, 1900, 500, 1.6), s(0.05, 260, 130, 0.8)],
  rompe: [0.5, 2, n(0.08, 2600, 500, 1.6), n(0.06, 3000, 900, 1, 0.05), n(0.07, 2200, 700, 0.9, 0.11), n(0.05, 2600, 900, 0.7, 0.18), s(0.14, 170, 60, 1), h(0.05, 2500, 0.3, 0.03)],
  golpe: [0.14, 1.6, s(0.06, 330, 120, 1), n(0.035, 1600, 500, 0.9)],
  campana: [0.6, 1.1, s(0.4, 1568, 1568, 0.55), s(0.3, 3136, 3136, 0.28), s(0.16, 4704, 4704, 0.18), s(0.06, 700, 300, 0.6)],
  ko: [0.34, 1, u(0.1, 900, 1500, 0.35, 0, 0, 0.05), u(0.2, 1500, 420, 0.4, 0.1, 0, 0.07), n(0.05, 1500, 400, 0.8)],
  nieve: [0.24, 1.5, n(0.06, 3600, 800, 1.5), h(0.09, 2600, 0.45), s(0.07, 170, 70, 0.8)],
  hiere: [0.5, 1.8, s(0.16, 190, 55, 1.3), n(0.1, 2800, 400, 1.6), h(0.16, 2200, 0.35)],
  lanza: [0.16, 1.5, s(0.06, 380, 190, 0.8), n(0.05, 1500, 500, 1)],
  canon: [0.7, 2.2, s(0.26, 140, 38, 1.4), n(0.24, 1300, 140, 1.8)],
  persiana: [0.8, 1.4, ...Array.from({ length: 13 }, (_, i) => h(0.018, 1500, 0.5, i * 0.045)), b(0.62, 420, 900, 0.3, 0.3)],
  carga: [0.34, 1, u(0.32, 320, 900, 0.5, 0, 1)], mecha: [1.3, 1, h(1, 3400, 0.35)], laser: [1.2, 1, u(1.15, 900, 2300, 0.3)],
  golpazo: [0.8, 2.4, s(0.34, 105, 30, 1.6), n(0.2, 700, 90, 1.8), n(0.1, 2000, 500, 0.6, 0.02)],
  acelera: [1.3, 1.4, u(1.2, 52, 150, 0.7, 0, 2), u(1.2, 104, 304, 0.25, 0, 2), n(0.6, 500, 300, 0.5)],
  pip: [0.24, 1, u(0.2, 1040, 1040, 0.45, 0, 1)], cascabel2: [0.3, 1, s(0.2, 5200, 5200, 0.2), s(0.16, 6700, 6700, 0.18, 0.05), s(0.16, 5900, 5900, 0.18, 0.1)],
  puf: [0.3, 1.2, n(0.16, 1500, 300, 1.3), u(0.16, 500, 1100, 0.18)], cae: [0.24, 1.6, s(0.09, 170, 60, 1), n(0.06, 1200, 300, 1.1)], pisada: [0.36, 2, s(0.16, 95, 36, 1.4), n(0.09, 600, 120, 1.2)],
  vapor: [1.6, 1, h(1.3, 2600, 0.5)], gira: [1, 1.3, u(0.95, 40, 240, 0.4, 0, 2), u(0.95, 80, 480, 0.2, 0, 1)], susto: [0.3, 1, u(0.13, 620, 1500, 0.5, 0, 0, 0.03), u(0.1, 1500, 1300, 0.4, 0.13)],
  recarga1: [0.14, 1.6, h(0.02, 1800, 0.9), s(0.04, 900, 500, 0.4), h(0.014, 2600, 0.6, 0.06)], recarga2: [0.2, 1.8, h(0.022, 1500, 1), s(0.05, 520, 240, 0.8), h(0.02, 2200, 0.8, 0.075), s(0.03, 1200, 700, 0.4, 0.075)], vacio: [0.07, 1, h(0.012, 2600, 0.8)],
  cambia: [0.26, 1.4, b(0.14, 900, 2600, 0.5, 0.4), h(0.02, 1700, 0.9, 0.12), s(0.04, 620, 300, 0.5, 0.12)], paso: [0.1, 1.2, n(0.035, 900, 260, 1.3), h(0.02, 2400, 0.12)], esquiva: [0.36, 1.2, b(0.34, 500, 2400, 0.6, 0.75)],
  coge: [0.5, 1, s(0.16, 784, 784, 0.4), s(0.16, 1175, 1175, 0.4, 0.07), s(0.26, 1568, 1568, 0.4, 0.14)], cura: [0.6, 1, s(0.2, 523, 523, 0.4), s(0.2, 659, 659, 0.4, 0.08), s(0.2, 784, 784, 0.4, 0.16), s(0.3, 1046, 1046, 0.4, 0.24)],
  turron: [0.34, 2, b(0.12, 700, 2600, 0.5, 0.5), n(0.05, 2600, 600, 1.8, 0.09), s(0.09, 300, 90, 1.3, 0.09), h(0.02, 1800, 0.7, 0.09)], patada: [1.2, 2.6, s(0.3, 130, 32, 1.6), n(0.14, 2600, 300, 2), n(0.1, 3000, 800, 1, 0.07), h(0.05, 1500, 0.8, 0.02), n(0.6, 700, 100, 1.2), s(0.3, 620, 600, 0.25, 0.01, 1)],
  grito: [1.3, 2.2, s(0.5, 170, 34, 1.5), b(0.9, 300, 3200, 0.4, 0.9), n(0.5, 1800, 200, 1.4)], alarma: [0.9, 1, u(0.44, 620, 880, 0.35, 0, 1), u(0.44, 880, 620, 0.35, 0.44, 1)], apagon: [1, 1.6, u(0.9, 380, 40, 0.6, 0, 2), h(0.04, 1500, 0.8), n(0.3, 600, 90, 1.2)], luz: [0.5, 1.4, h(0.02, 1500, 0.8), u(0.4, 100, 120, 0.3, 0.02, 2)],
  latido: [0.5, 1.4, s(0.1, 80, 46, 1.2), s(0.1, 72, 42, 1, 0.17)], cohete: [1.3, 1.4, b(1.2, 700, 3200, 0.35, 0.8), n(0.2, 1500, 400, 1)], silba: [1, 1, u(0.95, 1700, 520, 0.28, 0, 0, 0.01)], gong: [2.4, 1.1, s(1.9, 262, 262, 0.55), s(1.5, 523, 523, 0.4), s(1.1, 786, 786, 0.22), s(0.8, 1240, 1240, 0.14), s(0.06, 500, 200, 0.5)],
  claxon: [0.7, 1.3, u(0.6, 311, 311, 0.4, 0, 2), u(0.6, 392, 392, 0.35, 0, 2)], bien: [0.7, 1, s(0.2, 659, 659, 0.35), s(0.2, 880, 880, 0.35, 0.09), s(0.4, 1319, 1319, 0.4, 0.18)], medalla: [1.4, 1.1, s(0.3, 523, 523, 0.4, 0, 1), s(0.3, 659, 659, 0.4, 0.11, 1), s(0.3, 784, 784, 0.4, 0.22, 1), s(0.9, 1046, 1046, 0.45, 0.33, 1), s(0.9, 1318, 1318, 0.25, 0.33)], tictac: [0.08, 1, s(0.03, 2200, 1500, 0.6)], teletipo: [0.05, 1, h(0.01, 2000, 0.6)],
  rambo: [2.7, 1.5, ...Array.from({ length: 9 }, (_, i) => h(0.05, 1500, 0.35 + i * 0.03, i * 0.045)), n(0.5, 500, 60, 1.6, 0.42), s(0.4, 110, 30, 1.4, 0.42), ...[0, 0.14, 0.28].flatMap((a) => [u(0.11, 220, 220, 0.3, a, 2), u(0.11, 330, 330, 0.26, a, 2)]), ...[174.6, 261.6, 349.2, 440, 523.2].map((f, i) => u(1.9, f, f, 0.26 - i * 0.02, 0.42, 2, 0.006)), h(1.2, 5200, 0.22, 0.42)], // redoble, metales y platillo
  motor: [1, 1.2, (o) => { let y = 0; for (let i = 0; i < o.length; i++) { const t = i / SR, f = 44; let v = 0; for (let j = 1; j < 9; j++) v += Math.sin(TAU * f * j * t + j) / j; y += 0.2 * (R() - y); o[i] = v * 0.4 * (0.75 + 0.25 * Math.sin(TAU * 11 * t)) + y * 0.2 } }],
  heli: [0.72, 1.7, (o) => { const N = o.length; for (let j = 0; j < 8; j++) { const i0 = Math.round((j * N) / 8), g = j % 2 ? 0.86 : 1; let y = 0, z = 0; for (let i = 0; i < SR * 0.16; i++) { const t = i / SR, e = Math.min(1, t * 160) * ex(-t * 30); y += 0.09 * (R() - y); z += 0.4 * (R() - z); o[(i0 + i) % N] += (y * 5.2 + z * 0.5 * ex(-t * 50) + Math.sin(TAU * (74 - t * 170) * t) * 1.1) * e * g } } for (let i = 0; i < N; i++) o[i] += Math.sin((TAU * 100 * i) / N * 1.0) * 0.05 + Math.sin((TAU * 201 * i) / N) * 0.03 }], // palas: ocho golpes por vuelta de bucle
}
const REP = { tiro: 0.05, uva: 0.045, carton: 0.035, golpe: 0.03, nieve: 0.05, ko: 0.05, cae: 0.05, paso: 0.12, lanza: 0.04, campana: 0.05, explosion: 0.05, rompe: 0.04 } // cada cuánto se puede repetir

// Con voces, música y golpes a la vez, la suma se pasaba del máximo y chasqueaba: esto la sujeta antes de salir
const tope = (A) => { const l = A.createDynamicsCompressor(), g = A.createGain(); l.threshold.value = -9; l.knee.value = 0; l.ratio.value = 20; l.attack.value = 0.001; l.release.value = 0.12; g.gain.value = 0.72; l.connect(g).connect(A.destination); return l }
export function creaSonido(J, mas) { // mas: ruidos propios de otro juego
  const REC1 = mas ? { ...REC, ...mas } : REC, bufs = {}, ult = {}; let A = null, bus, eco, voz, vivos = 0, bucles = {}
  function monta() {
    const a = rawCtx(); if (!a) return null; if (A === a) return A; A = a; bus = A.createGain(); bus.gain.value = 0.62; const c = A.createDynamicsCompressor(); c.threshold.value = -16; c.ratio.value = 5; c.attack.value = 0.002; c.release.value = 0.14; const sale = mas ? tope(A) : A.destination; bus.connect(c).connect(sale); voz = A.createGain(); voz.gain.value = 1; voz.connect(sale)
    try { const l = Math.floor(SR * 0.7), ir = A.createBuffer(1, l, SR), d = ir.getChannelData(0); for (let i = 0; i < l; i++) d[i] = R() * (1 - i / l) ** 3.2 * (i < 240 ? 0.2 : 1); const cv = A.createConvolver(); cv.buffer = ir; eco = A.createGain(); eco.gain.value = 0.2; eco.connect(cv).connect(bus) } catch { eco = null } return A
  }
  const hazlo = (k) => { const [d, dr, ...f] = REC1[k], N = Math.ceil(d * SR), B = A.createBuffer(1, N, SR), o = B.getChannelData(0); for (const g of f) g(o); let m = 0; for (let i = 0; i < N; i++) { o[i] = Math.tanh(o[i] * dr); m = Math.max(m, Math.abs(o[i])) } const F = Math.min(N, 400); for (let i = 0; i < N; i++) o[i] *= (0.9 / (m || 1)) * (k === 'motor' || k === 'heli' ? 1 : Math.min(1, (N - i) / F)); return (bufs[k] = B) }
  const mudo = () => isMuted() || document.hidden
  const SO = {
    toca(k, { x, z, v = 1, r = 1, pan = 0, tarda = 0 } = {}) {
      if (mudo() || !REC1[k] || !monta()) return; const t = A.currentTime; if (vivos > 26 || t - (ult[k] ?? -9) < (REP[k] || 0.02)) return; ult[k] = t; let g = v; if (x != null) { const dx = x - J.x, dz = z - J.z, d = Math.hypot(dx, dz); g = v / (1 + d * 0.09 + d * d * 0.004); pan = d < 0.6 ? 0 : ((dx * Math.cos(J.yaw) - dz * Math.sin(J.yaw)) / d) * 0.75 } if (g < 0.02) return
      try { const q = A.createBufferSource(), ga = A.createGain(); q.buffer = bufs[k] || hazlo(k); q.playbackRate.value = r * (0.96 + Math.random() * 0.08); ga.gain.value = g; let o = q.connect(ga); if (pan && A.createStereoPanner) { const p = A.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); o = o.connect(p) } o.connect(bus); if (eco && SO.eco) o.connect(eco); vivos++; q.onended = () => { vivos-- }; q.start(t + tarda) } catch {}
    },
    bucle(k, v, r = 1) { // un sonido continuo: v = 0 lo para
      if (mudo()) v = 0; const l = bucles[k]; if (!v) { if (l) { try { l.g.gain.setTargetAtTime(0, A.currentTime, 0.08); l.q.stop(A.currentTime + 0.4) } catch {} delete bucles[k] } return } if (!monta()) return; try { if (!l) { const q = A.createBufferSource(), g = A.createGain(); q.buffer = bufs[k] || hazlo(k); q.loop = true; g.gain.value = 0; q.connect(g).connect(bus); q.start(); bucles[k] = { q, g } } const o = bucles[k]; o.g.gain.setTargetAtTime(v, A.currentTime, 0.06); o.q.playbackRate.setTargetAtTime(r, A.currentTime, 0.08) } catch {}
    },
    get ctx() { return monta() }, get voz() { monta(); return voz }, mudo, eco: true,
    baja(q) { if (A && bus) bus.gain.setTargetAtTime(q ? 0.4 : 0.62, A.currentTime, 0.08) }, // cuando alguien habla, el resto baja un poco
    prepara() { if (!monta()) return; const l = Object.keys(REC1); let i = 0; const sig = () => { if (SO.muerto) return; const f = performance.now(); while (i < l.length && performance.now() - f < 5) { if (!bufs[l[i]]) try { hazlo(l[i]) } catch {} i++ } if (i < l.length) setTimeout(sig, 16) }; sig() }, // los fabrica poco a poco, sin dar tirones
    fin() { SO.muerto = true; for (const k in bucles) SO.bucle(k, 0); try { setTimeout(() => { bus?.disconnect(); voz?.disconnect(); eco?.disconnect() }, 900) } catch {} },
  }
  return SO
}
