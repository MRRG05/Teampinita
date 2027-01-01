import { useState } from 'react'
import { createPortal } from 'react-dom'
import { TIENDA, enVenta } from '../casino'
import { sfx } from '../games/sfx'
import { useLook } from '../looks'
import { cartaSrc, dorsoSrc, useBaraja } from '../poker'
import { ask, notify } from '../ui'
import { Pin } from './CasinoHoy'

// Unas cuantas cartas de una baraja abiertas en abanico (null: boca abajo). Las de la tienda salen cuando terminan de descargarse
export function Abanico({ b, cartas = [null, 23, 37], mesa }) {
  const ve = useBaraja(b, mesa), llega = !b || ve === b
  return <span className={`cs-abanico ${llega ? '' : 'carga'}`}>{cartas.map((c, i) => <img key={i} src={c == null ? dorsoSrc(ve) : cartaSrc(c, ve)} alt="" style={{ '--i': i - (cartas.length - 1) / 2 }} />)}</span>
}

// En la mesa: con qué baraja la veo. Solo cambia lo que ve cada uno en su móvil
export function BotonBaraja({ A, me, d, reload, mesa }) {
  const [abre, setAbre] = useState(false), [busy, setBusy] = useState(false)
  const puesta = useLook(me.name)?.baraja || null, { items } = TIENDA.baraja
  if (!Object.keys(items).some((k) => d.items?.[k] != null)) return null
  async function elige(k) {
    const mia = !k || d.tengo.includes(k)
    if (k === puesta) return setAbre(false)
    if (!mia && d.items[k] > d.yo.saldo) return notify(`Te faltan ${d.items[k] - d.yo.saldo} piñitas para «${items[k]}».`)
    if (!mia && !(await ask(`¿Compras «${items[k]}» por ${d.items[k]} piñitas?`, { ok: 'Comprar' }))) return
    setBusy(true)
    try { await (mia ? A.wear('baraja', k) : A.buy(k)); await reload(); mia ? sfx.tap() : sfx.star(); setAbre(false) } catch (e) { notify(e.message) }
    setBusy(false)
  }
  return <>
    <button className="pk-baraja" aria-label="Elegir baraja" onClick={() => { sfx.tap(); setAbre(true) }}><Abanico b={puesta} cartas={[null, 12]} mesa={mesa} /></button>
    {abre && createPortal(<div className="modal-bg" onClick={() => setAbre(false)}><div className="modal pk-barajas" onClick={(e) => e.stopPropagation()}>
      <h3>¿Con qué baraja juegas?</h3><p>Solo cambia lo que ves tú.</p>
      <div>{[[null, 'La de la mesa'], ...Object.entries(items).filter(([k]) => d.items[k] != null && (enVenta(k) || d.tengo.includes(k))).sort((a, b) => d.items[a[0]] - d.items[b[0]])].map(([k, n]) => (
        <button key={n} className={k === puesta ? 'on' : ''} aria-pressed={k === puesta} disabled={busy} onClick={() => elige(k)}><Abanico b={k} mesa={mesa} /><b>{n}</b>{k === puesta ? <em className="on">En uso</em> : !k || d.tengo.includes(k) ? <em>{k ? 'Tuya' : 'Gratis'}</em> : <Pin n={d.items[k]} />}</button>))}</div>
      <button className="btn primary big" onClick={() => setAbre(false)}>Volver a la mesa</button>
    </div></div>, document.body)}
  </>
}
