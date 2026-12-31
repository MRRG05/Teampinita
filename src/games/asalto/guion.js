// El guion del asalto: quién sale en cada zona y cuándo, los regalos entre zonas y todo lo que se dice.
// Una oleada sale cuando se cumple algo de «si»: f = Mario llega a esa fila · q = quedan q elfos o menos · t = pasan t segundos desde la anterior.
// saca: [tipo, [cómo entra, …], extras]. Entradas: sitio (ya está ahí) · puerta (0 y 1, las cercanas; 2 y 3, las del fondo) · cuerda · para (paracaídas) · caja (salta de una casilla a otra) · torre.
const T = { tranquilo: 1 }
export const OLEADAS = [
  [ // el almacén: les pilla de fiesta
    { saca: [['soldado', ['sitio', 6, 7], { yaw: 1.2 }], ['soldado', ['sitio', 10, 7], { yaw: -1.2 }], ['soldado', ['sitio', 8, 9], { yaw: 0.4 }], ['soldado', ['sitio', 4, 10], { yaw: 1 }], ['soldado', ['sitio', 12, 10], { yaw: -1 }]] },
    { si: { q: 1, t: 15, f: 8 }, dice: 'b_guardia', saca: [['soldado', ['puerta', 0]], ['soldado', ['puerta', 1], { tarda: 0.5 }], ['soldado', ['puerta', 0], { tarda: 1.1 }]] },
    { si: { q: 1, t: 16, f: 11 }, dice: 'p_petardos', saca: [['petardero', ['puerta', 1]], ['petardero', ['puerta', 0], { tarda: 1.6 }], ['veterano', ['puerta', 2]], ['soldado', ['puerta', 3], { tarda: 0.4 }]] },
    { si: { q: 1, t: 18, f: 14 }, saca: [['soldado', ['cuerda', 5, 13]], ['veterano', ['cuerda', 8, 14], { tarda: 0.35 }], ['soldado', ['cuerda', 11, 13], { tarda: 0.7 }], ['petardero', ['puerta', 3], { tarda: 2.4 }]] },
    { si: { q: 1, t: 18, f: 16 }, saca: [['veterano', ['puerta', 2]], ['veterano', ['puerta', 3], { tarda: 0.4 }], ['soldado', ['cuerda', 6, 18], { tarda: 0.9 }], ['soldado', ['cuerda', 10, 18], { tarda: 1.2 }], ['petardero', ['puerta', 2], { tarda: 3 }], ['petardero', ['puerta', 3], { tarda: 3.8 }]] },
    { si: { q: 0, t: 24 }, dice: 'b_carretilla', hace: 'carretilla', saca: [['soldado', ['puerta', 2], { tarda: 2.5 }], ['soldado', ['puerta', 3], { tarda: 3.2 }]] },
  ],
  [ // la cadena de montaje
    { saca: [['soldado', ['sitio', 6, 7], { yaw: 0.8 }], ['soldado', ['sitio', 10, 7], { yaw: -0.8 }], ['veterano', ['sitio', 8, 9], { yaw: 0 }]] },
    { si: { q: 1, t: 12, f: 4 }, hace: 'regalo', dice: 'b_regalo', dentro: ['soldado', 'petardero', 'soldado'] },
    { si: { q: 1, t: 16, f: 8 }, dice: 'p_escudo', saca: [['escudo', ['puerta', 0]], ['escudo', ['puerta', 1], { tarda: 0.8 }], ['soldado', ['puerta', 2], { tarda: 0.6 }], ['soldado', ['puerta', 3], { tarda: 1.2 }]] },
    { si: { q: 1, t: 19, f: 12 }, hace: 'apagon', dice: 'b_apagon', saca: [['petardero', ['puerta', 2], { tarda: 1.4 }], ['petardero', ['puerta', 3], { tarda: 2.6 }], ['veterano', ['cuerda', 6, 16], { tarda: 2 }], ['veterano', ['cuerda', 10, 16], { tarda: 2.4 }], ['petardero', ['puerta', 2], { tarda: 5 }], ['petardero', ['puerta', 3], { tarda: 6 }]] },
    { si: { q: 0, t: 21 }, hace: 'regalo2', dice: 'p_cohetes', dentro: ['soldado', 'cohetero', 'soldado'], saca: [['cohetero', ['cuerda', 8, 21], { tarda: 1.5 }]] },
    { si: { q: 0, t: 22 }, hace: 'sargento', dice: 'b_sargento', saca: [['soldado', ['puerta', 2], { tarda: 3 }], ['soldado', ['puerta', 3], { tarda: 3.6 }]] },
  ],
  [ // el patio, con las garitas
    { saca: [['soldado', ['sitio', 6, 7], { yaw: 1 }], ['soldado', ['sitio', 10, 7], { yaw: -1 }], ['veterano', ['sitio', 8, 10], { yaw: 0.2 }], ['tirador', ['torre', 0]]] },
    { si: { q: 2, t: 12, f: 5 }, dice: 'b_llueve', saca: [['soldado', ['para', 5, 9]], ['veterano', ['para', 8, 12], { tarda: 0.6 }], ['soldado', ['para', 11, 9], { tarda: 1.1 }], ['tirador', ['torre', 1]]] },
    { si: { q: 2, t: 17, f: 10 }, saca: [['cohetero', ['caja', 0, 16, 3, 16]], ['cohetero', ['caja', 16, 16, 13, 16], { tarda: 0.8 }], ['petardero', ['caja', 0, 13, 2, 13], { tarda: 2 }], ['escudo', ['caja', 16, 18, 13, 18], { tarda: 1.4 }]] },
    { si: { q: 1, t: 18, f: 12 }, saca: [['tirador', ['torre', 2]], ['tirador', ['torre', 3], { tarda: 0.6 }], ['soldado', ['para', 4, 16], { tarda: 0.5 }], ['escudo', ['para', 8, 18], { tarda: 1.5 }], ['soldado', ['para', 12, 16], { tarda: 1 }]] },
    { si: { q: 1, t: 20, f: 13 }, hace: 'muneco', dice: 'p_muneco', saca: [['petardero', ['caja', 0, 14, 2, 14], { tarda: 4 }], ['petardero', ['caja', 16, 14, 14, 14], { tarda: 5 }]] },
    { si: { q: 0, t: 26 }, hace: 'torreta', dice: 'b_todos' },
  ],
]
export const HORDA = [ // para la torreta: [segundo, tipo, columna de salida]
  [0, 'petardero', 5], [0.5, 'petardero', 11], [1.2, 'soldado', 7], [1.9, 'petardero', 8], [2.6, 'petardero', 3], [3, 'petardero', 13], [3.6, 'veterano', 9], [4.4, 'cohetero', 4], [4.9, 'petardero', 6], [5.4, 'petardero', 10], [6, 'cohetero', 12], [6.6, 'petardero', 8], [7.2, 'escudo', 7],
  [7.9, 'petardero', 5], [8.3, 'petardero', 11], [9, 'veterano', 6], [9.5, 'petardero', 9], [10.1, 'petardero', 3], [10.5, 'petardero', 13], [11.3, 'cohetero', 8], [11.9, 'petardero', 7], [12.3, 'petardero', 10], [13, 'petardero', 5], [13.3, 'petardero', 12], [13.8, 'petardero', 8],
]
void T

// ---------- los regalos de entre zonas: se elige uno de tres ----------
export const REGALOS = {
  cafe: ['CAFÉ DOBLE', '+1 corazón y te cura entero', '☕'], relleno: ['POLVORÓN RELLENO', 'La Estepeña pega un 50 % más', '🍪'], zapas: ['ZAPATILLAS DE REYES', 'Corres más y ruedas el doble', '👟'], cargador: ['CARGADOR FAMILIAR', 'El doble de polvorones por carga', '📦'],
  huerta: ['MANDARINAS DE LA HUERTA', '+3 y revientan más fuerte', '🍊'], voz: ['VOZ DE CAPITÁN', 'El grito se carga el doble de rápido', '📣'], ojo: ['OJO DE MADRE', 'En la cabeza, el doble de daño', '👁️'], armario: ['FONDO DE ARMARIO', 'Munición a tope de todo', '🎒'],
}

// ---------- lo que se dice ----------
// quién: m = Mario · b = becario (por megafonía) · p = Paula (por radio) · e = un elfo. Si hay varias frases, sale una al azar.
export const DICE = {
  m_dias: ['m', '¡Buenos días por la mañana!'], m_patada: ['m', '¡Toc, toc!', '¡Servicio de habitaciones!', '¡Que viene el capitán!'], m_mandarina: ['m', '¡Mandarina va!', '¡Ahí va el postre!'], m_recarga: ['m', '¡Cargo polvorones!'], m_doble: ['m', '¡Dos por uno!', '¡Qué pasa, prim!'], m_triple: ['m', '¡Tsuneo!', '¡Tres, y me llevo una!'], m_multi: ['m', '¡Tinotaki!', '¡Pastoreando elfos!'],
  m_cabeza: ['m', '¡En to el gorro!', '¡Qué dice mi pana!'], m_dano: ['m', '¡Ay! ¡Eso escuece!', '¡Mi espalda!'], m_poca: ['m', 'Huele a pila alcalina…', '¡Paula, que me dan!'], m_limpia: ['m', '¡Zona limpia!', '¡Aquí no queda ni el Tato!'], m_arma: ['m', '¡Esto sí que es un regalo!', '¡Ven con papá!'], m_rehen: ['m', '¡Venga, a casa!', '¡Libre, soldado!'], m_torreta: ['m', '¡Las uvas las pongo yo!'], m_churro: ['m', '¡Churrito!'], m_vacio: ['m', '¡Sin munición!'], m_cafe: ['m', '¡Arriba, capitán!'],
  b_jefe0: ['b', '¡Nadie me quita el festivo!', '¡Que lo he hecho yo solito!'], b_jefe1: ['b', '¡Eh, que era cartón del bueno!'], b_jefe2: ['b', '¡Pues hoy cobro doble!'], b_jefe3: ['b', '¡Que dan las doce! ¡Ahí va la gorda!'], b_plancha: ['b', '¡Oye! ¡Eso lo pago yo!', '¡La plancha no!'], b_altavoz: ['b', '¡Mi altavoz! ¡Que era prestado!'], b_rafaga: ['b', '¡Al suelo todo el mundo!', '¡Granizada!'], b_lluvia: ['b', '¡Paquete para usted!', '¡Envío urgente!'], b_cohetes: ['b', '¡Estos me los han dejado en la feria!', '¡Fuego! ¡Digo… felices fiestas!'], b_tropa: ['b', '¡A mí la guardia!', '¡Refuerzos! ¡Y un café!'], b_embiste: ['b', '¡Quita, que no tengo carné!', '¡No sé dónde está el freno!', '¡Aparta, que voy sin seguro!'], b_mareo: ['b', 'Uy… cuántas estrellas…', '¿Quién ha movido la pared?'], b_aparta: ['b', '¡No te arrimes, que rayas la pintura!'], b_rinde: ['b', '¡Me rindo! ¡Y encima en festivo!'],
  p_placas: ['p', '¡Rómpele las planchas y el altavoz!'], p_embiste: ['p', '¡Rueda a un lado y que se estampe!'], p_traca: ['p', '¡Los cohetes, Mario! ¡Dispara a los cohetes!'], p_uvas: ['p', '¡Las uvas! ¡Una por campanada!'], p_grita: ['p', '¡Ahora, Mario! ¡Grítale!'], m_jefe: ['m', '¿Eso es un tanque de cartón?'], m_jefeko: ['m', '¡Y feliz año, prim!'],
  b_hola: ['b', '¿Quién ha llamado al timbre?'], b_guardia: ['b', '¡Guardia! ¡Que viene a por los churros!'], b_carretilla: ['b', '¡Sacad la carretilla! ¿Que nadie tiene carné?'], b_regalo: ['b', '¡Abrid el regalo! ¡El otro! ¡Ese!'], b_apagon: ['b', '¿Quién ha enchufado la freidora?'], b_sargento: ['b', '¡Que salga el sargento! ¡Y con permiso!'], b_llueve: ['b', '¡Que lluevan elfos!'], b_todos: ['b', '¡A por él! ¡Todos! ¡Los de prácticas también!'], b_zona0: ['b', 'Bueno. Ese almacén era viejo.'], b_zona1: ['b', '¡La cadena no! ¡Que estaba en garantía!'], b_zona2: ['b', '¡Vale! ¡Pues salgo yo!'], b_queja: ['b', 'Que yo a las tres me voy, ¿eh?', 'Esto no venía en el contrato.', '¡Que hoy es festivo!'],
  p_petardos: ['p', '¡Cuidado, ese lleva petardos! ¡De lejos!'], p_escudo: ['p', 'A los del escudo, por el lado. O a petardazos.'], p_cohetes: ['p', '¡Mira arriba! ¡Llevan cohetes!'], p_muneco: ['p', 'Mario… ese muñeco se ha movido.'], p_cafe: ['p', '¡Levanta, que te he hecho café!'], p_torreta: ['p', '¡Ahí hay una torreta! ¡Súbete!'], p_rehen: ['p', '¡Hay rehenes! Acércate y los sueltas.'], p_empuja: ['p', 'Venga, que se enfrían los churros.'],
  e_susto: ['e', '¡El de los churros!'], e_ay: ['e', '¡Mi gorro!'], e_car: ['e', '¡Que no sé frenar!'], e_sar: ['e', '¡A formar todo el mundo!'], e_rinde: ['e', '¡Nos rendimos!'],
}
export const LIBRES = { antonio: 'Esto no venía en el manual del bombero.', pablo: 'Les he pasado un psicotécnico. Suspensos.', michel: '¡Esto va directo a mi libro!', alvarito: 'He pasado noches peores en la Feria.', miguel: '¡Les he puesto un cero a todos!', esther: 'La salida de emergencia, por favor.', claudia: '¡Lo tengo todo grabado!', mabel: '¡Toma, mano de santo!', cristina: '¡Respira, capitán, respira!', andrea: 'A dos los he dormido yo.', carmen: '¡Que hoy es festivo, hombre!', camille: '¡Por fin! ¡Vamos, vamos!' }
