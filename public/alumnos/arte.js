// Dibujos compartidos por los juegos de los alumnos (HTML sueltos). Todo en canvas y con caché de sprites.
window.ARTE = (function () {
  var LINE = '#3d2a26', SC = 2.2, cache = {}, imgs = {}
  function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h) }
  function circ(g, x, y, r) { g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fill() }
  function ell(g, x, y, a, b, rot) { g.beginPath(); g.ellipse(x, y, a, b, rot || 0, 0, 6.2832) }
  function ink(g, fill, lw, col) { g.lineWidth = lw || 2.4; g.strokeStyle = col || LINE; g.lineJoin = 'round'; g.stroke(); g.fillStyle = fill; g.fill() }
  function layer(w, h, fn, s) { s = s || SC; var c = document.createElement('canvas'); c.width = Math.ceil(w * s); c.height = Math.ceil(h * s); var g = c.getContext('2d'); g.scale(s, s); fn(g); return c }
  // sprite centrado en (0,0), guardado la primera vez que se pide
  function put(X, key, w, h, fn, x, y, s, rot, flip) {
    var c = cache[key] || (cache[key] = layer(w, h, function (g) { g.translate(w / 2, h / 2); fn(g) }))
    s = s || 1; X.save(); X.translate(x, y); if (rot) X.rotate(rot); X.scale(flip ? -s : s, s); X.drawImage(c, -w / 2, -h / 2, w, h); X.restore()
  }
  function who(k, mood) { var id = k + '-' + mood; if (!imgs[id]) { var i = new Image(); i.src = ((window.GENTE || {})[k] || {})[mood] || ''; imgs[id] = i } return imgs[id] }
  // la cara (SVG) se pinta una vez por tamaño y luego se copia: redibujar el SVG en cada fotograma frena el móvil
  function face(X, k, mood, x, y, s) {
    var i = who(k, mood); if (!i.complete || !i.naturalWidth) return
    var q = Math.ceil(s / 6) * 6, id = 'cara' + k + mood + q, c = cache[id] || (cache[id] = layer(q, q, function (g) { g.drawImage(i, 0, 0, q, q) }))
    X.drawImage(c, x - s / 2, y - s / 2, s, s)
  }

  function pine(g, x, y, h, o) { // base en (x,y)
    o = o || {}; var w = h * 0.36, col = o.col || '#1f6a4c', dark = o.dark || '#164f39'
    g.fillStyle = '#6b4322'; g.fillRect(x - h * 0.04, y - h * 0.14, h * 0.08, h * 0.14)
    for (var k = 0; k < 3; k++) {
      var top = y - h * (1 - (2 - k) * 0.0) + h * k * 0.24, bot = y - h * 0.1 - h * (2 - k) * 0.24, ww = w * (0.55 + k * 0.23)
      g.beginPath(); g.moveTo(x, top); g.quadraticCurveTo(x + ww * 0.45, (top + bot) / 2, x + ww, bot); g.quadraticCurveTo(x, bot + h * 0.05, x - ww, bot); g.quadraticCurveTo(x - ww * 0.45, (top + bot) / 2, x, top)
      g.fillStyle = k % 2 ? col : dark; g.fill()
      if (o.snow !== 0) { g.fillStyle = o.snow || 'rgba(255,255,255,.85)'; g.beginPath(); g.moveTo(x, top); g.quadraticCurveTo(x + ww * 0.2, top + (bot - top) * 0.35, x + ww * 0.42, top + (bot - top) * 0.62); g.quadraticCurveTo(x + ww * 0.12, top + (bot - top) * 0.45, x - ww * 0.06, top + (bot - top) * 0.66); g.quadraticCurveTo(x - ww * 0.2, top + (bot - top) * 0.42, x - ww * 0.4, top + (bot - top) * 0.6); g.quadraticCurveTo(x - ww * 0.18, top + (bot - top) * 0.3, x, top); g.fill() }
    }
  }
  var LC = ['#ff5d6c', '#ffd23f', '#4dc8ff', '#7dff9a', '#ff8be0']
  function lights(X, x0, y0, x1, y1, sag, n, t) {
    X.strokeStyle = 'rgba(30,30,50,.6)'; X.lineWidth = 1.4; X.beginPath(); X.moveTo(x0, y0); X.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + sag * 2, x1, y1); X.stroke()
    for (var i = 0; i <= n; i++) { var f = i / n, x = x0 + (x1 - x0) * f, y = y0 + (y1 - y0) * f + 4 * sag * f * (1 - f), on = (i + Math.floor(t * 2.4)) % 3; X.globalAlpha = on ? 0.35 : 0.12; X.fillStyle = LC[i % 5]; circ(X, x, y + 3, 7); X.globalAlpha = on ? 1 : 0.55; circ(X, x, y + 3, 2.8) } X.globalAlpha = 1
  }
  var GC = [['#e0283f', '#ffe066'], ['#2f8a4e', '#fff'], ['#2f6bd6', '#ffd23f'], ['#8a4fd0', '#ffe066'], ['#f08a24', '#fff'], ['#e8518f', '#fff']]
  function giftArt(i) { return function (g) {
    var a = GC[i % 6][0], b = GC[i % 6][1]
    rr(g, -14, -7, 28, 22, 3); ink(g, a, 2.4); g.fillStyle = 'rgba(0,0,0,.14)'; g.fillRect(5, -6, 8, 20)
    rr(g, -16, -12, 32, 8, 3); ink(g, a, 2.4); g.fillStyle = 'rgba(255,255,255,.28)'; rr(g, -14.5, -11, 29, 2.6, 1.3); g.fill()
    g.fillStyle = b; g.fillRect(-3, -11.4, 6, 26)
    for (var s = -1; s < 2; s += 2) { g.beginPath(); g.moveTo(0, -12); g.bezierCurveTo(s * 3, -24, s * 15, -23, s * 12, -15); g.quadraticCurveTo(s * 8, -11, 0, -12); ink(g, b, 1.8) }
    g.fillStyle = b; circ(g, 0, -13, 2.8)
  } }
  function gift(X, i, x, y, s, rot) { put(X, 'g' + i % 6, 44, 48, giftArt(i), x, y, s, rot) }
  function starArt(g) {
    g.beginPath(); for (var k = 0; k < 10; k++) { var a = -Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? 9 : 19; g.lineTo(Math.cos(a) * r, Math.sin(a) * r) } g.closePath()
    g.lineWidth = 7; g.lineJoin = 'round'; g.strokeStyle = '#b8720a'; g.stroke(); g.lineWidth = 3.4; g.strokeStyle = '#ffcf33'; g.stroke()
    var q = g.createLinearGradient(0, -18, 0, 18); q.addColorStop(0, '#fff3a8'); q.addColorStop(1, '#ffc21f'); g.fillStyle = q; g.fill()
    g.fillStyle = '#5a3400'; ell(g, -4.6, 0, 1.7, 2.6); g.fill(); ell(g, 4.6, 0, 1.7, 2.6); g.fill(); g.strokeStyle = '#5a3400'; g.lineWidth = 1.6; g.lineCap = 'round'; g.beginPath(); g.arc(0, 3, 3, 0.3, Math.PI - 0.3); g.stroke()
    g.fillStyle = 'rgba(255,255,255,.75)'; ell(g, -5, -7, 3, 1.6, -0.6); g.fill()
  }
  function star(X, x, y, s, rot) { put(X, 'star', 52, 52, starArt, x, y, s, rot) }

  // Papá Noel de cuerpo entero, pies en y=0. pose: idle | aim | win | oops
  function santa(g, pose) {
    var up = pose === 'win', aim = pose === 'aim'
    for (var s = -1; s < 2; s += 2) { rr(g, s * 9 - 7, -24, 14, 18, 4); ink(g, '#c8202f', 2.4); rr(g, s * 10 - 9, -10, 18, 10, 4); ink(g, '#2b2430', 2.4) }
    g.beginPath(); g.moveTo(-17, -58); g.quadraticCurveTo(-32, -34, -25, -17); g.quadraticCurveTo(0, -9, 25, -17); g.quadraticCurveTo(32, -34, 17, -58); g.closePath(); ink(g, '#d8263c', 2.6)
    g.fillStyle = '#fff'; g.fillRect(-4, -56, 8, 43); g.fillStyle = '#2b2430'; g.beginPath(); g.moveTo(-28, -33); g.quadraticCurveTo(0, -25, 28, -33); g.lineTo(27, -26); g.quadraticCurveTo(0, -18, -27, -26); g.fill(); rr(g, -6, -33, 12, 10, 2); ink(g, '#ffd23f', 1.6)
    // brazos
    g.lineCap = 'round'
    var arms = up ? [[-18, -50, -34, -76], [18, -50, 34, -76]] : aim ? [[-16, -48, 18, -56], [16, -48, 36, -58]] : pose === 'oops' ? [[-18, -50, -24, -78], [18, -50, 24, -78]] : [[-18, -48, -30, -28], [18, -48, 34, -44]]
    arms.forEach(function (a) { g.lineWidth = 15; g.strokeStyle = LINE; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(a[2], a[3]); g.stroke(); g.lineWidth = 10.5; g.strokeStyle = '#d8263c'; g.stroke(); g.fillStyle = '#fff'; circ(g, a[0] + (a[2] - a[0]) * 0.8, a[1] + (a[3] - a[1]) * 0.8, 6); ell(g, a[2], a[3], 6, 6); ink(g, '#2f8a4e', 2) })
    // cabeza
    ell(g, 0, -76, 21, 20); ink(g, '#ffd9be', 2.6)
    g.beginPath(); g.moveTo(-21, -78); g.quadraticCurveTo(-25, -50, 0, -46); g.quadraticCurveTo(25, -50, 21, -78); g.quadraticCurveTo(12, -68, 0, -69); g.quadraticCurveTo(-12, -68, -21, -78); g.closePath(); ink(g, '#fff', 2.2)
    if (up || pose === 'oops') { ell(g, 0, -60, 4.5, up ? 4 : 5.5); g.fillStyle = '#8a2430'; g.fill() }
    ell(g, -6, -67, 8, 4, -0.2); g.fillStyle = '#fff'; g.fill(); ell(g, 6, -67, 8, 4, 0.2); g.fill()
    g.fillStyle = '#ff9d8a'; circ(g, 0, -72, 4.2); g.fillStyle = 'rgba(255,110,110,.45)'; ell(g, -13, -72, 4, 2.6); g.fill(); ell(g, 13, -72, 4, 2.6); g.fill()
    g.fillStyle = '#2a1a14'; g.strokeStyle = '#2a1a14'; g.lineWidth = 2.2
    for (s = -1; s < 2; s += 2) { if (up) { g.beginPath(); g.arc(s * 8, -77, 3, Math.PI * 1.1, Math.PI * 1.9); g.stroke() } else { ell(g, s * 8, -78, 2.4, pose === 'oops' ? 4 : 3.2); g.fill() } }
    // gorro
    g.beginPath(); g.moveTo(-20, -88); g.quadraticCurveTo(-14, -114, 8, -112); g.quadraticCurveTo(30, -110, 31, -92); g.quadraticCurveTo(22, -100, 20, -88); g.closePath(); ink(g, '#d8263c', 2.6)
    rr(g, -23, -94, 46, 10, 5); ink(g, '#fff', 2.2); ell(g, 31, -89, 6, 6); ink(g, '#fff', 2)
  }
  function santaAt(X, pose, x, y, s) { put(X, 'santa' + pose, 100, 130, function (g) { g.translate(0, 58); santa(g, pose) }, x, y - 58 * (s || 1), s) }

  function bubble(X, txt, x, y, o) { // (x,y) = punta del bocadillo, que queda encima
    o = o || {}; X.save(); X.font = '800 ' + (o.z || 15) + "px 'Segoe UI',system-ui,sans-serif"; X.textAlign = 'center'; X.textBaseline = 'middle'
    var w = X.measureText(txt).width + 22, h = (o.z || 15) + 15, bx = Math.max(6, Math.min((o.W || 1e4) - w - 6, x - w / 2)), by = y - h - 9
    X.globalAlpha = o.a == null ? 1 : o.a; X.fillStyle = '#fff'; X.strokeStyle = LINE; X.lineWidth = 2.4
    X.beginPath(); X.moveTo(x - 7, by + h - 1); X.lineTo(x, y); X.lineTo(x + 7, by + h - 1); X.stroke(); rr(X, bx, by, w, h, 11); X.stroke(); X.fill(); X.beginPath(); X.moveTo(x - 6, by + h - 2); X.lineTo(x, y - 2); X.lineTo(x + 6, by + h - 2); X.fill()
    X.fillStyle = '#2a1a2e'; X.fillText(txt, bx + w / 2, by + h / 2 + 1); X.restore()
  }
  // siluetas de fondo con ventanas encendidas
  function landmark(g, kind, x, y, s, col) {
    g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = col
    var W = function (a) { g.fillStyle = 'rgba(255,214,120,.85)'; a.forEach(function (q) { g.fillRect(q[0], q[1], q[2] || 4, q[3] || 7) }); g.fillStyle = col }
    if (kind === 'giralda') {
      g.fillRect(-17, -128, 34, 128); g.fillRect(-20, -134, 40, 8); g.fillRect(-13, -158, 26, 26); g.fillRect(-9, -174, 18, 18); g.beginPath(); g.arc(0, -174, 9, Math.PI, 0); g.fill(); g.fillRect(-1.5, -196, 3, 16); circ(g, 0, -190, 3)
      g.beginPath(); g.moveTo(-90, 0); g.lineTo(-90, -42); g.lineTo(-60, -56); g.lineTo(-17, -56); g.lineTo(-17, 0); g.fill(); for (var k = 0; k < 5; k++) { g.beginPath(); g.moveTo(-88 + k * 15, -46); g.lineTo(-84 + k * 15, -72); g.lineTo(-80 + k * 15, -46); g.fill() }
      W([[-10, -112], [6, -112], [-10, -88], [6, -88], [-10, -62], [6, -62], [-8, -152, 5, 12], [3, -152, 5, 12], [-76, -34], [-58, -36], [-40, -36]])
    } else if (kind === 'torres') {
      g.fillRect(-90, -120, 26, 120); g.beginPath(); g.moveTo(-46, 0); g.lineTo(-46, -136); g.lineTo(-20, -124); g.lineTo(-20, 0); g.fill(); g.fillRect(-2, -140, 24, 140); g.beginPath(); g.moveTo(40, 0); g.lineTo(44, -126); g.quadraticCurveTo(54, -138, 64, -126); g.lineTo(68, 0); g.fill()
      var a = []; for (var q = 0; q < 26; q++) a.push([[-85, -75, -41, -31, 3, 13, 49, 57][q * 5 % 8], -110 + (q * 37 % 100), 4, 5]); W(a)
    } else if (kind === 'sagrada') {
      [[-52, 118], [-32, 146], [-10, 128], [12, 128], [34, 146], [54, 118]].forEach(function (p) { g.beginPath(); g.moveTo(p[0] - 9, 0); g.quadraticCurveTo(p[0] - 9, -p[1] * 0.75, p[0], -p[1]); g.quadraticCurveTo(p[0] + 9, -p[1] * 0.75, p[0] + 9, 0); g.fill(); circ(g, p[0], -p[1] - 3, 3.4) })
      g.beginPath(); g.moveTo(-60, 0); g.lineTo(-60, -40); g.lineTo(0, -78); g.lineTo(60, -40); g.lineTo(60, 0); g.fill(); W([[-54, -84, 3, 10], [-34, -106, 3, 12], [-12, -94, 3, 10], [10, -94, 3, 10], [32, -106, 3, 12], [52, -84, 3, 10], [-5, -46, 10, 14], [-30, -30], [26, -30]])
    } else if (kind === 'faro') {
      g.beginPath(); g.moveTo(-90, 0); g.quadraticCurveTo(-40, -36, 40, -30); g.quadraticCurveTo(80, -26, 110, 0); g.fill(); g.beginPath(); g.moveTo(-11, -28); g.lineTo(-7, -112); g.lineTo(7, -112); g.lineTo(11, -28); g.fill(); g.fillRect(-10, -116, 20, 5); g.fillRect(-6, -130, 12, 14); g.beginPath(); g.moveTo(-9, -130); g.lineTo(0, -141); g.lineTo(9, -130); g.fill(); W([[-5, -127, 10, 9], [-2, -90], [-2, -60]])
    } else if (kind === 'pueblo') {
      for (var h = 0; h < 9; h++) { var hx = -110 + h * 26, hh = 26 + (h * 17 % 24); g.fillRect(hx, -hh, 23, hh); g.beginPath(); g.moveTo(hx - 3, -hh); g.lineTo(hx + 11.5, -hh - 13); g.lineTo(hx + 26, -hh); g.fill() } g.fillRect(-8, -84, 18, 84); g.beginPath(); g.moveTo(-11, -84); g.lineTo(1, -108); g.lineTo(13, -84); g.fill(); W([[-102, -18], [-76, -26], [-48, -22], [-22, -20], [-2, -70, 6, 9], [30, -24], [56, -18], [84, -26], [108, -20]])
    }
    g.restore()
  }
  return { LINE: LINE, rr: rr, circ: circ, ell: ell, ink: ink, layer: layer, put: put, who: who, face: face, pine: pine, lights: lights, gift: gift, giftArt: giftArt, star: star, santa: santa, santaAt: santaAt, bubble: bubble, landmark: landmark }
})()
