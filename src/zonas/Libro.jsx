import { useEffect } from 'react'
import { Ico } from './Tablero'
import { CIFRAS as C, turnosEnTotal } from './config'
import { la } from './mapa'
import { fechas } from './sitio'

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
  const F = fechas()
  return (
    <Hoja titulo="Libro de instrucciones" onCierra={onCierra}>
      <p>Niñas contra niños por {T.lugar}. Gana quien tenga más puntos {F ? `el ${new Date(`${F.acaba}T12:00`).toLocaleDateString('es-ES', { day: 'numeric', month: 'long' })} a las ${F.horas.at(-1)}:00. Son ${turnosEnTotal(F)} turnos` : 'cuando se acabe el último turno'}.</p>
      <h3>El turno</h3>
      <p>{F ? `Hay ${F.horas.length} al día, a las ${F.horas.slice(0, -1).join(', ')} y ${F.horas.at(-1)} horas.` : 'Hay varios al día, a horas fijas.'} Los dos equipos planean a la vez y en secreto, y a esa hora se descubre todo y se tiran los dados.</p>
      <p>Cada persona mueve su ficha. El líder, que cambia cada turno, pone los recursos y mueve a los refuerzos y a quien falte por elegir.</p>
      <p>Si no entras a tiempo, tu ficha se mueve sola. Nadie tiene que estar pendiente todo el rato.</p>
      <h3>El mapa</h3>
      <ul className="lista">
        <li>Hay 12 zonas en 4 distritos: {T.distritos.map((d, i) => <span key={d.n}>{i > 0 && (i === 3 ? ' y ' : ', ')}<b style={{ color: d.c }}>{d.n}</b></span>)}.</li>
        <li>Cada distrito es una fila del mapa y da su recurso.</li>
        <li>Las bases: {la(T.zonas.find((z) => z.base === 0))} para ellas y {la(T.zonas.find((z) => z.base === 1))} para ellos.</li>
        <li>Las 2 zonas VIP, {T.zonas.filter((z) => z.v > 1).map((z) => la(z)).join(' y ')}, llevan el borde dorado.</li>
        <li>Si os vais de una zona sigue siendo vuestra, pero vacía. {C.dadosBarrio ? 'Aun así, el barrio la defiende.' : 'El rival puede quedársela sin tirar.'}</li>
        <li>Caben {C.aforo} de cada equipo por zona. En la base caben todos y nadie la puede atacar.</li>
      </ul>
      <h3>Las tres órdenes</h3>
      <ul className="lista">
        <li><b>Mover.</b> Va a una zona de al lado, para atacarla, ocuparla o reforzarla.</li>
        <li><b>Apoyar.</b> Se queda defendiendo y presta su dado a una zona de al lado.{Number.isFinite(C.topeApoyo) ? ` Cada zona admite ${C.topeApoyo} apoyos por equipo.` : ''} Si le atacan, el apoyo se corta.</li>
        <li><b>Exprimir.</b> Se queda y su zona da {C.exprimir === 2 ? 'el doble' : 'el triple'} de recursos{C.puntosExprimir ? ' y de puntos' : ''}. Si le atacan, no da recursos ni puntos de más, y su dado baja {C.penaExprimir}.</li>
      </ul>
      <p>Quien no tiene orden vigila su zona.</p>
      <h3>El pícaro</h3>
      <ul className="lista">
        <li>Cada equipo tiene uno, y su ficha desaparece del mapa del rival.</li>
        <li>Se cuela por zonas del rival sin pelear. Ahí no molesta a nadie y nadie se entera.</li>
        <li>Puede atacar o apoyar en la zona donde está o en una de al lado. Solo entonces se descubre.</li>
        <li>Después de dejarse ver tiene que pasar un turno escondido.</li>
        <li>No defiende las zonas en las que está, y si pierde vuelve a la base.</li>
        <li>Cambia cada {C.turnosPicaro} turnos, por sorteo.</li>
      </ul>
      <h3>Los recursos</h3>
      <p>Se empieza sin ninguno. Cada zona vuestra da el suyo cada turno, y quien la exprime saca {C.exprimir === 2 ? 'el doble' : 'el triple'}. Se guardan {C.tope} de cada uno.</p>
      <ul className="recs">
        <li><Ico k="comida" s={28} /><span><b>Comida.</b> Suma 1 a cada dado.</span></li>
        <li><Ico k="alcohol" s={28} /><span><b>Alcohol.</b> Un dado más. Si saca un 1, vuestro mejor dado va pedo y no cuenta.</span></li>
        <li><Ico k="energia" s={28} /><span><b>Energía.</b> Repite vuestro peor dado y os quedáis con lo que salga.</span></li>
        <li><Ico k="transporte" s={28} /><span><b>Transporte.</b> Una persona va a cualquier zona.</span></li>
      </ul>
      <p>Los tres primeros se ponen en secreto. En cada zona cabe uno. Se gastan aunque allí no haya pelea.</p>
      <h3>La batalla</h3>
      <ul className="lista">
        <li>Un dado por persona, más los apoyos. Se suman y gana el número más alto.</li>
        <li>Quien defiende {C.bonoDefensa ? `suma ${C.bonoDefensa} y ` : ''}gana los empates.{C.dadosBarrio ? ` El barrio tira ${C.dadosBarrio} ${C.dadosBarrio > 1 ? 'dados' : 'dado'} a su favor.` : ''}</li>
        <li>Si llegáis los dos a la vez a una zona sin nadie, nadie tiene ventaja. Con empate queda sin dueño y cada uno vuelve a su sitio.</li>
        <li>Quien pierde vuelve a su base.</li>
        <li>Si os cruzáis por el camino no chocáis.</li>
      </ul>
      <h3>Los puntos de cada turno</h3>
      <ul className="lista"><li>1 por zona, y 2 por cada zona VIP. El doble si la exprimís.</li><li>{C.puntoDistrito} más por cada distrito completo.</li></ul>
      {C.remontada > 0 && <><h3>La remontada</h3><p>El equipo que vaya {C.remontada} puntos o más por detrás tira un dado más cuando ataca.</p></>}
    </Hoja>
  )
}
