import { isMusicOff, isMuted, rawCtx, synth } from './games/sfx'

// Sonido de las carreras, todo sintetizado: motores, cascos y cascabeles, público, y una pieza clásica de dominio público para cada una:
// el galope de «Guillermo Tell» (Rossini, 1829) para los renos y «En la gruta del rey de la montaña» (Grieg, 1875), que acelera, para los coches.
const M = (n) => 440 * 2 ** ((n - 69) / 12)
// [nota MIDI (0 = silencio), semicorcheas]
const s = (txt) => txt.split(' ').map((x) => { const [n, d] = x.split(':'); return [+n, +(d || 1)] })
const TELL = s('67 67 67:2 67 67 67:2 67 67 72:2 74:2 76:2 67 67 67:2 67 67 72:2 76 76 74:2 71:2 67:2 67 67 67:2 67 67 67:2 67 67 72:2 74:2 76:2 72 76 79:4 77 76 74 72:2 76:2 72:2')
const BAJO_TELL = [48, 55, 48, 55, 48, 55, 48, 55, 48, 55, 48, 55, 43, 50, 43, 50]
const A = '57 59 60 62 64 60 64:2 63 59 63:2 62 58 62:2 57 59 60 62 64 60 64 69 67 64 60 64 67:4'
const GRUTA = [...s(A), ...s(A), ...s(A).map(([n, d]) => [n + 7, d]), ...s(A).map(([n, d]) => [n + 7, d])]
let viva = null

function lazo(ac, dura, f) { const n = Math.floor(ac.sampleRate * dura), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); f(d, n); const x = ac.createBufferSource(); x.buffer = b; x.loop = true; return x }

export const pistaSon = {
  // Se llama en cada fotograma: arranca, sube y baja solo según el segundo de carrera
  marca(tipo, t, fin) {
    const ac = rawCtx(); if (!ac || ac.state !== 'running') return
    if (isMuted()) return pistaSon.para()
    if (!viva || viva.tipo !== tipo) { pistaSon.para(); viva = pistaSon.monta(ac, tipo) }
    const v = viva, a = ac.currentTime, corre = t > 0 && t < fin + 1, cerca = Math.max(0, Math.min(1, (t - fin + 9) / 8))
    v.publico.gain.setTargetAtTime(t > fin + 5 ? 0.012 : corre ? 0.016 + cerca * 0.075 : 0.012, a, 0.5)
    if (v.motor) { const rev = t < 0 ? 58 + (Math.sin(t * 7) > 0.2 ? 34 : 0) : 92 + Math.min(1, t / 3) * 34 + Math.sin(t * 1.9) * 16 + Math.sin(t * 0.83) * 9; v.osc.forEach((o, i) => o.frequency.setTargetAtTime(rev * [1, 1.013, 1.51][i], a, 0.09)); v.motor.gain.setTargetAtTime(t > fin + 1 ? 0 : t < 0 ? 0.02 : 0.03, a, 0.25) }
    if (!corre) { v.sig = null; return }
    if (v.sig == null) { v.sig = v.casco = a + 0.05; v.i = v.j = 0; v.bajo = v.sig }
    const semi = 60 / (tipo === 'renos' ? 142 + cerca * 14 : 112 + Math.min(1, t / Math.max(1, fin)) ** 1.6 * 88) / (tipo === 'renos' ? 4 : 2), notas = tipo === 'renos' ? TELL : GRUTA
    while (v.sig < a + 0.25) {
      const [n, d] = notas[v.i % notas.length]
      if (n && !isMusicOff()) { nota(ac, v.musica, M(n + (tipo === 'renos' ? 0 : 0)), v.sig, semi * d * 0.82, 0.075, 'triangle'); nota(ac, v.musica, M(n + 12), v.sig, semi * d * 0.5, 0.018, 'square') }
      v.sig += semi * d; v.i++
    }
    while (v.bajo < a + 0.25) {
      if (!isMusicOff()) { const n = tipo === 'renos' ? BAJO_TELL[v.j % 16] : [33, 40][v.j % 2] + (Math.floor(v.j / 16) % 2 ? 7 : 0); nota(ac, v.musica, M(n), v.bajo, semi * 1.5, 0.09, 'triangle'); if (v.j % 2) golpe(ac, v.musica, v.bajo, 0.045, 5200) }
      v.bajo += semi * 2; v.j++
    }
    if (tipo === 'renos') while (v.casco < a + 0.25) { for (const [k, g] of [[0, 0.1], [0.085, 0.075], [0.17, 0.12]]) golpe(ac, v.master, v.casco + k + Math.random() * 0.012, g, 420); golpe(ac, v.master, v.casco, 0.022, 8200); v.casco += 0.37 }
  },
  monta(ac, tipo) {
    const master = ac.createGain(); master.gain.value = 1; master.connect(ac.destination)
    const musica = ac.createGain(); musica.gain.value = 0.85; musica.connect(master)
    const gente = lazo(ac, 2.5, (d, n) => { let p = 0; for (let i = 0; i < n; i++) { p = p * 0.93 + (Math.random() * 2 - 1) * 0.3; d[i] = p * (0.75 + 0.25 * Math.sin((i / n) * Math.PI * 14)) } })
    const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 0.5
    const publico = ac.createGain(); publico.gain.value = 0; gente.connect(f).connect(publico).connect(master); gente.start()
    let osc = null, motor = null
    if (tipo === 'coches') { motor = ac.createGain(); motor.gain.value = 0; const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 620; osc = [0, 1, 2].map(() => { const o = ac.createOscillator(); o.type = 'sawtooth'; o.connect(lp); o.start(); return o }); lp.connect(motor).connect(master) }
    return { tipo, master, musica, publico, gente, osc, motor, sig: null }
  },
  para() { const v = viva; if (!v) return; viva = null; try { const ac = rawCtx(); v.master.gain.setTargetAtTime(0, ac.currentTime, 0.12); setTimeout(() => { v.gente.stop(); v.osc?.forEach((o) => o.stop()); v.master.disconnect() }, 700) } catch { /* el móvil ya había soltado el sonido */ } },
  luz: () => { if (rawCtx()?.state === 'running') synth.tone(440, 0.22, 'square', 0.05) },
  verde: () => { if (rawCtx()?.state === 'running') { synth.tone(880, 0.6, 'square', 0.06); synth.noise(0.6, 0.18, 5000, 500) } },
  // boxes: pistola de tuercas; volando, además, un silbido. turbo: despegue. sirena: el trineo de seguridad
  boxes: () => { if (rawCtx()?.state !== 'running') return; [0, 0.24, 0.48].forEach((w) => { synth.tone(190, 0.17, 'sawtooth', 0.035, 340, w); synth.tone(1900, 0.05, 'square', 0.012, 1500, w + 0.17) }) },
  turbo: () => { if (rawCtx()?.state !== 'running') return; synth.noise(1.3, 0.24, 500, 5200); synth.tone(180, 1.1, 'sawtooth', 0.04, 900); [1568, 1976, 2349].forEach((f, i) => synth.tone(f, 0.18, 'triangle', 0.05, f, i * 0.08)) },
  sirena: () => { if (rawCtx()?.state !== 'running') return; for (let i = 0; i < 4; i++) synth.tone(i % 2 ? 620 : 830, 0.3, 'square', 0.028, i % 2 ? 620 : 830, i * 0.32) },
  lio: (tipo) => { if (rawCtx()?.state !== 'running') return; if (tipo === 'coches') { synth.tone(900, 0.7, 'sawtooth', 0.03, 520); synth.noise(0.7, 0.2, 3800, 700) } else [620, 520, 430].forEach((f, i) => synth.tone(f, 0.16, 'triangle', 0.09, f * 0.8, i * 0.12)) },
}
function nota(ac, out, f, t, d, v, type) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.05, d)); o.connect(g).connect(out); o.start(t); o.stop(t + Math.max(0.05, d) + 0.03) }
let ruido = null
function golpe(ac, out, t, v, f) {
  if (!ruido) { ruido = ac.createBuffer(1, ac.sampleRate * 0.1, ac.sampleRate); const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3 }
  const x = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); x.buffer = ruido; b.type = f > 3000 ? 'highpass' : 'bandpass'; b.frequency.value = f; g.gain.value = v * 2.2; x.connect(b).connect(g).connect(out); x.start(t)
}
