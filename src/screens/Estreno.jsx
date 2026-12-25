import { useEffect, useState } from 'react'
import { marcar, vistos } from '../casino'
import Confeti from '../confeti'
import { fanfarria } from '../fanfarria'
import { PINITA } from '../tiendaArt'
import { useAtras, useOcupado } from '../ui'

// El regalo de la primera vez que se entra en un juego nuevo. El servidor lo da una sola vez por persona; el móvil solo se ahorra volver a preguntar
export default function Estreno({ A, me, juego, nombre, pausa = false, reload }) {
  const [n, setN] = useState(0), clave = `estreno-${juego}`, open = n > 0 && !pausa
  useEffect(() => { if (!vistos(me.id)[clave]) A.estreno?.(juego).then((x) => { marcar(me.id, clave, 1); if (x > 0) { setN(x); reload() } }).catch(() => {}) }, []) // si falla, se vuelve a pedir al entrar otra vez
  useEffect(() => { if (open) fanfarria.tachan(true) }, [open])
  useOcupado(open)
  useAtras(open, () => setN(0))
  if (!open) return null
  return (
    <div className="nv-fondo" role="dialog" aria-modal="true" aria-label={`Regalo: ${n} piñitas`} onClick={() => setN(0)}>
      <div className="nv-regalo">
        <img src={PINITA} alt="" /><strong>+{n}</strong><b>¡Regalo de estreno!</b>
        <p>Por entrar por primera vez en {nombre}. Ya las tienes en tu saldo.</p>
        <button className="cs-go">¡A jugar!</button>
      </div>
      <Confeti power={160} rain={2} y={0.4} />
    </div>
  )
}
