import { isMusicOff, isMuted, rawCtx } from './games/sfx'
import ma from './musica/bingo-a.mp3'
import mb from './musica/bingo-b.mp3'
import mc from './musica/bingo-c.mp3'
import mLinea from './musica/bingo-linea.mp3'
import mFinal from './musica/bingo-final.mp3'

// Voz y música del bingo. Los clips de voz (src/voz) son uno por bola y se cargan un poco antes de que hagan falta.
// La música son tres capas a la vez que entran según aprieta la partida: suben con las bolas que van, nunca por lo cerca que esté alguien.
const VOZ = import.meta.glob('./voz/*.mp3', { eager: true, query: '?url', import: 'default' })
const DURA = (32 * 3 * 60) / 176, CAPAS = [[1, 0, 0], [1, 0.8, 0], [0.9, 1, 0.8]], VOL = 0.34
const buf = new Map()
const carga = (u) => {
  const A = rawCtx(); if (!A || !u) return Promise.resolve(null)
  if (!buf.has(u)) buf.set(u, fetch(u).then((r) => r.arrayBuffer()).then((x) => new Promise((ok, no) => A.decodeAudioData(x, ok, no))).catch(() => { buf.delete(u); return null }))
  return buf.get(u)
}
const url = (k) => VOZ[`./voz/${k}.mp3`]
const ir = (p, v, t, k) => { p.cancelScheduledValues(t); p.setTargetAtTime(v, t, k) }
let cur = null, hablando = 0, dice = null

// max: si el clip ha tardado más que eso en cargar, ya no se dice (cantaría una bola vieja)
async function suena(u, vol, max = 1500, voz = false) {
  if (isMuted()) return
  const t0 = performance.now(), b = await carga(u), A = rawCtx()
  if (!b || !A || A.state !== 'running' || performance.now() - t0 > max || document.hidden) return
  const s = A.createBufferSource(), g = A.createGain(); g.gain.value = vol
  s.buffer = b; s.connect(g).connect(A.destination); s.start()
  if (voz) { if (dice) { ir(dice.g, 0, A.currentTime, 0.04); dice.s.stop(A.currentTime + 0.25) } dice = { s, g: g.gain }; hablando++; tick(); s.onended = () => { if (dice?.s === s) dice = null; hablando--; tick() } }
}
function tick() {
  const A = rawCtx(), k = cur; if (!A || !k?.gs) return
  const v = isMuted() || isMusicOff() || document.hidden || k.callada ? 0 : VOL * (hablando > 0 ? 0.42 : 1)
  if (v !== k.v) { k.v = v; ir(k.out.gain, v, A.currentTime, hablando > 0 || !v ? 0.08 : 0.35) }
}
export const bingoSon = {
  prepara: (ks) => ks.forEach((k) => carga(url(k))),
  di: (k) => suena(url(k), 1.25, 1500, true),
  hay: (k) => !!url(k),
  linea: () => suena(mLinea, 0.8),
  final: () => suena(mFinal, 0.85, 4000),
  async musica(nivel) {
    if (cur) { if (cur.nivel !== nivel) { cur.nivel = nivel; const A = rawCtx(); cur.gs?.forEach((g, i) => ir(g.gain, CAPAS[nivel][i], A.currentTime, 0.7)) } return }
    const A = rawCtx(); if (!A) return
    const k = (cur = { nivel }); carga(mLinea); carga(mFinal)
    const bs = await Promise.all([ma, mb, mc].map(carga))
    if (cur !== k) return
    if (bs.some((b) => !b)) { cur = null; return }
    k.out = A.createGain(); k.out.gain.value = 0; k.out.connect(A.destination); k.ss = []
    const t = A.currentTime + 0.1
    k.gs = bs.map((b, i) => { const s = A.createBufferSource(), g = A.createGain(); g.gain.value = CAPAS[k.nivel][i]; s.buffer = b; s.loop = true; s.loopStart = 0.2; s.loopEnd = 0.2 + DURA; s.connect(g).connect(k.out); s.start(t, 0.2); k.ss.push(s); return g })
    k.tm = setInterval(tick, 200); tick()
  },
  calla(on) { if (cur) { cur.callada = on; tick() } },
  para() {
    const A = rawCtx(), k = cur; cur = null; if (!k) return
    clearInterval(k.tm); if (!k.out) return
    ir(k.out.gain, 0, A.currentTime, 0.2); k.ss.forEach((s) => s.stop(A.currentTime + 1.2)); setTimeout(() => k.out.disconnect(), 1400)
  },
}
