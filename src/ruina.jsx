import { Avatar } from './caras'
import './ruina.css'

// Las caras del marcador del blackjack: cuanto más se deja uno en la mesa ese día, peor le sale la cara.
// [hasta cuánto ha perdido, cómo está]. Encima de la cara van los dibujos de cada nivel (lienzo de 100×100, ojos en 40,47 y 60,47)
const NIVELES = [[1, 'Sudando'], [100, 'Con chichones'], [250, 'En la ruina'], [500, 'Vive en un barril'], [900, 'En el más allá']]
export const PLACA = 500 // lo mismo que pide el trofeo «Mecenas de la banca»
export const ruina = (n) => NIVELES.filter(([x]) => -n >= x).length
export const estadoDe = (n) => NIVELES[ruina(n) - 1]?.[1]

const Moscas = () => <g className="rn-moscas">{[[4, 12], [92, 4], [98, 44]].map(([x, y]) => <g key={x} transform={`translate(${x} ${y})`}><ellipse cx="-4" cy="-3" rx="5" ry="3" transform="rotate(30)" fill="#dff1ff" stroke="#5a6b7a" /><ellipse cx="4" cy="-3" rx="5" ry="3" transform="rotate(-30)" fill="#dff1ff" stroke="#5a6b7a" /><circle r="4" fill="#26211f" /></g>)}</g>
const Mugre = () => <g fill="#4b3a2c" opacity=".55"><ellipse cx="33" cy="61" rx="9" ry="5" transform="rotate(-20 33 61)" /><ellipse cx="68" cy="56" rx="7" ry="4" transform="rotate(25 68 56)" /><ellipse cx="57" cy="33" rx="8" ry="3.5" /></g>
const Morado = () => <ellipse cx="60" cy="48" rx="12" ry="10" fill="#6a2c91" opacity=".5" />
const Tirita = () => <g transform="rotate(-24 40 32)"><rect x="25" y="26.5" width="30" height="12" rx="6" fill="#f2b880" stroke="#a5662f" strokeWidth="1.6" /><rect x="35" y="26.5" width="10" height="12" fill="#ffe0bd" /></g>
const DIBUJOS = [
  null,
  <path className="rn-gota" d="M82 14 C92 29 95 35 95 41 A13 13 0 0 1 69 41 C69 35 72 29 82 14Z" fill="#59b9f5" stroke="#fff" strokeWidth="3" />,
  <><Morado /><Tirita /></>,
  <><Morado /><Mugre /><g stroke="#b9ab97" strokeWidth="1.4"><path d="M20 35 C32 20 68 16 82 27 L82 38 C66 28 36 32 21 46Z" fill="#fffaf0" /><path d="M33 26 L37 36 M50 22 L52 31 M66 22 L67 31" /></g><circle cx="30" cy="34" r="4.5" fill="#d8303f" /><Moscas /></>,
  <><Morado /><Mugre /><Tirita /><path d="M7 70 H93 L87 108 H13Z" fill="#a9682f" stroke="#5b3212" strokeWidth="3" strokeLinejoin="round" /><path d="M27 71 L30 107 M42 71 L43 107 M58 71 L57 107 M73 71 L70 107" stroke="#6f3f18" strokeWidth="2.4" /><path d="M8 78 H92 M12 98 H88" stroke="#8d97a3" strokeWidth="6" /><Moscas /></>,
  <><g fill="#fff" stroke="#9db4d6" strokeWidth="2.4" strokeLinejoin="round"><path d="M12 74 C-6 74 -22 58 -22 38 C-12 46 -4 46 4 44 C8 54 12 62 18 68Z" /><path d="M88 74 C106 74 122 58 122 38 C112 46 104 46 96 44 C92 54 88 62 82 68Z" /></g><g fill="#eef2f8"><circle cx="40" cy="47" r="8.5" /><circle cx="60" cy="47" r="8.5" /></g><path d="M35 42 L45 52 M45 42 L35 52 M55 42 L65 52 M65 42 L55 52" stroke="#26304a" strokeWidth="3.6" strokeLinecap="round" /><ellipse cx="50" cy="-7" rx="25" ry="7.5" fill="none" stroke="#c98a0a" strokeWidth="8" /><ellipse cx="50" cy="-7" rx="25" ry="7.5" fill="none" stroke="#ffdc55" strokeWidth="5" /></>,
]
const Corona = () => <path d="M22 16 L17 -13 L35 0 L50 -19 L65 0 L83 -13 L78 16Z" fill="#ffd23f" stroke="#a86a00" strokeWidth="3" strokeLinejoin="round" />

export function CaraDelDia({ p, n, rey, size = 44 }) {
  const k = ruina(n)
  return (
    <i className={`rn rn${k}`} aria-hidden="true">
      <Avatar name={p.name} emoji={p.emoji} size={size} mood={rey ? 'happy' : 'idle'} />
      {(k > 0 || rey) && <svg viewBox="0 0 100 100">{rey ? <Corona /> : DIBUJOS[k]}</svg>}
    </i>
  )
}
