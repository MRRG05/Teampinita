import { synth } from '../games/sfx'

// La tirada de la Ruleta calentita. Solo es el dibujo: el número ya lo ha decidido el servidor y la bola siempre acaba en él.
// La bola corre por el borde, cae, va saltando de casilla en casilla cada vez más despacio y duda en el último separador.
const PASO = 360 / 37, T1 = 4, SALTOS = [0.26, 0.36, 0.55, 1.2], K = SALTOS.length
export const DURA = T1 + SALTOS.reduce((a, x) => a + x, 0)
const mod = (x) => ((x % 360) + 360) % 360, lim = (x) => Math.max(0, Math.min(1, x)), suave = (x) => x * x * (3 - 2 * x)
const bote = (u) => { const n = 7.5625, d = 2.75; return u < 1 / d ? n * u * u : u < 2 / d ? n * (u -= 1.5 / d) * u + 0.75 : u < 2.5 / d ? n * (u -= 2.25 / d) * u + 0.9375 : n * (u -= 2.625 / d) * u + 0.984375 }
const BORDE = 3.3, FONDO = 22
export const clac = (v = 1) => { synth.tone(1750, 0.035, 'triangle', 0.09 * v, 900); synth.noise(0.03, 0.12 * v, 5200, 1500) }
const latido = (v) => { synth.tone(74, 0.2, 'sine', 0.34 * v, 44); synth.tone(66, 0.24, 'sine', 0.26 * v, 40, 0.17); try { navigator.vibrate?.([18, 120, 12]) } catch {} }

// $: { escena, rueda, giro, bola, cola } elementos · desde: grados de la rueda · fin: grados con el número arriba
export function tirada($, desde, indice, { quieto, alFrenar, alCaer, fuerza }) {
  const parada = -indice * PASO, D = 720 + mod(parada - desde), fin = desde + D, G = 2160 + mod(D - K * PASO)
  const pon = (w, bola, top, z, cola) => {
    $.rueda.style.transform = `rotate(${w}deg)`; $.giro.style.transform = `rotate(${bola}deg)`; $.bola.style.top = `${top}%`
    $.escena.style.transform = z > 1.001 ? `scale(${z.toFixed(4)})` : ''; $.cola.style.opacity = cola
  }
  if (quieto) { pon(fin, 0, FONDO, 1, 0); const t = setTimeout(() => alCaer(fin), 400); return () => clearTimeout(t) }
  let id, t0 = 0, casilla = null, salto = -1, sonado = 0, lat = 0, frenado = false
  $.escena.style.transition = 'none'
  const cuadro = (now) => {
    t0 ||= now
    const t = (now - t0) / 1000
    if (t >= DURA) { $.escena.style.transition = 'transform .55s cubic-bezier(.2,1.5,.4,1)'; pon(fin, 0, FONDO, 1, 0); return alCaer(fin) }
    id = requestAnimationFrame(cuadro)
    const w = desde + D * (1 - (1 - t / DURA) ** 2.6), z = 1 + 0.5 * suave(lim((t - T1 + 0.5) / 1.3))
    let rel, top
    if (t < T1) {
      const x = t / T1
      rel = K * PASO + G * (0.93 * (1 - x) ** 2.3 + 0.07 * (1 - x)); top = x < 0.62 ? FONDO + (BORDE - FONDO) * suave(lim(t / 0.35)) : BORDE + (FONDO - BORDE) * bote((x - 0.62) / 0.38)
      const c = Math.floor(rel / PASO / 2); if (c !== casilla && now - sonado > 48) { sonado = now; synth.tone(1500 + 500 * (1 - x), 0.022, 'triangle', 0.045) } casilla = c
    } else {
      let j = 0, u = t - T1; while (j < K - 1 && u >= SALTOS[j]) u -= SALTOS[j++]
      const v = lim(u / SALTOS[j])
      if (j !== salto) { salto = j; clac(1 - j * 0.12) }
      if (j < K - 1) { rel = (K - j - suave(v)) * PASO; top = FONDO - [8, 6, 4.5][j] * 4 * v * (1 - v) }
      else { // la última: sube al separador, se lo piensa y cae
        const sube = suave(lim(v / 0.28)), cae = lim((v - 0.72) / 0.22) ** 2, duda = v > 0.28 && v < 0.74 ? Math.sin((v - 0.28) * 30) * 0.07 * (1 - v) : 0
        rel = (1 - 0.5 * sube - 0.5 * cae + duda) * PASO; top = FONDO - 3.2 * sube * (1 - cae)
      }
    }
    if (!frenado && t > T1 - 0.35) { frenado = true; alFrenar() }
    if (frenado && now - lat > 640) { lat = now; latido(0.6 + 0.4 * lim((t - T1) / 2)) }
    if (fuerza) fuerza.current = frenado ? 0.55 : 1 + 0.9 * (t / T1)
    pon(w, w - fin + rel, top, z, lim((T1 * 0.7 - t) / 0.5) * lim(t / 0.4))
  }
  id = requestAnimationFrame(cuadro)
  return () => cancelAnimationFrame(id)
}
