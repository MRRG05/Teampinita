// El sonido del Piñaball: los ruidos de la mesa (ruidos.js), la voz de Don Piña y el público, y la música de cada sitio. Respeta los botones de sonido y de música de la app.
import { isMusicOff, isMuted, rawCtx } from '../games/sfx'
import { BOLAS, W as ANCHO } from './mesa.js'
import mFeria from './musica/feria.mp3'
import mMalo from './musica/malo.mp3'
import mMulti from './musica/multi.mp3'
import mTriana from './musica/triana.mp3'
import paquete from './voz.mp3'
import { NOMBRES, SR, hornea, rueda, sala } from './ruidos.js'
import { CLIPS } from './voces.js' // dónde empieza y acaba cada frase dentro de voz.mp3

const MUSICA = { triana: [mTriana, 34.2857], feria: [mFeria, 26.9159], multi: [mMulti, 27.8261], malo: [mMalo, 15.2381] }, CABEZA = 0.2 // cada bucle trae un poco de la vuelta anterior, para que case
const vib = (p) => { try { navigator.vibrate?.(p) } catch { /* no vibra */ } }, de = (l) => l[Math.floor(Math.random() * l.length)], az = (a, b) => a + Math.random() * (b - a)
const baja = async (u) => {
  if (!u.startsWith('data:')) { const r = await fetch(u); if (!r.ok) throw new Error(r.status); return r.arrayBuffer() }
  const s = atob(u.slice(u.indexOf(',') + 1)), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b.buffer
}
const abre = (A, b) => new Promise((si, no) => { const p = A.decodeAudioData(b, si, no); p?.catch?.(no) })

// ——— la mesa de mezclas: se monta una vez y se queda ———
let red = null, voces = null, musicas = {}, hablas = {}
const horno = {}, HORNEADO = new Set(NOMBRES)
function monta() {
  const A = rawCtx(); if (!A) return null
  if (red?.A === A) return red
  try { return arma(A) } catch (e) { console.warn('Piñaball, sonido:', e?.message); return null }
}
function arma(A) {
  const g = (v) => { const x = A.createGain(); x.gain.value = v; return x }, r = { A, todo: g(1), fx: g(0.5), voz: g(1.15), mus: g(0), baja: g(1), eco: g(0.2), filtro: A.createBiquadFilter() }
  const c = A.createDynamicsCompressor(); c.threshold.value = -15; c.knee.value = 12; c.ratio.value = 5; c.attack.value = 0.003; c.release.value = 0.18
  const s = A.createConvolver(), i = sala(true, A.sampleRate), b = A.createBuffer(2, i.length, A.sampleRate); b.copyToChannel(i, 0); b.copyToChannel(sala(false, A.sampleRate), 1); s.buffer = b
  r.filtro.type = 'lowpass'; r.filtro.frequency.value = 18000; r.filtro.Q.value = 0.9
  r.fx.connect(c); r.fx.connect(r.eco).connect(s).connect(c); r.voz.connect(c); const poco = g(0.09); r.voz.connect(poco).connect(s); r.mus.connect(r.filtro).connect(r.baja).connect(c); c.connect(r.todo).connect(A.destination)
  return (red = r)
}
function botones() { if (!red) return; const t = red.A.currentTime; red.todo.gain.setTargetAtTime(isMuted() ? 0 : 1, t, 0.02); red.mus.gain.setTargetAtTime(isMusicOff() ? 0 : 0.34, t, 0.05) }
const muestra = (k) => { if (!horno[k]) { const d = k === 'rueda' ? rueda() : hornea(k); horno[k] = red.A.createBuffer(1, d.length, SR); horno[k].copyToChannel(d, 0) } return horno[k] }
// Lo que pesa: se baja al abrir el Piñaball, sin prisa. Si no llega, se juega sin voz ni música
export function prepara() {
  voces ??= baja(paquete).catch(() => { voces = null; return null })
  for (const k of ['triana', 'feria', 'multi', 'malo']) musicas[k] ??= { bytes: baja(MUSICA[k][0]).catch(() => { delete musicas[k]; return null }) }
}
export function libera() { // al salir del Piñaball se suelta la memoria de la música
  for (const k in musicas) { musicas[k].buf = null } hablas = {}
}
async function musicaDe(k) { const m = musicas[k] || (prepara(), musicas[k]); if (!m) return null; m.buf ??= m.bytes.then((b) => b && abre(red.A, b.slice(0))).catch(() => null); return m.buf }
async function frase(k) { const c = CLIPS[k]; if (!c || !voces) return null; hablas[k] ??= voces.then((b) => b && abre(red.A, b.slice(c[0], c[0] + c[1]))).catch(() => null); return hablas[k] }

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
  adelanta: () => [['premio', 0.6, 1.122], ['palmas', 0.5, 1, 0.2]], record: () => [['_mision', 0.9, 1.06]], lider: () => [['_gordo', 0.9, 1], ['_ole', 0.8, 1, 0.4]], cobra: () => [['monedas', 0.7, 1], ['premio', 0.4, 1]], tic: (d) => [['tic', 0.4, 1 + (d.u || 0) * 0.8]], recuento: () => [['rasgueo', 0.6, 1]],
  fin: () => [['_fin', 1, 1, 0.1]], barco: () => [['sirena', 0.5, 1], ['rio', 0.4, 1.2]], barcotoca: () => [['daño', 0.6, 1.5], ['rio', 0.6, 1.3, 0.04]], barcofin: () => [['daño', 0.9, 1], ['rio', 1, 0.8, 0.1], ['_gordo', 0.9, 1, 0.1], ['_bien', 0.7, 1, 0.5]], mueve: () => [['tic', 0.3, 0.7]],
}
const VIBRA = { tope: 12, goma: 10, coche: 12, letra: 14, malo: [60, 40, 60], daño: [60, 30, 40], vencido: [80, 40, 80], multi: [30, 30, 30], amigo: 25, foto: [40, 40, 80], gordo: [60, 30, 90], premio: [20, 20, 40], campana: [30, 30, 60], rebujito: [30, 30, 30, 30, 60], petardo: 50, mision: [20, 30, 40], pierde: [50, 40, 90], empujon: 40, empuja: 35, falta: [200, 60, 200], carbon: [40, 20, 40], coge: 10, barcotoca: 25, barcofin: [60, 30, 90] }
const SEGUIDO = { pared: 60, molino: 32, palazo: 40, tope: 25 }

// ——— lo que dice Don Piña: [importancia, cada cuántos segundos como mucho, frases] ———
const alt = (k, ...l) => (d, m, s) => (s.veces(k) > 1 ? l[l.length - 1] : l.slice(0, -1).flat())
const VOZ = {
  bola: [2, 0, (d, m) => (d.n >= BOLAS && !m.extra ? ['ultima1', 'ultima2'] : ['bola1', 'bola2', 'bola3'])], flojo: [1, 7, ['flojo']], punteria: [3, 0, ['punteria']],
  petardo: [1, 9, alt('petardo', ['petardo1', 'petardo2'], ['petardo3', 'petardo2'])], feria: [5, 0, ['feria']], noria: [1, 11, alt('noria', ['noria1', 'noria2'], ['noria3', 'noria1'])], torre: [1, 9, alt('torre', ['torre1', 'torre2'], ['torre3', 'torre1'])],
  caseta: [2, 4, (d) => [d.van > 1 ? 'caseta2' : 'caseta1']], rebujito: [5, 0, ['rebujito']], campana: [3, 0, ['campana']], martillo: [1, 10, (d) => (d.k > 3 ? ['martillo'] : [])],
  tragaperras: [3, 0, ['traga1', 'traga1', 'traga2']], premio: [4, 0, (d) => ({ doble: ['doble'], salva: ['salva'], multi: [], amigo: [], video: [] })[d.k] || ['premio']], multi: [4, 3, ['multi']], gordo: [4, 2.5, alt('gordo', ['gordo1'], ['gordo2', 'gordo3', 'gordo1'])],
  malo: [5, 0, alt('malo', ['malo1'], ['malo2'])], daño: [3, 0, (d) => (d.quedan === 1 ? ['dano3'] : d.quedan === 2 ? ['dano2'] : ['dano1'])], vencido: [5, 0, ['vencido1', 'vencido2']], mision: [4, 0, ['mision1', 'mision2']], extra: [5, 0, ['extra']], todas: [6, 0, ['todas']],
  mult: [3, 0, (d) => [d.m > 2 ? 'triplex' : 'doblex']], orbita: [1, 8, ['vuelta']], combo: [1, 6, ['combo']], salvada: [3, 3, ['salvada1', 'salvada2']], pierde: [4, 0, (d) => (d.quedan ? ['pierde1', 'pierde2', 'pierde3', 'pierde4'] : [])],
  foto: [6, 0, ['foto']], amigo: [3, 0, (d, m, s) => [s.persona('foto', d.quien)]], adelanta: [4, 0, (d, m, s) => [s.persona('pasa', d.quien)]], record: [4, 0, ['record']], lider: [5, 0, ['lider']], cobra: [3, 0, ['cobra']], aviso: [5, 0, ['aviso']], falta: [6, 0, ['falta']],
  video: [5, 0, ['video']], videofin: [5, 0, (d) => [d.pleno ? 'videobien' : 'videofin']], fin: [6, 0, (d) => (d.bien ? ['fin2'] : ['fin1', 'fin3'])], barco: [3, 20, ['barco']], barcofin: [4, 0, ['barcofin']],
}
const RETRASA = { premio: 0.15, gordo: 0.25, foto: 0.9, vencido: 0.35, feria: 0.5, mision: 0.5, todas: 0.8, extra: 0.9, amigo: 0.2, multi: 0.2, malo: 0.5, daño: 0.15, campana: 0.35, punteria: 0.1, bola: 0.35, fin: 1.1, pierde: 0.25, falta: 0.5, petardo: 0.1, rebujito: 0.15, lider: 0.5 }
const liso = (s) => s.normalize('NFD').replace(/[^a-zA-Z]/g, '').toLowerCase()

export class Son {
  constructor(nombres) { this.nombres = nombres.map((n) => liso(n.split(' ')[0])); this.n = {}; this.dicho = {}; this.ult = {}; this.habla = null; this.suelo = null; this.suenan = 0; this.sitio = null; this.vivo = true; this.oidor = botones; window.addEventListener('tp-sonido', botones); if (monta()) botones(); prepara(); for (const k of ['evento', 'marcha', 'reposa', 'para']) { const f = this[k].bind(this); this[k] = (...a) => { try { f(...a) } catch (e) { if (!this.roto) console.warn('Piñaball, sonido:', e); this.roto = true } } } this.tuesta() } // que un fallo del sonido no pare la partida
  // los ruidos se hacen de dos en dos entre imagen e imagen, para que no se note
  tuesta() { const l = ['pala', 'suelta', 'palazo', 'pared', 'lanza', 'tope', 'goma', 'rueda', ...new Set(Object.values(RUIDO).flatMap((f) => { try { return f({ k: 1, i: 0, n: 1, f: 1 }).map((x) => x[0]) } catch { return [] } }))]; const s = () => { if (!this.vivo || !red) return; for (let i = 0; i < 2 && l.length; i++) { const k = l.shift(); if (k[0] !== '_') muestra(k) } if (l.length) setTimeout(s, 12) }; s(); for (const k of ['_ole', '_bien', '_gordo', '_mision', '_pierde', 'bola1', 'bola2', 'bola3', 'multi']) if (monta()) frase(k); if (monta()) { musicaDe('feria'); musicaDe('triana') } }
  veces(k) { return this.n[k] || 0 }
  persona(q, i) { const n = this.nombres[i] || '', l = Object.keys(CLIPS).filter((k) => k.startsWith(`${q}-`)); return l.find((k) => k === `${q}-${n}`) || l.find((k) => k.slice(q.length + 1, q.length + 5) === n.slice(0, 4)) }
  get calla() { return isMuted() || document.hidden || !monta() || red.A.state !== 'running' }

  ruido(k, v = 1, tono = 1, en = 0, x = null) {
    if (this.calla || this.suenan > 26) return
    if (k[0] === '_') { const coro = k === '_ole' || k === '_bien'; frase(k).then((b) => b && this.vivo && this.echa(b, v * (coro ? 0.42 : 0.62), tono, en, null, red.voz)); if (v > 0.7 && !coro) this.agacha(0.35, en + CLIPS[k][2] * 0.8); return }
    this.echa(muestra(k), v, tono, en, x, red.fx)
  }
  echa(buf, v, tono, en, x, a, fin) {
    const { A } = red, s = A.createBufferSource(), g = A.createGain(); s.buffer = buf; s.playbackRate.value = tono; g.gain.value = v; let n = s.connect(g)
    if (x != null && A.createStereoPanner) { const p = A.createStereoPanner(); p.pan.value = Math.max(-0.7, Math.min(0.7, (x - ANCHO / 2) / 270)); n = n.connect(p) } n.connect(a)
    this.suenan++; s.onended = () => { this.suenan--; fin?.() }; s.start(A.currentTime + en); return { s, g }
  }
  agacha(a, dura) { // la música se aparta mientras habla alguien
    const t = red.A.currentTime, g = red.baja.gain; this.hasta = Math.max(this.hasta || 0, t + dura); g.cancelScheduledValues(t); g.setTargetAtTime(a, t, 0.05); g.setTargetAtTime(1, this.hasta, 0.25)
  }
  di(l, pri, en = 0) { // una frase cada vez: si llega algo más importante, le quita la palabra
    l = (l || []).filter((k) => CLIPS[k]); if (!l.length || this.calla) return
    const t = red.A.currentTime, h = this.habla; if (h && t < h.fin - 0.12 && pri <= h.pri) { if (pri >= 3) this.luego = { l, pri, hasta: t + 1.9 }; return }
    const otra = l.filter((k) => k !== this.ultima), k = de(otra.length ? otra : l), yo = (this.habla = { pri, fin: t + en + CLIPS[k][2] }); this.ultima = k; if (h?.g) { h.g.gain.setTargetAtTime(0, t, 0.02); try { h.s.stop(t + 0.12) } catch { /* ya había acabado */ } }
    frase(k).then((b) => { if (!b || this.habla !== yo || !this.vivo) return; Object.assign(yo, this.echa(b, 1, 1, Math.max(0, t + en - red.A.currentTime), null, red.voz)); this.agacha(0.3, Math.max(0, t + en - red.A.currentTime) + CLIPS[k][2]) })
  }

  evento(q, d = {}, m) {
    const ya = performance.now(); if (ya - (this.ult[q] || 0) < (SEGUIDO[q] || 18)) return; this.ult[q] = ya; this.n[q] = (this.n[q] || 0) + 1
    if (!isMuted() && VIBRA[q]) vib(VIBRA[q])
    if (this.calla) return
    for (const [k, v, t, en] of RUIDO[q]?.(d) || []) this.ruido(k, v, t, en || 0, d.x ?? null)
    const z = VOZ[q]; if (z && ya - (this.dicho[q] ?? -1e9) >= z[1] * 1000) { const l = typeof z[2] === 'function' ? z[2](d, m, this) : z[2]; if (l?.length) { this.dicho[q] = ya; this.di(l, z[0], RETRASA[q] || 0) } }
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
    if (this.luego && (!this.habla || t > this.habla.fin)) { const l = this.luego; this.luego = null; if (t < l.hasta) this.di(l.l, l.pri) }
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
export function suelto(k, v = 0.6, tono = 1, en = 0) { if (isMuted() || !monta() || red.A.state !== 'running') return; botones(); const pon = (b, a, q) => { if (!b) return; const s = red.A.createBufferSource(), g = red.A.createGain(); s.buffer = b; s.playbackRate.value = tono; g.gain.value = v * q; s.connect(g).connect(a); s.start(red.A.currentTime + en) }; if (CLIPS[k] && !HORNEADO.has(k)) frase(k).then((b) => pon(b, red.voz, 0.8)); else pon(muestra(k), red.fx, 1) }
