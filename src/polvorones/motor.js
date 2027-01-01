// Las reglas de Pólvora y polvorones, sin dibujar nada. Va a pasos fijos de 1/60: con la misma semilla y las mismas órdenes sale la misma partida.
// Lo que pasa se va dejando en `ev` y quien pinta (pinta.js) y quien suena (son.js) lo recogen de ahí.
import { ARMAS, EN_CAJAS, GENTE, H, MAPAS, ORDEN, REGLAS, W, armaDe } from './datos'
import { azar, caja, creaMapa, lejos } from './mapas'

const { PI, sin, cos, hypot, max, min, abs, floor, round, sqrt, atan2, ceil } = Math
export const DT = 1 / 60, G = 900
const R = 14, CAB = 38, RC = 11 // el cuerpo: un círculo en los pies y otro en la cabeza
const PUNTOS = [...Array(14)].map((_, i) => [cos((i / 14) * 2 * PI), sin((i / 14) * 2 * PI)])

export class Partida {
  // equipos: [{ gente: ['miguel', …], robot: null | 'facil' | 'normal' | 'dificil' }, …]
  constructor({ mapa = 'pinos', semilla = 1, equipos, empieza }) {
    this.rnd = azar(semilla); this.mapa = creaMapa(mapa, this.rnd); this.m = this.mapa.m; this.k = mapa; this.agua = this.mapa.agua
    this.ev = []; this.balas = []; this.cajas = []; this.minas = []; this.tareas = []; this.t = 0; this.ronda = 0; this.n = 0; this.ids = 1
    this.eq = equipos.map((e, i) => ({ i, robot: e.robot || null, gente: [], sig: 0, muni: Object.fromEntries(ORDEN.map((k) => [k, ARMAS[k].n0])), foto: null, dano: 0, bajas: 0 }))
    const sitios = this.reparte(equipos.reduce((a, e) => a + e.gente.length, 0)); this.gente = []
    // se reparten alternando equipos, para que nadie empiece arrinconado
    const colas = equipos.map((e) => [...e.gente]); let q = floor(this.rnd() * equipos.length)
    for (const [x, y] of sitios) { while (!colas[q].length) q = (q + 1) % colas.length; const k = colas[q].shift(), c = { id: this.ids++, k, eq: q, x, y, vx: 0, vy: 0, suelo: true, mira: x < W / 2 ? 1 : -1, vida: REGLAS.vida, vivo: true, duerme: 0, peste: 0, esp: 1, aire: 0, hecho: 0, kos: 0, pasos: 0 }; this.gente.push(c); q = (q + 1) % colas.length }
    for (const e of this.eq) e.gente = equipos[e.i].gente.map((k) => this.gente.find((c) => c.eq === e.i && c.k === k))
    for (let i = 0; i < 4; i++) { const p = this.sitio(120); if (p) this.minas.push({ id: this.ids++, x: p[0], y: p[1], vx: 0, vy: 0, mecha: null, q: i }) }
    this.turno = (empieza ?? floor(this.rnd() * 2)) - 1; this.mando = 0; this.pasa()
  }
  reparte(n) {
    const p = this.mapa.pies, l = []; let d = 1500 / n
    for (let v = 0; l.length < n && v < 4000; v++) { if (v % 400 === 399) d *= 0.8; const q = p[floor(this.rnd() * p.length)]; if (l.every((o) => hypot(o[0] - q[0], (o[1] - q[1]) * 0.7) > d)) l.push(q) }
    while (l.length < n) l.push(p[floor(this.rnd() * p.length)])
    return l.sort((a, b) => a[0] - b[0])
  }
  sitio(d) { for (let i = 0; i < 60; i++) { const p = this.mapa.pies[floor(this.rnd() * this.mapa.pies.length)]; if (this.s(p[0], p[1] + 1) && p[1] < this.agua - 20 && lejos(this.gente.filter((c) => c.vivo), p[0], p[1], d) && lejos(this.minas, p[0], p[1], 90)) return p } return null }
  di(t, x) { this.ev.push({ t, ...x }) }
  s(x, y) { x = round(x); y = round(y); return x >= 0 && x < W && y >= 0 && y < H && this.m[y * W + x] === 1 }
  get yo() { return this.activo }
  vivos(eq) { return this.gente.filter((c) => c.vivo && (eq == null || c.eq === eq)) }

  // ---------- turnos ----------
  pasa() {
    const quedan = this.eq.filter((e) => this.vivos(e.i).length)
    if (quedan.length < 2) { this.fase = 'fin'; this.gana = quedan[0]?.i ?? null; this.activo = null; return this.di('fin', { gana: this.gana }) }
    this.turno = (this.turno + 1) % this.eq.length; if (this.n++ % this.eq.length === 0) this.ronda++
    const e = this.eq[this.turno], l = e.gente; let c = null
    for (let i = 0; i < l.length; i++) { const q = l[(e.sig + i) % l.length]; if (!q.vivo) continue; if (q.duerme) { q.duerme = 0; this.di('despierta', { c: q }); continue } c = q; e.sig = (e.sig + i + 1) % l.length; break }
    this.viento = round((this.rnd() * 2 - 1) * 10) / 10; this.activo = c; this.arma = 'polvoron'; this.usado = false; this.mando = 0; this.queda = REGLAS.turno
    if (!c) { this.di('fritos', { eq: e.i }); this.fase = 'vuela'; this.calma = -1; return }
    this.fase = 'inicio'; this.reloj = 1.5; this.di('turno', { c })
  }
  puede(k) { const e = this.eq[this.turno], c = this.activo; if (!c) return 0; if (k === 'especial') return c.k === 'miguel' && !e.foto ? 0 : c.esp; return e.muni[k] }
  elige(k) { if (this.fase !== 'juega' && this.fase !== 'inicio') return false; if (!this.puede(k)) return false; this.arma = k; return true }
  gasta(k) { const c = this.activo; if (k === 'especial') c.esp--; else this.eq[c.eq].muni[k]-- }
  salta() { const c = this.activo; if (this.fase !== 'juega' || !c.suelo) return; c.suelo = false; c.vy = -350; c.vx = c.mira * 150; c.salto = 1; this.di('salta', { c }) }

  // a: { ang, pot } para lo que se tira (ángulo en radianes, fuerza de 0 a 1), { x, y } para lo que se toca y nada para los botones
  dispara(a = {}) {
    const c = this.activo, k = this.arma
    if (this.fase === 'vuela') { const p = this.balas.find((b) => b.tipo === 'pavo'); if (p) p.mecha = 0; return !!p }
    if (this.fase !== 'juega' || !this.puede(k) || !c.suelo) return false
    const A = armaDe(k, c.k), tipo = k === 'especial' ? c.k : k
    if (A.modo === 'punto') {
      if (a.x == null || a.x < 0 || a.x > W) return false
      if (A.alcance && hypot(a.x - c.x, a.y - c.y) > A.alcance) { this.di('no', { txt: 'Más cerca de ti' }); return false }
      if (tipo === 'tableta' && !this.cabeTabla(a.x, a.y)) { this.di('no', { txt: 'Ahí no cabe' }); return false }
      if (tipo === 'esther' && !this.cabe(a.x, a.y)) { this.di('no', { txt: 'Ahí no se puede aterrizar' }); return false }
    }
    if (A.modo === 'tira') { if (!(a.pot > 0.04)) return false; if (abs(cos(a.ang)) > 0.05) c.mira = cos(a.ang) < 0 ? -1 : 1 }
    this.gasta(k); this.di('tira', { c, k: tipo, arma: A })
    if (tipo === 'cava') { const v = A.bala.vel * (0.25 + 0.75 * a.pot); c.vx = cos(a.ang) * v; c.vy = sin(a.ang) * v; c.suelo = false; c.y -= 3; c.cava = 1; if (!this.puede(k)) this.arma = 'polvoron'; return true }
    if (tipo === 'tableta') { caja(this.m, a.x, a.y, 130, 18, 1); this.di('tabla', { x: a.x, y: a.y, w: 130, h: 18 }); if (!this.puede(k)) this.arma = 'polvoron'; return true }
    this.fase = 'vuela'; this.calma = 0; this.mando = 0; this.usado = true
    ;(ACCION[tipo] || lanza)(this, c, A, a); return true
  }
  cabeTabla(x, y) { return y > 40 && y < this.agua && this.gente.every((c) => !c.vivo || abs(c.x - x) > 65 + R || y - 9 > c.y || y + 9 < c.y - 54) }
  cabe(x, y) { if (x < 30 || x > W - 30 || y > this.agua - 10 || y < 20) return false; return !this.toca(x, y)[2] && lejos(this.gente.filter((c) => c.vivo && c !== this.activo), x, y, 32) }
  boca(c, ang) { return [c.x + cos(ang) * 24, c.y - 28 + sin(ang) * 24] }
  bala(c, B, ang, pot, x = {}) { const [bx, by] = this.boca(c, ang), v = B.vel * (B.fija ? 1 : pot); const b = { id: this.ids++, x: bx, y: by, vx: cos(ang) * v, vy: sin(ang) * v, rad: 7, edad: 0, de: c, ...B, ...x }; this.balas.push(b); return b }
  tarea(t, f) { this.tareas.push({ t: this.t + t, f }) }

  // ---------- golpes ----------
  bum(x, y, { r, dano = 0, kick = 0, cava = true, de, sube = 0.45 }, o = {}) {
    if (cava) this.hoyo(x, y, r)
    this.di('bum', { x, y, r, cava, ...o.ev }); const RR = r * 1.25 + 8
    for (const c of this.gente) { if (!c.vivo) continue; const dx = c.x - x, dy = c.y - 22 - y, d = max(0, hypot(dx, dy) - 15); if (d > RR) continue; const f = 1 - d / RR, q = hypot(dx, dy) || 1; this.pupa(c, max(1, round(dano * min(1, f * 1.35))), de); this.empuja(c, (dx / q) * kick * (0.35 + 0.65 * f), ((dy / q) - sube) * kick * (0.35 + 0.65 * f)) }
    for (const q of this.minas) if (q.mecha == null && hypot(q.x - x, q.y - y) < RR) q.mecha = 0.25 + this.rnd() * 0.3
    for (const q of [...this.cajas]) if (hypot(q.x - x, q.y - 12 - y) < RR) { this.cajas.splice(this.cajas.indexOf(q), 1); this.tarea(0.12, () => this.bum(q.x, q.y - 12, { r: 44, dano: 20, kick: 320, de })) }
  }
  hoyo(x, y, r) { x = round(x); y = round(y); for (let yy = max(0, y - r); yy <= min(H - 1, y + r); yy++) { const w = floor(sqrt(r * r - (yy - y) ** 2)); this.m.fill(0, yy * W + max(0, x - w), yy * W + min(W - 1, x + w) + 1) } this.di('hoyo', { x, y, r }) }
  empuja(c, vx, vy) { const k = REGLAS.empuje; c.vx += vx * k; c.vy = c.suelo ? min(vy * k, -60) : c.vy + vy * k; c.suelo = false; c.aire = 0; c.salto = 0; c.cava = 0; c.y -= 2 }
  pupa(c, n, de) {
    if (!c.vivo || c.vida <= 0) return; n = min(n, c.vida); c.vida -= n; this.di('pupa', { c, n }); if (c.duerme && n > 0) { c.duerme = 0 }
    if (de && de.eq !== c.eq) { de.hecho += n; this.eq[de.eq].dano += n; if (c.vida <= 0) { de.kos++; this.eq[de.eq].bajas++ } }
    if (c === this.activo && this.fase === 'juega') { this.fase = 'vuela'; this.calma = 0; this.mando = 0; this.di('corta', { c }) }
  }
  cura(c, n) { if (!c.vivo || c.vida <= 0) return; n = min(n, 150 - c.vida); if (n <= 0) return; c.vida += n; c.peste = 0; this.di('cura', { c, n }) }

  // ---------- cuerpos ----------
  toca(x, y) { let sx = 0, sy = 0, n = 0; for (const [a, b] of PUNTOS) { if (this.s(x + a * R, y - R + b * R)) { sx += a; sy += b; n++ } if (this.s(x + a * RC, y - CAB + b * RC)) { sx += a; sy += b * 0.8; n++ } } return [sx, sy, n] }
  piso(x, y) { return this.s(x, y) || this.s(x - 4, y) || this.s(x + 4, y) }
  anda(c, dir) {
    c.mira = dir; c.pasos += 96 * DT; c.paso = (c.paso || 0) + 96 * DT
    while (c.paso >= 1) {
      c.paso--; const nx = c.x + dir; let y = c.y, k = 0; while (k < 5 && this.s(nx, y)) { y--; k++ } if (this.s(nx, y)) return
      for (let q = 26; q < 50; q += 4) if (this.s(nx + dir * 6, y - q)) return
      let b = 0; while (b < 7 && !this.piso(nx, y + 1)) { y++; b++ } c.x = nx
      if (!this.piso(nx, y + 1)) { c.y = y - b; c.suelo = false; c.vx = dir * 90; c.vy = 0; c.salto = 1; return } c.y = y
    }
  }
  cuerpo(c) {
    if (c.y > this.agua + 26 || c.x < -60 || c.x > W + 60) { c.vivo = false; c.ahogado = 1; const n = c.vida; c.vida = 0; this.di('agua', { c, n, x: c.x }); const de = this.activo; if (de && de.eq !== c.eq && n > 0) { de.kos++; de.hecho += n; this.eq[de.eq].bajas++; this.eq[de.eq].dano += n } if (c === this.activo && this.fase === 'juega') { this.fase = 'vuela'; this.calma = 0 } return }
    if (c.suelo) { if (!this.piso(c.x, c.y + 1) && !this.piso(c.x, c.y + 2)) { c.suelo = false; c.vx = 0; c.vy = 0; c.salto = 0 } return }
    c.aire += DT; c.vy += G * DT; if (c.cava) c.vx += this.viento * 0
    const v = hypot(c.vx, c.vy), n = ceil((v * DT) / 3) || 1
    for (let i = 0; i < n; i++) {
      const nx = c.x + (c.vx * DT) / n, ny = c.y + (c.vy * DT) / n, [sx, sy, q] = this.toca(nx, ny)
      if (!q) { c.x = nx; c.y = ny; continue }
      const l = hypot(sx, sy) || 1, ax = -sx / l, ay = -sy / l, vn = c.vx * ax + c.vy * ay
      if (vn < 0) {
        const golpe = -vn; c.vx -= 1.32 * vn * ax; c.vy -= 1.32 * vn * ay; const f = c.cava || c.salto ? 0.55 : 0.84; c.vx *= f; c.vy *= ay < -0.3 ? 0.9 : 1
        if (golpe > 560 && !c.cava) { const d = min(25, round((golpe - 560) * 0.055)); if (d > 1) this.pupa(c, d, this.activo) }
        if (golpe > 130) this.di('golpe', { c, v: golpe })
        if (ay < -0.35 && hypot(c.vx, c.vy) < (c.cava || c.salto ? 170 : 75)) { let y = floor(ny); let k = 0; while (this.s(c.x, y) && k++ < 12) y--; while (!this.piso(c.x, y + 1) && k++ < 30) y++; if (this.piso(c.x, y + 1)) { c.y = y; c.x = round(c.x); c.vx = c.vy = 0; c.suelo = true; c.salto = c.cava = 0; c.aire = 0; this.di('pisa', { c }); return } }
      }
      // si se ha quedado dentro del suelo, se le saca poco a poco
      if (this.toca(c.x, c.y)[2]) { c.x += ax * 1.5; c.y += ay * 1.5 - 0.5 } break
    }
    if (c.aire > 7) { let y = floor(c.y); while (this.s(c.x, y) && y > 20) y--; while (!this.s(c.x, y + 1) && y < H) y++; c.y = y; c.x = round(c.x); c.vx = c.vy = 0; c.suelo = y < H - 2; c.aire = 0 }
  }
  // ---------- lo que vuela ----------
  // Un paso de una bala, sin efectos: también lo usa el robot para apuntar. Da null o lo que se ha encontrado
  avanza(b) {
    b.edad += DT; b.vy += G * b.g * DT; b.vx += this.viento * 190 * b.viento * DT; if (b.roce) b.vx *= b.roce
    const n = ceil((hypot(b.vx, b.vy) * DT) / 4) || 1
    for (let i = 0; i < n; i++) {
      const nx = b.x + (b.vx * DT) / n, ny = b.y + (b.vy * DT) / n
      if (ny > this.agua + 8) { b.x = nx; b.y = ny; return { t: 'agua' } } if (nx < -500 || nx > W + 500 || ny > H + 60) return { t: 'fuera' }
      let sx = 0, sy = 0, q = 0; for (let k = 0; k < 14; k += 2) { const [a, e] = PUNTOS[k]; if (this.s(nx + a * b.rad, ny + e * b.rad)) { sx += a; sy += e; q++ } } if (this.s(nx, ny)) q++
      if (q) {
        if (!b.bote) { b.x = nx; b.y = ny; return { t: 'tierra' } }
        const l = hypot(sx, sy); if (l < 0.2) { b.y -= 2; b.vx *= -0.3; b.vy *= -0.3; break }
        const ax = -sx / l, ay = -sy / l, vn = b.vx * ax + b.vy * ay; if (vn < 0) { b.vx -= (1 + b.bote) * vn * ax; b.vy -= (1 + b.bote) * vn * ay; if (!b.roce) { b.vx *= 0.86; b.vy *= 0.94 } b.bota = -vn } else { b.x += ax; b.y += ay } break
      }
      b.x = nx; b.y = ny
      if (!b.bote || b.tipo === 'roscon') for (const c of this.gente) { if (!c.vivo || (c === b.de && b.edad < 0.3) || b.ya?.includes(c.id)) continue; if (hypot(c.x - nx, c.y - 22 - ny) < 17 + b.rad || hypot(c.x - nx, c.y - 40 - ny) < 11 + b.rad) return { t: 'gente', c } }
    }
    return null
  }
  vuela(b) {
    if (b.tipo === 'pavo') return this.pavo(b)
    const v0 = b.vx, e = this.avanza(b); if (b.bota > 60) this.di('bota', { b, v: b.bota }); b.bota = 0
    if (b.tipo === 'baguette') return this.baguette(b, e, v0)
    if (e?.t === 'fuera') return this.quita(b)
    if (e?.t === 'agua') { this.di('chof', { x: b.x, y: this.agua, b }); return this.quita(b) }
    if (b.tipo === 'agua' || b.tipo === 'gamba') { if (b.edad > (b.tipo === 'gamba' ? 0.62 : 1.5)) return this.quita(b) }
    if (e) { if (b.tipo === 'roscon' && e.t === 'gente' && hypot(b.vx, b.vy) < 120) return b.mecha = min(b.mecha, b.edad + 0.3); this.quita(b); return (CHOCA[b.tipo] || ((j) => j.bum(b.x, b.y, b)))(this, b, e) }
    if (b.mecha != null && b.edad >= b.mecha) { this.quita(b); (CHOCA[b.tipo] || ((j) => j.bum(b.x, b.y, b)))(this, b, { t: 'mecha' }) }
  }
  quita(b) { const i = this.balas.indexOf(b); if (i >= 0) this.balas.splice(i, 1) }
  pavo(b) {
    b.edad += DT; const revienta = () => { this.quita(b); this.bum(b.x, b.y, b, { ev: { plumas: 1 } }) }
    if (b.edad >= b.mecha) return revienta(); if (b.y > this.agua) { this.di('chof', { x: b.x, y: this.agua, b }); return this.quita(b) } if (b.x < 0 || b.x > W) return this.quita(b)
    if (b.suelo) {
      for (let i = 0; i < 3; i++) { const nx = b.x + b.dir; let y = b.y + b.rad, k = 0; while (this.s(nx, y) && k++ < 9) y--; if (k >= 9 || this.s(nx, y - 26)) { if (b.edad - (b.ult || 0) > 0.25) { b.suelo = false; b.vy = -400; b.vx = b.dir * 130; b.ult = b.edad; this.di('glu', { b }) } else { b.dir *= -1; b.ult = 0 } break } let d = 0; while (!this.s(nx, y + 1) && d++ < 9) y++; b.x = nx; b.y = y - b.rad; if (d >= 9) { b.suelo = false; b.vx = b.dir * 170; b.vy = -120; break } }
    } else { b.vy += G * DT; const n = 4; for (let i = 0; i < n; i++) { const nx = b.x + (b.vx * DT) / n, ny = b.y + (b.vy * DT) / n; if (this.s(nx, ny + b.rad)) { b.suelo = true; b.y = ny; while (this.s(b.x, b.y + b.rad)) b.y--; break } if (this.s(nx + b.dir * b.rad, ny)) { b.vx = 0; b.y = b.vy < 0 && this.s(b.x, ny - b.rad) ? b.y : ny; if (b.vy < 0 && this.s(b.x, ny - b.rad)) b.vy = 0 } else { b.x = nx; b.y = ny; if (!b.vx) b.vx = b.dir * 130 } } }
    if (b.edad > 0.4) for (const c of this.gente) if (c.vivo && c !== b.de && hypot(c.x - b.x, c.y - 18 - b.y) < 26) return revienta()
  }
  baguette(b, e, v0) {
    if (e?.t === 'gente') { b.ya.push(e.c.id); this.pupa(e.c, b.dano, b.de); this.empuja(e.c, Math.sign(v0) * b.kick, -b.kick * 0.7); this.di('zas', { x: b.x, y: b.y }) }
    if (!b.vuelve && (b.edad > 0.95 || (e && e.t !== 'gente'))) { b.vuelve = 1; b.ya = [b.de.id]; b.rad = 6; this.di('vuelve', { b }) }
    if (b.vuelve) { const [x, y] = [b.de.x - b.x, b.de.y - 30 - b.y], d = hypot(x, y); if (d < 24 || b.edad > 4) return this.quita(b); b.vx = (x / d) * 820; b.vy = (y / d) * 820; if (e && e.t !== 'gente') { b.x += b.vx * DT; b.y += b.vy * DT } }
  }
  // ---------- el reloj ----------
  tick() {
    this.t += DT
    if (this.tareas.length) { const ya = this.tareas.filter((q) => q.t <= this.t); if (ya.length) { this.tareas = this.tareas.filter((q) => q.t > this.t); ya.forEach((q) => q.f()) } }
    if (this.fase === 'inicio') { this.reloj -= DT; if (this.reloj <= 0) this.fase = 'juega' } else if (this.fase === 'juega') {
      const c = this.activo; this.queda -= DT; if (this.mando && c.suelo) this.anda(c, this.mando)
      if (this.queda <= 0) { this.fase = 'vuela'; this.calma = 0; this.mando = 0; this.di('tiempo', { c }) }
    }
    for (const b of [...this.balas]) this.vuela(b)
    for (const c of this.gente) if (c.vivo) this.cuerpo(c)
    this.sueltos()
    if (this.fase === 'vuela') { const quieto = !this.balas.length && !this.tareas.length && this.gente.every((c) => !c.vivo || c.suelo) && this.minas.every((q) => q.mecha == null) && this.cajas.every((q) => q.suelo); this.calma = quieto ? this.calma + DT : 0; if (this.calma > 0.7) this.recoge() }
  }
  sueltos() {
    for (const q of [...this.minas, ...this.cajas]) { if (!this.s(q.x, q.y + 1)) { q.suelo = false; q.vy = q.para ? 85 : min(700, (q.vy || 0) + G * DT); for (let i = 0; i < ceil(q.vy * DT) && !this.s(q.x, q.y + 1); i++) q.y++ } else if (!q.suelo) { q.suelo = true; q.vy = 0; q.para = 0; if (q.tipo) this.di('posa', { q }) } }
    this.minas = this.minas.filter((q) => { if (q.y > this.agua) { this.di('chof', { x: q.x, y: this.agua, b: q }); return false } return true }); this.cajas = this.cajas.filter((q) => { if (q.y > this.agua + 10) { this.di('chof', { x: q.x, y: this.agua, b: q }); return false } return true })
    for (const q of [...this.minas]) { if (q.mecha == null) { if (this.fase !== 'inicio' && this.gente.some((c) => c.vivo && hypot(c.x - q.x, c.y - q.y) < 40 && (c === this.activo ? !this.usado || !c.suelo : !c.suelo))) { q.mecha = 0.9; this.di('mina', { q }) } } else if ((q.mecha -= DT) <= 0) { this.minas.splice(this.minas.indexOf(q), 1); this.bum(q.x, q.y - 6, { r: 48, dano: 28, kick: 420, de: this.activo }) } }
    for (const q of [...this.cajas]) { const c = this.gente.find((p) => p.vivo && p.vida > 0 && abs(p.x - q.x) < 27 && abs(p.y - q.y) < 40); if (c) { this.cajas.splice(this.cajas.indexOf(q), 1); if (q.tipo === 'caldo') this.cura(c, 35); else this.eq[c.eq].muni[q.arma]++; this.di('coge', { c, q }) } }
  }
  // Cuando todo se ha parado: bajas de una en una, pañales, cajas, marea y al siguiente
  recoge() {
    this.calma = 0
    const ko = this.gente.find((c) => c.vivo && c.vida <= 0); if (ko) { ko.vivo = false; this.di('baja', { c: ko }); this.tarea(1.5, () => {}); return }
    if (this.turnoCerrado !== this.n) {
      this.turnoCerrado = this.n; let algo = false
      for (const c of this.gente) if (c.vivo && c.peste) { c.peste--; const n = min(8, c.vida - 1); if (n > 0) { c.vida -= n; this.di('pupa', { c, n, peste: 1 }); algo = true } }
      if (algo) return this.tarea(0.5, () => {})
    }
    if (this.extra !== this.n && this.vivos(0).length && this.vivos(1).length) {
      this.extra = this.n; if (this.activo || this.turno >= 0) { const e = this.eq[this.turno]; e.foto = e.gente.map((c) => ({ c, vida: c.vida, vivo: c.vivo, x: c.x })) }
      if (this.ronda >= REGLAS.marea && this.turno === this.eq.length - 1) { this.agua -= REGLAS.sube; this.di('marea', { txt: MAPAS[this.k].sube }); return this.tarea(1.4, () => {}) }
      if (this.rnd() < REGLAS.caja && this.cajas.length < 4) { const p = this.sitio(60); if (p) { const q = { id: this.ids++, x: p[0], y: max(40, p[1] - 420), vy: 0, para: 1, suelo: false, tipo: this.rnd() < 0.38 ? 'caldo' : 'arma', arma: EN_CAJAS[floor(this.rnd() * EN_CAJAS.length)] }; while (this.s(q.x, q.y)) q.y += 4; this.cajas.push(q); this.di('caja', { q }); return } }
    }
    this.pasa()
  }
}

// ---------- cómo sale cada arma ----------
function lanza(j, c, A, a) { j.bala(c, A.bala, a.ang, a.pot) }
const desdeElCielo = (j, c, A, a, n, paso, sep, quien) => {
  const dir = c.mira; j.di('pasa', { quien, x: a.x, dir, y: 70 })
  for (let i = 0; i < n; i++) { const x = a.x + dir * (i - (n - 1) / 2) * sep; j.tarea(1.1 + (x - a.x) * dir / 520 + paso * 0, () => j.balas.push({ id: j.ids++, x: x - dir * 30, y: 92, vx: dir * 60, vy: 40, rad: 9, edad: 1, de: c, ...A.bala, q: i })) }
}
const ACCION = {
  colleja(j, c) { j.tarea(0.18, () => { let dio = 0; for (const o of j.gente) if (o.vivo && o !== c && (o.x - c.x) * c.mira > -8 && (o.x - c.x) * c.mira < 52 && abs(o.y - c.y) < 46) { dio = 1; j.pupa(o, 24, c); j.empuja(o, c.mira * 560, -360); j.di('zas', { x: o.x, y: o.y - 40, grande: 1 }) } if (!dio) j.di('aire', { c }) }) },
  pavo(j, c, A) { const b = { id: j.ids++, x: c.x + c.mira * 20, y: c.y - 16, vx: c.mira * 200, vy: -220, edad: 0, de: c, dir: c.mira, suelo: false, ...A.bala }; if (j.s(b.x, b.y)) b.x = c.x; j.balas.push(b); j.di('glu', { b }) },
  trineo(j, c, A, a) { desdeElCielo(j, c, A, a, 5, 0, 62, 'trineo') },
  cristina(j, c, A, a) { desdeElCielo(j, c, A, a, 3, 0, 72, 'cigüeña') },
  gordo(j, c, A, a) { j.di('gordo', { x: a.x }); j.tarea(0.7, () => j.balas.push({ id: j.ids++, x: a.x, y: -60, vx: 0, vy: 300, edad: 1, de: c, ...A.bala, veces: 3 })) },
  miguel(j, c) { const e = j.eq[c.eq]; j.di('deshace', { c }); j.tarea(0.7, () => { for (const f of e.foto) { const q = f.c; if (f.vivo && f.vida > 0 && !q.vivo) { const p = j.sitio(70) || [c.x, c.y]; Object.assign(q, { vivo: true, ahogado: 0, x: p[0], y: p[1], vx: 0, vy: 0, suelo: true, peste: 0, duerme: 0, vida: f.vida }); j.di('revive', { c: q }) } else if (q.vivo && f.vida > q.vida) { const n = f.vida - q.vida; q.vida = f.vida; j.di('cura', { c: q, n }) } } }); j.tarea(1.3, () => {}) },
  paula(j, c, A) { j.di('grito', { c, r: A.alcance }); j.tarea(0.25, () => { for (const o of j.vivos()) { if (o.eq === c.eq) continue; const d = hypot(o.x - c.x, o.y - c.y); if (d > A.alcance) continue; j.pupa(o, 20, c); j.empuja(o, (Math.sign(o.x - c.x) || 1) * (760 - d * 1.1), -330) } }) },
  antonio(j, c, A, a) { for (let i = 0; i < 46; i++) j.tarea(i * 0.032, () => { if (c.vivo) { j.bala(c, A.bala, a.ang + (j.rnd() - 0.5) * 0.06, 1); if (i % 5 === 0) j.di('chorro', { c }) } }) },
  mario(j, c, A, a) { for (let i = 0; i < 3; i++) j.tarea(i * 0.42, () => { if (c.vivo) { j.bala(c, A.bala, a.ang + (i ? (j.rnd() - 0.5) * 0.09 : 0), a.pot * (i ? 0.96 + j.rnd() * 0.08 : 1)); j.di('obus', { c }) } }) },
  carmen(j, c, A, a) { for (let i = 0; i < 8; i++) j.bala(c, A.bala, a.ang + (i - 3.5) * 0.055, 1, { vel: 0, q: i }) },
  camille(j, c, A, a) { j.bala(c, A.bala, a.ang, 1, { ya: [c.id] }) },
  esther(j, c, A, a) { const { x, y } = c; j.di('sale', { c, x, y }); c.x = round(a.x); c.y = a.y; c.vx = c.vy = 0; c.suelo = false; c.salto = 1; c.cava = 1; j.di('llega', { c }); j.balas.push({ id: j.ids++, tipo: 'maleta', x, y: y - 14, vx: 0, vy: 0, g: 1, viento: 0, rad: 12, bote: 0.1, edad: 0, mecha: 1.5, r: 72, dano: 52, kick: 520, de: c }) },
}
// ---------- qué hace cada bala al llegar ----------
const CHOCA = {
  racimo(j, b) { j.bum(b.x, b.y, b); for (let i = 0; i < 6; i++) { const a = -PI / 2 + (i - 2.5) * 0.33 + (j.rnd() - 0.5) * 0.1; j.balas.push({ id: j.ids++, tipo: 'peladilla', x: b.x, y: b.y - 14, vx: cos(a) * 330, vy: sin(a) * (360 + j.rnd() * 120), g: 1, viento: 0.3, rad: 5, edad: 1, bote: 0.45, mecha: 1.9 + i * 0.13, r: 34, dano: 20, kick: 260, de: b.de, q: i }) } },
  roscon(j, b) { if (j.rnd() < 0.125) return j.di('haba', { x: b.x, y: b.y, c: b.de }); j.bum(b.x, b.y, b, { ev: { azucar: 1 } }) },
  gordo(j, b) { j.bum(b.x, b.y, b, { ev: { oro: 1 } }); if (--b.veces > 0) j.balas.push({ ...b, id: j.ids++, y: b.y - 30, vx: (j.rnd() - 0.5) * 190, vy: -470, r: b.r * 0.86 }) },
  expulsa(j, b, e) { j.bum(b.x, b.y, { ...b, dano: 0, kick: 0, r: e.c ? 1 : b.r, cava: !e.c }); if (e.c) { j.pupa(e.c, b.dano, b.de); j.empuja(e.c, Math.sign(b.vx || 1) * 820, -620); j.di('expulsa', { c: e.c, de: b.de }) } },
  agua(j, b, e) { j.di('salpica', { x: b.x, y: b.y }); if (e.c) { const c = e.c; if (b.edad % 0.1 < 0.5 && j.rnd() < 0.42) j.pupa(c, 1, b.de); const v = hypot(b.vx, b.vy) || 1; if (c.suelo) j.empuja(c, (b.vx / v) * 70, -62); else { c.vx += (b.vx / v) * 26; c.vy += (b.vy / v) * 14 - 9 } } },
  jarabe(j, b) { j.bum(b.x, b.y, { r: b.r, dano: 0, kick: 0, cava: false }, { ev: { jarabe: 1 } }); for (const c of j.vivos()) { const d = hypot(c.x - b.x, c.y - 22 - b.y); if (d > b.r + 14) continue; if (c.eq === b.de.eq) j.cura(c, 40); else { j.pupa(c, 32, b.de); j.empuja(c, Math.sign(c.x - b.x) * 120, -160) } } },
  dardo(j, b, e) { j.di('clava', { x: b.x, y: b.y }); if (e.c) { j.pupa(e.c, 16, b.de); if (e.c.vida > 0) { e.c.duerme = 1; j.di('duerme', { c: e.c }) } } },
  panal(j, b) { j.bum(b.x, b.y, b, { ev: { peste: 1 } }); for (const c of j.vivos()) if (hypot(c.x - b.x, c.y - 22 - b.y) < b.r * 1.3 + 12) { c.peste = 3; j.di('peste', { c }) } },
  tomo(j, b) { const n = (b.n || 0) + 1, v = max(260, hypot(b.vx, b.vy) * 0.62), a = atan2(b.vy, b.vx); j.bum(b.x, b.y, b, { ev: { tomo: n } }); if (n < 3) j.tarea(0.16, () => j.balas.push({ ...b, id: j.ids++, n, vx: cos(a) * v, vy: sin(a) * v, edad: 1 })) },
  rayo(j, b, e) { const l = [[b.x, b.y]], ya = []; for (let i = 0; i < 3; i++) { const [x, y] = l[l.length - 1], o = j.vivos().filter((c) => c.eq !== b.de.eq && c.vida > 0 && !ya.includes(c)).map((c) => [hypot(c.x - x, c.y - 22 - y), c]).sort((p, q) => p[0] - q[0])[0]; if (!o || o[0] > b.r) break; ya.push(o[1]); l.push([o[1].x, o[1].y - 24]) } j.di('rayo', { l }); ya.forEach((c, i) => j.tarea(0.05 + i * 0.12, () => { j.pupa(c, b.dano, b.de); j.empuja(c, (j.rnd() - 0.5) * 200, -260) })); if (!ya.length) j.bum(b.x, b.y, { r: 20, dano: 0, kick: 0 }) },
  rebajas(j, b, e) { const o = e.c && e.c.eq !== b.de.eq ? e.c : j.vivos().filter((c) => c.eq !== b.de.eq && hypot(c.x - b.x, c.y - 22 - b.y) < b.r + 14).sort((p, q) => hypot(p.x - b.x, p.y - b.y) - hypot(q.x - b.x, q.y - b.y))[0]; j.bum(b.x, b.y, { r: 24, dano: 0, kick: 0, cava: !o }, { ev: { confeti: 1 } }); if (o) { j.pupa(o, max(15, ceil(o.vida / 2)), b.de); j.empuja(o, Math.sign(b.vx) * 160, -260); j.di('rebaja', { c: o }) } },
}
