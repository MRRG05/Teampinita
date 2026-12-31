// Los mandos del asalto. En el móvil: el pulgar izquierdo mueve (el joystick sale donde pongas el dedo) y el derecho apunta y dispara.
// En el ordenador: WASD, ratón y clic. Aquí solo se recoge lo que hace la persona; index.js decide qué pasa.
import { clamp } from './piezas'

export function creaMandos(K, k, accion) {
  const { W, H } = K, cv = K.ctx.canvas, R = 50 * k, tactil = window.matchMedia?.('(pointer: coarse)').matches || navigator.maxTouchPoints > 1
  const D = { mx: 0, my: 0, gx: 0, gy: 0, palo: null, dedo: null, fuego: false, agacha: false, preso: false, tactil, uso: -1, mira: -9, mueve: -9, t: 0, toques: [], hundido: {}, tecla: {}, pc: !tactil }
  D.botones = [{ id: 'rueda', x: W - 45 * k, y: H - 50 * k, r: 33 * k, q: 'Espacio' }, { id: 'mandarina', x: W - 43 * k, y: H - 124 * k, r: 28 * k, q: 'G' }, { id: 'grito', x: W - 43 * k, y: H - 192 * k, r: 28 * k, q: 'F' }]
  D.arma = { x: W / 2, y: H - 30 * k, w: 132 * k, h: 44 * k }
  const bot = (x, y) => D.botones.find((b) => Math.hypot(x - b.x, y - b.y) < b.r + 7 * k) || (Math.abs(x - D.arma.x) < D.arma.w / 2 && Math.abs(y - D.arma.y) < D.arma.h / 2 + 6 ? { id: 'arma' } : null)

  // ---------- dedos ----------
  function down(x, y, id, t, e) {
    D.t = D.uso = t; if (e?.pointerType === 'mouse' && conRaton) { if (!D.preso) agarra(); return }
    const b = bot(x, y); if (b) { D.hundido[b.id] = id; accion(b.id); return }
    if (x < W * 0.43 && y > H * 0.42 && !D.palo) { D.palo = { id, x0: x, y0: y, x, y, t0: t, mov: 0 }; return }
    if (D.dedo) return; D.dedo = { id, x0: x, y0: y, x, y, t0: t, mov: 0, nuevo: true }
  }
  function move(x, y, id, t) {
    D.t = t; const p = D.palo, d = D.dedo
    if (p?.id === id) { D.uso = t; p.x = x; p.y = y; p.mov = Math.max(p.mov, Math.hypot(x - p.x0, y - p.y0)); const l = Math.hypot(x - p.x0, y - p.y0); if (l > R * 1.25) { p.x0 = x - ((x - p.x0) / l) * R * 1.25; p.y0 = y - ((y - p.y0) / l) * R * 1.25 } } // si te pasas, el joystick te sigue
    if (d?.id === id) { D.uso = D.mira = t; const dx = x - d.x, dy = y - d.y; d.x = x; d.y = y; d.mov += Math.hypot(dx, dy); if (d.mov > 7) { const f = 0.0054 / k * clamp(0.75 + Math.hypot(dx, dy) * 0.045, 0.8, 1.9); D.gx -= dx * f; D.gy -= dy * f * 0.8 } }
  }
  function up(id, t) {
    D.t = t ?? D.t; if (D.palo?.id === id) { const p = D.palo; if (p.mov < 9 && D.t - p.t0 < 0.24) D.toques.push([p.x, p.y]); D.palo = null } // un toque corto a la izquierda también dispara
    if (D.dedo?.id === id) { if (D.dedo.nuevo) D.toques.push([D.dedo.x, D.dedo.y]); D.dedo = null } // tan corto que no dio tiempo ni a mirarlo: vale como un tiro
    for (const b in D.hundido) if (D.hundido[b] === id) delete D.hundido[b]
  }

  // ---------- ratón y teclado ----------
  let conRaton = !!cv.requestPointerLock && !tactil, visto = 0
  function agarra() { try { const p = cv.requestPointerLock(); p?.catch?.(() => {}) } catch { conRaton = false } }
  const cambio = () => { const era = D.preso; D.preso = document.pointerLockElement === cv; if (!D.preso) { D.fuego = false; if (era) accion('suelto') } else visto = 0 }, falla = () => { if (++visto > 1) conRaton = false }
  const mm = (e) => { if (!D.preso) return; D.uso = D.mira = D.t; const lim = (v) => clamp(v, -160, 160); D.gx -= lim(e.movementX) * 0.0023; D.gy -= lim(e.movementY) * 0.0021 }
  const md = (e) => { if (!D.preso) return; e.preventDefault(); D.uso = D.t; if (e.button === 0) D.fuego = true; else if (e.button === 2) accion('mandarina') }, mu = (e) => { if (e.button === 0) D.fuego = false }
  const wh = (e) => { if (D.preso) { e.preventDefault(); const n = performance.now(); if (n - (D.rueda || 0) > 140) { D.rueda = n; accion(e.deltaY > 0 ? 'arma' : 'arma-') } } }, cm = (e) => e.preventDefault()
  const T = { KeyW: 'w', ArrowUp: 'w', KeyS: 's', ArrowDown: 's', KeyA: 'a', ArrowLeft: 'a', KeyD: 'd', ArrowRight: 'd' }, A = { Space: 'rueda', ShiftLeft: 'rueda', KeyG: 'mandarina', KeyQ: 'arma', KeyF: 'grito', KeyV: 'grito', KeyR: 'recarga', KeyE: 'usa', Digit1: 'arma1', Digit2: 'arma2', Digit3: 'arma3', Digit4: 'arma4' }
  const kd = (e) => { if (e.ctrlKey && e.code !== 'ControlLeft') return; if (T[e.code]) { D.tecla[T[e.code]] = 1; D.uso = D.t; D.pc = true; e.preventDefault() } else if (A[e.code]) { e.preventDefault(); if (!e.repeat) { D.uso = D.t; D.pc = true; accion(A[e.code]) } } else if (e.code === 'KeyC') D.agacha = true }, ku = (e) => { if (T[e.code]) delete D.tecla[T[e.code]]; if (e.code === 'KeyC') D.agacha = false }, bl = () => { D.tecla = {}; D.fuego = false }
  const L = [[document, 'pointerlockchange', cambio], [document, 'pointerlockerror', falla], [window, 'mousemove', mm], [window, 'mousedown', md], [window, 'mouseup', mu], [cv, 'wheel', wh, { passive: false }], [cv, 'contextmenu', cm], [window, 'keydown', kd], [window, 'keyup', ku], [window, 'blur', bl]]; for (const [o, n, f, q] of L) o.addEventListener(n, f, q)

  return Object.assign(D, {
    R, down, move, up, get raton() { return conRaton },
    lee() { // hacia dónde empuja: mx a la derecha, my hacia delante
      const p = D.palo, q = D.tecla; let x = 0, y = 0; if (p && (p.mov > 7 || D.t - p.t0 > 0.24)) { x = (p.x - p.x0) / R; y = -(p.y - p.y0) / R; const l = Math.hypot(x, y); if (l < 0.16) x = y = 0; else { const m = Math.min(1, (l - 0.1) / 0.75) / l; x *= m; y *= m } } x += (q.d ? 1 : 0) - (q.a ? 1 : 0); y += (q.w ? 1 : 0) - (q.s ? 1 : 0); const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l } D.mx = x; D.my = y; if (l > 0.05) D.mueve = D.t; return l
    },
    fin() { for (const [o, n, f, q] of L) o.removeEventListener(n, f, q); if (document.pointerLockElement === cv) document.exitPointerLock?.() },
  })
}
