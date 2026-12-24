// Los clientes que llegan a la botica con prisas en mitad de la fórmula: su achaque, lo que necesitan y qué dicen al irse.
export const PRODUCTOS = {
  quemaduras: ['🔥', 'Para quemaduras'], fumar: ['🚭', 'Dejar de fumar'], cabeza: ['🤕', 'Dolor de cabeza'], mareo: ['🌀', 'Para el mareo'],
  acidez: ['🥛', 'Antiácido'], ampollas: ['🩹', 'Tiritas'], dormir: ['😴', 'Para dormir'], tapones: ['👂', 'Tapones'],
  agujetas: ['💪', 'Para agujetas'], memoria: ['🧠', 'Memoria'], garganta: ['🍯', 'Garganta'], manos: ['🧴', 'Crema de manos'], ojos: ['💧', 'Colirio'],
}
export const CLIENTES = [
  { k: 'antonio', t: '¡Bombero, y me he quemado… con el horno de mi casa!', p: 'quemaduras', ok: 'De esto, ni una palabra en el parque' },
  { k: 'pablo', t: 'Este año lo dejo. Este es mi último cigarro. De verdad.', p: 'fumar', ok: '¡Gracias! Voy a celebrarlo con un cig… nada' },
  { k: 'michel', t: 'Tres temas de Historia hoy. Me va a estallar la frente.', p: 'cabeza', ok: '¡Esto pasará a la Historia!' },
  { k: 'mario', t: '¡Voy a ser padre! Todo me da vueltas, mi capitán.', p: 'mareo', ok: '¡A sus órdenes, Mabel!' },
  { k: 'paula', t: '¡Qué ardor! Leo me pide espetos a las 3 de la mañana.', p: 'acidez', ok: 'Thank you, darling!' },
  { k: 'esther', t: 'Doce horas de vuelo con tacones. No siento los talones.', p: 'ampollas', ok: '¡Abróchense los cinturones!' },
  { k: 'andrea', t: 'Duermo a media Barcelona y yo, los ojos como platos.', p: 'dormir', ok: 'Cuenta atrás: diez, nueve, zzz…' },
  { k: 'alvarito', t: '¿QUÉ? ¡Seis horas al lado de la banda! ¿QUÉ DICES?', p: 'tapones', ok: '¿QUÉ? ¡AH, GRACIAS!' },
  { k: 'carmen', t: 'Cien sevillanas seguidas. No puedo ni levantar los brazos.', p: 'agujetas', ok: '¡Y ole! ¡Otras cien!' },
  { k: 'claudia', t: 'Venía a por algo de la oposición… y se me ha olvidado.', p: 'memoria', ok: '¡Eso era! Creo.' },
  { k: 'camille', t: 'J’ai mal à la gorge! ¡La gorge! ¿Cómo se dise…?', p: 'garganta', ok: 'Merci, Mabel! 🥐' },
  { k: 'cristina', t: 'Veinte partos y me he lavado las manos cien veces.', p: 'manos', ok: '¡Suaves como un bebé!' },
  { k: 'miguel', t: 'Tres días programando sin parpadear. Los veo borrosos.', p: 'ojos', ok: '¡Anda, si sois 14!' },
]
// Título que se gana según la pureza de la fórmula
export const TITULOS = [[96, 'Nivel Mabelsenberg'], [93, 'Honoris causa en Farmacia'], [82, 'Mano derecha de Mabel'], [68, 'Auxiliar de botica'], [50, 'En prácticas en la rebotica'], [0, 'Remedios de feria']]
