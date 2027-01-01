// El equipo que lleva la máquina: prueba tiros con las mismas cuentas que el juego, se queda con el mejor y falla un poco según el nivel.
import { ARMAS, GENTE, NIVELES, W, armaDe } from './datos'

const { PI, sin, cos, hypot, max, min, abs, sign, random } = Math
const gauss = () => (random() + random() + random() - 1.5) / 1.5

// Lo que se saca de que algo reviente en x, y: lo que les quita a ellos menos lo que nos quita a nosotros
function vale(j, c, x, y, { r, dano, kick = 0 }) {
  const RR = r * 1.25 + 8; let s = 0
  for (const o of j.gente) {
    if (!o.vivo || o.vida <= 0) continue; const dx = o.x - x, d = max(0, hypot(dx, o.y - 22 - y) - 15); if (d > RR) continue
    const f = 1 - d / RR, n = min(o.vida, dano * min(1, f * 1.35)), mata = n >= o.vida ? 30 : 0
    const lejos = o.x + sign(dx) * kick * f * 0.75, agua = lejos < 130 || lejos > W - 130 ? kick * f * 0.09 : 0
    s += o.eq === c.eq ? -(n + mata + agua) * (o === c ? 2 : 1.4) : n + mata + agua
  }
  return s
}
function sigue(j, c, B, ang, pot, extra) {
  const [x, y] = j.boca(c, ang), v = B.vel * (B.fija ? 1 : pot), b = { x, y, vx: cos(ang) * v, vy: sin(ang) * v, rad: 7, edad: 0, de: c, ...B, ...extra }
  for (let i = 0; i < 420; i++) { const e = j.avanza(b); if (e) return e.t === 'agua' || e.t === 'fuera' ? null : { x: b.x, y: b.y, c: e.c }; if (B.mecha && b.edad >= B.mecha) return { x: b.x, y: b.y }; if (B.tipo === 'gamba' && b.edad > 0.55) return null }
  return null
}
const CUENTA = { polvoron: 1, mandarina: 1, turron: 1, peladillas: 1.5, roscon: 0.9 }
function puntua(j, c, k, B, p) {
  if (k !== 'especial') return vale(j, c, p.x, p.y, B) * CUENTA[k] - (k === 'polvoron' ? 0 : 4)
  const rival = p.c && p.c.eq !== c.eq, cerca = (r, eq) => j.vivos(eq).filter((o) => hypot(o.x - p.x, o.y - 22 - p.y) < r)
  switch (c.k) {
    case 'pablo': return rival ? 66 : -5
    case 'antonio': return rival ? (min(p.c.x, W - p.c.x) < 420 ? 55 : 30) : -5
    case 'mabel': return cerca(100, 1 - c.eq).length * 32 + cerca(100, c.eq).filter((o) => o.vida < 75).length * 36
    case 'andrea': return rival ? 58 : -5
    case 'mario': return vale(j, c, p.x, p.y, B) * 2.3
    case 'michel': return vale(j, c, p.x, p.y, B) * 2
    case 'camille': return rival ? 62 : -5
    case 'alvarito': return min(3, cerca(280, 1 - c.eq).length) * 30
    case 'carmen': return rival ? max(0, 74 - hypot(p.c.x - c.x, p.c.y - c.y) * 0.13) : -5
    case 'claudia': { const o = cerca(70, 1 - c.eq)[0]; return o ? max(15, o.vida * 0.62) : -5 }
    default: return -5
  }
}
// Va a trozos (cada yield) para no dar tirones en el móvil
function* piensaPoco(j, c, nivel) {
  const N = NIVELES[nivel], L = []; const ve = (k) => j.puede(k) > 0
  for (const k of [...Object.keys(CUENTA), 'especial']) {
    if (!ve(k)) continue; const A = armaDe(k, c.k); if (A.modo !== 'tira') continue
    const n = A.bala.fija ? 50 : N.mira
    for (let i = 0; i < n; i++) { const ang = A.bala.fija ? -PI * (i / (n - 1)) * 1.14 + PI * 0.07 : -PI * (0.04 + random() * 0.92), pot = 0.35 + random() * 0.65, p = sigue(j, c, A.bala, ang, pot); if (p) L.push({ k, ang, pot, s: puntua(j, c, k, A.bala, p) }); if (i % 4 === 3) yield }
  }
  // un repaso fino alrededor de lo mejor
  L.sort((a, b) => b.s - a.s)
  for (const q of L.slice(0, 4)) { const B = armaDe(q.k, c.k).bala; for (let i = 0; i < 14; i++) { const ang = q.ang + gauss() * 0.06, pot = min(1, max(0.2, q.pot + gauss() * 0.05)), p = sigue(j, c, B, ang, pot); if (p) L.push({ k: q.k, ang, pot, s: puntua(j, c, q.k, B, p) }); if (i % 4 === 3) yield } }
  const suyos = j.vivos(1 - c.eq)
  if (ve('colleja')) for (const d of [-1, 1]) if (suyos.some((o) => (o.x - c.x) * d > 0 && (o.x - c.x) * d < 46 && abs(o.y - c.y) < 40)) L.push({ k: 'colleja', mira: d, s: 42 })
  if (ve('pavo') && nivel !== 'facil') for (const d of [-1, 1]) { const o = suyos.find((q) => (q.x - c.x) * d > 90 && (q.x - c.x) * d < 520 && abs(q.y - c.y) < 110); if (o) L.push({ k: 'pavo', mira: d, s: 34 }) }
  for (const k of ['trineo', 'gordo']) if (ve(k)) for (const o of suyos) { let y = 0; while (y < 999 && !j.s(o.x, y)) y++; if (y < o.y - 60) continue; const s = suyos.filter((q) => abs(q.x - o.x) < 130).length * 40 - j.vivos(c.eq).filter((q) => abs(q.x - o.x) < 190).length * 50; L.push({ k, x: o.x, y: o.y, s }) }
  if (ve('especial')) {
    if (c.k === 'cristina') for (const o of suyos) L.push({ k: 'especial', x: o.x, y: o.y, s: suyos.filter((q) => abs(q.x - o.x) < 120).length * 34 - j.vivos(c.eq).filter((q) => abs(q.x - o.x) < 150).length * 50 })
    if (c.k === 'paula') { const n = suyos.filter((o) => hypot(o.x - c.x, o.y - c.y) < 235).length; if (n) L.push({ k: 'especial', s: n * 36 }) }
    if (c.k === 'miguel') { const f = j.eq[c.eq].foto, n = (f || []).reduce((a, q) => a + (q.vivo ? max(0, q.vida - (q.c.vivo ? q.c.vida : 0)) + (q.c.vivo ? 0 : 40) : 0), 0); if (n > 45) L.push({ k: 'especial', s: n }) }
    if (c.k === 'esther' && suyos.some((o) => hypot(o.x - c.x, o.y - c.y) < 75)) { const p = j.mapa.pies.filter((q) => j.s(q[0], q[1] + 1) && hypot(q[0] - c.x, q[1] - c.y) > 300 && j.cabe(q[0], q[1] - 2)); if (p.length) { const q = p[Math.floor(random() * p.length)]; L.push({ k: 'especial', x: q[0], y: q[1] - 2, s: 52 }) } }
  }
  L.sort((a, b) => b.s - a.s)
  if (nivel === 'facil' && L.length > 3 && random() < 0.45) return L.slice(1, 9)[Math.floor(random() * min(8, L.length - 1))]
  return L[0] || { k: 'polvoron', ang: -PI / 2 + (random() - 0.5), pot: 0.8, s: -9 }
}

export function piensa(j, c, nivel) { const g = piensaPoco(j, c, nivel); for (;;) { const r = g.next(); if (r.done) return r.value } }
const ahora = () => performance.now()

// Lo que va haciendo en su turno. Da { ang, pot } mientras apunta, para que se vea
export class Robot {
  constructor(j, nivel) { this.j = j; this.nivel = nivel; this.turno = -1 }
  tick(dt) {
    const j = this.j, c = j.activo; if (j.fase !== 'juega' || !c) return null
    if (this.turno !== j.n) { this.turno = j.n; this.t = 0; this.g = null; this.plan = null; this.paseos = 0; this.anda = 0; this.espera = 0.5 + random() * 0.5 }
    this.t += dt; if (!c.suelo) return null
    if (this.anda > 0) { this.anda -= dt; const d = this.dir; let hay = false; for (let y = c.y - 20; y < min(j.agua - 24, c.y + 130) && !hay; y += 3) if (j.s(c.x + d * 20, y)) hay = true; if (!hay || j.minas.some((q) => abs(q.x - c.x - d * 30) < 44 && abs(q.y - c.y) < 60)) { this.anda = 0; j.mando = 0; return null } j.mando = d; if (abs(c.x - (this.xx ?? -99)) < 0.3) { if ((this.atasco = (this.atasco || 0) + dt) > 0.15) { j.salta(); this.atasco = 0 } } else this.atasco = 0; this.xx = c.x; if (this.anda <= 0) { j.mando = 0; this.espera = 0.3 } return null }
    if ((this.espera -= dt) > 0) return null
    if (!this.plan) {
      this.g ||= piensaPoco(j, c, this.nivel); const t0 = ahora(); let r; do r = this.g.next(); while (!r.done && (this.deUnTiron || ahora() - t0 < 4)); if (!r.done) return null; this.g = null
      const p = r.value, caja = j.cajas.find((q) => abs(q.x - c.x) < 170 && abs(q.y - c.y) < 60)
      if (this.paseos < 2 && j.queda > 12 && (p.s < 16 || (caja && !this.paseos))) { this.paseos++; const o = j.vivos(1 - c.eq).sort((a, b) => abs(a.x - c.x) - abs(b.x - c.x))[0]; this.dir = caja ? sign(caja.x - c.x) || 1 : p.s < 16 && random() < 0.7 ? sign(o.x - c.x) || 1 : -(sign(o.x - c.x) || 1); this.anda = caja ? abs(caja.x - c.x) / 90 : 0.8 + random() * 1.3; return null }
      const N = NIVELES[this.nivel]; if (p.ang != null) { p.ang += gauss() * N.ang; p.pot = min(1, max(0.15, p.pot + gauss() * N.pot)) }
      this.plan = p; this.apunta = 0; j.elige(p.k); if (p.mira) c.mira = p.mira; else if (p.ang != null && abs(cos(p.ang)) > 0.05) c.mira = cos(p.ang) < 0 ? -1 : 1
    }
    const p = this.plan; this.apunta += dt; const q = min(1, this.apunta / 0.9)
    if (this.apunta > 1.15) { this.plan = null; this.espera = 1; if (!j.dispara(p)) { j.elige('polvoron'); j.dispara({ ang: -PI / 2 + c.mira * 0.7, pot: 0.8 }) } return null }
    return p.ang != null ? { ang: p.ang + (1 - q) * 0.9 * -c.mira, pot: p.pot * q } : p.x != null ? { x: p.x, y: p.y } : null
  }
}
export { ARMAS, GENTE }
