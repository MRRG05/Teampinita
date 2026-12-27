import { useMemo } from 'react'
import { Avatar } from '../caras'
import { DialogHost } from '../ui'
import EntradaDosmil from './EntradaDosmil'
import './casino.css'

// Ensayo del 2048 con un ranking inventado y sin guardar nada en el servidor: /?2048=1. Las mismas cuentas que 105_dosmil.sql
const ME = { id: 'ensayo', name: 'Miguel', emoji: '🎄' }
const vale = (t) => (t >= 2048 ? 100 : t >= 1024 ? 60 : t >= 512 ? 30 : t >= 256 ? 10 : 0)

export default function DosmilDemo() {
  const A = useMemo(() => {
    const marcas = [['Mabel', 14820, 1024], ['Pablo', 11204, 1024], ['Claudia', 6932, 512], ['Antonio', 5416, 512], ['Esther', 3180, 256], ['Mario', 1244, 128]].map(([name, score, tile], id) => ({ id, name, emoji: '🎄', score, tile }))
    const partidas = new Map()
    let hoy = 0
    const ver = () => {
      const mias = [...partidas.values()], l = [...marcas, ...(mias.length ? [{ ...ME, score: Math.max(...mias.map((x) => x.score)), tile: Math.max(...mias.map((x) => x.tile)) }] : [])].sort((a, b) => b.score - a.score)
      return { on: true, hoy, tope: 100, rank: l.map((x) => ({ ...x, rank: 1 + l.filter((y) => y.score > x.score).length })) }
    }
    return {
      dosmil: async () => ver(),
      dosmilGuarda: async (g, score, tile) => {
        const gana = Math.max(0, Math.min(vale(tile) - vale(partidas.get(g)?.tile || 0), 100 - hoy))
        partidas.set(g, { score, tile }); hoy += gana
        return { ...ver(), gana }
      },
    }
  }, [])
  return (
    <div className="app">
      <header className="top"><img src="/logo.svg" alt="" /><span>Ensayo del 2048</span><span className="who-mini"><Avatar name={ME.name} size={28} mood="happy" /> {ME.name}</span></header>
      <main>
        <div className="panel"><p style={{ margin: 0 }}>Este es el cartel que saldría en el Salón. El ranking es inventado y aquí no se gana ni se guarda nada de verdad.</p></div>
        <EntradaDosmil A={A} me={ME} />
      </main>
      <DialogHost />
    </div>
  )
}
