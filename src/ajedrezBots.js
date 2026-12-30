import { crupierSrc } from './crupier'
import { elfoSrc } from './elfos'

// Contra quién se juega cuando se juega contra la máquina. elo es el mismo que en aj_nivel (supabase/115_ajedrez.sql) y va medido:
// los tres de arriba, contra Stockfish con la fuerza limitada; los tres de abajo, ajustados el 30-dic con las partidas reales del grupo
// (antes no se dejaban piezas y nadie que empezase podía con ellos). Si se toca «juega», hay que volver a medir.
const uri = (s) => `data:image/svg+xml,${encodeURIComponent(s)}`
const T = 'stroke="#2b1608" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"'
const busto = (fondo, dentro) => uri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="${fondo}"/>${dentro}</svg>`)
const ojos = (a, b, y, r = 3.4) => `<circle cx="${a}" cy="${y}" r="${r}" fill="#2b1608"/><circle cx="${b}" cy="${y}" r="${r}" fill="#2b1608"/>`

const nieve = busto('#bfe0f5', `<ellipse cx="50" cy="104" rx="36" ry="24" fill="#fff" ${T}/><circle cx="50" cy="55" r="27" fill="#fff" ${T}/><path d="M27 76q23 13 46 0l3 9q-26 14-52 0Z" fill="#d3283f" ${T}/><path d="M66 84l9 14 9-5-9-14Z" fill="#d3283f" ${T}/><path d="M22 31h56v7H22Z" fill="#26222e" ${T}/><path d="M32 6h36v26H32Z" fill="#26222e" ${T}/><path d="M32 23h36v7H32Z" fill="#d3283f"/>${ojos(40, 60, 50, 3.8)}<path d="M50 56l25 5-25 5Z" fill="#ff8a2b" ${T}/><g fill="#2b1608"><circle cx="37" cy="66" r="1.900"/><circle cx="43" cy="70" r="1.900"/><circle cx="50" cy="71.500" r="1.900"/></g>`)
const rodolfo = busto('#ffe3a6', `<g fill="none" stroke="#5d3517" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"><path d="M36 30C30 22 28 14 29 5M31 19C24 18 19 13 17 7M64 30C70 22 72 14 71 5M69 19C76 18 81 13 83 7"/></g><path d="M26 42C16 34 8 36 5 42c4 8 12 10 21 8ZM74 42c10-8 18-6 21 0-4 8-12 10-21 8Z" fill="#a5672f" ${T}/><path d="M18 100c2-14 14-19 32-19s30 5 32 19Z" fill="#8a5426" ${T}/><path d="M50 24c18 0 26 13 25 28-1 9-6 14-7 22-2 9-9 13-18 13s-16-4-18-13c-1-8-6-13-7-22-1-15 7-28 25-28Z" fill="#b97638" ${T}/><ellipse cx="50" cy="71" rx="18" ry="15" fill="#e8bd86"/>${ojos(39, 61, 49, 4)}<circle cx="40.500" cy="47.500" r="1.300" fill="#fff"/><circle cx="62.500" cy="47.500" r="1.300" fill="#fff"/><ellipse cx="50" cy="64" rx="10" ry="8.500" fill="#e3202f" ${T}/><circle cx="47" cy="61" r="2.600" fill="#fff" opacity=".85"/><path d="M42 78q8 6 16 0" fill="none" ${T}/><path d="M30 86q20 9 40 0l1 8q-21 9-42 0Z" fill="#23824a" ${T}/><circle cx="50" cy="96" r="5" fill="#ffd45a" ${T}/>`)
const cascanueces = busto('#d9cdf3', `<path d="M16 100c1-13 13-18 34-18s33 5 34 18Z" fill="#c22a35" ${T}/><path d="M40 84h20v16H40Z" fill="#fff" ${T}/><path d="M27 40h46v34c0 9-9 14-23 14s-23-5-23-14Z" fill="#ffcfa6" ${T}/><path d="M27 42c-7 9-8 24-4 36l8-5V42ZM73 42c7 9 8 24 4 36l-8-5V42Z" fill="#fff" ${T}/><path d="M24 12Q50 1 76 12l-3 28H27Z" fill="#26222e" ${T}/><path d="M26 33h48l-1 8H27Z" fill="#ffd45a" ${T}/><path d="M50 9l3.500 7 7.500 1-5.500 5 1.500 8-7-4-7 4 1.500-8-5.500-5 7.500-1Z" fill="#ffd45a" ${T}/>${ojos(40, 60, 52, 3.6)}<path d="M34 46l11 2M66 46l-11 2" fill="none" ${T}/><path d="M50 60C42 55 33 59 30 65c7 3 15 2 20-2 5 4 13 5 20 2-3-6-12-10-20-5Z" fill="#fff" ${T}/><path d="M38 68h24v12H38Z" fill="#fff" ${T}/><path d="M46 68v12M54 68v12M38 74h24" fill="none" stroke="#2b1608" stroke-width="1.800"/>`)
const noel = busto('#ffd0d6', `<path d="M16 100c1-14 13-19 34-19s33 5 34 19Z" fill="#c22a35" ${T}/><path d="M32 84q18 11 36 0l2 8q-20 11-40 0Z" fill="#fff" ${T}/><path d="M22 46C12 60 16 80 28 84h44c12-4 16-24 6-38Z" fill="#f4f2f7" ${T}/><ellipse cx="50" cy="57" rx="24" ry="26" fill="#ffd9b8" ${T}/><circle cx="34" cy="66" r="5" fill="#ff8f8f" opacity=".7"/><circle cx="66" cy="66" r="5" fill="#ff8f8f" opacity=".7"/><g fill="#fff" fill-opacity=".7" stroke="#b9851a" stroke-width="2.600"><circle cx="40" cy="57" r="8.500"/><circle cx="60" cy="57" r="8.500"/><path d="M48.500 56h3" fill="none"/></g>${ojos(40, 60, 57, 3)}<path d="M40 71q10 9 20 0" fill="#c2182e" ${T}/><path d="M22 44C24 18 48 4 88 18c-10 5-11 12-9 26Z" fill="#d3283f" ${T}/><circle cx="88" cy="20" r="7.500" fill="#fff" ${T}/><rect x="17" y="37" width="66" height="13" rx="6.500" fill="#fff" ${T}/><path d="M66 32c6-6 12-4 13 1-4 3-9 3-13-1Zm0 0c-6-6-12-4-13 1 4 3 9 3 13-1Z" fill="#2f9a55" ${T}/><circle cx="66" cy="33" r="3.600" fill="#ffd45a" ${T}/>`)

export const BOTS = [
  { k: 'elfo', name: 'El elfo becario', corto: 'el elfo', elo: 400, cara: () => elfoSrc(1), de: 'Aprendió ayer. Se deja las piezas por ahí.', sale: '¿El caballo era el que salta, no?', gana: '¿He ganado? ¿En serio? ¡Mamá, he ganado!', pierde: 'Bueno, yo en realidad soy de envolver regalos.', juega: { prof: 1, ruido: 100, ciego: 0.55, despiste: 0.08 } },
  { k: 'nieve', name: 'El muñeco de nieve', corto: 'el muñeco', elo: 700, cara: () => nieve, de: 'Frío, pero despistado. Buen rival para coger soltura.', sale: 'No tengo prisa. Hasta marzo, libre.', gana: 'Te has quedado helado, ¿eh?', pierde: 'Me estoy derritiendo de la vergüenza.', juega: { prof: 1, ruido: 75, ciego: 0.35 }, piezas: 'piezas-navidad' },
  { k: 'rodolfo', name: 'Rodolfo', corto: 'Rodolfo', elo: 1000, cara: () => rodolfo, de: 'Ya no regala nada. Muy pesado con los caballos.', sale: 'Los caballos son renos sin cuernos.', gana: 'Por la nariz te he visto venir.', pierde: 'Eso, reíros todos de Rodolfo, como siempre.', juega: { prof: 2, ruido: 45, ciego: 0.06 }, piezas: 'piezas-navidad' },
  { k: 'cascanueces', name: 'El cascanueces', corto: 'el cascanueces', elo: 1300, cara: () => cascanueces, de: 'Serio y firme. Cada despiste te cuesta una pieza.', sale: 'Firmes. Las blancas, a su sitio.', gana: 'Crac. Una nuez menos.', pierde: 'Se me ha desencajado la mandíbula.', juega: { prof: 2, ruido: 15 } },
  { k: 'noel', name: 'Mamá Noel', corto: 'Mamá Noel', elo: 1600, cara: () => noel, de: 'La que lo organiza todo. Lleva tres jugadas de ventaja.', sale: 'Mientras él reparte, yo entreno.', gana: 'Ay, cariño, estuviste cerquita.', pierde: 'Vaya. Te has ganado un regalo mejor.', juega: { nodos: 5500 } },
  { k: 'pina', name: 'Don Piña', corto: 'Don Piña', elo: 1900, cara: (h) => crupierSrc(h === 'gana' ? 'risa' : h === 'pierde' ? 'pena' : 'normal'), de: 'La casa siempre gana. O casi.', sale: 'Aquí no hay cartas que te salven.', gana: 'La banca gana. Qué raro, ¿verdad?', pierde: 'Que esto no salga de aquí.', juega: { nodos: 22000 }, piezas: 'piezas-oro' },
]
export const bot = (k) => BOTS.find((x) => x.k === k)

// Pide la jugada a la máquina sin congelar la pantalla. Si el móvil no deja trabajar aparte, lo piensa aquí mismo
let obrero = null, roto = false, n = 0
const esperan = new Map()
const aqui = (x) => import('./ajedrezMotor').then((m) => m.elige(m.coloca(x.inicio, x.modo, x.jugadas), x.nivel, x.semilla))
function falla() { roto = true; obrero?.terminate(); obrero = null; const l = [...esperan.values()]; esperan.clear(); l.forEach(({ x, si, no }) => aqui(x).then(si, no)) }
export function piensa(g) {
  const x = { inicio: g.inicio, modo: g.modo, jugadas: g.jugadas, nivel: bot(g.maquina).juega, semilla: g.id * 1009 + g.jugadas.length }
  if (roto) return aqui(x)
  try {
    if (!obrero) { obrero = new Worker(new URL('./ajedrezObrero.js', import.meta.url), { type: 'module' }); obrero.onmessage = ({ data }) => { esperan.get(data.n)?.si(data.m); esperan.delete(data.n) }; obrero.onerror = falla }
  } catch { roto = true; return aqui(x) }
  return new Promise((si, no) => { const i = ++n; esperan.set(i, { x, si, no }); obrero.postMessage({ n: i, x }); setTimeout(() => esperan.has(i) && falla(), 12000) })
}
