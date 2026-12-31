// Blackjack: las cuentas que comparten la mesa y el ensayo, y el dibujo de la banca. Las cartas son las del póker (src/poker.js); reparte y paga el servidor (supabase/065_blackjack.sql).
export const MIN = 5, MAX = 100
export const VIP = { min: 50, max: 500, fichas: [50, 100, 200, 300, 500] } // la mesa VIP (supabase/170_blackjack_vip.sql)
export const vale = (c) => (c % 13 === 12 ? 11 : Math.min((c % 13) + 2, 10))
// Lo que suma una mano, con los ases a 11 mientras quepan (la misma cuenta que bj_suma en la base de datos)
export function suma(cards) {
  let s = cards.reduce((a, c) => a + vale(c), 0), ases = cards.filter((c) => c % 13 === 12).length
  while (s > 21 && ases--) s -= 10
  return s
}
// ¿Hay un as contando 11? Entonces la mano son dos números: 7 / 17
export const blanda = (cards) => cards.length > 0 && cards.reduce((a, c) => a + (c % 13 === 12 ? 1 : vale(c)), 0) < suma(cards)
export const decirSuma = (cards) => { const s = suma(cards); return blanda(cards) && s < 21 ? `${s - 10} / ${s}` : `${s}` }

export const GESTOS = ['😎', '🤣', '😱', '😭', '🙏', '🍍', '¡Otra!', 'Plántate ya', '¡A por la banca!', 'Venga, un diez', 'Qué robo', 'Hoy ceno gratis']

export const REGLAS = [
  ['🎯', 'Suma más que la banca sin pasarte de 21.', 'Las figuras valen 10 y el as, 1 u 11, lo que mejor te venga.'],
  ['👥', 'Jugáis todos a la vez y contra la banca.', 'No se compite entre vosotros: podéis ganar todos.'],
  ['🂡', 'Blackjack: as y un 10 de salida.', 'Paga 2 a 1: con 10 apostadas, ganas 20.'],
  ['✌️', 'Doblar', 'Pones otro tanto y te llevas una carta más, solo una.'],
  ['✂️', 'Separar', 'Si tus dos cartas valen lo mismo, haces dos manos poniendo otro tanto. A los ases les toca una carta a cada uno.'],
  ['🍍', 'La banca pide hasta 16 y se planta con 17.', 'Si empatas, recuperas lo tuyo.'],
]
export const TRUCOS = ['Si la banca enseña de 2 a 6, plántate con 13 o más: es ella la que puede pasarse.', 'Si enseña 7 o más, pide hasta llegar a 17.', 'Con 11, dobla. Ases y ochos, siempre separados.']

// La banca: una piña crupier. Va como imagen para que el modo oscuro forzado de algunos móviles no le cambie los colores
const uri = (s) => `data:image/svg+xml,${encodeURIComponent(s)}`
const OJOS = {
  normal: '<g fill="#2b1608"><ellipse cx="42" cy="68" rx="3.6" ry="4.6"/><ellipse cx="66" cy="68" rx="3.6" ry="4.6"/></g><g fill="#fff"><circle cx="43.4" cy="66" r="1.4"/><circle cx="67.4" cy="66" r="1.4"/></g><path d="M46 80q8 6 16 0" fill="none" stroke="#2b1608" stroke-width="3" stroke-linecap="round"/>',
  gana: '<path d="M36 69q6-7 12 0M60 69q6-7 12 0" fill="none" stroke="#2b1608" stroke-width="3.4" stroke-linecap="round"/><path d="M43 77h22q-2 12-11 12t-11-12Z" fill="#7a1224" stroke="#2b1608" stroke-width="2.4" stroke-linejoin="round"/><path d="M45 78.500h18v3h-18Z" fill="#fff"/>',
  pierde: '<path d="M36 63l11 5-11 5M72 63l-11 5 11 5" fill="none" stroke="#2b1608" stroke-width="3.400" stroke-linecap="round" stroke-linejoin="round"/><ellipse cx="54" cy="84" rx="6" ry="7" fill="#7a1224" stroke="#2b1608" stroke-width="2.4"/><path d="M80 58q7 9 0 13-7-4 0-13Z" fill="#8fd4ff" stroke="#2f7fd1" stroke-width="1.6"/>',
}
const memo = {}
export const crupier = (cara = 'normal') => (memo[cara] ||= uri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 108 130"><defs><linearGradient id="p" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe27a"/><stop offset=".55" stop-color="#ffc52e"/><stop offset="1" stop-color="#e2930f"/></linearGradient><linearGradient id="v" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#37b26a"/><stop offset="1" stop-color="#14713c"/></linearGradient></defs>
<path d="M54 40C40 34 32 22 34 8c8 4 13 9 15 15C47 13 50 5 54 0c4 5 7 13 5 23 2-6 7-11 15-15 2 14-6 26-20 32Z" fill="#2f9a4f" stroke="#17602c" stroke-width="2.6" stroke-linejoin="round"/>
<path d="M14 130c0-19 14-27 40-27s40 8 40 27Z" fill="#fff" stroke="#3a2418" stroke-width="2.600"/><path d="M16 130c1-15 9-22 21-25l12 25ZM92 130c-1-15-9-22-21-25l-12 25Z" fill="#8c0c24" stroke="#3a2418" stroke-width="2.4" stroke-linejoin="round"/>
<ellipse cx="54" cy="70" rx="33" ry="38" fill="url(#p)" stroke="#a96c00" stroke-width="2.8"/><g stroke="#d08a08" stroke-width="2" fill="none" opacity=".55"><path d="M24 54l46 50M40 36l44 48M22 74l28 32M84 54l-46 50M68 36 24 84M86 74l-28 32"/></g>
${OJOS[cara]}
<path d="M20 57c0-14 14-23 34-23s34 9 34 23c-9-5-21-7-34-7s-25 2-34 7Z" fill="url(#v)" fill-opacity=".9" stroke="#0c4a27" stroke-width="2.600" stroke-linejoin="round"/><path d="M27 48c7-6 16-9 26-9" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="3" stroke-linecap="round"/>
<path d="M54 113 38 104v18ZM54 113l16-9v18Z" fill="#1d1822" stroke="#000" stroke-width="1.6" stroke-linejoin="round"/><circle cx="54" cy="113" r="4.4" fill="#ffd45a" stroke="#1d1822" stroke-width="1.6"/></svg>`))
