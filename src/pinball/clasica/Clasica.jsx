// La 2D de siempre: la máquina tal y como era el 31 de diciembre, para quien la prefiera a la de 3D. Mismos premios y misma clasificación
import { useEffect, useRef, useState } from 'react'
import { faceSrc } from '../../caras'
import { corto } from '../../casino'
import { crupierSrc } from '../../crupier'
import { MuteBtn } from '../../games/portada'
import { musica } from '../../games/musica'
import { sfx } from '../../games/sfx'
import { useAtras, useWakeLock } from '../../ui'
import { ESCALONES, cobro } from '../premios'
import { AMIGOS, BOLAS, Mesa } from './mesa'
import { Pintor } from './pinta'
import { musiquilla, suena } from './son'
import './clasica.css'

const miles = (n) => n.toLocaleString('es-ES'), de = (l) => l[Math.floor(Math.random() * l.length)]
// Lo que va soltando Don Piña mientras se juega: [qué ha pasado, cada cuánto como mucho lo dice, cara, frases]
const DICE = {
  bola: [0, 'guino', ['Dos palas, una bola y ninguna excusa.', 'Izquierda y derecha. Más fácil, imposible.', 'Yo invito a la bola. La caída, por tu cuenta.', 'Mucho pulso y poca prisa.']],
  salvada: [6, 'guino', ['Esta la pago yo. La siguiente, no.', 'Cortesía de la casa. Que no se acostumbre nadie.', 'La he cogido al vuelo. Con guantes.']],
  pierde: [0, 'pena', ['Por el medio. Siempre por el medio.', 'Se ha ido a bañarse al Guadalquivir.', 'Un minuto de silencio por esa bola.', 'Eso ha dolido hasta en las hojas.']],
  malo: [0, 'ojos', ['¡Ese es el del saco! ¡Dale!', 'No lo mires a los ojos. Dale con la bola.']],
  vencido: [0, 'risa', ['¡Y sin despeinarme!', 'Que devuelva también mi paraguas.']],
  feria: [0, 'gafas', ['¡Ya huele a pescaíto!', 'Yo de aquí no me muevo hasta el domingo.', 'Que alguien me sujete el sombrero.']],
  noria: [14, 'ojos', ['Desde arriba se ve todo menos el aparcamiento.', 'Una vueltecita y a trabajar.']],
  caseta: [5, 'guino', ['Esta ronda la apunto a tu nombre.', 'Caseta pública. Hoy, por lo menos.']],
  rebujito: [0, 'risa', ['¡Tres bolas! Así no hay quien aparque.']],
  campana: [6, 'ojos', ['¡Vaya brazo! Y eso que era la bola.']],
  petardo: [10, 'gafas', ['¡Agárrate, que vamos para arriba!']],
  mision: [0, 'risa', ['Encargo hecho. Te doy otro, que te veo con ganas.', 'Apuntado en la libreta. Siguiente.']],
  torre: [12, 'gafas', ['Treinta y cinco rampas y ni un ascensor.', 'Qué vistas. Desde ahí se ve mi casa.']],
  gordo: [5, 'ojos', ['¡El gordo! Sujetadme el martini.', '¡Eso ya paga la cena!']],
  tragaperras: [0, 'guino', ['A ver qué sale. Yo no he tocado nada.']],
  foto: [0, 'risa', ['¡Todos en la foto! Y nadie con los ojos cerrados.']],
  flojo: [4, 'harto', ['Con más ganas, que no muerde.']],
  empujon: [4, 'harto', ['Se había dormido la bola. La he empujado yo.']],
}

// nota.pon apunta la partida en el móvil, por si se corta; Bolas es el selector de bola; taller lleva la que se ha elegido
export default function Clasica({ d, me, stake, id, nota, taller, Bolas, pruebas, alAcabar }) {
  const cv = useRef(null), caja = useRef(null), marca = useRef(null), mision = useRef(null), regla = useRef(null), M = useRef(null), parada = useRef(false), dedos = useRef(new Map()), hecho = useRef({ vencidos: 0, misiones: 0, amigos: 0, combo: 0 })
  const [bola, setBola] = useState(1), [dice, setDice] = useState(null), [nivel, setNivel] = useState(0), [pausa, setPausa] = useState(null)
  const gente = d.gente
  parada.current = !!pausa
  useWakeLock(true)
  useAtras(true, () => setPausa((p) => p || 'salir'))
  useEffect(() => {
    const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches, dicho = {}
    const grupo = gente.slice(0, AMIGOS), pintor = new Pintor(cv.current, grupo.map((p) => ({ idle: faceSrc(p.name) || crupierSrc(), happy: faceSrc(p.name, 'happy') })), quieto)
    let vivo = true, raf = 0, antes = 0, apuntado = 0, visto = -1, tier = 0, tm = 0
    const yo = grupo.findIndex((p) => p.id === me.id), orden = grupo.map((_, i) => i).filter((i) => i !== yo).sort(() => Math.random() - 0.5)
    const habla = (q) => { const x = DICE[q], ya = performance.now(); if (!x || ya - (dicho[q] ?? -1e9) < x[0] * 1000) return; dicho[q] = ya; clearTimeout(tm); setDice({ t: de(x[2]), c: x[1] }); tm = setTimeout(() => setDice(null), 2300) }
    const cola = []
    const m = (M.current = new Mesa((q, x) => (M.current ? avisa(q, x) : cola.push([q, x])), yo < 0 ? orden : [yo, ...orden])) // la primera cara es la de quien juega
    m.nombre = (i) => `¡${corto(grupo[i].name)}!`
    function avisa(q, x) {
      pintor.evento(q, x || {}, m); suena(q, x || {}); habla(q)
      if (q === 'bola') setBola(x.n)
      if (q === 'vencido') hecho.current.vencidos++
      if (q === 'mision') hecho.current.misiones++
      if (q === 'amigo') hecho.current.amigos++
      if (q === 'fin') { musiquilla.para(); setTimeout(() => acaba(), 500) }
    }
    const acaba = (M.acaba = () => { if (vivo) { vivo = false; alAcabar({ puntos: m.puntos, ...hecho.current, foto: retrato() }) } })
    const retrato = () => { try { const c = document.createElement('canvas'), v = cv.current; c.width = 240; c.height = Math.round((240 * v.height) / v.width); c.getContext('2d').drawImage(v, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', 0.7) } catch { return null } } // la mesa como ha quedado, para el fondo del final
    cola.forEach(([q, x]) => avisa(q, x))
    const mide = () => pintor.medida(caja.current.clientWidth, caja.current.clientHeight, Math.min(2.5, window.devicePixelRatio || 1))
    const ro = new ResizeObserver(mide); ro.observe(caja.current); mide()
    const vuelta = (t) => {
      if (!vivo) return
      raf = requestAnimationFrame(vuelta)
      const dt = Math.min(0.05, (t - (antes || t)) / 1000); antes = t
      if (parada.current) return
      if (pruebas && window.__pbBot) window.__pbBot(m)
      m.avanza(dt); musiquilla.marcha = m.multi && !m.enMuelle; musiquilla.feria = pintor.piso === 1
      const pide = `Misión: ${m.mision.t}${m.mision.n > 1 ? ` (${m.van} de ${m.mision.n})` : ''}`; if (mision.current && mision.current.textContent !== pide) mision.current.textContent = pide
      if (m.puntos !== visto) {
        visto = m.puntos; if (marca.current) marca.current.textContent = miles(visto)
        const n = ESCALONES.filter((e) => visto >= e.p).length, a = n ? ESCALONES[n - 1].p : 0, b = ESCALONES[n]?.p
        if (regla.current) regla.current.style.transform = `scaleX(${b ? (n + (visto - a) / (b - a)) / 5 : 1})`
        if (n > tier) { tier = n; setNivel(n); sfx.star() }
      }
      pintor.tipo = taller.bola; pintor.pinta(m, dt); hecho.current.combo = Math.max(hecho.current.combo, m.combo)
      if (t - apuntado > 1500) { apuntado = t; nota.pon({ id, de: me.id, n: m.puntos }) }
    }
    pintor.listo().then(() => { if (vivo) { mide(); raf = requestAnimationFrame(vuelta) } })
    musica.stop(0); musiquilla.toca()
    // mandos: media pantalla para cada pala; con la bola en el muelle, cualquier dedo tira de él
    const pulsa = (k, lado) => { if (parada.current) return; if (m.enMuelle && !m.enMuelle.auto) { dedos.current.set(k, 'm'); m.carga(true) } else { dedos.current.set(k, lado); m.pala(lado, true) } }
    const suelta = (k) => { const l = dedos.current.get(k); if (l == null) return; dedos.current.delete(k); if (l === 'm') m.carga(false); else if (![...dedos.current.values()].includes(l)) m.pala(l, false) }
    const el = caja.current, abajo = (e) => { e.preventDefault(); try { el.setPointerCapture(e.pointerId) } catch {} ; const r = el.getBoundingClientRect(); pulsa(e.pointerId, e.clientX - r.left < r.width / 2 ? 0 : 1) }, arriba = (e) => suelta(e.pointerId), nada = (e) => e.preventDefault()
    const TECLA = { ArrowLeft: 0, KeyZ: 0, KeyA: 0, ArrowRight: 1, KeyM: 1, KeyL: 1, Space: 1, ArrowDown: 1 }
    const kd = (e) => { if (e.code === 'Escape') { setPausa((p) => (p ? null : 'pausa')); return } if (e.repeat || !(e.code in TECLA)) return; e.preventDefault(); pulsa(e.code, TECLA[e.code]) }, ku = (e) => suelta(e.code)
    const oculta = () => { if (document.hidden && !m.fin) { dedos.current.clear(); m.pala(0, false); m.pala(1, false); m.cargando = false; m.tirador = 0; setPausa((p) => p || 'pausa') } }
    el.addEventListener('pointerdown', abajo); for (const e of ['pointerup', 'pointercancel']) el.addEventListener(e, arriba)
    for (const e of ['touchstart', 'touchmove', 'contextmenu']) el.addEventListener(e, nada, { passive: false })
    window.addEventListener('keydown', kd); window.addEventListener('keyup', ku); document.addEventListener('visibilitychange', oculta)
    if (pruebas && window.__pbVer) window.__pbVer(m, { p: pintor, cv: cv.current })
    return () => { vivo = false; cancelAnimationFrame(raf); clearTimeout(tm); ro.disconnect(); musiquilla.para(); window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); document.removeEventListener('visibilitychange', oculta) }
  }, [])
  return (
    <div className="pbc" role="dialog" aria-modal="true" aria-label="Piñaball">
      <div className="pbc-hud">
        <div className="pbc-fila">
          <img className="pbc-don" src={crupierSrc(dice?.c || 'normal')} alt="" draggable={false} />
          <div className="pbc-marca"><div><strong ref={marca}>0</strong><span role="img" aria-label={`Bola ${bola} de ${BOLAS}`}>{Array.from({ length: BOLAS }, (_, i) => <i key={i} className={i >= bola - 1 ? 'q' : ''} />)}</span></div>{dice && <p key={dice.t}>{dice.t}</p>}<p ref={mision} className="mi" hidden={!!dice} /></div>
          <MuteBtn className="pb-bt" />
          <button className="pb-bt" aria-label="Salir" onClick={() => setPausa('salir')}>✕</button>
        </div>
        <div className="pbc-regla" aria-hidden="true"><u ref={regla} />{ESCALONES.map((e, i) => <span key={i} className={i < nivel ? 'si' : ''}>{cobro(e.p, stake)}</span>)}</div>
      </div>
      <div className="pbc-caja" ref={caja}><canvas ref={cv} /></div>
      {pausa && (
        <div className="pb-ventana"><div className="cs-felt">
          <h2>{pausa === 'salir' ? '¿Lo dejas?' : 'En pausa'}</h2>
          <p>{pausa === 'salir' ? 'Se cobra lo que lleves hasta ahora y la partida se acaba.' : 'La bola te espera donde estaba.'}</p>
          <p className="pb-cual">Tu bola</p><Bolas taller={taller} />
          <button className="cs-go" onClick={() => { sfx.tap(); setPausa(null) }}>Seguir jugando</button>
          <button className="pb-otra" onClick={() => { sfx.tap(); M.acaba?.() }}>Acabar la partida</button>
        </div></div>
      )}
    </div>
  )
}
