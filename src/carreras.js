// Carreras del casino. El servidor (supabase/060_carreras.sql) decide quién corre, las cuotas y en qué orden llegan; con el orden y una
// semilla, cada móvil se inventa aquí la misma carrera, metro a metro, y la enseña según la hora del servidor.
import { correrCoches } from './carrerasCoches'
import { azar, circuitoDe } from './carrerasPista'

// Segundos desde que empieza el turno, los mismos que en la base de datos. Los coches cierran antes porque su carrera es más larga
export const PAGO = 163, TURNO = 180
export const tiempos = (tipo) => (tipo === 'renos' ? { APUESTA: 110, SALIDA: 116 } : { APUESTA: 95, SALIDA: 101 })
const LLEGADA = 46 // de la salida a que cruza el último reno, como mucho

// El orden de la lista es el número con el que los conoce la base de datos: no cambiarlo
export const RENOS = [
  { name: 'Rodolfo', pelo: '#a9713f', nariz: '#ff2d3f' }, { name: 'Mazapán', pelo: '#e3bd84' }, { name: 'Pezuña Loca', pelo: '#7a4a2a' }, { name: 'La Siesta', pelo: '#b9a48e', ojo: 'zzz' },
  { name: 'Turbo Turrón', pelo: '#8d5a34', gafas: true }, { name: 'Sin Frenos', pelo: '#5f4638' }, { name: 'Polvorón', pelo: '#f1e6d6' }, { name: 'El Cuñado', pelo: '#94653d', bigote: true },
  { name: 'La Resaca', pelo: '#86796a', ojo: 'zzz' }, { name: 'Cometa', pelo: '#c98b52' }, { name: 'Trotamantas', pelo: '#6e5140' }, { name: 'Tío Jamones', pelo: '#b0643f', bigote: true },
]
const HIPODROMOS = ['Hipódromo de Laponia', 'Gran Derbi del Mazapán', 'Copa Zambomba']
export const lugar = (tipo, slot) => { const k = Math.floor(slot / 2); return tipo === 'renos' ? { v: k % 3, name: HIPODROMOS[k % 3] } : circuitoDe(k) }
// Un color por dorsal: [color, oscuro, letra]
export const COLOR = [null, ['#e8243c', '#8d0d20', '#fff'], ['#2f7fe0', '#123f86', '#fff'], ['#ffc62e', '#b57600', '#4a2607'], ['#22a862', '#0a5a30', '#fff'], ['#f5781f', '#954008', '#fff'], ['#9a4fe0', '#4c1d8a', '#fff'], ['#f4f1ea', '#8d8778', '#3a2418'], ['#ff7ab8', '#a52a66', '#fff']]

const PUESTOS = { renos: 2, coches: 3, semi: 4 } // 'semi': una semifinal del Gran Premio, donde se apuesta a quién pasa
export const TIPOS = {
  gana: { icon: '👑', name: () => 'Gana', ask: () => '¿Quién gana?' },
  podio: { icon: '🏅', name: (t) => (t === 'semi' ? 'Pasa' : `Top ${PUESTOS[t]}`), ask: (t) => (t === 'semi' ? '¿Quién pasa a la final?' : `¿Quién llega entre los ${PUESTOS[t]} primeros?`) },
  pareja: { icon: '👯', name: () => 'Pareja', ask: () => 'Elige a los dos primeros. El orden da igual.' },
}
export const decirApuesta = (tipo, b, nom) => (b.kind === 'gana' ? `Gana ${nom(b.a)}` : b.kind === 'podio' && tipo === 'semi' ? `${nom(b.a)} pasa a la final` : b.kind === 'podio' ? `${nom(b.a)}, entre los ${PUESTOS[tipo]} primeros` : `${nom(b.a)} y ${nom(b.b)}, los dos primeros`)
// ¿Acierta con este orden (dorsales)? La misma cuenta que cr_pagar
export const acierta = (tipo, b, orden) => (b.kind === 'gana' ? orden[0] === b.a : b.kind === 'pareja' ? orden.slice(0, 2).includes(b.a) && orden.slice(0, 2).includes(b.b) : orden.slice(0, PUESTOS[tipo]).includes(b.a))
// Las primeras apuestas del día llevan regalo: un 10 % más si aciertan. La misma cuenta que cr_premio
export const regalo = (b) => (b.regalo ? Math.round((b.stake * b.odds) / 10 + 1e-6) : 0)
export const premio = (b) => Math.round(b.stake * b.odds + 1e-6) + regalo(b)
export const PREMIO_MAX = 1000, MAX_APUESTAS = 3, REGALOS = 15

const suave = (x) => { const k = Math.max(0, Math.min(1, x)); return k * k * (3 - 2 * k) }

const FRASES = {
  lider: ['¡{a} se pone en cabeza!', '¡{a} saca los cuernos y lidera!', '¡Qué galopada de {a}, ya va delante!', '¡{a} pasa a todos por fuera!'],
  pincha: ['🍪 ¡{a} se para a comerse un polvorón!', '🥕 ¡{a} ha visto una zanahoria y frena!'], trompo: ['❄️ ¡{a} resbala en el hielo!', '😵 ¡{a} tropieza y casi se cae!'],
  sale: '¡Y SE ABREN LOS CAJONES!', mitad: '🔔 ¡Media carrera!', recta: '¡Recta final!',
}

// La carrera entera a partir del orden. pos(n, t): cuánto lleva recorrido el dorsal n a los t segundos (0 salida, 1 meta, más de 1 después).
export function correr({ tipo, orden, semilla, nombre, v }) {
  if (tipo === 'coches') return correrCoches({ orden, semilla, nombre, v })
  const r = azar(semilla), de = (a) => a[Math.floor(r() * a.length)]
  // cuándo cruza cada uno
  const llega = {}; let t = 40.6 + r() * 1.2
  orden.forEach((n, i) => { if (i) t += 0.07 + r() ** 2 * 0.6; llega[n] = t })
  const sobra = Math.max(...Object.values(llega)) - LLEGADA + 0.4
  if (sobra > 0) orden.forEach((n) => { llega[n] -= (sobra * (llega[n] - llega[orden[0]])) / (LLEGADA - 0.4 + sobra - llega[orden[0]]) })
  // percances: a quien no va a ganar nada le puede pasar de todo
  const lios = {}, sitios = orden.slice(2)
  if (r() < 0.8) { const n = de(sitios); lios[n] = { que: r() < 0.5 ? 'pincha' : 'trompo', t: 12 + r() * 9, dura: 3.4, pierde: 0.018 + r() * 0.01 } }
  const arranca = (x) => x - 1.6 * (1 - Math.exp(-x / 1.6)), amp = 0.0042
  const hacer = (ondas) => {
    const f = {}
    orden.forEach((n) => {
      const T = llega[n], o = ondas[n], l = lios[n], A = arranca(T)
      const libre = (x) => {
        const u = arranca(x) / A; let s = u
        for (let k = 0; k < o.length; k++) s += o[k] * Math.sin((k + 1) * Math.PI * Math.min(1, u))
        return l?.pierde ? s + l.pierde * (u - suave((x - l.t) / l.dura)) : s
      }
      const vel = (libre(T) - libre(T - 0.4)) / 0.4 // con la velocidad que lleva al cruzar sigue
      f[n] = (x) => {
        if (x <= 0) return 0
        return x <= T ? libre(x) : 1 + vel * (x - T)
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
  const puestos = (x) => [...orden].sort((a, b) => (x >= llega[a] || x >= llega[b] ? llega[a] - llega[b] : 0) || pos[b](x) - pos[a](x))
  // Lo que se va cantando
  const di = (x, txt, k = '') => voz.push({ t: x, txt, k }), voz = []
  di(0, FRASES.sale, 'gordo')
  Object.entries(lios).forEach(([n, l]) => di(l.t, de(FRASES[l.que]).replace('{a}', nombre(+n)), 'lio'))
  const g = orden[0], cuando = (p) => { let x = 0; while (x < 60 && Math.max(...orden.map((n) => pos[n](x))) < p) x += 0.1; return x }
  di(cuando(0.5), FRASES.mitad, 'gordo'); di(cuando(0.88), FRASES.recta, 'gordo')
  let lider = null, dicho = 2
  for (let x = 3; x < llega[g] - 0.6; x += 0.25) {
    const l = puestos(x)[0]
    if (l !== lider) { if (x - dicho > 1.6 && !voz.some((v) => Math.abs(v.t - x) < 1.5)) { di(x, de(FRASES.lider).replace('{a}', nombre(l))); dicho = x } lider = l }
  }
  const foto = llega[orden[1]] - llega[g] < 0.2
  di(llega[g], `${foto ? '📸 ¡Por los pelos! ' : '🏁 '}¡Gana ${nombre(g)}!`, 'gana')
  voz.sort((a, b) => a.t - b.t)
  return { tipo, orden, llega, lios, pos: (n, x) => pos[n](x), puestos, pasa: (n, x) => { const l = lios[n]; return l && x > l.t && x < l.t + l.dura ? l : null }, voz, foto, gana: llega[g], semilla }
}

// Lo que se dice de cada uno antes de la salida, según lo favorito que sea
const PINTA = {
  renos: [['Viene enchufadísimo', 'Lleva una semana sin tocar el turrón', 'Hoy no hay quien lo pare', 'Huele la meta desde aquí'], ['Un día sí y otro también', 'Cumple, sin alardes', 'Depende de si ha merendado', 'Va a su aire'], ['Ha desayunado anís', 'Se asusta con las bolas del árbol', 'Venía a por las zanahorias', 'Cojea de una y duda de otra']],
  coches: [['Estrena ruedas de invierno', 'Se sabe el circuito de memoria', 'Motor trucado, pero no se lo digáis a nadie', 'Hoy viene a por todas'], ['Conduce con la radio a tope', 'Buen coche y alguna duda en las curvas', 'Ha puesto el belén en el salpicadero', 'Sale con medio depósito'], ['Conduce con guantes de cocina', 'Lleva la L en la luneta', 'Se ha dejado el freno de mano puesto', 'Mira el móvil para ver el mapa', 'Ha venido con las cadenas puestas', 'Pita a los renos del público', 'Aparca fatal, imagina correr', 'Lleva el pavo de copiloto']],
}
export function pinta(tipo, corren, slot) {
  const r = azar(slot * 7 + 3), orden = [...corren].sort((a, b) => a.gana - b.gana), usa = PINTA[tipo].map((x) => x.map((y) => [r(), y]).sort((a, b) => a[0] - b[0]).map((y) => y[1])), out = {}
  orden.forEach((c, i) => { const k = c.gana < 5 ? 0 : c.gana < 11 ? 1 : 2; out[c.n] = usa[k][i % usa[k].length] })
  return out
}
