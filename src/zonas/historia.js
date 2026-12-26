// La historia de QuintoWar: «???» ha puesto a pelear a los dos equipos para que nadie mire lo que construye con los regalos robados.
// Todo lo que se dice está aquí. Qué hay debajo de la lona está sin decidir: cuando se sepa, basta con cambiar OBRA.
import { turnosEnTotal } from './config'
import { LOS } from './textos'

// q: 'm' el malo, 'b' el becario. obra: a partir de esa frase se ve la lona
export const intro = (T) => [
  { q: 'm', t: '¿Para qué voy a pelear yo con vosotros… si podéis pelearos solos?' },
  { q: 'm', t: `Niñas contra niños, por ${T.lugar}. Solo he tenido que decirle a cada equipo que el otro se cree mejor.` },
  { q: 'b', t: 'Jefe, ¿y los regalos robados? Que no caben en el pasillo.', obra: 1 },
  { q: 'm', t: 'Debajo de la lona. Con ellos estoy montando mi baza secreta.', obra: 1 },
  { q: 'b', t: '¿Y si dejan de pelearse y vienen a mirar?', obra: 1 },
  { q: 'm', t: '¿Esos? Antes se pelean por un kebab. Que empiece la guerra.', obra: 1 },
]
export const OBRA = {
  etapas: ['Debajo de la lona hay un bulto. El becario dice que no es nada.', 'El bulto ha crecido y suena a tuercas.', 'Han pedido un alargador. Uno muy largo.', 'La lona se mueve sola. Y tiene luces.', 'Ya no cabe en la guarida.'],
}
export const etapa = (turno, cada = turnosEnTotal() / OBRA.etapas.length) => Math.min(OBRA.etapas.length - 1, Math.floor((turno - 1) / cada))

const CIZANA = {
  delante: (r) => [`Vais ganando. Yo que vosotros se lo recordaba a ${r}. Dos veces.`, `${r.replace(/^l/, 'L')} dicen que es suerte. Yo solo lo cuento.`, 'Muy bien. Cuanto más os piquéis, menos miráis lo que hago.'],
  detras: (r) => [`Vais perdiendo. ${r.replace(/^l/, 'L')} dicen que está siendo facilísimo.`, `Me han contado que ${r} ya tienen preparado el baile de la victoria.`, 'Seguid así, distraídos. Digo… seguid así, luchando.'],
  igual: (r) => [`Empatados. Qué bonito. Sería una pena que ${r} hicieran trampas.`, `${r.replace(/^l/, 'L')} creen que os vais a rendir. Yo no he dicho nada.`],
}
// Una frase para el repaso, según cómo vaya quien mira. La misma para todo el equipo en cada turno
export function cizana(S, mio) { const d = S.pts[mio] - S.pts[1 - mio], l = CIZANA[d > 0 ? 'delante' : d < 0 ? 'detras' : 'igual'](LOS[1 - mio]); return l[(S.turno + mio) % l.length] }
