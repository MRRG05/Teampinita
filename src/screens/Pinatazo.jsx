import { useEffect, useMemo, useRef, useState } from 'react'
import { Avatar, faceKey } from '../caras'
import Confeti from '../confeti'
import { MuteBtn, Titulo } from '../games/portada'
import { musica } from '../games/musica'
import { useLooks } from '../looks'
import { num } from '../marcas'
import { compra } from '../pinatazo/bot'
import { ACTIVAS, AVISOS, CON_JEFE, COSAS, DIFICULTAD, EQUIPO, EVENTOS, EXCUSA, FINAL, JEFES, JEFES_DESDE, MAPAS, PINATAS, PREMIOS, QUIEN, RACHA, TEMAS, TODOS, ULTIMO, jefesDe, premioDe, temaDe } from '../pinatazo/datos'
import { COSA, MARCO, arbol, cad, caraRoscon, pinata, retrato } from '../pinatazo/arte'
import { pintaFondo } from '../pinatazo/fondo'
import { ALZA, FORMAS, icono, mejorDir } from '../pinatazo/formas'
import { JEFE, PASO, Partida, fichaDe } from '../pinatazo/motor'
import { Pintor, pomo } from '../pinatazo/pinta'
import { son } from '../pinatazo/son'
import { SinAtras, ask, useWakeLock } from '../ui'
import { PINITA } from '../tiendaArt'
import { MEDALS } from '../util'
import '../games/portada.css'
import './pinatazo.css'

// Cuánto va de la oleada, de 0 a 1
const avance = (q) => (q.nOla ? 1 - (q.cola.length + Math.min(q.nOla * 0.5, q.pinatas.length * 0.5)) / q.nOla : 0)
const lee = (k) => { try { return JSON.parse(localStorage.getItem(k)) } catch { return null } }
const escribe = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)) } catch { /* sin sitio */ } }
const FOCOS = [['primera', 'primera'], ['ultima', 'última'], ['dura', 'más dura'], ['cerca', 'más cercana']]
const APUNTA = ['abanico', 'chorro', 'obus', 'frascos', 'busca', 'rayo', 'expulsa'] // los que eligen a quién
const AREA = ['pulso', 'gas', 'obus', 'frascos', 'chorro', 'rayo', 'expulsa'] // los que pueden con la bola de espejos
const GRADO = Math.PI / 180

// Un dibujo del juego suelto, como imagen de la interfaz
const fotos = new Map()
function Dibujo({ id, lado, m, f, className = '' }) {
  const ref = useRef(null)
  useEffect(() => { const l = ref.current, c = l.getContext('2d'), q = l.width / (m * 2); c.setTransform(q, 0, 0, q, l.width / 2, l.height / 2); c.clearRect(-m, -m, m * 2, m * 2); cad(c); c.save(); f(c); c.restore() }, [id])
  return <canvas ref={ref} className={className} width={lado * 3} height={lado * 3} style={{ width: lado, height: lado }} aria-hidden="true" />
}
const Pin = ({ k, lado = 44, inc }) => <Dibujo id={k + inc} lado={lado} m={MARCO[k]} f={(c) => { pinata(c, k, 1, inc, 0); if (k === 'roscon') caraRoscon(c) }} />
const Jefe = ({ j, lado = 44 }) => <Dibujo id={`!${j}`} lado={lado} m={MARCO[JEFE[j].k]} f={(c) => retrato(c, j)} />
// Los jefes que ya han caído alguna vez en este móvil
const caidos = () => lee('tp_pz_jefes') || []
const Cosa = ({ k, lado = 34 }) => <Dibujo id={k} lado={lado} m={COSA[k][0]} f={(c) => COSA[k][1](c, 0)} />
const Forma = ({ k, lado = 18, g = 0 }) => <Dibujo id={k + Math.round(g * 12)} className="pz-forma" lado={lado} m={12} f={(c) => { c.rotate(g); icono(c, k) }} />
const Pinitas = ({ n }) => <span className="pin-n"><img src={PINITA} alt="" draggable={false} />+{n}</span>
const Caramelo = () => <svg className="pz-car" viewBox="0 0 30 20" aria-hidden="true"><path d="M8 7L1 2V18L8 13zM22 7L29 2V18L22 13z" fill="#ffd23f" stroke="#2a1420" strokeWidth="1.800" strokeLinejoin="round" /><circle cx="15" cy="10" r="8" fill="#ff4f97" stroke="#2a1420" strokeWidth="1.800" /><path d="M11 6.500Q15 9 12 15M16 3Q20 9 17 17" stroke="#fff" strokeWidth="1.900" fill="none" opacity=".85" /></svg>
const Regalo = () => <svg className="pz-car" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="9" width="18" height="13" rx="2" fill="#d3283f" stroke="#2a1420" strokeWidth="1.800" /><path d="M10 9h4v13h-4zM3 13.500h18v2.600H3z" fill="#ffe27a" /><path d="M12 9Q4 8 6 3.500Q10 2 12 9Q14 2 18 3.500Q20 8 12 9z" fill="#ffe27a" stroke="#2a1420" strokeWidth="1.600" /></svg>

// El daño de cada uno, en barras: en toda la partida, en la oleada y por cada 100 caramelos gastados en él. Lo que da de más una marca cuenta para quien la puso.
// largo: para la hoja del final, en una sola columna. onElige: al tocar a alguien
const VISTAS = [['total', 'Daño total', 'El daño de toda la partida, en capas de piñata rotas.'], ['ola', 'En la oleada', 'El daño de la oleada en marcha o, si ha acabado, de la última.'], ['renta', 'Cada 100', 'El daño por cada 100 caramelos gastados. Quien frena, duerme o anima ayuda más de lo que dice su barra.']]
function Danos({ p, nombres, largo, onElige, onCierra }) {
  const [v, setV] = useState(() => (largo ? 'total' : lee('tp_pz_barras') || 'total')), [nota, setNota] = useState(0)
  useEffect(() => { if (!nota) return; const t = setTimeout(() => setNota(0), 5200); return () => clearTimeout(t) }, [nota])
  const saca = (c, t, t0) => (v === 'total' ? t : v === 'ola' ? t - t0 : c.puesto ? (100 * t) / c.puesto : 0)
  const l = p.equipo.map((c) => ({ c, n: Math.round(saca(c, c.rotas, c.rotas0)), car: !c.s.paga ? null : v === 'ola' && p.viva ? p.paga(c) : Math.round(saca(c, c.dado, c.dado0)) })).sort((a, b) => (a.car != null) - (b.car != null) || b.n - a.n || a.c.id - b.c.id), sitio = new Map(l.map((q, i) => [q.c, i]))
  const tope = Math.max(1, ...l.map((q) => q.n)), cols = !largo && l.length > 7 ? 2 : 1, filas = Math.ceil(l.length / cols), alto = largo ? 27 : Math.min(30, Math.floor(121 / filas)), V = VISTAS.find((q) => q[0] === v)
  return (
    <div className={`pz-danos ${largo ? 'largo' : ''} c${cols}`}>
      <header>{VISTAS.map(([k, n]) => <button key={k} className={v === k ? 'on' : ''} aria-pressed={v === k} onClick={() => { son.tap(); setV(k); setNota(Date.now()); if (!largo) escribe('tp_pz_barras', k) }}>{n}{k === 'renta' && <Caramelo />}</button>)}{onCierra && <button className="pz-x" aria-label="Cerrar" onClick={() => { son.tap(); onCierra() }}>✕</button>}</header>
      {largo ? <p>{V[2]}</p> : nota > 0 && <div className="pz-info" role="status"><span>{V[2]}</span></div>}
      <ol style={{ '--alto': `${alto}px`, '--filas': filas, '--todos': l.length, '--cifras': Math.max(4, ...l.map((q) => (q.car == null ? num(q.n).length : 0))) }}>
        {p.equipo.map((c) => { const i = sitio.get(c), q = l[i], Q = onElige ? 'button' : 'div', E = EQUIPO[c.k]; return (
          <li key={c.k} style={{ '--i': i, '--x': Math.floor(i / filas), '--y': i % filas }}><Q onClick={onElige && (() => onElige(c))} title={`${E.name}: ${num(Math.round(c.rotas))} de daño en la partida, ${num(Math.round(c.rotas - c.rotas0))} en la oleada. ${num(c.puesto)} caramelos gastados.`}>
            <Avatar quieto name={nombres[c.k]} size={Math.max(19, Math.min(24, alto - 6))} mood="happy" /><b>{E.name}</b>{q.car != null ? <small>{v === 'renta' ? 'devuelve' : v === 'ola' && p.viva ? 'dará' : 'ha dado'}</small> : <u>{q.n > 0 && <i style={{ width: `${(100 * q.n) / tope}%` }} />}</u>}<em>{q.car != null ? <>+{num(q.car)} <Caramelo /></> : num(q.n)}</em>
          </Q></li>) })}
      </ol>
    </div>
  )
}

// ---------- la partida ----------
function Campo({ inicio, clave, nombres, puesto, premio, ganado, onSalir, onRecord, onPerdida, trucos }) {
  const caja = useRef(null), lienzo = useRef(null), panel = useRef(null), J = useRef(null), pintor = useRef(null)
  const [, pinta] = useState(0), repinta = () => pinta((n) => n + 1)
  const [el, setEl] = useState(null) // compañero elegido
  const [arma, setArma] = useState(null) // lo que se va a colocar
  const [mueve, setMueve] = useState(null) // a quién se está cambiando de sitio
  const [ojo, setOjo] = useState(null) // la carta que tiene el ratón encima
  const [vel, setVel] = useState(1), [pausa, setPausa] = useState(false), [seguidas, setSeguidas] = useState(() => lee('tp_pz_seguidas') ?? false), [ahorra, setAhorra] = useState(() => lee('tp_pz_ahorra') ?? false)
  const [barras, setBarras] = useState(false), [todos, setTodos] = useState(false) // las barras del daño: en el panel y en la hoja del final
  const [aviso, setAviso] = useState(null), [ficha, setFicha] = useState(null), [fin, setFin] = useState(null)
  const V = useRef({}); V.current = { el, arma, mueve, vel, pausa, seguidas, fin, ahorra, barras }
  const sombra = useRef(null), dedo = useRef(null), giro = useRef(null), ant = useRef(''), ajusta = useRef(null), sigue = useRef(null)
  const jefes = trucos ? { jefes: true } : {} // en el ensayo, los jefes salen desde el principio
  if (!J.current) J.current = new Partida({ ...inicio, ...jefes })
  const p = J.current
  useWakeLock(!pausa && !fin) // en pausa, la pantalla se puede apagar sola

  const guarda = () => { const q = J.current; if (!q.viva && !q.fin) escribe(clave, q.guarda()) }
  const avisa = (t, d = 2600, k) => { const n = Date.now() + Math.random(); setAviso({ t, n, k }); setTimeout(() => setAviso((a) => (a?.n === n ? null : a)), d) }

  // La ficha de lo que sale por primera vez. La de un jefe, en cuanto se sabe que viene (pronto), para poder prepararse
  function presenta(n, pronto) {
    const ya = lee('tp_pz_vistas') || [], k = J.current.oleada(n).map((g) => (g.jefe ? `!${g.k}` : g.k)).find((k) => !ya.includes(k) && (!pronto || k[0] === '!')); if (!k) return
    escribe('tp_pz_vistas', [...ya, k]); setFicha(k); setTimeout(() => setFicha((f) => (f === k ? null : f)), k[0] === '!' ? 9000 : 5200)
  }
  // Lo que pasa en el motor y le importa a la interfaz
  function mira(ev) {
    for (const e of ev) {
      if (e.k === 'ola') {
        const q = J.current, E = EVENTOS[q.suceso], dice = !(q.jefes && CON_JEFE[e.n]) && AVISOS[e.n], ojo = dice || (E && !E.rebaja && `${E.ic} ${E.n}`), jefe = e.jefes.length > 0, grande = !q.jefes && [20, 30, 38, 40].includes(e.n)
        if (!jefe) { son.ola(); avisa(ojo || `Oleada ${e.n}${e.n <= FINAL ? '' : q.jefes ? `: ${TEMAS[temaDe(e.n)][0]}` : ', sin fin'}`, dice ? 4200 : E || e.n > FINAL ? 2600 : 1500, !ojo ? '' : E?.bueno && !dice ? 'bien' : 'ojo') } // el jefe trae su propio cartel (pinta.js)
        if (grande) son.grande(); if (E && !E.rebaja) son.evento(q.suceso)
        presenta(e.n)
        musica.play(jefe ? 'destino' : e.n >= 30 || grande ? 'montana' : MAPAS[q.mapa].musica)
      }
      if (e.k === 'fin-ola') {
        son.finOla(); const ex = [e.racha && `racha +${e.racha}`, e.cura && `+${e.cura} regalos`].filter(Boolean).join(' · '); avisa(`+${num(e.gana + e.paga + e.racha)} caramelos${ex ? ` (${ex})` : ''}`, 2000, 'bien')
        if (!J.current.repes) onRecord(J.current, e.n); setTimeout(guarda, 0); if (!e.final) presenta(e.n + 1, true)
        if (J.current.jefes && jefesDe(e.n).length) musica.play(e.n >= 30 ? 'montana' : MAPAS[J.current.mapa].musica) // el jefe se lleva su música
        if (e.final) { son.gana(); setFin('ganada') } else if (V.current.seguidas) setTimeout(() => { const q = J.current; if (V.current.seguidas && !V.current.pausa && !q.viva && !q.fin) { q.empieza(); repinta() } }, 900)
      }
      if (e.k === 'perdida') { son.pierde(); musica.stop(); onPerdida(); setTimeout(() => setFin('perdida'), 900) }
      if (e.k === 'cae') { const l = caidos(); if (!l.includes(e.e.j)) escribe('tp_pz_jefes', [...l, e.e.j]) }
      if (e.k === 'foto') avisa('¡Ataque Team Piñita cargado!', 3000, 'bien')
    }
  }

  // El bucle: pasos fijos del motor y un dibujo por fotograma
  useEffect(() => {
    const P = (pintor.current = new Pintor(lienzo.current)); let vivo = true, r = 0, luego = 0, antes = performance.now(), resto = 0, oculto = document.hidden
    if ((trucos || import.meta.env.DEV) && new URLSearchParams(location.search).get('bot')) window.__pz = { get p() { return J.current }, P, compra, repinta, V }
    let baja = 1, lento = false, suma = 0, cuantas = 0, malas = 0, ola = p.ola, pintada = 0 // si el móvil no llega, primero se dibuja 30 veces por segundo y luego con menos nitidez (dos veces como mucho)
    const mide = (ajusta.current = () => {
      const b = caja.current.getBoundingClientRect(), q = panel.current.getBoundingClientRect(), lado = q.left > b.left + 40, top = 46 + (parseFloat(getComputedStyle(caja.current).paddingTop) || 0)
      const d = Math.min(2, window.devicePixelRatio || 1)
      P.mide(b.width, b.height, d > 1 ? Math.max(1, d * baja * (V.current.ahorra ? 0.75 : 1)) : d, J.current.mapa, { x: 0, y: top, w: lado ? q.left - b.left : b.width, h: (lado ? b.height : q.top - b.top) - top }); antes = Math.min(antes, performance.now() - 500) // que se vuelva a dibujar ya
    })
    mide(); document.fonts?.load?.('20px Lilita').then(() => { if (vivo) { P.clave = ''; P.sellos.clear(); mide() } })
    const ro = new ResizeObserver(mide); ro.observe(caja.current)
    const f = (t) => {
      if (!vivo) return
      const q = J.current, v = V.current, ms = t - antes
      // Para que el móvil no se caliente: 60 dibujos por segundo como mucho aunque la pantalla dé 120, la mitad entre oleadas y casi ninguno en pausa
      const cada = v.pausa || v.fin === 'perdida' ? 400 : v.ahorra || lento || v.fin || !(q.viva || sombra.current || dedo.current) ? 33 : 16
      if (ms < cada - 3) { r = requestAnimationFrame(f); return }
      if (cada < 20) r = requestAnimationFrame(f); else luego = setTimeout(() => { r = requestAnimationFrame(f) }, cada > 99 ? cada : 20) // mientras espera, el procesador descansa
      const dt = Math.min(0.05, ms / 1000); antes = t
      if (q.ola !== ola) { ola = q.ola; if (ola % 5 === 0) { lento = false; malas = 0 } } // de vez en cuando se vuelve a probar
      if (q.viva && !v.pausa && ms < 400) { suma += ms; if (++cuantas === 60) { malas = suma / 60 > (cada > 20 ? 42 : 24.5) ? malas + 1 : 0; suma = cuantas = 0; if (malas === 2) { malas = 0; if (cada < 20) lento = true; else if (baja > 0.6) { baja *= 0.75; mide() } } } }
      if (!v.pausa && !oculto && !(v.fin === 'perdida')) { resto = Math.min(resto + dt * v.vel * (P.lenta > 0 ? 0.3 : 1), 0.2); while (resto >= PASO) { q.paso(PASO); resto -= PASO } }
      if (q.ev.length) mira(q.ev)
      P.dibuja(q, { elegido: v.el && q.equipo.includes(v.el) ? v.el : null, sombra: sombra.current, veto: v.arma && { k: v.arma, de: v.mueve }, muda: v.mueve, girando: !!dedo.current?.gira }, v.pausa ? 0 : dt)
      if (t - pintada < 110) return // los números y las cartas, unas nueve veces por segundo
      const s = [q.vidas, q.$, q.ola, q.viva, q.carga, q.viva && Math.round(24 * avance(q)), v.el && Math.round(v.el.rotas / 5), v.barras && !v.el && q.viva && (t / 330) | 0, ...q.activas().map((c) => Math.ceil(c.carg))].join(); if (s !== ant.current) { ant.current = s; pintada = t; repinta() }
    }
    sigue.current = () => { clearTimeout(luego); cancelAnimationFrame(r); if (vivo) r = requestAnimationFrame(f) }; sigue.current(); musica.play(MAPAS[p.mapa].musica)
    const vis = () => { oculto = document.hidden; antes = performance.now(); if (document.hidden && J.current.viva) setPausa(true) }
    document.addEventListener('visibilitychange', vis)
    return () => { vivo = false; clearTimeout(luego); cancelAnimationFrame(r); ro.disconnect(); document.removeEventListener('visibilitychange', vis); musica.stop() }
  }, [])
  useEffect(() => { guarda() }, [el, arma])
  useEffect(() => { ajusta.current() }, [ahorra])
  useEffect(() => { sigue.current() }, [pausa, fin, arma, ahorra, p.viva]) // que no haya que esperar al siguiente turno

  const vivo = el && p.equipo.includes(el) ? el : null, k = vivo?.k

  // ---------- colocar ----------
  const enMapa = (e) => { const b = caja.current.getBoundingClientRect(), q = panel.current.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top, lado = q.left > b.left + 40; return { dentro: y > 40 && (lado ? e.clientX < q.left : e.clientY < q.top), x, y } }
  const pon = (k, e) => {
    const { dentro, x, y } = enMapa(e); if (!dentro) { sombra.current = null; return }
    const sube = e.pointerType === 'mouse' ? 0 : 62, [a, q] = pintor.current.aMapa(x, y - sube), b = q + (EQUIPO[k] ? 14 : 0)
    const de = mueve?.k === k ? mueve : null, $ = de ? p.precioMuda(de) : p.precioDe(k), no = (!de && p.esta(k) && 'Ya está en el mapa') || p.porque(k, a, b, de) || (p.$ < $ && `Te faltan ${num($ - p.$)} caramelos`) || null
    sombra.current = { k, de, x: a, y: b, dir: EQUIPO[k] ? giro.current ?? mejorDir(p.mapa, (de || EQUIPO[k]).s, a, b) : 0, vale: !no, porque: no }
  }
  // Girar: al que se está colocando o al elegido
  const gira = (g) => { const s = sombra.current; if (s && EQUIPO[s.k]) { if (FORMAS[EQUIPO[s.k].s.forma].gira) s.dir = giro.current = s.dir + g } else if (vivo && FORMAS[vivo.s.forma].gira) { p.orienta(vivo, vivo.dir + g); guarda(); repinta() } }
  function suelta(k) {
    const s = sombra.current; sombra.current = null; if (!s) return false
    const c = s.vale && (s.de ? p.muda(s.de, s.x, s.y, s.dir) && s.de : p.pon(k, s.x, s.y, s.dir))
    if (!c) { son.no(); const q = (sombra.current = { ...s, vale: false }); setTimeout(() => { if (sombra.current === q) sombra.current = null }, 1100); return false } // se queda en rojo un momento, con el porqué
    giro.current = null; setMueve(null)
    if (EQUIPO[k]) { setArma(null); setEl(c) } else if (p.$ < p.precioDe(k)) setArma(null)
    return true
  }
  const noMueve = () => { setMueve(null); setArma(null); sombra.current = null }
  const muda = () => { const $ = p.precioMuda(vivo); if (p.$ < $) { son.no(); avisa(`Te faltan ${num($ - p.$)} caramelos para mover a ${EQUIPO[vivo.k].name}`, 1800); return } son.tap(); giro.current = null; setMueve(vivo); setArma(vivo.k); setEl(null) }
  const cartaAbajo = (k, e) => {
    if (fin) return
    setMueve(null); sombra.current = null
    const ya = EQUIPO[k] && p.esta(k); if (ya) { son.tap(); setEl(ya); setArma(null); return }
    e.currentTarget.setPointerCapture?.(e.pointerId); son.tap(); setEl(null); giro.current = null; dedo.current = { k, id: e.pointerId, salio: false, antes: arma === k }; setArma(k)
  }
  const cartaMueve = (e) => { const d = dedo.current; if (!d || d.id !== e.pointerId) return; if (enMapa(e).dentro) d.salio = true; if (d.salio) pon(d.k, e) }
  const cartaArriba = (e) => { const d = dedo.current; if (!d || d.id !== e.pointerId) return; dedo.current = null; if (d.salio) { if (!suelta(d.k) && !enMapa(e).dentro) setArma(null) } else if (d.antes) setArma(null) }
  const mapaAbajo = (e) => {
    if (fin || pausa) return
    if (arma) { e.currentTarget.setPointerCapture?.(e.pointerId); dedo.current = { k: arma, id: e.pointerId, mapa: true }; pon(arma, e); return }
    const { x, y } = enMapa(e), [a, b] = pintor.current.aMapa(x, y); let m = null, ml = 44
    if (vivo && FORMAS[vivo.s.forma].gira) { const q = pomo(vivo); if (Math.hypot(a - q.x, b - q.y) < 36) { e.currentTarget.setPointerCapture?.(e.pointerId); son.tap(); dedo.current = { gira: vivo, mas: q.g - vivo.dir, id: e.pointerId }; return } }
    for (const c of p.equipo) { const l = Math.min(Math.hypot(c.x - a, c.y - b), Math.hypot(c.x - a, (c.y - 42 - b) * 0.8)); if (l < ml) { ml = l; m = c } }
    if (m && m !== el) son.tap(); setEl(m === el ? null : m)
  }
  const mapaMueve = (e) => {
    const g = dedo.current?.gira; if (g) { if (dedo.current.id !== e.pointerId) return; const { x, y } = enMapa(e), [a, b] = pintor.current.aMapa(x, y); if (Math.hypot(a - g.x, b - g.y + ALZA) > 14) p.orienta(g, Math.atan2(b - g.y + ALZA, a - g.x) - dedo.current.mas); return }
    if (!arma) return; if (dedo.current?.mapa ? dedo.current.id === e.pointerId : e.pointerType === 'mouse' && !dedo.current) pon(arma, e)
  }
  const mapaArriba = (e) => { const d = dedo.current; if (d?.gira && d.id === e.pointerId) { dedo.current = null; escribe('tp_pz_giro', 1); guarda(); repinta(); return } if (!d?.mapa || d.id !== e.pointerId) return; dedo.current = null; suelta(d.k) }
  const cancela = () => { dedo.current = null; sombra.current = null }

  // Salir y volver a entrar para repetir una oleada vale una vez (se cierra la app, llaman al timbre…); a la tercera ya cuenta como repetida
  const cuenta = () => { const v = lee(`${clave}_vez`), n = v?.[0] === p.ola && v[1] === p.equipo.length + p.rotas ? v[2] + 1 : 1; escribe(`${clave}_vez`, [p.ola, p.equipo.length + p.rotas, n]); if (n > 2 && !p.repes) { p.repes = 1; avisa('Oleada repetida: esta partida ya no cuenta para el ranking', 4500, 'ojo') } }
  // Al empezar la oleada se suelta la carta que se hubiera quedado elegida sin colocar, para verla sin rayas rojas
  const juega = () => { if (!p.viva) { if (!p.ola && !p.equipo.length && !p.cosas.length && p.$ >= p.precioDe('miguel')) { son.no(); avisa('Coloca antes a alguien, pegado al camino', 2200, 'ojo'); return } cuenta(); if (p.empieza()) { son.tap(); if (arma && !sombra.current) noMueve(); guarda(); repinta() } } else { son.tap(); setVel((v) => (v === 1 ? 2 : v === 2 ? 3 : 1)) } }
  const activa = (c) => { if (!p.activa(c)) son.no(); repinta() }
  const sube = (rama) => { if (p.sube(el, rama)) { const f = EQUIPO[el.k].frases; if (el[rama] === 3) pintor.current.dice(el, f[(el.a + el.b + p.ola) % f.length]); if (!el.mudado && !lee('tp_pz_mueve')) { escribe('tp_pz_mueve', 1); avisa(`¿Con la mejora le va mejor otro sitio? Puedes mover a ${EQUIPO[el.k].name} una vez.`, 4600) } } else son.no(); guarda(); repinta() }
  const vende = async () => { const n = p.vale(el); if (await ask(`¿Mandas a ${EQUIPO[el.k].name} a casa? Recuperas ${num(n)} caramelos y pierde sus mejoras.`, { ok: 'A casa', cancel: 'Que se quede' })) { p.vende(el); setEl(null) } }
  const salir = async () => { setPausa(true); if (p.viva && !(await ask('¿Salir? La partida se queda guardada al principio de esta oleada.', { ok: 'Salir', cancel: 'Seguir' }))) { setPausa(false); return } son.tap(); onSalir() }
  const repite = () => { const g = lee(clave); if (!g) return onSalir(); setMueve(null); J.current = new Partida({ guardada: { ...g, repes: (g.repes || 0) + 1 }, ...jefes }); setEl(null); setArma(null); setFin(null); repinta() }
  const truco = (t) => { const q = J.current; if (t === '$') q.$ += 3000; else if (t === 'vidas') { q.vidas = q.D.vidas } else if (t === 'equipo') { q.$ += 26000; compra(q, 'listo'); q.ev.length = 0 } else if (!q.viva) { q.ola = t - 1; q.$ += { 10: 2500, 20: 9000, 30: 20000, 40: 34000, 45: 42000, 50: 52000, 55: 64000, 60: 78000 }[t]; compra(q, 'listo'); q.ev.length = 0 } q.repes = q.repes || 1; setPausa(false); guarda(); repinta() }
  useEffect(() => {
    const f = (e) => { if (document.querySelector('.modal-bg')) return; if (e.key === ' ') { e.preventDefault(); juega() } else if (e.key === 'Escape') { if (arma) noMueve(); else if (el) setEl(null); else setPausa((x) => !x) } else if (e.key === 'p') setPausa((x) => !x); else if (e.key === 'd' && p.ola) setBarras((x) => !x); else if ('rReE'.includes(e.key)) gira(15 * GRADO); else if ('qQ'.includes(e.key)) gira(-15 * GRADO) }
    window.addEventListener('keydown', f); return () => window.removeEventListener('keydown', f)
  })

  const activas = p.activas(), ve = arma || (!vivo && ojo), info = ve && (EQUIPO[ve] || COSAS[ve])
  const encima = (q) => ({ onPointerEnter: (e) => e.pointerType === 'mouse' && setOjo(q), onPointerLeave: () => setOjo(null) })
  const E = p.viva && EVENTOS[p.suceso], ahora = E && !E.rebaja && E
  const mejores = fin ? [...p.equipo].sort((a, b) => b.rotas - a.rotas).slice(0, 3) : []
  return (
    <div className="pz" ref={caja} onContextMenu={(e) => e.preventDefault()}>
      <canvas ref={lienzo} className="pz-mapa" onPointerDown={mapaAbajo} onPointerMove={mapaMueve} onPointerUp={mapaArriba} onPointerCancel={cancela} onPointerLeave={(e) => { if (e.pointerType === 'mouse' && !dedo.current) sombra.current = null }} onWheel={(e) => gira(Math.sign(e.deltaY) * 15 * GRADO)} />
      <div className="pz-top">
        <span className="pz-dato" aria-label={`${p.vidas} regalos`}><Regalo /><b>{p.vidas}</b></span>
        <span className="pz-dato" aria-label={`${p.$} caramelos`}><Caramelo /><b>{num(p.$)}</b></span>
        <span className={`pz-dato ola ${p.$ > 9999 ? 'lleno' : ''}`}><small>Oleada</small><b>{p.ola}{p.ola <= FINAL && <i>/{FINAL}</i>}</b><u style={{ width: p.viva ? `${Math.round(100 * avance(p))}%` : 0 }} /></span>
        {p.equipo.length > 0 && p.ola > 0 && <button className={`pz-bt barras ${barras ? 'on' : ''}`} aria-label="Daño de cada uno" aria-pressed={barras} onClick={() => { son.tap(); if (arma) noMueve(); setBarras(!barras || !!vivo); setEl(null) }}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 13h4v7H4zM10 4h4v16h-4zM16 9h4v11h-4z" fill="currentColor" /></svg></button>}
        <button className="pz-bt" aria-label="Pausa" onClick={() => { son.tap(); setPausa(true) }}>⏸</button>
      </div>
      {ahora && !aviso && <div className={`pz-ahora ${ahora.bueno ? 'bien' : ''}`}><span>{ahora.ic}</span> {ahora.n}</div>}
      {aviso && <div key={aviso.n} className={`pz-aviso ${aviso.k || ''}`} style={{ '--baja': `${Math.min(2, p.pinatas.filter((e) => e.j).length) * 29}px` }} role="status">{aviso.t}</div>}
      {ficha && <button className={`pz-ficha ${activas.length || p.todos ? 'mas' : ''}`} onClick={() => setFicha(null)}>{ficha[0] === '!' ? <><Jefe j={ficha.slice(1)} lado={64} /><span><b><small className="jefe">Jefe</small>{JEFE[ficha.slice(1)].n}</b><span>{JEFE[ficha.slice(1)].t}</span></span></> : <><Pin k={ficha} lado={58} /><span><b><small>Nueva</small>{PINATAS[ficha].n}</b><span>{PINATAS[ficha].t}</span></span></>}</button>}
      {(activas.length > 0 || p.todos) && (
        <div className="pz-activas">
          {p.todos && <button className={`todos ${p.carga >= TODOS.oleadas ? 'ya' : ''}`} disabled={p.carga < TODOS.oleadas || !p.viva} onClick={() => p.foto()} aria-label="Ataque Team Piñita"><img src="/logo.svg" alt="" /><small>{p.carga >= TODOS.oleadas ? '¡Ya!' : `${p.carga}/${TODOS.oleadas}`}</small></button>}
          {activas.map((c) => <button key={c.k} disabled={c.carg > 0 || !p.viva} onClick={() => activa(c)} style={{ '--c': EQUIPO[c.k].color, '--q': `${c.carg > 0 ? (100 * c.carg) / ACTIVAS[c.s.activa].cada : 0}%` }}><Avatar quieto name={nombres[c.k]} size={36} mood="happy" /><small>{c.carg > 0 ? `${Math.ceil(c.carg)} s` : ACTIVAS[c.s.activa].n}</small></button>)}
        </div>
      )}
      {!p.viva && !fin && !arma && !pausa && p.equipo.length > 0 && <Viene key={p.ola} n={p.ola + 1} p={p} premio={p.repes ? 0 : premio(p.ola + 1)} tapa={!!ficha} onVer={(q) => { son.tap(); setFicha(ficha === q ? null : q) }} />}
      <button className={`pz-play ${p.viva ? `v${vel}` : 'listo'}`} disabled={!!fin} onClick={juega} aria-label={p.viva ? `Velocidad ${vel}` : 'Empezar la oleada'}>{p.viva ? <b>×{vel}</b> : <b>▶</b>}{!p.viva && <small>{p.ola ? `Oleada ${p.ola + 1}` : '¡Ya!'}</small>}</button>

      <div className="pz-panel" ref={panel} onDragStart={(e) => e.preventDefault()}>
        {mueve && <div className="pz-info pz-mueve"><Forma k={mueve.s.forma} lado={36} /><span><b>Mover a {EQUIPO[mueve.k].name}</b>Toca su sitio nuevo. Son {num(p.precioMuda(mueve))} caramelos y solo se puede una vez.</span><button onClick={() => { son.tap(); setEl(mueve); noMueve() }}>Cancelar</button></div>}
        {info && !mueve && <div className={`pz-info ${arma ? '' : 'raton'}`}>{EQUIPO[ve] && <Forma k={info.s.forma} lado={36} />}<span><b>{info.name || info.n}</b>{EQUIPO[ve] && <i>{FORMAS[info.s.forma].n}</i>} {info.que || info.t}{p.$ < p.precioDe(ve) && !p.esta(ve) ? <em> Te faltan {num(p.precioDe(ve) - p.$)}.</em> : null}{arma && !p.ola && !p.equipo.length ? <strong> Toca el mapa y ahí va.</strong> : null}</span></div>}
        {!vivo && barras && !arma ? <Danos p={p} nombres={nombres} onElige={(c) => { son.tap(); setEl(c) }} onCierra={() => setBarras(false)} /> : !vivo ? (
          <div className="pz-cartas">
            {QUIEN.map((q) => { const ya = p.esta(q), $ = p.precioDe(q), mas = ya && ['a', 'b'].some((l) => p.mejora(ya, l).puede); return (
              <button key={q} className={`${ya ? `ya ${mas ? 'mas' : ''}` : p.$ >= $ ? 'si' : 'no'} ${arma === q ? 'on' : ''}`} style={{ '--c': EQUIPO[q].color }} {...encima(q)} onPointerDown={(e) => cartaAbajo(q, e)} onPointerMove={cartaMueve} onPointerUp={cartaArriba} onPointerCancel={cancela} aria-label={`${EQUIPO[q].name}, ${ya ? 'ya está en el mapa' : `${$} caramelos`}`}>
                <Avatar quieto name={nombres[q]} size={40} mood={ya ? 'happy' : 'idle'} /><Forma k={ya ? ya.s.forma : EQUIPO[q].s.forma} lado={17} /><small>{ya ? (mas ? '▲ Subir' : 'Ver') : num($)}</small>
              </button>) })}
            {Object.keys(COSAS).map((q) => <button key={q} className={`cosa ${p.$ >= p.precioDe(q) ? 'si' : 'no'} ${arma === q ? 'on' : ''}`} {...encima(q)} onPointerDown={(e) => cartaAbajo(q, e)} onPointerMove={cartaMueve} onPointerUp={cartaArriba} onPointerCancel={cancela} aria-label={`${COSAS[q].n}, ${p.precioDe(q)} caramelos`}><Cosa k={q} lado={40} /><small>{p.precioDe(q)}</small></button>)}
          </div>
        ) : (
          <div className="pz-mejora">
            <header className={APUNTA.includes(vivo.s.tipo) ? 'lleno' : ''}>
              <Forma k={vivo.s.forma} lado={36} g={FORMAS[vivo.s.forma].gira ? vivo.dir : 0} />
              <p><b>{EQUIPO[k].name}</b><small>{vivo.s.paga ? `+${num(p.paga(vivo))} por oleada` : `${num(Math.round(vivo.rotas))} capas`}{vivo.s.ve ? ' 🕶️' : ''}{vivo.s.fuerte || vivo.s.dotDuro ? ' 🔨' : ''}</small></p>
              {FORMAS[vivo.s.forma].gira && <button className="gira" aria-label="Girar" onClick={() => { son.tap(); gira(45 * GRADO) }}><small>Girar</small>↻</button>}
              {APUNTA.includes(vivo.s.tipo) && <button className="foco" onClick={() => { son.tap(); vivo.foco = FOCOS[(FOCOS.findIndex((f) => f[0] === vivo.foco) + 1) % FOCOS.length][0]; repinta() }}><small>Ataca a la</small>{FOCOS.find((f) => f[0] === vivo.foco)[1]}</button>}
              <button className={`muda ${p.$ < p.precioMuda(vivo) ? 'no' : ''}`} disabled={!!vivo.mudado} onClick={muda}>{vivo.mudado ? <><small>Ya se ha</small>movido</> : <><small>Mover</small>−{num(p.precioMuda(vivo))}</>}</button>
              <button className="vende" onClick={vende}><small>A casa</small>+{num(p.vale(vivo))}</button>
              <button className="pz-x" aria-label="Cerrar" onClick={() => { son.tap(); setEl(null) }}>✕</button>
            </header>
            <div className="ramas">
              {['a', 'b'].map((r) => { const q = p.mejora(vivo, r), n = vivo[r]; const cafe = !q.m && n === 3, $c = cafe && p.precioCafe(vivo); return cafe ? (
                <button key={r} className={`rama ${r} ${p.$ >= $c ? 'si' : 'no'} cafe`} onClick={() => { if (!p.cafe(vivo)) son.no(); guarda(); repinta() }}><i>{[0, 1, 2].map((i) => <u key={i} className="ya" />)}</i><b>Invitar a café{vivo.cafes ? ` (${vivo.cafes})` : ''}</b><span>{vivo.s.paga ? '15 % más de caramelos.' : '15 % más de golpe y 5 % más rápido.'} Sin límite.</span><em><Caramelo />{num($c)}</em></button>
              ) : (
                <button key={r} className={`rama ${r} ${q.cerrada ? 'cerrada' : q.puede ? 'si' : 'no'}`} disabled={q.cerrada} onClick={() => sube(r)}><i>{[0, 1, 2].map((i) => <u key={i} className={i < n ? 'ya' : ''} />)}</i><b>{q.cerrada ? 'Rama cerrada' : q.m.n}</b><span>{q.cerrada ? 'La tercera mejora solo se coge en una.' : q.m.t}</span>{!q.cerrada && <em><Caramelo />{num(q.$)}</em>}</button>) })}
            </div>
          </div>
        )}
      </div>
      {!vivo && <p className="pz-ayuda">Rueda del ratón o <b>R</b>: girar. <b>Espacio</b>: empezar la oleada o cambiar la velocidad. <b>D</b>: daño de cada uno. <b>P</b>: pausa.</p>}
      {!p.equipo.length && !arma && !pausa && p.ola === 0 && <div className="pz-guia"><b>Arrastra a alguien al mapa</b>, pegado al camino. Con {num(p.$)} caramelos te da para dos o tres.</div>}
      {p.equipo.length > 0 && p.ola === 0 && !p.viva && !pausa && !arma && !vivo && <div className="pz-guia">Cuando quieras, <b>dale a ▶</b></div>}
      {vivo && !p.viva && !pausa && FORMAS[vivo.s.forma].gira && !lee('tp_pz_giro') && <div className="pz-guia"><b>{EQUIPO[k].name} ataca {FORMAS[vivo.s.forma].n.replace(/^E/, 'e').replace(/^H/, 'h').replace(/^B/, 'b')}.</b> Arrastra la flecha amarilla para girarlo.</div>}

      {pausa && !fin && (
        <div className="pz-tapa"><div className="pz-hoja" role="dialog" aria-modal="true" aria-label="Pausa">
          <h3>Pausa</h3>
          <button className="pz-go" onClick={() => { son.tap(); setPausa(false) }}>Seguir jugando</button>
          <button className="pz-op" onClick={() => { const v = !seguidas; setSeguidas(v); escribe('tp_pz_seguidas', v) }}>Oleadas seguidas <b>{seguidas ? 'Sí' : 'No'}</b></button>
          <button className="pz-op dos" onClick={() => { const v = !ahorra; setAhorra(v); escribe('tp_pz_ahorra', v) }}><span>Ahorrar batería<small>Se mueve algo menos fino y el móvil se calienta menos.</small></span> <b>{ahorra ? 'Sí' : 'No'}</b></button>
          <div className="pz-fila"><span>Sonido</span><MuteBtn className="pz-bt" /></div>
          {trucos && <><h4>Atajos del ensayo</h4><div className="pz-trucos">{[['$', '+3.000 caramelos'], ['vidas', 'Regalos a tope'], ['equipo', 'Los 14 al mapa'], ...(p.viva ? [] : [10, 20, 30, 40, 45, 50, 55, 60].map((n) => [n, `A la oleada ${n}`]))].map(([t, n]) => <button key={t} onClick={() => truco(t)}>{n}</button>)}</div></>}
          {p.repes > 0 && !trucos && <p className="nota">Has repetido una oleada, así que esta partida ya no cuenta para el ranking ni da piñitas.</p>}
          <button className="pz-op" onClick={salir}>Salir (se guarda)</button>
        </div></div>
      )}
      {fin && (
        <div className="pz-tapa">{fin === 'ganada' && <Confeti power={170} rain={3} y={0.35} />}<div className="pz-hoja" role="dialog" aria-modal="true" aria-label="Fin">
          <h3>{fin === 'ganada' ? (p.ola >= ULTIMO ? '¡Salvada otra vez!' : '¡Navidad salvada!') : 'Se han llevado los regalos'}</h3>
          <p>{fin === 'ganada' ? `Habéis roto ${num(p.rotas)} piñatas y ${p.vidas === 1 ? 'queda un regalo' : `quedan ${p.vidas} regalos`} bajo el árbol. ${p.ola >= ULTIMO ? '??? ha salido corriendo y se ha dejado hasta el saco. Si seguís, los jefes vuelven de dos en dos.' : p.jefes ? '??? se vuelve con las manos vacías, pero ya prepara otra: más allá hay cuatro jefes nuevos, y el primero llega en la 45.' : '??? se vuelve con las manos vacías.'}` : p.ola > 1 ? `Has superado ${p.ola - 1} ${p.ola > 2 ? 'oleadas' : 'oleada'} y has roto ${num(p.rotas)} piñatas.` : 'Ha sido en la primera oleada. Prueba a poner a alguien más, pegado al camino.'}</p>
          {!p.repes && puesto && <p className="pz-puesto">{puesto}</p>}
          {ganado(p.g) > 0 && <p className="pz-puesto pz-ganado">Esta partida te ha dado <Pinitas n={ganado(p.g)} /></p>}
          {mejores.length > 0 && <ol className="pz-podio">{mejores.map((c, i) => <li key={c.k}><em>{['🥇', '🥈', '🥉'][i]}</em><Avatar quieto name={nombres[c.k]} size={40} mood="happy" /><b>{EQUIPO[c.k].name}</b><small>{num(Math.round(c.rotas))} capas</small></li>)}</ol>}
          {p.equipo.length > 1 && (todos ? <Danos p={p} nombres={nombres} largo /> : <button className="pz-op" style={{ margin: '-4px 0 12px' }} onClick={() => { son.tap(); setTodos(true) }}>Ver el daño de cada uno</button>)}
          {fin === 'ganada' ? <button className="pz-go" onClick={() => { son.tap(); setFin(null) }}>{p.jefes && p.ola < ULTIMO ? 'Seguir, que quedan jefes' : 'Seguir, sin fin'}</button> : <button className="pz-go" onClick={() => { son.tap(); repite() }}>Repetir esta oleada</button>}
          {fin === 'perdida' && <p className="nota">Si repites puedes acabar la partida, pero ya no cuenta para el ranking ni da piñitas.</p>}
          <button className="pz-op" onClick={() => { son.tap(); escribe(clave, null); onSalir() }}>Volver a los mapas</button>
        </div></div>
      )}
    </div>
  )
}

// Lo que trae la oleada que viene, para poder prepararse, si hay algún evento y las piñitas que da superarla
function Viene({ n, p, premio, tapa, onVer }) {
  const [abre, setAbre] = useState(true), eq = p.equipo, falta = p.falta(n), k = p.evento(n), E = k === 'guardia' && !falta ? null : EVENTOS[k]
  useEffect(() => { const t = setTimeout(() => setAbre(false), 9000); return () => clearTimeout(t) }, [])
  const g = [...new Map(p.oleada(n).map((q) => [q.k + !!q.inc + !!q.jefe, q])).values()], hay = (f) => g.some((q) => f(fichaDe(q), q)), jefe = g[0].jefe, va = eq.filter((c) => c !== falta)
  const ojo = hay((K) => K.duro) && !va.some((c) => c.s.fuerte || c.s.dotDuro) ? 'Nadie puede con el turrón 🔨' : hay((K) => K.espejo) && !va.some((c) => AREA.includes(c.s.tipo)) ? 'Nadie puede con la bola de espejos' : hay((K, q) => q.inc) && !va.some((c) => c.s.ve) ? 'Nadie ve a las de incógnito 🕶️' : ''
  return <div className="pz-viene">
    {E && !tapa && <button className={`pz-suceso ${E.bueno ? 'bien' : ''}`} aria-expanded={abre} onClick={() => setAbre(!abre)}><i>{E.ic}</i><span><b>{E.n}</b>{abre && (falta ? `${EQUIPO[falta.k].name} ${EXCUSA[falta.k]}. Esta oleada no juega.` : E.t)}</span></button>}
    <small>{ojo ? <b>{ojo}</b> : jefe ? <b className="jefe">{g[1]?.jefe ? 'Vienen dos jefes' : 'Viene un jefe'}</b> : p.jefes && jefesDe(n + 1).length ? 'Ahora vienen… y luego, jefe' : 'Ahora vienen'}{premio > 0 && <Pinitas n={premio} />}</small><span className="fila">{g.slice(0, 4).map((q) => <button key={q.k + !!q.inc + !!q.jefe} className={q.jefe ? 'jefe' : ''} onClick={() => onVer(q.jefe ? `!${q.k}` : q.k)} aria-label={fichaDe(q).n}>{q.jefe ? <Jefe j={q.k} lado={44} /> : <Pin k={q.k} lado={q.k === 'globo' ? 42 : 34} inc={q.inc} />}</button>)}</span></div>
}

// Los jefes, en orden. Los que no han caído todavía salen en sombra. mejor: la oleada más alta que ha superado, porque el ??? de la 40 ya estaba antes que los demás
function Jefes({ mejor }) {
  const caen = caidos(), ya = mejor >= FINAL && !caen.includes('malo') ? [...caen, 'malo'] : caen, l = Object.keys(JEFES), [ve, setVe] = useState(null), K = ve && JEFE[ve], n = ve && ULTIMO - 5 * (l.length - 1 - l.indexOf(ve))
  return <div className="pz-jefes"><h4>Jefes <small>{ya.length} de {l.length}</small></h4>
    <ul>{l.map((j, i) => <li key={j} className={ya.includes(j) ? 'ya' : ''}><button aria-pressed={ve === j} aria-label={ya.includes(j) ? JEFE[j].n : `Jefe de la oleada ${10 + i * 5}`} onClick={() => { son.tap(); setVe(ve === j ? null : j) }}><Jefe j={j} lado={52} /><small>{10 + i * 5}</small></button></li>)}</ul>
    <p>{!K ? 'Uno cada cinco oleadas. Toca uno para saber más.' : ya.includes(ve) ? <><b>{K.n}.</b> {K.t}</> : <><b>Oleada {n}.</b> Todavía no lo has tumbado. {n > FINAL ? 'Sale después de la 40, si sigues jugando.' : ''}</>}</p></div>
}

// La miniatura de un mapa
function Mini({ k }) {
  const ref = useRef(null)
  useEffect(() => { let l = fotos.get(k); const w = 330, h = 330; const va = () => { l = pintaFondo(k, w, h, w / 720, 0, k === 'feria' ? 0 : -60); const c = l.getContext('2d'); c.save(); c.translate(...MAPAS[k].arbol); arbol(c, 4); c.restore(); fotos.set(k, l); pon() }; const pon = () => ref.current?.getContext('2d').drawImage(l, 0, 0); if (l) pon(); else { const t = setTimeout(va, 30); return () => clearTimeout(t) } }, [k])
  return <canvas ref={ref} width={330} height={330} aria-hidden="true" />
}

// El ranking de un mapa y una dificultad. mia: mi mejor marca en este móvil, por si todavía no ha llegado al servidor
function tablaDe(rank, mapa, dif, me, mia = 0) {
  const l = rank.filter((r) => r.mapa === mapa && r.dif === dif && !(r.id === me.id && r.ola < mia)), peor = (r, x) => x.ola > r.ola || (x.ola === r.ola && (x.regalos || 0) > (r.regalos || 0))
  if (mia && !l.some((r) => r.id === me.id)) l.push({ id: me.id, name: me.name, emoji: me.emoji, ola: mia })
  return l.map((r) => ({ ...r, rank: 1 + l.filter((x) => peor(r, x)).length })).sort((x, y) => x.rank - y.rank || x.name.localeCompare(y.name, 'es'))
}
const olas = (n) => `${n} ${n === 1 ? 'oleada' : 'oleadas'}`

// Piñatazo: defensa de torres con los catorce del grupo. La partida se guarda en el móvil entre oleadas: se puede cerrar y seguir otro día.
// Al servidor (A) solo va lo justo: al superar una oleada con premio (cada cinco), al perder y al salir. inicial: lo que dice get_pinatazo, { hoy, tope, premios, rank }
export default function Pinatazo({ me, A, inicial, onClose, reloadCasino, trucos = false }) {
  const clave = `tp_pz_partida_${me.id}`, claveR = `tp_pz_record2_${me.id}`, claveE = `tp_pz_envio_${me.id}`, claveG = `tp_pz_ganado_${me.id}`, looks = useLooks()
  const nombres = useMemo(() => Object.fromEntries(QUIEN.map((k) => [k, Object.keys(looks).find((n) => faceKey(n) === k) || EQUIPO[k].name])), [looks])
  const [juego, setJuego] = useState(null), [gente, setGente] = useState(false), [rec, setRec] = useState(() => lee(claveR) || {}), [d, setD] = useState(inicial), [gana, setGana] = useState(null)
  const g = !juego && lee(clave), guardada = g?.v === 1 && MAPAS[g.mapa] && DIFICULTAD[g.dif] && g.equipo?.length ? g : null
  const [mapa, setMapa] = useState(guardada?.mapa || 'pinos'), [dif, setDif] = useState(guardada?.dif || 'normal')
  const enviando = useRef(null), montado = useRef(true)
  useWakeLock(true, false)
  useEffect(() => { document.body.classList.add('sin-nieve'); return () => document.body.classList.remove('sin-nieve') }, []) // la nieve de la app no se ve desde aquí, pero gasta

  // Lo que hay que mandar se apunta antes en el móvil: sin cobertura no se pierde, sale la próxima vez
  const enviar = () => (enviando.current ||= vaciar().finally(() => { enviando.current = null }))
  async function vaciar() {
    for (;;) {
      const cola = lee(claveE) || {}, n = Object.keys(cola)[0]; if (!n) break
      const x = cola[n]; let r = null
      try { r = await A.pinatazoGuarda(+n, ...x) } catch (e) { if (e.code !== 'P0001') break } // el servidor no la quiere: no se insiste
      const ya = lee(claveE) || {}; if (ya[n]?.[2] === x[2]) { delete ya[n]; escribe(claveE, ya) }
      if (!r) continue
      if (r.gana) { const q = lee(claveG); escribe(claveG, [+n, r.gana + (q?.[0] === +n ? q[1] : 0)]) } // lo que lleva dado esa partida, para contarlo al final
      if (montado.current) { setD(r); if (r.gana) { son.moneda(); setGana({ n: r.gana, k: Date.now() }) } }
      if (r.gana) reloadCasino?.()
    }
  }
  const record = (p, n) => {
    const k = `${p.mapa}-${p.dif}`; setRec((r) => { if ((r[k] || 0) >= n) return r; const q = { ...r, [k]: n }; escribe(claveR, q); return q })
    escribe(claveE, { ...lee(claveE), [p.g]: [p.mapa, p.dif, n, Math.max(1, Math.round(p.vidas))] }); if (n % 5 === 0) enviar()
  }
  useEffect(() => {
    montado.current = true; enviar()
    const oculta = () => { if (document.visibilityState === 'hidden') enviar() }
    document.addEventListener('visibilitychange', oculta)
    return () => { montado.current = false; document.removeEventListener('visibilitychange', oculta) }
  }, [])
  useEffect(() => { if (!gana) return; const t = setTimeout(() => setGana(null), 2600); return () => clearTimeout(t) }, [gana])

  const empieza = async () => { if (guardada && !(await ask(`Tienes una partida en ${MAPAS[guardada.mapa].n}, oleada ${guardada.ola + 1}. Si empiezas otra, se pierde.`, { ok: 'Empezar otra', cancel: 'Dejarla' }))) return; son.tap(); escribe(clave, null); setJuego({ mapa, dif, semilla: (Math.random() * 1e6) | 0 }) }
  const donde = juego?.guardada || juego || { mapa, dif }, tabla = tablaDe(d.rank, donde.mapa, donde.dif, me, rec[`${donde.mapa}-${donde.dif}`]), sitio = `${MAPAS[donde.mapa].n} (${DIFICULTAD[donde.dif].n})`
  const yo = tabla.find((r) => r.id === me.id), antes = yo && tabla.filter((r) => r.rank < yo.rank).pop(), falta = antes && antes.ola - yo.ola, el = antes?.name.split(' ')[0]
  const puesto = yo && (antes ? `Vas ${yo.rank}.º en ${sitio}. ${falta ? `${el} te saca ${olas(falta)}.` : `${el} llegó igual de lejos, pero con más regalos.`}` : tabla[1]?.rank === 1 ? `👑 Compartes el primer puesto en ${sitio}.` : `👑 Vas en cabeza en ${sitio}.`)
  const premios = d.premios || PREMIOS, premio = (n) => Math.max(0, Math.min(premioDe(premios, n, donde.dif), (d.tope || 0) - d.hoy)), ganado = (g) => { const q = lee(claveG); return q?.[0] === g ? q[1] : 0 }
  if (juego) return <><Campo inicio={juego} clave={clave} nombres={nombres} puesto={puesto} premio={premio} ganado={ganado} trucos={trucos} onRecord={record} onPerdida={enviar} onSalir={() => { enviar(); setDif(donde.dif); setMapa(donde.mapa); setJuego(null) }} /><SinAtras />{gana && <div className="pz-gana" key={gana.k} role="status"><Pinitas n={gana.n} /></div>}</>
  return (
    <><div className="pz-casa">
      <div className="pz-papel" aria-hidden="true"><i /><i /></div>
      <div className="pz-in">
        <div className="pz-cab">{onClose && <button className="pz-x" aria-label="Salir" onClick={() => { son.tap(); onClose(enviar()) }}>✕</button>}<MuteBtn className="pz-bt" /></div>
        <div className="pz-titulo"><Titulo text="¡Piñatazo!" /><div className="pz-desfile">{['estrella', 'bola', 'globo', 'burro', 'turron', 'zambomba', 'pez'].map((k) => <Pin key={k} k={k} lado={k === 'burro' ? 66 : k === 'globo' ? 62 : 47} />)}</div></div>
        <p className="pz-intro">??? ha llenado de piñatas con patas el camino a vuestro árbol. Coloca al grupo, reviéntalas y que no se lleven los regalos.</p>
        {guardada && <button className="pz-go sigue" onClick={() => { son.tap(); setJuego({ guardada }) }}>Seguir en {MAPAS[guardada.mapa].n}<small>{DIFICULTAD[guardada.dif].n} · oleada {guardada.ola + 1} · {guardada.vidas} regalos</small></button>}
        <div className="pz-mapas" role="radiogroup" aria-label="Mapa">{Object.entries(MAPAS).map(([k, m]) => <button key={k} role="radio" aria-checked={mapa === k} className={mapa === k ? 'on' : ''} onClick={() => { son.tap(); setMapa(k) }}><Mini k={k} /><em className={m.nivel === 'Fácil' ? 'f' : m.nivel === 'Medio' ? 'm' : 'd'}>{m.nivel}</em><b>{m.n}</b></button>)}</div>
        <p className="pz-nota">{MAPAS[mapa].t}</p>
        <div className="pz-dif" role="radiogroup" aria-label="Dificultad">{Object.entries(DIFICULTAD).map(([k, d]) => <button key={k} role="radio" aria-checked={dif === k} className={dif === k ? 'on' : ''} onClick={() => { son.tap(); setDif(k) }}><b>{d.n}</b><small>{d.t}</small></button>)}</div>
        <button className="pz-go" onClick={empieza}>Jugar</button>
        <button className="pz-op" onClick={() => { son.tap(); setGente(!gente) }}>{gente ? 'Cerrar' : 'Quién hace qué'}</button>
        {gente && <ul className="pz-gente">{QUIEN.map((k) => <li key={k}><span className="pz-quien"><Avatar quieto name={nombres[k]} size={46} mood="happy" /><Forma k={EQUIPO[k].s.forma} lado={24} /></span><div><b>{EQUIPO[k].name} <small>{EQUIPO[k].pie}</small></b>{EQUIPO[k].que}<small><i>{FORMAS[EQUIPO[k].s.forma].n}</i> A tope: {EQUIPO[k].a[2].n} o {EQUIPO[k].b[2].n}</small></div></li>)}<li className="n">Michel y Camille, Mario y Paula, y Alvarito y Carmen atacan más rápido si están cerca. Con Miguel y Claudia en el mapa hay racha: hasta {RACHA.tope} caramelos más por oleada mientras no se escape nada. Y con los 14, el ataque Team Piñita.</li><li className="n">A cada uno lo puedes cambiar de sitio una vez, pagando unos caramelos. Y en algunas oleadas pasa algo: un apagón, una estampida, rebajas… Se avisa antes de empezar.</li>{(trucos || Date.now() >= JEFES_DESDE) && <li className="n">Cada cinco oleadas, desde la 10, viene un jefe, y cada uno hace de las suyas. Su vida sale arriba. Si llega al árbol roba mucho de golpe. Si lo tumbáis suelta caramelos y hasta cinco regalos de los perdidos.</li>}<li className="n">🕶️ significa que ve a las piñatas disfrazadas con gafas y bigote, y 🔨 que puede con el turrón del duro.</li></ul>}
        {(trucos || Date.now() >= JEFES_DESDE) && <Jefes mejor={Math.max(0, ...Object.values(rec), ...d.rank.map((r) => (r.id === me.id ? r.ola : 0)))} />}
        {d.tope > 0 && <div className="pz-premios"><h4>Piñitas en {DIFICULTAD[dif].n}</h4><ul>{premios.olas.map(([n]) => <li key={n}><small>Oleada {n}</small><Pinitas n={premioDe(premios, n, dif)} /></li>)}</ul>
          <p>Caen al superar esas oleadas, en cada partida. En Bestia dan más y en Tranqui, menos.</p><u><i style={{ width: `${Math.min(100, (100 * d.hoy) / d.tope)}%` }} /></u><p><b>{d.hoy >= d.tope ? `Hoy ya tienes las ${d.tope}.` : `Hoy llevas ${d.hoy} de ${d.tope}.`}</b> A las 22:00 se empieza de cero.</p></div>}
        <div className="pz-rank"><h4>Ranking de {sitio}</h4>{tabla.length > 0
          ? <><p>La mejor partida de cada uno, por oleadas superadas. No da puntos para la liga.</p><ol>{tabla.map((r) => <li key={r.id} className={r.id === me.id ? 'yo' : ''}><em>{r.rank < 4 ? MEDALS[r.rank - 1] : r.rank}</em><Avatar quieto name={r.name} emoji={r.emoji} size={34} /><span>{r.name}{r.regalos > 0 && <small>{r.regalos === 1 ? '1 regalo a salvo' : `${r.regalos} regalos a salvo`}</small>}</span><b>{olas(r.ola)}</b></li>)}</ol></>
          : <p>Aquí todavía no ha jugado nadie. ¡Estrénalo!</p>}</div>
      </div>
    </div><SinAtras /></>
  )
}
