// Lo que se ve: cámara, suelo, muñecos, balas, chispas, agua y letreros. Lee la partida (motor.js) y no la toca nunca.
import { mini } from '../zonas/figuras'
import { EQUIPOS, GENTE, H, MAPAS, W, armaDe } from './datos'
import { AN, AL, OY, TS, capas, colores, pintaHoyo, pintaSuelo, pintaTabla } from './fondo'
import { COSA, INK, SALE, TAU, caja, el, en, estrella, letras, paracaidas, redondo, silla, tr } from './arte'

const { PI, sin, cos, max, min, floor, abs, hypot, random, atan2, round } = Math
const FIG = 0.43, POSES = ['quieto', 'corre', 'corre2', 'carga', 'lanza', 'golpe', 'gana', 'usa', 'reta'], Q = 1.35
const al = (a, b) => a + random() * (b - a), elige = (l) => l[floor(random() * l.length)], mete = (v, a, b) => max(a, min(b, v))
const TIERRA = { pinos: ['#6d452b', '#8a5f3c', '#ffffff', '#dcebff'], mesa: ['#f0c27a', '#6b3a22', '#c0303f', '#fff3da'], playa: ['#f0c27e', '#e0a860', '#fff0c8', '#c98a4b'] }

// Las posturas de cada uno con un reborde del color de su equipo
const figs = new Map()
async function figura(k, eq) {
  const id = k + eq; if (figs.has(id)) return figs.get(id)
  const p = (async () => {
    const f = await mini({ name: GENTE[k].name }, Q, POSES); if (!f) return null
    const l = document.createElement('canvas'), s = document.createElement('canvas'); l.width = s.width = f.hoja.width; l.height = s.height = f.hoja.height
    const c = l.getContext('2d'), d = s.getContext('2d'); d.drawImage(f.hoja, 0, 0); d.globalCompositeOperation = 'source-in'; d.fillStyle = EQUIPOS[eq].c; d.fillRect(0, 0, s.width, s.height)
    for (let i = 0; i < 12; i++) c.drawImage(s, cos((i / 12) * TAU) * 4 * Q, sin((i / 12) * TAU) * 4 * Q); c.drawImage(f.hoja, 0, 0); s.width = 1; return { ...f, hoja: l }
  })(); figs.set(id, p); return p
}

export class Pintor {
  constructor(cv) { this.cv = cv; this.c = cv.getContext('2d', { alpha: false }); this.cam = { x: W / 2, y: 600, z: 0.5 }; this.zoom = 1; this.t = 0; this.F = {}; this.limpia(); this.mide() }
  limpia() { this.ps = []; this.letreros = []; this.ondas = []; this.globos = []; this.sillas = []; this.pasadas = []; this.rayos = []; this.tiembla = 0; this.hold = 0; this.foco = null; this.mano = false; this.mira = null; this.pose = new Map() }
  mide() {
    const d = min(2.5, window.devicePixelRatio || 1), w = this.cv.clientWidth, h = this.cv.clientHeight; if (!w || !h) return; this.d = d; this.vw = w; this.vh = h; this.cv.width = round(w * d); this.cv.height = round(h * d)
    this.z0 = mete(max(h / 940, w / 1700), 0.36, 1); if (w < h) this.z0 = mete(h / 960, 0.55, 0.85)
  }
  async nueva(j, semilla) {
    this.limpia(); this.j = j; this.suelo = pintaSuelo(j.mapa, semilla); this.capas = capas(j.k); this.K = colores(j.k); this.mini = null; this.zoom = 1; this.cam.z = this.z0 * 0.7; this.cam.x = W / 2; this.cam.y = 560; this.copos = this.K.nieva ? [...Array(70)].map(() => [random(), random(), al(0.6, 2.6)]) : []
    const F = {}; await Promise.all(j.gente.map(async (c) => { F[c.id] = await figura(c.k, c.eq) })); this.F = F
  }
  aMundo(x, y) { return [(x - this.vw / 2) / this.cam.z + this.cam.x, (y - this.vh / 2) / this.cam.z + this.cam.y] }
  aPantalla(x, y) { return [(x - this.cam.x) * this.cam.z + this.vw / 2, (y - this.cam.y) * this.cam.z + this.vh / 2] }
  arrastra(dx, dy) { this.mano = true; this.cam.x -= dx / this.cam.z; this.cam.y -= dy / this.cam.z; this.tope() }
  acerca(k, x = this.vw / 2, y = this.vh / 2) { const [a, b] = this.aMundo(x, y); this.zoom = mete(this.zoom * k, 0.5, 2.4); this.cam.z = mete(this.z0 * this.zoom, 0.24, 1.9); const [e, f] = this.aMundo(x, y); this.cam.x += a - e; this.cam.y += b - f; this.tope() }
  tope() { const m = this.vw / 2 / this.cam.z, n = this.vh / 2 / this.cam.z; this.cam.x = m * 2 > W + 500 ? W / 2 : mete(this.cam.x, m - 250, W + 250 - m); this.cam.y = mete(this.cam.y, -300, max(n, H + 70 - n)); if (n * 2 > H + 600) this.cam.y = H + 70 - n }

  // ---------- chispas y letreros ----------
  p(x, y, o) { if (this.ps.length < 420) this.ps.push({ x, y, vx: 0, vy: 0, g: 0, t: 0, d: 0.6, k: 4, a: 0, va: 0, f: 1, ...o }) }
  nube(x, y, n, r, cols, o = {}) { for (let i = 0; i < n; i++) { const a = random() * TAU, v = al(0.2, 1) * r * 3; this.p(x + cos(a) * r * 0.3, y + sin(a) * r * 0.3, { t: 0, tipo: 'humo', vx: cos(a) * v, vy: sin(a) * v - 30, f: 0.93, d: al(0.5, 1.1), k: al(0.28, 0.6) * r, q: elige(cols), ...o }) } }
  trozos(x, y, n, v, cols, o = {}) { for (let i = 0; i < n; i++) { const a = al(-PI, 0), q = al(0.3, 1) * v; this.p(x, y, { tipo: 'trozo', vx: cos(a) * q, vy: sin(a) * q - 60, g: 900, d: al(0.6, 1.2), k: al(2, 6), va: al(-9, 9), q: elige(cols), ...o }) } }
  cosas(x, y, n, v, q, o = {}) { for (let i = 0; i < n; i++) { const a = al(-PI, 0); this.p(x, y, { tipo: 'cosa', c: q, vx: cos(a) * v * al(0.4, 1), vy: sin(a) * v * al(0.5, 1), g: 700, d: al(0.8, 1.3), k: al(0.35, 0.6), va: al(-7, 7), ...o }) } }
  letrero(x, y, txt, q = '#fff', k = 20, o = {}) { this.letreros.push({ x, y, txt, q, k, t: 0, d: 1.3, sube: 46, ...o }) }
  habla(c, txt, d = 2.1) { this.globos = this.globos.filter((g) => g.c !== c); this.globos.push({ c, txt, t: 0, d }) }
  ve(x, y, s = 0.9) { this.hold = s; this.foco = [x, y] }
  ponPose(c, k, d) { this.pose.set(c.id, { k, hasta: this.t + d }) }

  // Lo que ha pasado en la partida desde el último fotograma
  suceso(e) {
    const c = e.c, j = this.j
    switch (e.t) {
      case 'turno': this.mano = false; this.hold = 0; this.zoom = mete(this.zoom, 0.8, 1.5); if (random() < 0.55) this.habla(c, elige(GENTE[c.k].frases)); break
      case 'tira': this.mano = false; this.hold = 0; if (e.arma.modo !== 'punto') this.ponPose(c, 'lanza', 0.6); if (j.arma === 'especial') this.letrero(c.x, c.y - 104, `¡${e.arma.n}!`, '#ffe27a', 22, { d: 1.2, sube: 70 }), this.globos = this.globos.filter((g) => g.c !== c); break
      case 'hoyo': pintaHoyo(this.suelo, e.x, e.y, e.r); this.sucio = true; break
      case 'tabla': pintaTabla(this.suelo, e.x, e.y, e.w, e.h); this.sucio = true; break
      case 'bum': {
        const { x, y, r } = e; this.tiembla = max(this.tiembla, min(18, r * 0.16)); this.ve(x, y)
        if (e.jarabe) { this.nube(x, y, 20, r * 0.8, ['#ff8fb0', '#ffc9d8', '#e0506f']); for (let i = 0; i < 9; i++) this.p(x + al(-r, r) * 0.7, y + al(-r, r) * 0.5, { tipo: 'mas', vy: -60, d: 1, k: al(6, 11), q: '#37b24d' }); break }
        if (e.peste) { for (let i = 0; i < 13; i++) this.p(x + al(-r, r) * 0.7, y + al(-r, r) * 0.4, { tipo: 'humo', vx: al(-20, 20), vy: al(-30, -5), d: al(1.2, 2.2), k: al(14, 30), q: elige(['#a9c83a', '#8aa82a', '#d0e070']) }); this.cosas(x, y, 3, 200, 'cristina'); break }
        if (r > 8) { this.ondas.push({ x, y, r, t: 0 }); this.p(x, y, { tipo: 'pum', d: 0.2, k: r * 1.15 }); this.nube(x, y, min(20, 5 + r * 0.16), r * 0.72, e.oro ? ['#ffe27a', '#ffb02e', '#fff6c8'] : e.azucar ? ['#fff', '#ffe0a8', '#ffc9a0'] : ['#fff3e0', '#ffd9b0', '#e9c9c0', '#ffb36a']); this.trozos(x, y, min(26, 4 + r * 0.24), r * 7.5, TIERRA[j.k]) }
        if (e.oro) for (let i = 0; i < 12; i++) this.p(x, y, { tipo: 'moneda', vx: al(-260, 260), vy: al(-460, -120), g: 800, d: 1.3, k: al(5, 8) }); if (e.azucar) this.cosas(x, y, 6, 420, 'mandarina', { k: 0.3 })
        if (e.plumas) for (let i = 0; i < 16; i++) this.p(x, y, { tipo: 'pluma', vx: al(-170, 170), vy: al(-260, -40), g: 120, f: 0.97, d: al(1, 1.9), va: al(-4, 4), k: al(5, 9), q: elige(['#8a4a24', '#c0562a', '#ffd9a0']) })
        if (e.confeti) for (let i = 0; i < 26; i++) this.p(x, y, { tipo: 'trozo', vx: al(-240, 240), vy: al(-380, -60), g: 480, f: 0.98, d: al(0.9, 1.5), va: al(-9, 9), k: al(3, 6), q: elige(['#ff5d7a', '#3f9bff', '#ffc93a', '#37b24d', '#a45cf0']) })
        if (e.tomo) this.letrero(x, y - r, ['Tomo I', 'Tomo II', '¡Tomo III!'][e.tomo - 1], '#ffd45a', 22 + e.tomo * 3); break
      }
      case 'pupa': if (e.n > 0) { const u = this.letreros.find((l) => l.c === c && l.t < 0.35 && l.n); if (u) { u.n += e.n; u.txt = `-${u.n}`; u.t = min(u.t, 0.1) } else this.letrero(c.x, c.y - 66, `-${e.n}`, e.peste ? '#c8e04a' : '#ff5d6e', 27, { c, n: e.n }); if (!e.peste) this.ponPose(c, 'golpe', 0.7); if (e.n > 14 && random() < 0.4) this.habla(c, GENTE[c.k].ay, 1.7) } break
      case 'cura': this.letrero(c.x, c.y - 66, `+${e.n}`, '#7dff9a', 27); for (let i = 0; i < 7; i++) this.p(c.x + al(-18, 18), c.y - al(5, 50), { tipo: 'mas', vy: -70, d: 0.9, k: al(5, 9), q: '#37d05a' }); break
      case 'agua': { const q = this.K.agua[0]; for (let i = 0; i < 26; i++) this.p(e.x + al(-16, 16), j.agua, { tipo: 'gota', vx: al(-130, 130), vy: al(-460, -140), g: 900, d: 1.1, k: al(3, 7), q }); this.ve(e.x, j.agua - 60, 1.3); this.letrero(mete(e.x, 60, W - 60), j.agua - 50, elige(MAPAS[j.k].cae), '#fff', 25, { d: 1.8 }); break }
      case 'chof': for (let i = 0; i < 12; i++) this.p(e.x, j.agua, { tipo: 'gota', vx: al(-80, 80), vy: al(-300, -90), g: 900, d: 0.9, k: al(2, 5), q: this.K.agua[0] }); this.ve(e.x, j.agua - 60, 0.6); break
      case 'baja': this.sillas.push({ c, x: c.x, y: c.y, t: 0 }); this.ve(c.x, c.y - 120, 1.6); this.letrero(c.x, c.y - 90, 'A la mesa de los niños', '#ffe27a', 21, { d: 1.9 }); break
      case 'revive': this.letrero(c.x, c.y - 80, '¡Ha vuelto!', '#7dff9a', 23); this.ve(c.x, c.y, 1); break
      case 'golpe': if (e.v > 260) this.nube(c.x, c.y, 4, 12, ['#fff', '#ffe9d0']); break
      case 'pisa': for (let i = 0; i < 5; i++) this.p(c.x, c.y, { tipo: 'humo', vx: al(-60, 60), vy: al(-22, 0), d: 0.4, k: al(3, 7), q: '#fff3e0' }); break
      case 'caja': this.ve(e.q.x, e.q.y + 200, 1.6); break
      case 'coge': this.letrero(c.x, c.y - 92, e.q.tipo === 'caldo' ? '¡Caldo de puchero!' : `+1 ${armaDe(e.q.arma, c.k).n}`, '#ffe27a', 20, { d: 1.7 }); break
      case 'mina': this.letrero(e.q.x, e.q.y - 34, '¡Uy!', '#fff', 20, { d: 0.8 }); break
      case 'haba': this.letrero(e.x, e.y - 40, '¡El haba! Te toca pagarlo', '#ffe27a', 23, { d: 2.2 }); this.ve(e.x, e.y, 1.6); break
      case 'zas': this.p(e.x, e.y, { tipo: 'zas', d: 0.32, k: e.grande ? 44 : 26 }); this.ve(e.x, e.y); break
      case 'aire': this.letrero(c.x, c.y - 84, 'Al aire', '#fff', 19); break
      case 'pasa': this.pasadas.push({ ...e, t: 0 }); this.ve(e.x, 330, 1.9); break
      case 'gordo': this.ve(e.x, 260, 0.9); this.letrero(e.x, 160, '¡Ha salido el Gordo!', '#ffe27a', 27, { d: 1.6 }); break
      case 'deshace': this.ondas.push({ x: c.x, y: c.y - 24, r: 190, t: 0, lenta: 1 }); break
      case 'grito': for (let i = 0; i < 4; i++) this.ondas.push({ x: c.x, y: c.y - 26, r: e.r, t: -i * 0.09, lenta: 1, q: '#ffe27a' }); this.habla(c, 'LISTEN AND REPEAT!', 1.5); this.tiembla = 9; break
      case 'expulsa': this.letrero(c.x, c.y - 100, `Pablo ha expulsado a ${GENTE[c.k].name}`, '#fff', 20, { d: 2.4, pill: 1 }); break
      case 'salpica': this.p(e.x, e.y, { tipo: 'gota', vx: al(-90, 90), vy: al(-130, 0), g: 700, d: 0.45, k: al(2, 4), q: '#9fe4ff' }); break
      case 'duerme': this.letrero(c.x, c.y - 88, 'Dulces sueños', '#bff6ef', 22, { d: 1.6 }); break
      case 'despierta': this.letrero(c.x, c.y - 88, 'Sigue dormido: pierde el turno', '#bff6ef', 18, { d: 1.9 }); break
      case 'peste': this.letrero(c.x, c.y - 88, '¡Qué peste!', '#d8f070', 20); break
      case 'rebaja': this.letrero(c.x, c.y - 104, '¡-50 %!', '#ff8fb5', 34, { d: 1.7 }); break
      case 'rayo': this.rayos.push({ l: e.l, t: 0 }); this.tiembla = 8; this.ve(...e.l[e.l.length - 1], 1); break
      case 'sale': this.nube(e.x, e.y - 24, 12, 24, ['#fff', '#cfe3ff']); break
      case 'llega': this.nube(c.x, c.y - 24, 12, 24, ['#fff', '#cfe3ff']); this.letrero(c.x, c.y - 84, 'Ya hemos aterrizado', '#fff', 19); this.hold = 0; break
      case 'obus': this.nube(c.x + c.mira * 20, c.y - 32, 4, 12, ['#fff', '#ddd']); this.ponPose(c, 'lanza', 0.3); break
      case 'fin': this.mano = false; this.hold = 0; break
    }
  }
  // ---------- cámara ----------
  sigue(dt) {
    const j = this.j; let f = null, z = this.z0 * this.zoom
    if (!this.mano) {
      const b = j.balas.length && (j.balas.find((q) => !['agua', 'gamba', 'peladilla'].includes(q.tipo)) || j.balas[floor(j.balas.length / 2)]), vuelan = j.gente.find((c) => c.vivo && !c.suelo && hypot(c.vx, c.vy) > 120)
      if (b && j.fase === 'vuela') { f = [b.x + b.vx * 0.12, b.y + b.vy * 0.06]; z *= 0.86; if (b.y < 0) z *= mete(1 + b.y / 1400, 0.6, 1) } else if (this.hold > 0 && this.foco) { this.hold -= dt; f = this.foco; if (vuelan && j.fase === 'vuela') f = [vuelan.x, vuelan.y - 30] } else if (vuelan) f = [vuelan.x, vuelan.y - 30]
      else if (j.fase === 'fin') { const v = j.vivos(); f = v.length ? [v.reduce((a, c) => a + c.x, 0) / v.length, v[0].y - 60] : [W / 2, 600] } else if (j.activo?.vivo) { f = [j.activo.x, j.activo.y - 50]; if (this.mira?.ang != null) f = [f[0] + cos(this.mira.ang) * 110 * this.mira.pot / this.cam.z * 0.5, f[1] + sin(this.mira.ang) * 60 * this.mira.pot] } else f = this.foco
      if (this.mira?.ang != null) z *= 0.84; else if (j.fase === 'inicio') z *= 0.72
      if (f && !this.quieta) { const k = 1 - Math.exp(-dt * (b ? 7 : 3.4)); this.cam.x += (f[0] - this.cam.x) * k; this.cam.y += (f[1] - this.cam.y) * k; this.cam.z += (mete(z, 0.24, 1.9) - this.cam.z) * (1 - Math.exp(-dt * 2.6)) }
    }
    this.tope()
  }
  // ---------- el fotograma ----------
  pinta(dt) {
    const { c, j, d, vw, vh } = this; if (!j || !vw) return; this.t += dt; this.sigue(dt); const { cam } = this, z = cam.z
    this.tiembla *= Math.exp(-dt * 7); const tx = al(-1, 1) * this.tiembla, ty = al(-1, 1) * this.tiembla
    c.setTransform(d, 0, 0, d, 0, 0); const g = c.createLinearGradient(0, -80, 0, vh * 0.85); this.K.cielo.forEach((q, i, l) => g.addColorStop(i / (l.length - 1), q)); c.fillStyle = g; c.fillRect(0, 0, vw, vh); c.imageSmoothingQuality = 'medium'
    for (const q of this.capas) { const zl = 0.6 + (z - 0.6) * (0.3 + 0.7 * q.p), x = vw / 2 - (cam.x - W / 2) * q.p * z + tx * q.p, y = vh / 2 + (640 - cam.y) * z * (0.3 + 0.6 * q.p) - 640 * zl + ty * q.p; c.drawImage(q.l, x - (AN / 2) * zl, y - OY * zl, AN * zl, AL * zl) }
    for (const s of this.copos) { s[1] += dt * 0.045 * s[2]; s[0] += dt * (j.viento * 0.1 + sin(this.t + s[2] * 9) * 0.01); if (s[1] > 1) s[1] -= 1; s[0] = (s[0] + 1) % 1; el(c, s[0] * vw, s[1] * vh, s[2], s[2], 'rgba(255,255,255,.85)', null) }
    c.save(); c.translate(vw / 2 + tx, vh / 2 + ty); c.scale(z, z); c.translate(-cam.x, -cam.y); redondo(c)
    this.aguaDetras(c); c.drawImage(this.suelo, 0, 0, W, H)
    for (const q of j.minas) en(c, q.x, q.y + 2, 0, 1, () => { COSA.mina(c, q.q); if (q.mecha != null && sin(q.mecha * 30) > 0) el(c, 0, -10, 11, 11, 'rgba(255,60,60,.6)', null) })
    for (const q of j.cajas) { const s = q.para ? sin(this.t * 2.4 + q.id) * 0.13 : 0; en(c, q.x, q.y - 13, s, 1.05, () => { if (q.para) paracaidas(c); q.tipo === 'caldo' ? COSA.caldo(c) : COSA.regalo(c, q.id) }) }
    for (const o of j.gente) if (o.vivo && o !== j.activo) this.persona(c, o); if (j.activo?.vivo) this.persona(c, j.activo)
    for (const s of this.sillas) { s.t += dt; const k = max(0, s.t - 0.5), y = s.y - k * k * 190 - k * 50, x = s.x + sin(s.t * 2.2) * 9; en(c, x, y - 8, sin(s.t * 2.2) * 0.09, 1, () => { silla(c); c.save(); c.translate(0, 2); this.muneco(c, s.c, 'golpe', 1); c.restore() }) } this.sillas = this.sillas.filter((s) => s.t < 4)
    for (const b of j.balas) this.bala(c, b)
    for (const q of this.pasadas) { q.t += dt; const x = q.x + q.dir * (q.t - 1.1) * 520, y = q.y + sin(q.t * 3) * 7; en(c, x, y, 0, 1, () => { c.scale(q.dir, 1); if (q.quien === 'trineo') { for (const [a, f] of [[150, 0], [96, 0.5]]) { en(c, a, 4 + sin(q.t * 7 + f * 6) * 3, 0, 1.35, () => COSA.reno(c, q.t * 2 + f)) } tr(c, 'M30 2L170 -8', null, '#7a1020', 2.4); en(c, 0, 0, 0, 2.1, COSA.trineo); if (random() < 0.7) this.p(x - q.dir * 30, y + 20, { tipo: 'chispa', vy: 40, d: 0.8, k: al(2, 5), q: '#ffe27a' }) } else en(c, 0, 0, 0, 1.5, () => { COSA['cigueña'](c, q.t * 1.6); if (q.t < 1.1) en(c, 46, 6, 0, 0.9, COSA.cristina) }) }) } this.pasadas = this.pasadas.filter((q) => q.t < 4.5)
    this.chispas(c, dt); this.aguaDelante(c)
    if (this.mira) this.punteria(c, z)
    c.restore(); this.encima(c, dt)
  }
  muneco(c, o, pose, mira, alto = 1, gira = 0) {
    const f = this.F[o.id]; if (!f) { el(c, 0, -22, 15, 22, EQUIPOS[o.eq].c); return } const i = max(0, f.ks.indexOf(pose)), e = FIG / f.q; if (gira) { c.translate(0, -24); c.rotate(gira); c.translate(0, 24) } c.scale(mira * (2 - alto), alto); c.drawImage(f.hoja, i * f.w, 0, f.w, f.h, -f.px * e, -f.py * e, f.w * e, f.h * e)
  }
  persona(c, o) {
    const j = this.j, yo = o === j.activo, P = this.pose.get(o.id); let k = 'quieto', gira = 0, alto = 1 + sin(this.t * 2.8 + o.id * 1.7) * 0.013
    if (!o.suelo) { if (o.cava || !o.salto) { k = o.cava ? 'gana' : 'golpe'; gira = (this.t * (3 + min(8, hypot(o.vx, o.vy) / 90)) * (o.vx < 0 ? -1 : 1)) % TAU; if (hypot(o.vx, o.vy) < 130) gira *= 0.1 } else k = 'corre' } else if (P && P.hasta > this.t) k = P.k
    else if (yo && j.mando) k = floor(o.pasos / 13) % 2 ? 'corre' : 'corre2'; else if (yo && this.mira?.ang != null) k = 'carga'; else if (yo && j.fase === 'juega' && armaDe(j.arma, o.k).modo !== 'tira') k = 'usa'; else if (j.fase === 'fin') k = o.eq === j.gana ? 'gana' : 'quieto'
    if (o.duerme) { k = 'golpe'; gira = -1.45 * o.mira } const mira = yo && this.mira?.ang != null && abs(cos(this.mira.ang)) > 0.05 ? (cos(this.mira.ang) < 0 ? -1 : 1) : o.mira
    if (o.suelo) { el(c, o.x, o.y + 1, 17, 4.500, 'rgba(30,10,40,.3)', null); if (yo && j.fase !== 'vuela') { const r = 21 + sin(this.t * 5) * 2; el(c, o.x, o.y + 1, r, r * 0.3, null, '#ffe27a', 2.600) } }
    const salta = j.fase === 'fin' && o.eq === j.gana ? abs(sin(this.t * 6 + o.id)) * 16 : 0
    c.save(); c.translate(o.x, o.y + 1 - salta + (o.duerme ? 12 : 0)); this.muneco(c, o, k, mira, alto, gira); c.restore()
    if (yo && j.fase === 'juega' && o.suelo && !j.mando) { // lo que lleva en la mano
      const s = j.arma === 'especial' ? o.k : j.arma, carga = k === 'carga', x = carga ? -44 * FIG : 41 * FIG, y = carga ? -95 * FIG : -50 * FIG; if (COSA[s]) en(c, o.x + x * mira, o.y + y, 0, 0.72, () => { c.scale(mira < 0 && !/miguel|claudia|esther|michel|gordo/.test(s) ? -1 : 1, 1); COSA[s](c, 0) })
    }
    if (o.peste && random() < 0.12) this.p(o.x + al(-12, 12), o.y - al(10, 50), { tipo: 'humo', vy: -24, d: 1, k: al(4, 9), q: '#b6d23a' })
  }
  bala(c, b) {
    const k = COSA[b.tipo] && b.tipo !== 'cigueña' ? b.tipo : SALE[b.tipo] || (b.bote ? 'mandarina' : b.vel === 1500 ? 'turron' : 'polvoron'), a = atan2(b.vy, b.vx), fijo = ['gordo', 'maleta', 'regalo', 'panal'].includes(b.tipo)
    if (b.tipo !== 'agua' && b.tipo !== 'pavo' && random() < 0.8) this.p(b.x, b.y, { tipo: 'humo', d: 0.45, k: b.tipo === 'gamba' ? 2.5 : 5, q: b.tipo === 'gordo' ? '#ffe27a' : '#ffffff', vx: al(-10, 10), vy: al(-10, 10) })
    if (b.tipo === 'pavo') return en(c, b.x, b.y - 3, b.suelo ? sin(b.edad * 24) * 0.07 : b.vy * 0.0008 * b.dir, 1.12, () => { c.scale(b.dir, 1); COSA.pavo(c, (b.edad * 3) % 1) })
    const gira = b.tipo === 'agua' || b.tipo === 'obus' || b.tipo === 'dardo' ? a : b.tipo === 'expulsa' ? (b.vx < 0 ? PI : 0) : b.tipo === 'roscon' ? (b.giro = (b.giro || 0) + b.vx * 0.0013) : fijo ? sin(b.edad * 6) * 0.25 : b.edad * (b.vx < 0 ? -11 : 11)
    en(c, b.x, b.y, gira, b.tipo === 'gamba' ? 0.62 : b.tipo === 'gordo' ? 1.25 : 0.95, () => COSA[k](c, b.q || 0))
    if (b.mecha && b.edad > b.mecha - 1.2 && b.tipo !== 'peladilla' && sin(b.edad * 26) > 0) el(c, b.x, b.y, 13, 13, 'rgba(255,50,50,.45)', null)
    if (b.mecha && b.tipo !== 'peladilla') letras(c, `${max(1, Math.ceil(b.mecha - b.edad))}`, b.x, b.y - 28, 19, '#fff', INK, 5)
  }
  chispas(c, dt) {
    for (const o of this.ondas) { o.t += dt; if (o.t < 0) continue; const k = o.t / (o.lenta ? 0.6 : 0.32); if (k > 1) continue; el(c, o.x, o.y, o.r * (0.5 + k * (o.lenta ? 0.6 : 0.9)), o.r * (0.5 + k * (o.lenta ? 0.6 : 0.9)), null, o.q || '#fff', 9 * (1 - k)) } this.ondas = this.ondas.filter((o) => o.t < 0.7)
    for (const p of this.ps) {
      p.t += dt; const k = p.t / p.d; if (k >= 1) continue; p.vy += p.g * dt; p.vx *= p.f; if (!p.g || p.f < 1) p.vy *= p.f; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.va * dt
      if (p.tipo === 'humo') { c.globalAlpha = (1 - k) * 0.85; el(c, p.x, p.y, p.k * (0.6 + k * 0.7), p.k * (0.6 + k * 0.7), p.q, null) } else if (p.tipo === 'gota') { c.globalAlpha = 1 - k * k; el(c, p.x, p.y, p.k, p.k, p.q, null) } else if (p.tipo === 'pum') { el(c, p.x, p.y, p.k, p.k, '#fff6d8', null) }
      else if (p.tipo === 'zas') en(c, p.x, p.y, p.k, 1, () => { tr(c, estrella(9, p.k * (0.6 + k * 0.6), p.k * 0.35), '#ffe27a', INK, 2.400) }); else if (p.tipo === 'mas') { c.globalAlpha = 1 - k; caja(c, p.x - p.k * 0.25, p.y - p.k, p.k * 0.5, p.k * 2, 1, p.q, null); caja(c, p.x - p.k, p.y - p.k * 0.25, p.k * 2, p.k * 0.5, 1, p.q, null) }
      else if (p.tipo === 'chispa') { c.globalAlpha = 1 - k; el(c, p.x, p.y, p.k * (1 - k), p.k * (1 - k), p.q, null) } else if (p.tipo === 'moneda') en(c, p.x, p.y, 0, 1, () => { el(c, 0, 0, p.k * abs(cos(p.t * 9)) + 1, p.k, '#ffc93a', '#9c6200', 1.600) }); else if (p.tipo === 'pluma') en(c, p.x, p.y, p.a, 1, () => el(c, 0, 0, p.k, p.k * 0.34, p.q, INK, 1)); else if (p.tipo === 'cosa') en(c, p.x, p.y, p.a, p.k, () => COSA[p.c](c, 0))
      else en(c, p.x, p.y, p.a, 1, () => { c.fillStyle = p.q; c.fillRect(-p.k / 2, -p.k / 2, p.k, p.k * 0.8) }); c.globalAlpha = 1
    }
    this.ps = this.ps.filter((p) => p.t < p.d)
    for (const r of this.rayos) { r.t += dt; if (r.t > 0.65 || sin(r.t * 60) < -0.5) continue; for (const [w, q] of [[11, 'rgba(90,170,255,.5)'], [5, '#ffe12e'], [2, '#fff']]) { c.beginPath(); r.l.forEach(([x, y], i) => { if (!i) return c.moveTo(x, y); const [a, b] = r.l[i - 1]; for (let k = 1; k < 7; k++) c.lineTo(a + ((x - a) * k) / 7 + al(-13, 13), b + ((y - b) * k) / 7 + al(-13, 13)); c.lineTo(x, y) }); c.strokeStyle = q; c.lineWidth = w; c.stroke() } } this.rayos = this.rayos.filter((r) => r.t < 0.7)
  }
  ola(c, y, amp, v, l, fill) { const a = this.cam.x - this.vw / 2 / this.cam.z - 40, b = this.cam.x + this.vw / 2 / this.cam.z + 40; c.beginPath(); c.moveTo(a, H + 900); for (let x = a; x <= b; x += 16) c.lineTo(x, y + sin(x / l + this.t * v) * amp + sin(x / (l * 0.43) - this.t * v * 1.3) * amp * 0.4); c.lineTo(b, H + 900); c.closePath(); c.fillStyle = fill; c.fill(); return [a, b] }
  aguaDetras(c) { const y = this.aguaY ??= this.j.agua; this.aguaY += (this.j.agua - y) * 0.03; this.ola(c, this.aguaY - 13, 5, 0.9, 74, this.K.agua[1]) }
  aguaDelante(c) { const y = this.aguaY, A = this.K.agua, g = c.createLinearGradient(0, y, 0, y + 190); g.addColorStop(0, A[0]); g.addColorStop(0.25, A[1]); g.addColorStop(1, A[2]); c.globalAlpha = 0.9; const [a, b] = this.ola(c, y, 6, 1.5, 58, g); c.globalAlpha = 0.75; c.beginPath(); for (let x = a; x <= b; x += 16) c[x === a ? 'moveTo' : 'lineTo'](x, y + 2 + sin(x / 58 + this.t * 1.5) * 6 + sin(x / 25 - this.t * 1.95) * 2.400); c.strokeStyle = this.K.brillo; c.lineWidth = 3.600; c.stroke(); c.globalAlpha = 0.28; for (let i = 0; i < 26; i++) { const x = ((i * 173.7 + this.t * 12 * (i % 2 ? 1 : -1)) % (b - a) + (b - a)) % (b - a) + a, yy = y + 24 + (i * 37) % 130; c.fillStyle = this.K.brillo; c.fillRect(x, yy, 26 + (i % 4) * 12, 3) } c.globalAlpha = 1 }
  punteria(c, z) {
    const j = this.j, o = j.activo, m = this.mira; if (!o || j.fase !== 'juega') return; const A = armaDe(j.arma, o.k), q = EQUIPOS[o.eq].c
    if (m.ang != null) {
      const B = A.bala, v = B.vel * (B.fija ? 1 : j.arma === 'cava' ? 0.25 + 0.75 * m.pot : m.pot), [x, y] = j.arma === 'cava' ? [o.x, o.y - 24] : j.boca(o, m.ang), b = { x, y, vx: cos(m.ang) * v, vy: sin(m.ang) * v, rad: 6, edad: 0, de: o, ...B, tipo: null, bote: 0, roce: 0 }
      for (let i = 1; i < 34; i++) { if (j.avanza(b)) break; if (i % 3 === 0) el(c, b.x, b.y, 6.5 - i * 0.1, 6.5 - i * 0.1, '#fff', INK, 2) }
      const L = 40 + m.pot * 76, col = `hsl(${120 - m.pot * 118} 88% 54%)`; en(c, o.x, o.y - 28, m.ang, 1, () => { tr(c, new Path2D(`M22 -3L${L} ${-5 - m.pot * 5}V${-12 - m.pot * 6}L${L + 19} 0L${L} ${12 + m.pot * 6}V${5 + m.pot * 5}L22 3z`), col, INK, 2.400) })
      if (m.dedo) { const [a, e] = m.dedo; c.setLineDash([7, 7]); tr(c, new Path2D(`M${o.x} ${o.y - 28}L${a} ${e}`), null, 'rgba(255,255,255,.85)', 3); c.setLineDash([]); el(c, a, e, 13 / z * 0.8, 13 / z * 0.8, 'rgba(255,255,255,.35)', '#fff', 3) }
    } else if (m.x != null) { const r = 24 + sin(this.t * 7) * 3; if (A.alcance) { c.setLineDash([10, 10]); el(c, o.x, o.y - 24, A.alcance, A.alcance, null, 'rgba(255,255,255,.55)', 3); c.setLineDash([]) } if (j.arma === 'tableta') { caja(c, m.x - 65, m.y - 9, 130, 18, 3, j.cabeTabla(m.x, m.y) && hypot(m.x - o.x, m.y - o.y) < A.alcance ? 'rgba(120,255,150,.65)' : 'rgba(255,80,80,.65)', '#fff', 2.500); return } for (const [w, col] of [[7, INK], [3.500, q]]) { el(c, m.x, m.y, r, r, null, col, w); tr(c, new Path2D(`M${m.x - r - 11} ${m.y}H${m.x - r + 11}M${m.x + r - 11} ${m.y}H${m.x + r + 11}M${m.x} ${m.y - r - 11}V${m.y - r + 11}M${m.x} ${m.y + r - 11}V${m.y + r + 11}`), null, col, w) } }
  }
  // Nombres, vida, letreros y bocadillos: siempre al mismo tamaño en pantalla
  encima(c, dt) {
    const j = this.j, k = mete(this.cam.z * 1.15, 0.72, 1.1), dentro = this.mira?.ang != null
    for (const o of j.gente) {
      if (!o.vivo) continue; const [x, y0] = this.aPantalla(o.x, o.y - (o.duerme ? 44 : 72)), yo = o === j.activo, E = EQUIPOS[o.eq]; let y = y0 - (yo && j.fase !== 'vuela' ? 0 : 0)
      o.ve = (o.ve ?? o.vida) + (o.vida - (o.ve ?? o.vida)) * min(1, dt * 5)
      if (x < -60 || x > this.vw + 60 || y < -40 || y > this.vh + 60) continue; c.globalAlpha = dentro && !yo ? 0.75 : 1
      en(c, x, y, 0, k, () => { letras(c, GENTE[o.k].name, 0, -20, 14, '#fff', INK, 4); caja(c, -23, -12, 46, 11, 5.500, INK, null); const w = 42 * min(1, o.ve / 100); if (w > 2) caja(c, -21, -10, w, 7, 3.500, E.c, null); if (w > 6) { c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(-18, -9, w - 6, 2) } letras(c, `${Math.ceil(o.vida)}`, 0, -6.200, 10.500, '#fff', INK, 3) })
      if (o.duerme) for (let i = 0; i < 3; i++) { const t = (this.t * 0.6 + i / 3) % 1; c.globalAlpha = 1 - t; letras(c, 'Z', x + 18 + t * 16, y + 18 - t * 34, 12 + t * 10, '#fff', INK, 4) } c.globalAlpha = 1
      if (yo && (j.fase === 'inicio' || (j.fase === 'juega' && !dentro))) { const b = abs(sin(this.t * 4)) * 8; en(c, x, y - 34 * k - b, 0, k, () => tr(c, 'M-8 -15H8V-5H15L0 10L-15 -5H-8z', '#ffe27a', INK, 2.500)) }
    }
    for (const l of this.letreros) { l.t += dt; const q = l.t / l.d; if (q > 1) continue; const [x, y] = this.aPantalla(l.c ? l.c.x : l.x, l.y), a = min(1, l.t / 0.14), s = a < 1 ? 0.5 + a * 0.7 : max(1, 1.2 - (l.t - 0.14) * 2), m = this.vw - 24; c.font = `400 ${l.k}px Lilita, system-ui`; const w = c.measureText(l.txt).width, e = min(1, m / w), xx = mete(x, w * e / 2 + 10, max(w * e / 2 + 10, this.vw - w * e / 2 - 10)); c.globalAlpha = min(1, (1 - q) * 4); en(c, xx, mete(y, 90, this.vh - 20) - q * l.sube, 0, s * e, () => { if (l.pill) caja(c, -w / 2 - 14, -l.k * 0.85, w + 28, l.k * 1.7, l.k, 'rgba(20,40,30,.85)', null); letras(c, l.txt, 0, 0, l.k, l.q, l.pill ? null : INK, 5.500) }); c.globalAlpha = 1 } this.letreros = this.letreros.filter((l) => l.t < l.d)
    for (const g of this.globos) { g.t += dt; if (g.t > g.d || !g.c.vivo) continue; const [x, y0] = this.aPantalla(g.c.x, g.c.y - 72), y = y0 - 52 * k - (g.c === j.activo ? 16 : 0); c.font = '700 14px system-ui'; const w = c.measureText(g.txt).width + 24, xx = mete(x, w / 2 + 8, max(w / 2 + 8, this.vw - w / 2 - 8)), s = min(1, g.t / 0.13); if (x < -40 || x > this.vw + 40) continue; en(c, xx, y, 0, s, () => { const p = mete(x - xx, -w / 2 + 14, w / 2 - 14); caja(c, -w / 2, -17, w, 32, 14, '#fff', INK, 2.200); tr(c, new Path2D(`M${p - 7} 14L${p} 24L${p + 7} 14`), '#fff', INK, 2.200); c.fillStyle = '#fff'; c.fillRect(p - 6, 11, 12, 4); c.fillStyle = INK; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 14px system-ui'; c.fillText(g.txt, 0, -0.5) }) } this.globos = this.globos.filter((g) => g.t < g.d)
    // una flecha hacia quien juega o hacia la bala si se ha salido de la vista
    const b = j.fase === 'vuela' ? j.balas[0] : j.activo; if (b) { const [x, y] = this.aPantalla(b.x, b.y - 24); if (x < 0 || x > this.vw || y < 0) { const xx = mete(x, 26, this.vw - 26), yy = mete(y, 96, this.vh - 30); en(c, xx, yy, atan2(y - yy, x - xx), 1, () => tr(c, 'M-12 -11L12 0L-12 11L-6 0z', '#ffe27a', INK, 2.400)) } }
  }
  // El mapa pequeño de arriba
  minimapa(cv) {
    const j = this.j; if (!j || !this.suelo) return; const c = cv.getContext('2d'), w = cv.width, h = cv.height, e = w / W, y0 = 200, k = (y) => (y - y0) * e
    if (!this.mini || this.sucio) { const l = (this.mini ||= Object.assign(document.createElement('canvas'), { width: w, height: h })), q = l.getContext('2d'); q.clearRect(0, 0, w, h); q.globalCompositeOperation = 'source-over'; q.drawImage(this.suelo, 0, y0 * TS, W * TS, (h / e) * TS, 0, 0, w, h); this.sucio = false }
    c.clearRect(0, 0, w, h); c.drawImage(this.mini, 0, 0); c.fillStyle = this.K.agua[0]; c.globalAlpha = 0.85; c.fillRect(0, k(j.agua), w, h); c.globalAlpha = 1
    for (const o of j.cajas) { c.fillStyle = '#ffe27a'; c.fillRect(o.x * e - 3, k(o.y) - 6, 6, 6) } for (const o of j.gente) if (o.vivo) el(c, o.x * e, k(o.y) - 5, o === j.activo ? 6.500 : 4.800, o === j.activo ? 6.500 : 4.800, EQUIPOS[o.eq].c, o === j.activo ? '#ffe27a' : '#fff', 2)
    const a = this.vw / this.cam.z * e; c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 2; c.beginPath(); c.roundRect(this.cam.x * e - a / 2, 1, a, h - 2, 5); c.stroke()
  }
  async cierra() { if (this.suelo) this.suelo.width = 1; this.j = null }
}
