// Piñapoly: las reglas de toda la vida, sin pantalla ni base de datos. Todo lo que pasa sale de jugar(), que recibe la partida, quién juega y qué
// hace, y devuelve la partida nueva y la lista de cosas que han pasado, en orden, para animarlas. Los nombres y textos del grupo vienen aparte (contenido).

export const N = 40, SALIDA = 0, CARCEL = 10, DESCANSO = 20, ALACARCEL = 30
export const R = { inicial: 1500, salida: 200, fianza: 50, casas: 32, hoteles: 12, min: 2, max: 8 }

// Barrios: color, precio de cada casa y casillas. T = transportes, U = servicios
export const BARRIOS = {
  A: { color: '#8a5a3a', casa: 50, c: [1, 3] }, B: { color: '#46b4e8', casa: 50, c: [6, 8, 9] }, C: { color: '#e85aa8', casa: 100, c: [11, 13, 14] },
  D: { color: '#f08a24', casa: 100, c: [16, 18, 19] }, E: { color: '#dc2a3f', casa: 150, c: [21, 23, 24] }, F: { color: '#f2c21c', casa: 150, c: [26, 27, 29] },
  G: { color: '#24a05a', casa: 200, c: [31, 32, 34] }, H: { color: '#2b57c9', casa: 200, c: [37, 39] }, T: { color: '#3b3f52', c: [5, 15, 25, 35] }, U: { color: '#8b96a5', c: [12, 28] },
}
// Por calle: precio y alquiler sin casas, con 1, 2, 3, 4 y hotel
const CALLES = {
  1: [60, 2, 10, 30, 90, 160, 250], 3: [60, 4, 20, 60, 180, 320, 450], 6: [100, 6, 30, 90, 270, 400, 550], 8: [100, 6, 30, 90, 270, 400, 550], 9: [120, 8, 40, 100, 300, 450, 600],
  11: [140, 10, 50, 150, 450, 625, 750], 13: [140, 10, 50, 150, 450, 625, 750], 14: [160, 12, 60, 180, 500, 700, 900], 16: [180, 14, 70, 200, 550, 750, 950], 18: [180, 14, 70, 200, 550, 750, 950], 19: [200, 16, 80, 220, 600, 800, 1000],
  21: [220, 18, 90, 250, 700, 875, 1050], 23: [220, 18, 90, 250, 700, 875, 1050], 24: [240, 20, 100, 300, 750, 925, 1100], 26: [260, 22, 110, 330, 800, 975, 1150], 27: [260, 22, 110, 330, 800, 975, 1150], 29: [280, 24, 120, 360, 850, 1025, 1200],
  31: [300, 26, 130, 390, 900, 1100, 1275], 32: [300, 26, 130, 390, 900, 1100, 1275], 34: [320, 28, 150, 450, 1000, 1200, 1400], 37: [350, 35, 175, 500, 1100, 1300, 1500], 39: [400, 50, 200, 600, 1400, 1700, 2000],
}
export const TRENES = [0, 25, 50, 100, 200]
export const PAGO = { 4: 200, 38: 100 }
const OTRAS = { 0: 'salida', 10: 'carcel', 20: 'descanso', 30: 'alacarcel', 2: 'mensaje', 17: 'mensaje', 33: 'mensaje', 7: 'sorpresa', 22: 'sorpresa', 36: 'sorpresa', 4: 'pago', 38: 'pago' }
export const CASILLAS = Array.from({ length: N }, (_, i) => {
  const b = Object.keys(BARRIOS).find((k) => BARRIOS[k].c.includes(i))
  if (!b) return { i, k: OTRAS[i] }
  return b === 'T' ? { i, k: 'tren', b, precio: 200 } : b === 'U' ? { i, k: 'servicio', b, precio: 150 } : { i, k: 'calle', b, precio: CALLES[i][0], rentas: CALLES[i].slice(1) }
})
const PROPIAS = CASILLAS.filter((x) => x.b).map((x) => x.i)

export const deQuien = (S, i) => S.C[i]?.d ?? null
export const suyas = (S, j) => PROPIAS.filter((i) => deQuien(S, i) === j)
export const enBarrio = (S, j, b) => BARRIOS[b].c.filter((i) => deQuien(S, i) === j).length
export const entero = (S, j, b) => enBarrio(S, j, b) === BARRIOS[b].c.length
const conCasas = (S, b) => BARRIOS[b].c.some((i) => S.C[i]?.c)
export const vivos = (S) => S.J.map((_, j) => j).filter((j) => !S.J[j].fuera)
// dados: lo que se ha sacado (para los servicios); extra: la tarjeta que manda pagar el doble en un transporte o diez veces los dados en un servicio
export function alquiler(S, i, dados = 7, extra = false) {
  const x = CASILLAS[i], o = deQuien(S, i)
  if (o == null || S.C[i].h) return 0
  if (x.k === 'tren') return TRENES[enBarrio(S, o, 'T')] * (extra ? 2 : 1)
  if (x.k === 'servicio') return dados * (extra || enBarrio(S, o, 'U') === 2 ? 10 : 4)
  const c = S.C[i].c
  return c ? x.rentas[c] : x.rentas[0] * (entero(S, o, x.b) ? 2 : 1)
}
export const hipoteca = (i) => CASILLAS[i].precio / 2
export const levantar = (i) => Math.round(hipoteca(i) * 1.1)
export const fortuna = (S, j) => S.J[j].din + suyas(S, j).reduce((a, i) => a + CASILLAS[i].precio - (S.C[i].h ? hipoteca(i) : 0) + (S.C[i].c || 0) * (BARRIOS[CASILLAS[i].b].casa || 0), 0)
// Lo que podría juntar vendiendo casas e hipotecando
export const juntable = (S, j) => S.J[j].din + suyas(S, j).reduce((a, i) => a + (S.C[i].h ? 0 : hipoteca(i)) + ((S.C[i].c || 0) * (BARRIOS[CASILLAS[i].b].casa || 0)) / 2, 0)
export const orden = (S) => S.J.map((_, j) => j).sort((a, b) => (S.J[a].fuera || 0) - (S.J[b].fuera || 0) || fortuna(S, b) - fortuna(S, a) || a - b)

// A quién se espera y para qué: subasta, deuda, comprar, tirar o fin (puede acabar su turno). En una subasta abierta (op.libre) puja quien quiera: j = null
export function espera(S) {
  if (S.gana != null) return { j: null, k: 'acabada' }
  if (S.sub) return { j: S.sub.turno, k: 'subasta' }
  if (S.deudas.length) return { j: S.deudas[0].j, k: 'deuda' }
  if (S.pend != null) return { j: S.turno, k: 'comprar' }
  return { j: S.turno, k: S.tira ? 'tirar' : 'fin' }
}
// Por qué no se puede hacer algo con una calle, o null si se puede
export function pegas(S, j, i, que) {
  const x = CASILLAS[i], c = S.C[i], B = BARRIOS[x.b], g = B.c, e = espera(S)
  if (!c || c.d !== j) return 'No es tuya'
  if (que === 'casa') {
    if (x.k !== 'calle') return 'Aquí no se construye'
    if (e.j !== j || (e.k !== 'tirar' && e.k !== 'fin')) return 'Se construye en tu turno'
    if (!entero(S, j, x.b)) return 'Necesitas todo el barrio'
    if (g.some((k) => S.C[k].h)) return 'Hay calles hipotecadas en el barrio'
    if (c.c === 5) return 'Ya tiene hotel'
    if (g.some((k) => S.C[k].c < c.c)) return 'Antes, iguala las otras calles del barrio'
    if (c.c < 4 && !S.casas) return 'A la banca no le quedan casas'
    if (c.c === 4 && !S.hoteles) return 'A la banca no le quedan hoteles'
    if (S.J[j].din < B.casa) return 'No te llega'
  } else if (que === 'vender') {
    if (!c.c) return 'No tiene casas'
    if (g.some((k) => S.C[k].c > c.c)) return 'Antes, vende en las otras calles del barrio'
  } else if (que === 'hipoteca') {
    if (c.h) return 'Ya está hipotecada'
    if (conCasas(S, x.b)) return 'Antes, vende las casas del barrio'
  } else if (que === 'levanta') {
    if (!c.h) return 'No está hipotecada'
    if (S.J[j].din < levantar(i)) return 'No te llega'
  } else if (que === 'cambio' && x.k === 'calle' && conCasas(S, x.b)) return 'Antes, vende las casas del barrio'
  return null
}

const baraja = (l, rnd) => { const t = l.slice(), r = []; while (t.length) r.push(t.splice(Math.floor(rnd() * t.length), 1)[0]); return r }
// gente: [{ id, name }]. mazos: { sorpresa: [{ e, n, … }], mensaje: […] } (lo que hace cada tarjeta). op.bote: multas e impuestos se acumulan en el descanso
export function nueva({ gente, mazos, op = {} }, rnd = Math.random) {
  const g = baraja(gente, rnd)
  return {
    v: 1, ronda: 1, turno: 0, tira: true, dob: 0, pend: null, sub: null, colaSub: [], deudas: [], of: [], ofn: 1, C: {}, casas: R.casas, hoteles: R.hoteles, op, bote: 0, dados: [3, 4], gana: null, log: [], logn: 0,
    mazos, pilas: { sorpresa: baraja(mazos.sorpresa.map((_, n) => n), rnd), mensaje: baraja(mazos.mensaje.map((_, n) => n), rnd) },
    J: g.map((p) => ({ id: p.id, name: p.name, pos: 0, din: R.inicial, carcel: 0, pases: [], fuera: 0 })),
  }
}

class Regla extends Error {}
const no = (t) => { throw new Regla(t) }
const CUENTA = ['compra', 'renta', 'encarcela', 'quiebra', 'bote', 'casa', 'trato', 'hipoteca', 'adjudica', 'desierta', 'gana', 'rechaza', 'oferta', 'pago', 'levanta', 'vende']

export function jugar(S0, j, a, rnd = Math.random) {
  const S = structuredClone(S0), p = S.J[j], ev = [], di = (k, x = {}) => ev.push({ k, j, ...x }), e = espera(S)
  if (S.gana != null) no('La partida ya ha acabado')
  if (!p || p.fuera) no('Ya no juegas esta partida')
  const entra = (q, n, por) => { if (n) { S.J[q].din += n; ev.push({ k: 'din', j: q, n, por }) } }
  // Pagar a alguien (número), al bote o a la banca. Si no llega, queda a deber: tiene que juntar el dinero o rendirse.
  function paga(q, n, a, por) {
    if (!n) return
    if (S.J[q].din < n || S.deudas.some((d) => d.j === q)) { S.deudas.push({ j: q, n, a, por }); return void ev.push({ k: 'debe', j: q, n, a }) }
    entra(q, -n, por)
    if (typeof a === 'number') entra(a, n, por); else if (S.op.bote) S.bote += n
  }
  function mueve(n) {
    const de = p.pos
    p.pos = (de + n + N) % N; di('mueve', { de, n })
    if (n > 0 && de + n >= N) entra(j, R.salida, 'salida')
  }
  function encarcela(por) { di('encarcela', { por }); p.pos = CARCEL; p.carcel = 1; S.tira = false; S.dob = 0 }
  function cae(s, extra = false) {
    const i = p.pos, x = CASILLAS[i], o = deQuien(S, i)
    di('cae', { c: i })
    if (x.precio) {
      if (o == null) S.pend = i
      else if (o === j) di('micasa', { c: i })
      else if (S.C[i].h) di('hipotecada', { c: i, o })
      else { const n = alquiler(S, i, s, extra); di('renta', { c: i, o, n, extra }); paga(j, n, o, 'renta') }
    } else if (x.k === 'pago') { di('pago', { c: i, n: PAGO[i] }); paga(j, PAGO[i], 'banca', 'pago') }
    else if (x.k === 'alacarcel') encarcela('casilla')
    else if (x.k === 'descanso' && S.op.bote && S.bote) { const n = S.bote; S.bote = 0; di('bote', { n }); entra(j, n, 'bote') }
    else if (x.k === 'sorpresa' || x.k === 'mensaje') tarjeta(x.k, s)
  }
  function tarjeta(m, s) {
    const t = S.pilas[m].shift(), x = S.mazos[m][t], otros = vivos(S).filter((q) => q !== j)
    di('tarjeta', { m, t })
    if (x.e === 'pase') return void p.pases.push([m, t]) // no vuelve al mazo hasta que se gasta
    S.pilas[m].push(t)
    if (x.e === 'din') x.n > 0 ? entra(j, x.n, 'tarjeta') : paga(j, -x.n, 'banca', 'tarjeta')
    else if (x.e === 'todos') otros.forEach((q) => (x.n > 0 ? paga(q, x.n, j, 'tarjeta') : paga(j, -x.n, q, 'tarjeta')))
    else if (x.e === 'obras') paga(j, suyas(S, j).reduce((t2, i) => t2 + (S.C[i].c === 5 ? x.h : (S.C[i].c || 0) * x.n), 0), 'banca', 'tarjeta')
    else if (x.e === 'carcel') encarcela('tarjeta')
    else if (x.e === 'ir') { mueve((x.c - p.pos + N) % N || N); cae(s) }
    else if (x.e === 'atras') { mueve(-x.n); cae(s) }
    else if (x.e === 'cerca') { const l = BARRIOS[x.b].c, c = l.find((i) => i > p.pos) ?? l[0]; mueve((c - p.pos + N) % N); cae(s, true) }
  }
  function subasta() { // saca la siguiente calle pendiente, si se puede
    if (S.sub || S.deudas.length || !S.colaSub.length || S.gana != null) return
    const c = S.colaSub.shift(), v = vivos(S), k = v.filter((q) => q >= S.turno).concat(v.filter((q) => q < S.turno)) // empieza quien tiene el turno
    S.sub = S.op.libre ? { c, alto: 0, de: null, l: k, turno: null, libre: 1 } : { c, alto: 0, de: null, l: k, turno: k[0] }; di('subasta', { c, sub: structuredClone(S.sub) })
  }
  function cierraSub(yaEsta = false) {
    const { c, alto, de, l } = S.sub
    if (!yaEsta && (l.length > 1 || (l.length === 1 && de == null))) return
    S.sub = null
    if (de == null) return di('desierta', { c })
    entra(de, -alto, 'subasta'); S.C[c] = { d: de, c: 0 }; ev.push({ k: 'adjudica', j: de, c, n: alto })
  }
  const limpia = () => { S.of = S.of.filter((f) => !S.J[f.j].fuera && !S.J[f.a].fuera && f.doy.every((i) => deQuien(S, i) === f.j && !pegas(S, f.j, i, 'cambio')) && f.pido.every((i) => deQuien(S, i) === f.a && !pegas(S, f.a, i, 'cambio'))) }
  function siguiente() {
    const v = vivos(S), q = v.find((k) => k > S.turno) ?? v[0]
    if (q <= S.turno) S.ronda++
    S.turno = q; S.tira = true; S.dob = 0; S.pend = null; ev.push({ k: 'turno', j: q })
  }

  if (a.k === 'tirar') {
    if (e.j !== j || e.k !== 'tirar') no('Ahora no te toca tirar')
    const d = a.d || [1 + Math.floor(rnd() * 6), 1 + Math.floor(rnd() * 6)], s = d[0] + d[1], doble = d[0] === d[1]
    S.dados = d; di('dados', { d }); S.tira = false
    if (p.carcel) {
      if (doble) { p.carcel = 0; di('sale', { por: 'dobles' }) }
      else if (p.carcel < 3) { p.carcel++; di('sigue', { q: 4 - p.carcel }) }
      else { p.carcel = 0; di('sale', { por: 'fianza' }); paga(j, R.fianza, 'banca', 'fianza') }
      if (!p.carcel) { mueve(s); cae(s) } // los dobles que sacan de la cárcel no dan otra tirada
    } else if (doble && S.dob === 2) encarcela('dobles')
    else {
      S.dob += doble ? 1 : 0; S.tira = doble; mueve(s); cae(s)
      if (S.tira) di('otra')
    }
  } else if (a.k === 'fianza' || a.k === 'pase') {
    if (e.j !== j || e.k !== 'tirar' || !p.carcel) no('Ahora no puedes salir')
    if (a.k === 'pase') { const t = p.pases.shift() || no('No tienes ningún pase'); S.pilas[t[0]].push(t[1]) }
    else { if (p.din < R.fianza) no('No te llega'); paga(j, R.fianza, 'banca', 'fianza') }
    p.carcel = 0; di('sale', { por: a.k })
  } else if (a.k === 'comprar' || a.k === 'subastar') {
    if (e.j !== j || e.k !== 'comprar') no('Ahora no hay nada que comprar')
    const c = S.pend, n = CASILLAS[c].precio
    if (a.k === 'comprar') { if (p.din < n) no('No te llega'); S.pend = null; entra(j, -n, 'compra'); S.C[c] = { d: j, c: 0 }; di('compra', { c, n }) }
    else { S.pend = null; S.colaSub.unshift(c); subasta() }
  } else if (a.k === 'puja' || a.k === 'fuera') {
    if (e.k !== 'subasta') no('La subasta ya ha acabado')
    const u = S.sub, l = u.l, k = l.indexOf(j)
    if (u.libre ? k < 0 : e.j !== j) no(u.libre ? 'Ya te has plantado' : 'No te toca pujar')
    if (u.libre && u.de === j) no('Ya vas ganando')
    if (a.k === 'puja') {
      if (a.n <= u.alto) no('Se te han adelantado')
      if (!Number.isInteger(a.n) || a.n < 1) no('Hay que subir la puja')
      if (a.n > p.din) no('No te llega')
      u.alto = a.n; u.de = j
      if (u.libre) { u.l = l.filter((q) => q === j || S.J[q].din > a.n); di('puja', { c: u.c, n: a.n, l: u.l }) } // a quien ya no le llega para subir, no se le espera
      else { u.turno = l[(k + 1) % l.length]; di('puja', { c: u.c, n: a.n }) }
    } else { u.l = l.filter((q) => q !== j); if (!u.libre) u.turno = u.l.length ? u.l[k % u.l.length] : null; di('sePlanta', { c: u.c }) }
    cierraSub()
  } else if (a.k === 'martillo') { // se acaba el tiempo de una subasta abierta. Solo lo manda el servidor
    if (!S.sub?.libre) no('No hay ninguna subasta')
    cierraSub(true)
  } else if (a.k === 'casa') {
    const m = pegas(S, j, a.c, 'casa'); if (m) no(m)
    const c = S.C[a.c]; entra(j, -BARRIOS[CASILLAS[a.c].b].casa, 'casa')
    if (c.c === 4) { S.hoteles--; S.casas += 4 } else S.casas--
    c.c++; di('casa', { c: a.c, n: c.c })
  } else if (a.k === 'vender') {
    const m = pegas(S, j, a.c, 'vender'); if (m) no(m)
    const c = S.C[a.c], de = c.c, a2 = de === 5 ? Math.min(4, S.casas) : de - 1 // si no hay casas para cambiar el hotel, se venden de golpe
    if (de === 5) { S.hoteles++; S.casas -= a2 } else S.casas++
    c.c = a2; entra(j, ((de - a2) * BARRIOS[CASILLAS[a.c].b].casa) / 2, 'vender'); di('vende', { c: a.c, n: a2 })
  } else if (a.k === 'hipoteca') {
    const m = pegas(S, j, a.c, 'hipoteca'); if (m) no(m)
    S.C[a.c].h = 1; entra(j, hipoteca(a.c), 'hipoteca'); di('hipoteca', { c: a.c })
  } else if (a.k === 'levanta') {
    const m = pegas(S, j, a.c, 'levanta'); if (m) no(m)
    delete S.C[a.c].h; entra(j, -levantar(a.c), 'hipoteca'); di('levanta', { c: a.c })
  } else if (a.k === 'pagar') {
    if (e.k !== 'deuda' || e.j !== j) no('No debes nada')
    const d = S.deudas[0]; if (p.din < d.n) no('Todavía no te llega')
    S.deudas.shift(); const resto = S.deudas; S.deudas = []; paga(j, d.n, d.a, d.por); S.deudas = resto; di('pagada', { n: d.n, a: d.a })
  } else if (a.k === 'rendirse') {
    if (e.k !== 'deuda' || e.j !== j) no('Solo puedes rendirte si no te llega para pagar')
    const o = typeof S.deudas[0].a === 'number' && !S.J[S.deudas[0].a].fuera ? S.deudas[0].a : null, mias = suyas(S, j)
    di('quiebra', { a: o })
    mias.forEach((i) => { const c = S.C[i]; if (c.c) { if (c.c === 5) S.hoteles++; else S.casas += c.c; p.din += (c.c * BARRIOS[CASILLAS[i].b].casa) / 2; c.c = 0 } })
    const n = p.din; p.din = 0; p.fuera = vivos(S).length; p.carcel = 0; S.deudas = S.deudas.filter((d) => d.j !== j && d.a !== j)
    if (o != null) { entra(o, n, 'quiebra'); let i10 = 0; mias.forEach((i) => { S.C[i].d = o; if (S.C[i].h) i10 += hipoteca(i) / 10 }); S.J[o].pases.push(...p.pases); if (i10) paga(o, Math.round(i10), 'banca', 'hipoteca') }
    else { mias.forEach((i) => { delete S.C[i]; S.colaSub.push(i) }); p.pases.forEach(([m, t]) => S.pilas[m].push(t)) }
    p.pases = []
    if (vivos(S).length === 1) { S.gana = vivos(S)[0]; S.deudas = []; S.colaSub = []; ev.push({ k: 'gana', j: S.gana }) }
    else if (S.turno === j) siguiente()
  } else if (a.k === 'oferta') {
    const { a: o, doy = [], pido = [], mas = 0 } = a
    if (!S.J[o] || S.J[o].fuera || o === j) no('Con esa persona no se puede')
    if (doy.some((i) => pegas(S, j, i, 'cambio')) || pido.some((i) => pegas(S, o, i, 'cambio'))) no('Alguna de esas calles no se puede cambiar')
    if (!Number.isInteger(mas) || (!doy.length && mas <= 0) || (!pido.length && mas >= 0)) no('Los dos tenéis que dar algo')
    if (mas > p.din) no('No te llega')
    if (-mas > S.J[o].din) no('A la otra persona no le llega')
    S.of = S.of.filter((f) => !(f.j === j && f.a === o)); const f = { id: S.ofn++, j, a: o, doy, pido, mas }
    S.of.push(f); di('oferta', { a: o, f })
  } else if (a.k === 'retira') {
    const f = S.of.find((x) => x.id === a.id && (x.j === j || x.a === j)) || no('Esa propuesta ya no está')
    S.of = S.of.filter((x) => x !== f); di(f.j === j ? 'retira' : 'rechaza', { f })
  } else if (a.k === 'acepta') {
    const f = S.of.find((x) => x.id === a.id && x.a === j) || no('Esa propuesta ya no está')
    if (S.sub) no('Espera a que acabe la subasta')
    if (f.mas > 0 && S.J[f.j].din < f.mas) no('A la otra persona ya no le llega')
    if (f.mas < 0 && p.din < -f.mas) no('No te llega')
    S.of = S.of.filter((x) => x !== f); di('trato', { f })
    if (f.mas) { entra(f.j, -f.mas, 'cambio'); entra(j, f.mas, 'cambio') }
    // quien recibe una calle hipotecada paga en el acto el 10 % a la banca
    const pasa = (l, q) => { let i10 = 0; l.forEach((i) => { S.C[i].d = q; if (S.C[i].h) i10 += hipoteca(i) / 10 }); return Math.round(i10) }
    const x = pasa(f.pido, f.j), y = pasa(f.doy, j)
    if (x) paga(f.j, x, 'banca', 'hipoteca'); if (y) paga(j, y, 'banca', 'hipoteca')
  } else if (a.k === 'terminar') {
    if (e.j !== j || e.k !== 'fin') no('Todavía te queda algo por hacer')
    siguiente()
  } else no('Eso no se puede hacer')

  limpia(); subasta()
  S.v++
  ev.forEach((x) => { if (CUENTA.includes(x.k)) S.log.push({ ...x, i: ++S.logn }) })
  S.log = S.log.slice(-120)
  return { S, ev }
}

// Se acaba el tiempo: gana quien más tiene, contando dinero, calles y casas
export function acabaTiempo(S0) {
  const S = structuredClone(S0), j = orden(S)[0], e = { k: 'gana', j, por: 'tiempo' }
  Object.assign(S, { gana: j, sub: null, pend: null, deudas: [], colaSub: [], of: [], v: S.v + 1 })
  S.log = [...S.log, { ...e, i: ++S.logn }].slice(-120)
  return { S, ev: [e] }
}

// ---------- un jugador razonable (para el ensayo y para las pruebas) ----------
// Lo que vale una calle para alguien: más si le completa el barrio, o si se lo quita a otro que está a punto
export function vale(S, i, j) {
  const x = CASILLAS[i], g = BARRIOS[x.b].c, m = g.filter((k) => k !== i && deQuien(S, k) === j).length, falta = g.length - 1 - m
  let k = 1
  if (x.k === 'calle') k = falta === 0 ? 2.6 : m ? 1.35 : 1.05
  else if (x.k === 'tren') k = [1, 1.3, 1.6, 2][m]
  else k = m ? 1.2 : 0.8
  const rival = vivos(S).find((q) => q !== j && g.every((c) => c === i || deQuien(S, c) === q))
  if (rival != null && x.k === 'calle') k = Math.max(k, 1.6)
  return x.precio * k - (S.C[i]?.h ? hipoteca(i) * 1.1 : 0)
}
const saldoCambio = (S, j, da, recibe, mas) => {
  // cómo queda el tablero después: se valora cada lado con las calles ya cambiadas
  const T = { ...S, C: structuredClone(S.C) }, o = deQuien(S, recibe[0]) ?? deQuien(S, da[0])
  const suma = (X, q) => suyas(X, q).reduce((t, i) => t + vale(X, i, q), 0)
  const antes = suma(S, j), q = recibe.length ? deQuien(S, recibe[0]) : null
  recibe.forEach((i) => { T.C[i].d = j }); da.forEach((i) => { T.C[i].d = q ?? -1 })
  return suma(T, j) - antes + mas + (o == null ? 0 : 0)
}
export function piensa(S, j, rnd = Math.random) {
  const e = espera(S), p = S.J[j]
  const f = !S.sub && S.of.find((x) => x.a === j)
  if (f) {
    const otro = f.j, yoGano = saldoCambio(S, j, f.pido, f.doy, f.mas), leDoyBarrio = f.pido.some((i) => CASILLAS[i].k === 'calle' && BARRIOS[CASILLAS[i].b].c.every((c) => c === i || deQuien(S, c) === otro))
    const yoBarrio = f.doy.some((i) => CASILLAS[i].k === 'calle' && BARRIOS[CASILLAS[i].b].c.every((c) => c === i || deQuien(S, c) === j))
    const pide = leDoyBarrio && !yoBarrio ? 180 : 10
    return { k: yoGano >= pide && p.din + f.mas >= 40 ? 'acepta' : 'retira', id: f.id }
  }
  if (S.sub?.libre ? !S.sub.l.includes(j) || S.sub.de === j : e.j !== j) return null
  const reserva = Math.min(300, 60 + 25 * vivos(S).filter((q) => q !== j).reduce((t, q) => t + Object.keys(BARRIOS).filter((b) => b < 'I' && entero(S, q, b)).length, 0))
  if (e.k === 'subasta') {
    const max = Math.min(p.din - 20, vale(S, S.sub.c, j) * (0.75 + 0.35 * (((S.sub.c * 7 + j * 13) % 10) / 10))), q = max - S.sub.alto, n = Math.floor(S.sub.alto / 10) * 10 + (q > 130 ? 50 : q > 60 ? 20 : 10) // a saltos, para no eternizarse
    return n <= max ? { k: 'puja', n } : { k: 'fuera' }
  }
  if (e.k === 'deuda') {
    if (p.din >= S.deudas[0].n) return { k: 'pagar' }
    if (juntable(S, j) < S.deudas[0].n) return { k: 'rendirse' }
    const m = suyas(S, j), h = m.filter((i) => !pegas(S, j, i, 'hipoteca')).sort((a, b) => vale(S, a, j) / CASILLAS[a].precio - vale(S, b, j) / CASILLAS[b].precio || CASILLAS[a].precio - CASILLAS[b].precio)[0]
    if (h != null && !entero(S, j, CASILLAS[h].b)) return { k: 'hipoteca', c: h }
    const v = m.filter((i) => !pegas(S, j, i, 'vender')).sort((a, b) => a - b)[0]
    return v != null ? { k: 'vender', c: v } : h != null ? { k: 'hipoteca', c: h } : { k: 'rendirse' }
  }
  if (e.k === 'comprar') { const n = CASILLAS[S.pend].precio; return { k: p.din - n >= (vale(S, S.pend, j) > n * 1.5 ? 0 : 40) ? 'comprar' : 'subastar' } }
  // en su turno: construir, levantar hipotecas y proponer cambios
  const obra = suyas(S, j).filter((i) => !pegas(S, j, i, 'casa') && p.din - BARRIOS[CASILLAS[i].b].casa >= reserva).sort((a, b) => (S.C[a].c >= 3) - (S.C[b].c >= 3) || b - a)[0]
  if (obra != null) return { k: 'casa', c: obra }
  const lev = suyas(S, j).filter((i) => S.C[i].h && p.din - levantar(i) >= reserva + 150).sort((a, b) => vale(S, b, j) - vale(S, a, j))[0]
  if (lev != null) return { k: 'levanta', c: lev }
  if (e.k === 'fin' && rnd() < 0.3) { const o = propone(S, j, rnd); if (o) return o }
  if (e.k === 'tirar') {
    if (p.carcel) { const libres = 28 - Object.keys(S.C).length; if (p.pases.length) return { k: 'pase' }; if (libres > 6 && p.din > 250) return { k: 'fianza' } }
    return { k: 'tirar' }
  }
  return { k: 'terminar' }
}
// Un cambio que le complete un barrio y que a la otra persona le pueda interesar
export function propone(S, j, rnd = Math.random) {
  const l = []
  for (const b of 'ABCDEFGH') {
    const g = BARRIOS[b].c, falta = g.filter((i) => deQuien(S, i) !== j)
    if (falta.length !== 1 || deQuien(S, falta[0]) == null || pegas(S, deQuien(S, falta[0]), falta[0], 'cambio')) continue
    const c = falta[0], o = deQuien(S, c), saldo = S.J[j].din - 80
    for (const d of [null, ...suyas(S, j).filter((i) => CASILLAS[i].b !== b && !pegas(S, j, i, 'cambio') && !entero(S, j, CASILLAS[i].b))]) {
      const doy = d == null ? [] : [d], quiere = -saldoCambio(S, o, [c], doy, 0) + 190, mas = Math.ceil(quiere / 10) * 10, m = d != null && mas < 0 ? 0 : Math.max(d == null ? 10 : 0, mas)
      if (m <= saldo && saldoCambio(S, j, doy, [c], -m) > 20) l.push({ k: 'oferta', a: o, doy, pido: [c], mas: m })
    }
  }
  return l.length ? l[Math.floor(rnd() * l.length)] : null
}
