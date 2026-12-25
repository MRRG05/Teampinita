import { useCallback, useEffect, useState } from 'react'
import { bicho } from './bichos'
import { faceKey } from './caras'
import { rawCtx, isMuted } from './games/sfx'

// La mascota del grupo: una para todos (supabase/055_mascota.sql). Si no ha llegado, o el servidor aún no la conoce, es null y no sale nada.
const CADA = 4 * 60000 // con la app abierta no se pregunta más a menudo
export function useMascota(A, tab) {
  const [d, setD] = useState(null)
  const [t] = useState({ at: 0 })
  const put = useCallback((x) => { t.at = Date.now(); setD(x?.on ? { ...x, offset: new Date(x.now) - Date.now() } : null) }, [])
  const load = useCallback(() => (A ? A.mascota().then(put).catch(() => {}) : Promise.resolve()), [A])
  useEffect(() => { t.at = 0; setD(null) }, [A])
  useEffect(() => {
    const go = () => { if (document.visibilityState === 'visible' && Date.now() - t.at > CADA) { t.at = Date.now(); load() } }
    go()
    const i = setInterval(go, 30000)
    document.addEventListener('visibilitychange', go)
    return () => { clearInterval(i); document.removeEventListener('visibilitychange', go) }
  }, [load, tab])
  return [d, put, load]
}

export const corto = (n) => (n || '').split(' ')[0]
export const pon = (t, q, d) => t.replaceAll('{q}', corto(q)).replaceAll('{n}', d.nombre)
export const propio = (d, name) => { const P = bicho(d.bicho).PROPIO; return P[faceKey(name)] || P.otro }

// Cómo está: manda lo más urgente
export function animo(d) {
  if (d.duerme) return 'dormida'
  if (d.lio) return 'liandola'
  if (d.turbo) return 'turbo'
  const peor = ['comida', 'limpia', 'cuarto', 'marcha'].reduce((a, k) => (d[k] < d[a] ? k : a), 'comida')
  if (d.cafre >= 80) return 'cabreo'
  if (d[peor] < 25) return { comida: 'hambre', limpia: 'cabreo', cuarto: 'chula', marcha: 'aburrida' }[peor]
  return d.comida + d.limpia + d.cuarto + d.marcha > 280 && d.cafre < 60 ? 'feliz' : 'chula'
}
export const sucia = (d) => d.limpia < 30
const al = (a) => a[Math.floor(Math.random() * a.length)]
// Una frase para quien la mira: a veces habla de cómo está y a veces de lo que le parece esa persona
export function frase(d, me) {
  const B = bicho(d.bicho), a = animo(d), yo = d.gente.find((g) => g.id === me.id)
  if (['dormida', 'liandola', 'turbo', 'cabreo', 'hambre', 'aburrida'].includes(a) && !(a === 'cabreo' && sucia(d))) return al(B.DICE[a])
  if (sucia(d) && Math.random() < 0.6) return al(B.DICE.sucia)
  if (d.cuarto < 25 && Math.random() < 0.6) return al(B.DICE.cuarto)
  if (yo && Math.random() < 0.55) return pon(al(B.SALUDO[esFavorita(d, me.id) ? 4 : nivel(B, yo.carino)]), me.name, d)
  return al(B.DICE[a])
}
export const nivel = (B, c) => B.NIVEL.reduce((a, [min], i) => (c >= min ? i : a), 0)
export const favorita = (d) => (d.gente[0]?.carino >= 6 ? d.gente[0] : null)
export const esFavorita = (d, id) => favorita(d)?.id === id
export const trato = (d, g) => { const B = bicho(d.bicho); return esFavorita(d, g.id) ? B.FAVORITA : B.NIVEL[nivel(B, g.carino)][1] }

// Lo que ha pasado, contado (para el resultado y para el diario)
export function cuenta(d, x) {
  const B = bicho(d.bicho), [k, a, b] = x.what.split(':'), mal = x.v > 2
  if (k === 'lio') return `La ha liado: le ha quitado ${propio(d, x.who).robo} a ${corto(x.who)}${LIO[a] ? ` ${LIO[a]}` : ''}.`
  if (k === 'propia') return pon(propio(d, x.who).r[mal ? 1 : 0], x.who, d)
  if (k === 'pasear') return pon(B.PASEO[+b || 0][a === 'suelta' ? 3 : mal ? 2 : 1], x.who, d)
  return pon((B.PASA[k === 'comer' ? x.what : k] || ['{q} ha estado con ella.'])[x.v] || '{q} ha estado con ella.', x.who, d)
}
export const LIO = { logo: 'y se está comiendo el logo', menu: 'y ha mordido los botones de abajo', torcida: 'y ha embestido la cabecera', huellas: 'y lo ha dejado todo pisoteado', nombre: 'y le ha cambiado el nombre a la app' }

// La ropa se gana entre todos, por ratos con ella. Cada día se pone lo que le da la gana, pero lo último que estrena lo lleva seguro.
export const ROPA = [['panuelo', 15, 'el pañuelo'], ['aro', 40, 'el aro en la nariz'], ['gafas', 75, 'las gafas de sol'], ['cresta', 120, 'la cresta'], ['chupa', 180, 'la chupa de cuero']]
export function ropa(d) {
  const tiene = ROPA.filter(([, n]) => d.total >= n), dia = new Date(Date.now() + d.offset).getDate()
  return tiene.filter((_, i) => i === tiene.length - 1 || (dia * 7 + i * 5) % 4 !== 0).map(([k]) => k)
}

// El balido: una nota con temblor. mas: más largo y más agudo
export function balido(tono = 430, mas = 1) {
  const ac = !isMuted() && rawCtx()
  if (!ac || ac.state !== 'running') return
  try {
    const t = ac.currentTime, dur = 0.5 * mas, o = ac.createOscillator(), v = ac.createOscillator(), vg = ac.createGain(), f = ac.createBiquadFilter(), g = ac.createGain(), am = ac.createGain(), ag = ac.createGain()
    o.type = 'sawtooth'; o.frequency.setValueAtTime(tono * 1.12, t); o.frequency.linearRampToValueAtTime(tono, t + 0.09); o.frequency.linearRampToValueAtTime(tono * 0.86, t + dur)
    v.frequency.value = 17; vg.gain.value = tono * 0.045; v.connect(vg).connect(o.frequency)
    ag.gain.value = 0.35; v.connect(ag).connect(am.gain); am.gain.value = 0.65
    f.type = 'bandpass'; f.frequency.value = 1350; f.Q.value = 1.1
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.3, t + 0.03); g.gain.setValueAtTime(0.3, t + dur * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    o.connect(f).connect(am).connect(g).connect(ac.destination); o.start(t); v.start(t); o.stop(t + dur + 0.05); v.stop(t + dur + 0.05)
  } catch {}
}
