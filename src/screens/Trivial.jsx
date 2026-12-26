import { useEffect, useRef, useState } from 'react'
import { SinAtras, notify } from '../ui'
import { sfx } from '../games/sfx'

const espera = (ms) => new Promise((ok) => setTimeout(ok, ms))
// Los cortes de conexión se reintentan; lo que responde el servidor (P0001), no
async function insiste(f, pausas) {
  for (const ms of pausas) {
    try { return await f() } catch (e) { if (e.code === 'P0001') throw e; await espera(ms) }
  }
  return f()
}

// Trivial con reloj, dentro de «Hoy»: las preguntas no se ven hasta abrirlas
export function TrivialPanel({ data, tester, cerrado, onPlay }) {
  const { secs, open } = data.trivia_reloj, total = data.trivia.length, mias = data.my_answers || {}
  const hechas = Object.keys(mias).length, fin = hechas >= total
  return (
    <div id="trivial" className="panel tv">
      <h3>🧠 Trivial del día <small>· 2 puntos por acierto</small></h3>
      <div className="tvr-fila">
        {data.trivia.map((_, n) => {
          const m = mias[n]
          return <div key={n} className={`tvr-q ${m == null ? '' : m < 0 ? 'tarde' : 'ok'}`}><b>{n + 1}</b><span>{m == null ? (open === n ? '⏳ A medias' : '🔒 Oculta') : m < 0 ? '⏰ Sin tiempo' : '✅ Contestada'}</span></div>
        })}
      </div>
      {fin ? <p className="hint">¡Trivial completado! Las preguntas y las respuestas correctas se ven tras la gala.</p>
        : <p className="hint">Hazlo cuando quieras, pero con reloj: cada pregunta está oculta hasta que la abres y tienes {secs} segundos para contestarla.</p>}
      {(!fin || tester) && <button className="btn primary big" disabled={cerrado} onClick={() => onPlay(fin ? 0 : open ?? hechas, open != null)}>{fin ? '🕵️ Repetir (modo pruebas)' : open != null ? `⏳ Seguir con la ${open + 1}: el reloj corre` : hechas ? `▶️ Seguir con la pregunta ${hechas + 1}` : '▶️ Empezar el trivial'}</button>}
    </div>
  )
}

export function TrivialJuego({ A, desde, directo, total, secs, onClose }) {
  const [n, setN] = useState(desde)
  const [fase, setFase] = useState('lista') // lista → abriendo → pregunta → guardando → hecha
  const [p, setP] = useState(null) // { q, o, h, hasta, secs }
  const [queda, setQueda] = useState(0)
  const [nota, setNota] = useState(null) // cómo acabó la anterior: 'ok' o 'tarde'
  const [elegida, setElegida] = useState(null)
  const ocupado = useRef(false), vivo = useRef(true)
  useEffect(() => { vivo.current = true; return () => { vivo.current = false } }, [])

  async function abrir(k) {
    if (ocupado.current) return
    ocupado.current = true
    setN(k); setFase('abriendo'); setElegida(null)
    try {
      const r = await insiste(() => A.triviaOpen(k), [400, 1200, 2500])
      if (!vivo.current) return
      if (!r.q) { setNota('tarde'); setFase('hecha'); return }
      setP({ ...r, hasta: Date.now() + r.left * 1000 }); setQueda(r.left); setFase('pregunta'); sfx.go()
    } catch (e) {
      if (vivo.current) { onClose(); notify(e.code === 'P0001' ? e.message : 'No hay conexión. Vuelve a entrar cuanto antes: si la pregunta ha llegado a abrirse, su reloj sigue corriendo.') }
    } finally { ocupado.current = false }
  }
  useEffect(() => { if (directo) abrir(desde) }, [])

  async function contestar(i) {
    if (ocupado.current) return
    ocupado.current = true
    setElegida(i); setFase('guardando')
    if (i < 0) sfx.bad(); else sfx.tap()
    let bien = i >= 0
    try { await insiste(() => A.answer(i, n), [500, 1500, 3000]) }
    catch (e) {
      // «Ya respondiste»: el envío anterior sí llegó
      if (!/ya respondiste/i.test(e.message)) { bien = false; if (vivo.current) { onClose(); notify(e.code === 'P0001' ? e.message : 'No se ha podido guardar la respuesta: no hay conexión.') } return }
    } finally { ocupado.current = false }
    if (vivo.current) { setP(null); setNota(bien ? 'ok' : 'tarde'); setFase('hecha') }
  }

  const ultimo = useRef(0)
  useEffect(() => {
    if (fase !== 'pregunta') return
    const t = setInterval(() => {
      const q = Math.max(0, (p.hasta - Date.now()) / 1000), s = Math.ceil(q)
      setQueda(q)
      if (s <= 5 && s > 0 && s !== ultimo.current) sfx.tap()
      ultimo.current = s
      if (q <= 0) { clearInterval(t); contestar(-1) }
    }, 100)
    return () => clearInterval(t)
  }, [fase, p])

  const fin = fase === 'hecha' && n + 1 >= total
  return (
    <div className="playing tvr">
      <SinAtras />
      <div className="playing-bar">🧠 Trivial · pregunta {n + 1} de {total}</div>
      {(fase === 'pregunta' || fase === 'guardando') && p && (
        <div className="tvr-juego">
          <div className={`tvr-reloj ${queda <= 5 ? 'prisa' : ''}`} role="timer" aria-label={`Quedan ${Math.ceil(queda)} segundos`}><b>{Math.ceil(queda)}</b><i><u style={{ width: `${Math.min(100, (queda / p.secs) * 100)}%` }} /></i></div>
          <p className="tvr-texto">{p.q}</p>
          <div className="tvr-ops">{(p.o || []).map((o, i) => <button key={i} className={elegida === i ? 'on' : ''} disabled={fase !== 'pregunta'} onClick={() => contestar(i)}>{o}</button>)}</div>
          <p className="tvr-pie">{fase === 'guardando' ? 'Guardando…' : 'Lo primero que toques es tu respuesta.'}</p>
        </div>
      )}
      {fase === 'abriendo' && <div className="tvr-centro"><p>Abriendo la pregunta…</p></div>}
      {fase === 'lista' && !directo && (
        <div className="tvr-centro">
          <div className="emoji-xl">⏱️</div>
          <h2>{secs} segundos por pregunta</h2>
          <p>Al abrir una pregunta empieza a correr el reloj, y no se para aunque salgas de la app. Entre una y otra puedes descansar.</p>
          <button className="btn primary big" onClick={() => abrir(n)}>Abrir la pregunta {n + 1}</button>
          <button className="tvr-luego" onClick={onClose}>Ahora no</button>
        </div>
      )}
      {fase === 'hecha' && (
        <div className="tvr-centro">
          <div className="emoji-xl">{nota === 'ok' ? '🔒' : '⏰'}</div>
          <h2>{nota === 'ok' ? 'Respuesta guardada' : 'Se acabó el tiempo'}</h2>
          <p>{fin ? 'Has terminado el trivial. Las respuestas correctas se ven tras la gala.' : nota === 'ok' ? 'Las correctas se ven tras la gala.' : 'Esta se queda sin contestar.'}</p>
          {fin ? <button className="btn primary big" onClick={onClose}>Terminar</button>
            : <><button className="btn primary big" onClick={() => abrir(n + 1)}>Abrir la pregunta {n + 2}</button><button className="tvr-luego" onClick={onClose}>Seguir más tarde</button></>}
        </div>
      )}
    </div>
  )
}
