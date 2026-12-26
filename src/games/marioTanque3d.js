// El tanque «MUY FRÁGIL» del becario en 3D, por piezas: marioJefe.js las mueve, las rompe y las hace saltar.
// Medidas en metros antes de escalar (ESCALA). Mira hacia +z, que es de donde viene Mario.
import { BoxGeometry, CircleGeometry, ConeGeometry, CylinderGeometry, Group, Mesh, MeshBasicMaterial, MeshLambertMaterial, RepeatWrapping, SphereGeometry } from 'three'
import { rr, circ, poly } from './cuartelArt'
import { ESCALA } from './marioMapa'

const word = (g, t, x, y, s, c) => { g.font = `900 ${s}px Lilita, system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = c; g.fillText(t, x, y) }
const LUCES = ['#ff5a6e', '#ffe066', '#7dffb0', '#7fd3ff']

export function creaTanque(T, lam, sombra) {
  const tanque = new Group(), PT = {}, color = (c, o) => new MeshLambertMaterial({ color: c, ...o })
  tanque.scale.setScalar(ESCALA); tanque.visible = false
  const pon = (padre, geo, mat, x, y, z) => { const m = new Mesh(geo, mat); m.position.set(x, y, z); padre.add(m); return m }
  const carton = (g, w, h, c = '#d3a066') => {
    g.fillStyle = c; g.fillRect(0, 0, w, h)
    for (let i = 0; i < h / 8; i++) { g.fillStyle = i % 2 ? 'rgba(120,70,25,.08)' : 'rgba(255,240,205,.1)'; g.fillRect(0, i * 8, w, 4) }
    g.strokeStyle = 'rgba(92,50,16,.75)'; g.lineWidth = 9; g.strokeRect(2, 2, w - 4, h - 4)
  }
  const L = (f, w = 512, h = 256) => lam(T.mk(w, h, f))
  const cinta = (g, x, y, w, h) => { g.fillStyle = 'rgba(255,248,224,.85)'; g.fillRect(x, y, w, h) }

  // ---------- casco ----------
  const lado = L((g, w, h) => { carton(g, w, h, '#bb884c'); word(g, 'DEVOLVER A: BECARIO', 256, 130, 36, '#6e3f18') })
  const techo = L((g, w, h) => { carton(g, w, h, '#e2ba88'); cinta(g, 230, 0, 50, h) })
  const morro = L((g, w, h) => {
    carton(g, w, h, '#cf9a5e'); cinta(g, 236, 0, 40, h)
    for (const x of [96, 416]) { poly(g, [[x - 34, 150], [x, 92], [x + 34, 150]], '#6e3f18'); g.fillStyle = '#6e3f18'; g.fillRect(x - 11, 146, 22, 60) }
    g.save(); g.translate(256, 128); g.rotate(-0.04); g.fillStyle = '#fff'; rr(g, -92, -44, 184, 88, 6); g.fill(); g.lineWidth = 7; g.strokeStyle = '#b3172e'; g.strokeRect(-84, -36, 168, 72); word(g, 'MUY', 0, -14, 30, '#b3172e'); word(g, 'FRÁGIL', 0, 17, 36, '#b3172e'); g.restore()
  })
  const casco = new Group(); tanque.add(casco); PT.casco = casco
  pon(casco, new BoxGeometry(3.3, 1.02, 3.1), [lado, lado, techo, techo, morro, lado], 0, 1.18, -0.1)
  const glacis = pon(casco, new BoxGeometry(3.3, 1.24, 0.12), [lado, lado, techo, techo, morro, lado], 0, 1.17, 1.6); glacis.rotation.x = -0.34
  // tira de luces de Navidad por el borde
  const luz = new SphereGeometry(0.065, 7, 6), ml = LUCES.map((c) => new MeshBasicMaterial({ color: c }))
  for (let i = 0; i < 13; i++) pon(casco, luz, ml[i % 4], -1.62 + i * 0.27, 1.76 - Math.abs(Math.sin(i * 1.05)) * 0.1, 1.46)

  // ---------- orugas ----------
  const banda = T.mk(128, 256, (g) => { g.fillStyle = '#6b4526'; g.fillRect(0, 0, 128, 256); for (let i = 0; i < 8; i++) { g.fillStyle = '#a06f42'; g.fillRect(4, i * 32 + 3, 120, 20); g.fillStyle = '#c08d58'; g.fillRect(4, i * 32 + 3, 120, 5) } })
  banda.wrapS = banda.wrapT = RepeatWrapping; PT.banda = banda
  const mb = lam(banda), costado = color('#7d5330'), lata = lam(T.mk(128, 128, (g) => { circ(g, 64, 64, 64, '#c8d2de'); circ(g, 64, 64, 52, '#d6283b'); circ(g, 64, 64, 34, '#ffd23f'); circ(g, 64, 64, 10, '#3a2718') })), canto = color('#aab4c4'), rueda = new CylinderGeometry(0.4, 0.4, 0.16, 16)
  PT.ruedas = []
  for (const d of [-1, 1]) {
    pon(casco, new BoxGeometry(0.86, 0.86, 3.5), [costado, costado, mb, mb, mb, mb], d * 2.02, 0.56, 0)
    const punta = pon(casco, new CylinderGeometry(0.43, 0.43, 0.86, 12), [mb, costado, costado], d * 2.02, 0.56, 1.75); punta.rotation.z = Math.PI / 2
    pon(casco, new BoxGeometry(1.02, 0.09, 4.3), techo, d * 2.02, 1.08, 0.05); pon(casco, new BoxGeometry(1.0, 0.07, 3.2), color('#f8fbff'), d * 2.02, 1.15, -0.4) // guardabarros nevado
    for (let i = 0; i < 4; i++) { const r = pon(casco, rueda, [canto, lata, lata], d * 2.46, 0.5, -1.3 + i * 0.9); r.rotation.z = Math.PI / 2; PT.ruedas.push(r) }
  }
  // faros: apagados, encendidos o rotos
  const aro = new CylinderGeometry(0.33, 0.27, 0.22, 16), marco = color('#aab4c4')
  PT.faros = [-1, 1].map((d) => { const a = pon(casco, aro, marco, d * 1.2, 1.5, 1.66); a.rotation.x = Math.PI / 2; const f = pon(casco, new CircleGeometry(0.27, 18), new MeshBasicMaterial({ color: '#8d7a66' }), d * 1.2, 1.5, 1.79); return f })

  // ---------- blindaje: dos planchas delante y el altavoz de la torreta ----------
  const plancha = (txt) => L((g, w, h) => { carton(g, w, h, '#e0b680'); for (const s of [-1, 1]) { g.save(); g.translate(w / 2, h / 2); g.rotate(s * 0.46); cinta(g, -w, -17, w * 2, 34); g.restore() } word(g, txt, w / 2, h - 34, 30, '#8a1c2a') }, 256, 220), geoP = new BoxGeometry(1.42, 1.22, 0.12), m4 = color('#b98449')
  PT.placas = ['PROHIBIDO', 'PASAR'].map((txt, i) => { const m = plancha(txt), p = pon(tanque, geoP, [m4, m4, m4, m4, m, m4], (i ? 1 : -1) * 1.26, 1.22, 2.02); p.rotation.set(-0.12, (i ? 1 : -1) * 0.1, (i ? 1 : -1) * 0.04); return p })

  // ---------- torreta ----------
  const torre = new Group(); torre.position.set(0, 1.7, -0.15); tanque.add(torre); PT.torre = torre
  const chapa = T.mk(1024, 256, (g, w, h) => { carton(g, w, h, '#dcac74'); for (let i = 0; i < 8; i++) { g.fillStyle = 'rgba(92,50,16,.5)'; g.fillRect(i * 128 - 3, 0, 6, h) } for (let i = 0; i < 4; i++) { word(g, 'REGALOS', i * 256 + 64, 128, 27, '#7a4a22'); word(g, '½ JORNADA', i * 256 + 192, 128, 21, '#a5172c') } })
  const cuerpo = pon(torre, new CylinderGeometry(1.12, 1.42, 0.98, 8), [lam(chapa, { flatShading: true }), techo, techo], 0, 0.49, 0); cuerpo.rotation.y = Math.PI / 8
  const escotilla = pon(torre, new CylinderGeometry(0.66, 0.72, 0.2, 10), color('#b98449'), 0.05, 1.04, -0.1); void escotilla
  const solapa = new BoxGeometry(0.08, 0.62, 1), ms = color('#ecc48e'); PT.solapas = [-1, 1].map((d) => { const s = pon(torre, solapa, ms, d * 0.84, 1.24, -0.1); s.rotation.z = -d * 0.6; return s })
  const altavoz = new Group(); altavoz.position.set(-0.98, 1.32, 0.42); const cuerno = pon(altavoz, new CylinderGeometry(0.52, 0.15, 0.62, 18), color('#ffc928'), 0, 0, 0.16); cuerno.rotation.x = Math.PI / 2; pon(altavoz, new CircleGeometry(0.46, 18), new MeshBasicMaterial({ color: '#5a2a10' }), 0, 0, 0.475); pon(altavoz, new BoxGeometry(0.1, 0.5, 0.1), color('#6e4432'), 0, -0.32, -0.05); torre.add(altavoz); PT.placas.push(altavoz)
  const chimenea = pon(torre, new CylinderGeometry(0.16, 0.2, 0.9, 10), color('#8d98ad'), 0.92, 1.2, -0.5); void chimenea; pon(torre, new CylinderGeometry(0.22, 0.22, 0.1, 10), color('#d6283b'), 0.92, 1.66, -0.5)
  // cañón de bastón de caramelo
  const rayas = T.mk(128, 256, (g) => { g.fillStyle = '#d6283b'; g.fillRect(0, 0, 128, 256); for (let i = -3; i < 9; i++) poly(g, [[0, i * 44], [128, i * 44 - 64], [128, i * 44 - 40], [0, i * 44 + 24]], '#fff') })
  const tubo = new Group(); tubo.position.set(0, 0.5, 0.95); torre.add(tubo); PT.tubo = tubo
  const t2 = pon(tubo, new CylinderGeometry(0.33, 0.28, 1.9, 18), lam(rayas), 0, 0, 0.95); t2.rotation.x = Math.PI / 2; const ar = pon(tubo, new CylinderGeometry(0.42, 0.42, 0.18, 18), color('#a51d2e'), 0, 0, 1.86); ar.rotation.x = Math.PI / 2; pon(tubo, new CircleGeometry(0.29, 18), new MeshBasicMaterial({ color: '#1c0a10' }), 0, 0, 1.96)
  PT.bola = pon(tubo, new SphereGeometry(0.6, 16, 12), new MeshLambertMaterial({ color: '#dfe9fb', emissive: '#6f7fae', emissiveIntensity: 0.55 }), 0, 0, 2.15); PT.bola.visible = false
  // la traca: seis cohetes en abanico que asoman en la última fase
  const traca = new Group(); traca.position.set(0, -0.5, -0.75); traca.visible = false; torre.add(traca); PT.traca = traca; PT.cohetes = []
  for (let i = 0; i < 6; i++) { const g = new Group(), c = LUCES[i % 4]; pon(g, new CylinderGeometry(0.15, 0.15, 0.85, 12), color(i % 2 ? '#d6283b' : '#2f6fd0'), 0, 1.5, 0); pon(g, new CylinderGeometry(0.157, 0.157, 0.16, 12), color('#fff'), 0, 1.5, 0); pon(g, new ConeGeometry(0.23, 0.36, 12), color(c), 0, 2.1, 0); pon(g, new CylinderGeometry(0.03, 0.03, 1.4, 6), color('#8a5a36'), 0, 0.6, 0); g.rotation.z = -(i - 2.5) * 0.3; traca.add(g); PT.cohetes.push(g) }
  sombra.scale.set(4.1, 3.4, 1); sombra.position.y = 0.012; tanque.add(sombra); PT.sombra = sombra
  return { tanque, PT }
}
