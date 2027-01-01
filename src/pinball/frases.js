// Lo que va soltando Don Piña en su bocadillo. Solo lo que tiene gracia: lo importante ya lo dice el marcador.
// Cada jugada: [prisa, cara, frases o función]. Con prisa 1 espera a que lleve un rato callado; con 2 habla en cuanto puede.
import { BOLAS } from './mesa.js'

const FRASES = {
  bola: [2, 'normal', (d, m) => (d.n >= BOLAS && !m.extra ? ['Última bola. Sin presión.', 'Última bola. Ahora sí que sí.'] : d.n > 1 ? ['Mucho pulso y poca prisa.', 'Venga, que esta es la buena.', 'Borrón y bola nueva.'] : ['Pasen y vean. ¡El Piñaball!', 'Mucho pulso y poca prisa.'])],
  flojo: [2, 'harto', ['Con más ganas, que no muerde.']],
  empujon: [2, 'guino', ['Se había dormido la bola. La he empujado yo.']],
  petardo: [1, 'ojos', ['Agárrate, que vamos para arriba.', 'Tú no mires abajo.', 'Otra vez a la Feria. Qué vicio.']],
  noria: [1, 'guino', ['Desde aquí se ve mi casa.', 'Otra vueltecita, que es gratis.']],
  torre: [1, 'ojos', ['Arriba. Y sin ascensor.', 'Giralda y sin hacer cola.']],
  caseta: [2, 'copa', (d) => (d.van > 1 ? ['Otro rebujito. Yo no cuento, eh.'] : ['Un rebujito, que hace calor.'])],
  martillo: [1, 'pena', (d) => (d.k > 3 ? ['Casi, casi.', 'Por un pelo de piña.'] : ['¿Eso es todo?'])],
  campana: [1, 'risa', ['¡Campanazo! Ya estarán los vecinos.']],
  coche: [1, 'guino', ['Aquí nadie tiene seguro.', 'La culpa ha sido del otro.']],
  tragaperras: [2, 'guino', ['Yo no he tocado nada.', 'A ver qué sale. Yo tampoco lo sé.']],
  gordo: [2, 'risa', ['¡Esto paga la cena!', 'Me vas a arruinar el casino.']],
  malo: [2, 'duro', ['¡Ese es el del saco! ¡Dale!']],
  daño: [1, 'duro', (d) => (d.quedan === 1 ? ['¡Una más y cae!'] : ['¡Dale más!'])],
  vencido: [2, 'risa', ['¡Y que devuelva mi paraguas!', '¡A la calle!']],
  mision: [2, 'normal', ['Encargo hecho. Te doy otro.', 'Con qué alegría se trabaja aquí.']],
  salvada: [1, 'guino', ['Esta la pago yo.', 'No he visto nada.']],
  pierde: [2, 'pena', (d) => (d.quedan ? ['Por el medio. Siempre por el medio.', 'Se ha ido a darse un baño.', 'Eso me ha dolido hasta en las hojas.', 'Al Guadalquivir. Otra más.'] : [])],
  adelanta: [2, 'risa', ['Y sin poner el intermitente.', 'Esto lo va a leer el grupo entero.']],
  cobra: [1, 'normal', ['Ya estás cobrando. Yo ya estoy llorando.']],
  aviso: [2, 'harto', ['Eh, eh. Sin empujar.']],
  falta: [2, 'duro', ['Aquí se juega limpio.']],
  barco: [1, 'ojos', ['Ese barco no ha pagado el amarre.']],
  barcofin: [2, 'gafas', ['Tocado y hundido. Yo no he sido.']],
}
const CALLADO = 11, MINIMO = 4.5 // segundos entre una frase y la siguiente

export class Charla {
  constructor(alDecir) { this.alDecir = alDecir; this.t = 0; this.fin = -99; this.dicho = {} }
  avanza(dt) { this.t += dt }
  evento(q, d = {}, m) {
    const f = FRASES[q]; if (!f || m.video || this.t - this.fin < (f[0] > 1 ? MINIMO : CALLADO)) return
    const l = typeof f[2] === 'function' ? f[2](d, m) : f[2], menos = Math.min(...l.map((s) => this.dicho[s] || 0)), libres = l.filter((s) => (this.dicho[s] || 0) === menos && menos < 2) // ninguna más de dos veces por partida
    if (!libres.length) return
    const s = libres[Math.floor(Math.random() * libres.length)], dura = 1.5 + s.length * 0.045; this.dicho[s] = menos + 1; this.fin = this.t + dura; this.alDecir({ s, cara: f[1], dura, n: this.t })
  }
}
