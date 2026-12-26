import { useEffect } from 'react'
import { sfx } from '../games/sfx'
import { Figura } from './figuras'
import { Corona } from './Tablero'
import { PODER } from './reglas'
import { EQ, TUYA, mayus } from './textos'

// Cada ventaja con su nombre y su dibujo (24×24)
export const DON = {
  carga: ['Embestida', 'M3 4l8 8l-8 8v-5l3 -3l-3 -3zM12 4l8 8l-8 8v-5l3 -3l-3 -3z'],
  escudo: ['Muralla', 'M12 2l8 3v7q0 7 -8 10q-8 -3 -8 -10v-7zM12 5.500l-5 1.900v4.600q0 4.600 5 7z'],
  repite: ['Segunda oportunidad', 'M12 4a8 8 0 1 1 -7.700 5.800l2.900 .8a5 5 0 1 0 4.800 -3.600v3.500l-6 -5l6 -5z'],
  desempate: ['Las cuentas claras', 'M4 7h16v3.500h-16zM4 13.500h16v3.500h-16z'],
  salta: ['Doble salto', 'M2 17q1 -9 7 -9q3 0 4.500 3q1.500 -5 5 -5l-1 -3l6 4.500l-6 4.500l1 -3q-2.500 0 -3.500 6h-3q-.5 -4 -3 -4q-3 0 -4 6z'],
  cosecha: ['Buen negocio', 'M4 5.500a8 3.500 0 1 0 16 0a8 3.500 0 1 0 -16 0zM4 9v3a8 3.500 0 0 0 16 0v-3a8 3.500 0 0 1 -16 0zM4 15v3a8 3.500 0 0 0 16 0v-3a8 3.500 0 0 1 -16 0z'],
  cura: ['Botiquín', 'M9 3h6v6h6v6h-6v6h-6v-6h-6v-6h6z'],
  minimo: ['Pulso firme', 'M6 3h12a3 3 0 0 1 3 3v12a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3v-12a3 3 0 0 1 3 -3zM6 8a2 2 0 1 0 4 0a2 2 0 1 0 -4 0zM10 12a2 2 0 1 0 4 0a2 2 0 1 0 -4 0zM14 16a2 2 0 1 0 4 0a2 2 0 1 0 -4 0z'],
}
export const Don = ({ k, s = 22 }) => <svg viewBox="0 0 24 24" width={s} height={s} aria-hidden="true"><path d={DON[k][1]} fill="currentColor" fillRule="evenodd" /></svg>

// La carta de una persona: su cara, su habilidad y dónde está. Se cierra tocando
export default function Carta({ j, T, tu, jefe, donde, onBusca, onCierra }) {
  useEffect(() => { const f = (e) => e.key === 'Escape' && onCierra(); addEventListener('keydown', f); return () => removeEventListener('keydown', f) }, [])
  return (
    <div className="zo-velo de-carta" onClick={() => { sfx.tap(); onCierra() }}>
      <div className={`zo-naipe e${j.eq}`} role="dialog" aria-label={j.name}>
        <header><h3>{j.name}</h3><small>{tu ? 'Tu carta' : j.extra ? 'Refuerzo' : EQ[j.eq]}</small></header>
        <div className="foto">{jefe && <Corona />}<Figura j={j} /></div>
        <div className="don"><Don k={j.pod} s={28} /><h4>{DON[j.pod][0]}</h4></div>
        <p>{tu ? mayus(TUYA[j.pod]) : PODER[j.pod]}.</p>
        {T.motes[j.name] && <q>{T.motes[j.name]}</q>}
        {(donde || onBusca) && <footer>{donde}{onBusca && <button className="zo-btn papel" onClick={(e) => { e.stopPropagation(); sfx.go(); onBusca() }}>Ver en el mapa</button>}</footer>}
      </div>
    </div>
  )
}
