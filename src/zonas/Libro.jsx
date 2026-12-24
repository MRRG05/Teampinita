import { useEffect } from 'react'
import { Ico } from './Tablero'
import { ACERO, BARRIO, CABEN, CAPTURA, IDEAS, LIBRE, TOPE } from './reglas'

export function Hoja({ titulo, onCierra, pie, children }) {
  useEffect(() => { const f = (e) => e.key === 'Escape' && onCierra(); addEventListener('keydown', f); return () => removeEventListener('keydown', f) }, [])
  return (
    <div className="zo-velo hoja" onClick={onCierra}>
      <div className="zo-hoja" role="dialog" aria-label={titulo} onClick={(e) => e.stopPropagation()}>
        <header><h2>{titulo}</h2><button onClick={onCierra} aria-label="Cerrar">×</button></header>
        <div className="dentro">{children}</div>
        {pie && <div className="zo-pie">{pie}</div>}
      </div>
    </div>
  )
}

// El libro de instrucciones. Las cifras salen de reglas.js, así que no se quedan antiguas al cambiar el equilibrio
export function Libro({ T, onCierra }) {
  return (
    <Hoja titulo="Libro de instrucciones" onCierra={onCierra}>
      <p>Niñas contra niños por {T.lugar}. Conquistad zonas y mantenedlas: los puntos se acumulan durante días.</p>
      <h3>Los dos a la vez</h3>
      <p>Cada equipo hace su plan en secreto y sin reloj. Todos ven dónde está cada ficha, pero no lo que va a hacer. Cuando han cerrado los dos, se descubren los planes.</p>
      <h3>Líder y sargentos</h3>
      <p>El líder decide y cambia cada turno. Los demás son sargentos: cada uno le manda hasta {IDEAS} sugerencias, que le llegan juntas por zona y con los votos.</p>
      <h3>1. Plan</h3>
      <p>Cada persona es una ficha y un dado. Puede ir a una zona que toque la suya. Quien no se mueve, defiende. Caben {CABEN} de cada equipo por zona.</p>
      <h3>2. Recursos</h3>
      <p>Cada zona vuestra da el suyo cada turno. Se guardan {TOPE} de cada uno y en cada batalla solo cabe uno.</p>
      <ul className="recs">
        <li><Ico k="comida" s={28} /><span><b>Comida.</b> Suma 1 a cada dado.</span></li>
        <li><Ico k="alcohol" s={28} /><span><b>Alcohol.</b> Un dado más. Si saca un 1, vuestro mejor dado va pedo y no cuenta.</span></li>
        <li><Ico k="energia" s={28} /><span><b>Energía.</b> Repite el peor dado y se queda con el mejor.</span></li>
        <li><Ico k="transporte" s={28} /><span><b>Transporte.</b> Una persona va a cualquier zona.</span></li>
        <li><Ico k="acero" s={28} /><span><b>Acero.</b> Solo lo da vuestra casa, uno por turno. Suma {ACERO} a la defensa de una zona durante ese turno.</span></li>
      </ul>
      <h3>3. Batalla</h3>
      <ul className="lista">
        <li>Un dado por persona. Se suman y gana el número más alto.</li>
        <li>El barrio tira {BARRIO} dados a favor de quien tiene la zona, aunque no haya nadie dentro. Los empates también son suyos.</li>
        <li>Quien pierde vuelve a su casa.</li>
        <li>Una zona de nadie es vuestra sin tirar si vais solos. Si vais los dos equipos, hay batalla, y con empate sigue sin dueño.</li>
        <li>Si os cruzáis por el camino no chocáis: cada uno ataca donde iba.</li>
      </ul>
      <h3>4. Puntos</h3>
      <ul className="lista"><li>{CAPTURA} por conquistar una zona en batalla y {LIBRE} por quedarse una de nadie.</li><li>1 o 2 por cada zona que mantengáis de un turno a otro. Es el número de su moneda.</li></ul>
      <h3>Si el líder no aparece</h3>
      <p>El plan sale con lo más votado cuando más de la mitad del equipo dé el visto bueno.</p>
    </Hoja>
  )
}
