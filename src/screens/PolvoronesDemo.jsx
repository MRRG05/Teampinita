import { useState } from 'react'
import { ENSAYO } from '../games/rachaGente'
import { setLooks } from '../looks'
import { GENTE } from '../polvorones/datos'
import Polvorones from './Polvorones'

// Ensayo de Pólvora y polvorones, sin sesión y sin guardar nada: /?polvorones=1
export default function PolvoronesDemo() {
  useState(() => setLooks(Object.fromEntries(Object.keys(GENTE).map((k) => [GENTE[k].name, ENSAYO[k] || {}]))))
  return <Polvorones me={{ name: 'Miguel' }} />
}
