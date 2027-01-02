// El sonido del Piñaball: los ruidos de la mesa (ruidos.js), el público y la orquesta (golpes.js), y la música de cada sitio. Respeta los botones de sonido y de música de la app.
import { isMusicOff, isMuted, rawCtx } from '../games/sfx'
import { W as ANCHO } from './mesa.js'
import mFeria from './musica/feria.mp3'
import mMalo from './musica/malo.mp3'
import mMulti from './musica/multi.mp3'
import mTriana from './musica/triana.mp3'
import paquete from './golpes.mp3'
import { CLIPS } from './golpes.js'
import { NOMBRES, SR, hornea, rueda, sala } from './ruidos.js'

const MUSICA = { triana: [mTriana, 34.2857], feria: [mFeria, 26.9159], multi: [mMulti, 27.8261], malo: [mMalo, 15.2381] }, CABEZA = 0.2 // cada bucle trae un poco de la vuelta anterior, para que case
const vib = (p) => { try { navigator.vibrate?.(p) } catch { /* no vibra */ } }, az = (a, b) => a + Math.random() * (b - a)
const baja = async (u) => {
  if (!u.startsWith('data:')) { const r = await fetch(u); if (!r.ok) throw new Error(r.status); return r.arrayBuffer() }
  const s = atob(u.slice(u.indexOf(',') + 1)), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b.buffer
}
const abre = (A, b) => new Promise((si, no) => { const p = A.decodeAudioData(b, si, no); p?.catch?.(no) })

// ——— la mesa de mezclas: se monta una vez y se queda ———
let red = null, golpes = null, musicas = {}, abiertos = {}
const horno = {}, HORNEADO = new Set(NOMBRES)
function monta() {
  const A = rawCtx(); if (!A) return null
  if (red?.A === A) return red
  try { return arma(A) } catch (e) { console.warn('Piñaball, sonido:', e?.message); return null }
}
function arma(A) {
  const g = (v) => { const x = A.createGain(); x.gain.value = v; return x }, r = { A, todo: g(1), fx: g(0.5), gol: g(1.15), mus: g(0), baja: g(1), eco: g(0.2), filtro: A.createBiquadFilter() }
  const c = A.createDynamicsCompressor(); c.threshold.value = -15; c.knee.value = 12; c.ratio.value = 5; c.attack.value = 0.003; c.release.value = 0.18
  const s = A.createConvolver(), i = sala(true, A.sampleRate), b = A.createBuffer(2, i.length, A.sampleRate); b.copyToChannel(i, 0); b.copyToChannel(sala(false, A.sampleRate), 1); s.buffer = b
  r.filtro.type = 'lowpass'; r.filtro.frequency.value = 18000; r.filtro.Q.value = 0.9
  r.fx.connect(c); r.fx.connect(r.eco).connect(s).connect(c); r.gol.connect(c); const poco = g(0.09); r.gol.connect(poco).connect(s); r.mus.connect(r.filtro).connect(r.baja).connect(c); c.connect(r.todo).connect(A.destination)
  return (red = r)
}
function botones() { if (!red) return; const t = red.A.currentTime; red.todo.gain.setTargetAtTime(isMuted() ? 0 : 1, t, 0.02); red.mus.gain.setTargetAtTime(isMusicOff() ? 0 : 0.34, t, 0.05) }
const muestra = (k) => { if (!horno[k]) { const d = k === 'rueda' ? rueda() : hornea(k); horno[k] = red.A.createBuffer(1, d.length, SR); horno[k].copyToChannel(d, 0) } return horno[k] }
// Lo que pesa: se baja al abrir el Piñaball, sin prisa. Si no llega, se juega sin música
export function prepara() {
  golpes ??= baja(paquete).catch(() => { golpes = null; return null })
  for (const k of ['triana', 'feria', 'multi', 'malo']) musicas[k] ??= { bytes: baja(MUSICA[k][0]).catch(() => { delete musicas[k]; return null }) }
}
export function libera() { // al salir del Piñaball se suelta la memoria de la música
  for (const k in musicas) { musicas[k].buf = null } abiertos = {}
}
async function musicaDe(k) { const m = musicas[k] || (prepara(), musicas[k]); if (!m) return null; m.buf ??= m.bytes.then((b) => b && abre(red.A, b.slice(0))).catch(() => null); return m.buf }
async function golpe(k) { const c = CLIPS[k]; if (!c || !golpes) return null; abiertos[k] ??= golpes.then((b) => b && abre(red.A, b.slice(c[0], c[0] + c[1]))).catch(() => null); return abiertos[k] }

// ——— qué se oye con cada cosa que pasa: [ruido, volumen, tono, retraso] ———
const NOTAS = [1, 1.122, 1.335], ESCALA = [1, 1.122, 1.26, 1.335, 1.498, 1.682, 1.888, 2]
const RUIDO = {
  pala: () => [['pala', 0.62, az(0.97, 1.04)]], suelta: () => [['suelta', 0.3, az(0.95, 1.05)]],
  palazo: (d) => [['palazo', Math.min(0.75, d.f / 1500), az(0.92, 1.1)]], pared: (d) => [['pared', Math.min(0.5, d.f / 2600), az(0.86, 1.14)]],
  lanza: (d) => [['lanza', 0.6 + 0.4 * (d.f || 0), 0.95 + 0.12 * (d.f || 0)]], flojo: () => [['flojo', 0.6, 1]],
  tope: (d) => [['tope', 0.85, NOTAS[d.i] * az(0.99, 1.01)]], goma: () => [['goma', 0.72, az(0.95, 1.05)]], molino: () => [['molino', 0.3, az(0.9, 1.15)]],
  carril: (d) => [['carril', 0.42, [1, 1.122, 1.26, 1.498][d.i]]], letra: (d) => [['letra', 0.8, ESCALA[d.i]]], diana: (d) => [['diana', 0.7, d.i ? 1.122 : 1]],
  malo: () => [['trueno', 1, 1], ['_malo', 1, 1]], daño: (d) => [['daño', 1, 0.9 + (d.quedan || 0) * 0.07]], vencido: () => [['daño', 1, 0.7], ['cohete', 0.7, 1, 0.25], ['_vence', 1, 1, 0.15], ['monedas', 0.5, 1, 0.5]],
  multi: () => [['arpa', 0.5, 1]], amigo: () => [['foto', 0.8, 1], ['premio', 0.5, 1, 0.12]], foto: () => [['foto', 1, 1], ['foto', 0.9, 1.1, 0.4], ['_gordo', 1, 1, 0.5], ['_bien', 0.9, 1, 0.8], ['monedas', 0.5, 1, 0.9]],
  torre: (d) => [['alambre', 0.5, 1, 0.2], ['giralda', 0.42, 1 + (d.k - 1) * 0.06]], gordo: () => [['_gordo', 1, 1], ['_ole', 0.85, 1, 0.5], ['monedas', 0.55, 1, 0.3]],
  tragaperras: () => [['giro', 0.7, 1]], premio: (d) => (d.n ? [['_gordo', 0.8, 1], ['monedas', 0.65, 1, 0.1]] : [['premio', 0.6, 1]]), coche: () => [['coche', 0.85, az(0.92, 1.1)]],
  farol: (d) => [['farol', 0.45, ESCALA[d.i]]], feria: () => [['_feria', 1, 1], ['_ole', 0.9, 1, 0.7], ['cohete', 0.5, 1.1, 0.9]], noria: () => [['noria', 0.32, 1]],
  martillo: (d) => [['martillo', 0.9, 1], ['sube', 0.16, 0.7 + d.k * 0.09]], campana: () => [['campana', 0.6, 1], ['_bien', 0.7, 1, 0.2]], caseta: () => [['copa', 0.6, 1]], rebujito: () => [['copa', 0.6, 1], ['palmas', 0.8, 1, 0.1], ['_ole', 1, 1, 0.55]],
  petardo: () => [['petardo', 0.9, 1]], mision: () => [['_mision', 1, 1], ['palmas', 0.5, 1, 0.6]], extra: () => [['_extra', 1, 1, 0.1]], todas: () => [['_gordo', 1, 1], ['cohete', 0.9, 1, 0.4], ['_bien', 1, 1, 0.6], ['cohete', 0.8, 1.2, 1.1], ['monedas', 0.7, 1, 0.7]],
  escupe: () => [['escupe', 0.8, 1]], mult: () => [['arpa', 0.5, 1.122], ['_ole', 1, 1, 0.1]], punteria: () => [['premio', 0.6, 1.122]], orbita: () => [['alambre', 0.45, 1.1], ['diana', 0.4, 1.3, 0.1]], combo: (d) => [['olé', 0.7, 2 ** ((d.k - 2) / 12)]],
  salvabolas: () => [['salvada', 0.5, 1]], salvada: () => [['salvada', 0.7, 1]], cae: () => [['rio', 0.9, 1]], pierde: () => [['_pierde', 0.8, 1, 0.3]], empujon: () => [['empuja', 0.7, 1]], empuja: () => [['empuja', 0.9, az(0.95, 1.1)]],
  aviso: () => [['aviso', 0.34, 1]], falta: () => [['falta', 0.55, 1]], coge: (d) => [['coge', 0.6, ESCALA[Math.min(7, d.k)]]], carbon: () => [['carbon', 0.9, 1]], videofin: (d) => (d.pleno ? [['_gordo', 1, 1], ['_bien', 0.8, 1, 0.4]] : [['premio', 0.6, 1]]),
  adelanta: () => [['premio', 0.6, 1.122], ['palmas', 0.5, 1, 0.2]], record: () => [['_mision', 0.9, 1.06]], lider: () => [['_gordo', 0.9, 1], ['_ole', 0.8, 1, 0.4]], bote: () => [['_gordo', 0.9, 1], ['monedas', 0.6, 1, 0.3]], cobra: () => [['monedas', 0.7, 1], ['premio', 0.4, 1]], tic: (d) => [['tic', 0.4, 1 + (d.u || 0) * 0.8]], recuento: () => [['rasgueo', 0.6, 1]],
  fin: () => [['_fin', 1, 1, 0.1]], barco: () => [['sirena', 0.5, 1], ['rio', 0.4, 1.2]], barcotoca: () => [['daño', 0.6, 1.5], ['rio', 0.6, 1.3, 0.04]], barcofin: () => [['daño', 0.9, 1], ['rio', 1, 0.8, 0.1], ['_gordo', 0.9, 1, 0.1], ['_bien', 0.7, 1, 0.5]], mueve: () => [['tic', 0.3, 0.7]],
}
const VIBRA = { tope: 12, goma: 10, coche: 12, letra: 14, malo: [60, 40, 60], daño: [60, 30, 40], vencido: [80, 40, 80], multi: [30, 30, 30], amigo: 25, foto: [40, 40, 80], gordo: [60, 30, 90], premio: [20, 20, 40], campana: [30, 30, 60], rebujito: [30, 30, 30, 30, 60], petardo: 50, mision: [20, 30, 40], pierde: [50, 40, 90], empujon: 40, empuja: 35, falta: [200, 60, 200], carbon: [40, 20, 40], coge: 10, barcotoca: 25, barcofin: [60, 30, 90] }
const SEGUIDO = { pared: 60, molino: 32, palazo: 40, tope: 25 }

export class Son {
  constructor() { this.ult = {}; this.suelo = null; this.suenan = 0; this.sitio = null; this.vivo = true; this.oidor = botones; window.addEventListener('tp-sonido', botones); if (monta()) botones(); prepara(); for (const k of ['evento', 'marcha', 'reposa', 'para']) { const f = this[k].bind(this); this[k] = (...a) => { try { f(...a) } catch (e) { if (!this.roto) console.warn('Piñaball, sonido:', e); this.roto = true } } } this.tuesta() } // que un fallo del sonido no pare la partida
  // los ruidos se hacen de dos en dos entre imagen e imagen, para que no se note
  tuesta() { const l = ['pala', 'suelta', 'palazo', 'pared', 'lanza', 'tope', 'goma', 'rueda', ...new Set(Object.values(RUIDO).flatMap((f) => { try { return f({ k: 1, i: 0, n: 1, f: 1 }).map((x) => x[0]) } catch { return [] } }))]; const s = () => { if (!this.vivo || !red) return; for (let i = 0; i < 2 && l.length; i++) { const k = l.shift(); if (k[0] !== '_') muestra(k) } if (l.length) setTimeout(s, 12) }; s(); for (const k of Object.keys(CLIPS)) if (monta()) golpe(k); if (monta()) { musicaDe('feria'); musicaDe('triana') } }
  get calla() { return isMuted() || document.hidden || !monta() || red.A.state !== 'running' }

  ruido(k, v = 1, tono = 1, en = 0, x = null) {
    if (this.calla || this.suenan > 26) return
    if (k[0] === '_') { const coro = k === '_ole' || k === '_bien'; golpe(k).then((b) => b && this.vivo && this.echa(b, v * (coro ? 0.42 : 0.62), tono, en, null, red.gol)); if (v > 0.7 && !coro) this.agacha(0.35, en + CLIPS[k][2] * 0.8); return }
    this.echa(muestra(k), v, tono, en, x, red.fx)
  }
  echa(buf, v, tono, en, x, a, fin) {
    const { A } = red, s = A.createBufferSource(), g = A.createGain(); s.buffer = buf; s.playbackRate.value = tono; g.gain.value = v; let n = s.connect(g)
    if (x != null && A.createStereoPanner) { const p = A.createStereoPanner(); p.pan.value = Math.max(-0.7, Math.min(0.7, (x - ANCHO / 2) / 270)); n = n.connect(p) } n.connect(a)
    this.suenan++; s.onended = () => { this.suenan--; fin?.() }; s.start(A.currentTime + en); return { s, g }
  }
  agacha(a, dura) { // la música se aparta mientras suena la orquesta
    const t = red.A.currentTime, g = red.baja.gain; this.hasta = Math.max(this.hasta || 0, t + dura); g.cancelScheduledValues(t); g.setTargetAtTime(a, t, 0.05); g.setTargetAtTime(1, this.hasta, 0.25)
  }

  evento(q, d = {}) {
    const ya = performance.now(); if (ya - (this.ult[q] || 0) < (SEGUIDO[q] || 18)) return; this.ult[q] = ya
    if (!isMuted() && VIBRA[q]) vib(VIBRA[q])
    if (this.calla) return
    for (const [k, v, t, en] of RUIDO[q]?.(d) || []) this.ruido(k, v, t, en || 0, d.x ?? null)
    if (q === 'lanza' && !this.calla) red.filtro.frequency.setTargetAtTime(18000, red.A.currentTime, 0.12)
    if (q === 'falta') this.toca(null, 0.5)
  }
  // en cada imagen: la bola que rueda, el muelle que se tensa y la música que toca
  marcha(m, piso) {
    if (this.calla) { if (this.suelo && red) this.suelo.g.gain.value = 0; return }
    const { A } = red, t = A.currentTime; if (!this.suelo) { const s = A.createBufferSource(), g = A.createGain(), p = A.createStereoPanner?.(); s.buffer = muestra('rueda'); s.loop = true; g.gain.value = 0; (p ? s.connect(g).connect(p) : s.connect(g)).connect(red.fx); s.start(); this.suelo = { s, g, p } }
    let v = 0, x = ANCHO / 2; for (const b of m.bolas) if (!b.muelle && b.hoyo == null && !b.noria && b.golpe == null) { const u = Math.hypot(b.vx, b.vy); if (b.rail != null) { if (Math.abs(b.u) * 0.6 > v) { v = Math.abs(b.u) * 0.6; x = b.x } } else if (u > v) { v = u; x = b.x } }
    const fuerte = m.video ? 0 : Math.min(1, Math.max(0, v - 40) / 900) ** 1.1 * 0.5; this.suelo.g.gain.setTargetAtTime(fuerte, t, 0.04); this.suelo.s.playbackRate.setTargetAtTime(0.55 + Math.min(1.1, v / 1150), t, 0.05); this.suelo.p?.pan.setTargetAtTime(Math.max(-0.7, Math.min(0.7, (x - ANCHO / 2) / 270)), t, 0.05)
    const te = m.cargando ? Math.floor(m.tirador * 14) : 0; if (te > (this.te || 0)) this.ruido('tensa', 0.3 + te * 0.03, 0.8 + te * 0.05, 0, 392); this.te = te
    const espera = m.enMuelle && !m.enMuelle.auto && !m.multi; if (espera !== this.esperaba) { this.esperaba = espera; if (espera) red.filtro.frequency.setTargetAtTime(620, t, 0.25); else red.filtro.frequency.setTargetAtTime(18000, t, 0.15) }
    this.toca(m.fin || m.falta || (m.espera > 0 && m.espera < 9) ? this.sitio && !m.fin && !m.falta ? this.sitio : null : m.multi && !m.enMuelle ? 'multi' : m.malo ? 'malo' : piso ? 'feria' : 'triana', 0.3, m.feria > 0 ? 1.05 : 1)
  }
  reposa() { // en pausa: la bola deja de rodar y la música se queda de fondo
    if (this.calla) return; this.suelo?.g.gain.setTargetAtTime(0, red.A.currentTime, 0.03); red.filtro.frequency.setTargetAtTime(520, red.A.currentTime, 0.1); this.esperaba = null
  }
  toca(k, funde = 0.3, tono = 1) {
    const t = red.A.currentTime
    if (k === this.sitio) { if (this.pista && Math.abs(this.pista.tono - tono) > 0.01) { this.pista.tono = tono; this.pista.s.playbackRate.setTargetAtTime(tono, t, 0.3) } return }
    this.sitio = k; const v = this.pista; this.pista = null; if (v) { v.g.gain.setTargetAtTime(0, t, funde / 3); if (!k) v.s.playbackRate.setTargetAtTime(0.35, t, 0.3); try { v.s.stop(t + funde * 2.2 + (k ? 0 : 0.6)) } catch { /* ya parada */ } } if (!k) return
    musicaDe(k).then((b) => {
      if (!b || this.sitio !== k || this.pista || !this.vivo) return
      const s = red.A.createBufferSource(), g = red.A.createGain(), L = MUSICA[k][1]; s.buffer = b; s.loop = true; s.loopStart = CABEZA; s.loopEnd = Math.min(b.duration, CABEZA + L); s.playbackRate.value = tono; g.gain.value = 0.0001; g.gain.setTargetAtTime(1, red.A.currentTime, 0.06); s.connect(g).connect(red.mus); s.start(0, CABEZA); this.pista = { s, g, tono }
    })
  }
  para() { this.vivo = false; window.removeEventListener('tp-sonido', this.oidor); if (!red) return; this.toca(null, 0.3); try { this.suelo?.s.stop() } catch { /* ya */ } red.filtro.frequency.setTargetAtTime(18000, red.A.currentTime, 0.1) }
}
// Para el final de la partida y los botones, con la mesa ya apagada
export function suelto(k, v = 0.6, tono = 1, en = 0) { if (isMuted() || !monta() || red.A.state !== 'running') return; botones(); const pon = (b, a, q) => { if (!b) return; const s = red.A.createBufferSource(), g = red.A.createGain(); s.buffer = b; s.playbackRate.value = tono; g.gain.value = v * q; s.connect(g).connect(a); s.start(red.A.currentTime + en) }; if (CLIPS[k] && !HORNEADO.has(k)) golpe(k).then((b) => pon(b, red.gol, 0.8)); else pon(muestra(k), red.fx, 1) }
