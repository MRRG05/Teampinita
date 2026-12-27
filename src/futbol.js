// Fútbol con apuestas del casino. El servidor (supabase/095_futbol.sql) decide quién juega, las cuotas, el marcador y quién mete cada gol; con eso y una
// semilla, cada móvil se inventa aquí el mismo partido (futbolPartido.js) y lo enseña según la hora del servidor.
import { azar } from './carrerasPista'

// Segundos desde que empieza el turno, los mismos que en la base de datos
export const APUESTA = 95, SAQUE = 101, PAGO = 210, TURNO = 240
// En la copa se cierra antes y se paga después, para que quepan los penaltis (supabase/098_futbol_copa.sql)
const NORMAL = { apuesta: APUESTA, saque: SAQUE, pago: PAGO }, COPA = { apuesta: 80, saque: 86, pago: 222 }
export const esCopa = (comp) => ['cuartos', 'semis', 'tercero', 'final'].includes(comp), sinPartido = (comp) => ['cerrado', 'previa', 'prensa', 'gala'].includes(comp)
export const horario = (comp) => (esCopa(comp) ? COPA : NORMAL)
export const PREMIO_MAX = 1000, MAX_APUESTAS = 3, REGALOS = 15

// Los equipos: la camiseta (c, y c2 si lleva dibujo), el pantalón y la familia de color, para que no jueguen dos que se confundan
export const EQUIPOS = [
  { name: 'Real Polvorón', abr: 'POL', escudo: '👑', c: '#f7f3ea', c2: '#e3b341', dibujo: 'banda', p: '#f7f3ea', fam: 'blanco' },
  { name: 'Atlético Zambomba', abr: 'ZAM', escudo: '🥁', c: '#e0243a', c2: '#ffffff', dibujo: 'rayas', p: '#24408e', fam: 'rojo' },
  { name: 'Unión Montequinto', abr: 'MON', escudo: '🌳', c: '#12924f', c2: '#ffffff', dibujo: 'rayas', p: '#ffffff', fam: 'verde' },
  { name: 'Inter de Triana', abr: 'TRI', escudo: '🌉', c: '#2563d8', c2: '#12131c', dibujo: 'rayas', p: '#12131c', fam: 'azul' },
  { name: 'Rayo Mazapán', abr: 'MAZ', escudo: '⚡', c: '#ffcf33', c2: '#d5312f', dibujo: 'banda', p: '#d5312f', fam: 'amarillo' },
  { name: 'Deportivo Turrón', abr: 'TUR', escudo: '🍫', c: '#7b4524', c2: '#f3dcb0', dibujo: 'aros', p: '#f3dcb0', fam: 'marron' },
  { name: 'Athletic Cuñado', abr: 'CUÑ', escudo: '🧔', c: '#7a3fc9', c2: '#ffffff', dibujo: 'liso', p: '#ffffff', fam: 'morado' },
  { name: 'Sporting Pestiño', abr: 'PES', escudo: '🍯', c: '#f58220', c2: '#5a2a0a', dibujo: 'aros', p: '#5a2a0a', fam: 'amarillo' },
  { name: 'Racing Rebujito', abr: 'REB', escudo: '🍸', c: '#8fe04a', c2: '#ffffff', dibujo: 'mitad', p: '#1d6b38', fam: 'verde' },
  { name: 'Club Deportivo Gambón', abr: 'GAM', escudo: '🦐', c: '#ff7f8a', c2: '#ffffff', dibujo: 'liso', p: '#b3263a', fam: 'rojo' },
  { name: 'Olímpico Resaca', abr: 'RES', escudo: '🥴', c: '#434b66', c2: '#19d3c5', dibujo: 'banda', p: '#19d3c5', fam: 'negro' },
  { name: 'Recreativo Siesta', abr: 'SIE', escudo: '😴', c: '#7cc4f2', c2: '#ffffff', dibujo: 'rayas', p: '#ffffff', fam: 'azul' },
]
// Ciclos de tres noches. Las dos primeras, la liga: ocho jornadas de un turno, cuatro por noche, con los siete partidos a la vez; l es el turno en que empieza, según el servidor.
// La tercera, la copa: h es el turno de la previa y COPA_EN, en cuál va cada partido. DIA: los turnos de un día; CICLO, los de tres. FIN_LIGA: el turno en que ya ha acabado
export const JORNADAS = 8, NOCHE = 4, PARTIDOS = JORNADAS * 7, DIA = 360, CICLO = 3 * DIA, FIN_LIGA = DIA + NOCHE, MERCADO = [15, -45] // el mercado: abre 15 turnos después de empezar la copa (a las 22:00) y cierra 45 antes de la liga (a las 18:00)
export const turnoLiga = (J) => Math.floor(J / NOCHE) * DIA + (J % NOCHE) // en qué turno, desde l, va cada jornada; y al revés, null si no hay
const jornadaEn = (o) => (o >= 0 && o < NOCHE ? o : o >= DIA && o < FIN_LIGA ? o - DIA + NOCHE : null)
export const COPA_EN = [1, 2, 3, 4, 6, 7, 9, 12], FINAL = 7, GALA = 13, ACABA = 15
// Cada partido se nombra con su turno; los otros seis campos de una jornada, con el turno más 10, 20… 60 millones (igual que en la base de datos)
export const CAMPO = 1e7, turnoDe = (slot) => slot % CAMPO, campoDe = (slot) => Math.floor(slot / CAMPO)
const principal = (J, tele) => (J === JORNADAS - 1 ? tele : J === JORNADAS - 2 ? 0 : 3) // qué partido de cada jornada va en el campo principal
export const idLiga = (l, j, tele) => { const J = Math.floor(j / 7), p = j % 7, t = principal(J, tele); return l + turnoLiga(J) + CAMPO * (p === t ? 0 : p < t ? p + 1 : p) }
export const jLiga = (l, slot, tele) => { const J = jornadaEn(turnoDe(slot) - l); if (J == null) return null; const k = campoDe(slot), t = principal(J, tele); return 7 * J + (k === 0 ? t : k <= t ? k - 1 : k) }
// El bote de la copa: 20 piñitas por persona, y cuantas más partes se lleven, más toca. Las mismas cuentas que fb_bote_partes y fb_bote_paga
export const BOTE = 20, MARGEN = 80, partesBote = (h, ahora) => { const s = ahora / 1000 - h * TURNO; return s < TURNO + MARGEN ? 4 : s < 6 * TURNO + MARGEN ? 2 : s < COPA_EN[FINAL] * TURNO + MARGEN ? 1 : 0 }
export const tocaBote = (bote, apuestas, b) => Math.floor((bote * b.b) / apuestas.filter((x) => x.a === b.a).reduce((a, x) => a + x.b, 0))
// Las próximas citas desde el turno v: [turno, qué]. otra: cuándo empieza la liga del ciclo siguiente, si lo hay
export const citas = ({ l, h, otra }, v) => [[l, 'liga'], [l + DIA, 'liga'], [h, 'copa'], ...(otra ? [[otra, 'liga'], [otra + DIA, 'liga'], [otra + CICLO - DIA, 'copa']] : [])].filter((x) => x[0] > v)
// «hoy», «mañana» o «el viernes», visto desde ahora (en ms)
const elDia = (t) => new Date(t).toLocaleDateString('en-CA', { timeZone: 'Europe/Madrid' })
export const queDia = (slot, ahora) => { const t = turnoDe(slot) * TURNO * 1000, n = Math.round((Date.parse(elDia(t)) - Date.parse(elDia(ahora))) / 864e5); return n === 0 ? 'hoy' : n === 1 ? 'mañana' : n === -1 ? 'ayer' : `el ${new Date(t).toLocaleDateString('es-ES', { weekday: 'long', timeZone: 'Europe/Madrid' })}` }
export const cuandoEs = (slot, ahora) => `${queDia(slot, ahora)} a las ${hora(slot)}`
export const horaFinal = (h) => hora(h + COPA_EN[FINAL] + 0.5) // el saque, redondeado: a las 21:49:26 si la copa empieza a las 21:00
export const hora = (slot) => new Date(turnoDe(slot) * TURNO * 1000).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Madrid' })
export const LIGA = 'Liga Polvorón', TORNEO = 'La Piñampions', EN_COPA = 8 // los que pasan de una a otra
export const RONDA = { cuartos: 'Cuartos de final', semis: 'Semifinal', tercero: 'Por el tercer puesto', final: 'La gran final', previa: 'La previa', prensa: 'Rueda de prensa', gala: 'Entrega de la copa', liga: LIGA }
const rgb = (c) => { const n = parseInt(c.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255] }, distan = (a, b) => { const [x, y] = [rgb(a), rgb(b)]; return Math.abs(x[0] - y[0]) + Math.abs(x[1] - y[1]) + Math.abs(x[2] - y[2]) }

// Los porteros, de otro color: el primero de estos que no se parezca a ninguno de los dos equipos
const GUANTES = [['#d8ff3a', '#1b1c26', 'lima'], ['#ff5fb0', '#1b1c26', 'rosa'], ['#ffa62b', '#1b1c26', 'amarillo'], ['#5de0e6', '#123a55', 'celeste'], ['#a06bff', '#1b1c26', 'morado']]
const ESTADIOS = [
  { name: 'Estadio Benito Villaturrón', amb: 'noche' }, { name: 'Ramón Sánchez-Polvorón', amb: 'nevada' }, { name: 'Municipal de Montequinto', amb: 'dia' },
  { name: 'La Rosaleda del Roscón', amb: 'tarde' }, { name: 'Nuevo Zambombéu', amb: 'noche' }, { name: 'Coliseo de la Gamba', amb: 'nevada' },
]
// Todo esto sale del número de partido: en todos los móviles, lo mismo. En la liga y la copa, los clubes (eq) los dice el servidor
export function cartel(slot, eq, comp) {
  if (eq) {
    const [a, y] = eq, blanco = '#f7f3ea', fuera = distan(a.c, blanco) < 190 ? '#23283a' : blanco, b = a.gama === y.gama || distan(a.c, y.c) < 190 ? { ...y, c: fuera, c2: y.c, dibujo: 'banda', p: fuera === blanco ? y.c : fuera } : y, // quien visita con un color parecido juega de blanco, o de oscuro si el de casa va de claro
      lejos = (x) => Math.min(distan(x[0], a.c), distan(x[0], b.c)), g = [...GUANTES].sort((x, z) => lejos(z) - lejos(x))
    return { eq: [null, a, b], guantes: [null, g[0], g[1]], comp, ...(esCopa(comp) ? { name: 'Estadio de la Piña de Plata', amb: 'copa' } : ESTADIOS[Math.floor(azar(slot * 53 + 11)() * ESTADIOS.length)]) }
  }
  const r = azar(slot * 53 + 11), a = EQUIPOS[Math.floor(r() * EQUIPOS.length)], otros = EQUIPOS.filter((e) => e.fam !== a.fam), b = otros[Math.floor(r() * otros.length)]
  const libres = GUANTES.filter((g) => g[2] !== a.fam && g[2] !== b.fam && !(g[2] === 'rosa' && [a, b].some((e) => e.abr === 'GAM')) && !(g[2] === 'lima' && [a, b].some((e) => ['REB', 'MAZ'].includes(e.abr))) && !(g[2] === 'celeste' && [a, b].some((e) => e.abr === 'SIE')))
  return { eq: [null, a, b], guantes: [null, libres[0], libres[1]], ...ESTADIOS[Math.floor(r() * ESTADIOS.length)] }
}

export const eqDe = (n) => (n < 6 ? 1 : 2), rolDe = (n) => (n - 1) % 5
export const ROL = ['Portería', 'Defensa', 'Medio', 'Medio', 'Delantera']
export const FORMA = [null, '🥶 Ni ha calentado', '😐 Va tirando', '🙂 Está bien', '💪 Está fuerte', '🔥 Está que se sale']

export const TIPOS = {
  gana: { icon: '🏆', name: 'Quién gana', ask: '¿Quién gana el partido?' },
  marcador: { icon: '🔢', name: 'Resultado', ask: '¿Cómo queda exactamente?' },
  gol: { icon: '⚽', name: 'Goleador', ask: '¿Quién mete al menos un gol?' },
}
export const ICONO = { ...Object.fromEntries(Object.entries(TIPOS).map(([k, v]) => [k, v.icon])), liga: '🥇', copa: '🍍' }
// El nombre de un club dentro de una frase: «el Real Reinicio», «del Real Reinicio», pero «Los Mangueras», «de Los Mangueras»
export const conEl = (n, a = '') => (/^(el|la|los|las|un|una|unos|unas) /i.test(n) ? { a: 'a ', Al: 'A ', de: 'de ' }[a] || '' : { a: 'al ', Al: 'Al ', de: 'del ', El: 'El ' }[a] || 'el ') + n
// nom(n): el nombre del dorsal n
export const decirApuesta = (b, k, nom) => (b.kind === 'gana' ? (b.a ? `${k.copa || esCopa(k.comp) ? 'Pasa' : 'Gana'} ${conEl(k.eq[b.a].name)}` : 'Empate') : b.kind === 'marcador' ? `${k.eq[1].abr} ${b.a} - ${b.b} ${k.eq[2].abr}` : `Marca ${nom(b.a)}`)
// ¿Acierta con estos goles? a y b: los dorsales que han marcado de cada equipo; pasa: en la copa, quién sigue. La misma cuenta que fb_pagar
export const acierta = (x, { a, b, pasa }) => (x.kind === 'gana' ? x.a === (pasa ? pasa : a.length > b.length ? 1 : a.length < b.length ? 2 : 0) : x.kind === 'marcador' ? a.length === x.a && b.length === x.b : a.includes(x.a) || b.includes(x.a))
// A mitad de partido: 1, ganada ya (un goleador que ha marcado no se puede perder); 0, perdida ya (un marcador que se ha pasado)
export const segura = (x, m) => (x.kind === 'gol' && acierta(x, m) ? 1 : x.kind === 'marcador' && (m.a.length > x.a || m.b.length > x.b) ? 0 : null)
export { premio, regalo } from './carreras'
