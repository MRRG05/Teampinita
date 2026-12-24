import { AdditiveBlending, CanvasTexture, CapsuleGeometry, CatmullRomCurve3, Color, CylinderGeometry, DirectionalLight, ExtrudeGeometry, Group, InstancedBufferAttribute, InstancedMesh, LatheGeometry, Matrix4, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, NeutralToneMapping, PMREMGenerator, PerspectiveCamera, PlaneGeometry, PointLight, Quaternion, SRGBColorSpace, Scene, Shape, SphereGeometry, Sprite, SpriteMaterial, TorusGeometry, TubeGeometry, Vector2, Vector3, WebGLRenderer } from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { COLOR, decena } from './bingo'

// El bombo en 3D: jaula dorada con cristal, base de caoba con bombillas, manivela y 90 bolas numeradas que chocan de verdad.
// La bola que sale cae por la boca, rueda por el canal y salta a primer plano girando hasta enseñar su número.
// El centro del bombo es el (0, 0, 0) y su radio, 1. TARDA: lo que tarda la bola en verse en grande, en ms.
const T = 0.118 // radio de las bolas dentro del bombo
const V = (x, y, z) => new Vector3(x, y, z)

// Un dibujo por bola: el color de su decena y el número en dos círculos blancos, delante y detrás
function pintaBola(g, n, x, y, w) {
  const h = w / 2, [a, b] = COLOR[decena(n)], q = g.createLinearGradient(0, y, 0, y + h)
  q.addColorStop(0, a); q.addColorStop(0.3, b); q.addColorStop(1, b); g.fillStyle = q; g.fillRect(x, y, w, h)
  for (const c of [0.25, 0.75]) {
    const cx = x + w * c, cy = y + h / 2, r = h * 0.29
    g.fillStyle = '#fffdf6'; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill()
    g.lineWidth = r * 0.07; g.strokeStyle = '#2a1520'; g.beginPath(); g.arc(cx, cy, r * 0.86, 0, 7); g.stroke()
    g.fillStyle = '#2a1520'; g.font = `400 ${r * 1.12}px Lilita, system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, cx, cy + r * 0.07)
    if (n === 6 || n === 9 || n === 66) { g.fillRect(cx - r * 0.3, cy + r * 0.56, r * 0.6, r * 0.09) }
  }
}
const lienzo = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 4; return t }
const luz = () => lienzo(128, 128, (g) => { const q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.35, 'rgba(255,255,255,.35)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128) })
const madera = () => lienzo(512, 128, (g) => {
  g.fillStyle = '#6b1f16'; g.fillRect(0, 0, 512, 128)
  for (let i = 0; i < 90; i++) { g.strokeStyle = `rgba(${i % 3 ? '30,4,4' : '190,80,50'},${0.08 + ((i * 7) % 10) / 60})`; g.lineWidth = 0.6 + (i % 4); g.beginPath(); const y = (i * 37) % 128; g.moveTo(0, y); g.bezierCurveTo(150, y + ((i * 13) % 22) - 11, 330, y - ((i * 17) % 24) + 12, 512, y + ((i * 5) % 10) - 5); g.stroke() }
})
// Caja de cantos redondeados, con el dibujo repartido por todo el frente
function caja(w, h, d, r) {
  const s = new Shape(), x = w / 2 - r, y = h / 2 - r
  s.absarc(x, y, r, 0, Math.PI / 2); s.absarc(-x, y, r, Math.PI / 2, Math.PI); s.absarc(-x, -y, r, Math.PI, 1.5 * Math.PI); s.absarc(x, -y, r, 1.5 * Math.PI, 2 * Math.PI)
  return new ExtrudeGeometry(s, { depth: d - 0.08, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 3, curveSegments: 5 }).translate(0, 0, -(d - 0.08) / 2)
}

export function creaBombo(cv, { solo = false } = {}) {
  const R = new WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'high-performance' })
  R.toneMapping = NeutralToneMapping; R.toneMappingExposure = 1.16
  const esc = new Scene(), cam = new PerspectiveCamera(24, 1, 1, 40), pm = new PMREMGenerator(R), hab = new RoomEnvironment()
  esc.environment = pm.fromScene(hab, 0.03).texture; esc.environmentIntensity = 0.62; hab.dispose(); pm.dispose()
  const oro = new MeshStandardMaterial({ color: 0xffc247, metalness: 1, roughness: 0.17, envMapIntensity: 2.1 }), oroMate = new MeshStandardMaterial({ color: 0xefa92e, metalness: 1, roughness: 0.34, envMapIntensity: 1.8 })
  const caoba = new MeshPhysicalMaterial({ map: madera(), roughness: 0.38, clearcoat: 1, clearcoatRoughness: 0.12 }), rojo = new MeshPhysicalMaterial({ color: 0xc8102e, roughness: 0.25, clearcoat: 1 })
  const key = new DirectionalLight(0xfff1d6, 2.6); key.position.set(-3, 5, 5); const borde = new DirectionalLight(0xff5fc4, 1.9); borde.position.set(4, 1.5, -4); const dentro = new PointLight(0xffd98a, 2.2, 3.4, 1.6); dentro.position.set(0, 0.35, 0.2)
  const todo = new Group(); esc.add(todo, key, borde); todo.add(dentro)
  const pon = (geo, mat, x = 0, y = 0, z = 0, a = todo) => { const m = new Mesh(geo, mat); m.position.set(x, y, z); a.add(m); return m }

  // Jaula: doce meridianos y cinco aros, con remaches donde se cruzan con el del centro
  const jaula = new Group(); todo.add(jaula)
  const mer = new TorusGeometry(1, 0.0135, 8, 72)
  for (let i = 0; i < 6; i++) pon(mer, oro, 0, 0, 0, jaula).rotation.x = (i * Math.PI) / 6
  for (const u of [-0.78, -0.42, 0, 0.42, 0.78]) { const r = Math.sqrt(1 - u * u); pon(new TorusGeometry(r, u ? 0.0135 : 0.03, 10, 72), oro, u, 0, 0, jaula).rotation.y = Math.PI / 2 }
  const rem = new SphereGeometry(0.034, 10, 8)
  for (let i = 0; i < 12; i++) pon(rem, oro, 0, Math.sin((i * Math.PI) / 6) * 1.02, Math.cos((i * Math.PI) / 6) * 1.02, jaula)
  for (const k of [-1, 1]) { const m = pon(new CylinderGeometry(0.2, 0.26, 0.07, 28), oro, k * 0.985, 0, 0, jaula); m.rotation.z = (-k * Math.PI) / 2 }
  // Cristal: solo se nota en los reflejos
  const cristal = new MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.1, roughness: 0.04, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 1.6, depthWrite: false })
  pon(new SphereGeometry(0.975, 48, 32), cristal).renderOrder = 5

  // Pie: dos brazos torneados que abrazan la bola y una base de caoba con molduras y bombillas
  const suelo = -1.5
  for (const k of [-1, 1]) {
    const c = new CatmullRomCurve3([V(k * 1.1, 0, 0), V(k * 1.2, -0.42, 0), V(k * 1.12, -0.9, 0), V(k * 0.92, -1.22, 0)]); pon(new TubeGeometry(c, 28, 0.052, 12), oro)
    const e = pon(new CylinderGeometry(0.105, 0.105, 0.14, 24), oroMate, k * 1.09, 0, 0); e.rotation.z = Math.PI / 2; pon(new SphereGeometry(0.085, 20, 14), oro, k * 1.17, 0, 0)
    pon(new LatheGeometry([[0.15, 0], [0.15, 0.03], [0.09, 0.06], [0.075, 0.12], [0.1, 0.15], [0.05, 0.19]].map((p) => new Vector2(...p)), 24), oro, k * 0.92, -1.27, 0)
  }
  pon(caja(2.62, 0.28, 0.96, 0.07), caoba, 0, suelo + 0.1, 0).material.map.repeat.set(0.4, 1.4)
  pon(caja(2.74, 0.05, 1.06, 0.022), oro, 0, suelo + 0.235, 0); pon(caja(2.6, 0.05, 0.94, 0.02), caoba, 0, suelo + 0.262, 0); pon(caja(2.82, 0.07, 1.14, 0.03), oro, 0, suelo - 0.06, 0)
  const NB = 13, bomb = new InstancedMesh(new SphereGeometry(0.036, 12, 8), new MeshBasicMaterial({ color: 0xffffff }), NB), M = new Matrix4()
  for (let i = 0; i < NB; i++) { M.makeTranslation(-1.2 + (2.4 * i) / (NB - 1), suelo + 0.1, 0.545); bomb.setMatrixAt(i, M); bomb.setColorAt(i, new Color(1, 1, 1)) } todo.add(bomb)
  const sombra = pon(new PlaneGeometry(4.6, 1.9), new MeshBasicMaterial({ map: luz(), color: 0x000000, transparent: true, opacity: 0.62, depthWrite: false }), 0.1, suelo - 0.1, 0); sombra.rotation.x = -Math.PI / 2
  // Boca y canal
  pon(new LatheGeometry([[0.3, 0.1], [0.31, 0.12], [0.2, -0.05], [0.13, -0.16], [0.11, -0.16], [0.18, -0.04]].map((p) => new Vector2(...p)), 28), oro, 0, -1.07, 0.02)
  // Manivela
  const mani = new Group(); mani.position.set(-1.24, 0, 0); todo.add(mani)
  const br = pon(new CapsuleGeometry(0.036, 0.34, 6, 12), oro, 0, -0.17, 0, mani); br.rotation.z = 0
  const pu = pon(new CylinderGeometry(0.03, 0.03, 0.12, 12), oro, -0.07, -0.36, 0, mani); pu.rotation.z = Math.PI / 2; pon(new CapsuleGeometry(0.072, 0.12, 8, 18), rojo, -0.2, -0.36, 0, mani).rotation.z = Math.PI / 2

  // Bolas: una sola malla repetida 90 veces, cada una con su casilla del dibujo
  const AW = 256, atlas = lienzo(AW * 9, (AW / 2) * 10, (g) => { for (let i = 0; i < 90; i++) pintaBola(g, i + 1, (i % 9) * AW, Math.floor(i / 9) * (AW / 2), AW) })
  const matB = new MeshPhysicalMaterial({ map: atlas, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.08 })
  matB.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 casilla;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv = vec2((uv.x + casilla.x) / 9.0, (uv.y + casilla.y) / 10.0);') }
  const gb = new SphereGeometry(T, 26, 18), cas = new Float32Array(180); for (let i = 0; i < 90; i++) { cas[i * 2] = i % 9; cas[i * 2 + 1] = 9 - Math.floor(i / 9) } gb.setAttribute('casilla', new InstancedBufferAttribute(cas, 2))
  const malla = new InstancedMesh(gb, matB, 90); malla.frustumCulled = false; todo.add(malla)
  const B = Array.from({ length: 90 }, (_, i) => { const a = Math.random() * 6.28, h = Math.random() * 0.75; return { n: i + 1, x: Math.cos(a) * h, y: -0.75 + Math.random() * 0.9, z: Math.sin(a) * h * 0.7, vx: 0, vy: 0, vz: 0, q: new Quaternion().setFromAxisAngle(V(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(), Math.random() * 6.28), wx: 0, wy: 0, wz: 0, no: false } })

  // La bola grande: una sola, con dibujo propio y nítido
  const grande = new Mesh(new SphereGeometry(1, 56, 40), new MeshPhysicalMaterial({ roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.15 })); grande.visible = false; esc.add(grande)
  const vieja = new Mesh(grande.geometry, grande.material.clone()); vieja.visible = false; esc.add(vieja); let seVa = 1 // la anterior, que se aparta
  const halo = new Sprite(new SpriteMaterial({ map: luz(), color: 0xffcf5a, transparent: true, opacity: 0, depthWrite: false, blending: AdditiveBlending })); esc.add(halo)
  let sale = null, vista = 0, W = 0, H = 0, giro = 0, vel = 0, ritmo = 1, reloj = 0
  let cx = 0, cy = 0, hx = 0, hy = 0, hr = 0.5, canal = null, tubo = null
  const dib = new Map()
  const dibujoGrande = (n) => { if (!dib.has(n)) { if (dib.size > 5) { const [k, t] = dib.entries().next().value; t.dispose(); dib.delete(k) } dib.set(n, lienzo(1024, 512, (g) => pintaBola(g, n, 0, 0, 1024))) } return dib.get(n) }

  function mide(w, h, dpr) {
    if (!w || !h) return null
    W = w; H = h
    R.setPixelRatio(dpr); R.setSize(w, h, false)
    const ancho = !solo && w > h * 1.05, px = solo ? Math.min(h * 0.31, w * 0.32) : Math.min(h * 0.33, w * (ancho ? 0.2 : 0.235)) // radio del bombo en píxeles
    const alto = h / px, dist = alto / 2 / Math.tan((12 * Math.PI) / 180)
    cam.aspect = w / h; cam.position.set(0, 0.55, dist); cam.lookAt(0, 0, 0); cam.updateProjectionMatrix()
    const uw = w / px; cx = solo ? 0.06 : -uw / 2 + Math.max(1.62, uw * 0.3); cy = solo ? 0.2 : Math.min(0.24, alto / 2 - 1.12); todo.position.set(cx, cy, 0); todo.rotation.y = solo ? 0 : 0.2
    // sitio de la bola grande: a la derecha, un poco por encima del centro para dejar el mote debajo
    const f = (dist - 1.1) / dist; hr = Math.min(uw * 0.158, alto * 0.235) * f; hx = (uw / 2 - Math.max(hr / f + uw * 0.035, uw * 0.21)) * f; hy = ancho ? 0.3 : 0.34 // f: está más cerca que el bombo y se ve más grande
    const p = solo ? [V(0, -1.06, 0.12), V(0.35, -1.09, 0.34), V(0.95, -1.1, 0.36), V(1.24, -1.08, 0.3)] : [V(0, -1.06, 0.12), V(0.35, -1.09, 0.34), V(0.95, -1.1, 0.38), V(1.4, -1.06, 0.36), V(1.72, -0.88, 0.32)]
    canal = new CatmullRomCurve3(p)
    if (tubo) { todo.remove(tubo); tubo.traverse((o) => o.geometry?.dispose()) }
    tubo = new Group(); for (const k of [-1, 1]) { const c = new CatmullRomCurve3(canal.getPoints(24).map((v, i, a) => { const d = a[Math.min(24, i + 1)].clone().sub(a[Math.max(0, i - 1)]).normalize(); return V(v.x - d.z * 0.095 * k, v.y - 0.085, v.z + d.x * 0.095 * k) })); pon(new TubeGeometry(c, 40, 0.02, 8), oro, 0, 0, 0, tubo) } todo.add(tubo)
    // dónde va el mote, justo debajo de la bola grande (en píxeles)
    cam.updateMatrixWorld(); todo.updateMatrixWorld(); pA.set(hx, hy - hr * 1.06, 1.1).project(cam); return { x: ((pA.x + 1) / 2) * w, y: ((1 - pA.y) / 2) * h }
  }

  function mueve(dt) {
    const w = vel * 2.6
    for (const b of B) {
      if (b.no) continue
      b.vy -= 5.2 * dt
      // las palas de la jaula y el aire del fondo las levantan
      if (vel > 0.15 && b.y < -0.45 && Math.random() < dt * 5 * vel) { b.vy += 2.1 + Math.random() * 2.4 * vel; b.vx += (Math.random() - 0.5) * 2.6; b.vz += (Math.random() - 0.5) * 2 }
      const f = 1 - 0.55 * dt; b.vx *= f; b.vy *= f; b.vz *= f; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt
      const d = Math.hypot(b.x, b.y, b.z), m = 0.965 - T
      if (d > m) {
        const nx = b.x / d, ny = b.y / d, nz = b.z / d, v = b.vx * nx + b.vy * ny + b.vz * nz
        b.x = nx * m; b.y = ny * m; b.z = nz * m
        if (v > 0) { b.vx -= 1.45 * v * nx; b.vy -= 1.45 * v * ny; b.vz -= 1.45 * v * nz }
        b.vy += (-b.z * w - b.vy) * 0.12; b.vz += (b.y * w - b.vz) * 0.12 // la pared arrastra
        b.wx += ((ny * b.vz - nz * b.vy) / T - b.wx) * 0.2; b.wy += ((nz * b.vx - nx * b.vz) / T - b.wy) * 0.2; b.wz += ((nx * b.vy - ny * b.vx) / T - b.wz) * 0.2 // y las hace rodar
      }
      const g = 1 - 0.9 * dt; b.wx *= g; b.wy *= g; b.wz *= g
      const l = Math.hypot(b.wx, b.wy, b.wz); if (l > 0.05) { eje.set(b.wx / l, b.wy / l, b.wz / l); b.q.premultiply(qt.setFromAxisAngle(eje, Math.min(l, 14) * dt)) }
    }
    for (let i = 0; i < 90; i++) {
      const a = B[i]; if (a.no) continue
      for (let j = i + 1; j < 90; j++) {
        const b = B[j]; if (b.no) continue
        const dx = b.x - a.x; if (dx > 2 * T || dx < -2 * T) continue
        const dy = b.y - a.y, dz = b.z - a.z, q = dx * dx + dy * dy + dz * dz
        if (q >= 4 * T * T || q < 1e-9) continue
        const d = Math.sqrt(q), nx = dx / d, ny = dy / d, nz = dz / d, s = (2 * T - d) * 0.48
        a.x -= nx * s; a.y -= ny * s; a.z -= nz * s; b.x += nx * s; b.y += ny * s; b.z += nz * s
        const v = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny + (b.vz - a.vz) * nz
        if (v < 0) { const k = v * 0.82; a.vx += k * nx; a.vy += k * ny; a.vz += k * nz; b.vx -= k * nx; b.vy -= k * ny; b.vz -= k * nz; a.wz += k * nx * 1.5; b.wx -= k * ny * 1.5 }
      }
    }
  }
  const eje = V(0, 0, 0), qt = new Quaternion(), pos = V(0, 0, 0), esc1 = V(1, 1, 1), qF = new Quaternion(), qG = new Quaternion(), pA = V(0, 0, 0), col = new Color(), suave = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x) }
  // De frente el número: la cara con el dibujo mira a +z y un poco hacia la cámara
  const FRENTE = new Quaternion().setFromAxisAngle(V(1, 0, 0), -0.05)

  // t: de 0 a 1 mientras sale; después se queda flotando en su sitio
  function ponGrande(t) {
    const r0 = T, h = V(hx, hy, 1.1)
    if (t < 0.28) { const e = (t / 0.28) ** 2; pos.set(sale.x * (1 - e), sale.y + (-1.2 - sale.y) * e, sale.z * (1 - e) + 0.05 * e); todo.localToWorld(pos); esc1.setScalar(r0); eje.set(1, 0.3, 0).normalize(); qG.setFromAxisAngle(eje, t * 9) }
    else if (t < 0.6) { const e = ((t - 0.28) / 0.32) ** 1.25; canal.getPoint(Math.min(1, e), pos); pos.y += 0.04; todo.localToWorld(pos); esc1.setScalar(r0); eje.set(0.35, 0, -1).normalize(); qG.setFromAxisAngle(eje, e * 17) }
    else {
      const e = suave((t - 0.6) / 0.4), k = 1 + 0.12 * Math.sin(Math.min(1, Math.max(0, (t - 0.86) / 0.24)) * Math.PI); canal.getPoint(1, pA); todo.localToWorld(pA); pos.lerpVectors(pA, h, e); pos.y += Math.sin(e * Math.PI) * 0.35
      esc1.setScalar((r0 + (hr - r0) * e) * k); eje.set(0.35, 0, -1).normalize(); qG.setFromAxisAngle(eje, 17); qF.copy(FRENTE); qt.setFromAxisAngle(eje.set(0.25, 1, 0).normalize(), (1 - suave((t - 0.6) / 0.46)) * 11); qF.premultiply(qt); qG.slerp(qF, suave((t - 0.6) / 0.12))
      if (t > 1) { const s = reloj * 0.9; pos.y += Math.sin(s) * 0.03; qt.setFromAxisAngle(eje.set(0, 1, 0), Math.sin(s * 0.8) * 0.2); qG.premultiply(qt) }
    }
    grande.position.copy(pos); grande.scale.copy(esc1); grande.quaternion.copy(qG)
    halo.position.copy(pos); halo.position.z -= hr; halo.scale.setScalar(esc1.x * (5.2 + (t > 0.9 && t < 1.6 ? (1 - (t - 0.9) / 0.7) * 3 : 0))); halo.material.opacity = t < 0.6 ? 0.25 : 0.3 + 0.25 * suave((t - 0.6) / 0.4)
  }

  return {
    mide, ritmo: (r) => { ritmo = r },
    // Las que faltan en el bombo. Si alguna vuelve (al cantar alguien justo entonces), se mete otra vez
    fuera(set) { for (const b of B) { const f = set.has(b.n); if (b.no && !f) { b.x = 0; b.y = 0.3; b.z = 0; b.vx = b.vy = b.vz = 0 } b.no = f } },
    // La bola que toca. hace: ms desde que empezó a salir (más de tarda si ya estaba fuera). Se coloca aquí mismo, porque con «menos movimiento» no se llama a paso()
    saca(n, hace, tarda) { if (!n) { sale = null; grande.visible = halo.visible = false; return } const b = B[n - 1]; if (sale && vista >= 1 && sale.n !== n) { vieja.material.map = dibujoGrande(sale.n); vieja.material.needsUpdate = true; vieja.position.copy(grande.position); vieja.quaternion.copy(grande.quaternion); seVa = 0 } vista = hace / tarda; sale = { n, t: hace, x: b.x, y: b.y, z: b.z }; grande.material.map = dibujoGrande(n); grande.material.needsUpdate = true; grande.visible = halo.visible = true },
    paso(dt, tarda) {
      reloj += dt; vel += ([0.05, 0.75, 1.7][ritmo] - vel) * dt * 2.2; giro += vel * 2.6 * dt; mueve(dt)
      if (sale) { sale.t += dt * 1000; vista = sale.t / tarda }
      if (seVa < 1) { seVa = Math.min(1, seVa + dt * 2.6); vieja.position.y -= dt * seVa * 5; vieja.position.x -= dt * 1.2; vieja.scale.setScalar(hr * (1 - seVa) ** 1.3); vieja.rotateZ(dt * 7) } vieja.visible = seVa < 1
    },
    pinta() {
      jaula.rotation.x = -giro; mani.rotation.x = -giro
      esc1.set(1, 1, 1)
      for (let i = 0; i < 90; i++) { const b = B[i]; esc1.setScalar(b.no ? 0 : 1); pos.set(b.x, b.y, b.z); M.compose(pos, b.q, esc1); malla.setMatrixAt(i, M) }
      malla.instanceMatrix.needsUpdate = true
      for (let i = 0; i < NB; i++) { const on = (i + Math.floor(reloj * (ritmo === 2 ? 7 : 2.2))) % 3 === 0; bomb.setColorAt(i, col.setRGB(on ? 3.2 : 0.95, on ? 2.3 : 0.5, on ? 0.9 : 0.12)) } bomb.instanceColor.needsUpdate = true
      if (sale) ponGrande(vista)
      R.render(esc, cam)
    },
    pintada: () => W > 0 && H > 0,
    destruye() { esc.traverse((o) => { o.geometry?.dispose(); if (o.material) { o.material.map?.dispose(); o.material.dispose() } }); dib.forEach((t) => t.dispose()); atlas.dispose(); esc.environment?.dispose(); R.dispose(); R.forceContextLoss() },
  }
}
