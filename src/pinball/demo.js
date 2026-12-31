import { AL_BOTE, AL_DIA, cobro } from './premios'

// Hace de servidor en los ensayos (/?pinball=1 y /?casino=1), con marcas inventadas. No guarda nada. El de verdad está en supabase/215_pinball.sql
export function pinballDemo({ ME, saldo, mover }) {
  let hoy = 0, bote = 64, mejor = 0, id = 0
  const partidas = new Map(), otras = [[9, 214300], [13, 158900], [6, 97450], [3, 61200]].map(([i, puntos]) => ({ id: i, puntos })), falla = (t) => { throw Object.assign(new Error(t), { code: 'P0001' }) }
  return {
    pinball: async () => ({ on: true, hoy, bote: Math.floor(bote), mejor, ayer: { id: 10, puntos: 341200, n: 86 }, rank: [...otras, ...(mejor ? [{ id: ME, puntos: mejor }] : [])].sort((a, b) => b.puntos - a.puntos) }),
    pinballEmpieza: async (stake) => { if (stake > saldo()) falla('No te llegan las piñitas'); if (hoy >= AL_DIA) falla('Por hoy ya está. Mañana, más.'); mover(-stake); hoy++; bote += stake * AL_BOTE; partidas.set(++id, stake); return { id } },
    pinballAcaba: async (k, puntos) => { const stake = partidas.get(k); if (!stake) falla('Esa partida no es tuya'); partidas.delete(k); mejor = Math.max(mejor, puntos); const paga = cobro(puntos, stake); mover(paga); return { paga, puntos } },
  }
}
