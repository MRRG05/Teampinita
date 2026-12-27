import { useEffect, useRef, useState } from 'react'
import { Avatar } from '../caras'
import Confeti from '../confeti'
import { mayor, mover, nueva, valida } from '../dosmil'
import { MuteBtn } from '../games/portada'
import { sfx } from '../games/sfx'
import { num } from '../marcas'
import { SinAtras, ask, useWakeLock } from '../ui'
import { MEDALS } from '../util'
import { Pin } from './CasinoHoy'
import './impostor.css'
import './dosmil.css'

const PREMIOS = [[256, 10], [512, 20], [1024, 30], [2048, 40]] // solo para el cartel; lo que cae lo decide el servidor (dm_vale)
const TECLAS = { ArrowLeft: 'izq', ArrowRight: 'der', ArrowUp: 'arr', ArrowDown: 'aba', a: 'izq', d: 'der', w: 'arr', s: 'aba' }
// Vibración de cada jugada (Android; en iPhone los navegadores no dejan): un roce al deslizar y un golpe al juntar, más fuerte cuanto mayor es la ficha.
// Dos golpes si se juntan varias a la vez y un redoble al estrenar una ficha grande
const vibra = (y, estrena) => {
  const hechas = y.fichas.filter((f) => f.junta).map((f) => f.v), g = 14 + 3 * Math.log2(Math.max(1, ...hechas))
  const p = y.fin ? [70, 50, 120] : estrena >= 2048 ? [40, 40, 40, 40, 40, 40, 200] : estrena >= 128 ? [25, 35, 35, 35, 70] : !hechas.length ? 12 : hechas.length > 1 ? [g, 45, g] : g
  try { navigator.vibrate?.(p) } catch { /* sin vibración */ }
}
const lee = (k) => { try { return JSON.parse(localStorage.getItem(k)) } catch { return null } }
const pon = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch {} }

// El 2048 clásico. La partida se guarda en el móvil a cada jugada: se puede cerrar y seguir otro día.
// Al servidor solo va lo justo: al llegar a una ficha con premio, al acabar y al salir.
export default function Dosmil({ A, me, inicial, onClose, reloadCasino }) {
  const clave = `tp_dosmil_${me.id}`, claveEnvio = `tp_dosmil_envio_${me.id}`
  const [e, setE] = useState(() => { const x = lee(clave); return valida(x) ? { ...x, restos: [], fichas: x.fichas.map(({ id, v, p }) => ({ id, v, p })) } : nueva() })
  const [d, setD] = useState(inicial), [tabla, setTabla] = useState(false), [gana, setGana] = useState(null), [final, setFinal] = useState(e.fin)
  const [previo] = useState(() => inicial.rank.find((r) => r.id === me.id)?.score || 0) // mi récord al entrar
  const viva = useRef(e), dedo = useRef(null), enviando = useRef(null), montado = useRef(true), fin = useRef(null)
  useWakeLock(true)

  const yo = d.rank.find((r) => r.id === me.id), record = Math.max(previo, yo?.score || 0, e.puntos), ficha = mayor(e)
  const pregunta = ficha >= 2048 && !e.gano, tapado = tabla || pregunta || (e.fin && final)

  // Lo que hay que mandar se apunta antes en el móvil: sin cobertura no se pierde, sale la próxima vez
  const enviar = () => (enviando.current ||= vaciar().finally(() => { enviando.current = null }))
  async function vaciar() {
    for (;;) {
      const cola = lee(claveEnvio) || {}, g = Object.keys(cola)[0]
      if (!g) break
      const [puntos, t] = cola[g]
      let r = null
      try { r = await A.dosmilGuarda(+g, puntos, t) } catch (x) { if (x.code !== 'P0001') break } // el servidor no la quiere: no se insiste
      const ahora = lee(claveEnvio) || {}
      if (ahora[g]?.[0] === puntos) { delete ahora[g]; pon(claveEnvio, ahora) }
      if (!r) continue
      if (montado.current) { setD(r); if (r.gana) { setGana({ n: r.gana, k: Date.now() }); setTimeout(sfx.star, 600) } }
      if (r.gana) reloadCasino?.()
    }
  }
  function apunta(x = viva.current) {
    if (!x.puntos || x.apuntado === x.puntos) return enviar()
    pon(claveEnvio, { ...lee(claveEnvio), [x.g]: [x.puntos, mayor(x)] })
    x.apuntado = x.puntos; pon(clave, x)
    return enviar()
  }
  const cambia = (x) => { viva.current = x; pon(clave, x); setE(x) }

  useEffect(() => {
    montado.current = true; enviar()
    const oculta = () => { if (document.visibilityState === 'hidden') apunta() }
    document.addEventListener('visibilitychange', oculta)
    return () => { montado.current = false; document.removeEventListener('visibilitychange', oculta); clearTimeout(fin.current) }
  }, [])
  useEffect(() => { if (!gana) return; const t = setTimeout(() => setGana(null), 2200); return () => clearTimeout(t) }, [gana])

  function empuja(dir) {
    const x = viva.current
    if (tapado || x.fin) return
    const y = mover(x, dir)
    if (!y) return
    const antes = mayor(x), t = mayor(y)
    cambia(y)
    if (t > antes && t >= 2048) sfx.end(); else if (t > antes && t >= 128) sfx.level(); else if (y.suma) sfx.good(); else sfx.flip()
    if (y.fin) { sfx.bad(); fin.current = setTimeout(() => setFinal(true), 900) } // un momento para ver cómo ha quedado el tablero
    vibra(y, t > antes ? t : 0) // después de los sonidos, que también vibran: manda la última
    if (y.fin || (t > antes && t >= 256)) apunta(y)
  }
  const jugada = useRef(empuja); jugada.current = empuja
  useEffect(() => {
    const f = (k) => { const dir = TECLAS[k.key]; if (dir && !document.querySelector('.modal-bg')) { k.preventDefault(); jugada.current(dir) } }
    window.addEventListener('keydown', f)
    return () => window.removeEventListener('keydown', f)
  }, [])

  // Vale con arrastrar el dedo por cualquier parte de la pantalla; cuenta en cuanto se ve hacia dónde va, sin esperar a levantarlo
  const baja = (p) => { if (p.isPrimary) dedo.current = { id: p.pointerId, x: p.clientX, y: p.clientY } }
  const mueve = (p) => {
    const o = dedo.current
    if (!o || o.id !== p.pointerId) return
    const x = p.clientX - o.x, y = p.clientY - o.y, ax = Math.abs(x), ay = Math.abs(y)
    if (Math.max(ax, ay) < 26 || Math.max(ax, ay) < 1.3 * Math.min(ax, ay)) return
    dedo.current = null
    empuja(ax > ay ? (x > 0 ? 'der' : 'izq') : y > 0 ? 'aba' : 'arr')
  }
  const suelta = () => { dedo.current = null }

  async function otra() {
    if (!viva.current.fin && viva.current.puntos && !(await ask('¿Empezar otra partida? Esta se acaba aquí, con los puntos que lleva.', { ok: 'Empezar otra', cancel: 'Seguir con esta' }))) return
    apunta(); clearTimeout(fin.current); sfx.tap(); setFinal(false); cambia(nueva())
  }
  const salir = () => { sfx.tap(); onClose(apunta()) } // el cartel del Salón espera a que se apunte para enseñar el récord nuevo

  const fichas = [...e.restos.map((f) => ({ ...f, resto: true })), ...e.fichas].sort((a, b) => a.id - b.id) // orden fijo: si no, se cortaría el deslizamiento
  return (
    <div className="im-show dm" onPointerDown={baja} onPointerMove={mueve} onPointerUp={suelta} onPointerCancel={suelta}>
      <SinAtras />
      <div className="im-top"><button aria-label="Salir" onClick={salir}>✕</button><span>La partida se guarda sola</span><MuteBtn className="mute" /></div>
      <div className="dm-in">
        <header className="dm-cab">
          <h2>2048</h2>
          <div><small>Puntos</small><b>{num(e.puntos)}</b>{e.suma > 0 && <i key={e.sig} aria-hidden="true">+{e.suma}</i>}</div>
          <div><small>Récord</small><b>{num(record)}</b></div>
        </header>
        <div className="dm-tab" role="img" aria-label={`Tablero. Tu ficha mayor es ${ficha}`}>
          {Array.from({ length: 16 }, (_, i) => <span key={`h${i}`} className="dm-hueco" style={{ transform: `translate(${(i % 4) * 100}%, ${Math.floor(i / 4) * 100}%)` }} />)}
          {fichas.map((f) => (
            <span key={f.id} className={`dm-f v${f.v > 2048 ? 'x' : f.v} n${String(f.v).length} ${f.resto ? 'resto' : f.junta ? 'junta' : f.nueva ? 'nueva' : ''}`} style={{ transform: `translate(${(f.p % 4) * 100}%, ${Math.floor(f.p / 4) * 100}%)` }}><b>{f.v}</b></span>
          ))}
          {e.fin && !final && <button className="dm-quieta" onClick={() => setFinal(true)}>No quedan movimientos</button>}
        </div>
        {d.tope > 0 && (
          <div className="dm-premios">
            <ul>{PREMIOS.map(([v, n]) => <li key={v} className={ficha >= v ? 'ya' : ''}><b>{v}</b>{ficha >= v ? <span>✓</span> : <Pin n={n} sign />}</li>)}</ul>
            <small>{d.hoy >= d.tope ? `Hoy ya tienes las ${d.tope} piñitas del 2048.` : `Piñitas al llegar a cada número. Hoy llevas ${d.hoy} de ${d.tope}.`}</small>
          </div>
        )}
        <div className="dm-btns">
          <button className="im-btn" onClick={() => { sfx.tap(); apunta(); setTabla(true) }}>🏆 Ranking{yo ? ` · ${yo.rank}.º` : ''}</button>
          <button className="im-btn" onClick={otra}>Partida nueva</button>
        </div>
      </div>
      {gana && <div className="dm-gana" key={gana.k} role="status"><Pin n={gana.n} sign /></div>}
      {pregunta && (
        <div className="dm-tapa"><Confeti power={150} rain={2} y={0.35} /><div className="dm-hoja" role="dialog" aria-modal="true" aria-label="Has llegado a 2048">
          <h3>¡2048!</h3><p>Lo has conseguido. Puedes seguir juntando para subir en el ranking.</p>
          <button className="cs-go" onClick={() => { sfx.tap(); cambia({ ...viva.current, restos: [], gano: true }) }}>Seguir jugando</button>
        </div></div>
      )}
      {e.fin && final && !tabla && !pregunta && (
        <div className="dm-tapa"><div className="dm-hoja" role="dialog" aria-modal="true" aria-label="Fin de la partida">
          <h3>{num(e.puntos)} puntos</h3>
          <p>{e.puntos > previo && e.puntos >= record ? (previo ? `¡Nuevo récord! Antes tenías ${num(previo)}.` : '¡Tu primer récord!') : `Tu récord sigue en ${num(record)}.`} No quedan movimientos y tu ficha mayor es {ficha}.</p>
          <button className="cs-go" onClick={otra}>Otra partida</button>
          <button className="im-btn" onClick={() => { sfx.tap(); setTabla(true) }}>🏆 Ver el ranking</button>
        </div></div>
      )}
      {tabla && (
        <div className="dm-tapa" onClick={() => setTabla(false)}><div className="dm-hoja dm-rank" role="dialog" aria-modal="true" aria-label="Ranking del 2048" onClick={(x) => x.stopPropagation()}>
          <h3>Ranking del 2048</h3><p>La mejor partida de cada uno. No da puntos para la liga.</p>
          {d.rank.length ? <ol>{d.rank.map((r) => (
            <li key={r.id} className={r.id === me.id ? 'yo' : ''}><em>{MEDALS[r.rank - 1] && r.rank < 4 ? MEDALS[r.rank - 1] : r.rank}</em><Avatar name={r.name} emoji={r.emoji} size={32} /><span>{r.name}<small>Ficha mayor: {r.tile}</small></span><b>{num(r.score)}</b></li>
          ))}</ol> : <p>Todavía no ha jugado nadie. ¡Estrénalo!</p>}
          <button className="cs-go" onClick={() => setTabla(false)}>Volver</button>
        </div></div>
      )}
    </div>
  )
}
