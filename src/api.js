import { diaJuego } from './util'

export const URL = import.meta.env.VITE_SUPABASE_URL || 'https://rjjfeqijmxgwfekjopkp.supabase.co'
export const KEY = import.meta.env.VITE_SUPABASE_KEY || 'sb_publishable_LiJDAZtJzT8yQD9_pRKbcg_xzkLErjM'
export const VAPID_PUBLIC = import.meta.env.VITE_VAPID_PUBLIC || 'BMeZZk2_K-Mkz2WaTfuJuR0gdAI6i6jDzX-OVo6Mr1enHqCBfss8S6B2P-ha_WIN0S_QSL8c_leW7c39Lwt09ww'

// La app solo llama a funciones de la base de datos, así que basta con fetch: la librería de Supabase pesaba casi la cuarta parte de lo que se descarga al abrir.
// Los errores que lanza la propia app llevan el código P0001. Con cualquier otro (o sin código: no hay red) se puede volver a intentar
const call = (fn, args) => pide(`/rest/v1/rpc/${fn}`, args)
const edge = (fn, args) => pide(`/functions/v1/${fn}`, args)
async function pide(ruta, args = {}) {
  let r, data
  try {
    r = await fetch(`${URL}${ruta}`, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(args) })
    const t = await r.text()
    data = t ? JSON.parse(t) : null
  } catch { throw new Error('Error de conexión') }
  if (!r.ok) throw Object.assign(new Error(data?.message || 'Error de conexión'), { code: data?.code })
  return data
}

// Lecturas agrupadas: lo que se pide casi a la vez (al abrir la app, unas diez cosas) viaja en una sola petición, get_varios.
// Si dos partes de la app piden lo mismo mientras está en camino, comparten la respuesta.
// Lo último que llegó se guarda: con leer(fn, edad) vale si tiene menos de esos ms, y visto(fn) lo da al momento, para pintar la pantalla mientras llega lo nuevo.
// Nada guardado sirve de un día de juego para otro, ni como reciente después de guardar algo.
const JUNTAR = 25 // ms que se espera por si alguien más pide algo
const espera = (ms) => new Promise((ok) => setTimeout(ok, ms))
const copia = (x) => (x == null ? x : JSON.parse(JSON.stringify(x)))
function lector(a) {
  let cola = null
  const vivas = new Map() // función → respuesta en camino
  const vistas = new Map() // función → { v, t, dia, tanda }: lo último que llegó
  let nJug = 0 // sube con cada jugada del casino
  let tanda = 0 // sube al guardar algo: lo que se pidió antes ya no cuenta como reciente
  const deHoy = (x) => !!x && x.dia === diaJuego(Date.now())
  // La hora del servidor que trae la respuesta avanza lo que haya pasado desde que llegó
  const saca = (x) => { const v = copia(x.v), h = Date.parse(v?.now); if (h) v.now = new Date(h + Date.now() - x.t).toISOString(); return v }
  const HOY = 'tp_hoy' // la pantalla «Hoy» también se guarda en el móvil, para que al abrir la app salga sin esperar
  const olvida = () => { tanda++; try { localStorage.removeItem(HOY) } catch { /* sin almacenamiento */ } }
  // Una jugada del casino no cambia ni la liga ni el muro: eso sigue valiendo y no se vuelve a pedir
  const FIJAS = ['get_today', 'get_board', 'get_live', 'get_trophy_stats', 'get_medal_stats', 'get_messages', 'get_reactions', 'get_marcas', 'get_noticias', 'get_quien', 'get_ajedrez']
  const olvidaCasino = () => { for (const m of [vivas, vistas]) for (const k of [...m.keys()]) if (!FIJAS.includes(k)) m.delete(k) }
  const apunta = (fn, v, de) => {
    const x = { v: copia(v), t: Date.now(), dia: diaJuego(Date.now()), tanda: de }
    vistas.set(fn, x)
    if (fn === 'get_today' && de === tanda) try { localStorage.setItem(HOY, JSON.stringify({ ...x, id: a.p_id })) } catch { /* sin almacenamiento */ }
  }
  const visto = (fn) => {
    let x = vistas.get(fn)
    if (!x && fn === 'get_today') try { const y = JSON.parse(localStorage.getItem(HOY)); if (y?.id === a.p_id) x = y } catch { /* sin almacenamiento */ }
    return deHoy(x) ? saca(x) : null
  }
  // Si la base de datos va ahogada o se corta la conexión, otro intento al rato. Los errores que lanza la propia app (P0001) no se repiten.
  const pedir = async (fn, args) => {
    try { return await call(fn, args) } catch (e) {
      if (e.code === 'P0001') throw e
      await espera(800 + Math.random() * 1200)
      return call(fn, args)
    }
  }
  const mandar = () => {
    const c = cola; cola = null
    const fns = [...c.keys()]
    if (fns.length === 1) { const { ok, ko } = c.get(fns[0]); return pedir(fns[0], a).then(ok, ko) }
    pedir('get_varios', { ...a, p_que: fns }).then((r) => {
      for (const [fn, { ok, ko }] of c) { const x = r?.[fn]; if (x && 'ok' in x) ok(x.ok); else ko(new Error(x?.error || 'Error de conexión')) }
    }, (e) => { for (const { ko } of c.values()) ko(e) })
  }
  const leer = (fn, edad = 0) => {
    const r = edad && vistas.get(fn)
    if (r?.tanda === tanda && Date.now() - r.t < edad && deHoy(r)) return Promise.resolve(saca(r))
    const ya = cola?.get(fn)?.p || vivas.get(fn)
    if (ya) return ya.then(copia) // cada uno con su copia
    if (!cola) { cola = new Map(); setTimeout(mandar, JUNTAR) }
    const q = {}
    const p = (q.p = new Promise((ok, ko) => { q.ok = ok; q.ko = ko }))
    cola.set(fn, q)
    vivas.set(fn, p)
    const de = tanda, nj = nJug
    p.then((v) => { if (nj === nJug || FIJAS.includes(fn)) apunta(fn, v, de) }, () => {})
    const fin = () => { if (vivas.get(fn) === p) vivas.delete(fn) }
    p.then(fin, fin)
    return p
  }
  // Al guardar algo, lo que estuviera en camino ya puede ser viejo: quien lea después pide datos nuevos
  const guardar = async (fn, args) => { vivas.clear(); olvida(); try { return await call(fn, args) } finally { vivas.clear(); olvida() } }
  const jugar = async (fn, args) => { nJug++; olvidaCasino(); try { return await call(fn, args) } finally { nJug++; olvidaCasino() } }
  return { leer, guardar, jugar, visto, olvida }
}

const SESSION_KEY = 'tp_session'
export function loadSession() {
  try { return JSON.parse(localStorage.getItem(SESSION_KEY)) } catch { return null }
}
export function saveSession(s) {
  if (s) localStorage.setItem(SESSION_KEY, JSON.stringify(s))
  else localStorage.removeItem(SESSION_KEY)
}

export const api = {
  listPlayers: () => call('list_players'),
  login: (name, pin) => call('login', { p_name: name, p_pin: pin }),
  secretLogin: (code) => call('secret_login', { p_code: code }),
}

// llamadas autenticadas: añaden id + pin
export function authed(s) {
  const a = { p_id: s.id, p_pin: s.pin }
  const { leer, guardar, jugar, visto, olvida } = lector(a)
  return {
    visto, olvida,
    today: (edad) => leer('get_today', edad),
    teaser: () => leer('get_teaser'),
    start: (kind, slot = 1) => guardar('start_attempt', { ...a, p_kind: kind, p_slot: slot }),
    finish: (attempt, score) => guardar('finish_attempt', { ...a, p_attempt: attempt, p_score: Math.round(score) }),
    answer: (option, qn = 0) => guardar('answer_question', { ...a, p_option: option, p_qn: qn }),
    triviaOpen: () => guardar('trivia_abrir', a), // con reloj: el servidor da las preguntas y empieza a contar
    board: (edad) => leer('get_board', edad),
    live: () => leer('get_live'),
    messages: (edad) => leer('get_messages', edad),
    reactions: () => leer('get_reactions'),
    react: (message, emoji) => guardar('react_message', { ...a, p_message: message, p_emoji: emoji }),
    pollVotes: () => call('get_poll_votes', a),
    votePoll: (message, opt) => guardar('vote_poll', { ...a, p_message: message, p_opt: opt }),
    medalStats: () => leer('get_medal_stats'),
    trophyStats: (edad) => leer('get_trophy_stats', edad),
    wearTrophy: (id) => guardar('wear_trophy', { ...a, p_trophy: id }),
    frase: () => leer('get_frase'),
    saveFrase: (text) => guardar('save_frase', { ...a, p_text: text }),
    voteFrase: (answers) => guardar('vote_frase', { ...a, p_answers: answers }),
    casino: (edad) => leer('get_casino', edad),
    noticias: (edad) => leer('get_noticias', edad),
    bet: (day, kind, target, rival, stake, odds) => guardar('place_bet', { ...a, p_day: day, p_kind: kind, p_target: target, p_rival: rival, p_stake: stake, p_odds: odds }),
    unbet: (bet) => guardar('cancel_bet', { ...a, p_bet: bet }),
    buy: (item, target = null) => guardar('buy_item', { ...a, p_item: item, p_target: target }),
    wear: (kind, item) => guardar('wear_item', { ...a, p_kind: kind, p_item: item }),
    saveLook: (look) => guardar('save_look', { ...a, p_look: look }),
    spin: (bets) => jugar('spin_ruleta', { ...a, p_bets: bets }),
    reto: (game, to, stake, move) => guardar('send_reto', { ...a, p_game: game, p_to: to, p_stake: stake, p_move: move }),
    playReto: (reto, move) => guardar('play_reto', { ...a, p_reto: reto, p_move: move }),
    traga: (stake) => jugar('play_tragaperras', { ...a, p_stake: stake }),
    doble: (color) => jugar('play_doble', { ...a, p_color: color }),
    rasca: () => jugar('play_rasca', a),
    dorado: () => jugar('play_dorado', a),
    quien: (edad) => leer('get_quien', edad),
    playQuien: (day, vote, bet = null, stake = 0) => guardar('play_quien', { ...a, p_day: day, p_vote: vote, p_bet: bet, p_stake: stake }),
    salon: () => leer('get_salon'),
    salonStart: (day, slot) => guardar('start_salon', { ...a, p_day: day, p_slot: slot }),
    salonFinish: (play, score) => guardar('finish_salon', { ...a, p_play: play, p_score: Math.round(score) }),
    marcas: () => leer('get_marcas'),
    poker: (table) => call('get_poker', { ...a, p_table: table }),
    pokerSit: (table, amount) => jugar('poker_sit', { ...a, p_table: table, p_amount: amount }),
    pokerAct: (hand, act, to = null) => jugar('poker_act', { ...a, p_hand: hand, p_act: act, p_to: to }),
    pokerLeave: () => jugar('poker_leave', a),
    pokerSay: (say) => jugar('poker_say', { ...a, p_say: say }),
    pokerCall: () => guardar('poker_call', a),
    pokerVota: (si) => jugar('poker_vota', { ...a, p_si: si }),
    inocente: () => guardar('casino_inocente', a), // las 99 piñitas del 28: lo que cae (0 si ya se cobraron)
    estreno: (juego) => guardar('casino_estreno', { ...a, p_juego: juego }), // regalo de la primera vez: lo que cae (0 si ya se dio)
    elfos: (que, mano = null, n = null) => jugar('elfos', { ...a, p_que: que, p_mano: mano, p_n: n }),
    pokerEnsena: (hand) => jugar('poker_ensena', { ...a, p_hand: hand }),
    pokerTira: (seat, what) => jugar('poker_tira', { ...a, p_seat: seat, p_what: what }),
    pokerMarca: () => call('get_poker_marca', a),
    pinball: () => call('get_pinball', a),
    pinballEmpieza: (stake) => jugar('pinball_empieza', { ...a, p_stake: stake }),
    pinballAcaba: (play, puntos) => jugar('pinball_acaba', { ...a, p_play: play, p_puntos: Math.round(puntos) }),
    blackjack: (v = null) => call('get_blackjack', { ...a, p_v: v }),
    blackjackVip: (v) => call('get_blackjack_vip', { ...a, p_v: v }), // la mesa VIP; se juega y se habla con las mismas de la normal
    blackjackVipBet: (amount) => jugar('blackjack_vip_bet', { ...a, p_amount: amount }),
    blackjackBet: (amount) => jugar('blackjack_bet', { ...a, p_amount: amount }),
    blackjackPlay: (ronda, n, act) => jugar('blackjack_play', { ...a, p_ronda: ronda, p_n: n, p_act: act }),
    blackjackSay: (say) => jugar('blackjack_say', { ...a, p_say: say }),
    blackjackCall: () => guardar('blackjack_call', a),
    carreras: () => leer('get_carreras'), futbol: () => leer('get_futbol'),
    futbolApostar: (slot, kind, x, y, stake) => guardar('futbol_apostar', { ...a, p_slot: slot, p_kind: kind, p_a: x, p_b: y, p_stake: stake }),
    granPremio: () => leer('get_gran_premio'), granPremioDia: (dia) => call('get_gran_premio_dia', { ...a, p_dia: dia }), pistaPoner: (n) => guardar('gp_poner', { ...a, p_n: n }),
    gpApostar: (slot, kind, x, y, stake) => guardar('gp_apostar', { ...a, p_slot: slot, p_kind: kind, p_a: x, p_b: y, p_stake: stake }),
    carrerasApostar: (slot, kind, x, y, stake) => guardar('carreras_apostar', { ...a, p_slot: slot, p_kind: kind, p_a: x, p_b: y, p_stake: stake }),
    bingo: (con = null) => call('get_bingo', { ...a, p_con: con }),
    bingoPulso: (game) => call('bingo_pulso', { ...a, p_game: game }),
    bingoCantar: (game, que, at) => call('bingo_cantar', { ...a, p_game: game, p_que: que, p_at: at }),
    bingoAbrir: (secs) => guardar('bingo_abrir', { ...a, p_secs: secs }),
    bingoCarton: (game) => guardar('bingo_carton', { ...a, p_game: game }),
    bingoEmpezar: (game) => guardar('bingo_empezar', { ...a, p_game: game }),
    bingoAnular: (game) => guardar('bingo_anular', { ...a, p_game: game }),
    bingoAvisar: (game) => guardar('bingo_avisar', { ...a, p_game: game }),
    dropReto: (reto) => guardar('drop_reto', { ...a, p_reto: reto }),
    post: (body) => guardar('post_message', { ...a, p_body: body }),
    setProfile: (emoji, newPin = null) => guardar('set_profile', { ...a, p_emoji: emoji, p_new_pin: newPin }),
    savePush: (sub) => guardar('save_push_sub', { ...a, p_sub: sub }),
    impostor: (game = null, v = null) => call('get_impostor', { ...a, p_game: game, p_v: v }),
    impostorAbrir: (escrito) => guardar('impostor_abrir', { ...a, p_escrito: escrito }),
    impostorEntrar: (game) => guardar('impostor_entrar', { ...a, p_game: game }),
    impostorSalir: (game, quien = null) => guardar('impostor_salir', { ...a, p_game: game, p_quien: quien }),
    impostorPista: (game, texto) => guardar('impostor_pista', { ...a, p_game: game, p_texto: texto }),
    impostorVoto: (game, quien) => guardar('impostor_voto', { ...a, p_game: game, p_a: quien }),
    impostorAdivina: (game, texto) => guardar('impostor_adivina', { ...a, p_game: game, p_texto: texto }),
    impostorParar: (game) => guardar('impostor_parar', { ...a, p_game: game }),
    impostorMando: (game, que, v, arg = null) => guardar('impostor_mando', { ...a, p_game: game, p_que: que, p_v: v, p_arg: arg }),
    lobo: (game = null, v = null) => call('get_lobo', { ...a, p_game: game, p_v: v, p_ver: 2 }),
    loboAbrir: () => guardar('lobo_abrir', a),
    loboEntrar: (game) => guardar('lobo_entrar', { ...a, p_game: game }),
    loboSalir: (game, quien = null) => guardar('lobo_salir', { ...a, p_game: game, p_quien: quien }),
    loboElige: (game, ronda, quien) => guardar('lobo_elige', { ...a, p_game: game, p_ronda: ronda, p_a: quien }),
    loboBruja: (game, ronda, salva, mata) => guardar('lobo_bruja', { ...a, p_game: game, p_ronda: ronda, p_salva: salva, p_mata: mata }),
    loboFlecha: (game, x, y) => guardar('lobo_flecha', { ...a, p_game: game, p_a: x, p_b: y }),
    loboDispara: (game, quien) => guardar('lobo_dispara', { ...a, p_game: game, p_a: quien }),
    loboVoto: (game, ronda, quien) => guardar('lobo_voto', { ...a, p_game: game, p_ronda: ronda, p_a: quien }),
    loboMando: (game, que, v, arg = null) => guardar('lobo_mando', { ...a, p_game: game, p_que: que, p_v: v, p_arg: arg }),
    ajedrez: (edad) => leer('get_ajedrez', edad),
    ajedrezVer: (game, v = null) => call('ajedrez_ver', { ...a, p_game: game, p_v: v }),
    ajedrezRetar: (to, stake, ritmo, modo) => guardar('ajedrez_retar', { ...a, p_to: to, p_stake: stake, p_ritmo: ritmo, p_modo: modo }),
    ajedrezMaquina: (nivel, ritmo, modo, color) => guardar('ajedrez_maquina', { ...a, p_nivel: nivel, p_ritmo: ritmo, p_modo: modo, p_color: color }),
    ajedrezAceptar: (game) => guardar('ajedrez_aceptar', { ...a, p_game: game }),
    ajedrezQuitar: (game) => guardar('ajedrez_quitar', { ...a, p_game: game }),
    ajedrezMover: (game, n, mov) => guardar('ajedrez_mover', { ...a, p_game: game, p_n: n, p_mov: mov }),
    ajedrezTablas: (game, si) => guardar('ajedrez_tablas', { ...a, p_game: game, p_si: si }),
    ajedrezRendirse: (game) => guardar('ajedrez_rendirse', { ...a, p_game: game }),
    dosmil: () => call('get_dosmil', a),
    dosmilGuarda: (game, score, tile) => guardar('save_dosmil', { ...a, p_game: game, p_score: score, p_tile: tile }),
    pinatazo: () => call('get_pinatazo', a),
    pinatazoGuarda: (game, mapa, dif, ola, regalos) => jugar('save_pinatazo', { ...a, p_game: game, p_mapa: mapa, p_dif: dif, p_ola: ola, p_regalos: regalos }),
    pinapoly: () => call('get_pinapoly', a),
    pinapolyTextos: () => call('get_pinapoly_textos', a),
    pinapolyMesa: (mesa, v) => call('get_pinapoly_mesa', { ...a, p_mesa: mesa, p_v: v }),
    pinapolyAbre: (op) => call('pinapoly_abrir', { ...a, p_op: op }),
    pinapolyEntra: (mesa) => call('pinapoly_entrar', { ...a, p_mesa: mesa }),
    pinapolySale: (mesa) => call('pinapoly_salir', { ...a, p_mesa: mesa }),
    pinapolyJuega: (mesa, x) => edge('pinapoly', { id: s.id, pin: s.pin, mesa, a: x }), // cada jugada la resuelve el servidor con las mismas reglas
    robo: (edad) => leer('get_robo', edad), // lo que me ha robado el malo y lo que lleva entre todos
    comodin: (edad) => leer('get_comodin', edad),
    comodinEmpezar: (day, slot, precio) => guardar('comodin_empezar', { ...a, p_day: day, p_slot: slot, p_precio: precio }),
    comodinAcabar: (play, score) => guardar('comodin_acabar', { ...a, p_play: play, p_score: Math.round(score) }),
    premios: (edad) => leer('get_premios', edad), // para la tarjeta de «Hoy»: si está abierto y cuántas llevo
    premiosVer: () => call('premios_ver', a),
    premiosGuardar: (q, r) => guardar('premios_guardar', { ...a, p_q: q, p_r: r }),
    premiosEntregar: () => guardar('premios_entregar', a),
    sudoku: () => call('get_sudoku', a),
    sudokuEmpezar: (day) => guardar('sudoku_empezar', { ...a, p_day: day }),
    sudokuAcabar: (day, grid) => guardar('sudoku_acabar', { ...a, p_day: day, p_grid: grid }),
    zonas: () => call('get_zonas', a),
    zonasFechas: (plan) => guardar('zonas_fechas', { ...a, p_plan: plan }),
    guerra: (v = null) => call('get_quintowar', { ...a, p_v: v }),
    guerraOrden: (turno, ficha, orden) => call('qw_orden', { ...a, p_turno: turno, p_ficha: ficha, p_orden: orden }),
    guerraRecurso: (turno, ap) => call('qw_recurso', { ...a, p_turno: turno, p_ap: ap }),
    zonasAbrir: (si) => guardar('zonas_abrir', { ...a, p_si: si }),
    impostorPalabras: () => call('get_impostor_palabras', a),
    impostorPalabra: (word, cat) => guardar('impostor_palabra', { ...a, p_word: word, p_cat: cat }),
    impostorQuitar: (word) => guardar('impostor_quitar', { ...a, p_word: word }),
    adminOverview: () => call('admin_overview', a),
    adminPremios: () => call('admin_premios', a),
    adminCopias: () => call('admin_copias', a),
    adminSaveDay: (day) => guardar('admin_save_day', { ...a, p_day: day }),
    adminAddPlayer: (name, pin) => guardar('admin_add_player', { ...a, p_name: name, p_new_pin: pin }),
    adminSetPin: (player, pin) => guardar('admin_set_pin', { ...a, p_player: player, p_new_pin: pin }),
    adminBonus: (player, points, reason) => guardar('admin_add_bonus', { ...a, p_player: player, p_points: points, p_reason: reason }),
    adminVoid: (attempt) => guardar('admin_void_attempt', { ...a, p_attempt: attempt }),
    adminReveal: (day) => guardar('admin_reveal_now', { ...a, p_day: day }),
  }
}
