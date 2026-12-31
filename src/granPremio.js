// El Gran Premio: las carreras de coches y renos, en una sola cita al día. Dos semifinales de siete, dos carreras de renos y la final.
import { azar, circuitoDe, partes } from './carrerasPista'

export const PASAN = 4 // de cada semifinal a la final
export const PUNTOS = [10, 8, 6, 5, 4, 3, 2, 1] // para el Mundial, por el puesto en la final
// El orden de la sesión. Cada una dura un turno de tres minutos. Los turnos impares son de coches y los pares de renos, así que la cita empieza siempre en impar
export const RONDAS = [
  { name: '1.ª semifinal', corta: 'Semi 1', icon: '🏎️', semi: true, dice: 'Pasan los cuatro primeros' }, { name: '1.ª de renos', corta: 'Renos', icon: '🦌', dice: 'Para coger aire. O perderlo' },
  { name: '2.ª semifinal', corta: 'Semi 2', icon: '🏎️', semi: true, dice: 'Quedan cuatro plazas' }, { name: '2.ª de renos', corta: 'Renos', icon: '🦌', dice: 'La última antes de la final' },
  { name: 'La gran final', corta: 'Final', icon: '🏆', final: true, dice: 'Ocho coches y una copa' },
  { name: 'Carrera fuera de hora', icon: '🏎️', extra: true, dice: 'El premio gordo, en el Gran Premio' }, // no es de la sesión: la abre quien pone piñitas
]
// Abrir la pista fuera de hora: lo que hay que juntar, cuántas al día y hasta cuánto se apuesta. Lo que se pone va al bote del siguiente Gran Premio
export const PISTA = { meta: 50, dia: 4, apuesta: 50, premio: 500 }, BOTE = 100 // lo que pone la casa cada día
const DE = ['del Polvorón', 'de Triana', 'del Turrón', 'del Roscón', 'de Montequinto', 'de la Zambomba']
export const nombreGP = (final) => `Gran Premio ${DE[partes(circuitoDe(Math.floor(final / 2)).v).forma]}`

// Lo que sueltan por la radio, según el momento. {b} es alguien a quien se la tienen jurada ese día
const RADIO = {
  antes: ['Que {b} vaya pidiendo la grúa.', 'Mi estrategia es sencilla: acelerar y cerrar los ojos en las curvas.', 'Si gano, invito yo. Si pierdo, que pague {b}.', 'He dormido dentro del coche para ir calentando el asiento.', 'A {b} solo le voy a enseñar el maletero.',
    'El GPS dice «dé la vuelta cuando pueda». Mala señal.', 'Los elfos de boxes me han pedido un aumento. Les he dado mazapán.', 'He quitado el retrovisor. Lo que haga {b} ahí detrás no me interesa.', '¿El freno era el de la izquierda? Es para una cosa.', 'Llevo el maletero lleno de polvorones. Es por el peso en las curvas.'],
  gana: ['¿Frenos? ¿Qué frenos?', 'Esto va por quien me suspendió el práctico. Dos veces.', 'La copa me la llevo a la cena. Que {b} la vea bien.', 'Le doy las gracias a {b} por apartarse.'],
  segundo: ['Me ha faltado una curva. Y un coche mejor.', 'He dejado ganar. Es Navidad.', 'Pido que se repita. Así, sin motivo.'],
  ultimo: ['Quiero hablar con los comisarios. Y con mi mecánico. Y con mi madre.', 'El coche iba bien. El problema era el asiento de dentro.', 'Yo es que iba mirando las luces.', 'He llegado, que es lo importante. ¿Queda alguien?'],
}
// momento: 'antes' (tres pilotos al azar) o el orden de la final, con quién ha ganado, quién se ha quedado a las puertas y quién ha cerrado la tabla
export function radio(gente, dia, orden) {
  const r = azar(dia * 97 + (orden ? 5 : 1)), ids = gente.map((p) => p.id), baraja = (a) => a.map((x) => [r(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]), di = (k, who, i = 0) => ({ who, a: baraja(ids.filter((y) => y !== who))[0], txt: k[i] })
  if (!orden) { const f = baraja(RADIO.antes); return baraja(ids).slice(0, 3).map((who, i) => di(f, who, i)) }
  return [di(baraja(RADIO.gana), orden[0]), { ...di(baraja(RADIO.segundo), orden[1]) }, di(baraja(RADIO.ultimo), orden.at(-1))]
}
