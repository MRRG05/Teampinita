import { useMemo, useState } from 'react'
import { Avatar, Muneco, faceKey } from '../caras'
import { enVenta, marcar, vistos } from '../casino'
import { sfx } from '../games/sfx'
import { APARTADOS, HUECOS, deSerie, esAnyo, esGanada, esLujo, llevaComp, muestra, munecoSrc, piezaDe } from '../muneco'
import { ask, notify, useOcupado } from '../ui'
import { Pin } from './CasinoHoy'
import './editor.css'

// Solo quien tiene muñeco, y solo si el servidor ya vende las piezas
export const puedeEditar = (d, me) => !!d && !!faceKey(me.name) && d.items['pelo-rosa'] != null
export const editorNuevo = (d, me) => puedeEditar(d, me) && !vistos(me.id).muneco

export function BotonEditor({ d, me, onOpen }) {
  if (!puedeEditar(d, me)) return null
  return (
    <button className="panel ed-abre" onClick={() => { marcar(me.id, 'muneco', 1); onOpen() }}>
      <Avatar name={me.name} emoji={me.emoji} size={50} mood="happy" />
      <span><b>Cambiar mi muñeco</b><small>Pelo, ojos, piel, gafas, ropa…</small></span><Pin n={d.yo.saldo} />
    </button>
  )
}

// En la sección de lujo de la tienda: los atuendos caros, que se prueban y se compran en el editor
export function BotonAtuendos({ d, me, onOpen }) {
  const key = faceKey(me.name), ids = key ? opciones(key, 'ropa').filter((id) => esLujo(id) && d.items[id]) : []
  if (!ids.length || !puedeEditar(d, me)) return null
  return (
    <button className="ed-atuendos" onClick={onOpen}>
      <b>Atuendos de lujo</b><span>{ids.map((id) => <img key={id} src={munecoSrc(key, 'happy', { ...suyo(d.looks[me.name]), ropacol: null, ropa: id })} alt="" draggable={false} />)}</span><small>Desde {Math.min(...ids.map((id) => d.items[id]))} piñitas. Toca para probártelos</small>
    </button>
  )
}

const suyo = (look) => Object.fromEntries(Object.keys(HUECOS).filter((h) => look?.[h]).map((h) => [h, look[h]]))
const opciones = (key, h) => Object.keys(HUECOS[h].items).filter((k) => k !== 'nada' || deSerie(key, h)).map((k) => `${h}-${k}`)

// Editor del muñeco: se prueba todo lo que se quiera y se paga al final solo lo que aún no es de uno.
export default function Editor({ A, me, d, reload, onClose, inicio = 'pelo' }) {
  const key = faceKey(me.name), mine = useMemo(() => suyo(d.looks[me.name]), [d.looks, me.name])
  const [draft, setDraft] = useState(mine)
  const [tab, setTab] = useState(inicio)
  const [busy, setBusy] = useState(false)
  useOcupado(true)
  const falta = Object.values(draft).filter((id) => id && !d.tengo.includes(id) && d.items[id] > 0), total = falta.reduce((a, id) => a + d.items[id], 0)
  const cambia = Object.keys(HUECOS).some((h) => (draft[h] || null) !== (mine[h] || null))
  const worn = d.looks[me.name] || {}
  const cerrada = (id) => !!id && d.items[id] == null // dibujada, pero aún sin estrenar
  const pon = (h, id) => { sfx.tap(); setDraft(({ [h]: _, ...r }) => (id ? { ...r, [h]: id } : r)) }

  function azar() { // una combinación al azar que se pueda pagar
    let queda = d.yo.saldo; const out = {}
    for (const h of Object.keys(HUECOS).sort(() => Math.random() - 0.5)) {
      if (Math.random() < (h === 'piel' || h === 'barba' ? 0.8 : 0.35) || (h === 'compcol' && !llevaComp(key, out))) continue
      const o = opciones(key, h).filter((id) => !cerrada(id)).filter((id) => d.tengo.includes(id) || (d.items[id] <= queda && !esLujo(id) && !esAnyo(id))), id = o[Math.floor(Math.random() * o.length)]
      if (id) { out[h] = id; if (!d.tengo.includes(id)) queda -= d.items[id] }
    }
    sfx.star(); setDraft(out)
  }
  async function guardar() {
    if (total && !(await ask(`¿Compras ${falta.map((id) => `«${piezaDe(id).name}»`).join(', ')} por ${total} piñitas? Te quedarán ${d.yo.saldo - total}. Es tuyo para siempre.`, { ok: 'Comprar' }))) return
    setBusy(true)
    try { await A.saveLook(draft); sfx.star(); await reload(); onClose() } catch (e) { notify(e.message); await reload(); setBusy(false) }
  }
  async function salir() { if (busy) return; if (!cambia || (await ask('Has cambiado cosas y no las has guardado. ¿Sales igualmente?', { ok: 'Salir', cancel: 'Seguir aquí' }))) onClose() }

  return (
    <div className="ed" role="dialog" aria-modal="true" aria-label="Cambiar mi muñeco">
      <div className="ed-top"><button className="ed-x" onClick={salir} aria-label="Cerrar">✕</button><b>Mi muñeco</b><Pin n={d.yo.saldo} /></div>
      <div className="ed-foto">
        <Muneco name={me.name} look={draft} />
        <div className="ed-lado">
          <div><Avatar name={me.name} emoji={me.emoji} size={56} look={{ ...worn, broma: null, ...Object.fromEntries(Object.keys(HUECOS).map((h) => [h, draft[h]])) }} /><small>{worn.gorro ? 'Con tu gorro de la tienda' : 'En el ranking y el muro'}</small></div>
          <div className="ed-bts"><button onClick={azar} disabled={busy}>🎲 Al azar</button><button onClick={() => { sfx.tap(); setDraft(mine) }} disabled={busy || !cambia}>↩️ Deshacer</button></div>
        </div>
      </div>
      <div className="ed-tabs">{APARTADOS.map(([k, i, l]) => <button key={k} className={tab === k ? 'on' : ''} aria-pressed={tab === k} onClick={() => setTab(k)}><i>{i}</i>{l}</button>)}</div>
      <div className="ed-lista" key={tab}>
        {(tab !== 'ropa' ? APARTADOS.find(([k]) => k === tab)[3] : inicio === 'ropa' ? ['lujo', 'anyo', 'ropacol', 'ropa'] : ['anyo', 'ropacol', 'ropa', 'lujo']).map((s) => {
          const lujo = s === 'lujo', anyo = s === 'anyo', h = lujo || anyo ? 'ropa' : s
          if (h === 'compcol' && !llevaComp(key, draft)) return null
          const todas = opciones(key, h).filter((id) => esLujo(id) === lujo && esAnyo(id) === anyo && (!esGanada(id) || d.tengo.includes(id)) && (!anyo || (d.items[id] != null && (enVenta(id) || d.tengo.includes(id))))), op = [...(lujo || anyo ? [] : [null]), ...todas.filter((id) => !cerrada(id)), ...todas.filter(cerrada)], S = HUECOS[h], cerca = h === 'ojos' || h === 'gafas'
          if (anyo && !todas.length) return null
          return (
            <section key={s}>
              <h3>{lujo ? '💎 Atuendos de lujo' : anyo ? '🎆 Colección 2027' : S.name}</h3>
              <div className={S.color ? 'ed-cols' : `ed-piezas ${lujo || anyo ? 'lujo' : ''}`}>
                {op.map((id) => {
                  if (cerrada(id)) return <button key={id} className="cerrada" disabled aria-label="Bloqueado, próximamente">{S.color ? <i>🔒</i> : <><img src={munecoSrc(key, 'happy', { ...draft, [h]: id }, cerca)} alt="" draggable={false} /><i>🔒</i><b>???</b></>}<em>Pronto</em></button>
                  const on = (draft[h] || null) === id, has = !id || d.tengo.includes(id), p = piezaDe(id), name = p?.name || 'El de siempre'
                  return (
                    <button key={id || 'serie'} className={`${on ? 'sel' : ''} ${id && has ? 'has' : ''}`} aria-pressed={on} aria-label={`${name}${!has && d.items[id] ? `, ${d.items[id]} piñitas` : ''}`} onClick={() => pon(h, id)}>
                      {S.color ? <i style={id ? { background: muestra(p.k) } : undefined} className={id ? '' : 'serie'} /> : <img src={munecoSrc(key, 'happy', { ...draft, [h]: id }, cerca)} alt="" draggable={false} />}
                      {!S.color && <b>{name}</b>}
                      {!id ? <em>{S.color ? 'El mío' : 'De serie'}</em> : has ? <em>Tuyo</em> : d.items[id] ? <Pin n={d.items[id]} /> : <em>Gratis</em>}
                    </button>
                  )
                })}
              </div>
            </section>
          )
        })}
      </div>
      <div className="ed-pie">
        <button className="cs-go" disabled={busy || !cambia || total > d.yo.saldo} onClick={guardar}>
          {!cambia ? 'Toca algo para probártelo' : total > d.yo.saldo ? `Te faltan ${total - d.yo.saldo} piñitas` : total ? <>Comprar por {total}<small>{falta.length === 1 ? piezaDe(falta[0]).name : `${falta.length} cosas nuevas`}, para siempre</small></> : 'Guardar'}
        </button>
      </div>
    </div>
  )
}
