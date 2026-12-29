// Que el sonido arranque y no se quede mudo en el móvil, sin tocar cada juego: se carga antes que ellos y vigila los
// AudioContext que creen. Es lo mismo que hace src/games/sfx.js para el resto de la app (allí está explicado el porqué).
(function () {
  var Real = window.AudioContext || window.webkitAudioContext, todos = []
  if (!Real) return
  function AudioContext() { sesion(); var a = new Real(); todos.push({ a: a, t: -1, visto: 0 }); return a }
  AudioContext.prototype = Real.prototype
  window.AudioContext = window.webkitAudioContext = AudioContext
  function sesion() { try { if (navigator.audioSession) navigator.audioSession.type = localStorage.getItem('tp_mute') === '1' ? 'ambient' : 'playback' } catch (e) {} }
  function nada() {}
  function toque() {
    try { if (parent !== window && parent.tpSonido) parent.tpSonido() } catch (e) {}
    var ya = performance.now()
    todos.forEach(function (x) {
      var a = x.a
      if (a.state !== 'running') { if (!document.hidden) a.resume().catch(nada) }
      else if (a.currentTime === x.t) { if (ya - x.visto > 400) { x.visto = ya; a.suspend().then(function () { return a.resume() }).catch(nada) } }
      else { x.t = a.currentTime; x.visto = ya }
    })
  }
  ;['pointerup', 'touchend', 'click', 'keydown'].forEach(function (e) { window.addEventListener(e, toque, { capture: true, passive: true }) })
  document.addEventListener('visibilitychange', function () {
    todos.forEach(function (x) { (document.hidden ? x.a.suspend() : x.a.resume()).catch(nada) })
  })
  window.tpSonido = toque
})()
