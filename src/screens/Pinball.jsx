import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Avatar, faceSrc } from '../caras'
import { corto, quien } from '../casino'
import Confeti from '../confeti'
import { crupierSrc } from '../crupier'
import { fanfarria } from '../fanfarria'
import { MuteBtn } from '../games/portada'
import { musica } from '../games/musica'
import { sfx } from '../games/sfx'
import { AMIGOS, BOLAS, GOLPES, MISIONES, Mesa } from '../pinball/mesa'
import { Pintor } from '../pinball/pinta'
import { ESCALONES, FICHAS, cobro, siguiente } from '../pinball/premios'
import { musiquilla, suena } from '../pinball/son'
import { notify, useAtras, useOcupado, useWakeLock } from '../ui'
import { Pin } from './CasinoHoy'
import './pinball.css'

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

// La partida en marcha se apunta en el móvil: si se corta la app o la conexión, se cobra al volver
const NOTA = 'tp_pinaball'
const nota = { lee: () => { try { return JSON.parse(localStorage.getItem(NOTA)) } catch { return null } }, pon: (x) => { try { if (x) localStorage.setItem(NOTA, JSON.stringify(x)); else localStorage.removeItem(NOTA) } catch { /* sin almacenamiento */ } } }

// La máquina a pantalla completa. Juega sola con las reglas de mesa.js y avisa al acabar
function Maquina({ d, me, stake, id, alAcabar }) {
  const cv = useRef(null), caja = useRef(null), marca = useRef(null), mision = useRef(null), regla = useRef(null), M = useRef(null), parada = useRef(false), dedos = useRef(new Map()), hecho = useRef({ vencidos: 0, misiones: 0, amigos: 0 })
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
      if (q === 'fin') { musiquilla.para(); setTimeout(() => vivo && alAcabar({ puntos: m.puntos, ...hecho.current }), 500) }
    }
    cola.forEach(([q, x]) => avisa(q, x))
    const mide = () => pintor.medida(caja.current.clientWidth, caja.current.clientHeight, Math.min(2.5, window.devicePixelRatio || 1))
    const ro = new ResizeObserver(mide); ro.observe(caja.current); mide()
    const vuelta = (t) => {
      raf = requestAnimationFrame(vuelta)
      const dt = Math.min(0.05, (t - (antes || t)) / 1000); antes = t
      if (parada.current) return
      if (window.__pbBot) window.__pbBot(m)
      m.avanza(dt); musiquilla.marcha = m.multi && !m.enMuelle; musiquilla.feria = pintor.piso === 1
      const pide = `Misión: ${m.mision.t}${m.mision.n > 1 ? ` (${m.van} de ${m.mision.n})` : ''}`; if (mision.current && mision.current.textContent !== pide) mision.current.textContent = pide
      if (m.puntos !== visto) {
        visto = m.puntos; if (marca.current) marca.current.textContent = miles(visto)
        const n = ESCALONES.filter((e) => visto >= e.p).length, a = n ? ESCALONES[n - 1].p : 0, b = ESCALONES[n]?.p
        if (regla.current) regla.current.style.transform = `scaleX(${b ? (n + (visto - a) / (b - a)) / 5 : 1})`
        if (n > tier) { tier = n; setNivel(n); sfx.star() }
      }
      pintor.pinta(m, dt)
      if (t - apuntado > 1500) { apuntado = t; nota.pon({ id, de: me.id, n: m.puntos }) }
    }
    pintor.listo().then(() => { if (vivo) { mide(); raf = requestAnimationFrame(vuelta) } })
    musica.stop(0); musiquilla.toca()
    // mandos: media pantalla para cada pala; con la bola en el muelle, cualquier dedo tira de él
    const pulsa = (k, lado) => { if (parada.current) return; if (m.enMuelle && !m.enMuelle.auto) { dedos.current.set(k, 'm'); m.carga(true) } else { dedos.current.set(k, lado); m.pala(lado, true) } }
    const suelta = (k) => { const l = dedos.current.get(k); if (l == null) return; dedos.current.delete(k); if (l === 'm') m.carga(false); else if (![...dedos.current.values()].includes(l)) m.pala(l, false) }
    const el = caja.current, abajo = (e) => { e.preventDefault(); try { el.setPointerCapture(e.pointerId) } catch {} ; const r = el.getBoundingClientRect(); pulsa(e.pointerId, e.clientX - r.left < r.width / 2 ? 0 : 1) }, arriba = (e) => suelta(e.pointerId), nada = (e) => e.preventDefault()
    const TECLA = { ArrowLeft: 0, KeyZ: 0, KeyA: 0, ArrowRight: 1, KeyM: 1, KeyL: 1, Space: 1, ArrowDown: 1 }
    const kd = (e) => { if (e.repeat || !(e.code in TECLA)) return; e.preventDefault(); pulsa(e.code, TECLA[e.code]) }, ku = (e) => suelta(e.code)
    const oculta = () => { if (document.hidden && !m.fin) { dedos.current.clear(); m.pala(0, false); m.pala(1, false); m.cargando = false; m.tirador = 0; setPausa((p) => p || 'pausa') } }
    el.addEventListener('pointerdown', abajo); for (const e of ['pointerup', 'pointercancel']) el.addEventListener(e, arriba)
    for (const e of ['touchstart', 'touchmove', 'contextmenu']) el.addEventListener(e, nada, { passive: false })
    window.addEventListener('keydown', kd); window.addEventListener('keyup', ku); document.addEventListener('visibilitychange', oculta)
    if (window.__pbVer) window.__pbVer(m, pintor)
    return () => { vivo = false; cancelAnimationFrame(raf); clearTimeout(tm); ro.disconnect(); musiquilla.para(); window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); document.removeEventListener('visibilitychange', oculta) }
  }, [])
  return (
    <div className="pb" role="dialog" aria-modal="true" aria-label="Piñaball">
      <div className="pb-hud">
        <div className="pb-fila">
          <img className="pb-don" src={crupierSrc(dice?.c || 'normal')} alt="" draggable={false} />
          <div className="pb-marca"><div><strong ref={marca}>0</strong><span role="img" aria-label={`Bola ${bola} de ${BOLAS}`}>{Array.from({ length: BOLAS }, (_, i) => <i key={i} className={i >= bola - 1 ? 'q' : ''} />)}</span></div>{dice && <p key={dice.t}>{dice.t}</p>}<p ref={mision} className="mi" hidden={!!dice} /></div>
          <MuteBtn className="pb-bt" />
          <button className="pb-bt" aria-label="Salir" onClick={() => setPausa('salir')}>✕</button>
        </div>
        <div className="pb-regla" aria-hidden="true"><u ref={regla} />{ESCALONES.map((e, i) => <span key={i} className={i < nivel ? 'si' : ''}>{cobro(e.p, stake)}</span>)}</div>
      </div>
      <div className="pb-caja" ref={caja}><canvas ref={cv} /></div>
      {pausa && (
        <div className="pb-ventana"><div className="cs-felt">
          <h2>{pausa === 'salir' ? '¿Lo dejas?' : 'En pausa'}</h2>
          <p>{pausa === 'salir' ? 'Se cobra lo que lleves hasta ahora y la partida se acaba.' : 'La bola te espera donde estaba.'}</p>
          <button className="cs-go" onClick={() => { sfx.tap(); setPausa(null) }}>Seguir jugando</button>
          <button className="pb-otra" onClick={() => { sfx.tap(); alAcabar({ puntos: M.current.puntos, ...hecho.current }) }}>Acabar la partida</button>
        </div></div>
      )}
    </div>
  )
}

function Final({ r, stake, mejor, saldo, onOtra, onSalir }) {
  const paga = cobro(r.puntos, stake), s = siguiente(r.puntos), gana = paga > stake, record = r.puntos > mejor
  const [listo, setListo] = useState(false) // los dedos siguen dándole a las palas cuando sale esto: que no empiecen otra sin querer
  useEffect(() => { if (gana || record) fanfarria.tachan(paga >= stake * 4); else if (paga) sfx.good(); else sfx.bad(); const t = setTimeout(() => setListo(true), 1100); return () => clearTimeout(t) }, [])
  return (
    <div className="pb"><div className="pb-ventana" role="dialog" aria-modal="true" aria-label="Fin de la partida"><div className="cs-felt">
      <img className="don" src={crupierSrc(gana ? 'risa' : paga ? 'guino' : 'pena', '', gana ? 'copa' : paga ? '' : 'panuelo')} alt="" />
      <h2>{gana ? '¡Has cobrado!' : paga === stake ? 'Lo comido por lo servido' : paga ? 'Algo se salva' : 'La banca gana'}</h2>
      <div className="pb-total">{miles(r.puntos)}</div>
      {record && <p>⭐ Tu mejor marca de hoy</p>}
      <p>Cobras <Pin n={paga} /> por {stake} apostadas{s && <><br /><small>Te han faltado {miles(s.p - r.puntos)} puntos para cobrar {cobro(s.p, stake)}</small></>}</p>
      <div className="pb-datos"><span><b>{r.amigos}</b>{r.amigos === 1 ? 'amigo' : 'amigos'}</span><span><b>{r.misiones}</b>{r.misiones === 1 ? 'misión' : 'misiones'}</span><span><b>{r.vencidos}</b>{r.vencidos === 1 ? 'vez' : 'veces'} a «???»</span></div>
      <button className="cs-go" disabled={!listo || saldo < stake} onClick={onOtra}>{saldo < stake ? 'No te llegan las piñitas' : `Otra por ${stake}`}</button>
      <button className="pb-otra" disabled={!listo} onClick={onSalir}>Salir</button>
    </div></div>{gana && <Confeti power={150} y={0.35} />}</div>
  )
}

export default function Pinball({ A, me, d, reload, ve = null }) {
  const [x, setX] = useState(ve), [stake, setStake] = useState(20), [juego, setJuego] = useState(null), [fin, setFin] = useState(null)
  const cv = useRef(null)
  const lee = useCallback(() => A.pinball().then(setX).catch((e) => notify(e.message)), [A])
  // Lo que se quedara a medias se cobra al entrar. Repetirlo no cobra dos veces
  const cobra = useCallback(async (k, n) => {
    nota.pon({ id: k, de: me.id, n })
    try { const r = await A.pinballAcaba(k, n); nota.pon(null); return r } catch (e) { if (e.code === 'P0001') nota.pon(null); throw e }
  }, [A])
  useEffect(() => {
    const y = nota.lee()
    if (y?.de === me.id) cobra(y.id, y.n).then((r) => { if (r?.paga) { notify(`La partida que se quedó a medias: cobras ${r.paga} piñitas`); reload() } }).catch(() => {}).then(lee)
    else lee()
  }, [lee])
  useOcupado(!!juego || !!fin)
  // el cartel es la mesa de verdad, con las luces puestas
  useEffect(() => {
    if (juego || fin) return
    const p = new Pintor(cv.current, d.gente.slice(0, AMIGOS).map((q) => ({ idle: faceSrc(q.name) || crupierSrc(), happy: faceSrc(q.name, 'happy') })), true), m = new Mesa(), quieto = matchMedia('(prefers-reduced-motion: reduce)').matches
    let vivo = true, t = 0
    m.bolas = []; m.salva = 0; m.juntos = [0, 3, 5, 8, 11]; m.ole = [true, false, true, true]; m.faroles = [true, false, true, true, false]; m.enCaseta = 2; p.quieta = true
    p.listo().then(() => {
      if (!vivo || !cv.current) return
      const w = cv.current.clientWidth; p.medida(w, (w * 440) / 420, Math.min(2, window.devicePixelRatio || 1), 0)
      const pinta = () => { if (!vivo || !cv.current) return; m.coches.forEach((c) => (c.x = 196 + Math.sin(p.t * c.v + c.f) * c.a)); m.noria.a += 0.05; p.pinta(m, 0.1); if (!quieto) t = setTimeout(pinta, 100) }
      pinta()
    })
    return () => { vivo = false; clearTimeout(t) }
  }, [juego, fin])
  const saldo = d.yo.saldo
  const ocupada = useRef(false) // dos toques seguidos cobraban dos partidas: hasta que no acabe esta, no se pide otra
  async function empieza() {
    if (ocupada.current) return
    ocupada.current = true; sfx.tap()
    try { const r = await A.pinballEmpieza(stake); setFin(null); setJuego({ id: r.id, stake }); reload() } catch (e) { ocupada.current = false; notify(e.message) }
  }
  async function acaba(r) {
    ocupada.current = false; const mejor = x?.mejor || 0, k = juego.id
    setFin({ ...r, stake: juego.stake, mejor }); setJuego(null)
    try { await cobra(k, r.puntos) } catch (e) { notify(e.code === 'P0001' ? e.message : 'No hay conexión. Se cobra cuando vuelvas a entrar.') }
    await reload(); lee()
  }
  const esc = useMemo(() => ESCALONES.map((e) => ({ ...e, n: cobro(e.p, stake) })), [stake])
  const no = !x ? 'Encendiendo…' : saldo < stake ? 'No te llegan las piñitas' : null
  return (
    <>
      <div className="pb-cartel"><canvas ref={cv} aria-hidden="true" /><div className="pb-rotulo">Piñaball</div></div>
      <div className="cs-felt">
        <p className="cs-ask">Cuantos más puntos, más cobras</p>
        <ul className="pb-esc">{esc.map((e) => <li key={e.p} className={e.v === 1 ? 'si' : ''}><b>{e.n}</b>{e.p < 1e6 ? `${e.p / 1000} mil` : `${(e.p / 1e6).toLocaleString('es-ES')} mill.`}</li>)}</ul>
        <div className="cs-fichas">{FICHAS.map((n) => <button key={n} className={`fi f${n === 20 ? 25 : n} ${stake === n ? 'on' : ''}`} aria-pressed={stake === n} aria-label={`Apostar ${n}`} onClick={() => { sfx.tap(); setStake(n) }}>{n}</button>)}</div>
        <button className="cs-go" disabled={!!no} onClick={empieza}>{no || <>Jugar por {stake}<small>{BOLAS} bolas, todas las partidas que quieras</small></>}</button>
      </div>
      {x && (
        <div className="panel">
          <div className="pb-bote"><p>🏆 Bote de la mejor marca<small>Se lo lleva quien vaya primero a las 22:00</small></p><Pin n={x.bote} /></div>
          {x.ayer && <p className="pb-ayer">Ayer ganó {x.ayer.id === me.id ? 'tu marca' : quien(d, x.ayer.id).name}: {miles(x.ayer.puntos)} puntos y {x.ayer.n} piñitas</p>}
          {!x.rank.length && <p className="pb-ayer">Hoy no ha jugado nadie todavía. La primera marca es tuya.</p>}
          <div className="cs-ricos">{x.rank.map((r, i) => { const p = quien(d, r.id); return <div key={r.id} className={r.id === me.id ? 'me' : ''}><b className="pos">{i + 1}</b><Avatar name={p.name} emoji={p.emoji} size={40} mood={i ? 'idle' : 'happy'} /><span><b>{p.name}</b></span><b>{miles(r.puntos)}</b></div> })}</div>
        </div>
      )}
      <div className="panel rules">
        <h3>¿Cómo va?</h3>
        <ul className="pb-como">
          <li>Toca el lado izquierdo o el derecho de la pantalla para mover cada pala. Para sacar, mantén pulsado y suelta.</li>
          <li>La mesa tiene dos pisos y cada uno sus palas: arriba, la Feria; abajo, Triana. Si se te cuela arriba, caes abajo. Si se te cuela abajo, pierdes la bola.</li>
          <li>Para volver a la Feria, sube la bola por el carril de la izquierda y sale en petardo.</li>
          <li>En la Feria, enciende los cinco farolillos y todo vale el doble. Tres rebujitos en la caseta son tres bolas a la vez. Y dale fuerte al martillo, a ver si suena la campana.</li>
          <li>En Triana, dale {GOLPES} veces a una cara y esa persona entra en la foto. Si juntas a los catorce, premio gordo.</li>
          <li>Tira las letras de PIÑAS y sale «???». A los cuatro golpes suelta el saco y otra bola.</li>
          <li>Hay {MISIONES.length} misiones, de una en una. A la tercera te llevas una bola extra, y si las haces todas, premio gordo.</li>
        </ul>
      </div>
      {juego && createPortal(<Maquina key={juego.id} id={juego.id} d={d} me={me} stake={juego.stake} alAcabar={acaba} />, document.body)}
      {fin && createPortal(<Final r={fin} stake={fin.stake} mejor={fin.mejor} saldo={saldo} onOtra={empieza} onSalir={() => { sfx.tap(); setFin(null) }} />, document.body)}
    </>
  )
}
