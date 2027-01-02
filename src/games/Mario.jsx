import { useEffect, useRef, useState } from 'react'
import { makeRng } from './rng'
import { Ready, HUD, Summary } from './common'
import { sfx, synth } from './sfx'
import { musica } from './musica'
import { makeFaces } from './caras'
import { TROPA, rr, preload, listo, makeTropa, paintCuartel } from './cuartelArt'
import { drawTinotaki, drawPapel, drawPinaca } from './marioArt'
import { muletilla } from './marioNoche'
import { santuario, apertura } from './marioSantuario'
import { cuaderno, herencia } from './marioCuentos'
import { asalto, izada, casa } from './marioCuartel'
import { radio, sigilo } from './marioSigilo'
import { bajaVoces, creaVoz } from './marioVoz'
import './mario.css'

// Cosas de Mario: 1) inventa de madrugada la muletilla definitiva, 2) hereda el pub y contrata según la Regla de Oro y
// 3) el 1 de enero, con la tropa de resaca, se cuela en la base del becario (vista desde arriba) y la toma a tiros en primera persona. Al final manda Leo.
// Cada parte es un objeto con su propio reloj: { dur, banner, update(dt, t), draw(t), down, move, up }. t < 0 mientras sale el
// cartel. Las escenas (escena: true) no llevan reloj en pantalla y se saltan tocando.
// El Tinotaki (alguien muy random, según Miguel) se asoma una vez en cada parte jugable. No se explica.
const PARTES = [cuaderno, muletilla, herencia, santuario, apertura, radio, sigilo, (K) => (K.tresd ? K.tresd.tiros(K) : asalto(K)), izada, casa] // sin 3D en el móvil, el asalto de siempre, en 2D
const TIROS = 7 // el asalto, dentro de PARTES
const MENU = [0, 1, 2, 3, 4, 5, 6, TIROS, TIROS + 0.1, TIROS + 0.2, TIROS + 0.4, TIROS + 0.3, 8, 9] // el menú de los ensayos (partes, en index.js): el asalto se puede empezar por cualquiera de sus zonas (la azotea, 0.4, se juega antes que la plaza, 0.3)
const JUEGO = [1, 3, 6, TIROS]
const LEAD = 2, TINO = 1.9
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))

export default function Mario({ seed, theme = {}, onFinish, onParte }) {
  const canvasRef = useRef(null), glRef = useRef(null), tresd = useRef(null)
  const [started, setStarted] = useState(false)
  const [hud, setHud] = useState({ left: 60, total: 60, score: 0, mult: 1, n: 0, escena: false })
  const [banner, setBanner] = useState(null)
  const [end, setEnd] = useState(null)
  const hudRef = useRef(null)
  useEffect(() => {
    const m3 = import('./asalto').then((m) => { tresd.current = m }).catch(() => {})
    preload(); const letra = document.fonts?.load('700 30px Gotica', 'Pq')
    if (!theme.directo) return // directo: solo en el ensayo, entra en la parte elegida sin portada, en cuanto están las caras
    let fuera = false; const ini = Date.now(), id = setInterval(() => { if (caras() || Date.now() - ini > 4000) { clearInterval(id); Promise.all([Promise.resolve(letra).catch(() => {}), m3]).then(() => { if (!fuera) setStarted(true) }) } }, 60)
    return () => { fuera = true; clearInterval(id) }
  }, [])

  useEffect(() => {
    if (!started) return
    const cv = canvasRef.current, ctx = cv.getContext('2d'), dpr = Math.min(2, window.devicePixelRatio || 1), caja = cv.parentElement; let W, H, top, velo, ancha = null
    const G = { score: 0, racha: 0, mejor: 0, muletillas: 0, pegados: 0, mule: '', oros: 0, fichados: 0, plantilla: [], pro: null, obst: 0, aptos: 0, churros: 0, tiros: 0, dianas: 0, elfos: 0, cubiertos: 0, tanque: 0, tinos: 0 }
    let now = 0, temblor = 0, floats = [], parts = [], ph = null, idx = -1, t0 = 0, tino = null
    const mult = () => (G.racha >= 20 ? 2 : G.racha >= 8 ? 1.5 : 1)

    // ---------- herramientas comunes ----------
    const K = {
      ctx, W, H, top, dpr, G, voz: creaVoz({ ojo: (si) => musica.volume(si ? 0.5 : 1) }), gl: glRef.current, tresd: tresd.current, rng: (n) => makeRng(seed + n * 101), tropa: makeTropa(dpr, 1.25), caras: makeFaces(dpr),
      hoja(f, alpha) { const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; const g = c.getContext('2d', { alpha: !!alpha }); g.scale(dpr, dpr); f(g); return c },
      shake: (n) => { temblor = Math.max(temblor, n) },
      float: (x, y, t, c = '#ffe066', s = 17) => floats.push({ x, y, t, c, s, at: now }),
      burst: (x, y, cols, n = 10, pw = 1) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = (40 + Math.random() * 120) * pw; parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60 * pw, r: 2 + Math.random() * 2.6, c: cols[i % cols.length], at: now, life: 0.5 + Math.random() * 0.5 }) } },
      puntos(p, x, y, txt = '') { G.score += p; K.float(x, y, `+${p}${txt ? ' ' + txt : ''}`) }, // sin racha
      hit(p, x, y, txt = '') { const b = mult(); G.racha++; G.mejor = Math.max(G.mejor, G.racha); K.puntos(Math.round(p * b), x, y, txt); if (mult() > b) { K.float(W / 2, H * 0.36, `¡Racha ×${String(mult()).replace('.', ',')}!`, '#7dffb0', 25); sfx.level() } },
      falla(p, x, y, txt = '') { G.racha = 0; if (p) G.score = Math.max(0, G.score - p); if (x != null && (p || txt)) K.float(x, y, [p ? `−${p}` : '', txt].filter(Boolean).join(' '), '#ff8a96') },
      txt(s, x, y, z, c = '#fff', o = '#1a0a2a', lw = 5, font = 'Lilita, system-ui') { ctx.font = `900 ${z}px ${font}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; if (lw) { ctx.lineJoin = 'round'; ctx.lineWidth = lw; ctx.strokeStyle = o; ctx.strokeText(s, x, y) } ctx.fillStyle = c; ctx.fillText(s, x, y) },
      bocadillo(x, y, t, { s = 13, bg = '#fff', a = 1 } = {}) { // y = punta
        ctx.save(); ctx.globalAlpha = clamp(a, 0, 1); ctx.font = `800 ${s}px system-ui`; const w = Math.min(W - 12, ctx.measureText(t).width + 20), h = s + 14, bx = clamp(x - w / 2, 6, W - w - 6), by = Math.max(top, y - 8 - h), tx = clamp(x, bx + 14, bx + w - 14)
        ctx.fillStyle = 'rgba(0,0,0,.28)'; rr(ctx, bx, by + 3, w, h, h / 2.3); ctx.fill(); ctx.fillStyle = bg; rr(ctx, bx, by, w, h, h / 2.3); ctx.fill(); ctx.beginPath(); ctx.moveTo(tx - 7, by + h - 1); ctx.lineTo(tx, by + h + 8); ctx.lineTo(tx + 7, by + h - 1); ctx.fill(); ctx.fillStyle = '#2a2140'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(t, bx + w / 2, by + h / 2 + 0.5, w - 14); ctx.restore()
      },
      cartel(a, b, t, y = H * 0.17) { if (t < 0) return; const q = clamp(t / 0.25, 0, 1), z = Math.min(27, (W * 1.72) / a.length); ctx.save(); ctx.globalAlpha = q; ctx.translate(W / 2, y); ctx.scale(0.8 + 0.2 * q, 0.8 + 0.2 * q); K.txt(a, 0, 0, z, '#ffe066', '#3a1230', 8); K.txt(b, 0, z * 0.95, Math.min(16, z * 0.72), '#fff', '#3a1230', 5); ctx.restore() },
      pildora(t, y, q) { ctx.save(); ctx.globalAlpha = clamp(Math.min(q * 12, (1 - q) * 8), 0, 1); ctx.font = '900 15px Lilita, system-ui'; const w = Math.min(W - 14, ctx.measureText(t).width + 30); ctx.fillStyle = 'rgba(28,14,48,.88)'; rr(ctx, W / 2 - w / 2, y - 16, w, 32, 16); ctx.fill(); K.txt(t, W / 2, y + 1, Math.min(15, ((w - 20) / t.length) * 2.1), '#ffe066', '#1a0a2a', 0); ctx.restore() },
    }

    // El hueco del juego. En un ordenador, el asalto usa la ventana entera y no la columna de siempre
    function mide(an) {
      an = an && innerWidth > 760 && innerWidth > innerHeight; if (an === ancha) return; ancha = an; const y = caja.getBoundingClientRect().top; caja.classList.toggle('ancha', an); caja.style.top = an ? `${Math.max(0, y)}px` : ''
      W = cv.clientWidth; H = cv.clientHeight; top = Math.max(50, hudRef.current.getBoundingClientRect().bottom - cv.getBoundingClientRect().top + 4) // top: hasta dónde llega el marcador
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); ctx.scale(dpr, dpr); Object.assign(K, { W, H, top }); velo = ctx.createLinearGradient(0, 0, 0, top + 14); velo.addColorStop(0, 'rgba(18,8,40,.62)'); velo.addColorStop(0.7, 'rgba(18,8,40,.42)'); velo.addColorStop(1, 'rgba(18,8,40,0)') // para que el marcador se lea sobre cualquier fondo
    }
    mide(false); bajaVoces()

    // ---------- de una parte a otra ----------
    const ini0 = MENU[theme.desde || 0] ?? 0, lista = PARTES.map((f, i) => [f, i]).filter(([, i]) => i >= Math.floor(ini0)); K.zona = Math.round((ini0 % 1) * 10); K.enZona = (z) => onParte?.(MENU.indexOf(z ? TIROS + z / 10 : TIROS)) // theme.desde: solo para ensayar
    function pasa() {
      ph?.fin?.(); K.voz.calla(0.12); idx++; mide(idx < lista.length && lista[idx][1] === TIROS && !!K.tresd); if (idx >= lista.length) return acaba()
      try { ph = lista[idx][0](K) } catch (e) { if (!K.tresd) throw e; console.warn(e); K.tresd = null; ph = lista[idx][0](K) } glRef.current.style.display = ph.tres ? 'block' : 'none'; ph.n = lista[idx][1]; ph.pasada = false; t0 = now + (ph.escena ? 0 : LEAD); floats = []; if (ph.musica) musica.play(ph.musica, 1); ph.empieza?.(); if (ph.n !== TIROS) onParte?.(MENU.indexOf(ph.n))
      if (ph.escena) setBanner(null); else { setBanner({ ...ph.banner, i: idx }); if (idx) sfx.level() }
      if (ph.tino) { const r = K.rng(40 + ph.n); tino = { at: ph.tinoEn ? ph.tinoEn + r.next() * 40 : ph.dur * (0.32 + r.next() * 0.36), izq: r.next() < 0.5, x: 0, y: 0, visto: 0 } } else tino = null
    }
    let hecho = false
    function acaba() {
      if (hecho) return; hecho = true; ph = null; if (G.tinos === JUEGO.length) G.score += 300
      const total = Math.round(G.score)
      setEnd({ total, title: G.mule ? `¡${G.mule}!` : '¡A sus órdenes!', rows: [['📓 Muletillas pegadas', G.muletillas], ['🍺 Aciertos en el Santuario', G.fichados], ['🥖 Churros recuperados', `${G.churros}/9`], ['🔫 Elfos fuera', G.elfos], ['🙌 Rehenes a salvo', G.rescatados || 0], ['🚁 Helicóptero', G.heli ? 'derribado' : 'se estampó solo'], ['💥 Tanque de cartón', G.tanque ? 'destruido' : 'se escapó'], ['🐟 Tinotakis', `${G.tinos}/${JUEGO.length}`], ['⚡ Mejor racha', G.mejor]] })
    }

    // ---------- el Tinotaki ----------
    const tinoPos = (t) => { const a = t - tino.at; if (a < 0 || a > TINO || tino.visto) return null; const [bx, by, s] = ph.tino(), q = Math.min(1, a / 0.28, (TINO - a) / 0.28), x = bx > W * 0.35 && bx < W * 0.7 ? bx + (a / TINO - 0.5) * W * 0.5 * (tino.izq ? 1 : -1) : bx < W / 2 ? bx - (1 - q) * 80 : bx + (1 - q) * 80; return { x, y: by, s, q } }

    // ---------- dedos ----------
    const pos = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] }
    const down = (e) => { // con un ratón no se cancela el pointerdown: Firefox deja de mandar el mousedown, y en el asalto el clic no disparaba
      K.puntero = e.pointerType; if (K.puntero !== 'mouse') e.preventDefault(); if (!ph) return; const [x, y] = pos(e), t = now - t0; try { cv.setPointerCapture(e.pointerId) } catch {}
      if (ph.escena && !ph.manual) { if (t > 1.2) ph.done = true; return }
      if (t < 0) return
      const p = tino && tinoPos(t); if (p && Math.abs(x - p.x) < 34 && y < p.y + 14 && y > p.y - 125 * p.s - 14) { tino.visto = now; tino.ult = p; G.tinos++; K.puntos(150, clamp(p.x, 80, W - 80), p.y - 120 * p.s, '¡Un Tinotaki!'); sfx.star(); synth.tone(300, 0.4, 'sawtooth', 0.05, 1200); K.burst(p.x, p.y - 60 * p.s, ['#ff7a2b', '#22b5a8', '#ff9ed0', '#ffe066'], 22, 1.4); return }
      ph.down?.(x, y, e.pointerId, t, e)
    }
    const move = (e) => { if (ph && now >= t0) ph.move?.(...pos(e), e.pointerId, now - t0, e) }, up = (e) => { if (ph) ph.up?.(e.pointerId, now - t0, e) }, quieto = (e) => e.preventDefault()
    cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', move); cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('mousedown', quieto)

    function dibuja(dt) {
      const t = now - t0; ctx.save(); if (temblor > 0.5) ctx.translate((Math.random() - 0.5) * temblor, (Math.random() - 0.5) * temblor)
      ph.draw(t); if (!ph.escena) { ctx.fillStyle = velo; ctx.fillRect(0, 0, W, top + 14) }
      if (tino && t >= 0) { const p = tinoPos(t); if (p) drawTinotaki(ctx, p.x, p.y, p.s, now); else if (tino.visto && now - tino.visto < 0.5) { const a = (now - tino.visto) / 0.5; ctx.globalAlpha = 1 - a; drawTinotaki(ctx, tino.ult.x, tino.ult.y - a * 120, tino.ult.s * (1 + a * 0.4), now * 3); ctx.globalAlpha = 1 } }
      parts = parts.filter((p) => now - p.at < p.life); for (const p of parts) { p.vy += 300 * dt; p.x += p.vx * dt; p.y += p.vy * dt; ctx.globalAlpha = 1 - (now - p.at) / p.life; ctx.fillStyle = p.c; ctx.fillRect(p.x - p.r, p.y - p.r, p.r * 2, p.r * 2) } ctx.globalAlpha = 1
      floats = floats.filter((f) => now - f.at < 1); for (const f of floats) { const a = now - f.at, z = a < 0.12 ? 0.6 + a * 4 : 1.08; ctx.font = `900 ${f.s}px Lilita, system-ui`; const w = ctx.measureText(f.t).width / 2 + 6; ctx.globalAlpha = a > 0.7 ? (1 - a) / 0.3 : 1; K.txt(f.t, clamp(f.x, w, W - w), clamp(f.y, top + 36, H - 12) - a * 26, f.s * z, f.c, '#24102e', 5) } ctx.globalAlpha = 1
      ctx.restore()
    }

    if (new URLSearchParams(location.search).has('bot')) window.__mr = { G, K, get ph() { return ph }, get t() { return now - t0 }, get tino() { return ph && tino && now >= t0 && tinoPos(now - t0) } } // solo para pruebas automáticas
    const ini = performance.now(); let raf, ult = ''; pasa()
    const loop = () => {
      const n = (performance.now() - ini) / 1000, dt = Math.min(0.1, n - now); now = n; temblor = Math.max(0, temblor - dt * 36)
      const t = now - t0
      if (ph) {
        if (t >= 0) ph.update(dt, Math.min(t, ph.dur))
        if (ph.done || t >= ph.dur) pasa()
      }
      if (ph) {
        dibuja(dt); const tt = now - t0, h = { left: ph.sinReloj ? 99 : clamp(ph.dur - tt, 0, ph.dur), total: ph.dur, score: Math.round(G.score), mult: mult(), n: ph.n, escena: !!ph.escena, sinReloj: !!ph.sinReloj, salta: ph.escena && !ph.manual && tt > 1.2 }
        const id = [Math.ceil(h.left * 2), h.score, h.mult, h.n, h.salta].join(); if (id !== ult) { ult = id; setHud(h) }
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => { cancelAnimationFrame(raf); ph?.fin?.(); K.voz.fin(); cv.removeEventListener('pointerdown', down); cv.removeEventListener('pointermove', move); cv.removeEventListener('pointerup', up); cv.removeEventListener('pointercancel', up); cv.removeEventListener('mousedown', quieto) }
  }, [started])

  const src = usePortada(started || theme.directo)
  if (!started && theme.directo) return <div className="loading">Cargando…</div>
  if (!started) return (
    <Ready title={theme.gameName || 'Cosas de Mario'} icon="🪖" music="cuaderno" cover={{ ...PORTADA, by: 'El juego del capitán Mario', heroes: src ? [{ src, h: 100 }] : [] }} onGo={() => setStarted(true)}>
      <p><b>1 · La muletilla definitiva.</b> De madrugada, Mario crea. <b>Memoriza la palabra</b> y toca sus trozos <b>en orden</b>. Si aparece <b>P</b>, disimula: no toques nada.</p>
      <p><b>2 · El Santuario.</b> Mario hereda el Dr Daniels y le toca <b>contratar al personal</b>: a la derecha entra, a la izquierda «ya te llamamos». Tú solo <b>recuerda la Regla de Oro</b>.</p>
      <p><b>3 · Operación Resaca.</b> 1 de enero: el becario ha robado los churros. <b>Arrastra el dedo</b> para moverte, y a la guardia, <b>por la espalda</b>. Se despista si <b>silbas</b> o si le tiras un <b>churro</b>. Dentro de la <b>caja</b>, quieto, no existes.</p>
      <p><b>4 · El asalto, en primera persona.</b> El pulgar izquierdo <b>te mueve</b> y el <b>botón rojo dispara</b>: sin soltarlo, arrastra para apuntar. El verde <b>recarga</b>. Suelta a los rehenes, <b>esquiva</b> las bolas y, con el megáfono cargado, <b>grita tu muletilla</b>. En el ordenador, WASD y ratón.</p>
      <p>Si ves un <b>Tinotaki</b>, tócalo. No preguntes.</p>
    </Ready>
  )
  const parte = JUEGO.filter((n) => n <= hud.n).length - 1
  return (
    <div className="mr-wrap">
      <div className="pz-hud" ref={hudRef}>
        <HUD left={hud.escena || hud.sinReloj || end ? null : hud.left} total={hud.total} score={hud.score} extra={<span className={`pill ${hud.mult > 1 ? 'hot' : ''}`}>⚡ ×{String(hud.mult).replace('.', ',')}</span>} />
        <div className="mr-parts">{JUEGO.map((n, i) => <i key={n} className={i < parte || end || (i === parte && hud.escena) ? 'ya' : i === parte ? 'on' : ''} />)}</div>
      </div>
      <canvas ref={glRef} className="mr-gl" />
      <canvas ref={canvasRef} className="mr-canvas" />
      {hud.salta && !end && <div className="mr-skip">Toca para saltar</div>}
      {banner && !end && <div className="phase-banner" key={banner.i}><small>{banner.tag}</small>{banner.name}<span>{banner.desc}</span></div>}
      {end && <Summary title={end.title} rows={end.rows} total={end.total} onDone={() => onFinish(end.total)} />}
    </div>
  )
}

// ---------- portada ----------
const PORTADA = { bg: (g, w, h) => paintCuartel(g, { W: w, H: h, hy: h * 0.42 }, { mastil: false }), tint: ['#ffe066', '#3f5a2a'], time: '14 min', props: ['📓', '🍺', '🐟'] }
const GENTE = TROPA.slice(0, 6), caras = (l = TROPA) => [...l, 'mario'].every((w) => listo(w, 'shout') && listo(w, 'happy') && listo(w, 'sleep'))
function usePortada(off) { // Mario con el megáfono, el cuaderno, el Tinotaki y parte de la tropa
  const [src, setSrc] = useState(null)
  useEffect(() => {
    if (off || src) return
    const g0 = document.createElement('canvas').getContext('2d'); drawPinaca(g0, 0, 0, 1, 0)
    const id = setInterval(() => {
      if (!caras(GENTE)) return
      clearInterval(id); const c = document.createElement('canvas'); c.width = 760; c.height = 640; const g = c.getContext('2d'), T = makeTropa(1, 4.4); g.scale(2, 2)
      GENTE.forEach((w, i) => T(g, w, ['saludo', 'arriba', 'dcha', 'izda', 'saludo', 'firmes'][i], i % 2 ? 'sleep' : 'happy', 40 + i * 60, 222 - (i % 2) * 16, 1.12))
      drawTinotaki(g, 338, 300, 1.12, 0.4); drawPinaca(g, 52, 110, 1.1, 0.2)
      T(g, 'mario', 'grito', 'shout', 176, 304, 2.25); drawPapel(g, 68, 250, 1.05, 'TINO', -0.14); drawPapel(g, 86, 290, 1.05, 'TAKI', 0.08); setSrc(c.toDataURL('image/png'))
    }, 80)
    return () => clearInterval(id)
  }, [off])
  return src
}
