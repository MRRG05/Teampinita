export const fmtDay = (d) => { const s = new Date(d + 'T12:00:00').toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }); return s[0].toUpperCase() + s.slice(1) }
export const fmtShort = (d) => new Date(d + 'T12:00:00').toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric' })
export const fmtTime = (ts) => new Date(ts).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Madrid' })
// hora del mensaje; si no es de hoy, con el día delante ("lun 22 · 00:42")
const madridDay = (d) => d.toLocaleDateString('sv-SE', { timeZone: 'Europe/Madrid' })
export const fmtMsgTime = (ts) => {
  const d = new Date(ts)
  return madridDay(d) === madridDay(new Date()) ? fmtTime(ts) : `${d.toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', timeZone: 'Europe/Madrid' })} · ${fmtTime(ts)}`
}
export function fmtLeft(ms) {
  if (ms <= 0) return '0:00'
  const s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60
  return h ? `${h}h ${String(m).padStart(2, '0')}m` : `${m}:${String(x).padStart(2, '0')}`
}
export const MEDALS = ['🥇', '🥈', '🥉', '🎖️', '🎖️']
// La identidad del malo de la liga se descubre el 2 de enero a las 00:00 (hora de Madrid)
export const maloOculto = () => Date.now() < Date.parse('2027-01-02T00:00:00+01:00')
