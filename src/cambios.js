import { faceKey, honorees } from './caras'
import { comodinesDe, dayPodium, listNames, previa } from './liga'
import { diaJuego } from './util'

// Qué ha cambiado en la liga en cada actualización: quién sube, a quién adelanta, quién entra en la zona de regalo.
// Sale todo de get_board y get_live, sin guardar nada. Lo usan el ranking (la animación) y el muro (las noticias).
const REGALO = 5
export const ESTRENO = Date.parse('2026-12-27T22:00:00+01:00') // desde cuándo hay pegatinas, encuestas y cotilleos en el muro. Si se mueve la tanda, se cambia aquí y ya
export const corto = (n) => n.split(' ')[0]

// De una clasificación a la siguiente: [{ name, pos, pos0, d, pasa: a quién adelanta, le: quién le adelanta }]
export function mueve(ahora, antes) {
  const p0 = Object.fromEntries(antes.map((p, i) => [p.name, i]))
  const l = ahora.map((p, i) => ({ ...p, pos: i, pos0: p0[p.name] ?? i }))
  return l.map((x) => ({ ...x, d: x.pos0 - x.pos, pasa: l.filter((y) => y.pos0 < x.pos0 && y.pos > x.pos).map((y) => y.name), le: l.filter((y) => y.pos0 > x.pos0 && y.pos < x.pos).map((y) => y.name) }))
}

// Hora de la gala de cada día. El último acaba antes: si su hora aún no ha llegado, se cuenta desde las 13:00.
const gala = (day) => { const t = Date.parse(day === '2026-12-23' ? '2026-12-24T00:00:00+01:00' : `${day}T22:00:00+01:00`); return t > Date.now() ? Date.parse(`${day}T13:00:00+01:00`) : t }

// Las actualizaciones que ha habido, de la más nueva a la más vieja: { key, at, vivo, day, list }
export function cortes(b, live) {
  const out = []
  if (live?.state === 'vivo') {
    const r = live.ranking, antes = []
    r.forEach((p, i) => { antes[i + p.move] = p })
    // si los puestos de antes no cuadran (gente sin puntos todavía), no se inventa ningún movimiento
    const ok = r.every((_, i) => antes[i])
    out.push({ key: `v${live.at}`, at: +new Date(live.at), vivo: true, list: mueve(r, ok ? antes : r) })
  }
  let list = b?.ranking || []
  ;(b?.days || []).forEach((day, i) => {
    const antes = previa(list, day, comodinesDe(b, day)), primero = i === b.days.length - 1
    out.push({ key: `d${day.day}`, at: gala(day.day), day, list: mueve(list, primero ? list : antes) })
    list = antes
  })
  return out
}

const varios = (a, n = 3) => { const c = a.map(corto); return listNames(c.length > n ? [...c.slice(0, n - 1), `${c.length - n + 1} más`] : c) }
const pl = (n, uno, mas) => (n === 1 ? uno : mas)

// Lo más sonado de una actualización, en frases cortas: [{ icon, who, t }]
export function noticias(c, max = 3) {
  const out = [], l = c.list.filter((p) => p.total > 0), lider = l[0]
  if (!lider) return out
  if (lider.d > 0) out.push({ icon: '👑', who: lider.name, t: `${corto(lider.name)} se pone en cabeza y adelanta a ${varios(lider.pasa)}` })
  const entran = l.filter((p) => p.pos < REGALO && p.pos0 >= REGALO), salen = l.filter((p) => p.pos >= REGALO && p.pos0 < REGALO)
  const sube = l.filter((p) => p.d > 0 && p !== lider).sort((x, y) => y.d - x.d)[0], juntas = entran.length === 1 && entran[0] === sube // quien más sube es quien entra: una sola frase
  if (juntas) out.push({ icon: '🎁', who: sube.name, t: `${corto(sube.name)} sube ${sube.d} ${pl(sube.d, 'puesto', 'puestos')} y entra en zona de regalo${salen.length ? `. Sale ${varios(salen.map((p) => p.name))}` : ''}` })
  else if (entran.length) out.push({ icon: '🎁', who: entran[0].name, t: `${varios(entran.map((p) => p.name))} ${pl(entran.length, 'entra', 'entran')} en zona de regalo${salen.length ? ` y ${pl(salen.length, 'sale', 'salen')} ${varios(salen.map((p) => p.name))}` : ''}` })
  if (sube && !juntas) out.push({ icon: '🚀', who: sube.name, t: `${corto(sube.name)} sube ${sube.d} ${pl(sube.d, 'puesto', 'puestos')} y adelanta a ${varios(sube.pasa)}` })
  const baja = l.filter((p) => p.d <= -3).sort((x, y) => x.d - y.d)[0]
  if (baja) out.push({ icon: '🪂', who: baja.name, t: `${corto(baja.name)} baja ${-baja.d} puestos` })
  return out.slice(0, max)
}
export const ganaDia = (day) => dayPodium(day).filter((p) => p.place === 1)

// Una frase para picar, según lo que me haya pasado a mí. n: cuál toca (cada toque, otra)
export function pique(c, me, n = 0) {
  const yo = c.list.find((p) => p.name === me.name), de = (a) => a[n % a.length]
  if (yo?.pasa.length) { const a = corto(yo.pasa[yo.pasa.length - 1]); return de([`¡Adiós, ${a}! 👋 Te veo pequeñito desde aquí`, `Perdona, ${a}, ¿ese puesto era tuyo? 😇`, `${a}, te dejo el sitio calentito 🔥`]) }
  if (yo?.le.length) { const a = corto(yo.le[0]); return de([`Disfrútalo, ${a}, que te dura poco 😏`, `${a}, ese puesto es de alquiler 🏠`, `Vale, ${a}. Ahora va en serio 😤`]) }
  const up = c.list.filter((p) => p.d > 0 && p.name !== me.name).sort((x, y) => y.d - x.d)[0]
  if (up) { const a = corto(up.name); return de([`Frena, ${a}, que te vas a marear ahí arriba 🎢`, `¿Qué has desayunado, ${a}? 🥐`, `${a}, te estoy vigilando 👀`]) }
  const top = corto(c.list.find((p) => p.name !== me.name)?.name || 'piñitas')
  return de([`${top}, ve haciendo sitio 👑`, `Mucha calma veo yo por aquí 😴`, `${top}, te estoy vigilando 👀`])
}

// Las apuestas de «¿de quién es el próximo día?» llegan como mensajes sueltos: en el muro se juntan en una sola tarjeta por día
const APUESTA = /^🔮 Mi apuesta: el (?:primer|próximo) día es de (.+)$|^🔮 Mi apuesta: el día de mañana es de (.+)$/
export const esApuesta = (body) => APUESTA.test(body)
const manana = (d) => new Date(Date.parse(`${d}T12:00:00Z`) + 86400000).toISOString().slice(0, 10)

// Lo que se pinta en el muro, en orden: { tipo: 'msg' | 'apuestas' | 'noticia', at, … }
export function hilo(msgs, cs, deQuien, otros = []) {
  const out = [], dias = {}
  for (const m of msgs) {
    const at = +new Date(m.created_at), x = m.body.match(APUESTA)
    if (!x) { out.push({ tipo: 'msg', k: m.id, at, m }); continue }
    const day = manana(diaJuego(at)), g = (dias[day] ||= { tipo: 'apuestas', k: `a${day}`, day, votos: {} })
    g.at = at; g.votos[m.name] = { por: x[1] || x[2], mine: m.mine, emoji: m.emoji } // si alguien apuesta dos veces, vale la última
  }
  for (const g of Object.values(dias)) {
    const era = deQuien[g.day]
    const son = era && honorees(era).map(faceKey), por = {}
    for (const [name, v] of Object.entries(g.votos)) (por[v.por] ||= []).push({ name, ...v })
    g.era = era; g.n = Object.keys(g.votos).length
    g.por = Object.entries(por).map(([name, gente]) => ({ name, gente, ok: !!son && son.includes(faceKey(name)) })).sort((x, y) => y.ok - x.ok || y.gente.length - x.gente.length)
    out.push(g)
  }
  const desde = msgs.length ? +new Date(msgs[0].created_at) : 0
  for (const c of cs) if (c.at >= desde && (c.day ? ganaDia(c.day).length : noticias(c).length)) out.push({ tipo: 'noticia', k: c.key, at: c.at, c })
  return [...out, ...otros.filter((x) => x.at >= desde)].sort((x, y) => x.at - y.at)
}

// Contestar a alguien: la cita va dentro del propio mensaje, en la primera línea, así no hace falta guardar nada más
const CITA = /^↩️ ([^:\n]{1,40}): «([^\n]*)»\n([\s\S]+)$/
export const leeCita = (body) => { const x = body.match(CITA); return x ? { a: x[1], cita: x[2], body: x[3] } : { body } }
export const ponCita = (m, body) => { const t = resumen(m.body).replace(/\s+/g, ' ').trim(); return `↩️ ${corto(m.name)}: «${t.length > 70 ? `${t.slice(0, 68).trim()}…` : t}»\n${body}` }

// Pegatinas y encuestas: van como mensajes normales, con una marca que el muro sabe dibujar
const PEGA = /^\[pegatina ([a-z]+) ([^\]\n]{1,40})\]$/
export const ponPegatina = (k, name) => `[pegatina ${k} ${name}]`
export const leePegatina = (body) => { const x = body.match(PEGA); return x && { k: x[1], name: x[2] } }
const ENCUESTA = /^📊 ([^\n]+)((?:\n▫️ [^\n]+){2,4})$/
export const ponEncuesta = (q, ops) => `📊 ${q.trim()}${ops.slice(0, 4).map((o) => `\n▫️ ${o.trim()}`).join('')}`
export const leeEncuesta = (body) => { const x = body.match(ENCUESTA); return x && { q: x[1], ops: x[2].split('\n▫️ ').slice(1) } }
// Cómo se nombra un mensaje al contestarlo
export const resumen = (body) => { const b = leeCita(body).body, p = leePegatina(b), e = leeEncuesta(b); return p ? `una pegatina de ${corto(p.name)}` : e ? `📊 ${e.q}` : b }

// Cotilleos para el muro con lo que la app ya tiene cargado: bote de la ruleta, «¿quién es más probable que…?» y la frase de la noche
export function chismes(casino, frase, hasta) {
  const out = [], de = (id) => casino.gente.find((p) => p.id === id)?.name
  for (const x of casino?.bote?.ult || []) if (de(x.who)) out.push({ tipo: 'chisme', k: `b${x.id}`, at: +new Date(x.at), icon: '🎰', quien: [de(x.who)], t: `revienta el bote de la ruleta y se lleva ${x.n.toLocaleString('es-ES')} piñitas` })
  const r = casino?.quien?.res, top = r?.top.filter((p) => p.pos === 1 && de(p.id)) || []
  if (top.length) out.push({ tipo: 'chisme', k: `q${r.day}`, at: Date.parse(`${r.day}T21:00:00+01:00`), icon: '🫵', quien: top.map((p) => de(p.id)), t: `${pl(top.length, 'es quien', 'son quienes')} más probable que ${r.q}, con ${top[0].n} ${pl(top[0].n, 'voto', 'votos')}` })
  for (const f of frase?.past || []) {
    const g = (f.answers || []).filter((a) => a.place === 1 && a.votes > 0)
    if (g.length && f.day <= hasta) out.push({ tipo: 'chisme', k: `f${f.day}`, at: gala(f.day) + 1, icon: '✍️', quien: g.map((a) => a.name), t: `${pl(g.length, 'escribió', 'escribieron')} la frase más votada:`, cita: f.text.replace(/_{3,}/, g[0].body) })
  }
  return out
}
