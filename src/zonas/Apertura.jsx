import { useEffect, useRef, useState } from 'react'
import { synth } from '../games/sfx'
import { son } from './escena/son'
import { src } from './Tablero'
import { tablero } from './sitio'
import { EQ } from './textos'

// La entrada al tablero: chocan los dos equipos, se despliega el tablero en la mesa y caen las fichas. Un toque la salta.
// Fases: 'choque', 'abre', 'fichas' y null cuando ya se juega. Las lleva useApertura, que las reparte entre esta capa y el Tablero
const { tone, noise } = synth
const FASES = [['choque', 0], ['abre', 1750], ['fichas', 3250], [null, 5000]]
export function useApertura(toca, alAcabar) {
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches, [fase, setFase] = useState(toca && !quieto ? 'espera' : null), relojes = useRef([]), fin = useRef(alAcabar); fin.current = alAcabar
  const acaba = () => { relojes.current.forEach(clearTimeout); relojes.current = []; setFase(null); fin.current?.() }
  useEffect(() => { if (toca && quieto) fin.current?.() }, [])
  const arranca = () => {
    if (relojes.current.length) return
    relojes.current = [...FASES.map(([f, t]) => setTimeout(() => (f ? setFase(f) : acaba()), t)), ...SONIDOS.map(([t, f]) => setTimeout(f, t))]
  }
  useEffect(() => () => { relojes.current.forEach(clearTimeout); relojes.current = [] }, [])
  return { fase, arranca, salta: acaba }
}
const tic = (i) => { tone(520 + (i % 4) * 90, 0.05, 'triangle', 0.09, 210); noise(0.04, 0.09, 2600, 700) }
const SONIDOS = [
  [60, () => noise(0.5, 0.16, 500, 3600)], [560, () => { son.golpe(); tone(1180, 0.5, 'square', 0.04, 300) }], [760, () => [262, 392, 523, 784].forEach((f, i) => tone(f, 0.5, 'sawtooth', 0.04, null, i * 0.05))],
  [1800, () => noise(0.45, 0.12, 700, 2200)], [2330, () => { tone(95, 0.28, 'sine', 0.28, 48); noise(0.2, 0.28, 1500, 200) }], [2960, () => { tone(120, 0.2, 'sine', 0.22, 60); noise(0.14, 0.2, 1800, 260) }],
  ...Array.from({ length: 16 }, (_, i) => [3560 + i * 62, () => tic(i)]), [4700, () => [784, 1047, 1568].forEach((f, i) => tone(f, 0.3, 'triangle', 0.07, null, i * 0.07))],
]

// Los dos equipos entran corriendo por los lados y chocan bajo el título
export function Choque({ S, T, fase, onSalta }) {
  return (
    <div className={`zo-choque ${fase}`} onClick={onSalta} role="button" aria-label="Saltar la entrada">
      {fase !== 'fichas' && [0, 1].map((e) => (
        <section key={e} className={`e${e}`}><h3>{EQ[e]}</h3><ul>{S.J.filter((j) => j.eq === e).map((j, i) => <li key={j.id} style={{ '--i': i }}><img src={src(j, 'happy')} alt="" /></li>)}</ul></section>
      ))}
      {fase !== 'fichas' && <><i className="chispa" aria-hidden="true" /><h2>{T.titulo[0]}</h2></>}
      <small>Toca para saltar</small>
    </div>
  )
}

// El tablero plegado, que cae en la mesa y se abre como el de un juego de caja
export const Pliegue = () => {
  const cara = (y) => ({ backgroundImage: `url(${tablero()})`, backgroundPosition: `0 ${y}` })
  return <div className="zo-pliega" aria-hidden="true"><div className="giro"><i className="abajo" style={cara('100%')} /><div className="arriba"><i style={cara('0')} /><i className="lomo" /></div></div></div>
}
