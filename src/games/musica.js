// Música de fondo suave para los juegos, sintetizada (sin archivos). Villancicos de dominio público y piezas propias.
// musica.play('deck') · musica.stop() · musica.hurry(true) acelera un poco al final. Respeta el silencio y el modo "solo efectos".
import { rawCtx, isMuted, isMusicOff } from './sfx'

// mel: "nota:pasos" (por defecto 1 paso; "-" = silencio). chords: un compás por "|"; si hay dos acordes se reparten el compás.
// bar = pasos por compás, beat = pasos por pulso, pick = pasos de anacrusa, key = semitonos de transporte.
const DECK_A = 'G5:3 F5 E5:2 D5:2 C5:2 D5:2 E5:2 C5:2 D5 E5 F5 D5 E5:3 D5 C5:2 B4:2 C5:4 '
const ABETO = 'C5:3 C5 C5:4 D5:4 E5:3 E5 E5:6 E5:2 D5:2 E5:2 F5:4 B4:4 D5:4 C5:4 '
const WEN = 'C5:2 C5:2 C5:2 D5:2 C5:2 C5:2 G4:4 A4:2 G4:2 A4:2 B4:2 C5:4 C5:4 '
const ANG = 'E5:2 E5:2 E5:2 G5:2 G5:3 F5 E5:4 E5:2 D5:2 E5:2 G5:2 E5:3 D5 C5:4 '
const GLO = 'G5:2 A5 G5 F5:2 G5 F5 E5:2 F5 E5 D5:2 E5 D5 C5:2 D5 C5 B4:3 G4 C5:2 D5:2 E5:2 F5:2 E5:4 D5:4 '
const TRACKS = {
  deck: { bpm: 92, bar: 8, beat: 2, key: -2, lead: 'caja', alt: 'piano', drums: 'lofi', // Deck the Halls
    mel: DECK_A + DECK_A + 'D5:3 E5 F5:2 D5:2 E5:3 F5 G5:2 D5:2 E5 F#5 G5:2 A5 B5 C6:2 B5:2 A5:2 G5:4 G5:3 F5 E5:2 D5:2 C5:2 D5:2 E5:2 C5:2 A5 A5 A5 A5 G5:3 F5 E5:2 D5:2 C5:4',
    chords: 'C|C|G C|G C|C|C|G C|G C|G|C G|C|D G|C|C|F C|G C' },
  abeto: { bpm: 84, bar: 12, beat: 4, pick: 4, key: 0, lead: 'flauta', alt: 'caja', drums: 'vals', // O Tannenbaum
    mel: 'G4:4 ' + ABETO + 'G4:4 ' + ABETO + '-:2 G5:2 G5:2 E5:2 A5:6 G5:2 G5:2 F5:2 F5:4 -:2 F5:2 F5:2 D5:2 G5:6 F5:2 F5:2 E5:2 E5:4 G4:4 ' + ABETO,
    chords: 'C|Am|G|C|C|Am|G|C|C|G|G|C|C|Am|G|C' },
  wish: { bpm: 116, bar: 6, beat: 2, pick: 2, key: 0, lead: 'piano', alt: 'caja', drums: 'vals2', // We Wish You a Merry Christmas
    mel: 'G4:2 C5:2 C5 D5 C5 B4 A4:2 A4:2 A4:2 D5:2 D5 E5 D5 C5 B4:2 G4:2 G4:2 E5:2 E5 F5 E5 D5 C5:2 A4:2 G4 G4 A4:2 D5:2 B4:2 C5:4 G4:2 C5:2 C5:2 C5:2 B4:4 B4:2 C5:2 B4:2 A4:2 G4:4 D5:2 E5:2 D5:2 C5:2 G5:2 G4:2 G4 G4 A4:2 D5:2 B4:2 C5:4',
    chords: 'C|F|D|G|E|Am|G|C|C|G|D|G|C|G|F G|C' },
  wenceslas: { bpm: 104, bar: 8, beat: 2, key: 0, lead: 'flauta', alt: 'piano', drums: 'marcha', // Good King Wenceslas
    mel: WEN + WEN + 'G5:2 F5:2 E5:2 D5:2 E5:2 D5:2 C5:4 A4:2 G4:2 A4:2 B4:2 C5:4 C5:4 G4:2 G4:2 A4:2 B4:2 C5:2 C5:2 D5:4 G5:2 F5:2 E5:2 D5:2 C5:4 F5:4 C5:8 -:8',
    chords: 'C|C|F G|C|C|C|F G|C|C G|C|F G|C|G|C G|C G|Am F|C|C' },
  angeles: { bpm: 88, bar: 8, beat: 2, key: -2, lead: 'piano', alt: 'flauta', drums: 'suave', // Les anges dans nos campagnes
    mel: ANG + ANG + GLO + GLO.replace('E5:4 D5:4 ', '') + 'E5:4 D5:4 C5:8 -:8',
    chords: 'C|G C|C|G C|C|G C|C|G C|C Dm|C G|Am G|C F|C G|C Dm|C G|Am G|C F|C G|C|C' },
  jingle: { bpm: 100, bar: 8, beat: 2, key: 0, lead: 'marimba', alt: 'flauta', drums: 'bossa', // Jingle Bells
    mel: 'G4:2 E5:2 D5:2 C5:2 G4:6 G4 G4 G4:2 E5:2 D5:2 C5:2 A4:8 A4:2 F5:2 E5:2 D5:2 B4:8 G5:2 G5:2 F5:2 D5:2 E5:8 G4:2 E5:2 D5:2 C5:2 G4:8 G4:2 E5:2 D5:2 C5:2 A4:6 A4:2 A4:2 F5:2 E5:2 D5:2 G5:2 G5:2 G5:2 G5:2 A5:2 G5:2 F5:2 D5:2 C5:4 G5:4 '
      + 'E5:2 E5:2 E5:4 E5:2 E5:2 E5:4 E5:2 G5:2 C5:3 D5 E5:8 F5:2 F5:2 F5:3 F5 F5:2 E5:2 E5:2 E5 E5 E5:2 D5:2 D5:2 E5:2 D5:4 G5:4 E5:2 E5:2 E5:4 E5:2 E5:2 E5:4 E5:2 G5:2 C5:3 D5 E5:8 F5:2 F5:2 F5:3 F5 F5:2 E5:2 E5:2 E5 E5 G5:2 G5:2 F5:2 D5:2 C5:8',
    chords: 'C|C|C|F|F|G|G|C|C|C|C|F|F|G|G|C|C|C|C|C|F|C|D|G|C|C|C|C|F|C|G|C' },
  nicolas: { bpm: 108, bar: 8, beat: 2, key: 2, lead: 'chip', alt: 'marimba', drums: 'salto', // Jolly Old Saint Nicholas
    mel: 'E5 E5 E5 E5 D5 D5 D5:2 C5 C5 C5 C5 E5:4 A4 A4 A4 A4 G4 G4 C5:2 D5 D5 D5 D5 D5:4 E5 E5 E5 E5 D5 D5 D5:2 C5 C5 C5 C5 E5:4 A4 A4 A4 A4 G4 G4 C5:2 D5 C5 D5 E5 C5:4',
    chords: 'C G|Am Em|F C|D G|C G|Am Em|F C|G C' },
  joy: { bpm: 88, bar: 8, beat: 2, key: -5, lead: 'caja', alt: 'marimba', drums: 'lofi', // Joy to the World
    mel: 'C6:4 B5:3 A5 G5:6 F5:2 E5:4 D5:4 C5:6 G5:2 A5:6 A5:2 B5:6 B5:2 C6:6 C6:2 C6:2 B5:2 A5:2 G5:2 G5:3 F5 E5:2 C6:2 C6:2 B5:2 A5:2 G5:2 G5:3 F5 E5:2 E5:2 E5:2 E5:2 E5:2 E5 F5 G5:6 F5 E5 D5:2 D5:2 D5:2 D5 E5 F5:6 E5 D5 C5:2 C6:4 A5:2 G5:3 F5 E5:2 F5:2 E5:4 D5:4 C5:8 -:8',
    chords: 'C|C|C G|C|F|G|C|C|C|C|C|C|C|G|G|C F|C|C G|C|C' },
  mangas: { bpm: 92, bar: 12, beat: 6, pick: 2, key: 0, lead: 'flauta', alt: 'caja', drums: 'nieve', // Greensleeves
    mel: 'A4:2 C5:4 D5:2 E5:3 F5 E5:2 D5:4 B4:2 G4:3 A4 B4:2 C5:4 A4:2 A4:3 G#4 A4:2 B4:4 G#4:2 E4:4 A4:2 C5:4 D5:2 E5:3 F5 E5:2 D5:4 B4:2 G4:3 A4 B4:2 C5:3 B4 A4:2 G#4:3 F#4 G#4:2 A4:6 A4:6 '
      + 'G5:6 G5:3 F#5 E5:2 D5:4 B4:2 G4:3 A4 B4:2 C5:4 A4:2 A4:3 G#4 A4:2 B4:4 G#4:2 E4:6 G5:6 G5:3 F#5 E5:2 D5:4 B4:2 G4:3 A4 B4:2 C5:3 B4 A4:2 G#4:3 F#4 G#4:2 A4:10',
    chords: 'Am|G|Am|E|Am|G|Am E|Am|C|G|Am|E|C|G|Am E|Am' },
  // piezas propias: sin melodía escrita, improvisan sobre los acordes
  estudio: { bpm: 74, bar: 8, beat: 2, key: 0, lead: 'piano', alt: 'marimba', drums: 'lofi', chords: 'Am7|Dm7|G7|Cmaj7|Fmaj7|Dm7|E7|Am7', gen: 0.42 },
  misterio: { bpm: 66, bar: 8, beat: 2, key: -3, lead: 'marimba', alt: 'flauta', drums: 'suave', chords: 'Am7|Am7|Fmaj7|E7|Dm7|Am7|Fmaj7|E7', gen: 0.34 },
  cuaderno: { bpm: 138, bar: 8, beat: 2, key: -3, lead: 'piano', alt: 'caja', drums: 'marcha', // Cosas de Mario: épica de madrugada
    mel: 'A4 E5 A5 E5 C5 E5 A4 E5 A4 E5 A5 E5 B4 E5 C5 E5 F4 C5 F5 C5 A4 C5 F4 C5 G4 D5 G5 D5 B4 D5 G4 D5 A4 E5 A5 E5 C6:2 B5:2 A5:2 E5:2 C5:2 E5:2 D5 F5 A5 F5 D5:2 F5:2 E5:2 G#5:2 B5:4',
    chords: 'Am|Am|F|G|Am|Am|Dm|E' },
  santuario: { bpm: 104, bar: 8, beat: 2, key: 0, lead: 'marimba', alt: 'piano', drums: 'bossa', chords: 'Dm7|G7|Cmaj7|Am7|Dm7|G7|Cmaj7|E7', gen: 0.5 },
  diana: { bpm: 118, bar: 8, beat: 2, key: -2, lead: 'flauta', alt: 'chip', drums: 'marcha', // marcha propia, con aire de corneta
    mel: 'C5:2 C5 C5 E5:2 C5:2 G5:3 E5 G5:4 F5:2 F5 F5 D5:2 B4:2 C5:3 D5 E5:4 C5:2 C5 C5 E5:2 C5:2 A5:3 G5 F5:2 E5:2 D5 E5 F5 D5 B4:2 G4:2 C5:4 -:2 G4 G4 '
      + 'E5:2 D5 C5 G4:2 G4:2 A4 B4 C5 A4 G4:4 A4:2 C5:2 F5:3 E5 D5:4 -:2 G4 G4 E5:2 D5 C5 G4:2 G5:2 A5 G5 F5 E5 D5:2 A5:2 G5:2 F5 E5 D5:2 B4:2 C5:4 G4:2 C5:2',
    chords: 'C|C|G|C|C|F|G|C|C|F C|F|G|C|F Dm|G|C' },
  sigilo: { bpm: 96, bar: 8, beat: 2, key: -5, lead: 'caja', alt: 'marimba', drums: 'puntillas', // de puntillas por la base del becario
    mel: 'A4 -:2 A4 C5 -:3 E5 -:2 D5 C5:2 -:2 A4 -:2 A4 C5 -:3 D#5:2 D5:2 -:4 F4 -:2 F4 A4 -:3 C5 -:2 B4 A4:2 -:2 E5 -:2 D#5 E5 -:3 B4:2 G#4:2 -:4',
    chords: 'Am|Am|Am|Dm|F|F|E|E' },
  asalto: { bpm: 152, bar: 8, beat: 2, key: 0, lead: 'metal', alt: 'chip', drums: 'galope', fuerte: 1, // se acabó el sigilo
    mel: 'A4 A4 C5 A4 D5 A4 E5:2 A4 A4 C5 A4 G5 E5 D5:2 F4 F4 A4 F4 C5 F4 F5:2 G4 G4 B4 G4 D5 G4 G5:2 A5:2 G5 E5 D5:2 E5:2 C5:2 D5 E5 A4:4 F5:2 E5 D5 C5:2 D5:2 E5 E5 G#5 E5 B5:4 '
      + 'A5:3 B5 C6:2 A5:2 G5:3 A5 B5:2 G5:2 F5:3 G5 A5:2 C6:2 B5:2 G#5:2 E5:4 A5 A5 E5 A5 C6 A5 E6:2 D6:2 C6 B5 A5:2 G5:2 F5 A5 C6 A5 D6:2 C6:2 B5 B5 G#5 B5 E5:4',
    chords: 'Am|Am|F|G|Am|C|Dm|E|Am|G|F|E|Am|G|F|E' },
  jefe: { bpm: 160, bar: 8, beat: 2, key: -2, lead: 'metal', alt: 'metal', drums: 'guerra', fuerte: 1, // el tanque del becario
    mel: 'A4 -:1 A4 A4 C5 -:1 B4 A4 G#4 -:1 G#4 G#4 B4 -:1 A4 G#4 A4 -:1 A4 C5 E5 -:1 D#5 E5 F5:2 E5:2 D5:2 B4:2 A4 A5 -:1 A5 G5 -:1 F5 E5 F5 F5 -:1 E5 D5 -:1 C5 D5 E5:2 G#5:2 B5:2 G#5:2 A5:4 E5:2 A4:2 '
      + 'A4 A5 A4 G#5 A4 G5 A4 F#5 F5 A4 E5 A4 D#5:2 E5:2 D4 D5 D4 C#5 D4 C5 D4 B4 A#4 D4 A4 D4 G#4:2 A4:2 F5:2 F5 E5 D5:2 C5:2 B4:2 C5 D5 E5:4 F5 F5 E5 F5 G#5:2 A5:2 B5:2 C6 B5 G#5:2 E5:2',
    chords: 'Am|E|Am|Dm|Am|F|E|Am|Am|F|Dm|E7|F|E|Dm|E7' },
  valquirias: { bpm: 168, bar: 18, beat: 6, key: 2, lead: 'metal', alt: 'metal', drums: 'valquiria', fuerte: 1, // Wagner, la cabalgata: para cuando llega un helicóptero
    mel: 'A4:3 E4 A4:2 C5:6 A4:6 C5:3 A4 C5:2 E5:6 C5:6 E5:3 C5 E5:2 G5:6 G4:6 C5:3 G4 C5:2 E5:12 E5:3 C5 E5:2 G5:6 E5:6 G5:3 E5 G5:2 B5:6 G5:6 B5:3 G5 B5:2 D6:6 D5:6 G5:3 D5 G5:2 B5:12',
    chords: 'Am|Am|C|C|C|Em|G|G' },
  tablao: { bpm: 116, bar: 6, beat: 2, key: 0, lead: 'piano', alt: 'marimba', drums: 'vals2', chords: 'Am|Am|G|G|F|F|E|E', gen: 0.62 }, // cadencia andaluza en tres por cuatro
  aventura: { bpm: 112, bar: 8, beat: 2, key: 2, lead: 'marimba', alt: 'caja', drums: 'salto', chords: 'C|G|Am|F|C|G|F G|C', gen: 0.55 },
  // batalla y carreras: clásicos de dominio público. fuerte: melodía siempre, bajo a cada pulso y percusión marcada
  cancan: { bpm: 152, bar: 8, beat: 2, key: 0, lead: 'chip', alt: 'marimba', drums: 'galope', fuerte: 1, // Offenbach, galop infernal
    mel: 'C5:4 D5 F5 E5 D5 G5:2 G5:2 G5 A5 E5 F5 D5:2 D5:2 D5 F5 E5 D5 C5 C6 B5 A5 G5 F5 E5 D5 C5:4 D5 F5 E5 D5 G5:2 G5:2 G5 A5 E5 F5 D5:2 D5:2 D5 F5 E5 D5 C5 G5 D5 E5 C5:4',
    chords: 'C G|C G|G|C G|C G|C G|G|C' },
  montana: { bpm: 138, bar: 8, beat: 2, key: 0, lead: 'metal', alt: 'chip', drums: 'guerra', fuerte: 1, // Grieg, en la gruta del rey de la montaña
    mel: 'A4 B4 C5 D5 E5 C5 E5:2 D#5 B4 D#5:2 D5 A#4 D5:2 A4 B4 C5 D5 E5 C5 E5 A5 G5 E5 C5 E5 G5:4 A4 B4 C5 D5 E5 C5 E5:2 D#5 B4 D#5:2 D5 A#4 D5:2 A4 B4 C5 D5 E5 C5 E5 A5 G5 E5 C5 E5 A5:4 '
      + 'E5 F#5 G#5 A5 B5 G#5 B5:2 C6 G#5 C6:2 B5 G#5 B5:2 E5 F#5 G#5 A5 B5 G#5 B5:2 C6 G#5 C6:2 B5:4',
    chords: 'Am|B Dm|Am|C|Am|B Dm|Am|C Am|E|Am E|E|Am E' },
  destino: { bpm: 150, bar: 8, beat: 2, key: -2, lead: 'metal', alt: 'metal', drums: 'guerra', fuerte: 1, // Beethoven, quinta sinfonía
    mel: '- E5 E5 E5 C5:4 - D5 D5 D5 B4:4 - E5 E5 E5 C5 F5 F5 F5 E5 C6 C6 C6 A5:4 - E5 E5 E5 B4 F5 F5 F5 E5 D6 D6 D6 B5:4 E6 E6 D6 C6 B5:2 E5:2 E6 E6 D6 C6 B5:2 E5:2 E6 E6 D6 C6 A5:4 A4:2 C5:2 E5:2 G#5:2',
    chords: 'Am|E|Am|Am|E|E|Am E|Am E|Am|E' },
  diesirae: { bpm: 132, bar: 8, beat: 2, key: -3, lead: 'metal', alt: 'metal', drums: 'guerra', fuerte: 1, // Dies irae, canto gregoriano
    mel: 'C5:2 B4:2 C5:2 A4:2 B4:2 G4:2 A4:4 C5:2 D5 C5 B4 A4 G4:2 B4:2 C5 B4 A4:4 C6:2 B5:2 C6:2 A5:2 B5:2 G5:2 A5:4 C6:2 D6 C6 B5 A5 G5:2 B5:2 C6 B5 A5:4',
    chords: 'Am|G Am|C G|E Am|Am|G Am|C G|E Am' },
  alegria: { bpm: 126, bar: 8, beat: 2, key: 0, lead: 'metal', alt: 'chip', drums: 'marcha', fuerte: 1, // Beethoven, himno a la alegría
    mel: 'E5:2 E5:2 F5:2 G5:2 G5:2 F5:2 E5:2 D5:2 C5:2 C5:2 D5:2 E5:2 E5:3 D5 D5:4 E5:2 E5:2 F5:2 G5:2 G5:2 F5:2 E5:2 D5:2 C5:2 C5:2 D5:2 E5:2 D5:3 C5 C5:4',
    chords: 'C|G|C|G|C|G|C|G C' },
}
export const anotaMusica = (o) => Object.assign(TRACKS, o) // piezas que trae un juego en su propio archivo
const DRUMS = { // k bombo suave · s escobilla · h cascabel · un carácter por paso del compás
  lofi: 'k-s-kks-', bossa: 'k-hkh-kh', marcha: 'k-s-khsh', salto: 'khshkhsh', suave: 'h---h---', vals: 'k---h---h---', vals2: 'k-h-h-', nieve: 'k--h--s--h--',
  galope: 'khshkhsh', guerra: 'k-skk-sk', puntillas: 'k--h--s-', valquiria: 'k--hs-k--hs-k-khss',
}

const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }
const midi = (n) => NOTE[n[0]] + (n[1] === '#' ? 1 : 0) + 12 * (+n.at(-1) + 1)
const hz = (m) => 440 * 2 ** ((m - 69) / 12)
const KIND = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11] }
const chord = (c) => { const r = NOTE[c[0]], q = KIND[c.slice(1)] || KIND['']; return { root: r, notes: q.map((i) => r + i) } }

const ready = {}
function parse(id) {
  if (ready[id]) return ready[id]
  const T = TRACKS[id], bars = T.chords.split('|').map((b) => b.split(' ').map(chord)), total = bars.length * T.bar
  const at = {}; let s = -(T.pick || 0)
  if (T.mel) for (const tok of T.mel.trim().split(/\s+/)) { const [n, d = 1] = tok.split(':'); if (n !== '-') at[(s + total) % total] = [midi(n), +d]; s += +d }
  return (ready[id] = { ...T, bars, total, at, len: s })
}

let OUT = null, ECHO = null, NOISE = null, cur = null
function setup(A) {
  if (OUT) return
  OUT = A.createGain(); OUT.gain.value = 0.0001
  const soft = A.createBiquadFilter(); soft.type = 'lowpass'; soft.frequency.value = 3800; OUT.connect(soft).connect(A.destination)
  ECHO = A.createDelay(1); ECHO.delayTime.value = 0.29
  const fb = A.createGain(), wet = A.createGain(); fb.gain.value = 0.28; wet.gain.value = 0.3
  ECHO.connect(fb).connect(ECHO); ECHO.connect(wet).connect(OUT)
  NOISE = A.createBuffer(1, A.sampleRate / 2, A.sampleRate); const d = NOISE.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
}
function osc(A, f, t, d, type, v, { a = 0.008, echo = 0, slide = 0 } = {}) {
  const o = A.createOscillator(), g = A.createGain()
  o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + d)
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + d)
  o.connect(g).connect(OUT); if (echo) g.connect(ECHO)
  o.start(t); o.stop(t + d + 0.02)
}
const VOICE = {
  caja: (A, m, t, d, v) => { const f = hz(m + 12); osc(A, f, t, Math.max(0.5, d * 1.5), 'sine', v * 0.75, { a: 0.004, echo: 1 }); osc(A, f * 3, t, 0.18, 'sine', v * 0.12, { a: 0.003 }) },
  piano: (A, m, t, d, v) => { const f = hz(m); osc(A, f, t, Math.max(0.35, d * 1.3), 'triangle', v * 1.05, { a: 0.006, echo: 1 }); osc(A, f * 2, t, 0.25, 'sine', v * 0.22) },
  marimba: (A, m, t, d, v) => { const f = hz(m); osc(A, f, t, 0.42, 'sine', v * 1.35, { a: 0.004, echo: 1 }); osc(A, f * 4, t, 0.07, 'sine', v * 0.25, { a: 0.002 }) },
  flauta: (A, m, t, d, v) => { const f = hz(m); osc(A, f, t, d * 1.02 + 0.08, 'triangle', v * 0.85, { a: 0.045, echo: 1 }); osc(A, f * 2.003, t, d * 0.8, 'sine', v * 0.14, { a: 0.05 }) },
  metal: (A, m, t, d, v) => { const f = hz(m), l = Math.max(0.16, d * 0.95); osc(A, f, t, l, 'sawtooth', v * 0.42, { a: 0.012, echo: 1 }); osc(A, f * 1.006, t, l, 'sawtooth', v * 0.3, { a: 0.012 }); osc(A, f / 2, t, l, 'square', v * 0.2, { a: 0.012 }) },
  organo: (A, m, t, d, v) => { const f = hz(m), l = Math.max(0.2, d); for (const [k, g] of [[0.5, 0.4], [1, 0.55], [2, 0.34], [3, 0.16], [4, 0.14]]) osc(A, f * k, t, l, 'sine', v * g, { a: 0.02, echo: k === 1 }); osc(A, f * 1.004, t, l, 'triangle', v * 0.3, { a: 0.02 }) },
  chip: (A, m, t, d, v) => { osc(A, hz(m), t, Math.min(0.24, d), 'square', v * 0.36, { a: 0.004, echo: 1 }) },
}
function hit(A, k, t, v) {
  if (k === 'k') return osc(A, 105, t, 0.17, 'sine', v * 2.1, { a: 0.004, slide: 44 })
  const s = A.createBufferSource(), f = A.createBiquadFilter(), g = A.createGain(), d = k === 's' ? 0.11 : 0.05
  s.buffer = NOISE; f.type = k === 's' ? 'bandpass' : 'highpass'; f.frequency.value = k === 's' ? 1900 : 6500
  g.gain.setValueAtTime(v * (k === 's' ? 0.62 : 0.34), t); g.gain.exponentialRampToValueAtTime(0.0001, t + d)
  s.connect(f).connect(g).connect(OUT); s.start(t, Math.random() * 0.3); s.stop(t + d + 0.02)
}

const VOL = 0.065 // por debajo de los efectos (0.08-0.15): acompaña, no tapa
function step(A, c, t) {
  const { T } = c, i = c.i % T.total, pass = Math.floor(c.i / T.total) % (T.fuerte ? 2 : 3), bar = Math.floor(i / T.bar), s = i % T.bar
  const cs = T.bars[bar], ch = cs[Math.min(cs.length - 1, Math.floor(s / (T.bar / cs.length)))], half = T.bar / 2, dt = c.dt
  // melodía: 1.ª vuelta con una voz, 2.ª con otra, 3.ª solo arpegio (descansa el oído)
  const n = T.at[i]
  if (n && pass < 2 && !(c.i < T.total && i >= T.len)) VOICE[pass ? T.alt : T.lead](A, n[0] + T.key, t, n[1] * dt, VOL)
  if (T.gen && pass < 2 && Math.random() < T.gen * (s % T.beat ? 0.55 : 1)) {
    const pool = ch.notes.concat(ch.notes[0] + 12, ch.notes[1] + 12); let k = c.last + Math.round((Math.random() - 0.5) * 3)
    k = Math.max(0, Math.min(pool.length - 1, k)); c.last = k
    VOICE[pass ? T.alt : T.lead](A, 60 + pool[k] + T.key, t, dt * 2, VOL * 0.85)
  }
  if (T.fuerte && s % 2 === 0) osc(A, hz(36 + ch.root + T.key + (ch.root < 5 ? 12 : 0) + (s % (T.bar === 18 ? 6 : 4) ? 12 : 0)), t, dt * 1.7, 'sawtooth', VOL * 0.55, { a: 0.006 })
  // bajo, arpegio y colchón
  if (s === 0 || (s === half && T.bar % 3)) osc(A, hz(36 + ch.root + T.key + (ch.root < 5 ? 12 : 0)), t, dt * half * 0.95, 'triangle', VOL * 1.15, { a: 0.012 })
  const every = T.bar === 12 ? 2 : 1
  if (i % every === 0 && (pass === 2 || s % T.beat)) { const a = ch.notes, k = (i / every) % (a.length + 1); osc(A, hz(60 + (k === a.length ? a[0] + 12 : a[k]) + T.key), t, 0.32, 'sine', VOL * (pass === 2 ? 0.62 : 0.3), { a: 0.006, echo: pass === 2 }) }
  if (s === 0 || (cs.length > 1 && s === half)) for (const m of ch.notes) osc(A, hz(48 + m + T.key), t, dt * (T.bar / cs.length) * 1.05, 'triangle', VOL * 0.17, { a: 0.18 })
  const D = DRUMS[T.drums][s]; if (D && D !== '-') hit(A, D, t, VOL * (T.fuerte ? 1.35 : 1))
}

const audible = () => !isMuted() && !isMusicOff() && !document.hidden
function tick() {
  const A = rawCtx(), c = cur; if (!A || !c) return
  setup(A)
  const want = audible() ? c.vol : 0.0001
  if (want !== c.want) { c.want = want; const g = OUT.gain; g.cancelScheduledValues(A.currentTime); g.setTargetAtTime(want, A.currentTime, want > 0.01 ? 0.5 : 0.08) }
  if (A.state !== 'running' || !audible()) { c.next = 0; return }
  if (!c.next || c.next < A.currentTime - 0.1) c.next = A.currentTime + 0.08
  while (c.next < A.currentTime + 0.35) {
    c.dt = 60 / c.T.bpm / (c.T.beat === 6 ? 3 : c.T.beat) / (c.fast ? 1.14 : 1) // en 6/8 el pulso es la negra con puntillo
    try { step(A, c, c.next) } catch {}
    c.next += c.dt; c.i++
  }
}
export const musica = {
  tracks: Object.keys(TRACKS),
  play(id, vol = 1) {
    if (!TRACKS[id]) return
    if (cur?.id === id) { cur.vol = vol; cur.fast = false; return }
    musica.stop(0)
    cur = { id, T: parse(id), i: 0, next: 0, vol, last: 2 }
    cur.tm = setInterval(tick, 90); tick()
  },
  volume(v) { if (cur) cur.vol = v },
  hurry(on) { if (cur) cur.fast = on },
  stop(fade = 0.5) {
    if (!cur) return
    clearInterval(cur.tm); cur = null
    const A = OUT && rawCtx(); if (A) { OUT.gain.cancelScheduledValues(A.currentTime); OUT.gain.setTargetAtTime(0.0001, A.currentTime, Math.max(0.03, fade / 3)) }
  },
}
