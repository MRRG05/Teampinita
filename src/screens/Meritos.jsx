import { useEffect, useState } from 'react'
import { Avatar, Muneco, Titulo } from '../caras'
import { MERITOS, corto, marcar, piezasDe, quien, vistos } from '../casino'
import { fanfarria } from '../fanfarria'
import { sfx } from '../games/sfx'
import { Titulo as Letras } from '../games/portada'
import { medallaSrc } from '../meritosArt'
import { useOcupado } from '../ui'
import { LLUVIA, libre } from './AnuncioCasino'
import { Pin } from './CasinoHoy'

const CLAVES = Object.keys(MERITOS)
export const tieneMerito = (d, k) => piezasDe(k).every((id) => d.tengo.includes(id))
export const lookMerito = (k) => ({ ...MERITOS[k].piezas, ...(MERITOS[k].piezas.ropa ? { ropacol: null } : {}) }) // el barril, con su color de barril
const nombres = (d, ids) => ids.map((id) => corto(quien(d, id).name)).join(' y ')
const Marca = ({ k, n }) => (MERITOS[k].dinero ? <Pin n={n} sign /> : <b>{n} {n === 1 ? 'partida' : 'partidas'}</b>)

// Cómo va un mérito: quién va delante y cómo voy yo. Los de la liga no se cuentan hasta la gala final
function Van({ d, k, x, cerrado }) {
  const M = MERITOS[k]
  if (cerrado) return <p className="mr-van">{x?.top?.length ? <><span className="mr-caras">{x.top.slice(0, 5).map((t) => { const p = quien(d, t.id); return <Avatar key={t.id} name={p.name} emoji={p.emoji} size={30} /> })}</span><span>{x.top.length > 5 ? `Lo tienen ${x.top.length} personas` : <>Para <b>{nombres(d, x.top.map((t) => t.id))}</b></>}</span></> : 'Se ha quedado sin dueño'}</p>
  if (M.liga) return <p className="mr-van secreto">Se sabrá en la gala final</p>
  if (k === 'pleno') return x ? <p className="mr-van">{x.yo >= x.de ? <span>Vas perfecto: <b>{x.yo} de {x.de}</b></span> : <span>Llevas <b>{x.yo} de {x.de}</b>. {x.puede ? 'Con el comodín aún llegas.' : 'Este año ya no llegas.'}</span>}</p> : null
  if (!x?.top?.length) return <p className="mr-van secreto">Aún no lo tiene nadie</p>
  const lider = x.top[0], mio = x.top.some((t) => t.id === d.me)
  return (
    <p className="mr-van">
      <span className="mr-caras">{x.top.slice(0, 3).map((t) => { const p = quien(d, t.id); return <Avatar key={t.id} name={p.name} emoji={p.emoji} size={30} /> })}</span>
      <span>{mio ? <b>Vas delante</b> : <>Va delante <b>{nombres(d, x.top.map((t) => t.id))}</b></>} <Marca k={k} n={lider.n} /></span>
      {!mio && x.yo != null && <small>Tú, <Marca k={k} n={x.yo} /></small>}
    </p>
  )
}

// La sección «Se ganan» de la tienda. Tocar uno lo prueba arriba, en el probador
export default function Meritos({ A, d, me, sel, onSel }) {
  const [m, setM] = useState(null), [mal, setMal] = useState(false)
  useEffect(() => { let vivo = true; A.meritos().then((x) => vivo && setM(x)).catch(() => vivo && setMal(true)); return () => { vivo = false } }, [A])
  const dd = { ...d, me: me.id }
  return (
    <>
      <p className="mr-intro">{m?.cerrado ? 'Ya tienen dueño. Nadie más podrá llevarlos.' : 'Esto no se compra: se gana. Hasta la gala final del 6 de enero puede cambiar de manos.'}</p>
      {mal && <p className="hint">No se ha podido mirar quién va delante. Prueba dentro de un rato.</p>}
      <div className="mr-lista">
        {CLAVES.map((k) => {
          const M = MERITOS[k], mio = tieneMerito(d, k)
          return (
            <button key={k} className={`${sel === k ? 'sel' : ''} ${mio ? 'has' : ''} m-${k}`} aria-pressed={sel === k} onClick={() => { sfx.tap(); onSel(sel === k ? null : k) }}>
              <img src={medallaSrc(k)} alt="" />
              <span className="mr-t"><b>{M.name}</b><small>{M.como}</small></span>
              <Titulo k={M.piezas.titulo} />
              {m && <Van d={dd} k={k} x={m.m[k]} cerrado={m.cerrado} />}
            </button>
          )
        })}
      </div>
    </>
  )
}

// La entrega: a quien le ha tocado algo se lo pone delante la siguiente vez que abre la app. Una vez por premio y móvil, y nunca encima de otra cosa
export function MeritoGanado({ A, d, me, pausa, reload, prueba }) {
  const [cola, setCola] = useState(() => prueba || null), [busy, setBusy] = useState(false)
  const nuevos = d && !prueba ? CLAVES.filter((k) => tieneMerito(d, k) && !(vistos(me.id).meritos || []).includes(k)) : []
  const toca = !!nuevos.length && !cola && !pausa
  useEffect(() => {
    if (!toca) return
    const i = setInterval(() => { if (libre()) { setCola(nuevos); fanfarria.tachan(true) } }, 1200)
    return () => clearInterval(i)
  }, [toca])
  useOcupado(!!cola?.length)
  if (!cola?.length) return null
  const k = cola[0], M = MERITOS[k]
  const sigue = () => { marcar(me.id, 'meritos', [...new Set([...(vistos(me.id).meritos || []), k])]); setBusy(false); setCola(cola.slice(1)); if (cola.length > 1) fanfarria.tachan(true) }
  async function poner() {
    setBusy(true)
    try { for (const [h, id] of Object.entries(M.piezas)) await A.wear(h, id); sfx.star() } catch { /* se lo puede poner luego desde la tienda */ }
    await reload?.(); sigue()
  }
  return (
    <div className={`an gn-an mr-an m-${k}`} role="dialog" aria-modal="true" aria-label="Has ganado un premio">
      <div className="an-lluvia" aria-hidden="true">{LLUVIA.map((s, i) => <img key={i} src={medallaSrc(k)} alt="" style={s} />)}</div>
      <div className="an-in" key={k}>
        <p className="an-pre">{k === 'ruina' ? `${corto(me.name)}, alguien tenía que ser` : `${corto(me.name)}, esto es tuyo`}</p>
        <Letras text={k === 'ruina' ? 'RUINA ILUSTRE' : 'TE LO HAS GANADO'} />
        <div className="mr-foto"><i aria-hidden="true" /><Muneco name={me.name} look={{ ...(d?.looks?.[me.name] || {}), broma: null, gorro: null, trono: null, marco: null, ...lookMerito(k) }} />{M.piezas.marco && <Avatar name={me.name} emoji={me.emoji} size={92} look={{ ...(d?.looks?.[me.name] || {}), broma: null, gorro: null, ...lookMerito(k) }} />}</div>
        <p className="mr-lleva"><b>{corto(me.name)}</b><Titulo k={M.piezas.titulo} /></p>
        <p className="mr-por">{M.name}: {M.como[0].toLowerCase() + M.como.slice(1)}.</p>
        <p className="an-nota">No se vende: solo lo lleva quien lo ha ganado. Lo tienes en la tienda, en «Se ganan».</p>
      </div>
      <div className="an-pie"><button className="cs-go" disabled={busy} onClick={poner}>{busy ? 'Un momento…' : 'Ponérmelo'}</button><button className="rl-otra" disabled={busy} onClick={sigue}>{cola.length > 1 ? 'Ver el siguiente' : 'Luego'}</button></div>
    </div>
  )
}
