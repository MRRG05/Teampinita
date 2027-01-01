// Las voces de «Cosas de Mario». Van juntas en public/voces/mario.bin, que se baja una sola vez y se abre clip a clip (lo del pub, en santuario.bin); la muletilla
// que cada uno se inventa está en public/voces/mule-0..5.bin (según por cuál empiece). Si algo falla, el juego sigue igual, con los textos.
// Cada archivo: 4 bytes con lo que ocupa el índice, el índice en JSON {clave: [desde, cuánto]} y los mp3 seguidos.
import { rawCtx, isMuted } from './sfx'
import { MULETILLAS, COMBOS, RODILLOS } from './marioDatos'

const cajas = {}
const caja = (n) => (cajas[n] ||= fetch(`/voces/${n}.bin`).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error('sin voces')))).then((b) => { const l = new DataView(b).getUint32(0, true); return { b, d: 4 + l, ix: JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, l))), ya: {} } }).catch(() => { setTimeout(() => delete cajas[n], 4000); return null }))
async function abre(clave) {
  const c = await caja(clave.startsWith('mule.') ? `mule-${clave[5]}` : clave.startsWith('bar.') ? 'santuario' : clave.startsWith('ml.') ? 'malo' : 'mario'), q = c?.ix[clave], A = rawCtx(); if (!q || !A) return null
  return (c.ya[clave] ||= new Promise((ok) => { try { A.decodeAudioData(c.b.slice(c.d + q[0], c.d + q[0] + q[1]), ok, () => ok(null))?.catch?.(() => ok(null)) } catch { ok(null) } }))
}
// La clave de una muletilla: la de los rodillos, o una de las que ya existían
const junta = RODILLOS[0].flatMap((a, i) => RODILLOS[1].flatMap((b, j) => RODILLOS[2].map((c, k) => [(a + b + c).toLowerCase(), `mule.${i}${j}${k}`]))), viejas = [...MULETILLAS, ...COMBOS]
export const claveDe = (txt) => { const s = String(txt || '').toLowerCase(), i = viejas.findIndex((q) => q.t.toLowerCase() === s); return junta.find((q) => q[0] === s)?.[1] || (i >= 0 ? `dice.${i}` : 'dice.2') }
export const bajaCaja = (n) => caja(n) // «La venganza de ???» trae la suya: malo.bin, con claves ml.…
export const bajaVoces = (mule) => { caja('mario').then(() => caja('santuario')); if (mule) { const c = claveDe(mule); if (c.startsWith('mule.')) caja(`mule-${c[5]}`) } }

// Uno que habla a la vez. salida(): por dónde suena (si no, directo) · ojo(si): avisa al empezar y al acabar, para bajar la música
export function creaVoz({ salida, ojo } = {}) {
  let n = 0, suena = [], fuera = false, curva = null
  const para = (l, s = 0.05) => { const A = rawCtx(); for (const { q, g } of l) try { g.gain.cancelScheduledValues(A.currentTime); g.gain.setTargetAtTime(0, A.currentTime, s); q.stop(A.currentTime + s * 6) } catch {} }
  const V = {
    // v volumen · r velocidad (sube el tono) · tarda segundos · coro: cuántos a la vez · megafono · encima: sin callar a quien esté hablando
    async di(clave, { v = 1, r = 1, tarda = 0, coro = 0, megafono, encima } = {}) {
      if (fuera || isMuted() || document.hidden) return 0; const id = encima ? n : ++n, b = await abre(clave); if (!b || fuera || id !== n || isMuted()) return 0
      try {
        const A = rawCtx(), fin = salida?.() || A.destination, t0 = A.currentTime + tarda; if (A.state !== 'running') A.resume?.(); if (!encima) { para(suena); suena = [] }
        let ent = fin; if (megafono) { const a = A.createBiquadFilter(), c = A.createWaveShaper(), d = A.createDelay(0.5), e = A.createGain(), s = A.createGain(); a.type = 'bandpass'; a.frequency.value = 1500; a.Q.value = 0.55; curva ||= Float32Array.from({ length: 257 }, (_, i) => Math.tanh((i / 128 - 1) * 4.2)); c.curve = curva; d.delayTime.value = 0.15; e.gain.value = 0.36; s.gain.value = 0.85; a.connect(c).connect(s).connect(fin); s.connect(d).connect(e).connect(fin); e.connect(d); ent = a }
        const l = []; for (let i = 0; i < Math.max(1, coro); i++) { const q = A.createBufferSource(), g = A.createGain(), x = coro ? (i % 2 ? 1 : -1) * Math.ceil(i / 2) : 0; q.buffer = b; q.playbackRate.value = r * (1 + x * 0.085); g.gain.value = coro ? (v * 1.5) / Math.sqrt(coro) : v; let o = q.connect(g); if (coro && A.createStereoPanner) { const p = A.createStereoPanner(); p.pan.value = clampa(x * 0.28); o = o.connect(p) } o.connect(ent); q.start(t0 + (coro ? Math.abs(x) * 0.022 : 0)); l.push({ q, g }) }
        const dura = b.duration / r + tarda; if (!encima) { suena = l; ojo?.(true); l[0].q.onended = () => { if (suena === l) { suena = []; ojo?.(false) } } } return dura
      } catch { return 0 }
    },
    calla(s) { n++; para(suena, s); if (suena.length) ojo?.(false); suena = [] }, get habla() { return suena.length > 0 },
    fin() { fuera = true; V.calla(0.12) },
  }
  return V
}
const clampa = (v) => Math.max(-0.8, Math.min(0.8, v))
