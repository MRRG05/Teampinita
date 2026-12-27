import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Avatar } from '../caras'
import { corto } from '../casino'
import Confeti from '../confeti'
import { fanfarria } from '../fanfarria'
import { MuteBtn, Titulo } from '../games/portada'
import { sfx } from '../games/sfx'
import { COL, FILA, TODAS, VECINAS, cerrados, guarda, guardado, leer, repetidas, resuelto, tiempo } from '../sudoku'
import { CORONA, PINA } from '../sudokuArt'
import { notify, useAtras, useOcupado, useWakeLock } from '../ui'
import { fmtLeft, fmtTime } from '../util'
import { Pin } from './CasinoHoy'
import './impostor.css'
import './sudoku.css'

const espera = (ms) => new Promise((ok) => setTimeout(ok, ms))

export default function Sudoku({ A, me, inicial, reloadCasino, onClose }) {
  const [x, setX] = useState(inicial), [juega, setJuega] = useState(false), [fin, setFin] = useState(null) // fin: lo que contesta el servidor al entregarlo
  const [busy, setBusy] = useState(false)
  const off = useRef(new Date(inicial.now) - Date.now()), vivo = useRef(true)
  const hora = useCallback(() => Date.now() + off.current, [])
  const pon = (r, t0) => { if (!vivo.current || !r?.on) return; off.current = new Date(r.now) - (t0 + Date.now()) / 2; setX(r) }
  const mira = useCallback(async () => { const t0 = Date.now(); try { pon(await A.sudoku(), t0) } catch {} }, [A])
  useEffect(() => { vivo.current = true; return () => { vivo.current = false } }, [])
  // El ranking se refresca mientras se mira, nunca durante la partida: si cambia el día a medias, se acaba el que se estaba haciendo
  useEffect(() => {
    if (juega) return
    const go = () => document.visibilityState === 'visible' && mira()
    go()
    const i = setInterval(go, 30000)
    document.addEventListener('visibilitychange', go)
    return () => { clearInterval(i); document.removeEventListener('visibilitychange', go) }
  }, [juega, mira])
  useEffect(() => { const y = document.body.style.overflow; document.body.style.overflow = 'hidden'; return () => { document.body.style.overflow = y } }, [])
  useOcupado(true)
  useAtras(true, () => (juega ? setJuega(false) : onClose()))

  const empezar = async () => {
    if (busy) return
    if (x.yo) { sfx.tap(); return setJuega(true) }
    setBusy(true)
    const t0 = Date.now()
    try { pon(await A.sudokuEmpezar(x.day), t0); sfx.go(); setFin(null); setJuega(true) } catch (e) { notify(e.message); mira() }
    setBusy(false)
  }
  const acabado = (r) => { setFin({ ...r, day: x.day }); setJuega(false); fanfarria.tachan(true); if (r.gana) reloadCasino?.() }
  return (
    <div className="im-show su-show" role="dialog" aria-modal="true" aria-label="Sudokupiña">
      {juega ? <Partida key={x.day} A={A} me={me} x={x} hora={hora} onFin={acabado} onSalir={() => { sfx.tap(); setJuega(false) }} />
        : <Portada me={me} x={x} hora={hora} fin={fin?.day === x.day ? fin : null} busy={busy} onJugar={empezar} onClose={onClose} />}
    </div>
  )
}

function Reloj({ desde, hora }) {
  const [, tic] = useState(0)
  useEffect(() => { const i = setInterval(() => tic((n) => n + 1), 500); return () => clearInterval(i) }, [])
  return tiempo(Math.max(0, Math.floor((hora() - new Date(desde)) / 1000)))
}

function Portada({ me, x, hora, fin, busy, onJugar, onClose }) {
  const [ver, setVer] = useState('hoy')
  const { yo } = x, hechos = x.hoy.filter((r) => r.secs != null), mio = hechos.find((r) => r.id === me.id), medias = yo && yo.secs == null
  const delante = mio && hechos.filter((r) => r.secs < mio.secs).pop(), queda = new Date(x.cierra) - hora()
  return (
    <>
      {fin && <Confeti power={150} rain={1.5} />}
      <div className="im-top"><button onClick={onClose} aria-label="Salir">✕</button><span /><MuteBtn className="im-mute" /></div>
      <div className="im-in">
        <div className="im-centro">
          <img className="su-pina" src={PINA} alt="" />
          <Titulo text="Sudokupiña" />
          {yo?.secs != null ? (
            <div className="su-hecho">
              <strong>{tiempo(yo.secs)}</strong>
              {mio && <p className="im-lema">{mio.puesto === 1 ? (hechos.some((r) => r.id !== me.id && r.puesto === 1) ? 'Compartes el primer puesto de hoy.' : 'Vas en cabeza hoy.') : `Vas ${mio.puesto}.º hoy, a ${tiempo(mio.secs - delante.secs)} de ${corto(delante.name)}.`}</p>}
              {fin?.gana > 0 && <p className="arc-gana"><Pin n={fin.gana} sign /> piñitas</p>}
              <p className="im-nota">El podio se cierra a las {fmtTime(x.cierra)}, cuando sale el sudoku nuevo.</p>
            </div>
          ) : !x.hay ? <p className="im-lema">Hoy no hay sudoku.</p> : (
            <>
              <p className="im-lema">{medias ? <>Lo tienes a medias. Llevas <Reloj desde={yo.desde} hora={hora} />.</> : 'Un sudoku al día. Gana quien antes lo acabe.'}</p>
              {!medias && (
                <ul className="im-caja su-reglas">
                  <li><i>⏱️</i>El reloj empieza al abrirlo y no se para aunque salgas. Ábrelo cuando tengas un rato.</li>
                  <li><i>✏️</i>Números del 1 al 9, sin repetir en ninguna fila, columna ni cuadro.</li>
                  <li><i>🙈</i>Es el mismo para todos, pero a cada uno le salen los números cambiados. Copiar no vale.</li>
                  <li><i>🍍</i>{x.premios.hecho} piñitas por acabarlo, y {x.premios.podio[0]}, {x.premios.podio[1]} y {x.premios.podio[2]} más para el podio. No da puntos de la liga.</li>
                </ul>
              )}
              {!medias && queda < 36e5 && <p className="im-nota su-prisa">Quedan {fmtLeft(queda)} para que se cierre el de hoy.</p>}
              <button className="cs-go" disabled={busy} onClick={onJugar}>{medias ? 'Seguir' : 'Empezar'}</button>
            </>
          )}
          <div className="im-caja">
            <div className="su-tabs">{[['hoy', 'Hoy'], ['general', 'General']].map(([k, t]) => <button key={k} className={ver === k ? 'on' : ''} aria-pressed={ver === k} onClick={() => { sfx.tap(); setVer(k) }}>{t}</button>)}</div>
            {ver === 'hoy' ? <Hoy me={me} x={x} /> : <General me={me} list={x.general} />}
          </div>
        </div>
      </div>
    </>
  )
}

const MEDALLA = ['🥇', '🥈', '🥉']
function Hoy({ me, x }) {
  return (
    <>
      {x.hoy.length ? (
        <ol className="su-rank">
          {x.hoy.map((r) => <li key={r.id} className={r.id === me.id ? 'yo' : ''}><em>{r.secs == null ? '' : MEDALLA[r.puesto - 1] || r.puesto}</em><Avatar name={r.name} emoji={r.emoji} size={32} /><b>{r.name}</b>{r.secs == null ? <small>Con ello…</small> : <strong>{tiempo(r.secs)}</strong>}</li>)}
        </ol>
      ) : <p className="im-nota">Nadie lo ha abierto todavía.</p>}
      {x.ayer && <p className="su-ayer"><span>Ayer</span>{x.ayer.map((r) => <span key={r.id}>{MEDALLA[r.puesto - 1]} {corto(r.name)} {tiempo(r.secs)}</span>)}</p>}
    </>
  )
}
function General({ me, list }) {
  if (!list.length) return <p className="im-nota">Se llena con el primer sudoku resuelto.</p>
  return (
    <>
      <table className="su-general">
        <thead><tr><th /><th>🥇</th><th>🥈</th><th>🥉</th><th>Hechos</th><th>Récord</th></tr></thead>
        <tbody>{list.map((r) => <tr key={r.id} className={r.id === me.id ? 'yo' : ''}><td><span><Avatar name={r.name} emoji={r.emoji} size={28} /><b>{corto(r.name)}</b></span></td><td>{r.oro || '·'}</td><td>{r.plata || '·'}</td><td>{r.bronce || '·'}</td><td>{r.hechos}</td><td>{tiempo(r.mejor)}</td></tr>)}</tbody>
      </table>
      <small>Manda quien más días gana. Las medallas de hoy se suman al cerrarse.</small>
    </>
  )
}

const BIT = (n) => 1 << n
function Partida({ A, me, x, hora, onFin, onSalir }) {
  const { pistas, desde } = x.yo, fija = useMemo(() => leer(pistas).map(Boolean), [pistas])
  const [t, setT] = useState(() => guardado(me.id, x.day, pistas)) // { g: números, notas }
  const [sel, setSel] = useState(null), [lapiz, setLapiz] = useState(false), [atras, setAtras] = useState([])
  const [brilla, setBrilla] = useState(null) // casillas que se acaban de completar: { n, casillas }
  const [envio, setEnvio] = useState('') // '', 'va' o 'mal' (sin conexión: se sigue intentando)
  const vivo = useRef(true), dentro = useRef(false)
  useWakeLock(true)
  useEffect(() => { vivo.current = true; return () => { vivo.current = false } }, [])
  const mal = useMemo(() => repetidas(t.g), [t.g]), listo = resuelto(t.g)
  const cuantos = useMemo(() => { const c = Array(10).fill(0); t.g.forEach((n) => c[n]++); return c }, [t.g])

  // Lleno y sin repetidos: se entrega solo. El tiempo lo pone el servidor, así que sin conexión se insiste enseguida
  useEffect(() => {
    if (!listo || dentro.current) return
    dentro.current = true
    ;(async () => {
      setEnvio('va')
      while (vivo.current) {
        try { const r = await A.sudokuAcabar(x.day, t.g.join('')); if (vivo.current) onFin(r); return } catch (e) {
          if (e.code === 'P0001') { setEnvio(''); dentro.current = false; notify(e.message); return }
          setEnvio('mal'); await espera(1500)
        }
      }
    })()
  }, [listo])

  const cambia = (n) => { setAtras((a) => [...a.slice(-199), t]); setT(n); guarda(me.id, x.day, pistas, n) }
  const pulsa = (n) => {
    if (envio) return
    if (sel == null || fija[sel]) return sfx.bad()
    const g = [...t.g], notas = [...t.notas]
    if (lapiz && n) { if (g[sel]) return sfx.bad(); notas[sel] ^= BIT(n); sfx.tap(); return cambia({ g, notas }) }
    if (!n && !g[sel] && !notas[sel]) return
    g[sel] = g[sel] === n ? 0 : n; notas[sel] = 0
    if (g[sel]) VECINAS[sel].forEach((j) => { notas[j] &= ~BIT(n) })
    cambia({ g, notas })
    const hay = g[sel] ? cerrados(g, sel) : []
    if (hay.length) { sfx.good(); setBrilla({ n: (brilla?.n || 0) + 1, desde: sel, casillas: new Set(hay.flat()) }) } else if (g[sel] && VECINAS[sel].some((j) => g[j] === n)) sfx.bad(); else sfx.flip()
  }
  const deshacer = () => { if (envio || !atras.length) return; sfx.tap(); const n = atras[atras.length - 1]; setAtras(atras.slice(0, -1)); setT(n); guarda(me.id, x.day, pistas, n) }
  // Con teclado, en el ordenador
  const tecla = useRef(); tecla.current = (e) => {
    if (e.ctrlKey || e.metaKey) { if (e.key === 'z') { e.preventDefault(); deshacer() } return }
    const d = { ArrowUp: -9, ArrowDown: 9, ArrowLeft: -1, ArrowRight: 1 }[e.key]
    if (/^[1-9]$/.test(e.key)) pulsa(+e.key)
    else if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') pulsa(0)
    else if (d) { e.preventDefault(); setSel((s) => { if (s == null) return 40; const k = s + d; return k < 0 || k > 80 || (Math.abs(d) === 1 && FILA(k) !== FILA(s)) ? s : k }) }
  }
  useEffect(() => { const f = (e) => tecla.current(e); window.addEventListener('keydown', f); return () => window.removeEventListener('keydown', f) }, [])

  const num = sel != null ? t.g[sel] : 0, cerca = useMemo(() => new Set(sel == null ? [] : VECINAS[sel]), [sel])
  const pinta = (i) => ['su-c', FILA(i) % 3 === 2 && FILA(i) < 8 && 'ab', COL(i) % 3 === 2 && COL(i) < 8 && 'de', fija[i] && 'fija', i === sel ? 'sel' : num && t.g[i] === num ? 'igual' : cerca.has(i) && 'cerca', mal.has(i) && 'mal'].filter(Boolean).join(' ')
  const lleno = !t.g.includes(0)
  return (
    <div className="su-juego">
      <div className="im-top"><button onClick={onSalir} aria-label="Dejarlo por ahora">✕</button><span className="su-reloj" role="timer"><Reloj desde={desde} hora={hora} /></span><MuteBtn className="im-mute" /></div>
      <div className="su-mesa">
        <img className="su-corona" src={CORONA} alt="" />
        <div className="su-marco">
          <div className={`su-tab ${listo ? 'listo' : ''}`} role="group" aria-label="Sudoku">
            {TODAS.map((i) => (
              <button key={i} className={pinta(i)} aria-pressed={i === sel} aria-label={`Fila ${FILA(i) + 1}, columna ${COL(i) + 1}, ${t.g[i] ? `${t.g[i]}${mal.has(i) ? ', repetido' : ''}` : 'vacía'}`} onClick={() => { sfx.tap(); setSel(i === sel ? null : i) }}>
                {brilla?.casillas.has(i) && <u key={brilla.n} style={{ '--d': `${Math.max(Math.abs(FILA(i) - FILA(brilla.desde)), Math.abs(COL(i) - COL(brilla.desde))) * 45}ms` }} />}
                {t.g[i] ? <b>{t.g[i]}</b> : t.notas[i] ? <span className="su-notas">{[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => <i key={n} className={n === num ? 'on' : ''}>{t.notas[i] & BIT(n) ? n : ''}</i>)}</span> : null}
              </button>
            ))}
          </div>
        </div>
      </div>
      <p className="su-aviso" role="status">{envio === 'mal' ? 'Sin conexión. Reintentando…' : envio ? '¡Resuelto!' : lleno ? 'Hay números repetidos, en rojo.' : sel == null ? 'Toca una casilla y elige su número.' : lapiz ? 'Apuntando a lápiz.' : ''}</p>
      <div className="su-teclas">{[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => <button key={n} className={`${cuantos[n] >= 9 ? 'gastado' : ''} ${lapiz ? 'lapiz' : ''}`} onClick={() => pulsa(n)} aria-label={`${n}, ${Math.max(0, 9 - cuantos[n])} por poner`}>{n}<small>{cuantos[n] < 9 ? 9 - cuantos[n] : '✓'}</small></button>)}</div>
      <div className="su-utiles">
        <button onClick={deshacer} disabled={!atras.length}>Deshacer</button>
        <button onClick={() => pulsa(0)}>Borrar</button>
        <button className={lapiz ? 'on' : ''} aria-pressed={lapiz} onClick={() => { sfx.tap(); setLapiz(!lapiz) }}>Lápiz</button>
      </div>
    </div>
  )
}
