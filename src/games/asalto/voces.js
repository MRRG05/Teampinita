// Las voces del asalto: quién dice qué. Siempre sale escrito abajo; si hay sonido, además se oye.
import { DICE } from './guion'
import { musica } from '../musica'
import { bajaVoces, claveDe, creaVoz } from '../marioVoz'

export function creaVoces(X) {
  const { S, son } = X, ult = {}, V = creaVoz({ salida: () => son.voz, ojo: (si) => { son.baja(si); musica.volume(si ? 0.55 : 1) } }); let hasta = -9, peso = 0
  const PESO = { b: 2, c: 2, p: 2, e: 1, m: 1 }, VOL = { b: 0.95, c: 0.95, p: 0.85, e: 0.8, m: 0.95 }
  return {
    di(id, e, ya) { // ya: pase lo que pase, se dice
      const d = DICE[id]; if (!d) return; const [q, ...l] = d, t = S.rt; if (!ya && t - (ult[id] ?? -99) < (q === 'm' ? 7 : 1)) return; const w = PESO[q] || 1; if (!ya && t < hasta && w <= peso) return; void e
      const i = Math.floor(Math.random() * l.length), T = 1.1 + l[i].length * 0.045; ult[id] = t; hasta = t + T; peso = w; X.hud.sub(q, l[i], T)
      V.di(`${id}.${i}`, { v: VOL[q] }).then((s) => { const h = X.hud.habla; if (s && h?.t === l[i]) { h.d = Math.max(h.d, s + 0.25); hasta = Math.max(hasta, t + s + 0.1) } })
    },
    grita(mu) { hasta = S.rt + 1.4; peso = 3; V.di(claveDe(mu), { v: 1.15, megafono: true, tarda: 0.06 }) }, // la suya, a pleno pulmón
    prepara(mu) { bajaVoces(mu) }, fin() { V.fin() },
  }
}
