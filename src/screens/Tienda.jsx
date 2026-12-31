import { Fragment, useEffect, useRef, useState } from 'react'
import { Avatar, Muneco, Titulo, faceKey, faceSrc } from '../caras'
import { sfx } from '../games/sfx'
import { ANYO, ANYO_GRUPOS, GANADO, LUCE, LUJO, MERITOS, TIENDA, corto, enVenta } from '../casino'
import { bromaDe } from '../looks'
import { ALFOMBRA, simboloSrc, tronoSrc } from '../tiendaArt'
import { ask, notify, useOcupado } from '../ui'
import { Pin } from './CasinoHoy'
import Editor, { BotonAtuendos, BotonEditor } from './Editor'
import { Abanico } from './Barajas'
import { Caras } from './Casino'
import Meritos, { lookMerito, tieneMerito } from './Meritos'
import Lamina, { Moneda } from './Lamina'
import { Vitrina } from './Piezas'
import { Tapete } from './Poker'

const AJEDREZ = ['piezas', 'tablero'], TABLERO = [...'rnbqkpPKQBNR']
// Tienda: todo es de adorno. Tocar algo lo prueba en el probador; se compra desde ahí.
export default function Tienda({ A, me, d, reload, victima: name, editor: abierto = false, seccion }) {
  const hayAnyo = Object.keys(ANYO).some((k) => d.items[k] != null && enVenta(k))
  const [kind, setKind] = useState((seccion !== 'anyo' && seccion) || (name ? 'broma' : hayAnyo ? 'anyo' : 'lujo'))
  const [sel, setSel] = useState(null)
  const hayMeritos = d.items['t-campeon'] != null && !!A.meritos
  const [victima, setVictima] = useState(() => d.gente.find((p) => p.name === name)?.id || null)
  const [busy, setBusy] = useState(false)
  const [editor, setEditor] = useState(abierto)
  useOcupado(!!sel || busy)
  const prob = useRef(null)
  useEffect(() => { if (seccion) { prob.current.scrollIntoView({ block: 'start' }); const c = prob.current.querySelector('.chip.sel'); c.parentNode.scrollLeft = c.offsetLeft - 60 } }, [])
  const mine = d.looks[me.name] || {}, sucio = bromaDe(mine)
  const merito = kind === 'merito', M = merito && MERITOS[sel], esBroma = kind === 'broma', lujo = kind === 'lujo', anyo = kind === 'anyo', hueco = lujo ? LUJO[sel] : anyo ? ANYO[sel] : kind, price = sel && d.items[sel], owned = sel && (merito ? tieneMerito(d, sel) : d.tengo.includes(sel)), worn = sel && (M ? Object.entries(M.piezas).every(([h, id]) => mine[h] === id) : mine[hueco] === sel)
  const v = victima && d.gente.find((p) => p.id === victima)
  const look = esBroma ? { ...(v && d.looks[v.name]), broma: sel ? { item: sel, hasta: '2100-01-01' } : null } : { ...mine, broma: null, ...(M ? { ...(M.piezas.marco ? {} : { marco: null }), ...lookMerito(sel) } : sel ? { [hueco]: sel } : {}) }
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
  return (
    <>
      {sucio && <div className="panel cs-sucio"><Avatar name={me.name} emoji={me.emoji} size={52} /><span><b>{corto(sucio.de)} te ha dejado así</b><small>Se quita solo en 24 horas, o pagando.</small></span><button className="btn small primary" disabled={busy} onClick={() => run(() => A.buy('limpiar'), () => sfx.splash())}>Limpiarme · {d.items.limpiar}</button></div>}
      <BotonEditor d={d} me={me} onOpen={() => setEditor(true)} />
      {editor && <Editor A={A} me={me} d={d} reload={reload} inicio={editor === 'ropa' ? 'ropa' : undefined} onClose={() => setEditor(false)} />}
      <div className="cs-prob" ref={prob}>
        <div className="cs-secs">{Object.entries(TIENDA).filter(([k]) => (k !== 'anyo' || hayAnyo) && (k !== 'merito' || hayMeritos) && (k !== 'moneda' || d.rasca != null) && (!AJEDREZ.includes(k) || d.ajedrez)).map(([k, x]) => <button key={k} className={`chip ${kind === k ? 'sel' : ''}`} aria-pressed={kind === k} onClick={() => { setKind(k); setSel(null) }}>{x.icon} {x.name}</button>)}</div>
        {hueco === 'moneda' ? <div className="cs-rasca"><Lamina key={`${sel}${mine.moneda}`} moneda={sel || mine.moneda} me={me}><div className="rc-casillas">{['pina', 'estrella', 'regalo'].map((k) => <span key={k} className="rc-c"><img src={simboloSrc(k)} alt="" /></span>)}</div></Lamina><p>Pruébala: rasca las bolas. Solo cambia el dibujo; los premios son los mismos.</p></div>
          : hueco === 'baraja' ? <div className="cs-mesa baraja"><Abanico b={sel || mine.baraja} cartas={[null, 24, 36, 48, 12]} /><small>{sel || mine.baraja ? 'Solo la ves tú, en el póker y el blackjack' : 'Ahora juegas con la de cada mesa'}</small></div>
          : AJEDREZ.includes(kind) ? <div className="cs-ajedrez"><Vitrina juego={kind === 'piezas' && sel ? sel : mine.piezas} tabla={kind === 'tablero' && sel ? sel : mine.tablero} name={me.name} L={TABLERO} cols={6} /><small>{kind === 'piezas' ? 'Tu rival también las verá así' : 'Este solo lo ves tú, en el ajedrez'}</small></div>
          : sel === 'tapete' || sel === 'alfombra' ? <div className={`cs-mesa ${sel}`}><Tapete de={sel === 'tapete' ? me.name : null} siempre /><span className="cs-silla"><Avatar name={me.name} emoji={me.emoji} size={46} /><span className={`pk-placa ${sel === 'alfombra' ? 'vip' : ''}`}><b>{corto(me.name)}</b><span>200</span></span></span>{sel === 'alfombra' && <div key={sel} className="fx-cartel gala"><b>¡Abran paso a {corto(me.name)}!</b></div>}</div> : <>
        <div className="cs-espejo">
          {faceSrc(shown.name) ? <Muneco name={shown.name} look={look} /> : <Avatar name={shown.name} emoji={shown.emoji} size={92} look={look} />}
        </div>
        <div className="cs-prueba">
          <div className={`msg mine mb-${look.muro || 'no'}`}>
            <div className="msg-who">{corto(shown.name)}<Titulo k={look.titulo} /></div>
            <div className="msg-body">{esBroma ? (sel ? '¿Quién ha sido? 😡' : 'Hoy tengo una cara estupenda') : 'Mirad qué pintaza llevo 😎'}</div>
          </div>
          <div className="cs-mini"><Avatar name={shown.name} emoji={shown.emoji} size={40} look={look} badge /><Avatar name={shown.name} emoji={shown.emoji} size={28} look={look} /><small>Así saldrá en el ranking y el muro</small></div>
        </div></>}
        <div className="cs-pie">
          {!sel ? <p>{esBroma ? 'Elige una broma y a quién se la gastas' : kind === 'moneda' ? 'Toca una moneda para probarla' : kind === 'baraja' ? 'Toca una baraja para verla' : AJEDREZ.includes(kind) ? 'Toca para verlo en el tablero' : merito ? 'Toca un premio para ver cómo te quedaría' : anyo ? 'Solo hasta el 6 de enero a las 22:00. Lo que compres es tuyo para siempre' : lujo ? 'Para quien sepa ahorrar. Toca algo para verlo puesto' : 'Toca algo para probártelo'}</p>
            : merito ? (owned ? <button className="cs-go alt" disabled={busy} onClick={() => run(async () => { for (const [h, id] of Object.entries(M.piezas)) await A.wear(h, worn ? null : id) }, () => sfx.tap())}>{worn ? 'Quitármelo' : 'Ponérmelo'}</button> : <p className="mr-pie">🔒 {M.trae}{M.min && <small>{M.min}</small>}</p>)
            : esBroma ? <button className="cs-go" disabled={busy || !v || price > d.yo.saldo} onClick={buy}>{!v ? 'Elige a la víctima abajo' : price > d.yo.saldo ? `Te faltan ${price - d.yo.saldo} piñitas` : `Gastársela a ${corto(v.name)} · ${price}`}</button>
              : owned ? <button className="cs-go alt" disabled={busy} onClick={() => run(() => A.wear(hueco, worn ? null : sel), () => sfx.tap())}>{hueco === 'moneda' ? (worn ? 'Volver a la piñita' : 'Rascar con esta') : hueco === 'baraja' ? (worn ? 'Volver a la de la mesa' : 'Jugar con esta') : kind === 'piezas' ? (worn ? 'Volver a las de la casa' : 'Jugar con estas') : kind === 'tablero' ? (worn ? 'Volver al de madera' : 'Jugar en este') : hueco === 'tapete' || hueco === 'entrada' ? (worn ? 'Dejar de usarlo' : 'Usarlo') : worn ? 'Quitármelo' : 'Ponérmelo'}</button>
                : <button className="cs-go" disabled={busy || price > d.yo.saldo} onClick={buy}>{price > d.yo.saldo ? `Te faltan ${price - d.yo.saldo} piñitas` : `Comprar por ${price}`}</button>}
        </div>
      </div>
      <div className="panel">
        {lujo && <BotonAtuendos d={d} me={me} onOpen={() => setEditor('ropa')} />}
        {merito ? <Meritos A={A} d={d} me={me} sel={sel} onSel={setSel} /> : (anyo ? ANYO_GRUPOS : [[null]]).map(([titulo, huecos]) => <Fragment key={titulo}>
        {titulo && <h3 className="cs-grupo">{titulo}</h3>}
        <div className={`cs-items ${kind}`}>
          {Object.entries(TIENDA[kind].items).filter(([k]) => (!huecos || huecos.includes(ANYO[k])) && d.items[k] != null && (d.tengo.includes(k) || (!GANADO.includes(k) && enVenta(k))) && (ANYO[k] !== 'ropa' || faceKey(me.name)) && (ANYO[k] !== 'moneda' || d.rasca != null)).sort((a, b) => d.items[a[0]] - d.items[b[0]]).map(([k, name]) => {
            const has = d.tengo.includes(k), h = lujo ? LUJO[k] : anyo ? ANYO[k] : kind
            return (
              <button key={k} className={`${sel === k ? 'sel' : ''} ${has ? 'has' : ''}`} aria-pressed={sel === k} onClick={() => { sfx.tap(); setSel(sel === k ? null : k) }}>
                {h === 'moneda' ? <Moneda k={k} name={me.name} emoji={me.emoji} /> : h === 'baraja' ? <Abanico b={k} /> : AJEDREZ.includes(kind) ? <Vitrina juego={kind === 'piezas' ? k : mine.piezas} tabla={kind === 'tablero' ? k : mine.tablero} name={me.name} /> : h === 'tapete' ? <span className="cs-ov"><Tapete de={me.name} siempre /></span> : h === 'entrada' || (h === 'trono' && !anyo) ? <img src={h === 'trono' ? tronoSrc(k) : ALFOMBRA} alt="" /> : (lujo || anyo) && h === 'titulo' ? <Titulo k={k} /> : h === 'muro' ? <span className={`msg mb-${k}`}>¡Os reviento!</span>
                  : anyo && ['gorro', 'ropa', 'trono'].includes(h) && faceKey(me.name) ? <Muneco name={me.name} look={{ ...mine, gorro: null, trono: null, broma: null, ...(h === 'ropa' ? { ropacol: null } : {}), [h]: k }} />
                  : h !== 'titulo' && <Avatar name={me.name} emoji={me.emoji} size={54} look={{ ...mine, gorro: null, marco: null, broma: esBroma ? { item: k, hasta: '2100-01-01' } : null, ...(esBroma ? {} : { [h]: k }) }} />}
                {!(anyo && h === 'titulo') && <b>{name}</b>}{(lujo || anyo) && LUCE[k] && <small>{LUCE[k]}</small>}
                {mine[h] === k ? <em className="on">{['moneda', 'tapete', 'entrada', 'baraja', ...AJEDREZ].includes(h) ? 'En uso' : 'Puesto'}</em> : has ? <em>Tuyo</em> : <Pin n={d.items[k]} />}
              </button>
            )
          })}
        </div></Fragment>)}
        {anyo && d.items.corchazo != null && <button className="ed-atuendos bromita" onClick={() => { sfx.tap(); setKind('broma'); setSel('corchazo'); setTimeout(() => prob.current?.parentNode.querySelector('.ed-abre, .cs-prob').scrollIntoView({ block: 'start' }), 60) }}><b>Y una broma nueva</b><small>Corchazo en el ojo, por {d.items.corchazo} piñitas. Toca y elige a quién</small></button>}
        {esBroma && <><h3>¿A quién?</h3><Caras d={d} off={[me.id]} sel={victima ? [victima] : []} onPick={(id) => setVictima(victima === id ? null : id)} /><p className="hint">Máximo 3 bromas cada 24 horas. Si alguien ya llevaba una, la tuya la tapa.</p></>}
      </div>
    </>
  )
}
