import { useState } from 'react'
import { ENSAYO } from '../games/rachaGente'
import { setLooks } from '../looks'
import { EQUIPO } from '../pinatazo/datos'
import { DialogHost } from '../ui'
import Pinatazo from './Pinatazo'
import './casino.css'

// Ensayo de Piñatazo, sin sesión y sin guardar nada en el servidor: /?pinatazo=1. El ranking es inventado
const ME = { id: 'ensayo', name: 'Miguel', emoji: '💻' }
const FALSO = [['Pablo', 34], ['Antonio', 29], ['Mabel', 27], ['Claudia', 21], ['Mario', 18]].flatMap(([name, ola], i) => ['pinos', 'playa', 'feria'].flatMap((mapa, j) => ['tranqui', 'normal', 'bestia'].map((dif, d) => ({ name, emoji: '🎄', mapa, dif, ola: Math.max(6, ola - j * 3 - d * 4 + ((i * 7 + j * 5) % 6)) }))))
export default function PinatazoDemo() {
  useState(() => setLooks(Object.fromEntries(Object.keys(EQUIPO).map((k) => [EQUIPO[k].name, ENSAYO[k] || {}]))))
  return <><Pinatazo me={ME} trucos ranking={FALSO} /><DialogHost /></>
}
