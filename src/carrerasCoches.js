import { azar, BOX, trazado } from './carrerasPista'

// La carrera de coches, metro a metro: vueltas, boxes e imprevistos. El orden de llegada viene decidido del servidor y nada de lo que pasa aquí lo
// cambia: a cada coche se le busca la velocidad con la que, con su parada y sus percances, cruza la meta justo cuando le toca.
export const LLEGADA_COCHES = 61.4 // de la salida a que cruza el último, como mucho
const DT = 0.1, FIN = 66, PASOS = Math.round(FIN / DT)

const LIDER = ['¡{a} se pone en cabeza!', '¡{a} pasa a mandar!', '¡Adelantamiento de {a}, que ya manda!', '¡{a} se cuela por dentro y lidera!', '¡{a} coge el rebufo y se pone delante!']
const FRASES = {
  pincha: ['💥 ¡Pinchazo de {a}!', '💥 ¡{a} revienta una rueda!'], trompo: ['🌀 ¡Trompo de {a}!', '🌀 ¡{a} da vueltas como una peonza!'], roto: ['🔥 ¡El motor de {a} echa humo! Se acabó.', '🔥 ¡{a} se queda sin motor!'],
  boxes: ['🔧 {a} entra en boxes', '🔧 Parada de {a}: ¡ruedas nuevas!', '🔧 {a} pasa por el taller'],
  volando: ['⚡ ¡Paradón de {a}: {s} segundos!', '⚡ ¡{s} segundos! Vuelan los elfos de {a}'],
  desastre: ['🛞 ¡Se les escapa la rueda de {a}!', '🍾 ¡Los elfos de {a} estaban brindando!', '🔩 ¡A {a} le han puesto una rueda del revés!', '🥪 ¡Al mecánico de {a} le ha pillado merendando!'],
  bola: ['☃️ ¡Una bola de nieve gigante arrolla a {a}!', '☃️ ¡Bolazo de nieve a {a}!'], turbo: ['🎁 ¡Papá Noel le tira un turbo a {a}!', '🎁 ¡Regalo del cielo para {a}: turbo!'],
  ponche: ['🍷 ¡Se ha derramado el ponche en la pista!', '🍷 ¡Charco de ponche en plena curva!'], reno: ['🦌 ¡Un reno cruza la pista! ¡Todos a frenar!', '🦌 ¡Cuidado, un reno en mitad del asfalto!'],
  trineo: ['🚨 ¡Sale el trineo de seguridad!'], ventisca: ['🌨️ ¡Ventisca! No se ve ni torta', '🌨️ ¡Cae la mundial! Todos levantan el pie'],
}
// Cuánto dura cada cosa y a qué velocidad deja al coche
const LIOS = { pincha: [3.6, 0.42], trompo: [2.6, 0.22], bola: [3.2, 0.12], turbo: [2.8, 1.42], roto: [3.4, 0] }
export const ICONO = { pincha: '💥', trompo: '🌀', bola: '☃️', turbo: '🚀', roto: '🔥', boxes: '🔧' }

export function correrCoches({ orden, semilla, nombre, v }) {
  const r = azar(semilla), N = orden.length, de = (a) => a[Math.floor(r() * a.length)], baraja = (a) => a.map((x) => [r(), x]).sort((x, y) => x[0] - y[0]).map((x) => x[1])
  const { pts, largo, vueltas } = trazado(v), META = largo * vueltas, gana = orden[0], ultimo = orden[N - 1]
  // cuándo cruza cada uno
  const llega = {}; let t = 55.4 + r() * 1.3
  orden.forEach((n, i) => { if (i) t += 0.13 + r() ** 2 * 1.05; llega[n] = t })
  const sobra = llega[ultimo] - LLEGADA_COCHES; if (sobra > 0) { const k = (LLEGADA_COCHES - llega[gana]) / (llega[ultimo] - llega[gana]); orden.forEach((n) => { llega[n] = llega[gana] + (llega[n] - llega[gana]) * k }) }
  // en las curvas se levanta el pie
  const ritmo = Float64Array.from(pts, (_, i) => { let s = 0; for (let k = -10; k <= 26; k++) s += Math.abs(pts[(i + k + pts.length) % pts.length].c); return 1.16 - Math.min(0.42, (s / 37) * 0.62) })

  // Lo que puede pasar en una carrera
  function guion(calma) {
    const g = { lios: Object.fromEntries(orden.map((n) => [n, []])), cosas: [], ondas: {}, para: {} }
    const lio = (n, que, x) => g.lios[n].push({ que, t: x, dura: LIOS[que][0] })
    // boxes: todos paran una vez, repartidos por vueltas. A alguien que no gana le sale fatal, y siempre hay una parada de récord
    const cola = baraja(orden), grupos = vueltas - 1, peor = calma ? null : de(orden.slice(2))
    cola.forEach((n, i) => { const mal = n === peor && r() < 0.8; g.para[n] = { vuelta: 1 + (i % grupos), caja: Math.floor(i / grupos) % 4, dura: mal ? 5.2 + r() * 0.9 : 2 + r() * 1.2, mal } })
    orden.forEach((n) => { g.ondas[n] = Array.from({ length: 5 }, (_, k) => [((r() * 2 - 1) * 0.034) / (k + 1) ** 0.3, r() * 6.28]) })
    if (calma) return g
    // imprevistos, uno por tramo de la carrera
    const cuales = baraja(['trineo', 'reno', 'ponche', 'bola', 'turbo', 'ventisca']).slice(0, 3)
    const tramos = [9 + r() * 5, 23 + r() * 6, 37 + r() * 7]
    cuales.forEach((que, i) => {
      const x = tramos[i]
      if (que === 'trineo') g.cosas.push({ que, t: x, dura: 5.5 })
      if (que === 'ventisca') g.cosas.push({ que, t: x, dura: 8 })
      if (que === 'reno') g.cosas.push({ que, t: x, dura: 3.4, esquivan: [] })
      if (que === 'ponche') g.cosas.push({ que, t: x, dura: 60, s: 0.18 + r() * 0.64, caen: baraja(orden.slice(1)).slice(0, 2 + Math.floor(r() * 2)) })
      if (que === 'bola') { const n = de(orden.slice(r() < 0.3 ? 0 : 1)); lio(n, 'bola', x); g.cosas.push({ que, t: x - 1.9, dura: 1.9, n }) }
      if (que === 'turbo') { const n = de(orden); lio(n, 'turbo', x); g.cosas.push({ que, t: x - 2.4, dura: 2.4, n }) }
    })
    // y percances sueltos, que a quien gana no le tocan
    if (r() < 0.35) lio(ultimo, 'roto', 18 + r() * 22)
    baraja(orden.slice(1)).slice(0, r() < 0.5 ? 2 : 1).forEach((n, i) => { if (!g.lios[n].length) lio(n, r() < 0.55 ? 'pincha' : 'trompo', (i ? 30 : 6) + r() * 14) })
    return g
  }

  // Un coche de principio a fin con una velocidad punta c. Devuelve cuándo cruza; si se le pasa sitio, apunta dónde está en cada paso
  function rueda(n, g, c, anota, marcas) {
    const { vuelta, caja, dura } = g.para[n], ini = vuelta * largo + BOX.entra + 8, caj = vuelta * largo + BOX.cajas[caja], sale = vuelta * largo + BOX.vuelve - 8, lios = g.lios[n], ondas = g.ondas[n], T = llega[n]
    let x = 0, vel = 0, cruza = FIN, espera = 0, hecho = false, giro = -1
    for (let i = 0; i <= PASOS; i++) {
      const s = i * DT; if (anota) anota[i] = x
      if (x >= META) { if (cruza === FIN) { cruza = s - (x - META) / vel; if (!anota) return cruza } vel *= 1 - DT / 4; x += vel * DT; continue }
      let k = 1; for (let j = 0; j < 5; j++) k += ondas[j][0] * (j + 1) * Math.cos(((j + 1) * Math.PI * s) / T + ondas[j][1])
      let frena = 1e9, roto = false
      for (const l of lios) if (s >= l.t && (l.que === 'roto' || s < l.t + l.dura)) { if (l.que === 'roto') roto = true; else k *= LIOS[l.que][1] }
      if (s < giro) k *= LIOS.trompo[1]
      const vta = x / largo, u = vta - Math.floor(vta)
      for (const e of g.cosas) {
        if (s < e.t) continue
        if (e.que === 'trineo' && s < e.t + e.dura) k *= 0.5
        else if (e.que === 'ventisca' && s < e.t + e.dura) k *= 0.76
        else if (e.que === 'reno' && s < e.t + e.dura && !e.esquivan.includes(n)) { const d = ((e.s - u + 1) % 1) * largo - 24 - (n % 4) * 10; if (d > 0 && d < 95) frena = Math.min(frena, d * 1.5) }
        else if (e.que === 'ponche' && giro < 0 && e.caen.includes(n) && Math.abs(u - e.s) * largo < 5) { giro = s + LIOS.trompo[0]; if (marcas) marcas.push({ que: 'trompo', t: s, dura: LIOS.trompo[0], ponche: true }) }
      }
      if (x > ini && x < sale) {
        frena = Math.min(frena, 62)
        if (!hecho) { const d = caj - x; if (d < 0.8) { if (!espera && marcas) marcas.push({ que: 'boxes', t: s }); espera += DT; frena = 0; vel = 0; if (espera >= dura) { hecho = true; if (marcas) marcas.at(-1).fin = s } } else frena = Math.min(frena, 4 + Math.sqrt(150 * d)) }
      }
      const i0 = u * pts.length, quiere = roto ? 0 : Math.min(frena, c * k * ritmo[Math.floor(i0) % pts.length])
      vel += Math.max(-(quiere < 5 || frena < 1e8 ? 190 : roto ? 40 : 95) * DT, Math.min(58 * DT, quiere - vel)); if (vel < 0) vel = 0
      if (!hecho && x < caj && x + vel * DT > caj) x = caj; else x += vel * DT
    }
    return cruza
  }

  const enT = (tabla, x) => { if (x <= 0) return 0; const i = Math.min(PASOS - 0.001, x / DT), k = Math.floor(i); return tabla[k] + (tabla[k + 1] - tabla[k]) * (i - k) }
  // Busca la velocidad de cada coche y apunta la carrera entera. null = con este guion no sale
  function monta(g) {
    const sitio = {}, marcas = {}, reno = g.cosas.find((e) => e.que === 'reno')
    // el reno sale justo delante de los primeros, así que antes hay que saber por dónde irían (y un poco más, porque quien frena corre luego para recuperarlo)
    if (reno) { const tabla = new Float32Array(PASOS + 1), sin = { ...g, cosas: g.cosas.filter((e) => e !== reno) }; reno.s = ((Math.max(...orden.filter((_, i) => i % 2 === 0).map((n) => { rueda(n, sin, META / 45.5, tabla); return enT(tabla, reno.t) })) * 1.07 + 70) / largo) % 1 }
    for (const n of orden) {
      let a, b, c; const roto = g.lios[n].find((l) => l.que === 'roto')
      if (roto) { c = META / 45.5; sitio[n] = new Float32Array(PASOS + 1); marcas[n] = []; rueda(n, g, c, sitio[n], marcas[n]); marcas[n] = marcas[n].filter((m) => m.t < roto.t); continue }
      let f = 0
      const ajusta = () => { a = META / 95; b = META / 28; c = META / 46; f = rueda(n, g, c); for (let i = 0; i < 12 && Math.abs(f - llega[n]) > 0.04; i++) { if (f > llega[n]) a = c; else b = c; const otra = c * (f / llega[n]) ** 1.25; c = f < FIN && otra > a && otra < b && i < 7 ? otra : (a + b) / 2; f = rueda(n, g, c) } return Math.abs(f - llega[n]) < 0.2 }
      if (!ajusta()) { if (!reno) return null; reno.esquivan.push(n); if (!ajusta()) return null } // si frenando no le salen las cuentas, al reno lo esquiva
      // lo poco que falte se reparte por toda la carrera, para que cruce en su centésima
      const cruda = new Float32Array(PASOS + 1), q = f / llega[n]; marcas[n] = []; rueda(n, g, c, cruda, marcas[n])
      sitio[n] = cruda.map((_, i) => enT(cruda, i * DT * q)); marcas[n].forEach((m) => { m.t /= q; if (m.fin) m.fin /= q })
    }
    return { sitio, marcas, g }
  }
  // Que no se pisen las cosas de un mismo coche: nadie pincha dentro de boxes
  const choques = (m) => orden.reduce((s, n) => { const l = [...m.g.lios[n], ...m.marcas[n].filter((q) => q.ponche)], b = m.marcas[n].find((q) => q.que === 'boxes'); l.forEach((p, i) => { if (b && p.t < (b.fin ?? b.t) + 1.6 && p.t + p.dura > b.t - 1.8) s++; for (const q of l.slice(i + 1)) if (p.t < q.t + q.dura && q.t < p.t + p.dura) s++ }); return s }, 0)
  // De varias carreras posibles, la más movida: que cambie mucho quién va primero y que quien gana no lo tenga hecho
  let mejor = null, nota = -1e9
  for (let i = 0, buenas = 0; i < 26 && buenas < 5; i++) {
    const m = monta(guion(false)); if (!m) continue
    let p = -40 * choques(m), antes = null; if (p === 0) buenas++
    for (let x = 4; x < llega[gana] - 0.5; x += 0.6) {
      let l = orden[0]; for (const n of orden) if (enT(m.sitio[n], x) > enT(m.sitio[l], x)) l = n
      if (antes && l !== antes) p += x > 38 ? 4 : 1.5
      antes = l; if (x > 44 && x < 53 && l !== gana) p += 0.7
      if (x > 6) { const o = orden.map((n) => enT(m.sitio[n], x)).sort((a, b) => b - a); p -= Math.max(0, o[0] - o[1] - 90) / 260 } // nadie escapado
    }
    const reno = m.g.cosas.find((e) => e.que === 'reno'); if (reno) { const cerca = orden.filter((n) => { const x = enT(m.sitio[n], reno.t + 2) - enT(m.sitio[n], reno.t + 1); return x < 14 }).length; p += cerca ? 2 : -6 }
    m.g.cosas.filter((e) => e.que === 'ponche').forEach((e) => { const c = orden.flatMap((n) => m.marcas[n].filter((q) => q.ponche)); p += c.length ? 2 : -8; e.dura = c.length ? Math.max(...c.map((q) => q.t)) + 6 - e.t : 14 })
    if (p > nota) { nota = p; mejor = m }
  }
  if (!mejor) { for (let i = 0; i < 20 && !mejor; i++) mejor = monta(guion(true)) }
  const { sitio, marcas, g } = mejor, lios = Object.fromEntries(orden.map((n) => [n, [...g.lios[n], ...marcas[n].filter((q) => q.ponche)].sort((a, b) => a.t - b.t)])), roto = orden.find((n) => lios[n].some((l) => l.que === 'roto'))
  const boxes = Object.fromEntries(orden.map((n) => { const m = marcas[n].find((q) => q.que === 'boxes'); return [n, m ? { t: m.t, fin: m.fin ?? m.t + g.para[n].dura, ...g.para[n] } : null] }))
  const pos = (n, x) => enT(sitio[n], x) / META, roto_ = (n) => +(n === roto)
  const puestos = (x) => [...orden].sort((a, b) => (x >= llega[gana] ? roto_(a) - roto_(b) || (x >= llega[a] || x >= llega[b] ? llega[a] - llega[b] : 0) : 0) || pos(b, x) - pos(a, x))
  // Lo que le pasa a un coche en este momento
  const pasa = (n, x) => { const l = lios[n].find((q) => x >= q.t && (q.que === 'roto' || x < q.t + q.dura)); if (l) return l; const b = boxes[n]; return b && x > b.t - 0.9 && x < b.fin + 0.7 ? { que: 'boxes', t: b.t, dura: b.fin - b.t, ...b } : null }

  // Lo que se va cantando: primero lo importante, y lo demás donde quepa
  const voz = [], cabe = (x, antes = 1.4, luego = 1.4) => !voz.some((y) => y.t > x - antes && y.t < x + luego), di = (x, txt, k = '', q) => voz.push({ t: x, txt, k, q })
  const cuando = (p) => { let x = 0; while (x < 60 && Math.max(...orden.map((n) => pos(n, x))) < p) x += 0.1; return x }
  di(0, '¡Y ARRANCAN!', 'gordo')
  di(cuando((vueltas - 1) / vueltas), '🔔 ¡Última vuelta!', 'gordo'); di(llega[gana] - 3.4, '¡Recta final!', 'gordo')
  g.cosas.forEach((e) => di(e.que === 'bola' || e.que === 'turbo' ? e.t + e.dura : e.t, de(FRASES[e.que]).replace('{a}', e.n ? nombre(e.n) : ''), e.que === 'turbo' ? 'bien' : 'lio', e.que))
  orden.forEach((n) => { const b = boxes[n]; if (b?.mal) di(b.t + 1, de(FRASES.desastre).replace('{a}', nombre(n)), 'lio', 'boxes') })
  orden.forEach((n) => lios[n].forEach((l) => { if (l.que !== 'bola' && l.que !== 'turbo' && (l.que === 'roto' || cabe(l.t, 1, 0.8))) di(l.t, de(FRASES[l.que]).replace('{a}', nombre(n)), 'lio', l.que) }))
  const rapida = [...orden].filter((n) => boxes[n]).sort((a, b) => boxes[a].dura - boxes[b].dura)[0]
  if (rapida && cabe(boxes[rapida].fin)) di(boxes[rapida].fin, de(FRASES.volando).replace('{a}', nombre(rapida)).replace('{s}', boxes[rapida].dura.toFixed(1).replace('.', ',')), 'bien', 'boxes')
  orden.forEach((n) => { const b = boxes[n]; if (b && !b.mal && n !== rapida && cabe(b.t - 0.6)) di(b.t - 0.6, de(FRASES.boxes).replace('{a}', nombre(n)), '', 'boxes') })
  let lider = null, dicho = 2
  for (let x = 3; x < llega[gana] - 0.6; x += 0.25) { const l = puestos(x)[0]; if (l !== lider) { if (x - dicho > 1.6 && cabe(x)) { di(x, de(LIDER).replace('{a}', nombre(l))); dicho = x } lider = l } }
  const foto = llega[orden[1]] - llega[gana] < 0.2 && orden[1] !== roto
  di(llega[gana], `${foto ? '📸 ¡Por los pelos! ' : '🏁 '}¡Gana ${nombre(gana)}!`, 'gana')
  voz.sort((a, b) => a.t - b.t)
  // Los momentos en los que la cámara se acerca
  const focos = []
  for (const f of [
    ...g.cosas.filter((e) => e.que === 'reno').map((e) => ({ t: e.t + 0.1, dura: 3, s: e.s })), ...g.cosas.filter((e) => e.que === 'bola' || e.que === 'turbo').map((e) => ({ t: e.t + e.dura - 1.2, dura: 3, n: e.n })),
    ...g.cosas.filter((e) => e.que === 'trineo').map((e) => ({ t: e.t, dura: 2.6, lider: true })), ...orden.filter((n) => boxes[n]?.mal).map((n) => ({ t: boxes[n].t, dura: 3.6, n })), ...(rapida ? [{ t: boxes[rapida].t - 0.7, dura: boxes[rapida].dura + 1.1, n: rapida }] : []),
  ]) if (f.t + f.dura < llega[gana] - 5 && !focos.some((o) => f.t < o.t + o.dura + 2.5 && o.t < f.t + f.dura + 2.5)) focos.push(f)
  return { tipo: 'coches', orden, llega, lios, boxes, cosas: g.cosas, focos, pos, puestos, pasa, voz, foto, gana: llega[gana], semilla, vueltas }
}
