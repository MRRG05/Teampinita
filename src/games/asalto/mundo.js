// El mundo del asalto: a partir de los planos (planos.js) saca las casillas, los choques, los caminos y las coberturas.
// Aquí no se pinta nada: el decorado está en decorado.js.
import { ZONAS, CASILLA, ANCHO } from './planos'

const ALTO = { '=': 9, '#': 2.3, o: 1.12, p: 0.95, e: 3.2, x: 9, '-': 0.72, C: 1.7, n: 1.12, N: 2.3, T: 3, t: 9, D: 9, S: 9, G: 0.8, R: 0, _: 1.02, H: 2.8, h: 2.1, a: 1.25 }
const VIDA = { '#': 16, o: 9, p: 1, n: 12, N: 40, C: 14 }
const MEDIO = { '=': 0.5, e: 0.46, x: 0.24, T: 0.2, t: 0.5, '-': 0.44, D: 0.5, S: 0.5, G: 0.3, _: 0.5, H: 0.5, h: 0.42, a: 0.46 } // media anchura de lo que ocupa, en casillas

export function creaMundo() {
  const F = [], zonas = []; let r0 = 0
  ZONAS.forEach((z, i) => { const m = [...z.mapa].reverse(); zonas.push({ ...z, i, r0, r1: r0 + m.length - 1, sitios: {} }); for (const f of m) F.push(f); r0 += m.length })
  const NF = F.length, N = ANCHO * NF, tipo = [], alto = new Float32Array(N), medio = new Float32Array(N), vida = new Float32Array(N)
  const id = (c, r) => r * ANCHO + c, X = (c) => (c - (ANCHO - 1) / 2) * CASILLA, Z = (r) => -r * CASILLA, C = (x) => Math.round(x / CASILLA + (ANCHO - 1) / 2), Rr = (z) => Math.round(-z / CASILLA)
  for (let r = 0; r < NF; r++) for (let c = 0; c < ANCHO; c++) { const k = F[r][c] || '=', i = id(c, r); tipo[i] = k; alto[i] = ALTO[k] || 0; medio[i] = (MEDIO[k] || 0.47) * CASILLA; vida[i] = VIDA[k] || 0 }
  for (const z of zonas) for (let r = z.r0; r <= z.r1; r++) for (let c = 0; c < ANCHO; c++) { const k = F[r][c]; if (!'=.eo#xnN-T'.includes(k)) (z.sitios[k] = z.sitios[k] || []).push([c, r]) }
  let aire = null // en la azotea: { r0, r1 }. Fuera de esas filas no hay ni paredes ni suelo, solo aire
  const dentro = (c, r) => c >= 0 && c < ANCHO && r >= 0 && r < NF, h = (c, r) => (aire && (r < aire.r0 || r > aire.r1 || c < 0 || c >= ANCHO) ? 0 : dentro(c, r) ? alto[id(c, r)] : 9)
  const sobre = (x, z) => !aire || (Math.abs(x) < (ANCHO * CASILLA) / 2 && z < Z(aire.r0 - 0.5) && z > Z(aire.r1 + 0.5)) // ¿hay suelo debajo?
  const zonaDe = (z) => { const r = Rr(z); for (const q of zonas) if (r <= q.r1) return q.i; return zonas.length - 1 }

  // ---------- andar: un círculo que resbala por las esquinas ----------
  function empuja(o, rad) { // saca el círculo de lo que esté pisando
    const c0 = C(o.x), f0 = Rr(o.z); let toca = 0
    for (let f = f0 - 1; f <= f0 + 1; f++) for (let c = c0 - 1; c <= c0 + 1; c++) {
      if (h(c, f) < 0.4) continue; const m = dentro(c, f) ? medio[id(c, f)] : CASILLA / 2, x = X(c), z = Z(f), px = Math.max(x - m, Math.min(x + m, o.x)), pz = Math.max(z - m, Math.min(z + m, o.z)); let dx = o.x - px, dz = o.z - pz; const d = Math.hypot(dx, dz)
      if (d >= rad) continue; toca = 1
      if (d > 1e-4) { o.x = px + (dx / d) * rad; o.z = pz + (dz / d) * rad } else { dx = o.x - x; dz = o.z - z; if (Math.abs(dx) > Math.abs(dz)) o.x = x + Math.sign(dx || 1) * (m + rad); else o.z = z + Math.sign(dz || 1) * (m + rad) } // estaba dentro del todo
    }
    return toca
  }
  function anda(o, dx, dz, rad) { const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.25)); let t = 0; for (let i = 0; i < n; i++) { o.x += dx / n; o.z += dz / n; t |= empuja(o, rad); if (t) t |= empuja(o, rad) } return t }
  const libre = (c, r) => h(c, r) < 0.4

  // ---------- rayos: hasta dónde llega un disparo o una mirada ----------
  // devuelve { d, c, r, n: [x, y, z] } o null; techo: altura del techo si la hay
  function rayo(ox, oy, oz, dx, dy, dz, max = 60, techo = 99) {
    let mejor = max, hit = null; if (dy < -1e-6) { const t = -oy / dy; if (t < mejor && sobre(ox + dx * t, oz + dz * t)) { mejor = t; hit = { d: t, n: [0, 1, 0], suelo: true } } } else if (dy > 1e-6) { const t = (techo - oy) / dy; if (t < mejor) { mejor = t; hit = { d: t, n: [0, -1, 0], techo: true } } }
    let c = C(ox), r = Rr(oz); const sc = dx > 0 ? 1 : -1, sr = dz > 0 ? -1 : 1, tdx = Math.abs(CASILLA / (dx || 1e-9)), tdr = Math.abs(CASILLA / (dz || 1e-9)); let tx = ((X(c) + (sc * CASILLA) / 2 - ox) / (dx || 1e-9)), tr = ((Z(r) - (sr * CASILLA) / 2 - oz) / (dz || 1e-9)); if (tx < 0) tx = 0; if (tr < 0) tr = 0
    for (let i = 0; i < 90; i++) {
      if (h(c, r) > 0.4 && !(dentro(c, r) && tipo[id(c, r)] === 't')) { const m = dentro(c, r) ? medio[id(c, r)] : CASILLA / 2, H = h(c, r); let a = -1e9, b = 1e9, ej = 0; const O = [ox - X(c), oy - H / 2, oz - Z(r)], D = [dx, dy, dz], L = [m, H / 2, m]; for (let j = 0; j < 3; j++) { if (Math.abs(D[j]) < 1e-9) { if (Math.abs(O[j]) > L[j]) { a = 1e9; break } continue } let u = (-L[j] - O[j]) / D[j], v = (L[j] - O[j]) / D[j]; if (u > v) [u, v] = [v, u]; if (u > a) { a = u; ej = j } if (v < b) b = v } if (a <= b && a > 0.001 && a < mejor) { const n = [0, 0, 0]; n[ej] = -Math.sign(D[ej]); return { d: a, c, r, n } } if (a <= b && a <= 0.001 && b > 0) return { d: 0.001, c, r, n: [0, 1, 0] } }
      if (Math.min(tx, tr) > mejor) break; if (tx < tr) { c += sc; tx += tdx } else { r += sr; tr += tdr }
    }
    return hit
  }
  function ve(ax, ay, az, bx, by, bz) { const dx = bx - ax, dy = by - ay, dz = bz - az, l = Math.hypot(dx, dy, dz) || 1, q = rayo(ax, ay, az, dx / l, dy / l, dz / l, l - 0.05); return !q || q.suelo || q.d >= l - 0.1 }
  function paso(ax, az, bx, bz, rad = 0.3) { // ¿se puede ir en línea recta?
    const l = Math.hypot(bx - ax, bz - az), n = Math.ceil(l / 0.35), px = (-(bz - az) / (l || 1)) * rad, pz = ((bx - ax) / (l || 1)) * rad; for (let i = 0; i <= n; i++) { const q = i / (n || 1), x = ax + (bx - ax) * q, z = az + (bz - az) * q; if (!libre(C(x + px), Rr(z + pz)) || !libre(C(x - px), Rr(z - pz))) return false } return true
  }

  // ---------- caminos ----------
  const cola = new Int32Array(N), ES = [[1, 0], [-1, 0], [0, 1], [0, -1]]
  function campo(c, r, dist = new Int16Array(N)) { // cuántos pasos hay desde cada casilla hasta (c, r), sin salir de sus zonas
    dist.fill(-1); if (!dentro(c, r)) return dist; const z = zonas[zonaDe(Z(r))], a = Math.max(0, z.r0 - 3), b = Math.min(NF - 1, z.r1 + 3); let p = 0, q = 0; cola[q++] = id(c, r); dist[id(c, r)] = 0
    while (p < q) { const i = cola[p++], x = i % ANCHO, y = (i / ANCHO) | 0; for (const [u, v] of ES) { const X2 = x + u, Y2 = y + v; if (Y2 < a || Y2 > b || X2 < 0 || X2 >= ANCHO) continue; const j = id(X2, Y2); if (dist[j] >= 0 || (alto[j] >= 0.4 && tipo[j] !== 'D')) continue; dist[j] = dist[i] + 1; cola[q++] = j } } return dist
  }
  const baja = (dist, c, r) => { // la casilla vecina que acerca más, sin cortar esquinas
    let m = dist[id(c, r)] ?? -1, s = null; if (m < 0) m = 999; for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) { if (!u && !v) continue; const c2 = c + u, r2 = r + v; if (!dentro(c2, r2)) continue; const d = dist[id(c2, r2)]; if (d < 0 || d >= m + (u && v ? -0.5 : 0)) continue; if (u && v && (!libre(c + u, r) || !libre(c, r + v))) continue; m = d + (u && v ? 0.4 : 0); s = [c2, r2] } return s
  }

  // ---------- coberturas: casillas pegadas a algo que tape ----------
  const tapas = zonas.map((z) => { const l = []; for (let r = z.r0; r <= z.r1; r++) for (let c = 0; c < ANCHO; c++) { if (!libre(c, r) || F[r][c] === 'M') continue; const v = ES.map(([u, w]) => [u, w, h(c + u, r + w)]).filter(([u, w, a]) => a > 0.9 && a < 5 && tipo[id(c + u, r + w)] !== 'p'); if (v.length) l.push({ c, r, v }) } return l })

  return {
    zonas, NF, X, Z, C, R: Rr, h, id, tipo, alto, vida, medio, libre, empuja, anda, rayo, ve, paso, campo, baja, tapas, dentro, zonaDe, sobre, get aire() { return aire }, set aire(z) { aire = z ? { r0: z.r0, r1: z.r1 } : null },
    quita(c, r) { const i = id(c, r); alto[i] = 0; vida[i] = 0; tipo[i] = '.' },
    pon(c, r, k) { const i = id(c, r); tipo[i] = k; alto[i] = ALTO[k] || 0; medio[i] = (MEDIO[k] || 0.47) * CASILLA; vida[i] = VIDA[k] || 0 },
  }
}
