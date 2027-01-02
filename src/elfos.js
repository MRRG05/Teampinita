// Mesa L (prácticas): póker para practicar contra dos elfos que juegan en el servidor (supabase/085_elfos.sql).
// Cada llamada devuelve de golpe todo lo que pasa hasta que te vuelve a tocar, en fotos con la misma forma que get_poker. Aquí se van
// enseñando de una en una, y la pantalla de la mesa (Poker.jsx) las pinta como si fueran una partida normal.
import { rango } from './poker'

export const ELFOS = [{ id: -1, name: 'Polvorón', cara: 0 }, { id: -2, name: 'Zambombo', cara: 1 }]
export const FICHAS_ELFOS = [20, 30, 50]
const uri = (s) => `data:image/svg+xml,${encodeURIComponent(s)}`
const T = 'stroke="#2b1608" stroke-linecap="round" stroke-linejoin="round"'
// Polvorón, de verde y con gafas; Zambombo, de rojo y con cara de no haber roto un plato
export const elfoSrc = (n) => uri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="${n ? '#ffe3a6' : '#cfeadb'}"/><path d="M22 58C10 54 4 44 3 35c10 0 19 4 24 12ZM78 58c12-4 18-14 19-23-10 0-19 4-24 12Z" fill="#f2b98d" ${T} stroke-width="2.600"/><path d="M20 100c2-12 12-17 30-17s28 5 30 17Z" fill="${n ? '#c22a35' : '#23824a'}" ${T} stroke-width="2.600"/><ellipse cx="50" cy="60" rx="28" ry="27" fill="#ffcfa6" ${T} stroke-width="2.600"/><circle cx="33" cy="69" r="5" fill="#ff9d86" opacity=".7"/><circle cx="67" cy="69" r="5" fill="#ff9d86" opacity=".7"/>
${n ? `<path d="M34 51l13 4M66 51l-13 4" fill="none" ${T} stroke-width="3.400"/><circle cx="40" cy="60" r="3.400" fill="#2b1608"/><circle cx="60" cy="60" r="3.400" fill="#2b1608"/><path d="M36 71q15 13 28-2-2 14-14 14-11 0-14-12Z" fill="#7a1224" ${T} stroke-width="2.400"/>` : `<g fill="#fff" fill-opacity=".75" ${T} stroke-width="2.400"><circle cx="39" cy="59" r="8.500"/><circle cx="61" cy="59" r="8.500"/><path d="M47.500 58h5" fill="none"/></g><circle cx="40" cy="60" r="3" fill="#2b1608"/><circle cx="60" cy="60" r="3" fill="#2b1608"/><path d="M43 76q7 3 14 0" fill="none" ${T} stroke-width="3"/>`}
<path d="M20 45C24 22 42 8 ${n ? '88 14c-8 5-10 12-10 31' : '12 14c8 5 8 14 8 31'}Z" fill="none"/><path d="${n ? 'M22 44C24 20 48 6 86 16c-9 6-10 14-8 28Z' : 'M78 44C76 20 52 6 14 16c9 6 10 14 8 28Z'}" fill="${n ? '#d3283f' : '#2f9a55'}" ${T} stroke-width="2.600"/><circle cx="${n ? 87 : 13}" cy="17" r="7" fill="#ffd45a" ${T} stroke-width="2.200"/><rect x="17" y="38" width="66" height="13" rx="6.500" fill="#fff" ${T} stroke-width="2.400"/></svg>`)

const espera = { mia: 0, elfo: 1250 } // ms que se ve cada foto antes de la siguiente
export function mesaElfos(A) {
  let cola = [], foto = null, sig = 0, ult = {}
  const llega = (r) => { ult = r; cola = r.pasos.map((x) => ({ ...x, hoy: r.hoy, tope: r.tope, saldo: r.saldo ?? 0, presta: r.presta })); foto = cola.shift() || foto; sig = Date.now() + espera.elfo; return r }
  return {
    estado: () => A.elfos('ver').then(llega),
    poker: async () => {
      if (!foto) await A.elfos('ver').then(llega)
      if (cola.length && Date.now() >= sig) { foto = cola.shift(); sig = Date.now() + espera.elfo }
      return { ...foto }
    },
    pokerSit: (_, n) => A.elfos('sit', null, n).then(llega),
    pokerPresta: () => A.elfos('presta').then(llega),
    pokerSigue: () => A.elfos('sigue').then(llega),
    pokerAct: (mano, que, n) => { if (cola.length) return Promise.reject(new Error('Ahora no te toca')); return A.elfos(que, mano, n).then(llega) },
    pokerLeave: () => A.elfos('sale').then((r) => { ult = r; cola = []; foto = null; return r }),
    hoy: () => ult.hoy,
  }
}

// Cuántas veces ganarías (de 0 a 1) contra tantos rivales de los que no se sabe nada, repartiendo al azar lo que no se ve
export function aOjo(cards, board, rivales, n = 700) {
  const vistas = [...cards, ...board], libres = Array.from({ length: 52 }, (_, i) => i).filter((c) => !vistas.includes(c)), falta = 5 - board.length, k = falta + 2 * rivales
  let g = 0
  for (let v = 0; v < n; v++) {
    for (let i = 0; i < k; i++) { const j = i + Math.floor(Math.random() * (libres.length - i));[libres[i], libres[j]] = [libres[j], libres[i]] }
    const b = [...board, ...libres.slice(0, falta)], yo = rango([...cards, ...b]), el = Array.from({ length: rivales }, (_, i) => rango([...libres.slice(falta + 2 * i, falta + 2 * i + 2), ...b]))
    const top = Math.max(...el)
    g += yo > top ? 1 : yo === top ? 1 / (1 + el.filter((x) => x === top).length) : 0
  }
  return g / n
}

// El consejo para quien está aprendiendo: qué haría y por qué, en una frase
export function consejo(p, { rivales, pide, bote, ultima, salida }) {
  if (!pide) return p > 1 / (rivales + 1) + 0.14 ? ['Apuesta', 'Vas por delante: que paguen por seguir.'] : ['Pasa', ultima ? 'No llevas bastante para apostar.' : 'Ver la siguiente carta es gratis.']
  const hace = pide / (bote + pide) + (pide > bote / 2 ? 0.05 : 0) // quien apuesta fuerte suele llevar algo
  if (p > Math.max(1 / (rivales + 1) + (salida ? 0.2 : 0.3), hace + 0.1)) return ['Sube', 'Llevas buena mano: haz que el bote crezca.']
  return p >= hace + 0.02 ? ['Iguala', `Cuesta ${pide} y hay ${bote} en el bote: sale a cuenta.`] : ['Retírate', `Cuesta ${pide} para un bote de ${bote}: no compensa.`]
}
export const deDiez = (p) => { const n = Math.round(p * 10); return n < 1 ? 'casi nunca' : n > 9 ? 'casi siempre' : n === 1 ? '1 de cada 10 veces' : `${n} de cada 10 veces` }
