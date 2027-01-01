// Los ruidos de la mesa de Piñaball, hechos con cuentas: bobinas, gomas, acero, campanas, agua y pólvora.
// Cada uno devuelve sus muestras (mono, a SR por segundo). Sin navegador: se pueden sacar a un archivo y mirarlos (scripts/pinball.mjs no los usa).
export const SR = 32000
const TAU = Math.PI * 2, az = (a, b) => a + Math.random() * (b - a)

// un tono que se apaga (madera, metal, parche); si f2 es distinto, resbala hasta ahí
function modo(b, f, a, cae, en = 0, f2 = f, ataca = 0.0008) {
  const n0 = Math.floor(en * SR); let fase = 0
  for (let i = n0; i < b.length; i++) { const t = (i - n0) / SR, e = Math.exp(-t / cae); if (e < 0.0006) break; fase += (TAU * (f2 + (f - f2) * Math.exp(-t / (cae * 0.4)))) / SR; b[i] += a * e * Math.min(1, t / ataca) * Math.sin(fase) }
}
// un soplo de ruido por un filtro (bajo, medio o alto) que puede ir moviéndose de f a f2
function soplo(b, a, cae, tipo, f, { en = 0, q = 0.8, f2 = f, ataca = 0.0005, dura = 9 } = {}) {
  const n0 = Math.floor(en * SR), k = 1 / q; let s1 = 0, s2 = 0
  for (let i = n0; i < b.length; i++) {
    const t = (i - n0) / SR, e = t < ataca ? t / ataca : Math.exp(-(t - ataca) / cae); if (e < 0.0006 && t > ataca || t > dura) break
    const g = Math.tan((Math.PI * Math.min(SR * 0.45, f * (f2 / f) ** Math.min(1, t / (cae * 2)))) / SR), a1 = 1 / (1 + g * (g + k)), x = Math.random() * 2 - 1, v3 = x - s2, v1 = a1 * s1 + g * a1 * v3, v2 = s2 + g * a1 * s1 + g * g * a1 * v3
    s1 = 2 * v1 - s1; s2 = 2 * v2 - s2; b[i] += a * e * (tipo === 'bajo' ? v2 : tipo === 'medio' ? v1 * k : x - k * v1 - v2)
  }
}
const barra = (b, f, a, cae, en = 0) => { modo(b, f, a, cae, en); modo(b, f * 2.76, a * 0.35, cae * 0.45, en); modo(b, f * 5.4, a * 0.16, cae * 0.2, en) } // lámina de metal
const bronce = (b, f, a, cae, en = 0) => { for (const [k, v, c] of [[0.5, 0.5, 1.2], [1, 1, 1], [1.19, 0.55, 0.8], [1.5, 0.35, 0.62], [2, 0.6, 0.55], [2.74, 0.34, 0.34], [3.76, 0.2, 0.22], [5.4, 0.12, 0.12]]) modo(b, f * k, a * v, cae * c, en); soplo(b, a * 0.5, 0.004, 'medio', f * 5, { en }) }
function cuerda(b, f, a, cae, en = 0) { // cuerda pulsada: una vuelta de ruido que se va suavizando
  const n = Math.round(SR / f), l = Float32Array.from({ length: n }, () => Math.random() * 2 - 1), n0 = Math.floor(en * SR), g = Math.exp(-1 / (cae * f)); let ant = 0
  for (let i = 0; i < n; i++) { l[i] = ant = ant * 0.45 + l[i] * 0.55 }
  for (let i = n0, j = 0; i < b.length; i++) { const v = l[j], s = l[(j + 1) % n]; b[i] += a * v; l[j] = (v * 0.5 + s * 0.5) * g; j = (j + 1) % n }
}
const rasgueo = (b, notas, en, a) => notas.forEach((f, i) => cuerda(b, f, a, 0.9, en + i * 0.011))
const nota = (n) => 440 * 2 ** ((n - 69) / 12)
// cada ruido: [segundos, cómo se hace, cuánto se aprieta]
const HORNO = {
  pala: [0.2, (b) => { soplo(b, 0.9, 0.0025, 'alto', 3200); modo(b, 105, 1, 0.045, 0, 52); modo(b, 410, 0.4, 0.018); modo(b, 930, 0.28, 0.011); modo(b, 1640, 0.18, 0.008); soplo(b, 0.55, 0.005, 'medio', 1700, { en: 0.021, q: 1.2 }); modo(b, 640, 0.3, 0.014, 0.021) }, 1.5],
  suelta: [0.14, (b) => { modo(b, 130, 0.7, 0.026, 0, 78); modo(b, 520, 0.3, 0.012); soplo(b, 0.5, 0.005, 'medio', 1350, { q: 1 }); soplo(b, 0.25, 0.004, 'medio', 2100, { en: 0.034 }) }, 1.2],
  palazo: [0.14, (b) => { modo(b, 190, 1, 0.026, 0, 118); soplo(b, 0.7, 0.009, 'bajo', 1000); modo(b, 1150, 0.16, 0.01) }, 1.1],
  pared: [0.12, (b) => { modo(b, 2870, 0.5, 0.02); modo(b, 4360, 0.34, 0.013); modo(b, 6150, 0.2, 0.008); modo(b, 690, 0.45, 0.011); soplo(b, 0.5, 0.002, 'alto', 4200) }, 1],
  tope: [0.5, (b) => { modo(b, 165, 1.1, 0.07, 0, 47); soplo(b, 0.9, 0.011, 'medio', 850, { q: 0.8 }); modo(b, 335, 0.5, 0.022); soplo(b, 0.5, 0.0025, 'alto', 3600); barra(b, 880, 0.26, 0.2, 0.004); modo(b, 1760, 0.1, 0.12, 0.004) }, 1.7],
  goma: [0.22, (b) => { modo(b, 145, 1, 0.045, 0, 62); soplo(b, 0.95, 0.008, 'medio', 1500, { q: 0.9 }); modo(b, 565, 0.45, 0.018); modo(b, 1210, 0.25, 0.012); soplo(b, 0.45, 0.006, 'medio', 2300, { en: 0.026 }) }, 1.6],
  lanza: [0.95, (b) => { soplo(b, 1, 0.014, 'medio', 700); modo(b, 92, 1.1, 0.06, 0, 48); for (const f of [212, 348, 517, 731, 1042]) modo(b, f, 0.15, 0.14, 0.006, f * 0.97); soplo(b, 0.55, 0.3, 'medio', 420, { en: 0.03, f2: 1700, ataca: 0.07, q: 1.4 }) }, 1.3],
  flojo: [0.3, (b) => { modo(b, 210, 0.8, 0.05, 0, 120); soplo(b, 0.5, 0.01, 'medio', 800); modo(b, 180, 0.4, 0.04, 0.12, 110); soplo(b, 0.25, 0.008, 'medio', 900, { en: 0.12 }) }, 1],
  tensa: [0.05, (b) => { modo(b, 1450, 0.5, 0.007); modo(b, 620, 0.5, 0.01); soplo(b, 0.4, 0.002, 'alto', 3000) }, 1],
  molino: [0.05, (b) => { modo(b, 2150, 0.6, 0.007); modo(b, 3900, 0.3, 0.004); soplo(b, 0.3, 0.0015, 'alto', 5000) }, 1],
  carril: [0.6, (b) => { barra(b, 1318.5, 0.6, 0.2); barra(b, 1760, 0.6, 0.26, 0.07) }, 1],
  letra: [0.45, (b) => { soplo(b, 1, 0.009, 'medio', 1100, { q: 1 }); modo(b, 250, 0.9, 0.03, 0, 130); modo(b, 1240, 0.3, 0.018); barra(b, 1046.5, 0.3, 0.17, 0.03) }, 1.4],
  diana: [0.4, (b) => { soplo(b, 0.7, 0.007, 'medio', 1400); modo(b, 280, 0.6, 0.022, 0, 160); barra(b, 1480, 0.45, 0.15, 0.008) }, 1.2],
  coche: [0.5, (b) => { modo(b, 120, 1.1, 0.09, 0, 42); soplo(b, 1, 0.04, 'bajo', 1500, { f2: 280 }); for (const f of [610, 873, 1330, 2040]) modo(b, f, 0.2, 0.045, 0.003); for (let i = Math.floor(0.07 * SR); i < 0.24 * SR; i++) { const t = i / SR, e = Math.min(1, (t - 0.07) * 90, (0.24 - t) * 60); b[i] += 0.16 * e * (Math.tanh(3 * Math.sin(TAU * 311 * t)) + Math.tanh(3 * Math.sin(TAU * 392 * t))) } }, 1.5],
  farol: [0.9, (b) => { [1318.5, 1661, 1975.5, 2637].forEach((f, i) => barra(b, f, 0.42, 0.24, i * 0.055)) }, 1],
  campana: [2.4, (b) => { soplo(b, 0.8, 0.006, 'medio', 2400); bronce(b, 622, 0.55, 0.95); bronce(b, 622, 0.5, 1.1, 0.24) }, 1.1],
  giralda: [2.6, (b) => { bronce(b, 392, 0.6, 1); bronce(b, 311, 0.6, 1.2, 0.42); bronce(b, 466, 0.5, 0.9, 0.84) }, 1.1],
  martillo: [0.4, (b) => { modo(b, 100, 1.2, 0.11, 0, 38); soplo(b, 1, 0.022, 'bajo', 1100); modo(b, 440, 0.4, 0.02); modo(b, 890, 0.2, 0.012) }, 1.7],
  sube: [0.55, (b) => { let f = 0; for (let i = 0; i < b.length; i++) { const t = i / SR, u = t / 0.55; f += (TAU * (320 + 980 * u * u) * (1 + 0.012 * Math.sin(TAU * 11 * t))) / SR; b[i] += 0.6 * Math.min(1, t * 40, (0.55 - t) * 12) * (Math.sin(f) + 0.25 * Math.sin(2 * f)) } }, 1],
  petardo: [1.75, (b) => { let f = 0; soplo(b, 0.42, 0.5, 'alto', 2400, { ataca: 0.1, dura: 0.78 }); for (let i = 0; i < 0.78 * SR; i++) { const t = i / SR, u = t / 0.78; f += (TAU * (620 + 2300 * u ** 1.4) * (1 + 0.02 * Math.sin(TAU * 23 * t))) / SR; b[i] += 0.28 * Math.min(1, t * 16, (0.78 - t) * 30) * Math.sin(f) } modo(b, 92, 1.5, 0.2, 0.79, 34); soplo(b, 1.3, 0.11, 'bajo', 3200, { en: 0.79, f2: 220 }); for (let i = 0; i < 20; i++) { const en = 0.87 + Math.random() ** 1.5 * 0.7; soplo(b, az(0.15, 0.5), 0.004, 'medio', az(1800, 5200), { en, q: 1.5 }) } }, 1.5],
  cohete: [1.3, (b) => { modo(b, 78, 1, 0.24, 0, 32, 0.004); soplo(b, 0.9, 0.16, 'bajo', 1500, { f2: 160 }); for (let i = 0; i < 16; i++) soplo(b, az(0.06, 0.22), 0.005, 'medio', az(1600, 4200), { en: 0.12 + Math.random() * 0.8, q: 1.4 }) }, 1.3],
  rio: [1.1, (b) => { modo(b, 170, 0.8, 0.05, 0, 430); soplo(b, 1.1, 0.16, 'medio', 1100, { f2: 340, ataca: 0.012, q: 0.6 }); soplo(b, 0.5, 0.1, 'alto', 3200, { ataca: 0.02 }); for (let i = 0; i < 9; i++) { const f = az(330, 900); modo(b, f, az(0.12, 0.3), 0.028, 0.16 + Math.random() * 0.6, f * 1.9, 0.004) } }, 1.2],
  giro: [1.75, (b) => { for (let t = 0; t < 1.49; t += 0.043) { const q = t > 1.17 ? 0.5 : t > 0.85 ? 0.75 : 1; modo(b, 1350, 0.2 * q, 0.006, t); soplo(b, 0.22 * q, 0.002, 'alto', 3600, { en: t }) } [0.85, 1.17, 1.49].forEach((t, i) => { modo(b, 180, 0.8, 0.03, t, 95); soplo(b, 0.7, 0.007, 'medio', 1200, { en: t }); barra(b, [784, 988, 1318.5][i], 0.35, 0.2, t + 0.004) }) }, 1.2],
  monedas: [1.5, (b) => { for (let i = 0; i < 26; i++) { const f = az(2500, 4900), en = Math.random() ** 0.8 * 1.15, a = az(0.14, 0.34); modo(b, f, a, az(0.05, 0.12), en); modo(b, f * 1.51, a * 0.6, 0.05, en); modo(b, f * 2.37, a * 0.3, 0.025, en) } }, 1.1],
  premio: [1.1, (b) => { [1046.5, 1318.5, 1568, 2093, 2637].forEach((f, i) => barra(b, f, 0.4, 0.3, i * 0.065)) }, 1],
  arpa: [1.3, (b) => { [523, 659, 784, 1046.5, 1318.5, 1568, 2093].forEach((f, i) => barra(b, f, 0.3, 0.34, i * 0.045)) }, 1],
  daño: [0.55, (b) => { modo(b, 88, 1.3, 0.15, 0, 33); soplo(b, 1.1, 0.06, 'medio', 480, { q: 0.7 }); let f = 0; for (let i = 0; i < b.length; i++) { const t = i / SR; f += (TAU * (60 + 70 * Math.exp(-t * 7))) / SR; b[i] += 0.42 * Math.exp(-t * 7) * (1 + 0.5 * Math.sin(TAU * 31 * t)) * Math.tanh(4 * Math.sin(f) + 1.4 * Math.sin(2.02 * f)) } }, 1.7],
  trueno: [1.5, (b) => { soplo(b, 1.6, 0.42, 'bajo', 420, { f2: 70, ataca: 0.01 }); soplo(b, 0.5, 0.05, 'medio', 1800); modo(b, 46, 0.9, 0.4) }, 1.5],
  alambre: [1.3, (b) => { soplo(b, 0.24, 0.6, 'medio', 2500, { q: 2, ataca: 0.06, dura: 1.2 }); for (let t = 0.02; t < 1.15; t += az(0.022, 0.034)) { const e = 1 - t / 1.3; modo(b, az(3050, 3500), 0.2 * e, 0.016, t); modo(b, az(4900, 5400), 0.13 * e, 0.01, t) } }, 1],
  sirena: [1.5, (b) => { for (const [f, a] of [[146.8, 1], [185, 0.8], [220, 0.5]]) for (let i = 0; i < b.length; i++) { const t = i / SR, e = Math.min(1, t * 14, Math.max(0, (1.35 - t) * 7)); b[i] += 0.3 * a * e * Math.tanh(2.2 * Math.sin(TAU * f * (1 - 0.03 * Math.exp(-t * 9)) * t)) } soplo(b, 0.12, 0.8, 'medio', 900, { ataca: 0.06, dura: 1.35 }) }, 1],
  noria: [2.1, (b) => { [76, 81, 85, 88, 86, 83, 80, 81].forEach((n, j) => { const f = nota(n), en = j * 0.2, d = j === 7 ? 0.5 : 0.17; for (let i = Math.floor(en * SR); i < Math.min(b.length, (en + d + 0.05) * SR); i++) { const t = i / SR - en, e = Math.min(1, t * 90, Math.max(0, (d + 0.05 - t) * 30)) * (1 + 0.16 * Math.sin(TAU * 7 * t)); b[i] += 0.24 * e * (Math.sin(TAU * f * t) + 0.5 * Math.sin(TAU * f * 2 * t) + 0.33 * Math.sin(TAU * f * 3 * t) + 0.16 * Math.sin(TAU * f * 5 * t) + 0.3 * Math.sin(TAU * f * 0.5 * t)) } }) }, 1],
  copa: [0.9, (b) => { for (const t of [0, 0.1]) { modo(b, 3150, 0.5, 0.26, t); modo(b, 4985, 0.3, 0.17, t); modo(b, 7230, 0.16, 0.08, t); soplo(b, 0.3, 0.002, 'alto', 6000, { en: t }) } }, 1],
  falta: [1.5, (b) => { let f = 0, g = 0; for (let i = 0; i < b.length; i++) { const t = i / SR; if (t < 0.55) b[i] += 0.5 * Math.min(1, t * 200, (0.55 - t) * 80) * Math.tanh(5 * (Math.sin(TAU * 98 * t) + Math.sin(TAU * 104 * t))); else { const u = (t - 0.55) / 0.95; f += (TAU * 420 * (1 - u) ** 2.2) / SR; g += (TAU * 633 * (1 - u) ** 2.2) / SR; b[i] += 0.4 * (1 - u) * (Math.sin(f) + 0.6 * Math.sin(g)) } } }, 1.3],
  aviso: [0.4, (b) => { for (let i = 0; i < b.length; i++) { const t = i / SR, on = t < 0.13 || (t > 0.19 && t < 0.34); if (on) b[i] += 0.5 * Math.tanh(4 * (Math.sin(TAU * 146 * t) + Math.sin(TAU * 155 * t))) } }, 1.2],
  empuja: [0.35, (b) => { modo(b, 72, 1.3, 0.07, 0, 36); soplo(b, 1.2, 0.035, 'bajo', 420); soplo(b, 0.3, 0.05, 'medio', 950, { en: 0.03, q: 4, f2: 700 }); modo(b, 260, 0.4, 0.02) }, 1.5],
  salvada: [0.9, (b) => { soplo(b, 0.8, 0.14, 'medio', 380, { f2: 3200, ataca: 0.1, q: 1.4 }); [784, 1046.5, 1568].forEach((f, i) => barra(b, f, 0.42, 0.28, 0.1 + i * 0.07)) }, 1],
  escupe: [0.3, (b) => { modo(b, 130, 1, 0.05, 0, 60); soplo(b, 0.8, 0.02, 'medio', 1200, { q: 1 }); modo(b, 480, 0.3, 0.02) }, 1.4],
  olé: [1.4, (b) => { rasgueo(b, [82.4, 123.5, 164.8, 207.7, 246.9, 329.6], 0, 0.5); rasgueo(b, [110, 164.8, 220, 261.6, 329.6, 440], 0.2, 0.6) }, 1.2],
  rasgueo: [1.1, (b) => { rasgueo(b, [110, 164.8, 220, 261.6, 329.6, 440], 0, 0.6) }, 1.2],
  foto: [0.5, (b) => { soplo(b, 1, 0.006, 'medio', 2600); modo(b, 320, 0.5, 0.012); soplo(b, 0.9, 0.008, 'medio', 1900, { en: 0.075 }); modo(b, 240, 0.5, 0.014, 0.075); modo(b, 5200, 0.1, 0.25, 0.09, 7800, 0.05) }, 1.1],
  coge: [0.45, (b) => { barra(b, 1046.5, 0.6, 0.1); barra(b, 1568, 0.6, 0.18, 0.055) }, 1],
  carbon: [0.5, (b) => { soplo(b, 1, 0.03, 'bajo', 700); modo(b, 150, 0.9, 0.13, 0, 62); modo(b, 311, 0.5, 0.1, 0.05, 196); modo(b, 233, 0.5, 0.16, 0.18, 139) }, 1.3],
  tic: [0.05, (b) => { modo(b, 1400, 0.7, 0.009); modo(b, 2800, 0.25, 0.005) }, 1],
  palmas: [0.9, (b) => { for (const [t, a] of [[0, 1], [0.17, 0.7], [0.34, 1], [0.43, 0.75], [0.52, 1]]) for (const [d, v] of [[0, 0.6], [0.008, 0.5], [0.017, 0.9]]) { soplo(b, a * v, d ? 0.018 : 0.004, 'medio', 1250, { en: t + d, q: 1.3 }); soplo(b, a * v * 0.5, 0.01, 'medio', 2500, { en: t + d, q: 1.2 }) } }, 1.3],
}
export const NOMBRES = Object.keys(HORNO)
export function hornea(k) { const [s, f, fuerza] = HORNO[k], b = new Float32Array(Math.floor(s * SR)); f(b); let p = 0; for (let i = 0; i < b.length; i++) { b[i] = Math.tanh(b[i] * fuerza); p = Math.max(p, Math.abs(b[i])) } const n = b.length, m = Math.min(300, n >> 2); for (let i = 0; i < n; i++) b[i] *= (0.9 / (p || 1)) * Math.min(1, (n - i) / m); return b }

// La bola rodando: dos segundos que se repiten sin que se note. Grave de madera, con el acero por encima
export function rueda() {
  const n = SR * 2, m = 4000, b = new Float32Array(n + m); soplo(b, 1.1, 1e6, 'bajo', 300, { q: 0.9 }); soplo(b, 0.35, 1e6, 'medio', 1300, { q: 0.7 })
  for (let i = 0; i < b.length; i++) { const t = i / SR; b[i] *= 0.75 + 0.18 * Math.sin(TAU * 13 * t) + 0.12 * Math.sin(TAU * 21.5 * t) }
  const o = b.slice(0, n); for (let i = 0; i < m; i++) { const k = i / m; o[i] = b[i] * Math.sqrt(k) + b[n + i] * Math.sqrt(1 - k) }
  let p = 0; for (const v of o) p = Math.max(p, Math.abs(v)); return o.map((v) => (v * 0.8) / p)
}
// El eco de una sala pequeña con máquinas
export function sala(izq, sr) { const n = Math.floor(sr * 0.55), b = new Float32Array(n); let y = 0; for (let i = 0; i < n; i++) { const t = i / n; y += ((Math.random() * 2 - 1) - y) * (0.7 - 0.55 * t); b[i] = y * Math.exp(-6.5 * t) * (i < 260 ? 0 : 1) } for (const [d, a] of [[420, 0.5], [733, -0.4], [1190, 0.32], [1777, -0.25]]) b[d + (izq ? 0 : 97)] += a; return b }
