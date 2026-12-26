// Servidor de mentira del ensayo de El Lobo (/?lobo=1): las mismas reglas que 096_lobo.sql, 097_lobo_prisa.sql y 099_lobo_cupido.sql, en la memoria del móvil. Los demás eligen y votan solos.
const al = (a) => a[Math.floor(Math.random() * a.length)], barajar = (a) => a.map((x) => [Math.random(), x]).sort((x, y) => x[0] - y[0]).map((x) => x[1])
const cuenta = (a) => a.reduce((m, x) => m.set(x, (m.get(x) || 0) + 1), new Map())
const unico = (a) => { const c = [...cuenta(a)].sort((x, y) => y[1] - x[1]); return c.length && (c.length === 1 || c[0][1] > c[1][1]) ? c[0][0] : null } // el más votado, si no hay empate
const en = (ms) => new Date(Date.now() + ms).toISOString()

export function servidorLobo({ gente, ME, papel }) {
  let g = null, id = 0
  const puntos = new Map(), fallo = (t) => { throw new Error(t) }, p = (q) => g.p.find((x) => x.id === q), vivos = () => g.p.filter((x) => !x.muerto)
  const tarea = (x) => (x.rol === 'cupido' && !x.flecha ? 'cupido' : ['lobo', 'vidente'].includes(x.rol) ? x.rol : x.rol === 'bruja' && x.pociones ? 'bruja' : 'aldeano')
  const sube = () => { g.v++ }
  const luego = (f, ms) => { const q = g; setTimeout(() => { if (g === q) f() }, ms) }
  const reparto = (n) => { const l = g.quiere ? Math.min(g.quiere, Math.max(1, Math.floor((n - 1) / 3))) : n >= 12 ? 3 : n >= 7 ? 2 : 1, b = +(g.bruja && n >= 6), c = +(g.cazador && n >= 7), q = +(g.cupido && n >= 8); return { lobo: l, vidente: 1, bruja: b, cazador: c, cupido: q, aldeano: Math.max(0, n - l - 1 - b - c - q) } }

  const acabar = (ganan) => {
    g.estado = 'fin'; g.ganan = ganan; g.limite = g.turno = null
    g.p.forEach((x) => { x.pts = ganan === 'enamorados' && x.amor && !x.muerto ? 3 : ganan === 'lobos' && x.rol === 'lobo' ? 2 : ganan === 'pueblo' && x.rol !== 'lobo' ? 1 : 0; const m = puntos.get(x.id) || { pts: 0, n: 0 }; puntos.set(x.id, { pts: m.pts + x.pts, n: m.n + 1 }) })
  }
  const seguir = (destino) => {
    const c = g.p.find((x) => x.rol === 'cazador' && x.muerto && !x.tiro)
    if (c) { Object.assign(g, { estado: 'cazador', turno: c.id, destino, limite: en(55000) }); if (c.id !== ME) luego(() => { if (g.estado === 'cazador') disparar(al(vivos()).id) }, 11000); return }
    const l = vivos().filter((x) => x.rol === 'lobo').length, o = vivos().length - l, x = vivos().filter((y) => y.amor && !p(y.amor).muerto && (y.rol === 'lobo') !== (p(y.amor).rol === 'lobo')).length
    if (x && l + o === 2) acabar('enamorados'); else if (!l) acabar(o ? 'pueblo' : 'nadie'); else if (l >= o && !x) acabar('lobos'); else Object.assign(g, { estado: destino, turno: null, limite: null })
  }
  const caer = (ids) => {
    const pena = ids.map((q) => p(q).amor).filter((q) => q && !ids.includes(q))
    return [...ids, ...pena].map((q) => { p(q).muerto = g.ronda; return { id: q, rol: p(q).rol, pena: pena.includes(q) } })
  }
  function disparar(a) {
    p(g.turno).tiro = true
    if (a) g.sucesos.push({ t: 'caza', r: g.ronda, de: g.turno, at: en(3000), caen: caer([a]) })
    seguir(g.destino); sube()
  }
  const amanecer = () => {
    const b = vivos().find((x) => x.rol === 'bruja'), v = vivos().find((x) => x.rol === 'vidente'), dedo = unico(vivos().filter((x) => tarea(x) === 'aldeano' && x.elige).map((x) => x.elige))
    const caen = [...new Set([!b?.salva && g.presa, b?.mata].filter(Boolean))].sort((x, y) => x - y)
    g.cronica.push({ r: g.ronda, presa: g.presa, salva: !!b?.salva, mata: b?.mata, ve: v?.hecho ? v.elige : null, amor: g.ronda === 1 && g.p.some((x) => x.amor) ? g.p.filter((x) => x.amor).map((x) => x.id) : null })
    if (b) b.pociones -= !!b.salva + !!b.mata
    g.p.forEach((x) => { x.flecha = true }) // quien no disparó la primera noche, ya no dispara
    g.sucesos.push({ t: 'noche', r: g.ronda, dedo: caen.includes(dedo) ? null : dedo, at: en(5000), caen: caer(caen) })
    seguir('dia'); sube()
  }
  const faltan = () => (g.estado === 'noche' ? vivos().filter((x) => !x.hecho) : [])
  const miraNoche = () => {
    if (g.estado !== 'noche') return
    const f = faltan()
    if (!f.length && g.fijada) amanecer()
    else if (f.length <= 2) g.limite = en(Math.min(new Date(g.limite) - Date.now(), g.fijada && f.some((x) => tarea(x) === 'bruja') ? 35000 : 20000))
  }
  const fijar = (presa) => {
    g.presa = presa; g.fijada = true; vivos().forEach((x) => { if (x.rol === 'lobo') x.hecho = true }); sube()
    const b = vivos().find((x) => tarea(x) === 'bruja')
    if (b && !b.hecho) {
      g.limite = en(Math.max(new Date(g.limite) - Date.now(), 35000))
      if (b.id !== ME) luego(() => { if (g.estado !== 'noche' || b.hecho) return; b.salva = !!presa && Math.random() < 0.4; b.mata = b.pociones > +b.salva && Math.random() < 0.25 ? al(vivos().filter((x) => x !== b)).id : null; b.hecho = true; miraNoche() }, 3000)
    }
  }
  const mirarManada = () => { const e = vivos().filter((x) => x.rol === 'lobo').map((x) => x.elige); if (e.every((x) => x && x === e[0])) fijar(e[0]) }
  const elegir = (x, a) => {
    x.elige = a
    if (tarea(x) === 'lobo') mirarManada()
    else { x.hecho = true; if (x.rol === 'vidente') x.visto.push({ id: a, rol: p(a).rol }) }
    miraNoche()
  }
  const flechar = (x, a, b) => { p(a).amor = b; p(b).amor = a; x.flecha = x.hecho = true; miraNoche() }
  const anochecer = () => {
    g.p.forEach((x) => Object.assign(x, { hecho: false, elige: null, salva: false, mata: null })); Object.assign(g, { estado: 'noche', presa: null, fijada: false, limite: en(g.ronda === 1 ? 90000 : 60000) })
    const r = g.ronda, sigue = () => g.estado === 'noche' && g.ronda === r, lobos = vivos().filter((x) => x.rol === 'lobo'), yo = p(ME), manda = lobos.find((x) => x.id === ME)
    vivos().filter((x) => x.id !== ME && !['lobo', 'bruja'].includes(tarea(x))).forEach((x) => luego(() => { if (!sigue() || x.hecho) return; if (tarea(x) === 'cupido') { const [a, b] = barajar(vivos()); flechar(x, a.id, b.id); sube() } else elegir(x, al(vivos().filter((y) => y !== x)).id) }, 1500 + Math.random() * 6000))
    // la manada propone una presa y, si quien prueba es lobo, acaba yendo a por la que diga
    const idea = al(vivos().filter((x) => x.rol !== 'lobo')).id
    lobos.filter((x) => x.id !== ME).forEach((x, i) => luego(() => { if (sigue() && !g.fijada) { elegir(x, manda?.elige || idea); sube() } }, 2500 + i * 1500))
    if (manda && !yo.muerto) { const f = () => { if (!sigue() || g.fijada) return; if (yo.elige) { lobos.forEach((x) => { x.elige = yo.elige }); mirarManada(); miraNoche() } else luego(f, 1500) }; luego(f, 7000) }
  }
  const recuento = () => {
    const s = unico(g.votos.map((v) => v.a)), c = cuenta(g.votos.map((v) => v.a)), tope = Math.max(...c.values()), votos = g.votos
    g.votos = []
    if (!s && !g.empate) { g.empate = { entre: [...c.keys()].filter((q) => c.get(q) === tope), votos }; votan(); return }
    const e = g.empate; g.empate = null
    g.sucesos.push({ t: 'voto', r: g.ronda, at: en(5000), caen: s ? caer([s]) : [], votos, empate: e?.entre }); seguir('ocaso')
  }
  const vota = (q, a) => { g.votos = [...g.votos.filter((v) => v.p !== q), { p: q, a }]; if (g.votos.length >= vivos().length) recuento(); sube() }
  const votan = () => {
    const r = g.ronda, e = g.empate, sosp = al(vivos()).id
    vivos().filter((x) => x.id !== ME).forEach((x, i) => luego(() => { if (g.estado === 'votar' && g.ronda === r && g.empate === e) { const otros = vivos().filter((y) => y !== x && (!e || e.entre.includes(y.id))), sin = otros.filter((y) => x.rol !== 'lobo' || y.rol !== 'lobo'), ops = sin.length ? sin : otros; vota(x.id, (Math.random() < 0.4 && ops.find((y) => y.id === sosp)) ? sosp : al(ops).id) } }, 1500 + i * 700 + Math.random() * 600))
  }
  const reloj = () => {
    if (!g.limite || Date.now() < new Date(g.limite)) return
    if (g.estado === 'cazador') { disparar(null); return }
    if (!g.fijada) { fijar([...cuenta(vivos().filter((x) => x.rol === 'lobo' && x.elige).map((x) => x.elige))].sort((x, y) => y[1] - x[1])[0]?.[0] || null); if (new Date(g.limite) > Date.now()) return }
    amanecer()
  }
  const nueva = (ids, op) => { g = { id: ++id, v: 1, estado: 'sala', quiere: 0, bruja: true, cazador: true, cupido: true, ronda: 1, limite: null, turno: null, empate: null, sucesos: [], cronica: [], votos: [], p: ids.map((q) => ({ id: q })), ...op } }
  const MANDO = {
    opciones: (a) => Object.assign(g, a), avisar: () => { g.avisado = true }, votar: () => { g.estado = 'votar'; votan() }, noche: () => { g.ronda++; anochecer() }, anular: () => { g.estado = 'nula' },
    cerrar: () => { if (!g.votos.length) fallo('Todavía no ha votado nadie'); recuento() },
    empezar: () => {
      if (g.p.length < 5) fallo('Hacen falta al menos 5 personas')
      const r = reparto(g.p.length); let mazo = barajar(Object.entries(r).flatMap(([k, n]) => Array(n).fill(k)))
      const quiero = papel(), i = mazo.indexOf(quiero)
      if (i >= 0) { mazo.splice(i, 1); g.p = [p(ME), ...g.p.filter((x) => x.id !== ME)]; mazo = [quiero, ...mazo] }
      g.p.forEach((x, k) => Object.assign(x, { rol: mazo[k], pociones: 3, visto: [], tiro: false, flecha: false, amor: null, muerto: null })); g.papeles = r; anochecer()
    },
    otra: () => { const u = g; nueva(u.p.map((x) => x.id), { quiere: u.quiere, bruja: u.bruja, cazador: u.cazador, cupido: u.cupido }) },
  }
  return {
    lobo: async (con, v) => {
      if (g?.estado === 'nula') g = null
      const now = en(0)
      if (!g) return { on: true, now }
      reloj()
      if (con === g.id && v === g.v) return { igual: true, mando: true, now, faltan: faltan().length || null, limite: g.limite }
      const yo = p(ME), fin = g.estado === 'fin', todo = fin || (yo?.muerto && (yo.rol !== 'cazador' || yo.tiro)), t = yo?.rol && tarea(yo), es = (r) => yo.rol === r
      return structuredClone({ on: true, now, mando: true, juego: {
        id: g.id, v: g.v, gv: g.v, estado: g.estado, host: ME, quiere: g.quiere, bruja: g.bruja, cazador: g.cazador, cupido: g.cupido, ronda: g.ronda, limite: g.limite, faltan: faltan().length || null, turno: g.turno, avisado: !!g.avisado, papeles: g.estado === 'sala' ? reparto(g.p.length) : g.papeles,
        gente: g.p.map((x) => ({ ...gente.find((q) => q.id === x.id), muerto: x.muerto, rol: todo || x.muerto || x.id === ME || (yo?.rol === 'lobo' && x.rol === 'lobo') ? x.rol : null, amor: x.amor && (todo || x.id === ME || x.amor === ME || yo?.rol === 'cupido') ? true : null, pts: fin ? x.pts : null })),
        sucesos: g.sucesos, empate: g.empate, votaron: g.votos.map((q) => q.p),
        yo: yo?.rol ? { rol: yo.rol, amor: yo.amor, tarea: t, hecho: yo.hecho, elige: yo.elige, visto: es('vidente') ? yo.visto : null, voto: g.votos.find((q) => q.p === ME)?.a, manada: es('lobo') && g.estado === 'noche' ? vivos().filter((x) => x.rol === 'lobo').map((x) => ({ p: x.id, a: x.elige })) : null,
          fijada: g.fijada, presa: g.fijada && (es('lobo') || t === 'bruja') ? g.presa : null, pociones: yo.pociones, salva: yo.salva, mata: yo.mata } : null,
        fin: fin ? { ganan: g.ganan, cronica: g.cronica } : null, marcador: fin || g.estado === 'sala' ? [...puntos].map(([q, m]) => ({ ...gente.find((x) => x.id === q), ...m })).sort((a, b) => b.pts - a.pts) : null,
      } })
    },
    loboAbrir: async () => { nueva([ME]); barajar(gente.filter((x) => x.id !== ME)).slice(0, 9).forEach((x, i) => luego(() => { if (g.estado === 'sala' && !p(x.id)) { g.p.push({ id: x.id }); sube() } }, 500 + i * 350)) },
    loboEntrar: async () => { g.p.push({ id: ME }); sube() },
    loboSalir: async (_, q) => { g.p = g.p.filter((x) => x.id !== (q ?? ME)); sube() },
    loboElige: async (_, r, a) => { if (g.estado !== 'noche' || g.ronda !== r) fallo('Ya ha amanecido'); elegir(p(ME), a); sube() },
    loboBruja: async (_, r, salva, mata) => { if (g.estado !== 'noche' || g.ronda !== r) fallo('Ya ha amanecido'); Object.assign(p(ME), { salva, mata, hecho: true }); miraNoche(); sube() },
    loboFlecha: async (_, a, b) => { if (g.estado !== 'noche') fallo('Ya ha amanecido'); flechar(p(ME), a, b); sube() },
    loboDispara: async (_, a) => { if (g.estado === 'cazador') disparar(a) },
    loboVoto: async (_, r, a) => { if (g.estado !== 'votar' || g.ronda !== r) fallo('La votación ya se ha cerrado'); vota(ME, a) },
    loboMando: async (_, que, v, arg) => { if (v !== g.v && ['votar', 'noche', 'otra'].includes(que)) return; const antes = g; MANDO[que](arg); if (g === antes) sube() },
  }
}
