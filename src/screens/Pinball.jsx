import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Avatar, faceSrc } from '../caras'
import { corto, quien } from '../casino'
import Confeti from '../confeti'
import { crupierSrc } from '../crupier'
import { MuteBtn } from '../games/portada'
import { musica } from '../games/musica'
import { sfx } from '../games/sfx'
import { TIPOS, dibujoDe, guarda, lee } from '../pinball/bolas'
import { MANOS, robot } from '../pinball/bot'
import { FERIA, FONDO } from '../pinball/arte'
import { Dmd } from '../pinball/dmd'
import { Charla } from '../pinball/frases'
import { AMIGOS, BOLAS, GOLPES, MISIONES, Mesa } from '../pinball/mesa'
import { ESCALONES, FICHAS, cobro, siguiente } from '../pinball/premios'
import { Son, libera, prepara, suelto } from '../pinball/son'
import { Taller, mesaElegida, pantalla, seCayo } from '../pinball/taller'
import { MALO, PINITA, simboloSrc } from '../tiendaArt'
import { notify, useAtras, useOcupado, useWakeLock } from '../ui'
import { Pin } from './CasinoHoy'
import './pinball.css'

const miles = (n) => n.toLocaleString('es-ES'), DPR = () => window.devicePixelRatio || 1
const sinPrisas = () => matchMedia('(prefers-reduced-motion: reduce)').matches, conTeclas = () => matchMedia('(hover: hover) and (pointer: fine)').matches, ancha = () => matchMedia('(min-aspect-ratio: 23/20) and (min-width: 640px)').matches
const FRENO = { vencido: 0.5, foto: 0.9, todas: 0.9, rebujito: 0.35, barcofin: 0.4, gordo: 0.18, amigo: 0.16, extra: 0.3 } // cámara lenta, en segundos

// La partida en marcha se apunta en el móvil: si se corta la app o la conexión, se cobra al volver
const NOTA = 'tp_pinaball', VISTAS = 'tp_pb2'
const nota = { lee: () => { try { return JSON.parse(localStorage.getItem(NOTA)) } catch { return null } }, pon: (x) => { try { if (x) localStorage.setItem(NOTA, JSON.stringify(x)); else localStorage.removeItem(NOTA) } catch { /* sin almacenamiento */ } } }
// El ranking es de siempre y el bote, del día. De lo que manda el servidor: la clasificación, mi mejor marca y lo que hay que pasar hoy para llevarse el bote (0 si ya voy primero o no ha jugado nadie)
const todos = (x) => x?.siempre || x?.rank || [], mia = (x) => x?.marca ?? x?.mejor ?? 0, aPorEl = (x, me) => { const r = x?.rank?.[0]; return r && r.id !== me.id ? r.puntos : 0 }
const jugadas = (suma) => { try { const n = +(localStorage.getItem(VISTAS) || 0); if (suma) localStorage.setItem(VISTAS, n + 1); return n } catch { return 0 } }
const dibujos = (gente) => ({ caras: gente.map((p) => ({ idle: faceSrc(p.name) || crupierSrc(), happy: faceSrc(p.name, 'happy') })), don: (k) => crupierSrc(k), simbolo: simboloSrc, malo: MALO, moneda: PINITA, nombres: gente.map((p) => corto(p.name)), quieto: sinPrisas() })

// Qué bola se usa. Se cambia antes de jugar o en la pausa, y cada móvil se acuerda de la suya
function EligeBola({ taller }) {
  const [k, setK] = useState(() => taller?.bola.k || lee())
  return (
    <div className="pb-bolas" role="group" aria-label="Elige tu bola">
      {TIPOS.map((t) => <button key={t.k} className={t.k === k ? 'on' : ''} aria-pressed={t.k === k} onClick={() => { sfx.tap(); guarda(t.k); setK(t.k); taller?.cambiaBola(t.k) }}><img src={dibujoDe(t.k)} alt="" draggable="false" />{t.n}</button>)}
    </div>
  )
}

// La mesa de 2D o la de 3D. Es el mismo juego: mismas reglas, mismos premios y misma clasificación
function EligeMesa({ mesa, elige, puede, cayo }) {
  return (
    <>
      <div className="pb-mesas" role="group" aria-label="Elige la mesa">
        {[['2d', '2D', 'La de siempre, mejorada'], ['3d', '3D', 'La nueva']].map(([k, t, s]) => <button key={k} className={k === mesa ? 'on' : ''} aria-pressed={k === mesa} onClick={() => { sfx.tap(); elige(k) }}><b>{t}</b>{s}</button>)}
      </div>
      {mesa === '3d' && !puede && <p className="pb-aviso">Este aparato no puede con la de 3D, así que la verás plana.</p>}
      {mesa === '2d' && cayo && <p className="pb-aviso">La última vez se cerró de golpe con la de 3D, así que te pongo la de 2D. Si quieres volver a probarla, toca 3D.</p>}
    </>
  )
}

const MUDO = { evento() {}, pinta() {}, medida() {}, espera() {} } // en 2D no hay marcador: lo cuentan la cabecera y los carteles de la mesa

// La máquina a pantalla completa. Juega sola con las reglas de mesa.js y avisa al acabar. En 3D lleva arriba el marcador de puntos de luz; en 2D, a Don Piña con los puntos y la misión
function Maquina({ d, me, stake, id, rank, mejor, bote, taller, trucos, en2d, alAcabar }) {
  const todo = useRef(null), caja = useRef(null), dm = useRef(null), regla = useRef(null), mio = useRef(null), tantos = useRef(null), pide = useRef(null), M = useRef(null), parada = useRef(false), hecho = useRef({ vencidos: 0, misiones: 0, amigos: 0, barcos: 0 })
  const gente = useMemo(() => d.gente.slice(0, AMIGOS), []), otros = useMemo(() => (rank || []).filter((r) => r.id !== me.id).sort((a, b) => b.puntos - a.puntos), [])
  const [nivel, setNivel] = useState(0), [pausa, setPausa] = useState(null), [pista, setPista] = useState(() => jugadas() < 3), [delante, setDelante] = useState(otros.length), [dice, setDice] = useState(null), teclas = useMemo(conTeclas, []), [quedan, setQuedan] = useState([1, 0]), [piso, setPiso] = useState(0)
  parada.current = !!pausa
  useWakeLock(true)
  useAtras(true, () => setPausa((p) => p || 'salir'))
  useEffect(() => {
    const quieto = sinPrisas(), dmd = en2d ? MUDO : new Dmd(dm.current, dibujos(gente)), son = new Son(), charla = new Charla(setDice), dedos = new Map()
    let vivo = true, raf = 0, antes = 0, apuntado = 0, visto = -1, tier = 0, freno = 0, batido = !mejor, empujo = 0, rodado = 0, esperando = 0, linea = '', reloj = 0, donde = 0
    const yo = gente.findIndex((p) => p.id === me.id), orden = gente.map((_, i) => i).filter((i) => i !== yo).sort(() => Math.random() - 0.5)
    const porPasar = [...(bote ? [{ bote: 1, puntos: bote }] : []), ...otros.filter((r) => r.puntos > mejor)].sort((a, b) => a.puntos - b.puntos), cola = [] // el bote de hoy, si lo lleva otra persona, y los que van por delante en el ranking
    const meta = (r) => (r.bote ? 'del bote' : `de ${corto(quien(d, r.id).name)}`)
    const deja = trucos || import.meta.env.DEV // las pruebas manejan la partida desde fuera; en la app de verdad, no
    if (!en2d) dmd.teclas = teclas; jugadas(true); M.current = null
    const avisa = (q, x = {}) => {
      if (q === 'fin') x = { bien: cobro(m.puntos, stake) > stake }
      taller.p?.evento(q, x, m); son.evento(q, x, m); dmd.evento(q, x, m); charla.evento(q, x, m); if (!quieto) freno = Math.max(freno, FRENO[q] || 0)
      if (q === 'lanza') setPista(false)
      if (q === 'bola' || q === 'extra') setQuedan([m.bola, m.extra])
      if (q === 'vencido') hecho.current.vencidos++
      if (q === 'mision') hecho.current.misiones++
      if (q === 'amigo') hecho.current.amigos++
      if (q === 'barcofin') hecho.current.barcos++
      if (q === 'fin') setTimeout(acaba, 1500)
    }
    const m = (M.current = new Mesa((q, x) => (M.current ? avisa(q, x) : cola.push([q, x])), yo < 0 ? orden : [yo, ...orden])) // la primera cara es la de quien juega
    m.nombre = (i) => `¡${corto(gente[i].name)}!`
    const acaba = () => { if (vivo) { vivo = false; alAcabar({ puntos: m.puntos, combo: m.maxCombo, ...hecho.current, foto: retrato() }) } }
    const retrato = () => { try { taller.p.pinta(m, 0); const c = document.createElement('canvas'), v = taller.cv; c.width = 240; c.height = Math.round((240 * v.height) / v.width); c.getContext('2d').drawImage(v, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', 0.7) } catch { return null } } // la mesa como ha quedado, para el fondo del final
    M.acaba = acaba
    cola.forEach(([q, x]) => avisa(q, x))
    const medidas = (en3d) => { const w = caja.current.clientWidth, h = caja.current.clientHeight; return en3d ? [w, h, DPR(), ancha() ? w * 0.045 : 0] : [w, h, DPR()] }
    const mide = () => { if (dm.current) dmd.medida(dm.current.parentNode.clientWidth, DPR()); if (caja.current) taller.mide() }, ro = new ResizeObserver(mide); ro.observe(caja.current); if (dm.current) ro.observe(dm.current.parentNode)
    const marca = () => { // a quién se va pasando, cuándo se empieza a cobrar…
      visto = m.puntos; if (mio.current) mio.current.textContent = miles(visto); setDelante(otros.filter((r) => r.puntos > visto).length)
      const n = ESCALONES.filter((e) => visto >= e.p).length, a = n ? ESCALONES[n - 1].p : 0, b = ESCALONES[n]?.p, sube = n > tier; tier = n; if (sube) setNivel(n)
      if (regla.current) { const q = b ? (n + (visto - a) / (b - a)) / ESCALONES.length : 1; regla.current.style.clipPath = `inset(0 ${(100 - q * 100).toFixed(2)}% 0 0)` }
      let paso = null, tuyo = false; while (porPasar.length && visto > porPasar[0].puntos) { const p = porPasar.shift(); if (p.bote) tuyo = true; else paso = p }
      if (paso && !porPasar.length) avisa('lider', { yo }); else if (tuyo) avisa('bote', { yo }); else if (paso) avisa('adelanta', { quien: gente.findIndex((p) => p.id === paso.id), yo }); else if (!batido && visto > mejor) avisa('record'); else if (sube) avisa('cobra', { paga: cobro(visto, stake) })
      if (paso || tuyo) taller.p?.cohete?.(3); if (visto > mejor) batido = true
    }
    const cabecera = (dt) => { // en 2D: los puntos ruedan hasta su sitio y debajo se turnan la misión y a quién se persigue
      if (rodado !== m.puntos && tantos.current) { rodado = m.puntos - rodado < 12 ? m.puntos : Math.ceil(rodado + (m.puntos - rodado) * Math.min(1, dt * 11)); tantos.current.textContent = miles(rodado); tantos.current.className = rodado >= 1e6 ? 'mil' : '' }
      reloj += dt; esperando = m.enMuelle && !m.enMuelle.auto && !m.tirador ? esperando + dt : 0
      const mi = m.mision, r = porPasar[0], caza = r && !m.enMuelle && reloj % 9 > 5.5, s = esperando > 3.5 ? (teclas ? 'Mantén Espacio y suelta' : 'Mantén pulsado y suelta') : caza ? `A ${miles(r.puntos - visto)} ${meta(r)}` : `${mi.t}${mi.n > 1 ? `, ${m.van} de ${mi.n}` : ''}`, e = pide.current
      if (e && s !== linea) { const igual = linea.split(/[,\d]/)[0] === s.split(/[,\d]/)[0]; linea = s; e.textContent = s; e.className = caza ? 'caza' : ''; if (!quieto) e.animate?.(igual ? [{ transform: 'scale(1.06)' }, { transform: 'none' }] : [{ opacity: 0, transform: 'translateY(7px)' }, { opacity: 1, transform: 'none' }], 200) }
      if (taller.p.piso !== donde) setPiso((donde = taller.p.piso))
    }
    const vuelta = (t) => {
      if (!vivo) return
      raf = requestAnimationFrame(vuelta)
      const real = t - (antes || t), dt = Math.min(0.05, real / 1000); antes = t
      if (!taller.p) { dmd.espera(dt); return }
      if (parada.current) { son.reposa(); return }
      if (deja && window.__pbBot) window.__pbBot(m)
      freno = Math.max(0, freno - dt); charla.avanza(dt); m.avanza(freno > 0 ? dt * 0.3 : dt); if (m.puntos !== visto) marca()
      const r = porPasar[0]; dmd.rival = r ? { de: meta(r), falta: r.puntos - visto } : null
      son.marcha(m, taller.p.piso === 1); dmd.pinta(m, dt); taller.ritmo(real); taller.p.pinta(m, dt); if (en2d) cabecera(dt)
      if (t - apuntado > 1500) { apuntado = t; nota.pon({ id, de: me.id, n: m.puntos }) }
    }
    taller.coloca(caja.current, medidas, (p) => { if (!taller.en3d) { if (en2d) p.conCarteles(); else p.carteles = null } }); mide(); raf = requestAnimationFrame(vuelta); musica.stop(0)
    // mandos: media pantalla para cada pala; con la bola en el muelle, cualquier dedo tira de él; y un deslizón rápido empuja la máquina
    const pulsa = (k, lado) => { if (parada.current) return; if (m.enMuelle && !m.enMuelle.auto) { dedos.set(k, 'm'); m.carga(true) } else { dedos.set(k, lado); m.pala(lado, true) } }
    const suelta = (k) => { const l = dedos.get(k); if (l == null) return; dedos.delete(k); if (l === 'm') m.carga(false); else if (![...dedos.values()].includes(l)) m.pala(l, false) }
    const empuja = (x, y) => { const ya = performance.now(); if (parada.current || ya - empujo < 450) return; empujo = ya; m.empuja(x, y) }
    const el = todo.current, rastro = new Map(), fuera = (e) => e.target.closest?.('button, .pb-ventana')
    const abajo = (e) => { if (fuera(e)) return; e.preventDefault(); try { el.setPointerCapture(e.pointerId) } catch { /* ya se ha ido */ } rastro.set(e.pointerId, [[e.clientX, e.clientY, e.timeStamp]]); pulsa(e.pointerId, e.clientX < el.clientWidth / 2 ? 0 : 1) }
    const mueve = (e) => { const l = rastro.get(e.pointerId); if (!l || dedos.get(e.pointerId) === 'm') return; l.push([e.clientX, e.clientY, e.timeStamp]); while (l.length > 1 && e.timeStamp - l[0][2] > 170) l.shift(); const dx = e.clientX - l[0][0], dy = e.clientY - l[0][1], h = Math.hypot(dx, dy); if (h > 46) { rastro.set(e.pointerId, [[e.clientX, e.clientY, e.timeStamp]]); empuja(dx / h, dy / h) } }
    const arriba = (e) => { rastro.delete(e.pointerId); suelta(e.pointerId) }, nada = (e) => { if (!fuera(e)) e.preventDefault() }
    const TECLA = { ArrowLeft: 0, KeyZ: 0, KeyA: 0, ArrowRight: 1, KeyM: 1, KeyL: 1, Space: 1, ArrowDown: 1 }, EMPUJA = { KeyQ: [1, 0], KeyE: [-1, 0], ArrowUp: [0, -1], KeyW: [0, -1] }
    const kd = (e) => { if (e.code === 'Escape') { setPausa((p) => (p ? null : 'pausa')); return } if (EMPUJA[e.code]) { e.preventDefault(); if (!e.repeat) empuja(...EMPUJA[e.code]); return } if (!(e.code in TECLA) || (parada.current && e.code === 'Space')) return; e.preventDefault(); if (!e.repeat) pulsa(e.code, TECLA[e.code]) }, ku = (e) => suelta(e.code)
    const para = () => { dedos.clear(); rastro.clear(); m.pala(0, false); m.pala(1, false); m.cargando = false; m.tirador = 0 }, oculta = () => { if (document.hidden && !m.fin) { para(); setPausa((p) => p || 'pausa') } }
    M.para = para
    el.addEventListener('pointerdown', abajo); el.addEventListener('pointermove', mueve); for (const e of ['pointerup', 'pointercancel']) el.addEventListener(e, arriba)
    for (const e of ['touchstart', 'touchmove', 'contextmenu']) el.addEventListener(e, nada, { passive: false })
    window.addEventListener('keydown', kd); window.addEventListener('keyup', ku); document.addEventListener('visibilitychange', oculta); window.addEventListener('blur', para)
    if (deja && window.__pbVer) window.__pbVer(m, taller, son, en2d ? null : dmd)
    return () => { vivo = false; cancelAnimationFrame(raf); ro.disconnect(); son.para(); taller.quita(caja.current); window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); document.removeEventListener('visibilitychange', oculta); window.removeEventListener('blur', para) }
  }, [])
  useEffect(() => { if (pausa) M.para?.() }, [pausa])
  useEffect(() => { if (!dice) return; const q = setTimeout(() => setDice(null), dice.dura * 1000); return () => clearTimeout(q) }, [dice])
  const bolita = useMemo(() => dibujoDe(taller.bola.k), [taller.bola.k])
  const filas = [...otros]; filas.splice(delante, 0, { id: me.id, yo: true }); const desde = Math.max(0, Math.min(filas.length - 6, delante - 3))
  return (
    <div className={`pb ${en2d ? 'dos' : ''}`} role="dialog" aria-modal="true" aria-label="Piñaball" ref={todo}>
      {en2d && <div className="pb-tras" aria-hidden="true"><i style={{ backgroundImage: `url("${FONDO}")` }} /><i className={piso ? 'si' : ''} style={{ backgroundImage: `url("${FERIA}")` }} /></div>}
      <div className="pb-panel">
        {en2d ? (
          <div className="pb-hud">
            <img className={dice ? 'habla' : ''} src={crupierSrc(dice?.cara || 'normal')} alt="" draggable="false" />
            <div>
              <div className="pb-tantos"><strong ref={tantos}>0</strong><span role="img" aria-label={`Bola ${quedan[0]} de ${BOLAS}`}>{Array.from({ length: BOLAS + quedan[1] }, (_, i) => <i key={i} className={i >= BOLAS ? 'si mas' : i >= quedan[0] - 1 ? 'si' : ''} style={i >= quedan[0] - 1 ? { backgroundImage: `url("${bolita}")` } : undefined} />)}</span></div>
              {dice && <p className="di" key={dice.n}>{dice.s}</p>}
              <p className="mi" hidden={!!dice}><b ref={pide} /></p>
            </div>
          </div>
        ) : <div className="pb-marco"><canvas ref={dm} role="img" aria-label="Marcador" /></div>}
        <div className="pb-regla" aria-hidden="true">{[null, regla].map((r, k) => <div key={k} ref={r} className={r ? 'va' : ''}>{ESCALONES.map((e, i) => <span key={i} className={i === nivel - 1 ? 'si' : ''}>{cobro(e.p, stake)}</span>)}</div>)}</div>
        <ol className="pb-tabla"><li className="t">Ranking</li>{filas.slice(desde, desde + 6).map((r, i) => { const p = quien(d, r.id); return <li key={r.id} className={r.yo ? 'yo' : ''}><b>{desde + i + 1}</b><Avatar name={p.name} emoji={p.emoji} size={30} mood={r.yo ? 'happy' : 'idle'} /><span className="n">{r.yo ? 'Ahora' : corto(p.name)}</span><em ref={r.yo ? mio : null}>{r.yo ? '0' : miles(r.puntos)}</em></li> })}</ol>
        {dice && !en2d && !pausa && <p className="pb-dice" key={dice.n}><img src={crupierSrc(dice.cara)} alt="Don Piña" /><span>{dice.s}</span></p>}
      </div>
      <div className="pb-caja" ref={caja} />
      <div className="pb-bts"><MuteBtn className="pb-bt" /><button className="pb-bt" aria-label="Salir" onClick={() => setPausa('salir')}>✕</button></div>
      {trucos && <button className="pb-atajos" onClick={() => setPausa('atajos')}>Atajos</button>}
      {pista && !pausa && <div className="pb-pista">{teclas ? <><p><kbd>Espacio</kbd> Mantén y suelta para sacar</p><p><kbd>←</kbd><kbd>→</kbd> Las palas</p><p><kbd>Q</kbd><kbd>↑</kbd><kbd>E</kbd> Empujar la máquina</p></> : <><p><i className="saca" />Mantén pulsado y suelta para sacar</p><p><i className="lados" />Toca a cada lado: las palas</p><p><i className="desliza" />Desliza rápido el dedo: empujón</p></>}</div>}
      {pausa === 'atajos' && (
        <div className="pb-ventana" role="dialog" aria-modal="true" aria-label="Atajos del ensayo"><div className="cs-felt">
          <h2>Atajos del ensayo</h2><p>Para ver cada cosa sin tener que conseguirla. En el juego de verdad no salen.</p>
          <p><small>{taller.en3d ? `Mesa en 3D, nitidez al ${Math.round((100 * taller.p.pr) / pantalla())} %` : en2d ? `Mesa en 2D, nitidez al ${Math.round((100 * taller.p.k) / (taller.p.e * pantalla()))} %` : 'Mesa plana: este aparato va justo para la de 3D'}{(taller.en3d ? taller.va : taller.p.ms) ? `, a ${Math.round(1000 / (taller.en3d ? taller.va : taller.p.ms))} imágenes por segundo` : ''}</small></p>
          <div className="pb-trucos">{trucos.map(([t, f]) => <button key={t} onClick={() => { sfx.tap(); setPausa(null); f(M.current) }}>{t}</button>)}</div>
          <button className="pb-otra" onClick={() => setPausa(null)}>Seguir jugando</button>
        </div></div>
      )}
      {(pausa === 'salir' || pausa === 'pausa') && (
        <div className="pb-ventana" role="dialog" aria-modal="true" aria-label={pausa === 'salir' ? '¿Lo dejas?' : 'En pausa'}><div className="cs-felt">
          <h2>{pausa === 'salir' ? '¿Lo dejas?' : 'En pausa'}</h2>
          <p>{pausa === 'salir' ? 'Se cobra lo que lleves hasta ahora y la partida se acaba.' : 'La bola te espera donde estaba.'}</p>
          <p className="pb-cual">Tu bola</p><EligeBola taller={taller} />
          <button className="cs-go" onClick={() => { sfx.tap(); setPausa(null) }}>Seguir jugando</button>
          <button className="pb-otra" onClick={() => { sfx.tap(); M.acaba?.() }}>Acabar la partida</button>
        </div></div>
      )}
    </div>
  )
}

// El recuento: los puntos suben, se encienden los escalones y se ve en qué puesto del ranking queda
function Final({ r, d, me, stake, mejor, rank, bote, saldo, onOtra, onSalir }) {
  const paga = cobro(r.puntos, stake), s = siguiente(r.puntos), gana = paga > stake, record = r.puntos > mejor, total = useRef(null)
  const [listo, setListo] = useState(false), [nivel, setNivel] = useState(0), [fin, setFin] = useState(false) // listo: los dedos siguen dándole a las palas cuando sale esto, que no empiecen otra sin querer
  const otros = (rank || []).filter((x) => x.id !== me.id), marca = Math.max(mejor, r.puntos), tabla = [...otros, { id: me.id, puntos: marca, yo: true }].sort((a, b) => b.puntos - a.puntos), puesto = tabla.findIndex((x) => x.yo), antes = mejor ? otros.filter((x) => x.puntos > mejor).length : otros.length, desde = Math.max(0, Math.min(tabla.length - 4, puesto - 1))
  useEffect(() => {
    const t0 = performance.now(), dura = sinPrisas() ? 1 : Math.min(1700, 700 + r.puntos / 250); let raf = 0, n = 0, tic = 0
    const sube = (t) => {
      const u = Math.min(1, (t - t0) / dura), v = Math.round(r.puntos * (1 - (1 - u) ** 2.2)); if (total.current) total.current.textContent = miles(v)
      const k = ESCALONES.filter((e) => v >= e.p).length; if (k > n) { n = k; setNivel(k); suelto('carril', 0.6, 2 ** (k / 6)) } else if (t - tic > 70 && u < 1) { tic = t; suelto('tic', 0.3, 0.8 + u * 0.9) }
      if (u < 1) raf = requestAnimationFrame(sube); else { setFin(true); if (gana || (record && paga)) { suelto('_gordo', 0.8); suelto('monedas', 0.6, 1, 0.3); suelto('_bien', 0.4, 1, 0.5) } else if (paga) suelto('premio', 0.5); else suelto('_pierde', 0.6) }
    }
    raf = requestAnimationFrame(sube); const t = setTimeout(() => setListo(true), 1100); return () => { cancelAnimationFrame(raf); clearTimeout(t) }
  }, [])
  const titulo = !puesto && record && otros.length ? '¡Vas en cabeza!' : record && mejor ? '¡Tu mejor marca!' : gana ? '¡Has cobrado!' : paga === stake ? 'Lo comido por lo servido' : paga ? 'Algo se salva' : 'La banca gana'
  return (
    <div className="pb fin" style={r.foto ? { '--foto': `url(${r.foto})` } : undefined}><div className="pb-ventana" role="dialog" aria-modal="true" aria-label="Fin de la partida"><div className="cs-felt">
      <div className="pb-cab"><img className="don" src={crupierSrc(gana ? 'risa' : paga ? 'guino' : 'pena', '', gana ? 'copa' : paga ? '' : 'panuelo')} alt="" /><h2>{titulo}</h2></div>
      <div className="pb-total" ref={total}>0</div>
      <ul className="pb-esc fin">{ESCALONES.map((e, i) => <li key={e.p} className={i === nivel - 1 ? 'si' : i < nivel ? 'ya' : ''}><b>{cobro(e.p, stake)}</b></li>)}</ul>
      <p className={`pb-cobra ${fin ? 'ya' : ''}`}><span>Cobras <Pin n={paga} /> por {stake} apostadas</span>{s && <small>A {miles(s.p - r.puntos)} puntos de cobrar {cobro(s.p, stake)}</small>}{r.puntos > bote && <small className="pb-tuyo">Y de momento, el bote de hoy es tuyo</small>}</p>
      <ol className={`pb-puesto ${fin ? 'ya' : ''}`}>{tabla.slice(desde, desde + 4).map((x, i) => { const p = quien(d, x.id); return <li key={x.id} className={x.yo ? 'yo' : ''}><b>{desde + i + 1}</b><Avatar name={p.name} emoji={p.emoji} size={30} mood={x.yo ? 'happy' : 'idle'} /><span className="n">{x.yo ? (record && puesto < antes ? `Subes ${antes - puesto} ${antes - puesto === 1 ? 'puesto' : 'puestos'}` : 'Tu mejor marca') : corto(p.name)}</span><em>{miles(x.puntos)}</em></li> })}</ol>
      <div className="pb-datos"><span><b>{r.amigos}</b>{r.amigos === 1 ? 'amigo' : 'amigos'}</span><span><b>{r.misiones}</b>{r.misiones === 1 ? 'misión' : 'misiones'}</span><span><b>{r.vencidos}</b>«???» fuera</span><span><b>{r.combo > 1 ? `x${r.combo}` : '0'}</b>combo</span></div>
      <button className="cs-go" disabled={!listo || saldo < stake} onClick={onOtra}>{saldo < stake ? 'No te llegan las piñitas' : `Otra por ${stake}`}</button>
      <button className="pb-otra" disabled={!listo} onClick={onSalir}>Salir</button>
    </div></div>{fin && gana && <Confeti power={150} y={0.35} />}</div>
  )
}

// La portada: la máquina encendida, jugando sola, con una cámara que la va enseñando. [segundos, piso, de dónde a dónde va la cámara y a qué mira]
const PLANOS = [
  [8, 0, [-95, 250, 905], [90, 215, 850], [-8, 20, 470], [8, 30, 420]],
  [7, 1, [130, 300, 140], [-110, 235, 60], [20, 96, -330], [-10, 104, -370]],
  [7, 0, [-150, 190, 520], [-60, 170, 470], [20, 40, 250], [40, 40, 240]],
  [7, 1, [0, 760, 420], [0, 560, 300], [0, 40, -180], [0, 60, -260]],
]
function Portada({ taller, gente, x, mesa }) {
  const caja = useRef(null), dm = useRef(null), D = useRef(null)
  useEffect(() => {
    const quieto = sinPrisas(), dmd = (D.current = dm.current ? new Dmd(dm.current, dibujos(gente)) : MUDO); if (dm.current) dmd.carteles = [{ marca: 1 }]
    let vivo = true, raf = 0, antes = 0, resto = 0, se = true, m = null, bot = null, pl = 0, tp = 0, sucio = true
    const nueva = () => { m = null; let yo = null; yo = new Mesa((q, e) => { if (m && m === yo) taller.p?.evento(q, e || {}, m) }); m = yo; bot = robot(m, MANOS.normal) }, mide = () => { if (dm.current) dmd.medida(dm.current.parentNode.clientWidth, DPR()); if (caja.current) taller.mide(); sucio = true }
    nueva(); const ro = new ResizeObserver(mide), io = new IntersectionObserver((l) => { se = l[l.length - 1].isIntersecting }); ro.observe(caja.current); io.observe(caja.current)
    const lista = (p) => { p.quieta = taller.en3d || quieto; p.sigue = !p.quieta; p.piso = 1; if (!taller.en3d) p.carteles = null; if (quieto) { if (!taller.en3d) { m.bolas = []; m.salva = 0; m.juntos = [0, 3, 5, 8, 11]; m.ole = [true, false, true, true]; m.faroles = [true, false, true, true, false]; m.enCaseta = 2 } p.libre = null; sucio = true } }
    taller.coloca(caja.current, (en3d) => (en3d ? [caja.current.clientWidth, caja.current.clientHeight, DPR()] : [caja.current.clientWidth, caja.current.clientHeight, Math.min(2, DPR()), 0]), lista); mide()
    const vuelta = (t) => {
      if (!vivo) return
      raf = requestAnimationFrame(vuelta); resto += Math.min(0.1, (t - (antes || t)) / 1000); if (antes && se && taller.ritmo(t - antes, false)) resto = 1; antes = t; if (resto < 1 / 33) return // a 30 por segundo va de sobra
      const dt = Math.min(0.07, resto), p = taller.p; resto = 0; if (!se) return
      dmd.pinta(m, dt); if (!p) return
      if (quieto) { if (sucio) p.pinta(m, 0.1); sucio = false; return } // una sola imagen, y otra si cambia de tamaño
      bot(); m.avanza(dt / 2); bot(); m.avanza(dt / 2); if (m.fin) { nueva(); if (!taller.en3d) p.limpia() }
      if (!taller.en3d) { p.pinta(m, dt); return }
      tp += dt; if (tp > PLANOS[pl][0]) { tp = 0; pl = (pl + 1) % PLANOS.length; p.camP = null }
      const [s, piso, a, b, c, e] = PLANOS[pl], u = tp / s, mez = (q, w) => q.map((v, i) => v + (w[i] - v) * u); p.piso = piso; p.libre = { p: mez(a, b), t: mez(c, e) }; p.pinta(m, dt)
    }
    raf = requestAnimationFrame(vuelta)
    if (import.meta.env.DEV && window.__pbPortada) window.__pbPortada({ get m() { return m }, taller, dmd, va: (i, t = 0) => { pl = i; tp = t; if (taller.p) taller.p.camP = null } })
    return () => { vivo = false; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); taller.quita(caja.current) }
  }, [])
  useEffect(() => { // lo que va pasando por el marcador
    const l = [{ marca: 1 }], r = todos(x)[0], i = r ? gente.findIndex((p) => p.id === r.id) : -1
    if (i >= 0) l.push({ quien: i, t: miles(r.puntos), s: `El récord de ${corto(gente[i].name)}` })
    if (x?.bote) l.push({ sim: 'moneda', t: `BOTE: ${x.bote}`, s: 'Para la mejor de hoy', c: 'v' })
    l.push({ don: 'guino', t: '¿JUEGAS?', s: 'Tres bolas y mucha cara', c: 'r' }); if (D.current && D.current !== MUDO) D.current.carteles = l
  }, [x])
  return (
    <div className={`pb-cartel ${mesa === '2d' ? 'dos' : ''}`}>{mesa === '3d' && <div className="pb-marco"><canvas ref={dm} aria-hidden="true" /></div>}<div className="pb-escena" ref={caja} aria-hidden="true" /><div className="pb-rotulo">Piñaball<i>{mesa === '2d' ? '2D' : '3D'}</i></div></div>
  )
}

export default function Pinball({ A, me, d, reload, ve = null, trucos = null }) {
  const [x, setX] = useState(ve), [stake, setStake] = useState(20), [juego, setJuego] = useState(null), [fin, setFin] = useState(null)
  const gente = useMemo(() => d.gente.slice(0, AMIGOS), [d.gente]), [taller, setTaller] = useState(null), [cayo] = useState(seCayo), [mesa, setMesa] = useState(mesaElegida), [puede, setPuede] = useState(true)
  useEffect(() => { const t = new Taller(dibujos(d.gente.slice(0, AMIGOS)).caras, sinPrisas()); t.avisa = (en3d) => setPuede(en3d || t.modo === '2d'); setTaller(t); prepara(); return () => { t.cierra(); libera() } }, [])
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
  const lleno = !!juego || !!fin
  useOcupado(lleno)
  useEffect(() => { if (!lleno) return; const y = document.body.style.overflow; document.body.style.overflow = 'hidden'; return () => { document.body.style.overflow = y } }, [lleno]) // que la rueda no mueva la página de detrás
  const saldo = d.yo.saldo
  const ocupada = useRef(false) // dos toques seguidos cobraban dos partidas: hasta que no acabe esta, no se pide otra
  async function empieza() {
    if (ocupada.current) return
    ocupada.current = true; sfx.tap()
    try { const r = await A.pinballEmpieza(stake); nota.pon({ id: r.id, de: me.id, n: 0 }); setFin(null); setJuego({ id: r.id, stake, mesa }); reload() } catch (e) { ocupada.current = false; notify(e.message) }
  }
  async function acaba(r) {
    ocupada.current = false; const k = juego.id
    setFin({ ...r, stake: juego.stake, mejor: mia(x), rank: todos(x), bote: aPorEl(x, me) }); setJuego(null)
    try { await cobra(k, r.puntos) } catch (e) { notify(e.code === 'P0001' ? e.message : 'No hay conexión. Se cobra cuando vuelvas a entrar.') }
    await reload(); lee()
  }
  const esc = useMemo(() => ESCALONES.map((e) => ({ ...e, n: cobro(e.p, stake) })), [stake])
  const no = !x ? 'Encendiendo…' : saldo < stake ? 'No te llegan las piñitas' : null
  return (
    <>
      <EligeMesa mesa={mesa} puede={puede} cayo={cayo} elige={(k) => { setMesa(k); taller?.cambiaMesa(k) }} />
      {taller && !juego && !fin ? <Portada key={mesa} taller={taller} gente={gente} x={x} mesa={mesa} /> : <div className={`pb-cartel ${mesa === '2d' ? 'dos' : ''}`}>{mesa === '3d' && <div className="pb-marco" />}<div className="pb-escena" /></div>}
      <div className="cs-felt">
        <p className="cs-ask">Cuantos más puntos, más cobras</p>
        <ul className="pb-esc">{esc.map((e) => <li key={e.p} className={e.v === 1 ? 'si' : ''}><b>{e.n}</b>{e.p < 1e6 ? `${e.p / 1000} mil` : `${(e.p / 1e6).toLocaleString('es-ES')} mill.`}</li>)}</ul>
        <div className="cs-fichas">{FICHAS.map((n) => <button key={n} className={`fi f${n === 20 ? 25 : n} ${stake === n ? 'on' : ''}`} aria-pressed={stake === n} aria-label={`Apostar ${n}`} onClick={() => { sfx.tap(); setStake(n) }}>{n}</button>)}</div>
        <p className="cs-ask pb-cual">Elige tu bola</p><EligeBola taller={taller} />
        <button className="cs-go" disabled={!!no} onClick={empieza}>{no || <>Jugar por {stake}<small>{BOLAS} bolas, todas las partidas que quieras</small></>}</button>
      </div>
      {x && (
        <div className="panel">
          <div className="pb-bote"><p>Bote de hoy<small>Para la mejor marca, a las 22:00</small></p><Pin n={x.bote} /></div>
          <p className="pb-ayer">{x.rank[0] ? `De momento ${x.rank[0].id === me.id ? 'vas tú' : `va ${corto(quien(d, x.rank[0].id).name)}`}, con ${miles(x.rank[0].puntos)} puntos` : 'Hoy no ha jugado nadie todavía. Está para quien se anime.'}</p>
          {x.ayer && <p className="pb-ayer">Ayer, {x.ayer.id === me.id ? 'tú' : corto(quien(d, x.ayer.id).name)}: {x.ayer.n} piñitas con {miles(x.ayer.puntos)} puntos</p>}
        </div>
      )}
      {x && (
        <div className="panel">
          <h3>🏆 Ranking global</h3>
          <p className="pb-ayer">{todos(x).length ? 'La mejor partida de cada uno, de siempre.' : 'No ha jugado nadie todavía. La primera marca es tuya.'}</p>
          <div className="cs-ricos">{todos(x).map((r, i) => { const p = quien(d, r.id); return <div key={r.id} className={r.id === me.id ? 'me' : ''}><b className="pos">{i + 1}</b><Avatar name={p.name} emoji={p.emoji} size={40} mood={i ? 'idle' : 'happy'} /><span><b>{p.name}</b></span><b>{miles(r.puntos)}</b></div> })}</div>
        </div>
      )}
      <div className="panel rules">
        <h3>¿Cómo va?</h3>
        <ul className="pb-como">
          <li>Toca el lado izquierdo o el derecho de la pantalla para mover cada pala. Para sacar, mantén pulsado y suelta. En el ordenador, las flechas y el espacio.</li>
          <li>En 2D o en 3D es el mismo juego: las mismas reglas, los mismos premios y el mismo ranking.</li>
          <li>El ranking es de siempre: cuenta la mejor partida de cada uno. El bote es de cada día.</li>
          <li>Si deslizas rápido el dedo, le das un empujón a la máquina. Salva bolas, pero a la cuarta seguida es falta y pierdes la bola.</li>
          <li>La mesa tiene dos pisos y cada uno sus palas: arriba, la Feria; abajo, Triana. Si se te cuela arriba, caes abajo. Si se te cuela abajo, pierdes la bola.</li>
          <li>Para volver a la Feria, sube la bola por el carril de la izquierda y sale en petardo.</li>
          <li>En la Feria, enciende los cinco farolillos y todo vale el doble. Tres rebujitos en la caseta son tres bolas a la vez. Y dale fuerte al martillo, a ver si suena la campana.</li>
          <li>En Triana, dale {GOLPES} veces a una cara y esa persona entra en la foto. Si juntas a los catorce, premio gordo.</li>
          <li>Tira las letras de PIÑAS y sale «???». A los cuatro golpes suelta el saco y otra bola.</li>
          <li>De vez en cuando cruza el río un barco. Con tres golpes se va al fondo.</li>
          <li>La tragaperras da puntos, bolas y otros premios. A veces, un minijuego: las palas mueven a Don Piña para que coja los regalos.</li>
          <li>Hay {MISIONES.length} misiones, de una en una. La flecha verde dice dónde es la que toca. A la tercera te llevas una bola extra, y si las haces todas, premio gordo.</li>
        </ul>
      </div>
      {juego && taller && createPortal(<Maquina key={juego.id} en2d={juego.mesa === '2d'} id={juego.id} d={d} me={me} stake={juego.stake} rank={todos(x)} mejor={mia(x)} bote={aPorEl(x, me)} taller={taller} trucos={trucos} alAcabar={acaba} />, document.body)}
      {fin && createPortal(<Final key={fin.puntos} r={fin} d={d} me={me} stake={fin.stake} mejor={fin.mejor} rank={fin.rank} bote={fin.bote} saldo={saldo} onOtra={empieza} onSalir={() => { sfx.tap(); setFin(null) }} />, document.body)}
    </>
  )
}
