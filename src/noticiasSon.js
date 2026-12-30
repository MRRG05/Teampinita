import { isMusicOff, isMuted, rawCtx } from './games/sfx'
import mCabecera from './musica/noticias-cabecera.mp3'
import mCama from './musica/noticias-cama.mp3'
import mCorte from './musica/noticias-corte.mp3'

// Voz y música de PiñaNews. Los clips (src/assets/noticias) se cargan por edición: unos veinte de los casi cuatrocientos.
const VOZ = import.meta.glob('./assets/noticias/*.mp3', { eager: true, query: '?url', import: 'default' })
const COMPAS = (32 * 60) / 138, VOL = 0.3 // lo que dura la cama antes de volver a empezar
const buf = new Map()
const url = (k) => VOZ[`./assets/noticias/${k}.mp3`]
function carga(u) {
  const A = rawCtx(); if (!A || !u) return Promise.resolve(null)
  if (!buf.has(u)) buf.set(u, fetch(u).then((r) => r.arrayBuffer()).then((x) => new Promise((ok, no) => A.decodeAudioData(x, ok, no))).catch(() => { buf.delete(u); return null }))
  return buf.get(u)
}
const plazo = (p, ms) => Promise.race([p, new Promise((ok) => setTimeout(() => ok(null), ms))])
const ir = (p, v, t, k) => { p.cancelScheduledValues(t); p.setTargetAtTime(v, t, k) }
const listo = (A) => A && A.state === 'running' && !document.hidden

let voz = null, cama = null, boca = null
const datos = new Uint8Array(256)
function fuente(b, vol) {
  const A = rawCtx(), s = A.createBufferSource(), g = A.createGain()
  g.gain.value = vol; s.buffer = b; s.connect(g).connect(A.destination); s.start()
  return { s, g }
}
const corta = (x, k = 0.03) => { if (!x) return; const A = rawCtx(); ir(x.g.gain, 0, A.currentTime, k); try { x.s.stop(A.currentTime + k * 6) } catch {} }
function mezcla() { // la cama baja mientras se habla
  if (voz && isMuted()) { corta(voz); voz = null }
  const A = rawCtx(); if (!A || !cama?.g) return
  const v = isMuted() || isMusicOff() || document.hidden || cama.callada ? 0 : VOL * (voz ? 0.38 : 1)
  if (v !== cama.v) { cama.v = v; ir(cama.g.gain, v, A.currentTime, voz || !v ? 0.06 : 0.3) }
}
export const noticiasSon = {
  prepara: (ks) => { [mCabecera, mCama, mCorte].forEach(carga); ks.forEach((k) => carga(url(k))) },
  // Dice una frase. Devuelve cuánto dura, o null si no se va a oír (sin sonido, sin cobertura…): entonces se lee y ya está
  async di(k, vivo) {
    this.calla()
    if (isMuted()) return null
    const b = await plazo(carga(url(k)), 1500), A = rawCtx()
    if (!b || !listo(A) || isMuted() || !vivo()) return null
    const x = (voz = fuente(b, 1.15))
    if (!boca) { boca = A.createAnalyser(); boca.fftSize = 512; boca.smoothingTimeConstant = 0.35 }
    x.g.connect(boca); mezcla()
    x.s.onended = () => { x.g.disconnect(); if (voz === x) { voz = null; mezcla() } }
    return b.duration * 1000
  },
  calla() { corta(voz); voz = null; mezcla() },
  // Cuánto se está abriendo la boca, de 0 a 1. null si no suena nada
  boca() {
    if (!voz || !boca) return null
    boca.getByteTimeDomainData(datos)
    let s = 0; for (const v of datos) s += ((v - 128) / 128) ** 2
    return Math.min(1, Math.sqrt(s / datos.length) * 5)
  },
  async golpe(que) {
    if (isMuted()) return
    const b = await plazo(carga(que === 'cabecera' ? mCabecera : mCorte), 1200), A = rawCtx()
    if (b && listo(A)) this.efecto = fuente(b, que === 'cabecera' ? 0.85 : 0.5)
  },
  async musica(on) {
    if (!on) { const c = cama; cama = null; if (c?.g) { clearInterval(c.tm); corta(c, 0.25) } if (this.efecto) { corta(this.efecto, 0.15); this.efecto = null } return }
    if (cama) return
    const c = (cama = {}), b = await carga(mCama), A = rawCtx()
    if (cama !== c) return
    if (!b || !A) { cama = null; return }
    const s = A.createBufferSource(), g = A.createGain(); g.gain.value = 0
    s.buffer = b; s.loop = true; s.loopStart = 0.2; s.loopEnd = 0.2 + COMPAS; s.connect(g).connect(A.destination); s.start(0, 0.2)
    Object.assign(c, { s, g, tm: setInterval(mezcla, 200) }); mezcla()
  },
  pausa(on) { if (cama) { cama.callada = on; mezcla() } if (on) this.calla() },
}
