import { la } from './mapa'

export const NOMBRE = { comida: 'Comida', alcohol: 'Alcohol', energia: 'Energía', transporte: 'Transporte' }
export const HACE = { comida: '+1 a cada dado', alcohol: 'un dado más, con riesgo', energia: 'repite el peor dado' }
// Las ventajas (PODER, en reglas.js) dichas a quien la tiene
export const TUYA = { carga: 'sumas 1 a tu dado cuando atacas', escudo: 'sumas 1 a tu dado cuando defiendes', repite: 'si sacas un 1, vuelves a tirar', desempate: 'si atacas, el empate es vuestro. Y si ganas por 0 o 1, robas un recurso', salta: 'puedes moverte dos zonas', cosecha: 'si no te mueves, tu zona da un recurso más', cura: 'si pierdes, te vas a una zona vuestra de al lado y no a la base', minimo: 'tu dado nunca baja de 3' }
export const LOS = ['las niñas', 'los niños'], LOSM = ['Las niñas', 'Los niños'], EQ = ['Niñas', 'Niños']
export const plural = (n, a, b) => `${n} ${n === 1 ? a : b}`
export const mayus = (t) => t.replace(/^./, (c) => c.toUpperCase())
export const a = (z) => `a ${la(z)}`.replace(/^a el /, 'al ')
export const junta = (l) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} y ${l.at(-1)}` : l[0] || '')
export const zonasDe = (S, M, e) => S.o.filter((o, i) => o === e && M.zonas[i].base == null).length

// Qué ha pasado en un turno, zona a zona: [{ z, eq, txt }]. Lo que cambia de manos, primero
export function sucesos(M, r) {
  const de = (b) => { const g = b.empate ? null : b.gana ? b.eq : 1 - b.eq, x = Math.max(b.ta, b.td), y = Math.min(b.ta, b.td); return { z: b.z, eq: g, cambia: g !== b.dueno, txt: b.empate ? `Empate a ${b.ta}: de nadie` : g === b.dueno ? `Aguantan ${LOS[g]}, ${x} a ${y}` : `Para ${LOS[g]}, ${x} a ${y}`, corto: `${x}-${y}` } }
  return [...r.batallas.map(de), ...r.libres.map((l) => ({ z: l.z, eq: l.eq, cambia: true, txt: `Para ${LOS[l.eq]}, sin pelea`, corto: 'Libre' }))].sort((x, y) => y.cambia - x.cambia || M.zonas[y.z].v - M.zonas[x.z].v)
}
// Parte de guerra para pegar en WhatsApp. Lo lee todo el grupo: del pícaro solo se cuenta lo que se vio en una batalla
export function parte(S, M, T, r) {
  const l = [`⚔️ *${T.titulo[0]}* · Parte de guerra del turno ${S.turno}`, '']
  for (const b of r.batallas) { const z = M.zonas[b.z], g = b.gana ? b.eq : 1 - b.eq; l.push(b.empate ? `🤝 ${z.n}: empate a ${b.ta}, no es de nadie` : `${['🎀', '💙'][g]} ${z.n}: ${LOS[g]} ${!b.choque && !b.gana ? 'aguantan' : 'ganan'} ${Math.max(b.ta, b.td)} a ${Math.min(b.ta, b.td)}${b.robo ? ` y roban 1 de ${NOMBRE[b.robo].toLowerCase()}` : ''}`) }
  for (const e of [0, 1]) { const q = r.libres.filter((x) => x.eq === e).map((x) => la(M.zonas[x.z])); if (q.length) l.push(`🚩 ${LOSM[e]} toman sin tirar ${junta(q)}`) }
  for (const e of [0, 1]) if (r.cobro[e].distritos.length) l.push(`👑 Distrito completo para ${LOS[e]}: ${junta(r.cobro[e].distritos.map((d) => T.distritos[d].n))}`)
  l.push('', `📊 Niñas ${r.fin.pts[0]} (+${r.cobro[0].pts}) · Niños ${r.fin.pts[1]} (+${r.cobro[1].pts})`)
  return l.join('\n')
}
