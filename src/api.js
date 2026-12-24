import { createClient } from '@supabase/supabase-js'

const URL = import.meta.env.VITE_SUPABASE_URL || 'https://rjjfeqijmxgwfekjopkp.supabase.co'
const KEY = import.meta.env.VITE_SUPABASE_KEY || 'sb_publishable_LiJDAZtJzT8yQD9_pRKbcg_xzkLErjM'
export const VAPID_PUBLIC = import.meta.env.VITE_VAPID_PUBLIC || 'BMeZZk2_K-Mkz2WaTfuJuR0gdAI6i6jDzX-OVo6Mr1enHqCBfss8S6B2P-ha_WIN0S_QSL8c_leW7c39Lwt09ww'

const sb = createClient(URL, KEY, { auth: { persistSession: false } })

async function call(fn, args = {}) {
  const { data, error } = await sb.rpc(fn, args)
  if (error) throw new Error(error.message || 'Error de conexión')
  return data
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
  return {
    today: () => call('get_today', a),
    teaser: () => call('get_teaser', a),
    start: (kind, slot = 1) => call('start_attempt', { ...a, p_kind: kind, p_slot: slot }),
    finish: (attempt, score) => call('finish_attempt', { ...a, p_attempt: attempt, p_score: Math.round(score) }),
    answer: (option, qn = 0) => call('answer_question', { ...a, p_option: option, p_qn: qn }),
    board: () => call('get_board', a),
    live: () => call('get_live', a),
    messages: () => call('get_messages', a),
    reactions: () => call('get_reactions', a),
    react: (message, emoji) => call('react_message', { ...a, p_message: message, p_emoji: emoji }),
    medalStats: () => call('get_medal_stats', a),
    trophyStats: () => call('get_trophy_stats', a),
    wearTrophy: (id) => call('wear_trophy', { ...a, p_trophy: id }),
    mission: () => call('get_mission', a),
    missionVote: (suspect) => call('vote_mission', { ...a, p_suspect: suspect }),
    missionDone: (message) => call('finish_mission', { ...a, p_message: message }),
    missionSwap: () => call('swap_mission', a),
    frase: () => call('get_frase', a),
    saveFrase: (text) => call('save_frase', { ...a, p_text: text }),
    voteFrase: (answers) => call('vote_frase', { ...a, p_answers: answers }),
    casino: () => call('get_casino', a),
    bet: (day, kind, target, rival, stake, odds) => call('place_bet', { ...a, p_day: day, p_kind: kind, p_target: target, p_rival: rival, p_stake: stake, p_odds: odds }),
    unbet: (bet) => call('cancel_bet', { ...a, p_bet: bet }),
    buy: (item, target = null) => call('buy_item', { ...a, p_item: item, p_target: target }),
    wear: (kind, item) => call('wear_item', { ...a, p_kind: kind, p_item: item }),
    saveLook: (look) => call('save_look', { ...a, p_look: look }),
    spin: (bets) => call('spin_ruleta', { ...a, p_bets: bets }),
    reto: (game, to, stake, move) => call('send_reto', { ...a, p_game: game, p_to: to, p_stake: stake, p_move: move }),
    playReto: (reto, move) => call('play_reto', { ...a, p_reto: reto, p_move: move }),
    traga: (stake) => call('play_tragaperras', { ...a, p_stake: stake }),
    rasca: () => call('play_rasca', a),
    dorado: () => call('play_dorado', a),
    quien: () => call('get_quien', a),
    playQuien: (day, vote, bet = null, stake = 0) => call('play_quien', { ...a, p_day: day, p_vote: vote, p_bet: bet, p_stake: stake }),
    salon: () => call('get_salon', a),
    salonStart: (day, slot) => call('start_salon', { ...a, p_day: day, p_slot: slot }),
    salonFinish: (play, score) => call('finish_salon', { ...a, p_play: play, p_score: Math.round(score) }),
    marcas: () => call('get_marcas', a),
    poker: (table) => call('get_poker', { ...a, p_table: table }),
    pokerSit: (table, amount) => call('poker_sit', { ...a, p_table: table, p_amount: amount }),
    pokerAct: (hand, act, to = null) => call('poker_act', { ...a, p_hand: hand, p_act: act, p_to: to }),
    pokerLeave: () => call('poker_leave', a),
    pokerSay: (say) => call('poker_say', { ...a, p_say: say }),
    pokerCall: () => call('poker_call', a),
    dropReto: (reto) => call('drop_reto', { ...a, p_reto: reto }),
    post: (body) => call('post_message', { ...a, p_body: body }),
    setProfile: (emoji, newPin = null) => call('set_profile', { ...a, p_emoji: emoji, p_new_pin: newPin }),
    savePush: (sub) => call('save_push_sub', { ...a, p_sub: sub }),
    adminOverview: () => call('admin_overview', a),
    adminSaveDay: (day) => call('admin_save_day', { ...a, p_day: day }),
    adminAddPlayer: (name, pin) => call('admin_add_player', { ...a, p_name: name, p_new_pin: pin }),
    adminSetPin: (player, pin) => call('admin_set_pin', { ...a, p_player: player, p_new_pin: pin }),
    adminBonus: (player, points, reason) => call('admin_add_bonus', { ...a, p_player: player, p_points: points, p_reason: reason }),
    adminVoid: (attempt) => call('admin_void_attempt', { ...a, p_attempt: attempt }),
    adminReveal: (day) => call('admin_reveal_now', { ...a, p_day: day }),
  }
}
