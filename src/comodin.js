// Comodín para rehacer un juego de un día cerrado. Las cuentas están en supabase/150_comodin.sql
export const MAXIMO = 32 // 30 del primer puesto + 2 por jugar
const GUARDA = 'tp_comodin_pendiente'
const espera = (ms) => new Promise((r) => setTimeout(r, ms))
const lee = () => { try { return JSON.parse(localStorage.getItem(GUARDA)) || [] } catch { return [] } }
const pon = (l) => { try { if (l.length) localStorage.setItem(GUARDA, JSON.stringify(l)); else localStorage.removeItem(GUARDA) } catch { /* sin almacenamiento */ } }

// Guarda la partida, con reintentos. Sin internet se queda en el móvil y se vuelve a mandar al abrir «Hoy», el Salón o el comodín.
export async function guarda(A, play, score) {
  for (const ms of [0, 1500, 4000]) {
    await espera(ms)
    try { return await A.comodinAcabar(play, score) } catch (e) { if (e.code === 'P0001') return { error: e.message } }
  }
  if (!A.ensayo) pon([...lee().filter((x) => x.play !== play), { play, score }])
  return null
}
export async function reenvia(A) {
  if (A.ensayo) return
  const quedan = []
  for (const x of lee()) try { await A.comodinAcabar(x.play, x.score) } catch (e) { if (e.code !== 'P0001') quedan.push(x) }
  if (lee().length) pon(quedan)
}
