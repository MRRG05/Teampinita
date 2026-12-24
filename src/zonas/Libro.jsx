import { useEffect } from 'react'
import { Ico } from './Tablero'
import { CIFRAS as C } from './config'
import { la } from './mapa'
import { ASES } from './reglas'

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

// El libro de instrucciones. Las cifras salen de config.js, así que no se quedan antiguas al cambiar el equilibrio
export function Libro({ T, onCierra }) {
  return (
    <Hoja titulo="Libro de instrucciones" onCierra={onCierra}>
      <p>Niñas contra niños por {T.lugar}. Gana quien tenga más puntos cuando acaben las Navidades.</p>
      <h3>El turno</h3>
      <p>Los dos equipos planean a la vez y en secreto. Cuando cierran los dos, se descubren los planes y se tiran los dados.</p>
      <p>El líder decide y cambia cada turno. Los demás son sargentos: le mandan hasta {C.ideas} sugerencias, que le llegan juntas y con los votos.</p>
      <h3>El mapa</h3>
      <ul className="lista">
        <li>Hay 12 zonas en 4 distritos: {T.distritos.map((d, i) => <span key={d.n}>{i > 0 && (i === 3 ? ' y ' : ', ')}<b style={{ color: d.c }}>{d.n}</b></span>)}.</li>
        <li>Cada distrito es una columna y da su recurso.</li>
        <li>Las bases: {la(T.zonas.find((z) => z.base === 0))} para ellas y {la(T.zonas.find((z) => z.base === 1))} para ellos.</li>
        <li>Las 2 zonas VIP, {T.zonas.filter((z) => z.v > 1).map((z) => la(z)).join(' y ')}, llevan el borde dorado.</li>
        <li>Si os vais de una zona sigue siendo vuestra, pero vacía. {C.dadosBarrio ? 'Aun así, el barrio la defiende.' : 'El rival puede quedársela sin tirar.'}</li>
        <li>Caben {C.aforo} de cada equipo por zona. En la base caben todos y nadie la puede atacar.</li>
      </ul>
      <h3>Las tres órdenes</h3>
      <ul className="lista">
        <li><b>Mover.</b> Va a una zona de al lado, para atacarla, ocuparla o reforzarla.</li>
        <li><b>Apoyar.</b> Se queda defendiendo y presta su dado a una zona de al lado.{Number.isFinite(C.topeApoyo) ? ` Cada zona admite ${C.topeApoyo} apoyos por equipo.` : ''} Si le atacan, el apoyo se corta.</li>
        <li><b>Exprimir.</b> Su zona da {C.exprimir === 2 ? 'el doble' : 'el triple'} de recursos. Si le atacan, no da nada y su dado baja {C.penaExprimir}.</li>
      </ul>
      <p>Quien no tiene orden vigila su zona.</p>
      <h3>Los recursos</h3>
      <p>Cada zona vuestra da el suyo cada turno. Se guardan {C.tope} de cada uno.</p>
      <ul className="recs">
        <li><Ico k="comida" s={28} /><span><b>Comida.</b> Suma 1 a cada dado.</span></li>
        <li><Ico k="alcohol" s={28} /><span><b>Alcohol.</b> Un dado más. Si saca un 1, vuestro mejor dado va pedo y no cuenta.</span></li>
        <li><Ico k="energia" s={28} /><span><b>Energía.</b> Repite vuestro peor dado y os quedáis con lo que salga.</span></li>
        <li><Ico k="transporte" s={28} /><span><b>Transporte.</b> Una persona va a cualquier zona.</span></li>
      </ul>
      <p>Los tres primeros se ponen en secreto en una zona, uno de cada como mucho. Se gastan aunque allí no haya pelea.</p>
      <h3>La batalla</h3>
      <ul className="lista">
        <li>Un dado por persona, más los apoyos. Se suman y gana el número más alto.</li>
        <li>Quien defiende {C.bonoDefensa ? `suma ${C.bonoDefensa} y ` : ''}gana los empates.{C.dadosBarrio ? ` El barrio tira ${C.dadosBarrio} ${C.dadosBarrio > 1 ? 'dados' : 'dado'} a su favor.` : ''}</li>
        <li>Si llegáis los dos a la vez a una zona sin nadie, nadie tiene ventaja. Con empate queda sin dueño y cada uno vuelve a su sitio.</li>
        <li>Quien pierde vuelve a su base.</li>
        <li>Si os cruzáis por el camino no chocáis.</li>
      </ul>
      <h3>Los puntos de cada turno</h3>
      <ul className="lista"><li>1 por zona, y 2 por cada zona VIP.</li><li>{C.puntoDistrito} más por cada distrito completo.</li><li>{C.puntoRobo} por cada zona que le quitéis al rival.</li></ul>
      <h3>Tu as bajo la manga</h3>
      <p>Lo decides tú, seas líder o sargento, y tarda {C.recargaAs} turnos en volver.</p>
      <ul className="lista">{Object.values(ASES).map(([n, t]) => <li key={n}><b>{n}.</b> {t}.</li>)}</ul>
      <h3>Lo que falta en este ensayo</h3>
      <p>El reloj, el mercado, las mejoras de zona, las misiones secretas, el Bloqueador y los eventos.</p>
    </Hoja>
  )
}
