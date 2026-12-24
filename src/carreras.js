// Carreras del casino. El servidor (supabase/060_carreras.sql) decide quién corre, las cuotas y en qué orden llegan; con el orden y una
// semilla, cada móvil se inventa aquí la misma carrera, metro a metro, y la enseña según la hora del servidor.
export const APUESTA = 110, SALIDA = 116, PAGO = 163, TURNO = 180 // segundos desde que empieza el turno; los mismos que en la base de datos
export const LLEGADA = 46 // de la salida a que cruza el último, como mucho

// El orden de la lista es el número con el que los conoce la base de datos: no cambiarlo
export const RENOS = [
  { name: 'Rodolfo', pelo: '#a9713f', nariz: '#ff2d3f' }, { name: 'Mazapán', pelo: '#e3bd84' }, { name: 'Pezuña Loca', pelo: '#7a4a2a' }, { name: 'La Siesta', pelo: '#b9a48e', ojo: 'zzz' },
  { name: 'Turbo Turrón', pelo: '#8d5a34', gafas: true }, { name: 'Sin Frenos', pelo: '#5f4638' }, { name: 'Polvorón', pelo: '#f1e6d6' }, { name: 'El Cuñado', pelo: '#94653d', bigote: true },
  { name: 'La Resaca', pelo: '#86796a', ojo: 'zzz' }, { name: 'Cometa', pelo: '#c98b52' }, { name: 'Trotamantas', pelo: '#6e5140' }, { name: 'Tío Jamones', pelo: '#b0643f', bigote: true },
]
export const CIRCUITOS = ['Circuito del Polvorón', 'Autódromo de Triana', 'Gran Premio del Turrón']
export const HIPODROMOS = ['Hipódromo de Laponia', 'Gran Derbi del Mazapán', 'Copa Zambomba']
export const lugar = (tipo, slot) => { const v = Math.floor(slot / 2) % 3; return { v, name: (tipo === 'renos' ? HIPODROMOS : CIRCUITOS)[v] } }
export const VUELTAS = 3
// Un color por dorsal: [color, oscuro, letra]
export const COLOR = [null, ['#e8243c', '#8d0d20', '#fff'], ['#2f7fe0', '#123f86', '#fff'], ['#ffc62e', '#b57600', '#4a2607'], ['#22a862', '#0a5a30', '#fff'], ['#f5781f', '#954008', '#fff'], ['#9a4fe0', '#4c1d8a', '#fff'], ['#f4f1ea', '#8d8778', '#3a2418'], ['#ff7ab8', '#a52a66', '#fff']]

const PUESTOS = { renos: 2, coches: 3 }
export const TIPOS = {
  gana: { icon: '👑', name: () => 'Gana', ask: () => '¿Quién gana?' },
  podio: { icon: '🏅', name: (t) => (t === 'renos' ? 'Top 2' : 'Top 3'), ask: (t) => `¿Quién llega entre los ${PUESTOS[t]} primeros?` },
  pareja: { icon: '👯', name: () => 'Pareja', ask: () => 'Elige a los dos primeros. El orden da igual.' },
}
export const decirApuesta = (tipo, b, nom) => (b.kind === 'gana' ? `Gana ${nom(b.a)}` : b.kind === 'podio' ? `${nom(b.a)}, entre los ${PUESTOS[tipo]} primeros` : `${nom(b.a)} y ${nom(b.b)}, los dos primeros`)
// ¿Acierta con este orden (dorsales)? La misma cuenta que cr_pagar
export const acierta = (tipo, b, orden) => (b.kind === 'gana' ? orden[0] === b.a : b.kind === 'pareja' ? orden.slice(0, 2).includes(b.a) && orden.slice(0, 2).includes(b.b) : orden.slice(0, PUESTOS[tipo]).includes(b.a))
export const premio = (b) => Math.floor(b.stake * b.odds + 1e-6)
export const PREMIO_MAX = 1000, MAX_APUESTAS = 3

export function azar(semilla) {
  let a = semilla >>> 0
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}
const suave = (x) => { const k = Math.max(0, Math.min(1, x)); return k * k * (3 - 2 * k) }

const FRASES = {
  coches: {
    lider: ['¡{a} se pone en cabeza!', '¡{a} pasa a mandar!', '¡Adelantamiento de {a}, que ya manda!', '¡{a} se cuela por dentro y lidera!'],
    pincha: ['💥 ¡Pinchazo de {a}!', '💥 ¡{a} revienta una rueda!'], trompo: ['🌀 ¡Trompo de {a}!', '🌀 ¡{a} pisa hielo y da vueltas como una peonza!'], roto: ['🔥 ¡El motor de {a} echa humo! Se acabó.', '🔥 ¡{a} se queda sin motor!'],
    sale: '¡Y ARRANCAN!', mitad: '🔔 ¡Última vuelta!', recta: '¡Recta final!',
  },
  renos: {
    lider: ['¡{a} se pone en cabeza!', '¡{a} saca los cuernos y lidera!', '¡Qué galopada de {a}, ya va delante!', '¡{a} pasa a todos por fuera!'],
    pincha: ['🍪 ¡{a} se para a comerse un polvorón!', '🥕 ¡{a} ha visto una zanahoria y frena!'], trompo: ['❄️ ¡{a} resbala en el hielo!', '😵 ¡{a} tropieza y casi se cae!'],
    sale: '¡Y SE ABREN LOS CAJONES!', mitad: '🔔 ¡Media carrera!', recta: '¡Recta final!',
  },
}

// La carrera entera a partir del orden. pos(n, t): cuánto lleva recorrido el dorsal n a los t segundos (0 salida, 1 meta, más de 1 después).
export function correr({ tipo, orden, semilla, nombre }) {
  const r = azar(semilla), N = orden.length, coches = tipo === 'coches', de = (a) => a[Math.floor(r() * a.length)]
  // cuándo cruza cada uno
  const llega = {}; let t = 40.6 + r() * 1.2
  orden.forEach((n, i) => { if (i) t += (coches ? 0.12 : 0.07) + r() ** 2 * (coches ? 0.85 : 0.6); llega[n] = t })
  const sobra = Math.max(...Object.values(llega)) - LLEGADA + 0.4
  if (sobra > 0) orden.forEach((n) => { llega[n] -= (sobra * (llega[n] - llega[orden[0]])) / (LLEGADA - 0.4 + sobra - llega[orden[0]]) })
  // percances: a quien no va a ganar nada le puede pasar de todo
  const lios = {}, sitios = orden.slice(coches ? 3 : 2)
  const mala = [...sitios].sort(() => r() - 0.5).slice(0, coches ? 2 : 1)
  if (coches && r() < 0.35) lios[orden[N - 1]] = { que: 'roto', t: 16 + r() * 16, dura: 3.2, pierde: 0 }
  mala.forEach((n, i) => { if (!lios[n] && r() < (coches ? 0.95 : 0.8)) lios[n] = { que: r() < 0.5 ? 'pincha' : 'trompo', t: (i ? 24 : 12) + r() * 9, dura: 3.4, pierde: coches ? 0.045 + r() * 0.02 : 0.018 + r() * 0.01 } })
  const arranca = (x) => x - 1.6 * (1 - Math.exp(-x / 1.6)), amp = coches ? 0.0085 : 0.0042
  const hacer = (ondas) => {
    const f = {}
    orden.forEach((n) => {
      const T = llega[n], o = ondas[n], l = lios[n], A = arranca(T), roto = l?.que === 'roto'
      const libre = (x) => {
        const u = arranca(x) / A; let s = u
        for (let k = 0; k < o.length; k++) s += o[k] * Math.sin((k + 1) * Math.PI * Math.min(1, u))
        return l?.pierde ? s + l.pierde * (u - suave((x - l.t) / l.dura)) : s
      }
      const v = (libre(T) - libre(T - 0.4)) / 0.4 // con la velocidad que lleva al cruzar sigue un rato y frena
      f[n] = (x) => {
        if (x <= 0) return 0
        if (roto && x > l.t) { const v0 = (libre(l.t) - libre(l.t - 0.2)) / 0.2, y = Math.min(x - l.t, l.dura); return libre(l.t) + v0 * (y - (y * y) / (2 * l.dura)) }
        if (x <= T) return libre(x)
        const y = x - T; return coches ? 1 + v * 4 * (1 - Math.exp(-y / 4)) : 1 + v * y
      }
    })
    return f
  }
  // De unas cuantas carreras posibles se queda con la más reñida: que cambie mucho quién va primero y que quien gana no lo tenga hecho
  let pos = null, mejor = -1
  for (let c = 0; c < 24; c++) {
    const ondas = {}
    orden.forEach((n) => { ondas[n] = Array.from({ length: 6 }, (_, k) => ((r() * 2 - 1) * amp) / (k + 1) ** 0.45) })
    const f = hacer(ondas); let antes = null, nota = 0
    for (let x = 4; x < 40; x += 0.5) {
      let l = orden[0]; for (const n of orden) if (f[n](x) > f[l](x)) l = n
      if (antes && l !== antes) nota += x > 26 ? 4 : 2
      antes = l
      if (x > 30 && x < 37 && l !== orden[0]) nota++
    }
    if (nota > mejor) { mejor = nota; pos = f }
  }
  const puestos = (x) => [...orden].sort((a, b) => (x >= llega[orden[0]] ? (lios[a]?.que === 'roto') - (lios[b]?.que === 'roto') || (x >= llega[a] || x >= llega[b] ? Math.min(llega[a], 1e3) - llega[b] : 0) : 0) || pos[b](x) - pos[a](x))
  // Lo que se va cantando
  const F = FRASES[tipo], di = (x, txt, k = '') => voz.push({ t: x, txt, k }), voz = []
  di(0, F.sale, 'gordo')
  Object.entries(lios).forEach(([n, l]) => di(l.t, de(F[l.que]).replace('{a}', nombre(+n)), 'lio'))
  const g = orden[0], cuando = (p) => { let x = 0; while (x < 60 && Math.max(...orden.map((n) => pos[n](x))) < p) x += 0.1; return x }
  di(cuando(coches ? 2 / 3 : 0.5), F.mitad, 'gordo'); di(cuando(0.88), F.recta, 'gordo')
  let lider = null, dicho = 2
  for (let x = 3; x < llega[g] - 0.6; x += 0.25) {
    const l = puestos(x)[0]
    if (l !== lider) { if (x - dicho > 1.6 && !voz.some((v) => Math.abs(v.t - x) < 1.5)) { di(x, de(F.lider).replace('{a}', nombre(l))); dicho = x } lider = l }
  }
  const foto = llega[orden[1]] - llega[g] < 0.2
  di(llega[g], `${foto ? '📸 ¡Por los pelos! ' : '🏁 '}¡Gana ${nombre(g)}!`, 'gana')
  voz.sort((a, b) => a.t - b.t)
  return { tipo, orden, llega, lios, pos: (n, x) => pos[n](x), puestos, voz, foto, gana: llega[g], semilla }
}

// Lo que se dice de cada uno antes de la salida, según lo favorito que sea
const PINTA = {
  renos: [['Viene enchufadísimo', 'Lleva una semana sin tocar el turrón', 'Hoy no hay quien lo pare', 'Huele la meta desde aquí'], ['Un día sí y otro también', 'Cumple, sin alardes', 'Depende de si ha merendado', 'Va a su aire'], ['Ha desayunado anís', 'Se asusta con las bolas del árbol', 'Venía a por las zanahorias', 'Cojea de una y duda de otra']],
  coches: [['Estrena ruedas de invierno', 'Se sabe el circuito de memoria', 'Motor trucado, pero no se lo digáis a nadie', 'Hoy viene a por todas'], ['Conduce con la radio a tope', 'Buen coche y alguna duda en las curvas', 'Ha puesto el belén en el salpicadero', 'Sale con medio depósito'], ['Conduce con guantes de cocina', 'Lleva la L en la luneta', 'Se ha dejado el freno de mano puesto', 'Mira el móvil para ver el mapa']],
}
export function pinta(tipo, corren, slot) {
  const r = azar(slot * 7 + 3), orden = [...corren].sort((a, b) => a.gana - b.gana), usa = PINTA[tipo].map((x) => [...x].sort(() => r() - 0.5)), out = {}
  orden.forEach((c, i) => { const k = c.gana < 4.5 ? 0 : c.gana < 10 ? 1 : 2; out[c.n] = usa[k][i % 4] })
  return out
}
