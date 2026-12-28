import { Suspense, useEffect, useState } from 'react'
import { corto } from '../casino'
import { sfx } from '../games/sfx'
import { perezoso } from '../perezoso'
import { tiempo } from '../sudoku'
import { PINA } from '../sudokuArt'
import './impostor.css'
import './sudoku.css'

const Sudoku = perezoso(() => import('./Sudoku'))

// Cartel de Sudokupiña en el Salón. Pregunta una vez al entrar; si el servidor no lo tiene encendido, no sale nada.
export default function EntradaSudoku({ A, me, abierto = false, reloadCasino, onSalir }) {
  const [x, setX] = useState(null), [dentro, setDentro] = useState(abierto)
  const mira = () => A.sudoku?.().then((r) => setX(r?.on ? r : null)).catch(() => {})
  useEffect(() => { mira() }, [A])
  if (!x) return null
  const hechos = x.hoy.filter((r) => r.secs != null), yo = hechos.find((r) => r.id === me.id), a = x.yo && x.yo.secs == null, p = hechos[0]
  const texto = !x.hay ? 'Hoy no hay sudoku.'
    : a ? 'Lo tienes a medias y el reloj sigue corriendo.'
      : yo ? `Hecho en ${tiempo(yo.secs)}. Vas ${yo.puesto}.º de ${hechos.length}.`
        : x.yo ? `Hecho en ${tiempo(x.yo.secs)}.`
          : p ? `El de hoy te espera. ${corto(p.name)} va en cabeza con ${tiempo(p.secs)}.`
            : 'El de hoy te espera y aún no lo ha acabado nadie.'
  return (
    <>
      <button className={`im-entrada su-entrada ${a ? 'ya' : ''}`} onClick={() => { sfx.tap(); setDentro(true) }}>
        <img src={PINA} alt="" />
        <span><b>Sudokupiña</b><small>{texto}</small></span>
      </button>
      {dentro && <Suspense fallback={null}><Sudoku A={A} me={me} inicial={x} reloadCasino={reloadCasino} onClose={() => { setDentro(false); mira(); onSalir?.() }} /></Suspense>}
    </>
  )
}
