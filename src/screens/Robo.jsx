import { useEffect, useRef, useState } from 'react'
import { faceKey } from '../caras'
import { Titulo } from '../games/portada'
import { isMuted, rawCtx, synth } from '../games/sfx'
import { useAtras } from '../ui'
import { Pin } from './CasinoHoy'
import { TRAGO, crearRobo } from './roboArt'
import './hackeo.css'
import './robo.css'

// La escena del robo: ??? enseña tu hucha, lo de la lona se la traga y al final queda el recibo. Un toque adelanta la frase.
const VOCES = { ...import.meta.glob('../assets/robo/*.mp3', { eager: true, query: '?url', import: 'default' }), ...import.meta.glob('../assets/hackeo/mn-*.mp3', { eager: true, query: '?url', import: 'default' }) }
const url = (k) => VOCES[`../assets/robo/${k}.mp3`] || VOCES[`../assets/hackeo/${k}.mp3`]
const ÑAM = { q: 'z', t: '¡ÑAM, ÑAM, ÑAM!', s: TRAGO, come: true }
const m = (v, t) => ({ q: 'm', v, t }), b = (v, t) => ({ q: 'b', v, t }), z = (v, t) => ({ q: 'z', v, t })
const GOLPES = {
  1: { concepto: 'Entrada para hacerse millonario', l: () => [m('r1a', 'Qué hucha más bonita. Ahora es mía.'), ÑAM, z('r1b', 'MÁS.'), b('r1c', 'Oiga, jefe, ¿y por qué come dinero?'), m('r1d', 'Porque nadie se hace millonario a dieta.')] },
  2: { concepto: 'Desayuno', l: () => [b('r2a', 'Jefe, que tiene hambre otra vez.'), m('r2b', 'Pues que desayune.'), ÑAM, z('r1b', 'MÁS.'), m('r2c', 'Come como un millonario. Vamos bien.')] },
  3: { concepto: 'Clases de economía', l: () => [m('r3a', '¿Otra vez ahorrando? Qué detalle.'), ÑAM, z('r3b', 'DINERO.'), b('r3c', '¡Jefe, que ya dice «dinero»! Qué mayor se hace.'), m('r3d', 'Se le está poniendo voz de rico.')] },
  4: { concepto: 'Cuota de millonario', l: () => [m('r4a', 'Te prometo que es la última. Palabra de villano.'), ÑAM, z('r4b', 'TODO MÍO.'), b('r4c', 'Jefe, me ha pedido que le hable de usted.'), m('r4d', 'Perfecto. Ya casi está.')] },
}
const NOMBRE = { m: '???', b: 'El becario', z: 'Lo de la lona' }
const NADA = { q: 'z', t: 'Aquí no hay nada…', s: 1.8, come: true, nada: true } // a quien ya está con 50 o menos
const guion = (me, g, n = 1) => { const k = faceKey(me?.name); return [me?.name && m(k && `mn-${k}`, `Te estoy viendo, ${me.name.split(' ')[0]}.`), ...(GOLPES[g] || GOLPES[1]).l().map((x) => (x === ÑAM && !n ? NADA : x))].filter(Boolean) }

const buffers = {}
const cargarVoz = async (k) => {
  if (!k || buffers[k]) return
  const u = url(k), ac = rawCtx()
  if (!u || !ac) return
  const datos = await (await fetch(u)).arrayBuffer()
  buffers[k] = await new Promise((si, no) => ac.decodeAudioData(datos, si, no))
}
// Las voces son un extra: si alguna no llega a tiempo, esa frase sale solo escrita
export const precargar = (me) => Promise.race([Promise.all([1, 2, 3, 4].flatMap((g) => guion(me, g)).map((x) => cargarVoz(x.v).catch(() => {}))), new Promise((r) => setTimeout(r, 4000))])
const suena = () => !isMuted() && rawCtx()?.state === 'running'
const vibra = (p) => { try { navigator.vibrate?.(p) } catch { /* no vibra */ } }

export default function Robo({ me, g, n, queda, veces, total, recibo, onRepite, onClose }) {
  const [lineas] = useState(() => guion(me, g, n))
  const [i, setI] = useState(recibo ? -1 : 0), [letras, setLetras] = useState(0), [hay, setHay] = useState(queda + n)
  const fin = i < 0 || i >= lineas.length, l = lineas[i], voz = useRef(null)
  const callar = () => { try { voz.current?.stop() } catch { /* ya callada */ } voz.current = null }
  useAtras(true, onClose)
  useEffect(() => {
    lineas.forEach((x) => cargarVoz(x.v).catch(() => {}))
    const fuera = () => { if (document.visibilityState !== 'visible') { callar(); setI(-1) } } // si se bloquea el móvil a mitad, no sigue hablando solo
    document.addEventListener('visibilitychange', fuera)
    return () => { document.removeEventListener('visibilitychange', fuera); callar() }
  }, [])
  const sigue = () => setI((x) => x + 1)
  useEffect(() => {
    if (fin) { callar(); setHay(queda); return }
    setLetras(0)
    const buf = buffers[l.v]
    let secs = l.s || 0.9 + l.t.length * 0.055
    if (buf && suena()) {
      const ac = rawCtx(), s = ac.createBufferSource()
      s.buffer = buf; s.connect(ac.destination); s.start(ac.currentTime + 0.05); voz.current = s; secs = buf.duration
    }
    let c = 0, raf = 0
    const paso = setInterval(() => { c++; setLetras(c); if (c >= l.t.length) clearInterval(paso) }, (Math.min(secs, 4) * 800) / l.t.length)
    if (l.come && !l.nada) {
      const t0 = performance.now()
      const f = (now) => { const u = Math.min(1, Math.max(0, (now - t0) / 1000 - 0.3) / (TRAGO - 0.7)); setHay(Math.round(queda + n * (1 - u))); if (u < 1) raf = requestAnimationFrame(f) }
      raf = requestAnimationFrame(f)
      vibra([40, 60, 40, 60, 40, 60, 40, 60, 120])
      if (suena()) { for (let k = 0; k < 26; k++) synth.tone(1500 + (k % 5) * 190, 0.06, 'triangle', 0.035, 900, 0.15 + k * 0.105); for (let k = 0; k < 7; k++) synth.tone(150, 0.16, 'sine', 0.2, 62, 0.5 + k * 0.42) }
    } else if (l.q === 'z' && suena()) synth.tone(70, 0.9, 'sawtooth', 0.05, 46)
    const t = setTimeout(sigue, secs * 1000 + (l.come ? 200 : 850))
    return () => { clearInterval(paso); clearTimeout(t); cancelAnimationFrame(raf); if (l.come) setHay(queda); callar() }
  }, [i])
  const toque = () => { if (fin) return; if (letras < l.t.length - 2 && !(l.come && !l.nada)) setLetras(l.t.length); else sigue() }
  const hecho = fin || i > lineas.findIndex((x) => x.come)

  return (
    <div className="hk malo rb" role="dialog" aria-modal="true" aria-label="Te roban piñitas" onClick={toque}>
      <div className="hk-tele">
        <Sotano l={fin ? null : l} hablando={!fin && letras < l.t.length} gordo={(g - (hecho ? 0 : 1)) / 4} />
        <div className="hk-lineas" />
        {!fin && <div className={`rb-hucha ${l.come ? 'va' : ''}`}><small>Tus piñitas</small><Pin n={hay} /></div>}
        {!fin && <div className={`hk-caja ${l.q}`} key={i}><b>{NOMBRE[l.q]}</b><p aria-live="polite" aria-label={l.t}>{l.t.slice(0, letras)}<span aria-hidden="true">{l.t.slice(letras)}</span></p></div>}
      </div>
      {!fin && <button className="hk-saltar" onClick={(e) => { e.stopPropagation(); setI(-1) }}>Saltar</button>}
      {fin && <div className="hk-fin">
        <div className="rb-recibo">
          <Titulo text={n ? '¡Atraco!' : 'Te has librado'} />
          <div className="rb-papel">
            <h4>Recibo del robo n.º {g}</h4>
            <dl>
              <div><dt>Concepto</dt><dd>{(GOLPES[g] || GOLPES[1]).concepto}</dd></div>
              <div><dt>Tenías</dt><dd>{(queda + n).toLocaleString('es-ES')}</dd></div>
              <div className="no"><dt>{veces > 1 ? `Quitadas en ${veces} robos` : 'Te ha quitado'}</dt><dd>{n ? '−' : ''}{n.toLocaleString('es-ES')}</dd></div>
              <div className="si"><dt>Te dejó</dt><dd><Pin n={queda} /></dd></div>
            </dl>
            <p>{n ? 'No se admiten devoluciones.' : 'Tenías tan poco que hasta le ha dado pena.'}</p>
            <i>???</i>
          </div>
          <p>Entre todo el grupo ya se ha tragado <b>{total.toLocaleString('es-ES')}</b>. Tus puntos y el ranking siguen igual.</p>
          <button className="cs-go" onClick={onClose}>¡Esto no se queda así!</button>
          <button className="rl-otra" onClick={onRepite}>{recibo ? 'Ver el robo' : 'Verlo otra vez'}</button>
        </div>
      </div>}
    </div>
  )
}

function Sotano({ l, hablando, gordo }) {
  const ref = useRef(null), est = useRef({}), come = useRef(null)
  est.current = { quien: hablando && (!l?.come || l.nada) ? l?.q : null, queda: l?.q === 'b', gordo }
  useEffect(() => { come.current = l?.come && !l.nada ? performance.now() : null }, [l])
  useEffect(() => {
    let raf; const t0 = performance.now(), pinta = crearRobo(ref.current)
    const f = (now) => {
      const c = ref.current, caja = c.parentNode.querySelector('.hk-caja'), hu = c.parentNode.querySelector('.rb-hucha')
      pinta((now - t0) / 1000, { ...est.current, come: come.current == null ? null : Math.max(0, (now - come.current) / 1000), caja: caja ? caja.offsetTop : c.clientHeight - 170, hucha: { x: c.clientWidth / 2, y: hu ? hu.offsetTop + hu.offsetHeight / 2 : 90 } })
      raf = requestAnimationFrame(f)
    }
    raf = requestAnimationFrame(f)
    return () => cancelAnimationFrame(raf)
  }, [])
  return <canvas ref={ref} />
}
