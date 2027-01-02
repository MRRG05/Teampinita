// Un jugador automático, para medir la dificultad y para hacer capturas. torpe: compra y coloca al azar; normal: con algo de criterio; listo: bien colocados y mejoras con cabeza
import { EQUIPO, QUIEN } from './datos'
import { ALTO, ANCHO } from './camino'
import { cubre, mejorDir, zona } from './formas'
import { PASO } from './motor'

const ORDEN = { listo: ['miguel', 'carmen', 'michel', 'claudia', 'antonio', 'mario', 'camille', 'esther', 'paula', 'alvarito', 'pablo', 'mabel', 'andrea', 'cristina'], normal: ['miguel', 'carmen', 'camille', 'antonio', 'mario', 'michel', 'claudia', 'cristina', 'esther', 'alvarito', 'mabel', 'pablo', 'paula', 'andrea'] }
const RAMA = { miguel: 'a', carmen: 'a', michel: 'a', camille: 'a', antonio: 'b', mario: 'a', esther: 'a', alvarito: 'a', paula: 'a', pablo: 'a', mabel: 'a', andrea: 'b', cristina: 'a', claudia: 'a' }

// Un sitio y hacia dónde mirar. El listo prueba muchos y se queda con el que más camino cubre
export function sitio(p, k, nivel = 'normal') {
  const s = EQUIPO[k].s, q = { ...s, forma: s.forma === 'nada' ? 'circulo' : s.forma === 'todo' ? 'circulo' : s.forma, rango: s.rango || 200 }; let m = null, mv = -1
  for (let i = 0, n = 0; i < 900 && n < (nivel === 'torpe' ? 1 : nivel === 'normal' ? 12 : 70); i++) {
    const x = 30 + p.rnd() * (ANCHO - 60), y = 62 + p.rnd() * (ALTO - 80); if (!p.cabe(k, x, y)) continue
    n++; const dir = mejorDir(p.mapa, q, x, y), v = nivel === 'torpe' ? 1 : cubre(p.mapa, zona(p.mapa, q, x, y, dir)); if (v > mv) { mv = v; m = [x, y, dir] }
  }
  return m
}
export function compra(p, nivel = 'normal', orden = nivel === 'torpe' ? QUIEN : ORDEN[nivel]) {
  for (let i = 0; i < 60; i++) {
    const falta = orden.filter((k) => !p.esta(k)), op = []
    if (nivel === 'torpe') {
      for (const k of falta) if (p.$ >= p.precioDe(k)) op.push(() => { const s = sitio(p, k, nivel); return s && p.pon(k, ...s) })
      for (const c of p.equipo) { for (const r of ['a', 'b']) if (p.mejora(c, r).puede) op.push(() => p.sube(c, r)); if ((c.a > 2 || c.b > 2) && p.$ >= p.precioCafe(c)) op.push(() => p.cafe(c)) }
      if (!op.length || p.rnd() < 0.25) return
      op[Math.floor(p.rnd() * op.length)](); continue
    }
    // lo siguiente que toca: alguien nuevo o la mejora más barata de quienes ya están. Si no llega, ahorra
    const mejoras = [], urge = (que, desde, cada, tope) => p.ola >= desde && p.equipo.filter((c) => que(c.s)).length < Math.min(tope, 1 + Math.floor((p.ola - desde) / cada)) * (nivel === 'listo' ? 1 : 0.6)
    const rompe = (s) => s.fuerte || s.dotDuro, ve = (s) => s.ve, zonas = (s) => ['pulso', 'gas', 'obus', 'frascos', 'chorro', 'rayo', 'expulsa'].includes(s.tipo), faltan = [urge(rompe, 14, 3, 6) && rompe, urge(ve, 9, 5, 5) && ve, urge(zonas, 9, 3, 6) && zonas].filter(Boolean) // quien rompa el turrón y quien vea a las de incógnito
    const prisa = (s, antes) => (faltan.some((q) => q(s) && !(antes && q(antes))) ? 0.35 : 1), k = [...falta].sort((a, b) => prisa({ tipo: EQUIPO[a].tipo, ...EQUIPO[a].s }) - prisa({ tipo: EQUIPO[b].tipo, ...EQUIPO[b].s }))[0]
    for (const c of p.equipo) for (const r of ['a', 'b']) { const q = p.mejora(c, r); if (!q.m || q.cerrada) continue; if (c[r] === 2 && RAMA[c.k] !== r) continue; if (RAMA[c.k] !== r && p.ola < 14) continue; const t = { ...c.s }; q.m.f(t); mejoras.push([prisa(t, c.s) * q.$ * (c[r] === 2 ? (p.ola > 12 ? (nivel === 'listo' ? 0.25 : 0.45) : 9) : RAMA[c.k] === r ? 1 : 1.4), () => { const ok = p.sube(c, r); if (ok && nivel === 'listo') p.orienta(c, mejorDir(p.mapa, c.s, c.x, c.y)); return ok }, q.$]) }
    for (const c of p.equipo) if (c.a > 2 || c.b > 2) mejoras.push([p.precioCafe(c) * 2.2, () => p.cafe(c), p.precioCafe(c)])
    mejoras.sort((a, b) => a[0] - b[0])
    const nuevo = k && [prisa({ tipo: EQUIPO[k].tipo, ...EQUIPO[k].s }) * p.precioDe(k) * (p.equipo.length < 5 ? 0.6 : 0.95), () => { const s = sitio(p, k, nivel); return s && p.pon(k, ...s) }, p.precioDe(k)]
    const m = mejoras[0] && (!nuevo || mejoras[0][0] < nuevo[0]) ? mejoras[0] : nuevo
    if (!m || m[2] > p.$ || !m[1]()) return
  }
}
// extra: caramelos de más por oleada, en tanto por uno, para que se parezca a alguien que juega muy bien
export function juega(p, { nivel = 'normal', tope = 40, orden, extra = 0 } = {}) {
  const olas = []
  while (!p.fin && p.ola < tope) {
    compra(p, nivel, orden); p.empieza(); const v = p.vidas, t = p.t; p.$ += Math.round(extra * (90 + 12 * Math.min(p.ola, 60) + p.ola * 14))
    let lejos = 0, juntas = 0; const jefes = {}
    while (p.viva && !p.fin && p.t - t < 400) {
      for (let i = 0; i < 60 && p.viva; i++) p.paso(PASO)
      for (const e of p.pinatas) { const q = e.d / p.vias[e.via].largo; if (!e.K.vuela) lejos = Math.max(lejos, q); if (e.j) jefes[e.j] = Math.round(q * 100) }
      juntas = Math.max(juntas, p.pinatas.length); for (const e of p.ev) if (e.k === 'escapa' && e.e.j) jefes[e.e.j] = 999
      p.ev.length = 0; if (nivel !== 'torpe') compra(p, nivel, orden)
      if (p.pinatas.length > 25 || p.pinatas.some((e) => e.K.grande)) { for (const c of p.activas()) p.activa(c); p.foto() }
    }
    if (p.viva && !p.fin) { p.atasco = true; olas.push({ n: p.ola, atasco: 1 }); break }
    olas.push({ n: p.ola, vidas: p.vidas, pierde: v - p.vidas, $: p.$, s: Math.round(p.t - t), lejos: Math.round(lejos * 100), juntas, jefes })
  }
  return { olas }
}
