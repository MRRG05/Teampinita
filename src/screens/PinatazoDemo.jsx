import { useMemo, useState } from 'react'
import { ENSAYO } from '../games/rachaGente'
import { setLooks } from '../looks'
import { EQUIPO, PREMIOS, premioDe } from '../pinatazo/datos'
import { DialogHost } from '../ui'
import Pinatazo from './Pinatazo'
import './casino.css'

// Ensayo de Piñatazo, sin sesión y sin guardar nada en el servidor: /?pinatazo=1. El ranking es inventado y las cuentas, las mismas que 260_pinatazo_paga_mas.sql
const ME = { id: 'ensayo', name: 'Miguel', emoji: '💻' }
const FALSO = [['Pablo', 34], ['Antonio', 29], ['Mabel', 27], ['Claudia', 21], ['Mario', 18]].flatMap(([name, ola], i) => ['pinos', 'playa', 'feria'].flatMap((mapa, j) => ['tranqui', 'normal', 'bestia'].map((dif, d) => ({ id: i, name, emoji: '🎄', mapa, dif, ola: Math.max(6, ola - j * 3 - d * 4 + ((i * 7 + j * 5) % 6)), regalos: 11 + ((i * 37 + j * 19 + d * 7) % 53) }))))
const vale = (ola, dif) => { let s = 0; for (let n = 1; n <= ola; n++) s += premioDe(PREMIOS, n, dif); return s }
export default function PinatazoDemo() {
  useState(() => setLooks(Object.fromEntries(Object.keys(EQUIPO).map((k) => [EQUIPO[k].name, ENSAYO[k] || {}]))))
  const A = useMemo(() => {
    const mias = new Map()
    let hoy = 0
    const ver = () => {
      const l = [...FALSO]
      for (const x of mias.values()) { const i = l.findIndex((r) => r.id === ME.id && r.mapa === x.mapa && r.dif === x.dif); if (i < 0) l.push({ ...ME, ...x }); else if (x.ola > l[i].ola) l[i] = { ...ME, ...x } }
      return { on: true, hoy, tope: PREMIOS.tope, premios: PREMIOS, rank: l }
    }
    return {
      ver,
      pinatazoGuarda: async (g, mapa, dif, ola, regalos) => {
        const antes = mias.get(g)?.ola || 0, gana = Math.max(0, Math.min(vale(ola, dif) - vale(antes, dif), PREMIOS.tope - hoy))
        if (ola > antes) mias.set(g, { mapa, dif, ola, regalos })
        hoy += gana
        return { ...ver(), gana }
      },
    }
  }, [])
  return <><Pinatazo me={ME} A={A} inicial={A.ver()} trucos /><DialogHost /></>
}
