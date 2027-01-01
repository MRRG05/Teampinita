import { AL_BOTE, cobro } from './premios'

// Hace de servidor en los ensayos (/?pinball=1 y /?casino=1), con marcas inventadas. No guarda nada. El de verdad está en supabase/215_pinball.sql
export function pinballDemo({ ME, saldo, mover }) {
  let hoy = 0, bote = 64, mejor = 0, marca = 88400, id = 0 // mejor, lo de hoy; marca, lo de siempre
  const partidas = new Map(), gente = (l) => l.map(([i, puntos]) => ({ id: i, puntos })), otras = gente([[9, 214300], [13, 158900], [6, 97450], [3, 61200]]), deSiempre = gente([[13, 1284600], [6, 902300], [4, 655100], [10, 341200], [9, 214300], [14, 187400], [3, 120700], [5, 41200]]), con = (l, puntos) => [...l, ...(puntos ? [{ id: ME, puntos }] : [])].sort((a, b) => b.puntos - a.puntos), falla = (t) => { throw Object.assign(new Error(t), { code: 'P0001' }) }
  return {
    pinball: async () => ({ on: true, hoy, bote: Math.floor(bote), mejor, ayer: { id: 10, puntos: 341200, n: 86 }, rank: con(otras, mejor), siempre: con(deSiempre, marca), marca }),
    pinballEmpieza: async (stake) => { if (stake > saldo()) falla('No te llegan las piñitas'); mover(-stake); hoy++; bote += stake * AL_BOTE; partidas.set(++id, stake); return { id } },
    pinballAcaba: async (k, puntos) => { const stake = partidas.get(k); if (!stake) falla('Esa partida no es tuya'); partidas.delete(k); mejor = Math.max(mejor, puntos); marca = Math.max(marca, puntos); const paga = cobro(puntos, stake); mover(paga); return { paga, puntos } },
  }
}
