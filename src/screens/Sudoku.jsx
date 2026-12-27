import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Avatar, Muneco } from '../caras'
import { corto } from '../casino'
import Confeti from '../confeti'
import { fanfarria } from '../fanfarria'
import { MuteBtn, Titulo } from '../games/portada'
import { sfx, synth } from '../games/sfx'
import { COL, FILA, GRUPOS, TODAS, VECINAS, cerrados, guarda, guardado, leer, repetidas, resuelto, tiempo } from '../sudoku'
import { CAPAS, CORONA, FONDO } from '../sudokuArt'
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
      <div className="su-cielo" aria-hidden="true"><img src={FONDO} alt="" />{COPOS.map((c, i) => <i key={i} style={c} />)}</div>
      {juega ? <Partida key={x.day} A={A} me={me} x={x} hora={hora} onFin={acabado} onSalir={() => { sfx.tap(); setJuega(false) }} />
        : <Portada me={me} x={x} hora={hora} fin={fin?.day === x.day ? fin : null} busy={busy} onJugar={empezar} onClose={onClose} />}
    </div>
  )
}

// Nieve de fondo: siempre la misma, para que no salte al repintar
const COPOS = Array.from({ length: 16 }, (_, i) => ({ left: `${(i * 37 + 5) % 100}%`, width: 3 + (i % 4) * 1.6, height: 3 + (i % 4) * 1.6, opacity: 0.35 + (i % 3) * 0.2, animationDuration: `${11 + (i % 5) * 2.7}s`, animationDelay: `${-i * 1.9}s` }))

// La piña, por capas: se balancea, parpadea y saluda. feliz: con los ojos cerrados de alegría y dando saltos
const Pina = ({ feliz }) => (
  <span className={`su-pina ${feliz ? 'feliz' : ''}`} aria-hidden="true">
    <i className="su-rayos" />
    <span>{['pelo', 'saludo', 'cuerpo', feliz ? 'risa' : 'ojos', 'brazo'].map((k) => <img key={k} className={`c-${k}`} src={CAPAS[k]} alt="" draggable={false} />)}</span>
  </span>
)

// El tiempo final, contando desde cero
function Cuenta({ a, corre }) {
  const [n, setN] = useState(corre ? 0 : a)
  useEffect(() => {
    if (!corre || matchMedia('(prefers-reduced-motion: reduce)').matches) return setN(a)
    let raf, t0
    const go = (t) => { t0 ??= t; const p = Math.min(1, (t - t0) / 1100); setN(Math.round(a * (1 - (1 - p) ** 3))); if (p < 1) raf = requestAnimationFrame(go) }
    raf = requestAnimationFrame(go)
    return () => cancelAnimationFrame(raf)
  }, [a, corre])
  return tiempo(n)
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
          <Pina feliz={yo?.secs != null} />
          <Titulo text="Sudokupiña" />
          {yo?.secs != null ? (
            <div className={`su-hecho ${fin ? 'recien' : ''}`}>
              <strong><Cuenta a={yo.secs} corre={!!fin} />{mio?.puesto <= 3 && <em aria-hidden="true">{MEDALLA[mio.puesto - 1]}</em>}</strong>
              {mio && <p className="im-lema">{mio.puesto === 1 ? (hechos.some((r) => r.id !== me.id && r.puesto === 1) ? 'Compartes el primer puesto de hoy.' : 'Vas en cabeza hoy.') : `Vas ${mio.puesto}.º hoy, a ${tiempo(mio.secs - delante.secs)} de ${corto(delante.name)}.`}</p>}
              {fin?.gana > 0 && <p className="arc-gana"><Pin n={fin.gana} sign /> piñitas</p>}
              <p className="im-nota">El podio se cierra a las {fmtTime(x.cierra)}, cuando sale el sudoku nuevo.</p>
            </div>
          ) : !x.hay ? <p className="im-lema">Hoy no hay sudoku.</p> : (
            <>
              <p className="im-lema">{medias ? <>Lo tienes a medias. Llevas <Reloj desde={yo.desde} hora={hora} />.</> : 'Un sudoku al día. Gana quien antes lo acabe.'}</p>
              {!medias && (
                <ul className="im-caja su-reglas">
                  <li><i>⏱️</i><span>El reloj empieza al abrirlo y <b>no se para</b> aunque salgas.</span></li>
                  <li><i>✏️</i><span>Del 1 al 9, sin repetir en fila, columna ni cuadro.</span></li>
                  <li><i>🙈</i><span>A cada uno le salen los números cambiados. Copiar no vale.</span></li>
                  <li><i>🍍</i><span><b>{x.premios.hecho} piñitas</b> por acabarlo, y {x.premios.podio[0]}, {x.premios.podio[1]} y {x.premios.podio[2]} más para el podio. No da puntos de la liga.</span></li>
                </ul>
              )}
              {!medias && queda < 36e5 && <p className="im-nota su-prisa">Quedan {fmtLeft(queda)} para que se cierre el de hoy.</p>}
              <button className="cs-go su-go" disabled={busy} onClick={onJugar}>{medias ? 'Seguir' : 'Empezar'}</button>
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
  const hechos = x.hoy.filter((r) => r.secs != null), arriba = hechos.slice(0, 3), resto = [...hechos.slice(3), ...x.hoy.filter((r) => r.secs == null)]
  return (
    <>
      {!x.hoy.length && <p className="im-nota">Nadie lo ha abierto todavía.</p>}
      {arriba.length > 0 && (
        <ol className="su-podio">
          {arriba.map((r, i) => <li key={r.id} className={`p${i + 1} ${r.id === me.id ? 'yo' : ''}`}><Muneco name={r.name} /><div><em>{MEDALLA[r.puesto - 1]}</em><b>{corto(r.name)}</b><strong>{tiempo(r.secs)}</strong></div></li>)}
        </ol>
      )}
      {resto.length > 0 && (
        <ol className="su-rank">
          {resto.map((r, i) => <li key={r.id} className={r.id === me.id ? 'yo' : ''} style={{ '--n': i }}><em>{r.puesto}</em><Avatar name={r.name} emoji={r.emoji} size={32} /><b>{r.name}</b>{r.secs == null ? <small>Con ello…</small> : <strong>{tiempo(r.secs)}</strong>}</li>)}
        </ol>
      )}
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
// Los números a lápiz de una casilla. Cada uno tiene su sitio fijo, del 1 arriba a la izquierda al 9 abajo a la derecha
const apuntes = (notas) => [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((n) => notas & BIT(n))
const LUCES = ['#ff4d62', '#ffd45a', '#4fc3ff', '#5fe08a']
const CHISPAS = Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * 6.283, d = 46 + (i % 3) * 24; return { '--x': `${Math.round(Math.cos(a) * d)}px`, '--y': `${Math.round(Math.sin(a) * d - 14)}px`, background: LUCES[i % 4] } })
// Cada número suena con su nota, como una marimba
const ESCALA = [0, 2, 4, 7, 9, 12, 14, 16, 19], nota = (n) => { const f = 392 * 2 ** (ESCALA[n - 1] / 12); synth.tone(f, 0.26, 'sine', 0.15); synth.tone(f * 4, 0.06, 'sine', 0.035) }
const ICONOS = { deshacer: 'M8 5L3 10L8 15M3.5 10H14A6 6 0 0 1 14 21H9', borrar: 'M9 19H20M5 13L13 5L20 12L13 19H9L4.6 14.6A1.2 1.2 0 0 1 5 13M9 9L16 16', lapiz: 'M4 20L5 15L16 4L20 8L9 19ZM14 6L18 10' }
const Icono = ({ k }) => <svg viewBox="0 0 24 24" aria-hidden="true"><path d={ICONOS[k]} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
function Partida({ A, me, x, hora, onFin, onSalir }) {
  const { pistas, desde } = x.yo, fija = useMemo(() => leer(pistas).map(Boolean), [pistas])
  const [t, setT] = useState(() => guardado(me.id, x.day, pistas)) // { g: números, notas }
  const [sel, setSel] = useState(null), [lapiz, setLapiz] = useState(false), [atras, setAtras] = useState([])
  const [brilla, setBrilla] = useState(null) // casillas que se acaban de completar: { n, desde, casillas }
  const [ult, setUlt] = useState({ n: 0 }) // último número puesto: { n, i, mal }
  const [cara, setCara] = useState('') // de la piña: '', 'feliz', 'uy' o 'dormida'
  const [entra, setEntra] = useState(true) // los números van saliendo al empezar
  useEffect(() => { const i = setTimeout(() => setEntra(false), 1000); return () => clearTimeout(i) }, [])
  const siesta = useRef(), gesto = useRef()
  const pon = (c, ms) => { clearTimeout(gesto.current); setCara(c); gesto.current = setTimeout(() => setCara(''), ms) }
  const despierta = () => { clearTimeout(siesta.current); setCara((c) => (c === 'dormida' ? '' : c)); siesta.current = setTimeout(() => setCara('dormida'), 45000) }
  useEffect(() => { despierta(); return () => { clearTimeout(siesta.current); clearTimeout(gesto.current) } }, [])
  const [envio, setEnvio] = useState('') // '', 'va' o 'mal' (sin conexión: se sigue intentando)
  const vivo = useRef(true), dentro = useRef(false)
  useWakeLock(true)
  useEffect(() => { vivo.current = true; return () => { vivo.current = false } }, [])
  const mal = useMemo(() => repetidas(t.g), [t.g]), listo = resuelto(t.g)
  const luces = useMemo(() => GRUPOS.slice(0, 9).map((u) => u.every((i) => t.g[i] && !mal.has(i))), [t.g, mal]) // una bombilla por cuadro completo
  const cuantos = useMemo(() => { const c = Array(10).fill(0); t.g.forEach((n) => c[n]++); return c }, [t.g])

  // Lleno y sin repetidos: se entrega solo. El tiempo lo pone el servidor, así que sin conexión se insiste enseguida
  useEffect(() => {
    if (!listo || dentro.current) return
    dentro.current = true
    ;(async () => {
      setEnvio('va'); clearTimeout(gesto.current); clearTimeout(siesta.current); setCara('feliz'); setSel(null); sfx.star()
      const fiesta = espera(matchMedia('(prefers-reduced-motion: reduce)').matches ? 300 : 1900) // el tablero lo celebra mientras se entrega
      while (vivo.current) {
        try { const r = await A.sudokuAcabar(x.day, t.g.join('')); await fiesta; if (vivo.current) onFin(r); return } catch (e) {
          if (e.code === 'P0001') { setEnvio(''); setCara(''); dentro.current = false; notify(e.message); return }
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
    g[sel] = g[sel] === n ? 0 : n; notas[sel] = 0 // las notas de las demás casillas no se tocan: borrarlas solas sería dar pistas
    cambia({ g, notas })
    if (!g[sel]) return sfx.flip()
    const choca = VECINAS[sel].some((j) => g[j] === n), hay = new Set(cerrados(g, sel).flat()), todos = TODAS.filter((j) => g[j] === n)
    if (!choca && todos.length === 9) todos.forEach((j) => hay.add(j)) // el último que quedaba de ese número
    setUlt({ n: ult.n + 1, i: sel, mal: choca })
    if (choca) { sfx.bad(); pon('uy', 1100) } else if (hay.size) { nota(n); sfx.good(); pon('feliz', 1500); setBrilla({ n: (brilla?.n || 0) + 1, desde: sel, casillas: hay }) } else nota(n)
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
  const pinta = (i) => ['su-c', (((FILA(i) / 3) | 0) + ((COL(i) / 3) | 0)) % 2 && 'osc', FILA(i) % 3 === 2 && FILA(i) < 8 && 'ab', COL(i) % 3 === 2 && COL(i) < 8 && 'de', fija[i] && 'fija', i === sel ? 'sel' : num && t.g[i] === num ? 'igual' : cerca.has(i) && 'cerca', mal.has(i) && 'mal'].filter(Boolean).join(' ')
  const lleno = !t.g.includes(0)
  return (
    <div className="su-juego" onPointerDown={despierta}>
      <div className="im-top"><button onClick={onSalir} aria-label="Dejarlo por ahora">✕</button><span className="su-reloj" role="timer"><Reloj desde={desde} hora={hora} /></span><MuteBtn className="im-mute" /></div>
      <div className="su-mesa">
        <div className={`su-cuerpo ${envio ? 'fiesta' : ''}`}>
          <img className="su-corona" src={CORONA} alt="" />
          <div className="su-marco">
            <div className={`su-cara ${cara}`} aria-hidden="true" style={{ '--ox': sel == null ? 0 : (COL(sel) - 4) / 4, '--oy': sel == null ? 0 : 0.35 + FILA(sel) / 12 }}><i /><u /><i /></div>
            <div className={`su-tab ${listo ? 'listo' : entra ? 'entra' : ''}`} role="group" aria-label="Sudoku">
              {TODAS.map((i) => {
                const f = FILA(i), c = COL(i), b = brilla?.casillas.has(i), u = ult.i === i
                return (
                  <button key={i} className={pinta(i)} style={{ '--e': f + c, ...(b && { '--d': `${Math.max(Math.abs(f - FILA(brilla.desde)), Math.abs(c - COL(brilla.desde))) * 50}ms` }) }} aria-pressed={i === sel} aria-label={`Fila ${f + 1}, columna ${c + 1}, ${t.g[i] ? `${t.g[i]}${mal.has(i) ? ', repetido' : ''}` : t.notas[i] ? `a lápiz ${apuntes(t.notas[i]).join(', ')}` : 'vacía'}`} onClick={() => { if (envio) return; sfx.tap(); setSel(i === sel ? null : i) }}>
                    {b && <u key={brilla.n} />}
                    {t.g[i] ? <b key={`${b ? brilla.n : ''}/${u ? ult.n : ''}`} className={b ? 'salta' : u ? (ult.mal ? 'choca' : 'cae') : ''}>{t.g[i]}</b> : t.notas[i] ? <span className="su-notas">{apuntes(t.notas[i]).map((n) => <i key={n} className={n === num ? 'on' : ''} style={{ gridArea: `${Math.ceil(n / 3)} / ${((n - 1) % 3) + 1}` }}>{n}</i>)}</span> : null}
                  </button>
                )
              })}
            </div>
            {brilla && <span key={brilla.n} className="su-chispas" aria-hidden="true" style={{ left: `calc(9px + var(--lado) * ${(COL(brilla.desde) + 0.5) / 9})`, top: `calc(var(--frente) + var(--lado) * ${(FILA(brilla.desde) + 0.5) / 9})` }}>{CHISPAS.map((c, i) => <i key={i} style={c} />)}</span>}
            <div className="su-luces" aria-hidden="true">{luces.map((si, i) => <i key={i} className={si ? 'on' : ''} style={{ '--c': LUCES[i % 4], '--n': i }} />)}</div>
          </div>
        </div>
      </div>
      <p className="su-aviso" role="status">{envio === 'mal' ? 'Sin conexión. Reintentando…' : envio ? '¡Resuelto!' : lleno ? 'Hay números repetidos, en rojo.' : sel == null ? 'Toca una casilla y elige su número.' : lapiz ? 'Apuntando a lápiz.' : ''}</p>
      <div className="su-teclas">{[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => <button key={n} className={`${cuantos[n] >= 9 ? 'gastado' : ''} ${lapiz ? 'lapiz' : ''}`} onClick={() => pulsa(n)} aria-label={`${n}, ${Math.max(0, 9 - cuantos[n])} por poner`}><span>{n}</span><small>{cuantos[n] < 9 ? 9 - cuantos[n] : '✓'}</small></button>)}</div>
      <div className="su-utiles">
        <button onClick={deshacer} disabled={!atras.length}><Icono k="deshacer" />Deshacer</button>
        <button onClick={() => pulsa(0)}><Icono k="borrar" />Borrar</button>
        <button className={lapiz ? 'on' : ''} aria-pressed={lapiz} onClick={() => { sfx.tap(); setLapiz(!lapiz) }}><Icono k="lapiz" />Lápiz</button>
      </div>
    </div>
  )
}
