import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Titulo } from '../games/portada'
import { isMuted, rawCtx, synth } from '../games/sfx'
import { faceKey } from '../caras'
import { crearEscena } from './hackeoArt'
import './hackeo.css'

// La escena: la app falla un segundo, aparece el malo, suelta su amenaza y una pista, y el becario lo desenchufa sin querer.
// Un toque adelanta la frase; «Saltar» lleva al final, donde se repite la pista y se aclara que no se ha tocado nada.
const VOCES = import.meta.glob('../assets/hackeo/*.mp3', { eager: true, query: '?url', import: 'default' })
const PISTA = 'Os daré una pista: más de uno ha brindado conmigo.'
const guion = (me, day, pista) => {
  const quien = faceKey(me?.name)
  return [
    { q: 'm', v: 'm1', s: 3.1, t: 'Vaya, vaya. Así que es aquí donde jugáis.' },
    { q: 'm', v: 'm2', s: 2.7, t: 'Pues ahora esta aplicación es mía.' },
    me?.name && { q: 'm', v: quien && `mn-${quien}`, s: 1.9, t: `Te estoy viendo, ${me.name.split(' ')[0]}.` },
    { q: 'm', v: !pista && 'm3', s: 3.9, t: pista || PISTA },
    day?.endsWith('-12-28') && { q: 'b', v: 'b1', s: 3.6, t: 'Jefe, que hoy es el Día de los Inocentes. No se lo va a creer nadie.' },
    { q: 'b', v: 'b2', s: 1.8, t: 'Jefe, ¿este cable rojo es para algo?', cable: true },
    { q: 'm', v: 'm4', s: 1.22, t: '¡Becario, no lo toq…', cable: true, susto: true, corta: true },
  ].filter(Boolean)
}

const buffers = {}
const cargarVoz = async (k) => {
  if (!k || buffers[k]) return
  const url = VOCES[`../assets/hackeo/${k}.mp3`], ac = rawCtx()
  if (!url || !ac) return
  const datos = await (await fetch(url)).arrayBuffer()
  buffers[k] = await new Promise((si, no) => ac.decodeAudioData(datos, si, no))
}
// Las voces son un extra: si alguna no carga, esa frase sale solo escrita
export const precargar = () => Promise.race([
  Promise.all(['m1', 'm2', 'm3', 'b2', 'm4'].map((k) => cargarVoz(k).catch(() => {}))),
  new Promise((r) => setTimeout(r, 5000)),
])

// Sin un toque previo el móvil no deja sonar nada, y lo encolado saldría de golpe después
const suena = () => !isMuted() && rawCtx()?.state === 'running'
const vibra = (p) => { try { navigator.vibrate?.(p) } catch {} }
const quieto = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

export default function Hackeo({ me, day, pista, onClose }) {
  const [fase, setFase] = useState('fallo') // fallo → malo → corte → fin
  const [n, setN] = useState(0)
  const [letras, setLetras] = useState(0)
  const [lineas] = useState(() => guion(me, day, pista))
  const voz = useRef(null)
  const callar = () => { try { voz.current?.stop() } catch {} voz.current = null }
  const l = lineas[n]

  useEffect(() => {
    lineas.forEach((x) => cargarVoz(x.v).catch(() => {}))
    // si se bloquea el móvil o se cambia de app a mitad, no sigue hablando solo
    const fuera = () => { if (document.visibilityState !== 'visible') { callar(); setFase('fin') } }
    document.addEventListener('visibilitychange', fuera)
    return () => { document.removeEventListener('visibilitychange', fuera); callar() }
  }, [])

  useEffect(() => {
    if (fase === 'fallo') {
      vibra([30, 60, 30, 120, 60])
      if (suena()) { [0, 0.22, 0.5, 0.62, 0.9].forEach((d, i) => { synth.tone(90 + i * 37, 0.12, 'square', 0.035, 60, d); synth.tone(1900 - i * 260, 0.05, 'sawtooth', 0.018, 400, d + 0.05) }); synth.noise(1.2, 0.07, 5200, 900) }
      const t = setTimeout(() => setFase('malo'), quieto() ? 500 : 1350)
      return () => clearTimeout(t)
    }
    if (fase === 'corte') {
      if (suena()) { synth.tone(900, 0.5, 'sawtooth', 0.05, 40); synth.noise(0.12, 0.2, 7000, 500) }
      vibra(40)
      const t = setTimeout(() => setFase('fin'), 750)
      return () => clearTimeout(t)
    }
  }, [fase])

  // cada frase: voz (si puede sonar), letras una a una y paso a la siguiente
  useEffect(() => {
    if (fase !== 'malo') return
    setLetras(0)
    if (n === 0 && suena()) { synth.tone(55, 2.2, 'sawtooth', 0.05, 41); synth.tone(110, 1.8, 'sine', 0.12, 52) }
    const buf = buffers[l.v]
    let secs = l.s
    if (buf && suena()) {
      const ac = rawCtx(), s = ac.createBufferSource(), g = ac.createGain()
      s.buffer = buf; g.gain.value = 1; s.connect(g).connect(ac.destination); s.start(ac.currentTime + 0.05); voz.current = s
      secs = buf.duration
    }
    let i = 0
    const paso = setInterval(() => { i++; setLetras(i); if (i >= l.t.length) clearInterval(paso) }, (secs * 850) / l.t.length)
    const t = setTimeout(sigue, secs * 1000 + (l.corta ? 0 : 750))
    return () => { clearInterval(paso); clearTimeout(t); callar() }
  }, [fase, n])
  const sigue = () => { if (n + 1 < lineas.length) setN(n + 1); else setFase('corte') }
  const toque = () => { if (fase !== 'malo') return; if (letras < l.t.length - 2 && !l.corta) setLetras(l.t.length); else sigue() }

  const fallo = fase === 'fallo', malo = fase === 'malo' || fase === 'corte'
  return (
    <div className={`hk ${fase}`} role="dialog" aria-modal="true" aria-label="El malo se cuela en la app" onClick={toque}>
      {fallo && !quieto() && <Rotura />}
      {malo && <div className="hk-tele">
        <Malo fase={fase} l={l} hablando={letras < l.t.length} />
        <div className="hk-lineas" />
        <div className={`hk-caja ${l.q}`} key={n}><b>{l.q === 'm' ? '???' : 'El becario'}</b><p aria-live="polite" aria-label={l.t}>{l.t.slice(0, letras)}<span aria-hidden="true">{l.t.slice(letras)}</span></p></div>
      </div>}
      {fase === 'malo' && <button className="hk-saltar" onClick={(e) => { e.stopPropagation(); callar(); setFase('fin') }}>Saltar</button>}
      {fase === 'fin' && <div className="hk-fin">
        <div className="hk-carta">
          <span className="hk-tag">El becario ha desenchufado al jefe</span>
          <Titulo text="Señal recuperada" />
          <div className="hk-pista"><small>Lo que se le ha escapado</small>«{(pista || PISTA).replace(/^Os daré una pista: (.)/, (_, c) => c.toUpperCase())}»</div>
          <p>Todo está como lo dejaste: tus puntos, el ranking y el muro siguen intactos.</p>
          <button className="btn primary big" onClick={onClose}>Seguir jugando</button>
        </div>
      </div>}
    </div>
  )
}

function Malo({ fase, l, hablando }) {
  const ref = useRef(null), est = useRef({})
  est.current = { quien: hablando && fase === 'malo' ? l.q : null, becario: l.q === 'b' || !!l.cable, cable: !!l.cable, susto: !!l.susto }
  useEffect(() => {
    let raf, t0 = performance.now()
    const pinta = crearEscena(ref.current), q = quieto()
    const f = (now) => {
      const t = (now - t0) / 1000, caja = ref.current.parentNode.querySelector('.hk-caja')
      pinta(t, { ...est.current, quieto: q, abre: Math.min(1, Math.max(0, (t - 0.25) * 2.2)), caja: caja ? ref.current.clientHeight - caja.offsetTop : 200 })
      raf = requestAnimationFrame(f)
    }
    raf = requestAnimationFrame(f)
    return () => cancelAnimationFrame(raf)
  }, [])
  return <canvas ref={ref} />
}

// La pantalla que se rompe es una copia de lo que hay en la app en ese momento; la de verdad ni se toca.
function Rotura() {
  const ref = useRef(null)
  useLayoutEffect(() => {
    const app = document.querySelector('.app')
    if (!app) return
    const r = app.getBoundingClientRect(), capas = [...ref.current.children]
    capas.forEach((capa) => {
      const c = app.cloneNode(true)
      c.querySelectorAll('.hk').forEach((x) => x.remove())
      c.style.cssText = `position:absolute;margin:0;top:${r.top}px;left:${r.left}px;width:${r.width}px`
      const t = c.querySelector('.top > span'); if (t) t.textContent = 'Team Pringado'
      c.querySelectorAll('.tabs button').forEach((b) => { if (b.lastChild?.nodeType === 3) b.lastChild.data = 'MÍO' })
      capa.appendChild(c)
    })
    const [base, ...tiras] = capas
    const mueve = () => {
      base.style.transform = `translateX(${(Math.random() - 0.5) * 10}px) skewX(${(Math.random() - 0.5) * 3}deg)`
      tiras.forEach((x) => {
        const a = Math.random() * 88, h = 4 + Math.random() * 16
        x.style.clipPath = `inset(${a}% 0 ${Math.max(0, 100 - a - h)}% 0)`
        x.style.transform = `translateX(${(Math.random() - 0.5) * 90}px)`
      })
    }
    mueve()
    const i = setInterval(mueve, 95)
    return () => clearInterval(i)
  }, [])
  return <div className="hk-rota" ref={ref} aria-hidden="true"><div /><div className="r" /><div className="c" /><div /></div>
}
