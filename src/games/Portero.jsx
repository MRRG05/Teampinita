import { useEffect, useRef, useState } from 'react'
import { makeRng } from './rng'
import { Ready, HUD, Scene, Summary, Burst } from './common'
import { sfx, audioCtx, isMusicOff } from './sfx'
import { personSrc, stampSrc, boothSrc } from './porteroArt'
import { NOCHE_DE_PAZ } from './sound'
import { maloOculto } from '../util'
import './portero.css'

// El portero del grupo: Pablo, el que gestiona las entradas y salidas del grupo de WhatsApp,
// ha echado a todo el mundo sin querer y te deja de guardia en la ventanilla.
// Revisa los papeles de cada uno y decide quién entra (y, al final, quién sale). Las normas cambian en cada turno.
// 3 turnos de 75/85/90 s (el reloj se para mientras se corrige y con el libro de normas abierto):
//  1) Todos fuera: solo vuelven los del grupo, con el carné en vigor, bien escrito y con su foto.
//  2) Invitados y ex: la seña del carné debe cuadrar con el censo; los invitados traen invitación de un miembro
//     y los ex del grupo, permiso de reingreso con el sello de Pablo.
//  3) Limpieza: además, expedientes de miembros: fuera quien mande audios de más de 3 min, reenvíe cadenas
//     o no haya pagado el bizum de la cena.
// Se decide con dos sellos de verdad (APROBADO / DENEGADO) que golpean el papel.
// Acierto +100 (+10 por racha, máx. +100). Fallo −80. Si deniegas señalando el dato malo (tocándolo), +50.
const TIMES = [75, 85, 90]

// ---------- el grupo ----------
const SKIN = '#f6d2b0'
export const MEMBERS = [
  { k: 'mabel', name: 'Mabel', job: 'Farmacéutica', look: { hair: '#5a3420', style: 'long', acc: 'mickey', shirt: '#e63946' },
    hi: ['¡Holiii! ¿Pablo nos ha echado a todos? 🏰', 'Traigo receta para entrar 💊'], msg: '¿Peli de Disney esta noche? 🏰', typo: ['Mabell', 'Maribel', 'Mable'] },
  { k: 'cristina', name: 'Cristina', job: 'Matrona', look: { hair: '#7a4a28', style: 'bun', acc: 'bow', shirt: '#8fd3c8' },
    hi: ['Rápido, que tengo un parto a las cinco 👶', 'Vengo de guardia, déjame pasar'], msg: 'Hoy han nacido seis, estoy muerta 😴', typo: ['Cristna', 'Christina', 'Crisitna'] },
  { k: 'paula', name: 'Paula', job: 'Profe de inglés', look: { hair: '#2a1710', style: 'wavy', shirt: '#3a86ff' },
    hi: ['Hello! Can I come in, please? 🇬🇧', 'Desde Vélez con amor 💛'], msg: 'Happy Christmas, guys! 🎄', typo: ['Paola', 'Pualla', 'Paulla'] },
  { k: 'andrea', name: 'Andrea', job: 'Anestesista', look: { hair: '#2e1d14', style: 'pony', acc: 'scrub', shirt: '#3fa7d6' },
    hi: ['Vengo desde Barcelona solo para esto 💉', 'Ábreme o te duermo 😴'], msg: 'Os veo dormidos, y no es cosa mía 💉', typo: ['Andra', 'Andreá', 'Adrea'] },
  { k: 'carmen', name: 'Carmen', job: 'Trabajadora social', look: { hair: '#1f140e', style: 'long', acc: 'flower', shirt: '#d62839' },
    hi: ['¡Quillo, ábreme, que vengo de Ayamonte! 💃', '¿Quién ha cerrado la puerta?'], msg: 'Este finde, Ayamonte. ¿Quién se viene?', typo: ['Carmén', 'Cramen', 'Carmela'] },
  { k: 'camille', name: 'Camille', job: 'Francesa', look: { hair: '#a8743a', style: 'bob', acc: 'beret', shirt: '#1d2d50', stripes: true },
    hi: ['Bonjour! ¿Es aquí el grupo? 🇫🇷', 'Michel dice que me dejes pasar'], msg: 'Joyeux Noël à tous ! 🇫🇷', typo: ['Camila', 'Camile', 'Camilla'] },
  { k: 'esther', name: 'Esther', job: 'Azafata', look: { hair: '#c99a5b', style: 'bun', acc: 'flight', shirt: '#1d3557' },
    hi: ['Embarque prioritario, por favor ✈️', 'Tengo escala, date prisa'], msg: 'Aterrizo a las 22:40 ✈️', typo: ['Ester', 'Eshter', 'Esthel'] },
  { k: 'claudia', name: 'Claudia', job: 'Marketing', look: { hair: '#6b3d22', style: 'long', shirt: '#9b5de5' },
    hi: ['JAJAJA ¿pero cómo nos ha echado? 😂', 'Déjame pasar, que tengo temario 📚'], msg: 'JAJAJAJAJAJAJAJA', typo: ['Clauida', 'Cladia', 'Claudía'] },
  { k: 'antonio', name: 'Antonio', job: 'Bombero', look: { hair: '#2a1a10', style: 'buzz', acc: 'helmet', shirt: '#b32a2a' },
    hi: ['Abre o tiro la puerta con el hacha 🪓', 'Aquí huele a humo… Pablo, ¿eres tú?'], msg: '¿Quién entrena mañana? 💪', typo: ['Antoño', 'Antonío', 'Atnonio'] },
  { k: 'michel', name: 'Michel', job: 'Historiador', look: { hair: '#3a2618', style: 'short', stache: true, shirt: '#6b4f2a' },
    hi: ['Esto ya pasó en la Toma de la Bastilla 📜', 'Vengo a reclamar mi sitio histórico'], msg: 'Dato histórico del día: … 📜', typo: ['Michael', 'Mitchel', 'Michell'] },
  { k: 'mario', name: 'Mario', job: 'Capitán', look: { hair: '#3a2a1c', style: 'buzz', acc: 'army', shirt: '#5b6b3a', medal: true },
    hi: ['¡Permiso para entrar, mi admin! 🎖️', 'A la orden. ¿Por dónde se entra?'], msg: '¡Buenos días, Team! 🇪🇸', typo: ['Marío', 'Mairo', 'Marco'] },
  { k: 'alvarito', name: 'Alvarito', job: 'Ingeniero electrónico', look: { hair: '#2d2018', style: 'short', acc: 'cordobes', shirt: '#f4f1ea', collar: true },
    hi: ['Vengo de la caseta, no me hagas esperar 🎡', 'Que me pierdo la Madrugá 🕯️'], msg: 'Ya queda menos para la Madrugá 🕯️', typo: ['Albarito', 'Alvaro', 'Alvarrito'] },
  { k: 'miguel', name: 'Miguel', job: 'Profe de informática', look: { face: 'miguel', hair: '#1b1614', style: 'short', grey: true, beard: true, glasses: true, shirt: '#1f6b45' },
    hi: ['Que soy el de la app, ¡déjame pasar! 💻', 'Ya te vale, Pablo… 🙄'], msg: 'Mirad el ranking, que hay sorpresas 🏆', typo: ['Migel', 'Miguél', 'Miquel'] },
]
const PABLO = { name: 'Pablo', job: 'Informático', look: { hair: '#4a3426', style: 'short', glasses: true, cig: true, shirt: '#3c4b6e', badge: true } }
const JOBS = MEMBERS.map(m => m.job)

// Gente de fuera que intenta colarse
const STRANGERS = [
  { name: 'Bot Inversiones', spam: '💸 ¡Últimas plazas! Invierte 100 € y gana 3.000 € al mes 📈', job: 'Asesor financiero', hi: '¿Quieres ganar 3.000 € al mes desde casa? 💸', look: { hair: '#222', style: 'short', shirt: '#222', collar: true, glasses: true } },
  { name: 'Vecino del 4º', spam: 'Recordad que el jueves hay junta de vecinos 🏘️', job: 'Presidente de escalera', hi: '¿Esto es el grupo de la comunidad?', look: { hair: '#999', style: 'bald', shirt: '#7a6a5a', stache: true } },
  { name: 'Paco', spam: '¿Quién quiere una demostración gratis el domingo? 🍲', job: 'Comercial de robots de cocina', hi: '¿Os hago una demostración? Sin compromiso 🍲', look: { hair: '#5a3a22', style: 'short', shirt: '#2f6fe8', collar: true } },
  { name: 'Tía Encarna', spam: '🌷 ¡Feliz martes! Que Dios os bendiga 🌷🌷🌷', job: 'Buenos días con flores', hi: 'Hola cariño, ¿os llegan mis buenos días? 🌷', look: { hair: '#b0a0a0', style: 'curly', acc: 'curlers', shirt: '#c77dff' } },
  { name: 'Elfo Fulgencio', spam: '¿Alguien ha visto a Papá Noel? Llevo 3 horas esperando 🎁', job: 'Elfo de juguetería', hi: '¿Es aquí el taller de Papá Noel? 🎁', look: { hair: '#e0a35a', style: 'short', acc: 'elf', shirt: '#1f8a4c' } },
  { name: 'Joaquín', spam: '¿Pista a las 10? Somos 3 🎾', job: 'Jugador de pádel', hi: '¿Esto es "Pádel Domingos"? 🎾', look: { hair: '#7a5a3a', style: 'short', acc: 'cap', shirt: '#ffd166' } },
  { name: 'Baltasar', spam: 'Id dejando los zapatos en la ventana 👑', job: 'Rey Mago', hi: 'Vengo un poco pronto, ¿no? 👑', look: { skin: '#8d5a3a', hair: '#1b1b1b', style: 'short', beard: true, acc: 'crown', shirt: '#7b2cbf' } },
  { name: 'La de Física', spam: 'Mañana examen sorpresa del tema 5 🧪', job: 'Profesora de FyQ', hi: 'Esto lo repetís todos en septiembre 🧪', look: { hair: '#7a5a8a', style: 'bun', glasses: true, shirt: '#e9e9e9', collar: true } },
  { name: 'La Franco', spam: 'He visto tres faltas de ortografía en este grupo ✍️', job: 'Profesora de Lengua', hi: '¡Silencio! Y sin faltas de ortografía ✍️', look: { hair: '#3a3a3a', style: 'bun', glasses: true, shirt: '#5a2a2a', collar: true } },
  { name: 'Curro', spam: '¿Alguien se viene a Montequinto esta noche? 🍻', job: 'Vecino de Montequinto', hi: '¿Esto es el grupo de Montequinto? 🏘️', look: { hair: '#2a1a10', style: 'short', acc: 'cap', shirt: '#2f9a63' } },
  { name: 'Rafi', spam: 'El metro de Dos Hermanas no pasa, ¿alguien me recoge? 🚇', job: 'De Dos Hermanas', hi: 'Vengo en el metro desde Dos Hermanas 🚇', look: { hair: '#1b1b1b', style: 'curly', shirt: '#e63946' } },
  { name: 'Manolo', spam: 'Os paso un vídeo de un experto que lo explica todo 📹', job: 'Cuñado', hi: 'Yo es que de grupos entiendo mucho…', look: { hair: '#444', style: 'short', stache: true, shirt: '#e9c46a', collar: true } },
]

// Invitados: los trae alguien del grupo
const GUESTS = [
  { name: 'Lucía', job: 'Prima de Esther', by: 'Esther', hi: 'Me ha dicho mi prima que venga ✈️', look: { hair: '#d4a25a', style: 'long', shirt: '#ff70a6' } },
  { name: 'Rocío', job: 'Amiga de Ayamonte', by: 'Carmen', hi: '¡Vengo con Carmen, illo! 💃', look: { hair: '#2a1a10', style: 'pony', acc: 'flower', shirt: '#f4c430' } },
  { name: 'Jorge', job: 'Compañero del parque', by: 'Antonio', hi: 'Antonio dice que traiga el extintor 🧯', look: { hair: '#3a2a1c', style: 'buzz', beard: true, shirt: '#b32a2a' } },
  { name: 'Bea', job: 'Compi de opos', by: 'Claudia', hi: 'Vengo a estudiar con Claudia 📚', look: { hair: '#8a4a2a', style: 'bob', glasses: true, shirt: '#9b5de5' } },
  { name: 'Pierre', job: 'Primo de Camille', by: 'Camille', hi: 'Bonsoir! Je viens avec Camille 🥖', look: { hair: '#c9a26a', style: 'short', acc: 'beret', shirt: '#1d2d50', stripes: true } },
  { name: 'Laura', job: 'Compañera de farmacia', by: 'Mabel', hi: 'Me manda Mabel con las vitaminas 💊', look: { hair: '#5a3420', style: 'bun', shirt: '#7dffb0' } },
  { name: 'Nacho', job: 'Hermano de cofradía', by: 'Alvarito', hi: 'Vengo de parte de Alvarito 🕯️', look: { hair: '#1f140e', style: 'short', shirt: '#4a1f5a', collar: true } },
  { name: 'Sergio', job: 'Opositor de Historia', by: 'Michel', hi: 'Michel me ha pasado el temario 📜', look: { hair: '#5a3a22', style: 'curly', glasses: true, shirt: '#6b4f2a' } },
]
const FAKE_SIGNERS = ['Pablito', 'Jose Luis', 'El Admin', 'Tu primo', 'Paco', 'Manoli']

// Leo, el recién nacido de Mario y Paula: visita especial que sale a todo el mundo y siempre entra
const LEO = { name: 'Leo', job: 'Recién nacido', look: { hair: '#c99a5b', style: 'bald', pacifier: true, acc: 'babyhat', shirt: '#9fd8ff' } }
function leoCase() {
  return { kind: 'in', tag: 'leo', person: LEO, face: LEO.look, hi: '¡Gugu, gaga! 👶💙', docs: { birth: { name: 'Leo', parents: 'Mario y Paula', weight: '3,2 kg', when: '¡Recién llegado!' } }, bad: [], why: '' }
}

// Ex del grupo (se pueden cambiar desde theme.exes: [{ name, job, why, hi, look }]). Con cariño, sin hacer sangre.
const EXES = [
  { name: 'Matías', job: maloOculto() ? 'Prefiere no decirlo' : 'Embolioman', why: 'Se enfadó y desapareció', hi: 'Vengo en son de paz… y sin cubo de fregona 🪣', look: { hair: '#5a3a22', style: 'short', shirt: '#4a6a8a', grumpy: true } },
  { name: 'Juan', bribe: true, job: 'Maquinista de tren', why: 'Fardar de millonario (era mentira)', hi: 'Abre, que os invito a todos… la semana que viene 💸🚂', look: { hair: '#2a2a2a', style: 'short', acc: 'train', shirt: '#2a3a6a', collar: true, gold: true } },
]
// Mensajes que llevan a la expulsión (fase 3)
const CHAINS = ['Si no reenvías esto a 10 grupos, se te caerá el pelo', 'URGENTE: WhatsApp será de pago desde mañana', 'Reenvía esta piña 🍍 y tendrás suerte en la cena', 'Mi primo que es policía dice que…']

const RULES = [
  [
    { i: '🍍', t: 'Solo entran los del grupo (mira el censo).' },
    { i: '✍️', t: 'El nombre del carné, bien escrito.' },
    { i: '📅', t: 'Carné en vigor: caduca hoy o más tarde.' },
    { i: '🖼️', t: 'La foto del carné es la persona de la ventanilla.' },
  ],
  [
    { i: '🏷️', t: 'Miembros: la SEÑA del carné cuadra con el censo.', isNew: true },
    { i: '✉️', t: 'Invitados: invitación firmada por un miembro, a su nombre, con su móvil y sin caducar.', isNew: true },
    { i: '🔁', t: 'Ex del grupo: permiso de reingreso con el sello de Pablo.', isNew: true },
  ],
  [
    { i: '🎙️', t: 'Expedientes: FUERA si su último audio pasa de 3:00.', isNew: true },
    { i: '🔗', t: 'FUERA si reenvía cadenas.', isNew: true },
    { i: '💸', t: 'FUERA si no ha pagado el bizum de la cena.', isNew: true },
  ],
]
const PHASES = [
  { name: 'Todos fuera', desc: 'Pablo ha echado a todo el grupo sin querer', say: 'Le di a "eliminar" al cambiar la foto del grupo… Tú revisa los carnés, que yo salgo a fumar 🚬' },
  { name: 'Invitados y ex', desc: 'Llegan acompañantes… y gente que ya se fue', say: 'Ahora viene gente de fuera. Ojo con las invitaciones y con los ex 👀' },
  { name: 'Limpieza del grupo', desc: 'Además, revisa los expedientes', say: 'Antes de la cena, limpieza. Los audios largos, a la calle 🎙️' },
]
const GOOD = ['Bien visto. Eso es criterio de admin 👌', 'Te nombro coadmin 🍍', 'Así me gusta, orden en el grupo', 'Anoto: "rigurosa capacidad de análisis" ✍️', 'Ni yo lo habría hecho mejor 🚬']
const BAD = ['¿Pero qué has hecho? 🤦', 'Esto en terapia lo llamamos "evitación"', 'Me lo apunto para tu evaluación 📝', 'Ya me llenan el grupo de stickers…', 'Respira hondo y lee las normas 📖']

// ---------- utilidades ----------
const DAY = 86400000
function today() {
  const p = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()).split('-').map(Number)
  return Date.UTC(p[0], p[1] - 1, p[2])
}
const fmt = (t) => { const d = new Date(t); return `${String(d.getUTCDate()).padStart(2, '0')}/${String(d.getUTCMonth() + 1).padStart(2, '0')}/${d.getUTCFullYear()}` }
const phone = (r) => `6${r.int(0, 9)}${r.int(0, 9)} ${r.int(10, 99)} ${r.int(10, 99)} ${r.int(10, 99)}`
function phoneOff(r, p) {
  const d = p.split('')
  const idx = [...d.keys()].filter(i => i > 3 && d[i] !== ' ')
  for (const i of r.shuffle(idx).slice(0, 2)) d[i] = String((+d[i] + r.int(1, 8)) % 10)
  return d.join('')
}
const HAIRS = ['#f2d16b', '#c0392b', '#111', '#e8e8e8', '#8a4a2a', '#ff9ec4']
const ACCS = ['santa', 'cap', 'bandana', 'crown', 'elf', 'beret']
// Impostor: mismo nombre, pero otra cara (cambia pelo y complemento o bigote)
function disguise(r, look) {
  const L = { ...look }
  L.hair = r.pick(HAIRS.filter(h => h !== look.hair))
  if (r.next() < 0.5) L.acc = r.pick(ACCS.filter(a => a !== look.acc)); else { L.stache = !look.stache; L.stacheColor = '#111'; L.acc = look.acc ? undefined : r.pick(ACCS) }
  if (r.next() < 0.4) L.glasses = !look.glasses
  return L
}
const fill = (look) => ({ skin: SKIN, ...look })

// Carné del grupo
function carne(r, p, t0, extra = {}) {
  return { name: p.name, look: p.look, job: p.job, tel: phone(r), exp: t0 + r.int(20, 900) * DAY, ...extra }
}

function memberCase(r, m, t0, flaws) {
  const c = { kind: 'in', tag: 'member', person: m, face: m.look, hi: r.pick(m.hi), docs: { carne: carne(r, m, t0) }, bad: [], why: '' }
  if (r.next() < 0.1) c.docs.carne.exp = t0 // caduca hoy: vale
  const f = flaws && r.pick(flaws)
  if (f === 'name') { c.docs.carne.name = r.pick(m.typo); c.bad = ['c.name']; c.why = `En el carné pone "${c.docs.carne.name}", no ${m.name}.` }
  if (f === 'exp') { c.docs.carne.exp = t0 - r.int(1, 300) * DAY; c.bad = ['c.exp']; c.why = `El carné caducó el ${fmt(c.docs.carne.exp)}.` }
  if (f === 'photo') { c.face = disguise(r, m.look); c.hi = r.pick(m.hi); c.impostor = true; c.bad = ['c.photo']; c.why = `¡Era un impostor! No se parece a la foto de ${m.name}.` }
  if (f === 'job') { const j = r.next() < 0.6 ? r.pick(JOBS.filter(x => x !== m.job)) : r.pick(['Pirómano', 'Influencer', 'Tarotista', 'Domador de renos', 'Youtuber']); c.docs.carne.job = j; c.bad = ['c.job']; c.why = `${m.name} no es "${j}": es ${m.job.toLowerCase()}.` }
  return c
}
function strangerCase(r, s, t0, withInv) {
  const c = { kind: 'in', tag: 'stranger', person: s, face: s.look, hi: s.hi, docs: { carne: carne(r, s, t0) }, bad: ['c.name'], why: `${s.name} no es del grupo.` }
  if (withInv) { // invitación falsa: firma alguien de fuera
    c.docs.inv = { to: s.name, from: r.pick(FAKE_SIGNERS), tel: c.docs.carne.tel, exp: t0 + r.int(2, 40) * DAY }
    c.bad = ['i.from', 'c.name']; c.why = `La invitación la firma "${c.docs.inv.from}", que no es del grupo.`
  }
  return c
}
function guestCase(r, g, t0, flawP) {
  const c = { kind: 'in', tag: 'guest', person: g, face: g.look, hi: g.hi, docs: { carne: carne(r, g, t0) }, bad: [], why: '' }
  c.docs.inv = { to: g.name, from: g.by, tel: c.docs.carne.tel, exp: t0 + r.int(1, 40) * DAY }
  if (r.next() >= flawP) return c
  const f = r.pick(['from', 'from', 'to', 'exp', 'tel', 'cexp', 'none'])
  if (f === 'from') { const m = MEMBERS.find(x => x.name === g.by); c.docs.inv.from = r.next() < 0.5 && m ? r.pick(m.typo) : r.pick(FAKE_SIGNERS); c.bad = ['i.from']; c.why = `La firma "${c.docs.inv.from}" no es de nadie del grupo.` }
  if (f === 'to') { c.docs.inv.to = r.pick(GUESTS.filter(x => x.name !== g.name)).name; c.bad = ['i.to', 'c.name']; c.why = `La invitación es para ${c.docs.inv.to}, no para ${g.name}.` }
  if (f === 'exp') { c.docs.inv.exp = t0 - r.int(1, 30) * DAY; c.bad = ['i.exp']; c.why = `La invitación caducó el ${fmt(c.docs.inv.exp)}.` }
  if (f === 'tel') { c.docs.inv.tel = phoneOff(r, c.docs.carne.tel); c.bad = ['i.tel', 'c.tel']; c.why = 'El móvil de la invitación no es el del carné.' }
  if (f === 'cexp') { c.docs.carne.exp = t0 - r.int(1, 200) * DAY; c.bad = ['c.exp']; c.why = `El carné caducó el ${fmt(c.docs.carne.exp)}.` }
  if (f === 'none') { delete c.docs.inv; c.bad = ['none']; c.why = `${g.name} no trae invitación.` }
  return c
}
function exCase(r, e, t0, flawP) {
  const c = { kind: 'in', tag: 'ex', person: e, face: e.look, hi: e.hi, docs: { carne: carne(r, { ...e, job: e.job || 'Ex del grupo' }, t0), perm: { name: e.name, why: e.why, stamp: 'ok' } }, bad: [], why: '' }
  if (r.next() >= flawP) return c
  const f = r.pick(['stamp', 'stamp', 'nostamp', 'name', 'cexp'])
  if (f === 'stamp') { c.docs.perm.stamp = r.pick(['typo', 'red', 'blue']); c.bad = ['p.stamp']; c.why = 'Ese sello no es el de Pablo. ¡Falsificado!' }
  if (f === 'nostamp') { c.docs.perm.stamp = null; c.bad = ['p.stamp']; c.why = 'El permiso no lleva el sello de Pablo.' }
  if (f === 'name') { c.docs.perm.name = r.pick([...EXES.map(x => x.name), 'Matías R.', 'Juanito', 'Mati'].filter(x => x !== e.name)); c.bad = ['p.name', 'c.name']; c.why = 'El permiso es de otra persona.' }
  if (f === 'cexp') { c.docs.carne.exp = t0 - r.int(1, 200) * DAY; c.bad = ['c.exp']; c.why = `El carné caducó el ${fmt(c.docs.carne.exp)}.` }
  return c
}
function fileCase(r, m, flawP) {
  const c = { kind: 'out', tag: 'member', person: m, face: m.look, hi: r.pick(['¿Yo? Pero si soy un amor 😇', '¿Me vas a echar? ¿A mí?', 'Revisa bien, que yo me porto genial', 'Esto es una persecución 😤']), docs: {}, bad: [], why: '' }
  const okAudio = r.next() < 0.45
  const x = { name: m.name, msg: okAudio ? { type: 'audio', d: r.pick([r.int(5, 170), r.int(150, 180)]) } : { type: 'text', t: m.msg }, biz: true }
  c.docs.file = x
  if (r.next() < flawP) {
    const f = r.pick(['audio', 'audio', 'chain', 'biz'])
    if (f === 'audio') { x.msg = { type: 'audio', d: r.pick([r.int(181, 200), r.int(240, 760)]) }; c.bad = ['x.msg']; c.why = `Audio de ${dur(x.msg.d)}: más de 3 minutos.` }
    if (f === 'chain') { x.msg = { type: 'chain', t: r.pick(CHAINS) }; c.bad = ['x.msg']; c.why = 'Reenvía cadenas. Fuera.' }
    if (f === 'biz') { x.biz = false; c.bad = ['x.biz']; c.why = 'No ha pagado el bizum de la cena.' }
  }
  c.mustGo = c.bad.length > 0
  return c
}
const dur = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

function buildPhase(seed, ph, t0, exes) {
  const r = makeRng(seed * 7 + ph * 1013 + 5)
  const out = []
  const mem = MEMBERS
  if (ph === 0) {
    const order = r.shuffle(mem)
    const strangers = r.shuffle(STRANGERS)
    let si = 0
    for (let i = 0; i < 18; i++) {
      if (i === 0) { out.push(memberCase(r, order[0], t0, null)); continue }
      if (i > 2 && r.next() < 0.2) { out.push(strangerCase(r, strangers[si++ % strangers.length], t0, false)); continue }
      const m = order[i % order.length]
      out.push(memberCase(r, m, t0, r.next() < 0.45 ? ['name', 'exp', 'photo', 'photo'] : null))
    }
  } else {
    const guests = r.shuffle(GUESTS), strangers = r.shuffle(STRANGERS), ex = r.shuffle(exes)
    let gi = 0, si = 0, ei = 0
    for (let i = 0; i < 22; i++) {
      const roll = r.next()
      if (ph === 2 && (roll < 0.5 || i === 0)) { out.push(fileCase(r, r.pick(mem), 0.5)); continue }
      const k = r.next()
      if (k < 0.34 || (ph === 1 && i === 0)) out.push(memberCase(r, r.pick(mem), t0, r.next() < 0.45 ? ['name', 'exp', 'photo', 'job', 'job'] : null))
      else if (k < 0.66) out.push(guestCase(r, guests[gi++ % guests.length], t0, 0.5))
      else if (k < 0.86 && ex.length) out.push(exCase(r, ex[ei++ % ex.length], t0, 0.5))
      else out.push(strangerCase(r, strangers[si++ % strangers.length], t0, r.next() < 0.6))
    }
    // Soborno: el primer ex "fantasmón" del turno 2 viene sin sello y ofrece un bizum
    if (ph === 1) {
      out.splice(2, 0, leoCase()) // Leo llega a todo el mundo, el 3º del turno 2
      const b = exes.find(e => e.bribe)
      if (b) {
        const k = Math.min(4, out.length - 1)
        const c = exCase(r, b, t0, 0)
        c.docs.perm.stamp = null; c.bad = ['p.stamp']; c.why = 'El permiso no lleva el sello de Pablo… y encima intenta sobornarte.'
        c.bribe = 500; c.hi = 'Mira, te hago un bizum de 500 € y aquí no ha pasado nada 😉🚂'
        out.splice(k, 0, c)
      }
    }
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
    const n = Math.floor(A.sampleRate * 0.12), buf = A.createBuffer(1, n, A.sampleRate), d = buf.getChannelData(0)
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3)
    const src = A.createBufferSource(), f = A.createBiquadFilter(), g3 = A.createGain()
    src.buffer = buf; f.type = 'lowpass'; f.frequency.value = 1400; g3.gain.value = 0.5
    src.connect(f).connect(g3).connect(A.destination); src.start(t + 0.01)
  } catch {}
  try { navigator.vibrate?.(40) } catch {}
}
function ding() {
  const A = audioCtx(); if (!A) return
  try {
    [988, 1319].forEach((f, i) => {
      const t = A.currentTime + i * 0.09, o = A.createOscillator(), g = A.createGain()
      o.type = 'sine'; o.frequency.value = f
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.12, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25)
      o.connect(g).connect(A.destination); o.start(t); o.stop(t + 0.3)
    })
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
const Face = ({ look, mood, size, className = '' }) => <img className={`gp-face ${className}`} width={size} height={size} alt="" draggable={false} src={personSrc(fill(look), mood)} />

function Field({ id, label, children, marks, onMark, wide, reveal = [] }) {
  const on = marks.includes(id)
  return (
    <button className={`gp-f ${wide ? 'wide' : ''} ${on ? 'on' : ''} ${reveal.includes(id) ? 'bad' : ''}`} onPointerDown={(e) => { e.preventDefault(); onMark(id) }}>
      <small>{label}</small><b>{children}</b>
    </button>
  )
}

function Docs({ c, marks, onMark, t0, reveal = [] }) {
  const rv = (id) => (reveal.includes(id) ? ' bad' : '')
  const { carne: C, inv: I, perm: P, file: X } = c.docs
  return (
    <div className="gp-docs">
      {C && <div className="gp-doc gp-carne">
        <div className="gp-dh"><span>🍍 CARNÉ TEAM PIÑITA</span><i>Nº {String((C.tel.charCodeAt(4) * 37 + C.name.length * 101) % 9000 + 1000)}</i></div>
        <div className="gp-cbody">
          <button className={`gp-photo ${marks.includes('c.photo') ? 'on' : ''}${rv('c.photo')}`} onPointerDown={(e) => { e.preventDefault(); onMark('c.photo') }}>
            <Face look={C.look} size={56} />
          </button>
          <div className="gp-grid">
            <Field id="c.name" label="NOMBRE" marks={marks} onMark={onMark} reveal={reveal}>{C.name}</Field>
            <Field id="c.job" label="SEÑA" marks={marks} onMark={onMark} reveal={reveal}>{C.job}</Field>
            <Field id="c.tel" label="MÓVIL" marks={marks} onMark={onMark} reveal={reveal}><span className="gp-tel">{C.tel}</span></Field>
            <Field id="c.exp" label="CADUCA" marks={marks} onMark={onMark} reveal={reveal}><span className={C.exp === t0 ? 'gp-today' : ''}>{fmt(C.exp)}</span></Field>
          </div>
        </div>
      </div>}
      {I && <div className="gp-doc gp-inv">
        <div className="gp-dh"><span>✉️ INVITACIÓN AL GRUPO</span><i>🎄</i></div>
        <div className="gp-grid g4">
          <Field id="i.to" label="PARA" marks={marks} onMark={onMark} reveal={reveal}>{I.to}</Field>
          <Field id="i.from" label="FIRMA" marks={marks} onMark={onMark} reveal={reveal}><span className="gp-sign">{I.from}</span></Field>
          <Field id="i.tel" label="MÓVIL" marks={marks} onMark={onMark} reveal={reveal}><span className="gp-tel">{I.tel}</span></Field>
          <Field id="i.exp" label="VÁLIDA HASTA" marks={marks} onMark={onMark} reveal={reveal}>{fmt(I.exp)}</Field>
        </div>
      </div>}
      {P && <div className="gp-doc gp-perm">
        <div className="gp-dh"><span>🔁 PERMISO DE REINGRESO</span><i>EX</i></div>
        <div className="gp-cbody">
          <div className="gp-grid g2">
            <Field id="p.name" label="NOMBRE" marks={marks} onMark={onMark} reveal={reveal}>{P.name}</Field>
            <Field id="p.why" label="SALIÓ POR" marks={marks} onMark={onMark} reveal={reveal}>{P.why}</Field>
          </div>
          <button className={`gp-seal ${marks.includes('p.stamp') ? 'on' : ''}${rv('p.stamp')}`} onPointerDown={(e) => { e.preventDefault(); onMark('p.stamp') }}>
            {P.stamp ? <img src={stampSrc(P.stamp)} alt="" width="58" height="58" draggable={false} /> : <span>sin sello</span>}
          </button>
        </div>
      </div>}
      {X && <div className="gp-doc gp-file">
        <div className="gp-dh"><span>📁 EXPEDIENTE · {X.name.toUpperCase()}</span><i>Nº {X.name.length * 13}</i></div>
        <Field id="x.msg" label="ÚLTIMO MENSAJE" marks={marks} onMark={onMark} reveal={reveal} wide>
          {X.msg.type === 'audio' && <span className="gp-bub audio">▶︎ <i className="gp-wave" /> {dur(X.msg.d)} 🎙️</span>}
          {X.msg.type === 'text' && <span className="gp-bub">{X.msg.t}</span>}
          {X.msg.type === 'chain' && <span className="gp-bub chain"><em>↪︎↪︎ Reenviado muchas veces</em>{X.msg.t}</span>}
        </Field>
        <Field id="x.biz" label="BIZUM DE LA CENA (26/12)" marks={marks} onMark={onMark} reveal={reveal} wide>{X.biz ? '✅ Pagado' : '⏳ Pendiente'}</Field>
      </div>}
      {c.docs.birth && <div className="gp-doc gp-birth">
        <div className="gp-dh"><span>👶 PARTIDA DE NACIMIENTO</span><i>VIP 💙</i></div>
        <div className="gp-cbody">
          <div className="gp-birth-baby"><Face look={c.face} mood="happy" size={56} /></div>
          <div className="gp-grid">
            <div className="gp-f"><small>NOMBRE</small><b>{c.docs.birth.name}</b></div>
            <div className="gp-f"><small>PESO</small><b>{c.docs.birth.weight}</b></div>
            <div className="gp-f gp-birth-par"><small>PAPÁS</small><b><Face look={MEMBERS.find(m => m.k === 'mario').look} size={22} /><Face look={MEMBERS.find(m => m.k === 'paula').look} size={22} /> {c.docs.birth.parents}</b></div>
            <div className="gp-f"><small>LLEGADA</small><b>{c.docs.birth.when}</b></div>
          </div>
        </div>
      </div>}
      {c.bribe && <div className="gp-doc gp-bribe">
        <div className="gp-dh"><span>💸 BIZUM RECIBIDO</span><i>ahora</i></div>
        <div className="gp-bribe-row"><b>{c.bribe},00 €</b><span>De: {c.person.name} · <em>«Para el portero, sin preguntas 😉»</em></span></div>
      </div>}
      {c.kind === 'in' && !I && !P && !['member', 'stranger', 'admin', 'leo'].includes(c.tag) && <div className="gp-doc gp-missing">✉️ No trae invitación</div>}
    </div>
  )
}

function RuleBook({ ph, onClose }) {
  return (
    <div className="gp-book" onPointerDown={onClose}>
      <div className="gp-book-in" onPointerDown={(e) => e.stopPropagation()}>
        <h3>📖 Normas del grupo</h3>
        <ol className="gp-rules">{RULES.slice(0, ph + 1).flat().map((x, i) => <li key={i}><span>{x.i}</span>{x.t}</li>)}</ol>
        {ph >= 1 && <div className="gp-stamp-ex"><img src={stampSrc('ok')} width="54" height="54" alt="" /> <span>Este es el <b>sello bueno</b> de Pablo. Verde y bien escrito.</span></div>}
        <h4>🍍 Censo del grupo</h4>
        <div className="gp-census">
          {[PABLO, ...MEMBERS].map(m => <div key={m.name}><Face look={m.look} size={30} /><b>{m.name}</b><small>{m.job}</small></div>)}
        </div>
        <button className="gp-close" onPointerDown={onClose}>Volver a la ventanilla</button>
      </div>
    </div>
  )
}

// ---------- el juego ----------
// ---------- el final: el chat del grupo con las consecuencias de tus sellos ----------
const NAME_COL = ['#d0263d', '#1f8a4c', '#2f6fe8', '#b8860b', '#9b5de5', '#e8590c', '#0b7a75', '#c2255c']
const nameCol = (n) => NAME_COL[[...n].reduce((a, ch) => a + ch.charCodeAt(0), 0) % NAME_COL.length]
function buildChat(log, acc) {
  const out = []
  log.forEach(({ c, allow, ok }, i) => {
    const P = c.person, name = P.name
    const say = (pri, who, t, extra = {}) => out.push({ i, pri, who: who.name, look: who.look, t, ...extra })
    const sys = (pri, t) => out.push({ i, pri, sys: t })
    if (c.tag === 'leo') {
      sys(4, 'Leo se ha unido al grupo 👶💙')
      say(4, MEMBERS.find(m => m.k === 'paula'), '¡Ya está aquí! Gracias por dejar entrar a Leo 🥹💙')
      say(4, MEMBERS.find(m => m.k === 'mario'), '¡Firmes! El soldado más pequeño del Team Piñita 🎖️👶')
      return
    }
    if (c.bribe && allow) {
      sys(4, `⚠️ Bizum de ${c.bribe} € de ${name} devuelto: fondos insuficientes`)
      say(4, P, 'Te lo pago la semana que viene, palabra 💸🚂')
      return
    }
    if (c.kind === 'in') {
      if (c.tag === 'admin') {
        if (allow) say(3, PABLO, 'Gracias por el enchufe, portero 😎🚬')
        else sys(3, 'Pablo se ha quedado fuera de su propio grupo 🤣')
      } else if (allow && ok) {
        if (c.tag === 'member') say(1, P, P.msg)
        else if (c.tag === 'guest') say(1, P, '¡Gracias por invitarme! 🎉')
        else say(2, P, 'He vuelto 😎 Esta vez me porto bien, palabra')
      } else if (allow) {
        if (c.impostor) say(3, { name: `${name} 🕵️`, look: c.face }, `Hola a todos, soy ${name} de verdad 😏 ¿Alguien me presta 50 €?`)
        else if (c.tag === 'stranger') say(3, P, P.spam || c.hi)
        else say(3, P, c.tag === 'member' ? 'He entrado con el carné mal, pero shhh 🤫' : 'Me he colado con unos papeles malos 🤫 Shhh')
      } else if (!ok) say(3, PABLO, '', { denied: name })
    } else {
      const X = c.docs.file
      if (allow && !ok) {
        if (X.msg.type === 'audio') say(3, P, `🎙️ Audio de ${dur(X.msg.d)}`, { audio: true })
        else if (X.msg.type === 'chain') say(3, P, `↪︎ ${X.msg.t}`)
        else say(3, P, '¿Bizum? ¿Qué bizum? 🙈')
      } else if (allow) say(0, P, X.msg.type === 'text' ? X.msg.t : '👍')
      else { sys(ok ? 2 : 3, `Pablo eliminó a ${name}`); if (!ok) say(3, PABLO, `Perdón, ${name}… ha sido el portero 🙈`) }
    }
  })
  // primero los líos, luego algo de vida normal; siempre en orden de llegada
  // los que se quedaron fuera sin motivo se quejan a Pablo en un solo mensaje
  const den = out.filter(m => m.denied)
  if (den.length) {
    const names = [...new Set(den.map(m => m.denied))]
    const list = names.length === 1 ? names[0] : `${names.slice(0, -1).join(', ')} y ${names[names.length - 1]}`
    den[0].t = `Me ${names.length > 1 ? 'escriben' : 'escribe'} ${list} por privado: que no les has dejado entrar teniendo todo en regla 🙄`
    for (const m of den.slice(1)) m.pri = -1
  }
  const keep = new Set([...out.keys()].sort((a, b) => out[b].pri - out[a].pri || a - b).filter(k => out[k].pri > 0).slice(0, 11))
  const msgs = [{ sys: 'Pablo cambió la foto del grupo 🍍' }, ...out.filter((_, k) => keep.has(k))]
  msgs.push({ who: 'Pablo', look: PABLO.look, t: acc >= 0.9 ? 'Grupo impecable. Te nombro coadmin 🍍👑' : acc >= 0.7 ? 'Bueno… no está mal. Mañana me quedo yo en la puerta 🚬' : '¿Pero qué ha pasado aquí? Cierro el grupo y abro otro 🙈' })
  return msgs
}

function GroupChat({ msgs, members, onDone }) {
  const [n, setN] = useState(1)
  const body = useRef(null)
  useEffect(() => {
    if (n >= msgs.length) { const t = setTimeout(onDone, 9000); return () => clearTimeout(t) }
    const t = setTimeout(() => { setN(n + 1); ding() }, 650)
    return () => clearTimeout(t)
  }, [n])
  useEffect(() => { const b = body.current; if (b) b.scrollTo({ top: b.scrollHeight, behavior: 'smooth' }) }, [n])
  return (
    <div className="gp-chat">
      <div className="gp-chat-top"><img src={personSrc(fill(PABLO.look), 'happy')} alt="" width="34" height="34" /><div><b>Team Piñita 🍍</b><small>{members} participantes</small></div></div>
      <div className="gp-chat-body" ref={body}>
        {msgs.slice(0, n).map((m, k) => m.sys
          ? <div key={k} className="gp-chat-sys" >{m.sys}</div>
          : <div key={k} className="gp-chat-msg">
              <img src={personSrc(fill(m.look), 'ok')} alt="" width="28" height="28" />
              <div className={`gp-chat-bub ${m.audio ? 'audio' : ''}`}><b style={{ color: nameCol(m.who) }}>{m.who}</b>{m.audio ? <span>▶︎ <i className="gp-wave" /> {m.t.replace('🎙️ Audio de ', '')} 🎙️</span> : m.t}</div>
            </div>)}
      </div>
      <button className="gp-chat-go" onPointerDown={(e) => { e.preventDefault(); onDone() }}>Ver mi puntuación ▶</button>
    </div>
  )
}

// ---------- las mil quinientas alarmas de Pablo ----------
// A veces se para todo: suena una alarma de Pablo y hay que apagarla dibujando el patrón (como al desbloquear el móvil).
// El reloj sigue corriendo. Si la pospones, vuelve a sonar a los pocos segundos.
const ALARM_AT = [[28], [22, 58], [18, 52]] // segundos de cada turno en los que salta una alarma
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
        <button className="gp-ph-snooze" onPointerDown={(e) => { e.preventDefault(); onSnooze() }}>😴 Posponer 5 min</button>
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
function Stamp({ kind, label, hit, onUse }) {
  return (
    <button className={`gp-st ${kind} ${hit ? 'hit' : ''}`} onPointerDown={(e) => { e.preventDefault(); onUse() }} aria-label={label}>
      <span className="gp-st-knob" />
      <span className="gp-st-neck" />
      <span className="gp-st-base"><b>{label}</b></span>
    </button>
  )
}

export default function Portero({ seed, theme, onFinish }) {
  const t0 = useRef(today()).current
  const exes = (theme.exes && theme.exes.length ? theme.exes.map((e, i) => ({ ...EXES[i % EXES.length], bribe: false, ...e, look: { ...EXES[i % EXES.length].look, ...(e.look || {}) } })) : EXES)
  const queues = useRef(null)
  if (!queues.current) queues.current = [0, 1, 2].map(ph => buildPhase(seed, ph, t0, exes))
  const [started, setStarted] = useState(false)
  const [ph, setPh] = useState(0)
  const [intro, setIntro] = useState(true)
  const [idx, setIdx] = useState(0)
  const [marks, setMarks] = useState([])
  const [score, setScore] = useState(0)
  const [streak, setStreak] = useState(0)
  const [hit, setHit] = useState(null) // sello bajando: 'yes' | 'no'
  const [res, setRes] = useState(null) // { ok, allow, bonus, isOut, why }
  const [say, setSay] = useState({ t: PHASES[0].say, mood: null, id: 0 })
  const [toast, setToast] = useState(null)
  const [book, setBook] = useState(false)
  const [burst, setBurst] = useState(null)
  const [end, setEnd] = useState(null)
  const [chat, setChat] = useState(null)
  const [alarm, setAlarm] = useState(null)
  const alarmQ = useRef(null) // alarmas pendientes del turno (segundos transcurridos)
  const alarmN = useRef(0)
  const alarmRng = useRef(null)
  if (!alarmRng.current) alarmRng.current = makeRng(seed + 4242)
  const [pablo, setPablo] = useState(0) // 0 aún no, 1 en la ventanilla, 2 ya pasó
  const pabloCase = useRef(null)
  if (!pabloCase.current) { const r = makeRng(seed + 99); pabloCase.current = { kind: 'in', tag: 'admin', person: PABLO, face: PABLO.look, hi: '¿A mí me vas a pedir el carné? ¡Que soy el admin! 🚬', docs: { carne: { ...carne(r, PABLO, t0), job: 'Informático', exp: t0 - r.int(2, 9) * DAY } }, bad: ['c.exp'], why: 'Pablo tiene el carné caducado. Las normas son las normas, también para el admin.' } }
  const leftRef = useRef(99)
  const timers = useRef([])
  const later = (fn, ms) => { timers.current.push(setTimeout(fn, ms)) }
  const S = useRef({ score: 0, inOk: 0, outOk: 0, why: 0, ko: 0, streak: 0, best: 0, seen: 0, members: 1, log: [], pablo: 'no llegó' })

  useEffect(() => () => timers.current.forEach(clearTimeout), [])
  useEffect(() => {
    if (!started) return
    timers.current.forEach(clearTimeout); timers.current = []
    setIntro(true); setIdx(0); setMarks([]); setRes(null); setHit(null); setBook(false); setAlarm(null)
    alarmQ.current = [...ALARM_AT[ph]]
    setSay({ t: PHASES[ph].say, mood: null, id: Date.now() })
    if (ph > 0) sfx.level()
  }, [started, ph])

  const PT = TIMES[ph]
  const left = useClock(PT, started && !intro && !end && !chat, !!(res || hit || book), ph, () => {
    if (ph < 2) { setPh(ph + 1); return }
    const s = S.current
    const acc = s.seen ? (s.inOk + s.outOk) / s.seen : 0
    timers.current.forEach(clearTimeout); timers.current = []
    setRes(null); setHit(null); setBook(false); setAlarm(null)
    if (s.bribed) { s.score = Math.max(0, s.score - s.bribed - 200); s.ko++; setScore(s.score) }
    setChat(buildChat(s.log, acc))
    sfx.end()
  })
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
      rows: [['Entradas bien decididas 🚪', s.inOk], ['Expedientes bien resueltos 📁', s.outOk], ['Motivos señalados 🔍', s.why], ['Alarmas de Pablo apagadas ⏰', s.alarms || 0], ['Pablo sin carné 🚬', s.pablo], ...(s.leo ? [['Leo, bienvenido 👶', '+200 💙']] : []), ...(s.bribed ? [['Bizum de Juan 💸', `−${s.bribed + 200} (era falso)`]] : []), ['Fallos', s.ko], ['Mejor racha 🔥', s.best]],
    })
  }

  const queue = queues.current[ph]
  const c = pablo === 1 ? pabloCase.current : queue[idx % queue.length]
  // ?bot=1 en la demo: expone el caso actual para pruebas automáticas
  if (typeof window !== 'undefined' && /[?&]bot=1/.test(location.search)) window.__gp = { c, ph, intro, res, next, chat: !!chat, alarm }

  function mark(id) {
    if (res || hit || intro || end) return
    sfx.tap()
    setMarks(m => m.includes(id) ? m.filter(x => x !== id) : [...m, id])
  }

  function next() {
    timers.current.forEach(clearTimeout); timers.current = []
    setRes(null); setHit(null); setMarks([]); setIdx(i => i + 1)
    // El último en llegar es Pablo, con el carné caducado
    if (pablo === 1) setPablo(2)
    else if (pablo === 0 && ph === 2 && leftRef.current <= 20) setPablo(1)
    // ¿Toca alarma de Pablo?
    const q = alarmQ.current, el = TIMES[ph] - leftRef.current
    if (q && q.length && el >= q[0] && leftRef.current > 6) { q.shift(); fireAlarm() }
  }
  // Llega Leo: cajita de música y Pablo avisa
  useEffect(() => {
    if (intro || c.tag !== 'leo') return
    setSay({ t: '¡Es Leo, el recién nacido! A este no se le piden papeles: entra siempre 💙', mood: 'happy', id: Date.now() })
    const A = audioCtx(); if (!A) return
    let t = A.currentTime + 0.2
    for (const [f, d] of NOCHE_DE_PAZ.slice(0, 8)) { if (f) note(A, f * 2, t, Math.min(0.9, d * 0.3 + 0.2), 'sine', 0.05); t += d * 0.28 }
  }, [idx, ph, intro])
  function fireAlarm() {
    alarmN.current++
    const r = alarmRng.current, n = alarmN.current
    setAlarm({ id: Date.now(), n: n * 3 + r.int(0, 2), min: Math.min(55, n * 5), name: ALARM_NAMES[Math.min(n - 1, ALARM_NAMES.length - 1)], pat: makePattern(r, Math.min(6, 3 + n)), at: Date.now() })
    setSay({ t: '¿Eso es mi alarma? Apágala tú, que yo no me entero 😴', mood: 'ok', id: Date.now() })
  }
  function solveAlarm() {
    const s = S.current, quick = Date.now() - alarm.at < 6000
    const pts = quick ? 60 : 25
    s.score += pts; s.alarms = (s.alarms || 0) + 1; setScore(s.score)
    sfx.star(); setAlarm(null)
    setBurst({ id: Date.now(), x: 50, y: 50, text: `+${pts} ⏰` })
    setSay({ t: quick ? '¿Ya? Pues me quedan otras 1.499 😴' : 'Gracias… cinco minutitos más 😴', mood: 'happy', id: Date.now() })
  }
  function snoozeAlarm() {
    setAlarm(null); sfx.tap()
    const el = TIMES[ph] - leftRef.current
    alarmQ.current = [el + 7, ...(alarmQ.current || [])].sort((a, b) => a - b)
    setSay({ t: 'Eso, eso, pospón… total, va a volver a sonar 😴', mood: 'happy', id: Date.now() })
  }

  // Coger un sello: baja, golpea el papel (sonido) y se decide
  function pressStamp(allow) {
    if (res || hit || intro || end || chat || book || alarm) return
    if (c.tag === 'leo') { setHit(allow ? 'yes' : 'no'); later(() => { stampSound(); decide(true) }, 170); return }
    setHit(allow ? 'yes' : 'no')
    later(() => { stampSound(); decide(allow) }, 170)
  }

  function decide(allow) {
    const s = S.current
    if (c.bribe && allow) { // acepta el soborno: parece que gana… hasta el final
      s.score += c.bribe; s.bribed = c.bribe; s.seen++; s.members++
      s.log.push({ c, allow, ok: false })
      setScore(s.score)
      setBurst({ id: Date.now(), x: 25, y: 80, text: `+${c.bribe} 💸` })
      setSay({ t: `${c.person.name}: «Ya te ha llegado, ¿eh? Tú no has visto nada» 😉`, mood: 'sly', id: Date.now() })
      setRes({ ok: true, allow, bonus: 0, isOut: false, why: '' })
      later(() => { ding(); setToast({ id: Date.now(), t: `${c.person.name} se ha unido al grupo` }) }, 650)
      later(() => setHit(null), 420)
      later(next, 1700)
      return
    }
    const isOut = c.kind === 'out'
    const shouldAllow = isOut ? !c.mustGo : c.bad.length === 0
    const ok = allow === shouldAllow
    const before = s.score
    let bonus = 0
    s.seen++
    s.log.push({ c, allow, ok })
    const admin = c.tag === 'admin'
    const why = shouldAllow
      ? (isOut ? `${c.person.name} no había hecho nada malo. Se tenía que quedar.` : 'Tenía todo en regla. ¡Había que dejarle entrar!')
      : c.why
    if (ok) {
      const pts = 100 + 10 * Math.min(s.streak, 10)
      s.score += pts; s.streak++; s.best = Math.max(s.best, s.streak)
      if (isOut) s.outOk++; else s.inOk++
      if (!allow && marks.some(m => c.bad.includes(m))) { bonus = 50; s.score += 50; s.why++ }
      if (admin) { s.score += 300; s.pablo = 'denegado ✅' }
      if (c.tag === 'leo') { s.score += 200; s.leo = true }
      later(() => sfx.good(), 120)
      setBurst({ id: Date.now(), x: allow ? 25 : 75, y: 80, text: `+${s.score - before}` })
      if (c.tag === 'leo') { setSay({ t: '¡Bienvenido al Team Piñita, Leo! 💙 El miembro más pequeño del grupo +200', mood: 'happy', id: Date.now() }); later(() => sfx.star(), 300) }
      else if (c.bribe) setSay({ t: 'Ni con dinero. ¡Así me gusta, incorruptible! 💪', mood: 'happy', id: Date.now() })
      else if (admin) setSay({ t: '…Vale, vale. Las normas son las normas. Mañana renuevo el carné 🙄 +300', mood: 'sad', id: Date.now() })
      else setSay({ t: !allow ? `✅ ${why}${bonus ? ' ¡Y con el motivo señalado! +50 🔍' : ''}` : GOOD[(Math.random() * GOOD.length) | 0], mood: 'happy', id: Date.now() })
    } else {
      s.score = Math.max(0, s.score - 80); s.ko++; s.streak = 0
      later(() => sfx.bad(), 120)
      if (admin) s.pablo = 'colado 🙈'
      setSay({ t: admin ? '¡Enchufismo! Que tengo el carné caducado y me has dejado pasar 😏' : BAD[(Math.random() * BAD.length) | 0], mood: admin ? 'happy' : 'angry', id: Date.now() })
    }
    if (allow && !isOut) s.members++
    if (!allow && isOut) s.members--
    setScore(s.score); setStreak(s.streak)
    setRes({ ok, allow, bonus, isOut, why })
    const name = c.person.name
    later(() => {
      if (allow || isOut) ding()
      setToast({ id: Date.now(), t: isOut ? (allow ? `${name} sigue en el grupo` : `Pablo ha eliminado a ${name}`) : allow ? `${name} se ha unido al grupo` : `${name} se queda fuera` })
    }, 650)
    later(() => setHit(null), 420)
    // Si aciertas, sigue solo; si fallas, se explica y esperas a tocar (o 6 s)
    later(next, ok ? 1500 : 6000)
  }

  if (!started) return (
    <Ready title={theme.gameName || 'El portero del grupo'} icon={<Face look={PABLO.look} mood="happy" size={92} />} variant="gp" music="estudio" stay={false} cover={{ bg: boothSrc(), heroes: [{ src: personSrc(fill(PABLO.look), 'happy'), h: 98, z: 2 }], tint: ['#ffd98a', '#8a2440'], by: 'El juego de Pablo', time: '4:30 min', props: ['🚪', '📱', '🪪'] }} onGo={() => setStarted(true)}>
      <p>Pablo, el que gestiona las entradas y salidas del grupo, <b>nos ha echado a todos sin querer</b>. Ahora tú eres el portero.</p>
      <p><b>3 turnos (unos 4 minutos y medio)</b> con música de oficina navideña 🎶: mira los papeles y usa el sello <b className="gp-g">APROBADO</b> o <b className="gp-r">DENEGADO</b>. Las normas cambian en cada turno.</p>
      <p>Acierto <b>+100</b> y extra por racha 🔥. Fallo <b>−80</b>. Si deniegas tocando antes el dato que falla, <b>+50</b>. El reloj se para mientras lees las normas 📖.</p>
    </Ready>
  )

  const P = PHASES[ph]
  const isOut = c.kind === 'out'
  const mood = res ? (isOut ? (res.allow ? 'happy' : 'sad') : (res.allow ? 'happy' : c.impostor || c.tag === 'stranger' ? 'angry' : 'sad')) : c.impostor ? 'sly' : 'ok'
  const isLeo = c.tag === 'leo'
  const yesL = isLeo ? '¡BIENVENIDO!' : isOut ? 'SE QUEDA' : 'APROBADO', noL = isLeo ? '¡BIENVENIDO!' : isOut ? 'EXPULSADO' : 'DENEGADO'
  const claim = isOut ? `EXPEDIENTE DE ${c.person.name.toUpperCase()}` : `DICE SER: ${c.person.name.toUpperCase()}${c.tag === 'ex' ? ' (EX)' : ''}`
  return (
    <Scene variant="gp" className="gp">
      <HUD left={intro ? PT : left} total={PT} score={score} extra={<>
        {streak >= 2 ? <span className="pill fire">🔥 x{streak}</span> : <span className="pill">{ph + 1}/3</span>}
        <button className="pill gp-bookbtn" onPointerDown={(e) => { e.stopPropagation(); if (!intro && !res && !hit && !alarm) setBook(true) }}>📖</button>
      </>} />
      {intro ? (
        <div className="gp-intro">
          <div className="gp-intro-top"><Face look={PABLO.look} mood="ok" size={64} /><div className="gp-ibub"><small>PABLO · ADMIN</small>{P.say}</div></div>
          <small className="gp-turn">TURNO {ph + 1} DE 3</small>
          <h2>{P.name}</h2>
          <ul className="gp-rules">{RULES[ph].map((x, i) => <li key={i} className={x.isNew ? 'new' : ''}><span>{x.i}</span>{x.t}</li>)}</ul>
          {ph > 0 && <small className="gp-tip">…y siguen valiendo las normas de antes (📖)</small>}
          {ph === 1 && <div className="gp-stamp-ex"><img src={stampSrc('ok')} width="50" height="50" alt="" /><span>Sello bueno: <b>verde, PABLO · ADMIN</b></span></div>}
          {ph === 2 && <div className="gp-stamp-ex"><span>En los expedientes, los sellos cambian: <b className="gp-g">SE QUEDA</b> o <b className="gp-r">EXPULSADO</b></span></div>}
          <button className="r2-play gp-go" onClick={() => { sfx.go(); setIntro(false) }}>¡Entendido! Abrir ventanilla</button>
          <small className="gp-tip">Puedes ver el censo y las normas en 📖 (el reloj se para)</small>
        </div>
      ) : (<>
        <div className={`gp-booth ${isLeo ? 'leo' : ''}`} style={{ backgroundImage: `url("${boothSrc()}")` }}>
          <div className="gp-cal"><small>HOY</small><b>{fmt(t0).slice(0, 5)}</b><i>{fmt(t0).slice(6)}</i></div>
          <div className="gp-members">👥 {S.current.members}</div>
          {isLeo && <div className="gp-hearts" aria-hidden>{['💙', '⭐', '🍼', '💙', '✨', '💛', '💙', '⭐'].map((h, i) => <i key={i} style={{ left: `${8 + i * 12}%`, animationDelay: `${i * 0.35}s` }}>{h}</i>)}</div>}
          <div key={idx} className={`gp-who ${res ? (isOut ? (res.allow ? 'stay' : 'kick') : res.allow ? 'in' : 'out') : ''}`}>
            <Face look={c.face} mood={mood} size={92} />
          </div>
          <div key={'h' + idx} className="gp-hi"><small>{claim}</small>{c.hi}</div>
            {res && !res.ok && (
              <button className="gp-err" onPointerDown={(e) => { e.preventDefault(); next() }}>
                <b>❌ ¡Te has equivocado!</b>
                <span>{res.why}</span>
                <small>Toca para seguir ▶</small>
              </button>
            )}
        </div>
        <div className="gp-admin">
          <Face look={PABLO.look} mood={say.mood || 'ok'} size={40} />
          <div className="gp-say" key={say.id}><small>PABLO</small>{say.t}</div>
        </div>
        <div className={`gp-desk ${res ? (res.ok ? 'ok' : 'bad') : ''}`}>
          <Docs key={ph + '-' + idx} c={c} marks={marks} onMark={mark} t0={t0} reveal={res ? c.bad : []} />
          {res && <div className={`gp-ink ${isLeo ? 'leo' : res.allow ? 'yes' : 'no'}`} key={'ink' + idx}><span>{res.allow ? yesL : noL}</span></div>}
          {toast && <div className="gp-toast" key={toast.id}>{toast.t}</div>}
        </div>
        <div className={`gp-tray ${res || hit ? 'busy' : ''}`}>
          <Stamp kind={isLeo ? 'yes leo' : 'yes'} label={yesL} hit={hit === 'yes'} onUse={() => pressStamp(true)} />
          <div className="gp-pad" aria-hidden />
          <Stamp kind={isLeo ? 'yes leo' : 'no'} label={noL} hit={hit === 'no'} onUse={() => pressStamp(false)} />
        </div>
        {burst && <Burst key={burst.id} x={burst.x} y={burst.y} text={burst.text} />}
        {alarm && <AlarmPhone key={alarm.id} alarm={alarm} onSolve={solveAlarm} onSnooze={snoozeAlarm} />}
        {book && <RuleBook ph={ph} onClose={(e) => { e?.stopPropagation?.(); setBook(false) }} />}
      </>)}
      {chat && !end && <GroupChat msgs={chat} members={S.current.members} onDone={finish} />}
      {end && <Summary title={end.title} rows={end.rows} total={end.total} onDone={() => onFinish(end.total)} />}
    </Scene>
  )
}
