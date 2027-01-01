// Los ruidos propios de «La venganza de ???» (los demás son los del asalto) y su música, toda de dominio público.
import { RUIDOS } from '../asalto/sonido'
import { anotaMusica } from '../musica'

const { n, h, s, u, b } = RUIDOS
export const MAS = { // [duración, fuerza, …capas]
  susto: [2.2, 2.2, ...[523, 554, 587, 622, 1175, 1245, 1480].map((f, i) => u(1.9 - i * 0.1, f * 1.03, f, 0.16, 0, 2, 0.004)), s(0.5, 90, 28, 1.6), n(0.2, 2600, 200, 1.6), h(0.4, 2400, 0.5)],
  trueno: [3.4, 2.4, h(0.03, 1800, 1), n(0.25, 3000, 300, 2.2), n(0.2, 2600, 400, 1.3, 0.16), n(0.3, 1800, 200, 1.4, 0.34), n(2.4, 420, 50, 3.2, 0.1), s(1.4, 60, 24, 1, 0.05)],
  chilla: [1, 1.9, u(0.8, 1900, 620, 0.5, 0, 2, 0.11), u(0.8, 2030, 560, 0.35, 0.02, 1, 0.13), b(0.8, 3200, 900, 0.3, 0.5)], susurra: [1.3, 1.2, b(0.34, 2600, 4200, 0.35, 0.55), b(0.3, 3400, 2200, 0.35, 0.5, 0.34), b(0.5, 2400, 4600, 0.3, 0.55, 0.66)],
  desgarra: [0.9, 1.9, ...Array.from({ length: 22 }, (_, i) => h(0.02, 1400 + i * 90, 0.7, i * 0.027)), b(0.62, 700, 3600, 0.5, 0.6)], zarpa: [0.34, 1.5, b(0.26, 700, 3600, 0.5, 1), h(0.06, 2600, 0.3, 0.1)], aspira: [1.6, 1.3, b(1.5, 260, 2200, 0.28, 0.8), u(1.5, 70, 260, 0.35, 0, 2, 0.01)],
  chof: [0.34, 1.7, s(0.1, 260, 60, 1), n(0.14, 900, 180, 1.4), s(0.06, 700, 240, 0.4, 0.05)], plof: [0.2, 1.3, s(0.08, 240, 720, 0.9), n(0.03, 1800, 600, 0.6)], almohada: [0.4, 1.9, n(0.12, 1100, 180, 2), s(0.09, 150, 60, 1), h(0.2, 3200, 0.12)],
  acecha: [2.6, 1, u(2.5, 55, 58, 0.5, 0, 2, 0.01), u(2.5, 82.5, 78, 0.35, 0, 2, 0.012), u(2.5, 116.5, 123, 0.2, 0, 2, 0.01)], pasos: [0.3, 1.6, n(0.06, 700, 200, 1.3), h(0.08, 3000, 0.16, 0.02)], farol: [0.4, 1.4, h(0.014, 2200, 0.9), u(0.3, 900, 90, 0.3, 0.01, 1), n(0.1, 2200, 500, 0.6)],
  viento: [3, 1, (o) => { let y = 0, z = 0; const N = o.length; for (let i = 0; i < N; i++) { const t = i / N, c = 0.012 + 0.016 * (0.5 + 0.5 * Math.sin(t * Math.PI * 4)); y += c * (Math.random() * 2 - 1 - y); z += 0.3 * (y - z); o[i] = z * 5 * Math.min(1, t * 20, (1 - t) * 20) } }],
  achis: [1.9, 2, b(0.8, 500, 2200, 0.35, 0.5), h(0.05, 1600, 1, 0.95), n(0.34, 3200, 400, 2.4, 0.95), b(0.7, 3600, 700, 0.4, 1, 0.97), s(0.2, 190, 60, 1, 0.95)], campanon: [3.4, 1.3, s(2.8, 147, 147, 0.7), s(2.4, 294, 292, 0.45), s(1.9, 350, 349, 0.35), s(1.5, 441, 440, 0.25), s(1, 590, 588, 0.18), s(0.5, 883, 880, 0.14), s(0.05, 900, 300, 0.5)],
  organo: [3.2, 1.4, ...[[0, 0.16, 440], [0.16, 0.16, 392], [0.32, 1.1, 440], [1.5, 0.12, 392], [1.62, 0.12, 349], [1.74, 0.12, 330], [1.86, 0.12, 294], [1.98, 0.34, 277], [2.34, 0.85, 294]].flatMap(([a, d, f]) => [1, 2, 3, 0.5].map((k, i) => u(d, f * k, f * k, [0.34, 0.2, 0.1, 0.24][i], a)))], // Bach, tocata en re menor
  acorde: [2.4, 1.6, ...[146.8, 220, 293.7, 349.2, 415.3].flatMap((f) => [u(2.2, f, f, 0.2, 0, 2, 0.003), u(2.2, f / 2, f / 2, 0.14)]), s(0.5, 80, 30, 1.2), n(0.3, 900, 100, 1)], risa: [0.1, 1, h(0.02, 2000, 0.1)], glup: [0.5, 1.5, s(0.12, 180, 420, 0.9), s(0.14, 420, 150, 0.8, 0.14), n(0.1, 600, 200, 0.5, 0.1)], tira: [0.3, 1.4, b(0.24, 500, 1500, 0.5, 0.8), u(0.22, 180, 420, 0.25, 0, 2)], bandera: [0.5, 1.4, n(0.05, 1400, 500, 1), n(0.05, 1300, 500, 0.9, 0.09), n(0.05, 1200, 400, 0.8, 0.19)],
  burbuja: [0.16, 1, s(0.07, 500, 1300, 0.7)], grieta: [0.5, 1.8, h(0.012, 1600, 1), h(0.014, 2200, 0.8, 0.06), n(0.08, 1500, 300, 1.2, 0.07), h(0.012, 1900, 0.7, 0.16), n(0.2, 700, 100, 1, 0.16)], turbo: [0.9, 1.5, b(0.8, 500, 3600, 0.4, 0.9), u(0.7, 120, 480, 0.35, 0, 2)], latidazo: [0.7, 1.8, s(0.16, 74, 38, 1.5), s(0.18, 64, 34, 1.3, 0.2), n(0.08, 300, 100, 0.6)], metalazo: [0.8, 1.6, s(0.5, 620, 610, 0.4), s(0.4, 1490, 1480, 0.28), s(0.3, 2310, 2300, 0.18), n(0.05, 3200, 900, 1)],
}

// «God Rest Ye Merry, Gentlemen»: su tema, en caja de música para el susto y a todo trapo para el duelo. «El vuelo del moscardón», para la arteria
const GOD = 'A4:2 A4:2 E5:2 E5:2 D5:2 C5:2 B4:2 A4:2 G4:2 A4:2 B4:2 C5:2 D5:2 E5:6 A4:2 A4:2 E5:2 E5:2 D5:2 C5:2 B4:2 A4:2 G4:2 A4:2 B4:2 C5:2 D5:2 E5:6 E5:2 F5:2 D5:2 E5:2 F5:2 G5:2 A5:2 E5:2 D5:2 C5:2 A4:2 B4:2 C5:2 D5:4 C5:2 D5:2 E5:4 F5:2 E5:2 E5:2 D5:2 C5:2 B4:2 A4:6 '
const ACO = 'Am|Am|G|Am E|Am|Am|G|Am E|Am|Dm G|C|Am|G|C F|E|Am', JOY = 'C6:2 B5 A5 G5:3 F5 E5:2 D5:2 C5:3 G5 A5:3 A5 B5:3 B5 C6:7 C6 C6 B5 A5 G5 G5:2 F5 E5 C6 C6 B5 A5 G5 G5:2 F5 E5 E5 E5 E5 E5 E5 F5 G5:3 F5 E5 D5 D5 D5 D5 E5 F5:3 E5 D5 C5 C6:2 A5 G5:2 F5 E5 F5 E5:2 D5:2 C5:4'
anotaMusica({
  ml_caja: { bpm: 62, bar: 8, beat: 2, key: 0, lead: 'caja', alt: 'caja', drums: 'suave', mel: GOD, chords: ACO },
  ml_duelo: { bpm: 168, bar: 8, beat: 2, key: -2, lead: 'organo', alt: 'metal', drums: 'guerra', fuerte: 1, mel: GOD, chords: ACO },
  ml_moscardon: { bpm: 156, bar: 8, beat: 4, key: 0, lead: 'chip', alt: 'marimba', drums: 'galope', fuerte: 1, // Rimski-Kórsakov
    mel: 'E6 D#6 D6 C#6 D6 C#6 C6 B5 C6 B5 A#5 A5 G#5 G5 F#5 F5 E5 D#5 D5 C#5 D5 C#5 C5 B4 C5 B4 A#4 A4 G#4 G4 F#4 F4 ' + 'E4 F4 E4 D#4 E4 F4 E4 D#4 E4 F4 E4 D#4 E4 F4 E4 D#4 E4 F4 F#4 G4 G#4 A4 A#4 B4 C5 C#5 D5 C#5 C5 B4 C5 A4 ' + 'A4 A#4 A4 G#4 A4 A#4 A4 G#4 A4 A#4 A4 G#4 A4 A#4 A4 G#4 A4 A#4 B4 C5 C#5 D5 D#5 E5 F5 F#5 G5 F#5 F5 E5 F5 D5',
    chords: 'Am|Am|E|E|Am|Am|Am|F E|Dm|Dm|Dm|F E' },
  ml_joy: { bpm: 138, bar: 8, beat: 2, key: -2, lead: 'metal', alt: 'metal', drums: 'marcha', fuerte: 1, mel: JOY, chords: 'C|G C|F G|C|C|C|C|G|C F|G C' },
  ml_dies: { bpm: 140, bar: 8, beat: 2, key: -3, lead: 'organo', alt: 'metal', drums: 'guerra', fuerte: 1, mel: 'C5:2 B4:2 C5:2 A4:2 B4:2 G4:2 A4:4 C5:2 D5 C5 B4 A4 G4:2 B4:2 C5 B4 A4:4 C6:2 B5:2 C6:2 A5:2 B5:2 G5:2 A5:4 C6:2 D6 C6 B5 A5 G5:2 B5:2 C6 B5 A5:4', chords: 'Am|G Am|C G|E Am|Am|G Am|C G|E Am' },
})
