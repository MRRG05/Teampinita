// Servidor de mentira del ensayo del impostor (/?impostor=1): las mismas reglas que 070_impostor.sql y 100_impostor_parar.sql, en la memoria del móvil. Los demás
// se apuntan, dan pistas y votan solos. Estas palabras son solo del ensayo: las de verdad están en la base de datos.
const PALABRAS = [
  ['El roscón de Reyes', 'Navidad', ['sorpresa', 'nata', 'haba', 'enero', 'redondo', 'corona', 'fruta', 'desayuno', 'trampa', 'figurita']],
  ['Los churros', 'Comida y bebida', ['aceite', 'domingo', 'resaca', 'chocolate', 'madrugada', 'papelón', 'rueda', 'Feria', 'mojar', 'azúcar']],
  ['El karaoke', 'Planes', ['vergüenza', 'micro', 'desafinar', 'Bisbal', 'pantalla', 'valiente', 'copas', 'dúo', 'letra', 'aplausos']],
  ['La playa', 'Sitios', ['arena', 'sombrilla', 'agosto', 'crema', 'nevera', 'cola', 'toalla', 'levante', 'chiringuito', 'medusa']],
  ['El paraguas', 'Cosas', ['olvido', 'viento', 'bar', 'negro', 'gotas', 'abrir', 'invierno', 'perdido', 'mango', 'charco']],
  ['Titanic', 'Cine, tele y música', ['tabla', 'llorar', 'hielo', 'lujo', 'orquesta', 'noventa', 'largo', 'proa', 'frío', 'violines']],
]
const DISIMULO = ['clásico', 'depende', 'familia', 'grande', 'me encanta', 'de siempre', 'mucha gente', 'recuerdos', 'caro', 'verano', 'fiesta', 'antiguo']
const al = (a) => a[Math.floor(Math.random() * a.length)], barajar = (a) => a.map((x) => [Math.random(), x]).sort((x, y) => x[0] - y[0]).map((x) => x[1])
const clave = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/^(el|la|los|las) /, '').trim()

export function servidorImpostor({ gente, ME, papel }) {
  let g = null, id = 0, ult = null, tms = [], mias = []
  const puntos = new Map(), usadas = [], fallo = (t) => { throw new Error(t) }, p = (q) => g.p.find((x) => x.id === q), sube = () => { g.v++; bots() }
  const luego = (f, ms) => { const q = g, v = g.v; tms.push(setTimeout(() => { if (g === q && (f.libre || g.v === v)) f() }, ms)) }
  const orden = () => { g.p.forEach((x) => { x.orden = null }); barajar(g.p.filter((x) => !x.fuera)).forEach((x, i) => { x.orden = i + 1 }); g.turno = g.escrito ? g.p.find((x) => x.orden === 1).id : null }
  const sigue = () => { const o = p(g.turno).orden; g.turno = g.p.filter((x) => x.orden > o).sort((a, b) => a.orden - b.orden)[0]?.id ?? null }
  const ronda = () => { g.estado = 'pistas'; g.ronda++; g.vuelta++; g.adivina = null; orden() }
  const acaba = (quien) => {
    g.estado = 'fin'; g.ganan = quien; g.turno = g.adivina = null
    g.p.forEach((x) => { x.pts = x.imp ? (quien === 'impostor' ? 3 : 0) : g.rondas.flatMap((r) => r.votos).filter((v) => v.p === x.id && p(v.a).imp).length + (quien === 'grupo' ? 1 : 0); const m = puntos.get(x.id) || { pts: 0, n: 0 }; puntos.set(x.id, { pts: m.pts + x.pts, n: m.n + 1 }) })
  }
  const votan = () => g.p.filter((x) => !(x.imp && x.fuera))
  const recuento = () => {
    const c = {}; g.votos.forEach((v) => { c[v.a] = (c[v.a] || 0) + 1 })
    const max = Math.max(...Object.values(c)), top = Object.keys(c).filter((k) => c[k] === max), s = top.length === 1 ? +top[0] : null, imp = s != null && p(s).imp
    if (s != null) p(s).fuera = g.ronda
    if (!imp) g.fallos++
    g.rondas.push({ r: g.ronda, sale: s, imp, at: new Date(Date.now() + 5000).toISOString(), votos: g.votos }); g.votos = []
    if (imp) { g.estado = 'adivina'; g.adivina = s } else if (g.fallos >= g.max) acaba('impostor'); else ronda()
  }
  const responde = (t) => { const x = p(g.adivina); x.intento = t; if (t && clave(t) === clave(g.w[0])) acaba('impostor'); else if (g.p.some((y) => y.imp && !y.fuera)) ronda(); else acaba('grupo') }
  const para = (q) => { g.votos = []; p(q).fuera = g.ronda; g.rondas.push({ r: g.ronda, sale: q, imp: true, para: true, at: new Date().toISOString(), votos: [] }); g.estado = 'adivina'; g.adivina = q; g.turno = null }
  const vota = (q, a) => { g.votos = [...g.votos.filter((v) => v.p !== q), { p: q, a }]; if (g.votos.length >= votan().length) recuento() }
  // Lo que hacen los demás en cada momento
  function bots() {
    if (g.estado === 'pistas' && g.turno && g.turno !== ME) luego(() => { const x = p(g.turno), ya = g.pistas.map((q) => q.t), libre = (x.imp ? DISIMULO : g.w[2]).filter((t) => !ya.includes(t)); g.pistas.push({ v: g.vuelta, p: x.id, t: al(libre.length ? libre : ['paso palabra']) }); sigue(); sube() }, 2200 + Math.random() * 1800)
    const listo = g.estado === 'pistas' && !g.turno && g.p.find((x) => x.imp && !x.fuera && x.id !== ME) // a veces, el impostor se la juega
    if (listo && Math.random() < 0.3) luego(() => { para(listo.id); sube() }, 9000)
    if (g.estado === 'votar' && !g.votando) {
      g.votando = true
      votan().filter((x) => x.id !== ME).forEach((x, i) => { const f = () => { if (g.estado !== 'votar') return; const ops = g.p.filter((y) => !y.fuera && y.id !== x.id), mal = ops.filter((y) => y.imp); vota(x.id, (!x.imp && mal.length && Math.random() < 0.5 ? al(mal) : al(ops)).id); sube() }; f.libre = true; luego(f, 1500 + i * 900 + Math.random() * 900) })
    }
    if (g.estado !== 'votar') g.votando = false
    if (g.estado === 'adivina' && g.adivina !== ME) luego(() => { responde(Math.random() < 0.3 ? g.w[0] : al(PALABRAS)[0]); sube() }, 13000)
  }
  const nImp = () => Math.min(Math.max(1, Math.floor((g.p.length - 1) / 3)), g.quiero || (g.p.length >= 8 ? 2 : 1))
  const nueva = (ids, op) => { g = { id: ++id, v: 1, estado: 'sala', escrito: true, ayuda: true, quiero: 0, ronda: 1, vuelta: 1, turno: null, adivina: null, fallos: 0, max: 2, rondas: [], pistas: [], votos: [], p: ids.map((q) => ({ id: q })), ...op } }
  const MANDO = {
    opciones: (a) => { if ('escrito' in a) g.escrito = a.escrito; if ('ayuda' in a) g.ayuda = a.ayuda; if ('n_imp' in a) g.quiero = a.n_imp },
    empezar: () => {
      if (g.p.length < 3) fallo('Hacen falta al menos 3 personas')
      const libres = PALABRAS.filter((w) => !usadas.includes(w)), n = nImp(), quiere = papel(); g.w = al(libres.length ? libres : PALABRAS); usadas.push(g.w)
      const cand = barajar(g.p.map((x) => x.id).filter((q) => q !== ME)), im = quiere === 'impostor' ? [ME, ...cand] : quiere === 'inocente' ? cand : barajar([ME, ...cand])
      g.p.forEach((x) => { x.imp = im.slice(0, n).includes(x.id) }); g.estado = 'pistas'; g.max = g.p.length <= 5 ? 1 : 2; orden()
    },
    avisar: () => { g.avisado = true }, votar: () => { g.estado = 'votar'; g.turno = null; g.votos = [] }, vuelta: () => { g.vuelta++; orden() }, saltar: sigue, cerrar: recuento, rendir: () => responde(null),
    buena: () => { g.p.forEach((x) => { const m = puntos.get(x.id); m.pts -= x.pts; m.n-- }); acaba('impostor') },
    otra: () => { ult = g; nueva(ult.p.map((x) => x.id), { escrito: ult.escrito, ayuda: ult.ayuda, quiero: ult.quiero }) }, anular: () => { g.estado = 'nula' },
  }
  const A = {
    impostor: async (con, v) => {
      if (g?.estado === 'nula') g = null
      if (!g) return { on: true, now: new Date().toISOString() }
      if (con === g.id && v === g.v) return { igual: true, mando: true, now: new Date().toISOString() }
      const fin = g.estado === 'fin', yo = p(ME)
      return structuredClone({ on: true, mando: true, now: new Date().toISOString(), juego: {
        id: g.id, v: g.v, estado: g.estado, host: ME, escrito: g.escrito, ayuda: g.ayuda, quiero: g.quiero, ronda: g.ronda, vuelta: g.vuelta, turno: g.turno, adivina: g.adivina, fallos: g.fallos, max_fallos: g.max, rondas: g.rondas, avisado: !!g.avisado,
        n_imp: g.estado === 'sala' ? nImp() : g.p.filter((x) => x.imp).length,
        gente: [...g.p].sort((a, b) => (a.orden || 99) - (b.orden || 99)).map((x) => ({ ...gente.find((q) => q.id === x.id), orden: x.orden, fuera: x.fuera, imp: fin || x.fuera ? x.imp : null, intento: x.intento, pts: fin ? x.pts : null })),
        pistas: g.pistas, votaron: g.votos.map((x) => x.p), votan: votan().length,
        yo: yo && g.estado !== 'sala' ? { imp: yo.imp, word: !yo.imp || fin ? g.w[0] : null, cat: g.ayuda || !yo.imp ? g.w[1] : null, voto: g.votos.find((x) => x.p === ME)?.a } : null,
        fin: fin ? { ganan: g.ganan, word: g.w[0], cat: g.w[1], de: null } : null,
        marcador: ['sala', 'fin'].includes(g.estado) ? [...puntos].map(([q, m]) => ({ ...gente.find((x) => x.id === q), ...m })).sort((a, b) => b.pts - a.pts) : null } })
    },
    impostorAbrir: async () => { nueva([ME]); barajar(gente.filter((x) => x.id !== ME)).slice(0, 7).forEach((x, i) => { const f = () => { if (g.estado === 'sala' && !p(x.id)) { g.p.push({ id: x.id }); g.v++ } }; f.libre = true; luego(f, 900 + i * 700) }) },
    impostorEntrar: async () => { g.p.push({ id: ME }); sube() },
    impostorSalir: async (_, q) => { g.p = g.p.filter((x) => x.id !== (q ?? ME)); sube() },
    impostorPista: async (_, t) => { if (!p(ME).imp && ` ${clave(t)} `.includes(` ${clave(g.w[0])} `)) fallo('¡Que estás diciendo la palabra! Da una pista'); if (g.pistas.some((q) => clave(q.t) === clave(t))) fallo('Esa pista ya la ha dado alguien'); g.pistas.push({ v: g.vuelta, p: ME, t }); sigue(); sube() },
    impostorVoto: async (_, a) => { vota(ME, a); sube() },
    impostorAdivina: async (_, t) => { responde(t); sube() },
    impostorParar: async () => { if (!p(ME).imp || p(ME).fuera || !['pistas', 'votar'].includes(g.estado)) fallo('Ahora no se puede parar la partida'); para(ME); sube() },
    impostorMando: async (_, que, v, arg) => { if (v !== g.v && ['vuelta', 'saltar', 'rendir', 'buena', 'otra'].includes(que)) return; const f = MANDO[que]; f(arg); sube() },
    impostorPalabras: async () => ({ total: PALABRAS.length + mias.length, grupo: mias.length, mias: [...mias] }),
    impostorPalabra: async (word, cat) => { mias.unshift({ id: Math.random(), word, cat, salio: false }) },
    impostorQuitar: async (q) => { mias = mias.filter((w) => w.id !== q) },
  }
  return A
}
