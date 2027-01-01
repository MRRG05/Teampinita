// Un jugador automático, para medir la dificultad y para hacer capturas. torpe: compra y coloca al azar; normal: con algo de criterio; listo: bien colocados y mejoras con cabeza
import { EQUIPO, QUIEN } from './datos'
import { ALTO, ANCHO, PASO, camino } from './motor'

// Cuánto camino alcanza desde un sitio
const alcance = (mapa, x, y, r) => camino(mapa).reduce((a, v) => { for (let i = 0; i < v.xs.length; i += 5) if (Math.hypot(v.xs[i] - x, v.ys[i] - y) < r) a += 1; return a }, 0)
const ORDEN = { listo: ['miguel', 'carmen', 'michel', 'claudia', 'antonio', 'mario', 'camille', 'esther', 'paula', 'alvarito', 'pablo', 'mabel', 'andrea', 'cristina'], normal: ['miguel', 'carmen', 'camille', 'antonio', 'mario', 'michel', 'claudia', 'cristina', 'esther', 'alvarito', 'mabel', 'pablo', 'paula', 'andrea'] }
const RAMA = { miguel: 'a', carmen: 'a', michel: 'a', camille: 'a', antonio: 'b', mario: 'a', esther: 'a', alvarito: 'a', paula: 'a', pablo: 'a', mabel: 'a', andrea: 'b', cristina: 'a', claudia: 'a' }

export function sitio(p, k, nivel = 'normal') {
  const r = EQUIPO[k].s.rango; let m = null, mv = -1
  for (let i = 0; i < (nivel === 'torpe' ? 40 : nivel === 'normal' ? 90 : 500); i++) { const x = 30 + p.rnd() * (ANCHO - 60), y = 62 + p.rnd() * (ALTO - 80); if (!p.cabe(k, x, y)) continue; const v = nivel === 'torpe' ? 1 : alcance(p.mapa, x, y, r); if (v > mv) { mv = v; m = [x, y] } if (nivel === 'torpe') break }
  return m
}
export function compra(p, nivel = 'normal', cola = []) {
  const orden = nivel === 'torpe' ? QUIEN : ORDEN[nivel]
  for (let i = 0; i < 60; i++) {
    const falta = orden.filter((k) => !p.esta(k)), op = []
    if (nivel === 'torpe') {
      for (const k of falta) if (p.$ >= p.precioDe(k)) op.push(() => { const s = sitio(p, k, nivel); return s && p.pon(k, ...s) })
      for (const c of p.equipo) { for (const r of ['a', 'b']) if (p.mejora(c, r).puede) op.push(() => p.sube(c, r)); if ((c.a > 2 || c.b > 2) && p.$ >= p.precioCafe(c)) op.push(() => p.cafe(c)) }
      if (!op.length || p.rnd() < 0.25) return
      op[Math.floor(p.rnd() * op.length)](); continue
    }
    // lo siguiente que toca: alguien nuevo o la mejora más barata de quienes ya están. Si no llega, ahorra
    const k = falta[0], mejoras = []
    for (const c of p.equipo) for (const r of ['a', 'b']) { const q = p.mejora(c, r); if (!q.m || q.cerrada) continue; if (c[r] === 2 && RAMA[c.k] !== r) continue; if (RAMA[c.k] !== r && p.ola < 14) continue; mejoras.push([q.$ * (c[r] === 2 ? (p.ola > 12 ? (nivel === 'listo' ? 0.25 : 0.45) : 9) : RAMA[c.k] === r ? 1 : 1.4), () => p.sube(c, r), q.$]) }
    for (const c of p.equipo) if (c.a > 2 || c.b > 2) mejoras.push([p.precioCafe(c) * 2.2, () => p.cafe(c), p.precioCafe(c)])
    mejoras.sort((a, b) => a[0] - b[0])
    const nuevo = k && [p.precioDe(k) * (p.equipo.length < 5 ? 0.6 : 0.95), () => { const s = sitio(p, k, nivel); return s && p.pon(k, ...s) }, p.precioDe(k)]
    const m = mejoras[0] && (!nuevo || mejoras[0][0] < nuevo[0]) ? mejoras[0] : nuevo
    if (!m || m[2] > p.$ || !m[1]()) return
  }
}
export function juega(p, { nivel = 'normal', tope = 40 } = {}) {
  const olas = []
  while (!p.fin && p.ola < tope) {
    compra(p, nivel); p.empieza(); const v = p.vidas, t = p.t
    while (p.viva && !p.fin && p.t - t < 400) {
      for (let i = 0; i < 60 && p.viva; i++) p.paso(PASO)
      p.ev.length = 0; if (nivel !== 'torpe') compra(p, nivel)
      if (p.pinatas.length > 25 || p.pinatas.some((e) => e.K.grande)) { for (const c of p.activas()) p.activa(c); p.foto() }
    }
    if (p.viva && !p.fin) { p.atasco = true; olas.push({ n: p.ola, atasco: 1 }); break }
    olas.push({ n: p.ola, vidas: p.vidas, pierde: v - p.vidas, $: p.$, s: Math.round(p.t - t) })
  }
  return { olas }
}
