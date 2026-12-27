import { azar } from './carrerasPista'
import { faceKey } from './caras'

// Lo que se dice en la previa y en las ruedas de prensa de la copa. Sale del número de turno, así que todos leen lo mismo a la vez. No decide nada.
// Cada escena: { t, d, modo: 'mesa' | 'cara' | 'cartel' | 'goles', es: [clubes], lineas: [{ t, de, txt, mood }] }. de: el puesto del club en es, o el medio que pregunta
const PROPIAS = { // lo de cada persona: piques, y qué suelta cuando gana y cuando pierde
  miguel: [['He probado a apagar y encender a mi defensa. Ahora defiende.', 'Tu equipo necesita una actualización. De jugadores.', 'Error 404: tu portería no se ha encontrado.'], ['Ha sido un reinicio en toda regla.', 'El plan estaba en la nube. En la de encima del estadio.'], ['En mi ordenador funcionaba.', 'Hay que mirar los registros. Y al portero.']],
  alvarito: [['Os vamos a fundir los plomos.', 'Traigo al equipo cargado al cien por cien.', 'Cuidado al tocarnos, que damos calambre.'], ['Estábamos enchufados, no hay más.', 'Hemos tenido más vatios.'], ['Nos ha saltado el diferencial.', 'Se nos fue la luz en la segunda parte.']],
  andrea: [['Esto no os va a doler nada. Bueno, un poquito.', 'Hoy pincháis vosotros.', 'Os traigo la dosis de refuerzo.'], ['Un pinchacito y a casa.', 'El rival ha tenido reacción: ha cambiado de color.'], ['Hoy hemos pinchado.', 'Necesito sentarme diez minutos, como todo el mundo.']],
  antonio: [['Venimos con las sirenas puestas.', 'Tu defensa está que arde, y yo traigo la manguera.', 'Bajo por la barra y os meto tres.'], ['Incendio controlado.', 'Hemos echado agua hasta a los del banquillo.'], ['No ha habido quien apagara aquello.', 'Se nos quedó el camión en doble fila.']],
  camille: [['Voy a mojar a tu equipo en el café.', 'Mi defensa tiene más capas que un buen hojaldre.', 'Oh là là, la que os espera.'], ['C’est magnifique. Y el gol, también.', 'Hemos salido crujientes.'], ['Nos han dejado como un cruasán de ayer.', 'C’est la vie. Y c’est el portero.']],
  carmen: [['La chancla ya está en el aire.', 'Volved a la orilla, que aquí cubre.', 'Ya tengo la sombrilla clavada en la final.'], ['Un día de playa, vamos.', 'La chancla nunca falla.'], ['Se nos ha metido arena en las botas.', 'Nos ha pillado la marea.']],
  claudia: [['¡¡LO DIGO SIN MEGÁFONO Y SE ME OYE IGUAL!!', 'Vais a oír el pitido final hasta en Semana Santa.', '¡¡A POR ELLOS!! Perdón, ¿estaba encendido?'], ['¡¡QUE SE ENTERE TODO MONTEQUINTO!!', 'Me he quedado sin voz. Bueno, casi.'], ['No quiero hablar. Apuntad el día.', '¡¡ESO ERA FALTA!! La del partido de al lado, digo.']],
  cristina: [['A estos los duermo yo en la primera parte.', 'Empujad, empujad, que hoy nace un equipo campeón.', 'Traigo biberones para cuando lloréis.'], ['Ha sido un parto, pero ha salido precioso.', 'Todo sano y llorando. El rival, digo.'], ['Nos han dado la noche.', 'Toca cambiarle el pañal a la defensa.']],
  esther: [['Última llamada para tu equipo: puerta de salida.', 'Vuestro viaje acaba aquí. Recojan su equipaje.', 'Abróchense los cinturones, que vienen turbulencias.'], ['Salida puntual y aterrizaje perfecto.', 'El rival llevaba exceso de equipaje.'], ['Nos han cancelado el vuelo.', 'Nos han perdido la maleta, y dentro iba la defensa.']],
  mabel: [['Tomaos algo ya, que luego os va a doler la cabeza.', 'Un gol cada ocho minutos, y con el estómago lleno.', 'Lo mío va sin receta.'], ['Mano de santo.', 'El tratamiento ha hecho efecto.'], ['No hay pastilla para esto.', 'Voy a leerme el prospecto de mi portero.']],
  mario: [['¡Firmes! Que vamos a pasar revista.', 'Tenemos el campo rodeado.', 'De mi área no sale nadie sin permiso.'], ['Misión cumplida.', 'Rancho doble para todo el equipo.'], ['Retirada táctica. Muy táctica.', 'El portero hizo cuerpo a tierra. Todo el partido.']],
  michel: [['Esto ya estaba escrito. Lo escribí yo.', 'De esta paliza se hablará dentro de mil años.', 'Tu defensa es del siglo XII, y se le nota.'], ['Una página para la historia.', 'Queda firmado y sellado.'], ['La historia la escribe quien gana. Qué faena.', 'Exijo que se revise el pergamino.']],
  pablo: [['¿Y cómo te hace sentir la derrota que vas a tener?', 'Veo mucho miedo en tu delantera. Hablémoslo.', 'Túmbate en el diván, que te cuento el partido.'], ['Lo hemos trabajado en terapia.', 'El rival está todavía en la fase de negación.'], ['Estoy bien. De verdad. Estoy muy bien.', 'La culpa es de la infancia del portero.']],
  paula: [['Como sigáis así, os quedáis sin recreo.', 'Un negativo para cada uno de tus jugadores.', 'En fila de dos y sin correr, que vais a perder igual.'], ['Sobresaliente. Y con buena letra.', 'Hoy el equipo se lleva la pegatina de la estrella.'], ['Progresa adecuadamente. El rival, digo.', 'Nos hemos dejado los deberes en casa.']],
}
const PIQUES = ['Coge paraguas, que van a llover goles.', 'Tu portero para menos que el autobús de Montequinto.', 'He visto calentar a los tuyos. Ya venían cansados.', 'Esta noche cenas derrota, con guarnición.', 'Apuesta por mí y así te llevas algo.', 'Guárdate esa frase para el vestuario.', 'Te dejo sacar de centro. Muchas veces.', '¿Eso es tu escudo o una pegatina de la fruta?', 'Cuando acabe te firmo la camiseta.', 'No me hagas reír, que se me mueve el gorro.', 'Tu delantera no le marca ni al arcoíris.', 'Avisa en casa de que llegas pronto.']
const MEDIOS = ['Diario Marcapasos', 'Radio Pestiño', 'Canal Polvorón', 'El Eco de Montequinto', 'Onda Zambomba', 'La Gaceta del Rebujito', 'Villancico Deportivo']
const R = {
  pen: ['Han pasado en los penaltis. ¿Suerte o trabajo?', ['Trabajo. El que ha hecho el otro al fallar.', 'Los ensayamos en el pasillo de casa. Una lámpara menos.', 'Cerré los ojos y pensé en el turrón.']],
  goleada: ['Vaya paliza. ¿No le ha dado un poco de pena el rival?', ['Un poco. Por eso hemos parado. Por eso y porque han pitado.', 'Les hemos mandado polvorones al vestuario.', 'Pena no. Hambre, muchísima.']],
  justo: ['Se ha sufrido hasta el final, ¿no?', ['Sufrir es la cena con los cuñados. Esto es fútbol.', 'Lo teníamos controlado. Bueno, yo tenía los ojos tapados.', 'Así sabe mejor. Como el turrón duro.']],
  gana: ['Partido serio el de hoy. ¿Cuál ha sido la clave?', ['Meter más goles que el otro equipo. Apunte, apunte.', 'Merendar a su hora.', 'Que la pelota era redonda y nos venía bien.']],
  marco: ['Hoy ha marcado en persona. ¿A quién le dedica el gol?', ['A quien apostó por mí. A los demás, no.', 'A mi pie derecho, que llevaba en paro desde octubre.', 'Al defensa rival, por la invitación.']],
  seco: ['Su equipo pasa, pero su gol no ha llegado. ¿Qué ha ocurrido?', ['Yo distraía a la defensa. Con mi presencia.', 'El gol está sobrevalorado. Mire el marcador.', 'He corrido muchísimo. Sin balón, pero muchísimo.']],
  tumba: ['Acaban de tumbar a un equipo que quedó por delante en la liga. ¿Milagro?', ['Estrategia. En la liga íbamos de incógnito.', 'No lo llame milagro, llámelo siesta a tiempo.', 'La liga es larga. Lo mío son las noches cortas.']],
  sigue: ['¿Qué espera de lo que viene ahora?', ['Un rival digno. Y si no, mejor.', 'Que empiece ya, que luego hay gala.', 'Que pongan merienda. Me prometieron merienda.']],
  dijoG: ['Antes del partido dijo: «{x}». ¿Lo mantiene?', ['Palabra por palabra.', 'Lo mantengo y lo voy a bordar en un cojín.', 'Y me callé la mitad.']],
  dijoP: ['Antes del partido dijo: «{x}». ¿Lo mantiene?', ['¿Eso dije? Será un montaje.', 'Me han sacado de contexto.', 'Quería decir justo lo contrario.']],
  vestuario: ['¿Cómo está el vestuario?', ['Huele regular, pero hay unidad.', 'Lo estamos llevando con mantecados.', 'En silencio. Alguien se ha comido el último polvorón.']],
  arbitro: ['¿Algo que decir del arbitraje?', ['Yo del árbitro no hablo. Pero llevaba gorro de reno.', 'He contado cuatro penaltis. Uno, en otro campo.', 'Que el VAR estaba viendo un villancico.']],
  penP: ['Fuera en los penaltis. ¿Duele más así?', ['Duele lo mismo, pero dura más.', 'La portería estaba más lejos que en el entrenamiento.', 'Prefiero no hablar de círculos blancos en el suelo.']],
  copa: ['¡La Piña de Plata es suya! ¿Qué se siente?', ['Frío. La copa está helada.', 'Que pesa menos de lo que parecía y brilla más.', 'No me lo creo. Que me lo repitan otra vez.']],
  donde: ['¿Dónde va a poner el trofeo?', ['Al lado del belén. Tumbado, que de pie no cabe.', 'En la mesilla. Esta noche duerme conmigo.', 'En el balcón, para que lo vea todo el barrio.']],
  manana: ['¿Y en la próxima, otra vez?', ['En la próxima liga empezamos todos de cero. Unos más que otros.', 'Primero, el mercado. Luego lo hablamos.', 'Déjeme terminar el brindis y le digo.']],
  tercero: ['Todavía queda el tercer puesto. ¿Hay ganas?', ['Muchísimas. No se me nota, pero muchísimas.', 'Si hay medalla de chocolate, sí.', 'Yo ya tenía el abrigo puesto, pero venga.']],
  ultima: ['Está a un partido de la Piña de Plata. ¿Ha podido merendar?', ['Dos veces. Por si acaso.', 'No me entraba nada. Bueno, tres polvorones.', 'La merienda la dejo para cuando gane.']],
  miedo: ['¿Le da miedo su rival?', ['Miedo me da la cuenta de la cena.', 'Le tengo respeto. Y una foto en la diana.', 'El miedo se ha quedado en semifinales.']],
  noche: ['¿Qué les ha dicho a los suyos en el vestuario?', ['Que esto acaba antes de la gala, así que nada de prórrogas.', 'Que corran. Y que si no, corro yo detrás.', 'Nada. Hemos puesto un villancico y hemos llorado.']],
  bronce: ['¡Tercer puesto! ¿Sabe a poco?', ['Sabe a chocolate, que la medalla era de chocolate.', 'Es la primera final que gano. Bueno, casi final.']],
  cena: ['¿Cómo lo piensan celebrar?', ['Con una croqueta. Dos, si nos venimos arriba.', 'Durmiendo. Que mañana hay que fichar.', 'Cantando el himno en el ascensor.']],
  bota: ['Pichichi, con {x} goles entre liga y copa. ¿Cuál es el secreto?', ['Jugar con todas las camisetas a la vez. Alguna entra.', 'Estar donde cae la pelota. Y que no miren.', 'Merendar fuerte.']],
}

// clubes: { e, name, cap, id }. q: el cuadro (cuartos, res y piques). pos(e): puesto en la liga. ENTRA: lo que tarda en sentarse
const ENTRA = 2.6, PREG = 5.4, RESP = 6.4
function herramientas(slot, q, K) {
  const r = azar(slot * 71 + 5), usadas = new Set(), una = (l) => { const libres = l.filter((x) => !usadas.has(x)), x = (libres.length ? libres : l)[Math.floor(r() * (libres.length || l.length))]; usadas.add(x); return x }
  const suyas = (e, i) => PROPIAS[faceKey(K(e).nombre)]?.[i] || PIQUES, pique = (e) => q.piques?.[K(e).id]
  // Preguntas y respuestas, una detrás de otra. l: [[clave, propia (1 gana, 2 pierde), x], …]
  const charla = (e, l, triste) => { let t = ENTRA; const lineas = []; for (const [k, propia, x = ''] of l) { lineas.push({ t, de: una(MEDIOS), txt: R[k][0].replace('{x}', x) }); t += PREG; lineas.push({ t, de: 0, txt: una(propia ? suyas(e, propia) : R[k][1]), mood: triste ? 'ay' : 'happy' }); t += RESP } return { modo: 'mesa', es: [e], lineas, d: t + 0.6 } }
  // Piques, cada uno a lo suyo. Si alguien ha escrito el de hoy, lo primero que suelta es eso
  const cara = (a, b, n, titulo) => { const lineas = []; let t = 2.4; for (let i = 0; i < n; i++) { const w = i % 2, e = w ? b : a, dicho = i < 2 && pique(e); lineas.push({ t, de: w, txt: dicho || una(i < 2 || r() < 0.55 ? suyas(e, 0) : PIQUES), propio: !!dicho, mood: 'rabia' }); t += 8.6 } return { modo: 'cara', es: [a, b], lineas, d: t + 1, titulo } }
  return { r, charla, cara, pique, suelta: (e) => una(suyas(e, 0)) }
}
// Los dos de cada partido de la copa, y lo que pasó
const partidoDe = (q, i) => { const es = i < 4 ? q.cuartos.slice(i * 2, i * 2 + 2) : i < 6 ? [q.res[(i - 4) * 2]?.[2], q.res[(i - 4) * 2 + 1]?.[2]] : i === 7 ? [q.res[4]?.[2], q.res[5]?.[2]] : [4, 5].map((j) => partidoDe(q, j).pierde), x = q.res[i]; if (!x) return { es }; const g = x[2] === es[0] ? 0 : 1; return { es, gana: es[g], pierde: es[1 - g], pen: x[0] === x[1], dif: Math.abs(x[0] - x[1]) } }
const encadena = (l) => { let t = 0; return l.map((x) => { const y = { ...x, t }; t += x.d; return y }) }
// q: el cuadro; K(e): el club con el nombre entero de quien lo lleva; que: qué rueda de prensa toca, por su turno desde que empieza la copa (0, 5, 8, 10, 11 o 14)
export function programa({ que, slot, q, K, pos }) {
  const H = herramientas(slot, q, K), P = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => partidoDe(q, i)), cierra = (l, titulo, es) => { const x = encadena(l), t = x.reduce((s, y) => s + y.d, 0); return [...x, { modo: 'cartel', t, d: 240 - t, es, titulo, lineas: [] }] }
  const como = (p) => (p.pen ? 'pen' : p.dif >= 3 ? 'goleada' : p.dif === 1 ? 'justo' : 'gana')
  if (que === 0) return cierra([{ modo: 'escena', d: 25, es: q.cuartos, lineas: [] }, ...[0, 1, 2, 3].map((i) => ({ ...H.cara(...P[i].es, 4, `Cuarto ${i + 1}`), d: 40 }))], 'Que ruede la piña', P[0].es)
  if (que === 5) return cierra([0, 1, 2, 3].flatMap((i) => {
    const p = P[i], dijo = H.pique(p.gana), dijoP = H.pique(p.pierde)
    return [{ ...H.charla(p.pierde, [dijoP ? ['dijoP', 0, dijoP] : p.pen ? ['penP', 2] : [i % 2 ? 'arbitro' : 'vestuario', i % 2 ? 0 : 2]], true), titulo: 'Se despide' }, { ...H.charla(p.gana, [[como(p), 1], dijo ? ['dijoG', 0, dijo] : pos(p.gana) > pos(p.pierde) ? ['tumba', 0] : ['gana', 0], ['sigue', 0]]), titulo: 'A semifinales' }]
  }), 'Y ahora, las semifinales', P[4].es)
  if (que === 8) return cierra([4, 5].flatMap((i) => { const p = P[i], dijo = H.pique(p.pierde); return [{ ...H.charla(p.pierde, [[p.pen ? 'penP' : 'vestuario', 2], dijo ? ['dijoP', 0, dijo] : ['arbitro', 0], ['tercero', 0]], true), titulo: 'Jugará por el tercer puesto' }, { ...H.charla(p.gana, [[como(p), 1], pos(p.gana) > pos(p.pierde) ? ['tumba', 0] : ['cena', 0], ['sigue', 0]]), titulo: 'A la final' }] }), 'Por el tercer puesto', P[6].es)
  if (que === 10) { const t = P[6], fin = (e, i) => { const dijo = H.pique(e); return { ...H.charla(e, [[como(P[4 + i]), 1], ['ultima', 0], dijo ? ['dijoG', 0, dijo] : ['miedo', 0], ['noche', 0], ['sigue', 0]]), titulo: 'Finalista' } }
    return cierra([{ ...H.charla(t.pierde, [['vestuario', 2], ['arbitro', 0]], true), titulo: 'Se queda sin medalla' }, { ...H.charla(t.gana, [['bronce', 1], ['cena', 0], ['manana', 0]]), titulo: 'Tercer puesto' }, ...P[7].es.map(fin)], 'El cara a cara', P[7].es) }
  if (que === 11) return cierra([{ modo: 'escena', d: 25, es: P[7].es, lineas: [] }, H.cara(...P[7].es, 18, 'El cara a cara')], 'La gran final', P[7].es)
  const f = P[7], bota = q.goles?.[0], dijo = H.pique(f.gana), e = bota && q.eDe(bota[0])
  // si el pichichi es un futbolista inventado se enseñan los goles, pero no hay entrevista
  return cierra([{ ...H.charla(f.pierde, [[f.pen ? 'penP' : 'vestuario', 2], ['arbitro', 0]], true), titulo: 'A un gol de la gloria' }, { ...H.charla(f.gana, [['copa', 1], ...(dijo ? [['dijoG', 0, dijo]] : []), ['donde', 0], ['manana', 0]]), titulo: 'Gana La Piñampions' },
    ...(bota ? [{ modo: 'goles', es: [e || f.gana], d: 26, titulo: 'El pichichi', lineas: [] }, ...(e ? [{ ...H.charla(e, [['bota', 0, String(bota[1])], ['marco', 0]]), titulo: 'El pichichi' }] : [])] : [])], 'Hasta la próxima', [f.gana])
}
export const escenaDe = (l, s) => l.findLast?.((x) => x.t <= s) || [...l].reverse().find((x) => x.t <= s) || l[0]
// Lo que suelta cada capitán antes de su partido: su pique de hoy, si lo ha escrito
export function dichos(slot, q, K, es) { const H = herramientas(slot, q, K); return es.map((e) => H.pique(e) || H.suelta(e)) }
