// La portada de «La venganza de ???», fotografiada con el propio taller 3D del juego: src/assets/portadas/malo.webp (el fondo) y malo-gente.webp
// (??? con el becario y Piñita, sin fondo). A mano, con la app en marcha: npx vite --port 5199 · node scripts/portada-malo.cjs [puerto]
const { chromium } = require('playwright')
const { writeFileSync } = require('node:fs')
const path = require('node:path')
const dir = path.join(__dirname, '../src/assets/portadas'), puerto = process.argv[2] || 5199
;(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 400, height: 400 } })
  p.on('pageerror', (e) => console.log('ERR', e.message)); p.on('console', (m) => { if (m.type() === 'error') console.log('>', m.text().slice(0, 600)) })
  await p.goto(`http://localhost:${puerto}/?demo=malo`); await p.waitForTimeout(1500)
  const r = await p.evaluate(async () => {
    const de = (f) => import(`/src/games/malo/${f}.js`), [{ creaMalo }, sev, { LUZ, malla, borde }, gente, { creaPina }, { gSaco }] = await Promise.all(['figura', 'sevilla', 'tinta', 'gente', 'pina', 'entrada'].map(de)), T = window.__tres || (await import('/src/games/malo/tres.js').catch(() => null)) || (await import('/node_modules/.vite/deps/three.js'))
    const { Scene, PerspectiveCamera, WebGLRenderer, Vector3, Color } = T, az = (n) => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5; return v - Math.floor(v) }
    const saca = (E, cam, w, h, fondo) => { const c = document.createElement('canvas'), R = new WebGLRenderer({ canvas: c, antialias: true, preserveDrawingBuffer: true }); R.setPixelRatio(1); R.setSize(w * 2, h * 2, false); if (fondo != null) E.background = new Color(fondo); R.render(E, cam); const o = document.createElement('canvas'); o.width = w; o.height = h; const g = o.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, w, h); R.dispose(); return o }
    const fuera = {}; LUZ.uT.value = 0.6
    { // el fondo: la luna llena, la Giralda y los tejados
      const E = new Scene(), w = 624, h = 1152, cam = new PerspectiveCamera(50, w / h, 0.1, 420); E.add(sev.cielo({ luna: [-0.02, 0.33, -1], tam: 0.25, alto: '#0b0c2e', bajo: '#4a3a92', tinte: '#ff8a5c' }), sev.panorama(125, 44), sev.tejados(170, (i) => { const a = (az(i) - 0.5) * 2.4 - Math.PI / 2, d = 26 + Math.sqrt(az(i + 50)) * 85, an = 5 + az(i + 9) * 4; return [Math.cos(a) * d, 8 + az(i + 3) * 7, 30 + Math.sin(a) * d, an, 16, an * 0.9] })); const gi = sev.giralda(); gi.position.set(15, -10, -40); E.add(gi)
      LUZ.uSol.value.set(-0.5, 0.6, 0.62).normalize(); LUZ.uSolC.value.set('#9a93ea'); LUZ.uCielo.value.set('#302c74'); LUZ.uSuelo.value.set('#5a2a4c'); LUZ.uNieC.value.set('#4a3a92'); LUZ.uNieD.value.set(60, 260, 0.6); LUZ.uRimK.value = 1.3; cam.position.set(0, 27, 38); cam.lookAt(0, 27.5, -40); fuera.fondo = saca(E, cam, w, h).toDataURL('image/webp', 0.76)
    }
    { // ??? con el becario y Piñita colgando de la capucha
      const E = new Scene(), w = 780, h = 740, cam = new PerspectiveCamera(30, w / h, 0.05, 100), F = creaMalo(), P = creaPina(), saco = malla(gSaco(), sev.LISO2, borde(1, '#0b0614')), bec = gente.becario('risa', { alto: 1.15 }); E.add(F.R, P.R, saco, bec)
      LUZ.uNieD.value.set(400, 900, 0); LUZ.uSolC.value.set('#b8b2ff'); LUZ.uCielo.value.set('#4a48a0'); LUZ.uSuelo.value.set('#6a2a4c'); LUZ.uRimK.value = 1.7; LUZ.uSol.value.set(-0.55, 0.55, 0.63).normalize()
      F.pose({ l: 0.12, c: 0.06, cl: -0.05, b1: [-1.0, 0.5, -0.3, -1.0], b2: [-1.15, 1.0, 0.1, -0.95], m1: 'garra', m2: 'garra' }); F.planta(); F.ojos({ a: 1.2, ang: -0.45, w: 1.12 }); F.u.uAire.value.set(0.35, 0.3, -0.2); F.paso(0.016, 0.6)
      saco.position.set(-1.08, 0.74, -0.45); saco.scale.setScalar(0.84); bec.position.set(-1.16, 0, 0.8); bec.rotation.y = 0.1; F.u.uTira.value.set(0.34, 0.02, 0.05, 0.3); E.updateMatrixWorld()
      const g = F.cab.localToWorld(new Vector3(0.3, 0.9, 0)); P.pose([-2.9, 0.2], [-2.9, 0.2], 30); for (let i = 0; i < 20; i++) P.paso(0.1, 0.6, { aire: 1, corre: 0.3 }); const z = 0.95; P.R.rotation.set(0, -0.35, z); P.R.scale.setScalar(0.92); P.R.position.set(g.x + Math.sin(z) * 1.0, g.y - Math.cos(z) * 1.0, g.z + 0.25)
      cam.position.set(-0.05, 1.25, 7.0); cam.lookAt(-0.12, 1.63, 0); const n = saca(E, cam, w, h, '#000000'), bl = saca(E, cam, w, h, '#ffffff'), a = n.getContext('2d').getImageData(0, 0, w, h), q = bl.getContext('2d').getImageData(0, 0, w, h).data, d = a.data
      for (let i = 0; i < d.length; i += 4) { const al = 255 - Math.min(q[i] - d[i], q[i + 1] - d[i + 1], q[i + 2] - d[i + 2]); if (al <= 2) { d[i + 3] = 0; continue } for (let k = 0; k < 3; k++) d[i + k] = Math.min(255, (d[i + k] * 255) / al); d[i + 3] = al } n.getContext('2d').putImageData(a, 0, 0); fuera.gente = n.toDataURL('image/webp', 0.84)
    }
    return fuera
  })
  for (const [k, f] of [['fondo', 'malo.webp'], ['gente', 'malo-gente.webp']]) { const q = Buffer.from(r[k].split(',')[1], 'base64'); writeFileSync(path.join(process.env.SALIDA || dir, f), q); console.log(f, Math.round(q.length / 1024) + ' KB') }
  await b.close()
})()
