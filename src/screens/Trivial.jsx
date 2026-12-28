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

// Trivial estilo Pasapalabra, dentro de «Hoy»: las preguntas no se ven hasta empezar y hay un solo reloj para todas
export function TrivialPanel({ A, data, tester, reload, onPlay }) {
  const { secs, left } = data.trivia_reloj, total = data.trivia.length, mias = data.my_answers || {}
  const fin = Object.keys(mias).length >= total, empezado = left != null && !fin, agotado = empezado && left <= 0
  // Se le acabó el tiempo con la app cerrada: el servidor apunta lo que faltaba como sin contestar
  useEffect(() => { if (agotado) A.triviaOpen().then(reload, () => {}) }, [agotado])
  return (
    <div id="trivial" className="panel tv">
      <h3>🧠 Trivial del día <small>· 2 puntos por acierto</small></h3>
      <div className="tvr-fila">
        {data.trivia.map((_, n) => {
          const m = mias[n], tarde = m < 0 || (m == null && agotado)
          return <div key={n} className={`tvr-q ${tarde ? 'tarde' : m == null ? '' : 'ok'}`}><b>{n + 1}</b><span>{tarde ? '⏰ Sin tiempo' : m == null ? '🔒 Oculta' : '✅ Contestada'}</span></div>
        })}
      </div>
      {fin || agotado ? <p className="hint">¡Trivial terminado! Las preguntas y las respuestas correctas se ven tras la gala.</p>
        : <p className="hint">Hazlo cuando quieras, pero de una vez: al empezar se destapan las {total} preguntas y tienes {secs} segundos para todas.</p>}
      {((!fin && !agotado) || tester) && <button className="btn primary big" onClick={() => onPlay(empezado && !agotado)}>{fin || agotado ? '🕵️ Repetir (modo pruebas)' : empezado ? '⏳ Seguir: el reloj corre' : '▶️ Empezar el trivial'}</button>}
    </div>
  )
}

const R = 60, VUELTA = 2 * Math.PI * R
function Rosco({ total, queda, secs, dadas, pasadas, actual }) {
  const s = Math.ceil(queda)
  return (
    <div className={`rosco ${s <= 10 ? 'prisa' : ''}`} role="timer" aria-label={`Quedan ${s} segundos`}>
      <svg viewBox="0 0 148 148" aria-hidden="true"><circle cx="74" cy="74" r={R} /><circle cx="74" cy="74" r={R} strokeDasharray={VUELTA} strokeDashoffset={VUELTA * (1 - Math.min(1, queda / secs))} /></svg>
      <strong>{s}</strong>
      {Array.from({ length: total }, (_, n) => {
        const g = (-90 + (n * 360) / total) * (Math.PI / 180), d = dadas[n]
        return <span key={n} className={`${d == null ? (pasadas.includes(n) ? 'pasa' : '') : d < 0 ? 'no' : 'ya'} ${n === actual ? 'aqui' : ''}`} style={{ transform: `translate(${Math.cos(g) * R}px, ${Math.sin(g) * R}px)` }}>{n + 1}</span>
      })}
    </div>
  )
}

export const RoscoAnuncio = () => <div className="tvr-anuncio"><Rosco total={3} queda={42} secs={60} dadas={{ 0: 1 }} pasadas={[1]} actual={2} /></div>

export function TrivialJuego({ A, directo, total, secs, onClose }) {
  const [fase, setFase] = useState(directo ? 'abriendo' : 'lista') // lista → abriendo → juego → cerrando → fin
  const [p, setP] = useState(null) // { qs, secs, hasta }
  const [queda, setQueda] = useState(secs)
  const [dadas, setDadas] = useState({}) // pregunta → opción elegida
  const [cola, setCola] = useState([]) // preguntas por contestar; «pasapalabra» manda la primera al final
  const [pasadas, setPasadas] = useState([])
  const envios = useRef([]), abriendo = useRef(false), cerrado = useRef(false), vivo = useRef(true), ultimo = useRef(0)
  useEffect(() => { vivo.current = true; return () => { vivo.current = false } }, [])

  async function abrir() {
    if (abriendo.current) return
    abriendo.current = true; setFase('abriendo')
    try {
      const r = await insiste(() => A.triviaOpen(), [400, 1200, 2500])
      if (!vivo.current) return
      if (!r.qs) { setQueda(0); setFase('fin'); return }
      const quedan = r.qs.map((_, n) => n).filter((n) => r.mias[n] == null)
      setDadas(Object.fromEntries(Object.entries(r.mias))); setCola(quedan)
      setP({ qs: r.qs, secs: r.secs, hasta: Date.now() + r.left * 1000 }); setQueda(r.left)
      setFase(quedan.length ? 'juego' : 'fin'); sfx.go()
    } catch (e) {
      if (vivo.current) { onClose(); notify(e.code === 'P0001' ? e.message : 'No hay conexión. Vuelve a entrar cuanto antes: si el trivial ha llegado a empezar, su reloj sigue corriendo.') }
    } finally { abriendo.current = false }
  }
  useEffect(() => { if (directo) abrir() }, [])

  // Espera a que salgan las respuestas y, si se acabó el tiempo, el servidor cierra lo que faltaba
  async function cerrar(aTiempo) {
    if (cerrado.current) return
    cerrado.current = true; setFase('cerrando')
    if (aTiempo) sfx.star(); else sfx.bad()
    const mal = (await Promise.all(envios.current)).filter(Boolean)
    if (!aTiempo) await insiste(() => A.triviaOpen(), [600, 1500]).catch(() => {})
    if (!vivo.current) return
    setFase('fin')
    if (mal.length) notify(mal[0])
  }

  function contestar(i) {
    const n = cola[0]
    if (fase !== 'juego' || n == null || Date.now() >= p.hasta) return
    sfx.tap()
    // Se envía sin esperar, para no gastar reloj. «Ya respondiste» = el envío anterior sí llegó
    envios.current.push(insiste(() => A.answer(i, n), [500, 1500, 3000]).then(() => null, (e) => (/ya respondiste/i.test(e.message) ? null : e.code === 'P0001' ? e.message : `No se ha podido guardar la respuesta ${n + 1}: no hay conexión.`)))
    const resto = cola.slice(1)
    setDadas((d) => ({ ...d, [n]: i })); setCola(resto)
    if (!resto.length) cerrar(true)
  }
  const pasar = () => { sfx.flip(); setPasadas((x) => [...new Set([...x, cola[0]])]); setCola(([a, ...r]) => [...r, a]) }

  useEffect(() => {
    if (fase !== 'juego') return
    const t = setInterval(() => {
      const q = Math.max(0, (p.hasta - Date.now()) / 1000), s = Math.ceil(q)
      setQueda(q)
      if (s <= 10 && s > 0 && s !== ultimo.current) sfx.tap()
      ultimo.current = s
      if (q <= 0) { clearInterval(t); cerrar(false) }
    }, 100)
    return () => clearInterval(t)
  }, [fase, p])

  const n = cola[0], q = p?.qs[n], hechas = Object.values(dadas).filter((x) => x >= 0).length
  const rosco = (d) => <Rosco total={total} queda={queda} secs={p?.secs || secs} dadas={d} pasadas={pasadas} actual={fase === 'juego' ? n : -1} />
  return (
    <div className="playing tvr">
      <SinAtras />
      <div className="playing-bar">🧠 Trivial del día</div>
      {fase === 'juego' && q && (
        <div className="tvr-juego">
          {rosco(dadas)}
          <div className="tvr-carta" key={`${n}-${cola.length}`}>
            <p className="tvr-texto">{q.q}</p>
            <div className="tvr-ops">{(q.o || []).map((o, i) => <button key={i} onClick={() => contestar(i)}>{o}</button>)}</div>
          </div>
          {cola.length > 1 ? <button className="tvr-pasa" onClick={pasar}>Pasapalabra</button> : <p className="tvr-pie">Es la última que te queda.</p>}
        </div>
      )}
      {(fase === 'abriendo' || fase === 'cerrando') && <div className="tvr-centro">{fase === 'cerrando' && rosco(dadas)}<p>{fase === 'abriendo' ? 'Preparando las preguntas…' : 'Guardando tus respuestas…'}</p></div>}
      {fase === 'lista' && (
        <div className="tvr-centro">
          {rosco({})}
          <h2>{total} preguntas, {secs} segundos</h2>
          <p>Lo primero que toques es tu respuesta. Si dudas, di «pasapalabra» y vuelves a ella al final.</p>
          <p>El reloj no se para aunque salgas de la app.</p>
          <button className="btn primary big" onClick={abrir}>¡Empezar!</button>
          <button className="tvr-luego" onClick={onClose}>Ahora no</button>
        </div>
      )}
      {fase === 'fin' && (
        <div className="tvr-centro">
          {rosco(Object.fromEntries(Array.from({ length: total }, (_, k) => [k, dadas[k] ?? -1])))}
          <h2>{hechas >= total ? '¡Rosco completado!' : '¡Tiempo!'}</h2>
          <p>{hechas >= total ? `Te han sobrado ${Math.ceil(queda)} segundos.` : `Has contestado ${hechas} de ${total}.`} Las respuestas correctas se ven tras la gala.</p>
          <button className="btn primary big" onClick={onClose}>Terminar</button>
        </div>
      )}
    </div>
  )
}
