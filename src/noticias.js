import { corto } from './casino'
import { faceKey } from './caras'
import { comodinesDe, dayPodium, listNames, previa } from './liga'
import { CON_NOMBRE, DON, SUELTAS } from './noticiasVoz'

// PiñaNews: el guion de cada edición. Se escribe solo con lo que manda get_noticias (casino y deportes de una jornada cerrada) y get_board (juegos y ranking).
// El mismo día da siempre el mismo guion, así que en todos los móviles se ve el mismo telediario. No guarda nada.
export const SECCIONES = { inicio: 'Titulares', juegos: 'Juegos', casino: 'Casino', deportes: 'Deportes', novedades: 'Novedades', fin: 'Cierre' }
const REGALO = 5 // hasta qué puesto hay regalo
const EN = { traga: 'en la tragaperras', ruleta: 'en la ruleta', blackjack: 'al blackjack', poker: 'al póker', carreras: 'en las carreras', futbol: 'en el fútbol', bingo: 'en el bingo', apuestas: 'apostando a la liga', retos: 'en los retos', ajedrez: 'al ajedrez' }
export const MESA = { traga: ['🎰', 'Tragaperras'], ruleta: ['🎡', 'Ruleta'], blackjack: ['♠️', 'Blackjack'], poker: ['🃏', 'Póker'], carreras: ['🏁', 'Carreras'], futbol: ['⚽', 'Fútbol'], bingo: ['🎱', 'Bingo'], apuestas: ['🔮', 'Apuestas'], retos: ['⚔️', 'Retos'], ajedrez: ['♟️', 'Ajedrez'], pinball: ['🕹️', 'Piñaball'] }
export const num = (n) => Math.abs(n).toLocaleString('es-ES', { useGrouping: 'always' })
const reloj = (s) => (s >= 3600 ? `${Math.floor(s / 3600)}:${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`)
const pl = (n, uno, mas) => `${num(n)} ${n === 1 ? uno : mas}`
const APOSTO = { gana: (a) => `${a} ganaba la jornada`, podio: (a) => `${a} subía al podio`, duelo: (a, b) => `${a} quedaba por delante de ${b}`, ultimo: (a) => `${a} cerraba la tabla`, olvida: (a) => `${a} se olvidaba de jugar` }

// Una frase que se dice en voz alta: { clip, txt, don }
const di = (k, name) => (name ? { clip: `${k}-${faceKey(name)}`, txt: CON_NOMBRE[k].replaceAll('{N}', corto(name)) } : { clip: k, txt: SUELTAS[k] || DON[k], don: k in DON })

// Los comodines que entraron con esa jornada, sumados por persona: cada cual puede gastar varios
const conComodin = (b, day) => Object.values(comodinesDe(b, day).reduce((a, x) => ({ ...a, [x.name]: { name: x.name, points: (a[x.name]?.points || 0) + x.points } }), {})).sort((x, y) => y.points - x.points)

// Cómo estaba la liga al cerrar esa jornada y cómo estaba la víspera
function tabla(b, dia) {
  let l = b.ranking; const i = b.days.findIndex((d) => d.day === dia)
  for (const d of b.days.slice(0, i)) l = previa(l, d, comodinesDe(b, d))
  const pon = (x) => x.map((p, k) => ({ name: p.name, emoji: p.emoji, total: p.total, place: k + 1 })) // el mismo orden que el ranking de la app: a igualdad de puntos, quien haya ganado más juegos
  const primera = i === b.days.length - 1, pos = primera ? null : Object.fromEntries(pon(previa(l, b.days[i], comodinesDe(b, b.days[i]))).map((p) => [p.name, p.place]))
  return { list: pon(l).map((p) => ({ ...p, antes: pos ? pos[p.name] : p.place })), primera }
}

export function guion(n, b, novedades = []) {
  const { casino: c, deportes: d } = n.datos, day = b?.days.find((x) => x.day === n.dia), k = Math.round(Date.parse(`${n.dia}T12:00:00Z`) / 864e5)
  const var_ = (raiz, cuantas, mas = 0) => `${raiz}${1 + ((k + mas) % cuantas)}`
  const de = (id) => n.gente.find((p) => p.id === id)?.name || '¿?', N = (id) => corto(de(id))
  const planos = [], tit = [], teletipo = [], sumario = {} // lo que se adelanta de cada sección al empezar
  const plano = (sec, tipo, frases, titulo, sub, datos) => planos.push({ sec, tipo, frases, titulo, sub, ...datos })

  if (day) {
    const pod = dayPodium(day), ganan = pod.filter((p) => p.place === 1), t = tabla(b, n.dia), l = t.list.filter((p) => p.total > 0), top = l[0]
    if (ganan.length) {
      const quien = listNames(ganan.map((p) => corto(p.name))), seg = pod.find((p) => p.place > 1), dif = seg && ganan[0].total - seg.total
      sumario.juegos = ganan.length > 1 ? 'tempate' : 'tpodio'
      tit.push({ sec: 'juegos', who: ganan[0].name, t: ganan.length > 1 ? `Empate: ${quien}` : `${quien} gana la jornada` })
      plano('juegos', 'podio', [di(var_('jue', 3)), ganan.length > 1 ? di('empate') : di(var_('gana', 3), ganan[0].name)], `${quien} ${ganan.length > 1 ? 'empatan en lo más alto' : 'gana la jornada'}`,
        `${pl(ganan[0].total, 'punto', 'puntos')}${seg ? `, ${num(dif)} más que ${corto(seg.name)}` : ''}`, { pod, juegos: [day.title, day.title2].filter(Boolean) })
    }
    if (top) {
      const era = l.find((p) => p.antes === 1), cambia = !t.primera && top.antes > 1
      const entra = t.primera ? null : l.find((p) => p.place <= REGALO && p.antes > REGALO && p !== top), sube = l.filter((p) => p.antes - p.place >= 2 && p !== top).sort((x, y) => y.antes - y.place - (x.antes - x.place))[0], baja = l.filter((p) => p.place - p.antes >= 2).sort((x, y) => y.place - y.antes - (x.place - x.antes))[0]
      if (cambia) sumario.juegos = 'tnuevo'
      const quieta = !t.primera && l.every((p) => p.place === p.antes)
      const otra = quieta ? di('quieta') : entra ? di('regalo', entra.name) : sube ? di(var_('sube', 2), sube.name) : baja ? di(var_('baja', 2), baja.name) : null
      const mueve = [sube && `${corto(sube.name)} sube ${sube.antes - sube.place}`, baja && `${corto(baja.name)} baja ${baja.place - baja.antes}`].filter(Boolean)
      plano('juegos', 'tabla', [cambia ? di('nuevo', top.name) : di(var_('lider', 2), top.name), otra].filter(Boolean), cambia ? `${corto(top.name)} le quita el liderato a ${corto(era?.name || l[1].name)}` : `${corto(top.name)} lidera con ${num(top.total)} puntos`,
        mueve.length ? `${mueve.join(' · ')}` : quieta ? 'Nadie cambia de puesto' : l[1] ? `Le saca ${num(top.total - l[1].total)} a ${corto(l[1].name)}` : '', { list: t.list, regalo: REGALO, comodin: conComodin(b, day).map((x) => ({ who: x.name, n: x.points })) })
      // El pique: dos seguidos con muy poca distancia. Pesan más el liderato y el último puesto con regalo, y cada día se mira por otro lado si hay varios igual de apretados
      const piques = l.slice(0, -1).map((p, i) => ({ a: p, b: l[i + 1], i, dif: p.total - l[i + 1].total })).map((x) => ({ ...x, peso: x.dif * (x.i === 0 || x.i === REGALO - 1 ? 0.5 : 1) + (x.i > 8 ? 4 : 0) + ((x.i * 7 + k) % 5) * 0.6 })).sort((x, y) => x.peso - y.peso)
      const p = piques[0]
      if (sumario.juegos === 'tpodio' && p?.dif <= 5 && p.i < REGALO) sumario.juegos = 'tpique' // «máxima igualdad», solo si es arriba
      else if (sumario.juegos === 'tpodio' && quieta) delete sumario.juegos // esa frase dice que la tabla se mueve
      if (p) plano('juegos', 'pique', [di(var_('pique', 3)), di('va', p.a.name), di('vb', p.b.name)], p.dif ? `${pl(p.dif, 'punto', 'puntos')} entre ${corto(p.a.name)} y ${corto(p.b.name)}` : `${corto(p.a.name)} y ${corto(p.b.name)}, empate a ${num(p.a.total)}`,
        p.i === 0 ? 'Se juegan el liderato' : p.i === REGALO - 1 ? 'Se juegan el último regalo' : `Se juegan el ${p.a.place}.º puesto`, { a: p.a, b: p.b })
    }
    const pleno = (day.results || []).filter((r) => r.q_pts >= 2 * (day.trivia?.length || 3) && r.q_pts > 0).map((r) => corto(r.name))
    if (pleno.length) teletipo.push(`Pleno en el trivial: ${listNames(pleno)}`)
    const faltan = (day.results || []).filter((r) => !r.played && !r.played2 && !r.answered && !r.q_pts).map((r) => corto(r.name))
    const cm = conComodin(b, day)
    if (cm.length) teletipo.unshift(`Con el comodín suman ${listNames(cm.map((x) => `${corto(x.name)} (+${x.points})`))}`)
    if (faltan.length) teletipo.push(`Sin noticias de ${listNames(faltan)}: jornada en blanco`)
  }

  // El Salón: el sudoku de esa jornada y, si cae, el récord del 2048
  const sa = n.datos.salon || {}, su = sa.sudoku || [], dm = sa.dosmil
  if (su.length || dm?.record) plano('juegos', 'salon', [su.length && di('sudoku', de(su[0].who)), dm?.record && di('dosmil', de(dm.who))].filter(Boolean),
    su.length ? `${N(su[0].who)}, ${reloj(su[0].secs)} en el sudoku` : `${N(dm.who)}, récord en el 2048`, dm ? `${dm.record ? 'Récord en el 2048' : 'Lo mejor en el 2048'}: ${N(dm.who)}, ${num(dm.n)}` : '',
    { sudoku: su.map((x) => ({ who: de(x.who), t: reloj(x.secs), puesto: x.puesto })), dosmil: dm && { who: de(dm.who), n: dm.n, ficha: dm.ficha, record: dm.record } })
  for (const x of (sa.ajedrez || []).slice(-3)) teletipo.push(x.tablas ? `Ajedrez: tablas entre ${N(x.a)} y ${N(x.b)}` : `Ajedrez: ${N(x.a)} gana a ${N(x.b)}`)

  if (c.veces > 0) {
    const rico = c.neto[0], pobre = c.neto[c.neto.length - 1], bote = c.bote?.[0], esBote = bote && bote.who === rico.who
    plano('casino', 'duplex', [di(var_('cas', 3)), di(`don${(c.puesto >= 25000 ? 1 : c.puesto >= 6000 ? 3 : 5) + (k % 2)}`)], `${num(c.puesto)} piñitas sobre la mesa`, `${pl(c.veces, 'jugada', 'jugadas')} de ${pl(c.gente, 'persona', 'personas')}`, { mesas: c.mesas.slice(0, 5) })
    sumario.casino = bote ? 'tbote' : 'tcasino'
    if (rico.n > 0) {
      tit.push({ sec: 'casino', who: de(rico.who), t: `${N(rico.who)} gana ${num(rico.n)} en el casino` })
      plano('casino', 'gana', [di('gracias'), esBote && di('bote', de(rico.who)), di(var_('rico', 2), de(rico.who))].filter(Boolean), `${N(rico.who)} gana ${num(rico.n)} piñitas`, esBote ? `Con un bote de ${num(bote.n)} en la ruleta` : rico.en ? `Sobre todo, ${EN[rico.en]}` : pl(rico.veces, 'jugada', 'jugadas'), { who: de(rico.who), n: rico.n })
    }
    if (pobre.n <= -30) plano('casino', 'pierde', [di(var_('pobre', 2), de(pobre.who))], `${N(pobre.who)} pierde ${num(pobre.n)} piñitas`, pobre.en ? `Sobre todo, ${EN[pobre.en]}` : pl(pobre.veces, 'jugada', 'jugadas'), { who: de(pobre.who), n: pobre.n })
    // Una más, la más sonada de lo que quede: otro bote, una apuesta con olfato o el golpe de la jornada
    const o = c.olfato, g = c.golpe, bien = o && o.payout - o.stake >= 60
    if (bote && !esBote) plano('casino', 'gana', [di('bote', de(bote.who))], `${N(bote.who)} revienta el bote`, `${num(bote.n)} piñitas de una vez, en la ruleta`, { who: de(bote.who), n: bote.n })
    else if (bien) plano('casino', 'gana', [di('olfato', de(o.who))], `${N(o.who)} apuesta ${num(o.stake)} y cobra ${num(o.payout)}`, o.target === o.who ? 'Apostó a su propio favor' : `Dijo que ${APOSTO[o.kind](N(o.target), o.rival && N(o.rival))}`, { who: de(o.who), n: o.payout - o.stake })
    else if (g && (g.who !== rico.who || g.n < rico.n)) plano('casino', 'gana', [di('golpe', de(g.who))], `${N(g.who)} gana ${num(g.n)} de una vez`, `El golpe de la jornada, ${EN[g.juego]}`, { who: de(g.who), n: g.n })
    if (bote && !esBote) { if (bien) teletipo.push(`${N(o.who)} apostó ${num(o.stake)} y cobró ${num(o.payout)}`) } else for (const x of (c.bote || []).slice(1, 3)) teletipo.push(`También reventó el bote ${N(x.who)}: ${num(x.n)}`)
    if (g) teletipo.push(`Golpe de la jornada: ${N(g.who)}, ${num(g.n)} ${EN[g.juego]}`)
    for (const m of c.mesas.slice(0, 3)) teletipo.push(`${MESA[m.juego][1]}: ${pl(m.veces, 'jugada', 'jugadas')}`)
    const fuera = n.gente.filter((p) => !c.neto.some((x) => x.who === p.id)).map((p) => corto(p.name))
    if (fuera.length && fuera.length <= 5) teletipo.push(`${listNames(fuera)}: sin actividad en el casino`)
  } else plano('casino', 'vacio', [di('vacio')], 'El casino, sin actividad', 'Ni una piñita sobre la mesa')

  const gp = d.gp?.podio?.length && d.gp, fu = d.furbo?.copa && d.furbo, ca = !gp && d.carrera?.podio?.length && d.carrera, prim = () => (planos.some((p) => p.sec === 'deportes') ? [] : [di(var_('dep', 3))])
  if (gp || ca) {
    const pod = (gp || ca).podio, who = de(pod[0])
    if (gp) sumario.deportes = 'tgp'
    if (gp) tit.push({ sec: 'deportes', who, t: `${corto(who)} gana el Gran Premio` })
    plano('deportes', 'motor', [...prim(), ...(fu ? [di('motor')] : []), di(gp ? 'gp' : 'carrera', who)], gp ? `${corto(who)} gana el Gran Premio` : `${corto(who)} gana la carrera más jugada`,
      gp?.bote ? (gp.para.length ? `Bote de ${num(gp.bote)} piñitas para ${listNames(gp.para.map(N))}` : `Nadie acierta el bote: ${num(gp.bote)} piñitas que siguen en juego`) : pod[1] ? `${N(pod[1])} llega en segundo lugar` : '', { pod: pod.map(de), gp: !!gp })
  }
  if (ca) teletipo.push(`La carrera más jugada: ${pl(ca.apuestas, 'apuesta', 'apuestas')} y ${pl(ca.aciertos, 'acierto', 'aciertos')}`)
  if (fu) {
    const [x, y] = fu.final || [], m = fu.marcador, gana = de(fu.copa), otro = fu.copa === x ? y : x, goles = m && (fu.copa === x ? m : [m[1], m[0]])
    sumario.deportes = 'tcopa'
    tit.push({ sec: 'deportes', who: gana, t: `La Piñampions es de ${corto(gana)}` })
    plano('deportes', 'copa', [...prim(), di('furbo'), di('copa', gana)], `${corto(gana)} levanta la Piñampions`, goles && otro ? `${goles[0]} a ${goles[1]} contra ${N(otro)}${goles[0] === goles[1] ? ', en los penaltis' : ''}` : 'Campeonato de clubes', { who: gana, otro: otro && de(otro), goles, clubes: fu.clubes })
    if (fu.liga || fu.pichichi) plano('deportes', 'liga', [fu.liga && di('liga', de(fu.liga)), fu.pichichi && di('pichi', de(fu.pichichi.who))].filter(Boolean), fu.liga ? `${N(fu.liga)} gana la liga del día` : 'La liga del día', fu.pichichi ? `Pichichi: ${N(fu.pichichi.who)}, con ${pl(fu.pichichi.n, 'gol', 'goles')}` : '', { liga: fu.liga && de(fu.liga), pichi: fu.pichichi && { who: de(fu.pichichi.who), n: fu.pichichi.n } })
  }
  if (d.top) plano('deportes', 'gana', [...prim(), di('apu', de(d.top.who))], `${N(d.top.who)} gana ${num(d.top.n)} con el deporte`, `${pl(d.apuestas, 'apuesta', 'apuestas')} de ${pl(d.gente, 'persona', 'personas')}`, { who: de(d.top.who), n: d.top.n })
  if (!planos.some((p) => p.sec === 'deportes')) plano('deportes', 'sofa', [di('nodep')], 'Jornada de descanso', 'Sin competición oficial')

  if (novedades.length) plano('novedades', 'novedades', [di(var_('nov', 2))], novedades.length > 1 ? `${num(novedades.length)} novedades en la app` : novedades[0].nombre || novedades[0].t, novedades.length > 1 ? listNames(novedades.map((x) => x.nombre || x.t)) : 'Ya está dentro', { cosas: novedades.slice(0, 3) })

  const titulares = ['juegos', 'casino', 'deportes'].flatMap((s) => tit.filter((x) => x.sec === s).slice(-1))
  planos.unshift({ sec: 'inicio', tipo: 'cabecera', frases: [] }, { sec: 'inicio', tipo: 'titulares', frases: [di(var_('hola', 3)), ...[sumario.juegos, sumario.deportes, sumario.casino].filter(Boolean).slice(0, 2).map((x) => di(x))], titulo: 'En esta edición', sub: '', titulares })
  plano('fin', 'fin', [di(var_('fin', 3))], 'Hasta la próxima edición', 'Cada noche, a las 22:30')
  return { dia: n.dia, planos, titulares, teletipo: teletipo.length ? teletipo : ['Sin más novedades en la redacción'] }
}
export const secciones = (g) => [...new Set(g.planos.map((p) => p.sec))]
