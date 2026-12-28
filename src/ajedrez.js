import { marcar, vistos } from './casino'

// Ajedrez entre dos y contra la máquina. Las reglas y las jugadas legales las manda el servidor (supabase/115_ajedrez.sql); aquí solo se mueve la madera. Lo que piensa la máquina, en ajedrezMotor.js.
// Casillas de 0 (a8) a 63 (h1). Blancas en mayúscula.
export const INICIO = 'rnbqkbnrpppppppp................................PPPPPPPPRNBQKBNR'
export const num = (c) => (8 - +c[1]) * 8 + c.charCodeAt(0) - 97
export const casilla = (n) => String.fromCharCode(97 + (n % 8)) + (8 - Math.floor(n / 8))
export const esBlanca = (p) => p === p.toUpperCase()
const NOMBRE = { p: 'peón', n: 'caballo', b: 'alfil', r: 'torre', q: 'dama', k: 'rey' }
const VALE = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 }
export const nombre = (p) => NOMBRE[p.toLowerCase()]

// Las piezas tras las primeras n jugadas. Cada una conserva su id (su casilla de salida), para que se deslicen de una casilla a otra
export function piezas(jugadas, n = jugadas.length, inicio = INICIO) {
  const T = [...inicio].map((p, i) => (p === '.' ? null : { id: i, p, s: i })), comidas = []
  let ult = null
  for (const m of jugadas.slice(0, n)) {
    const f = num(m), t = num(m.slice(2)), x = T[f], peon = x.p.toLowerCase() === 'p'
    const c = peon && f % 8 !== t % 8 && !T[t] ? Math.floor(f / 8) * 8 + (t % 8) : t // al paso, el comido no está en la casilla de llegada
    if (T[c]) comidas.push(T[c].p)
    ult = { f, t, p: x.p, come: T[c]?.p || null }
    T[c] = null; T[f] = null; T[t] = { ...x, s: t, p: m[4] ? (esBlanca(x.p) ? m[4].toUpperCase() : m[4]) : x.p }
    if (x.p.toLowerCase() === 'k' && Math.abs(f - t) === 2) { const de = t > f ? f + 3 : f - 4, a = (f + t) / 2; T[a] = { ...T[de], s: a }; T[de] = null; ult.enroque = true }
  }
  return { T, vivas: T.filter(Boolean).sort((a, b) => a.id - b.id), comidas, ult }
}
// Lo que ha comido cada lado (de menos a más) y cuánta ventaja lleva en material
export function botin(comidas, vivas, blancas) {
  const mias = comidas.filter((p) => esBlanca(p) !== blancas).sort((a, b) => VALE[a.toLowerCase()] - VALE[b.toLowerCase()])
  const suma = (b) => vivas.reduce((a, x) => a + (esBlanca(x.p) === b ? VALE[x.p.toLowerCase()] : 0), 0)
  return { mias, mas: suma(blancas) - suma(!blancas) }
}

export const RITMOS = [
  { k: 'bala', icon: '⚡', name: 'Relámpago', how: '3 minutos cada uno y 2 segundos de regalo por jugada. A lo loco.' },
  { k: 'rapida', icon: '⏱️', name: 'Del tirón', how: '10 minutos cada uno y 5 segundos de regalo por jugada. Para jugarla los dos a la vez.' },
  { k: 'calma', icon: '☕', name: 'Con calma', how: '24 horas para cada jugada. Te avisa cuando te toca y no hace falta coincidir.' },
]
// how: en una línea, al elegirlo. mas: la explicación entera, para la guía (AjedrezModos.jsx)
export const MODOS = [
  { k: 'clasico', icon: '♟️', name: 'Clásico', how: 'El de toda la vida. Es el único que mueve el Elo.', mas: 'El de toda la vida: gana quien da jaque mate. Es el único que cuenta para el ranking de Elo.' },
  { k: 'loca', icon: '🎲', name: 'Salida loca', how: 'La fila de atrás sale barajada, igual para los dos. Sin enroque.', mas: 'La fila de atrás empieza barajada, igual para los dos. Aquí no valen las jugadas de memoria. No hay enroque y se gana con jaque mate.' },
  { k: 'colina', icon: '⛰️', name: 'Rey de la colina', how: 'Además del mate, gana quien meta a su rey en una de las cuatro casillas del centro.', mas: 'Lleva a tu rey a una de las cuatro casillas doradas del centro y ganas al momento. También vale el jaque mate.' },
  { k: 'jaques', icon: '🎯', name: 'Tres jaques', how: 'Además del mate, gana quien amenace tres veces al rey del otro.', mas: 'Cada vez que amenazas al rey del otro, sumas un jaque y se enciende un punto rojo. Con tres, ganas. También vale el jaque mate.' },
  { k: 'peones', icon: '🐣', name: 'Solo peones', how: 'Solo reyes y peones. Si un peón llega al otro lado, se convierte en dama.', mas: 'Cada uno sale con su rey y ocho peones. El peón que llega al otro lado se convierte en dama, y con ella ya puedes dar jaque mate.' },
]
export const modo = (k) => MODOS.find((x) => x.k === k)
export const ritmo = (k) => RITMOS.find((x) => x.k === k)
export const MOTIVO = {
  colina: 'Rey en la cima', jaques: 'Tercer jaque',   mate: 'Jaque mate', tiempo: 'Se acabó el tiempo', rinde: 'Se ha rendido', ahogado: 'Rey ahogado: no hay jugada posible y no es jaque', pacto: 'Tablas de mutuo acuerdo',
  repite: 'La misma posición tres veces', cincuenta: 'Cincuenta jugadas sin comer ni mover peón', material: 'No quedan piezas para dar mate', anulada: 'No llegó a empezar',
}
// Lo que he ganado o perdido de Elo con una partida (null si no contaba) y el Elo de alguien en una tabla
export const miElo = (g, me) => (g.mas ? g.mas[g.a === me.id ? 0 : 1] : null)
export const eloDe = (tabla, id) => tabla?.find((x) => x.id === id)?.elo ?? 1000
export const signo = (n) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0')
export const enJuego = (g) => (g.stake ? `${g.stake} piñitas` : 'sin piñitas')
// Lo que pide atención: retos para mí y partidas en las que me toca
export const retosAj = (d, me) => (d.ajedrez?.retos || []).filter((g) => g.b === me.id)
export const meToca = (d, me) => (d.ajedrez?.vivas || []).filter((g) => g.toca === me.id)
export const acabadas = (d, me) => { const v = vistos(me.id).aj || []; return (d.ajedrez?.ultimas || []).filter((g) => (g.a === me.id || g.b === me.id) && !v.includes(g.id) && Date.now() - new Date(g.fin_at) < 48 * 36e5) }
export const verAj = (me, id) => { const v = vistos(me.id).aj || []; if (!v.includes(id)) marcar(me.id, 'aj', [...v.slice(-60), id]) }
export const reloj = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` }
