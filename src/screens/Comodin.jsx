import { Suspense, useEffect, useState } from 'react'
import { MAXIMO, guarda, reenvia } from '../comodin'
import { COMODIN } from '../comodinArt'
import { gameFor } from '../games'
import { fanfarria } from '../fanfarria'
import { num } from '../marcas'
import { SinAtras, ask, notify, useOcupado, useWakeLock } from '../ui'
import { fmtShort } from '../util'
import { Pin } from './CasinoHoy'
import './comodin.css'

const pts = (n) => `${n} ${n === 1 ? 'punto' : 'puntos'}`
const titulo = (j) => j.title || gameFor(j.key, j.slot)?.name || 'Juego'

// Pantalla del comodín: uno gratis y otro comprado, para jugar lo que no se jugó o, con todo jugado, mejorar un juego
export default function Comodin({ A, reloadCasino, onClose, goSalon }) {
  const [x, setX] = useState(() => A.visto?.('get_comodin') || null)
  const [err, setErr] = useState('')
  const [playing, setPlaying] = useState(null)
  const [busy, setBusy] = useState(false)
  const [res, setRes] = useState(null)
  useWakeLock(!!playing)
  useOcupado(busy || !!res)
  const load = () => A.comodin().then((r) => { setX(r); setErr('') }).catch((e) => setErr(e.message))
  useEffect(() => { reenvia(A).finally(load) }, [])

  if (playing) {
    const G = playing.G
    return (
      <div className="playing">
        <SinAtras />
        <div className="playing-bar">🃏 Comodín · {playing.title}{A.ensayo && <button className="arc-exit" onClick={() => acaba(A.buena(playing.j))}>⏭ Acabar ya</button>}</div>
        <Suspense fallback={<div className="loading">Cargando juego…</div>}><G.C seed={playing.seed} theme={playing.theme} onFinish={acaba} /></Suspense>
      </div>
    )
  }
  if (err && !x) return <div className="panel err">{err} <button className="btn" onClick={load}>Reintentar</button></div>
  if (!x) return <div className="loading">Cargando…</div>
  if (!x.on) return <div className="panel center"><p>Ahora mismo no hay comodines.</p><button className="btn" onClick={onClose}>Volver</button></div>

  const mio = (j) => x.mios.find((c) => c.day === j.day && c.slot === j.slot)
  const libres = x.juegos.filter((j) => !mio(j)), faltan = libres.filter((j) => !j.jugado)
  const lista = x.precio == null ? [] : faltan.length ? faltan : libres.slice().sort((a, b) => a.puntos - b.puntos) // primero, donde más se puede ganar
  const llega = x.precio === 0 || x.saldo >= x.precio
  const intentos = faltan.length ? 3 : 1

  async function juega(j) {
    const c = mio(j), G = gameFor(j.key, j.slot), t = titulo(j)
    if (!G) return notify('Ese juego no se puede abrir. Cierra la app y vuelve a entrar.')
    const cuesta = x.precio ? `Te costará ${num(x.precio)} piñitas.` : 'Es tu comodín gratis.'
    const texto = c ? `Vas a gastar un intento de tu comodín en «${t}». No cierres la app hasta el final. ¿Vamos?`
      : j.jugado ? `Vas a gastar el comodín en «${t}». ${cuesta} Tienes un intento y solo cuenta si mejoras. No cierres la app hasta el final. ¿Vamos?`
        : `Vas a gastar el comodín en «${t}». ${cuesta} Tienes 3 intentos y vale el mejor. ¿Vamos?`
    if (!(await ask(texto, { ok: '¡Vamos!' }))) return
    setBusy(true)
    // el juego se descarga ANTES de gastar nada
    try { await G.C.preload?.() } catch { setBusy(false); return notify('No se ha podido cargar el juego. Revisa la conexión y vuelve a intentarlo (no has gastado nada).') }
    try { const r = await A.comodinEmpezar(j.day, j.slot, c ? 0 : x.precio); setRes(null); setPlaying({ ...r, G, j, title: t }); if (!c && x.precio) reloadCasino?.() }
    catch (e) { notify(e.message); load() } finally { setBusy(false) }
  }

  async function acaba(score) {
    const p = playing
    if (!p) return
    setPlaying(null); setBusy(true)
    const r = await guarda(A, p.play, score)
    setBusy(false)
    setRes({ ...(r || { red: true, score: Math.round(score) }), title: p.title, recupera: p.recupera })
    if (r?.pts > 0) fanfarria.tachan(true)
    load()
  }

  const fila = (j) => {
    const c = mio(j), G = gameFor(j.key, j.slot), sube = MAXIMO - j.puntos
    return (
      <button key={`${j.day}${j.slot}`} className="co-juego" disabled={busy || (!c && (!llega || !sube))} onClick={() => juega(j)}>
        <i>{G?.icon || '🎮'}</i>
        <span><b>{titulo(j)}</b><small>{fmtShort(j.day)} · {c ? `te ${c.quedan === 1 ? 'queda 1 intento' : `quedan ${c.quedan} intentos`}` : j.jugado ? `quedaste ${j.rnk}.º y sacaste ${pts(j.puntos)}` : 'no lo jugaste'}</small></span>
        <em>{c ? 'Seguir' : sube ? <>hasta<b>+{sube}</b></> : 'Al máximo'}</em>
      </button>
    )
  }
  const medias = x.juegos.filter((j) => mio(j)?.quedan > 0)

  return (
    <div className="co">
      <div className="co-top"><button className="btn small" onClick={onClose}>‹ Volver</button></div>
      <div className="co-hero">
        <h2>Comodín</h2>
        <p>{x.precio == null ? 'Ya has gastado los dos.' : faltan.length ? 'Recupera un juego que no pudiste jugar.' : 'Lo has jugado todo, así que puedes mejorar tu puntuación en un juego.'}</p>
        <div className="co-cartas">
          {[1, 2].map((n) => {
            const c = x.mios.find((m) => m.n === n), j = c && x.juegos.find((g) => g.day === c.day && g.slot === c.slot), toca = x.usados + 1 === n
            return (
              <div key={n} className={`co-carta ${c ? 'usada' : toca ? 'toca' : 'luego'}`}>
                <img src={COMODIN} alt="" />
                {c ? <><b>{c.mejor?.pts ? `+${c.mejor.pts}` : c.quedan ? 'A medias' : '+0'}</b><small>{j ? titulo(j) : 'Gastado'}</small>{c.mejor?.pts > 0 && <small>{c.sumado >= c.mejor.pts ? 'Ya está en el ranking' : 'Se suma en la gala'}</small>}</>
                  : n === 1 ? <><b>Gratis</b><small>Para todos</small></> : <><b><Pin n={x.caro} /></b><small>{toca ? `Tienes ${num(x.saldo)}` : 'Al gastar el gratis'}</small></>}
              </div>
            )
          })}
        </div>
      </div>

      {res && (
        <div className="panel result-pop" onClick={() => setRes(null)}>
          {res.error ? <><h2>No se ha guardado</h2><p>{res.error}</p></>
            : res.red ? <><h2>{num(res.score)} puntos</h2><p>No hay conexión y aún no se ha podido guardar. No cierres sesión: se enviará solo al abrir la app con internet.</p></>
              : <>
                <div className="co-mas">{res.pts > 0 ? `+${res.pts}` : '+0'}</div>
                <h2>{num(res.score)} en {res.title}</h2>
                <p>{res.pts > 0 ? `Con esa marca habrías quedado ${res.rnk}.º. ${res.mejor > res.pts ? `Te vale la mejor, que suma ${pts(res.mejor)}.` : res.pts === 1 ? 'Ese punto se suma en la gala de las 22:00.' : 'Esos puntos se suman en la gala de las 22:00.'}`
                  : `Esa marca habría sido un ${res.rnk}.º puesto y no mejora lo que tenías. Tus puntos se quedan igual.`}</p>
                {res.quedan > 0 && <p className="hint">Te {res.quedan === 1 ? 'queda 1 intento' : `quedan ${res.quedan} intentos`} con este comodín.</p>}
              </>}
          <button className="btn">Vale</button>
        </div>
      )}

      {medias.length > 0 && <div className="panel"><h3>Lo tienes a medias</h3><div className="co-lista">{medias.map(fila)}</div></div>}

      {x.precio != null ? (
        <div className="panel">
          <h3>{faltan.length ? 'Te falta por jugar' : 'Elige el juego que quieres mejorar'}</h3>
          {lista.length > 0 && <p className="co-nota">{intentos === 3 ? 'Tienes 3 intentos y vale el mejor.' : 'Tienes un solo intento.'} Puedes practicar antes todo lo que quieras en el <button className="co-link" onClick={goSalon}>Salón</button>.</p>}
          {!llega && <p className="co-aviso">Te faltan <Pin n={x.precio - x.saldo} /> para el segundo comodín.</p>}
          {lista.length ? <div className="co-lista">{lista.map(fila)}</div> : <p className="hint">Todavía no hay ningún juego que rehacer.</p>}
        </div>
      ) : null}

      <div className="panel rules">
        <h3>¿Cómo funciona?</h3>
        <p>Cada uno tiene un comodín gratis en toda la liga y puede comprar otro por {num(x.caro)} piñitas.</p>
        <p>Te llevas los puntos del puesto que habrías sacado aquel día con tu marca nueva. Si ya lo habías jugado, se suma solo la diferencia, y si sale peor no pierdes nada.</p>
        <p>A los demás no se les quita ni un punto ni un puesto de aquel día.</p>
        <p>Sirve para los días que ya han pasado por la gala. Se puede usar hasta el {new Date(x.hasta).toLocaleString('es-ES', { day: 'numeric', month: 'long', timeZone: 'Europe/Madrid' })} a las {new Date(x.hasta).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Madrid' })}.</p>
      </div>
    </div>
  )
}
