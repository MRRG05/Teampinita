import { useEffect, useMemo, useRef, useState } from 'react'
import { makeRng } from './rng'
import { Ready, HUD, Scene, Summary, Burst } from './common'
import { sfx, audioCtx, isMusicOff } from './sfx'
import { genteSrc, fotoSrc, parpadoSrc, bocaSrc, pegaSrc } from './porteroGente'
import { botaSrc, bolaNieveSrc, cafeSrc, calleSrc, ceniceroSrc, cerasSrc, clubSrc, cordonSrc, fachadaSrc, guirnaldaSrc, hologramaSrc, lacreSrc, papel, selloSrc, timbreSrc, tintaSrc } from './porteroEscena'
import { AUDIO_CORTO, AUDIO_LARGO, BAD, BIZUM_NO, BIZUM_SI, CHAINS, COLADOS, COSQUILLAS, DENTRO, DOS_MIL_26, EXCUSAS, FAKE_SIGNERS, FUERA, GOOD, GUESTS, IMPOSTOR_NO, JOBS, LENTO, LEO, MEMBERS, PABLO, PHASES, RULES, STICKERS, STRANGERS, TIMBRE, TOCAR_PABLO, VISITAS, VISITA_CHAT, VUELVE, miembro } from './porteroDatos'
import { NOCHE_DE_PAZ } from './sound'
import './portero.css'

// El portero del grupo: Pablo, el que gestiona las entradas y salidas del grupo de WhatsApp,
// ha echado a todo el mundo sin querer y te deja de guardia en la ventanilla.
// Revisa los papeles de cada uno y decide quién entra (y, al final, quién sale). Las normas cambian en cada turno.
// 3 turnos de 75/85/90 s (el reloj se para mientras se corrige y con el libro de normas abierto):
//  1) Todos fuera: solo vuelven los del grupo, con el carné en vigor, bien escrito y con su foto.
//  2) Visitas raras: la seña del carné debe cuadrar con el censo; los invitados traen invitación de un miembro
//     y las visitas (la vecina, una uva, Hacienda…), permiso con el sello de Pablo.
//  3) Limpieza: además, expedientes de miembros: fuera quien mande audios de más de 3 min, reenvíe cadenas
//     o no haya pagado el bizum de la cena.
// Se decide con dos sellos de verdad (APROBADO / DENEGADO) que golpean el papel.
// Acierto +100 (+10 por racha, máx. +100). Fallo −80. Si deniegas señalando el dato malo (tocándolo), +50.
// Quién es quién y qué dice, en porteroDatos.js; los dibujos, en porteroGente.js y porteroEscena.js.
const TIMES = [75, 85, 90]

// ---------- utilidades ----------
const DAY = 86400000
function today() {
  const p = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()).split('-').map(Number)
  return Date.UTC(p[0], p[1] - 1, p[2])
}
const fmt = (t) => { const d = new Date(t); return `${String(d.getUTCDate()).padStart(2, '0')}/${String(d.getUTCMonth() + 1).padStart(2, '0')}/${d.getUTCFullYear()}` }
const dur = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
const phone = (r) => `6${r.int(0, 9)}${r.int(0, 9)} ${r.int(10, 99)} ${r.int(10, 99)} ${r.int(10, 99)}`
function phoneOff(r, p) {
  const d = p.split('')
  const idx = [...d.keys()].filter(i => i > 3 && d[i] !== ' ')
  for (const i of r.shuffle(idx).slice(0, 2)) d[i] = String((+d[i] + r.int(1, 8)) % 10)
  return d.join('')
}
const alAzar = (a) => a[(Math.random() * a.length) | 0]
// Impostor: mismo nombre y misma ropa, pero otra cara (cambia el pelo y, además, el peinado, las gafas o la barba)
const HAIRS = ['#f2d16b', '#c0392b', '#17120f', '#e8e4dc', '#ff8ac0', '#4aa3df']
function disguise(r, look) {
  const L = { ...look, miguel: undefined, delante: undefined, extra: undefined }
  L.hair = r.pick(HAIRS.filter(h => h !== look.hair && (h !== '#17120f' || look.fem === 1 && ['#c99a5b', '#a8743a'].includes(look.hair)))) // el negro se parece demasiado al castaño oscuro
  L.corte = r.pick((look.fem ? ['bob', 'rizos', 'pixie', 'trenzas', 'coletas', 'afro'] : ['mullet', 'cresta', 'afro', 'melena', 'calvo', 'llamas']).filter(x => x !== look.corte))
  if (r.next() < 0.5) L.comp = undefined
  if (look.fem) { if (r.next() < 0.45) L.gafas = r.pick(['redondas', 'azules', 'corazon']) } else { L.barba = look.barba || look.miguel ? undefined : r.pick(['bigote', 'vikinga', 'candado']); L.barbaC = L.hair }
  return L
}

// ---------- los casos ----------
function carne(r, p, t0, extra = {}) {
  return { name: p.name, look: p.look, job: p.job, tel: phone(r), exp: p.exp ?? t0 + r.int(20, 900) * DAY, ...extra }
}
function leoCase() {
  return { kind: 'in', tag: 'leo', person: LEO, face: LEO.look, hi: '¡Gugu, gaga! 👶💙', docs: { birth: { name: 'Leo', parents: 'Mario y Paula', weight: '3,2 kg', when: '¡Recién llegado!' } }, bad: [], why: '' }
}
function memberCase(r, m, t0, flaws) {
  const c = { kind: 'in', tag: 'member', person: m, face: m.look, hi: r.pick(m.hi), docs: { carne: carne(r, m, t0) }, bad: [], why: '' }
  if (r.next() < 0.1) c.docs.carne.exp = t0 // caduca hoy: vale
  const f = flaws && r.pick(flaws)
  if (f === 'name') { c.docs.carne.name = r.pick(m.typo); c.bad = ['c.name']; c.why = `En el carné pone «${c.docs.carne.name}», no ${m.name}.` }
  if (f === 'exp') { c.docs.carne.exp = t0 - r.int(1, 300) * DAY; c.bad = ['c.exp']; c.why = `El carné caducó el ${fmt(c.docs.carne.exp)}.` }
  if (f === 'photo') { c.face = disguise(r, m.look); c.impostor = true; c.bad = ['c.photo']; c.why = `¡Era un impostor! No se parece a la foto de ${m.name}.` }
  if (f === 'job') { const j = r.next() < 0.6 ? r.pick(JOBS.filter(x => x !== m.job)) : r.pick(['Pirómano', 'Influencer', 'Tarotista', 'Domador de renos', 'Youtuber', 'Croqueta']); c.docs.carne.job = j; c.bad = ['c.job']; c.why = `${m.name} no es «${j}»: es ${m.job.toLowerCase()}.` }
  return c
}
function strangerCase(r, s, t0, withInv) {
  const c = { kind: 'in', tag: 'stranger', person: s, face: s.look, hi: s.hi, docs: { carne: carne(r, s, t0) }, bad: ['c.name'], why: `${s.name} no es del grupo.` }
  if (s.exp && s.exp < t0) { c.bad.push('c.exp'); c.why = `${s.name} no es del grupo. Y además caducó anoche a las doce.` }
  if (withInv) { // invitación falsa: firma alguien de fuera
    c.docs.inv = { to: s.name, from: r.pick(FAKE_SIGNERS), tel: c.docs.carne.tel, exp: t0 + r.int(2, 40) * DAY }
    c.bad = ['i.from', 'c.name']; c.why = `La invitación la firma «${c.docs.inv.from}», que no es del grupo.`
  }
  return c
}
function guestCase(r, g, t0, flawP) {
  const c = { kind: 'in', tag: 'guest', person: g, face: g.look, hi: g.hi, docs: { carne: carne(r, g, t0) }, bad: [], why: '' }
  c.docs.inv = { to: g.name, from: g.by, tel: c.docs.carne.tel, exp: t0 + r.int(1, 40) * DAY }
  if (r.next() >= flawP) return c
  const f = r.pick(['from', 'from', 'to', 'exp', 'tel', 'cexp', 'none'])
  if (f === 'from') { const m = MEMBERS.find(x => x.name === g.by); c.docs.inv.from = r.next() < 0.5 && m ? r.pick(m.typo) : r.pick(FAKE_SIGNERS); c.bad = ['i.from']; c.why = `La firma «${c.docs.inv.from}» no es de nadie del grupo.` }
  if (f === 'to') { c.docs.inv.to = r.pick(GUESTS.filter(x => x.name !== g.name)).name; c.bad = ['i.to', 'c.name']; c.why = `La invitación es para ${c.docs.inv.to}, no para ${g.name}.` }
  if (f === 'exp') { c.docs.inv.exp = t0 - r.int(1, 30) * DAY; c.bad = ['i.exp']; c.why = `La invitación caducó el ${fmt(c.docs.inv.exp)}.` }
  if (f === 'tel') { c.docs.inv.tel = phoneOff(r, c.docs.carne.tel); c.bad = ['i.tel', 'c.tel']; c.why = 'El móvil de la invitación no es el del carné.' }
  if (f === 'cexp') { c.docs.carne.exp = t0 - r.int(1, 200) * DAY; c.bad = ['c.exp']; c.why = `El carné caducó el ${fmt(c.docs.carne.exp)}.` }
  if (f === 'none') { delete c.docs.inv; c.bad = ['none']; c.why = `${g.name} no trae invitación.` }
  return c
}
// Visitas raras: cada una falla a su manera (falla, en porteroDatos.js)
function visitaCase(r, e, t0, mal) {
  const c = { kind: 'in', tag: 'visita', person: e, face: e.look, hi: e.hi, docs: { carne: carne(r, e, t0), perm: { name: e.name, why: e.why, stamp: 'ok' } }, bad: [], why: '' }
  if (e.bribe) { c.docs.perm.stamp = null; c.bad = ['p.stamp']; c.bribe = e.bribe; c.why = 'El permiso no lleva el sello de Pablo… y encima intenta sobornarte.' }
  else if (mal) e.falla(c, r, t0)
  return c
}
function fileCase(r, m, flawP, otra) {
  const c = { kind: 'out', tag: 'member', person: m, face: m.look, hi: r.pick(EXCUSAS), docs: {}, bad: [], why: '' }
  const okAudio = r.next() < 0.45 || otra // si ya ha salido su mensaje, ahora es un audio
  const x = { name: m.name, look: m.look, msg: okAudio ? { type: 'audio', d: r.pick([r.int(5, 170), r.int(150, 180)]), t: r.pick(AUDIO_CORTO) } : { type: 'text', t: m.msg }, biz: true, conc: r.pick(BIZUM_SI) }
  c.docs.file = x
  if (r.next() < flawP) {
    const f = r.pick(['audio', 'audio', 'chain', 'biz'])
    if (f === 'audio') { x.msg = { type: 'audio', d: r.pick([r.int(181, 200), r.int(240, 760)]), t: r.pick(AUDIO_LARGO) }; c.bad = ['x.msg']; c.why = `Audio de ${dur(x.msg.d)}: más de 3 minutos.` }
    if (f === 'chain') { x.msg = { type: 'chain', t: r.pick(CHAINS) }; c.bad = ['x.msg']; c.why = 'Reenvía cadenas. Fuera.' }
    if (f === 'biz') { x.biz = false; x.conc = r.pick(BIZUM_NO); c.bad = ['x.biz']; c.why = 'No ha pagado el bizum de la cena.' }
  }
  c.mustGo = c.bad.length > 0
  return c
}
// El último que se quedó fuera vuelve en el turno 3 con unas gafas de broma
function normalCase(r, de, t0) {
  const nombre = de?.person?.name || 'Manolo', cara = de?.face && !de.face.tipo ? de.face : STRANGERS.find((s) => s.name === 'Manolo').look
  const p = { name: 'Paco Normal', job: 'Persona normal', yay: '¡Ja! Ha colado 🥸', bye: 'Pero si soy una persona normal… 🥸', spam: 'Hola. Soy yo, Paco. El normal 🥸', look: { ...cara, extra: 'groucho', gafas: undefined, miguel: cara.miguel } }
  const c = { kind: 'in', tag: 'stranger', person: p, face: p.look, hi: 'Buenas. Soy una persona normal y corriente 🥸', pablo: 'Este tiene pinta de ser normalísimo, ¿no? 🥸', docs: { carne: carne(r, p, t0, { ceras: true }) }, bad: ['c.name', 'c.photo'] }
  c.why = `Era ${nombre} con unas gafas de broma. Y «Paco Normal» no está en el censo.`
  return c
}

// Un mazo: reparte a todos una vez y, cuando se acaba, se vuelve a barajar. El último tercio en salir no vuelve enseguida.
function mazo(r, cartas) {
  let m = cartas, k = 0, vuelta = 0
  const q = Math.ceil(cartas.length / 3)
  return () => {
    if (k === m.length) {
      const a = r.shuffle(m.slice(0, -q))
      if (a[0] === m[0]) a.push(a.shift()) // ni empieza por el mismo
      m = [...a.slice(0, q), ...r.shuffle([...a.slice(q), ...m.slice(-q)])]; k = 0; vuelta++
    }
    return [m[k++], vuelta]
  }
}
const COLA = 90 // gente preparada por turno: más de la que da tiempo a atender, para que nadie vuelva con los mismos papeles

function buildPhase(seed, ph, t0) {
  const r = makeRng(seed * 7 + ph * 1013 + 5), r2 = makeRng(seed * 7 + ph * 1013 + 90001) // r2 solo baraja de nuevo: el principio de cada turno no cambia
  const out = [], mem = mazo(r2, r.shuffle(MEMBERS)), guests = mazo(r2, r.shuffle(GUESTS)), forasteros = r.shuffle(STRANGERS), strangers = mazo(r2, [...forasteros.slice(ph * 5), ...forasteros.slice(0, ph * 5)]), saludos = mazo(r2, r2.shuffle(VUELVE))
  const extrano = (inv) => strangerCase(r, strangers()[0], t0, inv)
  const deCasa = (flaws) => {
    const [m, vuelta] = mem(), c = memberCase(r, m, t0, r.next() < 0.45 ? flaws : null)
    if (vuelta) c.hi = saludos()[0] // ya había pasado por aquí
    return c
  }
  if (ph === 0) {
    for (let i = 0; i < COLA; i++) {
      if (i === 0) out.push(memberCase(r, mem()[0], t0, null))
      else if (i === 4) out.push(strangerCase(r, DOS_MIL_26, t0, false))
      else if (i > 2 && r.next() < 0.22) out.push(extrano(false))
      else out.push(deCasa(['name', 'exp', 'photo', 'photo']))
    }
    return out
  }
  // Las visitas tienen su sitio en la cola; entre medias, de todo
  const sitio = {}
  for (const e of VISITAS) if (e.turno === ph) sitio[e.sitio] = visitaCase(r, e, t0, r.next() < 0.5)
  if (ph === 1) sitio[2] = leoCase() // Leo llega a todo el mundo, el 3º del turno 2
  for (let i = 0; i < COLA; i++) {
    if (sitio[i]) { out.push(sitio[i]); continue }
    if (ph === 2 && (i < 11 ? i % 2 === 0 : r.next() < 0.5)) { const [m, vuelta] = mem(); out.push(fileCase(r, m, 0.5, vuelta > 0)); continue }
    const k = r.next()
    if (i === 0 || k < 0.42) out.push(deCasa(['name', 'exp', 'photo', 'job', 'job']))
    else if (k < 0.76) out.push(guestCase(r, guests()[0], t0, 0.5))
    else out.push(extrano(r.next() < 0.6))
  }
  return out
}

// ---------- sonidos propios ----------
// Golpe de sello: clac del mango, golpe seco y roce del papel
function stampSound() {
  const A = audioCtx(); if (!A) return
  try {
    const t = A.currentTime
    const o = A.createOscillator(), g = A.createGain()
    o.type = 'square'; o.frequency.setValueAtTime(1800, t); o.frequency.exponentialRampToValueAtTime(600, t + 0.02)
    g.gain.setValueAtTime(0.05, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.03)
    o.connect(g).connect(A.destination); o.start(t); o.stop(t + 0.04)
    const o2 = A.createOscillator(), g2 = A.createGain()
    o2.type = 'sine'; o2.frequency.setValueAtTime(150, t + 0.01); o2.frequency.exponentialRampToValueAtTime(45, t + 0.16)
    g2.gain.setValueAtTime(0.0001, t); g2.gain.exponentialRampToValueAtTime(0.55, t + 0.015); g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.2)
    o2.connect(g2).connect(A.destination); o2.start(t); o2.stop(t + 0.22)
    ruido(A, t + 0.01, 0.12, 1400, 0.5)
  } catch {}
  try { navigator.vibrate?.(40) } catch {}
}
function ruido(A, t, d, f, v) {
  const n = Math.floor(A.sampleRate * d), buf = A.createBuffer(1, n, A.sampleRate), x = buf.getChannelData(0)
  for (let i = 0; i < n; i++) x[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3)
  const s = A.createBufferSource(), q = A.createBiquadFilter(), g = A.createGain()
  s.buffer = buf; q.type = 'lowpass'; q.frequency.value = f; g.gain.value = v
  s.connect(q).connect(g).connect(A.destination); s.start(t)
}
function patada() { // la bota: silbido, golpe y muelle
  const A = audioCtx(); if (!A) return
  try {
    const t = A.currentTime + 0.12
    ruido(A, t, 0.2, 700, 0.8)
    const o = A.createOscillator(), g = A.createGain()
    o.type = 'triangle'; o.frequency.setValueAtTime(190, t + 0.05); o.frequency.exponentialRampToValueAtTime(1500, t + 0.6)
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.1, t + 0.07); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.62)
    o.connect(g).connect(A.destination); o.start(t); o.stop(t + 0.65)
  } catch {}
}
function ding() {
  const A = audioCtx(); if (!A) return
  try { [988, 1319].forEach((f, i) => note(A, f, A.currentTime + i * 0.09, 0.25, 'sine', 0.12)) } catch {}
}
// La voz de cada uno: sílabas sin palabras, con su tono
function voz(p, face, t) {
  const A = audioCtx(); if (!A) return
  try {
    const n = Math.min(11, Math.max(2, Math.round(t.replace(/[^\p{L}]/gu, '').length / 4))), s = [...p.name].reduce((a, c) => a + c.charCodeAt(0), 0)
    if (face.tipo === 'gato') { const o = A.createOscillator(), g = A.createGain(), a = A.currentTime + 0.1; o.type = 'sawtooth'; o.frequency.setValueAtTime(520, a); o.frequency.linearRampToValueAtTime(880, a + 0.16); o.frequency.linearRampToValueAtTime(430, a + 0.5); g.gain.setValueAtTime(0.0001, a); g.gain.linearRampToValueAtTime(0.035, a + 0.08); g.gain.linearRampToValueAtTime(0.0001, a + 0.52); o.connect(g).connect(A.destination); o.start(a); o.stop(a + 0.55); return }
    const base = face.tipo === 'bebe' ? 720 : (face.fem ? 370 : 185) + (s % 9) * (face.fem ? 14 : 8)
    for (let i = 0; i < n; i++) { const f = base * (1 + (((s * (i + 3)) % 7) - 3) * 0.06) * (i === n - 1 && /\?/.test(t) ? 1.25 : 1); note(A, f, A.currentTime + 0.12 + i * 0.085, 0.075, 'triangle', 0.045); note(A, f * 2.02, A.currentTime + 0.12 + i * 0.085, 0.05, 'sine', 0.018) }
  } catch {}
}

// Música de oficina navideña (WebAudio, melodía propia). Se acelera en los últimos 10 s de cada turno.
const midi = (m) => 440 * Math.pow(2, (m - 69) / 12)
const PROG = [[48, 52, 55], [45, 48, 52], [41, 45, 48], [43, 47, 50]]
const MEL = [72, 0, 76, 79, 0, 76, 74, 0, 72, 0, 69, 72, 0, 74, 76, 0, 77, 0, 76, 74, 0, 72, 69, 0, 71, 0, 74, 77, 76, 0, 74, 0]
function note(A, f, at, d, type, v) {
  const o = A.createOscillator(), g = A.createGain()
  o.type = type; o.frequency.setValueAtTime(f, at)
  g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(v, at + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, at + d)
  o.connect(g).connect(A.destination); o.start(at); o.stop(at + d + 0.03)
}
function useOfficeMusic(active, fastRef) {
  useEffect(() => {
    if (!active) return
    let step = 0, at = 0
    const id = setInterval(() => {
      const A = audioCtx(); if (!A || isMusicOff()) { at = 0; return }
      if (!at || at < A.currentTime) at = A.currentTime + 0.05
      while (at < A.currentTime + 0.2) {
        const fast = fastRef.current, dt = fast ? 0.13 : 0.19
        const ch = PROG[Math.floor(step / 8) % 4], s8 = step % 8
        try {
          if (s8 === 0 || s8 === 4) note(A, midi(ch[0] - 12), at, 0.3, 'triangle', 0.07)
          if (s8 === 2 || s8 === 6) ch.forEach((m) => note(A, midi(m + 12), at, 0.16, 'sine', 0.018))
          const m = MEL[step % MEL.length]
          if (m) note(A, midi(m), at, 0.22, 'square', fast ? 0.018 : 0.012)
          if (step % 2) note(A, 5200, at, 0.03, 'square', 0.006) // cascabel
        } catch {}
        at += dt; step++
      }
    }, 60)
    return () => clearInterval(id)
  }, [active])
}

// ---------- piezas ----------
const Foto = ({ look, mood = 'idle', w, className = '' }) => <img className={`gp-foto ${className}`} style={w ? { width: w } : undefined} alt="" draggable={false} src={fotoSrc(look, mood)} />
const sorpresa = (i) => (i % 3 === 1 ? 'oops' : 'happy') // la cara de los del cameo
const toca = (fn) => (e) => { e.preventDefault(); fn(e) }

// Quien está en la ventanilla. Los gestos van uno encima de otro y solo cambia cuál se ve: así no parpadea al cambiar.
function Persona({ look, gestos, gesto, habla }) {
  const ojos = parpadoSrc(look), boca = bocaSrc(look), quieto = gesto === gestos[0]
  return (
    <div className={`gp-per ${habla ? 'habla' : ''}`}>
      {gestos.map((g, i) => <img key={i} src={genteSrc(look, g)} alt="" draggable={false} style={{ opacity: g === gesto ? 1 : 0 }} />)}
      {quieto && ojos && gesto !== 'sly' && <img className="gp-parp" src={ojos} alt="" draggable={false} />}
      {quieto && habla && boca && <img className="gp-boca" src={boca} alt="" draggable={false} />}
    </div>
  )
}

function Field({ id, label, children, marks, onMark, wide, reveal = [] }) {
  return (
    <button className={`gp-f ${wide ? 'wide' : ''} ${marks.includes(id) ? 'on' : ''} ${reveal.includes(id) ? 'bad' : ''}`} onPointerDown={toca(() => onMark(id))}>
      <small>{label}</small><b>{children}</b>
    </button>
  )
}

const mrz = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9]+/g, '<')
function Docs({ c, marks, onMark, t0, reveal = [] }) {
  const rv = (id) => `${marks.includes(id) ? 'on' : ''}${reveal.includes(id) ? ' bad' : ''}`
  const f = { marks, onMark, reveal }
  const { carne: C, inv: I, perm: P, file: X, birth: B } = c.docs
  return (
    <div className="gp-docs">
      {C && <div className="gp-doc gp-carne" style={{ backgroundImage: papel.carne() }}>
        <div className="gp-dh"><span>🍍 TEAM PIÑITA · CARNÉ</span><i>Nº {String((C.tel.charCodeAt(4) * 37 + C.name.length * 101) % 9000 + 1000)}</i></div>
        <div className="gp-cbody">
          <button className={`gp-photo ${rv('c.photo')}`} onPointerDown={toca(() => onMark('c.photo'))}>
            {C.ceras ? <img className="gp-foto" src={cerasSrc()} alt="" draggable={false} /> : <><Foto look={C.look} /><img className="gp-holo" src={hologramaSrc()} alt="" draggable={false} /></>}
          </button>
          <div className="gp-grid">
            <Field id="c.name" label="NOMBRE" {...f}>{C.name}</Field>
            <Field id="c.job" label="SEÑA" {...f}>{C.job}</Field>
            <Field id="c.tel" label="MÓVIL" {...f}><span className="gp-tel">{C.tel}</span></Field>
            <Field id="c.exp" label="CADUCA" {...f}><span className={C.exp === t0 ? 'gp-today' : ''}>{fmt(C.exp)}</span></Field>
          </div>
        </div>
        <div className="gp-mrz" aria-hidden>{`IDPIN<<${mrz(C.name)}<<${'<'.repeat(30)}`}</div>
      </div>}
      {I && <div className="gp-doc gp-inv" style={{ backgroundImage: papel.inv() }}>
        <div className="gp-dh"><span>✉️ INVITACIÓN AL GRUPO</span></div>
        <div className="gp-grid">
          <Field id="i.to" label="PARA" {...f}>{I.to}</Field>
          <Field id="i.from" label="FIRMA" {...f}><span className="gp-sign">{I.from}</span></Field>
          <Field id="i.tel" label="MÓVIL" {...f}><span className="gp-tel">{I.tel}</span></Field>
          <Field id="i.exp" label="VÁLIDA HASTA" {...f}>{fmt(I.exp)}</Field>
        </div>
        <img className="gp-lacre" src={lacreSrc()} alt="" draggable={false} />
      </div>}
      {P && <div className="gp-doc gp-perm" style={{ backgroundImage: papel.perm() }}>
        <div className="gp-dh"><span>🏛️ MINISTERIO DE ASUNTOS PIÑITAS</span><i>Mod. 27-R</i></div>
        <div className="gp-cbody">
          <div className="gp-grid g1">
            <Field id="p.name" label="PERMISO DE ENTRADA PARA" {...f}>{P.name}</Field>
            <Field id="p.why" label="MOTIVO DE LA VISITA" {...f}>{P.why}</Field>
          </div>
          <button className={`gp-seal ${rv('p.stamp')}`} onPointerDown={toca(() => onMark('p.stamp'))}>
            {P.stamp ? <img src={selloSrc(P.stamp)} alt="" draggable={false} /> : <span>SIN SELLO</span>}
          </button>
        </div>
      </div>}
      {X && <div className="gp-doc gp-file">
        <div className="gp-tab">📁 EXPEDIENTE Nº {X.name.length * 13}</div>
        <div className="gp-fbody">
          <div className="gp-polar"><Foto look={X.look} mood="sly" /><b>{X.name}</b></div>
          <div className="gp-fcol">
            <Field id="x.msg" label="ÚLTIMO MENSAJE" {...f} wide>
              {X.msg.type === 'audio' && <span className="gp-bub audio"><span className="gp-aud"><i className="gp-play" /><i className="gp-wave" /><u>{dur(X.msg.d)}</u></span><em>{X.msg.t}</em></span>}
              {X.msg.type === 'text' && <span className="gp-bub">{X.msg.t}</span>}
              {X.msg.type === 'chain' && <span className="gp-bub chain"><em>↪︎↪︎ Reenviado muchas veces</em>{X.msg.t}</span>}
            </Field>
            <Field id="x.biz" label="BIZUM DE LA CENA (26/12)" {...f} wide>{X.biz ? '✅ Pagado' : '⏳ Pendiente'} <span className="gp-conc">{X.conc}</span></Field>
          </div>
        </div>
      </div>}
      {B && <div className="gp-doc gp-birth">
        <div className="gp-dh"><span>👶 PARTIDA DE NACIMIENTO</span><i>VIP 💙</i></div>
        <div className="gp-cbody">
          <div className="gp-photo"><Foto look={c.face} mood="happy" /></div>
          <div className="gp-grid">
            <div className="gp-f"><small>NOMBRE</small><b>{B.name}</b></div>
            <div className="gp-f"><small>PESO</small><b>{B.weight}</b></div>
            <div className="gp-f"><small>PAPÁS</small><b className="gp-papas"><Foto look={miembro('mario').look} mood="happy" w={26} /><Foto look={miembro('paula').look} mood="happy" w={26} /> {B.parents}</b></div>
            <div className="gp-f"><small>LLEGADA</small><b>{B.when}</b></div>
          </div>
        </div>
      </div>}
      {c.tag === 'guest' && !I && <div className="gp-doc gp-missing">✉️ No trae invitación</div>}
    </div>
  )
}

function RuleBook({ ph, onClose }) {
  return (
    <div className="gp-book" onPointerDown={onClose}>
      <div className="gp-book-in" onPointerDown={(e) => e.stopPropagation()}>
        <h3>📖 Normas del grupo</h3>
        <ol className="gp-rules">{RULES.slice(0, ph + 1).flat().map((x, i) => <li key={i}><span>{x.i}</span>{x.t}</li>)}</ol>
        {ph >= 1 && <div className="gp-stamp-ex"><img src={selloSrc('ok')} width="58" height="58" alt="" /> <span>Este es el <b>sello bueno</b> de Pablo. Verde y bien escrito.</span></div>}
        <h4>🍍 Censo del grupo</h4>
        <div className="gp-census">
          {[PABLO, ...MEMBERS].map(m => <div key={m.name}><Foto look={m.look} w={34} /><p><b>{m.name}</b><small>{m.job}</small></p></div>)}
        </div>
        <button className="gp-close" onPointerDown={onClose}>Volver a la ventanilla</button>
      </div>
    </div>
  )
}

// ---------- el final: el chat del grupo con las consecuencias de tus sellos ----------
const NAME_COL = ['#d0263d', '#1f8a4c', '#2f6fe8', '#b8860b', '#9b5de5', '#e8590c', '#0b7a75', '#c2255c']
const nameCol = (n) => NAME_COL[[...n].reduce((a, ch) => a + ch.charCodeAt(0), 0) % NAME_COL.length]
function buildChat(log, acc, max = 19) {
  const bloques = [], fuera = [], dicho = new Set()
  log.forEach(({ c, allow, ok }, i) => {
    const P = c.person, name = P.apodo || P.name, b = []
    const say = (who, t, extra = {}) => b.push({ who: who.name, look: who.look, t, ...extra }), sys = (t) => b.push({ sys: t })
    let pri = 1
    if (c.tag === 'leo') {
      pri = 5; sys('Leo se ha unido al grupo 👶💙')
      say(miembro('paula'), '¡Ya está aquí! Gracias por dejar entrar a Leo 🥹💙'); say(miembro('mario'), '¡Firmes! El soldado más pequeño del Team Piñita 🎖️👶')
    } else if (c.tag === 'visita' && allow && (ok || c.bribe)) {
      pri = 4
      for (const [q, t, audio] of VISITA_CHAT[P.k] || []) if (q === 'sys') sys(t); else say(q === 'yo' ? { name, look: P.look } : q === 'pablo' ? PABLO : miembro(q), t, audio && { audio })
    } else if (c.kind === 'in') {
      if (c.tag === 'admin') { pri = 4; if (allow) say(PABLO, 'Gracias por el enchufe, portero 😎🚬'); else { sys('Pablo se ha quedado fuera de su propio grupo 🤣'); say(PABLO, 'Que sepáis que escribo esto desde la calle 🚬') } }
      else if (allow && ok) say(P, c.tag === 'guest' ? '¡Gracias por invitarme! 🎉' : P.msg)
      else if (allow) {
        pri = 3
        if (c.impostor) say({ name: `${P.name} 🕵️`, look: c.face }, `Hola a todos, soy ${P.name} de verdad 😏 ¿Alguien me presta 50 €?`)
        else if (c.tag === 'stranger') say(P, P.spam || c.hi)
        else say(P, c.tag === 'member' ? 'He entrado con el carné mal, pero shhh 🤫' : 'Me he colado con unos papeles malos 🤫 Shhh')
      } else { if (!ok) fuera.push(name); return }
    } else {
      const X = c.docs.file
      if (allow && !ok) {
        pri = 3
        if (X.msg.type === 'audio' && X.msg.d > 180) say(P, dur(X.msg.d), { audio: true })
        else if (X.msg.type === 'chain') say(P, `↪︎ ${X.msg.t}`)
        else say(P, '¿Bizum? ¿Qué bizum? 🙈')
      } else if (allow) { pri = 0; say(P, X.msg.type === 'text' ? X.msg.t : '👍') }
      else { pri = ok ? 2 : 3; sys(`Pablo eliminó a ${P.name}`); if (!ok) say(PABLO, `Perdón, ${P.name}… ha sido el portero 🙈`) }
    }
    const clave = b.map((m) => `${m.who}${m.t}${m.sys}`).join()
    if (!dicho.has(clave)) { dicho.add(clave); bloques.push({ i, pri, b }) } // quien ha entrado dos veces no dice lo mismo dos veces
  })
  // primero lo importante, luego algo de vida normal; siempre en orden de llegada y sin cortar una conversación por la mitad
  let quedan = max
  const elegidos = bloques.sort((a, b) => b.pri - a.pri || a.i - b.i).filter((x) => x.pri > 0 && x.b.length <= quedan && (quedan -= x.b.length, true)).sort((a, b) => a.i - b.i)
  const msgs = [{ sys: 'Pablo cambió la foto del grupo 🍍' }, ...elegidos.flatMap((x) => x.b)]
  // los que se quedaron fuera sin motivo se quejan a Pablo en un solo mensaje
  if (fuera.length) {
    const n = [...new Set(fuera)], lista = n.length === 1 ? n[0] : `${n.slice(0, -1).join(', ')} y ${n[n.length - 1]}`
    msgs.push({ who: 'Pablo', look: PABLO.look, t: `Me ${n.length > 1 ? 'escriben' : 'escribe'} ${lista} por privado: que lo ${n.length > 1 ? 'tenían' : 'tenía'} todo en regla y no ${n.length > 1 ? 'les' : 'le'} has dejado entrar 🙄` })
  }
  if (log.some(({ c, allow }) => allow && ['visita', 'guest', 'stranger'].includes(c.tag))) msgs.push({ sys: 'Pablo cambió el nombre del grupo a «Team Piñita y media ciudad»' }, { who: 'Pablo', look: PABLO.look, t: 'Normal que esté media ciudad dentro, si es que somos UNA ONG' })
  msgs.push({ who: 'Pablo', look: PABLO.look, t: acc >= 0.9 ? 'Grupo impecable. Te nombro coadmin 🍍👑' : acc >= 0.7 ? 'Bueno… no está mal. Mañana me quedo yo en la puerta 🚬' : '¿Pero qué ha pasado aquí? Cierro el grupo y abro otro 🙈' })
  return msgs
}

function GroupChat({ msgs, members, onDone }) {
  const [n, setN] = useState(1), [escribe, setEscribe] = useState(false)
  const body = useRef(null), sig = msgs[n]
  useEffect(() => {
    if (n >= msgs.length) { const t = setTimeout(onDone, 9000); return () => clearTimeout(t) }
    const espera = sig.sys ? 550 : 420 + Math.min(500, sig.t.length * 9)
    const a = sig.sys ? null : setTimeout(() => setEscribe(true), 160)
    const t = setTimeout(() => { setEscribe(false); setN(n + 1); ding() }, espera)
    return () => { clearTimeout(a); clearTimeout(t) }
  }, [n])
  useEffect(() => { const b = body.current; if (b) b.scrollTo({ top: b.scrollHeight, behavior: 'smooth' }) }, [n, escribe])
  return (
    <div className="gp-chat">
      <div className="gp-chat-top"><i>‹</i><Foto look={PABLO.look} mood="happy" w={38} /><div><b>Team Piñita 🍍</b><small>{escribe && sig ? `${sig.who} está escribiendo…` : `${members} participantes`}</small></div><span>📹 📞</span></div>
      <div className="gp-chat-body" ref={body}>
        <div className="gp-chat-sys dia">HOY</div>
        {msgs.slice(0, n).map((m, k) => {
          if (m.sys) return <div key={k} className="gp-chat-sys">{m.sys}</div>
          const otra = msgs[k - 1]?.who === m.who, yo = m.who === 'Pablo'
          return <div key={k} className={`gp-chat-msg ${otra ? 'sigue' : ''} ${yo ? 'pablo' : ''}`}>
            {otra ? <i className="gp-hueco" /> : <Foto look={m.look} mood="happy" w={32} />}
            <div className="gp-chat-bub">{!otra && <b style={{ color: nameCol(m.who) }}>{m.who}{yo && <u>admin</u>}</b>}{m.audio ? <span className="gp-aud"><i className="gp-play" /><i className="gp-wave" /><u>{m.t}</u></span> : m.t}<small>00:{String(31 + Math.floor(k / 3)).padStart(2, '0')}</small></div>
          </div>
        })}
        {escribe && <div className="gp-chat-msg"><i className="gp-hueco" /><div className="gp-chat-bub gp-dots"><i /><i /><i /></div></div>}
      </div>
      <button className="gp-chat-go" onPointerDown={toca(onDone)}>Ver mi puntuación ▶</button>
    </div>
  )
}

// ---------- las mil quinientas alarmas de Pablo ----------
// A veces se para todo: suena una alarma de Pablo y hay que apagarla dibujando el patrón (como al desbloquear el móvil).
// El reloj sigue corriendo. Si la pospones, vuelve a sonar a los pocos segundos.
const ALARM_AT = [[28], [22, 64], [18, 56]] // segundos de cada turno en los que salta una alarma
const STICK_AT = [[], [42], [36]] // y en los que el grupo se pone a mandar stickers
const ALARM_NAMES = ['Levantarse', 'Levantarse (ahora sí)', 'LEVÁNTATE YA', 'Esta es la buena', 'Última, lo juro', 'Pablo, la oposición', 'Que llegas tarde 🚬']
const DOT = (i) => [35 + (i % 3) * 70, 35 + Math.floor(i / 3) * 70]
function makePattern(r, len) {
  for (let tries = 0; tries < 50; tries++) {
    const p = [r.int(0, 8)]
    while (p.length < len) {
      const [x, y] = [p[p.length - 1] % 3, Math.floor(p[p.length - 1] / 3)]
      const nb = []
      for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
        const nx = x + dx, ny = y + dy, k = ny * 3 + nx
        if ((dx || dy) && nx >= 0 && nx < 3 && ny >= 0 && ny < 3 && !p.includes(k)) nb.push(k)
      }
      if (!nb.length) break
      p.push(r.pick(nb))
    }
    if (p.length === len) return p
  }
  return [0, 1, 2, 5, 8]
}
function ring() {
  const A = audioCtx(); if (!A) return
  try { [0, 0.12, 0.24, 0.36].forEach((d, i) => note(A, i % 2 ? 1320 : 1760, A.currentTime + d, 0.09, 'square', 0.035)) } catch {}
  try { navigator.vibrate?.([120, 60, 120]) } catch {}
}
function AlarmPhone({ alarm, onSolve, onSnooze }) {
  const [path, setPath] = useState([])
  const [cur, setCur] = useState(null)
  const [bad, setBad] = useState(false)
  const box = useRef(null), drawing = useRef(false), pathRef = useRef([])
  useEffect(() => { ring(); const id = setInterval(ring, 1100); return () => clearInterval(id) }, [])
  const at = (e) => {
    const r = box.current.getBoundingClientRect(), k = 210 / r.width
    return [(e.clientX - r.left) * k, (e.clientY - r.top) * k]
  }
  const hitDot = ([x, y]) => [...Array(9).keys()].find(i => { const [dx, dy] = DOT(i); return Math.hypot(dx - x, dy - y) < 26 })
  const add = (i) => { if (i != null && !pathRef.current.includes(i)) { pathRef.current = [...pathRef.current, i]; setPath(pathRef.current); try { navigator.vibrate?.(8) } catch {} } }
  const down = (e) => { e.preventDefault(); drawing.current = true; setBad(false); pathRef.current = []; setPath([]); const p = at(e); setCur(p); add(hitDot(p)); box.current.setPointerCapture?.(e.pointerId) }
  const move = (e) => { if (!drawing.current) return; const p = at(e); setCur(p); add(hitDot(p)) }
  const up = () => {
    if (!drawing.current) return
    drawing.current = false; setCur(null)
    const pth = pathRef.current
    if (pth.length === alarm.pat.length && pth.every((v, i) => v === alarm.pat[i])) onSolve()
    else if (pth.length) { setBad(true); sfx.bad(); setTimeout(() => { pathRef.current = []; setPath([]); setBad(false) }, 500) }
  }
  const pts = path.map(DOT)
  return (
    <div className="gp-alarm">
      <div className="gp-phone">
        <div className="gp-ph-notch" />
        <div className="gp-ph-time">07:{String(alarm.min).padStart(2, '0')}</div>
        <div className="gp-ph-name">⏰ {alarm.name}</div>
        <div className="gp-ph-count">Alarma nº {alarm.n} de 1.500 de Pablo</div>
        <div className="gp-ph-hint">
          <span>Dibuja este patrón para apagarla:</span>
          <svg viewBox="0 0 210 210" width="64" height="64">
            {[...Array(9).keys()].map(i => <circle key={i} cx={DOT(i)[0]} cy={DOT(i)[1]} r="12" fill="rgba(255,255,255,.35)" />)}
            <polyline points={alarm.pat.map(i => DOT(i).join(',')).join(' ')} fill="none" stroke="#ffd166" strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx={DOT(alarm.pat[0])[0]} cy={DOT(alarm.pat[0])[1]} r="20" fill="#7dffb0" />
          </svg>
        </div>
        <div ref={box} className={`gp-ph-grid ${bad ? 'bad' : ''}`} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
          <svg viewBox="0 0 210 210">
            {pts.length > 0 && <polyline points={[...pts, ...(cur ? [cur] : [])].map(p => p.join(',')).join(' ')} fill="none" stroke={bad ? '#ff5a6e' : '#7fd3ff'} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />}
            {[...Array(9).keys()].map(i => <g key={i}><circle cx={DOT(i)[0]} cy={DOT(i)[1]} r="22" fill={path.includes(i) ? (bad ? 'rgba(255,90,110,.35)' : 'rgba(127,211,255,.3)') : 'rgba(255,255,255,.06)'} /><circle cx={DOT(i)[0]} cy={DOT(i)[1]} r="7" fill="#fff" /></g>)}
          </svg>
        </div>
        <button className="gp-ph-snooze" onPointerDown={toca(onSnooze)}>😴 Posponer 5 min</button>
      </div>
    </div>
  )
}

// Cuenta atrás que se puede pausar (mientras se corrige o se lee el libro de normas)
function useClock(seconds, running, paused, resetKey, onEnd) {
  const [left, setLeft] = useState(seconds)
  const el = useRef(0), endRef = useRef(onEnd), pausedRef = useRef(paused)
  endRef.current = onEnd; pausedRef.current = paused
  useEffect(() => { el.current = 0; setLeft(seconds) }, [resetKey, seconds])
  useEffect(() => {
    if (!running) return
    let last = performance.now()
    const id = setInterval(() => {
      const now = performance.now(), dt = (now - last) / 1000; last = now
      if (pausedRef.current) return
      el.current += dt
      const l = Math.max(0, seconds - el.current)
      setLeft(l)
      if (l <= 0) { clearInterval(id); endRef.current?.() }
    }, 100)
    return () => clearInterval(id)
  }, [running, seconds, resetKey])
  return left
}

// Los dos sellos de la ventanilla
function Stamp({ kind, label, pulsado, inner, onUse }) {
  return (
    <button ref={inner} className={`gp-st ${kind} ${pulsado ? 'hit' : ''}`} onPointerDown={toca(onUse)} aria-label={label}>
      <span className="gp-st-knob" /><span className="gp-st-neck" /><span className="gp-st-base"><b>{label}</b></span>
    </button>
  )
}

// Lo que contesta cada uno cuando ya has sellado
function respuesta(c, allow) {
  const P = c.person
  if (c.tag === 'leo') return '¡Agú! 💙'
  if (c.kind === 'out') return alAzar(allow ? DENTRO : FUERA)
  if (c.impostor) return allow ? '¡Ja! Ha colado 😏' : alAzar(IMPOSTOR_NO)
  if (c.tag === 'admin') return allow ? 'Te debo un cigarro 🚬' : '¿En serio? ¡Si la ventanilla es mía! 🚬'
  if (c.tag === 'guest') return allow ? '¡Gracias! La próxima la pago yo 🎉' : `Se lo pienso contar a ${P.by} 😤`
  return allow ? P.yay || '¡Ja! Ha colado 😏' : P.bye || 'Pues vaya…'
}

export default function Portero({ seed, theme, onFinish, onParte }) {
  const t0 = useRef(today()).current
  const colados = useMemo(() => COLADOS.filter(([n]) => !(theme.fuera || []).includes(n)), [])
  const parte = theme.directo ? theme.desde || 0 : null // ensayo por partes: 0-2, los turnos; 3, el chat del final
  const queues = useRef(null)
  if (!queues.current) queues.current = [0, 1, 2].map(ph => buildPhase(seed, ph, t0))
  const [started, setStarted] = useState(parte != null)
  const [ph, setPh] = useState(Math.min(2, parte || 0))
  const [intro, setIntro] = useState(true)
  const [cameo, setCameo] = useState(false)
  const [idx, setIdx] = useState(0)
  const [marks, setMarks] = useState([])
  const [score, setScore] = useState(0)
  const [streak, setStreak] = useState(0)
  const [hit, setHit] = useState(null) // sello bajando: 'yes' | 'no'
  const [res, setRes] = useState(null) // { ok, allow, isOut, why, dice }
  const [say, setSay] = useState({ t: '', mood: 'idle', id: 0 })
  const [toast, setToast] = useState(null)
  const [book, setBook] = useState(false)
  const [burst, setBurst] = useState(null)
  const [end, setEnd] = useState(null)
  const [chat, setChat] = useState(null)
  const [alarm, setAlarm] = useState(null)
  const [pegas, setPegas] = useState(null) // lluvia de stickers
  const [habla, setHabla] = useState(false)
  const [cosq, setCosq] = useState(null) // le has tocado: contesta
  const [ventisca, setVentisca] = useState(0)
  const timbrazos = useRef(0), bobadas = useRef(0)
  const alarmQ = useRef(null), pegaQ = useRef(null) // lo que falta por saltar en el turno (segundos transcurridos)
  const alarmN = useRef(0)
  const alarmRng = useRef(null)
  if (!alarmRng.current) alarmRng.current = makeRng(seed + 4242)
  const [pablo, setPablo] = useState(0) // 0 aún no, 1 en la ventanilla, 2 ya pasó
  const pabloCase = useRef(null)
  if (!pabloCase.current) { const r = makeRng(seed + 99); pabloCase.current = { kind: 'in', tag: 'admin', person: PABLO, face: PABLO.look, hi: '¿A mí me vas a pedir el carné? ¡Que soy el admin! 🚬', docs: { carne: { ...carne(r, PABLO, t0), exp: t0 - r.int(2, 9) * DAY } }, bad: ['c.exp'], why: 'Pablo tiene el carné caducado. Las normas son las normas, también para el admin.' } }
  const normal = useRef(null)
  const leftRef = useRef(99)
  const timers = useRef([])
  const desk = useRef(null), stYes = useRef(null), stNo = useRef(null)
  const later = (fn, ms) => { timers.current.push(setTimeout(fn, ms)) }
  const S = useRef({ score: 0, inOk: 0, outOk: 0, why: 0, ko: 0, streak: 0, best: 0, seen: 0, members: 1, visitas: 0, log: [], pablo: 'no llegó' })
  const enero = new Date(t0).getUTCMonth() === 0 && new Date(t0).getUTCDate() < 7, dicho = (n) => (enero && PHASES[n].anyo) || PHASES[n].say
  const comenta = (t, mood = 'idle') => setSay({ t, mood, id: Date.now() })

  useEffect(() => () => timers.current.forEach(clearTimeout), [])
  useEffect(() => {
    if (!started) return
    timers.current.forEach(clearTimeout); timers.current = []
    setIntro(true); setCameo(false); setIdx(0); setMarks([]); setRes(null); setHit(null); setBook(false); setAlarm(null); setPegas(null)
    alarmQ.current = [...ALARM_AT[ph]]; pegaQ.current = [...STICK_AT[ph]]
    if (ph === 2) {
      normal.current = normalCase(makeRng(seed + 77), S.current.negado, t0)
      colados.forEach(([, l], i) => { const im = new Image(); im.src = genteSrc(l, sorpresa(i)); im.decode?.().catch(() => {}) }) // que el cameo salga a la primera
    }
    comenta(dicho(ph))
    if (parte === 3) { // el chat del final, con todas las visitas dentro
      const r = makeRng(seed + 8), log = [{ c: leoCase(), allow: true, ok: true }, ...VISITAS.map((e) => ({ c: visitaCase(r, e, t0, false), allow: true, ok: !e.bribe }))]
      S.current.members = 14 + VISITAS.length; setChat(buildChat(log, 0.95, 99)); return
    }
    onParte?.(ph)
    if (ph > 0) sfx.level()
  }, [started, ph])

  const PT = TIMES[ph]
  function alChat() {
    const s = S.current, acc = s.seen ? (s.inOk + s.outOk) / s.seen : 0
    timers.current.forEach(clearTimeout); timers.current = []
    setRes(null); setHit(null); setBook(false); setAlarm(null); setPegas(null)
    if (s.bribed) { s.score = Math.max(0, s.score - s.bribed - 200); s.ko++; setScore(s.score) }
    setChat(buildChat(s.log, acc))
    sfx.end(); onParte?.(3)
  }
  const left = useClock(PT, started && !intro && !end && !chat && !cameo, !!(res || hit || book), ph, () => { if (ph < 2) setPh(ph + 1); else alChat() })
  leftRef.current = left
  const fastRef = useRef(false)
  fastRef.current = left <= 10
  useOfficeMusic(started && !intro && !chat && !end, fastRef)
  function finish() {
    if (end) return
    const s = S.current
    const acc = s.seen ? (s.inOk + s.outOk) / s.seen : 0
    setEnd({
      total: s.score,
      title: acc >= 0.9 ? '¡Grupo impecable! 🍍' : acc >= 0.7 ? 'Grupo en orden ✅' : 'Esto es un descontrol 🙈',
      rows: [['Entradas bien decididas 🚪', s.inOk], ['Expedientes bien resueltos 📁', s.outOk], ['Motivos señalados 🔍', s.why], ['Visitas atendidas 🎩', s.visitas], ['Alarmas y stickers 📱', (s.alarms || 0) + (s.stickers || 0)], ['Pablo sin carné 🚬', s.pablo], ...(s.leo ? [['Leo, bienvenido 👶', '+200 💙']] : []), ...(s.bribed ? [['El bizum del sobre 💸', `−${s.bribed + 200} (era falso)`]] : []), ['Fallos', s.ko], ['Mejor racha 🔥', s.best]],
    })
  }

  const queue = queues.current[ph]
  const caso = (i) => (ph === 2 && i === 3 && normal.current) || queue[i % queue.length]
  const c = pablo === 1 ? pabloCase.current : caso(idx)
  // Los tres siguientes esperan en la cola, detrás del cordón
  const cola = [0, 1, 2].map((p) => ({ i: idx + p + (pablo === 1 ? 0 : 1), p })).map((x) => ({ ...x, c: caso(x.i) }))
  // ?bot=1 en la demo: expone el caso actual para pruebas automáticas
  if (typeof window !== 'undefined' && /[?&]bot=1/.test(location.search)) window.__gp = { c, ph, idx, intro, cameo, res, next, sella: pressStamp, chat: !!chat, alarm, pegas, solveAlarm, quitaPega, end, S: S.current }

  const estado = useRef({}); estado.current = { res, alarm }
  // Llega alguien: saluda con su voz y, si es una visita, Pablo comenta
  useEffect(() => {
    if (!started || intro || chat || cameo) return
    const t1 = setTimeout(() => { voz(c.person, c.face, c.hi); setHabla(true) }, 260), t2 = setTimeout(() => setHabla(false), 1500)
    for (const g of gestos) { const i = new Image(); i.src = genteSrc(c.face, g); i.decode?.().catch(() => {}) }
    if (c.person.pablo || c.pablo) comenta(c.pablo || c.person.pablo, c.person.k === 'fermin' ? 'oops' : 'sly')
    if (c.tag === 'leo') {
      comenta('¡Es Leo, el recién nacido! A este no se le piden papeles: entra siempre 💙', 'happy')
      const A = audioCtx()
      if (A) { let t = A.currentTime + 0.2; for (const [f, d] of NOCHE_DE_PAZ.slice(0, 8)) { if (f) note(A, f * 2, t, Math.min(0.9, d * 0.3 + 0.2), 'sine', 0.05); t += d * 0.28 } }
    }
    const t3 = setTimeout(() => { if (!estado.current.res && !estado.current.alarm) comenta(LENTO[(idx + ph) % LENTO.length]) }, 11000)
    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3) }
  }, [idx, ph, intro, started, cameo, pablo === 1])

  function mark(id) {
    if (res || hit || intro || end) return
    sfx.tap()
    setMarks(m => m.includes(id) ? m.filter(x => x !== id) : [...m, id])
  }

  function next() {
    timers.current.forEach(clearTimeout); timers.current = []
    setRes(null); setHit(null); setMarks([]); setHabla(false); setCosq(null)
    // El último en llegar es Pablo, con el carné caducado
    if (pablo === 1) setPablo(2)
    else if (pablo === 0 && ph === 2 && leftRef.current <= 20) setPablo(1)
    if (pablo !== 1) setIdx(i => i + 1)
    // ¿Toca alarma de Pablo, o lluvia de stickers?
    const q = alarmQ.current, p = pegaQ.current, el = TIMES[ph] - leftRef.current
    if (leftRef.current > 6) {
      if (q?.length && el >= q[0]) { q.shift(); fireAlarm() }
      else if (p?.length && el >= p[0]) { p.shift(); lluvia() }
    }
  }
  function fireAlarm() {
    alarmN.current++
    const r = alarmRng.current, n = alarmN.current
    setAlarm({ id: Date.now(), n: n * 3 + r.int(0, 2), min: Math.min(55, n * 5), name: ALARM_NAMES[Math.min(n - 1, ALARM_NAMES.length - 1)], pat: makePattern(r, Math.min(6, 3 + n)), at: Date.now() })
    comenta('¿Eso es mi alarma? Apágala tú, que yo no me entero 😴', 'sleep')
  }
  function solveAlarm() {
    const s = S.current, quick = Date.now() - alarm.at < 6000
    const pts = quick ? 60 : 25
    s.score += pts; s.alarms = (s.alarms || 0) + 1; setScore(s.score)
    sfx.star(); setAlarm(null)
    setBurst({ id: Date.now(), x: 50, y: 50, text: `+${pts} ⏰` })
    comenta(quick ? '¿Ya? Pues me quedan otras 1.499 😴' : 'Gracias… cinco minutitos más 😴', 'happy')
  }
  function snoozeAlarm() {
    setAlarm(null); sfx.tap()
    const el = TIMES[ph] - leftRef.current
    alarmQ.current = [el + 7, ...(alarmQ.current || [])].sort((a, b) => a - b)
    comenta('Eso, eso, pospón… total, va a volver a sonar 😴', 'happy')
  }
  // El grupo se pone a mandar stickers y tapan los papeles: se quitan tocándolos
  function lluvia() {
    const r = alarmRng.current, pos = r.shuffle([[14, 18], [42, 12], [72, 17], [22, 46], [53, 42], [82, 48], [15, 76], [46, 74], [76, 78]])
    setPegas(r.shuffle(STICKERS).slice(0, 9).map(([k, t], i) => ({ id: i, src: pegaSrc(miembro(k).look, t), x: pos[i][0] + r.int(-3, 3), y: pos[i][1] + r.int(-3, 3), r: r.int(-16, 16), d: i * 0.07 })))
    comenta('¡El grupo está que arde! Quita los stickers, que no se ve nada 🔥', 'oops')
    const A = audioCtx(); if (A) try { for (let i = 0; i < 9; i++) note(A, 520 + i * 90, A.currentTime + i * 0.07, 0.08, 'triangle', 0.08) } catch {}
  }
  function quitaPega(id) {
    const p = pegas?.find((x) => x.id === id); if (!p || p.ya) return
    const s = S.current, quedan = pegas.filter((x) => !x.ya && x.id !== id).length
    s.score += 10; s.stickers = (s.stickers || 0) + 1; sfx.tap()
    if (!quedan) { s.score += 60; sfx.star(); setBurst({ id: Date.now(), x: 50, y: 60, text: '+60 🧽' }); comenta('Limpio. Ya se ve la mesa. Ni un sticker más hoy, ¿eh?', 'happy'); setTimeout(() => setPegas(null), 420) }
    setScore(s.score); setPegas(pegas.map((x) => (x.id === id ? { ...x, ya: true } : x)))
  }

  // Coger un sello: vuela a los papeles, los golpea (sonido) y se decide
  function pressStamp(allow) {
    if (res || hit || intro || cameo || end || chat || book || alarm) return
    const k = allow ? 'yes' : 'no', b = (allow ? stYes : stNo).current, d = desk.current
    setHit(k)
    if (b?.animate && d) {
      const a = b.getBoundingClientRect(), e = d.getBoundingClientRect(), dx = e.left + e.width / 2 - a.left - a.width / 2, dy = e.top + e.height * 0.44 - a.top - a.height * 0.72
      const f = (x, y, s, g) => `translate(${dx * x}px, ${dy * y}px) scale(${s}) rotate(${g}deg)`
      b.animate([{ transform: 'none', easing: 'cubic-bezier(.3,0,.5,1)' }, { transform: f(1, 1.12, 1.5, -10), offset: 0.3, easing: 'cubic-bezier(.7,0,1,.6)' }, { transform: f(1, 1, 1.28, -10), offset: 0.42 }, { transform: f(1, 1, 1.28, -10), offset: 0.52, easing: 'cubic-bezier(.3,0,.3,1)' }, { transform: 'none' }], { duration: 560 })
    }
    later(() => { stampSound(); decide(c.tag === 'leo' ? true : allow) }, 225)
  }

  function decide(allow) {
    const s = S.current, dice = respuesta(c, allow)
    setHabla(true); later(() => setHabla(false), 1100); later(() => voz(c.person, c.face, dice), 240)
    later(() => setHit(null), 340)
    if (c.bribe && allow) { // acepta el soborno: parece que gana… hasta el final
      s.score += c.bribe; s.bribed = c.bribe; s.seen++; s.members++
      s.log.push({ c, allow, ok: false })
      setScore(s.score)
      setBurst({ id: Date.now(), x: 25, y: 80, text: `+${c.bribe} 💸` })
      comenta(`${c.person.name}: «Ya te ha llegado, ¿eh? Tú no has visto nada» 😉`, 'sly')
      setRes({ ok: true, allow, isOut: false, why: '', dice })
      later(() => { ding(); setToast({ id: Date.now(), t: `${c.person.name} se ha unido al grupo` }) }, 650)
      later(next, 2300)
      return
    }
    const isOut = c.kind === 'out'
    const shouldAllow = isOut ? !c.mustGo : c.bad.length === 0
    const ok = allow === shouldAllow
    const before = s.score, name = c.person.apodo || c.person.name
    let bonus = 0
    s.seen++
    s.log.push({ c, allow, ok })
    const admin = c.tag === 'admin'
    const why = shouldAllow
      ? (isOut ? `${name} no había hecho nada malo. Se tenía que quedar.` : 'Tenía todo en regla. ¡Había que dejarle entrar!')
      : c.why
    if (ok) {
      const pts = 100 + 10 * Math.min(s.streak, 10)
      s.score += pts; s.streak++; s.best = Math.max(s.best, s.streak)
      if (isOut) s.outOk++; else s.inOk++
      if (!allow && marks.some(m => c.bad.includes(m))) { bonus = 50; s.score += 50; s.why++ }
      if (admin) { s.score += 300; s.pablo = 'denegado ✅' }
      if (c.tag === 'leo') { s.score += 200; s.leo = true }
      if (c.tag === 'visita') s.visitas++
      if (!allow && !isOut && ['member', 'stranger', 'guest'].includes(c.tag) && !c.face.tipo) s.negado = c // volverá con gafas de broma
      later(() => sfx.good(), 120)
      setBurst({ id: Date.now(), x: allow ? 25 : 75, y: 80, text: `+${s.score - before}` })
      if (c.tag === 'leo') { comenta('¡Bienvenido al Team Piñita, Leo! 💙 El miembro más pequeño del grupo +200', 'happy'); later(() => sfx.star(), 300) }
      else if (c.bribe) comenta('Ni con dinero. ¡Así me gusta, incorruptible! 💪', 'happy')
      else if (admin) comenta('…Vale, vale. Las normas son las normas. Mañana renuevo el carné 🙄 +300', 'sad')
      else comenta(!allow ? `✅ ${why}${bonus ? ' ¡Y con el motivo señalado! +50 🔍' : ''}` : alAzar(GOOD), 'happy')
    } else {
      s.score = Math.max(0, s.score - 80); s.ko++; s.streak = 0
      later(() => sfx.bad(), 120)
      if (admin) s.pablo = 'colado 🙈'
      comenta(admin ? '¡Enchufismo! Que tengo el carné caducado y me has dejado pasar 😏' : alAzar(BAD), admin ? 'happy' : 'angry')
    }
    if (allow && !isOut) s.members++
    if (!allow && isOut) { s.members = Math.max(1, s.members - 1); patada() }
    setScore(s.score); setStreak(s.streak)
    setRes({ ok, allow, bonus, isOut, why, dice })
    later(() => {
      if (allow || isOut) ding()
      setToast({ id: Date.now(), t: isOut ? (allow ? `${name} sigue en el grupo` : `Pablo ha eliminado a ${name}`) : allow ? `${name} se ha unido al grupo` : `${name} se queda fuera` })
    }, 650)
    // Si aciertas, sigue solo (o al tocar); si fallas, se explica y esperas a tocar (o 6 s)
    later(next, ok ? 2000 : 6500)
  }
  const salta = () => { if (cameo) finCameo(); else if (res?.ok && !hit) next() }
  // El cameo: asoman los que ya no están y Pablo los echa a todos de una patada (4 s, sin reloj; se salta tocando)
  const finCameo = () => { timers.current.forEach(clearTimeout); timers.current = []; setCameo(false); comenta(dicho(2)) }
  function echa() {
    setCameo(true); comenta('¿Y estos? ¡Si ya no están en el grupo! 🥾', 'angry')
    later(patada, 1250); later(finCameo, 4300)
    later(() => { const A = audioCtx(); if (A) try { colados.forEach((_, i) => note(A, 760 - i * 42, A.currentTime + i * 0.12, 0.07, 'triangle', 0.06)) } catch {} }, 1700)
  }
  // Tonterías sin puntos: el timbre, la bola de nieve, Pablo y quien esté en la ventanilla contestan si los tocas
  const quieto = () => !res && !hit && !alarm && !intro && !cameo
  function cosquillas(e) {
    if (!quieto()) return
    e.stopPropagation(); sfx.tap()
    const t = c.face.tipo === 'gato' ? 'Prrrrr… 😻' : c.face.tipo === 'uva' ? '¡Que me espachurras! 🍇' : c.tag === 'leo' ? '¡Ajo! 💙' : COSQUILLAS[bobadas.current++ % COSQUILLAS.length]
    setCosq({ id: Date.now(), t }); voz(c.person, c.face, t)
  }
  function timbre(e) {
    e.stopPropagation(); const n = ++timbrazos.current, A = audioCtx()
    if (A) try { note(A, 2093, A.currentTime, 0.9, 'sine', 0.14); note(A, 4186, A.currentTime, 0.4, 'sine', 0.04) } catch {}
    if (n % 3 === 0 && quieto()) comenta(TIMBRE[(n / 3 - 1) % TIMBRE.length], 'angry')
  }
  const tocaPablo = () => { if (quieto()) { sfx.tap(); comenta(TOCAR_PABLO[bobadas.current++ % TOCAR_PABLO.length], 'sly') } }

  if (!started) return (
    <Ready title={theme.gameName || 'El portero del grupo'} variant="gp" music="estudio" stay={false}
      cover={{ bg: clubSrc(), heroes: [
        { src: genteSrc(VISITAS.find((e) => e.k === 'noel').look, 'happy'), h: 62, x: -33, y: 19, z: 1 },
        { src: genteSrc(VISITAS.find((e) => e.k === 'uva').look, 'happy'), h: 60, x: 34, y: 19, z: 1 },
        { src: genteSrc(miembro('claudia').look, 'happy'), h: 60, x: -36, y: -2, z: 2 },
        { src: genteSrc(miembro('antonio').look, 'angry'), h: 62, x: 36, y: -2, z: 2, flip: true },
        { src: genteSrc(PABLO.look, 'sly'), h: 92, z: 3 }], tint: ['#ffd98a', '#8a2440'], by: 'El juego de Pablo', time: '6 min', props: ['🚪', '📱', '🪪'] }} onGo={() => setStarted(true)}>
      <p>Pablo, el que gestiona las entradas y salidas del grupo, <b>nos ha echado a todos sin querer</b>. Ahora tú eres el portero.</p>
      <p><b>3 turnos</b>: mira los papeles y usa el sello <b className="gp-g">APROBADO</b> o <b className="gp-r">DENEGADO</b>. Las normas cambian en cada turno, y en el segundo <b>vienen visitas rarísimas</b> 🎩</p>
      <p>Acierto <b>+100</b> y extra por racha 🔥. Fallo <b>−80</b>. Si deniegas tocando antes el dato que falla, <b>+50</b>. El reloj se para mientras lees las normas 📖.</p>
    </Ready>
  )

  const isOut = c.kind === 'out', isLeo = c.tag === 'leo'
  const base = c.impostor ? 'sly' : c.face.serio ? 'angry' : 'idle', mal = c.impostor || c.tag === 'stranger' || c.tag === 'admin' ? 'angry' : 'sad'
  const gestos = [base, 'happy', isOut ? 'oops' : mal]
  const gesto = !res ? base : res.allow ? 'happy' : gestos[2]
  const yesL = isLeo ? '¡BIENVENIDO!' : isOut ? 'SE QUEDA' : 'APROBADO', noL = isLeo ? '¡BIENVENIDO!' : isOut ? 'EXPULSADO' : 'DENEGADO'
  const quien = (c.person.apodo || c.person.name).toUpperCase()
  const claim = isOut ? `EXPEDIENTE DE ${quien}` : isLeo ? 'LEO, DE MARIO Y PAULA' : `DICE SER: ${quien}`
  const sale = !res ? '' : isOut ? (res.allow ? 'stay' : 'kick') : res.allow ? 'in' : 'out'
  return (
    <Scene variant="gp" className="gp">
      <HUD left={intro || cameo ? PT : left} total={PT} score={score} extra={<>
        {streak >= 2 ? <span className="pill fire">🔥 x{streak}</span> : <span className="pill">{ph + 1}/3</span>}
        <button className="pill gp-bookbtn" onPointerDown={(e) => { e.stopPropagation(); if (!intro && !res && !hit && !alarm) setBook(true) }}>📖</button>
      </>} />
      {intro && !chat ? (
        <div className="gp-intro">
          <div className="gp-intro-top"><img src={genteSrc(PABLO.look, ph === 1 ? 'oops' : 'sly')} alt="" draggable={false} /><div className="gp-ibub"><small>PABLO · ADMIN</small>{dicho(ph)}</div></div>
          <div className="gp-corcho">
            <div className="gp-cartel"><small>TURNO {ph + 1} DE 3</small><h2>{PHASES[ph].name}</h2></div>
            <ul className="gp-rules">{RULES[ph].map((x, i) => <li key={i} className={x.isNew ? 'new' : ''}><span>{x.i}</span>{x.t}</li>)}</ul>
            {ph === 1 && <div className="gp-stamp-ex"><img src={selloSrc('ok')} width="62" height="62" alt="" /><span>El sello bueno: <b>verde, PABLO · ADMIN</b>. Cualquier otro es falso.</span></div>}
            {ph === 2 && <div className="gp-stamp-ex"><span>En los expedientes, los sellos cambian: <b className="gp-g">SE QUEDA</b> o <b className="gp-r">EXPULSADO</b> 🥾</span></div>}
            {ph > 0 && <small className="gp-tip">…y siguen valiendo las normas de antes (📖)</small>}
          </div>
          <button className="r2-play gp-go" onClick={() => { sfx.go(); setIntro(false); if (ph === 2 && colados.length) echa() }}>¡Entendido! Abrir ventanilla</button>
        </div>
      ) : (<>
        <div className={`gp-booth ${isLeo ? 'leo' : ''}`} onPointerDown={salta}>
          <img className="gp-calle" src={calleSrc()} alt="" draggable={false} />
          <i className="gp-fuego a" /><i className="gp-fuego b" /><i className="gp-fuego c" /><div className={`gp-nieve ${ventisca ? 'fuerte' : ''}`} key={'n' + ventisca} />
          <div className={`gp-puerta ${sale === 'in' ? 'abre' : ''}`}><img src={fachadaSrc()} alt="" draggable={false} /><i className="gp-hoja" /><b>DENTRO<u>{S.current.members}</u></b></div>
          <div className="gp-cola">{!cameo && cola.map((x) => <img key={x.i} className={`p${x.p}`} src={genteSrc(x.c.face, x.c.impostor ? 'sly' : x.c.face.serio ? 'angry' : 'idle')} alt="" draggable={false} />)}</div>
          <img className="gp-cordon" src={cordonSrc()} alt="" draggable={false} />
          <img className="gp-guir" src={guirnaldaSrc()} alt="" draggable={false} />
          <div className="gp-cal"><small>HOY</small><b>{fmt(t0).slice(0, 5)}</b><i>{fmt(t0).slice(6)}</i></div>
          {isLeo && <div className="gp-hearts" aria-hidden>{['💙', '⭐', '🍼', '💙', '✨', '💛', '💙', '⭐'].map((h, i) => <i key={i} style={{ left: `${8 + i * 12}%`, animationDelay: `${i * 0.35}s` }}>{h}</i>)}</div>}
          {cameo && <div className="gp-colados" aria-hidden>{colados.map(([n, look], i) => <img key={n} className={i % 2 ? 'd' : ''} style={{ '--i': i, left: `${i * 7.6 - 3}%`, '--x': `${(i - 5) * 45 - 60}%`, '--r': `${(i % 2 ? -1 : 1) * (420 + i * 60)}deg` }} src={genteSrc(look, sorpresa(i))} alt="" draggable={false} />)}</div>}
          {cameo && <><img className="gp-bota todos" src={botaSrc()} alt="" draggable={false} /><b className="gp-pum todos">¡FUERA!</b><div className="gp-hi adios">¡Holaaa! 👋</div></>}
          {!cameo && <div key={ph + '-' + idx + '-' + pablo} className={`gp-who ${sale}`} onPointerDown={cosquillas}><Persona look={c.face} gestos={gestos} gesto={gesto} habla={habla} /></div>}
          {sale === 'kick' && <><img className="gp-bota" src={botaSrc()} alt="" draggable={false} /><b className="gp-pum">¡FUERA!</b></>}
          <div className="gp-barra"><button className="t" aria-label="Timbre" onPointerDown={timbre}><img src={timbreSrc()} alt="" draggable={false} /></button><button className="b" aria-label="Bola de nieve" onPointerDown={(e) => { e.stopPropagation(); sfx.tap(); setVentisca(Date.now()) }}><img key={ventisca} className={ventisca ? 'agita' : ''} src={bolaNieveSrc()} alt="" draggable={false} /></button><span>PORTERÍA</span></div>
          {!cameo && <div key={'h' + idx + (res ? 'r' : cosq ? cosq.id : '') + pablo} className={`gp-hi ${res ? 'r' : ''}`}>{!res && <small>{claim}</small>}{res ? res.dice : cosq ? cosq.t : c.hi}</div>}
          {res && !res.ok && (
            <button className="gp-err" onPointerDown={(e) => { e.preventDefault(); e.stopPropagation(); next() }}>
              <Foto look={c.face} mood={gesto} w={64} />
              <span><b>❌ ¡Te has equivocado!</b>{res.why}<small>Toca para seguir ▶</small></span>
            </button>
          )}
        </div>
        <div className="gp-admin">
          <button aria-label="Pablo" onPointerDown={toca(tocaPablo)}><Foto look={PABLO.look} mood={say.mood} /></button>
          <div className="gp-say" key={say.id}><small>PABLO · ADMIN</small>{say.t}<i>✓✓</i></div>
        </div>
        <div ref={desk} className={`gp-desk ${res ? (res.ok ? 'ok' : 'bad') : ''}`} onPointerDown={salta}>
          <div className="gp-cosas" aria-hidden><img src={cafeSrc()} alt="" draggable={false} /><p>Comprar tabaco<br />y renovar el carné<br /><s>poner la alarma</s></p><img src={ceniceroSrc()} alt="" draggable={false} /></div>
          {cameo && <div className="gp-bajas">{colados.map(([n], i) => <i key={n} style={{ animationDelay: `${1.65 + i * 0.12}s` }}>Pablo eliminó a {n}</i>)}</div>}
          {!cameo && <Docs key={ph + '-' + idx + '-' + pablo} c={c} marks={marks} onMark={mark} t0={t0} reveal={res ? c.bad : []} />}
          {res && <img className="gp-ink" key={'ink' + idx} src={tintaSrc(res.allow ? yesL : noL, isLeo ? '#2f7fd6' : res.allow ? '#138a45' : '#c81e34')} alt="" draggable={false} />}
          {toast && <div className="gp-toast" key={toast.id}>{toast.t}</div>}
          {pegas && <div className="gp-pegas">{pegas.map((p) => <button key={p.id} className={p.ya ? 'ya' : ''} style={{ left: `${p.x}%`, top: `${p.y}%`, '--r': `${p.r}deg`, '--d': `${p.d}s`, '--sx': `${(p.x - 50) * 7}px` }} onPointerDown={(e) => { e.preventDefault(); e.stopPropagation(); quitaPega(p.id) }}><img src={p.src} alt="" draggable={false} /></button>)}</div>}
        </div>
        <div className={`gp-tray ${res || hit || cameo ? 'busy' : ''}`}>
          <Stamp inner={stYes} kind={isLeo ? 'yes leo' : 'yes'} label={yesL} pulsado={hit === 'yes'} onUse={() => pressStamp(true)} />
          <div className="gp-pad" aria-hidden />
          <Stamp inner={stNo} kind={isLeo ? 'yes leo' : 'no'} label={noL} pulsado={hit === 'no'} onUse={() => pressStamp(false)} />
        </div>
        {c.bribe && !res && !cameo && <div className="gp-bribe" key={'bz' + idx}><span className="gp-bz">bz</span><div><small>BIZUM · ahora</small><b>{c.person.name} te ha enviado {c.bribe},00 €</b><em>«Para el portero, sin preguntas 😉»</em></div></div>}
        {burst && <Burst key={burst.id} x={burst.x} y={burst.y} text={burst.text} />}
        {alarm && <AlarmPhone key={alarm.id} alarm={alarm} onSolve={solveAlarm} onSnooze={snoozeAlarm} />}
        {book && <RuleBook ph={ph} onClose={(e) => { e?.stopPropagation?.(); setBook(false) }} />}
      </>)}
      {chat && !end && <GroupChat msgs={chat} members={S.current.members} onDone={finish} />}
      {end && <Summary title={end.title} rows={end.rows} total={end.total} onDone={() => onFinish(end.total)} />}
    </Scene>
  )
}
