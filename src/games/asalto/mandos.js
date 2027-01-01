// Los mandos del asalto. En el móvil: el pulgar izquierdo mueve (el joystick sale donde pongas el dedo) y el derecho dispara con el botón rojo
// (sin soltarlo se arrastra para apuntar), apunta arrastrando por cualquier sitio y, si toca a un elfo, tira adonde está el dedo.
// En el ordenador: WASD, ratón y clic. Aquí solo se recoge lo que hace la persona; index.js decide qué pasa.
// Dedo o ratón se decide por lo último que se ha usado de verdad, no por el aparato: hay portátiles con pantalla táctil.
import { clamp, lerp, suave } from './piezas'

export function creaMandos(K, k, accion) {
  const { W, H } = K, cv = K.ctx.canvas, R = 50 * k
  const D = { mx: 0, my: 0, gx: 0, gy: 0, px: 0, py: 0, vel: 0, palo: null, dedo: null, gat: null, tiro: false, fuego: false, agacha: false, preso: false, montado: false, cur: null, uso: -1, mira: -9, mueve: -9, t: 0, toques: [], hundido: {}, tecla: {}, pc: K.puntero ? K.puntero === 'mouse' : !!window.matchMedia?.('(pointer: fine)').matches, get botones() { return D.pc ? TECLAS : DEDOS }, get arma() { return D.pc ? CAJA[0] : CAJA[1] }, get boton() { return !D.pc && !D.preso }, get libre() { return D.pc && !D.preso && !!D.cur && noDeja() }, get invita() { return D.pc && !D.preso && !noDeja() } }
  const B = (id, x, y, r, q) => ({ id, x: W - x * k, y: H - y * k, r: r * k, q }), TECLAS = [B('rueda', 45, 50, 33, 'Espacio'), B('mandarina', 43, 124, 28, 'G'), B('grito', 43, 192, 28, 'F'), B('recarga', W / 2 / k - 93, 32, 19, 'R')], DEDOS = [B('rueda', 143, 46, 29), B('mandarina', 43, 163, 27), B('grito', 43, 229, 27), B('recarga', 132, 118, 20), B('fuego', 61, 72, 46)]
  const caja = (x, y) => ({ x, y, w: 132 * k, h: 44 * k }), CAJA = [caja(W / 2, H - 30 * k), W < 350 ? caja(74 * k, H - 178 * k) : caja(Math.min(W / 2, W - 245 * k), H - 30 * k)] // el arma, entre los dos pulgares
  const bot = (x, y) => D.botones.find((b) => (!D.montado || b.id === 'rueda' || b.id === 'fuego') && Math.hypot(x - b.x, y - b.y) < b.r + (b.id === 'recarga' ? 10 : 6) * k) || (Math.abs(x - D.arma.x) < D.arma.w / 2 && Math.abs(y - D.arma.y) < D.arma.h / 2 + 6 ? { id: 'arma' } : null)

  // ---------- dedos ----------
  function down(x, y, id, t, e) {
    D.t = D.uso = t; const r = e?.pointerType === 'mouse'; usa(r); if (r) return clic(x, y, e)
    const b = bot(x, y); if (b) { D.hundido[b.id] = id; if (b.id === 'fuego') D.gat = { id, x0: x, x, y, mov: 0, nuevo: true }; else accion(b.id); return }
    if (x < W * 0.43 && y > H * 0.42 && !D.palo) { D.palo = { id, x0: x, y0: y, x, y, t0: t, mov: 0 }; return }
    if (D.dedo) return; D.dedo = { id, x0: x, y0: y, x, y, t0: t, mov: 0, nuevo: true }
  }
  function move(x, y, id, t, e) {
    D.t = t; if (e?.pointerType === 'mouse') { if (!D.preso) { D.uso = t; usa(true); D.cur = { x, y, b: !!bot(x, y) } } return } const p = D.palo, d = D.dedo?.id === id ? D.dedo : D.gat
    if (p?.id === id) { D.uso = t; p.x = x; p.y = y; p.mov = Math.max(p.mov, Math.hypot(x - p.x0, y - p.y0)); const l = Math.hypot(x - p.x0, y - p.y0); if (l > R * 1.25) { p.x0 = x - ((x - p.x0) / l) * R * 1.25; p.y0 = y - ((y - p.y0) / l) * R * 1.25 } } // si te pasas, el joystick te sigue
    if (d?.id === id) { D.uso = t; const dx = x - d.x, dy = y - d.y; d.mov += Math.hypot(dx, dy); if (d.mov > 6) { D.mira = t; D.px += dx * (d === D.gat ? 1 + 1.3 * clamp(((x + d.x) / 2 - d.x0 - 20 * k) / (24 * k), 0, 1) : 1); D.py += dy } d.x = x; d.y = y } // a la derecha del botón rojo queda poca pantalla: ahí el dedo cunde más
  }
  function up(id, t, e) {
    D.t = t ?? D.t; if (e?.pointerType === 'mouse') { D.fuego = false; return } if (D.palo?.id === id) { const p = D.palo; if (p.mov < 9 && D.t - p.t0 < 0.24) D.toques.push([p.x, p.y]); D.palo = null } // un toque corto a la izquierda también dispara
    if (D.dedo?.id === id) { if (D.dedo.nuevo) D.toques.push([D.dedo.x, D.dedo.y]); D.dedo = null } // tan corto que no dio tiempo ni a mirarlo: vale como un tiro
    if (D.gat?.id === id) { if (D.gat.nuevo) D.tiro = true; D.gat = null }
    for (const b in D.hundido) if (D.hundido[b] === id) delete D.hundido[b]
  }

  // ---------- ratón y teclado ----------
  // Lo normal es atrapar el ratón con el primer clic. Mientras el navegador contesta, o si no quiere (pasa justo después de Esc, o dentro de otra web), el ratón
  // va suelto: el clic dispara igual, adonde está el cursor, y acercándolo a los lados se gira (index.js). Nunca hay un clic que no haga nada.
  let pide = 0, nones = 0, flecha = ''
  const noDeja = () => !cv.requestPointerLock || nones > 0 || (pide > 0 && performance.now() - pide > 450), falla = () => { nones++; pide = 0 }, aprieta = () => { D.fuego = D.tiro = true; D.uso = D.t }
  function agarra() { if (D.preso || !cv.requestPointerLock) return; pide = pide || performance.now(); try { cv.requestPointerLock()?.catch?.(falla) } catch { falla() } }
  function usa(r) { if (D.pc === r) return; D.pc = r; if (r) { D.palo = D.dedo = D.gat = null; D.hundido = {} } else { D.cur = null; D.fuego = false; if (D.preso) document.exitPointerLock?.() } }
  function clic(x, y, e) { if (!document.hasFocus()) window.focus(); if (D.preso) { if (e.button === 0) aprieta(); return } const b = bot(x, y); D.cur = { x, y, b: !!b }; if (e.button === 2) accion('mandarina'); else if (e.button === 0) { if (b) accion(b.id); else { agarra(); aprieta() } } }
  const cambio = () => { const era = D.preso; D.preso = document.pointerLockElement === cv; if (D.preso) { nones = pide = 0; D.cur = null; D.pc = true } else { D.fuego = false; if (era) accion('suelto') } }
  const mm = (e) => { if (!D.preso) return; D.uso = D.mira = D.t; const lim = (v) => clamp(v, -160, 160); D.gx -= lim(e.movementX) * 0.0023; D.gy -= lim(e.movementY) * 0.0021 }
  const md = (e) => { if (!D.preso) return; e.preventDefault(); D.uso = D.t; if (e.button === 0) aprieta(); else if (e.button === 2) accion('mandarina') }, mu = (e) => { if (e.button === 0) D.fuego = false }, sale = () => { if (!D.fuego) D.cur = null }
  const wh = (e) => { if (D.preso) { e.preventDefault(); const n = performance.now(); if (n - (D.rueda || 0) > 140) { D.rueda = n; accion(e.deltaY > 0 ? 'arma' : 'arma-') } } }, cm = (e) => e.preventDefault()
  const T = { KeyW: 'w', ArrowUp: 'w', KeyS: 's', ArrowDown: 's', KeyA: 'a', ArrowLeft: 'a', KeyD: 'd', ArrowRight: 'd' }, A = { Space: 'rueda', ShiftLeft: 'rueda', KeyG: 'mandarina', KeyQ: 'arma', KeyF: 'grito', KeyV: 'grito', KeyR: 'recarga', KeyE: 'usa', Digit1: 'arma1', Digit2: 'arma2', Digit3: 'arma3', Digit4: 'arma4' }
  const kd = (e) => { if (e.ctrlKey && e.code !== 'ControlLeft') return; if (T[e.code]) { D.tecla[T[e.code]] = 1; D.uso = D.t; D.pc = true; e.preventDefault() } else if (A[e.code]) { e.preventDefault(); if (!e.repeat) { D.uso = D.t; D.pc = true; accion(A[e.code]) } } else if (e.code === 'KeyC') D.agacha = true }, ku = (e) => { if (T[e.code]) delete D.tecla[T[e.code]]; if (e.code === 'KeyC') D.agacha = false }, bl = () => { D.tecla = {}; D.fuego = false }
  const L = [[document, 'pointerlockchange', cambio], [document, 'pointerlockerror', falla], [window, 'mousemove', mm], [window, 'mousedown', md], [window, 'mouseup', mu], [cv, 'wheel', wh, { passive: false }], [cv, 'contextmenu', cm], [cv, 'pointerleave', sale], [window, 'keydown', kd], [window, 'keyup', ku], [window, 'blur', bl]]; for (const [o, n, f, q] of L) o.addEventListener(n, f, q)

  // lo que ha corrido el dedo, pasado a ángulo: despacio va fino, para apuntar, y de un tirón da para girarse. Barriendo de lado, lo que se tuerce el pulgar cuenta la mitad
  function gira(dt) { const c = D.libre ? (D.cur.b ? 'pointer' : 'none') : ''; if (c !== flecha) cv.style.cursor = flecha = c; const v = Math.hypot(D.px, D.py) / k / Math.max(dt, 0.008); D.vel = lerp(D.vel, v, 0.55); const f = (0.0037 + 0.0063 * suave(clamp((D.vel - 90) / 1100, 0, 1))) / k; const l = Math.abs(D.px) / (Math.abs(D.px) + Math.abs(D.py) + 0.01); D.gx -= D.px * f; D.gy -= D.py * f * 0.8 * (1 - 0.5 * suave(clamp((l - 0.6) / 0.3, 0, 1))); D.px = D.py = 0 }

  return Object.assign(D, {
    R, down, move, up, gira, agarra,
    lee() { // hacia dónde empuja: mx a la derecha, my hacia delante
      const p = D.palo, q = D.tecla; let x = 0, y = 0; if (p && (p.mov > 7 || D.t - p.t0 > 0.24)) { x = (p.x - p.x0) / R; y = -(p.y - p.y0) / R; const l = Math.hypot(x, y); if (l < 0.16) x = y = 0; else { const m = Math.min(1, (l - 0.1) / 0.75) / l; x *= m; y *= m } } x += (q.d ? 1 : 0) - (q.a ? 1 : 0); y += (q.w ? 1 : 0) - (q.s ? 1 : 0); const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l } D.mx = x; D.my = y; if (l > 0.05) D.mueve = D.t; if (l > 0.05 || p || D.dedo || D.gat || D.fuego) D.uso = Math.max(D.uso, D.t); return l
    },
    fin() { for (const [o, n, f, q] of L) o.removeEventListener(n, f, q); cv.style.cursor = ''; if (document.pointerLockElement === cv) document.exitPointerLock?.() },
  })
}
