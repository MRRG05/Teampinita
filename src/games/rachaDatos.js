// Textos de «Que no se rompa la racha». Las redes son de mentira: PiñaTok (vídeos) y Píos (los tuits de toda la vida).
// La racha de verdad: 390 días el 22-dic-2026, así que el número sube solo cada día. theme.racha lo cambia.
const BASE = Date.UTC(2026, 11, 22), DIA = 86400000
const hoyMadrid = () => { const [y, m, d] = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(new Date()).split('-').map(Number); return Date.UTC(y, m - 1, d) }
export const rachaDeHoy = (n) => +n || Math.max(390, 390 + Math.round((hoyMadrid() - BASE) / DIA))
const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
// Fecha y escenario del día n de una racha que hoy va por N
export function diaDe(n, N) {
  const d = new Date(hoyMadrid() - (N - n) * DIA), m = d.getUTCMonth(), q = m * 100 + d.getUTCDate()
  const esc = q >= 1025 || q < 9 ? 'navidad' : q < 313 ? 'primavera' : q < 500 ? 'feria' : q < 815 ? 'verano' : 'otono'
  return { txt: `${d.getUTCDate()} ${MES[m]} ${d.getUTCFullYear()}`, esc }
}

// ---------- a quién se le manda cada cosa ----------
// racha: true → es el otro de la racha y solo quiere vídeos. temas: lo que le gusta (sale debajo de su cara).
export const MOVILES = [
  { de: 'miguel', caso: '#2f7fd6', gente: [
    { k: 'claudia', name: 'Claudia', racha: true, faces: ['claudia'], temas: ['🎬', '🔥'], app: 'PiñaTok', c: '#ff7ab0', ok: ['¡JAJAJAJA!', '¡Que me meo!', '¡Te lo iba a mandar yo!', '¡Buenísimo!', '¡Otro, otro!'], no: ['¿Esto es para mí?', '¿Te has equivocado?', '¡Yo quiero un vídeo!'] },
    { k: 'mario', name: 'Mario', faces: ['mario'], temas: ['🪖', '🍼'], c: '#8fc04a', ok: ['¡A sus órdenes!', '¡Viva!', 'Se lo enseño a Paula', '¡Orden cumplida!', '¡Grande!'], no: ['¿Mande?', 'Esto no es lo mío', 'Permiso para no reírme'], out: 'Leyendo el BOE' },
    // el grupo de siempre: lo lee todo y no contesta nadie. Uno de cada tres envíos arranca un «jaja»
    { k: 'pinita', name: 'Team Piñita', grupo: true, faces: [], temas: ['🍍', '📣'], c: '#ffd84d', ok: ['jaja'], no: ['✓✓ Visto por 13', 'Ese no es de aquí', 'Miguel, te has colado'], out: 'Silenciado 8 horas' },
    { k: 'pablo', name: 'Pablo', faces: ['pablo'], temas: ['💻', '⏰'], c: '#4fc3f7', ok: ['Me representa', '¡Compila!', 'Jajaja, qué dolor', 'Lo pongo de alarma', '¡Soy yo!'], no: ['Error 404', '¿Y esto?', 'No me ejecuta'], out: 'Se ha dormido' },
    { k: 'afpv', name: 'AFPV', faces: ['antonio', 'alvarito', 'michel'], temas: ['⚽', '🍻'], c: '#ffb43c', ok: ['😂😂😂😂', '¡GOOOL!', '¡Se sale!', '¡Ponte otra!', '¡Fijado en el grupo!'], no: ['¿Quién ha metido a este?', '…visto por 5', 'Grupo equivocado, tío'], out: 'Hablando del tiempo' },
  ] },
  { de: 'claudia', caso: '#ff6fa8', gente: [
    { k: 'miguel', name: 'Miguel', racha: true, faces: ['miguel'], temas: ['🎬', '🔥'], app: 'PiñaTok', c: '#4aa3ff', ok: ['¡JAJAJA, me parto!', '¡Este, este!', '¡Lo pongo en clase!', '¡Qué arte!', '¡Otro, venga!'], no: ['¿Y el vídeo?', '¿Eso era para mí?', '¡Que se rompe!'] },
    { k: 'mabel', name: 'Mabel', faces: ['mabel'], temas: ['👸', '💊'], c: '#ff5a6e', ok: ['¡Ay, qué mono!', '¡Lo quiero!', 'Con receta y todo', '¡Me lo guardo!', '¡Mágico!'], no: ['Eso no lo dispenso', '¿Qué es esto?', 'Uy, no'], out: 'Colocando jarabes' },
    { k: 'michel', name: 'Michel', faces: ['michel'], temas: ['🏛️', '📚'], c: '#c99a5b', ok: ['¡Histórico!', '¡Esto cae seguro!', 'Me lo apunto', '¡Con fuentes!', '¡Magnífico!'], no: ['Sin rigor alguno', '¿Fuentes?', 'No entra en el temario'], out: 'Subrayando el tema 34' },
    { k: 'ninas', name: 'Las niñas', faces: ['cristina', 'carmen', 'andrea'], temas: ['💅', '☕'], c: '#c58bff', ok: ['¡¡TÍAAA!!', '¡Me MUERO!', '¡Cuéntalo TODO!', '¡Fuerte, fuerte!', '¡Al grupo YA!'], no: ['Tía, ¿qué?', 'No lo pillo', '¿Eso iba aquí?'], out: 'Van a dar un paseo' },
  ] },
]

// ---------- vídeos de PiñaTok: [emoji, título, color, color] ----------
export const VIDEOS = {
  claudia: [
    ['🐶', 'Perrito que ladra villancicos', '#ff8a5c', '#c2185b'], ['💃', 'El bailecito que nos tiene que salir', '#b84dff', '#3b1c9c'], ['🐱', 'Gato tira el belén por cuarta vez', '#3fc1a5', '#125a6b'],
    ['🦦', 'Dos nutrias cogidas de la mano', '#5bb8ff', '#1d4fa8'], ['🍝', 'Pasta en 1 minuto (es mentira)', '#ffb347', '#c0392b'], ['🎤', 'Karaoke de dos que NO saben', '#ff5fa2', '#5a1a8a'],
    ['🐹', 'Hámster y su miniburrito', '#ffd05a', '#d2691e'], ['👵', 'Abuela abre su regalo y…', '#9ad14b', '#2d7a4a'], ['🧀', 'Queso fundiéndose 40 segundos', '#ffcf3f', '#e0701a'], ['🐧', 'Pingüino llega tarde a todo', '#7fd3ff', '#27418f'],
  ],
  miguel: [
    ['🤖', 'Robot aspirador se rinde', '#7fb2ff', '#2b3f9c'], ['🐕', 'Perro con gafas da clase', '#ffb05c', '#a8472a'], ['🥐', 'El cruasán más crujiente del mundo', '#ffcf6b', '#b5651d'], ['🎲', '10.000 dominós… y estornuda', '#ff7a7a', '#7a1f5a'],
    ['🧻', 'Truco inútil número 84', '#8fe0c0', '#1f6f7a'], ['🐢', 'Tortuga adelanta a un patinete', '#8fd05a', '#2a6b3a'], ['🎸', 'Toca un villancico con una pala', '#c07aff', '#46209a'], ['🛒', 'Carrito del súper con turbo', '#ff8f4a', '#b3203a'],
    ['🦙', 'Llama escupe justo a tiempo', '#ffd98a', '#c26a3a'], ['🐈', 'Gato decide que no. Fin.', '#5fd0e0', '#254a8f'],
  ],
}
// ---------- píos: [tema 0/1, usuario, texto] ----------
export const PIOS = {
  mario: [
    [0, '@cabra_legionaria', 'La cabra de la Legión se cuela en un súper y pasa por caja'], [1, '@papi_en_apuros', 'Cambia su primer pañal con guantes de combate'], [0, '@macuto', 'Doblar la mochila en 12 segundos. Al tercero ya sobra una correa'],
    [1, '@operacion_bibe', 'Operación Biberón: despliegue a las 03:00, 04:00 y 05:00'], [0, '@desfiles_mini', 'Desfile completo hecho con muñequitos. Hay hasta cabra'], [1, '@carrito4x4', 'Carrito de bebé 4x4 en color camuflaje. Ya no lo encuentro'],
    [0, '@el_cuartel', '«¡Firmes!», y se cuadró hasta el del bar'], [1, '@chupete_perdido', 'Se busca chupete. Zona peinada. Sin supervivientes'], [0, '@la_garita', 'Hoy he madrugado. Como ayer. Y como siempre'],
  ],
  pablo: [
    [0, '@bug_feliz', 'Arreglo un fallo y salen siete. Los he llamado familia'], [1, '@nueve_alarmas', 'Nueve alarmas puestas y llegó tarde igual'], [0, '@en_mi_pc_va', '«En mi ordenador funciona». Hilo de 400 partes'],
    [1, '@cinco_min_mas', 'Posponer la alarma ya debería ser deporte olímpico'], [0, '@apaga_y_enciende', 'Apagar y encender: la tesis doctoral'], [0, '@impresora_mala', 'Psicólogo analiza tu impresora: te odia'],
    [1, '@son_las_cinco', 'Suena una alarma a las 5 en mitad del campo. ¿De quién será?'], [0, '@puntoycoma', 'Tres horas buscando el fallo. Era un punto y coma'], [1, '@siesta_pro', 'Siesta de 20 minutos. Era marzo. Es junio'],
  ],
  afpv: [
    [0, '@golazos_tristes', 'Golazo por la escuadra… en propia puerta'], [1, '@brasa_viva', 'Barbacoa para 6. Han comprado para 40'], [0, '@pachanga', 'Jueves, 21:00. Somos 4. Faltan 10. ¿Quién se apunta?'],
    [1, '@canita_aqui', 'Una y nos vamos. Son las seis de la mañana'], [0, '@el_porterazo', 'El portero se ha dejado los guantes. Y las ganas'], [1, '@tapeo_serio', 'Ranking de tortillas de gasolinera. Ojo a la 3'],
    [0, '@arbitro_no', 'Era penalti. Lo ha visto hasta mi abuela por la radio'], [1, '@la_ronda', 'Hoy pago yo. Es una foto de un unicornio'], [0, '@var_del_barrio', 'Fichaje bomba en el fútbol sala: viene con rodillera'],
  ],
  mabel: [
    [0, '@princesa_cita', 'Princesa pierde el zapato y pide cita previa'], [1, '@tiene_receta', '«¿Tiene receta?» Grandes éxitos, volumen 2'], [0, '@castillo_ya', 'Castillo de cuento hecho con cajas de zapatos. Lloro'],
    [1, '@jarabe_fresa', 'Jarabe sabor fresa: análisis serio (repite tres veces)'], [0, '@bibidi', 'Canciones de princesas, 10 horas seguidas. Voy por la 9'], [1, '@tiritas_monas', 'Tiritas con dibujitos. ¿Para niños? Ja'],
    [0, '@orejitas', 'Dos horas de cola por una foto con un ratón. Repetiría'], [1, '@termometro', 'El termómetro también está harto de ti'], [0, '@hada_madrina', 'Hada madrina busca calabaza con la ITV pasada'],
  ],
  michel: [
    [0, '@romanos_hoy', 'Los romanos también se quejaban del calor. Hilo'], [1, '@opo_ducha', 'Recita 71 temas en la ducha. Los vecinos ya aprueban'], [0, '@bigotes_epicos', 'Bigotes que cambiaron la historia'],
    [1, '@tema34', 'El tema 34 cae seguro (no cae)'], [0, '@carlos_v', 'Carlos V también lo dejaba todo para mañana'], [1, '@subrayador', 'Subrayador amarillo declarado patrimonio'],
    [0, '@quinientos', 'Hoy hace 500 años de algo. Abro hilo'], [1, '@el_tribunal', 'El tribunal ha sonreído. Sospechoso'], [0, '@pergamino', 'Encuentran un pergamino: era la lista de la compra'],
  ],
  ninas: [
    [1, '@plan_cena', 'Plan de cena: 214 mensajes, 0 fechas'], [0, '@unas_navidad', 'Uñas navideñas nivel catedral'], [1, '@cinco_minutos', 'Cafelito de 5 minutos. Han pasado 3 horas'],
    [0, '@outfit_total', 'El vestido ideal. Queda la talla que no es'], [1, '@salseo_real', 'Salseo con pruebas, capítulo 3'], [0, '@foto47', 'Foto número 47. En esta salimos bien TODAS'],
    [1, '@audio_largo', 'Audio importante: escuchar con palomitas'], [0, '@ya_salgo', '«Ya salgo». Está en la ducha'], [1, '@finde_ya', 'Escapada rural: ¿quién conduce? Silencio'],
  ],
}
// ---------- el grupo que te deja en visto ----------
export const GRUPO = [
  [0, '@pina_con_gafas', 'Una piña con gafas de sol. No hay más. Es perfecto'], [1, '@grupo_vivo', 'Estudio: a cada grupo lo mantiene vivo UNA persona'], [1, '@doble_check', 'Dejar en visto ya cuenta como deporte de equipo'],
  [0, '@pina_en_pizza', 'Piña en la pizza: 14 personas, 14 opiniones, 0 respuestas'], [1, '@un_jaja', 'Un simple «jaja» puede salvar un grupo'], [1, '@la_encuesta', 'Encuesta en el grupo: 14 personas, 1 voto. El de quien la puso'],
  [0, '@pina_colada', 'Cómo abrir una piña en 10 segundos (dura 4 minutos)'], [1, '@cena_ya', 'Cena de grupo con fecha confirmada: primavera de 2031'], [1, '@en_linea', '«En línea». Todos. Y aquí no habla nadie'], [0, '@pina_bailona', 'Una piña baila mejor que yo. Pasadlo'],
]
export const JAJAS = ['jaja', 'JAJAJA', '😂😂😂', '¡Buenísimo!', 'Me meo', '👏👏', 'Ya lo había visto']
export const CONTESTAN = {
  antonio: 'Estaba apagando algo', pablo: 'Perdón, dormía', michel: '¡Histórico!', mario: '¡Presente!', alvarito: '¡Ole ahí!', esther: 'Iba en modo avión', claudia: '¡Te lo iba a mandar yo!', mabel: '¡Ay, qué risa!',
  cristina: 'Estaba en un parto', andrea: 'Me he despertado', carmen: '¡Qué arte!', camille: 'Mdr 😂', paula: 'So funny!',
}
export const EXCUSAS = ['Luego lo veo', 'Te leí y se me pasó', 'Lo tengo silenciado', '✓✓ visto a las 14:02', 'Contesté con la mente', 'No tenía cobertura', 'Pensé que ya había contestado', 'Que conteste otro']
export const PUBLI = [
  ['🎰', '¡ENHORABUENA!', 'Eres el visitante 1.000.000'], ['🔗', 'REENVÍA A 15', 'o se te cae el pelo'], ['💸', 'HAZTE RICO', 'durmiendo (curso: 999 €)'], ['🍪', 'ACEPTA', 'las 847 cookies'],
  ['🛋️', 'COMPRA 1', 'y paga 4. ¡Solo hoy!'], ['🐔', 'TU PRIMO', 'te invita a su granja'], ['🧴', 'EL TRUCO', 'que odian los fontaneros'], ['😴', '3 HORAS', 'Cómo madrugar (parte 1)'],
]
// Lo que cuela El Bajón en la fase final
export const PEREZA = ['¿Y si lo dejamos por hoy?', 'Total, es un numerito…', 'Mañana mandas dos y ya', 'Qué pereza, ¿no?', 'El móvil está taaan lejos…', 'Si nadie se va a enterar…', 'Cierra los ojitos…']
export const BAJON = { hola: 'Hola… soy El Bajón… vengo a apagar eso…', dolor: ['¡Ay, dopamina!', '¡Me estoy… animando!', '¡Qué risa, no!', '¡Eso hace gracia!', '¡Puaj, alegría!'], negro: '¿Y si apago la luz…?', ko: '¡¡Me ha dado… la RISA!!' }
export const TODOS = ['antonio', 'pablo', 'michel', 'mario', 'alvarito', 'esther', 'mabel', 'cristina', 'andrea', 'carmen', 'camille', 'paula']
