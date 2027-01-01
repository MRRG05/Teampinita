import { useEffect, useMemo, useRef, useState } from 'react'
import { Avatar, faceKey } from '../caras'
import Confeti from '../confeti'
import { MuteBtn, Titulo } from '../games/portada'
import { musica } from '../games/musica'
import { useLooks } from '../looks'
import { num } from '../marcas'
import { compra } from '../pinatazo/bot'
import { ACTIVAS, AVISOS, COSAS, DIFICULTAD, EQUIPO, FINAL, MAPAS, PINATAS, QUIEN, RACHA, TODOS } from '../pinatazo/datos'
import { COSA, MARCO, arbol, cad, caraRoscon, pinata } from '../pinatazo/arte'
import { pintaFondo } from '../pinatazo/fondo'
import { PASO, Partida, oleada } from '../pinatazo/motor'
import { Pintor } from '../pinatazo/pinta'
import { son } from '../pinatazo/son'
import { SinAtras, ask, useWakeLock } from '../ui'
import '../games/portada.css'
import './pinatazo.css'

const lee = (k) => { try { return JSON.parse(localStorage.getItem(k)) } catch { return null } }
const escribe = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)) } catch { /* sin sitio */ } }
const FOCOS = [['primera', 'La primera'], ['ultima', 'La última'], ['dura', 'La más dura'], ['cerca', 'La más cercana']]

// Un dibujo del juego suelto, como imagen de la interfaz
const fotos = new Map()
function Dibujo({ id, lado, m, f, className = '' }) {
  const ref = useRef(null)
  useEffect(() => { const l = ref.current, c = l.getContext('2d'), q = l.width / (m * 2); c.setTransform(q, 0, 0, q, l.width / 2, l.height / 2); c.clearRect(-m, -m, m * 2, m * 2); cad(c); c.save(); f(c); c.restore() }, [id])
  return <canvas ref={ref} className={className} width={lado * 3} height={lado * 3} style={{ width: lado, height: lado }} aria-hidden="true" />
}
const Pin = ({ k, lado = 44, inc }) => <Dibujo id={k + inc} lado={lado} m={MARCO[k]} f={(c) => { pinata(c, k, 1, inc, 0); if (k === 'roscon') caraRoscon(c) }} />
const Cosa = ({ k, lado = 34 }) => <Dibujo id={k} lado={lado} m={COSA[k][0]} f={(c) => COSA[k][1](c, 0)} />
const Caramelo = () => <svg className="pz-car" viewBox="0 0 30 20" aria-hidden="true"><path d="M8 7L1 2V18L8 13zM22 7L29 2V18L22 13z" fill="#ffd23f" stroke="#2a1420" strokeWidth="1.800" strokeLinejoin="round" /><circle cx="15" cy="10" r="8" fill="#ff4f97" stroke="#2a1420" strokeWidth="1.800" /><path d="M11 6.500Q15 9 12 15M16 3Q20 9 17 17" stroke="#fff" strokeWidth="1.900" fill="none" opacity=".85" /></svg>
const Regalo = () => <svg className="pz-car" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="9" width="18" height="13" rx="2" fill="#d3283f" stroke="#2a1420" strokeWidth="1.800" /><path d="M10 9h4v13h-4zM3 13.500h18v2.600H3z" fill="#ffe27a" /><path d="M12 9Q4 8 6 3.500Q10 2 12 9Q14 2 18 3.500Q20 8 12 9z" fill="#ffe27a" stroke="#2a1420" strokeWidth="1.600" /></svg>

// ---------- la partida ----------
function Campo({ inicio, clave, nombres, onSalir, onRecord, trucos }) {
  const caja = useRef(null), lienzo = useRef(null), panel = useRef(null), J = useRef(null), pintor = useRef(null)
  const [, pinta] = useState(0), repinta = () => pinta((n) => n + 1)
  const [el, setEl] = useState(null) // compañero elegido
  const [arma, setArma] = useState(null) // lo que se va a colocar
  const [vel, setVel] = useState(1), [pausa, setPausa] = useState(false), [seguidas, setSeguidas] = useState(() => lee('tp_pz_seguidas') ?? false)
  const [aviso, setAviso] = useState(null), [ficha, setFicha] = useState(null), [fin, setFin] = useState(null)
  const V = useRef({}); V.current = { el, arma, vel, pausa, seguidas, fin }
  const sombra = useRef(null), dedo = useRef(null), ant = useRef('')
  if (!J.current) J.current = new Partida(inicio)
  const p = J.current
  useWakeLock(true)

  const guarda = () => { const q = J.current; if (!q.viva && !q.fin) escribe(clave, q.guarda()) }
  const avisa = (t, d = 2600, k) => { const n = Date.now() + Math.random(); setAviso({ t, n, k }); setTimeout(() => setAviso((a) => (a?.n === n ? null : a)), d) }

  // Lo que pasa en el motor y le importa a la interfaz
  function mira(ev) {
    for (const e of ev) {
      if (e.k === 'ola') {
        son.ola(); avisa(AVISOS[e.n] || (e.n > FINAL ? `Oleada ${e.n}, sin fin` : `Oleada ${e.n}`), AVISOS[e.n] ? 4200 : 1500, AVISOS[e.n] ? 'ojo' : '')
        if ([20, 30, 38, 40].includes(e.n)) son.grande()
        const ya = lee('tp_pz_vistas') || [], nueva = oleada(e.n).find((g) => !ya.includes(g.k)); if (nueva) { escribe('tp_pz_vistas', [...ya, nueva.k]); setFicha(nueva.k); setTimeout(() => setFicha((f) => (f === nueva.k ? null : f)), 5200) }
        musica.play(e.n >= 30 || e.n === 20 ? 'montana' : MAPAS[J.current.mapa].musica)
      }
      if (e.k === 'fin-ola') {
        son.finOla(); const ex = [e.racha && `racha +${e.racha}`, e.cura && `+${e.cura} regalos`].filter(Boolean).join(' · '); avisa(`+${num(e.gana + e.paga + e.racha)} caramelos${ex ? ` (${ex})` : ''}`, 2000, 'bien')
        if (!J.current.repes) onRecord(J.current, e.n); setTimeout(guarda, 0)
        if (e.final) { son.gana(); setFin('ganada') } else if (V.current.seguidas) setTimeout(() => { const q = J.current; if (V.current.seguidas && !V.current.pausa && !q.viva && !q.fin) { q.empieza(); repinta() } }, 900)
      }
      if (e.k === 'perdida') { son.pierde(); musica.stop(); setTimeout(() => setFin('perdida'), 900) }
      if (e.k === 'foto') avisa('¡Ataque Team Piñita cargado!', 3000, 'bien')
    }
  }

  // El bucle: pasos fijos del motor y un dibujo por fotograma
  useEffect(() => {
    const P = (pintor.current = new Pintor(lienzo.current)); let vivo = true, r = 0, antes = performance.now(), resto = 0, oculto = document.hidden
    if (typeof window !== 'undefined' && new URLSearchParams(location.search).get('bot')) window.__pz = { get p() { return J.current }, P, compra, repinta, V }
    const mide = () => {
      const b = caja.current.getBoundingClientRect(), q = panel.current.getBoundingClientRect(), lado = q.left > b.left + 40, top = 46 + (parseFloat(getComputedStyle(caja.current).paddingTop) || 0)
      P.mide(b.width, b.height, Math.min(2, window.devicePixelRatio || 1), J.current.mapa, { x: 0, y: top, w: lado ? q.left - b.left : b.width, h: (lado ? b.height : q.top - b.top) - top })
    }
    mide(); document.fonts?.load?.('20px Lilita').then(() => { if (vivo) { P.clave = ''; P.sellos.clear(); mide() } })
    const ro = new ResizeObserver(mide); ro.observe(caja.current)
    const f = (t) => {
      if (!vivo) return
      r = requestAnimationFrame(f); const dt = Math.min(0.05, (t - antes) / 1000), q = J.current, v = V.current; antes = t
      if (!v.pausa && !oculto && !(v.fin === 'perdida')) { resto = Math.min(resto + dt * v.vel, 0.2); while (resto >= PASO) { q.paso(PASO); resto -= PASO } }
      if (q.ev.length) mira(q.ev)
      P.dibuja(q, { elegido: v.el && q.equipo.includes(v.el) ? v.el : null, sombra: sombra.current }, v.pausa ? 0 : dt)
      const s = [q.vidas, q.$, q.ola, q.viva, q.carga, v.el && Math.round(v.el.rotas / 5), ...q.activas().map((c) => Math.ceil(c.carg))].join(); if (s !== ant.current) { ant.current = s; repinta() }
    }
    r = requestAnimationFrame(f); musica.play(MAPAS[p.mapa].musica)
    const vis = () => { oculto = document.hidden; antes = performance.now(); if (document.hidden && J.current.viva) setPausa(true) }
    document.addEventListener('visibilitychange', vis)
    return () => { vivo = false; cancelAnimationFrame(r); ro.disconnect(); document.removeEventListener('visibilitychange', vis); musica.stop() }
  }, [])
  useEffect(() => { guarda() }, [el, arma])

  // ---------- colocar ----------
  const enMapa = (e) => { const b = caja.current.getBoundingClientRect(), q = panel.current.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top, lado = q.left > b.left + 40; return { dentro: y > 40 && (lado ? e.clientX < q.left : e.clientY < q.top), x, y } }
  const pon = (k, e) => { const { dentro, x, y } = enMapa(e); if (!dentro) { sombra.current = null; return } const sube = e.pointerType === 'mouse' ? 0 : 62, [a, b] = pintor.current.aMapa(x, y - sube); sombra.current = { k, x: a, y: b + (EQUIPO[k] ? 14 : 0), vale: p.cabe(k, a, b + (EQUIPO[k] ? 14 : 0)) && p.$ >= p.precioDe(k) && !p.esta(k) } }
  function suelta(k) {
    const s = sombra.current; sombra.current = null; if (!s) return false
    const c = s.vale && p.pon(k, s.x, s.y); if (!c) { son.no(); avisa(p.$ < p.precioDe(k) ? 'No te llegan los caramelos' : EQUIPO[k] ? 'Ahí no cabe' : 'Eso va en el camino', 1300); return false }
    if (EQUIPO[k]) { setArma(null); setEl(c) } else if (p.$ < p.precioDe(k)) setArma(null)
    return true
  }
  const cartaAbajo = (k, e) => {
    if (fin) return
    const ya = EQUIPO[k] && p.esta(k); if (ya) { son.tap(); setEl(ya); setArma(null); return }
    e.currentTarget.setPointerCapture?.(e.pointerId); son.tap(); setEl(null); dedo.current = { k, id: e.pointerId, salio: false, antes: arma === k }; setArma(k)
  }
  const cartaMueve = (e) => { const d = dedo.current; if (!d || d.id !== e.pointerId) return; if (enMapa(e).dentro) d.salio = true; if (d.salio) pon(d.k, e) }
  const cartaArriba = (e) => { const d = dedo.current; if (!d || d.id !== e.pointerId) return; dedo.current = null; if (d.salio) { if (!suelta(d.k) && !enMapa(e).dentro) setArma(null) } else if (d.antes) setArma(null) }
  const mapaAbajo = (e) => {
    if (fin || pausa) return
    if (arma) { e.currentTarget.setPointerCapture?.(e.pointerId); dedo.current = { k: arma, id: e.pointerId, mapa: true }; pon(arma, e); return }
    const { x, y } = enMapa(e), [a, b] = pintor.current.aMapa(x, y); let m = null, ml = 44
    for (const c of p.equipo) { const l = Math.min(Math.hypot(c.x - a, c.y - b), Math.hypot(c.x - a, (c.y - 42 - b) * 0.8)); if (l < ml) { ml = l; m = c } }
    if (m && m !== el) son.tap(); setEl(m === el ? null : m)
  }
  const mapaMueve = (e) => { if (!arma) return; if (dedo.current?.mapa ? dedo.current.id === e.pointerId : e.pointerType === 'mouse' && !dedo.current) pon(arma, e) }
  const mapaArriba = (e) => { const d = dedo.current; if (!d?.mapa || d.id !== e.pointerId) return; dedo.current = null; suelta(d.k) }
  const cancela = () => { dedo.current = null; sombra.current = null }

  // Salir y volver a entrar para repetir una oleada vale una vez (se cierra la app, llaman al timbre…); a la tercera ya cuenta como repetida
  const cuenta = () => { const v = lee(`${clave}_vez`), n = v?.[0] === p.ola && v[1] === p.equipo.length + p.rotas ? v[2] + 1 : 1; escribe(`${clave}_vez`, [p.ola, p.equipo.length + p.rotas, n]); if (n > 2) p.repes = p.repes || 1 }
  const juega = () => { if (!p.viva) { cuenta(); if (p.empieza()) { son.tap(); guarda(); repinta() } } else { son.tap(); setVel((v) => (v === 1 ? 2 : v === 2 ? 3 : 1)) } }
  const activa = (c) => { if (!p.activa(c)) son.no(); repinta() }
  const sube = (rama) => { if (p.sube(el, rama)) { const f = EQUIPO[el.k].frases; if (el[rama] === 3) pintor.current.dice(el, f[(el.a + el.b + p.ola) % f.length]) } else son.no(); guarda(); repinta() }
  const vende = async () => { const n = p.vale(el); if (await ask(`¿Mandas a ${EQUIPO[el.k].name} a casa? Recuperas ${num(n)} caramelos y pierde sus mejoras.`, { ok: 'A casa', cancel: 'Que se quede' })) { p.vende(el); setEl(null) } }
  const salir = async () => { setPausa(true); if (p.viva && !(await ask('¿Salir? La partida se queda guardada al principio de esta oleada.', { ok: 'Salir', cancel: 'Seguir' }))) { setPausa(false); return } son.tap(); onSalir() }
  const repite = () => { const g = lee(clave); if (!g) return onSalir(); J.current = new Partida({ guardada: { ...g, repes: (g.repes || 0) + 1 } }); setEl(null); setArma(null); setFin(null); repinta() }
  const truco = (t) => { const q = J.current; if (t === '$') q.$ += 3000; else if (t === 'vidas') { q.vidas = q.D.vidas } else if (t === 'equipo') { q.$ += 26000; compra(q, 'listo'); q.ev.length = 0 } else if (!q.viva) { q.ola = t - 1; q.$ += { 10: 2500, 20: 9000, 30: 20000, 40: 34000 }[t]; compra(q, 'listo'); q.ev.length = 0 } q.repes = q.repes || 1; setPausa(false); guarda(); repinta() }
  useEffect(() => {
    const f = (e) => { if (document.querySelector('.modal-bg')) return; if (e.key === ' ') { e.preventDefault(); juega() } else if (e.key === 'Escape') { if (arma) { setArma(null); sombra.current = null } else if (el) setEl(null); else setPausa((x) => !x) } else if (e.key === 'p') setPausa((x) => !x) }
    window.addEventListener('keydown', f); return () => window.removeEventListener('keydown', f)
  })

  const vivo = el && p.equipo.includes(el) ? el : null, k = vivo?.k
  const activas = p.activas(), info = arma && (EQUIPO[arma] || COSAS[arma])
  const mejores = fin ? [...p.equipo].sort((a, b) => b.rotas - a.rotas).slice(0, 3) : []
  return (
    <div className="pz" ref={caja} onContextMenu={(e) => e.preventDefault()}>
      <SinAtras />
      <canvas ref={lienzo} className="pz-mapa" onPointerDown={mapaAbajo} onPointerMove={mapaMueve} onPointerUp={mapaArriba} onPointerCancel={cancela} onPointerLeave={(e) => { if (e.pointerType === 'mouse' && !dedo.current) sombra.current = null }} />
      <div className="pz-top">
        <span className="pz-dato" aria-label={`${p.vidas} regalos`}><Regalo /><b>{p.vidas}</b></span>
        <span className="pz-dato" aria-label={`${p.$} caramelos`}><Caramelo /><b>{num(p.$)}</b></span>
        <span className="pz-dato ola"><small>Oleada</small><b>{p.ola}{p.ola <= FINAL && <i>/{FINAL}</i>}</b></span>
        <button className="pz-bt" aria-label="Pausa" onClick={() => { son.tap(); setPausa(true) }}>⏸</button>
      </div>
      {aviso && <div key={aviso.n} className={`pz-aviso ${aviso.k || ''}`} role="status">{aviso.t}</div>}
      {ficha && <button className={`pz-ficha ${activas.length || p.todos ? 'mas' : ''}`} onClick={() => setFicha(null)}><Pin k={ficha} lado={58} /><span><b><small>Nueva</small>{PINATAS[ficha].n}</b><span>{PINATAS[ficha].t}</span></span></button>}
      {(activas.length > 0 || p.todos) && (
        <div className="pz-activas">
          {p.todos && <button className={`todos ${p.carga >= TODOS.oleadas ? 'ya' : ''}`} disabled={p.carga < TODOS.oleadas || !p.viva} onClick={() => p.foto()} aria-label="Ataque Team Piñita"><img src="/logo.svg" alt="" /><small>{p.carga >= TODOS.oleadas ? '¡Ya!' : `${p.carga}/${TODOS.oleadas}`}</small></button>}
          {activas.map((c) => <button key={c.k} disabled={c.carg > 0 || !p.viva} onClick={() => activa(c)} style={{ '--c': EQUIPO[c.k].color, '--q': `${c.carg > 0 ? (100 * c.carg) / ACTIVAS[c.s.activa].cada : 0}%` }}><Avatar name={nombres[c.k]} size={36} mood="happy" /><small>{c.carg > 0 ? `${Math.ceil(c.carg)} s` : ACTIVAS[c.s.activa].n}</small></button>)}
        </div>
      )}
      <button className={`pz-play ${p.viva ? `v${vel}` : 'listo'}`} disabled={!!fin} onClick={juega} aria-label={p.viva ? `Velocidad ${vel}` : 'Empezar la oleada'}>{p.viva ? <b>×{vel}</b> : <b>▶</b>}{!p.viva && <small>{p.ola ? `Oleada ${p.ola + 1}` : '¡Ya!'}</small>}</button>

      <div className="pz-panel" ref={panel} onDragStart={(e) => e.preventDefault()}>
        {info && <div className="pz-info"><b>{info.name || info.n}</b> {info.que || info.t}{p.$ < p.precioDe(arma) ? <em> Te faltan {num(p.precioDe(arma) - p.$)}.</em> : null}</div>}
        {!vivo ? (
          <div className="pz-cartas">
            {QUIEN.map((q) => { const ya = p.esta(q), $ = p.precioDe(q), mas = ya && ['a', 'b'].some((l) => p.mejora(ya, l).puede); return (
              <button key={q} className={`${ya ? `ya ${mas ? 'mas' : ''}` : p.$ >= $ ? 'si' : 'no'} ${arma === q ? 'on' : ''}`} style={{ '--c': EQUIPO[q].color }} onPointerDown={(e) => cartaAbajo(q, e)} onPointerMove={cartaMueve} onPointerUp={cartaArriba} onPointerCancel={cancela} aria-label={`${EQUIPO[q].name}, ${ya ? 'ya está en el mapa' : `${$} caramelos`}`}>
                <Avatar name={nombres[q]} size={40} mood={ya ? 'happy' : 'idle'} /><small>{ya ? (mas ? '▲ Subir' : 'Ver') : num($)}</small>
              </button>) })}
            {Object.keys(COSAS).map((q) => <button key={q} className={`cosa ${p.$ >= p.precioDe(q) ? 'si' : 'no'} ${arma === q ? 'on' : ''}`} onPointerDown={(e) => cartaAbajo(q, e)} onPointerMove={cartaMueve} onPointerUp={cartaArriba} onPointerCancel={cancela} aria-label={`${COSAS[q].n}, ${p.precioDe(q)} caramelos`}><Cosa k={q} lado={40} /><small>{p.precioDe(q)}</small></button>)}
          </div>
        ) : (
          <div className="pz-mejora">
            <header>
              <Avatar name={nombres[k]} size={38} mood="happy" />
              <p><b>{EQUIPO[k].name}</b><small>{vivo.s.tipo === 'caja' ? `+${Math.round(vivo.s.paga)} por oleada` : `${num(Math.round(vivo.rotas))} capas rotas`}{vivo.s.ve ? ' · 🕶️' : ''}{vivo.s.fuerte || vivo.s.dotDuro ? ' · 🔨' : ''}</small></p>
              {!['caja', 'pulso'].includes(vivo.s.tipo) && <button className="foco" onClick={() => { son.tap(); vivo.foco = FOCOS[(FOCOS.findIndex((f) => f[0] === vivo.foco) + 1) % FOCOS.length][0]; repinta() }}><small>Ataca a</small>{FOCOS.find((f) => f[0] === vivo.foco)[1]}</button>}
              <button className="vende" onClick={vende}><small>A casa</small>+{num(p.vale(vivo))}</button>
              <button className="pz-x" aria-label="Cerrar" onClick={() => { son.tap(); setEl(null) }}>✕</button>
            </header>
            <div className="ramas">
              {['a', 'b'].map((r) => { const q = p.mejora(vivo, r), n = vivo[r]; const cafe = !q.m && n === 3, $c = cafe && p.precioCafe(vivo); return cafe ? (
                <button key={r} className={`rama ${r} ${p.$ >= $c ? 'si' : 'no'} cafe`} onClick={() => { if (!p.cafe(vivo)) son.no(); guarda(); repinta() }}><i>{[0, 1, 2].map((i) => <u key={i} className="ya" />)}</i><b>Invitar a café{vivo.cafes ? ` (${vivo.cafes})` : ''}</b><span>15 % más de golpe y 5 % más rápido. Sin límite.</span><em><Caramelo />{num($c)}</em></button>
              ) : (
                <button key={r} className={`rama ${r} ${q.cerrada ? 'cerrada' : q.puede ? 'si' : 'no'}`} disabled={q.cerrada} onClick={() => sube(r)}><i>{[0, 1, 2].map((i) => <u key={i} className={i < n ? 'ya' : ''} />)}</i><b>{q.cerrada ? 'Rama cerrada' : q.m.n}</b><span>{q.cerrada ? 'La tercera mejora solo se coge en una.' : q.m.t}</span>{!q.cerrada && <em><Caramelo />{num(q.$)}</em>}</button>) })}
            </div>
          </div>
        )}
      </div>
      {!p.equipo.length && !arma && !pausa && p.ola === 0 && <div className="pz-guia"><b>Arrastra a alguien al mapa</b>, pegado al camino. Con {num(p.$)} caramelos te da para dos o tres.</div>}
      {p.equipo.length > 0 && p.ola === 0 && !p.viva && !pausa && !arma && !vivo && <div className="pz-guia">Cuando quieras, <b>dale a ▶</b></div>}

      {pausa && !fin && (
        <div className="pz-tapa"><div className="pz-hoja" role="dialog" aria-modal="true" aria-label="Pausa">
          <h3>Pausa</h3>
          <button className="pz-go" onClick={() => { son.tap(); setPausa(false) }}>Seguir jugando</button>
          <button className="pz-op" onClick={() => { const v = !seguidas; setSeguidas(v); escribe('tp_pz_seguidas', v) }}>Oleadas seguidas <b>{seguidas ? 'Sí' : 'No'}</b></button>
          <div className="pz-fila"><span>Sonido</span><MuteBtn className="pz-bt" /></div>
          {trucos && <><h4>Atajos del ensayo</h4><div className="pz-trucos">{[['$', '+3.000 caramelos'], ['vidas', 'Regalos a tope'], ['equipo', 'Los 14 al mapa'], ...(p.viva ? [] : [10, 20, 30, 40].map((n) => [n, `A la oleada ${n}`]))].map(([t, n]) => <button key={t} onClick={() => truco(t)}>{n}</button>)}</div></>}
          <button className="pz-op" onClick={salir}>Salir (se guarda)</button>
        </div></div>
      )}
      {fin && (
        <div className="pz-tapa">{fin === 'ganada' && <Confeti power={170} rain={3} y={0.35} />}<div className="pz-hoja" role="dialog" aria-modal="true" aria-label="Fin">
          <h3>{fin === 'ganada' ? '¡Navidad salvada!' : 'Se han llevado los regalos'}</h3>
          <p>{fin === 'ganada' ? `Habéis roto ${num(p.rotas)} piñatas y ${p.vidas === 1 ? 'queda un regalo' : `quedan ${p.vidas} regalos`} bajo el árbol. ??? se vuelve con las manos vacías.` : `Has llegado a la oleada ${p.ola} con ${num(p.rotas)} piñatas rotas.`}</p>
          {mejores.length > 0 && <ol className="pz-podio">{mejores.map((c, i) => <li key={c.k}><em>{['🥇', '🥈', '🥉'][i]}</em><Avatar name={nombres[c.k]} size={40} mood="happy" /><b>{EQUIPO[c.k].name}</b><small>{num(Math.round(c.rotas))} capas</small></li>)}</ol>}
          {fin === 'ganada' ? <button className="pz-go" onClick={() => { son.tap(); setFin(null) }}>Seguir, sin fin</button> : <button className="pz-go" onClick={() => { son.tap(); repite() }}>Repetir esta oleada</button>}
          {fin === 'perdida' && <p className="nota">Si repites puedes acabar la partida, pero ya no sube tu récord.</p>}
          <button className="pz-op" onClick={() => { son.tap(); escribe(clave, null); onSalir() }}>Volver a los mapas</button>
        </div></div>
      )}
    </div>
  )
}

// La miniatura de un mapa
function Mini({ k }) {
  const ref = useRef(null)
  useEffect(() => { let l = fotos.get(k); const w = 330, h = 330; const va = () => { l = pintaFondo(k, w, h, w / 720, 0, k === 'feria' ? 0 : -60); const c = l.getContext('2d'); c.save(); c.translate(...MAPAS[k].arbol); arbol(c, 4); c.restore(); fotos.set(k, l); pon() }; const pon = () => ref.current?.getContext('2d').drawImage(l, 0, 0); if (l) pon(); else { const t = setTimeout(va, 30); return () => clearTimeout(t) } }, [k])
  return <canvas ref={ref} width={330} height={330} aria-hidden="true" />
}

// Piñatazo: defensa de torres con los catorce del grupo. ranking: [{ name, emoji, mapa, dif, ola }]
export default function Pinatazo({ me, onClose, trucos = false, ranking = [] }) {
  const clave = `tp_pz_partida_${me.id}`, claveR = `tp_pz_record_${me.id}`, looks = useLooks()
  const nombres = useMemo(() => Object.fromEntries(QUIEN.map((k) => [k, Object.keys(looks).find((n) => faceKey(n) === k) || EQUIPO[k].name])), [looks])
  const [juego, setJuego] = useState(null), [mapa, setMapa] = useState('pinos'), [dif, setDif] = useState('normal'), [gente, setGente] = useState(false), [rec, setRec] = useState(() => lee(claveR) || {})
  const g = !juego && lee(clave), guardada = g?.v === 1 && MAPAS[g.mapa] && g.equipo?.length ? g : null
  const record = (p, n) => setRec((r) => { const k = `${p.mapa}-${p.dif}`; if ((r[k] || 0) >= n) return r; const q = { ...r, [k]: n }; escribe(claveR, q); return q })
  const empieza = async () => { if (guardada && !(await ask(`Tienes una partida en ${MAPAS[guardada.mapa].n}, oleada ${guardada.ola + 1}. Si empiezas otra, se pierde.`, { ok: 'Empezar otra', cancel: 'Dejarla' }))) return; son.tap(); escribe(clave, null); setJuego({ mapa, dif, semilla: (Math.random() * 1e6) | 0 }) }
  if (juego) return <Campo key={juego.n} inicio={juego} clave={clave} nombres={nombres} trucos={trucos} onRecord={record} onSalir={() => setJuego(null)} />
  const mia = rec[`${mapa}-${dif}`], tabla = [...ranking.filter((r) => r.mapa === mapa && r.dif === dif), ...(mia ? [{ name: me.name, emoji: me.emoji, ola: mia, yo: 1 }] : [])].sort((a, b) => b.ola - a.ola).slice(0, 6)
  return (
    <div className="pz-casa">
      <div className="pz-in">
        <div className="pz-cab">{onClose && <button className="pz-x" aria-label="Salir" onClick={onClose}>✕</button>}<MuteBtn className="pz-bt" /></div>
        <div className="pz-titulo"><Titulo text="¡Piñatazo!" /><div className="pz-desfile">{['estrella', 'bola', 'burro', 'turron', 'pez'].map((k) => <Pin key={k} k={k} lado={k === 'burro' ? 70 : 54} />)}</div></div>
        <p className="pz-intro">??? ha llenado de piñatas con patas el camino a vuestro árbol. Coloca al grupo, reviéntalas y que no se lleven los regalos.</p>
        {guardada && <button className="pz-go sigue" onClick={() => { son.tap(); setJuego({ guardada }) }}>Seguir en {MAPAS[guardada.mapa].n}<small>{DIFICULTAD[guardada.dif].n} · oleada {guardada.ola + 1} · {guardada.vidas} regalos</small></button>}
        <div className="pz-mapas" role="radiogroup" aria-label="Mapa">{Object.entries(MAPAS).map(([k, m]) => <button key={k} role="radio" aria-checked={mapa === k} className={mapa === k ? 'on' : ''} onClick={() => { son.tap(); setMapa(k) }}><Mini k={k} /><em className={m.nivel === 'Fácil' ? 'f' : m.nivel === 'Medio' ? 'm' : 'd'}>{m.nivel}</em><b>{m.n}</b></button>)}</div>
        <p className="pz-nota">{MAPAS[mapa].t}</p>
        <div className="pz-dif" role="radiogroup" aria-label="Dificultad">{Object.entries(DIFICULTAD).map(([k, d]) => <button key={k} role="radio" aria-checked={dif === k} className={dif === k ? 'on' : ''} onClick={() => { son.tap(); setDif(k) }}><b>{d.n}</b><small>{d.t}</small></button>)}</div>
        <button className="pz-go" onClick={empieza}>Jugar</button>
        <button className="pz-op" onClick={() => { son.tap(); setGente(!gente) }}>{gente ? 'Cerrar' : 'Quién hace qué'}</button>
        {gente && <ul className="pz-gente">{QUIEN.map((k) => <li key={k}><Avatar name={nombres[k]} size={46} mood="happy" /><div><b>{EQUIPO[k].name} <small>{EQUIPO[k].pie}</small></b>{EQUIPO[k].que}<small>{EQUIPO[k].a[2].n} · {EQUIPO[k].b[2].n}</small></div></li>)}<li className="n">Michel y Camille, Mario y Paula, y Alvarito y Carmen atacan más rápido si están cerca. Con Miguel y Claudia en el mapa hay racha: hasta {RACHA.tope} caramelos más por oleada mientras no se escape nada. Y con los 14, el ataque Team Piñita.</li><li className="n">🕶️ significa que ve a las piñatas disfrazadas con gafas y bigote, y 🔨 que puede con el turrón del duro.</li></ul>}
        {tabla.length > 0 && <div className="pz-rank"><h4>Quién ha llegado más lejos</h4><ol>{tabla.map((r, i) => <li key={r.name + i} className={r.yo ? 'yo' : ''}><em>{i + 1}</em><Avatar name={r.name} emoji={r.emoji} size={32} /><span>{r.name}</span><b>Oleada {r.ola}</b></li>)}</ol></div>}
      </div>
    </div>
  )
}
