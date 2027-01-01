// «La venganza de ???», en 3D. Aquí vive lo común: el reloj, la cámara que tiembla, los letreros, quién habla y el paso de una parte a otra.
// Cada parte es un objeto { nombre, dur, esc, cam, update(dt, t), draw(g, t), down, move, up, fin } y se monta en su archivo.
import { WebGLRenderer } from 'three'
import { makeRng } from '../rng'
import { musica } from '../musica'
import { makeFaces } from '../caras'
import { drawBecario, rr } from '../cuartelArt'
import { creaSonido } from '../asalto/sonido'
import { bajaCaja, creaVoz } from '../marioVoz'
import { MAS } from './sonido'
import { DICE } from './guion'
import { LUZ } from './tinta'
import { NOMBRE, PANDA, pintaProfe, sueltaGente } from './gente'
import { entrada } from './entrada'
import { linterna } from './linterna'
import { duelo } from './duelo'
import { arteria } from './arteria'
import { gigante } from './gigante'
import { epilogo } from './epilogo'

export { cargaGente, genteLista } from './gente'
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), TAU = Math.PI * 2
const PARTES = [entrada, linterna, duelo, arteria, gigante, epilogo]
export const MENU = [0, 1, 2, 2.5, 3, 4, 4.5, 5] // el menú de los ensayos: parte y, con decimales, a mitad de ella (2,5 la cara · 4,5 el súper ataque)
const COLOR = { malo: '#ff2a3a', mini: '#ff2a3a', becario: '#3ecf7a', pina: '#ffd45a', profe: '#c9a06a' }
export const bajaVoces = () => bajaCaja('malo')
export const puede3d = () => { try { const c = document.createElement('canvas'), g = c.getContext('webgl2'); g?.getExtension('WEBGL_lose_context')?.loseContext(); return !!g } catch { return false } }

export function arranca({ gl, cv, seed, desde = 0, tope, onHud, onLetrero, onParte, onFin }) {
  const ctx = cv.getContext('2d'), dpr = Math.min(2, window.devicePixelRatio || 1), W = cv.clientWidth, H = cv.clientHeight, top = tope(), k = clamp(Math.min(W / 390, H / 700), 0.78, 1.35); cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr)
  let pr = Math.min(1.75, dpr); const R = new WebGLRenderer({ canvas: gl, antialias: true, alpha: false, powerPreference: 'high-performance' }); R.setPixelRatio(pr); R.setSize(W, H, false)
  const G = { score: 0, amigos: 0, ahuyentado: 0, sustos: 0, capuchas: 0, esquivas: 0, callado: 0, aros: 0, golpes: 0, racha: 0, mejor: 0 }, J = { x: 0, z: 0, yaw: 0 }, son = creaSonido(J, MAS); son.prepara()
  let pan = null; const voz = creaVoz({ salida: () => son.voz, ojo: (si) => { son.baja(si); musica.volume(si ? 0.5 * vm : vm) } }), vozP = creaVoz({ salida: () => { const A = son.ctx; if (!A) return null; if (!pan && A.createStereoPanner) { pan = A.createStereoPanner(); pan.connect(son.voz) } return pan || son.voz } })
  let now = 0, real = 0, tiembla = 0, floats = [], ph = null, idx = -1, t0 = 0, sub = null, vm = 1, lento = [1, 0], paro = 0, ojos = 1, ojoV = -1, rojo = 0, cola = [], muerto = false

  const K = {
    R, W, H, top, dpr, k, ctx, G, J, son, voz, seed, rng: (n) => makeRng(seed + n * 101), caras: makeFaces(dpr), LUZ, desde, fov: W / H < 0.75 ? 68 : 58, get now() { return now }, get real() { return real },
    musica(id, v = 1) { vm = v; if (id) musica.play(id, v); else musica.stop(0.8) },
    tiembla: (n) => { tiembla = Math.max(tiembla, n) }, flash: (v = 1) => { LUZ.uFlash.value = Math.max(LUZ.uFlash.value, v) }, lento: (f, s) => { lento = [f, real + s] }, paro: (s) => { paro = Math.max(paro, s) }, rojo: (v) => { rojo = Math.max(rojo, v) }, vibra: (p) => { try { navigator.vibrate?.(p) } catch {} },
    luego: (s, f) => cola.push({ t: now + s, f, ph }),
    float: (x, y, t, c = '#ffe066', s = 17) => floats.push({ x, y, t, c, s: s * k, at: real }),
    puntos(p, x, y, txt = '', c) { G.score += p; if (x != null) K.float(x, y, `+${p}${txt ? ' ' + txt : ''}`, c) },
    quita(p, x, y, txt = '') { G.score = Math.max(0, G.score - p); K.float(x, y, [p ? `−${p}` : '', txt].filter(Boolean).join(' '), '#ff8a96') },
    // quien habla: su voz y su cartel abajo. Si no hay sonido, queda el cartel
    di(id, { tarda = 0, x, r = 1, v = 1, solo, ...o } = {}) { const d = DICE[id]; if (!d) return 0; const [q, t] = d, T = 0.9 + t.length * 0.05, V = x == null ? voz : vozP; if (x != null && son.ctx && pan) pan.pan.value = clamp(x, -0.9, 0.9); if (!solo) sub = { q, t, at: real + tarda, d: T, arr: o.arriba }; V.di('ml.' + id, { v, r, tarda, ...o }).then((s) => { if (s && sub?.t === t) sub.d = Math.max(sub.d, s - tarda + 0.35) }); return T + tarda },
    dice(q, t, d = 0.9 + t.length * 0.05) { sub = { q, t, at: real, d } }, callaos() { voz.calla(0.1); vozP.calla(0.1); sub = null }, get hablando() { return sub && real < sub.at + sub.d ? sub.q : null }, get habla() { return sub && real >= sub.at && real < sub.at + sub.d - 0.3 ? 0.35 + 0.65 * Math.abs(Math.sin(real * 11) * Math.sin(real * 6.3)) : 0 },
    txt(s, x, y, z, c = '#fff', o = '#12061e', lw = 5, f = 'Lilita, system-ui') { ctx.font = `900 ${z}px ${f}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; if (lw) { ctx.lineJoin = 'round'; ctx.lineWidth = lw; ctx.strokeStyle = o; ctx.strokeText(s, x, y) } ctx.fillStyle = c; ctx.fillText(s, x, y) },
    cabe(s, z, w = W - 24) { ctx.font = `900 ${z}px Lilita, system-ui`; return Math.min(z, (z * w) / ctx.measureText(s).width) },
    rr, caja(x, y, w, h, r, c, b, lw = 2) { ctx.fillStyle = c; rr(ctx, x, y, w, h, r); ctx.fill(); if (b) { ctx.strokeStyle = b; ctx.lineWidth = lw; ctx.stroke() } },
    pildora(t, y, c = '#ffe066', z = 15) { z = K.cabe(t, z * k, W - 50); const w = ctx.measureText(t).width + 28 * k; K.caja(W / 2 - w / 2, y - 16 * k, w, 32 * k, 16 * k, 'rgba(18,8,34,.84)'); K.txt(t, W / 2, y + 1, z, c, '', 0) },
    cara(q, x, y, r, ring = COLOR[q] || '#ff9a4a', mood = 'happy') { retrato(q, x, y, r, ring, mood) },
    parpadea: (v) => { ojoV = v }, cierraOjos(f) { ojoV = 4.5; K.luego(0.28, () => { f?.(); ojoV = -3.2 }) }, get ojos() { return ojos }, set ojos(v) { ojos = v }, pasa: () => { if (ph) ph.done = true },
  }

  // ---------- quién habla: el retrato y su cartel ----------
  const RET = {}; function retrato(q, x, y, r, ring, mood) {
    if (q === 'todos') { const l = ['mabel', 'antonio', 'pablo']; l.forEach((w, i) => K.caras.face(ctx, w, x + (i - 1) * r * 0.62, y + (i % 2 ? r * 0.25 : -r * 0.25), r * 0.66, { mood: 'shout', ring, at: Math.round(22 * k) })); return }
    if (q === 'profe') { ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = '#2b4a6b'; ctx.fill(); ctx.clip(); ctx.translate(x, y + r * 2.72); ctx.scale(r * 0.0355, r * 0.0355); pintaProfe(ctx, K.habla > 0.6 ? 'habla' : 'serio'); ctx.restore(); ctx.strokeStyle = ring; ctx.lineWidth = 2.4 * k; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke(); return }
    if (q !== 'malo' && q !== 'mini' && q !== 'becario' && q !== 'cara') { if (q === 'pina') { const c = (RET.pina ||= (() => { const i = new Image(); i.src = pinaUri(); return i })()); ctx.fillStyle = '#5a2c8a'; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); if (c.complete && c.naturalWidth) ctx.drawImage(c, x - r * 0.72, y - r * 0.95, r * 1.44, (r * 1.44 * c.naturalHeight) / c.naturalWidth) } else K.caras.face(ctx, q === 'defensa' ? 'antonio' : q, x, y, r, { mood, ring, at: Math.round(22 * k) }); return }
    ctx.fillStyle = q === 'becario' ? '#123a2a' : '#08030c'; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill()
    if (q === 'becario') { ctx.save(); ctx.beginPath(); ctx.arc(x, y, r - 1, 0, TAU); ctx.clip(); drawBecario(ctx, x, y + r * 1.55, r * 0.033, real, 'risa'); ctx.restore() } else { const h = 0.75 + 0.25 * Math.sin(real * 9) * (K.habla > 0 ? 1 : 0); for (const d of [-1, 1]) { ctx.save(); ctx.translate(x + d * r * 0.34, y - r * 0.02); ctx.rotate(d * -0.3); ctx.fillStyle = '#ff2a1e'; ctx.beginPath(); ctx.ellipse(0, 0, r * 0.27, r * 0.11 * h, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#ffd9a0'; ctx.beginPath(); ctx.ellipse(0, 0, r * 0.14, r * 0.05 * h, 0, 0, TAU); ctx.fill(); ctx.restore() } }
    ctx.strokeStyle = ring; ctx.lineWidth = 2.4 * k; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke()
  }
  function cartel() {
    if (!sub) return; const a = real - sub.at; if (a < 0) return; if (a > sub.d) { sub = null; return }
    const z = 15.5 * k, r = 21 * k, w = Math.min(W - 20, 430), x = (W - w) / 2, q = sub.q, c = COLOR[q] || '#ff9a4a', nom = q === 'mini' || (q === 'malo' && K.sabe) ? 'Embolioman' : q === 'todos' ? 'Todos' : q === 'defensa' ? 'Las defensas' : NOMBRE[q] || q; ctx.font = `700 ${z}px system-ui, sans-serif`; if (!sub.l) { sub.l = ['']; for (const p of sub.t.split(' ')) { const u = sub.l.at(-1), n = u ? u + ' ' + p : p; if (ctx.measureText(n).width > w - r * 2 - 34 * k && u) sub.l.push(p); else sub.l[sub.l.length - 1] = n } }
    const h = Math.max(r * 2 + 12 * k, sub.l.length * z * 1.25 + 20 * k), y = sub.arr ? top + 58 * k : H - h - (ph?.bajo ?? 12) * k, op = clamp(Math.min(a * 9, (sub.d - a) * 6), 0, 1); ctx.save(); ctx.globalAlpha = op; ctx.translate(0, (1 - op) * 8)
    K.caja(x, y, w, h, 13 * k, 'rgba(10,8,24,.86)', c, 2); retrato(q, x + 10 * k + r, y + h / 2, r, c, 'shout'); ctx.font = `900 ${12 * k}px Lilita, system-ui`; const nw = ctx.measureText(nom).width + 16 * k; K.caja(x + r * 2 + 18 * k, y - 10 * k, nw, 19 * k, 7 * k, c); ctx.fillStyle = '#12061e'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(nom, x + r * 2 + 18 * k + nw / 2, y)
    let n = Math.floor(a * 42); ctx.font = `700 ${z}px system-ui, sans-serif`; ctx.textAlign = 'left'; ctx.fillStyle = '#fff'; sub.l.forEach((l, i) => { const s = l.slice(0, Math.max(0, n)); n -= l.length; ctx.fillText(s, x + r * 2 + 20 * k, y + h / 2 + (i - (sub.l.length - 1) / 2) * z * 1.25 + 2 * k) }); ctx.restore()
  }

  // ---------- de una parte a otra ----------
  const ini = MENU[desde] ?? 0, l0 = Math.floor(ini); K.media = ini % 1 > 0
  function pasa() {
    const prev = ph; ph = null; try { prev?.fin?.() } catch (e) { console.warn(e) } if (prev) limpia(prev.esc); son.bucle('viento', 0); son.bucle('acecha', 0); voz.calla(0.12); vozP.calla(0.12); idx++; cola = []; floats = []; sub = null; LUZ.uFlash.value = 0; lento = [1, 0]; const n = l0 + idx; if (n >= PARTES.length) return acaba()
    try { ph = PARTES[n](K); ph.n = n; t0 = now; ph.cam.updateProjectionMatrix(); ph.empieza?.(); R.compile(ph.esc, ph.cam) } catch (e) { console.warn('parte', n, e); ph = null; return pasa() } K.media = false; onParte?.(MENU.indexOf(n)); ojos = 1; ojoV = -2.4; if (ph.nombre) onLetrero({ ...ph.nombre, i: n })
  }
  K.letrero = (o) => onLetrero(o ? { ...o, i: Math.random() } : null)
  const limpia = (e) => { e?.traverse((o) => { o.geometry?.dispose(); for (const m of [o.material].flat()) if (m) { m.map?.dispose?.(); m.uniforms?.map?.value?.dispose?.(); m.dispose() } o.dispose?.() }) }
  let acabado = false; function acaba() { if (acabado) return; acabado = true; ph = null; musica.stop(0.8); onFin(G) }

  // ---------- dedos ----------
  const pos = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] }, T = () => now - t0
  const down = (e) => { e.preventDefault(); if (!ph) return; try { cv.setPointerCapture(e.pointerId) } catch {} if (ph.salta?.()) { if (T() > 0.8) ph.alSaltar(); return } ph.down?.(...pos(e), e.pointerId, T(), e) }, move = (e) => { if (ph) ph.move?.(...pos(e), e.pointerId, T()) }, up = (e) => { if (ph) ph.up?.(...pos(e), e.pointerId, T()) }, tecla = (e) => { if (ph && !e.repeat && ph.tecla?.(e.code, e.type === 'keydown', T())) e.preventDefault() }
  const OY = [['pointerdown', down], ['pointermove', move], ['pointerup', up], ['pointercancel', up]]; for (const [a, f] of OY) cv.addEventListener(a, f); window.addEventListener('keydown', tecla); window.addEventListener('keyup', tecla)

  // ---------- el reloj ----------
  let ant = performance.now(), raf, ult = '', lentos = 0, nl = 0
  function paso(dtr) {
    real += dtr; if (paro > 0) { paro -= dtr; dtr = 0.0001 } const dt = dtr * (real < lento[1] ? lento[0] : 1); now += dt; LUZ.uT.value = now; LUZ.uFlash.value *= Math.exp(-dtr * 7); tiembla *= Math.exp(-dtr * 5); rojo *= Math.exp(-dtr * 3.2); ojos = clamp(ojos + ojoV * dtr, 0, 1)
    if (ph) { const q = cola.filter((c) => c.ph === ph && c.t <= now); cola = cola.filter((c) => !q.includes(c)); for (const c of q) c.f(); try { ph.update(dt, T()) } catch (e) { console.warn(e); ph.err = (ph.err || 0) + 1; if (ph.err > 30) ph.done = true } if (ph?.done && ojos > 0.98) pasa(); else if (ph?.done && ojoV < 3) ojoV = 4 }
  }
  function pinta(dtr) {
    if (!ph) { ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H); return } const c = ph.cam, x = c.position.x, y = c.position.y, rz = c.rotation.z, s = tiembla * 0.045 * (ph.escala || 1); if (tiembla > 0.02) { c.position.x += (Math.random() - 0.5) * s; c.position.y += (Math.random() - 0.5) * s; c.rotation.z += (Math.random() - 0.5) * tiembla * 0.012 }
    if (ph.render) ph.render(R, c); else R.render(ph.esc, c); c.position.x = x; c.position.y = y; c.rotation.z = rz
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H); if (rojo > 0.02) { const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.25, W / 2, H / 2, H * 0.72); g.addColorStop(0, 'rgba(160,0,20,0)'); g.addColorStop(1, `rgba(190,0,24,${Math.min(0.85, rojo)})`); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H) }
    try { ph.draw?.(ctx, T(), dtr) } catch (e) { console.warn(e) }
    const v = ctx.createLinearGradient(0, 0, 0, top + 16); v.addColorStop(0, 'rgba(8,4,20,.6)'); v.addColorStop(1, 'rgba(8,4,20,0)'); ctx.fillStyle = v; ctx.fillRect(0, 0, W, top + 16)
    floats = floats.filter((f) => real - f.at < 1.1); for (const f of floats) { const a = real - f.at, z = a < 0.12 ? 0.6 + a * 4 : 1.08; ctx.font = `900 ${f.s}px Lilita, system-ui`; const w = ctx.measureText(f.t).width / 2 + 6; ctx.globalAlpha = a > 0.8 ? (1.1 - a) / 0.3 : 1; K.txt(f.t, clamp(f.x, w, W - w), clamp(f.y, top + 36, H - 12) - a * 28, f.s * z, f.c, '#12061e', 5) } ctx.globalAlpha = 1
    cartel(); if (ojos > 0.001) { const q = ojos * ojos * (3 - 2 * ojos), h = H * 0.5 * q, b = H * 0.16 * Math.sin(Math.min(1, ojos) * Math.PI); ctx.fillStyle = '#050208'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(W, 0); ctx.lineTo(W, h - b); ctx.quadraticCurveTo(W / 2, h + b, 0, h - b); ctx.fill(); ctx.beginPath(); ctx.moveTo(0, H); ctx.lineTo(W, H); ctx.lineTo(W, H - h + b); ctx.quadraticCurveTo(W / 2, H - h - b, 0, H - h + b); ctx.fill() }
    const h = { left: ph.left?.() != null ? Math.max(0, ph.left()) : null, total: ph.dur, score: Math.round(G.score), n: ph.n, salta: !!ph.salta?.() && T() > 0.8 }, id = [h.left && Math.ceil(h.left * 2), h.score, h.n, h.salta].join(); if (id !== ult) { ult = id; onHud(h) }
  }
  const loop = () => { if (muerto) return; const n = performance.now(), dtr = Math.min(0.05, (n - ant) / 1000); ant = n; if (!document.hidden) { paso(dtr); pinta(dtr); if (dtr < 0.049) { lentos += dtr; if (++nl >= 70) { if (lentos / nl > 0.0235 && pr > 0.9) { pr = Math.max(0.9, pr - 0.25); R.setPixelRatio(pr); R.setSize(W, H, false) } lentos = nl = 0 } } } raf = requestAnimationFrame(loop) }
  const perdido = (e) => e.preventDefault(); gl.addEventListener('webglcontextlost', perdido)
  const prueba = new URLSearchParams(location.search).has('bot'); if (prueba) window.__ml = { K, G, get ph() { return ph }, get t() { return T() }, paso(s, d = 1 / 30) { for (let i = 0; i < s / d; i++) paso(d) }, pinta: () => pinta(0.016), para: () => { cancelAnimationFrame(raf) }, sigue: () => { ant = performance.now(); raf = requestAnimationFrame(loop) } } // solo para las pruebas automáticas
  K.caras.preload(PANDA, ['shout', 'happy']); pasa(); raf = requestAnimationFrame(loop)
  return { fin() { muerto = true; cancelAnimationFrame(raf); try { ph?.fin?.() } catch {} if (ph) limpia(ph.esc); voz.fin(); vozP.fin(); son.fin(); for (const [a, f] of OY) cv.removeEventListener(a, f); window.removeEventListener('keydown', tecla); window.removeEventListener('keyup', tecla); gl.removeEventListener('webglcontextlost', perdido); sueltaGente(); R.dispose(); delete window.__ml } }
}
import { pinaSVG } from '../jefeArt'
const pinaUri = () => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(pinaSVG('normal'))
