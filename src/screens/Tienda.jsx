import { useState } from 'react'
import { Avatar, Muneco, faceSrc } from '../caras'
import { sfx } from '../games/sfx'
import { TIENDA, corto, tituloDe } from '../casino'
import { bromaDe } from '../looks'
import { ask, notify, useOcupado } from '../ui'
import { Pin } from './CasinoHoy'
import Editor, { BotonEditor } from './Editor'
import { Caras } from './Casino'

// Tienda: todo es de adorno. Tocar algo lo prueba en el probador; se compra desde ahí.
export default function Tienda({ A, me, d, reload, victima: name, editor: abierto = false }) {
  const [kind, setKind] = useState(name ? 'broma' : 'gorro')
  const [sel, setSel] = useState(null)
  const [victima, setVictima] = useState(() => d.gente.find((p) => p.name === name)?.id || null)
  const [busy, setBusy] = useState(false)
  const [editor, setEditor] = useState(abierto)
  useOcupado(!!sel || busy)
  const mine = d.looks[me.name] || {}, sucio = bromaDe(mine)
  const esBroma = kind === 'broma', price = sel && d.items[sel], owned = sel && d.tengo.includes(sel), worn = sel && mine[kind] === sel
  const v = victima && d.gente.find((p) => p.id === victima)
  const look = esBroma ? { ...(v && d.looks[v.name]), broma: sel ? { item: sel, hasta: '2100-01-01' } : null } : { ...mine, broma: null, ...(sel ? { [kind]: sel } : {}) }
  const shown = esBroma && v ? v : me
  const run = async (f, ok) => { setBusy(true); try { await f(); ok?.() } catch (e) { notify(e.message) } await reload(); setBusy(false) }
  async function buy() {
    if (esBroma) {
      if (!(await ask(`¿${TIENDA.broma.items[sel]} para ${corto(v.name)} por ${price} piñitas? Lo llevará 24 horas y sabrá que has sido tú.`, { ok: '¡Toma!' }))) return
      return run(() => A.buy(sel, v.id), () => { sfx.splash(); notify(`Hecho. ${corto(v.name)} se va a enterar en cuanto entre. 😈`); setSel(null); setVictima(null) })
    }
    if (!(await ask(`¿Compras «${TIENDA[kind].items[sel]}» por ${price} piñitas?`, { ok: 'Comprar' }))) return
    run(() => A.buy(sel), () => sfx.star())
  }
  const titulo = tituloDe(look.titulo)
  return (
    <>
      {sucio && <div className="panel cs-sucio"><Avatar name={me.name} emoji={me.emoji} size={52} /><span><b>{corto(sucio.de)} te ha dejado así</b><small>Se quita solo en 24 horas, o pagando.</small></span><button className="btn small primary" disabled={busy} onClick={() => run(() => A.buy('limpiar'), () => sfx.splash())}>Limpiarme · {d.items.limpiar}</button></div>}
      <BotonEditor d={d} me={me} onOpen={() => setEditor(true)} />
      {editor && <Editor A={A} me={me} d={d} reload={reload} onClose={() => setEditor(false)} />}
      <div className="cs-prob">
        <div className="cs-secs">{Object.entries(TIENDA).map(([k, x]) => <button key={k} className={`chip ${kind === k ? 'sel' : ''}`} aria-pressed={kind === k} onClick={() => { setKind(k); setSel(null) }}>{x.icon} {x.name}</button>)}</div>
        <div className="cs-espejo">
          {faceSrc(shown.name) ? <Muneco name={shown.name} look={look} /> : <Avatar name={shown.name} emoji={shown.emoji} size={92} look={look} />}
        </div>
        <div className="cs-prueba">
          <div className={`msg mine mb-${look.muro || 'no'}`}>
            <div className="msg-who">{corto(shown.name)}{titulo && <small className="mote">{titulo}</small>}</div>
            <div className="msg-body">{esBroma ? (sel ? '¿Quién ha sido? 😡' : 'Hoy tengo una cara estupenda') : 'Mirad qué pintaza llevo 😎'}</div>
          </div>
          <div className="cs-mini"><Avatar name={shown.name} emoji={shown.emoji} size={40} look={look} badge /><Avatar name={shown.name} emoji={shown.emoji} size={28} look={look} /><small>Así saldrá en el ranking y el muro</small></div>
        </div>
        <div className="cs-pie">
          {!sel ? <p>{esBroma ? 'Elige una broma y a quién se la gastas' : 'Toca algo para probártelo'}</p>
            : esBroma ? <button className="cs-go" disabled={busy || !v || price > d.yo.saldo} onClick={buy}>{!v ? 'Elige a la víctima abajo' : price > d.yo.saldo ? `Te faltan ${price - d.yo.saldo} piñitas` : `Gastársela a ${corto(v.name)} · ${price}`}</button>
              : owned ? <button className="cs-go alt" disabled={busy} onClick={() => run(() => A.wear(kind, worn ? null : sel), () => sfx.tap())}>{worn ? 'Quitármelo' : 'Ponérmelo'}</button>
                : <button className="cs-go" disabled={busy || price > d.yo.saldo} onClick={buy}>{price > d.yo.saldo ? `Te faltan ${price - d.yo.saldo} piñitas` : `Comprar por ${price}`}</button>}
        </div>
      </div>
      <div className="panel">
        <div className={`cs-items ${kind}`}>
          {Object.entries(TIENDA[kind].items).map(([k, name]) => {
            const has = d.tengo.includes(k)
            return (
              <button key={k} className={`${sel === k ? 'sel' : ''} ${has ? 'has' : ''}`} aria-pressed={sel === k} onClick={() => { sfx.tap(); setSel(sel === k ? null : k) }}>
                {kind === 'muro' ? <span className={`msg mb-${k}`}>¡Os reviento!</span> : kind !== 'titulo' && <Avatar name={me.name} emoji={me.emoji} size={54} look={{ ...mine, gorro: null, marco: null, broma: esBroma ? { item: k, hasta: '2100-01-01' } : null, ...(esBroma ? {} : { [kind]: k }) }} />}
                <b>{name}</b>
                {mine[kind] === k ? <em className="on">Puesto</em> : has ? <em>Tuyo</em> : <Pin n={d.items[k]} />}
              </button>
            )
          })}
        </div>
        {esBroma && <><h3>¿A quién?</h3><Caras d={d} off={[me.id]} sel={victima ? [victima] : []} onPick={(id) => setVictima(victima === id ? null : id)} /><p className="hint">Máximo 3 bromas cada 24 horas. Si alguien ya llevaba una, la tuya la tapa.</p></>}
      </div>
    </>
  )
}
