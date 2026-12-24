// Monopiñita: las reglas, sin pantalla ni base de datos. Todo lo que pasa sale de jugar(), que recibe la partida, quién juega y qué hace,
// y devuelve la partida nueva y la lista de cosas que han pasado, en orden, para contarlas o animarlas.
// Aquí no hay nombres ni textos del grupo: vienen aparte (contenido).

export const N = 36, SALIDA = 0, FUERA = 6, BOTE = 18, ECHADO = 24
export const R = { inicial: 1200, salida: 250, porDia: 5, tope: 10, compras: 1, fianza: 60, intentos: 2, robo: 60, rescate: 300, opa: 1.5, opaCasa: 2, casa: 1.5, maxCasitas: 3, ofertas: 3 }

// Barrios: color, precio de cada casita y casillas
export const BARRIOS = {
  A: { color: '#8a5a3a', casita: 50, c: [1, 3, 5] }, B: { color: '#46b4e8', casita: 70, c: [7, 9, 10] }, C: { color: '#e85aa8', casita: 90, c: [12, 14, 15] },
  D: { color: '#f08a24', casita: 110, c: [16, 17, 19] }, E: { color: '#dc2a3f', casita: 130, c: [22, 23, 25] }, F: { color: '#f2c21c', casita: 150, c: [27, 28, 29] },
  G: { color: '#2b57c9', casita: 180, c: [31, 33, 35] }, T: { color: '#3b3f52', casita: 0, c: [11, 21, 30] },
}
const PRECIO = { 1: 100, 3: 100, 5: 120, 7: 140, 9: 140, 10: 160, 12: 180, 14: 180, 15: 200, 16: 220, 17: 220, 19: 240, 22: 260, 23: 260, 25: 280, 27: 300, 28: 300, 29: 320, 31: 350, 33: 350, 35: 400, 11: 200, 21: 200, 30: 200 }
const BASE = { 1: 20, 3: 20, 5: 25, 7: 30, 9: 30, 10: 35, 12: 40, 14: 40, 15: 45, 16: 50, 17: 50, 19: 55, 22: 60, 23: 60, 25: 65, 27: 70, 28: 70, 29: 75, 31: 85, 33: 85, 35: 100 }
const TREN = [0, 40, 80, 150], POR_CASITAS = [1, 2.25, 3, 4]
const OTRAS = { 0: 'salida', 6: 'fuera', 18: 'bote', 24: 'echado', 2: 'sorpresa', 13: 'sorpresa', 26: 'sorpresa', 8: 'mensaje', 20: 'mensaje', 32: 'mensaje', 4: 'pago', 34: 'pago' }
export const PAGO = { 4: 100, 34: 150 }
export const CASILLAS = Array.from({ length: N }, (_, i) => {
  const b = Object.keys(BARRIOS).find((k) => BARRIOS[k].c.includes(i))
  return b ? { i, k: b === 'T' ? 'tren' : 'calle', b, precio: PRECIO[i], base: BASE[i] || 0 } : { i, k: OTRAS[i] }
})
const redondo = (n) => Math.round(n / 5) * 5

export const deQuien = (S, i) => S.C[i]?.d ?? null
export const suyas = (S, j) => Object.keys(S.C).map(Number).filter((i) => S.C[i].d === j)
export const enBarrio = (S, j, b) => BARRIOS[b].c.filter((i) => deQuien(S, i) === j).length
// Está en su casa: la calle lleva su nombre y además es suya. Cobra la mitad más.
export const enCasa = (S, i) => { const o = deQuien(S, i); return o != null && S.casas[i] === S.J[o].name }
export function alquiler(S, i, casitas = S.C[i]?.c || 0) {
  const x = CASILLAS[i], o = deQuien(S, i)
  if (o == null) return 0
  if (x.k === 'tren') return TREN[enBarrio(S, o, 'T')]
  const n = enBarrio(S, o, x.b), junta = casitas ? 1 : n === 3 ? 2 : n === 2 ? 1.5 : 1
  return redondo(x.base * POR_CASITAS[casitas] * junta * (enCasa(S, i) ? R.casa : 1))
}
// Los seis alquileres posibles de una calle: sola, con dos del barrio, con el barrio entero y con 1, 2 y 3 casitas
export const tabla = (S, i) => { const x = CASILLAS[i], k = enCasa(S, i) ? R.casa : 1; return [1, 1.5, 2, ...POR_CASITAS.slice(1)].map((m) => redondo(x.base * m * k)) }
export const cualToca = (S, i) => S.C[i]?.c ? 2 + S.C[i].c : Math.max(0, enBarrio(S, deQuien(S, i), CASILLAS[i].b) - 1)
export const TRENES = TREN
export const precioOpa = (S, i) => redondo(S.C[i].p * (enCasa(S, i) ? R.opaCasa : R.opa))
export const fortuna = (S, j) => S.J[j].din + suyas(S, j).reduce((a, i) => a + CASILLAS[i].precio + (S.C[i].c || 0) * BARRIOS[CASILLAS[i].b].casita, 0)
export const puedeCasita = (S, j, i) => CASILLAS[i].k === 'calle' && deQuien(S, i) === j && S.C[i].c < R.maxCasitas && enBarrio(S, j, CASILLAS[i].b) >= 2
export const orden = (S) => S.J.map((_, j) => j).sort((a, b) => fortuna(S, b) - fortuna(S, a) || a - b)

// gente: [{ id, name }]; casas: { casilla: nombre de quien le da nombre }; mazos: { sorpresa: [{ e, n, c }], mensaje: […] } (solo lo que hace cada tarjeta)
export function nueva({ gente, casas = {}, mazos }) {
  // Cada uno sale con la calle que lleva su nombre, y con menos dinero cuanto más cara es
  const C = {}, casa = gente.map((p) => { const i = Object.keys(casas).find((c) => casas[c] === p.name); if (i) C[i] = { d: gente.indexOf(p), c: 0, p: CASILLAS[i].precio }; return i })
  return {
    v: 1, dia: 0, malo: BOTE, bote: 100, C, casas, mazos, of: [], ofn: 1, log: [], logn: 0, pilas: { sorpresa: [], mensaje: [] },
    J: gente.map((p, j) => ({ id: p.id, name: p.name, pos: 0, din: R.inicial - (casa[j] ? CASILLAS[casa[j]].precio : 0), tir: 0, hoy: 0, fuera: 0, dob: 0, pases: 0, vac: 0, ruinas: 0, vueltas: 0, cobrado: 0, pend: [] })),
  }
}
export function amanece(S) {
  const s = structuredClone(S); s.dia++; s.v++
  s.J.forEach((p) => { p.tir = Math.min(R.tope, p.tir + R.porDia); p.hoy = 0 })
  return s
}

const CUENTA = ['compra', 'opa', 'renta', 'echado', 'ruina', 'bote', 'malo', 'casita', 'trato', 'embargo', 'oferta', 'rechaza']
class Error2 extends Error {}
export const esRegla = (e) => e instanceof Error2
const no = (t) => { throw new Error2(t) }

export function jugar(S0, j, a, rnd = Math.random) {
  const S = structuredClone(S0), p = S.J[j], ev = []
  const di = (k, x = {}) => ev.push({ k, j, ...x })
  const da = (q, n, por) => { S.J[q].din += n; if (n) ev.push({ k: 'din', j: q, n, por }) }

  // Cobrar a alguien. Si no le llega, vende casitas a mitad de precio y luego calles a la banca (vuelven a estar libres). La que lleva su nombre no se la quitan. Si ni así, a la ruina y rescate.
  function paga(q, n, a, por) {
    const Q = S.J[q]
    while (Q.din < n) {
      const mias = suyas(S, q), con = mias.filter((i) => S.C[i].c > 0).sort((x, y) => x - y)[0], i = con ?? mias.filter((x) => !enCasa(S, x)).sort((x, y) => CASILLAS[x].precio - CASILLAS[y].precio)[0]
      if (i == null) break
      if (con != null) { S.C[i].c--; Q.din += BARRIOS[CASILLAS[i].b].casita / 2; ev.push({ k: 'embargo', j: q, c: i, casita: 1 }) }
      else { delete S.C[i]; Q.din += CASILLAS[i].precio; S.of = S.of.filter((o) => o.pide !== i && o.da !== i); ev.push({ k: 'embargo', j: q, c: i }) }
    }
    const t = Math.min(n, Q.din)
    da(q, -t, por)
    if (a === 'bote') S.bote += t
    else if (a != null) { da(a, t, por); S.J[a].cobrado += t }
    if (t < n) { Q.ruinas++; ev.push({ k: 'ruina', j: q, a: typeof a === 'number' ? a : null }); da(q, R.rescate, 'rescate') }
    return t
  }
  function mueve(n) {
    const de = p.pos, a = (de + n + N) % N
    p.pos = a; di('mueve', { de, n })
    if (n > 0 && de + n >= N) { p.vueltas++; da(j, R.salida, 'salida') }
  }
  function fuera(por) { di('echado', { por }); p.pos = FUERA; p.fuera = R.intentos; p.dob = 0 }
  function cae(hondo = 0) {
    const i = p.pos, x = CASILLAS[i], o = deQuien(S, i)
    di('cae', { c: i })
    if (x.precio) {
      if (o == null) return p.hoy >= R.compras ? di('tope', { c: i }) : p.pend.push({ k: 'comprar', c: i })
      if (o === j) return di('micasa', { c: i })
      if (S.malo === i) di('sinpagar', { c: i, o, por: 'malo' })
      else if (S.J[o].fuera) di('sinpagar', { c: i, o, por: 'fuera' })
      else if (p.vac) { p.vac--; di('sinpagar', { c: i, o, por: 'vacuna' }) }
      else { const n = alquiler(S, i); di('renta', { c: i, o, n }); paga(j, n, o, 'renta') }
      if (deQuien(S, i) === o && !S.C[i].c) p.pend.push({ k: 'opa', c: i })
      return
    }
    if (x.k === 'pago') { di('pago', { c: i, n: PAGO[i] }); return void paga(j, PAGO[i], 'bote', 'pago') }
    if (x.k === 'bote') { const n = S.bote; S.bote = 0; di('bote', { n }); return da(j, n, 'bote') }
    if (x.k === 'echado') return fuera('casilla')
    if (x.k === 'sorpresa' || x.k === 'mensaje') return tarjeta(x.k, hondo)
  }
  function tarjeta(m, hondo) {
    const pila = S.pilas[m]
    if (!pila.length) { const t = S.mazos[m].map((_, n) => n); while (t.length) pila.push(t.splice(Math.floor(rnd() * t.length), 1)[0]) }
    const t = pila.pop(), x = S.mazos[m][t], otros = S.J.map((_, q) => q).filter((q) => q !== j)
    di('tarjeta', { m, t })
    if (x.e === 'din') x.n > 0 ? da(j, x.n, 'tarjeta') : paga(j, -x.n, 'bote', 'tarjeta')
    else if (x.e === 'todos' && x.n > 0) { let t = 0; otros.forEach((q) => { const n = Math.min(x.n, S.J[q].din); S.J[q].din -= n; t += n }); da(j, t, 'tarjeta') }
    else if (x.e === 'todos') { const t = paga(j, -x.n * otros.length, null, 'tarjeta'), n = Math.floor(t / otros.length); otros.forEach((q) => { S.J[q].din += n }) }
    else if (x.e === 'calles') da(j, x.n * suyas(S, j).length, 'tarjeta')
    else if (x.e === 'casitas') { const n = suyas(S, j).reduce((s, i) => s + S.C[i].c, 0) * x.n; if (n) paga(j, n, 'bote', 'tarjeta') }
    else if (x.e === 'rico') { const q = orden(S).find((k) => k !== j), n = Math.min(x.n, S.J[q].din); di('rico', { q, n }); da(q, -n, 'tarjeta'); da(j, n, 'tarjeta') }
    else if (x.e === 'pase') p.pases++
    else if (x.e === 'vacuna') p.vac++
    else if (x.e === 'tirada') p.tir++
    else if (x.e === 'fuera') fuera('tarjeta')
    else if (x.e === 'malo') { const i = suyas(S, j).sort((a, b) => alquiler(S, b) - alquiler(S, a))[0]; if (i != null) { S.malo = i; di('malo', { c: i, o: j, n: 0 }) } }
    else if (x.e === 'casita') { const i = suyas(S, j).filter((c) => puedeCasita(S, j, c)).sort((a, b) => b - a)[0]; if (i != null) { S.C[i].c++; di('casita', { c: i, gratis: 1 }) } else da(j, x.n, 'tarjeta') }
    else if (x.e === 'ir' && hondo < 2) { mueve(x.c === p.pos ? N : (x.c - p.pos + N) % N); cae(hondo + 1) }
    else if (x.e === 'atras' && hondo < 2) { mueve(-x.n); cae(hondo + 1) }
  }

  // Lo que se cuenta en las noticias y en «mientras no estabas»
  function cierra() {
    S.v++
    ev.forEach((e) => { if (CUENTA.includes(e.k)) S.log.push({ ...e, i: ++S.logn, dia: S.dia }) })
    S.log = S.log.slice(-250)
    return { S, ev }
  }
  const espera = p.pend[0]
  if (a.k === 'tirar') {
    if (espera) no('Primero termina lo que tienes a medias')
    if (p.tir < 1) no('No te quedan tiradas')
    p.tir--
    const d = a.d || [1 + Math.floor(rnd() * 6), 1 + Math.floor(rnd() * 6)], s = d[0] + d[1], doble = d[0] === d[1]
    di('dados', { d })
    let sale = false
    if (p.fuera) {
      if (doble) { p.fuera = 0; sale = true; di('vuelve', { por: 'dobles' }) }
      else if (--p.fuera > 0) { di('sigue', { q: p.fuera }); return cierra() }
      else { di('vuelve', { por: 'fianza' }); paga(j, R.fianza, 'bote', 'fianza') }
    }
    p.dob = doble && !sale ? p.dob + 1 : 0
    if (p.dob === 3) { fuera('dobles'); return cierra() }
    if (s === 7) p.pend.push({ k: 'malo' })
    mueve(s); cae()
    if (doble && !sale && !p.fuera) { p.tir++; di('otra') }
  } else if (a.k === 'pasar') {
    if (!espera) no('No hay nada que pasar')
    p.pend.shift(); di('pasa', { c: espera.c, de: espera.k })
  } else if (a.k === 'comprar') {
    if (espera?.k !== 'comprar') no('Ahora no puedes comprar')
    const x = CASILLAS[espera.c]
    if (deQuien(S, espera.c) != null) { p.pend.shift(); di('tarde', { c: espera.c, o: deQuien(S, espera.c) }) }
    else {
      if (p.din < x.precio) no('No te llega')
      p.pend.shift(); p.hoy++; da(j, -x.precio, 'compra'); S.C[espera.c] = { d: j, c: 0, p: x.precio }; di('compra', { c: espera.c, n: x.precio })
    }
  } else if (a.k === 'opa') {
    if (espera?.k !== 'opa') no('Ahora no puedes quitarla')
    const i = espera.c, o = deQuien(S, i)
    if (o == null || o === j || S.C[i].c) { p.pend.shift(); di('tarde', { c: i, o }) }
    else {
      const n = precioOpa(S, i)
      if (p.din < n) no('No te llega')
      p.pend.shift(); da(j, -n, 'opa'); da(o, n, 'opa'); S.C[i] = { d: j, c: 0, p: n }; S.of = S.of.filter((f) => f.pide !== i && f.da !== i); di('opa', { c: i, o, n })
    }
  } else if (a.k === 'malo') {
    if (espera?.k !== 'malo') no('Ahora no puedes mover al malo')
    const o = deQuien(S, a.c)
    if (o == null || o === j) no('Elige una calle de otra persona')
    if (a.c === S.malo) no('Ya está ahí')
    p.pend.shift(); S.malo = a.c
    const n = Math.min(R.robo, S.J[o].din); di('malo', { c: a.c, o, n }); da(o, -n, 'robo'); da(j, n, 'robo')
  } else if (a.k === 'casita') {
    if (!puedeCasita(S, j, a.c)) no('Ahí no puedes construir')
    const n = BARRIOS[CASILLAS[a.c].b].casita
    if (p.din < n) no('No te llega')
    da(j, -n, 'casita'); S.C[a.c].c++; S.of = S.of.filter((f) => f.pide !== a.c && f.da !== a.c); di('casita', { c: a.c })
  } else if (a.k === 'derriba') {
    if (deQuien(S, a.c) !== j || !S.C[a.c].c) no('Ahí no hay casitas')
    S.C[a.c].c--; da(j, BARRIOS[CASILLAS[a.c].b].casita / 2, 'derriba'); di('derriba', { c: a.c })
  } else if (a.k === 'volver') {
    if (!p.fuera) no('Ya estás dentro')
    if (a.pase) { if (!p.pases) no('No tienes pase'); p.pases-- } else { if (p.din < R.fianza) no('No te llega'); paga(j, R.fianza, 'bote', 'fianza') }
    p.fuera = 0; di('vuelve', { por: a.pase ? 'pase' : 'fianza' })
  } else if (a.k === 'oferta') {
    const { pide, da: doy = null, mas = 0 } = a, o = deQuien(S, pide)
    if (o == null || o === j) no('Esa calle no se puede pedir')
    if (S.C[pide].c || (doy != null && (deQuien(S, doy) !== j || S.C[doy].c))) no('Con casitas no se puede cambiar')
    if (!Number.isInteger(mas) || Math.abs(mas) > 5000 || (doy == null && mas <= 0)) no('Ofrece algo a cambio')
    if (mas > p.din) no('No te llega')
    if (S.of.filter((f) => f.j === j).length >= R.ofertas) no(`Solo puedes tener ${R.ofertas} propuestas a la vez`)
    const f = { id: S.ofn++, j, a: o, pide, da: doy, mas }
    S.of.push(f); di('oferta', { ...f, a: o })
  } else if (a.k === 'retira') {
    const f = S.of.find((x) => x.id === a.id && (x.j === j || x.a === j)) || no('Esa propuesta ya no está')
    S.of = S.of.filter((x) => x !== f); di(f.j === j ? 'retira' : 'rechaza', { f })
  } else if (a.k === 'acepta') {
    const f = S.of.find((x) => x.id === a.id && x.a === j) || no('Esa propuesta ya no está')
    if (f.mas > 0 && S.J[f.j].din < f.mas) no('A la otra persona ya no le llega')
    if (f.mas < 0 && p.din < -f.mas) no('No te llega')
    S.C[f.pide].d = f.j; if (f.da != null) S.C[f.da].d = j
    da(f.j, -f.mas, 'cambio'); da(j, f.mas, 'cambio')
    S.of = S.of.filter((x) => ![x.pide, x.da].some((i) => i != null && (i === f.pide || i === f.da))); di('trato', { f })
  } else no('Eso no se puede hacer')
  return cierra()
}

// Lo que haría alguien razonable (para el ensayo y para probar los precios). Devuelve una acción, o null si ha terminado.
export function piensa(S, j, rnd = Math.random) {
  const p = S.J[j], e = p.pend[0], colchon = 150
  const quiere = (i) => { const b = CASILLAS[i].b, n = enBarrio(S, j, b); return (S.casas[i] === p.name ? 2 : 0) + n + (b === 'T' ? 0.3 : 0) }
  if (e?.k === 'comprar') return { k: deQuien(S, e.c) == null && p.din >= CASILLAS[e.c].precio + 60 ? 'comprar' : 'pasar' }
  if (e?.k === 'opa') return { k: deQuien(S, e.c) != null && deQuien(S, e.c) !== j && !S.C[e.c].c && quiere(e.c) >= 1 && p.din >= precioOpa(S, e.c) + colchon ? 'opa' : 'pasar' }
  if (e?.k === 'malo') { const c = Object.keys(S.C).map(Number).filter((i) => S.C[i].d !== j && i !== S.malo).sort((a, b) => alquiler(S, b) - alquiler(S, a)); return c.length ? { k: 'malo', c: c[Math.floor(rnd() * Math.min(4, c.length))] } : { k: 'pasar' } }
  const f = S.of.find((x) => x.a === j)
  if (f) {
    const vale = (i, q) => (i == null ? 0 : CASILLAS[i].precio * (1 + 0.45 * (enBarrio(S, q, CASILLAS[i].b) - (deQuien(S, i) === q ? 1 : 0)) + (S.casas[i] === S.J[q].name ? 0.6 : 0)))
    return { k: vale(f.da, j) + f.mas >= vale(f.pide, j) * 1.15 && (f.mas >= 0 || p.din >= -f.mas) ? 'acepta' : 'retira', id: f.id }
  }
  const c = suyas(S, j).filter((i) => puedeCasita(S, j, i) && p.din >= BARRIOS[CASILLAS[i].b].casita + colchon).sort((a, b) => S.C[a].c - S.C[b].c || b - a)[0]
  if (c != null) return { k: 'casita', c }
  if (p.fuera && p.tir && p.pases) return { k: 'volver', pase: 1 }
  return p.tir ? { k: 'tirar' } : null
}
