// Canción de la Ruleta calentita (pieza propia, hecha para la app): tres capas que suenan a la vez y entran según se calienta el bote.
// epica.play(nivel) · epica.nivel(n, girando) · epica.apagon(true) la deja sorda mientras la bola decide · epica.stop()
import a from '../musica/calentita-a.mp3'
import b from '../musica/calentita-b.mp3'
import c from '../musica/calentita-c.mp3'
import { isMusicOff, isMuted, rawCtx } from './sfx'

const DURA = (64 * 60) / 126 // 16 compases; el archivo trae un poco más, así que el bucle no tiene costura
const CAPAS = [[1, 0, 0], [1, 0.8, 0], [1, 0.95, 0.3], [1, 1, 0.65], [1, 1, 0.9]], VOL = 0.48
let pistas = null, cur = null
const cargar = (A) => (pistas ||= Promise.all([a, b, c].map((u) => fetch(u).then((r) => r.arrayBuffer()).then((x) => new Promise((ok, no) => A.decodeAudioData(x, ok, no))))).catch((e) => { pistas = null; throw e }))
const ir = (p, v, t, k = 0.4) => { p.cancelScheduledValues(t); p.setTargetAtTime(v, t, k) }

function mezcla() {
  const A = rawCtx(), k = cur; if (!A || !k?.gs) return
  const capas = k.girando && k.n < 2 ? [1, 1, 0.2] : k.girando ? CAPAS[4] : CAPAS[k.n]
  k.gs.forEach((g, i) => ir(g.gain, capas[i], A.currentTime, 0.35))
}
function tick() {
  const A = rawCtx(), k = cur; if (!A || !k?.out) return
  const v = isMuted() || isMusicOff() || document.hidden ? 0 : VOL * (k.sordo ? 0.8 : 1)
  if (v !== k.v) { k.v = v; ir(k.out.gain, v, A.currentTime, v ? 0.4 : 0.06) }
}
export const epica = {
  async play(n) {
    if (cur) return epica.nivel(n)
    const A = rawCtx(); if (!A) return
    const k = (cur = { n }); k.tm = setInterval(tick, 150)
    let bufs
    try { bufs = await cargar(A) } catch { if (cur === k) epica.stop(); return }
    if (cur !== k) return // ha salido antes de que cargase
    k.filtro = A.createBiquadFilter(); k.filtro.type = 'lowpass'; k.filtro.frequency.value = 18000
    k.out = A.createGain(); k.out.gain.value = 0; k.filtro.connect(k.out).connect(A.destination)
    const t = A.currentTime + 0.1
    k.gs = bufs.map((buf) => {
      const s = A.createBufferSource(), g = A.createGain(); g.gain.value = 0
      s.buffer = buf; s.loop = true; s.loopStart = 0.2; s.loopEnd = 0.2 + DURA; s.connect(g).connect(k.filtro); s.start(t, 0.2); (k.ss ||= []).push(s); return g
    })
    mezcla(); tick()
  },
  nivel(n, girando = false) { if (cur && (cur.n !== n || cur.girando !== girando)) { cur.n = n; cur.girando = girando; mezcla() } },
  apagon(on) {
    const A = rawCtx(), k = cur; if (!A || !k?.filtro) return
    k.sordo = on; ir(k.filtro.frequency, on ? 420 : 18000, A.currentTime, on ? 0.22 : 0.05); tick()
  },
  stop() {
    const A = rawCtx(), k = cur; if (!k) return
    cur = null; clearInterval(k.tm)
    if (k.out) { ir(k.out.gain, 0, A.currentTime, 0.25); k.ss.forEach((s) => s.stop(A.currentTime + 1.5)); setTimeout(() => k.out.disconnect(), 1700) }
  },
}
